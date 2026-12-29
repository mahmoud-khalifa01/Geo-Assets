import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { ForbiddenPage, LoadFailed, PageLoading } from '../components/SystemPages';
import { loginUrl, LOGIN_PATH } from './return-to';
import { useCurrentUser, useSession } from './session';

export function RequireUser() {
  const { session } = useSession();
  const { pathname, search, hash } = useLocation();
  switch (session.status) {
    case 'loading':
      return <PageLoading />;
    case 'error':
      return <LoadFailed onRetry={session.retry} />;
    case 'anonymous':
      // After an explicit sign-out the next person should not land on this one's page.
      return (
        <Navigate
          replace
          to={
            session.reason === 'signed-out' ? LOGIN_PATH : loginUrl(`${pathname}${search}${hash}`)
          }
        />
      );
    case 'authenticated':
      return <Outlet />;
  }
}

/** Hides Admin screens from a Viewer. The API enforces the same rule on its own (RULE-002). */
export function RequireAdmin() {
  return useCurrentUser().role === 'admin' ? <Outlet /> : <ForbiddenPage />;
}
