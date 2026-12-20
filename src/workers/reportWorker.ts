/**
 * Report Web Worker — owns PDF extraction, text/row reconstruction,
 * marker matching, confidence scoring, and normalization.
 *
 * Architecture:
 * - Vite module worker (`type="module"`): `new URL('../workers/reportWorker.ts', import.meta.url)`
 * - Receives typed `postMessage` contracts with `requestId` correlation.
 * - All payloads are structured-clone safe; ArrayBuffer transferred from main thread.
 * - Delegates to pure domain layer: parsePdfText, matchMarkers, buildReport.
 * - Emits: PARSE_PROGRESS, PARSE_SUCCESS, PARSE_ERROR, PARSE_PROGRESS (matching stage)
 *
 * Worker lifecycle notes (handled by main-thread workerClient):
 * - cancelParses / terminate + recreate worker for retry / timeout handling.
 * - Stale responses ignored via requestId comparison.
 */

import type {
  ReportWorkerRequest,
  ReportWorkerResponse,
} from './workerTypes';
import { parsePdfTextPages } from '../domain/report/parsePdfText';
import { matchMarkers } from '../domain/report/matchMarkers';
import { buildReport } from '../domain/report/buildReport';
import { markerDictionary } from '../domain/markers/markerDictionary';
import { createSampleParsedReport } from '../data/sampleReport';
import type { ConfirmedMarker } from '../types/report';
import type { AnalysisResult, MarkerAnalysis } from '../types/analysis';
import type { MarkerStatus } from '../types/marker';
import { formatRange, formatValue } from '../lib/format';

// Initialise pdfjs-dist once on first message.
// We set PDFJS.workerSrc to the pdfjs-dist worker script located in node_modules.
// In a Vite module worker, import.meta.url resolves to the worker's own URL,
// so ../node_modules/ resolves correctly to the project root.
let pdfjsInitialized = false;

// Tracks the in-flight request so CANCEL_PARSE can target it.
let currentRequestId: string | null = null;

async function ensurePdfjsInitialized() {
  if (pdfjsInitialized) return;
  pdfjsInitialized = true;
  const pdfjs = await import('pdfjs-dist/build/pdf.mjs');
  // Set workerSrc relative to the worker's import.meta.url.
  // From src/workers/reportWorker.ts, ../node_modules/pdfjs-dist/pdf.worker.mjs
  // resolves to the project-level node_modules, which Vite copies to dist.
  pdfjs.PDFJS.workerSrc = new URL(
    '../node_modules/pdfjs-dist/pdf.worker.mjs',
    import.meta.url
  ).href;
}

type TextItem = {
  str: string;
  x?: number;
  y?: number;
  width?: number;
  height?: number;
};

/**
 * Handle a PARSE_PDF request: load PDF, extract text, produce ParsedReport.
 * Steps:
 *   1. Defensive validation of buffer and fileName.
 *   2. Extract pages' text items via pdfjs-dist (preserving position info).
 *   3. Reconstruct lines position-aware via domain parsePdfTextPages.
 *   4. Match markers via domain matchMarkers + markerDictionary.
 *   5. Build ParsedReport via domain buildReport.
 *   6. Post PARSE_PROGRESS during extraction/matching; post final PARSE_SUCCESS / PARSE_ERROR.
 */
