import type { FastifyRequest } from 'fastify';

/** Who is calling, from where. Stored on sessions and security events. */
export interface RequestContext {
  ip: string;
  userAgent: string | null;
}

export function requestContext(request: FastifyRequest): RequestContext {
  return { ip: request.ip, userAgent: request.headers['user-agent'] ?? null };
}
