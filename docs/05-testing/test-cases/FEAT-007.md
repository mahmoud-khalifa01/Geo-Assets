# FEAT-007 — Archive asset (soft delete): test cases

Phase: Testing · Version 1 · 2026-12-30 · Results: [ledger](../../traceability/ledger.md). Test data and rules: [test plan](../README.md).

### TC-042 — Archive an asset

**FEAT-007.AC1** · P1 · Levels: E · SCR-009 · TASK-011, 026

**Before:** S01; D-NEAR with S01 at P0; counts noted.

**Steps**

1. Choose *Archive*, read the dialog, cancel; then archive and confirm.
2. Look in list, map, search by number, dashboard and the nearby check at P0.

**Expected**

- The dialog names number and name and says it cannot be undone; cancel changes nothing.
- Afterwards S01 is in none of the five places; counts -1.

**Existing tests:** `apps/api/src/__tests__/asset-reads.integration.test.ts`, `apps/web/src/__tests__/assets.test.tsx`, `tests/e2e/src/assets.spec.ts`. **Execution:** Automated. The browser test runs in English only.

> Criterion: Given a non-archived asset, when an Admin archives it and confirms in a dialog that names the asset, then it is soft-deleted and disappears from list, map, search, dashboard indicators and nearby detection.

### TC-043 — No way to see or restore archived assets

**FEAT-007.AC2** · P1 · Levels: I, E, S · SCR-003, SCR-006, SCR-009, SCR-014 · TASK-009, 011, 026

**Before:** S04 archived.

**Steps**

1. Search menus, filters, addresses such as `/assets/archived`, `/assets?archived=true` and the contract.
2. Send PATCH and DELETE for S04.

**Expected**

- Nothing offers or leaks archived assets; unknown parameters have no effect; writes answer 404.

**Existing tests:** `apps/api/src/__tests__/assets.integration.test.ts`, `apps/web/src/__tests__/assets.test.tsx`. **Execution:** Automated below E; new E2E.

> Criterion: Given an archived asset, then no screen or action is provided to view, manage or restore it (Q-004); archived assets are treated as not found in normal read endpoints.

### TC-045 — Archived numbers are not reused

**FEAT-007.AC3** · P1 · Levels: I · – · TASK-009, 011

**Before:** Newest asset has number N.

**Steps**

1. Archive it; register a new asset of the same category.

**Expected**

- The new number is greater than N.

**Existing tests:** `apps/api/src/__tests__/asset-reads.integration.test.ts`, `apps/api/src/__tests__/assets.integration.test.ts`. **Execution:** Automated.

> Criterion: Given an archived asset, when a new asset is registered in the same category, then the archived asset's number is not reused (RULE-005).

### TC-046 — Viewer cannot archive

**FEAT-007.AC4** · P1 · Levels: I, E, S · SCR-003, SCR-006 · TASK-005, 011, 026

**Before:** V1; S01.

**Steps**

1. Look for the action; send DELETE with a valid CSRF token.

**Expected**

- No control; 403; S01 stays active.

**Existing tests:** `apps/api/src/__tests__/asset-reads.integration.test.ts`, `apps/api/src/__tests__/authorization.integration.test.ts`. **Execution:** Automated below E; new E2E.

> Criterion: Given a Viewer, when they try to archive an asset (UI or API), then access is denied.

### TC-137 — Out-of-service assets stay visible

**FEAT-007.AC5** · P1 · Levels: E · – · TASK-010, 019, 029

**Before:** S03 out of service.

**Steps**

1. Look in list, map (no filter) and dashboard.

**Expected**

- Present in all three with its own symbol and counted.

**Existing tests:** `apps/api/src/__tests__/assets-update.integration.test.ts`. **Execution:** Automated below E; new E2E.

> Criterion: Given an out-of-service asset, when it is not archived, then it remains visible among active data on list, map and dashboard (RULE-011, RULE-020).

### TC-138 — Archived asset blocks deletion of its category

**FEAT-007.AC6** · P2 · Levels: I, E · – · TASK-007, 011, 027

**Before:** Category K2 used only by an archived asset.

**Steps**

1. Try to delete K2 in the UI and through the API.

**Expected**

- Refused with 409 `CATEGORY_IN_USE`; the list shows a count above zero.

**Existing tests:** `apps/api/src/__tests__/asset-reads.integration.test.ts`, `apps/api/src/__tests__/categories.integration.test.ts`, `apps/web/src/__tests__/admin.test.tsx`, `tests/e2e/src/admin.spec.ts`. **Execution:** Automated. The browser test runs in English only.

> Criterion: Given an archived asset linked to a category, when an Admin tries to delete that category, then deletion is refused (RULE-014).
