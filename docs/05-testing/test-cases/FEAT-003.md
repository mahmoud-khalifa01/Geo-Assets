# FEAT-003 — Manage users: test cases

Phase: Testing · Version 1 · 2026-12-30 · Results: [ledger](../../traceability/ledger.md). Test data and rules: [test plan](../README.md).

### TC-013 — Create a user who can sign in

**FEAT-003.AC1** · P1 · Levels: E · SCR-012 · TASK-006, 028

**Before:** A1 on `/admin/users`.

**Steps**

1. Add a user with name, username, role and a generated password.
2. Sign in as the new user in another browser context.

**Variants:** Role Viewer · Role Admin · Username of 3 and of 64 characters · Username of 2 and of 65 characters; with a space; in Arabic

**Expected**

- Valid variants: the user is listed and can sign in with that role.
- Invalid usernames: inline message, nothing created.

**Existing tests:** `apps/api/src/__tests__/users.integration.test.ts`, `apps/web/src/__tests__/admin.test.tsx`, `tests/e2e/src/admin.spec.ts`. **Execution:** Automated. The browser test runs in English only.

> Criterion: Given an Admin, when they create a user with name, unique username, role and system-set password, then the user can sign in with username and password (FEAT-001 AC7).

### TC-014 — Duplicate username is refused

**FEAT-003.AC2** · P1 · Levels: I, E · SCR-012 · TASK-006, 028

**Before:** User `qa.viewer1` exists.

**Steps**

1. Create a user with the variant.
2. Rename another user to the variant.

**Variants:** `qa.viewer1` · `QA.Viewer1` · username of the deactivated X1 · two requests at the same moment

**Expected**

- 409 `USERNAME_TAKEN`; a message at the username field; the dialog keeps its values.
- Of two simultaneous requests exactly one succeeds.

**Existing tests:** `apps/api/src/__tests__/users.integration.test.ts`, `apps/web/src/__tests__/admin.test.tsx`. **Execution:** Automated below E; new E2E.

> Criterion: Given an existing username (any letter case), when an Admin creates or renames a user with it, then the change is rejected with a clear message.

### TC-015 — Change a role, not the own one

**FEAT-003.AC3** · P2 · Levels: I, E · SCR-012 · TASK-006, 028

**Before:** A1 signed in; V1 exists.

**Steps**

1. Change V1 to Admin and save.
2. Open the own account and try to change the role.
3. Send the same change through the API.

**Expected**

- V1 has the new role.
- The own role control is locked with an explanation.
- API: 409 `SELF_ROLE_CHANGE_FORBIDDEN`.

**Existing tests:** `apps/api/src/__tests__/users.integration.test.ts`, `apps/web/src/__tests__/admin.test.tsx`. **Execution:** Automated below E; new E2E.

> Criterion: Given a user, when an Admin changes their role, then the change is saved (FEAT-002 AC6); an Admin cannot change their own role (RULE-023).

### TC-016 — Deactivate and reactivate

**FEAT-003.AC4** · P1 · Levels: I, E, S · SCR-012 · TASK-005, 006, 028

**Before:** V1 has two open sessions.

**Steps**

1. A1 deactivates V1 and confirms.
2. V1 acts in both sessions and tries to sign in.
3. A1 reactivates V1; V1 signs in.

**Expected**

- Both sessions end on their next request; sign-in gets the generic error.
- After reactivation the old password works.

**Existing tests:** `apps/api/src/__tests__/users.integration.test.ts`, `tests/e2e/src/admin.spec.ts`. **Execution:** Automated. The browser test runs in English only.

> Criterion: Given an active user, when an Admin deactivates them, then they cannot sign in and their open sessions end; reactivating restores access.

### TC-017 — Last Admin and own account are protected

**FEAT-003.AC5** · P1 · Levels: I, E · SCR-012 · TASK-006, 028

**Before:** D-USERS.

**Steps**

1. With A1 as the only active Admin, try to deactivate and to demote A1.
2. With two Admins, A1 tries to deactivate A1.
3. Two Admins deactivate each other at the same moment.

**Expected**

- `LAST_ADMIN` or `SELF_DEACTIVATION_FORBIDDEN` with a clear text; nothing changes.
- After the simultaneous attempt at least one active Admin is left.

**Existing tests:** `apps/api/src/__tests__/users.integration.test.ts`, `apps/web/src/__tests__/admin.test.tsx`. **Execution:** Automated below E; new E2E.

> Criterion: Given the only active Admin, when someone tries to deactivate or demote them, then the action is refused with a message (RULE-023). Given any Admin, when they try to deactivate their own account, then the action is refused.

### TC-135 — Password reset

**FEAT-003.AC6** · P1 · Levels: I, E · SCR-012 · TASK-006, 028

**Before:** V1 is locked after 5 failures and has an open session.

**Steps**

1. A1 resets the password to P2.
2. V1 uses the open session, then the old password, then P2.

**Variants:** Reset of the own password by A1

**Expected**

- The session has ended; the old password fails; P2 works at once in spite of the earlier lock; no forced change.
- Own reset: A1 must sign in again.

**Existing tests:** `apps/api/src/__tests__/users.integration.test.ts`, `apps/web/src/__tests__/admin.test.tsx`, `tests/e2e/src/admin.spec.ts`. **Execution:** Automated. The browser test runs in English only.

> Criterion: Given an existing user, when an Admin resets their password, then the new password works and the previous one no longer does; no forced change at next login.

### TC-018 — Users list and search

**FEAT-003.AC7** · P2 · Levels: E · SCR-012 · TASK-006, 028

**Before:** 30 users, some never signed in.

**Steps**

1. Open the list; compare the columns.
2. Search by part of a name and of a username.
3. Filter and page if offered.

**Variants:** Arabic part of a name · upper-case part of a username · `%` and `_` · no match

**Expected**

- Name, username, role, state and last sign-in are shown; "never" is recognisable.
- Only matching users; wildcards are plain text; empty state for no match.
- No password data in the answer.

**Existing tests:** `apps/api/src/__tests__/users.integration.test.ts`, `apps/web/src/__tests__/admin.test.tsx`. **Execution:** Automated below E; new E2E.

> Criterion: Given the users list, when an Admin opens it, then it shows name, username, role, state and last sign-in, and can be searched by name or username.

### TC-136 — Deactivation keeps the account

**FEAT-003.AC8** · P2 · Levels: I, E · SCR-012 · TASK-006, 028

**Before:** V1 has created nothing; its id is noted.

**Steps**

1. Deactivate V1; look for it in the list.
2. Reactivate V1.
3. Look for a delete action in UI and contract.

**Expected**

- V1 stays listed as inactive with the same id, name and role; no delete exists.

**Existing tests:** `apps/api/src/__tests__/users.integration.test.ts`. **Execution:** Automated below E; new E2E.

> Criterion: Given a user, when an Admin deactivates them, then the account is not permanently deleted and can be reactivated.
