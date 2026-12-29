import { defineAction, z, type Ctx } from "@hatch/space-sdk";
import { and, asc, desc, eq, lt, ne, sql } from "drizzle-orm";
import * as schema from "./schema";
import { ACCOUNT_LIMITS, assertBurst, maskEmail, timingSafeEqual } from "./guards";

// Login (owner rule 29 Dec 2026: login is optional — everything
// works as a guest; login only adds updates, account-saved data and
// signed-in tools. Never a login wall anywhere).
// Four identity providers share one users table and one session type:
// - Email + password: the working sign-in TODAY, in every
//   environment (no viewer identity and no Google app needed).
//   Email stored hashed + masked only; password PBKDF2-hashed;
//   one-time recovery key shown at signup; lockout after failures.
//   This is what the optional login offers first until Google is live.
// - Google (public launch): the browser gets an ID token from
//   Google's own sign-in; this server verifies its signature against
//   Google's published keys and checks issuer/audience/expiry before
//   creating a session. Live only when the owner sets GOOGLE_CLIENT_ID
//   (his Google developer app on his domain) — until then the action
//   honestly refuses and no fake signed-in user is ever created.
// - Platform: the hosting environment's already-signed-in account
//   (Muse viewer identity, verified by the runtime), so login works
//   end-to-end and is testable now. Subject id stored hashed only.
// - Legacy CNIC + password accounts keep working (CNIC is a username
//   only, format-checked, never NADRA-verified, hash + masked only).
// Every session belongs to exactly one account; personal data is only
// ever read/written for the session's own account. Passwords are
// PBKDF2-hashed; session tokens and subject ids are stored hashed.
// SMS/email recovery codes stay disabled until real delivery exists:
// an undelivered code is only a guessable reset secret.

const enc = new TextEncoder();
const SESSION_MS = 12 * 60 * 60 * 1000; // 12 hours
const LOCK_MS = 15 * 60 * 1000;
const MAX_FAILS = 5;
/* Delivery channels are NOT connected. Until a real SMS/email provider
   is wired AND sending is verified, recovery codes must never be
   generated or accepted: an undelivered 6-digit code is only a
   guessable password-reset secret (collaborator security review,
   24 Dec 2026). Recovery-key reset remains the working path. Flip
   these only together with real delivery + cumulative attempt budget. */
const SMS_CONFIGURED = false;
const EMAIL_CONFIGURED = false;

