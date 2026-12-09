import { z } from 'zod';
import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import { categorySchema, idSchema, menuItemSchema } from '@pos/shared/schemas';
import { menuRepository as repo } from './menu.repository.ts';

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
};
