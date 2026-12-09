import mongoose from 'mongoose';

// API responses: `id` instead of `_id`, ObjectIds as strings, no `__v`.
mongoose.set('toJSON', {
  virtuals: true,
  versionKey: false,
  flattenObjectIds: true,
  transform: (_doc, ret: Record<string, unknown>) => {
    delete ret._id;
    return ret;
  },
});
// Fail fast instead of silently queueing queries while disconnected.
mongoose.set('bufferCommands', false);

export type DbConnection = { uri: string; inMemory: boolean; close: () => Promise<void> };

export async function connectDatabase(opts: { uri: string; inMemory: boolean }): Promise<DbConnection> {
  let uri = opts.uri;
  let stopMemoryServer = async () => {};

  if (opts.inMemory) {
    // Dev/test only — loaded lazily so production never needs this package.
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    const server = await MongoMemoryServer.create();
    uri = server.getUri('pos');
    stopMemoryServer = async () => void (await server.stop());
  }

  await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
  await mongoose.connection.syncIndexes();

  return {
    uri,
    inMemory: opts.inMemory,
    close: async () => {
      await mongoose.disconnect();
      await stopMemoryServer();
    },
  };
}
