/**
 * PDF text extraction service running inside the report Web Worker.
 *
 * Responsibilities:
 * - Load a PDF from an ArrayBuffer using pdfjs-dist.
 * - Extract per-page text content.
 * - Emit per-page progress messages via postMessage so the main thread can
 *   update a progress bar.
 * - Return structured text items (lines with position info when available)
 *   plus a flag indicating whether extractable text was found.
 * - Map known pdfjs errors to user-actionable codes (NO_TEXT, INVALID_PDF,
 *   PASSWORD_PROTECTED, UNKNOWN).
 *
 * The function runs to completion inside the worker; it does NOT return a
 * value to the main thread directly. Instead it postMesages:
 *   - PARSE_PROGRESS { page, totalPages, stage }
 *   - PARSE_SUCCESS { report: ParsedReport } or PARSE_ERROR { error, code }
 *
 * PDF ArrayBuffer is expected to be received as a transferable so zero-copy
 * is possible. The worker defensively validates the buffer and file type.
 */

import { getPdfjsWorkerUrl } from './pdfjsConfig';
import type {
  ReportWorkerRequest,
  ReportWorkerResponse,
} from '../../workers/workerTypes';
import type { ParsedMarkerCandidate } from '../../types/marker';

// Types local to this worker module
type TextItem = {
  /** Raw text string from the page */
  text: string;
  /** Optional page number (1-indexed) */
  page?: number;
};

/**
 * Extract text from all pages of a PDF.
 * @param pdfBuffer - ArrayBuffer containing the PDF data (transferable)
 * @param onProgress - Callback to post progress messages back to main thread
 * @returns Promise resolving to { pagesText: TextItem[], hasExtractableText: boolean }
 */
async function extractPagesText(
  pdfBuffer: ArrayBuffer,
  onProgress: (page: number, totalPages: number, stage: 'extracting') => void,
): Promise<{ pagesText: TextItem[]; hasExtractableText: boolean }> {
  // Lazy-initialise pdfjs-dist and set the worker source.
  const pdfjs: any = await import('pdfjs-dist');
  pdfjs.GlobalWorkerOptions.workerSrc = (typeof getPdfjsWorkerUrl === 'function'
    ? getPdfjsWorkerUrl()
    : new URL('../workers/pdfjsWorker.ts', import.meta.url).href);
  // eslint-disable-next-line no-console
  console.log('[extractPdfText] pdfjs-dist initialized, workerSrc =', pdfjs.GlobalWorkerOptions.workerSrc);

  const pdf = await pdfjs.getDocument({ data: pdfBuffer }).promise;
  const totalPages = pdf.numPages;
  const pagesText: TextItem[] = [];

  for (let i = 1; i <= totalPages; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();

    // pdfjs-text content items: { str, width, height, ... }
    const strings: string[] = (content.items as Array<{ str: string }>)
      .map((item) => item.str)
      .filter((s) => s.trim().length > 0);

    if (strings.length > 0) {
      // Join strings with spaces; preserve a raw joined line per page.
      const rawLine = strings.join(' ').trim();
      pagesText.push({ text: rawLine, page: i });
    } else {
      // Page had no extractable text strings.
      pagesText.push({ text: '', page: i });
    }

    // Post progress after each page.
    onProgress(i, totalPages, 'extracting');
  }

  const hasExtractableText = pagesText.some((item) => item.text.trim().length > 0);

  return { pagesText, hasExtractableText };
}

/**
 * Map pdfjs/error codes to our standardized error codes.
 */
type ErrorCode = NonNullable<
  Extract<ReportWorkerResponse, { type: 'PARSE_ERROR' }>['code']
>;

function mapErrorCode(
  err: Error,
): { code: ErrorCode; message: string } {
  const errName = err.name || err.message || 'UNKNOWN';

  if (/password|err/i.test(errName)) {
    return { code: 'PASSWORD_PROTECTED', message: 'This PDF is password-protected.' };
  }
  if (/invalid|format/i.test(errName)) {
    return { code: 'INVALID_PDF', message: 'The file is not a valid PDF.' };
  }
  if (/no text|extract/i.test(errName)) {
    return { code: 'NO_TEXT', message: 'The PDF contains no extractable text (it may be a scanned image).' };
  }
  return { code: 'UNKNOWN', message: `PDF extraction failed: ${err.message}` };
}

/**
 * Report worker entry point.
 * Listens for message events and dispatches to the appropriate handler.
 * Lifecycle: parse PDF -> extract text per page -> return structured results.
 */
