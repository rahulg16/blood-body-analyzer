# Shared Contracts — Blood Body Analyzer

These contracts prevent cross-plan drift. If a plan file disagrees with this file, follow this file unless the user explicitly decides otherwise.

## Folder structure

```text
blood-body-analyzer/
  AGENTS.md
  Plans/
    00-project-context.md
    00-shared-contracts.md
    00-subagent-handoff.md
    blood-body-analyzer-01-profile-landing.md
    blood-body-analyzer-02-pdf-upload-worker.md
    blood-body-analyzer-03-review-extracted-values.md
    blood-body-analyzer-04-analysis-results-dashboard.md
    blood-body-analyzer-05-3d-body-map.md
    blood-body-analyzer-06-persistence-history.md
  src/
    main.tsx
    App.tsx
    index.css
    theme.ts
    app/
      AppLayout.tsx
      providers.tsx
    features/
      profile/components/
      upload/components/
      upload/hooks/
      report/components/
      body-map/components/
      history/components/
      recommendations/components/
    components/
      ui/                 # only tiny app wrappers if needed
      common/
        DisclaimerBanner.tsx
        EmptyState.tsx
        LoadingState.tsx
        ErrorState.tsx
    domain/
      markers/
      report/
      analysis/
      body/
    workers/
      workerTypes.ts
      reportWorker.ts
      storageWorker.ts
    services/
      pdf/
      storage/
      workerClient.ts
    store/
      useAnalyzerStore.ts
    types/
      profile.ts
      marker.ts
      report.ts
      analysis.ts
      body.ts
    data/
      sampleReport.ts
    lib/
      cn.ts
      format.ts
  postcss.config.cjs
  vite.config.ts
  package.json
  tsconfig.json
```

## Core type names

Use these names consistently.

### Profile

```ts
type Sex = 'male' | 'female' | 'other' | 'prefer_not_to_say';

type Profile = {
  name?: string;
  age?: number;
  sex?: Sex;
  reportDate?: string; // ISO date
};
```

### Flow

```ts
type AppStep = 'profile' | 'upload' | 'review' | 'results';
```

### Marker status

```ts
type MarkerStatus =
  | 'good'
  | 'borderline'
  | 'needs_attention'
  | 'concerning'
  | 'unknown';

type BodySystemStatus =
  | 'good'
  | 'borderline'
  | 'needs_attention'
  | 'concerning'
  | 'no_data';
```

### Body part IDs

```ts
type BodyPartId =
  | 'heart'
  | 'liver'
  | 'kidneys'
  | 'thyroid'
  | 'blood'
  | 'metabolic';
```

### Reference range

```ts
type RangeSource = 'pdf' | 'standard' | 'manual' | 'unknown';

type ReferenceRange = {
  min?: number;
  max?: number;
  unit?: string;
  text?: string; // for negative/positive/<x/>x
  source: RangeSource;
};
```

### Parsed marker candidate

```ts
type ParsedMarkerCandidate = {
  id: string;
  markerId?: string;
  name: string;
  rawValue?: string;
  value?: number;
  unit?: string;
  refRange?: ReferenceRange;
  rawLine: string;
  page?: number;
  confidence: number; // 0..1
  reasons?: string[];
};
```

### Parsed report

```ts
type ParsedReport = {
  markers: ParsedMarkerCandidate[];
  unparsedLines: string[];
  warnings: string[];
  sourceMeta: {
    fileName?: string;
    source: 'pdf' | 'sample' | 'manual';
    extractedTextAvailable: boolean;
    pageCount?: number;
  };
};
```

### Confirmed marker

```ts
type ConfirmedMarker = {
  id: string;
  markerId: string;
  name: string;
  value?: number;
  rawValue?: string;
  unit?: string;
  refRange?: ReferenceRange;
  source: 'pdf' | 'sample' | 'manual';
  confidence: number;
  rawLine?: string;
};
```

### Analysis result

```ts
type MarkerAnalysis = {
  markerId: string;
  name: string;
  status: MarkerStatus;
  direction?: 'low' | 'high' | 'normal' | 'unknown';
  valueLabel: string;
  rangeLabel: string;
  rangeSource: RangeSource;
  shortMeaning: string;
  detailMeaning: string;
  whatMayMean: string;
  suggestions: string[];
  relatedBodyParts: BodyPartId[];
};

type SystemAnalysis = {
  bodyPartId: BodyPartId;
  status: BodySystemStatus;
  summary: string;
  markerIds: string[];
};

type AnalysisResult = {
  generatedAt: string;
  overallText: string;
  counts: {
    good: number;
    borderline: number;
    needsAttention: number;
    concerning: number;
    unknown: number;
  };
  markers: MarkerAnalysis[];
  systems: SystemAnalysis[];
  highlights: {
    good: string[];
    needsAttention: string[];
  };
};
```

### Saved analysis

```ts
type SavedAnalysis = {
  id: string;
  createdAt: string;
  updatedAt: string;
  profile: Profile;
  reportMeta: {
    fileName?: string;
    reportDate?: string;
    source: 'pdf' | 'sample' | 'manual';
  };
  markers: ConfirmedMarker[];
  analysis: AnalysisResult;
};
```

