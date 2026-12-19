# TASK-025 – Nearby-assets warning dialog

- **Type:** Frontend
- **Estimate:** 3 ideal days
- **Depends on:** TASK-014, TASK-024
- **Status:** Planned (provisional)

## Traceability
- **Implements:** FEAT-013 (AC1, AC2, AC8), FEAT-005 (AC8), FEAT-006 (AC5), FEAT-012 (AC7)
- **Enables:** FEAT-013, FEAT-005, FEAT-006
- **Screens:** SCR-008
- **Rules:** RULE-015
- **NFRs:** NFR-USA-001

## Technical specification
- On save with a new/changed location call `GET /assets/nearby`; no matches → continue silently (FEAT-013 AC3 in UI).
- Dialog (desktop) / bottom sheet (phone): list with number, name, category, status chip, distance in m, same-category first, `+ n more`; matches highlighted on the form map; *View* opens the asset in a new tab/overlay so the form keeps its data.
- Actions: *Cancel – adjust location*, *Continue anyway* (needs the confirmation tick) → proceeds with save; it never blocks.
- `edit` without location change skips the check; `excludeId` sent on edit.

## Acceptance (derived from the linked acceptance criteria)
- **FEAT-013.AC1** – Given an Admin sets a location within 10 m of one or more existing assets, then a warning appears before saving listing each (number, name, category, status, distance in metres), same-category ones first, and the matches are highlighted on the map.
- **FEAT-013.AC2** – Given the warning, then the Admin can open a listed asset (without losing the form data), continue anyway after an explicit confirmation, or cancel/adjust the pin.
- **FEAT-013.AC8** – Given the Admin continued despite a warning, then the asset is saved normally (the warning never blocks).
- **FEAT-005.AC8** – Given the location is within the nearby radius of existing assets, when the Admin saves, then FEAT-013 applies before the save completes.
- **FEAT-006.AC5** – Given a location change, when saved, then the old location is replaced and not kept (RULE-010), and nearby detection runs excluding the asset itself (FEAT-013).
- **FEAT-012.AC7** – Given a location is chosen, then FEAT-013 evaluates nearby assets.

## Planned tests
TC-033, TC-038, TC-071, TC-072, TC-073, TC-079

## Definition of done
- [ ] Specification above implemented; no behaviour outside linked FEAT/RULE (otherwise raise a change request).
- [ ] Automated tests written and passing for every linked acceptance criterion (test names start with their `TC-nnn`).
- [ ] Lint, type-check and build pass in CI; no new high/critical dependency advisories.
- [ ] All user-visible strings exist in Arabic and English (UI tasks) / stable error codes documented in OpenAPI (API tasks).
- [ ] Traceability matrix TASK column updated with the code location; ADR/docs updated if a decision changed.
