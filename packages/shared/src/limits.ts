export const Limits = {
  // Username
  usernameMinLength: 3,
  usernameMaxLength: 64,
  usernamePattern: /^[a-z0-9._-]{3,64}$/,

  // Password
  passwordMinLength: 10,
  passwordMaxLength: 128,

  // Asset
  assetNameMaxLength: 100,
  assetNotesMaxLength: 1000,
  assetNumberPattern: /^GA-[0-9]{8}$/,

  // Category
  categoryNameMinLength: 1,
  categoryNameMaxLength: 80,

  // Image
  imageMaxBytes: 5_242_880, // 5 MB
  imageMaxWidth: 4_000,
  imageMaxHeight: 4_000,
  imageMaxInputPixels: 50_000_000, // decompression-bomb guard
  imageQuality: 85,
  imageThumbnailSize: 256,
  allowedImageMimeTypes: ['image/jpeg', 'image/png'],

  // Pagination
  pageSizeOptions: [25, 50, 100] as const,
  defaultPageSize: 25,

  // Search
  searchQueryMaxLength: 100,

  // Session
  sessionIdleMinutes: 30,
  sessionAbsoluteMinutes: 720, // 12 hours

  // Lockout
  lockAfterFailures: 5,
  lockMinutes: 15,

  // Rate limit
  perIpLoginLimitPerMinute: 10,

  // Nearby detection (meters)
  nearbyRadiusMeters: 10,

  // Staged upload TTL (hours)
  stagedUploadTtlHours: 1,
} as const;

export type PageSize = (typeof Limits.pageSizeOptions)[number];
