import type { Profile } from '../types/profile';
import type { ParsedReport, ConfirmedMarker } from '../types/report';
import type { AnalysisResult, SavedAnalysis } from '../types/analysis';

/**
 * Every request and response carries a requestId so the main thread can
 * ignore stale worker replies. Keep all payloads structured-clone safe.
 */

export type ReportWorkerRequest =
  | {
      type: 'PARSE_PDF';
      requestId: string;
      buffer: ArrayBuffer;
      fileName: string;
      profile?: Profile;
    }
  | { type: 'PARSE_SAMPLE'; requestId: string }
  | { type: 'CANCEL_PARSE'; requestId: string; targetRequestId: string }
  | {
      type: 'ANALYZE_REPORT';
      requestId: string;
      markers: ConfirmedMarker[];
      profile: Profile;
    }
  | { type: 'CANCEL_ANALYZE'; requestId: string; targetRequestId: string };

export type ReportWorkerResponse =
  | {
      type: 'PARSE_PROGRESS';
      requestId: string;
      page: number;
      totalPages: number;
      stage: 'extracting' | 'matching';
    }
  | { type: 'PARSE_SUCCESS'; requestId: string; report: ParsedReport }
  | {
      type: 'PARSE_ERROR';
      requestId: string;
      error: string;
      code?: 'NO_TEXT' | 'INVALID_PDF' | 'PASSWORD_PROTECTED' | 'CANCELED' | 'UNKNOWN';
    }
  | { type: 'ANALYZE_SUCCESS'; requestId: string; analysis: AnalysisResult }
  | {
      type: 'ANALYZE_ERROR';
      requestId: string;
      error: string;
      code?: 'CANCELED' | 'UNKNOWN';
    };

export type StorageWorkerRequest =
  | { type: 'SAVE_ANALYSIS'; requestId: string; record: SavedAnalysis }
  | { type: 'LOAD_HISTORY'; requestId: string }
  | { type: 'LOAD_ANALYSIS'; requestId: string; id: string }
  | { type: 'DELETE_ANALYSIS'; requestId: string; id: string }
  | { type: 'CLEAR_DATA'; requestId: string };

export type StorageWorkerResponse =
  | { type: 'SAVE_ANALYSIS_SUCCESS'; requestId: string; id: string }
  | { type: 'LOAD_HISTORY_SUCCESS'; requestId: string; records: SavedAnalysis[] }
  | { type: 'LOAD_ANALYSIS_SUCCESS'; requestId: string; record?: SavedAnalysis }
  | { type: 'DELETE_ANALYSIS_SUCCESS'; requestId: string }
  | { type: 'CLEAR_DATA_SUCCESS'; requestId: string }
  | {
      type: 'STORAGE_ERROR';
      requestId: string;
      error: string;
      code?: 'UNAVAILABLE' | 'QUOTA' | 'UNKNOWN';
    };
