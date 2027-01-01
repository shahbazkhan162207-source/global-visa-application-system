// Personal Report core — pure logic, runs on the user's device.
// Every fact is labelled Official / Estimate (user-entered) / Check official.
// Nothing is invented: no fees, work rules or success percentages are guessed.
import {
STUDY, JOB_CHANNELS, displayTitle, displayWarning, effectiveDaysLeft, effectiveStatus, fundingKind, verifiedFields, isFullyExpired,
type StudyListing, type JobChannel,
} from "./catalogue";
import { requirementFor, requirementLines } from "./requirements";
import {
  studyEligibility, workEligibility, type EligibilityState,
} from "./eligibility";
import { listingMatchesLevel } from "./field-groups";
import type { Quad } from "./i18n";
import { jobDeadlineFee, studyDeadlineFee } from "./deadline-fee-core";
const reportT = (q: Quad) => q[0];

export interface ReportInput {
  name: string;
  goal: "Study" | "Job" | "Both";
  level: string; // Bachelor / Master / PhD / Any
  field: string;
  education: string;
  marks: string;
  ielts: string; // e.g. "7.0", "Not taken yet", "MOI available"
  budgetPkr: string;
  fundingPref: "fully-funded" | "any";
  countries: string;
  trade: string;
  experience: string;
  documentsReady: string[]; // keys from DOC_KEYS
  monthlyLivingPkr: string; // user estimate, optional
  oneTimePkr: string; // user estimate: visa + ticket + medical, optional
  nationality?: string; // home country, for Pakistan-only route gating
}

export const DOC_KEYS: { key: string; label: string }[] = [
  { key: "passport", label: "Passport (valid 12+ months)" },
  { key: "degree", label: "Degree certificate" },
  { key: "transcript", label: "Transcript / marksheets" },
  { key: "ielts", label: "IELTS / language certificate" },
  { key: "cv", label: "CV" },
  { key: "sop", label: "SOP / motivation letter" },
  { key: "references", label: "Reference letters" },
  { key: "photo", label: "Passport photo" },
  { key: "bank", label: "Bank statement / funds proof" },
  { key: "experience", label: "Experience letters" },
];

export interface WorkRule {
  country: string;
  duringStudy: string;
  conditions: string;
  postStudy: string;
  source: string;
  checked: string;
}

const WC = "18 Dec 2026";
/** Student work rules verified against official sources 18 Dec 2026.
    Countries not listed here are reported as "check official" — never guessed. */
