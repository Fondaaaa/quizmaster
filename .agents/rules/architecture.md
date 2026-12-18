---
trigger: always_on
description: Engine/plugin boundary and state machine
---
# Architecture

- The core engine (`game/`) owns the lobby, teams, scoring, the state machine and broadcast. It knows nothing about specific question types.
- A new question type is exactly three additions and no engine edits:
  1. A Spring bean implementing `QuestionType` (`id`, `buildPlayerView`, `buildMasterView`, `accept`, `grade`), auto-registered by id.
  2. A frontend renderer registered in `frontend/src/types/registry.ts` under the same id.
  3. One constant in the `QuestionKind` enum (type safety). It is the only shared edit.
- If a new type seems to need any other core change, stop and propose extending the plugin interface instead.
- State machine: `LOBBY -> BOARD -> QUESTION_OPEN -> (LOCKED ->) REVEAL -> BOARD -> ... -> FINISHED`. Only the master triggers transitions.
- Question type is per question. `category.type` is the default for questions in that category (`question.type = null` inherits it).
- One answer per team. Solo mode is a team of one.
- Keep the design simple. Don't add layers, abstractions or features beyond the current step.
