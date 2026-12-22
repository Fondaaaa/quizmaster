# Quizmaster API Reference

REST and WebSocket/STOMP reference for the Spring Boot backend and `frontend/` client.

See also: [Architecture](architecture.md) · [Quiz Import/Export Structure](quiz.md).

---

## 1. Base URL, Proxy & Access Control

- **Binding:** Backend binds to `0.0.0.0:8080` (`http://localhost:8080` on the host PC, `http://<master-LAN-ip>:8080` for LAN devices).
- **Roles (`RoleResolver`):** Resolved strictly from the TCP socket's remote address (never `X-Forwarded-For`).
  - Loopback (`127.0.0.1` / `::1`) → `MASTER`.
  - Everything else → `PLAYER`.
- **Guarded HTTP paths (`AdminGuardFilter`, returns `403 Forbidden` for non-loopback):**
  - `/master`
  - `/api/admin/**`
  - `/media/**`
- **Guarded WebSocket endpoint (`WebSocketConfig`):**
  - Handshake at `/ws` captures the resolved role (`HandshakeInterceptor`).
  - `ChannelInterceptor` rejects non-`MASTER` `SUBSCRIBE` frames to `/topic/games/*/master` and `SEND` frames to `/app/master/**`.
- **Vite dev proxy (`frontend/vite.config.ts`):**
  ```ts
  server: {
    host: true,
    proxy: {
      '/api': 'http://127.0.0.1:8080',
      '/media': 'http://127.0.0.1:8080',
      '/ws': { target: 'ws://127.0.0.1:8080', ws: true },
    },
  }
  ```

---

## 2. Error Format & Status Codes

Handled errors (`ApiExceptionHandler`) return JSON:

```json
{
  "error": "validation_failed",
  "details": ["name: must not be blank"]
}
```

| Status | `error` value | When |
|---|---|---|
| `400` | `validation_failed` | Bean validation failure on JSON request body |
| `400` | `bad_request` | Business rule violation, invalid reorder/IDs, unsupported file/MIME type, single media file over `25MB`, missing multipart/query param, or invalid type conversion |
| `400` | `invalid_request` | Malformed JSON or unknown enum value |
| `403` | `forbidden` *(or default `403`)* | `ForbiddenException`, non-loopback client calling a guarded route (`AdminGuardFilter`), or player requesting hidden/unrevealed game media |
| `404` | `not_found` | Quiz, category, question, media, game, or team does not exist |
| `413` | `payload_too_large` | Multipart request exceeds `spring.servlet.multipart.max-file-size` (`100MB` default, used by quiz import) |

---

## 3. Shared TypeScript Types (`frontend/src/shared/types.ts`)

### Quiz & Editor Types

```ts
export type QuestionKind = 'MULTIPLE_CHOICE' | 'OPEN'
export type MediaKind = 'IMAGE' | 'AUDIO' | 'VIDEO'
export type MediaRole = 'QUESTION' | 'ANSWER'

export type UnlockConditionKind =
  | 'TOTAL_SCORE'
  | 'TEAM_SCORE'
  | 'POSITIONS_CLEARED'

export interface UnlockRule {
  fromPosition: number
  kind: UnlockConditionKind
  threshold: number
}

export interface QuizSettings {
  pointScale: number[]
  maxTries?: number | null
  unlockRule?: UnlockRule | null
}

export interface McOption {
  id: string
  text: string
  correct: boolean
}

export interface MediaResponse {
  id: number
  position: number
  kind: MediaKind
  role: MediaRole
  url: string
}

export interface QuestionResponse {
  id: number
  position: number
  type: QuestionKind | null // null = inherit category.type
  text: string
  explanation: string | null
  options: McOption[]
  points: number
  media: MediaResponse[]
}

export interface CategoryDetail {
  id: number
  position: number
  name: string
  description: string | null
  type: QuestionKind
  defaultPoints: number
  questions: QuestionResponse[]
}

export interface CategoryRequest {
  name: string
  description?: string | null
  type: QuestionKind
  defaultPoints?: number | null
}

export interface CategoryOrderRequest {
  categoryIds: number[]
}

export interface QuizSummary {
  id: number
  name: string
  description: string | null
  settings: QuizSettings
  createdAt: string
  categoryCount: number
  questionCount: number
}

export interface QuizDetail {
  id: number
  name: string
  description: string | null
  settings: QuizSettings
  createdAt: string
  categories: CategoryDetail[]
}

export interface QuizRequest {
  name: string
  description?: string | null
  settings?: QuizSettings | null
}

export interface QuestionRequest {
  text: string
  type?: QuestionKind | null
  explanation?: string | null
  options?: McOption[] | null
  points?: number | null
}

export interface OrderRequest {
  questionIds: number[]
}

export interface ApiError {
  error: string
  details: string[]
}
```

