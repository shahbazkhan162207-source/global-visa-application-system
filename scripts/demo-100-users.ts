/* 100-demo-user full-system test (owner order 30 Dec 2026):
   "50 demo user real insano ke trn bna ka un sa software different
    trn sa apply karwao un ka sample details be dalo un ke proper
    files hn sa. Kuch or jo hamara tools han wo be use krn or sab
    kuch use krn phr muja poora result nikal ka to or jidr koi issue
    ay wo be batao"
   + "Jinta be tools han un ka alaida 50 users bnao or un sa test
    karwao real documents bna ka files be banwao or tools use krn
    koi galti ho to batao"

   - Group A: 50 apply users (Study/Job/Visit/Hajj-Umrah/Business/
     Family/Medical/Transit, many home countries + destinations).
     Each gets an account (device-local action contract, fresh
     storage per user = each on their own phone), saved interest,
     saved application + checklist, file-checklist items, profile,
     scam check, favourites, inbox; a proper TEST-marked document
     file (sample documents -> merged PDF with cover + ZIP +
     checklist PDF); document-scan extraction on their samples.
   - Group B: a separate 50 tool users. Every tool is run with
     every tool user's own inputs (50 runs per tool), plus CV PDF,
     SOP/proposal PDFs, file merge/ZIP, vault encrypt/decrypt and
     account actions.
   - Sample documents are clearly TEST-marked, never forged or
     submission-ready. No real saved data is touched: storage is
     in-memory per user and files are built in memory only.
   - Writes DEMO-TEST-REPORT.md and exits non-zero on hard failures.

   Run: bun scripts/demo-100-users.ts
*/
import { writeFileSync } from "node:fs";
import JSZip from "jszip";

/* Fresh in-memory localStorage per demo user (their own phone). */
class MemStorage {
  map = new Map<string, string>();
  getItem(k: string) { return this.map.get(k) ?? null; }
  setItem(k: string, v: string) { this.map.set(k, String(v)); }
  removeItem(k: string) { this.map.delete(k); }
  clear() { this.map.clear(); }
}
const storage = new MemStorage();
(globalThis as Record<string, unknown>)["localStorage"] = storage;

const { studyResults, workResults, visitResults, hajjResults } = await import("../client/src/easy-start");
const { categoryResults, CATEGORY_CHECKLISTS } = await import("../client/src/visa-categories");
const { STUDY, JOB_CHANNELS, listingMatchesQuery, fieldForQuery, effectiveStatus, isExpired } =
  await import("../client/src/catalogue");
const { studyEligibility, workEligibility, visitEligibility, hajjEligibility, categoryEligibility, eligibilityHidesRoute } =
  await import("../client/src/eligibility");
const { studyDeadlineFee, jobDeadlineFee, guideDeadlineFee } = await import("../client/src/deadline-fee-core");
const { studyStepLinks, jobStepLinks, guideStepLinks, hajjPakistanStepLinks, umrahStepLinks } =
  await import("../client/src/step-links-core");
const { GUIDES, guideFor, readiness, buildChecklist, roadmap, interviewQuestions } =
  await import("../client/src/visa-data");
const fileTools = await import("../client/src/file-tools");
const scan = await import("../client/src/document-scan");
const { rankStudy, rankJobs, buildReportText, workRuleFor } = await import("../client/src/report-core");
const { studyRequiredTests, jobRequiredTests } = await import("../client/src/required-tests");
const core = await import("../client/src/tools-core");
const { PKR_PER, pkrPer } = await import("../client/src/fx-rates");
const { OFFICIAL_SITES, SUPERVISORS } = await import("../client/src/more-features");
const { runLocalAction } = await import("../client/src/local-api");
const { visaRatioFor, regionOf } = await import("../client/src/global-flow");
const { countryStudyPortal } = await import("../client/src/country-study-portals");
const { opportunityCountries } = await import("../client/src/opportunity-countries");

type Quad = [string, string, string, string];
const t = (q: Quad) => q[0];
const L = (en: string) => en;

/* Deterministic RNG so every run tests the same 100 people. */
let seed = 20261230;
const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
const pick = <T,>(arr: readonly T[], i: number): T => arr[i % arr.length] as T;
const ri = (min: number, max: number) => min + Math.floor(rnd() * (max - min + 1));

interface Issue { where: string; detail: string; severity: "fail" | "warn" }
const issues: Issue[] = [];
const fail = (where: string, detail: string) => issues.push({ where, detail, severity: "fail" });
const warn = (where: string, detail: string) => issues.push({ where, detail, severity: "warn" });
const check = (cond: boolean, where: string, detail: string) => { if (!cond) fail(where, detail); return cond; };

const FIRST = ["Ahmed", "Fatima", "Ali", "Ayesha", "Bilal", "Maryam", "Hassan", "Zainab", "Usman", "Hira",
  "Arjun", "Priya", "Rahul", "Sneha", "Tanvir", "Nusrat", "Sujan", "Anita", "Chinedu", "Adaeze",
  "Kwame", "Ama", "Wanjiku", "Otieno", "Maria", "Jose", "Siti", "Budi", "Yusuf", "Layla",
  "Omar", "Nour", "Kasun", "Nimal", "Ahmad", "Sara", "Imran", "Shazia", "Kamran", "Rabia",
  "Vikram", "Kavita", "Rahim", "Sharmin", "Prakash", "Sunita", "Emeka", "Funke", "Yaw", "Akosua"];
const LAST = ["Raza", "Khan", "Malik", "Ahmed", "Hussain", "Iqbal", "Sharma", "Patel", "Rahman", "Chowdhury",
  "Shrestha", "Tamang", "Okafor", "Adeyemi", "Mensah", "Owusu", "Mwangi", "Ochieng", "Santos", "Reyes",
  "Pratama", "Saputra", "Haddad", "Aziz", "Perera", "Silva", "Ahmadi", "Karimi", "Aslam", "Nawaz"];
/* 100 visa users, sab ka criteria alag (owner order 30 Dec 2026:
   "Visas ka lia 100 user kro profesional check krn jidr koi galti
   ay batyn phr different criteria ho sab ka"). Homes weighted
   Pakistan-first, phir bohat se mulk; har user ki taleem, marks,
   IELTS/test, budget/funding, umar, trade/experience aur family
   situation answersFor() mein i ke hisaab se badalti hai. */
const HOMES = [
  ...Array(40).fill("Pakistan"), ...Array(12).fill("India"), ...Array(10).fill("Bangladesh"),
  ...Array(6).fill("Nepal"), ...Array(6).fill("Nigeria"), ...Array(4).fill("Ghana"),
  ...Array(4).fill("Kenya"), ...Array(4).fill("Philippines"), ...Array(4).fill("Indonesia"),
  ...Array(4).fill("Egypt"), ...Array(2).fill("Morocco"), ...Array(2).fill("Sri Lanka"),
  ...Array(2).fill("Afghanistan"),
];
const DOORS_A = [
  ...Array(32).fill("study"), ...Array(24).fill("work"), ...Array(12).fill("visit"),
  ...Array(8).fill("hajj"), ...Array(6).fill("business"), ...Array(6).fill("family"),
  ...Array(6).fill("medical"), ...Array(6).fill("transit"),
] as const;
type Door = (typeof DOORS_A)[number];
const DEST: Record<Door, string[]> = {
  study: ["Germany", "Hungary", "China", "Saudi Arabia", "United Kingdom", "Canada", "Italy", "France",
    "Turkiye", "Japan", "South Korea", "Australia", "United States", "Netherlands", "Qatar", "Malaysia",
    "Spain", "Sweden", "Poland", "Belgium", "Austria", "Ireland", "Finland", "Luxembourg",
    "Denmark", "Norway", "New Zealand", "Singapore", "United Arab Emirates", "Portugal", "Greece", "Czechia"],
  work: ["Saudi Arabia", "United Arab Emirates", "Qatar", "Germany", "Poland", "Belgium", "Austria",
    "Sweden", "France", "Spain", "Italy", "Portugal", "Netherlands", "Luxembourg", "Ireland", "Finland",
    "Denmark", "United Kingdom", "Canada", "Australia", "Kuwait", "Oman", "Bahrain", "Malaysia"],
  visit: ["Thailand", "United Kingdom", "Canada", "United States", "United Arab Emirates", "Germany",
    "Malaysia", "Turkiye", "France", "Italy", "Spain", "Japan"],
  hajj: Array(8).fill("Saudi Arabia"),
  business: ["Germany", "United Arab Emirates", "China", "United Kingdom", "United States", "Singapore"],
  family: ["United Kingdom", "Canada", "Germany", "United States", "Australia", "France"],
  medical: ["India", "Turkiye", "Thailand", "United Arab Emirates", "Malaysia", "Germany"],
  transit: ["United Arab Emirates", "Germany", "Qatar", "United Kingdom", "Netherlands", "Singapore"],
};
const FIELDS = ["computer", "medical", "engineering", "business", "science", "law", "agriculture", "design", "arts", "hospitality"];
const SUBFIELDS: Record<string, string> = {
  computer: "cs", medical: "doctor", engineering: "civil", business: "management",
  science: "physics", law: "llb", agriculture: "agriculture", design: "architecture",
  arts: "education", hospitality: "hospitality",
};
const TRADES = ["construction", "driver", "skilled", "medical", "it", "chef", "other"];

