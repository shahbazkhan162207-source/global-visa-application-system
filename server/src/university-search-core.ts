// University name search — ONE shared, pure core (31 Dec 2026).
//
// Owner ask: "koi banda kisi specific university ka naam search kare
// to us ki details aa jayen" + "professional tareeqay se, koi cheez
// galat na ho" + "woh kaam karna jo baad mein sambhal bhi sako".
//
// Maintainability contract:
// - This file is the single place for name normalisation, aliases,
//   spelling-tolerant matching, ranking and country equivalence.
//   The server action, the static (GitHub Pages) local API and the
//   client catalogue matching all import it, so the three surfaces
//   can never drift into different search behaviour.
// - It is pure and dependency-free: no fetch, no database, no React.
//   New aliases are added to UNIVERSITY_ALIASES / COUNTRY_ALIASES
//   below; new universities arrive through the directory refresh
//   (Hipo source) or as verified catalogue routes — never by
//   hard-coding a university into search code.
// - Matching is conservative: a wrong-spelling match must still be
//   the same word (small edit distance, same first letter), and a
//   selected country is a hard filter — another country's
//   university can never appear inside it.

export interface DirectoryUniversity {
  name: string;
  country: string;
  alphaTwoCode: string;
  stateProvince: string;
  domains: string[];
  webPages: string[];
}

export type UniversityMatchKind =
  | "browse" | "exact" | "name" | "alias" | "domain" | "close-spelling" | "place";

export interface UniversitySearchHit {
  university: DirectoryUniversity;
  score: number;
  matchKind: UniversityMatchKind;
}

export interface PreparedUniversity {
  record: DirectoryUniversity;
  nameNorm: string;
  nameTokens: string[];
  hayTokens: string[];
  countryNorm: string;
  domainNorm: string;
}

/** Lowercase, strip accents/punctuation: "Université Côte d'Azur"
 *  and "universite cote d azur" must be the same search text. */
export function normalizeUniversityText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/\s+/g, " ");
}

const TOKEN_SYNONYMS: Record<string, string> = {
  univ: "university",
  uni: "university",
  inst: "institute",
  tech: "technology",
  technical: "technology",
  sci: "science",
  intl: "international",
  st: "saint",
  ste: "sainte",
  mt: "mount",
  ft: "fort",
};

export function universityTokens(value: string): string[] {
  return normalizeUniversityText(value)
    .split(" ")
    .filter(Boolean)
    .map((t) => TOKEN_SYNONYMS[t] ?? t);
}

/** Words that appear in almost every university name. They still
 *  match, but they never decide a ranking on their own. */
const GENERIC_TOKENS = new Set([
  "university", "college", "institute", "school", "academy",
  "of", "the", "and", "de", "di", "da", "do", "la", "le", "les",
  "for", "in", "at", "a", "an",
]);

/** Well-known short names students actually type. The value is the
 *  full official name; the directory record itself stays untouched.
 *  Add new aliases here only — nowhere else. */
export const UNIVERSITY_ALIASES: Record<string, string> = {
  kaust: "king abdullah university of science and technology",
  hbku: "hamad bin khalifa university",
  aub: "american university of beirut",
  mit: "massachusetts institute of technology",
  ucl: "university college london",
  lse: "london school of economics and political science",
  nus: "national university of singapore",
  ntu: "nanyang technological university",
  hku: "university of hong kong",
  hkust: "hong kong university of science and technology",
  snu: "seoul national university",
  tum: "technical university of munich",
  lmu: "ludwig maximilian university of munich",
  eth: "eth zurich",
  epfl: "ecole polytechnique federale de lausanne",
  kuleuven: "katholieke universiteit leuven",
  qu: "qatar university",
  kau: "king abdulaziz university",
  ksu: "king saud university",
  kfupm: "king fahd university of petroleum and minerals",
  metu: "middle east technical university",
  odtu: "middle east technical university",
  iit: "indian institute of technology",
  iim: "indian institute of management",
  nust: "national university of sciences and technology",
  lums: "lahore university of management sciences",
  aku: "aga khan university",
  uet: "university of engineering and technology",
  pu: "university of the punjab",
  ku: "university of karachi",
  qau: "quaid i azam university",
};

/** Country spellings that mean the same country. Canonical form is
 *  the directory's own country name where one exists. */
const COUNTRY_ALIASES: Record<string, string> = {
  usa: "united states",
  us: "united states",
  america: "united states",
  "united states of america": "united states",
  uk: "united kingdom",
  britain: "united kingdom",
  "great britain": "united kingdom",
  england: "united kingdom",
  scotland: "united kingdom",
  wales: "united kingdom",
  uae: "united arab emirates",
  emirates: "united arab emirates",
  turkiye: "turkey",
  "republic of korea": "south korea",
  korea: "south korea",
  "korea republic of": "south korea",
  "viet nam": "vietnam",
  "russian federation": "russia",
  "iran islamic republic of": "iran",
  "bolivia plurinational state of": "bolivia",
  "venezuela bolivarian republic of": "venezuela",
  "moldova republic of": "moldova",
  "tanzania united republic of": "tanzania",
  "lao peoples democratic republic": "laos",
  "syrian arab republic": "syria",
  "brunei darussalam": "brunei",
  czechia: "czech republic",
  holland: "netherlands",
};

