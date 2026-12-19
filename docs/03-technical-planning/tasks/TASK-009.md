# TASK-009 – Assets API – create and read

- **Type:** Backend
- **Estimate:** 4 ideal days
- **Depends on:** TASK-007, TASK-008
- **Status:** Planned (provisional)

## Traceability
- **Implements:** FEAT-005 (AC2, AC3, AC5, AC6), FEAT-009 (AC1, AC3), FEAT-008 (AC3)
- **Enables:** FEAT-005, FEAT-009
- **Screens:** SCR-007, SCR-006
- **Rules:** RULE-005, RULE-006, RULE-007, RULE-008, RULE-009, RULE-012, RULE-017, RULE-018, RULE-019, RULE-027
- **NFRs:** NFR-SEC-007

## Technical specification
- `POST /assets` (admin): zod validation (name 1–200, category active, status enum, location lat/lng ranges, entityRef ≤ 50, notes ≤ 2,000, optional `imageUploadId`); field-level `422` codes.
- Single transaction: increment `number_sequences` for the category code (`UPDATE … RETURNING`), build `LP-000123`, insert asset (registered_at = now, created/updated by = actor, version 1), insert first `status_history` row (`from_status` null), attach image if given; commit then clean staged upload.
- Fill `name_norm`/`notes_norm` using the shared Arabic-normaliser (RULE-022) so search works from day one.
- `GET /assets/{id}` returns `Asset` incl. `hasImage`, created/updated metadata, `outsideKingdom` (computed from `settings.kingdom_bounds`); viewer gets 404 for deleted.
- Concurrency test: 50 parallel creates in one category → 50 distinct sequential numbers, none failing.
- Text stored exactly as typed (RULE-019) – round-trip test with Arabic, English, mixed and emoji.

## Acceptance (derived from the linked acceptance criteria)
- **FEAT-005.AC2** – Given valid mandatory fields, when the Admin saves, then the asset is created with a number per RULE-005, the registration date set to now, created-by/at set (RULE-018), and the first status-history entry recorded (RULE-012); it then appears in list, map and dashboard counts.
- **FEAT-005.AC3** – Given a missing mandatory field (name, category, status or location), when the Admin saves, then inline errors identify each missing field, and nothing is created.
- **FEAT-005.AC5** – Given two Admins registering assets of the same category at the same time, when both save, then the two numbers are different and neither fails.
- **FEAT-005.AC6** – Given a name and notes in Arabic or English, when saved and reopened, then the text is unchanged (RULE-019).
- **FEAT-009.AC1** – Given any user opens an asset, then they see number, name, entity reference (if any), category (in the interface language), status label, location (coordinates + a small map), image (if any), notes, registration date, created/updated info.
- **FEAT-009.AC3** – Given an asset without image, then a neutral placeholder is shown.
- **FEAT-008.AC3** – Given an asset deleted then restored, then its history is complete and unchanged.

## Planned tests
TC-027, TC-028, TC-030, TC-031, TC-049, TC-050, TC-052

## Definition of done
- [ ] Specification above implemented; no behaviour outside linked FEAT/RULE (otherwise raise a change request).
- [ ] Automated tests written and passing for every linked acceptance criterion (test names start with their `TC-nnn`).
- [ ] Lint, type-check and build pass in CI; no new high/critical dependency advisories.
- [ ] All user-visible strings exist in Arabic and English (UI tasks) / stable error codes documented in OpenAPI (API tasks).
- [ ] Traceability matrix TASK column updated with the code location; ADR/docs updated if a decision changed.
