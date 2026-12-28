export type Locale = 'ar' | 'en';

export const defaultLocale: Locale = 'ar';
export const supportedLocales: Locale[] = ['ar', 'en'];

export interface TranslationResources {
  [key: string]: {
    ar: string;
    en: string;
  };
}

export const translationKeys: TranslationResources = {
  'app.name': { ar: 'أصول جغرافية', en: 'GeoAssets' },
  'app.tagline': { ar: 'نظام إدارة الأصول الميدانية', en: 'Field Asset Management System' },
  'nav.map': { ar: 'الخريطة', en: 'Map' },
  'nav.assets': { ar: 'الأصول', en: 'Assets' },
  'nav.dashboard': { ar: 'لوحة المؤشرات', en: 'Dashboard' },
  'nav.admin': { ar: 'الإدارة', en: 'Administration' },
  'nav.categories': { ar: 'التصنيفات', en: 'Categories' },
  'nav.users': { ar: 'المستخدمون', en: 'Users' },
  'nav.logout': { ar: 'تسجيل الخروج', en: 'Sign out' },
  'login.title': { ar: 'تسجيل الدخول', en: 'Sign in' },
  'login.username': { ar: 'اسم المستخدم', en: 'Username' },
  'login.password': { ar: 'كلمة المرور', en: 'Password' },
  'login.submit': { ar: 'دخول', en: 'Sign in' },
  'login.error': { ar: 'اسم مستخدم أو كلمة مرور غير صحيحة', en: 'Invalid username or password' },
  'login.locked': { ar: 'الحساب مقفل مؤقتاً. يرجى المحاولة بعد {minutes} دقيقة', en: 'Account locked. Try again after {minutes} minutes' },
  'language.switch': { ar: 'تغيير اللغة', en: 'Change language' },
  'common.save': { ar: 'حفظ', en: 'Save' },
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
  'status.good': { ar: 'بحالة جيدة', en: 'Good condition' },
  'status.needs_maintenance': { ar: 'يحتاج إلى صيانة', en: 'Needs maintenance' },
  'status.out_of_service': { ar: 'خارج الخدمة', en: 'Out of service' },
  'error.generic': { ar: 'حدث خطأ، يرجى المحاولة مرة أخرى', en: 'An error occurred, please try again' },
  'error.not_found': { ar: 'غير موجود', en: 'Not found' },
  'error.forbidden': { ar: 'غير مسموح لك بهذه العملية', en: 'You are not allowed to perform this action' },
};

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
