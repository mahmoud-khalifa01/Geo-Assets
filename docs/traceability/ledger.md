# Live Traceability Ledger (Implementation, Test Results, Bugs, Fixes, Retests, Release)

Owner: Technical Planning / future Implementation & Testing · Last updated: 2026-12-29 · Status: **Implementation in progress — TASK-001 to TASK-009 implemented and verified (pending human review); no TR rows recorded yet.**

This append-only ledger is the live record of what was actually built and verified. It complements [matrix.md](matrix.md), which holds the planned requirement→FEAT/NFR→SCR→TASK→TC chain. Rules are defined in [PROCESS.md](../process/PROCESS.md) and [project-profile.md](../process/project-profile.md).

**Truth rules:** `Planned` ≠ implemented; a test gets a `TR-nnn` row only after it is actually executed, with commit/build, environment, runner and evidence. Never overwrite or delete a prior failure row; retests append a new row. A failed TC creates a `BUG-nnn`; fixes link TASK/commit; dropped items are excluded from active counts. No rows below are pre-filled with passes.

## 1. Implementation task status

TASK-001 and TASK-002 are **In progress (implementation complete; pending human review)** as of 2026-12-28; both were merged to `main` in PR #1 (`2a8ee91`). TASK-003 (PR #2, `4de9f4f`), TASK-004 (PR #3, `dcada83`) and TASK-005 (PR #4, `9b4945e`) were merged on 2026-12-29 at the user's request, without a recorded human review. TASK-006, TASK-007, TASK-008 and TASK-009 are implemented; the other 23 tasks remain **Planned (not started)**. Planned test references are in [../03-technical-planning/quality-matrix.md](../03-technical-planning/quality-matrix.md) and each task file.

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
| TASK-010 | S2 | Planned | — | Assets update/concurrency (planned) | — | — |
| TASK-011 | S2 | Planned | — | Assets archive API (planned) | — | — |
| TASK-012 | S3 | Planned | — | Assets query/list/search API (planned) | — | — |
| TASK-013 | S3 | Planned | — | Map points API (planned) | — | — |
| TASK-014 | S2 | Planned | — | Nearby API (planned) | — | — |
| TASK-015 | S4 | Planned | — | Dashboard API (planned) | — | — |
| TASK-016 | S2 | Planned | — | `/config` + map presets (planned) | — | — |
| TASK-017 | S1 | Planned | — | Web shell/routing/i18n/design system (planned) | — | — |
| TASK-018 | S1 | Planned | — | Login screen (planned) | — | — |
| TASK-019 | S3 | Planned | — | Map screen (planned) | — | — |
| TASK-020 | S3 | Planned | — | Shared search/filter panel (planned) | — | — |
| TASK-021 | S3 | Planned | — | Assets list screen (planned) | — | — |
| TASK-022 | S2 | Planned | — | Asset details screen (planned) | — | — |
| TASK-023 | S2 | Planned | — | Location picker (planned) | — | — |
| TASK-024 | S2 | Planned | — | Asset register/edit form (planned) | — | — |
| TASK-025 | S2 | Planned | — | Nearby warning dialog (planned) | — | — |
| TASK-026 | S2 | Planned | — | Archive confirmation/cleanup (planned) | — | — |
| TASK-027 | S1 | Planned | — | Categories screen (planned) | — | — |
| TASK-028 | S1 | Planned | — | Users screen (planned) | — | — |
| TASK-029 | S4 | Planned | — | Dashboard screen (planned) | — | — |
| TASK-030 | S4 | Planned | — | Demo seed/reset tooling (planned) | — | — |
| TASK-031 | S0 start → S4 finish | Planned | — | Compose/proxy/backup/restore (planned) | — | — |
| TASK-032 | S4 continuous | Planned | — | E2E/security/perf/NFR suites (planned) | — | — |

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
