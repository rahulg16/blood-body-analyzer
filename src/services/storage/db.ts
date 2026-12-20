import { openDB, DBSchema } from 'idb';

interface StorageSchema extends DBSchema {
  analyses: {
    id: string;
    // Schema version 1: basic analysis record
    // Future versions can add more keys/indices here
  };
}

export const DB_NAME = 'blood-body-analyzer';
export const DB_VERSION = 1;
export const ANALYSES_STORE = 'analyses';

// Open the IndexedDB database with versioned upgrade logic
export const openAnalysisDB = () =>
  openDB<StorageSchema>(DB_NAME, DB_VERSION, {
    upgrade(db) {
      const store = db.createObjectStore(ANALYSES_STORE, { keyPath: 'id' });
      // Index createdAt for sorted listing by date
      store.createIndex('createdAt', 'createdAt');
    },
  });

/**
 * Save a SavedAnalysis record to IndexedDB.
 * Returns the record id.
 */
export async function saveAnalysisDB(
  record: SavedAnalysis
): Promise<string> {
  const db = await openAnalysisDB();
  const tx = db.transaction(ANALYSES_STORE, 'readwrite');
  const store = tx.objectStore(ANALYSES_STORE);
  // Ensure id and timestamps are set
  const now = new Date().toISOString();
  const payload = {
    ...record,
    id: record.id || crypto.randomUUID(),
    createdAt: record.createdAt || now,
    updatedAt: now,
  };
  await store.add(payload);
  await tx.done;
  return payload.id;
}

/**
 * List all SavedAnalysis records, sorted by createdAt descending.
 */
export async function listAnalysesDB(): Promise<SavedAnalysis[]> {
  const db = await openAnalysisDB();
  const tx = db.transaction(ANALYSES_STORE, 'readonly');
  const store = tx.objectStore(ANALYSES_STORE);
  const all = await store.getAll();
  // Sort by createdAt descending (newest first)
  return all.sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

/**
 * Get a single SavedAnalysis by id.
 */
export async function getAnalysisDB(id: string): Promise<SavedAnalysis | undefined> {
  const db = await openAnalysisDB();
  const tx = db.transaction(ANALYSES_STORE, 'readonly');
  const store = tx.objectStore(ANALYSES_STORE);
  return store.get(id);
}

/**
 * Delete a SavedAnalysis by id.
 */
export async function deleteAnalysisDB(id: string): Promise<void> {
  const db = await openAnalysisDB();
  const tx = db.transaction(ANALYSES_STORE, 'readwrite');
  const store = tx.objectStore(ANALYSES_STORE);
  await store.delete(id);
  await tx.done;
}

/**
 * Clear all data from the analyses object store.
 */
export async function clearAllDataDB(): Promise<void> {
  const db = await openAnalysisDB();
  const tx = db.transaction(ANALYSES_STORE, 'readwrite');
  const store = tx.objectStore(ANALYSES_STORE);
  await store.clear();
  await tx.done;
}