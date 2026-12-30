export type Locale = 'ar' | 'en';

export const defaultLocale: Locale = 'ar';
export const supportedLocales: Locale[] = ['ar', 'en'];

export interface TranslationResources {
  [key: string]: {
    ar: string;
    en: string;
  };
}

const messages = {
  'app.name': { ar: 'الأصول الجغرافية', en: 'GeoAssets' },
  'app.tagline': {
    ar: 'إدارة الأصول الجغرافية',
    en: 'Geographic Intelligence & Asset Management',
  },
  'nav.map': { ar: 'الخريطة', en: 'Map' },
  'nav.assets': { ar: 'الأصول', en: 'Assets' },
  'nav.dashboard': { ar: 'لوحة المؤشرات', en: 'Dashboard' },
  'nav.admin': { ar: 'الإدارة', en: 'Administration' },
  'nav.categories': { ar: 'التصنيفات', en: 'Categories' },
  'nav.users': { ar: 'المستخدمون', en: 'Users' },
  'nav.logout': { ar: 'تسجيل الخروج', en: 'Sign out' },
  'nav.main': { ar: 'التنقل الرئيسي', en: 'Main navigation' },
  'nav.account': { ar: 'حساب المستخدم', en: 'User account' },
  'nav.skip': { ar: 'انتقل إلى المحتوى', en: 'Skip to content' },
  'role.admin': { ar: 'مدير النظام', en: 'Administrator' },
  'role.viewer': { ar: 'مستخدم استعراض', en: 'Viewer' },
  'asset.add': { ar: 'إضافة أصل', en: 'Add asset' },
  'asset.edit': { ar: 'تعديل الأصل', en: 'Edit asset' },
  'asset.details': { ar: 'تفاصيل الأصل', en: 'Asset details' },
  'login.title': { ar: 'تسجيل الدخول', en: 'Sign in' },
  'login.username': { ar: 'اسم المستخدم', en: 'Username' },
  'login.password': { ar: 'كلمة المرور', en: 'Password' },
  'login.submit': { ar: 'دخول', en: 'Sign in' },
  'login.error': {
    ar: 'اسم المستخدم أو كلمة المرور غير صحيحة.',
    en: 'Username or password is incorrect.',
  },
  // Arabic counts: 1, 2 and 3-10 change the noun; every other number uses the base key.
  'login.locked': {
    ar: 'محاولات كثيرة. حاول مرة أخرى بعد {minutes} دقيقة.',
    en: 'Too many attempts. Try again in {minutes} minutes.',
  },
  'login.locked_one': {
    ar: 'محاولات كثيرة. حاول مرة أخرى بعد دقيقة واحدة.',
    en: 'Too many attempts. Try again in 1 minute.',
  },
  'login.locked_two': {
    ar: 'محاولات كثيرة. حاول مرة أخرى بعد دقيقتين.',
    en: 'Too many attempts. Try again in 2 minutes.',
  },
  'login.locked_few': {
    ar: 'محاولات كثيرة. حاول مرة أخرى بعد {minutes} دقائق.',
    en: 'Too many attempts. Try again in {minutes} minutes.',
  },
  'login.help': {
    ar: 'يعيّن مدير النظام كلمات المرور.',
    en: 'Passwords are assigned by a System Admin.',
  },
  'login.username_hint': {
    ar: 'أحرف إنجليزية صغيرة وأرقام، مثل sara.alharbi',
    en: 'Lowercase letters and numbers, for example sara.alharbi',
  },
  'login.username_invalid': {
    ar: 'اسم المستخدم من 3 إلى 64 حرفًا.',
    en: 'Username must be 3 to 64 characters.',
  },
  'login.password_too_long': {
    ar: 'كلمة المرور لا تتجاوز 128 حرفًا.',
    en: 'Password can be at most 128 characters.',
  },
  'login.show_password': { ar: 'إظهار كلمة المرور', en: 'Show password' },
  'login.hide_password': { ar: 'إخفاء كلمة المرور', en: 'Hide password' },
  'login.session_expired': {
    ar: 'انتهت الجلسة. سجّل الدخول للعودة إلى الصفحة نفسها.',
    en: 'Your session has ended. Sign in to return to the same page.',
  },
  // Names the language the switch leads to, written in that language.
  'language.other': { ar: 'English', en: 'العربية' },
  'common.save': { ar: 'حفظ', en: 'Save' },
  'common.retry': { ar: 'إعادة المحاولة', en: 'Try again' },
  'common.loading': { ar: 'جارٍ التحميل', en: 'Loading' },
  'field.required': { ar: 'هذا الحقل مطلوب.', en: 'This field is required.' },
  'offline.message': {
    ar: 'لا يوجد اتصال. لن يتم حفظ التغييرات.',
    en: 'No connection. Changes are not saved.',
  },
  'page.back_to_map': { ar: 'الذهاب إلى الخريطة', en: 'Go to the map' },
  'page.back_to_assets': { ar: 'الذهاب إلى قائمة الأصول', en: 'Go to the assets list' },
  'page.not_found': { ar: 'الصفحة غير موجودة', en: 'Page not found' },
  'page.not_found_hint': {
    ar: 'ربما تغيّر الرابط، أو لم يعد هذا العنصر متاحًا.',
    en: 'The link may have changed, or this item is no longer available.',
  },
  'page.forbidden': {
    ar: 'ليست لديك صلاحية لعرض هذه الصفحة.',
    en: "You don't have permission to view this page.",
  },
  'page.forbidden_hint': {
    ar: 'هذه الصفحة لمدير النظام فقط.',
    en: 'Only administrators can open this page.',
  },
  'common.cancel': { ar: 'إلغاء', en: 'Cancel' },
  'common.delete': { ar: 'حذف', en: 'Delete' },
  'common.edit': { ar: 'تعديل', en: 'Edit' },
  'common.name': { ar: 'الاسم', en: 'Name' },
  'common.status': { ar: 'الحالة', en: 'Status' },
  'common.category': { ar: 'التصنيف', en: 'Category' },
  'common.location': { ar: 'الموقع', en: 'Location' },
  'common.image': { ar: 'الصورة', en: 'Image' },
  'common.notes': { ar: 'ملاحظات', en: 'Notes' },
  'common.createdAt': { ar: 'تاريخ الإنشاء', en: 'Created at' },
  'common.updatedAt': { ar: 'تاريخ التعديل', en: 'Updated at' },
  'common.createdBy': { ar: 'أنشأه', en: 'Created by' },
  'common.updatedBy': { ar: 'عدّله', en: 'Updated by' },
  'status.good': { ar: 'بحالة جيدة', en: 'Good condition' },
  'status.needs_maintenance': { ar: 'يحتاج إلى صيانة', en: 'Needs maintenance' },
  'status.out_of_service': { ar: 'خارج الخدمة', en: 'Out of service' },
  'error.generic': {
    ar: 'حدث خطأ، يرجى المحاولة مرة أخرى',
    en: 'An error occurred, please try again',
  },
  'error.not_found': { ar: 'غير موجود', en: 'Not found' },
  'error.forbidden': {
    ar: 'غير مسموح لك بهذه العملية',
    en: 'You are not allowed to perform this action',
  },
  'error.throttled': {
    ar: 'طلبات كثيرة خلال وقت قصير. انتظر دقيقة ثم حاول مرة أخرى.',
    en: 'Too many requests in a short time. Wait a minute, then try again.',
  },
  'error.network': {
    ar: 'تعذّر الاتصال بالخادم. تحقق من الاتصال ثم حاول مرة أخرى.',
    en: 'Could not reach the server. Check your connection and try again.',
  },
  'error.crashed': { ar: 'تعذّر عرض هذه الصفحة', en: 'This page could not be shown' },
  'error.crashed_hint': {
    ar: 'حدث خطأ غير متوقع. أعد تحميل الصفحة أو ارجع إلى الخريطة.',
    en: 'Something unexpected happened. Reload the page or go back to the map.',
  },
  'common.reload': { ar: 'إعادة تحميل', en: 'Reload' },
  'error.load_failed': { ar: 'تعذّر تحميل الصفحة', en: 'This page could not be loaded' },
  'nav.menu': {
    ar: 'القائمة',
    en: 'Menu',
  },
  'nav.show': {
    ar: 'إظهار القائمة الجانبية',
    en: 'Show the sidebar',
  },
  'nav.hide': {
    ar: 'إخفاء القائمة الجانبية',
    en: 'Hide the sidebar',
  },
  'theme.dark': {
    ar: 'الوضع الداكن',
    en: 'Dark mode',
  },
  'theme.light': {
    ar: 'الوضع الفاتح',
    en: 'Light mode',
  },
  'common.close': {
    ar: 'إغلاق',
    en: 'Close',
  },
  'common.back': {
    ar: 'رجوع',
    en: 'Back',
  },
  'common.state': {
    ar: 'الحالة',
    en: 'State',
  },
  'common.actions': {
    ar: 'الإجراءات',
    en: 'Actions',
  },
  'state.active': {
    ar: 'مفعّل',
    en: 'Active',
  },
  'state.inactive': {
    ar: 'غير مفعّل',
    en: 'Inactive',
  },
  'field.invalid': {
    ar: 'القيمة غير صالحة.',
    en: 'This value is not valid.',
  },
  'form.required_hint': {
    ar: 'الحقول المميزة بعلامة * مطلوبة.',
    en: 'Fields marked with * are required.',
  },
  'form.errors_summary': {
    ar: 'راجع هذه الحقول: {fields}',
    en: 'Check these fields: {fields}',
  },
  'form.restored': {
    ar: 'استعدنا بياناتك التي لم تُحفظ.',
    en: 'We kept the data you had not saved.',
  },
  'form.discard': {
    ar: 'تجاهل التغييرات',
    en: 'Discard changes',
  },
  'pager.label': {
    ar: 'صفحات القائمة',
    en: 'List pages',
  },
  'pager.size': {
    ar: 'عدد العناصر في الصفحة',
    en: 'Items per page',
  },
  'pager.per_page': {
    ar: '{size} في الصفحة',
    en: '{size} per page',
  },
  'pager.previous': {
    ar: 'الصفحة السابقة',
    en: 'Previous page',
  },
  'pager.next': {
    ar: 'الصفحة التالية',
    en: 'Next page',
  },
  'pager.position': {
    ar: 'صفحة {page} من {pages}',
    en: 'Page {page} of {pages}',
  },
  'sort.label': {
    ar: 'ترتيب حسب',
    en: 'Sort by',
  },
  'sort.ascending': {
    ar: 'ترتيب تصاعدي',
    en: 'sort ascending',
  },
  'sort.descending': {
    ar: 'ترتيب تنازلي',
    en: 'sort descending',
  },
  'sort.option_asc': {
    ar: '{field} (تصاعدي)',
    en: '{field} (ascending)',
  },
  'sort.option_desc': {
    ar: '{field} (تنازلي)',
    en: '{field} (descending)',
  },
  'filter.search': {
    ar: 'ابحث باسم الأصل أو رقمه',
    en: 'Search by asset name or number',
  },
  'filter.clear_search': {
    ar: 'مسح البحث',
    en: 'Clear search',
  },
  'filter.open': {
    ar: 'التصفية',
    en: 'Filters',
  },
  'filter.open_count': {
    ar: 'التصفية ({count})',
    en: 'Filters ({count})',
  },
  'filter.apply': {
    ar: 'تطبيق',
    en: 'Apply',
  },
  'filter.clear': {
    ar: 'مسح عوامل التصفية',
    en: 'Clear filters',
  },
  'filter.active': {
    ar: 'عوامل التصفية المفعّلة',
    en: 'Active filters',
  },
  'filter.remove': {
    ar: 'إزالة: {name}',
    en: 'Remove: {name}',
  },
  'filter.from': {
    ar: 'من',
    en: 'From',
  },
  'filter.to': {
    ar: 'إلى',
    en: 'To',
  },
  'filter.from_date': {
    ar: 'من {date}',
    en: 'From {date}',
  },
  'filter.to_date': {
    ar: 'إلى {date}',
    en: 'To {date}',
  },
  'filter.dates_invalid': {
    ar: 'يجب ألا يسبق تاريخ النهاية تاريخ البداية.',
    en: 'The end date cannot be before the start date.',
  },
  'search.empty': {
    ar: 'لا توجد أصول مطابقة للبحث.',
    en: 'No assets match your search.',
  },
  'asset.none': {
    ar: 'لا توجد أصول مسجلة بعد.',
    en: 'No assets yet.',
  },
  'asset.count': {
    ar: 'عدد الأصول: {total}',
    en: 'Assets: {total}',
  },
  'asset.number': {
    ar: 'رقم الأصل',
    en: 'Asset number',
  },
  'asset.registered_at': {
    ar: 'تاريخ التسجيل',
    en: 'Registration date',
  },
  'asset.view': {
    ar: 'عرض التفاصيل',
    en: 'View details',
  },
  'asset.photo': {
    ar: 'الصورة (اختيارية)',
    en: 'Photo (optional)',
  },
  'asset.image_alt': {
    ar: 'صورة الأصل',
    en: 'Photo of the asset',
  },
  'asset.no_image': {
    ar: 'لا توجد صورة',
    en: 'No photo',
  },
  'asset.image_failed': {
    ar: 'تعذّر تحميل الصورة',
    en: 'The photo could not be loaded',
  },
  'asset.no_notes': {
    ar: 'لا توجد ملاحظات',
    en: 'No notes',
  },
  'asset.open_in_map': {
    ar: 'فتح في الخريطة',
    en: 'Open in map',
  },
  'asset.generated': {
    ar: 'يُنشأ عند الحفظ',
    en: 'Generated on save',
  },
  'asset.name_too_long': {
    ar: 'الاسم لا يتجاوز 100 حرف.',
    en: 'The name can be at most 100 characters.',
  },
  'asset.notes_too_long': {
    ar: 'الملاحظات لا تتجاوز 1000 حرف.',
    en: 'Notes can be at most 1,000 characters.',
  },
  'asset.saved': {
    ar: 'تم حفظ الأصل {number}.',
    en: 'Asset {number} saved.',
  },
  'asset.conflict': {
    ar: 'تم تعديل هذا الأصل بواسطة مستخدم آخر. أعد التحميل لعرض آخر نسخة، وستُفقد تعديلاتك.',
    en: 'This asset was changed by someone else. Reload to see the latest version; your changes will be lost.',
  },
  'asset.reload': {
    ar: 'إعادة التحميل',
    en: 'Reload',
  },
  'asset.gone': {
    ar: 'لم يعد هذا الأصل متاحًا.',
    en: 'This asset is no longer available.',
  },
  'image.choose': {
    ar: 'اختيار صورة',
    en: 'Choose a photo',
  },
  'image.replace': {
    ar: 'استبدال الصورة',
    en: 'Replace the photo',
  },
  'image.remove': {
    ar: 'إزالة الصورة',
    en: 'Remove the photo',
  },
  'image.hint': {
    ar: 'صورة واحدة JPG أو PNG حتى 5 ميجابايت.',
    en: 'One JPG or PNG image up to 5 MB.',
  },
  'image.invalid': {
    ar: 'استخدم صورة بصيغة JPG أو PNG لا يتجاوز حجمها 5 ميجابايت.',
    en: 'Use a JPG or PNG image up to 5 MB.',
  },
  'image.try_again': {
    ar: 'تعذّر إرفاق الصورة. احفظ مرة أخرى.',
    en: 'The photo could not be attached. Save again.',
  },
  'location.hint': {
    ar: 'اضغط على الخريطة لوضع الدبوس، واسحبه لتعديل مكانه.',
    en: 'Tap the map to place the pin, then drag it to adjust.',
  },
  'location.keyboard_hint': {
    ar: 'لوحة المفاتيح: الأسهم تحرك الخريطة، ومع Shift بخطوات صغيرة. يضع Enter الدبوس في المنتصف.',
    en: 'Keyboard: arrows move the map, with Shift in small steps. Enter places the pin at the centre.',
  },
  'location.map_label': {
    ar: 'خريطة اختيار الموقع',
    en: 'Map for choosing the location',
  },
  'location.pin': {
    ar: 'موقع الأصل',
    en: 'Asset location',
  },
  'location.none': {
    ar: 'لم يُحدَّد الموقع بعد',
    en: 'No location chosen yet',
  },
  'location.use_mine': {
    ar: 'استخدام موقعي الحالي',
    en: 'Use my location',
  },
  'location.required': {
    ar: 'حدّد موقع الأصل على الخريطة.',
    en: 'Choose the asset location on the map.',
  },
  'location.outside': {
    ar: 'هذا الموقع خارج المملكة. اختر نقطة داخل المملكة العربية السعودية للمتابعة.',
    en: 'This location is outside the Kingdom. Choose a point inside Saudi Arabia to continue.',
  },
  'gps.denied': {
    ar: 'الوصول إلى الموقع غير مفعّل. استخدم الخريطة بدلًا منه.',
    en: 'Location access is off. Use the map instead.',
  },
  'gps.unavailable': {
    ar: 'تعذّر تحديد موقعك الآن. استخدم الخريطة بدلًا منه.',
    en: 'Your position is not available now. Use the map instead.',
  },
  'map.attribution': { ar: 'إظهار مصدر الخريطة', en: 'Show the source of the map' },
  'toast.label': { ar: 'إشعار', en: 'Notification' },
  'toast.region': { ar: 'الإشعارات ({hotkey})', en: 'Notifications ({hotkey})' },
  'map.unavailable': {
    ar: 'تعذّر تحميل خلفية الخريطة. ما زالت الأصول والقائمة متاحة.',
    en: 'The base map could not be loaded. Assets and the list still work.',
  },
  'map.zoom_in': {
    ar: 'تكبير',
    en: 'Zoom in',
  },
  'map.zoom_out': {
    ar: 'تصغير',
    en: 'Zoom out',
  },
  'map.zoom_results': {
    ar: 'عرض كل النتائج على الخريطة',
    en: 'Zoom to results',
  },
  'map.locate': {
    ar: 'الانتقال إلى موقعي',
    en: 'Go to my location',
  },
  'map.legend': {
    ar: 'دليل الرموز',
    en: 'Legend',
  },
  'map.legend_cluster': {
    ar: 'مجموعة أصول وعددها',
    en: 'Group of assets with its count',
  },
  'map.selected': {
    ar: 'الأصل المحدد',
    en: 'Selected asset',
  },
  'map.as_list': {
    ar: 'عرض كقائمة',
    en: 'View as list',
  },
  'list.on_map': {
    ar: 'عرض على الخريطة',
    en: 'View on the map',
  },
  'nearby.title': {
    ar: 'توجد أصول من التصنيف نفسه على بُعد {meters} م أو أقل',
    en: 'Assets of the same category already exist within {meters} m',
  },
  'nearby.explanation': {
    ar: 'تُقارَن أصول التصنيف نفسه فقط. تأكد من أن الأصل غير مسجل من قبل.',
    en: 'Only assets of the same category are compared. Check that this asset is not already registered.',
  },
  'nearby.distance': {
    ar: 'على بُعد {meters} م',
    en: '{meters} m away',
  },
  'nearby.view': {
    ar: 'عرض',
    en: 'View',
  },
  'nearby.view_label': {
    ar: 'عرض الأصل {number} في تبويب جديد',
    en: 'View asset {number} in a new tab',
  },
  'nearby.more': {
    ar: 'يُعرض أقرب {count} أصول، ويوجد غيرها.',
    en: 'Showing the nearest {count}; there are more.',
  },
  'nearby.confirm': {
    ar: 'أؤكد أن هذه أصول مختلفة',
    en: 'I confirm that these are different assets',
  },
  'nearby.continue': {
    ar: 'متابعة على أي حال',
    en: 'Continue anyway',
  },
  'nearby.adjust': {
    ar: 'إلغاء وتعديل الموقع',
    en: 'Cancel and adjust the location',
  },
  'nearby.failed': {
    ar: 'تعذّر التحقق من الأصول القريبة. يمكنك الحفظ على أي حال.',
    en: 'Nearby assets could not be checked. You can still save.',
  },
  'archive.action': {
    ar: 'أرشفة',
    en: 'Archive',
  },
  'archive.title': {
    ar: 'أرشفة الأصل؟',
    en: 'Archive this asset?',
  },
  'archive.explanation': {
    ar: 'سيختفي من الخريطة والقائمة والبحث ولوحة المؤشرات والتحقق من الأصول القريبة. لا يمكن استرجاعه من التطبيق، ولا يُعاد استخدام رقمه.',
    en: 'It will disappear from the map, list, search, dashboard and nearby check. It cannot be restored in the application, and its number is never reused.',
  },
  'archive.submit': {
    ar: 'أرشفة الأصل',
    en: 'Archive asset',
  },
  'archive.done': {
    ar: 'تمت أرشفة الأصل {number}.',
    en: 'Asset {number} archived.',
  },
  'archive.already': {
    ar: 'لم يعد هذا الأصل متاحًا.',
    en: 'This asset is no longer available.',
  },
  'category.add': {
    ar: 'إضافة تصنيف',
    en: 'Add category',
  },
  'category.edit': {
    ar: 'تعديل التصنيف',
    en: 'Edit category',
  },
  'category.name_ar': {
    ar: 'الاسم بالعربية',
    en: 'Arabic name',
  },
  'category.name_en': {
    ar: 'الاسم بالإنجليزية',
    en: 'English name',
  },
  'category.name_too_long': {
    ar: 'الاسم لا يتجاوز 80 حرفًا.',
    en: 'The name can be at most 80 characters.',
  },
  'category.duplicate_ar': {
    ar: 'يوجد تصنيف آخر بهذا الاسم العربي.',
    en: 'Another category has this Arabic name.',
  },
  'category.duplicate_en': {
    ar: 'يوجد تصنيف آخر بهذا الاسم الإنجليزي.',
    en: 'Another category has this English name.',
  },
  'category.assets': {
    ar: 'عدد الأصول (شامل المؤرشفة)',
    en: 'Assets (archived included)',
  },
  'category.none': {
    ar: 'لا توجد تصنيفات بعد.',
    en: 'No categories yet.',
  },
  'category.choose': {
    ar: 'اختر التصنيف',
    en: 'Choose a category',
  },
  'category.not_selectable': {
    ar: 'هذا التصنيف غير متاح. اختر تصنيفًا آخر.',
    en: 'This category is not available. Choose another one.',
  },
  'category.activate': {
    ar: 'تفعيل',
    en: 'Activate',
  },
  'category.deactivate': {
    ar: 'إيقاف',
    en: 'Deactivate',
  },
  'category.activated': {
    ar: 'تم تفعيل التصنيف.',
    en: 'Category activated.',
  },
  'category.deactivated': {
    ar: 'تم إيقاف التصنيف.',
    en: 'Category deactivated.',
  },
  'category.saved': {
    ar: 'تم حفظ التصنيف.',
    en: 'Category saved.',
  },
  'category.deleted': {
    ar: 'تم حذف التصنيف.',
    en: 'Category deleted.',
  },
  'category.delete_title': {
    ar: 'حذف التصنيف؟',
    en: 'Delete this category?',
  },
  'category.delete_hint': {
    ar: 'لا يستخدمه أي أصل. لا يمكن التراجع عن الحذف.',
    en: 'No asset uses it. This cannot be undone.',
  },
  'category.in_use': {
    ar: 'لا يمكن حذف هذا التصنيف',
    en: 'This category cannot be deleted',
  },
  'category.in_use_hint': {
    ar: 'هذا التصنيف مستخدم في أصول. قم بإيقافه بدلًا من حذفه.',
    en: 'This category is used by assets. Deactivate it instead.',
  },
  'category.in_use_inactive': {
    ar: 'هذا التصنيف مستخدم في أصول، وهو غير مفعّل بالفعل.',
    en: 'This category is used by assets and is already inactive.',
  },
  'user.add': {
    ar: 'إضافة مستخدم',
    en: 'Add user',
  },
  'user.edit': {
    ar: 'تعديل المستخدم',
    en: 'Edit user',
  },
  'user.search': {
    ar: 'ابحث بالاسم أو اسم المستخدم',
    en: 'Search by name or username',
  },
  'user.count': {
    ar: 'عدد المستخدمين: {total}',
    en: 'Users: {total}',
  },
  'user.none': {
    ar: 'لا يوجد مستخدمون مطابقون.',
    en: 'No users match.',
  },
  'user.role': {
    ar: 'الدور',
    en: 'Role',
  },
  'user.all_roles': {
    ar: 'كل الأدوار',
    en: 'All roles',
  },
  'user.all_states': {
    ar: 'كل الحالات',
    en: 'All states',
  },
  'user.last_sign_in': {
    ar: 'آخر دخول',
    en: 'Last sign-in',
  },
  'user.never': {
    ar: 'لم يسجل الدخول بعد',
    en: 'Never',
  },
  'user.active': {
    ar: 'الحساب مفعّل',
    en: 'Account is active',
  },
  'user.saved': {
    ar: 'تم حفظ المستخدم.',
    en: 'User saved.',
  },
  'user.name_too_long': {
    ar: 'الاسم لا يتجاوز 100 حرف.',
    en: 'The name can be at most 100 characters.',
  },
  'user.username_hint': {
    ar: 'من 3 إلى 64: أحرف إنجليزية صغيرة وأرقام و . _ -',
    en: '3 to 64: lowercase letters, digits and . _ -',
  },
  'user.username_invalid': {
    ar: 'استخدم من 3 إلى 64 من الأحرف الإنجليزية والأرقام و . _ - فقط.',
    en: 'Use 3 to 64 letters, digits and . _ - only.',
  },
  'user.username_taken': {
    ar: 'اسم المستخدم مستخدم بالفعل.',
    en: 'This username is already taken.',
  },
  'user.initial_password': {
    ar: 'كلمة المرور الأولى',
    en: 'Initial password',
  },
  'user.new_password': {
    ar: 'كلمة المرور الجديدة',
    en: 'New password',
  },
  'user.password_hint': {
    ar: 'من 10 إلى 128 حرفًا، منها حرف إنجليزي ورقم على الأقل. سلّمها للمستخدم؛ لن تظهر مرة أخرى.',
    en: '10 to 128 characters with at least one English letter and one digit. Give it to the user; it is not shown again.',
  },
  'user.password_invalid': {
    ar: 'استخدم من 10 إلى 128 حرفًا، منها حرف إنجليزي ورقم على الأقل.',
    en: 'Use 10 to 128 characters with at least one English letter and one digit.',
  },
  'user.generate': {
    ar: 'إنشاء كلمة مرور',
    en: 'Generate a password',
  },
  'user.reset_password': {
    ar: 'تعيين كلمة مرور',
    en: 'Reset password',
  },
  'user.reset_title': {
    ar: 'تعيين كلمة مرور جديدة؟',
    en: 'Set a new password?',
  },
  'user.reset_hint': {
    ar: 'ستنتهي جلسات المستخدم المفتوحة، ويُرفع القفل عن حسابه.',
    en: "The user's open sessions will end and any lock on the account is lifted.",
  },
  'user.reset_hint_self': {
    ar: 'ستنتهي جلستك الحالية، وتسجّل الدخول بكلمة المرور الجديدة.',
    en: 'Your current session will end, and you sign in again with the new password.',
  },
  'user.password_reset': {
    ar: 'تم تعيين كلمة مرور جديدة. انتهت جلسات المستخدم المفتوحة.',
    en: "Password reset. The user's open sessions have ended.",
  },
  'user.deactivate': {
    ar: 'إيقاف الحساب',
    en: 'Deactivate',
  },
  'user.deactivate_title': {
    ar: 'إيقاف هذا الحساب؟',
    en: 'Deactivate this account?',
  },
  'user.deactivate_hint': {
    ar: 'تنتهي جلسات المستخدم فورًا ولا يستطيع الدخول. يمكن تفعيل الحساب مرة أخرى.',
    en: "The user's sessions end at once and sign-in is blocked. The account can be activated again.",
  },
  'user.last_admin': {
    ar: 'لا يمكن إيقاف آخر مدير نظام نشط أو تغيير دوره.',
    en: 'The last active System Admin cannot be deactivated or changed.',
  },
  'user.self_action': {
    ar: 'لا يمكنك إيقاف حسابك أو تغيير دورك.',
    en: 'You cannot deactivate your own account or change your own role.',
  },
  'dashboard.total': {
    ar: 'إجمالي الأصول',
    en: 'Total assets',
  },
  'dashboard.by_category': {
    ar: 'الأصول حسب التصنيف',
    en: 'Assets by category',
  },
  'dashboard.refresh': {
    ar: 'تحديث',
    en: 'Refresh',
  },
  'dashboard.refreshed': {
    ar: 'آخر تحديث:',
    en: 'Last refreshed:',
  },
};

export type MessageKey = keyof typeof messages;

export const translationKeys: Readonly<TranslationResources> = messages;

export function t(key: string, locale: Locale, params?: Record<string, string | number>): string {
  const entry = translationKeys[key];
  if (!entry) {
    return key;
  }
  let text = entry[locale];
  if (params) {
    for (const [k, v] of Object.entries(params)) {
      text = text.replace(new RegExp(`\\{${k}\\}`, 'g'), String(v));
    }
  }
  return text;
}
