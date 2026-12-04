import type { NextRequest } from 'next/server';
import { auth } from '@/lib/auth';

/** Keeps passes fresh and sends signed-out people to /sign-in. */
export function proxy(request: NextRequest) {
  return auth.proxy(request);
}

export const config = {
  // Everything except Next.js internals and static files.
  matcher: ['/((?!_next/static|_next/image|favicon.ico|icon.svg|.*\\.(?:svg|png|jpg|jpeg|webp|ico|txt|xml)$).*)'],
};
