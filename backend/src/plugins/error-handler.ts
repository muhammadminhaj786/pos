import fp from 'fastify-plugin';
import { hasZodFastifySchemaValidationErrors } from 'fastify-type-provider-zod';
import mongoose from 'mongoose';
import { AppError } from '../lib/errors.ts';

const DB_DOWN_ERRORS = new Set([
  'MongoNetworkError',
  'MongoServerSelectionError',
  'MongooseServerSelectionError',
  'MongoNotConnectedError',
]);

/** True when MongoDB is unreachable (connection dropped, server down, not connected yet). */
function isDbUnavailable(err: unknown, depth = 0): boolean {
  if (!err || typeof err !== 'object' || depth > 5) return false;
  const e = err as { name?: string; cause?: unknown };
  if (e.name && DB_DOWN_ERRORS.has(e.name)) return true;
  return isDbUnavailable(e.cause, depth + 1);
}

/** One response shape for every error: { error: { code, message, details? } } */
export default fp(
  async (app) => {
    app.setErrorHandler((err, req, reply) => {
      if (hasZodFastifySchemaValidationErrors(err)) {
        return reply.status(400).send({
          error: { code: 'VALIDATION', message: 'Invalid request', details: err.validation },
        });
      }
      if (err instanceof AppError) {
        return reply.status(err.statusCode).send({ error: { code: err.code, message: err.message } });
      }
      if (err instanceof mongoose.Error.CastError) {
        return reply.status(400).send({ error: { code: 'INVALID_ID', message: `Invalid ${err.path}` } });
      }
      if (isDbUnavailable(err) || mongoose.connection.readyState !== 1) {
        req.log.warn('MongoDB unreachable (is it running? check MONGODB_URI)');
        return reply
          .status(503)
          .send({ error: { code: 'DB_UNAVAILABLE', message: 'Database is not reachable' } });
      }
      req.log.error(err);
      return reply.status(500).send({ error: { code: 'INTERNAL', message: 'Something went wrong' } });
    });

    app.setNotFoundHandler((req, reply) =>
      reply.status(404).send({ error: { code: 'NOT_FOUND', message: `${req.method} ${req.url}` } }),
    );
  },
  { name: 'error-handler' },
);
