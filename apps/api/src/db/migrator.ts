import { createHash } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Pool, PoolClient } from 'pg';

export interface Migration {
  name: string;
  sql: string;
  checksum: string;
}

export interface RunMigrationsOptions {
  migrationsDir?: string;
  onApplied?: (name: string) => void;
}

export function defaultMigrationsDir(): string {
  return fileURLToPath(new URL('../../migrations', import.meta.url));
}

export async function loadMigrations(migrationsDir = defaultMigrationsDir()): Promise<Migration[]> {
  const entries = await readdir(migrationsDir, { withFileTypes: true });
  const files = entries
    .filter((entry) => entry.isFile() && entry.name.endsWith('.sql'))
    .map((entry) => entry.name)
    .sort();

  const migrations: Migration[] = [];
  for (const name of files) {
    // Normalise line endings so Windows (CRLF) and Linux checkouts share one checksum.
    const raw = await readFile(path.join(migrationsDir, name), 'utf8');
    const sql = raw.replace(/\r\n/g, '\n');
    migrations.push({
      name,
      sql,
      checksum: createHash('sha256').update(sql, 'utf8').digest('hex'),
    });
  }
  return migrations;
}

async function ensureMigrationsTable(client: PoolClient): Promise<void> {
  await client.query(`
    create table if not exists schema_migrations (
      name        text primary key,
      checksum    text not null,
      applied_at  timestamptz not null default now()
    )
  `);
}

/**
 * Forward-only migration runner.
 * Applies pending .sql files in filename order, each in its own transaction, and
 * rejects edits to already-applied files by checksum. Returns newly applied names.
 */
export async function runMigrations(
  pool: Pool,
  options: RunMigrationsOptions = {}
): Promise<string[]> {
  const migrations = await loadMigrations(options.migrationsDir);
  const client = await pool.connect();
  const appliedNow: string[] = [];

  try {
    await ensureMigrationsTable(client);

    const existing = await client.query<{ name: string; checksum: string }>(
      'select name, checksum from schema_migrations'
    );
    const applied = new Map(existing.rows.map((row) => [row.name, row.checksum]));

    for (const migration of migrations) {
      const previousChecksum = applied.get(migration.name);
      if (previousChecksum !== undefined) {
        if (previousChecksum !== migration.checksum) {
          throw new Error(
            `Migration ${migration.name} was modified after being applied (checksum mismatch)`
          );
        }
        continue;
      }

      await client.query('begin');
      try {
        await client.query(migration.sql);
        await client.query('insert into schema_migrations (name, checksum) values ($1, $2)', [
          migration.name,
          migration.checksum,
        ]);
        await client.query('commit');
      } catch (error) {
        await client.query('rollback');
        throw new Error(`Migration ${migration.name} failed: ${(error as Error).message}`, {
          cause: error,
        });
      }

      appliedNow.push(migration.name);
      options.onApplied?.(migration.name);
    }
  } finally {
    client.release();
  }

  return appliedNow;
}

/**
 * Test-fixture helper: drops everything ga_migrator owns so migrations can be re-applied.
 * Extensions belong to the superuser and stay installed, because ga_migrator could not
 * recreate PostGIS. Only intended for disposable/local/test databases.
 */
export async function resetSchema(migratorPool: Pool): Promise<void> {
  await migratorPool.query('drop owned by current_user cascade');
}
