# 04 – UI Rules

Phase: Design · Version: draft 1 (provisional) · Date: 2026-12-19
Applies to every screen in [02-screens.md](02-screens.md). Sources: FEAT-017, FEAT-018, NFR-I18N-001, NFR-USA-001/002, RULE-019, RULE-020, RULE-025.

## 1. Language and direction

1. Arabic is the default (RULE-025); the switch is in the header of every screen, including login. The choice is remembered per user (per browser before sign-in).
2. Arabic = `dir="rtl"`, English = `dir="ltr"`, set on the page root. Layout uses logical properties (start/end), never left/right.
3. **Mirror:** navigation order, form label alignment, table column order, back/forward arrows, breadcrumbs, progress, bottom-sheet handles. **Do not mirror:** the map itself and its controls position conventions (zoom stays at its usual corner), media icons, numerals, the status symbols, charts' value axis.
4. **User-entered text** (asset name, notes, entity reference, user names) is rendered with automatic direction (`dir="auto"`) so Arabic text in an English UI (and the reverse) reads correctly, and is never translated or altered (RULE-019).
5. **Numbers and dates:** Western digits (0–9) in both languages; Gregorian dates `DD/MM/YYYY`, time 24-hour; Latin codes (asset number, category code) always LTR inside Arabic text (`LP-000123` is wrapped as isolated LTR). Hijri display is not in scope unless Q-033 changes it.
6. **Never concatenate translated fragments;** every message is one translatable string with placeholders.
7. Language switch keeps the current screen, scroll position, map view, filters and unsaved form data (FEAT-017 AC1).

## 2. Status symbology (RULE-020, FEAT-010 AC2)

Colour is never the only signal: each status has a colour **and** a shape **and** a glyph, used identically on markers, chips, legend, dashboard and history.

| Status | Colour | Shape | Glyph | English / Arabic |
|--------|--------|-------|-------|------------------|
| `good` | green `#1B7F4B` | circle | ✓ | Good condition / بحالة جيدة |
| `needs_maintenance` | amber `#9A5B00` | triangle | ! | Needs maintenance / يحتاج إلى صيانة |
| `out_of_service` | red `#B3261E` | square | × | Out of service / خارج الخدمة |

- Marker: 28 px (phone 32 px) filled shape, 2 px white outline, white glyph. Selected marker grows 1.25× with a dark ring.
- Cluster: dark-blue `#1D4E89` circle with the count (white), size grows with count (3 steps).
- Highlight of nearby matches (SCR-008): pulsing ring around the marker, plus list item highlight.
- Chips: symbol + label, text colour dark on a light tint of the status colour (contrast ≥ 4.5:1).

## 3. Visual style (neutral POC theme, Q-030)

- Primary `#1D4E89`; neutrals grey scale; one accent for destructive actions (red as above); white surfaces; 8 px spacing grid; corner radius 8 px; 1 px borders; light shadow only for overlays.
- Typography: one font family that supports Arabic and Latin well (to be chosen in Technical Planning, e.g. IBM Plex Sans Arabic / Noto Sans Arabic); base 16 px, headings 20/24/32; line height 1.5 (1.7 for Arabic paragraphs).
- Icons: outline set, directional icons mirror in RTL.

## 4. Responsive behaviour (FEAT-018)

| Breakpoint | Width | Pattern |
|------------|-------|---------|
| Phone | 360–767 px | Single column; bottom tab bar; map full screen; sheets and full-screen forms; cards instead of tables |
| Tablet | 768–1199 px | Desktop pattern, filter panel collapsible, tables allowed |
| Desktop | ≥ 1200 px | Top bar, side filter panel (320 px), two-column forms |

- No horizontal page scroll at any width; long text wraps; tables become cards on phone.
- Touch targets ≥ 44×44 px with ≥ 8 px spacing; primary actions reachable by thumb (bottom of phone screens).
- Supported browsers: NFR-COMP-001.

## 5. Forms

