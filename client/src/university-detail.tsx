// University detail page (31 Dec 2026): one professional profile
// for a searched university — admissions status, subjects, levels,
// funding type, deadline + applying fee, step-by-step official
// apply links, favourite, compare, share and deadline-alert opt-in.
//
// Honesty rules (same as the whole system):
// - Verified facts come only from catalogue routes joined by
//   university-detail-core; everything else says check official.
// - Funding is never claimed from the directory alone.
// - Deadline/fee sit immediately before every official link.
// - Share sends the university's official link + summary text,
//   never this page's own address.
import { useEffect, useMemo, useRef, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import {
  ArrowLeft, BellRing, Bookmark, BookmarkCheck, Building2,
  ExternalLink, GraduationCap, Share2, ShieldAlert,
} from "lucide-react";
import { api, getSessionToken } from "./api";
import { actionFields } from "@hatch/space-sdk/fields" with { type: "macro" };
import type { Actions } from "../../server/src/actions";
import {
  FUNDING_LABELS, displayDeadlineNote, displayTitle, displayWarning,
  effectiveDeadline, effectiveStatus, fundingKind, fundingTags,
  studySector, type StudyListing, listingDeadlinePassed } from "./catalogue";
import { pick, type LFn, type Lang, type Quad } from "./i18n";
import { CompareButton, ListingWarning, defaultCompareLabels, type CompareItem } from "./compare";
import { DeadlineFeeBox, DIRECTORY_UNIVERSITY_FACTS, studyDeadlineFee } from "./deadline-fee";
import { FactRow, StructuredText } from "./structured-text";
import { StepByStepLinks, studyStepLinks, universityStepLinks } from "./step-links";
import { scopedGet, scopedSet } from "./device-owner";
import {
  routeAdmissionState, shortFundingLabel, summarizeUniversity,
  type AdmissionState, type UniversityProfile,
} from "./university-detail-core";

const FIELDS = actionFields<typeof Actions>();
const WHED_URL = "https://whed.net/home.php";
const card = "rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-sm";
const chip = "inline-flex min-h-11 items-center rounded-full bg-[var(--surface2)] px-3 py-2 text-xs font-extrabold";
const inputCls = "w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-3 text-base outline-none";

export interface SavedRef { kind: string; refId: string }

export function universityProfileKey(p: Pick<UniversityProfile, "name" | "country">): string {
  return `uni:${p.name}|${p.country}`.slice(0, 120);
}

export function admissionLabel(state: AdmissionState, L: LFn): string {
  switch (state) {
    case "open": return L("Admissions open — verified route", "Admissions open — verified route");
    case "upcoming": return L("Upcoming — not open yet", "Upcoming — abhi open nahi");
    case "closed": return L("Closed — verified route", "Band — verified route");
    case "discontinued": return L("Discontinued — do not apply", "Discontinued — apply na karein");
    case "not-open-pakistan": return L("Not open to Pakistan", "Pakistan ke liye open nahi");
    case "check-official": return L("Admissions: Check Official", "Admissions: Check Official");
  }
}

function admissionChipClass(state: AdmissionState): string {
  switch (state) {
    case "open": return "bg-[#15803d] text-white";
    case "upcoming": return "bg-[#1d4ed8] text-white dark:bg-[#a67c1f] dark:text-[#0b1220]";
    case "closed":
    case "discontinued":
    case "not-open-pakistan": return "bg-[#b3261e] text-white";
    case "check-official": return "bg-[#a67c1f]/25 text-[var(--amber)]";
  }
}

export function SaveButton(props: {
  L: LFn; saved: SavedRef[]; invalidate?: () => void;
  kind: string; refId: string; title: string; deadline: string | null;
}) {
  const [error, setError] = useState("");
  const isSaved = props.saved.some((s) => s.kind === props.kind && s.refId === props.refId);
  const mut = useMutation({
    mutationFn: () => api.toggleSaved({
      token: getSessionToken() || undefined, kind: props.kind,
      refId: props.refId, title: props.title.slice(0, 200), deadline: props.deadline,
    }),
    onSuccess: () => setError(""),
    onError: (e) => setError(e instanceof Error ? e.message
      : props.L("Could not save. Please try again.", "Save nahi hua. Dobara koshish karein.")),
    onSettled: () => props.invalidate?.(),
  });
  return (
    <span className="inline-flex flex-col items-start gap-1">
      <button type="button" disabled={mut.isPending} onClick={() => mut.mutate()}
        aria-label={isSaved ? `Remove from Favourites ${props.title}` : `Add to Favourites ${props.title}`}
        aria-pressed={isSaved}
        className={`flex min-h-11 items-center gap-1.5 rounded-xl border px-3 py-2.5 text-sm font-bold ${isSaved ? "border-[#a67c1f] bg-[#a67c1f]/15" : "border-[var(--border)]"}`}>
        {isSaved ? <BookmarkCheck size={16} aria-hidden /> : <Bookmark size={16} aria-hidden />}
        {isSaved ? props.L("In Favourites", "Favourites mein hai") : props.L("Add to Favourites", "Favourites mein dalen")}
      </button>
      {error && <span role="alert" className="text-sm font-bold text-[var(--red)]">{error}</span>}
    </span>
  );
}

function officialUrlOf(p: UniversityProfile): string {
  return p.webPages[0] ?? (p.domains[0] ? `https://${p.domains[0]}` : "");
}

function domainLabel(url: string): string {
  try { return new URL(url).hostname.replace(/^www\./, ""); }
  catch { return url; }
}

export function ShareDetailsButton(props: { L: LFn; profile: UniversityProfile }) {
  const { L, profile } = props;
  const [status, setStatus] = useState("");
  const summary = useMemo(() => summarizeUniversity(profile), [profile]);
  const share = async () => {
    const url = officialUrlOf(profile);
    const text = [
      `${profile.name} — ${profile.country}`,
      `${L("Admissions", "Admissions")}: ${admissionLabel(summary.admission, L)}`,
      `${L("Funding", "Funding")}: ${summary.fundingLabels.join(" · ") || "Check Official"}`,
      `${L("Deadline", "Deadline")}: ${summary.deadlineText}`,
      `${L("Applying fee", "Applying fee")}: ${summary.applicationFeeText}`,
      url ? `${L("Official website", "Official website")}: ${url}` : "",
      L("Apply yourself on the official website. No agent.", "Official website par khud apply karein. Agent nahi."),
    ].filter(Boolean).join("\n");
    try {
      if (navigator.share) {
        await navigator.share({ title: profile.name, text, ...(url ? { url } : {}) });
        setStatus(L("Shared.", "Share ho gaya."));
        return;
      }
      await navigator.clipboard.writeText(text);
      setStatus(L("Details copied — paste anywhere to share.", "Details copy ho gayi — kahin bhi paste karke share karein."));
    } catch {
      setStatus(L("Share was cancelled or is not available on this device.", "Share cancel ho gaya ya is device par available nahi."));
    }
  };
  return (
    <span className="inline-flex flex-col items-start gap-1">
      <button type="button" onClick={() => void share()}
        aria-label={`${L("Share details", "Details share karein")}: ${profile.name}`}
        className="flex min-h-11 items-center gap-1.5 rounded-xl border border-[var(--border)] px-3 py-2.5 text-sm font-bold">
        <Share2 size={16} aria-hidden /> {L("Share details", "Details share karein")}
      </button>
      {status && <span role="status" className="text-sm font-semibold text-[var(--dim)]">{status}</span>}
    </span>
  );
}

export function universityCompareItem(p: UniversityProfile, L: LFn): CompareItem {
  const summary = summarizeUniversity(p);
  const url = officialUrlOf(p);
  const check = L("Check official page", "Official page check karein");
  return {
    id: universityProfileKey(p),
    title: p.name,
    subtitle: `${p.country}${p.stateProvince ? ` · ${p.stateProvince}` : ""}`,
    rows: [
      { label: L("Country", "Mulk"), value: p.country },
      { label: L("Admissions", "Admissions"), value: admissionLabel(summary.admission, L) },
      { label: L("Funding type", "Funding type"), value: summary.fundingLabels.join(" · ") || "Check Official" },
      { label: L("Subjects (verified routes)", "Subjects (verified routes)"), value: summary.subjects.join(", ") || check },
      { label: L("Levels (verified routes)", "Levels (verified routes)"), value: summary.levels.join(" / ") || check },
      { label: L("Verified routes here", "Yahan verified routes"), value: String(summary.routes.length) },
    ],
    url,
    source: summary.routes.length
      ? summary.routes.map((s) => `${s.source} (${L("checked", "check")}: ${s.lastChecked})`).join(" · ")
      : L("Hipo university directory — official website only; programme/funding check official.",
          "Hipo university directory — sirf official website; programme/funding official check karein."),
    deadline: summary.nearestDeadline,
    deadlineStatus: summary.admission === "check-official" ? "unconfirmed" : summary.admission,
    deadlineText: summary.deadlineText,
    applicationFee: summary.applicationFeeText,
  };
}

export function routeCompareItem(s: StudyListing, L: LFn): CompareItem {
  const facts = studyDeadlineFee(s);
  return {
    id: s.id,
    title: displayTitle(s),
    subtitle: `${s.institution} · ${s.country}`,
    rows: [
      { label: L("Country", "Mulk"), value: s.country },
      { label: L("Level", "Level"), value: s.level },
      { label: L("Funding type", "Funding type"), value: `${shortFundingLabel(fundingKind(s))} — ${FUNDING_LABELS[fundingKind(s)]}` },
      { label: L("Subjects", "Subjects"), value: [...s.subjects, ...(s.fieldTags ?? [])].join(", ") },
      { label: L("English / IELTS", "English / IELTS"), value: s.ielts },
    ],
    url: s.url,
    source: `${s.source} (${L("checked", "check")}: ${s.lastChecked})`,
    deadline: effectiveDeadline(s),
    deadlineStatus: effectiveStatus(s),
    deadlineChipLabel: s.deadlineChipLabel,
    deadlineText: facts.deadline,
    applicationFee: facts.applicationFee,
    warning: displayWarning(s),
  };
}

/** Deadline-alert opt-in for this exact university. Consent is
 *  explicit, the criteria carry the university + route ids, and the
 *  copy stays honest: verification/provider at public launch. */
function DeadlineAlertForm(props: { L: LFn; profile: UniversityProfile }) {
  const { L, profile } = props;
  const summary = useMemo(() => summarizeUniversity(profile), [profile]);
  const [email, setEmail] = useState("");
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState("");
  const subscribe = useMutation({
    mutationFn: () => api.subscribeEmailAlerts({
      email: email.trim(),
      purpose: "study",
      destination: profile.country.slice(0, 80),
      nationality: "",
      criteriaJson: JSON.stringify({
        university: profile.name,
        country: profile.country,
        routeIds: summary.routes.map((s) => s.id),
        nearestDeadline: summary.nearestDeadline,
      }).slice(0, 4000),
      consent: true,
    }),
    onSuccess: (res) => {
      // Keep an existing unsubscribe token; never overwrite it with
      // a token for a different subscription.
      if (res.unsubscribeToken && !scopedGet("visa-alert-unsubscribe-token")) {
        scopedSet("visa-alert-unsubscribe-token", res.unsubscribeToken);
      }
      setError("");
      setDone(res.status === "saved_on_device"
        ? L(`Saved on this device only for ${profile.name}. This copy has no server, so no email group yet — save again on the live website at launch. Nothing was sent.`,
            `${profile.name} ke liye sirf isi device par save hua. Is copy ke paas server nahi, is liye email group abhi nahi — launch par live website par dobara save karein. Kuch bheja nahi gaya.`)
        : L(`Deadline-alert request saved for ${profile.name} (${profile.country}). A verification email will confirm this address when the email system goes live at public launch — until then nothing is sent. You can unsubscribe any time from My Data.`,
            `${profile.name} (${profile.country}) ke liye deadline-alert request save ho gayi. Public launch par email system live hone par verification email se address confirm hoga — tab tak kuch bheja nahi jata. My Data se kabhi bhi unsubscribe kar sakte hain.`));
    },
    onError: (e) => setError(e instanceof Error ? e.message
      : L("Could not save. Check the email and try again.", "Save nahi hua. Email check karke dobara koshish karein.")),
  });
  const submit = () => {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError(L("Please write a correct email address.", "Baraye meharbani sahi email likhein."));
      return;
    }
    if (!consent) {
      setError(L("Please tick the consent box first — we only email people who ask.",
        "Baraye meharbani pehle consent box tick karein — hum sirf unhi ko email karte hain jo kehte hain."));
      return;
    }
    setError("");
    subscribe.mutate();
  };
  return (
    <section className={card} aria-label={L(`Deadline alerts for ${profile.name}`, `${profile.name} ke deadline alerts`)}>
      <h3 className="flex items-center gap-2 text-xl font-extrabold">
        <BellRing size={22} aria-hidden className="shrink-0 text-[var(--gold)]" />
        {L("Deadline alerts for this university", "Is university ke deadline alerts")}
      </h3>
      <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">
        {L(`Optional. Get follow-up emails for ${profile.name} (${profile.country}) deadlines and next steps. Free, no agent, unsubscribe any time.`,
           `Optional hai. ${profile.name} (${profile.country}) ki deadlines aur next steps ki follow-up emails lein. Free, agent nahi, kabhi bhi unsubscribe karein.`)}
      </p>
      <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_auto]">
        <label className="block">
          <span className="mb-1 block text-sm font-bold">{L("Email", "Email")}</span>
          <input {...FIELDS.subscribeEmailAlerts.email} autoComplete="email" value={email}
            onChange={(e) => setEmail(e.target.value)}
            aria-label={L(`Email for ${profile.name} deadline alerts`, `${profile.name} deadline alerts ke liye email`)}
            placeholder="you@example.com" className={inputCls} />
        </label>
        <button type="button" onClick={submit} disabled={subscribe.isPending}
          aria-label={L(`Save deadline alerts for ${profile.name}`, `${profile.name} ke deadline alerts save karein`)}
          className="min-h-11 self-end rounded-2xl bg-[#1d4ed8] px-5 py-3 font-extrabold text-white dark:bg-[#a67c1f] dark:text-[#0b1220]">
          {subscribe.isPending ? L("Saving…", "Save ho raha hai…") : L("Alert me", "Mujhe alert karein")}
        </button>
      </div>
      <label className="mt-3 flex items-start gap-2.5 text-[15px] leading-relaxed">
        <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)}
          className="mt-1 h-5 w-5 shrink-0"
          aria-label={L("Yes, email me deadline alerts for this university", "Haan, is university ke deadline alerts email karein")} />
        <span>{L("Yes, email me deadline and next-step follow-ups for this university. I can unsubscribe any time.",
          "Haan, is university ki deadline aur next-step follow-up emails bhejein. Mein kabhi bhi unsubscribe kar sakta/sakti hoon.")}</span>
      </label>
      {error && <p role="alert" className="mt-3 rounded-xl bg-[#b91c1c]/10 p-3 font-semibold text-[var(--red)]">{error}</p>}
      {done && <p role="status" className="mt-3 rounded-xl bg-[#15803d]/10 p-3 font-semibold leading-relaxed text-[var(--teal)]">{done}</p>}
    </section>
  );
}

