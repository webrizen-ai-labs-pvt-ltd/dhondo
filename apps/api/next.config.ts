import path from 'node:path';
import type { NextConfig } from 'next';
import pkg from './package.json' with { type: 'json' };

const config: NextConfig = {
  transpilePackages: ['@dhondo/shared'],
  experimental: {
    agentUpgrade: false,
  },
  // /v1/meta reads CHANGELOG.md: ship it with the server.
  outputFileTracingRoot: path.resolve(process.cwd(), '../..'),
  outputFileTracingIncludes: {
    '/v1/meta': ['./CHANGELOG.md'],
  },
  // The api only serves JSON. These headers stop it being framed or sniffed.
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Referrer-Policy', value: 'no-referrer' },
          { key: 'Cache-Control', value: 'no-store' },
        ],
      },
    ];
  },
  env: {
    APP_VERSION: pkg.version,
  },
  poweredByHeader: false,
  // Agent notes live once, in the root CLAUDE.md, not in every app.
  agentRules: false,
};

export default config;
