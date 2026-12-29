# Architecture Decision Records

Phase: Technical Planning · Date: 2026-12-23

All ADRs below are **final for the Technical Planning gate**: every business question that affected them is resolved (Q-001…Q-033, A-01…A-12) and the stack was approved in principle (React/TypeScript/Node.js/Fastify/PostgreSQL/PostGIS/MapLibre). They take effect when the Project Owner approves Technical Planning in [STATUS.md](../../process/STATUS.md). No ADR is blocked by an open question.

| ADR | Decision | Status |
|-----|----------|--------|
| [ADR-001](ADR-001.md) | TypeScript end to end: React SPA + Node.js API in one monorepo | Final for Technical Planning gate |
| [ADR-002](ADR-002.md) | PostgreSQL 16 + PostGIS with `geography(Point,4326)` | Final for Technical Planning gate |
| [ADR-003](ADR-003.md) | MapLibre GL JS with configurable style/attribution; OSM default local/demo, Esri Hybrid alternative; no paid service without approval | Final for Technical Planning gate (Q-010 resolved) |
| [ADR-004](ADR-004.md) | Map data: compact active point list + client-side clustering | Final for Technical Planning gate |
| [ADR-005](ADR-005.md) | Server-side sessions in `__Host-ga_session` cookie; Argon2id; username + password only; `Authenticator` extension point | Final for Technical Planning gate (Q-016 resolved) |
| [ADR-006](ADR-006.md) | One optional image: staged upload, re-encode with sharp, S3-compatible storage | Final for Technical Planning gate |
| [ADR-007](ADR-007.md) | Archive (soft delete) with no restore; optimistic locking; no status/location history | Final for Technical Planning gate (Q-004/Q-005/Q-019 resolved) |
| [ADR-008](ADR-008.md) | Global asset-number sequence `GA-00000001`; immutable, never reused, no category code | Final for Technical Planning gate (Q-001 resolved) |
| [ADR-009](ADR-009.md) | i18next, logical CSS, Arabic/English, API returns codes | Final for Technical Planning gate |
| [ADR-010](ADR-010.md) | Containerised local/POC deployment; no production hosting now; future hosting/Saudi residency as a new ADR | Final for Technical Planning gate (Q-015 resolved) |
| [ADR-011](ADR-011.md) | REST + OpenAPI 3.1 contract (24 operations) with `problem+json` errors | Final for Technical Planning gate |
| [ADR-012](ADR-012.md) | Multi-client authentication transport: Web cookie + CSRF now; Bearer Token prepared for mobile | Final for Technical Planning gate (extends ADR-005) |
| [ADR-013](ADR-013.md) | Free public demo on Render and Neon, synthetic data only; photos in the database there | Proposed (CR-008) |

Change control: any change to an accepted ADR needs a change request in [../../process/change-requests.md](../../process/change-requests.md) and, if it affects approved scope or gates, Project Owner approval.
