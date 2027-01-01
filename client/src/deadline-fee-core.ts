// Deadline + applying-fee facts for EVERY university / route / link.
//
// Owner rule (29 Dec 2026): "jo be university ya link batata ho us ke
// sth deadline be must honi chaya" + "or applying fees be must show
// ho" + every combination checked so wrong information is not shown
// even 0%.
//
// Honesty rules enforced here, in one place, so no surface can drift:
// - An exact fee is printed only where the verified catalogue text
//   already states that exact application fee.
// - FREE is printed only for a route whose verified catalogue entry
//   says applying is free (and always with its cycle/status scope).
// - Tuition, stipends, salary thresholds and total package cost are
//   NEVER relabelled as the applying fee.
// - Unknown / programme-dependent / institution-dependent facts say
//   "check official page" instead of guessing.
// - Closed, upcoming, discontinued and not-open-to-Pakistan routes
//   keep that status in the deadline line itself, so a future
//   eligible-country date can never read as "apply now".
import { FEE_ROUTES, JOB_CHANNELS, STUDY, cutoffPhaseNote, displayDeadlineNote, laterDeadlineOpen, listingDeadlinePassed, type FeeRoute, type JobChannel, type StudyListing } from "./catalogue";
import { GUIDES, type Guide } from "./visa-data";

export interface DeadlineFeeFacts {
  deadline: string;
  applicationFee: string;
}

const MONTHS = ["January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"];

export function formatDeadlineDate(iso: string | null | undefined): string {
  if (!iso) return "";
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return iso;
  const month = MONTHS[Number(m[2]) - 1];
  if (!month) return iso;
  return `${Number(m[3])} ${month} ${m[1]}`;
}

/** Calendar days from `now` to an ISO date (deadline day = 0). */
export function daysUntilAt(iso: string | null | undefined, now: Date): number | null {
  if (!iso) return null;
  const t = new Date(`${iso}T00:00:00Z`).getTime();
  if (Number.isNaN(t)) return null;
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((t - today) / 86400000);
}

function firstSentence(text: string): string {
  const clean = text.replace(/\s+/g, " ").trim();
  const m = /^.*?[.!?](?=\s|$)/.exec(clean);
  return (m ? m[0] : clean).trim();
}

/* ------------------------------------------------------------------ */
/* Study                                                               */
/* ------------------------------------------------------------------ */

/** Exact application-fee wording already verified in catalogue prose.
 *  Anything not listed here falls back to the budget rule below —
 *  never to tuition or total-cost figures. */
