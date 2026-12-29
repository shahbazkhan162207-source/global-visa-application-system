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
import { FEE_ROUTES, JOB_CHANNELS, STUDY, type FeeRoute, type JobChannel, type StudyListing } from "./catalogue";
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
    "FREE — no application fee for GEM, and scholarship consideration is automatic with no separate form (official GEM apply page, checked 29 Dec 2026).",
  "glocal-erasmus":
    "Exact applying fee not confirmed here — check the official GLOCAL/Glasgow application page before paying. Tuition/participation cost is not the application fee.",
  "euroculture-erasmus":
    "Exact applying fee not confirmed here — check the official Euroculture application page before paying. Tuition/participation cost is not the application fee.",
  "clmce-erasmus":
    "Exact applying fee not confirmed here — check the official CLMCE/Glasgow application page before paying. Tuition/participation cost is not the application fee.",
  "fipdes-erasmus":
    "Exact applying fee not confirmed here — check the official FIPDes application page before paying. Participation costs are not the application fee.",
  "epog-jm-erasmus":
    "Exact applying fee not confirmed here — check the official EPOG-JM admission page before paying. Tuition/participation cost is not the application fee.",
  "glodep-erasmus":
    "Exact applying fee not confirmed here — check the official GLODEP admission page before paying. Tuition/participation cost is not the application fee.",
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
};

export function studyDeadlineText(s: StudyListing, now = new Date()): string {
  const override = STUDY_DEADLINE_OVERRIDE[s.id];
  if (override) return override;

  const date = formatDeadlineDate(s.deadline);
  const days = daysUntilAt(s.deadline, now);
  const expired = days !== null && days < 0;

  if (s.status === "discontinued") {
    return "DISCONTINUED — no application deadline. Do not apply or pay anyone for this programme.";
  }
  if (s.status === "not-open-pakistan") {
    return date
      ? `NOT OPEN to Pakistan — do not apply or pay. Eligible-country date shown only for recognition: ${date}. ${firstSentence(s.deadlineNote)}`
      : `NOT OPEN to Pakistan — do not apply or pay. ${firstSentence(s.deadlineNote)}`;
  }
  if (expired) {
    return `CLOSED — deadline was ${date}. Do not apply or pay unless the official page announces a new cycle. ${firstSentence(s.deadlineNote)}`;
  }
  if (s.status === "closed") {
    return date
      ? `CLOSED NOW — stated/next date ${date} is not an open-now invitation. ${firstSentence(s.deadlineNote)}`
      : `CLOSED — next cycle not confirmed here. ${firstSentence(s.deadlineNote)}`;
  }
  if (s.status === "upcoming") {
    return date
      ? `UPCOMING — not open yet. Stated closing date: ${date}. ${firstSentence(s.deadlineNote)}`
      : `UPCOMING — exact dates not announced yet; no guessed deadline. ${firstSentence(s.deadlineNote)}`;
  }
  if (s.deadlineChipLabel) {
    // Institution/course/round-dependent date: the chip label carries
    // the safe wording; never turn it into a plain countdown promise.
    return s.deadlineChipLabel;
  }
  if (s.deadline) {
    const time = s.deadlineTimeLabel ? `, ${s.deadlineTimeLabel}` : "";
    const note = s.closingSoonNote ? ` ${s.closingSoonNote}` : "";
    return `Deadline: ${date}${time}.${note}`;
  }
  if (s.status === "open") {
    return `Open route, but no single confirmed deadline here — institution/programme-dependent. ${firstSentence(s.deadlineNote)}`;
  }
  return `No single confirmed deadline here — programme/institution-dependent; check the official page. ${firstSentence(s.deadlineNote)}`;
}

export function studyApplicationFeeText(s: StudyListing, now = new Date()): string {
  const exact = STUDY_EXACT_APPLICATION_FEE[s.id];
  if (exact) return exact;

  const days = daysUntilAt(s.deadline, now);
  const expired = days !== null && days < 0;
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
    "Quota/window dates are set by the official Italian decree/call — not confirmed here. Check the official Italian page for the current window; do not pay for a quota slot.",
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
    "Exact applying fee not confirmed here — check the official Italian decree/portal. Never pay for a quota slot.",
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
