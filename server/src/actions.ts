import {
defineAction,
refreshData,
refreshStatus,
refreshStatusSchema,
z,
type ActionsModule,
type Ctx,
} from "@hatch/space-sdk";
import { and, asc, desc, eq, sql } from "drizzle-orm";
import * as schema from "./schema";
import { AuthActions, appleConfigured, googleConfigured, requireAccountId, resolveAccountId } from "./auth";
import {
  ACCOUNT_LIMITS, assertBurst, assertUnderLimit, isoDateOrNull,
  jsonObjectString, maskEmail,
} from "./guards";
import {
  classifyOfficialItem, countryFromTitle, deriveLearnings, extractDeadline,
  extractFee, isScamJobText, normalizeSignalKey, shortHash, sourcePriority,
} from "./automation-core";
import {
  prepareUniversityIndex, searchPreparedUniversities,
  type DirectoryUniversity, type PreparedUniversity,
} from "./university-search-core";

const UPDATES_KEY = "visa-updates";

/* Global university directory.
   Source: Hipo university-domains-list (MIT licence), raw JSON tested
   17 Dec 2026: 10,278 records / 201 countries. This is broad but NOT every
   university in the world (~21,000 recognised / up to ~32,000 broader).
   Fields complete: name, country, alpha code, domains, web pages.
   Partial: state/province sometimes. Not in source: city, government/private,
   fields, levels, tuition, scholarships, language, deadlines, recognition —
   the UI marks those "check official university site", never guesses.
   Recognition checking links to WHED (IAU/UNESCO); WHED bulk data is not
   copied (IP/permission). Daily refresh re-fetches and re-verifies counts. */
const UNIVERSITY_SOURCE_URL =
  "https://raw.githubusercontent.com/Hipo/university-domains-list/master/world_universities_and_domains.json";
const UNIVERSITY_REPO_URL = "https://github.com/Hipo/university-domains-list";
type UniversityRecord = DirectoryUniversity;
/* Search index built ONCE when the directory loads, by the shared
   university-search-core (31 Dec 2026): normalised name/country/
   domain tokens per record + records pre-sorted by country/name, so
   each search — including type-ahead suggestions and close-spelling
   matches — is a fast scan of prepared tokens, never 10k string
   rebuilds. The same core runs in the static copy and the client,
   so search behaviour cannot drift between surfaces. */
let universityCache: { records: UniversityRecord[]; index: PreparedUniversity[]; countries: string[]; fetchedAt: number } | null = null;
const UNIVERSITY_TTL_MS = 24 * 60 * 60 * 1000;

function asStringArray(v: unknown): string[] {
  if (!Array.isArray(v)) return [];
  return v.filter((x): x is string => typeof x === "string" && x.trim().length > 0).map((x) => x.trim());
}

/* Durable directory snapshot (31 Dec 2026): the last verified copy
   lives in the database (university_directory_snapshot, one row), so
   a cold start with the source unreachable still searches the last
   verified directory — honestly marked stale — instead of failing.
   A snapshot is written ONLY from a fresh fetch that passed the
   record-count sanity check, and read back ONLY if its checksum and
   counts still match. Best-effort both ways: a database hiccup must
   never break a live search. */
function directoryChecksum(payload: string): string {
  let h1 = 5381; let h2 = 52711;
  for (let i = 0; i < payload.length; i++) {
    const c = payload.charCodeAt(i);
    h1 = ((h1 << 5) + h1 + c) >>> 0;
    h2 = ((h2 << 5) + h2) ^ c;
  }
  return `${payload.length}:${h1.toString(36)}:${(h2 >>> 0).toString(36)}`;
}

async function saveDirectorySnapshot(ctx: Ctx, records: UniversityRecord[], countries: string[], fetchedAt: number): Promise<void> {
  try {
    const payload = JSON.stringify(records);
    const db = ctx.db<typeof schema>();
    await db.insert(schema.universityDirectorySnapshot).values({
      id: 1, sourceUrl: UNIVERSITY_SOURCE_URL, fetchedAt: new Date(fetchedAt),
      recordCount: records.length, countryCount: countries.length,
      checksum: directoryChecksum(payload), payloadJson: payload,
    }).onConflictDoUpdate({
      target: schema.universityDirectorySnapshot.id,
      set: {
        sourceUrl: UNIVERSITY_SOURCE_URL, fetchedAt: new Date(fetchedAt),
        recordCount: records.length, countryCount: countries.length,
        checksum: directoryChecksum(payload), payloadJson: payload,
      },
    });
  } catch { /* snapshot is a safety net, never a search blocker */ }
}

async function loadDirectorySnapshot(ctx: Ctx): Promise<{ records: UniversityRecord[]; index: PreparedUniversity[]; countries: string[]; fetchedAt: number; stale: boolean } | null> {
  try {
    const db = ctx.db<typeof schema>();
    const row = (await db.select().from(schema.universityDirectorySnapshot)
      .where(eq(schema.universityDirectorySnapshot.id, 1)))[0];
    if (!row || row.recordCount < 1000) return null;
    if (directoryChecksum(row.payloadJson) !== row.checksum) return null;
    const parsed: unknown = JSON.parse(row.payloadJson);
    if (!Array.isArray(parsed) || parsed.length !== row.recordCount) return null;
    const records = parsed as UniversityRecord[];
    const countries = [...new Set(records.map((r) => r.country))].sort((a, b) => a.localeCompare(b));
    if (countries.length !== row.countryCount) return null;
    const fetchedAt = row.fetchedAt.getTime();
    universityCache = { records, index: prepareUniversityIndex(records), countries, fetchedAt };
    return { ...universityCache, stale: true };
  } catch { return null; }
}

async function loadUniversities(ctx: Ctx, force: boolean): Promise<{ records: UniversityRecord[]; index: PreparedUniversity[]; countries: string[]; fetchedAt: number; stale: boolean }> {
  const now = Date.now();
  if (!force && universityCache && now - universityCache.fetchedAt < UNIVERSITY_TTL_MS) {
    return { ...universityCache, stale: false };
  }
  try {
    const res = await fetch(UNIVERSITY_SOURCE_URL, { signal: AbortSignal.timeout(30_000) });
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
    await saveDirectorySnapshot(ctx, records, countries, now);
    return { ...universityCache, stale: false };
  } catch (e) {
    if (universityCache) return { ...universityCache, stale: true };
    const snapshot = await loadDirectorySnapshot(ctx);
    if (snapshot) return snapshot;
    throw e instanceof Error ? e : new Error("University directory could not be loaded. Please try again.");
  }
}

const applicationSchema = z.object({
  id: z.number(),
  nationality: z.string(),
  residence: z.string(),
  destination: z.string(),
  purpose: z.string(),
  profileJson: z.string(),
  readinessScore: z.number(),
  stage: z.string(),
  targetDate: z.string().nullable(),
  appointmentDate: z.string().nullable(),
  notes: z.string(),
  createdAt: z.string(),
  updatedAt: z.string(),
  checklist: z.array(
    z.object({
      id: z.number(),
      label: z.string(),
      detail: z.string(),
      done: z.boolean(),
    }),
  ),
});

type AppRow = typeof schema.applications.$inferSelect;
type ItemRow = typeof schema.checklistItems.$inferSelect;

function toApplication(row: AppRow, items: ItemRow[]) {
  return {
    id: row.id,
    nationality: row.nationality,
    residence: row.residence,
    destination: row.destination,
    purpose: row.purpose,
    profileJson: row.profileJson,
    readinessScore: row.readinessScore,
    stage: row.stage,
    targetDate: row.targetDate,
    appointmentDate: row.appointmentDate,
    notes: row.notes,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    checklist: items
      .filter((i) => i.applicationId === row.id)
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map((i) => ({ id: i.id, label: i.label, detail: i.detail, done: i.done === 1 })),
  };
}

/* Official-source gate: an update is shown as exact ONLY when it comes from
   an official government / university / programme domain. Anything else is
   dropped, never presented as an official announcement. */
const OFFICIAL_SUFFIXES = [
  "gov.uk", "canada.ca", "state.gov", "europa.eu", "mne.gov.pt",
  "auswaertiges-amt.de", "homeaffairs.gov.au", "u.ae", "gouv.fr",
  "daad.de", "stipendiumhungaricum.hu", "turkiyeburslari.gov.tr",
  "esteri.it", "kaust.edu.sa", "hbku.edu.qa", "qu.edu.qa",
  "beoe.gov.pk", "oec.gov.pk", "make-it-in-germany.com",
  "mora.gov.pk", "haj.gov.sa", "nusuk.sa", "ksavisa.sa", "hajjinfo.org",
  "nhs.uk", "jobbank.gc.ca", "govt.nz", "ssw.go.jp", "mohre.gov.ae", "hukoomi.gov.qa",
  "enterprise.gov.ie", "thaievisa.go.th", "ica.gov.sg",
  "aus.edu", "aub.edu.lb", "whed.net", "iau.global", "pmdc.pk",
  "universitaly.it", "tpf.hu", "hec.gov.pk",
  "home-affairs.ec.europa.eu", "travel.state.gov", "campusfrance.org",
  "a-star.edu.sg", "emb-japan.go.jp", "adb.org", "apu.ac.jp",
  "mundusjournalism.com", "chevening.org", "nyidanmark.dk",
  "floodriskmaster.org", "groundwatermaster.eu", "cybersure-master.eu",
  "securityintelligence-erasmusmundus.eu", "europubhealth.org",
];
function isOfficialUrl(url: string): boolean {
  try {
    const u = new URL(url);
    /* HTTPS only, and no blanket github.com: the single allowed GitHub
       URL is the exact university-directory repo this system itself
       uses. Anything else on a code host is not an official source. */
    if (u.protocol !== "https:") return false;
    if (u.hostname.toLowerCase() === "github.com") {
      return url.replace(/\/$/, "") === UNIVERSITY_REPO_URL;
    }
    const host = u.hostname.toLowerCase().replace(/^www\./, "");
    if (OFFICIAL_SUFFIXES.some((d) => host === d || host.endsWith(`.${d}`))) return true;
    // Government domains worldwide: .gov.xx / .gob.xx / .gouv.xx / .go.xx
    return /\.(gov|gob|gouv|go)\.[a-z]{2}$/.test(host) || host.endsWith(".gov");
  } catch { return false; }
}

/* Per-viewer burst limits for actions that fan out to web search /
   page fetches or write public rows, so nobody can burn the owner's
   search quota or flood the database by calling them in a loop.
   Shared implementation: guards.ts assertBurst. */
function assertSearchBudget(ctx: { viewer?: unknown }, kind: string, peerMax: number, windowMs: number) {
  assertBurst(ctx, kind, peerMax, windowMs,
    "Bohat zyada searches ho gayi hain — kuch minute ruk kar dobara koshish karein. / Too many searches — please wait a few minutes and try again.");
}

/* ---- Honest feed status helpers (20 Dec 2026 fix) ----
   Rules: disappearing from capped search results is NEVER a closure.
   CLOSED only when the official page itself says applications/
   registration are closed or the deadline has passed. CHANGED only on
   a meaningful diff (fees, dates, rule keywords) — snippet rotation
   and dynamic counts (e.g. BEOE job totals) never mark CHANGED.
   NEW means first seen here; an announcement whose official
   publication date is over 90 days old is never marked NEW. */
const MONTHS: Record<string, number> = {
  january: 0, february: 1, march: 2, april: 3, may: 4, june: 5, july: 6,
  august: 7, september: 8, october: 9, november: 10, december: 11,
  jan: 0, feb: 1, mar: 2, apr: 3, jun: 5, jul: 6, aug: 7, sep: 8, sept: 8,
  oct: 9, nov: 10, dec: 11,
};

type SearchHit = { url?: string; title?: string; snippet?: string; source?: string };
function searchHits(content: unknown): SearchHit[] {
  if (!content || typeof content !== "object" || !("results" in content)) return [];
  const results = (content as { results?: unknown }).results;
  if (!Array.isArray(results)) return [];
  return results.filter((r): r is SearchHit => !!r && typeof r === "object");
}
function canonicalUrl(url: string): string {
  try {
    const u = new URL(url);
    u.hash = "";
    const drop: string[] = [];
    u.searchParams.forEach((_v, k) => { if (/^(utm_|fbclid|gclid|ref$|source$)/i.test(k)) drop.push(k); });
    for (const k of drop) u.searchParams.delete(k);
    return u.toString().replace(/\/$/, "").toLowerCase();
  } catch { return url.toLowerCase(); }
}
/* Per-country fee tables must carry the country in the title — never
   four identical "Visa Application Fees" rows. Country comes from the
   official URL path (e.g. visa-fees.homeoffice.gov.uk/y/cuba/...) or
   an explicit "in <Country>" in the snippet. */
