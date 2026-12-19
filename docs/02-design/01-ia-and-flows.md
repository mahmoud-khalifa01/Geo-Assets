# 01 – Information Architecture and User Flows

Phase: Design · Version: draft 1 · Date: 2026-12-19
Basis: Analysis draft 1 (**provisional**, see [../01-analysis/05-provisional-decisions.md](../01-analysis/05-provisional-decisions.md)). Design was started on the owner's instruction before the Analysis gate was approved; every artifact here inherits the "provisional" status.

## 1. Navigation structure

Two roles, one application. The same screens are shown to both roles; write actions and admin areas are only present for Admin (FEAT-002).

```
Login ── (first sign-in with temporary password) ── Set new password
 │
 └─ App
     ├─ Map  (home)                        Admin · Viewer     SCR-004
     │    ├─ search + filters
     │    ├─ marker card ──► Asset details                    SCR-006
     │    └─ [Admin] Add asset ──► Asset form                 SCR-007
     ├─ Assets (list)                      Admin · Viewer     SCR-005
     │    └─ row ──► Asset details                            SCR-006
     │          └─ [Admin] Edit ──► Asset form                SCR-007
     │          └─ [Admin] Delete ──► Confirm                 SCR-009
     ├─ Dashboard                          Admin only         SCR-013
     └─ [Admin] Administration
          ├─ Categories                                       SCR-011
          ├─ Users                                            SCR-012
          └─ Deleted assets                                   SCR-010
 Header (all screens): language switch AR/EN · user menu (name, role, change password, sign out)   SCR-003
```

### Navigation by device

| | Desktop (≥ 1200 px) | Phone (< 768 px) |
|---|---|---|
| Primary | Top bar with links: Map, Assets, Dashboard*, Administration* | Bottom tab bar: Map, Assets, Dashboard*, More |
| Add asset | Primary button "Add asset"* on Map and Assets | Floating "+" button* on Map and Assets |
| Language / user | Top bar, trailing side | "More" screen and header icon |

\* Admin only. Tablet (768–1199 px) uses the desktop pattern with a collapsible filter panel.

Home after sign-in: Map for both roles (FEAT-001 AC1).

## 2. Flows

Each flow lists the features and acceptance criteria it exercises. Diagrams are Mermaid.

### F-01 Sign in (FEAT-001, FEAT-002)

```mermaid
flowchart TD
  A[Open any URL] --> B{Signed in?}
  B -- no --> C[SCR-001 Login]
  C --> D{Credentials valid and user active?}
  D -- no --> E[Generic error, stay on login] --> C
  D -- yes --> F{Temporary password?}
  F -- yes --> G[SCR-002 Set new password] --> H
  F -- no --> H[Return to requested URL, or Map]
  B -- yes --> H
```
Covers: FEAT-001 AC1, AC2, AC3, AC5, AC6. Sign-out and session expiry → SCR-001 / SCR-014 (AC4).

### F-02 Register an asset on a phone (FEAT-005, FEAT-012, FEAT-013, FEAT-017, FEAT-018)

```mermaid
flowchart TD
  A[Map or list: tap +] --> B[SCR-007 form: Location step first]
  B --> C{Use my location?}
  C -- allow --> D[Pin at GPS position]
  C -- denied / unavailable --> E[Message; tap map to place pin]
  D --> F[Adjust pin]
  E --> F
  F --> G{Outside Kingdom?}
  G -- yes --> G1[Warning, can continue] --> H
  G -- no --> H[Fill name, category, status, optional photo, notes]
  H --> I[Save]
  I --> J{Valid?}
  J -- no --> K[Inline errors] --> H
  J -- yes --> L{Assets within 10 m?}
  L -- yes --> M[SCR-008 nearby warning]
  M -- Cancel / adjust --> F
  M -- View asset --> M1[Open asset, return to form with data kept] --> M
  M -- Continue anyway --> N
  L -- no --> N[Asset created: number + date generated]
  N --> O[SCR-006 details with success message]
```
Covers: FEAT-005 AC1–AC8, FEAT-012 AC1–AC7, FEAT-013 AC1, AC2, AC3, AC8. On desktop the same form shows the map and fields side by side.

### F-03 Find an asset (FEAT-010, FEAT-011, FEAT-014, FEAT-015, FEAT-009)

```mermaid
flowchart TD
  A[SCR-004 Map] --> B[Type text and/or open filters]
  B --> C[Results update on map and list, count shown]
  C --> D{Any result?}
  D -- no --> E[Empty state + Clear filters] --> B
  D -- yes --> F[Tap marker or cluster]
  F -- cluster --> G[Zoom in] --> F
  F -- marker --> H[Card with key data]
  H --> I[View details SCR-006]
  A --> J[Switch to SCR-005 list: same filters kept] --> I
```
Covers: FEAT-010 AC1–AC6, FEAT-011 AC1–AC4, FEAT-014 AC1–AC6, FEAT-015 AC1–AC4.

### F-04 Edit an asset and move it (FEAT-006, FEAT-013, FEAT-008)

```mermaid
flowchart TD
  A[SCR-006 details] --> B[Edit]
  B --> C[SCR-007 form pre-filled; number and date read-only]
  C --> D{Location changed?}
  D -- yes --> E[Nearby check excluding this asset] --> F{Matches?}
  F -- yes --> G[SCR-008 warning] --> H
  F -- no --> H
  D -- no --> H[Save]
  H --> I{Changed by someone else meanwhile?}
  I -- yes --> J[Reload prompt; no overwrite]
  I -- no --> K[Saved; status change adds history entry]
  K --> A
```
Covers: FEAT-006 AC1–AC8, FEAT-013 AC6, FEAT-008 AC1.

### F-05 Delete and restore (FEAT-007)

```mermaid
flowchart TD
  A[SCR-006 details] --> B[Delete]
  B --> C[SCR-009 confirm naming the asset]
  C -- confirm --> D[Soft-deleted, back to list with message]
  C -- cancel --> A
  E[Administration → SCR-010 Deleted assets] --> F[Restore]
  F --> G[Asset back with same number and history]
```
Covers: FEAT-007 AC1–AC5.

### F-06 Administration (FEAT-003, FEAT-004)

```mermaid
flowchart TD
  A[Administration] --> B[SCR-011 Categories]
  A --> C[SCR-012 Users]
  B --> B1[Create / edit AR + EN names + code] --> B2{Used by assets?}
  B2 -- no --> B3[Delete allowed]
  B2 -- yes --> B4[Delete refused; Deactivate offered]
  C --> C1[Create user with temporary password and role]
  C --> C2[Change role / deactivate / reactivate]
  C2 --> C3{Last active Admin?}
  C3 -- yes --> C4[Refused with message]
```
Covers: FEAT-003 AC1–AC6, FEAT-004 AC1–AC7.

### F-07 Dashboard (FEAT-016)
Admin opens Dashboard (SCR-013): sees total, counts by category, counts by status. Viewer has no entry point; a direct URL shows SCR-014 *forbidden* (FEAT-002 AC3, FEAT-016 AC6).

### F-08 Switch language (FEAT-017)
From any screen the header switch toggles Arabic ⇄ English; layout direction flips, labels, category and status names change, unsaved form data and the current position stay (FEAT-017 AC1, AC2).

## 3. Feature coverage by flows

FEAT-019 (demo data seeding) is project tooling and has no user flow or screen.
