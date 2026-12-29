import i18next, { type i18n } from 'i18next';
import { initReactI18next } from 'react-i18next';
import { readDevice, saveDevice } from '../hooks/device-storage';
import { defaultLocale, supportedLocales, translationKeys, type Locale } from '@geo-assets/shared';

const STORAGE_KEY = 'ga.lang';

const isLocale = (value: unknown): value is Locale =>
  supportedLocales.some((locale) => locale === value);

/** The language chosen on this device, if any (RULE-025). */
export function readDeviceLocale(): Locale | undefined {
  const stored = readDevice(STORAGE_KEY);
  return isLocale(stored) ? stored : undefined;
}

export const saveDeviceLocale = (locale: Locale): void => saveDevice(STORAGE_KEY, locale);

const resourcesFor = (locale: Locale) => ({
  translation: Object.fromEntries(
    Object.entries(translationKeys).map(([key, text]) => [key, text[locale]])
  ),
});

export function createI18n(locale: Locale = readDeviceLocale() ?? defaultLocale): i18n {
  const instance = i18next.createInstance();
  void instance.use(initReactI18next).init({
    lng: locale,
    fallbackLng: false,
    supportedLngs: supportedLocales,
    resources: { ar: resourcesFor('ar'), en: resourcesFor('en') },
    // Keys are flat (`login.title`) and placeholders look like `{minutes}`.
    keySeparator: false,
    nsSeparator: false,
    interpolation: { prefix: '{', suffix: '}', escapeValue: false },
    initImmediate: false,
    react: { useSuspense: false },
  });
  return instance;
}
