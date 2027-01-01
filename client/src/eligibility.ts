/* Eligibility gating (owner order 24 Dec 2026):
   "jo dekh raha ha ya apply kr raha ha wo eligible ha ya nhi,
    agr ha tab dekhana ha usa."
   Every university / visa option / route is checked against the
   person's own answers BEFORE it is shown:
   - "yes"   = every criterion stated in our verified catalogue is met.
   - "check" = no stated criterion is failed, but some criterion is
               not stated in the catalogue / is programme-dependent —
               shown only with a clear "Check official page" label,
               never presented as confirmed eligible.
   - "no"    = a stated criterion is not met — hidden completely in
               personalised results (Guide, scan matches, spotlight).
   Nothing is invented: unknown criteria are never guessed, and no
   success percentage or guarantee is ever produced. Guidance only. */
import type { Quad } from "./i18n";
import {
  effectiveStatus, fundingKind, isFullyExpired, laterDeadlineOpen,
  type JobChannel, type StudyListing,
} from "./catalogue";
import { requirementFor } from "./requirements";
import { scopedGet, scopedSet } from "./device-owner";
import { exactSubfieldsOf, listingMatchesFieldSelection, listingMatchesLevel, listingMatchesSubfield, parseSelection } from "./field-groups";

export type EligibilityState = "yes" | "check" | "no";
export interface EligibilityVerdict { state: EligibilityState; notes: string[] }
type T = (q: Quad) => string;
const q = (en: string, ur: string): Quad => [en, ur, en, en];

export function eligibilityBadge(state: EligibilityState, t: T): string {
  return state === "yes"
    ? t(["✓ Eligible match — stated criteria met", "✓ Eligible match — stated criteria pooray hain", "✓ اہل میل — بیان کردہ معیار پورے ہیں", "✓ تطابق مؤهل — المعايير المذكورة مستوفاة"])
    : state === "check"
      ? t(["Check official page — eligibility not confirmed yet", "Official page check karein — eligibility abhi confirm nahi", "سرکاری صفحہ چیک کریں — اہلیت ابھی تصدیق شدہ نہیں", "تحقق في الصفحة الرسمية — الأهلية غير مؤكدة بعد"])
      : t(["Not eligible for you now", "Abhi aap ke liye eligible nahi", "ابھی آپ کے لیے اہل نہیں", "غير مؤهل لك الآن"]);
}
export const eligibilityBadgeClass = (state: EligibilityState): string =>
  state === "yes"
    ? "rounded-full bg-[#15803d] px-3 py-1.5 text-xs font-extrabold text-white"
    : state === "check"
      ? "rounded-full bg-[#a67c1f]/20 px-3 py-1.5 text-xs font-extrabold text-[var(--amber)]"
      : "rounded-full bg-[#b3261e] px-3 py-1.5 text-xs font-extrabold text-white";

/* The person's eligibility answers are kept on this device only
   so catalogue/browse pages can hide
   routes the person is not eligible for and label the rest honestly.
   Preference answers (country/field/funding) are stored too but
   browse pages only apply the personal criteria — see `preferences`. */
const LS_KEY = "gvas-eligibility-v1";
export function saveEligibilityAnswers(door: string, answers: Record<string, string>): void {
  try {
    const raw = scopedGet(LS_KEY);
    const all = raw ? (JSON.parse(raw) as Record<string, Record<string, string>>) : {};
    all[door] = { ...answers };
    scopedSet(LS_KEY, JSON.stringify(all));
  } catch { /* private mode — gating still works inside the Guide */ }
}
export function loadEligibilityAnswers(door: string): Record<string, string> | null {
  try {
    const raw = scopedGet(LS_KEY);
    if (!raw) return null;
    const all = JSON.parse(raw) as Record<string, Record<string, string>>;
    const a = all[door];
    return a && Object.keys(a).length ? a : null;
  } catch { return null; }
}
export const eligibilityBanner = (hasAnswers: boolean, t: T): string => hasAnswers
  ? t(["Eligibility checked against your answers: routes you are not eligible for are hidden. “Check official page” means some criteria are not stated in our catalogue — confirm there before applying. No guarantee anywhere.",
       "Eligibility aap ke jawabon se check ki gayi hai: jin routes ke liye aap eligible nahi, woh chhupaye gaye hain. “Official page check karein” ka matlab hai kuch criteria catalogue mein nahi — apply se pehle wahan confirm karein. Guarantee kahin nahi.",
       "اہلیت آپ کے جوابوں سے چیک کی گئی ہے: جن راستوں کے لیے آپ اہل نہیں وہ چھپائے گئے ہیں۔ ضمانت کہیں نہیں۔",
       "تم فحص الأهلية مقابل إجاباتك: المسارات غير المؤهلة لك مخفية. لا ضمان في أي مكان."])
  : t(["Eligibility not checked yet — nothing below is shown as eligible for you. Answer the simple questions from Home (1 minute) and we will hide every option you are not eligible for. Until then, check the official page of anything you open.",
       "Eligibility abhi check nahi hui — neeche kuch bhi aap ke liye eligible nahi dikhaya gaya. Home se asaan sawalon ke jawab dein (1 minute) aur hum har woh option chhupa denge jis ke liye aap eligible nahi. Tab tak, jo kholein us ka official page check karein.",
       "اہلیت ابھی چیک نہیں ہوئی — نیچے کچھ بھی آپ کے لیے اہل نہیں دکھایا گیا۔",
       "لم تُفحص الأهلية بعد — لا شيء أدناه يُعرض كمؤهل لك."]);

/* "Show all routes" really means ALL (owner report 29 Dec 2026):
   personalised lists hide "no" routes, but an explicit show-all tap
   shows them too — still labelled "Not eligible for you now", never
   presented as eligible. Closed/discontinued/not-open warnings are
   never hidden either way (warningOnly). */
export function eligibilityHidesRoute(
  hasAnswers: boolean, state: EligibilityState, showAll: boolean, warningOnly = false,
): boolean {
  return hasAnswers && state === "no" && !showAll && !warningOnly;
}
export const showAllEligibilityBanner = (t: T): string => t([
  "Show all is ON: every route is shown, including ones you are not eligible for — those carry a red “Not eligible for you now” label with the reason. Do not apply or pay for a route with that label; fix the missing piece first, or choose an eligible/check-official route.",
  "Show all ON hai: saaray routes dikh rahe hain, jin ke liye aap eligible nahi woh bhi — un par laal “Abhi aap ke liye eligible nahi” label wajah ke saath hai. Us label wale route par apply ya payment na karein; pehle kami puri karein, ya eligible/check-official route choose karein.",
  "سب دکھائیں آن ہے: ہر راستہ دکھ رہا ہے، جن کے لیے آپ اہل نہیں وہ بھی — ان پر سرخ لیبل وجہ کے ساتھ ہے۔ اس لیبل والے راستے پر اپلائی یا ادائیگی نہ کریں۔",
  "إظهار الكل يعمل: كل المسارات ظاهرة، بما فيها غير المؤهلة لك — تحمل ملصقاً أحمر مع السبب. لا تقدّم أو تدفع لمسار بهذا الملصق.",
]);

/* ---------------- Study ---------------- */
const MARKS_BAND: Record<string, [number, number]> = { m90: [90, 100], m80: [80, 89], m70: [70, 79], m60: [60, 69], m50: [50, 59], m40: [0, 49] };
const GPA_BAND: Record<string, [number, number]> = { g35: [3.5, 4], g30: [3.0, 3.49], g25: [2.5, 2.99], g20: [0, 2.49] };
const IELTS_BAND: Record<string, number> = { b75: 7.5, b70: 7.0, b65: 6.5, b60: 6.0, b55: 5.5, b50: 5.0 };
const QUAL_RANK: Record<string, number> = { matric: 1, fsc: 2, diploma: 2, bs: 3, ms: 4, phd: 5 };
const FUNDING_KINDS: Record<string, string[]> = {
  "fully-funded": ["fully-funded"], partial: ["partial"], tuition: ["tuition-only"],
  "discount-check": ["discount", "check-official"], "self-funded": ["self-funded"],
};

