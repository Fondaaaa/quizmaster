# Quizmaster Architecture

Quizmaster is a local, LAN-first quiz game. The host PC runs a single Spring Boot application that serves both the backend APIs and the built React frontend, while players on the same network watch live on their phones (view-only in v1).

---

## 1. Overview & Runtime Topology

- **Backend:** Spring Boot 4.2, Java 25, Maven, H2 (file mode with Flyway migrations), WebSocket/STOMP.
- **Frontend:** React, Vite, TypeScript, Tailwind CSS in `frontend/`.
- **Binding & static serving:**
  - The backend binds to `0.0.0.0:8080` (`server.address=0.0.0.0` in `src/main/resources/application.properties`).
  - Built frontend assets are served from `frontend/dist/` during local runs and embedded under `BOOT-INF/classes/static/` in the packaged JAR.
- **Routes (`SpaForwardController`):**
  - `/` — redirects by role (`MASTER` → `/master`, `PLAYER` → `/play`).
  - `/master` — host-only game control panel and quiz editor.
  - `/play` — anonymous, view-only LAN player UI (active game list and live game view).
- **Local data (gitignored):**
  - Database: `data/quizmaster.mv.db`
  - Uploaded media: `data/media/<uuid>.<ext>`

---

## 2. Module Layout

```text
src/main/java/com/fonda/quizmaster/
  quiz/       Quiz, Category, Question, Media entities, repositories, CRUD, import/export, MediaStorage
  game/       Core engine: lifecycle, state machine, event sourcing, snapshots, board unlock, team colors
  types/      QuestionType plugin interface, registry, built-in types (MultipleChoiceType, OpenType)
  security/   Role, RoleResolver, AdminGuardFilter
  web/        REST + STOMP controllers, GameBroadcaster, WebSocketConfig, SpaForwardController, DTOs (web/dto/)

frontend/src/
  master/     Master game control UI and quiz editor
  player/     Player active game list and live game view
  types/      Question renderer registry (registry.ts, registerAll.ts) and per-type renderers
  shared/     Shared DTO types, REST/STOMP clients, useGameState, GameBoard, QuestionViewHost, i18n, theme
```

---

## 3. Security & Roles

- **Roles:** `Role.MASTER` and `Role.PLAYER` (`HELPER` is deferred to v2).
- **Single authority:** `RoleResolver` is the only place that resolves a client's role. It inspects the socket remote address (never `X-Forwarded-For`): loopback addresses (`127.0.0.1` / `::1`) resolve to `MASTER`; everything else resolves to `PLAYER`.
- **HTTP guard:** `AdminGuardFilter` enforces `MASTER` on `/master`, `/api/admin/**`, and `/media/**` (returning `403 Forbidden` for non-loopback requests).
- **WebSocket guard:** `WebSocketConfig` resolves the role during the HTTP handshake (`HandshakeInterceptor`), stores it in the session attributes, and uses a `ChannelInterceptor` to reject non-`MASTER` `SUBSCRIBE` frames to `/topic/games/*/master` and `SEND` frames to `/app/master/**`.
- **Server-side filtering:** Player payloads are built server-side via `QuestionType.buildPlayerView`. Answers, `correct` flags, and unrevealed answer media never leave the server; the frontend is never relied on to hide sensitive data.

---

## 4. Data Model & Media Storage

Managed by Flyway (`src/main/resources/db/migration/V1`–`V5`) on H2 file mode (`spring.jpa.hibernate.ddl-auto=validate`):

```text
quiz(id, name, description, settings_json, created_at)
category(id, quiz_id, position, name, description NULL, type, default_points)
question(id, category_id, position, type NULL, text, explanation NULL, options_json, settings_json NULL, points)
media(id, question_id, position, kind[IMAGE|AUDIO|VIDEO], role[QUESTION|ANSWER], path)
game(id, quiz_id NULL, status, mode, created_at, state_json)
team(id, game_id, name, color NULL)
game_event(id, game_id, seq, type, payload_json, ts)
```

