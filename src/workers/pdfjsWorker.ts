/**
 * src/workers/pdfjsWorker.ts
 *
 * Tiny wrapper worker that delegates to pdfjs-dist's built-in worker script.
 * This lets the reportWorker resolve the pdfjs worker URL via Vite module
 * worker syntax without importing pdfjs-dist directly on the main thread.
 *
 * pdfjs-dist's worker entry point is `pdfjs-dist/build/pdf.worker.mjs`.
 * We re-export it so Vite can bundle it as a module worker.
 */

import pdfjsWorker from 'pdfjs-dist/build/pdf.worker.mjs?worker';

export default pdfjsWorker;
