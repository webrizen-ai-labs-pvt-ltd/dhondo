import { offerBody } from '@dhondo/shared';
import { json, readBody, route } from '@/lib/http';
import { toObjectId } from '@/lib/ids';
import { viewerFrom } from '@/lib/viewer';
import { sendOffer, withdrawOffer } from '@/modules/jobs/jobs.service';

type P = { params: Promise<{ id: string }> };

/** A Captain sends or updates their offer. */
export const POST = route<P>(async (request, { params }) => {
  const viewer = await viewerFrom(request, ['captain']);
  const id = toObjectId((await params).id, 'request');
  return json({ job: await sendOffer(viewer, id, await readBody(request, offerBody)) });
});

/** A Captain withdraws their open offer. */
export const DELETE = route<P>(async (request, { params }) => {
  const viewer = await viewerFrom(request, ['captain']);
  return json({ job: await withdrawOffer(viewer, toObjectId((await params).id, 'request')) });
});
