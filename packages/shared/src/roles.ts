/** Who someone is on Dhondo. One person can hold more than one role. */
export const ROLES = ['customer', 'captain', 'admin'] as const;
export type Role = (typeof ROLES)[number];

export const isRole = (value: unknown): value is Role =>
  typeof value === 'string' && (ROLES as readonly string[]).includes(value);
