import { create } from 'zustand';
import type { Profile } from '../types/profile';
import type { ParsedReport, ConfirmedMarker } from '../types/report';
import type { AnalysisResult, SavedAnalysis } from '../types/analysis';
import type { BodyPartId } from '../types/body';
import {
  createStorageWorkerClient,
  type StorageWorkerClient,
} from '../services/workerClient';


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

// Lazily created storage client so IndexedDB CRUD stays off the main thread.
let storageClient: StorageWorkerClient | null = null;

/** Serialization queue for storage operations to avoid concurrent races. */
let storageBusy = false;
const storageQueue: Array<{
  op: () => Promise<void>;
  resolve: () => void;
  reject: (err: unknown) => void;
}> = [];

function getStorageClient(): StorageWorkerClient {
  if (!storageClient) {
    const worker = new Worker(
      new URL('../workers/storageWorker.ts', import.meta.url),
      { type: 'module' }
    );
    storageClient = createStorageWorkerClient(worker);
  }
  return storageClient;
}

async function processStorageQueue() {
  const next = storageQueue.shift();
  if (!next) {
    storageBusy = false;
    return;
  }
  storageBusy = true;
  try {
    await next.op();
    next.resolve();
  } catch (err) {
    next.reject(err);
  } finally {
    storageBusy = false;
    processStorageQueue();
  }
}

function enqueueStorageOp(op: () => Promise<void>): Promise<void> {
  return new Promise((resolve, reject) => {
    storageQueue.push({ op, resolve, reject });
    if (!storageBusy) processStorageQueue();
  });
}

type FlowState = {
  step: AppStep;
  profile: Profile | null;

  parsedReport: ParsedReport | null;
  confirmedMarkers: ConfirmedMarker[];
  analysis: AnalysisResult | null;

  importStatus: ImportStatus;
  importError: string | null;
  parseProgress: ParseProgress | null;
  analysisStatus: AnalysisStatus;
  analysisError: string | null;
  saveStatus: SaveStatus;

  selectedMarkerId: string | null;
  selectedPartId: BodyPartId | null;
  hoveredPartId: BodyPartId | null;

  activeReportId: string | null;
  lastSavedReportId: string | null;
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
  saveAnalysis(): Promise<void>;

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
    importError: null,
    parseProgress: null,
    analysisStatus: 'idle',
    analysisError: null,
    saveStatus: 'idle',
    selectedMarkerId: null,
    selectedPartId: null,
    hoveredPartId: null,
    activeReportId: null,
    lastSavedReportId: null,
  };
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

