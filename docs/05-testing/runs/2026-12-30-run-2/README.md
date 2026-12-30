# Run 2 — 2026-12-30: retest after the fixes

Build: `da9e626` with the fixes of run 1 (the commit that adds `apps/api/migrations/0005_test_run_1_fixes.sql`). Environment E1 as in [run 1](../2026-12-30-run-1/README.md). Outcomes: [ledger](../../../traceability/ledger.md).

1. **First build with the fixes.** The three independent agents of run 1 repeated every finding, the failed cases and the cases near the changed code: 58 browser cases, 82 API cases, 7 security cases ([func](func/), [api](api/), [sec](sec/)). They confirmed 31 of 33 fixes, two in part, and found six smaller bugs that the fixes had caused.
2. **Final build.** Those six and BUG-031 were fixed. The Project Owner then decided to go on without the agents (cost), with the project's `testing` skill and Playwright. The test lead, the AI that also wrote the code, ran the tests in [lead](lead/): no independent check exists for the last seven fixes.

| Final build | Result |
|---|---|
| Playwright, Chromium at desktop size | 63 passed |
| Playwright, Chromium as a phone | 62 passed, 1 skipped (keyboard test) |
| Unit and component tests | 190 passed |
| Database tests | 249 passed |
| Load, screen times, sign-in times | within the limits |

The bugs that can be seen in a browser have their own tests now, most of them in Arabic and English: `tests/e2e/src/run-1-bugs.spec.ts`.

Two failed attempts were caused by the test setup and are not results: the marker count ignored the pixel density of a phone, and the database tests changed the shared passwords while the browser tests ran.
