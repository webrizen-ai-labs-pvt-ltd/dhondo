import type { Role } from './roles';

/** The three frontends. Each one signs people in separately and needs one role. */
export const APPS = ['web', 'captain', 'admin'] as const;
export type AppId = (typeof APPS)[number];

export interface AppInfo {
  id: AppId;
  /** Shown to people, e.g. in emails and on the changelog page. */
  label: string;
  /** The role someone needs to use the signed-in part of this app. */
  role: Role;
  /**
   * open: a new email gets an account (and the role) on first sign-in.
   * invite-only: only people who already hold the role can sign in.
   */
  signUp: 'open' | 'invite-only';
  devPort: number;
}

export const APP_INFO: Record<AppId, AppInfo> = {
  web: { id: 'web', label: 'Dhondo', role: 'customer', signUp: 'open', devPort: 3000 },
  captain: { id: 'captain', label: 'Dhondo Captain', role: 'captain', signUp: 'open', devPort: 3001 },
  admin: { id: 'admin', label: 'Dhondo Admin', role: 'admin', signUp: 'invite-only', devPort: 3002 },
};

export const isAppId = (value: unknown): value is AppId =>
  typeof value === 'string' && (APPS as readonly string[]).includes(value);

/** Everything that has its own version and changelog. */
export const RELEASE_TARGETS = ['web', 'captain', 'admin', 'api'] as const;
export type ReleaseTarget = (typeof RELEASE_TARGETS)[number];

export const RELEASE_TARGET_LABELS: Record<ReleaseTarget, string> = {
  web: 'Website',
  captain: 'Captain app',
  admin: 'Admin panel',
  api: 'API',
};
