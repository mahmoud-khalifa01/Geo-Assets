# FEAT-002 — Role-based access control: test cases

Phase: Testing · Version 1 · 2026-12-30 · Results: [ledger](../../traceability/ledger.md). Test data and rules: [test plan](../README.md).

### TC-007 — Viewer sees no management controls

**FEAT-002.AC1** · P1 · Levels: E · SCR-003 · TASK-017, 018

**Before:** V1 signed in; D-ASSETS.

**Steps**

1. Visit Map, List, Details, Dashboard, the marker card, the sidebar and the user menu.
2. Repeat at 360 px.

**Expected**

- No add, edit, archive, category or user control anywhere, including the phone "+" button.
- All read-only screens open.

**Existing tests:** `apps/web/src/__tests__/shell.test.tsx`, `tests/e2e/src/admin.spec.ts`. **Execution:** Automated. The browser test runs in English only.

> Criterion: Given a Viewer, when they browse any screen, then no create/edit/archive and no user or category management controls are shown; read-only screens including Dashboard remain available.

### TC-008 — Viewer cannot write through the API

**FEAT-002.AC2** · P1 · Levels: I, S · SCR-014 · TASK-005

**Before:** V1 session with a valid CSRF token; row counts noted.

**Steps**

1. Call every write operation of the contract with a valid body.

**Variants:** POST/PATCH/DELETE `/assets` · POST `/uploads/images` · POST/PATCH/DELETE `/categories` · GET/POST/PATCH `/users`, PUT/POST password

**Expected**

- 403 `FORBIDDEN` each time.
- Row counts and `updated_at` values are unchanged.
- Logout and language change stay allowed.

**Existing tests:** `apps/api/src/__tests__/authorization.integration.test.ts`. **Execution:** Automated.

> Criterion: Given a Viewer, when they call any write endpoint directly (create, edit, archive, category or user management), then the server answers *forbidden* and nothing changes.

### TC-009 — Viewer reads the dashboard

**FEAT-002.AC3** · P2 · Levels: I, E, S · SCR-013 · TASK-005, 015, 029

**Before:** V1 signed in.

**Steps**

1. Open `/dashboard`.
2. Call `GET /dashboard`.

**Expected**

- Page and API answer 200 with the same numbers as for A1.

**Existing tests:** `apps/api/src/__tests__/authorization.integration.test.ts`, `apps/web/src/__tests__/admin.test.tsx`. **Execution:** Automated below E; new E2E.

> Criterion: Given a Viewer, when they open the Dashboard (UI or API), then read-only access is granted (RULE-024).

### TC-010 — Viewer sees every active asset

**FEAT-002.AC4** · P1 · Levels: E · SCR-004 · TASK-017, 019, 021

**Before:** D-ASSETS.

**Steps**

1. Compare total and items of list and map between A1 and V1.

**Expected**

- Identical total and assets; the archived asset S04 is missing for both.

**Existing tests:** `tests/e2e/src/platform.spec.ts`. **Execution:** Automated. The browser test runs in English only.

> Criterion: Given a Viewer, when they open the map or list, then they see all non-archived assets (RULE-027).

### TC-011 — Admin may use every feature

**FEAT-002.AC5** · P2 · Levels: I, E · SCR-003 · TASK-005, 006, 017

**Before:** A1 signed in.

**Steps**

1. Call every operation of the contract as Admin.
2. Visit every screen.
3. Try the self-protection exceptions of TC-015 and TC-017.

**Expected**

- Every allowed operation succeeds.
- Only the self-protection rules refuse.

**Existing tests:** `apps/api/src/__tests__/authorization.integration.test.ts`, `apps/web/src/__tests__/shell.test.tsx`. **Execution:** Automated below E; new E2E.

> Criterion: Given an Admin, when they use any feature allowed by these rules, then access is granted (except the self-protection rules in RULE-023).

### TC-012 — Role change applies on the next request

**FEAT-002.AC6** · P1 · Levels: I, E · SCR-012 · TASK-005, 006

**Before:** V1 has an open session; A1 signed in elsewhere.

**Steps**

1. A1 changes V1 to Admin; V1 opens `/admin/users` without signing in again.
2. A1 changes V1 back; V1 sends a write request.

**Expected**

- Access is granted, then refused with 403, in the same session.
- The menu of V1 follows after a reload.

**Existing tests:** `apps/api/src/__tests__/authorization.integration.test.ts`, `apps/api/src/__tests__/users.integration.test.ts`. **Execution:** Automated below E; new E2E.

> Criterion: Given a user whose role was changed, when their next request arrives, then the new role applies.
