// Rendered-Guide country-scope matrix (27 Dec 2026 owner fault:
// China selected, UK/Canada/US/Schengen steps, fees, sources and
// statistics still showed — then: test every origin -> destination
// combination, Family/Spouse first, then all other categories).
//
// Scans the exact text the Guide renders (process steps in all four
// languages, option cards, visa-ratio card, visit guide) for
// third-country names, demonyms, currencies, official domains and
// sources. Allowed mentions: the selected destination, the user's
// own origin (residence/passport), and Schengen/EU only when the
// destination is a Schengen state.
import { describe, expect, test } from "bun:test";
import { mentionedCountries, scopedProcessSteps, SCHENGEN_DESTS, EU_DESTS, DENMARK_COLLECTIVE_AGREEMENT_COUNTRIES, HUNGARY_ORDINARY_COUNTRIES } from "../client/src/process-steps";
import { categoryResults } from "../client/src/visa-categories";
import { studyResults, workResults, visitResults, hajjResults } from "../client/src/easy-start";
import { ALL_COUNTRIES_SORTED, visaRatioFor, type GlobalContext } from "../client/src/global-flow";
import { GUIDES } from "../client/src/visa-data";
import { JOB_CHANNELS, FEE_ROUTES } from "../client/src/catalogue";
import { jobStepLinks } from "../client/src/step-links-core";
import { jobDeadlineFee, feeRouteDeadlineFee } from "../client/src/deadline-fee-core";
import type { Quad } from "../client/src/i18n";

const DOORS = ["family", "study", "work", "visit", "hajj", "business", "medical", "transit"];
const ORIGINS = ["Pakistan", "India", "Bangladesh", "United Arab Emirates",
  "United Kingdom", "United States", "Nigeria", "Philippines"];
const SAMPLE_DESTS = ["China", "Germany", "United Kingdom", "United States",
  "Canada", "Saudi Arabia", "United Arab Emirates", "Australia", "Japan", "Turkey (Türkiye)"];
const t = (q: Quad) => q[0];

function leaksIn(text: string, dest: string, origin: string, door = ""): string[] {
  const allowed = new Set<string>([dest, origin].filter(Boolean));
  /* Hajj/Umrah is inherently Saudi Arabia; destination is locked to
     Saudi Arabia in the UI, other destinations only get the
     "change destination to Saudi Arabia" instruction. */
  if (door === "hajj") allowed.add("Saudi Arabia");
  if (SCHENGEN_DESTS.has(dest)) allowed.add("Schengen");
  /* Ireland is EU + € but not Schengen (29 Dec 2026); EU/€ also
     in-scope for Schengen-associated states. */
  if (EU_DESTS.has(dest) || SCHENGEN_DESTS.has(dest)) allowed.add("European Union");
  /* Denmark Work Step 1 deliberately names the Collective Agreement
     Scheme's 16 eligible countries (28 Dec 2026 Talha request) so
     the user need not rely on the card below — exactly those names
     are allowed there, no other third country. */
  if (door === "work" && dest === "Denmark") {
    for (const c of DENMARK_COLLECTIVE_AGREEMENT_COUNTRIES) allowed.add(c);
  }
  /* Hungary Work Step 1 deliberately names the ordinary route's
     three eligible citizenships (30 Dec 2026) — exactly those
     names are allowed there, no other third country. */
  if (door === "work" && dest === "Hungary") {
    for (const c of HUNGARY_ORDINARY_COUNTRIES) allowed.add(c);
  }
  /* Cyprus Work names Schengen only to state Cyprus is NOT in
     it (31 Dec 2026) — exactly that negation is allowed. */
  if (door === "work" && dest === "Cyprus") allowed.add("Schengen");
  const leaks = mentionedCountries(text).filter((c) => !allowed.has(c));
  if (/\bRs\.?\s?\d/.test(text) && dest !== "Pakistan" && origin !== "Pakistan") leaks.push("Rs fee (Pakistan)");
  return leaks;
}

const guideTextCache = new Map<string, string>();
function guideText(door: string, dest: string, origin: string): string {
  const cacheKey = `${door}|${dest}|${origin}`;
  const cached = guideTextCache.get(cacheKey);
  if (cached !== undefined) return cached;
  const text = buildGuideText(door, dest, origin);
  guideTextCache.set(cacheKey, text);
  return text;
}
function buildGuideText(door: string, dest: string, origin: string): string {
  const ctx: GlobalContext = {
    region: "", residence: origin, nationality: origin,
    destinationRegion: "", destination: dest,
  };
  const parts: string[] = [];
  for (const s of scopedProcessSteps(door, dest, `${origin},${origin}`)) {
    parts.push(...s.text, ...(s.fee ?? []), ...(s.time ?? []),
      ...s.links.flatMap((l) => [l.label, l.url]));
  }
  const ratio = visaRatioFor(ctx, door, t);
  parts.push(ratio.headline, ratio.detail, ratio.source, ratio.url);
  if (["business", "family", "medical", "transit"].includes(door)) {
    const variants: Record<string, string>[] = door === "family"
      ? [{ relation: "spouse", goal: "live", sponsor: "citizen-pr" },
         { relation: "parent", goal: "parents-long", sponsor: "citizen-pr" },
         { relation: "spouse", goal: "visit", sponsor: "work-study" }]
      : door === "business"
      ? [{ purpose: "meeting", invitation: "yes", duration: "few-days" }]
      : door === "medical"
      ? [{ who: "both", hospital: "ready", payer: "self" }]
      : [{ type: "airside", layover: "under-24", onward: "both" }];
    for (const answers of variants) {
      for (const r of categoryResults(door as never, answers, t, ctx)) {
        parts.push(r.title, r.canApply, r.cost, r.lastDate, r.documents,
          r.nextStep, ...r.process, ...r.why, ...r.missing, r.url, r.source);
      }
    }
  }
  if (door === "visit") {
    const g = GUIDES.find((x) => x.destination === dest);
    if (g) parts.push(g.authority, g.formName, g.whereApply, g.feeNote,
      g.timeNote, ...g.special, ...g.links.flatMap((l) => [l.label, l.url]));
  }
  return parts.join("\n");
}

function scan(doors: string[], dests: string[], origins: string[]): { combos: number; failures: string[] } {
  const failures: string[] = [];
  let combos = 0;
  for (const origin of origins) for (const dest of dests) for (const door of doors) {
    combos++;
    const leaks = leaksIn(guideText(door, dest, origin), dest, origin, door);
    if (leaks.length) failures.push(`${origin} -> ${dest} [${door}]: ${[...new Set(leaks)].join(", ")}`);
  }
  return { combos, failures };
}

describe("Guide country scope — Family/Spouse first", () => {
  test("spouse: sample origins x sample destinations, 0 third-country leaks", () => {
    const { combos, failures } = scan(["family"], SAMPLE_DESTS, ORIGINS);
    console.log(`SPOUSE sample matrix: ${combos} combos, ${failures.length} leaks`);
    expect(failures).toEqual([]);
  }, 120000);
  test("spouse: every destination x sample origins, 0 leaks", () => {
    const { combos, failures } = scan(["family"], ALL_COUNTRIES_SORTED, ORIGINS);
    console.log(`SPOUSE all-destination matrix: ${combos} combos, ${failures.length} leaks`);
    expect(failures).toEqual([]);
  }, 120000);
  test("China family (India origin, owner example): Q1/Q2/S1/S2 + official link, 0 UK/US/Canada/Schengen", () => {
    const text = guideText("family", "China", "India");
    for (const needle of ["Q1", "Q2", "S1", "S2", "consular.mfa.gov.cn", "residence permit within 30 days"]) {
      expect(text).toContain(needle);
    }
    for (const banned of ["United Kingdom", "£29,000", "£2,064", "I-130", "Super Visa",
      "gov.uk", "travel.state.gov", "canada.ca", "Schengen", "home-affairs.ec.europa.eu"]) {
      expect(text).not.toContain(banned);
    }
  });
});

describe("Guide country scope — all other categories", () => {
  test("all categories: sample origins x sample destinations, 0 leaks", () => {
    const { combos, failures } = scan(DOORS, SAMPLE_DESTS, ORIGINS);
    console.log(`ALL-CATEGORY sample matrix: ${combos} combos, ${failures.length} leaks`);
    expect(failures).toEqual([]);
  }, 120000);
  test("all categories: every destination (Pakistan + India origins), 0 leaks", () => {
    const { combos, failures } = scan(DOORS, ALL_COUNTRIES_SORTED, ["Pakistan", "India"]);
    console.log(`ALL-CATEGORY all-destination matrix: ${combos} combos, ${failures.length} leaks`);
    expect(failures).toEqual([]);
  }, 120000);
  test("no destination selected: neutral steps name no country", () => {
    for (const door of DOORS) {
      const text = scopedProcessSteps(door, "any")
        .flatMap((s) => [...s.text, ...s.links.map((l) => l.url)]).join("\n");
      const leaks = mentionedCountries(text)
        .filter((c) => !(door === "hajj" && c === "Saudi Arabia"));
      expect(leaks).toEqual([]);
    }
  });
});

