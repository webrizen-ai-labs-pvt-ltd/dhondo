'use client';

import { useId } from 'react';
import { cx } from '@dhondo/ui/utils/cx';

/** A multi-line field styled like the Untitled UI inputs (which have no text area). */
export function TextArea({
  label,
  value,
  onChange,
  hint,
  error,
  placeholder,
  maxLength,
  rows = 4,
  optional,
  className,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  hint?: string;
  error?: string | null;
  placeholder?: string;
  maxLength?: number;
  rows?: number;
  optional?: boolean;
  className?: string;
}) {
  const id = useId();
  const hintId = `${id}-hint`;
  return (
    <div className={cx('flex flex-col gap-1.5', className)}>
      <label
        htmlFor={id}
        className="text-secondary flex items-baseline gap-1.5 text-sm font-medium"
      >
        {label}
        {optional && <span className="text-tertiary font-normal">(optional)</span>}
      </label>
      <textarea
        id={id}
        value={value}
        rows={rows}
        maxLength={maxLength}
        placeholder={placeholder}
        aria-invalid={error ? true : undefined}
        aria-describedby={error || hint ? hintId : undefined}
        onChange={(event) => onChange(event.target.value)}
        className={cx(
          'bg-primary text-md text-primary placeholder:text-placeholder w-full resize-y rounded-lg px-3.5 py-3 shadow-xs ring-1 outline-none ring-inset focus:ring-2',
          error ? 'ring-error_subtle focus:ring-error' : 'ring-primary focus:ring-brand',
        )}
      />
      {(error || hint || maxLength) && (
        <p
          id={hintId}
          className={cx(
            'flex justify-between gap-4 text-sm',
            error ? 'text-error-primary' : 'text-tertiary',
          )}
        >
          <span>{error ?? hint}</span>
          {maxLength && value.length > maxLength * 0.8 && (
            <span className="text-tertiary shrink-0 tabular-nums">
              {value.length}/{maxLength}
            </span>
          )}
        </p>
      )}
    </div>
  );
}
