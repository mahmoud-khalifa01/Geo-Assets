import { useSyncExternalStore } from 'react';
import { InlineAlert } from '@dev-dga/react';
import { useText } from '../i18n/useText';

function subscribe(onChange: () => void) {
  window.addEventListener('online', onChange);
  window.addEventListener('offline', onChange);
  return () => {
    window.removeEventListener('online', onChange);
    window.removeEventListener('offline', onChange);
  };
}

export function OfflineBanner() {
  const { t } = useText();
  const online = useSyncExternalStore(subscribe, () => navigator.onLine);
  return (
    <div role="status">
      {!online && <InlineAlert type="warning" title={t('offline.message')} />}
    </div>
  );
}
