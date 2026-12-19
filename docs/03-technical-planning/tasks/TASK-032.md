# TASK-032 – Test automation foundation (E2E, API, performance, accessibility, security scans)

- **Type:** Enabler
- **Estimate:** 4 ideal days
- **Depends on:** TASK-001, TASK-030
- **Status:** Planned (provisional)

## Traceability
- **Implements:** FEAT-018 (AC4)
- **Enables:** FEAT-018, FEAT-002
- **Screens:** –
- **Rules:** –
- **NFRs:** NFR-COMP-001, NFR-USA-002, NFR-SEC-006, NFR-PERF-001

## Technical specification
- Playwright projects: Chromium desktop, WebKit (Safari engine), mobile emulation (Pixel/iPhone sizes 360 and 390 px), languages `ar` and `en` as parameters; fixtures for admin/viewer sessions and the seeded dataset.
- API test harness (supertest/Fastify inject) with isolated DB per run; contract tests against `api/openapi.yaml`.
- k6 scripts for NFR-PERF-002/003/004 and a Lighthouse-CI/trace script for map render NFR-PERF-001; axe-core integration for all 14 screens; OWASP ZAP baseline in CI against the POC env.
- Test-case registry convention: each automated test name starts with its `TC-nnn` id so results feed the traceability matrix (see quality-matrix.md).

## Acceptance (derived from the linked acceptance criteria)
- **FEAT-018.AC4** – Given the supported browsers in NFR-COMP-001, then all features work.

## Planned tests
TC-107

## Definition of done
- [ ] Specification above implemented; no behaviour outside linked FEAT/RULE (otherwise raise a change request).
- [ ] Automated tests written and passing for every linked acceptance criterion (test names start with their `TC-nnn`).
- [ ] Lint, type-check and build pass in CI; no new high/critical dependency advisories.
- [ ] All user-visible strings exist in Arabic and English (UI tasks) / stable error codes documented in OpenAPI (API tasks).
- [ ] Traceability matrix TASK column updated with the code location; ADR/docs updated if a decision changed.
