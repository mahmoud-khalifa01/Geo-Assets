# 03 – Conceptual Data Model

Phase: Design · Version: 2 (aligned to 2026-12-23 decisions) · Date: 2026-12-23
Technology-neutral: entities, attributes, relationships and rules only. Physical design (types, spatial indexes, storage) belongs to Technical Planning.

```mermaid
erDiagram
  CATEGORY ||--o{ ASSET : classifies
  USER ||--o{ ASSET : "created / updated / archived"
  ASSET }o--|| NUMBER_SEQUENCE : "issued from (global)"
```

## Entities

### USER
| Attribute | Notes | Rule |
|-----------|-------|------|
| name | required display name | |
| username | required, unique (case-insensitive at login), Admin-set | RULE-003 |
| role | `admin` \| `viewer` | RULE-001 |
| state | `active` \| `inactive` | RULE-023 |
| last sign-in at | technical metadata | FEAT-003 AC7 |
| preferred language | `ar` \| `en`, default `ar` | RULE-025 |
| created at / by, updated at / by | technical metadata | |

No email address. There is no self-registration, no self-service password change, no temporary-password flag and no forced first-login password change (A-03, Q-016, RULE-026). Credentials/password hash and lockout counters are technical concerns defined in Technical Planning.

### CATEGORY
| Attribute | Notes | Rule |
|-----------|-------|------|
| name (Arabic) | required, unique among Arabic names (case-insensitive per engineering design) | RULE-013 |
| name (English) | required, unique among English names (case-insensitive per engineering design) | RULE-013 |
| state | `active` \| `inactive` | RULE-014 |
| created / updated stamps | technical metadata | |

Flat categories only: no code, no subcategories, no custom attributes. Initial data: light poles (`أعمدة الإنارة` / `Light poles`), trees (`أشجار` / `Trees`), signs (`لوحات إرشادية` / `Signs`).

### ASSET
| Attribute | Notes | Rule |
|-----------|-------|------|
| number | system-generated unique identifier, immutable, never reused (also after archive); no business-mandated format | RULE-005 |
| name | required, free text as typed, max 100 characters | RULE-007, RULE-019, RULE-030 |
| category | required → CATEGORY; changing it keeps the asset number | RULE-007, RULE-029 |
| status | current status only: `good` \| `needs_maintenance` \| `out_of_service`, required | RULE-008, Q-005 |
| location | one WGS84 point (latitude, longitude), required; must be inside Saudi Arabia; editing replaces the value and no location history is kept | RULE-010, Q-003, Q-021 |
| notes | optional text as typed, max 1,000 characters; not searched; visible to every permitted user | RULE-017, RULE-021, Q-025 |
| image | optional, at most one, JPG/PNG max 5 MB; can be replaced or removed | RULE-016 |
| registered at | system timestamp at creation, read-only | RULE-009 |
| created at / by, updated at / by | technical metadata | RULE-018 |
| archived at / by | empty unless soft-archived; archived assets are excluded from lists, search, map, dashboard and nearby detection and cannot be viewed or restored through the application | RULE-011 |
| version | changes on every save; used to detect concurrent edits | RULE-031 |

No entity reference field. No status history entity (FEAT-008, RULE-012, RULE-028 dropped per Q-005/A-08). There is no maintenance-request or work-order entity (Q-006). There is no business audit/change-log entity; technical/security logs are an engineering concern (Q-019).

### NUMBER_SEQUENCE
One global monotonic counter (engineering detail) that issues the next asset number. Only increases; a number is never reissued, including after archive. The exact display format is an engineering choice (no business-mandated format, Q-001); changing a category never changes an asset number (RULE-029).

### SYSTEM SETTINGS (conceptual)
`nearby radius = 10 m` (distance equal to the radius is included; same category only), `image max size = 5 MB`, `asset name max length = 100`, `notes max length = 1,000`, `session idle timeout = 30 min`, `session absolute timeout = 12 h`, `lock after 5 failures for 15 min`, `Kingdom bounds` for rejecting outside-Kingdom locations, and base-map configuration (style URL/attribution; OSM or Esri Hybrid, no paid service without approval) (NFR-MAINT-001). Final security parameters are recorded in Technical Planning per A-12.

## Enumerations (bilingual labels)

| Value | English | Arabic |
|-------|---------|--------|
| `good` | Good condition | بحالة جيدة |
| `needs_maintenance` | Needs maintenance | يحتاج إلى صيانة |
| `out_of_service` | Out of service | خارج الخدمة |
| `admin` | System Admin | مدير النظام |
| `viewer` | Viewer | مستخدم الاستعراض |
| `active` / `inactive` | Active / Inactive | نشط / غير نشط |

## Integrity rules at a glance

1. Asset number never changes and is never reused; archived assets keep their number.
2. A category cannot be deleted while any asset (archived or active) references it (RULE-014). Inactive categories cannot be chosen for new assets or category changes; existing assets keep them.
3. Visible-asset queries (list, map, search, dashboard, nearby) always exclude archived assets (RULE-011, RULE-015, RULE-024).
4. Only the current status is stored; assigning a new status replaces the old value and writes no history (Q-005).
5. At least one active Admin always exists; an Admin cannot deactivate their own account or change their own role (RULE-023).
6. All location writes must be inside Saudi Arabia; outside points are rejected (RULE-010).
7. Concurrent edits use the `version` attribute; a stale save is rejected and no silent overwrite occurs (RULE-031).

## Volumes (NFR-CAP-001)

10,000 assets initially (design for 50,000), ≤ 10,000 images (one per asset), 50 user accounts (not necessarily concurrent sessions), 3–20 categories. No status history, location history or business audit rows are stored.
