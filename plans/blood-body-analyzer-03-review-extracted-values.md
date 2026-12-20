# 03 — Review Extracted Values Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Let users confirm/correct extracted marker values before analysis.

**Architecture:** A review screen renders editable rows backed by typed marker candidates. Validation uses Mantine form + Zod. Normalization helpers are pure domain functions (shared with worker). Main thread handles editing/confirmation UI; final analysis computation is triggered via worker in Plan 04.

**Tech Stack:** React, Mantine (`@mantine/form`, Table/Input/Select/Badge/Alert/Tooltip/Button), Zod, Zustand, TypeScript.

**Spec:** User-confirmed requirement: after worker parses PDF, show “review extracted values (fix anything unclear)”.

## Global Constraints
- Phase 1: no automated tests.
- No silent bad data: unclear/invalid rows must be visible.
- Use plain language in UI; keep medical wording non-diagnostic.
- Main thread only for UI/form state; heavy compute stays worker-side.
- `git commit` requires explicit user approval at execution time.

## Review Focus
- Misread numeric values (e.g. 13.2 vs 132) must be easy to correct.
- Missing unit/range must block confirmation or require explicit user acknowledgement.
- Ambiguous marker mapping must be resolvable (remap or remove).
- Duplicate parsed rows and qualitative results (Positive/Negative/<5/>) must be resolvable or safely excluded.
- Manual add flow must use canonical marker IDs to keep mapping stable.
- Edited values (not original parsed values) must be passed to analysis.
- Keyboard/focus labels on editable table controls must be accessible.

---

### Task 1: Domain normalization and validation

**Files:**
- Create: `src/domain/markers/normalize.ts`
- Modify: `src/domain/markers/markerDictionary.ts`
- Create: `src/types/marker.ts`

**Interfaces:**
- Produces `normalizeMarkerValue(raw, unit, markerId)` and unit compatibility helpers.
- Produces `ConfirmedMarker` type: `{ markerId, name, value, unit, refRange?, source:'pdf'|'sample'|'manual', confidence, rawLine? }`.

- [ ] **Step 1: Define marker/unit types** and canonical IDs used across parser/analysis/UI. Include reference range representation that supports numeric min/max and qualitative text (`negative`, `positive`, `<x`, `>x`) with validation.
- [ ] **Step 2: Implement normalization** (trim, comma decimal handling, numeric parse, unit aliases like `mg/dl`, common conversions where safe; flag unknown/unsafe conversions).
- [ ] **Step 3: Add dictionary lookup helpers** (`getMarkerById`, aliases/options for select).
- [ ] **Step 4: Manual verification**: normalize sample inputs (mg/dL variants, spaces, commas) via temporary UI/log.
- [ ] **Step 5: Commit** (only after explicit user approval).

### Task 2: Review UI (Mantine)

**Files:**
- Create: `src/features/report/components/ReviewExtractedValues.tsx`
- Create: `src/features/report/components/MarkerTooltip.tsx`
- Create: `src/features/report/components/MarkerStatusBadge.tsx`
- Modify: `src/store/useAnalyzerStore.ts`
- Modify: `src/App.tsx`

**Interfaces:**
- Consumes: `parsedReport.markers`.
- Produces: `confirmedMarkers` in store; `confirmReviewedMarkers()` advances to analysis trigger (`review` -> analysis -> `results`).

- [ ] **Step 1: Render editable table/list** using Mantine `Table`/`TextInput`/`NumberInput`/`Select` for marker name, value, unit, normal range, confidence, with accessible labels for every input (desktop table; stacked cards on mobile).
- [ ] **Step 2: Compute row state** (`clear | needs_review | invalid`) from confidence + Zod validation.
- [ ] **Step 3: Add actions**: edit fields, remap marker, remove row, add marker.
- [ ] **Step 4: Add explanatory banner** (Mantine `Alert`): “We read your report automatically. Please review highlighted rows before analysis.”
- [ ] **Step 5: Add `Confirm & Analyze`** (disabled until invalid rows resolved/removed). Trigger analysis via worker request and show loading/disabled state until `ANALYZE_SUCCESS`.
- [ ] **Step 6: Manual verification**: edit a flagged row, remove a bad row, add a missing marker, confirm advances.
- [ ] **Step 7: Commit** (only after explicit user approval).

### Task 3: Guardrails and edge states

**Files:**
- Modify: `src/features/report/components/ReviewExtractedValues.tsx`
- Modify: `src/domain/report/buildReport.ts`

**Interfaces:**
- Produces: explicit empty/unparsed state and safe fallback when parser returns few/no markers.

- [ ] **Step 1: Handle no-markers case** with manual-entry CTA and sample-report option.
- [ ] **Step 2: Preserve raw extracted line** in an expandable detail (`Collapse`/`Accordion`) for debugging/review.
- [ ] **Step 3: Add navigation/actions**: Back to upload, edit profile, start over (using shared empty/error states).
- [ ] **Step 4: Manual verification**: no-text/scanned import path lands in review/manual state with clear message; duplicate/qualitative rows can be resolved; keyboard navigation works.
- [ ] **Step 5: Commit** (only after explicit user approval).
