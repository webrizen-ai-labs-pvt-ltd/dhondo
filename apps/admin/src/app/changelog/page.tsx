import type { Metadata } from 'next';
import { RELEASE_TARGETS, RELEASE_TARGET_LABELS } from '@dhondo/shared';
import { readChangelog } from '@dhondo/shared/changelog/read';
import { ChangelogView, type ChangelogTrack } from '@dhondo/ui/dhondo/changelog-view';
import { AdminShell } from '@/components/admin-shell';

export const metadata: Metadata = { title: 'Changelog' };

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
    <AdminShell>
      <p className="text-sm font-semibold text-brand-secondary">Changelog</p>
      <h1 className="headline mt-1 text-display-sm text-primary">Every app, every release</h1>
      <div className="mt-10">
        <ChangelogView tracks={tracks} />
      </div>
    </AdminShell>
  );
}
