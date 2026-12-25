/* Required tests — global check (owner order 25 Dec 2026):
   "Sth ya bi check ho kay Required Test kon kon sy han, like HAT
    test or any others" + "pehle user se poochha jaye unhon ne wo
    test diya hua hai ya nahi" + "ye to just Pakistan ke liye hai
    na" + "globally check karo na".
   Rules:
   - A test is "required" only where our verified catalogue /
     requirement text states it for that exact route, with the
     stated score. Nothing is invented.
   - Programme-dependent tests are "check" (Check official page),
     optional tests are "optional", and "not-required" is shown
     only where the verified text explicitly says no.
   - HAT/USAT and Protector are Pakistan-only: they are never
     asked of, or shown to, a non-Pakistani user. Other users get
     their own national-test question and destination tests.
   - Destination language tests (German TestDaF/DSH/Goethe, French
     DELF/DALF/TCF, Chinese HSK, Korean TOPIK/EPS-TOPIK, Japanese
     JLPT/JFT-Basic, Spanish DELE/SIELE, Italian CILS/CELI, Dutch
     NT2, Portuguese CAPLE, Russian TORFL, Turkish TÖMER) apply
     only when the programme/job is in that language — always
     labelled check-official unless the route text verifies it. */
import type { JobChannel, StudyListing } from "./catalogue";
import { requirementFor } from "./requirements";

export type TestStatus = "required" | "check" | "optional" | "not-required";
export interface RequiredTest {
  id: string;
  name: string;
  status: TestStatus;
  detail: string;
  /** Pakistan-only test/step (HAT, USAT, Protector) — hide for others. */
  pakistanOnly?: boolean;
}

export const TEST_STATUS_LABEL: Record<TestStatus, [string, string, string, string]> = {
  required: ["REQUIRED", "LAZMI", "لازمی", "مطلوب"],
  check: ["CHECK OFFICIAL", "OFFICIAL CHECK KAREIN", "سرکاری چیک کریں", "تحقق رسمياً"],
  optional: ["OPTIONAL / POINTS", "OPTIONAL / POINTS", "اختیاری / پوائنٹس", "اختياري / نقاط"],
  "not-required": ["NOT REQUIRED", "LAZMI NAHI", "لازمی نہیں", "غير مطلوب"],
};
export const testStatusClass = (s: TestStatus): string =>
  s === "required"
    ? "rounded-full bg-[#b3261e] px-2.5 py-1 text-[11px] font-extrabold text-white"
    : s === "check"
      ? "rounded-full bg-[#a67c1f]/20 px-2.5 py-1 text-[11px] font-extrabold text-[var(--amber)]"
      : s === "optional"
        ? "rounded-full bg-[var(--surface2)] px-2.5 py-1 text-[11px] font-extrabold text-[var(--dim)]"
        : "rounded-full bg-[#15803d]/15 px-2.5 py-1 text-[11px] font-extrabold text-[var(--teal)]";

const isPakistan = (nationality?: string) => nationality === "Pakistan";
const knownNonPakistan = (nationality?: string) => !!nationality && nationality !== "Pakistan";

/* Destination language tests, global. Level stated only where a
   checked source states it (Germany TDN 4 / DSH-2 for German-taught
   degrees; France B2 minimum for French-taught programmes; China
   HSK 3 bachelor / HSK 4 master-PhD for Chinese-taught CSC). */
