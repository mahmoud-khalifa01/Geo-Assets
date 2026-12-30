# FEAT-006 — Edit asset: test cases

Phase: Testing · Version 1 · 2026-12-30 · Results: [ledger](../../traceability/ledger.md). Test data and rules: [test plan](../README.md).

### TC-034 — Edit every field

**FEAT-006.AC1** · P1 · Levels: I, E · SCR-007 · TASK-010, 024

**Before:** S01 with photo.

**Steps**

1. Change name, category, status, notes, photo and location; save.
2. Change one field only; save.

**Expected**

- Details show the new values, updated by A1 with the new time; created by/at unchanged.
- The second save sends and changes that field only.

**Existing tests:** `apps/api/src/__tests__/assets-update.integration.test.ts`, `apps/web/src/__tests__/assets.test.tsx`, `tests/e2e/src/assets.spec.ts`. **Execution:** Automated. The browser test runs in English only.

> Criterion: Given an existing non-archived asset, when an Admin edits name, category, status, notes, image or location and saves, then changes are stored with updated-by/at (RULE-018).

### TC-035 — Number and registration date cannot be edited

**FEAT-006.AC2** · P2 · Levels: I, E · SCR-006, SCR-007 · TASK-010, 024

**Before:** S01.

**Steps**

1. Open the edit form.
2. Send `number` and `registeredAt` with PATCH.

**Expected**

- Shown read-only; the API refuses them; both values stay.

**Existing tests:** `apps/api/src/__tests__/assets-update.integration.test.ts`, `apps/web/src/__tests__/assets.test.tsx`. **Execution:** Automated below E; new E2E.

> Criterion: Given the edit form, then asset number and registration date are shown read-only.

### TC-036 — Category change keeps the number

**FEAT-006.AC3** · P1 · Levels: I · SCR-007 · TASK-010

**Before:** S01.

**Steps**

1. Change the category and save.

**Expected**

- Same number; counts by category move by one.

**Existing tests:** `apps/api/src/__tests__/assets-update.integration.test.ts`. **Execution:** Automated.

> Criterion: Given a category change, when saved, then the asset keeps its original number (RULE-029).

### TC-037 — Status change keeps no history

**FEAT-006.AC4** · P2 · Levels: I · SCR-007 · TASK-010

**Before:** S01.

**Steps**

1. Change the status twice.
2. Look at details, contract and database tables.

**Expected**

- Only the current status exists; no history section, endpoint or table.

**Existing tests:** `apps/api/src/__tests__/assets-update.integration.test.ts`. **Execution:** Automated.

> Criterion: Given a status change, when saved, then the current status is updated; no status history is recorded or shown (Q-005).

### TC-038 — Nearby check on edit

**FEAT-006.AC5** · P1 · Levels: E · SCR-007, SCR-008 · TASK-010, 014, 024, 025

**Before:** D-NEAR; asset M1 100 m away from P0.

**Steps**

1. Move M1 to P0.
2. Change only the category of an asset standing at P0 to light poles.
3. Change only the name.

**Expected**

- Warning in 1 and 2, never listing the edited asset; no check request in 3.
- The old location is stored nowhere.

**Existing tests:** `apps/api/src/__tests__/assets-update.integration.test.ts`, `apps/web/src/__tests__/assets.test.tsx`. **Execution:** Automated below E; new E2E.

> Criterion: Given a location or category change, when saved, then nearby detection runs excluding the asset itself (FEAT-013); given a location change, the old location is replaced and not kept (RULE-010); given neither changes, detection does not run.

### TC-039 — Remove or replace the photo

**FEAT-006.AC6** · P1 · Levels: I, E · SCR-007 · TASK-008, 010, 024

**Before:** S01 with photo; its image address noted.

**Steps**

1. Remove the photo and save; open the old address.
2. Add a new one, then replace it.

**Expected**

- Placeholder shown; old address answers 404 and the stored objects are gone.
- After replacement only the new photo is served.

**Existing tests:** `apps/api/src/__tests__/assets-update.integration.test.ts`, `apps/api/src/__tests__/uploads.integration.test.ts`, `tests/e2e/src/assets.spec.ts`. **Execution:** Automated. The browser test runs in English only.

> Criterion: Given an Admin removes the image, when saved, then the asset has no image and the file is no longer reachable by URL.

### TC-040 — Viewer cannot edit

**FEAT-006.AC7** · P1 · Levels: I, E, S · SCR-006, SCR-007 · TASK-005, 017, 024

**Before:** V1; S01.

**Steps**

1. Open `/assets/{id}/edit`.
2. Send PATCH with a valid CSRF token.

**Expected**

- *Forbidden* page; 403; S01 unchanged.

**Existing tests:** `apps/api/src/__tests__/authorization.integration.test.ts`, `apps/web/src/__tests__/shell.test.tsx`, `tests/e2e/src/admin.spec.ts`. **Execution:** Automated. The browser test runs in English only.

> Criterion: Given a Viewer, when they attempt to open the edit form or submit an edit, then access is denied (FEAT-002).

### TC-041 — Stale edit is not saved

**FEAT-006.AC8** · P1 · Levels: I, E · SCR-007 · TASK-010, 024

**Before:** A1 and A2 have S01 open in the edit form.

**Steps**

1. A1 changes the name and saves; A2 changes the status and saves.
2. A2 chooses *Reload* and saves again.
3. Send two PATCH requests with the same version at the same moment.

**Expected**

- A2 sees "changed by someone else", keeps the typed values, nothing is overwritten.
- After the reload the save works; of the simultaneous requests one gets 409 `ASSET_VERSION_CONFLICT`.

**Existing tests:** `apps/api/src/__tests__/assets-update.integration.test.ts`, `apps/web/src/__tests__/assets.test.tsx`, `tests/e2e/src/assets.spec.ts`. **Execution:** Automated. The browser test runs in English only.

> Criterion: Given two Admins editing the same asset, when the second saves after the first, then the second is warned that the asset changed and must reload before saving (no silent overwrite, RULE-031).

### TC-142 — Edit to a place outside the Kingdom

**FEAT-006.AC9** · P1 · Levels: I, E · SCR-007 · TASK-010, 023, 024

**Before:** S01; D-POINTS.

**Steps**

1. Move the pin to each outside point of TC-141 and save; also through the API.

**Expected**

- Refused with the same message; the previous location remains.

**Existing tests:** `apps/api/src/__tests__/assets-update.integration.test.ts`, `packages/shared/src/__tests__/geo.test.ts`. **Execution:** Automated below E; new E2E.

> Criterion: Given a location outside Saudi Arabia, when saved, then the change is rejected and the previous location remains (RULE-010).

### TC-143 — Length limits on edit

**FEAT-006.AC10** · P2 · Levels: I, E · SCR-007 · TASK-010, 024

**Before:** S01.

**Steps**

1. Repeat the variants of TC-140 on the edit form and with PATCH.

**Expected**

- As TC-140; S01 is unchanged after a refusal.

**Existing tests:** `apps/api/src/__tests__/assets-update.integration.test.ts`. **Execution:** Automated below E; new E2E.

> Criterion: Given a name longer than 100 characters or notes longer than 1,000 characters, when saved, then inline validation rejects the change (RULE-030).