const STUDY_EXACT_APPLICATION_FEE: Record<string, string> = {
  "qatar-uni-graduate":
    "QR 350 non-refundable graduate application fee, paid only inside the official online application (application is incomplete until paid).",
  "hbku":
    "QAR 250 non-refundable application fee where stated on the college admission page — pay only inside the official portal.",
  "aus-sharjah-private":
    "AED 400 + 5% VAT application fee. The President's Scholarship includes an application-fee waiver for that scholarship route — confirm how/when the waiver is applied on the official AUS page before paying.",
  "aub-beirut-private":
    "Was USD 50 non-refundable for the CLOSED Fall 2027–28 freshman cycle — that is not a confirmed current-cycle fee. Check the official AUB page for the next cycle; do not pay anyone for late entry.",
  "csc-china-hec":
    "FREE — no CSC/HEC application fee for this route; only the USAT/HAT test fee applies. Never pay an agent for this scholarship.",
  "csc-china-type-b":
    "Not one fixed fee — each designated Chinese university sets any university application fee in its own official Type B call. Check that university's official call before paying, and pay only through its official system.",
  "mext-teacher-training":
    "FREE — the Embassy of Japan charges no application fee and has no agents/representatives for this scholarship. Never pay anyone for forms.",
  "mext-japan":
    "FREE in the closed cycle — the Embassy charged no application fee. Confirm the next cycle on the official embassy page; never pay an agent.",
  "fulbright-usa":
    "FREE to apply through USEFP in the closed cycle — never pay an agent for forms. Confirm the next cycle on the official USEFP page.",
  "romania-mfa":
    "Exempt in the closed 2026–2027 cycle (registration/application-processing/Romanian-language-test/doctoral-admission/aptitude-test fees were exempt under the official terms). The next cycle is not announced — confirm its terms officially before paying anyone.",
  "brunei-bdgs":
    "Previous-cycle terms included tuition exemption including acceptance/examination/registration/orientation fees. That cycle is CLOSED and the next cycle is not announced, so those terms are not a current fee promise — check the official MFA page.",
  "adb-jsp":
    "Institution-dependent — ADB-JSP has no single application fee. Example only: Ritsumeikan APU overseas applicants pay JPY 5,500 by credit card and it cannot be waived; that fee belongs to APU alone. Check your chosen designated institution's official call.",
  "gates-cambridge-uk":
    "Exact amount not confirmed here — the Cambridge application fee is NOT covered by Gates Cambridge. Check your exact course/application on the official Cambridge/Gates pages before paying.",
  "si-sweden-not-open":
    "NOT OPEN to Pakistan — do not apply or pay for this route. For eligible countries only, the University Admissions application fee is not covered by SI; exact fee is on the official University Admissions site.",
  "si-pioneering-women-stem-not-open":
    "NOT OPEN to Pakistan — do not apply or pay for this route. For eligible countries only, the University Admissions fee is not covered by SI; exact fee is on the official University Admissions site.",
  "turkiye-burslari":
    "FREE on the official TBBS online application according to the verified fee guide — confirm the current IsDB Joint / general call terms on the official Türkiye Scholarships page, and never pay an agent.",
  "gem-erasmus":
    "FREE — no application fee for GEM, and scholarship consideration is automatic with no separate form (official GEM apply page, checked 30 Dec 2026).",
  "glocal-erasmus":
    "Exact applying fee not confirmed here — check the official GLOCAL/Glasgow application page before paying (checked 30 Dec 2026). Tuition/participation cost is not the application fee.",
  "euroculture-erasmus":
    "Exact applying fee not confirmed here — check the official Euroculture admissions page before paying (checked 30 Dec 2026). Tuition/participation cost is not the application fee; the scholarship itself covers full tuition.",
  "clmce-erasmus":
    "Applying fee: not stated on the official CLMCE/Glasgow pages read — check official portal before paying; never pay an agent • Self-funded tuition: check official Glasgow page • Scholarship if awarded: all tuition + complete travel insurance + €1,400/month × 24 months (max €33,600), or 3 × €1,000 advances deducted leaving €1,275/month • Last checked: 30 Dec 2026",
  "fipdes-erasmus":
    "Applying fee: not stated on the official FIPDes pages read — check official portal before paying; never pay an agent • Self-funded participation costs (official scholarships page): non-EU €10,000/year, EU €5,000/year • Scholarship if awarded: participation costs covered + €1,400/month up to 24 months (max €33,600) • Last checked: 30 Dec 2026",
  "epog-jm-erasmus":
    "Applying fee: not stated on the official EPOG pages read — check official portal before paying; never pay an agent • Self-funded tuition (official tuition page): waived to €1,000/year if personal income during EPOG studies is below €26,400/year (parents' support/savings do not count) • Scholarship if awarded: tuition covered incl. health + accident insurance + €1,400/month both academic years • Last checked: 31 Dec 2026",
  "glodep-erasmus":
    "Applying fee: check official portal for exact fee — pay before your call deadline; application must be submitted AND paid before the deadline or it is invalid/ineligible (FAQ), and the generic 'payment before 15 March 2027' line does not extend the 31 January scholarship call • Self-paid tuition: €4,200/academic year by end of September • EMJM scholarship if awarded: tuition €4,200/year to consortium + €1,400/month + health insurance; GLODEP scholarship: tuition waiver + health insurance • Last checked: 31 Dec 2026",
  "planthealth-erasmus":
    "Applying fee: not stated on the official PlantHealth pages read — check official portal before paying; never pay an agent • Scholarship if awarded: 100% participation costs + €1,400/month up to 24 months; consortium scholarship is a fee waiver only, first call only • Last checked: 31 Dec 2026",
  "emle-erasmus":
    "Applying fee: not stated on the official EMLE application page — check official portal before paying; never pay an agent • Self-funded tuition: non-European €12,000/year, European €7,500/year (€800 first instalment; second €11,200 / €6,700 due 31 May) • Scholarship if awarded: up to €1,400/month + insurance; tuition waiver not stated in plain words officially — confirm with EMLE • Last checked: 31 Dec 2026",
  "globe-erasmus":
    "FREE — official GLOBE apply page states there is no application fee; Stage 1 is form-only with no supporting documents • Participation costs on the official page are worded for the second edition (2026–2028), not a confirmed 2027–2029 fee — check official page • Scholarship if awarded: full participation fees for 24 months + €1,400/month • Last checked: 1 Jan 2027",
  "ilspsd-erasmus":
    "Applying fee: not stated on the official ILSPSD pages read — check official portal before paying; never pay an agent • Scholarship if awarded: €1,400/month for 24 months + tuition fee exemption • Self-funded tuition: check official consortium fees page for 2027–2029 • Last checked: 1 Jan 2027",
  "mundus-journalism":
    "Applying fee: exact amount not confirmed here — check the official admissions/application-process page before paying; never pay an agent • Self-funded tuition 2027–2029 (not applying fee): Year 1 €9,000 non-EU (EU/EEA no Year 1 tuition under Danish law); Year 2 €12,000 EU/EEA and non-EU • Payment: invoiced in instalments before each semester • Erasmus+ stipend: up to €6,000 for Year 2 expected for non-scholarship students — expected/not guaranteed, applied after course start via Aarhus • Scholarship if awarded: full tuition waiver both years + €1,400/month up to 24 months + free health/liability insurance (10–15 expected, no guarantee) • Last checked: 31 Dec 2026",
  "erasmus-mundus":
    "No central Erasmus Mundus application form or central fee. The exact programme/consortium may set its own application fee — check your exact programme's official page before paying. Never pay for a 'central' Erasmus form.",
  "daad-database":
    "Programme-dependent — DAAD has no single application fee for every programme. Check your exact programme/course official page before paying; never pay anyone claiming a DAAD shortcut.",
  "daad-epos":
    "Course-dependent — applications go to the exact EPOS course, so check that course's official page for any application fee before paying; never pay anyone claiming a DAAD shortcut.",
  "france-study":
    "Études en France fee PKR 30,000 non-refundable (Campus France Pakistan, official) — pay only after Campus France Pakistan sends the payment request, to Alliance Française Karachi as instructed. University applying fee is separate: check the exact programme's official page.",
  "france-paris-saclay-ai":
    "Études en France fee PKR 30,000 non-refundable (Campus France Pakistan, official) — pay only after the payment request. University applying fee: exact amount not confirmed here — check the official programme page; tuition is not the applying fee.",
  "france-grenoble-ensimag-ai":
    "Études en France fee PKR 30,000 non-refundable (Campus France Pakistan, official) — pay only after the payment request. University applying fee: exact amount not confirmed here — check the official programme page; tuition is not the applying fee.",
  "france-grenoble-mosig-cs":
    "Études en France fee PKR 30,000 non-refundable (Campus France Pakistan, official) — pay only after the payment request. University applying fee: exact amount not confirmed here — check the official programme page; tuition is not the applying fee.",
  "france-grenoble-cybersecurity":
    "Études en France fee PKR 30,000 non-refundable (Campus France Pakistan, official) — pay only after the payment request. University applying fee: exact amount not confirmed here — check the official programme page; tuition is not the applying fee.",
  "france-sorbonne-cs-digit":
    "Études en France fee PKR 30,000 non-refundable (Campus France Pakistan, official) — pay only after the payment request. University applying fee: exact amount not confirmed here — check the official programme page; tuition is not the applying fee.",
  "france-ip-paris-data-ai":
    "Études en France fee PKR 30,000 non-refundable (Campus France Pakistan, official) — pay only after the payment request. University applying fee: exact amount not confirmed here — check the official programme page; tuition is not the applying fee.",
  "france-cote-azur-cs":
    "Études en France fee PKR 30,000 non-refundable (Campus France Pakistan, official) — pay only after the payment request. University applying fee: exact amount not confirmed here — check the official programme page; tuition is not the applying fee.",
  "eiffel-france":
    "Exact student applying fee not confirmed here. Submission is institution-only — ask the French institution / check the official Campus France call; do not pay anyone promising to submit for you.",
  "ireland-goi":
    "Exact applying fee not confirmed for the unannounced 2027 call. Previous-cycle terms are preparation only, not a current fee promise — check the official HEA page and your Irish institution.",
  "finland-study":
    "Migri first residence permit for studies: €670 online from 1 January 2027 (was €600); applications pending before 1 January 2027 stay on the old €600 online fee. Pay only in Enter Finland — Migri does not start processing before payment. Tuition/living-cost proof is separate.",
  "hkpfs-hongkong":
    "Exact applying fee not confirmed here for the closed cycle — check the official RGC/university pages for the next cycle before paying.",
};