export const STUDENT_WORK_RULES: WorkRule[] = [
  { country: "United Kingdom", duringStudy: "Up to 20 hours/week in term time at degree level or above (10 hours below degree level); full-time in official vacations.", conditions: "Work condition is printed on your eVisa; no self-employment on a Student visa.", postStudy: "Graduate visa (apply in the UK before your Student visa expires, after completing an eligible course): length is decided by application date, not graduation or decision date — 2 years if you apply on or before 31 Dec 2026; 18 months if you apply on or after 1 Jan 2027 after a bachelor's, master's or other eligible non-doctoral course; 3 years after a PhD or other doctorate. Fee £937 plus Immigration Health Surcharge £2,070 (2 years) / £1,552.50 (18 months) / £3,105 (3 years). The Budget announcement about 2 years for high-compliance universities is not in the Immigration Rules yet.", source: "gov.uk/graduate-visa (official GOV.UK Graduate visa page)", checked: "29 Dec 2026" },
  { country: "Germany", duringStudy: "140 full working days or 280 half days (up to 4 hours) per calendar year; alternatively up to 20 hours/week in the lecture period.", conditions: "University student-assistant jobs do not count toward the limit; self-employment needs foreigners-authority permission.", postStudy: "18-month residence permit to seek qualified work after graduating (check official conditions).", source: "make-it-in-germany.com / Residence Act s.16b", checked: WC },
  { country: "Canada", duringStudy: "Up to 24 hours/week off campus during regular terms if eligible; unlimited during scheduled breaks; on-campus hours unlimited.", conditions: "Full-time at a DLI, programme started, off-campus work condition on study permit, SIN required.", postStudy: "Post-graduation work permit (PGWP) length depends on programme and current IRCC rules — check official.", source: "canada.ca (IRCC off-campus work)", checked: WC },
  { country: "Australia", duringStudy: "Up to 48 hours per fortnight while course is in session; unlimited in scheduled breaks; masters-by-research/PhD unlimited after course starts.", conditions: "No work before course starts; condition 8105 on visa grant letter/VEVO is final.", postStudy: "Temporary Graduate visa (subclass 485) — duration depends on qualification/region; check official.", source: "immi.homeaffairs.gov.au (Student visa subclass 500)", checked: WC },
  { country: "United States", duringStudy: "On-campus work up to 20 hours/week while school is in session, full-time in vacations. Off-campus work is very restricted (severe economic hardship / practical training only).", conditions: "F-1 status; practical training (CPT/OPT) must relate to your major and be authorised.", postStudy: "OPT 12 months per higher degree level; +24 months STEM OPT extension for qualifying STEM degrees.", source: "studyinthestates.dhs.gov (DHS/SEVP)", checked: WC },
  { country: "Hungary", duringStudy: "Up to 30 hours/week during term; full-time up to 90 days/year outside term.", conditions: "Study residence permit; tax number needed before working.", postStudy: "Up to 9 months residence permit to seek a job or start a business after graduating.", source: "Act XC of 2023 s.54 / OIF (Hungary immigration)", checked: WC },
  { country: "Italy", duringStudy: "Employee work up to 20 hours/week, maximum 1,040 hours/year on a study residence permit.", conditions: "Permit renewed only with exam progress; convert to work permit before expiry to work more.", postStudy: "9-12 month permit to look for work/start a business after graduating, or convert to a work permit outside quotas.", source: "DPR 394/1999 art.14 / Ministero dell'Interno", checked: WC },
  { country: "France", duringStudy: "Up to 964 hours/year (60% of annual legal working time), roughly 18-19 hours/week averaged.", conditions: "Long-stay student visa/residence card; employer declares hire to prefecture; no self-employment on student card.", postStudy: "Job-search/company-creation residence card route for graduates — check official conditions.", source: "service-public.gouv.fr (F2713)", checked: WC },
  { country: "Ireland", duringStudy: "Stamp 2: up to 20 hours/week in term time; up to 40 hours/week 1 Jun-30 Sep and 15 Dec-15 Jan.", conditions: "Full-time course on eligible list; Stamp 2A allows no work; no self-employment/business.", postStudy: "Stamp 1G graduate permission (Third Level Graduate Programme) — duration by award level; check official.", source: "irishimmigration.ie (Immigration Service Delivery)", checked: WC },
  { country: "New Zealand", duringStudy: "Up to 25 hours/week during study for eligible students (visas granted from 3 Nov 2025; older visas may say 20); full-time in scheduled holidays; research masters/PhD unlimited.", conditions: "Exact conditions on your eVisa are final; no self-employment.", postStudy: "Post-study work visa up to 3 years for bachelor degree or higher (conditions apply).", source: "immigration.govt.nz", checked: WC },
  { country: "Japan", duringStudy: "Up to 28 hours/week with permission for activity outside status; up to 8 hours/day in long school vacations.", conditions: "Permission required before starting (apply at airport on arrival or immigration office); adult-entertainment workplaces prohibited.", postStudy: "Job-hunting designated-activities status / change to work status — check official.", source: "Immigration Services Agency of Japan (isa.go.jp)", checked: WC },
  { country: "South Korea", duringStudy: "Part-time work permission required first. Weekday limits by level/Korean ability: bachelor 10-25 h/week, master/PhD 15-30 h/week (TOPIK standard met = higher limit); weekends/vacations uncapped if standard met.", conditions: "University confirmation + immigration permission before first shift; hours on your permit are final.", postStudy: "D-10 job-seeker visa route — check official conditions.", source: "hikorea.go.kr (Korea Immigration Service manual)", checked: WC },
  { country: "Qatar", duringStudy: "No general student part-time work right verified — do not plan income from work during study.", conditions: "Check official: university and hukoomi.gov.qa rules for your exact status.", postStudy: "Work requires an employer-sponsored work residence permit — check official.", source: "hukoomi.gov.qa (check official)", checked: WC },
  { country: "Saudi Arabia", duringStudy: "No general student part-time work right verified — do not plan income from work during study.", conditions: "Check official: university and Saudi government rules for your exact status.", postStudy: "Work requires employer sponsorship (work visa/Iqama) — check official.", source: "my.gov.sa (check official)", checked: WC },
  { country: "United Arab Emirates", duringStudy: "No general student part-time work right verified — do not plan income from work during study.", conditions: "Check official: university and u.ae rules for your exact status; some free-zone/student work permits exist case-by-case.", postStudy: "Work requires an employer work permit — check official.", source: "u.ae (check official)", checked: WC },
];

