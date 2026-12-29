# TASK-019 – Map screen: MapLibre, clusters, status symbols, marker card and map states (SCR-004)

**Type:** Frontend · **Wave:** S3 – Map and search · **Status:** In progress — implementation complete; pending human review · **Date:** 2026-12-23 (updated 2026-12-29)
**Estimate:** AI 8.0 h · Human review/QA 2.0 h · Total 10.0 h
**Dependencies:** TASK-013, TASK-016, TASK-017, TASK-020 (filter integration)
**Basis:** ADR-003, ADR-004, FEAT-010, FEAT-011, FEAT-018, design SCR-004, 05-design-system.md

## Scope
- Build the map home screen with MapLibre GL JS consuming `/config` and `/map/assets`, integrated with the shared search/filter state (TASK-020) and user role.
- All active matching assets shown; statuses differentiated by colour + shape/icon; legend; cluster counts with zoom-to-split; marker selection card; base-map failure fallback; mobile controls; Admin add/edit controls, Viewer read-only.

## Technical specification
- **Initialization:** load `/config` first (provider/styleUrl/attribution/initialCenter/zoom/bounds); server returns license-compatible style preset (`osm` default local/demo or `esri-hybrid`); attribution always visible and never hidden by UI; initial view framed on Saudi Arabia. No paid key/API; tile requests per configured preset. If config/tile/style fails, show non-blocking alert + Retry and keep list link (`/assets`) functional (FEAT-010.AC7).
- **Data source:** `/map/assets` compact points mapped to GeoJSON; statusOrder/categories from payload drive symbol/colour/label lookups; use MapLibre GeoJSON source `cluster: true`, cluster radius and max zoom appropriate for 10k; layers for clusters (count labels), unclustered points by status with distinct colour + shape/glyph (not colour alone); out-of-service shown by default. Never create one DOM node per asset. Fetch uses same query state as list; debounce/cancel stale requests.
- **Interactions:** clicking a cluster zooms toward its bounds until it splits (within max zoom); clicking a marker opens a card (desktop panel/popover, phone bottom card) with number, name, category in current language, status chip, thumbnail if any, *View details* link; Admin card also *Edit*; Viewer never sees Edit/Add/Archive; selecting another marker changes card; tapping map background/closes button closes; card actions navigate without stale state.
- **Controls:** zoom +/−, locate-me (browser geolocation with fallback message; optional map centering only; no auto-saving), legend always explaining status colours/shapes in AR/EN; attribution visible; Admin FAB/Add button opens registration form. Locate button on mobile and desktop.
- **Mobile:** touch pan/pinch zoom, controls sized ≥44 px, marker card doesn't cover critical controls, no horizontal overflow; performance under documented 4G diagnostics.
- **States:** config/data loading skeleton/indicator; empty result message + Clear filters; base map unavailable; map data API error retry; stale request ignored. No history/entity fields in card.
- **Performance:** initial page ≤3 s under desktop documented conditions; payload budgets from TASK-013; screenshot/trace evidence recorded; Escape closes card, keyboard focus for map controls/cards; ARIA labels.

## Traceability
- **Features:** FEAT-010, FEAT-011, FEAT-014, FEAT-018, FEAT-002
- **Acceptance criteria implemented:** FEAT-010.AC1–AC7; FEAT-011.AC1–AC4; FEAT-002.AC4 (Viewer map), FEAT-014.AC3 (map/list sync), FEAT-018.AC3, AC5; FEAT-007.AC5 (out-of-service visible)
- **Rules/NFRs:** RULE-011, 019, 020, 021, 027; NFR-PERF-001, NFR-CAP-001, NFR-USA-002, ADR-003/004
- **Screens:** SCR-004 map (desktop + phone); links to SCR-006/SCR-007/SCR-005
- **Planned tests:** TC-010, TC-027, TC-054, TC-055, TC-056, TC-057, TC-058, TC-059, TC-060, TC-061, TC-062, TC-063, TC-064, TC-082, TC-106, TC-108, TC-115, TC-137
- **Code paths:** `apps/web/src/features/map/*` (MapLibre layers, cluster source, marker card, legend, states)

## Definition of Done
- [ ] Map renders all matching active assets with status colour + shape/icon + legend; out-of-service included; archived never requested/displayed.
- [ ] Clustering splits on zoom and handles 10k within budget; marker card fields/actions role-correct; no per-marker DOM nodes.
- [ ] Base-map failure, API error, loading and empty states verified; list remains usable; attribution always visible.
- [ ] Mobile touch/controls/card and desktop keyboard checks pass; AR/EN RTL/LTR verified.
- [ ] Performance evidence linked; traceability/ledger updated; human review sign-off; commit `TASK-019: ...`.
