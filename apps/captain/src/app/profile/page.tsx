import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { Badge } from '@dhondo/ui/base/badges/badges';
import { CaptainShell } from '@/components/captain-shell';
import { AboutForm, AreaForm, IdLocked, SkillsForm } from '@/components/profile-forms';
import { auth } from '@/lib/auth';
import { getCatalog, getProfile } from '@/lib/captain';

export const metadata: Metadata = { title: 'Your profile' };

/** An approved Captain keeps their profile up to date here. City and ID stay as our team checked them. */
export default async function ProfilePage() {
  await auth.requireViewer();
  const [profile, catalog] = await Promise.all([getProfile(), getCatalog()]);
  if (profile.status !== 'approved') redirect('/onboarding');

  return (
    <CaptainShell>
      <div className="mx-auto max-w-3xl">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="headline text-display-sm text-primary">
            Your Captain <em>profile</em>
          </h1>
          <Badge type="pill-color" size="sm" color="success">
            Approved
          </Badge>
        </div>
        <p className="text-tertiary mt-2 text-lg">
          Customers see this with every offer you send. Each part saves on its own.
        </p>
        <div className="mt-8 flex flex-col gap-6">
          <AboutForm profile={profile} />
          <SkillsForm profile={profile} catalog={catalog} />
          <AreaForm profile={profile} catalog={catalog} cityLocked />
          <IdLocked profile={profile} />
        </div>
      </div>
    </CaptainShell>
  );
}