export function studyEligibility(
  s: StudyListing, answers: Record<string, string>, t: T,
  opts?: { preferences?: boolean; nationality?: string },
): EligibilityVerdict {
  const notes: string[] = [];
  let state: EligibilityState = "yes";
  const downgrade = (to: "check" | "no") => { if (to === "no" || state === "yes") state = to; };
  const fail = (note: Quad): EligibilityVerdict => ({ state: "no", notes: [t(note)] });

  /* Pakistan-only routes (found in the 100 demo-user test,
     30 Dec 2026): CSC via HEC, US–Pakistan Knowledge Corridor and
     the DAAD Pakistan programmes page are for Pakistani nationals.
     A known non-Pakistani nationality must never see them as an
     option; unknown nationality stays check-official via notes. */
  const PAKISTAN_ONLY_STUDY = new Set([
    "csc-china-hec", "us-pak-knowledge-corridor", "daad-database",
  ]);
  if (PAKISTAN_ONLY_STUDY.has(s.id) && opts?.nationality && opts.nationality !== "Pakistan") {
    return fail(q("This route is only for Pakistani nationals — it is hidden for your nationality. Look at the other routes for this country.",
      "Yeh route sirf Pakistani nationals ke liye hai — aap ki nationality ke liye chhupaya gaya hai. Is mulk ke doosre routes dekhein."));
  }

  const status = effectiveStatus(s);
  if (status === "closed" || status === "discontinued" || status === "not-open-pakistan" || isFullyExpired(s)) {
    return fail(q("Not open to apply now — do not pay anyone for this route.", "Abhi apply ke liye open nahi — is route ke liye kisi ko paisay na dein."));
  }
  /* Split deadline (EMLE, 31 Dec 2026): once the non-European date
     passes, only European-category passports (EU Member State or
     North Macedonia, Serbia, Iceland, Liechtenstein, Norway,
     Türkiye — official EMLE category list) can still apply, to
     15 Jan 2027. Everyone else, Pakistan included, is closed. */
  if (s.id === "emle-erasmus" && laterDeadlineOpen(s)) {
    const EUROPEAN = new Set([
      "Austria", "Belgium", "Bulgaria", "Croatia", "Cyprus", "Czechia",
      "Denmark", "Estonia", "Finland", "France", "Germany", "Greece",
      "Hungary", "Ireland", "Italy", "Latvia", "Lithuania", "Luxembourg",
      "Malta", "Netherlands", "Poland", "Portugal", "Romania", "Slovakia",
      "Slovenia", "Spain", "Sweden",
      "North Macedonia", "Serbia", "Iceland", "Liechtenstein", "Norway",
      "Turkey (Türkiye)", "Türkiye", "Turkey",
    ]);
    if (opts?.nationality && !EUROPEAN.has(opts.nationality)) {
      return fail(q("Non-European deadline passed 31 December 2026 — only European applicants remain open to 15 January 2027. Do not pay anyone claiming late entry.",
        "Non-European deadline 31 December 2026 guzar gayi — sirf European applicants 15 January 2027 tak open hain. Late entry ka wada karne wale ko paisay na dein."));
    }
    if (!opts?.nationality) {
      downgrade("check");
      notes.push(t(q("Non-European deadline passed 31 December 2026; European applicants only to 15 January 2027 — check your category on the official EMLE page.",
        "Non-European deadline 31 December 2026 guzar gayi; sirf European applicants 15 January 2027 tak — apni category official EMLE page par check karein.")));
    }
  }
  if (status === "upcoming") {
    downgrade("check");
    notes.push(t(q("Upcoming — not open yet. Prepare documents; apply only when the official call opens.", "Upcoming hai — abhi open nahi. Documents tayyar karein; official call khulne par hi apply karein.")));
  }

  /* Preference criteria (Guide only): field family (exact course or
     a related course in the same field, 27 Dec 2026), level and
     funding type must match what the person chose. */
  if (opts?.preferences) {
    if (answers.field && !parseSelection(answers.field).includes("all") && !listingMatchesFieldSelection(s, answers.field, answers.subfield)) {
      return fail(q("Not your chosen field.", "Aap ki chosen field nahi hai."));
    }
    if (answers.level && answers.level !== "all" && !listingMatchesLevel(s, answers.level)) {
      return fail(q("Not your chosen level.", "Aap ka chosen level nahi hai."));
    }
    const kinds = answers.funding ? FUNDING_KINDS[answers.funding] : undefined;
    if (kinds && !kinds.includes(fundingKind(s))) {
      return fail(q("Not your chosen funding type.", "Aap ki chosen funding type nahi hai."));
    }
  }

  /* Qualification vs the route's OWN level(s). In the Guide the
     chosen level is used; on browse/scan pages a multi-level route
     is judged at the highest level this person can enter, and a
     route whose lowest level is above their qualification is
     hidden (e.g. FSc holder never sees a Master-only route). */
  const qual = QUAL_RANK[answers.qual ?? ""] ?? 0;
  const LEVEL_NEED: Record<string, number> = { foundation: 1, diploma: 2, bachelor: 2, master: 3, phd: 4 };
  const routeLevels = ["foundation", "diploma", "bachelor", "master", "phd"]
    .filter((lv) => listingMatchesLevel(s, lv));
  const chosenLevel = opts?.preferences && answers.level && answers.level !== "all" ? answers.level : "";
  const enterable = routeLevels.filter((lv) => !qual || (LEVEL_NEED[lv] ?? 99) <= qual);
  const level = chosenLevel && routeLevels.includes(chosenLevel)
    ? chosenLevel
    : enterable[enterable.length - 1] ?? routeLevels[0] ?? chosenLevel;
  if (!qual) {
    downgrade("check");
    notes.push(t(q("Eligibility check not done — answer the qualification questions from Home so we can hide routes you cannot apply to.", "Eligibility check nahi hua — Home se qualification sawalon ke jawab dein taake woh routes chhupayein jahan aap apply nahi kar sakte.")));
  } else if (routeLevels.length && qual < Math.min(...routeLevels.map((lv) => LEVEL_NEED[lv] ?? 99))) {
    return fail(q("Complete the previous qualification first for this level.", "Is level ke liye pehle pichhli qualification mukammal karein."));
  } else if (!routeLevels.length) {
    downgrade("check");
    notes.push(t(q("The level of this route is not stated clearly in our catalogue — check the official page against your qualification.", "Is route ki level catalogue mein saaf nahi likhi — apni qualification official page se check karein.")));
  }
  if (answers.qual === "diploma" && level === "bachelor") {
    downgrade("check");
    notes.push(t(q("DAE/diploma entry to a Bachelor programme is programme-dependent — confirm your diploma is accepted on the official programme page.", "DAE/diploma se Bachelor entry programme par hai — official programme page par confirm karein ke aap ka diploma accept hota hai.")));
  }

  /* FSc subjects vs field (Bachelor entry). */
  const subjects = answers.fscSubjects ?? "";
  const subfield = answers.subfield ?? "";
  const tickedSubs = exactSubfieldsOf(subfield);
  if (subjects && level === "bachelor") {
    const clinical = tickedSubs.some((id) => ["doctor", "dentist", "pharmacy"].includes(id)) || (s.medicalFields?.length ?? 0) > 0;
    if (clinical && subjects !== "pre-medical") {
      // Exact clinical course chosen: a route verified for that exact
      // course needs Pre-Medical. A related same-field route (27 Dec
      // 2026 expansion) is judged on its own criteria, not hidden
      // just because the exact course would need Pre-Medical.
      if (opts?.preferences && tickedSubs.some((id) => ["doctor", "dentist", "pharmacy"].includes(id))
        && listingMatchesSubfield(s, subfield)) {
        return fail(q("MBBS/BDS/PharmD normally requires Pre-Medical (Biology, Chemistry, Physics) in FSc — your subjects do not match. Confirm any exception on the official programme page before spending money.", "MBBS/BDS/PharmD ke liye aam tor par FSc mein Pre-Medical (Biology, Chemistry, Physics) chahiye — aap ke subjects match nahi karte. Paisay lagane se pehle koi exception official programme page par confirm karein."));
      }
      downgrade("check");
      notes.push(t(q("Medical programmes normally need Pre-Medical subjects — check the official programme page for your subjects.", "Medical programmes ke liye aam tor par Pre-Medical chahiye — apne subjects official programme page par check karein.")));
    }
    if (parseSelection(answers.field).includes("engineering") && listingMatchesFieldSelection(s, "engineering") && (subjects === "commerce" || subjects === "arts")) {
      downgrade("check");
      notes.push(t(q("Engineering Bachelor programmes normally need Pre-Engineering / Maths subjects — your FSc subjects may not qualify. Check the official programme page (some routes allow a bridging/foundation year).", "Engineering Bachelor ke liye aam tor par Pre-Engineering / Maths subjects chahiye — aap ke FSc subjects qualify na karein. Official programme page check karein (kuch routes mein bridging/foundation saal hota hai).")));
    }
    if (parseSelection(answers.field).includes("computer") && listingMatchesFieldSelection(s, "computer") && subjects === "arts") {
      downgrade("check");
      notes.push(t(q("Computer Bachelor programmes often need Maths in FSc — check the official programme page for your subjects.", "Computer Bachelor mein aksar FSc Maths chahiye — apne subjects official programme page par check karein.")));
    }
  }

  const req = requirementFor(s);

  /* Marks % (FSc/Intermediate band vs stated minimum) — only for
     entry levels where FSc marks are the deciding record. */
  const marks = ["foundation", "diploma", "bachelor"].includes(level)
    ? MARKS_BAND[answers.marks ?? ""] : undefined;
  let statedMarks: number | null = s.minMarks;
  if (statedMarks === null) {
    const pcts = [...new Set([...req.minMarks.matchAll(/(\d{2,3})\s*%/g)].map((m) => Number(m[1])))];
    if (pcts.length === 1) statedMarks = pcts[0] ?? null;
    else if (pcts.length > 1) {
      /* Level-dependent stated minima (e.g. 70/75/90): pick the one
         the text ties to this level/field; otherwise stay "check". */
      // The high medical minimum (e.g. 90% for Medicine/Dentistry)
      // applies only when the person actually chose a medical
      // field — a multi-field route must not hide itself from a
      // Computer/Business/etc. applicant because it also lists
      // medical programmes (found 27 Dec 2026: Türkiye IsDB route
      // hidden from a CS applicant by the 90% medical minimum).
      if (/medicine|dentistry|pharmacy/i.test(req.minMarks) && parseSelection(answers.field).includes("medical") && level === "bachelor") statedMarks = Math.max(...pcts);
      else if ((level === "master" || level === "phd") && /master|phd/i.test(req.minMarks)) statedMarks = pcts.find((p) => p >= 70 && p <= 80) ?? null;
      else if (level === "bachelor") statedMarks = Math.min(...pcts);
    }
  }
  if (marks && statedMarks !== null) {
    if (statedMarks > marks[1]) return fail(q(`Needs about ${statedMarks}% marks — above your band, so this route is hidden.`, `Takreeban ${statedMarks}% marks chahiye — aap ke band se zyada hai, is liye yeh route chhupaya gaya hai.`));
    if (statedMarks > marks[0]) { downgrade("check"); notes.push(t(q(`This route states about ${statedMarks}% minimum — your exact percentage decides. Check the official page.`, `Is route mein takreeban ${statedMarks}% minimum likha hai — aap ka exact percentage faisla karega. Official page check karein.`))); }
    else notes.push(t(q(`Marks match: stated minimum about ${statedMarks}%, your band is above it.`, `Marks match: stated minimum takreeban ${statedMarks}%, aap ka band us se upar hai.`)));
  } else if (marks) {
    downgrade("check");
    notes.push(t(q("Minimum marks for this route are not stated in our catalogue — check the official programme page against your percentage before applying.", "Is route ke minimum marks catalogue mein nahi likhe — apply se pehle apna percentage official programme page se check karein.")));
  } else if (["foundation", "diploma", "bachelor"].includes(level) && qual) {
    downgrade("check");
    notes.push(t(q("Your marks percentage is not in the answers we checked — confirm it against the minimum on the official programme page.", "Aap ka marks percentage checked jawabon mein nahi hai — official programme page ke minimum se confirm karein.")));
  }

  /* GPA band vs stated GPA minimum — Master/PhD entry only. */
  const gpa = level === "master" || level === "phd" ? GPA_BAND[answers.gpa ?? ""] : undefined;
  const gpaNums = [...`${req.minMarks} ${s.eligibility}`.matchAll(/(?:GPA|CGPA)[^0-9]{0,24}([0-4]\.[0-9]{1,2})/gi)]
    .map((m) => parseFloat(m[1] ?? "0")).filter((n) => n > 0);
  const needGpa = gpaNums.length ? (level === "phd" ? Math.max(...gpaNums) : Math.min(...gpaNums)) : null;
  if (gpa && needGpa !== null) {
    if (needGpa > gpa[1]) return fail(q(`Needs GPA ${needGpa} minimum — above your band, so this route is hidden.`, `GPA ${needGpa} minimum chahiye — aap ke band se zyada hai, is liye yeh route chhupaya gaya hai.`));
    if (needGpa > gpa[0]) { downgrade("check"); notes.push(t(q(`This route states GPA ${needGpa} minimum — your exact GPA decides. Check the official page.`, `Is route mein GPA ${needGpa} minimum likha hai — aap ka exact GPA faisla karega. Official page check karein.`))); }
    else notes.push(t(q(`GPA match: stated minimum ${needGpa}, your band is above it.`, `GPA match: stated minimum ${needGpa}, aap ka band us se upar hai.`)));
  } else if (gpa) {
    downgrade("check");
    notes.push(t(q("Minimum GPA/marks for this route are not stated in our catalogue — check the official programme page against your GPA before applying.", "Is route ka minimum GPA/marks catalogue mein nahi likha — apply se pehle apna GPA official programme page se check karein.")));
  } else if ((level === "master" || level === "phd") && qual) {
    downgrade("check");
    notes.push(t(q("Your GPA/CGPA is not in the answers we checked — confirm it against the minimum on the official programme page.", "Aap ka GPA/CGPA checked jawabon mein nahi hai — official programme page ke minimum se confirm karein.")));
  }

  /* IELTS: required / not required / programme-dependent, band,
     preference (IELTS vs non-IELTS), MOI alternative. */
  const ieltsRequired = s.ielts === "Required" || /^YES/i.test(req.ieltsAnswer);
  const ieltsNotRequired = /^NO\b/i.test(req.ieltsAnswer);
  const bandNums = [...req.ieltsOverall.matchAll(/([4-9]\.[05])/g)].map((m) => parseFloat(m[1] ?? "0"));
  const userBand = IELTS_BAND[answers.ieltsBand ?? ""];
  const moiAccepted = /^YES/i.test(req.moi);
  if (answers.ieltsPref === "non-ielts" && ieltsRequired) {
    return fail(q("IELTS is required here and you chose non-IELTS only — hidden.", "Yahan IELTS lazmi hai aur aap ne sirf non-IELTS choose kiya — chhupaya gaya."));
  }
  if (ieltsRequired) {
    if (answers.ieltsDone === "no" && !moiAccepted) {
      return fail(q("IELTS (or accepted English test) is required here and you do not have it yet — hidden until you have a score. Prepare IELTS first, or choose non-IELTS routes.", "Yahan IELTS (ya accepted English test) lazmi hai aur aap ke paas abhi nahi — score anay tak chhupaya gaya hai. Pehle IELTS tayyar karein, ya non-IELTS routes choose karein."));
    }
    if (answers.ieltsDone === "no" && moiAccepted) {
      downgrade("check");
      notes.push(t(q("IELTS is required, but this route may accept an MOI (English-medium) letter instead — confirm in writing on the official page before applying.", "IELTS lazmi hai, lekin yeh route MOI (English-medium) letter bhi accept kar sakta hai — apply se pehle official page par likh kar confirm karein.")));
    } else if (answers.ieltsDone === "planned") {
      downgrade("check");
      notes.push(t(q("IELTS is required here — you can apply only after your IELTS result, or where the official page allows score-later.", "Yahan IELTS lazmi hai — IELTS result ke baad hi apply kar sakte hain, ya jahan official page score-later allow kare.")));
    } else if (userBand && bandNums.length) {
      const lo = Math.min(...bandNums), hi = Math.max(...bandNums);
      if (userBand < lo) return fail(q(`IELTS here needs at least ${lo} — your band ${userBand} is below it, so this route is hidden. Improve IELTS first.`, `Yahan IELTS kam az kam ${lo} chahiye — aap ka band ${userBand} us se kam hai, is liye yeh route chhupaya gaya hai. Pehle IELTS behtar karein.`));
      if (userBand < hi) { downgrade("check"); notes.push(t(q(`IELTS here is programme-dependent (${req.ieltsOverall}). Your band ${userBand} may fit some programmes — check your exact programme page.`, `Yahan IELTS programme par hai (${req.ieltsOverall}). Aap ka band ${userBand} kuch programmes mein fit ho sakta hai — exact programme page check karein.`))); }
      else {
        notes.push(t(q(`IELTS match: your band ${userBand} meets the stated minimum (${req.ieltsOverall}).`, `IELTS match: aap ka band ${userBand} stated minimum (${req.ieltsOverall}) pura karta hai.`)));
        if (/([4-9]\.[05])/.test(req.ieltsEachModule)) {
          downgrade("check");
          notes.push(t(q(`Each-module minimum also applies (${req.ieltsEachModule}) — check every module of your result, not only the overall band.`, `Har module ka minimum bhi hai (${req.ieltsEachModule}) — sirf overall nahi, har module check karein.`)));
        }
      }
    } else if (answers.ieltsDone === "yes") {
      downgrade("check");
      notes.push(t(q("IELTS is required here but the exact band is not in our catalogue — check the official page against your band before applying.", "Yahan IELTS lazmi hai lekin exact band catalogue mein nahi — apply se pehle apna band official page se check karein.")));
    } else {
      /* IELTS status unknown (or another test such as PTE/TOEFL):
         never call this confirmed eligible. */
      downgrade("check");
      notes.push(t(q("IELTS (or an accepted English test) is required here — confirm your exact test and score are accepted on the official page before applying.", "Yahan IELTS (ya accepted English test) lazmi hai — apply se pehle official page par confirm karein ke aap ka exact test aur score accept hota hai.")));
    }
  } else if (ieltsNotRequired) {
    notes.push(t(q("No IELTS requirement stated for this route itself — your exact programme page is still final.", "Is route ke liye IELTS requirement nahi likhi — exact programme page phir bhi final hai.")));
  } else if (answers.ieltsPref === "non-ielts" || answers.ieltsDone === "no" || answers.ieltsDone === "other" || !answers.ieltsDone) {
    downgrade("check");
    notes.push(t(q("English requirement is programme-dependent here — only programmes that do not ask IELTS fit you. Check the exact programme page before applying.", "Yahan English requirement programme par hai — sirf woh programmes fit hain jo IELTS nahi mangte. Apply se pehle exact programme page check karein.")));
  }

  /* Stated experience / age / other-test requirements we did not ask
     about are never assumed met. */
  if (/at least \d+ years|\d+\+ years|2,800 hours|work experience.*required|experience.*mandatory/i.test(`${req.experience} ${s.eligibility}`)) {
    downgrade("check");
    notes.push(t(q(`Work experience is required here (${req.experience}) — check you meet it on the official page.`, `Yahan work experience lazmi hai (${req.experience}) — official page par check karein ke aap pura karte hain.`)));
  }
  if (/under \d+|age limit|not over \d+/i.test(req.age) && !/no .*age limit|no general age/i.test(req.age)) {
    downgrade("check");
    notes.push(t(q(`Age limit applies here (${req.age}) — check your age against it on the official page.`, `Yahan umar ki hadd hai (${req.age}) — apni umar official page se check karein.`)));
  }
  /* Required tests check (owner order 25 Dec 2026): we asked first
     which tests the person has taken, with scores. A stated
     required test not taken / below the stated score = not
     eligible now (hidden); planned or unknown = check official,
     never presented as eligible. HAT/USAT is Pakistan-only and is
     only judged for Pakistani users. */
  const nat = opts?.nationality ?? "";
  const hatScore = answers.hatUsatScore ?? ""; // s60 | s50 | below
  const hatTaken = answers.hatUsat ?? ""; // hat | usat | planned | none
  if (s.id === "csc-china-hec" && nat === "Pakistan") {
    const needTest = level === "bachelor" ? "usat" : "hat";
    const needName = needTest === "usat" ? "USAT" : "HAT";
    if (hatTaken === needTest && (hatScore === "s60" || hatScore === "s50")) {
      notes.push(t(q(`Required test match: your ${needName} score is 50+ — keep the valid score report ready for the HEC portal (validity window on the official HEC page).`, `Required test match: aap ka ${needName} score 50+ hai — valid score report HEC portal ke liye tayyar rakhein (validity official HEC page par hai).`)));
    } else if (hatTaken === needTest && hatScore === "below") {
      return fail(q(`Required test not met: HEC needs ${needName} minimum 50/100 here and your score is below 50 — this route is hidden until you retake and reach 50+.`, `Required test pura nahi: HEC ko yahan ${needName} minimum 50/100 chahiye aur aap ka score 50 se kam hai — dobara test de kar 50+ lanay tak yeh route chhupaya gaya hai.`));
    } else if (hatTaken === "planned") {
      downgrade("check");
      notes.push(t(q(`Required test still to take: ${needName} minimum 50/100 is mandatory here. You are eligible only with a valid score report before the HEC deadline — check test dates on etc.hec.gov.pk.`, `Required test abhi dena hai: yahan ${needName} minimum 50/100 lazmi hai. HEC deadline se pehle valid score report ho tab hi eligible honge — test dates etc.hec.gov.pk par check karein.`)));
    } else if (hatTaken === "none" || (hatTaken && hatTaken !== needTest)) {
      return fail(q(`Required test missing: HEC needs ${needName} minimum 50/100 for this level and you have not taken it — this route is hidden until you take ${needName} and score 50+.`, `Required test missing hai: HEC ko is level ke liye ${needName} minimum 50/100 chahiye aur aap ne woh nahi diya — ${needName} de kar 50+ lanay tak yeh route chhupaya gaya hai.`));
    } else {
      downgrade("check");
      notes.push(t(q(`Required test: ${needName} minimum 50/100 is mandatory on this HEC route — tell us your ${needName} score in the questions so we can check it, and confirm validity on the official HEC page.`, `Required test: is HEC route par ${needName} minimum 50/100 lazmi hai — sawalon mein apna ${needName} score batayein taake hum check karein, aur validity official HEC page par confirm karein.`)));
    }
    if (level === "bachelor") {
      downgrade("check");
      notes.push(t(q("Required test also: Bachelor applicants need a CSCA score report — check subjects/dates on the official CSC/university page.", "Ek aur required test: Bachelor applicants ko CSCA score report chahiye — subjects/dates official CSC/university page par check karein.")));
    }
  }
  if (s.id === "stipendium-hungaricum" && nat === "Pakistan") {
    if ((hatTaken === "hat" || hatTaken === "usat") && (hatScore === "s60" || hatScore === "s50")) {
      downgrade("check");
      notes.push(t(q("Pakistan/HEC test: your HAT/USAT score is 50+ (the previous HEC cycle's minimum). The HEC 2027/28 test rule and score validity are not yet confirmed — check scholarship.hec.gov.pk before applying.", "Pakistan/HEC test: aap ka HAT/USAT score 50+ hai (pichhle HEC cycle ka minimum). HEC 2027/28 test rule aur score validity abhi confirm nahi — apply se pehle scholarship.hec.gov.pk check karein.")));
    } else {
      downgrade("check");
      notes.push(t(q("Pakistan/HEC test: the previous HEC cycle required HAT/USAT minimum 50% for this scholarship and the 2027/28 HEC rule is not yet confirmed — you may still need to take HAT/USAT. Check scholarship.hec.gov.pk now; do not assume no test is needed.", "Pakistan/HEC test: pichhle HEC cycle mein is scholarship ke liye HAT/USAT minimum 50% lazmi tha aur 2027/28 HEC rule abhi confirm nahi — aap ko HAT/USAT dena par sakta hai. Abhi scholarship.hec.gov.pk check karein; yeh na samjhein ke test nahi chahiye.")));
    }
  }
  if (/GRE 300\+ or HAT 60%/i.test(s.eligibility) && nat === "Pakistan") {
    const greOk = answers.greScore === "g300";
    const hatOk = hatTaken === "hat" && hatScore === "s60";
    if (greOk || hatOk) {
      notes.push(t(q("Required test match: GRE 300+ or HAT 60%+ stated for Category I — confirm your category and score validity on the official HEC page.", "Required test match: Category I ke liye GRE 300+ ya HAT 60%+ likha hai — apni category aur score validity official HEC page par confirm karein.")));
    } else if (answers.greTest === "none" && hatTaken === "none") {
      return fail(q("Required test missing: this route states GRE 300+ or HAT 60%+ (Category I) and you have taken neither — hidden until you take one and reach the score.", "Required test missing hai: is route mein GRE 300+ ya HAT 60%+ (Category I) likha hai aur aap ne dono mein se koi nahi diya — ek test de kar score lanay tak chhupaya gaya hai."));
    } else {
      downgrade("check");
      notes.push(t(q("Required test: GRE 300+ or HAT 60%+ is stated for Category I here — check your exact category/score on the official HEC page before applying.", "Required test: yahan Category I ke liye GRE 300+ ya HAT 60%+ likha hai — apply se pehle apni exact category/score official HEC page par check karein.")));
    }
  }
  /* GRE hard gate (Fulbright): stated minimum, judged by answers. */
  if (/GRE General: minimum 145/i.test(req.otherTests)) {
    if (answers.greScore === "g300" || answers.greScore === "g145") {
      notes.push(t(q("Required test match: your GRE meets the stated 145 Verbal + 145 Quantitative minimum — score must be from a test taken before the deadline.", "Required test match: aap ka GRE stated 145 Verbal + 145 Quantitative minimum pura karta hai — score deadline se pehle diye gaye test ka hona chahiye.")));
    } else if (answers.greTest === "yes" && answers.greScore === "below") {
      return fail(q("Required test not met: GRE minimum 145 in EACH section is required here and your score is below it — hidden until you retake and reach 145+ in both.", "Required test pura nahi: yahan GRE har section mein minimum 145 chahiye aur aap ka score us se kam hai — dobara de kar dono mein 145+ lanay tak chhupaya gaya hai."));
    } else if (answers.greTest === "none") {
      return fail(q("Required test missing: GRE (145+ in each section) is required for everyone here and you have not taken it — hidden until you take GRE and reach the score.", "Required test missing hai: yahan sab ke liye GRE (har section 145+) lazmi hai aur aap ne nahi diya — GRE de kar score lanay tak chhupaya gaya hai."));
    } else {
      downgrade("check");
      notes.push(t(q("Required test: GRE minimum 145 Verbal + 145 Quantitative, taken before the deadline. Eligible only with that score — plan the test early.", "Required test: GRE minimum 145 Verbal + 145 Quantitative, deadline se pehle diya hua. Us score ke saath hi eligible honge — test jald plan karein.")));
    }
  } else if (/GRE required for some|GRE\/GMAT required or optional|GRE\/GMAT\/SAT if|GMAT for PhD/i.test(req.otherTests)) {
    if (answers.greTest === "yes" || answers.gmatSat === "gmat" || answers.gmatSat === "sat" || answers.gmatSat === "both") {
      downgrade("check");
      notes.push(t(q(`Programme test: ${req.otherTests} You have taken a test — confirm your exact test/score is the one your programme asks, on the official programme page.`, `Programme test: ${req.otherTests} Aap ne test diya hai — official programme page par confirm karein ke aap ka exact test/score wohi hai jo programme mangta hai.`)));
    } else {
      downgrade("check");
      notes.push(t(q(`Programme test may be required: ${req.otherTests} If your exact programme asks it and you have not taken it, you still need to take it — check the official programme page before applying.`, `Programme test lazmi ho sakta hai: ${req.otherTests} Agar aap ka exact programme mangta hai aur aap ne nahi diya, to woh test abhi dena hoga — apply se pehle official programme page check karein.`)));
    }
  }
  if (/entrance exam\/interview on many|Embassy written examinations/i.test(req.otherTests)) {
    downgrade("check");
    notes.push(t(q(`Entrance test/interview: ${req.otherTests} Prepare for it — selection is never only on documents here.`, `Entrance test/interview: ${req.otherTests} Is ki tayyari karein — yahan selection sirf documents par nahi hota.`)));
  }
  /* Destination-language test (German/French/Chinese/Korean/
     Japanese/Turkish…): programme-dependent, never assumed. */
  const langTest = /HSK|TOPIK|JLPT|TestDaF|DSH|DELF|Turkish course|Arabic proficiency/i.test(`${req.otherTests} ${req.alternatives}`);
  if (langTest) {
    if (answers.otherLanguageTest === "yes") {
      downgrade("check");
      notes.push(t(q("Language test: you have taken a language test — confirm the exact test and level this programme accepts on the official page (a different language test does not count).", "Language test: aap ne language test diya hai — official page par confirm karein ke programme exact konsa test aur level accept karta hai (doosra language test nahi chalta).")));
    } else if (answers.otherLanguageTest === "planned" || answers.otherLanguageTest === "no") {
      downgrade("check");
      notes.push(t(q("Language test may still be needed: programmes taught in the local language ask its test (HSK/TOPIK/JLPT/TestDaF/DELF etc.). English-taught programmes ask English proof instead — check your exact programme before booking any test.", "Language test abhi chahiye ho sakta hai: local zaban mein parhaye janay walay programmes us ka test mangte hain (HSK/TOPIK/JLPT/TestDaF/DELF waghera). English-taught programmes English proof mangte hain — koi test book karne se pehle exact programme check karein.")));
    }
  }
  return { state, notes };
}

