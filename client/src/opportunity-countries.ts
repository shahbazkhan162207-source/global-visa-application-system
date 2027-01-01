// Home country cards driven by the latest opportunities (owner order
// 24 Dec 2026: "idr wo countries update hoti raha krn jin ma jobs ya
// study scholarships ai hn"). The list is computed live from:
//   1. the official updates feed (NEW / CHANGED job & scholarship items,
//      refreshed twice daily + at open when stale), and
//   2. the verified catalogue (open scholarships with real deadlines,
//      upcoming scholarships, recently checked single-country job routes).
// Nothing is invented: a badge only appears when the feed/catalogue
// says so, deadlines only from verified catalogue entries, and closed
// or not-yet-open items are labelled honestly, never as open.

import { STUDY, JOB_CHANNELS, displayTitle, effectiveDeadline, effectiveDaysLeft, effectiveStatus, laterDeadlineOpen } from "./catalogue";
import { ALL_COUNTRIES_SORTED, regionOf } from "./global-flow";

export interface FeedUpdate {
  title: string;
  snippet: string;
  url: string;
  source: string;
  category: string;
  status: string;
  fetchedAt: string;
  firstSeenAt: string | null;
  changedAt: string | null;
  publishedAt: string | null;
}

export type OppBadge = "new" | "changed" | "open" | "upcoming";

export interface CountryOpportunity {
  country: string;
  kind: "scholarship" | "job" | "both";
  badge: OppBadge;
  /** What arrived / what is open — real title from feed or catalogue. */
  title: string;
  deadline: string | null; // ISO, verified catalogue only
  daysLeft: number | null;
  /** No-countdown label from the catalogue (e.g. KAUST two rounds,
   *  Eiffel institution-only): card shows this instead of a
   *  days-left count to the stored outer date. */
  deadlineChipLabel?: string;
  freshAt: number; // ms epoch of newest signal for this country
}

const DAY = 24 * 3600 * 1000;
const FRESH_WINDOW = 30 * DAY;

const ALIASES: Record<string, string> = {
  "UK": "United Kingdom",
  "U.K.": "United Kingdom",
  "Britain": "United Kingdom",
  "USA": "United States",
  "U.S.": "United States",
  "U.S.A.": "United States",
  "America": "United States",
  "UAE": "United Arab Emirates",
  "Türkiye": "Turkey (Türkiye)",
  "Turkiye": "Turkey (Türkiye)",
  "Turkey": "Turkey (Türkiye)",
  "Korea": "South Korea",
  "Holland": "Netherlands",
};

/* Official source domain -> destination country, for feed items whose
   title does not name the country (DAAD = Germany, HBKU/QU = Qatar…).
   A value starting "Multiple"/"Global"/"Schengen" is a multi-country
   programme: the Updates card shows it as-is, and the home country
   cards skip it (no single country to rank). */
const SOURCE_COUNTRY: [RegExp, string][] = [
  [/daad\.de|make-it-in-germany\.com|auswaertiges-amt\.de/, "Germany"],
  [/gov\.uk|nhs\.uk|homeoffice\.gov\.uk|gatescambridge\.org/, "United Kingdom"],
  [/stipendiumhungaricum\.hu|tpf\.hu/, "Hungary"],
  [/turkiyeburslari\.gov\.tr/, "Turkey (Türkiye)"],
  [/kaust\.edu\.sa|ksavisa\.sa|nusuk\.sa|haj\.gov\.sa/, "Saudi Arabia"],
  [/hbku\.edu\.qa|qu\.edu\.qa|hukoomi\.gov\.qa/, "Qatar"],
  [/campusfrance\.org|france-visas\.gouv\.fr/, "France"],
  [/studyinkorea\.go\.kr/, "South Korea"],
  [/eures\.europa\.eu/, "Multiple countries (Europe)"],
  [/immi\.homeaffairs\.gov\.au/, "Australia"],
  [/canada\.ca/, "Canada"],
  [/travel\.state\.gov/, "United States"],
  [/thaievisa\.go\.th/, "Thailand"],
  [/ica\.gov\.sg/, "Singapore"],
  [/ssw\.go\.jp|emb-japan\.go\.jp/, "Japan"],
  [/mohre\.gov\.ae|(^|[^a-z])u\.ae/, "United Arab Emirates"],
  [/enterprise\.gov\.ie/, "Ireland"],
  [/guichet\.public\.lu/, "Luxembourg"],
  [/migri\.fi/, "Finland"],
  [/immigration\.govt\.nz/, "New Zealand"],
  [/mfa\.gov\.bn/, "Brunei"],
  [/studyinitaly\.esteri\.it|universitaly\.it/, "Italy"],
  [/erasmus-plus\.ec\.europa\.eu|eacea\.ec\.europa\.eu|mundusjournalism\.com/, "Multiple countries (Erasmus+)"],
  [/home-affairs\.ec\.europa\.eu/, "Schengen / European Union (multiple countries)"],
  [/worldbank\.org/, "Multiple countries (World Bank)"],
  [/adb\.org/, "Multiple countries (Japan + Asia-Pacific)"],
  [/whed\.net|iau\.global/, "Global (multiple countries)"],
  [/mne\.gov\.pt/, "Portugal"],
  [/beoe\.gov\.pk|oec\.gov\.pk|pmdc\.pk/, "Pakistan"],
  [/aus\.edu/, "United Arab Emirates"],
  [/aub\.edu\.lb/, "Lebanon"],
];

