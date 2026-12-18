# Step 3 – Shared game types, game APIs, WebSocket/STOMP & `useGameState`

Scope: frontend shared game DTO types (`shared/types.ts`), public and admin game REST functions (`shared/api.ts`), STOMP WebSocket client (`shared/ws.ts` using `@stomp/stompjs`), and `useGameState` hook (`shared/hooks/useGameState.ts`) with unit tests. No UI screens or question renderers (Step 4 builds the master game control UI + `MULTIPLE_CHOICE` and `OPEN` renderers; Step 5 builds the player UI). No backend changes.

## Starting point (Step 2)
Backend game engine, REST endpoints (`/api/games`, `/api/admin/games`), STOMP WebSocket (`/ws`, `/topic/games/{id}/player`, `/topic/games/{id}/master`, `/app/master/games/{id}/*`), player media gating, and `MultipleChoiceType` / `OpenType` are done. Frontend has Vite + React + TypeScript + Tailwind v4 + TanStack Query/Router, Vitest, Oxlint, and `shared/api.ts` / `shared/types.ts` for quiz/question/media CRUD.

## Key decisions
- **Dependency (approved):** Add `@stomp/stompjs` to `frontend/package.json` for STOMP 1.2 framing, heartbeats, and automatic reconnect over native `WebSocket` (`/ws`).
- **Role-scoped subscription:** `shared/ws.ts` and `useGameState(gameId, role)` accept `role: 'player' | 'master'` so both Step 4 (master) and Step 5 (player) share the exact same live-state plumbing without `player/` ever importing from `master/`.
- **Monotonic `seq` merging:** Incoming WebSocket `GameSnapshot` frames update the TanStack Query cache only when `incoming.seq > current.seq` (ignoring stale or duplicate frames). Reconnect triggers a snapshot refetch to recover any missed updates.
- **No UI yet:** Keep Step 3 strictly non-UI data/transport + unit tests + a live verification check against the running backend.

## A. Dependency & shared game types (`frontend/package.json`, `frontend/src/shared/types.ts`)
- Install `@stomp/stompjs` via `npm install @stomp/stompjs` in `frontend/`.
- Add game DTOs to `shared/types.ts` mirroring Step 2 backend records:
  - `GameMode = 'TEAMS' | 'SOLO'`
  - `GameStatus = 'LOBBY' | 'RUNNING' | 'FINISHED'`
  - `GamePhase = 'LOBBY' | 'QUESTION_OPEN' | 'LOCKED' | 'REVEAL' | 'FINISHED'`
  - `GameRole = 'player' | 'master'`
  - `TeamState`: `{ id: number; name: string; score: number }`
  - `GameSummary`: `{ id: number; quizName: string; status: GameStatus; mode: GameMode; teamCount: number; createdAt: string }`
  - `QuestionMediaItem`: `{ id: number; kind: MediaKind; role: MediaRole; url: string }`
  - `QuestionView<TData = unknown>`: `{ id: number; type: QuestionKind; text: string; points: number; media: QuestionMediaItem[]; explanation: string | null; data: TData }`
  - `GameSnapshot`: `{ id: number; quizName: string; mode: GameMode; phase: GamePhase; questionIndex: number | null; questionCount: number; teams: TeamState[]; currentQuestion: QuestionView | null; seq: number }`
  - Request DTOs:
    - `CreateGameRequest`: `{ quizId: number; mode: GameMode }`
    - `TeamRequest`: `{ name: string }`
    - `ScoreAdjustmentRequest`: `{ teamId: number; delta: number; reason?: string | null; questionId?: number | null }`

## B. Game REST API functions (`frontend/src/shared/api.ts`)
- Public endpoints (`/api/games`):
  - `listActiveGames(): Promise<GameSummary[]>` (`GET /api/games`)
  - `getPlayerGame(gameId: number): Promise<GameSnapshot>` (`GET /api/games/${gameId}`)