/* ---------------- Work ---------------- */
export function workEligibility(
  j: JobChannel, answers: Record<string, string>, t: T,
  opts?: { wantedTrades?: string[]; nationality?: string },
): EligibilityVerdict {
  const notes: string[] = [];
  let state: EligibilityState = "yes";
  const downgrade = (to: "check" | "no") => { if (to === "no" || state === "yes") state = to; };
  const fail = (note: Quad): EligibilityVerdict => ({ state: "no", notes: [t(note)] });
  const text = `${j.title} ${j.skillLevel ?? ""} ${j.whoCanApply ?? ""} ${j.sponsorship ?? ""}`.toLowerCase();

  if (opts?.wantedTrades?.length && !j.trades.includes("All trades")
      && !j.trades.some((tr) => opts.wantedTrades!.includes(tr))) {
    return fail(q("Your trade is not listed in this channel.", "Aap ka hunar is channel mein listed nahi hai."));
  }
  /* UK Graduate visa (29 Dec 2026): only for people already in the
     United Kingdom on a Student visa who completed an eligible
     course — the Job answers never ask that, so it is always
     check-official, never confirmed eligible from outside. */
  if (j.id === "uk-graduate-visa") {
    downgrade("check");
    notes.push(t(q("Check first: this route is only for people already in the United Kingdom on a Student visa who successfully completed an eligible course there and apply before that Student visa expires. Length by application date: 2 years if you apply on or before 31 Dec 2026; 18 months from 1 Jan 2027 for bachelor's/master's/other eligible non-doctoral courses; 3 years for a PhD/doctorate.",
      "Pehle check karein: yeh route sirf un logon ke liye hai jo pehle se United Kingdom mein Student visa par hain, wahan eligible course mukammal kiya hai, aur Student visa khatam honay se pehle apply karte hain. Length application date se: 31 Dec 2026 ya pehle apply = 2 saal; 1 Jan 2027 se bachelor's/master's/other eligible non-doctoral = 18 months; PhD/doctorate = 3 saal.")));
  }
  const degreeRoute = /degree|graduate|highly qualified|highly skilled|professional|critical skills|blue card/.test(text);
  const healthPro = /doctor|nurse|health professional/.test(text) && /qualified|registration|professional/.test(text);
  /* Dedicated Belgium / Austria / Poland Work cards (29 Dec 2026
     trade-gating fix): shown for every trade so selecting that
     country never gives a blank/generic-only result, but never as
     guaranteed eligible. Belgium/Austria are always check-if-you-
     qualify (diploma/region threshold/employer single permit;
     points/salary/labour-market test/job offer). Poland's single
     permit is a worker route — only its Blue Card part needs the
     diploma/experience + legal residence in Poland, so a lower
     qualification must not hide the whole Poland card. */
  const checkQualifyRoute = j.id === "belgium-single-permit" || j.id === "austria-rwr-blue-card"
    || j.id === "sweden-work-permit" || j.id === "france-talent-work" || j.id === "spain-highly-qualified" || j.id === "spain-digital-nomad"
    || j.id === "italy-work" || j.id === "portugal-work" || j.id === "czechia-work"
    || j.id === "greece-work" || j.id === "malta-work" || j.id === "hungary-work"
    || j.id === "romania-work-visa" || j.id === "croatia-work-permit" || j.id === "lithuania-work"
    || j.id === "bulgaria-work" || j.id === "estonia-work" || j.id === "slovakia-work"
    || j.id === "cyprus-work" || j.id === "latvia-work" || j.id === "slovenia-work";
  if (j.id === "belgium-single-permit") {
    downgrade("check");
    notes.push(t(q("Check if you qualify: this Belgium route is shown for every trade, but the highly qualified / EU Blue Card categories need a highly skilled diploma/qualification and the salary threshold of the region of your principal place of work, and the employer applies for the single permit. Your trade alone does not make you eligible.",
      "Check karein ke aap qualify karte hain ya nahi: yeh Belgium route har trade par dikhaya jata hai, lekin highly qualified / EU Blue Card categories ke liye highly skilled diploma/qualification aur principal place of work walay region ki salary hadd chahiye, aur employer single permit apply karta hai. Sirf trade se eligible nahi hotay.")));
  }
  if (j.id === "austria-rwr-blue-card") {
    downgrade("check");
    notes.push(t(q("Check if you qualify: this Austria route is shown for every trade, but a real job offer is required first and points, the salary threshold and the labour-market test decide. Your trade alone does not make you eligible.",
      "Check karein ke aap qualify karte hain ya nahi: yeh Austria route har trade par dikhaya jata hai, lekin pehle asal job offer lazmi hai aur points, salary hadd aur labour-market test faisla karte hain. Sirf trade se eligible nahi hotay.")));
  }
  if (j.id === "sweden-work-permit") {
    downgrade("check");
    notes.push(t(q("Check if you qualify: this Sweden route is shown for every trade, but a real Swedish employer offer paying at least SEK 34,470/month before tax (90% of the SEK 38,300 median; exempt occupations/groups SEK 28,725/month) decides. The median updates every June, so SEK 34,470 is not a fixed 2027 figure. Your trade alone does not make you eligible.",
      "Check karein ke aap qualify karte hain ya nahi: yeh Sweden route har trade par dikhaya jata hai, lekin asal Swedish employer ki offer kam az kam SEK 34,470/month tax se pehle (median SEK 38,300 ka 90%; exempt occupations/groups SEK 28,725/month) faisla karti hai. Median har June update hoti hai, is liye SEK 34,470 fixed 2027 figure nahi hai. Sirf trade se eligible nahi hotay.")));
  }
  if (j.id === "france-talent-work") {
    downgrade("check");
    notes.push(t(q("Check if you qualify: this France route is shown for every trade, but salarié qualifié (€39,582/year) is not a general foreign-degree route — only a master's obtained in France, an innovative-company R&D role, or an intra-group transfer. From abroad with a non-French degree the usual route is the EU Blue Card (€59,373/year, contract 6+ months, degree 3+ years or qualifying experience). Your trade alone does not make you eligible.",
      "Check karein ke aap qualify karte hain ya nahi: yeh France route har trade par dikhaya jata hai, lekin salarié qualifié (€39,582/saal) general foreign-degree route nahi hai — sirf France se mili master's, innovative company mein R&D role, ya intra-group transfer. Bahar se non-French degree par aam route EU Blue Card hai (€59,373/saal, contract 6+ months, degree 3+ saal ya qualifying experience). Sirf trade se eligible nahi hotay.")));
  }
  if (j.id === "spain-highly-qualified") {
    downgrade("check");
    notes.push(t(q("Check if you qualify: this Spain route is shown for every trade, but a real Spanish employer offer at €41,356.36/year gross (Blue Card general and national permit both) and a higher-education qualification decide. Reduced €33,085.09/year is Blue Card only, for qualification within 3 years or a Group 1-2 shortage occupation; the national permit has no reduced figure. Your trade alone does not make you eligible.",
      "Check karein ke aap qualify karte hain ya nahi: yeh Spain route har trade par dikhaya jata hai, lekin asal Spanish employer ki offer €41,356.36/saal gross par (Blue Card general aur national permit dono) aur higher-education qualification faisla karte hain. Reduced €33,085.09/saal sirf Blue Card hai, qualification 3 saal ke andar ya Group 1-2 shortage occupation ke liye; national permit ka reduced figure nahi hai. Sirf trade se eligible nahi hotay.")));
  }
  if (j.id === "spain-digital-nomad") {
    downgrade("check");
    notes.push(t(q("Check if you qualify: this Spain Digital Nomad route is shown for every trade, but qualified remote work exclusively through computer/telematic/telecommunications systems for a company outside Spain decides — company activity at least 1 year, your relationship at least 3 months, income at least €3,000.67/month from 1 Jan 2027 (200% of SMI €1,286/month in 14 payments). Employee: foreign company only; professional: Spanish-company work max 20%, professional relationship only. Your trade alone does not make you eligible.",
      "Check karein ke aap qualify karte hain ya nahi: yeh Spain Digital Nomad route har trade par dikhaya jata hai, lekin Spain se bahar ki company ke liye sirf computer/telematic/telecommunications systems se qualified remote work faisla karta hai — company activity kam az kam 1 saal, aap ka relationship kam az kam 3 months, income kam az kam €3,000.67/month 1 Jan 2027 se (SMI €1,286/month 14 payments ka 200%). Employee: sirf foreign company; professional: Spanish company ka kaam max 20%, sirf professional relationship. Sirf trade se eligible nahi hotay.")));
  }
  if (j.id === "italy-work") {
    downgrade("check");
    notes.push(t(q("Check if you qualify: this Italy route is shown for every trade, but the EU Blue Card needs high qualification, a contract of at least 6 months and pay per collective agreement not below the ISTAT average (guidance about €36,278–€36,300/year, earlier about €35,500, no fixed statutory amount, changes with ISTAT data), outside the quota. The Decreto Flussi 2027 quota (165,850 entries: 76,200 non-seasonal, 89,000 seasonal, 650 self-employed) is employer-led — the worker does not apply directly and nobody can sell a quota slot. Your trade alone does not make you eligible.",
      "Check karein ke aap qualify karte hain ya nahi: yeh Italy route har trade par dikhaya jata hai, lekin EU Blue Card ke liye high qualification, kam az kam 6 months contract aur collective agreement ke mutabiq pay jo ISTAT average se neeche na ho chahiye (guidance qareeb €36,278–€36,300/saal, pehle qareeb €35,500, fixed statutory raqam nahi, ISTAT data se badalta hai), quota se bahar. Decreto Flussi 2027 quota (165,850 entries: 76,200 non-seasonal, 89,000 seasonal, 650 self-employed) employer-led hai — worker seedha apply nahi karta aur quota slot koi bech nahi sakta. Sirf trade se eligible nahi hotay.")));
  }
  if (j.id === "portugal-work") {
    downgrade("check");
    notes.push(t(q("Check if you qualify: this Portugal route is shown for every trade, but a real Portuguese employer contract decides. D1: no salary multiple beyond the minimum wage (€920/month in 2026; €970 from 1 Jan 2027 approved 16 Dec 2026, decree-law publication to confirm). D3: 1.5x national average or 3x IAS (€1,611.39/month in 2026, not a 2027 floor), shortage 1.2x or 2x IAS. Blue Card: no IAS alternative, 1.5x average / shortage 1.2x (AIMA €2,157/month, shortage €1,725.60, 2023 salary data caveat). Your trade alone does not make you eligible.",
      "Check karein ke aap qualify karte hain ya nahi: yeh Portugal route har trade par dikhaya jata hai, lekin asal Portuguese employer contract faisla karta hai. D1: minimum wage se aage salary multiple nahi (€920/month 2026; €970 1 Jan 2027 se approved 16 Dec 2026, decree-law publication confirm karein). D3: 1.5x national average ya 3x IAS (€1,611.39/month 2026 mein, 2027 floor nahi), shortage 1.2x ya 2x IAS. Blue Card: IAS alternative nahi, 1.5x average / shortage 1.2x (AIMA €2,157/month, shortage €1,725.60, 2023 salary data caveat). Sirf trade se eligible nahi hotay.")));
  }
  if (j.id === "czechia-work") {
    downgrade("check");
    notes.push(t(q("Check if you qualify: this Czechia route is shown for every trade, but a real Czech employer job as a listed vacancy decides. Employee Card: at least 15 hours/week, pay at least minimum wage (CZK 22,400/month in 2026; CZK 24,900/month from 1 Jan 2027, CZK 148.30/hour). EU Blue Card: highly qualified, contract at least 6 months full statutory hours, CZK 73,823 gross/month (CZK 885,870/year) only for decisions 1 May 2026–30 Apr 2027 — changes every May, decision date counts not filing. Your trade alone does not make you eligible.",
      "Check karein ke aap qualify karte hain ya nahi: yeh Czechia route har trade par dikhaya jata hai, lekin asal Czech employer job listed vacancy ke tor par faisla karti hai. Employee Card: kam az kam 15 hours/week, pay kam az kam minimum wage (CZK 22,400/month 2026; CZK 24,900/month 1 Jan 2027 se, CZK 148.30/hour). EU Blue Card: highly qualified, contract kam az kam 6 months full statutory hours, CZK 73,823 gross/month (CZK 885,870/saal) sirf 1 May 2026–30 Apr 2027 decisions ke liye — har May badalta hai, decision date count hoti hai filing nahi. Sirf trade se eligible nahi hotay.")));
  }
  if (j.id === "greece-work") {
    downgrade("check");
    notes.push(t(q("Check if you qualify: this Greece route is shown for every trade, but a real Greek employer decides. Metaklisi is employer/quota-led (2026 quota 94,240: 44,240 dependent, 48,000 seasonal, 2,000 highly qualified; 2027 quota not announced yet) and the worker does not apply directly. EU Blue Card: highly qualified, contract at least 6 months, salary at least 1.6x the average gross annual salary (portal \u20ac31,918.83 is a 2024 figure, not current 2027), valid 3 years. Minimum wage \u20ac920/month from 1 Apr 2026 in 14 payments (\u20ac12,880/year), no change on 1 Jan 2027. Your trade alone does not make you eligible.",
      "Check karein ke aap qualify karte hain ya nahi: yeh Greece route har trade par dikhaya jata hai, lekin asal Greek employer faisla karta hai. Metaklisi employer/quota-led hai (2026 quota 94,240: 44,240 dependent, 48,000 seasonal, 2,000 highly qualified; 2027 quota announce nahi hua) aur worker seedha apply nahi karta. EU Blue Card: highly qualified, contract kam az kam 6 months, salary kam az kam average gross annual salary ka 1.6 guna (portal \u20ac31,918.83 2024 figure hai, current 2027 nahi), valid 3 saal. Minimum wage \u20ac920/month 1 Apr 2026 se 14 payments mein (\u20ac12,880/saal), 1 Jan 2027 change nahi. Sirf trade se eligible nahi hotay.")));
  }
  if (j.id === "malta-work") {
    downgrade("check");
    notes.push(t(q("Check if you qualify: this Malta route is shown for every trade, but a real Maltese employer offer decides. Single Permit has no named salary floor; minimum wage \u20ac229.44/week in 2026, \u20ac239.85/week from 1 Jan 2027 (legal notice 24 Dec 2026). Key Employee \u20ac45,000/year, Specialist \u20ac30,000/year. EU Blue Card 1.5x the average gross annual salary \u2014 Identit\u00e0 publishes no euro amount and the portal \u20ac34,956 is 2024-based, not a fixed 2027 figure. Fee today \u20ac600; announced \u20ac800 plus \u20ac400/year adult contribution is not law yet (Parliament resumes 11 Jan 2027). Your trade alone does not make you eligible.",
      "Check karein ke aap qualify karte hain ya nahi: yeh Malta route har trade par dikhaya jata hai, lekin asal Maltese employer offer faisla karti hai. Single Permit ka named salary floor nahi; minimum wage \u20ac229.44/week 2026 mein, \u20ac239.85/week 1 Jan 2027 se (legal notice 24 Dec 2026). Key Employee \u20ac45,000/saal, Specialist \u20ac30,000/saal. EU Blue Card average gross annual salary ka 1.5 guna \u2014 Identit\u00e0 euro raqam publish nahi karta aur portal \u20ac34,956 2024-based hai, fixed 2027 figure nahi. Fees aaj \u20ac600; announced \u20ac800 plus \u20ac400/saal adult contribution abhi law nahi (Parliament 11 Jan 2027 resume). Sirf trade se eligible nahi hotay.")));
  }
  if (j.id === "hungary-work") {
    downgrade("check");
    notes.push(t(q("Check if you qualify: this Hungary route is shown for every trade, but the ordinary employment route is only for citizens of Armenia, Georgia and the Philippines \u2014 Pakistan is not eligible, and the guest-worker route closed to new applicants from 6 Jun 2026 (2027 quota 10,000 including extensions). The separate EU Blue Card needs high qualification, a contract of at least 6 months and gross salary of at least HUF 1,091,244/month from 1 Jan 2027 (listed health HUF 872,995/month; 2026 figures old), applying to cards valid in 2027 and 2026-filed cases decided in 2027. Minimum wage HUF 347,000/month, guaranteed HUF 396,000/month. Your trade alone does not make you eligible.",
      "Check karein ke aap qualify karte hain ya nahi: yeh Hungary route har trade par dikhaya jata hai, lekin ordinary employment route sirf Armenia, Georgia aur Philippines ke shehriyon ke liye hai \u2014 Pakistan eligible nahi, aur guest-worker route naye applicants ke liye 6 Jun 2026 se band hai (2027 quota 10,000 extensions samait). Alag EU Blue Card ke liye high qualification, kam az kam 6 months contract aur gross salary kam az kam HUF 1,091,244/month 1 Jan 2027 se chahiye (listed health HUF 872,995/month; 2026 figures puranay), jo 2027 mein valid cards aur 2026 file 2027 decide cases par lagta hai. Minimum wage HUF 347,000/month, guaranteed HUF 396,000/month. Sirf trade se eligible nahi hotay.")));
  }
  if (j.id === "romania-work-visa") {
    downgrade("check");
    notes.push(t(q("Check if you qualify: this Romania route is shown for every trade, but a real Romanian employer, the shortage list and the quota decide. Aviz de munc\u0103 ended 27 Apr 2026 (Ordinance 32/2026). D/AM1 highly qualified 6+ months at the average-gross floor RON 9,192/month in 2026 (RON 9,649 for 2027 not confirmed in force). D/AM2 permanent/seasonal only for the 372-occupation shortage list inside the quota (2026: 90,000; 2027: 80,000 draft only, not adopted). Minimum wage RON 4,325/month from 1 Jul 2026, same 1 Jan 2027. Employer/agency files; worker does not file directly. Your trade alone does not make you eligible.",
      "Check karein ke aap qualify karte hain ya nahi: yeh Romania route har trade par dikhaya jata hai, lekin asal Romanian employer, shortage list aur quota faisla karte hain. Aviz de munc\u0103 27 Apr 2026 ko khatam (Ordinance 32/2026). D/AM1 highly qualified 6+ months average-gross floor RON 9,192/month 2026 mein (RON 9,649 2027 in force confirm nahi). D/AM2 permanent/seasonal sirf 372-occupation shortage list par quota ke andar (2026: 90,000; 2027: 80,000 sirf draft, adopted nahi). Minimum wage RON 4,325/month 1 Jul 2026 se, 1 Jan 2027 bhi wahi. Employer/agency file karta hai; worker seedha file nahi karta. Sirf trade se eligible nahi hotay.")));
  }
  if (j.id === "croatia-work-permit") {
    downgrade("check");
    notes.push(t(q("Check if you qualify: this Croatia route is shown for every trade, but a real Croatian employer decides. Ordinary permit usually needs the HZZ labour-market test; minimum wage \u20ac1,050/month rising to \u20ac1,130/month on 1 Jan 2027 (night/Sunday/overtime excluded; sector agreement may set higher). EU Blue Card: no test, contract 6+ months, gross salary at least 1.5x the previous year's average \u2014 \u20ac3,024/month dated 2026 reference, \u20ac2,419.20/month if qualification within 3 years, no invented 2027 figure. Your trade alone does not make you eligible.",
      "Check karein ke aap qualify karte hain ya nahi: yeh Croatia route har trade par dikhaya jata hai, lekin asal Croatian employer faisla karta hai. Ordinary permit ko aam tor par HZZ labour-market test chahiye; minimum wage \u20ac1,050/month se \u20ac1,130/month 1 Jan 2027 ko (night/Sunday/overtime count nahi; sector agreement zyada floor de sakta hai). EU Blue Card: test nahi, contract 6+ months, gross salary kam az kam pichlay saal ki average ka 1.5 guna \u2014 \u20ac3,024/month dated 2026 reference, \u20ac2,419.20/month agar qualification 3 saal ke andar ho, invented 2027 figure nahi. Sirf trade se eligible nahi hotay.")));
  }
  if (j.id === "lithuania-work") {
    downgrade("check");
    notes.push(t(q("Check if you qualify: this Lithuania route is shown for every trade, but a real Lithuanian employer, the quota and the tests decide. Minimum wage \u20ac1,245/month (\u20ac7.61/hour) from 1 Jan 2027 alone does not satisfy the immigration tests. 2027 quota 25,500 (2026 exhausted September 2026). Ordinary: matching qualification OR 1 year experience in the last 3 years OR pay \u20ac2,411.40/month; after quota exhaustion \u20ac2,893.68/month, listed shortage 1x average. EU Blue Card outside quota: contract 6+ months, \u20ac3,617.10/month (shortage \u20ac2,893.68/month). Average figures are May 2026, changing spring 2027 \u2014 not fixed 2027. Your trade alone does not make you eligible.",
      "Check karein ke aap qualify karte hain ya nahi: yeh Lithuania route har trade par dikhaya jata hai, lekin asal Lithuanian employer, quota aur tests faisla karte hain. Minimum wage \u20ac1,245/month (\u20ac7.61/hour) 1 Jan 2027 se akelay immigration tests poore nahi karta. 2027 quota 25,500 (2026 September 2026 exhaust). Ordinary: matching qualification YA pichlay 3 saal mein 1 saal experience YA pay \u20ac2,411.40/month; quota exhaust baad \u20ac2,893.68/month, listed shortage 1x average. EU Blue Card quota se bahar: contract 6+ months, \u20ac3,617.10/month (shortage \u20ac2,893.68/month). Average figures May 2026 se hain, spring 2027 badlenge \u2014 fixed 2027 nahi. Sirf trade se eligible nahi hotay.")));
  }
  if (j.id === "bulgaria-work") {
    downgrade("check");
    notes.push(t(q("Check if you qualify: this Bulgaria route is shown for every trade, but a real Bulgarian employer, the labour-market test and the headcount quota decide. Minimum wage \u20ac620.20/month to \u20ac660/month on 1 Jan 2027. Single Permit: employer-led, labour-market test, quota 20% of average headcount (35% SME), up to 3 years. EU Blue Card outside quota: contract 6+ months, salary at least 1.5x national average \u2014 formula, about \u20ac2,120/month December 2026 estimate, not a fixed 2027 figure. Your trade alone does not make you eligible.",
      "Check karein ke aap qualify karte hain ya nahi: yeh Bulgaria route har trade par dikhaya jata hai, lekin asal Bulgarian employer, labour-market test aur headcount quota faisla karte hain. Minimum wage \u20ac620.20/month se \u20ac660/month 1 Jan 2027 ko. Single Permit: employer-led, labour-market test, quota average headcount ka 20% (SME 35%), up to 3 saal. EU Blue Card quota se bahar: contract 6+ months, salary kam az kam national average ka 1.5 guna \u2014 formula hai, qareeb \u20ac2,120/month December 2026 estimate, fixed 2027 figure nahi. Sirf trade se eligible nahi hotay.")));
  }
  if (j.id === "estonia-work") {
    downgrade("check");
    notes.push(t(q("Check if you qualify: this Estonia route is shown for every trade, but a real Estonian employer, the salary floor and the quota/cap decide. Ordinary floor \u20ac2,092/month for applications 5 Mar 2026 to Mar 2027, resets Mar 2027. EU Blue Card outside quota: contract 6+ months, \u20ac3,138/month (1.5x), listed occupations \u20ac2,594/month (1.24x). Shortage route from 1 Jan 2027 at 0.8x \u20ac1,674/month, cap 2,569, listed industries \u2014 draft/proposed cap/list, not settled, check official final. Minimum wage (\u20ac997/month from 1 Jan 2027) is separate and does not meet the permit floor. Your trade alone does not make you eligible.",
      "Check karein ke aap qualify karte hain ya nahi: yeh Estonia route har trade par dikhaya jata hai, lekin asal Estonian employer, salary floor aur quota/cap faisla karte hain. Ordinary floor \u20ac2,092/month applications 5 Mar 2026 se Mar 2027 tak, Mar 2027 reset. EU Blue Card quota se bahar: contract 6+ months, \u20ac3,138/month (1.5x), listed occupations \u20ac2,594/month (1.24x). Shortage route 1 Jan 2027 se 0.8x \u20ac1,674/month, cap 2,569, listed industries \u2014 cap/list draft/proposed hain, settled nahi, official final check karein. Minimum wage (\u20ac997/month 1 Jan 2027 se) alag hai aur permit floor poora nahi karti. Sirf trade se eligible nahi hotay.")));
  }
  if (j.id === "slovakia-work") {
    downgrade("check");
    notes.push(t(q("Check if you qualify: this Slovakia Work route is shown for every trade, but a real Slovak employer and the vacancy confirmation decide; Slovakia Study NSP is separate. Minimum wage \u20ac915/month to \u20ac972/month in 2027. EU Blue Card: 1.2x previous-year average (recent graduate within 3 years 1.0x), contract 6+ months, card up to 5 years, fee \u20ac250 exact; 2026 floor \u20ac1,944 (graduate \u20ac1,620, base \u20ac1,620), 2027 interim \u20ac1,994.40 (graduate \u20ac1,662) not confirmed final. From 1 Jan 2027 a yearly maximum on ordinary confirmations may be set; none published, no invented quota; Blue Card outside any cap. Your trade alone does not make you eligible.",
      "Check karein ke aap qualify karte hain ya nahi: yeh Slovakia Work route har trade par dikhaya jata hai, lekin asal Slovak employer aur vacancy confirmation faisla karte hain; Slovakia Study NSP alag hai. Minimum wage \u20ac915/month se \u20ac972/month 2027 mein. EU Blue Card: pichlay saal ki average ka 1.2 guna (recent graduate 3 saal andar 1.0x), contract 6+ months, card up to 5 saal, fees \u20ac250 exact; 2026 floor \u20ac1,944 (graduate \u20ac1,620, base \u20ac1,620), 2027 interim \u20ac1,994.40 (graduate \u20ac1,662) pakka confirm nahi. 1 Jan 2027 se ordinary confirmations par yearly maximum lag sakta hai; publish nahi hua, invented quota nahi; Blue Card cap se bahar. Sirf trade se eligible nahi hotay.")));
  }
  if (j.id === "cyprus-work") {
    downgrade("check");
    notes.push(t(q("Check if you qualify: this Cyprus route is shown for every trade, but a real employer in the Republic of Cyprus decides — the north of the island is not covered and Cyprus is not in Schengen. Minimum wage \u20ac979/month on hiring, \u20ac1,088/month after 6 months. General permit: employer-led labour-market test. BFU highly-paid: \u20ac2,500/month, contract 2+ years, no labour test; \u20ac2,000 grace ended 31 Dec 2026. EU Blue Card only ICT, pharmaceutical research and maritime (not captains/crew), other sectors quota zero, \u20ac43,632/year decree-set, contract 6+ months, decision 90 days. Your trade alone does not make you eligible.",
      "Check karein ke aap qualify karte hain ya nahi: yeh Cyprus route har trade par dikhaya jata hai, lekin asal employer Republic of Cyprus mein faisla karta hai — island ka north cover nahi aur Cyprus Schengen mein nahi hai. Minimum wage \u20ac979/month hiring par, \u20ac1,088/month 6 months baad. General permit: employer-led labour-market test. BFU highly-paid: \u20ac2,500/month, contract 2+ saal, labour test nahi; \u20ac2,000 grace 31 Dec 2026 ko khatam. EU Blue Card sirf ICT, pharmaceutical research aur maritime (captains/crew nahi), baqi sectors quota zero, \u20ac43,632/saal decree se, contract 6+ months, decision 90 din. Sirf trade se eligible nahi hotay.")));
  }
  if (j.id === "latvia-work") {
    downgrade("check");
    notes.push(t(q("Check if you qualify: this Latvia route is shown for every trade, but a real Latvian employer and the salary rules decide. Minimum wage \u20ac780/month is not the permit floor. Ordinary permit up to 1 year with the NVA vacancy test, sector pay rule at least \u20ac1,815/month where it applies. EU Blue Card 2 years, \u20ac2,723/month (1.5x), shortage \u20ac2,178/month (1.2x), from 1 Apr 2026 resetting every 1 Apr, no NVA opinion, no invented 2027 figure. Confirm the competent Latvian mission for your residence officially before paying or travelling. Your trade alone does not make you eligible.",
      "Check karein ke aap qualify karte hain ya nahi: yeh Latvia route har trade par dikhaya jata hai, lekin asal Latvian employer aur salary rules faisla karte hain. Minimum wage \u20ac780/month permit floor nahi hai. Ordinary permit zyada se zyada 1 saal NVA vacancy test ke saath, sector pay rule jahan laagu kam az kam \u20ac1,815/month. EU Blue Card 2 saal, \u20ac2,723/month (1.5x), shortage \u20ac2,178/month (1.2x), 1 Apr 2026 se har 1 Apr reset, NVA opinion nahi, invented 2027 figure nahi. Pay ya safar se pehle apni residence ke liye competent Latvian mission officially confirm karein. Sirf trade se eligible nahi hotay.")));
  }
  if (j.id === "slovenia-work") {
    downgrade("check");
    notes.push(t(q("Check if you qualify: this Slovenia route is shown for every trade, but a Slovenian employer with a named job/contract must hire you first — no contract, no permit. Minimum wage \u20ac1,481.88/month in 2026, no invented 2027 figure. Single permit first up to 2 years, renewal up to 3 years, ESS consent mandatory, labour test normally; shortage-exemption decree ran to 31 Dec 2026 and is not current for 2027 until renewal is confirmed. EU Blue Card at the average gross salary itself (about \u20ac2,536/month dated 2025 average), contract 6+ months, ESS check applies. Your trade alone does not make you eligible.",
      "Check karein ke aap qualify karte hain ya nahi: yeh Slovenia route har trade par dikhaya jata hai, lekin Slovenian employer ko named job/contract par pehle hire karna hoga — contract nahi to permit nahi. Minimum wage \u20ac1,481.88/month 2026 mein, invented 2027 figure nahi. Single permit pehla zyada se zyada 2 saal, renewal 3 saal, ESS consent lazmi, labour test aam taur; shortage-exemption decree 31 Dec 2026 tak thi aur renewal confirm honay tak 2027 current nahi. EU Blue Card average gross salary itself par (qareeb \u20ac2,536/month dated 2025 average), contract 6+ months, ESS check laagu. Sirf trade se eligible nahi hotay.")));
  }
  if (degreeRoute && (answers.jobQual === "matric" || answers.jobQual === "fsc")) {
    if (checkQualifyRoute) {
      notes.push(t(q("Qualification check: the categories on this card are degree/professional level, so with your current qualification you may not qualify — the card is shown so you can see the real requirements, not as a promise. Never pay anyone for this permit.",
        "Qualification check: is card ki categories degree/professional level hain, is liye maujooda qualification par aap qualify na karein — card asal requirements dikhane ke liye hai, wada nahi. Is permit ke paisay kisi ko kabhi na dein.")));
    } else if (j.id === "poland-residence-work") {
      downgrade("check");
      notes.push(t(q("Qualification check: Poland's temporary residence-and-work (single) permit is the worker route on this card; only the EU Blue Card part needs at least a 3-year higher-education diploma or 5 years of professional experience (some professions 3 years in the last 7) and legal residence in Poland when you apply. Check which route fits you on the official MOS page.",
        "Qualification check: Poland ka temporary residence-and-work (single) permit is card ka worker route hai; sirf EU Blue Card hissay ke liye kam az kam 3-year higher-education diploma ya 5 years professional experience (kuch professions mein last 7 years mein 3 years) aur apply ke waqt Poland mein legal residence chahiye. Official MOS page par check karein konsa route aap par fit hai.")));
    } else {
      return fail(q("This route needs a degree / professional qualification — hidden for your qualification. Diploma/trade channels that fit you are shown instead.", "Is route ke liye degree / professional qualification chahiye — aap ki qualification ke liye chhupaya gaya hai. Aap ke liye fit diploma/trade channels dikhaye gaye hain."));
    }
  }
  if (degreeRoute && !answers.jobQual) {
    downgrade("check");
    notes.push(t(q("This route is degree/professional level — confirm your qualification meets the official eligibility before applying.", "Yeh route degree/professional level hai — apply se pehle confirm karein ke aap ki qualification official eligibility par poori hai.")));
  }
  if (degreeRoute && answers.jobQual === "diploma") {
    downgrade("check");
    notes.push(t(q("This route is degree/professional level — a diploma may not qualify. Check the official eligibility (qualification recognition) before applying.", "Yeh route degree/professional level hai — diploma qualify na kare. Apply se pehle official eligibility (qualification recognition) check karein.")));
  }
  if (healthPro && answers.jobQual !== "degree") {
    downgrade("check");
    notes.push(t(q("Health-professional route: registration/licence in that country decides — check the official advert/regulator rules for your qualification.", "Health-professional route: us mulk ki registration/licence faisla karti hai — apni qualification ke liye official advert/regulator rules check karein.")));
  }
  /* UK Graduate visa: "licensed sponsor" there is the university,
     not an employer — no job offer is needed (29 Dec 2026). */
  if (j.id !== "uk-graduate-visa"
      && /sponsorship required|employer.*required|job offer required|offer.*required|accredited employer|licensed sponsor|nomination required/.test(text)
      && answers.jobOffer !== "offer") {
    downgrade("check");
    notes.push(t(q("Not yet eligible to apply for the visa: a real employer offer/sponsorship must come first. Use this channel only to find a real employer — never pay for an offer.", "Abhi visa apply ke eligible nahi: pehle asal employer offer/sponsorship chahiye. Is channel ko sirf asal employer dhoondhne ke liye use karein — offer ke paisay kabhi na dein.")));
  }
  if (/english rules|english test|ielts/.test(text) && answers.jobLanguage !== "good") {
    downgrade("check");
    notes.push(t(q("English test/rules apply on this route — prepare English first and check the official minimum.", "Is route par English test/rules hain — pehle English tayyar karein aur official minimum check karein.")));
  }
  if (/japanese language test|korean|eps|topik|japanese tests/.test(text)) {
    downgrade("check");
    notes.push(t(q("Required language test is part of this route (EPS-TOPIK for Korea EPS; JFT-Basic/JLPT N4+ for Japan SSW) — you are eligible only after passing it, plus the skills test. Check the official test rules; passing never guarantees a job.", "Required language test is route ka hissa hai (Korea EPS ke liye EPS-TOPIK; Japan SSW ke liye JFT-Basic/JLPT N4+) — pass karne ke baad hi eligible honge, skills test ke saath. Official test rules check karein; pass honay se job ki guarantee nahi hoti.")));
  }
  /* Required tests check for jobs (25 Dec 2026): medical, skills/
     driving test, Protector (Pakistan only) — asked first, judged
     honestly, never assumed done. */
  const gulf = j.countries.some((c) => ["Saudi Arabia", "United Arab Emirates", "Qatar", "Bahrain", "Oman", "Kuwait"].includes(c));
  if (gulf && answers.jobMedical === "not-yet") {
    downgrade("check");
    notes.push(t(q("Required medical still to do: Gulf work visas normally need a Wafid (GAMCA) medical at an approved centre after a real offer/visa stage. Book only through the official channel — never buy a fit report.", "Required medical abhi karna hai: Gulf work visa ke liye aam tor par asal offer/visa stage ke baad approved centre se Wafid (GAMCA) medical chahiye. Sirf official channel se book karein — fit report kabhi na khareedein.")));
  }
  if (gulf && answers.jobMedical === "done") {
    notes.push(t(q("Medical done: keep the report validity in mind — Gulf medical reports expire, and the employer/visa authority may ask again at its stage.", "Medical ho gaya hai: report ki validity yaad rakhein — Gulf medical report expire ho jati hai, aur employer/visa authority apnay stage par dobara mang sakta hai.")));
  }
  if (/skills test|eps|specified skilled/.test(text) && answers.jobSkillTest === "no") {
    downgrade("check");
    notes.push(t(q("Required skills test still to take for this route — eligible only after passing the official skills test for your field. Never pay anyone for a pass.", "Is route ka required skills test abhi dena hai — apnay field ka official skills test pass karne ke baad hi eligible honge. Pass ke paisay kisi ko kabhi na dein.")));
  }
  if (j.trades.includes("Driver") && answers.jobSkillTest === "no") {
    downgrade("check");
    notes.push(t(q("Driving licence/test: driver jobs need the destination licence category — many countries require a local driving test/conversion. Check the official transport authority.", "Driving licence/test: driver jobs ke liye destination ka licence category chahiye — bohat se mulkon mein local driving test/conversion lazmi hai. Official transport authority check karein.")));
  }
  if (opts?.nationality === "Pakistan" && /beoe|oec/.test(`${j.id} ${j.title}`.toLowerCase()) && answers.jobProtector === "not-yet") {
    notes.push(t(q("Protector registration (Pakistan step) is still to do — that is normal: it happens after visa + signed contract, before travel, fees by challan only.", "Protector registration (Pakistan step) abhi karna hai — yeh normal hai: visa + signed contract ke baad, safar se pehle hota hai, fees sirf challan se.")));
  }
  if (/experienced|skilled \/ experienced/.test(text) && answers.experience !== "some" && answers.experience !== "much") {
    downgrade("check");
    notes.push(t(q("Experienced workers are wanted here and you have no experience yet — entry-level channels fit you better; check each advert.", "Yahan experienced workers chahiye aur aap ko abhi tajurba nahi — entry-level channels zyada fit hain; har advert check karein.")));
  }
  if (!answers.jobQual && !answers.experience && !answers.trade) {
    downgrade("check");
    notes.push(t(q("Eligibility check not done — answer the Job questions from Home so we can hide routes you cannot apply to.", "Eligibility check nahi hua — Home se Job sawalon ke jawab dein taake woh routes chhupayein jahan aap apply nahi kar sakte.")));
  }
  return { state, notes };
}

