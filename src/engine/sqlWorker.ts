import type { Database } from "sql.js";
import { createDatabase, loadSqlJs, runQuery } from "./sqlEngine";
import type { QueryOutcome, SqlRequest, SqlResponse } from "./sqlProtocol";

let db: Database | null = null;

async function handle(request: SqlRequest): Promise<QueryOutcome | null> {
  if (request.type === "init") {
    const SQL = await loadSqlJs(request.wasmBaseUrl);
    db = createDatabase(SQL, request.tables);
    return null;
  }
  if (!db) {
    throw new Error("Datenbank ist nicht geladen.");
  }
  const start = performance.now();
  const results = runQuery(db, request.sql);
  return { results, durationMs: performance.now() - start };
}

self.onmessage = async (event: MessageEvent<SqlRequest>) => {
  const { id } = event.data;
  let response: SqlResponse;
  try {
    response = { id, ok: true, outcome: await handle(event.data) };
  } catch (err) {
    response = {
      id,
      ok: false,
      error: err instanceof Error ? err.message : String(err),
    };
  }
  self.postMessage(response);
};
