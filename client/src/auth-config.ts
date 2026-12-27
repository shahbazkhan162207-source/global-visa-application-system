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
