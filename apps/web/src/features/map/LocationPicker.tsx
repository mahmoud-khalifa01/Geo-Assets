import { useEffect, useRef } from 'react';
import { Marker, type GeoJSONSource } from 'maplibre-gl';
import type { NearbyAssetDto } from '@geo-assets/shared';
import { useText } from '../../i18n/useText';
import BaseMap, { type MapHandle } from './BaseMap';
import { addMarkerImages, markerImage } from './marker-images';

export type Point = { lat: number; lng: number };

const PIN_ZOOM = 18;
const NEARBY = 'nearby';
const FINE_STEPS: Partial<Record<string, [number, number]>> = {
  ArrowLeft: [-8, 0],
  ArrowRight: [8, 0],
  ArrowUp: [0, -8],
  ArrowDown: [0, 8],
};

const round = ({ lat, lng }: Point): Point => ({
  lat: Math.round(lat * 1e6) / 1e6,
  lng: Math.round(lng * 1e6) / 1e6,
});

interface PinProps extends Pick<MapHandle, 'map'> {
  value: Point | null;
  onChange: (point: Point) => void;
  label: string;
}

function DraggablePin({ map, value, onChange, label }: PinProps) {
  const change = useRef(onChange);
  useEffect(() => {
    change.current = onChange;
  }, [onChange]);

  useEffect(() => {
    const place = ({ lngLat }: { lngLat: Point }) => change.current(round(lngLat));
    map.on('click', place);
    return () => void map.off('click', place);
  }, [map]);

  // The same without a mouse: MapLibre moves the map with the arrows, in steps of 100 px.
  useEffect(() => {
    const canvas = map.getCanvas();
    const onKeyDown = (event: KeyboardEvent) => {
      const step = event.shiftKey ? FINE_STEPS[event.key] : undefined;
      if (step) map.panBy(step, { duration: 0 });
      else if (event.key === 'Enter' || event.key === ' ') change.current(round(map.getCenter()));
      else return;
      event.preventDefault();
      event.stopPropagation();
    };
    canvas.addEventListener('keydown', onKeyDown);
    return () => canvas.removeEventListener('keydown', onKeyDown);
  }, [map]);

  const lat = value?.lat;
  const lng = value?.lng;
  useEffect(() => {
    if (lat === undefined || lng === undefined) return undefined;
    const marker = new Marker({ color: '#17365d', draggable: true, scale: 1.3 })
      .setLngLat([lng, lat])
      .addTo(map);
    marker.getElement().setAttribute('role', 'img');
    marker.getElement().setAttribute('aria-label', label);
    marker.on('dragend', () => change.current(round(marker.getLngLat())));
    // A pin placed by GPS or restored with the form may be off screen; a clicked one is not.
    if (!map.getBounds().contains([lng, lat])) {
      map.easeTo({ center: [lng, lat], zoom: Math.max(map.getZoom(), PIN_ZOOM) });
    }
    return () => void marker.remove();
  }, [map, lat, lng, label]);
  return null;
}

/** Existing assets of the same category close to the pin (SCR-008). */
function NearbyMarkers({ map, version, items }: MapHandle & { items: readonly NearbyAssetDto[] }) {
  useEffect(() => {
    const removeImages = addMarkerImages(map);
    if (!map.getSource(NEARBY)) {
      map.addSource(NEARBY, { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
      map.addLayer({
        id: 'nearby-ring',
        type: 'circle',
        source: NEARBY,
        paint: {
          'circle-radius': 22,
          'circle-color': 'rgba(213, 168, 75, 0.35)',
          'circle-stroke-color': '#b54708',
          'circle-stroke-width': 2,
        },
      });
      map.addLayer({
        id: NEARBY,
        type: 'symbol',
        source: NEARBY,
        layout: { 'icon-image': ['get', 'image'], 'icon-allow-overlap': true },
      });
    }
    return removeImages;
  }, [map, version]);

  useEffect(() => {
    (map.getSource(NEARBY) as GeoJSONSource | undefined)?.setData({
      type: 'FeatureCollection',
      features: items.map(({ location, status }) => ({
        type: 'Feature',
        geometry: { type: 'Point', coordinates: [location.lng, location.lat] },
        properties: { image: markerImage(status) },
      })),
    });
  }, [map, version, items]);
  return null;
}

interface LocationPickerProps {
  value: Point | null;
  onChange: (point: Point) => void;
  nearby: readonly NearbyAssetDto[];
}

/** Tap or click to place the pin, drag it to adjust, or use the keyboard. Rules and messages belong to the form. */
export default function LocationPicker({ value, onChange, nearby }: LocationPickerProps) {
  const { t } = useText();
  return (
    <BaseMap
      label={t('location.map_label')}
      view={value ? { center: value, zoom: PIN_ZOOM } : undefined}
    >
      {(handle) => (
        <>
          <NearbyMarkers {...handle} items={nearby} />
          <DraggablePin
            map={handle.map}
            value={value}
            onChange={onChange}
            label={t('location.pin')}
          />
        </>
      )}
    </BaseMap>
  );
}
