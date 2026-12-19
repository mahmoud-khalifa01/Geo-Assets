# 02 – Screen Inventory

Phase: Design · Version: draft 1 (provisional) · Date: 2026-12-19
Wireframes: [wireframes/index.html](wireframes/index.html) (open in a browser; Arabic/English switch, desktop and phone frames). Rules shared by all screens: [04-ui-rules.md](04-ui-rules.md).

Every screen exists in Arabic (RTL) and English (LTR), desktop and phone layouts. "Covers" lines list the acceptance criteria of [03-features.md](../01-analysis/03-features.md) that this screen makes reachable; the coverage table at the end is checked against them.

## Inventory

| SCR | Screen | Actors | Features |
|-----|--------|--------|----------|
| SCR-001 | Login | visitor | FEAT-001, FEAT-017 |
| SCR-002 | Set new password | any user (first sign-in) | FEAT-001 |
| SCR-003 | App shell and navigation | any user | FEAT-001, FEAT-002, FEAT-007, FEAT-017, FEAT-018 |
| SCR-004 | Map (home) with search, filters, legend, marker card | any user | FEAT-002, FEAT-010, FEAT-011, FEAT-014, FEAT-018 |
| SCR-005 | Assets list | any user | FEAT-014, FEAT-015 |
| SCR-006 | Asset details | any user | FEAT-006, FEAT-007, FEAT-008, FEAT-009, FEAT-017 |
| SCR-007 | Asset form (register / edit) with location picker | Admin | FEAT-005, FEAT-006, FEAT-012, FEAT-017, FEAT-018 |
| SCR-008 | Nearby assets warning (dialog / bottom sheet) | Admin | FEAT-005, FEAT-013 |
| SCR-009 | Delete asset confirmation (dialog) | Admin | FEAT-007 |
| SCR-010 | Deleted assets | Admin | FEAT-007 |
| SCR-011 | Categories (list and form) | Admin (read-only names elsewhere) | FEAT-004 |
| SCR-012 | Users (list and form) | Admin | FEAT-002, FEAT-003 |
| SCR-013 | Dashboard | Admin | FEAT-016 |
| SCR-014 | System pages: forbidden, not found, session expired | any | FEAT-001, FEAT-002, FEAT-007 |

---

### SCR-001 — Login
**Purpose:** sign in. **Layout:** centred card (desktop), full width (phone), language switch top corner, product name.
**Content:** email, password (show/hide), *Sign in* button.
**States:** default · submitting (button disabled + spinner) · error (generic message, fields kept except password) · too many attempts (lock message with remaining minutes, NFR-SEC-004) · already signed in (redirect).
**Covers:** FEAT-001: AC1, AC2, AC3, AC6 · FEAT-017: AC6

### SCR-002 — Set new password
**Purpose:** force a new password after a temporary one. **Content:** new password, confirm, live policy checklist (≥ 10 chars, letter, digit, not the temporary one), *Save* button. No navigation until done.
**States:** default · policy not met (checklist items red + text) · mismatch · saved (go to Map).
**Covers:** FEAT-001: AC5

### SCR-003 — App shell and navigation
**Purpose:** frame for every signed-in screen. **Desktop:** top bar with product name, links Map · Assets · Dashboard* · Administration* (menu: Categories, Users, Deleted assets), language switch, user menu. **Phone:** compact header (title, language, user) + bottom tab bar Map · Assets · Dashboard* · More; floating "+" for Admin on Map/Assets.
**Behaviour:** Viewer never sees items marked *; active item highlighted; the language switch flips direction and text in place without reloading data or losing form input; user menu has *Change password* and *Sign out*.
**States:** default · offline banner ("No connection – changes are not saved").
**Covers:** FEAT-001: AC4 · FEAT-002: AC1, AC5 · FEAT-007: AC5 · FEAT-017: AC1, AC2, AC3, AC5 · FEAT-018: AC1, AC2, AC4, AC5

