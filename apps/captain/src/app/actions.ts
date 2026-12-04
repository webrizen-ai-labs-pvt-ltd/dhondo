'use server';

import { revalidatePath } from 'next/cache';
import type {
  CaptainProfile,
  FileInfo,
  JobView,
  OfferBody,
  PublicUser,
  UpdateCaptainProfileBody,
} from '@dhondo/shared';
import { auth } from '@/lib/auth';

// Server actions for sign-in, the account page, the Captain profile and jobs.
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

// ---------- Captain profile ----------

/** Uploads one photo (avatar or ID). Used by PhotoInput. */
export async function uploadPhoto(form: FormData) {
  return auth.actFor(
    async () =>
      (await auth.api<{ file: FileInfo }>('/v1/files', { method: 'POST', body: form })).file,
  );
}

/** Saves some profile fields (one wizard step at a time). */
export async function saveProfile(change: UpdateCaptainProfileBody) {
  return auth.actFor(async () => {
    const { profile } = await auth.api<{ profile: CaptainProfile }>('/v1/captain/profile', {
      method: 'PATCH',
      body: change,
    });
    // The name shows in the header, which reads it from the pass.
    if (change.name !== undefined) await auth.refreshNow();
    revalidatePath('/', 'layout');
    return profile;
  });
}

/** Sends the profile to our team. */
export async function submitProfile() {
  return auth.act(async () => {
    await auth.api('/v1/captain/profile/submit', { method: 'POST' });
    revalidatePath('/', 'layout');
  });
}

// ---------- Jobs ----------

const jobPath = (jobId: string) => `/v1/jobs/${encodeURIComponent(jobId)}`;

function jobAction(jobId: string, run: () => Promise<unknown>) {
  return auth.act(async () => {
    await run();
    revalidatePath(`/jobs/${jobId}`);
    revalidatePath('/jobs');
    revalidatePath('/my-jobs');
    revalidatePath('/');
  });
}

export async function sendOffer(jobId: string, offer: OfferBody) {
  return jobAction(jobId, () =>
    auth.api<{ job: JobView }>(`${jobPath(jobId)}/offers`, { method: 'POST', body: offer }),
  );
}

export async function withdrawOffer(jobId: string) {
  return jobAction(jobId, () =>
    auth.api<{ job: JobView }>(`${jobPath(jobId)}/offers`, { method: 'DELETE' }),
  );
}

export async function completeJob(jobId: string) {
  return jobAction(jobId, () =>
    auth.api<{ job: JobView }>(`${jobPath(jobId)}/complete`, { method: 'POST' }),
  );
}

export async function cancelJob(jobId: string, reason: string) {
  return jobAction(jobId, () =>
    auth.api<{ job: JobView }>(`${jobPath(jobId)}/cancel`, { method: 'POST', body: { reason } }),
  );
}
