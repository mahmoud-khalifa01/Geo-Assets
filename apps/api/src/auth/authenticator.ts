import { sql } from 'kysely';
import { usernameSchema } from '@geo-assets/shared';
import type { Clock } from '../clock.js';
import type { Db } from '../db/database.js';
import type { SettingsStore } from '../settings/settings.js';
import { hashPassword, verifyPassword } from './password.js';

export type FailureReason =
  'unknown_username' | 'wrong_password' | 'inactive_account' | 'locked_account';

export type AuthenticationResult =
  | { ok: true; userId: string }
  | {
      ok: false;
      /** For security logs only; clients must not be able to tell the reasons apart. */
      reason: FailureReason;
      userId?: string;
      /** Set while the username is locked. */
      retryAfterSeconds?: number;
      /** True for the attempt that caused the lock. */
      lockedNow?: boolean;
    };

/**
 * Checks who someone is. Extension point only (ADR-005): another sign-in method would
 * implement this interface and reuse the same sessions. Only passwords are in scope.
 */
export interface Authenticator<Credentials> {
  authenticate(credentials: Credentials): Promise<AuthenticationResult>;
}

export interface PasswordCredentials {
  username: string;
  password: string;
}

/** Column values that end a lockout; also used when an Admin resets a password. */
export const CLEARED_LOCKOUT = { failed_login_count: 0, locked_until: null } as const;

const MAX_TRACKED_UNKNOWN_USERNAMES = 10_000;

const secondsUntil = (end: Date, now: Date) =>
  Math.max(1, Math.ceil((end.getTime() - now.getTime()) / 1000));

export class PasswordAuthenticator implements Authenticator<PasswordCredentials> {
  /** Verified for unknown usernames so they take as long as a wrong password. */
  private readonly dummyHash = hashPassword('no-account-uses-this-hash');

  /**
   * Failures for usernames that do not exist. They lock like real accounts; otherwise only
   * real accounts would ever answer 423, which would reveal which usernames exist.
   */
  private readonly unknownUsernames = new Map<string, { failures: number; lockedUntil?: Date }>();

  constructor(
    private readonly db: Db,
    private readonly settings: SettingsStore,
    private readonly now: Clock
  ) {}

  async authenticate({ username, password }: PasswordCredentials): Promise<AuthenticationResult> {
    const normalized = username.trim().toLowerCase();
    // A name that breaks the username rules cannot exist, so do not query for it.
    const user = usernameSchema.safeParse(normalized).success
      ? await this.db
          .selectFrom('users')
          .select(['id', 'password_hash', 'state', 'locked_until'])
          .where('username', '=', normalized)
          .executeTakeFirst()
      : undefined;

    if (!user) {
      return this.rejectUnknown(normalized, password);
    }

    const now = this.now();
    if (user.locked_until && user.locked_until > now) {
      return {
        ok: false,
        reason: 'locked_account',
        userId: user.id,
        retryAfterSeconds: secondsUntil(user.locked_until, now),
      };
    }

    const passwordMatches = await verifyPassword(user.password_hash, password);
    if (!passwordMatches || user.state !== 'active') {
      const lock = await this.recordFailure(user.id);
      const reason = passwordMatches ? 'inactive_account' : 'wrong_password';
      return { ok: false, reason, userId: user.id, ...lock };
    }

    // The conditions repeat the checks above in case the account was locked, deactivated or
    // given a new password while this one was being verified.
    const accepted = await this.db
      .updateTable('users')
      .set({ ...CLEARED_LOCKOUT, last_sign_in_at: now })
      .where('id', '=', user.id)
      .where('state', '=', 'active')
      .where('password_hash', '=', user.password_hash)
      .where((eb) => eb.or([eb('locked_until', 'is', null), eb('locked_until', '<=', now)]))
      .executeTakeFirst();
    return accepted.numUpdatedRows === 1n
      ? { ok: true, userId: user.id }
      : { ok: false, reason: 'wrong_password', userId: user.id };
  }

  /** Counts a failure in one statement, so parallel attempts cannot skip the limit. */
  private async recordFailure(
    userId: string
  ): Promise<{ retryAfterSeconds?: number; lockedNow?: boolean }> {
    const { lockAfterFailures, lockMinutes } = await this.settings.get();
    const now = this.now();
    const lockEnd = new Date(now.getTime() + lockMinutes * 60_000);
    // After a lock has run out, counting starts again from one.
    const failures = sql<number>`case when locked_until <= ${now} then 1 else failed_login_count + 1 end`;
    const row = await this.db
      .updateTable('users')
      .set({
        failed_login_count: failures,
        locked_until: sql<Date | null>`case
          when locked_until > ${now} then locked_until
          when ${failures} >= ${lockAfterFailures} then ${lockEnd}::timestamptz
        end`,
      })
      .where('id', '=', userId)
      .returning(['failed_login_count', 'locked_until'])
      .executeTakeFirstOrThrow();
    if (!row.locked_until) return {};
    return {
      retryAfterSeconds: secondsUntil(row.locked_until, now),
      lockedNow: row.failed_login_count === lockAfterFailures,
    };
  }

  /** Mirrors the behaviour of a real account, including its lockout. */
  private async rejectUnknown(username: string, password: string): Promise<AuthenticationResult> {
    const now = this.now();
    const before = this.unknownUsernames.get(username);
    if (before?.lockedUntil && before.lockedUntil > now) {
      return {
        ok: false,
        reason: 'unknown_username',
        retryAfterSeconds: secondsUntil(before.lockedUntil, now),
      };
    }

    const { lockAfterFailures, lockMinutes } = await this.settings.get();
    await verifyPassword(await this.dummyHash, password);

    // Read again: parallel attempts may have counted, or locked, while the hash was computed.
    const entry = this.unknownUsernames.get(username);
    if (entry?.lockedUntil && entry.lockedUntil > now) {
      return {
        ok: false,
        reason: 'unknown_username',
        retryAfterSeconds: secondsUntil(entry.lockedUntil, now),
      };
    }
    const failures = !entry || entry.lockedUntil ? 1 : entry.failures + 1;
    const lockedUntil =
      failures >= lockAfterFailures ? new Date(now.getTime() + lockMinutes * 60_000) : undefined;
    this.unknownUsernames.delete(username);
    this.unknownUsernames.set(username, { failures, lockedUntil });
    if (this.unknownUsernames.size > MAX_TRACKED_UNKNOWN_USERNAMES) {
      const [oldest] = this.unknownUsernames.keys();
      this.unknownUsernames.delete(oldest);
    }
    return {
      ok: false,
      reason: 'unknown_username',
      ...(lockedUntil && { retryAfterSeconds: secondsUntil(lockedUntil, now), lockedNow: true }),
    };
  }
}
