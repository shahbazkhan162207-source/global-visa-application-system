// Shared input guards for every server action (professional hardening
// pass, 27 Dec 2026). One place for the rules that must never drift
// between actions:
//
// - Dates are real calendar dates in YYYY-MM-DD form, never free text.
// - JSON payloads (profile / CV / criteria / scam answers) must parse
//   as a JSON object and must not carry secret-bearing keys. Viyora
//   never stores passport/CNIC numbers, bank/card details, passwords,
//   OTPs or PINs — a payload that tries to smuggle one in under a
//   known key name is refused, not silently saved. (A plain
//   "passport" key is allowed: in the profile it only records how
//   long the passport is valid, never its number.)
// - Per-account row caps keep one account from filling the database.
// - Secret comparisons are constant-time.

import { z } from "@hatch/space-sdk";

/** Per-account storage caps (abuse limits, not product limits: a real
 *  person never reaches these; a script filling the DB does). */
export const ACCOUNT_LIMITS = {
  applications: 200,
  savedItems: 500,
  fileItems: 500,
  scamChecks: 200,
  sessions: 20,
} as const;

export function assertUnderLimit(current: number, limit: number, what: string): void {
  if (current >= limit) {
    throw new Error(
      `Limit poori ho gayi hai (${limit} ${what}) — pehle kuch purana delete karein, phir naya save karein. / Limit reached (${limit} ${what}) — delete some old items first, then save new ones.`,
    );
  }
}

/** True only for a real calendar date written as YYYY-MM-DD. */
export function isValidIsoDate(value: string): boolean {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!m) return false;
  const year = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return false;
  const d = new Date(Date.UTC(year, month - 1, day));
  return d.getUTCFullYear() === year && d.getUTCMonth() === month - 1 && d.getUTCDate() === day;
}

const DATE_MESSAGE =
  "Date sahi likhein (YYYY-MM-DD). / Please write the date as YYYY-MM-DD.";

/** A YYYY-MM-DD date string, or null when no date is set. An empty
 *  string from a form is normalised to null. */
export const isoDateOrNull = z
  .union([z.string().max(10), z.null()])
  .transform((v) => (v === "" ? null : v))
  .refine((v) => v === null || isValidIsoDate(v), { message: DATE_MESSAGE });

const SENSITIVE_KEYS = new Set([
  "passportnumber", "passportno", "cnic", "cnicnumber", "nationalid",
  "bankaccount", "bankaccountnumber", "accountnumber", "iban",
  "cardnumber", "creditcard", "debitcard", "cvv",
  "password", "passwd", "otp", "pin", "vaultpin",
  "recoverykey", "sessiontoken", "accesstoken", "refreshtoken",
]);

function normaliseKey(key: string): string {
  return key.toLowerCase().replace(/[^a-z0-9]/g, "");
}

/** Deep scan (bounded) for secret-bearing key names in a parsed JSON
 *  value. Values are never inspected — only key names, so ordinary
 *  profile answers can never false-positive on their content. */
export function hasSensitiveKey(value: unknown, depth = 0): boolean {
  if (depth > 6 || value === null || typeof value !== "object") return false;
  if (Array.isArray(value)) return value.some((v) => hasSensitiveKey(v, depth + 1));
  for (const [key, v] of Object.entries(value as Record<string, unknown>)) {
    if (SENSITIVE_KEYS.has(normaliseKey(key))) return true;
    if (hasSensitiveKey(v, depth + 1)) return true;
  }
  return false;
}

/** A JSON-object string with a size cap: must parse, must be an
 *  object (not an array/scalar), and must not carry secret keys. */
export function jsonObjectString(maxLength: number) {
  return z
    .string()
    .max(maxLength)
    .refine(
      (v) => {
        try {
          const parsed: unknown = JSON.parse(v);
          return (
            parsed !== null &&
            typeof parsed === "object" &&
            !Array.isArray(parsed) &&
            !hasSensitiveKey(parsed)
          );
        } catch {
          return false;
        }
      },
      {
        message:
          "Yeh data save nahi ho saka — is mein passport/CNIC number, bank details, password ya OTP kabhi save nahi hota. / This data could not be saved — passport/CNIC numbers, bank details, passwords and OTPs are never stored here.",
      },
    );
}

/** Constant-time string comparison for hashes/keys, so response
 *  timing cannot be used to guess a stored secret byte by byte. */
export function timingSafeEqual(a: string, b: string): boolean {
  const len = Math.max(a.length, b.length);
  let diff = a.length ^ b.length;
  for (let i = 0; i < len; i++) {
    diff |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  }
  return diff === 0;
}

/** Masked email for admin display: first two characters + domain.
 *  The plain address is never shown in the admin panel. */
export function maskEmail(email: string): string {
  const [name = "", domain = ""] = email.split("@");
  return `${name.slice(0, 2)}•••@${domain}`;
}

/** Stable bucket key for the caller, used by burst rate limits.
 *  A collaborator counts the same however they arrive (direct peer,
 *  or via the owner's Muse acting for them) and is checked before any
 *  owner/schedule exemption, so that path can never fall through
 *  unthrottled. Only a verified owner schedule run is "system" and
 *  not throttled here (the refresh engine dedupes those itself).
 *  A caller with no viewer at all is a signed-out guest on a public
 *  link — keyed "guest" and burst-limited like everyone else, never
 *  exempt. */
export function viewerKey(ctx: { viewer?: unknown }): string {
  const v = ctx.viewer as {
    source?: string; museId?: string; isOwner?: boolean;
    delegate?: string; shareId?: string;
    onBehalfOf?: { museId?: string };
  } | undefined;
  if (!v) return "guest";
  if (v.onBehalfOf?.museId) return `peer:${v.onBehalfOf.museId}`;
  if (v.source === "peer" && v.museId) return `peer:${v.museId}`;
  if (v.delegate === "schedule" && v.isOwner) return "system";
  if (v.isOwner) return "owner";
  if (v.source === "cloudflare" && v.shareId) return `share:${v.shareId}`;
  return "group";
}

const burstCalls = new Map<string, number[]>();
/** Per-caller burst limit (in-memory; resets on worker restart, which
 *  is fine for burst control). The owner gets 4x the peer allowance. */
export function assertBurst(
  ctx: { viewer?: unknown }, kind: string, peerMax: number, windowMs: number, message: string,
): void {
  const key = `${kind}:${viewerKey(ctx)}`;
  if (key.endsWith(":system")) return;
  const max = key.endsWith(":owner") ? peerMax * 4 : peerMax;
  const now = Date.now();
  const recent = (burstCalls.get(key) ?? []).filter((t) => now - t < windowMs);
  if (recent.length >= max) throw new Error(message);
  recent.push(now);
  burstCalls.set(key, recent);
  if (burstCalls.size > 500) {
    for (const [k, ts] of burstCalls) if (ts.every((t) => now - t >= windowMs)) burstCalls.delete(k);
  }
}
