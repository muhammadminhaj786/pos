import { z } from 'zod';
import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import { idSchema } from '@pos/shared/schemas';
import { requireStaff } from '../../plugins/auth.ts';
import { receiptsService } from './receipts.service.ts';

const params = z.object({ id: idSchema });

/** /orders/:id/receipt and /orders/:id/kitchen-ticket (registered under /orders). */
export const receiptsRoutes: FastifyPluginAsyncZod = async (app) => {
  app.addHook('preHandler', requireStaff);

  app.get(
    '/:id/receipt',
    { schema: { params, querystring: z.object({ format: z.enum(['json', 'text', 'escpos']).default('json') }) } },
    async (req, reply) => {
      const out = await receiptsService.receipt(req.params.id, req.query.format);
      return reply.type(out.type).send(out.body);
    },
  );

  app.get(
    '/:id/kitchen-ticket',
    { schema: { params, querystring: z.object({ format: z.enum(['text', 'escpos']).default('text'), all: z.stringbool().default(false) }) } },
    async (req, reply) => {
      const out = await receiptsService.kitchenTicket(req.params.id, req.query.all, req.query.format);
      return reply.type(out.type).send(out.body);
    },
  );
};
