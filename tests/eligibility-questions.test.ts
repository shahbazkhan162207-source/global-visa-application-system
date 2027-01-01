// Eligibility questions follow destination + category + field +
// home country (owner complaints 1 Jan 2027: same eligibility for
// every field/country is wrong; each country has its own test,
// language requirement — MUST vs OPTIONAL — and document types;
// questions follow the selected nationality). A question that
// belongs to another route must not be asked at all.
import { describe, expect, test } from "bun:test";
import { questionsFor } from "../client/src/easy-start";

const ids = (
  door: Parameters<typeof questionsFor>[0],
  answers: Record<string, string>,
  nationality: string, destination: string, residence = nationality,
) => questionsFor(door, answers, nationality, destination, residence).map((q) => q.id);
const text = (
  door: Parameters<typeof questionsFor>[0],
  answers: Record<string, string>,
  nationality: string, destination: string, id: string,
) => questionsFor(door, answers, nationality, destination, nationality)
  .find((q) => q.id === id)?.q[0] ?? "";

const studyMaster = { level: "master", field: "computer", subfield: "cs", qual: "bs" };

describe("Study — destination decides the questions", () => {
  test("Pakistan -> Germany: blocked account MUST, German OPTIONAL, HEC attestation; no HAT, no GRE", () => {
    const got = ids("study", studyMaster, "Pakistan", "Germany");
    expect(got).toContain("deBlocked");
    expect(got).toContain("destLanguage");
    expect(got).toContain("pkAttestation");
    expect(got).not.toContain("hatUsat");
    expect(got).not.toContain("greTest");
    expect(got).not.toContain("nationalTest");
    expect(text("study", studyMaster, "Pakistan", "Germany", "deBlocked")).toStartWith("MUST");
    expect(text("study", studyMaster, "Pakistan", "Germany", "deBlocked")).toContain("€11,904");
    expect(text("study", studyMaster, "Pakistan", "Germany", "destLanguage")).toStartWith("OPTIONAL");
    expect(text("study", studyMaster, "Pakistan", "Germany", "destLanguage")).toContain("German test");
  });

  test("India -> Germany: APS certificate MUST instead of HEC attestation", () => {
    const got = ids("study", studyMaster, "India", "Germany");
    expect(got).toContain("inAps");
    expect(got).not.toContain("pkAttestation");
    expect(got).not.toContain("hatUsat");
    expect(text("study", studyMaster, "India", "Germany", "inAps")).toStartWith("MUST");
  });

  test("Pakistan -> Canada: funds MUST with GIC OPTIONAL wording; no blocked account, no GRE/HAT", () => {
    const got = ids("study", studyMaster, "Pakistan", "Canada");
    expect(got).toContain("caFunds");
    expect(got).not.toContain("deBlocked");
    expect(got).not.toContain("greTest");
    expect(got).not.toContain("hatUsat");
    expect(got).not.toContain("destLanguage");
    const q = text("study", studyMaster, "Pakistan", "Canada", "caFunds");
    expect(q).toStartWith("MUST");
    expect(q).toContain("CAD 23,448");
    expect(q).toContain("GIC is OPTIONAL");
  });

  test("Pakistan -> China Bachelor: HAT/USAT MUST (HEC route) + CSCA + HSK optional", () => {
    const got = ids("study", { level: "bachelor", field: "computer", qual: "fsc" }, "Pakistan", "China");
    expect(got).toContain("hatUsat");
    expect(got).toContain("cnCsca");
    expect(text("study", { level: "bachelor", field: "computer", qual: "fsc" }, "Pakistan", "China", "hatUsat"))
      .toStartWith("MUST");
    expect(text("study", { level: "bachelor", field: "computer", qual: "fsc" }, "Pakistan", "China", "destLanguage"))
      .toContain("HSK");
  });

  test("India -> China: no HAT (Pakistan-only), own national test instead", () => {
    const got = ids("study", studyMaster, "India", "China");
    expect(got).not.toContain("hatUsat");
    expect(got).toContain("nationalTest");
    expect(got).toContain("inAttestation");
  });

  test("USA Master: GRE asked as OPTIONAL, I-20 MUST", () => {
    const got = ids("study", studyMaster, "Pakistan", "United States");
    expect(got).toContain("greTest");
    expect(got).toContain("usI20");
    expect(text("study", studyMaster, "Pakistan", "United States", "greTest")).toStartWith("OPTIONAL");
    expect(text("study", studyMaster, "Pakistan", "United States", "usI20")).toStartWith("MUST");
  });

  test("France: Études en France MUST + French OPTIONAL", () => {
    const got = ids("study", studyMaster, "Pakistan", "France");
    expect(got).toContain("frCampus");
    expect(text("study", studyMaster, "Pakistan", "France", "destLanguage")).toContain("French test");
  });
});