export const useAnalyzerStore = create<AnalyzerStore>((set, get) => ({
  ...createCleanFlowState(),
  history: [],

  setProfile: (profile) => set({ profile }),
  setStep: (step) => set({ step }),

  startPdfImport: async (file) => {
    // ---- Main-thread validation before backend submission ----
    const lowerName = file.name.toLowerCase();
    if (!lowerName.endsWith('.pdf')) {
      set({ importStatus: 'error' });
      return;
    }
    if (file.size > MAX_PDF_SIZE) {
      set({ importStatus: 'error' });
      return;
    }

    set({ importStatus: 'parsing', parseProgress: null, parsedReport: null, importError: null });

    try {
      // Use backend PDF parsing - sends FormData to Express server
      const formData = new FormData();
      formData.append('file', file);

      const res = await fetch('http://localhost:4000/api/parse-pdf', {
        method: 'POST',
        body: formData,
        credentials: 'include',
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || 'Backend parsing failed');
      }

      const result = await res.json();

      if (result.ok && result.report) {
        // Success - finalize in store
        await startPdfImport.finalizeBackend(result.report);
        set({
          importStatus: 'success',
          parseProgress: null,
          step: 'review',
          importError: null,
        });
      } else {
        set({
          importStatus: 'error',
          parseProgress: null,
          importError: result.error || 'Backend parsing failed',
        });
      }
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Backend parsing failed';
      set({
        importStatus: 'error',
        parseProgress: null,
        importError: errorMsg,
      });
    }
  },

  loadSampleReport: async () => {
    set({ importStatus: 'parsing', parseProgress: null, parsedReport: null, importError: null });

    try {
      const report = (await import('../data/sampleReport')).createSampleParsedReport();
      set({
        parsedReport: report,
        importStatus: 'success',
        parseProgress: null,
        step: 'review',
      });
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : String(err);
      set({
        importStatus: 'error',
        parseProgress: null,
        importError: errorMsg,
      });
    }
  },

  cancelPdfImport: () => {
    set({ importStatus: 'idle', parseProgress: null, parsedReport: null, importError: null });
  },

  /** Finalize PDF parsing result from backend source. */
  finalizeBackend: (report) => {
    set({
      parsedReport: report,
      importStatus: 'success',
      parseProgress: null,
      step: 'review',
      importError: null,
    });
  },

  /** Clear an import error so the user can drop a new file or retry. */
  clearImportError: () => set({ importStatus: 'idle', importError: null }),

  confirmReviewedMarkers: async (markers) => {
    // Stash the confirmed markers and mark analysis as in flight.
    // Reset save linkage so each newly generated analysis is auto-saved once.
    // Batch all state updates into a single set() to prevent
    // "Maximum update depth exceeded" from nested re-renders.
    try {
      const { analyzeReport } = await import('../domain/analysis/analyzeReport');
      const analysis = analyzeReport(markers, get().profile ?? null);
      // Single set() with all needed fields – one render cycle only.
      set({
        confirmedMarkers: markers,
        analysis,
        analysisStatus: 'success',
        step: 'results',
        saveStatus: 'idle',
        activeReportId: null,
        lastSavedReportId: null,
        analysisError: null,
      });
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : String(err);
      set({
        analysisStatus: 'error',
        analysisError: errorMsg,
        confirmedMarkers: [],
        step: 'review',
      });
    }
  },

  cancelAnalysis: () => {
    set({ analysisStatus: 'idle', analysisError: null });
  },

  loadHistory: async () => {
    await enqueueStorageOp(async () => {
      const client = getStorageClient();
      const requestId = client.send({ type: 'LOAD_HISTORY' });
      await new Promise<void>((resolve, reject) => {
        let settled = false;
        const unsubscribe = client.onRequest(requestId, (message) => {
          if (settled) return;
          if (message.type === 'LOAD_HISTORY_SUCCESS') {
            settled = true;
            unsubscribe();
            set({ history: message.records ?? [] });
            resolve();
          } else if (message.type === 'STORAGE_ERROR') {
            settled = true;
            unsubscribe();
            set({ history: [] });
            reject(new Error(message.error));
          }
        });
        client.onError((info) => {
          if (info.requestIds.includes(requestId) && !settled) {
            settled = true;
            unsubscribe();
            set({ history: [] });
            reject(new Error(info.message));
          }
        });
      });
    });
  },

  openSavedAnalysis: async (id) => {
    await enqueueStorageOp(async () => {
      const client = getStorageClient();
      const requestId = client.send({ type: 'LOAD_ANALYSIS', id });
      await new Promise<void>((resolve, reject) => {
        let settled = false;
        const unsubscribe = client.onRequest(requestId, (message) => {
          if (settled) return;
          if (message.type === 'LOAD_ANALYSIS_SUCCESS') {
            settled = true;
            unsubscribe();
            if (message.record) {
              set({
                profile: message.record.profile,
                confirmedMarkers: message.record.markers,
                analysis: message.record.analysis,
                activeReportId: id,
                lastSavedReportId: id,
                step: 'results',
                analysisStatus: 'success',
                analysisError: null,
                // Prevent auto-save from duplicating an already-saved record.
                saveStatus: 'saved',
              });
            }
            resolve();
          } else if (message.type === 'STORAGE_ERROR') {
            settled = true;
            unsubscribe();
            reject(new Error(message.error));
          }
        });
        client.onError((info) => {
          if (info.requestIds.includes(requestId) && !settled) {
            settled = true;
            unsubscribe();
            reject(new Error(info.message));
          }
        });
      });
    });
  },

  deleteSavedAnalysis: async (id) => {
    await enqueueStorageOp(async () => {
      const client = getStorageClient();
      const requestId = client.send({ type: 'DELETE_ANALYSIS', id });
      await new Promise<void>((resolve, reject) => {
        let settled = false;
        const unsubscribe = client.onRequest(requestId, (message) => {
          if (settled) return;
          if (message.type === 'DELETE_ANALYSIS_SUCCESS') {
            settled = true;
            unsubscribe();
            set((state) => ({
              history: state.history.filter((h) => h.id !== id),
              activeReportId:
                state.activeReportId === id ? null : state.activeReportId,
              lastSavedReportId:
                state.lastSavedReportId === id
                  ? null
                  : state.lastSavedReportId,
            }));
            resolve();
          } else if (message.type === 'STORAGE_ERROR') {
            settled = true;
            unsubscribe();
            reject(new Error(message.error));
          }
        });
        client.onError((info) => {
          if (info.requestIds.includes(requestId) && !settled) {
            settled = true;
            unsubscribe();
            reject(new Error(info.message));
          }
        });
      });
    });
  },

  clearHistory: async () => {
    await enqueueStorageOp(async () => {
      const client = getStorageClient();
      const requestId = client.send({ type: 'CLEAR_DATA' });
      await new Promise<void>((resolve, reject) => {
        let settled = false;
        const unsubscribe = client.onRequest(requestId, (message) => {
          if (settled) return;
          if (message.type === 'CLEAR_DATA_SUCCESS') {
            settled = true;
            unsubscribe();
            set({
              history: [],
              activeReportId: null,
              lastSavedReportId: null,
              saveStatus: 'idle',
            });
            resolve();
          } else if (message.type === 'STORAGE_ERROR') {
            settled = true;
            unsubscribe();
            reject(new Error(message.error));
          }
        });
        client.onError((info) => {
          if (info.requestIds.includes(requestId) && !settled) {
            settled = true;
            unsubscribe();
            reject(new Error(info.message));
          }
        });
      });
    });
  },

  /** Persist the current analysis to IndexedDB via the storage worker. */
  saveAnalysis: async () => {
    const {
      analysis,
      profile,
      confirmedMarkers,
      parsedReport,
      activeReportId,
      lastSavedReportId,
      saveStatus,
    } = get();
    if (!analysis) return;

    // Don't re-save the same analysis twice, and don't start a second save
    // while one is already in flight.
    if (saveStatus === 'saving') return;
    if (
      activeReportId &&
      lastSavedReportId === activeReportId &&
      saveStatus !== 'error'
    ) {
      return;
    }

    set({ saveStatus: 'saving' });

    const record: SavedAnalysis = {
      id: activeReportId || crypto.randomUUID(),
      createdAt:
        get().history.find((h) => h.id === activeReportId)?.createdAt ||
        new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      profile: profile ?? {},
      reportMeta: {
        fileName: parsedReport?.sourceMeta.fileName,
        reportDate: profile?.reportDate,
        source: parsedReport?.sourceMeta.source ?? 'sample',
      },
      markers: confirmedMarkers,
      analysis,
    };

    await enqueueStorageOp(async () => {
      const client = getStorageClient();
      const requestId = client.send({ type: 'SAVE_ANALYSIS', record });
      await new Promise<void>((resolve, reject) => {
        let settled = false;
        const unsubscribe = client.onRequest(requestId, (message) => {
          if (settled) return;
          if (message.type === 'SAVE_ANALYSIS_SUCCESS') {
            settled = true;
            unsubscribe();
            const savedRecord = { ...record, id: message.id };
            set((state) => {
              const exists = state.history.some((h) => h.id === message.id);
              return {
                saveStatus: 'saved',
                lastSavedReportId: message.id,
                activeReportId: message.id,
                history: exists
                  ? state.history.map((h) => (h.id === message.id ? savedRecord : h))
                  : [savedRecord, ...state.history],
              };
            });
            resolve();
          } else if (message.type === 'STORAGE_ERROR') {
            settled = true;
            unsubscribe();
            set({ saveStatus: 'error' });
            reject(new Error(message.error));
          }
        });
        client.onError((info) => {
          if (info.requestIds.includes(requestId) && !settled) {
            settled = true;
            unsubscribe();
            set({ saveStatus: 'error' });
            reject(new Error(info.message));
          }
        });
      });
    });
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
