/**
 * Report Web Worker — owns PDF extraction, text/row reconstruction,
 * marker matching, confidence scoring, and normalization.
 *
 * Architecture:
 * - Vite module worker (`type="module"`): `new URL('../workers/reportWorker.ts', import.meta.url)`
 * - Receives typed `postMessage` contracts with `requestId` correlation.
 * - All payloads are structured-clone safe; ArrayBuffer transferred from main thread.
 * - Emits: PARSE_PROGRESS, PARSE_SUCCESS, PARSE_ERROR, PARSE_PROGRESS (matching stage)
 *
 * Worker lifecycle notes (handled by main-thread workerClient):
 * - cancelParses / terminate + recreate worker for retry / timeout handling.
 * - Stale responses ignored via requestId comparison.
 */

<<<<<<< Updated upstream
import type {
  ReportWorkerRequest,
  ReportWorkerResponse,
} from '../workers/workerTypes';
import type { Profile } from '../types/profile';
=======
import type { ReportWorkerResponse } from '../workerTypes';
import { analyzeReport } from '../../domain/analysis/analyzeReport';
import type { Profile } from '../../types/profile';
>>>>>>> Stashed changes

// Initialise pdfjs-dist once on first message.
// We set PDFJS.workerSrc to the pdfjs-dist worker script located in node_modules.
// In a Vite module worker, import.meta.url resolves to the worker's own URL,
// so ../node_modules/ resolves correctly to the project root.
let pdfjsInitialized = false;
let pdfjsPromise: Promise<typeof import('pdfjs-dist')> | null = null;

async function ensurePdfjsInitialized() {
  if (pdfjsInitialized) return;
  pdfjsInitialized = true;
  const pdfjs = await import('pdfjs-dist/build/pdf.mjs');
  // Set workerSrc relative to the worker's import.meta.url.
  // From src/workers/reportWorker.ts, ../node_modules/pdfjs-dist/pdf.worker.mjs
  // resolves to the project-level node_modules, which Vite copies to dist.
  // @ts-expect-error — pdfjs runtime property
  pdfjs.PDFJS.workerSrc = new URL('../node_modules/pdfjs-dist/pdf.worker.mjs', import.meta.url).href;
}

/**
 * Handle a PARSE_PDF request: load PDF, extract text, produce ParsedReport.
 * Steps:
 *   1. Defensive validation of buffer and fileName.
 *   2. Extract pages' text via extractPdfText (which initialises pdfjs-dist).
 *   3. Build ParsedMarkerCandidate[] from raw lines (placeholder matching).
 *   4. Post PARSE_PROGRESS during extraction; post final PARSE_SUCCESS / PARSE_ERROR.
 */
