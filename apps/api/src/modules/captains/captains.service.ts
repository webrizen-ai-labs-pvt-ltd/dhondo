import { ObjectId, type Filter, type Sort } from 'mongodb';
import {
  CAPTAIN_DECISIONS_FROM,
  CAPTAIN_EDITABLE_WHEN_APPROVED,
  captainProfileGaps,
  isCaptainEditable,
  type CaptainCard,
  type CaptainDecisionBody,
  type CaptainProfile,
  type CaptainStatus,
  type ListCaptainsQuery,
  type Paginated,
  type PublicUser,
  type UpdateCaptainProfileBody,
} from '@dhondo/shared';
import { notify, noticeEmail } from '../../emails/notice';
import { db, type CaptainProfileDoc, type UserDoc } from '../../lib/db';
import { env } from '../../lib/env';
import { ApiError } from '../../lib/http';
import { hex, toObjectId } from '../../lib/ids';
import { findCity, findService } from '../catalog/catalog.service';
import { assertOwnFile, deleteFile } from '../files/files.service';
import { toPublicUser } from '../users/to-public-user';

export const PAGE_SIZE = 20;

const ratingOf = (doc: Pick<CaptainProfileDoc, 'ratingSum' | 'ratingCount'>) => ({
  average: doc.ratingCount ? Math.round((doc.ratingSum / doc.ratingCount) * 10) / 10 : 0,
  count: doc.ratingCount,
});

export function toCaptainProfile(doc: CaptainProfileDoc, user: UserDoc): CaptainProfile {
  const latest = [...doc.history].reverse().find((h) => h.by === 'admin' && h.note);
  return {
    userId: doc._id.toHexString(),
    email: user.email,
    status: doc.status,
    name: user.name,
    phone: user.phone ?? null,
    photoFileId: hex(doc.photoFileId),
    bio: doc.bio,
    experienceYears: doc.experienceYears,
    languages: doc.languages,
    serviceIds: doc.serviceIds.map((id) => id.toHexString()),
    cityId: hex(user.cityId),
    area: user.area ?? null,
    idDocument: doc.idDocument && {
      type: doc.idDocument.type,
      last4: doc.idDocument.last4,
      frontFileId: hex(doc.idDocument.frontFileId),
      selfieFileId: hex(doc.idDocument.selfieFileId),
    },
    latestNote: latest?.note ?? null,
    history: doc.history.map((h) => ({ status: h.status, at: h.at.toISOString(), note: h.note, by: h.by })),
    rating: ratingOf(doc),
    jobsDone: doc.jobsDone,
    createdAt: doc.createdAt.toISOString(),
    submittedAt: doc.submittedAt?.toISOString() ?? null,
    approvedAt: doc.approvedAt?.toISOString() ?? null,
  };
}

function newProfile(userId: ObjectId): CaptainProfileDoc {
  const now = new Date();
  return {
    _id: userId,
    status: 'draft',
    photoFileId: null,
    bio: null,
    experienceYears: null,
    languages: [],
    serviceIds: [],
    idDocument: null,
    history: [],
    ratingSum: 0,
    ratingCount: 0,
    jobsDone: 0,
    createdAt: now,
    updatedAt: now,
    submittedAt: null,
    approvedAt: null,
  };
}

/** The Captain's own profile, created as a draft the first time they look. */
export async function getOwnProfile(user: UserDoc): Promise<CaptainProfile> {
  const { captainProfiles } = await db();
  const { _id, ...fresh } = newProfile(user._id);
  const doc = await captainProfiles.findOneAndUpdate(
    { _id },
    { $setOnInsert: fresh },
    { upsert: true, returnDocument: 'after' },
  );
  return toCaptainProfile(doc!, user);
}

export async function findProfile(userId: ObjectId) {
  return (await db()).captainProfiles.findOne({ _id: userId });
}

