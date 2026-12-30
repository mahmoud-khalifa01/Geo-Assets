import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button, Skeleton } from '@dev-dga/react';
import { assetByNumberQuery, imageUrl } from '../../api/resources';
import { useCurrentUser } from '../../app/session';
import { categoryName } from '../../components/category-name';
import { Code } from '../../components/Code';
import { LoadError } from '../../components/QueryState';
import { StatusChip } from '../../components/StatusChip';
import { useText } from '../../i18n/useText';

/** The selected asset: a card over the map, at the bottom of a phone's screen. */
export function MarkerCard({ number, onClose }: { number: string; onClose: () => void }) {
  const { t, locale } = useText();
  const { role } = useCurrentUser();
  const { data: asset, error, isError, refetch } = useQuery(assetByNumberQuery(number));

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <section className="ga-marker-card" aria-label={t('map.selected')} aria-live="polite">
      <Button
        variant="ghost"
        size="icon"
        className="ga-marker-card__close"
        aria-label={t('common.close')}
        onClick={onClose}
      >
        <X aria-hidden="true" />
      </Button>
      {isError ? (
        <LoadError error={error} onRetry={() => void refetch()} />
      ) : asset === null ? (
        <p className="ga-marker-card__body">{t('asset.gone')}</p>
      ) : !asset ? (
        <Skeleton height={96} width="100%" />
      ) : (
        <>
          <div className="ga-marker-card__body">
            {asset.hasImage && (
              <img
                src={imageUrl(asset, 'thumb')}
                alt={t('asset.image_alt')}
                width={72}
                height={72}
              />
            )}
            <div>
              <p className="ga-muted">
                <Code>{asset.number}</Code>
              </p>
              <h2 dir="auto" className="ga-name">
                {asset.name}
              </h2>
              <p>{categoryName(asset.category, locale)}</p>
              <StatusChip status={asset.status} />
            </div>
          </div>
          <div className="ga-actions">
            <Button asChild>
              <Link to={`/assets/${asset.id}`}>{t('asset.view')}</Link>
            </Button>
            {role === 'admin' && (
              <Button asChild variant="outline">
                <Link to={`/assets/${asset.id}/edit`}>{t('common.edit')}</Link>
              </Button>
            )}
          </div>
        </>
      )}
    </section>
  );
}
