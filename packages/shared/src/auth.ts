import { z } from 'zod';
import { userRoleSchema } from './roles.ts';
import { indianPhoneSchema, languageSchema } from './users.ts';

/**
 * Which Dhondo app a request comes from. Decides the role a new user gets
 * and how long they stay logged in.
 */
export const CLIENT_APPS = ['customer', 'captain', 'admin'] as const;
export const clientAppSchema = z.enum(CLIENT_APPS);
export type ClientApp = z.infer<typeof clientAppSchema>;

export const AUTH_PROVIDERS = ['google', 'email'] as const;
export const authProviderSchema = z.enum(AUTH_PROVIDERS);
export type AuthProvider = z.infer<typeof authProviderSchema>;

export const OTP_LENGTH = 6;

export const emailSchema = z.email().max(254);
export const otpCodeSchema = z.string().regex(/^\d{6}$/, 'Code must be 6 digits');

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

// ---- Requests ----

export const requestEmailCodeBodySchema = z.object({
  email: emailSchema,
});

export const verifyEmailCodeBodySchema = z.object({
  email: emailSchema,
  code: otpCodeSchema,
  app: clientAppSchema,
});

export const googleLoginBodySchema = z.object({
  idToken: z.string().min(1),
  app: clientAppSchema,
});

export const refreshBodySchema = z.object({
  refreshToken: z.string().min(1),
});

export const updateMeBodySchema = z
  .object({
    name: z.string().trim().min(1).max(100),
    phone: indianPhoneSchema,
    language: languageSchema,
  })
  .partial();

// ---- Responses ----

export const publicUserSchema = z.object({
  id: z.uuid(),
  email: z.email(),
  name: z.string().nullable(),
  phone: z.string().nullable(),
  avatarUrl: z.string().nullable(),
  language: languageSchema,
  roles: z.array(userRoleSchema),
  createdAt: z.iso.datetime(),
});
export type PublicUser = z.infer<typeof publicUserSchema>;

export const authTokensSchema = z.object({
  accessToken: z.string(),
  /** Seconds until the access token expires. Refresh shortly before. */
  accessTokenExpiresIn: z.number().int(),
  refreshToken: z.string(),
});
export type AuthTokens = z.infer<typeof authTokensSchema>;

export const authResponseSchema = authTokensSchema.extend({
  user: publicUserSchema,
  isNewUser: z.boolean(),
});
export type AuthResponse = z.infer<typeof authResponseSchema>;

export const sessionInfoSchema = z.object({
  id: z.uuid(),
  app: clientAppSchema,
  userAgent: z.string().nullable(),
  createdAt: z.iso.datetime(),
  lastUsedAt: z.iso.datetime(),
  current: z.boolean(),
});
export type SessionInfo = z.infer<typeof sessionInfoSchema>;

/** Shape of every error the API returns. `code` is stable; apps should branch on it, not on `message`. */
export const apiErrorSchema = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
  }),
});
export type ApiError = z.infer<typeof apiErrorSchema>;
