import type { FastifyServerOptions } from 'fastify';

const SECRET_KEYS = [
  'password',
  'password_hash',
  'passwordHash',
  'csrfToken',
  'csrf_token',
  'token',
  'token_hash',
  'sessionId',
  'cookie',
  'authorization',
  '["set-cookie"]',
  '["x-csrf-token"]',
];

const at = (prefix: string, key: string) =>
  key.startsWith('[') ? `${prefix}${key}` : prefix ? `${prefix}.${key}` : key;

/** Safety net: code should not log these values, but if it does they come out as [REDACTED]. */
const redactPaths = ['', '*', '*.*'].flatMap((prefix) => SECRET_KEYS.map((key) => at(prefix, key)));

/** Driver errors carry row values (e.g. `detail`), so log only an allow-list of fields. */
function serializeError(error: Error & { code?: unknown }) {
  return { type: error.name, message: error.message, code: error.code, stack: error.stack ?? '' };
}

export function loggerOptions(
  level: string,
  stream?: { write(line: string): void }
): Exclude<FastifyServerOptions['logger'], boolean | undefined> {
  return {
    level,
    redact: { paths: redactPaths, censor: '[REDACTED]' },
    serializers: { err: serializeError },
    ...(stream ? { stream } : {}),
  };
}
