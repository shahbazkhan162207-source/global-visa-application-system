// Step-by-step official links + worldwide universities + full
// country x visa matrix (owner orders 29 Dec 2026):
// "tum jab kisa ko links do to step by steps links do ... all must
// be shown", "france ma nhi through out the world jitni be han sab
// show honi chayan lazmi", "sri countries ka combination or sra
// visas sab check kro".
import { describe, expect, test } from "bun:test";
import { COUNTRIES, GUIDES } from "../client/src/visa-data";
import { STUDY, JOB_CHANNELS } from "../client/src/catalogue";
import {
  studyStepLinks, jobStepLinks, guideStepLinks,
  hajjPakistanStepLinks, umrahStepLinks, singleLinkStepLinks,
} from "../client/src/step-links-core";
import { DIRECTORY_UNIVERSITY_FACTS } from "../client/src/deadline-fee-core";
import {
  studyResults, workResults, visitResults, hajjResults,
} from "../client/src/easy-start";
import { categoryResults } from "../client/src/visa-categories";
import { studyCountryInScope, type GlobalContext } from "../client/src/global-flow";
import type { Quad } from "../client/src/i18n";

const t = (q: Quad) => q[0];
const ctx = (dest: string): GlobalContext => ({
  region: "", residence: "Pakistan", nationality: "Pakistan",
  destinationRegion: "", destination: dest,
});

