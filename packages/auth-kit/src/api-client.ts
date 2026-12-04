import type { ApiErrorBody } from '@dhondo/shared';

/** Server only. Talks to the Dhondo api from a frontend's server. */

export class ApiRequestError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

function config() {
  const apiUrl = process.env.DHONDO_API_URL ?? 'http://localhost:4000';
  const key = process.env.DHONDO_INTERNAL_KEY;
  if (!key) throw new Error('DHONDO_INTERNAL_KEY is not set. Run `bun run make-secrets` from the repo root.');
  return { apiUrl: apiUrl.replace(/\/$/, ''), key };
}

export interface ApiFetchOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  /** JSON-encoded, unless it is FormData (a file upload), which is sent as multipart. */
  body?: unknown;
  /** The signed-in person's pass, for routes that need one. */
  pass?: string;
  /** The visitor's IP, for the api's rate limits. */
  clientIp?: string | null;
}

export async function apiFetch<T>(path: string, options: ApiFetchOptions = {}): Promise<T> {
  const { apiUrl, key } = config();
  const isForm = options.body instanceof FormData;
  const headers: Record<string, string> = { 'x-dhondo-key': key, accept: 'application/json' };
  if (options.body !== undefined && !isForm) headers['content-type'] = 'application/json';
  if (options.pass) headers.authorization = `Bearer ${options.pass}`;
  if (options.clientIp) headers['x-dhondo-client-ip'] = options.clientIp;

  let response: Response;
  try {
    response = await fetch(`${apiUrl}${path}`, {
      method: options.method ?? 'GET',
      headers,
      body: options.body === undefined ? undefined : isForm ? (options.body as FormData) : JSON.stringify(options.body),
      cache: 'no-store',
      signal: AbortSignal.timeout(15_000),
    });
  } catch (error) {
    console.error(`[auth-kit] can't reach the api at ${apiUrl}`, error);
    throw new ApiRequestError(503, 'api_unreachable', "We can't reach Dhondo right now. Try again in a moment.");
  }

  const data = (await response.json().catch(() => null)) as (T & Partial<ApiErrorBody>) | null;
  if (!response.ok) {
    throw new ApiRequestError(
      response.status,
      data?.error?.code ?? 'api_error',
      data?.error?.message ?? 'Something went wrong. Try again.',
    );
  }
  return data as T;
}

/**
 * For bytes, not JSON (e.g. a photo): returns the api's response as it is, so
 * a route handler can stream it on to the browser. Errors keep their status.
 */
export async function apiRaw(path: string, options: { pass?: string } = {}): Promise<Response> {
  const { apiUrl, key } = config();
  const headers: Record<string, string> = { 'x-dhondo-key': key };
  if (options.pass) headers.authorization = `Bearer ${options.pass}`;
  try {
    return await fetch(`${apiUrl}${path}`, { headers, cache: 'no-store', signal: AbortSignal.timeout(15_000) });
  } catch (error) {
    console.error(`[auth-kit] can't reach the api at ${apiUrl}`, error);
    return new Response('The api is unreachable.', { status: 503 });
  }
}
