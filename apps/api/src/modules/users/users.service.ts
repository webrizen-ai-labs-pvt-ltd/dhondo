import { ObjectId, type Filter } from 'mongodb';
import type {
  AdminStats,
  InviteUserBody,
  ListUsersQuery,
  Paginated,
  PublicUser,
  Role,
  UpdateMeBody,
  UpdateUserBody,
} from '@dhondo/shared';
import { updateMeBody } from '@dhondo/shared';
import { toObjectId } from '../../lib/ids';
import { findCity } from '../catalog/catalog.service';
import { notify, noticeEmail } from '../../emails/notice';
import { env } from '../../lib/env';
import { db, type UserDoc } from '../../lib/db';
import { ApiError } from '../../lib/http';
import { revokeAllSessions } from '../auth/session.service';
import { toPublicUser } from './to-public-user';

export const PAGE_SIZE = 20;

export function parseUserId(id: string): ObjectId {
  if (!ObjectId.isValid(id)) throw new ApiError(404, 'not_found', 'No one with that id.');
  return new ObjectId(id);
}

export async function findUserById(id: ObjectId): Promise<UserDoc | null> {
  return (await db()).users.findOne({ _id: id });
}

/** The signed-in person changes their own name, phone, city or area. */
export async function updateMe(userId: ObjectId, change: UpdateMeBody): Promise<PublicUser> {
  const parsed = updateMeBody.parse(change);
  const set: Partial<UserDoc> = { updatedAt: new Date() };
  if (parsed.name !== undefined) set.name = parsed.name;
  if (parsed.phone !== undefined) set.phone = parsed.phone;
  if (parsed.area !== undefined) set.area = parsed.area;
  if (parsed.cityId !== undefined) {
    const city = await findCity(toObjectId(parsed.cityId, 'city'));
    set.cityId = city._id;
  }
  const user = await (await db()).users.findOneAndUpdate(
    { _id: userId },
    { $set: set },
    { returnDocument: 'after' },
  );
  if (!user) throw new ApiError(404, 'not_found', 'Your account no longer exists.');
  return toPublicUser(user);
}

/**
 * An admin adds someone by email with the roles they should have. If the
 * person already has an account, the roles are added to it. They sign in
 * with a code as usual.
 */
export async function inviteUser(body: InviteUserBody): Promise<{ user: PublicUser; created: boolean }> {
  const result = await addUserWithRoles(body);
  const links: Record<Role, { label: string; url: string }> = {
    admin: { label: 'the Dhondo admin panel', url: env().ADMIN_URL },
    captain: { label: 'the Dhondo Captain app', url: env().CAPTAIN_URL },
    customer: { label: 'Dhondo', url: env().WEB_URL },
  };
  const main = body.roles.includes('admin') ? 'admin' : body.roles.includes('captain') ? 'captain' : 'customer';
  notify(
    noticeEmail({
      to: body.email,
      title: result.created ? 'You have been added to Dhondo' : 'You have new access on Dhondo',
      lines: [
        `Our team gave you access to ${body.roles.map((r) => links[r].label).join(', ')}.`,
        'Sign in with this email address. We will send you a 6-digit code; there is no password.',
      ],
      cta: { label: 'Sign in', url: links[main].url },
    }),
  );
  return result;
}

async function addUserWithRoles(body: InviteUserBody): Promise<{ user: PublicUser; created: boolean }> {
  const { users } = await db();
  const now = new Date();
  const existing = await users.findOne({ email: body.email });
  if (existing) {
    const after = await users.findOneAndUpdate(
      { _id: existing._id },
      {
        $addToSet: { roles: { $each: body.roles } },
        $set: { updatedAt: now, ...(body.name && !existing.name ? { name: body.name } : {}) },
      },
      { returnDocument: 'after' },
    );
    return { user: toPublicUser(after ?? existing), created: false };
  }
  const user: UserDoc = {
    _id: new ObjectId(),
    email: body.email,
    name: body.name ?? null,
    phone: null,
    cityId: null,
    area: null,
    roles: [...new Set<Role>(body.roles)],
    status: 'active',
    createdAt: now,
    updatedAt: now,
    lastSignInAt: null,
  };
  await users.insertOne(user);
  return { user: toPublicUser(user), created: true };
}