function enrichTitle(title: string, url: string, snippet: string): string {
  const generic = /^(visa application fees?|visa fees?|application fees?|fees?|visa information)$/i.test(title.trim());
  if (!generic) return title;
  let country = "";
  try {
    const parts = new URL(url).pathname.split("/").filter(Boolean);
    const yi = parts.indexOf("y");
    const slug = yi >= 0 ? parts[yi + 1] : undefined;
    if (slug && /^[a-z-]+$/.test(slug)) {
      country = slug.split("-").map((w) => w.length <= 3 ? w.toUpperCase() : w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
      if (country === "UAE") country = "United Arab Emirates (UAE)";
      if (country === "USA") country = "United States (USA)";
    }
  } catch { /* keep generic */ }
  if (!country) {
    const m = snippet.match(/\b(?:in|for)\s+([A-Z][a-z]+(?:\s[A-Z][a-z]+)?)\b/);
    if (m?.[1]) country = m[1] ?? "";
  }
  return country ? `${title.trim()} — ${country}` : title;
}
function topicKey(title: string, url: string): string {
  /* Programme aliases: an old row for the same programme under an
     old URL/title must merge into the current verified row, never
     sit beside it with a stale deadline (Eiffel, 27 Dec 2026). */
  if (/eiffel/i.test(`${title} ${url}`)) return "programme:eiffel-france";
  let host = "";
  try { host = new URL(url).hostname.replace(/^www\./, ""); } catch { /* noop */ }
  return `${host}|${title.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim().slice(0, 90)}`;
}
/* Official publication date stated in the text/URL, or null. Month-only
   dates are stored as the 1st and displayed as month + year. */
function extractPublishedDate(text: string, url: string): Date | null {
  const d = extractPublishedDateRaw(text, url);
  // A future date is a deadline/effective date, never a publication date.
  return d && d.getTime() <= Date.now() ? d : null;
}
function extractPublishedDateRaw(text: string, url: string): Date | null {
  const t = ` ${text} `;
  let m = t.match(/\b(\d{1,2})\s+(January|February|March|April|May|June|July|August|September|October|November|December)\s+(20\d{2})\b/i);
  if (m) return new Date(Date.UTC(Number(m[3] ?? ""), MONTHS[(m[2] ?? "").toLowerCase()] ?? 0, Number(m[1] ?? "")));
  m = t.match(/\b(January|February|March|April|May|June|July|August|September|October|November|December)\s+(\d{1,2}),?\s+(20\d{2})\b/i);
  if (m) return new Date(Date.UTC(Number(m[3] ?? ""), MONTHS[(m[1] ?? "").toLowerCase()] ?? 0, Number(m[2] ?? "")));
  m = t.match(/\b(January|February|March|April|May|June|July|August|September|October|November|December)\s+(20\d{2})\b/i);
  if (m) return new Date(Date.UTC(Number(m[2] ?? ""), MONTHS[(m[1] ?? "").toLowerCase()] ?? 0, 1));
  m = url.match(/\/(20\d{2})\/(0[1-9]|1[0-2])\//);
  if (m) return new Date(Date.UTC(Number(m[1] ?? ""), Number(m[2] ?? "") - 1, 1));
  return null;
}
const RULE_KEYWORDS = [
  "deadline", "fee", "fees", "closed", "open", "eligible", "eligibility",
  "salary", "threshold", "registration", "announcement", "instalment",
  "installment", "refund", "quota", "permit", "sponsorship", "processing",
  "requirement", "documents", "balloting", "first-come", "lump sum",
];
/* Meaningful signature: money amounts, dates, percentages and rule
   keywords only. Dynamic counts and snippet wording are ignored. */
function meaningfulSignature(text: string): string {
  const clean = text
    .replace(/\b\d[\d,]*\s+(jobs?|vacancies|openings|results?|listings?|demands?)\b/gi, " ")
    .replace(/\btotal of\s+\d[\d,]*/gi, " ");
  const tokens = new Set<string>();
  for (const m of clean.matchAll(/(?:£|\$|€|Rs\.?|PKR|USD|EUR|GBP|AED|QAR)\s?[\d,]+(?:\.\d+)?/gi)) {
    tokens.add(m[0] ?? "".toLowerCase().replace(/[\s,]/g, ""));
  }
  for (const m of clean.matchAll(/\b\d{1,2}\s+(?:January|February|March|April|May|June|July|August|September|October|November|December)\s+20\d{2}\b/gi)) {
    tokens.add(m[0] ?? "".toLowerCase().replace(/\s+/g, " "));
  }
  for (const m of clean.matchAll(/\b(?:January|February|March|April|May|June|July|August|September|October|November|December)\s+20\d{2}\b/gi)) {
    tokens.add(m[0] ?? "".toLowerCase().replace(/\s+/g, " "));
  }
  for (const m of clean.matchAll(/\b\d+(?:\.\d+)?%/g)) tokens.add(m[0] ?? "");
  const lower = clean.toLowerCase();
  for (const k of RULE_KEYWORDS) if (lower.includes(k)) tokens.add(`kw:${k}`);
  return [...tokens].sort().join("|").slice(0, 1200);
}
function signatureDiffNote(prevSig: string, nextSig: string): string | null {
  if (!prevSig || !nextSig || prevSig === nextSig) return null;
  const prev = new Set(prevSig.split("|").filter(Boolean));
  const next = new Set(nextSig.split("|").filter(Boolean));
  const added = [...next].filter((x) => !prev.has(x));
  const removed = [...prev].filter((x) => !next.has(x));
  if (added.length === 0 && removed.length === 0) return null;
  const show = (xs: string[]) => xs.slice(0, 6).map((x) => x.replace(/^kw:/, "")).join(", ");
  const parts: string[] = [];
  if (added.length) parts.push(`now mentions: ${show(added)}`);
  if (removed.length) parts.push(`no longer mentions: ${show(removed)}`);
  return `Official fee/date/rule details changed in this check — ${parts.join("; ")}. Open the official page to see the full current wording.`;
}
/* Explicit official closure wording only. Returns the matched phrase. */
function closurePhrase(text: string): string | null {
  const patterns = [
    /applications?\s+(are\s+)?(now\s+)?closed/i,
    /registration\s+(is\s+)?(now\s+)?closed/i,
    /deadline\s+has\s+(now\s+)?passed/i,
    /no longer accepting applications/i,
    /scheme\s+(is\s+)?closed\s+to\s+new/i,
    /intake\s+(is\s+)?closed/i,
    /call\s+(is\s+)?closed/i,
  ];
  for (const p of patterns) {
    const m = text.match(p);
    if (m) {
      const i = Math.max(0, (m.index ?? 0) - 60);
      return text.slice(i, (m.index ?? 0) + (m[0] ?? "").length + 60).replace(/\s+/g, " ").trim();
    }
  }
  return null;
}
/* Standing reference pages (per-country fee tables, statistics /
   refusal-rate pages, child-visitor fee pages) are useful background,
   never announcements: they must never be marked NEW or CHANGED, and
   neither may an announcement whose official date is over 90 days
   old (e.g. a 2023 notice found today). NEW is only for a genuinely
   new official announcement. */
function isReferencePage(title: string, url: string): boolean {
  const t = `${title} ${url}`.toLowerCase();
  return /visa application fees|application fees|visa fees|refusal rate|statistics|statistical|child visitor|visitor.*child|fee table|fees table/.test(t);
}
function neverNewOrChanged(title: string, url: string, publishedAt: Date | null): boolean {
  if (isReferencePage(title, url)) return true;
  return !!publishedAt && Date.now() - publishedAt.getTime() > 90 * 24 * 3600 * 1000;
}
function stripHtml(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&").replace(/&#0?39;|&apos;/g, "'")
    .replace(/&quot;/g, '"').replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ").trim();
}
/* Snippets must never end mid-word (29 Dec 2026 fix: the old hard
   slice(0, 420) cut the Türkiye–IsDB and KAUST notes mid-word and
   could hide the safety fact after the cut). Trim to the last full
   sentence inside the limit when one ends reasonably late, else to
   the last whole word with an ellipsis. Watchlist notes below are
   also written key-facts-first so the safety facts survive. */
function cleanSnippet(text: string, max = 420): string {
  const t = text.replace(/\s+/g, " ").trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, max);
  const sentenceEnd = Math.max(cut.lastIndexOf(". "), cut.lastIndexOf("! "), cut.lastIndexOf("? "));
  if (sentenceEnd >= max * 0.55) return cut.slice(0, sentenceEnd + 1).trim();
  const wordEnd = cut.lastIndexOf(" ");
  const head = (wordEnd > 0 ? cut.slice(0, wordEnd) : cut).trim().replace(/[,;:—-]+$/, "");
  return `${head}…`;
}
interface FeedRow {
  title: string; snippet: string; url: string; source: string; category: string;
  publishedAt: Date | null; signature: string; closureText: string; watchlist: boolean; openUntil?: string; openUntilAt?: string; verifiedAt?: string; fetchFailed?: boolean;
  httpStatus?: number; finalUrl?: string;
}
/* Fixed official URL watchlist — checked directly every run, so the
   feed never depends only on ranked search results and caps. Every
   URL below was verified on its official site (see DATA-PLAN.md). */
const WATCHLIST: { title: string; url: string; source: string; category: string; note: string; openUntil?: string; openUntilAt?: string; verifiedAt?: string }[] = [
  { title: "Pakistan Hajj scheme announcements — Ministry of Religious Affairs", url: "https://www.mora.gov.pk/LatestNews", source: "mora.gov.pk", category: "hajj-umrah", note: "OPEN (checked 28 Dec 2026, mora.gov.pk official list): Hajj 2027 Pakistan Government scheme registration reopened 21 December 2026 (MoRA notice 18/12/2026), first-come, first-served. No official closing date or seat count is announced — it can close as soon as seats finish, so check the official portal (Pak Hajj app / hajj.mora.gov.pk) immediately. Guidance only: register and pay yourself on the official app/portal; never pay anyone outside it." },
  { title: "Umrah visa and permits — Nusuk (official Saudi platform)", url: "https://www.nusuk.sa/en/umrah-visa/", source: "nusuk.sa", category: "hajj-umrah", note: "Official Umrah visa route and free permits. Never pay anyone for a permit." },
  { title: "Umrah visa fees and rules — KSA Visa (official)", url: "https://ksavisa.sa/visa/umrah/details", source: "ksavisa.sa", category: "hajj-umrah", note: "Official Umrah visa fee and validity rules." },
  { title: "Hajj/Umrah services and permits — Saudi Ministry of Hajj and Umrah", url: "https://haj.gov.sa/en/E-Services/Umrah-Permit-Application?sc_lang=en", source: "haj.gov.sa", category: "hajj-umrah", note: "Official Umrah permit service (free)." },
  { title: "KAUST Fall 2027 admission — Round 2 deadline 3 January 2027; Round 3 opens 4 January, deadline 21 March 2027 (Saudi Arabia)", url: "https://admissions.kaust.edu.sa/how-to-apply/admission-timelines", source: "admissions.kaust.edu.sa", category: "scholarship", note: "OPEN — RE-VERIFIED 1 Jan 2027, no date change: Round 2 deadline 3 January 2027 (decisions released by 17 March 2027), then Round 3 opens 4 January 2027 with deadline 21 March 2027 (decisions by 12 May 2027); Fall semester starts 29 August 2027 — KAUST does NOT fully close on 3 January. KAUST says dates are tentative and may change with application volume; no closing hour is stated on the official page, so submit at least one day before your round deadline. Missing 3 January does not end the chance — Round 3 follows. References are expected within 7 calendar days after your round deadline — warn your 3 referees now.", openUntil: "2027-03-21", verifiedAt: "2027-01-01" },
  { title: "Nearest deadlines re-verified 1 Jan 2027 — KAUST, Flood Risk, GroundwatCh (3 Jan), CYBERSURE, GLOBE, ILSPSD (4 Jan); CSC via HEC (5 Jan), Eiffel institution-only (6 Jan) checked 31 Dec 2026 (Multiple countries)", url: "https://www.eacea.ec.europa.eu/scholarships/erasmus-mundus-catalogue_en", source: "eacea.ec.europa.eu", category: "scholarship", note: "OPEN — RE-VERIFIED 1 Jan 2027 on official sources, no date change: KAUST Round 2 deadline 3 Jan 2027 tentative, no closing hour stated — submit at least one day before; Round 3 opens 4 Jan, deadline 21 Mar 2027, decisions by 12 May 2027, tentative. Flood Risk Management Partner Countries (non-European, Pakistan included) 3 Jan 2027, 23:59 CET (03:59 PKT, 4 Jan), Programme Countries 7 Feb 2027, 23:59 CET — 7 Feb is NOT for Partner Countries; English result may be uploaded by 1 Feb 2027 if the application is submitted by 3 Jan; after the scholarship deadline, applications are only for academic admission. GroundwatCh Partner Countries 3 Jan 2027, 23:59 Dutch time/CET (03:59 PKT, 4 Jan), Programme Countries 7 Feb 2027 — 7 Feb is NOT for Partner Countries; after the deadline, academic admission only. CYBERSURE 4 Jan 2027, 23:59 GMT+1 (03:59 PKT, 5 Jan); only English results and recommendation letters may arrive by 18 Jan 2027, all other documents by 4 Jan. GLOBE application period to 4 Jan 2027, no closing time in the official wording — confirm on the official page, do not wait for the last day. ILSPSD scholarship deadline 4 Jan 2027, 23:59 CET (03:59 PKT, 5 Jan); self-funded separately to 31 Mar 2027, 23:59 CEST, no scholarship then. CSC via HEC and Eiffel below were last checked 31 Dec 2026. Chinese Government Scholarship via HEC Pakistan: HEC portal deadline Tuesday 5 Jan 2027, 4:00 pm PKT, 61 seats (25 Bachelor, 21 Master, 15 PhD), only SUBMITTED applications considered, both portals (HEC + CSC Type A) mandatory. Eiffel Excellence: 6 Jan 2027 inclusive is for French institutions only — students cannot apply directly and institution internal deadlines are earlier, often already passed; do not read 6 Jan as a student deadline. Guidance only: apply yourself on each official portal; Viyora collects no fees/documents.", openUntil: "2027-01-06", verifiedAt: "2027-01-01" },
  { title: "Erasmus Mundus Joint Masters — no single deadline, each programme has its own (Multiple countries (Erasmus+))", url: "https://erasmus-plus.ec.europa.eu/opportunities/opportunities-for-individuals/students/erasmus-mundus-joint-masters", source: "erasmus-plus.ec.europa.eu", category: "scholarship", note: "OPEN SEASON (checked 27 Dec 2026): No single deadline — each programme has its own; most close Oct–Jan; check your programme's official page. Apply directly to the programme/consortium, never to the European Commission; scholarship deadlines are often earlier than self-funded deadlines. Official catalogue: https://www.eacea.ec.europa.eu/scholarships/erasmus-mundus-catalogue_en", verifiedAt: "2026-12-27" },
  { title: "PlantHealth (Erasmus Mundus) — first scholarship call ends 31 December 2026, online before 1 January 2027, 00:00 CET (Multiple countries (Erasmus+))", url: "https://www.planthealth.upv.es/web/apply/calendar-deadlines/", source: "planthealth.upv.es", category: "scholarship", note: "NEW (checked 31 Dec 2026): first scholarship call ends 31 December 2026. Deadline: first call 1 Oct–31 Dec 2026; official times conflict — earliest stated 00:00 CET on 31 December 2026 (04:00 PKT, 31 Dec), latest stated Calendar wording 'Online application: before 01 January, 00:00 (CET)' = 04:00 PKT 1 Jan — submit before the earliest stated cutoff, do not rely on the later wording; FAQ: first call usually 1 Oct–31 Dec, scholarships first-call only. Check the official Calendar page before submitting — after 00:00 CET on 1 January 2027 (the latest stated cutoff) this call is closed. Results end Feb 2027; second round 20 May–15 Jun 2027 self-funded only, no Erasmus Mundus scholarships. Eligibility: BSc 180 ECTS Agronomy/Agricultural Sciences or related + at least 4 ECTS Plant Health/Crop Protection; final-year may apply, degree complete by programme start; English B2 certificate or MOI letter; 2 references on mandatory template signed+stamped. Scholarship: 100% participation costs + €1,400/month up to 24 months; consortium fee waiver first call only; up to 30 students, competitive, no guarantee. Fee: check official portal. Official pages: https://www.planthealth.upv.es/web/apply/calendar-deadlines/ , https://www.planthealth.upv.es/web/apply/application-procedure/ , https://www.planthealth.upv.es/web/apply/financial-support/ . Programme-only date. Guidance only: apply/pay only on official portal; Viyora collects no fees/documents.", openUntil: "2026-12-31", openUntilAt: "2027-01-01T00:00:00+01:00", verifiedAt: "2026-12-31" },
  { title: "EMLE — European Master in Law and Economics 2027/2028 (Erasmus Mundus) — non-European applicants close 31 December 2026, 23:59; European applicants 15 January 2027, 23:59 (Multiple countries (Erasmus+))", url: "https://emle.org/application-2/", source: "emle.org", category: "scholarship", note: "NEW (checked 31 Dec 2026): non-European applicants, Pakistan included, close 31 Dec 2026 23:59; European applicants close 15 Jan 2027 23:59 — after 31 December only European applicants remain open. Official time conflict, both on official page: 23:59 CET (UTC+1) = 03:59 PKT 1 Jan AND timeline 23:59 CEST (UTC+2) = 02:59 PKT 1 Jan — submit well before the earlier moment. European = EU passport or associated (North Macedonia, Serbia, Iceland, Liechtenstein, Norway, Türkiye); all others non-European; dual citizens choose one category. Only fully completed applications incl. at least 1 reference letter considered. Eligibility: at least 240 ECTS, law/economics preferred, other degrees with clear motivation; proof of residence within 12 months (passport not accepted); English proof only after admission. Scholarship: up to €1,400/month + insurance, about 15/year, no guarantee; tuition waiver not stated in plain words officially — confirm with EMLE. Tuition self-funded: non-European €12,000, European €7,500. Fee: check official portal. Results March 2027. Official page: https://emle.org/application-2/ . Programme-only date. Guidance only.", openUntil: "2027-01-15", openUntilAt: "2027-01-16T00:00:00+01:00", verifiedAt: "2026-12-31" },
  { title: "GLOBE — Global Change Ecology and Biodiversity Management 2027–2029 (Erasmus Mundus) — Stage 1 deadline 4 January 2027, no application fee (Multiple countries (Erasmus+))", url: "https://globe-master.eu/apply/", source: "globe-master.eu", category: "scholarship", note: "OPEN (checked 1 Jan 2027): Stage 1 online form 28 Sep 2026–4 Jan 2027, no closing clock time stated in the official wording — confirm the closing time on the official page, do not wait for the last day, submit by 3 Jan 2027. Stage 1 form-only, no supporting documents, no application fee (FREE). English B2 must be met by 4 Jan 2027: IELTS 5.5 / TOEFL iBT 72 / Cambridge B2 160; medium-of-instruction letter NOT accepted. Degree: BSc at least 180 ECTS in biology, agriculture/environmental sciences, forestry, earth/environmental geography, natural resources or equivalent. Stage 1 asks GPA + grade scale, English certificate/scores, 1–2 minute video link, 2 referee contacts. Stage 2 Jan–Feb 2027 shortlisted only with documents. Scholarship: full participation fees 24 months + €1,400/month; up to 25 students, competitive, no guarantee. Participation costs on official page are second-edition (2026–2028) wording, NOT confirmed 2027–2029 fee. Official page: https://globe-master.eu/apply/ . Programme-only date. Guidance only.", openUntil: "2027-01-04", verifiedAt: "2027-01-01" },
  { title: "ILSPSD — International Law of Security, Peace and Sustainable Development 2027–2029 (Erasmus Mundus) — scholarship deadline 4 January 2027, 23:59 CET (Multiple countries (Erasmus+))", url: "https://master-international-law-erasmusmundus.eu/", source: "master-international-law-erasmusmundus.eu", category: "scholarship", note: "OPEN (checked 1 Jan 2027): Scholarship deadline 4 Jan 2027 23:59 CET (03:59 PKT 5 Jan); self-funded applications stay open separately to 31 Mar 2027 23:59 CEST (02:59 PKT 1 Apr) — no scholarship in that round, so missing 4 Jan means no funding, only the self-funded chance. Separate scholarship/self-funded forms via Leuphana ILSPSD portal, online only. Eligibility: undergraduate at least 180 ECTS; LL.M. track 60 ECTS law, M.A. track 60 ECTS relevant subjects; English CEFR C1 recognised test unless exempt. Scholarship: €1,400/month for 24 months + tuition exemption, competitive, no guarantee. Fee: check official portal. Official pages: https://master-international-law-erasmusmundus.eu/ , https://www.leuphana.de/en/graduate-school/masters-programmes/international-law-of-security-peace-sustainable-development.html . Programme-only date. Guidance only.", openUntil: "2027-01-04", openUntilAt: "2027-01-05T00:00:00+01:00", verifiedAt: "2027-01-01" },
  { title: "Mundus Journalism 2027–2029 (Erasmus Mundus) — application deadline 10 January 2027, 13:00 CET (Multiple countries (Erasmus+))", url: "https://mundusjournalism.com/admissions", source: "mundusjournalism.com", category: "scholarship", note: "OPEN — UPDATED (checked 31 Dec 2026): Deadline: applications 1 Nov 2026 – 10 Jan 2027, closes 10 Jan 2027, 13:00 CET (17:00 PKT), NOT midnight. Safety deadline: treat 8 Jan 2027 as your deadline — IT Support only until 8 Jan 2027, 12:00 CET (university closed weekend); start your AU account early (wait 30 min, set password, wait another 30 min, set up 2FA, allow up to 24h sync). One application covers admission + Erasmus Mundus scholarship, no separate scholarship form. Scholarships: 10–15 expected for 2027–2029, all nationalities, full tuition waiver both years + €1,400/month up to 24 months + free health/liability insurance; no guarantee. Self-funded tuition: Year 1 €9,000 non-EU (EU/EEA no Year 1 tuition under Danish law), Year 2 €12,000 EU/EEA and non-EU, invoiced in instalments before each semester; Erasmus+ stipend up to €6,000 for Year 2 expected for non-scholarship students — expected/not guaranteed. English: CEFR C1 or above, IELTS Academic overall 7.0 (Amsterdam each component 6.5, centre test only, no One Skill Retake, under 2 years old; London/Munich/Prague each 6.0 with own format/retake rules — check your specialisation before booking); missing English documentation = cannot be considered; Pakistan is not on the exemption lists shown. Bachelor's complete before programme start, or document completion by 1 Aug 2027 if applying before graduating. Documents in ONE Application Package PDF (max 100 MB, correct order/name); passport scan uploaded separately (max 10 MB). Results by email 1 Mar 2027; if offered, confirm acceptance by 15 Mar 2027. Programme-only date — Erasmus Mundus has no single deadline. Official pages: https://mundusjournalism.com/admissions , https://mundusjournalism.com/admissions/application-process , https://mundusjournalism.com/admissions/admission-requirements , https://mundusjournalism.com/admissions/tuition-stipends-and-scholarships . Guidance only: apply/pay only on the official portal; Viyora collects no fees/documents.", openUntil: "2027-01-10", openUntilAt: "2027-01-10T13:00:00+01:00", verifiedAt: "2026-12-31" },
  { title: "Flood Risk Management (Erasmus Mundus) — Partner Countries scholarship deadline 3 January 2027, 23:59 CET; Programme Countries 7 February 2027 (Multiple countries (Erasmus+))", url: "https://www.floodriskmaster.org/apply", source: "floodriskmaster.org", category: "scholarship", note: "OPEN — RE-VERIFIED 1 Jan 2027, no date change: Flood Risk Management scholarship deadline for Partner Countries (non-European, Pakistan included) is 3 January 2027, 23:59 CET (= 4 January 2027, 03:59 PKT); Programme Countries (and Albania, Bosnia and Herzegovina, Kosovo, Montenegro) close 7 February 2027, 23:59 CET — that 7 February date is NOT for Partner Country applicants; check your category on the official Scholarships page, do not assume. This date is ONLY for this programme — Erasmus Mundus has no single deadline; every programme has its own. After your scholarship deadline, applications are only for academic admission, not a scholarship. English result late? Upload by 1 February 2027, re-submit and email the programme. Outcome beginning of April 2027.", openUntil: "2027-02-07", openUntilAt: "2027-02-08T00:00:00+01:00", verifiedAt: "2027-01-01" },
  { title: "GroundwatCh — Groundwater and Global Change (Erasmus Mundus) — Partner Countries scholarship deadline 3 January 2027, 23:59 Dutch time/CET; Programme Countries 7 February 2027 (Multiple countries (Erasmus+))", url: "https://www.groundwatermaster.eu/scholarships", source: "groundwatermaster.eu", category: "scholarship", note: "OPEN — RE-VERIFIED 1 Jan 2027, no date change: GroundwatCh scholarship deadline for Partner Countries (non-European, e.g. Pakistan) is 3 January 2027, 23:59 Dutch time/CET (= 4 January 2027, 03:59 PKT); Programme Countries close 7 February 2027, 23:59 Dutch time/CET — that 7 February date is NOT for Partner Country applicants; nationality decides your category (official list on the programme page; Partner Countries are all other countries). After your scholarship deadline, applications are considered only for academic admission, not for a scholarship. This date is ONLY for this programme — Erasmus Mundus has no single deadline; every programme has its own. No separate scholarship form: select 'Erasmus Mundus scholarship' at the funding question. About 15 scholarships per year, participation costs plus €1,400/month for 2 years. English result not ready? Upload exception to 1 February 2027 if the application is submitted by the scholarship deadline — follow the official page condition. Outcome April 2027.", openUntil: "2027-02-07", openUntilAt: "2027-02-08T00:00:00+01:00", verifiedAt: "2027-01-01" },
  { title: "CYBERSURE — Cybersecurity and Assurance (Erasmus Mundus) — application deadline 4 January 2027, 23:59 GMT+1 (Multiple countries (Erasmus+))", url: "https://www.cybersure-master.eu/admission", source: "cybersure-master.eu", category: "scholarship", note: "OPEN — RE-VERIFIED 1 Jan 2027, no date change: CYBERSURE application period 16 November 2026, 09:00 GMT+1 to 4 January 2027, 23:59 GMT+1 (= 5 January 2027, 03:59 PKT), when the online form closes — no extension of the main form. All documents are due by 4 January EXCEPT English test results and recommendation letters, which may arrive by 18 January 2027. This date is ONLY for this programme — Erasmus Mundus has no single deadline; every programme has its own. English test results and recommendation letters must reach the Admissions Office by 18 January 2027, no exception; every other document is due by 4 January; IELTS Academic minimum 6.5/Writing 6.0, TOEFL iBT 92/Writing 22 for tests before 21 January 2026 and 4.5/4.5/4.5 for tests on/after 21 January 2026, scores cannot be combined, valid 2 years, tests on/after 16 November 2024 acceptable, IELTS Online and TOEFL Home Edition accepted. Outside EU/EEA: Bachelor's degree completed, final degree certificate + consolidated transcripts uploaded by 4 January. 25–35 students/year; full and partial scholarships; Erasmus Mundus covers tuition, travel and monthly living allowance (no amount stated on the official page). Selection results by March 2027 at the latest; certified copies arrive by 15 August 2027.", openUntil: "2027-01-04", openUntilAt: "2027-01-05T00:00:00+01:00", verifiedAt: "2027-01-01" },
  { title: "IMSISS — Security, Intelligence and Strategic Studies (Erasmus Mundus) — scholarship deadline 7 January 2027, 13:00 UK time (Multiple countries (Erasmus+))", url: "https://www.securityintelligence-erasmusmundus.eu/apply/", source: "securityintelligence-erasmusmundus.eu", category: "scholarship", note: "OPEN (checked 30 Dec 2026): IMSISS scholarship deadline 7 January 2027, 13:00 UK time (unchanged) — all required documents incl. English proof by then. Glasgow portal: 42 days once started, save and return; search Postgraduate Taught, Admit Term 2027/8, Full time, 'Security'. WARNING: Glasgow offer first; 'holding for documents' = no scholarship consideration. Final documents for Sept 2027 entry by 21 Aug 2027, 23:59 UK time. Programme-only date.", openUntil: "2027-01-07", openUntilAt: "2027-01-07T13:00:00+00:00", verifiedAt: "2026-12-30" },
  { title: "Europubhealth+ — European Master in Public Health (Erasmus Mundus) — scholarship deadline 8 January 2027, 13:00 CET, January round only (Multiple countries (Erasmus+))", url: "https://www.europubhealth.org/application-procedure/", source: "europubhealth.org", category: "scholarship", note: "OPEN (checked 30 Dec 2026): Europubhealth+ scholarship deadline 8 Jan 2027, 13:00 CET, January round only; self-funded 24 Mar 2027, 13:00 CET (results mid-May), no scholarship in March. eMundus, whole application in English, documents uploaded; language proof mandatory. Interview 18 Feb 2027 (15 min, 08:00–20:00 CET, no slot change); January results mid-March. Funding limited, no guarantee. Programme-only date.", openUntil: "2027-01-08", openUntilAt: "2027-01-08T13:00:00+01:00", verifiedAt: "2026-12-30" },
  { title: "GLOCAL — Global Markets, Local Creativities (Erasmus Mundus) — scholarship deadline 14 January 2027, 13:00 UK time (Multiple countries (Erasmus+))", url: "https://globallocal-erasmusmundus.eu/how-to-apply/", source: "globallocal-erasmusmundus.eu", category: "scholarship", note: "OPEN (checked 30 Dec 2026): GLOCAL scholarship applications (all tracks) close 14 January 2027, 13:00 UK time; results April 2027. Apply only through the University of Glasgow online system — email applications/documents are not accepted. Choose only 1 study track and specify it; Track H is not recruiting for 2027. All documents at initial submission, no resubmission: Scholarship/Self-Funding form, CV (Europass preferred), 2 signed references on headed paper dated within 24 months (at least 1 academic, official email only), transcripts + degree certificates with official English translation where applicable, English proof by the deadline, colour passport photo-page scan, personal statement max 1200 words. Self-funded: Tracks A,B,C,E,F,G EU/International 8 July 2027 23:59 UK, Home/RUK 24 August 2027 23:59 UK; Track D also 14 January 2027 13:00 UK; Track I 14 June 2027 13:00 UK. Applying fee: exact fee not confirmed here — check official programme page before paying. Programme-only date; Erasmus Mundus has no single deadline.", openUntil: "2027-01-14", openUntilAt: "2027-01-14T13:00:00+00:00", verifiedAt: "2026-12-30" },
  { title: "Euroculture 2027–2029 (Erasmus Mundus) — scholarship complete application by 15 January 2027 (Multiple countries (Erasmus+))", url: "https://euroculture.wsmip.uj.edu.pl/admissions", source: "euroculture.wsmip.uj.edu.pl", category: "scholarship", note: "OPEN (checked 30 Dec 2026): Euroculture 2027–2029 scholarship complete application by 15 January 2027 — no closing time stated officially, submit a day early. Applications open since 15 October 2026, 7 European partner universities. Scholarship: €1,400/month for 24 months (total €33,600), full tuition waiver, health insurance; no separate scholarship form — everything through the Euroculture Online Application Tool. Scholarship applicants' Bachelor's must be complete by 15 January 2027 with official proof; self-funded may apply before graduating if studies complete before start. Self-funded recommended: non-EU/EEA passport 1 May 2027, EU/EEA 1 June 2027, rolling evaluation from end March 2027. 2 referees (at least 1 academic) get a direct questionnaire, 2 working weeks; shortlisted interview possible; results expected end March 2027. Applying fee: exact fee not confirmed here — check official page. Programme-only date.", openUntil: "2027-01-15", verifiedAt: "2026-12-30" },
  { title: "GEM — Geo-information and Earth Observation (Erasmus Mundus) — deadline 15 January 2027, 23:59 CET, no application fee (Multiple countries (Erasmus+))", url: "https://www.gem-msc.eu/apply-to-gem/", source: "gem-msc.eu", category: "scholarship", note: "OPEN (checked 30 Dec 2026): GEM deadline 15 January 2027, 23:59 CET, portal open since 1 October 2026; NO application fee and no separate scholarship application — a complete application is automatically considered. Only 1 of 4 tracks (Geospatial Planner/Analyst/Developer/Modeller), no change after admission. Requirements are strict and meeting the minimum does not guarantee admission. English test completed before the deadline, late results not accepted. CV on official GEM template, max 2 pages or possibly inadmissible; First/Second Upper Bachelor's, transcript, certified English translations where applicable, valid passport copy, financial-plan info in euros (no separate proof-of-funds upload). Interview: about top 25 per track invited in February, interviews Feb–March; only interview-completers stay scholarship-eligible. Results 31 March 2027, tuition payment by 1 May 2027, certified graduation documents by 31 July 2027; max 8 enrol per track. Programme-only date.", openUntil: "2027-01-15", openUntilAt: "2027-01-16T00:00:00+01:00", verifiedAt: "2026-12-30" },
  { title: "CLMCE — Children’s Literature, Media and Cultural Entrepreneurship (Erasmus Mundus) — scholarship deadline 22 January 2027, 13:00 UK time (Multiple countries (Erasmus+))", url: "https://www.gla.ac.uk/postgraduate/erasmusmundus/clmce/howtoapply/", source: "gla.ac.uk", category: "scholarship", note: "OPEN — UPDATED (checked 30 Dec 2026): CLMCE scholarship deadline 22 January 2027, 13:00 UK time • Fee: application fee not stated on official pages — check official portal • Link: https://www.gla.ac.uk/postgraduate/erasmusmundus/clmce/howtoapply/ • Scholarship: all tuition + complete travel insurance + €1,400/month × 24 months (max €33,600), or 3 × €1,000 advances deducted leaving €1,275/month; up to 90 scholarships over 4 editions (2027–2029 edition 4), max 6 per nationality for regular scholarships; previous EMJM holders ineligible • Apply: Glasgow online only, 42 days once started; all documents incl. English certificate at initial submission, no resubmission — 'holding for documents' = not considered; final-year conditional until final degree • Self-funded: EU/International 8 July 2027 23:59 UK, UK 24 August 2027 23:59 UK, no scholarship in that round • Outcome April 2027 • Scholarship details: https://www.gla.ac.uk/postgraduate/erasmusmundus/clmce/scholarships • Programme-only date.", openUntil: "2027-01-22", openUntilAt: "2027-01-22T13:00:00+00:00", verifiedAt: "2026-12-30" },
  { title: "FIPDes — Food Innovation and Product Design (Erasmus Mundus) — first-round online application before 25 January 2027, 14:00 CET (Multiple countries (Erasmus+))", url: "https://www.fipdes.eu/?FIPDes-application-Calendar-Deadlines", source: "fipdes.eu", category: "scholarship", note: "OPEN — UPDATED (checked 30 Dec 2026): FIPDes first-round online application before 25 January 2027, 14:00 CET (18:00 PKT) • Fee: application fee not stated on official pages — check official portal • Link: https://www.fipdes.eu/applications/application-procedure • Scholarship: first round only (second round none); participation costs covered + €1,400/month up to 24 months (max €33,600); self-funded non-EU €10,000/year, EU €5,000/year; 4 cohorts from 2027–2029, up to 30 students • Apply: AgroParisTech online tool, select 'FIPDes' after email verification, scholarship request in same application; must VALIDATE (last step), incomplete not considered, no post/email documents; referees upload own letters • English B2: IELTS Academic 6.5 / TOEFL iBT 90 / MOI and official alternatives • Results April 2027 at the latest • Calendar: https://www.fipdes.eu/?FIPDes-application-Calendar-Deadlines • Scholarships: https://www.fipdes.eu/?Scholarships-160 • Programme-only date.", openUntil: "2027-01-25", openUntilAt: "2027-01-25T14:00:00+01:00", verifiedAt: "2026-12-30" },
  { title: "EPOG-JM — Economic Policies for the Global Bifurcation (Erasmus Mundus) — deadline 27 January 2027, 13:00 Paris time (Multiple countries (Erasmus+))", url: "https://www.epog.eu/admission-and-scholarships/admission/", source: "epog.eu", category: "scholarship", note: "OPEN — UPDATED (checked 31 Dec 2026): EPOG-JM 2-year 2027–2029 deadline 27 January 2027, 13:00 Paris time (17:00 PKT); platform opened October 2026; one application for admission + Erasmus Mundus scholarship • Fee: application fee not stated on official pages — check official portal • Link: https://www.epog.eu/admission-and-scholarships/admission/ • Warning: separate 1-year EPOG is CLOSED (opening expected March/April) — choose the correct 2-year EPOG-JM campaign, do not confuse the two • Scholarship: tuition covered incl. health + accident insurance + €1,400/month both academic years; all nationalities, previous EMJM holders ineligible, no other EU grant, max 10% same nationality among scholarship-selected (top-up targeted regions exempt) • Self-funded tuition waived to €1,000/year if personal income during studies below €26,400/year (parents' support/savings excluded) • Documents in form Attachments section, never by email; start 2 recommendation letters early • Graduation cut-off differs between official admission page (31 July, degree copies by 31 August) and FAQ (31 August) — confirm officially • Interviews March 2027, results end of March 2027 • Scholarships: https://www.epog.eu/admission-and-scholarships/scholarships • Tuition: https://www.epog.eu/admission-and-scholarships/tuition-fees/ • Programme-only date.", openUntil: "2027-01-27", openUntilAt: "2027-01-27T13:00:00+01:00", verifiedAt: "2026-12-31" },
  { title: "GLODEP — Global Development Policy (Erasmus Mundus) — 1st scholarship call to 31 January 2027 (Multiple countries (Erasmus+))", url: "https://glodep.eu/admission/criteria-and-requirements/", source: "glodep.eu", category: "scholarship", note: "OPEN — UPDATED (checked 31 Dec 2026): GLODEP intake 2027/2029 1st call 5 November 2026 – 31 January 2027 for EMJM/GLODEP scholarship seekers — no closing time stated officially, submit before the last day (system can slow down) • Fee: check official portal for exact fee — pay before your call deadline; submitted AND paid before deadline or invalid/ineligible, generic 'payment before 15 March 2027' does not extend the scholarship call • Link: https://glodep.eu/admission/criteria-and-requirements/ • 2nd call 1 February – 15 March 2027 (FAQ 23:59 CET) self-paid only — scholarship seekers must not wait • Follow GLODEP page deadlines, not application-system overall deadlines • Eligibility: relevant degree, min 60 ECTS economics in bachelor, grades German 2.5/5 / French 13/20 / GPA 2.7/4, English C1 (IELTS 7.0, TOEFL iBT 95, paper TOEFL 577, Cambridge First A/173, TOEIC 945, MOI, native declaration); approx 750 applications, average 25 students/intake • 6 PDF documents in English (diploma excepted), Europass CV max 3 pages, motivation max 500 words, passport valid to Sept 2029; no hard copies, no changes after submit, email documents not considered • EMJM: tuition €4,200/year to consortium + €1,400/month + health insurance; GLODEP scholarship: tuition waiver + health insurance; self-paid €4,200/year by end September • Admission results March 2nd half, interviews April 1st half, scholarship April 2nd half; start mid-September 2027 • Fees: https://glodep.eu/admission/fees-and-funding/ • FAQ: https://glodep.eu/faq/ • Programme-only date.", openUntil: "2027-01-31", verifiedAt: "2026-12-31" },
    { title: "Stipendium Hungaricum 2027/28 — both portals close 1 Feb 2027: HEC 16:00 PKT, Tempus 14:00 CET (Hungary)", url: "https://stipendiumhungaricum.hu/news/application-deadline-extended-to-1-february-2027-important-updates-for-applicants/", source: "stipendiumhungaricum.hu", category: "scholarship", note: "OPEN — CONFIRMED (HEC announcement 23 Dec 2026; Tempus news 22 Dec 2026): both portals close 1 February 2027 (HEC 16:00 PKT; Tempus 14:00 CET). 15 January 2027 was the original date — extended to 1 February 2027. BOTH portals mandatory (scholarship.hec.gov.pk and apply.stipendiumhungaricum.hu); HAT/USAT minimum 50% mandatory (HAT validity 2 years, USAT 1 year). Finish both well before 1 February.", openUntil: "2027-02-01", openUntilAt: "2027-02-01T14:00:00+01:00", verifiedAt: "2026-12-28" },
  { title: "Chinese Government Scholarship (CSC) 2027-28 via HEC — 61 seats for Pakistan, HEC portal deadline 5 January 2027, 4:00 PM Pakistan time (China)", url: "https://www.hec.gov.pk/english/HECAnnouncements/Pages/cgs.aspx", source: "hec.gov.pk", category: "scholarship", note: "OPEN — RE-VERIFIED, no date change (last checked 31 Dec 2026): Chinese Government Scholarship 2027–28, academic year 2027 — HEC is the nominating agency, 61 seats for Pakistani students (25 Bachelors, 21 Masters, 15 PhD). Apply on BOTH portals: HEC scholarship portal (scholarship.hec.gov.pk) AND campuschina.org (Type A) — one portal alone is not complete. Only applications marked SUBMITTED on the HEC scholarship portal are considered; SAVED ones are not. HEC portal deadline Tuesday 5 January 2027, 4:00 PM Pakistan Standard Time. Recheck the official HEC page yourself before submitting.", openUntil: "2027-01-05", openUntilAt: "2027-01-05T16:00:00+05:00", verifiedAt: "2026-12-31" },
    { title: "France Excellence Eiffel Scholarship 2027 — 6 January 2027 is institution-only, NOT the student deadline (France)", url: "https://www.campusfrance.org/en/actu/call-for-france-excellence-eiffel-applications-2027", source: "campusfrance.org", category: "scholarship", note: "OPEN — RE-VERIFIED, no date change (checked 31 Dec 2026, official Campus France call page): headline says open until 8 January 2027, body says 6 January 2027 and exclusively for French higher education institutions — applications must be submitted solely by the institutions, a student cannot apply directly. 6 JANUARY 2027 IS NOT YOUR DEADLINE: it is the institution's date to send the file to Campus France (treat 6 January as the safe institution date). Your real deadline is your French institution's earlier internal deadline, and many may already have passed in November–December 2026 — contact its International Relations office immediately and confirm your internal deadline — many internal deadlines may already have passed, so check today whether nomination is still possible. Results from 12 April 2027. Monthly allowance €1,200 Master / €2,000 doctoral from 1 January 2026; tuition/fees are NOT paid by Eiffel; funded study must begin 1 September–30 November 2027 and cannot be postponed.", openUntil: "2027-01-06", verifiedAt: "2026-12-31" },
  { title: "ADB-Japan Scholarship (ADB-JSP) — deadline depends on the designated institution (Japan + Asia-Pacific)", url: "https://www.adb.org/work-with-us/careers/japan-scholarship-program/institutions", source: "adb.org", category: "scholarship", note: "OPEN via designated institutions (checked 26 Dec 2026): NO single ADB deadline — each institution sets its own (official ADB list examples: early January, November, early April), so check your exact institution on this official list and apply to the institution, not ADB. Example only: Ritsumeikan APU (ADB list: September intake / January) — its official 2027 handbook confirms 8 January 2027, 23:59 Japan time, no extension; that date is APU-only.", verifiedAt: "2026-12-26" },
    { title: "Gates Cambridge Scholarship 2027/8 entry — course-dependent deadline, 6 January 2027 is NOT for every course (United Kingdom)", url: "https://www.gatescambridge.org/apply/timeline/", source: "gatescambridge.org", category: "scholarship", note: "Course-dependent (checked 27 Dec 2026, official timeline): usually either Tuesday 8 December 2026 or Wednesday 6 January 2027, 23:59 UK time, according to your course's Course Funding Deadline in the Cambridge Course Directory. 6 January is NOT a universal deadline — many courses had the 8 December 2026 deadline and that date has passed. Check your exact course in the Course Directory; if the Course Application Deadline is earlier than the funding deadline, your whole application including funding sections and references must be complete by that earlier date.", openUntil: "2027-01-06", openUntilAt: "2027-01-07T00:00:00+00:00", verifiedAt: "2026-12-27" },
  { title: "Australia Awards Scholarship (Pakistan) — CLOSED 30 April 2026, next intake not yet announced (Australia)", url: "https://www.dfat.gov.au/people-to-people/australia-awards/australia-awards-scholarships-opening-and-closing-dates", source: "dfat.gov.au", category: "scholarship", note: "CLOSED (checked 27 Dec 2026, official DFAT opening/closing page): study-commencing-2027 intake for Pakistan opened 1 Feb 2026 09:00 AEDT and closed 30 Apr 2026 14:00 AEST. Next (2028) intake dates are NOT yet announced on the official page — do not guess a February 2027 reopening and do not pay anyone promising a place while closed.", verifiedAt: "2026-12-27" },
  { title: "Fulbright Degree Program 2027 (USEFP, Pakistan) — CLOSED, deadline was 1 April 2026 (United States)", url: "https://www.usefp.org/scholarships/fulbright-degree.cfm", source: "usefp.org", category: "scholarship", note: "CLOSED (checked 27 Dec 2026, official USEFP page: current status Closed): the 2027 Fulbright Degree deadline was 1 Apr 2026. Next cycle is not yet announced — no guessed date; Pakistanis apply only through USEFP, online, themselves, never through an agent.", verifiedAt: "2026-12-27" },
  { title: "Chevening Scholarship (Pakistan) — CLOSED for 2027-2028, next round not announced (United Kingdom)", url: "https://www.chevening.org/scholarship/pakistan/", source: "chevening.org", category: "scholarship", note: "CLOSED (re-checked 28 Dec 2026, official Chevening Pakistan page): applications for 2027-2028 Chevening Scholarships are closed and the next round opening date is not announced — no opening month is confirmed, do not trust any rumoured date or pay anyone promising a place now. Prepare leadership essays, references and 3 UK course choices meanwhile; apply yourself only on chevening.org when it opens.", verifiedAt: "2026-12-28" },
  { title: "Romania Government (MFA) Scholarship — CLOSED, 2027-2028 not yet announced (Romania)", url: "https://studyinromania.gov.ro/mfa_2026-2027", source: "studyinromania.gov.ro", category: "scholarship", note: "CLOSED (checked 27 Dec 2026, official Study in Romania MFA page + mae.ro): the 2026-2027 cycle ran 16 Feb–31 Mar 2026, results around 15 Jul 2026; 2027-2028 is not yet announced. Non-EU citizens only, online only via the Study in Romania platform, medicine/dental/pharmacy are NOT awarded, documents must be apostilled/authenticated.", verifiedAt: "2026-12-27" },
  { title: "Brunei BDGS Scholarship — CLOSED 15 February 2026, next cycle not announced (Brunei)", url: "https://www.mfa.gov.bn/pages/ONLINE-BDGS.aspx", source: "mfa.gov.bn", category: "scholarship", note: "CLOSED (checked 24 Dec 2026): official MFA Brunei page still shows the 2026/2027 session with closing date 15 February 2026; no 2027/2028 announcement found on the official page. Do not apply and do not pay anyone who says BDGS is open now — wait for a new announcement on this official page." },
  { title: "Joint Japan/World Bank Graduate Scholarship (JJ/WBGSP) 2027 — admission first (World Bank)", url: "https://www.worldbank.org/en/programs/scholarships/jj-wbgsp", source: "worldbank.org", category: "scholarship", note: "UPCOMING (re-verified 27 Dec 2026, unchanged): Window #1 18 January–26 February 2027, Window #2 29 March–21 May 2027; only for 44 Participating Master's Programs in 24 universities. Pakistan is on the official 2027 eligible-countries list. ADMISSION FIRST: the application-form link is sent only to candidates admitted unconditionally (except finance) to a participating programme AND shortlisted by that university — you cannot apply to the World Bank directly; never pay an agent for a form/link." },
  { title: "Global Korea Scholarship (GKS) Graduate 2027 — UPCOMING, not yet open (South Korea)", url: "https://www.studyinkorea.go.kr/ko/plan/scholarship.do", source: "studyinkorea.go.kr", category: "scholarship", note: "UPCOMING / not yet open as of 27 Dec 2026 (official Study in Korea schedule table): guidelines posted in February, announcement expected February, application submission February–March (Embassy Track via Korean Embassy / University Track direct), screening April–June, final results June. Exact 2027 dates/deadline per embassy/university to be confirmed when announced — no exact deadline or Pakistan quota published yet. Apply only via the official embassy/university route, no agent fee." },
  { title: "MEXT Teacher Training Scholarship 2027 — Pakistan deadline 22 January 2027 (Japan)", url: "https://www.pk.emb-japan.go.jp/itpr_en/MEXT_Teachers_Training.html", source: "pk.emb-japan.go.jp", category: "scholarship", note: "OPEN (checked 29 Dec 2026): MEXT Teacher Training 2027 for Pakistan's serving school teachers ONLY — last date 22 January 2027, no closing hour published (post early). Non-degree 18-month training, NOT Bachelor/Master/PhD: MEXT Research (Master/PhD) 2027 is CLOSED (last date was 26 May 2026). 5+ years primary/secondary or teacher-training-school teaching (university faculty not eligible), born on or after 2 April 1992. Post to Embassy of Japan, Islamabad (or Consulate General, Karachi for Karachi test/interview); never pay an agent.", openUntil: "2027-01-22", verifiedAt: "2026-12-29" },
  { title: "DAAD scholarship database — Germany (check Pakistan eligibility)", url: "https://www2.daad.de/deutschland/stipendium/datenbank/en/21148-scholarship-database?detail=50076777", source: "daad.de", category: "scholarship", note: "Official DAAD programme page. Set country of origin to Pakistan in the DAAD database before planning." },
  { title: "UK Health and Care Worker visa — official rules", url: "https://www.gov.uk/health-care-worker-visa/print", source: "gov.uk", category: "job", note: "Official UK Health and Care Worker visa rules, salary and sponsorship." },
  { title: "UK Standard Visitor visa — official rules and fee", url: "https://www.gov.uk/standard-visitor", source: "gov.uk", category: "visa", note: "Official UK Standard Visitor visa rules and fee." },
  { title: "Visa Application Fees — Pakistan (UK Home Office)", url: "https://visa-fees.homeoffice.gov.uk/y/pakistan/pkr/visit/all", source: "visa-fees.homeoffice.gov.uk", category: "visa", note: "Official UK visa fees for applications in Pakistan, in PKR." },
  { title: "Australia Visitor visa (subclass 600) — official rules", url: "https://immi.homeaffairs.gov.au/visas/getting-a-visa/visa-listing/visitor-600", source: "immi.homeaffairs.gov.au", category: "visa", note: "Official Australian Visitor visa rules and charge." },
  { title: "BEOE — how to get emigrant protection (Pakistan)", url: "https://beoe.gov.pk/how-to-get-emigrants-protection", source: "beoe.gov.pk", category: "job", note: "Official Bureau of Emigration and Overseas Employment protector guidance." },
  { title: "Germany Opportunity Card (Chancenkarte) — official points and funds", url: "https://www.make-it-in-germany.com/en/visa-recognition/opportunity-card", source: "make-it-in-germany.com", category: "job", note: "Official Chancenkarte points, funds and application rules." },
  { title: "Denmark Work (SIRI) — new Collective Agreement Scheme from 1 Jan 2027, DKK 333,000, 16 countries only; Pakistan NOT eligible (Denmark)", url: "https://www.nyidanmark.dk/en-GB/News-Front-Page/2026/10/New-work-scheme-at-SIRI-per-1-January-2027", source: "nyidanmark.dk", category: "job", note: "UPCOMING (checked 28 Dec 2026, official SIRI page): Denmark's new Collective Agreement Scheme starts 1 January 2027 — at least DKK 333,000/year (2027 level), SIRI-certified employer, job covered by a collective agreement, and citizenship of one of 16 listed countries only (Albania, Australia, Brazil, Canada, China incl. Hong Kong, India, Japan, Malaysia, Moldova, Montenegro, North Macedonia, Serbia, Singapore, Ukraine, UK, USA). PAKISTAN IS NOT ON THE LIST — this lower-salary route is not for Pakistani citizens, and any agent asking a Pakistani for money in this scheme's name is cheating you. From 1 Jan 2027 the other Denmark thresholds are Pay Limit / Fast Track DKK 571,000/year and Supplementary Pay Limit DKK 462,000/year, and the announced SIRI work-scheme fee is DKK 6,395 (2027 amounts announced by SIRI in Dec 2026, reported by Deloitte/KPMG Denmark; official application pages launch 1 Jan 2027 — confirm there before applying).", verifiedAt: "2026-12-28" },
  { title: "Türkiye Scholarships–IsDB Joint 2027 — applications 10 Jan–20 Feb 2027; PAKISTAN = PhD high-technology ONLY, not Bachelor/Master (Turkey (Türkiye))", url: "https://turkiyeburslari.gov.tr/news/ytb-islamic-development-bank-isdb-joint-scholarship-program-2027-applicaiton-period-128", source: "turkiyeburslari.gov.tr", category: "scholarship", note: "UPCOMING (checked 28 Dec 2026): Türkiye Scholarships–IsDB Joint 2027 applications 10 January–20 February 2027, only through the official website (select Yes under Joint Scholarship Programs). PAKISTAN = PhD HIGH-TECHNOLOGY ONLY — not Bachelor/Master: Pakistan is only in the PhD Merit/High Technology list, not the Associate, Bachelor's or Master's lists. The general Türkiye 2027 call is separate.", openUntil: "2027-02-20", verifiedAt: "2026-12-28" },
  { title: "Denmark Pay Limit Scheme — official SIRI rules and fee (Denmark)", url: "https://www.nyidanmark.dk/en-GB/Applying/Work/Pay-limit-scheme", source: "nyidanmark.dk", category: "job", note: "Official SIRI Pay Limit Scheme page — salary threshold, fee and application steps. From 1 January 2027: threshold DKK 571,000/year, SIRI work-scheme fee DKK 6,395 (announced Dec 2026; confirm the updated official page before applying).", verifiedAt: "2026-12-28" },
  { title: "Denmark Supplementary Pay Limit Scheme — official SIRI rules (Denmark)", url: "https://www.nyidanmark.dk/en-GB/Applying/Work/Beloebsordningerne/Supplementary%20Pay%20Limit%20scheme", source: "nyidanmark.dk", category: "job", note: "Official SIRI Supplementary Pay Limit Scheme page. From 1 January 2027: threshold DKK 462,000/year (announced Dec 2026; confirm the updated official page before applying).", verifiedAt: "2026-12-28" },
  { title: "Romania Work — D/AM1 highly qualified / D/AM2 shortage-list, employer/agency files on WorkinRomania (Romania)", url: "https://workinromania.gov.ro/workinro/default/vize-si-sedere?lang=en", source: "workinromania.gov.ro", category: "job", note: "NEW dedicated route (checked 31 Dec 2026, official WorkinRomania page): D/AM1 highly qualified (job 6+ months, salary floor = average gross wage RON 9,192/month in 2026; 2027 RON 9,649 not in force without published-law confirmation) and D/AM2 permanent/seasonal only for the 372-occupation shortage list inside the quota (2026: 90,000; 2027: 80,000 draft only, not adopted). Minimum wage RON 4,325/month from 1 July 2026, same on 1 January 2027. The employer/authorised agency files the single application — the worker does not file directly; aviz de muncă ended 27 April 2026. Exact fee: check official portal. Salary is pay to you, not a fee; never pay for a quota slot.", verifiedAt: "2026-12-31" },
  { title: "Croatia Work — stay and work permit (HZZ labour-market test) / EU Blue Card (Croatia)", url: "https://mup.gov.hr/aliens-281621/stay-and-work/281663", source: "mup.gov.hr", category: "job", note: "NEW dedicated route (checked 31 Dec 2026, official Ministry of the Interior page): ordinary stay and work permit usually needs the HZZ labour-market test; minimum wage €1,050/month in 2026 rising to €1,130/month from 1 January 2027 (night/Sunday/overtime excluded, sector agreement may set higher). EU Blue Card: no test, contract 6+ months, €3,024/month dated 2026 reference (€2,419.20 recent qualification), no invented 2027 figure. Fees exact: €74.32 permit + €31.85 biometric (€59.73 accelerated) + €9.29 issuance. Salary is pay to you, not a fee.", verifiedAt: "2026-12-31" },
  { title: "Lithuania Work — temporary residence for work (2027 quota 25,500) / EU Blue Card outside quota (Lithuania)", url: "https://home-affairs.ec.europa.eu/policies/migration-and-asylum/eu-immigration-portal/eu-blue-card/eu-blue-card-lithuania_en", source: "home-affairs.ec.europa.eu", category: "job", note: "NEW dedicated route (checked 31 Dec 2026, EU Immigration Portal): ordinary route inside the 2027 quota of 25,500 (2026 exhausted September 2026) needs matching qualification OR 1 year experience in last 3 years OR pay €2,411.40/month; minimum wage €1,245/month from 1 January 2027 alone does not pass the tests. EU Blue Card outside quota: contract 6+ months, €3,617.10/month (shortage €2,893.68/month), May 2026 average figures changing spring 2027; Blue Card fee €160 exact on the portal page, ordinary-route fee check official MIGRIS. Salary is pay to you, not a fee; never pay for a quota place.", verifiedAt: "2026-12-31" },
  { title: "Bulgaria Work \u2014 Single Permit (labour-market test, 20%/35% quota) / EU Blue Card 1.5x average (Bulgaria)", url: "https://home-affairs.ec.europa.eu/policies/migration-and-asylum/eu-immigration-portal/employed-worker-bulgaria_en", source: "home-affairs.ec.europa.eu", category: "job", note: "NEW dedicated route (checked 31 Dec 2026, EU Immigration Portal): minimum wage \u20ac620.20/month to \u20ac660/month on 1 January 2027. Single Permit employer-led, labour-market test, headcount quota 20% of average headcount (35% SME), up to 3 years. EU Blue Card outside quota, contract 6+ months, salary at least 1.5x national average \u2014 formula, about \u20ac2,120/month December 2026 estimate, not a fixed 2027 figure; Blue Card fee \u20ac55 exact, Single Permit fee check official. Salary is pay to you, not a fee; never pay for a quota place." },
  { title: "Estonia Work \u2014 residence permit for employment \u20ac2,092 floor / EU Blue Card \u20ac3,138 (Estonia)", url: "https://www.politsei.ee/en/instructions/residence-permit-for-employment", source: "politsei.ee", category: "job", note: "NEW dedicated route (checked 31 Dec 2026, official Police and Border Guard Board): ordinary floor \u20ac2,092/month for applications 5 March 2026 to March 2027, resets March 2027. EU Blue Card outside quota, contract 6+ months, \u20ac3,138/month (listed occupations \u20ac2,594/month). Shortage route from 1 January 2027 at 0.8x \u20ac1,674/month, cap 2,569, listed industries \u2014 cap/list draft/proposed, not settled, check official final. Minimum wage separate from permit rule. Fee \u20ac250/\u20ac280 exact. Salary is pay to you, not a fee; never pay for a quota/cap place." },
  { title: "Slovakia Work \u2014 temporary residence for employment / EU Blue Card 1.2x previous-year average (Slovakia)", url: "https://mic.iom.sk/en/residence/temporary-residence/983-temporary-residence-employment.html", source: "mic.iom.sk", category: "job", note: "NEW dedicated Work route (checked 31 Dec 2026, IOM Migration Information Centre; Slovakia Study NSP separate): minimum wage \u20ac915/month to \u20ac972/month in 2027. EU Blue Card 1.2x previous-year average (recent graduate 1.0x), contract 6+ months, card up to 5 years, fee \u20ac250 exact; 2026 floor \u20ac1,944 (graduate \u20ac1,620), 2027 interim \u20ac1,994.40 (graduate \u20ac1,662) not confirmed final. Yearly maximum on ordinary confirmations may be set from 1 January 2027; none published, Blue Card outside cap. Salary is pay to you, not a fee; never pay for a confirmation place." },
  { title: "Cyprus Work \u2014 general permit / BFU highly-paid \u20ac2,500 / EU Blue Card three sectors only (Cyprus)", url: "https://www.gov.cy/mip-md/en/documents/remunerated-employment-single-permit-gen/", source: "gov.cy", category: "job", note: "NEW dedicated route (checked 31 Dec 2026, Cyprus Migration Department): Republic of Cyprus only \u2014 north not covered, Cyprus is not in Schengen. Minimum wage \u20ac979/month on hiring, \u20ac1,088/month after 6 months. General permit employer-led with labour-market test, fees \u20ac120/\u20ac130/\u20ac70 exact. BFU highly-paid \u20ac2,500/month, contract 2+ years, no labour test; \u20ac2,000 grace ended 31 December 2026. EU Blue Card only ICT/pharmaceutical research/maritime (not captains/crew), other sectors quota zero, \u20ac43,632/year decree-set, contract 6+ months, decision 90 days. Salary is pay to you, not a fee; never pay for a quota-zero sector place." },
  { title: "Latvia Work \u2014 temporary residence for employment (up to 1 year) / EU Blue Card \u20ac2,723 (Latvia)", url: "https://www.pmlp.gov.lv/en/employment-foreigners", source: "pmlp.gov.lv", category: "job", note: "NEW dedicated route (checked 31 Dec 2026, OCMA/PMLP): minimum wage \u20ac780/month is not the permit floor. Ordinary permit up to 1 year with NVA vacancy test, sector pay rule at least \u20ac1,815/month where it applies; fees \u20ac160/\u20ac280/\u20ac560 exact. EU Blue Card 2 years, \u20ac2,723/month (shortage \u20ac2,178/month) from 1 April 2026 resetting every 1 April, no NVA opinion, no invented 2027 figure; fees \u20ac160/\u20ac280 exact. Confirm the competent Latvian mission for your residence officially before paying/travelling. Salary is pay to you, not a fee." },
  { title: "Slovenia Work \u2014 single permit (ESS consent) / EU Blue Card at average salary (Slovenia)", url: "https://infotujci.si/en/vsebina/drzavljani-izven-eu/temporary-residence-permit/based-on-employment/enotno-dovoljenje-za-prebivanje-in-delo-drzavljanov-tretjih-drzav/", source: "infotujci.si", category: "job", note: "NEW dedicated route (checked 31 Dec 2026, Infotujci): employer with a named job/contract first \u2014 no contract, no permit. Single permit first up to 2 years, renewal up to 3 years, ESS consent mandatory, labour test normally; shortage-exemption decree ran to 31 December 2026, not current for 2027 until renewal confirmed. Minimum wage \u20ac1,481.88/month in 2026, no invented 2027 figure. EU Blue Card at the average gross salary itself, about \u20ac2,536/month dated 2025 average, contract 6+ months, ESS check applies. Fees \u20ac70/\u20ac102 + card \u20ac15.47 exact. Salary is pay to you, not a fee." },
  { title: "BEOE Foreign Jobs — official Pakistan Government overseas job list (new demands daily)", url: "https://beoe.gov.pk/foreign-jobs", source: "beoe.gov.pk", category: "job", note: "Official Bureau of Emigration & Overseas Employment foreign-jobs list. Every real demand has a Permission Number (valid 120 days) and a licensed OEP — no permission number = do not pay. Salary is printed on each official listing; trust the listing, not an agent quote. Apply only through the licensed OEP named on the listing after verifying its licence is Valid on the BEOE OEP list." },
  { title: "EURES — official European job vacancies (European Commission)", url: "https://eures.europa.eu/jobseekers_en", source: "eures.europa.eu", category: "job", note: "Official European Commission job portal, free for jobseekers. Salary and conditions are in each vacancy. Non-EU workers still need a work permit — check whether the employer accepts non-EU applicants and sponsors the permit before applying. Real employers never ask workers to pay for a job, permit or processing to personal accounts." },
  { title: "OEC EPS Korea — Government-to-Government worker programme (South Korea)", url: "https://oec.gov.pk/eps", source: "oec.gov.pk", category: "job", note: "EPS Korea is only through OEC (Overseas Employment Corporation, Government of Pakistan): register with OEC, pass the EPS-TOPIK Korean test and skills test, then medical and documents. Minimum wage stated on the official EPS page. Anyone selling a Korea job outside EPS is a scam." },
  { title: "NHS Jobs — official UK health service vacancies (United Kingdom)", url: "https://www.jobs.nhs.uk/candidate/search/results?distance=20&language=", source: "jobs.nhs.uk", category: "job", note: "Official NHS vacancy search. Salary band is stated on each vacancy; Health and Care Worker visa sponsorship depends on the employer holding a sponsor licence and the role being eligible — the vacancy text decides, so confirm sponsorship on the official listing before applying. Never pay anyone for an NHS job or sponsorship." },
];


/* Display repair for rows stored before cleanSnippet (29 Dec 2026):
   a watchlist row always shows its current verified note (key facts
   first, clean sentence ending) instead of an old mid-word-truncated
   stored snippet; any other stored snippet that was hard-cut at the
   old 420 limit is re-trimmed to a sentence/word boundary. Stored
   rows and user data are never rewritten by this. */
function displaySnippet(u: { url: string; snippet: string }): string {
  const w = WATCHLIST.find((x) => canonicalUrl(x.url) === canonicalUrl(u.url));
  if (w && /^(OPEN|UPDATED|CHANGED|CLOSED|UPCOMING)\b/.test(w.note)) return cleanSnippet(w.note);
  const stored = u.snippet.trim();
  if (stored.length >= 420 && !/[.!?…]$/.test(stored)) return cleanSnippet(stored, 419);
  return u.snippet;
}

/* Read-time auto-CLOSED (1 Jan 2027 rule): a listing whose exact
   official cutoff has passed shows CLOSED on every surface the
   moment the cutoff passes — it must not stay "current" until the
   next twice-daily refresh rewrites the stored row. Derivation
   only: stored rows/history are never rewritten or deleted here.
   EMLE's watchlist cutoff is its European 15 Jan 2027 date, so it
   correctly stays open (non-European closed) until then. */
function cutoffLabel(openUntilAt?: string, openUntil?: string): string {
  if (openUntilAt) {
    const at = new Date(openUntilAt);
    if (!Number.isNaN(at.getTime())) {
      // First timestamp in the offset stored in the ISO string —
      // that offset is the official zone the page stated
      // (+01:00 CET, +00:00 UK time, +05:00 PKT), never a
      // conversion into another zone presented as official.
      const m = openUntilAt.match(/([+-])(\d{2}):(\d{2})$/);
      const offsetMin = m ? (m[1] === "-" ? -1 : 1) * (Number(m[2] ?? 0) * 60 + Number(m[3] ?? 0)) : 0;
      const zone = offsetMin === 60 ? "CET" : offsetMin === 120 ? "CEST"
        : offsetMin === 0 ? "UK time" : offsetMin === 300 ? "PKT"
        : `GMT${offsetMin >= 0 ? "+" : "−"}${Math.abs(offsetMin) / 60}`;
      const fmt = (mins: number) => new Date(at.getTime() + mins * 60000).toLocaleString("en-GB", {
        timeZone: "UTC", day: "numeric", month: "short", year: "numeric",
        hour: "2-digit", minute: "2-digit", hour12: false,
      }).replace(",", "");
      return offsetMin === 300
        ? `call closed ${fmt(300)} PKT`
        : `call closed ${fmt(offsetMin)} ${zone} / ${fmt(300)} PKT`;
    }
  }
  return openUntil ? `deadline ${openUntil} has passed` : "deadline has passed";
}
function deriveClosedUpdate(
  u: { title: string; url: string; status: string; changeNote: string },
  now: Date = new Date(),
): { status: string; title: string; changeNote: string; closedLabel: string | null } {
  const w = WATCHLIST.find((x) => canonicalUrl(x.url) === canonicalUrl(u.url));
  const passed = !!w && !isReferencePage(u.title, u.url) && (w.openUntilAt
    ? now.getTime() >= Date.parse(w.openUntilAt)
    : !!w.openUntil && w.openUntil < now.toISOString().slice(0, 10));
  if (!passed || !w) return { status: u.status, title: u.title, changeNote: u.changeNote, closedLabel: null };
  const label = cutoffLabel(w.openUntilAt, w.openUntil);
  const title = /\bCLOSED\b/.test(u.title) ? u.title : `${u.title} — CLOSED (${label} — do not apply or pay)`;
  const note = `CLOSED — ${label}. The verified official deadline (${w.openUntil ?? ""}) has passed, so this is now CLOSED. Do not apply or pay unless the official page announces a new cycle.`;
  return {
    status: "closed",
    title,
    changeNote: /has passed|official page itself says/i.test(u.changeNote) ? u.changeNote : note,
    closedLabel: label,
  };
}

/* ---------- Launch backend: email alerts + admin (25 Dec 2026) ----------
   Professional backend for public launch: consent-based email
   subscribers with eligibility criteria, automatic follow-up groups
   (purpose:destination), a follow-up queue, and an owner-only admin
   overview. HONEST LIMIT: no email is sent and no Google sign-in
   happens until the owner connects an email provider and a Google
   developer app on the site's own domain at launch. Queue rows stay
   "pending_provider" — never shown as sent. See BACKEND.md. */
const alertEnc = new TextEncoder();
async function alertSha256(text: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", alertEnc.encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
function alertGroupKey(purpose: string, destination: string): string {
  const slug = destination.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  return `${purpose}:${slug || "any-country"}`;
}
function isOwnerViewer(ctx: { viewer?: unknown }): boolean {
  const v = ctx.viewer as { isOwner?: boolean; onBehalfOf?: { museId?: string } } | undefined;
  return v?.isOwner === true && !v.onBehalfOf?.museId;
}

/** Row counts without loading the rows (admin/status stay light and
 *  never pull personal columns into memory just to count them). */
type Db = ReturnType<Ctx["db"]>;
async function countAll(db: Db, table: typeof schema.visaUpdates): Promise<number> {
  const rows = await db.select({ n: sql<number>`count(*)` }).from(table);
  return rows[0]?.n ?? 0;
}
type AccountTable =
  | typeof schema.applications | typeof schema.savedItems
  | typeof schema.fileItems | typeof schema.scamChecks;
async function countAccountRows(db: Db, table: AccountTable, accountId: number): Promise<number> {
  const t = table as typeof schema.applications;
  const rows = await db.select({ n: sql<number>`count(*)` }).from(t)
    .where(eq(t.accountId, accountId));
  return rows[0]?.n ?? 0;
}
function launchSetup() {
  return {
    database: true, adminPanel: true,
    googleLoginLive: googleConfigured(), appleLoginLive: appleConfigured(),
    emailProviderLive: false, customDomainLive: false,
  };
}


/* ---------- Account inbox matching (29 Dec 2026) ----------
   Conservative matching from the signed-in user's OWN interests,
   favourites and profile preferred countries against real official
   visa_updates rows. A specific-country interest only matches an
   update that actually names that country (or is a multi-country
   Erasmus update for a European destination); another country's
   update is never shown as matched merely because it is new. */
const INBOX_CATEGORY_MAP: Record<string, string[]> = {
  study: ["scholarship", "study"],
  work: ["job", "work"],
  visit: ["visa", "visit"],
  hajj: ["hajj-umrah"],
  business: ["visa", "business"],
  family: ["visa", "family"],
  medical: ["visa", "medical"],
  transit: ["visa", "transit"],
};
const EUROPE_DESTINATIONS = new Set([
  "germany", "france", "italy", "spain", "netherlands", "belgium", "austria",
  "hungary", "poland", "czechia", "czech republic", "slovakia", "slovenia",
  "croatia", "romania", "bulgaria", "greece", "portugal", "ireland",
  "denmark", "sweden", "finland", "norway", "iceland", "estonia", "latvia",
  "lithuania", "malta", "cyprus", "luxembourg", "united kingdom", "uk",
]);
function inboxSlug(v: string): string {
  return v.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}
interface InboxUpdateRow {
  id: number; title: string; snippet: string; url: string; source: string;
  category: string; status: string; fetchedAt: Date;
  firstSeenAt: Date | null; changedAt: Date | null; publishedAt: Date | null;
  changeNote: string;
}
async function loadMyInbox(ctx: Ctx, accountId: number) {
  const db = ctx.db<typeof schema>();
  const [updates, interests, saved, profileRows, reads] = await Promise.all([
    db.select().from(schema.visaUpdates).orderBy(desc(schema.visaUpdates.id)).limit(110),
    db.select().from(schema.userInterests).where(eq(schema.userInterests.accountId, accountId)),
    db.select().from(schema.savedItems).where(eq(schema.savedItems.accountId, accountId)),
    db.select().from(schema.userProfile).where(eq(schema.userProfile.accountId, accountId)),
    db.select().from(schema.inboxReads).where(eq(schema.inboxReads.accountId, accountId)),
  ]);
  let preferred: string[] = [];
  try {
    const parsed = JSON.parse(profileRows[0]?.dataJson ?? "{}") as Record<string, unknown>;
    if (typeof parsed["countries"] === "string") {
      preferred = parsed["countries"].split(/[,;]/).map((x) => x.trim()).filter(Boolean).slice(0, 12);
    }
  } catch { preferred = []; }
  const readKeys = new Set(reads.map((r) => r.updateKey));
  const seen = new Set<string>();
  const items: {
    key: string; id: number; title: string; snippet: string; url: string;
    source: string; category: string; status: string; country: string;
    matchReason: string; read: boolean; fetchedAt: string;
    firstSeenAt: string | null; changedAt: string | null;
    publishedAt: string | null; changeNote: string;
  }[] = [];
  for (const u of updates as InboxUpdateRow[]) {
    const key = canonicalUrl(u.url);
    if (seen.has(key)) continue;
    const text = `${u.title} ${u.snippet} ${u.source} ${u.url}`.toLowerCase();
    const textSlug = inboxSlug(text);
    let country = "";
    let reason = "";
    // 1) Favourite match: exact refId slug or exact saved title.
    for (const fav of saved) {
      const refSlug = inboxSlug(fav.refId.replace(/^(study|work|visit)-/, ""));
      const titleHit = fav.title.trim().length >= 8 && text.includes(fav.title.trim().toLowerCase());
      if ((refSlug.length >= 4 && textSlug.includes(refSlug)) || titleHit) {
        reason = `Favourite: ${fav.title}`;
        break;
      }
    }
    // 2) Interest match: category + destination actually named.
    if (!reason) {
      for (const interest of interests) {
        const cats = INBOX_CATEGORY_MAP[interest.purpose] ?? [interest.purpose];
        if (!cats.includes(u.category)) continue;
        const dest = interest.destination.trim();
        if (!dest || dest.toLowerCase() === "any") {
          reason = `Your saved interest: ${interest.purpose}`;
          country = dest;
          break;
        }
        const destLower = dest.toLowerCase();
        const named = text.includes(destLower) || textSlug.includes(inboxSlug(dest))
          || (destLower === "turkey (türkiye)" && (text.includes("türkiye") || text.includes("turkey")))
          || (destLower === "united kingdom" && (text.includes("united kingdom") || text.includes("gov.uk")))
          || (EUROPE_DESTINATIONS.has(destLower) && text.includes("erasmus"));
        if (named) {
          reason = `Your saved interest: ${interest.purpose} · ${dest}`;
          country = dest;
          break;
        }
      }
    }
    // 3) Profile preferred-country match.
    if (!reason) {
      for (const c of preferred) {
        if (text.includes(c.toLowerCase()) || textSlug.includes(inboxSlug(c))) {
          reason = `Preferred country in your profile: ${c}`;
          country = c;
          break;
        }
      }
    }
    if (!reason) continue;
    seen.add(key);
    const derived = deriveClosedUpdate(u);
    items.push({
      key, id: u.id, title: derived.title,
      snippet: derived.closedLabel
        ? `CLOSED — ${derived.closedLabel}. Do not apply or pay. ${displaySnippet(u)}`
        : displaySnippet(u),
      url: u.url,
      source: u.source, category: u.category,
      status: derived.status === "closed" ? "closed"
        : (u.status === "new" || u.status === "changed") && neverNewOrChanged(u.title, u.url, u.publishedAt) ? "current" : u.status,
      country, matchReason: reason, read: readKeys.has(key),
      fetchedAt: u.fetchedAt.toISOString(),
      firstSeenAt: u.firstSeenAt ? u.firstSeenAt.toISOString() : null,
      changedAt: u.changedAt ? u.changedAt.toISOString() : null,
      publishedAt: u.publishedAt ? u.publishedAt.toISOString() : null,
      changeNote: derived.changeNote,
    });
  }
  return { items, unread: items.filter((x) => !x.read).length, hasBasis: interests.length > 0 || saved.length > 0 || preferred.length > 0 };
}

/* Official-domain search registry: every query is registered in
   automation_sources (kind=search_query) so the admin panel shows
   exactly what the automation checks, even when Jarvis is offline. */
const SEARCH_QUERIES: { category: string; q: string }[] = [
  { category: "visa", q: "site:gov.uk OR site:canada.ca OR site:travel.state.gov OR site:home-affairs.ec.europa.eu visa fees processing times changes" },
  { category: "visa", q: "site:vistos.mne.gov.pt OR site:auswaertiges-amt.de OR site:immi.homeaffairs.gov.au OR site:u.ae OR site:france-visas.gouv.fr visa application updates" },
  { category: "scholarship", q: "site:daad.de OR site:erasmus-plus.ec.europa.eu OR site:stipendiumhungaricum.hu OR site:turkiyeburslari.gov.tr scholarship application deadline" },
  { category: "scholarship", q: "site:studyinitaly.esteri.it OR site:kaust.edu.sa OR site:hbku.edu.qa OR site:qu.edu.qa scholarship deadline application" },
  { category: "scholarship", q: "site:stipendiumhungaricum.hu OR site:studyfinder.tpf.hu OR site:turkiyeburslari.gov.tr medicine dentistry nursing pharmacy physiotherapy scholarship" },
  { category: "scholarship", q: "site:pmdc.pk OR site:universitaly.it OR site:daad.de foreign medical dental graduates recognition IMAT admission" },
  { category: "scholarship", q: "site:studyfinder.tpf.hu OR site:qu.edu.qa OR site:hbku.edu.qa OR site:kaust.edu.sa engineering computer science artificial intelligence business law scholarship programme" },
  { category: "job", q: "site:beoe.gov.pk OR site:oec.gov.pk OR site:eures.europa.eu foreign jobs overseas employment" },
  { category: "job", q: "site:make-it-in-germany.com OR site:eures.europa.eu Chancenkarte Ausbildung jobs application" },
  { category: "job", q: "site:nyidanmark.dk SIRI work scheme pay limit collective agreement fee announcement" },
  { category: "hajj-umrah", q: "site:mora.gov.pk Hajj scheme announcement registration" },
  { category: "hajj-umrah", q: "site:haj.gov.sa OR site:nusuk.sa OR site:ksavisa.sa Umrah visa permit Rawdah announcement" },
  { category: "job", q: "site:gov.uk OR site:jobs.nhs.uk OR site:canada.ca OR site:immigration.govt.nz skilled worker health care visa salary sponsorship" },
  { category: "job", q: "site:ssw.go.jp OR site:mohre.gov.ae OR site:hukoomi.gov.qa OR site:enterprise.gov.ie work permit employment" },
  { category: "visa", q: "site:thaievisa.go.th OR site:ica.gov.sg OR site:travel.state.gov visitor visa fee processing" },
  { category: "scholarship", q: "site:aus.edu OR site:aub.edu.lb scholarship tuition deadline admissions" },
  { category: "university", q: "site:whed.net OR site:iau.global recognised higher education institutions accreditation" },
  { category: "hajj-umrah", q: "site:mora.gov.pk Hajj announcement registration instalment policy notification" },
  { category: "hajj-umrah", q: "site:nusuk.sa OR site:ksavisa.sa OR site:haj.gov.sa Umrah visa fee validity announcement" },
  { category: "visa", q: "site:gov.uk OR site:canada.ca OR site:travel.state.gov visa fee increase announcement effective date" },
  { category: "scholarship", q: "site:daad.de OR site:stipendiumhungaricum.hu OR site:turkiyeburslari.gov.tr OR site:kaust.edu.sa application deadline announcement extension" },
  { category: "visa", q: "site:home-affairs.ec.europa.eu Schengen short-stay visa statistics refusal rate" },
  { category: "visa", q: "site:travel.state.gov adjusted refusal rate B visas nationality fiscal year" },
  { category: "visa", q: "site:gov.uk immigration system statistics entry clearance visa outcomes nationality" },
  { category: "visa", q: "site:canada.ca study permit approval rate country of residence statistics" },
  { category: "job", q: "site:beoe.gov.pk foreign jobs new demand permission overseas employment" },
  { category: "job", q: "site:oec.gov.pk jobs advertisement overseas employment corporation apply" },
  { category: "job", q: "site:eures.europa.eu job vacancies nurse driver welder electrician apply" },
  { category: "job", q: "site:jobs.nhs.uk vacancy sponsorship health care worker apply" },
  { category: "job", q: "site:jobbank.gc.ca OR site:canada.ca job vacancies foreign worker LMIA hiring" },
  { category: "job", q: "site:make-it-in-germany.com jobs skilled workers Ausbildung vacancy apply" },
  { category: "job", q: "site:ssw.go.jp OR site:oec.gov.pk EPS Korea specified skilled worker recruitment" },
  { category: "job", q: "site:mohre.gov.ae OR site:hukoomi.gov.qa OR site:enterprise.gov.ie employment vacancy work permit hiring" },
];

export const Actions = {
  getSystemStatus: defineAction({
    description:
      "Public launch-readiness status: confirms the server backend and database are answering, reports official-updates freshness, and honestly lists which owner setup steps (custom domain, Google developer app, email provider) are not live yet. Returns no personal data.",
    request: z.object({}),
    response: z.object({
      backendLive: z.boolean(),
      databaseLive: z.boolean(),
      updatesTotal: z.number(),
      updatesLatestAt: z.string().nullable(),
      automation: z.object({
        sourcesTotal: z.number(), sourcesOk: z.number(), sourcesFailed: z.number(),
        lastRunAt: z.string().nullable(), lastRunStatus: z.string(),
        pendingReview: z.number(), publishedGuideCards: z.number(),
      }),
      checkedAt: z.string(),
      launchSetup: z.object({
        database: z.boolean(), adminPanel: z.boolean(),
        googleLoginLive: z.boolean(), appleLoginLive: z.boolean(), emailProviderLive: z.boolean(),
        customDomainLive: z.boolean(),
      }),
    }),
    async handler(ctx) {
      const db = ctx.db<typeof schema>();
      const [latest, updatesTotal, sources, lastRun, pendingReview, publishedCards] =
        await Promise.all([
          db.select({ fetchedAt: schema.visaUpdates.fetchedAt }).from(schema.visaUpdates)
            .orderBy(desc(schema.visaUpdates.fetchedAt)).limit(1),
          countAll(db, schema.visaUpdates),
          db.select({ lastStatus: schema.automationSources.lastStatus, n: sql<number>`count(*)` })
            .from(schema.automationSources).groupBy(schema.automationSources.lastStatus),
          db.select().from(schema.automationRuns)
            .orderBy(desc(schema.automationRuns.id)).limit(1),
          db.select({ n: sql<number>`count(*)` }).from(schema.automationReviewItems)
            .where(eq(schema.automationReviewItems.status, "pending")),
          db.select({ n: sql<number>`count(*)` }).from(schema.automationReviewItems)
            .where(sql`${schema.automationReviewItems.status} IN ('approved', 'auto_published')`),
        ]);
      const sourceCount = (status: string) =>
        sources.find((x) => x.lastStatus === status)?.n ?? 0;
      return {
        backendLive: true,
        databaseLive: true,
        updatesTotal,
        updatesLatestAt: latest[0]?.fetchedAt ? new Date(latest[0].fetchedAt).toISOString() : null,
        automation: {
          sourcesTotal: sources.reduce((sum, x) => sum + x.n, 0),
          sourcesOk: sourceCount("ok"),
          sourcesFailed: sourceCount("fetch_failed") + sourceCount("broken"),
          lastRunAt: lastRun[0]?.finishedAt ? new Date(lastRun[0].finishedAt).toISOString() : null,
          lastRunStatus: lastRun[0]?.status ?? "never_run",
          pendingReview: pendingReview[0]?.n ?? 0,
          publishedGuideCards: publishedCards[0]?.n ?? 0,
        },
        checkedAt: new Date().toISOString(),
        launchSetup: launchSetup(),
      };
    },
  }),

  getDashboard: defineAction({
    description:
      "Lists the logged-in user's own saved visa applications with checklists, profile, saved items, file checklist, scam checks and encrypted vault, plus the public official updates feed. Without a valid session token it returns ONLY the public feed and empty personal sections — one user never sees another user's data, and legacy unowned rows are hidden from everyone.",
    request: z.object({ token: z.string().max(200).optional() }),
    response: z.object({
      applications: z.array(applicationSchema),
      updates: z.array(
        z.object({
          id: z.number(),
          title: z.string(),
          snippet: z.string(),
          url: z.string(),
          source: z.string(),
          category: z.string(),
          status: z.string(),
          fetchedAt: z.string(),
          firstSeenAt: z.string().nullable(),
          changedAt: z.string().nullable(),
          publishedAt: z.string().nullable(),
          changeNote: z.string(),
        }),
      ),
      status: refreshStatusSchema,
      profileJson: z.string(),
      cvJson: z.string(),
      saved: z.array(z.object({ id: z.number(), kind: z.string(), refId: z.string(), title: z.string(), deadline: z.string().nullable() })),
      fileItems: z.array(z.object({ id: z.number(), name: z.string(), category: z.string(), status: z.string(), expiryDate: z.string().nullable(), note: z.string() })),
      scamChecks: z.array(z.object({ id: z.number(), title: z.string(), verdict: z.string(), createdAt: z.string() })),
      vaultCiphertext: z.string(),
      guideCards: z.array(z.object({
        id: z.number(), title: z.string(), snippet: z.string(), url: z.string(),
        source: z.string(), category: z.string(), country: z.string(),
        deadlineText: z.string(), deadlineDate: z.string().nullable(),
        feeText: z.string(), status: z.string(), confidence: z.string(),
        lastCheckedAt: z.string(),
      })),
      authenticated: z.boolean(),
      /* Own account id only (null for guests) so the client merges
         ONLY this account's device-partition rows into the
         dashboard — never another account's rows from this phone. */
      accountId: z.number().nullable(),
    }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const accountId = await resolveAccountId(ctx, args.token);
      /* Performance (27 Dec 2026): all dashboard reads run in parallel
         (was 8 sequential round-trips, profile fetched twice), so the
         first screen waits for the slowest single query, not the sum.
         Guests skip every personal query entirely. */
      const empty = Promise.resolve([]);
      const [apps, items, updates, profileRows, savedRows, fileRows, scamRows, vaultRows, status, guideCardRows] =
        await Promise.all([
          accountId === null ? empty : db.select().from(schema.applications)
            .where(eq(schema.applications.accountId, accountId))
            .orderBy(desc(schema.applications.updatedAt)),
          accountId === null ? empty : db.select().from(schema.checklistItems)
            .where(eq(schema.checklistItems.accountId, accountId))
            .orderBy(asc(schema.checklistItems.sortOrder)),
          db.select().from(schema.visaUpdates)
            .orderBy(desc(schema.visaUpdates.id)).limit(110),
          accountId === null ? empty : db.select().from(schema.userProfile)
            .where(eq(schema.userProfile.accountId, accountId)),
          accountId === null ? empty : db.select().from(schema.savedItems)
            .where(eq(schema.savedItems.accountId, accountId))
            .orderBy(desc(schema.savedItems.id)),
          accountId === null ? empty : db.select().from(schema.fileItems)
            .where(eq(schema.fileItems.accountId, accountId))
            .orderBy(asc(schema.fileItems.sortOrder), asc(schema.fileItems.id)),
          accountId === null ? empty : db.select().from(schema.scamChecks)
            .where(eq(schema.scamChecks.accountId, accountId))
            .orderBy(desc(schema.scamChecks.id)).limit(20),
          accountId === null ? empty : db.select().from(schema.userVault)
            .where(eq(schema.userVault.accountId, accountId)),
          refreshStatus(ctx, UPDATES_KEY),
          /* Published Guide cards only: auto-published high-confidence
             structured items + owner-approved drafts. Pending/rejected
             review items are never shown to users. */
          db.select().from(schema.automationReviewItems)
            .where(sql`${schema.automationReviewItems.status} IN ('approved', 'auto_published') AND ${schema.automationReviewItems.kind} = 'guide_card'`)
            .orderBy(desc(schema.automationReviewItems.lastSeenAt)).limit(24),
        ]);
      return {
        applications: apps.map((a) => toApplication(a, items)),
        updates: updates.map((u) => {
          // Read-time auto-CLOSED: exact official cutoff passed =
          // CLOSED now, even if the stored row still says "current"
          // because the next refresh has not run yet.
          const derived = deriveClosedUpdate(u);
          return {
          id: u.id,
          title: derived.title,
          snippet: derived.closedLabel
            ? `CLOSED — ${derived.closedLabel}. Do not apply or pay. ${displaySnippet(u)}`
            : displaySnippet(u),
          url: u.url,
          source: u.source,
          category: u.category,
          // Display honesty: standing fee/statistics reference pages
          // and old announcements are never shown NEW/CHANGED, even
          // if an older refresh marked them that way.
          status: derived.status === "closed" ? "closed"
            : (u.status === "new" || u.status === "changed") &&
              neverNewOrChanged(u.title, u.url, u.publishedAt) ? "current" : u.status,
          fetchedAt: u.fetchedAt.toISOString(),
          firstSeenAt: u.firstSeenAt ? u.firstSeenAt.toISOString() : null,
          changedAt: u.changedAt ? u.changedAt.toISOString() : null,
          publishedAt: u.publishedAt ? u.publishedAt.toISOString() : null,
          changeNote: derived.changeNote,
          };
        }),
        status,
        profileJson: profileRows[0]?.dataJson ?? "{}",
        cvJson: profileRows[0]?.cvJson ?? "{}",
        saved: savedRows.map((x) => ({ id: x.id, kind: x.kind, refId: x.refId, title: x.title, deadline: x.deadline })),
        fileItems: fileRows.map((x) => ({ id: x.id, name: x.name, category: x.category, status: x.status, expiryDate: x.expiryDate, note: x.note })),
        scamChecks: scamRows.map((x) => ({ id: x.id, title: x.title, verdict: x.verdict, createdAt: x.createdAt.toISOString() })),
        vaultCiphertext: vaultRows[0]?.ciphertext ?? "",
        guideCards: guideCardRows.map((g) => ({
          id: g.id, title: g.title, snippet: g.snippet, url: g.url,
          source: g.source, category: g.category, country: g.country,
          deadlineText: g.deadlineDate && g.deadlineDate < new Date().toISOString().slice(0, 10)
            && !/^CLOSED/.test(g.deadlineText)
            ? `CLOSED — deadline ${g.deadlineDate} has passed. ${g.deadlineText}`
            : g.deadlineText,
          deadlineDate: g.deadlineDate, feeText: g.feeText,
          status: g.status, confidence: g.confidence,
          lastCheckedAt: g.lastSeenAt.toISOString(),
        })),
        authenticated: accountId !== null,
        accountId,
      };
    },
  }),

  createApplication: defineAction({
    description:
      "Saves a new self-apply visa plan (route, purpose, profile answers, readiness score and personalised document checklist) to the logged-in user's own account so they can continue later. Login required — guest plans are never stored in a shared pool. Never stores passport numbers, passwords or payment details.",
    request: z.object({
      token: z.string().max(200).optional(),
      nationality: z.string().trim().min(1).max(80),
      residence: z.string().trim().min(1).max(80),
      destination: z.string().trim().min(1).max(80),
      purpose: z.string().trim().min(1).max(40).regex(/^[a-z][a-z-]*$/),
      profileJson: jsonObjectString(4000),
      readinessScore: z.number().int().min(0).max(100),
      checklist: z
        .array(
          z.object({
            label: z.string().trim().min(1).max(160),
            detail: z.string().max(320),
          }),
        )
        .min(1)
        .max(60),
    }),
    response: z.object({ id: z.number() }),
    async handler(ctx, args) {
      const accountId = await requireAccountId(ctx, args.token);
      const db = ctx.db<typeof schema>();
      assertUnderLimit(
        await countAccountRows(db, schema.applications, accountId),
        ACCOUNT_LIMITS.applications, "applications",
      );
      const [row] = await db
        .insert(schema.applications)
        .values({
          accountId,
          nationality: args.nationality,
          residence: args.residence,
          destination: args.destination,
          purpose: args.purpose,
          profileJson: args.profileJson,
          readinessScore: args.readinessScore,
        })
        .returning();
      if (!row) throw new Error("Could not save your application plan. Please try again.");
      await db.insert(schema.checklistItems).values(
        args.checklist.map((c, i) => ({
          accountId,
          applicationId: row.id,
          label: c.label,
          detail: c.detail,
          sortOrder: i,
        })),
      );
      ctx.invalidateQueries();
      return { id: row.id };
    },
  }),

  updateApplication: defineAction({
    description:
      "Updates one of the logged-in user's own saved applications (tracker stage, target travel date, appointment date, personal notes). Another user's application can never be touched.",
    request: z.object({
      token: z.string().max(200).optional(),
      id: z.number().int().positive(),
      stage: z.enum(["preparing", "form", "appointment", "submitted", "waiting", "approved", "refused"]),
      targetDate: isoDateOrNull,
      appointmentDate: isoDateOrNull,
      notes: z.string().max(2000),
    }),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx, args) {
      const accountId = await requireAccountId(ctx, args.token);
      const db = ctx.db<typeof schema>();
      const rows = await db
        .update(schema.applications)
        .set({
          stage: args.stage,
          targetDate: args.targetDate || null,
          appointmentDate: args.appointmentDate || null,
          notes: args.notes,
          updatedAt: new Date(),
        })
        .where(and(eq(schema.applications.id, args.id), eq(schema.applications.accountId, accountId)))
        .returning();
      if (rows.length === 0) throw new Error("Yeh application aap ke account mein nahi mili. / This application was not found in your account.");
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  toggleChecklistItem: defineAction({
    description: "Marks one of the logged-in user's own document-checklist items as ready or not ready.",
    request: z.object({
      token: z.string().max(200).optional(),
      itemId: z.number().int().positive(),
      done: z.boolean(),
    }),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx, args) {
      const accountId = await requireAccountId(ctx, args.token);
      const db = ctx.db<typeof schema>();
      const rows = await db
        .update(schema.checklistItems)
        .set({ done: args.done ? 1 : 0 })
        .where(and(eq(schema.checklistItems.id, args.itemId), eq(schema.checklistItems.accountId, accountId)))
        .returning();
      if (rows.length === 0) throw new Error("Yeh checklist item aap ke account mein nahi mila. / This checklist item was not found in your account.");
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  deleteApplication: defineAction({
    description: "Deletes one of the logged-in user's own saved application plans and its checklist.",
    request: z.object({ token: z.string().max(200).optional(), id: z.number().int().positive() }),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx, args) {
      const accountId = await requireAccountId(ctx, args.token);
      const db = ctx.db<typeof schema>();
      const owned = (await db.select().from(schema.applications)
        .where(and(eq(schema.applications.id, args.id), eq(schema.applications.accountId, accountId))))[0];
      if (!owned) throw new Error("Yeh application aap ke account mein nahi mili. / This application was not found in your account.");
      await db
        .delete(schema.checklistItems)
        .where(and(eq(schema.checklistItems.applicationId, args.id), eq(schema.checklistItems.accountId, accountId)));
      await db.delete(schema.applications)
        .where(and(eq(schema.applications.id, args.id), eq(schema.applications.accountId, accountId)));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  searchUniversities: defineAction({
    description:
      "Searches the global university directory (Hipo university-domains-list, MIT) by university name (including short names like KAUST/HBKU and close-spelling matches), city/state, country or domain, returning official university websites with full domains, match kind and total coverage counts. A selected country is a hard filter. Sector, fields, tuition and deadlines are not in this source and are never guessed.",
    request: z.object({
      query: z.string().trim().max(120),
      country: z.string().trim().max(100),
      limit: z.number().int().min(1).max(50),
      offset: z.number().int().min(0).max(20000),
    }),
    response: z.object({
      totalInstitutions: z.number(),
      totalCountries: z.number(),
      totalMatches: z.number(),
      countries: z.array(z.string()),
      sourceUrl: z.string(),
      repoUrl: z.string(),
      fetchedAt: z.string(),
      stale: z.boolean(),
      results: z.array(
        z.object({
          name: z.string(),
          country: z.string(),
          alphaTwoCode: z.string(),
          stateProvince: z.string(),
          domains: z.array(z.string()),
          webPages: z.array(z.string()),
          matchKind: z.enum(["browse", "exact", "name", "alias", "domain", "close-spelling", "place"]),
          score: z.number(),
        }),
      ),
    }),
    async handler(ctx, args) {
      assertSearchBudget(ctx, "universities", 240, 10 * 60 * 1000);
      const data = await loadUniversities(ctx, false);
      const { totalMatches, hits } = searchPreparedUniversities(
        data.index, args.query, args.country, args.limit, args.offset,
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
    },
  }),


  refreshVisaUpdates: defineAction({
    description:
      "Full-software automation engine: checks the official source registry (fixed watchlist pages directly, with one retry) plus official-domain search (government, university and programme domains; Hajj/Umrah via mora.gov.pk, nusuk.sa, ksavisa.sa, haj.gov.sa) for announcements and changed fees, deadlines and rules across Study, Job, Visit and the separate Hajj/Umrah page. Honest marks: NEW means first seen here (announcements published over 90 days ago are never NEW), CHANGED only on a meaningful fee/date/rule diff with a plain-words note, CLOSED only when the official page itself says applications/registration are closed or the deadline has passed — disappearing from search results is archived as 'not in latest check', never closed. Runs twice daily, on page open when stale, and from Refresh; never changes user applications or saved data.",
    request: z.object({ trigger: z.enum(["scheduled", "page_open", "manual", "admin"]).default("manual") }),
    response: z.object({ status: refreshStatusSchema }),
    async handler(ctx, args) {
      /* Auto-refresh fires on page open when updates are stale, so
         two tabs/viewports can call this at once. The burst limit
         still stops the second run, but it must answer with the
         current status instead of a 500 the page shows as broken. */
      try {
        if (!(args.trigger === "admin" && isOwnerViewer(ctx))) {
          assertSearchBudget(ctx, "refresh", 1, 10 * 60 * 1000);
        }
      } catch {
        return { status: await refreshStatus(ctx, UPDATES_KEY) };
      }
      const db = ctx.db<typeof schema>();
      const failedCategories = new Set<string>();
      const failedWatchlistUrls = new Set<string>();
      /* Automation telemetry for the run log / registry / review
         queue. Collected during fetch, persisted in save (or in the
         failure path) so every run — scheduled, page-open or manual
         — leaves an honest record even when Jarvis is offline. */
      const runStartedAt = new Date();
      const telemetry = {
        sourcesOk: 0, sourcesFailed: 0, searchFailed: 0,
        duplicatesDropped: 0, draftsCreated: 0, autoPublished: 0,
        queuedEmails: 0, inboxMatched: 0,
        broken: [] as { title: string; url: string; source: string; category: string; httpStatus: number }[],
        redirected: [] as { title: string; url: string; source: string; category: string; finalUrl: string }[],
        sourceResults: new Map<string, { status: string; httpStatus: number | null; finalUrl: string; signature: string }>(),
      };
      /* Learned check order + search rotation (self-improving loop
         + speed): sources that change/fail often are checked first;
         each run searches the 13 least-recently-checked registered
         queries, so twice-daily runs cover all 25 every day and a
         run finishes well inside its budget. */
      let watchlistOrder = [...WATCHLIST];
      let runQueries = SEARCH_QUERIES.slice(0, 16);
      try {
        const registry = await db.select().from(schema.automationSources);
        const priorityByUrl = new Map(registry.map((x) => [x.url, x.priority]));
        watchlistOrder = [...WATCHLIST].sort((a, b) =>
          (priorityByUrl.get(canonicalUrl(b.url)) ?? 0) -
          (priorityByUrl.get(canonicalUrl(a.url)) ?? 0));
        const checkedAtByKey = new Map(registry
          .filter((x) => x.kind === "search_query")
          .map((x) => [x.url, x.lastCheckedAt?.getTime() ?? 0]));
        runQueries = [...SEARCH_QUERIES]
          .sort((a, b) =>
            (checkedAtByKey.get(`search:${a.category}:${shortHash(a.q)}`) ?? 0) -
            (checkedAtByKey.get(`search:${b.category}:${shortHash(b.q)}`) ?? 0))
          .slice(0, 16);
      } catch { /* first run before registry exists: defaults above */ }
      const runQueryKeys = new Set(runQueries.map(
        (q) => `search:${q.category}:${shortHash(q.q)}`));
      const status = await refreshData(ctx, UPDATES_KEY, {
        label: "official updates (scholarships, jobs, visa rules, Hajj/Umrah announcements)",
        timeoutMs: 300_000,
        fetch: async (signal): Promise<FeedRow[]> => {
          signal.throwIfAborted();
          const found: FeedRow[] = [];
          // 1) Fixed official watchlist — fetched directly every run.
          for (let i = 0; i < watchlistOrder.length; i += 16) {
            signal.throwIfAborted();
            await Promise.all(watchlistOrder.slice(i, i + 16).map(async (w) => {
              let httpStatus: number | null = null;
              try {
                /* One automatic retry with a short pause: a single
                   network reset must not mark an official source
                   failed for the whole run. */
                let res: Response | null = null;
                for (let attempt = 0; attempt < 2; attempt++) {
                  try {
                    res = await fetch(w.url, {
                      redirect: "follow",
                      signal: AbortSignal.timeout(12_000),
                      headers: { "user-agent": "Mozilla/5.0 (compatible; GlobalVisaGuidance/1.0)", accept: "text/html,application/xhtml+xml" },
                    });
                    httpStatus = res.status;
                    if (res.ok) break;
                    // Retry only transient failures (network / 5xx).
                    // 403/404/410 will not heal by retrying and only
                    // slow the run down.
                    if (res.status < 500) break;
                  } catch { res = null; }
                  if (attempt === 0) await new Promise((r) => setTimeout(r, 500));
                }
                if (!res || !res.ok) throw new Error(`watchlist ${httpStatus ?? "network"}`);
                const html = (await res.text()).slice(0, 600_000);
                const text = stripHtml(html).slice(0, 120_000);
                const meta = html.match(/<meta[^>]+(?:name|property)=["'](?:description|og:description)["'][^>]+content=["']([^"']+)["']/i)?.[1]
                  ?? html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+(?:name|property)=["'](?:description|og:description)["']/i)?.[1];
                // A verified status note (OPEN/CHANGED/CLOSED/UPCOMING, checked
                // on the official page) is shown as-is; a generic meta
                // description must never hide its deadline/warning.
                const snippet = cleanSnippet(/^(OPEN|UPDATED|CHANGED|CLOSED|UPCOMING)\b/.test(w.note)
                  ? w.note : meta ? stripHtml(meta) : w.note);
                // Signature from keyword sentences only, so page chrome,
                // counters and rotating banners never mark CHANGED.
                const keywordText = text.split(/(?<=[.!?])\s+/)
                  .filter((sent) => RULE_KEYWORDS.some((k) => sent.toLowerCase().includes(k)))
                  .join(" ").slice(0, 20_000);
                const signature = meaningfulSignature(`${w.title} ${keywordText}`);
                telemetry.sourcesOk += 1;
                telemetry.sourceResults.set(canonicalUrl(w.url), {
                  status: "ok", httpStatus, finalUrl: res.url || w.url, signature,
                });
                try {
                  const fromHost = new URL(w.url).hostname.replace(/^www\./, "");
                  const toHost = new URL(res.url || w.url).hostname.replace(/^www\./, "");
                  if (fromHost !== toHost) {
                    telemetry.redirected.push({ title: w.title, url: w.url, source: w.source, category: w.category, finalUrl: res.url });
                  }
                } catch { /* keep original */ }
                found.push({
                  title: w.title, snippet, url: w.url, source: w.source, category: w.category,
                  publishedAt: extractPublishedDate(`${w.title} ${snippet}`, w.url),
                  signature,
                  closureText: closurePhrase(keywordText) ?? "",
                  watchlist: true, openUntil: w.openUntil, openUntilAt: w.openUntilAt, verifiedAt: w.verifiedAt,
                  httpStatus: httpStatus ?? undefined, finalUrl: res.url || w.url,
                });
              } catch {
                // Some official sites block/reset automated fetches
                // (hec.gov.pk resets, pk.emb-japan.go.jp returns 403).
                // A research-verified entry must not vanish from the
                // feed because of that: show it with its verified note
                // and checked date until its deadline passes. Entries
                // without a verified date keep the old behaviour
                // (previous row is kept, never marked closed).
                telemetry.sourcesFailed += 1;
                const broken = httpStatus === 404 || httpStatus === 410;
                telemetry.sourceResults.set(canonicalUrl(w.url), {
                  status: broken ? "broken" : "fetch_failed",
                  httpStatus, finalUrl: "", signature: "",
                });
                if (broken) {
                  telemetry.broken.push({ title: w.title, url: w.url, source: w.source, category: w.category, httpStatus: httpStatus ?? 0 });
                }
                const todayIso = new Date().toISOString().slice(0, 10);
                // Cutoff-aware: an explicit official cutoff instant
                // decides in absolute time, never a calendar date.
                const watchlistStillOpen = w.openUntilAt
                  ? Date.now() < Date.parse(w.openUntilAt)
                  : (!w.openUntil || w.openUntil >= todayIso);
                if (w.verifiedAt && /^(OPEN|UPDATED|CHANGED|CLOSED|UPCOMING)\b/.test(w.note) &&
                    watchlistStillOpen) {
                  found.push({
                    title: w.title, snippet: cleanSnippet(w.note), url: w.url,
                    source: w.source, category: w.category,
                    publishedAt: extractPublishedDate(`${w.title} ${w.note}`, w.url),
                    signature: meaningfulSignature(`${w.title} ${w.note}`),
                    closureText: "", watchlist: true, openUntil: w.openUntil, openUntilAt: w.openUntilAt,
                    verifiedAt: w.verifiedAt, fetchFailed: true,
                    httpStatus: httpStatus ?? undefined,
                  });
                } else {
                  failedWatchlistUrls.add(canonicalUrl(w.url));
                }
              }
            }));
          }
          const queries = runQueries;
          for (let i = 0; i < queries.length; i += 13) {
            signal.throwIfAborted();
            await Promise.all(queries.slice(i, i + 13).map(async ({ category, q }) => {
              try {
                const res = await ctx.tool.web_search(q, { language_code: "en", timeout_secs: 20 });
                for (const r of searchHits(res.content)) {
                  if (!r.url || !r.title) continue;
                  if (!isOfficialUrl(r.url)) continue; // official domains only
                  const snippet = cleanSnippet((r.snippet ?? "")
                    .replace(/Last Updated:[^\n]*/gi, "")
                    .replace(/Last Crawl:[^\n]*/gi, "")
                    .replace(/\n{2,}/g, "\n").trim());
                  const cleanTitle = enrichTitle(
                    r.title.replace(/\s*[|\u2013-]\s*(Last Updated|Last Crawl)[^|]*$/i, "").trim(),
                    r.url, snippet);
                  if (cleanTitle.length < 8) continue;
                  /* Fee-demanding "jobs" are scams: dropped here so
                     they can never reach the feed, even if an
                     official-domain page was compromised or the
                     snippet quotes an agent. */
                  if (category === "job" && isScamJobText(cleanTitle, snippet)) continue;
                  found.push({
                    title: cleanTitle.slice(0, 220),
                    snippet,
                    url: r.url,
                    source: (r.source ?? "").slice(0, 120),
                    category,
                    publishedAt: extractPublishedDate(`${cleanTitle} ${snippet}`, r.url),
                    signature: meaningfulSignature(`${cleanTitle} ${snippet}`),
                    closureText: closurePhrase(`${cleanTitle} ${snippet}`) ?? "",
                    watchlist: false,
                  });
                }
              } catch {
                failedCategories.add(category);
                telemetry.searchFailed += 1;
              }
            }));
          }
          // 3) Global university directory re-verification.
          try {
            const uni = await loadUniversities(ctx, false);
            const title = `Global university directory re-verified: ${uni.records.length.toLocaleString()} universities in ${uni.countries.length} countries`;
            const snippet = "Directory source re-checked in this refresh. Name, country, domain and official website are complete; government/private, fields, tuition and deadlines must be checked on each official university site. Recognition: check WHED and HEC/PM&DC where relevant.";
            found.push({
              title, snippet, url: UNIVERSITY_REPO_URL,
              source: "Hipo university-domains-list (MIT)", category: "university",
              publishedAt: null, signature: meaningfulSignature(title),
              closureText: "", watchlist: true,
            });
          } catch {
            failedWatchlistUrls.add(canonicalUrl(UNIVERSITY_REPO_URL));
          }
          // Dedupe: one row per canonical URL and per topic+country.
          // Watchlist rows win; otherwise the longer snippet wins.
          const byKey = new Map<string, FeedRow>();
          for (const f of found) {
            for (const key of [`url:${canonicalUrl(f.url)}`, `topic:${topicKey(f.title, f.url)}`]) {
              const existing = byKey.get(key);
              if (!existing || (f.watchlist && !existing.watchlist) ||
                  (f.watchlist === existing.watchlist && f.snippet.length > existing.snippet.length)) {
                byKey.set(key, f);
              }
            }
          }
          const unique = [...new Set(byKey.values())];
          telemetry.duplicatesDropped = Math.max(0, found.length - unique.length);
          // Balance search categories; watchlist is always kept.
          const caps: Record<string, number> = { scholarship: 18, visa: 14, job: 12, "hajj-umrah": 10, university: 4 };
          const counts: Record<string, number> = {};
          return unique.filter((f) => {
            if (f.watchlist) return true;
            const cap = caps[f.category] ?? 10;
            counts[f.category] = (counts[f.category] ?? 0) + 1;
            return (counts[f.category] ?? 0) <= cap;
          }).slice(0, 72);
        },
        save: async (rows) => {
          if (rows.length === 0) return;
          const previous = await db.select().from(schema.visaUpdates);
          const prevByUrl = new Map(previous.map((p) => [canonicalUrl(p.url), p]));
          const prevByTopic = new Map(previous.map((p) => [topicKey(p.title, p.url), p]));
          const now = new Date();
          const dayMs = 24 * 3600 * 1000;
          const fmtDay = (d: Date) => d.toLocaleDateString("en-GB", { timeZone: "Asia/Karachi", day: "numeric", month: "short", year: "numeric" });
          const marked = rows.map((r) => {
            const prev = prevByUrl.get(canonicalUrl(r.url)) ?? prevByTopic.get(topicKey(r.title, r.url));
            const publishedAt = r.publishedAt ?? prev?.publishedAt ?? null;
            // Fetch-failed verified rows were last actually checked on
            // their verified date — never claim they were checked now.
            const rowFetchedAt = r.fetchFailed && r.verifiedAt
              ? new Date(`${r.verifiedAt}T00:00:00Z`) : now;
            const firstSeenAt = prev?.firstSeenAt ?? prev?.fetchedAt ?? rowFetchedAt;
            let status = "current";
            let changedAt: Date | null = prev?.changedAt ?? null;
            let changeNote = prev?.changeNote ?? "";
            const reference = neverNewOrChanged(r.title, r.url, publishedAt);
            // Cutoff-aware auto-close (1 Jan 2027 timezone fix):
            // where the official page states an exact time/zone,
            // the explicit latest stated cutoff instant decides in
            // absolute time; the plain UTC-date rule is only for
            // date-only deadlines with no verified closing time.
            const verifiedOpen = r.openUntilAt
              ? now.getTime() < Date.parse(r.openUntilAt)
              : !!r.openUntil && r.openUntil >= now.toISOString().slice(0, 10);
            const deadlinePassed = r.openUntilAt
              ? now.getTime() >= Date.parse(r.openUntilAt)
              : !!r.openUntil && r.openUntil < now.toISOString().slice(0, 10);
            if (deadlinePassed && !isReferencePage(r.title, r.url)) {
              // Expired auto-close: the verified official deadline
              // has passed, so the route closes itself — nobody has
              // to remember to switch it off.
              status = "closed";
              if (prev?.status !== "closed") {
                changedAt = now;
                changeNote = `CLOSED — ${cutoffLabel(r.openUntilAt, r.openUntil)}. The verified official deadline (${r.openUntil}) has passed, so this is now CLOSED (auto-closed ${fmtDay(now)} PKT). Do not apply or pay unless the official page announces a new cycle.`;
              }
            } else if (r.closureText && !verifiedOpen && !isReferencePage(r.title, r.url)) {
              // CLOSED only on the official page's own closure wording.
              status = "closed";
              if (prev?.status !== "closed") {
                changedAt = now;
                changeNote = `The official page itself says: "${r.closureText}" (noticed ${fmtDay(now)} PKT). Do not apply or pay for this route unless the official page reopens it.`;
              }
            } else if (!prev) {
              if (reference) {
                // Standing fee/statistics reference page or old
                // announcement: background information, never NEW.
                status = "current";
                changeNote = publishedAt && now.getTime() - publishedAt.getTime() > 90 * dayMs
                  ? `First seen here ${fmtDay(now)} PKT, but the official announcement is older (date stated in official text: ${fmtDay(publishedAt)}), so it is not marked NEW.`
                  : `Standing official reference page (fees/statistics), first seen here ${fmtDay(now)} PKT — shown as Current, never as a new announcement.`;
              } else {
                status = "new";
                changedAt = now;
                changeNote = publishedAt
                  ? `Date stated in official text: ${fmtDay(publishedAt)}; first seen here ${fmtDay(now)} PKT.`
                  : `First seen here ${fmtDay(now)} PKT. The official page did not state a date.`;
              }
            } else if (prev.status === "closed" || prev.status === "archived") {
              // Returning from archived is NOT a change — it only means
              // search found it again. Only a page that was officially
              // CLOSED and no longer shows closure wording is CHANGED
              // (and never for reference pages / old announcements).
              status = prev.status === "closed" && !reference ? "changed" : "current";
              if (status === "changed") changedAt = now;
              changeNote = prev.status === "closed"
                ? `This official page no longer shows the closure wording and is back in the latest check (${fmtDay(now)} PKT) — verify the current status on the official page before applying or paying.`
                : `Back in the latest check (${fmtDay(now)} PKT) after being absent from search results. Absence never meant closed; verify on the official page.`;
            } else {
              const diff = reference ? null : signatureDiffNote(prev.contentSignature, r.signature);
              if (diff) {
                status = "changed";
                changedAt = now;
                changeNote = diff;
              } else if (reference && (prev.status === "new" || prev.status === "changed")) {
                status = "current";
              } else if (prev.status === "new" && now.getTime() - firstSeenAt.getTime() > 14 * dayMs) {
                status = "current";
              } else if (prev.status === "new" && publishedAt && now.getTime() - publishedAt.getTime() > 90 * dayMs) {
                status = "current";
                changeNote = `First seen here ${fmtDay(firstSeenAt)} PKT; the official announcement is older (date stated in official text: ${fmtDay(publishedAt)}), so it is not marked NEW.`;
              } else {
                status = prev.status === "changed" && changedAt && now.getTime() - changedAt.getTime() < 14 * dayMs
                  ? "changed" : "current";
                if (status === "current" && prev.status === "changed") changeNote = prev.changeNote;
              }
            }
            return {
              title: r.title, snippet: r.snippet, url: r.url, source: r.source,
              category: r.category, status, fetchedAt: rowFetchedAt,
              firstSeenAt, changedAt, publishedAt, changeNote,
              contentSignature: r.signature,
            };
          });
          const currentKeys = new Set(rows.flatMap((r) => [canonicalUrl(r.url), topicKey(r.title, r.url)]));
          const missing = previous.filter((p) =>
            !currentKeys.has(canonicalUrl(p.url)) && !currentKeys.has(topicKey(p.title, p.url)));
          const kept = missing.flatMap((p) => {
            const lastSeen = p.fetchedAt;
            const ageDays = (now.getTime() - lastSeen.getTime()) / dayMs;
            const base = {
              title: p.title, snippet: p.snippet, url: p.url, source: p.source,
              category: p.category, fetchedAt: p.fetchedAt,
              firstSeenAt: p.firstSeenAt ?? p.fetchedAt, changedAt: p.changedAt,
              publishedAt: p.publishedAt, contentSignature: p.contentSignature,
            };
            if (failedCategories.has(p.category) || failedWatchlistUrls.has(canonicalUrl(p.url))) {
              // Source could not be checked: keep last-verified state.
              return [{ ...base, status: p.status === "new" ? "current" : p.status, changeNote: p.changeNote }];
            }
            if (p.status === "closed") {
              // Official closure stays known for 30 days, then drops.
              return ageDays <= 30 ? [{ ...base, status: "closed", changeNote: p.changeNote }] : [];
            }
            // Disappeared from search: neutral archive, NEVER closed.
            if (ageDays > 45) return [];
            return [{
              ...base, status: "archived",
              changeNote: `Not in the latest check (last seen in this feed ${fmtDay(lastSeen)} PKT). Disappearing from search results does not mean closed — check the official page for its current status.`,
            }];
          }).sort((a, b) => b.fetchedAt.getTime() - a.fetchedAt.getTime()).slice(0, 24);
          const all = [...marked, ...kept];
          const seenKeys = new Set<string>();
          const deduped = all.filter((r) => {
            const k = canonicalUrl(r.url);
            const tk = topicKey(r.title, r.url);
            if (seenKeys.has(k) || seenKeys.has(tk)) return false;
            seenKeys.add(k); seenKeys.add(tk);
            return true;
          });
          await db.delete(schema.visaUpdates);
          await db.insert(schema.visaUpdates).values(deduped);

          /* ---- Full-software automation persistence ----
             Registry sync, Guide-draft/review queue, matching-user
             email queue and the run log. Wrapped so an automation
             bookkeeping failure can never lose the official feed
             that was just saved; the failure is recorded instead. */
          try {
            const todayIso = now.toISOString().slice(0, 10);
            // 1) Official source registry sync.
            const registryRows = [
              ...WATCHLIST.map((w) => ({
                url: canonicalUrl(w.url), title: w.title, source: w.source,
                category: w.category, kind: "watchlist",
                openUntil: w.openUntil ?? null, verifiedAt: w.verifiedAt ?? null,
              })),
              { url: canonicalUrl(UNIVERSITY_REPO_URL), title: "Global university directory source (Hipo, MIT)",
                source: "github.com/Hipo", category: "university", kind: "university",
                openUntil: null, verifiedAt: null },
              ...SEARCH_QUERIES.map((q) => ({
                url: `search:${q.category}:${shortHash(q.q)}`,
                title: `Official-domain search (${q.category}): ${q.q}`,
                source: "official-domain search", category: q.category,
                kind: "search_query", openUntil: null, verifiedAt: null,
              })),
            ];
            const existingSources = await db.select().from(schema.automationSources);
            const sourceByUrl = new Map(existingSources.map((x) => [x.url, x]));
            for (const reg of registryRows) {
              const result = telemetry.sourceResults.get(reg.url);
              const prevSource = sourceByUrl.get(reg.url);
              const isSearch = reg.kind === "search_query";
              const status = result?.status
                ?? (reg.kind === "university"
                  ? (failedWatchlistUrls.has(reg.url) ? "fetch_failed" : "ok")
                  : isSearch
                    ? (telemetry.searchFailed > 0 ? "partial" : "ok")
                    : "never_checked");
              const failed = status === "fetch_failed" || status === "broken";
              const signatureChanged = !!result?.signature &&
                !!prevSource?.lastSignature &&
                result.signature !== prevSource.lastSignature;
              const changeCount = (prevSource?.changeCount ?? 0) +
                (signatureChanged ? 1 : 0);
              const values = {
                title: reg.title, source: reg.source, category: reg.category,
                kind: reg.kind, enabled: 1,
                openUntil: reg.openUntil, verifiedAt: reg.verifiedAt,
                lastCheckedAt: now,
                lastOkAt: status === "ok" ? now : (prevSource?.lastOkAt ?? null),
                lastStatus: status,
                httpStatus: result?.httpStatus ?? null,
                finalUrl: result?.finalUrl ?? "",
                consecutiveFailures: failed ? (prevSource?.consecutiveFailures ?? 0) + 1 : 0,
                lastSignature: result?.signature || (prevSource?.lastSignature ?? ""),
                changeCount,
                priority: sourcePriority(changeCount,
                  failed ? (prevSource?.consecutiveFailures ?? 0) + 1 : 0),
                updatedAt: now,
              };
              if (isSearch && !runQueryKeys.has(reg.url) && prevSource) {
                // Rotation: a query not searched this run keeps its
                // honest previous check time/status.
                values.lastCheckedAt = prevSource.lastCheckedAt ?? now;
                values.lastStatus = prevSource.lastStatus;
              }
              if (prevSource) {
                await db.update(schema.automationSources).set(values)
                  .where(eq(schema.automationSources.id, prevSource.id));
              } else {
                await db.insert(schema.automationSources).values({
                  url: reg.url, ...values, createdAt: now,
                });
              }
            }

            // 2) Guide-draft / review queue. New, changed, closed and
            // verified-watchlist items become structured draft Guide
            // cards (deadline / fee / official link as separate
            // fields). Only high-confidence structured items
            // auto-publish; everything uncertain waits for the owner.
            const existingItems = await db.select().from(schema.automationReviewItems);
            const itemByKey = new Map(existingItems.map((x) => [x.dedupeKey, x]));
            const upsertItem = async (item: {
              dedupeKey: string; kind: string; title: string; snippet: string;
              url: string; source: string; category: string; country: string;
              deadlineText: string; deadlineDate: string | null; feeText: string;
              confidence: string; status: string; reason: string; signature: string;
            }) => {
              const prevItem = itemByKey.get(item.dedupeKey);
              if (prevItem) {
                // A rejected item stays rejected for the same
                // signature; an approved/auto item stays published.
                await db.update(schema.automationReviewItems)
                  .set({ lastSeenAt: now })
                  .where(eq(schema.automationReviewItems.id, prevItem.id));
                return;
              }
              await db.insert(schema.automationReviewItems).values({
                ...item, firstSeenAt: now, lastSeenAt: now,
                decidedAt: item.status === "auto_published" ? now : null,
              });
              if (item.status === "auto_published") telemetry.autoPublished += 1;
              else telemetry.draftsCreated += 1;
            };
            for (let i = 0; i < rows.length; i++) {
              const r = rows[i];
              const m = marked[i];
              if (!r || !m) continue;
              const interesting = m.status === "new" || m.status === "changed" ||
                m.status === "closed" || (r.watchlist && !!r.verifiedAt);
              if (!interesting || isReferencePage(r.title, r.url)) continue;
              const deadline = extractDeadline(r.title, r.snippet, r.openUntil);
              const feeText = extractFee(r.title, r.snippet);
              const cls = classifyOfficialItem({
                title: r.title, snippet: r.snippet, watchlist: r.watchlist,
                verifiedAt: r.verifiedAt, openUntil: r.openUntil,
                status: m.status, deadlineDate: deadline.date,
                closureText: r.closureText, fetchFailed: r.fetchFailed,
              });
              await upsertItem({
                dedupeKey: `guide|${canonicalUrl(r.url)}|${shortHash(`${r.signature}|${m.status}`)}`,
                kind: "guide_card", title: r.title, snippet: r.snippet,
                url: r.url, source: r.source, category: r.category,
                country: countryFromTitle(r.title),
                deadlineText: m.status === "closed"
                  ? `CLOSED — ${deadline.text}` : deadline.text,
                deadlineDate: deadline.date, feeText,
                confidence: cls.confidence,
                status: cls.autoPublish ? "auto_published" : "pending",
                reason: cls.reason, signature: r.signature,
              });
            }
            for (const b of telemetry.broken) {
              await upsertItem({
                dedupeKey: `broken|${canonicalUrl(b.url)}|${b.httpStatus}`,
                kind: "broken_link", title: b.title,
                snippet: `Official page returned HTTP ${b.httpStatus} in this automation run. The last verified note stays in the feed until the owner replaces or removes this source.`,
                url: b.url, source: b.source, category: b.category,
                country: countryFromTitle(b.title),
                deadlineText: "Check official page", deadlineDate: null,
                feeText: "Check official page", confidence: "low",
                status: "pending",
                reason: "Broken official link (404/410) — owner review required; never auto-fixed with a guessed URL.",
                signature: "",
              });
            }
            for (const rd of telemetry.redirected) {
              await upsertItem({
                dedupeKey: `redirect|${canonicalUrl(rd.url)}|${shortHash(rd.finalUrl)}`,
                kind: "redirect", title: rd.title,
                snippet: `Official page now redirects to a different host: ${rd.finalUrl}`,
                url: rd.url, source: rd.source, category: rd.category,
                country: countryFromTitle(rd.title),
                deadlineText: "Check official page", deadlineDate: null,
                feeText: "Check official page", confidence: "low",
                status: "pending",
                reason: "Redirect to a different host — owner must confirm the new official home before the registry URL changes.",
                signature: "",
              });
            }

            // 3) Matching users: inbox is computed live from each
            // user's own interests/favourites; consenting email
            // subscribers (verified/active only) get a queued
            // follow-up. Pending-verification subscribers are never
            // queued mail, and nothing is marked sent here.
            const notable = rows.filter((_r, i) =>
              ["new", "changed", "closed"].includes(marked[i]?.status ?? ""));
            if (notable.length > 0) {
              const [subscribers, interests] = await Promise.all([
                db.select().from(schema.emailSubscribers)
                  .where(eq(schema.emailSubscribers.status, "active")),
                db.select().from(schema.userInterests)
                  .where(eq(schema.userInterests.alertConsent, 1)),
              ]);
              const matches = (purpose: string, destination: string, r: FeedRow) => {
                const cats = INBOX_CATEGORY_MAP[purpose] ?? [purpose];
                if (!cats.includes(r.category)) return false;
                const dest = destination.trim().toLowerCase();
                if (!dest || dest === "any") return true;
                return `${r.title} ${r.snippet}`.toLowerCase().includes(dest);
              };
              telemetry.inboxMatched = interests.filter((x) =>
                notable.some((r) => matches(x.purpose, x.destination, r))).length;
              if (subscribers.length > 0) {
                const pendingQueue = await db.select({
                  subscriberId: schema.followupQueue.subscriberId,
                  templateKey: schema.followupQueue.templateKey,
                }).from(schema.followupQueue)
                  .where(eq(schema.followupQueue.status, "pending_provider"));
                const queuedKeys = new Set(pendingQueue.map(
                  (x) => `${x.subscriberId}|${x.templateKey}`));
                const toQueue: {
                  subscriberId: number; groupKey: string; templateKey: string;
                  status: string; scheduledAt: Date; createdAt: Date;
                }[] = [];
                for (const sub of subscribers) {
                  for (const r of notable) {
                    if (!matches(sub.purpose, sub.destination, r)) continue;
                    const templateKey = `official-update:${shortHash(`${canonicalUrl(r.url)}|${r.signature}`)}`;
                    const key = `${sub.id}|${templateKey}`;
                    if (queuedKeys.has(key)) continue;
                    queuedKeys.add(key);
                    toQueue.push({
                      subscriberId: sub.id, groupKey: sub.groupKey,
                      templateKey, status: "pending_provider",
                      scheduledAt: now, createdAt: now,
                    });
                  }
                }
                if (toQueue.length > 0) {
                  await db.insert(schema.followupQueue).values(toQueue);
                  telemetry.queuedEmails = toQueue.length;
                }
              }
            }

            // 4) Run log — the admin panel's honest automation record.
            await db.insert(schema.automationRuns).values({
              trigger: args.trigger,
              status: telemetry.sourcesFailed === 0 && telemetry.searchFailed === 0
                ? "ok" : "partial",
              startedAt: runStartedAt, finishedAt: now,
              sourcesChecked: WATCHLIST.length + 1,
              sourcesOk: telemetry.sourcesOk,
              sourcesFailed: telemetry.sourcesFailed,
              searchQueries: runQueries.length,
              searchFailed: telemetry.searchFailed,
              duplicatesDropped: telemetry.duplicatesDropped,
              newCount: marked.filter((m) => m.status === "new").length,
              changedCount: marked.filter((m) => m.status === "changed").length,
              closedCount: marked.filter((m) => m.status === "closed").length,
              draftsCreated: telemetry.draftsCreated,
              autoPublished: telemetry.autoPublished,
              queuedEmails: telemetry.queuedEmails,
              inboxMatched: telemetry.inboxMatched,
              detailsJson: JSON.stringify({
                todayIso,
                broken: telemetry.broken.map((b) => b.url),
                redirected: telemetry.redirected.map((r) => r.url),
                failedCategories: [...failedCategories],
              }),
            });

            // 5) Self-improving loop: learn from this run + aggregate
            // user signals, apply only safe config (check priority),
            // queue everything else for review with test/rollback
            // notes. Code/content is never self-edited live.
            const [allSources, pendingItems, signalRows] = await Promise.all([
              db.select().from(schema.automationSources),
              db.select().from(schema.automationReviewItems)
                .where(eq(schema.automationReviewItems.status, "pending")),
              db.select().from(schema.automationSignals),
            ]);
            const pendingKinds: Record<string, number> = {};
            for (const item of pendingItems) {
              pendingKinds[item.kind] = (pendingKinds[item.kind] ?? 0) + 1;
            }
            const signalTotals: Record<string, number> = {};
            const cutoffDay = new Date(now.getTime() - 30 * 24 * 3600 * 1000)
              .toISOString().slice(0, 10);
            for (const row of signalRows) {
              if (row.day < cutoffDay) continue;
              signalTotals[row.signalKey] =
                (signalTotals[row.signalKey] ?? 0) + row.count;
            }
            const learnings = deriveLearnings({
              failingSources: allSources
                .filter((x) => x.kind === "watchlist")
                .map((x) => ({ title: x.title, url: x.url,
                  consecutiveFailures: x.consecutiveFailures,
                  changeCount: x.changeCount })),
              changingSources: allSources
                .filter((x) => x.kind === "watchlist")
                .map((x) => ({ title: x.title, url: x.url, changeCount: x.changeCount })),
              pendingReviewKinds: pendingKinds,
              signals: signalTotals,
            });
            const existingLearnings = await db.select().from(schema.automationLearnings);
            const learningByKey = new Map(existingLearnings.map((x) => [x.dedupeKey, x]));
            for (const learning of learnings) {
              const prevLearning = learningByKey.get(learning.dedupeKey);
              if (prevLearning?.status === "rolled_back") continue;
              const values = {
                kind: learning.kind, title: learning.title,
                detail: learning.detail,
                evidenceJson: JSON.stringify(learning.evidence),
                actionTaken: learning.actionTaken, status: learning.status,
                testResult: learning.testResult,
                rollbackNote: learning.rollbackNote, updatedAt: now,
              };
              if (prevLearning) {
                await db.update(schema.automationLearnings).set(values)
                  .where(eq(schema.automationLearnings.id, prevLearning.id));
              } else {
                await db.insert(schema.automationLearnings).values({
                  dedupeKey: learning.dedupeKey, ...values, createdAt: now,
                });
              }
            }
          } catch (automationError) {
            await db.insert(schema.automationRuns).values({
              trigger: args.trigger, status: "partial",
              startedAt: runStartedAt, finishedAt: new Date(),
              sourcesChecked: WATCHLIST.length + 1,
              sourcesOk: telemetry.sourcesOk,
              sourcesFailed: telemetry.sourcesFailed,
              searchQueries: runQueries.length,
              searchFailed: telemetry.searchFailed,
              error: `Automation bookkeeping failed: ${automationError instanceof Error ? automationError.message : "unknown"}`.slice(0, 300),
            }).catch(() => undefined);
          }
        },
      }).catch(async (refreshError: unknown) => {
        /* Failure alert record: the admin panel shows this run as
           failed with the next scheduled/page-open run as the retry.
           The previous verified feed stays untouched. */
        await db.insert(schema.automationRuns).values({
          trigger: args.trigger, status: "failed",
          startedAt: runStartedAt, finishedAt: new Date(),
          sourcesChecked: WATCHLIST.length + 1,
          sourcesOk: telemetry.sourcesOk,
          sourcesFailed: telemetry.sourcesFailed,
          searchQueries: runQueries.length,
          searchFailed: telemetry.searchFailed,
          error: (refreshError instanceof Error ? refreshError.message : "Refresh failed").slice(0, 300),
        }).catch(() => undefined);
        return refreshStatus(ctx, UPDATES_KEY);
      });
      ctx.invalidateQueries();
      return { status };
    },
  }),
  saveProfile: defineAction({
    description: "Saves the logged-in user's own reusable Study/Work/Visit profile and CV details. Login required. Never store passport/CNIC numbers, passwords or bank details.",
    request: z.object({ token: z.string().max(200).optional(), profileJson: jsonObjectString(6000), cvJson: jsonObjectString(6000) }),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx, args) {
      const accountId = await requireAccountId(ctx, args.token);
      const db = ctx.db<typeof schema>();
      const existing = (await db.select().from(schema.userProfile).where(eq(schema.userProfile.accountId, accountId)))[0];
      if (existing) {
        await db.update(schema.userProfile).set({ dataJson: args.profileJson, cvJson: args.cvJson, updatedAt: new Date() })
          .where(and(eq(schema.userProfile.id, existing.id), eq(schema.userProfile.accountId, accountId)));
      } else {
        await db.insert(schema.userProfile).values({ accountId, dataJson: args.profileJson, cvJson: args.cvJson });
      }
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  toggleSaved: defineAction({
    description: "Saves or unsaves a scholarship, university route or job channel in the logged-in user's own account for deadline alerts. Login required.",
    request: z.object({
      token: z.string().max(200).optional(),
      kind: z.string().trim().min(1).max(30),
      refId: z.string().trim().min(1).max(80),
      title: z.string().trim().min(1).max(200),
      deadline: isoDateOrNull,
    }),
    response: z.object({ saved: z.boolean() }),
    async handler(ctx, args) {
      const accountId = await requireAccountId(ctx, args.token);
      const db = ctx.db<typeof schema>();
      const found = (await db.select().from(schema.savedItems).where(and(
        eq(schema.savedItems.accountId, accountId),
        eq(schema.savedItems.kind, args.kind),
        eq(schema.savedItems.refId, args.refId),
      )))[0];
      if (found) {
        await db.delete(schema.savedItems).where(and(eq(schema.savedItems.id, found.id), eq(schema.savedItems.accountId, accountId)));
        ctx.invalidateQueries();
        return { saved: false };
      }
      assertUnderLimit(
        await countAccountRows(db, schema.savedItems, accountId),
        ACCOUNT_LIMITS.savedItems, "saved items",
      );
      await db.insert(schema.savedItems).values({ accountId, kind: args.kind, refId: args.refId, title: args.title, deadline: args.deadline });
      ctx.invalidateQueries();
      return { saved: true };
    },
  }),

  addFileItem: defineAction({
    description: "Adds a document name/status to the logged-in user's own file checklist (checklist metadata only — actual documents are never uploaded or stored with us; they stay on the user's own phone/computer). Login required.",
    request: z.object({
      token: z.string().max(200).optional(),
      name: z.string().trim().min(1).max(160),
      category: z.string().trim().min(1).max(60),
      status: z.enum(["needed", "in-progress", "ready"]),
      expiryDate: isoDateOrNull,
      note: z.string().max(500),
    }),
    response: z.object({ id: z.number() }),
    async handler(ctx, args) {
      const accountId = await requireAccountId(ctx, args.token);
      const db = ctx.db<typeof schema>();
      assertUnderLimit(
        await countAccountRows(db, schema.fileItems, accountId),
        ACCOUNT_LIMITS.fileItems, "file items",
      );
      const maxRows = await db.select({ m: sql<number>`coalesce(max(sort_order), -1)` })
        .from(schema.fileItems).where(eq(schema.fileItems.accountId, accountId));
      const { token: _token, ...fields } = args;
      const [row] = await db.insert(schema.fileItems)
        .values({ accountId, ...fields, sortOrder: (maxRows[0]?.m ?? -1) + 1 }).returning();
      if (!row) throw new Error("Could not add document. Please try again.");
      ctx.invalidateQueries();
      return { id: row.id };
    },
  }),

  updateFileItem: defineAction({
    description: "Updates one of the logged-in user's own file-checklist items (name, status, expiry date, note; checklist only, no documents stored).",
    request: z.object({ token: z.string().max(200).optional(), id: z.number().int().positive(), status: z.enum(["needed", "in-progress", "ready"]), expiryDate: isoDateOrNull, name: z.string().trim().min(1).max(160).optional(), note: z.string().max(500).optional() }),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx, args) {
      const accountId = await requireAccountId(ctx, args.token);
      const db = ctx.db<typeof schema>();
      const rows = await db.update(schema.fileItems).set({
        status: args.status, expiryDate: args.expiryDate,
        ...(args.name !== undefined ? { name: args.name } : {}),
        ...(args.note !== undefined ? { note: args.note } : {}),
      }).where(and(eq(schema.fileItems.id, args.id), eq(schema.fileItems.accountId, accountId))).returning();
      if (rows.length === 0) throw new Error("Yeh document item aap ke account mein nahi mila. / This document item was not found in your account.");
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  deleteFileItem: defineAction({
    description: "Removes an item from the logged-in user's own file checklist.",
    request: z.object({ token: z.string().max(200).optional(), id: z.number().int().positive() }),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx, args) {
      const accountId = await requireAccountId(ctx, args.token);
      const db = ctx.db<typeof schema>();
      const rows = await db.delete(schema.fileItems)
        .where(and(eq(schema.fileItems.id, args.id), eq(schema.fileItems.accountId, accountId)))
        .returning();
      if (rows.length === 0) throw new Error("Yeh document item aap ke account mein nahi mila. / This document item was not found in your account.");
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  saveScamCheck: defineAction({
    description: "Saves a scam-checker result in the logged-in user's own account so they can review red flags later. Login required.",
    request: z.object({ token: z.string().max(200).optional(), title: z.string().trim().min(1).max(200), verdict: z.string().trim().min(1).max(60), answersJson: jsonObjectString(3000) }),
    response: z.object({ id: z.number() }),
    async handler(ctx, args) {
      const accountId = await requireAccountId(ctx, args.token);
      const db = ctx.db<typeof schema>();
      assertUnderLimit(
        await countAccountRows(db, schema.scamChecks, accountId),
        ACCOUNT_LIMITS.scamChecks, "scam checks",
      );
      const { token: _token, ...fields } = args;
      const [row] = await db.insert(schema.scamChecks).values({ accountId, ...fields }).returning();
      if (!row) throw new Error("Could not save check.");
      ctx.invalidateQueries();
      return { id: row.id };
    },
  }),

  saveVault: defineAction({
    description: "Saves the logged-in user's own private notes vault as client-side encrypted ciphertext only. The server cannot read it; only the user's own PIN, entered in their browser, can decrypt it. Empty string clears the vault. Login required.",
    request: z.object({ token: z.string().max(200).optional(), ciphertext: z.string().max(60000) }),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx, args) {
      const accountId = await requireAccountId(ctx, args.token);
      const db = ctx.db<typeof schema>();
      const existing = (await db.select().from(schema.userVault).where(eq(schema.userVault.accountId, accountId)))[0];
      if (existing) {
        await db.update(schema.userVault).set({ ciphertext: args.ciphertext, updatedAt: new Date() })
          .where(and(eq(schema.userVault.id, existing.id), eq(schema.userVault.accountId, accountId)));
      } else {
        await db.insert(schema.userVault).values({ accountId, ciphertext: args.ciphertext });
      }
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  deleteAllMyData: defineAction({
    description: "Permanently deletes the logged-in user's OWN account and saved data only: their applications, checklists, profile, CV details, saved items, file-checklist names, scam checks, encrypted vault and sessions. Other users' data and legacy unowned rows are never touched. Documents were never stored here.",
    request: z.object({ token: z.string().max(200).optional(), confirm: z.literal(true) }),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx, args) {
      const accountId = await requireAccountId(ctx, args.token);
      const db = ctx.db<typeof schema>();
      await db.delete(schema.checklistItems).where(eq(schema.checklistItems.accountId, accountId));
      await db.delete(schema.applications).where(eq(schema.applications.accountId, accountId));
      await db.delete(schema.userProfile).where(eq(schema.userProfile.accountId, accountId));
      await db.delete(schema.savedItems).where(eq(schema.savedItems.accountId, accountId));
      await db.delete(schema.fileItems).where(eq(schema.fileItems.accountId, accountId));
      await db.delete(schema.scamChecks).where(eq(schema.scamChecks.accountId, accountId));
      await db.delete(schema.userVault).where(eq(schema.userVault.accountId, accountId));
      await db.delete(schema.userInterests).where(eq(schema.userInterests.accountId, accountId));
      await db.delete(schema.inboxReads).where(eq(schema.inboxReads.accountId, accountId));
      await db.delete(schema.userSessions).where(eq(schema.userSessions.accountId, accountId));
      await db.delete(schema.userAccount).where(eq(schema.userAccount.id, accountId));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),


  researchRelated: defineAction({
    description:
      "Live research for things related to the user's scanned CV/documents: searches official government/university/programme sources only, using only non-sensitive terms the user approves (goal, field, education, trade, nationality, destination) — never name, document text or any number. Returns official links with searched date/time; non-official results are dropped and nothing is invented.",
    request: z.object({
      goal: z.enum(["study", "work", "visit", "hajj"]),
      field: z.string().trim().max(80),
      education: z.string().trim().max(60),
      trade: z.string().trim().max(80),
      nationality: z.string().trim().max(80),
      destination: z.string().trim().max(80),
    }),
    response: z.object({
      searchedAt: z.string(),
      basedOn: z.string(),
      results: z.array(z.object({
        title: z.string(), snippet: z.string(), url: z.string(), source: z.string(),
      })),
    }),
    async handler(ctx, args) {
      assertSearchBudget(ctx, "research", 6, 10 * 60 * 1000);
      const clean = (v: string) => v.replace(/[^a-zA-Z0-9 /&()'.,-]/g, " ").replace(/\s+/g, " ").trim().slice(0, 80);
      const field = clean(args.field);
      const trade = clean(args.trade);
      const education = clean(args.education);
      const nationality = clean(args.nationality);
      const destination = clean(args.destination);
      const subject = trade || field || "general";
      const dest = destination && destination.toLowerCase() !== "any" ? destination : "";
      const queries: string[] = args.goal === "study"
        ? [
            `site:daad.de OR site:stipendiumhungaricum.hu OR site:turkiyeburslari.gov.tr OR site:kaust.edu.sa OR site:hbku.edu.qa ${subject} scholarship application deadline`,
            `${subject} scholarship ${education} ${nationality} students ${dest} official application deadline`.trim(),
            `site:gov.uk OR site:canada.ca OR site:home-affairs.ec.europa.eu OR site:studyinitaly.esteri.it ${subject} study scholarship visa`.trim(),
          ]
        : args.goal === "work"
          ? [
              `site:eures.europa.eu OR site:make-it-in-germany.com OR site:gov.uk OR site:canada.ca ${subject} jobs work permit`.trim(),
              `${subject} jobs work permit ${dest} official government application`.trim(),
              `site:beoe.gov.pk OR site:oec.gov.pk OR site:ssw.go.jp OR site:mohre.gov.ae ${subject} overseas jobs`.trim(),
            ]
          : args.goal === "hajj"
            ? [
                "site:mora.gov.pk Hajj scheme announcement registration",
                "site:nusuk.sa OR site:ksavisa.sa OR site:haj.gov.sa Umrah visa announcement",
              ]
            : [
                `site:gov.uk OR site:canada.ca OR site:travel.state.gov OR site:home-affairs.ec.europa.eu ${dest} visitor visa application`.trim(),
                `${dest} visit visa official government application fees`.trim(),
              ];
      const found: { title: string; snippet: string; url: string; source: string }[] = [];
      await Promise.all(queries.map(async (q) => {
        try {
          const res = await ctx.tool.web_search(q, { language_code: "en", timeout_secs: 45 });
          for (const r of searchHits(res.content)) {
            if (!r.url || !r.title || !isOfficialUrl(r.url)) continue;
            const title = r.title.replace(/\s*[|\u2013-]\s*(Last Updated|Last Crawl)[^|]*$/i, "").replace(/&#0?39;/g, "'").replace(/&amp;/g, "&").trim();
            if (title.length < 8) continue;
            found.push({
              title: title.slice(0, 220),
              snippet: cleanSnippet((r.snippet ?? "").replace(/Last Updated:[^\n]*/gi, "").replace(/Last Crawl:[^\n]*/gi, "").replace(/^#+\s*/gm, "").replace(/&#0?39;/g, "'").replace(/&amp;/g, "&").replace(/\n{2,}/g, "\n").trim()),
              url: r.url,
              source: (r.source ?? "").slice(0, 120),
            });
          }
        } catch { /* one failed query must not fail the research */ }
      }));
      // Drop country-specific programmes for OTHER nationalities (e.g. a
      // Stipendium partner page for another country, or "for Yemenis in
      // Jordan") so research never presents ineligible items as related.
      const nat = nationality.toLowerCase();
      const DEMONYMS = ["yemenis","tunisia","tunisian","ghana","ghanaian","turkiye","turkish","nigeria","nigerian","bangladesh","bangladeshi","india","indian","nepal","nepali","sri lanka","ethiopia","ethiopian","kenya","kenyan","egypt","egyptian","morocco","moroccan","algeria","algerian","indonesia","indonesian","vietnam","vietnamese","philippines","filipino","myanmar","cambodia","laos","afghanistan","afghan","iraq","iraqi","syria","syrian","sudan","sudanese","somalia","somali","uganda","ugandan","tanzania","zambia","zimbabwe","mozambique","angola","cameroon","senegal","mali","niger","chad","eritrea","rwanda","burundi","malawi","madagascar","botswana","namibia","lesotho","eswatini","gambia","guinea","benin","togo","burkina","liberia","sierra leone","mauritania","djibouti","comoros","haiti","haitian","bolivia","peru","ecuador","colombia","venezuela","guatemala","honduras","nicaragua","paraguay","uruguay","argentina","chile","brazil","brazilian","mexico","mexican","ukraine","ukrainian","georgia","georgian","armenia","armenian","azerbaijan","moldova","belarus","kazakhstan","uzbekistan","kyrgyzstan","tajikistan","turkmenistan","mongolia","mongolian","bhutan","maldives","fiji","papua","solomon","vanuatu","samoa","tonga","kiribati","palau","marshall","micronesia","tuvalu","nauru","lebanon","lebanese","jordan","jordanian","palestine","palestinian","yemen","oman","bahrain","kuwait","qatar","emirates","saudi"];
      const eligible = found.filter((f) => {
        const partner = f.url.match(/[?&]partner=([a-z-]+)/i)?.[1]?.toLowerCase();
        if (partner && nat && !nat.includes(partner.replace(/-/g, " ")) && !partner.includes(nat.split(" ")[0] ?? "")) return false;
        const title = f.title.toLowerCase();
        for (const d of DEMONYMS) {
          if (nat.includes(d)) continue;
          if (title.includes(`for ${d}`) || title.includes(`from ${d}`) || title.includes(`${d} students`) || title.includes(`${d} nationals`) || title.includes(`in ${d} `) && title.includes("scholarship for")) return false;
        }
        return true;
      });
      // Rank true opportunities first; forms/news/screening pages last.
      const rankOf = (f: { title: string; snippet: string }) => {
        const t = `${f.title} ${f.snippet}`.toLowerCase();
        let r = 0;
        if (t.includes("scholarship")) r += 3;
        if (t.includes("deadline") || t.includes("apply")) r += 2;
        if (subject !== "general" && t.includes(subject.toLowerCase().split(" ")[0] ?? "")) r += 2;
        if (/screening|form \(imm|teacher of|press release|new industry-backed/.test(t)) r -= 4;
        return r;
      };
      eligible.sort((a, b) => rankOf(b) - rankOf(a));
      const seen = new Set<string>();
      const results = eligible.filter((f) => {
        const key = f.title.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim().slice(0, 70);
        if (seen.has(f.url) || seen.has(key)) return false;
        seen.add(f.url); seen.add(key);
        return true;
      }).slice(0, 8);
      const basedOn = [subject !== "general" ? subject : "", education, nationality, dest].filter(Boolean).join(" · ") || args.goal;
      return { searchedAt: new Date().toISOString(), basedOn, results };
    },
  }),

  subscribeEmailAlerts: defineAction({
    description:
      "Subscribes an email (explicit consent required) to deadline/follow-up alerts for a purpose and destination; the subscriber is placed in an automatic follow-up group and a verification follow-up is queued; the subscription activates only after email-ownership verification. Existing subscriptions are never modified by unauthenticated callers. No email is sent until the owner connects an email provider at launch.",
    request: z.object({
      email: z.string().trim().toLowerCase().email().max(254),
      purpose: z.enum(["study", "work", "visit", "hajj", "business", "family", "medical", "transit"]),
      destination: z.string().trim().max(80).default(""),
      nationality: z.string().trim().max(80).default(""),
      criteriaJson: jsonObjectString(4000).default("{}"),
      consent: z.literal(true),
    }),
    response: z.object({
      ok: z.boolean(), groupKey: z.string(), status: z.string(),
      unsubscribeToken: z.string(), emailMasked: z.string(),
    }),
    async handler(ctx, args) {
      assertSearchBudget(ctx, "email-alerts", 10, 10 * 60 * 1000);
      const db = ctx.db<typeof schema>();
      const emailHash = await alertSha256(`alert-email:${args.email}`);
      const groupKey = alertGroupKey(args.purpose, args.destination);
      const token = [...crypto.getRandomValues(new Uint8Array(24))]
        .map((b) => b.toString(16).padStart(2, "0")).join("");
      const tokenHash = await alertSha256(`alert-unsub:${token}`);
      const now = new Date();
      const existing = (await db.select().from(schema.emailSubscribers)
        .where(eq(schema.emailSubscribers.emailHash, emailHash)))[0];
      if (existing) {
        // Security: an unauthenticated caller must never overwrite
        // another person's subscription or rotate their unsubscribe
        // token, and must not learn that this email is already
        // subscribed or which group it is in. Return exactly the
        // same generic response as a new subscription, built only
        // from the caller's own inputs; the token returned here is
        // not stored and unsubscribes nobody. Real changes need
        // email-ownership verification, which starts when the email
        // provider is connected at launch.
        return { ok: true, groupKey, status: "pending_verification",
          unsubscribeToken: token, emailMasked: maskEmail(args.email) };
      }
      const inserted = await db.insert(schema.emailSubscribers).values({
        email: args.email, emailHash, emailMasked: maskEmail(args.email),
        purpose: args.purpose, destination: args.destination,
        nationality: args.nationality, criteriaJson: args.criteriaJson,
        groupKey, status: "pending_verification", consentAt: now,
        unsubscribeTokenHash: tokenHash, createdAt: now, updatedAt: now,
      }).returning({ id: schema.emailSubscribers.id });
      const subscriberId = inserted[0]?.id ?? 0;
      if (subscriberId) {
        await db.insert(schema.followupQueue).values({
          subscriberId, groupKey, templateKey: "verify-email",
          status: "pending_provider", scheduledAt: now, createdAt: now,
        });
      }
      return { ok: true, groupKey, status: "pending_verification",
        unsubscribeToken: token, emailMasked: maskEmail(args.email) };
    },
  }),

  unsubscribeEmailAlerts: defineAction({
    description:
      "Unsubscribes an email-alert subscriber using the private unsubscribe token issued at subscribe time, and cancels their queued follow-ups.",
    request: z.object({ unsubscribeToken: z.string().trim().min(16).max(128) }),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx, args) {
      assertSearchBudget(ctx, "email-unsubscribe", 20, 10 * 60 * 1000);
      const db = ctx.db<typeof schema>();
      const tokenHash = await alertSha256(`alert-unsub:${args.unsubscribeToken}`);
      const row = (await db.select().from(schema.emailSubscribers)
        .where(eq(schema.emailSubscribers.unsubscribeTokenHash, tokenHash)))[0];
      // Generic success either way: an unknown token must not reveal
      // whether any subscription exists (see subscribeEmailAlerts).
      if (!row) return { ok: true };
      await db.update(schema.emailSubscribers)
        .set({ status: "unsubscribed", updatedAt: new Date() })
        .where(eq(schema.emailSubscribers.id, row.id));
      await db.update(schema.followupQueue)
        .set({ status: "cancelled" })
        .where(and(eq(schema.followupQueue.subscriberId, row.id),
          eq(schema.followupQueue.status, "pending_provider")));
      return { ok: true };
    },
  }),

  getAdminOverview: defineAction({
    description:
      "Owner-only admin overview: account/application/subscriber counts, automatic follow-up groups with sizes, follow-up queue status, official-updates freshness, and honest launch-setup status (domain, Google app, email provider). Non-owners get isOwner=false and no data.",
    request: z.object({}),
    response: z.object({
      isOwner: z.boolean(),
      accounts: z.number(), applications: z.number(), savedItems: z.number(),
      subscribersActive: z.number(), subscribersUnsubscribed: z.number(),
      subscribersPending: z.number(), profiles: z.number(),
      applicationsByPurpose: z.array(z.object({ purpose: z.string(), count: z.number() })),
      recentSubscribers: z.array(z.object({ emailMasked: z.string(), groupKey: z.string(), status: z.string(), createdAt: z.string() })),
      recentApplications: z.array(z.object({ destination: z.string(), purpose: z.string(), stage: z.string(), createdAt: z.string() })),
      groups: z.array(z.object({ groupKey: z.string(), subscribers: z.number() })),
      interests: z.number(),
      interestGroups: z.array(z.object({ groupKey: z.string(), users: z.number() })),
      queue: z.array(z.object({ status: z.string(), count: z.number() })),
      updatesTotal: z.number(), updatesLatestAt: z.string().nullable(),
      launchSetup: z.object({
        database: z.boolean(), adminPanel: z.boolean(),
        googleLoginLive: z.boolean(), appleLoginLive: z.boolean(), emailProviderLive: z.boolean(),
        customDomainLive: z.boolean(),
      }),
    }),
    async handler(ctx) {
      const db = ctx.db<typeof schema>();
      // Official-updates totals are public data — always reported, so
      // the catalogue never looks empty. Personal counts stay owner-only.
      const [latestUpdate, updatesTotal] = await Promise.all([
        db.select({ fetchedAt: schema.visaUpdates.fetchedAt }).from(schema.visaUpdates)
          .orderBy(desc(schema.visaUpdates.fetchedAt)).limit(1),
        countAll(db, schema.visaUpdates),
      ]);
      const publicTotals = {
        updatesTotal,
        updatesLatestAt: latestUpdate[0]?.fetchedAt ? new Date(latestUpdate[0].fetchedAt).toISOString() : null,
      };
      if (!isOwnerViewer(ctx)) {
        return { isOwner: false, accounts: 0, applications: 0, savedItems: 0,
          subscribersActive: 0, subscribersUnsubscribed: 0, subscribersPending: 0,
          profiles: 0, applicationsByPurpose: [], recentSubscribers: [], recentApplications: [],
          groups: [], interests: 0, interestGroups: [], queue: [], ...publicTotals,
          launchSetup: launchSetup() };
      }
      /* Aggregate queries only: counts and group sizes are computed in
         the database; recent lists select only the masked/non-personal
         columns the panel shows. Plain emails, profile answers and
         notes are never loaded for the admin panel. */
      const count = sql<number>`count(*)`;
      const [
        accountRows, applicationRows, savedRows, profileRows, interestRows,
        subscriberStatus, purposeRows, groupRows, interestGroupRows, queueRows,
        recentSubscribers, recentApplications,
      ] = await Promise.all([
        db.select({ n: count }).from(schema.userAccount),
        db.select({ n: count }).from(schema.applications),
        db.select({ n: count }).from(schema.savedItems),
        db.select({ n: count }).from(schema.userProfile),
        db.select({ n: count }).from(schema.userInterests),
        db.select({ status: schema.emailSubscribers.status, n: count })
          .from(schema.emailSubscribers).groupBy(schema.emailSubscribers.status),
        db.select({ purpose: schema.applications.purpose, n: count })
          .from(schema.applications).groupBy(schema.applications.purpose),
        db.select({ groupKey: schema.emailSubscribers.groupKey, n: count })
          .from(schema.emailSubscribers)
          .where(eq(schema.emailSubscribers.status, "active"))
          .groupBy(schema.emailSubscribers.groupKey),
        db.select({ groupKey: schema.userInterests.groupKey, n: count })
          .from(schema.userInterests).groupBy(schema.userInterests.groupKey),
        db.select({ status: schema.followupQueue.status, n: count })
          .from(schema.followupQueue).groupBy(schema.followupQueue.status),
        db.select({
          emailMasked: schema.emailSubscribers.emailMasked,
          groupKey: schema.emailSubscribers.groupKey,
          status: schema.emailSubscribers.status,
          createdAt: schema.emailSubscribers.createdAt,
        }).from(schema.emailSubscribers)
          .orderBy(desc(schema.emailSubscribers.createdAt)).limit(20),
        db.select({
          destination: schema.applications.destination,
          purpose: schema.applications.purpose,
          stage: schema.applications.stage,
          createdAt: schema.applications.createdAt,
        }).from(schema.applications)
          .orderBy(desc(schema.applications.createdAt)).limit(20),
      ]);
      const byStatus = (status: string) =>
        subscriberStatus.find((x) => x.status === status)?.n ?? 0;
      return {
        isOwner: true,
        accounts: accountRows[0]?.n ?? 0,
        applications: applicationRows[0]?.n ?? 0,
        savedItems: savedRows[0]?.n ?? 0,
        subscribersActive: byStatus("active"),
        subscribersUnsubscribed: byStatus("unsubscribed"),
        subscribersPending: byStatus("pending_verification"),
        profiles: profileRows[0]?.n ?? 0,
        applicationsByPurpose: purposeRows
          .map((x) => ({ purpose: x.purpose, count: x.n }))
          .sort((a, b) => b.count - a.count),
        recentApplications: recentApplications.map((a) => ({
          destination: a.destination, purpose: a.purpose, stage: a.stage,
          createdAt: new Date(a.createdAt).toISOString(),
        })),
        recentSubscribers: recentSubscribers.map((x) => ({
          emailMasked: x.emailMasked, groupKey: x.groupKey, status: x.status,
          createdAt: new Date(x.createdAt).toISOString(),
        })),
        groups: groupRows
          .map((x) => ({ groupKey: x.groupKey, subscribers: x.n }))
          .sort((a, b) => b.subscribers - a.subscribers),
        interests: interestRows[0]?.n ?? 0,
        interestGroups: interestGroupRows
          .map((x) => ({ groupKey: x.groupKey, users: x.n }))
          .sort((a, b) => b.users - a.users),
        queue: queueRows.map((x) => ({ status: x.status, count: x.n })),
        ...publicTotals,
        launchSetup: launchSetup(),
      };
    },
  }),

  queueGroupFollowup: defineAction({
    description:
      "Owner-only: queues one follow-up email for every active subscriber in an automatic group. Rows stay pending_provider until the owner connects an email provider at launch — nothing is sent by this action.",
    request: z.object({
      groupKey: z.string().trim().min(3).max(120),
      templateKey: z.string().trim().min(2).max(60).default("deadline-reminder"),
    }),
    response: z.object({ ok: z.boolean(), queued: z.number(), status: z.string() }),
    async handler(ctx, args) {
      if (!isOwnerViewer(ctx)) return { ok: false, queued: 0, status: "owner_only" };
      const db = ctx.db<typeof schema>();
      const members = await db.select().from(schema.emailSubscribers)
        .where(and(eq(schema.emailSubscribers.groupKey, args.groupKey),
          eq(schema.emailSubscribers.status, "active")));
      const now = new Date();
      // Idempotent queueing: a member who already has this template
      // pending for this group is never queued twice, so tapping the
      // admin button again cannot send duplicate follow-ups later.
      const pending = await db.select({ subscriberId: schema.followupQueue.subscriberId })
        .from(schema.followupQueue)
        .where(and(eq(schema.followupQueue.groupKey, args.groupKey),
          eq(schema.followupQueue.templateKey, args.templateKey),
          eq(schema.followupQueue.status, "pending_provider")));
      const alreadyQueued = new Set(pending.map((x) => x.subscriberId));
      const fresh = members.filter((m) => !alreadyQueued.has(m.id));
      if (fresh.length > 0) {
        await db.insert(schema.followupQueue).values(fresh.map((m) => ({
          subscriberId: m.id, groupKey: args.groupKey,
          templateKey: args.templateKey, status: "pending_provider",
          scheduledAt: now, createdAt: now,
        })));
      }
      return { ok: true, queued: fresh.length, status: "pending_provider" };
    },
  }),



  saveInterest: defineAction({
    description:
      "Saves the signed-in user's interest (login is optional for using Viyora; this is one of its benefits): purpose, destination, home country and their eligibility answers, placed in the automatic matching group (e.g. study:germany) for deadline follow-ups. Login required for this save. Alert consent is stored exactly as given, and kept unchanged when omitted; without consent nobody emails them.",
    request: z.object({
      token: z.string().max(200).optional(),
      purpose: z.string().trim().min(1).max(40).regex(/^[a-z][a-z-]*$/),
      destination: z.string().trim().max(80).default(""),
      homeCountry: z.string().trim().max(80).default(""),
      detailsJson: jsonObjectString(6000).default("{}"),
      alertConsent: z.boolean().optional(),
    }),
    response: z.object({ ok: z.boolean(), groupKey: z.string() }),
    async handler(ctx, args) {
      const accountId = await requireAccountId(ctx, args.token);
      const db = ctx.db<typeof schema>();
      const groupKey = alertGroupKey(args.purpose, args.destination);
      const now = new Date();
      const existing = (await db.select().from(schema.userInterests).where(and(
        eq(schema.userInterests.accountId, accountId),
        eq(schema.userInterests.groupKey, groupKey),
      )))[0];
      /* Omitted consent = keep what the user already chose (the
         signed-in auto-save on Guide open must never silently turn
         their deadline alerts off — or on). */
      const consent = args.alertConsent ?? (existing?.alertConsent === 1);
      if (existing) {
        await db.update(schema.userInterests).set({
          purpose: args.purpose, destination: args.destination,
          homeCountry: args.homeCountry, detailsJson: args.detailsJson,
          alertConsent: consent ? 1 : 0, updatedAt: now,
        }).where(and(
          eq(schema.userInterests.id, existing.id),
          eq(schema.userInterests.accountId, accountId),
        ));
      } else {
        await db.insert(schema.userInterests).values({
          accountId, purpose: args.purpose, destination: args.destination,
          homeCountry: args.homeCountry, groupKey,
          detailsJson: args.detailsJson,
          alertConsent: consent ? 1 : 0,
          createdAt: now, updatedAt: now,
        });
      }
      ctx.invalidateQueries();
      return { ok: true, groupKey };
    },
  }),

  getMyInterests: defineAction({
    description: "Lists the signed-in user's own saved interests and matching groups. Login required; another user's interests are never returned.",
    request: z.object({ token: z.string().max(200).optional() }),
    response: z.object({
      interests: z.array(z.object({
        id: z.number(),
        purpose: z.string(), destination: z.string(), homeCountry: z.string(),
        groupKey: z.string(), detailsJson: z.string(),
        alertConsent: z.boolean(), updatedAt: z.string(),
      })),
    }),
    async handler(ctx, args) {
      const accountId = await requireAccountId(ctx, args.token);
      const db = ctx.db<typeof schema>();
      const rows = await db.select().from(schema.userInterests)
        .where(eq(schema.userInterests.accountId, accountId))
        .orderBy(desc(schema.userInterests.updatedAt));
      return {
        interests: rows.map((r) => ({
          id: r.id,
          purpose: r.purpose, destination: r.destination,
          homeCountry: r.homeCountry, groupKey: r.groupKey,
          detailsJson: r.detailsJson,
          alertConsent: r.alertConsent === 1,
          updatedAt: r.updatedAt.toISOString(),
        })),
      };
    },
  }),


  deleteInterest: defineAction({
    description: "Deletes one of the signed-in user's own saved interests/Guides by id so they can start new data without deleting their account, favourites or applications. Login required; another user's interest can never be deleted.",
    request: z.object({ token: z.string().max(200).optional(), id: z.number().int().positive() }),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx, args) {
      const accountId = await requireAccountId(ctx, args.token);
      const db = ctx.db<typeof schema>();
      await db.delete(schema.userInterests).where(and(
        eq(schema.userInterests.id, args.id),
        eq(schema.userInterests.accountId, accountId),
      ));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  getMyInbox: defineAction({
    description: "Returns the signed-in user's own mailbox: real official updates matched conservatively to their saved interests, favourites and profile preferred countries, with country/category labels and per-account read/unread state. Login required; another user's interests, favourites or read state are never returned, and no message is invented.",
    request: z.object({ token: z.string().max(200).optional() }),
    response: z.object({
      items: z.array(z.object({
        key: z.string(), id: z.number(), title: z.string(), snippet: z.string(),
        url: z.string(), source: z.string(), category: z.string(), status: z.string(),
        country: z.string(), matchReason: z.string(), read: z.boolean(),
        fetchedAt: z.string(), firstSeenAt: z.string().nullable(),
        changedAt: z.string().nullable(), publishedAt: z.string().nullable(),
        changeNote: z.string(),
      })),
      unread: z.number(), hasBasis: z.boolean(),
    }),
    async handler(ctx, args) {
      const accountId = await requireAccountId(ctx, args.token);
      return loadMyInbox(ctx, accountId);
    },
  }),

  markInboxRead: defineAction({
    description: "Marks one matched inbox update (or all currently matched updates when all=true) as read for the signed-in user only. Login required; keys that are not in the user's own matched inbox are ignored.",
    request: z.object({
      token: z.string().max(200).optional(),
      key: z.string().max(500).optional(),
      all: z.boolean().default(false),
    }),
    response: z.object({ ok: z.boolean(), unread: z.number() }),
    async handler(ctx, args) {
      const accountId = await requireAccountId(ctx, args.token);
      const db = ctx.db<typeof schema>();
      const inbox = await loadMyInbox(ctx, accountId);
      const targets = args.all
        ? inbox.items.filter((x) => !x.read).map((x) => x.key)
        : inbox.items.filter((x) => x.key === args.key && !x.read).map((x) => x.key);
      for (const key of targets.slice(0, 110)) {
        await db.insert(schema.inboxReads).values({ accountId, updateKey: key, readAt: new Date() });
      }
      ctx.invalidateQueries();
      return { ok: true, unread: Math.max(0, inbox.unread - targets.length) };
    },
  }),

  mergeDeviceData: defineAction({
    description:
      "Merges data saved on this device before login into the signed-in account (applications with checklists, saved items, file checklist, profile/CV, encrypted vault) without deleting anything and without duplicates. Login required; only the caller's own account is written.",
    request: z.object({
      token: z.string().max(200).optional(),
      applications: z.array(z.object({
        nationality: z.string().trim().min(1).max(80),
        residence: z.string().trim().min(1).max(80),
        destination: z.string().trim().min(1).max(80),
        purpose: z.string().trim().min(1).max(40),
        profileJson: jsonObjectString(4000),
        readinessScore: z.number().int().min(0).max(100),
        stage: z.string().trim().min(1).max(40).default("preparing"),
        targetDate: isoDateOrNull.default(null),
        appointmentDate: isoDateOrNull.default(null),
        notes: z.string().max(2000).default(""),
        checklist: z.array(z.object({
          label: z.string().trim().min(1).max(160),
          detail: z.string().max(320).default(""),
          done: z.boolean().default(false),
        })).max(60).default([]),
      })).max(50).default([]),
      saved: z.array(z.object({
        kind: z.string().trim().min(1).max(30),
        refId: z.string().trim().min(1).max(80),
        title: z.string().trim().min(1).max(200),
        deadline: isoDateOrNull.default(null),
      })).max(200).default([]),
      fileItems: z.array(z.object({
        name: z.string().trim().min(1).max(160),
        category: z.string().trim().min(1).max(60).default("Other"),
        status: z.enum(["needed", "in-progress", "ready"]).default("needed"),
        expiryDate: isoDateOrNull.default(null),
        note: z.string().max(500).default(""),
      })).max(200).default([]),
      profileJson: jsonObjectString(6000).default("{}"),
      cvJson: jsonObjectString(6000).default("{}"),
      vaultCiphertext: z.string().max(60000).default(""),
    }),
    response: z.object({
      applications: z.number(), saved: z.number(), fileItems: z.number(),
      profile: z.boolean(), vault: z.boolean(),
    }),
    async handler(ctx, args) {
      const accountId = await requireAccountId(ctx, args.token);
      const db = ctx.db<typeof schema>();
      let mergedApps = 0;
      let mergedSaved = 0;
      let mergedFile = 0;

      const existingApps = await db.select({
        destination: schema.applications.destination,
        purpose: schema.applications.purpose,
        profileJson: schema.applications.profileJson,
      }).from(schema.applications).where(eq(schema.applications.accountId, accountId));
      const appKeys = new Set(existingApps.map(
        (a) => `${a.destination}|${a.purpose}|${a.profileJson}`,
      ));
      let appCount = existingApps.length;
      for (const app of args.applications) {
        const key = `${app.destination}|${app.purpose}|${app.profileJson}`;
        if (appKeys.has(key) || appCount >= ACCOUNT_LIMITS.applications) continue;
        const [row] = await db.insert(schema.applications).values({
          accountId, nationality: app.nationality, residence: app.residence,
          destination: app.destination, purpose: app.purpose,
          profileJson: app.profileJson, readinessScore: app.readinessScore,
          stage: ["preparing", "form", "appointment", "submitted", "waiting", "approved", "refused"].includes(app.stage) ? app.stage : "preparing",
          targetDate: app.targetDate, appointmentDate: app.appointmentDate,
          notes: app.notes,
        }).returning();
        if (!row) continue;
        if (app.checklist.length > 0) {
          await db.insert(schema.checklistItems).values(app.checklist.map((c, i) => ({
            accountId, applicationId: row.id, label: c.label,
            detail: c.detail, done: c.done ? 1 : 0, sortOrder: i,
          })));
        }
        appKeys.add(key);
        appCount += 1;
        mergedApps += 1;
      }

      const existingSaved = await db.select({
        kind: schema.savedItems.kind, refId: schema.savedItems.refId,
      }).from(schema.savedItems).where(eq(schema.savedItems.accountId, accountId));
      const savedKeys = new Set(existingSaved.map((x) => `${x.kind}|${x.refId}`));
      let savedCount = existingSaved.length;
      for (const item of args.saved) {
        const key = `${item.kind}|${item.refId}`;
        if (savedKeys.has(key) || savedCount >= ACCOUNT_LIMITS.savedItems) continue;
        await db.insert(schema.savedItems).values({ accountId, ...item });
        savedKeys.add(key);
        savedCount += 1;
        mergedSaved += 1;
      }

      const existingFile = await db.select({
        name: schema.fileItems.name, category: schema.fileItems.category,
        sortOrder: schema.fileItems.sortOrder,
      }).from(schema.fileItems).where(eq(schema.fileItems.accountId, accountId));
      const fileKeys = new Set(existingFile.map((x) => `${x.name}|${x.category}`));
      let fileCount = existingFile.length;
      let nextSort = existingFile.reduce((m, x) => Math.max(m, x.sortOrder), -1) + 1;
      for (const item of args.fileItems) {
        const key = `${item.name}|${item.category}`;
        if (fileKeys.has(key) || fileCount >= ACCOUNT_LIMITS.fileItems) continue;
        await db.insert(schema.fileItems).values({ accountId, ...item, sortOrder: nextSort });
        nextSort += 1;
        fileKeys.add(key);
        fileCount += 1;
        mergedFile += 1;
      }

      let profile = false;
      if (args.profileJson !== "{}" || args.cvJson !== "{}") {
        const existing = (await db.select().from(schema.userProfile)
          .where(eq(schema.userProfile.accountId, accountId)))[0];
        if (existing) {
          await db.update(schema.userProfile).set({
            dataJson: args.profileJson, cvJson: args.cvJson, updatedAt: new Date(),
          }).where(and(
            eq(schema.userProfile.id, existing.id),
            eq(schema.userProfile.accountId, accountId),
          ));
        } else {
          await db.insert(schema.userProfile).values({
            accountId, dataJson: args.profileJson, cvJson: args.cvJson,
          });
        }
        profile = true;
      }

      let vault = false;
      if (args.vaultCiphertext) {
        const existing = (await db.select().from(schema.userVault)
          .where(eq(schema.userVault.accountId, accountId)))[0];
        if (!existing || !existing.ciphertext) {
          if (existing) {
            await db.update(schema.userVault).set({
              ciphertext: args.vaultCiphertext, updatedAt: new Date(),
            }).where(and(
              eq(schema.userVault.id, existing.id),
              eq(schema.userVault.accountId, accountId),
            ));
          } else {
            await db.insert(schema.userVault).values({
              accountId, ciphertext: args.vaultCiphertext,
            });
          }
          vault = true;
        }
      }

      ctx.invalidateQueries();
      return {
        applications: mergedApps, saved: mergedSaved,
        fileItems: mergedFile, profile, vault,
      };
    },
  }),

  getAutomationStatus: defineAction({
    description:
      "Owner-only automation control room: official source registry health (ok / fetch-failed / broken, consecutive failures), the latest automation run logs with NEW/CHANGED/CLOSED, draft, auto-published, queued-email and inbox-match counts, and the pending review queue (uncertain eligibility/fee items, broken links, redirects) waiting for owner approval. Non-owners get isOwner=false and no data. No personal data is returned.",
    request: z.object({}),
    response: z.object({
      isOwner: z.boolean(),
      sourcesTotal: z.number(), sourcesOk: z.number(),
      sourcesFetchFailed: z.number(), sourcesBroken: z.number(),
      searchQueries: z.number(), pendingReview: z.number(),
      publishedGuideCards: z.number(),
      failingSources: z.array(z.object({
        title: z.string(), url: z.string(), category: z.string(),
        lastStatus: z.string(), httpStatus: z.number().nullable(),
        consecutiveFailures: z.number(), lastCheckedAt: z.string().nullable(),
        lastOkAt: z.string().nullable(),
      })),
      runs: z.array(z.object({
        id: z.number(), trigger: z.string(), status: z.string(),
        startedAt: z.string(), finishedAt: z.string().nullable(),
        sourcesChecked: z.number(), sourcesOk: z.number(), sourcesFailed: z.number(),
        searchQueries: z.number(), searchFailed: z.number(),
        duplicatesDropped: z.number(), newCount: z.number(),
        changedCount: z.number(), closedCount: z.number(),
        draftsCreated: z.number(), autoPublished: z.number(),
        queuedEmails: z.number(), inboxMatched: z.number(), error: z.string(),
      })),
      reviewQueue: z.array(z.object({
        id: z.number(), kind: z.string(), title: z.string(), snippet: z.string(),
        url: z.string(), source: z.string(), category: z.string(),
        country: z.string(), deadlineText: z.string(),
        deadlineDate: z.string().nullable(), feeText: z.string(),
        confidence: z.string(), reason: z.string(),
        firstSeenAt: z.string(), lastSeenAt: z.string(),
      })),
      learnings: z.array(z.object({
        id: z.number(), kind: z.string(), title: z.string(), detail: z.string(),
        evidenceJson: z.string(), actionTaken: z.string(), status: z.string(),
        testResult: z.string(), rollbackNote: z.string(), updatedAt: z.string(),
      })),
      topSignals: z.array(z.object({ key: z.string(), count: z.number() })),
    }),
    async handler(ctx) {
      const empty = {
        isOwner: false, sourcesTotal: 0, sourcesOk: 0, sourcesFetchFailed: 0,
        sourcesBroken: 0, searchQueries: 0, pendingReview: 0,
        publishedGuideCards: 0, failingSources: [], runs: [], reviewQueue: [],
        learnings: [], topSignals: [],
      };
      if (!isOwnerViewer(ctx)) return empty;
      const db = ctx.db<typeof schema>();
      const [sources, runs, pending, published, learningRows, signalRows] = await Promise.all([
        db.select().from(schema.automationSources),
        db.select().from(schema.automationRuns)
          .orderBy(desc(schema.automationRuns.id)).limit(10),
        db.select().from(schema.automationReviewItems)
          .where(eq(schema.automationReviewItems.status, "pending"))
          .orderBy(desc(schema.automationReviewItems.lastSeenAt)).limit(40),
        db.select({ n: sql<number>`count(*)` }).from(schema.automationReviewItems)
          .where(sql`${schema.automationReviewItems.status} IN ('approved', 'auto_published')`),
        db.select().from(schema.automationLearnings)
          .orderBy(desc(schema.automationLearnings.updatedAt)).limit(30),
        db.select().from(schema.automationSignals),
      ]);
      const signalTotals = new Map<string, number>();
      const cutoffDay = new Date(Date.now() - 30 * 24 * 3600 * 1000)
        .toISOString().slice(0, 10);
      for (const row of signalRows) {
        if (row.day < cutoffDay) continue;
        signalTotals.set(row.signalKey, (signalTotals.get(row.signalKey) ?? 0) + row.count);
      }
      const byStatus = (status: string) =>
        sources.filter((x) => x.lastStatus === status).length;
      return {
        isOwner: true,
        sourcesTotal: sources.length,
        sourcesOk: byStatus("ok"),
        sourcesFetchFailed: byStatus("fetch_failed"),
        sourcesBroken: byStatus("broken"),
        searchQueries: sources.filter((x) => x.kind === "search_query").length,
        pendingReview: pending.length,
        publishedGuideCards: published[0]?.n ?? 0,
        failingSources: sources
          .filter((x) => x.lastStatus === "fetch_failed" || x.lastStatus === "broken")
          .sort((a, b) => b.consecutiveFailures - a.consecutiveFailures)
          .slice(0, 20)
          .map((x) => ({
            title: x.title, url: x.url, category: x.category,
            lastStatus: x.lastStatus, httpStatus: x.httpStatus,
            consecutiveFailures: x.consecutiveFailures,
            lastCheckedAt: x.lastCheckedAt ? x.lastCheckedAt.toISOString() : null,
            lastOkAt: x.lastOkAt ? x.lastOkAt.toISOString() : null,
          })),
        runs: runs.map((r) => ({
          id: r.id, trigger: r.trigger, status: r.status,
          startedAt: r.startedAt.toISOString(),
          finishedAt: r.finishedAt ? r.finishedAt.toISOString() : null,
          sourcesChecked: r.sourcesChecked, sourcesOk: r.sourcesOk,
          sourcesFailed: r.sourcesFailed, searchQueries: r.searchQueries,
          searchFailed: r.searchFailed, duplicatesDropped: r.duplicatesDropped,
          newCount: r.newCount, changedCount: r.changedCount,
          closedCount: r.closedCount, draftsCreated: r.draftsCreated,
          autoPublished: r.autoPublished, queuedEmails: r.queuedEmails,
          inboxMatched: r.inboxMatched, error: r.error,
        })),
        reviewQueue: pending.map((x) => ({
          id: x.id, kind: x.kind, title: x.title, snippet: x.snippet,
          url: x.url, source: x.source, category: x.category,
          country: x.country, deadlineText: x.deadlineText,
          deadlineDate: x.deadlineDate, feeText: x.feeText,
          confidence: x.confidence, reason: x.reason,
          firstSeenAt: x.firstSeenAt.toISOString(),
          lastSeenAt: x.lastSeenAt.toISOString(),
        })),
        learnings: learningRows.map((x) => ({
          id: x.id, kind: x.kind, title: x.title, detail: x.detail,
          evidenceJson: x.evidenceJson, actionTaken: x.actionTaken,
          status: x.status, testResult: x.testResult,
          rollbackNote: x.rollbackNote, updatedAt: x.updatedAt.toISOString(),
        })),
        topSignals: [...signalTotals.entries()]
          .map(([key, count]) => ({ key, count }))
          .sort((a, b) => b.count - a.count).slice(0, 20),
      };
    },
  }),

  decideReviewItem: defineAction({
    description:
      "Owner-only: approves a pending automation draft so it publishes as a structured Guide card (deadline, fee and official link as separate rows), or rejects it so the same official change is never queued again. Uncertain eligibility/fee items only ever publish through this approval.",
    request: z.object({
      id: z.number().int().positive(),
      decision: z.enum(["approved", "rejected"]),
    }),
    response: z.object({ ok: z.boolean(), status: z.string() }),
    async handler(ctx, args) {
      if (!isOwnerViewer(ctx)) return { ok: false, status: "owner_only" };
      const db = ctx.db<typeof schema>();
      const row = (await db.select().from(schema.automationReviewItems)
        .where(eq(schema.automationReviewItems.id, args.id)))[0];
      if (!row || row.status !== "pending") {
        return { ok: false, status: row?.status ?? "not_found" };
      }
      await db.update(schema.automationReviewItems)
        .set({ status: args.decision, decidedAt: new Date() })
        .where(eq(schema.automationReviewItems.id, args.id));
      ctx.invalidateQueries();
      return { ok: true, status: args.decision };
    },
  }),

  recordAutomationSignals: defineAction({
    description:
      "Records privacy-safe aggregate learning signals only: day-level counts by allowlisted key (tab/back/door/guide-open/update-click/save/apply-click/help/marketing source, plus normalized no-result search term buckets). No user id, account, document, answers or identity-shaped text is accepted or stored — invalid keys are dropped. These counts feed the self-improving loop's learnings.",
    request: z.object({
      events: z.array(z.object({
        key: z.string().trim().min(3).max(80),
        count: z.number().int().min(1).max(50).default(1),
      })).min(1).max(40),
    }),
    response: z.object({ ok: z.boolean(), recorded: z.number() }),
    async handler(ctx, args) {
      assertSearchBudget(ctx, "signals", 30, 10 * 60 * 1000);
      const db = ctx.db<typeof schema>();
      const day = new Date().toISOString().slice(0, 10);
      const now = new Date();
      let recorded = 0;
      for (const event of args.events) {
        const key = normalizeSignalKey(event.key);
        if (!key) continue;
        /* Atomic upsert on the (day, signal_key) unique index:
           concurrent signal batches can neither duplicate a row nor
           lose a count to a read-modify-write race. */
        await db.insert(schema.automationSignals).values({
          day, signalKey: key, count: event.count, updatedAt: now,
        }).onConflictDoUpdate({
          target: [schema.automationSignals.day, schema.automationSignals.signalKey],
          set: {
            count: sql`${schema.automationSignals.count} + ${event.count}`,
            updatedAt: now,
          },
        });
        recorded += 1;
      }
      return { ok: true, recorded };
    },
  }),

  rollbackLearning: defineAction({
    description:
      "Owner-only: rolls back an applied automation learning (resets learned check priorities to normal) and marks it rolled_back so the loop does not re-apply the same learning. Content/code learnings are never auto-applied, so they need no rollback.",
    request: z.object({ id: z.number().int().positive() }),
    response: z.object({ ok: z.boolean(), status: z.string() }),
    async handler(ctx, args) {
      if (!isOwnerViewer(ctx)) return { ok: false, status: "owner_only" };
      const db = ctx.db<typeof schema>();
      const row = (await db.select().from(schema.automationLearnings)
        .where(eq(schema.automationLearnings.id, args.id)))[0];
      if (!row) return { ok: false, status: "not_found" };
      if (row.status === "applied") {
        await db.update(schema.automationSources)
          .set({ priority: 0, updatedAt: new Date() })
          .where(sql`${schema.automationSources.priority} > 0`);
      }
      await db.update(schema.automationLearnings)
        .set({ status: "rolled_back", updatedAt: new Date() })
        .where(eq(schema.automationLearnings.id, args.id));
      ctx.invalidateQueries();
      return { ok: true, status: "rolled_back" };
    },
  }),

  ...AuthActions,
} satisfies ActionsModule;
