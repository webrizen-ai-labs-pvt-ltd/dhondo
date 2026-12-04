import { AlertCircle, CheckCircle } from '@untitledui/icons';
import type { ReactNode } from 'react';
import { cx } from '@dhondo/ui/utils/cx';

/** A one-line result under a form: what went wrong (and how to fix it), or that it worked. */
export function FormAlert({
  tone = 'error',
  children,
  className,
}: {
  tone?: 'error' | 'success';
  children: ReactNode;
  className?: string;
}) {
  const Icon = tone === 'error' ? AlertCircle : CheckCircle;
  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={cx(
        'flex items-start gap-3 rounded-xl px-4 py-3 text-sm ring-1 ring-inset',
        tone === 'error'
          ? 'bg-error-primary text-error-primary ring-error_subtle'
          : 'bg-success-primary text-success-primary ring-fg-success-secondary/30',
        className,
      )}
    >
      <Icon className="mt-0.5 size-4 shrink-0" aria-hidden />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
