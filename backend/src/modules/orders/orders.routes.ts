import { z } from 'zod';
import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import { createOrderSchema, idSchema, payOrderSchema } from '@pos/shared/schemas';
import { currentStaff, requireStaff } from '../../plugins/auth.ts';
import { ordersService as service } from './orders.service.ts';

export const ordersRoutes: FastifyPluginAsyncZod = async (app) => {
  // Every order action needs a logged-in staff member, who is recorded on the order.
  app.addHook('preHandler', requireStaff);

  app.post('/', { schema: { body: createOrderSchema } }, async (req, reply) => {
    const order = await service.create(req.body, currentStaff(req).id);
    return reply.status(201).send(order);
  });

  app.post(
    '/:id/pay',
    { schema: { params: z.object({ id: idSchema }), body: payOrderSchema } },
    (req) => service.pay(req.params.id, req.body, currentStaff(req).id),
  );
};
