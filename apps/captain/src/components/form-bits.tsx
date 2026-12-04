import { useId, type ReactNode } from 'react';
import { cx } from '@dhondo/ui/utils/cx';

/**
 * Small form pieces the vendored kit doesn't have: a textarea, a native
 * select (most reliable on cheap Android phones) and a field-level error.
 */

const fieldBox =
  'w-full rounded-lg bg-primary px-3.5 py-3 text-md text-primary shadow-xs ring-1 ring-primary outline-none ring-inset transition placeholder:text-placeholder focus:ring-2 focus:ring-brand disabled:cursor-not-allowed disabled:opacity-60';

export function FieldError({ children }: { children?: ReactNode }) {
  if (!children) return null;
  return (
    <p role="alert" className="text-error-primary text-sm">
      {children}
    </p>
  );
}

export function TextArea({
  label,
  hint,
  error,
  value,
  onChange,
  maxLength,
  minLength,
  rows = 4,
  placeholder,
  disabled,
}: {
  label: string;
  hint?: ReactNode;
  error?: string | null;
  value: string;
  onChange: (value: string) => void;
  maxLength?: number;
  minLength?: number;
  rows?: number;
  placeholder?: string;
  disabled?: boolean;
}) {
  const id = useId();
  const length = value.trim().length;
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-secondary text-sm font-medium">
        {label}
      </label>
      <textarea
        id={id}
        rows={rows}
        value={value}
        maxLength={maxLength}
        placeholder={placeholder}
        disabled={disabled}
        aria-invalid={Boolean(error) || undefined}
        onChange={(event) => onChange(event.target.value)}
        className={cx(fieldBox, 'resize-y', error && 'ring-error_subtle focus:ring-error')}
      />
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          {error ? (
            <FieldError>{error}</FieldError>
          ) : (
            hint && <p className="text-tertiary text-sm">{hint}</p>
          )}
        </div>
        {maxLength && (
          <span
            className={cx(
              'shrink-0 text-xs tabular-nums',
              minLength && length > 0 && length < minLength
                ? 'text-warning-primary'
                : 'text-quaternary',
            )}
          >
            {length}/{maxLength}
          </span>
        )}
      </div>
    </div>
  );
}

export function NativeSelect({
  label,
  hint,
  error,
  value,
  onChange,
  options,
  placeholder,
  disabled,
}: {
  label: string;
  hint?: ReactNode;
  error?: string | null;
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
  placeholder?: string;
  disabled?: boolean;
}) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-secondary text-sm font-medium">
        {label}
      </label>
      <select
        id={id}
        value={value}
        disabled={disabled}
        aria-invalid={Boolean(error) || undefined}
        onChange={(event) => onChange(event.target.value)}
        className={cx(fieldBox, 'min-h-12 appearance-auto', error && 'ring-error_subtle')}
      >
        {placeholder && (
          <option value="" disabled>
            {placeholder}
          </option>
        )}
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      {error ? (
        <FieldError>{error}</FieldError>
      ) : (
        hint && <p className="text-tertiary text-sm">{hint}</p>
      )}
    </div>
  );
}

/** A big, tappable on/off chip (languages, ID type). */
export function Chip({
  selected,
  onClick,
  children,
  disabled,
}: {
  selected: boolean;
  onClick: () => void;
  children: ReactNode;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      disabled={disabled}
      onClick={onClick}
      className={cx(
        'outline-focus-ring inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-sm font-medium ring-1 transition ring-inset focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-60',
        selected
          ? 'bg-ink text-paper ring-ink'
          : 'bg-primary text-secondary ring-primary hover:bg-primary_hover',
      )}
    >
      {children}
    </button>
  );
}

/** Success or error line under a form. */
export function FormMessage({ message }: { message: { ok: boolean; text: string } | null }) {
  if (!message) return null;
  return (
    <p
      role={message.ok ? 'status' : 'alert'}
      className={cx(
        'rounded-xl px-4 py-3 text-sm',
        message.ok
          ? 'bg-success-primary text-success-primary'
          : 'bg-error-primary text-error-primary',
      )}
    >
      {message.text}
    </p>
  );
}
