import { readFile } from 'node:fs/promises';
import path from 'node:path';
import type { ReleaseTarget } from '../apps';
import { parseChangelog, type ChangelogRelease } from './parse-changelog';

/**
 * Server only. Reads apps/<target>/CHANGELOG.md.
 * Every app runs with its own folder (apps/<name>) as the working directory,
 * in dev and while building, so the sibling apps are one level up.
 */
export async function readChangelog(target: ReleaseTarget): Promise<ChangelogRelease[]> {
  const file = path.resolve(process.cwd(), '..', target, 'CHANGELOG.md');
  try {
    return parseChangelog(await readFile(file, 'utf8'));
  } catch {
    return [];
  }
}
