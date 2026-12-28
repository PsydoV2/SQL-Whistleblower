// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import LoginScreen from "../src/components/LoginScreen";
import ResultsPane from "../src/components/ResultsPane";
import {
  getStoryProgress,
  resumeStory,
  updateStoryProgress,
} from "../src/engine/progressStore";
import { QUERY_TIMEOUT_MS, SqlClient } from "../src/engine/sqlClient";
import type { SqlRequest } from "../src/engine/sqlProtocol";

const KEY = "sql-whistleblower:progress";

beforeEach(() => localStorage.clear());
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("progressStore", () => {
  it("spielt gelöste alte Spielstände von vorn und merkt sich den Erfolg", () => {
    localStorage.setItem(
      KEY,
      JSON.stringify({ s: { storyId: "s", currentChapter: 2, completed: true } }),
    );
    expect(resumeStory("s", 2)).toMatchObject({ currentChapter: 1, completed: true });
    updateStoryProgress("s", { currentChapter: 2 });
    expect(resumeStory("s", 2).currentChapter).toBe(2);
  });

  it("fängt ungültige Kapitel und kaputte Daten ab", () => {
    updateStoryProgress("s", { currentChapter: 9 });
    expect(resumeStory("s", 2).currentChapter).toBe(1);
    for (const broken of ["null", "[]", "{kaputt", '{"s":null}']) {
      localStorage.setItem(KEY, broken);
      expect(() => getStoryProgress("s")).not.toThrow();
    }
  });
});

describe("ResultsPane", () => {
  it("lässt nach einem JOIN keine alten Spaltenköpfe stehen", () => {
    const result = (columns: string[]) => [
      { columns, rows: [], totalRows: 0, countCapped: false },
    ];
    const { rerender } = render(
      <ResultsPane results={result(["id", "name", "id"])} error={null} />,
    );
    rerender(<ResultsPane results={result(["name"])} error={null} />);
    expect(
      screen.getAllByRole("columnheader").map((th) => th.textContent),
    ).toEqual(["name"]);
  });
});

describe("LoginScreen", () => {
  it("startet das Spiel nicht mehr, wenn man abgebrochen hat", () => {
    vi.useFakeTimers();
    const onLogin = vi.fn();
    const { unmount } = render(
      <LoginScreen storyTitle="X" onLogin={onLogin} onCancel={() => {}} />,
    );
    fireEvent.click(screen.getByLabelText("Anmelden"));
    unmount();
    vi.advanceTimersByTime(2000);
    expect(onLogin).not.toHaveBeenCalled();
  });
});

describe("SqlClient", () => {
  class FakeWorker {
    onmessage: ((event: MessageEvent) => void) | null = null;
    onerror: (() => void) | null = null;
    terminate = vi.fn();
    postMessage(request: SqlRequest) {
      if (request.type === "run" && request.sql === "endlos") return;
      queueMicrotask(() =>
        this.onmessage?.({
          data: { id: request.id, ok: true, outcome: { results: [], durationMs: 1 } },
        } as MessageEvent),
      );
    }
  }

  function setup() {
    const workers: FakeWorker[] = [];
    const client = new SqlClient({}, () => {
      const worker = new FakeWorker();
      workers.push(worker);
      return worker as unknown as Worker;
    });
    return { client, workers };
  }

  it("bricht zu lange Abfragen ab und läuft danach weiter", async () => {
    vi.useFakeTimers();
    const { client, workers } = setup();
    const endless = expect(client.run("endlos")).rejects.toThrow(/abgebrochen/);
    await vi.advanceTimersByTimeAsync(QUERY_TIMEOUT_MS);
    await endless;
    expect(workers[0].terminate).toHaveBeenCalled();
    await expect(client.run("SELECT 1")).resolves.toMatchObject({ durationMs: 1 });
    expect(workers).toHaveLength(2);
  });

  it("baut die Datenbank beim Zurücksetzen neu auf", async () => {
    const { client, workers } = setup();
    await client.run("SELECT 1");
    await client.reset();
    await client.run("SELECT 1");
    expect(workers).toHaveLength(2);
    client.dispose();
    await expect(client.run("SELECT 1")).rejects.toThrow(/geschlossen/);
  });
});
