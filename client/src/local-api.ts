// Optional login + static-host mode (owner order 29 Dec 2026:
// "login ko optional rakho" — everything works without login; login
// only adds updates, account-saved data and signed-in tools).
//
// No screen ever shows a login wall: home country, purpose,
// destination, eligibility answers, the Guide and tools all open for
// guests. Signed-in personal data lives server-side per account;
// anything saved on this device before login merges into that
// user's account at login, is claimed out of the guest partition,
// and is never shown to a later guest or a second account on the
// same phone (same-device privacy fix, 30 Dec 2026 — see
// device-owner.ts). On the static GitHub Pages copy there is no
// server database: Google login starts at public launch (owner
// Google app + domain), the gate says so honestly, and no login is
// ever faked.
//
// Static-host mode (GitHub Pages, 22 Dec 2026).
//
// On GitHub Pages there is no server: the page is plain static files, so
// POST ./actions can never answer. This module implements the same action
// contract inside the visitor's own browser so the FULL system opens and
// works from the GitHub Pages link:
//   - Account (CNIC username + password) with the same rules as the server:
//     CNIC/mobile/Gmail stored only as SHA-256 hash + masked text, password
//     PBKDF2-hashed with a random salt, lockout after repeated failures,
//     recovery key, 12-hour sessions. Everything stays in this browser's
//     localStorage — nothing is sent anywhere.
//   - Saved applications, checklists, profile/CV, saved items, file
//     checklist, scam checks and the encrypted vault: per-account, in
//     localStorage on this device only.
//   - Universities: fetched live from the same public Hipo directory the
//     server uses (raw.githubusercontent.com allows browser fetch).
//   - Official updates: the fixed official watchlist (same URLs the server
//     checks). Browsers cannot read most government pages directly (CORS),
//     so each item is shown as a standing official link with its note and
//     an honest "open the official page" instruction — never a fake
//     NEW/CHANGED/CLOSED mark we did not verify.
//   - Related research: matched from this system's own verified catalogue
//     (official links only), labelled as catalogue matches.
//
// In the Muse space the server still answers public actions (official
// updates, universities, research) and getDashboard is merged with the
// local personal data; personal saves run locally as described above.
// On a static host every action runs locally.

import { JOB_CHANNELS, STUDY } from "./catalogue";
import {
  prepareUniversityIndex, searchPreparedUniversities,
  type DirectoryUniversity, type PreparedUniversity,
} from "../../server/src/university-search-core";
import {
  claimGuestScopedKeys, clearDeviceOwnerKey, deleteScopedKeysForOwner,
  getDeviceOwnerKey, GUEST_OWNER, isValidOwnerKey, scopedRemove,
  scopedSet, setDeviceOwnerKey,
} from "./device-owner";

const STORE_KEY = "gvas-local-store-v1";
const SESSION_MS = 12 * 60 * 60 * 1000;
const LOCK_MS = 15 * 60 * 1000;
const MAX_FAILS = 5;

interface LocalAccount {
  id: number;
  provider?: string;
  emailHash?: string | null;
  emailMasked?: string | null;
  displayName?: string;
  cnicHash: string;
  cnicMasked: string;
  mobileHash: string;
  mobileMasked: string;
  passwordSalt: string;
  passwordHash: string;
  recoveryKeyHash: string;
  failedAttempts: number;
  lockedUntil: number | null;
  recoveryCodeHash: string | null;
  recoveryCodeExpires: number | null;
  recoveryAttempts: number;
  gmailHash: string | null;
  gmailMasked: string | null;
}
interface LocalSession { id: number; accountId: number; tokenHash: string; createdAt: number; expiresAt: number }
/* Every personal row carries its owner partition (device-owner.ts):
   ownerKey "guest" | "local:<id>" | "server:<id>". Rows written by
   older versions have no ownerKey: accountId 0 = guest, any other
   accountId = that device-local account. `merged` marks a guest row
   already merged into a server account at login: the server copy is
   the one shown, the device copy is kept (never deleted) but hidden
   from everyone, so it can never leak to a second account. */
interface OwnedRow { accountId: number; ownerKey?: string; merged?: boolean }
interface LocalApplication extends OwnedRow {
  id: number; nationality: string; residence: string;
  destination: string; purpose: string; profileJson: string;
  readinessScore: number; stage: string; targetDate: string | null;
  appointmentDate: string | null; notes: string; createdAt: number; updatedAt: number;
  checklist: { id: number; label: string; detail: string; done: boolean }[];
}
interface LocalStore {
  nextId: number;
  accounts: LocalAccount[];
  sessions: LocalSession[];
  applications: LocalApplication[];
  /* Keyed by owner key; legacy keys are "0" (guest) or a bare local
     account id — read through profileFor/vaultFor, never by picking
     an arbitrary entry. */
  profiles: Record<string, { profileJson: string; cvJson: string }>;
  saved: (OwnedRow & { id: number; kind: string; refId: string; title: string; deadline: string | null })[];
  fileItems: (OwnedRow & { id: number; name: string; category: string; status: string; expiryDate: string | null; note: string })[];
  scamChecks: (OwnedRow & { id: number; title: string; verdict: string; createdAt: number })[];
  vaults: Record<string, string>;
  updatesCheckedAt: number | null;
}

function emptyStore(): LocalStore {
  return {
    nextId: 1, accounts: [], sessions: [], applications: [], profiles: {},
    saved: [], fileItems: [], scamChecks: [], vaults: {}, updatesCheckedAt: null,
  };
}
function loadStore(): LocalStore {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (!raw) return emptyStore();
    const parsed = JSON.parse(raw) as Partial<LocalStore>;
    return { ...emptyStore(), ...parsed };
  } catch {
    return emptyStore();
  }
}
function saveStore(store: LocalStore): void {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(store));
  } catch {
    throw new Error("Is browser mein jagah khatam ho gayi hai — kuch purana data delete karke dobara koshish karein. / This browser's storage is full — delete some old data and try again.");
  }
}

