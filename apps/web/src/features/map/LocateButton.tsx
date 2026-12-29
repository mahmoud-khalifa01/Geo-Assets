import { useState } from 'react';
import { LocateFixed } from 'lucide-react';
import { Button, toast } from '@dev-dga/react';
import type { MessageKey } from '@geo-assets/shared';
import { useText } from '../../i18n/useText';

type Point = { lat: number; lng: number };

/** One position, on request only: nothing is tracked or saved. */
export function useLocate(onFound: (point: Point) => void) {
  const { t } = useText();
  const [pending, setPending] = useState(false);

  const fail = (key: MessageKey) => {
    setPending(false);
    toast.warning(t(key));
  };
  const locate = () => {
    if (!('geolocation' in navigator)) return fail('gps.unavailable');
    setPending(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setPending(false);
        onFound({ lat: coords.latitude, lng: coords.longitude });
      },
      (error) => fail(error.code === error.PERMISSION_DENIED ? 'gps.denied' : 'gps.unavailable'),
      { enableHighAccuracy: true, timeout: 15_000 }
    );
    return undefined;
  };
  return { locate, pending };
}

export function LocateButton({ onFound }: { onFound: (point: Point) => void }) {
  const { t } = useText();
  const { locate, pending } = useLocate(onFound);
  return (
    <Button
      variant="outline"
      size="icon"
      aria-label={t('map.locate')}
      title={t('map.locate')}
      loading={pending}
      onClick={locate}
    >
      <LocateFixed aria-hidden="true" />
    </Button>
  );
}
