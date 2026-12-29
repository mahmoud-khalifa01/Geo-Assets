import { useState } from 'react';
import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import { NotificationToast } from '@dev-dga/react';
import { routes } from './app/routes';
import { SessionProvider } from './app/session';
import { LocaleProvider } from './i18n/LocaleProvider';
import { ThemeProvider } from './theme/ThemeProvider';

export default function App({ router }: { router?: ReturnType<typeof createBrowserRouter> }) {
  const [activeRouter] = useState(() => router ?? createBrowserRouter(routes));
  return (
    <ThemeProvider>
      <LocaleProvider>
        <SessionProvider>
          <RouterProvider router={activeRouter} />
          <NotificationToast position="top-center" />
        </SessionProvider>
      </LocaleProvider>
    </ThemeProvider>
  );
}
