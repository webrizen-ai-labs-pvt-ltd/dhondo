'use client';

import { LogOut01, User01 } from '@untitledui/icons';
import { usePathname, useRouter } from 'next/navigation';
import { Fragment, useTransition, type ReactNode } from 'react';
import { Button as AriaButton } from 'react-aria-components';
import { Avatar } from '../base/avatar/avatar';
import { Dropdown } from '../base/dropdown/dropdown';
import { cx } from '../../utils/cx';
import { initialsOf } from './initials';
import { DhondoLogo } from './logo';

export interface NavItem {
  label: string;
  href: string;
  /** A rendered icon, e.g. <Home02 />. (Elements, not components, so server pages can pass them.) */
  icon?: ReactNode;
  /** Draw a thin divider before this item, to set apart secondary links. */
  divider?: boolean;
}

export interface HeaderViewer {
  name: string | null;
  email: string;
}

export interface AppHeaderProps {
  logoSuffix?: string;
  nav?: NavItem[];
  viewer: HeaderViewer | null;
  signInHref?: string;
  accountHref?: string;
  signOut: () => Promise<void>;
  /** Extra things on the right, before the account menu. */
  actions?: ReactNode;
}

export { initialsOf };

/**
 * The tab bar. A dark ink strip across the top; the current page is a raised
 * "folder tab" in the page colour (mist) that flows into the content below,
 * with curved shoulders where it meets the strip. Other tabs light up as a
 * soft pill on hover.
 */
export function AppHeader({
  logoSuffix,
  nav = [],
  viewer,
  signInHref = '/sign-in',
  accountHref = '/account',
  signOut,
  actions,
}: AppHeaderProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [signingOut, startSignOut] = useTransition();

  const tabs = (
    <nav aria-label="Main" className="flex h-full items-end gap-1">
      {nav.map((item) => {
        const internal = item.href.startsWith('/');
        const active =
          internal && (item.href === '/' ? pathname === '/' : pathname.startsWith(item.href));
        return (
          <Fragment key={item.href}>
            {item.divider && (
              <span aria-hidden className="mx-2 mb-3.5 h-6 w-px shrink-0 self-end bg-white/12" />
            )}
            <a
              href={item.href}
              aria-current={active ? 'page' : undefined}
              className={cx(
                'group outline-focus-ring relative flex shrink-0 items-center gap-2.5 text-sm font-medium whitespace-nowrap transition focus-visible:outline-2 focus-visible:-outline-offset-4',
                active
                  ? 'folder-tab h-12 rounded-t-2xl bg-[var(--tab-bg,var(--color-mist))] px-5 text-[var(--tab-fg,var(--color-ink))]'
                  : 'text-paper/55 hover:text-paper mb-2 h-10 rounded-xl px-4 hover:bg-white/[0.06] hover:shadow-[inset_0_1px_0_rgb(255_255_255/0.06)]',
              )}
            >
              {item.icon && (
                <span
                  aria-hidden
                  className={cx(
                    'flex size-5 items-center justify-center *:size-[18px]',
                    active
                      ? 'text-[var(--tab-fg,var(--color-ink))]'
                      : 'text-paper/45 group-hover:text-paper/85',
                  )}
                >
                  {item.icon}
                </span>
              )}
              {item.label}
            </a>
          </Fragment>
        );
      })}
    </nav>
  );

  return (
    <header className="bg-ink text-paper sticky top-0 z-40 shadow-[inset_0_-1px_0_rgb(255_255_255/0.06)]">
      {/* faint top sheen so the strip reads as a surface, not a flat fill */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-white/[0.04] to-transparent"
      />
      <div className="relative mx-auto flex max-w-7xl flex-wrap items-stretch gap-x-6 px-4 md:h-16 md:flex-nowrap md:px-8">
        <a href="/" className="flex h-14 items-center text-xl md:h-auto">
          <DhondoLogo suffix={logoSuffix} tone="paper" />
        </a>

        {/* desktop: tabs beside the logo; they scroll sideways when there are more than fit (padding keeps the active tab's shoulders) */}
        <div className="scrollbar-hide -mx-4 hidden min-w-0 flex-1 overflow-x-auto px-4 md:block">
          {tabs}
        </div>

        <div className="ml-auto flex h-14 items-center gap-3 md:h-auto">
          {actions}
          {viewer ? (
            <Dropdown.Root>
              <AriaButton
                aria-label="Your account"
                className="outline-focus-ring hover:ring-marigold/60 cursor-pointer rounded-full p-0.5 ring-1 ring-white/15 transition focus-visible:outline-2 focus-visible:outline-offset-2"
              >
                <Avatar
                  size="sm"
                  initials={initialsOf(viewer)}
                  contentClassName="bg-marigold text-ink"
                />
              </AriaButton>
              <Dropdown.Popover className="w-64">
                <div className="border-secondary flex flex-col border-b px-4 py-3">
                  <span className="text-primary truncate text-sm font-semibold">
                    {viewer.name ?? 'Hey there'}
                  </span>
                  <span className="text-tertiary truncate text-sm">{viewer.email}</span>
                </div>
                <Dropdown.Menu
                  onAction={(key) => {
                    if (key === 'account') router.push(accountHref);
                    if (key === 'sign-out') startSignOut(() => signOut());
                  }}
                >
                  <Dropdown.Item id="account" icon={User01} label="Account" />
                  <Dropdown.Item
                    id="sign-out"
                    icon={LogOut01}
                    label={signingOut ? 'Signing out…' : 'Sign out'}
                  />
                </Dropdown.Menu>
              </Dropdown.Popover>
            </Dropdown.Root>
          ) : (
            <a
              href={signInHref}
              className="liquid-glass text-paper outline-focus-ring rounded-full px-4 py-2 text-sm font-semibold transition hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2"
            >
              Sign in
            </a>
          )}
        </div>

        {/* mobile: tabs on their own row, scrolling sideways */}
        <div className="scrollbar-hide -mx-4 h-14 w-[calc(100%+2rem)] overflow-x-auto px-4 md:hidden">
          {tabs}
        </div>
      </div>
    </header>
  );
}
