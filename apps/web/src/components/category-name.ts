import type { Locale } from '@geo-assets/shared';

export const categoryName = (
  { nameAr, nameEn }: { nameAr: string; nameEn: string },
  locale: Locale
): string => (locale === 'ar' ? nameAr : nameEn);
