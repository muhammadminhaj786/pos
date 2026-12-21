import type { IncomingMessage, ServerResponse } from 'node:http';
import { buildApp } from './app.ts';
import { env } from './config/env.ts';

/**
 * Vercel Function entry. Vercel has no long-running server, so instead of listen()
 * each request is handed to the same Fastify app. The app (and its MongoDB connection)
 * is built once per function instance and reused while that instance stays warm.
 */
type App = Awaited<ReturnType<typeof buildApp>>;
let appPromise: Promise<App> | null = null;

function getApp() {
  appPromise ??= buildApp(env).then(async (app) => {
    await app.ready();
    return app;
  });
  // A failed start (for example the database is unreachable) is retried on the next request.
  appPromise.catch(() => {
    appPromise = null;
  });
  return appPromise;
}

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  try {
    const app = await getApp();
    app.server.emit('request', req, res);
  } catch (err) {
    console.error('POS API could not start', err);
    res.statusCode = 503;
    res.setHeader('content-type', 'application/json');
    res.end(JSON.stringify({ error: { code: 'SERVER_NOT_READY', message: 'Server is starting or the database is not reachable' } }));
  }
}
