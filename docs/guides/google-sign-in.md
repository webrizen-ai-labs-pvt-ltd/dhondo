# Setting up Google sign-in

Google sign-in needs a free Google Cloud project with **OAuth client IDs**: one per platform (web, Android, iOS).
The API accepts a Google token only if it was issued for one of these IDs.

Until this is done, `/auth/google` returns `google_not_configured` and email-code login still works.

## 1. Create the project

1. Go to https://console.cloud.google.com/ and sign in with the Webrizen Google account.
2. Top bar → project picker → **New project** → name it `Dhondo` → Create.

## 2. Set up the consent screen

1. Menu → **APIs & Services → OAuth consent screen** (also called "Google Auth Platform → Branding").
2. App name: `Dhondo`. Support email: your support address. Upload the app icon from `brand/assets/dhondo-app-icon.svg` (export as PNG first).
3. Audience: **External**.
4. Scopes: only `openid`, `email` and `profile` are needed. These need no Google review.
5. While testing, add your own Google accounts as **test users**. Publish the app before launch.

## 3. Create the client IDs

Menu → **APIs & Services → Credentials → Create credentials → OAuth client ID**.

| Type                | Used by                                                          | What Google asks for                                                                                  |
| ------------------- | ---------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| **Web application** | Customer website, admin panel, and the Expo apps' token exchange | Authorised JavaScript origins, e.g. `http://localhost:3000`, later `https://dhondo.in`                |
| **Android**         | Customer app, Captain app                                        | Package name (e.g. `in.dhondo.customer`) and SHA-1 signing fingerprint, available once the apps exist |
| **iOS**             | Customer app, Captain app                                        | Bundle ID                                                                                             |

Android and iOS IDs can wait until we build the mobile apps. Start with the **Web** one.

## 4. Give the IDs to the API

Put every client ID in `apps/api/.env` (and the production settings), comma-separated:

```
GOOGLE_CLIENT_IDS=1234-web.apps.googleusercontent.com,1234-android.apps.googleusercontent.com
```

Client IDs are not secret. The **client secret** shown for the web client is not needed by the API; don't put it in the repo.