self.addEventListener('message', async (event: MessageEvent) => {
  const request = event.data;

  // Validate we have a request object with a requestId
  if (
    typeof request !== 'object' ||
    request === null ||
    !( 'type' in request) ||
    typeof (request as any).requestId !== 'string'
  ) {
    // Ignore malformed messages
    return;
  }

  const req = request as ReportWorkerRequest;
  const { type, requestId } = req;

  // ---------------------------------------------------
  // PARSE_PDF: Load PDF, extract text, produce ParsedReport
  // ---------------------------------------------------
  if (type === 'PARSE_PDF') {
    const { buffer, fileName } = req;

    // Defensive validation on the worker side (main thread also validates).
    if (!buffer || buffer.byteLength === 0) {
      self.postMessage({
        type: 'PARSE_ERROR',
        requestId,
        error: 'Empty PDF buffer.',
        code: 'INVALID_PDF',
      } as ReportWorkerResponse);
      return;
    }

    // Validate file type from fileName suffix.
    const lowerName = fileName.toLowerCase();
    if (
      !(
        lowerName.endsWith('.pdf') ||
        lowerName.endsWith('.PDF')
      )
    ) {
      self.postMessage({
        type: 'PARSE_ERROR',
        requestId,
        error: `Unsupported file type: ${fileName}. Only PDF files are accepted.`,
        code: 'INVALID_PDF',
      } as ReportWorkerResponse);
      return;
    }

    // Progress handler that posts PARSE_PROGRESS back to main thread.
    const onProgress = (page: number, totalPages: number, stage: 'extracting' | 'matching') => {
      self.postMessage({
        type: 'PARSE_PROGRESS',
        requestId,
        page,
        totalPages,
        stage,
      } as ReportWorkerResponse);
    };

    try {
      // --- Phase 1: Extract raw text from PDF pages ---
      const { pagesText, hasExtractableText } = await extractPagesText(buffer, onProgress);

      if (!hasExtractableText) {
        // No text could be extracted — this is not a hard error but routes
        // the user to manual review. We still report success with an empty
        // marker list and a warning so the UI can show the "no text" path.
        self.postMessage({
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
              source: 'pdf',
              extractedTextAvailable: false,
              pageCount: pagesText.length,
            },
          },
        } as ReportWorkerResponse);
        return;
      }

      // --- Phase 2: Build ParsedMarkerCandidate entries from extracted text ---
      // TODO: Phase 2 (review step) will map regex patterns to markers.
      // For now, we create a minimal ParsedReport with the raw lines so the
      // review UI has something to display. The detailed marker matching will
      // be implemented in Task 3 (Plan 03).

      const markers: ParsedMarkerCandidate[] = pagesText
        .filter((item) => item.text.length > 0)
        .map((item, idx) => ({
          id: `marker-${requestId}-${item.page || idx}`,
          markerId: undefined,
          name: item.text.split(/\s+/)[0] || 'Unknown marker',
          rawValue: undefined,
          value: undefined,
          unit: undefined,
          refRange: undefined,
          rawLine: item.text,
          page: item.page,
          confidence: 0.5, // default until matching runs
          reasons: ['auto-extracted; pending review'],
        }));

      self.postMessage({
        type: 'PARSE_SUCCESS',
        requestId,
        report: {
          markers,
          unparsedLines: pagesText.filter((item) => item.text.length === 0).map((item) => item.text),
          warnings: ['Auto-extraction completed. Review and confirm markers.'],
          sourceMeta: {
            fileName,
            source: 'pdf',
            extractedTextAvailable: true,
            pageCount: pagesText.length,
          },
        },
      } as ReportWorkerResponse);
    } catch (err: any) {
      const { code, message } = mapErrorCode(err);
      self.postMessage({
        type: 'PARSE_ERROR',
        requestId,
        error: message,
        code,
      } as ReportWorkerResponse);
    }
    return;
  }

  // ---------------------------------------------------
  // PARSE_SAMPLE: Return a bundled sample report (no PDF involved)
  // ---------------------------------------------------
  if (type === 'PARSE_SAMPLE') {
    // TODO: import sample report data once data/ directory exists.
    // For now, emit a minimal success response so the client doesn't crash.
    self.postMessage({
      type: 'PARSE_SUCCESS',
      requestId,
      report: {
        markers: [],
        unparsedLines: [],
        warnings: ['Sample report not yet bundled.'],
        sourceMeta: {
          fileName: 'sample.pdf',
          source: 'sample',
          extractedTextAvailable: false,
          pageCount: 0,
        },
      },
    } as ReportWorkerResponse);
    return;
  }

  // ---------------------------------------------------
  // Unknown request type — ignore
  // ---------------------------------------------------
  // (CANCEL_PARSE, ANALYZE_REPORT, etc. are handled by later tasks;
  // for now we just log and return.)
  // eslint-disable-next-line no-console
  console.warn(`reportWorker: unexpected request type "${type}"`);
});