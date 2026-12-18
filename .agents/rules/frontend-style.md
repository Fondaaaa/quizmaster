---
trigger: model_decision
description: Use when writing or editing React/TypeScript frontend code
---
# Frontend style (React, Vite, TypeScript, Tailwind)

- TypeScript `strict`. No `any`. Types for API payloads and game state live in `shared/` and mirror the backend DTOs.
- Function components and hooks only. Keep components small. Move logic into hooks (for example `useGameState`).
- One renderer per question type in `src/types/<TypeId>/`. Register it in `types/registry.ts`. Don't add `if (type === ...)` branches in shared or core components.
- `master/` and `player/` are separate route trees. Player code must never import from `master/`. Keep `router.tsx` at `src/router.tsx` so `shared/` never imports from `master/` or `player/`. Put shared JSX components in `shared/components/` and non-UI infra (`api.ts`, `types.ts`, `queryClient.ts`, `ws.ts`) in `shared/`.
- State & routing: the server is the source of truth—use TanStack Query for REST, WebSocket `GameState` snapshots for live games, and TanStack Router for routing. Don't add a client state store or derive game logic on the client.
- Styling: Tailwind CSS utility classes directly in JSX (no CSS modules or per-component stylesheets). Mobile-first for the player view (unprefixed base classes for phones, breakpoint prefixes to scale up).
- Tailwind conventions: never construct dynamic class names with string interpolation—always write complete static class strings so the scanner detects them (use plain ternaries/arrays for conditional classes). Avoid `@apply`; reuse styles by extracting React components. Keep Tailwind v4 setup CSS-first (`@import "tailwindcss";`, `@theme`, and minimal `@layer base` defaults via `@tailwindcss/vite`), with no `tailwind.config.js`.
- Names: components `PascalCase.tsx`, hooks `useThing.ts`, everything else `camelCase.ts`.
- Package manager: npm. Don't add dependencies without asking.
- Tests & linting: Vitest (`npm test`) for hooks and the registry, and Oxlint (`npm run lint`) clean. Don't write exhaustive UI tests.
