import { lazy, Suspense, type ComponentType } from 'react';
import { PageLoading } from '../../components/SystemPages';

/** MapLibre is most of the download, so screens without a map do not load it. */
function withLoading<P extends object>(load: () => Promise<{ default: ComponentType<P> }>) {
  const Component = lazy(load) as unknown as ComponentType<P>;
  return (props: P) => (
    <Suspense fallback={<PageLoading />}>
      <Component {...props} />
    </Suspense>
  );
}

export const MapPage = withLoading(() => import('./MapPage'));
export const PointMap = withLoading(() => import('./PointMap'));
export const LocationPicker = withLoading(() => import('./LocationPicker'));
