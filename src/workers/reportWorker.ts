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

import {
  ReportWorkerRequest,
  ReportWorkerResponse,
} from './workerTypes';
import { parsePdfTextPages } from '../domain/report/parsePdfText';
import { matchMarkers } from '../domain/report/matchMarkers';
import { buildReport } from '../domain/report/buildReport';
import { markerDictionary } from '../domain/markers/markerDictionary';
import { createSampleParsedReport } from '../data/sampleReport';
import { analyzeReport } from '../domain/analysis/analyzeReport';
import { getPdfjsWorkerUrl } from '../services/pdf/pdfjsConfig';

// Initialise pdfjs-dist once on first message.
// We set GlobalWorkerOptions.workerSrc via getPdfjsWorkerUrl() which resolves
// to the Vite module worker wrapper at src/workers/pdfjsWorker.ts.
let pdfjsInitialized = false;

// Tracks the in-flight request so CANCEL_PARSE can target it.
let currentRequestId: string | null = null;

async function ensurePdfjsInitialized() {
  if (pdfjsInitialized) return;
  pdfjsInitialized = true;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const pdfjs: any = await import('pdfjs-dist');
  pdfjs.GlobalWorkerOptions.workerSrc = getPdfjsWorkerUrl();
  // eslint-disable-next-line no-console
  console.log('[reportWorker] pdfjs-dist initialized, workerSrc =', getPdfjsWorkerUrl());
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
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const pdfjs: any = await import('pdfjs-dist');
  const pdf = await pdfjs.getDocument({ data: buffer }).promise;
  const totalPages = pdf.numPages;
  // eslint-disable-next-line no-console
  console.log(`[reportWorker] PDF loaded: ${fileName}, ${totalPages} pages, requestId=${requestId}`);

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
 * Handle an ANALYZE_REPORT request: run the real analysis engine over the
 * confirmed markers and return ANALYZE_SUCCESS / ANALYZE_ERROR.
 */
async function handleAnalyzeReport(
  req: Extract<ReportWorkerRequest, { type: 'ANALYZE_REPORT' }>,
  send: (msg: ReportWorkerResponse) => void,
) {
  const { requestId, markers, profile } = req;
  currentRequestId = requestId;
  try {
    const analysis = analyzeReport(markers, profile ?? null);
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

/**
 * Handle a CANCEL_ANALYZE request: signal cancellation for the target request.
 */
function handleCancelAnalyze(
  _req: Extract<ReportWorkerRequest, { type: 'CANCEL_ANALYZE' }>,
  send: (msg: ReportWorkerResponse) => void,
) {
  const { targetRequestId } = _req;
  if (currentRequestId && currentRequestId === targetRequestId) {
    send({
      type: 'ANALYZE_ERROR',
      requestId: _req.requestId,
      error: 'Analysis cancelled by user.',
      code: 'CANCELED',
    } as ReportWorkerResponse);
    currentRequestId = null;
  }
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
    // eslint-disable-next-line no-console
    console.warn('[reportWorker] ignoring malformed message');
    return; // ignore malformed messages
  }

  const req = data as ReportWorkerRequest;
  const { type, requestId } = req;

  // eslint-disable-next-line no-console
  console.log(`[reportWorker] received request type="${type}" requestId=${requestId}`);

  // Dispatch by request type.
  // We use an async IIFE so we can `await` inside handlers.
  ;(async () => {
    try {
      switch (type) {
        case 'PARSE_PDF':
          await handleParsePdf(
            req as Extract<ReportWorkerRequest, { type: 'PARSE_PDF' }>,
            (msg) => {
              // eslint-disable-next-line no-console
              console.log(
                `[reportWorker] responding type="${msg.type}" requestId=${requestId}`
              );
              self.postMessage(msg as ReportWorkerResponse);
            }
          );
          break;

        case 'PARSE_SAMPLE':
          await handleParseSample(
            req as Extract<ReportWorkerRequest, { type: 'PARSE_SAMPLE' }>,
            (msg) => {
              // eslint-disable-next-line no-console
              console.log(
                `[reportWorker] responding type="${msg.type}" requestId=${requestId}`
              );
              self.postMessage(msg as ReportWorkerResponse);
            }
          );
          break;

        case 'CANCEL_PARSE':
          handleCancelParse(
            req as Extract<ReportWorkerRequest, { type: 'CANCEL_PARSE' }>,
            (msg) => {
              // eslint-disable-next-line no-console
              console.log(
                `[reportWorker] responding type="${msg.type}" requestId=${requestId}`
              );
              self.postMessage(msg as ReportWorkerResponse);
            }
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
            (msg) => {
              // eslint-disable-next-line no-console
              console.log(
                `[reportWorker] responding type="${msg.type}" requestId=${requestId}`
              );
              self.postMessage(msg as ReportWorkerResponse);
            }
          );
          break;

        case 'CANCEL_ANALYZE':
          handleCancelAnalyze(
            req as Extract<ReportWorkerRequest, { type: 'CANCEL_ANALYZE' }>,
            (msg) => {
              // eslint-disable-next-line no-console
              console.log(
                `[reportWorker] responding type="${msg.type}" requestId=${requestId}`
              );
              self.postMessage(msg as ReportWorkerResponse);
            }
          );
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
      // eslint-disable-next-line no-console
      console.error(`[reportWorker] crash handling type="${type}" requestId=${reqId}:`, errorMsg);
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
