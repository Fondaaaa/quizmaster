---
trigger: always_on
description: Scope and done-criteria for each step
---
# Workflow

- Follow the current plan (in `docs/local/` if present) in order. Do only the current step. No extras and no "while I'm here" refactors.
- v2 items (timer, `/screen`, player input, helper role, multiple masters) are out of scope unless asked.
- Ask before adding a dependency, changing the schema design, or altering an invariant in AGENTS.md.
- Before saying a step is done: build passes, tests pass (`.\mvnw.cmd test`, and `npm test` + `npm run lint` in `frontend/` if the frontend changed), and you've run the new behavior at least once.
- Use atomic logical commits. Before each commit, verify both backend and frontend tests pass and the app runs cleanly, then stop and wait for user approval before committing.
- Keep changes small and reviewable. Mention anything you skipped or left uncertain.
- Update `docs/architecture.md` when a design decision changes. Keep it brief.
