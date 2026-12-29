import { config } from './config.js';
import { createDatabase } from './db/database.js';
import { buildApp } from './index.js';

async function main(): Promise<void> {
  const db = createDatabase(config.databaseUrl, (err) =>
    app.log.error({ err }, 'idle database connection failed')
  );
  const app = await buildApp({ config, db });

  let closing = false;
  const shutdown = async (exitCode: number): Promise<void> => {
    if (closing) return;
    closing = true;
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
  } catch (err) {
    app.log.fatal({ err }, 'API failed to start');
    await shutdown(1);
  }
}

void main();