describe("Denmark dedicated Work/SIRI Guide (28 Dec 2026)", () => {
  test("Pakistan -> Denmark work: SIRI steps, figures, Pakistan-ineligible + scam warning, other routes open", () => {
    const text = guideText("work", "Denmark", "Pakistan");
    for (const needle of ["DKK 333,000", "16 listed countries", "PAKISTAN IS NOT ELIGIBLE",
      "AGENT SCAM WARNING", "DKK 571,000", "DKK 462,000", "DKK 6,395",
      "nyidanmark.dk", "NOT closed for Pakistan"]) {
      expect(text).toContain(needle);
    }
    expect(leaksIn(text, "Denmark", "Pakistan", "work")).toEqual([]);
  });
  test("Step 1 itself names all 16 eligible countries (both origins, all languages)", () => {
    const names = ["Albania", "Australia", "Brazil", "Canada",
      "China including Hong Kong", "India", "Japan", "Malaysia",
      "Moldova", "Montenegro", "North Macedonia", "Serbia",
      "Singapore", "Ukraine", "UK", "USA"];
    for (const origin of ["Pakistan", "India"]) {
      const step1 = scopedProcessSteps("work", "Denmark", `${origin},${origin}`)[0];
      expect(step1).toBeDefined();
      for (const langText of step1!.text) {
        for (const name of names) {
          /* Roman Urdu writes "China bashamool Hong Kong" / "UK aur USA". */
          const needle = name === "China including Hong Kong" && langText.includes("bashamool")
            ? "China bashamool Hong Kong" : name;
          expect(langText).toContain(needle);
        }
      }
      /* Figures + scam warning unchanged in Step 1. */
      expect(step1!.text[0]).toContain("DKK 333,000");
      expect(step1!.text[0]).toContain("AGENT SCAM WARNING");
    }
    expect(scopedProcessSteps("work", "Denmark", "Pakistan,Pakistan")[0]!.text[0])
      .toContain("PAKISTAN IS NOT ELIGIBLE");
  });
  test("India -> Denmark work: same SIRI figures, no Pakistan leak beyond the named 16", () => {
    const text = guideText("work", "Denmark", "India");
    for (const needle of ["DKK 333,000", "DKK 571,000", "DKK 462,000", "DKK 6,395", "nyidanmark.dk"]) {
      expect(text).toContain(needle);
    }
    expect(text).not.toContain("Pakistan");
    expect(leaksIn(text, "Denmark", "India", "work")).toEqual([]);
  });
});

describe("Guide country scope — Study/Work/Visit/Hajj option cards", () => {
  test("option cards: sample origins x sample destinations, 0 leaks", () => {
    const failures: string[] = [];
    let combos = 0;
    const cardText = (r: Record<string, unknown>) => [
      r.title, r.canApply, r.cost, r.lastDate, r.documents, r.nextStep, r.source, r.url,
      r.warning, r.fee, r.english, r.levelField, r.fundingType, r.matchLabel, r.country,
      ...((r.process as string[]) ?? []), ...((r.why as string[]) ?? []), ...((r.missing as string[]) ?? []),
      ...(((r.requiredTests as { name: string; detail: string }[]) ?? []).flatMap((x) => [x.name, x.detail])),
    ].filter(Boolean).join("\n");
    for (const origin of ORIGINS) {
      for (const dest of SAMPLE_DESTS) {
        const ctx = { region: "", residence: origin, nationality: origin, destinationRegion: "", destination: dest };
        const sets: [string, Record<string, unknown>[]][] = [
          ["study", studyResults({ field: "all", level: "all", funding: "all" }, t, "en", ctx) as never],
          ["work", workResults({}, t, ctx) as never],
          ["visit", visitResults({}, t, ctx) as never],
        ];
        if (dest === "Saudi Arabia") {
          sets.push(["hajj", hajjResults({ journey: "hajj" }, t, ctx) as never]);
          sets.push(["hajj", hajjResults({ journey: "umrah" }, t, ctx) as never]);
        }
        for (const [door, cards] of sets) {
          combos++;
          for (const card of cards) {
            /* Programme facts, not route leaks (30 Dec 2026 demo
               test): Erasmus Mundus cards whose official apply
               portal/deadline timezone is Glasgow/UK time must keep
               that exact fact; "American University of Sharjah" is
               the institution's own name in the UAE. Exactly those
               mentions are allowed, nothing else. */
            const text = cardText(card)
              .replace(/American University of Sharjah/g, "AUS")
              .replace(/University of Glasgow|Glasgow|UK time|gla\.ac\.uk/g,
                ["imsiss", "glocal-erasmus", "clmce-erasmus"].includes(String(card.key)) ? "partner" : "$&");
            const bad = leaksIn(text, dest, origin, door);
            for (const b of bad) failures.push(`${origin} -> ${dest} [${door}] card ${String(card.key)}: ${b}`);
          }
        }
      }
    }
    console.log(`OPTION-CARD matrix: ${combos} combos, ${failures.length} leaks`);
    expect(failures).toEqual([]);
  }, 120000);
});

/* 2027 threshold updates (29 Dec 2026): Germany EU Blue Card,
   Netherlands Highly Skilled Migrant / EU Blue Card, UK Graduate
   visa — 2027 figures first everywhere, old figures labelled 2026,
   and no country's figures inside another country's Guide. */
describe("2027 updates — Germany / Netherlands / UK Graduate", () => {
  const ctxFor = (dest: string): GlobalContext => ({
    region: "", residence: "Pakistan", nationality: "Pakistan",
    destinationRegion: "", destination: dest,
  });
  const cardText = (r: Record<string, unknown>) => [
    r.title, r.canApply, r.cost, r.lastDate, r.deadlineChipLabel, r.documents,
    r.nextStep, r.source, r.url, r.warning, r.fee, r.country, r.checked,
    ...((r.process as string[]) ?? []), ...((r.why as string[]) ?? []),
    ...((r.missing as string[]) ?? []),
  ].filter(Boolean).join("\n");
  const feeText = (id: string) => {
    const route = FEE_ROUTES.find((f) => f.id === id);
    expect(route).toBeDefined();
    return JSON.stringify(route);
  };

  test("Germany Guide + card + fee route: 2027 thresholds first, 2026 labelled, no NL/UK figures", () => {
    const guide = guideText("work", "Germany", "Pakistan");
    for (const needle of ["€53,100", "€48,108.60", "Federal Employment Agency", "€50,700", "€45,934.20", "2026"]) {
      expect(guide).toContain(needle);
    }
    expect(guide.indexOf("€53,100")).toBeLessThan(guide.indexOf("€50,700"));
    for (const foreign of ["€6,168", "€4,523", "£937", "£1,552.50"]) expect(guide).not.toContain(foreign);
    expect(leaksIn(guide, "Germany", "Pakistan", "work")).toEqual([]);
    const card = workResults({ trade: "it", education: "degree", experience: "5plus", offer: "yes" }, t, ctxFor("Germany"))
      .find((r) => r.key === "germany-blue-card");
    expect(card).toBeDefined();
    const text = cardText(card as never);
    for (const needle of ["€53,100", "€48,108.60", "2026", "29 Dec 2026"]) expect(text).toContain(needle);
    expect(text).not.toContain("€6,168");
    expect(text).not.toContain("£937");
    const fees = feeText("germany-national");
    for (const needle of ["€53,100", "€48,108.60", "2026 figure was €50,700"]) expect(fees).toContain(needle);
    expect(JOB_CHANNELS.find((j) => j.id === "germany-blue-card")?.lastChecked).toBe("29 Dec 2026");
  });

  test("Netherlands Guide + card + fee route: 2027 criteria, application date decides, no DE/UK figures", () => {
    const guide = guideText("work", "Netherlands", "Pakistan");
    for (const needle of ["€6,168", "€4,523", "€3,241", "€4,935", "€438", "application date decides", "2026"]) {
      expect(guide.toLowerCase()).toContain(needle.toLowerCase());
    }
    for (const foreign of ["€53,100", "€48,108.60", "£937", "£1,552.50"]) expect(guide).not.toContain(foreign);
    expect(leaksIn(guide, "Netherlands", "Pakistan", "work")).toEqual([]);
    const card = workResults({ trade: "it", education: "degree", experience: "5plus", offer: "yes" }, t, ctxFor("Netherlands"))
      .find((r) => r.key === "netherlands-hsm");
    expect(card).toBeDefined();
    const text = cardText(card as never);
    for (const needle of ["€6,168", "€4,523", "€3,241", "€4,935", "29 Dec 2026"]) expect(text).toContain(needle);
    expect(text.toLowerCase()).toContain("application date decides");
    expect(text).not.toContain("€53,100");
    expect(text).not.toContain("£937");
    const fees = feeText("netherlands-hsm-blue-card");
    for (const needle of ["€438", "€6,168", "€4,935", "2026"]) expect(fees).toContain(needle);
    expect(JOB_CHANNELS.find((j) => j.id === "netherlands-hsm")?.lastChecked).toBe("29 Dec 2026");
  });

  test("UK Graduate dedicated card + Guide + fee route: application-date lengths, fee/IHS, Budget not in Rules", () => {
    const guide = guideText("work", "United Kingdom", "Pakistan");
    for (const needle of ["Graduate visa", "31 Dec 2026", "1 Jan 2027", "18 months", "3 years",
      "£937", "£2,070", "£1,552.50", "£3,105", "Immigration Rules", "https://www.gov.uk/graduate-visa"]) {
      expect(guide).toContain(needle);
    }
    expect(guide.toLowerCase()).not.toContain("2-year post-study");
    for (const foreign of ["€53,100", "€6,168", "€48,108.60"]) expect(guide).not.toContain(foreign);
    expect(leaksIn(guide, "United Kingdom", "Pakistan", "work")).toEqual([]);
    const card = workResults({ education: "degree", experience: "5plus" }, t, ctxFor("United Kingdom"))
      .find((r) => r.key === "uk-graduate-visa");
    expect(card).toBeDefined();
    const text = cardText(card as never);
    for (const needle of ["18 months", "31 Dec 2026", "PhD 3 years", "£937", "£1,552.50",
      "Immigration Rules", "29 Dec 2026", "https://www.gov.uk/graduate-visa"]) {
      expect(text).toContain(needle);
    }
    expect(text.toLowerCase()).not.toContain("2-year post-study");
    expect(text).not.toContain("€53,100");
    const fees = feeText("uk-graduate-visa");
    for (const needle of ["£937", "£2,070", "£1,552.50", "£3,105", "Immigration Rules"]) expect(fees).toContain(needle);
    expect(JOB_CHANNELS.find((j) => j.id === "uk-graduate-visa")?.url).toBe("https://www.gov.uk/graduate-visa");
  });
});