const DESTINATION_LANGUAGE: Record<string, { name: string; detail: string }> = {
  Germany: { name: "German test — TestDaF / DSH / Goethe / telc", detail: "Only for German-taught programmes/jobs: usually TestDaF TDN 4 in all parts or DSH-2 (about C1); Goethe/telc certificates for visa/work levels. English-taught programmes ask an English test instead — check the official programme page." },
  France: { name: "French test — DELF / DALF / TCF / TEF", detail: "Only for French-taught programmes: minimum B2 (DELF B2 / DALF C1, or TCF/TEF at B2+); some programmes ask C1. English-taught programmes ask English proof — check the official programme page." },
  Spain: { name: "Spanish test — DELE / SIELE", detail: "Only for Spanish-taught programmes/jobs; level is set by the programme/employer — check the official page. English-taught programmes ask an English test instead." },
  Italy: { name: "Italian test — CILS / CELI", detail: "Only for Italian-taught programmes/jobs; level is set by the programme/employer — check the official page. English-taught programmes ask an English test instead." },
  Netherlands: { name: "Dutch test — NT2 / Inburgering", detail: "Only for Dutch-taught programmes or where integration rules apply; level is set officially per route — check the official page. English-taught programmes ask an English test instead." },
  Portugal: { name: "Portuguese test — CAPLE (PLE)", detail: "Only for Portuguese-taught programmes/jobs; level is set by the programme/employer — check the official page." },
  Russia: { name: "Russian test — TORFL (ТРКИ)", detail: "Only for Russian-taught programmes; many routes include a preparatory language year — check the official call." },
  China: { name: "Chinese test — HSK", detail: "Only for Chinese-taught programmes: CSC guide states HSK 3 (bachelor/general) and HSK 4 (master/PhD); universities may ask more. English-taught programmes ask IELTS/TOEFL instead — check the university page." },
  "South Korea": { name: "Korean test — TOPIK (study) / EPS-TOPIK (EPS work)", detail: "Korean-taught study and EPS work routes test Korean; English-taught programmes may not. Check the official programme/EPS rules for the exact level." },
  Japan: { name: "Japanese test — JLPT / JFT-Basic", detail: "Japanese-taught study and Specified Skilled Worker routes test Japanese (SSW: JFT-Basic or JLPT N4+, plus a skills test). English-taught programmes ask English proof — check the official page." },
  Turkiye: { name: "Turkish test / course — TÖMER / Yunus Emre", detail: "Turkish-taught programmes need Turkish proof; Türkiye Burslari winners without C1 Turkish take a free 1-year Turkish course. Check the official programme page." },
  Hungary: { name: "Hungarian language proof", detail: "Only for Hungarian-taught programmes; English-taught programmes ask English proof (often B2). Check the exact programme page." },
};

export function destinationLanguageTest(country: string): RequiredTest | null {
  const hit = Object.entries(DESTINATION_LANGUAGE).find(([c]) => country.includes(c));
  if (!hit) return null;
  return { id: `lang-${hit[0]}`, name: hit[1].name, status: "check", detail: hit[1].detail };
}

