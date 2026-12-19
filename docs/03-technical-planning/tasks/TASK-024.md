# TASK-024 – Asset form: register and edit

- **Type:** Frontend
- **Estimate:** 6 ideal days
- **Depends on:** TASK-009, TASK-010, TASK-023, TASK-008, TASK-017
- **Status:** Planned (provisional)

## Traceability
- **Implements:** FEAT-005 (AC1, AC3, AC4, AC6, AC7, AC8), FEAT-006 (AC1, AC2, AC3, AC5, AC6, AC7, AC8), FEAT-018 (AC3), FEAT-017 (AC4)
- **Enables:** FEAT-005, FEAT-006
- **Screens:** SCR-007
- **Rules:** RULE-007, RULE-008, RULE-016, RULE-017, RULE-019
- **NFRs:** NFR-USA-001, NFR-I18N-001

## Technical specification
- One component for create and edit (SCR-007). Phone order: Location → Name → Category (active only) → Status (Good pre-selected) → Photo → Notes → Entity reference → Save.
- Validation with shared zod schemas on blur and on save; first invalid field focused; inline errors from `422 fields`.
- Image control: `<input type=file accept="image/jpeg,image/png" capture>` so phones offer the camera; preview, replace, remove; uploads to `/uploads/images` immediately and keeps `imageUploadId`; error messages (`image.invalid`).
- Read-only number and registration date (edit) / *Generated on save* (create).
- Save flow: when a location was set/changed call the `confirmNearby()` hook (implemented by TASK-025; stubbed to *continue* until then); then `POST`/`PATCH` with `version`; on `409 ASSET_VERSION_CONFLICT` show the conflict banner with *Reload* (no overwrite); on success go to SCR-006 with toast.
- Notes counter (2,000), entity reference (50), `dir=auto` on text inputs.
- Non-Admin never reaches the route (guard) – API also refuses.

## Acceptance (derived from the linked acceptance criteria)
- **FEAT-005.AC1** – Given an Admin on the registration form, then they can enter name, category, status (Good pre-selected), notes, entity reference number, image and location; asset number and registration date are not editable.
- **FEAT-005.AC3** – Given a missing mandatory field (name, category, status or location), when the Admin saves, then inline errors identify each missing field, and nothing is created.
- **FEAT-005.AC4** – Given an image that is not JPG/PNG or exceeds 5 MB, when selected, then it is rejected with a message stating the allowed types and size.
- **FEAT-005.AC6** – Given a name and notes in Arabic or English, when saved and reopened, then the text is unchanged (RULE-019).
- **FEAT-005.AC7** – Given a mobile browser, when the Admin taps the image field, then they can take a photo with the camera or choose a file.
- **FEAT-005.AC8** – Given the location is within the nearby radius of existing assets, when the Admin saves, then FEAT-013 applies before the save completes.
- **FEAT-006.AC1** – Given an existing asset, when an Admin edits name, category, status, notes, entity reference, image or location and saves, then changes are stored with updated-by/at (RULE-018).
- **FEAT-006.AC2** – Given the edit form, then asset number and registration date are shown read-only.
- **FEAT-006.AC3** – Given a category change, when saved, then the asset keeps its original number (RULE-029).
- **FEAT-006.AC5** – Given a location change, when saved, then the old location is replaced and not kept (RULE-010), and nearby detection runs excluding the asset itself (FEAT-013).
- **FEAT-006.AC6** – Given an Admin removes the image, when saved, then the asset has no image and the file is no longer reachable by URL.
- **FEAT-006.AC7** – Given a Viewer, when they attempt to open the edit form or submit an edit, then access is denied (FEAT-002).
- **FEAT-006.AC8** – Given two Admins editing the same asset, when the second saves after the first, then the second is warned that the asset changed and must reload before saving (no silent overwrite).
- **FEAT-018.AC3** – Given a phone, then an Admin can register an asset end-to-end (photo, GPS location, fields) without desktop-only controls.
- **FEAT-017.AC4** – Given user-entered text in a different language than the interface, then it displays with the correct text direction and is not altered.

## Planned tests
TC-026, TC-028, TC-029, TC-031, TC-032, TC-033, TC-034, TC-035, TC-036, TC-038, TC-039, TC-040, TC-041, TC-101, TC-106

## Definition of done
- [ ] Specification above implemented; no behaviour outside linked FEAT/RULE (otherwise raise a change request).
- [ ] Automated tests written and passing for every linked acceptance criterion (test names start with their `TC-nnn`).
- [ ] Lint, type-check and build pass in CI; no new high/critical dependency advisories.
- [ ] All user-visible strings exist in Arabic and English (UI tasks) / stable error codes documented in OpenAPI (API tasks).
- [ ] Traceability matrix TASK column updated with the code location; ADR/docs updated if a decision changed.
