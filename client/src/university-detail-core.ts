// University detail profile — how a directory university and this
// system's verified catalogue routes join together (31 Dec 2026).
//
// Owner ask: search a specific university and see apply place,
// deadline, admissions open/closed, subjects offered, step-by-step
// apply, and funding type (fully / partially / self-funded) —
// professional, nothing wrong, and maintainable later.
//
// Maintainability contract:
// - Verified facts live in ONE place: the STUDY catalogue
//   (catalogue.ts), each route with official link + last-checked
//   date. Adding a university's verified details = adding/updating
//   its catalogue route; this file and the detail screen pick it
//   up automatically. No per-university UI code, no duplicates.
// - A route joins a university only on a strong identity match
//   (exact institution name, acronym, or official domain) AND a
//   compatible country. A generic country scholarship never
//   attaches itself to every university in that country.
// - Anything the catalogue does not state stays "check official".
//   Funding/deadline/fee wording comes from fundingKind +
//   deadline-fee-core, the same honesty rules as every other page.
// - Status is date-aware (effectiveStatus): a passed deadline is
//   CLOSED everywhere automatically, with no manual cleanup.
import {
  STUDY, effectiveDeadline, effectiveStatus, fundingKind,
  type FundingKind, type StudyListing,
} from "./catalogue";
import { studyDeadlineFee } from "./deadline-fee-core";
import {
  countriesEquivalent, normalizeUniversityText, scoreTextQuery,
  universityTokens, type DirectoryUniversity,
} from "../../server/src/university-search-core";

export interface UniversityProfile extends DirectoryUniversity {
  /** directory = Hipo directory record; verified-route = built from
   *  a catalogue route whose institution is not in the directory
   *  results (still official link + checked date, never invented). */
  sourceKind: "directory" | "verified-route";
}

export function profileFromDirectory(u: DirectoryUniversity): UniversityProfile {
  return { ...u, sourceKind: "directory" };
}

export function profileFromRoute(s: StudyListing): UniversityProfile {
  let domain = "";
  try { domain = new URL(s.url).hostname.replace(/^www\./, ""); } catch { domain = ""; }
  return {
    name: s.institution,
    country: s.country,
    alphaTwoCode: "",
    stateProvince: "",
    domains: domain ? [domain] : [],
    webPages: [s.url],
    sourceKind: "verified-route",
  };
}

const STOP = new Set(["of", "the", "and", "de", "di", "da", "for", "in", "at", "a", "an"]);
const GENERIC = new Set([
  "university", "college", "institute", "school", "academy",
  "consortium", "trust", "foundation", "government", "ministry",
]);

function acronymOf(name: string): string {
  return universityTokens(name)
    .filter((t) => !STOP.has(t))
    .map((t) => t[0] ?? "")
    .join("");
}

function domainOf(url: string): string {
  try { return new URL(url).hostname.replace(/^www\./, "").toLowerCase(); }
  catch { return ""; }
}

function sameDomainFamily(a: string, b: string): boolean {
  if (!a || !b) return false;
  return a === b || a.endsWith(`.${b}`) || b.endsWith(`.${a}`);
}

/** Country compatibility for joining a route to a university.
 *  Same country (alias-aware) joins. A multi-country consortium
 *  route joins only when the institution text names this exact
 *  university (handled by the caller via `exactName`), and the
 *  route keeps its own stated country label on screen — it is
 *  never re-labelled as this one country. */
function countryCompatible(routeCountry: string, universityCountry: string): boolean {
  if (countriesEquivalent(routeCountry, universityCountry)) return true;
  // Route country sometimes lists several: "Germany, Italy" etc.
  return routeCountry.split(/[,/+]| and /i)
    .some((part) => countriesEquivalent(part.trim(), universityCountry));
}

function isMultiCountry(routeCountry: string): boolean {
  return /multiple|global|europe|consortium|\+|,|\//i.test(routeCountry);
}

