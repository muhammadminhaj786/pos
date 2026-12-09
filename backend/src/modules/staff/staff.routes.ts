import { scryptSync, timingSafeEqual } from 'node:crypto';
import { z } from 'zod';
import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import { idSchema } from '@pos/shared/schemas';
import { StaffModel } from '../../db/models/index.ts';
import { AppError } from '../../lib/errors.ts';

const verifyPin = (pin: string, stored: string) => {
  const [salt, hash] = stored.split(':');
  if (!salt || !hash) return false;
  return timingSafeEqual(Buffer.from(hash, 'hex'), scryptSync(pin, salt, 32));
};

export const staffRoutes: FastifyPluginAsyncZod = async (app) => {
  /** Login screen tiles: names + colours only (pinHash is select:false in the model). */
  app.get('/', async () =>
    (await StaffModel.find({ isActive: true }).select('name role avatarColor')).map((s) => s.toJSON()),
  );

  app.post(
    '/login',
    { schema: { body: z.object({ staffId: idSchema, pin: z.string().regex(/^\d{4}$/) }) } },
    async (req) => {
      const member = await StaffModel.findById(req.body.staffId).select('+pinHash');
      if (!member || !member.isActive || !verifyPin(req.body.pin, member.pinHash)) {
        throw new AppError(401, 'WRONG_PIN', 'Wrong PIN');
      }
      // TODO(auth): issue a session cookie / JWT here (e.g. @fastify/jwt) and add rate limiting.
      return { id: String(member._id), name: member.name, role: member.role };
    },
  );
};
