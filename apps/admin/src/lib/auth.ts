import { createAuth } from '@dhondo/auth-kit';

/**
 * The admin panel is invite-only: only people with the admin role can sign in
 * (give the first one access with `bun run --cwd apps/api make-admin <email>`).
 */
const PUBLIC_PATHS = ['/sign-in', '/auth/sign-out'];

export const auth = createAuth('admin', {
  isPublic: (pathname) => PUBLIC_PATHS.includes(pathname),
  homePath: '/',
});