function RouteDetailCard(props: {
  s: StudyListing; L: LFn; lang: Lang; saved: SavedRef[];
  invalidate?: () => void; compareIds: string[];
  onToggleCompare: (item: CompareItem) => void;
}) {
  const { s, L, lang } = props;
  const P = (q: Quad) => pick(lang, q);
  const state = routeAdmissionState(s);
  const status = effectiveStatus(s);
  const compareLabels = defaultCompareLabels(L);
  return (
    <article className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h4 className="min-w-0 flex-1 text-lg font-extrabold">{displayTitle(s)}</h4>
        <SaveButton L={L} saved={props.saved} invalidate={props.invalidate}
          kind="study" refId={s.id} title={displayTitle(s)} deadline={effectiveDeadline(s)} />
      </div>
      <div className="mt-2 flex flex-wrap gap-1.5">
        <span className={`${chip} ${admissionChipClass(state)}`}>{admissionLabel(state, L)}</span>
        <span className={`${chip} bg-[#a67c1f]/20 text-[var(--amber)]`}>{shortFundingLabel(fundingKind(s))}</span>
        <span className={chip}>{FUNDING_LABELS[fundingKind(s)]}</span>
        {fundingTags(s).map((t) => <span key={t} className={chip}>{t}</span>)}
        <span className={`${chip} bg-[#1d4ed8] text-white dark:bg-[#a67c1f] dark:text-[#0b1220]`}>{s.country}</span>
        <span className={chip}>{s.level}</span>
        <span className={chip}>{studySector(s) === "private"
          ? L("Private university", "Private university")
          : L("Government / public", "Government / public")}</span>
      </div>
      <dl className="mt-3 grid gap-3 rounded-2xl bg-[var(--surface2)] p-4 sm:grid-cols-2">
        <FactRow label={L("Subjects offered in this route", "Is route mein subjects")}
          text={[...s.subjects, ...(s.fieldTags ?? []), ...(s.medicalFields ?? [])].join(", ")} />
        <FactRow label={L("Deadline details", "Deadline ki tafseel")} text={displayDeadlineNote(s)} />
        <FactRow label={L("Funding — verified wording", "Funding — verified wording")} text={s.funding} />
        <FactRow label={L("Tuition / total cost (not applying fee)", "Tuition / total cost (applying fee nahi)")}
          text={s.tuitionNote ?? L("Not stated here — check the official programme page. Tuition is not the applying fee.",
            "Yahan likha nahi — official programme page check karein. Tuition applying fee nahi hoti.")} />
        <FactRow label={L("Eligibility", "Eligibility")} text={s.eligibility} />
        <FactRow label={L("English / marks", "English / marks")}
          text={`${L("English/IELTS", "English/IELTS")}: ${s.ielts}${s.minMarks !== null ? ` · ${L("Minimum marks stated", "Minimum marks likhe hain")}: ${s.minMarks}%` : ` · ${L("Minimum marks: check official programme page", "Minimum marks: official programme page check karein")}`}`} />
        <FactRow label={L("Recognition", "Recognition")}
          text={s.recognitionNote ?? L("Check WHED and HEC/PM&DC equivalence before paying any deposit.",
            "Deposit dene se pehle WHED aur HEC/PM&DC equivalence check karein.")} />
        <FactRow label={L("Source", "Source")}
          text={`${s.source}. ${L("Last checked", "Aakhri check")}: ${s.lastChecked}`} />
      </dl>
      <ListingWarning warning={displayWarning(s)} className="mt-3 text-base" />
      <div className="mt-3">
        <h5 className="text-base font-extrabold">{L("How to apply — route steps", "Apply kaise karein — route steps")}</h5>
        <ol className="mt-2 space-y-2">
          {s.steps.map((step, i) => (
            <li key={`${i}-${step.slice(0, 24)}`} className="flex gap-2.5">
              <span aria-hidden className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#1d4ed8] text-sm font-extrabold text-white dark:bg-[#a67c1f] dark:text-[#0b1220]">{i + 1}</span>
              <StructuredText text={step} className="min-w-0 flex-1 text-sm" />
            </li>
          ))}
        </ol>
      </div>
      <DeadlineFeeBox facts={studyDeadlineFee(s)} L={L} compact className="mt-3" />
      <StepByStepLinks lang={lang} className="mt-3" steps={studyStepLinks(s)} />
      <div className="mt-3 flex flex-wrap items-start gap-2">
        <CompareButton active={props.compareIds.includes(s.id)} title={displayTitle(s)}
          labels={compareLabels} onToggle={() => props.onToggleCompare(routeCompareItem(s, L))} />
      </div>
      {status === "closed" || status === "discontinued" || status === "upcoming" || status === "not-open-pakistan" ? (
        <p role="alert" className="mt-3 rounded-xl bg-[#a51f18]/10 p-3 font-extrabold text-[var(--red)]">
          {status === "discontinued"
            ? L("DISCONTINUED — no applications are accepted. Do not apply or pay anyone for this route.",
                "DISCONTINUED — applications nahi li ja rahi. Is route ke liye apply ya payment kisi ko na karein.")
            : status === "upcoming"
              ? L("UPCOMING — not open to apply today. Check the official page for the exact opening date.",
                  "UPCOMING — aaj apply open nahi. Exact opening date official page par check karein.")
              : status === "not-open-pakistan"
                ? L("NOT OPEN TO PAKISTAN — do not apply or pay anyone for this route.",
                    "PAKISTAN KE LIYE OPEN NAHI — is route ke liye apply ya payment kisi ko na karein.")
                : <>CLOSED — {listingDeadlinePassed(s)
                    ? L("deadline passed. Prepare for the next cycle; never pay anyone promising a place now.",
                        "deadline guzar gayi. Agli dafa ki tayari karein; ab jagah ka wada karne walay ko paisay kabhi na dein.")
                    : L("currently closed; prepare for the next cycle and check the official page.",
                        "abhi band hai; agli dafa ki tayari karein aur official page check karein.")}</>}
        </p>
      ) : (
        <a href={s.url} target="_blank" rel="noreferrer"
          aria-label={`${L("Apply yourself on official site", "Official site par khud apply karein")}: ${displayTitle(s)} (${domainLabel(s.url)})`}
          className="mt-3 flex min-h-11 items-center justify-between gap-3 rounded-xl bg-[#1d4ed8] px-4 py-3 font-extrabold text-white dark:bg-[#a67c1f] dark:text-[#0b1220]">
          <span>{status === "unconfirmed"
            ? L("Official site — check deadline, then apply there", "Official site — deadline check karein, phir wahan apply karein")
            : L("Apply yourself on official site", "Official site par khud apply karein")} · <bdi dir="ltr">{domainLabel(s.url)}</bdi></span>
          <ExternalLink size={16} className="shrink-0" aria-hidden />
        </a>
      )}
      <p className="mt-2 text-sm font-semibold text-[var(--dim)]">
        {P(["Guidance only — you apply and pay yourself on the official site. No agent, no guarantee.",
            "Sirf guidance hai — apply aur payment official site par khud karein. Agent nahi, guarantee nahi.",
            "صرف رہنمائی ہے — اپلائی اور ادائیگی سرکاری سائٹ پر خود کریں۔",
            "إرشاد فقط — قدّم وادفع بنفسك في الموقع الرسمي."])}
      </p>
    </article>
  );
}

