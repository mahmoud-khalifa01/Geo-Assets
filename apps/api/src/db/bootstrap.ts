import argon2 from 'argon2';
import type { Pool } from 'pg';
import { passwordSchema, usernameSchema } from '@geo-assets/shared';

/** Argon2id parameters required by NFR-SEC-002: 19 MiB, 2 iterations, parallelism 1. */
export const ARGON2_OPTIONS = {
  type: argon2.argon2id,
  memoryCost: 19456,
  timeCost: 2,
  parallelism: 1,
} as const;

export const BOOTSTRAP_CATEGORIES = [
  { nameAr: 'أعمدة الإنارة', nameEn: 'Light poles' },
  { nameAr: 'أشجار', nameEn: 'Trees' },
  { nameAr: 'لوحات إرشادية', nameEn: 'Signs' },
] as const;

const ALLOWED_BOOTSTRAP_ENVS = ['local', 'demo', 'test'] as const;

export interface BootstrapOptions {
  username: string;
  password: string;
  name?: string;
  env?: string;
}

export interface BootstrapResult {
  adminId: string;
  adminCreated: boolean;
  categoriesCreated: number;
}

export function assertBootstrapAllowed(env: string): void {
  if (!(ALLOWED_BOOTSTRAP_ENVS as readonly string[]).includes(env)) {
    throw new Error(
      `Bootstrap is only allowed for APP_ENV local/demo/test (got "${env}"); refusing to run`
    );
  }
}

/**
 * Idempotent bootstrap:
 * - creates the initial Admin from explicit env-provided credentials (never a default password);
 * - creates the three initial bilingual categories only when the table is empty.
 */
export async function bootstrap(pool: Pool, options: BootstrapOptions): Promise<BootstrapResult> {
  const env = options.env ?? process.env.APP_ENV ?? 'demo';
  assertBootstrapAllowed(env);

  if (!options.password) {
    throw new Error('BOOTSTRAP_ADMIN_PASSWORD is required (no default password)');
  }

  const username = usernameSchema.parse(options.username);
  const password = passwordSchema.parse(options.password);
  const name = (options.name ?? 'System Administrator').trim();
  if (name.length < 1 || name.length > 100) {
    throw new Error('BOOTSTRAP_ADMIN_NAME must be 1-100 characters');
  }

  const passwordHash = await argon2.hash(password, ARGON2_OPTIONS);
  const client = await pool.connect();

  try {
    await client.query('begin');

    const existingAdmin = await client.query<{ id: string }>(
      'select id from users where username = $1',
      [username]
    );

    let adminId: string;
    let adminCreated = false;
    if ((existingAdmin.rowCount ?? 0) === 0) {
      const inserted = await client.query<{ id: string }>(
        `insert into users (name, username, password_hash, role, state)
         values ($1, $2, $3, 'admin', 'active')
         returning id`,
        [name, username, passwordHash]
      );
      adminId = inserted.rows[0].id;
      adminCreated = true;
    } else {
      adminId = existingAdmin.rows[0].id;
    }

    const categoryCount = await client.query<{ count: number }>(
      'select count(*)::int as count from categories'
    );
    let categoriesCreated = 0;
    if (categoryCount.rows[0].count === 0) {
      for (const category of BOOTSTRAP_CATEGORIES) {
        await client.query(
          `insert into categories (name_ar, name_en, state, created_by, updated_by)
           values ($1, $2, 'active', $3, $3)`,
          [category.nameAr, category.nameEn, adminId]
        );
        categoriesCreated += 1;
      }
    }

    await client.query('commit');
    return { adminId, adminCreated, categoriesCreated };
  } catch (error) {
    await client.query('rollback');
    throw error;
  } finally {
    client.release();
  }
}
