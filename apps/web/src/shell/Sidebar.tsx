import { Link, useLocation } from 'react-router-dom';
import { Drawer, DrawerBody, DrawerContent, DrawerHeader, DrawerTitle } from '@dev-dga/react';
import { useCurrentUser } from '../app/session';
import { sharedSearch } from '../features/assets/filters';
import { useReturnFocus } from '../hooks/useReturnFocus';
import { useText } from '../i18n/useText';
import { ADMIN_NAV, isCurrent, MAIN_NAV, type NavItem } from './navigation';

export const SIDEBAR_ID = 'sidebar';

function NavLinks({ onNavigate }: { onNavigate?: () => void }) {
  const { t } = useText();
  const { role } = useCurrentUser();
  const location = useLocation();

  const list = (items: readonly NavItem[]) => (
    <ul>
      {items.map(({ to, label, icon: Icon }) => (
        <li key={to}>
          <Link
            // The map and the list show the same assets, so moving between them keeps the filter.
            to={{ pathname: to, search: sharedSearch(location, to) }}
            aria-current={isCurrent(location.pathname, to) ? 'page' : undefined}
            onClick={onNavigate}
          >
            <Icon aria-hidden="true" />
            {t(label)}
          </Link>
        </li>
      ))}
    </ul>
  );

  return (
    <nav className="ga-nav" aria-label={t('nav.main')}>
      {list(MAIN_NAV)}
      {role === 'admin' && (
        <>
          <h2>{t('nav.admin')}</h2>
          {list(ADMIN_NAV)}
        </>
      )}
    </nav>
  );
}

interface SidebarProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  isPhone: boolean;
}

/** Every link of the application (CR-006): beside the page, or over it on a phone. */
export function Sidebar({ open, onOpenChange, isPhone }: SidebarProps) {
  const { t } = useText();
  const returnFocus = useReturnFocus();
  if (isPhone) {
    return (
      <Drawer open={open} onOpenChange={onOpenChange}>
        <DrawerContent
          {...returnFocus}
          side="start"
          size="sm"
          id={SIDEBAR_ID}
          className="ga-sidebar-drawer"
          aria-describedby={undefined}
        >
          <DrawerHeader>
            <DrawerTitle>{t('nav.menu')}</DrawerTitle>
          </DrawerHeader>
          <DrawerBody>
            <NavLinks onNavigate={() => onOpenChange(false)} />
          </DrawerBody>
        </DrawerContent>
      </Drawer>
    );
  }
  return (
    <aside id={SIDEBAR_ID} className="ga-sidebar" hidden={!open}>
      <NavLinks />
    </aside>
  );
}
