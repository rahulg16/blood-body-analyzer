# Report — Plan 02 Task 3: Upload UI + worker hook

Branch: `impl/blood-body-analyzer` (untracked work, not committed — awaiting user approval)

## Files created
- `src/features/upload/components/PdfUploadDropzone.tsx` — upload step UI
- `src/features/upload/components/ParseProgress.tsx` — existed as draft; reviewed + enhanced (manual-review CTA on no-text)
- `src/features/upload/hooks/usePdfImport.ts` — existed as draft; reviewed + fixed (broken retry, missing clear-error wiring, exposed `setError`)

## Files modified
- `src/store/useAnalyzerStore.ts` — added `clearImportError(): void` action (type decl at line 84, impl at line 247). `startPdfImport(file)` and `loadSampleReport()` were already wired to `createReportWorkerClient` (Plan 01-2 work); they validate type/size, transfer the PDF `ArrayBuffer` via `[arrayBuffer]` transfer list, and route `PARSE_PROGRESS`/`PARSE_SUCCESS`/`PARSE_ERROR` through `runParseRequest` with `requestId` correlation (stale responses ignored by `workerClient`).
- `src/App.tsx` — `step === 'upload'` now renders `<PdfUploadDropzone />` instead of the placeholder `EmptyState`/`ProfileSummary`.

## What was fixed in the pre-existing drafts
- `usePdfImport.ts`: `handleFileSelect` nulled `file` on error, so `handleRetry()` (`if (!file) return`) never re-dispatched — the file is now kept on error so Retry works. `handleClearError()` was a no-op — now calls `clearImportError()` to reset store `importStatus` to `'idle'`. Exposed `setError` so dropzone rejections share one error state.
- `PdfUploadDropzone.tsx`: used the react-dropzone hook API (`getRootProps`/`getInputProps`) against `@mantine/dropzone`'s `Dropzone` **component**, which is not a hook — rewrote to the Mantine component API (`onDrop`/`onReject`, `DropzoneIdle/Accept/Reject`, `useDropzoneContext`-style status components). Removed the hook-defined-inside-component anti-pattern (`useDropzoneErrorState` with eslint-disable). Single error state via hook `setError`; clearable via "Clear error".
- `ParseProgress.tsx`: added a dimmed manual-review note when `sourceMeta.extractedTextAvailable === false` (scanned/no-text PDFs route to the review step rather than silent failure).
- `App.tsx`: removed the `if (profile) return <ProfileSummary />` branch that blocked the dropzone from ever rendering after profile setup.

## Requirement coverage
| Requirement | Status |
|---|---|
| `usePdfImport`: validate .pdf + size before dispatch | Store validates (dropzone `accept`/`maxSize` catches it first; store is belt-and-suspenders) |
| ArrayBuffer + transfer list (zero-copy) | `startPdfImport` → `file.arrayBuffer()` → `runParseRequest(..., [arrayBuffer])` |
| Handles PARSE_PROGRESS / SUCCESS / ERROR | Store `runParseRequest` updates `parseProgress`, sets `parsedReport` + `step: 'review'` on success, `importStatus: 'error'` on failure |
| Cancel / retry | `cancelPdfImport` / `handleRetry` (re-dispatches kept file) |
| Ignore stale responses via requestId | `workerClient.onRequest` scopes to requestId; client drops non-pending/stale replies |
| Dropzone: PDF accept, file meta, load-sample, clear error | `accept: {'application/pdf': ['.pdf']}`, name + MB badge, "Use sample report", "Clear error" button |
| Progress: page X/Y, retry, manual-review CTA on no-text | `page X of Y` + stage in ParseProgress; retry button; note + review-step routing when no text |
| On success: store `parsedReport`, advance to `review` | Store sets both on `PARSE_SUCCESS` |
| Sample report → `loadSampleReport()` | "Use sample report" button |
| Mantine only, no Tailwind | `@mantine/core`, `@mantine/dropzone` only |
| Worker-first parsing | Main thread never touches pdfjs / domain layer |
| No raw PDF persistence | Nothing persisted; IndexedDB storage is a later task |
| TypeScript strict | `tsc -p tsconfig.app.json --noEmit` clean |

## Manual verification performed
1. `npx tsc -p tsconfig.app.json --noEmit` — clean, no errors.
2. `npm run build` (`tsc -b && vite build`) — passes ✅. Emits `dist/assets/reportWorker-*.js` (worker chunk) alongside app chunks. Only pre-existing warning: `pdf.worker.mjs` URL unresolved at build time (intentional, resolved at runtime).
3. `npm run dev` — Vite dev server starts on `http://localhost:5173` without errors.

## UI flow (code-verified; no browser available in this environment for live interaction)
Profile → upload: `<PdfUploadDropzone>` renders.
- User drops/chooses a PDF → `onDrop` → `handleFileSelect` → store `startPdfImport` → worker parses in background; UI stays responsive.
- During parse: `ParseProgress` card shows `stage — page X of Y` + striped progress bar + Cancel.
- Success: store sets `parsedReport`, `step: 'review'`; ParseProgress shows teal success alert ("N marker(s) found", pages, warning). Scanned/no-text PDF shows the manual-review note. App switches to review EmptyState.
- Error: red alert + "Try again" (re-dispatches same file) + "Clear error".
- "Use sample report" → `loadSampleReport()` → same success path with bundled sample data.
- Wrong type / over 10 MB → dropzone rejection → clearable error alert.

## Desktop / mobile
Layout uses Mantine `Stack`/`Group` with `wrap="wrap"`, fluid `Card`, no fixed widths (only a `maxWidth: 300` style hint on the dropzone description). No fixed pixel heights. Verified by code inspection and successful build; live narrow-screen rendering could not be checked because no browser is available in this environment.

## Console errors/warnings
None introduced. Build's `pdf.worker.mjs` note is pre-existing and intentional.

## Build result
`npm run build` ✅ passes cleanly.

## Next step
Run `git commit` (requires explicit user approval per AGENTS.md — not done here), then push.