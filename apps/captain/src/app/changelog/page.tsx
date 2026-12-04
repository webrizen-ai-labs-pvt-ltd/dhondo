import type { Metadata } from 'next';
import { RELEASE_TARGET_LABELS, type ReleaseTarget } from '@dhondo/shared';
import { readChangelog } from '@dhondo/shared/changelog/read';
import { ChangelogView, type ChangelogTrack } from '@dhondo/ui/dhondo/changelog-view';
import { CaptainShell } from '@/components/captain-shell';

export const metadata: Metadata = { title: 'Changelog' };

const TARGETS: ReleaseTarget[] = ['captain', 'api'];

export default async function ChangelogPage() {
  const tracks: ChangelogTrack[] = await Promise.all(
    TARGETS.map(async (target) => {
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
    <CaptainShell>
      <p className="text-sm font-semibold text-brand-secondary">Changelog</p>
      <h1 className="headline mt-2 text-display-sm text-primary">What's new for Captains</h1>
      <div className="mt-10">
        <ChangelogView tracks={tracks} />
      </div>
    </CaptainShell>
  );
}