export async function updateOwnProfile(user: UserDoc, change: UpdateCaptainProfileBody): Promise<CaptainProfile> {
  const { captainProfiles, users } = await db();
  await getOwnProfile(user); // make sure it exists
  const doc = (await captainProfiles.findOne({ _id: user._id }))!;

  if (!isCaptainEditable(doc.status)) {
    if (doc.status !== 'approved') {
      throw new ApiError(409, 'locked', 'Your profile is with our team right now. You can edit it once they reply.');
    }
    const allowed = new Set<string>(CAPTAIN_EDITABLE_WHEN_APPROVED);
    const blocked = Object.keys(change).filter((key) => change[key as keyof typeof change] !== undefined && !allowed.has(key));
    if (blocked.length) {
      throw new ApiError(409, 'locked', 'Your city and ID were checked by our team, so they can no longer be changed here. Contact us to change them.');
    }
  }

  const userSet: Partial<UserDoc> = {};
  const set: Partial<CaptainProfileDoc> = { updatedAt: new Date() };
  const oldFiles: (ObjectId | null)[] = [];

  if (change.name !== undefined) userSet.name = change.name;
  if (change.phone !== undefined) userSet.phone = change.phone;
  if (change.area !== undefined) userSet.area = change.area;
  if (change.cityId !== undefined) userSet.cityId = (await findCity(toObjectId(change.cityId, 'city')))._id;
  if (change.bio !== undefined) set.bio = change.bio;
  if (change.experienceYears !== undefined) set.experienceYears = Number(change.experienceYears);
  if (change.languages !== undefined) set.languages = [...new Set(change.languages)];
  if (change.serviceIds !== undefined) {
    const ids = [...new Set(change.serviceIds)].map((id) => toObjectId(id, 'service'));
    await Promise.all(ids.map((id) => findService(id)));
    set.serviceIds = ids;
  }
  if (change.photoFileId !== undefined) {
    const id = toObjectId(change.photoFileId, 'photo');
    await assertOwnFile(id, user._id, 'avatar');
    if (doc.photoFileId && !doc.photoFileId.equals(id)) oldFiles.push(doc.photoFileId);
    set.photoFileId = id;
  }
  if (change.idDocument !== undefined) {
    const front = toObjectId(change.idDocument.frontFileId, 'photo');
    const selfie = toObjectId(change.idDocument.selfieFileId, 'photo');
    await assertOwnFile(front, user._id, 'id-front');
    await assertOwnFile(selfie, user._id, 'id-selfie');
    const before = doc.idDocument;
    if (before?.frontFileId && !before.frontFileId.equals(front)) oldFiles.push(before.frontFileId);
    if (before?.selfieFileId && !before.selfieFileId.equals(selfie)) oldFiles.push(before.selfieFileId);
    set.idDocument = { type: change.idDocument.type, last4: change.idDocument.last4, frontFileId: front, selfieFileId: selfie };
  }

  if (Object.keys(userSet).length) await users.updateOne({ _id: user._id }, { $set: { ...userSet, updatedAt: new Date() } });
  const after = await captainProfiles.findOneAndUpdate({ _id: user._id }, { $set: set }, { returnDocument: 'after' });
  await Promise.all(oldFiles.map(deleteFile));
  const freshUser = (await users.findOne({ _id: user._id }))!;
  return toCaptainProfile(after!, freshUser);
}

async function adminEmails(): Promise<string[]> {
  const admins = await (await db()).users
    .find({ roles: 'admin', status: 'active' }, { projection: { email: 1 } })
    .toArray();
  return admins.map((a) => a.email);
}

/** The Captain sends their profile to our team. */
export async function submitOwnProfile(user: UserDoc): Promise<CaptainProfile> {
  const { captainProfiles } = await db();
  const current = await getOwnProfile(user);
  if (!isCaptainEditable(current.status)) {
    throw new ApiError(409, 'not_editable', 'Your profile has already been sent.');
  }
  const gaps = captainProfileGaps(current);
  if (gaps.length) throw new ApiError(400, 'incomplete', gaps[0]!.message);

  const now = new Date();
  const after = await captainProfiles.findOneAndUpdate(
    { _id: user._id, status: { $in: ['draft', 'changes_requested'] } },
    {
      $set: { status: 'submitted', submittedAt: now, updatedAt: now },
      $push: { history: { status: 'submitted', at: now, note: null, by: 'captain', actorId: user._id } },
    },
    { returnDocument: 'after' },
  );
  if (!after) throw new ApiError(409, 'not_editable', 'Your profile has already been sent.');

  notify(
    noticeEmail({
      to: user.email,
      title: 'We got your Captain profile',
      lines: [
        'Thanks! Our team will check your details and ID, usually within two working days.',
        'We will email you as soon as there is news. You can see where things stand in the Captain app.',
      ],
      cta: { label: 'Open Dhondo Captain', url: env().CAPTAIN_URL },
    }),
  );
  for (const to of await adminEmails()) {
    notify(
      noticeEmail({
        to,
        title: `New Captain to review: ${user.name ?? user.email}`,
        lines: ['A Captain has sent their profile and ID for review.'],
        cta: { label: 'Review in the admin panel', url: `${env().ADMIN_URL}/captains/${user._id.toHexString()}` },
      }),
    );
  }
  return toCaptainProfile(after, user);
}

