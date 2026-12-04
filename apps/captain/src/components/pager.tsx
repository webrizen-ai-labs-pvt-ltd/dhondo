import { ArrowLeft, ArrowRight } from '@untitledui/icons';
import { Button } from '@dhondo/ui/base/buttons/button';

/** "Newer / Older" links for a paginated list. `hrefFor` builds the link for a page number. */
export function Pager({
  page,
  pageSize,
  total,
  hrefFor,
}: {
  page: number;
  pageSize: number;
  total: number;
  hrefFor: (page: number) => string;
}) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  if (pages <= 1) return null;
  return (
    <nav aria-label="Pages" className="mt-6 flex items-center justify-between gap-3">
      {page > 1 ? (
        <Button
          size="lg"
          color="secondary"
          href={hrefFor(page - 1)}
          iconLeading={<ArrowLeft data-icon="leading" className="size-5 shrink-0" />}
        >
          Newer
        </Button>
      ) : (
        <span />
      )}
      <span className="text-tertiary text-sm">
        Page {page} of {pages}
      </span>
      {page < pages ? (
        <Button
          size="lg"
          color="secondary"
          href={hrefFor(page + 1)}
          iconTrailing={<ArrowRight data-icon="trailing" className="size-5 shrink-0" />}
        >
          Older
        </Button>
      ) : (
        <span />
      )}
    </nav>
  );
}
