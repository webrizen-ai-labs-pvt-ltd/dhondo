/**
 * Sets up local env files with fresh secrets.
 *
 *   bun run make-secrets
 *
 * - Creates apps/<app>/.env.local from .env.example where it doesn't exist.
 * - Fills in AUTH_SIGNING_SEED, AUTH_SECRET and INTERNAL_API_KEY for the api,
 *   but only where they are empty. It never overwrites a secret.
 * - Copies the api's INTERNAL_API_KEY into the three frontends, so they can call it.
 *
 * Each environment (local, staging, production) should get its own secrets.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dir, '..');
const hex = (bytes: number) => Buffer.from(crypto.getRandomValues(new Uint8Array(bytes))).toString('hex');

function load(app: string): { file: string; text: string } {
  const file = path.join(root, 'apps', app, '.env.local');
  const example = path.join(root, 'apps', app, '.env.example');
  const text = existsSync(file) ? readFileSync(file, 'utf8') : readFileSync(example, 'utf8');
  return { file, text };
}

const read = (text: string, key: string) =>
  new RegExp(`^${key}="?([^"\\n]*)"?$`, 'm').exec(text)?.[1] ?? '';

function set(text: string, key: string, value: string) {
  const line = `${key}="${value}"`;
  const pattern = new RegExp(`^${key}=.*$`, 'm');
  return pattern.test(text) ? text.replace(pattern, line) : `${text.trimEnd()}\n${line}\n`;
}

// api
const api = load('api');
const filled: string[] = [];
for (const [key, make] of [
  ['AUTH_SIGNING_SEED', () => hex(32)],
  ['AUTH_SECRET', () => hex(32)],
  ['INTERNAL_API_KEY', () => hex(32)],
] as const) {
  if (!read(api.text, key)) {
    api.text = set(api.text, key, make());
    filled.push(key);
  }
}
writeFileSync(api.file, api.text);
const internalKey = read(api.text, 'INTERNAL_API_KEY');
console.log(`apps/api/.env.local: ${filled.length ? `created ${filled.join(', ')}` : 'secrets already set'}`);

// frontends
for (const app of ['web', 'captain', 'admin']) {
  const env = load(app);
  env.text = set(env.text, 'DHONDO_INTERNAL_KEY', internalKey);
  writeFileSync(env.file, env.text);
  console.log(`apps/${app}/.env.local: internal key in sync`);
}

if (!read(api.text, 'MONGODB_URI') || read(api.text, 'MONGODB_URI').includes('<user>')) {
  console.log('\nStill to do: put your MongoDB connection string in MONGODB_URI in apps/api/.env.local');
}
