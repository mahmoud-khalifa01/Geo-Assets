import type { FastifyInstance } from 'fastify';
import {
  ErrorCode,
  HttpStatus,
  LanguagePreferenceSchema,
  LoginRequestSchema,
} from '@geo-assets/shared';
import type { Authenticator, PasswordCredentials } from '../auth/authenticator.js';
import { currentUser } from '../auth/guard.js';
import type { RateLimiter } from '../auth/rate-limiter.js';
import type { RequestUser, SessionService } from '../auth/session-service.js';
import { clearSessionCookie, readSessionToken, sendSessionCookie } from '../auth/web-transport.js';
import type { Clock } from '../clock.js';
import type { Db } from '../db/database.js';
import { AppError } from '../http/app-error.js';
import type { ZodTypeProvider } from '../http/validation.js';
import { logSecurityEvent } from '../logging/security-events.js';

export interface AuthRouteDependencies {
  db: Db;
  authenticator: Authenticator<PasswordCredentials>;
  sessions: SessionService;
  loginLimiter: RateLimiter;
  now: Clock;
}

const SIGNED_IN = { roles: ['admin', 'viewer'] as const };

/** The `Me` schema of the contract. */
const toMe = ({ id, name, username, role, lang, csrfToken }: RequestUser) => ({
  id,
  name,
  username,
  role,
  lang,
  csrfToken,
});

export function authRoutes({
  db,
  authenticator,
  sessions,
  loginLimiter,
  now,
}: AuthRouteDependencies) {
  return async (instance: FastifyInstance): Promise<void> => {
    const app = instance.withTypeProvider<ZodTypeProvider>();

    app.post(
      '/auth/login',
      {
        config: { roles: ['public'] },
        schema: { body: LoginRequestSchema },
        // Before the body is read, so malformed requests count as well.
        onRequest: async (request) => {
          const retryAfterSeconds = loginLimiter.hit(request.ip);
          if (retryAfterSeconds > 0) {
            throw new AppError(HttpStatus.TooManyRequests, ErrorCode.TOO_MANY_REQUESTS, {
              retryAfterSeconds,
            });
          }
        },
      },
      async (request, reply) => {
        const result = await authenticator.authenticate(request.body);
        if (!result.ok) {
          const { reason, userId: targetId, retryAfterSeconds, lockedNow } = result;
          // The submitted username is not logged: people type passwords into that field.
          logSecurityEvent(request.log, 'login_failure', { targetId, reason });
          if (lockedNow) {
            logSecurityEvent(request.log, 'login_lockout', { targetId, reason });
          }
          throw retryAfterSeconds === undefined
            ? new AppError(HttpStatus.Unauthorized, ErrorCode.INVALID_CREDENTIALS)
            : new AppError(HttpStatus.AccountLocked, ErrorCode.ACCOUNT_LOCKED, {
                retryAfterSeconds,
              });
        }

        const previousToken = readSessionToken(request);
        if (previousToken) {
          await sessions.revokeSession(previousToken);
        }
        const token = await sessions.createSession(result.userId);
        const user = await sessions.resolveRequestUser(token);
        if (!user) {
          // Deactivated between the password check and here.
          throw new AppError(HttpStatus.Unauthorized, ErrorCode.INVALID_CREDENTIALS);
        }
        logSecurityEvent(request.log, 'login_success', { actorId: user.id });
        sendSessionCookie(reply, token);
        return toMe(user);
      }
    );

    app.post('/auth/logout', { config: SIGNED_IN }, async (request, reply) => {
      const token = readSessionToken(request);
      if (token) {
        await sessions.revokeSession(token);
      }
      logSecurityEvent(request.log, 'logout', { actorId: currentUser(request).id });
      clearSessionCookie(reply);
      return reply.status(HttpStatus.NoContent).send();
    });

    app.get('/auth/me', { config: SIGNED_IN }, async (request) => toMe(currentUser(request)));

    app.put(
      '/auth/language',
      { config: SIGNED_IN, schema: { body: LanguagePreferenceSchema } },
      async (request) => {
        const { id } = currentUser(request);
        const { lang } = request.body;
        await db
          .updateTable('users')
          .set({ preferred_lang: lang, updated_at: now(), updated_by: id })
          .where('id', '=', id)
          .execute();
        return { lang };
      }
    );
  };
}
