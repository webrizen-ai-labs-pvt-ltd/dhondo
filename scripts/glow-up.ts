/**
 * glow-up: cut a release for one app (or all of them).
 *
 *   bun run glow-up <web|captain|admin|api|all> <patch|minor|major>
 *
 * For each app it:
 *   1. bumps "version" in apps/<app>/package.json
 *   2. turns "## [Unreleased]" in apps/<app>/CHANGELOG.md into "## [x.y.z] - today"
 *      and adds a fresh, empty Unreleased section above it
 *   3. prints the git commands to commit and tag (it never runs git itself)
 *
 * It refuses to release an app whose Unreleased section is empty: write the
 * changelog first, then glow up.
 */
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

const APPS = ['web', 'captain', 'admin', 'api'] as const;
const BUMPS = ['patch', 'minor', 'major'] as const;
type App = (typeof APPS)[number];
type Bump = (typeof BUMPS)[number];

const root = path.resolve(import.meta.dir, '..');

function fail(message: string): never {
  console.error(`glow-up: ${message}`);
  console.error('usage: bun run glow-up <web|captain|admin|api|all> <patch|minor|major>');
  process.exit(1);
}

function bumpVersion(version: string, bump: Bump) {
  const match = /^(\d+)\.(\d+)\.(\d+)$/.exec(version);
  if (!match) fail(`"${version}" is not a plain x.y.z version`);
  let [major, minor, patch] = match.slice(1).map(Number) as [number, number, number];
  if (bump === 'major') [major, minor, patch] = [major + 1, 0, 0];
  if (bump === 'minor') [minor, patch] = [minor + 1, 0];
  if (bump === 'patch') patch += 1;
  return `${major}.${minor}.${patch}`;
}

function today() {
  // Local date, YYYY-MM-DD
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

async function glowUp(app: App, bump: Bump) {
  const pkgPath = path.join(root, 'apps', app, 'package.json');
  const logPath = path.join(root, 'apps', app, 'CHANGELOG.md');

  const pkg = JSON.parse(await readFile(pkgPath, 'utf8')) as { version: string };
  const log = await readFile(logPath, 'utf8');

  const heading = /^## \[Unreleased\][^\n]*\n/m;
  const found = heading.exec(log);
  if (!found) fail(`${app}: CHANGELOG.md has no "## [Unreleased]" section`);

  const start = found.index + found[0].length;
  const nextRelease = log.slice(start).search(/^## \[/m);
  const notes = log.slice(start, nextRelease === -1 ? undefined : start + nextRelease);
  if (!notes.trim()) fail(`${app}: nothing under [Unreleased] yet. Write the changes first.`);

  const was = pkg.version;
  const next = bumpVersion(was, bump);
  const updatedLog =
    log.slice(0, found.index) + `## [Unreleased]\n\n## [${next}] - ${today()}\n` + log.slice(start);

  pkg.version = next;
  await writeFile(pkgPath, JSON.stringify(pkg, null, 2) + '\n');
  await writeFile(logPath, updatedLog);

  console.log(`✨ ${app}: ${was} → ${next}`);
  return `${app}@${next}`;
}

const [target, bump] = process.argv.slice(2);
if (!target || !bump) fail('missing arguments');
if (!BUMPS.includes(bump as Bump)) fail(`unknown bump "${bump}"`);
if (target !== 'all' && !APPS.includes(target as App)) fail(`unknown app "${target}"`);

const apps = target === 'all' ? [...APPS] : [target as App];
const tags: string[] = [];
for (const app of apps) tags.push(await glowUp(app, bump as Bump));

console.log('\nNo cap, now commit and tag it:\n');
console.log(`  git add ${apps.map((a) => `apps/${a}/package.json apps/${a}/CHANGELOG.md`).join(' ')}`);
console.log(`  git commit -m "chore(release): ${tags.join(', ')}"`);
for (const tag of tags) console.log(`  git tag ${tag}`);
console.log('');
