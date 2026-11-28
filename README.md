# Cinemium

Cinemium is live at https://mahomesishim.github.io/cinemium/. GitHub Pages serves the frontend. Firebase Authentication handles sign-in, Cloud Firestore stores the movie and TV catalog, and Cloud Storage is configured in the app for owned media uploads.

## Source and deployment

The standalone app is in [cinemium-source-v2.zip](cinemium-source-v2.zip). The Pages workflow extracts that archive, checks TypeScript, builds the app, and deploys it on pushes to main. The older files at the repository root are from a previous version and are not used by the Pages workflow.

For local development, extract the archive, run `npm ci`, copy `.env.example` to `.env.local`, fill in the Firebase web app configuration, and run `npm run dev`. The Firebase web configuration is public client configuration; never commit service account credentials.

## Backend setup

The Firebase project is `cinemium-1c483`. Email/Password Authentication and Cloud Firestore are enabled. Firestore rules restrict catalog edits to an account whose `users/{uid}` document has `role: "admin"`. New accounts are guests. The owner must create an account and then set its role in the Firebase Console.

Cloud Storage needs the Firebase Blaze pay as you go plan before the media bucket can be created. After the owner enables billing, create the bucket and publish the included `storage.rules`. File uploads will fail until then.

The previous catalog and uploaded media lived in browser IndexedDB on the old site's origin. They do not transfer automatically to this domain. Re-enter titles and re-upload owned media after admin access and Storage are ready. Some social and profile features still store data in the current browser.

TMDB auto-fill needs a server-side endpoint; GitHub Pages hosts only static files. Manual title entry works without it.