### Game & Board Types

```ts
export type GameMode = 'TEAMS' | 'SOLO'
export type GameStatus = 'LOBBY' | 'RUNNING' | 'FINISHED'
export type GamePhase =
  | 'LOBBY'
  | 'BOARD'
  | 'QUESTION_OPEN'
  | 'LOCKED'
  | 'REVEAL'
  | 'FINISHED'
export type GameRole = 'player' | 'master'
export type TeamColor =
  | 'RED'
  | 'BLUE'
  | 'GREEN'
  | 'ORANGE'
  | 'PURPLE'
  | 'TEAL'
  | 'PINK'
  | 'SLATE'

export interface TeamState {
  id: number
  name: string
  score: number
  color?: TeamColor | null
}

export interface QuestionAttemptView {
  teamId: number
  correct: boolean
}

export interface GameSummary {
  id: number
  quizName: string
  status: GameStatus
  mode: GameMode
  teamCount: number
  createdAt: string
}

export interface QuestionMediaItem {
  id: number
  kind: MediaKind
  role: MediaRole
  url: string
}

export interface QuestionView<TData = unknown> {
  id: number
  type: QuestionKind
  text: string
  points: number
  media: QuestionMediaItem[]
  explanation: string | null
  data: TData
}

export interface UnlockConditionView {
  kind: UnlockConditionKind
  threshold: number
}

export interface BoardTileView {
  questionId: number
  position: number
  points: number
  opened: boolean
  played: boolean
  revealed: boolean
  tries: number
  maxTries: number | null
  locked: boolean
  unlockCondition: UnlockConditionView | null
  solvedByTeamId?: number | null
  attempts?: QuestionAttemptView[]
}

export interface BoardCategoryView {
  id: number
  name: string
  description: string | null
  tiles: BoardTileView[]
}

export interface PlayerQuestionDetail {
  questionId: number
  categoryName: string
  question: QuestionView
  tries: number
  maxTries: number | null
  revealed: boolean
  exhausted: boolean
  attempts?: QuestionAttemptView[]
}

export interface GameSnapshot {
  id: number
  quizName: string
  mode: GameMode
  phase: GamePhase
  currentQuestionId: number | null
  playedCount: number
  questionCount: number
  currentCategoryName: string | null
  pointScale: number[]
  board: BoardCategoryView[]
  teams: TeamState[]
  currentTeamId: number | null
  currentQuestion: QuestionView | null
  seq: number
}
```

### Game Command Request Types

```ts
export interface CreateGameRequest {
  quizId: number
  mode: GameMode
}

export interface TeamRequest {
  name: string
  color?: TeamColor | null
}

export interface UpdateTeamColorRequest {
  color: TeamColor
}

export interface TeamOrderRequest {
  teamIds: number[]
}

export interface SetTurnRequest {
  teamId: number
}

export interface SelectQuestionRequest {
  questionId: number
}

export interface ReturnToBoardRequest {
  recordTry: boolean
}

export interface ScoreAdjustmentRequest {
  teamId: number
  delta: number
  reason?: string | null
  questionId?: number | null
}
```

### `QuestionView.data` by Question Type

| `QuestionKind` | Unrevealed player view | Revealed player view / master view |
|---|---|---|
| `MULTIPLE_CHOICE` | `{ options: { id: string; text: string }[] }` (`explanation: null`, `QUESTION` media only) | `{ options: McOption[] }` (includes `correct`, `explanation`, and all media) |
| `OPEN` | `null` (`explanation: null`, `QUESTION` media only) | `{ answers: string[] }` (texts of options with `correct: true`, plus `explanation` and all media) |

---

## 4. Admin Quiz, Category & Question Endpoints (`/api/admin`)

Handled by `QuizAdminController` (localhost only).

### Quizzes

