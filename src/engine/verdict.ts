import type { TableData } from "../types/story.types";

/** Macht Schreibweisen vergleichbar: "Anna Mueller" entspricht "Anna Müller". */
export function normalizeName(name: string): string {
  return name
    .normalize("NFC")
    .toLowerCase()
    .replace(/ä/g, "ae")
    .replace(/ö/g, "oe")
    .replace(/ü/g, "ue")
    .replace(/ß/g, "ss")
    .replace(/\s+/g, " ")
    .trim();
}

export type Verdict = "correct" | "wrong" | "unknown";

/**
 * Prüft eine Verhaftung. "unknown" heißt, dass der Name in keiner Tabelle
 * vorkommt, also vermutlich ein Tippfehler ist und nicht bestraft wird.
 */
export function judgeArrest(
  name: string,
  solution: string,
  tables: Record<string, TableData>,
): Verdict {
  const wanted = normalizeName(name);
  if (wanted === normalizeName(solution)) return "correct";
  const known = Object.values(tables).some((table) =>
    table.rows.some((row) =>
      row.some(
        (value) => typeof value === "string" && normalizeName(value) === wanted,
      ),
    ),
  );
  return known ? "wrong" : "unknown";
}

export const MAX_STARS = 3;

/** Eine Fehlverhaftung wiegt so schwer wie zwei Hinweise. */
export function rateRun(wrongArrests: number, hintsUsed: number): number {
  const penalty = wrongArrests * 2 + hintsUsed;
  if (penalty <= 1) return 3;
  if (penalty <= 4) return 2;
  return 1;
}

export function formatStars(stars: number): string {
  return "★".repeat(stars) + "☆".repeat(MAX_STARS - stars);
}
