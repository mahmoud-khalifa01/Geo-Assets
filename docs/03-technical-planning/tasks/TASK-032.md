# TASK-032 – Test automation, security, accessibility, performance and NFR verification suite

**Type:** QA / Test automation · **Wave:** S4 – Dashboard, demo and QA · **Status:** In progress — suites, load profile and first measurements done; other browsers, devices, ZAP, ASVS and usability open · **Date:** 2026-12-23 (updated 2026-12-29)
**Estimate:** AI 7.5 h · Human review/QA 3.0 h · Total 10.5 h
**Dependencies:** all implementation tasks; can start Playwright harness after TASK-017/018, security/perf after APIs and seed exist
**Basis:** [../quality-matrix.md](../quality-matrix.md), [../04-nfr-plan.md](../04-nfr-plan.md), NFR-SEC/PERF/USA/I18N/COMP/HOST/AVAIL/MAINT, NFR-COMP-001

## Scope
- Build and run the planned automated suites and record future results/evidence per TC; at Technical Planning these are planned, not executed.
- Playwright end-to-end coverage for all active UI criteria on the 12 active screens in `ar` + `en` (RTL/LTR), desktop + mobile (360/390 px) across Chromium, WebKit and Firefox; manual/device checklist for Edge/iOS Safari/Android Chrome where available.
- Security verification: role × operation matrix, session/lockout/CSRF/password/timing tests, upload content tests, log redaction scan, dependency audit, OWASP ZAP baseline against local/demo, ASVS L1 checklist.
- Performance/capacity: k6 API scenarios and UI traces/Lighthouse under documented hardware/network conditions at 10,000 assets and 50,000 spot-check; map payload budget check over TLS proxy. Accessibility axe/keyboard, bilingual key/RTL/visual checks, usability protocol, ops/config/restore evidence.

## Technical specification
- **E2E harness:** Playwright projects `ar`/`en` desktop + mobile; helpers for login (demo real accounts), CSRF-aware API requests, fixtures; each test title prefixed by its TC id so results import into traceability ledger; runs against Compose stack + seed (fast CI fixture and 10k for performance). Every active AC marked E has at least one automated or documented manual case; dropped TCs 047–049 excluded.
- **Security tests:** all 24 OpenAPI operations × roles via TASK-005; auth abuse tests with fake clock where needed (TASK-004/006), CSRF missing/wrong, idle 30 min/absolute 12 h, 5-failure lockout 15 min, 10/min per-IP throttle, reset/deactivation revocations, generic 401 body/timing; image magic-byte/SVG/>5MB/EXIF-GPS strip/private serving/archived 404; logs contain security events and zero secrets; no history/audit/email schema; `npm audit`/lockfile audit triage and ZAP baseline against local/demo URL only with synthetic data; ASVS L1 checklist recorded.
- **Performance protocol:** document CPU/RAM/storage/network for run; seed 10,000 + 50 accounts; k6 20-VU mixed read profile 5 min <1% errors; NFR-PERF-001–004 API/UI targets; payload gzip budgets ≤150 KB @10k and ≤750 KB @50k; browser Lighthouse/trace on representative desktop + mobile CPU; 50,000-asset spot check for caps. Record raw summaries and pass/fail; no tuning without re-estimation if >20% variance (see execution plan).
- **Accessibility/bilingual/device:** axe-core on 12 screens × AR/EN × desktop/phone (no serious/critical); keyboard smoke (login, register, archive, filter, language switch, dialogs); RTL visual/clipping checks incl mixed `dir=auto`; key parity script; touch target 44×44 and 360–1920 overflow checks; browser matrix as above; usability protocol for 5 target users (≥4 unaided task completion; ≤2 min trained Admin phone register) and record outcome/notes.
- **NFR evidence and config:** test settings changes (radius, name/notes limits, session timeouts, map provider) behave without code edits (TC-133); inspect no production hosting/cloud/deploy and seed guards (TC-131); coordinate backup/restore drill evidence with TASK-031 (TC-132). Archive accessibility/performance/usability results per TC in ledger, then Testing phase independently verifies and logs bugs/retests.
- **CI:** split fast (unit/integration + key parity + roles + lint) and nightly/demo workflows (E2E full AR/EN matrix, perf, ZAP, axe) using local containers only; no deploy/publish. Failures output failing TC ids. Raw artifacts stored locally/CI artifacts, not committed huge blobs; summaries linked.

## Traceability
- **Features:** FEAT-018.AC4 (browser support); verifies all active features/NFRs
- **Acceptance criteria implemented:** FEAT-018.AC4 test evidence; verification support for all active ACs TC-001–144 and NFR TC-114–133
- **Rules/NFRs:** NFR-SEC-001–008, PERF-001–004, CAP-001, USA-001/002, I18N-001, COMP-001, HOST-001, AVAIL-001, MAINT-001
- **Screens:** all 12 active screens; SCR-002/010 absent
- **Planned tests:** TC-107; NFR TC-114–133; performance/verification link for TC-078, TC-090, TC-097 plus E-level active AC cases; evidence ledger per [../quality-matrix.md](../quality-matrix.md)
- **Code paths:** `tests/e2e/*`, `tests/security/*`, `tests/perf/*`, `tests/a11y/*`, CI workflows

## Definition of Done
- [ ] Playwright suites, security/abuse tests, k6/Lighthouse profiles, axe/key parity and CI workflows exist and run against local/demo Compose with seed; each test maps to a TC id; no production deploy/secrets/cloud.
- [ ] All planned suites execute and raw evidence with documented conditions is linked in ledger; TC-114–133, TC-107 and performance AC tests report verified results or explicitly logged failures/change requests.
- [ ] Dropped TCs and SCR-002/010 are excluded; no misleading “passed” claims where test not run; independent Testing gate still required.
- [ ] Usability and manual device/browser protocol documented with execution evidence/limitations; config-change and host/backup checks recorded.
- [ ] Traceability/ledger updated; human review sign-off; commit `TASK-032: ...`.