/* Belgium / Austria / Poland dedicated Work routes (29 Dec 2026,
   Talha request, Denmark pattern): same figures on card, Guide,
   Compare data, Timeline label, fee route, deadline+fee facts and
   step-by-step links; salary thresholds never labelled applying
   fees; strict country-scope. */
describe("2027 updates — Belgium / Austria / Poland Work", () => {
  const ctxFor = (dest: string): GlobalContext => ({
    region: "", residence: "Pakistan", nationality: "Pakistan",
    destinationRegion: "", destination: dest,
  });
  const cardText = (r: Record<string, unknown>) => [
    r.title, r.canApply, r.cost, r.lastDate, r.deadlineChipLabel, r.documents,
    r.nextStep, r.source, r.url, r.warning, r.fee, r.country, r.checked,
    ...((r.process as string[]) ?? []), ...((r.why as string[]) ?? []),
    ...((r.missing as string[]) ?? []),
  ].filter(Boolean).join("\n");
  const feeRoute = (id: string) => {
    const route = FEE_ROUTES.find((f) => f.id === id);
    expect(route).toBeDefined();
    return route!;
  };
  const stepLinkText = (jobId: string) => {
    const job = JOB_CHANNELS.find((j) => j.id === jobId);
    expect(job).toBeDefined();
    const chain = jobStepLinks(job!);
    const text = chain.flatMap((s) => [
      ...s.title, ...s.what, s.facts.deadline, s.facts.applicationFee,
      ...s.links.flatMap((l) => [l.label, l.url]),
    ]).join("\n");
    return { job: job!, chain, text };
  };
  const foreignFigures = ["DKK 571,000", "DKK 333,000", "€53,100", "€48,108.60",
    "€6,168", "€4,523", "£937", "£1,552.50"];

  test("Belgium Guide + card + fee route: region decides, all regional figures, Brussels caveat, no foreign figures", () => {
    const guide = guideText("work", "Belgium", "Pakistan");
    for (const needle of ["no flat national", "principal place of work",
      "€50,278", "€40,222.40", "€65,362", "€80,445", "13.92",
      "€54,709", "€43,767", "€70,741", "€56,593", "€91,275",
      "€4,015.44", "€5,148.00", "€7,207.20", "basic remuneration",
      "regional government approval",
      "https://www.vlaanderen.be/en/working-enterprise-and-investment/working/employing-a-foreigner-in-flanders/categories/highly-skilled",
      "https://emploi.wallonie.be/actualite/autorisations-de-travail-et-permis-de-travail-b-seuils-salariaux-a-respecter-par-les-employeurs",
      "https://economie-emploi.brussels/permis-unique-remuneration-minimum"]) {
      expect(guide.toLowerCase()).toContain(needle.toLowerCase());
    }
    for (const foreign of [...foreignFigures, "€57,791", "PLN 4,950"]) expect(guide).not.toContain(foreign);
    expect(leaksIn(guide, "Belgium", "Pakistan", "work")).toEqual([]);
    const card = workResults({ trade: "it", education: "degree", experience: "5plus", offer: "yes" }, t, ctxFor("Belgium"))
      .find((r) => r.key === "belgium-single-permit");
    expect(card).toBeDefined();
    const text = cardText(card as never);
    for (const needle of ["€50,278", "€40,222.40", "€65,362", "€80,445", "13.92",
      "€54,709", "€43,767", "€70,741", "€56,593", "€91,275",
      "€4,015.44", "€5,148.00", "€7,207.20", "regional government approval",
      "Region decides", "29 Dec 2026"]) {
      expect(text).toContain(needle);
    }
    for (const foreign of [...foreignFigures, "€57,791", "PLN 4,950"]) expect(text).not.toContain(foreign);
    const route = feeRoute("belgium-single-permit");
    const fees = JSON.stringify(route);
    for (const needle of ["€50,278", "€40,222.40", "€65,362", "€80,445", "13.92",
      "€54,709", "€70,741", "€91,275", "€4,015.44", "€5,148.00", "€7,207.20",
      "subject to regional government approval", "not a fee"]) {
      expect(fees).toContain(needle);
    }
    const { job, chain, text: links } = stepLinkText("belgium-single-permit");
    for (const url of ["categories/highly-skilled", "categories/managerial",
      "categories/european-blue-card", "wages-and-allowances",
      "emploi.wallonie.be", "economie-emploi.brussels"]) {
      expect(links).toContain(url);
    }
    expect(links).not.toContain("No single-country visa link is loaded");
    expect(chain.every((s) => s.facts.deadline && s.facts.applicationFee)).toBe(true);
    // Salary threshold is never the applying fee anywhere.
    expect(job.costNote).not.toMatch(/€\s?[\d,]/);
    expect(jobDeadlineFee(job).applicationFee.toLowerCase()).toContain("not a fee");
    expect(feeRouteDeadlineFee(route).applicationFee).not.toMatch(/€\s?[\d,]/);
    expect(job.timelineLabel).toContain("Region decides");
    expect(job.lastChecked).toBe("29 Dec 2026");
  });

  test("Austria Guide + card + fee route: 2027 figures first, old labelled, 14 payments, no foreign figures", () => {
    const guide = guideText("work", "Austria", "Pakistan");
    for (const needle of ["€57,791", "14 payments", "€3,705", "special payments",
      "€55,678", "€3,465", "old 2026", "55 of 90", "labour-market test", "24 months",
      "https://www.migration.gv.at/en/types-of-immigration/permanent-immigration/eubluecard/index.html",
      "https://www.migration.gv.at/en/types-of-immigration/permanent-immigration/other-key-workers/index.html"]) {
      expect(guide.toLowerCase()).toContain(needle.toLowerCase());
    }
    expect(guide.indexOf("€57,791")).toBeLessThan(guide.indexOf("€55,678"));
    expect(guide.indexOf("€3,705")).toBeLessThan(guide.indexOf("€3,465"));
    for (const foreign of [...foreignFigures, "€50,278", "PLN 4,950"]) expect(guide).not.toContain(foreign);
    expect(leaksIn(guide, "Austria", "Pakistan", "work")).toEqual([]);
    const card = workResults({ trade: "it", education: "degree", experience: "5plus", offer: "yes" }, t, ctxFor("Austria"))
      .find((r) => r.key === "austria-rwr-blue-card");
    expect(card).toBeDefined();
    const text = cardText(card as never);
    for (const needle of ["€57,791", "14 payments", "€3,705", "special payments",
      "old 2026 figure: €55,678", "old 2026 figure: €3,465", "29 Dec 2026"]) {
      expect(text).toContain(needle);
    }
    for (const foreign of [...foreignFigures, "€50,278", "PLN 4,950"]) expect(text).not.toContain(foreign);
    const route = feeRoute("austria-rwr-blue-card");
    const fees = JSON.stringify(route);
    for (const needle of ["€57,791/year across 14 payments", "old 2026 figure: €55,678",
      "€3,705/month plus special payments", "old 2026 figure: €3,465", "not a fee"]) {
      expect(fees).toContain(needle);
    }
    const { job, chain, text: links } = stepLinkText("austria-rwr-blue-card");
    expect(links).toContain("eubluecard/index.html");
    expect(links).toContain("other-key-workers/index.html");
    expect(links).not.toContain("No single-country visa link is loaded");
    expect(chain.every((s) => s.facts.deadline && s.facts.applicationFee)).toBe(true);
    expect(job.costNote).not.toMatch(/€\s?[\d,]/);
    expect(jobDeadlineFee(job).applicationFee.toLowerCase()).toContain("not a fee");
    expect(feeRouteDeadlineFee(route).applicationFee).not.toMatch(/€\s?[\d,]/);
    expect(job.timelineLabel).toContain("€57,791");
    expect(job.lastChecked).toBe("29 Dec 2026");
  });

  test("Poland Guide + card + fee route: PLN 4,950 + hourly, annex warning, Blue Card 440 PLN fee + 2026 salary + legal residence", () => {
    const guide = guideText("work", "Poland", "Pakistan");
    for (const needle of ["PLN 4,950", "PLN 32.30", "PLN 4,806", "old 2026",
      "whatever your working hours or contract type", "updated contract/annex",
      "150%", "not published yet", "440 PLN", "160,264.08", "13,355.34",
      "legally residing in Poland", "directly from Pakistan", "Annex No. 1",
      "60 days", "at least 6 months", "3-year higher-education diploma",
      "https://www.mos.cudzoziemcy.gov.pl/en/question-and-answer-database/permits-residence-and-work/eu-blue-card",
      "https://mos.cudzoziemcy.gov.pl/en/categories-information/possibilities-legalization/non-eu-continued-stay/permit-temporary/work/single-permit/",
      "https://mos.cudzoziemcy.gov.pl/en/categories-information/possibilities-legalization/non-eu-continued-stay/permit-temporary/work/blue-card/",
      "https://www.gov.pl/web/family/minimum-wage",
      "https://www.gov.pl/web/family/Minimum-hourly-rate"]) {
      expect(guide.toLowerCase()).toContain(needle.toLowerCase());
    }
    expect(guide.indexOf("PLN 4,950")).toBeLessThan(guide.indexOf("PLN 4,806"));
    for (const foreign of [...foreignFigures, "€50,278", "€57,791"]) expect(guide).not.toContain(foreign);
    expect(leaksIn(guide, "Poland", "Pakistan", "work")).toEqual([]);
    const card = workResults({ trade: "it", education: "degree", experience: "5plus", offer: "yes" }, t, ctxFor("Poland"))
      .find((r) => r.key === "poland-residence-work");
    expect(card).toBeDefined();
    const text = cardText(card as never);
    for (const needle of ["PLN 4,950", "PLN 32.30", "PLN 4,806",
      "updated contract/annex", "150%", "not published yet", "29 Dec 2026",
      "440 PLN", "160,264.08", "13,355.34", "8,903.56",
      "legally residing in Poland", "directly from Pakistan", "Annex No. 1",
      "60 days", "employment period plus 3 months", "at most 3 years",
      "3-year higher-education diploma", "5 years of professional experience",
      "applications submitted in 2026"]) {
      expect(text).toContain(needle);
    }
    // Annex warning is on BOTH the card warning and the Guide.
    const job = JOB_CHANNELS.find((j) => j.id === "poland-residence-work")!;
    expect(job.warning).toContain("updated contract/annex");
    expect(guide).toContain("updated contract/annex");
    for (const foreign of [...foreignFigures, "€50,278", "€57,791"]) expect(text).not.toContain(foreign);
    const route = feeRoute("poland-residence-work");
    const fees = JSON.stringify(route);
    for (const needle of ["PLN 4,950/month", "old 2026 figure: PLN 4,806",
      "PLN 32.30/hour", "150%", "not published yet", "updated contract/annex", "not a fee",
      "440 PLN", "160,264.08", "13,355.34", "legally residing in Poland",
      "Annex No. 1", "60 days"]) {
      expect(fees).toContain(needle);
    }
    const { chain, text: links } = stepLinkText("poland-residence-work");
    for (const url of ["single-permit/", "single-permit/requirements/",
      "blue-card/", "blue-card/requirements/", "gov.pl/web/family/minimum-wage",
      "gov.pl/web/family/Minimum-hourly-rate",
      "question-and-answer-database/permits-residence-and-work/eu-blue-card"]) {
      expect(links).toContain(url);
    }
    expect(links).not.toContain("No single-country visa link is loaded");
    expect(chain.every((s) => s.facts.deadline && s.facts.applicationFee)).toBe(true);
    // Exact Blue Card fee 440 PLN is the applying fee; the salary
    // threshold is never labelled a fee, and the single-permit fee
    // stays separate check-official.
    expect(job.costNote).toContain("440 PLN");
    expect(job.costNote).toContain("Single-permit");
    expect(job.costNote.toLowerCase()).toContain("not a fee you pay anyone");
    expect(jobDeadlineFee(job).applicationFee).toContain("440 PLN");
    expect(jobDeadlineFee(job).applicationFee.toLowerCase()).toContain("not a fee");
    expect(feeRouteDeadlineFee(route).applicationFee).toContain("440 PLN");
    expect(feeRouteDeadlineFee(route).applicationFee).toContain("are pay to you, not a fee");
    expect(job.salaryNote).toContain("160,264.08 PLN");
    expect(job.salaryNote.toLowerCase()).toContain("not an applying fee");
    expect(job.timelineLabel).toContain("PLN 4,950");
    expect(job.lastChecked).toBe("29 Dec 2026");
  });

  test("Belgium / Austria / Poland dedicated card shows for IT and Construction Worker, check-if-you-qualify, never guaranteed", () => {
    const cases = [
      ["Belgium", "belgium-single-permit", "highly skilled diploma"],
      ["Austria", "austria-rwr-blue-card", "labour-market test"],
      ["Poland", "poland-residence-work", "PLN 4,950"],
    ] as const;
    for (const [dest, id, needle] of cases) {
      for (const answers of [
        { trade: "it", subtrade: "software", jobQual: "degree", jobOffer: "offer", experience: "much" },
        { trade: "construction", subtrade: "labour", jobQual: "matric", jobOffer: "searching", experience: "some" },
        { trade: "driver", subtrade: "truck-driver", jobQual: "fsc", jobOffer: "searching", experience: "some" },
        { trade: "other", subtrade: "cleaner", jobQual: "matric", jobOffer: "searching", experience: "some" },
      ]) {
        const card = workResults(answers, t, ctxFor(dest)).find((r) => r.key === id);
        expect(card, `${dest} ${answers.subtrade}`).toBeDefined();
        const text = cardText(card as never);
        expect(text).toContain(needle);
        // Belgium/Austria never presented as confirmed/guaranteed
        // eligible; Poland at matric level stays check-official via
        // the Blue Card qualification note (a degree-level Poland
        // single-permit case may legitimately be eligible).
        if (id !== "poland-residence-work" || answers.jobQual === "matric" || answers.jobQual === "fsc") {
          expect(card!.eligibility).not.toBe("yes");
        }
      }
      const job = JOB_CHANNELS.find((j) => j.id === id)!;
      expect(job.trades).toContain("All trades");
    }
    // Honest label on the non-exact-trade Belgium/Austria card.
    for (const [dest, id] of [["Belgium", "belgium-single-permit"], ["Austria", "austria-rwr-blue-card"]] as const) {
      const card = workResults(
        { trade: "construction", subtrade: "labour", jobQual: "matric", jobOffer: "searching", experience: "some" },
        t, ctxFor(dest)).find((r) => r.key === id)!;
      expect(card.matchLabel).toContain("Check if you qualify");
      expect(cardText(card as never)).toContain("Check if you qualify");
      expect(card.eligibility).toBe("check");
    }
    // Country-scope: no other country's figures on these cards.
    const be = cardText(workResults({ trade: "construction", subtrade: "labour", jobQual: "matric" }, t, ctxFor("Belgium"))
      .find((r) => r.key === "belgium-single-permit") as never);
    expect(be).not.toContain("€57,791"); expect(be).not.toContain("PLN 4,950");
    const at = cardText(workResults({ trade: "construction", subtrade: "labour", jobQual: "matric" }, t, ctxFor("Austria"))
      .find((r) => r.key === "austria-rwr-blue-card") as never);
    expect(at).not.toContain("€50,278"); expect(at).not.toContain("PLN 4,950");
    const pl = cardText(workResults({ trade: "construction", subtrade: "labour", jobQual: "matric" }, t, ctxFor("Poland"))
      .find((r) => r.key === "poland-residence-work") as never);
    expect(pl).not.toContain("€50,278"); expect(pl).not.toContain("€57,791");
    expect(pl).toContain("440 PLN");
  });
});

