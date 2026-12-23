---
name: release
description: Release and deployment phase for any project using this workflow. Use after the Testing gate is approved to define release scope and version, release notes, deployment and rollback plan, smoke tests, and to record the release linked to included features/NFRs and passing test results.
---

# release – Phase 6

Precondition: Testing = `Approved` in `STATUS.md`. Read `PROCESS.md`, `project-profile.md`, test report, ledger, matrix and approved hosting/deployment ADRs/constraints. Outputs: profile's release folder (default `docs/06-release/`).

Frameworks: semantic versioning, Keep-a-Changelog style notes, deployment checklist with rollback, smoke tests.

## Steps
1. **Release scope:** list included active `FEAT`/NFRs, tasks and commits, and the passing `TR` result rows that justify each. Exclude anything with open Blocker/Critical bugs or missing required passing tests; any exception needs an approved CR/waiver. Do not include dropped items.
2. **Version:** assign next unused `REL-x.y.z` (project profile defines versioning; POC releases usually `0.x`); tag the release commit.
3. **Release notes:** `REL-x.y.z.md` in user-facing language(s) from the profile: features in owner/user vocabulary, fixed bugs, known issues/limitations, upgrade/migration/config notes, test/verification summary references.
4. **Deployment plan:** approved environment/hosting only; prerequisites, config/environment variables (no secrets in repo), database migrations/backfill, seed/import rules if in scope, TLS/security headers, monitoring/logging, pre-deployment backup, responsible operator, stop/abort conditions. If hosting/regulatory approval is absent, release remains local/demo only — do not invent production deployment.
5. **Rollback plan:** previous version/image/DB restore steps, backup/restore reference, decision owner, data-loss risks, communication. Rehearse/review where feasible.
6. **Smoke tests:** checklist executed after deployment with date/operator/result/evidence; failures trigger rollback or recorded incident/CR.
7. **Traceability:** update `matrix.md` REL column and `ledger.md` release record linking `REL` to passing TRs, included features/NFRs, known open bugs and deployment/smoke result. Update task/release docs and profile facts if approved.
8. **Gate:** request Project Owner (and assigned reviewer) go-live approval per profile; record decision, deployment result and date in the release file and `STATUS.md`. Only then mark Release approved.

## Exit checklist
- [ ] Release scope = features/NFRs with required passing tests only; known issues documented.
- [ ] Deployment and rollback reviewed/rehearsed within approved environment; no unapproved production/paid services.
- [ ] Smoke tests executed or scheduled with owner if gate is go-live approval (never claim unexecuted smoke passed).
- [ ] Matrix REL column and ledger release link complete; approvals recorded.
