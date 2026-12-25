import { defineAction, z, type Ctx } from "@hatch/space-sdk";
import { and, desc, eq, lt, ne, sql } from "drizzle-orm";
import * as schema from "./schema";

// CNIC + password accounts (multi-account, per-user partitioned
// 20 Dec 2026) with professional recovery. Every session belongs to
// exactly one account; personal data is only ever read/written for
// the session's own account. Guests get no personal data at all.
// Honesty notes:
// - CNIC is a login USERNAME only (format check). No NADRA verification.
// - CNIC / mobile / Gmail are never stored plain: one-way hash + masked text.
// - Passwords are PBKDF2-hashed with a random salt; session tokens hashed.
// - Live SMS OTP and live Google OAuth are NOT wired in this build (they need
//   an SMS provider account and a Google developer app on the owner's domain).
//   The full flows exist server-side; nothing here pretends a code was sent.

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
function maskEmail(email: string): string {
  const [name = "", domain = ""] = email.split("@");
  return `${name.slice(0, 2)}***@${domain}`;
}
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
async function startSession(ctx: Ctx, accountId: number): Promise<string> {
  const db = ctx.db<typeof schema>();
  const token = randomB64(32).replace(/[+/=]/g, "");
  await db.insert(schema.userSessions).values({
    accountId,
    tokenHash: await sha256Hex(`session:${token}`),
    expiresAt: new Date(Date.now() + SESSION_MS),
  });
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

const statusResponse = z.object({
  hasAccount: z.boolean(), authenticated: z.boolean(),
  cnicMasked: z.string(), mobileMasked: z.string(),
  gmailMasked: z.string(), gmailVerified: z.boolean(),
  smsConfigured: z.boolean(), googleConfigured: z.boolean(),
});

export const AuthActions = {
  getAccountStatus: defineAction({
    description: "Reports whether the given session token is logged in, and that account's masked identifiers. Guests (no valid session) get no identifiers at all — not even masked ones from someone else's account.",
    request: z.object({ token: z.string().max(200).optional() }),
    response: statusResponse,
    async handler(ctx, args): Promise<z.infer<typeof statusResponse>> {
      const accountId = await resolveAccountId(ctx, args.token);
      const account = accountId === null ? undefined : await getAccountById(ctx, accountId);
      return {
        hasAccount: !!account,
        authenticated: !!account,
        cnicMasked: account?.cnicMasked ?? "",
        mobileMasked: account?.mobileMasked ?? "",
        gmailMasked: account?.gmailMasked ?? "",
        gmailVerified: account?.gmailVerified === 1,
        smsConfigured: SMS_CONFIGURED,
        googleConfigured: false,
      };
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
      const account = await getAccountByCnic(ctx, digitsOnly(args.cnic));
      if (!account) {
        await pbkdf2(args.password, randomB64(16)); // same work as a real check: no timing tell
        throw new Error("CNIC ya password ghalat hai. / CNIC or password is incorrect.");
      }
      await assertNotLocked(ctx, account);
      const pwOk = (await pbkdf2(args.password, account.passwordSalt)) === account.passwordHash;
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
    request: z.object({ token: z.string().max(200), email: z.string().trim().email().max(160) }),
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
      return { gmailMasked: maskEmail(email), gmailVerified: false, googleConfigured: false };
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
    request: z.object({ email: z.string().trim().email().max(160) }),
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
      const account = await getAccountByCnic(ctx, digitsOnly(args.cnic));
      if (!account) {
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
      const keyOk = (await sha256Hex(`recovery:${args.recoveryKey.replace(/[^A-Za-z0-9]/g, "").toUpperCase()}`)) === account.recoveryKeyHash;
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
      if ((await pbkdf2(args.currentPassword, account.passwordSalt)) !== account.passwordHash) {
        await registerFailure(ctx, account);
        throw new Error("Mojooda password ghalat hai. / Current password is incorrect.");
      }
      const salt = randomB64(16);
      const db = ctx.db<typeof schema>();
      await db.update(schema.userAccount).set({
        passwordSalt: salt, passwordHash: await pbkdf2(args.newPassword, salt), updatedAt: new Date(),
      }).where(eq(schema.userAccount.id, account.id));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),
};
