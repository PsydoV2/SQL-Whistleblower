import type { TableData } from "../types/story.types";

export type ColumnType = "INTEGER" | "REAL" | "TEXT" | "BOOLEAN";

/** Leitet den SQL-Typ einer Spalte aus ihren vorhandenen Werten ab. */
export function inferColumnType(
  rows: TableData["rows"],
  colIndex: number,
): ColumnType {
  const values = rows
    .map((row) => row[colIndex])
    .filter((value) => value !== null && value !== undefined);
  if (values.length === 0) return "TEXT";
  if (values.every((value) => typeof value === "boolean")) return "BOOLEAN";
  if (values.every((value) => typeof value === "number")) {
    return values.every((value) => Number.isInteger(value)) ? "INTEGER" : "REAL";
  }
  return "TEXT";
}
