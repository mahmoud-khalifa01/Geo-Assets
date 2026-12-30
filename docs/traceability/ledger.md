# Live Traceability Ledger (Implementation, Test Results, Bugs, Fixes, Retests, Release)

Owner: Technical Planning / future Implementation & Testing · Last updated: 2026-12-30 · Status: **Implementation in progress — all 32 tasks implemented; TASK-032 still needs the usability test and physical phones; pending human review; no TR rows recorded yet.**

This append-only ledger is the live record of what was actually built and verified. It complements [matrix.md](matrix.md), which holds the planned requirement→FEAT/NFR→SCR→TASK→TC chain. Rules are defined in [PROCESS.md](../process/PROCESS.md) and [project-profile.md](../process/project-profile.md).

**Truth rules:** `Planned` ≠ implemented; a test gets a `TR-nnn` row only after it is actually executed, with commit/build, environment, runner and evidence. Never overwrite or delete a prior failure row; retests append a new row. A failed TC creates a `BUG-nnn`; fixes link TASK/commit; dropped items are excluded from active counts. No rows below are pre-filled with passes.

## 1. Implementation task status

TASK-001 and TASK-002 are **In progress (implementation complete; pending human review)** as of 2026-12-28; both were merged to `main` in PR #1 (`2a8ee91`). TASK-003 (PR #2, `4de9f4f`), TASK-004 (PR #3, `dcada83`) and TASK-005 (PR #4, `9b4945e`) were merged on 2026-12-29 at the user's request, without a recorded human review. TASK-006 to TASK-030 are implemented; TASK-031 awaits its drill on Docker and TASK-032 is partly done. Planned test references are in [../03-technical-planning/quality-matrix.md](../03-technical-planning/quality-matrix.md) and each task file.

