# 02 – Screen Inventory

Phase: Design · Version: 2 (aligned to 2026-12-23 decisions) · Date: 2026-12-23
Wireframes / clickable prototype: [wireframes/index.html](wireframes/index.html) (open in a browser; Arabic/English switch, Admin/Viewer and desktop/phone controls). Design System: [05-design-system.md](05-design-system.md). Rules shared by all screens: [04-ui-rules.md](04-ui-rules.md).

Every active screen exists in Arabic (RTL) and English (LTR), desktop and phone layouts. SCR-002 and SCR-010 are **Dropped** and not implemented. "Covers" lines list the acceptance criteria of [03-features.md](../01-analysis/03-features.md) that this screen makes reachable; the coverage table at the end is checked against them.

## Inventory

| SCR | Screen | Actors | Features |
|-----|--------|--------|----------|
| SCR-001 | Login | visitor | FEAT-001, FEAT-017 |
| SCR-002 | Set new password — **Dropped** (A-03, Q-016) | – | – |
| SCR-003 | App shell and navigation | any user | FEAT-001, FEAT-002, FEAT-007, FEAT-017, FEAT-018 |
| SCR-004 | Map (home) with search, filters, legend, marker card | any user | FEAT-002, FEAT-010, FEAT-011, FEAT-014, FEAT-018 |
| SCR-005 | Assets list | any user | FEAT-014, FEAT-015 |
| SCR-006 | Asset details | any user | FEAT-006, FEAT-007, FEAT-009, FEAT-017 |
| SCR-007 | Asset form (register / edit) with location picker | Admin | FEAT-005, FEAT-006, FEAT-012, FEAT-017, FEAT-018 |
| SCR-008 | Nearby assets warning (dialog / bottom sheet) | Admin | FEAT-005, FEAT-006, FEAT-013, FEAT-012 |
| SCR-009 | Archive asset confirmation (dialog) | Admin | FEAT-007 |
| SCR-010 | Deleted assets — **Dropped** (Q-004) | – | – |
| SCR-011 | Categories (list and form) | Admin (read-only names elsewhere) | FEAT-004 |
| SCR-012 | Users (list and form) | Admin | FEAT-002, FEAT-003 |
| SCR-013 | Dashboard | Admin, Viewer | FEAT-002, FEAT-016 |
| SCR-014 | System pages: forbidden, not found, session expired | any | FEAT-001, FEAT-002, FEAT-007, FEAT-009 |

Active screens: 12. Dropped screens: 2 (IDs retained, never reused).

---

### SCR-001 — Login
**Purpose:** sign in with username and password. **Layout:** centred card (desktop), full width (phone), language switch top corner, product name.
**Content:** username, password (show/hide), *Sign in* button. No self-registration link and no "forgot password" link (passwords are set/reset by an Admin).
**States:** default · submitting (button disabled + spinner) · error (single generic message for wrong username/password or deactivated account, fields kept except password) · too many attempts (lock message with remaining minutes, NFR-SEC-004) · already signed in (redirect to requested URL or Map).
**Covers:** FEAT-001: AC1, AC2, AC3, AC6, AC7 · FEAT-017: AC6

### SCR-002 — Set new password — **Dropped**
Dropped 2026-12-23 (A-03, Q-016): there is no temporary password, no forced first-login password change and no self-service password change. The screen is not built or tested. ID retained, not reused.

### SCR-003 — App shell and navigation
**Purpose:** frame for every signed-in screen (navigation changed by CR-006). **Header:** button that shows or hides the sidebar, product name, theme switch (light/dark), language switch, user menu (name, role, *Sign out*). **Sidebar:** Map · Assets · Dashboard · Administration* (Categories, Users); beside the page from 768 px with its state remembered, over the page on a phone. **Phone:** floating "+" for Admin on Map/Assets.
**Behaviour:** Viewer never sees Administration entries or create/edit/archive controls; active item highlighted; language switch flips direction and text in place without reloading data or losing form input. There is no Change password entry, no Deleted assets entry.
**States:** default · offline banner ("No connection – changes are not saved").
**Covers:** FEAT-001: AC4, AC5 · FEAT-002: AC1, AC5 · FEAT-007: AC2, AC4 · FEAT-017: AC1, AC2, AC3, AC5 · FEAT-018: AC1, AC2, AC4, AC5