export function canonicalCountry(value: string): string {
  const norm = normalizeUniversityText(value);
  return COUNTRY_ALIASES[norm] ?? norm;
}

export function countriesEquivalent(a: string, b: string): boolean {
  if (!a.trim() || !b.trim()) return false;
  return canonicalCountry(a) === canonicalCountry(b);
}

/** Damerau–Levenshtein distance with an early exit above `max`.
 *  Transposed letters ("oxofrd") count as one mistake, the way
 *  people actually mistype. */
export function editDistance(a: string, b: string, max = 2): number {
  if (a === b) return 0;
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev2: number[] = [];
  let prev: number[] = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur: number[] = [i];
    let rowMin = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let v = Math.min(prev[j]! + 1, cur[j - 1]! + 1, prev[j - 1]! + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        v = Math.min(v, prev2[j - 2]! + 1);
      }
      cur.push(v);
      rowMin = Math.min(rowMin, v);
    }
    if (rowMin > max) return max + 1;
    prev2 = prev;
    prev = cur;
  }
  return prev[b.length] ?? max + 1;
}

/** How well one typed token matches one real token.
 *  0 = no match. Exact > prefix > inside > close spelling. */
function tokenMatchScore(queryToken: string, candidateToken: string): number {
  if (!queryToken || !candidateToken) return 0;
  if (queryToken === candidateToken) return 100;
  if (candidateToken.startsWith(queryToken) && queryToken.length >= 2) return 82;
  if (queryToken.startsWith(candidateToken) && candidateToken.length >= 4) return 70;
  if (candidateToken.includes(queryToken) && queryToken.length >= 3) return 62;
  // Close spelling: only for words long enough that a small edit
  // cannot turn them into a different real word, and the first
  // letter must agree (or the first two letters are transposed).
  if (queryToken.length >= 4) {
    const maxDist = queryToken.length >= 7 ? 2 : 1;
    const firstOk = queryToken[0] === candidateToken[0]
      || (queryToken[0] === candidateToken[1] && queryToken[1] === candidateToken[0]);
    if (firstOk) {
      const d = editDistance(queryToken, candidateToken, maxDist);
      if (d <= maxDist) return 58 - d * 8;
    }
  }
  return 0;
}

function bestTokenScore(queryToken: string, candidateTokens: string[]): number {
  let best = 0;
  for (const t of candidateTokens) {
    const s = tokenMatchScore(queryToken, t);
    if (s > best) best = s;
    if (best === 100) break;
  }
  return best;
}

