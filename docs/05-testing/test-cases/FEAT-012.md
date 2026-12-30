# FEAT-012 — Location picker (map and GPS): test cases

Phase: Testing · Version 1 · 2026-12-30 · Results: [ledger](../../traceability/ledger.md). Test data and rules: [test plan](../README.md).

### TC-065 — Place a pin

**FEAT-012.AC1** · P1 · Levels: E, M · SCR-007 · TASK-023

**Before:** A1 on the form.

**Steps**

1. Select a point, then another.

**Variants:** mouse · touch

**Expected**

- One pin, moved to the second point; latitude and longitude with 6 decimals.

**Existing tests:** `tests/e2e/src/assets.spec.ts`. **Execution:** Automated. The browser test runs in English only.

> Criterion: Given the location field, when the Admin clicks/taps the map, then a single pin is placed (or moved) there and latitude/longitude are shown (WGS84, 6 decimals).

### TC-066 — Drag the pin

**FEAT-012.AC2** · P2 · Levels: E · SCR-007 · TASK-023

**Before:** Pin placed.

**Steps**

1. Drag the pin.

**Expected**

- The coordinates change to the new place and are saved.

**Existing tests:** `tests/e2e/src/assets.spec.ts`. **Execution:** Automated. The browser test runs in English only.

> Criterion: Given a placed pin, when the Admin drags it, then the coordinates update.

### TC-067 — Use my location, allowed

**FEAT-012.AC3** · P1 · Levels: E, M · SCR-007 · TASK-023

**Before:** Position set to P0.

**Steps**

1. Choose *Use my location*; then move the pin.

**Variants:** Android Chrome · iPhone Safari

**Expected**

- Pin at the position and map centred; it can still be moved.

**Existing tests:** `tests/e2e/src/platform.spec.ts`. **Execution:** Automated. The browser test runs in English only.

> Criterion: Given the Admin taps *Use my location*, when the browser grants permission, then the pin is placed at the device position and the map centres on it; the Admin can still adjust it.

### TC-068 — Use my location, not available

**FEAT-012.AC4** · P2 · Levels: I, E, S · SCR-007 · TASK-023

**Before:** A1 on the form.

**Steps**

1. Choose *Use my location* with each variant, then place the pin by hand and save.

**Variants:** permission denied · no position · no answer for 15 s

**Expected**

- A message explains it; the button is usable again; the manual pin is saved.

**Existing tests:** `tests/e2e/src/assets.spec.ts`. **Execution:** Automated; new I. The browser test runs in English only.

> Criterion: Given permission is denied or no position is available, then a message explains it and manual placement still works.

### TC-069 — Pin outside the Kingdom

**FEAT-012.AC5** · P1 · Levels: I, E · SCR-007 · TASK-016, 023, 024

**Before:** A1; D-POINTS.

**Steps**

1. Place the pin at each outside point of TC-141.
2. Move it inside.

**Expected**

- Error at once and *Save* refused; the error goes away inside.

**Existing tests:** `packages/shared/src/__tests__/geo.test.ts`, `tests/e2e/src/assets.spec.ts`. **Execution:** Automated; new I. The browser test runs in English only.

> Criterion: Given a pin outside the Kingdom of Saudi Arabia, then it is rejected with a clear error and cannot be saved (RULE-010).

### TC-070 — No pin

**FEAT-012.AC6** · P2 · Levels: E · SCR-007 · TASK-023, 024

**Before:** A1.

**Steps**

1. Fill everything but the location; save.

**Expected**

- Inline message at the location; nothing created.

**Existing tests:** `apps/web/src/__tests__/assets.test.tsx`, `tests/e2e/src/assets.spec.ts`. **Execution:** Automated. The browser test runs in English only.

> Criterion: Given no pin has been placed, when the Admin tries to save, then the form is rejected (RULE-007).

### TC-071 — Choosing a place starts the nearby check

**FEAT-012.AC7** · P1 · Levels: E · SCR-007, SCR-008 · TASK-023, 025

**Before:** D-NEAR.

**Steps**

1. Choose the category, then place the pin at P0; then in the other order.

**Expected**

- A hint appears in both orders before saving; it goes away when the pin moves 50 m.

**Existing tests:** `tests/e2e/src/assets.spec.ts`. **Execution:** Automated. The browser test runs in English only.

> Criterion: Given a location is chosen, then FEAT-013 evaluates nearby assets.
