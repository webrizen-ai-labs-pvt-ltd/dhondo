'use server';

import { revalidatePath } from 'next/cache';
import {
  updateMeBody,
  type ActionResult,
  type PublicUser,
  type UpdateMeBody,
} from '@dhondo/shared';
import { auth } from '@/lib/auth';

// Server actions for sign-in and the account page.
// Each one checks auth itself: never rely on proxy.ts alone.

export async function requestCode(email: string) {
  return auth.requestCode(email);
}

export async function verifyCode(email: string, code: string) {
  return auth.verifyCode(email, code);
}

export async function signOut() {
  return auth.signOut();
}

export async function updateName(name: string) {
  return auth.act(async () => {
    await auth.api<{ user: PublicUser }>('/v1/me', { method: 'PATCH', body: { name } });
    await auth.refreshNow();
  });
}

/** Name, mobile, city and area, from onboarding (also used to edit them later). */
export async function saveDetails(input: UpdateMeBody): Promise<ActionResult> {
  const parsed = updateMeBody.safeParse(input);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]!.message };
  const result = await auth.act(async () => {
    await auth.api<{ user: PublicUser }>('/v1/me', { method: 'PATCH', body: parsed.data });
    // A fresh pass, so the header shows the new name straight away.
    await auth.refreshNow();
  });
  if (result.ok) revalidatePath('/', 'layout');
  return result;
}

export async function endSession(sessionId: string) {
  return auth.act(async () => {
    await auth.api(`/v1/me/sessions/${encodeURIComponent(sessionId)}`, { method: 'DELETE' });
  });
}

export async function endOtherSessions() {
  return auth.act(async () => {
    await auth.api('/v1/me/sessions', { method: 'DELETE' });
  });
}
