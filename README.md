# Cinemium

Live site: https://mahomesishim.github.io/cinemium/

GitHub Pages hosts the frontend. Firebase Authentication handles accounts, and Cloud Firestore stores the movie and TV catalog. The Firebase project is `cinemium-1c483`.

## Source and deployment

The standalone app is in [cinemium-source-v8.zip](cinemium-source-v8.zip). The [Pages workflow](.github/workflows/pages.yml) extracts that archive, checks TypeScript, builds it, and deploys it on pushes to `main`. Older files at the repository root are from a previous version and are not used by Pages.

For local development, extract the archive, run `npm ci`, copy `.env.example` to `.env.local`, enter the Firebase web app configuration, and run `npm run dev`. The `VITE_FIREBASE_*` values are public web configuration. Never commit service account credentials.

## Accounts and permissions

New accounts register with a real email address and password. Registration sends a verification email, and Settings can resend it or check verification status. An existing username-only account can sign in with its username, then add a recovery email in Settings. Firebase requires the current password to confirm the email change. After opening the verification link, the new email becomes the sign-in and recovery address.

On refresh, the “Who’s watching?” screen displays the signed-in person’s Firestore profile. New accounts start as guests. Firestore rules permit catalog edits only when `users/{uid}` has `role: "admin"` or `role: "owner"`; clients cannot grant themselves either role.

## Current limits

Cloud Storage is not provisioned because it requires Firebase’s Blaze pay as you go plan. The owner chose to keep Cinemium without media uploads for now. Catalog entries can use external artwork and video URLs.

The previous catalog and media lived in browser IndexedDB on the old site’s origin, so they did not transfer automatically. Some social and profile features still use browser local storage. TMDB auto-fill reads an admin-only API key from Firestore and calls TMDB from the signed-in administrator's browser. The key is not included in the public source archive or JavaScript build. Manual title entry also works on GitHub Pages.
