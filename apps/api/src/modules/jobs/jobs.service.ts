import { ObjectId, type Filter } from 'mongodb';
import {
  JOB_OPEN_HOURS,
  JOB_STATUS_LABELS,
  isCustomerReady,
  type AppId,
  type CancelJobBody,
  type CreateJobBody,
  type JobStatus,
  type JobView,
  type ListJobsQuery,
  type OfferBody,
  type OfferView,
  type Paginated,
  type ReviewBody,
} from '@dhondo/shared';
import { notify, noticeEmail } from '../../emails/notice';
import { db, type CaptainProfileDoc, type JobDoc, type OfferDoc, type UserDoc } from '../../lib/db';
import { env } from '../../lib/env';
import { ApiError } from '../../lib/http';
import { hex, toObjectId } from '../../lib/ids';
import { rateLimit } from '../../lib/rate-limit';
import { findCity, findService } from '../catalog/catalog.service';
import { captainCards, refreshRating } from '../captains/captains.service';
import { assertOwnFile } from '../files/files.service';
import { toReviewView } from '../reviews/reviews.service';

export const PAGE_SIZE = 20;
const DAY = 24 * 60 * 60;

/** Who is looking, and through which app. The app decides which rules apply. */
export interface Viewer {
  user: UserDoc;
  app: AppId;
}

const notFound = () => new ApiError(404, 'not_found', 'No request with that id.');

export const effectiveStatus = (job: Pick<JobDoc, 'status' | 'expiresAt'>, now = new Date()): JobStatus =>
  job.status === 'open' && job.expiresAt <= now ? 'expired' : job.status;

const isOpen = (job: JobDoc) => effectiveStatus(job) === 'open';

async function approvedProfile(userId: ObjectId): Promise<CaptainProfileDoc | null> {
  const profile = await (await db()).captainProfiles.findOne({ _id: userId });
  return profile?.status === 'approved' ? profile : null;
}

/** A Captain can work a job if it is in their city and one of their skills. */
const matches = (job: JobDoc, profile: CaptainProfileDoc, captain: UserDoc) =>
  Boolean(captain.cityId?.equals(job.cityId) && profile.serviceIds.some((id) => id.equals(job.serviceId)));

// ---------- building the view ----------

