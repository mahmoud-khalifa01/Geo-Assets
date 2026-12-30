import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { CircleAlert, LocateFixed } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Button,
  InlineAlert,
  InlineAlertAction,
  Radio,
  RadioGroup,
  Select,
  SelectItem,
  Textarea,
  TextInput,
  toast,
} from '@dev-dga/react';
import {
  AssetStatus,
  ErrorCode,
  isCategorySelectable,
  isInsideKingdom,
  Limits,
  type AssetDto,
  type AssetStatusType,
  type MessageKey,
  type NearbyResultDto,
} from '@geo-assets/shared';
import { ApiError, isUnauthenticated } from '../../api/client';
import {
  ASSETS_KEY,
  assetQuery,
  assetsApi,
  categoriesQuery,
  configQuery,
  nearbyQuery,
} from '../../api/resources';
import { useCurrentUser, useSession } from '../../app/session';
import { categoryName } from '../../components/category-name';
import { Code, formatPoint } from '../../components/Code';
import { errorText } from '../../components/error-text';
import { LoadError } from '../../components/QueryState';
import { StatusSymbol } from '../../components/StatusChip';
import { formatDate } from '../../i18n/format';
import { useText } from '../../i18n/useText';
import { useLocate } from '../map/LocateButton';
import { LocationPicker } from '../map/lazy';
import { AssetLoader } from './AssetDetailsPage';
import {
  FIELD_ORDER,
  initialValues,
  isChanged,
  needsNearbyCheck,
  isCompletePhoto,
  photoError,
  serverErrors,
  toPatch,
  validateAsset,
  type AssetErrors,
  type AssetField,
  type AssetValues,
} from './asset-form';
import { draftKey, drafts } from './drafts';
import { NearbyDialog } from './NearbyDialog';
import { PhotoField } from './PhotoField';

const STATUSES = [AssetStatus.good, AssetStatus.needsMaintenance, AssetStatus.outOfService];
const NEARBY_DELAY_MS = 400;
const FIELD_LABELS: Record<AssetField, MessageKey> = {
  location: 'common.location',
  name: 'common.name',
  categoryId: 'common.category',
  status: 'common.status',
  photo: 'asset.photo',
  notes: 'common.notes',
};

function useDebounced<T>(value: T, delay: number): T {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return settled;
}

interface AssetFormProps {
  /** The asset being edited; absent when registering. */
  asset?: AssetDto;
  onReload?: () => void;
}

