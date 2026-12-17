---
trigger: model_decision
description: Use when touching H2 schema, migrations, game_event, or media storage
---
# Data and events

- H2 (file mode, `data/quizmaster.mv.db`) is the only store. Schema changes are Flyway migrations only (`src/main/resources/db/migration/V<n>__name.sql`). Never edit an applied migration.
- Tables: `quiz`, `question`, `media`, `game`, `team`, `game_event`. There is no player table (players are anonymous).
- JSON columns (`settings_json`, `options_json`, `payload_json`, `state_json`) map to typed records. Don't pass raw maps around.
- `game_event` is append-only, with a per-game increasing `seq`. Never update or delete rows.
- A game changes only by appending an event and applying it. Resume = snapshot plus replay of later events. Replay and stats are folds over events.
- Events: `GAME_CREATED, TEAM_CREATED, QUESTION_OPENED, ANSWER_SUBMITTED, QUESTION_LOCKED, ANSWER_GRADED, REVEALED, SCORE_ADJUSTED, GAME_FINISHED`. Adding an event type needs a replay test.
- Media files: stored in `data/media/<uuid>.<ext>`, with the relative path in the `media` table. Delete the file when its row is deleted.
- `data/` is never committed.
