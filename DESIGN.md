# Mason & Helper — design brief

## Purpose and routes
A responsive India-focused directory connecting homeowners and contractors with masons, helpers and contractors. Routes in this build: `/` discovery and the not-found route. `/mason`, `/helper`, `/contractor`, `/profile/:username`, `/register`, `/settings`, `/verify` and `/sign-in` (also Login) are planned product routes, not implemented pages. Backend integration cannot be completed in this frontend-only project yet. The fixed dependency set excludes Firebase; the dependency tool refused the `firebase` package. The supplied Firebase web configuration is recorded locally, but no Firebase app or Analytics connection is initialized. The desired no-server path is Firebase AI Logic with Gemini Developer API, Firebase Auth, Firestore and App Check; these remain setup specifications only until the SDK dependency can be enabled in an authorized checkout. The provided config values now match the supplied app; the web API key is a public client identifier, not an Admin credential. Do not call guessed endpoints, submit passwords to an unknown service, or imply live results/accounts; existing sample-only flows remain clearly marked. Sign-in/register forms validate and show local preview only. The database secret was removed from the project and must be rotated/revoked in Firebase Console because it was exposed. To activate Firebase AI Logic, the owner must enable the Firebase SDK dependency, confirm project ownership, enabled products and security rules, configure Auth providers and App Check, and verify a supported model in current official Firebase AI Logic documentation. Browser-only AI Logic cannot provide trusted server-side rate limits or authoritative usage tracking. Never put service-account credentials or database secrets in the frontend; use Firebase Admin SDK only in a trusted server environment.

## Palette and type
Warm paper, charcoal ink and brick red as the primary action and full-section ground. Blue is reserved for a genuine verification indicator; the current site explains the future blue tick without falsely assigning one. Values live in `src/theme.css`; components use tokens. Barlow Condensed is the heading/label face, with Noto Sans for body copy including Hindi. Both load in `src/fonts.css` with display=swap.

## Shell
A compact header places the brick mark and wordmark left, trade discovery and sign-in on the right; mobile collapses to a keyboard-operable menu with a visible close control. Footer links to the actual directory and registration routes. Developer social links were not supplied; no social links are displayed.

## Brand mark
`src/components/Brand.tsx`: BrickWall icon in a simple outlined square beside Mason & Helper. Lucide outline icons use stroke width 2 throughout. Favicon is a minimal brick-grid mark in brick red and warm paper.

## Imagery
Real construction photographs: bricklaying as the home hero, and subject-specific photographs for the Mason, Helper and Contractor trade links. Images use explicit dimensions and lazy loading below the hero; photographer credits appear in the footer.

## Voice
Direct, practical English with short Hindi phrases where useful. No invented user profiles, worker counts or social accounts. The ₹399 blue tick is an intended feature, but verification and payment are not live; the site clearly says so. State and city filters are a limited sample, not a complete India gazetteer, and are labelled as choices available in this prototype.

## Profile visual treatment
Ravi Kumar's sample profile gets a restrained premium gold treatment: deep antique-gold image ground, warm pale-gold information panel and dark ink for legibility. Profile display uses the existing Barlow Condensed heading face, with Noto Sans for readable Hindi and body copy; gold roles are tokens in `src/theme.css`, not page-specific literals. This styling signals a visual tier only, not paid verification or an active account feature.

## Shell and interaction notes
The top search lets visitors select a trade, state and city from dropdowns; because no real listings or backend exist, it returns a transparent empty-state notice. A separate location explorer cascades from state to district, panchayat samiti and gram panchayat. Its hierarchy is a small Rajasthan sample, not a complete administrative directory; unavailable states and districts are disabled rather than implied to be complete. Registration, settings and profile routes remain planned, not implemented. Keep touch targets at least 44px and preserve a single-column flow on narrow screens.
