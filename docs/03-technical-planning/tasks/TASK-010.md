# TASK-010 – Assets API – update, status history, concurrency

- **Type:** Backend
- **Estimate:** 4 ideal days
- **Depends on:** TASK-009
- **Status:** Planned (provisional)

## Traceability
- **Implements:** FEAT-006 (AC1, AC2, AC3, AC4, AC5, AC6, AC8), FEAT-008 (AC1, AC2)
- **Enables:** FEAT-006, FEAT-008
- **Screens:** SCR-007, SCR-006
- **Rules:** RULE-007, RULE-008, RULE-010, RULE-012, RULE-016, RULE-018, RULE-029
- **NFRs:** NFR-SEC-007

## Technical specification
- `PATCH /assets/{id}` requires `version`; transaction: `UPDATE … WHERE id=$1 AND version=$2` → 0 rows ⇒ `409 ASSET_VERSION_CONFLICT`; bump version, set updated_by/at.
- Immutable fields are ignored/rejected: number, registered_at, created_*; category change keeps the number (RULE-029).
- Status change inserts a `status_history` row (from → to); unchanged status inserts nothing.
- Location change replaces the old value; no history of locations (RULE-010).
- Image: `imageUploadId` replaces; `removeImage:true` removes record and objects after commit (file no longer reachable).
- `GET /assets/{id}/history` newest first with user names; history rows cannot be altered through any API (no endpoint) and DB role cannot UPDATE/DELETE them.
- Inactive category allowed only if unchanged.

## Acceptance (derived from the linked acceptance criteria)
- **FEAT-006.AC1** – Given an existing asset, when an Admin edits name, category, status, notes, entity reference, image or location and saves, then changes are stored with updated-by/at (RULE-018).
- **FEAT-006.AC2** – Given the edit form, then asset number and registration date are shown read-only.
- **FEAT-006.AC3** – Given a category change, when saved, then the asset keeps its original number (RULE-029).
- **FEAT-006.AC4** – Given a status change, when saved, then a status-history entry with from, to, timestamp and user is added (RULE-012). Given the status is unchanged, then no entry is added.
- **FEAT-006.AC5** – Given a location change, when saved, then the old location is replaced and not kept (RULE-010), and nearby detection runs excluding the asset itself (FEAT-013).
- **FEAT-006.AC6** – Given an Admin removes the image, when saved, then the asset has no image and the file is no longer reachable by URL.
- **FEAT-006.AC8** – Given two Admins editing the same asset, when the second saves after the first, then the second is warned that the asset changed and must reload before saving (no silent overwrite).
- **FEAT-008.AC1** – Given an asset's details, when opened, then a status-history section lists entries newest first with from, to, date/time and user name.
- **FEAT-008.AC2** – Given any user, when they try to change or delete a history entry, then no such control exists and the API refuses.

## Planned tests
TC-034, TC-035, TC-036, TC-037, TC-038, TC-039, TC-041, TC-047, TC-048

## Definition of done
- [ ] Specification above implemented; no behaviour outside linked FEAT/RULE (otherwise raise a change request).
- [ ] Automated tests written and passing for every linked acceptance criterion (test names start with their `TC-nnn`).
- [ ] Lint, type-check and build pass in CI; no new high/critical dependency advisories.
- [ ] All user-visible strings exist in Arabic and English (UI tasks) / stable error codes documented in OpenAPI (API tasks).
- [ ] Traceability matrix TASK column updated with the code location; ADR/docs updated if a decision changed.
