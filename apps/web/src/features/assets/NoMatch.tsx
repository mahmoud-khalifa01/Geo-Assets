import { MapPinOff } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button, EmptyState } from '@dev-dga/react';
import { useCurrentUser } from '../../app/session';
import { useText } from '../../i18n/useText';
import { focusSearch } from './FilterBar';

/** Nothing found: clear the filter. Nothing registered yet: an Admin can add the first asset. */
export function NoMatch({ isFiltered, onClear }: { isFiltered: boolean; onClear: () => void }) {
  const { t } = useText();
  const isAdmin = useCurrentUser().role === 'admin';
  return (
    <EmptyState
      size="sm"
      icon={<MapPinOff aria-hidden="true" />}
      title={t(isFiltered ? 'search.empty' : 'asset.none')}
      action={
        isFiltered ? (
          <Button
            onClick={() => {
              focusSearch();
              onClear();
            }}
          >
            {t('filter.clear')}
          </Button>
        ) : isAdmin ? (
          <Button asChild>
            <Link to="/assets/new">{t('asset.add')}</Link>
          </Button>
        ) : undefined
      }
    />
  );
}
