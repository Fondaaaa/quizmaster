# Quiz Import/Export Structure

Quizzes can be exported from and imported into Quizmaster as portable `.zip` archives. This document describes the exact archive layout, `quiz.json` schema, and validation rules enforced by `QuizImportExportService` and `MediaStorage`.

## Archive Layout

A quiz archive is a UTF-8 `.zip` file with `quiz.json` at the root and an optional flat `media/` directory for attachments:

```text
my-quiz.zip
├── quiz.json
└── media/
    ├── photo-01.png
    └── clip-01.mp3
```

- Paths must use forward slashes (`/`) with no leading slash, drive letter, backslashes, or `..` segments.
- Media files must sit directly under `media/` (no nested subdirectories like `media/sub/file.png`).
- Every media file referenced in `quiz.json` must exist in the archive.

---

## `quiz.json` Schema (v1)

Unknown JSON properties are ignored on import.

### Root Object

| Field | Type | Required | Description |
|---|---|---|---|
| `schemaVersion` | integer | Yes | Must be `1`. |
| `exportedAt` | string (ISO-8601 instant) | No | Export timestamp, e.g. `"2026-12-20T17:00:00Z"`. |
| `quiz` | `ExportedQuiz` | Yes | The quiz definition. |

### `ExportedQuiz`

| Field | Type | Required | Description |
|---|---|---|---|
| `name` | string | Yes | Non-blank quiz title. |
| `description` | string \| null | No | Optional summary shown in the master UI. |
| `settings` | `QuizSettings` \| null | No | Board and scoring rules. Defaults to empty `pointScale`, no `maxTries`, no `unlockRule`. |
| `categories` | `ExportedCategory[]` | No | Ordered list of categories (array order = board column order). Defaults to `[]`. |

### `QuizSettings`

| Field | Type | Required | Description |
|---|---|---|---|
| `pointScale` | integer[] | No | Escalating point values per row, each `>= 1` (e.g. `[100, 200, 300, 400, 500]` or `[1, 2, 3, ..., 10]`). When non-empty, enforces a fixed board shape: every category can have at most `pointScale.length` questions, and question `i` is assigned `pointScale[i]` points (overriding `question.points`). Leave empty (`[]`) for freeform categories. |
| `maxTries` | integer \| null | No | Minimum `1`. Locks a question after N wrong attempts. `null` = unlimited. |
| `unlockRule` | `UnlockRule` \| null | No | Optional rule that locks higher-row board tiles until a condition is met. |

### `UnlockRule`

Locks board tiles at 1-based row position `>= fromPosition` until the condition is satisfied.

| Field | Type | Required | Description |
|---|---|---|---|
| `fromPosition` | integer | Yes | 1-based row position (`>= 1`) where locking starts. |
| `kind` | string | Yes | One of `TOTAL_SCORE`, `TEAM_SCORE`, `POSITIONS_CLEARED`. |
| `threshold` | integer | Yes | Condition threshold (`>= 1`). For `POSITIONS_CLEARED`, the 1-based max row that must be closed across all categories (e.g. `2` requires rows 1 and 2 closed everywhere). |

### `ExportedCategory`

| Field | Type | Required | Description |
|---|---|---|---|
| `name` | string | Yes | Non-blank category name. |
| `description` | string \| null | No | Optional category description. |
| `type` | string | Yes | Default `QuestionKind` for questions in this category: `MULTIPLE_CHOICE` or `OPEN`. |
| `defaultPoints` | integer \| null | No | Default points (`>= 1`) used when `pointScale` is empty and a question omits `points`. Defaults to `1`. |
| `questions` | `ExportedQuestion[]` | No | Ordered list of questions (array order = row order within the category). Defaults to `[]`. |

### `ExportedQuestion`

| Field | Type | Required | Description |
|---|---|---|---|
| `type` | string \| null | No | `MULTIPLE_CHOICE`, `OPEN`, or `null` to inherit `category.type`. |
| `text` | string | Yes | Non-blank question prompt shown to players and master. |
| `explanation` | string \| null | No | Optional note/context shown on reveal (and to the master). |
| `options` | `McOption[]` | No | Answer options. Defaults to `[]`. |
| `points` | integer \| null | No | Question points (`>= 0`). Ignored when `settings.pointScale` is non-empty; otherwise falls back to `category.defaultPoints` (or `1`). |
| `media` | `ExportedMedia[]` | No | Ordered list of media attachments. Defaults to `[]`. |

### `McOption`