const escapeRegex = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export async function listUsers(query: ListUsersQuery): Promise<Paginated<PublicUser>> {
  const { users } = await db();
  const filter: Filter<UserDoc> = {};
  if (query.role) filter.roles = query.role;
  if (query.q) {
    const pattern = new RegExp(escapeRegex(query.q), 'i');
    filter.$or = [{ email: pattern }, { name: pattern }];
  }
  const [items, total] = await Promise.all([
    users
      .find(filter)
      .sort({ createdAt: -1 })
      .skip((query.page - 1) * PAGE_SIZE)
      .limit(PAGE_SIZE)
      .toArray(),
    users.countDocuments(filter),
  ]);
  return { items: items.map(toPublicUser), page: query.page, pageSize: PAGE_SIZE, total };
}

/** Admin changes to someone's roles or status. Admins can't lock themselves out. */
export async function updateUser(
  actorId: ObjectId,
  targetId: ObjectId,
  change: UpdateUserBody,
): Promise<PublicUser> {
  const isSelf = actorId.equals(targetId);
  if (isSelf && change.status === 'blocked') {
    throw new ApiError(400, 'not_yourself', "You can't block yourself.");
  }
  if (isSelf && change.roles && !change.roles.includes('admin')) {
    throw new ApiError(400, 'not_yourself', "You can't remove your own admin role.");
  }

  const set: Partial<UserDoc> = { updatedAt: new Date() };
  if (change.roles) set.roles = [...new Set<Role>(change.roles)];
  if (change.status) set.status = change.status;

  const before = await (await db()).users.findOneAndUpdate(
    { _id: targetId },
    { $set: set },
    { returnDocument: 'before' },
  );
  if (!before) throw new ApiError(404, 'not_found', 'No one with that id.');
  const after: UserDoc = { ...before, ...set };

  // Blocking someone, or taking a role away, signs them out everywhere right away.
  const lostARole = before.roles.some((role) => !after.roles.includes(role));
  if (after.status === 'blocked' || lostARole) await revokeAllSessions(targetId);
  return toPublicUser(after);
}

export async function userStats(): Promise<AdminStats> {
  const { users, sessions, captainProfiles, jobs, reviews } = await db();
  const now = new Date();
  const [
    total,
    customers,
    captains,
    admins,
    blocked,
    activeSessions,
    captainsWaiting,
    captainsApproved,
    openJobs,
    bookedJobs,
    doneJobs,
    reviewCount,
    hiddenReviews,
  ] = await Promise.all([
    users.countDocuments(),
    users.countDocuments({ roles: 'customer' }),
    users.countDocuments({ roles: 'captain' }),
    users.countDocuments({ roles: 'admin' }),
    users.countDocuments({ status: 'blocked' }),
    sessions.countDocuments({ revokedAt: null, expiresAt: { $gt: now } }),
    captainProfiles.countDocuments({ status: 'submitted' }),
    captainProfiles.countDocuments({ status: 'approved' }),
    jobs.countDocuments({ status: 'open', expiresAt: { $gt: now } }),
    jobs.countDocuments({ status: 'booked' }),
    jobs.countDocuments({ status: 'done' }),
    reviews.countDocuments(),
    reviews.countDocuments({ status: 'hidden' }),
  ]);
  return {
    total,
    customers,
    captains,
    admins,
    blocked,
    activeSessions,
    captainsWaiting,
    captainsApproved,
    openJobs,
    bookedJobs,
    doneJobs,
    reviews: reviewCount,
    hiddenReviews,
  };
}
