import type { AppId, SignInResult } from '@dhondo/shared';

/**
 * Two httpOnly cookies per app:
 *   pass    - ML-DSA-44 signed, lives 15 minutes, read on every request
 *   session - opaque 256-bit token, lives up to 30 days, only sent to the api to get a new pass
 *
 * Names include the app, because on localhost every port shares cookies.
 * In production they get the __Host- prefix: https only, this exact host only.
 */

const secure = () =>
  process.env.NODE_ENV === 'production' && process.env.DHONDO_INSECURE_COOKIES !== 'true';

export function cookieNames(app: AppId) {
  const prefix = secure() ? '__Host-' : '';
  return { pass: `${prefix}dhondo-${app}-pass`, session: `${prefix}dhondo-${app}-session` };
}

const baseOptions = () => ({ httpOnly: true, secure: secure(), sameSite: 'lax' as const, path: '/' });

interface CookieWriter {
  set(name: string, value: string, options: Record<string, unknown>): unknown;
  delete(name: string): unknown;
}

export function writeAuthCookies(jar: CookieWriter, app: AppId, result: SignInResult) {
  const names = cookieNames(app);
  jar.set(names.pass, result.pass, { ...baseOptions(), expires: new Date(result.passExpiresAt) });
  jar.set(names.session, result.sessionToken, { ...baseOptions(), expires: new Date(result.sessionExpiresAt) });
}

export function clearAuthCookies(jar: CookieWriter, app: AppId) {
  const names = cookieNames(app);
  jar.delete(names.pass);
  jar.delete(names.session);
}
