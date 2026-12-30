# FEAT-013 — Nearby asset detection: test cases

Phase: Testing · Version 1 · 2026-12-30 · Results: [ledger](../../traceability/ledger.md). Test data and rules: [test plan](../README.md).

### TC-072 — Content of the nearby warning

**FEAT-013.AC1** · P1 · Levels: U, I, E · SCR-008 · TASK-014, 025

**Before:** D-NEAR; also 12 poles within 10 m.

**Steps**

1. Save a light pole at P0.

**Variants:** one match · 12 matches

**Expected**

- Number, name, category, status and distance in metres of each, nearest first; matches highlighted on the map.
- 12 matches: ten shown and "there are more" (CR-012).

**Existing tests:** `apps/api/src/__tests__/asset-reads.integration.test.ts`, `apps/web/src/__tests__/assets.test.tsx`, `packages/shared/src/__tests__/schemas.test.ts`. **Execution:** Automated below E; new E2E.

> Criterion: Given an Admin sets a location within 10 m of one or more existing non-archived assets of the same category, then a warning appears before saving listing each (number, name, category, status, distance in metres) and the matches are highlighted on the map.

### TC-073 — Choices in the nearby warning

**FEAT-013.AC2** · P1 · Levels: E · SCR-008 · TASK-025

**Before:** D-NEAR; the form is completely filled.

**Steps**

1. Open a listed asset; return.
2. Cancel and move the pin.
3. Tick the confirmation and continue.

**Expected**

- The asset opens in a new tab and the form keeps all data, photo included.
- *Continue anyway* is disabled until the tick.

**Existing tests:** `apps/web/src/__tests__/assets.test.tsx`, `tests/e2e/src/assets.spec.ts`. **Execution:** Automated. The browser test runs in English only.

> Criterion: Given the warning, then the Admin can open a listed asset (without losing the form data), continue anyway after an explicit confirmation, or cancel/adjust the pin.

### TC-074 — No warning without a match

**FEAT-013.AC3** · P1 · Levels: U, I, E · SCR-008 · TASK-014, 025

**Before:** D-NEAR.

**Steps**

1. Register a tree at P0 (only poles near).
2. Register a pole 50 m away.

**Expected**

- Saved without a warning.

**Existing tests:** `apps/api/src/__tests__/asset-reads.integration.test.ts`, `apps/web/src/__tests__/assets.test.tsx`. **Execution:** Automated below E; new E2E.

> Criterion: Given no asset **of the same category** within 10 m, then no warning appears; assets of other categories are not compared (Q-011).

### TC-075 — Boundary of 10 metres

**FEAT-013.AC4** · P1 · Levels: U, I · SCR-008 · TASK-014

**Before:** Same-category assets at 9.9, 10.0 and 10.1 m from P0.

**Steps**

1. Ask for nearby assets at P0.

**Expected**

- 9.9 and 10.0 are reported, 10.1 is not.

**Existing tests:** `apps/api/src/__tests__/asset-reads.integration.test.ts`. **Execution:** Automated.

> Criterion: Given an asset at exactly 10.0 m, then it is reported; given one at 10.1 m, it is not (boundary rule per RULE-015).

### TC-076 — Archived neighbours are ignored

**FEAT-013.AC5** · P1 · Levels: I, E · SCR-008 · TASK-014

**Before:** Only an archived pole 2 m from P0.

**Steps**

1. Register a pole at P0.

**Expected**

- No warning.

**Existing tests:** `apps/api/src/__tests__/asset-reads.integration.test.ts`. **Execution:** Automated below E; new E2E.

> Criterion: Given archived assets near the point, then they are not reported.

### TC-077 — When the check runs on edit

**FEAT-013.AC6** · P1 · Levels: I, E · SCR-008 · TASK-014, 024, 025

**Before:** Pole M2 at P0 beside another pole.

**Steps**

1. Save M2 with a changed name; then location; then category; watch the requests.

**Expected**

- No request, request, request; M2 never appears in its own warning.

**Existing tests:** `apps/api/src/__tests__/asset-reads.integration.test.ts`, `apps/web/src/__tests__/assets.test.tsx`. **Execution:** Automated below E; new E2E.

> Criterion: Given an edit that changes the location or the category, then detection runs and excludes the edited asset itself; given an edit that changes neither, then detection does not run.

### TC-078 — Nearby check at 10,000 assets

**FEAT-013.AC7** · P2 · Levels: E, P · SCR-008 · TASK-014, 032

**Before:** D-SEED-10K.

**Steps**

1. Measure from placing the pin to the result, 20 times.

**Expected**

- API p95 within 1 s; the interface stays usable.

**Existing tests:** none. **Execution:** Measurement: k6 + timing script.

> Criterion: Given 10,000 assets, then the result appears within the limit in NFR-PERF-003.

### TC-079 — Warning never blocks

**FEAT-013.AC8** · P1 · Levels: I, E, S · SCR-008 · TASK-009, 025

**Before:** D-NEAR.

**Steps**

1. Continue in spite of the warning.
2. Send the registration directly to the API.

**Expected**

- Saved normally with a number in both cases.

**Existing tests:** `apps/api/src/__tests__/assets.integration.test.ts`, `apps/web/src/__tests__/assets.test.tsx`, `tests/e2e/src/assets.spec.ts`. **Execution:** Automated. The browser test runs in English only.

> Criterion: Given the Admin continued despite a warning, then the asset is saved normally (the warning never blocks).
