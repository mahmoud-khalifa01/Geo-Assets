import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Map } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Button,
  Select,
  SelectItem,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  TableRowLink,
} from '@dev-dga/react';
import {
  ASSET_SORT_FIELDS,
  type AssetPageDto,
  type AssetSort,
  type AssetSortField,
  type MessageKey,
} from '@geo-assets/shared';
import { assetListQuery, toSearch } from '../../api/resources';
import { categoryName } from '../../components/category-name';
import { Code } from '../../components/Code';
import { Page } from '../../components/Page';
import { Pager } from '../../components/Pager';
import { QueryState } from '../../components/QueryState';
import { StatusChip } from '../../components/StatusChip';
import { PHONE, useMediaQuery } from '../../hooks/useMediaQuery';
import { formatCount, formatDate } from '../../i18n/format';
import { useText } from '../../i18n/useText';
import { AssetCard } from './AssetCard';
import { FilterBar } from './FilterBar';
import { DEFAULT_SORT, readPaging, readSort, sharedSearch, useAssetFilters } from './filters';
import { NoMatch } from './NoMatch';

const COLUMNS: Record<AssetSortField, MessageKey> = {
  number: 'asset.number',
  name: 'common.name',
  category: 'common.category',
  status: 'common.status',
  registeredAt: 'asset.registered_at',
};
const ORDER: AssetSortField[] = ['number', 'name', 'category', 'status', 'registeredAt'];

interface ResultsProps {
  data: AssetPageDto;
  sort: AssetSort;
  onSort: (sort: AssetSort) => void;
}

function AssetsTable({ data, sort, onSort }: ResultsProps) {
  const { t, locale } = useText();
  const [field, direction] = sort.split('_') as [AssetSortField, 'asc' | 'desc'];
  return (
    <Table contained aria-label={t('nav.assets')}>
      <TableHeader>
        <TableRow>
          {ORDER.map((column) => {
            const next = column === field && direction === 'asc' ? 'desc' : 'asc';
            return (
              <TableHead
                key={column}
                sortable
                sortDirection={column === field && direction}
                sortLabel={t(next === 'asc' ? 'sort.ascending' : 'sort.descending')}
                onClick={() => onSort(`${column}_${next}`)}
              >
                {t(COLUMNS[column])}
              </TableHead>
            );
          })}
        </TableRow>
      </TableHeader>
      <TableBody>
        {data.items.map((asset) => (
          <TableRow key={asset.id}>
            <TableCell>
              <TableRowLink asChild>
                <Link to={`/assets/${asset.id}`}>
                  <Code>{asset.number}</Code>
                </Link>
              </TableRowLink>
            </TableCell>
            <TableCell className="ga-wrap">
              <span dir="auto" className="ga-name">
                {asset.name}
              </span>
            </TableCell>
            <TableCell>{categoryName(asset.category, locale)}</TableCell>
            <TableCell>
              <StatusChip status={asset.status} />
            </TableCell>
            <TableCell>
              <Code>{formatDate(asset.registeredAt)}</Code>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

function AssetsCards({ data, sort, onSort }: ResultsProps) {
  const { t } = useText();
  return (
    <>
      <Select
        label={t('sort.label')}
        value={sort}
        onValueChange={(value) => onSort(value as AssetSort)}
      >
        {ASSET_SORT_FIELDS.flatMap((field) =>
          (['asc', 'desc'] as const).map((direction) => (
            <SelectItem key={`${field}_${direction}`} value={`${field}_${direction}`}>
              {t(direction === 'asc' ? 'sort.option_asc' : 'sort.option_desc', {
                field: t(COLUMNS[field]),
              })}
            </SelectItem>
          ))
        )}
      </Select>
      <ul className="ga-cards">
        {data.items.map((asset) => (
          <li key={asset.id}>
            <Link to={`/assets/${asset.id}`}>
              <AssetCard asset={asset} />
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}

/** SCR-005: the same assets as the map, as a table or, on a phone, as cards. */
export function AssetsPage() {
  const { t } = useText();
  const isPhone = useMediaQuery(PHONE);
  const [params, setParams] = useSearchParams();
  const { filters, apiSearch, isFiltered, setFilters, clear } = useAssetFilters();
  const { page, pageSize } = readPaging(params);
  const sort = readSort(params);
  const paging = toSearch({
    page: page > 1 ? String(page) : undefined,
    pageSize: String(pageSize),
    sort,
  });
  const query = useQuery({
    ...assetListQuery([apiSearch, paging].filter(Boolean).join('&')),
    placeholderData: keepPreviousData,
  });

  const setParam = (changes: Record<string, string | undefined>) =>
    setParams((current) => {
      const next = new URLSearchParams(current);
      for (const [key, value] of Object.entries(changes)) {
        if (value === undefined) next.delete(key);
        else next.set(key, value);
      }
      return next;
    });
  const onSort = (value: AssetSort) =>
    setParam({ sort: value === DEFAULT_SORT ? undefined : value, page: undefined });
  const mapLink = {
    pathname: '/map',
    search: sharedSearch({ pathname: '/assets', search: `?${params}` }, '/map'),
  };
  const Results = isPhone ? AssetsCards : AssetsTable;

  return (
    <Page title="nav.assets" canAddAsset>
      <FilterBar filters={filters} setFilters={setFilters} clear={clear} />
      <QueryState query={query}>
        {(data) => (
          <div className="ga-results" aria-busy={query.isPlaceholderData}>
            <div className="ga-results__head">
              <p role="status">{t('asset.count', { total: formatCount(data.total) })}</p>
              <Button asChild variant="ghost" startIcon={<Map aria-hidden="true" />}>
                <Link to={mapLink}>{t('list.on_map')}</Link>
              </Button>
            </div>
            {data.total === 0 ? (
              <NoMatch isFiltered={isFiltered} onClear={clear} />
            ) : (
              <>
                <Results data={data} sort={sort} onSort={onSort} />
                <Pager
                  page={page}
                  pageSize={pageSize}
                  totalPages={data.totalPages}
                  onPage={(value) => setParam({ page: value > 1 ? String(value) : undefined })}
                  onPageSize={(value) => setParam({ pageSize: String(value), page: undefined })}
                />
              </>
            )}
          </div>
        )}
      </QueryState>
    </Page>
  );
}
