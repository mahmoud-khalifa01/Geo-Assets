# TASK-015 – Dashboard API

- **Type:** Backend
- **Estimate:** 2 ideal days
- **Depends on:** TASK-009
- **Status:** Planned (provisional)

## Traceability
- **Implements:** FEAT-016 (AC1, AC2, AC3, AC4, AC5, AC6)
- **Enables:** FEAT-016
- **Screens:** SCR-013
- **Rules:** RULE-024
- **NFRs:** NFR-PERF-004

## Technical specification
- `GET /dashboard` (admin): total, per-category counts (active categories incl. zero + any inactive category that still has assets), status counts zero-filled for all three statuses; `generatedAt`.
- All counts from `assets_visible`; invariant tests: Σcategory = total, Σstatus = total; reflects create/edit/delete immediately (no caching).
- Viewer → `403`.

## Acceptance (derived from the linked acceptance criteria)
- **FEAT-016.AC1** – Given an Admin opens the dashboard, then they see the total number of assets.
- **FEAT-016.AC2** – Given active categories and categories with assets, then counts by category are shown (including active categories with zero assets).
- **FEAT-016.AC3** – Given the three statuses, then counts by status are shown for all three, including zeros.
- **FEAT-016.AC4** – Given soft-deleted assets, then they are excluded; the sum by category and the sum by status each equal the total.
- **FEAT-016.AC5** – Given an asset is registered, changed or deleted, when the dashboard is reloaded, then the new counts are shown.
- **FEAT-016.AC6** – Given a Viewer, then the dashboard is not available (FEAT-002 AC3).

## Planned tests
TC-091, TC-092, TC-093, TC-094, TC-095, TC-096

## Definition of done
- [ ] Specification above implemented; no behaviour outside linked FEAT/RULE (otherwise raise a change request).
- [ ] Automated tests written and passing for every linked acceptance criterion (test names start with their `TC-nnn`).
- [ ] Lint, type-check and build pass in CI; no new high/critical dependency advisories.
- [ ] All user-visible strings exist in Arabic and English (UI tasks) / stable error codes documented in OpenAPI (API tasks).
- [ ] Traceability matrix TASK column updated with the code location; ADR/docs updated if a decision changed.
