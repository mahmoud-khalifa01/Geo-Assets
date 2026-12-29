import { ErrorCode, type MessageKey } from '@geo-assets/shared';
import { ApiError, NetworkError } from '../api/client';

const MESSAGES: Partial<Record<string, MessageKey>> = {
  [ErrorCode.FORBIDDEN]: 'error.forbidden',
  [ErrorCode.NOT_FOUND]: 'error.not_found',
  [ErrorCode.ASSET_NOT_FOUND]: 'error.not_found',
  [ErrorCode.TOO_MANY_REQUESTS]: 'error.throttled',
};

/** Turns any failure into a sentence in the interface language, from its stable code (ADR-011). */
export function errorText(t: (key: MessageKey) => string, error: unknown): string {
  if (error instanceof NetworkError) return t('error.network');
  const key = error instanceof ApiError ? MESSAGES[error.code] : undefined;
  return t(key ?? 'error.generic');
}
