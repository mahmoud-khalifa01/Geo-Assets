# Implementation Log

Chronological record of work performed per task, with commit/test links and issues. Technical records are in English per [project-profile.md](../process/project-profile.md).

## 2026-12-28 — TASK-001: Monorepo scaffold, tooling and CI

**Status:** In progress — implementation complete; pending human review. **Code commit:** `b38991a` (`TASK-001: Monorepo scaffold, tooling and CI`).

**Done:**
- Created pnpm workspace monorepo: root config, `packages/shared`, `apps/web`, `apps/api`, `tests/e2e`, `scripts/`, `.github/workflows/ci.yml`.
- Implemented shared contracts: enums, limits, error/Problem model, bilingual i18n resources with `t()`, Zod schemas.
- Implemented web scaffold (React 18 + Vite + TypeScript, smoke test with Testing Library/jsdom).
- Implemented API scaffold (Fastify 5 + TypeScript, `/` and `/health/` smoke routes, placeholder `/auth/*` routes for TASK-004, Swagger, cookie/CSRF plugin setup, error handler).
- Added Playwright config/test scaffold for desktop and mobile viewports.
- Added `scripts/i18n-key-parity.js` verifying AR/EN key sets are non-empty and complete.
- Added CI workflow: frozen-lockfile install, lint, typecheck, unit tests, i18n key-parity check, build; no deployment/secrets.

**Environment issues found and fixed:**
- Root `package.json` lacked `typescript-eslint` and `tsx`; added and locked.
- `prepare` hooks (`vitest` in web, `playwright install` in e2e) and root `postinstall` caused hanging installs; removed.
- `@fastify/cookie@11`, `@fastify/csrf-protection@8`, `@fastify/swagger@9`, `@fastify/swagger-ui@6` require Fastify 5; upgraded Fastify `4.29.1` → `5.x`.
- `apps/web` lacked `index.html`, JSX compiler option, vitest/jsdom setup and shared alias exact mapping; fixed.
- `packages/shared` lacked `type: module`, missing schema re-export `from` clause, invalid `.preprocess()` chain and wrong `export type` splits; fixed.
- `apps/api` used `require.main === module` in ESM; split entrypoint into `src/server.ts`; fixed tsconfig build output and vitest alias.
- `scripts/i18n-key-parity.js` imported `.ts` directly; now run with `tsx` (works on CI Node 20).
- `.gitignore` had `!env.example` typo; fixed to `!.env.example`.
- Local PowerShell execution policy blocks `pnpm.ps1`; use `cmd /c "pnpm ..."` on this machine.
- Docker is not installed/available on this machine (required from TASK-002 onward for PostgreSQL/PostGIS/MinIO).

**Verification run locally (2026-12-28):**
- `pnpm install --frozen-lockfile` — pass
- `pnpm lint` — pass (0 errors, 0 warnings)
- `pnpm typecheck` — pass (shared, web, api)
- `pnpm test` — pass: 24 tests total (shared 21, web 1, api 2)
- `pnpm i18n:check` — pass (34 keys, AR/EN parity)
- `pnpm build` — pass (shared dist, web dist, api dist)
- Built API runtime import of `@geo-assets/shared` verified via `node dist/index.js` smoke inject (200).

**Changed files/spec deviations:** None against spec; no out-of-scope features implemented. `/auth/*` endpoints are explicit placeholders for TASK-004 only.

**Open:** Human review sign-off; CI run on push; Docker prerequisite installation for TASK-002+.

## 2026-12-28 — TASK-002: Database schema, migrations and bootstrap data

**Status:** In progress — implementation complete; pending commit and human review. **Code commit:** pending.

**Done:**
- Completed the uncommitted TASK-002 draft found in the working tree (migrations, runner, role setup, bootstrap).
- Added `nextAssetNumber` (`apps/api/src/db/asset-number.ts`): allocation inside the asset-insert transaction (ADR-008).
- Added 15 integration tests (`pnpm test:db`) that create and drop their own database.
- Updated `pnpm-lock.yaml` for `@types/pg`; without it the frozen-lockfile install would fail in CI.

**Defects found in the draft and fixed:**
- `db:migrate` failed on a fresh database: `permission denied to create extension "postgis"`. `ga_migrator` is not a superuser, so `db:init` now installs the extensions over the superuser connection.
- `resetSchema` dropped the `public` schema and PostGIS with it, which `ga_migrator` cannot recreate. It now drops only objects owned by `ga_migrator`.
- Migration checksums differed between CRLF (Windows) and LF checkouts, causing false "modified after being applied" errors. Line endings are now normalised.

**Verification run (2026-12-28, Linux cloud workspace, Node 22, PostgreSQL 16 + PostGIS, not the project machine):**
- `db:init` → `db:migrate` → `db:migrate` (no-op) → `db:bootstrap` — pass
- `pnpm test:db` — pass (15 tests)
- Structural `pg_dump` diff against the DDL in `02-data-physical.md` — identical except one added check: `image_key` and `thumb_key` must both be set or both be null (required by the TASK-002 constraint list); settings identical
- Rollback/restore: `pg_dump` → drop → `pg_restore` — row counts and password hash unchanged, no pending migrations
- `pnpm install --frozen-lockfile`, `lint`, `typecheck`, `test` (24), `i18n:check`, `build` — pass

No TR rows recorded: there is no commit to reference yet, and TC-126/TC-133 also depend on later tasks.

**Open:**
- Add the prepared `db-integration-tests` job (PostGIS 16) to `.github/workflows/ci.yml`; until then CI does not run `pnpm test:db`.
- Commit, CI run and human review sign-off.
- Docker or PostgreSQL 16 + PostGIS is still needed on the project machine to run the database locally.
- For TASK-003: the Kingdom bounds defaults in `config.ts` and `.env.example` (lat 16.0–32.0, lng 34.0–55.0) differ from the approved `settings` values (lat 16.0–32.5, lng 34.5–56.0). Nothing reads them yet; the settings loader should use the database values and the env copies should be removed.
