import { z } from 'zod';
import { APPS } from '../apps';

// "no cap" = no lies. Every request body is checked here before anything trusts it.

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .max(254, 'That email is too long.')
  .pipe(z.email({ error: 'Enter a valid email address.' }));

export const codeSchema = z
  .string()
  .trim()
  .regex(/^\d{6}$/, 'The code is 6 digits.');

export const appSchema = z.enum(APPS);

export const requestCodeBody = z.object({
  email: emailSchema,
  app: appSchema,
});
export type RequestCodeBody = z.infer<typeof requestCodeBody>;

export const verifyCodeBody = z.object({
  email: emailSchema,
  code: codeSchema,
  app: appSchema,
  /** Shown in the "where you're signed in" list, e.g. "Chrome on Windows". */
  device: z.string().trim().max(200).optional(),
});
export type VerifyCodeBody = z.infer<typeof verifyCodeBody>;

export const sessionTokenBody = z.object({
  sessionToken: z.string().min(32).max(128),
  app: appSchema,
});
export type SessionTokenBody = z.infer<typeof sessionTokenBody>;
