import { z } from 'zod';

const bool = z
  .enum(['true', 'false', '1', '0'])
  .default('false')
  .transform((v) => v === 'true' || v === '1');

/** Validate env once at startup — crash early with a clear message instead of failing later. */
const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().default(4000),
  HOST: z.string().default('0.0.0.0'),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),
  MONGODB_URI: z.string().startsWith('mongodb').default('mongodb://127.0.0.1:27017/pos'),
  /**
   * Dev only: run MongoDB in memory (no install needed) and fill it with demo data.
   * Data is lost on restart. Never allowed in production.
   */
  USE_MEMORY_DB: bool,
  CORS_ORIGINS: z
    .string()
    .default('http://localhost:3000')
    .transform((s) => s.split(',').map((o) => o.trim())),
});

const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
  console.error('Invalid environment variables:', z.prettifyError(parsed.error));
  process.exit(1);
}
if (parsed.data.NODE_ENV === 'production' && parsed.data.USE_MEMORY_DB) {
  console.error('USE_MEMORY_DB=true is not allowed in production');
  process.exit(1);
}

export const env = parsed.data;
export type Env = typeof env;
