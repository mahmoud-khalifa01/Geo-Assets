---
name: technical-planning
description: Technical planning phase for any project using this workflow. Use after the Design gate is approved to decide architecture/stack via ADRs, define data and API contracts, security and NFR plans, write fully specified tasks with estimates, build the Quality Matrix of planned tests, assess risks and an AI-assisted execution plan. No implementation starts until this gate is approved.
---

# technical-planning – Phase 3

Precondition: Design = `Approved` in `STATUS.md`. Read `PROCESS.md`, `project-profile.md`, and all approved analysis/design outputs. Record outputs in the profile's technical-planning folder (default `docs/03-technical-planning/`).

Frameworks/tools (adapt): C4 architecture, ADRs, OpenAPI/contract-first design, OWASP ASVS/security-by-design, ISO/IEC 25010, risk-based test planning, INVEST tasks, earned-value/estimate ranges.

## Steps
1. **Architecture and decisions** → `01-architecture.md`, `adr/ADR-nnn.md`
   - Document context/container components, stack, hosting/deployment, data, auth/security, integrations, observability, backup and constraints. Every significant choice is an ADR with context, options, decision, consequences, status. Do not make business decisions; if an unanswered business question blocks a choice, open a question/CR instead.
2. **Physical data and API contracts**
   - Physical data model/migrations/constraints/indexes/roles (`02-data-physical.md`) consistent with conceptual model and archive/lifecycle rules.
   - API contract `api/openapi.yaml` (or equivalent) with operations, schemas, error contract, roles and trace metadata; validate/lint it. Document permission matrix role × operation/action.
3. **Security and compliance** → `03-security-and-compliance.md`
   - Authentication/session lifecycle, authorization enforced server-side, CSRF, brute-force/session controls, input/file validation, secret handling, logging/monitoring without sensitive data, backup/restore, privacy/regulatory requirements actually in scope. Document limitations/future items rather than silently adding them.
4. **NFR plan** → `04-nfr-plan.md`
   - For each NFR: measurable target, how architecture meets it (e.g. clustering, indexes, caching, payload budgets), how/when measured, test conditions and evidence.
5. **Tasks with full specs** → `tasks/TASK-nnn.md` + `tasks/README.md`
   - Each task: ID, title, type/stream/wave, status `Planned`, scope, technical specification (components/files, API/data/validation/errors/i18n/accessibility), dependencies, linked FEAT/AC/RULE/NFR/SCR, planned TC ids, AI vs human estimate, explicit out-of-scope where useful, and Definition of Done.
   - Enabler tasks carry no AC of their own but list the features/NFRs they serve. Keep tasks independently implementable/reviewable. Every active AC must be covered by ≥1 task; every UI feature by relevant tasks/screens.
6. **Quality Matrix and test plan** → `quality-matrix.md`
   - Allocate planned `TC-nnn` ids once (never reused; dropped ones marked). Cover every active AC and every NFR with ≥1 active TC; map TC → FEAT/AC/NFR, levels (unit, integration/API, E2E/UI, security, performance, accessibility, bilingual/RTL, mobile), planned implementing task(s), test data/fixtures and environment.
   - Define exit criteria per level and release recommendation preview, bug/retest traceability rules, and active vs dropped counts. Planned ≠ executed. Create/refresh `docs/traceability/ledger.md` with empty/pending result structure.
7. **Risks and execution plan** → `risks.md`, `05-execution-plan.md`
   - Risk register with likelihood/impact/mitigation/owner/trigger.
   - Execution plan with AI vs human review/QA hours per task, tools, tests, roles, waves, dependencies/critical path, realistic parallelisation, calendar ranges/assumptions, review gates and re-estimation triggers. State estimates as estimates, not commitments.
8. **Traceability check and gate**
   - Fill TASK column and reverse TASK→FEAT checks in `matrix.md`; reconcile active/dropped counts across features, ACs, NFRs, screens, tasks, TCs and OpenAPI operations.
   - Run `geo-process` traceability check; confirm no implementation started; request Project Owner (and assigned reviewer) approval and record the decision in `STATUS.md`.

## Exit checklist
- [ ] Architecture/stack/hosting decisions recorded as ADRs; no hidden business assumptions.
- [ ] OpenAPI/data/security/NFR plans validated and consistent with approved scope and profile constraints.
- [ ] Every active FEAT/AC/NFR/SCR covered by tasks; every task has a complete spec and DoD; active ACs map to TCs and tasks.
- [ ] Quality Matrix tests/data/exit criteria complete; dropped items marked and excluded.
- [ ] Risk register and AI-assisted execution plan complete with estimates and re-estimation triggers.
- [ ] Matrix + ledger ready, traceability check clean, gate recorded in STATUS.md before Implementation.
