import { useCallback, useEffect, useRef } from "react";
import { SqlClient } from "../engine/sqlClient";
import type { QueryOutcome } from "../engine/sqlProtocol";
import type { TableData } from "../types/story.types";

/** Hält zur übergebenen Tabellenmenge eine Datenbank im Web Worker bereit. */
export function useStoryDatabase(tables: Record<string, TableData> | null) {
  const clientRef = useRef<SqlClient | null>(null);

  useEffect(() => {
    if (!tables) return;
    const client = new SqlClient(tables);
    clientRef.current = client;
    // Vorwärmen. Ein Fehler hier taucht bei der ersten Abfrage wieder auf.
    client.start().catch(() => {});
    return () => {
      client.dispose();
      if (clientRef.current === client) clientRef.current = null;
    };
  }, [tables]);

  const run = useCallback((sql: string): Promise<QueryOutcome> => {
    return (
      clientRef.current?.run(sql) ??
      Promise.reject(new Error("The database is still loading."))
    );
  }, []);

  const reset = useCallback(async (): Promise<void> => {
    await clientRef.current?.reset();
  }, []);

  return { run, reset };
}
