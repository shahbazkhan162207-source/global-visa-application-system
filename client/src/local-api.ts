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
// In the Muse space the real server answers first and this code never
// runs; it only takes over when ./actions is unreachable (static host).

import { JOB_CHANNELS, STUDY } from "./catalogue";

const STORE_KEY = "gvas-local-store-v1";
const SESSION_MS = 12 * 60 * 60 * 1000;
const LOCK_MS = 15 * 60 * 1000;
const MAX_FAILS = 5;

interface LocalAccount {
  id: number;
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
interface LocalApplication {
  id: number; accountId: number; nationality: string; residence: string;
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
  profiles: Record<string, { profileJson: string; cvJson: string }>;
  saved: { id: number; accountId: number; kind: string; refId: string; title: string; deadline: string | null }[];
  fileItems: { id: number; accountId: number; name: string; category: string; status: string; expiryDate: string | null; note: string }[];
  scamChecks: { id: number; accountId: number; title: string; verdict: string; createdAt: number }[];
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
async function requireAccount(store: LocalStore, token: string | undefined): Promise<LocalAccount> {
  const accountId = await resolveAccountId(store, token);
  const account = accountId === null ? undefined : store.accounts.find((a) => a.id === accountId);
  if (!account) {
    throw new Error("Saved data ke liye pehle login karein — guest ka data save nahi hota. / Please log in first to save or see your saved data — guest data is never stored.");
  }
  return account;
}

/* ---------- official updates watchlist (same fixed URLs as the server) ---------- */
const WATCHLIST: { title: string; url: string; source: string; category: string; note: string }[] = [
  { title: "Pakistan Hajj scheme announcements — Ministry of Religious Affairs", url: "https://www.mora.gov.pk/LatestNews", source: "mora.gov.pk", category: "hajj-umrah", note: "Official Hajj announcements for Pakistan. Open for the latest registration, instalment and policy notice — that page is final before you pay anyone." },
  { title: "Umrah visa and permits — Nusuk (official Saudi platform)", url: "https://www.nusuk.sa/en/umrah-visa/", source: "nusuk.sa", category: "hajj-umrah", note: "Official Umrah visa route and free permits. Never pay anyone for a permit." },
  { title: "Umrah visa fees and rules — KSA Visa (official)", url: "https://ksavisa.sa/visa/umrah/details", source: "ksavisa.sa", category: "hajj-umrah", note: "Official Umrah visa fee and validity rules." },
  { title: "Hajj/Umrah services and permits — Saudi Ministry of Hajj and Umrah", url: "https://haj.gov.sa/en/E-Services/Umrah-Permit-Application?sc_lang=en", source: "haj.gov.sa", category: "hajj-umrah", note: "Official Umrah permit service (free)." },
  { title: "KAUST admission timelines — Fall 2027 deadline (Saudi Arabia)", url: "https://admissions.kaust.edu.sa/how-to-apply/admission-timelines", source: "admissions.kaust.edu.sa", category: "scholarship", note: "Official KAUST MS/MS-PhD/PhD admission timeline. KAUST says dates are tentative." },
  { title: "Stipendium Hungaricum 2027/28 — application deadline (Hungary)", url: "https://stipendiumhungaricum.hu/news/apply-for-the-2027-2028-stipendium-hungaricum-scholarship-programme/", source: "stipendiumhungaricum.hu", category: "scholarship", note: "Official Stipendium Hungaricum call and deadline." },
  { title: "Chinese Government Scholarship 2027-28 via HEC — Pakistan", url: "https://www.hec.gov.pk/english/HECAnnouncements/Pages/cgs.aspx", source: "hec.gov.pk", category: "scholarship", note: "Official HEC announcement: seats, eligibility and HEC portal deadline for Pakistan." },
  { title: "DAAD scholarship database — Germany (check Pakistan eligibility)", url: "https://www2.daad.de/deutschland/stipendium/datenbank/en/21148-scholarship-database?detail=50076777", source: "daad.de", category: "scholarship", note: "Official DAAD programme page. Set country of origin to Pakistan in the DAAD database before planning." },
  { title: "UK Health and Care Worker visa — official rules", url: "https://www.gov.uk/health-care-worker-visa/print", source: "gov.uk", category: "job", note: "Official UK Health and Care Worker visa rules, salary and sponsorship." },
  { title: "UK Standard Visitor visa — official rules and fee", url: "https://www.gov.uk/standard-visitor", source: "gov.uk", category: "visa", note: "Official UK Standard Visitor visa rules and fee." },
  { title: "Visa Application Fees — Pakistan (UK Home Office)", url: "https://visa-fees.homeoffice.gov.uk/y/pakistan/pkr/visit/all", source: "visa-fees.homeoffice.gov.uk", category: "visa", note: "Official UK visa fees for applications in Pakistan, in PKR." },
  { title: "Australia Visitor visa (subclass 600) — official rules", url: "https://immi.homeaffairs.gov.au/visas/getting-a-visa/visa-listing/visitor-600", source: "immi.homeaffairs.gov.au", category: "visa", note: "Official Australian Visitor visa rules and charge." },
  { title: "BEOE — how to get emigrant protection (Pakistan)", url: "https://beoe.gov.pk/how-to-get-emigrants-protection", source: "beoe.gov.pk", category: "job", note: "Official Bureau of Emigration and Overseas Employment protector guidance." },
  { title: "Germany Opportunity Card (Chancenkarte) — official points and funds", url: "https://www.make-it-in-germany.com/en/visa-recognition/opportunity-card", source: "make-it-in-germany.com", category: "job", note: "Official Chancenkarte points, funds and application rules." },
];

function updatesFeed(checkedAt: number | null) {
  const fetchedAt = new Date(checkedAt ?? Date.now()).toISOString();
  return WATCHLIST.map((w, i) => ({
    id: i + 1,
    title: w.title,
    snippet: `${w.note} (GitHub Pages version: this official page is linked directly — open it for today's exact wording, fees and dates before you apply or pay.)`,
    url: w.url,
    source: w.source,
    category: w.category,
    status: "current",
    fetchedAt,
    firstSeenAt: null,
    changedAt: null,
    publishedAt: null,
    changeNote: "Standing official page, linked directly. Fees, dates and rules are final only on the official page itself.",
  }));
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
interface UniversityRecord {
  name: string; country: string; alphaTwoCode: string; stateProvince: string;
  domains: string[]; webPages: string[];
}
let universityCache: { records: UniversityRecord[]; countries: string[]; fetchedAt: number } | null = null;

function asStringArray(v: unknown): string[] {
  if (!Array.isArray(v)) return [];
  return v.filter((x): x is string => typeof x === "string" && x.trim().length > 0).map((x) => x.trim());
}
async function loadUniversities(): Promise<{ records: UniversityRecord[]; countries: string[]; fetchedAt: number; stale: boolean }> {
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
    universityCache = { records, countries, fetchedAt: now };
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
      const accountId = await resolveAccountId(store, optStr(args["token"]));
      const mine = <T extends { accountId: number }>(rows: T[]) =>
        accountId === null ? [] : rows.filter((r) => r.accountId === accountId);
      const profile = accountId === null ? undefined : store.profiles[String(accountId)];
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
        vaultCiphertext: accountId === null ? "" : store.vaults[String(accountId)] ?? "",
        authenticated: accountId !== null,
      };
    }
    case "refreshVisaUpdates": {
      store.updatesCheckedAt = Date.now();
      saveStore(store);
      return { status: refreshStatusShape(store.updatesCheckedAt) };
    }
    case "createApplication": {
      const account = await requireAccount(store, optStr(args["token"]));
      const checklistRaw = Array.isArray(args["checklist"]) ? args["checklist"] : [];
      const now = Date.now();
      const app: LocalApplication = {
        id: store.nextId++, accountId: account.id,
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
      const account = await requireAccount(store, optStr(args["token"]));
      const app = store.applications.find((a) => a.id === num(args["id"]) && a.accountId === account.id);
      if (!app) throw new Error("Yeh application aap ke account mein nahi mili. / This application was not found in your account.");
      app.stage = str(args["stage"]) || app.stage;
      app.targetDate = nullStr(args["targetDate"]);
      app.appointmentDate = nullStr(args["appointmentDate"]);
      app.notes = str(args["notes"]);
      app.updatedAt = Date.now();
      saveStore(store);
      return { ok: true };
    }
    case "toggleChecklistItem": {
      const account = await requireAccount(store, optStr(args["token"]));
      let found = false;
      for (const app of store.applications) {
        if (app.accountId !== account.id) continue;
        const item = app.checklist.find((c) => c.id === num(args["itemId"]));
        if (item) { item.done = args["done"] === true; found = true; }
      }
      if (!found) throw new Error("Yeh checklist item aap ke account mein nahi mila. / This checklist item was not found in your account.");
      saveStore(store);
      return { ok: true };
    }
    case "deleteApplication": {
      const account = await requireAccount(store, optStr(args["token"]));
      const before = store.applications.length;
      store.applications = store.applications.filter(
        (a) => !(a.id === num(args["id"]) && a.accountId === account.id),
      );
      if (store.applications.length === before) {
        throw new Error("Yeh application aap ke account mein nahi mili. / This application was not found in your account.");
      }
      saveStore(store);
      return { ok: true };
    }
    case "saveProfile": {
      const account = await requireAccount(store, optStr(args["token"]));
      store.profiles[String(account.id)] = {
        profileJson: str(args["profileJson"]), cvJson: str(args["cvJson"]),
      };
      saveStore(store);
      return { ok: true };
    }
    case "toggleSaved": {
      const account = await requireAccount(store, optStr(args["token"]));
      const kind = str(args["kind"]); const refId = str(args["refId"]);
      const idx = store.saved.findIndex(
        (x) => x.accountId === account.id && x.kind === kind && x.refId === refId,
      );
      if (idx >= 0) {
        store.saved.splice(idx, 1);
        saveStore(store);
        return { saved: false };
      }
      store.saved.push({
        id: store.nextId++, accountId: account.id, kind, refId,
        title: str(args["title"]), deadline: nullStr(args["deadline"]),
      });
      saveStore(store);
      return { saved: true };
    }
    case "addFileItem": {
      const account = await requireAccount(store, optStr(args["token"]));
      const item = {
        id: store.nextId++, accountId: account.id,
        name: str(args["name"]), category: str(args["category"]) || "Other",
        status: str(args["status"]) || "needed",
        expiryDate: nullStr(args["expiryDate"]), note: str(args["note"]),
      };
      store.fileItems.push(item);
      saveStore(store);
      return { id: item.id };
    }
    case "updateFileItem": {
      const account = await requireAccount(store, optStr(args["token"]));
      const item = store.fileItems.find((x) => x.id === num(args["id"]) && x.accountId === account.id);
      if (!item) throw new Error("Yeh file item aap ke account mein nahi mila. / This file item was not found in your account.");
      item.status = str(args["status"]) || item.status;
      item.expiryDate = nullStr(args["expiryDate"]);
      if (typeof args["name"] === "string" && args["name"]) item.name = args["name"];
      if (typeof args["note"] === "string") item.note = args["note"];
      saveStore(store);
      return { ok: true };
    }
    case "deleteFileItem": {
      const account = await requireAccount(store, optStr(args["token"]));
      store.fileItems = store.fileItems.filter(
        (x) => !(x.id === num(args["id"]) && x.accountId === account.id),
      );
      saveStore(store);
      return { ok: true };
    }
    case "saveScamCheck": {
      const account = await requireAccount(store, optStr(args["token"]));
      const row = {
        id: store.nextId++, accountId: account.id,
        title: str(args["title"]), verdict: str(args["verdict"]), createdAt: Date.now(),
      };
      store.scamChecks.push(row);
      saveStore(store);
      return { id: row.id };
    }
    case "saveVault": {
      const account = await requireAccount(store, optStr(args["token"]));
      store.vaults[String(account.id)] = str(args["ciphertext"]);
      saveStore(store);
      return { ok: true };
    }
    case "deleteAllMyData": {
      const account = await requireAccount(store, optStr(args["token"]));
      store.applications = store.applications.filter((a) => a.accountId !== account.id);
      store.saved = store.saved.filter((x) => x.accountId !== account.id);
      store.fileItems = store.fileItems.filter((x) => x.accountId !== account.id);
      store.scamChecks = store.scamChecks.filter((x) => x.accountId !== account.id);
      store.sessions = store.sessions.filter((s) => s.accountId !== account.id);
      delete store.profiles[String(account.id)];
      delete store.vaults[String(account.id)];
      store.accounts = store.accounts.filter((a) => a.id !== account.id);
      saveStore(store);
      return { ok: true };
    }
    case "searchUniversities": {
      const data = await loadUniversities();
      const q = str(args["query"]).trim().toLowerCase();
      const country = str(args["country"]).trim().toLowerCase();
      const limit = Math.min(50, Math.max(1, num(args["limit"]) || 20));
      const offset = Math.max(0, num(args["offset"]));
      const terms = q.split(/\s+/).filter(Boolean);
      const scored: { r: UniversityRecord; score: number }[] = [];
      for (const r of data.records) {
        if (country && r.country.toLowerCase() !== country) continue;
        if (terms.length === 0) { scored.push({ r, score: 1 }); continue; }
        const hay = `${r.name} ${r.country} ${r.stateProvince} ${r.domains.join(" ")} ${r.webPages.join(" ")}`.toLowerCase();
        if (!terms.every((t) => hay.includes(t))) continue;
        const name = r.name.toLowerCase();
        const score = name === q ? 100 : name.startsWith(q) ? 80 : name.includes(q) ? 60
          : r.domains.some((d) => d.toLowerCase().includes(q)) ? 50 : 20;
        scored.push({ r, score });
      }
      scored.sort((a, b) => b.score - a.score || a.r.country.localeCompare(b.r.country) || a.r.name.localeCompare(b.r.name));
      return {
        totalInstitutions: data.records.length,
        totalCountries: data.countries.length,
        totalMatches: scored.length,
        countries: data.countries,
        sourceUrl: UNIVERSITY_SOURCE_URL,
        repoUrl: UNIVERSITY_REPO_URL,
        fetchedAt: new Date(data.fetchedAt).toISOString(),
        stale: data.stale,
        results: scored.slice(offset, offset + limit).map((x) => x.r),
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
        cnicMasked: account?.cnicMasked ?? "",
        mobileMasked: account?.mobileMasked ?? "",
        gmailMasked: account?.gmailMasked ?? "",
        gmailVerified: false,
        smsConfigured: false,
        googleConfigured: false,
      };
    }
    case "createAccount": {
      const cnic = digitsOnly(str(args["cnic"]));
      const existing = await accountByCnic(store, cnic);
      if (existing) throw new Error("Is CNIC ka account pehle se bana hua hai — login karein. / An account with this CNIC already exists — please log in.");
      if (cnic.length !== 13) throw new Error("CNIC 13 digits ka hona chahiye (masalan 35202-1234567-1). / CNIC must be 13 digits.");
      const mobile = normalizeMobile(str(args["mobile"]));
      if (!/^03\d{9}$/.test(mobile)) throw new Error("Mobile number sahi likhein (masalan 0300-1234567). / Enter a valid Pakistani mobile number.");
      checkPassword(str(args["password"]));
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
      saveStore(store);
      const token = await startSession(store, account.id);
      return { token, cnicMasked: account.cnicMasked, mobileMasked: account.mobileMasked, gmailMasked: account.gmailMasked ?? "" };
    }
    case "logout": {
      const hash = await sha256Hex(`session:${str(args["token"])}`);
      store.sessions = store.sessions.filter((s) => s.tokenHash !== hash);
      saveStore(store);
      return { ok: true };
    }
    case "listSessions": {
      const account = await requireAccount(store, optStr(args["token"]));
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
      const account = await requireAccount(store, optStr(args["token"]));
      store.sessions = store.sessions.filter((s) => s.accountId !== account.id);
      saveStore(store);
      return { ok: true };
    }
    case "linkGmail": {
      const account = await requireAccount(store, optStr(args["token"]));
      const email = str(args["email"]).trim().toLowerCase();
      const hash = await sha256Hex(`gmail:${email}`);
      const other = store.accounts.find((a) => a.gmailHash === hash && a.id !== account.id);
      if (other) throw new Error("Yeh Gmail kisi aur account ke saath link hai. / This Gmail is linked to a different account.");
      if (account.gmailHash && account.gmailHash !== hash) {
        throw new Error("Is account ke saath pehle se ek aur Gmail link hai. Pehle woh hatayein, phir naya link karein. / A different Gmail is already linked to this account.");
      }
      account.gmailHash = hash;
      account.gmailMasked = maskEmail(email);
      saveStore(store);
      return { gmailMasked: account.gmailMasked, gmailVerified: false, googleConfigured: false };
    }
    case "unlinkGmail": {
      const account = await requireAccount(store, optStr(args["token"]));
      account.gmailHash = null;
      account.gmailMasked = null;
      saveStore(store);
      return { ok: true };
    }
    case "requestMobileRecovery": {
      const account = await accountByCnic(store, digitsOnly(str(args["cnic"])));
      if (!account) throw new Error("CNIC ya registered mobile match nahi hua. / CNIC or registered mobile did not match.");
      assertNotLocked(account);
      const mobileOk = (await sha256Hex(`mobile:${normalizeMobile(str(args["mobile"]))}`)) === account.mobileHash;
      if (!mobileOk) {
        registerFailure(store, account);
        throw new Error("CNIC ya registered mobile match nahi hua. / CNIC or registered mobile did not match.");
      }
      // Same honesty as the server: no SMS provider is connected, so no
      // code is sent and smsConfigured stays false.
      return { smsConfigured: false, mobileMasked: account.mobileMasked };
    }
    case "requestEmailRecovery": {
      const hash = await sha256Hex(`gmail:${str(args["email"]).trim().toLowerCase()}`);
      const account = store.accounts.find((a) => a.gmailHash === hash);
      if (!account) throw new Error("Yeh Gmail kisi account se link nahi hai. / This Gmail is not linked to any account.");
      return { emailConfigured: false, gmailMasked: account.gmailMasked ?? "" };
    }
    case "resetPasswordWithCode": {
      const account = await accountByCnic(store, digitsOnly(str(args["cnic"])));
      if (!account) throw new Error("Code ghalat hai ya expire ho gaya hai. / Code is wrong or expired.");
      assertNotLocked(account);
      checkPassword(str(args["newPassword"]));
      const codeOk = !!account.recoveryCodeHash
        && (await sha256Hex(`code:${str(args["code"])}`)) === account.recoveryCodeHash
        && !!account.recoveryCodeExpires && account.recoveryCodeExpires > Date.now();
      if (!codeOk) {
        account.recoveryAttempts += 1;
        if (account.recoveryAttempts >= 5) account.recoveryCodeHash = null;
        saveStore(store);
        throw new Error("Code ghalat hai ya expire ho gaya hai. / Code is wrong or expired.");
      }
      const salt = randomB64(16);
      account.passwordSalt = salt;
      account.passwordHash = await pbkdf2(str(args["newPassword"]), salt);
      account.recoveryCodeHash = null;
      account.recoveryCodeExpires = null;
      account.recoveryAttempts = 0;
      account.failedAttempts = 0;
      account.lockedUntil = null;
      store.sessions = store.sessions.filter((s) => s.accountId !== account.id);
      saveStore(store);
      return { ok: true };
    }
    case "resetPasswordWithRecoveryKey": {
      const account = await accountByCnic(store, digitsOnly(str(args["cnic"])));
      if (!account) throw new Error("CNIC ya recovery key ghalat hai. / CNIC or recovery key is incorrect.");
      assertNotLocked(account);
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
      const account = await requireAccount(store, optStr(args["token"]));
      checkPassword(str(args["newPassword"]));
      if ((await pbkdf2(str(args["currentPassword"]), account.passwordSalt)) !== account.passwordHash) {
        registerFailure(store, account);
        throw new Error("Mojooda password ghalat hai. / Current password is incorrect.");
      }
      const salt = randomB64(16);
      account.passwordSalt = salt;
      account.passwordHash = await pbkdf2(str(args["newPassword"]), salt);
      saveStore(store);
      return { ok: true };
    }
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
 * Fetch wrapper for the action client: on a static host (GitHub Pages)
 * every action runs locally in the browser. Anywhere else the real server
 * answers; only if ./actions is plainly absent (404/405 with a non-JSON
 * body, or a network failure) does the local engine take over, so the
 * Muse space behaviour is unchanged.
 */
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

  const runLocal = async (): Promise<Response> => {
    try {
      const data = await runLocalAction(action, args);
      return new Response(JSON.stringify({ data }), {
        status: 200,
        headers: { "content-type": "application/json" },
      });
    } catch (e) {
      const message = e instanceof Error ? e.message : "Something went wrong. Please try again.";
      return new Response(JSON.stringify({ error: message }), {
        status: 400,
        headers: { "content-type": "application/json" },
      });
    }
  };

  if (!action) return fetch(input, init);
  if (isStaticHost()) return runLocal();

  let response: Response;
  try {
    response = await fetch(input, init);
  } catch {
    return runLocal();
  }
  if (response.ok) return response;
  if (response.status === 404 || response.status === 405 || response.status === 501) {
    const text = await response.clone().text().catch(() => "");
    let isJson = false;
    try { JSON.parse(text); isJson = true; } catch { isJson = false; }
    if (!isJson) return runLocal();
  }
  return response;
};
