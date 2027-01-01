// University-by-name search + detail profile (31 Dec 2026 owner ask):
// "koi banda kisi specific university ka naam search kare to us ki
// details aa jayen — apply idhar se, deadline, admissions open,
// subjects, step by step apply, fully/partially funded" +
// "koi cheez galat na ho" + "baad mein sambhal bhi sako".
//
// These tests pin the honesty contract: close spellings and short
// names find the right university, a selected country can never
// leak another country's university, verified routes join only on
// strong identity + compatible country, funding/deadline claims
// come only from the verified catalogue, and a passed deadline is
// CLOSED automatically.
import { describe, expect, test } from "bun:test";
import {
  prepareUniversityIndex, searchPreparedUniversities,
  type DirectoryUniversity,
} from "../server/src/university-search-core";
import {
  profileFromDirectory, routeSuggestionsForQuery, shortFundingLabel,
  summarizeUniversity, verifiedRoutesForUniversity,
} from "../client/src/university-detail-core";
import { universityStepLinks } from "../client/src/step-links-core";
import { DIRECTORY_UNIVERSITY_FACTS } from "../client/src/deadline-fee-core";

const uni = (
  name: string, country: string, domain: string, stateProvince = "",
): DirectoryUniversity => ({
  name, country, alphaTwoCode: "", stateProvince,
  domains: [domain], webPages: [`https://${domain}/`],
});

const DIRECTORY: DirectoryUniversity[] = [
  uni("University of Oxford", "United Kingdom", "ox.ac.uk"),
  uni("University of Cambridge", "United Kingdom", "cam.ac.uk"),
  uni("Harvard University", "United States", "harvard.edu", "Massachusetts"),
  uni("King Abdullah University of Science and Technology", "Saudi Arabia", "kaust.edu.sa"),
  uni("Hamad Bin Khalifa University", "Qatar", "hbku.edu.qa"),
  uni("Qatar University", "Qatar", "qu.edu.qa"),
  uni("American University of Beirut", "Lebanon", "aub.edu.lb"),
  uni("American University of Sharjah", "United Arab Emirates", "aus.edu"),
  uni("Technical University of Munich", "Germany", "tum.de"),
  uni("University of Glasgow", "United Kingdom", "gla.ac.uk"),
  uni("Université Paris-Saclay", "France", "universite-paris-saclay.fr"),
  uni("Middle East Technical University", "Turkey", "metu.edu.tr"),
  uni("University of Karachi", "Pakistan", "uok.edu.pk", "Sindh"),
  // Exact duplicate row: must never show twice.
  uni("University of Oxford", "United Kingdom", "ox.ac.uk"),
];
const index = prepareUniversityIndex(DIRECTORY);
const search = (q: string, country = "") =>
  searchPreparedUniversities(index, q, country, 20, 0);

describe("University search — name, short name, close spelling, domain", () => {
  test("exact and partial names rank the right university first", () => {
    expect(search("University of Oxford").hits[0]?.university.name)
      .toBe("University of Oxford");
    expect(search("oxford").hits[0]?.university.name).toBe("University of Oxford");
    expect(search("karachi").hits[0]?.university.country).toBe("Pakistan");
    expect(search("paris saclay").hits[0]?.university.name)
      .toBe("Université Paris-Saclay");
    // Accents typed or not, same result.
    expect(search("universite paris-saclay").hits[0]?.university.name)
      .toBe("Université Paris-Saclay");
  });

  test("short names students type: KAUST, HBKU, MIT-style aliases", () => {
    const kaust = search("KAUST");
    expect(kaust.hits[0]?.university.name)
      .toBe("King Abdullah University of Science and Technology");
    expect(kaust.hits[0]?.matchKind).toBe("alias");
    expect(search("hbku").hits[0]?.university.name)
      .toBe("Hamad Bin Khalifa University");
    expect(search("metu").hits[0]?.university.country).toBe("Turkey");
  });

  test("close spellings find the intended university, labelled", () => {
    for (const [typed, expected] of [
      ["oxfrd", "University of Oxford"],
      ["cambrige", "University of Cambridge"],
      ["harverd", "Harvard University"],
      ["oxofrd", "University of Oxford"],
    ] as const) {
      const hit = search(typed).hits[0];
      expect(hit?.university.name, typed).toBe(expected);
      expect(hit?.matchKind, typed).toBe("close-spelling");
    }
  });

  test("domain search and duplicate guard", () => {
    expect(search("ox.ac.uk").hits[0]?.university.name).toBe("University of Oxford");
    expect(search("metu.edu.tr").hits[0]?.university.name)
      .toBe("Middle East Technical University");
    const oxfords = search("oxford").hits
      .filter((h) => h.university.name === "University of Oxford");
    expect(oxfords.length).toBe(1);
  });

  test("a wrong extra word does not invent a match", () => {
    expect(search("oxford zzzqqq").totalMatches).toBe(0);
    expect(search("zzzzqqqq").totalMatches).toBe(0);
  });
});

