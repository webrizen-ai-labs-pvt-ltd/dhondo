import { z } from 'zod';
import { ROLES } from '../roles';
import { emailSchema } from './auth';

export const nameSchema = z
  .string()
  .trim()
  .min(1, 'Enter your name.')
  .max(80, 'Keep it under 80 characters.');

/**
 * An Indian mobile number. People type it many ways ("+91 98765 43210",
 * "098765-43210"); it is stored as the bare 10 digits.
 */
export const phoneSchema = z
  .string()
  .trim()
  .transform((value) => value.replace(/[\s\-()]/g, '').replace(/^(\+91|0091|91(?=\d{10}$)|0(?=\d{10}$))/, ''))
  .refine((value) => /^[6-9]\d{9}$/.test(value), 'Enter a 10-digit mobile number.');

/** A 24-character MongoDB id, as the api sends ids out. */
export const idSchema = z.string().regex(/^[0-9a-f]{24}$/i, 'Not a valid id.');

export const areaSchema = z
  .string()
  .trim()
  .min(2, 'Enter your area or locality.')
  .max(120, 'Keep it under 120 characters.');

/** The signed-in person's own details. Send at least one field. */
export const updateMeBody = z
  .object({
    name: nameSchema.optional(),
    phone: phoneSchema.optional(),
    cityId: idSchema.optional(),
    area: areaSchema.optional(),
  })
  .refine((body) => Object.values(body).some((v) => v !== undefined), { error: 'Nothing to change.' });
export type UpdateMeBody = z.input<typeof updateMeBody>;

/** A customer is ready to post requests once these are filled in. */
export const isCustomerReady = (user: {
  name: string | null;
  phone: string | null;
  cityId: string | null;
  area: string | null;
}) => Boolean(user.name && user.phone && user.cityId && user.area);

/** What an admin can change about someone. Send at least one field. */
export const updateUserBody = z
  .object({
    roles: z.array(z.enum(ROLES)).max(ROLES.length).optional(),
    status: z.enum(['active', 'blocked']).optional(),
  })
  .refine((body) => body.roles !== undefined || body.status !== undefined, {
    error: 'Nothing to change.',
  });
export type UpdateUserBody = z.infer<typeof updateUserBody>;

/** An admin adds someone by email, e.g. a new admin, before they have ever signed in. */
export const inviteUserBody = z.object({
  email: emailSchema,
  name: nameSchema.optional(),
  roles: z.array(z.enum(ROLES)).min(1, 'Pick at least one role.').max(ROLES.length),
});
export type InviteUserBody = z.infer<typeof inviteUserBody>;

export const listUsersQuery = z.object({
  q: z.string().trim().max(100).optional(),
  role: z.enum(ROLES).optional(),
  page: z.coerce.number().int().min(1).max(10_000).default(1),
});
export type ListUsersQuery = z.infer<typeof listUsersQuery>;
