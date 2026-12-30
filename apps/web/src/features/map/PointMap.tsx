import { useEffect } from 'react';
import { Marker } from 'maplibre-gl';
import { useText } from '../../i18n/useText';
import BaseMap, { type MapHandle } from './BaseMap';

type Point = { lat: number; lng: number };

function Pin({ map, point }: Pick<MapHandle, 'map'> & { point: Point }) {
  const { lat, lng } = point;
  useEffect(() => {
    const marker = new Marker({ color: '#17365d' }).setLngLat([lng, lat]).addTo(map);
    // Decorative here: the coordinates are written beside the map.
    marker.getElement().setAttribute('aria-hidden', 'true');
    marker.getElement().removeAttribute('aria-label');
    return () => void marker.remove();
  }, [map, lat, lng]);
  return null;
}

/** Small fixed map with one pin; the wheel and the keyboard pass over it. */
export default function PointMap({ point }: { point: Point }) {
  const { t } = useText();
  return (
    <BaseMap
      key={`${point.lat},${point.lng}`}
      label={t('common.location')}
      view={{ center: point, zoom: 15 }}
      interactive={false}
    >
      {({ map }) => <Pin map={map} point={point} />}
    </BaseMap>
  );
}
