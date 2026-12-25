# Firebase Setup — `fir-testing-1abed` (Mason & Helper)

The modular Firebase Web SDK (`firebase`) is now installed and wired into this project:

- `src/lib/firebase.ts` — initializes **App**, **Auth**, and **Firestore** (only the modular products this site uses) with duplicate-init protection and optional `VITE_FIREBASE_*` overrides.
- `src/lib/workers.ts` — shared types, trade options, and location normalization helpers.
- `src/pages/SignIn.tsx` — Email/Password registration, sign-in, password reset, and sign-out. Saves private contact info to `users/{uid}` and public directory listing to `workers/{uid}`.
- `src/pages/Home.tsx` — searches registered workers in `workers` by trade/location or name (with the `Ravi Kumar` demo profile preserved).
- `src/pages/Profile.tsx` — loads live profiles from `workers/{uid}` while keeping private phone/email protected.
- `firebase.json`, `.firebaserc`, `firestore.rules`, `firestore.indexes.json` — ready for local emulators and deployment.

## Required Steps in Firebase Console (`fir-testing-1abed`)

1. **Enable Authentication:**
   - Open Firebase Console → **Authentication → Sign-in method** → enable **Email/Password** and click Save.
2. **Add Authorized Domains:**
   - **Authentication → Settings → Authorized domains** → add your live website domain (and `localhost` if missing).
3. **Create Firestore Database:**
   - Open **Firestore Database → Create database** → select a region (e.g. `asia-south1` for India).
4. **Rotate any previously exposed Database Secret:**
   - Check Firebase Console → **Project settings → Service accounts → Database secrets** and revoke/rotate any old secret that was ever shared.
5. **Deploy Security Rules & Indexes:**
   ```bash
   npx -y firebase-tools@latest login
   npx -y firebase-tools@latest deploy --only firestore:rules,firestore:indexes --project fir-testing-1abed
   ```
6. **Build & Deploy Website to Firebase Hosting (optional):**
   ```bash
   pnpm build
   npx -y firebase-tools@latest deploy --only hosting --project fir-testing-1abed
   ```
7. **Check Web App Config (`appId` / `measurementId`):**
   - Compare `src/lib/firebase.ts` (or copy `.env.example` to `.env`) with your active web app under **Firebase Console → Project settings → General → Your apps**. Never put service-account keys or private secrets in `.env` or frontend code.
