import path from 'node:path';
import type { NextConfig } from 'next';
import pkg from './package.json' with { type: 'json' };

const config: NextConfig = {
  transpilePackages: ['@dhondo/ui', '@dhondo/auth-kit', '@dhondo/shared'],
  experimental: {
    optimizePackageImports: ['@untitledui/icons'],
    agentUpgrade: false,
  },
  // The changelog page reads every app's CHANGELOG.md: ship them with the server.
  outputFileTracingRoot: path.resolve(process.cwd(), '../..'),
  outputFileTracingIncludes: {
    '/changelog': ['../*/CHANGELOG.md'],
  },
  // Internal tool: keep it out of search engines and other sites' frames.
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Referrer-Policy', value: 'same-origin' },
        ],
      },
    ];
  },
  env: {
    NEXT_PUBLIC_APP_VERSION: pkg.version,
  },
  poweredByHeader: false,
  // Agent notes live once, in the root CLAUDE.md, not in every app.
  agentRules: false,
};

export default config;
