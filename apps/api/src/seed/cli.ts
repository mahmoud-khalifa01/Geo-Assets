import { randomInt } from 'node:crypto';
import { parseArgs } from 'node:util';
import { Pool } from 'pg';
import { config } from '../config.js';
import { createDatabase } from '../db/database.js';
import { createStorage } from '../storage/index.js';
import { DEFAULT_ASSET_COUNT, DEMO_USERS, resetDemo, seedDemo } from './seed.js';

const USAGE = `Usage:
  seed  [--count ${DEFAULT_ASSET_COUNT}] [--seed 1]   fill an empty demo database
  reset --confirm                 remove the seeded data only`;

const LETTERS = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ';
const DIGITS = '23456789';

function generatePassword(): string {
  const pick = (from: string) => from[randomInt(from.length)];
  return Array.from({ length: 16 }, (_, i) => pick(i % 4 === 3 ? DIGITS : LETTERS)).join('');
}

async function main(): Promise<void> {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      count: { type: 'string' },
      seed: { type: 'string' },
      confirm: { type: 'boolean' },
    },
  });
  const [command] = positionals;
  // Read directly: `config.env` falls back to a default, and the seed must not.
  const env = process.env.APP_ENV;
  const startedAt = Date.now();
  const pool = new Pool({ connectionString: config.migratorDatabaseUrl });
  const db = createDatabase(config.migratorDatabaseUrl);
  try {
    if (command === 'seed') {
      const generated: string[] = [];
      const passwordFor = (username: string, variable: string) => {
        const given = process.env[variable];
        if (given) return given;
        const password = generatePassword();
        generated.push(`  ${username}  ${password}`);
        return password;
      };
      const result = await seedDemo(pool, db, {
        env,
        passwords: {
          'demo.admin': passwordFor(DEMO_USERS[0].username, 'DEMO_ADMIN_PASSWORD'),
          'demo.viewer': passwordFor(DEMO_USERS[1].username, 'DEMO_VIEWER_PASSWORD'),
        },
        ...(values.count && { count: Number(values.count) }),
        ...(values.seed && { seed: Number(values.seed) }),
      });
      console.log(JSON.stringify({ env, ...result, durationMs: Date.now() - startedAt }));
      if (generated.length > 0) {
        console.log(`Generated passwords, shown once and not stored:\n${generated.join('\n')}`);
      }
    } else if (command === 'reset') {
      if (!values.confirm) {
        throw new Error('reset deletes the seeded assets and accounts; add --confirm to run it');
      }
      const { imageKeys, ...result } = await resetDemo(pool, { env });
      if (imageKeys.length > 0) {
        const storage = createStorage(config, db);
        await Promise.allSettled(imageKeys.map((key) => storage.delete(key)));
      }
      console.log(JSON.stringify({ env, ...result, durationMs: Date.now() - startedAt }));
    } else {
      throw new Error(USAGE);
    }
  } finally {
    await Promise.all([pool.end(), db.destroy()]);
  }
}

main().catch((error: Error) => {
  console.error(error.message);
  process.exit(1);
});
