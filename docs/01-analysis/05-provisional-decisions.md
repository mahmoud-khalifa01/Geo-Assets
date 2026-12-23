# 05 – Decisions and Assumptions (resolved 2026-12-23)

Phase: Analysis · Date: 2026-12-23 · Supersedes the 2026-12-19 provisional version

On 2026-12-23 the Project Owner / Team Lead returned the review decisions: **all 33 questions were answered and all 12 analyst assumptions were confirmed or adjusted**. The features, rules and NFRs in this folder have been updated accordingly. No provisional business decision remains.

Earlier on 2026-12-19 the owner had instructed that work continue on the existing material; those provisional answers are superseded by the decisions below.

## A. Final decisions (answers to Q-001 … Q-033)

| Q | Final decision (2026-12-23) | Affected artifacts |
|---|-----------------------------|--------------------|
| Q-001 | Asset number auto-generated, unique, immutable and non-editable. No mandatory format. No Entity Reference field. | RULE-005, RULE-006 (Dropped), FEAT-005/006/009 |
| Q-002 | One optional image per asset. | RULE-016, FEAT-005/006 |
| Q-003 | Location can be edited; previous locations are not retained (no location history). | RULE-010, FEAT-006 |
| Q-004 | Soft Delete / Archive; archived assets excluded from lists, search, map and indicators. No screen to manage or restore archived assets. | RULE-011, FEAT-007 |
| Q-005 | Current status only; no Status History. | RULE-012 (Dropped), FEAT-008 (Dropped) |
| Q-006 | Record asset status only; no maintenance requests or work orders. | Scope, FEAT-005/006 |
| Q-007 | Flat categories. Arabic and English names mandatory and unique each in its language. No subcategories, no custom attributes, no user-entered category code. | RULE-013, RULE-014, FEAT-004 |
| Q-008 | System Admin creates and manages accounts; no self-registration. | RULE-003, FEAT-003 |
| Q-009 | All users can view all active (non-archived) assets, per role permissions. | RULE-027, FEAT-002/010/014 |
| Q-010 | Engineering chooses a suitable map provider; OSM or Esri Hybrid Basemap acceptable. No paid services without prior approval. | ADR-003 (to update in Technical Planning), FEAT-010/012 |
| Q-011 | Nearby scope 10 m or less, same category only, active assets. Warning shown; Admin may continue. Runs at registration and when location or category changes, excluding the edited asset. | RULE-015, FEAT-005/006/013 |
| Q-012 | Map-based location is mandatory; GPS use is optional. | RULE-010, FEAT-012 |
| Q-013 | Data import out of scope for the current project. | Scope |
| Q-014 | Data export out of scope for the current project. | Scope |
| Q-015 | No production hosting or cloud contracting in the current project. Hosting, security and data-residency considerations documented for the future. | NFR-HOST-001, NFR-SEC-008 |
| Q-016 | Login with username + password only. No email login, Nafath, SSO or MFA in current scope. Usernames unique and case-insensitive at login; passwords case-sensitive. Accounts are deactivated, not permanently deleted. | RULE-003, RULE-004, RULE-023, FEAT-001/003, NFR-SEC-002/004 |
| Q-017 | Two roles only: Administrator and Viewer. Multiple Administrators allowed. | RULE-001, FEAT-002 |
| Q-018 | Online only. | Scope |
| Q-019 | No business audit module or functional change log. Appropriate technical and security logs kept per engineering design; created/updated stamps remain as technical metadata. | RULE-018, NFR-SEC-007 |
| Q-020 | Asset name and notes are single fields in any language; category names required in Arabic and English. | RULE-013, RULE-019, FEAT-017 |
| Q-021 | Assets may be registered inside Saudi Arabia only; locations outside the Kingdom are rejected and cannot be saved. A suitable geographic source is sufficient; no extra geographic studies. | RULE-010, FEAT-012, FEAT-014 |
| Q-022 | Dashboard available to Administrator and Viewer. | RULE-024, FEAT-002/016 |
| Q-023 | Search by asset name or number; filter by category, status and registration date range; list and map results stay synchronized. | RULE-021, FEAT-014/015 |
| Q-024 | Image optional, JPG/PNG, max 5 MB. Camera use optional, not mandatory. | RULE-016, FEAT-005, NFR-SEC-005 |
| Q-025 | Notes visible to all users permitted to view the asset. | RULE-017, FEAT-009 |
| Q-026 | A category linked to any asset (including archived assets) cannot be deleted. Out-of-service assets remain visible among active data. | RULE-011, RULE-014, RULE-020, FEAT-007/016 |
| Q-027 | Registration date auto-generated and non-editable; Gregorian `DD/MM/YYYY`, Riyadh time. | RULE-009, FEAT-005 |
| Q-028 | Initial volume 10,000 assets and 50 user accounts (not necessarily 50 concurrent sessions); not a system maximum. Target page open 3 s, search/filter 2 s under documented test conditions. | NFR-CAP-001, NFR-PERF-001/002 |
| Q-029 | Recent stable versions of Chrome, Edge, Firefox and Safari, including mobile browsers. | NFR-COMP-001, FEAT-018 |
| Q-030 | Simple, practical visual direction approved; provide a Design System and interactive prototype for visual review. | Design phase |
| Q-031 | Backup and restore appropriate to the project; no production SLA or High Availability required at present. | NFR-AVAIL-001 |
| Q-032 | Build an actual runnable, developable application, not a demo-only mockup. Implement approved functions only, with future scalability in mind. | Scope, FEAT-019 |
| Q-033 | Gregorian dates only; no Hijri support. | RULE-009, FEAT-017 |