/* ---------- crypto helpers (same scheme as server/src/auth.ts) ---------- */
const enc = new TextEncoder();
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
    { name: "PBKDF2", hash: "SHA-256", salt: unb64(saltB64) as BufferSource, iterations: 120_000 },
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
const digitsOnly = (s: string) => s.replace(/\D/g, "");
function normalizeMobile(s: string): string {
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
function assertNotLocked(account: LocalAccount) {
  if (account.lockedUntil && account.lockedUntil > Date.now()) {
    const mins = Math.ceil((account.lockedUntil - Date.now()) / 60000);
    throw new Error(`Bohat zyada ghalat koshishain — account ${mins} minute ke liye lock hai. / Too many wrong attempts — locked for ${mins} minutes.`);
  }
}
function registerFailure(store: LocalStore, account: LocalAccount) {
  account.failedAttempts += 1;
  if (account.failedAttempts >= MAX_FAILS) account.lockedUntil = Date.now() + LOCK_MS;
  saveStore(store);
}
async function accountByCnic(store: LocalStore, cnicDigits: string): Promise<LocalAccount | undefined> {
  const hash = await sha256Hex(`cnic:${cnicDigits}`);
  return store.accounts.find((a) => a.cnicHash === hash);
}
async function accountByEmail(store: LocalStore, email: string): Promise<LocalAccount | undefined> {
  const hash = await sha256Hex(`email:${email.trim().toLowerCase()}`);
  return store.accounts.find((a) => a.provider === "email" && a.emailHash === hash);
}
function localLoginResponse(account: LocalAccount, token: string) {
  return {
    token, accountId: account.id, provider: account.provider ?? "password",
    displayName: account.displayName ?? "",
    emailMasked: account.emailMasked ?? account.gmailMasked ?? "",
    cnicMasked: account.cnicMasked, mobileMasked: account.mobileMasked,
  };
}
async function startSession(store: LocalStore, accountId: number): Promise<string> {
  const token = randomB64(32).replace(/[+/=]/g, "");
  store.sessions.push({
    id: store.nextId++, accountId,
    tokenHash: await sha256Hex(`session:${token}`),
    createdAt: Date.now(), expiresAt: Date.now() + SESSION_MS,
  });
  saveStore(store);
  return token;
}
async function resolveAccountId(store: LocalStore, token: string | undefined): Promise<number | null> {
  if (!token) return null;
  const hash = await sha256Hex(`session:${token}`);
  const row = store.sessions.find((s) => s.tokenHash === hash);
  if (!row || row.expiresAt <= Date.now()) return null;
  return row.accountId;
}
/* Same-device privacy partition (30 Dec 2026): personal rows on this
   device belong to exactly one owner — "guest" (pre-login),
   "local:<id>" (device-local account, static copy) or "server:<id>"
   (signed-in server account whose save fell back to this device).
   A dashboard or personal action only ever touches the current
   owner's rows. Guest rows are claimed into the account at login
   (claimGuestRows) so a later guest or second account on this phone
   never sees them; claiming never deletes the data. */
const GUEST_ACCOUNT_ID = 0;
const localOwnerKey = (accountId: number) => `local:${accountId}`;
function rowOwnerKey(row: OwnedRow): string {
  if (isValidOwnerKey(row.ownerKey)) return row.ownerKey;
  return row.accountId === GUEST_ACCOUNT_ID ? GUEST_OWNER : localOwnerKey(row.accountId);
}
const isVisibleTo = (row: OwnedRow, ownerKey: string) =>
  !row.merged && rowOwnerKey(row) === ownerKey;
/** Profile/vault record key for an owner, with legacy fallbacks:
    guest = "guest" or legacy "0"; local account = "local:<id>" or
    legacy bare "<id>"; server account = "server:<id>" only. */
function profileFor(store: LocalStore, ownerKey: string) {
  if (store.profiles[ownerKey]) return store.profiles[ownerKey];
  if (ownerKey === GUEST_OWNER) return store.profiles[String(GUEST_ACCOUNT_ID)];
  if (ownerKey.startsWith("local:")) return store.profiles[ownerKey.slice(6)];
  return undefined;
}
function vaultFor(store: LocalStore, ownerKey: string): string {
  if (store.vaults[ownerKey]) return store.vaults[ownerKey];
  if (ownerKey === GUEST_OWNER) return store.vaults[String(GUEST_ACCOUNT_ID)] ?? "";
  if (ownerKey.startsWith("local:")) return store.vaults[ownerKey.slice(6)] ?? "";
  return "";
}
function accountIdForOwner(ownerKey: string): number {
  return ownerKey.startsWith("local:") ? Number(ownerKey.slice(6)) || GUEST_ACCOUNT_ID
    : GUEST_ACCOUNT_ID;
}
/** Who is acting? A token that resolves to a device-local account
    wins; an internal deviceOwnerKey (set by actionFetch from the
    server dashboard / cached login state) identifies a signed-in
    server account; no token at all = guest. A token we cannot
    identify returns null — personal data is then refused/hidden
    rather than dropped into the shared guest partition. */
async function resolveOwnerKey(
  store: LocalStore, args: Record<string, unknown>,
): Promise<string | null> {
  const token = typeof args["token"] === "string" && args["token"] ? args["token"] : undefined;
  if (token) {
    const accountId = await resolveAccountId(store, token);
    if (accountId !== null && store.accounts.some((a) => a.id === accountId)) {
      return localOwnerKey(accountId);
    }
    if (isValidOwnerKey(args["deviceOwnerKey"]) && args["deviceOwnerKey"] !== GUEST_OWNER) {
      return args["deviceOwnerKey"];
    }
    const cached = getDeviceOwnerKey();
    return cached !== GUEST_OWNER ? cached : null;
  }
  if (isValidOwnerKey(args["deviceOwnerKey"])) return args["deviceOwnerKey"];
  return GUEST_OWNER;
}
async function requireOwnerKey(
  store: LocalStore, args: Record<string, unknown>,
): Promise<string> {
  const ownerKey = await resolveOwnerKey(store, args);
  if (ownerKey === null) {
    throw new Error("Session khatam ho gaya hai — dobara login karke save karein, taake aap ka data kisi aur ko na dikhay. / Your session has ended — please sign in again to save, so your data is never shown to anyone else.");
  }
  return ownerKey;
}
/** Move pre-login guest rows into the account partition at login.
    For a server account the rows were just merged into the database,
    so the device copies are marked merged (kept, hidden). For a
    device-local account they become that account's visible rows.
    Returns how many rows of each kind were claimed. */
function claimGuestRows(store: LocalStore, ownerKey: string) {
  const toServer = ownerKey.startsWith("server:");
  let applications = 0, saved = 0, fileItems = 0;
  const claim = (row: OwnedRow): boolean => {
    if (rowOwnerKey(row) !== GUEST_OWNER || row.merged) return false;
    row.ownerKey = ownerKey;
    row.accountId = accountIdForOwner(ownerKey);
    if (toServer) row.merged = true;
    return true;
  };
  for (const row of store.applications) if (claim(row)) applications++;
  for (const row of store.saved) if (claim(row)) saved++;
  for (const row of store.fileItems) if (claim(row)) fileItems++;
  for (const row of store.scamChecks) claim(row);
  /* Guest profile/vault follow the same rule: latest guest value
     moves to the account (mirrors the server merge), guest keys are
     removed so the next person on this device cannot open them. A
     guest vault never overwrites an existing account vault — it is
     parked under a hidden claimed key instead of being deleted. */
  const guestProfile = profileFor(store, GUEST_OWNER);
  let profile = false;
  if (guestProfile && (guestProfile.profileJson !== "{}" || guestProfile.cvJson !== "{}")) {
    store.profiles[ownerKey] = guestProfile;
    profile = true;
  }
  delete store.profiles[GUEST_OWNER];
  delete store.profiles[String(GUEST_ACCOUNT_ID)];
  const guestVault = vaultFor(store, GUEST_OWNER);
  let vault = false;
  if (guestVault) {
    if (!vaultFor(store, ownerKey)) {
      store.vaults[ownerKey] = guestVault;
      vault = true;
    } else {
      store.vaults[`claimed:${ownerKey}`] = guestVault;
    }
  }
  delete store.vaults[GUEST_OWNER];
  delete store.vaults[String(GUEST_ACCOUNT_ID)];
  claimGuestScopedKeys(ownerKey);
  return { applications, saved, fileItems, profile, vault };
}
async function requireRealAccount(store: LocalStore, token: string | undefined): Promise<LocalAccount> {
  const accountId = await resolveAccountId(store, token);
  const account = accountId === null ? undefined : store.accounts.find((a) => a.id === accountId);
  if (!account) throw new Error("Yeh account action login ke baghair nahi ho sakta. / This account action needs a signed-in account.");
  return account;
}

/* ---------- official updates watchlist (same fixed URLs as the server) ---------- */
const WATCHLIST: { title: string; url: string; source: string; category: string; note: string; openUntil?: string; openUntilAt?: string }[] = [
  { title: "Pakistan Hajj scheme announcements — Ministry of Religious Affairs", url: "https://www.mora.gov.pk/LatestNews", source: "mora.gov.pk", category: "hajj-umrah", note: "OPEN (checked 28 Dec 2026, mora.gov.pk official list): Hajj 2027 Pakistan Government scheme registration reopened 21 December 2026 (MoRA notice 18/12/2026), first-come, first-served. No official closing date or seat count is announced — it can close as soon as seats finish, so check the official portal (Pak Hajj app / hajj.mora.gov.pk) immediately. Guidance only: register and pay yourself on the official app/portal; never pay anyone outside it." },
  { title: "Umrah visa and permits — Nusuk (official Saudi platform)", url: "https://www.nusuk.sa/en/umrah-visa/", source: "nusuk.sa", category: "hajj-umrah", note: "Official Umrah visa route and free permits. Never pay anyone for a permit." },
  { title: "Umrah visa fees and rules — KSA Visa (official)", url: "https://ksavisa.sa/visa/umrah/details", source: "ksavisa.sa", category: "hajj-umrah", note: "Official Umrah visa fee and validity rules." },
  { title: "Hajj/Umrah services and permits — Saudi Ministry of Hajj and Umrah", url: "https://haj.gov.sa/en/E-Services/Umrah-Permit-Application?sc_lang=en", source: "haj.gov.sa", category: "hajj-umrah", note: "Official Umrah permit service (free)." },
  { title: "KAUST Fall 2027 admission — Round 2 deadline 3 January 2027; Round 3 opens 4 January, deadline 21 March 2027 (Saudi Arabia)", url: "https://admissions.kaust.edu.sa/how-to-apply/admission-timelines", source: "admissions.kaust.edu.sa", category: "scholarship", note: "OPEN — RE-VERIFIED 1 Jan 2027, no date change: Round 2 deadline 3 January 2027 (decisions released by 17 March 2027), then Round 3 opens 4 January 2027 with deadline 21 March 2027 (decisions by 12 May 2027); Fall semester starts 29 August 2027 — KAUST does NOT fully close on 3 January. KAUST says dates are tentative and may change with application volume; no closing hour is stated on the official page, so submit at least one day before your round deadline. Missing 3 January does not end the chance — Round 3 follows. References are expected within 7 calendar days after your round deadline — warn your 3 referees now." },
  { title: "Nearest deadlines re-verified 1 Jan 2027 — KAUST, Flood Risk, GroundwatCh (3 Jan), CYBERSURE, GLOBE, ILSPSD (4 Jan); CSC via HEC (5 Jan), Eiffel institution-only (6 Jan) checked 31 Dec 2026 (Multiple countries)", url: "https://www.eacea.ec.europa.eu/scholarships/erasmus-mundus-catalogue_en", source: "eacea.ec.europa.eu", category: "scholarship", note: "OPEN — RE-VERIFIED 1 Jan 2027 on official sources, no date change: KAUST Round 2 deadline 3 Jan 2027 tentative, no closing hour stated — submit at least one day before; Round 3 opens 4 Jan, deadline 21 Mar 2027, decisions by 12 May 2027, tentative. Flood Risk Management Partner Countries (non-European, Pakistan included) 3 Jan 2027, 23:59 CET (03:59 PKT, 4 Jan), Programme Countries 7 Feb 2027, 23:59 CET — 7 Feb is NOT for Partner Countries; English result may be uploaded by 1 Feb 2027 if the application is submitted by 3 Jan; after the scholarship deadline, applications are only for academic admission. GroundwatCh Partner Countries 3 Jan 2027, 23:59 Dutch time/CET (03:59 PKT, 4 Jan), Programme Countries 7 Feb 2027 — 7 Feb is NOT for Partner Countries; after the deadline, academic admission only. CYBERSURE 4 Jan 2027, 23:59 GMT+1 (03:59 PKT, 5 Jan); only English results and recommendation letters may arrive by 18 Jan 2027, all other documents by 4 Jan. GLOBE application period to 4 Jan 2027, no closing time in the official wording — confirm on the official page, do not wait for the last day. ILSPSD scholarship deadline 4 Jan 2027, 23:59 CET (03:59 PKT, 5 Jan); self-funded separately to 31 Mar 2027, 23:59 CEST, no scholarship then. CSC via HEC and Eiffel below were last checked 31 Dec 2026. Chinese Government Scholarship via HEC Pakistan: HEC portal deadline Tuesday 5 Jan 2027, 4:00 pm PKT, 61 seats (25 Bachelor, 21 Master, 15 PhD), only SUBMITTED applications considered, both portals (HEC + CSC Type A) mandatory. Eiffel Excellence: 6 Jan 2027 inclusive is for French institutions only — students cannot apply directly and institution internal deadlines are earlier, often already passed; do not read 6 Jan as a student deadline. Guidance only: apply yourself on each official portal; Viyora collects no fees/documents.", openUntil: "2027-01-06" },
  { title: "Erasmus Mundus Joint Masters — no single deadline, each programme has its own (Multiple countries (Erasmus+))", url: "https://erasmus-plus.ec.europa.eu/opportunities/opportunities-for-individuals/students/erasmus-mundus-joint-masters", source: "erasmus-plus.ec.europa.eu", category: "scholarship", note: "OPEN SEASON (checked 27 Dec 2026): No single deadline — each programme has its own; most close Oct–Jan; check your programme's official page. Apply directly to the programme/consortium, never to the European Commission; scholarship deadlines are often earlier than self-funded deadlines. Official catalogue: https://www.eacea.ec.europa.eu/scholarships/erasmus-mundus-catalogue_en" },
  { title: "PlantHealth (Erasmus Mundus) — first scholarship call ends 31 December 2026, online before 1 January 2027, 00:00 CET (Multiple countries (Erasmus+))", url: "https://www.planthealth.upv.es/web/apply/calendar-deadlines/", source: "planthealth.upv.es", category: "scholarship", note: "NEW (checked 31 Dec 2026): first scholarship call ends 31 December 2026. Deadline: first call 1 Oct–31 Dec 2026; official times conflict — earliest stated 00:00 CET on 31 December 2026 (04:00 PKT, 31 Dec), latest stated Calendar wording 'Online application: before 01 January, 00:00 (CET)' = 04:00 PKT 1 Jan — submit before the earliest stated cutoff, do not rely on the later wording; FAQ: first call usually 1 Oct–31 Dec, scholarships first-call only. Check the official Calendar page before submitting — after 00:00 CET on 1 January 2027 (the latest stated cutoff) this call is closed. Results end Feb 2027; second round 20 May–15 Jun 2027 self-funded only, no Erasmus Mundus scholarships. Eligibility: BSc 180 ECTS Agronomy/Agricultural Sciences or related + at least 4 ECTS Plant Health/Crop Protection; final-year may apply, degree complete by programme start; English B2 certificate or MOI letter; 2 references on mandatory template signed+stamped. Scholarship: 100% participation costs + €1,400/month up to 24 months; consortium fee waiver first call only; up to 30 students, competitive, no guarantee. Fee: check official portal. Official pages: https://www.planthealth.upv.es/web/apply/calendar-deadlines/ , https://www.planthealth.upv.es/web/apply/application-procedure/ , https://www.planthealth.upv.es/web/apply/financial-support/ . Programme-only date. Guidance only: apply/pay only on official portal; Viyora collects no fees/documents." , openUntil: "2026-12-31", openUntilAt: "2027-01-01T00:00:00+01:00" },
  { title: "EMLE — European Master in Law and Economics 2027/2028 (Erasmus Mundus) — non-European applicants close 31 December 2026, 23:59; European applicants 15 January 2027, 23:59 (Multiple countries (Erasmus+))", url: "https://emle.org/application-2/", source: "emle.org", category: "scholarship", note: "NEW (checked 31 Dec 2026): non-European applicants, Pakistan included, close 31 Dec 2026 23:59; European applicants close 15 Jan 2027 23:59 — after 31 December only European applicants remain open. Official time conflict, both on official page: 23:59 CET (UTC+1) = 03:59 PKT 1 Jan AND timeline 23:59 CEST (UTC+2) = 02:59 PKT 1 Jan — submit well before the earlier moment. European = EU passport or associated (North Macedonia, Serbia, Iceland, Liechtenstein, Norway, Türkiye); all others non-European; dual citizens choose one category. Only fully completed applications incl. at least 1 reference letter considered. Eligibility: at least 240 ECTS, law/economics preferred, other degrees with clear motivation; proof of residence within 12 months (passport not accepted); English proof only after admission. Scholarship: up to €1,400/month + insurance, about 15/year, no guarantee; tuition waiver not stated in plain words officially — confirm with EMLE. Tuition self-funded: non-European €12,000, European €7,500. Fee: check official portal. Results March 2027. Official page: https://emle.org/application-2/ . Programme-only date. Guidance only." , openUntil: "2027-01-15", openUntilAt: "2027-01-16T00:00:00+01:00" },
  { title: "GLOBE — Global Change Ecology and Biodiversity Management 2027–2029 (Erasmus Mundus) — Stage 1 deadline 4 January 2027, no application fee (Multiple countries (Erasmus+))", url: "https://globe-master.eu/apply/", source: "globe-master.eu", category: "scholarship", note: "OPEN (checked 1 Jan 2027): Stage 1 online form 28 Sep 2026–4 Jan 2027, no closing clock time stated in the official wording — confirm the closing time on the official page, do not wait for the last day, submit by 3 Jan 2027. Stage 1 form-only, no supporting documents, no application fee (FREE). English B2 must be met by 4 Jan 2027: IELTS 5.5 / TOEFL iBT 72 / Cambridge B2 160; medium-of-instruction letter NOT accepted. Degree: BSc at least 180 ECTS in biology, agriculture/environmental sciences, forestry, earth/environmental geography, natural resources or equivalent. Stage 1 asks GPA + grade scale, English certificate/scores, 1–2 minute video link, 2 referee contacts. Stage 2 Jan–Feb 2027 shortlisted only with documents. Scholarship: full participation fees 24 months + €1,400/month; up to 25 students, competitive, no guarantee. Participation costs on official page are second-edition (2026–2028) wording, NOT confirmed 2027–2029 fee. Official page: https://globe-master.eu/apply/ . Programme-only date. Guidance only." },
  { title: "ILSPSD — International Law of Security, Peace and Sustainable Development 2027–2029 (Erasmus Mundus) — scholarship deadline 4 January 2027, 23:59 CET (Multiple countries (Erasmus+))", url: "https://master-international-law-erasmusmundus.eu/", source: "master-international-law-erasmusmundus.eu", category: "scholarship", note: "OPEN (checked 1 Jan 2027): Scholarship deadline 4 Jan 2027 23:59 CET (03:59 PKT 5 Jan); self-funded applications stay open separately to 31 Mar 2027 23:59 CEST (02:59 PKT 1 Apr) — no scholarship in that round, so missing 4 Jan means no funding, only the self-funded chance. Separate scholarship/self-funded forms via Leuphana ILSPSD portal, online only. Eligibility: undergraduate at least 180 ECTS; LL.M. track 60 ECTS law, M.A. track 60 ECTS relevant subjects; English CEFR C1 recognised test unless exempt. Scholarship: €1,400/month for 24 months + tuition exemption, competitive, no guarantee. Fee: check official portal. Official pages: https://master-international-law-erasmusmundus.eu/ , https://www.leuphana.de/en/graduate-school/masters-programmes/international-law-of-security-peace-sustainable-development.html . Programme-only date. Guidance only." },
  { title: "Mundus Journalism 2027–2029 (Erasmus Mundus) — application deadline 10 January 2027, 13:00 CET (Multiple countries (Erasmus+))", url: "https://mundusjournalism.com/admissions", source: "mundusjournalism.com", category: "scholarship", note: "OPEN — UPDATED (checked 31 Dec 2026): Deadline: applications 1 Nov 2026 – 10 Jan 2027, closes 10 Jan 2027, 13:00 CET (17:00 PKT), NOT midnight. Safety deadline: treat 8 Jan 2027 as your deadline — IT Support only until 8 Jan 2027, 12:00 CET (university closed weekend); start your AU account early (wait 30 min, set password, wait another 30 min, set up 2FA, allow up to 24h sync). One application covers admission + Erasmus Mundus scholarship, no separate scholarship form. Scholarships: 10–15 expected for 2027–2029, all nationalities, full tuition waiver both years + €1,400/month up to 24 months + free health/liability insurance; no guarantee. Self-funded tuition: Year 1 €9,000 non-EU (EU/EEA no Year 1 tuition under Danish law), Year 2 €12,000 EU/EEA and non-EU, invoiced in instalments before each semester; Erasmus+ stipend up to €6,000 for Year 2 expected for non-scholarship students — expected/not guaranteed. English: CEFR C1 or above, IELTS Academic overall 7.0 (Amsterdam each component 6.5, centre test only, no One Skill Retake, under 2 years old; London/Munich/Prague each 6.0 with own format/retake rules — check your specialisation before booking); missing English documentation = cannot be considered; Pakistan is not on the exemption lists shown. Bachelor's complete before programme start, or document completion by 1 Aug 2027 if applying before graduating. Documents in ONE Application Package PDF (max 100 MB, correct order/name); passport scan uploaded separately (max 10 MB). Results by email 1 Mar 2027; if offered, confirm acceptance by 15 Mar 2027. Programme-only date — Erasmus Mundus has no single deadline. Official pages: https://mundusjournalism.com/admissions , https://mundusjournalism.com/admissions/application-process , https://mundusjournalism.com/admissions/admission-requirements , https://mundusjournalism.com/admissions/tuition-stipends-and-scholarships . Guidance only: apply/pay only on the official portal; Viyora collects no fees/documents." },
  { title: "Flood Risk Management (Erasmus Mundus) — Partner Countries scholarship deadline 3 January 2027, 23:59 CET; Programme Countries 7 February 2027 (Multiple countries (Erasmus+))", url: "https://www.floodriskmaster.org/apply", source: "floodriskmaster.org", category: "scholarship", note: "OPEN — RE-VERIFIED 1 Jan 2027, no date change: Flood Risk Management scholarship deadline for Partner Countries (non-European, Pakistan included) is 3 January 2027, 23:59 CET (= 4 January 2027, 03:59 PKT); Programme Countries (and Albania, Bosnia and Herzegovina, Kosovo, Montenegro) close 7 February 2027, 23:59 CET — that 7 February date is NOT for Partner Country applicants; check your category on the official Scholarships page, do not assume. This date is ONLY for this programme — Erasmus Mundus has no single deadline; every programme has its own. After your scholarship deadline, applications are only for academic admission, not a scholarship. English result late? Upload by 1 February 2027, re-submit and email the programme. Outcome beginning of April 2027." },
  { title: "GroundwatCh — Groundwater and Global Change (Erasmus Mundus) — Partner Countries scholarship deadline 3 January 2027, 23:59 Dutch time/CET; Programme Countries 7 February 2027 (Multiple countries (Erasmus+))", url: "https://www.groundwatermaster.eu/scholarships", source: "groundwatermaster.eu", category: "scholarship", note: "OPEN — RE-VERIFIED 1 Jan 2027, no date change: GroundwatCh scholarship deadline for Partner Countries (non-European, e.g. Pakistan) is 3 January 2027, 23:59 Dutch time/CET (= 4 January 2027, 03:59 PKT); Programme Countries close 7 February 2027, 23:59 Dutch time/CET — that 7 February date is NOT for Partner Country applicants; nationality decides your category (official list on the programme page; Partner Countries are all other countries). After your scholarship deadline, applications are considered only for academic admission, not for a scholarship. This date is ONLY for this programme — Erasmus Mundus has no single deadline; every programme has its own. No separate scholarship form: select 'Erasmus Mundus scholarship' at the funding question. About 15 scholarships per year, participation costs plus €1,400/month for 2 years. English result not ready? Upload exception to 1 February 2027 if the application is submitted by the scholarship deadline — follow the official page condition. Outcome April 2027." },
  { title: "CYBERSURE — Cybersecurity and Assurance (Erasmus Mundus) — application deadline 4 January 2027, 23:59 GMT+1 (Multiple countries (Erasmus+))", url: "https://www.cybersure-master.eu/admission", source: "cybersure-master.eu", category: "scholarship", note: "OPEN — RE-VERIFIED 1 Jan 2027, no date change: CYBERSURE application period 16 November 2026, 09:00 GMT+1 to 4 January 2027, 23:59 GMT+1 (= 5 January 2027, 03:59 PKT), when the online form closes — no extension of the main form. All documents are due by 4 January EXCEPT English test results and recommendation letters, which may arrive by 18 January 2027. This date is ONLY for this programme — Erasmus Mundus has no single deadline; every programme has its own. English test results and recommendation letters must reach the Admissions Office by 18 January 2027, no exception; every other document is due by 4 January; IELTS Academic minimum 6.5/Writing 6.0, TOEFL iBT 92/Writing 22 for tests before 21 January 2026 and 4.5/4.5/4.5 for tests on/after 21 January 2026, scores cannot be combined, valid 2 years, tests on/after 16 November 2024 acceptable, IELTS Online and TOEFL Home Edition accepted. Outside EU/EEA: Bachelor's degree completed, final degree certificate + consolidated transcripts uploaded by 4 January. 25–35 students/year; full and partial scholarships; Erasmus Mundus covers tuition, travel and monthly living allowance (no amount stated on the official page). Selection results by March 2027 at the latest; certified copies arrive by 15 August 2027." },
  { title: "IMSISS — Security, Intelligence and Strategic Studies (Erasmus Mundus) — scholarship deadline 7 January 2027, 13:00 UK time (Multiple countries (Erasmus+))", url: "https://www.securityintelligence-erasmusmundus.eu/apply/", source: "securityintelligence-erasmusmundus.eu", category: "scholarship", note: "OPEN (checked 30 Dec 2026): IMSISS scholarship deadline 7 January 2027, 13:00 UK time (unchanged) — all required documents incl. English proof by then. Glasgow portal: 42 days once started, save and return; search Postgraduate Taught, Admit Term 2027/8, Full time, 'Security'. WARNING: Glasgow offer first; 'holding for documents' = no scholarship consideration. Final documents for Sept 2027 entry by 21 Aug 2027, 23:59 UK time. Programme-only date." },
  { title: "Europubhealth+ — European Master in Public Health (Erasmus Mundus) — scholarship deadline 8 January 2027, 13:00 CET, January round only (Multiple countries (Erasmus+))", url: "https://www.europubhealth.org/application-procedure/", source: "europubhealth.org", category: "scholarship", note: "OPEN (checked 30 Dec 2026): Europubhealth+ scholarship deadline 8 Jan 2027, 13:00 CET, January round only; self-funded 24 Mar 2027, 13:00 CET (results mid-May), no scholarship in March. eMundus, whole application in English, documents uploaded; language proof mandatory. Interview 18 Feb 2027 (15 min, 08:00–20:00 CET, no slot change); January results mid-March. Funding limited, no guarantee. Programme-only date." },
  { title: "GLOCAL — Global Markets, Local Creativities (Erasmus Mundus) — scholarship deadline 14 January 2027, 13:00 UK time (Multiple countries (Erasmus+))", url: "https://globallocal-erasmusmundus.eu/how-to-apply/", source: "globallocal-erasmusmundus.eu", category: "scholarship", note: "OPEN (checked 30 Dec 2026): GLOCAL scholarship applications (all tracks) close 14 January 2027, 13:00 UK time; results April 2027. Apply only through the University of Glasgow online system — email applications/documents are not accepted. Choose only 1 study track and specify it; Track H is not recruiting for 2027. All documents at initial submission, no resubmission: Scholarship/Self-Funding form, CV (Europass preferred), 2 signed references on headed paper dated within 24 months (at least 1 academic, official email only), transcripts + degree certificates with official English translation where applicable, English proof by the deadline, colour passport photo-page scan, personal statement max 1200 words. Self-funded: Tracks A,B,C,E,F,G EU/International 8 July 2027 23:59 UK, Home/RUK 24 August 2027 23:59 UK; Track D also 14 January 2027 13:00 UK; Track I 14 June 2027 13:00 UK. Applying fee: exact fee not confirmed here — check official programme page before paying. Programme-only date; Erasmus Mundus has no single deadline." },
  { title: "Euroculture 2027–2029 (Erasmus Mundus) — scholarship complete application by 15 January 2027 (Multiple countries (Erasmus+))", url: "https://euroculture.wsmip.uj.edu.pl/admissions", source: "euroculture.wsmip.uj.edu.pl", category: "scholarship", note: "OPEN (checked 30 Dec 2026): Euroculture 2027–2029 scholarship complete application by 15 January 2027 — no closing time stated officially, submit a day early. Applications open since 15 October 2026, 7 European partner universities. Scholarship: €1,400/month for 24 months (total €33,600), full tuition waiver, health insurance; no separate scholarship form — everything through the Euroculture Online Application Tool. Scholarship applicants' Bachelor's must be complete by 15 January 2027 with official proof; self-funded may apply before graduating if studies complete before start. Self-funded recommended: non-EU/EEA passport 1 May 2027, EU/EEA 1 June 2027, rolling evaluation from end March 2027. 2 referees (at least 1 academic) get a direct questionnaire, 2 working weeks; shortlisted interview possible; results expected end March 2027. Applying fee: exact fee not confirmed here — check official page. Programme-only date." },
  { title: "GEM — Geo-information and Earth Observation (Erasmus Mundus) — deadline 15 January 2027, 23:59 CET, no application fee (Multiple countries (Erasmus+))", url: "https://www.gem-msc.eu/apply-to-gem/", source: "gem-msc.eu", category: "scholarship", note: "OPEN (checked 30 Dec 2026): GEM deadline 15 January 2027, 23:59 CET, portal open since 1 October 2026; NO application fee and no separate scholarship application — a complete application is automatically considered. Only 1 of 4 tracks (Geospatial Planner/Analyst/Developer/Modeller), no change after admission. Requirements are strict and meeting the minimum does not guarantee admission. English test completed before the deadline, late results not accepted. CV on official GEM template, max 2 pages or possibly inadmissible; First/Second Upper Bachelor's, transcript, certified English translations where applicable, valid passport copy, financial-plan info in euros (no separate proof-of-funds upload). Interview: about top 25 per track invited in February, interviews Feb–March; only interview-completers stay scholarship-eligible. Results 31 March 2027, tuition payment by 1 May 2027, certified graduation documents by 31 July 2027; max 8 enrol per track. Programme-only date." },
  { title: "CLMCE — Children’s Literature, Media and Cultural Entrepreneurship (Erasmus Mundus) — scholarship deadline 22 January 2027, 13:00 UK time (Multiple countries (Erasmus+))", url: "https://www.gla.ac.uk/postgraduate/erasmusmundus/clmce/howtoapply/", source: "gla.ac.uk", category: "scholarship", note: "OPEN — UPDATED (checked 30 Dec 2026): CLMCE scholarship deadline 22 January 2027, 13:00 UK time • Fee: application fee not stated on official pages — check official portal • Link: https://www.gla.ac.uk/postgraduate/erasmusmundus/clmce/howtoapply/ • Scholarship: all tuition + complete travel insurance + €1,400/month × 24 months (max €33,600), or 3 × €1,000 advances deducted leaving €1,275/month; up to 90 scholarships over 4 editions (2027–2029 edition 4), max 6 per nationality for regular scholarships; previous EMJM holders ineligible • Apply: Glasgow online only, 42 days once started; all documents incl. English certificate at initial submission, no resubmission — 'holding for documents' = not considered; final-year conditional until final degree • Self-funded: EU/International 8 July 2027 23:59 UK, UK 24 August 2027 23:59 UK, no scholarship in that round • Outcome April 2027 • Scholarship details: https://www.gla.ac.uk/postgraduate/erasmusmundus/clmce/scholarships • Programme-only date." },
  { title: "FIPDes — Food Innovation and Product Design (Erasmus Mundus) — first-round online application before 25 January 2027, 14:00 CET (Multiple countries (Erasmus+))", url: "https://www.fipdes.eu/?FIPDes-application-Calendar-Deadlines", source: "fipdes.eu", category: "scholarship", note: "OPEN — UPDATED (checked 30 Dec 2026): FIPDes first-round online application before 25 January 2027, 14:00 CET (18:00 PKT) • Fee: application fee not stated on official pages — check official portal • Link: https://www.fipdes.eu/applications/application-procedure • Scholarship: first round only (second round none); participation costs covered + €1,400/month up to 24 months (max €33,600); self-funded non-EU €10,000/year, EU €5,000/year; 4 cohorts from 2027–2029, up to 30 students • Apply: AgroParisTech online tool, select 'FIPDes' after email verification, scholarship request in same application; must VALIDATE (last step), incomplete not considered, no post/email documents; referees upload own letters • English B2: IELTS Academic 6.5 / TOEFL iBT 90 / MOI and official alternatives • Results April 2027 at the latest • Calendar: https://www.fipdes.eu/?FIPDes-application-Calendar-Deadlines • Scholarships: https://www.fipdes.eu/?Scholarships-160 • Programme-only date." },
  { title: "EPOG-JM — Economic Policies for the Global Bifurcation (Erasmus Mundus) — deadline 27 January 2027, 13:00 Paris time (Multiple countries (Erasmus+))", url: "https://www.epog.eu/admission-and-scholarships/admission/", source: "epog.eu", category: "scholarship", note: "OPEN — UPDATED (checked 31 Dec 2026): EPOG-JM 2-year 2027–2029 deadline 27 January 2027, 13:00 Paris time (17:00 PKT); platform opened October 2026; one application for admission + Erasmus Mundus scholarship • Fee: application fee not stated on official pages — check official portal • Link: https://www.epog.eu/admission-and-scholarships/admission/ • Warning: separate 1-year EPOG is CLOSED (opening expected March/April) — choose the correct 2-year EPOG-JM campaign, do not confuse the two • Scholarship: tuition covered incl. health + accident insurance + €1,400/month both academic years; all nationalities, previous EMJM holders ineligible, no other EU grant, max 10% same nationality among scholarship-selected (top-up targeted regions exempt) • Self-funded tuition waived to €1,000/year if personal income during studies below €26,400/year (parents' support/savings excluded) • Documents in form Attachments section, never by email; start 2 recommendation letters early • Graduation cut-off differs between official admission page (31 July, degree copies by 31 August) and FAQ (31 August) — confirm officially • Interviews March 2027, results end of March 2027 • Scholarships: https://www.epog.eu/admission-and-scholarships/scholarships • Tuition: https://www.epog.eu/admission-and-scholarships/tuition-fees/ • Programme-only date." },
  { title: "GLODEP — Global Development Policy (Erasmus Mundus) — 1st scholarship call to 31 January 2027 (Multiple countries (Erasmus+))", url: "https://glodep.eu/admission/criteria-and-requirements/", source: "glodep.eu", category: "scholarship", note: "OPEN — UPDATED (checked 31 Dec 2026): GLODEP intake 2027/2029 1st call 5 November 2026 – 31 January 2027 for EMJM/GLODEP scholarship seekers — no closing time stated officially, submit before the last day (system can slow down) • Fee: check official portal for exact fee — pay before your call deadline; submitted AND paid before deadline or invalid/ineligible, generic 'payment before 15 March 2027' does not extend the scholarship call • Link: https://glodep.eu/admission/criteria-and-requirements/ • 2nd call 1 February – 15 March 2027 (FAQ 23:59 CET) self-paid only — scholarship seekers must not wait • Follow GLODEP page deadlines, not application-system overall deadlines • Eligibility: relevant degree, min 60 ECTS economics in bachelor, grades German 2.5/5 / French 13/20 / GPA 2.7/4, English C1 (IELTS 7.0, TOEFL iBT 95, paper TOEFL 577, Cambridge First A/173, TOEIC 945, MOI, native declaration); approx 750 applications, average 25 students/intake • 6 PDF documents in English (diploma excepted), Europass CV max 3 pages, motivation max 500 words, passport valid to Sept 2029; no hard copies, no changes after submit, email documents not considered • EMJM: tuition €4,200/year to consortium + €1,400/month + health insurance; GLODEP scholarship: tuition waiver + health insurance; self-paid €4,200/year by end September • Admission results March 2nd half, interviews April 1st half, scholarship April 2nd half; start mid-September 2027 • Fees: https://glodep.eu/admission/fees-and-funding/ • FAQ: https://glodep.eu/faq/ • Programme-only date." },
    { title: "Stipendium Hungaricum 2027/28 — both portals close 1 Feb 2027: HEC 16:00 PKT, Tempus 14:00 CET (Hungary)", url: "https://stipendiumhungaricum.hu/news/application-deadline-extended-to-1-february-2027-important-updates-for-applicants/", source: "stipendiumhungaricum.hu", category: "scholarship", note: "OPEN — CONFIRMED (HEC announcement 23 Dec 2026; Tempus news 22 Dec 2026): both portals close 1 February 2027 (HEC 16:00 PKT; Tempus 14:00 CET). 15 January 2027 was the original date — extended to 1 February 2027. BOTH portals mandatory (scholarship.hec.gov.pk and apply.stipendiumhungaricum.hu); HAT/USAT minimum 50% mandatory (HAT validity 2 years, USAT 1 year). Finish both well before 1 February." },
  { title: "Chinese Government Scholarship (CSC) 2027-28 via HEC — 61 seats for Pakistan, HEC portal deadline 5 January 2027, 4:00 PM Pakistan time (China)", url: "https://www.hec.gov.pk/english/HECAnnouncements/Pages/cgs.aspx", source: "hec.gov.pk", category: "scholarship", note: "OPEN — RE-VERIFIED, no date change (last checked 31 Dec 2026): Chinese Government Scholarship 2027–28, academic year 2027 — HEC is the nominating agency, 61 seats for Pakistani students (25 Bachelors, 21 Masters, 15 PhD). Apply on BOTH portals: HEC scholarship portal (scholarship.hec.gov.pk) AND campuschina.org (Type A) — one portal alone is not complete. Only applications marked SUBMITTED on the HEC scholarship portal are considered; SAVED ones are not. HEC portal deadline Tuesday 5 January 2027, 4:00 PM Pakistan Standard Time. Recheck the official HEC page yourself before submitting." },
    { title: "France Excellence Eiffel Scholarship 2027 — 6 January 2027 is institution-only, NOT the student deadline (France)", url: "https://www.campusfrance.org/en/actu/call-for-france-excellence-eiffel-applications-2027", source: "campusfrance.org", category: "scholarship", note: "OPEN — RE-VERIFIED, no date change (checked 31 Dec 2026, official Campus France call page): headline says open until 8 January 2027, body says 6 January 2027 and exclusively for French higher education institutions — applications must be submitted solely by the institutions, a student cannot apply directly. 6 JANUARY 2027 IS NOT YOUR DEADLINE: it is the institution's date to send the file to Campus France (treat 6 January as the safe institution date). Your real deadline is your French institution's earlier internal deadline, and many may already have passed in November–December 2026 — contact its International Relations office immediately and confirm your internal deadline — many internal deadlines may already have passed, so check today whether nomination is still possible. Results from 12 April 2027. Monthly allowance €1,200 Master / €2,000 doctoral from 1 January 2026; tuition/fees are NOT paid by Eiffel; funded study must begin 1 September–30 November 2027 and cannot be postponed." },
  { title: "ADB-Japan Scholarship (ADB-JSP) — deadline depends on the designated institution (Japan + Asia-Pacific)", url: "https://www.adb.org/work-with-us/careers/japan-scholarship-program/institutions", source: "adb.org", category: "scholarship", note: "OPEN via designated institutions (checked 26 Dec 2026): NO single ADB deadline — each institution sets its own (official ADB list examples: early January, November, early April), so check your exact institution on this official list and apply to the institution, not ADB. Example only: Ritsumeikan APU (ADB list: September intake / January) — its official 2027 handbook confirms 8 January 2027, 23:59 Japan time, no extension; that date is APU-only." },
    { title: "Gates Cambridge Scholarship 2027/8 entry — course-dependent deadline, 6 January 2027 is NOT for every course (United Kingdom)", url: "https://www.gatescambridge.org/apply/timeline/", source: "gatescambridge.org", category: "scholarship", note: "Course-dependent (checked 27 Dec 2026, official timeline): usually either Tuesday 8 December 2026 or Wednesday 6 January 2027, 23:59 UK time, according to your course's Course Funding Deadline in the Cambridge Course Directory. 6 January is NOT a universal deadline — many courses had the 8 December 2026 deadline and that date has passed. Check your exact course in the Course Directory; if the Course Application Deadline is earlier than the funding deadline, your whole application including funding sections and references must be complete by that earlier date." },
  { title: "Australia Awards Scholarship (Pakistan) — CLOSED 30 April 2026, next intake not yet announced (Australia)", url: "https://www.dfat.gov.au/people-to-people/australia-awards/australia-awards-scholarships-opening-and-closing-dates", source: "dfat.gov.au", category: "scholarship", note: "CLOSED (checked 27 Dec 2026, official DFAT opening/closing page): study-commencing-2027 intake for Pakistan opened 1 Feb 2026 09:00 AEDT and closed 30 Apr 2026 14:00 AEST. Next (2028) intake dates are NOT yet announced on the official page — do not guess a February 2027 reopening and do not pay anyone promising a place while closed." },
  { title: "Fulbright Degree Program 2027 (USEFP, Pakistan) — CLOSED, deadline was 1 April 2026 (United States)", url: "https://www.usefp.org/scholarships/fulbright-degree.cfm", source: "usefp.org", category: "scholarship", note: "CLOSED (checked 27 Dec 2026, official USEFP page: current status Closed): the 2027 Fulbright Degree deadline was 1 Apr 2026. Next cycle is not yet announced — no guessed date; Pakistanis apply only through USEFP, online, themselves, never through an agent." },
  { title: "Chevening Scholarship (Pakistan) — CLOSED for 2027-2028, next round not announced (United Kingdom)", url: "https://www.chevening.org/scholarship/pakistan/", source: "chevening.org", category: "scholarship", note: "CLOSED (re-checked 28 Dec 2026, official Chevening Pakistan page): applications for 2027-2028 Chevening Scholarships are closed and the next round opening date is not announced — no opening month is confirmed, do not trust any rumoured date or pay anyone promising a place now. Prepare leadership essays, references and 3 UK course choices meanwhile; apply yourself only on chevening.org when it opens." },
  { title: "Romania Government (MFA) Scholarship — CLOSED, 2027-2028 not yet announced (Romania)", url: "https://studyinromania.gov.ro/mfa_2026-2027", source: "studyinromania.gov.ro", category: "scholarship", note: "CLOSED (checked 27 Dec 2026, official Study in Romania MFA page + mae.ro): the 2026-2027 cycle ran 16 Feb–31 Mar 2026, results around 15 Jul 2026; 2027-2028 is not yet announced. Non-EU citizens only, online only via the Study in Romania platform, medicine/dental/pharmacy are NOT awarded, documents must be apostilled/authenticated." },
  { title: "Brunei BDGS Scholarship — CLOSED 15 February 2026, next cycle not announced (Brunei)", url: "https://www.mfa.gov.bn/pages/ONLINE-BDGS.aspx", source: "mfa.gov.bn", category: "scholarship", note: "CLOSED (checked 24 Dec 2026): official MFA Brunei page still shows the 2026/2027 session with closing date 15 February 2026; no 2027/2028 announcement found on the official page. Do not apply and do not pay anyone who says BDGS is open now — wait for a new announcement on this official page." },
  { title: "Joint Japan/World Bank Graduate Scholarship (JJ/WBGSP) 2027 — admission first (World Bank)", url: "https://www.worldbank.org/en/programs/scholarships/jj-wbgsp", source: "worldbank.org", category: "scholarship", note: "UPCOMING (re-verified 27 Dec 2026, unchanged): Window #1 18 January–26 February 2027, Window #2 29 March–21 May 2027; only for 44 Participating Master's Programs in 24 universities. Pakistan is on the official 2027 eligible-countries list. ADMISSION FIRST: the application-form link is sent only to candidates admitted unconditionally (except finance) to a participating programme AND shortlisted by that university — you cannot apply to the World Bank directly; never pay an agent for a form/link." },
  { title: "Global Korea Scholarship (GKS) Graduate 2027 — UPCOMING, not yet open (South Korea)", url: "https://www.studyinkorea.go.kr/ko/plan/scholarship.do", source: "studyinkorea.go.kr", category: "scholarship", note: "UPCOMING / not yet open as of 27 Dec 2026 (official Study in Korea schedule table): guidelines posted in February, announcement expected February, application submission February–March (Embassy Track via Korean Embassy / University Track direct), screening April–June, final results June. Exact 2027 dates/deadline per embassy/university to be confirmed when announced — no exact deadline or Pakistan quota published yet. Apply only via the official embassy/university route, no agent fee." },
  { title: "MEXT Teacher Training Scholarship 2027 — Pakistan deadline 22 January 2027 (Japan)", url: "https://www.pk.emb-japan.go.jp/itpr_en/MEXT_Teachers_Training.html", source: "pk.emb-japan.go.jp", category: "scholarship", note: "OPEN (checked 29 Dec 2026): MEXT Teacher Training 2027 for Pakistan's serving school teachers ONLY — last date 22 January 2027, no closing hour published (post early). Non-degree 18-month training, NOT Bachelor/Master/PhD: MEXT Research (Master/PhD) 2027 is CLOSED (last date was 26 May 2026). 5+ years primary/secondary or teacher-training-school teaching (university faculty not eligible), born on or after 2 April 1992. Post to Embassy of Japan, Islamabad (or Consulate General, Karachi for Karachi test/interview); never pay an agent." },
  { title: "Türkiye Scholarships–IsDB Joint 2027 — applications 10 Jan–20 Feb 2027; PAKISTAN = PhD high-technology ONLY, not Bachelor/Master (Turkey (Türkiye))", url: "https://turkiyeburslari.gov.tr/news/ytb-islamic-development-bank-isdb-joint-scholarship-program-2027-applicaiton-period-128", source: "turkiyeburslari.gov.tr", category: "scholarship", note: "UPCOMING (checked 28 Dec 2026): Türkiye Scholarships–IsDB Joint 2027 applications 10 January–20 February 2027, only through the official website (select Yes under Joint Scholarship Programs). PAKISTAN = PhD HIGH-TECHNOLOGY ONLY — not Bachelor/Master: Pakistan is only in the PhD Merit/High Technology list, not the Associate, Bachelor's or Master's lists. The general Türkiye 2027 call is separate." },
  { title: "DAAD scholarship database — Germany (check Pakistan eligibility)", url: "https://www2.daad.de/deutschland/stipendium/datenbank/en/21148-scholarship-database?detail=50076777", source: "daad.de", category: "scholarship", note: "Official DAAD programme page. Set country of origin to Pakistan in the DAAD database before planning." },
  { title: "UK Health and Care Worker visa — official rules", url: "https://www.gov.uk/health-care-worker-visa/print", source: "gov.uk", category: "job", note: "Official UK Health and Care Worker visa rules, salary and sponsorship." },
  { title: "UK Standard Visitor visa — official rules and fee", url: "https://www.gov.uk/standard-visitor", source: "gov.uk", category: "visa", note: "Official UK Standard Visitor visa rules and fee." },
  { title: "Visa Application Fees — Pakistan (UK Home Office)", url: "https://visa-fees.homeoffice.gov.uk/y/pakistan/pkr/visit/all", source: "visa-fees.homeoffice.gov.uk", category: "visa", note: "Official UK visa fees for applications in Pakistan, in PKR." },
  { title: "Australia Visitor visa (subclass 600) — official rules", url: "https://immi.homeaffairs.gov.au/visas/getting-a-visa/visa-listing/visitor-600", source: "immi.homeaffairs.gov.au", category: "visa", note: "Official Australian Visitor visa rules and charge." },
  { title: "BEOE — how to get emigrant protection (Pakistan)", url: "https://beoe.gov.pk/how-to-get-emigrants-protection", source: "beoe.gov.pk", category: "job", note: "Official Bureau of Emigration and Overseas Employment protector guidance." },
  { title: "Germany Opportunity Card (Chancenkarte) — official points and funds", url: "https://www.make-it-in-germany.com/en/visa-recognition/opportunity-card", source: "make-it-in-germany.com", category: "job", note: "Official Chancenkarte points, funds and application rules." },
  { title: "Romania Work — D/AM1 highly qualified / D/AM2 shortage-list, employer/agency files on WorkinRomania (Romania)", url: "https://workinromania.gov.ro/workinro/default/vize-si-sedere?lang=en", source: "workinromania.gov.ro", category: "job", note: "NEW dedicated route (checked 31 Dec 2026, official WorkinRomania page): D/AM1 highly qualified (job 6+ months, salary floor = average gross wage RON 9,192/month in 2026; 2027 RON 9,649 not in force without published-law confirmation) and D/AM2 permanent/seasonal only for the 372-occupation shortage list inside the quota (2026: 90,000; 2027: 80,000 draft only, not adopted). Minimum wage RON 4,325/month from 1 July 2026, same on 1 January 2027. The employer/authorised agency files the single application — the worker does not file directly; aviz de muncă ended 27 April 2026. Exact fee: check official portal. Salary is pay to you, not a fee; never pay for a quota slot." },
  { title: "Croatia Work — stay and work permit (HZZ labour-market test) / EU Blue Card (Croatia)", url: "https://mup.gov.hr/aliens-281621/stay-and-work/281663", source: "mup.gov.hr", category: "job", note: "NEW dedicated route (checked 31 Dec 2026, official Ministry of the Interior page): ordinary stay and work permit usually needs the HZZ labour-market test; minimum wage €1,050/month in 2026 rising to €1,130/month from 1 January 2027 (night/Sunday/overtime excluded, sector agreement may set higher). EU Blue Card: no test, contract 6+ months, €3,024/month dated 2026 reference (€2,419.20 recent qualification), no invented 2027 figure. Fees exact: €74.32 permit + €31.85 biometric (€59.73 accelerated) + €9.29 issuance. Salary is pay to you, not a fee." },
  { title: "Lithuania Work — temporary residence for work (2027 quota 25,500) / EU Blue Card outside quota (Lithuania)", url: "https://home-affairs.ec.europa.eu/policies/migration-and-asylum/eu-immigration-portal/eu-blue-card/eu-blue-card-lithuania_en", source: "home-affairs.ec.europa.eu", category: "job", note: "NEW dedicated route (checked 31 Dec 2026, EU Immigration Portal): ordinary route inside the 2027 quota of 25,500 (2026 exhausted September 2026) needs matching qualification OR 1 year experience in last 3 years OR pay €2,411.40/month; minimum wage €1,245/month from 1 January 2027 alone does not pass the tests. EU Blue Card outside quota: contract 6+ months, €3,617.10/month (shortage €2,893.68/month), May 2026 average figures changing spring 2027; Blue Card fee €160 exact on the portal page, ordinary-route fee check official MIGRIS. Salary is pay to you, not a fee; never pay for a quota place." },
  { title: "Bulgaria Work \u2014 Single Permit (labour-market test, 20%/35% quota) / EU Blue Card 1.5x average (Bulgaria)", url: "https://home-affairs.ec.europa.eu/policies/migration-and-asylum/eu-immigration-portal/employed-worker-bulgaria_en", source: "home-affairs.ec.europa.eu", category: "job", note: "NEW dedicated route (checked 31 Dec 2026, EU Immigration Portal): minimum wage \u20ac620.20/month to \u20ac660/month on 1 January 2027. Single Permit employer-led, labour-market test, headcount quota 20% of average headcount (35% SME), up to 3 years. EU Blue Card outside quota, contract 6+ months, salary at least 1.5x national average \u2014 formula, about \u20ac2,120/month December 2026 estimate, not a fixed 2027 figure; Blue Card fee \u20ac55 exact, Single Permit fee check official. Salary is pay to you, not a fee; never pay for a quota place." },
  { title: "Estonia Work \u2014 residence permit for employment \u20ac2,092 floor / EU Blue Card \u20ac3,138 (Estonia)", url: "https://www.politsei.ee/en/instructions/residence-permit-for-employment", source: "politsei.ee", category: "job", note: "NEW dedicated route (checked 31 Dec 2026, official Police and Border Guard Board): ordinary floor \u20ac2,092/month for applications 5 March 2026 to March 2027, resets March 2027. EU Blue Card outside quota, contract 6+ months, \u20ac3,138/month (listed occupations \u20ac2,594/month). Shortage route from 1 January 2027 at 0.8x \u20ac1,674/month, cap 2,569, listed industries \u2014 cap/list draft/proposed, not settled, check official final. Minimum wage separate from permit rule. Fee \u20ac250/\u20ac280 exact. Salary is pay to you, not a fee; never pay for a quota/cap place." },
  { title: "Slovakia Work \u2014 temporary residence for employment / EU Blue Card 1.2x previous-year average (Slovakia)", url: "https://mic.iom.sk/en/residence/temporary-residence/983-temporary-residence-employment.html", source: "mic.iom.sk", category: "job", note: "NEW dedicated Work route (checked 31 Dec 2026, IOM Migration Information Centre; Slovakia Study NSP separate): minimum wage \u20ac915/month to \u20ac972/month in 2027. EU Blue Card 1.2x previous-year average (recent graduate 1.0x), contract 6+ months, card up to 5 years, fee \u20ac250 exact; 2026 floor \u20ac1,944 (graduate \u20ac1,620), 2027 interim \u20ac1,994.40 (graduate \u20ac1,662) not confirmed final. Yearly maximum on ordinary confirmations may be set from 1 January 2027; none published, Blue Card outside cap. Salary is pay to you, not a fee; never pay for a confirmation place." },
  { title: "Cyprus Work \u2014 general permit / BFU highly-paid \u20ac2,500 / EU Blue Card three sectors only (Cyprus)", url: "https://www.gov.cy/mip-md/en/documents/remunerated-employment-single-permit-gen/", source: "gov.cy", category: "job", note: "NEW dedicated route (checked 31 Dec 2026, Cyprus Migration Department): Republic of Cyprus only \u2014 north not covered, Cyprus is not in Schengen. Minimum wage \u20ac979/month on hiring, \u20ac1,088/month after 6 months. General permit employer-led with labour-market test, fees \u20ac120/\u20ac130/\u20ac70 exact. BFU highly-paid \u20ac2,500/month, contract 2+ years, no labour test; \u20ac2,000 grace ended 31 December 2026. EU Blue Card only ICT/pharmaceutical research/maritime (not captains/crew), other sectors quota zero, \u20ac43,632/year decree-set, contract 6+ months, decision 90 days. Salary is pay to you, not a fee; never pay for a quota-zero sector place." },
  { title: "Latvia Work \u2014 temporary residence for employment (up to 1 year) / EU Blue Card \u20ac2,723 (Latvia)", url: "https://www.pmlp.gov.lv/en/employment-foreigners", source: "pmlp.gov.lv", category: "job", note: "NEW dedicated route (checked 31 Dec 2026, OCMA/PMLP): minimum wage \u20ac780/month is not the permit floor. Ordinary permit up to 1 year with NVA vacancy test, sector pay rule at least \u20ac1,815/month where it applies; fees \u20ac160/\u20ac280/\u20ac560 exact. EU Blue Card 2 years, \u20ac2,723/month (shortage \u20ac2,178/month) from 1 April 2026 resetting every 1 April, no NVA opinion, no invented 2027 figure; fees \u20ac160/\u20ac280 exact. Confirm the competent Latvian mission for your residence officially before paying/travelling. Salary is pay to you, not a fee." },
  { title: "Slovenia Work \u2014 single permit (ESS consent) / EU Blue Card at average salary (Slovenia)", url: "https://infotujci.si/en/vsebina/drzavljani-izven-eu/temporary-residence-permit/based-on-employment/enotno-dovoljenje-za-prebivanje-in-delo-drzavljanov-tretjih-drzav/", source: "infotujci.si", category: "job", note: "NEW dedicated route (checked 31 Dec 2026, Infotujci): employer with a named job/contract first \u2014 no contract, no permit. Single permit first up to 2 years, renewal up to 3 years, ESS consent mandatory, labour test normally; shortage-exemption decree ran to 31 December 2026, not current for 2027 until renewal confirmed. Minimum wage \u20ac1,481.88/month in 2026, no invented 2027 figure. EU Blue Card at the average gross salary itself, about \u20ac2,536/month dated 2025 average, contract 6+ months, ESS check applies. Fees \u20ac70/\u20ac102 + card \u20ac15.47 exact. Salary is pay to you, not a fee." },
];

function updatesFeed(checkedAt: number | null) {
  const fetchedAt = new Date(checkedAt ?? Date.now()).toISOString();
  const nowLocal = new Date();
  const todayIso = `${nowLocal.getFullYear()}-${String(nowLocal.getMonth() + 1).padStart(2, "0")}-${String(nowLocal.getDate()).padStart(2, "0")}`;
  return WATCHLIST.map((w, i) => {
    /* Cutoff-aware, same as the server feed (1 Jan 2027 timezone
       fix): where the official page states an exact time/zone the
       explicit latest stated cutoff instant decides in absolute
       time — never the viewer's local calendar date, so PlantHealth
       does not close at local midnight east of Europe and does not
       stay open after 00:00 CET 1 Jan west of Europe. EMLE stays
       open to its European cutoff. Date-only entries keep the
       plain local-date rule. */
    const expired = w.openUntilAt
      ? nowLocal.getTime() >= Date.parse(w.openUntilAt)
      : !!w.openUntil && w.openUntil < todayIso;
    return {
    id: i + 1,
    // Auto-CLOSED in the title once the exact official cutoff
    // passes (1 Jan 2027 rule), same as the server feed.
    title: expired && !/\bCLOSED\b/.test(w.title)
      ? `${w.title} — CLOSED (do not apply or pay)` : w.title,
    snippet: `${expired ? "CLOSED — the verified official deadline has passed. Do not apply or pay. " : ""}${w.note} (GitHub Pages version: this official page is linked directly — open it for today's exact wording, fees and dates before you apply or pay.)`,
    url: w.url,
    source: w.source,
    category: w.category,
    status: expired ? "closed" : "current",
    fetchedAt,
    firstSeenAt: null,
    changedAt: null,
    publishedAt: null,
    changeNote: expired
      ? `The verified official deadline (${w.openUntil}) has passed, so this is now CLOSED. Do not apply or pay unless the official page announces a new cycle.`
      : "Standing official page, linked directly. Fees, dates and rules are final only on the official page itself.",
    };
  });
}
function refreshStatusShape(checkedAt: number | null) {
  const asOf = checkedAt ? new Date(checkedAt).toISOString() : null;
  return {
    key: "visa-updates",
    asOf,
    attemptedAt: asOf,
    running: false,
    late: false,
    runningUntil: null,
    error: null,
    items: {},
  };
}

/* ---------- universities (same public directory as the server) ---------- */
const UNIVERSITY_SOURCE_URL =
  "https://raw.githubusercontent.com/Hipo/university-domains-list/master/world_universities_and_domains.json";
const UNIVERSITY_REPO_URL = "https://github.com/Hipo/university-domains-list";
type UniversityRecord = DirectoryUniversity;
/* Search index built ONCE when the directory loads, by the shared
   university-search-core (31 Dec 2026) — the exact same code the
   server action runs, so name/short-name/close-spelling search and
   the hard country filter behave identically on the static copy. */
let universityCache: { records: UniversityRecord[]; index: PreparedUniversity[]; countries: string[]; fetchedAt: number } | null = null;

function asStringArray(v: unknown): string[] {
  if (!Array.isArray(v)) return [];
  return v.filter((x): x is string => typeof x === "string" && x.trim().length > 0).map((x) => x.trim());
}
async function loadUniversities(): Promise<{ records: UniversityRecord[]; index: PreparedUniversity[]; countries: string[]; fetchedAt: number; stale: boolean }> {
  const now = Date.now();
  if (universityCache && now - universityCache.fetchedAt < 24 * 3600 * 1000) {
    return { ...universityCache, stale: false };
  }
  try {
    const res = await fetch(UNIVERSITY_SOURCE_URL);
    if (!res.ok) throw new Error(`University directory source returned ${res.status}`);
    const raw: unknown = await res.json();
    if (!Array.isArray(raw)) throw new Error("University directory source was not a list");
    const seen = new Set<string>();
    const records: UniversityRecord[] = [];
    for (const item of raw) {
      if (!item || typeof item !== "object") continue;
      const r = item as Record<string, unknown>;
      const name = typeof r["name"] === "string" ? r["name"].trim() : "";
      const country = typeof r["country"] === "string" ? r["country"].trim() : "";
      if (!name || !country) continue;
      const domains = asStringArray(r["domains"]).slice(0, 4);
      const webPages = asStringArray(r["web_pages"]).slice(0, 3);
      const key = `${name.toLowerCase()}|${country.toLowerCase()}|${domains[0] ?? webPages[0] ?? ""}`;
      if (seen.has(key)) continue;
      seen.add(key);
      records.push({
        name: name.slice(0, 200),
        country: country.slice(0, 100),
        alphaTwoCode: typeof r["alpha_two_code"] === "string" ? r["alpha_two_code"].trim().slice(0, 4) : "",
        stateProvince: typeof r["state-province"] === "string" ? r["state-province"].trim().slice(0, 120) : "",
        domains,
        webPages,
      });
    }
    if (records.length < 1000) throw new Error("University directory source returned too few records");
    const countries = [...new Set(records.map((r) => r.country))].sort((a, b) => a.localeCompare(b));
    records.sort((a, b) => a.country.localeCompare(b.country) || a.name.localeCompare(b.name));
    const index = prepareUniversityIndex(records);
    universityCache = { records, index, countries, fetchedAt: now };
    return { ...universityCache, stale: false };
  } catch (e) {
    if (universityCache) return { ...universityCache, stale: true };
    throw e instanceof Error ? e : new Error("University directory could not be loaded. Please try again.");
  }
}

/* ---------- action handlers ---------- */
type Args = Record<string, unknown>;
const str = (v: unknown): string => (typeof v === "string" ? v : "");
const num = (v: unknown): number => (typeof v === "number" && Number.isFinite(v) ? v : 0);
const optStr = (v: unknown): string | undefined => (typeof v === "string" && v ? v : undefined);
const nullStr = (v: unknown): string | null => (typeof v === "string" && v ? v : null);

export async function runLocalAction(action: string, args: Args): Promise<unknown> {
  const store = loadStore();
  switch (action) {
    case "getDashboard": {
      /* Privacy partition: only the current owner's device rows.
         Guest sees guest rows; a signed-in account sees only its own
         device rows (server rows merge in actionFetch); an
         unidentifiable token sees no personal rows at all. Another
         account's rows on this phone are never returned. */
      const ownerKey = await resolveOwnerKey(store, args);
      const mine = <T extends OwnedRow>(rows: T[]): T[] =>
        ownerKey === null ? [] : rows.filter((r) => isVisibleTo(r, ownerKey));
      const profile = ownerKey === null ? undefined : profileFor(store, ownerKey);
      const vaultCiphertext = ownerKey === null ? "" : vaultFor(store, ownerKey);
      return {
        applications: mine(store.applications)
          .slice()
          .sort((a, b) => b.updatedAt - a.updatedAt)
          .map((a) => ({
            id: a.id, nationality: a.nationality, residence: a.residence,
            destination: a.destination, purpose: a.purpose, profileJson: a.profileJson,
            readinessScore: a.readinessScore, stage: a.stage, targetDate: a.targetDate,
            appointmentDate: a.appointmentDate, notes: a.notes,
            createdAt: new Date(a.createdAt).toISOString(),
            updatedAt: new Date(a.updatedAt).toISOString(),
            checklist: a.checklist.map((c) => ({ id: c.id, label: c.label, detail: c.detail, done: c.done })),
          })),
        updates: updatesFeed(store.updatesCheckedAt),
        status: refreshStatusShape(store.updatesCheckedAt),
        profileJson: profile?.profileJson ?? "{}",
        cvJson: profile?.cvJson ?? "{}",
        saved: mine(store.saved).slice().reverse()
          .map((x) => ({ id: x.id, kind: x.kind, refId: x.refId, title: x.title, deadline: x.deadline })),
        fileItems: mine(store.fileItems)
          .map((x) => ({ id: x.id, name: x.name, category: x.category, status: x.status, expiryDate: x.expiryDate, note: x.note })),
        scamChecks: mine(store.scamChecks).slice().reverse().slice(0, 20)
          .map((x) => ({ id: x.id, title: x.title, verdict: x.verdict, createdAt: new Date(x.createdAt).toISOString() })),
        vaultCiphertext,
        guideCards: [],
        authenticated: ownerKey !== null && ownerKey !== GUEST_OWNER,
        accountId: ownerKey?.startsWith("local:") ? accountIdForOwner(ownerKey) : null,
      };
    }
    case "refreshVisaUpdates": {
      store.updatesCheckedAt = Date.now();
      saveStore(store);
      return { status: refreshStatusShape(store.updatesCheckedAt) };
    }
    case "createApplication": {
      const ownerKey = await requireOwnerKey(store, args);
      const checklistRaw = Array.isArray(args["checklist"]) ? args["checklist"] : [];
      const now = Date.now();
      const app: LocalApplication = {
        id: store.nextId++, accountId: accountIdForOwner(ownerKey), ownerKey,
        nationality: str(args["nationality"]), residence: str(args["residence"]),
        destination: str(args["destination"]), purpose: str(args["purpose"]),
        profileJson: str(args["profileJson"]), readinessScore: num(args["readinessScore"]),
        stage: "preparing", targetDate: null, appointmentDate: null, notes: "",
        createdAt: now, updatedAt: now,
        checklist: checklistRaw.map((c) => {
          const item = (c ?? {}) as Args;
          return { id: store.nextId++, label: str(item["label"]), detail: str(item["detail"]), done: false };
        }),
      };
      store.applications.push(app);
      saveStore(store);
      return { id: app.id };
    }
    case "updateApplication": {
      const ownerKey = await requireOwnerKey(store, args);
      const app = store.applications.find((a) => a.id === num(args["id"]) && isVisibleTo(a, ownerKey));
      if (!app) throw new Error("Yeh application is device par nahi mili. / This application was not found on this device.");
      app.stage = str(args["stage"]) || app.stage;
      app.targetDate = nullStr(args["targetDate"]);
      app.appointmentDate = nullStr(args["appointmentDate"]);
      app.notes = str(args["notes"]);
      app.updatedAt = Date.now();
      saveStore(store);
      return { ok: true };
    }
    case "toggleChecklistItem": {
      const ownerKey = await requireOwnerKey(store, args);
      let found = false;
      for (const app of store.applications.filter((a) => isVisibleTo(a, ownerKey))) {
        const item = app.checklist.find((c) => c.id === num(args["itemId"]));
        if (item) { item.done = args["done"] === true; found = true; }
      }
      if (!found) throw new Error("Yeh checklist item is device par nahi mila. / This checklist item was not found on this device.");
      saveStore(store);
      return { ok: true };
    }
    case "deleteApplication": {
      const ownerKey = await requireOwnerKey(store, args);
      const before = store.applications.length;
      store.applications = store.applications.filter(
        (a) => !(a.id === num(args["id"]) && isVisibleTo(a, ownerKey)));
      if (store.applications.length === before) {
        throw new Error("Yeh application is device par nahi mili. / This application was not found on this device.");
      }
      saveStore(store);
      return { ok: true };
    }
    case "saveProfile": {
      const ownerKey = await requireOwnerKey(store, args);
      store.profiles[ownerKey] = {
        profileJson: str(args["profileJson"]), cvJson: str(args["cvJson"]),
      };
      saveStore(store);
      return { ok: true };
    }
    case "toggleSaved": {
      const ownerKey = await requireOwnerKey(store, args);
      const kind = str(args["kind"]); const refId = str(args["refId"]);
      const idx = store.saved.findIndex(
        (x) => x.kind === kind && x.refId === refId && isVisibleTo(x, ownerKey));
      if (idx >= 0) {
        store.saved.splice(idx, 1);
        saveStore(store);
        return { saved: false };
      }
      store.saved.push({
        id: store.nextId++, accountId: accountIdForOwner(ownerKey), ownerKey, kind, refId,
        title: str(args["title"]), deadline: nullStr(args["deadline"]),
      });
      saveStore(store);
      return { saved: true };
    }
    case "addFileItem": {
      const ownerKey = await requireOwnerKey(store, args);
      const item = {
        id: store.nextId++, accountId: accountIdForOwner(ownerKey), ownerKey,
        name: str(args["name"]), category: str(args["category"]) || "Other",
        status: str(args["status"]) || "needed",
        expiryDate: nullStr(args["expiryDate"]), note: str(args["note"]),
      };
      store.fileItems.push(item);
      saveStore(store);
      return { id: item.id };
    }
    case "updateFileItem": {
      const ownerKey = await requireOwnerKey(store, args);
      const item = store.fileItems.find((x) => x.id === num(args["id"]) && isVisibleTo(x, ownerKey));
      if (!item) throw new Error("Yeh file item is device par nahi mila. / This file item was not found on this device.");
      item.status = str(args["status"]) || item.status;
      item.expiryDate = nullStr(args["expiryDate"]);
      if (typeof args["name"] === "string" && args["name"]) item.name = args["name"];
      if (typeof args["note"] === "string") item.note = args["note"];
      saveStore(store);
      return { ok: true };
    }
    case "deleteFileItem": {
      const ownerKey = await requireOwnerKey(store, args);
      const before = store.fileItems.length;
      store.fileItems = store.fileItems.filter(
        (x) => !(x.id === num(args["id"]) && isVisibleTo(x, ownerKey)));
      if (store.fileItems.length === before) {
        throw new Error("Yeh file item is device par nahi mila. / This file item was not found on this device.");
      }
      saveStore(store);
      return { ok: true };
    }
    case "saveScamCheck": {
      const ownerKey = await requireOwnerKey(store, args);
      const row = {
        id: store.nextId++, accountId: accountIdForOwner(ownerKey), ownerKey,
        title: str(args["title"]), verdict: str(args["verdict"]), createdAt: Date.now(),
      };
      store.scamChecks.push(row);
      saveStore(store);
      return { id: row.id };
    }
    case "saveVault": {
      const ownerKey = await requireOwnerKey(store, args);
      store.vaults[ownerKey] = str(args["ciphertext"]);
      saveStore(store);
      return { ok: true };
    }
    case "deleteAllMyData": {
      /* Explicit user action only, and ONLY the current owner's
         partition: another account's rows, profile, vault and
         account on this same device are never touched. A signed-in
         device-local account is removed with its data (mirrors the
         server); guest delete removes guest data only. */
      const ownerKey = await requireOwnerKey(store, args);
      const notMine = <T extends OwnedRow>(rows: T[]): T[] =>
        rows.filter((r) => rowOwnerKey(r) !== ownerKey);
      store.applications = notMine(store.applications);
      store.saved = notMine(store.saved);
      store.fileItems = notMine(store.fileItems);
      store.scamChecks = notMine(store.scamChecks);
      delete store.profiles[ownerKey];
      delete store.vaults[ownerKey];
      delete store.vaults[`claimed:${ownerKey}`];
      if (ownerKey === GUEST_OWNER) {
        delete store.profiles[String(GUEST_ACCOUNT_ID)];
        delete store.vaults[String(GUEST_ACCOUNT_ID)];
      }
      if (ownerKey.startsWith("local:")) {
        const accountId = accountIdForOwner(ownerKey);
        delete store.profiles[String(accountId)];
        delete store.vaults[String(accountId)];
        store.sessions = store.sessions.filter((s) => s.accountId !== accountId);
        store.accounts = store.accounts.filter((a) => a.id !== accountId);
      }
      deleteScopedKeysForOwner(ownerKey);
      if (ownerKey.startsWith("local:")) {
        /* Own interests + inbox read-state only; other local
           accounts' entries in the shared lists stay untouched. */
        const accountId = accountIdForOwner(ownerKey);
        try {
          const raw = localStorage.getItem("visa-interests-v1");
          const all = raw ? JSON.parse(raw) as Record<string, unknown>[] : [];
          localStorage.setItem("visa-interests-v1",
            JSON.stringify(all.filter((x) => x["accountId"] !== accountId)));
          const readsRaw = localStorage.getItem("visa-inbox-reads-v1");
          const reads = readsRaw ? JSON.parse(readsRaw) as Record<string, unknown> : {};
          delete reads[String(accountId)];
          localStorage.setItem("visa-inbox-reads-v1", JSON.stringify(reads));
        } catch { /* private mode */ }
      }
      if (ownerKey !== GUEST_OWNER) clearDeviceOwnerKey();
      saveStore(store);
      return { ok: true };
    }
    case "claimGuestDeviceData": {
      /* Internal (never a server action): after the server merge at
         login, claim pre-login guest rows into this account's
         partition so no later guest/account on this phone sees or
         re-merges them. Rows are kept, marked merged, hidden. */
      const ownerKey = str(args["deviceOwnerKey"]);
      if (!isValidOwnerKey(ownerKey) || ownerKey === GUEST_OWNER) {
        throw new Error("Account pehchan nahi mili — dobara login karein. / Account identity was not found — please sign in again.");
      }
      const claimed = claimGuestRows(store, ownerKey);
      saveStore(store);
      return { ok: true, ...claimed };
    }
    case "searchUniversities": {
      const data = await loadUniversities();
      const limit = Math.min(50, Math.max(1, num(args["limit"]) || 20));
      const offset = Math.max(0, num(args["offset"]));
      const { totalMatches, hits } = searchPreparedUniversities(
        data.index, str(args["query"]), str(args["country"]), limit, offset,
      );
      return {
        totalInstitutions: data.records.length,
        totalCountries: data.countries.length,
        totalMatches,
        countries: data.countries,
        sourceUrl: UNIVERSITY_SOURCE_URL,
        repoUrl: UNIVERSITY_REPO_URL,
        fetchedAt: new Date(data.fetchedAt).toISOString(),
        stale: data.stale,
        results: hits.map((h) => ({
          ...h.university, matchKind: h.matchKind, score: h.score,
        })),
      };
    }
    case "researchRelated": {
      // Static-host honesty: no live web search in the browser. Match the
      // system's own verified catalogue (official links only) instead and
      // say so in every snippet — nothing invented, nothing fake-live.
      const goal = str(args["goal"]);
      const field = str(args["field"]); const trade = str(args["trade"]);
      const education = str(args["education"]); const nationality = str(args["nationality"]);
      const destination = str(args["destination"]);
      const subject = (trade || field || "").toLowerCase();
      const dest = destination && destination.toLowerCase() !== "any" ? destination.toLowerCase() : "";
      const terms = subject.split(/[^a-z0-9]+/).filter((t) => t.length > 2);
      const matches = (text: string) => {
        const hay = text.toLowerCase();
        return terms.length === 0 || terms.some((t) => hay.includes(t));
      };
      const results: { title: string; snippet: string; url: string; source: string }[] = [];
      if (goal === "study") {
        for (const s of STUDY) {
          if (s.status === "discontinued" || s.status === "not-open-pakistan") continue;
          if (dest && !s.country.toLowerCase().includes(dest) && s.country !== "Global") continue;
          if (!matches(`${s.title} ${s.institution} ${s.subjects.join(" ")} ${(s.fieldTags ?? []).join(" ")} ${(s.medicalFields ?? []).join(" ")}`)) continue;
          results.push({
            title: s.title,
            snippet: `${s.institution} · ${s.country} · ${s.funding} · Deadline: ${s.deadlineNote} (from this system's verified catalogue, last checked ${s.lastChecked} — confirm on the official page before applying.)`,
            url: s.url, source: s.source,
          });
          if (results.length >= 8) break;
        }
      } else if (goal === "work") {
        for (const j of JOB_CHANNELS) {
          if (dest && !j.countries.some((c) => c.toLowerCase().includes(dest))) continue;
          if (!matches(`${j.title} ${j.trades.join(" ")} ${j.countries.join(" ")}`)) continue;
          results.push({
            title: j.title,
            snippet: `${j.countries.join(", ")} · ${j.salaryNote} (from this system's verified catalogue, last checked ${j.lastChecked} — confirm on the official page before applying.)`,
            url: j.url, source: j.source,
          });
          if (results.length >= 8) break;
        }
      } else {
        for (const w of WATCHLIST) {
          if (goal === "hajj" && w.category !== "hajj-umrah") continue;
          if (goal === "visit" && w.category !== "visa") continue;
          results.push({ title: w.title, snippet: w.note, url: w.url, source: w.source });
          if (results.length >= 8) break;
        }
      }
      const basedOn = [subject && subject !== "general" ? trade || field : "", education, nationality, destination]
        .filter(Boolean).join(" · ") || goal;
      return { searchedAt: new Date().toISOString(), basedOn, results };
    }
    /* ----- account ----- */
    case "getAccountStatus": {
      const accountId = await resolveAccountId(store, optStr(args["token"]));
      const account = accountId === null ? undefined : store.accounts.find((a) => a.id === accountId);
      return {
        hasAccount: !!account,
        authenticated: !!account,
        accountId: account?.id ?? null,
        provider: account?.provider ?? "",
        displayName: account?.displayName ?? "",
        emailMasked: account?.emailMasked ?? account?.gmailMasked ?? "",
        platformAvailable: false,
        isOwner: false,
        cnicMasked: account?.cnicMasked ?? "",
        mobileMasked: account?.mobileMasked ?? "",
        gmailMasked: account?.gmailMasked ?? "",
        gmailVerified: false,
        smsConfigured: false,
        googleConfigured: false, appleConfigured: false,
      };
    }
    case "createAccount": {
      const cnic = digitsOnly(str(args["cnic"]));
      if (cnic.length !== 13) throw new Error("CNIC 13 digits ka hona chahiye (masalan 35202-1234567-1). / CNIC must be 13 digits.");
      const mobile = normalizeMobile(str(args["mobile"]));
      if (!/^03\d{9}$/.test(mobile)) throw new Error("Mobile number sahi likhein (masalan 0300-1234567). / Enter a valid Pakistani mobile number.");
      checkPassword(str(args["password"]));
      const existing = await accountByCnic(store, cnic);
      if (existing) throw new Error("Account nahi ban saka. Agar aap ka account pehle se hai to login karein, warna details check karke dobara koshish karein. / Could not create the account. If you already have an account, please log in; otherwise check your details and try again.");
      const salt = randomB64(16);
      const recoveryKey = makeRecoveryKey();
      const account: LocalAccount = {
        id: store.nextId++,
        cnicHash: await sha256Hex(`cnic:${cnic}`),
        cnicMasked: maskCnic(cnic),
        mobileHash: await sha256Hex(`mobile:${mobile}`),
        mobileMasked: maskMobile(mobile),
        passwordSalt: salt,
        passwordHash: await pbkdf2(str(args["password"]), salt),
        recoveryKeyHash: await sha256Hex(`recovery:${recoveryKey.replace(/-/g, "")}`),
        failedAttempts: 0, lockedUntil: null,
        recoveryCodeHash: null, recoveryCodeExpires: null, recoveryAttempts: 0,
        gmailHash: null, gmailMasked: null,
      };
      store.accounts.push(account);
      /* Pre-login guest saves become this account's — claimed out of
         the guest partition so nobody else on this phone sees them. */
      claimGuestRows(store, localOwnerKey(account.id));
      setDeviceOwnerKey(localOwnerKey(account.id));
      saveStore(store);
      const token = await startSession(store, account.id);
      return { token, recoveryKey, cnicMasked: account.cnicMasked, mobileMasked: account.mobileMasked };
    }
    case "login": {
      const account = await accountByCnic(store, digitsOnly(str(args["cnic"])));
      if (!account) throw new Error("CNIC ya password ghalat hai. / CNIC or password is incorrect.");
      assertNotLocked(account);
      const pwOk = (await pbkdf2(str(args["password"]), account.passwordSalt)) === account.passwordHash;
      if (!pwOk) {
        registerFailure(store, account);
        throw new Error("CNIC ya password ghalat hai. / CNIC or password is incorrect.");
      }
      account.failedAttempts = 0;
      account.lockedUntil = null;
      claimGuestRows(store, localOwnerKey(account.id));
      setDeviceOwnerKey(localOwnerKey(account.id));
      saveStore(store);
      const token = await startSession(store, account.id);
      return { token, cnicMasked: account.cnicMasked, mobileMasked: account.mobileMasked, gmailMasked: account.gmailMasked ?? "" };
    }
    case "logout": {
      const hash = await sha256Hex(`session:${str(args["token"])}`);
      store.sessions = store.sessions.filter((s) => s.tokenHash !== hash);
      /* Sign-out ends this account's device partition immediately:
         the next person on this phone starts as a fresh guest and
         cannot see this account's device rows. */
      clearDeviceOwnerKey();
      saveStore(store);
      return { ok: true };
    }
    case "listSessions": {
      const account = await requireRealAccount(store, optStr(args["token"]));
      const currentHash = await sha256Hex(`session:${str(args["token"])}`);
      store.sessions = store.sessions.filter((s) => s.expiresAt > Date.now());
      saveStore(store);
      return {
        sessions: store.sessions
          .filter((s) => s.accountId === account.id)
          .slice().reverse()
          .map((s) => ({
            id: s.id,
            createdAt: new Date(s.createdAt).toISOString(),
            expiresAt: new Date(s.expiresAt).toISOString(),
            current: s.tokenHash === currentHash,
          })),
      };
    }
    case "signOutEverywhere": {
      const account = await requireRealAccount(store, optStr(args["token"]));
      store.sessions = store.sessions.filter((s) => s.accountId !== account.id);
      saveStore(store);
      return { ok: true };
    }
    case "linkGmail": {
      const account = await requireRealAccount(store, optStr(args["token"]));
      const email = str(args["email"]).trim().toLowerCase();
      const hash = await sha256Hex(`gmail:${email}`);
      const other = store.accounts.find((a) => a.gmailHash === hash && a.id !== account.id);
      if (other) throw new Error("Yeh Gmail link nahi ho saka — doosra Gmail try karein. / This Gmail could not be linked — please try a different one.");
      if (account.gmailHash && account.gmailHash !== hash) {
        throw new Error("Is account ke saath pehle se ek aur Gmail link hai. Pehle woh hatayein, phir naya link karein. / A different Gmail is already linked to this account.");
      }
      account.gmailHash = hash;
      account.gmailMasked = maskEmail(email);
      saveStore(store);
      return { gmailMasked: account.gmailMasked, gmailVerified: false, googleConfigured: false };
    }
    case "unlinkGmail": {
      const account = await requireRealAccount(store, optStr(args["token"]));
      account.gmailHash = null;
      account.gmailMasked = null;
      saveStore(store);
      return { ok: true };
    }
    case "requestMobileRecovery": {
      // No SMS delivery is connected: never generate/accept a code and
      // answer the same for every CNIC/mobile (no enumeration, nothing
      // to guess). Clear any code stored by an older version.
      const account = await accountByCnic(store, digitsOnly(str(args["cnic"])));
      if (account) { account.recoveryCodeHash = null; account.recoveryCodeExpires = null; saveStore(store); }
      return { smsConfigured: false, mobileMasked: "" };
    }
    case "requestEmailRecovery": {
      // No email delivery is connected: same generic answer for every
      // address, never revealing whether it is linked to an account.
      return { emailConfigured: false, gmailMasked: "" };
    }
    case "resetPasswordWithCode": {
      const account = await accountByCnic(store, digitsOnly(str(args["cnic"])));
      if (account) { account.recoveryCodeHash = null; account.recoveryCodeExpires = null; saveStore(store); }
      throw new Error("Mobile code se password reset abhi available nahi hai — apni recovery key istemal karein. / Password reset by mobile code is not available yet — please use your recovery key.");
    }
    case "resetPasswordWithRecoveryKey": {
      const account = await accountByCnic(store, digitsOnly(str(args["cnic"])));
      if (!account) throw new Error("CNIC ya recovery key ghalat hai. / CNIC or recovery key is incorrect.");
      // No lockout check: recovery key is the owner's escape hatch even
      // while password login is locked (mirrors server/src/auth.ts).
      checkPassword(str(args["newPassword"]));
      const keyOk = (await sha256Hex(
        `recovery:${str(args["recoveryKey"]).replace(/[^A-Za-z0-9]/g, "").toUpperCase()}`,
      )) === account.recoveryKeyHash;
      if (!keyOk) {
        registerFailure(store, account);
        throw new Error("CNIC ya recovery key ghalat hai. / CNIC or recovery key is incorrect.");
      }
      const salt = randomB64(16);
      const recoveryKey = makeRecoveryKey();
      account.passwordSalt = salt;
      account.passwordHash = await pbkdf2(str(args["newPassword"]), salt);
      account.recoveryKeyHash = await sha256Hex(`recovery:${recoveryKey.replace(/-/g, "")}`);
      account.failedAttempts = 0;
      account.lockedUntil = null;
      store.sessions = store.sessions.filter((s) => s.accountId !== account.id);
      saveStore(store);
      return { recoveryKey };
    }
    case "changePassword": {
      const account = await requireRealAccount(store, optStr(args["token"]));
      checkPassword(str(args["newPassword"]));
      if ((await pbkdf2(str(args["currentPassword"]), account.passwordSalt)) !== account.passwordHash) {
        registerFailure(store, account);
        throw new Error("Mojooda password ghalat hai. / Current password is incorrect.");
      }
      const salt = randomB64(16);
      account.passwordSalt = salt;
      account.passwordHash = await pbkdf2(str(args["newPassword"]), salt);
      const currentHash = await sha256Hex(`session:${str(args["token"])}`);
      store.sessions = store.sessions.filter(
        (x) => x.accountId !== account.id || x.tokenHash === currentHash);
      saveStore(store);
      return { ok: true };
    }
    case "createEmailAccount": {
      // Static copy: the email account lives only in this browser on
      // this device (labelled as such in the UI) — same hashing,
      // lockout and recovery-key rules as the server. Google login
      // starts at public launch on the owner's domain.
      const email = str(args["email"]).trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("Email sahi likhein. / Enter a valid email address.");
      checkPassword(str(args["password"]));
      if (await accountByEmail(store, email)) {
        throw new Error("Account nahi ban saka. Agar aap ka account pehle se hai to Sign in karein, warna email check karke dobara koshish karein. / Could not create the account. If you already have an account, please sign in; otherwise check your email and try again.");
      }
      const salt = randomB64(16);
      const recoveryKey = makeRecoveryKey();
      const account: LocalAccount = {
        id: store.nextId++, provider: "email",
        emailHash: await sha256Hex(`email:${email}`), emailMasked: maskEmail(email),
        displayName: str(args["displayName"]).slice(0, 80),
        cnicHash: "", cnicMasked: "", mobileHash: "", mobileMasked: "",
        passwordSalt: salt,
        passwordHash: await pbkdf2(str(args["password"]), salt),
        recoveryKeyHash: await sha256Hex(`recovery:${recoveryKey.replace(/-/g, "")}`),
        failedAttempts: 0, lockedUntil: null,
        recoveryCodeHash: null, recoveryCodeExpires: null, recoveryAttempts: 0,
        gmailHash: null, gmailMasked: null,
      };
      store.accounts.push(account);
      claimGuestRows(store, localOwnerKey(account.id));
      setDeviceOwnerKey(localOwnerKey(account.id));
      saveStore(store);
      const token = await startSession(store, account.id);
      return { ...localLoginResponse(account, token), recoveryKey };
    }
    case "loginWithEmail": {
      const account = await accountByEmail(store, str(args["email"]));
      if (!account) throw new Error("Email ya password ghalat hai. / Email or password is incorrect.");
      assertNotLocked(account);
      if ((await pbkdf2(str(args["password"]), account.passwordSalt)) !== account.passwordHash) {
        registerFailure(store, account);
        throw new Error("Email ya password ghalat hai. / Email or password is incorrect.");
      }
      account.failedAttempts = 0;
      account.lockedUntil = null;
      claimGuestRows(store, localOwnerKey(account.id));
      setDeviceOwnerKey(localOwnerKey(account.id));
      saveStore(store);
      const token = await startSession(store, account.id);
      return localLoginResponse(account, token);
    }
    case "resetEmailPasswordWithRecoveryKey": {
      const account = await accountByEmail(store, str(args["email"]));
      if (!account) throw new Error("Email ya recovery key ghalat hai. / Email or recovery key is incorrect.");
      checkPassword(str(args["newPassword"]));
      const keyOk = (await sha256Hex(
        `recovery:${str(args["recoveryKey"]).replace(/[^A-Za-z0-9]/g, "").toUpperCase()}`,
      )) === account.recoveryKeyHash;
      if (!keyOk) {
        registerFailure(store, account);
        throw new Error("Email ya recovery key ghalat hai. / Email or recovery key is incorrect.");
      }
      const salt = randomB64(16);
      const recoveryKey = makeRecoveryKey();
      account.passwordSalt = salt;
      account.passwordHash = await pbkdf2(str(args["newPassword"]), salt);
      account.recoveryKeyHash = await sha256Hex(`recovery:${recoveryKey.replace(/-/g, "")}`);
      account.failedAttempts = 0;
      account.lockedUntil = null;
      store.sessions = store.sessions.filter((s) => s.accountId !== account.id);
      saveStore(store);
      return { recoveryKey };
    }
    case "loginWithPlatformAccount":
      throw new Error("Is static copy par signed-in account available nahi hai — Google login public launch par shuru hoga. / No signed-in account is available on this static copy — Google login starts at public launch.");
    case "completeGoogleLogin":
      throw new Error("Google login abhi launch setup mein hai — owner ki domain aur Google app ke baad live hoga. / Google login is in launch setup — it goes live after the owner domain and Google app.");
    case "completeAppleLogin":
      throw new Error("Sign in with Apple abhi launch setup mein hai — owner ke Apple Developer account aur domain setup ke baad live hoga. Email login asal chalta hai. / Sign in with Apple is in launch setup — it goes live after the owner's Apple Developer account and domain setup. Email login works now.");
    case "saveInterest": {
      const account = await requireRealAccount(store, optStr(args["token"]));
      const purpose = str(args["purpose"]).trim().toLowerCase();
      const destination = str(args["destination"]).trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
      const groupKey = `${purpose}:${destination || "any-country"}`;
      try {
        const raw = localStorage.getItem("visa-interests-v1");
        const all = raw ? JSON.parse(raw) as Record<string, unknown>[] : [];
        const prev = all.find((x) => x["accountId"] === account.id && x["groupKey"] === groupKey);
        const list = all
          .filter((x) => !(x["accountId"] === account.id && x["groupKey"] === groupKey));
        list.push({ id: typeof prev?.["id"] === "number" ? prev["id"] : Date.now(), accountId: account.id, purpose, destination,
          homeCountry: str(args["homeCountry"]), groupKey,
          detailsJson: str(args["detailsJson"]) || "{}",
          /* Omitted consent keeps the user's earlier choice. */
          alertConsent: typeof args["alertConsent"] === "boolean"
            ? args["alertConsent"] : prev?.["alertConsent"] === true,
          updatedAt: new Date().toISOString() });
        localStorage.setItem("visa-interests-v1", JSON.stringify(list.slice(-50)));
      } catch { /* private mode: interest simply is not kept on device */ }
      return { ok: true, groupKey };
    }
    case "getMyInterests": {
      const account = await requireRealAccount(store, optStr(args["token"]));
      let interests: Record<string, unknown>[] = [];
      try {
        const raw = localStorage.getItem("visa-interests-v1");
        interests = (raw ? JSON.parse(raw) as Record<string, unknown>[] : [])
          .filter((x) => x["accountId"] === account.id)
          .sort((a, b) => String(b["updatedAt"] ?? "").localeCompare(String(a["updatedAt"] ?? "")))
          .map((x, i) => ({ id: typeof x["id"] === "number" ? x["id"] : i + 1,
            purpose: x["purpose"], destination: x["destination"],
            homeCountry: x["homeCountry"], groupKey: x["groupKey"],
            detailsJson: typeof x["detailsJson"] === "string" ? x["detailsJson"] : "{}",
            alertConsent: x["alertConsent"] === true, updatedAt: x["updatedAt"] }));
      } catch { interests = []; }
      return { interests };
    }

    case "deleteInterest": {
      const account = await requireRealAccount(store, optStr(args["token"]));
      try {
        const raw = localStorage.getItem("visa-interests-v1");
        const all = raw ? JSON.parse(raw) as Record<string, unknown>[] : [];
        const next = all.filter((x) => !(x["accountId"] === account.id && x["id"] === num(args["id"])));
        localStorage.setItem("visa-interests-v1", JSON.stringify(next));
      } catch { /* private mode */ }
      return { ok: true };
    }
    case "getMyInbox": {
      const account = await requireRealAccount(store, optStr(args["token"]));
      let interests: Record<string, unknown>[] = [];
      let readKeys: string[] = [];
      try {
        const raw = localStorage.getItem("visa-interests-v1");
        interests = (raw ? JSON.parse(raw) as Record<string, unknown>[] : [])
          .filter((x) => x["accountId"] === account.id);
        const readsRaw = localStorage.getItem("visa-inbox-reads-v1");
        const reads = readsRaw ? JSON.parse(readsRaw) as Record<string, unknown> : {};
        readKeys = Array.isArray(reads[String(account.id)])
          ? (reads[String(account.id)] as unknown[]).filter((x): x is string => typeof x === "string")
          : [];
      } catch { interests = []; readKeys = []; }
      const saved = store.saved.filter((x) => isVisibleTo(x, localOwnerKey(account.id)));
      let preferred: string[] = [];
      try {
        const profile = profileFor(store, localOwnerKey(account.id));
        const parsed = JSON.parse(profile?.profileJson ?? "{}") as Record<string, unknown>;
        if (typeof parsed["countries"] === "string") preferred = parsed["countries"].split(/[,;]/).map((x) => x.trim()).filter(Boolean);
      } catch { preferred = []; }
      const cats: Record<string, string[]> = {
        study: ["scholarship", "study"], work: ["job", "work"], visit: ["visa", "visit"],
        hajj: ["hajj-umrah"], business: ["visa", "business"], family: ["visa", "family"],
        medical: ["visa", "medical"], transit: ["visa", "transit"],
      };
      const slug = (v: string) => v.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
      const europe = new Set(["germany","france","italy","spain","netherlands","belgium","austria","hungary","poland","czechia","slovakia","slovenia","croatia","romania","bulgaria","greece","portugal","ireland","denmark","sweden","finland","norway","iceland","estonia","latvia","lithuania","malta","cyprus","luxembourg","united-kingdom","uk"]);
      const items = updatesFeed(store.updatesCheckedAt).flatMap((u) => {
        const text = `${u.title} ${u.snippet} ${u.source} ${u.url}`.toLowerCase();
        const textSlug = slug(text);
        let country = "";
        let reason = "";
        for (const fav of saved) {
          const refSlug = slug(fav.refId.replace(/^(study|work|visit)-/, ""));
          if ((refSlug.length >= 4 && textSlug.includes(refSlug))
            || (fav.title.trim().length >= 8 && text.includes(fav.title.trim().toLowerCase()))) {
            reason = `Favourite: ${fav.title}`; break;
          }
        }
        if (!reason) for (const interest of interests) {
          const purpose = str(interest["purpose"]);
          if (!(cats[purpose] ?? [purpose]).includes(u.category)) continue;
          const dest = str(interest["destination"]).trim();
          if (!dest || dest === "any" || dest === "any-country") { reason = `Your saved interest: ${purpose}`; break; }
          const named = text.includes(dest.toLowerCase()) || textSlug.includes(slug(dest))
            || (slug(dest) === "united-kingdom" && text.includes("gov.uk"))
            || (europe.has(slug(dest)) && text.includes("erasmus"));
          if (named) { reason = `Your saved interest: ${purpose} · ${dest}`; country = dest; break; }
        }
        if (!reason) for (const c of preferred) {
          if (text.includes(c.toLowerCase()) || textSlug.includes(slug(c))) {
            reason = `Preferred country in your profile: ${c}`; country = c; break;
          }
        }
        if (!reason) return [];
        const key = u.url.toLowerCase().replace(/\/$/, "");
        return [{ key, id: u.id, title: u.title, snippet: u.snippet, url: u.url,
          source: u.source, category: u.category, status: u.status, country,
          matchReason: reason, read: readKeys.includes(key), fetchedAt: u.fetchedAt,
          firstSeenAt: u.firstSeenAt, changedAt: u.changedAt, publishedAt: u.publishedAt,
          changeNote: u.changeNote }];
      });
      return { items, unread: items.filter((x) => !x.read).length,
        hasBasis: interests.length > 0 || saved.length > 0 || preferred.length > 0 };
    }
    case "markInboxRead": {
      const account = await requireRealAccount(store, optStr(args["token"]));
      const inbox = await runLocalAction("getMyInbox", args) as { items?: { key: string; read: boolean }[]; unread?: number };
      const targets = args["all"] === true
        ? (inbox.items ?? []).filter((x) => !x.read).map((x) => x.key)
        : (inbox.items ?? []).filter((x) => x.key === str(args["key"]) && !x.read).map((x) => x.key);
      try {
        const raw = localStorage.getItem("visa-inbox-reads-v1");
        const reads = raw ? JSON.parse(raw) as Record<string, unknown> : {};
        const mine = Array.isArray(reads[String(account.id)])
          ? (reads[String(account.id)] as unknown[]).filter((x): x is string => typeof x === "string")
          : [];
        reads[String(account.id)] = [...new Set([...mine, ...targets])].slice(-300);
        localStorage.setItem("visa-inbox-reads-v1", JSON.stringify(reads));
      } catch { /* private mode */ }
      return { ok: true, unread: Math.max(0, (inbox.unread ?? 0) - targets.length) };
    }
    case "mergeDeviceData": {
      /* Static copy: pre-login guest rows move into this account's
         partition (login already claims them; this is the explicit
         merge call from the login flow). Login required — guest
         data is never merged into an unidentified account. */
      const account = await requireRealAccount(store, optStr(args["token"]));
      const claimed = claimGuestRows(store, localOwnerKey(account.id));
      saveStore(store);
      return claimed;
    }
    case "subscribeEmailAlerts": {
      // Static host (no server): keep the subscription on this device
      // only and say so — it joins the real follow-up group when the
      // person subscribes again on the live site. Never fake-sent.
      const email = str(args["email"]).trim().toLowerCase();
      const purpose = str(args["purpose"]) || "study";
      const dest = str(args["destination"]).trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
      const groupKey = `${purpose}:${dest || "any-country"}`;
      const token = randomB64(24);
      scopedSet("visa-alert-local", JSON.stringify({ email, groupKey, at: Date.now() }));
      const [name = "", domain = ""] = email.split("@");
      return { ok: true, groupKey, status: "saved_on_device", unsubscribeToken: token, emailMasked: `${name.slice(0, 2)}•••@${domain}` };
    }
    case "unsubscribeEmailAlerts": {
      scopedRemove("visa-alert-local");
      return { ok: true };
    }
    case "getSystemStatus":
      // Static/device copy: honestly report no server backend here.
      return { backendLive: false, databaseLive: false, updatesTotal: 0,
        updatesLatestAt: null,
        automation: { sourcesTotal: 0, sourcesOk: 0, sourcesFailed: 0,
          lastRunAt: null, lastRunStatus: "never_run", pendingReview: 0,
          publishedGuideCards: 0 },
        checkedAt: new Date().toISOString(),
        launchSetup: { database: false, adminPanel: false, googleLoginLive: false, appleLoginLive: false, emailProviderLive: false, customDomainLive: false } };
    case "getAdminOverview":
      return { isOwner: false, accounts: 0, applications: 0, savedItems: 0,
        subscribersActive: 0, subscribersUnsubscribed: 0, subscribersPending: 0,
        profiles: 0, interests: 0, interestGroups: [],
        applicationsByPurpose: [], recentSubscribers: [], recentApplications: [],
        groups: [], queue: [], updatesTotal: 0, updatesLatestAt: null,
        launchSetup: { database: false, adminPanel: false, googleLoginLive: false, appleLoginLive: false, emailProviderLive: false, customDomainLive: false } };
    case "queueGroupFollowup":
      return { ok: false, queued: 0, status: "owner_only" };
    case "getAutomationStatus":
      // Static copy has no server automation; admin stays owner-only
      // on the live server copy.
      return { isOwner: false, sourcesTotal: 0, sourcesOk: 0,
        sourcesFetchFailed: 0, sourcesBroken: 0, searchQueries: 0,
        pendingReview: 0, publishedGuideCards: 0, failingSources: [],
        runs: [], reviewQueue: [], learnings: [], topSignals: [] };
    case "decideReviewItem":
      return { ok: false, status: "owner_only" };
    case "recordAutomationSignals":
      // Static copy: counts stay on this device (local learning).
      return { ok: true, recorded: 0 };
    case "rollbackLearning":
      return { ok: false, status: "owner_only" };
    default:
      throw new Error("Yeh feature is version mein available nahi hai. / This feature is not available in this version.");
  }
}

/** True when this page is served from a static host with no action server. */
export function isStaticHost(): boolean {
  try {
    const host = window.location.hostname.toLowerCase();
    return host.endsWith(".github.io") || window.location.protocol === "file:";
  } catch {
    return false;
  }
}

/**
 * Fetch wrapper for the action client — optional login (29 Dec 2026),
 * same-device privacy partition (30 Dec 2026).
 *
 * Before login, personal saves run locally in the guest partition
 * and merge into the user's account at login, then are claimed out
 * of the guest partition. A signed-in account's personal saves go
 * to the server backend database (per-account partition). Public
 * actions still use the real server when there is one.
 * getDashboard merges the server's public feed + the signed-in
 * account's server rows with ONLY that same account's device rows
 * (guest dashboard: guest device rows only) — another account's
 * device rows on this phone are never merged in. Local row ids are
 * presented with a large offset so they can never collide with
 * server row ids; id-based personal actions strip the offset, run
 * locally, and are owner-checked there. On a static host (GitHub
 * Pages) everything runs locally, partitioned the same way.
 */
const LOCAL_ID_OFFSET = 1_000_000_000;
const PERSONAL_ACTIONS = new Set([
  "createApplication", "updateApplication", "toggleChecklistItem",
  "deleteApplication", "saveProfile", "toggleSaved", "addFileItem",
  "updateFileItem", "deleteFileItem", "saveScamCheck", "saveVault",
  "deleteAllMyData",
]);
const ID_FIELD: Record<string, string> = {
  updateApplication: "id", deleteApplication: "id",
  updateFileItem: "id", deleteFileItem: "id",
  toggleChecklistItem: "itemId",
};

type Row = Record<string, unknown>;
const asRows = (v: unknown): Row[] =>
  Array.isArray(v) ? v.filter((x): x is Row => !!x && typeof x === "object") : [];
const offsetId = (row: Row): Row =>
  typeof row["id"] === "number" ? { ...row, id: row["id"] + LOCAL_ID_OFFSET } : row;

function mergeDashboard(server: Row, local: Row): Row {
  const applications: Row[] = ([
    ...asRows(local["applications"]).map((a): Row => ({
      ...offsetId(a),
      checklist: asRows(a["checklist"]).map(offsetId),
    })),
    ...asRows(server["applications"]),
  ] as Row[]).sort((a, b) => String(b["updatedAt"] ?? "").localeCompare(String(a["updatedAt"] ?? "")));
  const seenSaved = new Set<string>();
  const saved = [...asRows(local["saved"]).map(offsetId), ...asRows(server["saved"])]
    .filter((x) => {
      const key = `${String(x["kind"] ?? "")}|${String(x["refId"] ?? "")}`;
      if (seenSaved.has(key)) return false;
      seenSaved.add(key);
      return true;
    });
  const localProfile = typeof local["profileJson"] === "string" ? local["profileJson"] : "{}";
  const localCv = typeof local["cvJson"] === "string" ? local["cvJson"] : "{}";
  const useLocalProfile = localProfile !== "{}" || localCv !== "{}";
  const scamChecks = [...asRows(local["scamChecks"]).map(offsetId), ...asRows(server["scamChecks"])]
    .sort((a, b) => String(b["createdAt"] ?? "").localeCompare(String(a["createdAt"] ?? "")))
    .slice(0, 20);
  return {
    ...server,
    applications,
    saved,
    fileItems: [...asRows(local["fileItems"]).map(offsetId), ...asRows(server["fileItems"])],
    scamChecks,
    profileJson: useLocalProfile ? localProfile : server["profileJson"] ?? "{}",
    cvJson: useLocalProfile ? localCv : server["cvJson"] ?? "{}",
    vaultCiphertext: (typeof local["vaultCiphertext"] === "string" && local["vaultCiphertext"])
      ? local["vaultCiphertext"]
      : server["vaultCiphertext"] ?? "",
    authenticated: server["authenticated"] === true,
  };
}

export const actionFetch = async (
  input: RequestInfo | URL,
  init?: RequestInit,
): Promise<Response> => {
  const bodyText = typeof init?.body === "string" ? init.body : "";
  let action = "";
  let args: Args = {};
  try {
    const parsed = JSON.parse(bodyText) as { action?: unknown; args?: unknown };
    action = typeof parsed.action === "string" ? parsed.action : "";
    args = parsed.args && typeof parsed.args === "object" ? (parsed.args as Args) : {};
  } catch { /* not an action call — pass through below */ }

  const jsonResponse = (data: unknown): Response => new Response(JSON.stringify({ data }), {
    status: 200, headers: { "content-type": "application/json" },
  });
  const errorResponse = (e: unknown): Response => new Response(
    JSON.stringify({ error: e instanceof Error ? e.message : "Something went wrong. Please try again." }),
    { status: 400, headers: { "content-type": "application/json" } },
  );
  const runLocal = async (localArgs: Args = args): Promise<Response> => {
    try {
      return jsonResponse(await runLocalAction(action, localArgs));
    } catch (e) {
      return errorResponse(e);
    }
  };
  const runServer = async (): Promise<Response | null> => {
    try {
      return await fetch(input, init);
    } catch {
      return null;
    }
  };

  if (!action) return fetch(input, init);
  if (isStaticHost()) return runLocal();
  /* Internal device-partition claim after a server login merge —
     never sent to the server (it is not a server action). */
  if (action === "claimGuestDeviceData") return runLocal();

  if (action === "getDashboard") {
    const response = await runServer();
    if (response?.ok) {
      try {
        const payload = (await response.clone().json()) as { data?: unknown };
        if (payload.data && typeof payload.data === "object") {
          const server = payload.data as Row;
          /* The server tells us whose dashboard this is; only that
             same owner's device rows may merge in. No account =
             guest partition only. */
          const accountId = typeof server["accountId"] === "number" ? server["accountId"] : null;
          const ownerKey = accountId !== null ? `server:${accountId}` : GUEST_OWNER;
          if (accountId !== null) setDeviceOwnerKey(ownerKey);
          const local = (await runLocalAction(action, { ...args, deviceOwnerKey: ownerKey })) as Row;
          return jsonResponse(mergeDashboard(server, local));
        }
      } catch { /* fall through to local-only dashboard */ }
    }
    /* Server unreachable: show only the partition we can identify —
       cached signed-in owner, else guest. Never everybody's rows. */
    return runLocal({ ...args, deviceOwnerKey: getDeviceOwnerKey() });
  }

  if (PERSONAL_ACTIONS.has(action)) {
    const token = optStr(args["token"]);
    if (action === "deleteAllMyData") {
      /* Delete the signed-in account's server data, then ONLY that
         same owner's device partition. No token = guest partition
         only. Another account on this phone is never touched. */
      if (token) await runServer();
      return runLocal({ ...args, deviceOwnerKey: getDeviceOwnerKey() });
    }
    const idField = ID_FIELD[action];
    const rawId = idField ? num(args[idField]) : 0;
    if (idField && rawId >= LOCAL_ID_OFFSET) {
      return runLocal({
        ...args, [idField]: rawId - LOCAL_ID_OFFSET,
        deviceOwnerKey: getDeviceOwnerKey(),
      });
    }
    if (token) {
      // Signed-in account: personal data lives on the BACKEND database
      // (per-account partition), so every personal action goes to the
      // server first — profile, applications, checklist, saved, file
      // checklist, scam checks and the encrypted vault alike. Guests
      // (no token) stay device-local until login merges them, and a
      // guest's personal data is never put in a shared server pool.
      const response = await runServer();
      if (response?.ok) return response;
      if (response) {
        const text = await response.clone().text().catch(() => "");
        if (/login|session|account/i.test(text)) {
          /* Stale/expired token: clear it, but save into the same
             account's device partition (cached owner) — never into
             the guest pool where the next person would see/merge it.
             With no known owner, requireOwnerKey refuses honestly. */
          try { localStorage.removeItem("visa-session-token"); } catch { /* private mode */ }
          return runLocal({ ...args, token: undefined, deviceOwnerKey: getDeviceOwnerKey() });
        }
        return response;
      }
      /* Server unreachable while signed in: device fallback stays in
         this account's partition, not the guest pool. */
      return runLocal({ ...args, deviceOwnerKey: getDeviceOwnerKey() });
    }
    try {
      const data = await runLocalAction(action, args);
      if (data && typeof data === "object" && typeof (data as Row)["id"] === "number") {
        return jsonResponse({ ...(data as Row), id: ((data as Row)["id"] as number) + LOCAL_ID_OFFSET });
      }
      return jsonResponse(data);
    } catch (e) {
      return errorResponse(e);
    }
  }

  const response = await runServer();
  if (!response) return runLocal();
  if (response.ok) return response;
  if (response.status === 404 || response.status === 405 || response.status === 501) {
    const text = await response.clone().text().catch(() => "");
    let isJson = false;
    try { JSON.parse(text); isJson = true; } catch { isJson = false; }
    if (!isJson) return runLocal();
  }
  return response;
};
