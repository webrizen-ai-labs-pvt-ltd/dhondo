import { z } from 'zod';

const hex32 = z
  .string()
  .regex(/^[0-9a-f]{64}$/i, 'must be 32 bytes written as 64 hex characters (run `bun run make-secrets`)');

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  MONGODB_URI: z.string().startsWith('mongodb', 'must be a MongoDB connection string'),
  MONGODB_DB: z.string().min(1).default('dhondo'),
  AUTH_SIGNING_SEED: hex32,
  AUTH_SECRET: hex32,
  INTERNAL_API_KEY: z.string().min(32, 'must be at least 32 characters'),
  EMAIL_MODE: z.enum(['smtp', 'log']).default('smtp'),
  SMTP_HOST: z.string().default(''),
  SMTP_PORT: z.coerce.number().int().default(587),
  SMTP_USER: z.string().default(''),
  SMTP_PASS: z.string().default(''),
  EMAIL_FROM: z.string().default('Dhondo <hello@example.com>'),
  WEB_URL: z.url().default('http://localhost:3000'),
  CAPTAIN_URL: z.url().default('http://localhost:3001'),
  ADMIN_URL: z.url().default('http://localhost:3002'),
});

export type Env = z.infer<typeof schema>;

let cached: Env | undefined;

/**
 * Read lazily, so `next build` works without secrets. The first request that
 * needs the env fails loudly, with every missing or bad variable listed.
 */
export function env(): Env {
  if (cached) return cached;
  const parsed = schema.safeParse(process.env);
  if (!parsed.success) {
    const problems = parsed.error.issues.map((i) => `  - ${i.path.join('.')}: ${i.message}`);
    throw new Error(`The api's environment is not set up:\n${problems.join('\n')}`);
  }
  if (parsed.data.EMAIL_MODE === 'smtp' && (!parsed.data.SMTP_HOST || !parsed.data.SMTP_USER)) {
    throw new Error('EMAIL_MODE is "smtp" but SMTP_HOST or SMTP_USER is empty.');
  }
  cached = parsed.data;
  return cached;
}

export const appVersion = (): string => process.env.APP_VERSION ?? '0.0.0';
