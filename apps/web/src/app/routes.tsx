import { useEffect } from 'react';
import { Navigate, Outlet, useMatches, type RouteObject } from 'react-router-dom';
import type { MessageKey } from '@geo-assets/shared';
import { CrashPage, NotFoundPage } from '../components/SystemPages';
import { AssetDetailsPage } from '../features/assets/AssetDetailsPage';
import { EditAssetPage, NewAssetPage } from '../features/assets/AssetFormPage';
import { AssetsPage } from '../features/assets/AssetsPage';
import { LoginPage } from '../features/auth/LoginPage';
import { CategoriesPage } from '../features/categories/CategoriesPage';
import { DashboardPage } from '../features/dashboard/DashboardPage';
import { MapPage } from '../features/map/lazy';
import { UsersPage } from '../features/users/UsersPage';
import { useText } from '../i18n/useText';
import { AppShell } from '../shell/AppShell';
import { RequireAdmin, RequireUser } from './guards';
import { HOME_PATH, LOGIN_PATH } from './return-to';

interface RouteHandle {
  title: MessageKey;
}

const titled = (title: MessageKey): { handle: RouteHandle } => ({ handle: { title } });

function DocumentTitle() {
  const { t } = useText();
  const handle = useMatches().at(-1)?.handle as RouteHandle | undefined;
  const title = `${t(handle?.title ?? 'page.not_found')} · ${t('app.name')}`;
  useEffect(() => {
    document.title = title;
  }, [title]);
  return <Outlet />;
}

export const routes: RouteObject[] = [
  {
    element: <DocumentTitle />,
    errorElement: <CrashPage />,
    children: [
      { path: LOGIN_PATH, element: <LoginPage />, ...titled('login.title') },
      {
        element: <RequireUser />,
        children: [
          {
            element: <AppShell />,
            children: [
              { path: '/', element: <Navigate to={HOME_PATH} replace />, ...titled('nav.map') },
              {
                path: '/map',
                element: <MapPage />,
                ...titled('nav.map'),
              },
              {
                path: '/assets',
                element: <AssetsPage />,
                ...titled('nav.assets'),
              },
              {
                path: '/assets/:id',
                element: <AssetDetailsPage />,
                ...titled('asset.details'),
              },
              {
                path: '/dashboard',
                element: <DashboardPage />,
                ...titled('nav.dashboard'),
              },
              {
                element: <RequireAdmin />,
                children: [
                  {
                    path: '/assets/new',
                    element: <NewAssetPage />,
                    ...titled('asset.add'),
                  },
                  {
                    path: '/assets/:id/edit',
                    element: <EditAssetPage />,
                    ...titled('asset.edit'),
                  },
                  {
                    path: '/admin/categories',
                    element: <CategoriesPage />,
                    ...titled('nav.categories'),
                  },
                  {
                    path: '/admin/users',
                    element: <UsersPage />,
                    ...titled('nav.users'),
                  },
                ],
              },
              { path: '*', element: <NotFoundPage />, ...titled('page.not_found') },
            ],
          },
        ],
      },
    ],
  },
];
