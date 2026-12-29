import { Languages } from 'lucide-react';
import { Button } from '@dev-dga/react';
import { useSession } from '../app/session';
import { useText } from '../i18n/useText';

export function LanguageSwitch() {
  const { t, locale } = useText();
  const { changeLanguage } = useSession();
  const other = locale === 'ar' ? 'en' : 'ar';
  return (
    <Button
      variant="ghost"
      className="ga-touch"
      lang={other}
      startIcon={<Languages aria-hidden="true" />}
      onClick={() => changeLanguage(other)}
    >
      {t('language.other')}
    </Button>
  );
}
