import type { ReactNode } from 'react';
import { CircleAlert } from 'lucide-react';
import type { UseQueryResult } from '@tanstack/react-query';
import { InlineAlert, InlineAlertAction, Skeleton } from '@dev-dga/react';
import { useText } from '../i18n/useText';
import { errorText } from './error-text';

export function LoadError({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  const { t } = useText();
  return (
    <InlineAlert
      type="destructive"
      live="assertive"
      icon={<CircleAlert aria-hidden="true" />}
      title={errorText(t, error)}
      actions={<InlineAlertAction onClick={onRetry}>{t('common.retry')}</InlineAlertAction>}
    />
  );
}

export function LoadingRows({ rows = 6 }: { rows?: number }) {
  const { t } = useText();
  return (
    <div role="status" aria-label={t('common.loading')} className="ga-skeleton">
      {Array.from({ length: rows }, (_, i) => (
        <Skeleton key={i} height={48} width="100%" />
      ))}
    </div>
  );
}

/** Placeholder, error with retry, or the content; what is on screen stays during a refresh. */
export function QueryState<T>({
  query,
  loading = <LoadingRows />,
  children,
}: {
  query: UseQueryResult<T>;
  loading?: ReactNode;
  children: (data: T) => ReactNode;
}) {
  const { data, error, isError, refetch } = query;
  if (data === undefined && !isError) return loading;
  return (
    <>
      {isError && <LoadError error={error} onRetry={() => void refetch()} />}
      {data !== undefined && children(data)}
    </>
  );
}
