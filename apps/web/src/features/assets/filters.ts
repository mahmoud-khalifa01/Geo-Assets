import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  ASSET_SORTS,
  AssetStatus,
  Limits,
  type AssetSort,
  type AssetStatusType,
} from '@geo-assets/shared';
import { toSearch } from '../../api/resources';

/** Search and filter criteria. They live in the URL, which the map and the list share. */
export interface AssetFilters {
  q: string;
  categoryId: string[];
  status: AssetStatusType[];
  from: string;
  to: string;
}

export const NO_FILTERS: AssetFilters = { q: '', categoryId: [], status: [], from: '', to: '' };

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const STATUSES: string[] = Object.values(AssetStatus);
const isDate = (value: string | null): value is string =>
  !!value && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value));

/** Values that the API would refuse are dropped: an edited address must not break the page. */
export function readFilters(params: URLSearchParams): AssetFilters {
  const from = params.get('from');
  const to = params.get('to');
  const filters: AssetFilters = {
    q: (params.get('q') ?? '').slice(0, Limits.searchQueryMaxLength),
    categoryId: params.getAll('categoryId').filter((id) => UUID.test(id)),
    status: params.getAll('status').filter((s): s is AssetStatusType => STATUSES.includes(s)),
    from: isDate(from) ? from : '',
    to: isDate(to) ? to : '',
  };
  return datesInOrder(filters) ? filters : { ...filters, from: '', to: '' };
}

export const datesInOrder = ({ from, to }: Pick<AssetFilters, 'from' | 'to'>): boolean =>
  !from || !to || from <= to;

const toUrl = (filters: AssetFilters): string => toSearch({ ...filters, q: filters.q.trim() });

/** Parameters of `GET /assets` and `GET /map/assets`. */
export const toApiSearch = ({ from, to, q, ...rest }: AssetFilters): string =>
  toSearch({ q: q.trim(), ...rest, registeredFrom: from, registeredTo: to });

/** How many filters are on, the search text aside. */
export const countFilters = ({ categoryId, status, from, to }: AssetFilters): number =>
  categoryId.length + status.length + (from || to ? 1 : 0);

/** The filter part of the address, for a link between the map and the list. */
export function sharedSearch(location: { pathname: string; search: string }, to: string): string {
  const pages = ['/map', '/assets'];
  if (!pages.includes(location.pathname) || !pages.includes(to)) return '';
  return toUrl(readFilters(new URLSearchParams(location.search)));
}

export function useAssetFilters() {
  const [params, setParams] = useSearchParams();
  const filters = useMemo(() => readFilters(params), [params]);

  const setFilters = useCallback(
    (change: Partial<AssetFilters>) =>
      setParams(
        (current) => {
          const next = new URLSearchParams(toUrl({ ...readFilters(current), ...change }));
          // Page and selection belong to the old result; sorting and page size stay.
          for (const key of ['sort', 'pageSize']) {
            const value = current.get(key);
            if (value) next.set(key, value);
          }
          return next;
        },
        { replace: true }
      ),
    [setParams]
  );

  return {
    filters,
    apiSearch: toApiSearch(filters),
    isFiltered: countFilters(filters) > 0 || filters.q.trim() !== '',
    setFilters,
    clear: useCallback(() => setFilters(NO_FILTERS), [setFilters]),
  };
}

export const PAGE_SIZES = [25, 50, 100] as const;
export const DEFAULT_SORT: AssetSort = 'registeredAt_desc';

/** Page number and size from the address, with the same defaults as the API. */
export function readPaging(params: URLSearchParams) {
  const page = Number(params.get('page'));
  const pageSize = Number(params.get('pageSize'));
  return {
    page: Number.isSafeInteger(page) && page > 0 && page <= 1_000_000 ? page : 1,
    pageSize: PAGE_SIZES.find((size) => size === pageSize) ?? PAGE_SIZES[0],
  };
}

export const readSort = (params: URLSearchParams): AssetSort =>
  ASSET_SORTS.find((sort) => sort === params.get('sort')) ?? DEFAULT_SORT;
