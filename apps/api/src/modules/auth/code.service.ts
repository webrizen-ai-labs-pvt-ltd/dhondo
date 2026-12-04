import { ObjectId } from 'mongodb';
import { APP_INFO, type AppId, type SignInResult } from '@dhondo/shared';
import { signInCodeEmail } from '../../emails/sign-in-code';
import { welcomeEmail } from '../../emails/welcome';
import { hmacSha3Hex, randomCode, safeEqual } from '../../lib/crypto';
import { db, type UserDoc } from '../../lib/db';
import { env } from '../../lib/env';
import { ApiError } from '../../lib/http';
import { sendEmail } from '../../lib/mailer';
import { rateLimit } from '../../lib/rate-limit';
import { assertCanUseApp, startSession } from './session.service';

const CODE_TTL_MINUTES = 10;
const MAX_ATTEMPTS = 5;
/** Wait this long before sending another code to the same email. */
const RESEND_AFTER_SECONDS = 30;

const HOUR = 60 * 60;

/** Codes are stored as HMAC-SHA3-256, bound to the email and app they were sent for. */
const hashCode = (app: AppId, email: string, code: string) =>
  hmacSha3Hex(env().AUTH_SECRET, `sign-in-code:${app}:${email}:${code}`);

const appUrl = (app: AppId) =>
  ({ web: env().WEB_URL, captain: env().CAPTAIN_URL, admin: env().ADMIN_URL })[app];

/**
 * Emails a 6-digit code. For invite-only apps (admin) the code only goes out
 * if the person is allowed in, but the answer is the same either way, so
 * nobody can use this to find out who our admins are.
 */
export async function sendSignInCode(email: string, app: AppId, ip: string | null) {
  await rateLimit(`code:email:${email}`, 5, HOUR);
  if (ip) await rateLimit(`code:ip:${ip}`, 30, HOUR);

  const { users, otps } = await db();
  const response = { sent: true as const, expiresInSeconds: CODE_TTL_MINUTES * 60 };

  const existing = await otps.findOne({ email, app });
  if (existing && Date.now() - existing.createdAt.getTime() < RESEND_AFTER_SECONDS * 1000) {
    throw new ApiError(429, 'slow_down', 'We just sent you a code. Check your inbox, or try again in a few seconds.');
  }

  // Not allowed in? We still store a code (nobody ever receives it) so resend
  // timing and every other answer match those for a real admin.
  let allowed = true;
  if (APP_INFO[app].signUp === 'invite-only') {
    const user = await users.findOne({ email });
    allowed = Boolean(user && user.status === 'active' && user.roles.includes(APP_INFO[app].role));
  }

  const code = randomCode();
  const now = new Date();
  await otps.updateOne(
    { email, app },
    {
      $set: {
        codeHash: hashCode(app, email, code),
        attempts: 0,
        createdAt: now,
        expiresAt: new Date(now.getTime() + CODE_TTL_MINUTES * 60 * 1000),
      },
      $setOnInsert: { _id: new ObjectId() },
    },
    { upsert: true },
  );

  if (allowed) await sendEmail(signInCodeEmail(email, code, app, CODE_TTL_MINUTES));
  return response;
}

/** Checks the code, finds or creates the account, and starts a session. */
export async function verifySignInCode(input: {
  email: string;
  code: string;
  app: AppId;
  device: string | null;
  ip: string | null;
}): Promise<SignInResult> {
  const { email, code, app } = input;
  if (input.ip) await rateLimit(`verify:ip:${input.ip}`, 60, HOUR);

  const { users, otps } = await db();
  const otp = await otps.findOne({ email, app });
  if (!otp || otp.expiresAt <= new Date()) {
    throw new ApiError(400, 'code_expired', 'That code has expired. Ask for a new one.');
  }
  if (otp.attempts >= MAX_ATTEMPTS) {
    await otps.deleteOne({ _id: otp._id });
    throw new ApiError(400, 'too_many_attempts', 'Too many wrong tries. Ask for a new code.');
  }
  if (!safeEqual(otp.codeHash, hashCode(app, email, code))) {
    await otps.updateOne({ _id: otp._id }, { $inc: { attempts: 1 } });
    const left = MAX_ATTEMPTS - otp.attempts - 1;
    throw new ApiError(
      400,
      'wrong_code',
      left > 0 ? `That code isn't right. ${left} ${left === 1 ? 'try' : 'tries'} left.` : 'That code isn\'t right. Ask for a new one.',
    );
  }

  // One use only. If two requests race with the same code, only one gets past this line.
  const used = await otps.deleteOne({ _id: otp._id, codeHash: otp.codeHash });
  if (used.deletedCount !== 1) {
    throw new ApiError(400, 'code_expired', 'That code was already used. Ask for a new one.');
  }

  const { user, isNew } = await findOrCreateUser(email, app);
  assertCanUseApp(user, app);

  const now = new Date();
  await users.updateOne({ _id: user._id }, { $set: { lastSignInAt: now } });

  if (isNew) {
    // Don't make sign-in wait on a welcome email.
    sendEmail(welcomeEmail(email, app, appUrl(app))).catch((error) =>
      console.error('[api] welcome email failed', error),
    );
  }

  return startSession({ ...user, lastSignInAt: now }, app, { device: input.device, ip: input.ip });
}

async function findOrCreateUser(email: string, app: AppId): Promise<{ user: UserDoc; isNew: boolean }> {
  const { users } = await db();
  const { role, signUp } = APP_INFO[app];
  const existing = await users.findOne({ email });

  if (existing) {
    // Someone who books help can also sign up as a Captain, and the other way round.
    if (!existing.roles.includes(role) && signUp === 'open' && existing.status === 'active') {
      const user = await users.findOneAndUpdate(
        { _id: existing._id },
        { $addToSet: { roles: role }, $set: { updatedAt: new Date() } },
        { returnDocument: 'after' },
      );
      return { user: user ?? existing, isNew: false };
    }
    return { user: existing, isNew: false };
  }

  if (signUp !== 'open') {
    throw new ApiError(403, 'not_allowed', `This account can't use ${APP_INFO[app].label}.`);
  }
  const now = new Date();
  const user: UserDoc = {
    _id: new ObjectId(),
    email,
    name: null,
    phone: null,
    cityId: null,
    area: null,
    roles: [role],
    status: 'active',
    createdAt: now,
    updatedAt: now,
    lastSignInAt: null,
  };
  try {
    await users.insertOne(user);
    return { user, isNew: true };
  } catch (error) {
    // Two first-time sign-ins at once: the other one created the account.
    const raced = await users.findOne({ email });
    if (raced) return { user: raced, isNew: false };
    throw error;
  }
}