## B. Analyst assumptions — all resolved

| A | Resolution (2026-12-23) | Used in |
|---|-------------------------|---------|
| A-01 | Agreed: mandatory fields are name, category, status and location; image and notes optional; no entity reference field. | RULE-007 |
| A-02 | Agreed: Admin chooses status; Good can be pre-selected by default. | RULE-008, FEAT-005 |
| A-03 | Adjusted: System Admin sets and resets user passwords. No forced first-login change and no self-service password change in current scope. | RULE-026, FEAT-001/003 |
| A-04 | Agreed and extended: protect the last active Administrator; an Admin cannot deactivate their own account or change their own role. | RULE-023, FEAT-003 |
| A-05 | Agreed with revised limits: asset name max 100 characters; notes max 1,000 characters. | RULE-017, RULE-030 |
| A-06 | Agreed: Arabic default; switch to English; choice retained on the device. | RULE-025, FEAT-017 |
| A-07 | Agreed: Arabic search normalisation without changing stored data or uniqueness rules. | RULE-022 |
| A-08 | Resolved as no status history (dropped). | RULE-012, RULE-028, FEAT-008 (Dropped) |
| A-09 | Agreed: distance equal to 10 m counts as nearby; radius kept in engineering settings without an admin UI. | RULE-015, NFR-MAINT-001 |
| A-10 | Agreed: changing category keeps the original asset number. | RULE-029 |
| A-11 | Agreed: concurrent editing protection handled in the engineering design without unnecessary complexity. | RULE-031, FEAT-006 AC8 |
| A-12 | Agreed: performance targets adopted; session settings, password policy and login-attempt protection are studied and approved in Technical Planning. | NFR-PERF, NFR-SEC-002, NFR-SEC-004 |

## C. What changed since the 2026-12-19 provisional draft

1. **Authentication / accounts:** email login replaced by username + password; usernames unique and case-insensitive; passwords case-sensitive; account deactivation instead of permanent deletion; no forced first-login password change; Admin sets and resets passwords; no self-service password change.
2. **Asset identity and fields:** asset number has no mandated format; Entity Reference field removed (RULE-006 dropped); asset name limited to 100 characters, notes to 1,000.
3. **Status history removed:** FEAT-008, RULE-012 and RULE-028 dropped. Only current status remains.
4. **Delete/restore:** soft delete/archive only; no restore or deleted-asset management screen. Archived assets excluded everywhere except they still block category deletion.
5. **Categories:** no category code field; Arabic and English names each unique in their own language; flat categories only.
6. **Nearby detection:** same category only; active (non-archived) assets only; triggers on registration and on location **or category** change; edited asset excluded; boundary at 10 m inclusive; warning never blocks.
7. **Location:** points outside Saudi Arabia are rejected (previously warning-only); map selection mandatory, GPS optional.
8. **Dashboard:** available to both Administrator and Viewer (previously Admin-only).
9. **Search:** name or number only (notes removed from search fields); filters category, status, registration date range; list/map synchronized.
10. **Dates:** registration date auto-generated, non-editable, Gregorian `DD/MM/YYYY` Riyadh time; no Hijri.
11. **NFRs:** capacity 10,000 assets / 50 user accounts (not 50 concurrent); page open ≤ 3 s, search/filter ≤ 2 s under documented test conditions; browsers add Firefox and mobile browsers; no production hosting in current scope; backup/restore appropriate to project with no production SLA/HA; password policy/session/brute-force settings deferred to Technical Planning.
12. **Scope:** implementation is a real runnable, developable application (not a mockup); import/export, maintenance management, offline, SSO/Nafath/MFA, business audit module remain out of scope.

## D. Downstream impact and gate status

- **Analysis** is updated and submitted for approval.
- **Design** and **Technical Planning** outputs were prepared provisionally on 2026-12-19 and are now **Stale / Changes required**. They will be updated after the Analysis gate is approved, preserving unaffected work and not redoing unaffected documents. Known downstream updates include: SCR for restore/deleted assets, status history and dashboard access; Design System/prototype alignment; data model (username, no category code, no entity reference, no status history, name/notes lengths); API contract; ADRs (map provider, hosting, auth); tasks/tests affected by dropped/changed features; and the execution plan.
- **Implementation** must not start before the Technical Planning gate is approved.