const STUDY_DEADLINE_OVERRIDE: Record<string, string> = {
  "france-study":
    "CLOSED for Sep 2027 Candidature (15 Dec 2026). Pre-Consular with final admission letter: 30 Dec 2026 (Jan–Mar 2027 intake) / 30 Aug 2027 (Sep–Nov 2027 intake). University deadlines separate — check each programme.",
  "france-paris-saclay-ai":
    "Études en France Candidature CLOSED 15 Dec 2026; Pre-Consular with final admission letter by 30 Aug 2027 for Sep–Nov 2027 intake. University's own deadline: check official programme page.",
  "france-grenoble-ensimag-ai":
    "Études en France Candidature CLOSED 15 Dec 2026; Pre-Consular with final admission letter by 30 Aug 2027 for Sep–Nov 2027 intake. University's own deadline: check official programme page.",
  "france-grenoble-mosig-cs":
    "Études en France Candidature CLOSED 15 Dec 2026; Pre-Consular with final admission letter by 30 Aug 2027 for Sep–Nov 2027 intake. University's own deadline: check official programme page.",
  "france-grenoble-cybersecurity":
    "Études en France Candidature CLOSED 15 Dec 2026; Pre-Consular with final admission letter by 30 Aug 2027 for Sep–Nov 2027 intake. University's own deadline: check official programme page.",
  "france-sorbonne-cs-digit":
    "Études en France Candidature CLOSED 15 Dec 2026; Pre-Consular with final admission letter by 30 Aug 2027 for Sep–Nov 2027 intake. University's own deadline: check official programme page.",
  "france-ip-paris-data-ai":
    "Études en France Candidature CLOSED 15 Dec 2026; Pre-Consular with final admission letter by 30 Aug 2027 for Sep–Nov 2027 intake. IP Paris university sessions run to 31 May 2027 (official).",
  "france-cote-azur-cs":
    "Études en France Candidature CLOSED 15 Dec 2026; Pre-Consular with final admission letter by 30 Aug 2027 for Sep–Nov 2027 intake. University's own deadline: check official programme page.",
  "russia-quota":
    "CLOSED / channel not confirmed — the previously published 15 January 2027 date must be re-confirmed with Rossotrudnichestvo / Russian House / Russian Embassy official channels because the old portal was shut down. Do not register or pay on any look-alike site.",
  "slovakia-nsp":
    "CLOSED NOW — next window deadline 30 April 2027, 16:00 CET. This is the next actionable window, not an open-now call; you need a host institution acceptance letter.",
  "turkiye-burslari":
    "UPCOMING — IsDB Joint Scholarship Program 2027 applications 10 January–20 February 2027 (Pakistan: PhD high-technology only). The general Türkiye Scholarships 2027 call/dates are NOT announced yet — do not treat 20 February as the general deadline.",
  "jj-wbgsp-2027":
    "UPCOMING — admission first. Window #1 closes 26 February 2027 and Window #2 closes 21 May 2027; apply only in the window listing your programme, and only if admitted to a participating master's programme.",
  "adb-jsp":
    "No single ADB-JSP deadline — your chosen designated institution sets it. Example only: Ritsumeikan APU deadline 8 January 2027, 23:59 Japan time; that date belongs to APU alone.",
  "aus-sharjah-private":
    "President's Scholarship Fall 2027 deadline 1 April 2027. You must first receive an AUS admission offer; general admission deadlines are programme/intake-specific on the official AUS page.",
  "finland-study":
    "No single central deadline — your Finnish institution sets the admission deadline. After admission, Migri study-permit fee is €670 online from 1 January 2027 (was €600; pending pre-1-Jan applications stay on the old fee).",
};

export function studyDeadlineText(s: StudyListing, now = new Date()): string {
  const override = STUDY_DEADLINE_OVERRIDE[s.id];
  if (override) return override;

  const date = formatDeadlineDate(s.deadline);
  // Cutoff-aware (1 Jan 2027 timezone fix): where the official
  // page states an exact time/zone, expiry is that instant in
  // absolute time — never the viewer's local calendar date.
  const expired = listingDeadlinePassed(s, now);
  const phase = cutoffPhaseNote(s, now);
  const phaseText = phase ? ` ${phase}` : "";

  if (s.status === "discontinued") {
    return "DISCONTINUED — no application deadline. Do not apply or pay anyone for this programme.";
  }
  if (s.status === "not-open-pakistan") {
    return date
      ? `NOT OPEN to Pakistan — do not apply or pay. Eligible-country date shown only for recognition: ${date}. ${firstSentence(displayDeadlineNote(s, now))}`
      : `NOT OPEN to Pakistan — do not apply or pay. ${firstSentence(displayDeadlineNote(s, now))}`;
  }
  if (laterDeadlineOpen(s, now) && s.laterDeadline) {
    // Split deadline: first group closed, later group still open
    // (EMLE European to 15 Jan 2027) — never read as fully closed
    // or as open for the group whose date has passed.
    const laterTime = s.laterDeadlineTimeLabel ? `, ${s.laterDeadlineTimeLabel}` : "";
    const laterNote = s.laterClosingSoonNote ? ` ${s.laterClosingSoonNote}` : "";
    return `Deadline: ${formatDeadlineDate(s.laterDeadline)}${laterTime}.${laterNote}${phaseText}`;
  }
  if (expired) {
    return `CLOSED — deadline was ${date}. Do not apply or pay unless the official page announces a new cycle. ${firstSentence(displayDeadlineNote(s, now))}`;
  }
  if (s.status === "closed") {
    return date
      ? `CLOSED NOW — stated/next date ${date} is not an open-now invitation. ${firstSentence(displayDeadlineNote(s, now))}`
      : `CLOSED — next cycle not confirmed here. ${firstSentence(displayDeadlineNote(s, now))}`;
  }
  if (s.status === "upcoming") {
    return date
      ? `UPCOMING — not open yet. Stated closing date: ${date}. ${firstSentence(displayDeadlineNote(s, now))}`
      : `UPCOMING — exact dates not announced yet; no guessed deadline. ${firstSentence(displayDeadlineNote(s, now))}`;
  }
  if (s.deadlineChipLabel) {
    // Institution/course/round-dependent date: the chip label carries
    // the safe wording; never turn it into a plain countdown promise.
    return s.deadlineChipLabel;
  }
  if (s.deadline) {
    const time = s.deadlineTimeLabel ? `, ${s.deadlineTimeLabel}` : "";
    const note = s.closingSoonNote ? ` ${s.closingSoonNote}` : "";
    return `Deadline: ${date}${time}.${note}${phaseText}`;
  }
  if (s.status === "open") {
    return `Open route, but no single confirmed deadline here — institution/programme-dependent. ${firstSentence(displayDeadlineNote(s, now))}`;
  }
  return `No single confirmed deadline here — programme/institution-dependent; check the official page. ${firstSentence(displayDeadlineNote(s, now))}`;
}

