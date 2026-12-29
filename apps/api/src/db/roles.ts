import type { Pool } from 'pg';

const MIGRATOR_ROLE = 'ga_migrator';
const APP_ROLE = 'ga_app';
const REQUIRED_EXTENSIONS = ['postgis', 'pg_trgm', 'pgcrypto'] as const;

export interface RoleSetupOptions {
  migratorPassword: string;
  appPassword: string;
  databaseName: string;
}

function quoteLiteral(value: string): string {
  return `'${value.replace(/'/g, "''")}'`;
}

function quoteIdentifier(value: string): string {
  return `"${value.replace(/"/g, '""')}"`;
}

async function roleExists(admin: Pool, role: string): Promise<boolean> {
  const result = await admin.query('select 1 from pg_roles where rolname = $1', [role]);
  return (result.rowCount ?? 0) > 0;
}

async function upsertRole(admin: Pool, role: string, password: string): Promise<void> {
  const exists = await roleExists(admin, role);
  const passwordSql = quoteLiteral(password);
  if (exists) {
    await admin.query(`alter role ${role} with login password ${passwordSql}`);
  } else {
    await admin.query(`create role ${role} login password ${passwordSql}`);
  }
}

async function databaseExists(admin: Pool, databaseName: string): Promise<boolean> {
  const result = await admin.query('select 1 from pg_database where datname = $1', [databaseName]);
  return (result.rowCount ?? 0) > 0;
}

/**
 * Local/test environment setup: creates ga_migrator / ga_app roles and the target
 * database owned by ga_migrator. Run with a superuser connection (DATABASE_ADMIN_URL).
 */
export async function ensureRolesAndDatabase(
  admin: Pool,
  options: RoleSetupOptions
): Promise<{ createdDatabase: boolean }> {
  await upsertRole(admin, MIGRATOR_ROLE, options.migratorPassword);
  await upsertRole(admin, APP_ROLE, options.appPassword);

  // A hosted database's owner is no superuser, and may only hand objects to its own roles.
  const { rows } = await admin.query<{ rolsuper: boolean }>(
    'select rolsuper from pg_roles where rolname = current_user'
  );
  if (!rows[0].rolsuper) await admin.query(`grant ${MIGRATOR_ROLE} to current_user`);

  let createdDatabase = false;
  if (!(await databaseExists(admin, options.databaseName))) {
    await admin.query(
      `create database ${quoteIdentifier(options.databaseName)} owner ${MIGRATOR_ROLE}`
    );
    createdDatabase = true;
  } else {
    await admin.query(
      `alter database ${quoteIdentifier(options.databaseName)} owner to ${MIGRATOR_ROLE}`
    );
  }

  return { createdDatabase };
}

/**
 * Installs the required extensions in the target database. PostGIS is not a trusted
 * extension, so only a superuser can create it; ga_migrator then finds it in place.
 * `targetAdmin` must be a superuser connection to the target database itself.
 */
export async function ensureExtensions(targetAdmin: Pool): Promise<void> {
  for (const extension of REQUIRED_EXTENSIONS) {
    await targetAdmin.query(`create extension if not exists ${extension}`);
  }
}

/** Returns the same connection URL pointed at another database on that server. */
export function withDatabase(connectionUrl: string, databaseName: string): string {
  const url = new URL(connectionUrl);
  url.pathname = `/${encodeURIComponent(databaseName)}`;
  return url.toString();
}

export async function dropDatabaseIfExists(admin: Pool, databaseName: string): Promise<void> {
  await admin.query(
    `select pg_terminate_backend(pid)
       from pg_stat_activity
      where datname = $1 and pid <> pg_backend_pid()`,
    [databaseName]
  );
  await admin.query(`drop database if exists ${quoteIdentifier(databaseName)}`);
}
