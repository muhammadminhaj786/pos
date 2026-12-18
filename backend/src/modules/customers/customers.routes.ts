import { z } from 'zod';
import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import { customerInputSchema, customerSearchSchema, idSchema } from '@pos/shared/schemas';
import { requireStaff } from '../../plugins/auth.ts';
import { customersService as service } from './customers.service.ts';

export const customersRoutes: FastifyPluginAsyncZod = async (app) => {
  app.addHook('preHandler', requireStaff);

  /** ?q=0300 or ?q=Ahmed — for the delivery form's "returning customer" list. */
  app.get('/', { schema: { querystring: customerSearchSchema } }, (req) => service.search(req.query.q));

  app.get('/:id', { schema: { params: z.object({ id: idSchema }) } }, (req) => service.get(req.params.id));

  /** Create, or update the customer with this phone number. */
  app.post('/', { schema: { body: customerInputSchema } }, async (req) => (await service.upsert(req.body)).toJSON());
};
