import { AUTH_PROVIDERS, CLIENT_APPS, LANGUAGES, USER_ROLES, USER_STATUSES } from '@dhondo/shared';
import { pgEnum } from 'drizzle-orm/pg-core';

// Postgres enums built from the shared constants, so the database and the apps always agree.
export const userRoleEnum = pgEnum('user_role', USER_ROLES);
export const userStatusEnum = pgEnum('user_status', USER_STATUSES);
export const languageEnum = pgEnum('language', LANGUAGES);
export const authProviderEnum = pgEnum('auth_provider', AUTH_PROVIDERS);
export const clientAppEnum = pgEnum('client_app', CLIENT_APPS);
