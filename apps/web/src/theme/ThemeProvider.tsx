import {
  createContext,
  use,
  useCallback,
  useLayoutEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { readDevice, saveDevice } from '../hooks/device-storage';
import { useMediaQuery } from '../hooks/useMediaQuery';

export type Theme = 'light' | 'dark';

interface ThemeContextValue {
  theme: Theme;
  toggleTheme: () => void;
}

const STORAGE_KEY = 'ga.theme';
const ThemeContext = createContext<ThemeContextValue | null>(null);

/** The choice made on this device; until there is one, the operating system's setting. */
export function ThemeProvider({ children }: { children: ReactNode }) {
  const [chosen, setChosen] = useState<Theme | null>(() => {
    const stored = readDevice(STORAGE_KEY);
    return stored === 'light' || stored === 'dark' ? stored : null;
  });
  const systemDark = useMediaQuery('(prefers-color-scheme: dark)');
  const theme = chosen ?? (systemDark ? 'dark' : 'light');

  // On <html> too: dialogs and menus render outside #root.
  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  const toggleTheme = useCallback(() => {
    const next = theme === 'dark' ? 'light' : 'dark';
    saveDevice(STORAGE_KEY, next);
    setChosen(next);
  }, [theme]);

  const value = useMemo(() => ({ theme, toggleTheme }), [theme, toggleTheme]);
  return <ThemeContext value={value}>{children}</ThemeContext>;
}

export function useTheme(): ThemeContextValue {
  const value = use(ThemeContext);
  if (!value) throw new Error('useTheme must be used inside ThemeProvider');
  return value;
}
