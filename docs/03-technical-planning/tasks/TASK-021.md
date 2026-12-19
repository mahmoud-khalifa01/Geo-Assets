# TASK-021 – Assets list screen

- **Type:** Frontend
- **Estimate:** 3 ideal days
- **Depends on:** TASK-012, TASK-020
- **Status:** Planned (provisional)

## Traceability
- **Implements:** FEAT-015 (AC1, AC2, AC3, AC4, AC5)
- **Enables:** FEAT-015
- **Screens:** SCR-005
- **Rules:** –
- **NFRs:** NFR-PERF-002

## Technical specification
- Table (desktop) with sortable headers and page size 25/50/100; cards on phone; total count; row/card opens SCR-006; *Add asset* only for Admin.
- Loading skeleton, empty system state (*No assets yet*, Add for Admin), no-match state.
- Bidirectional layout checks (column order mirrors in Arabic).

## Acceptance (derived from the linked acceptance criteria)
- **FEAT-015.AC1** – Given a user opens the list, then non-deleted assets appear paginated (25 per page, selectable 25/50/100), newest registration first.
- **FEAT-015.AC2** – Given column headers, then the list can be sorted by number, name, category, status and registration date.
- **FEAT-015.AC3** – Given filters from FEAT-014, then the list respects them and shows the total count.
- **FEAT-015.AC4** – Given a row or card is selected, then asset details open (FEAT-009); on a phone each asset is a card, not a wide table.
- **FEAT-015.AC5** – Given 10,000 assets, then paging, sorting and filtering stay within NFR-PERF-002.

## Planned tests
TC-086, TC-087, TC-088, TC-089, TC-090

## Definition of done
- [ ] Specification above implemented; no behaviour outside linked FEAT/RULE (otherwise raise a change request).
- [ ] Automated tests written and passing for every linked acceptance criterion (test names start with their `TC-nnn`).
- [ ] Lint, type-check and build pass in CI; no new high/critical dependency advisories.
- [ ] All user-visible strings exist in Arabic and English (UI tasks) / stable error codes documented in OpenAPI (API tasks).
- [ ] Traceability matrix TASK column updated with the code location; ADR/docs updated if a decision changed.
