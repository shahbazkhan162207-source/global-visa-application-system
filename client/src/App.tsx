import { useEffect, useMemo, useRef, useState } from "react";
import { FactRow, StructuredText } from "./structured-text";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { RefreshStatusLine, SafeAreaTopScrim } from "@hatch/space-sdk/client";
import { actionFields } from "@hatch/space-sdk/fields" with { type: "macro" };
import {
  ArrowLeft, BadgeCheck, CalendarClock, CheckCircle2, ChevronDown, ClipboardCheck, ExternalLink,
  FileCheck2, Globe2, GraduationCap, Landmark, ListChecks, MapPinned, MessageCircleQuestion,
  Briefcase, Building2, HeartPulse, Home, MoonStar, Volume2, Plane, RefreshCw, Route, ShieldAlert, ShieldCheck, Sparkles, Trash2, TriangleAlert, Users, Wrench
} from "lucide-react";
import { ALL_LANGS, COUNTRY_PROFILES, LANGUAGES, fmtDate, isRtl, localeForLang, makeL, pick, profileFor, speechLangFor, type Lang, type Quad } from "./i18n";
import type { Actions } from "../../server/src/actions";
import { api, getSessionToken, type ApiResponse } from "./api";
import {
  AlertsAndAdmin, FeesCalculator, FileBuilder, ProfileForm, ScamChecker,
  StudyDoor, VisitDoor, WorkDoor,
} from "./doors";
import { LocalFileBuilder } from "./file-builder";
import { EasyResultGuide, EasyStart, HelpExtras, type EasyDoor } from "./easy-start";
import { RecentlyViewedSection, type RecentlyViewedItem } from "./recently-viewed";
import { countryIso, flagEmoji, loadGlobalContext, regionOf, saveGlobalContext, type GlobalContext } from "./global-flow";
import { countryPhoto } from "./country-photos";
import { PopularCountryCards } from "./country-cards";
import { opportunityCountries, updateCountry } from "./opportunity-countries";
import { FlagCircle } from "./flag-circle";
import { PhotoImg } from "./photo-img";
import { ToolsHub } from "./tools";
import { OfficialWebsites, domainOf } from "./more-features";
import { GlobalUniversities, UserGuide } from "./universities-guide";
import { HajjDoor } from "./hajj";
import { CategoryDoorPage, type CategoryDoor } from "./visa-categories";
import { PersonalReport } from "./personal-report";
import { PopupForm } from "./popup-form";
import { BrandIntro } from "./brand-intro";
import { QualityPanel, flushSignals, queueSignal, trackUsage } from "./quality";
import { FEE_ROUTES, JOB_CHANNELS, STUDY, closingSoonListings, cutoffClosedLabel, cutoffPhaseNote, daysUntil, displayTitle, displayWarning, effectiveDeadline, effectiveDaysLeft, effectiveStatus, isFullyExpired } from "./catalogue";
import { DeadlineFeeBox, RESEARCH_RESULT_FACTS, feeRouteDeadlineFee, guideDeadlineFee, jobDeadlineFee, studyDeadlineFee } from "./deadline-fee";
import { StepByStepLinks, guideStepLinks, studyStepLinks } from "./step-links";
import { DaysLeftChip, ListingWarning, defaultCompareLabels } from "./compare";
import { JourneyTracker } from "./best-of";
import { AdminPanel, EmailAlertsCard, GoogleLoginCard, PrivacySection, SystemStatusCard, TermsCard, useLoginState } from "./privacy";
import { LoginGate } from "./login-gate";
import { AccountHome, type GuideEntry } from "./account-home";
import { InstallAppCard, setupPwa } from "./pwa-install";
import { runLocalAction } from "./local-api";
import { UPDATE_AREAS, updateAreaLabel, updateAreaOf } from "./update-areas-core";
import { extractSalary, sponsorshipLabel } from "../../server/src/automation-core";
import {
  ownerKeyForAccountId, scopedGet, scopedRemove, scopedSet, setDeviceOwnerKey,
} from "./device-owner";
import {
  eligibilityBadge, eligibilityBadgeClass, eligibilityBanner, eligibilityHidesRoute,
  loadEligibilityAnswers, showAllEligibilityBanner, visitEligibility,
} from "./eligibility";
import {
  COUNTRIES, GUIDES, PROFILE_QUESTIONS, PURPOSES, STAGES,
  buildChecklist, guideFor, interviewQuestions, readiness, roadmap,
  type Profile, type Purpose,
} from "./visa-data";

const FIELDS = actionFields<typeof Actions>();

/* Script fonts on demand (performance pass 27 Dec 2026): English and
   Roman Urdu use the phone's system font with zero download. A script
   font stylesheet is added only when that language is chosen, once. */
const SCRIPT_FONTS: Partial<Record<Lang, string>> = {
  ur: "Noto+Nastaliq+Urdu:wght@400;600;700",
  ar: "Noto+Naskh+Arabic:wght@400;600;700",
  ps: "Noto+Naskh+Arabic:wght@400;600;700",
  sd: "Noto+Naskh+Arabic:wght@400;600;700",
  fa: "Noto+Naskh+Arabic:wght@400;600;700",
  bn: "Noto+Sans+Bengali:wght@400;600;700",
  hi: "Noto+Sans+Devanagari:wght@400;600;700",
  pa: "Noto+Sans+Gurmukhi:wght@400;600;700",
  ja: "Noto+Sans+JP:wght@400;600;700",
  zh: "Noto+Sans+SC:wght@400;600;700",
  ko: "Noto+Sans+KR:wght@400;600;700",
  th: "Noto+Sans+Thai:wght@400;600;700",
};
const loadedScriptFonts = new Set<string>();
function ensureScriptFont(lang: Lang) {
  const family = SCRIPT_FONTS[lang];
  if (!family || loadedScriptFonts.has(family) || typeof document === "undefined") return;
  loadedScriptFonts.add(family);
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.href = `https://fonts.googleapis.com/css2?family=${family}&display=swap`;
  document.head.appendChild(link);
}
type Dashboard = ApiResponse<typeof api, "getDashboard">;
type Application = Dashboard["applications"][number];
const purposeLabel = (id: string, L: (en: string, ur: string) => string): string => {
  const p = PURPOSES.find((x) => x.id === id);
  return p ? L(p.en, p.ur) : id;
};
type Tab = "start" | "login" | "result" | "study" | "universities" | "work" | "visit" | "hajj" | CategoryDoor | "official" | "guide" | "tools" | "file" | "my" | "safety" | "privacy" | "updates" | "report";

const EMPTY_PROFILE: Profile = {
  passport: "", funds: "", employment: "", travelHistory: "", refusals: "",
  purposeProof: "", ties: "", language: "", documents: "", sponsor: "", duration: "",
};

/* Residence-first hero start (28 Dec 2026 fix): the hero used to ask
   for a destination before Step 1 asked where the user lives, which
   broke the country-first flow and confused first-time users. The
   hero now has NO destination search and NO second purpose selector:
   it explains the order (residence -> passport -> purpose/destination)
   and one button takes the user to the single EasyStart flow below,
   where residence is Step 1 and destination search only appears
   after residence + passport are known. */
function HeroStart(props: { lang: Lang; residence: string; nationality: string }) {
  const { lang, residence, nationality } = props;
  const currentStep = !residence ? 1 : !nationality ? 2 : 3;
  const steps: { n: number; label: Quad; value: string }[] = [
    {
      n: 1,
      label: ["Which country do you live in now?", "Aap abhi kis mulk mein rehte hain?", "آپ ابھی کس ملک میں رہتے ہیں؟", "في أي بلد تقيم الآن؟"],
      value: residence,
    },
    {
      n: 2,
      label: ["Which country's passport do you have? Your nationality.", "Aap ke paas kis mulk ka passport hai? Aap ki nationality.", "آپ کے پاس کس ملک کا پاسپورٹ ہے؟ آپ کی قومیت۔", "جواز أي بلد لديك؟ جنسيتك."],
      value: nationality,
    },
    {
      n: 3,
      label: ["What do you want?", "Aap kya chahte hain?", "آپ کیا چاہتے ہیں؟", "ماذا تريد؟"],
      value: "",
    },
  ];
  const goToFlow = () => {
    const el = document.getElementById("easy-start");
    if (!el) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
    window.setTimeout(() => el.focus({ preventScroll: true }), reduced ? 0 : 450);
  };
  return (
    <div className="viyora-glass mt-5">
      <div className="flex flex-wrap items-start gap-3">
        <div className="min-w-0 flex-1 basis-64">
          <h2 className="text-[19px] font-extrabold leading-tight text-[#0f2a5c] sm:text-[21px]">
            {pick(lang, ["Start here — answer simple questions", "Yahan se shuru karein — asaan sawalon ke jawab dein", "یہاں سے شروع کریں — آسان سوالوں کے جواب دیں", "ابدأ هنا — أجب عن أسئلة بسيطة"])}
          </h2>
          <StructuredText force className="mt-1.5 text-[14px] font-medium leading-relaxed text-[#334155] sm:text-[15px]" text={pick(lang, [
              "Tell us where you live, your nationality and where you want to go. We show the path — you apply and pay yourself on the official website. No one can guarantee a visa.",
              "Pehle batayein aap kahan rehte hain, aap ki nationality kya hai, phir kahan jana chahte hain. Hum rasta dikhate hain — apply aur payment aap khud official website par karte hain. Visa ki guarantee koi nahi de sakta.",
              "پہلے بتائیں آپ کہاں رہتے ہیں، آپ کی قومیت کیا ہے، پھر کہاں جانا چاہتے ہیں۔ ہم راستہ دکھاتے ہیں — اپلائی اور ادائیگی آپ خود سرکاری ویب سائٹ پر کرتے ہیں۔ ویزا کی ضمانت کوئی نہیں دے سکتا۔",
              "أخبرنا أولاً أين تقيم وما جنسيتك، ثم أين تريد الذهاب. نُريك الطريق — وأنت تقدّم وتدفع بنفسك في الموقع الرسمي. لا أحد يضمن التأشيرة.",
            ])} />
        </div>
        <button type="button" onClick={goToFlow}
          aria-label={pick(lang, [
            currentStep === 1 ? "Continue to Step 1 — which country do you live in now?" : currentStep === 2 ? "Continue to Step 2 — which country's passport do you have?" : "Continue to Step 3 — what do you want?",
            currentStep === 1 ? "Step 1 par jayein — aap abhi kis mulk mein rehte hain?" : currentStep === 2 ? "Step 2 par jayein — aap ke paas kis mulk ka passport hai?" : "Step 3 par jayein — aap kya chahte hain?",
            currentStep === 1 ? "قدم 1 پر جائیں — آپ ابھی کس ملک میں رہتے ہیں؟" : currentStep === 2 ? "قدم 2 پر جائیں — آپ کے پاس کس ملک کا پاسپورٹ ہے؟" : "قدم 3 پر جائیں — آپ کیا چاہتے ہیں؟",
            currentStep === 1 ? "تابع إلى الخطوة 1 — في أي بلد تقيم الآن؟" : currentStep === 2 ? "تابع إلى الخطوة 2 — جواز أي بلد لديك؟" : "تابع إلى الخطوة 3 — ماذا تريد؟",
          ])}
          className="hero-start-btn flex min-h-12 w-full shrink-0 items-center justify-center rounded-xl px-5 py-2.5 text-[15px] font-extrabold sm:w-auto sm:px-6">
          {pick(lang, ["Continue →", "Continue →", "جاری رکھیں ←", "متابعة ←"])}
        </button>
      </div>
      <ol className="mt-3.5 grid gap-2 sm:grid-cols-3" aria-label={pick(lang, ["How it starts", "Shuruaat kaise hoti hai", "آغاز کیسے ہوتا ہے", "كيف تبدأ"])}>
        {steps.map((step) => {
          const done = step.n < currentStep || Boolean(step.value);
          const current = step.n === currentStep;
          return (
            <li key={step.n} aria-current={current ? "step" : undefined}
              className={`flex min-h-[64px] min-w-0 items-start gap-2.5 rounded-xl border px-3 py-2.5 ${current ? "border-[#1d4ed8] bg-[#1d4ed8]/[0.07]" : "border-[#cbd5e1] bg-white/80"}`}>
              <span aria-hidden className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[14px] font-extrabold ${done ? "bg-[#15803d] text-white" : current ? "bg-[#1d4ed8] text-white" : "bg-[#e2e8f0] text-[#475569]"}`}>
                {done ? <CheckCircle2 size={18} aria-hidden /> : step.n}
              </span>
              <span className="min-w-0">
                <span className="block text-[11px] font-extrabold uppercase tracking-wide text-[#64748b]">
                  {pick(lang, [`Step ${step.n}`, `Step ${step.n}`, `قدم ${step.n}`, `الخطوة ${step.n}`])}
                </span>
                <span className="mt-0.5 block text-[13.5px] font-bold leading-snug text-[#0f2a5c]">
                  {step.value || pick(lang, step.label)}
                </span>
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/* Closing-soon strip (28 Dec 2026 upgrade, owner: "best wala upgrade,
   or attractive banao"): the nearest REAL deadlines from the verified
   catalogue, below the residence-first start flow on home, so
   nobody misses a closing date and Step 1 residence stays first.
   Honesty rules: only listings whose effective status is OPEN, only
   the student's OWN deadline (deadlineChipLabel rows — institution /
   course-dependent / unconfirmed dates — never appear here), within
   30 days, soonest first, with NO silent cap (29 Dec 2026: seven
   more Erasmus Mundus programmes closing 14–31 Jan 2027 joined the
   strip; every qualifying card in the 30-day window is shown in
   date order, none silently dropped). Renders
   nothing when none qualify.
   One named exception (29 Dec 2026): Eiffel's institution-only date
   (closingSoonInclude) appears between CSC and Mundus ONLY with its
   bold closingSoonWarning and an "Institution date" pill instead of
   a days-left countdown, so nobody reads 6 Jan as their own date.
   Narrow dates carry a closingSoonNote context line (Mundus
   programme-only, MEXT school-teachers-only) and every card shows
   its catalogue lastChecked date.
   Multi-round fix (29 Dec 2026): a listing with a verified
   nextRoundDeadline (KAUST Round 2, 3 Jan 2027) counts down to that
   round even though its stored deadline is the final round
   (21 Mar 2027) and it carries a deadlineChipLabel — otherwise the
   nearest deadline on the whole catalogue was missing here. After
   that round passes, the card falls back to the final deadline. */
function ClosingSoonStrip(props: {
  lang: Lang;
  onPickCountry: (country: string, door: EasyDoor) => void;
  onGoTab: (tab: Tab) => void;
}) {
  const { lang } = props;
  // Selection + order live in catalogue.closingSoonListings
  // (cutoff-aware since the 1 Jan 2027 timezone fix: where an exact
  // official cutoff instant is verified the card stays until that
  // instant passes in absolute time, whatever the local date says,
  // and leaves right after it). Tick every 30s so an open page
  // switches at the cutoff instant itself, not on next reload.
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(id);
  }, []);
  const soon = closingSoonListings(now);
  if (!soon.length) return null;
  return (
    <section aria-label={pick(lang, ["Closing soon — nearest verified deadlines", "Jald band ho raha hai — sab se qareeb verified deadlines", "جلد بند ہو رہا ہے — قریب ترین تصدیق شدہ آخری تاریخیں", "يُغلق قريباً — أقرب المواعيد النهائية الموثقة"])}
      className="closing-soon rounded-3xl border border-[#f0c35c]/70 bg-[var(--surface)] p-4 shadow-sm sm:p-5">
      <div className="flex flex-wrap items-center gap-2">
        <span aria-hidden className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#b3261e]/10 text-[var(--red)]">
          <CalendarClock size={21} aria-hidden />
        </span>
        <h2 className="min-w-0 flex-1 text-lg font-extrabold leading-tight sm:text-xl">
          {pick(lang, ["Closing soon — don't miss these", "Jald band ho raha hai — ye miss na karein", "جلد بند ہو رہا ہے — یہ ضائع نہ کریں", "يُغلق قريباً — لا تفوّت هذه"])}
        </h2>
        <span className="rounded-full bg-[#b3261e]/10 px-2.5 py-1 text-xs font-extrabold text-[var(--red)]">
          {pick(lang, ["Verified deadlines", "Verified deadlines", "تصدیق شدہ تاریخیں", "مواعيد موثقة"])}
        </span>
      </div>
      <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
        {soon.map(({ s, date, days, usingRound, usingLater, cutoffAt }, idx) => {
          const singleCountry = regionOf(s.country) ? s.country : null;
          const shortTitle = displayTitle(s, now).split(" — ")[0] ?? displayTitle(s, now);
          return (
            <article key={s.id} className={`flex min-w-0 flex-col gap-2 rounded-2xl border border-[var(--border)] bg-[var(--surface2)]/50 p-3.5 ${soon.length % 2 === 1 && idx === soon.length - 1 ? "sm:col-span-2" : ""}`}>
              <div className="flex min-w-0 items-start gap-2.5">
                {singleCountry
                  ? <FlagCircle iso={countryIso(singleCountry)} fallback={flagEmoji(singleCountry)} size={34} className="mt-0.5 ring-2 ring-white/80" />
                  : <span aria-hidden className="mt-0.5 flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-full bg-[#155eef]/12 text-[#155eef]"><Globe2 size={18} aria-hidden /></span>}
                <div className="min-w-0 flex-1">
                  <p className="text-[15px] font-extrabold leading-snug">{shortTitle}</p>
                  <p className="mt-0.5 text-[13px] font-semibold text-[var(--dim)]">
                    {s.country} · {fmtDate(date, localeForLang(lang))}
                    {usingLater && s.laterDeadlineTimeLabel ? ` · ${s.laterDeadlineTimeLabel}` : !usingRound && !usingLater && s.deadlineTimeLabel ? ` · ${s.deadlineTimeLabel}` : ""}
                  </p>
                </div>
                {s.closingSoonInclude && s.deadlineChipLabel && !usingRound ? (
                  <span className="shrink-0 rounded-full bg-[#b45309] px-2.5 py-1 text-xs font-extrabold leading-snug text-white">
                    {pick(lang, ["Institution date", "Institution date", "ادارے کی تاریخ", "تاريخ المؤسسة"])}
                  </span>
                ) : (
                  <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-extrabold leading-snug ${days <= 7 ? "bg-[#b3261e] text-white" : "bg-[#b3261e]/12 text-[var(--red)]"}`}>
                    {(() => {
                      // Final 24 hours to an explicit official cutoff
                      // instant: count down in hours/minutes (absolute
                      // time), never "last day today" by local date.
                      const remainingMs = cutoffAt ? Date.parse(cutoffAt) - now.getTime() : null;
                      if (remainingMs !== null && remainingMs > 0 && remainingMs <= 24 * 3600 * 1000) {
                        const totalMinutes = Math.max(1, Math.ceil(remainingMs / 60000));
                        const h = Math.floor(totalMinutes / 60);
                        const m = totalMinutes % 60;
                        const span = h > 0 ? `${h}h ${m}m` : `${m}m`;
                        return pick(lang, [`Closing in ${span}`, `${span} mein band`, `${span} میں بند`, `يُغلق خلال ${span}`]);
                      }
                      return days === 0
                        ? pick(lang, ["Last day today", "Aaj aakhri din", "آج آخری دن", "اليوم الأخير اليوم"])
                        : pick(lang, [`${days} days left`, `${days} din baqi`, `${days} دن باقی`, `${days} يوم متبقٍ`]);
                    })()}
                  </span>
                )}
              </div>
              {usingRound && s.nextRoundNote && (
                <StructuredText text={s.nextRoundNote} className="text-[13px] font-semibold text-[var(--text)]" />
              )}
              {usingLater && s.laterClosingSoonNote && (
                <StructuredText text={s.laterClosingSoonNote} className="text-[13px] font-semibold text-[var(--text)]" />
              )}
              {!usingRound && !usingLater && s.closingSoonNote && (
                <StructuredText text={s.closingSoonNote} className="text-[13px] font-semibold text-[var(--text)]" />
              )}
              {(usingLater || cutoffPhaseNote(s, now)) && displayWarning(s, now) && (
                <div className="rounded-xl bg-[#b3261e]/5 px-3 py-2.5 text-[13px] text-[var(--red)]"><StructuredText text={displayWarning(s, now) ?? ""} heading="Important" force firstLineStrong /></div>
              )}
              {s.closingSoonWarning && (
                <div className="rounded-xl bg-[#b3261e]/5 px-3 py-2.5 text-[13px] text-[var(--red)]"><StructuredText text={s.closingSoonWarning} heading="Important" force firstLineStrong /></div>
              )}
              <p className="text-xs font-semibold text-[var(--dim)]">
                {pick(lang, [`Checked ${s.lastChecked}`, `Checked ${s.lastChecked}`, `تصدیق ${s.lastChecked}`, `تم التحقق ${s.lastChecked}`])}
              </p>
              <DeadlineFeeBox facts={studyDeadlineFee(s, now)} lang={lang} compact />
              <StepByStepLinks lang={lang} steps={studyStepLinks(s)} />
              <div className="mt-auto grid grid-cols-2 gap-2">
                <button type="button"
                  onClick={() => singleCountry ? props.onPickCountry(singleCountry, "study") : props.onGoTab("study")}
                  className="min-h-11 min-w-0 rounded-xl bg-[#1d4ed8] px-3 py-2 text-[14px] font-extrabold leading-tight text-white">
                  {pick(lang, ["Check eligibility", "Eligibility check karein", "اہلیت چیک کریں", "تحقق من الأهلية"])}
                </button>
                <a href={s.url} target="_blank" rel="noopener noreferrer"
                  className="flex min-h-11 min-w-0 items-center justify-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-2 text-center text-[14px] font-extrabold leading-tight text-[var(--text)]">
                  {pick(lang, ["Official site", "Official site", "سرکاری سائٹ", "الموقع الرسمي"])}
                  <ExternalLink size={15} aria-hidden className="shrink-0" />
                </a>
              </div>
            </article>
          );
        })}
      </div>
      <p className="mt-3 text-[13px] font-medium leading-relaxed text-[var(--dim)]">
        {pick(lang, [
          "Dates are checked on the official pages. Always confirm the final date on the official site before you apply — and never pay any agent.",
          "Dates official pages par check ki gayi hain. Apply karne se pehle final date official site par zaroor confirm karein — aur kisi agent ko paisay na dein.",
          "تاریخیں سرکاری صفحات پر چیک کی گئی ہیں۔ اپلائی سے پہلے آخری تاریخ سرکاری سائٹ پر ضرور تصدیق کریں — اور کسی ایجنٹ کو پیسے نہ دیں۔",
          "تم التحقق من التواريخ في الصفحات الرسمية. أكّد دائماً التاريخ النهائي في الموقع الرسمي قبل التقديم — ولا تدفع لأي وكيل.",
        ])}
      </p>
    </section>
  );
}