/* Luxembourg Work / Ireland General / Finland Work+Study
   (29 Dec 2026 evening, Talha request, Denmark pattern): same
   figures on card, Guide, Compare data, Timeline label, fee
   route, deadline+fee facts and step-by-step links; salary
   thresholds/floors/limits never labelled applying fees; strict
   country-scope; no invented 2027 figures (Ireland increase not
   implemented, Finland 2027 salary limits unpublished). */
describe("2027 updates — Luxembourg / Ireland General / Finland Work+Study", () => {
  const ctxFor = (dest: string): GlobalContext => ({
    region: "", residence: "Pakistan", nationality: "Pakistan",
    destinationRegion: "", destination: dest,
  });
  const cardText = (r: Record<string, unknown>) => [
    r.title, r.canApply, r.cost, r.lastDate, r.deadlineChipLabel, r.documents,
    r.nextStep, r.source, r.url, r.warning, r.fee, r.country, r.checked,
    ...((r.process as string[]) ?? []), ...((r.why as string[]) ?? []),
    ...((r.missing as string[]) ?? []),
  ].filter(Boolean).join("\n");
  const feeRoute = (id: string) => {
    const route = FEE_ROUTES.find((f) => f.id === id);
    expect(route).toBeDefined();
    return route!;
  };
  const stepLinkText = (jobId: string) => {
    const job = JOB_CHANNELS.find((j) => j.id === jobId);
    expect(job).toBeDefined();
    const chain = jobStepLinks(job!);
    const text = chain.flatMap((s) => [
      ...s.title, ...s.what, s.facts.deadline, s.facts.applicationFee,
      ...s.links.flatMap((l) => [l.label, l.url]),
    ]).join("\n");
    return { job: job!, chain, text };
  };
  const foreignFigures = ["DKK 571,000", "DKK 333,000", "€53,100", "€48,108.60",
    "€6,168", "€4,523", "£937", "£1,552.50", "€50,278", "€57,791", "PLN 4,950"];

  test("Luxembourg Guide + card + fee route: 2027 minimum wage + ADEM, Blue Card single threshold, no foreign figures", () => {
    const guide = guideText("work", "Luxembourg", "Pakistan");
    for (const needle of ["€2,876.60", "€3,451.92", "€2,771.33", "€3,325.59",
      "ADEM", "labour-market certificate", "does NOT guarantee",
      "€65,652", "3 Mar 2026", "no lower shortage", "€80",
      "https://guichet.public.lu/en/citoyens/immigration/vivre/non-luxembourg/immigration/pays-tiers/salarie/salarie-pays-tiers.html",
      "https://guichet.public.lu/en/citoyens/immigration/vivre/non-luxembourg/immigration/pays-tiers/hautement-qualifie.html",
      "https://guichet.public.lu/en/citoyens/outils/parametres-sociaux.html"]) {
      expect(guide).toContain(needle);
    }
    expect(guide.indexOf("€2,876.60")).toBeLessThan(guide.indexOf("€2,771.33"));
    for (const foreign of [...foreignFigures, "€36,605", "€3,937", "€1,600"]) expect(guide).not.toContain(foreign);
    expect(leaksIn(guide, "Luxembourg", "Pakistan", "work")).toEqual([]);
    const card = workResults({ trade: "it", education: "degree", experience: "5plus", offer: "yes" }, t, ctxFor("Luxembourg"))
      .find((r) => r.key === "luxembourg-work");
    expect(card).toBeDefined();
    const text = cardText(card as never);
    for (const needle of ["€2,876.60", "€3,451.92", "old figure", "€2,771.33", "ADEM",
      "€65,652", "no lower shortage", "29 Dec 2026"]) {
      expect(text).toContain(needle);
    }
    for (const foreign of [...foreignFigures, "€36,605", "€3,937"]) expect(text).not.toContain(foreign);
    const route = feeRoute("luxembourg-work");
    const fees = JSON.stringify(route);
    for (const needle of ["€2,876.60/month", "old figure: €2,771.33", "€3,451.92/month",
      "€65,652/year", "no lower shortage", "not a fee", "ADEM"]) {
      expect(fees).toContain(needle);
    }
    const { job, chain, text: links } = stepLinkText("luxembourg-work");
    for (const url of ["salarie-pays-tiers.html", "hautement-qualifie.html", "parametres-sociaux.html"]) {
      expect(links).toContain(url);
    }
    expect(links).not.toContain("No single-country visa link is loaded");
    expect(chain.every((s) => s.facts.deadline && s.facts.applicationFee)).toBe(true);
    expect(job.warning).toContain("ADEM");
    expect(jobDeadlineFee(job).applicationFee.toLowerCase()).toContain("not a fee");
    expect(feeRouteDeadlineFee(route).applicationFee.toLowerCase()).toContain("not a fee");
    expect(job.timelineLabel).toContain("€65,652");
    expect(job.lastChecked).toBe("29 Dec 2026");
  });

  test("Ireland General Guide + card + fee route: 1 Mar 2026 floors, no January 2027 increase, Critical Skills unchanged", () => {
    const guide = guideText("work", "Ireland", "Pakistan");
    for (const needle of ["€36,605", "€34,009", "€32,691", "1 Mar 2026",
      "January 2027 increase will not be implemented", "invented",
      "€40,904", "€68,911", "€36,848", "€1,000", "12 weeks",
      "https://enterprise.gov.ie/en/what-we-do/workplace-and-skills/employment-permits/permit-types/general-employment-permit/general-employment-permit.html"]) {
      expect(guide).toContain(needle);
    }
    for (const foreign of [...foreignFigures, "€65,652", "€2,876.60", "€3,937"]) expect(guide).not.toContain(foreign);
    expect(leaksIn(guide, "Ireland", "Pakistan", "work")).toEqual([]);
    const card = workResults({ trade: "it", education: "degree", experience: "5plus", offer: "yes" }, t, ctxFor("Ireland"))
      .find((r) => r.key === "ireland-general-employment");
    expect(card).toBeDefined();
    const text = cardText(card as never);
    for (const needle of ["€36,605", "€34,009", "€32,691", "no January 2027 increase", "29 Dec 2026"]) {
      expect(text).toContain(needle);
    }
    for (const foreign of [...foreignFigures, "€65,652", "€3,937"]) expect(text).not.toContain(foreign);
    // Critical Skills card keeps its own figures, unchanged.
    const critical = JOB_CHANNELS.find((j) => j.id === "ireland-critical-skills")!;
    for (const needle of ["€40,904", "€68,911", "€36,848"]) {
      expect(`${critical.salaryNote} ${critical.title}`).toContain(needle);
    }
    const route = feeRoute("ireland-employment-permits");
    const fees = JSON.stringify(route);
    for (const needle of ["€36,605/year", "€34,009/year", "€32,691/year",
      "€40,904", "€68,911", "€36,848", "not be implemented", "not a fee"]) {
      expect(fees).toContain(needle);
    }
    const { job, chain, text: links } = stepLinkText("ireland-general-employment");
    expect(links).toContain("general-employment-permit.html");
    expect(links).not.toContain("No single-country visa link is loaded");
    expect(chain.every((s) => s.facts.deadline && s.facts.applicationFee)).toBe(true);
    expect(jobDeadlineFee(job).applicationFee.toLowerCase()).toContain("not a fee");
    expect(feeRouteDeadlineFee(route).applicationFee.toLowerCase()).toContain("not a fee");
    expect(job.timelineLabel).toContain("no January 2027 increase");
    expect(job.lastChecked).toBe("29 Dec 2026");
  });

  test("Finland Work+Study Guide + cards + fee routes: 2027 fees, pending old fees, 2026 salary limits labelled", () => {
    const guide = guideText("work", "Finland", "Pakistan");
    for (const needle of ["€1,000", "€750", "€530", "pending before 1 Jan 2027",
      "€3,937", "fringe benefits not counted", "€1,600", "2026 limits",
      "are NOT published yet", "recheck with Migri in January 2027",
      "https://migri.fi/en/residence-permit-for-an-employee",
      "https://migri.fi/en/residence-permit-for-a-specialist"]) {
      expect(guide).toContain(needle);
    }
    for (const foreign of [...foreignFigures, "€65,652", "€36,605", "€670"]) expect(guide).not.toContain(foreign);
    expect(leaksIn(guide, "Finland", "Pakistan", "work")).toEqual([]);
    const studyGuide = guideText("study", "Finland", "Pakistan");
    for (const needle of ["€670", "€600", "pending before 1 Jan 2027",
      "https://migri.fi/en/residence-permit-application-for-studies"]) {
      expect(studyGuide).toContain(needle);
    }
    for (const foreign of [...foreignFigures, "€65,652", "€36,605", "€3,937"]) expect(studyGuide).not.toContain(foreign);
    expect(leaksIn(studyGuide, "Finland", "Pakistan", "study")).toEqual([]);
    const card = workResults({ trade: "it", education: "degree", experience: "5plus", offer: "yes" }, t, ctxFor("Finland"))
      .find((r) => r.key === "finland-work");
    expect(card).toBeDefined();
    const text = cardText(card as never);
    for (const needle of ["€1,000", "€530", "€3,937", "€1,600", "2026 limits",
      "recheck with Migri in January", "29 Dec 2026"]) {
      expect(text).toContain(needle);
    }
    for (const foreign of [...foreignFigures, "€65,652", "€36,605"]) expect(text).not.toContain(foreign);
    const studyCard = studyResults({ field: "all", level: "all", funding: "all" }, t, "en", ctxFor("Finland"))
      .find((r) => r.key === "finland-study");
    expect(studyCard).toBeDefined();
    const studyText = cardText(studyCard as never);
    for (const needle of ["€670", "€600", "29 Dec 2026"]) expect(studyText).toContain(needle);
    const workRoute = feeRoute("finland-work-permits");
    const workFees = JSON.stringify(workRoute);
    for (const needle of ["€1,000 online (was €750)", "€530 online, unchanged",
      "€3,937/month", "2026", "€1,600/month", "not published yet", "not a fee"]) {
      expect(workFees).toContain(needle);
    }
    const studyRoute = feeRoute("finland-study-permit");
    expect(JSON.stringify(studyRoute)).toContain("€670 online (was €600)");
    const { job, chain, text: links } = stepLinkText("finland-work");
    expect(links).toContain("residence-permit-for-an-employee");
    expect(links).toContain("residence-permit-for-a-specialist");
    expect(links).not.toContain("No single-country visa link is loaded");
    expect(chain.every((s) => s.facts.deadline && s.facts.applicationFee)).toBe(true);
    expect(jobDeadlineFee(job).applicationFee.toLowerCase()).toContain("not a fee");
    expect(feeRouteDeadlineFee(workRoute).applicationFee.toLowerCase()).toContain("not a fee");
    expect(job.timelineLabel).toContain("€1,000");
    expect(job.lastChecked).toBe("29 Dec 2026");
  });
});

