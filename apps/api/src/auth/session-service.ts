import { createHash, randomBytes } from 'node:crypto';
import type { LanguageType, UserRoleType } from '@geo-assets/shared';
import type { Clock } from '../clock.js';
import type { Db, Trx } from '../db/database.js';
import type { SettingsStore } from '../settings/settings.js';

export interface RequestUser {
  id: string;
  name: string;
  username: string;
  role: UserRoleType;
  lang: LanguageType;
  csrfToken: string;
}

const randomToken = () => randomBytes(32).toString('base64url');

/** Only this hash is stored, so a leaked database does not contain usable sessions. */
const hashToken = (token: string) => createHash('sha256').update(token).digest();

/**
 * Session lifecycle, independent of how a client carries the token (ADR-012). Cookies and
 * CSRF belong to web-transport.ts; a future mobile client would only add another transport.
 */
export class SessionService {
  constructor(
    private readonly db: Db,
    private readonly settings: SettingsStore,
    private readonly now: Clock
  ) {}

  /** Creates a session and returns its token, which cannot be read back later. */
  async createSession(userId: string): Promise<string> {
    const { sessionIdleMinutes, sessionAbsoluteMinutes } = await this.settings.get();
    const now = this.now();
    await this.db
      .deleteFrom('sessions')
      .where((eb) =>
        eb.or([
          eb('absolute_expires_at', '<=', now),
          eb('last_seen_at', '<=', minutesBefore(now, sessionIdleMinutes)),
        ])
      )
      .execute();

    const token = randomToken();
    await this.db
      .insertInto('sessions')
      .values({
        token_hash: hashToken(token),
        user_id: userId,
        csrf_token: randomToken(),
        created_at: now,
        last_seen_at: now,
        absolute_expires_at: minutesBefore(now, -sessionAbsoluteMinutes),
      })
      .execute();
    return token;
  }

  /**
   * Returns the active user behind a token and extends the idle timeout, or undefined when
   * the session is unknown or expired or the user is inactive. Role and state are read from
   * the database every time, so changes apply on the next request.
   */
  async resolveRequestUser(token: string): Promise<RequestUser | undefined> {
    const { sessionIdleMinutes } = await this.settings.get();
    const now = this.now();
    return this.db
      .updateTable('sessions as s')
      .from('users as u')
      .set({ last_seen_at: now })
      .whereRef('u.id', '=', 's.user_id')
      .where('s.token_hash', '=', hashToken(token))
      .where('s.absolute_expires_at', '>', now)
      .where('s.last_seen_at', '>', minutesBefore(now, sessionIdleMinutes))
      .where('u.state', '=', 'active')
      .returning([
        'u.id',
        'u.name',
        'u.username',
        'u.role',
        'u.preferred_lang as lang',
        's.csrf_token as csrfToken',
      ])
      .executeTakeFirst();
  }

  async revokeSession(token: string): Promise<void> {
    await this.db.deleteFrom('sessions').where('token_hash', '=', hashToken(token)).execute();
  }

  /** Pass the transaction that deactivates the user or resets the password (TASK-006). */
  async revokeAllUserSessions(userId: string, executor: Db | Trx = this.db): Promise<void> {
    await executor.deleteFrom('sessions').where('user_id', '=', userId).execute();
  }
}

function minutesBefore(date: Date, minutes: number): Date {
  return new Date(date.getTime() - minutes * 60_000);
}
