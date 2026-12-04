'use server';

import { revalidatePath } from 'next/cache';
import {
  cancelJobBody,
  createJobBody,
  idSchema,
  reviewBody,
  type ActionResult,
  type CreateJobBody,
  type FileInfo,
  type JobView,
  type ReviewBody,
} from '@dhondo/shared';
import { auth } from '@/lib/auth';

// Server actions for a customer's requests. Each one checks its input and
// goes through auth.api, which needs a signed-in customer: never rely on
// proxy.ts alone. The api decides what is allowed (see JobView.can).

const invalid = (message: string) => ({ ok: false as const, message });

const refresh = (jobId?: string) => {
  revalidatePath('/requests');
  if (jobId) revalidatePath(`/requests/${jobId}`);
};

/** A photo of the problem, for a new request. Always uploaded as a job photo. */
export async function uploadJobPhoto(form: FormData): Promise<ActionResult<FileInfo>> {
  const file = form.get('file');
  if (!(file instanceof Blob)) return invalid('Choose a photo.');
  const body = new FormData();
  body.set('kind', 'job-photo');
  body.set('file', file, 'photo.jpg');
  return auth.actFor(
    async () => (await auth.api<{ file: FileInfo }>('/v1/files', { method: 'POST', body })).file,
  );
}

export async function createRequest(input: CreateJobBody): Promise<ActionResult<{ id: string }>> {
  const parsed = createJobBody.safeParse(input);
  if (!parsed.success) return invalid(parsed.error.issues[0]!.message);
  const result = await auth.actFor(async () => {
    const { job } = await auth.api<{ job: JobView }>('/v1/jobs', {
      method: 'POST',
      body: parsed.data,
    });
    return { id: job.id };
  });
  if (result.ok) refresh();
  return result;
}

export async function bookOffer(jobId: string, offerId: string): Promise<ActionResult> {
  if (!idSchema.safeParse(jobId).success || !idSchema.safeParse(offerId).success) {
    return invalid('That offer is no longer here. Reload the page.');
  }
  const result = await auth.act(() =>
    auth.api(`/v1/jobs/${jobId}/accept`, { method: 'POST', body: { offerId } }),
  );
  if (result.ok) refresh(jobId);
  return result;
}

export async function cancelRequest(jobId: string, reason: string): Promise<ActionResult> {
  if (!idSchema.safeParse(jobId).success) return invalid('No request with that id.');
  const parsed = cancelJobBody.safeParse({ reason });
  if (!parsed.success) return invalid(parsed.error.issues[0]!.message);
  const result = await auth.act(() =>
    auth.api(`/v1/jobs/${jobId}/cancel`, { method: 'POST', body: parsed.data }),
  );
  if (result.ok) refresh(jobId);
  return result;
}

export async function completeRequest(jobId: string): Promise<ActionResult> {
  if (!idSchema.safeParse(jobId).success) return invalid('No request with that id.');
  const result = await auth.act(() => auth.api(`/v1/jobs/${jobId}/complete`, { method: 'POST' }));
  if (result.ok) refresh(jobId);
  return result;
}

export async function reviewRequest(jobId: string, input: ReviewBody): Promise<ActionResult> {
  if (!idSchema.safeParse(jobId).success) return invalid('No request with that id.');
  const parsed = reviewBody.safeParse(input);
  if (!parsed.success) return invalid(parsed.error.issues[0]!.message);
  const result = await auth.act(() =>
    auth.api(`/v1/jobs/${jobId}/review`, { method: 'POST', body: parsed.data }),
  );
  if (result.ok) refresh(jobId);
  return result;
}
