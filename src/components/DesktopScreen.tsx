import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import {
  loadFullStory,
  mergeTablesUpToChapter,
  type LoadedStory,
} from "../engine/storyLoader";
import type { QueryResult } from "../engine/sqlEngine";
import {
  getStoryProgress,
  resumeStory,
  startNewRun,
  updateStoryProgress,
  type StoryProgress,
} from "../engine/progressStore";
import { formatStars, judgeArrest, rateRun } from "../engine/verdict";
import { useStoryDatabase } from "../hooks/useStoryDatabase";
import { useWindowManager, type WindowDefaults } from "../hooks/useWindowManager";
import Icon from "./Icon";
import MailClient from "./MailClient";
import EvidenceFolder from "./EvidenceFolder";
import TableViewer from "./TableViewer";
import SqlConsole, { type SqlRunInfo } from "./SqlConsole";
import ResultsPane from "./ResultsPane";
import ArrestTool from "./ArrestTool";
import ChapterTransition from "./ChapterTransition";
import FloatingWindow from "./FloatingWindow";
import Taskbar from "./Taskbar";
import PanicOverlay from "./PanicOverlay";
import styles from "./DesktopScreen.module.css";

interface DesktopScreenProps {
  storyId: string;
  storyPath: string;
  onExitToMenu: () => void;
}

type WindowKey = "mail" | "evidence" | "tables" | "sql" | "arrest";

interface WindowConfig extends WindowDefaults {
  label: string;
  glyph: ReactNode;
}

const WINDOW_CONFIG: Record<WindowKey, WindowConfig> = {
  mail: { label: "Mail", glyph: <Icon name="mail" />, width: 440, height: 430, position: { x: 128, y: 20 } },
  evidence: { label: "Beweise", glyph: <Icon name="evidence" />, width: 440, height: 430, position: { x: 148, y: 90 } },
  tables: { label: "Tabellen", glyph: <Icon name="tables" />, width: 460, height: 380, position: { x: 128, y: 280 } },
  sql: { label: "SQL-Konsole", glyph: <Icon name="sql" />, width: 660, height: 640, position: { x: 604, y: 20 } },
  arrest: { label: "Arrest-Tool", glyph: <Icon name="arrest" />, width: 440, height: 260, position: { x: 128, y: 400 } },
};

const DESKTOP_ICON_ORDER: WindowKey[] = [
  "mail",
  "evidence",
  "tables",
  "sql",
  "arrest",
];

type Transition =
  | { kind: "chapter"; nextChapter: number }
  | { kind: "completed"; stars: number };

const HISTORY_LIMIT = 20;
const DEFAULT_SQL = "SELECT * FROM employees;";

function countLabel(count: number, singular: string, plural: string): string {
  return `${count} ${count === 1 ? singular : plural}`;
}

