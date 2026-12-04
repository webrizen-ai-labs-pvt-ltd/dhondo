import { cookies, headers } from 'next/headers';
import { redirect, unstable_rethrow } from 'next/navigation';
import { NextResponse, type NextRequest } from 'next/server';
import {
  codeSchema,
  emailSchema,
  type ActionResult,
  type AppId,
  type PassClaims,
  type SignInResult,
} from '@dhondo/shared';
import { ApiRequestError, apiFetch, apiRaw, type ApiFetchOptions } from './api-client';
import { clearAuthCookies, cookieNames, writeAuthCookies } from './cookies';
import { verifyPass } from './pass-keys';
import { clientIpFrom, describeDevice, safeNextPath } from './request-info';

export interface AuthOptions {
  /** Paths anyone can see. Everything else needs a signed-in person. */
  isPublic: (pathname: string) => boolean;
  signInPath?: string;
  /** Where people land after signing in. */
  homePath?: string;
}

/** Clears cookies and sends people to sign in. Each app mounts this at /auth/sign-out. */
const SIGN_OUT_PATH = '/auth/sign-out';

/** Refresh a pass this many seconds before it expires, so it never runs out mid-request. */
const REFRESH_LEEWAY_SECONDS = 60;

const fail = (error: unknown): { ok: false; message: string; code?: string } => {
  if (error instanceof ApiRequestError) return { ok: false, message: error.message, code: error.code };
  console.error('[auth-kit]', error);
  return { ok: false, message: 'Something went wrong. Try again.' };
};

/**
 * Everything a frontend needs for auth, bound to one app.
 *
 *   export const auth = createAuth('web', { isPublic: ... });
 *
 * Use `auth.proxy` in proxy.ts, `auth.viewer()` in server components, and the
 * action helpers inside 'use server' files.
 */
