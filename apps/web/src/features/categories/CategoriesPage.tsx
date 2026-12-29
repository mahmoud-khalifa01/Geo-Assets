import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { Button, EmptyState, TextInput, toast } from '@dev-dga/react';
import {
  ErrorCode,
  Limits,
  type CategoryDto,
  type MessageKey,
  type RecordStateType,
} from '@geo-assets/shared';
import { ApiError } from '../../api/client';
import { ASSETS_KEY, categoriesApi, categoriesQuery } from '../../api/resources';
import { categoryName } from '../../components/category-name';
import { Code } from '../../components/Code';
import { Dialog } from '../../components/Dialog';
import { errorText } from '../../components/error-text';
import { Page } from '../../components/Page';
import { QueryState } from '../../components/QueryState';
import { RecordList } from '../../components/RecordList';
import { StateTag } from '../../components/StateTag';
import { useText } from '../../i18n/useText';

type NameField = 'nameAr' | 'nameEn';
type NameErrors = Partial<Record<NameField, MessageKey>>;

const DUPLICATES: Partial<Record<string, NameErrors>> = {
  [ErrorCode.DUPLICATE_NAME_AR]: { nameAr: 'category.duplicate_ar' },
  [ErrorCode.DUPLICATE_NAME_EN]: { nameEn: 'category.duplicate_en' },
};
const LABELS: Record<NameField, MessageKey> = {
  nameAr: 'category.name_ar',
  nameEn: 'category.name_en',
};
const hasCode = (error: unknown, code: string) => error instanceof ApiError && error.code === code;

function useRefresh() {
  const client = useQueryClient();
  return () =>
    Promise.all([
      client.invalidateQueries({ queryKey: categoriesQuery.queryKey }),
      // Assets carry their category's names and state.
      client.invalidateQueries({ queryKey: ASSETS_KEY }),
    ]);
}

function CategoryDialog({ category, onClose }: { category?: CategoryDto; onClose: () => void }) {
  const { t } = useText();
  const refresh = useRefresh();
  const [names, setNames] = useState({
    nameAr: category?.nameAr ?? '',
    nameEn: category?.nameEn ?? '',
  });
  const [errors, setErrors] = useState<NameErrors>({});
  const save = useMutation({
    mutationFn: () =>
      category ? categoriesApi.update(category.id, names) : categoriesApi.create(names),
    onSuccess: async () => {
      await refresh();
      toast.success(t('category.saved'));
      onClose();
    },
    onError: (error) => {
      if (error instanceof ApiError) setErrors(DUPLICATES[error.code] ?? {});
    },
  });

  const submit = () => {
    const found: NameErrors = {};
    for (const field of ['nameAr', 'nameEn'] as const) {
      const length = names[field].trim().length;
      if (length === 0) found[field] = 'field.required';
      else if (length > Limits.categoryNameMaxLength) found[field] = 'category.name_too_long';
    }
    setErrors(found);
    if (Object.keys(found).length === 0) save.mutate();
  };
  const isDuplicate = save.error instanceof ApiError && DUPLICATES[save.error.code];

  return (
    <Dialog
      title={t(category ? 'category.edit' : 'category.add')}
      error={isDuplicate ? null : save.error}
      submitLabel={t('common.save')}
      pending={save.isPending}
      onSubmit={submit}
      onClose={onClose}
    >
      {(['nameAr', 'nameEn'] as const).map((field) => (
        <TextInput
          key={field}
          size="lg"
          name={field}
          label={t(LABELS[field])}
          required
          dir={field === 'nameAr' ? 'rtl' : 'ltr'}
          lang={field === 'nameAr' ? 'ar' : 'en'}
          autoComplete="off"
          value={names[field]}
          error={errors[field] !== undefined}
          errorMessage={errors[field] && t(errors[field])}
          helperIcon={<></>}
          helperText={
            <Code>
              {names[field].length} / {Limits.categoryNameMaxLength}
            </Code>
          }
          onChange={(event) => {
            const { value } = event.target;
            setNames((current) => ({ ...current, [field]: value }));
            setErrors((current) => ({ ...current, [field]: undefined }));
          }}
        />
      ))}
    </Dialog>
  );
}