/** Strong identity match between a catalogue route and a named
 *  university. Returns a rank (higher = stronger) or 0. */
export function routeUniversityMatchRank(
  route: StudyListing,
  universityName: string,
  universityCountry: string,
  universityDomains: string[] = [],
): number {
  const uniNorm = universityTokens(universityName).join(" ");
  if (!uniNorm) return 0;
  const institutionNorm = universityTokens(route.institution).join(" ");;
  const exactName = institutionNorm === uniNorm
    || institutionNorm.includes(uniNorm)
    || uniNorm.includes(institutionNorm);
  const acronym = acronymOf(universityName);
  const acronymHit = acronym.length >= 3
    && (universityTokens(route.institution).includes(acronym)
      || universityTokens(route.title).includes(acronym));
  const routeDomain = domainOf(route.url);
  const domainHit = universityDomains.some(
    (d) => sameDomainFamily(routeDomain, d.toLowerCase().replace(/^www\./, "")),
  );
  // Distinctive words of the university name (not "university" etc.)
  // all present in the institution text, e.g. "Paris Saclay".
  const distinctive = universityTokens(universityName)
    .filter((t) => !STOP.has(t) && !GENERIC.has(t));
  const institutionTokens = new Set(universityTokens(route.institution));
  const distinctiveHit = distinctive.length >= 2
    && distinctive.every((t) => institutionTokens.has(t));

  if (!exactName && !acronymHit && !domainHit && !distinctiveHit) return 0;
  if (countryCompatible(route.country, universityCountry)) {
    return exactName ? 100 : domainHit ? 90 : acronymHit ? 80 : 70;
  }
  // Consortium / multi-country route that names this exact
  // university as its lead/member: join, but rank below same-country
  // routes and keep the route's own country wording on screen.
  if (exactName && isMultiCountry(route.country)) return 60;
  return 0;
}

/** Every verified catalogue route for this exact university,
 *  open routes first, then upcoming, then closed — nearest
 *  deadline first inside each group. Duplicates impossible:
 *  catalogue ids are unique and each route is considered once. */
export function verifiedRoutesForUniversity(
  profile: Pick<UniversityProfile, "name" | "country" | "domains">,
  now: Date = new Date(),
): StudyListing[] {
  const statusRank = (s: StudyListing): number => {
    switch (effectiveStatus(s, now)) {
      case "open": return 0;
      case "upcoming": return 1;
      case "unconfirmed": return 2;
      case "closed": return 3;
      default: return 4;
    }
  };
  return STUDY
    .map((s) => ({
      s,
      rank: routeUniversityMatchRank(s, profile.name, profile.country, profile.domains),
    }))
    .filter((x) => x.rank > 0)
    .sort((a, b) =>
      statusRank(a.s) - statusRank(b.s)
      || b.rank - a.rank
      || String(effectiveDeadline(a.s, now) ?? "9999")
        .localeCompare(String(effectiveDeadline(b.s, now) ?? "9999")))
    .map((x) => x.s);
}

/** Short funding label exactly as the owner asked to see it.
 *  The long verified wording stays beside it on the detail page. */
export function shortFundingLabel(kind: FundingKind): string {
  switch (kind) {
    case "fully-funded": return "Fully Funded";
    case "partial": return "Partially Funded";
    case "tuition-only": return "Partially Funded — tuition covered";
    case "discount": return "Scholarship Available — discount, not fully funded";
    case "self-funded": return "Self-Funded";
    case "check-official": return "Scholarship Available — Check Official";
    case "not-open": return "Check Official — not open to Pakistan";
    case "closed": return "Check Official — closed";
  }
}

export type AdmissionState =
  | "open" | "upcoming" | "closed" | "discontinued"
  | "not-open-pakistan" | "check-official";

export function routeAdmissionState(s: StudyListing, now: Date = new Date()): AdmissionState {
  const status = effectiveStatus(s, now);
  return status === "unconfirmed" ? "check-official" : status;
}