function normalizeCountry(raw: string): string | null {
  const c = raw.split(" + ")[0]?.split(" (")[0]?.trim() ?? "";
  if (!c || /^multiple/i.test(c)) return null;
  if (ALIASES[c]) return ALIASES[c];
  if (regionOf(c)) return c;
  if (c === "Turkey") return "Turkey (Türkiye)";
  return ALL_COUNTRIES_SORTED.includes(c) ? c : null;
}

function countryFromFeed(u: FeedUpdate): string | null {
  // "(Hungary)" / "(South Korea)" at the end of watchlist titles.
  const paren = u.title.match(/\(([^)]+)\)\s*$/);
  if (paren?.[1]) {
    const c = normalizeCountry(paren[1].replace(/\s*\/\s*Pakistan$/i, ""));
    if (c) return c;
  }
  // Longest known country / alias named in the title.
  const names = [...ALL_COUNTRIES_SORTED, ...Object.keys(ALIASES)]
    .sort((a, b) => b.length - a.length);
  for (const name of names) {
    const re = new RegExp(`(^|[^A-Za-z])${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}([^A-Za-z]|$)`);
    if (re.test(u.title)) return normalizeCountry(name);
  }
  const host = `${u.source} ${u.url}`.toLowerCase();
  for (const [re, country] of SOURCE_COUNTRY) {
    if (re.test(host)) return normalizeCountry(country);
  }
  return null;
}

/* ---------- Which country does an update belong to? ----------
   Owner order 27 Dec 2026: every Updates card (university, scholarship,
   job, visa, Hajj/Umrah) must show its country professionally, next to
   the title. Resolved only from evidence in the item itself, in this
   order — never guessed:
   1. the "(Country)" / "(Japan + Asia-Pacific)" our watchlist titles end with
   2. Hajj/Umrah category = Saudi Arabia (the destination, always)
   3. a verified catalogue listing with the same official URL
   4. the official source domain (DAAD = Germany, GOV.UK = United Kingdom…)
   5. a well-known programme name (Fulbright = United States, MEXT = Japan…)
   6. a country named in the title (Pakistan alone = Pakistan; Pakistan
      next to another country is the eligibility side, so the other
      country is the destination — e.g. UK fees for applying in Pakistan)
   7. the country-code domain ending (.ac.uk, .edu.sa, .gov.qa…)
   Anything still unresolved is honestly "not stated", never invented. */
export interface UpdateCountry {
  /** Single destination country (flag shown), or null for multi/unknown. */
  country: string | null;
  /** Display label: country name, multi-country label, or "" if unknown. */
  label: string;
}

const PROGRAMME_COUNTRY: [RegExp, string][] = [
  [/\bfulbright\b/i, "United States"],
  [/\bchevening\b|gates cambridge|commonwealth scholarship/i, "United Kingdom"],
  [/\bmext\b/i, "Japan"],
  [/global korea scholarship|\bgks\b/i, "South Korea"],
  [/chinese government scholarship|\bcsc\b.*china|china.*\bcsc\b/i, "China"],
  [/\bdaad\b|chancenkarte|opportunity card.*germany/i, "Germany"],
  [/eiffel/i, "France"],
  [/\bkaust\b/i, "Saudi Arabia"],
  [/stipendium hungaricum/i, "Hungary"],
  [/t[üu]rkiye burslar|turkiye scholarships/i, "Turkey (Türkiye)"],
  [/erasmus/i, "Multiple countries (Erasmus+)"],
  [/adb-japan|adb-jsp|jj\/wbgsp|world bank.*scholarship/i, "Multiple countries (Japan + Asia-Pacific)"],
  [/\bnusuk\b|\bumrah\b|\bhajj\b/i, "Saudi Arabia"],
];

