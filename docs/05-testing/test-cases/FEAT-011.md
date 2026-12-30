# FEAT-011 — Asset information on map selection: test cases

Phase: Testing · Version 1 · 2026-12-30 · Results: [ledger](../../traceability/ledger.md). Test data and rules: [test plan](../README.md).

### TC-061 — Marker card

**FEAT-011.AC1** · P1 · Levels: I, E · SCR-004 · TASK-019

**Before:** S01 with photo, S02 without.

**Steps**

1. Select each marker; open *View details*.

**Expected**

- Number, name, category, status, thumbnail or none; details of the same asset open.

**Existing tests:** `tests/e2e/src/assets.spec.ts`. **Execution:** Automated; new I. The browser test runs in English only.

> Criterion: Given a marker, when a user selects it, then a card shows number, name, category, status, thumbnail (if any) and a *View details* link (FEAT-009).

### TC-062 — Selecting a cluster

**FEAT-011.AC2** · P2 · Levels: E · SCR-004 · TASK-019

**Before:** D-SEED-10K.

**Steps**

1. Select a cluster.

**Expected**

- The map zooms in until it splits.

**Existing tests:** `tests/e2e/src/assets.spec.ts`. **Execution:** Automated. The browser test runs in English only.

> Criterion: Given a cluster, when selected, then the map zooms into it.

### TC-063 — Card actions by role

**FEAT-011.AC3** · P2 · Levels: E · SCR-004 · TASK-019

**Before:** S01.

**Steps**

1. Select S01 as A1 and as V1.

**Expected**

- *Edit* only for A1.

**Existing tests:** `tests/e2e/src/admin.spec.ts`, `tests/e2e/src/assets.spec.ts`. **Execution:** Automated. The browser test runs in English only.

> Criterion: Given an Admin, then the card also offers *Edit*; given a Viewer, it does not.

### TC-064 — Changing and closing the card

**FEAT-011.AC4** · P2 · Levels: E, M · SCR-004 · TASK-019

**Before:** Two markers.

**Steps**

1. Select one, then the other, then the background; also Escape.

**Variants:** touch

**Expected**

- The card shows the second asset, then closes.

**Existing tests:** `tests/e2e/src/assets.spec.ts`. **Execution:** Automated. The browser test runs in English only.

> Criterion: Given a card is open, when the user selects another marker or taps the map background, then the card changes or closes accordingly.
