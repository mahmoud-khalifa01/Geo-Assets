# TASK-023 – Location picker component: map pin, drag, GPS and Kingdom bounds

**Type:** Frontend · **Wave:** S2 – Assets core · **Status:** In progress — implementation complete; pending human review · **Date:** 2026-12-23 (updated 2026-12-29)
**Estimate:** AI 4.5 h · Human review/QA 1.5 h · Total 6.0 h
**Dependencies:** TASK-016, TASK-017
**Basis:** FEAT-012, RULE-010, FEAT-005.AC10, FEAT-006.AC9, design SCR-007, NFR-USA-002

## Scope
- Reusable location picker used by asset register/edit form (TASK-024), desktop and phone.
- Place/move one pin by tapping/clicking map; drag pin updates coordinates; show WGS84 latitude/longitude to 6 decimals; optional *Use my location* GPS with clear denial/unavailable fallback; reject points outside Saudi Arabia using config bounds and block saving; no pin blocks save.
- Map preview/control with attribution for configured base map; no location history and no saving until form submit.

## Technical specification
- **Map:** MapLibre map initialised from `/config` (`styleUrl`, attribution, initial KSA view/bounds); interactive pan/zoom; one draggable marker/pin; click/tap moves pin; drag updates value; emit `{lat,lng}` (WGS84 6 dp display; retain internal precision) to form. Keyboard/touch targets ≥44 px; map container has label/instruction; attribution always visible. No status markers/nearby markers in picker (nearby dialog highlights separately or optional overlay via TASK-025).
- **Coordinates:** display in `<bdi dir="ltr">` e.g. `24.713600, 46.675300`; no map click when interacting with controls; coordinates update live; value reset/re-edit initialises at existing asset location.
- **GPS (optional action):** `navigator.geolocation.getCurrentPosition` one-shot on button press only; permission prompt; success places pin, centres map, still editable; denial/unavailable/timeout shows localized non-blocking message and manual placement still works; never required. No continuous tracking.
- **Kingdom bounds:** validate against `config.kingdomBounds` (with consistent inclusive/exclusive server boundary; client blocks save and shows clear error “This location is outside the Kingdom…”); server `OUTSIDE_KINGDOM` remains authoritative. No pin → inline required error. Out-of-bounds pin may remain visible for correction but save disabled / rejected; no silent clearing.
- **Integration contract:** controlled component props (`value`, `onChange`, `error`, disabled), plus helper `isInsideKingdom(point,bounds)` shared/tested. On value change form triggers nearby evaluation (TASK-024/025). No network save from picker except map tiles/config.
- AR/EN labels, RTL layout (directional controls mirrored logically), mobile touch pan/pinch/drag, 360 px usable. If the base map fails, show a non-blocking map error with Retry; no alternative coordinate input is required.

## Traceability
- **Features:** FEAT-012, FEAT-005, FEAT-006, FEAT-018
- **Acceptance criteria implemented:** FEAT-012.AC1–AC7; FEAT-005.AC10 (client validation); FEAT-006.AC9 (client validation); FEAT-018.AC3 (mobile)
- **Rules/NFRs:** RULE-010, 019; NFR-USA-002, NFR-I18N-001, NFR-COMP-001
- **Screens:** SCR-007 location field/preview
- **Planned tests:** TC-065, TC-066, TC-067, TC-068, TC-069, TC-070, TC-071, TC-106, TC-141, TC-142
- **Code paths:** `apps/web/src/features/location/LocationPicker.tsx`, bounds helper

## Definition of Done
- [ ] Tap/click, drag, initial value, coordinates display and pin corrections work on desktop and touch emulation.
- [ ] GPS success, denied/unavailable and timeout states verified; manual placement works in every failure.
- [ ] Out-of-Kingdom and no-pin errors block form save with localized messages; server rejection path coordinated with TASK-024.
- [ ] Attribution visible, base-map failure handled, keyboard/focus/44px touch pass, AR/EN RTL/LTR verified.
- [ ] Traceability/ledger updated; human review sign-off; commit `TASK-023: ...`.
