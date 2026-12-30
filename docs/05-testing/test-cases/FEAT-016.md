# FEAT-016 — Dashboard: test cases

Phase: Testing · Version 1 · 2026-12-30 · Results: [ledger](../../traceability/ledger.md). Test data and rules: [test plan](../README.md).

### TC-091 — Total on the dashboard

**FEAT-016.AC1** · P1 · Levels: I, E · SCR-013 · TASK-015, 029

**Before:** D-ASSETS.

**Steps**

1. Open as A1 and V1; compare with the list total.

**Variants:** D-EMPTY

**Expected**

- Same number everywhere; an empty system shows 0.

**Existing tests:** `apps/api/src/__tests__/asset-reads.integration.test.ts`, `apps/web/src/__tests__/admin.test.tsx`. **Execution:** Automated below E; new E2E.

> Criterion: Given an Admin or a Viewer opens the dashboard, then they see the total number of non-archived assets.

### TC-092 — Counts by category

**FEAT-016.AC2** · P1 · Levels: U, E · SCR-013 · TASK-015, 029

**Before:** Active category with no asset; inactive category with assets; inactive one without.

**Steps**

1. Compare with the database.

**Expected**

- The first shows 0, the second its count and "inactive"; the third is not shown; names follow the language.

**Existing tests:** `apps/api/src/__tests__/asset-reads.integration.test.ts`, `apps/web/src/__tests__/admin.test.tsx`. **Execution:** Automated below E; new E2E.

> Criterion: Given categories with assets, then counts by category are shown (active categories with zero assets included).

### TC-093 — Counts by status

**FEAT-016.AC3** · P1 · Levels: U, E · SCR-013 · TASK-015, 029

**Before:** No out-of-service asset.

**Steps**

1. Open the dashboard.

**Expected**

- All three statuses; the missing one shows 0.

**Existing tests:** `apps/api/src/__tests__/asset-reads.integration.test.ts`, `apps/web/src/__tests__/admin.test.tsx`. **Execution:** Automated below E; new E2E.

> Criterion: Given the three statuses, then counts by status are shown for all three, including zeros.

### TC-094 — The sums add up

**FEAT-016.AC4** · P1 · Levels: U, E · SCR-013 · TASK-015, 029

**Before:** D-SEED-10K with archived and out-of-service assets.

**Steps**

1. Add the categories and the statuses.

**Expected**

- Each sum equals the total; archived excluded, out of service included.

**Existing tests:** `apps/api/src/__tests__/asset-reads.integration.test.ts`. **Execution:** Automated below E; new E2E.

> Criterion: Given archived assets, then they are excluded; the sum by category and the sum by status each equal the total. Out-of-service assets are included.

### TC-095 — Counts follow changes

**FEAT-016.AC5** · P1 · Levels: I, E · SCR-013 · TASK-015, 029

**Before:** Dashboard open.

**Steps**

1. Register, change status and category, archive; reload after each.

**Expected**

- The right numbers change by one each time.

**Existing tests:** `apps/api/src/__tests__/asset-reads.integration.test.ts`, `tests/e2e/src/assets.spec.ts`. **Execution:** Automated. The browser test runs in English only.

> Criterion: Given an asset is registered, changed or archived, when the dashboard is reloaded, then the new counts are shown.

### TC-096 — Dashboard for a Viewer

**FEAT-016.AC6** · P2 · Levels: E · SCR-013 · TASK-015, 017, 029

**Before:** V1.

**Steps**

1. Open the dashboard; follow each link.

**Expected**

- Read-only; no management control; links open the filtered list.

**Existing tests:** `apps/web/src/__tests__/admin.test.tsx`, `apps/web/src/__tests__/shell.test.tsx`, `tests/e2e/src/admin.spec.ts`. **Execution:** Automated. The browser test runs in English only.

> Criterion: Given a Viewer, then the dashboard is available read-only with management controls hidden (FEAT-002 AC3).

### TC-097 — Dashboard speed and phone layout

**FEAT-016.AC7** · P2 · Levels: E, P, M · SCR-013 · TASK-029, 032

**Before:** D-SEED-10K.

**Steps**

1. Measure loading, 20 times.
2. Open at 360 px in both languages.

**Expected**

- Within 3 s on the desktop; numbers readable, no side scrolling.

**Existing tests:** none. **Execution:** Automated below E; new E2E.

> Criterion: Given the dashboard loads, then it follows NFR-PERF-004 and is readable on mobile.
