import type { TableData } from "../types/story.types";
import type { QueryResult } from "./sqlEngine";

export interface QueryOutcome {
  results: QueryResult[];
  durationMs: number;
}

export type SqlRequest =
  | {
      id: number;
      type: "init";
      tables: Record<string, TableData>;
      wasmBaseUrl: string;
    }
  | { id: number; type: "run"; sql: string };

export type SqlResponse =
  | { id: number; ok: true; outcome: QueryOutcome | null }
  | { id: number; ok: false; error: string };
