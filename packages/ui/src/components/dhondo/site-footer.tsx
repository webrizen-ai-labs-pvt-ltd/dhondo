import { cx } from '../../utils/cx';
import { DhondoSymbol } from './logo';

/** Footer with the running version. The version links to the changelog. */
export function SiteFooter({
  appLabel,
  version,
  changelogHref = '/changelog',
  className,
}: {
  appLabel: string;
  version: string;
  changelogHref?: string;
  className?: string;
}) {
  return (
    <footer className={cx('border-t border-secondary', className)}>
      <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-8 text-sm text-tertiary sm:flex-row sm:items-center sm:justify-between md:px-8">
        <div className="flex items-center gap-2">
          <DhondoSymbol className="h-4 w-auto" title="" aria-hidden />
          <span>
            © {new Date().getFullYear()} Webrizen AI Labs Pvt Ltd · {appLabel}
          </span>
        </div>
        <a
          href={changelogHref}
          className="inline-flex w-max items-center gap-2 rounded-full bg-primary px-3 py-1 font-mono text-xs font-medium text-secondary ring-1 ring-secondary transition ring-inset hover:text-primary"
        >
          <span className="size-1.5 rounded-full bg-marigold-deep" aria-hidden />v{version} · changelog
        </a>
      </div>
    </footer>
  );
}
