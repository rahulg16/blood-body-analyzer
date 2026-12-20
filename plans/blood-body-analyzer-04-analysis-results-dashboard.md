# 04 — Analysis & Results Dashboard Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Convert confirmed markers into clear, common-person feedback with good/needs-attention highlights.

**Architecture:** Pure domain functions compute marker/system statuses and recommendations from confirmed markers + profile context. Analysis execution is offloaded to a Web Worker (message-based) so the main thread only renders results. Mantine UI renders summary/cards/tooltips from analysis result. No diagnosis or medication advice.

**Tech Stack:** TypeScript, Zustand, Web Worker, Mantine (Card/Badge/Tabs/Alert/Tooltip/Accordion/Table), React, lucide-react.

**Spec:** User-confirmed scope: show all analysis in easy language; highlight issues and good things; include tooltips for parameter meaning; keep quality/standard ranges; offload intensive work to web workers.

## Global Constraints
- Phase 1: no automated tests.
- Prefer PDF-provided reference range; fallback to bundled standard range; label range source.
- Non-diagnostic wording only; no medication advice.
- Handle missing age/sex by using general adult references and labeling.
- Main thread must not run report analysis computation; worker does it.
- `git commit` requires explicit user approval at execution time.

## Review Focus
- Unit mismatches must not produce incorrect status (normalize or flag unknown).
- Borderline values near range edges must be classified consistently.
- High-vs-low abnormality must be explicit (low hemoglobin != high hemoglobin).
- Systemic markers (e.g. WBC) must not be presented as a single-organ diagnosis.
- Suggestions must remain safe/general and include doctor follow-up for concerning values.
- Empty/no-data report must show friendly empty state, not a blank dashboard.
- Analysis worker failure/timeout must show error/retry without losing confirmed markers.
- Responsive layout must work on desktop (split view) and mobile (stacked).

---

### Task 1: Standards, explanations, and mapping (pure domain)

**Files:**
- Create: `src/domain/markers/markerStandards.ts`
- Create: `src/domain/markers/markerExplanations.ts`
- Create: `src/domain/body/bodySystems.ts`
- Create: `src/domain/body/markerToSystemMap.ts`
- Modify: `src/domain/markers/markerDictionary.ts`

**Interfaces:**
- Produces standard range lookup: `getStandardRange(markerId, profile)` -> `{ min?, max?, unit, source:'standard', note? }`.
- Produces explanation lookup: `getMarkerExplanation(markerId)` -> `{ short, long, whatHighMayMean, whatLowMayMean }`.
- Produces body-system metadata and marker->system IDs.

- [ ] **Step 1: Define v1 marker catalog** (blood/immune, metabolic, heart, liver, kidney, thyroid, key vitamins/minerals when present).
- [ ] **Step 2: Add bundled standard ranges/units** (general adult; sex-specific where relevant: Hb, HDL, creatinine/uric acid as applicable).
- [ ] **Step 3: Add plain-English explanations** (tooltip short + card long).
- [ ] **Step 4: Map markers to body systems** (including systemic mappings like blood/immune).
- [ ] **Step 5: Manual verification**: spot-check a few markers (Hb, LDL, ALT, Creatinine, TSH) for range/unit/text correctness.
- [ ] **Step 7: Commit** (only after explicit user approval).

### Task 2: Analysis engine (pure domain) + worker offload

**Files:**
- Create: `src/domain/analysis/analyzeMarker.ts`
- Create: `src/domain/analysis/analyzeReport.ts`
- Create: `src/domain/analysis/recommendations.ts`
- Create: `src/domain/body/systemStatus.ts`
- Create: `src/types/analysis.ts`
- Modify: `src/workers/workerTypes.ts`
- Modify: `src/workers/reportWorker.ts` (or create `src/workers/analysisWorker.ts` and route via workerClient)
- Modify: `src/services/workerClient.ts`

**Interfaces:**
- Consumes: `ConfirmedMarker[]`, `Profile`.
- Produces:
  - `analyzeMarker(marker, profile) -> MarkerAnalysis`
  - `analyzeReport(markers, profile) -> AnalysisResult` (overall + perMarker + perSystem + highlights)
- Worker messages: `ANALYZE_REPORT` -> `ANALYZE_SUCCESS | ANALYZE_ERROR`.

- [ ] **Step 1: Implement `analyzeMarker`** (choose range source, normalize units, classify good/borderline/needs_attention/concerning/unknown; direction low/high).
- [ ] **Step 2: Implement `recommendations.ts`** with safe general actions per status/category (no meds/diagnosis).
- [ ] **Step 3: Implement `systemStatus.ts`** aggregation (worst-of/weighted counts; no-data when absent).
- [ ] **Step 4: Implement `analyzeReport`** summary (counts, good list, attention list, overall text).
- [ ] **Step 5: Wire worker message handler/client** to run analysis off main thread and return `AnalysisResult`; include request ids/cancel/retry and stale-response ignore.
- [ ] **Step 6: Manual verification** with sample report containing normal/high/low values; confirm statuses and summaries.
- [ ] **Step 7: Commit** (only after explicit user approval).

### Task 3: Results dashboard UI (Mantine)

**Files:**
- Create: `src/features/report/components/ReportSummary.tsx`
- Create: `src/features/report/components/MarkerList.tsx`
- Create: `src/features/report/components/MarkerCard.tsx`
- Create: `src/features/recommendations/components/RecommendationList.tsx`
- Modify: `src/features/report/components/MarkerTooltip.tsx`
- Modify: `src/store/useAnalyzerStore.ts`
- Modify: `src/App.tsx`

**Interfaces:**
- Consumes: `AnalysisResult` from store.
- Produces: dashboard UI; selecting a marker sets `selectedMarkerId`/related system for body-map sync.

- [ ] **Step 1: Build summary banner** with Mantine `Alert`/`Card`/`Group` (“X good, Y need attention, Z concerning”) + plain-language overview.
- [ ] **Step 2: Build marker cards** with `Card`/`Badge`/`Tooltip`/`Accordion` showing value-vs-range, status, meaning, what may mean, what can help.
- [ ] **Step 3: Build sections/filters** using Mantine `Tabs`/`SegmentedControl`: All / Needs attention / Good / No data.
- [ ] **Step 4: Add disclaimer and “consult a doctor” note** for concerning results.
- [ ] **Step 5: Add result actions/states**: New analysis, Back to review, loading/error fallback via shared `LoadingState`/`ErrorState`.
- [ ] **Step 6: Manual verification**: cards readable for non-expert; good/issues clearly highlighted; marker selection updates store; desktop/mobile layouts work; worker failure/retry path works.
- [ ] **Step 6: Commit** (only after explicit user approval).
