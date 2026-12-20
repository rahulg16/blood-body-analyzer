# 06 — IndexedDB Persistence & History Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Save analysis results locally and let users reopen/delete past reports on the same device.

**Architecture:** `idb`-backed storage service stores normalized analysis records (no raw PDF). Storage CRUD is offloaded to a dedicated Web Worker (`storageWorker.ts`) via typed messages; main thread only dispatches intents and renders state. Zustand orchestrates auto-save after analysis and loads history on startup.

**Tech Stack:** idb (IndexedDB), Web Worker, Zustand, React, Mantine (Card/Table/Badge/Button/Modal/Notifications/Alert), TypeScript.

**Spec:** User-confirmed scope: persist results in IndexedDB; collect basic details; keep local/private; offload intensive work to web workers as much as possible; no tests in phase 1.

## Global Constraints
- Phase 1: no automated tests.
- Do not store raw PDF blob by default.
- Data stays local on device; show privacy note.
- Storage operations run in worker; main thread handles UI only.
- Storage failures must not block viewing current analysis.
- `git commit` requires explicit user approval at execution time.

## Review Focus
- Auto-save must not create duplicate records on re-render.
- Reloading the app must restore a saved report accurately.
- Clear-data must remove stored reports and reset UI safely (and profile if designed that way).
- IndexedDB unavailable/quota errors must be handled with user-visible message.
- Empty history/no saved reports must show friendly empty state.
- Stale storage responses must be ignored; concurrent save/list requests must not race.
- Schema versioning/migration must be in place for future fields.

---

### Task 1: IndexedDB schema and storage worker/service

**Files:**
- Create: `src/services/storage/db.ts`
- Create: `src/services/storage/reportStorage.ts`
- Create: `src/workers/storageWorker.ts`
- Modify: `src/workers/workerTypes.ts`
- Modify: `src/services/workerClient.ts`
- Modify: `src/types/analysis.ts`
- Modify: `src/types/profile.ts`

**Interfaces:**
- Produces DB `blood-body-analyzer` with object store `analyses` (key `id`, index `createdAt`).
- Produces storage API (worker-backed):
  - `saveAnalysis(record: SavedAnalysis): Promise<string>`
  - `listAnalyses(): Promise<SavedAnalysis[]>`
  - `getAnalysis(id): Promise<SavedAnalysis | undefined>`
  - `deleteAnalysis(id): Promise<void>`
  - `clearAllData(): Promise<void>`
- Worker messages: `SAVE_ANALYSIS | LOAD_HISTORY | LOAD_ANALYSIS | DELETE_ANALYSIS | CLEAR_DATA` -> matching `*_SUCCESS | *_ERROR`, all carrying `requestId`.

- [ ] **Step 1: Define `SavedAnalysis` record** (id, timestamps, profile, reportMeta, markers, analysis).
- [ ] **Step 2: Implement `db.ts`** with versioned `openDB` upgrade.
- [ ] **Step 3: Implement `reportStorage.ts` CRUD** (pure storage functions used by worker).
- [ ] **Step 4: Implement `storageWorker.ts` + workerClient routing** for typed async storage requests.
- [ ] **Step 5: Manual verification** in browser devtools: DB/store created; records written/read via worker.
- [ ] **Step 6: Commit** (only after explicit user approval).

### Task 2: Store integration and auto-save

**Files:**
- Modify: `src/store/useAnalyzerStore.ts`
- Modify: `src/App.tsx`
- Modify: `src/features/profile/components/ProfileForm.tsx` (if persisting profile)

**Interfaces:**
- Store actions: `loadHistory()`, `openSavedAnalysis(id)`, `deleteSavedAnalysis(id)`, `clearHistory()`.
- State: `history`, `activeReportId`, `saveStatus: 'idle'|'saving'|'saved'|'error'`.

- [ ] **Step 1: Load history on app start** via worker client.
- [ ] **Step 2: Auto-save once after analysis is confirmed/generated** (guard against duplicates).
- [ ] **Step 3: Set `saveStatus` and show non-blocking save error via Mantine notification/alert if storage fails.
- [ ] **Step 4: Ignore stale storage worker responses** via request ids and serialize save/list/delete actions to avoid races.
- [ ] **Step 5: Manual verification**: complete flow -> saved; refresh -> history present; no duplicate on rerender; storage error path works.
- [ ] **Step 6: Commit** (only after explicit user approval).

### Task 3: History UI and privacy controls (Mantine)

**Files:**
- Create: `src/features/history/components/SavedReportsList.tsx`
- Create: `src/features/history/components/ReportHistoryItem.tsx`
- Modify: `src/app/AppLayout.tsx`
- Modify: `src/components/common/DisclaimerBanner.tsx` (or add privacy note component)

**Interfaces:**
- Consumes: store history/actions.
- Produces: landing/history panel with open/delete/clear-all controls.

- [ ] **Step 1: Build history list** with Mantine `Card`/`Table`/`Badge` (date, name, overall summary/status). Mobile uses stacked cards; desktop uses table/card grid.
- [ ] **Step 2: Add open/delete actions** per record.
- [ ] **Step 3: Add “Clear my data”** with Mantine `Modal` confirmation and shared `EmptyState` for no saved reports.
- [ ] **Step 4: Add privacy note**: “Your data stays on this device. Raw PDF is not saved.”
- [ ] **Step 5: Manual verification**: open saved report restores dashboard+3D; delete works; clear-all resets app; empty history and storage error states render correctly.
- [ ] **Step 6: Commit** (only after explicit user approval).
