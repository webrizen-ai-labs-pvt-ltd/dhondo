/** Small formatting helpers shared by the admin pages. */

export const shortDate = (iso: string | null | undefined, fallback = 'Never') =>
  iso
    ? new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
    : fallback;

export const dateTime = (iso: string | null | undefined, fallback = '—') =>
  iso
    ? new Date(iso).toLocaleString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
      })
    : fallback;

/** Whole days since a moment, never negative. */
export const daysSince = (iso: string) =>
  Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000));

export const waitingFor = (iso: string | null) => {
  if (!iso) return 'Not sent yet';
  const days = daysSince(iso);
  if (days === 0) return 'Waiting since today';
  return `Waiting ${days} day${days === 1 ? '' : 's'}`;
};

export const count = (n: number) => n.toLocaleString('en-IN');

export const rupees = (n: number) => `₹${n.toLocaleString('en-IN')}`;

/** A query-string value from Next.js searchParams, or undefined. */
export const param = (value: string | string[] | undefined) =>
  typeof value === 'string' && value !== '' ? value : undefined;

/** Builds `path?…` from the given values, skipping empty ones. */
export function hrefWith(path: string, values: Record<string, string | number | undefined>) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(values)) {
    if (value !== undefined && value !== '') params.set(key, String(value));
  }
  const query = params.toString();
  return query ? `${path}?${query}` : path;
}

/** Shared look for plain form controls, matching the Untitled UI inputs. */
export const fieldClass =
  'w-full rounded-lg bg-primary px-3 py-2.5 text-md text-primary shadow-xs ring-1 ring-primary outline-none ring-inset placeholder:text-placeholder focus:ring-2 focus:ring-brand disabled:cursor-not-allowed disabled:opacity-60';