### SCR-004 — Map (home)
**Purpose:** see all assets by status, search/filter, open an asset.
**Desktop:** left panel (320 px): search box, filter chips (Category, Status, Registration date), result count, scrolling result list; map fills the rest; legend bottom corner; zoom and "locate me" controls; Admin "Add asset" button.
**Phone:** full-screen map; top search bar with filter button (badge shows active filter count); *Map ⇄ List* switch; tap marker opens a bottom card; filter opens a full-height sheet with *Apply* and *Clear*.
**Marker card:** number, name, category, status chip, thumbnail, *View details*, *Edit* (Admin only).
**Map rules:** status symbology per UI rules (colour + shape); clusters with count; initial view = Kingdom; legend always visible (collapsible on phone).
**States:** loading (skeleton + spinner on map) · results · no results (empty state + *Clear filters*) · base map unavailable (message, list still reachable) · >0 filters active (chips visible).
**Covers:** FEAT-002: AC4 · FEAT-010: AC1, AC2, AC3, AC4, AC5, AC6, AC7 · FEAT-011: AC1, AC2, AC3, AC4 · FEAT-014: AC1, AC2, AC3, AC4, AC5, AC6 · FEAT-018: AC3

### SCR-005 — Assets list
**Purpose:** browse as a table/cards. **Desktop:** same search/filter bar as the map, table columns Number · Name · Category · Status · Registration date; sortable headers; pagination with size 25/50/100; total count; row opens details. **Phone:** cards (number, name, category, status chip, date), infinite pagination by page buttons.
**States:** loading · results · empty (no assets at all: "No assets yet" with *Add asset* for Admin) · no match (clear filters).
**Covers:** FEAT-014: AC3 · FEAT-015: AC1, AC2, AC3, AC4, AC5

### SCR-006 — Asset details
**Purpose:** read everything about an asset. **Content:** header with number and status chip; image (or placeholder); name; entity reference; category; location (coordinates + small static map with the marker and *Open in map*); notes; registration date; created/updated by and when; **status history** list (newest first: from → to, date, user). *Edit* and *Delete* buttons for Admin only.
**Behaviour:** name and notes use automatic text direction; labels follow the interface language.
**States:** loading · loaded · asset not found / deleted (→ SCR-014 for Viewer; Admin sees banner "Deleted" with *Restore*).
**Covers:** FEAT-006: AC7 · FEAT-007: AC1 · FEAT-008: AC1, AC2, AC3 · FEAT-009: AC1, AC2, AC3, AC4 · FEAT-017: AC4

### SCR-007 — Asset form (register / edit)
**Purpose:** create or change an asset. **Desktop:** two columns — fields left, location map right. **Phone:** single column in this order: **Location** (map with pin + *Use my location*) → Name → Category → Status → Photo (camera or file) → Notes → Entity reference → *Save*.
**Fields:** Asset number (read-only; shows "Generated on save" when creating) · Registration date (read-only) · Name* · Category* (active only) · Status* (Good pre-selected) · Location* (pin, latitude/longitude read-out, *Use my location*) · Photo (JPG/PNG ≤ 5 MB, preview, remove/replace) · Notes (counter 2,000) · Entity reference number (≤ 50).
**Behaviour:** inline validation after first blur and on save; first invalid field focused; outside-Kingdom warning banner near the map; *Save* triggers the nearby check (SCR-008) when a location was set/changed; "changed by someone else" banner with *Reload* when saving over a newer version.
**States:** create · edit · saving · field errors · image rejected · GPS pending/denied/unavailable · outside-Kingdom warning · conflict (changed elsewhere) · saved (to SCR-006 with success message).
**Covers:** FEAT-005: AC1, AC2, AC3, AC4, AC5, AC6, AC7 · FEAT-006: AC1, AC2, AC3, AC4, AC5, AC6, AC8 · FEAT-012: AC1, AC2, AC3, AC4, AC5, AC6, AC7 · FEAT-017: AC4 · FEAT-018: AC3

