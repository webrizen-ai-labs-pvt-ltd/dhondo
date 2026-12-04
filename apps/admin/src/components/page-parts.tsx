import type { ReactNode } from 'react';
import { Button } from '@dhondo/ui/base/buttons/button';
import { cx } from '@dhondo/ui/utils/cx';

/** The eyebrow, Stoke heading and one-line explainer at the top of each page. */
export function PageHeading({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow: string;
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="max-w-3xl">
        <p className="eyebrow text-brand-secondary">{eyebrow}</p>
        <h1 className="headline text-display-sm text-primary mt-2">{title}</h1>
        {description && <p className="text-tertiary mt-2">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

/** Link tabs (plain links, so they work before JavaScript loads). */
export function LinkTabs({
  label,
  tabs,
}: {
  label: string;
  tabs: { label: string; href: string; active: boolean; count?: number }[];
}) {
  return (
    <nav aria-label={label} className="-mx-1 overflow-x-auto px-1">
      <div className="bg-secondary flex w-max gap-1 rounded-xl p-1">
        {tabs.map((tab) => (
          <a
            key={tab.href}
            href={tab.href}
            aria-current={tab.active ? 'page' : undefined}
            className={cx(
              'flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-semibold whitespace-nowrap transition',
              tab.active ? 'bg-primary text-primary shadow-xs' : 'text-tertiary hover:text-primary',
            )}
          >
            {tab.label}
            {tab.count !== undefined && tab.count > 0 && (
              <span className="bg-marigold/25 text-ink rounded-full px-1.5 text-xs">
                {tab.count}
              </span>
            )}
          </a>
        ))}
      </div>
    </nav>
  );
}

/** Previous / next links under a list. Hidden when there is only one page. */
export function Pager({
  page,
  total,
  pageSize,
  hrefFor,
}: {
  page: number;
  total: number;
  pageSize: number;
  hrefFor: (page: number) => string;
}) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  if (pages <= 1) return null;
  return (
    <div className="text-tertiary mt-6 flex items-center justify-between text-sm">
      <span>
        Page {page} of {pages}
      </span>
      <div className="flex gap-2">
        <Button size="sm" color="secondary" href={hrefFor(page - 1)} isDisabled={page <= 1}>
          Previous
        </Button>
        <Button size="sm" color="secondary" href={hrefFor(page + 1)} isDisabled={page >= pages}>
          Next
        </Button>
      </div>
    </div>
  );
}

/** A raised panel with an optional title row. */
export function Panel({
  title,
  description,
  actions,
  children,
  className,
}: {
  title?: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cx('surface-card rounded-3xl p-5 md:p-6', className)}>
      {(title || actions) && (
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div>
            {title && <h2 className="text-primary text-lg font-semibold">{title}</h2>}
            {description && <p className="text-tertiary mt-0.5 text-sm">{description}</p>}
          </div>
          {actions}
        </div>
      )}
      {children}
    </section>
  );
}

/** A label / value pair in a details list. */
export function Detail({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-tertiary text-sm">{label}</dt>
      <dd className="text-md text-primary mt-0.5">{children}</dd>
    </div>
  );
}

/** A quiet "nothing here" block for empty lists. */
export function EmptyNote({ children }: { children: ReactNode }) {
  return <p className="surface-card text-tertiary rounded-3xl p-8 text-center">{children}</p>;
}
