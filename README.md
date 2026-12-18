# Quizmaster

Local quiz game hosted on the master PC for players on the LAN.

## Network binding

- Backend binds to all interfaces via `server.address=0.0.0.0` in [application.properties](src/main/resources/application.properties) (port `8080`).
- Frontend dev server binds to all interfaces (`server.host: true` / `--host`, port `5173`) and proxies `/api`, `/media`, and `/ws` to `http://localhost:8080`.
- Master routes (`/master`, `/api/admin/**`) remain restricted to loopback (`127.0.0.1` / `::1`) via `RoleResolver`.

## Running locally (development)

```powershell
.\dev.ps1
```

Starts the Spring Boot backend first, waits until it responds to HTTP requests on port `8080`, then starts Vite with LAN hosting enabled.

## Running as a single server

Build the frontend bundle first, then start Spring Boot (which serves `frontend/dist/` directly on port `8080`):

```powershell
cd frontend
npm run build
cd ..
.\mvnw.cmd spring-boot:run
```

- Master UI (host PC only): `http://localhost:8080/master`
- Player UI (LAN phones/browsers): `http://<master-LAN-ip>:8080/play`
