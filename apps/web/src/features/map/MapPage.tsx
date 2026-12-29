import { useCallback, useEffect, useRef } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { List, Maximize, Plus } from 'lucide-react';
import { LngLatBounds, type Map as MapLibre } from 'maplibre-gl';
import { Link, useSearchParams } from 'react-router-dom';
import { Button, FloatingButton } from '@dev-dga/react';
import { assetNumber, Limits, type MapResultDto } from '@geo-assets/shared';
import { assetListQuery, mapAssetsQuery } from '../../api/resources';
import { useCurrentUser } from '../../app/session';
import { LoadError } from '../../components/QueryState';
import { useMediaQuery, WIDE } from '../../hooks/useMediaQuery';
import { formatCount } from '../../i18n/format';
import { useText } from '../../i18n/useText';
import { AssetCard } from '../assets/AssetCard';
import { FilterBar } from '../assets/FilterBar';
import { NoMatch } from '../assets/NoMatch';
import { sharedSearch, useAssetFilters } from '../assets/filters';
import BaseMap, { type MapHandle, type MapView } from './BaseMap';
import { AssetLayers } from './AssetLayers';
import { Legend } from './Legend';
import { LocateButton } from './LocateButton';
import { MarkerCard } from './MarkerCard';

const SELECTED_PARAM = 'asset';
const ASSET_ZOOM = 17;

function readSelected(params: URLSearchParams): string | null {
  const number = params.get(SELECTED_PARAM);
  return number && Limits.assetNumberPattern.test(number) ? number : null;
}

/** Kept while the application is open, so that coming back shows the same part of the map. */
let lastView: MapView | undefined;

function zoomToResults(map: MapLibre, { points }: MapResultDto) {
  const bounds = new LngLatBounds();
  for (const [, lng, lat] of points) bounds.extend([lng, lat]);
  if (!bounds.isEmpty()) map.fitBounds(bounds, { padding: 64, maxZoom: ASSET_ZOOM });
}

/** Moves the map to an asset opened by address or chosen in the result list, once each. */
function FocusSelected({
  map,
  data,
  target,
}: Pick<MapHandle, 'map'> & { data: MapResultDto; target: React.RefObject<string | null> }) {
  const [params] = useSearchParams();
  const selected = readSelected(params);
  useEffect(() => {
    if (!selected || target.current !== selected) return;
    const point = data.points.find(([counter]) => assetNumber(counter) === selected);
    if (!point) return;
    target.current = null;
    map.easeTo({ center: [point[1], point[2]], zoom: Math.max(map.getZoom(), ASSET_ZOOM) });
  }, [map, data, selected, target]);
  return null;
}

/** SCR-004: every active asset that matches the filter, on the map. */
export default function MapPage() {
  const { t } = useText();
  const { role } = useCurrentUser();
  const isWide = useMediaQuery(WIDE);
  const [params, setParams] = useSearchParams();
  const selected = readSelected(params);
  const { filters, apiSearch, isFiltered, setFilters, clear } = useAssetFilters();
  const focusTarget = useRef(selected);

  const assets = useQuery({ ...mapAssetsQuery(apiSearch), placeholderData: keepPreviousData });
  const results = useQuery({
    ...assetListQuery(apiSearch),
    placeholderData: keepPreviousData,
    enabled: isWide,
  });
  const { data } = assets;

  const select = useCallback(
    (number: string | null) =>
      setParams(
        (current) => {
          const next = new URLSearchParams(current);
          if (number) next.set(SELECTED_PARAM, number);
          else next.delete(SELECTED_PARAM);
          return next;
        },
        { replace: true }
      ),
    [setParams]
  );
  const close = useCallback(() => select(null), [select]);

  const listLink = {
    pathname: '/assets',
    search: sharedSearch({ pathname: '/map', search: `?${params}` }, '/assets'),
  };

  return (
    <div className="ga-map-page">
      <h1 className="ga-visually-hidden">{t('nav.map')}</h1>
      <div className="ga-map-page__panel">
        <FilterBar filters={filters} setFilters={setFilters} clear={clear} />
        <div className="ga-map-page__summary">
          <p role="status">
            {data ? t('asset.count', { total: formatCount(data.count) }) : t('common.loading')}
          </p>
          <Button asChild variant="ghost" startIcon={<List aria-hidden="true" />}>
            <Link to={listLink}>{t('map.as_list')}</Link>
          </Button>
        </div>
        {isWide && role === 'admin' && (
          <Button asChild size="lg" startIcon={<Plus aria-hidden="true" />}>
            <Link to="/assets/new">{t('asset.add')}</Link>
          </Button>
        )}
        {isWide && results.data && (
          <ul className="ga-map-page__results" aria-label={t('map.results')}>
            {results.data.items.map((asset) => (
              <li key={asset.id}>
                <button
                  type="button"
                  aria-pressed={asset.number === selected}
                  onClick={() => {
                    focusTarget.current = asset.number;
                    select(asset.number);
                  }}
                >
                  <AssetCard asset={asset} />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className="ga-map-page__map">
        <BaseMap
          label={t('nav.map')}
          view={lastView}
          onMove={(view) => (lastView = view)}
          controls={(map) => (
            <>
              <LocateButton
                onFound={({ lat, lng }) => map.easeTo({ center: [lng, lat], zoom: 15 })}
              />
              {data && data.count > 0 && (
                <Button
                  variant="outline"
                  size="icon"
                  aria-label={t('map.zoom_results')}
                  title={t('map.zoom_results')}
                  onClick={() => zoomToResults(map, data)}
                >
                  <Maximize aria-hidden="true" />
                </Button>
              )}
            </>
          )}
        >
          {(handle) =>
            data && (
              <>
                <AssetLayers {...handle} data={data} selected={selected} onSelect={select} />
                <FocusSelected map={handle.map} data={data} target={focusTarget} />
              </>
            )
          }
        </BaseMap>
        {assets.isError && (
          <div className="ga-map__alert">
            <LoadError error={assets.error} onRetry={() => void assets.refetch()} />
          </div>
        )}
        {data?.count === 0 && (
          <div className="ga-map-page__empty">
            <NoMatch isFiltered={isFiltered} onClear={clear} />
          </div>
        )}
        <Legend />
        {selected && <MarkerCard key={selected} number={selected} onClose={close} />}
      </div>
      {!isWide && role === 'admin' && !selected && (
        <FloatingButton asChild className="ga-fab" icon={<Plus aria-hidden="true" />}>
          <Link to="/assets/new" aria-label={t('asset.add')} />
        </FloatingButton>
      )}
    </div>
  );
}