async function buildViews(viewer: Viewer, jobs: JobDoc[], withOffers: boolean): Promise<JobView[]> {
  if (!jobs.length) return [];
  const { services, cities, users, offers, reviews } = await db();
  const ids = jobs.map((j) => j._id);
  const [svc, cty, customers, allOffers, revs] = await Promise.all([
    services.find({ _id: { $in: [...new Set(jobs.map((j) => j.serviceId))] } }).toArray(),
    cities.find({ _id: { $in: [...new Set(jobs.map((j) => j.cityId))] } }).toArray(),
    users.find({ _id: { $in: jobs.map((j) => j.customerId) } }).toArray(),
    offers.find({ jobId: { $in: ids } }).sort({ createdAt: 1 }).toArray(),
    reviews.find({ jobId: { $in: ids } }).toArray(),
  ]);
  const cards = await captainCards([
    ...allOffers.map((o) => o.captainId),
    ...jobs.flatMap((j) => (j.captainId ? [j.captainId] : [])),
  ]);
  const captainUsers = await users
    .find({ _id: { $in: jobs.flatMap((j) => (j.captainId ? [j.captainId] : [])) } }, { projection: { phone: 1 } })
    .toArray();
  const captainPhones = new Map(captainUsers.map((u) => [u._id.toHexString(), u.phone ?? null]));
  const profile = viewer.app === 'captain' ? await approvedProfile(viewer.user._id) : null;

  const byId = <T extends { _id: ObjectId }>(list: T[]) => new Map(list.map((d) => [d._id.toHexString(), d]));
  const svcById = byId(svc);
  const cityById = byId(cty);
  const customerById = byId(customers);
  const me = viewer.user._id;
  const isAdmin = viewer.app === 'admin';

  return jobs.map((job) => {
    const status = effectiveStatus(job);
    const isCustomer = viewer.app === 'web' && job.customerId.equals(me);
    const isBookedCaptain = viewer.app === 'captain' && Boolean(job.captainId?.equals(me));
    const booked = status === 'booked' || status === 'done';
    const jobOffers = allOffers.filter((o) => o.jobId.equals(job._id));
    const toOffer = (o: OfferDoc): OfferView => ({
      id: o._id.toHexString(),
      jobId: o.jobId.toHexString(),
      captain: cards.get(o.captainId.toHexString()) ?? {
        userId: o.captainId.toHexString(),
        name: 'Captain',
        photoFileId: null,
        experienceYears: null,
        languages: [],
        rating: { average: 0, count: 0 },
        jobsDone: 0,
        phone: null,
      },
      visitFee: o.visitFee,
      note: o.note,
      status: o.status,
      createdAt: o.createdAt.toISOString(),
    });
    const myOfferDoc = viewer.app === 'captain' ? jobOffers.find((o) => o.captainId.equals(me)) : undefined;
    const review = revs.find((r) => r.jobId.equals(job._id));
    const customer = customerById.get(job.customerId.toHexString());
    const bookedCard = job.captainId ? cards.get(job.captainId.toHexString()) : undefined;
    const showCaptainPhone = booked && (isCustomer || isAdmin);
    const showCustomerPhone = isCustomer || isAdmin || (isBookedCaptain && booked);
    const service = svcById.get(job.serviceId.toHexString());
    const city = cityById.get(job.cityId.toHexString());
    const canOffer =
      viewer.app === 'captain' &&
      status === 'open' &&
      Boolean(profile && matches(job, profile, viewer.user)) &&
      !job.customerId.equals(me) &&
      (!myOfferDoc || myOfferDoc.status !== 'declined');

    return {
      id: job._id.toHexString(),
      status,
      service: { id: job.serviceId.toHexString(), name: service?.name ?? 'Service', icon: service?.icon ?? 'tool' },
      city: { id: job.cityId.toHexString(), name: city?.name ?? '' },
      area: job.area,
      title: job.title,
      details: job.details,
      when: job.when,
      photoFileIds: job.photoFileIds.map((id) => id.toHexString()),
      createdAt: job.createdAt.toISOString(),
      expiresAt: job.expiresAt.toISOString(),
      bookedAt: job.bookedAt?.toISOString() ?? null,
      doneAt: job.doneAt?.toISOString() ?? null,
      cancelledAt: job.cancelledAt?.toISOString() ?? null,
      cancelledBy: job.cancelledBy,
      cancelReason: job.cancelReason,
      customer: {
        id: job.customerId.toHexString(),
        name: customer?.name ?? 'Customer',
        phone: showCustomerPhone ? (customer?.phone ?? null) : null,
      },
      captain: bookedCard
        ? { ...bookedCard, phone: showCaptainPhone ? (captainPhones.get(bookedCard.userId) ?? null) : null }
        : null,
      offerCount: jobOffers.filter((o) => o.status === 'pending' || o.status === 'accepted').length,
      offers: withOffers && (isCustomer || isAdmin) ? jobOffers.filter((o) => isAdmin || o.status !== 'withdrawn').map(toOffer) : null,
      myOffer: myOfferDoc ? toOffer(myOfferDoc) : null,
      review: review && (review.status === 'visible' || isCustomer || isAdmin || isBookedCaptain)
        ? toReviewView(review, customer?.name ?? 'Customer')
        : null,
      can: {
        cancel:
          (isCustomer && (status === 'open' || status === 'booked')) ||
          (isBookedCaptain && status === 'booked') ||
          (isAdmin && (status === 'open' || status === 'booked')),
        complete: (isCustomer || isBookedCaptain) && status === 'booked',
        review: isCustomer && status === 'done' && !review,
        offer: canOffer,
      },
    };
  });
}

