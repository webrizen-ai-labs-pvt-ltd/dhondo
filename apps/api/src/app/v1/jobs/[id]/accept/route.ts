import { acceptOfferBody } from '@dhondo/shared';
import { json, readBody, route } from '@/lib/http';
import { toObjectId } from '@/lib/ids';
import { viewerFrom } from '@/lib/viewer';
import { acceptOffer } from '@/modules/jobs/jobs.service';

type P = { params: Promise<{ id: string }> };

/** The customer books a Captain by picking their offer. */
export const POST = route<P>(async (request, { params }) => {
  const viewer = await viewerFrom(request, ['web']);
  const id = toObjectId((await params).id, 'request');
  const { offerId } = await readBody(request, acceptOfferBody);
  return json({ job: await acceptOffer(viewer, id, toObjectId(offerId, 'offer')) });
});