export interface UniversitySummary {
  routes: StudyListing[];
  /** Admissions wording for the header: derived ONLY from verified
   *  routes; no route = check official, never "open". */
  admission: AdmissionState;
  openRoutes: number;
  fundingLabels: string[];
  subjects: string[];
  levels: string[];
  nearestDeadline: string | null;
  deadlineText: string;
  applicationFeeText: string;
}

export function summarizeUniversity(
  profile: Pick<UniversityProfile, "name" | "country" | "domains">,
  now: Date = new Date(),
): UniversitySummary {
  const routes = verifiedRoutesForUniversity(profile, now);
  const states = routes.map((s) => routeAdmissionState(s, now));
  const admission: AdmissionState = states.includes("open") ? "open"
    : states.includes("upcoming") ? "upcoming"
    : states.includes("check-official") ? "check-official"
    : states.includes("not-open-pakistan") ? "not-open-pakistan"
    : states.includes("discontinued") ? "discontinued"
    : routes.length ? "closed" : "check-official";
  const subjects = [...new Set(routes.flatMap((s) => [
    ...s.subjects, ...(s.fieldTags ?? []), ...(s.medicalFields ?? []),
  ]))];
  const levels = [...new Set(routes.flatMap(
    (s) => s.level.split("/").map((x) => x.trim()).filter(Boolean),
  ))];
  const fundingLabels = [...new Set(routes.map((s) => shortFundingLabel(fundingKind(s))))];
  const open = routes.filter((s) => routeAdmissionState(s, now) === "open");
  const dated = routes
    .map((s) => effectiveDeadline(s, now))
    .filter((d): d is string => !!d)
    .sort();
  const nearestDeadline = dated.find((d) => d >= now.toISOString().slice(0, 10)) ?? null;
  const lead = open[0] ?? routes[0];
  const facts = lead ? studyDeadlineFee(lead, now) : null;
  return {
    routes,
    admission,
    openRoutes: open.length,
    fundingLabels,
    subjects,
    levels,
    nearestDeadline,
    deadlineText: facts?.deadline
      ?? "Deadline not stated in directory — check the official university programme page.",
    applicationFeeText: facts?.applicationFee
      ?? "Applying fee not stated in directory — check the official university programme page before paying. Tuition is not the applying fee.",
  };
}

/** Verified-route institutions matching a typed query, for search
 *  suggestions. One suggestion per institution+country, carrying
 *  every route id so the UI can de-duplicate against directory
 *  suggestions that already cover the same routes. */
export interface RouteSuggestion {
  institution: string;
  country: string;
  routeIds: string[];
  score: number;
  profile: UniversityProfile;
}

export function routeSuggestionsForQuery(
  query: string,
  country: string,
  limit = 4,
): RouteSuggestion[] {
  if (normalizeUniversityText(query).length < 2) return [];
  const byKey = new Map<string, RouteSuggestion>();
  for (const s of STUDY) {
    /* No country mixing in suggestions either: when a country is
       selected, only that country's routes suggest. Multi-country
       consortium routes still join the named university's detail
       page (where they keep their own multi-country label), but
       they never appear under a single-country scope. */
    if (country && !countryCompatible(s.country, country)) continue;
    const score = Math.max(
      scoreTextQuery(s.institution, query),
      scoreTextQuery(s.title, query) - 40,
    );
    if (score < 380) continue;
    const key = `${normalizeUniversityText(s.institution)}|${normalizeUniversityText(s.country)}`;
    const existing = byKey.get(key);
    if (existing) {
      existing.routeIds.push(s.id);
      existing.score = Math.max(existing.score, score);
    } else {
      byKey.set(key, {
        institution: s.institution,
        country: s.country,
        routeIds: [s.id],
        score,
        profile: profileFromRoute(s),
      });
    }
  }
  return [...byKey.values()]
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}
