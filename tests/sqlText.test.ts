import { expect, it } from "vitest";
import { explainSqlError, tokenizeSql } from "../src/engine/sqlText";

it("färbt SQL ein, ohne den Text zu verändern", () => {
  const sql = "SELECT name -- from\nFROM t WHERE a = 'x' AND b > 4.5";
  const tokens = tokenizeSql(sql);
  expect(tokens.map((t) => t.text).join("")).toBe(sql);
  expect(tokens.find((t) => t.text === "-- from")?.kind).toBe("comment");
  expect(tokens.find((t) => t.text === "'x'")?.kind).toBe("string");
  expect(tokens.find((t) => t.text === "4.5")?.kind).toBe("number");
});

it("erklärt bekannte Fehler und lässt unbekannte offen", () => {
  expect(explainSqlError("no such table: foo")).toContain("“foo”");
  expect(explainSqlError("etwas anderes")).toBeNull();
});
