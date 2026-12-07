# Firebase setup and migration guide

The running application uses PostgreSQL because the preview environment provides PostgreSQL, not Firebase credentials. The public/admin data model maps directly to the collections below.

## Collections used by the Firebase variant

`apps`, `games`, `categories`, `appVersions`, `gameVersions`, `banners`, `homepageSettings`, `themeSettings`, `designSettings`, `animationSettings`, `navigationSettings`, `websiteSettings`, `downloadEvents`, `reviews`, `requests`, `notifications`, `adminLogs`, `deletionJobs`, `uploadJobs`.

Do not create public user-account collections; the store is guest-only.

## Exact setup steps

1. Create a Firebase project and a Cloud Storage bucket.
2. Enable Authentication → Sign-in method → Email/Password.
3. Create the owner account with the authorized email.
4. Grant the owner custom claim `{ admin: true }` from a trusted environment:
   ```js
   await admin.auth().setCustomUserClaims(uid, { admin: true });
   ```
5. Create a service account with Firebase Admin SDK and Cloud Storage permissions.
6. Add `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY` and `FIREBASE_STORAGE_BUCKET` as Vercel server-side environment variables. Never prefix these with `NEXT_PUBLIC_`.
7. Deploy `firestore.rules`, `storage.rules` and `firestore.indexes.json` from this repository:
   ```bash
   firebase deploy --only firestore:rules,firestore:indexes,storage
   ```
8. Replace the Drizzle calls in `src/lib/data.ts`, `src/lib/settings.ts` and admin API routes with Firebase Admin SDK calls. Keep the same server-side authorization checks.
9. Replace `src/lib/storage.ts` with resumable Cloud Storage uploads and signed download URLs. Store object paths, not permanent public URLs.
10. Move deletion and version replacement into a Cloud Function/Cloud Run worker with pagination and retry, preserving the order used by `src/lib/delete-item.ts`.

## Security rules in this repository

`firestore.rules` allows public reads only for published catalog records and active settings. All writes are denied to clients; only the Admin SDK may write. `storage.rules` denies all client writes and limits reads to public assets or authorized signed access.

## What is deliberately absent

No service-account key, private token or admin credential is included in this repository. No client code can claim admin rights from a browser boolean.