export function App() {
  const queryClient = useQueryClient();
  const [lang, setLang] = useState<Lang>(() => {
    // Easy professional English is the default for new visitors.
    // A saved choice is always remembered and respected.
    const saved = typeof localStorage !== "undefined" ? localStorage.getItem("lang") : null;
    return saved && (ALL_LANGS as string[]).includes(saved) ? (saved as Lang) : "en";
  });
  const [tab, setTab] = useState<Tab>("start");
  const [showMore, setShowMore] = useState(false);
  const [openPopup, setOpenPopup] = useState<string | null>(null);
  const [history, setHistory] = useState<Tab[]>([]);
  const [scanEntry, setScanEntry] = useState<{ goal: "study" | "work"; nonce: number; ctx: GlobalContext } | null>(null);
  // Separate Guide page (owner order 21 Dec 2026): after all fields are
  // filled, the response/guide opens as its own page, not inline.
  const [guideEntry, setGuideEntry] = useState<{ door: EasyDoor; answers: Record<string, string>; ctx: GlobalContext; chosenKey?: string } | null>(null);
  /* Optional login (owner order 29 Dec 2026, supersedes the 27 Dec
     compulsory mid-flow login): the Guide/result and every page open
     without login. Login is only a benefit — updates/deadline alerts,
     all data saved in the account on every device, tools and saved
     items kept in the account. The last Guide (door + answers +
     context) is kept in state AND on this device, so if the user
     chooses to log in later, their details + interest save to the
     account and the exact Guide reopens. */
  const [pendingGuide, setPendingGuide] = useState<{ door: EasyDoor; answers: Record<string, string>; ctx: GlobalContext; chosenKey?: string } | null>(() => {
    try {
      const raw = scopedGet("viyora-pending-guide-v1");
      return raw ? JSON.parse(raw) as { door: EasyDoor; answers: Record<string, string>; ctx: GlobalContext; chosenKey?: string } : null;
    } catch { return null; }
  });
  const [pendingTab, setPendingTab] = useState<Tab | null>(null);
  /* Visible proof after login: interest saved (with its group) or an
     honest warning if saving failed — never a silent failure. */
  const [loginNotice, setLoginNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const loginState = useLoginState();
  const signedIn = loginState.data?.authenticated === true;
  const [easyResume, setEasyResume] = useState<{ door: EasyDoor | null; answers: Record<string, string>; gStep?: number; qIndex?: number; pickedCountry?: string; nonce: number }>({ door: null, answers: {}, nonce: 0 });
  const [easyPhase, setEasyPhase] = useState("purpose");
  /* University-by-name search entry (31 Dec 2026): home shortcut
     carries the typed name into the Universities page, where
     suggestions + the detail profile live. Opening Universities
     any other way clears it, so an old search never haunts a
     fresh visit. */
  const [universitySearch, setUniversitySearch] = useState<{ q: string; nonce: number }>({ q: "", nonce: 0 });
  const [homeUniversityQuery, setHomeUniversityQuery] = useState("");
  const [globalCtx, setGlobalCtx] = useState<GlobalContext>(() => loadGlobalContext());
  const [openId, setOpenId] = useState<number | null>(null);
  const presetDestination = "Portugal";
  const [nationalityCode, setNationalityCode] = useState(() => scopedGet("nationality") ?? "OTHER");
  const [residenceCode, setResidenceCode] = useState(() => scopedGet("residence") ?? "OTHER");
  const [currency, setCurrency] = useState(() => scopedGet("currency") ?? "USD");
  const L = makeL(lang);
  const changeLang = (v: Lang) => { setLang(v); localStorage.setItem("lang", v); trackUsage(`lang:${v}`); };
  useEffect(() => { trackUsage(`tab:${tab}`); queueSignal(`tab:${tab}`); }, [tab]);
  useEffect(() => {
    /* Marketing learning: arrival bucket only (utm_source/ref),
       counted once, no identity. */
    try {
      const params = new URLSearchParams(window.location.search);
      const src = (params.get("utm_source") ?? params.get("ref") ?? "")
        .toLowerCase().replace(/[^a-z0-9-]/g, "").slice(0, 40);
      if (src && !sessionStorage.getItem("marketing-counted")) {
        sessionStorage.setItem("marketing-counted", "1");
        queueSignal(`marketing:${src}`);
      }
    } catch { /* ignore */ }
    const onHide = () => { if (document.visibilityState === "hidden") void flushSignals(); };
    document.addEventListener("visibilitychange", onHide);
    return () => document.removeEventListener("visibilitychange", onHide);
  }, []);
  useEffect(() => { setupPwa(); }, []);
  useEffect(() => { ensureScriptFont(lang); }, [lang]);
  /* GitHub Pages copy: country photos/flags stream in AFTER first
     paint (they used to block the whole page — ~10 MB before anything
     showed). Each PhotoImg refreshes itself on "gv-photos-ready";
     in the Muse space images are real files and this never fires. */

  // Login rule (owner order 29 Dec 2026): login is OPTIONAL. Guests
  // use everything — steps, Guide, catalogue pages, tools — with
  // saves kept on this device. Signed-in data lives in the server
  // database per account; data saved on this device before login is
  // merged into the account on login and never deleted.
  const dashboard = useQuery({
    /* Token-scoped: the previous account's cached dashboard can
       never flash on screen for the next account on this phone. */
    queryKey: ["dashboard", getSessionToken()],
    queryFn: () => api.getDashboard({ token: getSessionToken() || undefined }),
    /* Cache-first (performance pass): reopening/returning shows the
       last data instantly and revalidates in the background instead
       of refetching on every focus/tap. Saves invalidate explicitly. */
    staleTime: 60_000,
    gcTime: 30 * 60_000,
    refetchOnWindowFocus: false,
  });
  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["dashboard"] });
  const refresh = useMutation({
    mutationFn: (trigger: "scheduled" | "page_open" | "manual" | "admin" = "manual") =>
      api.refreshVisaUpdates({ trigger }),
    onError: () => {},
    onSettled: invalidate,
  });
  // Exact-at-open: if official updates were not checked in the last
  // 12 hours, check them automatically when the page opens (once).
  const autoChecked = useRef(false);
  useEffect(() => {
    if (autoChecked.current || !dashboard.data) return;
    const newest = dashboard.data.updates.reduce((m, u) => Math.max(m, new Date(u.fetchedAt).getTime()), 0);
    if (newest && Date.now() - newest < 12 * 3600 * 1000) return;
    autoChecked.current = true;
    refresh.mutate("page_open");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dashboard.data]);

  // Separate-page navigation (owner complaint 20 Dec 2026): selecting
  // an option immediately replaces the whole page — the big home hero
  // disappears, a clear page heading + Back button appear at the top,
  // and focus moves to that heading. No demo-feeling buttons.
  const focusPageHeading = () => {
    window.setTimeout(() => {
      window.scrollTo({ top: 0, behavior: "auto" });
      document.querySelector<HTMLElement>("[data-page-heading]")?.focus({ preventScroll: true });
    }, 0);
  };
  const goTab = (id: Tab) => {
    /* Optional login (29 Dec 2026): no page waits for login — Study,
       Job, Visit, the Guide and Tools all open for guests. The login
       page is reached only when the user chooses it for its benefits
       (updates, account-saved data, tools in the account). */
    if (id === tab && !openId) { focusPageHeading(); return; }
    setHistory((h) => [...h.slice(-11), tab]);
    setTab(id); setOpenId(null);
    focusPageHeading();
  };
  const goBack = () => {
    queueSignal(`back:${tab}`);
    if (openId) { setOpenId(null); focusPageHeading(); return; }
    const prev = history[history.length - 1] ?? "start";
    setHistory((h) => h.slice(0, -1));
    setTab(prev);
    focusPageHeading();
  };
  /* Nonce must always increase (never Date.now()): the EasyStart remount
     key depends on it, and equal timestamps would leave Home doing nothing. */
  const goHome = () => {
    setHistory([]); setTab("start"); setOpenId(null); setShowMore(false); setOpenPopup(null);
    setEasyResume((prev) => ({ door: null, answers: {}, nonce: prev.nonce + 1 }));
    setEasyPhase(globalCtx.residence && globalCtx.nationality ? "purpose" : "origin");
    focusPageHeading();
  };
  /* Open the Guide straight away — login is optional (29 Dec 2026),
     so guests and signed-in users alike see their result. The Guide
     is remembered on this device either way: a guest who later
     chooses to log in gets their details + interest saved to the
     account; a signed-in user's interest saves to the account now
     (alert consent left exactly as they set it before). */
  const openGuide = (entry: { door: EasyDoor; answers: Record<string, string>; ctx: GlobalContext; chosenKey?: string }) => {
    setPendingGuide(entry);
    scopedSet("viyora-pending-guide-v1", JSON.stringify(entry));
    setGuideEntry(entry);
    setEasyResume((prev) => ({ door: entry.door, answers: entry.answers, qIndex: 99, nonce: prev.nonce + 1 }));
    setHistory((h) => [...h.slice(-11), tab]);
    setTab("result"); setOpenId(null);
    focusPageHeading();
    if (signedIn) {
      void api.saveInterest({
        token: getSessionToken() || undefined,
        purpose: entry.door,
        destination: entry.ctx.destination === "any" ? "" : entry.ctx.destination,
        homeCountry: entry.ctx.nationality || entry.ctx.residence || "",
        detailsJson: JSON.stringify({
          answers: entry.answers, context: entry.ctx,
          selectedFields: (entry.answers.field ?? "").split(",").filter(Boolean),
          selectedCourses: (entry.answers.subfield ?? "").split(",").filter(Boolean),
          selectedWork: (entry.answers.trade ?? "").split(",").filter(Boolean),
          selectedExactWork: (entry.answers.subtrade ?? "").split(",").filter(Boolean),
        }),
        /* alertConsent omitted on purpose: the server keeps the
           consent the user already gave (or did not give). */
      }).then(() => {
        setPendingGuide(null);
        scopedRemove("viyora-pending-guide-v1");
        void queryClient.invalidateQueries({ queryKey: ["my-interests"] });
      }).catch(() => { /* Guide is open; pending Guide stays for a later retry */ });
    }
  };
  /* Account Guide edit/new (29 Dec 2026): edit reopens the saved
     answers for updating; new clears only the current flow so a
     fresh Guide/data can be created — account, Favourites,
     applications and other saved Guides are never touched. */
  const editSavedGuide = (entry: GuideEntry) => {
    setGlobalCtx(entry.ctx);
    setEasyResume((prev) => ({ door: entry.door, answers: entry.answers, gStep: -1, qIndex: 99, nonce: prev.nonce + 1 }));
    goTab("start");
  };
  const startNewGuide = () => {
    setPendingGuide(null);
    setGuideEntry(null);
    scopedRemove("viyora-pending-guide-v1");
    setEasyResume((prev) => ({ door: null, answers: {}, gStep: 0, nonce: prev.nonce + 1 }));
    setEasyPhase(globalCtx.residence && globalCtx.nationality ? "purpose" : "origin");
    goTab("start");
  };
  /* Per-user partition on sign-out/account switch: once a signed-in
     session ends or changes account, the previous person's Guide and
     answers leave the screen and device pending slot immediately.
     A guest who never signed in keeps their pending Guide. */
  const prevAccountKey = useRef<string | null>(null);
  useEffect(() => {
    if (!loginState.data) return;
    const key = loginState.data.authenticated
      ? `${loginState.data.provider ?? ""}:${loginState.data.emailMasked ?? ""}:${loginState.data.displayName ?? ""}`
      : "";
    const prev = prevAccountKey.current;
    prevAccountKey.current = key;
    if (prev && prev !== key) {
      setPendingGuide(null);
      setGuideEntry(null);
      scopedRemove("viyora-pending-guide-v1");
      setEasyResume((r) => ({ door: null, answers: {}, nonce: r.nonce + 1 }));
      void queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      void queryClient.invalidateQueries({ queryKey: ["my-interests"] });
      void queryClient.invalidateQueries({ queryKey: ["my-inbox"] });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loginState.data]);

  /* After a real login: save details + interest to the database,
     merge anything saved on this device before login into the
     account (nothing deleted, no duplicates), then open the exact
     Guide the user was heading to. */
  const handleLoggedIn = async (alertConsent: boolean, navigate = false) => {
    const token = getSessionToken() || undefined;
    const pending = pendingGuide;
    let interestSaved = !pending;
    try {
      if (pending) {
        const saved = await api.saveInterest({
          token,
          purpose: pending.door,
          destination: pending.ctx.destination === "any" ? "" : pending.ctx.destination,
          homeCountry: pending.ctx.nationality || pending.ctx.residence || "",
          detailsJson: JSON.stringify({
            answers: pending.answers, context: pending.ctx,
            /* Multi-field (27 Dec 2026): every ticked field/course
               saved with the interest, as lists + the raw answers. */
            selectedFields: (pending.answers.field ?? "").split(",").filter(Boolean),
            selectedCourses: (pending.answers.subfield ?? "").split(",").filter(Boolean),
            selectedWork: (pending.answers.trade ?? "").split(",").filter(Boolean),
            selectedExactWork: (pending.answers.subtrade ?? "").split(",").filter(Boolean),
          }),
          alertConsent,
        });
        interestSaved = saved.ok === true;
        scopedSet("viyora-selected-fields-v1", JSON.stringify((pending.answers.field ?? "").split(",").filter(Boolean)));
        setLoginNotice({
          ok: interestSaved,
          text: interestSaved
            ? pick(lang, [
                `Signed in ✓ Your details and interest (${saved.groupKey}) are saved in your account.`,
                `Signed in ✓ Aap ki details aur interest (${saved.groupKey}) aap ke account mein save ho gaye.`,
                `سائن ان ✓ آپ کی تفصیلات اور دلچسپی (${saved.groupKey}) آپ کے اکاؤنٹ میں محفوظ ہو گئیں۔`,
                `تم تسجيل الدخول ✓ حُفظت تفاصيلك واهتمامك (${saved.groupKey}) في حسابك.`,
              ])
            : pick(lang, [
                "Signed in, but your interest could not be saved just now. Your answers are kept on this device — sign in again from My Data to retry.",
                "Signed in ho gaya, lekin interest abhi save nahi ho saka. Aap ke jawab is device par mehfooz hain — My Data se dobara sign in karke koshish karein.",
                "سائن ان ہو گیا، لیکن دلچسپی ابھی محفوظ نہیں ہو سکی۔ آپ کے جواب اس ڈیوائس پر محفوظ ہیں — My Data سے دوبارہ سائن ان کر کے کوشش کریں۔",
                "تم تسجيل الدخول، لكن تعذر حفظ اهتمامك الآن. إجاباتك محفوظة على هذا الجهاز — سجّل الدخول مجدداً من بياناتي للمحاولة.",
              ]),
        });
      } else {
        setLoginNotice({
          ok: true,
          text: pick(lang, [
            "Signed in ✓ Your account is saved — reload any time, you will stay signed in until you sign out.",
            "Signed in ✓ Aap ka account save hai — kabhi bhi reload karein, sign out tak signed in rahenge.",
            "سائن ان ✓ آپ کا اکاؤنٹ محفوظ ہے — کبھی بھی ری لوڈ کریں، سائن آؤٹ تک سائن ان رہیں گے۔",
            "تم تسجيل الدخول ✓ حسابك محفوظ — أعد التحميل في أي وقت، وستبقى مسجلاً حتى تسجل الخروج.",
          ]),
        });
      }
      const local = await runLocalAction("getDashboard", {}) as {
        applications?: Record<string, unknown>[]; saved?: Record<string, unknown>[];
        fileItems?: Record<string, unknown>[]; profileJson?: string;
        cvJson?: string; vaultCiphertext?: string;
      };
      await api.mergeDeviceData({
        token,
        applications: (local.applications ?? []).slice(0, 50).map((a) => ({
          nationality: String(a["nationality"] ?? ""), residence: String(a["residence"] ?? ""),
          destination: String(a["destination"] ?? ""), purpose: String(a["purpose"] ?? ""),
          profileJson: String(a["profileJson"] ?? "{}"),
          readinessScore: Number(a["readinessScore"] ?? 0),
          stage: String(a["stage"] ?? "preparing"),
          targetDate: (a["targetDate"] as string | null) ?? null,
          appointmentDate: (a["appointmentDate"] as string | null) ?? null,
          notes: String(a["notes"] ?? ""),
          checklist: (Array.isArray(a["checklist"]) ? a["checklist"] as Record<string, unknown>[] : [])
            .slice(0, 60).map((c) => ({
              label: String(c["label"] ?? ""), detail: String(c["detail"] ?? ""),
              done: c["done"] === true,
            })).filter((c) => c.label),
        })).filter((a) => a.nationality && a.destination && a.purpose),
        saved: (local.saved ?? []).slice(0, 200).map((x) => ({
          kind: String(x["kind"] ?? ""), refId: String(x["refId"] ?? ""),
          title: String(x["title"] ?? ""), deadline: (x["deadline"] as string | null) ?? null,
        })).filter((x) => x.kind && x.refId && x.title),
        fileItems: (local.fileItems ?? []).slice(0, 200).map((x) => ({
          name: String(x["name"] ?? ""), category: String(x["category"] ?? "Other"),
          status: (["needed", "in-progress", "ready"] as const).includes(x["status"] as never)
            ? x["status"] as "needed" : "needed" as const,
          expiryDate: (x["expiryDate"] as string | null) ?? null,
          note: String(x["note"] ?? ""),
        })).filter((x) => x.name),
        profileJson: local.profileJson ?? "{}",
        cvJson: local.cvJson ?? "{}",
        vaultCiphertext: local.vaultCiphertext ?? "",
      });
      /* Same-device privacy (30 Dec 2026): the guest rows above were
         ONLY the pre-login guest partition. Now that they are merged
         into this account, claim them out of the guest partition —
         kept on device, hidden — so a later guest or second account
         on this phone can never see or re-merge them. */
      const status = await api.getAccountStatus({ token });
      if (status.authenticated && status.accountId !== null) {
        const ownerKey = ownerKeyForAccountId(status.accountId);
        setDeviceOwnerKey(ownerKey);
        await runLocalAction("claimGuestDeviceData", { deviceOwnerKey: ownerKey });
      }
    } catch {
      /* Login itself succeeded; Guide still opens. If the interest
         save failed, say so plainly and keep the pending Guide on
         this device so the next sign-in retries the save. */
      if (pending && !interestSaved) {
        setLoginNotice({
          ok: false,
          text: pick(lang, [
            "Signed in, but your interest could not be saved just now. Your answers are kept on this device — sign in again from My Data to retry.",
            "Signed in ho gaya, lekin interest abhi save nahi ho saka. Aap ke jawab is device par mehfooz hain — My Data se dobara sign in karke koshish karein.",
            "سائن ان ہو گیا، لیکن دلچسپی ابھی محفوظ نہیں ہو سکی۔ آپ کے جواب اس ڈیوائس پر محفوظ ہیں — My Data سے دوبارہ سائن ان کر کے کوشش کریں۔",
            "تم تسجيل الدخول، لكن تعذر حفظ اهتمامك الآن. إجاباتك محفوظة على هذا الجهاز — سجّل الدخول مجدداً من بياناتي للمحاولة.",
          ]),
        });
      }
    }
    invalidate();
    void queryClient.invalidateQueries({ queryKey: ["login-state"] });
    void queryClient.invalidateQueries({ queryKey: ["my-interests"] });
    if (pending) {
      if (interestSaved) {
        setPendingGuide(null);
        scopedRemove("viyora-pending-guide-v1");
      }
      setGuideEntry(pending);
      setEasyResume((prev) => ({ door: pending.door, answers: pending.answers, qIndex: 99, nonce: prev.nonce + 1 }));
      setTab("result"); setOpenId(null);
    } else if (pendingTab) {
      const dest = pendingTab;
      setPendingTab(null);
      setTab(dest); setOpenId(null);
    } else if (navigate) {
      /* Login chosen from the header with no Guide waiting: back home
         with the signed-in notice, never stuck on the login page. */
      setTab("start"); setOpenId(null);
    }
    focusPageHeading();
  };
  /* Tapping a country card (home page below, or Updates) opens that
     country's page in the one-question flow: purpose first, then the
     eligibility questions for that country. */
  const pickCountry = (c: string, door?: EasyDoor) => {
    const ctx = { ...globalCtx, destination: c, destinationRegion: regionOf(c)?.id ?? "" };
    saveGlobalContext(ctx); setGlobalCtx(ctx);
    setEasyResume((prev) => ({ door: door ?? null, answers: {}, pickedCountry: c, nonce: prev.nonce + 1 }));
    /* Country-first guard: a tapped destination (deadline strip,
       country card, Updates) is remembered, but residence + passport
       are still asked first when they are not saved yet. */
    setEasyPhase(ctx.residence && ctx.nationality ? "countryPurpose" : "origin");
    goTab("start");
  };
  /* Recently viewed (26 Dec 2026): tapping a remembered option
     reopens the same Guide — same purpose, its country, the user's
     own saved eligibility answers on this device, and that option
     marked + scrolled into view. Only title/country/purpose/
     deadline/route id were stored (device only, guests included);
     no personal data is read or sent. If no saved answers exist on
     this device, eligibility questions come first as always. */
  const openRecentlyViewed = (item: RecentlyViewedItem) => {
    const door = item.purpose as EasyDoor;
    /* Work channels can span several countries ("Germany, Italy, …"):
       the Guide needs ONE destination country, so reopen with the
       first listed country that is a real destination. This also
       heals items stored before recording kept a single country. */
    const country = item.country.split(",").map((c) => c.trim())
      .find((c) => regionOf(c)) ?? "";
    const answers = loadEligibilityAnswers(door);
    if (!answers) {
      if (country) { pickCountry(country, door); return; }
      setEasyResume((prev) => ({ door, answers: {}, gStep: 3, nonce: prev.nonce + 1 }));
      setEasyPhase("region"); goTab("start");
      return;
    }
    const ctx: GlobalContext = country
      ? { ...globalCtx, destination: country, destinationRegion: regionOf(country)?.id ?? globalCtx.destinationRegion }
      : globalCtx;
    saveGlobalContext(ctx); setGlobalCtx(ctx);
    const chosenKey = item.routeId.startsWith(`${door}:`)
      ? item.routeId.slice(door.length + 1) : undefined;
    openGuide({ door, answers, ctx, chosenKey });
  };
  const apps = dashboard.data?.applications ?? [];
  const openApp = apps.find((a) => a.id === openId) ?? null;

  // Two-tier navigation: the six main doors stay sticky and always
  // reachable; the eight supporting sections sit below as quiet chips,
  // so the menu never covers the page on a phone.
  // One simple "More options" list below the 4 main choices — every
  // other section lives here, so the first screen stays uncluttered.
  const moreTabs: { id: Tab; en: string; ur: string; icon: typeof Globe2 }[] = [
    { id: "file", en: "My File", ur: "Meri File", icon: FileCheck2 },
    { id: "guide", en: "Help", ur: "Madad", icon: MessageCircleQuestion },
    { id: "study", en: "Study — all", ur: "Study — sab", icon: GraduationCap },
    { id: "work", en: "Job — all", ur: "Job — sab", icon: Briefcase },
    { id: "visit", en: "Visit — all", ur: "Visit — sab", icon: Plane },
    { id: "business", en: "Business", ur: "Business / Karobar", icon: Briefcase },
    { id: "family", en: "Family / Spouse", ur: "Family / Spouse", icon: Users },
    { id: "medical", en: "Medical", ur: "Medical / Ilaaj", icon: HeartPulse },
    { id: "transit", en: "Transit", ur: "Transit / Guzarna", icon: Plane },
    { id: "hajj", en: "Hajj & Umrah", ur: "Hajj & Umrah", icon: MoonStar },
    { id: "universities", en: "University Search", ur: "University Search", icon: Building2 },
    { id: "official", en: "Official Sites", ur: "Sarkari Sites", icon: Landmark },
    { id: "tools", en: "Tools", ur: "Tools", icon: Wrench },
    { id: "my", en: "My Applications", ur: "Meri Applications", icon: ClipboardCheck },
    { id: "safety", en: "Scam Check", ur: "Scam Check", icon: ShieldAlert },
    { id: "privacy", en: "My Data & Privacy", ur: "Mera Data & Privacy", icon: ShieldCheck },
    { id: "report", en: "My Report", ur: "Meri Report", icon: FileCheck2 },
    { id: "updates", en: "Updates", ur: "Updates", icon: RefreshCw },
  ];

  const isHome = tab === "start" && !openApp;
  // Top options/tabs live ONLY on the start page (owner order
  // 21 Dec 2026). Once the user selects and moves into the process,
  // all chrome disappears until the end — only Back (step by step)
  // and Home remain, like top professional software.
  const showStartChrome = isHome && (easyPhase === "purpose" || easyPhase === "origin");
  const pageTitles: Record<Tab, Quad> = {
    start: ["Start", "Shuruaat", "آغاز", "البداية"],
    login: ["Login", "Login", "لاگ ان", "تسجيل الدخول"],
    result: ["Your Guide", "Aap ka Guide", "آپ کا گائیڈ", "دليلك"],
    study: ["Study", "Parhai (Study)", "اسٹڈی", "الدراسة"],
    work: ["Job", "Naukri (Job)", "جاب", "العمل"],
    visit: ["Visit", "Visit", "وزٹ", "الزيارة"],
    hajj: ["Hajj & Umrah", "Hajj & Umrah", "حج و عمرہ", "الحج والعمرة"],
    business: ["Business", "Business / Karobar", "کاروبار", "الأعمال"],
    family: ["Family / Spouse", "Family / Spouse", "خاندان / شریک حیات", "العائلة / الزوج"],
    medical: ["Medical", "Medical / Ilaaj", "طبی / علاج", "العلاج الطبي"],
    transit: ["Transit", "Transit / Guzarna", "ٹرانزٹ / گزرنا", "العبور / الترانزيت"],
    file: ["My File", "Meri File", "میری فائل", "ملفي"],
    universities: ["University Search", "University Search", "یونیورسٹی تلاش", "بحث الجامعات"],
    official: ["Official Sites", "Sarkari Sites", "سرکاری سائٹس", "المواقع الرسمية"],
    guide: ["Help", "Madad", "مدد", "المساعدة"],
    tools: ["Tools", "Tools", "ٹولز", "الأدوات"],
    my: ["My Applications", "Meri Applications", "میری درخواستیں", "طلباتي"],
    safety: ["Scam Check", "Scam Check", "اسکیم چیک", "فحص الاحتيال"],
    privacy: ["My Data", "Mera Data", "میرا ڈیٹا", "بياناتي"],
    report: ["My Report", "Meri Report", "میری رپورٹ", "تقريري"],
    updates: ["Updates", "Updates", "اپڈیٹس", "التحديثات"],
  };
  const pageTitle: Quad = openApp
    ? ["Application", "Application", "درخواست", "الطلب"]
    : pageTitles[tab];

  return (
    <div dir={isRtl(lang) ? "rtl" : "ltr"} lang={lang === "ur-roman" ? "ur-Latn" : lang} className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
      <BrandIntro lang={lang} />
      <SafeAreaTopScrim backgroundColor="var(--bg)" />
      <main className="mx-auto w-full max-w-6xl px-4 pb-16 pt-3 sm:px-6 sm:pt-5 lg:px-8">
        {showStartChrome ? (<>
        {/* Launch header + hero (25 Dec 2026, owner: professional like
            the two reference sites at launch — their design quality,
            our own brand/copy): clean nav, one promise, honest trust
            chips, clear steps. Country-first flow starts right below. */}
        <header className="flex items-center gap-2 sm:gap-3">
          <button type="button" onClick={goHome} aria-label={pick(lang, ["Home", "Home", "ہوم", "الرئيسية"])}
            className="flex min-h-11 shrink-0 items-center gap-2 rounded-xl px-1 py-1 text-left">
            <span aria-hidden className="brand-mark flex h-11 w-11 items-center justify-center rounded-xl text-white ring-2 ring-[#c39a3b]/70">
              <Plane size={24} aria-hidden />
            </span>
            <span className="text-[19px] font-extrabold leading-none tracking-tight">Viyora
              <span className="mt-0.5 block text-[11px] font-semibold tracking-normal text-[var(--dim)]">{pick(lang, ["Apply yourself", "Khud apply karein", "خود اپلائی کریں", "قدّم بنفسك"])}</span>
            </span>
          </button>
          <nav className="mx-auto hidden items-center gap-1 lg:flex" aria-label={pick(lang, ["Main", "Main", "اہم", "الرئيسية"])}>
            {([["updates", ["Updates", "Updates", "اپڈیٹس", "التحديثات"]], ["guide", ["Help", "Madad", "مدد", "المساعدة"]], ["tools", ["Tools", "Tools", "ٹولز", "الأدوات"]]] as [Tab, Quad][]).map(([id, label]) => (
              <button key={id} type="button" onClick={() => goTab(id)} className="nav-link min-h-11 rounded-lg px-3 py-2 text-[15px] font-semibold text-[var(--text)]">
                {pick(lang, label)}
              </button>
            ))}
          </nav>
          <span className="ms-auto shrink-0 lg:ms-0 [&_label]:ps-0 [&_select]:w-[7rem] [&_select]:max-w-none min-[420px]:[&_select]:w-[8.25rem] sm:[&_select]:w-auto sm:[&_select]:max-w-[11rem] [&_select]:text-sm [&_svg]:hidden"><LanguageSwitcher lang={lang} L={L} onChange={changeLang} dark /></span>
          <button type="button" onClick={() => goTab(signedIn ? "privacy" : "login")}
            className="hidden min-h-11 shrink-0 items-center rounded-[10px] border border-[var(--border-strong)] bg-[var(--surface)] px-4 py-2 text-[15px] font-semibold sm:flex">
            {signedIn
              ? pick(lang, ["My Data", "Mera Data", "میرا ڈیٹا", "بياناتي"])
              : pick(lang, ["Login (optional)", "Login (optional)", "لاگ ان (اختیاری)", "تسجيل الدخول (اختياري)"])}
          </button>
        </header>
        <nav className="mt-2 grid grid-cols-3 gap-1.5 lg:hidden" aria-label={pick(lang, ["Main", "Main", "اہم", "الرئيسية"])}>
          {([["updates", ["Updates", "Updates", "اپڈیٹس", "التحديثات"]], ["guide", ["Help", "Madad", "مدد", "المساعدة"]], signedIn ? ["privacy", ["My Data", "Mera Data", "میرا ڈیٹا", "بياناتي"]] : ["login", ["Login (optional)", "Login (optional)", "لاگ ان (اختیاری)", "تسجيل الدخول (اختياري)"]]] as [Tab, Quad][]).map(([id, label]) => (
            <button key={id} type="button" onClick={() => goTab(id)}
              className="min-h-12 min-w-0 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-2 py-2 text-center text-[13.5px] font-semibold leading-tight shadow-sm">
              {pick(lang, label)}
            </button>
          ))}
        </nav>
        {/* Viyora hero (26 Dec 2026, owner reference: GlobalVista-style
            blue landmark hero + glass start card, adapted to our own
            brand/vision — not copied). Landmark collage uses our own
            owned country photos; the glass card is residence-first
            (no destination search, no second purpose selector) and
            leads into the single EasyStart flow; trust strip below. */}
        <section className="viyora-hero mt-3">
          <div className="viyora-hero-photos" aria-hidden="true">
            {["France", "United States", "India", "United Arab Emirates"].map((c, i) => {
              const photo = countryPhoto(c);
              return photo ? <PhotoImg key={c} src={photo} alt="" decoding="async"
                loading={i === 0 ? "eager" : "lazy"} fetchPriority={i === 0 ? "high" : "low"} /> : null;
            })}
          </div>
          <div className="viyora-hero-shade" aria-hidden="true" />
          <div className="relative px-5 py-6 sm:px-8 sm:py-9">
            <h1 data-page-heading tabIndex={-1} className="max-w-xl text-[28px] font-extrabold leading-[1.15] tracking-tight text-white outline-none sm:text-[42px]">
              {pick(lang, ["Apply yourself. No agent in the middle.", "Khud apply karein. Agent beech mein nahi.", "خود اپلائی کریں۔ ایجنٹ بیچ میں نہیں۔", "قدّم بنفسك. لا وكيل في الوسط."])}
            </h1>
            <StructuredText force className="mt-3 max-w-xl text-[15px] leading-relaxed text-white/90 sm:text-[17px]" text={pick(lang, ["Study, jobs, visit and Hajj/Umrah for every country — check your eligibility first, see only options you can really apply for, then apply and pay yourself on the official website.",
                           "Har mulk ke liye study, jobs, visit aur Hajj/Umrah — pehle eligibility check karein, sirf wohi options dekhein jin ke liye aap waqai apply kar sakte hain, phir official website par khud apply aur pay karein.",
                           "ہر ملک کے لیے اسٹڈی، جابز، وزٹ اور حج/عمرہ — پہلے اہلیت چیک کریں، صرف وہی آپشنز دیکھیں جن کے لیے آپ واقعی اپلائی کر سکتے ہیں، پھر سرکاری ویب سائٹ پر خود اپلائی اور ادائیگی کریں۔",
                           "الدراسة والوظائف والزيارة والحج/العمرة لكل بلد — تحقق من أهليتك أولاً، وشاهد فقط الخيارات التي يمكنك التقديم عليها فعلاً، ثم قدّم وادفع بنفسك في الموقع الرسمي."])} />
            <HeroStart lang={lang} residence={globalCtx.residence} nationality={globalCtx.nationality} />
            <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2.5 lg:grid-cols-4">
              {([[BadgeCheck, ["Free guidance", "Free guidance", "مفت رہنمائی", "إرشاد مجاني"]], [Landmark, ["Official links only", "Sirf official links", "صرف سرکاری لنکس", "روابط رسمية فقط"]], [ShieldCheck, ["No agent fee", "Agent fee nahi", "ایجنٹ فیس نہیں", "لا رسوم وكيل"]], [ListChecks, ["Login optional — updates + data saved", "Login optional — updates + data save", "لاگ ان اختیاری — اپڈیٹس + ڈیٹا محفوظ", "تسجيل الدخول اختياري — تحديثات + بيانات محفوظة"]]] as [typeof BadgeCheck, Quad][]).map(([Icon, label]) => (
                <span key={label[0]} className="trust-pill flex min-w-0 items-center gap-1.5 text-[13.5px] font-bold leading-snug text-white">
                  <Icon size={16} aria-hidden className="shrink-0 text-[#f5c95c]" /><span className="min-w-0">{pick(lang, label)}</span>
                </span>
              ))}
            </div>
            <p className="mt-3 rounded-xl border border-[#f5c95c]/60 bg-[#071c3a]/60 px-3.5 py-2.5 text-[14px] font-semibold leading-relaxed text-white backdrop-blur-sm sm:text-[15px]">
              {pick(lang, ["No service fee. No agent fee. You pay only the official government fee, yourself, on the official portal.",
                           "Service fee nahi. Agent fee nahi. Aap sirf official government fee, khud, official portal par pay karte hain.",
                           "سروس فیس نہیں۔ ایجنٹ فیس نہیں۔ آپ صرف سرکاری فیس، خود، سرکاری پورٹل پر ادا کرتے ہیں۔",
                           "لا رسوم خدمة. لا رسوم وكيل. تدفع فقط الرسوم الحكومية الرسمية، بنفسك، في البوابة الرسمية."])}
            </p>
          </div>
        </section>
        </>) : !isHome ? (
        <section className="app-topbar rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2.5 shadow-sm" aria-label={pick(lang, pageTitle)}>
          <div className="flex items-center gap-2">
            <button type="button" onClick={goBack}
              aria-label={pick(lang, ["Back", "Wapas", "واپس", "رجوع"])}
              className="flex min-h-11 shrink-0 items-center gap-1 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2 font-semibold text-[var(--text)]">
              <ArrowLeft size={19} aria-hidden className={isRtl(lang) ? "rotate-180" : ""} />
              <span>{pick(lang, ["Back", "Wapas", "واپس", "رجوع"])}</span>
            </button>
            <button type="button" onClick={goHome}
              aria-label={pick(lang, ["Back to Home", "Home par wapas", "ہوم پر واپس", "العودة إلى الرئيسية"])}
              className="flex min-h-11 shrink-0 items-center gap-1 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2 font-semibold text-[var(--text)]">
              <Home size={19} aria-hidden />
              <span>{pick(lang, ["Home", "Home", "ہوم", "الرئيسية"])}</span>
            </button>
            <span aria-hidden className="hidden h-6 w-1 shrink-0 rounded-full sm:block" style={{ backgroundColor: openApp ? "#1d4ed8" : ({ study: "#33518f", universities: "#33518f", work: "#0f766e", visit: "#1d6f9f", hajj: "#166534", business: "#5b4a8a", family: "#9d3555", medical: "#0e7490", transit: "#92580a", safety: "#b3261e", report: "#5b4a8a", result: "#15803d", tools: "#92580a", guide: "#15803d", privacy: "#334155", updates: "#0f766e" } as Partial<Record<Tab, string>>)[tab] ?? "#1d4ed8" }} />
            <h1 data-page-heading tabIndex={-1} className="sr-only text-lg font-bold leading-tight outline-none sm:not-sr-only sm:min-w-0 sm:flex-1 sm:truncate sm:text-xl">
              {pick(lang, pageTitle)}
            </h1>
            <span className="shrink-0 [&_label]:ps-2 [&_select]:w-[7rem] [&_select]:max-w-none sm:[&_select]:w-auto sm:[&_select]:max-w-[11rem] [&_select]:text-sm [&_svg]:hidden"><LanguageSwitcher lang={lang} L={L} onChange={changeLang} dark /></span>
          </div>
        </section>
        ) : null}

        {loginNotice && (
          <div role="status" className={`mt-4 flex items-start gap-3 rounded-2xl p-4 text-[15px] font-bold leading-relaxed ${loginNotice.ok ? "bg-[#15803d]/10 text-[var(--teal)]" : "bg-[#b91c1c]/10 text-[var(--red)]"}`}>
            <span className="min-w-0 flex-1">{loginNotice.text}</span>
            <button type="button" onClick={() => setLoginNotice(null)}
              aria-label={pick(lang, ["Dismiss", "Band karein", "بند کریں", "إغلاق"])}
              className="flex min-h-11 shrink-0 items-center rounded-xl border border-current px-3 py-1.5 text-sm font-extrabold">
              {pick(lang, ["OK", "OK", "ٹھیک ہے", "حسناً"])}
            </button>
          </div>
        )}
        {dashboard.isPending && tab !== "start" && (
          /* Slim status only: the page itself renders instantly from
             built-in data; a big skeleton used to push content down
             and make the page feel slow (performance pass). */
          <p role="status" aria-live="polite" className="mt-4 text-sm font-semibold text-[var(--dim)]">
            {L("Loading your saved data…", "Aap ka saved data load ho raha hai…")}
          </p>
        )}
        {dashboard.error && (
          <div className="mt-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
            <p className="font-semibold">{L("Could not load saved data.", "Saved data load nahi hua.")}</p>
            <button type="button" onClick={() => dashboard.refetch()} className="mt-2 rounded-xl bg-[#1d4ed8] px-4 py-2 font-semibold text-white dark:bg-[#a67c1f] dark:text-[#0b1220]">
              {L("Try again", "Dobara koshish karein")}
            </button>
          </div>
        )}

        {/* Page transition (26 Dec 2026, owner: transition animations,
            sab fluent, koi glitch nahi): each page fades/rises in once
            via .screen-enter (transform+opacity only, so it never
            slows the phone); inner steps keep their own state. */}
        <div key={openApp ? `app-${openApp.id}` : tab} className="screen-enter">
        {openApp ? (
          <ApplicationDetail key={openApp.id} app={openApp} lang={lang} L={L}
            onBack={goBack} invalidate={invalidate} />
        ) : (
          <>
            {tab === "start" && (
              <div id="start-flow" className="mt-4 scroll-mt-4 space-y-4">
                <EasyStart key={`easy-${easyResume.nonce}`} lang={lang}
                  updates={dashboard.data?.updates ?? []}
                  initialDoor={easyResume.door}
                  initialPickedCountry={easyResume.pickedCountry}
                  initialAnswers={easyResume.answers}
                  initialGStep={easyResume.gStep}
                  initialQIndex={easyResume.qIndex}
                  onSeeMore={(door: EasyDoor, answers?: Record<string, string>) => { setEasyResume((prev) => ({ door, answers: answers ?? {}, gStep: 4, nonce: prev.nonce + 1 })); goTab(door); }}
                  onOpenFileBuilder={() => goTab("file")}
                  onOpenUniversities={() => { setUniversitySearch((prev) => ({ q: "", nonce: prev.nonce + 1 })); goTab("universities"); }}
                  onContextChange={setGlobalCtx}
                  onPhaseChange={setEasyPhase}
                  onHome={() => { setEasyResume((prev) => ({ door: null, answers: {}, nonce: prev.nonce + 1 })); setEasyPhase(globalCtx.residence && globalCtx.nationality ? "purpose" : "origin"); setShowMore(false); window.scrollTo({ top: 0, behavior: "auto" }); }}
                  onComplete={(door, answers, ctx) => { setGlobalCtx(ctx); openGuide({ door, answers, ctx }); }}
                  onScanFirst={(goal, ctx) => { setGlobalCtx(ctx); setScanEntry((prev) => ({ goal, nonce: (prev?.nonce ?? 0) + 1, ctx })); goTab("file"); }} />
                {/* Closing-soon deadlines stay on home, but AFTER the
                    residence-first flow (28 Dec 2026): destination
                    cards must never sit before Step 1 residence. */}
                {(easyPhase === "purpose" || easyPhase === "origin") && (
                  <ClosingSoonStrip lang={lang}
                    onPickCountry={(c, door) => pickCountry(c, door)}
                    onGoTab={(t) => goTab(t)} />
                )}
                {/* University-by-name search (31 Dec 2026 owner ask):
                    type a specific university, get its detail page —
                    admissions, subjects, funding, deadline, fee and
                    step-by-step official apply links. Optional
                    shortcut; the residence-first flow above stays
                    first and unchanged. */}
                {(easyPhase === "purpose" || easyPhase === "origin") && (
                  <section aria-label={pick(lang, ["Search a university by name", "University naam se search karein", "یونیورسٹی نام سے تلاش کریں", "ابحث عن جامعة بالاسم"])}
                    className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-sm sm:p-5">
                    <h2 className="flex items-center gap-2 text-lg font-extrabold leading-tight sm:text-xl">
                      <Building2 size={22} aria-hidden className="shrink-0 text-[var(--gold)]" />
                      {pick(lang, ["Search a university by name", "University naam se search karein", "یونیورسٹی نام سے تلاش کریں", "ابحث عن جامعة بالاسم"])}
                    </h2>
                    <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">
                      {pick(lang, [
                        "Oxford, KAUST, HBKU, Karachi — type the name and open its details: admissions open or closed, subjects, fully/partially/self-funded, deadline, applying fee, and how to apply step by step.",
                        "Oxford, KAUST, HBKU, Karachi — naam likhein aur details kholein: admissions open ya band, subjects, fully/partially/self-funded, deadline, applying fee, aur step by step apply kaise karein.",
                        "آکسفورڈ، KAUST، HBKU، کراچی — نام لکھیں اور تفصیلات کھولیں: داخلہ کھلا یا بند، مضامین، فنڈنگ، آخری تاریخ، فیس اور قدم بہ قدم اپلائی۔",
                        "أكسفورد، KAUST، HBKU، كراتشي — اكتب الاسم وافتح التفاصيل: القبول مفتوح أم مغلق، المواد، التمويل، الموعد، الرسوم وكيفية التقديم خطوة بخطوة.",
                      ])}
                    </p>
                    <form className="mt-3 grid gap-2 sm:grid-cols-[1fr_auto]"
                      onSubmit={(e) => {
                        e.preventDefault();
                        setUniversitySearch((prev) => ({ q: homeUniversityQuery.trim(), nonce: prev.nonce + 1 }));
                        goTab("universities");
                      }}>
                      <label className="block">
                        <span className="sr-only">{pick(lang, ["University name", "University naam", "یونیورسٹی کا نام", "اسم الجامعة"])}</span>
                        <input value={homeUniversityQuery} maxLength={120}
                          onChange={(e) => setHomeUniversityQuery(e.target.value)}
                          aria-label={pick(lang, ["University name to search", "Search karne ke liye university naam", "تلاش کے لیے یونیورسٹی کا نام", "اسم الجامعة للبحث"])}
                          placeholder={pick(lang, ["e.g. University of Oxford, KAUST…", "masalan University of Oxford, KAUST…", "مثلاً یونیورسٹی آف آکسفورڈ، KAUST…", "مثال: جامعة أكسفورد، KAUST…"])}
                          className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-3 text-base outline-none" />
                      </label>
                      <button type="submit"
                        aria-label={pick(lang, ["Search this university", "Ye university search karein", "یہ یونیورسٹی تلاش کریں", "ابحث عن هذه الجامعة"])}
                        className="flex min-h-11 items-center justify-center gap-2 rounded-2xl bg-[#1d4ed8] px-5 py-3 font-extrabold text-white dark:bg-[#a67c1f] dark:text-[#0b1220]">
                        <Building2 size={18} aria-hidden />
                        {pick(lang, ["Search university", "University search karein", "یونیورسٹی تلاش کریں", "ابحث عن الجامعة"])}
                      </button>
                    </form>
                  </section>
                )}
                {/* Recently viewed (26 Dec 2026): small section under
                    the purpose doors, only when this device has
                    viewed Guide options — otherwise it renders
                    nothing and the home page stays simple. */}
                {pendingGuide && !signedIn && (
                  <div className="space-y-2">
                    <button type="button" onClick={() => openGuide(pendingGuide)}
                      className="flex min-h-[56px] w-full items-center justify-center gap-2 rounded-2xl bg-[#15803d] px-5 py-3 text-center text-[16px] font-extrabold leading-snug text-white shadow-sm">
                      {pick(lang, [
                        `Your Guide is ready (${pendingGuide.door} · ${pendingGuide.ctx.destination}) — open it, no login needed`,
                        `Aap ka Guide tayyar hai (${pendingGuide.door} · ${pendingGuide.ctx.destination}) — kholein, login zaroori nahi`,
                        `آپ کا گائیڈ تیار ہے (${pendingGuide.door} · ${pendingGuide.ctx.destination}) — کھولیں، لاگ ان ضروری نہیں`,
                        `دليلك جاهز (${pendingGuide.door} · ${pendingGuide.ctx.destination}) — افتحه، لا حاجة لتسجيل الدخول`,
                      ])}
                    </button>
                    <button type="button" onClick={() => goTab("login")}
                      className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-5 py-3 text-center text-[15px] font-bold leading-snug shadow-sm">
                      {pick(lang, [
                        "Login (optional) — get updates, save all your data in your account",
                        "Login (optional) — updates lein, saara data account mein save karein",
                        "لاگ ان (اختیاری) — اپڈیٹس لیں، سارا ڈیٹا اکاؤنٹ میں محفوظ کریں",
                        "تسجيل الدخول (اختياري) — احصل على التحديثات واحفظ كل بياناتك في حسابك",
                      ])}
                    </button>
                  </div>
                )}
                {easyPhase === "purpose" && signedIn && (
                  <AccountHome compact L={L} lang={lang} signedIn={signedIn}
                    saved={dashboard.data?.saved ?? []} invalidate={invalidate}
                    onOpenGuide={openGuide} onEditGuide={editSavedGuide}
                    onNewGuide={startNewGuide} onGoMyData={() => goTab("privacy")} />
                )}
                {easyPhase === "purpose" && (
                  <RecentlyViewedSection lang={lang} onOpen={openRecentlyViewed} />
                )}
                {easyPhase === "purpose" && (
                <button type="button" onClick={() => setShowMore((v) => !v)} aria-expanded={showMore}
                  className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-5 py-3 text-base font-semibold shadow-sm">
                  {showMore ? pick(lang, ["Hide more options", "Mazeed options chhupayein", "مزید آپشنز چھپائیں", "إخفاء المزيد من الخيارات"]) : pick(lang, ["Updates · Help · Tools · My Data", "Updates · Madad · Tools · Mera Data", "اپڈیٹس · مدد · ٹولز · میرا ڈیٹا", "التحديثات · مساعدة · أدوات · بياناتي"])}
                  <ChevronDown size={20} aria-hidden className={`shrink-0 transition-transform duration-200 ease-out ${showMore ? "rotate-180" : ""}`} />
                </button>
                )}
                {easyPhase === "purpose" && showMore && (<>
                <nav className="grid grid-cols-2 gap-2 sm:grid-cols-3" aria-label={L("More sections", "Mazeed sections")}>
                  {moreTabs.map((t) => {
                    const Icon = t.icon;
                    const label = `${L(t.en, t.ur)}${t.id === "my" && apps.length ? ` (${apps.length})` : ""}`;
                    return (
                      <button key={t.id} type="button" onClick={() => { if (t.id === "universities") setUniversitySearch((prev) => ({ q: "", nonce: prev.nonce + 1 })); goTab(t.id); }} aria-label={label}
                        className="flex min-h-[52px] items-center gap-2.5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2.5 text-left text-[15px] font-semibold shadow-sm">
                        <Icon size={19} aria-hidden className="shrink-0 text-[var(--accent)]" />
                        <span className="min-w-0 flex-1">{label}</span>
                      </button>
                    );
                  })}
                </nav>
                <div className="grid grid-cols-2 gap-2">
                  {([
                    ["country", L("My Country", "Mera Mulk")],
                    ["details", L("My Details", "Meri Details")],
                    ["fees", L("Fees Calculator", "Fees Calculator")],
                    ["route", L("Route Check", "Route Check")],
                  ] as [string, string][]).map(([id, label]) => (
                    <button key={id} type="button" onClick={() => setOpenPopup(id)} aria-haspopup="dialog"
                      className="flex min-h-[52px] items-center justify-center rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2.5 text-[15px] font-semibold shadow-sm">
                      {label}
                    </button>
                  ))}
                </div>
                <PopupForm hideSummary open={openPopup === "country"} onOpenChange={(v) => setOpenPopup(v ? "country" : null)}
                  title={L("My Country", "Mera Mulk")} summary=""
                  openLabel={L("Open", "Kholein")} closeLabel={L("Close", "Band karein")}>
                <GlobalPanel lang={lang} L={L}
                  nationalityCode={nationalityCode} residenceCode={residenceCode} currency={currency}
                  onNationality={(v) => { setNationalityCode(v); scopedSet("nationality", v); const c = profileFor(v).currency; setCurrency(c); scopedSet("currency", c); }}
                  onResidence={(v) => { setResidenceCode(v); scopedSet("residence", v); }}
                  onCurrency={(v) => { setCurrency(v); scopedSet("currency", v); }} />
                </PopupForm>
                <PopupForm hideSummary open={openPopup === "details"} onOpenChange={(v) => setOpenPopup(v ? "details" : null)}
                  title={L("My Details", "Meri Details")} summary=""
                  openLabel={L("Open", "Kholein")} closeLabel={L("Close", "Band karein")}>
                  <ProfileForm data={dashboard.data} L={L} invalidate={invalidate} />
                </PopupForm>
                <PopupForm hideSummary open={openPopup === "fees"} onOpenChange={(v) => setOpenPopup(v ? "fees" : null)}
                  title={L("Fees Calculator", "Fees Calculator")} summary=""
                  openLabel={L("Open", "Kholein")} closeLabel={L("Close", "Band karein")}>
                  <FeesCalculator key={currency} L={L} currency={currency} />
                </PopupForm>
                <PopupForm hideSummary open={openPopup === "route"} onOpenChange={(v) => setOpenPopup(v ? "route" : null)}
                  title={L("Route Check", "Route Check")} summary=""
                  openLabel={L("Open", "Kholein")} closeLabel={L("Close", "Band karein")}>
                <StartFlow key={`${presetDestination}-${nationalityCode}-${residenceCode}-${globalCtx.nationality}-${globalCtx.residence}-${globalCtx.destination}`} lang={lang} L={L} invalidate={invalidate} initialNationality={globalCtx.nationality || (nationalityCode === "OTHER" ? "" : profileFor(nationalityCode).name)} initialResidence={globalCtx.residence || (residenceCode === "OTHER" ? "" : profileFor(residenceCode).name)}
                  initialDestination={globalCtx.destination !== "any" ? globalCtx.destination : presetDestination}
                  onCreated={(id) => { setOpenPopup(null); setOpenId(id); }} />
                </PopupForm>
                </>)}
                {/* Countries back on the home page, below the purpose
                    cards (owner 24 Dec 2026: "Nicha sa countries kidr
                    gai home page sa?"). The 24 Dec simplification had
                    moved them to Updates only; the owner wants them
                    here again. Purpose cards stay first — countries
                    are one scroll below, and tapping one opens its
                    eligibility flow. */}
                {easyPhase === "purpose" && (
                <PopularCountryCards lang={lang} selected={globalCtx.destination}
                  opportunities={opportunityCountries(dashboard.data?.updates ?? [], globalCtx.nationality || globalCtx.residence)}
                  onPick={pickCountry} />
                )}
              </div>
            )}
            {tab === "login" && (
              <LoginGate lang={lang}
                summary={pendingGuide
                  ? `${pendingGuide.door} · ${pendingGuide.ctx.destination}`
                  : pendingTab ?? undefined}
                onLoggedIn={(consent) => void handleLoggedIn(consent, true)}
                onSkip={() => { if (pendingGuide) openGuide(pendingGuide); else goBack(); }}
                onBack={goBack} />
            )}
            {tab === "result" && (guideEntry ? (
              <EasyResultGuide lang={lang} door={guideEntry.door} answers={guideEntry.answers} ctx={guideEntry.ctx} initialChosenKey={guideEntry.chosenKey}
                onSeeMore={(door: EasyDoor) => goTab(door)}
                onOpenFileBuilder={() => goTab("file")}
                onOpenUniversities={() => { setUniversitySearch((prev) => ({ q: "", nonce: prev.nonce + 1 })); goTab("universities"); }}
                signedIn={signedIn} saved={dashboard.data?.saved ?? []} onSavedChange={invalidate}
                onLoginOptional={() => goTab("login")}
                onChangeAnswers={() => { setEasyResume((prev) => ({  door: guideEntry.door, answers: guideEntry.answers, gStep: -1, qIndex: 99, nonce: prev.nonce + 1 })); goTab("start"); }}
                onChangeDestination={() => { setEasyResume((prev) => ({  door: guideEntry.door, answers: guideEntry.answers, gStep: 3, nonce: prev.nonce + 1 })); goTab("start"); }}
                onContextChange={(ctx) => { saveGlobalContext(ctx); setGlobalCtx(ctx); setGuideEntry((prev) => prev ? { ...prev, ctx } : prev); }}
                onRestart={() => { setEasyResume((prev) => ({ door: null, answers: {}, gStep: 0, nonce: prev.nonce + 1 })); goTab("start"); }} />
            ) : (
              <div className="mt-5 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-sm">
                <p className="text-base font-semibold leading-relaxed">
                  {pick(lang, ["Your Guide page opens after you answer the simple questions. Start from Easy Start.",
                               "Aap ka Guide page asaan sawalon ke jawab ke baad khulta hai. Easy Start se shuru karein.",
                               "آپ کا گائیڈ پیج آسان سوالوں کے جواب کے بعد کھلتا ہے۔ آسان آغاز سے شروع کریں۔",
                               "تُفتح صفحة دليلك بعد إجابتك عن الأسئلة البسيطة. ابدأ من البداية السهلة."])}
                </p>
                <button type="button" onClick={() => goTab("start")}
                  className="mt-3 flex min-h-[56px] w-full items-center justify-center rounded-2xl bg-[#15803d] px-5 py-3 text-lg font-extrabold text-white">
                  {pick(lang, ["Start here", "Yahan se shuru karein", "یہاں سے شروع کریں", "ابدأ هنا"])}
                </button>
              </div>
            ))}
            {tab === "study" && <StudyDoor data={dashboard.data} L={L} invalidate={invalidate} />}
            {tab === "work" && <WorkDoor data={dashboard.data} L={L} invalidate={invalidate} />}
            {tab === "visit" && <VisitDoor data={dashboard.data} L={L} invalidate={invalidate} />}
            {tab === "hajj" && <div className="mt-5"><HajjDoor lang={lang} nationality={globalCtx.nationality || (nationalityCode === "OTHER" ? "" : profileFor(nationalityCode).name)} residence={globalCtx.residence || (residenceCode === "OTHER" ? "" : profileFor(residenceCode).name)} currency={currency} /></div>}
            {(tab === "business" || tab === "family" || tab === "medical" || tab === "transit") && (
              <CategoryDoorPage lang={lang} door={tab} onStart={(door) => { setEasyResume((prev) => ({ door, answers: {}, gStep: 3, nonce: prev.nonce + 1 })); setEasyPhase("region"); goTab("start"); }} />
            )}
            {tab === "universities" && <GlobalUniversities key={`uni-${globalCtx.destination}-${universitySearch.nonce}`} L={L} lang={lang} saved={dashboard.data?.saved ?? []} invalidate={invalidate}
              initialCountry={universitySearch.q ? "" : globalCtx.destination !== "any" ? globalCtx.destination : ""}
              initialQuery={universitySearch.q} />}
            {tab === "official" && <OfficialWebsites L={L} lang={lang} />}
            {tab === "guide" && (<div><HelpExtras lang={lang} onPickDoor={(door) => {
                    if (door === "hajj") { goTab("hajj"); return; }
                    setEasyResume((prev) => ({ door, answers: {}, gStep: 3, nonce: prev.nonce + 1 }));
                    setEasyPhase("region"); goTab("start");
                  }} /><UserGuide L={L} lang={lang} /><Guides L={L} /></div>)}
            {tab === "tools" && (<div><ToolsHub L={L} lang={lang} saved={dashboard.data?.saved ?? []} invalidate={invalidate} /><FaqSection L={L} lang={lang} /></div>)}
            {tab === "file" && (
              <div className="mt-5 space-y-5">
                <LocalFileBuilder key={scanEntry ? `scan-${scanEntry.nonce}` : "file"} L={L} lang={lang} data={dashboard.data} invalidate={invalidate}
                  initialRoute={scanEntry?.goal} globalCtx={scanEntry?.ctx ?? globalCtx} onOpenReport={() => goTab("report")}
                  onOpenPrivacy={() => goTab("privacy")} onBack={() => goTab("start")} />
                <FileBuilder data={dashboard.data} L={L} invalidate={invalidate} />
              </div>
            )}
            {tab === "privacy" && (
              <div className="mt-5 space-y-5">
                <SystemStatusCard L={L} />
                <GoogleLoginCard L={L} lang={lang} onLogin={() => void handleLoggedIn(false)} />
                <AccountHome L={L} lang={lang} signedIn={signedIn}
                  saved={dashboard.data?.saved ?? []} invalidate={invalidate}
                  onOpenGuide={openGuide} onEditGuide={editSavedGuide}
                  onNewGuide={startNewGuide} onGoMyData={() => goTab("privacy")} />
                <InstallAppCard L={L} />
                <ProfileForm data={dashboard.data} L={L} invalidate={invalidate} />
                <EmailAlertsCard L={L} />
                <AdminPanel L={L} />
                <TermsCard L={L} />
                <PrivacySection data={dashboard.data} L={L} lang={lang} invalidate={invalidate} />
              </div>
            )}
            {tab === "my" && (
              <div className="space-y-5">
                <MyApplications apps={apps} L={L} onOpen={setOpenId} invalidate={invalidate}
                  onStart={() => goTab("start")} />
                <FileBuilder data={dashboard.data} L={L} invalidate={invalidate} />
                <AlertsAndAdmin data={dashboard.data} L={L} />
              </div>
            )}
            {tab === "safety" && (
              <div className="space-y-5">
                <div className="mt-5">
                  <PopupForm title={L("Scam Check", "Scam Check")}
                    summary={L("Check what an agent told you.", "Agent ki baat check karein.")}
                    openLabel={L("Start check", "Check shuru karein")} closeLabel={L("Close", "Band karein")}>
                    <ScamChecker data={dashboard.data} L={L} lang={lang} invalidate={invalidate} />
                  </PopupForm>
                </div>
                <Safety L={L} />
              </div>
            )}
            {tab === "report" && (
              <div className="mt-5">
                <PopupForm title={L("My Report", "Meri Report")}
                  summary={L("Your options, documents and next steps.", "Aap ke options, documents aur next steps.")}
                  openLabel={L("Start report", "Report shuru karein")} closeLabel={L("Close", "Band karein")}>
                  <PersonalReport L={L} lang={lang} profileJson={dashboard.data?.profileJson} />
                </PopupForm>
              </div>
            )}
            {tab === "updates" && (
              <div className="space-y-5">
                {/* Same country cards as the home page below the
                    purpose cards (restored there 24 Dec 2026 at the
                    owner's ask), kept here with the updates feed. */}
                <PopularCountryCards lang={lang} selected={globalCtx.destination}
                  opportunities={opportunityCountries(dashboard.data?.updates ?? [], globalCtx.nationality || globalCtx.residence)}
                  onPick={pickCountry} />
                <Updates data={dashboard.data} L={L} refresh={refresh} />
                <QualityPanel L={L} lang={lang} updates={dashboard.data?.updates ?? []}
                  lastRefreshLabel={L("Official refresh runs twice daily + on open when stale", "Official refresh din mein do dafa + page khulne par purana ho to khud")}
                  onGoTab={() => goTab("start")} />
                <AlertsAndAdmin data={dashboard.data} L={L} />
              </div>
            )}
          </>
        )}
        </div>

        {showStartChrome && (
        <footer className="mt-12 border-t border-[var(--border)] pt-8 text-sm leading-relaxed text-[var(--dim)]">
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <p className="flex items-center gap-2 text-[16px] font-extrabold text-[var(--text)]">
                <span aria-hidden className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#1d4ed8] text-white"><Plane size={16} aria-hidden /></span>
                Viyora
              </p>
              <p className="mt-3 max-w-xs">
                {pick(lang, ["Guidance only — not a government website and not an agent. Apply and pay yourself on the official website. No visa guarantee.",
                             "Sirf guidance hai — government website nahi, agent bhi nahi. Apply aur fees khud official website par karein. Visa ki guarantee nahi.",
                             "صرف رہنمائی ہے — سرکاری ویب سائٹ نہیں، ایجنٹ بھی نہیں۔ اپلائی اور فیس خود سرکاری ویب سائٹ پر کریں۔ ویزا کی ضمانت نہیں۔",
                             "إرشاد فقط — ليس موقعاً حكومياً ولا وكيلاً. قدّم وادفع بنفسك في الموقع الرسمي. لا ضمان للتأشيرة."])}
              </p>
            </div>
            <nav aria-label={pick(lang, ["Explore", "Explore", "دیکھیں", "استكشف"])}>
              <h2 className="text-[13px] font-bold uppercase tracking-wide text-[var(--text)]">{pick(lang, ["Explore", "Explore", "دیکھیں", "استكشف"])}</h2>
              <ul className="mt-3 space-y-1">
                {([["study", ["Study", "Study", "اسٹڈی", "الدراسة"]], ["work", ["Jobs", "Jobs", "جابز", "الوظائف"]], ["visit", ["Visit", "Visit", "وزٹ", "الزيارة"]], ["hajj", ["Hajj & Umrah", "Hajj & Umrah", "حج و عمرہ", "الحج والعمرة"]], ["universities", ["Universities", "Universities", "یونیورسٹیاں", "الجامعات"]], ["updates", ["Updates", "Updates", "اپڈیٹس", "التحديثات"]]] as [Tab, Quad][]).map(([id, label]) => (
                  <li key={label[0]}><button type="button" onClick={() => goTab(id)} className="footer-link">{pick(lang, label)}</button></li>
                ))}
              </ul>
            </nav>
            <nav aria-label={pick(lang, ["Trust & safety", "Trust & safety", "اعتماد و حفاظت", "الثقة والسلامة"])}>
              <h2 className="text-[13px] font-bold uppercase tracking-wide text-[var(--text)]">{pick(lang, ["Trust & safety", "Trust & safety", "اعتماد و حفاظت", "الثقة والسلامة"])}</h2>
              <ul className="mt-3 space-y-1">
                {([["privacy", ["Privacy & your data", "Privacy & aap ka data", "پرائیویسی و آپ کا ڈیٹا", "الخصوصية وبياناتك"]], ["privacy", ["Terms", "Terms / Sharaait", "شرائط", "الشروط"]], ["safety", ["Scam check", "Scam check", "اسکیم چیک", "فحص الاحتيال"]], ["official", ["Official websites", "Official websites", "سرکاری ویب سائٹس", "المواقع الرسمية"]], ["guide", ["Help & contact", "Madad & rabta", "مدد و رابطہ", "المساعدة والتواصل"]]] as [Tab, Quad][]).map(([id, label]) => (
                  <li key={label[0]}><button type="button" onClick={() => goTab(id)} className="footer-link">{pick(lang, label)}</button></li>
                ))}
              </ul>
            </nav>
            <div>
              <h2 className="text-[13px] font-bold uppercase tracking-wide text-[var(--text)]">{pick(lang, ["Stay safe", "Mehfooz rahein", "محفوظ رہیں", "ابقَ آمناً"])}</h2>
              <p className="mt-3 max-w-xs">
                {pick(lang, ["Only enter your Viyora password on Viyora's own sign-in form. Never share your password, OTP, passport or bank details with any person or agent. We never take visa fees.",
                             "Apna Viyora password sirf Viyora ke apne sign-in form par likhein. Password, OTP, passport ya bank details kisi shakhs ya agent ko kabhi na dein. Hum visa fees kabhi nahi lete.",
                             "اپنا ویورا پاس ورڈ صرف ویورا کے اپنے سائن ان فارم پر لکھیں۔ پاس ورڈ، او ٹی پی، پاسپورٹ یا بینک تفصیلات کسی شخص یا ایجنٹ کو کبھی نہ دیں۔ ہم ویزا فیس کبھی نہیں لیتے۔",
                             "أدخل كلمة مرور Viyora فقط في نموذج تسجيل دخول Viyora نفسه. لا تشارك كلمة المرور أو رمز التحقق أو الجواز أو تفاصيل البنك مع أي شخص أو وكيل أبداً. لا نأخذ رسوم تأشيرة أبداً."])}
              </p>
            </div>
          </div>
          <div className="mt-8 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] pt-4 text-[13px]">
            <p>© {new Date().getFullYear()} Viyora</p>
            <p>{pick(lang, ["Free · Official links only · Login optional", "Free · Sirf official links · Login optional", "مفت · صرف سرکاری لنکس · لاگ ان اختیاری", "مجاني · روابط رسمية فقط · تسجيل الدخول اختياري"])}</p>
          </div>
        </footer>
        )}
      </main>
    </div>
  );
}