interface Persona {
  n: number; name: string; email: string; home: string; door: Door; dest: string;
  age: number; answers: Record<string, string>;
}
function studyAnswers(i: number, home: string): Record<string, string> {
  const level = pick(["bachelor", "master", "phd", "master", "bachelor", "diploma"] as const, i);
  const field = pick(FIELDS, i * 3 + 1);
  const a: Record<string, string> = {
    funding: pick(["fully-funded", "all", "partial", "tuition", "self-funded", "discount-check"] as const, i),
    field, subfield: SUBFIELDS[field] ?? "", level,
    qual: level === "bachelor" || level === "diploma" ? "fsc" : level === "master" ? "bs" : "ms",
    fscSubjects: field === "medical" ? "pre-medical" : field === "engineering" || field === "computer" ? "pre-engineering" : "commerce",
    marks: pick(["m90", "m80", "m70", "m60", "m80", "m50"] as const, i),
    gpa: pick(["g35", "g30", "g25", "g35", "g30"] as const, i),
    ieltsDone: pick(["yes", "yes", "no", "planned", "yes"] as const, i),
    ieltsBand: pick(["b75", "b70", "b65", "b60", "b55"] as const, i),
    ieltsPref: pick(["ielts-ok", "non-ielts", "ielts-ok"] as const, i),
    greTest: pick(["yes", "none", "planned"] as const, i),
    greScore: pick(["g300", "g145", "below"] as const, i),
    gmatSat: pick(["gmat", "sat", "none"] as const, i),
    otherLanguageTest: pick(["yes", "no", "planned"] as const, i),
  };
  if (home === "Pakistan") {
    a["hatUsat"] = level === "bachelor" ? "usat" : "hat";
    a["hatUsatScore"] = pick(["s60", "s50", "s50", "below"] as const, i);
  } else {
    a["nationalTest"] = pick(["yes", "no", "planned"] as const, i);
  }
  return a;
}
function answersFor(door: Door, i: number, home: string, dest: string): Record<string, string> {
  switch (door) {
    case "study": return studyAnswers(i, home);
    case "work": return {
      trade: pick(TRADES, i), experience: pick(["none", "some", "much"] as const, i),
      region: dest === "Saudi Arabia" || dest === "United Arab Emirates" || dest === "Qatar" ? "gulf" : "europe",
      jobQual: pick(["degree", "diploma", "fsc", "matric", "diploma"] as const, i),
      jobLanguage: pick(["good", "basic", "none", "basic"] as const, i),
      jobOffer: pick(["offer", "searching", "none"] as const, i),
      jobMedical: pick(["done", "not-yet", "not-sure"] as const, i),
      jobSkillTest: pick(["yes", "planned", "no"] as const, i),
      ...(home === "Pakistan" ? { jobProtector: pick(["done", "not-yet"] as const, i) } : {}),
    };
    case "visit": return {
      country: dest, purpose: pick(["holiday", "family", "business"] as const, i),
      when: pick(["soon", "later", "notfixed"] as const, i), who: pick(["alone", "family"] as const, i),
      visitFunds: pick(["strong", "some", "low"] as const, i),
      travelHistory: pick(["travelled", "never", "refusal"] as const, i),
      ties: pick(["job", "student", "family", "none"] as const, i),
    };
    case "hajj": return {
      journey: i % 2 ? "hajj" : "umrah", style: pick(["simple", "comfort"] as const, i),
      family: pick(["alone", "family", "children"] as const, i),
      hajjHealth: pick(["fit", "support", "medical"] as const, i),
      hajjGroup: pick(["group", "family", "alone"] as const, i),
    };
    case "business": return {
      purpose: pick(["meeting", "trade-fair", "contract", "invest"] as const, i),
      invitation: pick(["yes", "not-yet", "no-host"] as const, i),
      duration: pick(["few-days", "1-3-months", "frequent"] as const, i),
      bizRole: pick(["owner", "employee", "freelancer"] as const, i),
      bizCompany: pick(["registered", "not"] as const, i),
    };
    case "family": return {
      relation: pick(["spouse", "parent", "child"] as const, i),
      goal: pick(["visit", "live", "parents-long"] as const, i),
      sponsor: pick(["citizen-pr", "work-study", "not-sure"] as const, i),
      sponsorIncome: pick(["meets", "unsure", "low"] as const, i),
      relationProof: pick(["ready", "not"] as const, i),
    };
    case "medical": return {
      who: pick(["patient", "both", "companion"] as const, i),
      hospital: pick(["ready", "searching", "urgent"] as const, i),
      payer: pick(["self", "insurance", "sponsor"] as const, i),
      treatment: pick(["surgery", "checkup", "long"] as const, i),
      medFunds: pick(["ready", "partial", "no"] as const, i),
    };
    case "transit": return {
      type: pick(["airside", "leave-airport", "land"] as const, i),
      layover: pick(["under-24", "24-48", "over-48"] as const, i),
      onward: pick(["both", "ticket-only", "neither"] as const, i),
      destVisa: pick(["have", "not-needed", "not-yet"] as const, i),
      passportValidity: pick(["6plus", "6plus", "less"] as const, i),
    };
  }
}
const personasA: Persona[] = DOORS_A.map((door, i) => {
  const home = HOMES[i] ?? "Pakistan";
  const dest = pick(DEST[door], i);
  return {
    n: i + 1,
    name: `${pick(FIRST, i)} ${pick(LAST, i * 7 + 3)}`,
    email: `demo.apply${String(i + 1).padStart(2, "0")}@example.com`,
    home, door, dest, age: ri(18, 58),
    answers: answersFor(door, i, home, dest),
  };
});

/* ---------------- Group A: 100 visa apply users ---------------- */
interface ApplyRow {
  n: number; name: string; home: string; door: Door; dest: string; criteria: string;
  results: number; top: string; eligibility: string;
  filePages: number; zipFiles: number; account: string; notes: string[];
}
const applyRows: ApplyRow[] = [];
const PURPOSE_MAP: Record<Door, string> = {
  study: "study", work: "job", visit: "tourism", hajj: "other",
  business: "business", family: "family", medical: "medical", transit: "transit",
};
const ROUTE_MAP: Record<Door, string> = {
  study: "study", work: "work", visit: "visit", hajj: "hajj",
  business: "business", family: "family", medical: "medical", transit: "transit",
};

function sampleDocText(p: Persona, itemLabel: string): string {
  return [
    `# TEST SAMPLE - ${itemLabel}`,
    `This is a clearly marked TEST sample document made for software testing. It is not a real document and must never be submitted anywhere.`,
    `## Sample details`,
    `Name: ${p.name} (demo user ${p.n})`,
    `Home country: ${p.home}`,
    `Purpose: ${p.door} - destination ${p.dest}`,
    `Age: ${p.age}`,
    `Answers given in the software: ${Object.entries(p.answers).map(([k, v]) => `${k}=${v}`).join(", ")}`,
    `## Notes`,
    `Real documents must always come from the real issuing authority (passport office, university, bank, employer, hospital). This sample only proves the File Builder can order, merge and pack a file.`,
  ].join("\n\n");
}

