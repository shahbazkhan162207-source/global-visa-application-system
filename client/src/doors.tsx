import { isoLocalDate } from "./tools-core";
import { useEffect, useMemo, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import {
  AlertTriangle, Bell, Bookmark, BookmarkCheck, Briefcase, Calculator, CheckCircle2, ChevronDown, Download, ExternalLink, FileStack, GraduationCap, Plane,
  Search, ShieldAlert, ShieldCheck, Trash2, UserRound, Wallet, X
} from "lucide-react";
import { actionFields } from "@hatch/space-sdk/fields" with { type: "macro" };
import type { Actions } from "../../server/src/actions";
import { api, getSessionToken, type ApiResponse } from "./api";
import { trackZeroSearch } from "./quality";
import { GUIDES } from "./visa-data";
import {
  FEE_ROUTES, FUNDING_LABELS, FUNDING_TAGS, JOB_CHANNELS, MEDICAL_CHECKED, MEDICAL_FIELDS,
  PROTECTOR_STEPS, STUDY, SUBJECT_FIELDS, TRADES,
  closestBroadRoutes, daysUntil, deadlineSortKey, displayDeadlineNote, displayTitle, displayWarning, effectiveDeadline, effectiveStatus, isFullyExpired, laterDeadlineOpen, listingDeadlinePassed, shortTitle, titleDetail, fieldForQuery, fundingKind, fundingTags, isExpired, jobMatchTier, jobSector, workTradeFamily,
  listingFieldTier, listingMatchesQuery, studySector, verifiedFields, type StudyListing
} from "./catalogue";
import { requirementFor } from "./requirements";
import { FX_CHECKED, FX_SOURCE, SYMBOL_TO_CODE, pkrPer } from "./fx-rates";
import { jobRequiredTests, studyRequiredTests, TEST_STATUS_LABEL } from "./required-tests";
import { browseScopeDestination, loadGlobalContext, studyCountryInScope } from "./global-flow";
import { RequiredTestsBlock } from "./easy-start";
import type { Lang as UiLang } from "./i18n";
import { CompareButton, CompareTray, DaysLeftChip, ListingWarning, defaultCompareLabels, useCompare, type CompareItem } from "./compare";
import { SUPERVISORS, VoiceSearchButton, domainOf } from "./more-features";
import { BeforeSubmitWarning, CountryGuideSummary, FreshnessLine, RelocationSignals, intakeText, relocationSignals, tuitionText } from "./best-of";
import {
  eligibilityBadge, eligibilityBadgeClass, eligibilityBanner, eligibilityHidesRoute,
  loadEligibilityAnswers, showAllEligibilityBanner,
  studyEligibility, visitEligibility, workEligibility,
} from "./eligibility";
import { SUBFIELD_TITLES, listingMatchTier, listingMatchedSubfields, listingMatchesFieldSelection, selectedFieldTitle } from "./field-groups";
import type { Quad } from "./i18n";
import { DeadlineFeeBox, OFFICIAL_INFO_LINK_FACTS, feeRouteDeadlineFee, feeRouteFeeItems, feeRouteFixedFee, feeRouteSalaryItems, guideDeadlineFee, jobDeadlineFee, studyDeadlineFee } from "./deadline-fee";
import { StepByStepLinks, guideStepLinks, jobStepLinks, studyStepLinks } from "./step-links";
import { designedCvPdf, downloadBlob, pdfPageCount } from "./file-tools";
import { FactRow, StructuredText } from "./structured-text";
import { scopedGet, scopedSet } from "./device-owner";
const quadT = (L: LFn) => (q: Quad) => L(q[0], q[1]);
const FIELDS = actionFields<typeof Actions>();

type Dashboard = ApiResponse<typeof api, "getDashboard">;
export type Lang = "en" | "ur";
type LFn = (en: string, ur: string) => string;

export interface UserProfile {
  name: string; education: string; subject: string; marks: string; budget: string;
  ielts: string; passport: string; experience: string; trade: string; countries: string; email: string;
  institution: string; otherTests: string;
}
export const EMPTY_USER: UserProfile = {
  name: "", education: "", subject: "", marks: "", budget: "", ielts: "",
  passport: "", experience: "", trade: "", countries: "", email: "",
  institution: "", otherTests: "",
};
export interface CvCustomSection { title: string; body: string }
export interface CvData {
  headline: string; skills: string; experienceSummary: string; languages: string; phone: string; city: string;
  name: string; email: string; country: string; purpose: "Study" | "Job"; objective: string;
  educationLine: string; achievements: string; certifications: string; workRights: string;
  includePhoto: boolean; customSections: CvCustomSection[];
}
export const EMPTY_CV: CvData = {
  headline: "", skills: "", experienceSummary: "", languages: "", phone: "", city: "",
  name: "", email: "", country: "Germany", purpose: "Job", objective: "", educationLine: "",
  achievements: "", certifications: "", workRights: "", includePhoto: false, customSections: [],
};

export function parseProfile(json: string | undefined): UserProfile {
  try { return { ...EMPTY_USER, ...(JSON.parse(json ?? "{}") as Partial<UserProfile>) }; } catch { return EMPTY_USER; }
}
export function parseCv(json: string | undefined): CvData {
  try { return { ...EMPTY_CV, ...(JSON.parse(json ?? "{}") as Partial<CvData>) }; } catch { return EMPTY_CV; }
}

const inputCls = "w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-3 text-base outline-none focus:border-[#a67c1f]";
const btnGold = "rounded-2xl bg-[#1d4ed8] px-5 py-3.5 font-bold text-white disabled:opacity-60 dark:bg-[#a67c1f] dark:text-[#0b1220]";
const card = "rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-sm sm:p-6";

function Field(props: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-semibold">{props.label}</span>
      {props.children}
    </label>
  );
}

/* ---------------- One profile for all doors ---------------- */
export function ProfileForm(props: {
  data: Dashboard | undefined; L: LFn; invalidate: () => void;
}) {
  const { L } = props;
  const saved = parseProfile(props.data?.profileJson);
  const savedCv = parseCv(props.data?.cvJson);
  const [p, setP] = useState<UserProfile | null>(null);
  const [msg, setMsg] = useState("");
  const profile = p ?? saved;
  const set = (k: keyof UserProfile, v: string) => setP({ ...profile, [k]: v });
  const save = useMutation({
    mutationFn: () => api.saveProfile({ token: getSessionToken() || undefined, profileJson: JSON.stringify(profile), cvJson: JSON.stringify(savedCv) }),
    onSuccess: () => { setP(null); setMsg(L("Profile saved ✓ — Study, Work, Visit, Hajj/Umrah and your inbox matching will use this updated data.", "Profile save ho gaya ✓ — Study, Work, Visit, Hajj/Umrah aur inbox matching yahi updated data use karein ge.")); props.invalidate(); },
    onError: (e) => setMsg(e instanceof Error ? e.message : "Save failed."),
  });
  return (
    <section className={card}>
      <h2 className="flex items-center gap-2 text-xl font-bold">
        <UserRound className="text-[var(--gold)]" aria-hidden />
        {L("My profile — fill once, use everywhere", "Mera profile — ek dafa bharein, har jagah use ho")}
      </h2>
      <p className="mt-1 text-sm text-[var(--dim)]">
        {L("Matching uses this to show reasons and gaps — never a fake success percentage. Never write passport/ID numbers, passwords or bank details here.",
           "Matching is se wajah aur kamiyan dikhati hai — jhooti success percentage kabhi nahi. Yahan passport/ID number, password ya bank details kabhi na likhein.")}
      </p>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <Field label={L("Your name (optional)", "Aap ka naam (optional)")}>
          <input aria-label="Your name" className={inputCls} value={profile.name} onChange={(e) => set("name", e.target.value)} placeholder="e.g. Ahmed Khan" />
        </Field>
        <Field label={L("Email (optional, for your record)", "Email (optional, aap ke record ke liye)")}>
          <input aria-label="Email for alerts" type="email" className={inputCls} value={profile.email} onChange={(e) => set("email", e.target.value)} placeholder="you@example.com" />
        </Field>
        <h3 className="text-base font-extrabold sm:col-span-2">{L("Education", "Taleem")}</h3>
        <Field label={L("Education level", "Taleem ki level")}>
          <select aria-label="Education level" className={inputCls} value={profile.education} onChange={(e) => set("education", e.target.value)}>
            <option value="">{L("Select…", "Choose karein…")}</option>
            {["Matric", "FSc / Intermediate", "Diploma (DAE)", "Bachelor", "Master", "PhD"].map((x) => <option key={x}>{x}</option>)}
          </select>
        </Field>
        <Field label={L("Subject / field", "Subject / field")}>
          <input aria-label="Subject" className={inputCls} value={profile.subject} onChange={(e) => set("subject", e.target.value)} placeholder={L("e.g. Computer Science, Pre-Engineering", "masalan Computer Science, Pre-Engineering")} />
        </Field>
        <Field label={L("Marks / CGPA % (approx.)", "Marks / CGPA % (takreeban)")}>
          <input aria-label="Marks percent" inputMode="numeric" className={inputCls} value={profile.marks} onChange={(e) => set("marks", e.target.value)} placeholder="e.g. 78" />
        </Field>
        <Field label={L("School / college / university (optional)", "School / college / university (optional)")}>
          <input aria-label="Institution" className={inputCls} value={profile.institution} onChange={(e) => set("institution", e.target.value)} placeholder={L("e.g. University of the Punjab", "masalan University of the Punjab")} />
        </Field>
        <h3 className="text-base font-extrabold sm:col-span-2">{L("Test scores", "Test scores")}</h3>
        <Field label={L("Budget (total you can arrange, in your own currency)", "Budget (kul jo arrange kar sakte hain, apni currency mein)")} >
          <select aria-label="Budget" className={inputCls} value={profile.budget} onChange={(e) => set("budget", e.target.value)}>
            <option value="">{L("Select…", "Choose karein…")}</option>
            <option value="scholarship-only">{L("Scholarship only / almost zero", "Sirf scholarship / taqreeban zero")}</option>
            <option value="under-10lakh">{L("Low budget", "Kam budget")}</option>
            <option value="10-25lakh">{L("Medium budget", "Darmiyana budget")}</option>
            <option value="25-50lakh">{L("Higher budget", "Zyada budget")}</option>
            <option value="50lakh-plus">{L("High budget", "Bohat zyada budget")}</option>
          </select>
        </Field>
        <Field label={L("IELTS / English test", "IELTS / English test")}>
          <select aria-label="IELTS status" className={inputCls} value={profile.ielts} onChange={(e) => set("ielts", e.target.value)}>
            <option value="">{L("Select…", "Choose karein…")}</option>
            <option value="6.5+">IELTS 6.5+</option>
            <option value="6.0">IELTS 6.0</option>
            <option value="5.5">IELTS 5.5 or below</option>
            <option value="preparing">{L("Preparing / booked", "Tayyari / booking ho gayi")}</option>
            <option value="none">{L("Not done yet", "Abhi nahi kiya")}</option>
          </select>
        </Field>
        <Field label={L("Other tests (GRE / GMAT / HSK / TOPIK…)", "Doosray tests (GRE / GMAT / HSK / TOPIK…)")}>
          <input aria-label="Other test scores" className={inputCls} value={profile.otherTests} onChange={(e) => set("otherTests", e.target.value)} placeholder={L("e.g. GRE 310, HSK 4 — or leave empty", "masalan GRE 310, HSK 4 — ya khaali chhor dein")} />
        </Field>
        <h3 className="text-base font-extrabold sm:col-span-2">{L("Work & preferences", "Kaam aur pasand")}</h3>
        <Field label={L("Passport", "Passport")}>
          <select aria-label="Passport status" className={inputCls} value={profile.passport} onChange={(e) => set("passport", e.target.value)}>
            <option value="">{L("Select…", "Choose karein…")}</option>
            <option value="valid">{L("Valid 12+ months", "12+ months valid")}</option>
            <option value="short">{L("Valid less than 12 months", "12 months se kam valid")}</option>
            <option value="none">{L("No passport yet", "Abhi passport nahi")}</option>
          </select>
        </Field>
        <Field label={L("Trade / skill (for Work)", "Trade / hunar (Work ke liye)")}>
          <input aria-label="Trade or skill" className={inputCls} value={profile.trade} onChange={(e) => set("trade", e.target.value)} placeholder={L("e.g. Electrician, Plumber, Nurse", "masalan Electrician, Plumber, Nurse")} />
        </Field>
        <Field label={L("Work experience (years)", "Kaam ka tajurba (saal)")}>
          <input aria-label="Experience years" inputMode="numeric" className={inputCls} value={profile.experience} onChange={(e) => set("experience", e.target.value)} placeholder="e.g. 3" />
        </Field>
        <Field label={L("Preferred countries", "Pasandeeda mulk")}>
          <input aria-label="Preferred countries" className={inputCls} value={profile.countries} onChange={(e) => set("countries", e.target.value)} placeholder={L("e.g. Germany, Hungary, Saudi Arabia", "masalan Germany, Hungary, Saudi Arabia")} />
        </Field>
      </div>
      {msg && <p role="status" className="mt-3 text-sm font-semibold">{msg}</p>}
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" className={`${btnGold} w-full sm:w-auto`} disabled={save.isPending} onClick={() => save.mutate()}>
          {save.isPending ? L("Saving…", "Save ho raha hai…") : L("Save / update my profile", "Mera profile save / update karein")}
        </button>
        <button type="button" className="flex min-h-12 items-center justify-center rounded-2xl border border-[var(--border)] px-4 py-3 font-bold"
          onClick={() => { setP({ name: "", email: "", education: "", subject: "", marks: "", institution: "", budget: "", ielts: "", otherTests: "", passport: "", trade: "", experience: "", countries: "" }); setMsg(L("New blank profile started. Fill it and tap Save — your saved profile is not changed until you save.", "Naya khaali profile shuru ho gaya. Bharein aur Save dabayein — Save se pehle saved profile nahi badlega.")); }}>
          {L("Start new profile", "Naya profile shuru karein")}
        </button>
      </div>
    </section>
  );
}

/* ---------------- Matching (explainable, no success %) ---------------- */
function matchStudy(listing: StudyListing, p: UserProfile, L: LFn): { reasons: string[]; gaps: string[] } {
  const reasons: string[] = []; const gaps: string[] = [];
  const marks = Number(p.marks);
  if (listing.scholarship && p.budget === "scholarship-only")
    reasons.push(L("Scholarship route — fits a scholarship-only budget.", "Scholarship route hai — scholarship-only budget ke liye theek."));
  if (p.subject && [...listing.subjects, ...(listing.medicalFields ?? [])].some((s) => s.toLowerCase().includes(p.subject.toLowerCase()) || p.subject.toLowerCase().includes(s.toLowerCase())))
    reasons.push(L(`Your subject (${p.subject}) matches this route.`, `Aap ka subject (${p.subject}) is route se match karta hai.`));
  if (p.countries && p.countries.toLowerCase().includes(listing.country.toLowerCase().split(" ")[0] ?? ""))
    reasons.push(L(`${listing.country} is in your preferred countries.`, `${listing.country} aap ke pasandeeda mulkon mein hai.`));
  if (listing.minMarks !== null) {
    if (marks >= listing.minMarks) reasons.push(L(`Your marks (${marks}%) meet the ${listing.minMarks}% minimum.`, `Aap ke marks (${marks}%) ${listing.minMarks}% minimum par poora utarte hain.`));
    else gaps.push(L(`Needs minimum ${listing.minMarks}% marks${p.marks ? ` — your profile shows ${p.marks}%` : " — add your marks to profile"}.`, `Kam az kam ${listing.minMarks}% marks chahiye${p.marks ? ` — profile mein ${p.marks}% hain` : " — profile mein marks likhein"}.`));
  }
  if (listing.ielts === "Required" && (p.ielts === "none" || p.ielts === "preparing" || p.ielts === ""))
    gaps.push(L("English test required — book IELTS early.", "English test lazmi hai — IELTS jald book karein."));
  if (listing.level.includes("Master") && (p.education === "Matric" || p.education === "FSc / Intermediate"))
    gaps.push(L("Master's route — first complete a bachelor's degree (or choose a bachelor route).", "Master route hai — pehle bachelor mukammal karein (ya bachelor route choose karein)."));
  if (listing.level === "Bachelor" && p.education === "Matric")
    gaps.push(L("Bachelor route usually needs FSc/Intermediate completed.", "Bachelor route ke liye aam tor par FSc/Intermediate mukammal chahiye."));
  if (p.passport === "none") gaps.push(L("No passport yet — apply for passport first, it is needed everywhere.", "Passport nahi hai — pehle passport banwayein, har jagah chahiye."));
  const eff = effectiveStatus(listing);
  if (eff === "closed") gaps.push(listingDeadlinePassed(listing)
    ? L("CLOSED — the stated deadline has passed. Prepare for the next cycle; do not pay anyone promising a place now.", "BAND — likhi hui deadline guzar gayi. Agli dafa ki tayari karein; ab jagah ka wada karne wale ko paisay na dein.")
    : L("Currently closed — prepare for the next cycle and check the official page.", "Abhi band hai — agli dafa ki tayari karein aur official page check karein."));
  if (eff === "upcoming") gaps.push(L("Upcoming only — exact dates are not officially announced yet, so this is not open to apply today.", "Sirf upcoming hai — exact dates abhi officially announce nahi huin, is liye aaj apply open nahi."));
  if (eff === "discontinued") gaps.push(L("DISCONTINUED — this programme no longer accepts applications. Do not prepare for a next cycle or pay anyone for a place; use the replacement route named in the listing.", "DISCONTINUED — is programme mein ab applications nahi li ja rahi. Agli cycle ki tayari ya jagah ke paisay na dein; listing mein diya replacement route dekhein."));
  if (eff === "not-open-pakistan") gaps.push(L("NOT OPEN TO PAKISTAN — do not apply or pay anyone for this route.", "PAKISTAN KE LIYE OPEN NAHI — is route ke liye apply ya payment kisi ko na karein."));
  if (eff === "unconfirmed") gaps.push(L("Deadline not confirmed here — check the official page before planning or paying anything.", "Deadline yahan confirm nahi — planning ya payment se pehle official page check karein."));
  if (reasons.length === 0) reasons.push(eff === "open"
    ? L("Open route — check eligibility notes against your profile.", "Open route hai — eligibility notes apne profile se match karke dekhein.")
    : L("Listed route — check the status and eligibility notes above against your profile.", "Listed route hai — oopar status aur eligibility notes apne profile se match karke dekhein."));
  return { reasons, gaps };
}

function DeadlineBadge({ deadline, note, status, L, chipLabel }: { deadline: string | null; note: string; status?: string; L: LFn; chipLabel?: string }) {
  const d = daysUntil(deadline);
  if (!deadline || d === null) {
    const label = status === "upcoming"
      ? L("UPCOMING — exact dates not announced yet", "UPCOMING — exact dates abhi announce nahi huin")
      : status === "discontinued"
        ? L("DISCONTINUED — no applications accepted", "DISCONTINUED — applications nahi li ja rahi")
        : status === "closed"
          ? L("CLOSED — next cycle not confirmed", "BAND — agla cycle confirm nahi")
          : status === "not-open-pakistan"
          ? L("NOT OPEN TO PAKISTAN", "PAKISTAN KE LIYE OPEN NAHI")
          : L("DEADLINE NOT CONFIRMED — check official page", "DEADLINE CONFIRM NAHI — official page check karein");
    return (
      <div className="text-sm">
        <span className="inline-block rounded-full bg-[#a67c1f]/20 px-2.5 py-1 text-xs font-extrabold text-[var(--amber)]">{label}</span>
        <StructuredText text={note} heading={L("Deadline / apply timing", "Deadline / apply timing")} className="mt-2" />
      </div>
    );
  }
  // Calendar-day difference so deadline day itself reads "today",
  // and a closed listing's future date reads as the NEXT window,
  // never as open-now days left (e.g. Slovakia NSP, Russia quota).
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const rawCal = Math.round((new Date(`${deadline}T00:00:00`).getTime() - today.getTime()) / 86400000);
  // Cutoff-aware status wins over the local calendar date: an
  // "open" listing (effectiveStatus compares the explicit official
  // cutoff instant where verified) whose stated date is already
  // yesterday locally is closing now, never CLOSED.
  const cal = status === "open" && rawCal < 0 ? 0 : rawCal;
  const label = chipLabel && cal >= 0 && status !== "closed" && status !== "discontinued" && status !== "not-open-pakistan"
    ? chipLabel
    : status === "discontinued"
    ? L("DISCONTINUED — do not apply", "DISCONTINUED — apply na karein")
    : status === "not-open-pakistan"
      ? L("UPCOMING for eligible countries — NOT OPEN TO PAKISTAN", "Eligible mulkon ke liye UPCOMING — PAKISTAN KE LIYE OPEN NAHI")
      : cal < 0
        ? L("CLOSED — deadline passed", "BAND — deadline guzar gayi")
        : status === "closed"
          ? L("Closed now — next window deadline", "Abhi band — agli window ki deadline")
          : status === "upcoming"
            ? L("Upcoming — not open yet", "Upcoming — abhi open nahi")
      : cal === 0
        ? L("Deadline today — apply today!", "Deadline aaj hai — aaj hi apply karein!")
        : cal <= 30
          ? L(`Closing soon — ${cal} days left`, `Jald band ho raha hai — ${cal} din baqi`)
          : L(`${cal} days left`, `${cal} din baqi`);
  return (
    <div className="text-sm">
      <span className={`inline-block rounded-full px-2.5 py-1 text-xs font-extrabold ${cal <= 30 || status === "closed" || status === "discontinued" || status === "not-open-pakistan" || status === "upcoming" ? "bg-[#b3261e]/10 text-[var(--red)]" : "bg-[#15803d]/15 text-[var(--teal)]"}`}>
        {label}
      </span>
      {!(chipLabel && cal >= 0) && (
        <p className="mt-2"><strong>{status === "not-open-pakistan" ? L("Eligible-country closing date:", "Eligible mulkon ki closing date:") : L("Deadline:", "Deadline:")} {new Date(`${deadline}T00:00:00`).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })}</strong></p>
      )}
      <StructuredText text={note} heading={L("Deadline details", "Deadline ki tafseel")} className="mt-2" />
    </div>
  );
}

function SaveButton(props: {
  data: Dashboard | undefined; kind: string; refId: string; title: string; deadline: string | null;
  L: LFn; invalidate: () => void;
}) {
  const saved = (props.data?.saved ?? []).some((s) => s.kind === props.kind && s.refId === props.refId);
  const toggle = useMutation({
    mutationFn: () => api.toggleSaved({ token: getSessionToken() || undefined, kind: props.kind, refId: props.refId, title: props.title, deadline: props.deadline }),
    onSettled: props.invalidate,
  });
  return (
    <button type="button" disabled={toggle.isPending} onClick={() => toggle.mutate()}
      aria-label={saved ? `Remove saved ${props.title}` : `Save ${props.title} for deadline alerts`}
      className={`flex items-center gap-1.5 rounded-xl border px-3 py-2.5 text-sm font-bold ${saved ? "border-[#a67c1f] bg-[#a67c1f]/15" : "border-[var(--border)]"}`}>
      {saved ? <BookmarkCheck size={16} aria-hidden /> : <Bookmark size={16} aria-hidden />}
      {saved ? props.L("In Favourites", "Favourites mein hai") : props.L("Add to Favourites + alert", "Favourites mein dalen + alert")}
    </button>
  );
}


/* Editable filter chips + live count (search/filter v2) */
function FilterChips(props: {
  chips: { label: string; onRemove: () => void }[];
  count: number; countLabel: string; clearLabel: string; onClearAll: () => void;
}) {
  return (
    <div className="mt-3">
      <p aria-live="polite" className="text-sm font-bold">{props.count} {props.countLabel}</p>
      {props.chips.length > 0 && (
        <div className="mt-2 flex flex-wrap items-center gap-1.5" aria-label="Active filters">
          {props.chips.map((c) => (
            <span key={c.label} className="flex items-center gap-1 rounded-full bg-[#a67c1f]/15 py-1 pl-3 pr-1 text-sm font-bold">
              {c.label}
              <button type="button" aria-label={`Remove filter ${c.label}`} onClick={c.onRemove}
                className="flex h-11 w-11 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface)]">
                <X size={13} aria-hidden />
              </button>
            </span>
          ))}
          <button type="button" onClick={props.onClearAll} className="min-h-11 rounded-full px-3 py-2.5 text-sm font-extrabold underline decoration-[#a67c1f] decoration-2 underline-offset-2">
            {props.clearLabel}
          </button>
        </div>
      )}
    </div>
  );
}

/* ---------------- STUDY door ---------------- */
/* Selected destination strictly scopes browse lists when no search
   is typed (27 Dec 2026 China/UK mismatch fix). Typing a search
   overrides, so browsing other countries stays possible on purpose.
   "Show all routes" overrides too (29 Dec 2026 owner report: show-all
   still showed only France because this scope was never cleared) —
   and the banner below says plainly why only one country is showing,
   with the show-all button always visible, not only on empty lists. */
const scopedDest = (query: string, showAll = false): string =>
  browseScopeDestination(loadGlobalContext().destination, query, showAll);
const selectedDest = (): string => {
  const d = loadGlobalContext().destination;
  return d && d !== "any" ? d : "";
};

function ShowAllScopeBanner(props: {
  L: LFn; dest: string; showAll: boolean; count: number; total: number;
  nounEn: string; nounUr: string; showAllLabelEn: string; showAllLabelUr: string;
  onShowAll: () => void; onShowDestOnly: () => void;
}) {
  const { L, dest } = props;
  if (!dest && !props.showAll) return null;
  return (
    <section className="rounded-3xl border-2 border-[#a67c1f]/60 bg-[#a67c1f]/5 p-4 sm:p-5" role="status"
      aria-label={props.showAll
        ? L(`All countries shown — ${props.count} of ${props.total} ${props.nounEn}`, `Saaray mulk dikh rahe hain — ${props.total} ${props.nounUr} mein se ${props.count}`)
        : L(`Only ${dest} shown — tap show all for every country`, `Sirf ${dest} dikh raha hai — har mulk ke liye show all dabayein`)}>
      <p className="font-extrabold leading-relaxed">
        {props.showAll
          ? L(`All countries: ${props.count} of ${props.total} ${props.nounEn} shown below — every country, not only ${dest || "one country"}.`,
              `Saaray mulk: neeche kul ${props.total} ${props.nounUr} mein se ${props.count} dikh rahe hain — har mulk ke, sirf ${dest || "ek mulk"} ke nahi.`)
          : L(`Right now only ${dest} ${props.nounEn} are shown, because ${dest} is your selected destination. That is why other countries' ${props.nounEn} are not below.`,
              `Abhi sirf ${dest} ke ${props.nounUr} dikh rahe hain, kyun ke aap ka selected destination ${dest} hai. Isi liye doosray mulkon ke ${props.nounUr} neeche nahi hain.`)}
      </p>
      {props.showAll ? (
        dest && (
          <button type="button" onClick={props.onShowDestOnly}
            aria-label={L(`Show only ${dest} again`, `Sirf ${dest} dobara dikhayein`)}
            className="mt-3 min-h-11 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-4 py-2.5 font-extrabold">
            {L(`Show only ${dest} again`, `Sirf ${dest} dobara dikhayein`)}
          </button>
        )
      ) : (
        <button type="button" onClick={props.onShowAll}
          aria-label={L(props.showAllLabelEn, props.showAllLabelUr)}
          className="mt-3 min-h-11 rounded-xl bg-[#1d4ed8] px-4 py-2.5 font-extrabold text-white dark:bg-[#a67c1f] dark:text-[#0b1220]">
          {L(props.showAllLabelEn, props.showAllLabelUr)}
        </button>
      )}
    </section>
  );
}