/* ---------------- Visit ---------------- */
export function visitEligibility(answers: Record<string, string>, t: T): EligibilityVerdict {
  const notes: string[] = [];
  let state: EligibilityState = "yes";
  const downgrade = () => { if (state === "yes") state = "check"; };
  if (answers.visitFunds === "low" && answers.ties === "none") {
    return { state: "no", notes: [t(q("With low funds and no home ties (job/business/study/family proof), a visit visa application is not ready — officers refuse on exactly these two points. First build a real bank statement and home-tie proof, then check again. Never borrow money to show or buy fake papers.", "Kam funds aur home ties (job/business/study/family saboot) ke baghair visit visa application tayyar nahi — officer inhi do baaton par refuse karta hai. Pehle asli bank statement aur home-tie saboot banayein, phir dobara check karein. Dikhane ke liye udhaar ya jaali papers kabhi na lein."))] };
  }
  if (answers.visitFunds === "low") { downgrade(); notes.push(t(q("Weak funds are the top visit-visa refusal reason — build a real bank statement first; never borrow money to show.", "Kam funds visit visa refuse ki sab se bari wajah hai — pehle asli bank statement banayein; dikhane ke liye udhaar kabhi na lein."))); }
  if (answers.ties === "none") { downgrade(); notes.push(t(q("No strong home ties yet: show job/business/study/family proof of return — officers decide on this.", "Mazboot home ties nahi: wapas aane ka job/business/study/family saboot dikhayein — officer isi par faisla karta hai."))); }
  if (answers.travelHistory === "refusal") { downgrade(); notes.push(t(q("Previous refusal: declare it honestly and fix the refusal reason before applying again.", "Pehla refusal: sach bataein aur dobara apply se pehle refusal ki wajah theek karein."))); }
  if (!answers.visitFunds && !answers.ties) {
    downgrade();
    notes.push(t(q("Eligibility check not done — answer the Visit questions (funds, travel history, home ties) from Home first.", "Eligibility check nahi hua — pehle Home se Visit sawalon (funds, travel history, home ties) ke jawab dein.")));
  }
  return { state, notes };
}

