<img src="public/favicon.svg" alt="" width="72" />

# SQL-Whistleblower

A browser-based detective game where you solve crimes with real SQL queries. Read the case
file, question the database, arrest the right person.

![The game desktop with a briefing mail and the SQL console](docs/screenshot.png)

- **Real SQL:** SQLite runs in your browser via [sql.js](https://github.com/sql-js/sql.js)
  (WebAssembly). No server, no account.
- **Helpful console:** syntax highlighting, query history, plain-language explanations for
  common errors, and a reset button if you drop a table.
- **Star rating:** wrongful arrests and hints cost you stars.
- **Saved progress:** chapter, editor content and history stay in your browser.

## Cases

| Case | Difficulty | Time | Practises |
|---|---|---|---|
| The Break-In | easy | ~20 min | `WHERE`, `JOIN` |
| The Ghost Invoice | medium | ~35 min | `GROUP BY`, subqueries, multi-step joins |

## Getting started

Requires a current Node.js version (CI uses Node 24).

```bash
npm install
npm run dev
```

| Command | What it does |
|---|---|
| `npm run dev` | Start the development server |
| `npm run build` | Type-check and build to `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run lint` | Run oxlint |
| `npm test` | Run the tests |

The build is a static site. To host it under a subpath, set the base:
`npm run build -- --base=/my-path/`.

Set the `SITE_URL` environment variable (for example `https://example.com`) when building, so
link previews can find the preview image.

## Project structure

| Path | Contents |
|---|---|
| `src/components/` | User interface (React, CSS Modules) |
| `src/engine/` | SQL engine, story loader, saved progress, rating |
| `src/hooks/` | Window management and database access |
| `src/data/storyRegistry.json` | List of selectable cases |
| `public/stories/` | Case data |
| `tests/` | Vitest tests |
| `brand/` | Logo variants and the source of the link preview image |

Queries run in a web worker and are cancelled after 5 seconds, so a runaway join cannot freeze
the page. Cancelling also resets the database. The results table shows the first 500 rows.

## Adding a case

1. Create `public/stories/<story_id>/` with a `story.json` and one JSON file per chapter.
2. Add the case to `src/data/storyRegistry.json`. `path` is relative, for example
   `stories/<story_id>/`.
3. Add a sample solution for each chapter to `tests/stories.test.ts`. The test checks that the
   query returns exactly the person you are looking for.

**`story.json`**

| Field | Meaning |
|---|---|
| `id`, `title` | Must match the registry |
| `author` | Author of the case |
| `chapters` | Chapter file names |
| `baseTables` | Tables available from the start |

**`chapter_*.json`**

| Field | Meaning |
|---|---|
| `chapterNumber` | Starts at 1, no gaps |
| `title` | Chapter title |
| `briefingMail` | `from`, `subject`, `body` |
| `evidence` | List of `id`, `title`, `type` (`text` or `image`), `content` |
| `additionalTables` | Tables added from this chapter on |
| `solution` | `{ "type": "exact_match", "value": "Full Name" }` |
| `hints` | Hints, from vague to specific |
| `debrief` | Explanation shown after the correct arrest |

Tables look like `{ "columns": [...], "rows": [[...], ...] }`. Column types are inferred from the
values. The full types are in `src/types/story.types.ts`.

Names are compared without regard to case, and `ü` matches `ue`.

## Rating

A wrongful arrest costs two penalty points, a hint costs one.

| Penalty points | Stars |
|---|---|
| 0–1 | ★★★ |
| 2–4 | ★★☆ |
| 5 or more | ★☆☆ |

A name that appears in no table counts as a typo and costs nothing.

## Credits

Portraits are drawn locally by [DiceBear](https://www.dicebear.com/) in the "Notionists" style by
Zoish (CC0 1.0).
