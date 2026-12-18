import { z } from 'zod';
import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import { idSchema } from '@pos/shared/schemas';
import { requireRole } from '../../plugins/auth.ts';
import { requireFeature } from '../orders/orders.service.ts';
import { fiscalService as service } from './fiscal.service.ts';

/** Tax authority invoices. Mounted at /fiscal. Manager only, needs features.taxIntegration. */
export const fiscalRoutes: FastifyPluginAsyncZod = async (app) => {
  app.addHook('preHandler', requireRole('manager'));
  app.addHook('preHandler', async () => requireFeature('taxIntegration'));

  /** Paid bills the authority has not accepted yet. */
  app.get('/unsent', () => service.unsent());
  app.post('/orders/:id/retry', { schema: { params: z.object({ id: idSchema }) } }, (req) => service.retry(req.params.id));
};
