# TASK-003 – API foundation: config, errors, validation, logging, OpenAPI

- **Type:** Enabler
- **Estimate:** 3 ideal days
- **Depends on:** TASK-001, TASK-002
- **Status:** Planned (provisional)

## Traceability
- **Enables:** FEAT-001, FEAT-002
- **Screens:** –
- **Rules:** –
- **NFRs:** NFR-SEC-006, NFR-MAINT-001, NFR-SEC-003
- **Note:** enabler task – no acceptance criteria of its own; accepted when the tasks that depend on it pass.

## Technical specification
- Fastify app factory with typed config (env + `settings` table cache with 60 s refresh), graceful shutdown, `GET /health` (DB check).
- Global error handler producing `application/problem+json` with stable `code`; zod validation → `422` with `fields`; unknown errors → `500` without internals.
- Plugins: pino logger with request id and redaction (`password`, `authorization`, cookies), helmet-style security headers (CSP as in 03-security), body size limits, gzip, rate limiter, CORS disabled (same origin).
- Serve/validate against `api/openapi.yaml` (response schemas checked in tests); route registration helper that **requires** a `roles` declaration (used by TASK-005).
- Time helper (UTC in DB, `Asia/Riyadh` for display only), UUIDv7 generator.

## Acceptance (derived from the linked acceptance criteria)
- Enabler: build, CI and the dependent tasks run on it.

## Planned tests
Covered by the enabled tasks; see quality-matrix.md for NFR tests.

## Definition of done
- [ ] Specification above implemented; no behaviour outside linked FEAT/RULE (otherwise raise a change request).
- [ ] Automated tests written and passing for every linked acceptance criterion (test names start with their `TC-nnn`).
- [ ] Lint, type-check and build pass in CI; no new high/critical dependency advisories.
- [ ] All user-visible strings exist in Arabic and English (UI tasks) / stable error codes documented in OpenAPI (API tasks).
- [ ] Traceability matrix TASK column updated with the code location; ADR/docs updated if a decision changed.