/* ---------------- Language switcher ---------------- */
// Big, clear buttons — easy to find and tap, even for simple users.
// English is first and is the default for new visitors; the choice is
// remembered on this device.
function LanguageSwitcher(props: {
  lang: Lang; L: (en: string, ur: string) => string;
  onChange: (v: Lang) => void; dark?: boolean;
}) {
  const { lang, L, dark } = props;
  const ready = LANGUAGES.filter((l) => l.ready);
  const coming = LANGUAGES.filter((l) => !l.ready);
  // Hero (dark): one big clear language picker, so 14 languages never
  // push the headline off a phone screen. Footer: every language as a
  // big tap button in its own script.
  if (dark) {
    return (
      <label className="flex min-h-12 items-center gap-2 py-1 text-sm font-semibold text-[var(--text)]">
        <Globe2 size={18} aria-hidden className="shrink-0 text-[var(--accent)]" />
        <span className="hidden min-[420px]:inline">{L("Language", "Zaban")}:</span>
        <select aria-label={L("Language", "Zaban")} value={lang}
          onChange={(e) => props.onChange(e.target.value as Lang)}
          className="min-h-11 w-[7rem] cursor-pointer rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] py-2 pl-3 pr-7 text-[15px] font-semibold text-[var(--text)] sm:w-auto sm:max-w-[11rem]">
          {ready.map((l) => (
            <option key={l.id} value={l.id} lang={l.id === "ur-roman" ? "ur-Latn" : l.id}>
              {l.native}{l.native !== l.label ? ` · ${l.label}` : ""}
            </option>
          ))}
        </select>
      </label>
    );
  }
  return (
    <div className={dark ? "" : "mt-4 border-t border-[var(--border)] pt-4"}>
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label={L("Language", "Zaban")}>
        <span className={`flex items-center gap-1.5 text-sm font-bold ${dark ? "text-white" : "text-[var(--text)]"}`}>
          <Globe2 size={17} aria-hidden className={dark ? "hidden min-[420px]:block" : ""} /> <span className={dark ? "hidden min-[420px]:inline" : ""}>{L("Language", "Zaban")}:</span>
        </span>
        {ready.map((l) => {
          const active = lang === l.id;
          return (
            <button key={l.id} type="button" aria-pressed={active}
              aria-label={`${L("Language", "Zaban")}: ${l.label}`}
              onClick={() => props.onChange(l.id as Lang)}
              className={`min-h-11 whitespace-nowrap rounded-full px-2.5 py-2 text-[13px] font-bold sm:px-4 sm:py-2.5 sm:text-sm ${
                active
                  ? "bg-[#a67c1f] text-[#0b1220]"
                  : dark
                    ? "border border-white/40 bg-white/10 text-white"
                    : "border border-[var(--border)] bg-[var(--surface)] text-[var(--text)]"
              }`}>
              {l.native}
            </button>
          );
        })}
      </div>
      {coming.length > 0 && (
        <p className={`mt-2 text-xs leading-relaxed ${dark ? "hidden text-white/70 lg:block" : "text-[var(--dim)]"}`}>
          {L("More languages coming soon", "Mazeed zubanein jald aa rahi hain")}: {coming.map((l) => l.native).join(" · ")}
        </p>
      )}
    </div>
  );
}