/* ---------------- Business / Family / Medical / Transit ---------------- */
export function categoryEligibility(
  door: "business" | "family" | "medical" | "transit",
  answers: Record<string, string>, t: T,
): EligibilityVerdict {
  const notes: string[] = [];
  let state: EligibilityState = "yes";
  const check = (note: Quad) => { if (state === "yes") state = "check"; notes.push(t(note)); };
  const no = (note: Quad): EligibilityVerdict => ({ state: "no", notes: [t(note)] });

  if (door === "business") {
    if (answers.invitation === "no-host" && answers.purpose !== "invest") {
      check(q("No host company: most business-visit routes need a host invitation — get one from the real host first, or this application is not ready.", "Host company nahi: zyada tar business-visit routes mein host invitation chahiye — pehle asli host se lein, warna application tayyar nahi."));
    }
    if (answers.bizCompany === "not") check(q("Company not registered: register and prepare tax/bank proof before applying.", "Company registered nahi: apply se pehle register karein aur tax/bank saboot tayyar karein."));
    if (answers.purpose === "invest") check(q("Exploring investment is a visit activity; running a business/living there needs the investor/residence route — confirm officially.", "Investment dekhna visit activity hai; business chalana/wahan rehna investor/residence route se hota hai — officially confirm karein."));
  }
  if (door === "family") {
    if (answers.goal === "live" && answers.sponsor === "work-study") {
      check(q("Your family member is on a work/student visa, so family settlement usually does NOT apply — check the dependant route on the official site instead.", "Aap ka family member work/student visa par hai, is liye family settlement aam tor par apply NAHI hota — official site par dependant route check karein."));
    }
    if (answers.goal !== "visit" && answers.sponsorIncome === "low") {
      check(q("Sponsor income is below what most family routes need — confirm the official income threshold for your country; applying below it usually fails. Improve/confirm income first.", "Sponsor income zyada tar family routes ki zaroorat se kam hai — apne mulk ki official income hadd confirm karein; us se kam par apply aam tor par fail hota hai. Pehle income behtar/confirm karein."));
    }
    if (answers.sponsorIncome === "unsure") check(q("Sponsor income decides most family routes — confirm the official income threshold first.", "Sponsor income zyada tar family routes ka faisla karti hai — pehle official income hadd confirm karein."));
    if (answers.relationProof === "not") check(q("Relationship documents (marriage/birth certificate, attested/translated) must be ready before applying.", "Rishtay ke documents (marriage/birth certificate, attested/translated) apply se pehle tayyar honay chahiye."));
    if (answers.goal === "parents-long" && answers.relation !== "parent") {
      check(q("Parents' long-stay routes are for parents/grandparents only — check whether your relationship fits on the official page.", "Walidain ki lambi stay routes sirf walidain/dada-dadi ke liye hain — official page par check karein ke aap ka rishta fit hai ya nahi."));
    }
  }
  if (door === "medical") {
    if (answers.hospital === "searching") check(q("Hospital letter/appointment first — medical visas are decided on it. Without it the application is not ready.", "Pehle hospital letter/appointment — medical visa ka faisla isi par hota hai. Us ke baghair application tayyar nahi."));
    if (answers.medFunds === "no") {
      return no(q("Treatment + travel funds are not ready — medical visas need proof you can pay. Arrange funds/insurance/sponsor proof first, then check again. Never buy fake funds papers.", "Ilaaj + safar funds tayyar nahi — medical visa ke liye payment ka saboot chahiye. Pehle funds/insurance/sponsor saboot arrange karein, phir dobara check karein. Jaali funds papers kabhi na lein."));
    }
    if (answers.medFunds === "partial") check(q("Funds only partially ready — full treatment + travel proof must be shown before applying.", "Funds sirf kuch tayyar hain — apply se pehle poora ilaaj + safar saboot dikhana hoga."));
  }
  if (door === "transit") {
    if (answers.passportValidity === "less") {
      return no(q("Passport under 6 months: renew it first — most countries refuse entry/transit. After renewal, check again.", "Passport 6 mahinay se kam: pehle renew karwayein — zyada tar mulk entry/transit refuse kar dete hain. Renewal ke baad dobara check karein."));
    }
    if (answers.onward === "neither" || answers.destVisa === "not-yet") {
      check(q("Onward ticket + destination visa first — transit and airline boarding are decided on them.", "Pehle onward ticket + manzil ka visa — transit aur airline boarding ka faisla inhi par hota hai."));
    }
    if (answers.layover === "over-48") check(q("Over 48 hours usually needs a visitor visa, not a transit visa — check the transit country's official rule for your passport.", "48 ghantay se zyada ke liye aam tor par visitor visa chahiye, transit visa nahi — apne passport ke liye transit mulk ka official rule check karein."));
  }
  if (!Object.keys(answers).length) {
    check(q("Eligibility check not done — answer this category's simple questions from Home first.", "Eligibility check nahi hua — pehle Home se is category ke asaan sawalon ke jawab dein."));
  }
  return { state, notes };
}

