---
trigger: model_decision
description: Use when writing or editing Java/Spring backend code
---
# Backend style (Java 25, Spring Boot)

- Constructor injection only, with `final` fields. No field `@Autowired`.
- Use records for DTOs, events and value types. Entities are never returned from controllers. Map to DTOs.
- Prefer `var` only when the type is obvious. Prefer immutability, `List.of`, and sealed interfaces or switch expressions for event handling.
- Use packages by feature (see AGENTS.md layout). Controllers are thin, with logic in services or the engine.
- Validate input with Jakarta Validation on request DTOs. Throw specific exceptions and map them in one `@RestControllerAdvice`.
- No `null` returns from services. Use `Optional` or throw.
- Names: classes in `PascalCase` and `QuestionType` beans end with `Type` (for example `MultipleChoiceType`). Tests are `<Class>Test`.
- Comments only where the reason isn't obvious. No commented-out code.
- Tests: JUnit 5. Unit-test the engine and the question types (the state machine, scoring, event replay). Use `@SpringBootTest` sparingly, for the web layer and the migrations.
- Logging through SLF4J, never `System.out`.