const DEMONYM_COUNTRY: [RegExp, string][] = [
  [/\bsaudi\b/i, "Saudi Arabia"],
  [/\bkorean\b/i, "South Korea"],
  [/\bjapanese\b/i, "Japan"],
  [/\bgerman\b/i, "Germany"],
  [/\bfrench\b/i, "France"],
  [/\bhungarian\b/i, "Hungary"],
  [/\bturkish\b/i, "Turkey (Türkiye)"],
  [/\bbritish\b/i, "United Kingdom"],
  [/\baustralian\b/i, "Australia"],
  [/\bcanadian\b/i, "Canada"],
  [/\bchinese\b/i, "China"],
  [/\bitalian\b/i, "Italy"],
  [/\bportuguese\b/i, "Portugal"],
  [/\bdutch\b/i, "Netherlands"],
  [/\bspanish\b/i, "Spain"],
  [/\bswedish\b/i, "Sweden"],
  [/\bswiss\b/i, "Switzerland"],
  [/\bromanian\b/i, "Romania"],
  [/\bmalaysian\b/i, "Malaysia"],
  [/\bindonesian\b/i, "Indonesia"],
  [/\bqatari\b/i, "Qatar"],
  // "American University of Beirut/Sharjah" is not the United States.
  [/\bamerican\b(?! university)/i, "United States"],
];

/* Country-code domain ending -> country. hec.gov.pk is excluded on
   purpose: HEC announces other countries' scholarships for Pakistan
   students, so its domain alone never proves the destination. */
const CCTLD_COUNTRY: Record<string, string> = {
  uk: "United Kingdom", us: "United States", ca: "Canada", au: "Australia",
  nz: "New Zealand", ie: "Ireland", de: "Germany", fr: "France", it: "Italy",
  es: "Spain", pt: "Portugal", nl: "Netherlands", be: "Belgium", ch: "Switzerland",
  at: "Austria", se: "Sweden", no: "Norway", dk: "Denmark", fi: "Finland",
  is: "Iceland", pl: "Poland", cz: "Czechia", sk: "Slovakia", hu: "Hungary",
  ro: "Romania", bg: "Bulgaria", hr: "Croatia", rs: "Serbia", gr: "Greece",
  mt: "Malta", cy: "Cyprus", ee: "Estonia", lv: "Latvia", lt: "Lithuania",
  lu: "Luxembourg", tr: "Turkey (Türkiye)", ru: "Russia", ua: "Ukraine",
  sa: "Saudi Arabia", qa: "Qatar", ae: "United Arab Emirates", kw: "Kuwait",
  om: "Oman", bh: "Bahrain", jo: "Jordan", lb: "Lebanon", il: "Israel",
  iq: "Iraq", ir: "Iran", eg: "Egypt", ma: "Morocco", za: "South Africa",
  ng: "Nigeria", ke: "Kenya", gh: "Ghana", pk: "Pakistan", in: "India",
  bd: "Bangladesh", lk: "Sri Lanka", np: "Nepal", cn: "China", jp: "Japan",
  kr: "South Korea", sg: "Singapore", my: "Malaysia", id: "Indonesia",
  th: "Thailand", vn: "Vietnam", ph: "Philippines", bn: "Brunei",
  kz: "Kazakhstan", uz: "Uzbekistan", az: "Azerbaijan", ge: "Georgia",
  am: "Armenia", br: "Brazil", mx: "Mexico", ar: "Argentina", cl: "Chile",
  co: "Colombia", pe: "Peru",
};

const asUpdateCountry = (label: string): UpdateCountry => {
  const country = normalizeCountry(label);
  return country ? { country, label: country } : { country: null, label };
};