/** Loads a job and checks the viewer may see it. */
async function loadForViewer(viewer: Viewer, id: ObjectId): Promise<JobDoc> {
  const { jobs, offers } = await db();
  const job = await jobs.findOne({ _id: id });
  if (!job) throw notFound();
  if (viewer.app === 'admin') return job;
  if (viewer.app === 'web') {
    if (!job.customerId.equals(viewer.user._id)) throw notFound();
    return job;
  }
  // Captain app: their own booked job, a job they offered on, or an open job they could take.
  if (job.captainId?.equals(viewer.user._id)) return job;
  if (await offers.findOne({ jobId: id, captainId: viewer.user._id })) return job;
  const profile = await approvedProfile(viewer.user._id);
  if (profile && isOpen(job) && matches(job, profile, viewer.user)) return job;
  throw notFound();
}

export async function getJob(viewer: Viewer, id: ObjectId): Promise<JobView> {
  const job = await loadForViewer(viewer, id);
  return (await buildViews(viewer, [job], true))[0]!;
}

async function page(viewer: Viewer, filter: Filter<JobDoc>, query: ListJobsQuery): Promise<Paginated<JobView>> {
  const { jobs } = await db();
  const now = new Date();
  const f: Filter<JobDoc> = { ...filter };
  if (query.status === 'expired') Object.assign(f, { status: 'open', expiresAt: { $lte: now } });
  else if (query.status === 'open') Object.assign(f, { status: 'open', expiresAt: { $gt: now } });
  else if (query.status) f.status = query.status;
  const [docs, total] = await Promise.all([
    jobs.find(f).sort({ createdAt: -1 }).skip((query.page - 1) * PAGE_SIZE).limit(PAGE_SIZE).toArray(),
    jobs.countDocuments(f),
  ]);
  return { items: await buildViews(viewer, docs, false), page: query.page, pageSize: PAGE_SIZE, total };
}

/** A customer's own requests. */
export const listCustomerJobs = (viewer: Viewer, query: ListJobsQuery) =>
  page(viewer, { customerId: viewer.user._id }, query);

/** Every request, for admins. */
export const listAllJobs = (viewer: Viewer, query: ListJobsQuery) => page(viewer, {}, query);

/** Open requests a Captain can answer: their city, their skills, not their own, not expired. */
export async function captainFeed(viewer: Viewer): Promise<JobView[]> {
  const profile = await approvedProfile(viewer.user._id);
  if (!profile) throw new ApiError(403, 'not_approved', 'Requests show up here once our team approves your profile.');
  if (!viewer.user.cityId) return [];
  const docs = await (await db()).jobs
    .find({
      status: 'open',
      expiresAt: { $gt: new Date() },
      cityId: viewer.user.cityId,
      serviceId: { $in: profile.serviceIds },
      customerId: { $ne: viewer.user._id },
    })
    .sort({ createdAt: -1 })
    .limit(50)
    .toArray();
  return buildViews(viewer, docs, false);
}

/** Jobs a Captain has offered on or been booked for, newest first. */
export async function captainJobs(viewer: Viewer, query: ListJobsQuery): Promise<Paginated<JobView>> {
  const offered = await (await db()).offers
    .find({ captainId: viewer.user._id }, { projection: { jobId: 1 } })
    .toArray();
  return page(viewer, { $or: [{ captainId: viewer.user._id }, { _id: { $in: offered.map((o) => o.jobId) } }] }, query);
}

// ---------- actions ----------

