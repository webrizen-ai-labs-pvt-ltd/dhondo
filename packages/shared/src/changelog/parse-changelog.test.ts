import { describe, expect, test } from 'bun:test';
import { parseChangelog } from './parse-changelog';

const sample = `# Changelog

## [Unreleased]

## [0.2.0] - 2026-12-10

Faster sign-in.

### Added
- Passkeys

### Fixed
- Typo on the home page

## [0.1.0] - 2026-12-04

### Added
- First release

[0.2.0]: https://example.com
`;

describe('parseChangelog', () => {
  test('reads releases, dates, summaries and sections', () => {
    const releases = parseChangelog(sample);
    expect(releases.map((r) => r.version)).toEqual(['0.2.0', '0.1.0']);
    expect(releases[0]).toEqual({
      version: '0.2.0',
      date: '2026-12-10',
      summary: 'Faster sign-in.',
      sections: [
        { title: 'Added', items: ['Passkeys'] },
        { title: 'Fixed', items: ['Typo on the home page'] },
      ],
    });
  });

  test('keeps Unreleased when it has items', () => {
    const releases = parseChangelog('## [Unreleased]\n### Added\n- Something');
    expect(releases[0]?.version).toBe('Unreleased');
    expect(releases[0]?.date).toBeNull();
  });
});
