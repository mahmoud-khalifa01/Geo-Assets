import { useQuery } from '@tanstack/react-query';
import { RefreshCw } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '@dev-dga/react';
import { AssetStatus, type DashboardDto } from '@geo-assets/shared';
import { dashboardQuery } from '../../api/resources';
import { useCurrentUser } from '../../app/session';
import { CategoryIcon } from '../../components/CategoryIcon';
import { categoryName } from '../../components/category-name';
import { Code } from '../../components/Code';
import { Page } from '../../components/Page';
import { QueryState } from '../../components/QueryState';
import { StatusSymbol } from '../../components/StatusChip';
import { formatCount, formatDateTime } from '../../i18n/format';
import { useText } from '../../i18n/useText';

const STATUSES = [AssetStatus.good, AssetStatus.needsMaintenance, AssetStatus.outOfService];
const share = (count: number, total: number) => (total === 0 ? 0 : (count / total) * 100);

function Counts({ data }: { data: DashboardDto }) {
  const { t, locale } = useText();
  const { role } = useCurrentUser();
  return (
    <>
      <div className="ga-tiles">
        <Link to="/assets" className="ga-tile ga-tile--total">
          <span>{t('dashboard.total')}</span>
          <strong>{formatCount(data.total)}</strong>
        </Link>
        {STATUSES.map((status) => (
          <Link key={status} to={`/assets?status=${status}`} className="ga-tile">
            <span className="ga-inline">
              <StatusSymbol status={status} />
              {t(`status.${status}`)}
            </span>
            <strong>{formatCount(data.byStatus[status])}</strong>
          </Link>
        ))}
      </div>
      {data.total === 0 && role === 'admin' && (
        <Button asChild size="lg" className="ga-fit">
          <Link to="/assets/new">{t('asset.add')}</Link>
        </Button>
      )}
      <section className="ga-panel">
        <h2>{t('dashboard.by_category')}</h2>
        <ul className="ga-bars">
          {data.byCategory.map((category) => {
            const percent = share(category.count, data.total);
            return (
              <li key={category.categoryId}>
                <Link to={`/assets?categoryId=${category.categoryId}`}>
                  <CategoryIcon nameEn={category.nameEn} />
                  <span>
                    {categoryName(category, locale)}
                    {category.state === 'inactive' && ` (${t('state.inactive')})`}
                  </span>
                  <span>
                    <strong>{formatCount(category.count)}</strong>{' '}
                    <Code>({percent.toFixed(1)}%)</Code>
                  </span>
                  <span className="ga-bars__track" aria-hidden="true">
                    <span style={{ inlineSize: `${percent}%` }} />
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>
    </>
  );
}

/** SCR-013: read-only for both roles. Every count opens the list with the same filter. */
export function DashboardPage() {
  const { t } = useText();
  const query = useQuery(dashboardQuery);
  return (
    <Page
      title="nav.dashboard"
      actions={
        <div className="ga-actions">
          {query.data && (
            <span className="ga-muted" aria-live="polite">
              {t('dashboard.refreshed')} <Code>{formatDateTime(query.data.generatedAt)}</Code>
            </span>
          )}
          <Button
            variant="outline"
            size="lg"
            loading={query.isFetching}
            startIcon={<RefreshCw aria-hidden="true" />}
            onClick={() => void query.refetch()}
          >
            {t('dashboard.refresh')}
          </Button>
        </div>
      }
    >
      <QueryState query={query}>{(data) => <Counts data={data} />}</QueryState>
    </Page>
  );
}