export function workRuleFor(country: string): WorkRule | null {
  const c = country.toLowerCase();
  return STUDENT_WORK_RULES.find((r) => c.includes(r.country.toLowerCase()) || r.country.toLowerCase().includes(c)) ?? null;
}

export interface RankedStudy { listing: StudyListing; score: number; fit: string; eligibility: EligibilityState; reasons: string[]; gaps: string[] }
export interface RankedJob { channel: JobChannel; score: number; fit: string; eligibility: EligibilityState; reasons: string[]; gaps: string[] }

const cleanAnswers = (a: Record<string, string>) =>
  Object.fromEntries(Object.entries(a).filter(([, v]) => v));
function qualFromEducation(education: string): string {
  const e = education.toLowerCase();
  if (/phd|doctorate|dphil/.test(e)) return "phd";
  if (/master|mphil|mba|msc|\bms\b|\bma\b|m\.phil/.test(e)) return "ms";
  if (/bachelor|\bbs\b|\bba\b|bsc|beng|mbbs|bds|pharmd|llb/.test(e)) return "bs";
  if (/diploma|\bdae\b/.test(e)) return "diploma";
  if (/fsc|intermediate|a-level|a level/.test(e)) return "fsc";
  if (/matric|o-level|o level|secondary/.test(e)) return "matric";
  return "";
}
function marksAndGpaBands(marks: string): { marks: string; gpa: string } {
  const nums = [...marks.matchAll(/\d+(?:\.\d+)?/g)].map((m) => Number(m[0]));
  const pct = nums.find((n) => n > 4 && n <= 100);
  const cgpa = nums.find((n) => n > 0 && n <= 4);
  return {
    marks: pct === undefined ? "" : pct >= 90 ? "m90" : pct >= 80 ? "m80" : pct >= 70 ? "m70" : pct >= 60 ? "m60" : pct >= 50 ? "m50" : "m40",
    gpa: cgpa === undefined ? "" : cgpa >= 3.5 ? "g35" : cgpa >= 3 ? "g30" : cgpa >= 2.5 ? "g25" : "g20",
  };
}
function ieltsAnswers(ielts: string): { ieltsDone: string; ieltsBand: string } {
  const n = Number(ielts.match(/\d+(?:\.\d+)?/)?.[0] ?? "");
  if (/not taken|no ielts|none/i.test(ielts)) return { ieltsDone: "no", ieltsBand: "" };
  if (/moi/i.test(ielts)) return { ieltsDone: "planned", ieltsBand: "" };
  if (n > 0 && n <= 9) return { ieltsDone: "yes", ieltsBand: n >= 7.5 ? "b75" : n >= 7 ? "b70" : n >= 6.5 ? "b65" : n >= 6 ? "b60" : n >= 5.5 ? "b55" : "b50" };
  return { ieltsDone: "", ieltsBand: "" };
}
const eligibilityFit = (state: EligibilityState) => state === "yes"
  ? "Eligible match — stated criteria met"
  : "Check official page — eligibility not confirmed yet";

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9 ]/g, " ");
function fieldMatch(field: string, hay: string[]): boolean {
  const f = norm(field).split(/\s+/).filter((w) => w.length > 3);
  if (!f.length) return false;
  const h = norm(hay.join(" "));
  return f.some((w) => h.includes(w));
}

