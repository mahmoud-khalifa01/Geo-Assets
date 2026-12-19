# TASK-022 – Asset details screen with status history

- **Type:** Frontend
- **Estimate:** 3 ideal days
- **Depends on:** TASK-009, TASK-010, TASK-017
- **Status:** Planned (provisional)

## Traceability
- **Implements:** FEAT-009 (AC1, AC2, AC3, AC4), FEAT-008 (AC1), FEAT-017 (AC4), FEAT-007 (AC5)
- **Enables:** FEAT-009, FEAT-008
- **Screens:** SCR-006
- **Rules:** RULE-017, RULE-019, RULE-028
- **NFRs:** NFR-USA-002

## Technical specification
- Layout per SCR-006: image/placeholder, fields, small static map, history list (from → to, date, user), created/updated info.
- Name/notes/entity reference rendered with `dir=auto`; labels, category and status localised.
- Edit/Delete buttons only for Admin; deleted asset: Viewer → not-found page, Admin → *Deleted* banner with *Restore*.
- *Open in map* link centres the map on the asset.

## Acceptance (derived from the linked acceptance criteria)
- **FEAT-009.AC1** – Given any user opens an asset, then they see number, name, entity reference (if any), category (in the interface language), status label, location (coordinates + a small map), image (if any), notes, registration date, created/updated info.
- **FEAT-009.AC2** – Given an Admin, then edit and delete actions are shown; given a Viewer, they are not.
- **FEAT-009.AC3** – Given an asset without image, then a neutral placeholder is shown.
- **FEAT-009.AC4** – Given the interface language is switched, then labels, category and status names change language while name and notes stay as entered.
- **FEAT-008.AC1** – Given an asset's details, when opened, then a status-history section lists entries newest first with from, to, date/time and user name.
- **FEAT-017.AC4** – Given user-entered text in a different language than the interface, then it displays with the correct text direction and is not altered.
- **FEAT-007.AC5** – Given a Viewer, when they try to delete, restore or view deleted assets (UI or API), then access is denied; opening a deleted asset's URL shows *not found*.

## Planned tests
TC-046, TC-047, TC-050, TC-051, TC-052, TC-053, TC-101

## Definition of done
- [ ] Specification above implemented; no behaviour outside linked FEAT/RULE (otherwise raise a change request).
- [ ] Automated tests written and passing for every linked acceptance criterion (test names start with their `TC-nnn`).
- [ ] Lint, type-check and build pass in CI; no new high/critical dependency advisories.
- [ ] All user-visible strings exist in Arabic and English (UI tasks) / stable error codes documented in OpenAPI (API tasks).
- [ ] Traceability matrix TASK column updated with the code location; ADR/docs updated if a decision changed.
