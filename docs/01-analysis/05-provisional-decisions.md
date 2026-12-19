# 05 – Provisional Decisions and Assumptions (for team-lead review)

Date: 2026-12-19

On 2026-12-19 the project owner instructed: *work on what exists now; changes will be discussed with the team lead later.* Therefore every proposal in [02-questions.md](02-questions.md) was recorded as a `PROVISIONAL` answer, and the features were written on top of them. None of this is a client decision yet.

**Use this file in the review.** "Change impact" says how much downstream work is affected if the decision changes: **Low** = parameter or wording · **Med** = one feature or screen · **High** = data model, architecture or several features.

**Routing:** all open questions, proposals and missing business points go to the **team lead** first (owner's decision, 2026-12-19). The team lead decides which go on to the client.

## D. Short list for the team lead

Ordered by how much changes if the answer differs. Full detail in sections A and B below.

| # | Decision needed | Q | If answered differently |
|---|-----------------|---|-------------------------|
| 1 | **POC scope and purpose:** scalable base with all 19 features, or a lighter demo? | Q-032 | Whole scope |
| 2 | **Hosting and Saudi regulation** (data residency, PDPL, NCA) | Q-015 | Architecture, services allowed |
| 3 | **Map provider** (OSM-based, Google, ArcGIS, national base map) | Q-010 | Cost, licence, integration |
| 4 | **Custom attributes or subcategories** per category | Q-007 | Data model |
| 5 | **Maintenance management** in or out | Q-006 | New module |
| 6 | **Data-level permissions** (Viewer sees everything?) and a **third role** for field staff | Q-009, Q-017 | Permission model |
| 7 | **Login method:** email + password vs Nafath / organisation SSO | Q-016 | Authentication design |
| 8 | **Offline field use** | Q-018 | Architecture |
| 9 | **Bilingual data entry:** one free-text field or AR + EN fields | Q-020 | Data model, search |
| 10 | **Duplicate rule:** radius (10 m?), warn vs block, scope | Q-011 | Rule parameters / behaviour |
| 11 | **Asset number format** and the entity's existing numbers | Q-001 | Numbering, import |
| 12 | **Delete model, history, image count, import/export** | Q-004, Q-005, Q-002, Q-013, Q-014 | Medium each |
| 13 | **Analyst assumptions** A-01 … A-12 (yes/no each) | section B | Low–Medium |

## A. Provisional decisions (answers to Q-001 … Q-033)

| Q | Provisional decision | Where used | Change impact |
|---|----------------------|------------|---------------|
| Q-001 | Auto number `<CAT>-<6 digits>` + optional entity reference text | RULE-005, RULE-006, FEAT-004/005 | Med |
| Q-002 | One image per asset | RULE-016, FEAT-005/006 | Med |
| Q-003 | Location replaced on edit, no history | RULE-010, FEAT-006 | Med |
| Q-004 | Soft delete, Admin can restore | RULE-011, FEAT-007 | Med |
| Q-005 | Status history without reason | RULE-012, FEAT-008 | Low–Med |
| Q-006 | Status only, no maintenance workflow | scope | **High** if changed (new module) |
| Q-007 | Flat categories with AR/EN names + code, no custom attributes | RULE-013/014, FEAT-004 | **High** if custom attributes are needed |
| Q-008 | Admin creates users; no self-registration | RULE-003, FEAT-003 | Med |
| Q-009 | All users see all assets | RULE-027 | **High** if data-level restriction is needed |
| Q-010 | OpenStreetMap-based map via a provider to be chosen | NFR-HOST-001, FEAT-010 | Med–High (cost, licence, residency) |
| Q-011 | 10 m, warn-only, same category first, runs on create and move | RULE-015, FEAT-013 | Low (value) / Med (blocking behaviour) |
| Q-012 | Map click + "use my location" GPS | FEAT-012 | Low |
| Q-013 | No import in POC | scope | Med–High if required |
| Q-014 | No export in POC | scope | Med |
| Q-015 | Any cloud for POC without real data; KSA hosting for production | NFR-HOST-001 | **High** (architecture, map provider) |
| Q-016 | Email + password, no MFA, no SSO | RULE-004, FEAT-001 | Med–High if SSO/Nafath |
| Q-017 | Two roles only; several Admin accounts | RULE-001 | Med–High if a third role |
| Q-018 | Online only | scope | **High** if offline needed |
| Q-019 | Created/updated stamps only, no audit module | RULE-018, NFR-SEC-007 | Med |
| Q-020 | Free text as typed; category names bilingual | RULE-019 | **High** if all fields bilingual |
| Q-021 | KSA default view, WGS84, warn outside the Kingdom | RULE-010 | Low |
| Q-022 | Dashboard is Admin-only | RULE-024, FEAT-016 | Low |
| Q-023 | Text + category/status/date filters, list and map | FEAT-014/015 | Low |
| Q-024 | Image optional, JPG/PNG ≤ 5 MB, camera on mobile | RULE-016 | Low |
| Q-025 | Notes visible to everyone | RULE-017 | Low |
| Q-026 | Used category: deactivate not delete; out-of-service shown | RULE-014, RULE-020 | Low |
| Q-027 | Registration date system-generated, read-only | RULE-009 | Low |
| Q-028 | 10k assets, 50 concurrent, map < 3 s with clustering | NFR-PERF/CAP | Med |
| Q-029 | Latest 2 versions of Chrome, Edge, Safari, Chrome Android | NFR-COMP-001 | Low |
| Q-030 | Neutral simple theme | Design | Low |
| Q-031 | Production availability/backup decided before production | NFR-AVAIL-001 | Med |
| Q-033 | Gregorian dates only (Design) | 04-ui-rules.md | Low |
| Q-032 | POC = scalable base covering features FEAT-001…019, demo data ≈ 10,000 assets | Whole scope | **High** |

## B. Analyst assumptions not covered by any question

Proposed by the analyst to make rules complete. Each needs a yes/no from the owner or team lead.

| A | Assumption | Used in |
|---|------------|---------|
| A-01 | Mandatory asset fields are name, category, status and location; image, notes, entity reference are optional | RULE-007 |
| A-02 | New asset status is chosen by the Admin, with *Good* pre-selected | RULE-008 |
| A-03 | New users get an Admin-set temporary password and must change it at first sign-in; no email delivery in the POC | RULE-026, FEAT-003 |
| A-04 | The last active Admin cannot be deactivated or demoted | RULE-023 |
| A-05 | Notes limited to 2,000 characters | RULE-017 |
| A-06 | Arabic is the default language; Western digits (0–9) are used in both languages | RULE-025, FEAT-017 |
| A-07 | Arabic search normalisation (alef/hamza forms, ya/alef-maqsura, ta-marbuta, diacritics, tatweel) | RULE-022 |
| A-08 | Status history is visible to all users who can see the asset | RULE-028 |
| A-09 | A distance equal to the radius counts as nearby; the 10 m radius is a deployment setting | RULE-015 |
| A-10 | Changing an asset's category keeps its original number | RULE-029 |
| A-11 | Concurrent edit of one asset is protected by a "changed since you opened it" warning | FEAT-006 AC8 |
| A-12 | Numeric NFR targets marked *(proposed)* in 04-nfr.md (performance, session timeout, lockout, password length, usability test) | 04-nfr.md |

## C. Items still to confirm at process level

| # | Item |
|---|------|
| 1 | Who is the Quality reviewer approving the gates (STATUS.md) |
| 2 | Language of repository documents |
| 3 | The map provider and hosting choice (Q-010, Q-015) are the two decisions most likely to change architecture |
