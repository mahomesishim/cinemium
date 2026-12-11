# Cinemium

Cinemium runs at https://mahomesishim.github.io/cinemium/. GitHub Pages hosts the frontend. Firebase Authentication handles accounts, and Cloud Firestore stores the movie and TV catalog, genres, shared avatar library, shop catalog, and selected profile settings. The Firebase project is `cinemium-1c483`.

The Pages workflow builds `cinemium-source-v9.zip`, then copies the three player files listed below from the repository into the build. The older ZIP files and most root-level source files are snapshots. Editing a player file on GitHub's `main` branch triggers the Pages build.

## Local development

1. Extract `cinemium-source-v9.zip` and run `npm ci` inside the extracted folder.
2. Copy `.env.example` to `.env.local` there and enter the Firebase web app configuration.
3. Run `npm run dev`.

The `VITE_FIREBASE_*` values are public web configuration. Never commit service account credentials or an Admin SDK key.

## Accounts and permissions

New accounts register with a real email address and password. Registration sends a verification email; Settings can resend it and check verification status. An existing username-only account can sign in with its username, then add a recovery email in Settings. Firebase requires the current password to confirm the email change. After the verification link is opened, the new email becomes the sign-in and recovery address.

The app loads the signed-in person's profile from `users/{uid}` in Firestore. On refresh, the "Who's watching?" screen displays that profile. New accounts start as guests. The published Firestore rules permit catalog edits only for an account whose document has `role: "admin"` or `role: "owner"`; clients cannot grant themselves either role.

Movies and TV shows, including genres, save under `content/{id}`. Shared profile pictures save under `site/avatars/items/{id}`. Existing pictures from this site's browser storage migrate when an administrator opens the site; large images are resized to 256 pixels first. A selected picture ID saves in the member's `users/{uid}` document, so the same image appears on the profile picker after refresh. Shop picture and name color definitions save under `site/shop/perks/{id}`. The equipped name color saves in the member document. Purchased perks and Uranium points remain browser-local, so the virtual shop is not tamper resistant or synchronized across devices.

## Editing the player

- [`src/config/embedPlayer.ts`](src/config/embedPlayer.ts) sets the optional player host, paths, and query parameters.
- [`src/components/feature/VideoEmbedPlayer.tsx`](src/components/feature/VideoEmbedPlayer.tsx) renders the embedded demo player.
- [`src/pages/player/page.tsx`](src/pages/player/page.tsx) contains the Cinemium playback screen and controls.

Open those files on GitHub, use the pencil button to edit, and commit to `main` to deploy. Only point an embedded player at a host and media you are authorized to use. The built-in HTML5 player handles authorized video URLs stored with each title.

## Current limits

Cloud Storage has not been provisioned because it requires Firebase's Blaze pay as you go plan. Catalog entries can use external artwork and video URLs. Profile picture files are reduced to small thumbnails and stored in Firestore; full-size movie and episode file uploads still require Cloud Storage.

TMDB auto-fill reads its API key from the admin-only Firestore document `integrations/tmdb`. Its `apiKey` field is set in Firebase Console, and Firestore rules allow only an admin to read it. The key is sent directly from the signed-in admin's browser to TMDB; it is never included in the public JavaScript build. Firebase Cloud Functions would provide a server-side proxy but require the Blaze plan.

The previous catalog and media lived in browser IndexedDB on the old site's origin, so they did not transfer automatically. Some social features still use browser local storage. Manual title entry also works on GitHub Pages.