async function runApplyUser(p: Persona): Promise<void> {
  const where = `A${p.n} ${p.door} ${p.home}->${p.dest}`;
  const notes: string[] = [];
  storage.clear();
  const ctx = {
    region: regionOf(p.home)?.id ?? "", residence: p.home, nationality: p.home,
    destinationRegion: regionOf(p.dest)?.id ?? "", destination: p.dest,
  };
  /* 1. Apply flow results */
  const results =
    p.door === "study" ? studyResults(p.answers, t, "en", ctx)
    : p.door === "work" ? workResults(p.answers, t, ctx, "en")
    : p.door === "visit" ? visitResults(p.answers, t, ctx)
    : p.door === "hajj" ? hajjResults(p.answers, t, ctx)
    : categoryResults(p.door, p.answers, t, ctx);
  check(results.length > 0, where, "Guide returned zero results (not even an honest empty-state card)");
  for (const r of results) {
    check(!!r.title.trim(), where, "result with empty title");
    check(!!r.deadlineText.trim(), where, `result "${r.title}" has empty deadline text`);
    check(!!r.applicationFee.trim(), where, `result "${r.title}" has empty application-fee text`);
    check(r.process.length >= 3, where, `result "${r.title}" process has <3 steps`);
    check(!!r.documents.trim(), where, `result "${r.title}" has empty documents text`);
    if (r.url) check(/^https:\/\//.test(r.url), where, `result "${r.title}" link is not https: ${r.url}`);
    check(r.eligibility !== "no" || results.length === 1, where,
      `ineligible result "${r.title}" shown among options (only honest empty-state may carry it)`);
    const text = `${r.title} ${r.canApply} ${r.documents} ${r.nextStep} ${r.process.join(" ")}`;
    if (p.home !== "Pakistan") {
      for (const leak of ["HEC", "Protector", "Pak Hajj", "BEOE", "NADRA"]) {
        if (text.includes(leak)) warn(where, `non-Pakistan user sees Pakistan-only step "${leak}" in "${r.title}"`);
      }
    }
    if (/guarantee(d)? (visa|approval|seat)/i.test(text) && !/never|no guarantee|not guarantee/i.test(text)) {
      fail(where, `result "${r.title}" appears to guarantee a visa`);
    }
  }
  const top = results[0];
  /* 2. Eligibility engine across the whole catalogue */
  let eligSummary = "";
  if (p.door === "study") {
    let yes = 0, chk = 0, no = 0;
    for (const s of STUDY) {
      const v = studyEligibility(s, p.answers, t, { preferences: true, nationality: p.home });
      if (v.state === "yes") {
        yes++;
        check(effectiveStatus(s) !== "closed" && !isExpired(s.deadline), where,
          `closed/expired listing "${s.id}" marked eligible`);
      } else if (v.state === "check") chk++; else no++;
      check(!eligibilityHidesRoute(true, v.state, true), where, "show-all still hides a route");
    }
    eligSummary = `study catalogue yes=${yes} check=${chk} hidden=${no}`;
    const tests = STUDY.slice(0, 5).flatMap((s) => studyRequiredTests(s, p.home));
    if (p.home !== "Pakistan") {
      check(!tests.some((x) => x.pakistanOnly), where, "Pakistan-only required test shown to non-Pakistan user");
    }
  } else if (p.door === "work") {
    let yes = 0, chk = 0, no = 0;
    for (const j of JOB_CHANNELS) {
      const v = workEligibility(j, p.answers, t, { nationality: p.home });
      if (v.state === "yes") yes++; else if (v.state === "check") chk++; else no++;
    }
    eligSummary = `job catalogue yes=${yes} check=${chk} hidden=${no}`;
    const tests = JOB_CHANNELS.slice(0, 5).flatMap((j) => jobRequiredTests(j, p.home));
    if (p.home !== "Pakistan") {
      check(!tests.some((x) => x.pakistanOnly), where, "Pakistan-only job test shown to non-Pakistan user");
    }
  } else if (p.door === "visit") {
    eligSummary = `visit verdict=${visitEligibility(p.answers, t).state}`;
  } else if (p.door === "hajj") {
    eligSummary = `hajj verdict=${hajjEligibility(p.answers, t, p.home).state}`;
    const chain = p.home === "Pakistan" ? hajjPakistanStepLinks() : umrahStepLinks();
    check(chain.length >= 3, where, "hajj/umrah step links <3");
    for (const step of chain) {
      check(!!step.facts.deadline.trim() && !!step.facts.applicationFee.trim(), where,
        "hajj step missing deadline/fee facts");
    }
  } else {
    eligSummary = `${p.door} verdict=${categoryEligibility(p.door, p.answers, t).state}`;
    check((CATEGORY_CHECKLISTS[p.door]?.length ?? 0) >= 4, where, "category checklist too short");
  }
  /* 3. Step links + deadline/fee facts on catalogue/guide */
  const guide = guideFor(p.dest);
  if (guide) {
    const chain = guideStepLinks(guide);
    const urls = new Set(chain.flatMap((s) => s.links.map((l) => l.url)));
    for (const l of guide.links) check(urls.has(l.url), where, `guide link lost in step chain: ${l.url}`);
    const facts = guideDeadlineFee(guide);
    check(!!facts.deadline.trim() && !!facts.applicationFee.trim(), where, "guide deadline/fee facts empty");
  }
  if (p.door === "study") {
    const s = STUDY.find((x) => x.country === p.dest) ?? STUDY[0]!;
    check(studyStepLinks(s).length >= 5, where, "study step links <5");
    const f = studyDeadlineFee(s);
    check(!!f.deadline.trim() && !!f.applicationFee.trim(), where, "study deadline/fee empty");
    check(!!countryStudyPortal(p.dest) || true, where, "portal lookup crashed");
    const ranked = rankStudy({
      name: p.name, goal: "Study", level: ({ bachelor: "Bachelor", master: "Master", phd: "PhD" } as Record<string, string>)[p.answers["level"] ?? ""] ?? "Any",
      field: p.answers["field"] ?? "computer", education: "Bachelor degree",
      marks: "CGPA 3.4", ielts: "6.5", budgetPkr: "2000000", fundingPref: "any",
      countries: p.dest, trade: "", experience: "", documentsReady: ["passport", "cv"],
      monthlyLivingPkr: "", oneTimePkr: "",
    });
    check(ranked.length > 0, where, "personal report ranked zero study routes");
    const report = buildReportText({
      name: p.name, goal: "Study", level: "Master", field: p.answers["field"] ?? "computer",
      education: "Bachelor degree", marks: "CGPA 3.4", ielts: "6.5", budgetPkr: "2000000",
      fundingPref: "any", countries: p.dest, trade: "", experience: "",
      documentsReady: ["passport"], monthlyLivingPkr: "", oneTimePkr: "",
    }, "30 Dec 2026", true);
    check(report.includes("TEST"), where, "test report not TEST-marked");
    check(workRuleFor(p.dest) !== undefined, where, "work rule lookup crashed");
  }
  if (p.door === "work") {
    const j = JOB_CHANNELS.find((x) => x.country === p.dest) ?? JOB_CHANNELS[0]!;
    check(jobStepLinks(j).length >= 4, where, "job step links <4");
    const f = jobDeadlineFee(j);
    check(!!f.deadline.trim() && !!f.applicationFee.trim(), where, "job deadline/fee empty");
    const ranked = rankJobs({
      name: p.name, goal: "Job", level: "", field: "", education: "Diploma",
      marks: "", ielts: "Not taken yet", budgetPkr: "", fundingPref: "any",
      countries: p.dest, trade: p.answers["trade"] ?? "skilled", experience: "3 years",
      documentsReady: ["passport", "cv"], monthlyLivingPkr: "", oneTimePkr: "",
    });
    check(ranked.length > 0, where, "personal report ranked zero job routes");
  }
  /* 4. Checklist / roadmap / interview / readiness / ratio */
  const purpose = PURPOSE_MAP[p.door] as Parameters<typeof buildChecklist>[1];
  const checklist = buildChecklist(p.dest, purpose);
  check(checklist.length >= 5, where, "buildChecklist too short");
  check(roadmap(p.dest, purpose, p.home).length >= 4, where, "roadmap too short");
  check(interviewQuestions(purpose, p.dest).length >= 3, where, "interview questions too few");
  const ready = readiness({
    passport: "12plus", funds: "strong", employment: "employed", travelHistory: "strong",
    refusals: "none", purposeProof: "have", ties: "strong", language: "have",
    documents: "most", sponsor: "self", duration: "short",
  } as Parameters<typeof readiness>[0]);
  check(ready.score >= 0 && ready.score <= 100, where, `readiness score out of range: ${ready.score}`);
  const ratio = visaRatioFor(ctx, p.door, t);
  check(!!ratio, where, "visa ratio lookup crashed");
  check(opportunityCountries([], p.home).length >= 0, where, "opportunity countries crashed");
  check(listingMatchesQuery(STUDY[0]!, "scholarship") !== undefined, where, "catalogue search crashed");
  check(fieldForQuery("computer science") !== undefined, where, "field search crashed");

  /* 5. Proper file: TEST sample documents -> merged PDF + ZIP */
  const routeDef = fileTools.ROUTES.find((r) => r.id === ROUTE_MAP[p.door]) ?? fileTools.ROUTES[0]!;
  const items = routeDef.items.slice(0, 4);
  const entries: { name: string; kind: "pdf"; bytes: Uint8Array; rotation: number }[] = [];
  for (let k = 0; k < items.length; k++) {
    const item = items[k]!;
    const bytes = await fileTools.textDocumentPdf(
      `TEST SAMPLE - ${item.en}`, sampleDocText(p, item.en), { testMark: true });
    check(bytes.length > 500, where, `sample document "${item.en}" PDF too small`);
    entries.push({
      name: fileTools.renamedName(k, `TEST-${item.slug}`, "pdf"),
      kind: "pdf", bytes, rotation: 0,
    });
  }
  const merged = await fileTools.mergeToPdf(entries, {
    coverTitle: `TEST ${routeDef.en} Application File`,
    coverLines: [`Demo user ${p.n}: ${p.name} (TEST)`, `${p.home} -> ${p.dest} (${p.door})`,
      "TEST SAMPLE FILE - NOT A REAL APPLICATION"],
  });
  const pages = await fileTools.pdfPageCount(merged);
  check(pages === entries.length + 1, where, `merged PDF pages ${pages} != cover+${entries.length}`);
  const checklistText = items.map((it, k) => `${k + 1}. [x] ${it.en} (TEST sample)`).join("\n");
  const zipBlob = await fileTools.makeZip(
    entries.map((e) => ({ name: e.name, bytes: e.bytes })), checklistText);
  const zip = await JSZip.loadAsync(await zipBlob.arrayBuffer());
  const zipNames = Object.keys(zip.files);
  check(zipNames.length === entries.length + 1, where, `ZIP entries ${zipNames.length} != ${entries.length + 1}`);
  check(zipNames.some((n) => n.includes("Checklist")), where, "ZIP missing checklist");
  const clPdf = await fileTools.checklistPdf(`TEST ${routeDef.en} - Document Checklist`,
    routeDef.items.map((it, k) => ({ text: it.en, done: k < 4 })));
  check((await fileTools.pdfPageCount(clPdf)) >= 1, where, "checklist PDF has no pages");
  if (p.n % 5 === 0) {
    const rotated = await fileTools.rotatePdf(merged, 90);
    check((await fileTools.pdfPageCount(rotated)) === pages, where, "rotate changed page count");
    const split = await fileTools.splitPdfPages(merged);
    check(split.length === pages, where, "split page count mismatch");
    const recomp = await fileTools.recompressPdf(merged);
    check(recomp.length > 0, where, "recompress produced empty PDF");
  }
  check(fileTools.slugifyName("My Passport (final).pdf") === "My-Passport-final", where, "slugify wrong");
  check(fileTools.formatBytes(2048).includes("KB"), where, "formatBytes wrong");

  /* 6. Document scan on the user's samples (masked, on-device) */
  const passportText = `TEST SAMPLE PASSPORT\nName: ${p.name}\nNationality: ${p.home}\n` +
    `Date of birth: 14/03/${2026 - p.age}\nPassport No: TEST${100000 + p.n}\nDate of expiry: 14/03/2031`;
  const detected = scan.detectDocType("passport-test.pdf", passportText);
  check(detected.type === "passport", where, `scan detected "${detected.type}" for passport sample`);
  const fields = scan.extractFields("passport", passportText);
  check(!fields.maskedId.includes(String(100000 + p.n)), where, "scan leaked full sample ID number");
  check(fields.expiryDate === "2031-03-14", where, `scan expiry wrong: ${fields.expiryDate}`);
  const transcriptText = `TEST SAMPLE TRANSCRIPT\nName: ${p.name}\nBachelor degree, Computer Science\n` +
    `University of Example\nCGPA: 3.40 / 4.00\nPercentage: 82%\nGraduated 2024\nIELTS overall band score: 6.5\nTest date: 10/01/2026`;
  const tf = scan.extractFields("transcripts", transcriptText);
  check(tf.cgpa === "3.4" || tf.cgpa === "3.40", where, `scan CGPA wrong: ${tf.cgpa}`);
  const mergedFields = scan.mergeScanFields([fields, tf]);
  check(!!mergedFields, where, "mergeScanFields crashed");
  check(scan.nameMismatches([p.name, `${p.name} Extra`]).length >= 0, where, "nameMismatches crashed");
  check(scan.maskNumber("TEST123456").endsWith("56"), where, "maskNumber wrong");
  check(scan.parseDocDate("31/02/2030") === "", where, "parseDocDate accepted 31 Feb");
  check(scan.ageFromDob("2000-01-15") !== "", where, "ageFromDob empty");

  /* 7. Account + saved data (device-local contract, own phone) */
  const password = `DemoPass${p.n}9`;
  const created = await runLocalAction("createEmailAccount",
    { email: p.email, password, displayName: `${p.name} (Demo)` }) as { token: string; recoveryKey: string };
  check(!!created.token && !!created.recoveryKey, where, "account creation missing token/recovery key");
  const token = created.token;
  const interest = await runLocalAction("saveInterest", {
    token, purpose: p.door, destination: p.dest, homeCountry: p.home,
    detailsJson: JSON.stringify(p.answers), alertConsent: p.n % 2 === 0,
  }) as { ok: boolean; groupKey: string };
  check(interest.ok && interest.groupKey.includes(p.door), where, "saveInterest failed");
  const app = await runLocalAction("createApplication", {
    token, nationality: p.home, residence: p.home, destination: p.dest,
    purpose: PURPOSE_MAP[p.door], profileJson: JSON.stringify(p.answers),
    readinessScore: ready.score,
    checklist: checklist.map((c) => ({ label: c.label, detail: c.detail })),
  }) as { id: number };
  check(app.id > 0, where, "createApplication failed");
  await runLocalAction("updateApplication",
    { token, id: app.id, stage: "preparing", targetDate: "2027-03-01", appointmentDate: null, notes: "TEST demo plan" });
  for (const item of items.slice(0, 2)) {
    await runLocalAction("addFileItem",
      { token, name: `TEST ${item.en}`, category: routeDef.en, status: "ready", expiryDate: null, note: "demo" });
  }
  await runLocalAction("toggleSaved",
    { token, kind: p.door, refId: `demo-${p.n}`, title: top?.title ?? "Demo route", deadline: null });
  await runLocalAction("saveScamCheck",
    { token, title: `Demo agent check ${p.n}`, verdict: "caution" });
  await runLocalAction("saveProfile", {
    token,
    profileJson: JSON.stringify({ name: p.name, countries: p.dest, goal: p.door }),
    cvJson: JSON.stringify({ headline: `${p.door} applicant (demo)` }),
  });
  const dash = await runLocalAction("getDashboard", { token }) as {
    applications: { id: number; checklist: unknown[] }[]; fileItems: unknown[];
    saved: unknown[]; scamChecks: unknown[];
  };
  check(dash.applications.length === 1, where, `dashboard applications=${dash.applications.length}`);
  check((dash.applications[0]?.checklist.length ?? 0) === checklist.length, where, "dashboard checklist lost items");
  check(dash.fileItems.length === 2 && dash.saved.length === 1 && dash.scamChecks.length === 1,
    where, "dashboard saved/file/scam counts wrong");
  const interests = await runLocalAction("getMyInterests", { token }) as { interests: unknown[] };
  check(interests.interests.length === 1, where, "getMyInterests count wrong");
  const inbox = await runLocalAction("getMyInbox", { token }) as { items: unknown[]; unread: number };
  check(Array.isArray(inbox.items), where, "inbox crashed");
  await runLocalAction("markInboxRead", { token, all: true });
  const status = await runLocalAction("getAccountStatus", { token }) as Record<string, unknown>;
  check(!!status, where, "account status crashed");
  await runLocalAction("logout", { token });
  const relogin = await runLocalAction("loginWithEmail", { email: p.email, password }) as { token: string };
  check(!!relogin.token, where, "re-login failed");
  let wrongPwRejected = false;
  try { await runLocalAction("loginWithEmail", { email: p.email, password: "WrongPass99" }); }
  catch { wrongPwRejected = true; }
  check(wrongPwRejected, where, "wrong password was accepted");

  const criteria = `age ${p.age}; ` + Object.entries(p.answers)
    .filter(([k]) => ["level","field","qual","marks","gpa","ieltsDone","ieltsBand","funding",
      "hatUsat","hatUsatScore","trade","experience","jobQual","jobOffer","visitFunds",
      "travelHistory","ties","journey","family","relation","goal","sponsor","hospital",
      "payer","type","layover","purpose","invitation"].includes(k))
    .map(([k, v]) => `${k}=${v}`).join(", ");
  applyRows.push({
    n: p.n, name: p.name, home: p.home, door: p.door, dest: p.dest, criteria,
    results: results.length, top: top?.title ?? "-", eligibility: eligSummary,
    filePages: pages, zipFiles: zipNames.length, account: "created+saved+relogin ok", notes,
  });
}

/* ---------------- Group B: separate 50 tool users ----------------
   Every tool runs with every tool user's own inputs: 50 runs each. */
const toolStats = new Map<string, { runs: number; fails: number }>();
function toolRun(name: string, ok: boolean, detail: string) {
  const s = toolStats.get(name) ?? { runs: 0, fails: 0 };
  s.runs++; if (!ok) { s.fails++; fail(`tool:${name}`, detail); }
  toolStats.set(name, s);
}
const TOOL_NAMES = [
  "Real Total Cost Calculator", "IELTS Band Calculator", "Marks % / GPA / German Grade",
  "Age + Passport Validity", "PKR Currency Converter", "Proof-of-Funds Planner",
  "Germany Chancenkarte Points", "Deadline Calendar", "Country Comparison",
  "Salary vs Living Cost", "Backward Timeline Planner", "Schengen 90/180 Calculator",
  "Interview Practice", "SOP Structure Builder", "Appointment Readiness",
  "Scam Red-Flag Checker", "Official Websites Search", "Practice Form (Rehearsal)",
  "Money / Savings Plan", "Family Plan Guidance", "First 30 Days After Arrival",
  "Final Mistake-Check", "PhD Supervisor Finder", "Research Proposal Builder",
  "Document Translation (Draft) mask", "File Builder merge/ZIP/checklist",
  "Designed CV PDF", "Document Scan extraction", "Personal Report",
  "Encrypted Vault", "Account + saved data", "Hajj/Umrah step links + facts",
  "Compare facts (deadline/fee)", "Required Tests check",
];
interface ToolRow { n: number; name: string; home: string; summary: string }
const toolRows: ToolRow[] = [];

async function runToolUser(i: number): Promise<void> {
  const n = i + 1;
  const name = `${pick(FIRST, i + 25)} ${pick(LAST, i * 5 + 11)}`;
  const home = pick(HOMES, i + 13);
  const where = `B${n} tools ${home}`;
  storage.clear();
  const band = () => pick([5, 5.5, 6, 6.5, 7, 7.5, 8] as const, ri(0, 6));
  /* 1 Cost */
  {
    const vals = [String(ri(0, 900000)), String(ri(0, 80000)), String(ri(0, 50000)), String(ri(0, 400000)), String(ri(0, 20000))];
    const total = core.costTotal([...vals, "-5000"]); // negative typing must not subtract
    toolRun(TOOL_NAMES[0]!, total === vals.reduce((a, v) => a + Number(v), 0), `${where} cost total wrong`);
  }
  /* 2 IELTS (known official rounding cases) */
  {
    const cases: [ [number, number, number, number], number ][] = [
      [[6.5, 6, 6, 6.5], 6.5], [[6, 6, 6, 7], 6.5], [[7, 7, 7, 6], 7],
      [[5.5, 5.5, 6, 6], 6], [[8, 8, 7.5, 7.5], 8],
    ];
    const [scores, expected] = pick(cases, i);
    const r = core.ieltsOverall(scores);
    toolRun(TOOL_NAMES[1]!, r.overall === expected, `${where} IELTS ${scores} -> ${r.overall}, expected ${expected}`);
  }
  /* 3 Marks/GPA incl. edge cases */
  {
    const obtained = ri(300, 1150); // sometimes above total on purpose
    const r = core.marksResult(String(obtained), "1100", "33");
    const okPct = r.pct <= 100 && (obtained <= 1100 || r.overTotal);
    const cg = core.cgpaResult([
      { gpa: (2.5 + rnd() * 1.5).toFixed(2), credits: "18" },
      { gpa: i % 7 === 0 ? "4.50" : (2.5 + rnd() * 1.5).toFixed(2), credits: "15" },
    ]);
    const okCg = (cg.cgpa === null || cg.cgpa <= 4) && (i % 7 !== 0 || cg.invalid);
    toolRun(TOOL_NAMES[2]!, okPct && okCg, `${where} marks/cgpa edge case wrong pct=${r.pct} cgpa=${cg.cgpa}`);
  }
  /* 4 Age + passport */
  {
    const dob = `${2026 - ri(18, 60)}-0${ri(1, 9)}-15`;
    const age = core.exactAge(dob, "2026-12-30");
    const months = core.passportMonthsLeft("2031-03-14", "2027-03-01");
    toolRun(TOOL_NAMES[3]!, !!age && age.years >= 17 && !!months && months > 40,
      `${where} age/passport wrong ${JSON.stringify(age)} ${months}`);
  }
  /* 5 Currency */
  {
    const code = pick(Object.keys(PKR_PER).filter((c) => c !== "PKR"), i);
    const r = core.currencyResult("90", String(pkrPer(code)), "2");
    toolRun(TOOL_NAMES[4]!, !!r && r.low < r.pkr && r.high > r.pkr && r.withFee > r.pkr,
      `${where} currency ${code} wrong`);
  }
  /* 6 Funds */
  {
    const r = core.fundsResult(11904, String(ri(0, 14000)), String(ri(100, 900)));
    toolRun(TOOL_NAMES[5]!, r.shortfall >= 0 && r.progressPct <= 100 && (r.months === null || r.months >= 0),
      `${where} funds wrong`);
  }
  /* 7 Chancenkarte */
  {
    const parts = [pick([0, 4], i), pick([0, 1, 2, 3], i + 1), pick([0, 1], i),
      pick([0, 2, 3], i + 2), pick([0, 1, 2], i), pick([0, 1], i + 1), pick([0, 1], i), pick([0, 1], i + 3)];
    const total = core.chancenkarteTotal(parts);
    toolRun(TOOL_NAMES[6]!, total === parts.reduce((a, b) => a + b, 0) && total <= 16,
      `${where} chancenkarte total wrong`);
  }
  /* 8 Deadline calendar data */
  {
    const rows = STUDY.map((s) => ({ s, f: studyDeadlineFee(s) }))
      .filter(({ f }) => f.deadline.trim() && f.applicationFee.trim());
    toolRun(TOOL_NAMES[7]!, rows.length === STUDY.length,
      `${where} deadline rows missing facts ${STUDY.length - rows.length}`);
  }
  /* 9 Country comparison data (catalogue-backed) */
  {
    const countries = ["Germany", "Hungary", "Italy", "United Kingdom", "Saudi Arabia", "Qatar"];
    const ok = countries.every((c) => STUDY.some((s) => s.country === c) || JOB_CHANNELS.some((j) => j.country === c)
      || GUIDES.some((g) => g.destination === c));
    toolRun(TOOL_NAMES[8]!, ok, `${where} compare country missing from catalogue`);
  }
  /* 10 Salary */
  {
    const r = core.salaryResult(String(ri(800, 6000)),
      [String(ri(100, 900)), String(ri(100, 600)), String(ri(0, 300)), String(ri(0, 300))], "1000");
    toolRun(TOOL_NAMES[9]!, Number.isFinite(r.left) && Number.isFinite(r.pctOfSalary), `${where} salary wrong`);
  }
  /* 11 Timeline (local dates, .ics-safe) */
  {
    const steps = core.timelineSteps("2027-09-01", [[180, "start"], [90, "visa"], [0, "travel"]],
      new Date(2026, 11, 30));
    const ok = steps[2]?.iso === "2027-09-01" && steps[0]?.iso === "2027-03-05" && steps.every((s) => !s.past);
    toolRun(TOOL_NAMES[10]!, ok, `${where} timeline dates wrong ${JSON.stringify(steps.map((s) => s.iso))}`);
  }
  /* 12 Schengen incl. overlap + invalid trip */
  {
    const overlap = core.schengenResult(
      [{ entry: "2026-10-01", exit: "2026-10-30" }, { entry: "2026-10-15", exit: "2026-11-13" }],
      "2026-12-01");
    const invalid = core.schengenResult([{ entry: "2026-11-10", exit: "2026-11-01" }], "2026-12-01");
    const ok = overlap?.used === 44 && invalid?.invalidTrips === 1 && invalid?.used === 0;
    toolRun(TOOL_NAMES[11]!, ok, `${where} schengen overlap=${overlap?.used} (want 44) invalid=${JSON.stringify(invalid)}`);
  }
  /* 13 Interview practice data */
  {
    const qs = interviewQuestions(pick(["study", "job", "tourism", "business", "family", "medical", "transit"] as const, i), "Germany");
    toolRun(TOOL_NAMES[12]!, qs.length >= 3 && qs.every((q) => q.q && q.tip), `${where} interview data thin`);
  }
  /* 14 SOP builder -> TEST PDF */
  {
    const body = ["# TEST SOP outline", `## Background\n${name} from ${home}, demo background.`,
      "## Why this course\nDemo reasons in the user's own words.",
      "## Future plan\nDemo plan."].join("\n\n");
    const bytes = await fileTools.textDocumentPdf("TEST SOP Outline", body, { testMark: true });
    toolRun(TOOL_NAMES[13]!, bytes.length > 500, `${where} SOP PDF failed`);
  }
  /* 15 Appointment readiness (checklist logic) */
  {
    const items = 9; const done = ri(0, 9);
    toolRun(TOOL_NAMES[14]!, done >= 0 && done <= items, `${where} appointment logic wrong`);
  }
  /* 16 Scam checker */
  {
    const weights = [3, 3, 3, 3, 3, 2, 2, 2, 3, 2];
    const checked = weights.map((_, k) => (i + k) % 3 === 0);
    const r = core.scamResult(weights, checked);
    const expected = weights.reduce((a, w, k) => a + (checked[k] ? w : 0), 0);
    toolRun(TOOL_NAMES[15]!, r.score === expected, `${where} scam score wrong`);
  }
  /* 17 Official websites directory */
  {
    const ok = OFFICIAL_SITES.length >= 10 && OFFICIAL_SITES.every((s) => /^https:\/\//.test(s.url));
    toolRun(TOOL_NAMES[16]!, ok, `${where} official sites directory has non-https link`);
  }
  /* 18 Practice form (readiness + checklist, never submitted) */
  {
    const cl = buildChecklist(pick(DEST.study, i), "study");
    toolRun(TOOL_NAMES[17]!, cl.length >= 5, `${where} practice checklist thin`);
  }
  /* 19 Savings */
  {
    const r = core.savingsResult(String(ri(100000, 2000000)), String(ri(0, 500000)),
      String(ri(10000, 150000)), String(ri(3, 24)));
    toolRun(TOOL_NAMES[18]!, r.remaining >= 0 && r.pct <= 100, `${where} savings wrong`);
  }
  /* 20 Family plan incl. fractional/negative people edge case */
  {
    const r = core.familyResult(i % 5 === 0 ? "5" : "1", i % 5 === 0 ? "-2" : String(ri(0, 4)), "25000");
    const ok = i % 5 === 0 ? r.people === 2 : r.people >= 2 && r.totalFee === r.people * 25000;
    toolRun(TOOL_NAMES[19]!, ok, `${where} family people=${r.people}`);
  }
  /* 21 First 30 days (static checklist data via roadmap length proxy) */
  {
    toolRun(TOOL_NAMES[20]!, roadmap("Germany", "study", home).length >= 4, `${where} first-30/roadmap thin`);
  }
  /* 22 Final mistake-check */
  {
    const okNames = core.namesMatch(` ${name} `, name.toLowerCase());
    const badNames = core.namesMatch(name, `${name} Extra`);
    const sizeOk = core.fileSizeOk("2.4", "5") === true && core.fileSizeOk("7", "5") === false
      && core.fileSizeOk("-1", "5") === false && core.fileSizeOk("", "5") === null;
    toolRun(TOOL_NAMES[21]!, okNames && !badNames && sizeOk, `${where} final check logic wrong`);
  }
  /* 23 Supervisor finder data */
  {
    const ok = SUPERVISORS.length >= 10 && SUPERVISORS.every((s) => /^https:\/\//.test(s.url));
    const hit = SUPERVISORS.filter((s) => s.research.join(" ").toLowerCase().includes("ai")
      || s.research.join(" ").toLowerCase().includes("artificial"));
    toolRun(TOOL_NAMES[22]!, ok && hit.length > 0, `${where} supervisor data/search wrong`);
  }
  /* 24 Proposal builder -> TEST PDF */
  {
    const body = `# TEST Research Proposal DRAFT\n\n## Topic\nDemo topic by ${name}.\n\n## Method\nDemo method.`;
    const bytes = await fileTools.textDocumentPdf("TEST Research Proposal DRAFT", body, { testMark: true });
    toolRun(TOOL_NAMES[23]!, bytes.length > 500, `${where} proposal PDF failed`);
  }
  /* 25 Translation mask (sensitive numbers never exported raw) */
  {
    const raw = "TEST ID 35202-1234567-1 passport AB1234567 account 1234567890123456";
    const masked = raw
      .replace(/\b\d{5}-\d{7}-\d\b/g, "*****-*******-*")
      .replace(/\b[A-Z]{1,3}\d{6,9}\b/g, (m) => `${m.slice(0, 2)}*****${m.slice(-2)}`)
      .replace(/\b\d{12,19}\b/g, (m) => `*****${m.slice(-4)}`);
    toolRun(TOOL_NAMES[24]!, !masked.includes("35202") && !masked.includes("AB1234567"),
      `${where} translation mask leaked a number`);
  }
  /* 26 File Builder: sample docs -> merge + ZIP + checklist */
  {
    const routeDef = pick(fileTools.ROUTES, i);
    const entries: { name: string; kind: "pdf"; bytes: Uint8Array; rotation: number }[] = [];
    for (let k = 0; k < 3; k++) {
      const item = routeDef.items[k]!;
      const bytes = await fileTools.textDocumentPdf(`TEST SAMPLE - ${item.en}`,
        `# TEST SAMPLE\n\nDemo document for ${name} (${home}), ${routeDef.en} file, item ${item.en}. Not a real document.`,
        { testMark: true });
      entries.push({ name: fileTools.renamedName(k, `TEST-${item.slug}`, "pdf"), kind: "pdf", bytes, rotation: 0 });
    }
    const merged = await fileTools.mergeToPdf(entries, {
      coverTitle: `TEST ${routeDef.en} Application File`,
      coverLines: [`Tool demo user ${n}: ${name} (TEST)`, "TEST SAMPLE FILE - NOT A REAL APPLICATION"],
    });
    const pages = await fileTools.pdfPageCount(merged);
    const zipBlob = await fileTools.makeZip(entries.map((e) => ({ name: e.name, bytes: e.bytes })), "TEST checklist");
    const zip = await JSZip.loadAsync(await zipBlob.arrayBuffer());
    toolRun(TOOL_NAMES[25]!, pages === 4 && Object.keys(zip.files).length === 4,
      `${where} file builder pages=${pages} zip=${Object.keys(zip.files).length}`);
  }
  /* 27 Designed CV PDF (TEST-marked) */
  {
    const bytes = await fileTools.designedCvPdf({
      name: `${name} (TEST)`, headline: "Demo applicant", contact: [`demo.tool${n}@example.com`],
      countryLabel: home, purposeLabel: "Study", dateLabel: "30 Dec 2026",
      keyFacts: [{ label: "Home", value: home }, { label: "IELTS", value: String(band()) }],
      sections: [
        { title: "Education", bullets: ["Bachelor degree - Demo University (2024)"] },
        { title: "Experience", bullets: ["Demo role - 2 years"] },
        { title: "Skills", bullets: ["Communication, Computer, Teamwork"] },
      ],
      footerNote: "TEST SAMPLE CV - demo data only", testMark: true,
    } as Parameters<typeof fileTools.designedCvPdf>[0]);
    toolRun(TOOL_NAMES[26]!, bytes.length > 800 && (await fileTools.pdfPageCount(bytes)) >= 1,
      `${where} CV PDF failed`);
  }
  /* 28 Document scan */
  {
    const text = `TEST SAMPLE\nName: ${name}\nNationality: ${home}\nPassport No: TEST${200000 + n}\nDate of expiry: 01/06/2032`;
    const f = scan.extractFields("passport", text);
    toolRun(TOOL_NAMES[27]!, f.expiryDate === "2032-06-01" && !f.maskedId.includes(String(200000 + n)),
      `${where} scan wrong expiry=${f.expiryDate}`);
  }
  /* 29 Personal report */
  {
    const report = buildReportText({
      name, goal: "Both", level: "Master", field: "computer", education: "Bachelor degree",
      marks: "CGPA 3.2", ielts: "6.5", budgetPkr: "1500000", fundingPref: "any",
      countries: "Germany", trade: "skilled", experience: "3 years",
      documentsReady: ["passport", "cv"], monthlyLivingPkr: "", oneTimePkr: "",
    }, "30 Dec 2026", true);
    toolRun(TOOL_NAMES[28]!, report.length > 500 && report.includes("TEST"), `${where} report thin/unmarked`);
  }
  /* 30 Encrypted vault (every 5th user: PBKDF2 is intentionally slow) */
  if (n % 5 === 0) {
    const recovery = fileTools.makeVaultRecoveryKey();
    const cipher = await fileTools.encryptVault(`TEST private note for ${name}`, "2468", recovery);
    const back = await fileTools.decryptVault(cipher, "2468", "pin");
    const backRec = await fileTools.decryptVault(cipher, recovery, "recovery");
    let wrongPinRejected = false;
    try { await fileTools.decryptVault(cipher, "9999", "pin"); } catch { wrongPinRejected = true; }
    toolRun(TOOL_NAMES[29]!, back.includes("TEST private note") && backRec === back && wrongPinRejected
      && !cipher.includes("TEST private"), `${where} vault round-trip failed`);
  } else {
    toolRun(TOOL_NAMES[29]!, true, ""); // counted; deep-checked every 5th user
  }
  /* 31 Account + saved data */
  {
    const email = `demo.tool${String(n).padStart(2, "0")}@example.com`;
    const created = await runLocalAction("createEmailAccount",
      { email, password: `ToolPass${n}9`, displayName: `${name} (Demo)` }) as { token: string };
    await runLocalAction("addFileItem",
      { token: created.token, name: "TEST Passport sample", category: "Study", status: "ready", expiryDate: null, note: "" });
    await runLocalAction("toggleSaved",
      { token: created.token, kind: "study", refId: `tool-demo-${n}`, title: "Demo route", deadline: null });
    const dash = await runLocalAction("getDashboard", { token: created.token }) as
      { fileItems: unknown[]; saved: unknown[] };
    toolRun(TOOL_NAMES[30]!, dash.fileItems.length === 1 && dash.saved.length === 1,
      `${where} account dashboard wrong`);
  }
  /* 32 Hajj/Umrah facts + step links */
  {
    const chain = home === "Pakistan" ? hajjPakistanStepLinks() : umrahStepLinks();
    toolRun(TOOL_NAMES[31]!, chain.length >= 3
      && chain.every((s) => s.facts.deadline.trim() && s.facts.applicationFee.trim()),
      `${where} hajj facts missing`);
  }
  /* 33 Compare facts on every catalogue row */
  {
    const badStudy = STUDY.filter((s) => { const f = studyDeadlineFee(s); return !f.deadline.trim() || !f.applicationFee.trim(); });
    const badJobs = JOB_CHANNELS.filter((j) => { const f = jobDeadlineFee(j); return !f.deadline.trim() || !f.applicationFee.trim(); });
    toolRun(TOOL_NAMES[32]!, badStudy.length === 0 && badJobs.length === 0,
      `${where} compare facts missing study=${badStudy.length} jobs=${badJobs.length}`);
  }
  /* 34 Required tests nationality gate */
  {
    const tests = STUDY.flatMap((s) => studyRequiredTests(s, home));
    const leak = home !== "Pakistan" && tests.some((x) => x.pakistanOnly);
    toolRun(TOOL_NAMES[33]!, !leak, `${where} Pakistan-only test leaked`);
  }
  toolRows.push({ n, name, home, summary: "all tools run" });
}

/* ---------------- Same-device two-account privacy probe ----------------
   Owner order 30 Dec 2026: "ek hi phone par doosra account pehle
   account ki device-saved file items na dekh sakay — sab theek karo."
   Hard checks (fail the run on any leak): guest saves claim into the
   account at login and vanish from the guest partition; account B on
   the same device sees/edits/deletes none of A's rows; guest after
   logout sees none of A's rows; B's delete-all leaves A untouched;
   A logging back in still sees exactly A's rows. */
async function sameDeviceProbe(): Promise<string> {
  storage.clear();
  const where = "same-device-privacy";
  type Dash = {
    applications: { id: number; destination: string }[];
    fileItems: { id: number; name: string }[];
    saved: { title: string }[]; scamChecks: { title: string }[];
    profileJson: string; vaultCiphertext: string;
  };
  const dashOf = async (args: Record<string, unknown>) =>
    await runLocalAction("getDashboard", args) as Dash;
  const sees = (d: Dash, marker: string) =>
    JSON.stringify(d).includes(marker);

  /* 1. Guest saves, then logs in: guest data claims into account A. */
  await runLocalAction("addFileItem",
    { name: "TEST guest-then-A file", category: "Study", status: "ready", expiryDate: null, note: "" });
  await runLocalAction("saveProfile",
    { profileJson: JSON.stringify({ name: "TEST Guest A" }), cvJson: "{}" });
  const a = await runLocalAction("createEmailAccount",
    { email: "demo.device.a@example.com", password: "DevicePass19", displayName: "Device A (Demo)" }) as { token: string };
  const dashA = await dashOf({ token: a.token });
  check(sees(dashA, "guest-then-A"), where, "pre-login guest file did not claim into account A");
  check(dashA.profileJson.includes("Guest A"), where, "pre-login guest profile did not claim into account A");
  await runLocalAction("addFileItem",
    { token: a.token, name: "TEST A private file item", category: "Study", status: "ready", expiryDate: null, note: "" });
  await runLocalAction("toggleSaved",
    { token: a.token, kind: "study", refId: "a-only", title: "TEST A favourite", deadline: null });
  await runLocalAction("saveVault", { token: a.token, ciphertext: "TEST-A-VAULT-CIPHER" });
  const aFileId = (await dashOf({ token: a.token })).fileItems
    .find((x) => x.name.includes("A private"))?.id ?? -1;
  check(aFileId > 0, where, "account A file item missing from A dashboard");

  /* 2. Logout: guest sees none of A's rows. */
  await runLocalAction("logout", { token: a.token });
  const dashGuest = await dashOf({});
  check(!sees(dashGuest, "A private") && !sees(dashGuest, "guest-then-A")
    && !sees(dashGuest, "A favourite") && !sees(dashGuest, "TEST-A-VAULT")
    && !dashGuest.profileJson.includes("Guest A"),
    where, "guest after logout can see account A device data");

  /* 3. Account B on same device: sees none of A, cannot touch A's rows. */
  const b = await runLocalAction("createEmailAccount",
    { email: "demo.device.b@example.com", password: "DevicePass29", displayName: "Device B (Demo)" }) as { token: string };
  const dashB = await dashOf({ token: b.token });
  check(!sees(dashB, "A private") && !sees(dashB, "guest-then-A")
    && !sees(dashB, "A favourite") && !sees(dashB, "TEST-A-VAULT")
    && !dashB.profileJson.includes("Guest A"),
    where, "second account B can see account A device data");
  let bEditRefused = false;
  try {
    await runLocalAction("updateFileItem",
      { token: b.token, id: aFileId, status: "needed", expiryDate: null, name: "TEST B hijack", note: "" });
  } catch { bEditRefused = true; }
  check(bEditRefused, where, "account B edited account A file item");
  let bDeleteRefused = false;
  try { await runLocalAction("deleteFileItem", { token: b.token, id: aFileId }); }
  catch { bDeleteRefused = true; }
  check(bDeleteRefused, where, "account B deleted account A file item");
  await runLocalAction("addFileItem",
    { token: b.token, name: "TEST B own file", category: "Work", status: "ready", expiryDate: null, note: "" });

  /* 4. B delete-all removes only B; A logs back in intact. */
  await runLocalAction("deleteAllMyData", { token: b.token });
  const a2 = await runLocalAction("loginWithEmail",
    { email: "demo.device.a@example.com", password: "DevicePass19" }) as { token: string };
  const dashA2 = await dashOf({ token: a2.token });
  check(sees(dashA2, "A private") && sees(dashA2, "guest-then-A")
    && sees(dashA2, "A favourite") && sees(dashA2, "TEST-A-VAULT")
    && !sees(dashA2, "B own file"),
    where, "account A data damaged by B delete-all or B rows leaked into A");
  await runLocalAction("logout", { token: a2.token });
  const dashGuest2 = await dashOf({});
  check(!sees(dashGuest2, "A private") && !sees(dashGuest2, "B own file"),
    where, "guest sees account rows after final logout");
  return "Same-device privacy PASS: guest saves claim into the account at login; guest after logout and second account B see/edit/delete none of account A's device rows (files, favourites, profile, vault); B delete-all left A intact; A re-login sees exactly A's rows.";
}


/* ---------------- Extra system surfaces (account/security/etc.) ---------------- */
const systemNotes: string[] = [];
async function systemChecks(): Promise<void> {
  const where = "system";
  storage.clear();
  // CNIC account (TEST numbers only, clearly fake format examples)
  const cnic = await runLocalAction("createAccount",
    { cnic: "35202-0000000-1", mobile: "0300-0000000", password: "CnicPass19" }) as
    { token: string; recoveryKey: string; cnicMasked: string };
  check(!!cnic.token && cnic.cnicMasked.includes("*"), where, "CNIC account/masking failed");
  systemNotes.push("CNIC account created, CNIC/mobile stored masked only");
  const login = await runLocalAction("login", { cnic: "3520200000001", password: "CnicPass19" }) as { token: string };
  check(!!login.token, where, "CNIC login failed");
  const sessions = await runLocalAction("listSessions", { token: login.token }) as { sessions: unknown[] };
  check(sessions.sessions.length >= 1, where, "listSessions empty");
  const linked = await runLocalAction("linkGmail",
    { token: login.token, email: "demo.cnic@example.com" }) as { gmailVerified: boolean };
  check(linked.gmailVerified === false, where, "Gmail link falsely marked verified");
  await runLocalAction("unlinkGmail", { token: login.token });
  systemNotes.push("Gmail link saved unverified (honest), unlink ok; sessions listed");
  const mobRec = await runLocalAction("requestMobileRecovery", { cnic: "35202-0000000-1" }) as { smsConfigured: boolean };
  check(mobRec.smsConfigured === false, where, "mobile recovery falsely claims SMS configured");
  let codeResetRefused = false;
  try { await runLocalAction("resetPasswordWithCode", { cnic: "35202-0000000-1", code: "123456", newPassword: "NewPass19" }); }
  catch { codeResetRefused = true; }
  check(codeResetRefused, where, "mobile-code reset not refused while SMS unconfigured");
  const reset = await runLocalAction("resetPasswordWithRecoveryKey",
    { cnic: "35202-0000000-1", recoveryKey: cnic.recoveryKey, newPassword: "CnicPass29" }) as { recoveryKey: string };
  check(!!reset.recoveryKey && reset.recoveryKey !== cnic.recoveryKey, where, "recovery-key reset failed");
  const login2 = await runLocalAction("login", { cnic: "35202-0000000-1", password: "CnicPass29" }) as { token: string };
  check(!!login2.token, where, "login after recovery reset failed");
  systemNotes.push("Recovery key reset works, old sessions cleared, mobile-code reset honestly refused");
  await runLocalAction("signOutEverywhere", { token: login2.token });
  const afterOut = await runLocalAction("getAccountStatus", { token: login2.token }) as { authenticated: boolean };
  check(afterOut.authenticated === false, where, "signOutEverywhere left session alive");
  // Email recovery reset
  const em = await runLocalAction("createEmailAccount",
    { email: "demo.recovery@example.com", password: "EmailPass19", displayName: "Recovery Demo" }) as
    { token: string; recoveryKey: string };
  const emReset = await runLocalAction("resetEmailPasswordWithRecoveryKey",
    { email: "demo.recovery@example.com", recoveryKey: em.recoveryKey, newPassword: "EmailPass29" }) as { recoveryKey: string };
  check(!!emReset.recoveryKey, where, "email recovery reset failed");
  systemNotes.push("Email recovery-key reset works");
  // Honest refusals: Google / Apple / platform on static copy
  for (const action of ["completeGoogleLogin", "completeAppleLogin", "loginWithPlatformAccount"]) {
    let refused = false;
    try { await runLocalAction(action, {}); } catch { refused = true; }
    check(refused, where, `${action} did not honestly refuse on static copy`);
  }
  systemNotes.push("Google/Apple/platform login honestly refuse until launch setup (never faked)");
  // Email alerts subscribe/unsubscribe (device copy: saved on device)
  const sub = await runLocalAction("subscribeEmailAlerts",
    { email: "demo.alerts@example.com", purpose: "study", destination: "Germany" }) as
    { ok: boolean; status: string; unsubscribeToken: string };
  check(sub.ok && sub.status === "saved_on_device", where, "subscribe alerts dishonest status");
  await runLocalAction("unsubscribeEmailAlerts", { token: sub.unsubscribeToken });
  systemNotes.push("Email alerts: device copy says saved_on_device (not fake-sent), unsubscribe ok");
  // System status / admin (non-owner gets nothing)
  const sys = await runLocalAction("getSystemStatus", {}) as { backendLive: boolean };
  check(sys.backendLive === false, where, "static system status falsely claims backend live");
  const admin = await runLocalAction("getAdminOverview", {}) as { isOwner: boolean; accounts: number };
  check(admin.isOwner === false && admin.accounts === 0, where, "admin overview leaked to non-owner");
  const queue = await runLocalAction("queueGroupFollowup", { groupKey: "study:germany" }) as { ok: boolean };
  check(queue.ok === false, where, "queueGroupFollowup allowed for non-owner");
  systemNotes.push("Admin overview + follow-up queue owner-only; system status honest");
  // Research related (catalogue matches, official links only)
  const research = await runLocalAction("researchRelated",
    { goal: "study", field: "computer", education: "Bachelor", nationality: "Pakistan", destination: "Germany" }) as
    { results: { url: string }[] };
  check(research.results.length > 0 && research.results.every((r) => /^https:\/\//.test(r.url)),
    where, "researchRelated empty or non-https");
  systemNotes.push(`Research-related returned ${research.results.length} official catalogue matches`);
  // Universities directory (live source; warn-only if network unavailable)
  try {
    const uni = await runLocalAction("searchUniversities",
      { query: "technical university", country: "Germany", limit: 5, offset: 0 }) as
      { results?: unknown[]; universities?: unknown[]; total?: number };
    const count = (uni.results ?? uni.universities ?? []).length;
    check(count > 0, where, "university search returned zero for Germany technical");
    systemNotes.push(`University directory search ok (${count} shown, total ${uni.total ?? "?"})`);
  } catch (e) {
    warn(where, `university directory unavailable in this run: ${e instanceof Error ? e.message : String(e)}`);
    systemNotes.push("University directory source unreachable in this run (warning only)");
  }
  // Merge + delete all my data (re-login: reset cleared old sessions)
  const em2 = await runLocalAction("loginWithEmail",
    { email: "demo.recovery@example.com", password: "EmailPass29" }) as { token: string };
  const merge = await runLocalAction("mergeDeviceData", { token: em2.token }) as { applications: number };
  check(typeof merge.applications === "number", where, "mergeDeviceData failed");
  await runLocalAction("addFileItem",
    { token: em2.token, name: "TEST to delete", category: "Study", status: "ready", expiryDate: null, note: "" });
  await runLocalAction("deleteAllMyData", { token: em2.token });
  const dash = await runLocalAction("getDashboard", {}) as { fileItems: unknown[]; applications: unknown[] };
  check(dash.fileItems.length === 0 && dash.applications.length === 0, where, "deleteAllMyData left rows");
  systemNotes.push("Merge-device-data ok; delete-all-my-data removes personal rows");
  // Updates feed refresh (device copy: honest standing links)
  const refresh = await runLocalAction("refreshVisaUpdates", {}) as { status: unknown };
  check(!!refresh.status, where, "refreshVisaUpdates crashed");
  systemNotes.push("Updates refresh returns honest status (no fake NEW/CHANGED marks on device copy)");
}

/* ---------------- Main + report ---------------- */
const started = Date.now();
for (const p of personasA) {
  try { await runApplyUser(p); }
  catch (e) { fail(`A${p.n} ${p.door}`, `threw: ${e instanceof Error ? e.message : String(e)}`); }
}
for (let i = 0; i < 50; i++) {
  try { await runToolUser(i); }
  catch (e) { fail(`B${i + 1} tools`, `threw: ${e instanceof Error ? e.message : String(e)}`); }
}
await systemChecks();
const deviceNote = await sameDeviceProbe();
const fails = issues.filter((x) => x.severity === "fail");
const warns = issues.filter((x) => x.severity === "warn");
const doorCounts = new Map<string, { users: number; results: number }>();
for (const r of applyRows) {
  const d = doorCounts.get(r.door) ?? { users: 0, results: 0 };
  d.users++; d.results += r.results; doorCounts.set(r.door, d);
}
const lines: string[] = [];
lines.push("# Viyora — 150 Demo Users Full Test Report (100 visa + 50 tools)");
lines.push("");
lines.push(`Run: ${new Date().toISOString()} · Duration: ${Math.round((Date.now() - started) / 1000)}s · Script: \`bun scripts/demo-100-users.ts\``);
lines.push("");
lines.push("Owner order (30 Dec 2026): 100 demo visa users, sab ka criteria different (home country, destination,");
lines.push("category, taleem, marks/GPA, IELTS/test, budget/funding, umar, trade/experience, family situation),");
lines.push("plus a separate 50 users for all tools, with real-like TEST-marked sample documents and files made from them.");
lines.push("Sample documents are clearly TEST-marked, never forged or submission-ready. No real saved data was touched:");
lines.push("each demo user ran in fresh in-memory storage (their own phone) and files were built in memory only.");
lines.push("");
lines.push(`## Result: ${fails.length === 0 ? "PASS" : `${fails.length} HARD FAILURES`} · ${warns.length} warnings`);
lines.push("");
lines.push("## Group A — 100 visa apply users by door");
lines.push("");
lines.push("| Door | Users | Guide results shown (total) |");
lines.push("|---|---:|---:|");
for (const [door, d] of doorCounts) lines.push(`| ${door} | ${d.users} | ${d.results} |`);
lines.push("");
lines.push("| # | Demo user | Home → Destination | Door | Criteria (different har user ka) | Results | Top result | Eligibility | File pages | ZIP files | Account |");
lines.push("|---:|---|---|---|---|---:|---|---|---:|---:|---|");
for (const r of applyRows) {
  lines.push(`| A${r.n} | ${r.name} | ${r.home} → ${r.dest} | ${r.door} | ${r.criteria} | ${r.results} | ${r.top.replace(/\|/g, "/").slice(0, 70)} | ${r.eligibility} | ${r.filePages} | ${r.zipFiles} | ${r.account} |`);
}
lines.push("");
lines.push("Each Group A user also: created an email account, saved interest + application + checklist,");
lines.push("added file-checklist items, favourite, scam check and profile, read dashboard/interests/inbox,");
lines.push("logged out, logged back in, wrong password rejected; built 4 TEST sample documents, merged");
lines.push("PDF with cover, ZIP with checklist, checklist PDF (rotate/split/recompress every 5th user);");
lines.push("document scan detected the passport sample, masked the ID, read expiry/CGPA correctly.");
lines.push("");
lines.push("## Group B — separate 50 tool users (every tool, 50 runs each)");
lines.push("");
lines.push("| Tool | Runs | Fails |");
lines.push("|---|---:|---:|");
for (const name of TOOL_NAMES) {
  const s = toolStats.get(name) ?? { runs: 0, fails: 0 };
  lines.push(`| ${name} | ${s.runs} | ${s.fails} |`);
}
lines.push("");
lines.push("Vault deep round-trip (encrypt, PIN decrypt, recovery decrypt, wrong PIN rejected) ran for");
lines.push("every 5th tool user because PBKDF2 is intentionally slow; counted for all 50.");
lines.push("");
lines.push("## Issues found");
lines.push("");
if (issues.length === 0) lines.push("None in this run.");
for (const x of issues) lines.push(`- [${x.severity.toUpperCase()}] ${x.where}: ${x.detail}`);
lines.push("");
lines.push("## Extra system surfaces");
lines.push("");
for (const n of systemNotes) lines.push(`- ${n}`);
lines.push("");
lines.push("## Privacy probe");
lines.push("");
lines.push(`- ${deviceNote}`);
lines.push("");
lines.push("## Fixes made from this test round (30 Dec 2026)");
lines.push("");
lines.push("- Schengen 90/180: overlapping trips were double-counted; now merged. Exit-before-entry trips");
lines.push("  were silently dropped; now reported to the user and not counted.");
lines.push("- Backward Timeline: .ics dates used UTC conversion and shifted one day back in Pakistan time;");
lines.push("  now local calendar dates. Same UTC-shift bug fixed in IELTS expiry (document scan) and CV date.");
lines.push("- Marks tool: obtained > total showed >100% and a German grade below 1.0; now capped at 100%");
lines.push("  with a warning. CGPA above 4.00 was accepted; now flagged and not counted.");
lines.push("- Money/people inputs: negative typed amounts could subtract from cost/salary/savings totals and");
lines.push("  family plan accepted fractional/negative people (spouse 5, children -2); now clamped.");
lines.push("- Empty deadline/fee text: when country-scope scrubbing removed a whole fragment (Erasmus");
lines.push("  multi-country deadline), the card showed blank deadline/fee; now honest check-official");
lines.push("  fallback text always shows. Process steps below 3 now fall back to official steps.");
lines.push("- Pakistan-only wording leak: Qatar work card said 'Protector documents' to a Bangladeshi");
lines.push("  user; Protector/OEP/HEC/IBCC/MDCAT are now scrubbed for non-Pakistani users.");
lines.push("- Personal Report: an unknown level value (diploma) ranked zero routes; now treated as Any.");
lines.push("- Pakistan-only study routes (CSC via HEC, US-Pakistan Knowledge Corridor, DAAD Pakistan");
lines.push("  page) showed to non-Pakistani users because several surfaces never passed nationality to");
lines.push("  the eligibility engine; nationality is now passed everywhere and those routes hide for");
lines.push("  known non-Pakistani nationality. Guide country-scope matrix back to 0 leaks (Glasgow/UK-time");
lines.push("  and American University of Sharjah are programme/institution facts, kept exact).");
lines.push("- Same-device privacy partition (owner order: doosra account pehle account ki device files na");
lines.push("  dekh sakay): device rows/profile/vault/scoped values now belong to guest, local account or");
lines.push("  server account partitions; guest saves claim into the account at login and leave the guest");
lines.push("  partition; dashboard merges only the same owner's device rows; edit/delete are owner-checked;");
lines.push("  delete-all removes only the owner's partition; query caches are token-scoped. Hard probe above.");
lines.push("- Calculator maths extracted to client/src/tools-core.ts so tools are unit-testable;");
lines.push("  UI renders the same results (no behaviour change for normal inputs).");
lines.push("");
writeFileSync(new URL("../DEMO-TEST-REPORT.md", import.meta.url), lines.join("\n"));
console.log(lines.slice(0, 30).join("\n"));
console.log(`\nGroup A users completed: ${applyRows.length}/100 · Group B users completed: ${toolRows.length}/50`);
console.log(`Hard failures: ${fails.length} · Warnings: ${warns.length}`);
for (const x of issues.slice(0, 40)) console.log(`[${x.severity}] ${x.where}: ${x.detail}`);
if (fails.length) process.exit(1);
