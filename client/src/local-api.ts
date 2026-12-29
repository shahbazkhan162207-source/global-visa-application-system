// Optional login + static-host mode (owner order 29 Dec 2026:
// "login ko optional rakho" — everything works without login; login
// only adds updates, account-saved data and signed-in tools).
//
// No screen ever shows a login wall: home country, purpose,
// destination, eligibility answers, the Guide and tools all open for
// guests. Signed-in
// personal data lives server-side per account; anything saved on
// this device before login merges into the account at login and is
// never deleted. On the static GitHub Pages copy there is no server
// database: Google login starts at public launch (owner Google app
// + domain), the gate says so honestly, and no login is ever faked.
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
/* Device-local profile before login (27 Dec 2026): pre-login personal
   rows are stored under accountId 0 on this device. Rows saved earlier
   under a local account on this same device stay visible and editable —
   opening the system must never hide or delete a person's saved data. */
const OPEN_ACCOUNT_ID = 0;
async function requireRealAccount(store: LocalStore, token: string | undefined): Promise<LocalAccount> {
  const accountId = await resolveAccountId(store, token);
  const account = accountId === null ? undefined : store.accounts.find((a) => a.id === accountId);
  if (!account) throw new Error("Yeh account action login ke baghair nahi ho sakta. / This account action needs a signed-in account.");
  return account;
}

