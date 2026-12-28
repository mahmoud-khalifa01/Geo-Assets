import { Pool } from 'pg';
import { config } from '../../config.js';
import { createDatabase, type Db } from '../database.js';
import {
  dropDatabaseIfExists,
  ensureExtensions,
  ensureRolesAndDatabase,
  withDatabase,
} from '../roles.js';

export interface TestDatabase {
  migrator: Pool;
  /** Raw connection as the runtime role, for SQL the typed builder would reject. */
  app: Pool;
  db: Db;
  drop(): Promise<void>;
}

async function waitForDisconnect(server: Pool, databaseName: string): Promise<void> {
  for (let attempt = 0; attempt < 100; attempt += 1) {
    const open = await server.query('select 1 from pg_stat_activity where datname = $1', [
      databaseName,
    ]);
    if (open.rowCount === 0) return;
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
}

/** Creates an empty, disposable database (no migrations applied) on the DATABASE_ADMIN_URL server. */
export async function createTestDatabase(label: string): Promise<TestDatabase> {
  const name = `geo_assets_test_${label}_${process.pid}`;
  const adminUrl = withDatabase(config.databaseAdminUrl, name);
  const roleUrl = (role: string, password: string): string => {
    const url = new URL(adminUrl);
    url.username = role;
    url.password = encodeURIComponent(password);
    return url.toString();
  };

  const server = new Pool({ connectionString: config.databaseAdminUrl });
  await ensureRolesAndDatabase(server, {
    migratorPassword: config.pgMigratorPassword,
    appPassword: config.pgAppPassword,
    databaseName: name,
  });
  const targetAdmin = new Pool({ connectionString: adminUrl });
  await ensureExtensions(targetAdmin);
  await targetAdmin.end();

  const migrator = new Pool({
    connectionString: roleUrl('ga_migrator', config.pgMigratorPassword),
  });
  const app = new Pool({ connectionString: roleUrl('ga_app', config.pgAppPassword) });
  const db = createDatabase(roleUrl('ga_app', config.pgAppPassword));

  return {
    migrator,
    app,
    db,
    async drop() {
      await Promise.all([db.destroy(), app.end(), migrator.end()]);
      // pool.end() can resolve before the server sees the connections close. Killing one that
      // is still closing raises an uncaught error, so wait until they are gone.
      await waitForDisconnect(server, name);
      await dropDatabaseIfExists(server, name);
      await server.end();
    },
  };
}
