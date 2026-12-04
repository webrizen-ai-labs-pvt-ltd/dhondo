import path from 'node:path';
import type { NextConfig } from 'next';
import pkg from './package.json' with { type: 'json' };

const monorepoRoot = path.resolve(process.cwd(), '../..');

const config: NextConfig = {
  transpilePackages: ['@dhondo/ui', '@dhondo/auth-kit', '@dhondo/shared'],
  experimental: {
    optimizePackageImports: ['@untitledui/icons'],
    agentUpgrade: false,
    // Photo uploads pass through a server action. The browser shrinks them first; the api caps them at 5 MB.
    serverActions: { bodySizeLimit: '6mb' },
  },
  // The changelog page reads every app's CHANGELOG.md: ship them with the server.
  outputFileTracingRoot: monorepoRoot,
  outputFileTracingIncludes: {
    '/changelog': ['../*/CHANGELOG.md'],
  },
  env: {
    NEXT_PUBLIC_APP_VERSION: pkg.version,
  },
  // Home page photos come from Unsplash (free licence). Move them to our own storage before launch.
  images: {
    remotePatterns: [{ protocol: 'https', hostname: 'images.unsplash.com', pathname: '/**' }],
  },
  poweredByHeader: false,
  // Agent notes live once, in the root CLAUDE.md, not in every app.
  agentRules: false,
};

export default config;
