import storyRegistryData from "../data/storyRegistry.json";
import type {
  Chapter,
  Story,
  StoryRegistry,
  TableData,
} from "../types/story.types";

export class StoryValidationError extends Error {}

/**
 * Liest die statisch gebündelte Liste aller wählbaren Stories.
 */
export function loadStoryRegistry(): StoryRegistry {
  return storyRegistryData as StoryRegistry;
}

async function fetchJson<T>(url: string): Promise<T> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Konnte "${url}" nicht laden (Status ${response.status}).`);
  }
  return (await response.json()) as T;
}

function validateTables(
  tables: Record<string, TableData>,
  context: string,
): void {
  for (const [tableName, table] of Object.entries(tables)) {
    const columnCount = table.columns.length;
    const uniqueColumns = new Set(table.columns);
    if (uniqueColumns.size !== columnCount) {
      throw new StoryValidationError(
        `${context}: Tabelle "${tableName}" enthält doppelte Spaltennamen.`,
      );
    }
    table.rows.forEach((row, rowIndex) => {
      if (row.length !== columnCount) {
        throw new StoryValidationError(
          `${context}: Tabelle "${tableName}", Zeile ${rowIndex + 1} hat ${row.length} Werte, erwartet ${columnCount}.`,
        );
      }
    });
  }
}

function requireText(value: unknown, field: string, context: string): void {
  if (typeof value !== "string" || value.trim().length === 0) {
    throw new StoryValidationError(`${context}: "${field}" fehlt oder ist leer.`);
  }
}

function requireArray(value: unknown, field: string, context: string): void {
  if (!Array.isArray(value)) {
    throw new StoryValidationError(`${context}: "${field}" muss eine Liste sein.`);
  }
}

export function validateStory(story: Story): void {
  const context = `Story "${story.id}"`;
  requireText(story.id, "id", context);
  requireText(story.title, "title", context);
  requireArray(story.chapters, "chapters", context);
  if (story.chapters.length === 0) {
    throw new StoryValidationError(`${context}: enthält keine Kapitel.`);
  }
  validateTables(story.baseTables ?? {}, context);
}

export function validateChapters(chapters: Chapter[]): void {
  chapters.forEach((chapter, index) => {
    const context = `Kapitel ${chapter.chapterNumber} ("${chapter.title}")`;
    if (chapter.chapterNumber !== index + 1) {
      throw new StoryValidationError(
        `${context}: Kapitelnummern müssen lückenlos bei 1 beginnen, erwartet war ${index + 1}.`,
      );
    }
    requireText(chapter.title, "title", context);
    requireText(chapter.briefingMail?.from, "briefingMail.from", context);
    requireText(chapter.briefingMail?.subject, "briefingMail.subject", context);
    requireText(chapter.briefingMail?.body, "briefingMail.body", context);
    requireText(chapter.solution?.value, "solution.value", context);
    requireText(chapter.debrief, "debrief", context);
    requireArray(chapter.evidence, "evidence", context);
    requireArray(chapter.hints, "hints", context);
    validateTables(chapter.additionalTables ?? {}, context);
  });
}

export interface LoadedStory {
  story: Story;
  chapters: Chapter[];
}

/**
 * Lädt story.json und alle Kapitel einer Story, sortiert nach Kapitelnummer,
 * und prüft sie. Der Pfad ist relativ zur Vite-`base`, damit das Spiel auch
 * unter einem Unterpfad läuft.
 */
export async function loadFullStory(path: string): Promise<LoadedStory> {
  const baseUrl = `${import.meta.env.BASE_URL}${path}`;
  const story = await fetchJson<Story>(`${baseUrl}story.json`);
  validateStory(story);
  const chapters = await Promise.all(
    story.chapters.map((fileName) => fetchJson<Chapter>(`${baseUrl}${fileName}`)),
  );
  chapters.sort((a, b) => a.chapterNumber - b.chapterNumber);
  validateChapters(chapters);
  return { story, chapters };
}

/**
 * Baut die kumulierte Tabellenmenge für ein Kapitel: baseTables + die
 * additionalTables aller Kapitel bis einschließlich der übergebenen
 * Kapitelnummer. So wächst die Datenbank über die Story hinweg, ohne dass
 * bereits gefundene Daten verloren gehen.
 */
export function mergeTablesUpToChapter(
  story: Story,
  chapters: Chapter[],
  chapterNumber: number,
): Record<string, TableData> {
  const merged: Record<string, TableData> = { ...story.baseTables };
  for (const chapter of chapters) {
    if (chapter.chapterNumber > chapterNumber) {
      continue;
    }
    Object.assign(merged, chapter.additionalTables);
  }
  return merged;
}
