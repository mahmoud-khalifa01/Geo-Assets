# FEAT-014 — Search and filter: test cases

Phase: Testing · Version 1 · 2026-12-30 · Results: [ledger](../../traceability/ledger.md). Test data and rules: [test plan](../README.md).

### TC-080 — Search

**FEAT-014.AC1** · P1 · Levels: U, I, E, L · SCR-004 · TASK-012, 020

**Before:** D-SEARCH.

**Steps**

1. Search for each variant.

**Variants:** part of a name · number `GA-00000012` and `12` · `احمد` finds `أحمد` · `مدرسه` finds `مدرسة` · `مصطفي` finds `مصطفى` · with and without diacritics and tatweel · `POLE` finds `pole` · a word that is only in notes · `%`, `_`, `'` · 100 and 101 characters

**Expected**

- The expected assets only; the notes word finds nothing; special characters are plain text.

**Existing tests:** `apps/api/src/__tests__/asset-reads.integration.test.ts`, `apps/web/src/__tests__/assets.test.tsx`, `tests/e2e/src/assets.spec.ts`. **Execution:** Automated. The browser test runs in English only.

> Criterion: Given a text query, then assets whose **name or number** contain it are matched (Arabic normalisation per RULE-022). Notes are not searched.

### TC-081 — Filters combine with AND

**FEAT-014.AC2** · P1 · Levels: I, E · SCR-004 · TASK-012, 020

**Before:** D-SEED-10K with counts taken from the database.

**Steps**

1. Combine text, two categories, two statuses and a date range.

**Variants:** only from; only to; same day · asset registered 23:59 and 00:01 Riyadh time · from after to

**Expected**

- The total equals the database count; both days are included in Riyadh time; the wrong order gets a message.

**Existing tests:** `apps/api/src/__tests__/asset-reads.integration.test.ts`, `apps/web/src/__tests__/assets.test.tsx`, `packages/shared/src/__tests__/schemas.test.ts`, `tests/e2e/src/assets.spec.ts`. **Execution:** Automated. The browser test runs in English only.

> Criterion: Given filters for category, status and registration date range, then only assets satisfying all selected filters and the text query are returned (AND).

### TC-082 — List and map show the same result

**FEAT-014.AC3** · P1 · Levels: E · SCR-004, SCR-005 · TASK-012, 013, 019, 020, 021

**Before:** D-SEED-10K.

**Steps**

1. Set five different filters; compare total and numbers.

**Expected**

- Identical on both; the count is updated each time.

**Existing tests:** `apps/api/src/__tests__/asset-reads.integration.test.ts`, `apps/web/src/__tests__/shell.test.tsx`, `tests/e2e/src/assets.spec.ts`. **Execution:** Automated. The browser test runs in English only.

> Criterion: Given any change in search/filter, then the list and the map show the same result set, with a result count.

### TC-083 — Clear filters

**FEAT-014.AC4** · P2 · Levels: E · SCR-004 · TASK-020

**Before:** All filters set.

**Steps**

1. Choose *Clear filters*.

**Variants:** list · map · phone sheet

**Expected**

- Text, category, status, dates and the address are empty; all active assets are shown.

**Existing tests:** `apps/web/src/__tests__/assets.test.tsx`, `tests/e2e/src/assets.spec.ts`. **Execution:** Automated. The browser test runs in English only.

> Criterion: Given *Clear filters*, then all criteria reset and all non-archived assets show.

### TC-084 — No match

**FEAT-014.AC5** · P2 · Levels: E · SCR-004 · TASK-020

**Steps**

1. Search for `zzzz`.

**Variants:** list · map

**Expected**

- Friendly text and *Clear filters*, which works.

**Existing tests:** `apps/web/src/__tests__/assets.test.tsx`. **Execution:** Automated below E; new E2E.

> Criterion: Given no match, then a friendly empty state is shown with a clear-filters action.

### TC-085 — Filters on a phone

**FEAT-014.AC6** · P1 · Levels: E, M · SCR-004 · TASK-020

**Before:** 360 px.

**Steps**

1. Open the filters, choose, close without applying; then apply.

**Expected**

- Full-width sheet; nothing changes before *Apply*; afterwards the same screen with the result and the number of filters.

**Existing tests:** `apps/web/src/__tests__/assets.test.tsx`. **Execution:** Automated below E; new E2E.

> Criterion: Given the filter panel on mobile, then it opens as a full-width panel and keeps the map or list visible after applying.
