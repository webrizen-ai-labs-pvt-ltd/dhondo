import { MessageTextSquare01 } from '@untitledui/icons';
import type { ReactNode } from 'react';
import { IconTile } from '@dhondo/ui/dhondo/icon-tile';

/** Our team's note to the Captain (changes requested, not approved, suspended), shown big and first. */
export function TeamNote({
  title,
  note,
  children,
}: {
  title: string;
  note: string | null;
  children?: ReactNode;
}) {
  return (
    <section className="surface-card border-l-marigold rounded-3xl border-l-4 p-5 sm:p-7">
      <div className="flex items-start gap-4">
        <IconTile tone="ink" size="sm">
          <MessageTextSquare01 />
        </IconTile>
        <div className="min-w-0 flex-1">
          <h2 className="text-primary text-lg font-semibold">{title}</h2>
          {note && (
            <blockquote className="bg-secondary text-md text-primary mt-3 rounded-xl px-4 py-3 whitespace-pre-line">
              {note}
            </blockquote>
          )}
          {children && <div className="mt-4">{children}</div>}
        </div>
      </div>
    </section>
  );
}
