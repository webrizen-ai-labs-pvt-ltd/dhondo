import { cache } from 'react';
import type { CaptainProfile, Catalog, ProfileGap } from '@dhondo/shared';
import { auth } from './auth';

/** The signed-in Captain's profile. Cached for one request, so the shell and the page share it. */
export const getProfile = cache(
  async () => (await auth.api<{ profile: CaptainProfile }>('/v1/captain/profile')).profile,
);

/** Live services and every city. */
export const getCatalog = cache(() => auth.api<Catalog>('/v1/catalog'));

export type StepId = ProfileGap['step'] | 'review';

export const STEPS: { id: StepId; label: string }[] = [
  { id: 'about', label: 'About you' },
  { id: 'skills', label: 'Skills' },
  { id: 'area', label: 'Where you work' },
  { id: 'id', label: 'ID check' },
  { id: 'review', label: 'Review & send' },
];

export const isStepId = (value: unknown): value is StepId => STEPS.some((s) => s.id === value);

/** Where to send a Captain who wants to finish their profile: the first step with something missing. */
export const firstGapStep = (gaps: ProfileGap[]): StepId => gaps[0]?.step ?? 'review';

/** "5 min ago", "2 days ago". */
export function timeAgo(iso: string, now = Date.now()): string {
  const seconds = Math.round((new Date(iso).getTime() - now) / 1000);
  const rtf = new Intl.RelativeTimeFormat('en-IN', { numeric: 'auto' });
  const abs = Math.abs(seconds);
  if (abs < 60) return 'just now';
  if (abs < 3600) return rtf.format(Math.round(seconds / 60), 'minute');
  if (abs < 86_400) return rtf.format(Math.round(seconds / 3600), 'hour');
  return rtf.format(Math.round(seconds / 86_400), 'day');
}

export const formatDate = (iso: string) =>
  new Date(iso).toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Asia/Kolkata',
  });

export const rupees = (amount: number) => `₹${amount.toLocaleString('en-IN')}`;