/** A customer asks for help. */
export async function createJob(viewer: Viewer, body: CreateJobBody & { details: string; photoFileIds: string[] }): Promise<JobView> {
  const { user } = viewer;
  const publicish = { name: user.name, phone: user.phone ?? null, cityId: hex(user.cityId), area: user.area ?? null };
  if (!isCustomerReady(publicish) || !user.cityId) {
    throw new ApiError(400, 'profile_incomplete', 'Add your name, mobile number and area first.');
  }
  await rateLimit(`job:create:${user._id.toHexString()}`, 10, DAY);
  const service = await findService(toObjectId(body.serviceId, 'service'));
  const city = await findCity(user.cityId, true);
  const photoIds = [...new Set(body.photoFileIds)].map((id) => toObjectId(id, 'photo'));
  await Promise.all(photoIds.map((id) => assertOwnFile(id, user._id, 'job-photo')));

  const now = new Date();
  const job: JobDoc = {
    _id: new ObjectId(),
    customerId: user._id,
    serviceId: service._id,
    cityId: city._id,
    area: body.area,
    title: body.title,
    details: body.details,
    when: body.when,
    photoFileIds: photoIds,
    status: 'open',
    captainId: null,
    acceptedOfferId: null,
    createdAt: now,
    expiresAt: new Date(now.getTime() + JOB_OPEN_HOURS * 60 * 60 * 1000),
    bookedAt: null,
    doneAt: null,
    cancelledAt: null,
    cancelledBy: null,
    cancelReason: null,
  };
  const { jobs, captainProfiles, users } = await db();
  await jobs.insertOne(job);

  // Tell matching Captains. Capped, so a busy city can't flood the mail server.
  const profiles = await captainProfiles
    .find({ status: 'approved', serviceIds: service._id }, { projection: { _id: 1 } })
    .limit(500)
    .toArray();
  const nearby = await users
    .find({ _id: { $in: profiles.map((p) => p._id), $ne: user._id }, cityId: city._id, status: 'active' })
    .limit(50)
    .toArray();
  for (const captain of nearby) {
    notify(
      noticeEmail({
        to: captain.email,
        title: `New ${service.name.toLowerCase()} request in ${job.area}`,
        lines: [`"${job.title}". Send your visit fee before other Captains do.`],
        cta: { label: 'See the request', url: `${env().CAPTAIN_URL}/jobs/${job._id.toHexString()}` },
      }),
    );
  }
  return getJob(viewer, job._id);
}

/** A Captain sends (or updates) their offer on an open request. */
export async function sendOffer(viewer: Viewer, jobId: ObjectId, body: OfferBody & { visitFee: number; note: string }) {
  const { jobs, offers, users } = await db();
  const profile = await approvedProfile(viewer.user._id);
  if (!profile) throw new ApiError(403, 'not_approved', 'You can send offers once our team approves your profile.');
  const job = await jobs.findOne({ _id: jobId });
  if (!job || !matches(job, profile, viewer.user)) throw notFound();
  if (job.customerId.equals(viewer.user._id)) throw new ApiError(400, 'own_job', "You can't offer on your own request.");
  if (!isOpen(job)) throw new ApiError(409, 'not_open', 'This request is no longer taking offers.');
  await rateLimit(`offer:${viewer.user._id.toHexString()}`, 60, DAY);

  const now = new Date();
  const existing = await offers.findOne({ jobId, captainId: viewer.user._id });
  if (existing?.status === 'declined' || existing?.status === 'accepted') {
    throw new ApiError(409, 'not_open', 'This request is no longer taking offers.');
  }
  await offers.updateOne(
    { jobId, captainId: viewer.user._id },
    {
      $set: { visitFee: body.visitFee, note: body.note, status: 'pending', updatedAt: now },
      $setOnInsert: { _id: new ObjectId(), createdAt: now },
    },
    { upsert: true },
  );

  if (!existing) {
    const customer = await users.findOne({ _id: job.customerId });
    if (customer) {
      notify(
        noticeEmail({
          to: customer.email,
          title: `${viewer.user.name ?? 'A Captain'} can help: ₹${body.visitFee} visit fee`,
          lines: [`You have a new offer on "${job.title}". Compare offers and pick the Captain you like.`],
          note: body.note || null,
          noteLabel: 'Their note',
          cta: { label: 'See offers', url: `${env().WEB_URL}/requests/${job._id.toHexString()}` },
        }),
      );
    }
  }
  return getJob(viewer, jobId);
}

