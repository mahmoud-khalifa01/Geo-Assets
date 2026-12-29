import type { FastifyBaseLogger } from 'fastify';

/** Technical security events (NFR-SEC-007). Log lines only: there is no audit table or UI. */
export const SECURITY_EVENTS = [
  'login_success',
  'login_failure',
  'login_lockout',
  'logout',
  'user_create',
  'user_role_change',
  'user_state_change',
  'password_reset',
  'asset_create',
  'asset_update',
  'asset_archive',
  'category_delete',
] as const;

export type SecurityEventType = (typeof SECURITY_EVENTS)[number];

export interface SecurityEvent {
  /** User who acted; absent when nobody is signed in. */
  actorId?: string;
  /** User, asset or category acted on. */
  targetId?: string;
  /** Internal reason, e.g. `unknown_username`. Never sent to the client. */
  reason?: string;
}

/** Pass `request.log` so the line carries the request id. */
export function logSecurityEvent(
  log: FastifyBaseLogger,
  type: SecurityEventType,
  { actorId, targetId, reason }: SecurityEvent = {}
): void {
  log.info({ event: 'security', type, actorId, targetId, reason }, `security: ${type}`);
}
