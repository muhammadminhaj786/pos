import { z } from 'zod';
import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import { dateSchema, dayCloseInputSchema, reportQuerySchema } from '@pos/shared/schemas';
import { currentStaff, requireRole } from '../../plugins/auth.ts';
import { reportsService } from './reports.service.ts';

export const reportsRoutes: FastifyPluginAsyncZod = async (app) => {
  /** Sales for a business day or a span of days: totals, payment methods, order types, top items, voids. */
  app.get('/summary', { preHandler: requireRole('manager', 'cashier'), schema: { querystring: reportQuerySchema } }, (req) =>
    reportsService.summary(req.query),
  );

  /** Before closing: expected cash and the day's report. After: the saved close. */
  app.get(
    '/day-close',
    { preHandler: requireRole('manager', 'cashier'), schema: { querystring: z.object({ date: dateSchema.optional() }) } },
    (req) => reportsService.dayCloseStatus(req.query.date),
  );

  app.post('/day-close', { preHandler: requireRole('manager'), schema: { body: dayCloseInputSchema } }, async (req, reply) =>
    reply.status(201).send(await reportsService.closeDay(req.body, currentStaff(req).id)),
  );

  app.get(
    '/day-closes',
    { preHandler: requireRole('manager'), schema: { querystring: z.object({ limit: z.coerce.number().int().min(1).max(366).default(30) }) } },
    (req) => reportsService.listCloses(req.query.limit),
  );
};