/* Sweden / France / Spain Work routes (30 Dec 2026, Talha request,
   Denmark pattern): dedicated card + Guide + fee route, same
   figures on every surface, salary never labelled a fee, strict
   country-scope, check-if-you-qualify on every trade. */
describe("Sweden / France / Spain dedicated Work routes", () => {
  const ctxFor = (dest: string): GlobalContext => ({
    region: "", residence: "Pakistan", nationality: "Pakistan",
    destinationRegion: "", destination: dest,
  });
  const cardText = (r: Record<string, unknown>) => [
    r.title, r.canApply, r.cost, r.lastDate, r.deadlineChipLabel, r.documents,
    r.nextStep, r.source, r.url, r.warning, r.fee, r.country, r.checked, r.matchLabel,
    ...((r.process as string[]) ?? []), ...((r.why as string[]) ?? []),
    ...((r.missing as string[]) ?? []),
  ].filter(Boolean).join("\n");
  const feeRoute = (id: string) => {
    const route = FEE_ROUTES.find((f) => f.id === id);
    expect(route).toBeDefined();
    return route!;
  };
  const stepLinkText = (jobId: string) => {
    const job = JOB_CHANNELS.find((j) => j.id === jobId);
    expect(job).toBeDefined();
    const chain = jobStepLinks(job!);
    const text = chain.flatMap((s) => [
      ...s.title, ...s.what, s.facts.deadline, s.facts.applicationFee,
      ...s.links.flatMap((l) => [l.label, l.url]),
    ]).join("\n");
    return { job: job!, chain, text };
  };
  const foreignFigures = ["DKK 571,000", "DKK 333,000", "€53,100", "€48,108.60",
    "€6,168", "£937", "€50,278", "€57,791", "PLN 4,950", "€65,652", "€36,605", "€3,937"];

  test("Sweden Guide + card + fee route: 90% floor, exempt 75%, extensions, Blue Card, median-June note, old labelled", () => {
    const guide = guideText("work", "Sweden", "Pakistan");
    for (const needle of ["SEK 34,470", "SEK 38,300", "90%", "SEK 28,725", "75%",
      "1 Jun 2026", "2 Dec 2026", "SEK 53,625", "SEK 30,640", "old",
      "updated every June", "NOT a fixed 2027 figure", "before tax",
      "https://www.migrationsverket.se/en/word-explanations/salary-requirements-for-a-work-permit.html",
      "https://www.migrationsverket.se/en/news/2026-06-16-new-median-salary-affects-the-salary-requirement-for-work-permits.html"]) {
      expect(guide).toContain(needle);
    }
    expect(guide.indexOf("SEK 34,470")).toBeLessThan(guide.indexOf("SEK 30,640"));
    for (const foreign of [...foreignFigures, "€39,582", "€59,373", "€41,356.36"]) expect(guide).not.toContain(foreign);
    expect(leaksIn(guide, "Sweden", "Pakistan", "work")).toEqual([]);
    const card = workResults({ trade: "it", education: "degree", experience: "5plus", offer: "yes" }, t, ctxFor("Sweden"))
      .find((r) => r.key === "sweden-work-permit");
    expect(card).toBeDefined();
    const text = cardText(card as never);
    for (const needle of ["SEK 34,470", "SEK 38,300", "SEK 28,725", "SEK 53,625",
      "SEK 30,640", "not a fixed 2027 figure", "30 Dec 2026"]) {
      expect(text).toContain(needle);
    }
    for (const foreign of [...foreignFigures, "€39,582", "€41,356.36"]) expect(text).not.toContain(foreign);
    const fees = JSON.stringify(feeRoute("sweden-work-permit"));
    for (const needle of ["SEK 34,470/month", "SEK 28,725/month", "SEK 53,625/month",
      "SEK 30,640/month (old)", "not a fixed 2027 figure", "not a fee"]) {
      expect(fees).toContain(needle);
    }
    const { job, chain, text: links } = stepLinkText("sweden-work-permit");
    expect(links).toContain("salary-requirements-for-a-work-permit.html");
    expect(links).toContain("eu-blue-cards");
    expect(links).not.toContain("No single-country visa link is loaded");
    expect(chain.every((s) => s.facts.deadline && s.facts.applicationFee)).toBe(true);
    expect(job.costNote).not.toMatch(/SEK\s?[\d,]+\s*(fee|charge)/i);
    expect(jobDeadlineFee(job).applicationFee.toLowerCase()).toContain("not a fee");
    expect(feeRouteDeadlineFee(feeRoute("sweden-work-permit")).applicationFee.toLowerCase()).toContain("not a fee");
    expect(job.timelineLabel).toContain("SEK 34,470");
    expect(job.lastChecked).toBe("30 Dec 2026");
  });

  test("France Guide + card + fee route: salarié qualifié scope, Blue Card, arrêté basis, founder resources", () => {
    const guide = guideText("work", "France", "Pakistan");
    for (const needle of ["€39,582", "€59,373", "21 Aug 2025", "2x SMIC",
      "NOT a general foreign-degree route", "master's-level degree obtained in France",
      "innovative company", "intra-group transfer", "non-French degree",
      "at least 6 months", "at least 3 years", "€22,768.20", "1 Dec 2026",
      "https://www.service-public.gouv.fr/particuliers/vosdroits/F16922"]) {
      expect(guide).toContain(needle);
    }
    for (const foreign of [...foreignFigures, "SEK 34,470", "€41,356.36", "€33,085.09"]) expect(guide).not.toContain(foreign);
    expect(leaksIn(guide, "France", "Pakistan", "work")).toEqual([]);
    const card = workResults({ trade: "it", education: "degree", experience: "5plus", offer: "yes" }, t, ctxFor("France"))
      .find((r) => r.key === "france-talent-work");
    expect(card).toBeDefined();
    const text = cardText(card as never);
    for (const needle of ["€39,582", "€59,373", "21 Aug 2025", "€22,768.20", "30 Dec 2026"]) {
      expect(text).toContain(needle);
    }
    for (const foreign of [...foreignFigures, "SEK 34,470", "€41,356.36"]) expect(text).not.toContain(foreign);
    const fees = JSON.stringify(feeRoute("france-talent-work"));
    for (const needle of ["€39,582/year", "€59,373/year", "€22,768.20/year",
      "21 Aug 2025", "2x SMIC", "not a fee"]) {
      expect(fees).toContain(needle);
    }
    const { job, chain, text: links } = stepLinkText("france-talent-work");
    expect(links).toContain("service-public.gouv.fr/particuliers/vosdroits/F16922");
    expect(links).not.toContain("No single-country visa link is loaded");
    expect(chain.every((s) => s.facts.deadline && s.facts.applicationFee)).toBe(true);
    expect(jobDeadlineFee(job).applicationFee.toLowerCase()).toContain("not a fee");
    expect(feeRouteDeadlineFee(feeRoute("france-talent-work")).applicationFee.toLowerCase()).toContain("not a fee");
    expect(job.timelineLabel).toContain("€39,582");
    expect(job.lastChecked).toBe("30 Dec 2026");
  });

  test("Spain Guide + card + fee route: both €41,356.36, reduced Blue Card only, old labelled, SMI/Nomad separate, no invented 2027", () => {
    const guide = guideText("work", "Spain", "Pakistan");
    for (const needle of ["€41,356.36", "€33,085.09", "within the last 3 years",
      "Group 1-2 shortage", "NO reduced figure", "€54,142", "€40,077", "€39,269.92",
      "old", "INE salary survey", "mid-2027", "€1,286/month", "14 payments",
      "€18,004/year", "€3,000.67/month", "1 Jan 2027",
      "https://www.inclusion.gob.es/web/migraciones/w/66.-autorizacion-inicial-de-residencia-y-trabajo-de-profesionales-altamente-cualificados",
      "https://inclusion.gob.es/web/unidadgrandesempresas/autorizaciones-y-requisitos"]) {
      expect(guide).toContain(needle);
    }
    expect(guide.indexOf("€41,356.36")).toBeLessThan(guide.indexOf("€54,142"));
    for (const foreign of [...foreignFigures, "SEK 34,470", "€39,582", "€59,373"]) expect(guide).not.toContain(foreign);
    expect(leaksIn(guide, "Spain", "Pakistan", "work")).toEqual([]);
    const card = workResults({ trade: "it", education: "degree", experience: "5plus", offer: "yes" }, t, ctxFor("Spain"))
      .find((r) => r.key === "spain-highly-qualified");
    expect(card).toBeDefined();
    const text = cardText(card as never);
    for (const needle of ["€41,356.36", "€33,085.09", "€54,142", "€1,286/month",
      "€3,000.67/month", "mid-2027", "30 Dec 2026"]) {
      expect(text).toContain(needle);
    }
    for (const foreign of [...foreignFigures, "SEK 34,470", "€39,582"]) expect(text).not.toContain(foreign);
    const fees = JSON.stringify(feeRoute("spain-highly-qualified"));
    for (const needle of ["€41,356.36/year", "€33,085.09/year", "no reduced figure",
      "€54,142", "€1,286/month", "€18,004/year", "€3,000.67/month", "not a fee"]) {
      expect(fees).toContain(needle);
    }
    const { job, chain, text: links } = stepLinkText("spain-highly-qualified");
    expect(links).toContain("66.-autorizacion-inicial");
    expect(links).toContain("unidadgrandesempresas/autorizaciones-y-requisitos");
    expect(links).not.toContain("No single-country visa link is loaded");
    expect(chain.every((s) => s.facts.deadline && s.facts.applicationFee)).toBe(true);
    expect(jobDeadlineFee(job).applicationFee.toLowerCase()).toContain("not a fee");
    expect(feeRouteDeadlineFee(feeRoute("spain-highly-qualified")).applicationFee.toLowerCase()).toContain("not a fee");
    expect(job.timelineLabel).toContain("€41,356.36");
    expect(job.lastChecked).toBe("30 Dec 2026");
  });

  test("Spain Digital Nomad dedicated card + Guide + fee route: SMI-tied income, remote/employer limits, exact UGE fee", () => {
    const guide = guideText("work", "Spain", "Pakistan");
    for (const needle of ["Spain Digital Nomad (dedicated route)", "€3,000.67/month",
      "€1,286/month", "14 payments", "€18,004/year", "200%",
      "exclusively through computer", "at least 1 year", "at least 3 months",
      "only for the foreign company", "20%", "never employment",
      "intra-company transfer", "€73.26", "consular",
      "https://bibliovirtual.inclusion.gob.es/web/unidadgrandesempresas/teletrabajadores",
      "https://inclusion.gob.es/documents/d/unidadgrandesempresas/digital-nomad-faqs-english",
      "dedicated Spain card, Guide steps (steps 6-10 below) and fee route"]) {
      expect(guide).toContain(needle);
    }
    // Highly Qualified figures unchanged alongside the new route.
    for (const needle of ["€41,356.36", "€33,085.09", "€54,142", "mid-2027"]) {
      expect(guide).toContain(needle);
    }
    expect(leaksIn(guide, "Spain", "Pakistan", "work")).toEqual([]);
    const card = workResults({ trade: "it", education: "degree", experience: "5plus", offer: "yes" }, t, ctxFor("Spain"))
      .find((r) => r.key === "spain-digital-nomad");
    expect(card).toBeDefined();
    const text = cardText(card as never);
    for (const needle of ["€3,000.67/month", "€1,286/month", "€18,004/year", "200%",
      "20%", "€73.26", "not an applying fee", "30 Dec 2026"]) {
      expect(text).toContain(needle);
    }
    for (const foreign of [...foreignFigures, "SEK 34,470", "€39,582", "€59,373"]) expect(text).not.toContain(foreign);
    const fees = JSON.stringify(feeRoute("spain-digital-nomad"));
    for (const needle of ["€73.26", "€3,000.67/month", "€1,286/month", "€18,004/year",
      "20%", "not a fee", "check the official Spanish consulate page"]) {
      expect(fees).toContain(needle);
    }
    const { job, chain, text: links } = stepLinkText("spain-digital-nomad");
    expect(links).toContain("unidadgrandesempresas/teletrabajadores");
    expect(links).toContain("digital-nomad-faqs-english");
    expect(links).not.toContain("No single-country visa link is loaded");
    expect(chain.every((st) => st.facts.deadline && st.facts.applicationFee)).toBe(true);
    expect(job.costNote).toContain("€73.26");
    expect(job.costNote).toContain("not a fee you pay anyone");
    expect(jobDeadlineFee(job).applicationFee).toContain("€73.26");
    expect(jobDeadlineFee(job).applicationFee.toLowerCase()).toContain("not a fee");
    expect(feeRouteDeadlineFee(feeRoute("spain-digital-nomad")).applicationFee).toContain("€73.26");
    expect(job.timelineLabel).toContain("€3,000.67");
    expect(job.lastChecked).toBe("30 Dec 2026");
    expect(job.trades).toContain("All trades");
  });

  test("Sweden / France / Spain card shows for every trade, check-if-you-qualify label, never guaranteed", () => {
    const cases = [
      ["Sweden", "sweden-work-permit", "SEK 34,470"],
      ["France", "france-talent-work", "€39,582"],
      ["Spain", "spain-highly-qualified", "€41,356.36"],
      ["Spain", "spain-digital-nomad", "€3,000.67"],
    ] as const;
    for (const [dest, id, needle] of cases) {
      for (const answers of [
        { trade: "it", subtrade: "software", jobQual: "degree", jobOffer: "offer", experience: "much" },
        { trade: "construction", subtrade: "labour", jobQual: "matric", jobOffer: "searching", experience: "some" },
        { trade: "driver", subtrade: "truck-driver", jobQual: "fsc", jobOffer: "searching", experience: "some" },
        { trade: "other", subtrade: "cleaner", jobQual: "matric", jobOffer: "searching", experience: "some" },
      ]) {
        const card = workResults(answers, t, ctxFor(dest)).find((r) => r.key === id);
        expect(card, `${dest} ${answers.subtrade}`).toBeDefined();
        expect(cardText(card as never)).toContain(needle);
        expect(card!.eligibility).not.toBe("yes");
      }
      const job = JOB_CHANNELS.find((j) => j.id === id)!;
      expect(job.trades).toContain("All trades");
      const labour = workResults(
        { trade: "construction", subtrade: "labour", jobQual: "matric", jobOffer: "searching", experience: "some" },
        t, ctxFor(dest)).find((r) => r.key === id)!;
      expect(labour.matchLabel).toContain("Check if you qualify");
      expect(cardText(labour as never)).toContain("Check if you qualify");
      expect(labour.eligibility).toBe("check");
    }
  });
});

