# TASK-020 – Search and filter panel (shared by map and list)

- **Type:** Frontend
- **Estimate:** 3 ideal days
- **Depends on:** TASK-012, TASK-017
- **Status:** Planned (provisional)

## Traceability
- **Implements:** FEAT-014 (AC1, AC2, AC3, AC4, AC5, AC6)
- **Enables:** FEAT-014
- **Screens:** SCR-004, SCR-005
- **Rules:** RULE-021, RULE-022
- **NFRs:** NFR-USA-001

## Technical specification
- One filter state kept in the URL query (shareable, survives language switch and map⇄list switch) used by both screens (FEAT-014 AC3).
- Search box (debounced 300 ms), multi-select category (shows localised names), multi-select status with symbols, registration date range; active-filter chips, result count, *Clear filters*.
- Desktop: side panel; phone: full-height filter sheet with *Apply* / *Clear*, badge with active filter count; keeps map or list visible after apply.
- Empty-result state with clear action (`search.empty`).

## Acceptance (derived from the linked acceptance criteria)
- **FEAT-014.AC1** – Given a text query, then assets whose number, name, notes or entity reference contain it are matched (Arabic normalisation per RULE-022).
- **FEAT-014.AC2** – Given filters for category (multiple), status (multiple) and registration date range, then only assets satisfying all selected filters and the text query are returned (AND).
- **FEAT-014.AC3** – Given any change in search/filter, then the list and the map show the same result set, with a result count.
- **FEAT-014.AC4** – Given *Clear filters*, then all criteria reset and all assets show.
- **FEAT-014.AC5** – Given no match, then a friendly empty state is shown with a clear-filters action.
- **FEAT-014.AC6** – Given the filter panel on mobile, then it opens as a full-width panel and keeps the map or list visible after applying.

## Planned tests
TC-080, TC-081, TC-082, TC-083, TC-084, TC-085

## Definition of done
- [ ] Specification above implemented; no behaviour outside linked FEAT/RULE (otherwise raise a change request).
- [ ] Automated tests written and passing for every linked acceptance criterion (test names start with their `TC-nnn`).
- [ ] Lint, type-check and build pass in CI; no new high/critical dependency advisories.
- [ ] All user-visible strings exist in Arabic and English (UI tasks) / stable error codes documented in OpenAPI (API tasks).
- [ ] Traceability matrix TASK column updated with the code location; ADR/docs updated if a decision changed.
