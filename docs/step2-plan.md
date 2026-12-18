# Step 2 – Core engine: game lifecycle, WebSocket, state snapshots

Scope: `V2` migration (`game`, `team`, `game_event`), `QuestionType` plugin contract + registry, event-sourced game engine & state machine, `RoleResolver` WebSocket guard, STOMP broadcast, REST endpoints (master + player), player media gating, and backend `MultipleChoiceType` so Step 2 can be run end-to-end on a real quiz. No frontend UI (that is Steps 3–5). No new dependencies.

## Starting point (Step 1)
Quiz/question/media CRUD and `MediaStorage` are done. `RoleResolver` and `AdminGuardFilter` guard `/api/admin/**` and `/media/**`. `spring.jpa.open-in-view=false`. Jackson 3 (`tools.jackson.databind.json.JsonMapper`) is used for JSON converters.

## Key decisions
- **Immutable quiz snapshot:** `GAME_CREATED` embeds a `QuizSnapshot` (quiz metadata + ordered `QuestionSnapshot` list with options, explanation, points, and media refs). Active games and event replay are isolated from later quiz edits or deletes (`game.quiz_id` uses `ON DELETE SET NULL`).
- **Reveal-aware player view:** `QuestionType.buildPlayerView(QuestionSnapshot, PlayerViewContext)` receives `revealed` and `gameId`, so the plugin controls pre-reveal vs reveal output and builds game-scoped player media URLs without the engine branching on type.
- **Optional `LOCKED` in v1:** State machine supports `LOBBY -> QUESTION_OPEN -> LOCKED -> REVEAL -> (next) -> FINISHED`, and also allows `QUESTION_OPEN -> REVEAL` directly so hosting view-only v1 games has no extra click.
- **Teams:** Master manages teams (`TEAM_CREATED`, `TEAM_REMOVED` in `LOBBY`; late `TEAM_CREATED` allowed in `RUNNING`). The `team` table acts as the ID generator / relational projection synced with those events.
- **Score attribution:** `SCORE_ADJUSTED` includes an optional `questionId` (defaults to the current question when running, nullable for manual adjustments).
- **After-commit broadcast:** STOMP snapshots are published only after the DB transaction commits, and carry `seq` so clients ignore stale updates.
- **Backend `MultipleChoiceType`:** Included in Step 2 so the engine can be run end-to-end on a real quiz immediately; Step 3 adds the `MULTIPLE_CHOICE` frontend renderer.

## A. Schema and entities (`V2__game_engine.sql`, `game/`)
- `src/main/resources/db/migration/V2__game_engine.sql`:
  - `game(id, quiz_id REFERENCES quiz(id) ON DELETE SET NULL, status, mode, created_at, state_json)`
  - `team(id, game_id NOT NULL REFERENCES game(id) ON DELETE CASCADE, name)` with `UNIQUE(game_id, name)`
  - `game_event(id, game_id NOT NULL REFERENCES game(id) ON DELETE CASCADE, seq NOT NULL, type NOT NULL, payload_json NOT NULL, ts NOT NULL)` with `UNIQUE(game_id, seq)`
- Enums: `GameStatus` (`LOBBY`, `RUNNING`, `FINISHED`), `GameMode` (`TEAMS`, `SOLO`), `GamePhase` (`LOBBY`, `QUESTION_OPEN`, `LOCKED`, `REVEAL`, `FINISHED`), `GameEventType` (`GAME_CREATED`, `TEAM_CREATED`, `TEAM_REMOVED`, `QUESTION_OPENED`, `ANSWER_SUBMITTED`, `QUESTION_LOCKED`, `ANSWER_GRADED`, `REVEALED`, `SCORE_ADJUSTED`, `GAME_FINISHED`).
- Typed records:
  - `QuizSnapshot`, `QuestionSnapshot`, `MediaRef`
  - `TeamState(id, name, score)`
  - `GameState(gameId, quiz, mode, phase, currentQuestionIndex, teams, lastSeq)`
  - Sealed `GameEventPayload` hierarchy with a record per event type, serialized via Jackson 3 (`JsonMapper`).
