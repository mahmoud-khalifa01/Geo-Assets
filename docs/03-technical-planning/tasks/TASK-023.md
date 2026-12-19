# TASK-023 – Location picker component (pin, GPS, bounds warning)

- **Type:** Frontend
- **Estimate:** 3 ideal days
- **Depends on:** TASK-016, TASK-017
- **Status:** Planned (provisional)

## Traceability
- **Implements:** FEAT-012 (AC1, AC2, AC3, AC4, AC5, AC6, AC7)
- **Enables:** FEAT-012
- **Screens:** SCR-007
- **Rules:** RULE-010
- **NFRs:** NFR-USA-001

## Technical specification
- Reusable MapLibre component: click/tap places one draggable pin, shows coordinates (6 decimals), recentres.
- *Use my location* via `navigator.geolocation.getCurrentPosition` (high accuracy, 10 s timeout): pending, success (pin + centre), denied/unavailable messages (`gps.denied`); manual placement always works.
- Outside-Kingdom warning from `kingdomBounds` (never blocks).
- Emits `onChange(lat,lng)`; parent decides saving; exposes `invalid` when no pin.

## Acceptance (derived from the linked acceptance criteria)
- **FEAT-012.AC1** – Given the location field, when the Admin clicks/taps the map, then a single pin is placed (or moved) there and latitude/longitude are shown (WGS84, 6 decimals).
- **FEAT-012.AC2** – Given a placed pin, when the Admin drags it, then the coordinates update.
- **FEAT-012.AC3** – Given the Admin taps *Use my location*, when the browser grants permission, then the pin is placed at the device position and the map centres on it; the Admin can still adjust it.
- **FEAT-012.AC4** – Given permission is denied or no position is available, then a message explains it and manual placement still works.
- **FEAT-012.AC5** – Given a pin outside the Kingdom's bounds, then a warning is shown and saving is still possible (RULE-010).
- **FEAT-012.AC6** – Given no pin has been placed, when the Admin tries to save, then the form is rejected (RULE-007).
- **FEAT-012.AC7** – Given a location is chosen, then FEAT-013 evaluates nearby assets.

## Planned tests
TC-065, TC-066, TC-067, TC-068, TC-069, TC-070, TC-071

## Definition of done
- [ ] Specification above implemented; no behaviour outside linked FEAT/RULE (otherwise raise a change request).
- [ ] Automated tests written and passing for every linked acceptance criterion (test names start with their `TC-nnn`).
- [ ] Lint, type-check and build pass in CI; no new high/critical dependency advisories.
- [ ] All user-visible strings exist in Arabic and English (UI tasks) / stable error codes documented in OpenAPI (API tasks).
- [ ] Traceability matrix TASK column updated with the code location; ADR/docs updated if a decision changed.
