import fp from 'fastify-plugin';
import type { FastifyRequest } from 'fastify';
import type { StaffRole } from '@pos/shared/schemas';
import { AppError } from '../lib/errors.ts';
import { verifySessionToken, type SessionStaff } from '../lib/session.ts';

declare module 'fastify' {
  interface FastifyRequest {
    /** Logged-in staff member from the `Authorization: Bearer <token>` header, or null. */
    staff: SessionStaff | null;
  }
}

/** Reads the session token on every request. Routes decide whether they need it (requireStaff / requireRole). */
export default fp(
  async (app, opts: { secret: string }) => {
    app.decorateRequest('staff', null);
    app.addHook('onRequest', async (req) => {
      const header = req.headers.authorization;
      const token = header?.startsWith('Bearer ') ? header.slice(7) : undefined;
      req.staff = verifySessionToken(token, opts.secret);
    });
  },
  { name: 'auth' },
);

export const unauthorized = () => new AppError(401, 'NOT_LOGGED_IN', 'Please log in again');

/** Use as a route preHandler: 401 when nobody is logged in. */
export async function requireStaff(req: FastifyRequest) {
  if (!req.staff) throw unauthorized();
}

/** preHandler factory: 401 when logged out, 403 when the role is not allowed. */
export const requireRole =
  (...roles: StaffRole[]) =>
  async (req: FastifyRequest) => {
    if (!req.staff) throw unauthorized();
    if (!roles.includes(req.staff.role)) throw new AppError(403, 'FORBIDDEN', 'Your role cannot do this');
  };

/** The logged-in staff member inside a handler that already ran requireStaff/requireRole. */
export const currentStaff = (req: FastifyRequest): SessionStaff => {
  if (!req.staff) throw unauthorized();
  return req.staff;
};
