# FEAT-001 — Login and logout: test cases

Phase: Testing · Version 1 · 2026-12-30 · Results: [ledger](../../traceability/ledger.md). Test data and rules: [test plan](../README.md).

### TC-001 — Sign in with correct credentials

**FEAT-001.AC1** · P1 · Levels: I, E · SCR-001 · TASK-004, 018

**Before:** D-USERS; signed out.

**Steps**

1. Open `/login`.
2. Enter the username and password of the variant and choose *Sign in*.

**Variants:** Admin A1 · Viewer V1

**Expected**

- Signed in; the Map opens (`/map`).
- `POST /auth/login` returns 200 with the role; the session cookie is set.

**Existing tests:** `apps/api/src/__tests__/auth.integration.test.ts`, `apps/web/src/__tests__/login.test.tsx`, `tests/e2e/src/shell-login.spec.ts`. **Execution:** Automated.

> Criterion: Given an active user, when they submit correct username and password, then they are signed in and land on the Map (Admin and Viewer).

### TC-002 — One generic error for wrong credentials

**FEAT-001.AC2** · P1 · Levels: I, E, S · SCR-001 · TASK-004, 018

**Before:** D-USERS; signed out.

**Steps**

1. Submit each variant on `/login`.
2. Compare text, status and body of the answers.
3. Open `/assets` directly.

**Variants:** Existing username + wrong password · Unknown username + any password · Valid username pattern broken (`a b`) · Empty username; empty password

**Expected**

- Both wrong-credential variants: 401 `INVALID_CREDENTIALS`, identical text and body, username kept, password cleared.
- No session cookie; `/assets` still leads to login.
- Empty fields: inline message, no request sent.

**Existing tests:** `apps/api/src/__tests__/auth.integration.test.ts`, `apps/web/src/__tests__/login.test.tsx`, `tests/e2e/src/shell-login.spec.ts`. **Execution:** Automated.

> Criterion: Given wrong username or password, when submitted, then a single generic error is shown that does not reveal whether the username exists, and no session is created.

### TC-003 — Deactivated account is refused like a wrong password

**FEAT-001.AC3** · P1 · Levels: I, S · SCR-001 · TASK-004, 006

**Before:** X1 is inactive and its password is known.

**Steps**

1. Sign in as X1 with the correct password.

**Expected**

- Same 401 answer and text as TC-002; no session row.
- The log names the reason `inactive_account`; the answer does not.

**Existing tests:** `apps/api/src/__tests__/auth.integration.test.ts`, `apps/api/src/__tests__/users.integration.test.ts`. **Execution:** Automated.

> Criterion: Given a deactivated user, when they submit correct credentials, then sign-in is refused with the same generic error (RULE-023).

### TC-004 — Sign out ends the session

**FEAT-001.AC4** · P1 · Levels: I, E, S · SCR-003, SCR-014 · TASK-004, 017, 018

**Before:** A1 signed in with the session cookie copied aside.

**Steps**

1. Choose *Sign out*.
2. Press the browser Back button.
3. Replay `GET /auth/me` with the copied cookie.

**Variants:** Viewer V1 · Second tab still open on `/assets`

**Expected**

- Login page is shown; Back does not show protected data.
- The replay answers 401.
- The second tab goes to login on its next request.

**Existing tests:** `apps/api/src/__tests__/auth.integration.test.ts`, `apps/web/src/__tests__/shell.test.tsx`, `tests/e2e/src/shell-login.spec.ts`. **Execution:** Automated.

> Criterion: Given a signed-in user, when they sign out, then the session ends and any protected page redirects to the login page.

### TC-006 — Protected URL returns after sign-in

**FEAT-001.AC5** · P1 · Levels: I, E · SCR-003 · TASK-004, 017, 018

**Before:** Signed out.

**Steps**

1. Open the URL of the variant.
2. Sign in on the login page that appears.

**Variants:** `/assets?status=good&q=شجرة` · `/dashboard` · `/admin/users` as Admin · `/admin/users` as Viewer · `/login?next=https://evil.example` · `/login?next=//evil.example`

**Expected**

- Login first, then exactly the requested URL with its query.
- Viewer on an Admin page: *Forbidden* page.
- A foreign address is ignored: the Map opens.

**Existing tests:** `apps/api/src/__tests__/auth.integration.test.ts`, `apps/web/src/__tests__/login.test.tsx`, `apps/web/src/__tests__/shell.test.tsx`, `apps/web/src/__tests__/units.test.ts`, `tests/e2e/src/shell-login.spec.ts`. **Execution:** Automated.

> Criterion: Given an unauthenticated visitor, when they open any protected URL, then they are redirected to login and returned to that URL after signing in.

### TC-134 — Username ignores case, password does not

**FEAT-001.AC6** · P1 · Levels: I, E, S · SCR-001 · TASK-004, 018

**Before:** User `qa.admin1` with password `Abcdefgh12`.

**Steps**

1. Sign in with each variant.

**Variants:** `QA.Admin1` + `Abcdefgh12` · `  qa.admin1 ` + `Abcdefgh12` · `qa.admin1` + `abcdefgh12` · `qa.admin1` + `Abcdefgh12 ` (trailing space)

**Expected**

- Variants 1 and 2 sign in.
- Variants 3 and 4 get the generic error.

**Existing tests:** `apps/api/src/__tests__/auth.integration.test.ts`, `apps/web/src/__tests__/login.test.tsx`. **Execution:** Automated below E; new E2E.

> Criterion: Given a username typed with different letter case, when the correct password is submitted, then sign-in succeeds (RULE-003); given a password with different letter case, then sign-in fails (RULE-004).

### TC-005 — Password set by an Admin works directly

**FEAT-001.AC7** · P2 · Levels: I, E · SCR-001 · TASK-004, 006, 018, 028

**Before:** A1 signed in.

**Steps**

1. Create a user with password P1; sign in as that user.
2. As A1 reset the password to P2; sign in with P2.

**Expected**

- Both sign-ins open the Map; no change-password step or screen appears.

**Existing tests:** `apps/api/src/__tests__/users.integration.test.ts`, `apps/web/src/__tests__/login.test.tsx`. **Execution:** Automated below E; new E2E.

> Criterion: Given an Admin sets or resets a user's password, when the user signs in with that password, then they are signed in without a forced password-change step (RULE-026).
