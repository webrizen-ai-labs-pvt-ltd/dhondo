import type { ReactNode } from 'react';
import { cx } from '../../utils/cx';

const sizes = {
  sm: 'size-9 rounded-[10px] *:size-[18px]',
  md: 'size-12 rounded-[14px] *:size-6',
  lg: 'size-16 rounded-[18px] *:size-8',
};

/**
 * A textured icon block: porcelain on light pages, lacquer (with a glowing
 * marigold glyph) for the one thing on a screen you want to stand out.
 */
export function IconTile({
  children,
  tone = 'light',
  size = 'md',
  className,
}: {
  children: ReactNode;
  tone?: 'light' | 'ink';
  size?: keyof typeof sizes;
  className?: string;
}) {
  return (
    <span aria-hidden className={cx('icon-tile', tone === 'ink' && 'icon-tile-ink', sizes[size], className)}>
      {children}
    </span>
  );
}
