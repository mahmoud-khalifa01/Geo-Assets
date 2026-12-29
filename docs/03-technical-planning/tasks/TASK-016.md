# TASK-016 – Client configuration endpoint and base-map provider configuration

**Type:** Backend / Config · **Wave:** S2 – Assets core · **Status:** In progress — implementation complete; pending human review · **Date:** 2026-12-23 (updated 2026-12-29)
**Estimate:** AI 3.0 h · Human review/QA 1.0 h · Total 4.0 h
**Dependencies:** TASK-003, TASK-002
**Basis:** ADR-003, OpenAPI `GET /config`, FEAT-010, FEAT-012, Q-010, NFR-HOST-001/MAINT-001

## Scope
- Implement `GET /config` (Admin and Viewer) returning limits, bounds and map configuration from settings/environment.
- Configure two map presets: `osm` (local/demo default) and `esri-hybrid` (alternative) via `MAP_PROVIDER` / `MAP_STYLE_URL` / `MAP_ATTRIBUTION`; never return a paid API key/secret.
- Add local style preset JSON contract and deployment host/attribution requirements for nginx CSP; no production hosting/service.

## Technical specification
- **Response (`ClientConfig`):** `nearbyRadiusMeters` (settings), `nameMaxLength=100`, `notesMaxLength=1000`, `imageMaxBytes=5242880`, `kingdomBounds` (settings), `map:{provider,styleUrl,attribution,initialCenter,initialZoom}`. Initial center on Saudi Arabia (e.g. `{lat:23.8859,lng:45.0792}`, zoom ≈5). Values ints/numbers/strings, no undefined.
- **Provider allow-list:** `MAP_PROVIDER` default `osm`; valid `osm` | `esri-hybrid`; invalid/missing attribution fails startup/config validation safely (no silent empty attribution). Default local/demo presets served by web at `/maps/osm-raster-style.json` and `/maps/esri-hybrid-style.json`, selected by `/config`; `MAP_STYLE_URL` override only if deployment explicitly sets an allowed style URL, `MAP_ATTRIBUTION` required non-empty. The presets include raster tile sources, required attribution string (`© OpenStreetMap contributors` for OSM; Esri-required attribution for Esri) and glyph/label setup; no API key fields.
- **CSP/hosts contract:** document tile hosts per provider so TASK-031 nginx config allowlists `connect-src`/`img-src` from the configured provider; changing provider uses configuration + allowed host list, not screen code. No paid provider/key/cloud contract added.
- **Local/demo only:** OSM public tiles intended only for low-volume internal demo; no production load; initial frame KSA; attribution always returned for UI and never hidden.
- Bounds/limits read from settings (60 s cache) so change without code (TC-133). Unknown settings fail validation at startup (fail safe). No write endpoint for config in POC.

## Traceability
- **Features:** FEAT-010, FEAT-012
- **Acceptance criteria implemented:** FEAT-010.AC1 (initial Kingdom frame config), FEAT-010.AC7 (configurable provider/attribution fallback contract), FEAT-012.AC5 (client/server share Kingdom bounds)
- **Rules/NFRs:** RULE-010 (Kingdom bounds); NFR-HOST-001, NFR-MAINT-001, ADR-003, ADR-010
- **Screens:** SCR-004 map init; SCR-007 location bounds
- **Planned tests:** TC-060, TC-069, TC-131, TC-133
- **Code paths:** `apps/api/src/config/*`, `apps/web/public/maps/*.json`, env example/docs

## Definition of Done
- [ ] `/config` matches OpenAPI and returns complete limits/bounds/map settings; both roles allowed; no secrets/keys in response.
- [ ] Provider allow-list, attribution non-empty and invalid config fail-safe tests pass; provider change is config-only per documented host list.
- [ ] Style presets served locally with visible attribution; initial KSA framing config verified.
- [ ] No production deployment/paid map service/key or cloud dependency introduced; limitations documented in risk register/ADR.
- [ ] Traceability/ledger updated; human review sign-off; commit `TASK-016: ...`.