1. Labels above fields; required fields marked `*` and described once at the top.
2. Validate on blur after first interaction and on save; show the message under the field, focus the first invalid field, summarise at the top on phone.
3. Do not clear the form on error; never clear the password field only.
4. Destructive actions need a confirmation naming the object; irreversible-looking actions state what is recoverable (soft delete: "An Admin can restore it").
5. Save buttons show progress and are disabled while saving (no double submit).
6. Success feedback is a short toast ("Asset saved") and a visible result (details screen), never toast only.

## 6. Map interaction

1. Initial frame: the Kingdom. After search/filter the map offers *Zoom to results*.
2. Clustering whenever markers would overlap; clicking a cluster zooms into it.
3. Pin placement: tap/click to place, drag to adjust, coordinates shown (6 decimals, WGS84), *Use my location* uses the browser permission prompt and explains what happens when denied.
4. Out-of-Kingdom pin: yellow banner "This location is outside the Kingdom. You can still save." (never blocks).
5. Attribution of the base map is always visible (provider licence requirement, Q-010).
6. If the base map cannot load: message with *Retry* and a link to the list.

## 7. Accessibility (NFR-USA-002, Should for the POC)

- Text contrast ≥ 4.5:1, UI components ≥ 3:1; visible focus ring; all functions reachable with keyboard; map actions have list equivalents (the list and details are the accessible path to every asset).
- Form controls have programmatic labels; errors are announced (`aria-live`); dialogs trap focus and return it on close.
- Language of the page and of mixed-language fragments declared (`lang`).
- Respect reduced-motion for the cluster/pin animations.

## 8. Microcopy (key messages, keep short and plain)

| Key | English | Arabic |
|-----|---------|--------|
| login.error | Email or password is incorrect. | البريد الإلكتروني أو كلمة المرور غير صحيحة. |
| login.locked | Too many attempts. Try again in {minutes} minutes. | محاولات كثيرة. حاول مرة أخرى بعد {minutes} دقيقة. |
| password.policy | At least 10 characters, with a letter and a digit. | 10 أحرف على الأقل، وتحتوي على حرف ورقم. |
| field.required | This field is required. | هذا الحقل مطلوب. |
| image.invalid | Use a JPG or PNG image up to 5 MB. | استخدم صورة بصيغة JPG أو PNG لا يتجاوز حجمها 5 ميجابايت. |
| location.required | Choose the asset location on the map. | حدّد موقع الأصل على الخريطة. |
| location.outside | This location is outside the Kingdom. You can still save. | هذا الموقع خارج المملكة. يمكنك الحفظ مع ذلك. |
| gps.denied | Location access is off. Tap the map to place the pin. | الوصول إلى الموقع غير مفعّل. اضغط على الخريطة لوضع الدبوس. |
| nearby.title | Assets already exist within {meters} m | توجد أصول على بُعد {meters} م أو أقل |
| nearby.continue | Continue anyway | متابعة على أي حال |
| asset.saved | Asset {number} saved. | تم حفظ الأصل {number}. |
| asset.conflict | This asset was changed by someone else. Reload to see the latest version. | تم تعديل هذا الأصل بواسطة مستخدم آخر. أعد التحميل لعرض آخر نسخة. |
| asset.delete.confirm | Delete {number}? It will be hidden everywhere. An Admin can restore it. | حذف {number}؟ سيتم إخفاؤه من جميع الشاشات ويمكن لمدير النظام استرجاعه. |
| category.delete.blocked | This category is used by assets. Deactivate it instead. | هذا التصنيف مستخدم في أصول. قم بإيقافه بدلًا من حذفه. |
| user.lastAdmin | The last active System Admin cannot be deactivated or changed. | لا يمكن إيقاف آخر مدير نظام نشط أو تغيير دوره. |
| search.empty | No assets match your search. | لا توجد أصول مطابقة للبحث. |
| forbidden | You don't have permission to view this page. | ليست لديك صلاحية لعرض هذه الصفحة. |
| offline | No connection. Changes are not saved. | لا يوجد اتصال. لن يتم حفظ التغييرات. |
