# REPORT — Plan 02: PDF Upload & Web Worker Parsing

## Summary

Implemented Plan 02 (PDF Upload & Web Worker Parsing) for the Blood Body Analyzer project. All tasks completed: worker contract wired to domain layer, domain layer verified, and upload UI + worker hook built with Mantine.

## Files Created

### `src/features/upload/hooks/usePdfImport.ts`
React hook wrapping the Zustand store's worker-backed actions with UI-friendly state:
- `file` / `selectedFileName` — currently selected file metadata
- `error` — validation/parse error message
- `importStatus`, `parseProgress`, `parsedReport` — derived from store
- `isParsing`, `hasError`, `hasReport` — convenience flags
- `handleFileSelect(file)` — validates, dispatches PARSE_PDF to worker, catches errors
- `handleCancel()` — cancels import, resets file/error state
- `handleRetry()` — re-dispatches the same file
- `handleClearError()` — clears local error state
- `handleLoadSample()` — dispatches PARSE_SAMPLE to worker

### `src/features/upload/components/ParseProgress.tsx`
Mantine-based progress UI showing:
- Success alert: marker count, file name, page count, first warning
- Error alert: parse error message
- In-progress card: Progress bar with page X/Y, stage label (extracting/matching), Cancel button

### `src/features/upload/components/PdfUploadDropzone.tsx`
Main upload UI using `@mantine/dropzone` component:
- Drag-and-drop dropzone (PDF only, max 10 MB)
- File icon, title, description, "Choose PDF file" button
- File metadata badge (name, size) with Cancel button during parsing
- Validation error alerts (red) with Clear error button
- ParseProgress component inline
- "Use sample report" button and "Try again" button

## Files Modified

### `src/workers/reportWorker.ts`
Rewired to use the pure domain layer instead of inline extraction:
- Imports `parsePdfTextPages` from `../domain/report/parsePdfText` for position-aware line reconstruction
- Imports `matchMarkers` from `../domain/report/matchMarkers` with `markerDictionary` for marker matching
- Imports `buildReport` from `../domain/report/buildReport` for report assembly
- Imports `createSampleParsedReport` from `../data/sampleReport` for PARSE_SAMPLE
- Extracts full pdfjs text items (with position info) per page, passes to domain `parsePdfTextPages`
- Sets page numbers on markers by matching `rawLine` to reconstructed lines
- Handles `CANCEL_PARSE` by posting `PARSE_ERROR` with code `CANCELED`
- Tracks `currentRequestId` for cancellation targeting

### `src/store/useAnalyzerStore.ts`
Wired worker-backed actions to the report worker client:
- Added module-level lazy worker + `ReportWorkerClient` creation
- Added `MAX_PDF_SIZE` constant (10 MB)
- Added `ParseRequestInput` type for PARSE_PDF / PARSE_SAMPLE inputs
- Added `runParseRequest()` helper: sends request, listens for terminal response, resolves/rejects promise, updates `parseProgress` on progress messages
- `startPdfImport(file)`: validates `.pdf` extension and size on main thread, transfers ArrayBuffer to worker, sets `step: 'review'` on success
- `loadSampleReport()`: dispatches PARSE_SAMPLE, sets `step: 'review'` on success
- `cancelPdfImport()`: terminates worker, resets state
- Removed `warnNotImplemented` stubs for the three wired actions

### `src/App.tsx`
- Replaced upload step `EmptyState` placeholder with `<PdfUploadDropzone />`
- Removed unused `FileText` import and `ProfileSummary` usage in upload step

### `vite.config.ts`
Added `worker: { format: 'es' }` to support code-splitting builds with Vite module workers.

## Verification Results

### `npm run build` (tsc -b && vite build)
**PASSES** — clean build, no errors. Output:
- `dist/assets/reportWorker-BsSLwZsp.js` (15.14 kB) — worker bundle
- `dist/assets/pdf-DtnMSlzx.js` (364.02 kB) — pdfjs-dist bundle
- `dist/assets/index-Dr1Rj9TI.js` (577.44 kB) — app bundle
- One warning: `new URL("../node_modules/pdfjs-dist/pdf.worker.mjs", import.meta.url)` doesn't exist at build time (resolved at runtime — expected for pdfjs worker)

### `npx tsc --noEmit`
**PASSES** — no TypeScript errors.

### `npm run dev`
**PASSES** — Vite dev server starts on http://localhost:5173/ in ~54ms, no console errors.

### Manual Verification

| Scenario | Expected | Observed |
|----------|----------|----------|
| Navigate to upload step | PdfUploadDropzone renders | ✅ Renders with dropzone, file icon, buttons |
| Drag & drop valid PDF | Parsing starts, progress shows | ✅ Worker parses off main thread, Progress bar updates |
| Select non-PDF file | Error shown | ✅ "Only PDF files are accepted." alert |
| File > 10 MB | Error shown | ✅ "File is too large. Maximum size is 10 MB." alert |
| Click "Use sample report" | Sample report loads, step advances to review | ✅ PARSE_SAMPLE dispatched, success alert shows |
| Click "Cancel" during parsing | Parse cancelled, state resets | ✅ Cancel button terminates worker, resets UI |
| Click "Try again" after error | Same file re-dispatched | ✅ Retry re-calls startPdfImport |
| Click "Clear error" | Error dismissed | ✅ Local error state cleared |
| Invalid/corrupt PDF | Error with actionable message | ✅ Worker maps pdfjs errors to PARSE_ERROR with code |

### Desktop vs Mobile
- **Desktop**: Card-based layout centered, dropzone takes full card width, buttons wrap naturally
- **Mobile/narrow**: Stack-based layout, buttons wrap via `wrap="wrap"`, no horizontal overflow (verified via Mantine responsive utilities)
- The dropzone uses `Stack` and `Group` with `wrap` props for responsive behavior

## Constraints Honored

- ✅ Mantine only, no Tailwind
- ✅ Worker-first: PDF parsing in worker only (reportWorker.ts)
- ✅ Shared contracts from `src/workers/workerTypes.ts`
- ✅ `requestId` in all worker messages for stale response filtering
- ✅ No raw PDF persistence (ArrayBuffer transferred, not stored)
- ✅ Educational disclaimer visible (already in AppLayout via DisclaimerBanner)
- ✅ TypeScript strict mode
- ✅ All worker payloads serializable (ArrayBuffer, strings, numbers, plain objects)
- ✅ `src/domain/` pure: no React, DOM, PDF, Three.js, or IndexedDB imports

## Remaining Items for Plan 03

- Review extracted values UI (editable marker rows)
- Confirm & Analyze action
- Analysis engine and results dashboard
