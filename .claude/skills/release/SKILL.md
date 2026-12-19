---
name: release
description: Release and deployment phase for GeoAssets. Use after the Testing gate to define release scope, version, release notes, deployment and rollback plan, and to record the release linked to its features and test evidence.
---

# release – Phase 6

Precondition: Testing = `Approved`. Outputs in `docs/06-release/`.
Frameworks: semantic versioning, Keep-a-Changelog, deployment checklist with rollback, smoke tests.

## Steps
1. **Scope**: list the `FEAT` ids included, the tasks and the passing TC runs that justify each. Exclude anything with open blocker/critical bugs or without passing tests.
2. **Version** `REL-x.y.z` (semver; POC releases start `0.x`). Tag the commit.
3. **Release notes** `REL-x.y.z.md`: features (in the owner's vocabulary, Arabic + English if user-facing), fixed bugs `BUG-…`, known issues, upgrade/migration notes.
4. **Deployment plan**: environments, config/secrets, database migrations, data seeding/import, hosting location per the approved decisions, monitoring, backup before deploy.
5. **Rollback plan** and smoke-test checklist executed after deployment.
6. **Traceability**: REL column in the matrix for every included FEAT.
7. **Gate**: Owner + Quality reviewer approve go-live. After deployment record the result and date in the release file and STATUS.md.

## Exit checklist
- [ ] Release scope = features with passing tests only; known issues documented.
- [ ] Deployment and rollback rehearsed or reviewed; smoke test passed on target.
- [ ] Matrix REL column complete; approval logged.
