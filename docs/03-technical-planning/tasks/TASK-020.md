# TASK-020 – Search and filter panel shared by map and list

**Type:** Frontend · **Wave:** S3 – Map and search · **Status:** In progress — implementation complete; pending human review · **Date:** 2026-12-23 (updated 2026-12-29)
**Estimate:** AI 4.0 h · Human review/QA 1.5 h · Total 5.5 h
**Dependencies:** TASK-012, TASK-017
**Basis:** FEAT-014, RULE-021/022, OpenAPI `AssetQuery`, design SCR-004/005, NFR-PERF-002

## Scope
- Implement shared search/filter state, hooks and panel used identically by map (TASK-019) and list (TASK-021).
- Search input (debounced) matching asset name or number; filters category (multi), status (multi), registration date range (`From`/`To`); active filter chips, result count, Apply on mobile, Clear filters, empty state.
- URL query string as source of truth so switching map/list preserves criteria and page refresh/back behaves predictably.

## Technical specification
- **Search:** placeholder “Search by asset name or number” (localised), debounce ~250 ms, trim query, max 100; never hint notes/entity reference; send `q`; show latest response only (cancel/ignore stale requests); loading indicator without layout jump.
- **Filters:** multi-select category list from `/categories` (bilingual names; inactive categories remain selectable in filters and show an inactive indicator because existing assets may belong to them; the new-asset form separately excludes inactive categories). Status multi-select labels from i18n with status symbols. Date range: native/accessible date inputs (Gregorian, no Hijri), send `registeredFrom`/`registeredTo`; validate from ≤ to inline; inclusive full days in Riyadh handled server-side. All criteria combine AND; query URL keys `q`, `categoryId`, `status`, `from`, `to`; deterministic order.
- **Panel UI:** desktop filter bar/popover; phone full-width sheet with Apply and Clear; chips show active criteria removable; Clear resets all + URL params; result count live region; empty state friendly with Clear filters button (map empty overlay/list empty row). Keep map/list view visible/state preserved after apply (close sheet to same view).
- **Integration:** export `useAssetFilters()` / serialization and result count contract; map and list call same API params; any change triggers map and list sync. No page-specific filters. Loading/errors don't wipe criteria.
- **Performance:** UI result ≤2 s p95 at 10,000 assets (with API TASK-012); no full page reload; accessible labels, focus management for sheet, keyboard operable.

## Traceability
- **Features:** FEAT-014, FEAT-010, FEAT-015
- **Acceptance criteria implemented:** FEAT-014.AC1–AC6; FEAT-010.AC5 (map filter integration); supports FEAT-015.AC3
- **Rules/NFRs:** RULE-021, 022, 027; NFR-PERF-002, NFR-I18N-001, NFR-USA-002
- **Screens:** SCR-004, SCR-005 (shared controls)
- **Planned tests:** TC-058, TC-080, TC-081, TC-082, TC-083, TC-084, TC-085, TC-116
- **Code paths:** `apps/web/src/features/assets/filters/*`, URL query hook

## Definition of Done
- [ ] All controls/search/filters/clear/empty states work in AR/EN desktop/phone and keep map/list state in sync.
- [ ] URL state round-trips on reload/back and map↔list; debounce cancels stale responses; filters combine with AND and dates validated.
- [ ] Active chips/count/empty state accessible; mobile sheet full-width and returns to map/list; no horizontal overflow.
- [ ] Notes/entity reference never appear in search hints or query behavior; performance UI target measured.
- [ ] Traceability/ledger updated; human review sign-off; commit `TASK-020: ...`.
