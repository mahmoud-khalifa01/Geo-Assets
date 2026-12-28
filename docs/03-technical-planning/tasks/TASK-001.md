# TASK-001 – Monorepo scaffold, tooling and CI

**Type:** Enabler · **Wave:** S0 – Foundations · **Status:** In progress — implementation complete; pending human review · **Date:** 2026-12-23 (updated 2026-12-28)
**Estimate:** AI 6.0 h · Human review/QA 1.5 h · Total 7.5 h
**Dependencies:** none
**Basis:** ADR-001, ADR-009, NFR-I18N-001, 05-execution-plan.md

## Scope
- Create the pnpm workspace monorepo: `apps/web` (React + Vite + TypeScript), `apps/api` (Fastify + TypeScript), `packages/shared` (zod schemas, enums, limits, error codes, i18n resources), `tests/e2e` (Playwright) and tooling folders.
- Configure TypeScript strict mode, ESLint, Prettier, Vitest and scripts (`dev`, `build`, `lint`, `typecheck`, `test`, `test:e2e`, `i18n:check`).
- Configure CI: frozen-lockfile install, lint, typecheck, unit tests, AR/EN i18n key-parity check and build. No deployment or cloud credentials.
- Add `README` run section, `.gitignore`, `.editorconfig` and `.env.example` without secrets or default production passwords.

## Technical specification
- Node.js current LTS; pnpm workspaces; React 18+, Vite, TypeScript 5+, Fastify 4+, Vitest, Playwright.
- One lockfile; no backend/frontend language split; shared validation lives in `packages/shared` and is imported by both apps (ADR-001).
- i18n check script verifies `ar`/`en` key sets are identical and non-empty (used from TASK-017 onward).
- CI is provider-portable; no production deployment job (ADR-010).

## Traceability
- **Supporting features:** FEAT-017, FEAT-018, all features (foundation)
- **Acceptance criteria implemented:** none directly (enabler)
- **Rules/NFRs:** NFR-I18N-001, NFR-COMP-001 (CI groundwork), ADR-001, ADR-010
- **Screens:** none
- **Planned tests:** TC-127 (key parity/lint part)
- **Code paths:** root workspace files, `packages/shared`, CI workflow

## Definition of Done
- [ ] Fresh clone installs with frozen lockfile; lint, typecheck, unit smoke test, key-parity check and build pass in CI. *(Local 2026-12-28: frozen-lockfile install, lint, typecheck, 24 unit smoke tests, i18n key-parity check and build pass; CI run pending push.)*
- [x] No secrets, no production deploy, no out-of-scope feature code, no stale IDs.
- [x] Shared package export and path aliases verified by a smoke test.
- [ ] Traceability/ledger notes updated; human review sign-off; commit `TASK-001: ...`. *(Traceability/ledger updated; human review sign-off pending.)*
