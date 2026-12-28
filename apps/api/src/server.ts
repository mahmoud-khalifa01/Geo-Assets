import { buildApp } from './index.js';
import { config } from './config.js';

buildApp()
  .then((app) => {
    app.listen({ port: config.apiPort, host: '0.0.0.0' }, (err, address) => {
      if (err) {
        app.log.error(err);
        process.exit(1);
      }
      console.log(`GeoAssets API listening at ${address}`);
    });
  })
  .catch((err) => {
    console.error('Failed to start API:', err);
    process.exit(1);
  });
