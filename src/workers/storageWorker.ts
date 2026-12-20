/**
 * src/workers/storageWorker.ts
 *
 * Storage Web Worker — owns all IndexedDB CRUD for saved analyses.
 * Runs off the main thread so storage operations never block rendering.
 *
 * Protocol: typed StorageWorkerRequest -> StorageWorkerResponse, all with
 * requestId correlation. Stale responses are ignored by the main-thread
 * workerClient.
 */

import type {
  StorageWorkerRequest,
  StorageWorkerResponse,
} from './workerTypes';
import {
  saveAnalysis,
  listAnalyses,
  getAnalysis,
  deleteAnalysis,
  clearAllData,
} from '../services/storage/reportStorage';

function errorCode(err: unknown): 'UNAVAILABLE' | 'QUOTA' | 'UNKNOWN' {
  const name = err instanceof Error ? err.name : '';
  const msg = err instanceof Error ? err.message : String(err);
  if (name === 'QuotaExceededError' || /quota/i.test(msg)) return 'QUOTA';
  if (
    name === 'NotAllowedError' ||
    name === 'SecurityError' ||
    /not allowed|unavailable|security/i.test(msg)
  ) {
    return 'UNAVAILABLE';
  }
  return 'UNKNOWN';
}

self.addEventListener('message', (event: MessageEvent) => {
  const data = event.data;

  // Validate minimal shape.
  if (
    typeof data !== 'object' ||
    data === null ||
    !('type' in data) ||
    typeof (data as any).requestId !== 'string'
  ) {
    return; // ignore malformed messages
  }

  const req = data as StorageWorkerRequest;
  const { type, requestId } = req;

  // We use an async IIFE so we can `await` inside handlers.
  ;(async () => {
    try {
      switch (type) {
        case 'SAVE_ANALYSIS': {
          const id = await saveAnalysis(req.record);
          self.postMessage({ type: 'SAVE_ANALYSIS_SUCCESS', requestId, id });
          break;
        }

        case 'LOAD_HISTORY': {
          const records = await listAnalyses();
          self.postMessage({
            type: 'LOAD_HISTORY_SUCCESS',
            requestId,
            records,
          });
          break;
        }

        case 'LOAD_ANALYSIS': {
          const record = await getAnalysis(req.id);
          self.postMessage({
            type: 'LOAD_ANALYSIS_SUCCESS',
            requestId,
            record,
          });
          break;
        }

        case 'DELETE_ANALYSIS': {
          await deleteAnalysis(req.id);
          self.postMessage({ type: 'DELETE_ANALYSIS_SUCCESS', requestId });
          break;
        }

        case 'CLEAR_DATA': {
          await clearAllData();
          self.postMessage({ type: 'CLEAR_DATA_SUCCESS', requestId });
          break;
        }

        default:
          // eslint-disable-next-line no-console
          console.warn(
            `storageWorker: unexpected request type "${(req as any).type}"`
          );
          break;
      }
    } catch (err) {
      // Unexpected crash — post an error so the main thread doesn't hang.
      const errorMsg = err instanceof Error ? err.message : String(err);
      self.postMessage({
        type: 'STORAGE_ERROR',
        requestId,
        error: `Storage operation failed: ${errorMsg}`,
        code: errorCode(err),
      } as StorageWorkerResponse);
    }
  })();
});
