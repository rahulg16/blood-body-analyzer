# Project Context — Blood Body Analyzer

## Product vision

A private, client-side web app that takes a blood report PDF, explains it in plain language, and visualizes related body systems in an interactive 3D body.

The target user has basic body knowledge and knows a few common health parameters. The UI must explain every marker in simple terms.

## Confirmed product decisions

- New standalone app: `blood-body-analyzer/`
- Vite + React + TypeScript
- Mantine UI, no Tailwind
- Premium “clinical/calm” visual direction: neutral surfaces, teal accent, readable type, subtle cards/shadows
- Profile first, PDF second:
  - name optional
  - age recommended
  - sex recommended
  - report date optional, default today
- Missing age/sex does not block the flow; analysis must say general adult reference ranges are used.
- PDF parsed in a Web Worker with `pdfjs-dist`.
- Scanned/image-only PDFs are **not supported in phase 1**; show “couldn't read text, review/add manually”.
- After parsing, user sees **Review Extracted Values**:
  - “fix anything unclear” means correcting wrong values, units, ranges, marker mapping, removing bad rows, and adding missing markers.
  - User clicks **Confirm & Analyze**.
- Analysis results must highlight:
  - what is good
  - what needs attention
  - safe general next steps
- 3D body is “related body systems”, not diagnosis.
- IndexedDB stores profile + analysis results; raw PDF is not stored by default.
- No automated tests in phase 1.

## Final tech stack

### Runtime
- `react`, `react-dom`
- `three`, `@react-three/fiber`, `@react-three/drei`
- `pdfjs-dist`
- `zustand`
- `zod`
- `@mantine/core`
- `@mantine/hooks`
- `@mantine/form`
- `mantine-form-zod-resolver`
- `@mantine/dropzone`
- `@mantine/notifications`
- `@mantine/modals`
- `@mantine/dates`
- `dayjs`
- `idb`
- `lucide-react`
- `clsx`

### Dev/build
- `vite`
- `@vitejs/plugin-react`
- `typescript`
- `@types/react`
- `@types/react-dom`
- `@types/node`
- `postcss`
- `postcss-preset-mantine`
- `postcss-simple-vars`
- `autoprefixer`

### Explicitly excluded
- Tailwind
- shadcn/ui
- Radix UI as a direct dependency
- React Hook Form
- backend/server
- OCR in phase 1
- automated tests in phase 1

## UX flow

1. **Profile**
   - intro + disclaimer
   - profile form
   - saved reports entry point if history exists
2. **Upload**
   - PDF dropzone
   - sample report button
   - worker progress
   - parse errors/no-text handling
3. **Review**
   - editable extracted marker rows
   - confidence flags
   - manual add/remap/remove/add
   - Confirm & Analyze
4. **Results**
   - summary banner
   - marker cards
   - good/needs attention/concerning sections
   - tooltips for parameter meanings
   - safe recommendations
   - 3D body map
5. **History**
   - local saved reports
   - open/delete/clear data

## Marker coverage for v1

Use PDF reference range when available. Fallback to bundled standard range.

- Blood/immune: Hemoglobin, RBC, Hematocrit/PCV, WBC, Platelets, MCV/MCH/MCHC if present
- Metabolic: Fasting glucose, HbA1c, PP/random glucose if present
- Heart/cardiovascular: Total cholesterol, LDL, HDL, Triglycerides, VLDL/ratio if present
- Liver: ALT/SGPT, AST/SGOT, ALP, Bilirubin, GGT/albumin/protein if present
- Kidneys: Creatinine, BUN/Urea, Uric acid, eGFR, electrolytes if present
- Thyroid: TSH, T3, T4 if present
- Vitamins/minerals if present: Vitamin D, B12, Iron/Ferritin, Calcium

## Body systems in 3D

- `heart`
- `liver`
- `kidneys`
- `thyroid`
- `blood`
- `metabolic`

Each part is a stylized region and represents related systems, not a disease location.

## Safety language

Always use educational framing:

- “may be associated with”
- “often linked to”
- “consider discussing with a doctor”
- “general wellness habits that may help”

Avoid:

- “you have”
- “this means you are diagnose…”
- specific medication advice
- emergency/self-treatment instructions

Always display:

> Educational visualization only. Not medical advice or diagnosis. Consult a qualified clinician for abnormal results.

## Worker-first rule

Offload:

- PDF extraction
- row reconstruction
- marker matching
- unit normalization
- analysis
- recommendations
- IndexedDB CRUD

Keep on main thread:

- React/Mantine rendering
- Zustand state updates
- R3F/WebGL canvas

## Responsive/accessibility expectations

- Desktop: results split between report cards and 3D body.
- Mobile/narrow: stacked layout, no horizontal overflow.
- Status must not rely on color alone; use text/badges.
- Editable review table needs accessible labels; use stacked cards on mobile.
- 3D fallback needed if WebGL fails.
- Respect reduced motion where practical.