There is no separate `answer` column: answers are always represented as options with `correct: true`.

| Field | Type | Required | Description |
|---|---|---|---|
| `id` | string | Yes | Non-blank identifier, unique within the question (e.g. `"a"`, `"b"`, `"c"`, `"d"`). |
| `text` | string | Yes | Non-blank option or answer text. |
| `correct` | boolean | Yes | `true` if this option is a correct answer. |

**How question types use `options`:**
- `MULTIPLE_CHOICE`: all options are shown to players (without `correct` flags until reveal).
- `OPEN`: options are hidden from players until reveal; on reveal, options with `correct: true` are displayed as the accepted answer(s).

### `ExportedMedia`

| Field | Type | Required | Description |
|---|---|---|---|
| `kind` | string \| null | No | `IMAGE`, `AUDIO`, or `VIDEO`. If omitted, inferred from the file extension; if provided, must match the extension. |
| `role` | string \| null | No | `QUESTION` (shown as soon as the question opens; default if omitted) or `ANSWER` (never sent to players before reveal). |
| `file` | string | Yes | Archive path in the form `media/<filename>`. |

#### Supported Media Extensions

| `MediaKind` | Allowed Extensions |
|---|---|
| `IMAGE` | `.png`, `.jpg`, `.jpeg`, `.webp`, `.gif` |
| `AUDIO` | `.mp3`, `.ogg`, `.wav`, `.m4a` |
| `VIDEO` | `.mp4`, `.webm` |

---

## Validation Rules & Size Limits

| Limit / Rule | Value |
|---|---|
| Max ZIP archive size | 100 MB (`quizmaster.import.max-size`) |
| Max total uncompressed size | `max(2 × maxImportSize, 200 MB)` |
| Max `quiz.json` size | 5 MB |
| Max ZIP entries | 500 (no duplicate entry names) |
| Max single media file size | 25 MB (`quizmaster.media.max-size`, must be non-empty) |
| Category question count | Must be `<= pointScale.length` when `pointScale` is non-empty |
| Option IDs | Must be unique within each question |

On import, all media files are copied into `data/media/` under generated UUID filenames; if any validation or I/O error occurs, already-copied files are cleaned up and nothing is persisted.

---

## Example `quiz.json`

```json
{
  "schemaVersion": 1,
  "exportedAt": "2026-12-20T17:00:00Z",
  "quiz": {
    "name": "Sample Mixed Quiz",
    "description": "Two categories demonstrating multiple-choice and open image questions.",
    "settings": {
      "pointScale": [100, 200],
      "maxTries": 2,
      "unlockRule": null
    },
    "categories": [
      {
        "name": "Geography",
        "description": "Capitals and rivers",
        "type": "MULTIPLE_CHOICE",
        "defaultPoints": 100,
        "questions": [
          {
            "type": null,
            "text": "What is the capital of Australia?",
            "explanation": "Canberra was chosen in 1908 as a compromise between Sydney and Melbourne.",
            "options": [
              { "id": "a", "text": "Sydney", "correct": false },
              { "id": "b", "text": "Canberra", "correct": true },
              { "id": "c", "text": "Melbourne", "correct": false }
            ],
            "points": 100,
            "media": []
          },
          {
            "type": null,
            "text": "Which river flows through Cairo?",
            "explanation": null,
            "options": [
              { "id": "a", "text": "Nile", "correct": true },
              { "id": "b", "text": "Tigris", "correct": false },
              { "id": "c", "text": "Congo", "correct": false }
            ],
            "points": 200,
            "media": []
          }
        ]
      },
      {
        "name": "Who Is It?",
        "description": "Recognize the person in the photo",
        "type": "OPEN",
        "defaultPoints": 100,
        "questions": [
          {
            "type": null,
            "text": "Who is this actor?",
            "explanation": "Pictured in character.",
            "options": [
              { "id": "a", "text": "Tom Holland", "correct": true }
            ],
            "points": 100,
            "media": [
              {
                "kind": "IMAGE",
                "role": "QUESTION",
                "file": "media/actor-01.png"
              }
            ]
          }
        ]
      }
    ]
  }
}
```

---

## Importing & Exporting

- **Master UI:** Open `http://localhost:8080/master` and use the **Import** / **Export** controls on the quiz list.
- **Admin REST API (localhost only):**
  - Export: `GET /api/admin/quizzes/{id}/export` → `application/zip`
  - Import: `POST /api/admin/quizzes/import` (`multipart/form-data`, field name `file`) → `201 Created` (`QuizDetail`)