/* ---------------- Hajj & Umrah ---------------- */
export function hajjEligibility(
  answers: Record<string, string>, t: T, nationality?: string,
): EligibilityVerdict {
  const notes: string[] = [];
  let state: EligibilityState = "yes";
  const check = (note: Quad) => { if (state === "yes") state = "check"; notes.push(t(note)); };
  if (answers.journey === "hajj" && nationality && nationality !== "Pakistan") {
    check(q("Hajj quota is by nationality: the Pakistan Government scheme is for Pakistani nationals. Check your own country's official Hajj authority/quota — do not pay for a Pakistan seat.", "Hajj quota nationality se hota hai: Pakistan Government scheme Pakistani nationals ke liye hai. Apne mulk ki official Hajj authority/quota check karein — Pakistan seat ke paisay na dein."));
  }
  if (answers.hajjHealth === "support" || answers.hajjHealth === "medical") {
    check(q("Health support needed: take doctor advice + medical certificate, and choose a licensed operator who supports it.", "Sehat support chahiye: doctor ki salah + medical certificate lein, aur licensed operator choose karein jo support de."));
  }
  if (answers.journey === "hajj" && answers.hajjGroup === "alone") {
    check(q("Hajj is quota + licensed-operator only in most countries — alone/self Hajj routes generally do not exist; official route only.", "Hajj zyada tar mulkon mein quota + licensed operator se hi hota hai — akelay/self Hajj route aam tor par nahi hota; sirf official route."));
  }
  if (!answers.journey) check(q("Eligibility check not done — answer the Hajj/Umrah questions from Home first.", "Eligibility check nahi hua — pehle Home se Hajj/Umrah sawalon ke jawab dein."));
  return { state, notes };
}