export function rankStudy(rawInput: ReportInput, limit = 8): RankedStudy[] {
  /* Unknown level (e.g. "diploma" from another flow) means Any —
     never an empty report (100-demo-user test 30 Dec 2026). */
  const levelNorm = ["bachelor", "master", "phd"].includes(rawInput.level.trim().toLowerCase())
    ? rawInput.level.trim()[0]!.toUpperCase() + rawInput.level.trim().slice(1).toLowerCase()
    : "Any";
  const input: ReportInput = { ...rawInput, level: levelNorm === "Phd" ? "PhD" : levelNorm };
  const prefCountries = norm(input.countries).split(/\s+/).filter((w) => w.length > 3);
  const hasIelts = /\d/.test(input.ielts);
  const bands = marksAndGpaBands(input.marks);
  const answers = cleanAnswers({
    qual: qualFromEducation(input.education),
    level: input.level === "Any" ? "" : input.level.toLowerCase(),
    marks: bands.marks, gpa: bands.gpa,
    funding: input.fundingPref === "fully-funded" ? "fully-funded" : "",
    ...ieltsAnswers(input.ielts),
  });
  return STUDY
    .filter((s) => s.status !== "not-open-pakistan" && s.status !== "discontinued" && !isFullyExpired(s))
    .filter((s) => effectiveStatus(s) !== "closed")
    .filter((s) => input.level === "Any" || listingMatchesLevel(s, input.level.toLowerCase()) || /\ball\b/i.test(s.level))
    .filter((s) => !input.field || fieldMatch(input.field, [...verifiedFields(s), ...s.subjects]) || s.subjects.includes("All subjects"))
    .map((s) => {
      let score = 0; const reasons: string[] = []; const gaps: string[] = [];
      const kind = fundingKind(s);
      if (input.fundingPref === "fully-funded") {
        if (kind === "fully-funded") { score += 40; reasons.push("Fully funded (official funding text)"); }
        else gaps.push(`Funding is ${kind} — not fully funded`);
      } else if (kind === "fully-funded") { score += 25; reasons.push("Fully funded"); }
      else if (kind === "partial" || kind === "tuition-only") { score += 10; reasons.push(`Funding: ${kind}`); }
      if (fieldMatch(input.field, [...verifiedFields(s), ...s.subjects])) { score += 30; reasons.push(`Field match: ${input.field}`); }
      else if (input.field) gaps.push("Your exact field is not verified on this route — check the official programme list");
      if (input.level !== "Any" && norm(s.level).includes(norm(input.level))) { score += 15; reasons.push(`Level match: ${s.level}`); }
      else if (norm(s.level).includes("all")) { score += 8; reasons.push(`Open to levels: ${s.level}`); }
      if (prefCountries.length && prefCountries.some((c) => norm(s.country).includes(c))) { score += 12; reasons.push(`Preferred country: ${s.country}`); }
      const d = effectiveDaysLeft(s);
      if (s.deadlineChipLabel) { score += 6; reasons.push(s.deadlineChipLabel); }
      else if (d !== null && d >= 0) { score += d <= 60 ? 6 : 10; reasons.push(`Deadline in ${d} day(s)`); }
      if (s.budget === "Free to apply") { score += 8; reasons.push("Free to apply (official)"); }
      else if (s.budget === "Low") score += 4;
      const req = requirementFor(s);
      if (/^YES/.test(req.ieltsAnswer) && !hasIelts) gaps.push(`IELTS required (${req.ieltsOverall}) — you have not confirmed a score yet`);
      else if (hasIelts) { score += 5; reasons.push("You have an IELTS score to submit"); }
      if (effectiveStatus(s) === "upcoming") gaps.push("Upcoming only — exact dates not officially announced yet, not open to apply today");
      if (effectiveStatus(s) === "unconfirmed") gaps.push("Deadline not confirmed — check the official page before planning or paying anything");
      let verdict = studyEligibility(s, answers, reportT, { preferences: true, nationality: input.nationality });
      const capCheck = (note: string) => {
        verdict = { state: verdict.state === "yes" ? "check" : verdict.state,
          notes: [...new Set([...verdict.notes, note])] };
      };
      if (input.field && !fieldMatch(input.field, verifiedFields(s))) {
        capCheck(`Your exact field (${input.field}) is not verified on this route — confirm your programme on the official page.`);
      }
      if (input.level === "Bachelor" && (answers.qual === "fsc" || answers.qual === "diploma")) {
        capCheck("Your FSc subjects are not in this report — medical/engineering/computer programmes check subjects, so confirm yours on the official programme page.");
      }
      if (verdict.state === "yes") reasons.push(...verdict.notes);
      if (verdict.state === "check") gaps.push(...verdict.notes);
      return { listing: s, score, fit: eligibilityFit(verdict.state),
        eligibility: verdict.state,
        reasons: [...new Set(reasons)], gaps: [...new Set(gaps)] };
    })
    .filter((r) => r.eligibility !== "no")
    .filter((r) => input.fundingPref !== "fully-funded" || fundingKind(r.listing) === "fully-funded")
    .sort((a, b) => a.eligibility === b.eligibility
      ? b.score - a.score : a.eligibility === "yes" ? -1 : 1)
    .slice(0, limit);
}

