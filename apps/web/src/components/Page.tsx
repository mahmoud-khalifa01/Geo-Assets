import type { ReactNode } from 'react';
import { Plus } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button, FloatingButton } from '@dev-dga/react';
import type { MessageKey } from '@geo-assets/shared';
import { useCurrentUser } from '../app/session';
import { useText } from '../i18n/useText';

const NEW_ASSET_PATH = '/assets/new';

interface PageProps {
  title: MessageKey;
  /** Offers "Add asset" to an Admin: a button on desktop, a floating "+" on phones. */
  canAddAsset?: boolean;
  /** Buttons beside the title. */
  actions?: ReactNode;
  children: ReactNode;
}

export function Page({ title, canAddAsset = false, actions, children }: PageProps) {
  const { t } = useText();
  const { role } = useCurrentUser();
  const showAdd = canAddAsset && role === 'admin';
  return (
    <div className="ga-page">
      <div className="ga-page__head">
        <h1>{t(title)}</h1>
        {actions}
        {showAdd && (
          <Button
            asChild
            size="lg"
            className="ga-desktop-only"
            startIcon={<Plus aria-hidden="true" />}
          >
            <Link to={NEW_ASSET_PATH}>{t('asset.add')}</Link>
          </Button>
        )}
      </div>
      {children}
      {showAdd && (
        <FloatingButton asChild className="ga-fab ga-phone-only" icon={<Plus aria-hidden="true" />}>
          <Link to={NEW_ASSET_PATH} aria-label={t('asset.add')} />
        </FloatingButton>
      )}
    </div>
  );
}
