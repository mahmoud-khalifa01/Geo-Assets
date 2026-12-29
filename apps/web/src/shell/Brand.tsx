import logoArDark from '../assets/logo-ar-dark.svg';
import logoAr from '../assets/logo-ar.svg';
import logoBilingualDark from '../assets/logo-bilingual-dark.svg';
import logoBilingual from '../assets/logo-bilingual.svg';
import logoEnDark from '../assets/logo-en-dark.svg';
import logoEn from '../assets/logo-en.svg';
import logoSymbolDark from '../assets/logo-symbol-dark.svg';
import logoSymbol from '../assets/logo-symbol.svg';
import { useText } from '../i18n/useText';
import { useTheme } from '../theme/ThemeProvider';

const LOGOS = {
  light: { ar: logoAr, en: logoEn, bilingual: logoBilingual, symbol: logoSymbol },
  dark: { ar: logoArDark, en: logoEnDark, bilingual: logoBilingualDark, symbol: logoSymbolDark },
};

/**
 * The approved logo (CR-005); sources and rules are in the repository's `brand/` folder.
 * Before sign-in it shows both names. In the header it follows the interface language, and
 * on phones only the symbol is left, so the controls have room.
 */
export function Brand({ bilingual = false }: { bilingual?: boolean }) {
  const { t, locale } = useText();
  const logos = LOGOS[useTheme().theme];
  if (bilingual) return <img className="ga-brand" src={logos.bilingual} alt={t('app.name')} />;
  return (
    <picture>
      <source media="(max-width: 767.98px)" srcSet={logos.symbol} />
      <img className="ga-brand" src={logos[locale]} alt={t('app.name')} />
    </picture>
  );
}
