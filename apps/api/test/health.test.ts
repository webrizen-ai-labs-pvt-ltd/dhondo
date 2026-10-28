import { createDb } from '@dhondo/db';
import { afterAll, describe, expect, it } from 'vitest';
import { buildApp } from '../src/app.ts';
import { loadEnv } from '../src/config/env.ts';

// Port 1 never has Postgres on it, so the database always reports "down" here.
const UNREACHABLE_DATABASE_URL = 'postgresql://postgres:postgres@127.0.0.1:1/postgres';

const env = loadEnv({ NODE_ENV: 'test', DATABASE_URL: UNREACHABLE_DATABASE_URL });
const { db, close } = createDb(env.DATABASE_URL);
const app = await buildApp({ env, db });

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

describe('loadEnv', () => {
  it('falls back to local Supabase outside production', () => {
    expect(loadEnv({ NODE_ENV: 'development' }).DATABASE_URL).toContain('127.0.0.1:54322');
  });

  it('requires DATABASE_URL in production', () => {
    expect(() => loadEnv({ NODE_ENV: 'production' })).toThrow(/DATABASE_URL/);
  });
});
