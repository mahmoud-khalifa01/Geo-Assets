# FEAT-015 — Assets list: test cases

Phase: Testing · Version 1 · 2026-12-30 · Results: [ledger](../../traceability/ledger.md). Test data and rules: [test plan](../README.md).

### TC-086 — Paging and default order

**FEAT-015.AC1** · P1 · Levels: E · SCR-005 · TASK-012, 021

**Before:** D-SEED-10K.

**Steps**

1. Open the list; go to page 2 and the last page; choose 50 and 100.

**Variants:** page 0 and `pageSize=30` in the address

**Expected**

- 25 rows, newest first; no repeats or gaps between pages; wrong values fall back or are refused without a crash.

**Existing tests:** `apps/api/src/__tests__/asset-reads.integration.test.ts`, `apps/web/src/__tests__/assets.test.tsx`. **Execution:** Automated below E; new E2E.

> Criterion: Given a user opens the list, then non-archived assets appear paginated (25 per page, selectable 25/50/100), newest registration first.

### TC-087 — Sorting

**FEAT-015.AC2** · P2 · Levels: I, E · SCR-005 · TASK-012, 021

**Before:** D-ASSETS in Arabic and English.

**Steps**

1. Sort by each of the five columns in both directions.

**Variants:** Arabic interface: category by Arabic name

**Expected**

- Correct order across pages; the header shows the direction.

**Existing tests:** `apps/api/src/__tests__/asset-reads.integration.test.ts`, `apps/web/src/__tests__/assets.test.tsx`. **Execution:** Automated below E; new E2E.

> Criterion: Given column headers, then the list can be sorted by number, name, category, status and registration date.

### TC-088 — List with filters

**FEAT-015.AC3** · P2 · Levels: E · SCR-005 · TASK-012, 021

**Before:** D-SEED-10K.

**Steps**

1. Filter, sort and page together.

**Expected**

- The total and all pages respect the filter.

**Existing tests:** `apps/api/src/__tests__/asset-reads.integration.test.ts`, `apps/web/src/__tests__/assets.test.tsx`. **Execution:** Automated below E; new E2E.

> Criterion: Given filters from FEAT-014, then the list respects them and shows the total count.

### TC-089 — Open an asset from the list

**FEAT-015.AC4** · P2 · Levels: E, M · SCR-005 · TASK-021

**Before:** D-ASSETS.

**Steps**

1. Select a row; go back.
2. Repeat at 360 px.

**Expected**

- Details open; back returns to the same page and filter; the phone shows cards, not a table.

**Existing tests:** `apps/web/src/__tests__/assets.test.tsx`. **Execution:** Automated below E; new E2E.

> Criterion: Given a row or card is selected, then asset details open (FEAT-009); on a phone each asset is a card, not a wide table.

### TC-090 — List speed at 10,000 assets

**FEAT-015.AC5** · P2 · Levels: E, P · SCR-005 · TASK-012, 021, 032

**Before:** D-SEED-10K.

**Steps**

1. Measure paging, sorting and filtering, 20 times each.

**Expected**

- Result on screen within 2 s p95.

**Existing tests:** none. **Execution:** Measurement: timing script.

> Criterion: Given 10,000 assets, then paging, sorting and filtering stay within NFR-PERF-002.

### TC-144 — Archived assets never in the list

**FEAT-015.AC6** · P1 · Levels: I, E · SCR-005 · TASK-012, 021

**Before:** S04 archived.

**Steps**

1. Search by its number; go through all pages, sorts and filters.

**Expected**

- S04 never appears and is not counted.

**Existing tests:** `apps/api/src/__tests__/asset-reads.integration.test.ts`. **Execution:** Automated below E; new E2E.

> Criterion: Given archived assets exist, then they never appear in the list.
