import 'dotenv/config';
import { Pool } from 'pg';
import { config } from '../config.js';
import { bootstrap } from './bootstrap.js';

async function main(): Promise<void> {
  const username = process.env.BOOTSTRAP_ADMIN_USERNAME;
  const password = process.env.BOOTSTRAP_ADMIN_PASSWORD;
  if (!username) {
    throw new Error('BOOTSTRAP_ADMIN_USERNAME is required');
  }
  if (!password) {
    throw new Error('BOOTSTRAP_ADMIN_PASSWORD is required (no default password)');
  }

  const pool = new Pool({ connectionString: config.migratorDatabaseUrl });
  try {
    const result = await bootstrap(pool, {
      username,
      password,
      name: process.env.BOOTSTRAP_ADMIN_NAME,
      env: config.env,
    });
    console.log(
      JSON.stringify({
        adminId: result.adminId,
        adminCreated: result.adminCreated,
        categoriesCreated: result.categoriesCreated,
      })
    );
  } finally {
    await pool.end();
  }
}

main().catch((error) => {
  console.error('Bootstrap failed:', (error as Error).message);
  process.exit(1);
});
