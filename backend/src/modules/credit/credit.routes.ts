import { z } from 'zod';
import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import { creditAdjustSchema, creditLimitSchema, creditPaymentSchema, idSchema } from '@pos/shared/schemas';
import { currentStaff, requireRole } from '../../plugins/auth.ts';
import { requireFeature } from '../orders/orders.service.ts';
import { creditService as service } from './credit.service.ts';

const byId = z.object({ id: idSchema });
const managerOnly = { preHandler: requireRole('manager') };

/** Udhar accounts. Mounted at /credit. All routes need features.creditUdhar. */
export const creditRoutes: FastifyPluginAsyncZod = async (app) => {
  app.addHook('preHandler', requireRole('manager', 'cashier'));
  app.addHook('preHandler', async () => requireFeature('creditUdhar'));

  app.get('/customers', () => service.accounts());
  app.get('/customers/:id', { schema: { params: byId, querystring: z.object({ limit: z.coerce.number().int().min(1).max(500).default(100) }) } }, (req) =>
    service.ledger(req.params.id, req.query.limit),
  );
  /** The customer pays back some of their udhar. */
  app.post('/customers/:id/payments', { schema: { params: byId, body: creditPaymentSchema } }, (req) =>
    service.receive(req.params.id, req.body, currentStaff(req)),
  );
  app.post('/customers/:id/limit', { ...managerOnly, schema: { params: byId, body: creditLimitSchema } }, (req) =>
    service.setLimit(req.params.id, req.body.creditLimit),
  );
  app.post('/customers/:id/adjust', { ...managerOnly, schema: { params: byId, body: creditAdjustSchema } }, (req) =>
    service.adjust(req.params.id, req.body, currentStaff(req)),
  );
};
