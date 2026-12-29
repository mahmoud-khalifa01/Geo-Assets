# TASK-022 – Asset details screen (SCR-006)

**Type:** Frontend · **Wave:** S2 – Assets core · **Status:** In progress — implementation complete; pending human review · **Date:** 2026-12-23 (updated 2026-12-29)
**Estimate:** AI 3.5 h · Human review/QA 1.5 h · Total 5.0 h
**Dependencies:** TASK-009, TASK-010, TASK-017
**Basis:** FEAT-009, FEAT-007.AC2, FEAT-017.AC4, design SCR-006, design system

## Scope
- Build desktop and phone asset details for active assets: image or neutral placeholder, number, name, category (interface language), status chip, location coordinates + small map preview/Open in map, notes, registration date, created/updated metadata.
- Admin-only Edit and Archive actions; Viewer read-only. Normal read of archived/missing asset shows SCR-014 not-found (no restore/archived info).
- No status-history section, entity reference or category code. Language switch translates labels/category/status only; user name/notes stay as entered.

## Technical specification
- **Data:** `GET /assets/{id}`; loading skeleton; 404 `ASSET_NOT_FOUND` → SCR-014 Page not found (same for archived and missing, all roles); other errors retry; route back preserves list/filters. Never reveals whether asset was archived.
- **Fields:** number in `<bdi dir="ltr">`; name and notes with `dir="auto"`; category name selected by `lang` from category object; status chip symbol+label localised; notes full text up to 1,000 chars wrapped; registeredAt formatted Gregorian `DD/MM/YYYY` in `Asia/Riyadh`; created/updated timestamps localised (technical metadata only, no history list); map preview uses static/mini MapLibre or thumbnail with pin at location, coordinates `<bdi>` six decimals; *Open in map* navigates `/map` centred on asset (or map screen query), graceful if map/base tiles fail; no entity reference/category code fields.
- **Image:** if `hasImage`, load protected `/api/v1/assets/{id}/image?size=full` with credentials (same-origin cookie), show preview; handle 404/error with placeholder; if no image show neutral localized placeholder (no broken icon). Notes visible to Admin and Viewer.
- **Actions:** Admin header/actions: Edit → `/assets/:id/edit`; Archive → opens confirmation dialog (TASK-026). Viewer sees neither (and API denies). After archive success, navigate to `/assets` with success banner; do not show archived asset again. No restore/deleted-asset action.
- **Language/mobile/a11y:** switching language while on details updates labels/category/status and keeps name/notes unchanged; phone single-column layout with readable map/thumbnail and 44px actions; image alt localized generic; landmark/headings/focus; small map non-interactive preview should not trap keyboard except *Open in map* link.

## Traceability
- **Features:** FEAT-009, FEAT-017, FEAT-006, FEAT-007
- **Acceptance criteria implemented:** FEAT-009.AC1–AC6; FEAT-017.AC4; supports FEAT-006.AC7 (Viewer no edit control) and FEAT-007.AC2
- **Rules/NFRs:** RULE-011, 017, 018, 019, 027; NFR-I18N-001, NFR-USA-002, NFR-PERF-001
- **Screens:** SCR-006, SCR-014 (404); link to SCR-007, SCR-009, SCR-004
- **Planned tests:** TC-044, TC-050, TC-051, TC-052, TC-053, TC-101, TC-139
- **Code paths:** `apps/web/src/features/assets/AssetDetailsPage.tsx`, image/detail components

## Definition of Done
- [ ] All required fields render in AR/EN with mixed-direction correctness; no status-history/entity-reference/category-code UI or data request.
- [ ] Admin sees Edit/Archive, Viewer does not; archived/missing returns not-found screen for both roles; no restore/archived banner.
- [ ] Image loads privately or placeholder appears cleanly; notes visible; map preview/Open in map handles provider failure.
- [ ] Language switch and mobile layout verified; keyboard/screen-reader labels pass; key parity holds.
- [ ] Traceability/ledger updated; human review sign-off; commit `TASK-022: ...`.
