# 07 — Realistic 3D Human Body Model Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the stylized primitive body map with a realistic, full-page interactive 3D human body that visualizes blood-report analysis on organs/vessels with safe educational framing.

**Architecture:** Main thread renders React Three Fiber scene only. Analysis/storage/PDF remain worker-backed. Realistic anatomy comes from licensed/optimized glTF/GLB assets (not hand-modeled primitives). Blood flow is shader/UV animation (no CFD). Zustand remains source of truth for selected part/marker and layer/visual controls.

**Tech Stack:** Existing Vite + React + TypeScript + Mantine + Zustand + three + @react-three/fiber + @react-three/drei. Optional: `@react-three/postprocessing` (only if perf budget allows), `gltf-transform` (asset pipeline, dev/tooling). No Tailwind.

## Global Constraints
- Phase 1: no automated tests.
- No diagnosis/medication advice; keep educational disclaimer visible.
- Client-side only; no backend; no raw PDF persistence.
- Mantine UI only (theme props/CSS Modules). No Tailwind.
- Main thread = UI/3D only. CPU-intensive work (PDF parse, analysis, storage) stays in Web Workers.
- 3D must degrade safely: WebGL/model load failure keeps report/results usable.
- Status must never be color-only (text/badge + color).
- Respect reduced motion (pause blood-flow/auto animation).
- `git commit` requires explicit user approval at execution time.

## Target UX (realistic but educational)
- Full-page 3D canvas with clinical light background.
- Realistic adult human shell (semi-transparent) with toggleable layers: skin/shell, skeleton, organs, vascular (arteries/veins), labels.
- Organs mapped to existing systems: `heart`, `liver`, `kidneys`, `thyroid`, `blood` (vascular/whole-body), `metabolic` (pancreas/gut-region highlight labeled "related metabolic system", not a disease location).
- Blood flow = animated shader streaks/pulse along vessels (red arterial / blue venous); calm pulse; static when reduced motion.
- Analysis overlay on body: selected/abnormal parts glow/outline; anchored callouts show status text; right panel (desktop) / bottom drawer (mobile) shows selected part summary, related markers, values/ranges, plain-language meaning, safe next steps.
- Two-way sync: marker click focuses part; part click filters/highlights markers.

## File structure (planned)

```text
public/models/
  README.md                    # source/license/optimization notes
  human-body.glb               # or split: shell/skeleton/organs/vascular.glb
src/features/body-map/
  model/
    bodyMapTypes.ts
    nodeMap.ts                 # GLB node name -> BodyPartId/marker-system mapping
    statusVisuals.ts           # status -> material/label tokens (text+color)
    useBodyModel.ts            # useGLTF preload/load helpers
  components/
    BodyCanvas.tsx             # existing, upgraded
    BodyScene.tsx              # existing, upgraded
    RealisticBodyModel.tsx     # GLB scene graph + layer wiring
    BodyPartHitTargets.tsx     # picking/raycast mapping
    BodyCallouts.tsx           # anchored labels/callouts
    BodyMapPanel.tsx           # details + controls container
    BodyMapControls.tsx        # layer/opacity/abnormal-only/reduced-motion controls
    CameraFocus.tsx            # existing, upgraded
    BodyLegend.tsx             # existing, upgraded
    BodyPartPanel.tsx          # existing, upgraded
  shaders/
    bloodFlowMaterial.ts       # onBeforeCompile/ShaderMaterial flow effect
  BodyMap.module.css
src/store/useAnalyzerStore.ts  # add body-map UI state (layers/filters) as needed
src/App.tsx                    # full-page results/body layout wiring
```

---

### Task 1: Asset selection and optimization contract
**Files:**
- Create: `public/models/README.md`
- Add: optimized GLB asset(s) under `public/models/` (licensed)