export function studyApplicationFeeText(s: StudyListing, now = new Date()): string {
  const exact = STUDY_EXACT_APPLICATION_FEE[s.id];
  if (exact) return exact;

  const expired = listingDeadlinePassed(s, now) && !laterDeadlineOpen(s, now);
  const notNow = s.status === "closed" || s.status === "discontinued" ||
    s.status === "not-open-pakistan" || expired;

  if (s.budget === "Free to apply") {
    if (s.status === "not-open-pakistan") {
      return "NOT OPEN to Pakistan — do not apply or pay. Any free-application wording belongs only to eligible countries/cycles; confirm eligibility on the official page first.";
    }
    if (notNow) {
      return `Was FREE to apply for this route in the stated cycle (catalogue checked ${s.lastChecked}) — it is not open now, so do not pay anyone. Confirm the next cycle's terms on the official page. Separate test/university/visa fees may still apply.`;
    }
    if (s.status === "upcoming") {
      return `FREE to apply for this route when the official window opens (catalogue checked ${s.lastChecked}) — confirm the new call terms on the official page. Separate test/university/visa fees may still apply.`;
    }
    return `FREE to apply for this route (catalogue checked ${s.lastChecked}). Separate test/university/visa fees may still apply — confirm on the official page before paying anyone.`;
  }

  // Low / Medium / Check official site are budget levels, not fees.
  return "Exact applying fee not confirmed here — check the official Admissions / Apply page before paying. Tuition or total cost is not the application fee.";
}

export function studyDeadlineFee(s: StudyListing, now = new Date()): DeadlineFeeFacts {
  return {
    deadline: studyDeadlineText(s, now),
    applicationFee: studyApplicationFeeText(s, now),
  };
}

/* ------------------------------------------------------------------ */
/* Jobs                                                                */
/* ------------------------------------------------------------------ */

const JOB_DEADLINE_OVERRIDE: Record<string, string> = {
  "beoe-foreign-jobs":
    "Each live demand has its own closing/validity — a real Permission Number is valid 120 days. Check the exact BEOE listing; expired demands must not be sold to you.",
  "oec-jobs":
    "Each OEC posting has its own closing date — check the exact live posting on oec.gov.pk. Do not trust an old screenshot or agent date.",
  "oec-eps-korea":
    "EPS Korea rounds/tests have their own announced dates — check the exact current OEC/EPS notice. No fixed deadline is confirmed here.",
  "eures-europe":
    "Each EURES vacancy has its own closing date — check the exact live vacancy. No single EURES deadline exists.",
  "beoe-oep-list":
    "Verification list only — no job application deadline here. Check the OEP licence validity/expiry and the exact demand's Permission Number on BEOE before paying anything.",
  "germany-chancenkarte":
    "No single fixed deadline confirmed here — appointment/portal timing depends on the German mission for your residence. Check the official mission page and apply early.",
  "germany-ausbildung":
    "Employer/training-start deadlines vary by exact Ausbildung offer — check the employer offer and German mission timing. No single deadline is confirmed here.",
  "italy-flussi":
    "Decreto Flussi 2027: employer files in the official window for 165,850 entries (76,200 non-seasonal, 89,000 seasonal, 650 self-employed) — check the official Italian page for the current window. Worker does not apply directly; do not pay for a quota slot.",
  "saudi-qiwa-check":
    "Contract-verification service, not a job deadline — check your exact contract/offer in Qiwa and with the employer. No fixed deadline is confirmed here.",
};

const JOB_FEE_OVERRIDE: Record<string, string> = {
  "beoe-foreign-jobs":
    "Exact applying/processing fee not confirmed here — pay only official challan/receipt amounts for a real Permission Number through a licensed OEP. No permission number = do not pay.",
  "oec-jobs":
    "FREE OEC registration/application on oec.gov.pk; a specific posting may state a Rs. 500–1000 bank challan only if the ad says so. Never pay unofficial sites/agents.",
  "oec-eps-korea":
    "FREE OEC registration/application on oec.gov.pk; a specific EPS/posting challan applies only if the official ad states it (Rs. 500–1000 range in the verified fee guide). Never pay unofficial sites/agents.",
  "eures-europe":
    "Exact applying fee not confirmed here — check the exact vacancy/employer on EURES. Never pay anyone for a job or interview.",
  "beoe-oep-list":
    "No applying fee for checking this list. Any later government/OEP charge must be by official challan/receipt for a real demand — never to a personal account.",
  "germany-chancenkarte":
    "Germany national visa fee normally €75 — verify on the official German mission page before paying. Salary/funds proof is not a fee to an agent.",
  "germany-ausbildung":
    "Germany national visa fee normally €75 — verify on the official German mission page before paying. Training salary is paid to you, not a fee.",
  "italy-flussi":
    "Exact applying fee not confirmed here — check the official Italian consulate/portal page before paying; pay only officially. Never pay for a quota slot (2027 quota 165,850 entries, employer-led).",
  "saudi-qiwa-check":
    "Exact fee not confirmed here — verify in Qiwa / with the employer through official channels. Do not pay a middleman to 'verify' a contract.",
};

export function jobDeadlineText(j: JobChannel): string {
  return JOB_DEADLINE_OVERRIDE[j.id] ?? j.deadlineNote ?? j.timelineLabel ??
    "No fixed deadline confirmed here — the live official advert/listing controls the closing date. Check it before applying.";
}

export function jobApplicationFeeText(j: JobChannel): string {
  return JOB_FEE_OVERRIDE[j.id] ?? j.costNote ??
    "Exact applying fee not confirmed here — check the official listing before paying. Never pay anyone for a job.";
}

export function jobDeadlineFee(j: JobChannel): DeadlineFeeFacts {
  return { deadline: jobDeadlineText(j), applicationFee: jobApplicationFeeText(j) };
}

/* ------------------------------------------------------------------ */
/* Visit / category guides                                             */
/* ------------------------------------------------------------------ */

export function guideDeadlineFee(g: Guide): DeadlineFeeFacts {
  return {
    deadline: `No single fixed deadline stated here — apply timing: ${g.timeNote}`,
    applicationFee: g.feeNote,
  };
}

export function categoryDeadlineFee(cost: string, lastDate: string, door = ""): DeadlineFeeFacts {
  const medical = door === "medical"
    ? " Hospital/treatment cost is separate from the visa applying fee and must be proved/paid only through the hospital's official channel."
    : "";
  return {
    deadline: `No single fixed deadline stated here — apply timing: ${lastDate}`,
    applicationFee: `${cost}${medical}`,
  };
}