| Method | Path | Body | Response |
|---|---|---|---|
| `GET` | `/api/admin/quizzes` | — | `200 OK` `QuizSummary[]` |
| `POST` | `/api/admin/quizzes` | `QuizRequest` | `201 Created` `QuizDetail` |
| `GET` | `/api/admin/quizzes/{id}` | — | `200 OK` `QuizDetail` |
| `PUT` | `/api/admin/quizzes/{id}` | `QuizRequest` | `200 OK` `QuizDetail` |
| `DELETE` | `/api/admin/quizzes/{id}` | — | `204 No Content` |
| `GET` | `/api/admin/quizzes/{id}/export` | — | `200 OK` `application/zip` (see [quiz.md](quiz.md)) |
| `POST` | `/api/admin/quizzes/import` | `multipart/form-data` (`file`) | `201 Created` `QuizDetail` (see [quiz.md](quiz.md)) |

### Categories

| Method | Path | Body | Response |
|---|---|---|---|
| `POST` | `/api/admin/quizzes/{quizId}/categories` | `CategoryRequest` | `201 Created` `CategoryDetail` |
| `PUT` | `/api/admin/categories/{id}` | `CategoryRequest` | `200 OK` `CategoryDetail` |
| `DELETE` | `/api/admin/categories/{id}` | — | `204 No Content` |
| `PUT` | `/api/admin/quizzes/{quizId}/categories/order` | `CategoryOrderRequest` | `200 OK` `QuizDetail` |

### Questions

| Method | Path | Body | Response |
|---|---|---|---|
| `POST` | `/api/admin/categories/{categoryId}/questions` | `QuestionRequest` | `201 Created` `QuestionResponse` |
| `PUT` | `/api/admin/questions/{id}` | `QuestionRequest` | `200 OK` `QuestionResponse` |
| `DELETE` | `/api/admin/questions/{id}` | — | `204 No Content` |
| `PUT` | `/api/admin/categories/{categoryId}/order` | `OrderRequest` | `200 OK` `CategoryDetail` |

**Notes:**
- `question.type: null` inherits `category.type`.
- When `quiz.settings.pointScale` is non-empty, question points are assigned from `pointScale[position]`; otherwise `points` falls back to `category.defaultPoints`.
- Option `id` values must be non-blank and unique within a question.
- Reorder requests must contain every ID in the target quiz/category with no duplicates, missing IDs, or extras.

---

## 5. Media Endpoints

Handled by `MediaAdminController`, `MediaController`, and `GamePublicController`.

### `POST /api/admin/questions/{id}/media` *(master only)*
Upload a media file and attach it to a question (`multipart/form-data`).
- **Form fields:** `file` *(required)*, `role` *(optional, default `QUESTION`)*: `QUESTION` | `ANSWER`.
- **Max size:** `25MB` (`quizmaster.media.max-size`).
- **Allowlist:**
  - `IMAGE`: `.png` (`image/png`), `.jpg`/`.jpeg` (`image/jpeg`), `.webp` (`image/webp`), `.gif` (`image/gif`)
  - `AUDIO`: `.mp3` (`audio/mpeg`), `.ogg` (`audio/ogg`), `.wav` (`audio/wav`, `audio/x-wav`, `audio/wave`), `.m4a` (`audio/mp4`, `audio/x-m4a`)
  - `VIDEO`: `.mp4` (`video/mp4`), `.webm` (`video/webm`)
- **Response `201 Created`:** `MediaResponse` (with master URL `/media/{id}`).

### `DELETE /api/admin/media/{id}` *(master only)*
Delete a media row and its file from disk, re-packing remaining positions on the question.
- **Response `204 No Content`**

### `GET /media/{id}` *(master only)*
Serve raw media bytes with `X-Content-Type-Options: nosniff` (supports HTTP Range requests).

### `GET /api/games/{id}/media/{mediaId}` *(public, visibility-gated)*
Player-safe media endpoint. Returns raw bytes with `X-Content-Type-Options: nosniff`, or `403 Forbidden` unless the media's question has been opened/played and, for `ANSWER`-role media, revealed.

---

## 6. Public Game Endpoints (`/api/games`)

Handled by `GamePublicController`.

| Method | Path | Response | Notes |
|---|---|---|---|
| `GET` | `/api/games` | `200 OK` `GameSummary[]` | Lists active games |
| `GET` | `/api/games/{id}` | `200 OK` `GameSnapshot` | Player-safe snapshot |
| `GET` | `/api/games/{id}/questions/{questionId}` | `200 OK` `PlayerQuestionDetail` | Opened questions; answers and `ANSWER` media hidden until revealed |
| `GET` | `/api/games/{id}/media/{mediaId}` | `200 OK` binary / `403 Forbidden` | Visibility-gated media |

---

## 7. Admin Game Endpoints (`/api/admin/games`)

