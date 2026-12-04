import {
  BarChartSquare02,
  ClockRewind,
  Grid01,
  MessageChatSquare,
  SearchRefraction,
  Tool02,
  Users01,
} from '@untitledui/icons';
import type { ReactNode } from 'react';
import { AppHeader } from '@dhondo/ui/dhondo/app-header';
import { SiteFooter } from '@dhondo/ui/dhondo/site-footer';
import { signOut } from '@/app/actions';
import { auth } from '@/lib/auth';

/** Header, page and footer for every admin page. */
export async function AdminShell({ children }: { children: ReactNode }) {
  const viewer = await auth.viewer();
  return (
    <>
      <AppHeader
        logoSuffix="admin"
        viewer={viewer && { name: viewer.name, email: viewer.email }}
        signOut={signOut}
        nav={[
          { label: 'Overview', href: '/', icon: <BarChartSquare02 /> },
          { label: 'Captains', href: '/captains', icon: <Tool02 /> },
          { label: 'Jobs', href: '/jobs', icon: <SearchRefraction /> },
          { label: 'Reviews', href: '/reviews', icon: <MessageChatSquare /> },
          { label: 'Catalog', href: '/catalog', icon: <Grid01 /> },
          { label: 'Squad', href: '/squad', icon: <Users01 /> },
          { label: 'Changelog', href: '/changelog', icon: <ClockRewind />, divider: true },
        ]}
      />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-10 md:px-8">{children}</main>
      <SiteFooter appLabel="Dhondo Admin" version={process.env.NEXT_PUBLIC_APP_VERSION!} />
    </>
  );
}
