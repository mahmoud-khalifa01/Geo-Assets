import { useState } from 'react';
import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import { routes } from './app/routes';
import { SessionProvider } from './app/session';
import { Toasts } from './components/Toasts';
import { useInertBackground } from './hooks/useInertBackground';
import { LocaleProvider } from './i18n/LocaleProvider';
import { ThemeProvider } from './theme/ThemeProvider';

export default function App({ router }: { router?: ReturnType<typeof createBrowserRouter> }) {
  const [activeRouter] = useState(() => router ?? createBrowserRouter(routes));
  useInertBackground();
  return (
    <ThemeProvider>
      <LocaleProvider>
        <SessionProvider>
          <RouterProvider router={activeRouter} />
          <Toasts />
        </SessionProvider>
      </LocaleProvider>
    </ThemeProvider>
  );
}
