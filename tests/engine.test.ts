import type { Database } from "sql.js";
import { beforeEach, describe, expect, it } from "vitest";
import {
  createDatabase,
  loadSqlJs,
  MAX_COUNTED_ROWS,
  MAX_RESULT_ROWS,
  runQuery,
} from "../src/engine/sqlEngine";
import { inferColumnType } from "../src/engine/columnTypes";
import { validateChapters } from "../src/engine/storyLoader";
import { judgeArrest, rateRun } from "../src/engine/verdict";
import { fitWindow } from "../src/hooks/windowLayout";
import type { Chapter } from "../src/types/story.types";

const tables = {
  people: {
    columns: ["id", "name", "active"],
    rows: [
      [1, "Anna Müller", true],
      [2, "Bernd Groß", false],
    ],
  },
};

describe("sqlEngine", () => {
  let db: Database;
  beforeEach(async () => {
    db = createDatabase(await loadSqlJs(), tables);
  });

  it("findet Zahlen auch in Anführungszeichen", () => {
    expect(runQuery(db, "SELECT name FROM people WHERE id = '1'")[0].rows).toEqual([
      ["Anna Müller"],
    ]);
  });

  it("zeigt Spalten auch ohne Treffer und behält doppelte Spaltennamen", () => {
    const [result] = runQuery(
      db,
      "SELECT * FROM people a JOIN people b ON a.id = b.id WHERE a.id = 9",
    );
    expect(result.columns).toEqual(["id", "name", "active", "id", "name", "active"]);
    expect(result.totalRows).toBe(0);
  });

  it("führt mehrere Statements aus und lässt Änderungen ohne Ergebnis", () => {
    const results = runQuery(
      db,
      "DELETE FROM people WHERE id = 1; SELECT COUNT(*) FROM people; -- Ende",
    );
    expect(results.map((r) => r.rows)).toEqual([[[1]]]);
  });

  it("begrenzt Zeilen und bricht endlose Abfragen beim Zählen ab", () => {
    const series = (limit: string) =>
      `WITH RECURSIVE n(x) AS (SELECT 1 UNION ALL SELECT x + 1 FROM n ${limit}) SELECT x FROM n`;
    const [big] = runQuery(db, series("LIMIT 2000"));
    expect(big.rows).toHaveLength(MAX_RESULT_ROWS);
    expect(big).toMatchObject({ totalRows: 2000, countCapped: false });
    const [endless] = runQuery(db, series(""));
    expect(endless).toMatchObject({ totalRows: MAX_COUNTED_ROWS, countCapped: true });
  });

  it("wirft bei ungültigem SQL", () => {
    expect(() => runQuery(db, "SELEC 1")).toThrow(/syntax error/);
  });
});

it("leitet Spaltentypen aus allen Werten ab", () => {
  const rows = [
    [1, 1, null, true],
    [2, 2.5, null, false],
  ];
  expect([0, 1, 2, 3].map((i) => inferColumnType(rows, i))).toEqual([
    "INTEGER",
    "REAL",
    "TEXT",
    "BOOLEAN",
  ]);
});

describe("verdict", () => {
  it.each([
    ["Anna Müller", "correct"],
    ["  anna   MUELLER ", "correct"],
    ["Bernd Gross", "wrong"],
    ["Ana Müller", "unknown"],
  ])("%s -> %s", (name, expected) => {
    expect(judgeArrest(name, "Anna Müller", tables)).toBe(expected);
  });

  it("bewertet Fehlverhaftungen strenger als Hinweise", () => {
    expect([rateRun(0, 1), rateRun(1, 0), rateRun(2, 0), rateRun(2, 1)]).toEqual([
      3, 2, 2, 1,
    ]);
  });
});

it("holt Fenster auf kleinen Bildschirmen ins Sichtfeld", () => {
  const { position, size } = fitWindow(
    { x: 1000, y: 380 },
    { width: 440, height: 360 },
    { width: 1280, height: 600 },
  );
  expect(position.x + size.width).toBeLessThanOrEqual(1280);
  expect(position.y + size.height).toBeLessThanOrEqual(600);
});

it("lehnt Kapitel mit Nummernlücke ab", () => {
  expect(() =>
    validateChapters([{ chapterNumber: 2, title: "X" } as Chapter]),
  ).toThrow(/without gaps/);
});
