/**
 * src/services/pdf/extractPdfMain.ts
 *
 * PDF text extraction service running on the MAIN THREAD.
 *
 * Responsibilities:
 * - Load a PDF from an ArrayBuffer using pdfjs-dist.
 * - Extract per-page text content.
 * - Emit per-page progress callbacks so the UI can update a progress bar.
 * - Return structured text items plus a flag indicating whether extractable
 *   text was found.
 * - Map known pdfjs errors to user-actionable codes (NO_TEXT, INVALID_PDF,
 *   PASSWORD_PROTECTED, UNKNOWN).
 *
 * PDF ArrayBuffer is expected to come from the main thread (File API).
 *
 * Loading state flow (handled by the store):
 *   idle → parsing → success | error
 * with per-page progress updates during extraction.
 */

import { getPdfjsWorkerUrl } from './pdfjsConfig';
import type { ParsedReport } from '../../types/report';
import { buildReport } from '../../domain/report/buildReport';
import { matchMarkers } from '../../domain/report/matchMarkers';
import { markerDictionary } from '../../domain/markers/markerDictionary';

// Local type for pdfjs-dist text items (pdfjs-dist does not export types)
type PdfTextItem = {
  str: string;
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  page?: number;
};

type ExtractOptions = {
  /** Called after each page is extracted. */
  onProgress: (page: number, totalPages: number, stage: 'extracting') => void;
  /** Called when a non-fatal warning should be surfaced. */
  onWarning?: (message: string) => void;
};

/**
 * Error codes returned by extractPdfBuffer on failure.
 */
export type PdfErrorCode = 'NO_TEXT' | 'INVALID_PDF' | 'PASSWORD_PROTECTED' | 'UNKNOWN';

export type PdfExtractResult =
  | { ok: true; report: ParsedReport }
  | { ok: false; error: string; code: PdfErrorCode };

/**
 * Map pdfjs error names to our standardized error codes.
 */
function mapErrorCode(err: Error): { code: PdfErrorCode; message: string } {
  const errName = (err.name || err.message || 'UNKNOWN').toLowerCase();

  if (/password/.test(errName)) {
    return { code: 'PASSWORD_PROTECTED', message: 'This PDF is password-protected.' };
  }
  if (/invalid|format/.test(errName)) {
    return { code: 'INVALID_PDF', message: 'The file is not a valid PDF.' };
  }
  if (/no text|extract/.test(errName)) {
    return {
      code: 'NO_TEXT',
      message:
        'The PDF contains no extractable text (it may be a scanned image). Please review and add markers manually.',
    };
  }
  return { code: 'UNKNOWN', message: `PDF extraction failed: ${err.message}` };
}

/**
 * Extract text from all pages of a PDF buffer.
 *
 * @param pdfBuffer - ArrayBuffer containing the PDF data
 * @param options - Callbacks for progress and warnings
 * @returns ParsedReport with matched markers, unparsed lines, warnings, sourceMeta
 */
export async function extractPdfBuffer(
  pdfBuffer: ArrayBuffer,
  options: ExtractOptions,
): Promise<PdfExtractResult> {
  const { onProgress, onWarning } = options;

  // Lazy-initialise pdfjs-dist and set the worker source.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const pdfjs: any = await import('pdfjs-dist');
  pdfjs.GlobalWorkerOptions.workerSrc = getPdfjsWorkerUrl();

  const pdf = await pdfjs.getDocument({ data: pdfBuffer }).promise;
  const totalPages = pdf.numPages;

  // Collect raw text items per page (position info retained for domain layer).
  const pagesText: Array<{ items: PdfTextItem[]; page: number }> = [];

  for (let i = 1; i <= totalPages; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    const items = content.items as unknown as PdfTextItem[];
    pagesText.push({ items, page: i });

    onProgress(i, totalPages, 'extracting');
  }

  // ---- Use domain layer for position-aware line reconstruction ----
  const { parsePdfTextPages } = await import('../../domain/report/parsePdfText');
  const reconstructedLines = parsePdfTextPages(pagesText);
  const lineStrings = reconstructedLines.map((line) => line.text);

  // ---- If no extractable text, report success with warnings (manual review path) ----
  const hasExtractableText = lineStrings.some((t) => t.trim().length > 0);

  if (!hasExtractableText) {
    return {
      ok: true,
      report: {
        markers: [],
        unparsedLines: [],
        warnings: [
          'No extractable text found in the PDF. The report may be a scanned image. Please review and add markers manually.',
        ],
        sourceMeta: {
          fileName: undefined,
          source: 'pdf',
          extractedTextAvailable: false,
          pageCount: totalPages,
        },
      },
    };
  }

  // ---- Match markers via domain layer ----
  const matchResults = matchMarkers(lineStrings, markerDictionary);

  // ---- Build ParsedReport via domain layer ----
  const report = buildReport({
    rawLines: lineStrings,
    matchResults,
    source: 'pdf',
    fileName: undefined,
    pageCount: totalPages,
  });

  // Surface low-confidence / duplicate warnings
  for (const warning of report.warnings) {
    onWarning?.(warning);
  }

  return { ok: true, report };
}

/**
 * Extract text from a PDF File (from <input type="file"> or drag-and-drop).
 * Convenience wrapper around extractPdfBuffer that reads the file as an
 * ArrayBuffer.
 */
export async function extractPdfFile(
  file: File,
  options: ExtractOptions,
): Promise<PdfExtractResult> {
  const arrayBuffer = await file.arrayBuffer();
  return extractPdfBuffer(arrayBuffer, options);
}

export type { PdfTextItem, ExtractOptions };
export { mapErrorCode };
