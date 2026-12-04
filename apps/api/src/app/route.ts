import { appVersion } from '@/lib/env';
import { json } from '@/lib/http';

export const GET = () =>
  json({
    name: 'dhondo-api',
    version: appVersion(),
    health: '/v1/vibe-check',
    reference: 'docs/api.md in the repo',
  });
