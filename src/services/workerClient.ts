import type {
  ReportWorkerRequest,
  ReportWorkerResponse,
  StorageWorkerRequest,
  StorageWorkerResponse,
} from '../workers/workerTypes';

type RequestBase = { type: string; requestId: string };
type ResponseBase = { type: string; requestId: string };

/** Distributes Omit across a request union so each variant keeps its own fields. */
type NewRequest<Request extends RequestBase> = Request extends unknown
  ? Omit<Request, 'requestId'>
  : never;

export type WorkerMessageHandler<Response extends ResponseBase> = (message: Response) => void;

/**
 * Worker runtime failures cannot be tied to one request, so the payload lists
 * every request that was in flight when the failure happened.
 */
export type WorkerErrorInfo = {
  source: 'error' | 'messageerror';
  message: string;
  requestIds: string[];
};

export type WorkerErrorHandler = (info: WorkerErrorInfo) => void;

export type WorkerClient<Request extends RequestBase, Response extends ResponseBase> = {
  /** Post an already-tagged request. Returns its requestId for correlation. */
  post(request: Request, transfer?: Transferable[]): string;
  /** Generate a requestId, tag the request, and post it. */
  send(input: NewRequest<Request>, transfer?: Transferable[]): string;
  /** Watch every accepted (non-stale) response. Returns an unsubscribe function. */
  onMessage(handler: WorkerMessageHandler<Response>): () => void;
  /** Watch responses for one request only. Returns an unsubscribe function. */
  onRequest(requestId: string, handler: WorkerMessageHandler<Response>): () => void;
  /** Watch worker runtime failures and the requests they cleared. */
  onError(handler: WorkerErrorHandler): () => void;
  isPending(requestId: string): boolean;
  /** Drop a request so any late response is ignored. */
  cancelPending(requestId: string): void;
  dispose(): void;
};

export function createRequestId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `req-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function isWorkerMessage(value: unknown): value is ResponseBase {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const candidate = value as Partial<ResponseBase>;
  return typeof candidate.type === 'string' && typeof candidate.requestId === 'string';
}

function isTerminalResponse<Response extends ResponseBase>(message: Response): boolean {
  return message.type.endsWith('_SUCCESS') || message.type.endsWith('_ERROR');
}

function notifyHandlers<T>(handlers: Set<(value: T) => void>, value: T): void {
  for (const handler of [...handlers]) {
    handler(value);
  }
}

/**
 * Thin message bus: tag requests, ignore replies for requests we no longer
 * care about, and notify subscribers. No parsing/analysis logic lives here.
 */
export function createWorkerClient<
  Request extends RequestBase,
  Response extends ResponseBase,
>(
  worker: Worker,
  options: { isTerminal?: (message: Response) => boolean } = {},
): WorkerClient<Request, Response> {
  const pending = new Set<string>();
  const messageHandlers = new Set<WorkerMessageHandler<Response>>();
  const errorHandlers = new Set<WorkerErrorHandler>();
  const isTerminal = options.isTerminal ?? isTerminalResponse;

  const handleMessage = (event: MessageEvent<unknown>) => {
    const message = event.data;
    if (!isWorkerMessage(message) || !pending.has(message.requestId)) {
      return;
    }

    const typedMessage = message as Response;
    notifyHandlers(messageHandlers, typedMessage);

    // Progress messages keep the request open; success/error close it.
    if (isTerminal(typedMessage)) {
      pending.delete(message.requestId);
    }
  };

  const failPendingRequests = (source: WorkerErrorInfo['source'], message: string) => {
    const requestIds = [...pending];
    pending.clear();
    notifyHandlers(errorHandlers, { source, message, requestIds });
  };

  const handleError = (event: ErrorEvent) => {
    failPendingRequests('error', event.message || 'Worker error');
  };

  const handleMessageError = () => {
    failPendingRequests('messageerror', 'Worker message could not be deserialized.');
  };

  worker.addEventListener('message', handleMessage);
  worker.addEventListener('error', handleError);
  worker.addEventListener('messageerror', handleMessageError);

  const client: WorkerClient<Request, Response> = {
    post(request, transfer) {
      pending.add(request.requestId);
      try {
        if (transfer && transfer.length > 0) {
          worker.postMessage(request, transfer);
        } else {
          worker.postMessage(request);
        }
      } catch (error) {
        pending.delete(request.requestId);
        throw error;
      }
      return request.requestId;
    },

    send(input, transfer) {
      const request = { ...input, requestId: createRequestId() } as Request;
      return client.post(request, transfer);
    },

    onMessage(handler) {
      messageHandlers.add(handler);
      return () => {
        messageHandlers.delete(handler);
      };
    },

    onRequest(requestId, handler) {
      const scoped: WorkerMessageHandler<Response> = (message) => {
        if (message.requestId === requestId) {
          handler(message);
        }
      };
      messageHandlers.add(scoped);
      return () => {
        messageHandlers.delete(scoped);
      };
    },

    onError(handler) {
      errorHandlers.add(handler);
      return () => {
        errorHandlers.delete(handler);
      };
    },

    isPending(requestId) {
      return pending.has(requestId);
    },

    cancelPending(requestId) {
      pending.delete(requestId);
    },

    dispose() {
      worker.removeEventListener('message', handleMessage);
      worker.removeEventListener('error', handleError);
      worker.removeEventListener('messageerror', handleMessageError);
      messageHandlers.clear();
      errorHandlers.clear();
      pending.clear();
    },
  };

  return client;
}

export type ReportWorkerClient = WorkerClient<ReportWorkerRequest, ReportWorkerResponse>;

export function createReportWorkerClient(worker: Worker): ReportWorkerClient {
  return createWorkerClient<ReportWorkerRequest, ReportWorkerResponse>(worker);
}

export type StorageWorkerClient = WorkerClient<StorageWorkerRequest, StorageWorkerResponse>;

export function createStorageWorkerClient(worker: Worker): StorageWorkerClient {
  return createWorkerClient<StorageWorkerRequest, StorageWorkerResponse>(worker);
}
