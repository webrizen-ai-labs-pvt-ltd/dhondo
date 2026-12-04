import type { NextRequest } from 'next/server';
import { auth } from '@/lib/auth';

/** Clears a dead session (signed out elsewhere, or blocked) and goes to sign in. */
export function GET(request: NextRequest) {
  return auth.signOutRoute(request);
}
