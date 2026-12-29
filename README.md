# GeoAssets POC

نظام إلكتروني بسيط لحصر الأصول الميدانية، وتسجيل بياناتها ومواقعها الجغرافية، ومتابعة حالتها.
(Local / test / demo only — not for production)

## Architecture

- **Web:** React 19 + TypeScript + Vite (`apps/web`), DGA Platforms Code components via `@dev-dga/react` (independent library) in the GeoAssets brand (`brand/`)
- **API:** Node.js + Fastify + TypeScript (`apps/api`)
- **Shared:** Zod schemas, enums, limits, i18n (`packages/shared`)
- **Database:** PostgreSQL 16 + PostGIS (local via Docker Compose)
- **Object Storage:** MinIO (S3-compatible, private image storage)
- **Maps:** MapLibre GL JS (OSM default local/demo)
- **Tests:** Vitest, Playwright, k6, OWASP ZAP baseline, axe-core

## Prerequisites

- Node.js >= 20 (LTS recommended)
- pnpm >= 9
- Docker & Docker Compose (for database, MinIO, and full local stack)

## Run (Development)

```bash
# Install dependencies
pnpm install

# Copy environment example (adjust values as needed)
cp .env.example .env

# Prepare the database (needs PostgreSQL 16 + PostGIS; set BOOTSTRAP_ADMIN_PASSWORD in .env first)
pnpm --filter api db:init
pnpm --filter api db:migrate
pnpm --filter api db:bootstrap

# Optional: 10,000 synthetic assets with demo.admin and demo.viewer; needs APP_ENV in .env
pnpm --filter api seed
pnpm --filter api seed:reset --confirm   # removes them again

# Start API (port 3000); check it at http://localhost:3000/api/v1/health
pnpm --filter api dev

# Start Web (port 5173)
pnpm --filter web dev
```

The web app proxies `/api` to `http://localhost:3000` during development.

Interactive API documentation (Swagger UI) is served by the API at
**http://localhost:3000/api/v1/docs** (also through the web proxy at
http://localhost:5173/api/v1/docs). It renders `docs/03-technical-planning/api/openapi.yaml`.
It is off in production by default; set `API_DOCS_ENABLED=false` to hide it elsewhere.

## Run Full Stack (Docker Compose)

Needs only Docker Desktop. From the repository root:

```bash
# First time: copy .env.example to .env and set BOOTSTRAP_ADMIN_PASSWORD
# (10-128 characters with at least one letter and one digit)
docker compose up -d --build
```

Open **https://localhost:8443** and sign in with `BOOTSTRAP_ADMIN_USERNAME` (`admin`) and that
password. The certificate is self-signed, so the browser warns once; the
[runbook](docs/runbooks/local-operations.md) explains how to trust it.
API documentation is at https://localhost:8443/api/v1/docs.

| Command | Effect |
|---------|--------|
| `docker compose ps -a` | State of each service (`setup` ends with exit code 0) |
| `docker compose logs setup api` | Startup problems |
| `docker compose run --rm seed seed` | Add 10,000 demo assets and the accounts `demo.admin` and `demo.viewer`; prints generated passwords once |
| `docker compose run --rm seed reset --confirm` | Remove the seeded data only |
| `docker compose run --rm backup` | Save the database and images under `backups/` |
| `docker compose down` | Stop; data is kept |
| `docker compose down -v` | Stop and delete all data |

The stack has its own database and publishes only the ports 8443 and 8080 (`WEB_HTTPS_PORT` and
`WEB_PORT` in `.env`; 8080 redirects), so it can run beside another local PostgreSQL. Changing
`BOOTSTRAP_ADMIN_PASSWORD` later does not change an existing Admin. Restore, the base map setting
and other operations are in the [runbook](docs/runbooks/local-operations.md).

A free public demo on Render and Neon is described in its own
[runbook](docs/runbooks/public-demo.md).

## Scripts

| Script | Description |
|--------|-------------|
| `pnpm install` | Install all workspace dependencies (frozen lockfile) |
| `pnpm lint` | ESLint across all packages |
| `pnpm typecheck` | TypeScript strict check across all packages |
| `pnpm test` | Vitest unit tests across all packages, including the OpenAPI contract check |
| `pnpm test:db` | API and database integration tests (needs PostgreSQL 16 + PostGIS) |
| `pnpm test:e2e` | Playwright E2E tests (needs a running API and `E2E_ADMIN_PASSWORD`, see below) |
| `pnpm i18n:check` | Arabic/English key-parity check |
| `pnpm build` | Build web + API |

### E2E tests

They sign in to the real API. Start it with a higher login limit, then run (PowerShell):

```powershell
$env:PER_IP_LOGIN_LIMIT=1000; pnpm --filter api dev
# second terminal
$env:E2E_ADMIN_PASSWORD='<your local Admin password>'; pnpm test:e2e
```

They register assets, categories and accounts, then archive or deactivate them, so use a test
database. The photo test needs MinIO. Set `E2E_BASE_URL=https://localhost:8443` to test the Docker
stack, which also checks the Content-Security-Policy.

### Load profile

`tests/perf/read-profile.js` is a k6 script for 20 users over 5 minutes; its header explains how to
run it. Results so far: [measurements](docs/04-implementation/evidence/2026-12-29-nfr-measurements.md).

## Project Structure

```
apps/web          # React SPA (Vite)
apps/api          # Fastify API
packages/shared   # Shared Zod schemas, enums, limits, i18n
tests/e2e         # Playwright E2E tests
tests/perf        # k6 load profile
deploy            # nginx, certificate
ops               # Backup and restore
scripts           # Utility scripts (i18n parity, etc.)
docs/             # Analysis, Design, Technical Planning, Process
```

## Security & Compliance (POC)

- Username + password only (no email, SSO, Nafath, MFA)
- Passwords stored as Argon2id hashes (19 MiB, 2 iterations, parallelism 1, unique salt)
- Session cookie `__Host-ga_session` (HttpOnly, Secure, SameSite=Lax)
- CSRF token `X-CSRF-Token` on non-GET requests
- Account lockout: 5 failures → 15 minutes
- Per-IP login limit: 10 requests/minute
- Local/demo only — no production deployment, no cloud credentials

## License

Internal POC — not for production distribution.
