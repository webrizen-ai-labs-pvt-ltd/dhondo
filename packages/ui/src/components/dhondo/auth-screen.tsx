import type { ReactNode } from 'react';
import { GradientMesh } from './gradient-mesh';
import { DhondoLogo } from './logo';

/**
 * Split screen used by every sign-in page: the form on paper on one side,
 * the live gradient mesh with a line of copy on the other.
 */
export function AuthScreen({
  logoSuffix,
  homeHref = '/',
  quote,
  quoteHindi,
  children,
}: {
  logoSuffix?: string;
  homeHref?: string;
  quote: string;
  quoteHindi?: string;
  children: ReactNode;
}) {
  return (
    <main className="grid min-h-dvh lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <div className="flex flex-col px-6 py-8 sm:px-12">
        <a href={homeHref} className="text-xl">
          <DhondoLogo suffix={logoSuffix} />
        </a>
        <div className="flex flex-1 items-center justify-center py-12">
          <div className="surface-card w-full max-w-md rounded-3xl p-6 sm:p-8">{children}</div>
        </div>
      </div>

      <div className="relative hidden overflow-hidden bg-ink lg:block">
        <GradientMesh palette="night" />
        <div className="absolute inset-x-12 bottom-12 max-w-lg text-paper">
          {quoteHindi && (
            <p lang="hi" className="mb-3 text-display-xs text-marigold">
              {quoteHindi}
            </p>
          )}
          <p className="headline text-display-md">{quote}</p>
        </div>
      </div>
    </main>
  );
}
