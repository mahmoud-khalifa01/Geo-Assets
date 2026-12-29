import { Kysely, PostgresDialect, sql, type Transaction } from 'kysely';
import { Pool } from 'pg';
import type { Database } from './types.js';

export type Db = Kysely<Database>;
export type Trx = Transaction<Database>;

export function createDatabase(
  connectionString: string,
  onIdleError: (error: Error) => void = () => {}
): Db {
  // Ten seconds: a serverless demo database first has to wake up.
  const pool = new Pool({ connectionString, max: 10, connectionTimeoutMillis: 10_000 });
  // Without a listener, losing an idle connection (e.g. a database restart) ends the process.
  pool.on('error', onIdleError);
  return new Kysely<Database>({ dialect: new PostgresDialect({ pool }) });
}

/** Runs `work` in one transaction: commits when it resolves, rolls back when it throws. */
export function inTransaction<T>(db: Db, work: (trx: Trx) => Promise<T>): Promise<T> {
  return db.transaction().execute(work);
}

export async function pingDatabase(db: Db): Promise<void> {
  await sql`select 1`.execute(db);
}
