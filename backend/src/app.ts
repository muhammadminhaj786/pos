import Fastify, { type FastifyServerOptions } from 'fastify';
import sensible from '@fastify/sensible';
import {
  serializerCompiler,
  validatorCompiler,
  type ZodTypeProvider,
} from 'fastify-type-provider-zod';
import { env as defaultEnv, type Env } from './config/env.ts';
import dbPlugin from './plugins/db.ts';
import securityPlugin from './plugins/security.ts';
import authPlugin from './plugins/auth.ts';
import idempotencyPlugin from './plugins/idempotency.ts';
import errorHandler from './plugins/error-handler.ts';
import { healthRoutes } from './modules/health/health.routes.ts';
import { menuRoutes } from './modules/menu/menu.routes.ts';
import { ordersRoutes } from './modules/orders/orders.routes.ts';
import { staffRoutes } from './modules/staff/staff.routes.ts';
import { customersRoutes } from './modules/customers/customers.routes.ts';
import { reportsRoutes } from './modules/reports/reports.routes.ts';
import { kitchenRoutes } from './modules/kitchen/kitchen.routes.ts';
import { creditRoutes } from './modules/credit/credit.routes.ts';
import { receiptsRoutes } from './modules/receipts/receipts.routes.ts';
import { tablesRoutes } from './modules/tables/tables.routes.ts';
import { fiscalRoutes } from './modules/fiscal/fiscal.routes.ts';
import { fiscalService } from './modules/fiscal/fiscal.service.ts';

/**
 * App factory — builds a configured Fastify instance without listening.
 * Tests call this directly and use `app.inject()`; server.ts adds `listen()`.
 */
export async function buildApp(env: Env = defaultEnv, opts: FastifyServerOptions = {}) {
  const app = Fastify({
    logger:
      env.NODE_ENV === 'development'
        ? { level: env.LOG_LEVEL, transport: { target: 'pino-pretty' } }
        : { level: env.LOG_LEVEL },
    // In-memory MongoDB may download its binary (~80 MB) on first run — give it time.
    // A hosted database far from the server (Vercel to Atlas) can take more than 10 s to connect and
    // check its indexes on a cold start, longer still the first time it fills in the demo data.
    pluginTimeout: env.USE_MEMORY_DB ? 180_000 : 30_000,
    ...opts,
  }).withTypeProvider<ZodTypeProvider>();

  app.setValidatorCompiler(validatorCompiler);
  app.setSerializerCompiler(serializerCompiler);

  // Cross-cutting plugins
  await app.register(sensible);
  await app.register(securityPlugin, { corsOrigins: env.CORS_ORIGINS });
  await app.register(errorHandler);
  await app.register(dbPlugin, { uri: env.MONGODB_URI, inMemory: env.USE_MEMORY_DB, seedDemo: env.SEED_DEMO_DATA });
  await app.register(authPlugin, { secret: env.SESSION_SECRET });
  await app.register(idempotencyPlugin);

  // Feature modules (versioned API)
  await app.register(healthRoutes);
  await app.register(
    async (v1) => {
      await v1.register(menuRoutes, { prefix: '/menu' });
      await v1.register(ordersRoutes, { prefix: '/orders' });
      await v1.register(tablesRoutes, { prefix: '/tables' });
      await v1.register(customersRoutes, { prefix: '/customers' });
      await v1.register(reportsRoutes, { prefix: '/reports' });
      await v1.register(kitchenRoutes, { prefix: '/kitchen' });
      await v1.register(receiptsRoutes, { prefix: '/orders' });
      await v1.register(creditRoutes, { prefix: '/credit' });
      await v1.register(fiscalRoutes, { prefix: '/fiscal' });
      await v1.register(staffRoutes, { prefix: '/staff', secret: env.SESSION_SECRET, hours: env.SESSION_HOURS });
    },
    { prefix: '/api/v1' },
  );

  // Tax reporting: stop at startup if it is on but not set up, and resend failed invoices every 5 minutes.
  if (fiscalService.enabled()) {
    fiscalService.checkSetup();
    if (env.NODE_ENV !== 'test') {
      const timer = setInterval(() => {
        fiscalService.retryDue().catch((e: unknown) => app.log.warn({ err: e }, 'tax invoice retry failed'));
      }, 5 * 60_000);
      timer.unref();
      app.addHook('onClose', async () => clearInterval(timer));
    }
  }

  return app;
}
