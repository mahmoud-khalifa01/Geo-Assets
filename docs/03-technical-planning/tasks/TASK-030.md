# TASK-030 – Demo data seeding tool

- **Type:** Tooling
- **Estimate:** 2 ideal days
- **Depends on:** TASK-009, TASK-007
- **Status:** Planned (provisional)

## Traceability
- **Implements:** FEAT-019 (AC1, AC2, AC3, AC4, AC5)
- **Enables:** FEAT-019
- **Screens:** –
- **Rules:** RULE-005, RULE-009, RULE-012, RULE-018
- **NFRs:** NFR-SEC-008, NFR-CAP-001

## Technical specification
- CLI `pnpm seed --assets 10000 [--seed 42]` using the **domain services** (not raw inserts) so numbers, history, stamps follow the rules; deterministic with a seed.
- Creates 3 categories (if absent), `demo.admin` and `demo.viewer` with documented demo passwords (non-production only), assets clustered around Riyadh, Jeddah, Dammam, Makkah, Madinah; 70/20/10 status split; ≈ 2% near-duplicate pairs < 10 m for demos; random registration dates over 12 months; a few Arabic and English names.
- `pnpm seed:reset` deletes only seeded rows (tagged by `created_by` demo users / `seed_run_id` in a side table).
- Refuses when `APP_ENV=prod` and when real users exist (guard test).

## Acceptance (derived from the linked acceptance criteria)
- **FEAT-019.AC1** – Given an empty non-production environment, when the seed command runs, then it creates the 3 initial categories, one Admin and one Viewer demo account, and about 10,000 assets with plausible Saudi coordinates.
- **FEAT-019.AC2** – Given the seed, then statuses and categories are distributed (e.g. 70% good, 20% needs maintenance, 10% out of service; categories mixed) and a set of near-duplicate pairs (< 10 m) exists for demonstrating FEAT-013.
- **FEAT-019.AC3** – Given the seed ran, then a reset command removes the seeded data.
- **FEAT-019.AC4** – Given a production configuration, then the seed command refuses to run.
- **FEAT-019.AC5** – Given seeded assets, then their numbers, registration dates, history and audit stamps follow RULE-005, RULE-009, RULE-012 and RULE-018.

## Planned tests
TC-109, TC-110, TC-111, TC-112, TC-113

## Definition of done
- [ ] Specification above implemented; no behaviour outside linked FEAT/RULE (otherwise raise a change request).
- [ ] Automated tests written and passing for every linked acceptance criterion (test names start with their `TC-nnn`).
- [ ] Lint, type-check and build pass in CI; no new high/critical dependency advisories.
- [ ] All user-visible strings exist in Arabic and English (UI tasks) / stable error codes documented in OpenAPI (API tasks).
- [ ] Traceability matrix TASK column updated with the code location; ADR/docs updated if a decision changed.
