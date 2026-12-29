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
  effectiveStatus, fundingKind, isExpired,
  type JobChannel, type StudyListing,
} from "./catalogue";
import { requirementFor } from "./requirements";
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
    const raw = localStorage.getItem(LS_KEY);
    const all = raw ? (JSON.parse(raw) as Record<string, Record<string, string>>) : {};
    all[door] = { ...answers };
    localStorage.setItem(LS_KEY, JSON.stringify(all));
  } catch { /* private mode — gating still works inside the Guide */ }
}
export function loadEligibilityAnswers(door: string): Record<string, string> | null {
  try {
    const raw = localStorage.getItem(LS_KEY);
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

  const status = effectiveStatus(s);
  if (status === "closed" || status === "discontinued" || status === "not-open-pakistan" || isExpired(s.deadline)) {
    return fail(q("Not open to apply now — do not pay anyone for this route.", "Abhi apply ke liye open nahi — is route ke liye kisi ko paisay na dein."));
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
  if (degreeRoute && (answers.jobQual === "matric" || answers.jobQual === "fsc")) {
    return fail(q("This route needs a degree / professional qualification — hidden for your qualification. Diploma/trade channels that fit you are shown instead.", "Is route ke liye degree / professional qualification chahiye — aap ki qualification ke liye chhupaya gaya hai. Aap ke liye fit diploma/trade channels dikhaye gaye hain."));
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
