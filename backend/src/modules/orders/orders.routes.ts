import { z } from 'zod';
import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import {
  addLinesSchema,
  createOrderSchema,
  discountSchema,
  openItemSchema,
  idSchema,
  lineReadySchema,
  listOrdersQuerySchema,
  payOrderSchema,
  removeLineSchema,
  setCustomerSchema,
  voidOrderSchema,
} from '@pos/shared/schemas';
import { currentStaff, requireRole, requireStaff } from '../../plugins/auth.ts';
import { ordersService as service } from './orders.service.ts';

const orderParams = z.object({ id: idSchema });
const lineParams = z.object({ id: idSchema, lineId: idSchema });

export const ordersRoutes: FastifyPluginAsyncZod = async (app) => {
  // Every order action needs a logged-in staff member, who is recorded on the order.
  app.addHook('preHandler', requireStaff);

  /** ?active=true&type=dine_in&tableNo=5 */
  app.get('/', { schema: { querystring: listOrdersQuerySchema } }, (req) => service.list(req.query));

  app.get('/:id', { schema: { params: orderParams } }, (req) => service.get(req.params.id));

  app.post('/', { schema: { body: createOrderSchema } }, async (req, reply) => {
    const order = await service.create(req.body, currentStaff(req));
    return reply.status(201).send(order);
  });

  app.post('/:id/lines', { schema: { params: orderParams, body: addLinesSchema } }, (req) =>
    service.addLines(req.params.id, req.body, currentStaff(req)),
  );

  app.post('/:id/customer', { schema: { params: orderParams, body: setCustomerSchema } }, (req) =>
    service.setCustomer(req.params.id, req.body),
  );

  app.post('/:id/send', { schema: { params: orderParams } }, (req) => service.send(req.params.id));

  app.post('/:id/lines/:lineId/remove', { schema: { params: lineParams, body: removeLineSchema } }, (req) =>
    service.removeLine(req.params.id, req.params.lineId, req.body, currentStaff(req)),
  );

  app.post('/:id/void', { schema: { params: orderParams, body: voidOrderSchema } }, (req) =>
    service.voidOrder(req.params.id, req.body, currentStaff(req)),
  );

  app.post('/:id/open-item', { schema: { params: orderParams, body: openItemSchema } }, (req) =>
    service.addOpenItem(req.params.id, req.body, currentStaff(req)),
  );

  app.post('/:id/discount', { schema: { params: orderParams, body: discountSchema } }, (req) =>
    service.setDiscount(req.params.id, req.body, currentStaff(req)),
  );
  app.post('/:id/discount/remove', { schema: { params: orderParams } }, (req) => service.removeDiscount(req.params.id));

  // Kitchen screen
  const kitchenOnly = { preHandler: requireRole('kitchen', 'manager') };
  app.post('/:id/lines/:lineId/ready', { ...kitchenOnly, schema: { params: lineParams, body: lineReadySchema } }, (req) =>
    service.setLineReady(req.params.id, req.params.lineId, req.body.ready),
  );
  app.post('/:id/ready', { ...kitchenOnly, schema: { params: orderParams } }, (req) => service.setOrderReady(req.params.id));
  app.post('/:id/picked-up', { schema: { params: orderParams } }, (req) => service.pickedUp(req.params.id));

  app.post('/:id/request-bill', { schema: { params: orderParams } }, (req) => service.requestBill(req.params.id));

  app.post('/:id/pay', { schema: { params: orderParams, body: payOrderSchema } }, (req) =>
    service.pay(req.params.id, req.body, currentStaff(req).id),
  );
};
