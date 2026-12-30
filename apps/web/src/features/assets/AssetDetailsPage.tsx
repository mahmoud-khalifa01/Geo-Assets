import { useState, type ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Archive, ArrowLeft, ImageOff, MapPin, Pencil } from 'lucide-react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { Button } from '@dev-dga/react';
import { ErrorCode, type AssetDto } from '@geo-assets/shared';
import { ApiError } from '../../api/client';
import { assetQuery, imageUrl } from '../../api/resources';
import { useCurrentUser } from '../../app/session';
import { categoryName } from '../../components/category-name';
import { Code, formatPoint } from '../../components/Code';
import { LoadError } from '../../components/QueryState';
import { StatusChip } from '../../components/StatusChip';
import { NotFoundPage, PageLoading } from '../../components/SystemPages';
import { formatDate, formatDateTime } from '../../i18n/format';
import { useText } from '../../i18n/useText';
import { PointMap } from '../map/lazy';
import { ArchiveDialog } from './ArchiveDialog';

function AssetImage({ asset }: { asset: AssetDto }) {
  const { t } = useText();
  const [failed, setFailed] = useState(false);
  if (asset.hasImage && !failed) {
    return (
      <img
        className="ga-photo"
        src={imageUrl(asset, 'full')}
        alt={t('asset.image_alt')}
        onError={() => setFailed(true)}
      />
    );
  }
  return (
    <div className="ga-photo ga-photo--empty">
      <ImageOff aria-hidden="true" />
      <span>{t(failed ? 'asset.image_failed' : 'asset.no_image')}</span>
    </div>
  );
}

function Details({ asset }: { asset: AssetDto }) {
  const { t, locale } = useText();
  const { role } = useCurrentUser();
  const [archiving, setArchiving] = useState(false);
  const navigate = useNavigate();
  const { key } = useLocation();

  const row = (label: string, value: ReactNode) => (
    <div>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
  // The first page of a visit has no previous page of ours to go back to.
  const goBack = () => (key === 'default' ? navigate('/assets') : navigate(-1));

  return (
    <div className="ga-page">
      <div className="ga-page__head">
        <div className="ga-title">
          <Button
            variant="ghost"
            size="icon"
            aria-label={t('common.back')}
            onClick={() => void goBack()}
          >
            <ArrowLeft aria-hidden="true" className="ddga-icon-flip" />
          </Button>
          <div>
            <p className="ga-muted">
              <Code>{asset.number}</Code>
            </p>
            <h1 dir="auto" className="ga-name">
              {asset.name}
            </h1>
          </div>
          <StatusChip status={asset.status} />
        </div>
        {role === 'admin' && (
          <div className="ga-actions">
            <Button asChild size="lg" startIcon={<Pencil aria-hidden="true" />}>
              <Link to={`/assets/${asset.id}/edit`}>{t('common.edit')}</Link>
            </Button>
            <Button
              variant="destructive-outline"
              size="lg"
              startIcon={<Archive aria-hidden="true" />}
              onClick={() => setArchiving(true)}
            >
              {t('archive.action')}
            </Button>
          </div>
        )}
      </div>
      <div className="ga-details">
        <section className="ga-panel" aria-label={t('asset.details')}>
          <AssetImage asset={asset} />
          <dl className="ga-facts">
            {row(t('common.category'), categoryName(asset.category, locale))}
            {row(t('common.status'), t(`status.${asset.status}`))}
            {row(t('asset.registered_at'), <Code>{formatDate(asset.registeredAt)}</Code>)}
            {row(
              t('common.notes'),
              asset.notes ? (
                <span dir="auto" className="ga-notes">
                  {asset.notes}
                </span>
              ) : (
                <span className="ga-muted">{t('asset.no_notes')}</span>
              )
            )}
            {row(t('common.createdAt'), <Code>{formatDateTime(asset.createdAt)}</Code>)}
            {row(t('common.createdBy'), <bdi>{asset.createdBy}</bdi>)}
            {row(t('common.updatedAt'), <Code>{formatDateTime(asset.updatedAt)}</Code>)}
            {row(t('common.updatedBy'), <bdi>{asset.updatedBy}</bdi>)}
          </dl>
        </section>
        <section className="ga-panel" aria-label={t('common.location')}>
          <h2>{t('common.location')}</h2>
          <div className="ga-details__map">
            <PointMap point={asset.location} />
          </div>
          <div className="ga-results__head">
            <Code>{formatPoint(asset.location)}</Code>
            <Button asChild variant="outline" startIcon={<MapPin aria-hidden="true" />}>
              <Link to={`/map?asset=${asset.number}`}>{t('asset.open_in_map')}</Link>
            </Button>
          </div>
        </section>
      </div>
      {archiving && <ArchiveDialog asset={asset} onClose={() => setArchiving(false)} />}
    </div>
  );
}

const isMissing = (error: unknown) =>
  error instanceof ApiError &&
  // An address that is not an asset id is "not found" as well.
  (error.code === ErrorCode.ASSET_NOT_FOUND || error.status === 400 || error.status === 422);

/** Loads one asset for a screen; archived and missing assets look the same (FEAT-009.AC6). */
export function AssetLoader({
  id,
  fresh = false,
  children,
}: {
  id: string;
  /** Waits for the server even when the asset was read a moment ago. */
  fresh?: boolean;
  children: (asset: AssetDto) => ReactNode;
}) {
  const query = useQuery({
    ...assetQuery(id),
    ...(fresh && { refetchOnMount: 'always' as const }),
  });
  if (isMissing(query.error)) return <NotFoundPage />;
  if (query.isError && !query.data) {
    return (
      <div className="ga-page">
        <LoadError error={query.error} onRetry={() => void query.refetch()} />
      </div>
    );
  }
  if (!query.data || (fresh && !query.isFetchedAfterMount)) return <PageLoading />;
  return children(query.data);
}

/** SCR-006 */
export function AssetDetailsPage() {
  const { id = '' } = useParams();
  return <AssetLoader id={id}>{(asset) => <Details key={asset.id} asset={asset} />}</AssetLoader>;
}
