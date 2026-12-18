import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import { requireRole } from '../../plugins/auth.ts';
import { kitchenService } from './kitchen.service.ts';

export const kitchenRoutes: FastifyPluginAsyncZod = async (app) => {
  /** Dishes to cook, oldest ticket first, and tickets finished in the last few minutes. */
  app.get('/tickets', { preHandler: requireRole('kitchen', 'manager', 'cashier') }, () => kitchenService.tickets());
};
