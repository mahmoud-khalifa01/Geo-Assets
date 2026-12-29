import { Moon, Sun } from 'lucide-react';
import { Button } from '@dev-dga/react';
import { useText } from '../i18n/useText';
import { useTheme } from '../theme/ThemeProvider';

export function ThemeSwitch() {
  const { t } = useText();
  const { theme, toggleTheme } = useTheme();
  const label = t(theme === 'dark' ? 'theme.light' : 'theme.dark');
  return (
    <Button
      variant="ghost"
      size="icon"
      className="ga-touch"
      aria-label={label}
      title={label}
      onClick={toggleTheme}
    >
      {theme === 'dark' ? <Sun aria-hidden="true" /> : <Moon aria-hidden="true" />}
    </Button>
  );
}
