# SQL-Whistleblower

Ein browserbasiertes Detektiv-Spiel, in dem Spieler Kriminalfälle mit echten SQL-Abfragen
lösen. Reines Frontend (Vite + React + TypeScript), SQL läuft komplett im Browser via
[sql.js](https://github.com/sql-js/sql.js) (SQLite/WASM). Kein Server, keine Datenbank,
keine Authentifizierung.

## Entwicklung

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
```

## Tests

```bash
npm run lint
npm test
```

`tests/stories.test.ts` prüft jede registrierte Story und löst jedes Kapitel mit einer
Musterabfrage. Lint, Tests und Build laufen auch in GitHub Actions.

## Aufbau

- `src/engine/`: SQL-Engine (läuft im Web Worker, Abbruch nach 5 Sekunden), Story-Loader,
  Spielstand (localStorage) und Bewertung
- `src/hooks/`: Fensterverwaltung und Anbindung der Datenbank
- `src/components/`: Oberfläche
- `public/stories/`: Falldaten

## Stories hinzufügen

1. Ordner `public/stories/<story_id>/` mit `story.json` und `chapter_*.json` anlegen.
2. Story in `src/data/storyRegistry.json` eintragen. `path` ist relativ, z. B.
   `stories/<story_id>/`.
3. Für jedes Kapitel eine Musterlösung in `tests/stories.test.ts` ergänzen.

**`story.json`**

| Feld | Bedeutung |
|---|---|
| `id`, `title` | wie in der Registry |
| `author` | Autor der Story |
| `chapters` | Dateinamen der Kapitel |
| `baseTables` | Tabellen, die von Anfang an da sind |

**`chapter_*.json`**

| Feld | Bedeutung |
|---|---|
| `chapterNumber` | lückenlos ab 1 |
| `title` | Kapiteltitel |
| `briefingMail` | `from`, `subject`, `body` |
| `evidence` | Liste aus `id`, `title`, `type` (`text` oder `image`), `content` |
| `additionalTables` | Tabellen, die ab diesem Kapitel dazukommen |
| `solution` | `{ "type": "exact_match", "value": "Voller Name" }`; Groß-/Kleinschreibung und ä/ae sind egal |
| `hints` | Hinweise, vom vagen zum konkreten |
| `debrief` | Auflösung nach der richtigen Verhaftung |

Tabellen haben die Form `{ "columns": [...], "rows": [[...], ...] }`. Die Spaltentypen
leitet das Spiel aus den Werten ab. Die genauen Typen stehen in `src/types/story.types.ts`.

## Bewertung

Pro Fall gibt es bis zu drei Sterne. Eine Fehlverhaftung zählt zwei Strafpunkte, ein Hinweis
einen: bis 1 Punkt drei Sterne, bis 4 Punkte zwei, darüber einer. Namen, die in keiner Tabelle
vorkommen, gelten als Tippfehler und kosten nichts.

## Porträts

Die Porträts zeichnet [DiceBear](https://www.dicebear.com/) lokal im Browser aus dem Namen der
Person, ohne Anfrage an einen Server. Stil: „Notionists“ von Zoish (CC0 1.0).
