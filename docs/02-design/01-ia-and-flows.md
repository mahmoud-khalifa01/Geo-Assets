# 01 – Information Architecture and User Flows

Phase: Design · Version: 2 (aligned to 2026-12-23 decisions) · Date: 2026-12-23
Basis: [Analysis v2](../01-analysis/03-features.md), [04-nfr.md](../01-analysis/04-nfr.md), and the resolved decisions in [05-provisional-decisions.md](../01-analysis/05-provisional-decisions.md). Screen IDs are indexed in [02-screens.md](02-screens.md); SCR-002 and SCR-010 are retained as **Dropped** IDs and are not part of the application.

## 1. Navigation structure

Two roles, one application. Both roles see Map, Assets and Dashboard; write actions and administration areas are only present for Admin (FEAT-002). There is no self-registration, no self-service password change and no deleted-assets/restore area.

```
SCR-001 Login (username + password)
  │
  └─ App
      ├─ Map (home)                         Admin · Viewer    SCR-004
      │    ├─ search + filters
      │    ├─ marker card ──► Asset details                  SCR-006
      │    └─ [Admin] Add asset ──► Asset form                SCR-007
      ├─ Assets (list)                       Admin · Viewer    SCR-005
      │    └─ row/card ──► Asset details                       SCR-006
      │          └─ [Admin] Edit ──► Asset form                 SCR-007
      │          └─ [Admin] Archive ──► Confirm                 SCR-009
      ├─ Dashboard                           Admin · Viewer    SCR-013
      └─ [Admin] Administration
           ├─ Categories                                       SCR-011
           └─ Users                                            SCR-012
  Header (all screens): language switch AR/EN · user menu (name, role, sign out)   SCR-003
```

**Dropped:** SCR-002 (Set new password – no forced first-login change and no self-service password change; A-03, Q-016) and SCR-010 (Deleted assets – archive only, no restore or deleted-assets screen; Q-004). IDs are kept and never reused.

### Navigation by device

| | Desktop (≥ 1200 px) | Phone (< 768 px) |
|---|---|---|
| Primary | Sidebar with links: Map, Assets, Dashboard, Administration*; can be hidden (CR-006) | The same sidebar, opened over the page (CR-006) |
| Add asset | Primary button "Add asset"* on Map and Assets | Floating "+" button* on Map and Assets |
| Language / user | Top bar, trailing side | Header icons (CR-006) |
| Administration* | Top-bar menu: Categories, Users | "More" screen: Categories, Users |

\* Admin only. Tablet (768–1199 px) uses the desktop pattern with a collapsible filter panel.

Home after sign-in: Map for both roles (FEAT-001 AC1). Dashboard is reachable by both roles (FEAT-016, RULE-024). An Admin sets/resets passwords in Users; users sign in directly with the assigned/reset password and are never forced to change it (RULE-026).

## 2. Flows

Each flow lists the features and acceptance criteria it exercises. Diagrams are Mermaid.

### F-01 Sign in (FEAT-001, FEAT-002)

```mermaid
flowchart TD
  A[Open any URL] --> B{Signed in?}
  B -- no --> C[SCR-001 Login: username + password]
  C --> D{Active user and correct credentials?}
  D -- no --> E[Generic error, stay on login] --> C
  D -- yes --> H[Return to requested URL, or Map]
  B -- yes --> H
```

Covers: FEAT-001 AC1, AC2, AC3, AC5, AC6, AC7. Sign-out and session expiry → SCR-001 / SCR-014 (AC4). Usernames match case-insensitively; passwords are case-sensitive. An Admin-set or reset password signs in with no forced change step.

### F-02 Register an asset on a phone (FEAT-005, FEAT-012, FEAT-013, FEAT-017, FEAT-018)

```mermaid
flowchart TD
  A[Map or list: tap +] --> B[SCR-007 form: Location step first]
  B --> C{Use my location?}
  C -- allow --> D[Pin at GPS position]
  C -- denied / unavailable --> E[Message; tap map to place pin]
  D --> F[Adjust pin]
  E --> F
  F --> G{Pin inside Saudi Arabia?}
  G -- no --> G1[Error: choose a point inside the Kingdom; cannot save] --> F
  G -- yes --> H[Fill name, category, status, optional photo, notes]
  H --> I[Save]
  I --> J{Valid?}
  J -- no --> K[Inline errors] --> H
  J -- yes --> L{Non-archived same-category assets within 10 m?}
  L -- yes --> M[SCR-008 nearby warning]
  M -- Cancel / adjust --> F
  M -- View asset --> M1[Open asset, return to form with data kept] --> M
  M -- Continue anyway --> N
  L -- no --> N[Asset created: number + registration date generated]
  N --> O[SCR-006 details with success message]
```