- Master/admin endpoints (`/api/admin/games`):
  - `createGame(body: CreateGameRequest): Promise<GameSnapshot>` (`POST /api/admin/games`)
  - `getMasterGame(gameId: number): Promise<GameSnapshot>` (`GET /api/admin/games/${gameId}`)
  - `addTeam(gameId: number, body: TeamRequest): Promise<GameSnapshot>` (`POST /api/admin/games/${gameId}/teams`)
  - `removeTeam(gameId: number, teamId: number): Promise<GameSnapshot>` (`DELETE /api/admin/games/${gameId}/teams/${teamId}`)
  - `startGame(gameId: number): Promise<GameSnapshot>` (`POST /api/admin/games/${gameId}/start`)
  - `lockGame(gameId: number): Promise<GameSnapshot>` (`POST /api/admin/games/${gameId}/lock`)
  - `revealGame(gameId: number): Promise<GameSnapshot>` (`POST /api/admin/games/${gameId}/reveal`)
  - `nextQuestion(gameId: number): Promise<GameSnapshot>` (`POST /api/admin/games/${gameId}/next`)
  - `adjustScore(gameId: number, body: ScoreAdjustmentRequest): Promise<GameSnapshot>` (`POST /api/admin/games/${gameId}/score`)
  - `finishGame(gameId: number): Promise<GameSnapshot>` (`POST /api/admin/games/${gameId}/finish`)

## C. WebSocket/STOMP client (`frontend/src/shared/ws.ts`)
- Export `ConnectionStatus = 'connecting' | 'connected' | 'reconnecting' | 'disconnected'`.
- Export `buildWsUrl(location?: Pick<Location, 'protocol' | 'host'>): string` -> `ws://` or `wss://` + host + `/ws` (works through Vite dev proxy and same-origin production).
- Export `subscribeGameSnapshots(options)` using `@stomp/stompjs` `Client`:
  - `brokerURL: buildWsUrl()`
  - Subscribes to `/topic/games/${gameId}/${role}` on connect.
  - Parses incoming JSON body as `GameSnapshot` and invokes `onSnapshot`.
  - Tracks `ConnectionStatus` (`connecting` -> `connected`, on close/reconnect -> `reconnecting` -> `connected` with an `onReconnect` callback so `useGameState` can refetch).
  - Returns an unsubscribe/cleanup function that deactivates the STOMP client cleanly.

## D. `useGameState` hook (`frontend/src/shared/hooks/useGameState.ts`)
- Query key helper `gameQueryKey(gameId: number, role: GameRole)` (`['game', role, gameId]`).
- Pure helper `mergeGameSnapshot(current: GameSnapshot | undefined, incoming: GameSnapshot): GameSnapshot`:
  - Returns `incoming` if `current` is undefined or `incoming.seq > current.seq`; otherwise returns `current`.
- `useGameState(gameId: number, role: GameRole)`:
  - Uses TanStack Query `useQuery` (`getPlayerGame` for `'player'`, `getMasterGame` for `'master'`).
  - Subscribes via `subscribeGameSnapshots` in `useEffect`.
  - On each WebSocket snapshot, updates the query cache with `queryClient.setQueryData(key, (prev) => mergeGameSnapshot(prev, snapshot))`.
  - On reconnect, calls `queryClient.invalidateQueries({ queryKey: key })`.
  - Returns `{ snapshot: query.data, isLoading: query.isLoading, error: query.error, connectionStatus }`.

## E. Tests and verification
- Unit tests (`npm test` in `frontend/`):
  - `shared/api.test.ts`: extend with coverage for public + admin game REST calls (paths, HTTP methods, JSON bodies, 403/400 error mapping).
  - `shared/ws.test.ts`: test `buildWsUrl` (`http:` -> `ws:`, `https:` -> `wss:`) and topic path / subscription lifecycle with a mocked STOMP client.
  - `shared/hooks/useGameState.test.ts`: test `mergeGameSnapshot` (initial set, higher `seq` replaces, lower/equal `seq` ignored) and query key separation between `'player'` and `'master'`.
- Static & build checks:
  - `npm run lint`, `npm test`, `npm run build` in `frontend/`.
  - `.\mvnw.cmd test` on backend.
- Live smoke check:
  - Run backend (`.\mvnw.cmd spring-boot:run`) and verify STOMP subscription to `/ws` + `/topic/games/{id}/player` receives live `GameSnapshot` JSON matching the TypeScript types when a game transitions via `/api/admin/games`.

## Order of work
A (install `@stomp/stompjs`, `shared/types.ts`) -> B (`shared/api.ts`, tests) -> C (`shared/ws.ts`, tests) -> D (`shared/hooks/useGameState.ts`, tests) -> E (`npm run lint`, `npm test`, `npm run build`, `.\mvnw.cmd test`, live smoke check).
