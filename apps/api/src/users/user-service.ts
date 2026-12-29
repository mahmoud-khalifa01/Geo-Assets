import {
  ErrorCode,
  HttpStatus,
  type ErrorCodeType,
  type UserCreate,
  type UserPatch,
  type UserQuery,
} from '@geo-assets/shared';
import { CLEARED_LOCKOUT } from '../auth/authenticator.js';
import { hashPassword } from '../auth/password.js';
import type { SessionService } from '../auth/session-service.js';
import type { Clock } from '../clock.js';
import { inTransaction, type Db } from '../db/database.js';
import { containsPattern, violatesUnique } from '../db/query-helpers.js';
import { AppError } from '../http/app-error.js';

/** The `User` schema of the contract; the password hash is never selected. */
const USER_COLUMNS = [
  'id',
  'name',
  'username',
  'role',
  'state',
  'last_sign_in_at as lastSignInAt',
  'created_at as createdAt',
  'updated_at as updatedAt',
] as const;

const conflict = (code: ErrorCodeType) => new AppError(HttpStatus.Conflict, code);
const notFound = () => new AppError(HttpStatus.NotFound, ErrorCode.NOT_FOUND);

async function rejectTakenUsername<T>(work: Promise<T>): Promise<T> {
  try {
    return await work;
  } catch (error) {
    throw violatesUnique(error, 'users_username_key') ? conflict(ErrorCode.USERNAME_TAKEN) : error;
  }
}

export class UserService {
  constructor(
    private readonly db: Db,
    private readonly sessions: SessionService,
    private readonly now: Clock
  ) {}

  async list({ q, role, state, page, pageSize }: UserQuery) {
    let filtered = this.db.selectFrom('users');
    if (q) {
      const pattern = containsPattern(q);
      filtered = filtered.where((eb) =>
        eb.or([eb('name', 'ilike', pattern), eb('username', 'ilike', pattern)])
      );
    }
    if (role) filtered = filtered.where('role', '=', role);
    if (state) filtered = filtered.where('state', '=', state);

    const [items, { total }] = await Promise.all([
      filtered
        .select(USER_COLUMNS)
        .orderBy('name')
        .orderBy('id')
        .limit(pageSize)
        .offset((page - 1) * pageSize)
        .execute(),
      filtered
        .select((eb) => eb.cast<number>(eb.fn.countAll(), 'integer').as('total'))
        .executeTakeFirstOrThrow(),
    ]);
    return { items, page, pageSize, total, totalPages: Math.ceil(total / pageSize) };
  }

  async create(actorId: string, { password, ...values }: UserCreate) {
    const now = this.now();
    return rejectTakenUsername(
      this.db
        .insertInto('users')
        .values({
          ...values,
          password_hash: await hashPassword(password),
          created_at: now,
          created_by: actorId,
          updated_at: now,
          updated_by: actorId,
        })
        .returning(USER_COLUMNS)
        .executeTakeFirstOrThrow()
    );
  }

  /** Returns the updated user and the values before the change. */
  async update(actorId: string, id: string, patch: UserPatch) {
    const work = inTransaction(this.db, async (trx) => {
      // Locking every active Admin makes concurrent removals take turns, so the second one
      // sees the result of the first. Always lock them before the target to avoid deadlocks.
      const mayRemoveAdmin = patch.role === 'viewer' || patch.state === 'inactive';
      const activeAdmins = mayRemoveAdmin
        ? await trx
            .selectFrom('users')
            .select('id')
            .where('role', '=', 'admin')
            .where('state', '=', 'active')
            .orderBy('id')
            .forUpdate()
            .execute()
        : [];

      const before = await trx
        .selectFrom('users')
        .select(['role', 'state'])
        .where('id', '=', id)
        .forUpdate()
        .executeTakeFirst();
      if (!before) throw notFound();

      const role = patch.role ?? before.role;
      const state = patch.state ?? before.state;
      if (id === actorId && role !== before.role) {
        throw conflict(ErrorCode.SELF_ROLE_CHANGE_FORBIDDEN);
      }
      if (id === actorId && state === 'inactive') {
        throw conflict(ErrorCode.SELF_DEACTIVATION_FORBIDDEN);
      }
      const staysActiveAdmin = role === 'admin' && state === 'active';
      if (!staysActiveAdmin && activeAdmins.length === 1 && activeAdmins[0].id === id) {
        throw conflict(ErrorCode.LAST_ADMIN);
      }

      const user = await trx
        .updateTable('users')
        .set({
          ...patch,
          // Failed attempts made while the account was off must not block its return.
          ...(state === 'active' && before.state === 'inactive' && CLEARED_LOCKOUT),
          updated_at: this.now(),
          updated_by: actorId,
        })
        .where('id', '=', id)
        .returning(USER_COLUMNS)
        .executeTakeFirstOrThrow();
      if (state === 'inactive') {
        await this.sessions.revokeAllUserSessions(id, trx);
      }
      return { user, before };
    });
    return rejectTakenUsername(work);
  }

  /** Sets a new password, lifts any lockout and signs the user out everywhere. */
  async resetPassword(actorId: string, id: string, password: string): Promise<void> {
    const passwordHash = await hashPassword(password);
    await inTransaction(this.db, async (trx) => {
      const result = await trx
        .updateTable('users')
        .set({
          ...CLEARED_LOCKOUT,
          password_hash: passwordHash,
          updated_at: this.now(),
          updated_by: actorId,
        })
        .where('id', '=', id)
        .executeTakeFirst();
      if (result.numUpdatedRows === 0n) throw notFound();
      await this.sessions.revokeAllUserSessions(id, trx);
    });
  }
}
