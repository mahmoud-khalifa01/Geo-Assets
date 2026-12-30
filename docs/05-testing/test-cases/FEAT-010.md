# FEAT-010 — Map of all assets with status symbology: test cases

Phase: Testing · Version 1 · 2026-12-30 · Results: [ledger](../../traceability/ledger.md). Test data and rules: [test plan](../README.md).

### TC-054 — Map shows all assets, framed on the Kingdom

**FEAT-010.AC1** · P1 · Levels: E · SCR-004 · TASK-013, 019

**Before:** D-SEED-10K; first visit in this browser.

**Steps**

1. Sign in and look at the map; compare the total with the list.

**Variants:** desktop · 360 px

**Expected**

- The whole Kingdom is in view; the cluster counts add up to the total; credit of the map provider is visible.

**Existing tests:** `apps/api/src/__tests__/asset-reads.integration.test.ts`, `tests/e2e/src/assets.spec.ts`. **Execution:** Automated. The browser test runs in English only.

> Criterion: Given a user opens the map, then it shows all non-archived assets in view over the base map, initially framed on the Kingdom of Saudi Arabia.

### TC-055 — Status symbols and legend

**FEAT-010.AC2** · P1 · Levels: E, A · SCR-004 · TASK-019

**Before:** D-ASSETS.

**Steps**

1. Compare the three markers with the legend.
2. View in greyscale.

**Variants:** light mode · dark mode

**Expected**

- Different colour and shape for each; still distinguishable in greyscale; the legend explains all three and the cluster.

**Existing tests:** `tests/e2e/src/assets.spec.ts`. **Execution:** Automated. The browser test runs in English only.

> Criterion: Given assets of the three statuses, then each is drawn with a different colour and shape/icon, and a legend explains them (never colour alone).

### TC-056 — Clusters

**FEAT-010.AC3** · P2 · Levels: E, P · SCR-004 · TASK-013, 019

**Before:** D-SEED-10K.

**Steps**

1. Zoom from the Kingdom into Riyadh to single assets.

**Expected**

- Counts split as the zoom grows; single markers appear; the map stays responsive.

**Existing tests:** `tests/e2e/src/assets.spec.ts`. **Execution:** Automated. The browser test runs in English only.

> Criterion: Given thousands of assets in a small area, then they are clustered with a count, and zooming in splits clusters into individual assets (performance per NFR-PERF-001).

### TC-057 — Out-of-service assets drawn by default

**FEAT-010.AC4** · P2 · Levels: E · SCR-004 · TASK-019

**Before:** S03.

**Steps**

1. Open the map without filters and zoom to S03.

**Expected**

- S03 is drawn with the out-of-service symbol.

**Existing tests:** `apps/api/src/__tests__/asset-reads.integration.test.ts`. **Execution:** Automated below E; new E2E.

> Criterion: Given an out-of-service asset, then it is displayed by default with its own symbol among active data (RULE-020).

### TC-058 — Map follows the filters

**FEAT-010.AC5** · P1 · Levels: E · SCR-004 · TASK-013, 019, 020

**Before:** D-SEED-10K.

**Steps**

1. Set category, status and text on the map; go to the list and back.

**Expected**

- Only matching assets are drawn; the same total and filters on both screens.

**Existing tests:** `apps/api/src/__tests__/asset-reads.integration.test.ts`, `apps/web/src/__tests__/shell.test.tsx`. **Execution:** Automated below E; new E2E.

> Criterion: Given active search/filters (FEAT-014), then only matching assets are drawn, kept in sync with the list.

### TC-059 — Touch map

**FEAT-010.AC6** · P2 · Levels: E, M · SCR-004 · TASK-019

**Before:** Phone; location allowed.

**Steps**

1. Move with one finger, zoom with two, use *Go to my location*.

**Variants:** Pixel emulation · Android Chrome · iPhone Safari

**Expected**

- The map follows; the page does not scroll with it; the map goes to the position.

**Existing tests:** `tests/e2e/src/platform.spec.ts`. **Execution:** Automated. The browser test runs in English only.

> Criterion: Given a mobile device, then the map supports touch pan, pinch zoom and a locate-me button.

### TC-060 — Base map unreachable

**FEAT-010.AC7** · P1 · Levels: E · SCR-004 · TASK-016, 019

**Before:** Requests to the tile host blocked.

**Steps**

1. Open the map; choose *View as list*.
2. Unblock and choose *Try again*.

**Expected**

- A clear message that does not block; assets and list work; after the retry the message is gone.

**Existing tests:** `apps/api/src/__tests__/config.test.ts`, `tests/e2e/src/assets.spec.ts`. **Execution:** Automated. The browser test runs in English only.

> Criterion: Given the base-map provider is unreachable, then a clear message is shown and the asset list still works.
