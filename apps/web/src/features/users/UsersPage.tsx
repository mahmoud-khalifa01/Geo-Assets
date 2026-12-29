import { useEffect, useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { Button, EmptyState, SearchBox, Select, SelectItem } from '@dev-dga/react';
import { Limits, type UserDto } from '@geo-assets/shared';
import { toSearch, usersQuery } from '../../api/resources';
import { Code } from '../../components/Code';
import { Page } from '../../components/Page';
import { Pager } from '../../components/Pager';
import { QueryState } from '../../components/QueryState';
import { RecordList } from '../../components/RecordList';
import { StateTag } from '../../components/StateTag';
import { formatCount, formatDateTime } from '../../i18n/format';
import { useText } from '../../i18n/useText';
import { ResetPasswordDialog, UserDialog } from './UserDialogs';

const SEARCH_DELAY_MS = 250;
const FIRST = { q: '', role: '', state: '', page: 1, pageSize: 25 };

/** SCR-012 */
export function UsersPage() {
  const { t } = useText();
  const [text, setText] = useState('');
  const [criteria, setCriteria] = useState(FIRST);
  const [editing, setEditing] = useState<UserDto | 'new' | null>(null);
  const [resetting, setResetting] = useState<UserDto | null>(null);
  const { page, pageSize, ...filters } = criteria;
  const query = useQuery({
    ...usersQuery(toSearch({ ...filters, page: String(page), pageSize: String(pageSize) })),
    placeholderData: keepPreviousData,
  });

  const change = (patch: Partial<typeof FIRST>) =>
    setCriteria((current) => ({ ...current, page: 1, ...patch }));
  useEffect(() => {
    const timer = setTimeout(
      () => setCriteria((c) => (c.q === text.trim() ? c : { ...c, q: text.trim(), page: 1 })),
      SEARCH_DELAY_MS
    );
    return () => clearTimeout(timer);
  }, [text]);

  return (
    <Page
      title="nav.users"
      actions={
        <Button size="lg" startIcon={<Plus aria-hidden="true" />} onClick={() => setEditing('new')}>
          {t('user.add')}
        </Button>
      }
    >
      <div role="search" className="ga-filter-bar__row">
        <SearchBox
          size="lg"
          className="ga-search"
          aria-label={t('user.search')}
          placeholder={t('user.search')}
          clearLabel={t('filter.clear_search')}
          voiceSearch={false}
          dir="auto"
          maxLength={Limits.searchQueryMaxLength}
          value={text}
          onChange={(event) => setText(event.target.value)}
        />
        <Select
          aria-label={t('user.role')}
          emptyOption={t('user.all_roles')}
          value={criteria.role}
          onValueChange={(role) => change({ role })}
        >
          <SelectItem value="admin">{t('role.admin')}</SelectItem>
          <SelectItem value="viewer">{t('role.viewer')}</SelectItem>
        </Select>
        <Select
          aria-label={t('common.state')}
          emptyOption={t('user.all_states')}
          value={criteria.state}
          onValueChange={(state) => change({ state })}
        >
          <SelectItem value="active">{t('state.active')}</SelectItem>
          <SelectItem value="inactive">{t('state.inactive')}</SelectItem>
        </Select>
      </div>
      <QueryState query={query}>
        {(data) => (
          <div className="ga-results" aria-busy={query.isPlaceholderData}>
            <p role="status">{t('user.count', { total: formatCount(data.total) })}</p>
            {data.total === 0 ? (
              <EmptyState title={t('user.none')} />
            ) : (
              <>
                <RecordList
                  label={t('nav.users')}
                  items={data.items}
                  columns={[
                    { label: t('common.name'), cell: ({ name }) => <span dir="auto">{name}</span> },
                    {
                      label: t('login.username'),
                      cell: ({ username }) => <Code>{username}</Code>,
                    },
                    { label: t('user.role'), cell: ({ role }) => t(`role.${role}`) },
                    { label: t('common.state'), cell: ({ state }) => <StateTag state={state} /> },
                    {
                      label: t('user.last_sign_in'),
                      cell: ({ lastSignInAt }) =>
                        lastSignInAt ? (
                          <Code>{formatDateTime(lastSignInAt)}</Code>
                        ) : (
                          t('user.never')
                        ),
                    },
                  ]}
                  actionsLabel={t('common.actions')}
                  actions={(user) => (
                    <>
                      <Button
                        variant="outline"
                        aria-label={`${t('common.edit')}: ${user.name}`}
                        onClick={() => setEditing(user)}
                      >
                        {t('common.edit')}
                      </Button>
                      <Button
                        variant="outline"
                        aria-label={`${t('user.reset_password')}: ${user.name}`}
                        onClick={() => setResetting(user)}
                      >
                        {t('user.reset_password')}
                      </Button>
                    </>
                  )}
                />
                <Pager
                  page={page}
                  pageSize={pageSize}
                  totalPages={data.totalPages}
                  onPage={(value) => change({ page: value })}
                  onPageSize={(value) => change({ pageSize: value })}
                />
              </>
            )}
          </div>
        )}
      </QueryState>
      {editing && (
        <UserDialog
          {...(editing !== 'new' && { user: editing })}
          onClose={() => setEditing(null)}
        />
      )}
      {resetting && <ResetPasswordDialog user={resetting} onClose={() => setResetting(null)} />}
    </Page>
  );
}
