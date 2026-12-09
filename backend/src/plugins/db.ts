import fp from 'fastify-plugin';
import { connectDatabase } from '../db/connection.ts';
import { seedDemoData } from '../db/demo-data.ts';

/** Connects Mongoose before routes start, and disconnects on shutdown. */
export default fp(
  async (app, opts: { uri: string; inMemory: boolean }) => {
    try {
      const conn = await connectDatabase(opts);
      app.addHook('onClose', () => conn.close());

      if (conn.inMemory) {
        await seedDemoData();
        app.log.warn('Using IN-MEMORY MongoDB with demo data (lost on restart). Set USE_MEMORY_DB=false for real data.');
      } else {
        app.log.info('Connected to MongoDB');
      }
    } catch (err) {
      app.log.fatal(
        `Cannot connect to MongoDB at ${opts.uri}. Start MongoDB, fix MONGODB_URI, or set USE_MEMORY_DB=true for dev.`,
      );
      throw err;
    }
  },
  { name: 'db' },
);