- Entities: `Game`, `Team`, `GameEvent` + repositories (`GameRepository`, `TeamRepository`, `GameEventRepository`).

## B. Plugin contract (`types/`)
- `PlayerViewContext(boolean revealed, Long gameId)` (with helper `mediaUrl(Long mediaId)` -> `/api/games/{gameId}/media/{mediaId}`).
- `QuestionView` (record or interface carrying `id`, `type`, `text`, `points`, `media`, type-specific `data`, and revealed-only `explanation`).
- `QuestionType` interface:
  - `QuestionKind id()`
  - `QuestionView buildPlayerView(QuestionSnapshot question, PlayerViewContext ctx)`
  - `QuestionView buildMasterView(QuestionSnapshot question)`
  - `Submission accept(AnswerInput answer, AnswerContext ctx)` (unused in v1)
  - `GradeResult grade(QuestionSnapshot question, Submission submission)` (unused in v1)
- `QuestionTypeRegistry`: `@Component` taking `List<QuestionType>`, lookup by `QuestionKind`.
- `MultipleChoiceType` (`@Component`):
  - Pre-reveal player view: `QUESTION`-role media only, options `{id, text}` without `correct`, no `explanation`.
  - Revealed player view: `QUESTION` + `ANSWER`-role media, options with `correct`, plus `explanation`.
  - Master view: all media (using `/media/{id}`), all options with `correct`, plus `explanation`.

## C. Event-sourced engine (`game/`)
- Pure `GameStateReducer.apply(GameState, GameEvent)` (and `replay(GameState base, List<GameEvent> tail)`):
  - Deterministic, no Spring/JPA dependencies.
  - Handles all event types; invalid transitions throw `BadRequestException`.
- `GameService` (`@Service`, `@Transactional`):
  - Loads `Game`, resumes state from `state_json` + any events with `seq > state.lastSeq` (or full replay if `state_json` is null).
  - Commands:
    - `createGame(quizId, mode)` -> snapshots quiz (fails 400 if quiz has 0 questions), creates `Game`, appends `GAME_CREATED`.
    - `addTeam(gameId, name)` -> allowed in `LOBBY` and `RUNNING`; creates `Team`, appends `TEAM_CREATED`.
    - `removeTeam(gameId, teamId)` -> allowed in `LOBBY` only; deletes `Team`, appends `TEAM_REMOVED`.
    - `start(gameId)` -> `LOBBY -> QUESTION_OPEN` (index 0), appends `QUESTION_OPENED`.
    - `lock(gameId)` -> `QUESTION_OPEN -> LOCKED`, appends `QUESTION_LOCKED`.
    - `reveal(gameId)` -> `QUESTION_OPEN` or `LOCKED -> REVEAL`, appends `REVEALED`.
    - `next(gameId)` -> `REVEAL -> QUESTION_OPEN` (index + 1, `QUESTION_OPENED`) or `REVEAL -> FINISHED` (`GAME_FINISHED`) on last question.
    - `adjustScore(gameId, teamId, delta, reason, questionId)` -> allowed when `RUNNING`; appends `SCORE_ADJUSTED`.
    - `finish(gameId)` -> allowed when `LOBBY` or `RUNNING`; appends `GAME_FINISHED`.
  - Queries:
    - `listActiveGames()` -> summary of `LOBBY` and `RUNNING` games.
    - `getPlayerSnapshot(gameId)` -> `PlayerGameSnapshot` (built via `QuestionType.buildPlayerView`).
    - `getMasterSnapshot(gameId)` -> `MasterGameSnapshot` (built via `QuestionType.buildMasterView`).
    - `isMediaVisibleToPlayers(gameId, mediaId)` -> checks `mediaId` belongs to the game's current question, and if `role == ANSWER`, requires `phase == REVEAL`.
  - Schedules STOMP broadcast via `TransactionSynchronization` (`afterCommit`).

