import 'dotenv/config';
import { Pool } from 'pg';
import { config } from '../config.js';
import { runMigrations } from './migrator.js';

async function main(): Promise<void> {
  const pool = new Pool({ connectionString: config.migratorDatabaseUrl });
  try {
    const applied = await runMigrations(pool, {
      onApplied: (name) => console.log(`Applied migration ${name}`),
    });
    console.log(
      applied.length === 0
        ? 'No pending migrations.'
        : `Migrations complete: ${applied.length} applied.`
    );
  } finally {
    await pool.end();
  }
}

main().catch((error) => {
  console.error('Migration failed:', (error as Error).message);
  process.exit(1);
});
