import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import { z } from 'zod';
import { idSchema, loginSchema, staffInputSchema, staffPatchSchema } from '@pos/shared/schemas';
import { StaffModel } from '../../db/models/index.ts';
import { createSessionToken } from '../../lib/session.ts';
import { currentStaff, requireRole, requireStaff } from '../../plugins/auth.ts';
import { staffService } from './staff.service.ts';

export const staffRoutes: FastifyPluginAsyncZod<{ secret: string; hours: number }> = async (app, opts) => {
  /** Login screen tiles: names + colours only (pinHash is select:false in the model). */
  app.get('/', async () =>
    (await StaffModel.find({ isActive: true }).select('name role avatarColor').sort({ name: 1 })).map((s) => s.toJSON()),
  );

  /** PIN login → signed session token. The tablet sends it as `Authorization: Bearer <token>`. */
  app.post('/login', { schema: { body: loginSchema } }, async (req) => {
    const staff = await staffService.login(req.body.staffId, req.body.pin);
    const { token, expiresAt } = createSessionToken(staff, opts.secret, opts.hours);
    return { ...staff, token, expiresAt };
  });

  /** Who is logged in on this tablet. */
  app.get('/me', { preHandler: requireStaff }, async (req) => currentStaff(req));

  // ── Manager screen ────────────────────────────────────────
  const managerOnly = { preHandler: requireRole('manager') };
  app.get('/all', managerOnly, () => staffService.listAll());
  app.post('/', { ...managerOnly, schema: { body: staffInputSchema } }, async (req, reply) =>
    reply.status(201).send(await staffService.create(req.body)),
  );
  app.patch('/:id', { ...managerOnly, schema: { params: z.object({ id: idSchema }), body: staffPatchSchema } }, (req) =>
    staffService.update(req.params.id, req.body),
  );
};
