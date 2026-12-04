import { z } from 'zod';

/**
 * What Dhondo offers and where. Admins manage both lists in the admin panel;
 * nothing is ever deleted, only switched off, because jobs and Captain
 * profiles point at them.
 */

/** Icons a service can use. Each app maps these names to an icon component. */
export const SERVICE_ICONS = [
  'droplets',
  'zap',
  'snowflake',
  'home',
  'tool',
  'wrench',
  'scissors',
  'brush',
  'paint',
  'car',
  'sparkles',
  'monitor',
  'truck',
] as const;
export type ServiceIcon = (typeof SERVICE_ICONS)[number];

export interface ServiceInfo {
  id: string;
  slug: string;
  name: string;
  hindi: string | null;
  icon: ServiceIcon;
  /** Switched-off services are hidden from customers and new Captains. */
  active: boolean;
  /** Lower comes first. */
  order: number;
}

export interface CityInfo {
  id: string;
  slug: string;
  name: string;
  state: string;
  /** Live cities take requests. Others are listed as "coming soon". */
  active: boolean;
}

export interface Catalog {
  services: ServiceInfo[];
  cities: CityInfo[];
}

export const serviceBody = z.object({
  name: z.string().trim().min(2, 'Enter a name.').max(40, 'Keep it under 40 characters.'),
  hindi: z
    .string()
    .trim()
    .max(40, 'Keep it under 40 characters.')
    .transform((v) => v || null)
    .nullable()
    .optional(),
  icon: z.enum(SERVICE_ICONS),
  active: z.boolean().default(true),
  order: z.coerce.number().int().min(0).max(999).default(100),
});
export type ServiceBody = z.input<typeof serviceBody>;
export const updateServiceBody = serviceBody.partial();
export type UpdateServiceBody = z.input<typeof updateServiceBody>;

export const cityBody = z.object({
  name: z.string().trim().min(2, 'Enter a name.').max(60, 'Keep it under 60 characters.'),
  state: z.string().trim().min(2, 'Enter the state.').max(60, 'Keep it under 60 characters.'),
  active: z.boolean().default(false),
});
export type CityBody = z.input<typeof cityBody>;
export const updateCityBody = cityBody.partial();
export type UpdateCityBody = z.input<typeof updateCityBody>;

/** "AC repair" -> "ac-repair" */
export const slugify = (value: string) =>
  value
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60) || 'item';