- **Hierarchy & inheritance:** `quiz → category → question → media`. `question.type` is nullable and inherits `category.type` when omitted, allowing mixed types within a quiz or category.
- **Answers in `options_json`:** There is no separate `answer` column. Options are stored as `[{"id":"a","text":"...","correct":true}]` for every type; the type plugin decides what is visible to players before reveal.
- **Quiz settings (`settings_json`):** `{pointScale, maxTries, unlockRule}`. When `pointScale` is non-empty, it enforces a fixed board shape and row point values; `maxTries` locks a question after N wrong attempts; `unlockRule` locks tiles at `fromPosition+` until `TOTAL_SCORE`, `TEAM_SCORE`, or `POSITIONS_CLEARED` is met.
- **Media storage & serving:** Uploads are validated against an allowlist and size limit (`quizmaster.media.max-size`, default `25MB`) and stored under generated UUID filenames in `data/media/`. Master requests fetch media via `/media/{id}` (`MediaController`, guarded by `AdminGuardFilter`); players fetch allowed media via `/api/games/{gameId}/media/{mediaId}` (question media once opened, answer media only after reveal).
- **Portable quiz archives:** `QuizImportExportService` exports and imports quizzes as `.zip` bundles containing `quiz.json` and a flat `media/` directory. See [Quiz Import/Export Structure](quiz.md).

---

## 5. Event-Sourced Game Engine

- **Append-only log:** Every game change appends a row to `game_event` with a unique per-game `seq`. `game.state_json` is a cached snapshot only.
- **Event types (`GameEventType`):** `GAME_CREATED`, `TEAM_CREATED`, `TEAM_COLOR_CHANGED`, `TEAM_REMOVED`, `TEAMS_REORDERED`, `TURN_CHANGED`, `BOARD_SHOWN`, `QUESTION_OPENED`, `QUESTION_ATTEMPTED`, `ANSWER_SUBMITTED`, `QUESTION_LOCKED`, `ANSWER_GRADED`, `REVEALED`, `SCORE_ADJUSTED`, `GAME_FINISHED`.
- **Quiz snapshot isolation:** `GAME_CREATED` embeds an immutable `QuizSnapshot` (categories, questions, options, media refs) so active games and replays are unaffected by later quiz edits or deletions (`game.quiz_id` uses `ON DELETE SET NULL`).
- **State folding:** `GameStateReducer` folds events into `GameState`. `BoardUnlockEvaluator` computes tile lock status from the quiz's `UnlockRule`.
- **Teams & colors:** `TeamColor` provides an 8-color theme-aware palette (`RED`, `BLUE`, `GREEN`, `ORANGE`, `PURPLE`, `TEAL`, `PINK`, `SLATE`), auto-assigned on creation and editable while the game is not `FINISHED`.

---

## 6. Game State Machine & Scoring

```text
LOBBY -> BOARD -> QUESTION_OPEN -> (LOCKED ->) REVEAL -> BOARD -> ... -> FINISHED
```

- Only the master triggers state transitions.
- From `QUESTION_OPEN` or `LOCKED`, the master may also return to `BOARD` without revealing (optionally recording a wrong attempt so another team can try until `maxTries` is reached, or undoing).
- **Turns:** Round-robin order tracked by `currentTeamId`, overridable by the master.
- **Scoring:** Master-controlled. `reveal()` auto-awards the question's points to `currentTeamId` when set (logged as `SCORE_ADJUSTED`), and the master can manually adjust scores at any time while running. Solo mode is represented as a team of one.

---

## 7. Question Type Plugin Architecture

The core engine (`game/`) never branches on a question type. Adding a new question type requires exactly three additions and no engine edits:

1. A Spring bean implementing `QuestionType` (`id`, `buildPlayerView`, `buildMasterView`, plus reserved `accept`/`grade` defaults for future player input), auto-registered by `QuestionKind` in `QuestionTypeRegistry`.
2. A frontend renderer registered via `registerQuestionRenderer` in `frontend/src/types/registry.ts` (wired in `frontend/src/types/registerAll.ts`) under the same id.
3. One constant in the `QuestionKind` enum.

Built-in types: `MULTIPLE_CHOICE`, `OPEN`.

---

## 8. Real-Time Updates & Frontend

- **REST + STOMP:** REST endpoints handle CRUD, admin commands, and initial snapshot fetches. After each committed change, `GameBroadcaster` pushes `GameSnapshot` payloads over WebSocket/STOMP (`/ws`) to:
  - `/topic/games/{id}/player` (filtered player view)
  - `/topic/games/{id}/master` (full master view, guarded)
- **Reconnect:** Players are anonymous viewers; reconnecting or reloading simply fetches the current snapshot.
- **Frontend building blocks:** `useGameState` manages snapshot hydration and STOMP subscriptions. Both `/master` and `/play` reuse `<GameBoard>` and `<QuestionViewHost>` (which resolves the active renderer from the registry). Includes EN/IT localization (`i18next`) and a theme toggle.

---

## 9. Scope & Related Docs

**Current scope (v1):** Master-controlled, view-only LAN play. Not yet built: turn timer, `/screen` display route, player input/auto-grading, `HELPER` role, and multiple masters.

- [API & Frontend Integration Guide](api.md)
- [Quiz Import/Export Structure](quiz.md)
