import { defineConfig } from 'tsup';

export default defineConfig({
  entry: ['src/server.ts', 'src/vercel.ts'],
  format: ['esm'],
  target: 'node22',
  platform: 'node',
  sourcemap: true,
  clean: true,
  // Shared workspace code is TypeScript source — bundle it in.
  noExternal: ['@pos/shared'],
  // Dev-only, loaded lazily when USE_MEMORY_DB=true — never bundled.
  external: ['mongodb-memory-server'],
});
