# 05 — 3D Body Map Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Provide an interactive 3D body “scan” where users can inspect each body part and related blood markers.

**Architecture:** R3F canvas renders stylized body regions mapped to body-system statuses from `AnalysisResult`. Zustand holds selection/hover/camera target for two-way sync between 3D and marker cards. Main thread renders 3D/UI; all parsing/analysis/storage remains worker-offloaded.

**Tech Stack:** three, @react-three/fiber, @react-three/drei, React, Mantine (Card/Badge/Button/Stack/Group/Text), Zustand, TypeScript, CSS Modules.

**Spec:** User-confirmed scope: user can scan body and go through each body part; show related metrics/feedback; click/hover interactions.

## Global Constraints
- Phase 1: no automated tests.
- Use stylized regions (not anatomically diagnostic).
- Represent as “related systems”, not disease location certainty.
- 3D/UI on main thread; no parsing/analysis/storage compute on main thread.
- `git commit` requires explicit user approval at execution time.

## Review Focus
- Clicking a body part and clicking a marker must stay in sync both ways.
- No-data systems must render gray/neutral, never “good” by accident.
- Camera focus/reset must not get stuck or lose the model.
- Hover/click hit targets must be large enough for basic usability.
- Color-only status must also have text labels (accessibility; keyboard focus for parts where feasible).
- Reduced-motion/low-power fallback must avoid continuous animation and heavy re-renders.
- WebGL/canvas failure must show friendly fallback text while report UI remains usable.

---

### Task 1: Body map state and system model

**Files:**
- Modify: `src/domain/body/bodySystems.ts`
- Modify: `src/domain/body/markerToSystemMap.ts`
- Modify: `src/domain/body/systemStatus.ts`
- Modify: `src/store/useAnalyzerStore.ts`
- Modify: `src/types/body.ts`

**Interfaces:**
- Produces `BodyPartId = 'heart'|'liver'|'kidneys'|'thyroid'|'blood'|'metabolic'`.
- Store: `selectedPartId`, `hoveredPartId`, `setSelectedPart`, `setHoveredPart`, `selectNextPart`, `selectPrevPart`.

- [ ] **Step 1: Define body part metadata** (label, description, position/anchor id, related marker IDs).
- [ ] **Step 2: Ensure system status aggregation** returns `good|borderline|needs_attention|concerning|no_data`.
- [ ] **Step 3: Add store selection/tour actions**.
- [ ] **Step 4: Manual verification**: state updates when selecting next/prev/explicit part.
- [ ] **Step 5: Commit** (only after explicit user approval).

### Task 2: 3D scene and interactions

**Files:**
- Create: `src/features/body-map/components/BodyCanvas.tsx`
- Create: `src/features/body-map/components/BodyScene.tsx`
- Create: `src/features/body-map/components/BodyModel.tsx`
- Create: `src/features/body-map/components/BodyPart.tsx`
- Create: `src/features/body-map/components/CameraFocus.tsx`
- Create: `src/features/body-map/components/BodyLegend.tsx`
- Create: `src/features/body-map/components/BodyMap.module.css`

**Interfaces:**
- Consumes: per-system statuses + selected/hovered part from store.
- Produces: interactive 3D canvas with orbit controls and focus/reset.

- [ ] **Step 1: Build `BodyCanvas`** (Canvas, lights, OrbitControls, Suspense fallback).
- [ ] **Step 2: Build stylized `BodyModel`/`BodyPart` meshes** positioned for 6 systems.
- [ ] **Step 3: Implement color/hover/selected visuals** + legend with text labels (Mantine `Badge`/`Group`). Do not encode status by color alone.
- [ ] **Step 4: Implement camera focus** on selected part and reset view control.
- [ ] **Step 5: Add WebGL unsupported/error fallback** using shared `ErrorState`; keep report cards usable.
- [ ] **Step 6: Manual verification**: rotate/zoom/pan/click/hover/reset all work; no-data parts render neutral; mobile layout does not overflow; status text labels visible.
- [ ] **Step 7: Commit** (only after explicit user approval).

### Task 3: Body panel + report sync

**Files:**
- Create: `src/features/body-map/components/BodyPartPanel.tsx`
- Modify: `src/features/report/components/MarkerList.tsx`
- Modify: `src/features/report/components/MarkerCard.tsx`
- Modify: `src/App.tsx`

**Interfaces:**
- Consumes: selected part, per-system analysis, marker analyses.
- Produces: two-way sync (part -> markers, marker -> part).

- [ ] **Step 1: Build `BodyPartPanel`** (Mantine `Card`/`Text`/`Badge`/`Button`) with part name, status, plain summary, related markers, next/previous buttons.
- [ ] **Step 2: Filter/highlight marker cards** by selected part.
- [ ] **Step 3: On marker click** focus corresponding body part.
- [ ] **Step 4: Manual verification**: click through all parts and marker cards; sync remains correct; no-data parts shown clearly; part tour buttons work on mobile/desktop.
- [ ] **Step 5: Commit** (only after explicit user approval).
