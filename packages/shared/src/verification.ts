import { z } from 'zod';

/**
 * How much Dhondo has checked a Captain.
 * - pending: signed up, checks not done yet. Cannot take jobs.
 * - basic: Aadhaar + selfie match + contact verified. Free for every Captain, required to work.
 * - assured: full background + skill checks. Shown to Dhondo Plus customers.
 */
export const VERIFICATION_LEVELS = ['pending', 'basic', 'assured'] as const;

export const verificationLevelSchema = z.enum(VERIFICATION_LEVELS);
export type VerificationLevel = z.infer<typeof verificationLevelSchema>;