export function StudyDoor(props: { data: Dashboard | undefined; L: LFn; invalidate: () => void }) {
  const { L } = props;
  const profile = parseProfile(props.data?.profileJson);
  const [query, setQuery] = useState("");
  const [subject, setSubject] = useState("All subjects");
  const [region, setRegion] = useState("All");
  const [scholarshipOnly, setScholarshipOnly] = useState(false);
  const [level, setLevel] = useState("All");
  const [sector, setSector] = useState("All");
  const [funding, setFunding] = useState("All");
  const [fundingTag, setFundingTag] = useState("All");
  const [sort, setSort] = useState("deadline");
  const [showAllRoutes, setShowAllRoutes] = useState(false);
  const compare = useCompare();
  const compareLabels = defaultCompareLabels(L);
  const savedAnswers = useMemo(() => loadEligibilityAnswers("study"), []);
  /* Selected-field lock (owner 25 Dec 2026): the field chosen in the
     step-by-step flow follows the user here — only that field's
     universities/routes show, no others, until "Show all fields". */
  const [fieldLock, setFieldLock] = useState<{ field: string; subfield: string } | null>(() => {
    const a = loadEligibilityAnswers("study");
    return a?.field && a.field !== "all" ? { field: a.field, subfield: a.subfield ?? "" } : null;
  });
  const lockTitle = fieldLock ? selectedFieldTitle(fieldLock.field, fieldLock.subfield) : "";
  /* Show ALL routes means all: every country (destination scope off),
     every field (field lock off), every filter cleared, and routes
     the person is not eligible for shown with their red label
     instead of hidden (29 Dec 2026 owner report). */
  const showEveryRoute = () => {
    setShowAllRoutes(true); setQuery(""); setSubject("All subjects"); setFieldLock(null);
    setRegion("All"); setLevel("All"); setSector("All"); setFunding("All");
    setFundingTag("All"); setScholarshipOnly(false);
  };
  const verdicts = useMemo(() => new Map(STUDY.map((x) => [x.id,
    studyEligibility(x, savedAnswers ?? {}, quadT(L), { nationality: loadGlobalContext().nationality })])), [savedAnswers]); // eslint-disable-line react-hooks/exhaustive-deps
  const live = STUDY.filter((s) => !isFullyExpired(s));
  const queryField = fieldForQuery(query);
  const activeField = subject !== "All subjects" ? subject : queryField;
  const activeMedicalField = activeField;
  const list = useMemo(() => {
    const filtered = STUDY.filter((s) =>
      /* Eligibility gate: with saved answers, open routes the person
         is not eligible for are hidden. Closed/not-open warnings stay
         visible (labelled not eligible) so no agent can sell them. */
      !eligibilityHidesRoute(!!savedAnswers, verdicts.get(s.id)?.state ?? "check", showAllRoutes,
        ["closed", "discontinued", "not-open-pakistan"].includes(effectiveStatus(s))) &&
      (!fieldLock || listingMatchesFieldSelection(s, fieldLock.field, fieldLock.subfield)) &&
      listingMatchesQuery(s, query) &&
      studyCountryInScope(s.country, scopedDest(query, showAllRoutes)) &&
      // Specific course: exact verified tag first, then every related
      // course in the same field family (27 Dec 2026) — an
      // "All subjects"/broad tag never proves a specific branch, and
      // another field family never shows.
      (subject === "All subjects" || listingFieldTier(s, subject) !== "none") &&
      (region === "All" || s.region === region || s.region === "Europe + Gulf" || s.region === "Global") &&
      (!scholarshipOnly || (s.scholarship && s.status !== "not-open-pakistan" && s.status !== "discontinued")) &&
      (sector === "All" || studySector(s) === sector) &&
      (funding === "All" || fundingKind(s) === funding) &&
      (fundingTag === "All" || fundingTags(s).includes(fundingTag as never)) &&
      (level === "All" || s.level.includes(level)),
    );
    const rank = (s: StudyListing) => {
      if (isFullyExpired(s)) return 5; // passed deadline: shown CLOSED, always last
      const e = effectiveStatus(s);
      return e === "open" ? 0 : e === "unconfirmed" ? 1 : e === "upcoming" ? 2 : e === "closed" ? 3 : 4; // discontinued + not-open warnings last
    };
    return [...filtered].sort((a, b) => {
      // Exact course before related same-field courses.
      const tierOf = (s: StudyListing) => fieldLock
        ? listingMatchTier(s, fieldLock.field, fieldLock.subfield)
        : activeField ? listingFieldTier(s, activeField) : "exact";
      const ta = tierOf(a) === "exact" ? 0 : 1;
      const tb = tierOf(b) === "exact" ? 0 : 1;
      if (ta !== tb) return ta - tb;
      if (rank(a) !== rank(b)) return rank(a) - rank(b);
      if (sort === "deadline") return deadlineSortKey(a) - deadlineSortKey(b);
      if (sort === "match") {
        const ma = matchStudy(a, profile, L); const mb = matchStudy(b, profile, L);
        if (ma.gaps.length !== mb.gaps.length) return ma.gaps.length - mb.gaps.length;
        if (ma.reasons.length !== mb.reasons.length) return mb.reasons.length - ma.reasons.length;
        return deadlineSortKey(a) - deadlineSortKey(b);
      }
      return a.country.localeCompare(b.country);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fieldLock, query, subject, region, scholarshipOnly, level, sector, funding, fundingTag, sort, showAllRoutes, props.data?.profileJson]);
  useEffect(() => {
    if (!query.trim() || list.length > 0) return;
    const id = setTimeout(() => trackZeroSearch(query), 1200);
    return () => clearTimeout(id);
  }, [query, list.length]);

  return (
    <div className="mt-5 space-y-4">
      <section className="rounded-3xl bg-[#1d4ed8] p-5 text-white shadow-lg sm:p-6">
        <h2 className="flex items-center gap-2 text-2xl font-extrabold"><GraduationCap className="text-[#d9b45c]" aria-hidden /> {L("Study — universities & scholarships", "Study — universities aur scholarships")}</h2>
        <StructuredText force className="mt-2 leading-relaxed text-white/85" text={L(`${STUDY.length} verified Study routes worldwide (${STUDY.filter((x) => studySector(x) === "government").length} government/public, ${STUDY.filter((x) => studySector(x) === "private").length} private universities; ${STUDY.filter((x) => fundingKind(x) === "fully-funded").length} fully funded, ${STUDY.filter((x) => ["partial","tuition-only","discount","check-official"].includes(fundingKind(x))).length} partial/tuition/discount scholarships) — Europe, Gulf, Asia, UK, USA and Australia — each with its official link and last-checked date. OPEN NOW routes come first; CLOSED yearly scholarships (Chevening, Fulbright, Commonwealth, GKS, MEXT…) are labelled prepare-for-next, and routes NOT OPEN to Pakistan are labelled as warnings so no agent can sell them to you. We have no link with any university — you apply yourself on the official site.`,
             "Government/public aur private universities dono, fully funded aur partial/discount scholarships alag label ke saath — har route official link aur last-checked date ke saath. ABHI OPEN pehle; BAND par aglay cycle ki tayyari, NOT OPEN TO PAKISTAN par warning. Kisi university se hamara koi link nahi — apply khud official site par karein.")} />
        <details className="mt-3 rounded-2xl bg-white/10 p-3.5">
          <summary className="flex min-h-11 cursor-pointer items-center justify-between gap-2 text-sm font-bold">
            {L("Catalogue freshness — last verified dates, route by route", "Catalogue freshness — har route ki last verified date")}
            <ChevronDown size={17} aria-hidden />
          </summary>
          <StructuredText force className="mt-2 text-sm" text={L("Catalogue freshness: each listing below shows its own last-checked date (current listings verified 16–24 Dec 2026; Fulbright via USEFP (CLOSED, 2027 deadline was 1 Apr 2026, next cycle not announced), Chevening Pakistan (CLOSED for 2027–2028, next round not announced) and DAAD EPOS Germany (per-course deadlines; DAAD sites offline after 17 Dec cyberattack, deadlines expiring by 10 Jan to be extended), Stipendium Hungaricum 2027/28 (OPEN, CONFIRMED: both portals close 1 Feb 2027 — extended from the original 15 Jan 2027 date, so old 15 January pages are out of date — HEC Pakistan 16:00 PKT (HEC announcement 23 Dec 2026) and Tempus Hungary 14:00 CET; Pakistan nomination is through HEC, BOTH portals mandatory, HAT/USAT minimum 50% mandatory (HAT validity 2 years, USAT 1 year); finish both portals well before 1 Feb) re-verified 28 Dec 2026; KAUST (OPEN, Fall 2027 Round 2 deadline 3 Jan 2027, decisions by 17 Mar 2027, AND Round 3 opens 4 Jan 2027 with deadline 21 Mar 2027, decisions by 12 May 2027, Fall semester starts 29 Aug 2027 — KAUST does not fully close on 3 Jan; dates tentative and may change with application volume, no closing time stated so submit before your deadline, references expected within 7 calendar days after your round deadline; checked 30 Dec 2026), Flood Risk Management Erasmus Mundus (OPEN, Partner Countries scholarship deadline 3 Jan 2027 23:59 CET, Programme Countries 7 Feb 2027 23:59 CET; if your English result is not ready, submit by 3 Jan and upload the result by 1 Feb 2027; checked 30 Dec 2026) and GroundwatCh Erasmus Mundus (OPEN, Partner Countries scholarship deadline 3 Jan 2027 23:59 Dutch time, Programme Countries 7 Feb 2027 23:59 Dutch time, outcome April 2027, after the scholarship deadline only academic admission; checked 30 Dec 2026), CYBERSURE Erasmus Mundus Cybersecurity (OPEN, application period 16 Nov 2026 09:00 GMT+1 to 4 Jan 2027 23:59 GMT+1, online form with all documents closes then with no extension; English results must reach the Admissions Office by 18 Jan 2027; IELTS Academic 6.5/Writing 6.0; 25–35 students/year, full and partial scholarships; checked 30 Dec 2026), Chinese Government Scholarship via HEC (OPEN, academic year 2027, HEC nominating agency, 61 seats — 25 Bachelors, 21 Masters, 15 PhD; HEC portal deadline Tuesday 5 Jan 2027 4:00 PM Pakistan Standard Time, only SUBMITTED applications considered — saved ones are not; both portals; last checked 30 Dec 2026, recheck the official HEC page before submitting), France Excellence Eiffel (OPEN, 6 Jan 2027 is NOT your deadline — it is institution-only, the call is exclusively for French institutions and students cannot apply directly; your real deadline is your French institution's earlier internal date, many may already have closed in Nov–Dec 2026, contact its International Relations office immediately; official call page headline says 8 Jan 2027 while its body says 6 Jan 2027, safe institution date 6 Jan, results from 12 Apr 2027, monthly allowance €1,200 Master / €2,000 doctoral from 1 Jan 2026, tuition/fees not paid, funded study must begin 1 Sep–30 Nov 2027 and cannot be postponed; checked 30 Dec 2026), ADB-Japan Scholarship (OPEN via designated institutions, NO single ADB deadline — deadline depends on the institution, official ADB institution list; APU example only: 8 Jan 2027, 23:59 Japan time, no extension), Brunei BDGS (CLOSED — 2026/2027 cycle closed 15 Feb 2026, next cycle not announced on official MFA page), JJ/WBGSP 2027 (UPCOMING windows 18 Jan–26 Feb / 29 Mar–21 May 2027, Pakistan eligible, admission first), Korea GKS Graduate 2027 (UPCOMING not yet open, official schedule Feb announcement / Feb–Mar submission / Apr–Jun screening / June results) and MEXT Teacher Training 2027 Pakistan (OPEN, postal only, last date 22 Jan 2027) also re-verified 26 Dec 2026 (KAUST re-verified 27 Dec 2026; MEXT Teacher Training 25 Dec 2026); Erasmus Mundus Joint Masters (no single deadline — each programme has its own, most close Oct–Jan, apply direct per programme, scholarship deadline often earlier than self-funded, €1,400/month scholarship; 16 Feb 2027 is an institutional grant date, NOT a student deadline; example programme Mundus Journalism 2027–2029 UPDATED/OPEN, closes 10 Jan 2027 13:00 CET (17:00 PKT, NOT midnight), safety deadline 8 Jan 2027 (IT Support ends 12:00 CET), one application for admission + scholarship, 10–15 scholarships expected, self-funded tuition Year 1 €9,000 non-EU / Year 2 €12,000 — that programme only) re-verified 30 Dec 2026; PlantHealth Erasmus Mundus (CLOSED — first scholarship call closed 1 Jan 2027, 00:00 CET / 04:00 PKT, the latest stated official cutoff; official times had conflicted, earliest stated 00:00 CET 31 Dec 2026 — do not apply or pay, scholarships were first-call only, second round 20 May–15 Jun 2027 self-funded only) and EMLE Erasmus Mundus (non-European applicants CLOSED 31 Dec 2026 23:59; European applicants only to 15 Jan 2027) and GLOBE Erasmus Mundus (NEW, Stage 1 form-only/no documents/no fee to 4 Jan 2027, no closing time stated, English B2 by deadline) and ILSPSD Erasmus Mundus (NEW, scholarship deadline 4 Jan 2027 23:59 CET, self-funded 31 Mar 2027) added and Mundus Journalism re-verified 31 Dec 2026; EPOG-JM Erasmus Mundus (OPEN, 2-year 2027–2029 deadline 27 Jan 2027, 13:00 Paris time (17:00 PKT), one application for admission + scholarship, 1-year EPOG CLOSED — do not confuse) and GLODEP Erasmus Mundus (OPEN 1st scholarship call to 31 Jan 2027, no closing time stated — submit before the last day, 2nd call self-paid only) re-verified 31 Dec 2026; Romania Work D/AM1/D/AM2, Croatia stay-and-work/EU Blue Card and Lithuania work/EU Blue Card dedicated routes added/verified on official pages 31 Dec 2026; Bulgaria Single Permit/EU Blue Card, Estonia employment/EU Blue Card and Slovakia employment/EU Blue Card dedicated Work routes added/verified on official pages 31 Dec 2026 (Slovakia Study NSP separate); Romania MFA Scholarship (UPCOMING, 2027/28 not announced, 2026/27 closed 31 Mar 2026) re-verified 23 Dec 2026; Swedish Institute Global Professionals + Pioneering Women in STEM (both NOT OPEN to Pakistan) and Swiss Government Excellence (CLOSED for Pakistan, deadline was 31 Oct 2026), Australia Awards Pakistan (UPCOMING, reopens early 2027, exact dates not published), Ireland GOI-IES (UPCOMING, 2027 call not yet announced), VLIR-UOS ICP Connect Belgium (NOT OPEN to Pakistan), Malaysia MIS (2026/2027 CLOSED, checking to 31 Dec 2026, next round not announced) re-verified 22 Dec 2026; Gates Cambridge 2027/8 entry (course-dependent deadline, usually 8 Dec 2026 or 6 Jan 2027, 23:59 UK time, by your course's Course Funding Deadline — 6 Jan is NOT for every course, many 8 Dec 2026 courses are already CLOSED, and an earlier Course Application Deadline wins for the whole application; check your exact course in the Course Directory) re-verified 27 Dec 2026, and Türkiye Scholarships (UPCOMING — NEW IsDB Joint Scholarship Program 2027 officially announced, applications 10 Jan–20 Feb 2027; general 2027 call not published yet) re-verified 26 Dec 2026; AUB Beirut, Commonwealth Shared Scholarships, HBKU, Qatar University graduate scholarships, Vanier (discontinued), CGRS-D Canada and Manaaki New Zealand re-verified 21 Dec 2026; Slovakia NSP and Russian Government Quota channel re-verified 20 Dec 2026). A passed deadline always shows CLOSED, and a listing with no confirmed deadline says so — check the official page. This catalogue is NOT re-checked twice a day — the twice-daily check applies only to the Official Updates feed. Always confirm deadline and fee on the official site before applying.",
             "Catalogue freshness: neeche har listing apni last-checked date dikhati hai (current listings 16–24 Dec 2026 verified; Fulbright via USEFP (CLOSED, 2027 deadline 1 Apr 2026 thi, next cycle announce nahi), Chevening Pakistan (2027–2028 CLOSED, next round announce nahi) aur DAAD EPOS Germany (har course ki apni deadline; DAAD sites 17 Dec cyberattack ke baad offline, 10 Jan tak ki deadlines extend hongi), Stipendium Hungaricum 2027/28 (OPEN, CONFIRMED: dono portals 1 Feb 2027 ko band hain — HEC Pakistan 16:00 PKT (HEC announcement 23 Dec 2026) aur Tempus Hungary 14:00 CET; Pakistan se nomination HEC ke through hai, dono portals lazmi hain, HAT/USAT minimum 50% lazmi hai (HAT validity 2 saal, USAT 1 saal); dono portals 1 Feb se pehle mukammal karein) 28 Dec 2026 dobara verify hua; KAUST (OPEN, Fall 2027 Round 2 deadline 3 Jan 2027, decisions 17 Mar 2027 tak, AUR Round 3 4 Jan 2027 ko khulega, deadline 21 Mar 2027, decisions 12 May 2027 tak, Fall semester 29 Aug 2027 se shuru — KAUST 3 Jan ko poori tarah band NAHI hota; dates tentative hain aur application volume se badal sakti hain, closing time nahi diya gaya is liye deadline se pehle submit karein, references apni round deadline ke 7 calendar days ke andar; 30 Dec 2026 check hua), Flood Risk Management Erasmus Mundus (OPEN, Partner Countries scholarship deadline 3 Jan 2027 23:59 CET, Programme Countries 7 Feb 2027 23:59 CET; English result ready na ho to 3 Jan tak submit karke result 1 Feb 2027 tak upload karein; 30 Dec 2026 check hua) aur GroundwatCh Erasmus Mundus (OPEN, Partner Countries scholarship deadline 3 Jan 2027 23:59 Dutch time, Programme Countries 7 Feb 2027 23:59 Dutch time, outcome April 2027 mein, scholarship deadline ke baad sirf academic admission; 30 Dec 2026 check hua), CYBERSURE Erasmus Mundus Cybersecurity (OPEN, application period 16 Nov 2026 09:00 GMT+1 se 4 Jan 2027 23:59 GMT+1 tak, online form saaray documents ke saath tab band hoga aur main form ki koi extension nahi; English results 18 Jan 2027 tak Admissions Office pohanchne chahiyein; IELTS Academic 6.5/Writing 6.0; saal ke 25–35 students, full aur partial scholarships; 30 Dec 2026 check hua), Chinese Government Scholarship via HEC (OPEN, academic year 2027, HEC nominating agency hai, 61 seats — 25 Bachelors, 21 Masters, 15 PhD; HEC portal deadline Tuesday 5 Jan 2027 4:00 PM Pakistan Standard Time, sirf SUBMITTED applications consider hongi — saved wali nahi; dono portals; aakhri check 30 Dec 2026, submit se pehle official HEC page dobara check karein), France Excellence Eiffel (OPEN, 6 Jan 2027 aap ki deadline NAHI hai — ye sirf institutions ki hai, call sirf French institutions ke liye hai aur student khud apply nahi kar sakta; aap ki asal deadline aap ki French institution ki pehle wali internal date hai, bohat si Nov–Dec 2026 mein guzar chuki ho sakti hain, International Relations office se foran confirm karein; official call page ki headline mein 8 Jan 2027 aur body mein 6 Jan 2027 hai, safe institution date 6 Jan, results 12 Apr 2027 se, monthly allowance €1,200 Master / €2,000 doctoral 1 Jan 2026 se, tuition/fees Eiffel nahi deta, funded study 1 Sep–30 Nov 2027 mein shuru karni hai aur postpone nahi ho sakti; 30 Dec 2026 check hua), ADB-Japan Scholarship (designated institutions ke through OPEN, koi ek ADB deadline nahi — deadline institution ke hisab se, official ADB institution list check karein; APU sirf misaal: 8 Jan 2027, 23:59 Japan time, koi extension nahi), Brunei BDGS (BAND — 2026/2027 cycle 15 Feb 2026 band, next cycle official MFA page par announce nahi), JJ/WBGSP 2027 (UPCOMING windows 18 Jan–26 Feb / 29 Mar–21 May 2027, Pakistan eligible, pehle admission), Korea GKS Graduate 2027 (UPCOMING abhi open nahi, official schedule Feb announcement / Feb–Mar submission / Apr–Jun screening / June results) aur MEXT Teacher Training 2027 Pakistan (OPEN, sirf post se, last date 22 Jan 2027) bhi 26 Dec 2026 dobara verify hue (KAUST 27 Dec 2026 dobara verify hua; MEXT Teacher Training 25 Dec 2026); Erasmus Mundus Joint Masters (koi ek deadline nahi — har programme ki apni deadline, zyada tar Oct–Jan band, har programme ko direct apply, scholarship deadline aksar self-funded se pehle, €1,400/month scholarship; 16 Feb 2027 institutions ki grant date hai, students ki deadline NAHI; misaal programme Mundus Journalism 2027–2029 UPDATED/OPEN, 10 Jan 2027 13:00 CET (17:00 PKT, midnight NAHI) band, safety deadline 8 Jan 2027 (IT Support 12:00 CET khatam), admission + scholarship ek hi application, 10–15 scholarships expected, self-funded tuition Year 1 €9,000 non-EU / Year 2 €12,000 — sirf usi programme ki deadline) 30 Dec 2026 dobara verify hua; PlantHealth Erasmus Mundus (CLOSED — pehli scholarship call 1 Jan 2027, 00:00 CET / 04:00 PKT par band, jo latest stated official cutoff tha; official times conflict thay, earliest stated 00:00 CET 31 Dec 2026 — apply/pay na karein, scholarships sirf pehli call mein theen, dusra round 20 May–15 Jun 2027 sirf self-funded) aur EMLE Erasmus Mundus (non-European applicants 31 Dec 2026 23:59 par CLOSED; sirf European applicants 15 Jan 2027 tak) aur GLOBE Erasmus Mundus (NEW, Stage 1 form-only/no documents/no fee 4 Jan 2027 tak, closing time nahi diya gaya, English B2 deadline tak lazmi) aur ILSPSD Erasmus Mundus (NEW, scholarship deadline 4 Jan 2027 23:59 CET, self-funded 31 Mar 2027) add hue aur Mundus Journalism 31 Dec 2026 dobara verify hua; EPOG-JM Erasmus Mundus (OPEN, 2-year 2027–2029 deadline 27 Jan 2027, 13:00 Paris time (17:00 PKT), admission + scholarship ek hi application, 1-year EPOG BAND hai — confuse na karein) aur GLODEP Erasmus Mundus (OPEN 1st scholarship call 31 Jan 2027 tak, closing time nahi diya gaya — aakhri din se pehle submit karein, 2nd call sirf self-paid) 31 Dec 2026 dobara verify hue; Romania Work D/AM1/D/AM2, Croatia stay-and-work/EU Blue Card aur Lithuania work/EU Blue Card dedicated routes 31 Dec 2026 official pages par add/verify hue; Bulgaria Single Permit/EU Blue Card, Estonia employment/EU Blue Card aur Slovakia employment/EU Blue Card dedicated Work routes bhi 31 Dec 2026 official pages par add/verify hue (Slovakia Study NSP alag hai); Romania MFA Scholarship (UPCOMING, 2027/28 announce nahi, 2026/27 31 Mar 2026 band) 23 Dec 2026 dobara verify hua; Swedish Institute Global Professionals + Pioneering Women in STEM (dono Pakistan ke liye NOT OPEN) aur Swiss Government Excellence (Pakistan ke liye CLOSED, deadline 31 Oct 2026 thi), Australia Awards Pakistan (UPCOMING, early 2027 reopen, exact dates publish nahi), Ireland GOI-IES (UPCOMING, 2027 call abhi announce nahi), VLIR-UOS ICP Connect Belgium (Pakistan ke liye NOT OPEN), Malaysia MIS (2026/2027 CLOSED, checking 31 Dec 2026 tak, next round announce nahi) 22 Dec 2026 dobara verify hue; Gates Cambridge 2027/8 entry (course-dependent deadline, aam tor par 8 Dec 2026 ya 6 Jan 2027, 23:59 UK time, apne course ki Course Funding Deadline ke mutabiq — 6 Jan sab courses ke liye NAHI hai, bohat se 8 Dec 2026 courses band ho chukay hain, aur pehle wali Course Application Deadline poori application par lagti hai; apne course ki exact date Course Directory mein check karein) 27 Dec 2026 dobara verify hua, aur Türkiye Scholarships (UPCOMING — NEW IsDB Joint Scholarship Program 2027 officially announce hua, applications 10 Jan–20 Feb 2027; general 2027 call abhi publish nahi hua) 26 Dec 2026 dobara verify hue; AUB Beirut, Commonwealth Shared Scholarships, HBKU, Qatar University graduate scholarships, Vanier (discontinued), CGRS-D Canada aur Manaaki New Zealand 21 Dec 2026 dobara verify hue; Slovakia NSP aur Russian Government Quota channel 20 Dec 2026 dobara verify hue). Guzri hui deadline hamesha BAND dikhti hai, aur jis listing ki deadline confirm nahi woh saaf likha hota hai — official page check karein. Yeh catalogue roz 2 dafa re-check NAHI hota — roz 2 dafa wala check sirf Official Updates feed ke liye hai. Apply se pehle deadline aur fee official site par lazmi confirm karein.")} />
        </details>
      </section>

      {(!query.trim() || showAllRoutes) && <ShowAllScopeBanner L={L} dest={selectedDest()} showAll={showAllRoutes}
        count={list.length} total={STUDY.length}
        nounEn="Study routes" nounUr="Study routes"
        showAllLabelEn="Show all routes — every country" showAllLabelUr="Saaray routes dikhayein — har mulk ke"
        onShowAll={showEveryRoute} onShowDestOnly={() => setShowAllRoutes(false)} />}

      {fieldLock ? (
        <section className="rounded-3xl border-2 border-[#15803d]/50 bg-[#15803d]/5 p-4 sm:p-5" role="status" aria-label={L(`Your selected field: ${lockTitle}`, `Aap ki selected field: ${lockTitle}`)}>
          <h3 className="text-lg font-extrabold">{L(`Your selected field: ${lockTitle}`, `Aap ki selected field: ${lockTitle}`)}</h3>
          <p className="mt-1 leading-relaxed text-[var(--dim)]">
            {L(`${lockTitle} exact-course routes are shown first below, then every related course in the same field family — no other field. If the exact course is not available, the related same-field options still show, labelled related. To see a different field, go Back in the step-by-step flow and choose it, or show all fields here.`,
               `Neeche ${lockTitle} exact course walay routes pehle dikhte hain, phir usi field family ke saaray related courses — koi doosri field nahi. Exact course na ho to related same-field options phir bhi dikhte hain, related label ke saath. Doosri field dekhni hai to step-by-step flow mein Back ja kar woh choose karein, ya yahan saari fields dikhayein.`)}
          </p>
          <button type="button" onClick={() => { setFieldLock(null); setSubject("All subjects"); setQuery(""); }}
            aria-label={L("Show all fields", "Saari fields dikhayein")}
            className="mt-3 min-h-11 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-4 py-2.5 font-bold">
            {L("Show all fields", "Saari fields dikhayein")}
          </button>
        </section>
      ) : (<>
      <section className={card} aria-label="Medical and health fields">
        <h3 className="text-xl font-bold">{L("Medical & health fields — all fields", "Medical aur health fields — saari fields")}</h3>
        <StructuredText force className="mt-1 text-sm leading-relaxed text-[var(--dim)]" text={L("Tap your field, or just search a simple word: dentist, BDS, doctor, MBBS, nurse, physio, DPT, pharmacist, PharmD, lab technician, vet, DVM. A field is shown on a route only when verified on the official programme finder/source (checked " + MEDICAL_CHECKED + "). \"All subjects\" or a generic \"Health\" tag is never proof that MBBS/BDS or a clinical programme is available.",
             "Apni field par tap karein, ya asaan lafz search karein: dentist, BDS, doctor, MBBS, nurse, physio, DPT, pharmacist, PharmD, lab technician, vet, DVM. Field kisi route par sirf tab dikhti hai jab official programme finder/source se verify ho (check " + MEDICAL_CHECKED + "). \"All subjects\" ya generic \"Health\" tag kabhi is baat ka saboot nahi ke MBBS/BDS ya clinical programme available hai.")} />
        {[...new Set(MEDICAL_FIELDS.map((f) => f.group))].map((group) => (
          <div key={group} className="mt-3">
            <p className="text-xs font-extrabold uppercase tracking-wide text-[var(--dim)]">{group}</p>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {MEDICAL_FIELDS.filter((f) => f.group === group).map((f) => {
                const count = live.filter((s) => (s.medicalFields ?? []).includes(f.label)).length;
                const active = subject === f.label;
                return (
                  <button key={f.label} type="button" aria-label={`Filter by ${f.label}`}
                    onClick={() => { setSubject(active ? "All subjects" : f.label); setQuery(""); }}
                    className={`rounded-full border px-3 py-2 text-sm font-semibold ${active ? "border-[#a67c1f] bg-[#a67c1f]/20" : "border-[var(--border)] bg-[var(--surface2)]"}`}>
                    {f.label} · {count > 0 ? `${count} ${L("verified route(s)", "verified route")}` : L("no verified route yet", "abhi verified route nahi")}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
        <details className="mt-4 rounded-2xl border border-[var(--border)] p-4">
          <summary className="flex cursor-pointer items-center justify-between font-bold">
            {L("Before you choose a medical field abroad — read this", "Bahir medical field choose karne se pehle — yeh parhein")}
            <ChevronDown size={17} aria-hidden />
          </summary>
          <div className="mt-3 space-y-3 text-sm leading-relaxed">
            <StructuredText heading={L("1. Recognition in Pakistan", "1. Pakistan mein recognition")} text={L("For MBBS/BDS, check the Pakistan Medical & Dental Council (PM&DC) official site before you take admission abroad — foreign graduates face registration/equivalence examinations (NRE/NEB) and provisional-registration rules that change; an unrecognised institution can block your licence in Pakistan. For nursing, pharmacy, physiotherapy and allied health, check the relevant Pakistani council/HEC equivalence for your exact degree title before paying any fee.", "MBBS/BDS ke liye bahir admission se pehle Pakistan Medical & Dental Council (PM&DC) ki official site check karein — foreign graduates ko registration/equivalence exams (NRE/NEB) aur provisional registration rules ka samna hota hai jo badalte rehte hain; unrecognised institution Pakistan mein licence rok sakta hai. Nursing, pharmacy, physiotherapy aur allied health ke liye apni exact degree title ki relevant Pakistani council/HEC equivalence koi fee dene se pehle check karein.")} className="" />
            <StructuredText heading={L("2. Admission ≠ licence to practise", "2. Admission ≠ practice licence")} text={L("Getting admission, or even graduating, does not give you a licence to treat patients. Every country has its own regulator, state/registration exam, supervised training (house job/internship) and good-standing checks. Plan for that exam and training from day one — nobody can guarantee admission or a licence, and we never show a success percentage.", "Admission milna, hatta ke graduate hona, mareezon ka ilaaj karne ka licence nahi deta. Har mulk ka apna regulator, state/registration exam, supervised training (house job/internship) aur good-standing check hota hai. Us exam aur training ki planning pehle din se karein — admission ya licence ki guarantee koi nahi de sakta, aur hum success percentage kabhi nahi dikhatay.")} className="" />
            <StructuredText heading={L("3. Clinical language", "3. Clinical language")} text={L("Classes may be in English, but patients usually speak the local language. Germany's medical/dentistry programmes normally require strong German (DAAD: lectures/exams usually in German, some institutions C2 by enrolment); Türkiye health programmes are largely Turkish-taught; Hungary programmes above list B2 English plus entrance exams. Always check the teaching AND clinical language on the official programme page.", "Classes English mein ho sakti hain, lekin mareez aam tor par local zuban boltay hain. Germany ke medicine/dentistry programmes mein aam tor par mazboot German chahiye (DAAD: lectures/exams aam tor par German mein, kuch institutions enrolment tak C2 mangtay hain); Türkiye health programmes zyada tar Turkish mein hain; oopar Hungary programmes B2 English + entrance exam likhtay hain. Official programme page par teaching AUR clinical language hamesha check karein.")} className="" />
            <StructuredText heading={L("4. Entrance / equivalence tests", "4. Entrance / equivalence tests")} text={L("Examples: Italy's English-taught medicine/dentistry/veterinary use the national IMAT test via Universitaly; Hungary health programmes set entrance exams/interviews; Türkiye medicine/dentistry/pharmacy need minimum 90% at Bachelor's level and graduate health sciences are not awarded. Dates, fees and eligibility change every cycle — the official page for the current cycle is final.", "Misalein: Italy ke English-taught medicine/dentistry/veterinary ke liye Universitaly par national IMAT test hota hai; Hungary health programmes entrance exam/interview rakhte hain; Türkiye medicine/dentistry/pharmacy ke liye Bachelor level par kam az kam 90% chahiye aur graduate health sciences award nahi hoti. Dates, fees aur eligibility har cycle badalti hai — current cycle ka official page hi final hai.")} className="" />
            <DeadlineFeeBox L={L} compact facts={{
              deadline: "Programme/cycle-dependent — each official finder/portal below sets its own deadline. Check your exact programme/cycle before planning.",
              applicationFee: "Exact applying fee not confirmed here — check the exact official programme/portal before paying. Recognition checking itself states no application fee here.",
            }} />
            <div className="flex flex-wrap gap-2 pt-1">
              {[
                ["PM&DC Pakistan (official) — pmdc.pk", "https://pmdc.pk/"],
                ["Hungary Study Finder (official)", "https://studyfinder.tpf.hu?level=one-tier-master&scholarship%5B0%5D=sh"],
                ["Türkiye Scholarships (official)", "https://turkiyeburslari.gov.tr/fulltimeprograms"],
                ["Italy IMAT — Universitaly (official)", "https://www.universitaly.it/en/imat"],
                ["DAAD Medicine & Health (official)", "https://www.daad.de/en/studying-in-germany/universities/subject-groups/medicine-health-sciences/"],
              ].map(([label, url]) => (
                <a key={url} href={url} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 rounded-xl border border-[var(--border)] px-3 py-2.5 font-semibold">
                  {label} <ExternalLink size={14} aria-hidden />
                </a>
              ))}
            </div>
            <p className="text-[var(--dim)]">{L("Guidance only: we have no link with any university, council or embassy, we submit nothing for you, and you apply and pay yourself only on official sites. Sources checked " + MEDICAL_CHECKED + ".", "Sirf guidance: kisi university, council ya embassy se hamara koi link nahi, hum aap ki taraf se kuch submit nahi karte, aur apply/payment aap khud sirf official sites par karte hain. Sources check " + MEDICAL_CHECKED + ".")}</p>
          </div>
        </details>
      </section>

      <section className={card} aria-label="All subject fields">
        <h3 className="text-xl font-bold">{L("All subject fields — engineering, AI, business, law & more", "Saari subject fields — engineering, AI, business, law aur mazeed")}</h3>
        <StructuredText force className="mt-1 text-sm leading-relaxed text-[var(--dim)]" text={L("Every field is listed here, even when no verified route exists yet — so you can see honestly what is covered and what is not. A field appears on a route only when verified on an official programme finder/catalogue with source and checked date. Search simple words too: AI, data science, MBA, LLB, civil, pilot, hotel, chef, DAE. Medical fields are in the section above.",
             "Har field yahan likhi hai, chahe abhi verified route na ho — taake saaf nazar aye kya covered hai aur kya nahi. Field kisi route par sirf tab aati hai jab official programme finder/catalogue se source aur checked date ke saath verify ho. Asaan alfaz bhi search karein: AI, data science, MBA, LLB, civil, pilot, hotel, chef, DAE. Medical fields oopar wale section mein hain.")} />
        {[...new Set(SUBJECT_FIELDS.map((f) => f.group))].map((group) => (
          <details key={group} className="mt-3 rounded-2xl border border-[var(--border)] p-3.5">
            <summary className="flex min-h-11 cursor-pointer items-center justify-between font-bold">
              {group}
              <ChevronDown size={17} aria-hidden />
            </summary>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {SUBJECT_FIELDS.filter((f) => f.group === group).map((f) => {
                const count = live.filter((x) => verifiedFields(x).includes(f.label)).length;
                const active = subject === f.label;
                return (
                  <button key={f.label} type="button" aria-label={`Filter by ${f.label}`}
                    onClick={() => { setSubject(active ? "All subjects" : f.label); setQuery(""); }}
                    className={`min-h-11 rounded-full border px-3 py-2 text-sm font-semibold ${active ? "border-[#a67c1f] bg-[#a67c1f]/20" : "border-[var(--border)] bg-[var(--surface2)]"}`}>
                    {f.label} · {count > 0 ? `${count} ${L("verified route(s)", "verified route")}` : L("no verified route yet", "abhi verified route nahi")}
                  </button>
                );
              })}
            </div>
          </details>
        ))}
      </section>
      </>)}

      <section className={card}>
        <div className="relative">
          <Search size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--dim)]" aria-hidden />
          <input aria-label="Search universities and scholarships" value={query} onChange={(e) => setQuery(e.target.value)}
            placeholder={L("Search: dentist, AI, data science, MBA, law, civil, pilot, university, country…", "Search: dentist, AI, data science, MBA, law, civil, pilot, university, mulk…")}
            className={`${inputCls} pl-10`} />
        </div>
        <div className="mt-2"><VoiceSearchButton L={L} onText={setQuery} /></div>
        <div className="mt-3 grid grid-cols-2 gap-2 lg:grid-cols-4">
          <select aria-label="Filter by subject" className={inputCls} value={fieldLock ? "All subjects" : subject} disabled={!!fieldLock} onChange={(e) => setSubject(e.target.value)}>
            <option>All subjects</option>
            {[...new Set(SUBJECT_FIELDS.map((f) => f.group))].map((g) => (
              <optgroup key={g} label={g}>
                {SUBJECT_FIELDS.filter((f) => f.group === g).map((f) => <option key={f.label}>{f.label}</option>)}
              </optgroup>
            ))}
            <optgroup label={L("Medical & health", "Medical aur health")}>
              {MEDICAL_FIELDS.map((f) => <option key={f.label}>{f.label}</option>)}
            </optgroup>
          </select>
          <select aria-label="Filter by region" className={inputCls} value={region} onChange={(e) => setRegion(e.target.value)}>
            <option value="All">{L("All regions", "Sab regions")}</option>
            <option value="Europe">Europe</option>
            <option value="Gulf">Gulf</option>
            <option value="Asia">Asia</option>
            <option value="North America">North America</option>
            <option value="Oceania">Oceania</option>
          </select>
          <select aria-label="Filter by level" className={inputCls} value={level} onChange={(e) => setLevel(e.target.value)}>
            <option value="All">{L("All levels", "Sab levels")}</option>
            <option>Bachelor</option><option>Master</option><option>PhD</option>
          </select>
          <select aria-label="Sort listings" className={inputCls} value={sort} onChange={(e) => setSort(e.target.value)}>
            <option value="deadline">{L("Deadline soonest", "Deadline pehle")}</option>
            <option value="match">{L("Best match for me (reasons + gaps, no success %)", "Best match mere liye (wajah + kamiyan, success % nahi)")}</option>
            <option value="country">{L("Country A–Z", "Mulk A–Z")}</option>
          </select>
          <select aria-label="Filter by government or private university" className={inputCls} value={sector} onChange={(e) => setSector(e.target.value)}>
            <option value="All">{L("Government + Private (Both)", "Government + Private (Dono)")}</option>
            <option value="government">{L("Government / public only", "Sirf Government / public")}</option>
            <option value="private">{L("Private university only", "Sirf Private university")}</option>
          </select>
          <select aria-label="Filter by funding level" className={inputCls} value={funding} onChange={(e) => setFunding(e.target.value)}>
            <option value="All">{L("All funding levels", "Sab funding levels")}</option>
            {Object.entries(FUNDING_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
          <select aria-label="Filter by scholarship type" className={inputCls} value={fundingTag} onChange={(e) => setFundingTag(e.target.value)}>
            <option value="All">{L("All scholarship types", "Sab scholarship types")}</option>
            {FUNDING_TAGS.map((t) => <option key={t} value={t}>{t} ({live.filter((x) => fundingTags(x).includes(t)).length})</option>)}
          </select>
        </div>
        <label className="mt-3 flex cursor-pointer items-center gap-2.5 font-semibold">
          <input type="checkbox" checked={scholarshipOnly} onChange={(e) => setScholarshipOnly(e.target.checked)} className="h-5 w-5 accent-[#15803d]" aria-label="Scholarships only" />
          {L("Scholarships only (no tuition routes)", "Sirf scholarships (tuition wale routes nahi)")}
        </label>
        <FilterChips
          count={list.length}
          countLabel={L("routes shown · matching explains reasons + gaps, never a success %", "routes dikh rahe hain · matching wajah + kamiyan batati hai, success % kabhi nahi")}
          clearLabel={L("Clear all filters", "Saaray filters clear karein")}
          onClearAll={showEveryRoute}
          chips={[
            ...(showAllRoutes ? [{ label: L("All countries — every route", "Saaray mulk — har route"), onRemove: () => setShowAllRoutes(false) }] : []),
            ...(query.trim() ? [{ label: `${L("Search", "Search")}: ${query.trim()}`, onRemove: () => setQuery("") }] : []),
            ...(subject !== "All subjects" ? [{ label: subject, onRemove: () => setSubject("All subjects") }] : []),
            ...(region !== "All" ? [{ label: region, onRemove: () => setRegion("All") }] : []),
            ...(level !== "All" ? [{ label: level, onRemove: () => setLevel("All") }] : []),
            ...(scholarshipOnly ? [{ label: L("Scholarships only", "Sirf scholarships"), onRemove: () => setScholarshipOnly(false) }] : []),
            ...(sector !== "All" ? [{ label: sector === "private" ? L("Private university", "Private university") : L("Government / public", "Government / public"), onRemove: () => setSector("All") }] : []),
            ...(funding !== "All" ? [{ label: FUNDING_LABELS[funding as keyof typeof FUNDING_LABELS] ?? funding, onRemove: () => setFunding("All") }] : []),
            ...(fundingTag !== "All" ? [{ label: fundingTag, onRemove: () => setFundingTag("All") }] : []),
          ]}
        />
      </section>

      <p className="rounded-2xl bg-[var(--surface2)] p-4 text-base font-bold leading-relaxed" role="status">
        {showAllRoutes && savedAnswers ? showAllEligibilityBanner(quadT(L)) : eligibilityBanner(!!savedAnswers, quadT(L))}
      </p>
      {(fieldLock || activeField) && list.length > 0 && (
        <p className="rounded-2xl border-2 border-[#15803d]/50 bg-[#15803d]/5 p-4 text-base font-bold leading-relaxed" role="status">
          {(() => {
            const title = lockTitle || activeField || "";
            const tierOf = (s: StudyListing) => fieldLock
              ? listingMatchTier(s, fieldLock.field, fieldLock.subfield)
              : listingFieldTier(s, activeField!);
            const exact = list.filter((s) => tierOf(s) === "exact").length;
            return L(`${title}: ${exact} exact-course route(s) first, then ${list.length - exact} related course(s) from the same field family — so if the exact course is not available, every related same-field option still shows. Related routes are labelled and are not claimed to offer the exact course; confirm the exact programme on the official site.`,
              `${title}: ${exact} exact course route(s) pehle, phir usi field family ke ${list.length - exact} related course(s) — exact course na ho to related same-field options sab dikhte hain. Related routes par label hai aur unhein exact course wala nahi kaha jata; exact programme official site par confirm karein.`);
          })()}
        </p>
      )}
      {list.map((s) => {
        const m = matchStudy(s, profile, L);
        const verdict = verdicts.get(s.id);
        return (
          <article key={s.id} className={card}>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0">
                <h3 className="text-lg font-bold leading-snug">{shortTitle(s)}</h3>
                {titleDetail(s) && <p className="mt-0.5 text-[14px] font-semibold leading-snug text-[var(--dim)]">{titleDetail(s)}</p>}
                <p className="text-sm text-[var(--dim)]">{s.institution} · {s.country} · {s.level}</p>
              </div>
              <span className="flex min-w-0 max-w-full flex-wrap gap-1.5">
                {verdict && <span className={eligibilityBadgeClass(savedAnswers ? verdict.state : "check")}>{eligibilityBadge(savedAnswers ? verdict.state : "check", quadT(L))}</span>}
                {effectiveStatus(s) === "open" && <span className="rounded-full bg-[#15803d] px-3 py-1 text-xs font-extrabold text-white">{L("OPEN NOW", "ABHI OPEN")}</span>}
                {effectiveStatus(s) === "upcoming" && <span className="rounded-full bg-[#a67c1f]/20 px-3 py-1 text-xs font-extrabold text-[var(--amber)]">{L("UPCOMING — NOT OPEN YET", "UPCOMING — ABHI OPEN NAHI")}</span>}
                {effectiveStatus(s) === "unconfirmed" && <span className="rounded-full bg-[#a67c1f]/20 px-3 py-1 text-xs font-extrabold text-[var(--amber)]">{L("DEADLINE NOT CONFIRMED", "DEADLINE CONFIRM NAHI")}</span>}
                {effectiveStatus(s) === "closed" && <span className="rounded-full bg-[#b3261e] px-3 py-1 text-xs font-extrabold text-white">{listingDeadlinePassed(s) ? L("CLOSED — DEADLINE PASSED", "BAND — DEADLINE GUZAR GAYI") : L("CLOSED — PREPARE FOR NEXT", "BAND — AGLAY KE LIYE TAYYARI")}</span>}
                {effectiveStatus(s) === "not-open-pakistan" && <span className="rounded-full bg-[#b3261e] px-3 py-1 text-xs font-extrabold text-white">{L("NOT OPEN TO PAKISTAN", "PAKISTAN KE LIYE OPEN NAHI")}</span>}
                {effectiveStatus(s) === "discontinued" && <span className="rounded-full bg-[#b3261e] px-3 py-1 text-xs font-extrabold text-white">{L("DISCONTINUED — CLOSED", "DISCONTINUED — BAND")}</span>}
                {s.scholarship && s.status !== "not-open-pakistan" && s.status !== "discontinued" && <span className="rounded-full bg-[#15803d]/15 px-3 py-1 text-xs font-extrabold text-[var(--teal)]">{L("SCHOLARSHIP", "SCHOLARSHIP")}</span>}
                {(fieldLock || activeField) && <span className="rounded-full bg-[#1d4ed8]/10 px-3 py-1 text-xs font-extrabold text-[#1d4ed8] dark:text-[#93c5fd]">{fieldLock && listingMatchedSubfields(s, fieldLock.subfield).length ? `${L("EXACT COURSE", "EXACT COURSE")}: ${listingMatchedSubfields(s, fieldLock.subfield).map((id) => SUBFIELD_TITLES[id] ?? id).join(" + ")}` : (fieldLock ? listingMatchTier(s, fieldLock.field, fieldLock.subfield) : listingFieldTier(s, activeField!)) === "exact" ? L("EXACT COURSE", "EXACT COURSE") : L("RELATED SAME-FIELD COURSE", "RELATED SAME-FIELD COURSE")}</span>}
                <button type="button" aria-label={`Filter by ${studySector(s)}`} onClick={() => setSector(studySector(s))} className="min-h-11 max-w-full whitespace-normal break-words rounded-full bg-[#1d4ed8] px-3 py-2 text-left text-xs font-extrabold leading-snug text-white dark:bg-[#a67c1f] dark:text-[#0b1220]">{studySector(s) === "private" ? L("PRIVATE UNIVERSITY", "PRIVATE UNIVERSITY") : L("GOVERNMENT / PUBLIC", "GOVERNMENT / PUBLIC")}</button>
                <button type="button" aria-label={`Filter by funding ${FUNDING_LABELS[fundingKind(s)]}`} onClick={() => setFunding(fundingKind(s))} className="min-h-11 max-w-full whitespace-normal break-words rounded-full bg-[#a67c1f]/20 px-3 py-2 text-left text-xs font-extrabold leading-snug text-[var(--amber)]">{FUNDING_LABELS[fundingKind(s)]}</button>
              </span>
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {s.subjects.slice(0, 7).map((x) => <span key={x} className="rounded-full bg-[var(--surface2)] px-2.5 py-1 text-xs font-semibold">{x}</span>)}
              {(s.medicalFields ?? []).map((x) => <span key={x} className="rounded-full bg-[#15803d]/15 px-2.5 py-1 text-xs font-bold text-[var(--teal)]">✓ {x}</span>)}
              {(s.fieldTags ?? []).map((x) => <span key={x} className="rounded-full bg-[#15803d]/15 px-2.5 py-1 text-xs font-bold text-[var(--teal)]">✓ {x}</span>)}
              <span className="rounded-full bg-[var(--surface2)] px-2.5 py-1 text-xs font-semibold">IELTS: {requirementFor(s).ieltsAnswer.split("—")[0]?.trim()}</span>
              <span className="rounded-full bg-[var(--surface2)] px-2.5 py-1 text-xs font-semibold">{L("Budget level (not applying fee)", "Budget level (applying fee nahi)")}: {s.budget}</span>
              {studyRequiredTests(s, loadGlobalContext().nationality).filter((x) => x.status === "required" || x.status === "check").slice(0, 3).map((x) => (
                <span key={x.id} className="rounded-full bg-[#a67c1f]/15 px-2.5 py-1 text-xs font-extrabold">{L("Test", "Test")}: {x.name} — {quadT(L)(TEST_STATUS_LABEL[x.status])}</span>
              ))}
            </div>
            <DeadlineFeeBox facts={studyDeadlineFee(s)} L={L} className="mt-3" />
            {s.medicalNote && (
              <div className="mt-3 rounded-2xl bg-[#15803d]/5 p-3.5 text-sm">
                <StructuredText text={s.medicalNote} heading={L("Medical fields", "Medical fields")} />
                {s.medicalSourceUrl && (
                  <a href={s.medicalSourceUrl} target="_blank" rel="noreferrer" className="font-bold underline decoration-[#a67c1f] decoration-2 underline-offset-2">
                    {L("Official programme finder/source", "Official programme finder/source")}
                  </a>
                )}{" "}
                <span className="text-[var(--dim)]"> ({L("checked", "check")} {s.lastChecked})</span>
              </div>
            )}
            {s.fieldNote && (
              <div className="mt-3 rounded-2xl bg-[#15803d]/5 p-3.5 text-sm">
                <StructuredText text={s.fieldNote} heading={L("Verified fields (✓)", "Verified fields (✓)")} />
                {s.fieldSourceUrl && (
                  <a href={s.fieldSourceUrl} target="_blank" rel="noreferrer" className="font-bold underline decoration-[#a67c1f] decoration-2 underline-offset-2">
                    {L("Official programme finder/catalogue", "Official programme finder/catalogue")}
                  </a>
                )}{" "}
                <span className="text-[var(--dim)]"> ({L("checked", "check")} {s.fieldChecked ?? s.lastChecked})</span>
              </div>
            )}
            {/kaust|king abdullah|hbku|hamad bin khalifa/i.test(`${s.institution} ${s.title}`) && (
              <div className="mt-3 rounded-2xl bg-[#1d4ed8]/5 p-3.5 text-sm">
                <p className="text-[13px] font-bold uppercase tracking-wide text-[var(--dim)]">{L("Verified supervisors", "Verified supervisors")}</p>
                <ul className="mt-1.5 space-y-1.5">
                  {SUPERVISORS.filter((x) => /kaust|king abdullah/i.test(s.institution + s.title) ? /kaust/i.test(x.university) : /hbku|hamad/i.test(x.university))
                    .map((x) => <li key={x.name} className="flex items-start gap-2 leading-relaxed"><span aria-hidden className="mt-[0.55em] h-1.5 w-1.5 shrink-0 rounded-full bg-current opacity-50" /><span><strong>{x.name}</strong> — {x.research[0] ?? ""}</span></li>)}
                  <li className="flex items-start gap-2 leading-relaxed"><span aria-hidden className="mt-[0.55em] h-1.5 w-1.5 shrink-0 rounded-full bg-current opacity-50" /><span>{L("Tools mein PhD Supervisor Finder kholein: official profile, research, email jahan publicly listed ho, aur pehli email ka draft.", "Tools mein PhD Supervisor Finder kholein: official profile, research, email jahan publicly listed ho, aur pehli email ka draft.")}</span></li>
                </ul>
              </div>
            )}
            <div className="mt-2 flex flex-wrap gap-1.5">
              {fundingTags(s).map((t) => (
                <button key={t} type="button" aria-label={`Filter by scholarship type ${t}`} onClick={() => setFundingTag(t)}
                  className="min-h-11 rounded-full border border-[#a67c1f]/60 bg-[#a67c1f]/10 px-3 py-2 text-xs font-extrabold">{t}</button>
              ))}
              <span className="inline-flex min-h-11 items-center rounded-full bg-[var(--surface2)] px-3 py-2 text-xs font-extrabold">{s.country}</span>
              <span className="inline-flex min-h-11 items-center rounded-full bg-[var(--surface2)] px-3 py-2 text-xs font-extrabold">{s.level}</span>
            </div>
            <dl className="mt-3 space-y-3 rounded-2xl bg-[var(--surface2)] p-4">
              <FactRow label={L("Funding / what is covered", "Funding / kya cover hai")} text={s.funding} />
              <FactRow label={L("Tuition / total cost (not applying fee)", "Tuition / kul kharcha (applying fee nahi)")} text={tuitionText(s, L)} />
              <FactRow label={L("Intake / start", "Intake / start")} text={intakeText(s, L)} />
              <FactRow label={L("Recognition warning", "Recognition warning")} text={s.recognitionNote} />
              <FactRow label={L("Who can apply", "Kaun apply kar sakta hai")} text={s.eligibility} />
            </dl>
            {savedAnswers && verdict && verdict.notes.length > 0 && (
              <ul className="mt-2 list-disc space-y-1 rounded-2xl bg-[var(--surface2)] p-3.5 pl-8 text-sm leading-relaxed">
                {verdict.notes.slice(0, 4).map((n) => <li key={n}>{n}</li>)}
              </ul>
            )}
            <div className="mt-2"><DeadlineBadge deadline={effectiveDeadline(s)} note={displayDeadlineNote(s)} status={effectiveStatus(s)} L={L} chipLabel={laterDeadlineOpen(s) ? s.laterDeadlineChipLabel : s.deadlineChipLabel} /></div>
            <ListingWarning warning={displayWarning(s)} className="mt-3 text-base" />
            <div className="mt-3 flex items-start gap-2 rounded-2xl border border-[#a67c1f]/60 bg-[#0b1e4b] px-3.5 py-3 text-sm text-white dark:bg-[#12295e]">
              <Wallet size={18} aria-hidden className="mt-0.5 shrink-0 text-[#f5c451]" />
              <StructuredText force className="min-w-0 flex-1" text={L("You pay: official fee only, inside the official site. Agent extra: not needed — a paid guarantee is a scam sign. Viyora: Rs 0, no documents taken.",
                "Aap pay karte hain: sirf official fee, official site ke andar. Agent extra: zaroorat nahi — paid guarantee scam ki nishani hai. Viyora: Rs 0, documents nahi liye jatay.")} />
            </div>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl bg-[#15803d]/5 p-3.5">
                <p className="text-sm font-bold text-[var(--teal)]">{L("Why this may fit you", "Yeh aap ke liye kyun theek ho sakta hai")}</p>
                <ul className="mt-1 space-y-1 text-sm leading-relaxed">
                  {m.reasons.map((r) => <li key={r} className="flex gap-1.5"><CheckCircle2 size={15} className="mt-0.5 shrink-0 text-[var(--teal)]" aria-hidden />{r}</li>)}
                </ul>
              </div>
              <div className="rounded-2xl bg-[#9a6206]/5 p-3.5">
                <p className="text-sm font-bold text-[var(--amber)]">{L("Gaps to fix", "Theek karne wali kamiyan")}</p>
                <ul className="mt-1 space-y-1 text-sm leading-relaxed">
                  {m.gaps.length === 0 && <li>{L("No gap found from your profile — still verify every requirement officially.", "Profile se koi kami nahi mili — phir bhi har requirement official verify karein.")}</li>}
                  {m.gaps.map((g) => <li key={g} className="flex gap-1.5"><AlertTriangle size={15} className="mt-0.5 shrink-0 text-[var(--amber)]" aria-hidden />{g}</li>)}
                </ul>
              </div>
            </div>
            <BeforeSubmitWarning gaps={m.gaps.length} L={L} />
            <details className="mt-3 rounded-2xl border-2 border-[#a67c1f]/50 p-3.5">
              <summary className="flex min-h-11 cursor-pointer items-center justify-between gap-2 font-extrabold">
                {L("Documents + required tests — each and every detail", "Documents + required tests — har ek detail")}
                <ChevronDown size={17} aria-hidden />
              </summary>
              {(() => { const r = requirementFor(s); return (
              <div className="mt-2 space-y-2 text-sm leading-relaxed">
                <FactRow label={L("IELTS needed?", "IELTS chahiye?")} text={r.ieltsAnswer} />
                <FactRow label={L("Minimum bands", "Minimum bands")} text={r.ieltsOverall} />
                <FactRow label={L("Each module (Listening/Reading/Writing/Speaking)", "Har module (Listening/Reading/Writing/Speaking)")} text={r.ieltsEachModule} />
                <FactRow label={L("Other tests accepted", "Doosray tests jo chaltay hain")} text={r.alternatives} />
                <FactRow label={L("MOI letter (degree in English)", "MOI letter (degree English mein)")} text={r.moi} />
                <FactRow label={L("Score validity", "Score kitni dair valid")} text={r.validity} />
                <FactRow label={L("Other tests (GRE/GMAT/HSK…)", "Doosray tests (GRE/GMAT/HSK…)")} text={r.otherTests} />
                <RequiredTestsBlock tests={studyRequiredTests(s, loadGlobalContext().nationality)} t={quadT(L)} />
                <FactRow label={L("Minimum marks / CGPA", "Minimum marks / CGPA")} text={r.minMarks} />
                <FactRow label={L("Experience", "Experience")} text={r.experience} />
                <FactRow label={L("Age", "Umar")} text={r.age} />
                <p className="font-extrabold">{L("Documents you need:", "Kon kon se documents chahiye:")}</p>
                <ul className="list-disc space-y-1 pl-5">{r.documents.map((d) => <li key={d}>{d}</li>)}</ul>
                <p className="text-xs text-[var(--dim)]">{r.verified ? L("Checked on official source", "Official source par check kiya") : L("Programme-dependent — check official programme page", "Programme par depend karta hai — official programme page check karein")} {r.checked}: <a href={r.sourceUrl} target="_blank" rel="noreferrer" className="font-bold underline decoration-[#a67c1f] decoration-2 underline-offset-2">{domainOf(r.sourceUrl)}</a></p>
              </div>); })()}
            </details>
            <details className="mt-3 rounded-2xl border border-[var(--border)] p-3.5">
              <summary className="flex cursor-pointer items-center justify-between font-bold">
                {L("Step-by-step: how to apply yourself", "Step-by-step: khud apply kaisay karein")}
                <ChevronDown size={17} aria-hidden />
              </summary>
              <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-sm leading-relaxed">
                {s.steps.map((x) => <li key={x}>{x}</li>)}
              </ol>
            </details>
            <StepByStepLinks steps={studyStepLinks(s)} L={L} className="mt-3" />
            <DeadlineFeeBox facts={studyDeadlineFee(s)} L={L} className="mt-3" />
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <a href={s.url} target="_blank" rel="noreferrer"
                className="flex min-h-11 min-w-[min(100%,17rem)] flex-1 flex-wrap items-center justify-center gap-2 rounded-xl text-center leading-snug bg-[#1d4ed8] px-4 py-3 font-bold text-white dark:bg-[#a67c1f] dark:text-[#0b1220]">
                {effectiveStatus(s) === "open"
                  ? L("Apply on official site", "Official site par apply karein")
                  : effectiveStatus(s) === "unconfirmed"
                    ? L("Official site — check deadline, then apply there", "Official site — deadline check karein, phir wahan apply karein")
                    : L("Check official site (not open now)", "Official site check karein (abhi open nahi)")} · <bdi dir="ltr">{domainOf(s.url)}</bdi> <ExternalLink size={16} aria-hidden />
              </a>
              <SaveButton data={props.data} kind="study" refId={s.id} title={s.title} deadline={s.deadline} L={L} invalidate={props.invalidate} />
              <CompareButton active={compare.ids.includes(s.id)} title={s.title} labels={compareLabels}
                onToggle={() => compare.toggle(s.id, compareLabels.maxThree)} />
            </div>
            <StructuredText text={`${s.source}. ${L("Verify deadline/fee on official site before applying.", "Apply se pehle deadline/fee official site par verify karein.")}`} heading={L("Source", "Source")} className="mt-3 text-xs text-[var(--dim)]" />
            <FreshnessLine lastChecked={s.lastChecked} L={L} />
          </article>
        );
      })}
      {list.length === 0 && (
        <section className={`${card} text-center`} aria-label="No verified route yet">
          <p className="font-bold">
            {activeMedicalField
              ? L(`No verified route for ${activeMedicalField} — or any related course in the same field — matches yet.`, `${activeMedicalField} ke liye — ya usi field ke kisi related course ke liye — abhi koi verified route match nahi hua.`)
              : L("No route matches these filters.", "In filters par koi route nahi mila.")}
          </p>
          <StructuredText force className="mx-auto mt-2 max-w-xl text-sm leading-relaxed text-[var(--dim)]" text={activeMedicalField
              ? L("This does not mean the field does not exist abroad — it means we have not verified a route for it from an official source yet, so we will not guess. Check officially: the exact programme name and degree title, teaching language (and clinical language for health fields), entrance test, total fees, accreditation, and recognition/licence rules in your home country and in the destination country. New scholarships are watched in Daily Updates.", "Is ka matlab yeh nahi ke yeh field bahir maujood nahi — matlab sirf yeh hai ke hum ne abhi tak official source se is ka route verify nahi kiya, is liye andaza nahi lagayenge. Officially yeh check karein: exact programme naam aur degree title, teaching + clinical language, entrance test, kul fees, accreditation, aur apnay mulk aur destination mulk mein recognition/licence rules. Nayi medical scholarships Daily Updates mein dekhi jati hain.")
              : L("Clear the search or choose All subjects.", "Search clear karein ya All subjects choose karein.")} />
          {activeField && closestBroadRoutes(activeField, live)
            .filter((x) => !eligibilityHidesRoute(!!savedAnswers, verdicts.get(x.id)?.state ?? "check", showAllRoutes) && studyCountryInScope(x.country, scopedDest(query, showAllRoutes))).length > 0 && (
            <div className="mx-auto mt-4 max-w-xl text-left">
              <p className="font-bold">{L("Closest routes to check officially (broad routes — NOT verified for this exact field):", "Qareebi routes jo officially check karein (broad routes — is exact field ke liye verified NAHI):")}</p>
              <ul className="mt-2 space-y-2">
                {closestBroadRoutes(activeField, live)
                  .filter((x) => !eligibilityHidesRoute(!!savedAnswers, verdicts.get(x.id)?.state ?? "check", showAllRoutes) && studyCountryInScope(x.country, scopedDest(query, showAllRoutes)))
                  .map((x) => (
                  <li key={x.id} className="rounded-2xl border border-[var(--border)] p-3.5 text-sm">
                    <span className="font-bold">{x.title}</span>
                    <span className={`mt-1.5 inline-block ${eligibilityBadgeClass(savedAnswers ? (verdicts.get(x.id)?.state ?? "check") : "check")}`}>{eligibilityBadge(savedAnswers ? (verdicts.get(x.id)?.state ?? "check") : "check", quadT(L))}</span>
                    <span className="block text-[var(--dim)]">{x.country} · {x.level} · {L("Broad subjects", "Broad subjects")}: {x.subjects.join(", ")}</span>
                    <DeadlineFeeBox facts={studyDeadlineFee(x)} L={L} compact className="mt-2" />
                    <a href={x.url} target="_blank" rel="noreferrer" className="mt-1 inline-flex items-center gap-1 font-bold underline decoration-[#a67c1f] decoration-2 underline-offset-2">
                      {L("Check exact programme on official site", "Exact programme official site par check karein")} <ExternalLink size={13} aria-hidden />
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {/* No hardcoded other-country link here: an empty France list
              must not end with a Hungary link (country mixing). Show
              all really shows every country's routes. */}
          <div className="mt-3 flex flex-wrap justify-center gap-2">
            <button type="button" aria-label={L("Show all routes — every country", "Saaray routes dikhayein — har mulk ke")} onClick={showEveryRoute}
              className="min-h-11 rounded-xl bg-[#1d4ed8] px-4 py-2.5 font-bold text-white dark:bg-[#a67c1f] dark:text-[#0b1220]">
              {L("Show all routes — every country", "Saaray routes dikhayein — har mulk ke")}
            </button>
          </div>
        </section>
      )}
      <CompareTray
        labels={compareLabels} message={compare.message}
        onRemove={(id) => compare.toggle(id, compareLabels.maxThree)} onClear={compare.clear}
        items={compare.ids.map((id) => STUDY.find((x) => x.id === id)).filter(Boolean).map((x) => {
          const s = x as StudyListing;
          return {
            id: s.id, title: displayTitle(s), subtitle: `${s.institution} · ${s.country} · ${s.level}`,
            url: s.url, source: `${s.source} · ${L("checked", "check")} ${s.lastChecked}`,
            deadline: effectiveDeadline(s), deadlineStatus: effectiveStatus(s), deadlineChipLabel: laterDeadlineOpen(s) ? s.laterDeadlineChipLabel : s.deadlineChipLabel, warning: displayWarning(s),
            deadlineText: studyDeadlineFee(s).deadline, applicationFee: studyDeadlineFee(s).applicationFee,
            rows: [
              { label: L("Country", "Mulk"), value: s.country },
              { label: L("Funding type", "Funding type"), value: `${FUNDING_LABELS[fundingKind(s)]}${fundingTags(s).length ? ` · ${fundingTags(s).join(", ")}` : ""}. ${s.funding}` },
              { label: L("Deadline / apply timing", "Deadline / apply timing"), value: `${studyDeadlineFee(s).deadline} ${displayDeadlineNote(s)}` },
              { label: L("Applying fee", "Applying fee"), value: studyDeadlineFee(s).applicationFee },
              { label: L("Tuition / total cost (not applying fee)", "Tuition / kul kharcha (applying fee nahi)"), value: tuitionText(s, L) },
              { label: L("IELTS / English", "IELTS / English"), value: `${requirementFor(s).ieltsAnswer} ${L("Minimum:", "Minimum:")} ${requirementFor(s).ieltsOverall}; ${L("each module:", "har module:")} ${requirementFor(s).ieltsEachModule}` },
              { label: L("Level / field", "Level / field"), value: `${s.level} · ${verifiedFields(s).length ? verifiedFields(s).join(", ") : `${s.subjects.join(", ")} (${L("broad subjects — check the official programme finder for your exact field", "broad subjects — exact field official programme finder par check karein")})`}` },
              { label: L("Eligibility", "Eligibility"), value: s.eligibility },
              { label: L("Your eligibility", "Aap ki eligibility"), value: `${eligibilityBadge(savedAnswers ? (verdicts.get(s.id)?.state ?? "check") : "check", quadT(L))}${savedAnswers && verdicts.get(s.id)?.notes.length ? ` — ${verdicts.get(s.id)!.notes.join(" ")}` : ""}` },
              { label: L("Government / Private", "Government / Private"), value: studySector(s) === "private" ? L("Private university", "Private university") : L("Government / public route", "Government / public route") },
              { label: L("Documents", "Documents"), value: requirementFor(s).documents.join("; ") },
            ],
          } satisfies CompareItem;
        })}
      />
    </div>
  );
}

/* ---------------- WORK door + CV builder ---------------- */
export function WorkDoor(props: { data: Dashboard | undefined; L: LFn; invalidate: () => void }) {
  const { L } = props;
  const profile = parseProfile(props.data?.profileJson);
  const [query, setQuery] = useState("");
  const [trade, setTrade] = useState("All trades");
  const [region, setRegion] = useState("All");
  const [sector, setSector] = useState("All");
  const [sponsorship, setSponsorship] = useState("All");
  const [relocation, setRelocation] = useState("All");
  const [jobSort, setJobSort] = useState("best");
  const [showAllChannels, setShowAllChannels] = useState(false);
  const showEveryChannel = () => {
    setShowAllChannels(true); setQuery(""); setTrade("All trades"); setRegion("All");
    setSector("All"); setSponsorship("All"); setRelocation("All");
  };
  const compare = useCompare();
  const compareLabels = defaultCompareLabels(L);
  const savedAnswers = useMemo(() => loadEligibilityAnswers("work"), []);
  const verdicts = useMemo(() => new Map(JOB_CHANNELS.map((j) => [j.id,
    workEligibility(j, savedAnswers ?? {}, quadT(L), { nationality: loadGlobalContext().nationality })])), [savedAnswers]); // eslint-disable-line react-hooks/exhaustive-deps
  const jobReasons = (j: (typeof JOB_CHANNELS)[number]): string[] => {
    const out: string[] = [];
    if (profile.trade && j.trades.some((t) => t.toLowerCase().includes(profile.trade.toLowerCase()) || profile.trade.toLowerCase().includes(t.toLowerCase())))
      out.push(L(`Your trade (${profile.trade}) is listed on this route.`, `Aap ka hunar (${profile.trade}) is route par likha hai.`));
    if (profile.countries && j.countries.some((c) => profile.countries.toLowerCase().includes(c.toLowerCase().split(" ")[0] ?? "")))
      out.push(L("A preferred country from your profile is on this route.", "Aap ke profile ka pasandeeda mulk is route par hai."));
    if (j.sponsorship && !j.sponsorship.toLowerCase().startsWith("not stated"))
      out.push(L("Visa sponsorship is stated in the verified text.", "Verified text mein visa sponsorship likhi hai."));
    if (relocationSignals(j).length > 0)
      out.push(L("Relocation help is mentioned in the verified text (see signals below).", "Verified text mein relocation madad ka zikr hai (neeche signals dekhein)."));
    if (out.length === 0) out.push(L("Verified official/employer route — check eligibility notes against your profile.", "Verified official/employer route hai — eligibility notes apne profile se match karein."));
    return out;
  };
  /* Work related-field expansion (27 Dec 2026): a chosen trade
     shows exact-work channels first, then related same-field
     channels labelled as such, then general "All trades"
     channels. Other families stay hidden. */
  const tradeTierOf = (j: (typeof JOB_CHANNELS)[number]) =>
    trade === "All trades" ? "exact" as const : jobMatchTier(j, [trade], workTradeFamily(trade));
  const filteredJobs = JOB_CHANNELS.filter((j) => {
    if (eligibilityHidesRoute(!!savedAnswers, verdicts.get(j.id)?.state ?? "check", showAllChannels)) return false;
    const q = query.trim().toLowerCase();
    return (!scopedDest(query, showAllChannels) || j.countries.includes(scopedDest(query, showAllChannels))) &&
      (!q || q.split(/\s+/).every((w) => `${j.title} ${j.countries.join(" ")} ${j.trades.join(" ")} ${j.employer ?? ""} ${j.skillLevel ?? ""}`.toLowerCase().includes(w))) &&
      tradeTierOf(j) !== "none" &&
      (sector === "All" || jobSector(j) === sector) &&
      (relocation === "All" || (relocation === "mentioned" ? relocationSignals(j).length > 0 : relocationSignals(j).length === 0)) &&
      (sponsorship === "All" || (sponsorship === "stated" ? !!j.sponsorship && !j.sponsorship.toLowerCase().startsWith("not stated") : !j.sponsorship || j.sponsorship.toLowerCase().includes("not stated") || j.sponsorship.toLowerCase().includes("only where"))) &&
      (region === "All" || j.region === region || j.region === "Global");
  });
  const tierRank = (j: (typeof JOB_CHANNELS)[number]) =>
    tradeTierOf(j) === "exact" ? 0 : tradeTierOf(j) === "related" ? 1 : 2;
  const list = [...filteredJobs].sort((a, b) => {
    if (trade !== "All trades" && tierRank(a) !== tierRank(b)) return tierRank(a) - tierRank(b);
    if (jobSort === "best") return jobReasons(b).length - jobReasons(a).length || a.title.localeCompare(b.title);
    if (jobSort === "country") return (a.countries[0] ?? "").localeCompare(b.countries[0] ?? "");
    return 0;
  });
  return (
    <div className="mt-5 space-y-4">
      <section className="rounded-3xl bg-[#1d4ed8] p-5 text-white shadow-lg sm:p-6">
        <h2 className="flex items-center gap-2 text-2xl font-extrabold"><Briefcase className="text-[#d9b45c]" aria-hidden /> {L("Work — government + private jobs, verified sources only", "Work — government + private jobs, sirf verified sources")}</h2>
        <StructuredText force className="mt-2 leading-relaxed text-white/85" text={L(`${JOB_CHANNELS.length} verified job routes (${JOB_CHANNELS.filter((j) => jobSector(j) === "government").length} government/official, ${JOB_CHANNELS.filter((j) => jobSector(j) === "private").length} private employer routes). Live demands change daily, so we link you to the live official/employer list instead of copying stale jobs. Never pay anyone for a job. For Pakistan foreign jobs verify the BEOE licence and Permission Number; for other countries verify your own official labour/emigration authority. We have no link with any employer or agency, we place nobody, and we never charge workers.`,
             "Live demands neeche official BEOE/OEC/EURES lists par hain — roz badalti hain, is liye purani jobs copy karne ke bajaye live official list ka link diya hai. Work channels roz re-check hotay hain aur 7 din unchecked hon to chhup jatay hain. Kisi employer ya agency se hamara koi link nahi, hum kisi ko job par nahi lagwatay, aur hum kisi se kabhi koi paisa nahi lete.")} />
        {profile.trade && <p className="mt-2 rounded-xl bg-white/10 p-3 text-sm">{L("Your trade", "Aap ka hunar")}: <strong>{profile.trade}</strong>{profile.experience ? ` · ${profile.experience} ${L("years experience", "saal tajurba")}` : ""}</p>}
      </section>

      {(!query.trim() || showAllChannels) && <ShowAllScopeBanner L={L} dest={selectedDest()} showAll={showAllChannels}
        count={list.length} total={JOB_CHANNELS.length}
        nounEn="job routes" nounUr="job routes"
        showAllLabelEn="Show all channels — every country" showAllLabelUr="Saaray channels dikhayein — har mulk ke"
        onShowAll={showEveryChannel} onShowDestOnly={() => setShowAllChannels(false)} />}

      <section className={card} aria-label={L("Job ka poora rasta — 7 steps", "Job ka poora rasta — 7 steps")}>
        <h3 className="text-lg font-extrabold">{L("Job ka poora rasta — 7 asaan steps (software har step par batata hai)", "Job ka poora rasta — 7 asaan steps (software har step par batata hai)")}</h3>
        <ol className="mt-3 space-y-2.5">
          {([
            ["1 · Apna kaam choose karein", "Electrician, Driver, Chef… ek ya zyada tick karein. Software sirf wohi legal job channels dikhata hai jo aap ke kaam se match karte hain."],
            ["2 · Eligibility check", "Qualification, language, job offer, medical, skills test — software batata hai kya chahiye, aap sirf apne baaray mein jawab dein. Jo route eligible nahi, woh chhup jata hai."],
            ["3 · Official job list kholein", "Har card par official/employer link hai (BEOE, OEC, EURES waghera). Live demand wahi hai — purani copy nahi."],
            ["4 · Licence / scam check", "Pakistan se hain to BEOE licence + Permission Number verify karein. Job ke paisay mangne wala dhoka hai — kabhi na dein."],
            ["5 · CV tayyar karein", "Neeche CV builder hai — sachay skills likhein, software saaf CV banata hai. Passport/bank number CV par kabhi nahi."],
            ["6 · Khud apply karein official link par", "Apna account, apna email. Fees/deadline/documents software card par batata hai; exact fee official site par verify karein."],
            ["7 · Tracker + alerts", "Application save karein, deadline alerts on karein — software yaad dilata rahega."],
          ] as [string, string][]).map(([h, b]) => (
            <li key={h} className="rounded-2xl bg-[var(--surface2)] p-3.5">
              <strong className="block">{h}</strong>
              <span className="text-sm leading-relaxed text-[var(--dim)]">{b}</span>
            </li>
          ))}
        </ol>
        <p className="mt-3 text-sm font-semibold text-[var(--amber)]">{L("Visit visa par kaam karna zyada tar mulkon mein illegal hai. Hum job nahi lagwatay, paisa nahi lete — sirf official rasta dikhate hain.", "Visit visa par kaam karna zyada tar mulkon mein illegal hai. Hum job nahi lagwatay, paisa nahi lete — sirf official rasta dikhate hain.")}</p>
      </section>

      <section className={card}>
        <div className="relative">
          <Search size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--dim)]" aria-hidden />
          <input aria-label="Search jobs by trade or country" value={query} onChange={(e) => setQuery(e.target.value)}
            placeholder={L("Search trade or country… e.g. Plumber Saudi", "Trade ya mulk search karein… masalan Plumber Saudi")}
            className={`${inputCls} pl-10`} />
        </div>
        <div className="mt-2"><VoiceSearchButton L={L} onText={setQuery} /></div>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <select aria-label="Filter by trade" className={inputCls} value={trade} onChange={(e) => setTrade(e.target.value)}>
            {TRADES.map((t) => <option key={t}>{t}</option>)}
          </select>
          <select aria-label="Filter by job region" className={inputCls} value={region} onChange={(e) => setRegion(e.target.value)}>
            <option value="All">{L("All regions", "Sab regions")}</option>
            <option value="Gulf">Gulf</option><option value="Europe">Europe</option><option value="Asia">Asia</option>
            <option value="North America">North America</option><option value="Oceania">Oceania</option><option value="Global">Global</option>
          </select>
          <select aria-label="Filter by government or private job" className={inputCls} value={sector} onChange={(e) => setSector(e.target.value)}>
            <option value="All">{L("Government + Private (Both)", "Government + Private (Dono)")}</option>
            <option value="government">{L("Government / official route only", "Sirf Government / official route")}</option>
            <option value="private">{L("Private job only", "Sirf Private job")}</option>
          </select>
          <select aria-label="Filter by visa sponsorship" className={inputCls} value={sponsorship} onChange={(e) => setSponsorship(e.target.value)}>
            <option value="All">{L("Sponsorship: all", "Sponsorship: sab")}</option>
            <option value="stated">{L("Sponsorship clearly stated", "Sponsorship saaf likhi hai")}</option>
            <option value="check">{L("Sponsorship not stated / check posting", "Sponsorship nahi likhi / posting check karein")}</option>
          </select>
          <select aria-label="Filter by relocation package" className={inputCls} value={relocation} onChange={(e) => setRelocation(e.target.value)}>
            <option value="All">{L("Relocation package: all", "Relocation package: sab")}</option>
            <option value="mentioned">{L("Relocation help mentioned", "Relocation madad ka zikr hai")}</option>
            <option value="not-stated">{L("Relocation not stated", "Relocation nahi likha")}</option>
          </select>
          <select aria-label="Sort jobs" className={inputCls} value={jobSort} onChange={(e) => setJobSort(e.target.value)}>
            <option value="best">{L("Best match for me (reasons, no success %)", "Best match mere liye (wajah, success % nahi)")}</option>
            <option value="country">{L("Country A–Z", "Mulk A–Z")}</option>
            <option value="listed">{L("As listed", "Jaisay listed hain")}</option>
          </select>
        </div>
        <FilterChips
          count={list.length}
          countLabel={L("verified job routes shown", "verified job routes dikh rahe hain")}
          clearLabel={L("Clear all filters", "Saaray filters clear karein")}
          onClearAll={showEveryChannel}
          chips={[
            ...(showAllChannels ? [{ label: L("All countries — every channel", "Saaray mulk — har channel"), onRemove: () => setShowAllChannels(false) }] : []),
            ...(query.trim() ? [{ label: `${L("Search", "Search")}: ${query.trim()}`, onRemove: () => setQuery("") }] : []),
            ...(trade !== "All trades" ? [{ label: trade, onRemove: () => setTrade("All trades") }] : []),
            ...(region !== "All" ? [{ label: region, onRemove: () => setRegion("All") }] : []),
            ...(sector !== "All" ? [{ label: sector === "private" ? L("Private job", "Private job") : L("Government / official", "Government / official"), onRemove: () => setSector("All") }] : []),
            ...(sponsorship !== "All" ? [{ label: sponsorship === "stated" ? L("Sponsorship stated", "Sponsorship likhi hai") : L("Sponsorship check", "Sponsorship check"), onRemove: () => setSponsorship("All") }] : []),
            ...(relocation !== "All" ? [{ label: relocation === "mentioned" ? L("Relocation mentioned", "Relocation ka zikr hai") : L("Relocation not stated", "Relocation nahi likha"), onRemove: () => setRelocation("All") }] : []),
          ]}
        />
      </section>

      <div className="rounded-2xl bg-[var(--surface2)] p-4 text-base" role="status">
        <StructuredText force text={showAllChannels && savedAnswers ? showAllEligibilityBanner(quadT(L)) : eligibilityBanner(!!savedAnswers, quadT(L))} />
      </div>
      {list.map((j) => (
        <article key={j.id} className={card}>
          <h3 className="text-lg font-extrabold leading-snug">{j.title}</h3>
          <ListingWarning warning={j.warning} className="mt-3 text-base" />
          <span className={`mt-2 inline-block ${eligibilityBadgeClass(savedAnswers ? (verdicts.get(j.id)?.state ?? "check") : "check")}`}>{eligibilityBadge(savedAnswers ? (verdicts.get(j.id)?.state ?? "check") : "check", quadT(L))}</span>
          {trade !== "All trades" && (
            <span className="ml-1.5 mt-2 inline-block rounded-full bg-[#1d4ed8]/10 px-3 py-1.5 text-xs font-extrabold text-[#1d4ed8] dark:text-[#93c5fd]">
              {(j.id === "belgium-single-permit" || j.id === "austria-rwr-blue-card" || j.id === "sweden-work-permit" || j.id === "france-talent-work" || j.id === "spain-highly-qualified" || j.id === "spain-digital-nomad" || j.id === "italy-work" || j.id === "portugal-work" || j.id === "czechia-work" || j.id === "greece-work" || j.id === "malta-work" || j.id === "hungary-work" || j.id === "romania-work-visa" || j.id === "croatia-work-permit" || j.id === "lithuania-work" || j.id === "bulgaria-work" || j.id === "estonia-work" || j.id === "slovakia-work" || j.id === "cyprus-work" || j.id === "latvia-work" || j.id === "slovenia-work")
                ? L("Check if you qualify — dedicated route, not every trade", "Check karein qualify karte hain ya nahi — dedicated route, har trade nahi")
                : tradeTierOf(j) === "exact"
                  ? L("Exact work", "Exact kaam")
                  : tradeTierOf(j) === "related"
                    ? L("Related same-field job", "Related same-field job")
                    : L("General channel — check exact advert", "General channel — exact advert check karein")}
            </span>
          )}
          {savedAnswers && (verdicts.get(j.id)?.notes.length ?? 0) > 0 && (
            <ul className="mt-2 list-disc space-y-1 rounded-2xl bg-[var(--surface2)] p-3.5 pl-8 text-sm leading-relaxed">
              {verdicts.get(j.id)!.notes.slice(0, 4).map((n) => <li key={n}>{n}</li>)}
            </ul>
          )}
          <StructuredText text={`${j.source}. ${L("Countries", "Mulk")}: ${j.countries.join(", ")}${j.employer ? `. ${L("Employer", "Employer")}: ${j.employer}` : ""}`} heading={L("Source", "Source")} className="mt-2 text-sm text-[var(--dim)]" />
          <div className="mt-2 flex flex-wrap gap-1.5">
            <button type="button" aria-label={`Filter by ${jobSector(j)} job`} onClick={() => setSector(jobSector(j))} className="min-h-11 max-w-full whitespace-normal break-words rounded-full bg-[#1d4ed8] px-3 py-2 text-left text-xs font-extrabold leading-snug text-white dark:bg-[#a67c1f] dark:text-[#0b1220]">{jobSector(j) === "private" ? L("PRIVATE JOB", "PRIVATE JOB") : L("GOVERNMENT / OFFICIAL ROUTE", "GOVERNMENT / OFFICIAL ROUTE")}</button>
            {j.skillLevel && <span className="inline-flex min-h-11 items-center rounded-full bg-[var(--surface2)] px-3 py-2 text-xs font-extrabold">{j.skillLevel}</span>}
            {j.countries.slice(0, 3).map((c) => <button key={c} type="button" aria-label={`Search jobs in ${c}`} onClick={() => setQuery(c)} className="min-h-11 rounded-full bg-[var(--surface2)] px-3 py-2 text-xs font-extrabold">{c}</button>)}
            {j.trades.slice(0, 8).map((t) => <button key={t} type="button" aria-label={`Filter by trade ${t}`} onClick={() => setTrade(TRADES.includes(t) ? t : "All trades")} className="min-h-11 rounded-full bg-[var(--surface2)] px-3 py-2 text-xs font-extrabold">{t}</button>)}
          </div>
          <dl className="mt-3 space-y-3 rounded-2xl bg-[var(--surface2)] p-4">
            <FactRow label={L("Salary / pay", "Salary / pay")} text={j.salaryNote} />
            <FactRow label={L("Who can apply", "Kaun apply kar sakta hai")} text={j.whoCanApply} />
            <FactRow label={L("Visa / work permit", "Visa / work permit")} text={j.visaRoute} />
            <FactRow label={L("Sponsorship", "Sponsorship")} text={j.sponsorship} strong />
            <FactRow label={L("Applying fee", "Applying fee")} text={jobDeadlineFee(j).applicationFee} strong />
            <FactRow label={L("Documents needed", "Documents chahiye")} text={j.documents} />
            <FactRow label={L("Deadline / apply timing", "Deadline / apply timing")} text={jobDeadlineFee(j).deadline} strong />
            <FactRow label={L("Next step", "Agla qadam")} text={j.how[0] ?? ""} />
          </dl>
          <div className="mt-3 rounded-2xl bg-[#15803d]/5 p-3.5">
            <p className="text-sm font-bold text-[var(--teal)]">{L("Why this may fit you", "Yeh aap ke liye kyun theek ho sakta hai")}</p>
            <ul className="mt-1 space-y-1 text-sm leading-relaxed">
              {jobReasons(j).map((r) => <li key={r} className="flex gap-1.5"><CheckCircle2 size={15} className="mt-0.5 shrink-0 text-[var(--teal)]" aria-hidden />{r}</li>)}
            </ul>
          </div>
          <RelocationSignals job={j} L={L} />
          <RequiredTestsBlock tests={jobRequiredTests(j, loadGlobalContext().nationality)} t={quadT(L)} />
          <ol className="mt-3 list-decimal space-y-1.5 pl-5 text-sm leading-relaxed">
            {j.how.map((h) => <li key={h}>{h}</li>)}
          </ol>
          <div className="mt-3 flex items-start gap-2 rounded-2xl bg-[#b3261e]/5 p-3.5 text-sm">
            <ShieldAlert size={16} className="mt-0.5 shrink-0 text-[var(--red)]" aria-hidden />
            <StructuredText text={j.scamCheck} heading={L("Scam check", "Scam check")} className="min-w-0 flex-1" />
          </div>
          <details className="mt-3 rounded-2xl border border-[var(--border)] p-3.5">
            <summary className="min-h-11 cursor-pointer font-extrabold">{L("Kharcha — har cheez alag line mein (software batata hai)", "Kharcha — har cheez alag line mein (software batata hai)")}</summary>
            <ul className="mt-2 space-y-1.5 text-sm leading-relaxed">
              <li><strong>{L("Tankhwah (salary):", "Tankhwah (salary):")}</strong> {j.salaryNote} <span className="text-[var(--dim)]">({L("checked", "check")} {j.lastChecked} — exact salary offer letter/contract mein hogi)</span></li>
              <li><strong>{L("Visa / work permit fee:", "Visa / work permit fee:")}</strong> {jobDeadlineFee(j).applicationFee}</li>
              <li><strong>{L("Tests:", "Tests:")}</strong> {L("Oopar Required Tests mein software ne bata diye hain — jo lazmi hai wohi karein, test centre ki official fee wahi check karein.", "Oopar Required Tests mein software ne bata diye hain — jo lazmi hai wohi karein, test centre ki official fee wahi check karein.")}</li>
              <li><strong>{L("Medical:", "Medical:")}</strong> {j.countries.some((c) => /saudi|qatar|uae|emirates|kuwait|oman|bahrain/i.test(c)) ? L("Gulf ke liye Wafid/GAMCA approved centre se medical lazmi hota hai — centre ki official fee receipt ke saath dein, agent ko cash nahi.", "Gulf ke liye Wafid/GAMCA approved centre se medical lazmi hota hai — centre ki official fee receipt ke saath dein, agent ko cash nahi.") : L("Medical jahan official listing kahe — approved centre se, receipt ke saath.", "Medical jahan official listing kahe — approved centre se, receipt ke saath.")}</li>
              <li><strong>{L("Documents:", "Documents:")}</strong> {j.documents ?? L("Passport, CV, certificates, experience letter — attestation jahan official list kahe, sirf government/authorised charges.", "Passport, CV, certificates, experience letter — attestation jahan official list kahe, sirf government/authorised charges.")}</li>
              <li><strong>{L("Ticket:", "Ticket:")}</strong> {j.countries.some((c) => /saudi/i.test(c)) ? L("Pakistan–Saudi return flight andaza Rs 1,10,000–2,20,000 (ESTIMATE, fare guide updated 24 Dec 2026, checked 27 Dec 2026). Employer ticket deta hai ya nahi, contract mein likha confirm karein.", "Pakistan–Saudi return flight andaza Rs 1,10,000–2,20,000 (ESTIMATE, fare guide updated 24 Dec 2026, checked 27 Dec 2026). Employer ticket deta hai ya nahi, contract mein likha confirm karein.") : L("Ticket employer deta hai ya khud lena hai — contract mein likha confirm karein. Khud lena ho to airline ki official site par date ke hisab se check karein, agent se ticket mat lein.", "Ticket employer deta hai ya khud lena hai — contract mein likha confirm karein. Khud lena ho to airline ki official site par date ke hisab se check karein, agent se ticket mat lein.")}</li>
              <li className="font-bold text-[var(--red)]">{L("Agent extra: job ke liye koi paisa lazmi nahi. Jo job/visa ki guarantee ke paisay mangay, woh dhoka hai. Pakistan se hain to BEOE licence + Permission Number verify karein; visa ke baad Protector registration lazmi hai.", "Agent extra: job ke liye koi paisa lazmi nahi. Jo job/visa ki guarantee ke paisay mangay, woh dhoka hai. Pakistan se hain to BEOE licence + Permission Number verify karein; visa ke baad Protector registration lazmi hai.")}</li>
            </ul>
          </details>
          <details className="mt-3 rounded-2xl border border-[var(--border)] p-3.5">
            <summary className="min-h-11 cursor-pointer font-extrabold">{L("Is job ko approach kaisay karein — step by step", "Is job ko approach kaisay karein — step by step")}</summary>
            <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-sm leading-relaxed">
              <li>{L("CV tayyar karein: sachay skills, experience, certificates. Neeche CV builder hai. Passport/bank number CV par kabhi nahi.", "CV tayyar karein: sachay skills, experience, certificates. Neeche CV builder hai. Passport/bank number CV par kabhi nahi.")}</li>
              <li>{L("Official link kholein (neeche button) — apna account, apna email. Agent ka account/email kabhi use na karein.", "Official link kholein (neeche button) — apna account, apna email. Agent ka account/email kabhi use na karein.")}</li>
              <li>{L("Email/cover note apne alfaaz mein likhein: kaun hain, kya kaam aata hai, kitna experience, is job se kyun match. Jaali experience kabhi na likhein.", "Email/cover note apne alfaaz mein likhein: kaun hain, kya kaam aata hai, kitna experience, is job se kyun match. Jaali experience kabhi na likhein.")}</li>
              <li>{L("Interview tayyari: apne kaam ke 5 sawal khud se poochein, salary/duty hours/overtime/chhutti contract mein likha confirm karein. Video call par passport/OTP kabhi na dein.", "Interview tayyari: apne kaam ke 5 sawal khud se poochein, salary/duty hours/overtime/chhutti contract mein likha confirm karein. Video call par passport/OTP kabhi na dein.")}</li>
              <li>{L("Documents ready rakhein (oopar list) — File Builder mein checklist banayein, asal documents apne paas rakhein.", "Documents ready rakhein (oopar list) — File Builder mein checklist banayein, asal documents apne paas rakhein.")}</li>
              <li>{L("Save karein + deadline alerts on karein taake follow-up yaad rahe. Jawab na aye to 10–14 din baad ek polite follow-up, spam nahi.", "Save karein + deadline alerts on karein taake follow-up yaad rahe. Jawab na aye to 10–14 din baad ek polite follow-up, spam nahi.")}</li>
            </ol>
            <button type="button" aria-label={`Copy job email draft for ${j.title}`}
              onClick={() => { void navigator.clipboard?.writeText(`Subject: Application for ${j.title} — [your name]

Assalam-o-Alaikum / Hello,
My name is [your full name] from [city, country]. I have [X years] experience in [your trade/work]. My skills are: [3-4 real skills].
I am applying through your official listing. My CV and certificates are attached.
Please let me know the next step. Thank you.
[Your name] · [phone] · [email]`); }}
              className="mt-2 min-h-11 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-4 py-2.5 font-extrabold">
              {L("Email draft copy karein (apne alfaaz mein badlein)", "Email draft copy karein (apne alfaaz mein badlein)")}
            </button>
          </details>
          <StepByStepLinks steps={jobStepLinks(j)} L={L} className="mt-3" />
          <DeadlineFeeBox facts={jobDeadlineFee(j)} L={L} className="mt-3" />
          <div className="mt-3 flex flex-wrap gap-2">
            <a href={j.url} target="_blank" rel="noreferrer" className="flex min-h-11 min-w-[min(100%,17rem)] flex-1 flex-wrap items-center justify-center gap-2 rounded-xl text-center leading-snug bg-[#1d4ed8] px-4 py-3 font-bold text-white dark:bg-[#a67c1f] dark:text-[#0b1220]">
              {jobSector(j) === "private" ? L("Apply on employer site", "Employer site par apply karein") : L("Open official job list", "Official job list kholein")} · <bdi dir="ltr">{domainOf(j.url)}</bdi> <ExternalLink size={16} aria-hidden />
            </a>
            <SaveButton data={props.data} kind="work" refId={j.id} title={j.title} deadline={null} L={L} invalidate={props.invalidate} />
            <CompareButton active={compare.ids.includes(j.id)} title={j.title} labels={compareLabels}
              onToggle={() => compare.toggle(j.id, compareLabels.maxThree)} />
          </div>
          <FreshnessLine lastChecked={j.lastChecked} L={L} />
        </article>
      ))}
      {list.length === 0 && (
        <section className={`${card} text-center`} aria-label="No job channel found">
          <p className="font-bold">{L("No official channel matches these filters.", "In filters par koi official channel nahi mila.")}</p>
          <p className="mx-auto mt-2 max-w-xl text-sm leading-relaxed text-[var(--dim)]">
            {L("This does not mean no jobs exist — live demands change daily on the official lists. Tap show all to see every country's channels. Never pay anyone for a job.", "Is ka matlab yeh nahi ke jobs nahi hain — live demands official lists par roz badalti hain. Har mulk ke channels dekhne ke liye show all dabayein. Job ke liye kisi ko kabhi paisa na dein.")}
          </p>
          <div className="mt-3 flex flex-wrap justify-center gap-2">
            <button type="button" aria-label={L("Show all channels — every country", "Saaray channels dikhayein — har mulk ke")} onClick={showEveryChannel}
              className="min-h-11 rounded-xl bg-[#1d4ed8] px-4 py-2.5 font-bold text-white dark:bg-[#a67c1f] dark:text-[#0b1220]">
              {L("Show all channels — every country", "Saaray channels dikhayein — har mulk ke")}
            </button>
          </div>
        </section>
      )}
      <CompareTray
        labels={compareLabels} message={compare.message}
        onRemove={(id) => compare.toggle(id, compareLabels.maxThree)} onClear={compare.clear}
        items={compare.ids.map((id) => JOB_CHANNELS.find((x) => x.id === id)).filter(Boolean).map((x) => {
          const j = x as (typeof JOB_CHANNELS)[number];
          return {
            id: j.id, title: j.title, subtitle: `${j.source} · ${j.countries.join(", ")}`,
            url: j.url, source: `${j.source} · ${L("checked", "check")} ${j.lastChecked}`,
            deadline: null, deadlineChipLabel: j.timelineLabel, warning: j.warning,
            deadlineText: jobDeadlineFee(j).deadline, applicationFee: jobDeadlineFee(j).applicationFee,
            rows: [
              { label: L("Country", "Mulk"), value: j.countries.join(", ") },
              { label: L("Government / Private", "Government / Private"), value: jobSector(j) === "private" ? `${L("Private job", "Private job")}${j.employer ? ` — ${j.employer}` : ""}` : L("Government / official route", "Government / official route") },
              { label: L("Salary (paid to you, not a fee)", "Salary (aap ko milti hai, fee nahi)"), value: j.salaryNote },
              { label: L("Deadline / apply timing", "Deadline / apply timing"), value: jobDeadlineFee(j).deadline },
              { label: L("Applying fee", "Applying fee"), value: jobDeadlineFee(j).applicationFee },
              { label: L("Eligibility / visa / sponsorship", "Eligibility / visa / sponsorship"), value: `${j.whoCanApply ?? ""} ${j.visaRoute ?? ""} ${j.sponsorship ?? ""} ${L("Trades", "Trades")}: ${j.trades.join(", ")}.` },
              { label: L("Documents", "Documents"), value: j.documents ?? L("Check the official listing.", "Official listing check karein.") },
              { label: L("Relocation package", "Relocation package"), value: relocationSignals(j).length ? relocationSignals(j).map((x) => L(x.en, x.ur)).join("; ") : L("Not stated in the verified route text — not promised; confirm in writing with the employer/official posting.", "Verified route text mein nahi likha — promise nahi hai; employer/official posting se likha confirm karein.") },
              { label: L("Language", "Zuban"), value: L("Check the official listing/programme — e.g. EPS Korea needs Korean (EPS-TOPIK), Chancenkarte needs German A1 or English B2.", "Official listing/programme check karein — masalan EPS Korea ke liye Korean (EPS-TOPIK), Chancenkarte ke liye German A1 ya English B2 chahiye.") },
              { label: L("Funding / fees", "Funding / fees"), value: L("Nobody may charge you for a job. Government fees only by official challan/receipt where the official process states them.", "Job ke liye koi aap se paisa nahi le sakta. Government fees sirf official challan/receipt se, jahan official process likhta hai.") },
              { label: L("Scam check", "Scam check"), value: j.scamCheck },
            ],
          } satisfies CompareItem;
        })}
      />

      <CountryGuideSummary L={L} />

      <section className={card}>
        <h3 className="flex items-center gap-2 text-xl font-bold"><ShieldCheck className="text-[var(--teal)]" aria-hidden /> {L("Protector process — step by step", "Protector process — step by step")}</h3>
        <ol className="mt-3 space-y-3">
          {PROTECTOR_STEPS.map((s) => (
            <li key={s.title} className="border-l-2 border-[#a67c1f]/50 pl-4">
              <p className="font-bold">{L(s.titleEn, s.title)}</p>
              <p className="text-sm leading-relaxed text-[var(--dim)]">{L(s.detailEn, s.detail)}</p>
            </li>
          ))}
        </ol>
        <DeadlineFeeBox L={L} className="mt-4" facts={feeRouteDeadlineFee(FEE_ROUTES.find((r) => r.id === "gulf-work")!)} />
        <a href="https://beoe.gov.pk/how-to-get-emigrants-protection" target="_blank" rel="noreferrer"
          className="mt-4 flex items-center justify-center gap-2 rounded-xl bg-[#1d4ed8] px-4 py-3 font-bold text-white dark:bg-[#a67c1f] dark:text-[#0b1220]">
          {L("BEOE: How to get Emigrant's Protection (official)", "BEOE: Protector kaisay lein (official)")} <ExternalLink size={16} aria-hidden />
        </a>
      </section>

      <CvBuilder data={props.data} L={L} invalidate={props.invalidate} />
    </div>
  );
}


/* ---------------- VISIT door ---------------- */
export function VisitDoor(props: { data: Dashboard | undefined; L: LFn; invalidate: () => void }) {
  const { L } = props;
  const [query, setQuery] = useState("");
  const [type, setType] = useState("All");
  const [showAllGuides, setShowAllGuides] = useState(false);
  const showEveryGuide = () => { setShowAllGuides(true); setQuery(""); setType("All"); };
  const compare = useCompare();
  const compareLabels = defaultCompareLabels(L);
  const savedAnswers = useMemo(() => loadEligibilityAnswers("visit"), []);
  const verdict = visitEligibility(savedAnswers ?? {}, quadT(L));
  const list = eligibilityHidesRoute(!!savedAnswers, verdict.state, showAllGuides) ? [] : GUIDES.filter((g) => {
    const q = query.trim().toLowerCase();
    const hay = `${g.destination} ${g.authority} ${g.formName} ${g.whereApply} ${g.feeNote} ${g.timeNote} ${g.special.join(" ")}`.toLowerCase();
    const matchesType = type === "All" || (type === "Schengen" ? g.schengen : !g.schengen);
    return matchesType && (!scopedDest(query, showAllGuides) || g.destination === scopedDest(query, showAllGuides)) && (!q || q.split(/\s+/).every((w) => hay.includes(w)));
  });
  return (
    <div className="mt-5 space-y-4">
      <section className="rounded-3xl bg-[#1d4ed8] p-5 text-white shadow-lg sm:p-6">
        <h2 className="flex items-center gap-2 text-2xl font-extrabold"><Plane className="text-[#d9b45c]" aria-hidden /> {L("Visit — official routes, fees and documents", "Visit — official routes, fees aur documents")}</h2>
        <p className="mt-2 leading-relaxed text-white/85">
          {L(`${GUIDES.length} visit country guides with the official authority, form, where to apply, fee note, processing-time note and official apply links with full domains. A visit visa never allows work. Nobody can guarantee a visa — the embassy/authority decides. Apply and pay only on the official site; never pay an agent for a guaranteed visa.`,
             `${GUIDES.length} visit country guides official authority, form, apply kahan karna hai, fee note, processing-time note aur full domain ke saath official apply links ke saath. Visit visa par kaam kabhi allowed nahi. Visa ki guarantee koi nahi de sakta — faisla embassy/authority ka hota hai. Apply aur payment sirf official site par karein; guaranteed visa ke naam par agent ko paisay kabhi na dein.`)}
        </p>
      </section>
      {(!query.trim() || showAllGuides) && <ShowAllScopeBanner L={L} dest={selectedDest()} showAll={showAllGuides}
        count={list.length} total={GUIDES.length}
        nounEn="visit guides" nounUr="visit guides"
        showAllLabelEn="Show all visit guides — every country" showAllLabelUr="Saaray visit guides dikhayein — har mulk ke"
        onShowAll={showEveryGuide} onShowDestOnly={() => setShowAllGuides(false)} />}
      <section className={card} aria-label={L("Visit visa ka poora rasta", "Visit visa ka poora rasta")}>
        <h3 className="text-lg font-extrabold">{L("Pehle ye samjhein — visa chahiye ya nahi? (software batata hai)", "Pehle ye samjhein — visa chahiye ya nahi? (software batata hai)")}</h3>
        <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
          {([
            ["1 · Visa-free", "Pehle visa nahi chahiye — passport le kar jayein, entry officer phir bhi sawal kar sakta hai. Pakistan passport par masalan Rwanda, Barbados, Dominica, Haiti, Vanuatu (Henley list, checked 27 Dec 2026)."],
            ["2 · Visa on Arrival", "Wahan pohanch kar visa milta hai, fee wahi official counter par. Pakistan passport par masalan Maldives (free 30 din), Nepal (saal ka pehla 30 din free), Cambodia. Qatar 30 din VOA hotel booking shart ke saath bataya gaya hai — official confirm karein."],
            ["3 · eVisa / ETA (online pehle)", "Ghar baithay official website par apply, approval pehle aata hai. Pakistan passport par masalan Malaysia, Thailand, UAE, Türkiye, Azerbaijan (ASAN, takreeban 3 working days), Kenya/Sri Lanka ETA. Sirf official .gov website — agent ki site nahi."],
            ["4 · Embassy visa (pehle approval)", "Schengen, UK, USA, Canada jaisay mulk: form + documents + appointment/biometrics + interview kabhi kabhi. Fee: Schengen €90 (Rs 26,541), UK visitor £135 (Rs 47,582), USA B1/B2 US$185 (Rs 51,080) — software rate checked 27 Dec 2026, fee wapas nahi milti refusal par bhi."],
          ] as [string, string][]).map(([h, b]) => (
            <article key={h} className="rounded-2xl bg-[var(--surface2)] p-3.5">
              <strong className="block">{h}</strong>
              <span className="text-sm leading-relaxed text-[var(--dim)]">{b}</span>
            </article>
          ))}
        </div>
        <StructuredText force className="mt-3 text-sm leading-relaxed text-[var(--dim)]" text={L("Pakistan passport: Henley Passport Index ke mutabiq 29 destinations bina pehle traditional visa ke (11 visa-free + 15 visa on arrival + 3 ETA), checked 27 Dec 2026. Lists badalti rehti hain — safar se pehle destination ki official immigration site par lazmi confirm karein. Visa-free/VOA entry ki guarantee nahi hoti.",
             "Pakistan passport: Henley Passport Index ke mutabiq 29 destinations bina pehle traditional visa ke (11 visa-free + 15 visa on arrival + 3 ETA), checked 27 Dec 2026. Lists badalti rehti hain — safar se pehle destination ki official immigration site par lazmi confirm karein. Visa-free/VOA entry ki guarantee nahi hoti.")} />
        <ol className="mt-3 list-decimal space-y-1.5 pl-5 text-sm leading-relaxed">
          <li>{L("Mulk choose karein neeche — software official route, fee, time aur documents batata hai.", "Mulk choose karein neeche — software official route, fee, time aur documents batata hai.")}</li>
          <li>{L("Bank statement pehle banayein: 3–6 mahinay ki asli, regular income wali statement. Achanak bari rakam daalna refusal ki sab se bari wajah hai — udhaar dikhana kabhi nahi.", "Bank statement pehle banayein: 3–6 mahinay ki asli, regular income wali statement. Achanak bari rakam daalna refusal ki sab se bari wajah hai — udhaar dikhana kabhi nahi.")}</li>
          <li>{L("Travel plan saaf rakhein: dates, hotel/invitation, wapsi ka plan, ghar se ties (job/business/study/family). Jaali booking kabhi nahi.", "Travel plan saaf rakhein: dates, hotel/invitation, wapsi ka plan, ghar se ties (job/business/study/family). Jaali booking kabhi nahi.")}</li>
          <li>{L("Official site par khud apply karein, appointment/biometrics khud dein, fee sirf official challan/portal se.", "Official site par khud apply karein, appointment/biometrics khud dein, fee sirf official challan/portal se.")}</li>
          <li>{L("Save karein + alerts on karein — tracker mein dates yaad rahen gi. Family/group: har banday ka alag form aur fee, bachon ka bhi.", "Save karein + alerts on karein — tracker mein dates yaad rahen gi. Family/group: har banday ka alag form aur fee, bachon ka bhi.")}</li>
        </ol>
      </section>
      <section className={card}>
        <div className="relative">
          <Search size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--dim)]" aria-hidden />
          <input aria-label="Search visit countries" value={query} onChange={(e) => setQuery(e.target.value)}
            placeholder={L("Search country… e.g. Thailand, UK, Schengen", "Mulk search karein… masalan Thailand, UK, Schengen")}
            className={`${inputCls} pl-10`} />
        </div>
        <div className="mt-2"><VoiceSearchButton L={L} onText={setQuery} /></div>
        <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label={L("Filter visit type", "Visit type filter karein")}>
          {([["All", L("All visit routes", "Sab visit routes")], ["Schengen", "Schengen"], ["Other", L("Other countries", "Doosray mulk")]] as const).map(([id, label]) => (
            <button key={id} type="button" aria-pressed={type === id} onClick={() => setType(id)}
              className={`min-h-11 rounded-full px-4 py-2.5 font-extrabold ${type === id ? "bg-[#d9b45c] text-[#1d4ed8]" : "border border-[var(--border)]"}`}>{label}</button>
          ))}
        </div>
        <FilterChips count={list.length} countLabel={L("visit guides shown", "visit guides dikh rahe hain")}
          clearLabel={L("Clear all filters", "Saaray filters clear karein")}
          onClearAll={showEveryGuide}
          chips={[
            ...(showAllGuides ? [{ label: L("All countries — every guide", "Saaray mulk — har guide"), onRemove: () => setShowAllGuides(false) }] : []),
            ...(query.trim() ? [{ label: `${L("Search", "Search")}: ${query.trim()}`, onRemove: () => setQuery("") }] : []),
            ...(type !== "All" ? [{ label: type, onRemove: () => setType("All") }] : []),
          ]} />
      </section>
      <p className="rounded-2xl bg-[var(--surface2)] p-4 text-base font-bold leading-relaxed" role="status">
        {showAllGuides && savedAnswers ? showAllEligibilityBanner(quadT(L)) : eligibilityBanner(!!savedAnswers, quadT(L))}
        {savedAnswers && verdict.notes.length > 0 && <span className="mt-1 block font-semibold">{verdict.notes.join(" ")}</span>}
      </p>
      {savedAnswers && verdict.state === "no" && !showAllGuides && (
        <section className={`${card} text-center`} role="alert">
          <p className="font-bold">{L("No eligible visit option to show yet — funds + home ties first.", "Abhi dikhane ke liye koi eligible visit option nahi — pehle funds + home ties.")}</p>
          <p className="mx-auto mt-2 max-w-xl text-sm leading-relaxed text-[var(--dim)]">{verdict.notes.join(" ")}</p>
          <button type="button" aria-label={L("Show all visit guides anyway — labelled not eligible", "Phir bhi saaray visit guides dikhayein — not eligible label ke saath")} onClick={showEveryGuide}
            className="mt-3 min-h-11 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-4 py-2.5 font-extrabold">
            {L("Show all visit guides anyway (labelled not eligible)", "Phir bhi saaray visit guides dikhayein (not eligible label ke saath)")}
          </button>
        </section>
      )}
      {list.map((g) => {
        const first = g.links[0];
        return (
          <article key={g.destination} className={card}>
            <h3 className="text-lg font-extrabold leading-snug">{g.destination} — {L("Visit visa guide", "Visit visa guide")}</h3>
            <span className={`mt-2 inline-block ${eligibilityBadgeClass(savedAnswers ? verdict.state : "check")}`}>{eligibilityBadge(savedAnswers ? verdict.state : "check", quadT(L))}</span>
            <p className="text-sm text-[var(--dim)]">{g.authority}</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              <button type="button" aria-label={`Search visit ${g.destination}`} onClick={() => setQuery(g.destination)} className="min-h-11 max-w-full whitespace-normal break-words rounded-full bg-[#1d4ed8] px-3 py-2 text-left text-xs font-extrabold leading-snug text-white dark:bg-[#a67c1f] dark:text-[#0b1220]">{g.destination}</button>
              <span className="inline-flex min-h-11 items-center rounded-full bg-[var(--surface2)] px-3 py-2 text-xs font-extrabold">{g.schengen ? "Schengen short-stay" : L("Visit visa", "Visit visa")}</span>
              <span className="inline-flex min-h-11 items-center rounded-full bg-[var(--surface2)] px-3 py-2 text-xs font-extrabold">{L("No work allowed", "Kaam allowed nahi")}</span>
            </div>
            <dl className="mt-3 space-y-3 rounded-2xl bg-[var(--surface2)] p-4">
              <FactRow label={L("Official form / route", "Official form / route")} text={g.formName} strong />
              <FactRow label={L("Where you apply yourself", "Aap khud kahan apply karein")} text={g.whereApply} />
              <FactRow label={L("Documents / next step", "Documents / agla qadam")} text={L("Passport, photo, funds proof, travel plan, stay proof/invitation and insurance where the official list asks. Build the file, then submit yourself on the official portal.", "Passport, photo, funds proof, travel plan, stay proof/invitation aur jahan official list mange insurance. File banayein, phir official portal par khud submit karein.")} />
            </dl>
            <DeadlineFeeBox facts={guideDeadlineFee(g)} L={L} className="mt-3" />
            <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm leading-relaxed">
              {g.special.map((x) => <li key={x}>{x}</li>)}
            </ul>
            <details className="mt-3 rounded-2xl border border-[var(--border)] p-3.5">
              <summary className="min-h-11 cursor-pointer font-extrabold">{L("Documents, bank statement, invitation aur itinerary — step by step", "Documents, bank statement, invitation aur itinerary — step by step")}</summary>
              <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm leading-relaxed">
                <li>{L("Passport (aam tor par 6 mahinay valid), photo official size/background, puranay passports agar hain.", "Passport (aam tor par 6 mahinay valid), photo official size/background, puranay passports agar hain.")}</li>
                <li>{L("Bank statement 3–6 mahinay, bank se signed/stamped, salary/income saaf nazar aye. Bari achanak deposit ho to us ka saboot (sale deed/bonus letter) lagayein. Udhaar rakam dikhana = refusal risk.", "Bank statement 3–6 mahinay, bank se signed/stamped, salary/income saaf nazar aye. Bari achanak deposit ho to us ka saboot (sale deed/bonus letter) lagayein. Udhaar rakam dikhana = refusal risk.")}</li>
                <li>{L("Job/business proof: employer letter (salary, joining date, approved leave, wapsi date), payslips, ya business registration + tax return. Student hain to enrollment/leave letter.", "Job/business proof: employer letter (salary, joining date, approved leave, wapsi date), payslips, ya business registration + tax return. Student hain to enrollment/leave letter.")}</li>
                <li>{L("Invitation hai to: host ka naam, address, status proof, rishta aur stay ki dates likha ho. Invitation na ho to hotel booking apne naam, dates se match karti hui — jaali/cancelled booking kabhi nahi.", "Invitation hai to: host ka naam, address, status proof, rishta aur stay ki dates likha ho. Invitation na ho to hotel booking apne naam, dates se match karti hui — jaali/cancelled booking kabhi nahi.")}</li>
                <li>{L("Itinerary: kis din kahan, flight reservation (ticket pehle khareedna lazmi nahi jab tak official list na kahe), wapsi ki date saaf.", "Itinerary: kis din kahan, flight reservation (ticket pehle khareedna lazmi nahi jab tak official list na kahe), wapsi ki date saaf.")}</li>
                {g.schengen && <li>{L("Schengen insurance lazmi: kam az kam €30,000 medical cover, saaray Schengen mulkon mein valid, poori trip dates cover karein (EU Visa Code).", "Schengen insurance lazmi: kam az kam €30,000 medical cover, saaray Schengen mulkon mein valid, poori trip dates cover karein (EU Visa Code).")}</li>}
                <li>{L("Appointment: official centre (VFS/TLS/BLS waghera) se khud book karein — appointment bechne walay ko paisay na dein. Biometrics par asal passport le jayein.", "Appointment: official centre (VFS/TLS/BLS waghera) se khud book karein — appointment bechne walay ko paisay na dein. Biometrics par asal passport le jayein.")}</li>
                <li>{L("Family/group: har banday ka alag form, alag fee, bachon ke birth certificate + walidain ki consent jahan official list mange.", "Family/group: har banday ka alag form, alag fee, bachon ke birth certificate + walidain ki consent jahan official list mange.")}</li>
              </ul>
            </details>
            <details className="mt-3 rounded-2xl border border-[var(--border)] p-3.5">
              <summary className="min-h-11 cursor-pointer font-extrabold">{L("Kharcha + refusal ki aam wajahen (software batata hai)", "Kharcha + refusal ki aam wajahen (software batata hai)")}</summary>
              <ul className="mt-2 space-y-1.5 text-sm leading-relaxed">
                <li><strong>{L("Applying fee:", "Applying fee:")}</strong> {g.feeNote} <span className="text-[var(--dim)]">({L("checked", "check")} {g.lastChecked}; refusal par fee wapas nahi milti)</span></li>
                <li><strong>{L("Deadline / apply timing:", "Deadline / apply timing:")}</strong> {guideDeadlineFee(g).deadline}</li>
                <li><strong>{L("Insurance/hotel/ticket:", "Insurance/hotel/ticket:")}</strong> {g.schengen ? L("Schengen insurance €30,000 cover wali policy insurer se lein, price dates/age par hai — official requirement yehi hai, price andaza nahi diya.", "Schengen insurance €30,000 cover wali policy insurer se lein, price dates/age par hai — official requirement yehi hai, price andaza nahi diya.") : L("Hotel/ticket apni dates par official site/airline se check karein — software jaali andaza nahi deta.", "Hotel/ticket apni dates par official site/airline se check karein — software jaali andaza nahi deta.")}</li>
                <li className="font-bold text-[var(--red)]">{L("Agent extra: guaranteed visa, jaali statement/booking, appointment bechna — sab dhoka hai. Official fee se zyada jo mangay, likha break-up mangein.", "Agent extra: guaranteed visa, jaali statement/booking, appointment bechna — sab dhoka hai. Official fee se zyada jo mangay, likha break-up mangein.")}</li>
              </ul>
              <p className="mt-2 text-sm font-extrabold">{L("Refusal ki aam wajahen — ye galtiyan na karein:", "Refusal ki aam wajahen — ye galtiyan na karein:")}</p>
              <ul className="mt-1 list-disc space-y-1 pl-5 text-sm leading-relaxed">
                <li>{L("Kamzor funds / achanak bari deposit / income se match na karti statement", "Kamzor funds / achanak bari deposit / income se match na karti statement")}</li>
                <li>{L("Wapsi ka yakeen na hona — job/business/study/family ties kamzor", "Wapsi ka yakeen na hona — job/business/study/family ties kamzor")}</li>
                <li>{L("Trip ka maqsad saaf nahi — itinerary, hotel, dates aapas mein match nahi", "Trip ka maqsad saaf nahi — itinerary, hotel, dates aapas mein match nahi")}</li>
                <li>{L("Insurance ghalat (Schengen €30,000 se kam / dates cover nahi)", "Insurance ghalat (Schengen €30,000 se kam / dates cover nahi)")}</li>
                <li>{L("Jaali ya aapas mein takrati documents — sab se khatarnak, aindah bhi nuqsan", "Jaali ya aapas mein takrati documents — sab se khatarnak, aindah bhi nuqsan")}</li>
              </ul>
            </details>
            <p className="mt-3 flex items-start gap-2 rounded-2xl bg-[#b3261e]/5 p-3 text-sm leading-relaxed">
              <ShieldAlert size={16} className="mt-0.5 shrink-0 text-[var(--red)]" aria-hidden />
              <span><strong>{L("Scam check:", "Scam check:")}</strong> {L("Never pay for a guaranteed visa, fake hotel booking, fake bank statement or appointment. Working on a visit visa can lead to refusal, deportation and bans.", "Guaranteed visa, jaali hotel booking, jaali bank statement ya appointment ke paisay kabhi na dein. Visit visa par kaam se refusal, deportation aur ban ho sakta hai.")}</span>
            </p>
            <StepByStepLinks steps={guideStepLinks(g)} L={L} className="mt-3" />
            <div className="mt-3 flex flex-wrap gap-2">
              {first && <a href={first.url} target="_blank" rel="noreferrer" className="flex min-h-11 min-w-[min(100%,17rem)] flex-1 flex-wrap items-center justify-center gap-2 rounded-xl text-center leading-snug bg-[#1d4ed8] px-4 py-3 font-bold text-white dark:bg-[#a67c1f] dark:text-[#0b1220]">
                {L("Apply on official site", "Official site par apply karein")} · <bdi dir="ltr">{domainOf(first.url)}</bdi> <ExternalLink size={16} aria-hidden />
              </a>}
              <SaveButton data={props.data} kind="visit" refId={g.destination} title={`${g.destination} visit visa`} deadline={null} L={L} invalidate={props.invalidate} />
              <CompareButton active={compare.ids.includes(g.destination)} title={`${g.destination} visit visa`} labels={compareLabels}
                onToggle={() => compare.toggle(g.destination, compareLabels.maxThree)} />
            </div>
            {g.links.length > 1 && <div className="mt-2 flex flex-wrap gap-2">
              {g.links.slice(1).map((l) => <a key={l.url} href={l.url} target="_blank" rel="noreferrer" className="flex min-h-11 items-center gap-1.5 rounded-xl border border-[var(--border)] px-3 py-2.5 text-sm font-bold">{l.label} · <bdi dir="ltr">{domainOf(l.url)}</bdi> <ExternalLink size={14} aria-hidden /></a>)}
            </div>}
            <p className="mt-2 text-xs text-[var(--dim)]">{L("Source", "Source")}: {g.authority} · {L("Last checked", "Last check")} {g.lastChecked} · {L("Verify fee, validity and processing time on the official site before paying.", "Pay karne se pehle fee, validity aur processing time official site par verify karein.")}</p>
          </article>
        );
      })}
      {list.length === 0 && (
        <section className={`${card} text-center`}>
          <p className="font-bold">{L("No visit guide matches that search yet.", "Us search par abhi koi visit guide nahi mili.")}</p>
          <p className="mx-auto mt-2 max-w-xl text-sm leading-relaxed text-[var(--dim)]">{L("Try Thailand, United Kingdom, Canada, Germany or Schengen. We never guess a government link.", "Thailand, United Kingdom, Canada, Germany ya Schengen try karein. Hum government link ka andaza kabhi nahi lagatay.")}</p>
          <button type="button" aria-label={L("Show all visit guides — every country", "Saaray visit guides dikhayein — har mulk ke")} onClick={showEveryGuide} className="mt-3 min-h-11 rounded-xl bg-[#1d4ed8] px-4 py-2.5 font-bold text-white dark:bg-[#a67c1f] dark:text-[#0b1220]">{L("Show all visit guides — every country", "Saaray visit guides dikhayein — har mulk ke")}</button>
        </section>
      )}
      <CompareTray labels={compareLabels} message={compare.message}
        onRemove={(id) => compare.toggle(id, compareLabels.maxThree)} onClear={compare.clear}
        items={compare.ids.map((id) => GUIDES.find((g) => g.destination === id)).filter(Boolean).map((g) => {
          const guide = g as (typeof GUIDES)[number];
          const first = guide.links[0];
          return {
            id: guide.destination, title: `${guide.destination} visit visa`, subtitle: guide.authority,
            url: first?.url ?? "", source: `${guide.authority} · ${L("checked", "check")} ${guide.lastChecked}`,
            deadline: null,
            deadlineText: guideDeadlineFee(guide).deadline, applicationFee: guideDeadlineFee(guide).applicationFee,
            rows: [
              { label: L("Country", "Mulk"), value: guide.destination },
              { label: L("Visa type / validity", "Visa type / validity"), value: guide.schengen ? "Schengen short-stay — up to 90 days in any 180 days." : guide.formName },
              { label: L("Deadline / apply timing", "Deadline / apply timing"), value: guideDeadlineFee(guide).deadline },
              { label: L("Applying fee", "Applying fee"), value: guideDeadlineFee(guide).applicationFee },
              { label: L("Where to apply", "Apply kahan karein"), value: guide.whereApply },
              { label: L("Warnings", "Warnings"), value: guide.special.join(" ") },
            ],
          } satisfies CompareItem;
        })} />
    </div>
  );
}

/* Country CV guidance: common expectations only, never a guarantee.
   Employer/university instructions always win. Europass + Canada Job Bank
   guidance checked 17 Dec 2026 (see DATA-PLAN.md). */
const CV_COUNTRIES: { country: string; style: string; photo: "common" | "optional" | "avoid"; dateFormat: string; pages: string; language: string; note: string; source?: string }[] = [
  { country: "Germany", style: "Europass-style (Europe)", photo: "optional", dateFormat: "DD.MM.YYYY or Month YYYY", pages: "1–2 pages; academic CV may be longer", language: "List German/English level honestly (A1–C2)", note: "Reverse chronological. Tailor About Me. Professional photo is common but optional; never add passport/ID numbers.", source: "https://europass.europa.eu/en/create-europass-cv" },
  { country: "Hungary", style: "Europass-style (Europe)", photo: "optional", dateFormat: "DD/MM/YYYY or Month YYYY", pages: "1–2 pages", language: "English/Hungarian level (A1–C2)", note: "Europass sections: About Me, Education and Training, Work Experience, Language Skills.", source: "https://europass.europa.eu/en/create-europass-cv" },
  { country: "Italy", style: "Europass-style (Europe)", photo: "optional", dateFormat: "DD/MM/YYYY", pages: "1–2 pages", language: "Italian/English level (A1–C2)", note: "Europass format is familiar to Italian employers/universities.", source: "https://europass.europa.eu/en/create-europass-cv" },
  { country: "France", style: "Europass-style (Europe)", photo: "optional", dateFormat: "DD/MM/YYYY", pages: "1 page preferred, 2 maximum", language: "French/English level (A1–C2)", note: "Short and tailored. Photo optional.", source: "https://europass.europa.eu/en/create-europass-cv" },
  { country: "Netherlands", style: "Europass-style (Europe)", photo: "optional", dateFormat: "DD-MM-YYYY or Month YYYY", pages: "1–2 pages", language: "Dutch/English level (A1–C2)", note: "Reverse chronological, results first.", source: "https://europass.europa.eu/en/create-europass-cv" },
  { country: "Spain", style: "Europass-style (Europe)", photo: "optional", dateFormat: "DD/MM/YYYY", pages: "1–2 pages", language: "Spanish/English level (A1–C2)", note: "Europass format; tailor to the vacancy/course.", source: "https://europass.europa.eu/en/create-europass-cv" },
  { country: "Portugal", style: "Europass-style (Europe)", photo: "optional", dateFormat: "DD/MM/YYYY", pages: "1–2 pages", language: "Portuguese/English level (A1–C2)", note: "Europass format is widely recognised.", source: "https://europass.europa.eu/en/create-europass-cv" },
  { country: "Poland", style: "Europass-style (Europe)", photo: "common", dateFormat: "DD.MM.YYYY", pages: "1–2 pages", language: "Polish/English level (A1–C2)", note: "Professional photo commonly included in Poland.", source: "https://europass.europa.eu/en/create-europass-cv" },
  { country: "Romania", style: "Europass-style (Europe)", photo: "optional", dateFormat: "DD.MM.YYYY", pages: "1–2 pages", language: "Romanian/English level (A1–C2)", note: "Europass sections and reverse chronological order.", source: "https://europass.europa.eu/en/create-europass-cv" },
  { country: "Croatia", style: "Europass-style (Europe)", photo: "optional", dateFormat: "DD.MM.YYYY", pages: "1–2 pages", language: "Croatian/English level (A1–C2)", note: "Europass format; tailor About Me.", source: "https://europass.europa.eu/en/create-europass-cv" },
  { country: "Ireland", style: "Europass-style (Europe)", photo: "avoid", dateFormat: "DD/MM/YYYY", pages: "1–2 pages", language: "English level; Irish if relevant", note: "No photo/date of birth/marital status normally.", source: "https://europass.europa.eu/en/create-europass-cv" },
  { country: "United Kingdom", style: "UK CV", photo: "avoid", dateFormat: "DD Month YYYY", pages: "1–2 pages maximum", language: "English test/level if relevant", note: "No photo, date of birth, marital status or nationality. Short personal statement, achievements with numbers." },
  { country: "United States", style: "US Resume", photo: "avoid", dateFormat: "Month YYYY", pages: "1 page early career; 2 maximum", language: "Languages only if relevant to role", note: "No photo, age, marital status or ID numbers. Strong action verbs and measurable results." },
  { country: "Canada", style: "Canadian Resume", photo: "avoid", dateFormat: "Month YYYY", pages: "2 pages maximum (Job Bank)", language: "English/French level honestly", note: "Job Bank: no picture, leave out age/marital status, never include SIN. Contact details at top.", source: "https://www.on.jobbank.gc.ca/findajob/resources/write-good-resume" },
  { country: "Australia", style: "Australian Resume", photo: "avoid", dateFormat: "DD Month YYYY", pages: "2 pages typical; 3 experienced", language: "English level; other languages if relevant", note: "No photo/date of birth/marital status. State work rights only truthfully; referees on request." },
  { country: "New Zealand", style: "New Zealand CV", photo: "avoid", dateFormat: "DD Month YYYY", pages: "2–3 pages typical", language: "English level; other languages if relevant", note: "No photo/personal details. Clear achievements and referees on request." },
  { country: "United Arab Emirates", style: "Gulf CV", photo: "common", dateFormat: "DD Month YYYY", pages: "1–2 pages", language: "English/Arabic level", note: "Professional photo commonly expected. State visa/work status only truthfully; never passport number." },
  { country: "Saudi Arabia", style: "Gulf CV", photo: "common", dateFormat: "DD Month YYYY", pages: "1–2 pages", language: "English/Arabic level", note: "Professional photo commonly expected. Iqama/visa status only if true and relevant; no ID numbers." },
  { country: "Qatar", style: "Gulf CV", photo: "common", dateFormat: "DD Month YYYY", pages: "1–2 pages", language: "English/Arabic level", note: "Photo commonly included. Work-permit status only truthfully." },
  { country: "Kuwait", style: "Gulf CV", photo: "common", dateFormat: "DD Month YYYY", pages: "1–2 pages", language: "English/Arabic level", note: "Photo commonly included; keep ID numbers off the CV." },
  { country: "Oman", style: "Gulf CV", photo: "common", dateFormat: "DD Month YYYY", pages: "1–2 pages", language: "English/Arabic level", note: "Photo commonly included; visa status only truthfully." },
  { country: "Bahrain", style: "Gulf CV", photo: "common", dateFormat: "DD Month YYYY", pages: "1–2 pages", language: "English/Arabic level", note: "Photo commonly included; no ID numbers." },
  { country: "South Korea", style: "Korea CV", photo: "common", dateFormat: "YYYY.MM.DD or Month YYYY", pages: "1–2 pages", language: "Korean TOPIK/English level honestly", note: "Photo often expected in Korea. Follow employer/university form if they give one." },
  { country: "Japan", style: "Japan CV / rirekisho guidance", photo: "common", dateFormat: "YYYY/MM/DD", pages: "Employer form or 1–2 pages", language: "Japanese JLPT/English level honestly", note: "Many employers use their own rirekisho form — use that form when asked; this PDF is a supporting CV." },
  { country: "Malaysia", style: "Malaysia CV", photo: "optional", dateFormat: "DD Month YYYY", pages: "1–2 pages", language: "English/Malay level", note: "Photo optional. Clear education, skills and experience." },
  { country: "Singapore", style: "Singapore Resume", photo: "avoid", dateFormat: "DD Month YYYY", pages: "1–2 pages", language: "English level; other languages if relevant", note: "No photo/personal details normally. Results and skills first." },
  { country: "Pakistan", style: "Pakistan CV", photo: "common", dateFormat: "DD Month YYYY", pages: "1–2 pages", language: "Urdu/English level", note: "Photo commonly included locally. Never write CNIC/passport number on a CV you send widely." },
  { country: "Other country", style: "International CV", photo: "optional", dateFormat: "DD Month YYYY", pages: "1–2 pages", language: "List language levels honestly", note: "General international format. Always follow the employer/university instructions first." },
];

function CvBuilder(props: { data: Dashboard | undefined; L: LFn; invalidate: () => void }) {
  const { L } = props;
  const profile = parseProfile(props.data?.profileJson);
  const [cv, setCv] = useState<CvData | null>(null);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [photo, setPhoto] = useState<{ bytes: Uint8Array; kind: "jpg" | "png"; url: string } | null>(null);
  const localSaved = (() => {
    try { const raw = scopedGet("gvas-cv-v2"); return raw ? parseCv(raw) : null; } catch { return null; }
  })();
  const base: CvData = {
    ...EMPTY_CV, ...(localSaved ?? {}),
    name: (localSaved?.name || profile.name || ""),
    email: (localSaved?.email || profile.email || ""),
    headline: (localSaved?.headline || profile.trade || profile.subject || ""),
    educationLine: (localSaved?.educationLine || [profile.education, profile.subject, profile.marks ? `${profile.marks}% / CGPA as recorded` : ""].filter(Boolean).join(" — ")),
    languages: (localSaved?.languages || (profile.ielts ? `English — IELTS ${profile.ielts}` : "")),
    experienceSummary: (localSaved?.experienceSummary || (profile.experience ? `${profile.trade || "Work"} experience: ${profile.experience} years.` : "")),
    skills: (localSaved?.skills || profile.trade || ""),
  };
  const data = cv ?? base;
  const set = <K extends keyof CvData>(k: K, v: CvData[K]) => setCv({ ...data, [k]: v });
  const guide = CV_COUNTRIES.find((c) => c.country === data.country) ?? CV_COUNTRIES[CV_COUNTRIES.length - 1]!;
  const skillTags = data.skills.split(",").map((x) => x.trim()).filter(Boolean);
  const languageTags = data.languages.split(",").map((x) => x.trim()).filter(Boolean);
  const today = new Date();
  const dateLabel = guide.dateFormat.includes("YYYY.MM") || guide.dateFormat.includes("YYYY/MM")
    ? isoLocalDate(today).replaceAll("-", guide.dateFormat.includes("/") ? "/" : ".")
    : guide.dateFormat === "Month YYYY"
      ? today.toLocaleDateString("en-GB", { month: "long", year: "numeric" })
      : today.toLocaleDateString("en-GB", { day: "2-digit", month: "long", year: "numeric" });
  const missing: string[] = [];
  if (!data.name.trim()) missing.push(L("Add your full name exactly as on your documents.", "Apna pura naam documents wali spelling se likhein."));
  if (!data.headline.trim()) missing.push(L("Add a headline: target job or study field.", "Headline likhein: target job ya study field."));
  if (!data.email.trim() && !data.phone.trim()) missing.push(L("Add email or phone so they can contact you.", "Email ya phone likhein taake rabta ho sakay."));
  if (!data.educationLine.trim()) missing.push(L("Add education: level, subject, institution, year, marks/CGPA.", "Education likhein: level, subject, institution, year, marks/CGPA."));
  if (!skillTags.length) missing.push(L("Add real skills, comma separated.", "Asli skills comma se alag karke likhein."));
  if (!data.experienceSummary.trim() && data.purpose === "Job") missing.push(L("Add experience summary, or projects/training if you are a fresher.", "Experience summary likhein, fresher hain to projects/training likhein."));
  if (!languageTags.length) missing.push(L("Add languages with honest level.", "Zubanein sachhay level ke saath likhein."));
  if (guide.photo === "avoid" && data.includePhoto) missing.push(L(`${data.country}: photo is normally NOT included — turn photo off.`, `${data.country}: photo aam tor par NAHI lagti — photo off karein.`));
  const sections = () => {
    const about = { title: guide.style.includes("Europass") ? "About Me" : data.purpose === "Study" ? "Study Objective" : "Professional Summary", body: data.objective, kind: "text" as const };
    const education = { title: guide.style.includes("Europass") ? "Education and Training" : "Education", bullets: data.educationLine.split("\n").filter(Boolean), kind: "entries" as const };
    const experience = { title: guide.style.includes("Europass") ? "Work Experience" : "Professional Experience", body: data.experienceSummary, kind: "text" as const };
    const skills = { title: "Core Skills", tags: skillTags, kind: "skills" as const };
    const languages = { title: guide.style.includes("Europass") ? "Language Skills" : "Languages", tags: languageTags, kind: "languages" as const };
    const certs = { title: "Certifications & Training", bullets: data.certifications.split("\n").filter(Boolean), kind: "entries" as const };
    const achievements = { title: "Achievements", bullets: data.achievements.split("\n").filter(Boolean), kind: "text" as const };
    const custom = data.customSections.map((s) => ({ title: s.title || "Additional Information", body: s.body, kind: "text" as const }));
    // Standard recruiter/ATS order: study leads with education, job leads
    // with summary + core skills, then experience (reverse chronological).
    return data.purpose === "Study"
      ? [about, education, skills, languages, certs, achievements, experience, ...custom]
      : [about, skills, experience, education, certs, languages, achievements, ...custom];
  };
  const saveLocal = () => {
    try { scopedSet("gvas-cv-v2", JSON.stringify(data)); setMsg(L("CV saved on this device only ✓ — not sent to our server.", "CV sirf is device par save hua ✓ — hamaray server par nahi gaya.")); }
    catch { setMsg(L("Could not save on this device. Download the PDF to keep it.", "Is device par save nahi hua. PDF download karke rakh lein.")); }
  };
  const downloadPdf = async () => {
    setBusy(true); setMsg("");
    try {
      const bytes = await designedCvPdf({
        name: data.name || "Your Name", headline: data.headline || (data.purpose === "Study" ? "Study Applicant" : "Job Applicant"),
        contact: [data.city, data.phone, data.email].filter(Boolean),
        countryLabel: data.country, purposeLabel: data.purpose, dateLabel,
        // Only a truthful work-rights/visa line belongs in the header;
        // education/experience live in their own sections, never duplicated.
        keyFacts: [
          { label: "Work rights / visa", value: data.workRights },
        ],
        sections: sections(),
        footerNote: "References available on request.",
        photoBytes: data.includePhoto && guide.photo !== "avoid" ? photo?.bytes ?? null : null,
        photoKind: data.includePhoto && guide.photo !== "avoid" ? photo?.kind ?? null : null,
      });
      const pages = await pdfPageCount(bytes);
      downloadBlob(new Blob([bytes as BlobPart], { type: "application/pdf" }), `${(data.name || "my").replace(/[^A-Za-z0-9]+/g, "-")}-${data.country.replace(/[^A-Za-z0-9]+/g, "-")}-${data.purpose}-CV.pdf`);
      setMsg(L(`Professional CV PDF downloaded ✓ — ${pages} page(s), ${guide.pages} guidance for ${data.country}. Check every fact before sending.`,
               `Professional CV PDF download ho gaya ✓ — ${pages} page, ${data.country} guidance: ${guide.pages}. Bhejne se pehle har fact check karein.`));
    } catch { setMsg(L("PDF could not be made in this browser. Try again or use another browser.", "Is browser mein PDF nahi bana. Dobara try karein ya doosra browser use karein.")); }
    setBusy(false);
  };
  const onPhoto = async (file: File | undefined) => {
    if (!file) return;
    const kind = file.type === "image/png" ? "png" : file.type === "image/jpeg" ? "jpg" : null;
    if (!kind) { setMsg(L("Photo must be JPG or PNG.", "Photo JPG ya PNG honi chahiye.")); return; }
    const bytes = new Uint8Array(await file.arrayBuffer());
    setPhoto({ bytes, kind, url: URL.createObjectURL(file) });
    set("includePhoto", true);
  };
  return (
    <section className={card}>
      <h3 className="text-xl font-bold">{L("Professional CV Builder — executive PDF, country by country", "Professional CV Builder — executive PDF, har country ke hisaab se")}</h3>
      <StructuredText force className="mt-1 text-sm leading-relaxed text-[var(--dim)]" text={L("A premium adult CV to current recruiter standards: clean white A4 page, single column, deep-navy headings with fine rules, standard section order and plain-text skills so employer software (ATS) reads every word. No coloured bands, icons or skill bars. It uses only your confirmed profile and what you type here — missing facts are flagged, never invented. CV edits and photo stay on this device; the PDF is made in your browser.",
           "Current recruiter standard par premium adult CV: saaf safed A4 page, single column, deep-navy headings bareek lines ke saath, standard section order aur plain-text skills taake employer software (ATS) har lafz parh sakay. Koi coloured band, icon ya skill bar nahi. Sirf aap ka confirmed profile aur yahan likhi maloomat use hogi — missing fact flag hoga, invent kabhi nahi. CV edits aur photo is device par rehte hain; PDF browser mein banta hai.")} />
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <Field label={L("Destination country", "Destination country")}>
          <select aria-label="CV destination country" className={inputCls} value={data.country} onChange={(e) => set("country", e.target.value)}>
            {CV_COUNTRIES.map((c) => <option key={c.country}>{c.country}</option>)}
          </select>
        </Field>
        <Field label={L("Purpose", "Maqsad")}>
          <select aria-label="CV purpose" className={inputCls} value={data.purpose} onChange={(e) => set("purpose", e.target.value as "Study" | "Job")}>
            <option value="Study">Study</option><option value="Job">Job</option>
          </select>
        </Field>
        <Field label={L("Full name (document spelling)", "Pura naam (document spelling)")}><input aria-label="CV full name" className={inputCls} value={data.name} onChange={(e) => set("name", e.target.value)} placeholder="e.g. Ahmed Khan" /></Field>
        <Field label={L("Headline — target job / study field", "Headline — target job / study field")}><input aria-label="CV headline" className={inputCls} value={data.headline} onChange={(e) => set("headline", e.target.value)} placeholder="e.g. Industrial Electrician / MS Computer Science Applicant" /></Field>
        <Field label={L("City, Country", "Sheher, Country")}><input aria-label="CV city" className={inputCls} value={data.city} onChange={(e) => set("city", e.target.value)} placeholder="e.g. Rawalpindi, Pakistan" /></Field>
        <Field label={L("Phone (for employer/university)", "Phone (employer/university ke liye)")}><input aria-label="CV phone" className={inputCls} value={data.phone} onChange={(e) => set("phone", e.target.value)} placeholder="+92 …" /></Field>
        <Field label="Email"><input aria-label="CV email" type="email" className={inputCls} value={data.email} onChange={(e) => set("email", e.target.value)} placeholder="you@example.com" /></Field>
        <Field label={L("Work rights / visa note (only if true)", "Work rights / visa note (sirf agar sach ho)")}><input aria-label="CV work rights" className={inputCls} value={data.workRights} onChange={(e) => set("workRights", e.target.value)} placeholder={L("e.g. Eligible to apply for work permit; no current work rights", "masalan Work permit apply karne ke eligible; abhi work rights nahi")} /></Field>
      </div>
      <div className="mt-4 rounded-2xl border border-[var(--border)] bg-[var(--surface2)] p-4" role="status">
        <h4 className="font-extrabold">{data.country} · {guide.style} · {data.purpose}</h4>
        <div className="mt-2 flex flex-wrap gap-2">
          {[guide.photo === "avoid" ? L("No photo", "Photo nahi") : guide.photo === "common" ? L("Photo common", "Photo aam hai") : L("Photo optional", "Photo optional"),
            `${L("Date", "Date")}: ${guide.dateFormat}`, guide.pages].map((t) => (
            <span key={t} className="rounded-full bg-[var(--surface)] px-3 py-1.5 text-sm font-bold">{t}</span>))}
        </div>
        <p className="mt-2 text-sm leading-relaxed"><strong>{L("Language section:", "Language section:")}</strong> {guide.language}</p>
        <StructuredText text={guide.note} className="mt-1 text-sm" />
        <p className="mt-1 text-xs leading-relaxed text-[var(--dim)]">
          {L("Guidance only, not a guarantee. Employer/university instructions always win.", "Sirf guidance hai, guarantee nahi. Employer/university ki instructions sab se pehle hain.")}
          {guide.source && <> {L("Official guidance", "Official guidance")}: <a className="font-bold underline" href={guide.source} target="_blank" rel="noreferrer">{domainOf(guide.source)}</a> · {L("checked", "check")} 17 Dec 2026 · {L("Deadline / apply timing", "Deadline / apply timing")}: {OFFICIAL_INFO_LINK_FACTS.deadline} {L("Applying fee", "Applying fee")}: {OFFICIAL_INFO_LINK_FACTS.applicationFee}</>}
        </p>
      </div>
      <div className="mt-4 grid gap-4">
        <Field label={L(data.purpose === "Study" ? "Study objective (2–4 lines, your own words)" : "Professional summary (2–4 lines, your own words)", data.purpose === "Study" ? "Study objective (2–4 lines, apne alfaz)" : "Professional summary (2–4 lines, apne alfaz)")}>
          <textarea aria-label="CV objective" className={inputCls} rows={3} value={data.objective} onChange={(e) => set("objective", e.target.value)} placeholder={L("Who you are, strongest evidence, what you want next. No invented claims.", "Aap kon hain, sab se mazboot saboot, agla maqsad. Jhoota dawa nahi.")} />
        </Field>
        <Field label={L("Education — one line per qualification (level, subject, institution, year, marks/CGPA)", "Education — har qualification ek line (level, subject, institution, year, marks/CGPA)")}>
          <textarea aria-label="CV education" className={inputCls} rows={3} value={data.educationLine} onChange={(e) => set("educationLine", e.target.value)} />
        </Field>
        <Field label={L("Experience — newest first. Line 1: Role — Employer — Dates, then “- result with numbers” lines", "Experience — naya pehle. Line 1: Role — Employer — Dates, phir “- numbers ke saath result” lines")}>
          <textarea aria-label="CV experience summary" className={inputCls} rows={4} value={data.experienceSummary} onChange={(e) => set("experienceSummary", e.target.value)}
            placeholder={L("Computer Support Technician — ABC Services, Lahore — Jan 2024 – Present\n- Resolved 25+ support tickets per week\n- Reduced repeat faults by documenting fixes", "Computer Support Technician — ABC Services, Lahore — Jan 2024 – Present\n- Har haftay 25+ support tickets solve kiye\n- Fixes document karke repeat faults kam kiye")} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={L("Skills (comma separated)", "Skills (comma se alag)")}><input aria-label="CV skills" className={inputCls} value={data.skills} onChange={(e) => set("skills", e.target.value)} placeholder="Wiring, PLC basics, safety…" /></Field>
          <Field label={L("Languages with level (comma separated)", "Zubanein level ke saath (comma se alag)")}><input aria-label="CV languages" className={inputCls} value={data.languages} onChange={(e) => set("languages", e.target.value)} placeholder="Urdu — native, English — IELTS 6.5" /></Field>
          <Field label={L("Certifications & training (one per line)", "Certifications & training (ek line har ek)")}><textarea aria-label="CV certifications" className={inputCls} rows={2} value={data.certifications} onChange={(e) => set("certifications", e.target.value)} /></Field>
          <Field label={L("Achievements (one per line, only real)", "Achievements (ek line har ek, sirf asli)")}><textarea aria-label="CV achievements" className={inputCls} rows={2} value={data.achievements} onChange={(e) => set("achievements", e.target.value)} /></Field>
        </div>
        {data.customSections.map((section, i) => (
          <div key={i} className="rounded-2xl border border-[var(--border)] p-4">
            <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
              <Field label={L(`Extra section ${i + 1} heading`, `Extra section ${i + 1} heading`)}>
                <input aria-label={`CV extra section ${i + 1} heading`} className={inputCls} value={section.title}
                  onChange={(e) => set("customSections", data.customSections.map((x, j) => j === i ? { ...x, title: e.target.value } : x))} placeholder="e.g. Projects / Research / Volunteering" />
              </Field>
              <button type="button" className="min-h-11 self-end rounded-xl border border-[var(--border)] px-4 py-2.5 font-bold"
                onClick={() => set("customSections", data.customSections.filter((_, j) => j !== i))}>
                {L("Remove section", "Section remove karein")}
              </button>
            </div>
            <textarea aria-label={`CV extra section ${i + 1} body`} className={`${inputCls} mt-3`} rows={3} value={section.body}
              onChange={(e) => set("customSections", data.customSections.map((x, j) => j === i ? { ...x, body: e.target.value } : x))} />
          </div>
        ))}
        <button type="button" className="min-h-11 justify-self-start rounded-xl border border-[var(--border)] px-4 py-2.5 font-bold"
          onClick={() => set("customSections", [...data.customSections, { title: "", body: "" }])}>
          + {L("Add section (Projects, Research, Volunteering…)", "Section add karein (Projects, Research, Volunteering…)")}
        </button>
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex min-h-11 items-center gap-2 font-bold">
            <input type="checkbox" className="h-5 w-5" checked={data.includePhoto} disabled={guide.photo === "avoid"}
              onChange={(e) => set("includePhoto", e.target.checked)} />
            {guide.photo === "avoid" ? L(`Photo off for ${data.country}`, `${data.country} ke liye photo off`) : L("Include my photo in PDF", "Meri photo PDF mein lagayein")}
          </label>
          {guide.photo !== "avoid" && (
            <label className="flex min-h-11 cursor-pointer items-center rounded-xl border border-[var(--border)] px-4 py-2.5 font-bold">
              {L("Choose photo (JPG/PNG, stays on device)", "Photo choose karein (JPG/PNG, device par rahegi)")}
              <input aria-label="CV photo" type="file" accept="image/jpeg,image/png" className="sr-only" onChange={(e) => void onPhoto(e.target.files?.[0])} />
            </label>
          )}
          {photo && guide.photo !== "avoid" && <img src={photo.url} alt={L("Your CV photo preview", "Aap ki CV photo preview")} className="h-20 w-16 border border-[var(--border)] object-cover" />}
        </div>
      </div>
      {/* Executive preview — mirrors the PDF exactly: white page, deep navy,
          hairline rules, plain-text skills. No bands, pills or icons. */}
      <div aria-label="Designed CV preview" className="mt-5 border border-[#c7d1d9] bg-white text-[#21292f] shadow-sm">
        <div className="px-5 pt-6 sm:px-8">
          <div className="flex items-start justify-between gap-5">
            <div className="min-w-0">
              <p className="text-[26px] font-bold leading-tight text-[#13293d]">{data.name || L("Your Name", "Aap ka Naam")}</p>
              <p className="mt-1.5 text-[13px] font-bold uppercase tracking-[0.14em] text-[#3d5466]">{data.headline || (data.purpose === "Study" ? "Study Applicant" : "Job Applicant")}</p>
              <p className="mt-1.5 text-sm leading-relaxed text-[#616e78]">{[data.city, data.phone, data.email].filter(Boolean).join("   ·   ") || L("City · Phone · Email", "Sheher · Phone · Email")}</p>
              {data.workRights.trim() && <p className="mt-1 text-sm leading-relaxed"><strong className="text-[#3d5466]">Work rights / visa:</strong> {data.workRights}</p>}
            </div>
            {photo && data.includePhoto && guide.photo !== "avoid" && <img src={photo.url} alt="" className="h-24 w-[76px] shrink-0 border border-[#c7d1d9] object-cover" />}
          </div>
          <div className="mt-4 border-t-[2.5px] border-[#13293d]" />
          <div className="mt-[3px] border-t border-[#c7d1d9]" />
        </div>
        <div className="space-y-5 px-5 py-5 sm:px-8">
          {sections().filter((s) => ("body" in s && s.body?.trim()) || ("bullets" in s && s.bullets?.length) || ("tags" in s && s.tags?.length)).map((s) => (
            <div key={s.title}>
              <h4 className="border-b border-[#c7d1d9] pb-1.5 text-[13px] font-bold uppercase tracking-[0.16em] text-[#13293d]">{s.title}</h4>
              {"body" in s && s.body?.trim() && (
                <div className="mt-2.5 space-y-1.5 leading-relaxed">
                  {s.body.split("\n").map((l) => l.trim()).filter(Boolean).map((line, i) =>
                    /^[•\-–]\s+/.test(line)
                      ? <p key={i} className="pl-4 -indent-3">•&nbsp;&nbsp;{line.replace(/^[•\-–]\s+/, "")}</p>
                      : /\s—\s/.test(line) && line.length <= 120 && /^[•\-–]\s+/.test((s.body ?? "").split("\n").map((x) => x.trim()).filter(Boolean)[i + 1] ?? "")
                        ? <p key={i} className="pt-1"><strong>{line.split(/\s+—\s+/)[0]}</strong><span className="text-[#3d5466]">{"  ·  " + line.split(/\s+—\s+/).slice(1).join("  ·  ")}</span></p>
                        : <p key={i}>{line}</p>)}
                </div>
              )}
              {"bullets" in s && s.bullets && s.kind === "entries" && (
                <div className="mt-2.5 space-y-2.5 leading-relaxed">
                  {s.bullets.map((b) => (
                    <div key={b}>
                      <p><strong>{b.split(/\s+—\s+/)[0]}</strong></p>
                      {b.split(/\s+—\s+/).length > 1 && <p className="text-[15px] text-[#3d5466]">{b.split(/\s+—\s+/).slice(1).join("  ·  ")}</p>}
                    </div>
                  ))}
                </div>
              )}
              {"bullets" in s && s.bullets && s.kind !== "entries" && <ul className="mt-2.5 list-disc space-y-1 pl-5 leading-relaxed">{s.bullets.map((b) => <li key={b}>{b}</li>)}</ul>}
              {"tags" in s && s.tags && s.kind === "languages" && (
                <dl className="mt-2.5 space-y-1.5 leading-relaxed">
                  {s.tags.map((t) => {
                    const parts = t.split(/\s+—\s+|\s+–\s+|\s+-\s+|:\s+/).map((p) => p.trim()).filter(Boolean);
                    return (
                      <div key={t} className="flex flex-wrap gap-x-4">
                        <dt className="w-36 shrink-0 font-bold">{parts[0] ?? t}</dt>
                        <dd>{parts.slice(1).join(" — ")}</dd>
                      </div>
                    );
                  })}
                </dl>
              )}
              {"tags" in s && s.tags && s.kind !== "languages" && <p className="mt-2.5 leading-relaxed">{s.tags.join("   ·   ")}</p>}
            </div>
          ))}
          {missing.length > 0 && (
            <div role="alert" className="border border-[#e3c98a] bg-[#fffaf0] p-4 text-[#6b4a00]">
              <p className="font-extrabold">{L("Final mistake-check — fix before sending:", "Final mistake-check — bhejne se pehle theek karein:")}</p>
              <ul className="mt-1 list-disc space-y-1 pl-5">{missing.map((m) => <li key={m}>{m}</li>)}</ul>
            </div>
          )}
          <p className="border-t border-[#c7d1d9] pt-2 text-xs text-[#616e78]">{data.country} · {data.purpose} · {dateLabel}</p>
        </div>
      </div>
      {msg && <p role="status" className="mt-3 font-semibold leading-relaxed">{msg}</p>}
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" className={btnGold} disabled={busy} onClick={() => void downloadPdf()}>
          <span className="flex items-center gap-2"><Download size={18} aria-hidden /> {busy ? L("Making PDF…", "PDF ban raha hai…") : L(`Download ${data.country} ${data.purpose} CV (PDF)`, `${data.country} ${data.purpose} CV download karein (PDF)`)}</span>
        </button>
        <button type="button" onClick={saveLocal} className="min-h-11 rounded-2xl border border-[var(--border)] px-5 py-3.5 font-bold">{L("Save on this device", "Is device par save karein")}</button>
      </div>
      <p className="mt-2 text-sm leading-relaxed text-[var(--dim)]">{L("Send only to a verified employer/university. Never put passport/ID/bank numbers on a CV.", "Sirf verified employer/university ko bhejein. CV par passport/ID/bank number kabhi na likhein.")}</p>
    </section>
  );
}

/* ---------------- Real Fees Calculator ---------------- */
export function FeesCalculator(props: { L: LFn; currency?: string }) {
  const { L } = props;
  const CUR = props.currency ?? "USD";
  const [routeId, setRouteId] = useState(FEE_ROUTES[0]?.id ?? "");
  const [agentQuote, setAgentQuote] = useState("");
  const [otherCosts, setOtherCosts] = useState("");
  const [rateOverride, setRateOverride] = useState(""); // khali = software ka rate
  const route = FEE_ROUTES.find((r) => r.id === routeId) ?? FEE_ROUTES[0];
  const agent = Number(agentQuote.replace(/[^0-9.]/g, "")) || 0;
  const other = Number(otherCosts.replace(/[^0-9.]/g, "")) || 0;
  const overrideNum = Number(rateOverride.replace(/[^0-9.]/g, "")) || 0;
  if (!route) return null;
  // First fixed official APPLYING FEE in a foreign currency (€90,
  // £135, AED 210…). Salary thresholds (Belgium/Austria/Poland/
  // Germany/Netherlands) are pay to the worker and are excluded by
  // feeRouteFixedFee — they are listed separately below, never
  // converted into a fee total (29 Dec 2026).
  const fixed = feeRouteFixedFee(route);
  const salaryItems = feeRouteSalaryItems(route);
  const feeItems = feeRouteFeeItems(route);
  const foreignSymbol = fixed?.symbol ?? "€";
  // Umrah: teeno official hisay jod kar US$101 (80 + 10.50 + 10.50).
  const foreignAmount = route.id === "umrah-official" ? 101
    : fixed ? fixed.amount : 0;
  // Software rate khud batata hai (SBP, dated) — user ko likhna nahi.
  const foreignCode = SYMBOL_TO_CODE[foreignSymbol] ?? "EUR";
  const softwareRate = CUR === "PKR" ? pkrPer(foreignCode)
    : CUR === foreignCode ? 1
    : pkrPer(CUR) > 0 && pkrPer(foreignCode) > 0 ? pkrPer(foreignCode) / pkrPer(CUR) : 0;
  const rateNum = overrideNum > 0 ? overrideNum : softwareRate;
  const rate = rateOverride !== "" ? rateOverride : softwareRate > 0 ? String(Math.round(softwareRate * 100) / 100) : "";
  const officialConverted = foreignAmount > 0 && rateNum > 0 ? foreignAmount * rateNum : 0;
  // Dated range, never fake-exact: ±3% around the user's own entered rate.
  const rangeLow = Math.round((officialConverted * 0.97 + other) / 100) * 100;
  const rangeHigh = Math.round((officialConverted * 1.03 + other) / 100) * 100;
  const estimateItems = feeItems.filter((i) => /varies|market|re-verify|shown|depends|displayed|as announced/i.test(i.amount));
  const fixedItems = feeItems.filter((i) => !estimateItems.includes(i));
  const agentExtra = agent > 0 ? Math.max(0, agent - officialConverted - other) : 0;
  return (
    <section className={card}>
      <h2 className="flex items-center gap-2 text-xl font-bold"><Calculator className="text-[var(--gold)]" aria-hidden /> {L("Real Fees — total cost first, no fake-exact numbers", "Real Fees — kul kharcha sab se pehle, jhoota exact number nahi")}</h2>
      <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">
        {L(`Official fee software batata hai, conversion bhi software ke dated rate par hai (${FX_SOURCE}) — aap ko kuch likhna nahi, total khud aye ga. Chahen to apna bank rate likh kar badal dein. Pay karne se pehle official site par verify karein.`,
           `Official fee software batata hai, conversion bhi software ke dated rate par hai (SBP 24 Dec 2026, checked ${FX_CHECKED}) — aap ko kuch likhna nahi, total khud aye ga. Chahen to apna bank rate likh kar badal dein. Pay karne se pehle official site par verify karein.`)}
      </p>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <Field label={L("Route", "Route")}>
          <select aria-label="Fee route" className={inputCls} value={routeId} onChange={(e) => setRouteId(e.target.value)}>
            {FEE_ROUTES.map((r) => <option key={r.id} value={r.id}>{r.title}</option>)}
          </select>
        </Field>
        <Field label={L(`${foreignSymbol}1 = ${CUR} (software ka rate — badal sakte hain)`, `${foreignSymbol}1 = ${CUR} (software ka rate — badal sakte hain)`)}>
          <input aria-label="Exchange rate" inputMode="decimal" className={inputCls} value={rate} onChange={(e) => setRateOverride(e.target.value)} placeholder={L("software ka rate", "software ka rate")} />
        </Field>
        <Field label={L(`Other real costs (${CUR}, optional — nahi pata to khali)`, `Doosray asal kharchay (${CUR}, optional — nahi pata to khali)`)}>
          <input aria-label="Other real costs" inputMode="numeric" className={inputCls} value={otherCosts} onChange={(e) => setOtherCosts(e.target.value)} placeholder={L("masalan 85000 — tests/travel", "masalan 85000 — tests/travel")} />
        </Field>
        <Field label={L(`Agent quote you were given (${CUR}, optional)`, `Agent ne jo quote di (${CUR}, optional)`)}>
          <input aria-label="Agent quote" inputMode="numeric" className={inputCls} value={agentQuote} onChange={(e) => setAgentQuote(e.target.value)} placeholder="e.g. 1500000" />
        </Field>
      </div>

      {/* Total first */}
      <div className="mt-4 rounded-3xl bg-[#1d4ed8] p-5 text-white" aria-live="polite">
        <p className="text-sm font-bold uppercase tracking-wide text-[#d9b45c]">{L("Your total cost (estimate range)", "Aap ka kul kharcha (estimate range)")}</p>
        {officialConverted > 0 || other > 0 ? (
          <>
            <p className="mt-1 text-3xl font-extrabold">{CUR} {rangeLow.toLocaleString()} – {rangeHigh.toLocaleString()}</p>
            <p className="mt-1 text-sm leading-relaxed text-white/85">
              {foreignAmount > 0 && rateNum > 0
                ? L(`Official ${foreignSymbol}${foreignAmount.toLocaleString()} software ke rate par convert (${foreignSymbol}1 = ${CUR} ${Math.round(rateNum * 100) / 100}, ${FX_SOURCE}, ±3% range)${other > 0 ? ` + aap ke doosray kharchay ${CUR} ${other.toLocaleString()}` : ""}. Payment wale din bank rate kuch mukhtalif ho sakta hai.`,
                    `Official ${foreignSymbol}${foreignAmount.toLocaleString()} software ke rate par convert (${foreignSymbol}1 = ${CUR} ${Math.round(rateNum * 100) / 100}, SBP 24 Dec 2026 checked ${FX_CHECKED}, ±3% range)${other > 0 ? ` + aap ke doosray kharchay ${CUR} ${other.toLocaleString()}` : ""}. Payment wale din bank rate kuch mukhtalif ho sakta hai.`)
                : L(`Is route ki official fee fixed nahi hai — neeche estimates dekhein aur official site par check karein.`,
                    `Is route ki official fee fixed nahi hai — neeche estimates dekhein aur official site par check karein.`)}
            </p>
          </>
        ) : (
          <p className="mt-1 leading-relaxed text-white/90">
            {L(`Is route ki official fee fixed rakam mein nahi hai (neeche dekhein) — official site par exact fee check karein. Doosray kharchay likhein to total yahan aye ga.`,
               `Is route ki official fee fixed rakam mein nahi hai (neeche dekhein) — official site par exact fee check karein. Doosray kharchay likhein to total yahan aye ga.`)}
          </p>
        )}
        {agent > 0 && (
          <p className="mt-2 rounded-2xl bg-white/10 p-3 text-sm leading-relaxed">
            <strong>{L("Agent extra (estimate):", "Agent extra (estimate):")}</strong>{" "}
            {CUR} {agentExtra.toLocaleString()} — {L(`agent quote ${CUR} ${agent.toLocaleString()} minus official + real costs above. Applying yourself saves this difference.`,
              `agent quote ${CUR} ${agent.toLocaleString()} minus oopar wale official + asal kharchay. Khud apply karne se yeh farq bachta hai.`)}
          </p>
        )}
      </div>

      <div className="mt-4 grid gap-3 md:grid-cols-3">
        <div className="rounded-2xl bg-[#15803d]/5 p-4">
          <p className="font-extrabold text-[var(--teal)]">1 · {L("Official fees (stated)", "Official fees (likhi hui)")}</p>
          <ul className="mt-2 space-y-1.5 text-sm leading-relaxed">
            {fixedItems.map((i) => <li key={i.item}><strong>{i.amount}</strong> — {i.item}</li>)}
            {fixedItems.length === 0 && <li className="text-[var(--dim)]">{L("No fixed official amount stated — see estimates to verify.", "Koi fixed official rakam likhi nahi — estimates verify karein.")}</li>}
          </ul>
          {officialConverted > 0 && (
            <p className="mt-2 text-sm font-bold">
              ≈ {CUR} {Math.round(officialConverted * 0.97).toLocaleString()} – {Math.round(officialConverted * 1.03).toLocaleString()}
              <span className="block text-xs font-semibold text-[var(--dim)]">{L(`Software rate range (${FX_SOURCE}).`, `Software rate range (SBP 24 Dec 2026, checked ${FX_CHECKED}).`)}</span>
            </p>
          )}
        </div>
        <div className="rounded-2xl bg-[var(--surface2)] p-4">
          <p className="font-extrabold">2 · {L("Other real costs (yours)", "Doosray asal kharchay (aap ke)")}</p>
          <p className="mt-2 text-2xl font-extrabold">{CUR} {other.toLocaleString()}</p>
          <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">{L("Optional: language test, insurance, translations, centre ka safar. Nahi pata to khali chhor dein — total mein shamil nahi hoga. Blocked account ka paisa aap ka hi rehta hai.", "Optional: language test, insurance, translations, centre ka safar. Nahi pata to khali chhor dein — total mein shamil nahi hoga. Blocked account ka paisa aap ka hi rehta hai.")}</p>
        </div>
        <div className="rounded-2xl bg-[#9a6206]/5 p-4">
          <p className="font-extrabold text-[var(--amber)]">3 · {L("Estimates — verify officially", "Estimates — officially verify karein")}</p>
          <ul className="mt-2 space-y-1.5 text-sm leading-relaxed">
            {estimateItems.map((i) => <li key={i.item}><strong>{i.amount}</strong> — {i.item}</li>)}
            {estimateItems.length === 0 && <li className="text-[var(--dim)]">{L("Nothing estimated on this route — still verify before paying.", "Is route par kuch estimated nahi — phir bhi pay karne se pehle verify karein.")}</li>}
          </ul>
          {agent > 0
            ? <p className="mt-2 text-sm font-bold text-[var(--red)]">{L("Agent extra", "Agent extra")}: {CUR} {agentExtra.toLocaleString()} ({L("estimate", "estimate")})</p>
            : <p className="mt-2 text-sm text-[var(--dim)]">{L("Enter an agent quote above to see the extra amount clearly.", "Agent quote oopar likhein, extra rakam saaf nazar aayegi.")}</p>}
        </div>
      </div>
      {salaryItems.length > 0 && (
        <div className="mt-4 rounded-2xl bg-[var(--surface2)] p-4">
          <p className="font-extrabold">{L("Salary thresholds — paid to you, not a fee", "Salary hadd — aap ko milti hai, fees nahi")}</p>
          <ul className="mt-2 space-y-1.5 text-sm leading-relaxed">
            {salaryItems.map((i) => <li key={i.item}><strong>{i.amount}</strong> — {i.item}</li>)}
          </ul>
          <p className="mt-2 text-sm text-[var(--dim)]">{L("These amounts are gross salary your contract must pay you. They are not included in the total above and nobody may charge you this amount.", "Yeh rakam woh gross salary hai jo contract aap ko dega. Yeh oopar walay total mein shamil nahi aur koi aap se yeh rakam charge nahi kar sakta.")}</p>
        </div>
      )}
      <StructuredText text={route.note} className="mt-3 text-sm text-[var(--dim)]" />
      <DeadlineFeeBox facts={feeRouteDeadlineFee(route)} L={L} className="mt-3" />
      <a href={route.url} target="_blank" rel="noreferrer" className="mt-2 inline-flex min-h-11 items-center gap-1.5 font-bold underline decoration-[#a67c1f] decoration-2 underline-offset-2">
        {L("Verify on official site", "Official site par verify karein")} <ExternalLink size={15} aria-hidden />
      </a>
    </section>
  );
}

/* ---------------- File Builder ---------------- */
const FILE_CATEGORIES = ["Identity", "Education", "Funds proof (record only)", "Purpose proof", "Employment", "Family", "Medical / Police", "Forms & Receipts", "Other"];
export function FileBuilder(props: { data: Dashboard | undefined; L: LFn; invalidate: () => void }) {
  const { L } = props;
  const [name, setName] = useState("");
  const [category, setCategory] = useState(FILE_CATEGORIES[0] ?? "Other");
  const [expiry, setExpiry] = useState("");
  const [error, setError] = useState("");
  const [editId, setEditId] = useState<number | null>(null);
  const [editName, setEditName] = useState("");
  const [editNote, setEditNote] = useState("");
  const [confirmDelId, setConfirmDelId] = useState<number | null>(null);
  const [undoItem, setUndoItem] = useState<{ name: string; category: string; status: "needed" | "in-progress" | "ready"; expiryDate: string | null; note: string } | null>(null);
  const items = props.data?.fileItems ?? [];
  const add = useMutation({
    mutationFn: () => api.addFileItem({ token: getSessionToken() || undefined, name: name.trim(), category, status: "needed", expiryDate: expiry || null, note: "" }),
    onSuccess: () => { setName(""); setExpiry(""); setError(""); props.invalidate(); },
    onError: (e) => setError(e instanceof Error ? e.message : "Could not add."),
  });
  const update = useMutation({
    mutationFn: (v: { id: number; status: "needed" | "in-progress" | "ready"; expiryDate: string | null; name?: string; note?: string }) => api.updateFileItem({ token: getSessionToken() || undefined, ...v }),
    onSettled: props.invalidate,
  });
  const del = useMutation({ mutationFn: (id: number) => api.deleteFileItem({ token: getSessionToken() || undefined, id }), onSettled: props.invalidate });
  const undoDel = useMutation({
    mutationFn: (v: { name: string; category: string; status: "needed" | "in-progress" | "ready"; expiryDate: string | null; note: string }) =>
      api.addFileItem({ token: getSessionToken() || undefined, name: v.name, category: v.category, status: v.status, expiryDate: v.expiryDate, note: v.note }),
    onSuccess: () => { setUndoItem(null); props.invalidate(); },
  });
  const submit = () => {
    if (!name.trim()) { setError(L("Write the document name first.", "Pehle document ka naam likhein.")); return; }
    add.mutate();
  };
  return (
    <section className={card}>
      <h2 className="flex items-center gap-2 text-xl font-bold"><FileStack className="text-[var(--gold)]" aria-hidden /> {L("File checklist — correct order, documents stay with you", "File checklist — sahi tartib, documents aap ke paas rehte hain")}</h2>
      <StructuredText force className="mt-1 text-sm leading-relaxed text-[var(--dim)]" text={L("This is only a checklist and file-order guide. Your documents are never uploaded to or stored with us — only the document names/status you type are saved as your checklist. Keep your actual documents, scans and bank statements on your own phone/computer, and upload them yourself directly on the official portal. Never share passport/ID/bank details in chat.",
           "Yeh sirf ek checklist aur file ki tartib ki guide hai. Aap ke documents hamaray paas kabhi upload ya store NAHI hotay — sirf jo document naam/status aap likhte hain woh aap ki checklist ke tor par save hota hai. Asli documents, scans aur bank statements apne phone/computer par rakhein, aur official portal par khud direct upload karein. Passport/ID/bank details chat mein kabhi share na karein.")} />
      <ol className="mt-3 list-decimal space-y-1 pl-5 text-sm text-[var(--dim)]">
        <li>{L("Form + appointment/receipts on top", "Form + appointment/receipts sab se oopar")}</li>
        <li>{L("Passport/ID copies, photos", "Passport/ID copies, photos")}</li>
        <li>{L("Purpose proof (admission / job offer / invitation)", "Purpose proof (admission / job offer / invitation)")}</li>
        <li>{L("Funds proof, then education/employment, family, medical/police", "Funds proof, phir education/employment, family, medical/police")}</li>
      </ol>
      <p className="mt-4 text-sm font-bold">{L("Aam documents — chip dabayein, naam khud bhar jayega:", "Aam documents — chip dabayein, naam khud bhar jayega:")}</p>
      <div className="mt-1.5 flex flex-wrap gap-1.5" role="group" aria-label="Common documents quick add">
        {["Passport copy", "CNIC / ID copy", "Photo (white background)", "Matric certificate", "FSc / Intermediate transcript", "Degree + transcript", "IELTS result", "Bank statement", "CV", "Experience letter", "Police character certificate", "Medical certificate", "Marriage certificate", "Birth certificate"].map((d) => (
          <button key={d} type="button" aria-label={`${d} naam bharein`} onClick={() => setName(d)}
            className="min-h-11 rounded-full border border-[var(--border-strong)] bg-[var(--surface)] px-3.5 py-2 text-sm font-extrabold">{d}</button>
        ))}
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <Field label={L("Document name", "Document ka naam")}>
          <input aria-label="Document name" {...FIELDS.addFileItem.name} className={inputCls} value={name} onChange={(e) => setName(e.target.value)} placeholder={L("e.g. FSc transcript (attested)", "masalan FSc transcript (attested)")} />
        </Field>
        <Field label={L("Category", "Category")}>
          <select aria-label="Document category" className={inputCls} value={category} onChange={(e) => setCategory(e.target.value)}>
            {FILE_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
          </select>
        </Field>
        <Field label={L("Expiry date (if any)", "Expiry date (agar hai)")}>
          <input aria-label="Document expiry date" type="date" className={inputCls} value={expiry} onChange={(e) => setExpiry(e.target.value)} />
        </Field>
      </div>
      {error && <p role="alert" className="mt-2 text-sm font-semibold text-[var(--red)]">{error}</p>}
      <button type="button" className={`${btnGold} mt-3`} disabled={add.isPending} onClick={submit}>
        {add.isPending ? L("Adding…", "Add ho raha hai…") : L("+ Add to my checklist", "+ Meri checklist mein add karein")}
      </button>
      {undoItem && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[var(--surface2)] p-3.5" role="status">
          <p className="font-semibold">{L("Checklist item removed. Changed your mind?", "Checklist item hat gaya. Irada badal gaya?")}</p>
          <button type="button" disabled={undoDel.isPending} onClick={() => undoDel.mutate(undoItem)}
            className="min-h-[48px] rounded-2xl bg-[#1d4ed8] px-4 py-2.5 font-extrabold text-white dark:bg-[#d9b45c] dark:text-[#10222b]">
            {L("Undo", "Wapas layein")}
          </button>
        </div>
      )}
      <ul className="mt-4 space-y-2">
        {items.map((it, idx) => {
          const d = daysUntil(it.expiryDate);
          return (
            <li key={it.id} className="flex flex-wrap items-center gap-2 rounded-2xl border border-[var(--border)] p-3.5">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--surface2)] text-sm font-extrabold">{idx + 1}</span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">{it.name}</span>
                <span className="block text-sm text-[var(--dim)]">{it.category}{it.expiryDate ? ` · ${L("expires", "expiry")} ${it.expiryDate}` : ""}</span>
                {it.note && <span className="block text-sm">{it.note}</span>}
                {d !== null && d < 180 && (
                  <span className="mt-0.5 block text-xs font-bold text-[var(--red)]">
                    {d < 0 ? L("EXPIRED — renew before applying.", "EXPIRE ho gaya — apply se pehle renew karein.") : L(`Expires in ${d} days — renew soon.`, `${d} din mein expire — jald renew karein.`)}
                  </span>
                )}
              </span>
              <select aria-label={`Status for ${it.name}`} value={it.status}
                onChange={(e) => update.mutate({ id: it.id, status: e.target.value as "needed" | "in-progress" | "ready", expiryDate: it.expiryDate })}
                className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-2.5 py-2.5 text-sm font-semibold">
                <option value="needed">{L("Needed", "Chahiye")}</option>
                <option value="in-progress">{L("In progress", "Ban raha hai")}</option>
                <option value="ready">{L("Ready ✓", "Tayyar ✓")}</option>
              </select>
              <button type="button" aria-label={`${L("Edit", "Edit karein")} ${it.name}`}
                onClick={() => { setEditId(editId === it.id ? null : it.id); setEditName(it.name); setEditNote(it.note); }}
                className="flex min-h-[48px] items-center gap-1.5 rounded-xl border-2 border-[var(--border)] px-3 py-2.5 font-bold">
                {L("Edit", "Edit")}
              </button>
              {confirmDelId === it.id ? (
                <span className="flex flex-wrap items-center gap-2" role="group" aria-label={`Confirm remove ${it.name}`}>
                  <span className="text-sm font-bold">{L("Remove? You can Undo after.", "Hatayein? Baad mein Undo kar sakte hain.")}</span>
                  <button type="button" className="min-h-[48px] rounded-xl bg-[#b3261e] px-3 py-2.5 font-extrabold text-white"
                    onClick={() => { setUndoItem({ name: it.name, category: it.category, status: (["needed", "in-progress", "ready"] as const).includes(it.status as never) ? it.status as "needed" : "needed", expiryDate: it.expiryDate, note: it.note }); setConfirmDelId(null); del.mutate(it.id); }}>
                    {L("Yes, remove", "Haan, hatayein")}
                  </button>
                  <button type="button" className="min-h-[48px] rounded-xl border-2 border-[var(--border)] px-3 py-2.5 font-extrabold" onClick={() => setConfirmDelId(null)}>
                    {L("Keep", "Rehne dein")}
                  </button>
                </span>
              ) : (
                <button type="button" aria-label={`${L("Remove", "Hatayein")} ${it.name}`} onClick={() => setConfirmDelId(it.id)}
                  className="flex min-h-[48px] items-center gap-1.5 rounded-xl border-2 border-[#b3261e]/50 px-3 py-2.5 font-bold text-[var(--red)]">
                  <Trash2 size={16} aria-hidden /> {L("Remove", "Hatayein")}
                </button>
              )}
              {editId === it.id && (
                <span className="grid w-full gap-2 sm:grid-cols-2">
                  <label className="block">
                    <span className="mb-1 block text-sm font-bold">{L("Document name", "Document ka naam")}</span>
                    <input aria-label={`Edit name for ${it.name}`} {...FIELDS.updateFileItem.name} className={inputCls} value={editName} onChange={(e) => setEditName(e.target.value)} />
                  </label>
                  <label className="block">
                    <span className="mb-1 block text-sm font-bold">{L("Note (your own reminder)", "Note (apni yaad-dahani)")}</span>
                    <input aria-label={`Edit note for ${it.name}`} {...FIELDS.updateFileItem.note} className={inputCls} value={editNote} onChange={(e) => setEditNote(e.target.value)}
                      placeholder={L("e.g. attested copy ready", "masalan attested copy tayyar hai")} />
                  </label>
                  <span className="flex flex-wrap gap-2 sm:col-span-2">
                    <button type="button" disabled={update.isPending || !editName.trim()}
                      className="min-h-[48px] rounded-xl bg-[#1d4ed8] px-4 py-2.5 font-extrabold text-white disabled:opacity-50 dark:bg-[#d9b45c] dark:text-[#10222b]"
                      onClick={() => { update.mutate({ id: it.id, status: (["needed", "in-progress", "ready"] as const).includes(it.status as never) ? it.status as "needed" : "needed", expiryDate: it.expiryDate, name: editName.trim(), note: editNote }); setEditId(null); }}>
                      {L("Save edit", "Edit save karein")}
                    </button>
                    <button type="button" className="min-h-[48px] rounded-xl border-2 border-[var(--border)] px-4 py-2.5 font-extrabold" onClick={() => setEditId(null)}>
                      {L("Cancel", "Cancel")}
                    </button>
                  </span>
                </span>
              )}
            </li>
          );
        })}
        {items.length === 0 && <li className="rounded-2xl bg-[var(--surface2)] p-4 text-sm text-[var(--dim)]">{L("Your checklist is empty — add your first document name above. The document itself stays with you.", "Aap ki checklist khaali hai — oopar pehle document ka naam add karein. Asli document aap ke paas hi rehta hai.")}</li>}
      </ul>
    </section>
  );
}

/* ---------------- Scam Checker ---------------- */
const SCAM_QUESTIONS: { key: string; en: string; ur: string; dangerWhen: boolean }[] = [
  { key: "guarantee", en: "Does he promise guaranteed visa / 100% approval?", ur: "Kya woh guaranteed visa / 100% approval ka wada karta hai?", dangerWhen: true },
  { key: "personalPay", en: "Is money asked into a personal bank/Easypaisa/JazzCash account?", ur: "Kya paisa personal bank/Easypaisa/JazzCash account mein manga gaya hai?", dangerWhen: true },
  { key: "fakeDocs", en: "Are fake bank statement / documents / job offer offered?", ur: "Kya fake bank statement / documents / job offer diya ja raha hai?", dangerWhen: true },
  { key: "licence", en: "For a job: can he show BEOE licence number + Permission Number?", ur: "Job ke liye: kya woh BEOE licence number + Permission Number dikha sakta hai?", dangerWhen: false },
  { key: "officialPay", en: "Is government fee paid only on official portal/centre with receipt?", ur: "Kya government fee sirf official portal/centre par receipt ke saath di jati hai?", dangerWhen: false },
  { key: "pressure", en: "Is there pressure: 'today only, pay now or seat gone'?", ur: "Kya pressure hai: 'sirf aaj, abhi pay karo warna seat gayi'?", dangerWhen: true },
  { key: "passwords", en: "Did he ask for your password, OTP or account login?", ur: "Kya us ne aap ka password, OTP ya account login manga?", dangerWhen: true },
];
export function ScamChecker(props: { data: Dashboard | undefined; L: LFn; lang: UiLang; invalidate: () => void }) {
  const { L } = props;
  const [title, setTitle] = useState("");
  const [answers, setAnswers] = useState<Record<string, boolean>>({});
  const answered = SCAM_QUESTIONS.every((q) => q.key in answers);
  const danger = SCAM_QUESTIONS.filter((q) => answers[q.key] === q.dangerWhen);
  const verdict = !answered ? "" : danger.length >= 2 ? "HIGH RISK — do not pay" : danger.length === 1 ? "CAUTION — verify officially first" : "No red flags from answers — still verify officially";
  const save = useMutation({
    mutationFn: () => api.saveScamCheck({ token: getSessionToken() || undefined, title: title.trim() || "Scam check", verdict, answersJson: JSON.stringify(answers) }),
    onSettled: props.invalidate,
  });
  return (
    <section className={card}>
      <h2 className="flex items-center gap-2 text-xl font-bold"><ShieldAlert className="text-[var(--red)]" aria-hidden /> {L("Scam Checker — check the agent before you pay", "Scam Checker — agent ko check karein, paisa baad mein")}</h2>
      <div role="alert" className="mt-3 rounded-2xl border-2 border-[#b3261e]/50 bg-[#b3261e]/5 p-4 text-base font-bold leading-relaxed">
        <StructuredText force className="" text={L("DAAD scam warning: fake emails in DAAD's name can arrive. Never give your bank details or password to anyone, and do not click links in suspicious emails. Only use the official DAAD website/portal — type daad.de yourself. DAAD portals are currently offline after a 17 Dec 2026 cyberattack (official interim page status 21 Dec 2026, checked 23 Dec 2026); no applications can be submitted through the DAAD system right now, and application deadlines falling before 10 January will be extended.",
              "DAAD scam warning: DAAD ke naam par fake emails aa sakti hain. Apni bank details ya password kabhi kisi ko na dein, aur mashkook emails ke links par click na karein. Sirf official DAAD website/portal use karein — daad.de khud type karein. 17 Dec 2026 cyberattack ke baad DAAD portals abhi offline hain (official interim page status 21 Dec 2026, checked 23 Dec 2026); abhi DAAD system se koi application submit nahi ho sakti, aur jo deadlines 10 January se pehle hain woh extend hongi.")} />
        <a href="https://www.daad-interim.de/en/" target="_blank" rel="noreferrer"
          aria-label={L("Open official DAAD interim page: daad-interim.de", "Official DAAD interim page kholein: daad-interim.de")}
          className="mt-2 inline-flex min-h-[48px] items-center rounded-xl bg-[#1d4ed8] px-4 py-2.5 text-sm font-bold text-white dark:bg-[#a67c1f] dark:text-[#0b1220]">
          {L("Official DAAD interim page — daad-interim.de", "Official DAAD interim page — daad-interim.de")}
        </a>
        <p className="mt-2 text-sm font-semibold text-[var(--dim)]">{L("Source: DAAD official interim page · Last checked 23 Dec 2026", "Source: DAAD official interim page · Last checked 23 Dec 2026")}</p>
      </div>
      <div className="mt-3">
        <Field label={L("Who are you checking? (name/company)", "Kis ko check kar rahe hain? (naam/company)")}>
          <input aria-label="Who are you checking" {...FIELDS.saveScamCheck.title} className={inputCls} value={title} onChange={(e) => setTitle(e.target.value)} placeholder={L("e.g. ABC Travels, Lahore", "masalan ABC Travels, Lahore")} />
        </Field>
      </div>
      <div className="mt-4 space-y-4">
        {SCAM_QUESTIONS.map((q, i) => (
          <fieldset key={q.key}>
            <legend className="font-semibold">{i + 1}. {L(q.en, q.ur)}</legend>
            <div className="mt-1.5 flex gap-2">
              {([true, false] as const).map((v) => (
                <button key={String(v)} type="button" aria-pressed={answers[q.key] === v}
                  aria-label={`${L(q.en, q.ur)} — ${v ? L("Yes", "Haan") : L("No", "Nahi")}`}
                  onClick={() => setAnswers({ ...answers, [q.key]: v })}
                  className={`rounded-full border px-5 py-2.5 font-bold ${answers[q.key] === v ? "border-[#1d4ed8] bg-[#1d4ed8] text-white dark:border-[#a67c1f] dark:bg-[#a67c1f] dark:text-[#0b1220]" : "border-[var(--border)]"}`}>
                  {v ? L("Yes", "Haan") : L("No", "Nahi")}
                </button>
              ))}
            </div>
          </fieldset>
        ))}
      </div>
      {answered && (
        <div role="status" className={`mt-4 rounded-2xl p-4 ${danger.length >= 2 ? "bg-[#b3261e]/10" : danger.length === 1 ? "bg-[#9a6206]/10" : "bg-[#15803d]/10"}`}>
          <p className="text-lg font-extrabold">{L(verdict, verdict.startsWith("HIGH") ? "HIGH RISK — paisa bilkul na dein" : verdict.startsWith("CAUTION") ? "CAUTION — pehle official verify karein" : "Jawabaat mein red flags nahi — phir bhi official verify karein")}</p>
          {danger.length > 0 && (
            <ul className="mt-1 list-disc space-y-1 pl-5 text-sm leading-relaxed">
              {danger.map((q) => <li key={q.key}>{L(q.en, q.ur)}</li>)}
            </ul>
          )}
          <StructuredText force className="mt-2 text-sm leading-relaxed" text={L("Verify before any payment: BEOE licence + Permission Number for jobs; official portal for visas/scholarships. Information only — we have no link with any agent or agency, and this system never collects fees, documents, passwords or OTPs.",
               "Koi payment se pehle verify karein: job ke liye BEOE licence + Permission Number; visa/scholarship ke liye official portal. Yeh sirf information hai — kisi agent ya agency se hamara koi link nahi, aur yeh system fees, documents, passwords ya OTP kabhi collect nahi karta.")} />
          <DeadlineFeeBox L={L} compact className="mt-3" facts={jobDeadlineFee(JOB_CHANNELS.find((j) => j.id === "beoe-oep-list")!)} />
          <div className="mt-3 flex flex-wrap gap-2">
            <a href="https://beoe.gov.pk/list-of-oeps?amp%3Border=asc&%3Bpage=7&pe=all&show=active&sort=licence_valid.licence_num&direction=desc&page=12" target="_blank" rel="noreferrer" className="rounded-xl bg-[#1d4ed8] px-4 py-2.5 text-sm font-bold text-white dark:bg-[#a67c1f] dark:text-[#0b1220]">
              {L("Verify OEP licence (BEOE)", "OEP licence verify karein (BEOE)")}
            </a>
            <button type="button" className="rounded-xl border border-[var(--border)] px-4 py-2.5 text-sm font-bold" disabled={save.isPending} onClick={() => save.mutate()}>
              {save.isPending ? L("Saving…", "Save ho raha hai…") : L("Save this check", "Yeh check save karein")}
            </button>
          </div>
        </div>
      )}
      {(props.data?.scamChecks ?? []).length > 0 && (
        <div className="mt-4">
          <p className="font-bold">{L("Saved checks", "Saved checks")}</p>
          <ul className="mt-1 space-y-1 text-sm text-[var(--dim)]">
            {(props.data?.scamChecks ?? []).map((c) => (
              <li key={c.id}>{c.title} — <strong className="text-[var(--text)]">{c.verdict}</strong> · {new Date(c.createdAt).toLocaleDateString()}</li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

/* ---------------- Deadline alerts + Admin/data view ---------------- */
export function AlertsAndAdmin(props: { data: Dashboard | undefined; L: LFn }) {
  const { L } = props;
  const saved = props.data?.saved ?? [];
  /* Saved/shortlist compare (23 Dec 2026): tick up to 3 saved
     options and compare them side by side from the catalogue.
     Saved rows themselves are never changed by comparing. */
  const compare = useCompare();
  const compareLabels = defaultCompareLabels(L);
  const savedCompareItem = (a: (typeof saved)[number]): CompareItem => {
    const check = compareLabels.checkOfficialPage ?? "Check official page";
    const yourEligibility = (door: string, state: "yes" | "check" | "no", notes: string[]) =>
      `${eligibilityBadge(loadEligibilityAnswers(door) ? state : "check", quadT(L))}${loadEligibilityAnswers(door) && notes.length ? ` — ${notes.join(" ")}` : ""}`;
    if (a.kind === "study") {
      const s = STUDY.find((x) => x.id === a.refId);
      if (s) return {
        id: `saved-${a.id}`, title: displayTitle(s), subtitle: `${s.institution} · ${s.country} · ${s.level}`,
        url: s.url, source: `${s.source} · ${L("checked", "check")} ${s.lastChecked}`,
        deadline: effectiveDeadline(s), deadlineStatus: effectiveStatus(s), deadlineChipLabel: laterDeadlineOpen(s) ? s.laterDeadlineChipLabel : s.deadlineChipLabel, warning: displayWarning(s),
        deadlineText: studyDeadlineFee(s).deadline, applicationFee: studyDeadlineFee(s).applicationFee,
        rows: [
          { label: L("Country", "Mulk"), value: s.country },
          { label: L("Funding type", "Funding type"), value: `${FUNDING_LABELS[fundingKind(s)]}${fundingTags(s).length ? ` · ${fundingTags(s).join(", ")}` : ""}. ${s.funding}` },
          { label: L("Deadline / apply timing", "Deadline / apply timing"), value: `${studyDeadlineFee(s).deadline} ${displayDeadlineNote(s)}` },
          { label: L("Applying fee", "Applying fee"), value: studyDeadlineFee(s).applicationFee },
          { label: L("Tuition / total cost (not applying fee)", "Tuition / kul kharcha (applying fee nahi)"), value: tuitionText(s, L) },
          { label: L("IELTS / English", "IELTS / English"), value: `${requirementFor(s).ieltsAnswer} ${L("Minimum:", "Minimum:")} ${requirementFor(s).ieltsOverall}; ${L("each module:", "har module:")} ${requirementFor(s).ieltsEachModule}` },
          { label: L("Level / field", "Level / field"), value: `${s.level} · ${verifiedFields(s).length ? verifiedFields(s).join(", ") : s.subjects.join(", ")}` },
          { label: L("Your eligibility", "Aap ki eligibility"), value: (() => { const v = studyEligibility(s, loadEligibilityAnswers("study") ?? {}, quadT(L), { nationality: loadGlobalContext().nationality }); return yourEligibility("study", v.state, v.notes); })() },
        ],
      };
    }
    if (a.kind === "work") {
      const j = JOB_CHANNELS.find((x) => x.id === a.refId);
      if (j) return {
        id: `saved-${a.id}`, title: j.title, subtitle: `${j.source} · ${j.countries.join(", ")}`,
        url: j.url, source: `${j.source} · ${L("checked", "check")} ${j.lastChecked}`, deadline: null,
        deadlineText: jobDeadlineFee(j).deadline, applicationFee: jobDeadlineFee(j).applicationFee,
        rows: [
          { label: L("Country", "Mulk"), value: j.countries.join(", ") },
          { label: L("Funding type", "Funding type"), value: L("No scholarship — a job. Nobody may charge you for a job.", "Scholarship nahi — job hai. Job ke liye koi paisa nahi le sakta.") },
          { label: L("Deadline / apply timing", "Deadline / apply timing"), value: jobDeadlineFee(j).deadline },
          { label: L("Applying fee", "Applying fee"), value: jobDeadlineFee(j).applicationFee },
          { label: L("IELTS / English", "IELTS / English"), value: check },
          { label: L("Level / field", "Level / field"), value: j.trades.join(", ") },
          { label: L("Your eligibility", "Aap ki eligibility"), value: (() => { const v = workEligibility(j, loadEligibilityAnswers("work") ?? {}, quadT(L), { nationality: loadGlobalContext().nationality }); return yourEligibility("work", v.state, v.notes); })() },
        ],
      };
    }
    if (a.kind === "visit") {
      const g = GUIDES.find((x) => x.destination === a.refId);
      if (g) return {
        id: `saved-${a.id}`, title: `${g.destination} visit visa`, subtitle: g.authority,
        url: g.links[0]?.url ?? "", source: `${g.authority} · ${L("checked", "check")} ${g.lastChecked}`, deadline: null,
        deadlineText: guideDeadlineFee(g).deadline, applicationFee: guideDeadlineFee(g).applicationFee,
        rows: [
          { label: L("Country", "Mulk"), value: g.destination },
          { label: L("Funding type", "Funding type"), value: check },
          { label: L("Deadline / apply timing", "Deadline / apply timing"), value: guideDeadlineFee(g).deadline },
          { label: L("Applying fee", "Applying fee"), value: guideDeadlineFee(g).applicationFee },
          { label: L("IELTS / English", "IELTS / English"), value: check },
          { label: L("Level / field", "Level / field"), value: g.formName },
          { label: L("Your eligibility", "Aap ki eligibility"), value: (() => { const v = visitEligibility(loadEligibilityAnswers("visit") ?? {}, quadT(L)); return yourEligibility("visit", v.state, v.notes); })() },
        ],
      };
    }
    return {
      id: `saved-${a.id}`, title: a.title, subtitle: a.kind,
      url: "", source: check, deadline: a.deadline,
      deadlineText: a.deadline ? `Saved date: ${a.deadline} — confirm current deadline/status on the official page.` : "No confirmed deadline saved — check the official page.",
      applicationFee: "Exact applying fee not confirmed for this saved item — check the official page before paying.",
      rows: [
        { label: L("Country", "Mulk"), value: check },
        { label: L("Funding type", "Funding type"), value: check },
        { label: L("Deadline / apply timing", "Deadline / apply timing"), value: a.deadline ? `Saved date: ${a.deadline} — confirm current deadline/status on the official page.` : check },
        { label: L("Applying fee", "Applying fee"), value: "Exact applying fee not confirmed for this saved item — check the official page before paying." },
        { label: L("IELTS / English", "IELTS / English"), value: check },
        { label: L("Level / field", "Level / field"), value: check },
      ],
    };
  };
  /* Saved study rows always show the catalogue's CURRENT deadline,
     so a deadline extension (e.g. Stipendium Hungaricum to
     1 Feb 2027) updates old saved alerts too — never the stale
     date stored when the user tapped Save. */
  const liveDeadline = (a: (typeof saved)[number]): string | null => {
    if (a.kind !== "study") return a.deadline;
    const s = STUDY.find((x) => x.id === a.refId);
    /* Catalogue wins even when its deadline is null (e.g. ADB-JSP is
       institution-dependent) — never fall back to a stale saved date. */
    return s ? effectiveDeadline(s) : a.deadline;
  };
  const alerts = [...saved].sort((a, b) => {
    const sa = a.kind === "study" ? STUDY.find((x) => x.id === a.refId) : undefined;
    const sb = b.kind === "study" ? STUDY.find((x) => x.id === b.refId) : undefined;
    return deadlineSortKey(sa ?? { deadline: liveDeadline(a) })
      - deadlineSortKey(sb ?? { deadline: liveDeadline(b) });
  });
  const expiryAlerts = (props.data?.fileItems ?? []).filter((f) => f.expiryDate)
    .sort((a, b) => (daysUntil(a.expiryDate) ?? 9999) - (daysUntil(b.expiryDate) ?? 9999));
  const trackerAlerts = (props.data?.applications ?? []).flatMap((a) => [
    ...(a.appointmentDate ? [{ key: `appt-${a.id}`, label: `${a.destination} — ${L("appointment", "appointment")}`, date: a.appointmentDate }] : []),
    ...(a.targetDate ? [{ key: `tgt-${a.id}`, label: `${a.destination} — ${L("target travel date", "target travel date")}`, date: a.targetDate }] : []),
  ]).sort((a, b) => (daysUntil(a.date) ?? 9999) - (daysUntil(b.date) ?? 9999));
  const downloadCalendar = () => {
    const events: { date: string; title: string; description?: string }[] = [
      ...alerts.flatMap((a) => { const d = liveDeadline(a); const s = a.kind === "study" ? STUDY.find((x) => x.id === a.refId) : undefined; return d && !(s ? isFullyExpired(s) : isExpired(d)) ? [{ date: d, title: s?.deadlineChipLabel && !laterDeadlineOpen(s) ? `Check now — ${s.deadlineChipLabel}: ${displayTitle(s)}` : `Deadline: ${s ? displayTitle(s) : a.title}`, description: s ? displayWarning(s) : undefined }] : []; }),
      ...expiryAlerts.map((f) => ({ date: f.expiryDate as string, title: `Document expiry: ${f.name}` })),
      ...trackerAlerts.map((t) => ({ date: t.date, title: t.label })),
    ];
    const stamp = new Date().toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
    const body = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Viyora//EN",
      ...events.flatMap((e, i) => ["BEGIN:VEVENT", `UID:alert-${i}-${e.date}@visa-system`, `DTSTAMP:${stamp}`,
        `DTSTART;VALUE=DATE:${e.date.replace(/-/g, "")}`, `SUMMARY:${e.title.replace(/[,;]/g, " ")}`,
        ...(e.description ? [`DESCRIPTION:${e.description.replace(/[,;\n]/g, " ")}`] : []),
        "BEGIN:VALARM", "TRIGGER:-P7D", "ACTION:DISPLAY", "DESCRIPTION:One week left", "END:VALARM", "END:VEVENT"]),
      "END:VCALENDAR"].join("\r\n");
    const url = URL.createObjectURL(new Blob([body], { type: "text/calendar;charset=utf-8" }));
    const a = document.createElement("a"); a.href = url; a.download = "my-deadline-alerts.ics"; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  };
  const expiredStudy = STUDY.filter((s) => isFullyExpired(s));
  return (
    <div className="space-y-4">
      <section className={card}>
        <h2 className="flex items-center gap-2 text-xl font-bold"><Bell className="text-[var(--gold)]" aria-hidden /> {L("Deadline alerts — your saved list", "Deadline alerts — aap ki saved list")}</h2>
        <p className="mt-1 text-sm text-[var(--dim)]">
          {L("Saved scholarships/routes appear here sorted by deadline, with days left — check this list regularly so no deadline is missed. Always confirm the final date on the official site.",
             "Saved scholarships/routes yahan deadline ke hisab se aate hain, baqi dinon ke saath — yeh list regular check karein taake koi deadline miss na ho. Final date hamesha official site par confirm karein.")}
        </p>
        <ul className="mt-3 space-y-2">
          {alerts.map((a) => {
            const study = a.kind === "study" ? STUDY.find((x) => x.id === a.refId) : undefined;
            const job = a.kind === "work" ? JOB_CHANNELS.find((x) => x.id === a.refId) : undefined;
            const guide = a.kind === "visit" ? GUIDES.find((x) => x.destination === a.refId) : undefined;
            const facts = study ? studyDeadlineFee(study) : job ? jobDeadlineFee(job) : guide ? guideDeadlineFee(guide) : {
              deadline: a.deadline ? `Saved date: ${a.deadline} — confirm current deadline/status on the official page.` : "No confirmed deadline saved — check the official page.",
              applicationFee: "Exact applying fee not confirmed for this saved item — check the official page before paying.",
            };
            return (
              <li key={a.id} className="grid gap-2 rounded-2xl border border-[var(--border)] p-3.5">
                <span className="flex flex-wrap items-center justify-between gap-2">
                <span className="min-w-0 flex-1 font-semibold">
                  {study ? displayTitle(study) : a.title}
                  <ListingWarning warning={study ? displayWarning(study) : undefined} className="mt-2 text-sm" />
                </span>
                <DaysLeftChip deadline={study ? effectiveDeadline(study) : a.deadline}
                  status={study ? effectiveStatus(study) : undefined} labels={compareLabels}
                  chipLabel={study && laterDeadlineOpen(study) ? study.laterDeadlineChipLabel : study?.deadlineChipLabel} />
                {alerts.length > 0 && (
                  <CompareButton active={compare.ids.includes(`saved-${a.id}`)} title={a.title} labels={compareLabels}
                    onToggle={() => compare.toggle(`saved-${a.id}`, compareLabels.maxThree)} />
                )}
                </span>
                <DeadlineFeeBox facts={facts} L={L} compact />
              </li>
            );
          })}
          {expiryAlerts.map((f) => {
            const d = daysUntil(f.expiryDate);
            return (
              <li key={`exp-${f.id}`} className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--border)] p-3.5">
                <span className="font-semibold">{f.name} — {L("document expiry", "document expiry")} ({f.expiryDate})</span>
                <span className={`rounded-full px-2.5 py-1 text-xs font-extrabold ${d !== null && d <= 180 ? "bg-[#b3261e]/10 text-[var(--red)]" : "bg-[var(--surface2)]"}`}>
                  {d !== null && d < 0 ? L("Expired — renew now", "Expire ho gaya — abhi renew karein") : L(`${d} days left`, `${d} din baqi`)}
                </span>
              </li>
            );
          })}
          {trackerAlerts.map((t) => {
            const d = daysUntil(t.date);
            return (
              <li key={t.key} className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--border)] p-3.5">
                <span className="font-semibold">{t.label} ({t.date})</span>
                <span className={`rounded-full px-2.5 py-1 text-xs font-extrabold ${d !== null && d <= 30 ? "bg-[#b3261e]/10 text-[var(--red)]" : "bg-[var(--surface2)]"}`}>
                  {d !== null && d < 0 ? L("Date passed", "Date guzar gayi") : L(`${d} days left`, `${d} din baqi`)}
                </span>
              </li>
            );
          })}
          {alerts.length === 0 && expiryAlerts.length === 0 && trackerAlerts.length === 0 && <li className="rounded-2xl bg-[var(--surface2)] p-4 text-sm text-[var(--dim)]">{L("Nothing saved yet — tap “Add to Favourites + alert” on any scholarship or job channel and it will appear here with its deadline.", "Abhi kuch save nahi — kisi scholarship ya job channel par “Favourites mein dalen + alert” dabayein, woh deadline ke saath yahan aa jayega.")}</li>}
        </ul>
        {alerts.length > 0 && (
          <>
            <p className="mt-3 text-sm font-semibold text-[var(--dim)]">
              {L("Tick “Compare” on 2–3 saved options to see country, funding, deadline and days left, fee and English side by side. Comparing never changes your saved list.",
                 "2–3 saved options par “Compare” tick karein — mulk, funding, deadline aur baqi din, fee aur English side by side dikhegi. Compare karne se saved list kabhi change nahi hoti.")}
            </p>
            <CompareTray
              labels={compareLabels} message={compare.message}
              onRemove={(id) => compare.toggle(id, compareLabels.maxThree)} onClear={compare.clear}
              items={compare.ids.map((id) => alerts.find((a) => `saved-${a.id}` === id)).filter(Boolean)
                .map((a) => savedCompareItem(a as (typeof saved)[number]))}
            />
          </>
        )}
        <button type="button" onClick={downloadCalendar}
          className="mt-3 flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl bg-[#1d4ed8] px-5 py-3 font-extrabold text-white dark:bg-[#a67c1f] dark:text-[#0b1220]">
          <Download size={20} aria-hidden /> {L("Add all alerts to my phone calendar", "Sab alerts phone calendar mein dalen")}
        </button>
        <p className="mt-2 text-sm text-[var(--dim)]">{L("The calendar file reminds you 7 days before each date. Email/SMS alerts will come with the public launch — we never ask for your password or OTP.", "Calendar file har date se 7 din pehle yaad dilati hai. Email/SMS alerts public launch ke saath ayenge — hum kabhi password ya OTP nahi mangtay.")}</p>
      </section>

      <section className={card}>
        <h2 className="text-xl font-bold">{L("Data freshness — admin view", "Data freshness — admin view")}</h2>
        <StructuredText force className="mt-1 text-sm leading-relaxed text-[var(--dim)]" text={L("Trust-and-calendar rules: every listing shows source + last-checked date; passed-deadline items always show CLOSED to users (never open, never near-deadline); work channels re-checked daily (hidden after 7 days unchecked); fees older than 45 days must be re-checked before presenting as current. Daily refresh searches official visa, scholarship and job sources.",
             "Trust-and-calendar rules: har listing par source + last-checked date; guzri deadline wali items users ko hamesha BAND dikhti hain (open ya near-deadline kabhi nahi); work channels roz re-check (7 din unchecked hon to hide); 45 din se purani fees current kehne se pehle re-check lazmi. Daily refresh official visa, scholarship aur job sources search karta hai.")} />
        <ul className="mt-3 space-y-2">
          {STUDY.map((s) => (
            <li key={s.id} className="rounded-2xl border border-[var(--border)] p-3">
              <p className="font-bold leading-snug">{displayTitle(s)}</p>
              <dl className="mt-2 space-y-2 text-sm">
                <FactRow label={L("Deadline / apply timing", "Deadline / apply timing")} text={studyDeadlineFee(s).deadline} />
                <FactRow label={L("Applying fee", "Applying fee")} text={studyDeadlineFee(s).applicationFee} />
                <FactRow label={L("Last checked", "Last check")} text={s.lastChecked} />
              </dl>
              <p className="mt-2 text-sm">{isFullyExpired(s) ? <span className="font-bold text-[var(--red)]">{L("CLOSED — deadline passed", "BAND — deadline guzar gayi")}</span> : <span className="font-bold text-[var(--teal)]">{effectiveStatus(s)}</span>}</p>
              <ListingWarning warning={displayWarning(s)} className="mt-2 text-sm" />
            </li>
          ))}
          {JOB_CHANNELS.map((j) => (
            <li key={j.id} className="rounded-2xl border border-[var(--border)] p-3">
              <p className="font-bold leading-snug">{j.title}</p>
              <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">
                <strong>{L("Deadline / apply timing", "Deadline / apply timing")}:</strong> {jobDeadlineFee(j).deadline} ·{" "}
                <strong>{L("Applying fee", "Applying fee")}:</strong> {jobDeadlineFee(j).applicationFee} ·{" "}
                <strong>{L("Last checked", "Last check")}:</strong> {j.lastChecked} ·{" "}
                <span className="font-bold text-[var(--teal)]">{L("Live", "Live")}</span>
              </p>
            </li>
          ))}
        </ul>
        <p className="mt-2 text-xs text-[var(--dim)]">{expiredStudy.length} {L("study listings have a passed deadline and show CLOSED to users.", "study listings ki deadline guzar chuki hai aur woh users ko BAND dikhti hain.")}</p>
      </section>
    </div>
  );
}
