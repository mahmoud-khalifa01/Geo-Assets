import { z } from 'zod';
import { Limits } from './limits.js';
import { UserRole, RecordState, AssetStatus, Language } from './enums.js';

// Username: stored lowercase, unique case-insensitively, login case-insensitive
// z.preprocess runs BEFORE validation so trim/lowercase happen first
export const usernameSchema = z.preprocess(
  (val) => (typeof val === 'string' ? val.trim().toLowerCase() : val),
  z
    .string()
    .min(Limits.usernameMinLength, 'اسم المستخدم قصير جداً')
    .max(Limits.usernameMaxLength, 'اسم المستخدم طويل جداً')
    .regex(Limits.usernamePattern, 'اسم المستخدم غير صالح (أحرف صغيرة وأرقام ونقاط وشرطة فقط)')
);

// Password: case-sensitive, 10-128 chars, at least one letter and one digit
export const passwordSchema = z
  .string()
  .min(Limits.passwordMinLength, 'كلمة المرور يجب أن تكون 10 أحرف على الأقل')
  .max(Limits.passwordMaxLength, 'كلمة المرور يجب أن تكون 128 حرفاً على الأكثر')
  .refine(
    (val) => /[A-Za-z]/.test(val) && /\d/.test(val),
    'كلمة المرور يجب أن تحتوي على حرف ورقم واحد على الأقل'
  );

// Login request
export const LoginRequestSchema = z.object({
  username: z.string().min(3, 'اسم المستخدم مطلوب').max(64),
  password: z.string().min(1, 'كلمة المرور مطلوبة').max(128),
});

// Language preference
export const LanguagePreferenceSchema = z.object({
  lang: z.enum(Language),
});

// Person name: surrounding spaces are not part of it
const userNameSchema = z.string().trim().min(1, 'الاسم مطلوب').max(100, 'الاسم طويل جداً');

// User create (Admin sets initial password)
export const UserCreateSchema = z.object({
  name: userNameSchema,
  username: usernameSchema,
  role: z.enum(UserRole),
  password: passwordSchema,
});

