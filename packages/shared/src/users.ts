import { z } from 'zod';

/** Account state. Suspended users are blocked immediately, even with a valid token. */
export const USER_STATUSES = ['active', 'suspended', 'deleted'] as const;
export const userStatusSchema = z.enum(USER_STATUSES);
export type UserStatus = z.infer<typeof userStatusSchema>;

/** Languages the apps and emails are available in. */
export const LANGUAGES = ['en', 'hi'] as const;
export const languageSchema = z.enum(LANGUAGES);
export type Language = z.infer<typeof languageSchema>;

/** Indian mobile number, with or without +91. The API stores it as +91XXXXXXXXXX. */
export const indianPhoneSchema = z
  .string()
  .regex(/^(\+91)?[6-9]\d{9}$/, 'Enter a valid 10-digit Indian mobile number');

export function normalizeIndianPhone(phone: string): string {
  return `+91${phone.slice(-10)}`;
}
