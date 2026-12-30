import { useEffect, useRef } from 'react';
import { LogOut, Menu, UserRound } from 'lucide-react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@dev-dga/react';
import { HOME_PATH } from '../app/return-to';
import { useCurrentUser } from '../app/session';
import { useText } from '../i18n/useText';
import { Brand } from './Brand';
import { LanguageSwitch } from './LanguageSwitch';
import { OfflineBanner } from './OfflineBanner';
import { Sidebar, SIDEBAR_ID } from './Sidebar';
import { ThemeSwitch } from './ThemeSwitch';
import { useSidebarOpen } from './useSidebarOpen';
import { useSignOut } from './useSignOut';

const MAIN_ID = 'main';

function UserMenu() {
  const { t } = useText();
  const { name, role } = useCurrentUser();
  const { signOut, pending } = useSignOut();
  return (
    // Not modal: that would hide the page from assistive technology while its controls stay focusable.
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          className="ga-touch ga-user"
          startIcon={<UserRound aria-hidden="true" />}
          aria-label={`${t('nav.account')}: ${name}`}
        >
          <bdi className="ga-user__name">{name}</bdi>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuLabel>
          <span className="ga-user__card">
            <strong>
              <bdi>{name}</bdi>
            </strong>
            <span>{t(`role.${role}`)}</span>
          </span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          disabled={pending}
          startIcon={<LogOut aria-hidden="true" className="ddga-icon-flip" />}
          onSelect={signOut}
        >
          {t('nav.logout')}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function AppShell() {
  const { t } = useText();
  const { pathname } = useLocation();
  const { open, setOpen, isPhone } = useSidebarOpen();
  const main = useRef<HTMLElement>(null);
  const previousPath = useRef(pathname);
  const toggleLabel = t(open ? 'nav.hide' : 'nav.show');

  // Move keyboard and screen-reader users to the new screen; not on the first load.
  useEffect(() => {
    if (previousPath.current === pathname) return;
    previousPath.current = pathname;
    main.current?.focus();
  }, [pathname]);

  return (
    <div className="ga-shell">
      <a className="ga-skip" href={`#${MAIN_ID}`}>
        {t('nav.skip')}
      </a>
      <header className="ga-header">
        <Button
          variant="ghost"
          size="icon"
          className="ga-touch"
          aria-label={toggleLabel}
          title={toggleLabel}
          aria-expanded={open}
          aria-controls={SIDEBAR_ID}
          onClick={() => setOpen(!open)}
        >
          <Menu aria-hidden="true" />
        </Button>
        <Link to={HOME_PATH} className="ga-header__brand">
          <Brand />
        </Link>
        <div className="ga-header__actions">
          <ThemeSwitch />
          <LanguageSwitch />
          <UserMenu />
        </div>
      </header>
      <OfflineBanner />
      <div className="ga-shell__body">
        <Sidebar open={open} onOpenChange={setOpen} isPhone={isPhone} />
        <main id={MAIN_ID} ref={main} tabIndex={-1} className="ga-main">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