async function handleParsePdf(
  req: Extract<ReportWorkerRequest, { type: 'PARSE_PDF' }>,
  send: (msg: ReportWorkerResponse) => void,
) {
  const { buffer, fileName, requestId } = req;
  currentRequestId = requestId;

  // ---- Defensive validation (worker-side; main thread also validates) ----
  if (!buffer || buffer.byteLength === 0) {
    send({
      type: 'PARSE_ERROR',
      requestId,
      error: 'Empty PDF buffer.',
      code: 'INVALID_PDF',
    } as ReportWorkerResponse);
    currentRequestId = null;
    return;
  }

  const lowerName = fileName.toLowerCase();
  if (
    !(
      lowerName.endsWith('.pdf') ||
      lowerName.endsWith('.PDF')
    )
  ) {
    send({
      type: 'PARSE_ERROR',
      requestId,
      error: `Unsupported file type: ${fileName}. Only PDF files are accepted.`,
      code: 'INVALID_PDF',
    } as ReportWorkerResponse);
    currentRequestId = null;
    return;
  }

  // ---- Progress sender ----
  const sendProgress = (page: number, totalPages: number, stage: 'extracting' | 'matching') => {
    send({
      type: 'PARSE_PROGRESS',
      requestId,
      page,
      totalPages,
      stage,
    } as ReportWorkerResponse);
  };

  // ---- Initialise pdfjs-dist and extract pages text items ----
  await ensurePdfjsInitialized();
  const pdfjs = await import('pdfjs-dist/build/pdf.mjs');
  const pdf = await pdfjs.PDFJS.getDocument({ data: buffer }).promise;
  const totalPages = pdf.numPages;

  // Collect raw text items per page (position info retained for domain layer).
  const pagesText: Array<{ items: TextItem[]; page: number }> = [];

  for (let i = 1; i <= totalPages; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    const items = content.items as unknown as TextItem[];
    pagesText.push({ items, page: i });

    sendProgress(i, totalPages, 'extracting');
  }

  // ---- Use domain layer for position-aware line reconstruction ----
  const reconstructedLines = parsePdfTextPages(pagesText);
  const lineStrings = reconstructedLines.map((line) => line.text);

  // ---- If no extractable text, report success with warnings (manual review path) ----
  const hasExtractableText = lineStrings.some((t) => t.trim().length > 0);

  if (!hasExtractableText) {
    send({
      type: 'PARSE_SUCCESS',
      requestId,
      report: {
        markers: [],
        unparsedLines: [],
        warnings: [
          'No extractable text found in the PDF. The report may be a scanned image. Please review and add markers manually.',
        ],
        sourceMeta: {
          fileName,
          source: 'pdf' as const,
          extractedTextAvailable: false,
          pageCount: totalPages,
        },
      },
    } as ReportWorkerResponse);
    currentRequestId = null;
    return;
  }

  // ---- Match markers via domain layer ----
  sendProgress(1, totalPages, 'matching');
  const matchResults = matchMarkers(lineStrings, markerDictionary);

  // ---- Build report via domain layer ----
  const report = buildReport({
    rawLines: lineStrings,
    matchResults,
    source: 'pdf' as const,
    fileName,
    pageCount: totalPages,
  });

  // Set page numbers on markers by matching rawLine to reconstructed lines.
  const linePageMap = new Map<string, number>();
  for (const line of reconstructedLines) {
    if (!linePageMap.has(line.text)) {
      linePageMap.set(line.text, line.page);
    }
  }

  for (const m of report.markers) {
    if (m.rawLine && linePageMap.has(m.rawLine)) {
      m.page = linePageMap.get(m.rawLine);
    }
  }

  // ---- Return success with the parsed report ----
  send({
    type: 'PARSE_SUCCESS',
    requestId,
    report,
  } as ReportWorkerResponse);

  currentRequestId = null;
}

/**
 * Handle a PARSE_SAMPLE request: return bundled sample report via domain data.
 */
async function handleParseSample(
  req: Extract<ReportWorkerRequest, { type: 'PARSE_SAMPLE' }>,
  send: (msg: ReportWorkerResponse) => void,
) {
  const { requestId } = req;
  currentRequestId = requestId;

  const report = createSampleParsedReport();

  send({
    type: 'PARSE_SUCCESS',
    requestId,
    report,
  } as ReportWorkerResponse);

  currentRequestId = null;
}

/**
 * Handle a CANCEL_PARSE request: signal cancellation for the target request.
 */
function handleCancelParse(
  _req: Extract<ReportWorkerRequest, { type: 'CANCEL_PARSE' }>,
  send: (msg: ReportWorkerResponse) => void,
) {
  const { targetRequestId } = _req;
  if (currentRequestId && currentRequestId === targetRequestId) {
    send({
      type: 'PARSE_ERROR',
      requestId: _req.requestId,
      error: 'Parse cancelled by user.',
      code: 'CANCELED',
    } as ReportWorkerResponse);
    currentRequestId = null;
  }
}

/**
 * Handle an ANALYZE_REPORT request: run the (placeholder) analysis engine
 * over the confirmed markers and return ANALYZE_SUCCESS / ANALYZE_ERROR.
 * Plan 04 replaces buildPlaceholderAnalysis with the real engine.
 */
async function handleAnalyzeReport(
  req: Extract<ReportWorkerRequest, { type: 'ANALYZE_REPORT' }>,
  send: (msg: ReportWorkerResponse) => void,
) {
  const { requestId, markers } = req;
  currentRequestId = requestId;
  try {
    const analysis = buildPlaceholderAnalysis(markers);
    send({
      type: 'ANALYZE_SUCCESS',
      requestId,
      analysis,
    } as ReportWorkerResponse);
  } catch (err) {
    const errorMsg = err instanceof Error ? err.message : String(err);
    send({
      type: 'ANALYZE_ERROR',
      requestId,
      error: `Analysis failed: ${errorMsg}`,
      code: 'UNKNOWN',
    } as ReportWorkerResponse);
  }
  currentRequestId = null;
}

const STATUS_TO_COUNT: Record<MarkerStatus, keyof AnalysisResult['counts']> = {
  good: 'good',
  borderline: 'borderline',
  needs_attention: 'needsAttention',
  concerning: 'concerning',
  unknown: 'unknown',
};

/**
 * Placeholder analysis engine (Plan 03).
 *
 * Deterministic, range-based direction when a numeric value and a
 * numeric reference range are both available; otherwise `unknown`.
 * This is temporary: Plan 04 replaces it with the full analysis engine.
 */