## D. Security, WebSocket/STOMP, REST & Player Media (`security/`, `web/`)
- `RoleResolver`: add `resolve(InetSocketAddress)` / `resolveAddress(String)` used by both `resolve(HttpServletRequest)` and WebSocket handshake.
- `WebSocketConfig` (`@EnableWebSocketMessageBroker`):
  - STOMP endpoint `/ws` with `HandshakeInterceptor` that resolves `Role` via `RoleResolver` from `ServerHttpRequest.getRemoteAddress()` and stores it in session attributes.
  - Simple broker `/topic`, application prefix `/app`.
  - Inbound `ChannelInterceptor`: rejects `SUBSCRIBE` to `/topic/games/*/master` and `SEND` to `/app/master/**` when session `Role != MASTER`.
- `GameBroadcaster`: sends `PlayerGameSnapshot` to `/topic/games/{id}/player` and `MasterGameSnapshot` to `/topic/games/{id}/master`.
- `GameStompController`: `@MessageMapping` under `/app/master/games/{id}/{start,lock,reveal,next,finish,score}` delegating to `GameService`.
- REST controllers (`web/`):
  - `GameAdminController` (`/api/admin/games`, guarded by `AdminGuardFilter`):
    - `POST /api/admin/games` -> 201 `MasterGameSnapshot`
    - `GET /api/admin/games/{id}` -> 200 `MasterGameSnapshot`
    - `POST /api/admin/games/{id}/teams` -> 201 `MasterGameSnapshot`
    - `DELETE /api/admin/games/{id}/teams/{teamId}` -> 200 `MasterGameSnapshot`
    - `POST /api/admin/games/{id}/{start,lock,reveal,next,finish}` -> 200 `MasterGameSnapshot`
    - `POST /api/admin/games/{id}/score` -> 200 `MasterGameSnapshot`
  - `GamePublicController` (`/api/games`, public view-only):
    - `GET /api/games` -> 200 list of `GameSummary` (active games)
    - `GET /api/games/{id}` -> 200 `PlayerGameSnapshot`
    - `GET /api/games/{id}/media/{mediaId}` -> serves media only if `isMediaVisibleToPlayers(id, mediaId)` is true (403 otherwise). `/media/{id}` stays master-only.

## E. Tests and manual verification
- Unit tests:
  - `GameStateReducerTest`: full lifecycle (`LOBBY -> QUESTION_OPEN -> LOCKED -> REVEAL -> next -> FINISHED`), direct `QUESTION_OPEN -> REVEAL`, invalid transitions, team add/remove, score adjustments, and full event-log replay matching cached snapshot.
  - `MultipleChoiceTypeTest`: pre-reveal hides `correct`, `explanation`, and `ANSWER` media; reveal exposes them; master view exposes everything.
  - `RoleResolverTest`: add coverage for `InetSocketAddress` / remote address helper.
- Integration tests (`@SpringBootTest`):
  - `GameServiceTest`: migration `V2`, persistence, crash-resume (clear `state_json` and replay from `game_event`), quiz edit isolation after `GAME_CREATED`.
  - `GameControllerTest` (MockMvc): admin CRUD/lifecycle + 403 for non-loopback; public `GET /api/games` & `GET /api/games/{id}` (no answer leak); player media gating (`QUESTION` media allowed when open, `ANSWER` media 403 before reveal and 200 on reveal).
  - `GameWebSocketTest`: STOMP connect, master vs player role enforcement on `/topic/games/{id}/master` and `/app/master/**`, live snapshot broadcast on state change.
- Manual run (`.\mvnw.cmd spring-boot:run`):
  1. Create a `MULTIPLE_CHOICE` quiz with 2 questions and media (`QUESTION` + `ANSWER` roles).
  2. Create a game, add 2 teams, verify `GET /api/games` and `GET /api/games/{id}` show lobby state.
  3. `start` -> check player view hides `correct`/`explanation`/`ANSWER` media; verify player media endpoint allows `QUESTION` media and returns 403 for `ANSWER` media.
  4. `reveal` -> check player view now shows `correct`, `explanation`, and `ANSWER` media (200).
  5. `adjustScore`, `next`, `reveal`, `next` -> game reaches `FINISHED`.

## Order of work
A (migration, entities, records) -> B (`QuestionType`, registry, `MultipleChoiceType`, tests) -> C (reducer, `GameService`, tests) -> D (security, WebSocket, REST, media gating, tests) -> E (manual run + full `.\mvnw.cmd test`).