export function rankJobs(input: ReportInput, limit = 5): RankedJob[] {
  const prefCountries = norm(input.countries).split(/\s+/).filter((w) => w.length > 3);
  const qual = qualFromEducation(input.education);
  const expYears = Number(input.experience.match(/\d+(?:\.\d+)?/)?.[0] ?? "");
  const answers = cleanAnswers({
    jobQual: qual === "bs" || qual === "ms" || qual === "phd" ? "degree" : qual,
    experience: /no experience|none|fresher/i.test(input.experience) ? "none"
      : expYears >= 3 ? "much" : expYears > 0 ? "some" : "",
    trade: input.trade,
    jobLanguage: /\d/.test(input.ielts) ? "good" : "",
  });
  return JOB_CHANNELS
    .filter((j) => !(input.trade || input.field)
      || fieldMatch(input.trade || input.field, j.trades) || j.trades.includes("All trades"))
    .map((j) => {
    let score = 0; const reasons: string[] = []; const gaps: string[] = [];
    if (fieldMatch(input.trade || input.field, j.trades)) { score += 40; reasons.push(`Trade/field match: ${input.trade || input.field}`); }
    if (prefCountries.length && j.countries.some((c) => prefCountries.some((p) => norm(c).includes(p)))) { score += 15; reasons.push("Preferred country covered"); }
    if (j.sector !== "private") { score += 10; reasons.push("Government/official route"); }
    const exactTrade = j.trades.find((tr) => tr.toLowerCase() === input.trade.trim().toLowerCase());
    let verdict = workEligibility(j, answers, reportT,
      exactTrade ? { wantedTrades: [exactTrade] } : undefined);
    if ((input.trade || input.field) && j.trades.includes("All trades")
        && !fieldMatch(input.trade || input.field, j.trades.filter((tr) => tr !== "All trades"))) {
      verdict = { state: verdict.state === "yes" ? "check" : verdict.state,
        notes: [...verdict.notes, "General channel — the exact job advert must match your trade and qualification. Check it before applying."] };
    }
    if (verdict.state === "yes") reasons.push(...verdict.notes);
    if (verdict.state === "check") gaps.push(...verdict.notes);
    return { channel: j, score, fit: eligibilityFit(verdict.state),
      eligibility: verdict.state,
      reasons: [...new Set(reasons)], gaps: [...new Set(gaps)] };
  })
    .filter((r) => r.eligibility !== "no")
    .sort((a, b) => a.eligibility === b.eligibility
      ? b.score - a.score : a.eligibility === "yes" ? -1 : 1)
    .slice(0, limit);
}

/** Which CV style suits this destination/purpose (professional convention,
    labelled as guidance — the official call is always final). */
