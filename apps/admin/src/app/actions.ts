'use server';

import { revalidatePath } from 'next/cache';
import {
  cancelJobBody,
  captainDecisionBody,
  cityBody,
  idSchema,
  inviteUserBody,
  moderateReviewBody,
  serviceBody,
  updateCityBody,
  updateServiceBody,
  updateUserBody,
  type CancelJobBody,
  type CaptainDecisionBody,
  type CaptainProfile,
  type CityBody,
  type InviteUserBody,
  type ModerateReviewBody,
  type Paginated,
  type PublicUser,
  type ServiceBody,
  type UpdateCityBody,
  type UpdateServiceBody,
  type UpdateUserBody,
} from '@dhondo/shared';
import { auth } from '@/lib/auth';

// Server actions for every admin page.
// Each one checks auth itself: never rely on proxy.ts alone. The api checks the
// admin role again on every call.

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

/** Change someone's roles, or block / unblock them. */
export async function updateUser(userId: string, change: UpdateUserBody) {
  return auth.act(async () => {
    await auth.api(`/v1/admin/users/${encodeURIComponent(userId)}`, {
      method: 'PATCH',
      body: updateUserBody.parse(change),
    });
  });
}

/** Add someone by email with roles, or add roles to someone who is already here. */
export async function inviteUser(input: InviteUserBody) {
  const body = inviteUserBody.safeParse(input);
  if (!body.success) return { ok: false as const, message: body.error.issues[0]!.message };
  return auth.actFor(async () => {
    const result = await auth.api<{ user: PublicUser; created: boolean }>('/v1/admin/users', {
      method: 'POST',
      body: body.data,
    });
    revalidatePath('/squad');
    return result;
  });
}

// ---------- Captains ----------

/**
 * Approve, request changes, reject, suspend or reinstate a Captain. The api
 * emails them. Hands back the next Captain in the review queue, if any.
 */
export async function decideCaptain(captainId: string, input: CaptainDecisionBody) {
  const body = captainDecisionBody.safeParse(input);
  if (!body.success) return { ok: false as const, message: body.error.issues[0]!.message };
  return auth.actFor(async () => {
    const id = idSchema.parse(captainId);
    await auth.api(`/v1/admin/captains/${id}/decision`, { method: 'POST', body: body.data });
    const queue = await auth.api<Paginated<CaptainProfile>>(
      '/v1/admin/captains?status=submitted&page=1',
    );
    revalidatePath('/captains');
    revalidatePath('/');
    return { nextId: queue.items.find((p) => p.userId !== id)?.userId ?? null };
  });
}

// ---------- Jobs and reviews ----------

export async function cancelJob(jobId: string, input: CancelJobBody) {
  const body = cancelJobBody.safeParse(input);
  if (!body.success) return { ok: false as const, message: body.error.issues[0]!.message };
  return auth.act(async () => {
    await auth.api(`/v1/jobs/${idSchema.parse(jobId)}/cancel`, { method: 'POST', body: body.data });
    revalidatePath('/jobs');
  });
}

export async function moderateReview(reviewId: string, input: ModerateReviewBody) {
  const body = moderateReviewBody.safeParse(input);
  if (!body.success) return { ok: false as const, message: body.error.issues[0]!.message };
  return auth.act(async () => {
    await auth.api(`/v1/admin/reviews/${idSchema.parse(reviewId)}`, {
      method: 'PATCH',
      body: body.data,
    });
    revalidatePath('/reviews');
  });
}

// ---------- Catalog ----------

export async function saveService(
  serviceId: string | null,
  input: ServiceBody | UpdateServiceBody,
) {
  const body = serviceId ? updateServiceBody.safeParse(input) : serviceBody.safeParse(input);
  if (!body.success) return { ok: false as const, message: body.error.issues[0]!.message };
  return auth.act(async () => {
    if (serviceId) {
      await auth.api(`/v1/admin/services/${idSchema.parse(serviceId)}`, {
        method: 'PATCH',
        body: body.data,
      });
    } else {
      await auth.api('/v1/admin/services', { method: 'POST', body: body.data });
    }
    revalidatePath('/catalog');
  });
}

export async function saveCity(cityId: string | null, input: CityBody | UpdateCityBody) {
  const body = cityId ? updateCityBody.safeParse(input) : cityBody.safeParse(input);
  if (!body.success) return { ok: false as const, message: body.error.issues[0]!.message };
  return auth.act(async () => {
    if (cityId) {
      await auth.api(`/v1/admin/cities/${idSchema.parse(cityId)}`, {
        method: 'PATCH',
        body: body.data,
      });
    } else {
      await auth.api('/v1/admin/cities', { method: 'POST', body: body.data });
    }
    revalidatePath('/catalog');
    revalidatePath('/');
  });
}
