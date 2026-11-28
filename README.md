# Cinemium

Standalone movie site. GitHub Pages hosts the frontend; Firebase Authentication, Cloud Firestore, and Cloud Storage supply the backend.

## Setup

Extract `cinemium-source-code-only.zip`, run `npm ci`, and use `npm run dev` locally. The site requires Firebase web configuration in `.env.local`. Deploy the included Firestore and Storage rules before publishing, and add your GitHub Pages domain to Firebase Authentication authorized domains.

The old site stored movie titles and uploads in browser IndexedDB, so they do not automatically transfer to this domain. Export anything important from the old browser before retiring that site.

TMDB auto-fill needs a server-side endpoint. GitHub Pages hosts static files only; manual title entry and authorized media uploads work with Firebase.