function AssetForm({ asset: loaded, onReload }: AssetFormProps) {
  const { t, locale } = useText();
  const { id: userId } = useCurrentUser();
  const { sessionEnded } = useSession();
  const navigate = useNavigate();
  const client = useQueryClient();
  const key = draftKey(userId, loaded?.id);

  const [draft] = useState(() => drafts.get(key));
  const [restored, setRestored] = useState(draft !== undefined);
  const [asset, setAsset] = useState(draft?.asset ?? loaded);
  const [values, setValues] = useState<AssetValues>(() => draft?.values ?? initialValues(loaded));
  const [errors, setErrors] = useState<AssetErrors>({});
  const [failure, setFailure] = useState<unknown>(null);
  /** After a save with invalid fields: they are also listed above the form. */
  const [refused, setRefused] = useState(false);
  const [saving, setSaving] = useState(false);
  const [warning, setWarning] = useState<NearbyResultDto | null>(null);

  const form = useRef<HTMLFormElement>(null);
  const failureAlert = useRef<HTMLDivElement>(null);
  // Save is at the end of a long form and the message at its top: bring the user to it.
  useEffect(() => {
    if (failure !== null) failureAlert.current?.focus();
  }, [failure]);

  const latest = useRef({ values, asset });
  const finished = useRef(false);
  useEffect(() => {
    latest.current = { values, asset };
  }, [values, asset]);
  useEffect(
    () => () => {
      const current = latest.current;
      if (finished.current || !isChanged(current.values, current.asset)) drafts.delete(key);
      else drafts.set(key, current);
    },
    [key]
  );

  const { data: config } = useQuery(configQuery);
  const categories = useQuery(categoriesQuery);
  const bounds = config?.kingdomBounds;
  const options = (categories.data ?? []).filter(
    (category) => isCategorySelectable(category) || category.id === asset?.category.id
  );
  const category = categories.data?.find(({ id }) => id === values.categoryId);

  // Same-category assets close to the chosen place (RULE-011).
  const point = useDebounced(values.location, NEARBY_DELAY_MS);
  const nearbyFor = (location: AssetValues['location']) =>
    nearbyQuery({
      lat: location?.lat ?? 0,
      lng: location?.lng ?? 0,
      categoryId: values.categoryId,
      ...(asset && { excludeId: asset.id }),
    });
  const wantsNearby = needsNearbyCheck(values, asset);
  const nearby = useQuery({
    ...nearbyFor(point),
    enabled:
      wantsNearby &&
      values.categoryId !== '' &&
      point !== null &&
      (!bounds || isInsideKingdom(point, bounds)),
  });
  const matches = wantsNearby && values.location ? nearby.data : undefined;

  const change = (patch: Partial<AssetValues>) => {
    setValues((current) => ({ ...current, ...patch }));
    const fields = Object.keys(patch) as AssetField[];
    setErrors((current) => {
      const next = { ...current };
      for (const field of fields) delete next[field];
      return next;
    });
  };
  const checkField = (field: AssetField) => {
    const error = validateAsset(values, bounds)[field];
    setErrors((current) => ({ ...current, [field]: error }));
  };
  const place = (location: { lat: number; lng: number }) => {
    change({ location });
    if (bounds && !isInsideKingdom(location, bounds)) {
      setErrors((current) => ({ ...current, location: 'location.outside' }));
    }
  };
  const pickPhoto = async (file: File) => {
    const refuse = (error: MessageKey) => setErrors((current) => ({ ...current, photo: error }));
    const obvious = photoError(file);
    if (obvious) return refuse(obvious);
    // Taken at once, so that saving before the file has been read does not lose it.
    change({ photo: file, removeImage: false });
    if (await isCompletePhoto(file)) return;
    setValues((current) => (current.photo === file ? { ...current, photo: null } : current));
    refuse('image.invalid');
  };
  const { locate, pending: locating } = useLocate(({ lat, lng }) =>
    place({ lat: Math.round(lat * 1e6) / 1e6, lng: Math.round(lng * 1e6) / 1e6 })
  );

  const showErrors = (found: AssetErrors) => {
    setErrors(found);
    setRefused(true);
    const first = FIELD_ORDER.find((field) => found[field]);
    form.current
      ?.querySelector<HTMLElement>(`[data-field=${first}] :is(input, textarea, button, [tabindex])`)
      ?.focus();
  };

  const save = async () => {
    setWarning(null);
    setSaving(true);
    setFailure(null);
    try {
      // The API discards a staged photo when a save fails, so each attempt uploads it again.
      const imageUploadId = values.photo
        ? (await assetsApi.uploadImage(values.photo)).id
        : undefined;
      const image = imageUploadId && { imageUploadId };
      const saved = asset
        ? await assetsApi.update(asset.id, {
            ...toPatch(values, asset),
            ...image,
            version: asset.version,
          })
        : await assetsApi.create({
            name: values.name,
            categoryId: values.categoryId,
            status: values.status,
            location: values.location as { lat: number; lng: number },
            notes: values.notes || null,
            ...image,
          });
      finished.current = true;
      client.setQueryData(assetQuery(saved.id).queryKey, saved);
      void client.invalidateQueries({ queryKey: ASSETS_KEY });
      void client.invalidateQueries({ queryKey: categoriesQuery.queryKey });
      toast.success(t('asset.saved', { number: saved.number }));
      await navigate(`/assets/${saved.id}`, { replace: true });
    } catch (error) {
      // Leads to the login page and back; the draft is waiting there.
      if (isUnauthenticated(error)) return sessionEnded();
      if (error instanceof ApiError) {
        const isImage = error.status === 413 || error.status === 415;
        const found = isImage ? { photo: 'image.invalid' as const } : serverErrors(error.fields);
        if (Object.keys(found).length > 0) {
          setSaving(false);
          return showErrors(found);
        }
      }
      setFailure(error);
      setSaving(false);
    }
    return undefined;
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (saving) return;
    const found = validateAsset(values, bounds);
    if (Object.keys(found).length > 0) return showErrors(found);
    if (asset && !isChanged(values, asset)) {
      await navigate(`/assets/${asset.id}`, { replace: true });
      return;
    }
    setErrors({});
    setRefused(false);
    if (wantsNearby) {
      setSaving(true);
      try {
        // Never from the cache: someone may have registered the same asset a moment ago, or an
        // earlier attempt went through although its answer was lost.
        const result = await client.fetchQuery({ ...nearbyFor(values.location), staleTime: 0 });
        if (result.count > 0) {
          setSaving(false);
          setWarning(result);
          return;
        }
      } catch {
        // The check only advises. If the server is unreachable, saving reports that itself.
      }
    }
    await save();
  };

  const discard = () => {
    setValues(initialValues(loaded));
    setAsset(loaded);
    setRestored(false);
    setErrors({});
    setFailure(null);
  };
  const cancel = () => {
    finished.current = true;
    void navigate(asset ? `/assets/${asset.id}` : '/assets', { replace: true });
  };

  const invalid = FIELD_ORDER.filter((field) => errors[field]);
  const message = (field: AssetField) => errors[field] && t(errors[field]);
  const isConflict =
    failure instanceof ApiError && failure.code === ErrorCode.ASSET_VERSION_CONFLICT;
  const isGone = failure instanceof ApiError && failure.code === ErrorCode.ASSET_NOT_FOUND;
  const counter = (length: number, max: number) => (
    <Code>
      {length} / {max}
    </Code>
  );

  return (
    <div className="ga-page">
      <h1>{t(asset ? 'asset.edit' : 'asset.add')}</h1>
      {restored && (
        <InlineAlert
          type="info"
          title={t('form.restored')}
          actions={<InlineAlertAction onClick={discard}>{t('form.discard')}</InlineAlertAction>}
        />
      )}
      {refused && invalid.length > 0 && (
        <InlineAlert
          type="destructive"
          icon={<CircleAlert aria-hidden="true" />}
          title={t('form.errors_summary', {
            fields: invalid
              .map((field) => t(FIELD_LABELS[field]))
              .join(locale === 'ar' ? '، ' : ', '),
          })}
        />
      )}
      {failure !== null && (
        <div ref={failureAlert} tabIndex={-1} className="ga-alert">
          <InlineAlert
            type="destructive"
            live="assertive"
            icon={<CircleAlert aria-hidden="true" />}
            title={
              isConflict ? t('asset.conflict') : isGone ? t('asset.gone') : errorText(t, failure)
            }
            actions={
              isConflict &&
              onReload && (
                <InlineAlertAction
                  onClick={() => {
                    finished.current = true;
                    onReload();
                  }}
                >
                  {t('asset.reload')}
                </InlineAlertAction>
              )
            }
          />
        </div>
      )}
      {categories.isError && !categories.data && (
        <LoadError error={categories.error} onRetry={() => void categories.refetch()} />
      )}
      <form
        ref={form}
        noValidate
        className="ga-asset-form"
        onSubmit={(event) => void submit(event)}
      >
        <section className="ga-asset-form__location ga-panel" data-field="location">
          <h2>{t('common.location')} *</h2>
          <p className="ga-muted">{t('location.hint')}</p>
          <p className="ga-muted ga-desktop-only">{t('location.keyboard_hint')}</p>
          <div className="ga-picker" tabIndex={-1}>
            <LocationPicker
              value={values.location}
              onChange={place}
              nearby={matches?.items ?? []}
            />
          </div>
          <div className="ga-results__head">
            <output aria-live="polite">
              {values.location ? (
                <Code>{formatPoint(values.location)}</Code>
              ) : (
                <span className="ga-muted">{t('location.none')}</span>
              )}
            </output>
            <Button
              variant="outline"
              loading={locating}
              startIcon={<LocateFixed aria-hidden="true" />}
              onClick={locate}
            >
              {t('location.use_mine')}
            </Button>
          </div>
          {errors.location && (
            <p className="ga-field-error" role="alert">
              {message('location')}
            </p>
          )}
          {matches && matches.count > 0 && (
            <InlineAlert
              type="warning"
              live="polite"
              title={t('nearby.title', { meters: matches.radiusMeters })}
            />
          )}
          {wantsNearby && nearby.isError && (
            <InlineAlert
              type="warning"
              live="polite"
              title={t('nearby.failed')}
              actions={
                <InlineAlertAction type="button" onClick={() => void nearby.refetch()}>
                  {t('common.retry')}
                </InlineAlertAction>
              }
            />
          )}
        </section>
        <section className="ga-asset-form__fields ga-panel" aria-label={t('asset.details')}>
          <p className="ga-muted">{t('form.required_hint')}</p>
          <dl className="ga-facts ga-facts--inline">
            <div>
              <dt>{t('asset.number')}</dt>
              <dd>{asset ? <Code>{asset.number}</Code> : t('asset.generated')}</dd>
            </div>
            <div>
              <dt>{t('asset.registered_at')}</dt>
              <dd>
                {asset ? <Code>{formatDate(asset.registeredAt)}</Code> : t('asset.generated')}
              </dd>
            </div>
          </dl>
          <div data-field="name">
            <TextInput
              size="lg"
              label={t('common.name')}
              name="name"
              required
              dir="auto"
              autoComplete="off"
              value={values.name}
              error={errors.name !== undefined}
              errorMessage={message('name')}
              helperIcon={<></>}
              helperText={counter(values.name.length, Limits.assetNameMaxLength)}
              onChange={(event) => change({ name: event.target.value })}
              onBlur={() => checkField('name')}
            />
          </div>
          <div data-field="categoryId">
            <Select
              label={t('common.category')}
              required
              placeholder={t('category.choose')}
              value={values.categoryId}
              error={errors.categoryId !== undefined}
              errorMessage={message('categoryId')}
              onValueChange={(categoryId) => change({ categoryId })}
            >
              {options.map((option) => (
                <SelectItem key={option.id} value={option.id}>
                  {categoryName(option, locale)}
                  {option.state === 'inactive' && ` (${t('state.inactive')})`}
                </SelectItem>
              ))}
            </Select>
          </div>
          <div data-field="status">
            <RadioGroup
              label={t('common.status')}
              required
              value={values.status}
              error={errors.status !== undefined}
              errorMessage={message('status')}
              onValueChange={(status) => change({ status: status as AssetStatusType })}
            >
              {STATUSES.map((status) => (
                <Radio
                  key={status}
                  value={status}
                  label={
                    <span className={`ga-inline ga-status--${status}`}>
                      <StatusSymbol status={status} size={16} />
                      {t(`status.${status}`)}
                    </span>
                  }
                />
              ))}
            </RadioGroup>
          </div>
          <div data-field="photo">
            <PhotoField
              asset={asset}
              photo={values.photo}
              removed={values.removeImage}
              error={message('photo')}
              onPick={(file) => void pickPhoto(file)}
              onRemove={() => change({ photo: null, removeImage: asset?.hasImage ?? false })}
            />
          </div>
          <div data-field="notes">
            <Textarea
              label={t('common.notes')}
              name="notes"
              rows={4}
              dir="auto"
              value={values.notes}
              error={errors.notes !== undefined}
              errorMessage={message('notes')}
              helperIcon={<></>}
              helperText={counter(values.notes.length, Limits.assetNotesMaxLength)}
              onChange={(event) => change({ notes: event.target.value })}
              onBlur={() => checkField('notes')}
            />
          </div>
        </section>
        <div className="ga-asset-form__actions">
          <Button type="submit" size="lg" loading={saving}>
            {t('common.save')}
          </Button>
          <Button variant="outline" size="lg" disabled={saving} onClick={cancel}>
            {t('common.cancel')}
          </Button>
        </div>
      </form>
      {warning && (
        <NearbyDialog
          result={warning}
          category={category}
          onContinue={() => void save()}
          onAdjust={() => setWarning(null)}
        />
      )}
    </div>
  );
}

/** SCR-007, registering */
export const NewAssetPage = () => <AssetForm />;

/** SCR-007, editing */
export function EditAssetPage() {
  const { id = '' } = useParams();
  const client = useQueryClient();
  const [attempt, setAttempt] = useState(0);
  const reload = async () => {
    // The user asked for the latest version, so the edited values give way to it.
    await client.fetchQuery({ ...assetQuery(id), staleTime: 0 });
    setAttempt((current) => current + 1);
  };
  return (
    <AssetLoader id={id} fresh key={id}>
      {(asset) => <AssetForm key={attempt} asset={asset} onReload={() => void reload()} />}
    </AssetLoader>
  );
}