/* ---------------- Global foundation panel ---------------- */
function GlobalPanel(props: {
  lang: Lang; L: (en: string, ur: string) => string;
  nationalityCode: string; residenceCode: string; currency: string;
  onNationality: (v: string) => void; onResidence: (v: string) => void; onCurrency: (v: string) => void;
}) {
  const { L, lang } = props;
  const currencies = [...new Set(COUNTRY_PROFILES.map((c) => c.currency))];
  const sel = "w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-3 text-base outline-none focus:border-[#a67c1f]";
  const today = new Date().toISOString();
  let hijri = "";
  try {
    hijri = new Intl.DateTimeFormat(`${localeForLang(lang)}-u-ca-islamic`, { day: "numeric", month: "long", year: "numeric" }).format(new Date());
  } catch { hijri = ""; }
  return (
    <section className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-sm sm:p-6" aria-label="Your country and currency">
      <h2 className="flex items-center gap-2 text-xl font-bold">
        <Globe2 className="text-[var(--gold)]" aria-hidden />
        {pick(lang, ["My Country", "Mera Mulk", "میرا ملک", "بلدي"])}
      </h2>
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold">{L("Passport country", "Passport wala mulk")}</span>
          <select aria-label="Passport country" className={sel} value={props.nationalityCode} onChange={(e) => props.onNationality(e.target.value)}>
            {COUNTRY_PROFILES.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}
          </select>
        </label>
        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold">{L("Country you live in", "Rehne wala mulk")}</span>
          <select aria-label="Residence country" className={sel} value={props.residenceCode} onChange={(e) => props.onResidence(e.target.value)}>
            {COUNTRY_PROFILES.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}
          </select>
        </label>
        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold">{L("Currency for costs", "Kharchon ki currency")}</span>
          <select aria-label="Currency" className={sel} value={props.currency} onChange={(e) => props.onCurrency(e.target.value)}>
            {currencies.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </label>
      </div>
      <p className="mt-3 rounded-xl bg-[var(--surface2)] p-3 text-sm">
        {L("Today", "Aaj")}: <strong>{fmtDate(today, localeForLang(lang))}</strong>
        {hijri && <> · <strong>{hijri}</strong> <span className="text-[var(--dim)]">({L("Hijri — moon-sighting decides final dates", "Hijri — final tareekh chand dekhne se")})</span></>}
      </p>
    </section>
  );
}

/* ---------------- Country picker ---------------- */
function CountryPicker(props: {
  label: string; value: string; onChange: (v: string) => void; detailedOnlyHint?: string;
}) {
  const [query, setQuery] = useState("");
  const [focused, setFocused] = useState(false);
  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = q ? COUNTRIES.filter((c) => c.toLowerCase().includes(q)) : COUNTRIES;
    return list.slice(0, 40);
  }, [query]);
  return (
    <div className="relative">
      <label htmlFor={`cp-${props.label}`} className="mb-1.5 block text-sm font-semibold">{props.label}</label>
      <input
        id={`cp-${props.label}`}
        aria-label={props.label}
        value={focused ? query : props.value}
        placeholder={props.value || "Type to search countries…"}
        onFocus={() => { setFocused(true); setQuery(""); }}
        onBlur={() => setTimeout(() => setFocused(false), 180)}
        onChange={(e) => setQuery(e.target.value)}
        className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-3 text-base outline-none focus:border-[#a67c1f]"
      />
      {focused && (
        <ul className="absolute z-30 mt-1 max-h-64 w-full overflow-auto rounded-xl border border-[var(--border)] bg-[var(--surface)] shadow-xl" aria-label={`${props.label} options`}>
          {matches.length === 0 && <li className="px-3.5 py-3 text-sm text-[var(--dim)]">No country found — check spelling.</li>}
          {matches.map((c) => (
            <li key={c}>
              <button type="button" aria-label={`Select ${c}`}
                onMouseDown={(e) => { e.preventDefault(); props.onChange(c); setFocused(false); setQuery(""); }}
                className="flex w-full items-center justify-between px-3.5 py-2.5 text-left text-base hover:bg-[var(--surface2)]">
                <span>{c}</span>
                {guideFor(c) && <span className="rounded-full bg-[#15803d]/15 px-2 py-0.5 text-xs font-bold text-[var(--teal)]">Detailed guide</span>}
              </button>
            </li>
          ))}
        </ul>
      )}
      {props.detailedOnlyHint && <p className="mt-1 text-xs text-[var(--dim)]">{props.detailedOnlyHint}</p>}
    </div>
  );
}