## Worker contracts

All worker requests and responses include `requestId: string`.

### Report worker requests

```ts
type ReportWorkerRequest =
  | { type: 'PARSE_PDF'; requestId: string; buffer: ArrayBuffer; fileName: string; profile?: Profile }
  | { type: 'PARSE_SAMPLE'; requestId: string }
  | { type: 'CANCEL_PARSE'; requestId: string; targetRequestId: string }
  | { type: 'ANALYZE_REPORT'; requestId: string; markers: ConfirmedMarker[]; profile: Profile }
  | { type: 'CANCEL_ANALYZE'; requestId: string; targetRequestId: string };
```

### Report worker responses

```ts
type ReportWorkerResponse =
  | { type: 'PARSE_PROGRESS'; requestId: string; page: number; totalPages: number; stage: 'extracting' | 'matching' }
  | { type: 'PARSE_SUCCESS'; requestId: string; report: ParsedReport }
  | { type: 'PARSE_ERROR'; requestId: string; error: string; code?: 'NO_TEXT' | 'INVALID_PDF' | 'PASSWORD_PROTECTED' | 'CANCELED' | 'UNKNOWN' }
  | { type: 'ANALYZE_SUCCESS'; requestId: string; analysis: AnalysisResult }
  | { type: 'ANALYZE_ERROR'; requestId: string; error: string; code?: 'CANCELED' | 'UNKNOWN' };
```

### Storage worker requests

```ts
type StorageWorkerRequest =
  | { type: 'SAVE_ANALYSIS'; requestId: string; record: SavedAnalysis }
  | { type: 'LOAD_HISTORY'; requestId: string }
  | { type: 'LOAD_ANALYSIS'; requestId: string; id: string }
  | { type: 'DELETE_ANALYSIS'; requestId: string; id: string }
  | { type: 'CLEAR_DATA'; requestId: string };
```

### Storage worker responses

```ts
type StorageWorkerResponse =
  | { type: 'SAVE_ANALYSIS_SUCCESS'; requestId: string; id: string }
  | { type: 'LOAD_HISTORY_SUCCESS'; requestId: string; records: SavedAnalysis[] }
  | { type: 'LOAD_ANALYSIS_SUCCESS'; requestId: string; record?: SavedAnalysis }
  | { type: 'DELETE_ANALYSIS_SUCCESS'; requestId: string }
  | { type: 'CLEAR_DATA_SUCCESS'; requestId: string }
  | { type: 'STORAGE_ERROR'; requestId: string; error: string; code?: 'UNAVAILABLE' | 'QUOTA' | 'UNKNOWN' };
```

## Store contract

`src/store/useAnalyzerStore.ts` should expose state/actions with these names:

```ts
type AnalyzerStore = {
  step: AppStep;
  profile: Profile | null;

  parsedReport: ParsedReport | null;
  confirmedMarkers: ConfirmedMarker[];
  analysis: AnalysisResult | null;

  importStatus: 'idle' | 'parsing' | 'success' | 'error';
  parseProgress: { page: number; totalPages: number; stage: 'extracting' | 'matching' } | null;
  analysisStatus: 'idle' | 'analyzing' | 'success' | 'error';
  saveStatus: 'idle' | 'saving' | 'saved' | 'error';

  selectedMarkerId: string | null;
  selectedPartId: BodyPartId | null;
  hoveredPartId: BodyPartId | null;

  history: SavedAnalysis[];
  activeReportId: string | null;

  setProfile(profile: Profile): void;
  setStep(step: AppStep): void;
  startPdfImport(file: File): Promise<void>;
  loadSampleReport(): Promise<void>;
  confirmReviewedMarkers(markers: ConfirmedMarker[]): Promise<void>;
  setSelectedMarker(id: string | null): void;
  setSelectedPart(id: BodyPartId | null): void;
  setHoveredPart(id: BodyPartId | null): void;
  selectNextPart(): void;
  selectPrevPart(): void;
  loadHistory(): Promise<void>;
  openSavedAnalysis(id: string): Promise<void>;
  deleteSavedAnalysis(id: string): Promise<void>;
  clearHistory(): Promise<void>;
  resetFlow(): void;
  startNewAnalysis(): void;
};
```

## Dependency/version notes

- Use Vite's module worker syntax:
  - `new Worker(new URL('../workers/reportWorker.ts', import.meta.url), { type: 'module' })`
- PDF `ArrayBuffer` must be transferred with the `transfer` list.
- `@mantine/core/styles.css`, `@mantine/dates/styles.css`, `@mantine/dropzone/styles.css`, and `@mantine/notifications/styles.css` must be imported.
- Add `@mantine/dates` + `dayjs` for report date input.
- No Tailwind config or Tailwind dependencies.

## Status display mapping

Use Mantine theme colors/badges consistently:

| Status | Meaning | Color family |
|---|---|---|
| good | normal / healthy-looking | green/teal |
| borderline | near edge | yellow |
| needs_attention | clearly outside range | orange |
| concerning | significantly abnormal | red |
| no_data | no marker data | gray |
| unknown | cannot analyze | gray |

Never rely on color alone; show text labels.
