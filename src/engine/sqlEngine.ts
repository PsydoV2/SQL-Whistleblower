import initSqlJs, { type Database, type SqlJsStatic, type SqlValue } from "sql.js";
import type { TableData } from "../types/story.types";
import { inferColumnType } from "./columnTypes";

/** So viele Zeilen werden pro Ergebnis höchstens übertragen und angezeigt. */
export const MAX_RESULT_ROWS = 500;

/** Bis hierhin wird weitergezählt, danach heißt es nur noch "mehr als". */
export const MAX_COUNTED_ROWS = 100_000;

export function loadSqlJs(wasmBaseUrl?: string): Promise<SqlJsStatic> {
  return initSqlJs(
    wasmBaseUrl === undefined
      ? undefined
      : { locateFile: (file) => `${wasmBaseUrl}${file}` },
  );
}

function quoteIdentifier(name: string): string {
  return `"${name.replace(/"/g, '""')}"`;
}

function toBindValue(value: string | number | boolean | null): SqlValue {
  if (typeof value === "boolean") {
    return value ? 1 : 0;
  }
  return value;
}

/**
 * Baut aus den Tabellendaten eines Kapitels (baseTables + kumulierte
 * additionalTables) eine frische in-memory SQLite-Datenbank. Die Spalten
 * bekommen Typen, damit auch Vergleiche wie `employee_id = '1'` greifen.
 */
export function createDatabase(
  SQL: SqlJsStatic,
  tables: Record<string, TableData>,
): Database {
  const db = new SQL.Database();

  for (const [tableName, table] of Object.entries(tables)) {
    const columnsSql = table.columns
      .map((col, i) => `${quoteIdentifier(col)} ${inferColumnType(table.rows, i)}`)
      .join(", ");
    db.run(`CREATE TABLE ${quoteIdentifier(tableName)} (${columnsSql});`);

    if (table.rows.length === 0) {
      continue;
    }

    const placeholders = table.columns.map(() => "?").join(", ");
    const stmt = db.prepare(
      `INSERT INTO ${quoteIdentifier(tableName)} VALUES (${placeholders});`,
    );
    for (const row of table.rows) {
      stmt.run(row.map(toBindValue));
    }
    stmt.free();
  }

  return db;
}

export interface QueryResult {
  columns: string[];
  /** Höchstens MAX_RESULT_ROWS Zeilen. */
  rows: SqlValue[][];
  /** Tatsächliche Zeilenzahl, gezählt bis MAX_COUNTED_ROWS. */
  totalRows: number;
  /** true, wenn das Zählen bei MAX_COUNTED_ROWS abgebrochen wurde. */
  countCapped: boolean;
}

/**
 * Führt beliebiges SQL (auch mehrere Statements) aus. Wirft bei ungültigem
 * SQL eine Error-Instanz. Statements ohne Ergebnisspalten (z. B. UPDATE)
 * liefern kein QueryResult.
 */
export function runQuery(db: Database, sql: string): QueryResult[] {
  const results: QueryResult[] = [];
  for (const stmt of db.iterateStatements(sql)) {
    const columns = stmt.getColumnNames();
    const rows: SqlValue[][] = [];
    let totalRows = 0;
    let countCapped = false;
    while (stmt.step()) {
      if (totalRows >= MAX_COUNTED_ROWS) {
        countCapped = true;
        break;
      }
      totalRows++;
      if (rows.length < MAX_RESULT_ROWS) {
        rows.push(stmt.get());
      }
    }
    if (columns.length > 0) {
      results.push({ columns, rows, totalRows, countCapped });
    }
  }
  return results;
}
