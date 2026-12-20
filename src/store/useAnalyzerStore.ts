import { create } from 'zustand';
import type { Profile } from '../types/profile';
import type { ParsedReport, ConfirmedMarker } from '../types/report';
import type { AnalysisResult, SavedAnalysis } from '../types/analysis';
import type { BodyPartId } from '../types/body';
import {
  createReportWorkerClient,
  type ReportWorkerClient,
} from '../services/workerClient';
import type { ReportWorkerRequest } from '../workers/workerTypes';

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

// Maximum file size for PDF uploads (10 MB).
const MAX_PDF_SIZE = 10 * 1024 * 1024;

// Lazily created worker + client so parsing stays off the main thread.
let reportWorker: Worker | null = null;
let reportClient: ReportWorkerClient | null = null;

/** Tracks the in-flight analysis requestId so CANCEL_ANALYZE can target it. */
let analysisRequestId: string | null = null;

function getReportClient(): ReportWorkerClient {
  if (!reportClient) {
    const worker = new Worker(
      new URL('../workers/reportWorker.ts', import.meta.url),
      { type: 'module' }
    );
    reportWorker = worker;
    reportClient = createReportWorkerClient(worker);
  }
  return reportClient;
}

type FlowState = {
  step: AppStep;
  profile: Profile | null;

  parsedReport: ParsedReport | null;
  confirmedMarkers: ConfirmedMarker[];
  analysis: AnalysisResult | null;

  importStatus: ImportStatus;
  parseProgress: ParseProgress | null;
  analysisStatus: AnalysisStatus;
  analysisError: string | null;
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

  /** Worker-backed actions. */
  startPdfImport(file: File): Promise<void>;
  loadSampleReport(): Promise<void>;
  cancelPdfImport(): void;
  clearImportError(): void;
  confirmReviewedMarkers(markers: ConfirmedMarker[]): Promise<void>;
  cancelAnalysis(): void;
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
    analysisError: null,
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

/** Input shapes for parse requests (requestId added by the client). */
type ParseRequestInput =
  | Omit<Extract<ReportWorkerRequest, { type: 'PARSE_PDF' }>, 'requestId'>
  | Omit<Extract<ReportWorkerRequest, { type: 'PARSE_SAMPLE' }>, 'requestId'>;

/**
 * Run a single worker request and resolve/reject when a terminal response
 * arrives for that requestId. Progress messages update store state.
 */
function runParseRequest(
  set: (partial: Partial<FlowState>) => void,
  client: ReportWorkerClient,
  input: ParseRequestInput,
  transfer?: Transferable[]
): Promise<void> {
  return new Promise((resolve, reject) => {
    const requestId = client.send(input, transfer);
    let settled = false;

    const unsubscribe = client.onRequest(requestId, (message) => {
      if (settled) return;

      if (message.type === 'PARSE_PROGRESS') {
        set({
          parseProgress: {
            page: message.page,
            totalPages: message.totalPages,
            stage: message.stage,
          },
        });
      } else if (message.type === 'PARSE_SUCCESS') {
        settled = true;
        unsubscribe();
        set({
          parsedReport: message.report,
          importStatus: 'success',
          step: 'review',
          parseProgress: null,
        });
        resolve();
      } else if (message.type === 'PARSE_ERROR') {
        settled = true;
        unsubscribe();
        set({ importStatus: 'error', parseProgress: null });
        reject(new Error(message.error));
      }
    });

    client.onError((info) => {
      if (info.requestIds.includes(requestId) && !settled) {
        settled = true;
        unsubscribe();
        set({ importStatus: 'error', parseProgress: null });
        reject(new Error(info.message));
      }
    });
  });
}

export const useAnalyzerStore = create<AnalyzerStore>((set, get) => ({
  ...createCleanFlowState(),
  history: [],

  setProfile: (profile) => set({ profile }),
  setStep: (step) => set({ step }),

  startPdfImport: async (file) => {
    // ---- Main-thread validation before worker dispatch ----
    const lowerName = file.name.toLowerCase();
    if (!lowerName.endsWith('.pdf')) {
      set({ importStatus: 'error' });
      return;
    }
    if (file.size > MAX_PDF_SIZE) {
      set({ importStatus: 'error' });
      return;
    }

    set({ importStatus: 'parsing', parseProgress: null, parsedReport: null });

    const client = getReportClient();
    const arrayBuffer = await file.arrayBuffer();

    await runParseRequest(
      set,
      client,
      { type: 'PARSE_PDF', buffer: arrayBuffer, fileName: file.name },
      [arrayBuffer]
    );
  },

  loadSampleReport: async () => {
    set({ importStatus: 'parsing', parseProgress: null, parsedReport: null });

    const client = getReportClient();
    await runParseRequest(set, client, { type: 'PARSE_SAMPLE' });
  },

  cancelPdfImport: () => {
    set({ importStatus: 'idle', parseProgress: null, parsedReport: null });
    if (reportWorker) {
      reportWorker.terminate();
      reportWorker = null;
      reportClient = null;
    }
  },

  /** Clear an import error so the user can drop a new file or retry. */
  clearImportError: () => set({ importStatus: 'idle' }),

  confirmReviewedMarkers: async (markers) => {
    const client = getReportClient();
    // Stash the confirmed markers and mark analysis as in flight.
    set({ confirmedMarkers: markers, analysisStatus: 'analyzing', analysisError: null });

    const requestId = client.send({
      type: 'ANALYZE_REPORT',
      markers,
      profile: get().profile ?? {},
    });
    analysisRequestId = requestId;

    const unsubscribe = client.onRequest(requestId, (message) => {
      if (message.type === 'ANALYZE_SUCCESS') {
        unsubscribe();
        analysisRequestId = null;
        set({
          analysis: message.analysis,
          analysisStatus: 'success',
          step: 'results',
        });
      } else if (message.type === 'ANALYZE_ERROR') {
        unsubscribe();
        analysisRequestId = null;
        set({ analysisStatus: 'error', analysisError: message.error });
      }
    });
  },

  cancelAnalysis: () => {
    set({ analysisStatus: 'idle', analysisError: null });
    if (reportClient && analysisRequestId) {
      reportClient.send({
        type: 'CANCEL_ANALYZE',
        targetRequestId: analysisRequestId,
      });
      analysisRequestId = null;
    }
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
