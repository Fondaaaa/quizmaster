# Step 1.2 – Guarded admin CRUD for quizzes and questions

Scope: `RoleResolver` and its guard, the quiz/question service, and the REST API. No media (that is 1.3), no engine, no WebSocket and no frontend. No new dependencies and no schema change.

## Starting point (1.1)
Entities `Quiz`, `Question`, `Media`, `QuizRepository`, the JSON converters, `V1__quiz_model.sql`, and `QuizModelTest`. `spring.jpa.open-in-view=false` and the pool size is 1. So services are `@Transactional` and return DTOs, and entities never leave the service.

## A. Security (first, so no unguarded admin endpoint exists)
- `security/Role` enum: `MASTER`, `PLAYER`.
- `security/RoleResolver`: `Role resolve(HttpServletRequest)` uses `request.getRemoteAddr()` only. It returns `MASTER` for loopback (`InetAddress.isLoopbackAddress()`, which covers `127.0.0.1`, `::1` and `0:0:0:0:0:0:0:1`), and `PLAYER` otherwise. It never reads forwarded headers. This is the only place that decides a role.
- `security/AdminGuardFilter` (`OncePerRequestFilter`): for `/api/admin/**`, if the role is not `MASTER`, respond 403 and stop. The filter calls the resolver and does not compare addresses itself.
- Tests:
  - `RoleResolverTest`: `127.0.0.1`, `::1`, `0:0:0:0:0:0:0:1` give `MASTER`. `192.168.x.x` and a public IP give `PLAYER`. An `X-Forwarded-For: 127.0.0.1` header from a non-loopback address still gives `PLAYER`.
  - `AdminGuardTest` (MockMvc, `setRemoteAddr`): loopback gets through (not 403), a LAN address gets 403, and a non-admin path is not guarded.

## B. Persistence and service
- `QuestionRepository extends JpaRepository<Question, Long>`. It is only needed to load a question by id for update and delete.
- `quiz/QuizService` (`@Service`, `@Transactional`). Methods return DTOs:
  - `listQuizzes()`: summary with question count.
  - `getQuiz(id)`: with questions ordered by position.
  - `createQuiz(req)`, `updateQuiz(id, req)`, `deleteQuiz(id)`: cascade comes from the entity mapping.
  - `addQuestion(quizId, req)`: position is last + 1. If `points` is null it falls back to `quiz.settings.defaultPoints`.
  - `updateQuestion(id, req)`, `deleteQuestion(id)`: after a delete, positions are re-packed to 0..n-1.
  - `reorder(quizId, orderedQuestionIds)`: the ids must be exactly the quiz's question ids (no missing, extra or duplicate ids), otherwise a 400. Then positions are rewritten.
- A missing id throws `NotFoundException`. Bad input throws `BadRequestException`. Both are simple runtime exceptions in `web/`.
- `QuizServiceTest` (`@SpringBootTest` against a temp DB, as in `QuizModelTest`): create, update and delete a quiz. Add several questions and check the positions. Delete in the middle and check the re-pack. Reorder (valid and invalid). Delete a quiz and check its questions are gone. Check that default points are applied.

## C. Web layer (`web/`, `web/dto/`)
Request and response records, with bean validation:

| DTO | Fields and validation |
|---|---|
| `QuizRequest` | `@NotBlank name`, `description`, `@NotBlank type`, optional `settings` (`defaultPoints >= 0`) |
| `QuestionRequest` | `@NotBlank text`, optional `type` (null = quiz default; if present, not blank), `explanation`, `@Valid options` (`McOption`-like: non-blank `id` and `text`, unique ids), optional `@Min(0) points` |
| `OrderRequest` | `@NotNull List<Long> questionIds` |
| `QuizSummary`, `QuizDetail`, `QuestionResponse` | Output. The master view may include `correct`. There is no media in 1.2. |

- `QuizAdminController` implements the endpoints below. Any extra `QuestionRequest` rule beyond the above (for example "at least one correct option" for `MULTIPLE_CHOICE`) is deliberately not enforced here, because the type plugins arrive in step 3. This is noted in code.
- `ApiExceptionHandler` (`@RestControllerAdvice`) maps validation errors and `BadRequestException` to 400 and `NotFoundException` to 404, with a small `{error, details}` JSON body.

| Method | Path | Result |
|---|---|---|
| GET | `/api/admin/quizzes` | 200 list of `QuizSummary` |
| POST | `/api/admin/quizzes` | 201 `QuizDetail` |
| GET | `/api/admin/quizzes/{id}` | 200 `QuizDetail` |
| PUT | `/api/admin/quizzes/{id}` | 200 `QuizDetail` |
| DELETE | `/api/admin/quizzes/{id}` | 204 |
| POST | `/api/admin/quizzes/{id}/questions` | 201 `QuestionResponse` |
| PUT | `/api/admin/questions/{id}` | 200 `QuestionResponse` |
| DELETE | `/api/admin/questions/{id}` | 204 |
| PUT | `/api/admin/quizzes/{id}/order` | 200 `QuizDetail` |

- `QuizAdminControllerTest` (MockMvc): happy path for each endpoint, then 400 for validation failures (blank name, duplicate option ids, bad reorder), 404 for unknown ids, and 403 from a non-loopback address.

## D. Manual run (real app, real DB)
Start with `.\mvnw.cmd spring-boot:run`, then with curl (from localhost):
1. Create a quiz.
2. Add a `MULTIPLE_CHOICE` question and an `OPEN` question.
3. `GET` the quiz. Check the order, the options and `correct`.
4. Reorder the questions, then delete one and check the positions.
5. Delete the quiz.
6. Check that `data/quizmaster.db` has no leftover rows.

Check the 403 only with a test, because from one machine every request is loopback.

## Order of work
A (resolver, filter, tests) -> B (repository, service, tests) -> C (DTOs, controller, handler, tests) -> D (manual run). Then run `.\mvnw.cmd test`.

## Done when
- `.\mvnw.cmd test` passes, including the new tests.
- The manual run in D has been done and works.
- `docs/plan.md` is unchanged unless a decision changes. Anything skipped is listed.

## Notes and decisions
- Type safety (decided): `QuestionKind` enum (`MULTIPLE_CHOICE`, `OPEN`), stored as a string (`@Enumerated(STRING)`). `Question.type` becomes `QuestionKind` (null = quiz default) and `Quiz.type` becomes `QuestionKind`. This is a small change to the 1.1 entities and their tests, with no schema change (the column is already text). Request DTOs use the enum, so an unknown type gives a 400. A new type now means a bean, a renderer and one enum constant, which is a deliberate deviation from the "zero core edits" rule.
- Entities are never returned from controllers. That also avoids lazy-loading errors with open-in-view off.
- `server.address` binding is not touched in this step. The README note is needed when it changes.