/** Required tests for one study route, nationality-aware. */
export function studyRequiredTests(s: StudyListing, nationality?: string): RequiredTest[] {
  const r = requirementFor(s);
  const out: RequiredTest[] = [];
  const add = (t: RequiredTest) => {
    if (t.pakistanOnly && knownNonPakistan(nationality)) return;
    if (!out.some((x) => x.id === t.id)) out.push(t);
  };

  /* English test group: IELTS or the accepted alternatives the
     verified requirement text names — never each one separately. */
  if (/^YES/i.test(r.ieltsAnswer) || s.ielts === "Required") {
    add({ id: "english", name: "English test — IELTS or accepted alternative", status: "required",
      detail: `${r.ieltsOverall}; each module: ${r.ieltsEachModule} Alternatives: ${r.alternatives}` });
  } else if (/^NO\b/i.test(r.ieltsAnswer)) {
    add({ id: "english", name: "IELTS for this route itself", status: "not-required",
      detail: `${r.ieltsAnswer} Minimum where a programme asks: ${r.ieltsOverall}` });
  } else {
    add({ id: "english", name: "English test — IELTS / TOEFL / PTE / Duolingo", status: "check",
      detail: `${r.ieltsAnswer} ${r.ieltsOverall} Alternatives: ${r.alternatives}` });
  }

  const other = r.otherTests;
  const elig = s.eligibility;

  /* Pakistan-only HEC tests — only ever for Pakistani users. */
  if (s.id === "csc-china-hec") {
    add({ id: "hat-usat", name: "HEC test — USAT (Bachelor) / HAT (Master/PhD) [Pakistan only]", status: "required", pakistanOnly: true,
      detail: "Minimum 50/100 is mandatory on the HEC route — without it the application is not considered. Valid scores for 2027-28: USAT 6 Jan–25 Oct 2026, HAT 6 Jan 2025–25 Oct 2026, or the 13 Dec 2026 test (official HEC eligibility page, checked 24 Dec 2026). HAT validity 2 years, USAT 1 year." });
    add({ id: "csca", name: "CSCA score report (Bachelor applicants)", status: "required",
      detail: "China Scholastic Competency Assessment score report is required for Bachelor applicants — subjects depend on the major; check the official CSC/university page." });
  }
  if (s.id === "stipendium-hungaricum") {
    if (isPakistan(nationality)) {
      add({ id: "hat-usat", name: "HEC test — HAT / USAT [Pakistan only]", status: "check", pakistanOnly: true,
        detail: "Pakistan applies through HEC as sending partner. The previous HEC cycle required HAT/USAT minimum 50% (HAT validity 2 years, USAT 1 year); the HEC 2027/28 test rule is not yet confirmed — check scholarship.hec.gov.pk before applying and keep a valid score ready." });
    } else if (knownNonPakistan(nationality)) {
      add({ id: "national-test", name: "Your country's sending-partner test", status: "check",
        detail: "Each sending partner country may set its own test/criteria for nomination — check your own country's official Stipendium partner page. (Pakistan's HAT/USAT does not apply to you.)" });
    }
  }
  if (/GRE 300\+ or HAT 60%/i.test(elig)) {
    add({ id: "gre-hat", name: "GRE 300+ or HAT 60%+ (Category I)", status: "required", pakistanOnly: true,
      detail: "Stated in this route's eligibility (HEC US-Pakistan Knowledge Corridor). Confirm the current category rules on the official HEC page." });
  }
  if (/MDCAT/i.test(`${elig} ${other}`) && isPakistan(nationality)) {
    add({ id: "mdcat", name: "MDCAT [Pakistan only]", status: "check", pakistanOnly: true,
      detail: "Medical admission abroad may need a passed MDCAT as per PMDC — check the official HEC/PMDC rule for this route." });
  }

  /* GRE / GMAT / SAT / entrance — only as the verified text states. */
  if (/GRE General: minimum 145/i.test(other)) {
    add({ id: "gre", name: "GRE General", status: "required",
      detail: "Minimum 145 Verbal AND 145 Quantitative, taken before the deadline (official USEFP FAQ). TOEFL is taken only by selected candidates later; no IELTS at application." });
  } else if (/GRE optional/i.test(other)) {
    add({ id: "gre", name: "GRE", status: "optional", detail: other });
  } else if (/GRE required for some|GRE\/GMAT required or optional/i.test(other)) {
    add({ id: "gre-gmat", name: "GRE / GMAT (some programmes/projects)", status: "check", detail: other });
  } else if (/GRE\/GMAT\/SAT if/i.test(other)) {
    add({ id: "gre-gmat-sat", name: "GRE / GMAT / SAT (only if your programme asks)", status: "check", detail: other });
  } else if (/GMAT for PhD/i.test(other)) {
    add({ id: "gmat", name: "GMAT (PhD Business Administration)", status: "check", detail: other });
  } else if (/^No GRE/i.test(other)) {
    add({ id: "gre", name: "GRE", status: "not-required", detail: other });
  } else if (!r.verified) {
    add({ id: "aptitude", name: "GRE / GMAT / SAT / entrance test", status: "check",
      detail: "Not stated in our verified catalogue for this route — check the official call/programme page before booking any test. Do not pay for a test an agent names." });
  }
  if (/SAT superscore|SAT route/i.test(`${s.funding} ${elig}`)) {
    add({ id: "sat", name: "SAT (freshman route)", status: "check",
      detail: "Freshman admission/scholarship may use SAT (official page mentions SAT superscore above 1500 for a 10% scholarship — a discount, not fully funded); a without-SAT route may exist — check the official page." });
  }
  if (/entrance exam\/interview on many/i.test(other)) {
    add({ id: "entrance", name: "University entrance exam / interview", status: "check", detail: other });
  }
  if (/Embassy written examinations/i.test(other)) {
    add({ id: "entrance", name: "Embassy written examinations + interview", status: "required",
      detail: "Embassy-recommendation route: written examinations (subjects by category) + interview decide selection — there is no IELTS prerequisite on that route. Check your category rules officially." });
  }
  if (/written test|test & interview|test\/interview/i.test(`${s.deadlineNote} ${elig}`) && s.id.startsWith("mext")) {
    add({ id: "entrance", name: "Written test + interview (shortlisted only)", status: "check",
      detail: "Only shortlisted candidates are contacted for the written test/interview (official Embassy of Japan in Pakistan page). No application fee — never pay an agent." });
  }

  /* Destination-language specifics already verified in route text. */
  if (s.id === "csc-china-hec" || s.id === "csc-china-type-b") {
    add({ id: "lang-China", name: "Chinese test — HSK (Chinese-taught only)", status: "check",
      detail: "Chinese-taught Master/PhD typically HSK 4, Bachelor HSK 3 / language year; English-taught programmes ask IELTS/TOEFL or a university English certificate instead — the chosen university decides." });
  }
  if (/TOPIK/i.test(other)) {
    add({ id: "lang-South Korea", name: "Korean test — TOPIK", status: "optional", detail: other });
  }
  if (/JLPT/i.test(`${other} ${r.alternatives}`)) {
    add({ id: "lang-Japan", name: "Japanese test — JLPT (Japanese route)", status: "check",
      detail: "University-recommendation route accepts CEFR B2 English proof (IELTS 5.5+ example) or JLPT N2+ for the Japanese route — your university is final." });
  }
  if (/TestDaF|DSH/i.test(r.alternatives)) {
    add({ id: "lang-Germany", name: "German test — TestDaF / DSH (German-taught only)", status: "check",
      detail: "German-taught courses: German B1 at application, DSH 2 / TestDaF 4 before start (verified EPOS example). English-taught courses ask IELTS/TOEFL instead." });
  }
  if (/DELF/i.test(`${other} ${r.alternatives}`)) {
    add({ id: "lang-France", name: "French test — DELF (French-taught only)", status: "check",
      detail: "Language certificate only if your chosen programme requires it (e.g. DELF for French programmes, TOEFL for English programmes) — check your programme." });
  }
  if (/Turkish course/i.test(other)) {
    add({ id: "lang-Turkiye", name: "Turkish language course (after selection)", status: "check", detail: other });
  }
  if (/Arabic proficiency/i.test(r.alternatives)) {
    add({ id: "arabic", name: "Arabic proficiency (some tracks)", status: "check", detail: r.alternatives });
  }
  /* Generic destination-language check where no specific one above. */
  const destLang = destinationLanguageTest(s.country);
  if (destLang) add(destLang);

  /* Medical examination where the verified documents name one. */
  const medDoc = r.documents.find((d) => /medical|health certificate|physical examination/i.test(d));
  if (medDoc) {
    add({ id: "medical", name: "Medical examination / health certificate", status: "check",
      detail: `${medDoc}. Do it only at the stage/centre the official call names — never buy a report.` });
  }

  const rank: Record<TestStatus, number> = { required: 0, check: 1, optional: 2, "not-required": 3 };
  return out.sort((a, b) => rank[a.status] - rank[b.status]).slice(0, 6);
}

