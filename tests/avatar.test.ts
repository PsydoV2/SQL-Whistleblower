import { expect, it } from "vitest";
import { createPortrait } from "../src/engine/avatar";

it("zeichnet pro Person ein festes, eigenes Porträt", () => {
  expect(createPortrait("Anna Müller")).toMatch(/^data:image\/svg\+xml/);
  expect(createPortrait("anna mueller")).toBe(createPortrait("Anna Müller"));
  expect(createPortrait("Markus Schmidt")).not.toBe(createPortrait("Anna Müller"));
});
