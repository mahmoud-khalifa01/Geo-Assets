# TASK-031 – Deployment pipeline, environments, backups

- **Type:** Enabler
- **Estimate:** 4 ideal days
- **Depends on:** TASK-001
- **Status:** Planned (provisional)

## Traceability
- **Enables:** FEAT-001
- **Screens:** –
- **Rules:** –
- **NFRs:** NFR-SEC-001, NFR-HOST-001, NFR-AVAIL-001
- **Note:** enabler task – no acceptance criteria of its own; accepted when the tasks that depend on it pass.

## Technical specification
- Dockerfiles for `web` (nginx serving the Vite build, `/api` proxy, TLS, security headers, 6 MB body limit) and `api`; `docker-compose.yml` for local (Postgres+PostGIS, MinIO, api, web); health checks.
- CI/CD to the POC environment (any cloud, VM or container service) with environment variables/secrets from the platform; migrations run as a release step; `APP_ENV=poc`.
- Backups: nightly `pg_dump` + object-store versioning, 14-day retention, documented restore procedure and one restore drill (NFR-AVAIL-001).
- Runbook: deploy, rollback to previous image, rotate secrets, create admin, view logs.
- Records the hosting provider/region in a new ADR once Q-015 is answered; until then the environment is marked *demo data only*.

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
