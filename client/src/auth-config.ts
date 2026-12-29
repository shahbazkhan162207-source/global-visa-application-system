// Google login configuration (public launch).
//
// GOOGLE_CLIENT_ID is a public identifier, not a secret. It stays
// empty until the owner creates his Google developer (OAuth) app on
// the site's own domain at public launch; then the SAME value is set
// here and in server/src/auth.ts (GOOGLE_CLIENT_ID), and the
// "Continue with Google" button starts the real Google sign-in flow
// (Google Identity Services ID token, verified on the server against
// Google's published keys). No client secret is needed for this flow
// and none must ever be put in client code. Exact owner steps:
// LAUNCH-CHECKLIST.md §2.
export const GOOGLE_CLIENT_ID = "";

export const googleLoginConfigured = (): boolean => GOOGLE_CLIENT_ID.trim().length > 0;


// Sign in with Apple configuration (public launch).
// APPLE_CLIENT_ID is the owner's Apple Services ID (a public
// identifier, not a secret) and APPLE_REDIRECT_URI is the exact
// return URL registered for that Services ID on this website's own
// verified domain. Both stay empty until the owner enrols in the
// Apple Developer Program, creates the Services ID, verifies the
// domain with Apple and sets the same Services ID in
// server/src/auth.ts (APPLE_CLIENT_ID). Until then no Apple button is
// shown as working — the UI says plainly that Apple login starts at
// public launch and email login is the real sign-in. No Apple private
// key (.p8), Team ID secret or client secret must ever be put here.
export const APPLE_CLIENT_ID = "";
export const APPLE_REDIRECT_URI = "";

export const appleLoginConfigured = (): boolean =>
  APPLE_CLIENT_ID.trim().length > 0 && APPLE_REDIRECT_URI.trim().length > 0;
