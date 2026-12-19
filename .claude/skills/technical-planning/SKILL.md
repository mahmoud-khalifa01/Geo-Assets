---
name: technical-planning
description: Technical planning phase for GeoAssets. Use after the Design gate is approved to decide architecture and stack, define APIs and data model, write tasks with full technical specifications linked to features and screens, and build the Quality Matrix and risk register.
---

# technical-planning – Phase 3

Precondition: Design = `Approved`. Inputs: features, rules, NFRs, screens, conceptual data model. Outputs in `docs/03-technical-planning/`.
Frameworks: C4 model (context + container), ADRs, OpenAPI for contracts, OWASP ASVS, ISO/IEC 25010, risk-based test planning, INVEST tasks.

## Steps
1. **Architecture** `01-architecture.md` (C4 levels 1–2): components, hosting model, map provider integration, storage for images, auth. Every significant choice is an `ADR-nnn` in `adr/` (context, options, decision, consequences) – decisions that depend on an unanswered business question are not made; raise the question.
2. **Data & API**: physical data model (incl. spatial types/indexes, soft-delete/history decisions from the answers), API contract as OpenAPI (`api/openapi.yaml`), permission matrix (role × endpoint/action).
3. **Security & compliance**: authN/authZ, input/file validation, audit logging, secrets, backup; Saudi requirements as decided in the answers (data residency, PDPL, NCA controls where applicable).
4. **Non-functional plan**: how each NFR is met and measured (e.g. map with 10,000 markers – clustering/tiling strategy).
5. **Tasks with specifications** `tasks/TASK-nnn.md`. For each task: title, linked `FEAT`/`SCR`/`RULE`, technical specification (approach, components/files, API, data changes, validation, errors, i18n strings), dependencies, estimate, acceptance (derived from the linked AC), definition of done. Keep tasks small enough to implement and review in one change.
6. **Quality Matrix** `quality-matrix.md`: rows = FEAT (and AC), columns = test levels (unit, integration, API, UI/E2E, security, performance, accessibility, bilingual/RTL, mobile). Each cell names the planned `TC` ids or "n/a + reason". Defines exit criteria per level (coverage, zero open blocker/critical bugs).
7. **Risk register** `risks.md`: risk, likelihood, impact, mitigation, owner.
8. **Traceability**: TASK column filled; every FEAT has ≥ 1 TASK; every TASK has ≥ 1 FEAT.
9. **Gate** – `geo-process` traceability check, then approval by the Owner and the Quality reviewer.

## Exit checklist
- [ ] Architecture, stack and hosting decided via ADRs, no hidden business assumptions.
- [ ] Every FEAT/SCR has tasks; every task has a complete spec and DoD.
- [ ] Quality Matrix covers every AC and every NFR.
- [ ] Risks have mitigations. Matrix updated. Gate approved.