function buildPlaceholderAnalysis(markers: ConfirmedMarker[]): AnalysisResult {
  const counts: AnalysisResult['counts'] = {
    good: 0,
    borderline: 0,
    needsAttention: 0,
    concerning: 0,
    unknown: 0,
  };

  const markerAnalyses: MarkerAnalysis[] = markers.map((m) => {
    let status: MarkerStatus = 'unknown';
    let direction: 'low' | 'high' | 'normal' | 'unknown' = 'unknown';

    const valueLabel = formatValue(m.value, m.unit);
    const rangeLabel = m.refRange
      ? formatRange(m.refRange.min, m.refRange.max, m.refRange.unit)
      : '—';

    if (m.value !== undefined && m.refRange?.min !== undefined && m.refRange?.max !== undefined) {
      if (m.value < m.refRange.min) {
        direction = 'low';
        status = 'needs_attention';
      } else if (m.value > m.refRange.max) {
        direction = 'high';
        status = 'needs_attention';
      } else {
        direction = 'normal';
        status = 'good';
      }
    }

    counts[STATUS_TO_COUNT[status]]++;

    return {
      markerId: m.markerId,
      name: m.name,
      status,
      direction,
      valueLabel,
      rangeLabel,
      rangeSource: m.refRange?.source ?? 'unknown',
      shortMeaning:
        'Placeholder analysis — the full analysis engine is implemented in Plan 04.',
      detailMeaning:
        'This temporary result is based only on the reference range when one is available.',
      whatMayMean: 'Consult a qualified clinician for interpretation of any flagged marker.',
      suggestions: ['Review flagged results with a doctor or qualified clinician.'],
      relatedBodyParts: [],
    };
  });

  return {
    generatedAt: new Date().toISOString(),
    overallText:
      'Placeholder analysis (Plan 03). Plan 04 will replace this with the full analysis engine.',
    counts,
    markers: markerAnalyses,
    systems: [],
    highlights: { good: [], needsAttention: [] },
  };
}

/**
 * Worker entry point: message dispatcher.
 * Every request must carry `requestId` for correlation; stale replies are
 * ignored by the main-thread workerClient.
 */
self.addEventListener('message', (event: MessageEvent) => {
  const data = event.data;

  // Validate minimal shape.
  if (
    typeof data !== 'object' ||
    data === null ||
    !('type' in data) ||
    typeof (data as any).requestId !== 'string'
  ) {
    return; // ignore malformed messages
  }

  const req = data as ReportWorkerRequest;
  const { type } = req;

  // Dispatch by request type.
  // We use an async IIFE so we can `await` inside handlers.
  ;(async () => {
    try {
      switch (type) {
        case 'PARSE_PDF':
          await handleParsePdf(
            req as Extract<ReportWorkerRequest, { type: 'PARSE_PDF' }>,
            (msg) => self.postMessage(msg as ReportWorkerResponse)
          );
          break;

        case 'PARSE_SAMPLE':
          await handleParseSample(
            req as Extract<ReportWorkerRequest, { type: 'PARSE_SAMPLE' }>,
            (msg) => self.postMessage(msg as ReportWorkerResponse)
          );
          break;

        case 'CANCEL_PARSE':
          handleCancelParse(
            req as Extract<ReportWorkerRequest, { type: 'CANCEL_PARSE' }>,
            (msg) => self.postMessage(msg as ReportWorkerResponse)
          );
          break;

        // ---------------------------------------------------
        // ANALYZE_REPORT is wired here with a placeholder analysis so the
        // Plan 03 review flow (Confirm & Analyze -> ANALYZE_SUCCESS -> results)
        // is end-to-end verifiable. Plan 04 replaces buildPlaceholderAnalysis
        // with the real analysis engine.
        // ---------------------------------------------------
        case 'ANALYZE_REPORT':
          await handleAnalyzeReport(
            req as Extract<ReportWorkerRequest, { type: 'ANALYZE_REPORT' }>,
            (msg) => self.postMessage(msg as ReportWorkerResponse)
          );
          break;

        case 'CANCEL_ANALYZE':
          // No-op placeholder; analysis cancellation is deferred to Plan 04.
          break;

        default:
          // Unknown request type — silently ignore.
          // eslint-disable-next-line no-console
          console.warn(`reportWorker: unexpected request type "${type}"`);
          break;
      }
    } catch (err) {
      // Unexpected crash — post an UNKNOWN error so the main thread
      // doesn't hang waiting forever.
      const errorMsg = err instanceof Error ? err.message : String(err);
      const reqId = (data as any).requestId as string | undefined;
      if (reqId) {
        currentRequestId = null;
        self.postMessage({
          type: 'PARSE_ERROR',
          requestId: reqId,
          error: `Worker internal error: ${errorMsg}`,
          code: 'UNKNOWN',
        } as ReportWorkerResponse);
      }
      currentRequestId = null;
    }
  })();
});