function b64(bytes: Uint8Array): string {
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s);
}
function unb64(s: string): Uint8Array {
  const bin = atob(s);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
async function sha256Hex(text: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", enc.encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
async function pbkdf2(password: string, saltB64: string): Promise<string> {
  const key = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", salt: unb64(saltB64), iterations: 120_000 },
    key, 256,
  );
  return b64(new Uint8Array(bits));
}
function randomB64(n: number): string {
  return b64(crypto.getRandomValues(new Uint8Array(n)));
}
function makeRecoveryKey(): string {
  const alphabet = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  const chars = [...bytes].map((b) => alphabet[b % alphabet.length] ?? "A");
  return [0, 4, 8, 12].map((i) => chars.slice(i, i + 4).join("")).join("-");
}
export const digitsOnly = (s: string) => s.replace(/\D/g, "");
export function normalizeMobile(s: string): string {
  let d = digitsOnly(s);
  if (d.startsWith("92") && d.length === 12) d = `0${d.slice(2)}`;
  return d;
}
const maskCnic = (d: string) => `*****-*******-${d.slice(-1)}`;
const maskMobile = (d: string) => `${d.slice(0, 4)}-***-**${d.slice(-2)}`;
function checkPassword(pw: string) {
  if (pw.length < 8 || !/[A-Za-z]/.test(pw) || !/\d/.test(pw)) {
    throw new Error("Password kam az kam 8 characters ka ho, us mein harf (letter) aur number dono hon. / Password must be at least 8 characters with a letter and a number.");
  }
}
type Account = typeof schema.userAccount.$inferSelect;
async function getAccountById(ctx: Ctx, id: number): Promise<Account | undefined> {
  const db = ctx.db<typeof schema>();
  return (await db.select().from(schema.userAccount).where(eq(schema.userAccount.id, id)))[0];
}
async function getAccountByCnic(ctx: Ctx, cnicDigits: string): Promise<Account | undefined> {
  const db = ctx.db<typeof schema>();
  const hash = await sha256Hex(`cnic:${cnicDigits}`);
  return (await db.select().from(schema.userAccount).where(eq(schema.userAccount.cnicHash, hash)))[0];
}
async function getAccountByEmail(ctx: Ctx, email: string): Promise<Account | undefined> {
  const db = ctx.db<typeof schema>();
  const hash = await sha256Hex(`email:${email.trim().toLowerCase()}`);
  return (await db.select().from(schema.userAccount)
    .where(and(eq(schema.userAccount.emailHash, hash), eq(schema.userAccount.authProvider, "email"))))[0];
}
async function startSession(ctx: Ctx, accountId: number): Promise<string> {
  const db = ctx.db<typeof schema>();
  // Housekeeping on every login: expired sessions are removed and the
  // account keeps at most ACCOUNT_LIMITS.sessions live sessions
  // (oldest signed out first), so sessions cannot pile up forever.
  await db.delete(schema.userSessions)
    .where(and(eq(schema.userSessions.accountId, accountId), lt(schema.userSessions.expiresAt, new Date())));
  const live = await db.select({ id: schema.userSessions.id }).from(schema.userSessions)
    .where(eq(schema.userSessions.accountId, accountId))
    .orderBy(asc(schema.userSessions.id));
  const excess = live.length - (ACCOUNT_LIMITS.sessions - 1);
  for (const row of excess > 0 ? live.slice(0, excess) : []) {
    await db.delete(schema.userSessions).where(eq(schema.userSessions.id, row.id));
  }
  const token = randomB64(32).replace(/[+/=]/g, "");
  await db.insert(schema.userSessions).values({
    accountId,
    tokenHash: await sha256Hex(`session:${token}`),
    expiresAt: new Date(Date.now() + SESSION_MS),
  });
  await db.update(schema.userAccount).set({ lastLoginAt: new Date(), updatedAt: new Date() })
    .where(eq(schema.userAccount.id, accountId));
  return token;
}
/** The account this session belongs to, or null for guest/expired/
 *  legacy (pre-partitioning) sessions. Legacy sessions unlock nothing. */
export async function resolveAccountId(ctx: Ctx, token: string | undefined): Promise<number | null> {
  if (!token) return null;
  const db = ctx.db<typeof schema>();
  const hash = await sha256Hex(`session:${token}`);
  const row = (await db.select().from(schema.userSessions).where(eq(schema.userSessions.tokenHash, hash)))[0];
  if (!row || row.accountId === null || row.expiresAt.getTime() <= Date.now()) return null;
  return row.accountId;
}
export async function requireAccountId(ctx: Ctx, token: string | undefined): Promise<number> {
  const accountId = await resolveAccountId(ctx, token);
  if (accountId === null) {
    throw new Error("Saved data ke liye pehle login karein — guest ka data server par save nahi hota. / Please log in first to save or see your saved data — guest data is never stored on the server.");
  }
  return accountId;
}
async function requireSessionAccount(ctx: Ctx, token: string): Promise<Account> {
  const accountId = await resolveAccountId(ctx, token);
  const account = accountId === null ? undefined : await getAccountById(ctx, accountId);
  if (!account) {
    throw new Error("Session khatam ho gaya hai — dobara login karein. / Session expired — please log in again.");
  }
  return account;
}
async function registerFailure(ctx: Ctx, account: Account) {
  const db = ctx.db<typeof schema>();
  /* One atomic UPDATE: the counter is incremented in the database, not
     from the (possibly stale) snapshot we read, so parallel wrong
     attempts cannot each write the same value and dodge the lockout.
     locked_until is set from the incremented count in the same row. */
  await db.run(sql`UPDATE user_account
    SET failed_attempts = failed_attempts + 1,
        locked_until = CASE WHEN failed_attempts + 1 >= ${MAX_FAILS}
                            THEN ${Date.now() + LOCK_MS} ELSE locked_until END,
        updated_at = ${Date.now()}
    WHERE id = ${account.id}`);
}
async function assertNotLocked(ctx: Ctx, account: Account) {
  if (account.lockedUntil && account.lockedUntil.getTime() > Date.now()) {
    const mins = Math.ceil((account.lockedUntil.getTime() - Date.now()) / 60000);
    throw new Error(`Bohat zyada ghalat koshishain — account ${mins} minute ke liye lock hai. / Too many wrong attempts — locked for ${mins} minutes.`);
  }
  /* Lock window has passed: clear the counter so one later mistake
     does not instantly re-lock, and an attacker cannot keep the owner
     locked out forever with a single attempt every 15 minutes. */
  if (account.lockedUntil && account.failedAttempts >= MAX_FAILS) {
    const db = ctx.db<typeof schema>();
    await db.update(schema.userAccount).set({ failedAttempts: 0, lockedUntil: null, updatedAt: new Date() })
      .where(eq(schema.userAccount.id, account.id));
  }
}
/* Clear any recovery code minted before this fix, so an old undelivered
   code can never be guessed after the path is disabled. */
async function clearRecoveryCode(ctx: Ctx, accountId: number) {
  const db = ctx.db<typeof schema>();
  await db.update(schema.userAccount).set({
    recoveryCodeHash: null, recoveryCodeExpires: null, updatedAt: new Date(),
  }).where(eq(schema.userAccount.id, accountId));
}


/* ---------- Google + platform login (27 Dec 2026) ---------- */

/** Google OAuth client id (public identifier, not a secret — the ID
 *  token flow needs no client secret). Empty until the owner creates
 *  his Google developer app at public launch and sets the same value
 *  here and in client/src/auth-config.ts (see LAUNCH-CHECKLIST.md).
 *  On a self-hosted deployment the developer may instead inject it
 *  from the GOOGLE_CLIENT_ID environment variable in their host
 *  adapter; this runtime intentionally has no env access in actions. */
export const GOOGLE_CLIENT_ID = "";
export function googleClientId(): string {
  return GOOGLE_CLIENT_ID.trim();
}
export const googleConfigured = (): boolean => googleClientId().length > 0;

/** Sign in with Apple Services ID (public identifier, not a secret).
 *  Empty until the owner enrols in the Apple Developer Program,
 *  creates a Services ID for this website's own domain, verifies the
 *  domain with Apple and sets the same value here and in
 *  client/src/auth-config.ts (APPLE_CLIENT_ID / APPLE_REDIRECT_URI).
 *  Until then Apple login honestly stays in launch setup and no fake
 *  Apple button is shown; email login is the working sign-in. */
export const APPLE_CLIENT_ID = "";
export function appleClientId(): string { return APPLE_CLIENT_ID.trim(); }
export const appleConfigured = (): boolean => appleClientId().length > 0;

/** The hosting environment's verified signed-in identity, if any.
 *  Returns a stable subject string (hashed before storage) and
 *  whether this is the Space owner. Group-chat runs with no named
 *  member have no identity and cannot log in as a person. */
export function platformSubject(ctx: Ctx): { subject: string; isOwner: boolean } | null {
  const v = ctx.viewer as {
    museId?: string; isOwner?: boolean; source?: string;
    onBehalfOf?: { museId?: string };
  } | undefined;
  if (!v) return null;
  if (v.onBehalfOf?.museId) return { subject: `muse:${v.onBehalfOf.museId}`, isOwner: false };
  if (v.museId) return { subject: `muse:${v.museId}`, isOwner: v.isOwner === true };
  if (v.isOwner) return { subject: "muse:owner", isOwner: true };
  return null;
}

interface ProviderProfile {
  provider: "google" | "apple" | "platform";
  subjectHash: string;
  email?: string;
  displayName?: string;
}
/** Find-or-create the account for a verified provider identity, then
 *  start a session. Identity matching is by hashed subject id only;
 *  an email alone never links or takes over an existing account. */
async function loginWithProvider(ctx: Ctx, profile: ProviderProfile) {
  const db = ctx.db<typeof schema>();
  const subjectColumn = profile.provider === "google"
    ? schema.userAccount.googleSubjectHash
    : profile.provider === "apple"
      ? schema.userAccount.appleSubjectHash
      : schema.userAccount.platformSubjectHash;
  let account = (await db.select().from(schema.userAccount)
    .where(eq(subjectColumn, profile.subjectHash)))[0];
  const email = profile.email?.trim().toLowerCase() ?? "";
  if (!account) {
    const [created] = await db.insert(schema.userAccount).values({
      authProvider: profile.provider,
      googleSubjectHash: profile.provider === "google" ? profile.subjectHash : null,
      appleSubjectHash: profile.provider === "apple" ? profile.subjectHash : null,
      platformSubjectHash: profile.provider === "platform" ? profile.subjectHash : null,
      emailHash: email ? await sha256Hex(`email:${email}`) : null,
      emailMasked: email ? maskEmail(email) : null,
      displayName: (profile.displayName ?? "").slice(0, 80),
      gmailHash: profile.provider === "google" && email ? await sha256Hex(`gmail:${email}`) : null,
      gmailMasked: profile.provider === "google" && email ? maskEmail(email) : null,
      gmailVerified: profile.provider === "google" && email ? 1 : 0,
    }).returning();
    if (!created) throw new Error("Login nahi ho saka — dobara koshish karein. / Login could not complete — please try again.");
    account = created;
  } else if (email || profile.displayName) {
    await db.update(schema.userAccount).set({
      ...(email ? {
        emailHash: await sha256Hex(`email:${email}`), emailMasked: maskEmail(email),
        ...(profile.provider === "google" ? {
          gmailHash: await sha256Hex(`gmail:${email}`), gmailMasked: maskEmail(email), gmailVerified: 1,
        } : {}),
      } : {}),
      ...(profile.displayName ? { displayName: profile.displayName.slice(0, 80) } : {}),
      updatedAt: new Date(),
    }).where(eq(schema.userAccount.id, account.id));
    account = (await getAccountById(ctx, account.id)) ?? account;
  }
  const token = await startSession(ctx, account.id);
  ctx.invalidateQueries();
  return { account, token };
}

function loginResponse(account: Account, token: string) {
  return {
    token,
    accountId: account.id,
    provider: account.authProvider,
    displayName: account.displayName,
    emailMasked: account.emailMasked ?? account.gmailMasked ?? "",
    cnicMasked: account.cnicMasked,
    mobileMasked: account.mobileMasked,
  };
}
const loginResponseSchema = z.object({
  token: z.string(), accountId: z.number(), provider: z.string(),
  displayName: z.string(), emailMasked: z.string(),
  cnicMasked: z.string(), mobileMasked: z.string(),
});

/* Google ID-token verification: signature checked against Google's
   published JWKS (RS256), then issuer, audience (our client id),
   expiry and verified-email claims. Anything else is refused. */
let googleKeysCache: { keys: Record<string, unknown>[]; fetchedAt: number } | null = null;
async function googleKeys(): Promise<Record<string, unknown>[]> {
  if (googleKeysCache && Date.now() - googleKeysCache.fetchedAt < 3600_000) {
    return googleKeysCache.keys;
  }
  const res = await fetch("https://www.googleapis.com/oauth2/v3/certs", {
    signal: AbortSignal.timeout(15_000),
  });
  if (!res.ok) throw new Error("Google login abhi verify nahi ho saka — kuch dair baad dobara koshish karein. / Google login could not be verified just now — please try again shortly.");
  const body = (await res.json()) as { keys?: Record<string, unknown>[] };
  const keys = Array.isArray(body.keys) ? body.keys : [];
  googleKeysCache = { keys, fetchedAt: Date.now() };
  return keys;
}
function b64UrlToBytes(part: string): Uint8Array {
  const b64 = part.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(part.length / 4) * 4, "=");
  return unb64(b64);
}
async function verifyGoogleIdToken(idToken: string): Promise<{ sub: string; email: string; name: string }> {
  const clientId = googleClientId();
  if (!clientId) {
    throw new Error("Google login public launch par live hoga (owner ki Google setting ke baad). Abhi koi fake login nahi dikhaya jata. / Google login goes live at public launch, after the owner's Google setup. No fake login is ever shown.");
  }
  const fail = () => new Error("Google login verify nahi hua — dobara Google se login karein. / Google login could not be verified — please sign in with Google again.");
  const parts = idToken.split(".");
  if (parts.length !== 3) throw fail();
  const [headPart = "", payloadPart = "", sigPart = ""] = parts;
  let header: { kid?: string; alg?: string };
  let payload: Record<string, unknown>;
  try {
    header = JSON.parse(new TextDecoder().decode(b64UrlToBytes(headPart))) as { kid?: string; alg?: string };
    payload = JSON.parse(new TextDecoder().decode(b64UrlToBytes(payloadPart))) as Record<string, unknown>;
  } catch { throw fail(); }
  if (header.alg !== "RS256" || !header.kid) throw fail();
  const jwk = (await googleKeys()).find((k) => k["kid"] === header.kid);
  if (!jwk) throw fail();
  /* Server lib has no DOM types, so the WebCrypto JWK call is typed
     through this minimal local signature (runtime is standard). */
  const importJwk = crypto.subtle.importKey as unknown as (
    format: "jwk", keyData: Record<string, unknown>,
    algorithm: { name: string; hash: string },
    extractable: boolean, keyUsages: string[],
  ) => Promise<unknown>;
  const key = await importJwk(
    "jwk", jwk, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"],
  );
  const verifySig = crypto.subtle.verify as unknown as (
    algorithm: string, key: unknown, signature: Uint8Array, data: Uint8Array,
  ) => Promise<boolean>;
  const ok = await verifySig(
    "RSASSA-PKCS1-v1_5", key,
    b64UrlToBytes(sigPart),
    enc.encode(`${headPart}.${payloadPart}`),
  );
  if (!ok) throw fail();
  const iss = payload["iss"];
  if (iss !== "https://accounts.google.com" && iss !== "accounts.google.com") throw fail();
  if (payload["aud"] !== clientId) throw fail();
  if (typeof payload["exp"] !== "number" || payload["exp"] * 1000 <= Date.now()) throw fail();
  const sub = typeof payload["sub"] === "string" ? payload["sub"] : "";
  const email = typeof payload["email"] === "string" ? payload["email"] : "";
  if (!sub || !email || payload["email_verified"] !== true) throw fail();
  return { sub, email, name: typeof payload["name"] === "string" ? payload["name"] : "" };
}


