# TASK-024 – Asset form: register and edit (SCR-007)

**Type:** Frontend · **Wave:** S2 – Assets core · **Status:** In progress — implementation complete; pending human review · **Date:** 2026-12-23 (updated 2026-12-29)
**Estimate:** AI 8.0 h · Human review/QA 2.5 h · Total 10.5 h
**Dependencies:** TASK-009, TASK-010, TASK-008, TASK-017, TASK-023
**Basis:** FEAT-005, FEAT-006, FEAT-017, FEAT-018, FEAT-013 trigger, design SCR-007, NFR-USA-001

## Scope
- Build combined register/edit asset form used at `/assets/new` and `/assets/:id/edit`, desktop and phone (phone order: location first).
- Fields: image (optional, one JPG/PNG ≤5 MB, camera or file on mobile, replace/remove/preview), name required ≤100 with counter, category required (active categories; edit keeps current inactive category), status required with Good preselected, notes optional ≤1,000 with counter, location via TASK-023, read-only asset number (generated on save) and registration date (on edit).
- Validation, image staged upload, save create/edit with optimistic version conflict handling, nearby warning trigger for location/category changes, unsaved data preserved on errors/language switch; no entity reference, category code or status history.

## Technical specification
- **Create/edit loading:** edit fetches `GET /assets/{id}`, populates fields, shows number/date read-only, keeps `version`; archived/missing → not-found state; Viewer redirected/denied by guard. Registration: number shows “Generated on save”, date omitted/read-only placeholder.
- **Validation:** shared zod schemas mirror server: required name/category/status/location; name 1–100; notes ≤1,000; category must be active for create and when changed; image only JPEG/PNG ≤5 MB with immediate type/size rejection message; outside-Kingdom/client location error blocks save; inline error text and `aria-invalid`/`aria-describedby`; submit blocked while invalid. Store name/notes exactly as entered (no trim alteration); `dir="auto"`.
- **Image:** `<input type=file accept="image/jpeg,image/png">` with optional `capture="environment"` affordance for mobile camera or file choice; one image; preview; remove toggle; validation before upload; on save upload via `POST /uploads/images` and pass `imageUploadId`; on edit replace or `removeImage`. Upload errors preserve form/other fields; failed asset save clears staged preview/show retry; staged upload expiry handled with message. Image optional, camera optional.
- **Nearby flow:** when location is placed/moved or category changes (create and edit), debounce call `GET /assets/nearby` (edit passes `excludeId`); only same-category active matches; if matches open TASK-025 dialog with matches and Continue tick; opening listed asset must preserve form data (open read-only preview/new tab or details drawer); Continue only after explicit tick; Cancel/adjust closes and focuses map; never block if no matches; creating/editing without location/category change does not call. Saved warning never persisted in backend.
- **Submit:** create `POST /assets`; edit `PATCH /assets/{id}` with `version`; on 201/200 navigate details with success toast (new number shown). On 409 `ASSET_VERSION_CONFLICT` show banner “Asset changed by someone else — Reload” with action reloading latest (form data not silently overwritten); on 404 archived/missing show not-found; on 422 map field errors from `problem.fields`; offline/network banner prevents save and preserves data; double-submit disabled. Server remains authoritative; nearby never blocks.
- **Layout/responsive:** desktop two-column (location/preview right; fields left), phone single column location first then image/name/category/status/notes + sticky/visible Save/Cancel; 44 px targets; 360 px no overflow. Language switch on form does not lose fields; validation messages/category/status labels retranslate while user text unchanged.
- **Out of scope:** no entity reference/category code/status history fields; no duplicate blocking; no restore; no offline queue; no maintenance workflow.

## Traceability
- **Features:** FEAT-005, FEAT-006, FEAT-013, FEAT-012, FEAT-017, FEAT-018
- **Acceptance criteria implemented:** FEAT-005.AC1–AC10; FEAT-006.AC1, AC2, AC5, AC6, AC8, AC9, AC10 (UI/create-edit parts); FEAT-004.AC6 (inactive category not offered); FEAT-017.AC1, AC4; FEAT-018.AC3; FEAT-013.AC6 (trigger); supports FEAT-012.AC5/AC6
- **Rules/NFRs:** RULE-005, 007–010, 016, 019, 029–031; NFR-I18N-001, NFR-USA-001/002, NFR-COMP-001, NFR-PERF-001
- **Screens:** SCR-007, SCR-008 (invoked), SCR-014 (404/403)
- **Planned tests:** TC-024, TC-026, TC-027, TC-028, TC-029, TC-031, TC-032, TC-033, TC-034, TC-035, TC-038, TC-039, TC-040, TC-041, TC-069, TC-070, TC-077, TC-098, TC-101, TC-106, TC-128, TC-129, TC-140, TC-141, TC-142, TC-143
- **Code paths:** `apps/web/src/features/assets/AssetFormPage.tsx`, image field, nearby integration hook

## Definition of Done
- [ ] Register and edit work end-to-end AR/EN desktop/phone; phone registers with optional image/GPS; all required fields/limits/outside-Kingdom validations block with inline messages.
- [ ] Image upload/replace/remove and failed-upload states verified; create shows generated number/date; edit keeps number/date read-only and preserves number on category change.
- [ ] Nearby warning triggers only on location/category change, excludes edited asset, preserves form when viewing matches, needs tick to continue, never blocks; no matches shows no warning.
- [ ] Version conflict reload banner, offline/error state preservation and language-switch field preservation verified; 409/404/422 handled.
- [ ] No entity reference/category code/history/restore UI; no lost data on recoverable errors; accessibility/keyboard pass.
- [ ] Traceability/ledger updated; human review sign-off; commit `TASK-024: ...`.