### SCR-004 — Map (home)
**Purpose:** see all non-archived assets by status, search/filter, open an asset.
**Desktop:** one row above the map: search box (asset name or number), filter chips (Category, Status, Registration date), result count, *View as list*; map fills the rest (CR-009); legend bottom corner; zoom and "locate me" controls; Admin "Add asset" button.
**Phone:** full-screen map; top search bar with filter button (badge shows active filter count); *Map ⇄ List* switch; tap marker opens a bottom card; filter opens a full-height sheet with *Apply* and *Clear*.
**Marker card:** number, name, category, status chip, thumbnail, *View details*, *Edit* (Admin only).
**Map rules:** status symbology per UI rules (colour + shape); clusters with count; initial view = Kingdom of Saudi Arabia; legend always visible (collapsible on phone); base-map attribution always visible.
**States:** loading (skeleton + spinner on map) · results · no results (empty state + *Clear filters*) · base map unavailable (message with *Retry*, list still reachable) · filters active (chips visible).
**Covers:** FEAT-002: AC4 · FEAT-010: AC1, AC2, AC3, AC4, AC5, AC6, AC7 · FEAT-011: AC1, AC2, AC3, AC4 · FEAT-014: AC1, AC2, AC3, AC4, AC5, AC6

### SCR-005 — Assets list
**Purpose:** browse as a table/cards. **Desktop:** same search/filter bar as the map, table columns Number · Name · Category · Status · Registration date; sortable headers; pagination with size 25/50/100; total count; row opens details. **Phone:** cards (number, name, category, status chip, date), page buttons.
**States:** loading · results · empty (no assets at all: "No assets yet" with *Add asset* for Admin) · no match (clear filters).
**Covers:** FEAT-014: AC3 · FEAT-015: AC1, AC2, AC3, AC4, AC5, AC6

### SCR-006 — Asset details
**Purpose:** read everything about an active asset. **Content:** header with asset number and status chip; image (or neutral placeholder); name; category (interface language); status label; location (WGS84 coordinates 6 decimals + small static map with marker and *Open in map*); notes (visible to every permitted user, RULE-017); registration date (Gregorian `DD/MM/YYYY`, Riyadh time); created-by/at and updated-by/at with the names of the people. No entity reference, no status history and no location history. *Edit* and *Archive* buttons for Admin only.
**Behaviour:** name and notes use automatic text direction (`dir=auto`); labels, category and status follow the interface language. A language switch keeps the screen and data.
**States:** loading · loaded · asset not found / archived (→ SCR-014 *not found* for both roles; no restore banner or action).
**Covers:** FEAT-006: AC2, AC7 · FEAT-007: AC2, AC4 · FEAT-009: AC1, AC2, AC3, AC4, AC5, AC6 · FEAT-017: AC4

### SCR-007 — Asset form (register / edit)
**Purpose:** create or change an asset. **Desktop:** two columns — fields left, location map right. **Phone:** single column in this order: **Location** (map with pin + *Use my location*) → Name → Category → Status → Photo (optional; camera or file) → Notes → *Save*.
**Fields:** Asset number (read-only; shows "Generated on save" when creating) · Registration date (read-only; "Generated on save" when creating) · Name* (≤ 100 characters) · Category* (active only; existing inactive category kept only when unchanged) · Status* (Good pre-selected) · Location* (mandatory map pin; latitude/longitude read-out, *Use my location* optional) · Photo (optional, one, JPG/PNG ≤ 5 MB, preview, remove/replace) · Notes (optional, ≤ 1,000 characters). No entity reference field and no category code field.
**Behaviour:** inline validation after first blur and on save; first invalid field focused; a pin outside Saudi Arabia shows an error and blocks save until the pin is inside the Kingdom (RULE-010); *Save* triggers the same-category nearby check (SCR-008) when location or category was set/changed (create always sets location); on edit, existing number/date stay read-only and a category change keeps the number (RULE-029); "changed by someone else" banner with *Reload* when the version is stale (no silent overwrite, RULE-031); status changes update current status only (no history).
**States:** create · edit · saving · field errors · image rejected · GPS pending/denied/unavailable · outside-Kingdom error (blocks save) · conflict (changed elsewhere) · saved (to SCR-006 with success message).
**Covers:** FEAT-005: AC1, AC2, AC3, AC4, AC5, AC6, AC7, AC8, AC9, AC10 · FEAT-006: AC1, AC2, AC3, AC4, AC5, AC6, AC7, AC8, AC9, AC10 · FEAT-012: AC1, AC2, AC3, AC4, AC5, AC6, AC7 · FEAT-017: AC4 · FEAT-018: AC3

### SCR-008 — Nearby assets warning
**Purpose:** warn before saving when the same category has nearby active assets (never blocks). **Content:** title "Assets of the same category already exist within 10 m"; list of matching non-archived same-category assets (number, name, category + status chip, distance in metres), matches highlighted on the form map; actions *View* per item (opens the asset without losing form data), *Cancel – adjust location*, *Continue anyway* (requires a confirmation tick).
**Rules:** only the same category is compared; assets of other categories are not listed (Q-011). Archived assets and the asset being edited are excluded. Appears at registration and when an asset's location **or category** changes; does not run when neither changes. Distance exactly equal to the radius (default 10 m) is included.
**States:** one match · many matches (scroll, max 10 shown, then "there are more") · hidden when none.
**Covers:** FEAT-005: AC8 · FEAT-006: AC5 · FEAT-012: AC7 · FEAT-013: AC1, AC2, AC3, AC4, AC5, AC6, AC7, AC8

