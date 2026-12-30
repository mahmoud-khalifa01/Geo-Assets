import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Minus, Plus } from 'lucide-react';
import { AttributionControl, Map as MapLibre, type StyleSpecification } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { Button, InlineAlert, InlineAlertAction, Spinner } from '@dev-dga/react';
import { configQuery } from '../../api/resources';
import { useText } from '../../i18n/useText';
import { useTheme } from '../../theme/ThemeProvider';

export interface MapView {
  center: { lat: number; lng: number };
  zoom: number;
}

/** What a layer component needs: `version` changes whenever the style was replaced. */
export interface MapHandle {
  map: MapLibre;
  version: number;
}

interface BaseMapProps {
  label: string;
  /** Starting position; the whole Kingdom when absent. */
  view?: MapView | undefined;
  interactive?: boolean;
  onMove?: (view: MapView) => void;
  children?: (handle: MapHandle) => ReactNode;
  /** Buttons added under the zoom controls. */
  controls?: (map: MapLibre) => ReactNode;
}

/** Without a base map the assets are still drawn, on a plain background. */
const EMPTY_STYLE: StyleSpecification = { version: 8, sources: {}, layers: [] };
/** One missing tile is normal; this many in a row means that the server is not answering. */
const FAILED_TILES = 3;

async function loadStyle(url: string, signal: AbortSignal): Promise<StyleSpecification> {
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error(`Map style: ${response.status}`);
  return (await response.json()) as StyleSpecification;
}

/** MapLibre with the configured provider, attribution, zoom controls and a failure message. */
export default function BaseMap({
  label,
  view,
  interactive = true,
  onMove,
  children,
  controls,
}: BaseMapProps) {
  const { t } = useText();
  const { theme } = useTheme();
  const { data: config, refetch: refetchConfig, isError: noConfig } = useQuery(configQuery);
  const styleUrl = config?.map.styleUrl;
  const style = useQuery({
    queryKey: ['map-style', styleUrl],
    queryFn: ({ signal }) => loadStyle(styleUrl as string, signal),
    enabled: styleUrl !== undefined,
    staleTime: Infinity,
    retry: 1,
  });

  const container = useRef<HTMLDivElement>(null);
  const [handle, setHandle] = useState<MapHandle | null>(null);
  const [tilesFailed, setTilesFailed] = useState(false);
  const moved = useRef(onMove);
  useEffect(() => {
    moved.current = onMove;
  }, [onMove]);

  const settled = config !== undefined && !style.isPending;
  const [initial] = useState(() => view);
  useEffect(() => {
    if (!settled || !container.current) return undefined;
    const { minLat, maxLat, minLng, maxLng } = config.kingdomBounds;
    const map = new MapLibre({
      container: container.current,
      style: style.data ?? EMPTY_STYLE,
      ...(initial ?? {
        bounds: [minLng, minLat, maxLng, maxLat],
        fitBoundsOptions: { padding: 16 },
      }),
      minZoom: 3,
      maxZoom: 19,
      interactive,
      dragRotate: false,
      pitchWithRotate: false,
      touchPitch: false,
      attributionControl: false,
    });
    map.touchZoomRotate.disableRotation();
    map.addControl(
      new AttributionControl({ compact: false, customAttribution: config.map.attribution })
    );

    let failures = 0;
    map.on('error', (event) => {
      // Only tiles carry a source; anything else is a programming error worth seeing.
      if (!('sourceId' in event)) return console.error(event.error);
      failures += 1;
      if (failures >= FAILED_TILES) setTilesFailed(true);
    });
    map.on('sourcedata', (event) => {
      if (event.tile?.state !== 'loaded' || event.source.type !== 'raster') return;
      failures = 0;
      setTilesFailed(false);
    });
    map.on('style.load', () =>
      setHandle((current) => ({ map, version: (current?.version ?? 0) + 1 }))
    );
    map.on('moveend', () => moved.current?.({ center: map.getCenter(), zoom: map.getZoom() }));
    return () => {
      setHandle(null);
      map.remove();
    };
    // The map is created once; a new style is applied by `retry`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settled, interactive]);

  useEffect(() => {
    if (!handle) return;
    handle.map.getCanvas().setAttribute('aria-label', label);
    // MapLibre has English texts for screen readers.
    const attribution = handle.map.getContainer().querySelector('.maplibregl-ctrl-attrib-button');
    attribution?.setAttribute('aria-label', t('map.attribution'));
    attribution?.setAttribute('title', t('map.attribution'));
  }, [handle, label, t]);

  // Street tiles are bright; dim them so that the dark theme stays comfortable.
  useEffect(() => {
    if (!handle) return;
    for (const layer of handle.map.getStyle().layers) {
      if (layer.type !== 'raster') continue;
      handle.map.setPaintProperty(layer.id, 'raster-brightness-max', theme === 'dark' ? 0.7 : 1);
    }
  }, [handle, theme]);

  const retry = async () => {
    setTilesFailed(false);
    if (noConfig) return void refetchConfig();
    const { data } = style.data ? style : await style.refetch();
    // `diff: false` also drops the tiles that failed, so they are requested again.
    if (data) handle?.map.setStyle(data, { diff: false });
  };
  const failed = noConfig || style.isError || tilesFailed;
  const map = handle?.map;

  return (
    <div className="ga-map">
      <div ref={container} dir="ltr" className="ga-map__canvas" />
      {!settled && !noConfig && (
        <div className="ga-map__loading">
          <Spinner size="lg" aria-label={t('common.loading')} />
        </div>
      )}
      {failed && (
        <div className="ga-map__alert">
          <InlineAlert
            type="warning"
            live="polite"
            title={t('map.unavailable')}
            actions={
              <InlineAlertAction type="button" onClick={() => void retry()}>
                {t('common.retry')}
              </InlineAlertAction>
            }
          />
        </div>
      )}
      {map && interactive && (
        <div className="ga-map__controls">
          <Button
            variant="outline"
            size="icon"
            aria-label={t('map.zoom_in')}
            onClick={() => map.zoomIn()}
          >
            <Plus aria-hidden="true" />
          </Button>
          <Button
            variant="outline"
            size="icon"
            aria-label={t('map.zoom_out')}
            onClick={() => map.zoomOut()}
          >
            <Minus aria-hidden="true" />
          </Button>
          {controls?.(map)}
        </div>
      )}
      {handle && children?.(handle)}
    </div>
  );
}
