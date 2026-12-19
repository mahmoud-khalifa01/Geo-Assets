# 03 – Conceptual Data Model

Phase: Design · Version: draft 1 (provisional) · Date: 2026-12-19
Technology-neutral: entities, attributes, relationships and rules only. Physical design (types, spatial indexes, storage) belongs to Technical Planning.

```mermaid
erDiagram
  CATEGORY ||--o{ ASSET : classifies
  ASSET ||--|{ STATUS_HISTORY : records
  USER ||--o{ ASSET : "created / updated / deleted"
  USER ||--o{ STATUS_HISTORY : "changed by"
  CATEGORY ||--|| NUMBER_SEQUENCE : "issues numbers"
```

## Entities

### USER
| Attribute | Notes | Rule |
|-----------|-------|------|
| name | required | |
| email | required, unique | RULE-003 |
| role | `admin` \| `viewer` | RULE-001 |
| state | `active` \| `inactive` | RULE-023 |
| must change password | true after admin sets temporary password | RULE-026 |
| last sign-in at | | FEAT-003 AC6 |
| preferred language | `ar` \| `en`, default `ar` | RULE-025 |
| created at / by, updated at / by | | |

(Credentials/password hash are a technical concern for Technical Planning.)

### CATEGORY
| Attribute | Notes | Rule |
|-----------|-------|------|
| name (Arabic) | required, unique | RULE-013 |
| name (English) | required, unique | RULE-013 |
| code | 2–5 capital letters, unique; locked once any asset (deleted included) uses it | RULE-013 |
| state | `active` \| `inactive` | RULE-014 |
| created / updated stamps | | |

Initial data: light poles `LP`, trees `TR`, signs `SG`.

### ASSET
| Attribute | Notes | Rule |
|-----------|-------|------|
| number | `<category code>-<6 digits>`, generated, unique, immutable, never reused | RULE-005, RULE-029 |
| name | required, free text as typed | RULE-007, RULE-019 |
| category | required → CATEGORY | RULE-007 |
| status | `good` \| `needs_maintenance` \| `out_of_service`, required | RULE-008 |
| location | one WGS84 point: latitude, longitude; required | RULE-010 |
| entity reference | optional text ≤ 50 | RULE-006 |
| notes | optional text ≤ 2,000 | RULE-017 |
| image | optional, one, JPG/PNG ≤ 5 MB | RULE-016 |
| registered at | system timestamp at creation, read-only | RULE-009 |
| created at / by, updated at / by | | RULE-018 |
| deleted at / by | empty unless soft-deleted | RULE-011 |
| version | changes on every save; used to detect concurrent edits | A-11 |

### STATUS_HISTORY
| Attribute | Notes | Rule |
|-----------|-------|------|
| asset | → ASSET | RULE-012 |
| from status | empty for the first entry | |
| to status | | |
| changed at, changed by | | |

Immutable; kept when the asset is soft-deleted or restored.

### NUMBER_SEQUENCE
One counter per category code. Only increases; a number is never reissued, including after deletion (RULE-005, FEAT-007 AC4). The code stays reserved even if the category is later deactivated.

### SYSTEM SETTINGS (conceptual)
`nearby radius = 10 m`, `image max size = 5 MB`, `notes max length = 2,000`, `session timeout = 30 min`, `lock after = 5 failures for 15 min`, `Kingdom bounds` for the outside-area warning (NFR-MAINT-001).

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

1. Asset number never changes and is never reused.
2. A category cannot be deleted while any asset (deleted or not) references it (RULE-014); its code cannot change either.
3. Visible-asset queries (list, map, search, dashboard, nearby) always exclude soft-deleted assets (RULE-011, RULE-015, RULE-024).
4. Every status assignment produces a history entry; unchanged status does not (RULE-012).
5. At least one active Admin always exists (RULE-023).

## Volumes (Analysis NFR-CAP-001)
10,000 assets (design for 50,000), 1–3 history entries each, ≤ 10,000 images, 50 users, 3–20 categories.
