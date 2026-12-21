import { z } from 'zod';
import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import {
  availabilitySchema,
  categoryInputSchema,
  categoryPatchSchema,
  categorySchema,
  idSchema,
  menuImportResultSchema,
  menuImportSchema,
  menuItemInputSchema,
  menuItemPatchSchema,
  menuItemSchema,
  stockInputSchema,
} from '@pos/shared/schemas';
import { requireRole } from '../../plugins/auth.ts';
import { menuRepository as repo } from './menu.repository.ts';
import { stockService } from './stock.service.ts';
import { requireFeature } from '../orders/orders.service.ts';

const byId = z.object({ id: idSchema });
const managerOnly = { preHandler: requireRole('manager') };

export const menuRoutes: FastifyPluginAsyncZod = async (app) => {
  app.get('/categories', { schema: { response: { 200: z.array(categorySchema) } } }, () =>
    repo.listCategories(),
  );

  app.get(
    '/items',
    {
      schema: {
        querystring: z.object({ categoryId: idSchema.optional() }),
        response: { 200: z.array(menuItemSchema) },
      },
    },
    (req) => repo.listItems(req.query.categoryId),
  );

  // ── Manager screens (menu editing) ────────────────────────
  app.post('/categories', { ...managerOnly, schema: { body: categoryInputSchema, response: { 201: categorySchema } } }, async (req, reply) =>
    reply.status(201).send(await repo.createCategory(req.body)),
  );
  app.patch('/categories/:id', { ...managerOnly, schema: { params: byId, body: categoryPatchSchema, response: { 200: categorySchema } } }, (req) =>
    repo.updateCategory(req.params.id, req.body),
  );
  app.delete('/categories/:id', { ...managerOnly, schema: { params: byId } }, (req) => repo.deleteCategory(req.params.id));

  app.post('/items', { ...managerOnly, schema: { body: menuItemInputSchema, response: { 201: menuItemSchema } } }, async (req, reply) =>
    reply.status(201).send(await repo.createItem(req.body)),
  );
  app.patch('/items/:id', { ...managerOnly, schema: { params: byId, body: menuItemPatchSchema, response: { 200: menuItemSchema } } }, (req) =>
    repo.updateItem(req.params.id, req.body),
  );
  app.delete('/items/:id', { ...managerOnly, schema: { params: byId } }, (req) => repo.deleteItem(req.params.id));

  /** Menu photo import: the rows the manager checked, saved together. */
  app.post('/import', { ...managerOnly, schema: { body: menuImportSchema, response: { 200: menuImportResultSchema } } }, (req) =>
    repo.importMenu(req.body),
  );

  /** "Finished" / back on: the kitchen and cashier can do this too, not only the manager. */
  app.post(
    '/items/:id/availability',
    { preHandler: requireRole('manager', 'cashier', 'kitchen'), schema: { params: byId, body: availabilitySchema, response: { 200: menuItemSchema } } },
    (req) => repo.updateItem(req.params.id, { isAvailable: req.body.isAvailable }),
  );

  /** Stock count (features.inventory): the manager or the kitchen sets how many were made. */
  app.post(
    '/items/:id/stock',
    { preHandler: requireRole('manager', 'kitchen'), schema: { params: byId, body: stockInputSchema, response: { 200: menuItemSchema } } },
    (req) => {
      requireFeature('inventory');
      return stockService.change(req.params.id, req.body);
    },
  );
};