export const HAJJ_PAKISTAN_FACTS: DeadlineFeeFacts = {
  deadline: "Registration reopened 21 December 2026, 10:00 PKT for a few refund seats, first-come first-served; closing date and seat count were not announced. Verify current status on MoRA/Pak Hajj before paying.",
  applicationFee: "Full Hajj package lump sum via official 1LINK PSID — Hajj 2027 official cost was Rs 1,200,000 long / Rs 1,300,000 short. This is the full package amount, not a small application fee; re-verify the current amount officially.",
};
export const UMRAH_OFFICIAL_FACTS: DeadlineFeeFacts = {
  deadline: "Umrah 1448: last visa issuance 9 March 2027, last entry 23 March 2027, last departure 7 April 2027. Confirm the current season on Nusuk/KSA Visa.",
  applicationFee: "US$80 visa fee + US$10.50 visa digital services + US$10.50 insurance digital services = US$101, plus medical insurance priced by the insurer. Nusuk Umrah/Rawdah permits are FREE; hotel/package charges are separate.",
};
export const HAJJ_UMRAH_INFO_FACTS: DeadlineFeeFacts = {
  deadline: "Hajj/Umrah timing is route-specific: Pakistan Hajj registration reopened 21 December 2026 with no announced closing date/seat count; Umrah 1448 last visa issuance is 9 March 2027. Confirm your exact route officially.",
  applicationFee: "Route-specific: Umrah visa US$101 + medical insurance and Nusuk permits FREE; Pakistan Hajj is a full package lump sum (Rs 1,200,000 long / Rs 1,300,000 short for Hajj 2027), not a small applying fee. Confirm before paying.",
};
export const HOTEL_BOOKING_FACTS: DeadlineFeeFacts = {
  deadline: "No fixed booking deadline is confirmed here — listed hotel/package availability and prices change with season/Ramadan. Confirm exact dates and availability with the operator/official source before paying.",
  applicationFee: "The charge shown is the listed hotel/package charge, not a visa/permit applying fee. Umrah visa is US$101 + medical insurance and Nusuk permits are FREE; confirm the full written split before paying.",
};

/* ------------------------------------------------------------------ */
/* Fee routes (Fees Calculator)                                        */
/* ------------------------------------------------------------------ */

