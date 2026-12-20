import { create } from 'zustand';
import type { Profile } from '../types/profile';
import type { ParsedReport, ConfirmedMarker } from '../types/report';
import type { AnalysisResult, SavedAnalysis } from '../types/analysis';
import type { BodyPartId } from '../types/body';

export type AppStep = 'profile' | 'upload' | 'review' | 'results';

export type ParseProgress = {
  page: number;
  totalPages: number;
  stage: 'extracting' | 'matching';
};

export type ImportStatus = 'idle' | 'parsing' | 'success' | 'error';
export type AnalysisStatus = 'idle' | 'analyzing' | 'success' | 'error';
export type SaveStatus = 'idle' | 'saving' | 'saved' | 'error';

/** Stable navigation order for keyboard-style body-part cycling. */
export const BODY_PART_NAV_ORDER: readonly BodyPartId[] = [
  'blood',
  'metabolic',
  'heart',
  'liver',
  'kidneys',
  'thyroid',
];

type FlowState = {
  step: AppStep;
  profile: Profile | null;

  parsedReport: ParsedReport | null;
  confirmedMarkers: ConfirmedMarker[];
  analysis: AnalysisResult | null;

  importStatus: ImportStatus;
  parseProgress: ParseProgress | null;
  analysisStatus: AnalysisStatus;
  saveStatus: SaveStatus;

  selectedMarkerId: string | null;
  selectedPartId: BodyPartId | null;
  hoveredPartId: BodyPartId | null;

  activeReportId: string | null;
};

export type AnalyzerStore = FlowState & {
  /** Persisted history survives a flow reset; it is owned by the storage worker. */
  history: SavedAnalysis[];

  setProfile(profile: Profile): void;
  setStep(step: AppStep): void;

  /** Worker-backed actions are declared now and wired in later tasks. */
  startPdfImport(file: File): Promise<void>;
  loadSampleReport(): Promise<void>;
  confirmReviewedMarkers(markers: ConfirmedMarker[]): Promise<void>;
  loadHistory(): Promise<void>;
  openSavedAnalysis(id: string): Promise<void>;
  deleteSavedAnalysis(id: string): Promise<void>;
  clearHistory(): Promise<void>;

  setSelectedMarker(id: string | null): void;
  setSelectedPart(id: BodyPartId | null): void;
  setHoveredPart(id: BodyPartId | null): void;
  selectNextPart(): void;
  selectPrevPart(): void;

  /** Back to a clean profile step; keeps saved history. */
  resetFlow(): void;
  /** Same clean state as resetFlow so no stale report/selection leaks forward. */
  startNewAnalysis(): void;
};

function createCleanFlowState(): FlowState {
  return {
    step: 'profile',
    profile: null,
    parsedReport: null,
    confirmedMarkers: [],
    analysis: null,
    importStatus: 'idle',
    parseProgress: null,
    analysisStatus: 'idle',
    saveStatus: 'idle',
    selectedMarkerId: null,
    selectedPartId: null,
    hoveredPartId: null,
    activeReportId: null,
  };
}

function warnNotImplemented(action: string): void {
  if (import.meta.env.DEV) {
    console.warn(`[AnalyzerStore] ${action}() is scaffolded and wired in a later task.`);
  }
}

function cyclePart(current: BodyPartId | null, delta: 1 | -1): BodyPartId {
  if (!current) {
    return BODY_PART_NAV_ORDER[0];
  }
  const index = BODY_PART_NAV_ORDER.indexOf(current);
  if (index === -1) {
    return BODY_PART_NAV_ORDER[0];
  }
  const nextIndex = (index + delta + BODY_PART_NAV_ORDER.length) % BODY_PART_NAV_ORDER.length;
  return BODY_PART_NAV_ORDER[nextIndex];
}

export const useAnalyzerStore = create<AnalyzerStore>((set) => ({
  ...createCleanFlowState(),
  history: [],

  setProfile: (profile) => set({ profile }),
  setStep: (step) => set({ step }),

  startPdfImport: async (_file) => {
    warnNotImplemented('startPdfImport');
  },
  loadSampleReport: async () => {
    warnNotImplemented('loadSampleReport');
  },
  confirmReviewedMarkers: async (_markers) => {
    warnNotImplemented('confirmReviewedMarkers');
  },
  loadHistory: async () => {
    warnNotImplemented('loadHistory');
  },
  openSavedAnalysis: async (_id) => {
    warnNotImplemented('openSavedAnalysis');
  },
  deleteSavedAnalysis: async (_id) => {
    warnNotImplemented('deleteSavedAnalysis');
  },
  clearHistory: async () => {
    warnNotImplemented('clearHistory');
  },

  setSelectedMarker: (id) => set({ selectedMarkerId: id }),
  setSelectedPart: (id) => set({ selectedPartId: id }),
  setHoveredPart: (id) => set({ hoveredPartId: id }),

  selectNextPart: () =>
    set((state) => ({ selectedPartId: cyclePart(state.selectedPartId, 1) })),
  selectPrevPart: () =>
    set((state) => ({ selectedPartId: cyclePart(state.selectedPartId, -1) })),

  resetFlow: () => set(createCleanFlowState()),
  startNewAnalysis: () => set(createCleanFlowState()),
}));
