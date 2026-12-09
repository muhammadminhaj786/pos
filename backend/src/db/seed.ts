import { env } from '../config/env.ts';
import { connectDatabase } from './connection.ts';
import { seedDemoData } from './demo-data.ts';

if (env.USE_MEMORY_DB) {
  console.log('USE_MEMORY_DB=true: the dev server seeds itself, nothing to do.');
  process.exit(0);
}

const conn = await connectDatabase({ uri: env.MONGODB_URI, inMemory: false });
console.log((await seedDemoData()) ? 'Seeded demo data.' : 'Already has data, skipped.');
await conn.close();