export function updateCountry(u: FeedUpdate): UpdateCountry {
  // 1) Trailing "(…)" in our own watchlist titles.
  const paren = u.title.match(/\(([^)]+)\)\s*$/)?.[1]?.trim();
  if (paren) {
    const cleaned = paren.replace(/\s*\/\s*Pakistan$/i, "").trim();
    if (normalizeCountry(cleaned)) return asUpdateCountry(cleaned);
    if (/\+|multiple|world bank|asia-pacific|global|europe|schengen/i.test(cleaned)) {
      return { country: null, label: cleaned === "World Bank" ? "Multiple countries (World Bank)" : cleaned };
    }
  }
  // 2) Hajj/Umrah always belongs to Saudi Arabia.
  if (u.category === "hajj-umrah") return asUpdateCountry("Saudi Arabia");
  // 3) Verified catalogue listing on the same official URL.
  const study = STUDY.find((x) => x.url === u.url);
  if (study) return asUpdateCountry(study.country);
  const job = JOB_CHANNELS.find((x) => x.url === u.url && x.countries.length === 1);
  if (job?.countries[0]) return asUpdateCountry(job.countries[0]);
  // 4) Official source domain.
  const host = `${u.source} ${u.url}`.toLowerCase();
  for (const [re, label] of SOURCE_COUNTRY) {
    if (re.test(host)) return asUpdateCountry(label);
  }
  // 5) Well-known programme names, then demonyms in the title.
  for (const [re, label] of PROGRAMME_COUNTRY) {
    if (re.test(u.title)) return asUpdateCountry(label);
  }
  // 6) Countries named in the title; a non-Pakistan destination wins
  //    over Pakistan (the eligibility side), longest name first.
  const named: string[] = [];
  const names = [...ALL_COUNTRIES_SORTED, ...Object.keys(ALIASES)]
    .sort((a, b) => b.length - a.length);
  for (const name of names) {
    const re = new RegExp(`(^|[^A-Za-z])${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}([^A-Za-z]|$)`);
    if (re.test(u.title)) {
      const c = normalizeCountry(name);
      if (c && !named.includes(c)) named.push(c);
    }
  }
  const destination = named.find((c) => c !== "Pakistan") ?? named[0];
  if (destination) return asUpdateCountry(destination);
  for (const [re, label] of DEMONYM_COUNTRY) {
    if (re.test(u.title)) return asUpdateCountry(label);
  }
  // 7) Country-code domain ending (never hec.gov.pk — see above).
  const domain = host.match(/([a-z0-9-]+(?:\.[a-z0-9-]+)+)/)?.[1] ?? "";
  if (domain !== "hec.gov.pk" && !domain.endsWith(".hec.gov.pk")) {
    const tld = domain.split(".").pop() ?? "";
    const byTld = CCTLD_COUNTRY[tld];
    if (byTld) return asUpdateCountry(byTld);
  }
  return { country: null, label: "" };
}

const BADGE_RANK: Record<OppBadge, number> = { new: 0, changed: 1, open: 2, upcoming: 3 };

function parseChecked(s: string): number {
  const t = Date.parse(s);
  return Number.isNaN(t) ? 0 : t;
}

