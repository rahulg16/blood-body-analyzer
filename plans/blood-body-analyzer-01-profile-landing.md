# 01 — Foundation, Landing & Profile Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Scaffold the `blood-body-analyzer` app and capture basic user profile details before PDF upload.

**Architecture:** Vite + React + TypeScript SPA. UI uses Mantine (runtime component library) with a custom theme and CSS Modules for custom layout. Zustand holds flow/profile state. Main thread is UI-only; worker client scaffolding is added early so later plans offload heavy work.

**Tech Stack:** Vite, React, TypeScript, Mantine (`@mantine/core`, `@mantine/hooks`, `@mantine/form`, `mantine-form-zod-resolver`, `@mantine/dropzone`, `@mantine/notifications`, `@mantine/modals`), Zustand, Zod, CSS Modules, PostCSS (`postcss-preset-mantine`, `postcss-simple-vars`, `autoprefixer`), lucide-react.

**Spec:** User-confirmed scope: collect name/age/sex/report date before PDF upload; educational disclaimer; Mantine (no Tailwind); offload intensive work to web workers as much as possible; no tests in phase 1; local/private app.

## Global Constraints
- Phase 1: no automated tests (no Vitest/test files).
- No diagnosis/medication advice; show educational disclaimer.
- Client-side only; no backend.
- No Tailwind. Use Mantine theme/style props + CSS Modules.
- Main thread = UI only. CPU-intensive work (PDF parse, analysis, storage) runs in Web Workers in later plans.
- `git commit` requires explicit user approval at execution time (global AGENTS rule).

## Review Focus
- Missing age/sex should not block flow but must be labeled as “general adult reference” in later analysis.
- Form validation must reject invalid ages (e.g. negative/unrealistic) without crashing.
- Disclaimer must be visible before/at profile step, not hidden behind results.
- Store shape must support later persistence/worker payloads (serializable profile/markers/results).
- Profile fields must not require sensitive data beyond basics.
- Mobile/desktop layout must be responsive (no horizontal overflow; readable on phone).
- User can navigate/reset flow (“Start over” / edit profile) without stale state.

---

### Task 1: Scaffold app and tooling (Mantine, no Tailwind)

**Files:**
- Create: `blood-body-analyzer/` Vite React TS app
- Create: `blood-body-analyzer/package.json`
- Create: `blood-body-analyzer/vite.config.ts`
- Create: `blood-body-analyzer/postcss.config.cjs`
- Create: `blood-body-analyzer/src/index.css`
- Create: `blood-body-analyzer/src/theme.ts`

**Interfaces:**
- Produces: runnable Vite app (`npm run dev`) with Mantine provider/theme and PostCSS preset configured.

- [ ] **Step 1: Scaffold Vite React TS project** in `blood-body-analyzer/`.
- [ ] **Step 2: Install deps**
  - Runtime: `three @react-three/fiber @react-three/drei pdfjs-dist zustand zod @mantine/core @mantine/hooks @mantine/form mantine-form-zod-resolver @mantine/dropzone @mantine/notifications @mantine/modals @mantine/dates dayjs idb lucide-react clsx`
  - Dev: `typescript @types/react @types/react-dom @types/node vite @vitejs/plugin-react postcss postcss-preset-mantine postcss-simple-vars autoprefixer`
- [ ] **Step 3: Configure PostCSS** (`postcss.config.cjs` with `postcss-preset-mantine` + `postcss-simple-vars` + `autoprefixer`).
- [ ] **Step 4: Add Mantine styles/import baseline** in `src/main.tsx` (`@mantine/core/styles.css`, `@mantine/dates/styles.css`, `@mantine/dropzone/styles.css`, `@mantine/notifications/styles.css`) and base `index.css`.
- [ ] **Step 5: Create `theme.ts`** (premium clinical look: neutral/slate palette, teal accent, readable font, radius/shadows, semantic status colors).
- [ ] **Step 6: Run manual verification**: `npm run dev` starts and renders starter page with Mantine styling.
- [ ] **Step 7: Commit** (only after explicit user approval). Proposed message: `chore: scaffold blood-body-analyzer app`.

