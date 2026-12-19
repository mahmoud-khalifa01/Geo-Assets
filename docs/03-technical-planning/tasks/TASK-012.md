# TASK-012 – Assets API – list, search, filter, sort, paging

- **Type:** Backend
- **Estimate:** 4 ideal days
- **Depends on:** TASK-009
- **Status:** Planned (provisional)

## Traceability
- **Implements:** FEAT-014 (AC1, AC2, AC3, AC4, AC5), FEAT-015 (AC1, AC2, AC3, AC5), FEAT-002 (AC4)
- **Enables:** FEAT-014, FEAT-015
- **Screens:** SCR-005, SCR-004
- **Rules:** RULE-021, RULE-022, RULE-027
- **NFRs:** NFR-PERF-002

## Technical specification
- Shared filter parser used by `/assets` and `/map/assets` (query `q`, repeated `categoryId`, repeated `status`, `registeredFrom/To` inclusive dates in Asia/Riyadh) so list and map can never diverge (FEAT-014 AC3).
- Text search: normalise `q` with the same function as writes (alef/hamza forms, ya/alef-maqsura, ta-marbuta, diacritics, tatweel, lower-case Latin); match `number`, `name_norm`, `notes_norm`, `entity_ref` with trigram `ILIKE '%q%'`; combine filters with AND (RULE-021).
- Sort: number, name, category (by localised name sent in `Accept-Language`? – use category code to keep it deterministic), status, registeredAt; default `registeredAt desc`; stable secondary order by id.
- Paging: `page`, `pageSize ∈ {25,50,100}`; returns `total`.
- Performance test dataset 10,000 assets: p95 ≤ 1 s (NFR-PERF-002); `EXPLAIN` checked to use indexes.

## Acceptance (derived from the linked acceptance criteria)
- **FEAT-014.AC1** – Given a text query, then assets whose number, name, notes or entity reference contain it are matched (Arabic normalisation per RULE-022).
- **FEAT-014.AC2** – Given filters for category (multiple), status (multiple) and registration date range, then only assets satisfying all selected filters and the text query are returned (AND).
- **FEAT-014.AC3** – Given any change in search/filter, then the list and the map show the same result set, with a result count.
- **FEAT-014.AC4** – Given *Clear filters*, then all criteria reset and all assets show.
- **FEAT-014.AC5** – Given no match, then a friendly empty state is shown with a clear-filters action.
- **FEAT-015.AC1** – Given a user opens the list, then non-deleted assets appear paginated (25 per page, selectable 25/50/100), newest registration first.
- **FEAT-015.AC2** – Given column headers, then the list can be sorted by number, name, category, status and registration date.
- **FEAT-015.AC3** – Given filters from FEAT-014, then the list respects them and shows the total count.
- **FEAT-015.AC5** – Given 10,000 assets, then paging, sorting and filtering stay within NFR-PERF-002.
- **FEAT-002.AC4** – Given a Viewer, when they open the map or list, then they see all non-deleted assets (RULE-027).

## Planned tests
TC-010, TC-080, TC-081, TC-082, TC-083, TC-084, TC-086, TC-087, TC-088, TC-090

## Definition of done
- [ ] Specification above implemented; no behaviour outside linked FEAT/RULE (otherwise raise a change request).
- [ ] Automated tests written and passing for every linked acceptance criterion (test names start with their `TC-nnn`).
- [ ] Lint, type-check and build pass in CI; no new high/critical dependency advisories.
- [ ] All user-visible strings exist in Arabic and English (UI tasks) / stable error codes documented in OpenAPI (API tasks).
- [ ] Traceability matrix TASK column updated with the code location; ADR/docs updated if a decision changed.
