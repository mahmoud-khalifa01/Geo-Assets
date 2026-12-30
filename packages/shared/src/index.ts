import * as z from 'zod';

export { UserRole, RecordState, AssetStatus, Language, MapProvider, ErrorCode } from './enums.js';
export type {
  UserRole as UserRoleType,
  RecordState as RecordStateType,
  AssetStatus as AssetStatusType,
  Language as LanguageType,
  MapProvider as MapProviderType,
  ErrorCode as ErrorCodeType,
} from './enums.js';
export { Limits } from './limits.js';
export type { PageSize } from './limits.js';
export { HttpStatus } from './errors.js';
export type { Problem } from './errors.js';
export { assetNumber } from './asset-number.js';
export { isInsideKingdom } from './geo.js';
export type { GeoBounds } from './geo.js';
export type {
  AssetDto,
  AssetPageDto,
  CategoryDto,
  CategoryRefDto,
  ClientConfigDto,
  DashboardDto,
  MapPoint,
  MapResultDto,
  NearbyAssetDto,
  NearbyResultDto,
  UserDto,
  UserPageDto,
} from './dtos.js';
export { defaultLocale, supportedLocales, translationKeys, t } from './i18n.js';
export type { Locale, MessageKey, TranslationResources } from './i18n.js';
export {
  usernameSchema,
  passwordSchema,
  LoginRequestSchema,
  LanguagePreferenceSchema,
  UserCreateSchema,
  UserPatchSchema,
  UserQuerySchema,
  PasswordResetSchema,
  CategoryCreateSchema,
  CategoryPatchSchema,
  GeoPointSchema,
  AssetCreateSchema,
  AssetPatchSchema,
  AssetFilterSchema,
  AssetQuerySchema,
  ASSET_SORTS,
  ASSET_SORT_FIELDS,
  NearbyQuerySchema,
  AssetImageQuerySchema,
  UploadResponseSchema,
} from './schemas.js';
export type {
  UserCreate,
  UserPatch,
  UserQuery,
  CategoryCreate,
  CategoryPatch,
  UploadResponse,
  AssetImageQuery,
  AssetCreate,
  AssetPatch,
  AssetFilter,
  AssetQuery,
  AssetSort,
  AssetSortField,
  NearbyQuery,
  GeoPoint,
} from './schemas.js';
export { categorySelectionError, isCategorySelectable } from './categories.js';
export type { CategorySelection } from './categories.js';
export { detectImageType } from './image-file.js';
export type { ImageMime } from './image-file.js';
export { normaliseSearchText } from './normalise.js';
export { z };
