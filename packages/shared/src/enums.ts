export const UserRole = {
  admin: 'admin',
  viewer: 'viewer',
} as const;

export type UserRole = (typeof UserRole)[keyof typeof UserRole];

export const RecordState = {
  active: 'active',
  inactive: 'inactive',
} as const;

export type RecordState = (typeof RecordState)[keyof typeof RecordState];

export const AssetStatus = {
  good: 'good',
  needsMaintenance: 'needs_maintenance',
  outOfService: 'out_of_service',
} as const;

export type AssetStatus = (typeof AssetStatus)[keyof typeof AssetStatus];

export const Language = {
  ar: 'ar',
  en: 'en',
} as const;

export type Language = (typeof Language)[keyof typeof Language];

export const MapProvider = {
  osm: 'osm',
  esriHybrid: 'esri-hybrid',
} as const;

export type MapProvider = (typeof MapProvider)[keyof typeof MapProvider];

export const ErrorCode = {
  INVALID_CREDENTIALS: 'INVALID_CREDENTIALS',
  ACCOUNT_LOCKED: 'ACCOUNT_LOCKED',
  TOO_MANY_REQUESTS: 'TOO_MANY_REQUESTS',
  UNAUTHENTICATED: 'UNAUTHENTICATED',
  INVALID_CSRF_TOKEN: 'INVALID_CSRF_TOKEN',
  FORBIDDEN: 'FORBIDDEN',
  NOT_FOUND: 'NOT_FOUND',
  ASSET_NOT_FOUND: 'ASSET_NOT_FOUND',
  ASSET_VERSION_CONFLICT: 'ASSET_VERSION_CONFLICT',
  OUTSIDE_KINGDOM: 'OUTSIDE_KINGDOM',
  IMAGE_TYPE_NOT_ALLOWED: 'IMAGE_TYPE_NOT_ALLOWED',
  IMAGE_TOO_LARGE: 'IMAGE_TOO_LARGE',
  CATEGORY_IN_USE: 'CATEGORY_IN_USE',
  CATEGORY_INACTIVE: 'CATEGORY_INACTIVE',
  DUPLICATE_NAME_AR: 'DUPLICATE_NAME_AR',
  DUPLICATE_NAME_EN: 'DUPLICATE_NAME_EN',
  USERNAME_TAKEN: 'USERNAME_TAKEN',
  INVALID_PASSWORD: 'INVALID_PASSWORD',
  LAST_ADMIN: 'LAST_ADMIN',
  SELF_ROLE_CHANGE_FORBIDDEN: 'SELF_ROLE_CHANGE_FORBIDDEN',
  SELF_DEACTIVATION_FORBIDDEN: 'SELF_DEACTIVATION_FORBIDDEN',
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  BAD_REQUEST: 'BAD_REQUEST',
  PAYLOAD_TOO_LARGE: 'PAYLOAD_TOO_LARGE',
  UNSUPPORTED_MEDIA_TYPE: 'UNSUPPORTED_MEDIA_TYPE',
  SERVICE_UNAVAILABLE: 'SERVICE_UNAVAILABLE',
  INTERNAL_ERROR: 'INTERNAL_ERROR',
} as const;

export type ErrorCode = (typeof ErrorCode)[keyof typeof ErrorCode];