### SCR-008 — Nearby assets warning
**Purpose:** prevent duplicates. **Content:** title "Assets already exist within 10 m"; list (number, name, category + status chip, distance in m), same-category first; the matches are highlighted on the form map; actions *View* per item (opens in a new tab / overlay so form data is kept), *Cancel – adjust location*, *Continue anyway* (requires a confirmation tick or second tap).
**States:** one match · many matches (scroll, max 10 shown with "+n more") · hidden when none.
**Covers:** FEAT-005: AC8 · FEAT-013: AC1, AC2, AC3, AC4, AC5, AC6, AC7, AC8

### SCR-009 — Delete asset confirmation
**Content:** "Delete asset LP-000123 – Pole at King Fahd Rd?"; explanation "It will be hidden from the map, list and dashboard. An Admin can restore it."; *Delete* (destructive style) and *Cancel*.
**Covers:** FEAT-007: AC1

### SCR-010 — Deleted assets
**Purpose:** review and restore. **Content:** table/cards with number, name, category, deleted on, deleted by, *Restore*. Search by number/name. Restoring shows a success message with the (unchanged) number; text explains that numbers are never reused.
**States:** loading · results · empty ("No deleted assets").
**Covers:** FEAT-007: AC2, AC3, AC4

### SCR-011 — Categories
**Purpose:** manage categories. **List:** code, Arabic name, English name, assets count, state (active/inactive), actions *Edit*, *Deactivate/Activate*, *Delete*. **Form (dialog / full screen on phone):** Arabic name*, English name*, Code* (2–5 capital letters, locked with explanation when assets use the category).
**Messages:** duplicate name/code (names the field); delete refused for used category with a *Deactivate instead* action; delete confirm for unused category.
**Viewer:** no access to this screen; category names show up in filters and asset data.
**States:** loading · results · empty · form errors.
**Covers:** FEAT-004: AC1, AC2, AC3, AC4, AC5, AC6, AC7

### SCR-012 — Users
**Purpose:** manage accounts. **List:** name, email, role, state, last sign-in, search by name/email. **Form:** name*, email*, role* (Admin / Viewer), temporary password* (generate button, show/hide, shown once) when creating; on edit: role, state toggle.
**Messages:** duplicate email; last active Admin cannot be deactivated or demoted (explains why); role change effective on next request.
**States:** loading · results · form errors · confirm deactivate.
**Covers:** FEAT-002: AC6 · FEAT-003: AC1, AC2, AC3, AC4, AC5, AC6

### SCR-013 — Dashboard
**Purpose:** simple indicators. **Content:** large *Total assets* tile; *By category* bar list (name + count + share) including zero counts for active categories; *By status* three tiles with the status symbol, name and count (including zero). Each count is a link to the Assets list pre-filtered (helpful shortcut, no extra feature). Last refreshed time and *Refresh*.
**Phone:** tiles stack; bars full width.
**States:** loading (skeleton) · loaded · error (retry) · empty system (zeros with "Add your first asset").
**Covers:** FEAT-016: AC1, AC2, AC3, AC4, AC5, AC6, AC7

### SCR-014 — System pages
**Content:** *Forbidden* ("You don't have permission to view this page", button to Map); *Not found* (asset or page missing, e.g. deleted asset for a Viewer); *Session expired* (redirect to login with message and return to the same URL).
**Covers:** FEAT-001: AC4 · FEAT-002: AC2, AC3 · FEAT-007: AC5

---

## Coverage rules

- Every UI feature (all except FEAT-019) has at least one screen.
- Every acceptance criterion of every UI feature appears in at least one "Covers" line. Some criteria are behaviours of the server or of the data (e.g. FEAT-007 AC4, FEAT-013 AC4–AC5) and are listed on the screen where their result is visible.
- Checked on 2026-12-19 by script: all acceptance criteria of FEAT-001 … FEAT-018 appear in at least one "Covers" line, no unknown AC is cited, the inventory table matches the "Covers" lines, and the wireframes contain every SCR.