### Task 2: App shell, flow state, and profile model

**Files:**
- Create: `src/app/AppLayout.tsx`
- Create: `src/app/providers.tsx`
- Create: `src/store/useAnalyzerStore.ts`
- Create: `src/types/profile.ts`
- Create: `src/services/workerClient.ts` (typed worker message bus scaffold)
- Create: `src/components/common/EmptyState.tsx`
- Create: `src/components/common/LoadingState.tsx`
- Create: `src/components/common/ErrorState.tsx`
- Modify: `src/App.tsx`, `src/main.tsx`

**Interfaces:**
- Produces: `Profile` type and Zustand store:
  - `profile: Profile | null`
  - `step: 'profile' | 'upload' | 'review' | 'results'`
  - `setProfile(profile)`, `setStep(step)`, `resetFlow()`, `startNewAnalysis()`
- Produces: `providers.tsx` wrapping `MantineProvider`, `Notifications`, `ModalsProvider`.
- Produces: worker client scaffold (typed `postMessage`/listener API) used by later plans.

- [ ] **Step 1: Define `Profile` type** (`name?`, `age?`, `sex?: 'male'|'female'|'other'|'prefer_not_to_say'`, `reportDate?` ISO date).
- [ ] **Step 2: Implement Zustand store** with default step `profile`; keep state serializable (worker-friendly). Include reset/new-analysis actions that clear report/analysis/selection state safely.
- [ ] **Step 3: Build `AppLayout`** with Mantine `AppShell`/`Container`/`Stack` layout and header actions (Start over / New analysis when applicable).
- [ ] **Step 4: Build `providers.tsx`** (`MantineProvider theme={theme}`, notifications, modals).
- [ ] **Step 5: Add `workerClient.ts` scaffold** (no heavy logic yet; typed API for parse/analyze/storage workers; include request ids so stale worker responses can be ignored later).
- [ ] **Step 6: Add shared `EmptyState`/`LoadingState`/`ErrorState`** (Mantine `Alert`/`Center`/`Loader`/`Button`) for consistent fallback UX.
- [ ] **Step 7: Wire `App.tsx`** to render current step and global error boundary/fallback.
- [ ] **Step 8: Manual verification**: app renders profile step by default; responsive layout works on narrow screen; reset action returns to clean profile state.
- [ ] **Step 9: Commit** (only after explicit user approval).

### Task 3: Landing/profile UI + disclaimer (Mantine)

**Files:**
- Create: `src/features/profile/components/ProfileForm.tsx`
- Create: `src/features/profile/components/ProfileSummary.tsx`
- Create: `src/features/profile/components/ProfileForm.module.css` (only if needed)
- Create: `src/components/common/DisclaimerBanner.tsx`
- Create: `src/lib/{cn,format}.ts`

**Interfaces:**
- Consumes: `useAnalyzerStore.setProfile/setStep`, `Profile` type.
- Produces: validated profile submission that advances to `upload`.

- [ ] **Step 1: Build `DisclaimerBanner`** using Mantine `Alert`/`Card` with explicit text: educational visualization only, not medical advice/diagnosis; consult a doctor.
- [ ] **Step 2: Build `ProfileForm`** using Mantine form + Zod resolver: fields `name` (TextInput, optional), `age` (NumberInput, optional, 0-120), `sex` (Select, optional), `reportDate` (`@mantine/dates` DateInput/DatePickerInput, optional default today).
- [ ] **Step 3: Show inline note** when age/sex missing: “General adult reference ranges will be used.”
- [ ] **Step 4: On submit** call `setProfile` and `setStep('upload')`; show `ProfileSummary` (Mantine `Card`/`Badge`).
- [ ] **Step 5: Manual verification**: valid submit advances; invalid age shows error; missing age/sex allowed with note; disclaimer visible.
- [ ] **Step 6: Commit** (only after explicit user approval).
