---
trigger: model_decision
description: Use when writing or editing React/TypeScript frontend code
---
# Frontend style (React, Vite, TypeScript)

- TypeScript `strict`. No `any`. Types for API payloads and game state live in `shared/` and mirror the backend DTOs.
- Function components and hooks only. Keep components small. Move logic into hooks (for example `useGameState`).
- One renderer per question type in `src/types/<TypeId>/`. Register it in `types/registry.ts`. Don't add `if (type === ...)` branches in shared or core components.
- `master/` and `player/` are separate route trees. Player code must never import from `master/`.
- State: the server is the source of truth. Receive `GameState` snapshots over WebSocket and render them. Don't derive game logic on the client.
- Styling: plain CSS modules, mobile-first for the player view (phones).
- Names: components `PascalCase.tsx`, hooks `useThing.ts`, everything else `camelCase.ts`.
- Package manager: pnpm. Don't add dependencies without asking.
- Tests: Vitest for hooks and the registry. Don't write exhaustive UI tests.