export function UniversityDetail(props: {
  profile: UniversityProfile;
  L: LFn;
  lang: Lang;
  saved: SavedRef[];
  invalidate?: () => void;
  residence: string;
  directoryFetchedAt?: string;
  compareIds: string[];
  onToggleCompare: (item: CompareItem) => void;
  onBack: () => void;
}) {
  const { profile, L, lang } = props;
  const P = (q: Quad) => pick(lang, q);
  const summary = useMemo(() => summarizeUniversity(profile), [profile]);
  const url = officialUrlOf(profile);
  const headingRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "auto" });
    headingRef.current?.focus({ preventScroll: true });
  }, [profile.name, profile.country]);
  const checkOfficial = L("Check Official", "Check Official");
  const compareLabels = defaultCompareLabels(L);

  return (
    <div className="mt-5 space-y-5">
      <button type="button" onClick={props.onBack}
        aria-label={L("Back to university search results", "University search results par wapas")}
        className="flex min-h-11 items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-2.5 font-extrabold">
        <ArrowLeft size={18} aria-hidden /> {L("Back to results", "Results par wapas")}
      </button>

      <section className="rounded-3xl bg-[#1d4ed8] p-5 text-white shadow-lg sm:p-6"
        aria-label={`${profile.name} — ${profile.country}`}>
        <h2 ref={headingRef} tabIndex={-1}
          className="flex items-start gap-2 text-2xl font-extrabold leading-tight outline-none">
          <Building2 className="mt-1 shrink-0 text-[#d9b45c]" aria-hidden />
          <span className="min-w-0">{profile.name}</span>
        </h2>
        <p className="mt-2 font-semibold text-white/90">
          {profile.country}{profile.stateProvince ? ` · ${profile.stateProvince}` : ""}
          {url ? <> · <bdi dir="ltr">{domainLabel(url)}</bdi></> : null}
        </p>
        <div className="mt-3 flex flex-wrap gap-1.5">
          <span className={`inline-flex min-h-11 items-center rounded-full px-3 py-2 text-xs font-extrabold ${admissionChipClass(summary.admission)}`}>
            {admissionLabel(summary.admission, L)}
          </span>
          {(summary.fundingLabels.length ? summary.fundingLabels : [checkOfficial]).map((f) => (
            <span key={f} className="inline-flex min-h-11 items-center rounded-full bg-[#d9b45c] px-3 py-2 text-xs font-extrabold text-[#1d4ed8]">{f}</span>
          ))}
          <span className="inline-flex min-h-11 items-center rounded-full bg-white/15 px-3 py-2 text-xs font-extrabold">
            {summary.routes.length
              ? L(`${summary.routes.length} verified route(s) in Viyora`, `Viyora mein ${summary.routes.length} verified route`)
              : L("Directory university — details check official", "Directory university — details official check karein")}
          </span>
        </div>
        <div className="mt-4 flex flex-wrap items-start gap-2 [&_button]:bg-white [&_button]:text-[#1d4ed8]">
          <SaveButton L={L} saved={props.saved} invalidate={props.invalidate} kind="university"
            refId={`${profile.name}|${profile.country}`.slice(0, 80)}
            title={profile.name} deadline={summary.nearestDeadline} />
          <CompareButton active={props.compareIds.includes(universityProfileKey(profile))}
            title={profile.name} labels={compareLabels}
            onToggle={() => props.onToggleCompare(universityCompareItem(profile, L))} />
          <ShareDetailsButton L={L} profile={profile} />
        </div>
      </section>

      <section className={card} aria-label={L(`${profile.name} at a glance`, `${profile.name} ek nazar mein`)}>
        <h3 className="flex items-center gap-2 text-xl font-extrabold">
          <GraduationCap size={22} aria-hidden className="shrink-0 text-[var(--gold)]" />
          {L("At a glance", "Ek nazar mein")}
        </h3>
        <dl className="mt-3 grid gap-3 rounded-2xl bg-[var(--surface2)] p-4 sm:grid-cols-2">
          <FactRow label={L("Country", "Mulk")} text={profile.country} strong />
          <FactRow label={L("City / state", "Sheher / state")}
            text={profile.stateProvince
              ? `${profile.stateProvince} (${L("state/province in directory; exact city/campus check official", "directory mein state/province; exact sheher/campus official check karein")})`
              : L("Not stated in directory — check the official university website.", "Directory mein likha nahi — official university website check karein.")} />
          <FactRow label={L("Official website", "Official website")}
            text={url || L("Not listed in directory — search the exact official name and verify the domain before applying.",
              "Directory mein likhi nahi — exact official naam search karke domain verify karein, phir apply karein.")} />
          <FactRow label={L("Admissions", "Admissions")}
            text={summary.routes.length
              ? `${admissionLabel(summary.admission, L)} (${summary.openRoutes} ${L("open verified route(s)", "open verified route")})`
              : L("Check Official — the directory does not state admission dates. Open Admissions / Apply on the official website.",
                  "Check Official — directory admission dates nahi batati. Official website par Admissions / Apply kholein.")} strong />
          <FactRow label={L("Funding type", "Funding type")}
            text={summary.fundingLabels.length
              ? summary.fundingLabels.join(" · ")
              : L("Check Official — the directory does not state funding, so fully/partially/self-funded is not claimed here.",
                  "Check Official — directory funding nahi batati, is liye fully/partially/self-funded ka dawa yahan nahi hai.")} strong />
          <FactRow label={L("Levels", "Levels")}
            text={summary.levels.length
              ? `${summary.levels.join(" / ")} (${L("in verified routes below", "neeche verified routes mein")})`
              : L("Check Official — Bachelor/Master/PhD availability is programme-specific on the official website.",
                  "Check Official — Bachelor/Master/PhD har programme ke hisab se official website par hai.")} />
        </dl>
        <div className="mt-4">
          <h4 className="text-base font-extrabold">
            {L("Subjects offered", "Subjects jo offer ho rahe hain")}
          </h4>
          {summary.subjects.length ? (
            <>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {summary.subjects.map((subject) => <span key={subject} className={chip}>{subject}</span>)}
              </div>
              <p className="mt-2 text-sm font-semibold leading-relaxed text-[var(--dim)]">
                {L("These subjects are from the verified routes below — not the university's full catalogue. Confirm your exact programme on the official website.",
                   "Ye subjects neeche verified routes se hain — university ki poori catalogue nahi. Exact programme official website par confirm karein.")}
              </p>
            </>
          ) : (
            <p className="mt-1 leading-relaxed text-[var(--dim)]">
              {L("Check Official — the directory does not list subjects, so no subject is claimed here. Open the official programme finder on the university website.",
                 "Check Official — directory subjects nahi batati, is liye yahan koi subject claim nahi hai. University website par official programme finder kholein.")}
            </p>
          )}
        </div>
        <DeadlineFeeBox
          facts={{ deadline: summary.deadlineText, applicationFee: summary.applicationFeeText }}
          L={L} compact className="mt-4" />
        {url ? (
          <a href={url} target="_blank" rel="noreferrer"
            aria-label={`${L("Official university website — find Admissions / Apply there", "Official university website — wahan Admissions / Apply dhoondhein")}: ${profile.name} (${domainLabel(url)})`}
            className="mt-3 flex min-h-11 items-center justify-between gap-3 rounded-xl bg-[#1d4ed8] px-4 py-3 font-extrabold text-white dark:bg-[#a67c1f] dark:text-[#0b1220]">
            <span>{L("Official university website — find Admissions / Apply there",
              "Official university website — wahan Admissions / Apply dhoondhein")} · <bdi dir="ltr">{domainLabel(url)}</bdi></span>
            <ExternalLink size={16} className="shrink-0" aria-hidden />
          </a>
        ) : (
          <p role="alert" className="mt-3 rounded-xl bg-[#8a5705]/10 p-3 font-bold text-[var(--amber)]">
            {L("Official website not listed in directory source — search the university's exact official name and verify the domain before applying.",
               "Directory source mein official website likhi nahi — university ka exact official naam search karke domain verify karein, phir apply karein.")}
          </p>
        )}
      </section>

      {summary.routes.length ? (
        <section className={card} aria-label={L(`Verified routes at ${profile.name}`, `${profile.name} ke verified routes`)}>
          <h3 className="text-xl font-extrabold">
            {P(["Verified routes — deadline, funding, apply steps", "Verified routes — deadline, funding, apply steps",
              "تصدیق شدہ راستے — آخری تاریخ، فنڈنگ، اپلائی قدم", "مسارات موثقة — الموعد والتمويل وخطوات التقديم"])}
          </h3>
          <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">
            {L("Each route below was checked on its official source. A route keeps its own stated country — a consortium route is labelled with its consortium country, never mixed into another country.",
               "Neeche har route apne official source par check hua hai. Har route apna likha mulk rakhta hai — consortium route par consortium ka mulk hi likha hai, doosray mulk mein mix nahi hota.")}
          </p>
          <div className="mt-4 space-y-4">
            {summary.routes.map((s) => (
              <RouteDetailCard key={s.id} s={s} L={L} lang={lang} saved={props.saved}
                invalidate={props.invalidate} compareIds={props.compareIds}
                onToggleCompare={props.onToggleCompare} />
            ))}
          </div>
        </section>
      ) : (
        <section className={card} aria-label={L(`How to apply to ${profile.name}`, `${profile.name} mein apply kaise karein`)}>
          <h3 className="text-xl font-extrabold">
            {L("How to apply — step by step", "Apply kaise karein — step by step")}
          </h3>
          <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">
            {L("No verified Viyora route is loaded for this exact university yet, so deadline, subjects and funding stay Check Official — nothing is guessed. Follow these official steps in order.",
               "Is exact university ke liye verified Viyora route abhi loaded nahi, is liye deadline, subjects aur funding Check Official hain — andaza kuch nahi. Ye official steps isi order mein follow karein.")}
          </p>
          <StepByStepLinks lang={lang} className="mt-3"
            steps={universityStepLinks({
              name: profile.name, url, country: profile.country,
              residence: props.residence, facts: DIRECTORY_UNIVERSITY_FACTS,
            })} />
        </section>
      )}

      <DeadlineAlertForm L={L} profile={profile} />

      <section className="rounded-3xl bg-[#8a5705]/10 p-5 leading-relaxed"
        aria-label={L("Recognition and source", "Recognition aur source")}>
        <p className="flex items-center gap-2 font-extrabold text-[var(--amber)]">
          <ShieldAlert size={18} aria-hidden /> {L("Recognition warning", "Recognition warning")}
        </p>
        <StructuredText force className="mt-1 text-sm leading-relaxed"
          text={L("A listing here does not prove a degree is recognised in Pakistan. Before paying, check the institution on WHED (IAU/UNESCO) and confirm HEC equivalence — and PM&DC/council rules for medical/dental degrees.",
            "Yahan listing ka matlab ye nahi ke degree Pakistan mein recognised hai. Paisay dene se pehle WHED (IAU/UNESCO) par institution check karein aur HEC equivalence confirm karein — medical/dental ke liye PM&DC/council rules bhi.")} />
        <a href={WHED_URL} target="_blank" rel="noreferrer"
          className="mt-2 inline-flex min-h-11 items-center gap-1.5 font-extrabold underline decoration-[#a67c1f] decoration-2 underline-offset-2">
          {L("Check recognition on WHED", "WHED par recognition check karein")} · <bdi dir="ltr">whed.net</bdi>
          <ExternalLink size={15} aria-hidden />
        </a>
        <p className="mt-2 text-sm font-semibold text-[var(--dim)]">
          {profile.sourceKind === "directory"
            ? <>{L("Source: Hipo university-domains-list (MIT licence)", "Source: Hipo university-domains-list (MIT licence)")}
                {props.directoryFetchedAt
                  ? <> · {L("Directory checked:", "Directory check ki gayi:")}{" "}
                      <strong>{new Date(props.directoryFetchedAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}</strong></>
                  : null}
                {summary.routes.length
                  ? <> · {L("Verified routes checked on their official sources (dates on each route).",
                        "Verified routes apne official sources par check hue (dates har route par hain).")}</>
                  : null}</>
            : L("Source: verified catalogue route(s) above, each with its official source and last-checked date.",
                "Source: oopar verified catalogue route, har ek apne official source aur last-checked date ke saath.")}
        </p>
      </section>
    </div>
  );
}