export function opportunityCountries(updates: FeedUpdate[], homeCountry = ""): CountryOpportunity[] {
  const now = Date.now();
  const byCountry = new Map<string, CountryOpportunity[]>();
  const add = (o: CountryOpportunity) => {
    /* Only the user's own home country is not a destination card
       (25 Dec 2026: no country is assumed home for everyone). */
    if (homeCountry && o.country === homeCountry) return;
    const list = byCountry.get(o.country) ?? [];
    list.push(o);
    byCountry.set(o.country, list);
  };

  // 1) Official feed: NEW / CHANGED jobs & scholarships, plus watchlist
  //    items whose own note says OPEN / CHANGED / UPCOMING.
  for (const u of updates) {
    if (u.category !== "scholarship" && u.category !== "job") continue;
    if (u.status === "archived" || u.status === "closed") continue;
    const text = `${u.title} ${u.snippet.slice(0, 240)}`;
    if (/call for papers|research seminar|conference/i.test(u.title)) continue;
    if (/\bCLOSED\b/.test(text) && !/\bOPEN\b/.test(text)) continue;
    const freshAt = Math.max(
      u.changedAt ? Date.parse(u.changedAt) : 0,
      u.firstSeenAt ? Date.parse(u.firstSeenAt) : 0,
      u.publishedAt ? Date.parse(u.publishedAt) : 0,
    );
    let badge: OppBadge | null = null;
    if (/UPCOMING|not yet open/i.test(text)) {
      badge = "upcoming";
    } else if ((u.status === "new" || u.status === "changed") && freshAt && now - freshAt <= FRESH_WINDOW) {
      badge = u.status;
    } else if (/deadline extended|CHANGED \(/i.test(text)) {
      badge = "changed";
    } else if (/\bOPEN\b|opens applications|applications open/i.test(text)) {
      badge = "open";
    }
    if (!badge) continue;
    const country = countryFromFeed(u);
    if (!country) continue;
    add({
      country,
      kind: u.category === "job" ? "job" : "scholarship",
      badge,
      title: u.title.replace(/\s*\([^)]*\)\s*$/, "").trim(),
      deadline: null,
      daysLeft: null,
      freshAt: freshAt || Date.parse(u.fetchedAt) || now,
    });
  }

  // 2) Verified catalogue: open scholarships (real deadline), then
  //    upcoming scholarships. Closed / not-open never appear.
  for (const s of STUDY) {
    if (!s.scholarship) continue;
    const st = effectiveStatus(s);
    if (st !== "open" && st !== "upcoming") continue;
    const country = normalizeCountry(s.country);
    if (!country) continue;
    const days = effectiveDaysLeft(s);
    if (st === "open" && days !== null && days < 0) continue;
    add({
      country,
      kind: "scholarship",
      badge: st === "open" ? "open" : "upcoming",
      title: displayTitle(s).replace(/\s*[—-]\s*OPEN.*$/i, "").trim(),
      deadline: effectiveDeadline(s),
      daysLeft: days,
      deadlineChipLabel: laterDeadlineOpen(s) ? s.laterDeadlineChipLabel : s.deadlineChipLabel,
      freshAt: parseChecked(s.lastChecked),
    });
  }

  // 3) Job routes: single-country official channels checked recently.
  //    Labelled as a checked route, never as a guaranteed new job.
  for (const j of JOB_CHANNELS) {
    if (j.countries.length !== 1) continue;
    const checked = parseChecked(j.lastChecked);
    if (!checked || now - checked > 21 * DAY) continue;
    const country = normalizeCountry(j.countries[0] ?? "");
    if (!country) continue;
    add({
      country, kind: "job", badge: "open",
      title: j.title, deadline: null, daysLeft: null, freshAt: checked,
    });
  }

  // Merge per country: best badge wins the headline, kinds combine,
  // nearest verified deadline and freshest signal are kept.
  const merged: CountryOpportunity[] = [];
  for (const list of byCountry.values()) {
    const sorted = [...list].sort((a, b) =>
      BADGE_RANK[a.badge] - BADGE_RANK[b.badge] || b.freshAt - a.freshAt);
    const best = sorted[0];
    if (!best) continue;
    const kinds = new Set(list.map((o) => o.kind));
    const generic = new Set(["scholarship","graduate","admissions","university","programme","program","deadline","application","applications","studies","study","master","masters","international","students","student","2026","2027","2028","open","fully","funded"]);
    const words = (x: string) => new Set(x.toLowerCase().split(/[^a-z]+/).filter((w) => w.length > 3 && !generic.has(w)));
    const bestWords = words(best.title);
    const withDeadline = list
      .filter((o) => o.deadline && (o.daysLeft === null || o.daysLeft >= 0)
        && (o.title === best.title || [...words(o.title)].some((w) => bestWords.has(w))))
      .sort((a, b) => (a.daysLeft ?? 9999) - (b.daysLeft ?? 9999))[0];
    merged.push({
      ...best,
      kind: kinds.size > 1 ? "both" : best.kind,
      deadline: withDeadline?.deadline ?? best.deadline,
      daysLeft: withDeadline?.daysLeft ?? best.daysLeft,
      deadlineChipLabel: withDeadline?.deadlineChipLabel ?? best.deadlineChipLabel,
      freshAt: Math.max(...list.map((o) => o.freshAt)),
    });
  }

  // Rank: NEW first (freshest first), then CHANGED, open (nearest
  // deadline first), upcoming last.
  return merged.sort((a, b) =>
    BADGE_RANK[a.badge] - BADGE_RANK[b.badge] ||
    (a.badge === "open" || a.badge === "upcoming"
      ? (a.daysLeft ?? 9999) - (b.daysLeft ?? 9999) || b.freshAt - a.freshAt
      : b.freshAt - a.freshAt));
}