/* Sign in with Apple ID-token verification: signature checked against
   Apple's published JWKS (RS256), then issuer, audience (our Services
   ID), expiry and subject. Email may be an Apple private-relay address
   and may be absent on later sign-ins; identity is the subject only. */
let appleKeysCache: { keys: Record<string, unknown>[]; fetchedAt: number } | null = null;
async function appleKeys(): Promise<Record<string, unknown>[]> {
  if (appleKeysCache && Date.now() - appleKeysCache.fetchedAt < 3600_000) return appleKeysCache.keys;
  const res = await fetch("https://appleid.apple.com/auth/keys", { signal: AbortSignal.timeout(15_000) });
  if (!res.ok) throw new Error("Apple login abhi verify nahi ho saka — kuch dair baad dobara koshish karein. / Apple login could not be verified just now — please try again shortly.");
  const body = (await res.json()) as { keys?: Record<string, unknown>[] };
  const keys = Array.isArray(body.keys) ? body.keys : [];
  appleKeysCache = { keys, fetchedAt: Date.now() };
  return keys;
}
async function verifyAppleIdToken(idToken: string): Promise<{ sub: string; email: string }> {
  const clientId = appleClientId();
  if (!clientId) {
    throw new Error("Sign in with Apple public launch par live hoga (owner ke Apple Developer account aur domain setup ke baad). Abhi koi fake Apple login nahi dikhaya jata — email login asal chalta hai. / Sign in with Apple goes live at public launch, after the owner's Apple Developer account and domain setup. No fake Apple login is ever shown — email login works now.");
  }
  const fail = () => new Error("Apple login verify nahi hua — dobara Apple se login karein. / Apple login could not be verified — please sign in with Apple again.");
  const parts = idToken.split(".");
  if (parts.length !== 3) throw fail();
  const [headPart = "", payloadPart = "", sigPart = ""] = parts;
  let header: { kid?: string; alg?: string };
  let payload: Record<string, unknown>;
  try {
    header = JSON.parse(new TextDecoder().decode(b64UrlToBytes(headPart))) as { kid?: string; alg?: string };
    payload = JSON.parse(new TextDecoder().decode(b64UrlToBytes(payloadPart))) as Record<string, unknown>;
  } catch { throw fail(); }
  if (header.alg !== "RS256" || !header.kid) throw fail();
  const jwk = (await appleKeys()).find((k) => k["kid"] === header.kid);
  if (!jwk) throw fail();
  const importJwk = crypto.subtle.importKey as unknown as (
    format: "jwk", keyData: Record<string, unknown>,
    algorithm: { name: string; hash: string },
    extractable: boolean, keyUsages: string[],
  ) => Promise<unknown>;
  const key = await importJwk("jwk", jwk, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
  const verifySig = crypto.subtle.verify as unknown as (
    algorithm: string, key: unknown, signature: Uint8Array, data: Uint8Array,
  ) => Promise<boolean>;
  const ok = await verifySig("RSASSA-PKCS1-v1_5", key, b64UrlToBytes(sigPart), enc.encode(`${headPart}.${payloadPart}`));
  if (!ok) throw fail();
  if (payload["iss"] !== "https://appleid.apple.com") throw fail();
  if (payload["aud"] !== clientId) throw fail();
  if (typeof payload["exp"] !== "number" || payload["exp"] * 1000 <= Date.now()) throw fail();
  const sub = typeof payload["sub"] === "string" ? payload["sub"] : "";
  if (!sub) throw fail();
  const email = typeof payload["email"] === "string" ? payload["email"] : "";
  const verified = payload["email_verified"] === true || payload["email_verified"] === "true";
  return { sub, email: verified ? email : "" };
}

const statusResponse = z.object({
  hasAccount: z.boolean(), authenticated: z.boolean(),
  accountId: z.number().nullable(), provider: z.string(),
  displayName: z.string(), emailMasked: z.string(),
  cnicMasked: z.string(), mobileMasked: z.string(),
  gmailMasked: z.string(), gmailVerified: z.boolean(),
  smsConfigured: z.boolean(), googleConfigured: z.boolean(), appleConfigured: z.boolean(),
  platformAvailable: z.boolean(), isOwner: z.boolean(),
});

export const AuthActions = {
  getAccountStatus: defineAction({
    description: "Reports whether the given session token is logged in, and that account's masked identifiers. Guests (no valid session) get no identifiers at all — not even masked ones from someone else's account.",
    request: z.object({ token: z.string().max(200).optional() }),
    response: statusResponse,
    async handler(ctx, args): Promise<z.infer<typeof statusResponse>> {
      const accountId = await resolveAccountId(ctx, args.token);
      const account = accountId === null ? undefined : await getAccountById(ctx, accountId);
      const platform = platformSubject(ctx);
      return {
        hasAccount: !!account,
        authenticated: !!account,
        accountId: account?.id ?? null,
        provider: account?.authProvider ?? "",
        displayName: account?.displayName ?? "",
        emailMasked: account?.emailMasked ?? account?.gmailMasked ?? "",
        cnicMasked: account?.cnicMasked ?? "",
        mobileMasked: account?.mobileMasked ?? "",
        gmailMasked: account?.gmailMasked ?? "",
        gmailVerified: account?.gmailVerified === 1,
        smsConfigured: SMS_CONFIGURED,
        googleConfigured: googleConfigured(),
        appleConfigured: appleConfigured(),
        platformAvailable: platform !== null,
        isOwner: platform?.isOwner === true,
      };
    },
  }),

  loginWithPlatformAccount: defineAction({
    description: "Logs in with the hosting environment's already-signed-in account (verified viewer identity), creating the user's account row on first login and returning a session token that persists across reloads until sign-out or expiry. Used so login works end-to-end now; public launch login is Google.",
    request: z.object({}),
    response: loginResponseSchema,
    async handler(ctx) {
      assertBurst(ctx, "login", 20, 10 * 60 * 1000,
        "Bohat zyada login koshishain — kuch minute ruk kar dobara koshish karein. / Too many login attempts — please wait a few minutes and try again.");
      const platform = platformSubject(ctx);
      if (!platform) {
        throw new Error("Is jagah signed-in account nahi mila — Google login public launch par live hoga. / No signed-in account was found here — Google login goes live at public launch.");
      }
      const { account, token } = await loginWithProvider(ctx, {
        provider: "platform",
        subjectHash: await sha256Hex(`platform:${platform.subject}`),
        displayName: platform.isOwner ? "Owner" : "",
      });
      return loginResponse(account, token);
    },
  }),

  completeGoogleLogin: defineAction({
    description: "Completes Google login: verifies the Google ID token's signature against Google's published keys and checks issuer, audience, expiry and verified email, then creates/finds the user's account and returns a session token. Refuses honestly until the owner configures GOOGLE_CLIENT_ID at public launch — never creates a fake signed-in user.",
    request: z.object({ idToken: z.string().min(50).max(4096) }),
    response: loginResponseSchema,
    async handler(ctx, args) {
      assertBurst(ctx, "login", 20, 10 * 60 * 1000,
        "Bohat zyada login koshishain — kuch minute ruk kar dobara koshish karein. / Too many login attempts — please wait a few minutes and try again.");
      const verified = await verifyGoogleIdToken(args.idToken);
      const { account, token } = await loginWithProvider(ctx, {
        provider: "google",
        subjectHash: await sha256Hex(`google:${verified.sub}`),
        email: verified.email,
        displayName: verified.name,
      });
      return loginResponse(account, token);
    },
  }),


  completeAppleLogin: defineAction({
    description: "Completes Sign in with Apple: verifies the Apple ID token's signature against Apple's published keys and checks issuer, audience (the owner's Services ID), expiry and subject, then creates/finds the user's account and returns a session token. Refuses honestly until the owner configures APPLE_CLIENT_ID with an Apple Developer account and verified domain at public launch — never creates a fake signed-in user.",
    request: z.object({ idToken: z.string().min(50).max(8192), displayName: z.string().trim().max(80).default("") }),
    response: loginResponseSchema,
    async handler(ctx, args) {
      assertBurst(ctx, "login", 20, 10 * 60 * 1000,
        "Bohat zyada login koshishain — kuch minute ruk kar dobara koshish karein. / Too many login attempts — please wait a few minutes and try again.");
      const verified = await verifyAppleIdToken(args.idToken);
      const { account, token } = await loginWithProvider(ctx, {
        provider: "apple",
        subjectHash: await sha256Hex(`apple:${verified.sub}`),
        email: verified.email,
        displayName: args.displayName,
      });
      return loginResponse(account, token);
    },
  }),

  createEmailAccount: defineAction({
    description: "Creates an email + password account (the working sign-in today, before Google login goes live at public launch): email stored hashed + masked only, password PBKDF2-hashed, returns a session token plus a one-time recovery key to save. Details and interest are then saved to this account by saveInterest.",
    request: z.object({
      email: z.string().trim().email().max(254),
      password: z.string().min(8).max(128),
      displayName: z.string().trim().max(80).default(""),
    }),
    response: loginResponseSchema.extend({ recoveryKey: z.string() }),
    async handler(ctx, args) {
      assertBurst(ctx, "create-account", 10, 10 * 60 * 1000,
        "Bohat zyada koshishain — kuch minute ruk kar dobara koshish karein. / Too many attempts — please wait a few minutes and try again.");
      const email = args.email.trim().toLowerCase();
      checkPassword(args.password);
      const existing = await getAccountByEmail(ctx, email);
      if (existing) {
        await pbkdf2(args.password, randomB64(16)); // same work as creating: no timing tell
        throw new Error("Account nahi ban saka. Agar aap ka account pehle se hai to Sign in karein, warna email check karke dobara koshish karein. / Could not create the account. If you already have an account, please sign in; otherwise check your email and try again.");
      }
      const salt = randomB64(16);
      const recoveryKey = makeRecoveryKey();
      const db = ctx.db<typeof schema>();
      const [created] = await db.insert(schema.userAccount).values({
        authProvider: "email",
        emailHash: await sha256Hex(`email:${email}`),
        emailMasked: maskEmail(email),
        displayName: args.displayName.slice(0, 80),
        passwordSalt: salt,
        passwordHash: await pbkdf2(args.password, salt),
        recoveryKeyHash: await sha256Hex(`recovery:${recoveryKey.replace(/-/g, "")}`),
      }).returning();
      if (!created) throw new Error("Account nahi ban saka — dobara koshish karein. / Could not create the account — please try again.");
      const token = await startSession(ctx, created.id);
      ctx.invalidateQueries();
      return { ...loginResponse(created, token), recoveryKey };
    },
  }),

  loginWithEmail: defineAction({
    description: "Signs in with email + password, with lockout after repeated failures. Returns a session token that persists across reloads until sign-out or expiry, plus masked identifiers only.",
    request: z.object({
      email: z.string().trim().email().max(254),
      password: z.string().min(1).max(128),
    }),
    response: loginResponseSchema,
    async handler(ctx, args) {
      assertBurst(ctx, "login", 20, 10 * 60 * 1000,
        "Bohat zyada login koshishain — kuch minute ruk kar dobara koshish karein. / Too many login attempts — please wait a few minutes and try again.");
      const account = await getAccountByEmail(ctx, args.email);
      if (!account || !account.passwordSalt || !account.passwordHash) {
        await pbkdf2(args.password, randomB64(16)); // same work as a real check: no timing tell
        throw new Error("Email ya password ghalat hai. / Email or password is incorrect.");
      }
      await assertNotLocked(ctx, account);
      const pwOk = timingSafeEqual(await pbkdf2(args.password, account.passwordSalt), account.passwordHash);
      if (!pwOk) {
        await registerFailure(ctx, account);
        throw new Error("Email ya password ghalat hai. / Email or password is incorrect.");
      }
      const db = ctx.db<typeof schema>();
      await db.update(schema.userAccount).set({ failedAttempts: 0, lockedUntil: null, updatedAt: new Date() })
        .where(eq(schema.userAccount.id, account.id));
      const token = await startSession(ctx, account.id);
      ctx.invalidateQueries();
      return loginResponse(account, token);
    },
  }),

  resetEmailPasswordWithRecoveryKey: defineAction({
    description: "Resets an email account's password using the recovery key given at signup, issues a fresh recovery key, and signs out all sessions. No email code is used until a real email provider is connected at launch.",
    request: z.object({
      email: z.string().trim().email().max(254),
      recoveryKey: z.string().trim().min(16).max(40),
      newPassword: z.string().min(8).max(128),
    }),
    response: z.object({ recoveryKey: z.string() }),
    async handler(ctx, args) {
      assertBurst(ctx, "recovery", 10, 10 * 60 * 1000,
        "Bohat zyada koshishain — kuch minute ruk kar dobara koshish karein. / Too many attempts — please wait a few minutes and try again.");
      const account = await getAccountByEmail(ctx, args.email);
      if (!account || !account.recoveryKeyHash) {
        await sha256Hex(`recovery:${args.recoveryKey}`);
        throw new Error("Email ya recovery key ghalat hai. / Email or recovery key is incorrect.");
      }
      checkPassword(args.newPassword);
      const keyOk = timingSafeEqual(
        await sha256Hex(`recovery:${args.recoveryKey.replace(/[^A-Za-z0-9]/g, "").toUpperCase()}`),
        account.recoveryKeyHash,
      );
      if (!keyOk) {
        await registerFailure(ctx, account);
        throw new Error("Email ya recovery key ghalat hai. / Email or recovery key is incorrect.");
      }
      const salt = randomB64(16);
      const recoveryKey = makeRecoveryKey();
      const db = ctx.db<typeof schema>();
      await db.update(schema.userAccount).set({
        passwordSalt: salt, passwordHash: await pbkdf2(args.newPassword, salt),
        recoveryKeyHash: await sha256Hex(`recovery:${recoveryKey.replace(/-/g, "")}`),
        failedAttempts: 0, lockedUntil: null, updatedAt: new Date(),
      }).where(eq(schema.userAccount.id, account.id));
      await db.delete(schema.userSessions).where(eq(schema.userSessions.accountId, account.id));
      ctx.invalidateQueries();
      return { recoveryKey };
    },
  }),

  createAccount: defineAction({
    description: "Creates a CNIC + password account (CNIC is a username only, format-checked, never NADRA-verified, stored hashed + masked) with a mobile number for recovery, and returns a one-time recovery key to save plus a session token. Each person has their own account and only ever sees their own saved data.",
    request: z.object({
      cnic: z.string().trim().min(13).max(20),
      password: z.string().min(8).max(128),
      mobile: z.string().trim().min(10).max(20),
    }),
    response: z.object({ token: z.string(), recoveryKey: z.string(), cnicMasked: z.string(), mobileMasked: z.string() }),
    async handler(ctx, args) {
      assertBurst(ctx, "create-account", 10, 10 * 60 * 1000,
        "Bohat zyada koshishain — kuch minute ruk kar dobara koshish karein. / Too many attempts — please wait a few minutes and try again.");
      const cnic = digitsOnly(args.cnic);
      if (cnic.length !== 13) throw new Error("CNIC 13 digits ka hona chahiye (masalan 35202-1234567-1). / CNIC must be 13 digits.");
      const mobile = normalizeMobile(args.mobile);
      if (!/^03\d{9}$/.test(mobile)) throw new Error("Mobile number sahi likhein (masalan 0300-1234567). / Enter a valid Pakistani mobile number.");
      checkPassword(args.password);
      const existing = await getAccountByCnic(ctx, cnic);
      /* Generic on purpose: do not confirm to an unauthenticated caller
         whether this CNIC is registered (enumeration). */
      if (existing) {
        await pbkdf2(args.password, randomB64(16)); // same work as creating: no timing tell
        throw new Error("Account nahi ban saka. Agar aap ka account pehle se hai to login karein, warna details check karke dobara koshish karein. / Could not create the account. If you already have an account, please log in; otherwise check your details and try again.");
      }
      const salt = randomB64(16);
      const recoveryKey = makeRecoveryKey();
      const db = ctx.db<typeof schema>();
      const [created] = await db.insert(schema.userAccount).values({
        authProvider: "password",
        cnicHash: await sha256Hex(`cnic:${cnic}`),
        cnicMasked: maskCnic(cnic),
        mobileHash: await sha256Hex(`mobile:${mobile}`),
        mobileMasked: maskMobile(mobile),
        passwordSalt: salt,
        passwordHash: await pbkdf2(args.password, salt),
        recoveryKeyHash: await sha256Hex(`recovery:${recoveryKey.replace(/-/g, "")}`),
      }).returning();
      if (!created) throw new Error("Account nahi ban saka — dobara koshish karein. / Could not create the account — please try again.");
      const token = await startSession(ctx, created.id);
      ctx.invalidateQueries();
      return { token, recoveryKey, cnicMasked: maskCnic(cnic), mobileMasked: maskMobile(mobile) };
    },
  }),

  login: defineAction({
    description: "Logs in with CNIC (username) + password, with lockout after repeated failures. Returns a 12-hour session token and masked identifiers only.",
    request: z.object({ cnic: z.string().trim().min(13).max(20), password: z.string().min(1).max(128) }),
    response: z.object({ token: z.string(), cnicMasked: z.string(), mobileMasked: z.string(), gmailMasked: z.string() }),
    async handler(ctx, args) {
      assertBurst(ctx, "login", 20, 10 * 60 * 1000,
        "Bohat zyada login koshishain — kuch minute ruk kar dobara koshish karein. / Too many login attempts — please wait a few minutes and try again.");
      const account = await getAccountByCnic(ctx, digitsOnly(args.cnic));
      if (!account || !account.passwordSalt || !account.passwordHash) {
        await pbkdf2(args.password, randomB64(16)); // same work as a real check: no timing tell
        throw new Error("CNIC ya password ghalat hai. / CNIC or password is incorrect.");
      }
      await assertNotLocked(ctx, account);
      const pwOk = timingSafeEqual(await pbkdf2(args.password, account.passwordSalt), account.passwordHash);
      if (!pwOk) {
        await registerFailure(ctx, account);
        throw new Error("CNIC ya password ghalat hai. / CNIC or password is incorrect.");
      }
      const db = ctx.db<typeof schema>();
      await db.update(schema.userAccount).set({ failedAttempts: 0, lockedUntil: null, updatedAt: new Date() })
        .where(eq(schema.userAccount.id, account.id));
      const token = await startSession(ctx, account.id);
      ctx.invalidateQueries();
      return { token, cnicMasked: account.cnicMasked, mobileMasked: account.mobileMasked, gmailMasked: account.gmailMasked ?? "" };
    },
  }),

  logout: defineAction({
    description: "Signs out the current session.",
    request: z.object({ token: z.string().max(200) }),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      await db.delete(schema.userSessions).where(eq(schema.userSessions.tokenHash, await sha256Hex(`session:${args.token}`)));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  listSessions: defineAction({
    description: "Lists active signed-in sessions (created and expiry times) for the account, marking the current one.",
    request: z.object({ token: z.string().max(200) }),
    response: z.object({ sessions: z.array(z.object({ id: z.number(), createdAt: z.string(), expiresAt: z.string(), current: z.boolean() })) }),
    async handler(ctx, args) {
      const account = await requireSessionAccount(ctx, args.token);
      const db = ctx.db<typeof schema>();
      await db.delete(schema.userSessions).where(and(eq(schema.userSessions.accountId, account.id), lt(schema.userSessions.expiresAt, new Date())));
      const currentHash = await sha256Hex(`session:${args.token}`);
      const rows = await db.select().from(schema.userSessions).where(eq(schema.userSessions.accountId, account.id)).orderBy(desc(schema.userSessions.id));
      return { sessions: rows.map((r) => ({ id: r.id, createdAt: r.createdAt.toISOString(), expiresAt: r.expiresAt.toISOString(), current: r.tokenHash === currentHash })) };
    },
  }),

  signOutEverywhere: defineAction({
    description: "Signs out every session on all devices.",
    request: z.object({ token: z.string().max(200) }),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx, args) {
      const account = await requireSessionAccount(ctx, args.token);
      const db = ctx.db<typeof schema>();
      await db.delete(schema.userSessions).where(eq(schema.userSessions.accountId, account.id));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  linkGmail: defineAction({
    description: "Links a Gmail address to the CNIC account for recovery (stored hashed + masked). Live Google OAuth verification needs the owner's Google developer app setup, so the link is saved as unverified until then — it is never marked verified without real Google sign-in.",
    request: z.object({ token: z.string().max(200), email: z.string().trim().email().max(254) }),
    response: z.object({ gmailMasked: z.string(), gmailVerified: z.boolean(), googleConfigured: z.boolean() }),
    async handler(ctx, args) {
      const account = await requireSessionAccount(ctx, args.token);
      const email = args.email.toLowerCase();
      const hash = await sha256Hex(`gmail:${email}`);
      const db0 = ctx.db<typeof schema>();
      const other = (await db0.select().from(schema.userAccount)
        .where(and(eq(schema.userAccount.gmailHash, hash), ne(schema.userAccount.id, account.id))))[0];
      if (other) throw new Error("Yeh Gmail link nahi ho saka — doosra Gmail try karein. / This Gmail could not be linked — please try a different one.");
      if (account.gmailHash && account.gmailHash !== hash) {
        throw new Error("Is account ke saath pehle se ek aur Gmail link hai. Pehle woh hatayein, phir naya link karein. / A different Gmail is already linked to this account.");
      }
      const db = ctx.db<typeof schema>();
      await db.update(schema.userAccount).set({ gmailHash: hash, gmailMasked: maskEmail(email), gmailVerified: 0, updatedAt: new Date() })
        .where(eq(schema.userAccount.id, account.id));
      ctx.invalidateQueries();
      return { gmailMasked: maskEmail(email), gmailVerified: false, googleConfigured: googleConfigured() };
    },
  }),

  unlinkGmail: defineAction({
    description: "Removes the linked Gmail address from the account.",
    request: z.object({ token: z.string().max(200) }),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx, args) {
      const account = await requireSessionAccount(ctx, args.token);
      const db = ctx.db<typeof schema>();
      await db.update(schema.userAccount).set({ gmailHash: null, gmailMasked: null, gmailVerified: 0, updatedAt: new Date() })
        .where(eq(schema.userAccount.id, account.id));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  requestMobileRecovery: defineAction({
    description: "Mobile-code recovery is disabled until real SMS delivery is connected: it never generates or stores a code, clears any code minted earlier, and returns the same generic response whether or not the CNIC/mobile match, so nothing can be guessed or enumerated. Use the recovery key instead.",
    request: z.object({ cnic: z.string().trim().min(13).max(20), mobile: z.string().trim().min(10).max(20) }),
    response: z.object({ smsConfigured: z.boolean(), mobileMasked: z.string() }),
    async handler(ctx, args) {
      if (!SMS_CONFIGURED) {
        const account = await getAccountByCnic(ctx, digitsOnly(args.cnic));
        if (account) await clearRecoveryCode(ctx, account.id);
        return { smsConfigured: false, mobileMasked: "" };
      }
      return { smsConfigured: false, mobileMasked: "" };
    },
  }),

  requestEmailRecovery: defineAction({
    description: "Gmail recovery is disabled until real email delivery is connected: it sends nothing and returns the same generic response for every address, so it never reveals whether a Gmail is linked to an account. Use the recovery key instead.",
    request: z.object({ email: z.string().trim().email().max(254) }),
    response: z.object({ emailConfigured: z.boolean(), gmailMasked: z.string() }),
    async handler() {
      return { emailConfigured: EMAIL_CONFIGURED, gmailMasked: "" };
    },
  }),

  resetPasswordWithCode: defineAction({
    description: "Refuses every mobile code while SMS delivery is not connected (and clears any code minted earlier), so an undelivered code can never be guessed to take over an account. Password reset works with the recovery key.",
    request: z.object({ cnic: z.string().trim().min(13).max(20), code: z.string().trim().min(6).max(6), newPassword: z.string().min(8).max(128) }),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx, args) {
      if (!SMS_CONFIGURED) {
        const account = await getAccountByCnic(ctx, digitsOnly(args.cnic));
        if (account) await clearRecoveryCode(ctx, account.id);
        throw new Error("Mobile code se password reset abhi available nahi hai — apni recovery key istemal karein. / Password reset by mobile code is not available yet — please use your recovery key.");
      }
      throw new Error("Mobile code se password reset abhi available nahi hai — apni recovery key istemal karein. / Password reset by mobile code is not available yet — please use your recovery key.");
    },
  }),

  resetPasswordWithRecoveryKey: defineAction({
    description: "Resets the password using the recovery key given at signup, issues a fresh recovery key, and signs out all sessions.",
    request: z.object({ cnic: z.string().trim().min(13).max(20), recoveryKey: z.string().trim().min(16).max(40), newPassword: z.string().min(8).max(128) }),
    response: z.object({ recoveryKey: z.string() }),
    async handler(ctx, args) {
      assertBurst(ctx, "recovery", 10, 10 * 60 * 1000,
        "Bohat zyada koshishain — kuch minute ruk kar dobara koshish karein. / Too many attempts — please wait a few minutes and try again.");
      const account = await getAccountByCnic(ctx, digitsOnly(args.cnic));
      if (!account || !account.recoveryKeyHash) {
        await sha256Hex(`recovery:${args.recoveryKey}`);
        throw new Error("CNIC ya recovery key ghalat hai. / CNIC or recovery key is incorrect.");
      }
      /* Deliberately no lockout check here: the recovery key is the
         owner's escape hatch. Someone who knows only the CNIC can lock
         password login for 15 minutes at a time, but must never be able
         to lock the owner out of recovery-key reset too. The key is
         16 random characters, so guessing is infeasible; wrong keys
         still count toward the login lockout below. */
      checkPassword(args.newPassword);
      const keyOk = timingSafeEqual(
        await sha256Hex(`recovery:${args.recoveryKey.replace(/[^A-Za-z0-9]/g, "").toUpperCase()}`),
        account.recoveryKeyHash,
      );
      if (!keyOk) {
        await registerFailure(ctx, account);
        throw new Error("CNIC ya recovery key ghalat hai. / CNIC or recovery key is incorrect.");
      }
      const salt = randomB64(16);
      const recoveryKey = makeRecoveryKey();
      const db = ctx.db<typeof schema>();
      await db.update(schema.userAccount).set({
        passwordSalt: salt, passwordHash: await pbkdf2(args.newPassword, salt),
        recoveryKeyHash: await sha256Hex(`recovery:${recoveryKey.replace(/-/g, "")}`),
        failedAttempts: 0, lockedUntil: null, updatedAt: new Date(),
      }).where(eq(schema.userAccount.id, account.id));
      await db.delete(schema.userSessions).where(eq(schema.userSessions.accountId, account.id));
      ctx.invalidateQueries();
      return { recoveryKey };
    },
  }),

  changePassword: defineAction({
    description: "Changes the account password after verifying the current one, and signs out other sessions.",
    request: z.object({ token: z.string().max(200), currentPassword: z.string().min(1).max(128), newPassword: z.string().min(8).max(128) }),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx, args) {
      const account = await requireSessionAccount(ctx, args.token);
      checkPassword(args.newPassword);
      if (!account.passwordSalt || !account.passwordHash ||
          !timingSafeEqual(await pbkdf2(args.currentPassword, account.passwordSalt), account.passwordHash)) {
        await registerFailure(ctx, account);
        throw new Error("Mojooda password ghalat hai. / Current password is incorrect.");
      }
      const salt = randomB64(16);
      const db = ctx.db<typeof schema>();
      await db.update(schema.userAccount).set({
        passwordSalt: salt, passwordHash: await pbkdf2(args.newPassword, salt), updatedAt: new Date(),
      }).where(eq(schema.userAccount.id, account.id));
      // Sign out every OTHER session: a password change must end any
      // session someone else may be holding. This session stays.
      const currentHash = await sha256Hex(`session:${args.token}`);
      await db.delete(schema.userSessions).where(and(
        eq(schema.userSessions.accountId, account.id),
        ne(schema.userSessions.tokenHash, currentHash),
      ));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),
};
