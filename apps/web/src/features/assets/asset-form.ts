import {
  detectImageType,
  isInsideKingdom,
  Limits,
  type AssetDto,
  type AssetPatch,
  type AssetStatusType,
  type GeoBounds,
  type MessageKey,
} from '@geo-assets/shared';

export interface AssetValues {
  name: string;
  categoryId: string;
  status: AssetStatusType;
  location: { lat: number; lng: number } | null;
  notes: string;
  /** A photo chosen now; it is uploaded when the form is saved. */
  photo: File | null;
  removeImage: boolean;
}

export type AssetField = 'location' | 'name' | 'categoryId' | 'status' | 'photo' | 'notes';
export type AssetErrors = Partial<Record<AssetField, MessageKey>>;
/** Top to bottom on a phone: the first invalid field gets the focus. */
export const FIELD_ORDER: AssetField[] = [
  'location',
  'name',
  'categoryId',
  'status',
  'photo',
  'notes',
];

export const initialValues = (asset?: AssetDto): AssetValues => ({
  name: asset?.name ?? '',
  categoryId: asset?.category.id ?? '',
  status: asset?.status ?? 'good',
  location: asset?.location ?? null,
  notes: asset?.notes ?? '',
  photo: null,
  removeImage: false,
});

export function photoError(file: Pick<File, 'type' | 'size'>): MessageKey | undefined {
  const allowed: readonly string[] = Limits.allowedImageMimeTypes;
  return allowed.includes(file.type) && file.size <= Limits.imageMaxBytes
    ? undefined
    : 'image.invalid';
}

/** Looks inside: a file may have the wrong name, or have been cut off while copying. */
export const isCompletePhoto = async (file: File): Promise<boolean> =>
  detectImageType(new Uint8Array(await file.arrayBuffer().catch(() => new ArrayBuffer(0)))) !==
  null;

/** The rules of `AssetCreateSchema`, with a message per field. The API checks them again. */
export function validateAsset(values: AssetValues, bounds: GeoBounds | undefined): AssetErrors {
  const errors: AssetErrors = {};
  if (!values.location) errors.location = 'location.required';
  else if (bounds && !isInsideKingdom(values.location, bounds))
    errors.location = 'location.outside';
  if (!values.name.trim()) errors.name = 'field.required';
  else if (values.name.length > Limits.assetNameMaxLength) errors.name = 'asset.name_too_long';
  if (!values.categoryId) errors.categoryId = 'field.required';
  if (values.notes.length > Limits.assetNotesMaxLength) errors.notes = 'asset.notes_too_long';
  if (values.photo) {
    const error = photoError(values.photo);
    if (error) errors.photo = error;
  }
  return errors;
}

const samePoint = (a: AssetValues['location'], b: AssetValues['location']) =>
  a?.lat === b?.lat && a?.lng === b?.lng;

/** RULE-011: only a new place or category can bring the asset close to a similar one. */
export const needsNearbyCheck = (values: AssetValues, asset?: AssetDto): boolean =>
  !asset || values.categoryId !== asset.category.id || !samePoint(values.location, asset.location);

/** Changed fields only, so an edit never touches what the user did not change. */
export function toPatch(values: AssetValues, asset: AssetDto): Omit<AssetPatch, 'version'> {
  return {
    ...(values.name !== asset.name && { name: values.name }),
    ...(values.categoryId !== asset.category.id && { categoryId: values.categoryId }),
    ...(values.status !== asset.status && { status: values.status }),
    ...(values.location &&
      !samePoint(values.location, asset.location) && { location: values.location }),
    ...(values.notes !== (asset.notes ?? '') && { notes: values.notes || null }),
    ...(values.removeImage && !values.photo && { removeImage: true }),
  };
}

export const isChanged = (values: AssetValues, asset?: AssetDto): boolean => {
  const initial = initialValues(asset);
  return (Object.keys(initial) as (keyof AssetValues)[]).some((key) =>
    key === 'location'
      ? !samePoint(values.location, initial.location)
      : values[key] !== initial[key]
  );
};

const SERVER_FIELDS: Record<string, { field: AssetField; message: MessageKey }> = {
  location: { field: 'location', message: 'location.outside' },
  name: { field: 'name', message: 'field.invalid' },
  categoryId: { field: 'categoryId', message: 'category.not_selectable' },
  status: { field: 'status', message: 'field.invalid' },
  notes: { field: 'notes', message: 'field.invalid' },
  imageUploadId: { field: 'photo', message: 'image.try_again' },
};

/** Field errors of a refused save, in the words of the form. */
export function serverErrors(fields: Record<string, string>): AssetErrors {
  const errors: AssetErrors = {};
  for (const path of Object.keys(fields)) {
    const known = SERVER_FIELDS[path.split('.')[0]];
    if (known) errors[known.field] = known.message;
  }
  return errors;
}
