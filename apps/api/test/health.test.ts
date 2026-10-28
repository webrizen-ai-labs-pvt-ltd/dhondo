import { createDb } from '@dhondo/db';
import { afterAll, describe, expect, it } from 'vitest';
import { buildApp } from '../src/app.ts';
import { loadEnv } from '../src/config/env.ts';
import { MemoryMailer } from './helpers.ts';

// Port 1 never has Postgres on it, so the database always reports "down" here.
const UNREACHABLE_DATABASE_URL = 'postgresql://postgres:postgres@127.0.0.1:1/postgres';

const env = loadEnv({ NODE_ENV: 'test', DATABASE_URL: UNREACHABLE_DATABASE_URL });
const { db, close } = createDb(env.DATABASE_URL);
const app = await buildApp({ env, db, mailer: new MemoryMailer() });

afterAll(async () => {
  await app.close();
  await close();
});

describe('GET /health', () => {
  it('reports the API is running', async () => {
    const response = await app.inject({ method: 'GET', url: '/health' });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({ status: 'ok', service: 'dhondo-api' });
  });
});

describe('GET /health/ready', () => {
  it('returns 503 when the database is unreachable', async () => {
    const response = await app.inject({ method: 'GET', url: '/health/ready' });

    expect(response.statusCode).toBe(503);
    expect(response.json()).toEqual({ status: 'not_ready', checks: { database: 'down' } });
  });
});

describe('unknown routes', () => {
  it('return the standard error shape', async () => {
    const response = await app.inject({ method: 'GET', url: '/nope' });

    expect(response.statusCode).toBe(404);
    expect(response.json()).toEqual({ error: { code: 'not_found', message: 'Route not found' } });
  });
});

describe('loadEnv', () => {
  it('falls back to local defaults outside production', () => {
    const devEnv = loadEnv({ NODE_ENV: 'development' });
    expect(devEnv.DATABASE_URL).toContain('127.0.0.1:54322');
    expect(devEnv.SMTP_HOST).toBe('127.0.0.1');
    expect(devEnv.API_DOCS_ENABLED).toBe(true);
  });

  it('requires secrets, database and SMTP in production', () => {
    expect(() => loadEnv({ NODE_ENV: 'production' })).toThrow(
      /DATABASE_URL[\s\S]*JWT_SECRET[\s\S]*HASH_SECRET[\s\S]*SMTP_HOST/,
    );
  });

  it('rejects short secrets', () => {
    expect(() => loadEnv({ NODE_ENV: 'development', JWT_SECRET: 'short' })).toThrow(/JWT_SECRET/);
  });

  it('turns API docs off in production by default', () => {
    const prodEnv = loadEnv({
      NODE_ENV: 'production',
      DATABASE_URL: 'postgresql://u:p@db.example.com:5432/postgres',
      JWT_SECRET: 'x'.repeat(32),
      HASH_SECRET: 'y'.repeat(32),
      SMTP_HOST: 'smtp.example.com',
    });
    expect(prodEnv.API_DOCS_ENABLED).toBe(false);
  });
});