| TASK | Wave | Status | Implementation commit | Code paths (planned/actual) | Tests added (actual) | Review sign-off |
|------|------|--------|-----------------------|-----------------------------|----------------------|-----------------|
| TASK-001 | S0 | In progress — implementation complete; pending human review | `b38991a` | root scaffold/config, `apps/web`, `apps/api`, `packages/shared`, `tests/e2e`, `.github/workflows/ci.yml`, `scripts/i18n-key-parity.js` | `packages/shared/src/__tests__/schemas.test.ts` (21), `apps/web/src/__tests__/smoke.test.tsx` (1), `apps/api/src/__tests__/smoke.test.ts` (2) | Pending |
| TASK-002 | S0 | In progress — implementation complete; pending human review | `0c2cfe6` (merged `2a8ee91`, PR #1) | `apps/api/migrations/*.sql`, `apps/api/src/db/*`, `.github/workflows/ci.yml` | `apps/api/src/db/__tests__/schema.integration.test.ts` (15; TC-126 and TC-133 schema/settings parts only) | Pending |
| TASK-003 | S0 | In progress — implementation complete; pending human review | `49775e2` | `apps/api/src/{config,index,server}.ts`, `apps/api/src/{http,logging,middleware,routes,settings}/*`, `apps/api/src/db/{database,types}.ts`, `packages/shared/src/{enums,errors}.ts` | `apps/api/src/__tests__/`: `app.test.ts` (15), `openapi.test.ts` (3), `config.test.ts` (3), `app.integration.test.ts` (4); TC-125 and TC-133 API-foundation parts only | Pending |
| TASK-004 | S1 | In progress — implementation complete; pending human review | `8e255c2` | `apps/api/src/auth/*`, `apps/api/src/routes/auth.ts`, `apps/api/src/clock.ts`, `packages/shared/src/{enums,schemas}.ts` | `apps/api/src/__tests__/auth.integration.test.ts` (27); API parts of TC-001…004, 006, 100, 122, 125, 133, 134 | Pending |
| TASK-005 | S1 | In progress — implementation complete; pending human review | `046b526` | `apps/api/src/auth/guard.ts`, `apps/api/src/http/route-registry.ts`, `apps/api/src/assets/visible-asset.ts` | `apps/api/src/__tests__/authorization.integration.test.ts` (86), `openapi.test.ts` (4); guard parts of TC-008, 009, 011, 012, 040, 046, 121, 122 | Pending |
| TASK-006 | S1 | In progress — implementation complete; pending human review | `3ac437e` | `apps/api/src/users/user-service.ts`, `apps/api/src/routes/users.ts`, `packages/shared/src/schemas.ts` | `apps/api/src/__tests__/users.integration.test.ts` (21), `packages/shared/src/__tests__/schemas.test.ts` (3 added); API parts of TC-003, 005, 012…018, 120, 125, 135, 136 | Pending |
| CR-002 (tooling) | — | Implemented — approved in chat 2026-12-29 | see git log `CR-002` | `apps/api/src/docs.ts`, `apps/api/src/config.ts`, `apps/api/src/index.ts`, `apps/api/src/http/route-registry.ts`, `apps/api/src/__tests__/docs.test.ts` | docs tests (5) in `apps/api/src/__tests__/docs.test.ts`; no business plan/contract change | Pending | 
| TASK-007 | S1 | In progress — implementation complete; pending human review | `c389cc3` | `apps/api/src/categories/category-service.ts`, `apps/api/src/routes/categories.ts`, `apps/api/src/index.ts`, `apps/api/src/__tests__/contract.ts`, `packages/shared/src/{categories,schemas,index}.ts` | `apps/api/src/__tests__/categories.integration.test.ts` (18), `packages/shared/src/__tests__/categories.test.ts` (4); API parts of TC-019…024, 138; authorisation matrix now runs real category routes | Pending |
| TASK-008 | S2 | In progress — implementation complete; pending human review | `fbf2f7d` | `apps/api/src/media/image.ts`, `apps/api/src/storage/{types,memory,s3}.ts`, `apps/api/src/uploads/upload-service.ts`, `apps/api/src/routes/uploads.ts`, `apps/api/src/{index,server}.ts`, `packages/shared/src/{limits,schemas,index}.ts` | `apps/api/src/media/image.test.ts` (8), `apps/api/src/storage/storage.test.ts` (5), `apps/api/src/__tests__/uploads.integration.test.ts` (10); API parts of TC-029, TC-039, TC-123; role matrix now runs real upload/image routes | Pending |
| TASK-009 | S2 | In progress — implementation complete; pending human review | `a9d9b79` | `apps/api/src/assets/asset-service.ts`, `apps/api/src/routes/assets.ts`, `packages/shared/src/{schemas,normalise,index}.ts`, `apps/api/src/uploads/upload-service.ts` | `apps/api/src/__tests__/assets.integration.test.ts` (16), `packages/shared/src/__tests__/normalise.test.ts` (2), `packages/shared/src/__tests__/schemas.test.ts` (25); API parts of TC-027, 028, 030, 031, 043, 044, 045, 050, 079, 125, 139, 140, 141; role matrix now runs real asset create/read routes | Pending |
| TASK-010 | S2 | In progress — implementation complete; pending human review | `36aa65a` | `apps/api/src/assets/asset-service.ts`, `apps/api/src/routes/assets.ts`, `packages/shared/src/schemas.ts` | `apps/api/src/__tests__/assets-update.integration.test.ts` (12); API parts of TC-034…039, 041, 125, 137, 142, 143 | Pending |
| TASK-011 | S2 | In progress — implementation complete; pending human review | see git log `TASK-011` | `apps/api/src/assets/asset-service.ts`, `apps/api/src/routes/assets.ts` | `apps/api/src/__tests__/asset-reads.integration.test.ts` (28, shared by TASK-011…016); API parts of TC-042, 044, 045, 046, 125, 138 | Pending |
| TASK-012 | S3 | In progress — implementation complete; pending human review | see git log `TASK-012` | `apps/api/src/assets/asset-reads.ts`, `packages/shared/src/schemas.ts`, `api/openapi.yaml` (parameters written out) | `apps/api/src/__tests__/asset-reads.integration.test.ts` (28, shared by TASK-011…016), `schemas.test.ts`; API parts of TC-080, 081, 086, 087, 088, 144 | Pending |
| TASK-013 | S3 | In progress — implementation complete; pending human review | see git log `TASK-013` | `apps/api/src/assets/asset-reads.ts` | `apps/api/src/__tests__/asset-reads.integration.test.ts` (28, shared by TASK-011…016); API parts of TC-054, 057, 058, 082. Payload budget met after CR-007 | Pending |
| TASK-014 | S2 | In progress — implementation complete; pending human review | see git log `TASK-014` | `apps/api/src/assets/asset-reads.ts` | `apps/api/src/__tests__/asset-reads.integration.test.ts` (28, shared by TASK-011…016); API parts of TC-072, 074, 075, 076, 077, 133 | Pending |
| TASK-015 | S4 | In progress — implementation complete; pending human review | see git log `TASK-015` | `apps/api/src/assets/asset-reads.ts` | `apps/api/src/__tests__/asset-reads.integration.test.ts` (28, shared by TASK-011…016); API parts of TC-091…095 | Pending |
| TASK-016 | S2 | In progress — implementation complete; pending human review | see git log `TASK-016` | `apps/api/src/routes/config.ts`, `apps/api/src/config.ts`, `apps/web/public/maps/*` | `apps/api/src/__tests__/asset-reads.integration.test.ts` (28, shared by TASK-011…016), `config.test.ts`; API parts of TC-054, 060, 133 | Pending |
| CR-003 (visual) | — | Implemented — approved in chat 2026-12-29 | see git log `CR-003` | `docs/02-design/{04-ui-rules,05-design-system}.md`, `apps/web/package.json` | none of its own; covered by TASK-017/018 tests | Pending |
| TASK-017 | S1 | In progress — implementation complete; pending human review | see git log `TASK-017` | `apps/web/src/{app,api,i18n,shell,components,styles}/*`, `apps/web/src/{App,main}.tsx`, `packages/shared/src/i18n.ts` | `apps/web/src/__tests__/{shell.test.tsx,units.test.ts}` (26), `tests/e2e/src/shell-login.spec.ts` (4, shared with TASK-018); shell parts of TC-004, 006, 007, 011, 040, 096, 098, 099, 100, 102, 104, 105, 129 | Pending |
| CR-006 (visual) | — | Implemented — approved in chat 2026-12-29 | see git log `CR-006` | `apps/web/src/{shell,theme,hooks,styles}/*`, dark logos in `apps/web/src/assets` | `shell.test.tsx` (4 added), `shell-login.spec.ts` | Pending |
| TASK-018 | S1 | In progress — implementation complete; pending human review | see git log `TASK-018` | `apps/web/src/features/auth/LoginPage.tsx` | `apps/web/src/__tests__/login.test.tsx` (10), `tests/e2e/src/shell-login.spec.ts`; UI parts of TC-001, 002, 004, 005, 006, 100, 103, 134 | Pending |
| TASK-019 | S3 | In progress — implementation complete; pending human review | see git log `TASK-019` | `apps/web/src/features/map/*` | `tests/e2e/src/assets.spec.ts` (7, shared); TC-054…064, 082 | Pending |
| TASK-020 | S3 | In progress — implementation complete; pending human review | see git log `TASK-020` | `apps/web/src/features/assets/{filters.ts,FilterBar.tsx}` | `apps/web/src/__tests__/assets.test.tsx` (23, shared by TASK-020…026), `assets.spec.ts`; TC-080…085 | Pending |
| TASK-021 | S3 | In progress — implementation complete; pending human review | see git log `TASK-021` | `apps/web/src/features/assets/{AssetsPage,AssetCard,NoMatch}.tsx` | `assets.test.tsx`, `assets.spec.ts`; UI parts of TC-086…089, 082 | Pending |
| TASK-022 | S2 | In progress — implementation complete; pending human review | see git log `TASK-022` | `apps/web/src/features/assets/AssetDetailsPage.tsx` | `assets.test.tsx`, `assets.spec.ts`; UI parts of TC-044, 050…053, 101, 139 | Pending |
| TASK-023 | S2 | In progress — implementation complete; pending human review | see git log `TASK-023` | `apps/web/src/features/map/{LocationPicker,LocateButton}.tsx` | `assets.spec.ts`; TC-065…071 | Pending |
| TASK-024 | S2 | In progress — implementation complete; pending human review | see git log `TASK-024` | `apps/web/src/features/assets/{AssetFormPage,PhotoField}.tsx`, `{asset-form,drafts}.ts` | `assets.test.tsx`, `assets.spec.ts`; UI parts of TC-024, 026…029, 031, 034, 035, 038…041, 098, 140, 141 | Pending |
| TASK-025 | S2 | In progress — implementation complete; pending human review | see git log `TASK-025` | `apps/web/src/features/assets/NearbyDialog.tsx` | `assets.test.tsx`, `assets.spec.ts`; UI parts of TC-033, 072…074, 077, 079 | Pending |
| TASK-026 | S2 | In progress — implementation complete; pending human review | see git log `TASK-026` | `apps/web/src/features/assets/ArchiveDialog.tsx` | `assets.test.tsx`, `assets.spec.ts`; UI parts of TC-042, 043, 046 | Pending |
| TASK-027 | S1 | In progress — implementation complete; pending human review | see git log `TASK-027` | `apps/web/src/features/categories/CategoriesPage.tsx` | `apps/web/src/__tests__/admin.test.tsx` (9, shared), `tests/e2e/src/admin.spec.ts` (2, shared); UI parts of TC-019…023, 025, 138 | Pending |
| TASK-028 | S1 | In progress — implementation complete; pending human review | see git log `TASK-028` | `apps/web/src/features/users/*` | `admin.test.tsx`, `admin.spec.ts`; UI parts of TC-013…018, 135 | Pending |
| TASK-029 | S4 | In progress — implementation complete; pending human review | see git log `TASK-029` | `apps/web/src/features/dashboard/DashboardPage.tsx` | `admin.test.tsx`, `assets.spec.ts`; UI parts of TC-009, 091…096 | Pending |
| TASK-030 | S4 | In progress — implementation complete; pending human review | see git log `TASK-030` | `apps/api/src/seed/*` | `apps/api/src/__tests__/seed.integration.test.ts` (6); TC-109…113, seed parts of TC-126, 131 | Pending |
| TASK-031 | S0 start → S4 finish | In progress — implementation complete; restore drill passed on Docker 2026-12-30; pending human review | see git log `TASK-031` | `Dockerfile`, `docker-compose.yml`, `deploy/*`, `ops/{backup,restore}.sh`, `docs/runbooks/local-operations.md` | All Playwright tests through nginx with TLS and the Content-Security-Policy; scripts drilled without containers (see the runbook); parts of TC-119, 131, 132, 133 | Pending |
| TASK-032 | S4 continuous | In progress — automated part complete ([verification](../04-implementation/evidence/2026-12-30-verification.md)); usability test and physical phones open | see git log `TASK-032` | `tests/e2e/*`, `tests/perf/read-profile.js` | `tests/e2e/src/*.spec.ts` (23 tests, 10 of them over 5 widths, 2 languages and 2 themes); [measurements](../04-implementation/evidence/2026-12-29-nfr-measurements.md) | Pending |

## 2. Test results (append-only TR rows)

**No TR rows yet — all TC-001…046, TC-050…113, TC-134…144 and TC-114…133 are planned, not executed.** (TC-047…049 are Dropped.)

Required columns for every future row:

`TR | Date | TC | AC / NFR | FEAT | TASK | Commit / build | Environment (local/demo/test, dataset, browser/device) | Runner (AI/human) | Outcome (Pass/Fail/Blocked) | Evidence (log/report/screenshot path) | BUG | Retest of TR | Notes`

| TR | Date | TC | AC / NFR | FEAT | TASK | Commit/build | Environment | Runner | Outcome | Evidence | BUG | Retest of | Notes |
|----|------|----|----------|------|------|--------------|-------------|--------|---------|----------|-----|-----------|-------|
| _–_ | | | | | | | | | | | | | |

## 3. Bugs, fixes and retests

**No bugs logged yet (no execution).** Every future failed TR creates a `BUG-nnn`; fixes link fix TASK/commit; retests add new TR rows above and update the retest link below without erasing the original failure.

| BUG | Severity / priority | TC / AC or NFR / FEAT | Found in TR | Summary / evidence | Fix TASK / commit | Retest TRs | Status |
|-----|---------------------|-----------------------|-------------|--------------------|-------------------|------------|--------|
| _–_ | | | | | | | |

## 4. Release links

**No releases yet.** A release links only to approved-scope features/NFRs and passing TR evidence; open Blocker/Critical bugs exclude release unless an approved CR/waiver exists. See [release skill](../../.claude/skills/release/SKILL.md).

| REL | Version / tag | Date | Included FEAT / NFR | Passing TR evidence | Known open BUGs | Deployment/smoke result | Approval (name/date) |
|-----|---------------|------|---------------------|---------------------|-----------------|-------------------------|----------------------|
| _–_ | | | | | | | |

## 5. How this ledger is updated

- **Implementation:** update task status/commit/code paths; add tests written; record `TR` rows only for tests actually run. No fake passes.
- **Testing:** append `TR` rows for every execution/retest, create `BUG` rows for failures, record fix TASK/commit and retest TRs; report links release to passing TRs and open bugs.
- **Release:** append REL row and update matrix REL column; record smoke/deployment outcome only when executed.
- **Change request:** if a failure changes approved scope/spec, open `CR-nnn` in [change-requests.md](../process/change-requests.md), mark affected rows `Stale`, and do not close until re-approved and retested.
