import { buildApp } from './app.ts';
import { env } from './config/env.ts';
import { posConfig } from '@pos/shared/config';

const app = await buildApp(env);
app.log.info(`Restaurant: ${posConfig.restaurant.name.en} · languages: ${posConfig.languages.enabled.join(', ')}`);

// Graceful shutdown: finish in-flight requests, close DB pool.
for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, async () => {
    app.log.info(`${signal} received, shutting down`);
    await app.close();
    process.exit(0);
  });
}

try {
  await app.listen({ port: env.PORT, host: env.HOST });
} catch (err) {
  app.log.error(err);
  process.exit(1);
}
