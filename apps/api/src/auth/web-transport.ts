import { timingSafeEqual } from 'node:crypto';
import type { FastifyReply, FastifyRequest } from 'fastify';

/** How browsers carry a session: an HttpOnly cookie plus a CSRF header on writes (ADR-012). */
export const SESSION_COOKIE = '__Host-ga_session';
const CSRF_HEADER = 'x-csrf-token';

/** The `__Host-` prefix makes browsers insist on Secure, Path=/ and no Domain. */
const COOKIE_OPTIONS = { httpOnly: true, secure: true, sameSite: 'lax', path: '/' } as const;

export function readSessionToken(request: FastifyRequest): string | undefined {
  return request.cookies[SESSION_COOKIE] || undefined;
}

export function sendSessionCookie(reply: FastifyReply, token: string): void {
  reply.setCookie(SESSION_COOKIE, token, COOKIE_OPTIONS);
}

export function clearSessionCookie(reply: FastifyReply): void {
  reply.clearCookie(SESSION_COOKIE, COOKIE_OPTIONS);
}

export function hasValidCsrfToken(request: FastifyRequest, expected: string): boolean {
  if (request.method === 'GET') return true;
  const received = request.headers[CSRF_HEADER];
  if (typeof received !== 'string') return false;
  const a = Buffer.from(received);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}
