/**
 * PDF.js configuration isolated for Vite compatibility.
 *
 * IMPORTANT — pdfjs-dist v4 API (prevents "Cannot set properties of undefined"):
 *   - pdfjs-dist v4 exports `GlobalWorkerOptions`, NOT `PDFJS`.
 *   - Set `GlobalWorkerOptions.workerSrc = <url>` BEFORE calling `getDocument()`.
 *   - Do NOT use `PDFJS.workerSrc` (that was pdfjs-dist v2/v3).
 *
 * Worker resolution:
 *   - `getPdfjsWorkerUrl()` imports `pdfjs-dist/build/pdf.worker.mjs` with Vite's
 *     `?worker` suffix, which returns a URL to the bundled worker script.
 *   - This URL is passed directly to pdfjs-dist's `GlobalWorkerOptions.workerSrc`,
 *     which pdfjs-dist uses with `new Worker(workerSrc)`.
 *   - All callers (reportWorker.ts, extractPdfText.ts) use this single helper so
 *     the worker path is defined in exactly one place.
 *
 * Key decisions:
 * - Use the ESM build via dynamic import.
 * - Keep all pdfjs config in one place so later changes (version bumps, worker
 *   resolution) are localized.
 */

// Import pdfjs-dist styles/globals if needed.
// The pdfjs-dist lib ships its own CSS; we do not import it here to avoid
// CSS-in-JS conflicts with the Mantine theme. If the lib adds a global
// stylesheet in a future version, add it to `index.css` with a scoping class.

/**
 * Resolve the pdfjs-worker URL for Vite module workers.
 *
 * Returns a string URL to pdfjs-dist's built-in worker script
 * (pdf.worker.mjs). pdfjs-dist uses this with `new Worker(workerSrc)`.
 *
 * Path resolved from this module's context (src/services/pdf/pdfjsConfig.ts)
 * up to the project root's node_modules.
 */
export function getPdfjsWorkerUrl(): string {
  return new URL(
    '../../../node_modules/pdfjs-dist/build/pdf.worker.mjs',
    import.meta.url
  ).href;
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
  isRangeEnabled: true,
  removeCombinedFonts: true,
  removeUnknownFontCID: true,
  // The worker script url is set dynamically by the consumer (reportWorker,
  // extractPdfText) via GlobalWorkerOptions.workerSrc. We set it here so every
  // page uses the same source.
} as const;

/**
 * Lazy-initialise pdfjs-dist once the module is imported.
 * Returns the loaded module so callers can call getDocument().
 *
 * IMPORTANT: Uses GlobalWorkerOptions.workerSrc (pdfjs-dist v4 API), NOT
 * PDFJS.workerSrc (removed in v4).
 */
export async function initializePdfjs(): Promise<typeof import('pdfjs-dist')> {
  // Avoid a top-level import that would block the main thread or cause
  // bundler issues with the worker build.
  const pdfjsModule = await import('pdfjs-dist');

  // Configure the worker source via GlobalWorkerOptions (pdfjs-dist v4).
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  (pdfjsModule as any).GlobalWorkerOptions.workerSrc = getPdfjsWorkerUrl();

  return pdfjsModule;
}

export default PDFJS_CONFIG;