/* Cyprus / Latvia / Slovenia dedicated Work routes (31 Dec 2026,
   Talha request, Denmark pattern): dedicated card + Guide + fee
   route, All trades check-if-you-qualify, salary never a fee,
   strict country-scope. Cyprus Republic-only/not Schengen,
   Latvia mission caution unasserted, Slovenia shortage decree
   not current 2027. */
describe("Cyprus / Latvia / Slovenia dedicated Work routes", () => {
  const ctxFor = (dest: string): GlobalContext => ({
    region: "", residence: "Pakistan", nationality: "Pakistan",
    destinationRegion: "", destination: dest,
  });
  const cardText = (r: Record<string, unknown>) => [
    r.title, r.canApply, r.cost, r.lastDate, r.deadlineChipLabel, r.documents,
    r.nextStep, r.source, r.url, r.warning, r.fee, r.country, r.checked,
    ...((r.process as string[]) ?? []), ...((r.why as string[]) ?? []),
    ...((r.missing as string[]) ?? []),
  ].filter(Boolean).join("\n");
  const feeRoute = (id: string) => {
    const route = FEE_ROUTES.find((f) => f.id === id);
    expect(route).toBeDefined();
    return route!;
  };
  const stepLinkText = (jobId: string) => {
    const job = JOB_CHANNELS.find((j) => j.id === jobId);
    expect(job).toBeDefined();
    const chain = jobStepLinks(job!);
    const text = chain.flatMap((st) => [
      ...st.title, ...st.what, st.facts.deadline, st.facts.applicationFee,
      ...st.links.flatMap((l) => [l.label, l.url]),
    ]).join("\n");
    return { job: job!, chain, text };
  };
  const cases = [
    {
      dest: "Cyprus", id: "cyprus-work",
      guide: ["Republic of Cyprus only", "north of the island is not covered",
        "not in Schengen", "€979/month", "€1,088/month", "labour-market test",
        "€2,500/month", "at least 2 years", "31 December 2026",
        "ICT, pharmaceutical research and maritime", "captains",
        "quota is zero", "€43,632/year", "decree", "90 days",
        "https://www.gov.cy/mip-md/en/documents/remunerated-employment-single-permit-gen/",
        "https://www.gov.cy/mip-md/en/documents/eu-blue-card/"],
      card: ["€979", "€1,088", "€2,500", "€43,632", "quota zero",
        "not Schengen", "31 Dec 2026"],
      fees: ["€120", "€130", "€70", "€2,500", "€43,632", "not a fee"],
      links: ["gov.cy/mip-md/en/documents/remunerated-employment-single-permit-gen",
        "gov.cy/mip-md/en/documents/eu-blue-card"],
      foreign: ["€2,723", "€1,481.88", "€2,536"],
    },
    {
      dest: "Latvia", id: "latvia-work",
      guide: ["€780/month", "not the permit salary floor", "up to 1 year",
        "NVA", "€1,815/month", "2 years", "€2,723/month", "€2,178/month",
        "1 April 2026", "reset every 1 April", "No NVA opinion",
        "invented 2027", "competent",
        "https://www.pmlp.gov.lv/en/employment-foreigners",
        "https://www.pmlp.gov.lv/en/necessary-subsistence-0"],
      card: ["€780", "€1,815", "€2,723", "€2,178", "31 Dec 2026"],
      fees: ["€160", "€280", "€560", "€2,723", "€2,178", "not a fee"],
      links: ["pmlp.gov.lv/en/employment-foreigners",
        "pmlp.gov.lv/en/necessary-subsistence-0"],
      foreign: ["€43,632", "€1,481.88", "€979"],
    },
    {
      dest: "Slovenia", id: "slovenia-work",
      guide: ["named job", "No contract means no permit", "€1,481.88/month",
        "invented 2027", "at most 2 years", "renewal up to 3 years",
        "ESS", "labour-market test normally", "31 December 2026",
        "average gross salary itself", "€2,536/month", "dated 2025 average",
        "€70", "€102", "€15.47",
        "https://infotujci.si/en/vsebina/drzavljani-izven-eu/temporary-residence-permit/based-on-employment/enotno-dovoljenje-za-prebivanje-in-delo-drzavljanov-tretjih-drzav/",
        "eu-blue-card-slovenia_en"],
      card: ["€1,481.88", "€2,536", "ESS", "31 Dec 2026"],
      fees: ["€70", "€102", "€15.47", "€1,481.88", "€2,536", "not a fee"],
      links: ["infotujci.si", "eu-blue-card-slovenia_en"],
      foreign: ["€43,632", "€2,723", "€979"],
    },
  ] as const;

  for (const c of cases) {
    test(`${c.dest} dedicated card + Guide + fee route, country-scoped`, () => {
      const guide = guideText("work", c.dest, "Pakistan");
      for (const needle of c.guide) expect(guide).toContain(needle);
      for (const foreign of c.foreign) expect(guide).not.toContain(foreign);
      expect(leaksIn(guide, c.dest, "Pakistan", "work")).toEqual([]);
      const fees = JSON.stringify(feeRoute(c.id));
      for (const needle of c.fees) expect(fees).toContain(needle);
      const { job, chain, text: links } = stepLinkText(c.id);
      for (const needle of c.links) expect(links).toContain(needle);
      expect(links).not.toContain("No single-country visa link is loaded");
      expect(chain.every((st) => st.facts.deadline && st.facts.applicationFee)).toBe(true);
      expect(jobDeadlineFee(job).applicationFee.toLowerCase()).toContain("not a fee");
      expect(feeRouteDeadlineFee(feeRoute(c.id)).applicationFee.toLowerCase()).toContain("not a fee");
      expect(job.lastChecked).toBe("31 Dec 2026");
      expect(job.trades).toContain("All trades");
      expect(job.countries).toEqual([c.dest]);
    });

    test(`${c.dest} card shows for every trade, check-if-you-qualify, never guaranteed`, () => {
      for (const answers of [
        { trade: "it", subtrade: "software", jobQual: "degree", jobOffer: "offer", experience: "much" },
        { trade: "construction", subtrade: "labour", jobQual: "matric", jobOffer: "searching", experience: "some" },
        { trade: "driver", subtrade: "truck-driver", jobQual: "fsc", jobOffer: "searching", experience: "some" },
        { trade: "other", subtrade: "cleaner", jobQual: "matric", jobOffer: "searching", experience: "some" },
      ]) {
        const card = workResults(answers, t, ctxFor(c.dest)).find((r) => r.key === c.id);
        expect(card, `${c.dest} ${answers.subtrade}`).toBeDefined();
        for (const needle of c.card) expect(cardText(card as never)).toContain(needle);
        for (const foreign of c.foreign) expect(cardText(card as never)).not.toContain(foreign);
        expect(card!.eligibility).not.toBe("yes");
      }
      const labour = workResults(
        { trade: "construction", subtrade: "labour", jobQual: "matric", jobOffer: "searching", experience: "some" },
        t, ctxFor(c.dest)).find((r) => r.key === c.id)!;
      expect(labour.matchLabel).toContain("Check if you qualify");
      expect(cardText(labour as never)).toContain("Check if you qualify");
      expect(labour.eligibility).toBe("check");
    });
  }
});
