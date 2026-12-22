const pdfjs = require('pdfjs-dist');

/** @typedef {import('pdfjs-dist').PDFDocument} PDFDocument */
/** @typedef {import('pdfjs-dist').PDFPageProxy} PDFPageProxy */
/** @typedef {import('pdfjs-dist').TextItem} TextItem */

/** @typedef {{onProgress: (page: number, totalPages: number, stage: string) => void, onWarning: (message: string) => void}} ExtractOptions */

/** @typedef {{str: string, x: number, y: number, width: number, height: number}[]> TextItems */
/** @typedef {{str: string, page: number, x: number, y: number, width: number}[]} ReconstructedLine */

/** @typedef {{pageCount: number, lines: ReconstructedLine[], extractedAt: string}} ParsedReport */

/** Extract text from PDF pages using pdfjs-dist. */
pdfjs.getDocument = pdfjs.getDocument;

/** @type {any} */
pdfjs.GlobalWorkerOptions = {
  // Worker message handler
  onmessage: () => {},
};

/** Extract text from PDF pages using pdfjs-dist. */
module.exports.extractPdfBuffer = async function extractPdfBuffer(pdfBuffer, options = {}) {
  const { onProgress = () => {}, onWarning = () => {} } = options;

  try {
    // pdfjs-dist v6 expects data as { data: Uint8Array }
    const pdf = await pdfjs.getDocument({ data: new Uint8Array(pdfBuffer) }).promise;
    const totalPages = pdf.numPages;

    const pagesText = [];

    for (let i = 1; i <= totalPages; i++) {
      const page = await pdf.getPage(i);
      const content = await page.getTextContent();

      const items = content.items.map(item => ({
        str: item.str,
        width: item.width,
        height: item.height,
        x: item.x,
        y: item.y,
      }));

      pagesText.push({ items, page: i });

      if (onProgress) {
        onProgress(i, totalPages, 'extracting');
      }
    }

    // Use simple text extraction - concatenate all text items
    let allText = '';
    for (const pageData of pagesText) {
      for (const item of pageData.items) {
        if (item.str && item.str.trim()) {
          allText += item.str + ' ';
        }
      }
    }

    const report = {
      pageCount: totalPages,
      text: allText.trim(),
      extractedAt: new Date().toISOString(),
    };

    return { ok: true, report };
  } catch (error) {
    console.error('PDF parsing error:', error);
    return {
      ok: false,
      error: error instanceof Error ? error.message : 'Unknown PDF parsing error',
    };
  }
};