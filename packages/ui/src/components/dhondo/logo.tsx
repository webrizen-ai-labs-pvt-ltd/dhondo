import type { SVGProps } from 'react';
import { cx } from '../../utils/cx';

/**
 * The binoculars mark: two d's back to back, marigold pupils looking up and
 * to the right. Geometry copied from brand/assets/dhondo-symbol-*.svg.
 */

type Tone = 'ink' | 'paper';

const ink = '#15162E';
const paper = '#F6F2EA';
const pupilOn: Record<Tone, string> = { ink: '#E0A020', paper: '#F2B53C' };

export function DhondoSymbol({
  tone = 'ink',
  title = 'Dhondo',
  ...props
}: SVGProps<SVGSVGElement> & { tone?: Tone; title?: string }) {
  const body = tone === 'ink' ? ink : paper;
  return (
    <svg viewBox="0 0 130 100" role="img" aria-label={title} {...props}>
      <g fill={body}>
        <path d="M46 9a7 7 0 0 1 14 0V98H46Z" />
        <path d="M70 9a7 7 0 0 1 14 0V98H70Z" />
        <rect x="58" y="46" width="14" height="10" />
      </g>
      <g fill="none" stroke={body} strokeWidth="14">
        <circle cx="30" cy="68" r="23" />
        <circle cx="100" cy="68" r="23" />
      </g>
      <g fill={pupilOn[tone]}>
        <circle cx="36" cy="62" r="6" />
        <circle cx="106" cy="62" r="6" />
      </g>
    </svg>
  );
}

/** Symbol plus wordmark. Pass `suffix` for sub-brands, e.g. "captain". */
export function DhondoLogo({
  tone = 'ink',
  suffix,
  className,
}: {
  tone?: Tone;
  suffix?: string;
  className?: string;
}) {
  return (
    <span
      className={cx(
        'inline-flex items-center gap-2 select-none',
        tone === 'ink' ? 'text-ink' : 'text-paper',
        className,
      )}
    >
      <DhondoSymbol tone={tone} className="h-[1.1em] w-auto" aria-hidden title="" />
      <span className="wordmark leading-none">dhondo</span>
      {suffix && (
        <span
          className={cx(
            'rounded-md px-1.5 py-0.5 text-[0.45em] leading-none font-semibold tracking-wide uppercase',
            tone === 'ink' ? 'bg-ink text-marigold' : 'bg-marigold text-ink',
          )}
        >
          {suffix}
        </span>
      )}
    </span>
  );
}