describe("Step-by-step links — every listing, in order, deadline+fee each step", () => {
  test("all STUDY listings: >=5 steps, facts on every step, http(s) links only", () => {
    expect(STUDY.length).toBeGreaterThanOrEqual(80);
    for (const s of STUDY) {
      const chain = studyStepLinks(s);
      expect(chain.length).toBeGreaterThanOrEqual(5);
      for (const step of chain) {
        expect(step.facts.deadline.trim().length).toBeGreaterThan(0);
        expect(step.facts.applicationFee.trim().length).toBeGreaterThan(0);
        for (const l of step.links) expect(l.url).toMatch(/^https?:\/\//);
      }
    }
  });

  test("all JOB channels: >=4 steps with facts; all GUIDES: no link lost", () => {
    for (const j of JOB_CHANNELS) {
      const chain = jobStepLinks(j);
      expect(chain.length).toBeGreaterThanOrEqual(4);
      for (const step of chain) {
        expect(step.facts.deadline.trim().length).toBeGreaterThan(0);
        expect(step.facts.applicationFee.trim().length).toBeGreaterThan(0);
      }
    }
    for (const g of GUIDES) {
      const urls = new Set(guideStepLinks(g).flatMap((st) => st.links.map((l) => l.url)));
      for (const l of g.links) expect(urls.has(l.url)).toBe(true);
    }
  });

  test("both mandatory portals shown: Hungary Tempus+HEC, CSC HEC+campuschina", () => {
    const hu = STUDY.find((s) => s.id === "stipendium-hungaricum")!;
    const huApply = studyStepLinks(hu)[1]!.links.map((l) => l.url).join(" ");
    expect(huApply).toContain("apply.stipendiumhungaricum.hu");
    expect(huApply).toContain("scholarship.hec.gov.pk");
    const csc = STUDY.find((s) => s.id === "csc-china-hec")!;
    const cscApply = studyStepLinks(csc)[1]!.links.map((l) => l.url).join(" ");
    expect(cscApply).toContain("scholarship.hec.gov.pk");
    expect(cscApply).toContain("campuschina.org");
  });

  test("visit-only eVisa never a student/work visa link; multi-country gets none", () => {
    const kaust = STUDY.find((s) => s.id === "kaust")!;
    expect(studyStepLinks(kaust).at(-1)!.links).toEqual([]);
    const erasmus = STUDY.find((s) => s.id === "erasmus-mundus")!;
    expect(studyStepLinks(erasmus).at(-1)!.links).toEqual([]);
    for (const s of STUDY) {
      const visa = studyStepLinks(s).at(-1)!;
      for (const l of visa.links) {
        expect(l.url).not.toMatch(/ksavisa|evisa|tourist/i);
      }
    }
  });

  test("Hajj/Umrah chains carry official links + facts; directory chain honest", () => {
    for (const chain of [hajjPakistanStepLinks(), umrahStepLinks()]) {
      expect(chain.length).toBeGreaterThanOrEqual(4);
      expect(chain.some((st) => st.links.length > 0)).toBe(true);
      for (const st of chain) expect(st.facts.applicationFee.length).toBeGreaterThan(0);
    }
    const noSite = singleLinkStepLinks({
      title: "Example University", url: "", source: "France",
      facts: DIRECTORY_UNIVERSITY_FACTS,
    });
    expect(noSite.every((st) => st.links.length === 0)).toBe(true);
  });
});

describe("France — real universities for CS/AI/Data/Cyber, EeF truth", () => {
  const franceIds = [
    "france-paris-saclay-ai", "france-grenoble-ensimag-ai",
    "france-grenoble-mosig-cs", "france-grenoble-cybersecurity",
    "france-sorbonne-cs-digit", "france-ip-paris-data-ai",
    "france-cote-azur-cs",
  ];

  test("7 verified French universities exist with exact fieldTags", () => {
    for (const id of franceIds) {
      const s = STUDY.find((x) => x.id === id);
      expect(s, id).toBeDefined();
      expect(s!.country).toBe("France");
      expect((s!.fieldTags ?? []).length).toBeGreaterThan(0);
      expect(s!.fieldSourceUrl).toMatch(/^https:\/\//);
    }
    const tags = new Set(franceIds.flatMap(
      (id) => STUDY.find((x) => x.id === id)!.fieldTags ?? []));
    for (const f of ["Computer Science", "Artificial Intelligence",
      "Data Science", "Cybersecurity"]) expect(tags.has(f)).toBe(true);
  });

  test("France Study Guide (CS+AI+Data+Cyber) shows universities, never generic-only", () => {
    const cards = studyResults(
      { field: "computer", subfield: "cs+ai+data+cyber", level: "all", funding: "all" },
      t, "en", ctx("France"));
    const keys = cards.map((c) => c.key);
    for (const id of franceIds) expect(keys).toContain(id);
    expect(keys.some((k) => k.startsWith("study-generic"))).toBe(false);
  });

  test("each France chain: programme -> EeF apply -> Eiffel -> documents -> france-visas", () => {
    for (const id of [...franceIds, "france-study"]) {
      const s = STUDY.find((x) => x.id === id)!;
      const chain = studyStepLinks(s);
      const all = chain.flatMap((st) => st.links.map((l) => l.url)).join(" ");
      expect(all).toContain("pakistan.campusfrance.org");
      expect(all).toContain("france-visas.gouv.fr");
      expect(chain[0]!.links.length).toBeGreaterThan(0);
      expect(chain[1]!.links.some((l) => l.url.includes("campusfrance"))).toBe(true);
      // EeF Candidature closed truth + PKR 30,000 fee, never apply-now
      expect(chain[1]!.facts.deadline).toMatch(/CLOSED.*15 Dec 2026/i);
      expect(chain[1]!.facts.applicationFee).toContain("PKR 30,000");
    }
    const saclay = STUDY.find((x) => x.id === "france-paris-saclay-ai")!;
    expect(studyStepLinks(saclay)[1]!.links.map((l) => l.url).join(" "))
      .toContain("inception.universite-paris-saclay.fr");
  });
});

describe("Full matrix — all countries x all visas/categories", () => {
  test("197 countries x 8 doors: no leak, no placeholder, deadline+fee on every card", () => {
    const doors = ["study", "work", "visit", "hajj",
      "business", "family", "medical", "transit"] as const;
    let combos = 0, empty = 0, cards = 0;
    for (const dest of COUNTRIES) {
      for (const door of doors) {
        combos++;
        const rs = door === "study"
          ? studyResults({ field: "computer", subfield: "cs+ai+data+cyber", level: "all", funding: "all" }, t, "en", ctx(dest))
          : door === "work" ? workResults({}, t, ctx(dest))
          : door === "visit" ? visitResults({}, t, ctx(dest))
          : door === "hajj" ? hajjResults({}, t, ctx(dest))
          : categoryResults(door, {}, t, ctx(dest));
        if (rs.length === 0) empty++;
        cards += rs.length;
        for (const r of rs) {
          if (door === "study" && r.country) {
            expect(studyCountryInScope(r.country, dest)).toBe(true);
          }
          const dl = (r as { deadlineText?: string; lastDate?: string }).deadlineText
            ?? (r as { lastDate?: string }).lastDate ?? "";
          const fee = (r as { applicationFee?: string; cost?: string }).applicationFee
            ?? (r as { cost?: string }).cost ?? "";
          expect(String(dl).trim().length).toBeGreaterThan(0);
          expect(String(fee).trim().length).toBeGreaterThan(0);
          expect(`${r.title} ${dl} ${fee}`).not.toMatch(/undefined|NaN|\[object/);
        }
      }
    }
    // Exact totals are asserted so a silent coverage drop fails here.
    expect(COUNTRIES.length).toBe(197);
    expect(combos).toBe(197 * 8);
    expect(cards).toBeGreaterThan(1500);
    console.log(`matrix: ${combos} combos, ${cards} cards, ${empty} honest-empty`);
  });
});

describe("Institution-only routes never tell the student to apply", () => {
  test("Eiffel chain: institution submits, no student-apply/upload wording", () => {
    const eiffel = STUDY.find((s) => s.id === "eiffel-france")!;
    const chain = studyStepLinks(eiffel);
    const text = chain.map((st) => `${st.title[0]} ${st.what[0]} ${st.links.map((l) => l.label).join(" ")}`).join("\n");
    expect(text).toContain("Institution submits");
    expect(text).not.toContain("Apply yourself on this official portal");
    expect(text).not.toContain("Upload them yourself inside the Step 2 portal");
    expect(chain[1]!.links[0]!.label).toContain("institution-only");
  });
});

import { universityStepLinks } from "../client/src/step-links-core";
import {
  COUNTRY_STUDY_PORTALS, DIRECTORY_EMPTY_COUNTRIES, countryStudyPortal,
} from "../client/src/country-study-portals";

describe("Acceptance 29 Dec 2026 — universities in every country, ordered apply links", () => {
  test("every directory-empty country has an honest portal entry, never a blank", () => {
    expect(DIRECTORY_EMPTY_COUNTRIES.length).toBe(14);
    for (const country of DIRECTORY_EMPTY_COUNTRIES) {
      const portal = countryStudyPortal(country);
      expect(portal, country).not.toBeNull();
      expect(portal!.url).toMatch(/^https:\/\//);
      expect(portal!.label.length).toBeGreaterThan(10);
      expect(portal!.note.length).toBeGreaterThan(30);
    }
    // Guinea-Bissau: no working official country portal verified —
    // labelled honestly, WHED recognition only, never invented.
    const gb = countryStudyPortal("Guinea-Bissau")!;
    expect(gb.officialCountryPortal).toBe(false);
    expect(gb.note).toContain("will not invent");
    for (const country of DIRECTORY_EMPTY_COUNTRIES.filter((c) => c !== "Guinea-Bissau")) {
      expect(countryStudyPortal(country)!.officialCountryPortal, country).toBe(true);
    }
  });

  test("France/Germany/UK/China/Saudi portals loaded with official URLs", () => {
    expect(countryStudyPortal("France")!.url).toContain("campusfrance.org");
    expect(countryStudyPortal("Germany")!.url).toContain("daad.de");
    expect(countryStudyPortal("United Kingdom")!.url).toContain("study-uk.britishcouncil.org");
    expect(countryStudyPortal("China")!.url).toContain("campuschina.org");
    expect(countryStudyPortal("Saudi Arabia")!.url).toContain("studyinsaudi.sa");
    for (const p of COUNTRY_STUDY_PORTALS) expect(p.url).toMatch(/^https:\/\//);
  });

  test("directory university chain: university first, where to apply next, in order", () => {
    const chain = universityStepLinks({
      name: "Example University", url: "https://example.edu/",
      country: "Germany", residence: "Pakistan", facts: DIRECTORY_UNIVERSITY_FACTS,
    });
    expect(chain.length).toBe(5);
    expect(chain[0]!.title[0]).toContain("University first");
    expect(chain[2]!.title[0]).toContain("Scholarship / funding");
    expect(chain[0]!.links[0]!.url).toBe("https://example.edu/");
    expect(chain[1]!.title[0]).toContain("Where to apply");
    // University Admissions first, then the country portal.
    expect(chain[1]!.links[0]!.url).toBe("https://example.edu/");
    expect(chain[1]!.links.some((l) => l.url.includes("daad.de"))).toBe(true);
    for (const step of chain) {
      expect(step.facts.deadline.length).toBeGreaterThan(0);
      expect(step.facts.applicationFee.length).toBeGreaterThan(0);
    }
    // No other country's portal leaks into a Germany chain.
    const all = chain.flatMap((s) => s.links.map((l) => l.url)).join(" ");
    expect(all).not.toContain("campusfrance");
    expect(all).not.toContain("campuschina");
  });

  test("France + Pakistan residence: EeF mandatory route, closed truth, PKR 30,000, France-Visas last", () => {
    const chain = universityStepLinks({
      name: "Université Exemple", url: "https://univ-exemple.fr/",
      country: "France", residence: "Pakistan", facts: DIRECTORY_UNIVERSITY_FACTS,
    });
    const apply = chain[1]!.links.map((l) => l.url).join(" ");
    expect(chain[1]!.links[0]!.url).toBe("https://univ-exemple.fr/");
    expect(apply).toContain("campusfrance.org/en/finding-a-university-programme-France");
    expect(apply).toContain("pakistan.campusfrance.org");
    expect(chain[1]!.facts.deadline).toMatch(/CLOSED.*15 Dec 2026/);
    expect(chain[1]!.facts.applicationFee).toContain("PKR 30,000");
    expect(chain.at(-1)!.links[0]!.url).toContain("france-visas.gouv.fr");
    // Non-Pakistan residence never gets the Pakistan EeF link.
    const other = universityStepLinks({
      name: "Université Exemple", url: "https://univ-exemple.fr/",
      country: "France", residence: "India", facts: DIRECTORY_UNIVERSITY_FACTS,
    });
    expect(other.flatMap((s) => s.links.map((l) => l.url)).join(" "))
      .not.toContain("pakistan.campusfrance.org");
  });

  test("smaller country empty-state chain carries its official portal", () => {
    const portal = countryStudyPortal("Monaco")!;
    const chain = universityStepLinks({
      name: "Monaco official study route", url: portal.url,
      country: "Monaco", residence: "Pakistan", facts: DIRECTORY_UNIVERSITY_FACTS,
    });
    expect(chain[0]!.links[0]!.url).toContain("cien.gouv.mc");
    expect(chain[1]!.links.some((l) => l.url.includes("cien.gouv.mc"))).toBe(true);
  });
});