const FEE_ROUTE_FACTS: Record<string, DeadlineFeeFacts> = {
  "denmark-work": {
    deadline: "No single deadline — apply after a real job offer. New thresholds/fee apply from 1 January 2027; Collective Agreement Scheme is not open to Pakistan.",
    applicationFee: "SIRI work-scheme application fee DKK 6,395 from 1 January 2027 (2026 fee DKK 6,810) — confirm on the official application page and pay only with your case order ID.",
  },
  "germany-national": {
    deadline: "No single fixed deadline — mission/appointment timing depends on your residence and route. Salary thresholds from 1 January 2027 are pay to you, not a deadline.",
    applicationFee: "National visa fee normally €75 — verify on the official German mission page. Blocked-account/salary figures are not application fees.",
  },
  "netherlands-hsm-blue-card": {
    deadline: "No fixed deadline — employer/sponsor-led. Your application date decides the salary criteria: 2027 figures from 1 January 2027.",
    applicationFee: "IND application fee €438 from 1 January 2027 (2026 fee €423) — verify on ind.nl. Salary criteria are pay to you, not a fee.",
  },
  "belgium-single-permit": {
    deadline: "No single deadline — employer-led. The region of the principal place of work decides the salary threshold (Flanders / Wallonia / Brussels); Brussels figures are basic monthly remuneration only and subject to regional government approval.",
    applicationFee: "Exact applying fee not confirmed here — check the official page of the region of your principal place of work before paying. Salary thresholds are pay to you, not a fee.",
  },
  "austria-rwr-blue-card": {
    deadline: "No single deadline — employer-led. 2027 salary thresholds apply from 1 January 2027; confirm the updated official Austrian page before signing.",
    applicationFee: "Exact applying fee not confirmed here — check the official Austrian migration portal page for your route before paying. Salary thresholds are pay to you, not a fee.",
  },
  "poland-residence-work": {
    deadline: "No single deadline — employer/contract based. From 1 January 2027 at least PLN 4,950 gross/month (any hours/contract type); a 2026-filed case decided in 2027 needs an updated contract/annex at the new level. EU Blue Card: processing 60 days after a complete application; permit for the employment period plus 3 months, at most 3 years; you must already be legally residing in Poland when you apply.",
    applicationFee: "EU Blue Card applying fee exact: 440 PLN, paid in advance when submitting (official MOS Q&A, checked 29 Dec 2026). Single-permit applying fee is separate and not confirmed here — check the official MOS page before paying. Salary figures (PLN 4,950/month; Blue Card 160,264.08 PLN/year for 2026 applications) are pay to you, not a fee.",
  },
  "luxembourg-work": {
    deadline: "No single deadline — employer/ADEM-certificate based; visa D approved before travel. Social minimum wage from 1 January 2027: €2,876.60/month unqualified, €3,451.92/month qualified (old €2,771.33 / €3,325.59); Blue Card €65,652/year since 3 March 2026.",
    applicationFee: "Residence-permit issuance fee €80 after approval; exact visa D fee not confirmed here — check the official Guichet.lu page/representation before paying. Salary amounts are pay to you, not a fee.",
  },
  "ireland-employment-permits": {
    deadline: "No single deadline — apply at least 12 weeks before the proposed start date. General floors from 1 March 2026: €36,605 / €34,009 / €32,691; the January 2027 increase will not be implemented, no invented 2027 figure.",
    applicationFee: "General Employment Permit processing fee €1,000 for 6–24 months (€500 for 6 months or less); Critical Skills fee €1,000 stated officially. Salary floors are pay to you, not a fee.",
  },
  "finland-work-permits": {
    deadline: "No single deadline — job-offer based, first permit from abroad. Fees from 1 January 2027; salary limits €3,937/month and €1,600/month are 2026 limits — 2027 limits not published yet, recheck with Migri in January 2027.",
    applicationFee: "Online first-permit fee from 1 January 2027: employed person €1,000 (was €750), specialist / EU Blue Card €530 unchanged; pending pre-1-Jan applications stay on old fees. Salary limits are pay to you, not a fee.",
  },
  "sweden-work-permit": {
    deadline: "No single deadline — employer-offer based. Salary floor from 1 June 2026: SEK 34,470/month before tax (90% of median SEK 38,300); exempt SEK 28,725/month; extensions from 2 December 2026 meet the new requirement. Median updates every June — SEK 34,470 is not a fixed 2027 figure.",
    applicationFee: "Exact applying fee not confirmed here — check the official Swedish Migration Agency page before paying. Salary floor (SEK 34,470/month; EU Blue Card SEK 53,625/month) is pay to you, not a fee.",
  },
  "france-talent-work": {
    deadline: "No single deadline — contract/project based. Salarié qualifié €39,582/year (France master's / innovative R&D / intra-group only); EU Blue Card €59,373/year, contract 6+ months; arrêté of 21 August 2025 reference salary, old 2x SMIC gone.",
    applicationFee: "Exact applying fee not confirmed here — check the official Service Public talent page before paying. Salary thresholds and founder resources (€22,768.20/year) are not a fee.",
  },
  "spain-highly-qualified": {
    deadline: "No single deadline — employer/UGE-CE filing based. Blue Card general and national permit €41,356.36/year; reduced Blue Card €33,085.09/year in two cases only. No invented 2027 figure — update after the INE salary survey, expected mid-2027. Digital Nomad is a separate dedicated route — see its own card, Guide steps and fee route.",
    applicationFee: "Exact applying fee not confirmed here — check the official inclusion.gob.es page/form before paying. Salary thresholds are pay to you, not a fee.",
  },
  "spain-digital-nomad": {
    deadline: "No single deadline — company activity at least 1 year and your relationship at least 3 months before applying. Income floor €3,000.67/month from 1 January 2027, tied to SMI €1,286/month in 14 payments (€18,004/year) at 200%; when SMI changes the floor changes — recheck the official page. From abroad: consular teleworker visa (1 year).",
    applicationFee: "UGE initial-application fee exactly €73.26 (main applicant and each family member, official UGE FAQ, paid online in advance). Consular visa fee separate — check the official Spanish consulate page before paying. Income floor €3,000.67/month is income you show, not a fee.",
  },
  "italy-work": {
    deadline: "Blue Card: no quota deadline, employer/contract based, outside Decreto Flussi; pay guidance about €36,278–€36,300/year (earlier about €35,500) changes with ISTAT data — no fixed statutory amount. Decreto Flussi 2027 employer window: 165,850 entries (76,200 non-seasonal, 89,000 seasonal, 650 self-employed), worker does not apply directly.",
    applicationFee: "Exact applying fee not confirmed here — check the official Italian consulate/portal page before paying. Blue Card salary guidance is pay to you, not a fee; never pay for a quota slot.",
  },
  "portugal-work": {
    deadline: "No single deadline — contract based, residence visa first then AIMA permit. Minimum wage €920/month in 2026, €970/month from 1 January 2027 approved 16 December 2026 (confirm published decree-law). D3 3x IAS = €1,611.39/month in 2026 only (2027 IAS not published yet). Blue Card AIMA €2,157/month / shortage €1,725.60 uses 2023 salary data.",
    applicationFee: "Exact applying fee not confirmed here — check the official Portuguese consulate and AIMA pages before paying. Salary amounts (D1 minimum wage; D3 1.5x average or 3x IAS; Blue Card 1.5x average, no IAS alternative) are pay to you, not a fee.",
  },
  "czechia-work": {
    deadline: "No single deadline — listed-vacancy/contract based. Employee Card minimum wage CZK 22,400/month in 2026, CZK 24,900/month from 1 January 2027 (CZK 148.30/hour, at least 15 hours/week). Blue Card CZK 73,823 gross/month only for decisions 1 May 2026–30 April 2027; changes every May, decision date counts not filing.",
    applicationFee: "Applying fee exact (official ipc.gov.cz): CZK 5,000 at a Czech diplomatic mission abroad; CZK 2,500 inside Czechia. Salary amounts are pay to you, not a fee.",
  },
  "greece-work": {
    deadline: "No single deadline — employer/quota based. Metaklisi 2026 quota 94,240 (44,240 dependent, 48,000 seasonal, 2,000 highly qualified), worker does not apply directly; 2027 quota not announced yet. Minimum wage €920/month from 1 April 2026 in 14 payments (€12,880/year), no change on 1 January 2027. Blue Card 1.6x average, contract 6+ months, valid 3 years; portal €31,918.83 is a 2024 figure, not current 2027.",
    applicationFee: "Exact applying fee not confirmed here — check the official Greek Ministry/consulate page before paying. Salary amounts are pay to you, not a fee; never pay for a quota place.",
  },
  "malta-work": {
    deadline: "No single deadline — employer-led, decision may take up to 4 months. Single Permit has no named salary floor; minimum wage €229.44/week in 2026, €239.85/week from 1 January 2027 (legal notice 24 December 2026). Key Employee €45,000/year, Specialist €30,000/year, Blue Card 1.5x average (portal €34,956 is 2024-based, not fixed 2027).",
    applicationFee: "Current fee exact: first-time Single Permit €600 (renewal €150/year, change of employer €600), pay only officially. Announced €800 plus €400/year adult contribution is NOT law yet — Parliament resumes 11 January 2027. Salary amounts are pay to you, not a fee.",
  },
  "hungary-work": {
    deadline: "No single deadline — employer/contract based. Blue Card HUF 1,091,244/month from 1 January 2027 (listed health HUF 872,995/month), contract 6+ months, applies to cards valid in 2027 and 2026-filed cases decided in 2027; 2026 figures are old. Ordinary route only Armenia/Georgia/Philippines — Pakistan not eligible; guest-worker closed to new applicants from 6 June 2026; 2027 quota 10,000 including extensions.",
    applicationFee: "Applying fee exact (official OIF): residence permit + entry visa EUR 110 at a diplomatic mission/consular post; EU Blue Card in Hungary HUF 39,000 in person or HUF 26,000 via Enter Hungary. Salary amounts (Blue Card HUF 1,091,244/month; minimum wage HUF 347,000/month, guaranteed HUF 396,000/month) are pay to you, not a fee.",
  },
  "romania-work-visa": {
    deadline: "No single deadline — employer/quota based. Aviz de muncă ended 27 April 2026 (Ordinance 32/2026). D/AM2 shortage list 372 occupations, 2026 quota 90,000; 2027 quota 80,000 is a draft only, not adopted or settled. Minimum wage RON 4,325/month from 1 July 2026, same on 1 January 2027. D/AM1 floor RON 9,192/month in 2026; RON 9,649 for 2027 not shown in force without published-law confirmation. Employer/agency files; worker does not file directly.",
    applicationFee: "Exact applying fee not confirmed here — check the official WorkinRomania/consulate page before paying. Salary amounts are pay to you, not a fee; never pay for a quota slot.",
  },
  "croatia-work-permit": {
    deadline: "No single deadline — employer/HZZ-test based. Ordinary permit usually needs the HZZ labour-market test. Minimum wage €1,050/month rising to €1,130/month on 1 January 2027 (night/Sunday/overtime excluded; sector agreement may set higher). Blue Card: no test, contract 6+ months, €3,024/month dated 2026 reference (€2,419.20/month recent qualification) — no invented 2027 figure.",
    applicationFee: "Applying fee exact (official mup.gov.hr): €74.32 for the granted stay and work permit, plus €31.85 biometric residence permit (€59.73 accelerated) and €9.29 issuance fee. Salary amounts are pay to you, not a fee.",
  },
  "lithuania-work": {
    deadline: "No single deadline — quota based. 2027 quota 25,500; 2026 quota exhausted in September 2026. Minimum wage €1,245/month (€7.61/hour) from 1 January 2027 alone does not satisfy the tests. Ordinary: matching qualification or 1 year experience in last 3 years or pay €2,411.40/month; post-quota €2,893.68/month, listed shortage 1x average. Blue Card outside quota €3,617.10/month (shortage €2,893.68/month), contract 6+ months. Average figures May 2026, change spring 2027 — not fixed 2027.",
    applicationFee: "EU Blue Card fee exact (EU Immigration Portal, checked 31 Dec 2026): €160 initial/renewal/replacement, €320 express; ordinary-route fee check official MIGRIS page. Salary amounts are pay to you, not a fee; never pay for a quota place.",
  },
  "bulgaria-work": {
    deadline: "No single deadline \u2014 employer/labour-market-test/quota based. Minimum wage \u20ac620.20/month to \u20ac660/month on 1 January 2027. Single Permit quota 20% of average headcount (35% SME), up to 3 years. Blue Card outside quota, contract 6+ months, salary at least 1.5x national average \u2014 formula, about \u20ac2,120/month December 2026 estimate, not a fixed 2027 figure.",
    applicationFee: "EU Blue Card fee exact (EU Immigration Portal): \u20ac55, express \u20ac45/\u20ac112; Single Permit fee check official Bulgarian page. Salary amounts are pay to you, not a fee; never pay for a quota place.",
  },
  "estonia-work": {
    deadline: "No single deadline \u2014 employer/salary-floor based. Ordinary floor \u20ac2,092/month for applications 5 March 2026 to March 2027, resets March 2027. Blue Card outside quota \u20ac3,138/month (listed \u20ac2,594/month), contract 6+ months. Shortage route from 1 January 2027 at 0.8x \u20ac1,674/month, cap 2,569, listed industries \u2014 draft/proposed cap/list, not settled, check official final. Minimum wage separate from permit rule.",
    applicationFee: "Applying fee exact (official politsei.ee): \u20ac250 in Estonia, \u20ac280 at a foreign representation. Salary amounts are pay to you, not a fee; never pay for a quota/cap place.",
  },
  "slovakia-work": {
    deadline: "No single deadline \u2014 employer/vacancy-confirmation based. Slovakia Study NSP separate. Minimum wage \u20ac915/month to \u20ac972/month in 2027. Blue Card 1.2x previous-year average (graduate 1.0x), contract 6+ months, card up to 5 years; 2026 floor \u20ac1,944 (graduate \u20ac1,620), 2027 interim \u20ac1,994.40 (graduate \u20ac1,662) not confirmed final. Yearly maximum on ordinary confirmations may be set from 1 January 2027; none published, Blue Card outside cap.",
    applicationFee: "EU Blue Card fee exact (official mic.iom.sk / EU Immigration Portal): \u20ac250 plus card \u20ac10/\u20ac39. Salary amounts are pay to you, not a fee; never pay for a confirmation place.",
  },
  "cyprus-work": {
    deadline: "No single deadline — employer based. Republic of Cyprus only, north not covered, not Schengen. Minimum wage €979/month on hiring, €1,088/month after 6 months. General permit employer-led with labour-market test. BFU highly-paid €2,500/month, contract 2+ years, no labour test; €2,000 grace ended 31 December 2026. Blue Card only ICT/pharmaceutical research/maritime (not captains/crew), other sectors quota zero, €43,632/year decree-set, contract 6+ months, decision 90 days.",
    applicationFee: "General permit fees exact (official gov.cy): €120 entry + residence/work permit, €130 issuance/renewal, €70 first registration; Blue Card/BFU fee check official gov.cy page. Salary amounts are pay to you, not a fee; never pay for a quota-zero sector place.",
  },
  "latvia-work": {
    deadline: "No single deadline — employer based. Minimum wage €780/month is not the permit floor. Ordinary permit up to 1 year with NVA vacancy test, sector pay rule at least €1,815/month where it applies. Blue Card 2 years, €2,723/month (1.5x), shortage €2,178/month (1.2x), from 1 April 2026 resetting every 1 April, no NVA opinion, no invented 2027 figure. Confirm the competent Latvian mission officially before paying/travelling.",
    applicationFee: "Applying fees exact (official pmlp.gov.lv): ordinary review €160/€280/€560 by speed; EU Blue Card review €160/€280. Salary amounts are pay to you, not a fee.",
  },
  "slovenia-work": {
    deadline: "No single deadline — employer/ESS-consent based. Named job/contract first, ESS consent mandatory, labour test normally; first permit up to 2 years, renewal up to 3 years. Minimum wage €1,481.88/month in 2026, no invented 2027 figure. Shortage-exemption decree ran to 31 December 2026, not current for 2027 until renewal confirmed. Blue Card at average gross salary itself (about €2,536/month dated 2025 average), contract 6+ months, ESS check applies.",
    applicationFee: "Applying fees exact: €70 in Slovenia, €102 at an embassy, plus card €15.47. Salary amounts are pay to you, not a fee; never pay for a permit without a contract.",
  },
  "finland-study-permit": {
    deadline: "No single central deadline — your Finnish institution sets the admission deadline; apply to Migri after admission.",
    applicationFee: "First residence permit for studies €670 online from 1 January 2027 (was €600); applications pending before 1 January 2027 stay on the old fee. Tuition/living costs are separate.",
  },
  "hungary-scholarship": {
    deadline: "Deadline: 1 February 2027 — HEC Pakistan 16:00 PKT and Tempus Hungary 14:00 CET. Both portals are mandatory.",
    applicationFee: "FREE on the Hungarian portal. HEC application/test charges only as announced by HEC — verify before paying.",
  },
  "turkiye-scholarship": {
    deadline: "UPCOMING — IsDB Joint 10 January–20 February 2027 (Pakistan PhD high-technology only). General Türkiye Scholarships 2027 dates are not announced yet.",
    applicationFee: "FREE TBBS online application according to the verified fee guide — confirm current call terms officially; never pay an agent.",
  },
  "uk-study-work": {
    deadline: "No single fixed deadline — route/course/job dates control timing. Graduate visa length depends on application date (see its own route).",
    applicationFee: "Exact fee + Immigration Health Surcharge shown inside your GOV.UK application before payment. Self-service document upload is normally free.",
  },
  "uk-graduate-visa": {
    deadline: "Apply in the UK before your Student visa expires. Apply by 31 December 2026 for 2 years; from 1 January 2027 it is 18 months (PhD/doctorate 3 years).",
    applicationFee: "£937 application fee + Immigration Health Surcharge (£2,070 for 2 years; £1,552.50 for 18 months; £3,105 for 3 years). Pay only on GOV.UK.",
  },
  "gulf-work": {
    deadline: "Each demand/Permission Number has its own validity (BEOE permission valid 120 days) — check the exact licensed OEP demand before paying.",
    applicationFee: "Government challan amounts are displayed at the Protector office / BEOE; OEP service charges only as prescribed with receipt. No exact total is confirmed here — never pay lakhs without permission/licence/receipts.",
  },
  "oec-korea": {
    deadline: "Each OEC/EPS posting or round has its own closing date — check the exact live notice on oec.gov.pk.",
    applicationFee: "FREE OEC registration/application; specific posting challan Rs. 500–1000 only if the official ad states it.",
  },
  "schengen-visit": {
    deadline: "Apply between 6 months and 15 days before travel; short-stay decisions normally take about 15 calendar days and can take longer. Appointment waiting time is extra.",
    applicationFee: "Short-stay fee normally €90 for adults and €45 for children aged 6–12 — verify on the official consulate/portal before paying.",
  },
  "uk-visit": {
    deadline: "Earliest application is usually 3 months before travel. Decision times are on GOV.UK — check before booking non-refundable travel.",
    applicationFee: "Standard Visitor visa £135 for up to 6 months — verify the exact fee in the GOV.UK flow before paying.",
  },
  "umrah-official": {
    deadline: "Umrah 1448: last visa issuance 9 March 2027, last entry 23 March 2027, last departure 7 April 2027. Confirm the current season on Nusuk/KSA Visa.",
    applicationFee: "US$80 visa fee + US$10.50 visa digital services + US$10.50 insurance digital services = US$101, plus medical insurance priced by the insurer. Nusuk Umrah/Rawdah permits are FREE.",
  },
};

