# Quizmaster

Local quiz game. The master PC runs the app, and players on the LAN watch on their phones (view-only in v1).

## Stack
- Backend: Spring Boot 4.2, Java 25, Maven, H2 file mode (Flyway migrations), WebSocket/STOMP. Package `com.fonda.quizmaster`.
- Frontend: React + Vite + TypeScript + Tailwind CSS, in `frontend/`. The build output is served by Spring.
- Data: `data/quizmaster.mv.db` and `data/media/` (both gitignored).

## Layout
```
src/main/java/com/fonda/quizmaster/
  quiz/      quiz + question CRUD, media
  game/      core engine: lifecycle, state machine, events, scoring
  types/     QuestionType plugins (one class per type)
  security/  RoleResolver
  web/       REST + WebSocket controllers, DTOs
frontend/src/
  master/  player/  types/ (renderer per question type)  shared/
docs/          architecture.md, api.md, quiz.md (private notes in docs/local/, gitignored)
```
Routes: `/master` (localhost only), `/play` (players: game list, then game view).

## Commands
- Backend: `.\mvnw.cmd spring-boot:run`, `.\mvnw.cmd test`
- Frontend: `cd frontend; npm run dev`, `npm run build`, `npm test`, `npm run lint`

## Invariants
- The core engine never branches on a question type. Types are plugins: one backend `QuestionType` bean, one frontend renderer, and one `QuestionKind` constant.
- Players never receive answer data. Player views are built server-side.
- Master endpoints and commands are guarded by `RoleResolver` (v1: loopback = MASTER).
- Every game change is appended to `game_event`. `game.state_json` is a cache only.
- Players are anonymous and view-only. The master controls flow and scoring.

## Scope
v1 only. NOT built yet: the timer, `/screen`, player input, the helper role, multiple masters. Don't add them unless asked.

## Rules
Details are in `.agents/rules/`: architecture, security-roles, data-and-events, backend-style, frontend-style, workflow.