- [ ] **Step 1: Select licensed realistic human anatomy GLB(s)** (skin/skeleton/organs/vessels or equivalent). Record source/license/attribution constraints.
- [ ] **Step 2: Optimize assets** (Draco/Meshopt, texture resize, prune) to mobile-safe size; document node naming conventions.
- [ ] **Step 3: Define node-to-system map** for `heart,liver,kidneys,thyroid,blood,metabolic`.
- [ ] **Step 4: Manual verification**: model loads locally, license recorded, file size acceptable.

### Task 2: Typed model mapping and loader
**Files:**
- Create: `src/features/body-map/model/bodyMapTypes.ts`
- Create: `src/features/body-map/model/nodeMap.ts`
- Create: `src/features/body-map/model/statusVisuals.ts`
- Create: `src/features/body-map/model/useBodyModel.ts`
- Modify: `src/features/body-map/components/BodyCanvas.tsx`
- Modify: `src/features/body-map/components/BodyScene.tsx`

- [ ] **Step 1: Add typed mapping** from GLB node names to `BodyPartId` and visual roles (organ/artery/vein/skeleton/shell).
- [ ] **Step 2: Add status visual tokens** (color + label + badge text) using existing Mantine/status semantics.
- [ ] **Step 3: Load/preload GLB via `useGLTF`** with Suspense/loading/error fallback.
- [ ] **Step 4: Manual verification**: `pnpm lint` passes; model renders in canvas; fallback shown on load failure.

### Task 3: Realistic layers and selection sync
**Files:**
- Create: `src/features/body-map/components/RealisticBodyModel.tsx`
- Create: `src/features/body-map/components/BodyPartHitTargets.tsx`
- Modify: `src/features/body-map/components/BodyModel.tsx`
- Modify: `src/features/body-map/components/BodyPart.tsx` (retire/adapt to GLB hit targets)
- Modify: `src/features/body-map/components/CameraFocus.tsx`
- Modify: `src/features/body-map/components/BodyPartPanel.tsx`
- Modify: `src/store/useAnalyzerStore.ts` (only if needed for layer/filter state)

- [ ] **Step 1: Render skin/skeleton/organs/vascular layers** with visibility/opacity controls.
- [ ] **Step 2: Wire raycast picking** to `selectedPartId`/hover; preserve two-way marker sync.
- [ ] **Step 3: Apply status materials** (good/borderline/needs_attention/concerning/no_data) with text labels.
- [ ] **Step 4: Manual verification**: click organ/vessel selects part; marker click focuses part; reset camera works.

### Task 4: Blood flow animation and callouts
**Files:**
- Create: `src/features/body-map/shaders/bloodFlowMaterial.ts`
- Create: `src/features/body-map/components/FlowPulse.tsx`
- Create: `src/features/body-map/components/BodyCallouts.tsx`
- Modify: `src/features/body-map/components/BodyLegend.tsx`

- [ ] **Step 1: Implement vessel flow shader/pulse** (uniform-driven animation).
- [ ] **Step 2: Respect reduced motion** and pause animation when requested.
- [ ] **Step 3: Add anchored callouts/legend** with status text+color.
- [ ] **Step 4: Manual verification**: flow visible, reduced-motion disables animation, labels readable.

### Task 5: Full-page layout, performance, and QA
**Files:**
- Create: `src/features/body-map/components/BodyMapPanel.tsx`
- Create: `src/features/body-map/components/BodyMapControls.tsx`
- Modify: `src/App.tsx`
- Modify: `src/app/AppLayout.tsx`
- Modify: `src/features/body-map/components/BodyMap.module.css`
- Modify: `src/features/body-map/components/BodyCanvas.tsx`

- [ ] **Step 1: Build full-page responsive layout** (desktop side panel, mobile drawer/stack).
- [ ] **Step 2: Add controls** (layers, opacity, abnormal-only, reset, reduced motion).
- [ ] **Step 3: Performance pass** (`dpr` cap, lazy load, dispose resources, avoid unnecessary rerenders).
- [ ] **Step 4: Manual verification**: `pnpm lint` + `pnpm build` pass; desktop/mobile QA; console clean; report usable when 3D unavailable.
