# TASK-018 – Login screen (SCR-001)

**Type:** Frontend · **Wave:** S1 – Access and catalogue · **Status:** In progress — implementation complete; pending human review · **Date:** 2026-12-23 (updated 2026-12-29)
**Estimate:** AI 3.0 h · Human review/QA 1.0 h · Total 4.0 h
**Dependencies:** TASK-017, TASK-004
**Basis:** FEAT-001, FEAT-017.AC6, design SCR-001, OpenAPI `/auth/login`

## Scope
- Build SCR-001 responsive login screen (desktop centred card, phone full-width) in Arabic and English directions.
- Username + password form only; submit loading; generic error; lockout countdown message; signed-in redirect to return URL or `/map`; blocked when already signed in.
- Language toggle available before sign-in; no self-registration, forgot password, email, SSO, MFA or password-change links.

## Technical specification
- **Fields:** username (label, autocomplete `username`, LTR input/lowercase hint, required, 3–64 chars per shared schema); password (label, `current-password`, show/hide toggle accessible, required, case-sensitive, no trim; accepts up to 128). Client validation uses `packages/shared`; server remains authoritative.
- **Submit:** call `POST /auth/login`; on success load `/auth/me` if needed and navigate to sanitized same-origin `returnTo` (`?next=` relative path only, else `/map`); map works for Admin and Viewer. On `401 INVALID_CREDENTIALS` show one generic alert/message not indicating whether username exists; on `423 ACCOUNT_LOCKED` show message with minutes from `retryAfterSeconds`; on `429` generic throttled message; on network error show offline/retry, keep form values (never persist or log the password).
- **Language:** login page strings fully translated; default Arabic RTL; toggle to English LTR before or during login; chosen language saved locally and applied to session preference after sign-in (or `/auth/language` after auth); user-entered username not translated. Browser page title/aria labels translated.
- **Redirects:** unauthenticated protected route → `/login?next=...`; if already authenticated visiting `/login` → `/map`; session-expired message shown from SCR-014 path; logout returns to login. No password-change intermediate screen (SCR-002 does not exist).
- **Accessibility/mobile:** labels associated, visible focus, 44×44 controls, error `role=alert`, no layout overflow at 360/390 px; enter key submits; disabled/loading state prevents double submit.

## Traceability
- **Features:** FEAT-001, FEAT-017, FEAT-002
- **Acceptance criteria implemented:** FEAT-001.AC1–AC7 (UI) as applicable; FEAT-017.AC6; FEAT-017.AC3 (local preference on login)
- **Rules/NFRs:** RULE-004, 025, 026; NFR-I18N-001, NFR-SEC-002/004, NFR-USA-002
- **Screens:** SCR-001; entry/exit to SCR-004 via redirect
- **Planned tests:** TC-001, TC-002, TC-004, TC-005, TC-006, TC-007, TC-100, TC-103, TC-134
- **Code paths:** `apps/web/src/features/auth/LoginPage.tsx`

## Definition of Done
- [ ] Login works in AR/EN and RTL/LTR on desktop/phone; redirects and return URL safe; already-signed-in redirect works.
- [ ] Generic error, lockout minutes, throttled and offline states covered without revealing username existence; no password in logs/state persistence.
- [ ] No self-registration/forgot/email/SSO/MFA/change-password/new-password links exist; screen matches design system tokens.
- [ ] Keyboard/accessibility smoke passes; 360 px no overflow; key parity holds.
- [ ] Traceability/ledger updated; human review sign-off; commit `TASK-018: ...`.
