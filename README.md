# GeoAssets POC

نظام إلكتروني بسيط لحصر الأصول الميدانية، وتسجيل بياناتها ومواقعها الجغرافية، ومتابعة حالتها.
(Local / test / demo only — not for production)

## Architecture

- **Web:** React + TypeScript + Vite (`apps/web`)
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

```bash
docker compose up -d
```

This starts: web, api, PostgreSQL/PostGIS, MinIO.

## Scripts

| Script | Description |
|--------|-------------|
| `pnpm install` | Install all workspace dependencies (frozen lockfile) |
| `pnpm lint` | ESLint across all packages |
| `pnpm typecheck` | TypeScript strict check across all packages |
| `pnpm test` | Vitest unit tests across all packages, including the OpenAPI contract check |
| `pnpm test:db` | API and database integration tests (needs PostgreSQL 16 + PostGIS) |
| `pnpm test:e2e` | Playwright E2E tests |
| `pnpm i18n:check` | Arabic/English key-parity check |
| `pnpm build` | Build web + API |

## Project Structure

```
apps/web          # React SPA (Vite)
apps/api          # Fastify API
packages/shared   # Shared Zod schemas, enums, limits, i18n
tests/e2e         # Playwright E2E tests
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
