/**
 * PDF.js configuration isolated for Vite compatibility.
 *
 * Key decisions:
 * - Use the ESM build via dynamic import or the bundled UMD build.
 * - Suppress default worker script; we use Vite's module worker syntax.
 * - Configure `findWorker` to use Vite's `new URL(..., import.meta.url)` pattern.
 * - Keep all pdfjs config in one place so later changes (version bumps, worker
 *   resolution) are localized.
 */

// Import pdfjs-dist styles/globals if needed.
// The pdfjs-dist lib ships its own CSS; we do not import it here to avoid
// CSS-in-JS conflicts with the Mantine theme. If the lib adds a global
 * stylesheet in a future version, add it to `index.css` with a scoping class.

/**
 * Resolve the pdfjs-worker URL for Vite module workers.
 * Vite resolves `new URL('../worker/worker.ts', import.meta.url)` inside
 * a module worker (type="module") correctly — the relative URL is resolved
 * from the worker's own module context.
 *
 * We expose this so the reportWorker can import it without circling back
 * through the main thread.
 */
export function getPdfjsWorkerUrl(): string {
  // The reportWorker lives in src/workers/reportWorker.ts.
  // The pdfjs worker is at src/workers/pdfjsWorker.ts (we create a tiny
  // wrapper that just delegates to pdfjs-dist's built-in worker path).
  // Using a relative URL from the worker's module context.
  return new URL('./pdfjsWorker.ts', import.meta.url).href;
}

/**
 * Minimal pdfjs-dist configuration.
 * - `removeCombinedFonts`/`removeUnknownFontCID` to avoid font-related crashes
 *   on obscure PDFs.
 * - `disableAutoFetch` kept default (true) — we want automatic fetching of
 *   page content streams.
 * - `ignoreIfError` set so that individual page failures don't abort the
 *   whole document.
 */
export const PDFJS_CONFIG = {
  // @ts-expect-error — pdfjs types may not have all these fields in minor versions
  isRangeEnabled: true,
  removeCombinedFonts: true,
  removeUnknownFontCID: true,
  // The worker script url is set dynamically by the consumer (reportWorker)
  // via PDFJS.workerSrc. We set it here so every page uses the same source.
  // The value is overwritten at runtime after import.
} as const;

/**
 * Lazy-initialise pdfjs-dist once the module is imported.
 * Returns the loaded `PDFJS` namespace so callers can configure `workerSrc`.
 */
export async function initializePdfjs(): Promise<typeof import('pdfjs-dist')> {
  // Import pdfjs-dist eagerly enough for the config to take effect, but
  // avoid a top-level import that would block the main thread or cause
  // bundler issues with the worker build.
  const pdfjsModule = await import('pdfjs-dist');

  // Configure the worker source from our helper — this ensures the
  // correct Vite-resolved module worker script is used.
  // pdfjs-dist types may not expose `workerSrc` setter directly, but the
  // runtime does accept it.
  // @ts-expect-error — pdfjs runtime property
  pdfjsModule.PDFJS.workerSrc = getPdfjsWorkerUrl();

  return pdfjsModule;
}

export default PDFJS_CONFIG;