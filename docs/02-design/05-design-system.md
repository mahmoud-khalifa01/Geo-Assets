# 05 – Design System (POC visual rules)

Phase: Design · Version: 1 · Date: 2026-12-23
Basis: Q-030 (simple, practical visual direction; Design System and interactive prototype for visual review), [04-ui-rules.md](04-ui-rules.md). Prototype: [wireframes/index.html](wireframes/index.html). This is a low-fidelity functional Design System; the prototype demonstrates layout, states, RTL/LTR and role differences, not pixel-final branding.

## 1. Design principles

1. **Task first:** Map, find, register, verify. No decorative pages or non-requested modules.
2. **Bilingual by construction:** Arabic default (RTL), English switch (LTR); logical CSS properties only; every string has AR and EN versions.
3. **Status never by colour alone:** colour + shape + glyph everywhere.
4. **Map + list are peers:** the list is the accessible and fallback path to every asset; map and list share the same filter state.
5. **Calm government-service tone:** clear labels, plain sentences, explicit confirmations for destructive actions, no hidden primary actions.

## 2. Foundations

### Colour tokens

| Token | Value | Use |
|-------|-------|-----|
| `--color-primary` | `#1D4E89` | Primary buttons, active nav, links, clusters |
| `--color-primary-soft` | `#DBEAFE` | Active filter chip, selected row tint |
| `--color-surface` | `#FFFFFF` | Cards, panels, dialogs |
| `--color-bg` | `#F3F4F6` | App background |
| `--color-ink` | `#1F2937` | Primary text |
| `--color-muted` | `#6B7280` | Secondary text, hints |
| `--color-border` | `#D1D5DB` | Inputs, cards, dividers |
| `--color-good` | `#1B7F4B` | Good condition status |
| `--color-maintenance` | `#9A5B00` | Needs maintenance status |
| `--color-out` | `#B3261E` | Out of service / destructive actions / errors |
| `--color-warning-bg` | `#FEF9C3` | Offline/info warning banner |
| `--color-success-bg` | `#ECFDF5` | Success banner |

Contrast requirements: body text ≥ 4.5:1; large text and UI components ≥ 3:1; status chips use dark text on a light tint of the status colour.

### Typography

| Style | Size / line-height | Weight | Use |
|-------|--------------------|--------|-----|
| H1 | 24/32 px | 700 | Screen title (32 on desktop hero/total tile) |
| H2 | 20/28 px | 700 | Section/card title |
| Body | 16/24 px (Arabic paragraphs 1.7) | 400 | Form values, table cells |
| Label | 14/20 px | 600 | Field labels, table headers |
| Small | 12.5/18 px | 400 | Hints, metadata, counters |

Font stack: `"IBM Plex Sans Arabic", "Noto Sans Arabic", "Segoe UI", Tahoma, Arial, sans-serif` (system fallback if webfont unavailable; self-host fonts in implementation to avoid third-party requests).

### Spacing, shape, elevation

- 4 px base, 8 px spacing grid (4/8/12/16/24/32/48).
- Radius: 8 px controls/cards; 12 px dialogs; 999 px chips/pills; 16 px top corners for phone bottom sheets.
- Border: 1 px `--color-border`; inputs 1 px; focus ring 2 px primary with 2 px offset.
- Elevation: flat surfaces; shadow only for map marker card, menu, dialog/bottom sheet.
- Touch target: minimum 44×44 px; 8 px minimum gap.

### Motion

- 120–200 ms ease for hover/focus/sheet; no essential information conveyed by motion; respect `prefers-reduced-motion`; map clustering/pin animations disabled or reduced under reduced-motion.

## 3. Components (states and rules)

### Buttons
- **Primary:** filled primary, white text, radius 8, min-height 40 px (44 on touch), full-width on phone forms.
- **Secondary:** white fill, primary border/text.
- **Destructive:** red fill for Archive/Delete confirm, confirmation only.
- **Text/link:** inline actions (View, Edit, Clear filters).
- **States:** default, hover, focus-visible, active, disabled, loading (spinner + disabled, no double submit).
- Icons may precede text; directional icons mirror in RTL.

### Form fields
- Label above input; required marker `*`; hint below; error below with red icon/text and `aria-describedby`; error border/background.
- Textareas: notes counter (visible from start or near limit; max 1,000); name max 100; category names max 80.
- Selects: native or accessible custom listbox with search for categories; inactive categories excluded for new selection.
- Image field: dashed upload tile with camera/file choice on mobile (`capture` optional), preview, replace, remove; max 5 MB; JPG/PNG; error text `image.invalid`.
- Location field: map with single draggable pin, coordinate read-out (6 decimals), optional *Use my location*, error banner for outside-KSA pin that blocks save.
- Form layout: single column on phone, two columns on desktop (fields + map); validation summary at top on phone.

