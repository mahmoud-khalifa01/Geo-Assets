# TASK-011 – Assets API – delete, restore, deleted list

- **Type:** Backend
- **Estimate:** 2 ideal days
- **Depends on:** TASK-009
- **Status:** Planned (provisional)

## Traceability
- **Implements:** FEAT-007 (AC1, AC2, AC3, AC4, AC5)
- **Enables:** FEAT-007
- **Screens:** SCR-009, SCR-010
- **Rules:** RULE-005, RULE-011
- **NFRs:** NFR-SEC-003

## Technical specification
- `DELETE /assets/{id}` sets `deleted_at/by`; asset disappears from every visible query (list, map, search, dashboard, nearby) because they all use `assets_visible`.
- `GET /assets/deleted` (admin, search, paging) with deletion date/user; `POST /assets/{id}/restore` clears the markers; number, history, image untouched.
- Numbers of deleted assets stay reserved: unique index covers all rows; test: delete, create new in same category → new number.
- Viewer: delete/restore/list → `403`; `GET /assets/{id}` for deleted → `404`.
- Security event logged for delete/restore.

## Acceptance (derived from the linked acceptance criteria)
- **FEAT-007.AC1** – Given an asset, when an Admin deletes it and confirms in a dialog that names the asset, then it is soft-deleted and disappears from list, map, search, dashboard counts and nearby detection.
- **FEAT-007.AC2** – Given deleted assets exist, when an Admin opens the Deleted assets view, then they see them with deletion date and user, and can restore any one.
- **FEAT-007.AC3** – Given a restored asset, then it reappears with the same number, data, image and status history, and counts again.
- **FEAT-007.AC4** – Given a deleted asset, when a new asset is registered in the same category, then the number of the deleted one is not reused.
- **FEAT-007.AC5** – Given a Viewer, when they try to delete, restore or view deleted assets (UI or API), then access is denied; opening a deleted asset's URL shows *not found*.

## Planned tests
TC-042, TC-043, TC-044, TC-045, TC-046

## Definition of done
- [ ] Specification above implemented; no behaviour outside linked FEAT/RULE (otherwise raise a change request).
- [ ] Automated tests written and passing for every linked acceptance criterion (test names start with their `TC-nnn`).
- [ ] Lint, type-check and build pass in CI; no new high/critical dependency advisories.
- [ ] All user-visible strings exist in Arabic and English (UI tasks) / stable error codes documented in OpenAPI (API tasks).
- [ ] Traceability matrix TASK column updated with the code location; ADR/docs updated if a decision changed.