// User patch
export const UserPatchSchema = z
  .object({
    name: userNameSchema.optional(),
    username: usernameSchema.optional(),
    role: z.enum(UserRole).optional(),
    state: z.enum(RecordState).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, 'يجب تحديد حقل واحد على الأقل للتعديل');

// Users list query
export const UserQuerySchema = z.object({
  q: z.string().trim().max(Limits.searchQueryMaxLength).optional(),
  role: z.enum(UserRole).optional(),
  state: z.enum(RecordState).optional(),
  // Upper bound keeps the row offset within what the database accepts
  page: z.coerce.number().int().min(1).max(1_000_000).default(1),
  pageSize: z.enum(['25', '50', '100']).default('25').transform(Number),
});

export type UserCreate = z.output<typeof UserCreateSchema>;
export type UserPatch = z.output<typeof UserPatchSchema>;
export type UserQuery = z.output<typeof UserQuerySchema>;

// Password reset
export const PasswordResetSchema = z.object({
  password: passwordSchema,
});

// Category: bilingual names, trimmed at the ends; length is checked after trimming.
const categoryNameArSchema = z
  .string()
  .trim()
  .min(Limits.categoryNameMinLength, 'الاسم العربي مطلوب')
  .max(Limits.categoryNameMaxLength, 'الاسم العربي طويل جداً');
const categoryNameEnSchema = z
  .string()
  .trim()
  .min(Limits.categoryNameMinLength, 'الاسم الإنجليزي مطلوب')
  .max(Limits.categoryNameMaxLength, 'الاسم الإنجليزي طويل جداً');

export const CategoryCreateSchema = z.object({
  nameAr: categoryNameArSchema,
  nameEn: categoryNameEnSchema,
});

export const CategoryPatchSchema = z
  .object({
    nameAr: categoryNameArSchema.optional(),
    nameEn: categoryNameEnSchema.optional(),
    state: z.enum(RecordState).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, 'يجب تحديد حقل واحد على الأقل للتعديل');

export type CategoryCreate = z.output<typeof CategoryCreateSchema>;
export type CategoryPatch = z.output<typeof CategoryPatchSchema>;

// Asset
export const GeoPointSchema = z.strictObject({
  lat: z.number().min(-90, 'خط العرض غير صالح').max(90, 'خط العرض غير صالح'),
  lng: z.number().min(-180, 'خط الطول غير صالح').max(180, 'خط الطول غير صالح'),
});

// Name is stored exactly as entered (RULE-019); trimming is only used to reject blank names.
const assetNameSchema = z
  .string()
  .min(1, 'اسم الأصل مطلوب')
  .max(100, 'اسم الأصل طويل جداً')
  .refine((value) => value.trim().length > 0, 'اسم الأصل مطلوب');

export const AssetCreateSchema = z.strictObject({
  name: assetNameSchema,
  categoryId: z.uuid('معرف التصنيف غير صالح'),
  status: z.enum(AssetStatus),
  location: GeoPointSchema,
  notes: z.string().max(1000, 'الملاحظات طويلة جداً').optional().nullable(),
  imageUploadId: z.uuid('معرف الصورة المرفوعة غير صالح').optional(),
});

export const AssetPatchSchema = z
  .strictObject({
    version: z.number().int().positive('الإصدار مطلوب'),
    name: assetNameSchema.optional(),
    categoryId: z.uuid('معرف التصنيف غير صالح').optional(),
    status: z.enum(AssetStatus).optional(),
    location: GeoPointSchema.optional(),
    notes: z.string().max(1000, 'الملاحظات طويلة جداً').optional().nullable(),
    imageUploadId: z.uuid('معرف الصورة المرفوعة غير صالح').optional(),
    removeImage: z.boolean().optional(),
  })
  .refine((data) => Object.keys(data).length > 1, 'يجب تحديد حقل واحد على الأقل للتعديل');

/** A repeatable query key arrives as one string or as an array. */
const repeatable = <T extends z.ZodType>(item: T) =>
  z.preprocess(
    (value) => (value === undefined || Array.isArray(value) ? value : [value]),
    z.array(item).max(100).optional()
  );

const assetFilterShape = {
  q: z.string().trim().max(Limits.searchQueryMaxLength).optional(),
  categoryId: repeatable(z.uuid()),
  status: repeatable(z.enum(AssetStatus)),
  // Whole days in Riyadh time, both ends included
  registeredFrom: z.iso.date().optional(),
  registeredTo: z.iso.date().optional(),
};

const datesInOrder = (value: { registeredFrom?: string; registeredTo?: string }) =>
  !value.registeredFrom || !value.registeredTo || value.registeredFrom <= value.registeredTo;
const DATES_OUT_OF_ORDER = { message: 'registeredFrom > registeredTo', path: ['registeredTo'] };

/** Criteria shared by the list and the map, so both always show the same assets. */
export const AssetFilterSchema = z
  .object(assetFilterShape)
  .refine(datesInOrder, DATES_OUT_OF_ORDER);

export const ASSET_SORT_FIELDS = ['registeredAt', 'number', 'name', 'category', 'status'] as const;
export const ASSET_SORTS = ASSET_SORT_FIELDS.flatMap((field) => [
  `${field}_asc` as const,
  `${field}_desc` as const,
]);

export const AssetQuerySchema = z
  .object({
    ...assetFilterShape,
    sort: z.enum(ASSET_SORTS).default('registeredAt_desc'),
    page: z.coerce.number().int().min(1).max(1_000_000).default(1),
    pageSize: z.enum(['25', '50', '100']).default('25').transform(Number),
  })
  .refine(datesInOrder, DATES_OUT_OF_ORDER);

/** `Number('')` is 0, so an empty coordinate must be refused before it is converted. */
const coordinateParam = (limit: number) =>
  z.string().trim().min(1).transform(Number).pipe(z.number().min(-limit).max(limit));

export const NearbyQuerySchema = z.object({
  lat: coordinateParam(90),
  lng: coordinateParam(180),
  categoryId: z.uuid(),
  excludeId: z.uuid().optional(),
});

// Upload response
export const UploadResponseSchema = z.object({
  id: z.uuid(),
  mime: z.enum(['image/jpeg', 'image/png']),
  bytes: z.number().int().positive().max(Limits.imageMaxBytes),
  width: z.number().int().positive().max(Limits.imageMaxWidth),
  height: z.number().int().positive().max(Limits.imageMaxHeight),
  expiresAt: z.iso.datetime(),
});
export type UploadResponse = z.output<typeof UploadResponseSchema>;

// Asset image request (`size` defaults to the full re-encoded image)
export const AssetImageQuerySchema = z.object({
  size: z.enum(['full', 'thumb']).default('full'),
});
export type AssetImageQuery = z.output<typeof AssetImageQuerySchema>;

export type AssetCreate = z.output<typeof AssetCreateSchema>;
export type AssetPatch = z.output<typeof AssetPatchSchema>;
export type AssetFilter = z.output<typeof AssetFilterSchema>;
export type AssetQuery = z.output<typeof AssetQuerySchema>;
export type AssetSort = (typeof ASSET_SORTS)[number];
export type AssetSortField = (typeof ASSET_SORT_FIELDS)[number];
export type NearbyQuery = z.output<typeof NearbyQuerySchema>;
export type GeoPoint = z.output<typeof GeoPointSchema>;
