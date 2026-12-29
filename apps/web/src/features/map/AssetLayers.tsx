import { useEffect, useRef } from 'react';
import type {
  ExpressionSpecification,
  GeoJSONSource,
  Map as MapLibre,
  MapMouseEvent,
} from 'maplibre-gl';
import { assetNumber, type MapPoint, type MapResultDto } from '@geo-assets/shared';
import type { MapHandle } from './BaseMap';
import { addMarkerImages, CLUSTER_IMAGE, markerImage } from './marker-images';

const SOURCE = 'assets';
const SELECTED = 'selected-asset';

const collection = (points: readonly MapPoint[], { statusOrder }: MapResultDto) => ({
  type: 'FeatureCollection' as const,
  features: points.map(([counter, lng, lat, status]) => ({
    type: 'Feature' as const,
    geometry: { type: 'Point' as const, coordinates: [lng, lat] },
    properties: { number: assetNumber(counter), image: markerImage(statusOrder[status]) },
  })),
});

const sourceOf = (map: MapLibre, id: string) => map.getSource(id) as GeoJSONSource | undefined;

function addLayers(map: MapLibre): void {
  const empty = { type: 'FeatureCollection' as const, features: [] };
  map.addSource(SOURCE, {
    type: 'geojson',
    data: empty,
    cluster: true,
    clusterRadius: 48,
    clusterMaxZoom: 17,
  });
  map.addSource(SELECTED, { type: 'geojson', data: empty });
  map.addLayer({
    id: 'clusters',
    type: 'symbol',
    source: SOURCE,
    filter: ['has', 'point_count'],
    layout: {
      'icon-image': CLUSTER_IMAGE as ExpressionSpecification,
      'icon-allow-overlap': true,
    },
  });
  map.addLayer({
    id: 'assets',
    type: 'symbol',
    source: SOURCE,
    filter: ['!', ['has', 'point_count']],
    layout: { 'icon-image': ['get', 'image'], 'icon-allow-overlap': true },
  });
  map.addLayer({
    id: 'selected-ring',
    type: 'circle',
    source: SELECTED,
    paint: {
      'circle-radius': 24,
      'circle-color': 'rgba(255, 255, 255, 0.6)',
      'circle-stroke-color': '#17365d',
      'circle-stroke-width': 3,
    },
  });
  map.addLayer({
    id: SELECTED,
    type: 'symbol',
    source: SELECTED,
    layout: {
      'icon-image': ['get', 'image'],
      'icon-size': 1.25,
      'icon-allow-overlap': true,
    },
  });
}

interface AssetLayersProps extends MapHandle {
  data: MapResultDto;
  /** Asset number, e.g. `GA-00000007`. */
  selected: string | null;
  onSelect: (number: string | null) => void;
}

/** All assets in WebGL layers: clusters with their count, then one symbol per asset. */
export function AssetLayers({ map, version, data, selected, onSelect }: AssetLayersProps) {
  const select = useRef(onSelect);
  useEffect(() => {
    select.current = onSelect;
  }, [onSelect]);

  useEffect(() => {
    const removeImages = addMarkerImages(map);
    if (!map.getSource(SOURCE)) addLayers(map);

    const click = async (event: MapMouseEvent) => {
      const [feature] = map.queryRenderedFeatures(event.point, {
        layers: ['clusters', 'assets', SELECTED],
      });
      if (!feature) return select.current(null);
      const clusterId = feature.properties.cluster_id as number | undefined;
      if (clusterId === undefined) return select.current(feature.properties.number as string);
      const source = sourceOf(map, SOURCE);
      const zoom = await source?.getClusterExpansionZoom(clusterId);
      const [lng, lat] = (feature.geometry as unknown as { coordinates: [number, number] })
        .coordinates;
      if (zoom !== undefined) map.easeTo({ center: [lng, lat], zoom: Math.min(zoom, 19) });
      return undefined;
    };
    const onClick = (event: MapMouseEvent) => void click(event);
    const pointer = () => (map.getCanvas().style.cursor = 'pointer');
    const noPointer = () => (map.getCanvas().style.cursor = '');
    map.on('click', onClick);
    for (const layer of ['clusters', 'assets']) {
      map.on('mouseenter', layer, pointer);
      map.on('mouseleave', layer, noPointer);
    }
    return () => {
      removeImages();
      map.off('click', onClick);
      for (const layer of ['clusters', 'assets']) {
        map.off('mouseenter', layer, pointer);
        map.off('mouseleave', layer, noPointer);
      }
    };
  }, [map, version]);

  useEffect(() => {
    void sourceOf(map, SOURCE)?.setData(collection(data.points, data));
  }, [map, version, data]);

  useEffect(() => {
    const points = data.points.filter(([counter]) => assetNumber(counter) === selected);
    void sourceOf(map, SELECTED)?.setData(collection(points, data));
  }, [map, version, data, selected]);

  return null;
}