### Chips and status symbols
- Status chip = symbol (colour+shape+glyph) + localized label; never colour alone.
- Filter chip = label + remove (×) on desktop; active-filter count badge on phone filter button.
- Asset number displayed as isolated LTR code (`dir="ltr"` / `<bdi>`).
- User text displayed with `dir="auto"`.

### Cards, tables, pagination
- **Table (desktop/tablet):** header row, sortable columns with direction indicator, row hover/focus, row click opens details; columns: Number, Name, Category, Status, Registration date.
- **Cards (phone):** number + status chip, name, category, date; whole card tappable ≥ 44 px.
- **Pagination:** page size select (25/50/100), previous/next and page number; total count; on phone use page buttons and cards.

### Dialogs and bottom sheets
- Desktop: centred dialog, dimmed backdrop, focus trapped, Esc/close returns focus to trigger.
- Phone: bottom sheet, full width, drag handle is decorative; buttons at bottom.
- Destructive confirmation: names the asset, explains consequences (archive: hidden everywhere, no restore in app, number never reused).
- Nearby warning: list of same-category matches (number, name, status chip, distance), highlight on map, *View*, *Cancel – adjust location*, *Continue anyway* disabled until confirmation tick.

### Navigation
- Desktop top bar: brand, Map · Assets · Dashboard · Administration* (Categories, Users), language switch, user menu (name, role, Sign out).
- Phone header + bottom tabs: Map · Assets · Dashboard · More; More contains Admin entries for Admin, language switch and Sign out; floating "+" for Admin on Map/Assets.
- Active state: primary colour + weight; Viewer never sees Admin entries.

### Map (MapLibre)
- Base map style/attribution from server config (`/config`); OSM or Esri Hybrid acceptable; no paid service without prior approval.
- Status marker symbols as defined in UI rules; clusters dark-blue circles with count; selected marker rings; nearby matches pulsing ring.
- Controls: zoom in/out, locate-me, legend (collapsible on phone), marker card (desktop side overlay / phone bottom card).
- Base-map failure: non-blocking message with *Retry* and *View list* link.

### Dashboard
- Tiles for Total assets and three statuses (symbol + label + count); bars for category counts (localised name, count, share).
- Read-only for Admin and Viewer; each count links to pre-filtered list.
- Empty system state: zeros plus "Add your first asset" only for Admin.

### Feedback and system states
- Toast (short, auto-dismiss) for success; never the only confirmation of a saved asset (navigate to details/list).
- Inline error banners for network/form/server errors; `aria-live` announcements.
- Loading: skeleton blocks for panels/tables; spinner on map; button loading state.
- Empty states: no assets / no match (with Clear filters) / no nearby matches (no dialog).
- Offline banner: "No connection. Changes are not saved."; retry when online.
- Session expired: redirect to login with message and return to the same URL.
- Forbidden / Not found pages (SCR-014): simple card with icon, message and action button.

## 4. RTL/LTR checklist for design review

- Navigation order, table columns, form labels, chip order, back arrows and breadcrumbs mirror in RTL.
- Map canvas, zoom controls, numeric coordinates, status symbols and chord/value axis do not mirror.
- Asset numbers and Latin codes stay LTR and isolated; Arabic/English user text uses `dir=auto`.
- Dates are Gregorian `DD/MM/YYYY`; digits are 0–9 in both languages; 24-hour time in Riyadh for technical timestamps.
- All 12 active screens reviewed in Arabic (RTL) and English (LTR), desktop (1280+) and phone (360–390 px). Dropped screens SCR-002 and SCR-010 are not reviewed or built.

## 5. Prototype review guide

Open `docs/02-design/wireframes/index.html` in a browser. Toolbar controls:
- **Language:** العربية (RTL) / English (LTR) — verify mirroring and untranslated user-entered text.
- **Role:** Admin / Viewer — verify Viewer has no Admin entries, no add/edit/archive controls, and can open Dashboard read-only.
- **View:** Both / Desktop / Phone — verify layout, bottom tabs, sheets and 360 px usability.
- **Jump to screen:** active SCR screens; dropped SCRs are labelled accordingly.

Prototype sample data are illustrative; names in Arabic/English demonstrate `dir=auto` and are not translated. Comments and issues from the visual review are recorded as change requests before the Design gate is closed.
