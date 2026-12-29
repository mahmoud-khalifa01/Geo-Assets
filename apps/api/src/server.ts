import { config } from './config.js';
import { createDatabase } from './db/database.js';
import { buildApp } from './index.js';
import { createStorage } from './storage/index.js';

const CLEANUP_INTERVAL_MS = 10 * 60 * 1000;

async function main(): Promise<void> {
  const db = createDatabase(config.databaseUrl, (err) =>
    app.log.error({ err }, 'idle database connection failed')
  );
  const app = await buildApp({
    config,
    db,
    storage: createStorage(config, db),
  });

  const cleanupExpiredUploads = async (): Promise<void> => {
    try {
      const removed = await app.uploads.cleanupExpiredStaged();
      if (removed > 0) app.log.info({ removed }, 'expired staged uploads cleaned');
    } catch (err) {
      app.log.error({ err }, 'staged upload cleanup failed');
    }
  };

  let cleanupTimer: NodeJS.Timeout | undefined;
  let closing = false;
  const shutdown = async (exitCode: number): Promise<void> => {
    if (closing) return;
    closing = true;
    if (cleanupTimer) clearInterval(cleanupTimer);
    // Stops accepting connections and waits for requests in progress.
    await app.close();
    await db.destroy();
    process.exitCode = exitCode;
  };

  for (const signal of ['SIGTERM', 'SIGINT'] as const) {
    process.on(signal, () => {
      app.log.info({ signal }, 'shutting down');
      void shutdown(0);
    });
  }

  try {
    // Fail at startup, not on the first request, when settings are missing or invalid.
    await app.settings.get();
    await app.listen({ port: config.apiPort, host: '0.0.0.0' });
    await cleanupExpiredUploads();
    cleanupTimer = setInterval(() => void cleanupExpiredUploads(), CLEANUP_INTERVAL_MS);
    cleanupTimer.unref();
  } catch (err) {
    app.log.fatal({ err }, 'API failed to start');
    await shutdown(1);
  }
}

void main();