Covers: FEAT-005 AC1–AC10, FEAT-012 AC1–AC7, FEAT-013 AC1, AC2, AC3, AC5, AC6, AC8. On desktop the same form shows the map and fields side by side. GPS is optional; map selection is mandatory. A location outside Saudi Arabia is rejected and cannot be saved (RULE-010, Q-021).

### F-03 Find an asset (FEAT-010, FEAT-011, FEAT-014, FEAT-015, FEAT-009)

```mermaid
flowchart TD
  A[SCR-004 Map] --> B[Type name/number and/or open filters]
  B --> C[Results update on map and list, count shown]
  C --> D{Any result?}
  D -- no --> E[Empty state + Clear filters] --> B
  D -- yes --> F[Tap marker or cluster]
  F -- cluster --> G[Zoom in] --> F
  F -- marker --> H[Card with key data]
  H --> I[View details SCR-006]
  A --> J[Switch to SCR-005 list: same filters kept] --> I
```

Covers: FEAT-010 AC1–AC7, FEAT-011 AC1–AC4, FEAT-014 AC1–AC6, FEAT-015 AC1–AC6, FEAT-009 AC1–AC6.

### F-04 Edit an asset (FEAT-006, FEAT-013, FEAT-009)

```mermaid
flowchart TD
  A[SCR-006 details] --> B[Edit]
  B --> C[SCR-007 form pre-filled; number and date read-only]
  C --> D{Location or category changed?}
  D -- yes --> E[Nearby check excluding this asset]
  E --> F{Matches?}
  F -- yes --> G[SCR-008 warning] --> H
  F -- no --> H
  D -- no --> H[Save]
  H --> I{Changed by someone else meanwhile?}
  I -- yes --> J[Reload prompt; no overwrite]
  I -- no --> K[Saved; current status/location updated, no history]
  K --> A
```

Covers: FEAT-006 AC1–AC10, FEAT-013 AC6, FEAT-012 AC5, FEAT-009 AC6. Changing location replaces the old value; no location or status history is kept. A point outside Saudi Arabia is rejected (AC9). Category change keeps the original number (RULE-029).

### F-05 Archive (soft-delete) an asset (FEAT-007)

```mermaid
flowchart TD
  A[SCR-006 details] --> B[Archive]
  B --> C[SCR-009 confirm naming the asset]
  C -- confirm --> D[Soft-archived: disappears from list, map, search, dashboard, nearby]
  C -- cancel --> A
```

Covers: FEAT-007 AC1–AC6. There is no restore action, no Deleted assets screen and no normal read access to archived assets (SCR-010 is Dropped; Q-004). The archived asset number remains reserved and never reappears. A category linked to any asset (including archived) cannot be deleted (RULE-014).

### F-06 Administration (FEAT-003, FEAT-004)

```mermaid
flowchart TD
  A[Administration] --> B[SCR-011 Categories]
  A --> C[SCR-012 Users]
  B --> B1[Create / edit Arabic + English names; no code] --> B2{Used by any asset, archived included?}
  B2 -- no --> B3[Delete allowed]
  B2 -- yes --> B4[Delete refused; Deactivate offered]
  C --> C1[Create username + Admin-set password + role]
  C --> C2[Change role / deactivate / reactivate / reset password]
  C2 --> C3{Last active Admin, or own account role/state?}
  C3 -- yes --> C4[Refused with message]
```

Covers: FEAT-003 AC1–AC8, FEAT-004 AC1–AC7, FEAT-002 AC6. Passwords have no forced first-login change and no self-service change; resetting a password ends the user's open sessions (RULE-023, RULE-026).

### F-07 Dashboard (FEAT-016)

Both Admin and Viewer open Dashboard (SCR-013): total non-archived assets, counts by category and counts by status. Dashboard is read-only for both roles. There is no forbidden state for a signed-in Viewer on Dashboard.

Covers: FEAT-002 AC3, FEAT-016 AC1–AC7.

### F-08 Switch language (FEAT-017)

From any screen the header switch toggles Arabic ⇄ English; layout direction flips, labels, category and status names change, unsaved form data and the current position stay (FEAT-017 AC1–AC5). Arabic is the default; the choice is retained on the device (RULE-025).

## 3. Feature coverage by flows

FEAT-019 (demo data seeding) is project tooling and has no user flow or screen.
