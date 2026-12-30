# FEAT-018 — Responsive and mobile experience: test cases

Phase: Testing · Version 1 · 2026-12-30 · Results: [ledger](../../traceability/ledger.md). Test data and rules: [test plan](../README.md).

### TC-104 — Widths from 360 to 1920

**FEAT-018.AC1** · P1 · Levels: E, P, M · SCR-003 · TASK-017

**Before:** D-ASSETS with a very long name.

**Steps**

1. Open all 12 screens at 360, 390, 768, 1280 and 1920 px.

**Variants:** both languages · light and dark · sidebar open and hidden · dialogs and sheets open

**Expected**

- No horizontal scrolling, overlap or cut-off control.

**Existing tests:** `tests/e2e/src/shell-login.spec.ts`. **Execution:** Automated.

> Criterion: Given widths from 360 px to 1920 px, then every screen is usable with no horizontal page scroll and no overlapping controls.

### TC-105 — Touch targets

**FEAT-018.AC2** · P2 · Levels: E, M · SCR-003 · TASK-017

**Before:** 390 px.

**Steps**

1. Measure every control on all screens, sheets and dialogs.

**Expected**

- At least 44 x 44 px.

**Existing tests:** `tests/e2e/src/shell-login.spec.ts`. **Execution:** Automated.

> Criterion: Given touch devices, then interactive controls have a target of at least 44×44 px.

### TC-106 — Register on a phone

**FEAT-018.AC3** · P1 · Levels: E, M · SCR-007 · TASK-019, 023, 024, 025

**Before:** A1 on a phone.

**Steps**

1. Register with location, photo and all fields.

**Variants:** Pixel emulation · Android Chrome · iPhone Safari

**Expected**

- Works to the end; the keyboard does not cover the field in use; the asset is saved.

**Existing tests:** `tests/e2e/src/assets.spec.ts`. **Execution:** Automated. The browser test runs in English only.

> Criterion: Given a phone, then an Admin can register an asset end-to-end (photo optional, map/GPS location, fields) without desktop-only controls.

### TC-107 — Supported browsers

**FEAT-018.AC4** · P1 · Levels: E, M · SCR-003 · TASK-032

**Before:** Docker stack.

**Steps**

1. Run the whole browser suite.

**Variants:** Chrome · Edge · Firefox · WebKit · Android Chrome (device) · iPhone Safari (device)

**Expected**

- The same results in all.

**Existing tests:** none. **Execution:** Automated in 4 browsers + real devices.

> Criterion: Given the supported browsers in NFR-COMP-001 (Chrome, Edge, Firefox, Safari, including mobile browsers), then all features work.

### TC-108 — Main tasks within two taps

**FEAT-018.AC5** · P2 · Levels: E, M · SCR-003 · TASK-017, 019, 021, 029

**Before:** Signed in, on the home screen.

**Steps**

1. Count the taps to: find an asset, register, dashboard, map.

**Variants:** desktop · phone, with the sidebar closed

**Expected**

- Two or fewer each.

**Existing tests:** `apps/web/src/__tests__/shell.test.tsx`. **Execution:** Automated below E; new E2E.

> Criterion: Given a first-time user, then the main tasks (find an asset, register an asset, read the dashboard, view the map) are reachable from the home navigation in at most two taps/clicks.
