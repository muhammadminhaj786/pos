import fp from 'fastify-plugin';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';

export default fp(
  async (app, opts: { corsOrigins: string[] }) => {
    await app.register(helmet);
    await app.register(cors, { origin: opts.corsOrigins, credentials: true });
  },
  { name: 'security' },
);