/* ---------------- Start flow ---------------- */
function StartFlow(props: {
  lang: Lang; L: (en: string, ur: string) => string;
  invalidate: () => void; onCreated: (id: number) => void;
  initialDestination?: string; initialNationality?: string; initialResidence?: string;
}) {
  const { L } = props;
  const [nationality, setNationality] = useState(props.initialNationality ?? "");
  const [residence, setResidence] = useState(props.initialResidence ?? "");
  const [destination, setDestination] = useState(props.initialDestination ?? "Portugal");
  const [purpose, setPurpose] = useState<Purpose>("study");
  const [profile, setProfile] = useState<Profile>(EMPTY_PROFILE);
  const [error, setError] = useState("");

  const answered = PROFILE_QUESTIONS.every((q) => profile[q.key]);
  const preview = answered ? readiness(profile) : null;
  const guide = guideFor(destination);

  const create = useMutation({
    mutationFn: () => {
      const r = readiness(profile);
      return api.createApplication({
        token: getSessionToken() || undefined,
        nationality, residence, destination, purpose,
        profileJson: JSON.stringify(profile),
        readinessScore: r.score,
        checklist: buildChecklist(destination, purpose),
      });
    },
    onSuccess: (res) => { props.invalidate(); props.onCreated(res.id); },
    onError: (e) => setError(e instanceof Error ? e.message : "Could not save. Please try again."),
  });

  const submit = () => {
    if (!nationality || !residence || !destination) {
      setError(L("Please choose your nationality, current country and destination country.", "Baraye meharbani nationality, mojooda mulk aur destination mulk choose karein."));
      return;
    }
    if (nationality === destination) {
      setError(L("Destination is the same as your nationality — choose the country you want to travel to.", "Destination wohi mulk hai jis ki nationality hai — woh mulk choose karein jahan jana hai."));
      return;
    }
    if (!answered) {
      setError(L("Please answer all profile questions so your readiness result is honest.", "Baraye meharbani tamam sawalon ke jawab dein taake readiness result sachha ho."));
      return;
    }
    setError("");
    create.mutate();
  };

  return (
    <div className="mt-5 space-y-5">
      <section className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-sm sm:p-6">
        <h2 className="flex items-center gap-2 text-xl font-bold">
          <MapPinned className="text-[var(--gold)]" aria-hidden />
          {L("Step 1 — Your route", "Step 1 — Aap ka route")}
        </h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <CountryPicker label={L("Your nationality (passport country)", "Aap ki nationality (passport wala mulk)")} value={nationality} onChange={setNationality} />
          <CountryPicker label={L("Country you live in now", "Abhi kis mulk mein rehte hain")} value={residence} onChange={setResidence} />
          <CountryPicker label={L("Destination country", "Destination mulk (jahan jana hai)")} value={destination} onChange={setDestination}
            detailedOnlyHint={guide
              ? L(`Detailed official guide available for ${destination}.`, `${destination} ke liye detailed official guide mojood hai.`)
              : L("General safe roadmap + official-channel guidance for this country.", "Is mulk ke liye general safe roadmap + official channel guidance milegi.")} />
        </div>

        <h3 className="mt-6 text-base font-bold">{L("Purpose of travel", "Safar ka purpose")}</h3>
        <div className="mt-2 grid grid-cols-2 gap-2 lg:grid-cols-4">
          {PURPOSES.map((p) => (
            <button key={p.id} type="button" onClick={() => setPurpose(p.id)} aria-pressed={purpose === p.id}
              aria-label={`Purpose ${p.en}`}
              className={`rounded-2xl border p-3 text-left ${purpose === p.id ? "border-[#a67c1f] bg-[#a67c1f]/10" : "border-[var(--border)] bg-[var(--surface)]"}`}>
              <span className="block font-bold">{L(p.en, p.ur)}</span>
              <span className="mt-0.5 block text-xs leading-snug text-[var(--dim)]">{L(p.hintEn, p.hintUr)}</span>
            </button>
          ))}
        </div>
        <p className="mt-4 rounded-xl bg-[var(--surface2)] p-3 text-sm">
          <strong>{nationality}</strong> → <strong>{destination}</strong> · {purposeLabel(purpose, L)}
          {guide && <> · {L("Apply via:", "Apply karein:")} {guide.authority}</>}
        </p>
      </section>

      <section className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-sm sm:p-6">
        <h2 className="flex items-center gap-2 text-xl font-bold">
          <Sparkles className="text-[var(--gold)]" aria-hidden />
          {L("Step 2 — Honest profile check", "Step 2 — Sachha profile check")}
        </h2>
        <p className="mt-1 text-sm text-[var(--dim)]">
          {L("Answer truthfully. This gives a readiness score — not an approval chance. No passport numbers, no passwords, no payment details are asked here.",
             "Sach jawab dein. Yeh readiness score deta hai — approval ki guarantee nahi. Yahan passport number, password ya payment details nahi mangi jatin.")}
        </p>
        <div className="mt-4 space-y-5">
          {PROFILE_QUESTIONS.map((q, qi) => (
            <fieldset key={q.key}>
              <legend className="text-base font-semibold">{qi + 1}. {L(q.en, q.ur)}</legend>
              <div className="mt-2 flex flex-wrap gap-2">
                {q.options.map((o) => (
                  <button key={o.value} type="button" aria-pressed={profile[q.key] === o.value}
                    aria-label={`${L(q.en, q.ur)} — ${L(o.en, o.ur)}`}
                    onClick={() => setProfile((prev) => ({ ...prev, [q.key]: o.value }))}
                    className={`rounded-full border px-3.5 py-2.5 text-sm font-semibold ${profile[q.key] === o.value ? "border-[#1d4ed8] bg-[#1d4ed8] text-white dark:border-[#a67c1f] dark:bg-[#a67c1f] dark:text-[#0b1220]" : "border-[var(--border)] bg-[var(--surface)]"}`}>
                    {L(o.en, o.ur)}
                  </button>
                ))}
              </div>
            </fieldset>
          ))}
        </div>

        {preview && (
          <div className="mt-6 rounded-2xl bg-[var(--surface2)] p-4">
            <div className="flex items-center justify-between gap-3">
              <span className="font-bold">{L("Your readiness", "Aap ki tayyari")}</span>
              <span className="text-2xl font-extrabold">{preview.score}/100</span>
            </div>
            <div className="mt-2 h-3 overflow-hidden rounded-full bg-[var(--border)]" role="progressbar" aria-valuenow={preview.score} aria-valuemin={0} aria-valuemax={100} aria-label="Readiness score">
              <div className={`h-full rounded-full ${preview.score >= 75 ? "bg-[#15803d]" : preview.score >= 55 ? "bg-[#a67c1f]" : "bg-[#b3261e]"}`} style={{ width: `${preview.score}%` }} />
            </div>
            <p className="mt-2 text-sm font-semibold">{readinessLabel(preview.score, L)}</p>
            <p className="mt-1 text-sm text-[var(--dim)]">
              {L("Full reasons, gaps to fix, roadmap, checklist, official links, timeline and interview prep will open after you save this plan.",
                 "Poori wajah, theek karne wali kamiyan, roadmap, checklist, official links, timeline aur interview tayyari plan save karne ke baad khulegi.")}
            </p>
          </div>
        )}

        {error && <p role="alert" className="mt-4 rounded-xl bg-[#b3261e]/10 p-3 text-sm font-semibold text-[var(--red)]">{error}</p>}
        <button type="button" onClick={submit} disabled={create.isPending}
          className="mt-5 w-full rounded-2xl bg-[#1d4ed8] px-5 py-4 text-base font-bold text-white shadow disabled:opacity-60 dark:bg-[#a67c1f] dark:text-[#0b1220]">
          {create.isPending
            ? L("Saving your plan…", "Aap ka plan save ho raha hai…")
            : L("Save my plan & see full roadmap →", "Mera plan save karein aur poora roadmap dekhein →")}
        </button>
      </section>
    </div>
  );
}

function readinessLabel(score: number, L: (en: string, ur: string) => string): string {
  if (score >= 80) return L("Strong file — ready to apply carefully.", "Mazboot file — ehtiyaat se apply karne ke liye tayyar.");
  if (score >= 65) return L("Almost ready — fix the small gaps first.", "Qareeb tayyar — pehle choti kamiyan theek karein.");
  if (score >= 45) return L("Prepare more before paying any fee.", "Fee dene se pehle aur tayyari karein.");
  return L("High refusal risk right now — fix the gaps first, do not apply yet.", "Abhi refusal ka risk zyada hai — pehle kamiyan theek karein, abhi apply na karein.");
}

/* ---------------- My applications ---------------- */
function MyApplications(props: {
  apps: Application[]; L: (en: string, ur: string) => string;
  onOpen: (id: number) => void; invalidate: () => void; onStart: () => void;
}) {
  const { L } = props;
  const del = useMutation({
    mutationFn: (id: number) => api.deleteApplication({ token: getSessionToken() || undefined, id }),
    onSettled: props.invalidate,
  });
  if (props.apps.length === 0) {
    return (
      <section className="mt-5 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 text-center shadow-sm">
        <ClipboardCheck className="mx-auto text-[var(--gold)]" size={36} aria-hidden />
        <h2 className="mt-3 text-xl font-bold">{L("No saved applications yet", "Abhi koi saved application nahi")}</h2>
        <p className="mx-auto mt-1 max-w-md text-sm text-[var(--dim)]">
          {L("Start your first route check and it will be saved here with its checklist and tracker, so you can continue anytime.",
             "Apna pehla route check shuru karein — woh checklist aur tracker ke saath yahan save ho jayega taake aap kabhi bhi continue kar saken.")}
        </p>
        <button type="button" onClick={props.onStart} className="mt-4 rounded-2xl bg-[#1d4ed8] px-5 py-3 font-bold text-white dark:bg-[#a67c1f] dark:text-[#0b1220]">
          {L("Start my application", "Meri application shuru karein")}
        </button>
      </section>
    );
  }
  return (
    <div className="mt-5 space-y-3">
      {props.apps.map((a) => {
        const done = a.checklist.filter((c) => c.done).length;
        const stage = STAGES.find((s) => s.id === a.stage);
        return (
          <article key={a.id} className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold">{a.nationality} → {a.destination}</h2>
                <p className="text-sm text-[var(--dim)]">
                  {purposeLabel(a.purpose, L)} · {L("Living in", "Rehte hain")} {a.residence}
                  {stage && <> · {L(stage.en, stage.ur)}</>}
                </p>
              </div>
              <span className={`rounded-full px-3 py-1 text-sm font-extrabold ${a.readinessScore >= 65 ? "bg-[#15803d]/15 text-[var(--teal)]" : a.readinessScore >= 45 ? "bg-[#a67c1f]/20 text-[var(--amber)]" : "bg-[#b3261e]/10 text-[var(--red)]"}`}>
                {a.readinessScore}/100
              </span>
            </div>
            <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-[var(--border)]" aria-label={`Documents ready ${done} of ${a.checklist.length}`}>
              <div className="h-full bg-[#15803d]" style={{ width: `${a.checklist.length ? (done / a.checklist.length) * 100 : 0}%` }} />
            </div>
            <p className="mt-1.5 text-sm text-[var(--dim)]">
              {done}/{a.checklist.length} {L("documents ready", "documents tayyar")}
              {a.targetDate && <> · {L("Target travel", "Target travel")} {a.targetDate}</>}
              {a.appointmentDate && <> · {L("Appointment", "Appointment")} {a.appointmentDate}</>}
            </p>
            <div className="mt-3 flex gap-2">
              <button type="button" onClick={() => props.onOpen(a.id)} aria-label={`Open ${a.destination} application`}
                className="flex-1 rounded-xl bg-[#1d4ed8] px-4 py-3 font-bold text-white dark:bg-[#a67c1f] dark:text-[#0b1220]">
                {L("Continue →", "Continue karein →")}
              </button>
              <button type="button" onClick={() => del.mutate(a.id)} disabled={del.isPending}
                aria-label={`Delete ${a.destination} application`}
                className="rounded-xl border border-[var(--border)] px-3.5 py-3 text-[var(--red)]">
                <Trash2 size={18} aria-hidden />
              </button>
            </div>
          </article>
        );
      })}
    </div>
  );
}