/* Salary thresholds inside a fee route (Belgium / Austria / Poland /
   Germany / Netherlands, 29 Dec 2026) are pay to the worker, never
   an applying fee: the Fees Calculator must never pick one as the
   "official fee" to convert into a total. Salary items are listed
   separately under their own heading. */
export function feeRouteSalaryItems(route: FeeRoute): FeeRoute["official"] {
  return route.official.filter((i) =>
    /salary|threshold|criterion|minimum pay|hourly rate|conversion note/i.test(i.item)
    || /not a fee/i.test(i.item));
}
export function feeRouteFeeItems(route: FeeRoute): FeeRoute["official"] {
  const salary = feeRouteSalaryItems(route);
  return route.official.filter((i) => !salary.includes(i));
}
/** First fixed official applying-fee amount in a foreign currency,
 *  salary/threshold items excluded. Null = no fixed fee confirmed
 *  (check official), never a salary figure dressed as a fee. */
export function feeRouteFixedFee(route: FeeRoute): { symbol: string; amount: number } | null {
  for (const i of feeRouteFeeItems(route)) {
    if (/re-verify|varies|market/i.test(i.amount)) continue;
    const m = i.amount.match(/(€|£|\$|AED)\s?([\d,]+(?:\.\d+)?)/);
    if (m) return { symbol: m[1] ?? "€", amount: Number((m[2] ?? "0").replace(/,/g, "")) };
  }
  return null;
}

