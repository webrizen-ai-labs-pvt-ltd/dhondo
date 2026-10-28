import { OAuth2Client } from 'google-auth-library';

export interface GoogleProfile {
  /** Google's permanent ID for this account. Unlike email, it never changes. */
  sub: string;
  email: string;
  name: string | null;
  picture: string | null;
}

/** Checks a Google ID token. Returns the profile, or null if the token is not valid for Dhondo. */
export type GoogleVerifier = (idToken: string) => Promise<GoogleProfile | null>;

/**
 * Verifies ID tokens with Google's official library. A token is accepted only if Google signed it,
 * it was issued for one of Dhondo's own client IDs (web, Android, iOS), and the email is verified.
 */
export function createGoogleVerifier(clientIds: string[]): GoogleVerifier {
  const client = new OAuth2Client();

  return async (idToken) => {
    try {
      const ticket = await client.verifyIdToken({ idToken, audience: clientIds });
      const payload = ticket.getPayload();
      if (!payload?.sub || !payload.email || payload.email_verified !== true) return null;

      return {
        sub: payload.sub,
        email: payload.email,
        name: payload.name ?? null,
        picture: payload.picture ?? null,
      };
    } catch {
      return null;
    }
  };
}