Handled by `GameAdminController` (localhost only). Every mutating endpoint returns the updated master `GameSnapshot` and broadcasts updated snapshots over STOMP.

| Method | Path | Body | Response | Notes |
|---|---|---|---|---|
| `POST` | `/api/admin/games` | `CreateGameRequest` | `201 Created` `GameSnapshot` | Creates a game with an immutable quiz snapshot |
| `GET` | `/api/admin/games/{id}` | — | `200 OK` `GameSnapshot` | Master snapshot |
| `GET` | `/api/admin/games/{id}/questions` | — | `200 OK` `QuestionView[]` | Master views of all questions in the game |
| `POST` | `/api/admin/games/{id}/teams` | `TeamRequest` | `201 Created` `GameSnapshot` | `color` optional (auto-assigned if omitted) |
| `PUT` | `/api/admin/games/{id}/teams/{teamId}/color` | `UpdateTeamColorRequest` | `200 OK` `GameSnapshot` | Editable while game is not `FINISHED` |
| `DELETE` | `/api/admin/games/{id}/teams/{teamId}` | — | `200 OK` `GameSnapshot` | Remove a team |
| `PUT` | `/api/admin/games/{id}/teams/order` | `TeamOrderRequest` | `200 OK` `GameSnapshot` | Reorder teams (in `LOBBY`) |
| `POST` | `/api/admin/games/{id}/turn` | `SetTurnRequest` | `200 OK` `GameSnapshot` | Override `currentTeamId` |
| `POST` | `/api/admin/games/{id}/start` | — | `200 OK` `GameSnapshot` | `LOBBY -> BOARD` |
| `POST` | `/api/admin/games/{id}/select` | `SelectQuestionRequest` | `200 OK` `GameSnapshot` | `BOARD -> QUESTION_OPEN` |
| `POST` | `/api/admin/games/{id}/lock` | — | `200 OK` `GameSnapshot` | `QUESTION_OPEN -> LOCKED` |
| `POST` | `/api/admin/games/{id}/reveal` | — | `200 OK` `GameSnapshot` | `QUESTION_OPEN` / `LOCKED -> REVEAL` |
| `POST` | `/api/admin/games/{id}/board` | `ReturnToBoardRequest` *(optional)* | `200 OK` `GameSnapshot` | Return to `BOARD` (`recordTry` defaults to `false`) |
| `POST` | `/api/admin/games/{id}/score` | `ScoreAdjustmentRequest` | `200 OK` `GameSnapshot` | Manual score delta (`reason`, `questionId` optional) |
| `POST` | `/api/admin/games/{id}/finish` | — | `200 OK` `GameSnapshot` | Transition to `FINISHED` |

---

## 8. WebSocket / STOMP (`/ws`)

Configured by `WebSocketConfig`, handled by `GameStompController`, and published by `GameBroadcaster`.

- **Endpoint:** `ws://<host>:8080/ws` (native WebSocket STOMP).

### Broadcast Topics (server → client)

Published after every committed game change with a `GameSnapshot` JSON payload:

- `/topic/games/{id}/player` — public, player-safe snapshot.
- `/topic/games/{id}/master` — master snapshot (non-loopback `SUBSCRIBE` rejected).

### Master Command Destinations (client → server)

Non-loopback `SEND` frames are rejected by `ChannelInterceptor`. Team management (`teams`, `color`, `order`) is REST-only and broadcasts updated snapshots over STOMP.

| Destination | Payload |
|---|---|
| `/app/master/games/{id}/start` | *(none)* |
| `/app/master/games/{id}/select` | `SelectQuestionRequest` |
| `/app/master/games/{id}/lock` | *(none)* |
| `/app/master/games/{id}/reveal` | *(none)* |
| `/app/master/games/{id}/board` | `ReturnToBoardRequest` *(optional)* |
| `/app/master/games/{id}/turn` | `SetTurnRequest` |
| `/app/master/games/{id}/score` | `ScoreAdjustmentRequest` |
| `/app/master/games/{id}/finish` | *(none)* |

---

## 9. Game Flow Summary

```text
LOBBY -> BOARD -> QUESTION_OPEN -> (LOCKED ->) REVEAL -> BOARD -> ... -> FINISHED
```

- Only the master triggers transitions.
- From `QUESTION_OPEN` or `LOCKED`, returning to `BOARD` can optionally record a wrong attempt (`recordTry: true`) up to `maxTries`.
- For event sourcing, plugin architecture, turn rules, scoring, and v1 scope, see [Architecture](architecture.md).