export function cvSuitability(country: string, level: string): string {
  const c = country.toLowerCase();
  const academic = /phd|research/i.test(level);
  if (academic) return "Academic CV (publications, research, conferences first; no photo unless the call asks)";
  if (/germany|hungary|italy|france|netherlands|poland|portugal|romania|serbia|slovakia|sweden|europe/.test(c))
    return "Europass-style CV with photo (EU convention), 1-2 pages, plain-text skills for ATS";
  if (/united arab|saudi|qatar|lebanon/.test(c))
    return "Professional CV with photo + nationality/visa-status line (Gulf convention)";
  if (/united kingdom|canada|united states|australia|new zealand|ireland/.test(c))
    return "No-photo CV/resume, achievement bullets with numbers, ATS plain text";
  return "Professional 1-2 page CV; follow the photo/format rule in the official call";
}

const money = (v: string) => {
  const n = Number(v.replace(/[^0-9.]/g, ""));
  return Number.isFinite(n) && n > 0 ? n : null;
};
const pkr = (n: number) => `Rs ${Math.round(n).toLocaleString("en-PK")}`;

export function buildReportText(input: ReportInput, generatedOn: string, testMark = false): string {
  const study = input.goal !== "Job" ? rankStudy(input) : [];
  const jobs = input.goal !== "Study" ? rankJobs(input) : [];
  const ready = new Set(input.documentsReady);
  const missing = DOC_KEYS.filter((d) => !ready.has(d.key));
  const monthly = money(input.monthlyLivingPkr);
  const oneTime = money(input.oneTimePkr);
  const L: string[] = [];
  L.push(`# Personal Report${testMark ? " (TEST SAMPLE)" : ""} — ${input.name || "Your name"}`);
  L.push(`Generated ${generatedOn}. Guidance only: you apply and pay yourself on official websites. No agent, no partnership, no success percentage is promised — admission and visa decisions belong to the university/authority.`);
  L.push(`Labels: [Official] = from the official source named. [Estimate] = your own entered figure. [Check official] = not verified here; confirm on the official site before paying.`);
  L.push("");
  L.push("## 1. Your profile (as confirmed by you)");
  L.push(`- Goal: ${input.goal}${input.level !== "Any" ? `, level ${input.level}` : ""}${input.field ? `, field ${input.field}` : ""}`);
  if (input.education) L.push(`- Education: ${input.education}${input.marks ? ` (${input.marks})` : ""}`);
  L.push(`- IELTS/language: ${input.ielts || "not confirmed"}`);
  if (input.budgetPkr) L.push(`- Budget you stated: ${input.budgetPkr} [Estimate — your figure]`);
  L.push(`- Funding preference: ${input.fundingPref === "fully-funded" ? "fully funded only" : "any funding"}`);
  if (input.countries) L.push(`- Preferred countries: ${input.countries}`);
  if (input.trade) L.push(`- Trade/profession: ${input.trade}${input.experience ? `, experience ${input.experience}` : ""}`);
  L.push(`- Documents ready: ${DOC_KEYS.filter((d) => ready.has(d.key)).map((d) => d.label).join("; ") || "none confirmed yet"}`);
  L.push("");
  if (input.goal !== "Job" && study.length === 0) {
    L.push("## 2. Study choices checked against your eligibility");
    L.push("No eligible study choice to show for these answers yet. Options you are not eligible for are hidden, never shown as if you could apply. Change one answer (level, field, funding or country) or improve the missing piece first (previous qualification, marks/GPA, IELTS), then make the report again. Selection is never guaranteed.");
    L.push("");
  }
  if (study.length) {
    L.push("## 2. Study choices checked against your eligibility (eligible first)");
    L.push("Only options you are eligible for, plus clearly labelled check-official-page options, are shown. Ineligible options are hidden. Ranking inside each group uses your field, level, funding preference, preferred countries, deadline and application cost. This is not an admission chance.");
    study.forEach((r, i) => {
      const s = r.listing;
      L.push("");
      L.push(`### ${i + 1}. ${displayTitle(s)} — ${s.country} (${r.fit})`);
      L.push(`- Your eligibility: ${r.fit}.`);
      L.push(`- Institution/route: ${s.institution}; level ${s.level}; subjects ${s.subjects.join(", ")}`);
      L.push(`- Funding [Official]: ${s.funding}`);
      L.push(`- Deadline / apply timing: ${studyDeadlineFee(s).deadline}`);
      L.push(`- Applying fee: ${studyDeadlineFee(s).applicationFee}`);
      L.push(`- Budget level (not applying fee): ${s.budget}${s.tuitionNote ? `; tuition / total cost (not applying fee): ${s.tuitionNote}` : ""}`);
      if (displayWarning(s)) L.push(`- ${displayWarning(s)}`);
      L.push(`- Eligibility: ${s.eligibility}`);
      L.push(`- Documents + IELTS each and every detail:`);
      for (const line of requirementLines(s)) L.push(`  - ${line}`);
      if (r.reasons.length) L.push(`- Why it fits you: ${r.reasons.join("; ")}`);
      if (r.gaps.length) L.push(`- Gaps to fix: ${r.gaps.join("; ")}`);
      L.push(`- CV that suits this: ${cvSuitability(s.country, input.level === "PhD" ? "PhD" : "")}`);
      L.push(`- Steps: ${s.steps.join(" -> ")}`);
      L.push(`- Apply yourself (official): ${s.url}`);
      L.push(`- Source: ${s.source}; last checked ${s.lastChecked}`);
    });
    L.push("");
    L.push("## 3. Work during study + after study (by destination)");
    const countries = [...new Set(study.map((r) => r.listing.country))];
    for (const c of countries) {
      const w = workRuleFor(c);
      L.push("");
      L.push(`### ${c}`);
      if (w) {
        L.push(`- During study [Official]: ${w.duringStudy}`);
        L.push(`- Conditions: ${w.conditions}`);
        L.push(`- After study: ${w.postStudy}`);
        L.push(`- Source: ${w.source}; checked ${w.checked}. Rules change — confirm before you rely on work income.`);
      } else {
        L.push(`- [Check official] Work-during-study hours for ${c} are not verified in this report. Do not plan income until you confirm on the official immigration site for ${c}.`);
      }
    }
  }
  if (input.goal !== "Study" && jobs.length === 0) {
    L.push("");
    L.push("## 4. Job channels checked against your eligibility");
    L.push("No eligible job channel to show for these answers yet. Channels that do not match your trade or qualification are hidden. Change your trade/country or improve the missing piece first (skill/diploma certificate, experience letters, English, real employer offer), then make the report again. Never pay anyone for a job.");
  }
  if (jobs.length) {
    L.push("");
    L.push("## 4. Job channels checked against your eligibility (eligible first)");
    jobs.forEach((r, i) => {
      const j = r.channel;
      L.push("");
      L.push(`### ${i + 1}. ${j.title} (${r.fit})`);
      L.push(`- Your eligibility: ${r.fit}.`);
      L.push(`- Countries: ${j.countries.join(", ")}; trades: ${j.trades.join(", ")}`);
      L.push(`- Salary (paid to you, not a fee): ${j.salaryNote}`);
      L.push(`- Deadline / apply timing: ${jobDeadlineFee(j).deadline}`);
      L.push(`- Applying fee: ${jobDeadlineFee(j).applicationFee}`);
      if (r.reasons.length) L.push(`- Why it fits you: ${r.reasons.join("; ")}`);
      if (r.gaps.length) L.push(`- Check / fix first: ${r.gaps.join("; ")}`);
      L.push(`- CV that suits this: ${cvSuitability(j.countries[0] ?? "", "")}`);
      L.push(`- How: ${j.how.join(" -> ")}`);
      L.push(`- Scam check: ${j.scamCheck}`);
      L.push(`- Official: ${j.url} (source ${j.source}; last checked ${j.lastChecked})`);
    });
  }
  L.push("");
  L.push("## 5. Expense picture (total vs your personal expense)");
  L.push("- Covered by funding [Official]: exactly what each opportunity above states under Funding — tuition/stipend/housing only where the official text says so. Anything not stated is not covered.");
  L.push(`- Applying fees: shown per opportunity above (FREE only where official; otherwise exact fee or check official page). Visa, medical, ticket and first-month costs are [Check official] unless you entered your own estimate below.`);
  if (monthly || oneTime) {
    L.push(`- Your personal expense estimate [Estimate — your figures]:${oneTime ? ` one-time ${pkr(oneTime)}` : ""}${monthly ? `; living ${pkr(monthly)}/month = ${pkr(monthly * 12)}/year` : ""}${monthly && oneTime ? `; first-year personal total about ${pkr(oneTime + monthly * 12)}` : ""}.`);
    L.push("- Monthly/one-time figures software ke andaza (masalan) se shuru hue thay — apne mulk ke asal kharchay se badal kar dobara banayein. If your scholarship pays a monthly stipend, subtract it from the living figure above. Never borrow against expected part-time work income.");
  } else {
    L.push("- Living/one-time khali hai, is liye personal total nahi banaya. Builder mein software ka andaza (Rs 1,80,000 mahina, Rs 4,50,000 one-time) wapas likhein ya apna kharcha likhein.");
  }
  L.push("");
  L.push("## 6. Document checklist + CV suitability");
  for (const d of DOC_KEYS) L.push(`- [${ready.has(d.key) ? "READY" : "MISSING"}] ${d.label}`);
  L.push(`- CV guidance: ${cvSuitability(input.countries || study[0]?.listing.country || "", input.level)}. Keep one master CV; tailor the summary and skills order per opportunity. Never add anything you cannot prove with a document.`);
  L.push("");
  L.push("## 7. Timeline and next steps");
  const dated = study.filter((r) => r.listing.deadline).sort((a, b) => (a.listing.deadline ?? "").localeCompare(b.listing.deadline ?? ""));
  if (dated.length) for (const r of dated) L.push(`- ${displayTitle(r.listing)}: ${studyDeadlineFee(r.listing).deadline} Applying fee: ${studyDeadlineFee(r.listing).applicationFee}`);
  else L.push("- No fixed verified deadlines in your shortlist — check each official call for its cycle dates.");
  L.push("- Next 7 days: confirm missing documents, book IELTS if required, shortlist your top 3 and open their official pages.");
  L.push("- Next 30 days: tailor CV + SOP per opportunity, ask referees early, submit the earliest deadline first — yourself, on the official portal.");
  L.push("");
  L.push("## 8. Missing items");
  L.push(missing.length ? missing.map((d) => `- ${d.label}`).join("\n") : "- Nothing missing from the standard checklist. Still confirm each official call's exact list.");
  if (!/\d/.test(input.ielts)) L.push("- IELTS/language score not confirmed — many routes require it; an MOI letter helps only where the official call accepts it.");
  L.push("");
  L.push("## 9. Scam warnings");
  L.push("- No agent can guarantee admission, scholarship or visa. Anyone promising a success percentage is lying.");
  L.push("- Pay only on official government/university portals. Never pay a personal account, never share passport/ID numbers, passwords or OTP codes.");
  L.push("- Check the domain letter by letter before paying. Free official routes never need a middleman fee.");
  L.push("");
  L.push("Report generated on your device from your confirmed profile and the verified catalogue. Official pages are final — re-check fees, deadlines and work rules on the official site on the day you apply.");
  return L.join("\n");
}

export const TEST_REPORT_INPUT: ReportInput = {
  name: "TEST Candidate", goal: "Both", level: "Master", field: "Computer Science",
  education: "BS Computer Science (TEST)", marks: "CGPA 3.4/4.0 (TEST)", ielts: "6.5 (TEST)",
  budgetPkr: "Rs 15,00,000", fundingPref: "fully-funded", countries: "Germany Hungary",
  trade: "Software developer", experience: "2 years (TEST)",
  documentsReady: ["passport", "degree", "transcript", "cv", "photo"],
  monthlyLivingPkr: "180000", oneTimePkr: "450000",
};
