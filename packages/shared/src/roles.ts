import { z } from 'zod';

/** Who a user is on Dhondo. One account can hold more than one role. */
export const USER_ROLES = ['customer', 'captain', 'admin'] as const;

export const userRoleSchema = z.enum(USER_ROLES);
export type UserRole = z.infer<typeof userRoleSchema>;
