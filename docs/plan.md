# Quizmaster – Model & Engine Plan (v1)

## App structure
- `backend/` (existing Spring Boot): REST (master/admin), WebSocket/STOMP (live game), SQLite, serves built player UI and `media/`.
- `frontend/` (React/Vite) with two routes: `/master` (control, localhost only) and `/play` (players, view-only).
- Players open `http://<master-LAN-ip>:8080/play`, pick from the **list of active games**, join a team (or solo).
- Data dir: `data/quizmaster.db`, `data/media/<uuid>.<ext>`.

## Data model (SQLite)
```
quiz(id, name, description, type, settings_json, created_at)
question(id, quiz_id, position, type, text, explanation NULL, options_json, settings_json NULL, points)
media(id, question_id, position, kind[image|audio|video], path, role[question|answer])
game(id, quiz_id, status[lobby|running|finished], mode[teams|solo], created_at, state_json)
team(id, game_id, name)
game_event(id, game_id, seq, type, payload_json, ts)   -- append-only log
```
- **One answer per team.** The first submission counts, or the master can reopen it. Solo mode is a team of one.
- **Game log = event sourcing.** Every master command and player action is appended to `game_event`, with a per-game `seq`. `game.state_json` is only a cached snapshot.
  - Resume: load the snapshot and replay the events after it.
  - Replay and stats: fold over the events (answer times, accuracy per team or question).
  - Event types: `GAME_CREATED, TEAM_CREATED, QUESTION_OPENED, ANSWER_SUBMITTED, QUESTION_LOCKED, ANSWER_GRADED, REVEALED, SCORE_ADJUSTED, GAME_FINISHED`.
- **Reconnect:** players are anonymous viewers, so a reconnect just receives the current snapshot. Only the master's connection matters.
- `question.type`: `MULTIPLE_CHOICE`, `OPEN` (the master judges, or players type later). It is per question, as you chose. `quiz.type` is the default and picks the engine.
- `options_json`: `[{"id":"a","text":"...","correct":true}]`, used by every type. There is no `answer` column: the answer is the option(s) marked `correct`. For `OPEN` the options are hidden from players until reveal (the type plugin decides), and later become accepted answer variants for typed input. `explanation` is optional text shown on reveal.
- `settings_json` holds a typed, per-type blob, for example `{timeLimitSec, pointsMode, ...}`.

## Game engine (plug and play)
Core engine is fixed. It owns the lobby, teams, scoring, the state machine and broadcast.
```
QuestionType (plugin interface)
  id()                       // "MULTIPLE_CHOICE"
  buildPlayerView(question)  // what players see (no answer leaked)
  buildMasterView(question)
  accept(answer, ctx)        // players' input -> Submission
  grade(question, submission) -> Result{correct, points}   // auto, or PENDING_MASTER
```
A new type means one backend class (a Spring bean, auto-registered) plus one frontend renderer registered by `type` id. Core code is unchanged.

State machine per game: `LOBBY -> QUESTION_OPEN -> LOCKED -> REVEAL -> (next) -> FINISHED`. The master sends commands (`start`, `next`, `lock`, `reveal`, `adjustScore`). The server broadcasts a `GameState` snapshot to everyone, and players only get the player view.

Scoring (v1): fully master-controlled. The master awards or adjusts points per team (solo = team of one) after each question, logged as `SCORE_ADJUSTED`. Players are view-only. `accept()` and auto-grade stay in the interface but are unused until player input is added.

## Steps
1. Schema and entities, plus quiz/question CRUD and media upload.
2. Core engine: game lifecycle, WebSocket, state snapshots.
3. `MULTIPLE_CHOICE` type end to end (backend and renderer).
4. `OPEN` type, judged by the master.
5. Player UI: game list, join, team pick. Then the master UI: quiz editor and game control.

## Open questions
All resolved for v1:
- Players are anonymous and view-only. There is no player table and no token. Reload or reconnect = receive the current snapshot.
- Master access (v1): option A, localhost-only. A `RoleResolver` maps each request or WebSocket session to `MASTER` (loopback) or `PLAYER` (everyone else). It guards `/master`, `/api/admin/**` and master commands.
- v2 (not built): add the `HELPER` role (read-only, sees unrevealed question and answer through the master view) and multiple masters, with auth in `RoleResolver` and ordering through `game_event.seq`.
- Timer: skipped for v1 (the master controls the flow).
- Big screen `/screen`: skipped for v1.
- Media shows on each phone.
