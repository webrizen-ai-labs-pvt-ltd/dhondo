import { ClipboardCheck, ClockRewind, Home02, Tool02 } from '@untitledui/icons';
import { AppHeader, type NavItem } from '@dhondo/ui/dhondo/app-header';
import { signOut } from '@/app/actions';
import { auth } from '@/lib/auth';

const captainUrl = process.env.NEXT_PUBLIC_CAPTAIN_URL ?? 'http://localhost:3001';

export async function SiteHeader() {
  const viewer = await auth.viewer();
  const nav: NavItem[] = [
    { label: 'Home', href: '/', icon: <Home02 /> },
    ...(viewer ? [{ label: 'My requests', href: '/requests', icon: <ClipboardCheck /> }] : []),
    { label: 'Changelog', href: '/changelog', icon: <ClockRewind /> },
    { label: 'Become a Captain', href: captainUrl, icon: <Tool02 />, divider: true },
  ];
  return (
    <AppHeader
      viewer={viewer && { name: viewer.name, email: viewer.email }}
      signOut={signOut}
      nav={nav}
    />
  );
}
