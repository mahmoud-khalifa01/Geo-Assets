# FEAT-009 — View asset details: test cases

Phase: Testing · Version 1 · 2026-12-30 · Results: [ledger](../../traceability/ledger.md). Test data and rules: [test plan](../README.md).

### TC-050 — Details show everything specified

**FEAT-009.AC1** · P1 · Levels: I, E, A, L · SCR-006 · TASK-009, 022

**Before:** S01 with photo and notes.

**Steps**

1. Compare the page with SCR-006 in Arabic and English.

**Variants:** S02 without photo and notes

**Expected**

- Number, name, category, status, coordinates with 6 decimals, small map, photo, notes, date DD/MM/YYYY, created and updated by/at.
- No history section and no entity reference.

**Existing tests:** `apps/api/src/__tests__/assets.integration.test.ts`, `apps/web/src/__tests__/assets.test.tsx`. **Execution:** Automated below E; new E2E.

> Criterion: Given any user opens a non-archived asset, then they see number, name, category (in the interface language), status label, location (coordinates + a small map), image (if any), notes, registration date (DD/MM/YYYY), and created/updated metadata. No status history section exists.

### TC-051 — Actions on details by role

**FEAT-009.AC2** · P1 · Levels: E · SCR-006 · TASK-017, 022

**Before:** S01.

**Steps**

1. Open as A1 and as V1.

**Expected**

- A1: *Edit* and *Archive*. V1: neither.

**Existing tests:** `apps/web/src/__tests__/assets.test.tsx`. **Execution:** Automated below E; new E2E.

> Criterion: Given an Admin, then edit and archive actions are shown; given a Viewer, they are not.

### TC-052 — Placeholder without a photo

**FEAT-009.AC3** · P3 · Levels: E · SCR-006 · TASK-022

**Before:** S02.

**Steps**

1. Open details and marker card.

**Expected**

- A neutral placeholder or text; no broken image and no failed request.

**Existing tests:** `tests/e2e/src/assets.spec.ts`. **Execution:** Automated. The browser test runs in English only.

> Criterion: Given an asset without image, then a neutral placeholder is shown.

### TC-053 — Language switch on details

**FEAT-009.AC4** · P2 · Levels: E, A, L · SCR-006 · TASK-022

**Before:** S01 with Arabic name and English notes.

**Steps**

1. Switch the language twice.

**Expected**

- Labels, category and status change; name and notes stay; the page and scroll position are kept.

**Existing tests:** `apps/web/src/__tests__/assets.test.tsx`. **Execution:** Automated below E; new E2E.

> Criterion: Given the interface language is switched, then labels, category and status names change language while name and notes stay as entered.

### TC-139 — Notes are visible to a Viewer

**FEAT-009.AC5** · P2 · Levels: I, E · SCR-006 · TASK-009, 022

**Before:** S01 with notes.

**Steps**

1. Open as V1; read through the API as V1.

**Expected**

- The full notes are shown.

**Existing tests:** `apps/api/src/__tests__/assets.integration.test.ts`, `apps/web/src/__tests__/assets.test.tsx`. **Execution:** Automated below E; new E2E.

> Criterion: Given any user permitted to view the asset, then notes are visible to them (RULE-017).

### TC-044 — Archived or missing asset is not found

**FEAT-009.AC6** · P1 · Levels: I, E, S · SCR-006, SCR-014 · TASK-009, 011, 022

**Before:** S04 archived; a random id.

**Steps**

1. Open details, edit and image address of both, as A1 and V1.
2. Send the same reads through the API.

**Variants:** malformed id

**Expected**

- *Not found* page with a way back; API 404 with the same body for archived and missing.

**Existing tests:** `apps/api/src/__tests__/asset-reads.integration.test.ts`, `apps/api/src/__tests__/assets.integration.test.ts`, `apps/web/src/__tests__/assets.test.tsx`. **Execution:** Automated below E; new E2E.

> Criterion: Given an archived asset, when any user tries to open its details, then it is not shown (FEAT-007 AC2).
