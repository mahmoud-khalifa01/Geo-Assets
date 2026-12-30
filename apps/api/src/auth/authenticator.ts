import { createHmac } from 'node:crypto';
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

const UNKNOWN_LOGIN_DAYS = 7;
const MAX_UNKNOWN_LOGINS = 10_000;

const secondsUntil = (end: Date, now: Date) =>
  Math.max(1, Math.ceil((end.getTime() - now.getTime()) / 1000));

export class PasswordAuthenticator implements Authenticator<PasswordCredentials> {
  /** Verified for unknown usernames so they take as long as a wrong password. */
  private readonly dummyHash = hashPassword('no-account-uses-this-hash');

  constructor(
    private readonly db: Db,
    private readonly settings: SettingsStore,
    private readonly now: Clock,
    /** Key for the hashes of unknown names; it must not be in the database. */
    private readonly secret: string
  ) {}

  async authenticate({ username, password }: PasswordCredentials): Promise<AuthenticationResult> {
    const normalized = username.trim().toLowerCase();
    // A name that breaks the username rules cannot exist, so do not query for it.
    const isPossible = usernameSchema.safeParse(normalized).success;
    const usernameHash = createHmac('sha256', this.secret).update(normalized).digest('hex');
    // Both, whether or not the account exists, so that the answer takes equally long.
    const [user, unknown] = await Promise.all([
      isPossible
        ? this.db
            .selectFrom('users')
            .select(['id', 'password_hash', 'state', 'locked_until'])
            .where('username', '=', normalized)
            .executeTakeFirst()
        : undefined,
      this.db
        .selectFrom('unknown_logins')
        .select('locked_until')
        .where('username_hash', '=', usernameHash)
        .executeTakeFirst(),
    ]);
    if (!user) return this.rejectUnknown(usernameHash, unknown?.locked_until ?? null, password);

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
    if (accepted.numUpdatedRows === 1n) return { ok: true, userId: user.id };

    // Locked meanwhile: the same answer as for a wrong password, or it would confirm this one.
    const current = await this.db
      .selectFrom('users')
      .select('locked_until')
      .where('id', '=', user.id)
      .executeTakeFirst();
    return current?.locked_until && current.locked_until > now
      ? {
          ok: false,
          reason: 'locked_account',
          userId: user.id,
          retryAfterSeconds: secondsUntil(current.locked_until, now),
        }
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
  private async rejectUnknown(
    usernameHash: string,
    lockedBefore: Date | null,
    password: string
  ): Promise<AuthenticationResult> {
    const now = this.now();
    const rejected = (lockedUntil: Date | null, lockedNow = false): AuthenticationResult => ({
      ok: false,
      reason: 'unknown_username',
      ...(lockedUntil && { retryAfterSeconds: secondsUntil(lockedUntil, now) }),
      ...(lockedNow && { lockedNow }),
    });

    if (lockedBefore && lockedBefore > now) return rejected(lockedBefore);

    const { lockAfterFailures, lockMinutes } = await this.settings.get();
    await verifyPassword(await this.dummyHash, password);

    // One statement, like `recordFailure`: parallel attempts cannot skip the limit.
    const lockEnd = new Date(now.getTime() + lockMinutes * 60_000);
    const failures = sql<number>`case when unknown_logins.locked_until <= ${now} then 1 else unknown_logins.failures + 1 end`;
    const row = await this.db
      .insertInto('unknown_logins')
      .values({
        username_hash: usernameHash,
        failures: 1,
        locked_until: lockAfterFailures === 1 ? lockEnd : null,
        updated_at: now,
      })
      .onConflict((conflict) =>
        conflict.column('username_hash').doUpdateSet({
          failures,
          locked_until: sql<Date | null>`case
            when unknown_logins.locked_until > ${now} then unknown_logins.locked_until
            when ${failures} >= ${lockAfterFailures} then ${lockEnd}::timestamptz
          end`,
          updated_at: now,
        })
      )
      .returning(['failures', 'locked_until'])
      .executeTakeFirstOrThrow();
    return rejected(row.locked_until, row.failures === lockAfterFailures);
  }
}

/** Drops the counters of names that nobody has tried for days, and the oldest of too many. */
export async function forgetUnknownLogins(db: Db, now: Date): Promise<void> {
  const oldest = new Date(now.getTime() - UNKNOWN_LOGIN_DAYS * 24 * 60 * 60_000);
  await db.deleteFrom('unknown_logins').where('updated_at', '<', oldest).execute();
  await db
    .deleteFrom('unknown_logins')
    .where('username_hash', 'in', (query) =>
      query
        .selectFrom('unknown_logins')
        .select('username_hash')
        .orderBy('updated_at', 'desc')
        .offset(MAX_UNKNOWN_LOGINS)
    )
    .execute();
}