export function createAuth(app: AppId, options: AuthOptions) {
  const signInPath = options.signInPath ?? '/sign-in';
  const homePath = options.homePath ?? '/';
  const names = cookieNames(app);

  // ---------- proxy: runs before every page ----------

  async function proxy(request: NextRequest): Promise<NextResponse> {
    const { pathname, search } = request.nextUrl;
    let claims = await verifyPass(request.cookies.get(names.pass)?.value, REFRESH_LEEWAY_SECONDS);
    let refreshed: SignInResult | null = null;
    let signedOut = false;

    // Pass missing or about to expire: swap the session token for a new one.
    const sessionToken = request.cookies.get(names.session)?.value;
    if (!claims && sessionToken) {
      try {
        refreshed = await apiFetch<SignInResult>('/v1/auth/refresh', {
          method: 'POST',
          body: { sessionToken, app },
          clientIp: clientIpFrom(request.headers),
        });
        claims = await verifyPass(refreshed.pass);
      } catch (error) {
        // 401/403: the session is over. Anything else (api down): keep the cookies and try next time.
        signedOut = error instanceof ApiRequestError && (error.status === 401 || error.status === 403);
      }
    }

    let response: NextResponse;
    if (!claims && !options.isPublic(pathname)) {
      const url = new URL(signInPath, request.url);
      url.searchParams.set('next', `${pathname}${search}`);
      response = NextResponse.redirect(url);
    } else if (claims && pathname === signInPath) {
      const next = safeNextPath(request.nextUrl.searchParams.get('next'), homePath);
      response = NextResponse.redirect(new URL(next, request.url));
    } else {
      // Hand the fresh pass to this same request, so the page renders signed in.
      if (refreshed) request.cookies.set(names.pass, refreshed.pass);
      if (signedOut) {
        request.cookies.delete(names.pass);
        request.cookies.delete(names.session);
      }
      response = NextResponse.next({ request: { headers: request.headers } });
    }

    if (refreshed) writeAuthCookies(response.cookies, app, refreshed);
    if (signedOut) clearAuthCookies(response.cookies, app);
    return response;
  }

  // ---------- server components ----------

  /** The signed-in person, or null. Checks the ML-DSA signature; no api call. */
  async function viewer(): Promise<PassClaims | null> {
    const jar = await cookies();
    const claims = await verifyPass(jar.get(names.pass)?.value);
    return claims?.app === app ? claims : null;
  }

  /** Like viewer(), but sends people to sign in when there is nobody. */
  async function requireViewer(): Promise<PassClaims> {
    const claims = await viewer();
    if (!claims) redirect(signInPath);
    return claims;
  }

  /**
   * Calls the api as the signed-in person. If the api says the session is
   * over (signed out elsewhere, blocked), clears cookies and goes to sign in.
   */
  async function api<T>(path: string, init: Omit<ApiFetchOptions, 'pass'> = {}): Promise<T> {
    const jar = await cookies();
    const pass = jar.get(names.pass)?.value;
    if (!pass) redirect(SIGN_OUT_PATH);
    try {
      return await apiFetch<T>(path, { ...init, pass });
    } catch (error) {
      if (error instanceof ApiRequestError && error.status === 401) redirect(SIGN_OUT_PATH);
      throw error;
    }
  }

  // ---------- server actions ----------

  async function requestCode(rawEmail: string): Promise<ActionResult<{ expiresInSeconds: number }>> {
    const email = emailSchema.safeParse(rawEmail);
    if (!email.success) return { ok: false, message: email.error.issues[0]!.message };
    try {
      const data = await apiFetch<{ expiresInSeconds: number }>('/v1/auth/code', {
        method: 'POST',
        body: { email: email.data, app },
        clientIp: clientIpFrom(await headers()),
      });
      return { ok: true, data: { expiresInSeconds: data.expiresInSeconds } };
    } catch (error) {
      return fail(error);
    }
  }

  async function verifyCode(rawEmail: string, rawCode: string): Promise<ActionResult> {
    const email = emailSchema.safeParse(rawEmail);
    const code = codeSchema.safeParse(rawCode);
    if (!email.success || !code.success) return { ok: false, message: 'Enter the 6-digit code from the email.' };
    try {
      const h = await headers();
      const result = await apiFetch<SignInResult>('/v1/auth/verify', {
        method: 'POST',
        body: { email: email.data, code: code.data, app, device: describeDevice(h.get('user-agent')) ?? undefined },
        clientIp: clientIpFrom(h),
      });
      writeAuthCookies(await cookies(), app, result);
      return { ok: true, data: undefined };
    } catch (error) {
      return fail(error);
    }
  }

  /** Ends this session at the api and clears the cookies. Never fails. */
  async function endCurrentSession(): Promise<void> {
    const jar = await cookies();
    const sessionToken = jar.get(names.session)?.value;
    if (sessionToken) {
      await apiFetch('/v1/auth/sign-out', { method: 'POST', body: { sessionToken, app } }).catch(() => {});
    }
    clearAuthCookies(jar, app);
  }

  /** For a 'use server' action: sign out, then go to the sign-in page. */
  async function signOut(): Promise<never> {
    await endCurrentSession();
    redirect(signInPath);
  }

  /** Route handler for GET /auth/sign-out. */
  async function signOutRoute(request: NextRequest): Promise<NextResponse> {
    await endCurrentSession();
    return NextResponse.redirect(new URL(signInPath, request.url));
  }

  /** Gets a fresh pass right away, e.g. after a name change so the header shows it. */
  async function refreshNow(): Promise<void> {
    const jar = await cookies();
    const sessionToken = jar.get(names.session)?.value;
    if (!sessionToken) return;
    const result = await apiFetch<SignInResult>('/v1/auth/refresh', {
      method: 'POST',
      body: { sessionToken, app },
    }).catch(() => null);
    if (result) writeAuthCookies(jar, app, result);
  }

  /**
   * Route handler for GET /files/[id]: streams a photo from the api to the
   * signed-in browser (the api decides who may see which photo).
   */
  async function fileRoute(_request: NextRequest, { params }: { params: Promise<{ id: string }> }): Promise<Response> {
    const { id } = await params;
    const pass = (await cookies()).get(names.pass)?.value;
    if (!pass || !/^[0-9a-f]{24}$/i.test(id)) return new Response('Not found', { status: 404 });
    const upstream = await apiRaw(`/v1/files/${id}`, { pass });
    if (!upstream.ok) return new Response('Not found', { status: upstream.status === 401 ? 401 : 404 });
    return new Response(upstream.body, {
      headers: {
        'content-type': upstream.headers.get('content-type') ?? 'application/octet-stream',
        'cache-control': 'private, max-age=3600',
        'x-content-type-options': 'nosniff',
      },
    });
  }

  /** Runs api calls inside a server action and turns errors into a message for the form. */
  async function act(run: () => Promise<unknown>): Promise<ActionResult> {
    try {
      await run();
      return { ok: true, data: undefined };
    } catch (error) {
      // redirect() works by throwing; let it (and other Next.js signals) through.
      unstable_rethrow(error);
      return fail(error);
    }
  }

  /** Like act(), but hands back what `run` returns (e.g. an uploaded photo or the updated job). */
  async function actFor<T>(run: () => Promise<T>): Promise<ActionResult<T>> {
    try {
      return { ok: true, data: await run() };
    } catch (error) {
      unstable_rethrow(error);
      return fail(error);
    }
  }

  return {
    app,
    signInPath,
    proxy,
    viewer,
    requireViewer,
    api,
    requestCode,
    verifyCode,
    signOut,
    signOutRoute,
    refreshNow,
    fileRoute,
    act,
    actFor,
  };
}

export type Auth = ReturnType<typeof createAuth>;
