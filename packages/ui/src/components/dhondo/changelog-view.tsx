import type { ChangelogRelease } from '@dhondo/shared';
import { Badge } from '../base/badges/badges';
import type { BadgeColors } from '../base/badges/badge-types';

export interface ChangelogTrack {
  /** Anchor id, e.g. "web". */
  id: string;
  label: string;
  version: string;
  releases: ChangelogRelease[];
}

const sectionColor: Record<string, BadgeColors> = {
  Added: 'success',
  Changed: 'brand',
  Fixed: 'blue',
  Security: 'error',
  Deprecated: 'warning',
  Removed: 'gray',
};

const formatDate = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });

/** Keep a Changelog files, shown as one timeline per app. Works as a server component. */
export function ChangelogView({ tracks }: { tracks: ChangelogTrack[] }) {
  return (
    <div className="grid gap-10 lg:grid-cols-[220px_1fr]">
      {tracks.length > 1 && (
        <nav aria-label="Apps" className="lg:sticky lg:top-24 lg:self-start">
          <ul className="flex gap-2 overflow-x-auto pb-2 lg:flex-col lg:gap-1">
            {tracks.map((track) => (
              <li key={track.id}>
                <a
                  href={`#${track.id}`}
                  className="flex items-center justify-between gap-3 rounded-lg px-3 py-2 text-sm font-semibold whitespace-nowrap text-secondary transition hover:bg-primary_hover"
                >
                  {track.label}
                  <span className="font-mono text-xs font-medium text-quaternary">v{track.version}</span>
                </a>
              </li>
            ))}
          </ul>
        </nav>
      )}

      <div className="flex flex-col gap-16">
        {tracks.map((track) => (
          <section key={track.id} id={track.id} className="scroll-mt-24">
            <div className="mb-6 flex items-baseline gap-3 border-b border-secondary pb-4">
              <h2 className="headline text-display-xs text-primary">{track.label}</h2>
              <span className="font-mono text-sm text-tertiary">v{track.version}</span>
            </div>

            {track.releases.length === 0 && <p className="text-tertiary">No releases yet.</p>}

            <ol className="relative flex flex-col gap-10 border-l border-secondary pl-6">
              {track.releases.map((release) => (
                <li key={release.version} className="relative">
                  <span
                    aria-hidden
                    className="absolute top-1.5 -left-[31px] size-3 rounded-full bg-marigold ring-4 ring-paper"
                  />
                  <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                    <h3 className="font-mono text-lg font-semibold text-primary">
                      {release.version === 'Unreleased' ? 'Coming soon' : `v${release.version}`}
                    </h3>
                    {release.date && (
                      <time dateTime={release.date} className="text-sm text-tertiary">
                        {formatDate(release.date)}
                      </time>
                    )}
                  </div>
                  {release.summary && <p className="mt-2 max-w-2xl text-secondary">{release.summary}</p>}

                  <div className="mt-4 flex flex-col gap-4">
                    {release.sections.map((section) => (
                      <div key={section.title}>
                        <Badge type="pill-color" size="sm" color={sectionColor[section.title] ?? 'gray'}>
                          {section.title}
                        </Badge>
                        <ul className="mt-2 flex max-w-2xl list-disc flex-col gap-1.5 pl-5 text-md text-secondary marker:text-marigold-deep">
                          {section.items.map((item) => (
                            <li key={item}>{renderInlineCode(item)}</li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                </li>
              ))}
            </ol>
          </section>
        ))}
      </div>
    </div>
  );
}

/** `code` in changelog items becomes <code>. Nothing else in markdown is rendered. */
function renderInlineCode(text: string) {
  return text.split(/(`[^`]+`)/g).map((part, i) =>
    part.startsWith('`') && part.endsWith('`') ? (
      <code key={i} className="rounded bg-secondary px-1 py-0.5 font-mono text-sm">
        {part.slice(1, -1)}
      </code>
    ) : (
      part
    ),
  );
}
