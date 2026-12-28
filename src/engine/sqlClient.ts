import type { TableData } from "../types/story.types";
import type { QueryOutcome, SqlRequest, SqlResponse } from "./sqlProtocol";

export const QUERY_TIMEOUT_MS = 5000;

type RequestBody = SqlRequest extends infer R
  ? R extends SqlRequest
    ? Omit<R, "id">
    : never
  : never;

interface PendingRequest {
  resolve: (outcome: QueryOutcome | null) => void;
  reject: (error: Error) => void;
}

function createSqlWorker(): Worker {
  return new Worker(new URL("./sqlWorker.ts", import.meta.url), {
    type: "module",
  });
}

function getWasmBaseUrl(): string {
  return new URL(import.meta.env.BASE_URL, document.baseURI).href;
}

/**
 * Führt SQL in einem Web Worker aus, damit teure Abfragen die Oberfläche
 * nicht blockieren. Läuft eine Abfrage zu lange, wird der Worker beendet und
 * beim nächsten Zugriff mit den Originaldaten neu aufgebaut.
 */
export class SqlClient {
  private readonly tables: Record<string, TableData>;
  private readonly createWorker: () => Worker;
  private worker: Worker | null = null;
  private ready: Promise<unknown> | null = null;
  private pending = new Map<number, PendingRequest>();
  private nextId = 1;
  private disposed = false;

  constructor(
    tables: Record<string, TableData>,
    createWorker: () => Worker = createSqlWorker,
  ) {
    this.tables = tables;
    this.createWorker = createWorker;
  }

  /** Startet Worker und Datenbank, falls sie nicht schon laufen. */
  start(): Promise<unknown> {
    if (this.disposed) {
      return Promise.reject(new Error("Datenbank wurde geschlossen."));
    }
    if (this.ready) {
      return this.ready;
    }
    const worker = this.createWorker();
    this.worker = worker;
    worker.onmessage = (event: MessageEvent<SqlResponse>) =>
      this.handleResponse(event.data);
    worker.onerror = () => {
      if (this.worker === worker) {
        this.stop(new Error("Die Datenbank konnte nicht geladen werden."));
      }
    };
    const ready = this.send(worker, {
      type: "init",
      tables: this.tables,
      wasmBaseUrl: getWasmBaseUrl(),
    });
    this.ready = ready;
    // Nach einem Fehlschlag aufräumen, damit der nächste Zugriff neu startet.
    ready.catch((err: Error) => {
      if (this.worker === worker) this.stop(err);
    });
    return ready;
  }

  async run(sql: string): Promise<QueryOutcome> {
    await this.start();
    const worker = this.worker;
    if (!worker) {
      throw new Error("Die Datenbank wurde zurückgesetzt.");
    }
    const timer = setTimeout(() => {
      if (this.worker === worker) {
        this.stop(
          new Error(
            `Abfrage nach ${QUERY_TIMEOUT_MS / 1000} Sekunden abgebrochen. ` +
              "Fehlt eine JOIN-Bedingung oder ein LIMIT? " +
              "Die Datenbank wurde auf den Originalzustand zurückgesetzt.",
          ),
        );
      }
    }, QUERY_TIMEOUT_MS);
    try {
      const outcome = await this.send(worker, { type: "run", sql });
      return outcome ?? { results: [], durationMs: 0 };
    } finally {
      clearTimeout(timer);
    }
  }

  /** Verwirft alle Änderungen und stellt die Originaldaten wieder her. */
  reset(): Promise<unknown> {
    this.stop(new Error("Die Datenbank wurde zurückgesetzt."));
    return this.start();
  }

  dispose(): void {
    this.disposed = true;
    this.stop(new Error("Datenbank wurde geschlossen."));
  }

  private send(worker: Worker, body: RequestBody): Promise<QueryOutcome | null> {
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      worker.postMessage({ ...body, id });
    });
  }

  private handleResponse(response: SqlResponse): void {
    const request = this.pending.get(response.id);
    if (!request) return;
    this.pending.delete(response.id);
    if (response.ok) {
      request.resolve(response.outcome);
    } else {
      request.reject(new Error(response.error));
    }
  }

  private stop(reason: Error): void {
    this.worker?.terminate();
    this.worker = null;
    this.ready = null;
    const pending = [...this.pending.values()];
    this.pending.clear();
    for (const request of pending) {
      request.reject(reason);
    }
  }
}
