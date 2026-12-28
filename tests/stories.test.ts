import { readFileSync } from "node:fs";
import type { SqlJsStatic } from "sql.js";
import { beforeAll, describe, expect, it } from "vitest";
import { createDatabase, loadSqlJs, runQuery } from "../src/engine/sqlEngine";
import {
  loadStoryRegistry,
  mergeTablesUpToChapter,
  validateChapters,
  validateStory,
} from "../src/engine/storyLoader";
import type { Chapter, Story } from "../src/types/story.types";

/**
 * Musterlösung je Story und Kapitel. Jede Abfrage muss genau eine Zeile mit
 * dem Namen der gesuchten Person liefern. Neue Kapitel brauchen hier einen
 * Eintrag, sonst schlägt der Test fehl.
 */
const SOLUTIONS: Record<string, string[]> = {
  story_01_der_einbruch: [
    `SELECT e.name FROM server_logs s JOIN employees e ON e.id = s.employee_id
     WHERE s.ip_address = '192.168.14.22' AND s.timestamp = '2024-03-11 03:14:00'`,
    `SELECT DISTINCT e.name FROM badge_logs b JOIN employees e ON e.id = b.employee_id
     WHERE b.entrance = 'Server room'
       AND b.scan_time BETWEEN '2024-03-11 00:00:00' AND '2024-03-11 06:00:00'`,
  ],
  story_02_die_geisterrechnung: [
    `SELECT e.name FROM invoices i JOIN employees e ON e.id = i.approved_by
     WHERE i.amount >= 4500 AND i.amount < 5000
     GROUP BY e.id HAVING COUNT(*) >= 2 * (
       SELECT MAX(n) FROM (
         SELECT COUNT(*) AS n FROM invoices
         WHERE amount >= 4500 AND amount < 5000 AND approved_by <> e.id
         GROUP BY approved_by))`,
    `SELECT e.name FROM vendors v JOIN employees e ON e.id = v.created_by
     WHERE v.id IN (SELECT vendor_id FROM invoices)
       AND v.id NOT IN (SELECT vendor_id FROM deliveries)`,
    `SELECT DISTINCT e.name FROM payments p
     JOIN invoices i ON i.id = p.invoice_id
     JOIN vendors v ON v.id = i.vendor_id
     JOIN payroll_accounts a ON a.iban = p.iban
     JOIN employees e ON e.id = a.employee_id
     WHERE v.name = 'Falkner Consulting'`,
  ],
};

let SQL: SqlJsStatic;
beforeAll(async () => {
  SQL = await loadSqlJs();
});

function readJson<T>(path: string): T {
  return JSON.parse(readFileSync(`public/${path}`, "utf8")) as T;
}

describe.each(loadStoryRegistry().stories)("$id", (entry) => {
  const story = readJson<Story>(`${entry.path}story.json`);
  const chapters = story.chapters.map((file) =>
    readJson<Chapter>(`${entry.path}${file}`),
  );

  it("ist gültig und passt zur Registry", () => {
    expect(() => validateStory(story)).not.toThrow();
    expect(() => validateChapters(chapters)).not.toThrow();
    expect(story.id).toBe(entry.id);
    expect(story.title).toBe(entry.title);
  });

  it.each(chapters.map((c) => [c.chapterNumber, c] as const))(
    "Kapitel %i ist eindeutig lösbar",
    (number, chapter) => {
      const query = SOLUTIONS[story.id]?.[number - 1];
      expect(query, "Musterlösung fehlt").toBeDefined();
      const db = createDatabase(
        SQL,
        mergeTablesUpToChapter(story, chapters, number),
      );
      expect(runQuery(db, query)[0].rows).toEqual([[chapter.solution.value]]);
      db.close();
    },
  );
});
