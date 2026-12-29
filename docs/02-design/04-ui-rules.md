# 04 – UI Rules

Phase: Design · Version: 2 (aligned to 2026-12-23 decisions) · Date: 2026-12-23
Applies to every active screen in [02-screens.md](02-screens.md). Sources: FEAT-017, FEAT-018, NFR-I18N-001, NFR-USA-001/002, RULE-019, RULE-020, RULE-025. Visual tokens and components are in [05-design-system.md](05-design-system.md).

## 1. Language and direction

1. Arabic is the default (RULE-025); the switch is in the header of every screen, including login (SCR-001). The choice is remembered per user/device (per browser before sign-in).
2. Arabic = `dir="rtl"`, English = `dir="ltr"`, set on the page root. Layout uses logical properties (start/end), never left/right.
3. **Mirror:** navigation order, form label alignment, table column order, back/forward arrows, breadcrumbs, progress, bottom-sheet handles. **Do not mirror:** the map itself and its controls' position conventions (zoom stays at its usual corner), media icons, numerals, the status symbols, charts' value axis.
4. **User-entered text** (asset name, notes, user names) is rendered with automatic direction (`dir="auto"`) so Arabic text in an English UI (and the reverse) reads correctly, and is never translated or altered (RULE-019). Category names are bilingual and follow the interface language.
5. **Numbers and dates:** Western digits (0–9) in both languages; Gregorian dates `DD/MM/YYYY`, time 24-hour, Asia/Riyadh; asset numbers are Latin/digit codes wrapped as isolated LTR inside Arabic text (`GA-00000001`). Hijri display is not in scope (Q-033). There is no category code.
6. **Never concatenate translated fragments;** every message is one translatable string with placeholders.
7. Language switch keeps the current screen, scroll position, map view, filters and unsaved form data (FEAT-017 AC1).
8. Interface text uses "username", never "email". There is no "change password" or "temporary password" wording in the UI; Admin actions say "set password" / "reset password".

## 2. Status symbology (RULE-020, FEAT-010 AC2)

Colour is never the only signal: each status has a colour **and** a shape **and** a glyph, used identically on markers, chips, legend, dashboard and details.

| Status | Colour | Shape | Glyph | English / Arabic |
|--------|--------|-------|-------|------------------|
| `good` | green `#067647` | circle | ✓ | Good condition / بحالة جيدة |
| `needs_maintenance` | amber `#B54708` | triangle | ! | Needs maintenance / يحتاج إلى صيانة |
| `out_of_service` | red `#B42318` | square | × | Out of service / خارج الخدمة |

- Marker: 28 px (phone 32 px) filled shape, 2 px white outline, white glyph. Selected marker grows 1.25× with a dark ring.
- Cluster: navy `#17365D` circle with the count (white), size grows with count (3 steps).
- Highlight of nearby matches (SCR-008): pulsing ring around the marker, plus list item highlight.
- Chips: symbol + label, text colour dark on a light tint of the status colour (contrast ≥ 4.5:1).

## 3. Visual style (DGA Platforms Code with the GeoAssets brand, Q-030, CR-003, CR-005, CR-006)

- Tokens and component specifications: [05-design-system.md](05-design-system.md). Primary `#17365D`; neutral grey scale; destructive/out-of-service red; white surfaces; 8 px spacing grid; corner radius 4 px for controls and 16 px for cards; 1 px borders; light shadow only for overlays.
- Typography: "Cairo", the typeface of the Arabic logo, for Arabic and Latin (CR-006; fallback "Noto Sans Arabic", system fonts); base 16 px, headings 20/24/32; line height 1.5 (1.7 for Arabic paragraphs).
- Icons: outline set; directional icons mirror in RTL.
- Simple, practical layout: no marketing hero pages, no decorative dashboard charts beyond simple bars/tiles, no hidden gestures for primary actions.

## 4. Responsive behaviour (FEAT-018)

| Breakpoint | Width | Pattern |
|------------|-------|---------|
| Phone | 360–767 px | Single column; all links in a sidebar that opens over the page (CR-006); map full screen; sheets and full-screen forms; cards instead of tables |
| Tablet | 768–1199 px | Desktop pattern, filter panel collapsible, tables allowed |
| Desktop | ≥ 1200 px | Sidebar with all links, which the user can hide (CR-006), filters in a row above the map (CR-009), two-column forms |

- No horizontal page scroll at any width; long text wraps; tables become cards on phone.
- Touch targets ≥ 44×44 px with ≥ 8 px spacing; primary actions reachable by thumb (bottom of phone screens).
- Supported browsers: NFR-COMP-001 (recent stable Chrome, Edge, Firefox, Safari, including mobile browsers).

## 5. Forms

