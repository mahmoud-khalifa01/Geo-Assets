# 01 – Brief Digest

Phase: Analysis · Version: 1 (final, updated 2026-12-23) · Date: 2026-12-23 · Source: [brief.md](../00-brief/brief.md)

Everything below is taken from the brief. Nothing is added here as a decision; gaps are in [02-questions.md](02-questions.md).

## 1. Business context

A public-facilities management entity (KSA) wants a **simple** web system to inventory field assets, record their data and geographic locations, and follow their condition.

## 2. Actors

| Actor | Source | Can | Cannot |
|-------|--------|-----|--------|
| **System Admin** (مدير النظام) | Users | Manage assets and categories; see all data and indicators | – (not stated) |
| **Viewer** (مستخدم الاستعراض) | Users | View assets, search them, browse them on the map | Edit anything |

Implicit actor not named in the brief: whoever creates user accounts (see Q-008).

## 3. Business requirements (atomic)

| ID | Requirement (English paraphrase) | Brief section |
|----|----------------------------------|---------------|
| BR-001 | The system has exactly two user types: System Admin and Viewer. | Users |
| BR-002 | Admin can manage assets and asset categories, and see all data and indicators. | Users |
| BR-003 | Viewer can view assets, search them and browse them on the map, without editing. | Users |
| BR-004 | The system lets users register assets and manage them. | Asset Management |
| BR-005 | Each asset holds: asset number, name, category, status, geographic location, image, notes, registration date. | Asset Management |
| BR-006 | Asset statuses are: Good condition, Needs maintenance, Out of service. | Asset Management |
| BR-007 | Admin can add, edit and delete assets. | Asset Management |
| BR-008 | The system supports managing asset categories (e.g. light poles, trees, signage). | Asset Categories |
| BR-009 | The map lets the user set the asset location when registering it. | Interactive Map |
| BR-010 | The map shows all assets. | Interactive Map |
| BR-011 | The map distinguishes assets by status. | Interactive Map |
| BR-012 | Selecting an asset on the map shows its data. | Interactive Map |
| BR-013 | The map supports search and filtering. | Interactive Map |
| BR-014 | The map helps identify geographically close assets to avoid registering the same asset twice. | Interactive Map |
| BR-015 | Dashboard shows total number of assets. | Dashboard |
| BR-016 | Dashboard shows number of assets by category. | Dashboard |
| BR-017 | Dashboard shows number of assets by status. | Dashboard |
| BR-018 | The system is a web application. | General |
| BR-019 | Supports Arabic and English. | General |
| BR-020 | Works on desktop and mobile through the browser. | General |
| BR-021 | Intended for use inside Saudi Arabia. | General |
| BR-022 | Initial scale: 50 users and 10,000 assets. | General |
| BR-023 | The user experience must be simple and easy. | General |
| BR-024 | Data protection and user permissions must be considered. | General |

## 4. Scope as stated

- **In scope:** everything in BR-001 … BR-024.
- **Not mentioned (unknown, to be decided by answers, not assumed):** user account management, login method, asset history/audit, maintenance workflow, data import/export, GPS capture, offline use, reports, notifications, integrations, hosting model. See Q-001 … Q-032.

## 5. Constraints (from the brief)

- Web application only; desktop and mobile browsers.
- Arabic + English.
- KSA usage (implies data-residency and regulatory questions: Q-015).
- Initial load: 50 users, 10,000 assets.

## 6. Observations that shaped the questions

1. **"Admin adds/edits/deletes assets" but Viewer cannot edit** – the brief does not say who captures data in the field, or who creates accounts.
2. **Duplicate detection (BR-014)** has no distance, no rule on whether it blocks, and no statement of which assets are compared.
3. **Asset fields (BR-005)** do not say which are mandatory, whether number is generated, whether there is one image or many, or whether text is bilingual.
4. **"Delete" (BR-007)** and **status** (BR-006) have no stated lifecycle: soft vs hard delete, change history, reasons.
5. **Categories (BR-008)** are examples only; no rule on subcategories, custom attributes, or deleting a category in use.
6. **Map (BR-009…014)** names no provider; provider choice affects cost, licensing, Arabic labels and data residency.
7. **"Data protection" (BR-024)** is not measurable yet.
8. **Dashboard (BR-015…017)** says counts only; viewer access to it is not stated (BR-002 gives indicators to Admin).
9. **10,000 assets on one map (BR-010, BR-022)** is a performance design driver (clustering / viewport loading).

## 7. Candidate feature areas (historical preview; delivered in 03-features.md)

Shown in the first digest to preview the shape of the next step. These became `FEAT-nnn` in [03-features.md](03-features.md) after the questions were answered.

| Area | BR covered |
|------|-----------|
| Access & user management | BR-001, 002, 003, 024 |
| Asset categories | BR-008 |
| Asset CRUD (+ image, notes, status) | BR-004, 005, 006, 007 |
| Map: view, status symbology, details popup | BR-010, 011, 012 |
| Map: location picking at registration | BR-009 |
| Search & filter (list + map) | BR-003, 013 |
| Duplicate / nearby asset detection | BR-014 |
| Dashboard | BR-015, 016, 017 |
| Bilingual UI (AR/EN, RTL/LTR) | BR-019 |
| Responsive / mobile experience | BR-020, 023 |
| Non-functional: scale, security, KSA hosting | BR-021, 022, 024 |

## 8. Risks identified at this stage

| Risk | Why | Mitigation |
|------|-----|-----------|
| Map provider / data-residency decision late | Drives cost, licence terms and architecture | Q-010, Q-015 answered before Technical Planning |
| Scope creep into maintenance management | Status "needs maintenance" invites work orders | Q-006 |
| Duplicate-detection rule too strict / too loose | Wrong distance frustrates field users | Q-011, test with realistic data |
| Poor connectivity in the field | Brief says nothing on offline | Q-018 |
| Arabic/English data mixing | User-entered text in two languages | Q-020 |