/* ---------------- Detail ---------------- */
function ApplicationDetail(props: {
  app: Application; lang: Lang; L: (en: string, ur: string) => string;
  onBack: () => void; invalidate: () => void;
}) {
  const { app, L } = props;
  const purpose = (PURPOSES.some((p) => p.id === app.purpose) ? app.purpose : "other") as Purpose;
  const profile = useMemo<Profile>(() => {
    try { return { ...EMPTY_PROFILE, ...(JSON.parse(app.profileJson) as Partial<Profile>) }; }
    catch { return EMPTY_PROFILE; }
  }, [app.profileJson]);
  const r = readiness(profile);
  const guide = guideFor(app.destination);
  const steps = roadmap(app.destination, purpose, app.residence);
  const questions = interviewQuestions(purpose, app.destination);
  const done = app.checklist.filter((c) => c.done).length;

  const [stage, setStage] = useState<"preparing" | "form" | "appointment" | "submitted" | "waiting" | "approved" | "refused">(
    (["preparing", "form", "appointment", "submitted", "waiting", "approved", "refused"] as const).includes(app.stage as never) ? app.stage as "preparing" : "preparing",
  );
  const [targetDate, setTargetDate] = useState(app.targetDate ?? "");
  const [appointmentDate, setAppointmentDate] = useState(app.appointmentDate ?? "");
  const [notes, setNotes] = useState(app.notes);
  const [savedMsg, setSavedMsg] = useState("");

  const toggle = useMutation({
    mutationFn: (v: { itemId: number; done: boolean }) => api.toggleChecklistItem({ token: getSessionToken() || undefined, ...v }),
    onSettled: props.invalidate,
  });
  const saveTracker = useMutation({
    mutationFn: () => api.updateApplication({
      token: getSessionToken() || undefined,
      id: app.id, stage,
      targetDate: targetDate || null,
      appointmentDate: appointmentDate || null,
      notes,
    }),
    onSuccess: () => { setSavedMsg(L("Tracker saved ✓", "Tracker save ho gaya ✓")); props.invalidate(); },
    onError: (e) => setSavedMsg(e instanceof Error ? e.message : "Save failed."),
  });

  const milestones = useMemo(() => {
    if (!targetDate) return [];
    const base = new Date(`${targetDate}T00:00:00`);
    if (Number.isNaN(base.getTime())) return [];
    const fmt = (d: Date) => d.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
    const minusWeeks = (w: number) => { const d = new Date(base); d.setDate(d.getDate() - w * 7); return fmt(d); };
    return [
      { when: minusWeeks(12), what: L("Documents + funds history ready; purpose proof secured", "Documents + funds history tayyar; purpose proof hasil") },
      { when: minusWeeks(8), what: L("Official form filled by you; fee verified on official site", "Official form khud bharein; fee official site par verify karein") },
      { when: minusWeeks(6), what: L("Appointment / biometrics booked through official channel", "Appointment / biometrics official channel se book") },
      { when: minusWeeks(4), what: L("Submit application + biometrics (earlier is safer)", "Application submit + biometrics (jaldi zyada safe hai)") },
      { when: minusWeeks(1), what: L("Decision buffer week — keep travel refundable until approved", "Decision buffer week — approval tak travel refundable rakhein") },
      { when: fmt(base), what: L("Your target travel date", "Aap ki target travel date") },
    ];
  }, [targetDate, L]);

  return (
    <div className="mt-5 space-y-5">
      <button type="button" onClick={props.onBack} className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-2.5 font-semibold">
        ← {L("Back", "Wapas")}
      </button>

      <section className="rounded-3xl bg-[#1d4ed8] p-5 text-white shadow-lg sm:p-6">
        <h2 className="text-2xl font-extrabold">{app.nationality} → {app.destination}</h2>
        <p className="mt-1 text-white/80">
          {purposeLabel(purpose, L)} · {L("Applying from", "Apply kar rahe hain")} {app.residence}
          {guide && <> · {guide.authority}</>}
        </p>
        <div className="mt-4 flex items-center gap-4">
          <div className="text-4xl font-extrabold text-[#d9b45c]">{r.score}<span className="text-lg text-white/70">/100</span></div>
          <div className="flex-1">
            <div className="h-3 overflow-hidden rounded-full bg-white/20" role="progressbar" aria-valuenow={r.score} aria-valuemin={0} aria-valuemax={100} aria-label="Readiness score">
              <div className={`h-full ${r.score >= 65 ? "bg-[#2dd4bf]" : r.score >= 45 ? "bg-[#d9b45c]" : "bg-[#ff8a7a]"}`} style={{ width: `${r.score}%` }} />
            </div>
            <p className="mt-1.5 font-semibold">{readinessLabel(r.score, L)}</p>
          </div>
        </div>
        <p className="mt-3 text-sm text-white/75">
          {L("Readiness is about how complete and consistent your file is — it is not an approval chance. The embassy/government always decides.",
             "Readiness ka matlab hai aap ki file kitni mukammal aur consistent hai — yeh approval ki guarantee nahi. Faisla hamesha embassy/government ka hota hai.")}
        </p>
      </section>

      {(r.strengths.length > 0 || r.gaps.length > 0) && (
        <section className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-sm">
            <h3 className="flex items-center gap-2 font-bold text-[var(--teal)]"><BadgeCheck aria-hidden /> {L("Your strengths", "Aap ki taqat")}</h3>
            <ul className="mt-2 space-y-2 text-sm leading-relaxed">
              {r.strengths.map((s) => <li key={s.en} className="flex gap-2"><CheckCircle2 size={16} className="mt-0.5 shrink-0 text-[var(--teal)]" aria-hidden />{L(s.en, s.ur)}</li>)}
              {r.strengths.length === 0 && <li className="text-[var(--dim)]">{L("Build strengths by fixing the gaps — every fixed gap becomes a strength.", "Kamiyan theek karke taqat banayein.")}</li>}
            </ul>
          </div>
          <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-sm">
            <h3 className="flex items-center gap-2 font-bold text-[var(--amber)]"><TriangleAlert aria-hidden /> {L("Gaps to fix before applying", "Apply se pehle theek karne wali kamiyan")}</h3>
            <ul className="mt-2 space-y-2 text-sm leading-relaxed">
              {r.gaps.map((g) => <li key={g.en} className="flex gap-2"><TriangleAlert size={16} className="mt-0.5 shrink-0 text-[var(--amber)]" aria-hidden />{L(g.en, g.ur)}</li>)}
              {r.gaps.length === 0 && <li>{L("No major gaps from your answers. Still verify every document against the official checklist.", "Aap ke jawabaat se koi bari kami nahi. Phir bhi har document official checklist se verify karein.")}</li>}
            </ul>
          </div>
        </section>
      )}

      <section className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-sm sm:p-6">
        <h3 className="flex items-center gap-2 text-xl font-bold"><Route className="text-[var(--gold)]" aria-hidden /> {L("Your exact roadmap", "Aap ka exact roadmap")}</h3>
        <ol className="mt-4 space-y-4">
          {steps.map((s) => (
            <li key={s.title} className="border-l-2 border-[#a67c1f]/50 pl-4">
              <p className="font-bold">{s.title}</p>
              <StructuredText text={s.detail} className="mt-1 text-sm text-[var(--dim)]" />
            </li>
          ))}
        </ol>
      </section>

      <section className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-sm sm:p-6">
        <h3 className="flex items-center gap-2 text-xl font-bold"><ListChecks className="text-[var(--gold)]" aria-hidden />
          {L("Document checklist", "Documents ki checklist")} <span className="text-base text-[var(--dim)]">({done}/{app.checklist.length})</span>
        </h3>
        <p className="mt-1 text-sm text-[var(--dim)]">{L("Tick only when the real document is ready. This list saves automatically.", "Sirf tab tick karein jab asli document tayyar ho. Yeh list khud save hoti hai.")}</p>
        <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-[var(--border)]">
          <div className="h-full bg-[#15803d]" style={{ width: `${app.checklist.length ? (done / app.checklist.length) * 100 : 0}%` }} />
        </div>
        <ul className="mt-4 space-y-2">
          {app.checklist.map((c) => (
            <li key={c.id}>
              <label className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-3.5 ${c.done ? "border-[#15803d]/40 bg-[#15803d]/5" : "border-[var(--border)]"}`}>
                <input type="checkbox" checked={c.done} aria-label={`Document ready: ${c.label}`}
                  onChange={(e) => toggle.mutate({ itemId: c.id, done: e.target.checked })}
                  className="mt-1 h-5 w-5 shrink-0 accent-[#15803d]" />
                <span>
                  <span className={`block font-semibold ${c.done ? "line-through opacity-70" : ""}`}>{c.label}</span>
                  <StructuredText text={c.detail} className="mt-0.5 text-sm text-[var(--dim)]" />
                </span>
              </label>
            </li>
          ))}
        </ul>
      </section>

      <section className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-sm sm:p-6">
        <h3 className="flex items-center gap-2 text-xl font-bold"><Landmark className="text-[var(--gold)]" aria-hidden /> {L("Official links, fees & timing", "Official links, fees aur timing")}</h3>
        {guide ? (
          <>
            <p className="mt-2 text-sm leading-relaxed"><strong>{L("Where to apply:", "Kahan apply karein:")}</strong> {guide.whereApply} <span className="text-[var(--dim)]">({L("Guide last checked", "Guide last check")} {guide.lastChecked})</span></p>
            <DeadlineFeeBox facts={guideDeadlineFee(guide)} L={L} className="mt-3" />
            <StepByStepLinks steps={guideStepLinks(guide)} L={L} className="mt-3" />
            <ul className="mt-3 space-y-1.5 text-sm leading-relaxed text-[var(--dim)]">
              {guide.special.map((s) => <li key={s} className="flex gap-2"><FileCheck2 size={15} className="mt-0.5 shrink-0" aria-hidden />{s}</li>)}
            </ul>
            <div className="mt-4 space-y-2">
              {guide.links.map((link) => (
                <a key={link.url} href={link.url} target="_blank" rel="noreferrer"
                  className="flex items-center justify-between gap-3 rounded-2xl bg-[#1d4ed8] px-4 py-3.5 font-bold text-white dark:bg-[#a67c1f] dark:text-[#0b1220]">
                  <span>{link.label}</span><ExternalLink size={18} className="shrink-0" aria-hidden />
                </a>
              ))}
            </div>
          </>
        ) : (
          <div className="mt-2 space-y-2 text-sm leading-relaxed">
            <p>{L(`Detailed guide for ${app.destination} is coming. Until then, use only these official channels:`, `${app.destination} ki detailed guide aa rahi hai. Tab tak sirf yeh official channels use karein:`)}</p>
            <DeadlineFeeBox L={L} facts={{
              deadline: `No verified ${app.destination} deadline is loaded here — confirm the exact route deadline/apply timing on the official ${app.destination} government/embassy page.`,
              applicationFee: `Exact ${app.destination} applying fee not confirmed here — pay only the fee shown inside the official portal/centre.`,
            }} />
            <ul className="list-disc space-y-1.5 pl-5 text-[var(--dim)]">
              <li>{L(`The official embassy/consulate of ${app.destination} in ${app.residence} — find it through ${app.destination}'s foreign-ministry website, typed by you, not from ads or WhatsApp forwards.`, `${app.residence} mein ${app.destination} ki official embassy/consulate — usay ${app.destination} ki foreign ministry website se khud dhoondhein, ads ya WhatsApp forwards se nahi.`)}</li>
              <li>{L("The visa centre (VFS/TLS/BLS etc.) only if that embassy's own official page names it for your country.", "Visa centre (VFS/TLS/BLS waghera) sirf tab jab embassy ki apni official page usay aap ke mulk ke liye name kare.")}</li>
              <li>{L("Verify fee and processing time on that official page before paying anyone anything.", "Kisi ko kuch bhi pay karne se pehle fee aur processing time us official page par verify karein.")}</li>
            </ul>
          </div>
        )}
        <p className="mt-3 text-xs text-[var(--dim)]">{L("Last checked against official sources: 16 Dec 2026. Rules change — verify on the official site before you pay or travel.", "Official sources se last check: 16 Dec 2026. Rules badalte hain — pay ya travel se pehle official site par verify karein.")}</p>
      </section>

      <section className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-sm sm:p-6">
        <h3 className="flex items-center gap-2 text-xl font-bold"><CalendarClock className="text-[var(--gold)]" aria-hidden /> {L("Application journey & tracker", "Application journey aur tracker")}</h3>
        <div className="mt-4">
          <JourneyTracker stage={stage} done={done} total={app.checklist.length} onPick={(v) => setStage(v as typeof stage)} L={L} />
        </div>
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="stage" className="mb-1.5 block text-sm font-semibold">{L("Current stage", "Mojooda stage")}</label>
            <select id="stage" aria-label="Current stage" value={stage} onChange={(e) => setStage(e.target.value as typeof stage)}
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-3">
              {STAGES.map((s) => <option key={s.id} value={s.id}>{L(s.en, s.ur)}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="target" className="mb-1.5 block text-sm font-semibold">{L("Target travel date (kab jana chahte hain — aap ki apni date)", "Target travel date (kab jana chahte hain — aap ki apni date)")}</label>
            <input id="target" aria-label="Target travel date" type="date" value={targetDate}
              onChange={(e) => setTargetDate(e.target.value)}
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-3" />
          </div>
          <div>
            <label htmlFor="appt" className="mb-1.5 block text-sm font-semibold">{L("Appointment date (embassy/centre ne jo date di — nahi mili to khali)", "Appointment date (embassy/centre ne jo date di — nahi mili to khali)")}</label>
            <input id="appt" aria-label="Appointment date" type="date" value={appointmentDate}
              onChange={(e) => setAppointmentDate(e.target.value)}
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-3" />
          </div>
        </div>
        {milestones.length > 0 && (
          <ol className="mt-4 space-y-2">
            {milestones.map((m) => (
              <li key={m.what} className="flex flex-wrap gap-x-3 rounded-xl bg-[var(--surface2)] px-3.5 py-2.5 text-sm">
                <strong className="shrink-0">{m.when}</strong><span>{m.what}</span>
              </li>
            ))}
          </ol>
        )}
        <label htmlFor="notes" className="mb-1.5 mt-4 block text-sm font-semibold">
          {L("My notes (never write passport numbers, passwords or OTPs here)", "Mere notes (yahan passport number, password ya OTP kabhi na likhein)")}
        </label>
        <textarea id="notes" aria-label="My notes" {...FIELDS.updateApplication.notes} value={notes}
          onChange={(e) => setNotes(e.target.value)} rows={3}
          placeholder={L("e.g. Bank statement requested, admission letter expected next week…", "masalan: Bank statement manga hai, admission letter aglay haftay expected hai…")}
          className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-3" />
        {savedMsg && <p role="status" className="mt-2 text-sm font-semibold">{savedMsg}</p>}
        <button type="button" onClick={() => saveTracker.mutate()} disabled={saveTracker.isPending}
          className="mt-3 w-full rounded-2xl bg-[#1d4ed8] px-5 py-3.5 font-bold text-white disabled:opacity-60 dark:bg-[#a67c1f] dark:text-[#0b1220]">
          {saveTracker.isPending ? L("Saving…", "Save ho raha hai…") : L("Save tracker", "Tracker save karein")}
        </button>
      </section>

      <section className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-sm sm:p-6">
        <h3 className="flex items-center gap-2 text-xl font-bold"><MessageCircleQuestion className="text-[var(--gold)]" aria-hidden /> {L("Interview preparation", "Interview ki tayyari")}</h3>
        <p className="mt-1 text-sm text-[var(--dim)]">{L("Practise answering in your own true words. Tap a question for guidance.", "Apne sachay alfaaz mein jawab ki practice karein. Guidance ke liye sawal par tap karein.")}</p>
        <div className="mt-3 space-y-2">
          {questions.map((q) => (
            <details key={q.q} className="rounded-2xl border border-[var(--border)] p-3.5">
              <summary className="cursor-pointer font-semibold">{q.q}</summary>
              <p className="mt-1.5 text-sm leading-relaxed text-[var(--dim)]">{q.tip}</p>
            </details>
          ))}
        </div>
        <div className="mt-4 rounded-2xl bg-[#b3261e]/5 p-4 text-sm leading-relaxed">
          <p className="flex items-center gap-2 font-bold text-[var(--red)]"><ShieldAlert size={18} aria-hidden /> {L("Refusal-risk warnings", "Refusal risk ki warnings")}</p>
          <ul className="mt-2 list-disc space-y-1.5 pl-5">
            <li>{L("Fake documents, fake bank statements or a bought job offer can cause refusal and multi-year bans. There is no safe shortcut.", "Fake documents, fake bank statement ya khareeda hua job offer refusal aur saalon ki ban ki wajah ban sakta hai. Koi safe shortcut nahi hai.")}</li>
            <li>{L("Inconsistent names/dates/amounts across form and documents quietly kill strong files — check everything twice.", "Form aur documents mein naam/tareekh/rakam ka farq mazboot file ko bhi gira deta hai — sab kuch do baar check karein.")}</li>
            <li>{L("Sudden large bank deposits with no source look borrowed. Show genuine history instead.", "Baghair source ke achanak bari deposits udhaar lagti hain. Asli history dikhayein.")}</li>
            <li>{L("Never hide a previous refusal, overstay or criminal record. Declare honestly and explain what changed.", "Pichla refusal, overstay ya record kabhi na chhupayein. Sach batayein aur samjhayein ke ab kya badla hai.")}</li>
          </ul>
        </div>
      </section>
    </div>
  );
}

/* ---------------- Guides ---------------- */
function Guides(props: { L: (en: string, ur: string) => string }) {
  const { L } = props;
  const [query, setQuery] = useState("");
  const [showAllGuides, setShowAllGuides] = useState(false);
  const savedAnswers = useMemo(() => loadEligibilityAnswers("visit"), []);
  const quadT = (q: Quad) => L(q[0], q[1]);
  const verdict = visitEligibility(savedAnswers ?? {}, quadT);
  const list = eligibilityHidesRoute(!!savedAnswers, verdict.state, showAllGuides) ? []
    : GUIDES.filter((g) => g.destination.toLowerCase().includes(query.trim().toLowerCase()));
  return (
    <div className="mt-5 space-y-3">
      <section className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-sm">
        <h2 className="flex items-center gap-2 text-xl font-bold"><GraduationCap className="text-[var(--gold)]" aria-hidden /> {L("Detailed destination guides", "Detailed destination guides")}</h2>
        <StructuredText force className="mt-1 text-sm text-[var(--dim)]" text={L("Official links only. Each guide shows its own last-checked date (most 16 Dec 2026; United States, Canada and Singapore fee notes 17 Dec 2026). Every other country in the world is available in the route builder with a safe general roadmap.",
             "Sirf official links. Har guide apni last-checked date dikhati hai (zyada tar 16 Dec 2026; United States, Canada aur Singapore fee notes 17 Dec 2026). Duniya ka har doosra mulk route builder mein safe general roadmap ke saath mojood hai.")} />
        <label htmlFor="guide-search" className="sr-only">{L("Search guides", "Guides search karein")}</label>
        <input id="guide-search" aria-label="Search guides" value={query} onChange={(e) => setQuery(e.target.value)}
          placeholder={L("Search country… e.g. Portugal", "Mulk search karein… masalan Portugal")}
          className="mt-3 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-3" />
        <p className="mt-3 rounded-2xl bg-[var(--surface2)] p-3.5 text-base font-bold leading-relaxed" role="status">
          {showAllGuides && savedAnswers ? showAllEligibilityBanner(quadT) : eligibilityBanner(!!savedAnswers, quadT)}
          {savedAnswers && verdict.notes.length > 0 && <span className="mt-1 block font-semibold">{verdict.notes.join(" ")}</span>}
        </p>
        <button type="button" aria-label={L("Show all guides — every country", "Saaray guides dikhayein — har mulk ke")}
          onClick={() => { setShowAllGuides(true); setQuery(""); }}
          className="mt-3 min-h-11 rounded-xl bg-[#1d4ed8] px-4 py-2.5 font-extrabold text-white dark:bg-[#a67c1f] dark:text-[#0b1220]">
          {L(`Show all guides — every country (${GUIDES.length})`, `Saaray guides dikhayein — har mulk ke (${GUIDES.length})`)}
        </button>
      </section>
      {list.map((g) => (
        <details key={g.destination} className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-sm">
          <summary className="flex cursor-pointer items-center justify-between gap-3">
            <span className="min-w-0">
              <span className="block text-lg font-bold">{g.destination}{g.schengen ? " · Schengen" : ""}</span>
              <span className={`mt-1.5 inline-block ${eligibilityBadgeClass(savedAnswers ? verdict.state : "check")}`}>{eligibilityBadge(savedAnswers ? verdict.state : "check", quadT)}</span>
            </span>
            <ChevronDown size={19} className="shrink-0 text-[var(--dim)]" aria-hidden />
          </summary>
          <div className="mt-3 space-y-2 text-sm leading-relaxed">
            <p><strong>{L("Authority:", "Authority:")}</strong> {g.authority} · <strong>{L("Last checked", "Last check")} {g.lastChecked}</strong></p>
            <p><strong>{L("Form:", "Form:")}</strong> {g.formName}</p>
            <p><strong>{L("Where to apply:", "Kahan apply karein:")}</strong> {g.whereApply}</p>
            <DeadlineFeeBox facts={guideDeadlineFee(g)} L={L} />
            <StepByStepLinks steps={guideStepLinks(g)} L={L} className="mt-3" />
            <ul className="list-disc space-y-1.5 pl-5 text-[var(--dim)]">
              {g.special.map((s) => <li key={s}>{s}</li>)}
            </ul>
            <div className="space-y-2 pt-1">
              {g.links.map((link) => (
                <a key={link.url} href={link.url} target="_blank" rel="noreferrer"
                  className="flex items-center justify-between gap-3 rounded-xl bg-[#1d4ed8] px-4 py-3 font-bold text-white dark:bg-[#a67c1f] dark:text-[#0b1220]">
                  <span>{link.label}</span><ExternalLink size={17} className="shrink-0" aria-hidden />
                </a>
              ))}
            </div>
          </div>
        </details>
      ))}
      {list.length === 0 && <div role="status"><StructuredText force className="rounded-2xl bg-[var(--surface)] p-4 font-semibold text-[var(--dim)]" text={savedAnswers && verdict.state === "no" && !showAllGuides
        ? L("No eligible visit guide to show yet — first build real funds and home-tie proof, then check again. Tap show all above to see every guide with its red not-eligible label.", "Abhi dikhane ko koi eligible visit guide nahi — pehle asli funds aur home-tie saboot banayein, phir dobara check karein. Har guide laal not-eligible label ke saath dekhne ke liye oopar show all dabayein.")
        : L("No detailed guide matches that search — tap show all above, or use the route builder for a general safe roadmap for any country.", "Us search par koi detailed guide match nahi hui — oopar show all dabayein, ya kisi bhi mulk ke general safe roadmap ke liye route builder use karein.")} /></div>}
    </div>
  );
}

/* ---------------- Safety ---------------- */
function Safety(props: { L: (en: string, ur: string) => string }) {
  const { L } = props;
  const rules: [string, string][] = [
    [L("“Guaranteed visa / 100% approval”", "“Guaranteed visa / 100% approval”"),
     L("Always a scam. Only the government/embassy decides, and no agent controls them.", "Hamesha scam hai. Faisla sirf government/embassy ka hota hai, koi agent unhein control nahi karta.")],
    [L("Paying visa fees to a personal account", "Visa fee personal account mein bhejna"),
     L("Government fees are paid only inside the official portal or at the authorised centre, with a receipt. Personal Easypaisa/JazzCash/bank transfers to strangers = fraud.", "Government fee sirf official portal ke andar ya authorised centre par receipt ke saath di jati hai. Ajnabi ko personal transfer = fraud.")],
    [L("Fake documents / bank statements / job offers", "Fake documents / bank statements / job offers"),
     L("Embassies verify. Fakes cause refusal and long bans, and can destroy future applications for years.", "Embassies verify karti hain. Fake se refusal aur lambi ban lagti hai, aur aanay wali applications bhi kharab hoti hain.")],
    [L("Selling appointments", "Appointment bechna"),
     L("Official appointments are personal and booked through the embassy-named channel. Buying slots from strangers risks cancellation and fraud.", "Official appointments personal hoti hain aur embassy ke named channel se book hoti hain. Ajnabi se slot khareedna fraud hai.")],
    [L("Sharing passwords / OTP codes", "Password / OTP code share karna"),
     L("Never share your official account password or one-time codes with anyone — including anyone claiming to be from an embassy or this system.", "Apna official account password ya OTP code kabhi kisi ko na dein — chahe woh embassy ya is system se honay ka daawa kare.")],
    [L("Look-alike websites", "Milti julti (fake) websites"),
     L("Type official addresses yourself from your guide's links. Ads and similar-looking domains overcharge or steal data.", "Official addresses guide ke links se khud type karein. Ads aur miltay jultay domains zyada paisay lete ya data churate hain.")],
    [L("“Start work without a work permit, convert later”", "“Work permit ke baghair kaam shuru kar lo, baad mein convert ho jayega”"),
     L("Illegal in most countries and a fast route to deportation and bans. Use the real work route.", "Zyada tar mulkon mein yeh ghair qanooni hai aur deportation/ban ki wajah banta hai. Asli work route use karein.")],
    [L("Pressure: “today only, pay now”", "Pressure: “sirf aaj, abhi pay karo”"),
     L("Urgency is the scammer's main tool. Real government processes never work like this. Stop, verify officially, then decide.", "Jaldi machana scammer ka sab se bara hathyar hai. Asli government process aise nahi chalta. Rukein, official verify karein, phir faisla karein.")],
  ];
  return (
    <div className="mt-5 space-y-3">
      <section className="rounded-3xl bg-[#1d4ed8] p-5 text-white shadow-lg sm:p-6">
        <h2 className="flex items-center gap-2 text-xl font-extrabold"><ShieldCheck className="text-[#2dd4bf]" aria-hidden /> {L("Scam & agent-fraud shield", "Scam aur agent-fraud se hifazat")}</h2>
        <StructuredText force className="mt-2 leading-relaxed text-white/85" text={L("You do not need an agent to apply. If anyone asks for money outside the official portal, promises approval, or offers fake documents — walk away and apply yourself with this system.",
             "Apply karne ke liye aap ko agent ki zaroorat nahi. Agar koi official portal se bahir paisay mange, approval ka wada kare, ya fake documents offer kare — wahan se hat jayein aur is system se khud apply karein.")} />
      </section>
      {rules.map(([title, body]) => (
        <article key={title} className="flex gap-3 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-sm">
          <ShieldAlert className="mt-0.5 shrink-0 text-[var(--red)]" size={22} aria-hidden />
          <div>
            <h3 className="font-bold">{title}</h3>
            <p className="mt-0.5 text-sm leading-relaxed text-[var(--dim)]">{body}</p>
          </div>
        </article>
      ))}
    </div>
  );
}


function FaqSection({ L, lang }: { L: (en: string, ur: string) => string; lang: Lang }) {
  const items: [string, string][] = [
    [L("Will this website apply for me?", "Kya ye website meray liye apply karegi?"),
     L("No. We show the path and help at every step. You apply and pay yourself on the official website. No agent in the middle.", "Nahi. Hum rasta dikhatay hain aur har qadam par help karte hain. Apply aur payment aap khud official website par karte hain. Agent beech mein nahi.")],
    [L("Are my documents safe?", "Kya meray documents mehfooz hain?"),
     L("Yes. Scanning and file building happen only inside your phone. Documents and passport/ID numbers are never sent to us or saved with us.", "Ji. Scanning aur file banana sirf aap ke phone ke andar hota hai. Documents aur passport/ID numbers kabhi hamaray paas nahi jatay aur save nahi hotay.")],
    [L("Can you guarantee my visa or admission?", "Kya aap visa ya admission ki guarantee de saktay hain?"),
     L("No one can. The final decision is always the embassy, university or government. Anyone promising a guarantee is a scam warning.", "Koi nahi de sakta. Final faisla hamesha embassy, university ya government ka hota hai. Guarantee ka wada scam ki nishani hai.")],
    [L("What if the scan reads something wrong?", "Agar scan kuch ghalat parh le to?"),
     L("Check every detail on the Check your details screen. You can edit, delete or add anything before matching. The official application must match your original documents.", "Check your details screen par har detail dekhen. Matching se pehle aap kuch bhi edit, delete ya add kar saktay hain. Official application asal documents se milni chahiye.")],
    [L("How do deadline reminders work?", "Deadline reminders kaisay kaam karte hain?"),
     L("Save an opportunity and it appears in My alerts with days left. Download the calendar file to get a reminder 7 days before. Email/SMS alerts come with the public launch.", "Opportunity save karein, woh My alerts mein baqi dinon ke saath ayegi. Calendar file download karein to 7 din pehle reminder milega. Email/SMS alerts public launch ke saath ayenge.")],
    [L("An agent is asking for money. What should I do?", "Agent paisay mang raha hai. Kya karun?"),
     L("Do not pay outside the official portal. Use the Scam Checker, verify the licence and official domain, and apply yourself.", "Official portal se bahir pay na karein. Scam Checker use karein, licence aur official domain verify karein, aur khud apply karein.")],
  ];
  const speak = (text: string) => {
    if (!("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = speechLangFor(lang);
    window.speechSynthesis.speak(u);
  };
  return (
    <section className="mt-5 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-sm sm:p-6" aria-label="Help and common questions">
      <h2 className="flex items-center gap-2 text-xl font-bold"><MessageCircleQuestion className="text-[var(--gold)]" aria-hidden /> {L("Help — common questions", "Help — aam sawal")}</h2>
      <div className="mt-3 space-y-2">
        {items.map(([q, a]) => (
          <details key={q} className="rounded-2xl border border-[var(--border)] p-4">
            <summary className="min-h-11 cursor-pointer font-bold">{q}</summary>
            <p className="mt-2 leading-relaxed text-[var(--dim)]">{a}</p>
            <button type="button" onClick={() => speak(`${q}. ${a}`)} aria-label={`${L("Listen", "Sunein")}: ${q}`}
              className="mt-2 flex min-h-11 items-center gap-2 rounded-xl border border-[var(--border)] px-4 py-2 font-bold">
              <Volume2 size={18} aria-hidden /> {L("Listen", "Sunein")}
            </button>
          </details>
        ))}
      </div>
    </section>
  );
}

/* ---------------- Updates ---------------- */
function Updates(props: {
  data: Dashboard | undefined; L: (en: string, ur: string) => string;
  refresh: ReturnType<typeof useMutation<{ status: Dashboard["status"] }, Error, "scheduled" | "page_open" | "manual" | "admin">>;
}) {
  const { L, data } = props;
  const [cat, setCat] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  /* Performance (27 Dec 2026): render the feed in chunks — 80+ full
     cards at once janked scrolling on cheap phones. Filters reset
     the chunk; "Show more" reveals the next chunk. */
  const [shownMain, setShownMain] = useState(20);
  const [shownArchived, setShownArchived] = useState(20);
  const [archivedOpen, setArchivedOpen] = useState(false);
  useEffect(() => { setShownMain(20); setShownArchived(20); }, [cat, statusFilter]);
  const all = data?.updates ?? [];
  const dayMs = 24 * 3600 * 1000;
  // Effective mark shown to the user. Legacy "closed" rows (from before
  // the 20 Dec 2026 fix, where disappearance wrongly meant closed) are
  // shown as archived unless a change note proves an official closure.
  // NEW with an official publication date over 90 days old, or first
  // seen over 14 days ago, is shown as "First seen here" / Current and
  // never sorts to the top as NEW.
  // Legacy rows have no stored published date: parse the official
  // date stated in the title/snippet so a June 2023 announcement is
  // never shown as NEW at the top.
  const legacyPublished = (u: Dashboard["updates"][number]): number | null => {
    if (u.publishedAt) return new Date(u.publishedAt).getTime();
    const m = `${u.title} ${u.snippet}`.match(/\b(January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{1,2},?\s+(20\d{2})\b/i)
      ?? `${u.title} ${u.snippet}`.match(/\b\d{1,2}\s+(January|February|March|April|May|June|July|August|September|October|November|December)\s+(20\d{2})\b/i)
      ?? `${u.title} ${u.snippet}`.match(/\b(January|February|March|April|May|June|July|August|September|October|November|December)\s+(20\d{2})\b/i);
    if (!m) return null;
    const months = ["january","february","march","april","may","june","july","august","september","october","november","december"];
    const t = Date.UTC(Number(m[2]), months.indexOf((m[1] ?? "").toLowerCase()), 1);
    return t <= Date.now() ? t : null;
  };
  const updateDisplayTitle = (u: Dashboard["updates"][number]): string => {
    // Auto-CLOSED in the title itself once the matched listing's
    // exact official cutoff has passed (1 Jan 2027 rule) — the
    // badge alone is not enough, and a stale stored "current" row
    // must never read as open. EMLE stays open (European group).
    const matched = STUDY.find((x) => x.url === u.url);
    if (matched && isFullyExpired(matched) && !/\bCLOSED\b/.test(u.title)) {
      const cutoff = matched.laterDeadlineCutoffAt ?? matched.deadlineCutoffAt;
      const label = cutoff ? cutoffClosedLabel(cutoff) : null;
      return label
        ? `${u.title} — CLOSED (${label} — do not apply or pay)`
        : `${u.title} — CLOSED (do not apply or pay)`;
    }
    if (!/^visa application fees?$/i.test(u.title.trim())) return u.title;
    const slug = u.url.match(/\/y\/([a-z-]+)\//i)?.[1];
    if (!slug) return u.title;
    const country = slug === "uae" ? "United Arab Emirates (UAE)"
      : slug.split("-").map((w) => w.length <= 3 ? w.toUpperCase() : w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
    return `${u.title.trim()} — ${country}`;
  };
  const effectiveRaw = (u: Dashboard["updates"][number]): string => {
    // Exact official cutoff passed = CLOSED on this surface too,
    // whatever the stored status says (read-time rule, 1 Jan 2027).
    const matched = STUDY.find((x) => x.url === u.url);
    if (matched && isFullyExpired(matched)) return "closed";
    // A stored "closed" row stays CLOSED when its note proves an
    // official closure OR a passed verified deadline / auto-close;
    // only legacy disappearance-closures become "archived".
    if (u.status === "closed" &&
        !/official page itself says|deadline .* has passed|auto-closed|now CLOSED/i.test(u.changeNote)) return "archived";
    // Standing fee/statistics reference pages (e.g. per-country child
    // visitor fee tables) are background, never announcements.
    if ((u.status === "new" || u.status === "changed") &&
        /visa application fees|application fees|visa fees|refusal rate|statistics|statistical|child visitor|visitor.*child/i.test(`${u.title} ${u.url}`)) return "current";
    if (u.status === "new") {
      const pub = legacyPublished(u);
      const seen = u.firstSeenAt ? new Date(u.firstSeenAt).getTime() : new Date(u.fetchedAt).getTime();
      if (Date.now() - seen > 14 * dayMs) return "current";
      if (pub && Date.now() - pub > 90 * dayMs) return "first-seen";
      if (!pub) return "first-seen";
    }
    return u.status;
  };
  const effMap = useMemo(() => {
    const m = new Map<number, string>();
    for (const u of all) m.set(u.id, effectiveRaw(u));
    return m;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data?.updates]);
  const effective = (u: Dashboard["updates"][number]): string =>
    effMap.get(u.id) ?? effectiveRaw(u);
  const statusRank = (st: string) =>
    st === "changed" ? 0 : st === "new" ? 1 : st === "first-seen" ? 2 : st === "current" ? 3 : st === "archived" ? 4 : 5;
  const list = all.filter((u) =>
    (cat === "all" || updateAreaOf(u) === cat) &&
    (statusFilter === "all" || effective(u) === statusFilter ||
      (statusFilter === "new" && effective(u) === "first-seen")))
    .sort((a, b) => statusRank(effective(a)) - statusRank(effective(b)) ||
      new Date(b.changedAt ?? b.fetchedAt).getTime() - new Date(a.changedAt ?? a.fetchedAt).getTime());
  // Archived items (not in the latest check) never mix into the
  // default feed — they sit in their own collapsed section below,
  // unless the user explicitly filters for them.
  const mainList = statusFilter === "archived" ? list : list.filter((u) => effective(u) !== "archived");
  const archivedList = statusFilter === "archived" ? [] : list.filter((u) => effective(u) === "archived");
  const fmtPKT = (iso: string) => new Date(iso).toLocaleString("en-GB", {
    timeZone: "Asia/Karachi", day: "numeric", month: "short", year: "numeric",
    hour: "numeric", minute: "2-digit", hour12: true,
  }) + " PKT";
  const fmtPublished = (iso: string) => {
    const d = new Date(iso);
    // Month-only official dates are stored as the 1st: show month+year.
    return d.getUTCDate() === 1
      ? d.toLocaleDateString("en-GB", { timeZone: "UTC", month: "short", year: "numeric" })
      : d.toLocaleDateString("en-GB", { timeZone: "UTC", day: "numeric", month: "short", year: "numeric" });
  };
  const officialDomains = [...new Set(all.map((u) => domainOf(u.url)))].sort();
  const newest = all.reduce((m, u) => Math.max(m, new Date(u.fetchedAt).getTime()), 0);
  const stale = all.length > 0 && Date.now() - newest > 30 * 3600 * 1000;
  const countStatus = (s: string) => all.filter((u) => effective(u) === s).length;
  const staleRecords = [...STUDY, ...JOB_CHANNELS].filter((r) => {
    const t = new Date(r.lastChecked).getTime();
    return !Number.isNaN(t) && Date.now() - t > 45 * 24 * 3600 * 1000;
  }).length;
  const expiredRoutes = STUDY.filter((s) => isFullyExpired(s));
  const savedAlerts = (data?.saved ?? []).flatMap((s) => {
    /* Heal stale saved dates/titles from the current catalogue
       (e.g. ADB-JSP now institution-dependent, deadline null). */
    const study = s.kind === "study" ? STUDY.find((x) => x.id === s.refId) : undefined;
    const liveTitle = study ? displayTitle(study) : s.title;
    const d = study ? effectiveDaysLeft(study) : daysUntil(s.deadline);
    const matched = all.filter((u) => ["new", "changed", "closed", "first-seen"].includes(effective(u)) &&
      s.title.toLowerCase().split(/\W+/).filter((w) => w.length > 4).some((w) => u.title.toLowerCase().includes(w)));
    const out: string[] = [];
    if (d !== null && d < 0) out.push(`${liveTitle} — ${L("deadline passed (CLOSED). Apply button removed; prepare for the next cycle.", "deadline guzar gayi (CLOSED). Apply button hata diya; agli dafa ki tayari karein.")}`);
    else if (study?.deadlineChipLabel) out.push(`${liveTitle} — ${study.deadlineChipLabel}`);
    else if (d !== null && d <= 30) out.push(`${liveTitle} — ${L(`deadline in ${d} day(s).`, `deadline ${d} din mein hai.`)}`);
    const savedJob = s.kind === "work" ? JOB_CHANNELS.find((x) => x.id === s.refId) : undefined;
    const savedGuide = s.kind === "visit" ? GUIDES.find((x) => x.destination === s.refId) : undefined;
    const savedFacts = study ? studyDeadlineFee(study) : savedJob ? jobDeadlineFee(savedJob) : savedGuide ? guideDeadlineFee(savedGuide) : null;
    if (savedFacts) out.push(`${liveTitle} — ${L("Deadline / apply timing", "Deadline / apply timing")}: ${savedFacts.deadline} ${L("Applying fee", "Applying fee")}: ${savedFacts.applicationFee}`);
    const savedWarning = study ? displayWarning(study) : undefined;
    if (savedWarning) out.push(`${liveTitle} — ${savedWarning}`);
    for (const m of matched.slice(0, 2)) out.push(`${liveTitle} — ${effective(m).toUpperCase()}: ${m.title}`);
    return out;
  });
  /* Alag alag areas (31 Dec 2026): Study / Jobs / Visit / Business /
     Family-Spouse / Medical / Transit / Hajj-Umrah / Visa Rules &
     Fees / Universities. User jo select kare, sirf wohi updates. */
  const cats: [string, string, string][] =
    UPDATE_AREAS.map((a) => [a.id, a.en, a.ur]);
  const statuses: [string, string, string][] = [
    ["all", "All marks", "Saaray marks"],
    ["new", "NEW / First seen here", "NAYA / Pehli dafa yahan dekha"],
    ["changed", "CHANGED", "TABDEEL SHUDA"],
    ["current", "Current", "Current"],
    ["archived", "Not in latest check", "Aakhri check mein nahi"],
    ["closed", "Officially CLOSED", "Sarkari tor par BAND"],
  ];
  const catLabel = (u: { category: string; title: string; snippet?: string }) => updateAreaLabel(updateAreaOf(u));
  const renderUpdate = (u: Dashboard["updates"][number]) => {
    const eff = effective(u);
    // Same honest days-left chip as the Study cards, from the matched
    // catalogue listing's verified deadline/status (official URL match).
    const matchedStudy = STUDY.find((x) => x.url === u.url)
      ?? (/eiffel/i.test(`${u.title} ${u.url}`) ? STUDY.find((x) => x.id === "eiffel-france") : undefined)
      ?? (domainOf(u.url) === "hec.gov.pk" && /chinese government scholarship|cgs/i.test(`${u.title} ${u.url}`) ? STUDY.find((x) => x.id === "csc-china-hec") : undefined)
      ?? (domainOf(u.url) === "turkiyeburslari.gov.tr" && /isdb/i.test(`${u.title} ${u.url}`) ? STUDY.find((x) => x.id === "turkiye-burslari") : undefined);
    const matchedJob = !matchedStudy ? JOB_CHANNELS.find((x) => x.url === u.url) : undefined;
    const matchedGuide = !matchedStudy && !matchedJob ? GUIDES.find((g) => g.links.some((l) => l.url === u.url)) : undefined;
    const matchedFeeRoute = !matchedStudy && !matchedJob && !matchedGuide ? FEE_ROUTES.find((x) => x.url === u.url) : undefined;
    const baseFacts = matchedStudy ? studyDeadlineFee(matchedStudy)
      : matchedJob ? jobDeadlineFee(matchedJob)
      : matchedGuide ? guideDeadlineFee(matchedGuide)
      : matchedFeeRoute ? feeRouteDeadlineFee(matchedFeeRoute)
      : RESEARCH_RESULT_FACTS;
    const warningStudy = STUDY.find((x) => displayWarning(x) && (x.url === u.url || (domainOf(u.url) === "hec.gov.pk" && /chinese government scholarship|cgs/i.test(`${u.title} ${u.url}`)) || (x.id === "turkiye-burslari" && domainOf(u.url) === "turkiyeburslari.gov.tr" && /isdb/i.test(`${u.title} ${u.url}`))));
    const updateFacts = eff === "closed"
      ? { deadline: `Official update says CLOSED — do not apply/pay. Catalogue/status: ${baseFacts.deadline}`, applicationFee: baseFacts.applicationFee }
      : baseFacts;
    /* Country this update belongs to (owner order 27 Dec 2026): flag +
       country name first on every card, so a university/scholarship/job
       update always says which country it is for. Multi-country
       programmes say so; unresolved says "not stated" — never guessed. */
    const uc = updateCountry(u);
    /* Each category keeps its own colour (same family as the tabs), so
       the eye sorts scholarships / jobs / visa / Hajj / universities at
       a glance. Tints stay readable in dark mode. */
    const catChip = ({
      scholarship: "bg-[#1d4ed8]/10 text-[#1e40af] dark:bg-[#1d4ed8]/25 dark:text-[#93c5fd]",
      job: "bg-[#0f766e]/10 text-[#0f766e] dark:bg-[#0f766e]/25 dark:text-[#5eead4]",
      visa: "bg-[#0369a1]/10 text-[#075985] dark:bg-[#0369a1]/25 dark:text-[#7dd3fc]",
      "hajj-umrah": "bg-[#166534]/10 text-[#166534] dark:bg-[#166534]/25 dark:text-[#86efac]",
      university: "bg-[#6d28d9]/10 text-[#5b21b6] dark:bg-[#6d28d9]/25 dark:text-[#c4b5fd]",
    } as Record<string, string>)[u.category] ?? "bg-[var(--surface2)]";
    return (
          <article key={u.id} className={`cv-auto rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-sm sm:p-5 ${eff === "archived" || eff === "closed" ? "opacity-80" : ""}`}>
            <div className="flex flex-wrap items-center gap-1.5">
              {uc.country ? (
                <span className="inline-flex min-h-11 items-center gap-2 rounded-full border border-[#c9a227]/70 bg-gradient-to-r from-[#0b2a5b] to-[#1d4ed8] py-1.5 pe-4 ps-1.5 text-sm font-extrabold text-white shadow-sm">
                  <FlagCircle iso={countryIso(uc.country)} fallback={flagEmoji(uc.country)} size={28} className="ring-2 ring-white/80" />
                  <span><span className="font-bold text-[#f3d27a]">{L("Country:", "Mulk:")}</span> {uc.country}</span>
                </span>
              ) : uc.label ? (
                <span className="inline-flex min-h-11 items-center gap-2 rounded-full border border-[#c9a227]/70 bg-gradient-to-r from-[#0b2a5b] to-[#1d4ed8] px-4 py-1.5 text-sm font-extrabold text-white shadow-sm">
                  <Globe2 size={19} aria-hidden className="shrink-0 text-[#f3d27a]" />
                  <span><span className="font-bold text-[#f3d27a]">{L("Country:", "Mulk:")}</span> {uc.label}</span>
                </span>
              ) : (
                <span className="inline-flex min-h-11 items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface2)] px-3.5 py-1.5 text-sm font-extrabold">
                  <Globe2 size={18} aria-hidden className="shrink-0" />
                  <span>{L("Country not stated — check official page", "Mulk nahi likha — official page check karein")}</span>
                </span>
              )}
              <span className={`inline-flex min-h-11 items-center rounded-full px-3 py-2 text-xs font-extrabold ${catChip}`}>{catLabel(u)}</span>
              {eff === "new" && <span className="inline-flex min-h-11 items-center rounded-full bg-[#15803d]/15 px-3 py-2 text-xs font-extrabold text-[var(--teal)]">{L("NEW", "NAYA")}</span>}
              {eff === "first-seen" && <span className="inline-flex min-h-11 items-center rounded-full bg-[#15803d]/10 px-3 py-2 text-xs font-extrabold text-[var(--teal)]">{L("First seen here", "Pehli dafa yahan dekha")}</span>}
              {eff === "changed" && <span className="inline-flex min-h-11 items-center rounded-full bg-[#a67c1f]/20 px-3 py-2 text-xs font-extrabold text-[var(--amber)]">{L("CHANGED", "TABDEEL SHUDA")}</span>}
              {eff === "closed" && <span className="inline-flex min-h-11 items-center rounded-full bg-[#a51f18]/10 px-3 py-2 text-xs font-extrabold text-[var(--red)]">{L("Officially CLOSED — do not apply/pay", "Officially CLOSED — apply/pay na karein")}</span>}
              {eff === "archived" && <span className="inline-flex min-h-11 items-center rounded-full bg-[var(--surface2)] px-3 py-2 text-xs font-extrabold">{L("Not in latest check — not necessarily closed", "Aakhri check mein nahi — lazmi band nahi")}</span>}
              {eff === "current" && <span className="inline-flex min-h-11 items-center rounded-full bg-[var(--surface2)] px-3 py-2 text-xs font-extrabold">{L("Current", "Current")}</span>}
              {matchedStudy && (
                <span className="inline-flex min-h-11 items-center">
                  <DaysLeftChip deadline={effectiveDeadline(matchedStudy)} status={effectiveStatus(matchedStudy)} labels={defaultCompareLabels(L)} chipLabel={matchedStudy.deadlineChipLabel} />
                </span>
              )}
            </div>
            <DeadlineFeeBox facts={updateFacts} L={L} compact className="mt-3" />
            <a href={u.url} target="_blank" rel="noreferrer" onClick={() => queueSignal(`update_click:${u.category}`)} className="mt-2.5 block text-[17px] font-bold leading-snug underline decoration-[#a67c1f] decoration-2 underline-offset-2">
              {updateDisplayTitle(u)}
            </a>
            {u.snippet && <StructuredText text={u.snippet} className="mt-1.5 text-sm text-[var(--dim)]" />}
            <ListingWarning warning={warningStudy ? displayWarning(warningStudy) : undefined} className="mt-2 text-sm" />
            {u.category === "job" && (
              <dl className="mt-3 space-y-2.5 rounded-xl bg-[var(--surface2)] p-3" aria-label={L("Job details", "Job details")}>
                <FactRow label={L("Employer / official source", "Employer / official source")} text={u.source || domainOf(u.url)} />
                <FactRow label={L("Salary", "Salary")} text={extractSalary(u.title, u.snippet)} />
                <FactRow label={L("Visa sponsorship", "Visa sponsorship")} text={sponsorshipLabel(u.title, u.snippet)} />
                <FactRow label={L("How to apply", "Apply ka tareeqa")} text={L("1) Open the official listing (title link above). 2) Check requirements, deadline and sponsorship wording on that page. 3) Apply yourself on the official portal/employer page. 4) Work-permit/visa step only after a real offer, through the official route for that country.", "1) Official listing kholein (oopar title link). 2) Us page par requirements, deadline aur sponsorship wording check karein. 3) Official portal/employer page par khud apply karein. 4) Work-permit/visa step sirf asal offer ke baad, us mulk ke official route se.")} />
                <FactRow label={L("Scam warning", "Scam warning")} text={L("Real employers and government portals never ask you to pay an agent, personal account or WhatsApp for a job, permit or sponsorship. Fee mangne wali job = scam, walk away.", "Asal employer aur government portal kabhi agent, personal account ya WhatsApp ko job, permit ya sponsorship ke paisay nahi mangte. Fee mangne wali job = scam, ruk jayein.")} />
              </dl>
            )}
            {u.changeNote && (eff === "changed" || eff === "closed" || eff === "archived" || eff === "first-seen") && (
              <div className="mt-2 rounded-xl bg-[var(--surface2)] p-3 text-sm">
                <StructuredText text={u.changeNote} heading={eff === "changed" ? L("What changed", "Kya badla") : L("Status note", "Status note")} />
              </div>
            )}
            <p className="mt-2 text-sm leading-relaxed text-[var(--dim)]">
              <span className="font-extrabold text-[var(--teal)]">{L("Official source", "Official source")}</span>
              {" · "}<bdi dir="ltr" className="font-bold">{domainOf(u.url)}</bdi>
              {u.source && domainOf(u.url) !== u.source ? <> · {u.source}</> : null}
              <br />
              {eff === "archived"
                ? <>{L("Last seen in this feed:", "Is feed mein aakhri dafa dekha:")} <strong>{fmtPKT(u.fetchedAt)}</strong></>
                : <>{L("Last checked:", "Aakhri check:")} <strong>{fmtPKT(u.fetchedAt)}</strong></>}
              {legacyPublished(u) ? <> · {L("Date stated in official text:", "Official text mein di gayi tareekh:")} <strong>{fmtPublished(new Date(legacyPublished(u) ?? 0).toISOString())}</strong></> : null}
              {u.firstSeenAt ? <> · {L("First seen here:", "Pehli dafa yahan dekha:")} <strong>{fmtPKT(u.firstSeenAt)}</strong></> : null}
              {u.changedAt && eff === "changed" ? <> · {L("Change noticed:", "Tabdeeli dekhi:")} <strong>{fmtPKT(u.changedAt)}</strong></> : null}
              {u.changedAt && eff === "closed" ? <> · {L("Official closure noticed:", "Official band hona dekha:")} <strong>{fmtPKT(u.changedAt)}</strong></> : null}
            </p>
          </article>
    );
  };
  return (
    <section className="mt-5 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-xl font-bold"><RefreshCw className="text-[var(--gold)]" aria-hidden /> {L("Official Updates — exact, with date & time", "Official Updates — exact, date & time ke saath")}</h2>
        <button type="button" onClick={() => props.refresh.mutate("manual")} disabled={props.refresh.isPending}
          className="rounded-xl bg-[#1d4ed8] px-4 py-2.5 font-bold text-white disabled:opacity-60 dark:bg-[#a67c1f] dark:text-[#0b1220]">
          {props.refresh.isPending ? L("Checking…", "Check ho raha hai…") : L("Refresh now", "Abhi refresh karein")}
        </button>
      </div>
      <StructuredText force className="mt-1 text-sm leading-relaxed text-[var(--dim)]" text={L("Every card below starts with its country — flag and country name first, then the category and status — so you can see at a glance which country each university, scholarship, job or visa update belongs to. Multi-country programmes say “Multiple countries”, and if an official page does not state a country the card says so instead of guessing. Checked automatically twice a day (about 9:35am and 10:20pm Pakistan time) and again when you open this page if the last check is over 12 hours old. A fixed watchlist of official pages is checked directly, plus official-domain search: scholarships, jobs, study/job/visit visa fees, deadlines and rules, Hajj/Umrah announcements (mora.gov.pk, nusuk.sa, ksavisa.sa, haj.gov.sa) and university coverage. Only official government/university domains are shown — anything unverified is dropped, never guessed. NEW means a recent official announcement; “First seen here” means we only just found it and the official page may be older (the date stated in the official text and the first-seen-here date are shown separately). CHANGED is marked only when official fees, dates or rules really differ, with a note saying what changed. CLOSED is marked only when the official page itself says applications/registration are closed or the deadline has passed. An item that simply disappears from search results is archived as “Not in latest check” — that does NOT mean closed. Always confirm on the official site before paying or applying.",
           "Neeche har card apne mulk se shuru hota hai — pehle flag aur mulk ka naam, phir category aur status — taake ek nazar mein pata chal jaye ke har university, scholarship, job ya visa update kis mulk ki hai. Jo programme kai mulkon ka hai wahan “Multiple countries” likha hota hai, aur agar official page par mulk nahi likha to card saaf yehi kehta hai, andaza nahi lagata. Rozana 2 dafa khud check hota hai (lag bhag 9:35am aur 10:20pm Pakistan time), aur page kholne par bhi agar aakhri check 12 ghantay se purana ho. Official pages ki fixed watchlist seedha check hoti hai, is ke ilawa official-domain search: scholarships, jobs, visa fees, deadlines aur rules, Hajj/Umrah announcements (mora.gov.pk, nusuk.sa, ksavisa.sa, haj.gov.sa) aur university coverage. Sirf official government/university domains dikhte hain. NEW ka matlab hai recent official announcement; “Pehli dafa yahan dekha” ka matlab hai hum ne abhi dhoondha hai, official page purana ho sakta hai (official text mein di gayi tareekh aur first-seen date alag alag dikhti hain). CHANGED sirf tab lagta hai jab official fees, dates ya rules sach mein badlein, note ke saath ke kya badla. CLOSED sirf tab jab official page khud kahe ke applications/registration band hain ya deadline guzar gayi. Jo item sirf search results se ghayab ho jaye woh “Aakhri check mein nahi” archive hota hai — is ka matlab band hona NAHI hai. Pay ya apply se pehle official site par lazmi confirm karein.")} />
      <RefreshStatusLine status={data?.status} mutation={props.refresh} className="mt-2 text-sm text-[var(--dim)]" />
      {stale && (
        <p role="alert" className="mt-3 rounded-2xl bg-[#9a6206]/10 p-3.5 text-sm font-semibold text-[var(--amber)]">
          {L("This feed has not been re-checked for over 30 hours — it may be stale. Tap Refresh now and verify anything important on the official site before acting.",
             "Yeh feed 30 ghantay se zyada se re-check nahi hui — purani ho sakti hai. Refresh dabayein aur amal se pehle ahem baat official site par verify karein.")}
        </p>
      )}
      <div className="mt-4 rounded-2xl bg-[var(--surface2)] p-4" aria-label="Daily update log">
        <h3 className="font-extrabold">{L("Update log — latest run", "Update log — aakhri run")}</h3>
        <dl className="mt-3 space-y-3">
          <FactRow label={L("Last checked", "Aakhri check")} strong text={newest ? fmtPKT(new Date(newest).toISOString()) : L("not run yet — tap Refresh now", "abhi run nahi hua — Refresh dabayein")} />
          <FactRow label={L("What changed", "Kya badla")} text={`${countStatus("new")} ${L("NEW", "NAYA")} · ${countStatus("first-seen")} ${L("first seen here", "pehli dafa yahan dekha")} · ${countStatus("changed")} ${L("CHANGED", "TABDEEL SHUDA")} · ${countStatus("closed")} ${L("officially CLOSED", "sarkari tor par BAND")} · ${countStatus("archived")} ${L("not in latest check", "aakhri check mein nahi")} · ${countStatus("current")} ${L("current", "current")}`} />
          <FactRow label={L("Expired routes archived", "Expired routes archive")} text={`${expiredRoutes.length}${expiredRoutes.length ? ` — ${expiredRoutes.map((s) => displayTitle(s)).join("; ")}` : ""}`} />
          <FactRow label={L("Catalogue / guides freshness (separate from this feed)", "Catalogue / guides freshness (is feed se alag)")} text={L("Each Study/Job/Visit listing shows its own last-checked date; the latest verified listings were checked through 1 Jan 2027 (for example PlantHealth first scholarship call CLOSED 1 Jan 2027, 00:00 CET / 04:00 PKT — do not apply or pay; EMLE non-European CLOSED, European applicants only to 15 Jan 2027, GLOBE and ILSPSD added for 4 Jan 2027, and Mundus Journalism, EPOG-JM and GLODEP re-verified on their official pages on 31 Dec 2026; Romania, Croatia and Lithuania dedicated Work routes added/verified on official pages on 31 Dec 2026; Bulgaria, Estonia and Slovakia dedicated Work routes added/verified on official pages on 31 Dec 2026 (Slovakia Study NSP separate); nearest deadlines KAUST, Flood Risk, GroundwatCh (Partner Countries 3 Jan 2027, 23:59 CET / 03:59 PKT 4 Jan; 7 Feb is Programme Countries only), CYBERSURE, GLOBE and ILSPSD re-verified 1 Jan 2027 with no date change (KAUST/GLOBE state no closing hour — submit early; CYBERSURE English results + recommendation letters may arrive by 18 Jan 2027; ILSPSD self-funded separately to 31 Mar 2027); CSC via HEC and Eiffel checked 31 Dec 2026; GLOCAL, Euroculture, GEM, CLMCE and FIPDes on 30 Dec 2026). The twice-daily claim applies only to this updates feed, not to catalogue entries.", "Har Study/Job/Visit listing apni last-checked date dikhati hai; sab se latest verified listings 1 Jan 2027 tak check hui hain (maslan PlantHealth pehli scholarship call 1 Jan 2027, 00:00 CET / 04:00 PKT par CLOSED — apply/pay na karein; EMLE non-European CLOSED, sirf European applicants 15 Jan 2027 tak, GLOBE aur ILSPSD 4 Jan 2027 ke liye add hue, aur Mundus Journalism, EPOG-JM aur GLODEP 31 Dec 2026 ko official pages par dobara verify hue; Romania, Croatia aur Lithuania ke dedicated Work routes 31 Dec 2026 ko official pages par add/verify hue; Bulgaria, Estonia aur Slovakia ke dedicated Work routes bhi 31 Dec 2026 ko official pages par add/verify hue (Slovakia Study NSP alag hai); sab se qareebi deadlines KAUST, Flood Risk, GroundwatCh (Partner Countries 3 Jan 2027, 23:59 CET / 03:59 PKT 4 Jan; 7 Feb sirf Programme Countries ke liye), CYBERSURE, GLOBE aur ILSPSD 1 Jan 2027 ko dobara verify huin, koi date change nahi (KAUST/GLOBE closing hour nahi batate — jaldi submit karein; CYBERSURE English results + recommendation letters 18 Jan 2027 tak aa sakte hain; ILSPSD self-funded alag se 31 Mar 2027 tak); CSC via HEC aur Eiffel 31 Dec 2026 ko check hue; GLOCAL, Euroculture, GEM, CLMCE aur FIPDes 30 Dec 2026 ko). Roz 2 dafa wala claim sirf is updates feed ke liye hai, catalogue entries ke liye nahi.")} />
          <FactRow label={L("Stale records flagged for re-check (45+ days)", "Stale records re-check ke liye flagged (45+ din)")} text={String(staleRecords)} strong />
          <FactRow label={L("By category", "Category ke hisaab se")} text={cats.slice(1).map(([id, en]) => `${en}: ${all.filter((u) => updateAreaOf(u) === id).length}`).join(". ")} />
          <FactRow label={L("Official domains in this feed", "Is feed ke official domains")} text={`${officialDomains.length}${officialDomains.length ? ` — ${officialDomains.slice(0, 10).join(", ")}${officialDomains.length > 10 ? "…" : ""}` : ""}`} />
          <FactRow label={L("Automatic runs", "Automatic runs")} text={L("Every day about 9:35am and 10:20pm Pakistan time. Also on page open when over 12 hours old.", "Rozana lag bhag 9:35am aur 10:20pm Pakistan time. Page kholne par bhi, jab 12 ghantay se purana ho.")} />
        </dl>
      </div>
      {savedAlerts.length > 0 && (
        <div role="alert" className="mt-4 rounded-2xl bg-[#a67c1f]/15 p-4">
          <h3 className="font-extrabold">{L("Alerts for your saved opportunities", "Aap ki saved opportunities ke alerts")}</h3>
          <ul className="mt-2 list-disc space-y-1.5 pl-5 leading-relaxed">
            {savedAlerts.map((a, i) => <li key={i}>{a}</li>)}
          </ul>
        </div>
      )}
      {(data?.guideCards ?? []).length > 0 && (
        <div className="mt-4" aria-label={L("Auto-checked Guide cards", "Auto-checked Guide cards")}>
          <h3 className="font-extrabold">{L("Auto-checked Guide cards — structured, official source first", "Auto-checked Guide cards — structured, official source pehle")}</h3>
          <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">
            {L("These cards are built automatically from official pages. Only high-confidence structured items (verified source + exact deadline/closure) publish by themselves; anything uncertain about eligibility or fees waits in the owner's review queue and never appears here until approved. Deadline, fee and official link are separate rows — where a fee or deadline could not be extracted exactly, the row says check the official page instead of guessing.",
               "Yeh cards official pages se khud bante hain. Sirf high-confidence structured items (verified source + exact deadline/closure) khud publish hote hain; eligibility ya fees wali ghair-yaqeeni cheez owner ki review queue mein rehti hai aur approve honay se pehle yahan kabhi nahi aati. Deadline, fee aur official link alag rows hain — jahan fee ya deadline exact na mile, row andaza lagane ke bajaye official page check karne ko kehti hai.")}
          </p>
          <div className="mt-3 space-y-3">
            {(data?.guideCards ?? []).filter((g) => cat === "all" || updateAreaOf(g) === cat).slice(0, 12).map((g) => (
              <article key={g.id} className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-sm">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="inline-flex min-h-11 items-center rounded-full bg-[#0b2a5b] px-3.5 py-2 text-sm font-extrabold text-white">
                    {L("Country:", "Mulk:")} {g.country || L("not stated — check official page", "nahi likha — official page check karein")}
                  </span>
                  <span className="inline-flex min-h-11 items-center rounded-full bg-[var(--surface2)] px-3 py-2 text-xs font-extrabold">{catLabel(g)}</span>
                  <span className="inline-flex min-h-11 items-center rounded-full bg-[#15803d]/10 px-3 py-2 text-xs font-extrabold text-[var(--teal)]">
                    {g.status === "auto_published" ? L("Auto-published · high confidence", "Auto-published · high confidence") : L("Owner approved", "Owner approved")}
                  </span>
                </div>
                <a href={g.url} target="_blank" rel="noreferrer" onClick={() => queueSignal(`guide_card_click:${g.category}`)} className="mt-2.5 block text-[17px] font-bold leading-snug underline decoration-[#a67c1f] decoration-2 underline-offset-2">{g.title}</a>
                <dl className="mt-3 space-y-2.5">
                  <FactRow label={L("Deadline", "Deadline")} strong text={g.deadlineText} />
                  <FactRow label={L("Applying fee", "Applying fee")} text={g.feeText} />
                  {g.category === "job" && (<>
                    <FactRow label={L("Salary", "Salary")} text={extractSalary(g.title, g.snippet)} />
                    <FactRow label={L("Visa sponsorship", "Visa sponsorship")} text={sponsorshipLabel(g.title, g.snippet)} />
                    <FactRow label={L("How to apply", "Apply ka tareeqa")} text={L("1) Open the official listing below. 2) Check you meet the stated requirements and sponsorship wording. 3) Apply yourself on the official portal/employer page before the deadline. 4) Never pay an agent, personal account or WhatsApp for a job, permit or sponsorship.", "1) Neeche official listing kholein. 2) Requirements aur sponsorship wording check karein. 3) Deadline se pehle official portal/employer page par khud apply karein. 4) Job, permit ya sponsorship ke liye agent, personal account ya WhatsApp ko kabhi paisay na dein.")} />
                  </>)}
                  <FactRow label={L("Official link", "Official link")} text={g.url} />
                  <FactRow label={L("Source", "Source")} text={g.source || domainOf(g.url)} />
                  <FactRow label={L("Last checked", "Aakhri check")} text={fmtPKT(g.lastCheckedAt)} />
                </dl>
              </article>
            ))}
          </div>
        </div>
      )}
      <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Update categories">
        {cats.map(([id, en, ur]) => (
          <button key={id} type="button" aria-pressed={cat === id} onClick={() => setCat(id)}
            className={`rounded-full px-3.5 py-2.5 text-sm font-bold ${cat === id ? "bg-[#1d4ed8] text-white dark:bg-[#a67c1f] dark:text-[#0b1220]" : "border border-[var(--border)]"}`}>
            {L(en, ur)} ({id === "all" ? all.length : all.filter((u) => updateAreaOf(u) === id).length})
          </button>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Update status marks">
        {statuses.map(([id, en, ur]) => (
          <button key={id} type="button" aria-pressed={statusFilter === id} onClick={() => setStatusFilter(id)}
            className={`min-h-11 rounded-full px-3.5 py-2.5 text-sm font-extrabold ${statusFilter === id ? "bg-[#1d4ed8] text-white dark:bg-[#a67c1f] dark:text-[#0b1220]" : "border border-[var(--border)]"}`}>
            {L(en, ur)} ({id === "all" ? all.length : id === "new" ? countStatus("new") + countStatus("first-seen") : countStatus(id)})
          </button>
        ))}
      </div>
      <div className="mt-4 space-y-3">
        {mainList.slice(0, shownMain).map(renderUpdate)}
        {mainList.length > shownMain && (
          <button type="button" onClick={() => setShownMain((n) => n + 20)}
            className="flex min-h-[52px] w-full items-center justify-center rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-base font-extrabold">
            {L("Show more updates", "Aur updates dikhayein")} ({shownMain} / {mainList.length})
          </button>
        )}
        {mainList.length === 0 && (
          <p className="rounded-2xl bg-[var(--surface2)] p-4 text-sm text-[var(--dim)]">
            {L("Nothing in this category yet. Tap “Refresh now” to check official sources — this also runs automatically every day.",
               "Is category mein abhi kuch nahi. Official sources check karne ke liye “Abhi refresh karein” dabayein — yeh rozana khud bhi chalta hai.")}
          </p>
        )}
      </div>
      {archivedList.length > 0 && (
        <details className="mt-4 rounded-2xl border border-[var(--border)] bg-[var(--surface2)]/50 p-4"
          onToggle={(e) => setArchivedOpen((e.currentTarget as HTMLDetailsElement).open)}>
          <summary className="cursor-pointer font-extrabold">
            {L(`Older / not in latest check (${archivedList.length}) — kept separate so they never mix with current announcements. Not in the latest check does NOT mean closed.`,
               `Purani / aakhri check mein nahi (${archivedList.length}) — alag rakhi hain taake current announcements se mix na hon. Aakhri check mein na honay ka matlab band hona NAHI hai.`)}
          </summary>
          {archivedOpen && (
          <div className="mt-3 space-y-3">
            {archivedList.slice(0, shownArchived).map(renderUpdate)}
            {archivedList.length > shownArchived && (
              <button type="button" onClick={() => setShownArchived((n) => n + 20)}
                className="flex min-h-[52px] w-full items-center justify-center rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-base font-extrabold">
                {L("Show more", "Aur dikhayein")} ({shownArchived} / {archivedList.length})
              </button>
            )}
          </div>
          )}
        </details>
      )}
    </section>
  );
}
