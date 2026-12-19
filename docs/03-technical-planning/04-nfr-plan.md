# 04 – Non-Functional Plan

Phase: Technical Planning · Version: draft 1 (provisional) · How each NFR in [../01-analysis/04-nfr.md](../01-analysis/04-nfr.md) is met and measured.

| NFR | How it is met | How it is measured | Task | Test (planned) |
|-----|---------------|--------------------|------|----------------|
| NFR-CAP-001 | Indexed schema, compact map payload, stateless API (horizontal scale), 4 vCPU/8 GB sizing is ample | Load test 50 concurrent users on 10,000-asset seed; spot test at 50,000 | TASK-030, TASK-032 | TC-114 |
| NFR-PERF-001 | `/map/assets` compact arrays, gzip, client clustering, no per-marker DOM nodes (WebGL layers) | Lighthouse/trace: map first render ≤ 3 s desktop, ≤ 5 s 4G phone (throttled) | TASK-013, TASK-019 | TC-115 |
| NFR-PERF-002 | Trigram + btree indexes, pagination ≤ 100 | k6: p95 ≤ 1 s for list/search/filter at 10k | TASK-012 | TC-116 |
| NFR-PERF-003 | GiST + `ST_DWithin` | k6: p95 ≤ 1 s (expected ≪ 100 ms) | TASK-014 | TC-117 |
| NFR-PERF-004 | Three grouped counts | k6/Lighthouse ≤ 2 s | TASK-015 | TC-118 |
| NFR-SEC-001 | TLS at proxy, HSTS, secure cookies | SSL scan, header check | TASK-031 | TC-119 |
| NFR-SEC-002 | Argon2id, policy validator shared client/server | Unit tests of policy and hash params; DB inspection shows no plaintext | TASK-004 | TC-120 |
| NFR-SEC-003 | Route role declaration + test that enumerates routes | Automated role × endpoint matrix | TASK-005 | TC-121 |
| NFR-SEC-004 | Session idle/absolute expiry, lockout, cookie flags | Time-travel tests with fake clock; cookie attribute check | TASK-004 | TC-122 |
| NFR-SEC-005 | Magic-byte sniffing, sharp re-encode, size limits | Upload abuse suite incl. EXIF-GPS removal check | TASK-008 | TC-123 |
| NFR-SEC-006 | Parameterised SQL, React escaping, CSP, CSRF token | ZAP baseline scan, manual ASVS L1 checklist | TASK-003, TASK-032 | TC-124 |
| NFR-SEC-007 | Stamps + immutable history | Tests on stamps; attempt to update history fails | TASK-009, TASK-010 | TC-125 |
| NFR-SEC-008 | Minimal user fields; seed uses fake data; prod guard | Data inventory review; seed guard test | TASK-030 | TC-126 |
| NFR-I18N-001 | i18next resource files, lint for hard-coded strings, key parity check | CI check: AR keys = EN keys; visual RTL review of all 14 screens | TASK-017 | TC-127 |
| NFR-USA-001 | Design rules, ≤ 2 taps to main tasks | Moderated test with 5 users, success ≥ 4/5, time ≤ 2 min | – (test activity) | TC-128 |
| NFR-USA-002 | Semantic HTML, labelled controls, focus management, contrast tokens | axe-core in E2E on all screens + manual keyboard pass | TASK-017, TASK-032 | TC-129 |
| NFR-COMP-001 | Browserslist target; no unsupported APIs | Playwright on Chromium/WebKit + manual Edge/iOS Safari/Android Chrome | TASK-032 | TC-130 |
| NFR-HOST-001 | Cloud-agnostic containers; residency decision recorded as ADR once Q-015 answered | Review checklist at release | TASK-031 | TC-131 |
| NFR-AVAIL-001 | Daily backup job, restore documented | Restore drill once before demo | TASK-031 | TC-132 |
| NFR-MAINT-001 | `settings` table + env override | Test that changing the radius setting changes nearby behaviour without code change | TASK-003, TASK-014 | TC-133 |

## Map payload budget (NFR-PERF-001)
Point tuple `[id(36→ short int index), lng, lat, status, categoryId]` – the API sends a table of ids + coordinates as typed arrays/JSON arrays. Budget: ≤ 150 KB gzip at 10,000 assets, ≤ 750 KB at 50,000. If the budget is exceeded the fallback is vector tiles (ADR-004).

## Capacity sizing (POC)
1 API instance (2 vCPU/2 GB), PostgreSQL (2 vCPU/4 GB), 20 GB storage for ~10,000 images (average 400 KB after re-encode ≈ 4 GB + thumbnails).
