---
trigger: always_on
description: Roles, RoleResolver, player payload and media upload safety
---
# Security and roles

- Roles: `MASTER`, `PLAYER`. (`HELPER` is v2, not built.)
- `RoleResolver` is the only place that decides a role. v1: loopback address (`127.0.0.1` or `::1`) = MASTER, everything else = PLAYER.
- Guard with it: `/master`, `/api/admin/**` and the master WebSocket endpoint and commands. Never check the role anywhere else.
- Do not trust forwarded headers (`X-Forwarded-For`). Use the socket's remote address.
- Player payloads are built server-side from `buildPlayerView`. They must never contain answers, correct flags or unrevealed media. The frontend must not be relied on to hide anything.
- Media uploads: check extension and content type against an allowlist, enforce a size limit, and store under a generated name (never the client's filename or path). Serve media only through the media controller, with no path traversal.
- Bind the server to the LAN deliberately (`server.address`), and document it in the README when it changes.
