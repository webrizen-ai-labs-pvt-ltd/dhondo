import { z } from 'zod';

// Local development defaults, so `pnpm dev` works out of the box. Never used in production.
const LOCAL_DEFAULTS = {
  DATABASE_URL: 'postgresql://postgres:postgres@127.0.0.1:54322/postgres',
  JWT_SECRET: 'dev-only-jwt-secret-do-not-use-in-production',
  HASH_SECRET: 'dev-only-hash-secret-do-not-use-in-production',
} as const;

/** Settings that must be set explicitly in production. */
const REQUIRED_IN_PRODUCTION = ['DATABASE_URL', 'JWT_SECRET', 'HASH_SECRET', 'SMTP_HOST'] as const;

const commaList = (defaultValue = '') =>
  z
    .string()
    .default(defaultValue)
    .transform((value) =>
      value
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean),
    );

const secret = z.string().min(32, 'Must be at least 32 characters').optional();

const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    HOST: z.string().default('0.0.0.0'),
    PORT: z.coerce.number().int().positive().default(4000),
    LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace']).default('info'),
    DATABASE_URL: z.url().optional(),
    CORS_ORIGINS: commaList('http://localhost:3000,http://localhost:3001'),
    API_DOCS_ENABLED: z.stringbool().optional(),

    // Auth
    JWT_SECRET: secret,
    HASH_SECRET: secret,
    GOOGLE_CLIENT_IDS: commaList(),
    ADMIN_EMAIL_DOMAINS: commaList(),

    // Email (SMTP via Nodemailer). Defaults point at Supabase's local Mailpit inbox.
    SMTP_HOST: z.string().optional(),
    SMTP_PORT: z.coerce.number().int().positive().default(54325),
    SMTP_SECURE: z.stringbool().default(false),
    SMTP_USER: z.string().optional(),
    SMTP_PASS: z.string().optional(),
    MAIL_FROM: z.string().default('Dhondo <no-reply@dhondo.local>'),
  })
  .transform((env, ctx) => {
    const isProduction = env.NODE_ENV === 'production';

    if (isProduction) {
      for (const key of REQUIRED_IN_PRODUCTION) {
        if (!env[key])
          ctx.addIssue({ code: 'custom', path: [key], message: 'Required in production' });
      }
      if (ctx.issues.length > 0) return z.NEVER;
    }

    return {
      ...env,
      DATABASE_URL: env.DATABASE_URL ?? LOCAL_DEFAULTS.DATABASE_URL,
      JWT_SECRET: env.JWT_SECRET ?? LOCAL_DEFAULTS.JWT_SECRET,
      HASH_SECRET: env.HASH_SECRET ?? LOCAL_DEFAULTS.HASH_SECRET,
      SMTP_HOST: env.SMTP_HOST ?? '127.0.0.1',
      API_DOCS_ENABLED: env.API_DOCS_ENABLED ?? !isProduction,
      ADMIN_EMAIL_DOMAINS: env.ADMIN_EMAIL_DOMAINS.map((domain) => domain.toLowerCase()),
    };
  });

export type Env = z.infer<typeof envSchema>;

/** Reads and validates environment variables. Stops the app early with a clear message if any are wrong. */
export function loadEnv(source: NodeJS.ProcessEnv = process.env): Env {
  const result = envSchema.safeParse(source);
  if (!result.success) {
    throw new Error(`Invalid environment variables:\n${z.prettifyError(result.error)}`);
  }
  return result.data;
}
