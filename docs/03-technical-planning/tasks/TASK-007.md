# TASK-007 – Categories API

- **Type:** Backend
- **Estimate:** 3 ideal days
- **Depends on:** TASK-005
- **Status:** Planned (provisional)

## Traceability
- **Implements:** FEAT-004 (AC1, AC2, AC3, AC4, AC5, AC6)
- **Enables:** FEAT-004
- **Screens:** SCR-011
- **Rules:** RULE-013, RULE-014, RULE-019
- **NFRs:** NFR-SEC-003

## Technical specification
- `GET /categories` returns all categories with `assetCount` (soft-deleted included) and `codeLocked`; `POST` creates (also inserts the `number_sequences` row); `PATCH` edits names/code/state; `DELETE` only if no asset references it.
- Uniqueness (case-insensitive names, code) → `409 DUPLICATE_NAME_AR | DUPLICATE_NAME_EN | DUPLICATE_CODE` naming the field; code format `^[A-Z]{2,5}$`.
- Code change allowed only when no asset (deleted ones included) uses the category, else `409 CODE_LOCKED`.
- Delete when used → `409 CATEGORY_IN_USE`; inactive categories are rejected by asset create/edit (`422 CATEGORY_INACTIVE`) unless the asset already has it and category is unchanged.
- Viewer may call `GET` (names needed by filters/popups).

## Acceptance (derived from the linked acceptance criteria)
- **FEAT-004.AC1** – Given an Admin, when they create a category with Arabic name, English name and code, then it is available for new assets and shown in the interface language.
- **FEAT-004.AC2** – Given an existing name or code, when an Admin saves a category that duplicates it, then it is rejected with a message naming the duplicated field.
- **FEAT-004.AC3** – Given a category with no assets, when an Admin edits its code, then it is saved; given a category used by any asset (deleted ones included), then the code field is locked and names remain editable.
- **FEAT-004.AC4** – Given a category used by no asset, when an Admin deletes it and confirms, then it is removed.
- **FEAT-004.AC5** – Given a category used by any asset, when an Admin tries to delete it, then deletion is refused with a message offering deactivation; deactivating succeeds.
- **FEAT-004.AC6** – Given an inactive category, when an Admin registers or re-categorises an asset, then the category is not offered; existing assets keep and display it.

## Planned tests
TC-019, TC-020, TC-021, TC-022, TC-023, TC-024

## Definition of done
- [ ] Specification above implemented; no behaviour outside linked FEAT/RULE (otherwise raise a change request).
- [ ] Automated tests written and passing for every linked acceptance criterion (test names start with their `TC-nnn`).
- [ ] Lint, type-check and build pass in CI; no new high/critical dependency advisories.
- [ ] All user-visible strings exist in Arabic and English (UI tasks) / stable error codes documented in OpenAPI (API tasks).
- [ ] Traceability matrix TASK column updated with the code location; ADR/docs updated if a decision changed.
