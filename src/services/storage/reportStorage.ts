/**
 * src/services/storage/reportStorage.ts
 *
 * Storage CRUD API used by the storage Web Worker.
 * Wraps the raw idb operations in db.ts. All payloads are structured-clone
 * safe — never stores raw PDF blobs.
 */

import {
  saveAnalysisDB,
  listAnalysesDB,
  getAnalysisDB,
  deleteAnalysisDB,
  clearAllDataDB,
} from './db';
import type { SavedAnalysis } from '../../types/analysis';

/** Save a SavedAnalysis record. Returns the record id. */
export async function saveAnalysis(record: SavedAnalysis): Promise<string> {
  return saveAnalysisDB(record);
}

/** List all SavedAnalysis records, newest first. */
export async function listAnalyses(): Promise<SavedAnalysis[]> {
  return listAnalysesDB();
}

/** Get a single SavedAnalysis by id. Returns undefined if not found. */
export async function getAnalysis(
  id: string
): Promise<SavedAnalysis | undefined> {
  return getAnalysisDB(id);
}

/** Delete a SavedAnalysis by id. */
export async function deleteAnalysis(id: string): Promise<void> {
  return deleteAnalysisDB(id);
}

/** Clear all analyses from the object store. */
export async function clearAllData(): Promise<void> {
  return clearAllDataDB();
}
