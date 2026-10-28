/**
 * An expected error with a stable `code` the apps can branch on.
 * Anything thrown that is not an AppError is treated as a bug and returned as a generic 500.
 */
export class AppError extends Error {
  constructor(
    readonly statusCode: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = 'AppError';
  }
}

export const errors = {
  unauthorized: (message = 'Please log in again') => new AppError(401, 'unauthorized', message),
  forbidden: (message = 'You are not allowed to do this') =>
    new AppError(403, 'forbidden', message),
  notFound: (message = 'Not found') => new AppError(404, 'not_found', message),
  invalidCode: () => new AppError(400, 'invalid_code', 'The code is wrong or has expired'),
  tooManyAttempts: () =>
    new AppError(400, 'too_many_attempts', 'Too many wrong tries. Request a new code.'),
  rateLimited: (message: string) => new AppError(429, 'rate_limited', message),
  accountSuspended: () =>
    new AppError(403, 'account_suspended', 'This account is suspended. Contact Dhondo support.'),
  notAdmin: () => new AppError(403, 'not_admin', 'This account does not have admin access'),
  invalidGoogleToken: () =>
    new AppError(401, 'invalid_google_token', 'Google sign-in failed. Please try again.'),
  googleNotConfigured: () =>
    new AppError(503, 'google_not_configured', 'Google sign-in is not available right now'),
  emailFailed: () =>
    new AppError(502, 'email_failed', 'We could not send the email. Please try again.'),
};