describe("Work — destination decides the questions", () => {
  const work = { trade: "skilled", subtrade: "electrician", experience: "much" };
  test("UK job: sponsor/salary/B2 MUST; no Wafid/GAMCA medical", () => {
    const got = ids("work", work, "Pakistan", "United Kingdom");
    expect(got).toContain("ukSponsorSalary");
    expect(got).not.toContain("jobMedical");
    const q = text("work", work, "Pakistan", "United Kingdom", "ukSponsorSalary");
    expect(q).toContain("£41,700");
    expect(q).toContain("B2");
  });
  test("Saudi job: Wafid medical + sponsor/profession match; Protector only for Pakistan", () => {
    const pk = ids("work", work, "Pakistan", "Saudi Arabia");
    expect(pk).toContain("jobMedical");
    expect(pk).toContain("gulfSponsor");
    expect(pk).toContain("jobProtector");
    const ind = ids("work", work, "India", "Saudi Arabia");
    expect(ind).toContain("jobMedical");
    expect(ind).not.toContain("jobProtector");
  });
  test("Korea job: EPS-TOPIK MUST; Japan job: SSW Japanese MUST", () => {
    expect(ids("work", work, "Pakistan", "South Korea")).toContain("krEps");
    expect(ids("work", work, "Pakistan", "Japan")).toContain("jpSsw");
    expect(ids("work", work, "Pakistan", "South Korea")).not.toContain("jobMedical");
  });
});

describe("Visit / Hajj — destination and home country decide", () => {
  test("Saudi visit: host/sponsor or eVisa basis MUST", () => {
    const got = ids("visit", { purpose: "family" }, "Pakistan", "Saudi Arabia");
    expect(got).toContain("saVisitHost");
    expect(got).not.toContain("schengenInsurance");
  });
  test("Germany visit: Schengen €30,000 insurance MUST, no Saudi host question", () => {
    const got = ids("visit", { purpose: "holiday" }, "Pakistan", "Germany");
    expect(got).toContain("schengenInsurance");
    expect(got).not.toContain("saVisitHost");
    expect(text("visit", { purpose: "holiday" }, "Pakistan", "Germany", "schengenInsurance"))
      .toContain("€30,000");
  });
  test("Hajj: Pakistan quota route (MoRA/private) vs other nationality quota/Nusuk", () => {
    const pk = ids("hajj", { journey: "hajj" }, "Pakistan", "Saudi Arabia");
    expect(pk).toContain("pkHajjRoute");
    expect(pk).toContain("hajjVaccine");
    const ind = ids("hajj", { journey: "hajj" }, "India", "Saudi Arabia");
    expect(ind).toContain("hajjQuotaRoute");
    expect(ind).not.toContain("pkHajjRoute");
    const umrah = ids("hajj", { journey: "umrah" }, "Pakistan", "Saudi Arabia");
    expect(umrah).toContain("umrahRoute");
    expect(umrah).not.toContain("pkHajjRoute");
  });
  test("Family live in Germany: spouse German A1; UK: sponsor income + English", () => {
    const de = ids("family", { relation: "spouse", goal: "live" }, "Pakistan", "Germany");
    expect(de).toContain("deFamilyGerman");
    const uk = ids("family", { relation: "spouse", goal: "live" }, "Pakistan", "United Kingdom");
    expect(uk).toContain("ukFamilyIncome");
    expect(uk).not.toContain("deFamilyGerman");
  });
});