function DesktopScreen({ storyId, storyPath, onExitToMenu }: DesktopScreenProps) {
  const [loadedStory, setLoadedStory] = useState<LoadedStory | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [currentChapterNumber, setCurrentChapterNumber] = useState(1);

  const desktopRef = useRef<HTMLDivElement | null>(null);
  const wm = useWindowManager(WINDOW_CONFIG, desktopRef);
  const { open: openWindow, resetTo: resetWindowsTo } = wm;

  const [queryResults, setQueryResults] = useState<QueryResult[] | null>(null);
  const [queryError, setQueryError] = useState<string | null>(null);
  const [queryRunning, setQueryRunning] = useState(false);
  // Wird bei jedem Kapitelwechsel/Reset erhöht, damit verspätete Antworten
  // alter Abfragen verworfen werden.
  const queryTokenRef = useRef(0);
  const [sqlText, setSqlText] = useState(DEFAULT_SQL);
  const [sqlHistory, setSqlHistory] = useState<string[]>([]);
  const [sqlLastRun, setSqlLastRun] = useState<SqlRunInfo | null>(null);
  const sqlInsertRef = useRef<((token: string) => void) | null>(null);

  const [revealedHints, setRevealedHints] = useState(0);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [wrongArrests, setWrongArrests] = useState(0);
  const [arrestError, setArrestError] = useState<string | null>(null);
  const [transition, setTransition] = useState<Transition | null>(null);
  const [panicActive, setPanicActive] = useState(false);

  const cumulativeTables = useMemo(
    () =>
      loadedStory &&
      mergeTablesUpToChapter(
        loadedStory.story,
        loadedStory.chapters,
        currentChapterNumber,
      ),
    [loadedStory, currentChapterNumber],
  );
  const database = useStoryDatabase(cumulativeTables);

  const clearQueryState = useCallback(() => {
    queryTokenRef.current++;
    setQueryRunning(false);
    setQueryResults(null);
    setQueryError(null);
    setSqlLastRun(null);
  }, []);

  const applyProgress = useCallback(
    (progress: StoryProgress) => {
      setCurrentChapterNumber(progress.currentChapter);
      setSqlText(progress.sqlText ?? DEFAULT_SQL);
      setSqlHistory(progress.sqlHistory);
      setRevealedHints(progress.revealedHints);
      setHintsUsed(progress.hintsUsed);
      setWrongArrests(progress.wrongArrests);
      setArrestError(null);
      setTransition(null);
      clearQueryState();
      resetWindowsTo(["sql", "mail"]);
    },
    [clearQueryState, resetWindowsTo],
  );

  useEffect(() => {
    let cancelled = false;
    loadFullStory(storyPath)
      .then((loaded) => {
        if (cancelled) return;
        setLoadedStory(loaded);
        applyProgress(resumeStory(storyId, loaded.chapters.length));
      })
      .catch((err) => {
        if (!cancelled) {
          setLoadError(err instanceof Error ? err.message : String(err));
        }
      });
    return () => {
      cancelled = true;
    };
  }, [storyPath, storyId, applyProgress]);

  // Editorinhalt und Verlauf überstehen so auch ein Neuladen der Seite.
  useEffect(() => {
    if (!loadedStory) return;
    const id = window.setTimeout(
      () => updateStoryProgress(storyId, { sqlText, sqlHistory }),
      300,
    );
    return () => window.clearTimeout(id);
  }, [loadedStory, storyId, sqlText, sqlHistory]);

  // Boss-Key: öffnet sofort einen echten, unauffälligen Tab (Google) im
  // Vordergrund und überdeckt den Spiel-Tab mit einer neutralen Ansicht.
  // window.open muss direkt aus der User-Geste kommen, sonst blockt der
  // Popup-Blocker – daher hier im Handler, nicht in PanicOverlay.
  function triggerPanic() {
    window.open("https://www.google.com/", "_blank", "noopener,noreferrer");
    setPanicActive(true);
  }

  // Esc löst die Panik aus (das Ausblenden übernimmt PanicOverlay selbst).
  useEffect(() => {
    function handleKey(event: KeyboardEvent) {
      if (event.key === "Escape" && !panicActive) {
        event.preventDefault();
        triggerPanic();
      }
    }
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [panicActive]);

  const currentChapter = loadedStory?.chapters.find(
    (chapter) => chapter.chapterNumber === currentChapterNumber,
  );

  function handleTaskbarClick(key: WindowKey) {
    const win = wm.windows.find((w) => w.key === key);
    if (!win) return;
    if (win.minimized) {
      openWindow(key);
    } else if (win.zIndex === wm.topZIndex) {
      wm.minimize(key);
    } else {
      wm.focus(key);
    }
  }

  const sqlWindow = wm.windows.find((win) => win.key === "sql");
  const sqlVisible = sqlWindow !== undefined && !sqlWindow.minimized;
  const insertIntoSql = useCallback(
    (token: string) => {
      if (sqlVisible && sqlInsertRef.current) {
        sqlInsertRef.current(token);
        return;
      }
      setSqlText((prev) => {
        const needsSpace = prev.length > 0 && !/\s$/.test(prev);
        return prev + (needsSpace ? " " : "") + token;
      });
      openWindow("sql");
    },
    [sqlVisible, openWindow],
  );

  async function handleRunQuery(sql: string) {
    if (queryRunning) return;
    const token = ++queryTokenRef.current;
    const time = new Date().toLocaleTimeString("de-DE");
    const trimmed = sql.trim();
    setQueryRunning(true);
    setSqlHistory((prev) =>
      [trimmed, ...prev.filter((q) => q !== trimmed)].slice(0, HISTORY_LIMIT),
    );
    try {
      const { results, durationMs } = await database.run(sql);
      if (token !== queryTokenRef.current) return;
      const rowCount = results.reduce((sum, r) => sum + r.totalRows, 0);
      const capped = results.some((r) => r.countCapped);
      setQueryResults(results);
      setQueryError(null);
      setSqlLastRun({
        time,
        summary: `${capped ? "über " : ""}${rowCount.toLocaleString("de-DE")} Zeile(n) · ${Math.max(1, Math.round(durationMs))} ms`,
        ok: true,
      });
    } catch (err) {
      if (token !== queryTokenRef.current) return;
      setQueryResults(null);
      setQueryError(err instanceof Error ? err.message : String(err));
      setSqlLastRun({ time, summary: "Fehler in der Abfrage", ok: false });
    }
    setQueryRunning(false);
  }

  async function handleResetDatabase() {
    clearQueryState();
    const token = queryTokenRef.current;
    const time = new Date().toLocaleTimeString("de-DE");
    let info: SqlRunInfo = {
      time,
      summary: "Datenbank zurückgesetzt",
      ok: true,
    };
    try {
      await database.reset();
    } catch {
      info = { time, summary: "Zurücksetzen fehlgeschlagen", ok: false };
    }
    if (token === queryTokenRef.current) setSqlLastRun(info);
  }

  function handleRevealHint() {
    if (!currentChapter || revealedHints >= currentChapter.hints.length) return;
    setRevealedHints(revealedHints + 1);
    setHintsUsed(hintsUsed + 1);
    updateStoryProgress(storyId, {
      revealedHints: revealedHints + 1,
      hintsUsed: hintsUsed + 1,
    });
  }

  function handleArrestSubmit(name: string) {
    if (!loadedStory || !currentChapter || !cumulativeTables) return;

    const verdict = judgeArrest(
      name,
      currentChapter.solution.value,
      cumulativeTables,
    );
    if (verdict === "unknown") {
      setArrestError(
        `"${name}" taucht in keiner Tabelle auf. Prüfe die Schreibweise. Das zählt nicht als Fehlverhaftung.`,
      );
      return;
    }
    if (verdict === "wrong") {
      setWrongArrests(wrongArrests + 1);
      updateStoryProgress(storyId, { wrongArrests: wrongArrests + 1 });
      setArrestError(
        `"${name}" ist nicht die gesuchte Person. Das war Fehlverhaftung Nr. ${wrongArrests + 1} und kostet Bewertung.`,
      );
      return;
    }

    setArrestError(null);
    if (currentChapterNumber < loadedStory.chapters.length) {
      setTransition({ kind: "chapter", nextChapter: currentChapterNumber + 1 });
      return;
    }
    const stars = rateRun(wrongArrests, hintsUsed);
    const previousBest = getStoryProgress(storyId)?.bestStars ?? 0;
    updateStoryProgress(storyId, {
      completed: true,
      runFinished: true,
      bestStars: Math.max(stars, previousBest),
    });
    setTransition({ kind: "completed", stars });
  }

  function handleContinueToNextChapter(nextChapter: number) {
    applyProgress(
      updateStoryProgress(storyId, {
        currentChapter: nextChapter,
        revealedHints: 0,
        sqlText,
        sqlHistory,
      }),
    );
  }

  function handleRestartStory() {
    applyProgress(startNewRun(storyId));
    // In Kapitel 1 bleiben die Tabellen gleich, daher ausdrücklich zurücksetzen.
    if (currentChapterNumber === 1) void handleResetDatabase();
  }

  function renderWindowContent(key: WindowKey) {
    if (!currentChapter || !cumulativeTables) return null;
    switch (key) {
      case "mail":
        return <MailClient mail={currentChapter.briefingMail} />;
      case "evidence":
        return (
          <EvidenceFolder
            evidence={currentChapter.evidence}
            hints={currentChapter.hints}
            revealedHints={revealedHints}
            onRevealHint={handleRevealHint}
          />
        );
      case "tables":
        return <TableViewer tables={cumulativeTables} onInsert={insertIntoSql} />;
      case "sql":
        return (
          <SqlConsole
            value={sqlText}
            onChange={setSqlText}
            onRun={handleRunQuery}
            onReset={handleResetDatabase}
            running={queryRunning}
            history={sqlHistory}
            lastRun={sqlLastRun}
            insertRef={sqlInsertRef}
          >
            <ResultsPane results={queryResults} error={queryError} />
          </SqlConsole>
        );
      case "arrest":
        return (
          <ArrestTool onSubmit={handleArrestSubmit} errorMessage={arrestError} />
        );
      default:
        return null;
    }
  }

  if (loadError) {
    return (
      <div className={styles.screen}>
        <div className={styles.centered}>
          Story konnte nicht geladen werden: {loadError}
        </div>
      </div>
    );
  }

  if (!loadedStory || !currentChapter) {
    return (
      <div className={styles.screen}>
        <div className={styles.centered}>Story wird geladen...</div>
      </div>
    );
  }

  return (
    <div className={styles.screen}>
      <div className={styles.desktop} ref={desktopRef}>
        <div className={styles.iconColumn}>
          {DESKTOP_ICON_ORDER.map((key) => (
            <button
              key={key}
              className={styles.icon}
              onClick={() => openWindow(key)}
            >
              <span className={styles.iconGlyph}>{WINDOW_CONFIG[key].glyph}</span>
              <span className={styles.iconLabel}>{WINDOW_CONFIG[key].label}</span>
            </button>
          ))}
        </div>

        {wm.windows.map((win) => (
          <FloatingWindow
            key={win.key}
            title={WINDOW_CONFIG[win.key].label}
            glyph={WINDOW_CONFIG[win.key].glyph}
            position={win.position}
            size={win.size}
            zIndex={win.zIndex}
            active={win.zIndex === wm.topZIndex}
            minimized={win.minimized}
            maximized={win.maximized}
            onClose={() => wm.close(win.key)}
            onFocus={() => wm.focus(win.key)}
            onMinimize={() => wm.minimize(win.key)}
            onToggleMaximize={() => wm.toggleMaximize(win.key)}
            onMove={(position) => wm.move(win.key, position)}
            onResize={(size) => wm.resize(win.key, size)}
          >
            {renderWindowContent(win.key)}
          </FloatingWindow>
        ))}
      </div>

      <Taskbar
        storyTitle={loadedStory.story.title}
        chapterLabel={`Kapitel ${currentChapter.chapterNumber}: ${currentChapter.title}`}
        windows={wm.windows.map((win) => ({
          key: win.key,
          label: WINDOW_CONFIG[win.key].label,
          glyph: WINDOW_CONFIG[win.key].glyph,
          isActive: !win.minimized && win.zIndex === wm.topZIndex,
          isMinimized: win.minimized,
        }))}
        onWindowButtonClick={(key) => handleTaskbarClick(key as WindowKey)}
        onExitToMenu={onExitToMenu}
        onRestart={handleRestartStory}
        onPanic={triggerPanic}
      />

      {transition?.kind === "chapter" && (
        <ChapterTransition
          eyebrow="Richtige Spur"
          title={`Kapitel ${currentChapterNumber} abgeschlossen`}
          suspect={currentChapter.solution.value}
          text={currentChapter.debrief}
          buttonLabel={`Weiter zu Kapitel ${transition.nextChapter}`}
          onContinue={() => handleContinueToNextChapter(transition.nextChapter)}
        />
      )}
      {transition?.kind === "completed" && (
        <ChapterTransition
          eyebrow="Fall abgeschlossen"
          title={loadedStory.story.title}
          suspect={currentChapter.solution.value}
          text={currentChapter.debrief}
          rating={{
            stars: formatStars(transition.stars),
            label: `${transition.stars} von 3 Sternen`,
            detail: `${countLabel(wrongArrests, "Fehlverhaftung", "Fehlverhaftungen")}, ${countLabel(hintsUsed, "Hinweis", "Hinweise")}`,
          }}
          buttonLabel="Zurück zum Hauptmenü"
          onContinue={onExitToMenu}
        />
      )}

      {panicActive && <PanicOverlay onDismiss={() => setPanicActive(false)} />}
    </div>
  );
}

export default DesktopScreen;
