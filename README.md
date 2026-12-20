# Quizmaster

Local quiz game hosted on the master PC for players on the LAN.

## Requirements

- **To run a release JAR:** Java 25 (JRE or JDK)
- **To build or develop from source:** Java 25 (JDK) and Node.js (with `npm`)

## Running from a Release JAR

1. Download the `.jar` file and `run.bat` from the [Releases](../../releases) page.
2. Put them in a dedicated folder (the app creates a `data/` folder in the same directory for its H2 database and uploaded media).
3. Double-click `run.bat` (or run directly from PowerShell):

```powershell
java -jar quizmaster-0.0.1-SNAPSHOT.jar
```

On startup, the console prints the URLs to open:

- **Master UI (host PC only):** `http://localhost:8080/master`
- **Player UI (LAN phones/browsers):** `http://<master-LAN-ip>:8080/play`

> **Tip:** If phones on the same Wi-Fi/LAN cannot reach the player URL, allow Java through Windows Firewall on private networks for port `8080`. To use a different port, pass `--server.port=8081`.

## Building from source

Run the helper script to install frontend dependencies (if needed), build `frontend/dist/`, and package the standalone Spring Boot JAR (which embeds `frontend/dist/` inside `BOOT-INF/classes/static/`):

```powershell
.\build.ps1
```

Pass `-SkipTests` (`.\build.ps1 -SkipTests`) to skip backend tests during packaging.

Or run the steps manually:

```powershell
cd frontend
npm ci
npm run build
cd ..
.\mvnw.cmd clean package
```

The runnable fat JAR is created at `target/quizmaster-0.0.1-SNAPSHOT.jar`.

### Running tests

```powershell
.\mvnw.cmd test
cd frontend
npm test
npm run lint
```

## Running locally (development)

### Single-server mode

```powershell
.\dev.ps1
```

This builds `frontend/dist/` and starts Spring Boot on port `8080` (serving both `/master` and `/play`).

### Frontend hot reload (optional)

If you want Vite hot reload while editing the frontend, run `.\mvnw.cmd spring-boot:run` in one terminal and `cd frontend; npm run dev -- --host` in another (Vite proxies `/api`, `/media`, and `/ws` to `http://localhost:8080`).

## Publishing a Release with the JAR

1. Make sure `main` is up to date, all tests pass, and the standalone JAR is built:
   ```powershell
   .\build.ps1
   ```
2. Tag the release commit and push the tag (e.g. `v0.1.0-alpha.1`):
   ```powershell
   git tag -a v0.1.0-alpha.1 -m "First alpha playtest"
   git push origin main v0.1.0-alpha.1
   ```
3. Create the GitHub Release and attach `target/quizmaster-0.0.1-SNAPSHOT.jar` and `run.bat`:
   - **GitHub Web UI:** Go to **Releases → Draft a new release**, select the tag (`v0.1.0-alpha.1`), mark **Set as a pre-release** for alpha/beta builds, drag `target/quizmaster-0.0.1-SNAPSHOT.jar` and `run.bat` into the binaries box, and publish.
   - **GitHub CLI (`gh`):**
     ```powershell
     gh release create v0.1.0-alpha.1 target/quizmaster-0.0.1-SNAPSHOT.jar run.bat --title "v0.1.0-alpha.1" --notes "First alpha playtest" --prerelease
     ```

## Network binding

- Backend binds to all interfaces via `server.address=0.0.0.0` in [application.properties](src/main/resources/application.properties) (port `8080`).
- Frontend dev server binds to all interfaces (`server.host: true` / `--host`, port `5173`) and proxies `/api`, `/media`, and `/ws` to `http://localhost:8080`.
- Master routes (`/master`, `/api/admin/**`) remain restricted to loopback (`127.0.0.1` / `::1`) via `RoleResolver`.