export async function withdrawOffer(viewer: Viewer, jobId: ObjectId) {
  const { offers } = await db();
  const result = await offers.updateOne(
    { jobId, captainId: viewer.user._id, status: 'pending' },
    { $set: { status: 'withdrawn', updatedAt: new Date() } },
  );
  if (!result.matchedCount) throw new ApiError(409, 'no_offer', 'You have no open offer on this request.');
  return getJob(viewer, jobId);
}

/** The customer picks one offer. The job is booked with that Captain; other offers are declined. */
export async function acceptOffer(viewer: Viewer, jobId: ObjectId, offerId: ObjectId) {
  const { jobs, offers, users } = await db();
  const job = await loadForViewer(viewer, jobId);
  if (!isOpen(job)) throw new ApiError(409, 'not_open', 'This request is no longer open.');
  const offer = await offers.findOne({ _id: offerId, jobId, status: 'pending' });
  if (!offer) throw new ApiError(409, 'offer_gone', 'That Captain withdrew their offer. Pick another one.');
  const stillApproved = await approvedProfile(offer.captainId);
  if (!stillApproved) throw new ApiError(409, 'offer_gone', "That Captain can't take jobs right now. Pick another one.");

  const now = new Date();
  const booked = await jobs.findOneAndUpdate(
    { _id: jobId, status: 'open', expiresAt: { $gt: now } },
    { $set: { status: 'booked', captainId: offer.captainId, acceptedOfferId: offer._id, bookedAt: now } },
    { returnDocument: 'after' },
  );
  if (!booked) throw new ApiError(409, 'not_open', 'This request is no longer open.');
  await offers.updateOne({ _id: offer._id }, { $set: { status: 'accepted', updatedAt: now } });
  await offers.updateMany(
    { jobId, _id: { $ne: offer._id }, status: 'pending' },
    { $set: { status: 'declined', updatedAt: now } },
  );

  const captain = await users.findOne({ _id: offer.captainId });
  if (captain) {
    notify(
      noticeEmail({
        to: captain.email,
        title: `You got the job: ${job.title}`,
        lines: [
          `${viewer.user.name ?? 'The customer'} picked your offer (₹${offer.visitFee} visit fee).`,
          `Call them on ${viewer.user.phone ?? 'the number in the app'} to fix a time. Their area: ${job.area}.`,
        ],
        cta: { label: 'Open the job', url: `${env().CAPTAIN_URL}/jobs/${jobId.toHexString()}` },
      }),
    );
  }
  return getJob(viewer, jobId);
}

