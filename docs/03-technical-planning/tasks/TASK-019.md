# TASK-019 – Map screen: markers, clusters, legend, marker card

- **Type:** Frontend
- **Estimate:** 6 ideal days
- **Depends on:** TASK-013, TASK-016, TASK-017
- **Status:** Planned (provisional)

## Traceability
- **Implements:** FEAT-010 (AC1, AC2, AC3, AC4, AC5, AC6, AC7), FEAT-011 (AC1, AC2, AC3, AC4), FEAT-018 (AC3)
- **Enables:** FEAT-010, FEAT-011
- **Screens:** SCR-004
- **Rules:** RULE-020, RULE-021
- **NFRs:** NFR-PERF-001, NFR-USA-002

## Technical specification
- MapLibre GL JS component fed by `GET /map/assets` (TanStack Query, refetch on filter change); GeoJSON source with `cluster:true` (radius 50, max zoom 16), cluster circles with counts, click → zoom in.
- Status symbols as symbol layers with distinct colour **and** shape/glyph from the shared icon set; selected state; legend component (collapsible on phone).
- Marker select → bottom/side card (number, name, category, status chip, thumbnail from `?size=thumb`, *View details*, *Edit* only for Admin); close on map click/other marker.
- Initial view from config (Kingdom); *Zoom to results*; locate-me control; attribution from config; touch pan/pinch.
- States: loading, results, empty (message + clear filters), tile/base-map failure message with retry while list stays reachable (FEAT-010 AC7).
- Keyboard/AT path: every asset is reachable via the list (SCR-005) – link provided in the map toolbar.

## Acceptance (derived from the linked acceptance criteria)
- **FEAT-010.AC1** – Given a user opens the map, then it shows all non-deleted assets in view over the base map, initially framed on the Kingdom.
- **FEAT-010.AC2** – Given assets of the three statuses, then each is drawn with a different colour and shape/icon, and a legend explains them (never colour alone).
- **FEAT-010.AC3** – Given thousands of assets in a small area, then they are clustered with a count, and zooming in splits clusters into individual assets (performance per NFR-PERF-001).
- **FEAT-010.AC4** – Given an out-of-service asset, then it is displayed by default with its own symbol.
- **FEAT-010.AC5** – Given active search/filters (FEAT-014), then only matching assets are drawn.
- **FEAT-010.AC6** – Given a mobile device, then the map supports touch pan, pinch zoom and a locate-me button.
- **FEAT-010.AC7** – Given the base-map provider is unreachable, then a clear message is shown and the asset list still works.
- **FEAT-011.AC1** – Given a marker, when a user selects it, then a card shows number, name, category, status, thumbnail (if any) and a *View details* link (FEAT-009).
- **FEAT-011.AC2** – Given a cluster, when selected, then the map zooms into it.
- **FEAT-011.AC3** – Given an Admin, then the card also offers *Edit*; given a Viewer, it does not.
- **FEAT-011.AC4** – Given a card is open, when the user selects another marker or taps the map background, then the card changes or closes accordingly.
- **FEAT-018.AC3** – Given a phone, then an Admin can register an asset end-to-end (photo, GPS location, fields) without desktop-only controls.

## Planned tests
TC-054, TC-055, TC-056, TC-057, TC-058, TC-059, TC-060, TC-061, TC-062, TC-063, TC-064, TC-106

## Definition of done
- [ ] Specification above implemented; no behaviour outside linked FEAT/RULE (otherwise raise a change request).
- [ ] Automated tests written and passing for every linked acceptance criterion (test names start with their `TC-nnn`).
- [ ] Lint, type-check and build pass in CI; no new high/critical dependency advisories.
- [ ] All user-visible strings exist in Arabic and English (UI tasks) / stable error codes documented in OpenAPI (API tasks).
- [ ] Traceability matrix TASK column updated with the code location; ADR/docs updated if a decision changed.