/** Unused: asks before deleting. Used, archived assets included: offers to deactivate instead. */
function DeleteDialog({ category, onClose }: { category: CategoryDto; onClose: () => void }) {
  const { t, locale } = useText();
  const refresh = useRefresh();
  const done = async (message: MessageKey) => {
    await refresh();
    toast.success(t(message));
    onClose();
  };
  const remove = useMutation({
    mutationFn: () => categoriesApi.remove(category.id),
    onSuccess: () => done('category.deleted'),
  });
  const deactivate = useMutation({
    mutationFn: () => categoriesApi.update(category.id, { state: 'inactive' }),
    onSuccess: () => done('category.deactivated'),
  });
  // The count may be out of date, so the server's refusal counts as well.
  const inUse = category.assetCount > 0 || hasCode(remove.error, ErrorCode.CATEGORY_IN_USE);
  const name = <strong dir="auto">{categoryName(category, locale)}</strong>;

  if (inUse) {
    const isActive = category.state === 'active';
    return (
      <Dialog
        title={t('category.in_use')}
        description={t(isActive ? 'category.in_use_hint' : 'category.in_use_inactive')}
        error={deactivate.error}
        submitLabel={t(isActive ? 'category.deactivate' : 'common.close')}
        pending={deactivate.isPending}
        onSubmit={isActive ? () => deactivate.mutate() : onClose}
        onClose={onClose}
      >
        {name}
      </Dialog>
    );
  }
  return (
    <Dialog
      destructive
      title={t('category.delete_title')}
      description={t('category.delete_hint')}
      error={remove.error}
      submitLabel={t('common.delete')}
      pending={remove.isPending}
      onSubmit={() => remove.mutate()}
      onClose={onClose}
    >
      {name}
    </Dialog>
  );
}

/** SCR-011 */
export function CategoriesPage() {
  const { t, locale } = useText();
  const refresh = useRefresh();
  const query = useQuery(categoriesQuery);
  const [editing, setEditing] = useState<CategoryDto | 'new' | null>(null);
  const [deleting, setDeleting] = useState<CategoryDto | null>(null);
  const setState = useMutation({
    mutationFn: ({ id, state }: { id: string; state: RecordStateType }) =>
      categoriesApi.update(id, { state }),
    onSuccess: async (_category, { state }) => {
      await refresh();
      toast.success(t(state === 'active' ? 'category.activated' : 'category.deactivated'));
    },
    onError: (error) => toast.error(errorText(t, error)),
  });
  const add = (
    <Button size="lg" startIcon={<Plus aria-hidden="true" />} onClick={() => setEditing('new')}>
      {t('category.add')}
    </Button>
  );

  return (
    <Page title="nav.categories" actions={add}>
      <QueryState query={query}>
        {(categories) =>
          categories.length === 0 ? (
            <EmptyState title={t('category.none')} />
          ) : (
            <RecordList
              label={t('nav.categories')}
              items={categories}
              columns={[
                {
                  label: t('category.name_ar'),
                  cell: ({ nameAr }) => (
                    <span lang="ar" dir="auto">
                      {nameAr}
                    </span>
                  ),
                },
                {
                  label: t('category.name_en'),
                  cell: ({ nameEn }) => (
                    <span lang="en" dir="auto">
                      {nameEn}
                    </span>
                  ),
                },
                { label: t('category.assets'), cell: ({ assetCount }) => assetCount },
                { label: t('common.state'), cell: ({ state }) => <StateTag state={state} /> },
              ]}
              actionsLabel={t('common.actions')}
              actions={(category) => {
                const name = categoryName(category, locale);
                const isActive = category.state === 'active';
                const toggle = t(isActive ? 'category.deactivate' : 'category.activate');
                return (
                  <>
                    <Button
                      variant="outline"
                      aria-label={`${t('common.edit')}: ${name}`}
                      onClick={() => setEditing(category)}
                    >
                      {t('common.edit')}
                    </Button>
                    <Button
                      variant="outline"
                      aria-label={`${toggle}: ${name}`}
                      loading={setState.isPending && setState.variables.id === category.id}
                      onClick={() =>
                        setState.mutate({
                          id: category.id,
                          state: isActive ? 'inactive' : 'active',
                        })
                      }
                    >
                      {toggle}
                    </Button>
                    <Button
                      variant="destructive-ghost"
                      aria-label={`${t('common.delete')}: ${name}`}
                      onClick={() => setDeleting(category)}
                    >
                      {t('common.delete')}
                    </Button>
                  </>
                );
              }}
            />
          )
        }
      </QueryState>
      {editing && (
        <CategoryDialog
          {...(editing !== 'new' && { category: editing })}
          onClose={() => setEditing(null)}
        />
      )}
      {deleting && <DeleteDialog category={deleting} onClose={() => setDeleting(null)} />}
    </Page>
  );
}
