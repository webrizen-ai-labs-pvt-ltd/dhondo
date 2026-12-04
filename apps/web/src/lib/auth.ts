import { createAuth } from '@dhondo/auth-kit';

/** Pages anyone can visit. Everything else needs a signed-in customer. */
const PUBLIC_PATHS = ['/', '/sign-in', '/changelog', '/auth/sign-out'];

export const auth = createAuth('web', {
  isPublic: (pathname) => PUBLIC_PATHS.includes(pathname),
  homePath: '/requests',
});
