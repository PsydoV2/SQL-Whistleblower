export interface StoryProgress {
  storyId: string;
  currentChapter: number;
  /** Wurde die Story irgendwann schon einmal gelöst? */
  completed: boolean;
  /** Ist der aktuelle Durchlauf zu Ende gespielt? */
  runFinished: boolean;
  bestStars: number | null;
  /** Fehlverhaftungen und Hinweise im gesamten aktuellen Durchlauf. */
  wrongArrests: number;
  hintsUsed: number;
  /** Aufgedeckte Hinweise im aktuellen Kapitel. */
  revealedHints: number;
  sqlText: string | null;
  sqlHistory: string[];
}

type ProgressMap = Record<string, StoryProgress>;

const STORAGE_KEY = "sql-whistleblower:progress";

function count(value: unknown): number {
  return typeof value === "number" && Number.isInteger(value) && value > 0
    ? value
    : 0;
}

/** Ergänzt fehlende und verwirft kaputte Felder, z. B. aus alten Spielständen. */
function normalize(storyId: string, raw: unknown): StoryProgress {
  const data = (typeof raw === "object" && raw !== null ? raw : {}) as Record<
    string,
    unknown
  >;
  const completed = data.completed === true;
  return {
    storyId,
    currentChapter: count(data.currentChapter) || 1,
    completed,
    // Alte Spielstände kennen das Feld nicht: gelöst hieß dort zu Ende gespielt.
    runFinished:
      typeof data.runFinished === "boolean" ? data.runFinished : completed,
    bestStars: count(data.bestStars) || null,
    wrongArrests: count(data.wrongArrests),
    hintsUsed: count(data.hintsUsed),
    revealedHints: count(data.revealedHints),
    sqlText: typeof data.sqlText === "string" ? data.sqlText : null,
    sqlHistory: Array.isArray(data.sqlHistory)
      ? data.sqlHistory.filter((entry) => typeof entry === "string")
      : [],
  };
}

function readAll(): ProgressMap {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}");
    if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
      return {};
    }
    return Object.fromEntries(
      Object.entries(parsed).map(([id, raw]) => [id, normalize(id, raw)]),
    );
  } catch {
    return {};
  }
}

export function getStoryProgress(storyId: string): StoryProgress | null {
  return readAll()[storyId] ?? null;
}

export function updateStoryProgress(
  storyId: string,
  patch: Partial<Omit<StoryProgress, "storyId">>,
): StoryProgress {
  const all = readAll();
  const next = { ...(all[storyId] ?? normalize(storyId, null)), ...patch };
  all[storyId] = next;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
  } catch {
    // Speicher voll oder gesperrt: Das Spiel läuft ohne Speichern weiter.
  }
  return next;
}

/** Beginnt die Story von vorn. Gelöst-Status und Bestwertung bleiben. */
export function startNewRun(storyId: string): StoryProgress {
  return updateStoryProgress(storyId, {
    currentChapter: 1,
    runFinished: false,
    wrongArrests: 0,
    hintsUsed: 0,
    revealedHints: 0,
    sqlText: null,
    sqlHistory: [],
  });
}

/** Setzt den laufenden Durchlauf fort oder beginnt einen neuen. */
export function resumeStory(storyId: string, chapterCount: number): StoryProgress {
  const progress = getStoryProgress(storyId);
  if (
    !progress ||
    progress.runFinished ||
    progress.currentChapter > chapterCount
  ) {
    return startNewRun(storyId);
  }
  return progress;
}
