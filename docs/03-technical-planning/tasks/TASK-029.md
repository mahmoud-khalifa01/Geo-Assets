# TASK-029 – Dashboard screen

- **Type:** Frontend
- **Estimate:** 3 ideal days
- **Depends on:** TASK-015, TASK-017
- **Status:** Planned (provisional)

## Traceability
- **Implements:** FEAT-016 (AC1, AC2, AC3, AC4, AC5, AC6, AC7)
- **Enables:** FEAT-016
- **Screens:** SCR-013
- **Rules:** RULE-024
- **NFRs:** NFR-PERF-004, NFR-USA-002

## Technical specification
- Total tile, bars by category (localised names, count and share, zero counts for active categories), three status tiles with symbols (zeros included); *Refresh* and last-updated time.
- Each count links to the Assets list with the matching filter pre-applied.
- Loading skeleton, error with retry, empty-system state; responsive stacking on phone; Admin-only route (Viewer sees SCR-014 forbidden).

## Acceptance (derived from the linked acceptance criteria)
- **FEAT-016.AC1** – Given an Admin opens the dashboard, then they see the total number of assets.
- **FEAT-016.AC2** – Given active categories and categories with assets, then counts by category are shown (including active categories with zero assets).
- **FEAT-016.AC3** – Given the three statuses, then counts by status are shown for all three, including zeros.
- **FEAT-016.AC4** – Given soft-deleted assets, then they are excluded; the sum by category and the sum by status each equal the total.
- **FEAT-016.AC5** – Given an asset is registered, changed or deleted, when the dashboard is reloaded, then the new counts are shown.
- **FEAT-016.AC6** – Given a Viewer, then the dashboard is not available (FEAT-002 AC3).
- **FEAT-016.AC7** – Given the dashboard loads, then it follows NFR-PERF-004 and is readable on mobile.

## Planned tests
TC-091, TC-092, TC-093, TC-094, TC-095, TC-096, TC-097

## Definition of done
- [ ] Specification above implemented; no behaviour outside linked FEAT/RULE (otherwise raise a change request).
- [ ] Automated tests written and passing for every linked acceptance criterion (test names start with their `TC-nnn`).
- [ ] Lint, type-check and build pass in CI; no new high/critical dependency advisories.
- [ ] All user-visible strings exist in Arabic and English (UI tasks) / stable error codes documented in OpenAPI (API tasks).
- [ ] Traceability matrix TASK column updated with the code location; ADR/docs updated if a decision changed.