export function prepareUniversityIndex(
  records: DirectoryUniversity[],
): PreparedUniversity[] {
  const seen = new Set<string>();
  const out: PreparedUniversity[] = [];
  for (const record of records) {
    // Duplicate guard: the same university must never appear twice,
    // even if a future source refresh repeats a row.
    const key = `${normalizeUniversityText(record.name)}|${canonicalCountry(record.country)}|${(record.domains[0] ?? record.webPages[0] ?? "").toLowerCase()}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const nameTokens = universityTokens(record.name);
    const hayTokens = [...new Set([
      ...nameTokens,
      ...universityTokens(record.country),
      ...universityTokens(record.stateProvince),
      ...record.domains.flatMap((d) => universityTokens(d)),
    ])];
    out.push({
      record,
      nameNorm: nameTokens.join(" "),
      nameTokens,
      hayTokens,
      countryNorm: canonicalCountry(record.country),
      domainNorm: record.domains.join(" ").toLowerCase(),
    });
  }
  return out;
}

/** Score one prepared university against a typed query.
 *  Returns null when it does not match at all. */
export function scorePreparedUniversity(
  entry: PreparedUniversity,
  rawQuery: string,
): { score: number; matchKind: UniversityMatchKind } | null {
  const queryNorm = universityTokens(rawQuery).join(" ");
  if (!queryNorm) return { score: 1, matchKind: "browse" };
  const queryTokens = queryNorm.split(" ").filter(Boolean);
  const meaningful = queryTokens.filter((t) => !GENERIC_TOKENS.has(t));
  const effective = meaningful.length ? meaningful : queryTokens;

  // Alias: the student typed KAUST / HBKU / MIT …
  const aliasTarget = UNIVERSITY_ALIASES[queryNorm.replace(/ /g, "")];
  if (aliasTarget) {
    const targetTokens = universityTokens(aliasTarget);
    const hits = targetTokens.filter(
      (t) => !GENERIC_TOKENS.has(t) && entry.nameTokens.includes(t),
    ).length;
    const needed = targetTokens.filter((t) => !GENERIC_TOKENS.has(t)).length;
    if (needed > 0 && hits === needed) return { score: 940, matchKind: "alias" };
    if (needed > 0 && hits >= needed - 1 && hits >= 2) {
      return { score: 700 + hits * 10, matchKind: "alias" };
    }
  }

  // Domain typed directly, e.g. "ox.ac.uk" or "metu.edu.tr".
  const rawLower = rawQuery.trim().toLowerCase();
  if (rawLower.includes(".") && entry.domainNorm.includes(rawLower.replace(/^www\./, ""))) {
    return { score: 930, matchKind: "domain" };
  }

  /* Distinctive-name cover: "oxford" IS the whole distinctive name
     of University of Oxford, but only half of Oxford Brookes
     University — the former must rank first, exact or mistyped. */
  const distinctiveName = entry.nameTokens.filter((t) => !GENERIC_TOKENS.has(t));
  if (distinctiveName.length > 0
    && distinctiveName.length === effective.length
    && distinctiveName.every((t) => effective.some(
      (qt) => tokenMatchScore(qt, t) >= 50))) {
    const fuzzy = distinctiveName.some(
      (t) => !effective.includes(t));
    return { score: 960, matchKind: fuzzy ? "close-spelling" : "exact" };
  }

  if (entry.nameNorm === queryNorm) return { score: 1000, matchKind: "exact" };
  if (entry.nameNorm.startsWith(queryNorm)) return { score: 900, matchKind: "name" };
  if (queryNorm.length >= 3 && entry.nameNorm.includes(queryNorm)) {
    return { score: 840, matchKind: "name" };
  }

  // Every meaningful typed word must match somewhere (name first,
  // then country/state/domain). One unmatched word = not this
  // university — partial-name guessing is how wrong details show.
  let total = 0;
  let nameHits = 0;
  let fuzzyUsed = false;
  for (const qt of effective) {
    const inName = bestTokenScore(qt, entry.nameTokens);
    const best = inName > 0 ? inName : bestTokenScore(qt, entry.hayTokens);
    if (best === 0) return null;
    if (inName > 0) nameHits += 1;
    if (best < 62) fuzzyUsed = true;
    total += best;
  }
  const average = total / effective.length;
  const nameShare = nameHits / effective.length;
  const score = Math.round(average * 6 + nameShare * 220
    + (effective.length > 1 && nameShare === 1 ? 60 : 0));
  return {
    score,
    matchKind: fuzzyUsed ? "close-spelling" : nameShare > 0 ? "name" : "place",
  };
}

/** Search the prepared directory. A selected country is a hard
 *  filter (canonical comparison, so Türkiye = Turkey) — results
 *  from another country are impossible by construction. */
export function searchPreparedUniversities(
  index: PreparedUniversity[],
  rawQuery: string,
  country: string,
  limit: number,
  offset: number,
): { totalMatches: number; hits: UniversitySearchHit[] } {
  const countryNorm = country.trim() ? canonicalCountry(country) : "";
  const scored: { hit: UniversitySearchHit; order: number }[] = [];
  for (let i = 0; i < index.length; i++) {
    const entry = index[i]!;
    if (countryNorm && entry.countryNorm !== countryNorm) continue;
    const scoredEntry = scorePreparedUniversity(entry, rawQuery);
    if (!scoredEntry) continue;
    scored.push({
      hit: { university: entry.record, score: scoredEntry.score, matchKind: scoredEntry.matchKind },
      order: i,
    });
  }
  /* Precision guard: an exact short-name (KAUST) or exact domain
     match means the student named one specific university — close
     spellings of the acronym (KUST, KMUST…) are different
     universities and must not crowd the suggestions. */
  const exactAlias = scored.some(
    (x) => x.hit.matchKind === "alias" && x.hit.score >= 940);
  const exactDomain = scored.some((x) => x.hit.matchKind === "domain");
  const filtered = exactAlias
    ? scored.filter((x) => x.hit.matchKind === "alias")
    : exactDomain
      ? scored.filter((x) => x.hit.matchKind === "domain")
      : scored;
  // Highest score first; the pre-sorted country/name order breaks
  // ties so paging is stable between calls.
  filtered.sort((a, b) => b.hit.score - a.hit.score || a.order - b.order);
  return {
    totalMatches: filtered.length,
    hits: filtered.slice(offset, offset + limit).map((x) => x.hit),
  };
}

/** Score free text (a verified catalogue institution/title) against
 *  a typed query, for search suggestions. Same rules as directory
 *  search, so "oxfrd" behaves identically everywhere. */
export function scoreTextQuery(text: string, rawQuery: string): number {
  const entry: PreparedUniversity = {
    record: { name: text, country: "", alphaTwoCode: "", stateProvince: "", domains: [], webPages: [] },
    nameNorm: universityTokens(text).join(" "),
    nameTokens: universityTokens(text),
    hayTokens: universityTokens(text),
    countryNorm: "",
    domainNorm: "",
  };
  return scorePreparedUniversity(entry, rawQuery)?.score ?? 0;
}