describe("Country scope — mixing is impossible", () => {
  test("selected country is a hard filter, alias-aware", () => {
    const uk = search("university", "United Kingdom");
    expect(uk.hits.length).toBeGreaterThan(0);
    expect(uk.hits.every((h) => h.university.country === "United Kingdom")).toBe(true);
    // Oxford inside a Germany filter: nothing, never a UK leak.
    expect(search("oxford", "Germany").totalMatches).toBe(0);
    // Türkiye spelling matches the directory's Turkey.
    expect(search("metu", "Türkiye").hits[0]?.university.country).toBe("Turkey");
    expect(search("harvard", "USA").hits[0]?.university.country).toBe("United States");
    expect(search("sharjah", "UAE").hits[0]?.university.country)
      .toBe("United Arab Emirates");
  });
});

describe("Detail profile — verified routes join honestly", () => {
  const profileOf = (name: string) =>
    profileFromDirectory(DIRECTORY.find((u) => u.name === name)!);

  test("KAUST: fully funded verified route, subjects, levels, deadline", () => {
    const summary = summarizeUniversity(profileOf(
      "King Abdullah University of Science and Technology"));
    expect(summary.routes.map((s) => s.id)).toContain("kaust");
    expect(summary.fundingLabels).toContain("Fully Funded");
    expect(summary.subjects).toContain("Computer Science");
    expect(summary.levels).toContain("PhD");
    expect(summary.deadlineText.length).toBeGreaterThan(0);
    expect(summary.applicationFeeText.length).toBeGreaterThan(0);
  });

  test("HBKU acronym institution joins; funding never overstated", () => {
    const summary = summarizeUniversity(profileOf("Hamad Bin Khalifa University"));
    expect(summary.routes.map((s) => s.id)).toContain("hbku");
    // HBKU is partial/varies — it must never read Fully Funded.
    expect(summary.fundingLabels).not.toContain("Fully Funded");
  });

  test("Qatar University joins both its routes, no other Qatar route", () => {
    const routes = verifiedRoutesForUniversity(profileOf("Qatar University"));
    expect(routes.map((s) => s.id).sort())
      .toEqual(["qatar-uni-graduate", "qatar-uni-undergrad"]);
  });

  test("Cambridge joins Gates; Glasgow joins its consortium route labelled multi-country", () => {
    const cambridge = verifiedRoutesForUniversity(profileOf("University of Cambridge"));
    expect(cambridge.map((s) => s.id)).toContain("gates-cambridge-uk");
    const glasgow = verifiedRoutesForUniversity(profileOf("University of Glasgow"));
    expect(glasgow.length).toBeGreaterThan(0);
    for (const s of glasgow) {
      // Consortium routes keep their own country wording.
      expect(s.country).not.toBe("United Kingdom");
    }
  });

  test("same-name universities in different countries never cross-join", () => {
    const beirut = verifiedRoutesForUniversity(profileOf("American University of Beirut"));
    expect(beirut.every((s) => s.country === "Lebanon")).toBe(true);
    const sharjah = verifiedRoutesForUniversity(profileOf("American University of Sharjah"));
    expect(sharjah.map((s) => s.id)).toEqual(["aus-sharjah-private"]);
  });

  test("directory-only university: check official, no invented facts", () => {
    const summary = summarizeUniversity(profileOf("University of Oxford"));
    expect(summary.routes.length).toBe(0);
    expect(summary.admission).toBe("check-official");
    expect(summary.fundingLabels).toEqual([]);
    expect(summary.subjects).toEqual([]);
    expect(summary.deadlineText).toMatch(/check the official/i);
    expect(summary.applicationFeeText).toMatch(/check the official/i);
  });

  test("generic country route never attaches to a specific university", () => {
    // Germany self-funded route exists in the catalogue, but it is
    // not TU Munich's verified route and must not claim to be.
    const summary = summarizeUniversity(profileOf("Technical University of Munich"));
    expect(summary.routes.map((s) => s.id)).not.toContain("germany-self-funded");
  });

  test("passed deadline closes automatically (no manual cleanup)", () => {
    const after = new Date("2028-06-01T00:00:00");
    const summary = summarizeUniversity(
      profileOf("King Abdullah University of Science and Technology"), after);
    expect(summary.admission).toBe("closed");
    expect(summary.openRoutes).toBe(0);
  });

  test("funding short labels are exactly the owner's wording", () => {
    expect(shortFundingLabel("fully-funded")).toBe("Fully Funded");
    expect(shortFundingLabel("partial")).toBe("Partially Funded");
    expect(shortFundingLabel("self-funded")).toBe("Self-Funded");
    expect(shortFundingLabel("check-official"))
      .toBe("Scholarship Available — Check Official");
  });

  test("route suggestions: KAUST/HBKU typed, one per institution", () => {
    const kaust = routeSuggestionsForQuery("kaust", "");
    expect(kaust.some((r) => r.routeIds.includes("kaust"))).toBe(true);
    const hbku = routeSuggestionsForQuery("hbku", "");
    expect(hbku.some((r) => r.routeIds.includes("hbku"))).toBe(true);
    // Country scope applies to suggestions too.
    expect(routeSuggestionsForQuery("kaust", "Germany")
      .some((r) => r.routeIds.includes("kaust"))).toBe(false);
  });
});

