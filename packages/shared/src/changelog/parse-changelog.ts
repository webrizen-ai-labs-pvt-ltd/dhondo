/**
 * Reads a Keep a Changelog file (https://keepachangelog.com) into data the
 * frontends can show. Pure function: no file system, safe in the browser.
 */

export interface ChangelogSection {
  /** e.g. "Added", "Changed", "Fixed", "Security" */
  title: string;
  items: string[];
}

export interface ChangelogRelease {
  /** "0.1.0", or "Unreleased" */
  version: string;
  /** ISO date (yyyy-mm-dd), or null for Unreleased */
  date: string | null;
  summary: string | null;
  sections: ChangelogSection[];
}

const RELEASE_HEADING = /^##\s+\[?([^\]\s]+)\]?(?:\s+-\s+(\d{4}-\d{2}-\d{2}))?\s*$/;
const SECTION_HEADING = /^###\s+(.+?)\s*$/;
const LIST_ITEM = /^[-*]\s+(.+)$/;

export function parseChangelog(markdown: string): ChangelogRelease[] {
  const releases: ChangelogRelease[] = [];
  let release: ChangelogRelease | null = null;
  let section: ChangelogSection | null = null;

  for (const rawLine of markdown.split(/\r?\n/)) {
    const line = rawLine.trim();

    const releaseMatch = RELEASE_HEADING.exec(line);
    if (releaseMatch) {
      release = {
        version: releaseMatch[1]!,
        date: releaseMatch[2] ?? null,
        summary: null,
        sections: [],
      };
      releases.push(release);
      section = null;
      continue;
    }
    if (!release) continue;

    const sectionMatch = SECTION_HEADING.exec(line);
    if (sectionMatch) {
      section = { title: sectionMatch[1]!, items: [] };
      release.sections.push(section);
      continue;
    }

    const itemMatch = LIST_ITEM.exec(line);
    if (itemMatch && section) {
      section.items.push(itemMatch[1]!);
      continue;
    }

    // A plain paragraph right under the release heading is its summary.
    if (line && !line.startsWith('[') && !section) {
      release.summary = release.summary ? `${release.summary} ${line}` : line;
    }
  }

  // Hide an empty "Unreleased" block: nothing to show people yet.
  return releases.filter(
    (r) => r.version !== 'Unreleased' || r.sections.some((s) => s.items.length > 0),
  );
}
