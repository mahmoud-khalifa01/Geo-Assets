import 'dotenv/config';
import { Pool } from 'pg';
import { config } from '../config.js';
import { ensureExtensions, ensureRolesAndDatabase, withDatabase } from './roles.js';

async function main(): Promise<void> {
  const admin = new Pool({ connectionString: config.databaseAdminUrl });
  try {
    const result = await ensureRolesAndDatabase(admin, {
      migratorPassword: config.pgMigratorPassword,
      appPassword: config.pgAppPassword,
      databaseName: config.pgDatabase,
    });
    const targetAdmin = new Pool({
      connectionString: withDatabase(config.databaseAdminUrl, config.pgDatabase),
    });
    try {
      await ensureExtensions(targetAdmin);
    } finally {
      await targetAdmin.end();
    }
    console.log(
      `Database environment ready: ${config.pgDatabase} (${result.createdDatabase ? 'created' : 'existing'})`
    );
  } finally {
    await admin.end();
  }
}

main().catch((error) => {
  console.error('Database init failed:', (error as Error).message);
  process.exit(1);
});
