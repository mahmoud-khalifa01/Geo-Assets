# TASK-017 – Web foundation: shell, routing, auth guard, API client, i18n, theme and responsive layout

**Type:** Frontend · **Wave:** S1 – Access and catalogue · **Status:** In progress — implementation complete; pending human review · **Date:** 2026-12-23 (updated 2026-12-29)
**Estimate:** AI 8.0 h · Human review/QA 2.0 h · Total 10.0 h
**Dependencies:** TASK-001, TASK-004
**Basis:** ADR-005, ADR-009, ADR-011, [../../02-design/05-design-system.md](../../02-design/05-design-system.md), FEAT-002/017/018

## Scope
- React app routes for the 12 active screens: `/login` (SCR-001), shell (SCR-003), `/map` (SCR-004), `/assets` (SCR-005), `/assets/:id` (SCR-006), `/assets/new` and `/assets/:id/edit` (SCR-007), `/admin/categories` (SCR-011), `/admin/users` (SCR-012), `/dashboard` (SCR-013), forbidden/not-found/session-expired states (SCR-014); nearby and archive-confirm are modals (TASK-025/026).
- App shell: brand, top navigation (Map, Assets, Dashboard for both roles; Administration only for Admin, containing Categories and Users), user menu (name, role, Sign out), phone bottom tabs (Map, Assets, Dashboard, More) and FAB for Admin only; no Change-password or archived-assets entries.
- Auth guard, API client, i18n/RTL, design tokens/base components, responsive shell, global states and error pages.

## Technical specification
- **Auth/API:** session cookie sent same-origin (no Authorization storage); API client prefixes `/api/v1`, sends `X-CSRF-Token` from `/auth/me` on non-GET, handles 401 → redirect login with return URL, 403 → SCR-014 forbidden, 404 → not-found state, network/offline banner blocks saves without losing data, 5xx with retry. No tokens in localStorage except non-sensitive language preference.
- **i18n/RTL (ADR-009):** i18next `ar` (default) / `en` JSON resources with key parity check; every label via key; `document.documentElement.lang` and `dir=rtl|ltr`; CSS logical properties only; language switch in shell/login preserving current route, filters, map state and unsaved form data; save preference locally and via `PUT /auth/language` when signed in; numbers Western digits; dates Gregorian `DD/MM/YYYY` in `Asia/Riyadh`; no Hijri; user text rendered with `dir="auto"`, asset numbers/coordinates in `<bdi dir="ltr">`.
- **Design system implementation:** tokens from `05-design-system.md` (colours incl. status colour + shape/icon legend, typography, spacing, radii, 44×44 touch targets, focus ring), shared Button/Field/Input/Select/Dialog/Banner/Toast/Badge/Table/Card/Empty/Loading/Skeleton components; status icons distinct by colour + shape + glyph.
- **Role UI:** Viewer sees read-only screens and no Admin nav/write actions; UI hiding is not security (server TASK-005 enforces). Admin sees full nav. Role change takes effect when `/auth/me` refreshes/next request; route guard uses server role.
- **Responsive:** 360–1920 px no horizontal page scroll; phone bottom navigation/tab behavior from design; dialog focus trap, Escape close, focus restore, skip link, `aria-live` for banners/toasts; loading/empty/error states; 403/404/expired pages in multilingual shell.
- **Out of scope:** no change-password screen, no set-new-password screen, no deleted-assets nav, no offline data cache/sync, no email/SSO controls, no import/export/maintenance UI.

## Traceability
- **Features:** FEAT-001, FEAT-002, FEAT-006, FEAT-007, FEAT-009, FEAT-016, FEAT-017, FEAT-018
- **Acceptance criteria implemented:** FEAT-001.AC4, AC5; FEAT-002.AC1, AC4; FEAT-004.AC7 (read-only category labels); FEAT-006.AC7 (UI denial); FEAT-009.AC2 (UI action visibility); FEAT-016.AC6 (Viewer dashboard nav/controls); FEAT-017.AC1–AC3, AC5; FEAT-018.AC1, AC2, AC5
- **Rules/NFRs:** RULE-001, 002, 023, 025, 027; NFR-I18N-001, NFR-USA-002, NFR-COMP-001, NFR-SEC-001/006
- **Screens:** SCR-003, SCR-014, shell for all 12 active screens
- **Planned tests:** TC-004, TC-006, TC-007, TC-010, TC-011, TC-025, TC-040, TC-051, TC-096, TC-098, TC-099, TC-100, TC-102, TC-104, TC-105, TC-108, TC-127, TC-129
- **Code paths:** `apps/web/src/app/*`, `shell/*`, `api/client.ts`, `i18n/*`, `styles/*`, shared components

## Definition of Done
- [ ] All 12 active routes/shell states reachable; Viewer/Admin navigation and guards match matrix; no out-of-scope nav/routes.
- [ ] AR/EN switch preserves state/data and flips direction; key parity check passes; no hard-coded visible strings in source scan.
- [ ] API CSRF/401/403/404/offline handling verified; unsaved data retained on recoverable errors.
- [ ] Responsive 360/390/768/1280/1920 checks pass with 44×44 touch targets; keyboard/focus basics pass.
- [ ] Traceability/ledger updated; human review sign-off; commit `TASK-017: ...`.
