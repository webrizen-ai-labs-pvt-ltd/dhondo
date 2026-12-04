import type { AppId } from './apps';
import type { Role } from './roles';

export type UserStatus = 'active' | 'blocked';

/** A user as the API sends it out. Never contains secrets. */
export interface PublicUser {
  id: string;
  email: string;
  name: string | null;
  /** 10-digit Indian mobile number. */
  phone: string | null;
  cityId: string | null;
  /** Area or locality within the city. */
  area: string | null;
  roles: Role[];
  status: UserStatus;
  createdAt: string;
  lastSignInAt: string | null;
}

/**
 * What a signed pass says about its holder. The API signs it with ML-DSA-44
 * (FIPS 204), so the frontends can trust it without asking the API.
 */
export interface PassClaims {
  /** user id */
  sub: string;
  /** session id */
  sid: string;
  app: AppId;
  email: string;
  name: string | null;
  roles: Role[];
  /** issued at, seconds since epoch */
  iat: number;
  /** expires at, seconds since epoch */
  exp: number;
}

/** Returned when someone signs in or refreshes their pass. */
export interface SignInResult {
  pass: string;
  passExpiresAt: string;
  sessionToken: string;
  sessionExpiresAt: string;
  user: PublicUser;
}

export interface SessionInfo {
  id: string;
  app: AppId;
  device: string | null;
  createdAt: string;
  lastUsedAt: string;
  current: boolean;
}

export interface ApiErrorBody {
  error: {
    code: string;
    message: string;
    fields?: Record<string, string>;
  };
}

export interface Paginated<T> {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
}

export interface PassKey {
  kid: string;
  alg: 'ML-DSA-44';
  /** base64url public key */
  publicKey: string;
}

/** What a frontend server action hands back to the browser. */
export type ActionResult<T = undefined> =
  | { ok: true; data: T }
  | { ok: false; message: string; code?: string };

export interface ReleaseInfo {
  name: string;
  version: string;
}

/** Numbers for the admin overview. */
export interface AdminStats {
  total: number;
  customers: number;
  captains: number;
  admins: number;
  blocked: number;
  activeSessions: number;
  captainsWaiting: number;
  captainsApproved: number;
  openJobs: number;
  bookedJobs: number;
  doneJobs: number;
  reviews: number;
  hiddenReviews: number;
}
