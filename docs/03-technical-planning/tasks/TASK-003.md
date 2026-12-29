# TASK-003 – API foundation: config, errors, validation, logging and OpenAPI

**Type:** Backend / Enabler · **Wave:** S0 – Foundations · **Status:** In progress — implementation complete; pending human review · **Date:** 2026-12-23 (updated 2026-12-28)
**Estimate:** AI 6.0 h · Human review/QA 1.5 h · Total 7.5 h
**Dependencies:** TASK-001, TASK-002
**Basis:** ADR-005, ADR-011, [../03-security-and-compliance.md](../03-security-and-compliance.md), NFR-SEC-006/007/MAINT-001

## Scope
- Fastify application bootstrap: typed env configuration, settings loader/cache (60 s), PostgreSQL pool (Kysely) and transactional helper, Health endpoint `GET /health` (DB probe, no internals).
- Central `problem+json` error handler with stable codes/fields; request-id; zod validation adapter; no stack/SQL leakage.
- pino structured logging with redaction of password, cookie, CSRF/authorization headers and secrets; security-event helper (login success/failure/lockout, user create/role/state, password reset, asset create/update/archive, category delete).
- OpenAPI contract wiring: lint/validation CI check against `api/openapi.yaml`; route role declaration registry (enforced fully in TASK-005). No CORS; JSON body limit; graceful shutdown.
- Security headers at API where applicable; no business audit/status-history logging module.

## Technical specification
- Errors: `{type,title,status,code,detail?,fields?,retryAfterSeconds?}` with `application/problem+json`; validation errors 422, malformed 400, unknown route 404 problem.
- Logs JSON; never log request bodies for auth/upload; include actor id when authenticated, event type, request id, status, latency. Security events are technical logs only (no audit table/UI).
- Settings loader reads typed rows from `settings` (nearby radius, name/notes limits, image bytes, session settings, lockout, Kingdom bounds, map config); missing or invalid values fail validation. Map provider selection from env is handled in TASK-016.
- `GET /health` public, `x-roles [public]`; all other routes require session (TASK-004/005).
- OpenAPI 3.1 `x-roles`, `x-features`, `x-tasks` validated by CI; operation set stays at 24.

## Traceability
- **Supporting features:** all backend features; primary FEAT-001, FEAT-002 (API foundation enabler)
- **Acceptance criteria implemented:** none directly (enabler)
- **Rules/NFRs:** NFR-SEC-006, NFR-SEC-007, NFR-SEC-008, NFR-MAINT-001, ADR-011
- **Screens:** none
- **Planned tests:** TC-124 (ZAP/scan groundwork), TC-125 (logs redaction/events), TC-133 (settings loading)
- **Code paths:** `apps/api/src/server.ts`, `config`, `errors`, `logging`, `settings`, `health`

## Definition of Done
- [x] Health endpoint returns DB status without leaking credentials; error contract fixtures pass; validation errors map to 422 problem details.
- [x] Logs tests prove redaction of sensitive fields and presence of required security events; no audit/history table or module.
- [x] Settings loader validates values and changes behaviour without code edits where consumed.
- [ ] OpenAPI lint passes in CI; route registry rejects any route without role declaration once TASK-005 lands. *(Contract check runs inside `pnpm test` and passes locally; CI passed on `49775e2`. The registry already rejects undeclared routes.)*
- [ ] Traceability/ledger notes updated; human review sign-off; commit `TASK-003: ...`. *(Traceability/ledger updated 2026-12-28; commit `49775e2`; human review pending.)*
