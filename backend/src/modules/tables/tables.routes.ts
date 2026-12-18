import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import { requireStaff } from '../../plugins/auth.ts';
import { tablesService } from './tables.service.ts';

export const tablesRoutes: FastifyPluginAsyncZod = async (app) => {
  app.addHook('preHandler', requireStaff);
  /** Every table with free / eating / wants bill, its total and how long it has been open. */
  app.get('/', () => tablesService.list());
};
