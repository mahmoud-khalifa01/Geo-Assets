# TASK-028 – Users administration screen (SCR-012)

**Type:** Frontend · **Wave:** S1 – Access and catalogue · **Status:** In progress — implementation complete; pending human review · **Date:** 2026-12-23 (updated 2026-12-29)
**Estimate:** AI 4.0 h · Human review/QA 1.5 h · Total 5.5 h
**Dependencies:** TASK-006, TASK-017
**Basis:** FEAT-003, RULE-003/023/026, design SCR-012, ADR-005/009

## Scope
- Admin-only users list and create/edit/reset-password flows for SCR-012; desktop table and phone cards.
- List shows name, username, role, state, last sign-in and actions Edit / Reset password (for every row including own, per API); search by name or username; role/state filters; paging 25/50/100.
- Create user with name, username, role, Admin-set initial password (generate helper + policy hint); edit name/username/role/state; reset password with confirmation; deactivate/reactivate; no delete, email, forced password change or self-service change-password.

## Technical specification
- **Route/guard:** `/admin/users` Admin only; Viewer direct URL → SCR-014 forbidden; no nav entry for Viewer. No destructive account delete action (deactivate only).
- **List:** `GET /users` with `q` matching name or username, role/state filters, page/pageSize; columns Name, Username (`<bdi dir=ltr>`), Role label localized, State Active/Inactive, Last sign-in (Gregorian `DD/MM/YYYY HH:mm` Riyadh or “Never”), Actions. Empty/loading/error states; no email/phone columns. Inactive badge; last-admin protections enforced by API and messaged.
- **Create dialog:** name required 1–100; username required 3–64, hint lowercase letters/digits/._- and case-insensitive unique, stored lowercase; role Admin/Viewer default Viewer; initial password 10–128 with at least one letter and digit, case-sensitive, show/hide, Generate button using `crypto.getRandomValues` meeting policy; helper text “user signs in with this password directly; no forced change”. No email field. 409 `USERNAME_TAKEN`, 422 field errors, 403/500 mapped and inputs preserved.
- **Edit dialog:** name, username, role, state; disable/explain own role/state controls while server still enforces `SELF_ROLE_CHANGE_FORBIDDEN`/`SELF_DEACTIVATION_FORBIDDEN`; show API `LAST_ADMIN` message; deactivation confirmation explains sessions end immediately and account can be reactivated; state changes apply next request (role) / immediate revocation (deactivation). No password field in edit.
- **Reset password dialog:** requires confirmation; new password + Generate + policy hint; submit `POST /users/{id}/password`; explains all user's sessions end and lockout clears, no forced change; on resetting own account, clear local session and redirect to login; success toast for others. Do not display/log existing password. No change-password link in user menu.
- **Responsive/a11y/i18n:** desktop table, phone cards; dialogs focus trap/Escape/restore, labels/aria, 44 px targets; AR/EN RTL/LTR, user names/usernames direction-safe; no hard-coded strings; no email/delete/temp-password wording.

## Traceability
- **Features:** FEAT-003, FEAT-001, FEAT-002, FEAT-017
- **Acceptance criteria implemented:** FEAT-003.AC1–AC8; FEAT-001.AC7 (UI); FEAT-002.AC6 (role change UI refresh/next request); supports FEAT-017 labels through i18n in all user-facing text
- **Rules/NFRs:** RULE-001, 003, 004, 023, 025, 026; NFR-I18N-001, NFR-USA-002, NFR-COMP-001, NFR-SEC-002/004
- **Screens:** SCR-012, SCR-014 (forbidden)
- **Planned tests:** TC-005, TC-013, TC-014, TC-015, TC-016, TC-017, TC-018, TC-135, TC-136
- **Code paths:** `apps/web/src/features/admin/users/*`

## Definition of Done
- [ ] List/search/filter/paging and create/edit/deactivate/reactivate/reset flows work in AR/EN desktop/phone; username duplicates inline; password policy/generate works; no forced-change step.
- [ ] Last-admin, self-role and self-deactivation refusals surfaced clearly; own password reset ends session and redirects login; deactivation/reactivation effects verified.
- [ ] No email, delete, change-password self-service or temporary-password/force-change wording/fields exist; Viewer forbidden.
- [ ] Dialogs keyboard/focus/aria, 44 px targets, 360 px no overflow, key parity pass.
- [ ] Traceability/ledger updated; human review sign-off; commit `TASK-028: ...`.