1. Labels above fields; required fields marked `*` and described once at the top.
2. Validate on blur after first interaction and on save; show the message under the field, focus the first invalid field, summarise at the top on phone.
3. Do not clear the form on error; never clear the password field only. Language switch never clears any field.
4. Destructive actions need a confirmation naming the object. Archive confirmation states that the asset disappears from list/map/search/dashboard/nearby, cannot be restored in the application, and its number is never reused.
5. Save buttons show progress and are disabled while saving (no double submit).
6. Success feedback is a short toast ("Asset saved") and a visible result (details screen or list), never toast only.
7. Field limits shown as counters when near the limit: asset name max 100 characters; notes max 1,000 characters; category names max 80 characters each; username/name limits defined in Technical Planning. No entity-reference field.

## 6. Map interaction

1. Initial frame: the Kingdom of Saudi Arabia. After search/filter the map offers *Zoom to results*.
2. Clustering whenever markers would overlap; clicking a cluster zooms into it.
3. Pin placement: tap/click to place, drag to adjust, coordinates shown (6 decimals, WGS84), *Use my location* uses the browser permission prompt and explains what happens when denied/unavailable; GPS is optional, manual map placement is mandatory.
4. Out-of-Kingdom pin: **error** banner "This location is outside the Kingdom. Choose a point inside Saudi Arabia to continue." The form cannot be saved with an outside pin (RULE-010, Q-021).
5. Attribution of the base map is always visible and comes from server configuration (provider licence requirement, Q-010; OSM or Esri Hybrid acceptable; no paid service without prior approval).
6. If the base map cannot load: message with *Retry* and a link to the list; list and search remain usable (FEAT-010 AC7).

## 7. Accessibility (NFR-USA-002, Should for the POC)

- Text contrast ≥ 4.5:1, UI components ≥ 3:1; visible focus ring; all functions reachable with keyboard; map actions have list equivalents (the list and details are the accessible path to every asset).
- Form controls have programmatic labels; errors are announced (`aria-live`); dialogs/sheets trap focus and return it on close.
- Language of the page and of mixed-language fragments declared (`lang`).
- Respect reduced-motion for cluster/pin animations.

## 8. Microcopy (key messages, keep short and plain)

| Key | English | Arabic |
|-----|---------|--------|
| login.error | Username or password is incorrect. | اسم المستخدم أو كلمة المرور غير صحيحة. |
| login.locked | Too many attempts. Try again in {minutes} minutes. | محاولات كثيرة. حاول مرة أخرى بعد {minutes} دقيقة. |
| field.required | This field is required. | هذا الحقل مطلوب. |
| image.invalid | Use a JPG or PNG image up to 5 MB. | استخدم صورة بصيغة JPG أو PNG لا يتجاوز حجمها 5 ميجابايت. |
| location.required | Choose the asset location on the map. | حدّد موقع الأصل على الخريطة. |
| location.outside | This location is outside the Kingdom. Choose a point inside Saudi Arabia to continue. | هذا الموقع خارج المملكة. اختر نقطة داخل المملكة العربية السعودية للمتابعة. |
| gps.denied | Location access is off. Tap the map to place the pin. | الوصول إلى الموقع غير مفعّل. اضغط على الخريطة لوضع الدبوس. |
| nearby.title | Assets of the same category already exist within {meters} m | توجد أصول من التصنيف نفسه على بُعد {meters} م أو أقل |
| nearby.continue | Continue anyway | متابعة على أي حال |
| asset.saved | Asset {number} saved. | تم حفظ الأصل {number}. |
| asset.conflict | This asset was changed by someone else. Reload to see the latest version. | تم تعديل هذا الأصل بواسطة مستخدم آخر. أعد التحميل لعرض آخر نسخة. |
| asset.archive.confirm | Archive {number}? It will be hidden everywhere, cannot be restored in the application, and its number is never reused. | أرشفة {number}؟ سيتم إخفاؤه من جميع الشاشات ولا يمكن استرجاعه من التطبيق، ولا يُعاد استخدام رقمه. |
| category.delete.blocked | This category is used by assets. Deactivate it instead. | هذا التصنيف مستخدم في أصول. قم بإيقافه بدلًا من حذفه. |
| user.lastAdmin | The last active System Admin cannot be deactivated or changed. | لا يمكن إيقاف آخر مدير نظام نشط أو تغيير دوره. |
| user.selfAction | You cannot deactivate your own account or change your own role. | لا يمكنك إيقاف حسابك أو تغيير دورك. |
| users.resetPassword | Password reset. The user's open sessions have ended. | تم تعيين كلمة مرور جديدة. انتهت جلسات المستخدم المفتوحة. |
| search.empty | No assets match your search. | لا توجد أصول مطابقة للبحث. |
| forbidden | You don't have permission to view this page. | ليست لديك صلاحية لعرض هذه الصفحة. |
| offline | No connection. Changes are not saved. | لا يوجد اتصال. لن يتم حفظ التغييرات. |
