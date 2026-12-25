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

import { STUDY, JOB_CHANNELS, effectiveStatus, daysUntil } from "./catalogue";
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
   title does not name the country (DAAD = Germany, HBKU/QU = Qatar…). */
const SOURCE_COUNTRY: [RegExp, string][] = [
  [/daad\.de|make-it-in-germany\.com/, "Germany"],
  [/gov\.uk|nhs\.uk/, "United Kingdom"],
  [/stipendiumhungaricum\.hu/, "Hungary"],
  [/turkiyeburslari\.gov\.tr/, "Turkey (Türkiye)"],
  [/kaust\.edu\.sa|ksavisa\.sa|nusuk\.sa|haj\.gov\.sa/, "Saudi Arabia"],
  [/hbku\.edu\.qa|qu\.edu\.qa|hukoomi\.gov\.qa/, "Qatar"],
  [/campusfrance\.org|france-visas\.gouv\.fr/, "France"],
  [/studyinkorea\.go\.kr/, "South Korea"],
  [/eures\.europa\.eu/, ""], // pan-Europe, no single country
  [/immi\.homeaffairs\.gov\.au/, "Australia"],
  [/canada\.ca/, "Canada"],
  [/travel\.state\.gov/, "United States"],
  [/thaievisa\.go\.th/, "Thailand"],
  [/ica\.gov\.sg/, "Singapore"],
  [/ssw\.go\.jp|emb-japan\.go\.jp/, "Japan"],
  [/mohre\.gov\.ae|u\.ae/, "United Arab Emirates"],
  [/enterprise\.gov\.ie/, "Ireland"],
  [/immigration\.govt\.nz/, "New Zealand"],
  [/mfa\.gov\.bn/, "Brunei"],
  [/studyinitaly\.esteri\.it|universitaly\.it/, "Italy"],
  [/erasmus-plus\.ec\.europa\.eu/, ""], // multi-country programme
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
    if (re.test(host)) return country || null;
  }
  return null;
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
    const days = daysUntil(s.deadline);
    if (st === "open" && days !== null && days < 0) continue;
    add({
      country,
      kind: "scholarship",
      badge: st === "open" ? "open" : "upcoming",
      title: s.title.replace(/\s*[—-]\s*OPEN.*$/i, "").trim(),
      deadline: s.deadline,
      daysLeft: days,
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
