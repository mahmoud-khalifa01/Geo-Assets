import type { ReactNode } from 'react';
import { LockKeyhole, SearchX, TriangleAlert, WifiOff, type LucideIcon } from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  Button,
  EmptyState,
  EmptyStateActions,
  EmptyStateDescription,
  EmptyStateMedia,
  EmptyStateTitle,
  Spinner,
} from '@dev-dga/react';
import type { MessageKey } from '@geo-assets/shared';
import { HOME_PATH } from '../app/return-to';
import { useText } from '../i18n/useText';

/** SCR-014 and the waiting states shared by every screen. */

interface SystemMessageProps {
  icon: LucideIcon;
  title: MessageKey;
  description: MessageKey;
  /** Announces the message at once, for a failure rather than a page the user opened. */
  isError?: boolean;
  children: ReactNode;
}

function SystemMessage({ icon: Icon, title, description, isError, children }: SystemMessageProps) {
  const { t } = useText();
  return (
    <EmptyState
      className="ga-system"
      variant={isError ? 'error' : 'default'}
      role={isError ? 'alert' : undefined}
    >
      <EmptyStateMedia>
        <Icon aria-hidden="true" />
      </EmptyStateMedia>
      <EmptyStateTitle asChild>
        <h1>{t(title)}</h1>
      </EmptyStateTitle>
      <EmptyStateDescription>{t(description)}</EmptyStateDescription>
      <EmptyStateActions>{children}</EmptyStateActions>
    </EmptyState>
  );
}

function MapLink() {
  const { t } = useText();
  return (
    <Button asChild size="lg">
      <Link to={HOME_PATH}>{t('page.back_to_map')}</Link>
    </Button>
  );
}

export function ForbiddenPage() {
  return (
    <SystemMessage icon={LockKeyhole} title="page.forbidden" description="page.forbidden_hint">
      <MapLink />
    </SystemMessage>
  );
}

export function NotFoundPage() {
  const { t } = useText();
  return (
    <SystemMessage icon={SearchX} title="page.not_found" description="page.not_found_hint">
      <MapLink />
      <Button asChild size="lg" variant="outline">
        <Link to="/assets">{t('page.back_to_assets')}</Link>
      </Button>
    </SystemMessage>
  );
}

export function LoadFailed({ onRetry }: { onRetry: () => void }) {
  const { t } = useText();
  return (
    <SystemMessage icon={WifiOff} title="error.load_failed" description="error.network" isError>
      <Button size="lg" onClick={onRetry}>
        {t('common.retry')}
      </Button>
    </SystemMessage>
  );
}

/** Any display error: the router would otherwise show its own page for developers. */
export function CrashPage() {
  const { t } = useText();
  return (
    <SystemMessage
      icon={TriangleAlert}
      title="error.crashed"
      description="error.crashed_hint"
      isError
    >
      <Button size="lg" onClick={() => window.location.reload()}>
        {t('common.reload')}
      </Button>
      <Button asChild size="lg" variant="outline">
        {/* A full load, so that nothing of the broken state stays. */}
        <a href={HOME_PATH}>{t('page.back_to_map')}</a>
      </Button>
    </SystemMessage>
  );
}

export function PageLoading() {
  const { t } = useText();
  return (
    <div className="ga-system" role="status">
      <Spinner size="lg" aria-label={t('common.loading')} />
    </div>
  );
}