describe("Directory apply chain — 5 steps, funding honest", () => {
  test("programme → apply → funding → documents/test → visa", () => {
    const chain = universityStepLinks({
      name: "University of Oxford", url: "https://www.ox.ac.uk/",
      country: "United Kingdom", residence: "Pakistan",
      facts: DIRECTORY_UNIVERSITY_FACTS,
    });
    expect(chain.length).toBe(5);
    expect(chain[0]!.title[0]).toContain("University first");
    expect(chain[1]!.title[0]).toContain("Where to apply");
    expect(chain[2]!.title[0]).toContain("Scholarship / funding");
    expect(chain[3]!.title[0]).toContain("Documents");
    expect(chain[4]!.title[0]).toContain("Student visa");
    for (const step of chain) {
      expect(step.facts.deadline.trim().length).toBeGreaterThan(0);
      expect(step.facts.applicationFee.trim().length).toBeGreaterThan(0);
      for (const l of step.links) expect(l.url).toMatch(/^https?:\/\//);
    }
    // The funding step must never claim a funding type.
    const fundingText = `${chain[2]!.what[0]} ${chain[2]!.facts.deadline}`;
    expect(fundingText).toMatch(/not stated|check/i);
    expect(fundingText).not.toMatch(/is fully funded|is partially funded/i);
    // No other country's portal leaks into a UK chain.
    const all = chain.flatMap((s) => s.links.map((l) => l.url)).join(" ");
    expect(all).not.toContain("campusfrance");
    expect(all).not.toContain("campuschina");
  });
});

describe("University search — precision guards (live-check fixes)", () => {
  const precisionIndex = prepareUniversityIndex([
    uni("King Abdullah University of Science and Technology", "Saudi Arabia", "kaust.edu.sa"),
    uni("Kohat University of Science and Technology", "Pakistan", "kust.edu.pk"),
    uni("Khawaja Muhammad Safdar Medical College", "Pakistan", "kmust.edu.pk"),
    uni("University of Oxford", "United Kingdom", "ox.ac.uk"),
    uni("Oxford Brookes University", "United Kingdom", "brookes.ac.uk"),
  ]);
  const psearch = (q: string, country = "") =>
    searchPreparedUniversities(precisionIndex, q, country, 20, 0);

  test("exact short name KAUST returns only KAUST, never KUST/KMUST lookalikes", () => {
    const r = psearch("KAUST");
    expect(r.hits.map((h) => h.university.name)).toEqual([
      "King Abdullah University of Science and Technology",
    ]);
  });

  test("exact domain returns only that university", () => {
    const r = psearch("ox.ac.uk");
    expect(r.hits.map((h) => h.university.name)).toEqual(["University of Oxford"]);
  });

  test("oxford / oxfrd rank University of Oxford above Oxford Brookes", () => {
    expect(psearch("oxford").hits[0]?.university.name).toBe("University of Oxford");
    const typo = psearch("oxfrd");
    expect(typo.hits[0]?.university.name).toBe("University of Oxford");
    expect(typo.hits[0]?.matchKind).toBe("close-spelling");
    // The full other name still finds Brookes first.
    expect(psearch("oxford brookes").hits[0]?.university.name)
      .toBe("Oxford Brookes University");
  });

  test("route suggestions never leak multi-country routes under one country", () => {
    const uk = routeSuggestionsForQuery("glasgow", "United Kingdom");
    for (const r of uk) expect(r.country).toBe("United Kingdom");
    const de = routeSuggestionsForQuery("glasgow", "Germany");
    expect(de.length).toBe(0);
  });
});
