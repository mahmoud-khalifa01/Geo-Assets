# TASK-001 – Monorepo scaffold, tooling and CI

- **Type:** Enabler
- **Estimate:** 2 ideal days
- **Depends on:** –
- **Status:** Planned (provisional)

## Traceability
- **Enables:** FEAT-001
- **Screens:** –
- **Rules:** –
- **NFRs:** NFR-MAINT-001, NFR-SEC-006
- **Note:** enabler task – no acceptance criteria of its own; accepted when the tasks that depend on it pass.

## Technical specification
- Create `apps/web` (Vite+React+TS), `apps/api` (Fastify+TS), `packages/shared` (zod schemas, enums, constants such as status values, password policy, limits).
- Tooling: pnpm workspaces, ESLint + Prettier, `tsc --noEmit`, Vitest, commit hooks; `.editorconfig`; `.env.example` (no secrets).
- CI (GitHub Actions or equivalent): install, lint, typecheck, unit tests, build images, `npm audit`/licence check, OpenAPI lint (`api/openapi.yaml`).
- Branch/commit convention from the implementation skill (`TASK-nnn:` prefix).
- Enables every later task; first consumer: FEAT-001 login.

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