/** Required tests/steps for one job channel, nationality-aware. */
export function jobRequiredTests(j: JobChannel, nationality?: string): RequiredTest[] {
  const out: RequiredTest[] = [];
  const add = (t: RequiredTest) => {
    if (t.pakistanOnly && knownNonPakistan(nationality)) return;
    if (!out.some((x) => x.id === t.id)) out.push(t);
  };
  const text = `${j.id} ${j.title} ${j.how.join(" ")} ${j.documents ?? ""} ${j.whoCanApply ?? ""} ${j.sponsorship ?? ""}`;
  const gulf = j.countries.some((c) => ["Saudi Arabia", "United Arab Emirates", "Qatar", "Bahrain", "Oman", "Kuwait"].includes(c));

  if (/EPS-TOPIK/i.test(text)) {
    add({ id: "eps-topik", name: "EPS-TOPIK Korean language test", status: "required",
      detail: "Korea EPS (government-to-government): pass EPS-TOPIK, then the trade skills test, then medical/police/documents. Passing puts you in the job-seeker pool — it never guarantees a job, and nobody may sell you an EPS seat." });
    add({ id: "skills", name: "Trade skills test", status: "required", detail: "EPS skills test for your trade, after EPS-TOPIK — official OEC/EPS channel only." });
  }
  if (/JFT-Basic|JLPT/i.test(text)) {
    add({ id: "japanese", name: "Japanese test — JFT-Basic or JLPT N4+", status: "required",
      detail: "Japan Specified Skilled Worker: Japanese test (JFT-Basic or JLPT N4 or higher; nursing care has an extra Japanese test) plus a skills test for the field — check the official SSW rules for your field." });
    add({ id: "skills", name: "Field skills test", status: "required", detail: "Specified Skilled Worker skills test for your field of work, with the Japanese test above." });
  }
  if (j.id === "germany-chancenkarte") {
    add({ id: "german-english", name: "German A1 or English B2", status: "required",
      detail: "Chancenkarte minimum language: German A1 or English B2, plus qualification recognition / points — check Make it in Germany officially." });
  }
  if (j.id === "germany-ausbildung") {
    add({ id: "german", name: "German language — usually B1", status: "check",
      detail: "Ausbildung usually requires German B1 and a real training contract — verify current rules on official pages before paying for any course/contract." });
  }
  if (j.countries.includes("United Kingdom") && /english/i.test(text)) {
    add({ id: "selt", name: "English test — approved SELT (IELTS for UKVI / PTE UKVI etc.)", status: "required",
      detail: "UK work routes prove English with an approved Secure English Language Test at an approved centre (Skilled Worker/Health and Care: B2 in all four skills for new applications) or an accepted degree/regulator assessment — check GOV.UK before booking; a normal IELTS may not count." });
  }
  if (/TB certificate/i.test(text)) {
    add({ id: "tb", name: "TB medical certificate (where required)", status: "check",
      detail: "Tuberculosis certificate from an approved clinic where GOV.UK requires it for your country of residence — check the official list." });
  }
  if (gulf) {
    add({ id: "gamca", name: "Gulf medical — Wafid (GAMCA) examination", status: "check",
      detail: "Gulf work/residence visas normally need a medical at an approved Wafid (formerly GAMCA) centre at the stage your employer/visa authority names (Qatar/UAE process differs). Book only through the official channel after a real offer — never buy a fit report." });
  }
  if (isPakistan(nationality) && /beoe|oec/i.test(text)) {
    add({ id: "protector", name: "Protector registration [Pakistan only]", status: "check", pakistanOnly: true,
      detail: "After visa + signed contract: register at the Protector of Emigrants office (medical fitness where required, insurance, government fees by challan only) before travel. This is a Pakistan step — it does not apply to other nationalities." });
  }
  if (j.trades.some((t) => /Nurse|Doctor/i.test(t)) && /registration|licence|license|professional/i.test(text)) {
    add({ id: "professional", name: "Professional registration / licence exam", status: "check",
      detail: "Doctors/nurses must register with the destination regulator; regulators may accept IELTS/OET and set their own exams — check the regulator's official page for your qualification." });
  }
  if (j.trades.includes("Driver")) {
    add({ id: "driving", name: "Driving licence / driving test", status: "check",
      detail: "Driver jobs need the destination's licence category; many countries require a local driving test/conversion even with a home licence — check the official transport authority and the job advert." });
  }
  if (/skills test/i.test(text) && !out.some((x) => x.id === "skills")) {
    add({ id: "skills", name: "Trade / skills test", status: "check",
      detail: "This channel names a skills test for your field — take it only through the official programme/employer, never pay for a pass." });
  }
  const rank: Record<TestStatus, number> = { required: 0, check: 1, optional: 2, "not-required": 3 };
  return out.sort((a, b) => rank[a.status] - rank[b.status]).slice(0, 6);
}

/** One-line summary for compare tables / chips. */
export function requiredTestsSummary(tests: RequiredTest[]): string {
  if (!tests.length) return "Check official page";
  return tests.map((t) => `${t.name.split("—")[0]?.trim()} (${t.status === "required" ? "required" : t.status === "check" ? "check official" : t.status})`).join("; ");
}
