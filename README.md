# Cinemium

Live site: https://mahomesishim.github.io/cinemium/

GitHub Pages hosts the frontend. Firebase Authentication handles accounts and Cloud Firestore stores the movie and TV catalog. The Firebase project is `cinemium-1c483`.

## Source and deployment

The standalone app is in [cinemium-source-v5.zip](cinemium-source-v5.zip). The [Pages workflow](.github/workflows/pages.yml) extracts that archive, checks TypeScript, builds the app, and deploys it on pushes to `main`. Older files at the repository root are from a previous version and are not used by Pages.

For local development, extract the archive, run `npm ci`, copy `.env.example` to `.env.local`, enter the Firebase web app configuration, and run `npm run dev`. The `VITE_FIREBASE_*` values are public web configuration. Never commit service account credentials.

## Accounts and permissions

New accounts register with a real email address and password. Existing accounts created with a username can still sign in with that username and their current password. In Settings, they can add a recovery email and verify it before using email sign-in or password reset.

New accounts are guests. Firestore rules allow catalog edits only when the signed-in account’s `users/{uid}` document has `role: "admin"`. Clients cannot grant themselves that role. The owner account must be verified before its role is changed in Firebase Console.

## Current limits

Cloud Storage is not provisioned because it requires the Firebase Blaze pay as you go plan. The owner chose to keep Cinemium without media uploads for now. Catalog entries can use external artwork and video URLs. File uploads will fail until a Storage bucket exists and `storage.rules` is published.

The previous catalog and media lived in browser IndexedDB on the old site’s origin; they do not transfer to this domain automatically. Titles must be entered again. Some social and profile features still use the current browser’s local storage. TMDB auto-fill needs a server endpoint, which GitHub Pages does not provide; manual title entry works.
