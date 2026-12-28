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
