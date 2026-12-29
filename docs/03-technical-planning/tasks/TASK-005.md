# TASK-005 – Role-based access control and route authorisation tests

**Type:** Backend / Enabler · **Wave:** S1 – Access and catalogue · **Status:** In progress — guard complete; matrix uses stubs for unbuilt operations; pending human review · **Date:** 2026-12-23 (updated 2026-12-29)
**Estimate:** AI 4.0 h · Human review/QA 1.5 h · Total 5.5 h
**Dependencies:** TASK-004
**Basis:** ADR-005, ADR-011, [../03-security-and-compliance.md](../03-security-and-compliance.md), FEAT-002, NFR-SEC-003/004

## Scope
- Implement the session → current user role/state resolution hook and `requireRole` guard for `admin` / `viewer` on every route.
- Route authorisation registry: every Fastify route must declare allowed role(s) in code; CI script enumerates registered routes and compares with the 24 operations/`x-roles` in `api/openapi.yaml`, failing on undeclared/unknown routes or role drift.
- Enforce: unauthenticated 401; authenticated wrong role 403 `FORBIDDEN`; missing/wrong CSRF on non-GET 403; inactive user/session fail closed; archived/missing asset reads 404 (helper used by asset routes).
- Parameterised role × operation test suite covering anonymous, Viewer and Admin for all 24 operations, plus UI guard checks in TASK-017.

## Technical specification
- Authorisation is server-side only; UI hiding is not a control. Viewer is read-only: Dashboard, config, categories read, assets read, map, images allowed; all write/admin routes return `403`.
- Role/state re-read every request; role change applies next request; deactivation blocks immediately (sessions revoked by TASK-006).
- No endpoints for change-password, restore, archived list, status/location history, self-registration or SSO exist; route registry test asserts the 24-operation inventory.
- Common not-found helper for assets queries `assets_visible` so archived and missing are indistinguishable `404 ASSET_NOT_FOUND`.

## Traceability
- **Features:** FEAT-002, FEAT-006, FEAT-007
- **Acceptance criteria implemented:** FEAT-002.AC2–AC6; FEAT-006.AC7 (server denial); FEAT-007.AC4 (server denial)
- **Rules/NFRs:** RULE-001, 002, 011, 023, 027; NFR-SEC-003, NFR-SEC-004
- **Screens:** SCR-014 (403/404 mapping); all screens via role guard
- **Planned tests:** TC-008, TC-009, TC-011, TC-012, TC-016, TC-040, TC-046, TC-121, TC-122
- **Code paths:** `apps/api/src/auth/authorize.ts`, route registry, route inventory script, role-matrix tests

## Definition of Done
- [x] Route enumeration fails CI if a route lacks role declaration or diverges from OpenAPI `x-roles`; 24 operations verified.
- [ ] Matrix tests pass for anonymous/Viewer/Admin across every operation and documented restricted route. *(Passes for all 24, but 19 run against stubs until TASK-006…016 add the real routes.)*
- [x] CSRF/auth error mapping matches problem contract; no write action succeeds for Viewer at API level.
- [x] No hidden/stale endpoint or role bypass; Viewer Dashboard access confirmed.
- [ ] Traceability/ledger updated; human review sign-off; commit `TASK-005: ...`. *(Traceability/ledger updated 2026-12-29; commit `046b526`; human review pending.)*