// ---------- admin ----------

const escapeRegex = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export async function listCaptains(query: ListCaptainsQuery): Promise<Paginated<CaptainProfile>> {
  const { captainProfiles, users } = await db();
  const filter: Filter<CaptainProfileDoc> = { status: query.status };
  if (query.q) {
    const pattern = new RegExp(escapeRegex(query.q), 'i');
    const matching = await users
      .find({ $or: [{ email: pattern }, { name: pattern }] }, { projection: { _id: 1 } })
      .limit(500)
      .toArray();
    filter._id = { $in: matching.map((u) => u._id) };
  }
  // The queue is first come, first served; other lists show the newest first.
  const sort: Sort = query.status === 'submitted' ? { submittedAt: 1 } : { updatedAt: -1 };
  const [docs, total] = await Promise.all([
    captainProfiles
      .find(filter)
      .sort(sort)
      .skip((query.page - 1) * PAGE_SIZE)
      .limit(PAGE_SIZE)
      .toArray(),
    captainProfiles.countDocuments(filter),
  ]);
  const people = await users.find({ _id: { $in: docs.map((d) => d._id) } }).toArray();
  const byId = new Map(people.map((u) => [u._id.toHexString(), u]));
  return {
    items: docs.flatMap((d) => {
      const u = byId.get(d._id.toHexString());
      return u ? [toCaptainProfile(d, u)] : [];
    }),
    page: query.page,
    pageSize: PAGE_SIZE,
    total,
  };
}

export async function getCaptainForAdmin(userId: ObjectId): Promise<{ profile: CaptainProfile; user: PublicUser }> {
  const { captainProfiles, users } = await db();
  const [doc, user] = await Promise.all([captainProfiles.findOne({ _id: userId }), users.findOne({ _id: userId })]);
  if (!doc || !user) throw new ApiError(404, 'not_found', 'No Captain with that id.');
  return { profile: toCaptainProfile(doc, user), user: toPublicUser(user) };
}

const DECISION_TO_STATUS = {
  approve: 'approved',
  request_changes: 'changes_requested',
  reject: 'rejected',
  suspend: 'suspended',
  reinstate: 'approved',
} as const satisfies Record<CaptainDecisionBody['decision'], CaptainStatus>;

