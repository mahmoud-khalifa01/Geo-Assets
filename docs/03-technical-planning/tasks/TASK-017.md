# TASK-017 – Web foundation: shell, routing, auth guard, API client, i18n, theme, responsive layout

- **Type:** Frontend
- **Estimate:** 6 ideal days
- **Depends on:** TASK-001, TASK-004
- **Status:** Planned (provisional)

## Traceability
- **Implements:** FEAT-017 (AC1, AC2, AC3, AC5), FEAT-018 (AC1, AC2, AC5), FEAT-002 (AC1), FEAT-001 (AC4, AC6), FEAT-006 (AC7)
- **Enables:** FEAT-017, FEAT-018, FEAT-002, FEAT-001
- **Screens:** SCR-003, SCR-014
- **Rules:** RULE-019, RULE-025
- **NFRs:** NFR-I18N-001, NFR-USA-002

## Technical specification
- App shell per SCR-003: desktop top bar, phone header + bottom tabs, FAB slot, user menu, language switch, offline banner; role-aware navigation (`<RequireRole>`; Viewer never gets admin entries).
- React Router with auth guard: unauthenticated → login keeping the requested URL and returning to it after sign-in (FEAT-001 AC6); expired session (401) → SCR-014 *session expired* then login; 403/404 pages (SCR-014).
- API client: typed from OpenAPI, sends `X-CSRF-Token`, maps `problem.code` to i18n keys, retry/offline detection.
- i18n (ADR-009): i18next, `ar` default, persists choice (`PUT /auth/language` + local fallback), sets `<html lang dir>`, **no state loss on switch**; `dir=auto` helper for user text; Latin codes isolated LTR; `Intl` with Western digits and Gregorian dates.
- Design tokens from 04-ui-rules.md (colours, status symbols as shared SVG components), CSS logical properties only, breakpoints 360/768/1200, touch targets ≥ 44 px, visible focus.
- CI checks: AR/EN key parity, no hard-coded strings (lint rule), axe smoke test on shell.

## Acceptance (derived from the linked acceptance criteria)
- **FEAT-017.AC1** – Given any screen, when the user switches the language, then all interface text, validation messages, category names and status names change to the chosen language without losing the user's place or unsaved form data.
- **FEAT-017.AC2** – Given Arabic, then the layout is right-to-left (navigation, forms, tables, icons that imply direction are mirrored); given English, left-to-right.
- **FEAT-017.AC3** – Given the user's choice, then it persists across sessions; a new user sees Arabic (RULE-025).
- **FEAT-017.AC5** – Given dates and numbers, then they are formatted consistently for the language (digit style: Western digits 0–9 in both languages unless changed — A-06).
- **FEAT-018.AC1** – Given widths from 360 px to 1920 px, then every screen is usable with no horizontal page scroll and no overlapping controls.
- **FEAT-018.AC2** – Given touch devices, then interactive controls have a target of at least 44×44 px.
- **FEAT-018.AC5** – Given a first-time user, then the main tasks (find an asset, register an asset, read the dashboard) are reachable from the home navigation in at most two taps/clicks.
- **FEAT-002.AC1** – Given a Viewer, when they browse any screen, then no create/edit/delete/restore controls and no user, category, or dashboard management entries are shown.
- **FEAT-001.AC4** – Given a signed-in user, when they sign out, then the session ends and any protected page redirects to the login page.
- **FEAT-001.AC6** – Given an unauthenticated visitor, when they open any protected URL, then they are redirected to login and returned to that URL after signing in.
- **FEAT-006.AC7** – Given a Viewer, when they attempt to open the edit form or submit an edit, then access is denied (FEAT-002).

## Planned tests
TC-004, TC-006, TC-007, TC-040, TC-098, TC-099, TC-100, TC-102, TC-104, TC-105, TC-108

## Definition of done
- [ ] Specification above implemented; no behaviour outside linked FEAT/RULE (otherwise raise a change request).
- [ ] Automated tests written and passing for every linked acceptance criterion (test names start with their `TC-nnn`).
- [ ] Lint, type-check and build pass in CI; no new high/critical dependency advisories.
- [ ] All user-visible strings exist in Arabic and English (UI tasks) / stable error codes documented in OpenAPI (API tasks).
- [ ] Traceability matrix TASK column updated with the code location; ADR/docs updated if a decision changed.
