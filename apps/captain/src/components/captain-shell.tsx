import {
  Briefcase01,
  ClockRewind,
  Grid01,
  Inbox01,
  Star01,
  User01,
  UserEdit,
} from '@untitledui/icons';
import { unstable_rethrow } from 'next/navigation';
import type { ReactNode } from 'react';
import type { CaptainStatus } from '@dhondo/shared';
import { AppHeader, type NavItem } from '@dhondo/ui/dhondo/app-header';
import { SiteFooter } from '@dhondo/ui/dhondo/site-footer';
import { signOut } from '@/app/actions';
import { auth } from '@/lib/auth';
import { getProfile } from '@/lib/captain';

/** Header, page and footer for every Captain page. */
export async function CaptainShell({ children }: { children: ReactNode }) {
  const viewer = await auth.viewer();
  let status: CaptainStatus | null = null;
  if (viewer) {
    try {
      status = (await getProfile()).status;
    } catch (error) {
      unstable_rethrow(error);
      // The api is down or this person has no Captain role: show the basic nav.
    }
  }

  const approved = status === 'approved';
  const nav: NavItem[] = viewer
    ? [
        { label: 'Home', href: '/', icon: <Grid01 /> },
        ...(approved
          ? [
              { label: 'New requests', href: '/jobs', icon: <Inbox01 /> },
              { label: 'My jobs', href: '/my-jobs', icon: <Briefcase01 /> },
              { label: 'Reviews', href: '/reviews', icon: <Star01 /> },
              { label: 'Profile', href: '/profile', icon: <UserEdit /> },
            ]
          : [{ label: 'Profile', href: '/onboarding', icon: <UserEdit /> }]),
        { label: 'Account', href: '/account', icon: <User01 /> },
        { label: 'Changelog', href: '/changelog', icon: <ClockRewind />, divider: true },
      ]
    : [{ label: 'Changelog', href: '/changelog', icon: <ClockRewind /> }];

  return (
    <>
      <AppHeader
        logoSuffix="captain"
        viewer={viewer && { name: viewer.name, email: viewer.email }}
        signOut={signOut}
        nav={nav}
      />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 md:px-8 md:py-14">{children}</main>
      <SiteFooter appLabel="Dhondo Captain" version={process.env.NEXT_PUBLIC_APP_VERSION!} />
    </>
  );
}