### SCR-009 — Archive asset confirmation
**Purpose:** confirm soft delete. **Content:** "Archive asset {number} – {name}?"; explanation "It will be hidden from the map, list, search, dashboard and nearby detection. It cannot be restored in the application and its number is never reused."; *Archive asset* (destructive style) and *Cancel*.
**Covers:** FEAT-007: AC1, AC2

### SCR-010 — Deleted assets — **Dropped**
Dropped 2026-12-23 (Q-004): there is no Deleted assets screen, restore action or archived-asset browser. Archived assets are excluded from normal reads (not found) and their numbers stay reserved. ID retained, not reused.

### SCR-011 — Categories
**Purpose:** manage flat categories. **List:** Arabic name, English name, assets count (including archived, so a non-zero count blocks deletion), state (active/inactive), actions *Edit*, *Deactivate/Activate*, *Delete*. **Form (dialog / full screen on phone):** Arabic name* (≤ 80), English name* (≤ 80). No code field and no subcategories/custom attributes.
**Messages:** duplicate Arabic name or duplicate English name (names the duplicated field); delete refused for any category used by an asset (archived included) with a *Deactivate instead* action; delete confirm for unused category. Inactive categories are not offered for new assets or category changes; existing assets keep and display them.
**Viewer:** no access to this screen; category names appear read-only in filters and asset data.
**States:** loading · results · empty · form errors.
**Covers:** FEAT-004: AC1, AC2, AC3, AC4, AC5, AC6, AC7

### SCR-012 — Users
**Purpose:** manage accounts. **List:** name, username, role, state, last sign-in, search by name/username. **Form (create):** name*, username* (unique, matched case-insensitively at login), role* (Admin / Viewer), initial password* (Admin sets; policy hint; generate button; show/hide; shown once). **Edit:** name, username, role, state toggle; *Reset password* action (Admin sets a new password; no forced change at next login). No email field and no self-registration.
**Messages:** duplicate username (case-insensitive); the last active Admin cannot be deactivated or demoted; an Admin cannot deactivate their own account or change their own role; resetting a password ends the user's active sessions and clears lockout; role change applies on the user's next request. Deactivation never deletes the account and can be reversed by reactivating.
**States:** loading · results · form errors · confirm deactivate / reset password · password shown once.
**Covers:** FEAT-002: AC6 · FEAT-003: AC1, AC2, AC3, AC4, AC5, AC6, AC7, AC8

### SCR-013 — Dashboard
**Purpose:** simple indicators, read-only for both roles. **Content:** large *Total assets* tile; *By category* bar list (icon + localised name + count + share; CR-010) including zero counts for active categories and any inactive category that still has assets; *By status* three tiles with the status symbols (Good, Needs maintenance, Out of service, including zeros). Counts exclude archived assets and include out-of-service assets. Each count links to the Assets list pre-filtered (helpful shortcut, no extra feature). Last refreshed time and *Refresh*.
**Phone:** tiles stack; bars full width.
**States:** loading (skeleton) · loaded · error (retry) · empty system (zeros; *Add asset* link only for Admin).
**Access:** both Admin and Viewer; no management controls.
**Covers:** FEAT-002: AC3 · FEAT-016: AC1, AC2, AC3, AC4, AC5, AC6, AC7

### SCR-014 — System pages
**Content:** *Forbidden* ("You don't have permission to view this page", button to Map) for a signed-in role attempting an Admin-only route; *Not found* (missing or archived asset, or missing page; button to Map/Assets); *Session expired* (redirect to login with message and return to the same URL after signing in).
**Covers:** FEAT-001: AC4 · FEAT-002: AC2 · FEAT-007: AC2 · FEAT-009: AC6

---

## Coverage rules

- Every UI feature (all except FEAT-019) has at least one active screen.
- Every acceptance criterion of every active UI feature appears in at least one "Covers" line. Criteria that are server/data behaviours (e.g. FEAT-007 AC4, FEAT-013 AC4–AC5) are listed on the screen where their result is visible or where access is attempted.
- SCR-002 and SCR-010 are Dropped and are excluded from active coverage.
- Checked on 2026-12-23: all acceptance criteria of active FEAT-001 … FEAT-018 appear in at least one active "Covers" line, no unknown AC is cited, and the inventory table matches the "Covers" lines.
