# NFR measurements during implementation, 2026-12-29 (TASK-032)

Taken by the implementer (AI). They are not TR rows: independent testing has not started, and the
code was not committed yet when they were taken.

**Environment:** Linux, 2 vCPU, 8 GB RAM (the plan asks for 4 vCPU), PostgreSQL 16 + PostGIS and the
API without containers, web build behind nginx with TLS and `deploy/nginx.conf.template`, 10,000
seeded assets. Map tiles were answered locally, so the speed of a real tile server is not included.

## API under load (TC-114, 116, 117, 118)

`tests/perf/read-profile.js`, k6 1.4.0, 20 virtual users, 5 minutes: 5,805 requests, 0 failed.

| Request | p95 | Target |
|---------|-----|--------|
| List | 127 ms | 1,000 ms |
| Search | 67 ms | 1,000 ms |
| Map points | 170 ms | 1,000 ms |
| Nearby | 46 ms | 1,000 ms |
| Dashboard | 51 ms | 1,000 ms |

## Screens (TC-115, 116, 118)

Chromium, cache off, software rendering, slowest of three runs.

| Screen | Desktop, 20 Mbps / 40 ms | Phone, 9 Mbps / 170 ms, CPU 4x slower | Desktop target |
|--------|--------------------------|----------------------------------------|----------------|
| Map ready with its data | 1.6 s | 3.8 s | 3 s |
| Assets list | 0.9 s | 1.7 s | 3 s |
| Search result | 0.4 s | 0.4 s | 2 s |
| Dashboard | 0.9 s | 1.6 s | 3 s |

## Map payload

| Assets | `/map/assets`, gzip, before CR-007 | After CR-007 | Budget |
|--------|------------------------------------|--------------|--------|
| 10,000 | 306 KB (missed) | 112 KB | 150 KB |
| 50,000 | 1,560 KB (missed) | 570 KB | 750 KB |

Before, the random asset ids alone took 202 KB. [CR-007](../../process/change-requests.md) replaced
them with the counter of the asset number. The load and screen timings above were taken before
that change and not repeated.

## 50,000 assets, single requests

Map points 0.27–0.36 s, list 0.02–0.04 s, search 0.09 s, dashboard 0.03 s.

## Dependencies (TC-124, audit part)

`pnpm audit` first reported 5 critical and 4 high findings. After updating MapLibre 4 → 5, React
Router 6 → 7, Vite 5 → 6 and Vitest 2 → 4, none is critical and two are high:

| Package | Why it stays |
|---------|--------------|
| `decode-uri-component` (through `minio` 8.0.7, its latest version) | Slow on crafted input; here it only reads addresses that the API builds for its own MinIO |
| `parse5` (through `jsdom`) | Test tool only, not part of the application |

## Not done

Continued in the [verification of 2026-12-30](2026-12-30-verification.md). Still open: physical phones; usability test with five
people; moderated check of the 2-minute registration on a phone.