async function handleParsePdf(
  req: ReportWorkerRequest,
  send: (msg: ReportWorkerResponse) => void,
) {
  const { buffer, fileName, profile } = req;

  // ---- Defensive validation (worker-side; main thread also validates) ----
  if (!buffer || buffer.byteLength === 0) {
    send({
      type: 'PARSE_ERROR',
      requestId: req.requestId,
      error: 'Empty PDF buffer.',
      code: 'INVALID_PDF',
    } as ReportWorkerResponse);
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
      requestId: req.requestId,
      error: `Unsupported file type: ${fileName}. Only PDF files are accepted.`,
      code: 'INVALID_PDF',
    } as ReportWorkerResponse);
    return;
  }

  // ---- Progress sender ----
  const sendProgress = (page: number, totalPages: number, stage: 'extracting' | 'matching') => {
    send({
      type: 'PARSE_PROGRESS',
      requestId: req.requestId,
      page,
      totalPages,
      stage,
    } as ReportWorkerResponse);
  };

  // ---- Initialise pdfjs-dist and extract pages text ----
  await ensurePdfjsInitialized();
  const pdfjs = await import('pdfjs-dist/build/pdf.mjs');
  // pdfjs is already initialized; use the globally configured workerSrc.
  // @ts-expect-error — pdfjs runtime type extension
  const pdf = await pdfjs.PDFJS.getDocument({ data: buffer }).promise;
  const totalPages = pdf.numPages;

  // Extract text from each page and post progress.
  const pagesText: Array<{ text: string; page?: number }> = [];

  for (let i = 1; i <= totalPages; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();

    // pdfjs-text items: { str, width, height, ... }
    const strings: string[] = (content.items as Array<{ str: string }>)
      .map((it) => it.str)
      .filter((s) => s.trim().length > 0);

    const rawLine = strings.join(' ').trim();
    pagesText.push({ text: rawLine, page: i });

    sendProgress(i, totalPages, 'extracting');
  }

  // ---- If no extractable text, report success with warnings ----
  const hasExtractableText = pagesText.some((item) => item.text.trim().length > 0);

  if (!hasExtractableText) {
    send({
      type: 'PARSE_SUCCESS',
      requestId: req.requestId,
      report: {
        markers: [],
        unparsedLines: pagesText.map((item) => item.text),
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
    return;
  }

  // ---- Build placeholder marker candidates from extracted lines ----
  // TODO: Detailed marker matching (regex → marker database) is Task 3 (Plan 03).
  // For now, create minimal markers so the Review UI has rows to display.
  const markers = pagesText
    .filter((item) => item.text.length > 0)
    .map((item, idx) => ({
      id: `marker-${req.requestId}-${item.page || idx}`,
      markerId: undefined,
      name: item.text.split(/\s+/)[0] || 'Unknown marker',
      rawValue: undefined,
      value: undefined,
      unit: undefined,
      refRange: undefined,
      rawLine: item.text,
      page: item.page,
      confidence: 0.5,
      reasons: ['auto-extracted; pending review'],
    }));

  // ---- Return success with the parsed report ----
  send({
    type: 'PARSE_SUCCESS',
    requestId: req.requestId,
    report: {
      markers,
      unparsedLines: pagesText.filter((item) => item.text.trim().length === 0).map((item) => item.text),
      warnings: ['Auto-extraction completed. Review and confirm markers.'],
      sourceMeta: {
        fileName,
        source: 'pdf' as const,
        extractedTextAvailable: true,
        pageCount: totalPages,
      },
    },
  } as ReportWorkerResponse);
}

/**
 * Handle a PARSE_SAMPLE request: return a minimal sample report.
 */
async function handleParseSample(
  req: ReportWorkerRequest,
  send: (msg: ReportWorkerResponse) => void,
) {
  send({
    type: 'PARSE_SUCCESS',
    requestId: req.requestId,
    report: {
      markers: [],
      unparsedLines: [],
      warnings: ['Sample report not yet bundled.'],
      sourceMeta: {
        fileName: 'sample.pdf',
        source: 'sample' as const,
        extractedTextAvailable: false,
        pageCount: 0,
      },
    },
  } as ReportWorkerResponse);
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
  const { type, requestId } = req;

  // Dispatch by request type.
  // We use an async IIFE so we can `await` inside handlers.
  ;(async () => {
    try {
      switch (type) {
        case 'PARSE_PDF':
          await handleParsePdf(req, (msg) => send(msg as ReportWorkerResponse));
          break;

        case 'PARSE_SAMPLE':
          await handleParseSample(req, (msg) => send(msg as ReportWorkerResponse));
          break;

        // ---------------------------------------------------
        // The following request types are defined in the shared
        // contracts but deferred to later tasks (Plan 03+):
        //   - CANCEL_PARSE
        //   - ANALYZE_REPORT / CANCEL_ANALYZE
        // For now we silently ignore them; the workerClient on the
        // main thread will map them to appropriate UI actions.
        // ---------------------------------------------------
        case 'CANCEL_PARSE':
        case 'ANALYZE_REPORT':
        case 'CANCEL_ANALYZE':
          // No-op for now; later tasks will implement full lifecycle.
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
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const errorMsg = err instanceof Error ? err.message : String(err);
      send({
        type: 'PARSE_ERROR',
        requestId,
        error: `Worker internal error: ${errorMsg}`,
        code: 'UNKNOWN',
      } as ReportWorkerResponse);
    }
  })();
});