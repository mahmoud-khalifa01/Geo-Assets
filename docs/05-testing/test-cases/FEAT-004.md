# FEAT-004 — Manage asset categories: test cases

Phase: Testing · Version 1 · 2026-12-30 · Results: [ledger](../../traceability/ledger.md). Test data and rules: [test plan](../README.md).

### TC-019 — Create a bilingual category

**FEAT-004.AC1** · P1 · Levels: I, E, L · SCR-011 · TASK-007, 027

**Before:** A1 on `/admin/categories`.

**Steps**

1. Create a category with both names.
2. Open the asset form in Arabic and in English.
3. Repeat with each invalid variant.

**Variants:** Names of 1 and 80 characters · 81 characters · Arabic name missing; English name missing · only spaces

**Expected**

- The category is active, offered in the form, and shown in the interface language.
- Invalid: a message at the field, nothing created.

**Existing tests:** `apps/api/src/__tests__/categories.integration.test.ts`, `apps/web/src/__tests__/admin.test.tsx`, `tests/e2e/src/admin.spec.ts`. **Execution:** Automated. The browser test runs in English only.

> Criterion: Given an Admin, when they create a category with mandatory Arabic name and English name, then it is available for new assets and shown in the interface language.

### TC-020 — Duplicate category names are named

**FEAT-004.AC2** · P1 · Levels: I, E · SCR-011 · TASK-007, 027

**Before:** `أشجار` / `Trees` exists.

**Steps**

1. Save a category with the variant.
2. Edit another category to the variant.

**Variants:** Same Arabic, new English · New Arabic, same English · `TREES` · name with spaces around it · name of an inactive category · Arabic text equal to another category's English name

**Expected**

- `DUPLICATE_NAME_AR` or `DUPLICATE_NAME_EN` shown at the right field.
- The last variant is accepted: uniqueness is per language.

**Existing tests:** `apps/api/src/__tests__/categories.integration.test.ts`, `apps/web/src/__tests__/admin.test.tsx`, `tests/e2e/src/admin.spec.ts`. **Execution:** Automated. The browser test runs in English only.

> Criterion: Given an existing Arabic or English category name, when an Admin saves a category that duplicates that name in the same language, then the change is rejected with a message naming the duplicated field.

### TC-021 — Edit category names

**FEAT-004.AC3** · P2 · Levels: I, E, S · SCR-011 · TASK-007, 027

**Before:** Category used by an asset.

**Steps**

1. Change both names.
2. Open the asset, the filters and the dashboard in both languages.

**Expected**

- New names everywhere after loading; no code field in form, list or API.

**Existing tests:** `apps/api/src/__tests__/categories.integration.test.ts`, `tests/e2e/src/admin.spec.ts`. **Execution:** Automated. The browser test runs in English only.

> Criterion: Given a category, when an Admin edits its Arabic and/or English name, then it is saved and shown in the interface language on next load; there is no code field.

### TC-022 — Delete an unused category

**FEAT-004.AC4** · P2 · Levels: I, E · SCR-011 · TASK-007, 027

**Before:** Category without assets.

**Steps**

1. Choose *Delete*, then *Cancel*.
2. Choose *Delete* and confirm.

**Expected**

- Cancel changes nothing; after confirmation it is gone from list, form and filters.
- A `category_delete` event is logged.

**Existing tests:** `apps/api/src/__tests__/categories.integration.test.ts`, `apps/web/src/__tests__/admin.test.tsx`, `tests/e2e/src/admin.spec.ts`. **Execution:** Automated. The browser test runs in English only.

> Criterion: Given a category used by no asset, when an Admin deletes it and confirms, then it is removed.

### TC-023 — Used category cannot be deleted

**FEAT-004.AC5** · P1 · Levels: I, E · SCR-011 · TASK-007, 011, 027

**Before:** Category K1 used by an active asset; K2 only by an archived one.

**Steps**

1. Try to delete K1 and K2.
2. Accept the offered deactivation.

**Expected**

- 409 `CATEGORY_IN_USE` with an offer to deactivate; deactivation succeeds; assets keep the category.

**Existing tests:** `apps/api/src/__tests__/categories.integration.test.ts`, `apps/web/src/__tests__/admin.test.tsx`, `tests/e2e/src/admin.spec.ts`. **Execution:** Automated. The browser test runs in English only.

> Criterion: Given a category used by any asset (archived assets included), when an Admin tries to delete it, then deletion is refused with a message offering deactivation; deactivating succeeds.

### TC-024 — Inactive category is not offered

**FEAT-004.AC6** · P1 · Levels: E · SCR-011 · TASK-007, 024, 027

**Before:** Inactive category K3 with asset S05.

**Steps**

1. Open the registration form.
2. Edit an asset of another category.
3. Edit S05 without touching the category and save.
4. Send K3 through the API for a new asset.

**Expected**

- K3 is not offered in 1 and 2.
- S05 shows K3 marked inactive and saves.
- API: `CATEGORY_INACTIVE`.

**Existing tests:** `apps/web/src/__tests__/assets.test.tsx`, `packages/shared/src/__tests__/categories.test.ts`. **Execution:** Automated below E; new E2E.

> Criterion: Given an inactive category, when an Admin registers or re-categorises an asset, then the category is not offered; existing assets keep and display it.

### TC-025 — Viewer reads category names only

**FEAT-004.AC7** · P2 · Levels: E · SCR-011 · TASK-017, 027

**Before:** V1 signed in.

**Steps**

1. Open details, filters and dashboard.
2. Open `/admin/categories`.

**Expected**

- Names in the interface language; the admin page answers *Forbidden*.

**Existing tests:** `tests/e2e/src/admin.spec.ts`. **Execution:** Automated. The browser test runs in English only.

> Criterion: Given a Viewer, when they view category names in asset details or filters, then they are read-only; no category management controls are shown.
