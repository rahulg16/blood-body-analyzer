# 02 — PDF Upload & Web Worker Parsing Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Upload a blood report PDF and extract marker candidates off the main thread.

**Architecture:** Main thread handles file selection/UI progress only. A dedicated Vite module Web Worker (`reportWorker.ts`) owns PDF extraction (`pdfjs-dist`), text/row reconstruction, marker matching, confidence scoring, and normalization. Data moves via typed `postMessage` contracts; PDF `ArrayBuffer` is transferred.

**Tech Stack:** pdfjs-dist, Vite Web Worker (`new URL(..., import.meta.url)`), React, Mantine Dropzone/Progress/Alert/Notifications, Zustand, TypeScript.

**Spec:** User-confirmed scope: PDF upload, use reliable PDF lib, offload work to web worker as much as possible; show review step next; no OCR in phase 1.

## Global Constraints
- Phase 1: no automated tests.
- PDF processing local-only; do not upload report anywhere.
- Main thread must not parse PDF or run marker-matching logic.
- Worker must handle parse/progress/error messages with typed contracts (including request ids).
- Main thread validates file type/size before dispatch; worker has its own defensive validation.
- Worker lifecycle: cancel/retry support; timed-out/failed jobs terminate/recreate worker safely.
- No raw PDF persisted by default.
- `git commit` requires explicit user approval at execution time.

## Review Focus
- Large PDFs must not freeze UI (worker-only parsing).
- Password-protected/invalid/no-text PDFs must surface actionable errors.
- Worker transfer should use transferable ArrayBuffer to avoid copy overhead.
- Parsed numeric values/units/ranges must preserve raw line for review.
- Scanned PDFs (no extractable text) must route to manual review path, not silent failure.
- Oversized/wrong-type files must be rejected before worker dispatch with clear message.
- Cancel/retry must work; stale responses from cancelled jobs must be ignored.

---

### Task 1: Worker contract and PDF extraction service

**Files:**
- Create: `src/workers/workerTypes.ts`
- Create: `src/workers/reportWorker.ts`
- Create: `src/services/pdf/pdfjsConfig.ts`
- Create: `src/services/pdf/extractPdfText.ts`
- Create: `src/types/report.ts`
- Modify: `src/services/workerClient.ts`

**Interfaces:**
- Produces request/response types:
  - Req: `{ type:'PARSE_PDF'; buffer:ArrayBuffer; fileName:string; profile?: Profile } | { type:'PARSE_SAMPLE' }`
  - Res: `{ type:'PARSE_PROGRESS'; page:number; totalPages:number; stage:'extracting'|'matching' } | { type:'PARSE_SUCCESS'; report:ParsedReport } | { type:'PARSE_ERROR'; error:string; code?:'NO_TEXT'|'INVALID_PDF'|'PASSWORD_PROTECTED'|'UNKNOWN' }`
- Produces `extractPdfText(buffer, onProgress)` returning per-page text/items (runs inside worker).

- [ ] **Step 1: Define typed worker messages and `ParsedReport`/`ParsedMarkerCandidate` types** (include `requestId`, `confidence`, `rawLine`, `page`, `warnings`; include cancel message/response).
- [ ] **Step 2: Implement `pdfjsConfig`** for Vite-compatible pdfjs setup; keep config isolated.
- [ ] **Step 3: Implement `extractPdfText`** using `pdfjs-dist` `getDocument`; emit per-page progress; return text content/items.
- [ ] **Step 4: Implement `reportWorker.ts`** message handler: load -> extract -> parse/match -> post success; catch and map known errors.
- [ ] **Step 5: Wire `workerClient.ts`** to spawn/terminate worker, expose typed `parsePdf()` / `parseSample()` / `cancelParse()` promises, and ignore stale/duplicate responses via request ids.
- [ ] **Step 6: Manual verification**: worker compiles and responds to a sample parse message (dev log).
- [ ] **Step 7: Commit** (only after explicit user approval).

### Task 2: Pure parsing/matching domain (executed by worker)

**Files:**
- Create: `src/domain/report/parsePdfText.ts`
- Create: `src/domain/report/matchMarkers.ts`
- Create: `src/domain/report/buildReport.ts`
- Create: `src/domain/markers/markerDictionary.ts` (initial v1 marker aliases/units)
- Create: `src/data/sampleReport.ts`

**Interfaces:**
- Consumes: extracted PDF text/items.
- Produces: `ParsedReport { markers, unparsedLines, warnings, sourceMeta }`.
- `matchMarkers(lines, dictionary)` returns candidates with confidence and reason when unclear.

- [ ] **Step 1: Create initial `markerDictionary`** (CBC, glucose/HbA1c, lipid, liver, kidney, thyroid + common aliases/units).
- [ ] **Step 2: Implement `parsePdfText`** to reconstruct lines/rows from pdfjs text items (position-aware grouping).
- [ ] **Step 3: Implement `matchMarkers`** (alias match + number/range extraction + unit detection + confidence score/flags). Handle range formats `13-17`, `<200`, `>5.7`, and non-numeric qualitative results as low-confidence/unparsed rather than crashes. Detect duplicate marker rows and merge/flag them.
- [ ] **Step 4: Implement `buildReport`** and `sampleReport.ts` fallback dataset.
- [ ] **Step 5: Manual verification** using sample report and one real PDF (log unparsed/flagged counts).
- [ ] **Step 6: Commit** (only after explicit user approval).

### Task 3: Upload UI + worker hook (Mantine)

**Files:**
- Create: `src/features/upload/components/PdfUploadDropzone.tsx`
- Create: `src/features/upload/components/ParseProgress.tsx`
- Create: `src/features/upload/hooks/usePdfImport.ts`
- Modify: `src/store/useAnalyzerStore.ts`
- Modify: `src/App.tsx`

**Interfaces:**
- Consumes: worker client typed API.
- Produces: store actions/state: `importStatus`, `parseProgress`, `parsedReport`, `loadSampleReport()`, `startPdfImport(file)`.

- [ ] **Step 1: Build `usePdfImport` hook** (validates file type/size, sends ArrayBuffer transfer to worker, handles progress/success/error, supports cancel/retry).
- [ ] **Step 2: Build dropzone UI** with `@mantine/dropzone` + `Card`/`Button` (PDF accept, file meta, load-sample button, clear validation error).
- [ ] **Step 3: Build progress/error UI** with Mantine `Progress`/`Alert`/`Notification` (page X/Y, retry, manual-review CTA on no-text).
- [ ] **Step 4: On success** store `parsedReport` and advance step to `review`.
- [ ] **Step 5: Manual verification**: upload PDF shows progress; UI stays responsive; sample report path works; invalid PDF shows error.
- [ ] **Step 6: Commit** (only after explicit user approval).