/* ---------- official updates watchlist (same fixed URLs as the server) ---------- */
const WATCHLIST: { title: string; url: string; source: string; category: string; note: string }[] = [
  { title: "Pakistan Hajj scheme announcements — Ministry of Religious Affairs", url: "https://www.mora.gov.pk/LatestNews", source: "mora.gov.pk", category: "hajj-umrah", note: "OPEN (checked 28 Dec 2026, mora.gov.pk official list): Hajj 2027 Pakistan Government scheme registration reopened 21 December 2026 (MoRA notice 18/12/2026), first-come, first-served. No official closing date or seat count is announced — it can close as soon as seats finish, so check the official portal (Pak Hajj app / hajj.mora.gov.pk) immediately. Guidance only: register and pay yourself on the official app/portal; never pay anyone outside it." },
  { title: "Umrah visa and permits — Nusuk (official Saudi platform)", url: "https://www.nusuk.sa/en/umrah-visa/", source: "nusuk.sa", category: "hajj-umrah", note: "Official Umrah visa route and free permits. Never pay anyone for a permit." },
  { title: "Umrah visa fees and rules — KSA Visa (official)", url: "https://ksavisa.sa/visa/umrah/details", source: "ksavisa.sa", category: "hajj-umrah", note: "Official Umrah visa fee and validity rules." },
  { title: "Hajj/Umrah services and permits — Saudi Ministry of Hajj and Umrah", url: "https://haj.gov.sa/en/E-Services/Umrah-Permit-Application?sc_lang=en", source: "haj.gov.sa", category: "hajj-umrah", note: "Official Umrah permit service (free)." },
  { title: "KAUST Fall 2027 admission — Round 2 deadline 3 January 2027; Round 3 opens 4 January, deadline 21 March 2027 (Saudi Arabia)", url: "https://admissions.kaust.edu.sa/how-to-apply/admission-timelines", source: "admissions.kaust.edu.sa", category: "scholarship", note: "OPEN (checked 28 Dec 2026): Round 2 deadline 3 January 2027, then Round 3 opens 4 January 2027 with deadline 21 March 2027 — KAUST does NOT fully close on 3 January. Dates are tentative and may change; no closing hour is stated, so submit well before your round deadline. References are expected within 7 calendar days after your round deadline — warn your 3 referees now." },
  { title: "Erasmus Mundus Joint Masters — no single deadline, each programme has its own (Multiple countries (Erasmus+))", url: "https://erasmus-plus.ec.europa.eu/opportunities/opportunities-for-individuals/students/erasmus-mundus-joint-masters", source: "erasmus-plus.ec.europa.eu", category: "scholarship", note: "OPEN SEASON (checked 27 Dec 2026): No single deadline — each programme has its own; most close Oct–Jan; check your programme's official page. Apply directly to the programme/consortium, never to the European Commission; scholarship deadlines are often earlier than self-funded deadlines. Official catalogue: https://www.eacea.ec.europa.eu/scholarships/erasmus-mundus-catalogue_en" },
  { title: "Mundus Journalism 2027–2029 (Erasmus Mundus) — application deadline 10 January 2027, 13:00 CET (Multiple countries (Erasmus+))", url: "https://mundusjournalism.com/admissions", source: "mundusjournalism.com", category: "scholarship", note: "OPEN (checked 29 Dec 2026): Mundus Journalism 2027–2029 applications 1 November 2026–10 January 2027, 13:00 CET (5:00 PM Pakistan time). This date is ONLY for the Mundus Journalism programme — Erasmus Mundus has no single deadline; every programme has its own (most close October–January), so check your programme's official site today. 10–15 Erasmus Mundus scholarships expected, all nationalities; results by 1 March 2027; IT support only until 8 January 2027, 12:00 CET." },
  { title: "Flood Risk Management (Erasmus Mundus) — Partner Countries scholarship deadline 3 January 2027, 23:59 CET; Programme Countries 7 February 2027 (Multiple countries (Erasmus+))", url: "https://www.floodriskmaster.org/apply", source: "floodriskmaster.org", category: "scholarship", note: "OPEN (checked 29 Dec 2026): Flood Risk Management scholarship deadline for Partner Countries is 3 January 2027, 23:59 CET; Programme Countries (and Albania, Bosnia and Herzegovina, Kosovo, Montenegro) close 7 February 2027, 23:59 CET — check your category on the official Scholarships page, do not assume. This date is ONLY for this programme — Erasmus Mundus has no single deadline; every programme has its own. After your scholarship deadline, applications are only for academic admission, not a scholarship. English result late? Upload by 1 February 2027, re-submit and email the programme. Outcome beginning of April 2027." },
  { title: "GroundwatCh — Groundwater and Global Change (Erasmus Mundus) — Partner Countries scholarship deadline 3 January 2027, 23:59 Dutch time; Programme Countries 7 February 2027 (Multiple countries (Erasmus+))", url: "https://www.groundwatermaster.eu/scholarships", source: "groundwatermaster.eu", category: "scholarship", note: "OPEN (checked 29 Dec 2026): GroundwatCh scholarship deadline for Partner Countries is 3 January 2027, 23:59 Dutch time; Programme Countries close 7 February 2027, 23:59 Dutch time — nationality decides your category (official list on the programme page; Partner Countries are all other countries). This date is ONLY for this programme — Erasmus Mundus has no single deadline; every programme has its own. No separate scholarship form: select 'Erasmus Mundus scholarship' at the funding question. About 15 scholarships per year, participation costs plus €1,400/month for 2 years. Outcome April 2027." },
  { title: "CYBERSURE — Cybersecurity and Assurance (Erasmus Mundus) — application deadline 4 January 2027, 23:59 GMT+1 (Multiple countries (Erasmus+))", url: "https://www.cybersure-master.eu/admission", source: "cybersure-master.eu", category: "scholarship", note: "OPEN (checked 29 Dec 2026): CYBERSURE application deadline 4 January 2027, 23:59 GMT+1 with all documents. This date is ONLY for this programme — Erasmus Mundus has no single deadline; every programme has its own. English test results must reach the Admissions Office by 18 January 2027, no exception. Outside EU/EEA: final degree certificate + consolidated transcripts due by 4 January. Full and partial scholarships; Erasmus Mundus scholarship covers tuition, travel and monthly living allowance (no amount stated on the official page)." },
  { title: "IMSISS — Security, Intelligence and Strategic Studies (Erasmus Mundus) — scholarship deadline 7 January 2027, 13:00 UK time (Multiple countries (Erasmus+))", url: "https://www.securityintelligence-erasmusmundus.eu/apply/", source: "securityintelligence-erasmusmundus.eu", category: "scholarship", note: "OPEN (checked 29 Dec 2026): IMSISS scholarship deadline 7 January 2027, 13:00 UK time, all documents including English proof by then. This date is ONLY for this programme — Erasmus Mundus has no single deadline; every programme has its own. WARNING: you must first hold a conditional or unconditional University of Glasgow offer — 'holding for documents' status at the deadline means you will not be considered for a scholarship at all. Full tuition incl. deposit, insurance and monthly subsistence options on the official funding page. Results April 2027." },
  { title: "Europubhealth+ — European Master in Public Health (Erasmus Mundus) — scholarship deadline 8 January 2027, 13:00 CET, January round only (Multiple countries (Erasmus+))", url: "https://www.europubhealth.org/application-procedure/", source: "europubhealth.org", category: "scholarship", note: "OPEN (checked 29 Dec 2026): Europubhealth+ scholarship deadline 8 January 2027, 13:00 CET — scholarships only in the January round; the 24 March 2027, 13:00 CET deadline is self-funded only, not for a scholarship. This date is ONLY for this programme — Erasmus Mundus has no single deadline; every programme has its own. Language proficiency is mandatory (no review without it), apply on eMundus in English, choose two different countries (neither your residence country at enrolment). Interview 18 February 2027, results mid-March 2027." },
  { title: "GLOCAL — Global Markets, Local Creativities (Erasmus Mundus) — scholarship deadline 14 January 2027, 13:00 UK time (Multiple countries (Erasmus+))", url: "https://globallocal-erasmusmundus.eu/how-to-apply/", source: "globallocal-erasmusmundus.eu", category: "scholarship", note: "OPEN (checked 29 Dec 2026): GLOCAL scholarship deadline 14 January 2027, 13:00 UK time, all tracks; Glasgow online only, no email; all documents including English proof at initial submission, no resubmission; one track only; Track H not recruiting 2027; outcome April 2027. Applying fee: exact fee not confirmed here — check official programme page before paying. Programme-only date; Erasmus Mundus has no single deadline." },
  { title: "Euroculture 2027–2029 (Erasmus Mundus) — scholarship complete application by 15 January 2027 (Multiple countries (Erasmus+))", url: "https://www.euroculturemaster.eu/application-procedure", source: "euroculturemaster.eu", category: "scholarship", note: "OPEN (checked 29 Dec 2026): Euroculture scholarship complete application by 15 January 2027; no closing time stated officially, submit a day early. Bachelor completion proof by 15 January, diploma itself not required then. Humanities/Social Sciences; several fields generally unsuitable; IELTS Academic 6.5 no section below 6.5. Self-funded recommended non-EU/EEA 1 May 2027, EU/EEA 1 June 2027. Applying fee: exact fee not confirmed here — check official page. Programme-only date." },
  { title: "GEM — Geo-information and Earth Observation (Erasmus Mundus) — deadline 15 January 2027, 23:59 CET, no application fee (Multiple countries (Erasmus+))", url: "https://www.gem-msc.eu/apply-to-gem/", source: "gem-msc.eu", category: "scholarship", note: "OPEN (checked 29 Dec 2026): GEM deadline 15 January 2027, 23:59 CET; automatic scholarship consideration, no separate form, NO application fee; one track only, no change; English test completed before deadline, late results not accepted; recorded interview Feb–Mar for top about 25/track; results 31 March 2027. Programme-only date." },
  { title: "CLMCE — Children’s Literature, Media and Cultural Entrepreneurship (Erasmus Mundus) — scholarship deadline 22 January 2027, 13:00 UK time (Multiple countries (Erasmus+))", url: "https://www.gla.ac.uk/postgraduate/erasmusmundus/clmce/howtoapply/", source: "gla.ac.uk", category: "scholarship", note: "OPEN (checked 29 Dec 2026): CLMCE scholarship deadline 22 January 2027, 13:00 UK time; Glasgow online only; 42 days once started; all documents including English at initial submission, no resubmission except final degree if currently studying; outcome April 2027. Self-funded EU/Intl 8 July 2027 23:59 UK, UK 24 August 2027. Applying fee: exact fee not confirmed here — check official page. Programme-only date." },
  { title: "FIPDes — Food Innovation and Product Design (Erasmus Mundus) — first-round online application before 25 January 2027, 14:00 CET (Multiple countries (Erasmus+))", url: "https://www.fipdes.eu/?FIPDes-application-Calendar-Deadlines", source: "fipdes.eu", category: "scholarship", note: "OPEN (checked 29 Dec 2026): FIPDes first round online application before 25 January 2027, 14:00 CET; only first round has Erasmus Mundus scholarship chance; validate application, no post/email documents; results April 2027 latest. Applying fee: exact fee not confirmed here — check official page. Programme-only date." },
  { title: "EPOG-JM — Economic Policies for the Global Bifurcation (Erasmus Mundus) — deadline 27 January 2027, 13:00 Paris time (Multiple countries (Erasmus+))", url: "https://www.epog.eu/admission-and-scholarships/admission/", source: "epog.eu", category: "scholarship", note: "OPEN (checked 29 Dec 2026): EPOG-JM 2-year 2027–2029 deadline 27 January 2027, 13:00 Paris time; interviews March 2027, results end March 2027; separate 1-year EPOG closed, opening March/April expected — do not confuse. Applying fee: exact fee not confirmed here — check official page. Programme-only date." },
  { title: "GLODEP — Global Development Policy (Erasmus Mundus) — 1st scholarship call to 31 January 2027 (Multiple countries (Erasmus+))", url: "https://glodep.eu/admission/criteria-and-requirements/", source: "glodep.eu", category: "scholarship", note: "OPEN (checked 29 Dec 2026): GLODEP 1st call 5 November 2026–31 January 2027 for EMJM/GLODEP scholarship seekers; no closing time stated officially, submit a day early. 2nd call 1 February–15 March 2027 self-paid only. Applying fee: exact fee not confirmed here — check official page. Programme-only date; follow programme page, not generic deadlines." },
    { title: "Stipendium Hungaricum 2027/28 — both portals close 1 Feb 2027: HEC 16:00 PKT, Tempus 14:00 CET (Hungary)", url: "https://stipendiumhungaricum.hu/news/application-deadline-extended-to-1-february-2027-important-updates-for-applicants/", source: "stipendiumhungaricum.hu", category: "scholarship", note: "OPEN — CONFIRMED (HEC announcement 23 Dec 2026; Tempus news 22 Dec 2026): both portals close 1 February 2027 (HEC 16:00 PKT; Tempus 14:00 CET). 15 January 2027 was the original date — extended to 1 February 2027. BOTH portals mandatory (scholarship.hec.gov.pk and apply.stipendiumhungaricum.hu); HAT/USAT minimum 50% mandatory (HAT validity 2 years, USAT 1 year). Finish both well before 1 February." },
  { title: "Chinese Government Scholarship (CSC) 2027-28 via HEC — 61 seats for Pakistan, HEC portal deadline 5 January 2027, 4:00 PM Pakistan time (China)", url: "https://www.hec.gov.pk/english/HECAnnouncements/Pages/cgs.aspx", source: "hec.gov.pk", category: "scholarship", note: "OPEN (checked 28 Dec 2026): 61 seats for Pakistan (25 Bachelors, 21 Masters, 15 PhD). Apply on BOTH portals: HEC scholarship portal (scholarship.hec.gov.pk) AND campuschina.org (Type A) — one portal alone is not complete. Only applications marked SUBMITTED on the HEC portal are considered; SAVED ones are not. HEC deadline 5 January 2027, 4:00 PM Pakistan time." },
    { title: "France Excellence Eiffel Scholarship 2027 — 6 January 2027 is institution-only, NOT the student deadline (France)", url: "https://www.campusfrance.org/en/actu/call-for-france-excellence-eiffel-applications-2027", source: "campusfrance.org", category: "scholarship", note: "OPEN (checked 29 Dec 2026, official Campus France call page): headline says open until 8 January 2027, body says 6 January 2027 and exclusively for French higher education institutions — applications must be submitted solely by the institutions, a student cannot apply directly. 6 JANUARY 2027 IS NOT YOUR DEADLINE: it is the institution's date to send the file to Campus France (treat 6 January as the safe institution date). Your real deadline is your French institution's earlier internal deadline, and many may already have passed in November–December 2026 — contact its International Relations office immediately and confirm your internal deadline. Results from 12 April 2027." },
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
/* Search index built ONCE when the directory loads (performance pass
   27 Dec 2026): lowercase haystack per record + records pre-sorted by
   country/name, so each search is a fast scan + score sort of matches
   only — not 10k string rebuilds and a full localeCompare sort. */
interface UniversityIndexEntry { r: UniversityRecord; hay: string; nameLower: string; countryLower: string }
let universityCache: { records: UniversityRecord[]; index: UniversityIndexEntry[]; countries: string[]; fetchedAt: number } | null = null;

function asStringArray(v: unknown): string[] {
  if (!Array.isArray(v)) return [];
  return v.filter((x): x is string => typeof x === "string" && x.trim().length > 0).map((x) => x.trim());
}
async function loadUniversities(): Promise<{ records: UniversityRecord[]; index: UniversityIndexEntry[]; countries: string[]; fetchedAt: number; stale: boolean }> {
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
    const index = records.map((r) => ({
      r,
      hay: `${r.name} ${r.country} ${r.stateProvince} ${r.domains.join(" ")} ${r.webPages.join(" ")}`.toLowerCase(),
      nameLower: r.name.toLowerCase(),
      countryLower: r.country.toLowerCase(),
    }));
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
      // Pre-login: every personal row saved on THIS device is the
      // user's own — including rows saved earlier under a local account
      // on this device. Nothing is hidden behind a login, nothing deleted.
      const profile = store.profiles[String(OPEN_ACCOUNT_ID)]
        ?? Object.values(store.profiles)[0];
      const vaultCiphertext = store.vaults[String(OPEN_ACCOUNT_ID)]
        ?? Object.values(store.vaults)[0] ?? "";
      return {
        applications: store.applications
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
        saved: store.saved.slice().reverse()
          .map((x) => ({ id: x.id, kind: x.kind, refId: x.refId, title: x.title, deadline: x.deadline })),
        fileItems: store.fileItems
          .map((x) => ({ id: x.id, name: x.name, category: x.category, status: x.status, expiryDate: x.expiryDate, note: x.note })),
        scamChecks: store.scamChecks.slice().reverse().slice(0, 20)
          .map((x) => ({ id: x.id, title: x.title, verdict: x.verdict, createdAt: new Date(x.createdAt).toISOString() })),
        vaultCiphertext,
        authenticated: true,
      };
    }
    case "refreshVisaUpdates": {
      store.updatesCheckedAt = Date.now();
      saveStore(store);
      return { status: refreshStatusShape(store.updatesCheckedAt) };
    }
    case "createApplication": {
      const checklistRaw = Array.isArray(args["checklist"]) ? args["checklist"] : [];
      const now = Date.now();
      const app: LocalApplication = {
        id: store.nextId++, accountId: OPEN_ACCOUNT_ID,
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
      const app = store.applications.find((a) => a.id === num(args["id"]));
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
      let found = false;
      for (const app of store.applications) {
        const item = app.checklist.find((c) => c.id === num(args["itemId"]));
        if (item) { item.done = args["done"] === true; found = true; }
      }
      if (!found) throw new Error("Yeh checklist item is device par nahi mila. / This checklist item was not found on this device.");
      saveStore(store);
      return { ok: true };
    }
    case "deleteApplication": {
      const before = store.applications.length;
      store.applications = store.applications.filter((a) => a.id !== num(args["id"]));
      if (store.applications.length === before) {
        throw new Error("Yeh application is device par nahi mili. / This application was not found on this device.");
      }
      saveStore(store);
      return { ok: true };
    }
    case "saveProfile": {
      store.profiles[String(OPEN_ACCOUNT_ID)] = {
        profileJson: str(args["profileJson"]), cvJson: str(args["cvJson"]),
      };
      saveStore(store);
      return { ok: true };
    }
    case "toggleSaved": {
      const kind = str(args["kind"]); const refId = str(args["refId"]);
      const idx = store.saved.findIndex((x) => x.kind === kind && x.refId === refId);
      if (idx >= 0) {
        store.saved.splice(idx, 1);
        saveStore(store);
        return { saved: false };
      }
      store.saved.push({
        id: store.nextId++, accountId: OPEN_ACCOUNT_ID, kind, refId,
        title: str(args["title"]), deadline: nullStr(args["deadline"]),
      });
      saveStore(store);
      return { saved: true };
    }
    case "addFileItem": {
      const item = {
        id: store.nextId++, accountId: OPEN_ACCOUNT_ID,
        name: str(args["name"]), category: str(args["category"]) || "Other",
        status: str(args["status"]) || "needed",
        expiryDate: nullStr(args["expiryDate"]), note: str(args["note"]),
      };
      store.fileItems.push(item);
      saveStore(store);
      return { id: item.id };
    }
    case "updateFileItem": {
      const item = store.fileItems.find((x) => x.id === num(args["id"]));
      if (!item) throw new Error("Yeh file item is device par nahi mila. / This file item was not found on this device.");
      item.status = str(args["status"]) || item.status;
      item.expiryDate = nullStr(args["expiryDate"]);
      if (typeof args["name"] === "string" && args["name"]) item.name = args["name"];
      if (typeof args["note"] === "string") item.note = args["note"];
      saveStore(store);
      return { ok: true };
    }
    case "deleteFileItem": {
      const before = store.fileItems.length;
      store.fileItems = store.fileItems.filter((x) => x.id !== num(args["id"]));
      if (store.fileItems.length === before) {
        throw new Error("Yeh file item is device par nahi mila. / This file item was not found on this device.");
      }
      saveStore(store);
      return { ok: true };
    }
    case "saveScamCheck": {
      const row = {
        id: store.nextId++, accountId: OPEN_ACCOUNT_ID,
        title: str(args["title"]), verdict: str(args["verdict"]), createdAt: Date.now(),
      };
      store.scamChecks.push(row);
      saveStore(store);
      return { id: row.id };
    }
    case "saveVault": {
      store.vaults[String(OPEN_ACCOUNT_ID)] = str(args["ciphertext"]);
      saveStore(store);
      return { ok: true };
    }
    case "deleteAllMyData": {
      // Explicit user action only: remove every personal row on this
      // device (open profile + any earlier local account rows).
      store.applications = [];
      store.saved = [];
      store.fileItems = [];
      store.scamChecks = [];
      store.sessions = [];
      store.profiles = {};
      store.vaults = {};
      store.accounts = [];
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
      for (const e of data.index) {
        if (country && e.countryLower !== country) continue;
        if (terms.length === 0) { scored.push({ r: e.r, score: 1 }); continue; }
        if (!terms.every((t) => e.hay.includes(t))) continue;
        const score = e.nameLower === q ? 100 : e.nameLower.startsWith(q) ? 80 : e.nameLower.includes(q) ? 60
          : e.r.domains.some((d) => d.toLowerCase().includes(q)) ? 50 : 20;
        scored.push({ r: e.r, score });
      }
      scored.sort((a, b) => b.score - a.score);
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
      const saved = store.saved.filter((x) => x.accountId === account.id || x.accountId === OPEN_ACCOUNT_ID);
      let preferred: string[] = [];
      try {
        const profile = store.profiles[String(account.id)] ?? store.profiles[String(OPEN_ACCOUNT_ID)];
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
    case "mergeDeviceData":
      // Static copy: device data already lives here; nothing to merge.
      return { ok: true, mergedApplications: 0, mergedSaved: 0, mergedFileItems: 0 };
    case "subscribeEmailAlerts": {
      // Static host (no server): keep the subscription on this device
      // only and say so — it joins the real follow-up group when the
      // person subscribes again on the live site. Never fake-sent.
      const email = str(args["email"]).trim().toLowerCase();
      const purpose = str(args["purpose"]) || "study";
      const dest = str(args["destination"]).trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
      const groupKey = `${purpose}:${dest || "any-country"}`;
      const token = randomB64(24);
      try { localStorage.setItem("visa-alert-local", JSON.stringify({ email, groupKey, at: Date.now() })); } catch { /* private mode */ }
      const [name = "", domain = ""] = email.split("@");
      return { ok: true, groupKey, status: "saved_on_device", unsubscribeToken: token, emailMasked: `${name.slice(0, 2)}•••@${domain}` };
    }
    case "unsubscribeEmailAlerts": {
      try { localStorage.removeItem("visa-alert-local"); } catch { /* private mode */ }
      return { ok: true };
    }
    case "getSystemStatus":
      // Static/device copy: honestly report no server backend here.
      return { backendLive: false, databaseLive: false, updatesTotal: 0,
        updatesLatestAt: null, checkedAt: new Date().toISOString(),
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
 * Fetch wrapper for the action client — optional login (29 Dec 2026).
 *
 * Before login, personal saves run locally on this device and merge into the account at login
 * (open profile above), so every feature works without an account;
 * a signed-in account's personal saves go to the server backend
 * database (per-account partition) — see PERSONAL_ACTIONS below.
 * Public actions (official updates, universities, research) still use
 * the real server when there is one. getDashboard merges the server's
 * public feed (+ any personal rows saved on the server earlier under a
 * session token, so old data still shows) with this device's local
 * personal rows. Local row ids are presented with a large offset in
 * the merged dashboard so they can never collide with server row ids;
 * id-based personal actions strip the offset and run locally, while a
 * plain id with a session token is an older server row and goes to the
 * server. On a static host (GitHub Pages) everything runs locally.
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
    authenticated: true,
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

  if (action === "getDashboard") {
    const response = await runServer();
    if (response?.ok) {
      try {
        const payload = (await response.clone().json()) as { data?: unknown };
        if (payload.data && typeof payload.data === "object") {
          const local = (await runLocalAction(action, args)) as Row;
          return jsonResponse(mergeDashboard(payload.data as Row, local));
        }
      } catch { /* fall through to local-only dashboard */ }
    }
    return runLocal();
  }

  if (PERSONAL_ACTIONS.has(action)) {
    const token = optStr(args["token"]);
    if (action === "deleteAllMyData") {
      // Delete older server-saved data too when a session token exists,
      // then this device's local data. No token = local only.
      if (token) await runServer();
      return runLocal();
    }
    const idField = ID_FIELD[action];
    const rawId = idField ? num(args[idField]) : 0;
    if (idField && rawId >= LOCAL_ID_OFFSET) {
      return runLocal({ ...args, [idField]: rawId - LOCAL_ID_OFFSET });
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
          // Stale/expired token: clear it and save on this device so
          // the person never loses work to a dead session.
          try { localStorage.removeItem("visa-session-token"); } catch { /* private mode */ }
          return runLocal({ ...args, token: undefined });
        }
        return response;
      }
      return runLocal();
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
