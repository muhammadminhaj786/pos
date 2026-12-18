import fp from 'fastify-plugin';
import { mongo } from 'mongoose';
import { IdempotencyKeyModel } from '../db/models/index.ts';
import { AppError } from '../lib/errors.ts';

declare module 'fastify' {
  interface FastifyRequest {
    /** Set when this request claimed an Idempotency-Key; its answer is saved in onSend. */
    idempotencyId: string | null;
  }
}

const KEY = /^[A-Za-z0-9_-]{8,100}$/;
const WRITES = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

/**
 * `Idempotency-Key` header on writes from a logged-in tablet: the first request runs, a resend
 * with the same key gets the same answer. A server error (5xx) is not saved, so a resend tries again.
 */
export default fp(
  async (app) => {
    app.decorateRequest('idempotencyId', null);

    app.addHook('preHandler', async (req, reply) => {
      const key = req.headers['idempotency-key'];
      if (typeof key !== 'string' || !WRITES.has(req.method) || !req.staff) return;
      if (!KEY.test(key)) throw new AppError(400, 'BAD_IDEMPOTENCY_KEY', 'Idempotency-Key must be 8 to 100 letters, digits, - or _');
      const where = { staffId: req.staff.id, key };
      try {
        const row = await IdempotencyKeyModel.create({ ...where, method: req.method, url: req.url, state: 'running' });
        req.idempotencyId = String(row._id);
        return;
      } catch (e) {
        if (!(e instanceof mongo.MongoServerError && e.code === 11000)) throw e;
      }
      const seen = await IdempotencyKeyModel.findOne(where).lean();
      if (!seen) throw new AppError(409, 'REQUEST_IN_PROGRESS', 'The same request is still running. Try again in a moment');
      if (seen.method !== req.method || seen.url !== req.url) {
        throw new AppError(422, 'KEY_REUSED', 'This Idempotency-Key was used for a different request');
      }
      if (seen.state === 'running') throw new AppError(409, 'REQUEST_IN_PROGRESS', 'The same request is still running. Try again in a moment');
      return reply
        .code(seen.statusCode ?? 200)
        .header('content-type', 'application/json; charset=utf-8')
        .header('idempotent-replayed', 'true')
        .send(seen.body ?? '');
    });

    app.addHook('onSend', async (req, reply, payload) => {
      const id = req.idempotencyId;
      if (!id) return payload;
      req.idempotencyId = null;
      if (reply.statusCode >= 500) {
        await IdempotencyKeyModel.deleteOne({ _id: id });
      } else {
        const body = typeof payload === 'string' ? payload : Buffer.isBuffer(payload) ? payload.toString('utf8') : JSON.stringify(payload ?? null);
        await IdempotencyKeyModel.updateOne({ _id: id }, { $set: { state: 'done', statusCode: reply.statusCode, body } });
      }
      return payload;
    });
  },
  { name: 'idempotency', dependencies: ['auth'] },
);
