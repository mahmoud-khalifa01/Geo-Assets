# Run 1 — 2026-12-30

Build `da9e626` on `main` (CI green). Outcomes: [ledger, section 2](../../../traceability/ledger.md). Summary: [test report](../../report.md).

| Tester | Scope | Folder |
|--------|-------|--------|
| Functional (independent agent) | 113 cases in the browser, Arabic and English | [func](func/) |
| API (independent agent) | 81 cases over HTTPS, seed, configuration, contract | [api](api/) |
| Security (independent agent) | 25 cases, sample of the ASVS checklist | [sec](sec/) |
| Test lead (the AI that also implemented the application) | Load, screen times, repetition of the sign-in timing | [lead](lead/) |

The three agents used the role descriptions of the public repository SQA-AGENTS (functional, API and security tester; commit 1db632f) and started without the implementation history.

Each folder has `results.json` (one entry for each case: what was checked and what was not), `findings.json` (steps, expected, actual, repeats), `spec_questions.json` and `suggestions.json`. The agents' `Partial` is recorded as `Blocked` in the ledger until the rest is done. Some early browser runs in `func/runs` contain failures caused by the test script; the corrected runs have the suffix `-2`. Only the screenshots of findings are kept.

`test-scripts.zip` holds the scripts of all testers. Test passwords are removed; they belonged to databases that existed only for this run.

**Environment E1:** cloud Linux with 2 vCPU and 8 GB (the plan asks for 4 vCPU); Node, PostgreSQL 16 with PostGIS and nginx with TLS, without containers; photos in the database instead of MinIO; Chromium only; map tiles answered locally; own database for each tester (200 to 10,000 assets), synthetic data.
