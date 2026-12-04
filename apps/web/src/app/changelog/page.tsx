import type { Metadata } from 'next';
import { RELEASE_TARGETS, RELEASE_TARGET_LABELS } from '@dhondo/shared';
import { readChangelog } from '@dhondo/shared/changelog/read';
import { ChangelogView, type ChangelogTrack } from '@dhondo/ui/dhondo/changelog-view';
import { SiteFooter } from '@dhondo/ui/dhondo/site-footer';
import { SiteHeader } from '@/components/site-header';

export const metadata: Metadata = {
  title: 'Changelog',
  description:
    'Everything new in Dhondo: the website, the Captain app, the admin panel and the api.',
};

export default async function ChangelogPage() {
  const tracks: ChangelogTrack[] = await Promise.all(
    RELEASE_TARGETS.map(async (target) => {
      const releases = await readChangelog(target);
      return {
        id: target,
        label: RELEASE_TARGET_LABELS[target],
        version: releases.find((r) => r.version !== 'Unreleased')?.version ?? '0.0.0',
        releases,
      };
    }),
  );

  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-6xl px-4 py-12 md:px-8 md:py-16">
        <p className="text-brand-secondary text-sm font-semibold">Changelog</p>
        <h1 className="headline text-display-md text-primary mt-2">What's new in Dhondo</h1>
        <p className="text-tertiary mt-3 max-w-2xl text-lg">
          Every app has its own version. Here is everything we've shipped, newest first.
        </p>
        <div className="mt-12">
          <ChangelogView tracks={tracks} />
        </div>
      </main>
      <SiteFooter appLabel="Dhondo" version={process.env.NEXT_PUBLIC_APP_VERSION!} />
    </>
  );
}
