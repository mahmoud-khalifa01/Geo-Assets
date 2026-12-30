import { useSyncExternalStore } from 'react';
import { CircleAlert, CircleCheck, Info, TriangleAlert, X } from 'lucide-react';
import { Toast } from 'radix-ui';
import {
  notificationToastVariants,
  notificationToastViewportVariants,
  toastStore,
} from '@dev-dga/react';
import { useText } from '../i18n/useText';

const ICONS = {
  default: Info,
  info: Info,
  success: CircleCheck,
  warning: CircleAlert,
  destructive: TriangleAlert,
};

/**
 * Shows what `toast()` reports. The library's own component has fixed English words for screen
 * readers, so this one uses its store and styles with translated labels.
 */
export function Toasts() {
  const { t } = useText();
  const toasts = useSyncExternalStore(toastStore.subscribe, toastStore.getSnapshot);
  return (
    <Toast.Provider duration={4000} swipeDirection="up" label={t('toast.label')}>
      {toasts.map(({ id, variant, open, title }) => {
        const Icon = ICONS[variant];
        return (
          <Toast.Root
            key={id}
            open={open}
            type={variant === 'destructive' ? 'foreground' : 'background'}
            className={notificationToastVariants({ variant })}
            onOpenChange={(next) => !next && toastStore.dismiss(id)}
          >
            <span className="ddga-notification-toast__stripe" aria-hidden="true" />
            <div className="ddga-notification-toast__header">
              <span className="ddga-notification-toast__icon">
                <Icon aria-hidden="true" />
              </span>
              <div className="ddga-notification-toast__text">
                <Toast.Title className="ddga-notification-toast__title">{title}</Toast.Title>
              </div>
              <Toast.Close
                className="ddga-notification-toast__close"
                aria-label={t('common.close')}
              >
                <X aria-hidden="true" />
              </Toast.Close>
            </div>
          </Toast.Root>
        );
      })}
      <Toast.Viewport
        label={t('toast.region', { hotkey: 'F8' })}
        className={notificationToastViewportVariants({ position: 'top-center' })}
      />
    </Toast.Provider>
  );
}