/** Cancel a request: the customer (open or booked), the booked Captain, or an admin. */
export async function cancelJob(viewer: Viewer, jobId: ObjectId, body: CancelJobBody) {
  const { jobs, offers, users } = await db();
  const job = await loadForViewer(viewer, jobId);
  const view = (await buildViews(viewer, [job], false))[0]!;
  if (!view.can.cancel) throw new ApiError(409, 'cannot_cancel', `A request that is "${JOB_STATUS_LABELS[view.status].toLowerCase()}" can't be cancelled.`);

  const by = viewer.app === 'web' ? 'customer' : viewer.app === 'captain' ? 'captain' : 'admin';
  const now = new Date();
  const after = await jobs.findOneAndUpdate(
    { _id: jobId, status: job.status },
    { $set: { status: 'cancelled', cancelledAt: now, cancelledBy: by, cancelReason: body.reason } },
    { returnDocument: 'after' },
  );
  if (!after) throw new ApiError(409, 'changed', 'This request just changed. Reload and try again.');
  await offers.updateMany({ jobId, status: 'pending' }, { $set: { status: 'declined', updatedAt: now } });

  // Tell the other side(s).
  const who = { customer: 'The customer', captain: 'The Captain', admin: 'The Dhondo team' }[by];
  const recipients: { id: ObjectId; url: string }[] = [];
  if (by !== 'customer') recipients.push({ id: job.customerId, url: `${env().WEB_URL}/requests/${jobId.toHexString()}` });
  if (by !== 'captain' && job.captainId) recipients.push({ id: job.captainId, url: `${env().CAPTAIN_URL}/jobs/${jobId.toHexString()}` });
  for (const r of recipients) {
    const person = await users.findOne({ _id: r.id });
    if (!person) continue;
    notify(
      noticeEmail({
        to: person.email,
        title: `Cancelled: ${job.title}`,
        lines: [`${who} cancelled this request.`],
        note: body.reason,
        noteLabel: 'Reason',
        cta: { label: 'Open it', url: r.url },
      }),
    );
  }
  return getJob(viewer, jobId);
}

/** The customer or the booked Captain marks the job done. */
export async function completeJob(viewer: Viewer, jobId: ObjectId) {
  const { jobs, captainProfiles, users } = await db();
  const job = await loadForViewer(viewer, jobId);
  const view = (await buildViews(viewer, [job], false))[0]!;
  if (!view.can.complete) throw new ApiError(409, 'cannot_complete', 'Only a booked job can be marked done.');
  const now = new Date();
  const after = await jobs.findOneAndUpdate(
    { _id: jobId, status: 'booked' },
    { $set: { status: 'done', doneAt: now } },
    { returnDocument: 'after' },
  );
  if (!after) throw new ApiError(409, 'changed', 'This job just changed. Reload and try again.');
  if (job.captainId) await captainProfiles.updateOne({ _id: job.captainId }, { $inc: { jobsDone: 1 } });

  const customer = await users.findOne({ _id: job.customerId });
  if (customer) {
    notify(
      noticeEmail({
        to: customer.email,
        title: `How did it go? Rate your Captain`,
        lines: [`"${job.title}" is marked done. A quick rating helps your neighbours pick well.`],
        cta: { label: 'Rate the Captain', url: `${env().WEB_URL}/requests/${jobId.toHexString()}` },
      }),
    );
  }
  return getJob(viewer, jobId);
}

/** The customer rates the Captain, once, after the job is done. */
export async function reviewJob(viewer: Viewer, jobId: ObjectId, body: ReviewBody & { rating: number; text: string }) {
  const { reviews, users } = await db();
  const job = await loadForViewer(viewer, jobId);
  const view = (await buildViews(viewer, [job], false))[0]!;
  if (!view.can.review || !job.captainId) throw new ApiError(409, 'cannot_review', 'You can rate the Captain once the job is done.');
  const now = new Date();
  try {
    await reviews.insertOne({
      _id: new ObjectId(),
      jobId,
      captainId: job.captainId,
      customerId: viewer.user._id,
      rating: body.rating,
      text: body.text,
      status: 'visible',
      hiddenReason: null,
      hiddenBy: null,
      createdAt: now,
      updatedAt: now,
    });
  } catch {
    throw new ApiError(409, 'cannot_review', 'You already rated this job.');
  }
  await refreshRating(job.captainId);
  const captain = await users.findOne({ _id: job.captainId });
  if (captain) {
    notify(
      noticeEmail({
        to: captain.email,
        title: `New ${body.rating}-star review`,
        lines: [`${viewer.user.name ?? 'A customer'} rated your work on "${job.title}".`],
        note: body.text || null,
        noteLabel: 'They wrote',
        cta: { label: 'See your reviews', url: `${env().CAPTAIN_URL}/reviews` },
      }),
    );
  }
  return getJob(viewer, jobId);
}
