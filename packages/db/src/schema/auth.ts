import { index, integer, jsonb, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';
import { clientAppEnum } from './enums.ts';
import { users } from './users.ts';

/** Email login codes. Only a keyed hash of the code is stored, never the code itself. */
export const emailOtps = pgTable(
  'email_otps',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    email: text('email').notNull(),
    codeHash: text('code_hash').notNull(),
    attempts: integer('attempts').notNull().default(0),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    consumedAt: timestamp('consumed_at', { withTimezone: true }),
    ip: text('ip'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('email_otps_email_created_at_idx').on(table.email, table.createdAt)],
).enableRLS();

/**
 * One row per logged-in device. The refresh token is rotated on every use; the previous hash is
 * kept so that reuse of an old token (a sign of theft) can be detected and the session revoked.
 */
export const sessions = pgTable(
  'sessions',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    app: clientAppEnum('app').notNull(),
    refreshTokenHash: text('refresh_token_hash').notNull().unique(),
    previousRefreshTokenHash: text('previous_refresh_token_hash'),
    userAgent: text('user_agent'),
    ip: text('ip'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    lastUsedAt: timestamp('last_used_at', { withTimezone: true }).notNull().defaultNow(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    revokedAt: timestamp('revoked_at', { withTimezone: true }),
    revokedReason: text('revoked_reason'),
  },
  (table) => [
    index('sessions_user_id_idx').on(table.userId),
    index('sessions_previous_refresh_token_hash_idx').on(table.previousRefreshTokenHash),
  ],
).enableRLS();

export const AUTH_EVENT_TYPES = [
  'otp_requested',
  'login_succeeded',
  'login_failed',
  'refresh_token_reused',
  'logged_out',
  'session_revoked',
  'account_deleted',
] as const;
export type AuthEventType = (typeof AUTH_EVENT_TYPES)[number];

/** Security log of sign-in activity, for spotting abuse and answering support questions. */
export const authEvents = pgTable(
  'auth_events',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id').references(() => users.id, { onDelete: 'set null' }),
    email: text('email'),
    type: text('type', { enum: AUTH_EVENT_TYPES }).notNull(),
    app: clientAppEnum('app'),
    ip: text('ip'),
    userAgent: text('user_agent'),
    metadata: jsonb('metadata').$type<Record<string, unknown>>(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('auth_events_user_id_idx').on(table.userId),
    index('auth_events_created_at_idx').on(table.createdAt),
  ],
).enableRLS();
