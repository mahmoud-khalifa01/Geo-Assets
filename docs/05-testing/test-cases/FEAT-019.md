# FEAT-019 — Demo data seeding (POC tooling): test cases

Phase: Testing · Version 1 · 2026-12-30 · Results: [ledger](../../traceability/ledger.md). Test data and rules: [test plan](../README.md).

### TC-109 — Seed an empty system

**FEAT-019.AC1** · P1 · Levels: U, I · – · TASK-030

**Before:** D-EMPTY, `APP_ENV=demo`.

**Steps**

1. Run `seed`.
2. Run it again.

**Expected**

- 3 categories, `demo.admin`, `demo.viewer`, 10,000 assets, all inside the Kingdom, within 5 minutes.
- The second run refuses and changes nothing.

**Existing tests:** `apps/api/src/__tests__/seed.integration.test.ts`. **Execution:** Automated.

> Criterion: Given an empty non-production environment, when the seed command runs, then it creates the 3 initial categories, one Admin and one Viewer demo account (usernames + passwords), and about 10,000 assets with plausible coordinates inside Saudi Arabia.

### TC-110 — Distribution of the seed

**FEAT-019.AC2** · P2 · Levels: U, I · – · TASK-030

**Before:** D-SEED-10K.

**Steps**

1. Count statuses and categories; look for same-category pairs within 10 m.

**Expected**

- 70/20/10 by status; categories mixed (CR-010: about 47/34/19); 30 or more pairs.

**Existing tests:** `apps/api/src/__tests__/seed.integration.test.ts`. **Execution:** Automated.

> Criterion: Given the seed, then statuses and categories are distributed (e.g. 70% good, 20% needs maintenance, 10% out of service; categories mixed) and a set of same-category near-duplicate pairs (≤ 10 m) exists for demonstrating FEAT-013.

### TC-111 — Reset the seed

**FEAT-019.AC3** · P2 · Levels: U, I · – · TASK-030

**Before:** D-SEED-10K plus one asset and one user made by hand.

**Steps**

1. Run `reset` without and with `--confirm`.

**Expected**

- Without: nothing happens. With: the seeded data is gone, the handmade data stays.

**Existing tests:** `apps/api/src/__tests__/seed.integration.test.ts`. **Execution:** Automated.

> Criterion: Given the seed ran, then a reset command removes the seeded data.

### TC-112 — Seed refuses production

**FEAT-019.AC4** · P1 · Levels: U, I · – · TASK-030

**Steps**

1. Run `seed` and `reset --confirm` with each variant.

**Variants:** `APP_ENV=production` · `APP_ENV` not set

**Expected**

- Refused with a message; no change.

**Existing tests:** `apps/api/src/__tests__/seed.integration.test.ts`. **Execution:** Automated.

> Criterion: Given a production configuration, then the seed command refuses to run.

### TC-113 — Seeded assets follow the rules

**FEAT-019.AC5** · P2 · Levels: U, I · – · TASK-030

**Before:** D-SEED-10K.

**Steps**

1. Check numbers, dates and stamps in the database.

**Expected**

- Unique consecutive numbers, dates not in the future, created/updated filled; no history or audit rows.

**Existing tests:** `apps/api/src/__tests__/seed.integration.test.ts`. **Execution:** Automated.

> Criterion: Given seeded assets, then their numbers, registration dates and created/updated metadata follow RULE-005, RULE-009 and RULE-018; no status history is created.
