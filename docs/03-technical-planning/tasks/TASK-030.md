# TASK-030 – Demo data seed and reset tooling

**Type:** Tooling / Enabler · **Wave:** S4 – Dashboard, demo and QA · **Status:** In progress — implementation complete; pending human review · **Date:** 2026-12-23 (updated 2026-12-29)
**Estimate:** AI 4.0 h · Human review/QA 1.0 h · Total 5.0 h
**Dependencies:** TASK-002, TASK-006, TASK-009
**Basis:** FEAT-019, FEAT-013, RULE-005/009/018, NFR-CAP-001, ADR-010

## Scope
- Internal seed tool that runs only against an empty **non-production** environment (local/test/demo Compose or CI): creates the three initial categories, one Admin and one Viewer demo account, and about 10,000 synthetic active assets with plausible coordinates inside Saudi Arabia.
- Distribution ~70% good / 20% needs maintenance / 10% out of service, mixed categories, and deterministic same-category near-duplicate pairs within ≤10 m for FEAT-013 demonstration.
- Reset command that removes only the seeded dataset; production guard; no images/storage dependency by default, no history/audit records.
- Used by performance tests, NFR checks and the demo environment; never exposed as an HTTP endpoint or UI.

## Technical specification
- **Guards:** refuse with non-zero exit and clear message when `APP_ENV=production` (or production configuration detected), or when the target database already has non-seed assets/users; require explicit local/demo/test environment and a confirmation flag for reset. No production bypass/host deployment.
- **Data:** default asset count 10,000 (configurable for fast CI, e.g. 200) with `--seed <n>` deterministic PRNG option; three initial categories with Arabic and English names (documented, e.g. `الطرق / Roads`, `الجسور / Bridges`, `المرافق / Utilities`), all active; aggregate dataset roughly balanced across them. All coordinates within configured Saudi Arabia bounds, clustered around plausible city regions with jitter, 6-decimal storage.
- **Accounts:** usernames `demo.admin` (Admin) and `demo.viewer` (Viewer) using shared username rules; passwords supplied via `DEMO_ADMIN_PASSWORD`/`DEMO_VIEWER_PASSWORD` (or generated once and printed) meeting policy and hashed with Argon2id; never committed, never written to logs in clear, never required to change at login. Both synthetic/non-real; no email.
- **Assets:** insert batches inside transactions using the same asset number sequence (`GA-00000001` …; never `max()+1`), registration dates spread in the past (relative to run date, respecting RULE-009), created_by/updated_by set to demo Admin id (or documented synthetic actor), updated_at ≥ created_at, status distribution rounded to totals, notes short synthetic text (≤1,000), name ≤100; no image rows. Near-duplicate pairs: at least e.g. 20 pairs of same-category assets ≤10 m apart (e.g. 3–8 m), other categories may be adjacent to prove no cross-category warning. `version=1`, no status/location history; no audit rows.
- **Reset:** removes seeded assets and associated uploads/rows (none by default), then seed accounts/categories only if they match deterministic seed identifiers and no non-seed references remain; does not delete non-seed data; resets `asset_number_sequence` to 0 only when no assets remain in database; prints counts. Must be safe to re-run in demo/test after failure (idempotent refusal/clean reset documented). Seed SQL uses elevated migration role only for tooling reset; application role keeps no DELETE.
- **Usage/evidence:** commands documented in README (`seed`, `seed:reset`); output summary counts, environment, duration; no secret output. Performance baseline at 10,000 and 50,000-asset optional scale (`--count 50000`) for spot checks (NFR-CAP-001) supported.

## Traceability
- **Features:** FEAT-019, FEAT-013, FEAT-015, FEAT-016 (demo/performance dataset)
- **Acceptance criteria implemented:** FEAT-019.AC1–AC5
- **Rules/NFRs:** RULE-005, 009, 018, 020; NFR-CAP-001, NFR-PERF-001–004, NFR-SEC-008, NFR-HOST-001, ADR-010
- **Screens:** none directly (data for all screens; demo accounts use SCR-001)
- **Planned tests:** TC-109, TC-110, TC-111, TC-112, TC-113, TC-114, TC-126, TC-131
- **Code paths:** `tools/seed/*`, package scripts `seed`, `seed:reset`

## Definition of Done
- [ ] Seed on empty local/demo DB creates 3 categories, demo Admin/Viewer, ~10,000 valid KSA assets with required distributions and same-category pairs ≤10 m; counts/perf timings logged.
- [ ] Number/date/metadata rules verified; no history/audit rows; image-less; deterministic seed reproduces data; no passwords in logs/repo.
- [ ] Reset removes seeded data and is verified on repeat; non-seed data preserved; production configuration refused with non-zero exit.
- [ ] No HTTP endpoint/UI for seeding; docs/commands updated; 50k optional scale documented (spot check only).
- [ ] Traceability/ledger updated with command evidence; human review sign-off; commit `TASK-030: ...`.
