import path from 'node:path';
import type { NextConfig } from 'next';
import pkg from './package.json' with { type: 'json' };

const config: NextConfig = {
  transpilePackages: ['@dhondo/ui', '@dhondo/auth-kit', '@dhondo/shared'],
  experimental: {
    optimizePackageImports: ['@untitledui/icons'],
    agentUpgrade: false,
    // Photo uploads pass through a server action. The browser shrinks them first; the api caps them at 5 MB.
    serverActions: { bodySizeLimit: '6mb' },
  },
  // The changelog page reads CHANGELOG.md files: ship them with the server.
  outputFileTracingRoot: path.resolve(process.cwd(), '../..'),
  outputFileTracingIncludes: {
    '/changelog': ['./CHANGELOG.md', '../api/CHANGELOG.md'],
  },
  env: {
    NEXT_PUBLIC_APP_VERSION: pkg.version,
  },
  poweredByHeader: false,
  // Agent notes live once, in the root CLAUDE.md, not in every app.
  agentRules: false,
};

export default config;
