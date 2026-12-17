---
trigger: always_on
description: Engine/plugin boundary and state machine
---
# Architecture

- The core engine (`game/`) owns the lobby, teams, scoring, the state machine and broadcast. It knows nothing about specific question types.
- A new question type is exactly two additions and zero core edits:
  1. A Spring bean implementing `QuestionType` (`id`, `buildPlayerView`, `buildMasterView`, `accept`, `grade`), auto-registered by id.
  2. A frontend renderer registered in `frontend/src/types/registry.ts` under the same id.
- If a new type seems to need a core change, stop and propose extending the plugin interface instead.
- State machine: `LOBBY -> QUESTION_OPEN -> LOCKED -> REVEAL -> next -> FINISHED`. Only the master triggers transitions.
- Question type is per question. `quiz.type` is the default and picks the engine.
- One answer per team. Solo mode is a team of one.
- Keep the design simple. Don't add layers, abstractions or features beyond the current step.
