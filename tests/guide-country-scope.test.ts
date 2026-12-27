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
import { mentionedCountries, scopedProcessSteps, SCHENGEN_DESTS } from "../client/src/process-steps";
import { categoryResults } from "../client/src/visa-categories";
import { studyResults, workResults, visitResults, hajjResults } from "../client/src/easy-start";
import { ALL_COUNTRIES_SORTED, visaRatioFor, type GlobalContext } from "../client/src/global-flow";
import { GUIDES } from "../client/src/visa-data";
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
  if (SCHENGEN_DESTS.has(dest)) { allowed.add("Schengen"); allowed.add("European Union"); }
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
            const bad = leaksIn(cardText(card), dest, origin, door);
            for (const b of bad) failures.push(`${origin} -> ${dest} [${door}] card ${String(card.key)}: ${b}`);
          }
        }
      }
    }
    console.log(`OPTION-CARD matrix: ${combos} combos, ${failures.length} leaks`);
    expect(failures).toEqual([]);
  }, 120000);
});
