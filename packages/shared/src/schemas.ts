import { z, ZodTypeAny } from 'zod';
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
  lang: z.nativeEnum(Language),
});

// User create (Admin sets initial password)
export const UserCreateSchema = z.object({
  name: z.string().min(1, 'الاسم مطلوب').max(100, 'الاسم طويل جداً'),
  username: usernameSchema,
  role: z.nativeEnum(UserRole),
  password: passwordSchema,
});

// User patch
export const UserPatchSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  username: usernameSchema.optional(),
  role: z.nativeEnum(UserRole).optional(),
  state: z.nativeEnum(RecordState).optional(),
}).refine((data) => Object.keys(data).length > 0, 'يجب تحديد حقل واحد على الأقل للتعديل');

// Password reset
export const PasswordResetSchema = z.object({
  password: passwordSchema,
});

// Category
export const CategoryCreateSchema = z.object({
  nameAr: z.string().min(1, 'الاسم العربي مطلوب').max(80, 'الاسم العربي طويل جداً'),
  nameEn: z.string().min(1, 'الاسم الإنجليزي مطلوب').max(80, 'الاسم الإنجليزي طويل جداً'),
});

export const CategoryPatchSchema = z.object({
  nameAr: z.string().min(1).max(80).optional(),
  nameEn: z.string().min(1).max(80).optional(),
  state: z.nativeEnum(RecordState).optional(),
}).refine((data) => Object.keys(data).length > 0, 'يجب تحديد حقل واحد على الأقل للتعديل');

// Asset
export const AssetCreateSchema = z.object({
  name: z.string().min(1, 'اسم الأصل مطلوب').max(100, 'اسم الأصل طويل جداً'),
  categoryId: z.string().uuid('معرف التصنيف غير صالح'),
  status: z.nativeEnum(AssetStatus),
  notes: z.string().max(1000, 'الملاحظات طويلة جداً').optional().nullable(),
  imageUploadId: z.string().uuid('معرف الصورة المرفوعة غير صالح').optional(),
});

export const AssetPatchSchema = z.object({
  version: z.number().int().positive('الإصدار مطلوب'),
  name: z.string().min(1).max(100).optional(),
  categoryId: z.string().uuid().optional(),
  status: z.nativeEnum(AssetStatus).optional(),
  notes: z.string().max(1000).optional().nullable(),
  imageUploadId: z.string().uuid().optional(),
  removeImage: z.boolean().optional(),
}).refine((data) => Object.keys(data).length > 1, 'يجب تحديد حقل واحد على الأقل للتعديل');

// Asset query params
export const AssetQuerySchema = z.object({
  q: z.string().max(100).optional(),
  categoryId: z.string().uuid().optional(),
  status: z.nativeEnum(AssetStatus).optional(),
  registeredFrom: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'التاريخ يجب أن يكون بصيغة YYYY-MM-DD').optional(),
  registeredTo: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'التاريخ يجب أن يكون بصيغة YYYY-MM-DD').optional(),
  sort: z.string().optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.enum(['25', '50', '100']).default('25'),
});

// Upload response
export const UploadResponseSchema = z.object({
  id: z.string().uuid(),
  mime: z.enum(['image/jpeg', 'image/png']),
  bytes: z.number().int().positive().max(Limits.imageMaxBytes),
  width: z.number().int().positive().max(Limits.imageMaxWidth),
  height: z.number().int().positive().max(Limits.imageMaxHeight),
  expiresAt: z.string().datetime(),
});

// Helper: check if schema is ZodTypeAny
export const isZodSchema = (schema: unknown): schema is ZodTypeAny => {
  return schema != null && typeof schema === 'object' && '_def' in schema;
};
