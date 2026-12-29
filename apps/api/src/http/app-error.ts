import type { ErrorCodeType } from '@geo-assets/shared';

export interface AppErrorOptions {
  /** Shown to API clients, so never include internals. */
  detail?: string;
  fields?: Record<string, string>;
  retryAfterSeconds?: number;
  cause?: unknown;
}

/** An expected failure that maps directly to a `problem+json` response. */
export class AppError extends Error {
  constructor(
    readonly status: number,
    readonly code: ErrorCodeType,
    readonly options: AppErrorOptions = {}
  ) {
    super(options.detail ?? code, { cause: options.cause });
    this.name = 'AppError';
  }
}