/** An admin approves, sends back, rejects, suspends or reinstates a Captain. */
export async function decideCaptain(adminId: ObjectId, userId: ObjectId, body: CaptainDecisionBody) {
  const { captainProfiles, users, offers } = await db();
  const doc = await captainProfiles.findOne({ _id: userId });
  const user = await users.findOne({ _id: userId });
  if (!doc || !user) throw new ApiError(404, 'not_found', 'No Captain with that id.');
  if (!CAPTAIN_DECISIONS_FROM[doc.status].includes(body.decision)) {
    throw new ApiError(409, 'wrong_status', 'Someone else may have just reviewed this Captain. Reload and check.');
  }

  const status = DECISION_TO_STATUS[body.decision];
  const now = new Date();
  const note = body.note?.trim() || null;
  const set: Partial<CaptainProfileDoc> = { status, updatedAt: now };
  if (body.decision === 'approve' || body.decision === 'reinstate') set.approvedAt = doc.approvedAt ?? now;

  // Once we have decided, the ID photos have done their job: delete them, keep only type + last 4.
  const decided = body.decision === 'approve' || body.decision === 'reject';
  if (decided && doc.idDocument) set.idDocument = { ...doc.idDocument, frontFileId: null, selfieFileId: null };

  const after = await captainProfiles.findOneAndUpdate(
    { _id: userId, status: doc.status },
    {
      $set: set,
      $push: { history: { status, at: now, note, by: 'admin', actorId: adminId } },
    },
    { returnDocument: 'after' },
  );
  if (!after) throw new ApiError(409, 'wrong_status', 'Someone else may have just reviewed this Captain. Reload and check.');

  if (decided) await Promise.all([deleteFile(doc.idDocument?.frontFileId), deleteFile(doc.idDocument?.selfieFileId)]);
  if (status === 'approved' && !user.roles.includes('captain')) {
    await users.updateOne({ _id: userId }, { $addToSet: { roles: 'captain' } });
  }
  // Suspended or rejected Captains can't keep offers open.
  if (status === 'suspended' || status === 'rejected') {
    await offers.updateMany({ captainId: userId, status: 'pending' }, { $set: { status: 'withdrawn', updatedAt: now } });
  }

  const url = env().CAPTAIN_URL;
  const emails: Record<typeof status, { title: string; lines: string[]; cta: string }> = {
    approved:
      body.decision === 'reinstate'
        ? { title: 'Your Captain profile is live again', lines: ['Our team has reinstated your profile. You can see and answer requests again.'], cta: 'See requests near you' }
        : {
            title: 'You are a Dhondo Captain now',
            lines: [
              'Our team checked your profile and ID. You are approved!',
              'Requests from customers near you now show up in the Captain app. Send an offer with your visit fee to get the job.',
              'For your privacy, we have deleted the photos of your ID.',
            ],
            cta: 'See requests near you',
          },
    changes_requested: {
      title: 'A small change to your Captain profile',
      lines: ['Our team looked at your profile and needs a change before approving it. Fix it in the Captain app and send it again.'],
      cta: 'Update my profile',
    },
    rejected: {
      title: 'About your Captain profile',
      lines: ['Our team could not approve your profile this time. For your privacy, we have deleted the photos of your ID.'],
      cta: 'Open Dhondo Captain',
    },
    suspended: {
      title: 'Your Captain profile is paused',
      lines: ['Our team has paused your profile, so you will not see new requests for now. Reply to this email if you think this is a mistake.'],
      cta: 'Open Dhondo Captain',
    },
  };
  const e = emails[status];
  notify(noticeEmail({ to: user.email, title: e.title, lines: e.lines, note, noteLabel: 'From the Dhondo team', cta: { label: e.cta, url } }));

  return toCaptainProfile(after, user);
}

// ---------- cards for jobs and offers ----------

/** Public Captain cards, by user id. Phones are added by the caller when allowed. */
export async function captainCards(ids: ObjectId[]): Promise<Map<string, CaptainCard>> {
  const unique = [...new Map(ids.map((id) => [id.toHexString(), id])).values()];
  if (!unique.length) return new Map();
  const { captainProfiles, users } = await db();
  const [docs, people] = await Promise.all([
    captainProfiles.find({ _id: { $in: unique } }).toArray(),
    users.find({ _id: { $in: unique } }).toArray(),
  ]);
  const profiles = new Map(docs.map((d) => [d._id.toHexString(), d]));
  const cards = new Map<string, CaptainCard>();
  for (const u of people) {
    const p = profiles.get(u._id.toHexString());
    cards.set(u._id.toHexString(), {
      userId: u._id.toHexString(),
      name: u.name ?? 'Captain',
      photoFileId: hex(p?.photoFileId),
      experienceYears: p?.experienceYears ?? null,
      languages: p?.languages ?? [],
      rating: p ? ratingOf(p) : { average: 0, count: 0 },
      jobsDone: p?.jobsDone ?? 0,
      phone: null,
    });
  }
  return cards;
}

/** Recounts a Captain's rating from their visible reviews (after a new review or moderation). */
export async function refreshRating(captainId: ObjectId) {
  const { reviews, captainProfiles } = await db();
  const [agg] = await reviews
    .aggregate<{ sum: number; count: number }>([
      { $match: { captainId, status: 'visible' } },
      { $group: { _id: null, sum: { $sum: '$rating' }, count: { $sum: 1 } } },
    ])
    .toArray();
  await captainProfiles.updateOne({ _id: captainId }, { $set: { ratingSum: agg?.sum ?? 0, ratingCount: agg?.count ?? 0 } });
}