export function feeRouteDeadlineFee(route: FeeRoute): DeadlineFeeFacts {
  return FEE_ROUTE_FACTS[route.id] ?? {
    deadline: "No single fixed deadline confirmed here — check the official page for this exact route before applying.",
    applicationFee: "Exact applying fee not confirmed here — check the official page before paying. Salary/total-cost figures are not application fees.",
  };
}

/* ------------------------------------------------------------------ */
/* Generic / directory / research links                                */
/* ------------------------------------------------------------------ */

export const DIRECTORY_UNIVERSITY_FACTS: DeadlineFeeFacts = {
  deadline: "Programme-dependent — this directory does not state a deadline. Check the university's official Admissions / Apply page for your exact programme and intake.",
  applicationFee: "Not stated in this directory — check the university's official Admissions / Apply page before paying. Do not treat tuition as the application fee.",
};

export const RESEARCH_RESULT_FACTS: DeadlineFeeFacts = {
  deadline: "Not confirmed from this search result — open the official page and confirm the exact deadline/status before planning or paying.",
  applicationFee: "Not confirmed from this search result — open the official page and confirm the exact applying fee (or FREE) before paying anyone.",
};

export const OFFICIAL_INFO_LINK_FACTS: DeadlineFeeFacts = {
  deadline: "Information/source link — no application deadline is stated here. If it leads to an application, confirm that route's exact deadline on the official page.",
  applicationFee: "Information/source link — no applying fee is stated here. If it leads to an application, confirm the exact fee (or FREE) on the official page before paying.",
};

export function genericDeadlineFee(deadline: string, applicationFee: string): DeadlineFeeFacts {
  return {
    deadline: deadline.trim() || OFFICIAL_INFO_LINK_FACTS.deadline,
    applicationFee: applicationFee.trim() || OFFICIAL_INFO_LINK_FACTS.applicationFee,
  };
}

/** Exact-URL facts for Updates / research / official-site cards.
 *  Only an exact catalogue/job/guide/fee-route URL match inherits
 *  that route's facts; anything else stays check-official so one
 *  country's deadline/fee can never leak onto another link. */
export function factsForOfficialUrl(url: string, category = ""): DeadlineFeeFacts {
  const clean = url.trim();
  const study = STUDY.find((x) => x.url === clean);
  if (study) return studyDeadlineFee(study);
  const job = JOB_CHANNELS.find((x) => x.url === clean);
  if (job) return jobDeadlineFee(job);
  const guide = GUIDES.find((g) => g.links.some((l) => l.url === clean));
  if (guide) return guideDeadlineFee(guide);
  const fee = FEE_ROUTES.find((r) => r.url === clean);
  if (fee) return feeRouteDeadlineFee(fee);
  if (/mora\.gov\.pk|hajj\.mora\.gov\.pk/i.test(clean)) return HAJJ_PAKISTAN_FACTS;
  if (/nusuk\.sa|ksavisa\.sa|haj\.gov\.sa/i.test(clean)) return UMRAH_OFFICIAL_FACTS;
  if (category === "hajj-umrah") return HAJJ_UMRAH_INFO_FACTS;
  return RESEARCH_RESULT_FACTS;
}

export function supervisorDeadlineFee(university: string): DeadlineFeeFacts {
  const u = university.toLowerCase();
  const listing = u.includes("kaust")
    ? STUDY.find((x) => x.id === "kaust")
    : u.includes("hbku") || u.includes("hamad bin khalifa")
      ? STUDY.find((x) => x.id === "hbku")
      : undefined;
  if (listing) {
    const f = studyDeadlineFee(listing);
    return {
      deadline: `University admission route (not an email deadline): ${f.deadline}`,
      applicationFee: `University admission route (emailing a supervisor has no fee stated here): ${f.applicationFee}`,
    };
  }
  return {
    deadline: "Programme-dependent — check the university's official Admissions page for your exact programme/intake. Emailing a supervisor does not create a deadline.",
    applicationFee: "Not stated here — check the university's official Admissions / Apply page before paying. Emailing a supervisor has no applying fee stated here.",
  };
}
