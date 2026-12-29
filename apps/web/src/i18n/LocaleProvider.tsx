import { useLayoutEffect, useMemo, type ReactNode } from 'react';
import type { i18n as I18n } from 'i18next';
import { I18nextProvider } from 'react-i18next';
import { DgaProvider } from '@dev-dga/react';
import { useTheme } from '../theme/ThemeProvider';
import { createI18n } from './i18n';
import { useText } from './useText';

function Direction({ children }: { children: ReactNode }) {
  const { locale } = useText();
  const { theme } = useTheme();
  const dir = locale === 'ar' ? 'rtl' : 'ltr';

  // Dialogs and menus render outside #root, so the direction also belongs on <html>.
  useLayoutEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = dir;
  }, [locale, dir]);

  return (
    <DgaProvider dir={dir} locale={locale} mode={theme} className="ga-root">
      {children}
    </DgaProvider>
  );
}

export function LocaleProvider({ children, i18n }: { children: ReactNode; i18n?: I18n }) {
  const instance = useMemo(() => i18n ?? createI18n(), [i18n]);
  return (
    <I18nextProvider i18n={instance}>
      <Direction>{children}</Direction>
    </I18nextProvider>
  );
}
