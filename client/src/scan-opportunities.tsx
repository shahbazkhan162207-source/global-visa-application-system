import { useEffect, useMemo, useRef, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import {
BadgeCheck, Bookmark, BookmarkCheck, CalendarClock, CheckCircle2, ClipboardCopy, ExternalLink,
GraduationCap, Briefcase, MoonStar, Plane, ShieldCheck, Sparkles,
Search, Trash2, TriangleAlert, Undo2, Volume2, Wallet
} from "lucide-react";
import { pick, fmtDate, localeForLang, type Lang, type Quad, speechLangFor } from "./i18n";
import {
ALL_FIELD_LABELS, JOB_CHANNELS, STUDY, TRADES,
displayDeadlineNote, displayTitle, displayWarning, effectiveDeadline, effectiveDaysLeft, isFullyExpired, listingFieldTier, verifiedFields,
} from "./catalogue";
import { ROUTES, type RouteId } from "./file-tools";
import { ageFromDob, type ScanFields } from "./document-scan";
import { api, getSessionToken, type ApiResponse } from "./api";
import { parseCv, parseProfile } from "./doors";
import { GUIDES } from "./visa-data";
import { VisaRatioCard, globalSummary, isPakistanOnlyText, studyCountryInScope, type GlobalContext } from "./global-flow";
import { ListingWarning } from "./compare";
import {
  eligibilityBadge, eligibilityBadgeClass, hajjEligibility, loadEligibilityAnswers,
  studyEligibility, visitEligibility, workEligibility, type EligibilityState,
} from "./eligibility";
import { listingMatchesLevel } from "./field-groups";
import { StepByStepLinks, singleLinkStepLinks } from "./step-links";
import { DeadlineFeeBox, HAJJ_UMRAH_INFO_FACTS, factsForOfficialUrl, guideDeadlineFee, jobDeadlineFee, studyApplicationFeeText, studyDeadlineFee } from "./deadline-fee";
import { StructuredText } from "./structured-text";

type Dashboard = ApiResponse<typeof api, "getDashboard">;
export type ScanGoal = "study" | "work" | "visit" | "hajj";

export interface AutoFillInitial {
  fields: ScanFields;
  passportExpiry: string;
  cnicExpiry: string;
  languageExpiry: string;
}

interface Profile {
  name: string; dob: string; nationality: string;
  passportExpiry: string; cnicExpiry: string;
  education: string; institution: string; field: string;
  marks: string; cgpa: string; graduationYear: string;
  languageTest: string; languageScore: string; languageExpiry: string;
  experience: string; age: string;
  goal: ScanGoal; budget: string; country: string; trade: string;
}

const card = "rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-sm sm:p-6";
const inputCls = "w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-3 text-base outline-none focus:border-[#a67c1f]";
const btnGold = "rounded-2xl bg-[#1d4ed8] px-5 py-3.5 font-bold text-white disabled:opacity-50 dark:bg-[#a67c1f] dark:text-[#0b1220]";
const btnGhost = "rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3 font-bold disabled:opacity-50";

const domainOf = (url: string) => url.replace(/^https?:\/\//, "").replace(/\/$/, "");
const firstSentence = (s: string) => {
  const cut = s.split(/(?<=[.!?])\s/)[0] ?? s;
  return cut.length > 260 ? `${cut.slice(0, 257)}…` : cut;
};

interface Opportunity {
  key: string; door: ScanGoal; title: string; closest: boolean;
  eligibility: EligibilityState;
  why: string[]; missing: string[]; cost: string; lastDate: string;
  deadlineText: string; applicationFee: string;
  nextStep: string; process: string[]; url: string; source: string; checked: string;
  warning?: string;
  docsRoute: RouteId;
}


export function ScanOpportunities(props: {
  lang: Lang;
  initial: AutoFillInitial;
  readyTypes: string[];
  nameMismatch: string[];
  data: Dashboard | undefined;
  invalidate: () => void;
  onOpenPrivacy: () => void;
  onConfirmed: () => void;
  initialGoal?: ScanGoal;
  onOpenReport?: () => void;
  globalCtx?: GlobalContext;
  /* Separate Guide page (owner order 21 Dec 2026): "details" shows only
     the fields; after confirm, "guide" shows only the step-by-step
     guide/opportunities — never both mixed on one long page. */
  view?: "details" | "guide";
  onBackToDetails?: () => void;
}) {
  const { lang } = props;
  const t = (q: Quad) => pick(lang, q);
  const f = props.initial.fields;
  const [p, setP] = useState<Profile>({
    name: f.name, dob: f.dateOfBirth, nationality: f.nationality || props.globalCtx?.nationality || "",
    passportExpiry: props.initial.passportExpiry, cnicExpiry: props.initial.cnicExpiry,
    education: f.education, institution: f.institution, field: f.field,
    marks: f.marksPercent, cgpa: f.cgpa, graduationYear: f.graduationYear,
    languageTest: f.languageTest, languageScore: f.languageScore,
    languageExpiry: props.initial.languageExpiry,
    experience: f.experienceYears, age: ageFromDob(f.dateOfBirth),
    goal: props.initialGoal ?? "study", budget: "scholarship", country: props.globalCtx?.destination ?? "any", trade: f.trade ?? "",
  });
  const [confirmed, setConfirmed] = useState(false);
  const [doorFilter, setDoorFilter] = useState<ScanGoal | "all">(props.initialGoal ?? "study");
  const [copyMsg, setCopyMsg] = useState("");
  const [saveMsg, setSaveMsg] = useState("");
  const [confirmDeleteDetails, setConfirmDeleteDetails] = useState(false);
  const [undoProfile, setUndoProfile] = useState<Profile | null>(null);
  const [undoSaved, setUndoSaved] = useState<{ kind: string; refId: string; title: string } | null>(null);
  const [voiceNote, setVoiceNote] = useState("");
  const set = (k: keyof Profile, v: string) => {
    setP((prev) => {
      const next = { ...prev, [k]: v };
      if (k === "dob") next.age = ageFromDob(v);
      return next;
    });
  };

  const savePrefs = useMutation({
    mutationFn: () => {
      // Only non-sensitive preferences are saved, and only when the user
      // taps this button. Name, date of birth and all numbers stay on
      // this device. Existing profile fields are preserved.
      const existing = parseProfile(props.data?.profileJson);
      const merged = {
        ...existing,
        education: p.education || existing.education,
        subject: p.field || existing.subject,
        marks: p.marks || existing.marks,
        budget: p.budget === "scholarship" ? "scholarship-only" : p.budget === "own" ? "10-25lakh" : existing.budget,
        ielts: p.languageScore
          ? Number(p.languageScore) >= 6.5 ? "6.5+" : Number(p.languageScore) >= 6 ? "6.0" : "5.5"
          : existing.ielts,
        passport: p.passportExpiry ? "valid" : existing.passport,
        experience: p.experience || existing.experience,
        trade: p.trade || existing.trade,
        countries: p.country !== "any" ? p.country : existing.countries,
      };
      return api.saveProfile({
        token: getSessionToken() || undefined,
        profileJson: JSON.stringify(merged),
        cvJson: JSON.stringify(parseCv(props.data?.cvJson)),
      });
    },
    onSuccess: () => {
      setSaveMsg(t([
        "Preferences saved ✓ (education, field, marks, budget, country). Your name, date of birth and document numbers were NOT saved.",
        "Preferences save ho gayin ✓ (education, field, marks, budget, mulk). Aap ka naam, date of birth aur document numbers save NAHI hue.",
        "ترجیحات محفوظ ہو گئیں ✓ (تعلیم، فیلڈ، نمبر، بجٹ، ملک)۔ آپ کا نام، تاریخ پیدائش اور دستاویز نمبر محفوظ نہیں ہوئے۔",
        "تم حفظ التفضيلات ✓ (التعليم والمجال والدرجات والميزانية والبلد). لم يُحفظ اسمك أو تاريخ ميلادك أو أرقام مستنداتك.",
      ]));
      props.invalidate();
    },
    onError: (e) => setSaveMsg(e instanceof Error ? e.message : "Save failed."),
  });

  const toggleSaved = useMutation({
    mutationFn: (v: { kind: string; refId: string; title: string }) =>
      api.toggleSaved({ token: getSessionToken() || undefined, kind: v.kind, refId: v.refId, title: v.title, deadline: null }),
    onSuccess: (r, v) => {
      setUndoSaved(r.saved ? null : v);
      props.invalidate();
    },
    onError: (e) => setSaveMsg(e instanceof Error ? e.message : "Save failed."),
  });
  // Live research related to the scanned CV/documents. Only non-sensitive
  // terms (goal, field, education, trade, nationality, destination) are
  // searched on official sources — never name, document text or numbers.
  const [research, setResearch] = useState<{ searchedAt: string; basedOn: string; results: { title: string; snippet: string; url: string; source: string }[] } | null>(null);
  const [researchMsg, setResearchMsg] = useState("");
  const runResearch = useMutation({
    mutationFn: () => api.researchRelated({
      goal: p.goal, field: p.field, education: p.education, trade: p.trade,
      nationality: props.globalCtx?.nationality || p.nationality,
      destination: p.country,
    }),
    onSuccess: (r) => { setResearch(r); setResearchMsg(""); },
    onError: (e) => setResearchMsg(e instanceof Error ? e.message : "Research failed. Please try again."),
  });

  // Research starts by itself after scanning (owner order): once usable
  // details are read, official-source research runs automatically. The
  // scan permission text says this plainly; button below re-runs it.
  const autoResearched = useRef(false);
  useEffect(() => {
    if (autoResearched.current) return;
    if (!(p.field || p.trade || p.education)) return;
    autoResearched.current = true;
    runResearch.mutate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [p.field, p.trade, p.education]);

  function deleteDetails() {
    setUndoProfile(p);
    setConfirmDeleteDetails(false);
    setConfirmed(false);
    setP((prev) => ({
      ...prev, name: "", dob: "", nationality: "", passportExpiry: "", cnicExpiry: "",
      education: "", institution: "", field: "", marks: "", cgpa: "", graduationYear: "",
      languageTest: "", languageScore: "", languageExpiry: "", experience: "", age: "", trade: "",
    }));
  }
  function speak(text: string) {
    const noVoice = t(["Sorry — your phone does not have a voice for this language. Please read the words, or ask a family member to read them to you.",
      "Maaf karein — aap ke phone mein is zaban ki awaaz nahi hai. Alfaz parh lein, ya ghar ke kisi fard se parhwa lein.",
      "معاف کیجیے — آپ کے فون میں اس زبان کی آواز نہیں ہے۔ الفاظ پڑھ لیں، یا گھر کے کسی فرد سے پڑھوا لیں۔",
      "عذراً — هاتفك لا يحتوي صوتاً لهذه اللغة. اقرأ الكلمات، أو اطلب من أحد أفراد العائلة قراءتها لك."]);
    if (typeof window === "undefined" || !("speechSynthesis" in window)) { setVoiceNote(noVoice); return; }
    const synth = window.speechSynthesis;
    const want = speechLangFor(lang).split("-")[0] ?? "en";
    const voice = synth.getVoices().find((v) => v.lang.toLowerCase().startsWith(want));
    if (!voice && lang !== "en") { setVoiceNote(noVoice); return; }
    setVoiceNote("");
    synth.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = voice?.lang ?? speechLangFor(lang);
    if (voice) u.voice = voice;
    u.rate = 0.92;
    synth.speak(u);
  }

  const opportunities = useMemo(
    () => buildOpportunities(p, t, lang, props.globalCtx),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [p, lang, props.globalCtx],
  );
  const visible = doorFilter === "all" ? opportunities : opportunities.filter((o) => o.door === doorFilter);

  const summary = useMemo(() => {
    const line = (label: string, value: string) => `${label}: ${value || "—"}`;
    return [
      "MY DETAILS — check every field before typing it on the official portal",
      line("Full name (as on passport)", p.name),
      line("Date of birth", p.dob),
      line("Age", p.age),
      line("Nationality", p.nationality),
      "Passport number: type it yourself from your passport (never shared here)",
      line("Passport expiry", p.passportExpiry),
      "National ID number: type it yourself from your ID card (CNIC in Pakistan; never shared here)",
      line("National ID expiry (CNIC in Pakistan)", p.cnicExpiry),
      line("Education", p.education),
      line("Institution", p.institution),
      line("Field / subject", p.field),
      line("Marks %", p.marks),
      line("CGPA", p.cgpa),
      line("Graduation year", p.graduationYear),
      line("Language test", p.languageTest),
      line("Language score", p.languageScore),
      line("Language test expiry (confirm rule)", p.languageExpiry),
      line("Work experience (years)", p.experience),
      line("Trade / skill", p.trade),
      line("Preferred country", p.country === "any" ? "Any" : p.country),
      line("Living in (residence)", props.globalCtx?.residence ?? ""),
      line("Destination", props.globalCtx?.destination === "any" ? "Any country" : props.globalCtx?.destination ?? ""),
      "",
      "Warning: scan can make mistakes. Check every detail against your original documents. The official application is yours — submit and pay only on the official website. Never pay an agent.",
    ].join("\n");
  }, [p, props.globalCtx]);

  async function copySummary() {
    try {
      await navigator.clipboard.writeText(summary);
      setCopyMsg(t([
        "Copied ✓ Paste it field by field on the official portal, and check each field against your documents. Do not paste it into chat with any agent.",
        "Copy ho gaya ✓ Official portal par field by field paste karein, aur har field documents se check karein. Kisi agent ki chat mein paste na karein.",
        "کاپی ہو گیا ✓ سرکاری پورٹل پر فیلڈ بہ فیلڈ پیسٹ کریں، اور ہر فیلڈ دستاویزات سے چیک کریں۔ کسی ایجنٹ کی چیٹ میں پیسٹ نہ کریں۔",
        "تم النسخ ✓ الصقه حقلاً بحقل في البوابة الرسمية، وتحقق من كل حقل مقابل مستنداتك. لا تلصقه في محادثة أي وكيل.",
      ]));
    } catch {
      setCopyMsg(t([
        "Copy did not work on this device. Please select the text above and copy it manually.",
        "Is device par copy nahi hua. Oopar wala text select karke khud copy kar lein.",
        "اس ڈیوائس پر کاپی نہیں ہوا۔ اوپر والا متن منتخب کرکے خود کاپی کر لیں۔",
        "لم يعمل النسخ على هذا الجهاز. حدّد النص أعلاه وانسخه يدوياً.",
      ]));
    }
  }

  const scanNote = (value: string) => value
    ? <span className="mt-1 block text-xs font-semibold text-[var(--teal)]">{t(["Filled from scan — please check", "Scan se bhara — check kar lein", "اسکین سے بھرا — چیک کر لیں", "مُملأ من المسح — تحقق"])}</span>
    : <span className="mt-1 block text-xs font-semibold text-[var(--amber)]">{t(["Scan could not read — please type", "Scan parh nahi saka — khud likhein", "اسکین پڑھ نہیں سکا — خود لکھیں", "لم يستطع المسح القراءة — اكتب بنفسك"])}</span>;

  const field = (label: Quad, key: keyof Profile, opts?: { type?: string; placeholder?: string; scan?: boolean }) => (
    <label className="block">
      <span className="mb-1.5 block text-sm font-bold">{t(label)}</span>
      <input aria-label={t(label)} type={opts?.type ?? "text"} className={inputCls}
        value={p[key]} placeholder={opts?.placeholder ?? ""}
        onChange={(e) => set(key, e.target.value)} />
      {opts?.scan !== false && scanNote(p[key])}
    </label>
  );

  return (
    <div className="space-y-5">
      {/* ---- Check your details (auto-filled) ---- */}
      {props.view !== "guide" && (
      <section id="scan-details" className={`${card} scroll-mt-36`} aria-label="Check your details">
        <h3 className="flex items-center gap-2 text-lg font-extrabold">
          <BadgeCheck className="text-[var(--gold)]" aria-hidden />
          {t(["Step 3 of 6 — Check your details (filled automatically from your scan)", "Apni details check karein — scan se khud bhar gayi hain", "اپنی تفصیلات چیک کریں — اسکین سے خود بھر گئی ہیں", "تحقق من بياناتك — مُلئت تلقائياً من المسح"])}
        </h3>
        <StructuredText force className="mt-1 text-sm leading-relaxed text-[var(--dim)]" text={t([
            "These details were read on your phone only. They are not sent anywhere and not saved anywhere else. Correct anything wrong, then confirm. Scan can make mistakes — your original documents are always right.",
            "Yeh details sirf aap ke phone par parhi gayi hain. Yeh kahin nahi jatin aur kahin aur save nahi hotin. Jo ghalat ho theek karein, phir confirm karein. Scan ghalti kar sakta hai — asli documents hamesha sahi hain.",
            "یہ تفصیلات صرف آپ کے فون پر پڑھی گئی ہیں۔ یہ ہمارے سرور پر نہیں جاتیں اور اکاؤنٹ میں محفوظ نہیں ہوتیں۔ جو غلط ہو ٹھیک کریں، پھر تصدیق کریں۔ اسکین غلطی کر سکتا ہے — اصل دستاویزات ہمیشہ درست ہیں۔",
            "قُرئت هذه البيانات على هاتفك فقط. لا تُرسل إلى خادمنا ولا تُحفظ في حسابك. صحّح أي خطأ ثم أكّد. قد يخطئ المسح — مستنداتك الأصلية هي الصحيحة دائماً.",
          ])} />
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" onClick={() => speak(t([
            "Check your name and details. Fix anything wrong. Then tap the big confirm button to see your opportunities.",
            "Naam aur details check karein. Jo ghalat ho theek karein. Phir opportunities dekhne ke liye bara confirm button dabayein.",
            "نام اور تفصیلات چیک کریں۔ جو غلط ہو ٹھیک کریں۔ پھر مواقع دیکھنے کے لیے بڑا تصدیق بٹن دبائیں۔",
            "تحقق من اسمك وبياناتك. صحّح أي خطأ. ثم اضغط زر التأكيد الكبير لرؤية فرصك.",
          ]))}
            className="flex min-h-[52px] flex-1 items-center justify-center gap-2 rounded-2xl bg-[#1d4ed8] px-4 py-3 text-base font-extrabold text-white dark:bg-[#d9b45c] dark:text-[#10222b]">
            <Volume2 size={21} aria-hidden /> {t(["Listen", "Sunein", "سنیں", "استمع"])}
          </button>
          {!confirmDeleteDetails ? (
            <button type="button" onClick={() => setConfirmDeleteDetails(true)}
              className="flex min-h-[52px] items-center justify-center gap-2 rounded-2xl border-2 border-[#b3261e]/50 bg-[#b3261e]/5 px-4 py-3 text-base font-extrabold text-[var(--red)]">
              <Trash2 size={19} aria-hidden /> {t(["Delete scanned details", "Scanned details delete karein", "اسکین تفصیلات حذف کریں", "احذف بيانات المسح"])}
            </button>
          ) : (
            <span className="flex flex-wrap items-center gap-2 rounded-2xl border-2 border-[#b3261e]/60 bg-[#b3261e]/5 p-2" role="group" aria-label="Confirm delete scanned details">
              <span className="px-1 text-sm font-bold">{t(["Delete all scanned details? You can Undo after.", "Saari scanned details delete karein? Baad mein Undo kar sakte hain.", "ساری اسکین تفصیلات حذف کریں؟ بعد میں واپس لا سکتے ہیں۔", "احذف كل بيانات المسح؟ يمكنك التراجع بعدها."])}</span>
              <button type="button" onClick={deleteDetails} className="min-h-[48px] rounded-xl bg-[#b3261e] px-4 py-2.5 font-extrabold text-white">
                {t(["Yes, delete", "Haan, delete karein", "ہاں، حذف کریں", "نعم، احذف"])}
              </button>
              <button type="button" onClick={() => setConfirmDeleteDetails(false)} className="min-h-[48px] rounded-xl border-2 border-[var(--border)] bg-[var(--surface)] px-4 py-2.5 font-extrabold">
                {t(["Keep", "Rehne dein", "رہنے دیں", "احتفظ"])}
              </button>
            </span>
          )}
        </div>
        {voiceNote && <p role="status" className="mt-3 rounded-2xl bg-[#a67c1f]/15 p-3.5 text-base font-semibold leading-relaxed">{voiceNote}</p>}
        {undoProfile && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[var(--surface2)] p-3.5" role="status">
            <p className="font-semibold">{t(["Details deleted. Changed your mind?", "Details delete ho gayin. Irada badal gaya?", "تفصیلات حذف ہو گئیں۔ ارادہ بدل گیا؟", "حُذفت البيانات. غيّرت رأيك؟"])}</p>
            <button type="button" onClick={() => { setP(undoProfile); setUndoProfile(null); }}
              className="flex min-h-[48px] items-center gap-2 rounded-2xl bg-[#1d4ed8] px-4 py-2.5 font-extrabold text-white dark:bg-[#d9b45c] dark:text-[#10222b]">
              <Undo2 size={18} aria-hidden /> {t(["Undo", "Wapas layein", "واپس لائیں", "تراجع"])}
            </button>
          </div>
        )}
        {props.nameMismatch.length > 1 && (
          <p role="alert" className="mt-3 flex items-start gap-2 rounded-2xl bg-[#9a6206]/10 p-3.5 text-sm font-semibold text-[var(--amber)]">
            <TriangleAlert size={18} className="mt-0.5 shrink-0" aria-hidden />
            <span>
              {t([
                `Name spelling looks different across your documents: ${props.nameMismatch.join("  ·  ")}. Embassies and universities check this. Use the exact spelling on your passport everywhere, or get the other document corrected.`,
                `Documents mein naam ki spelling alag alag lagti hai: ${props.nameMismatch.join("  ·  ")}. Embassy aur university yeh check karte hain. Har jagah passport wali exact spelling use karein, ya doosra document theek karwayein.`,
                `دستاویزات میں نام کی املا مختلف لگتی ہے: ${props.nameMismatch.join("  ·  ")}۔ سفارت خانے اور یونیورسٹیاں یہ چیک کرتی ہیں۔ ہر جگہ پاسپورٹ والی درست املا استعمال کریں، یا دوسری دستاویز ٹھیک کروائیں۔`,
                `تبدو كتابة الاسم مختلفة بين مستنداتك: ${props.nameMismatch.join("  ·  ")}. السفارات والجامعات تتحقق من هذا. استخدم كتابة جواز السفر بالضبط في كل مكان، أو صحّح المستند الآخر.`,
              ])}
            </span>
          </p>
        )}

        {/* Plain summary first — the user only checks, no list-selecting. */}
        <div className="mt-4 rounded-3xl border-2 border-[#15803d]/50 bg-[#15803d]/5 p-4 sm:p-5">
          <p className="text-lg font-extrabold">
            {t(["We found this from your CV / documents:", "Aap ki CV / documents se yeh mila:", "آپ کی CV / دستاویزات سے یہ ملا:", "وجدنا هذا من سيرتك الذاتية / مستنداتك:"])}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {([
              [t(["You want", "Aap chahte hain", "آپ چاہتے ہیں", "تريد"]), p.goal === "study" ? t(["Study", "Study", "اسٹڈی", "الدراسة"]) : p.goal === "work" ? t(["Work / Job", "Work / Job", "ورک / جاب", "العمل"]) : p.goal === "visit" ? t(["Visit", "Visit", "وزٹ", "زيارة"]) : t(["Hajj & Umrah", "Hajj & Umrah", "حج و عمرہ", "الحج والعمرة"])],
              [t(["Name", "Naam", "نام", "الاسم"]), p.name],
              [t(["Education", "Taleem", "تعلیم", "التعليم"]), p.education],
              [t(["Field", "Field", "فیلڈ", "المجال"]), p.field],
              [t(["Trade / skill", "Hunar", "ہنر", "المهنة"]), p.trade],
              [t(["Experience", "Tajurba", "تجربہ", "الخبرة"]), p.experience ? `${p.experience} ${t(["years", "saal", "سال", "سنوات"])}` : ""],
              [t(["Marks", "Marks", "نمبر", "الدرجات"]), p.marks ? `${p.marks}%` : p.cgpa ? `CGPA ${p.cgpa}` : ""],
              [t(["Language", "Zaban", "زبان", "اللغة"]), p.languageTest ? `${p.languageTest} ${p.languageScore}`.trim() : ""],
            ] as [string, string][]).filter(([, v]) => v).map(([label, value]) => (
              <span key={label} className="rounded-full bg-[var(--surface)] px-3.5 py-2 text-base font-bold">
                {label}: <span className="text-[var(--teal)]">{value}</span>
              </span>
            ))}
          </div>
          <StructuredText force className="mt-3 text-base leading-relaxed" text={p.education || p.field || p.trade
              ? t(["If this looks correct, tap the big green button below — your separate Guide page will open with suitable options and the full step-by-step process. Only open “Fix or add details” if something is wrong or missing.",
                   "Agar yeh theek lagta hai to neeche bara sabz button dabayein — aap ka alag Guide page khulay ga, suitable options aur poora step-by-step process ke saath. “Details theek / add karein” sirf tab kholein jab kuch ghalat ya missing ho.",
                   "اگر یہ درست لگتا ہے تو نیچے بڑا سبز بٹن دبائیں۔ ہم آپ کے لیے موزوں چیز اور اس کا پورا عمل دکھائیں گے۔ ”تفصیلات ٹھیک / شامل کریں“ صرف تب کھولیں جب کچھ غلط یا گم ہو۔",
                   "إذا بدا هذا صحيحاً، اضغط الزر الأخضر الكبير أدناه. سنعرض ما يناسبك وعملية كاملة. افتح «صحّح أو أضف البيانات» فقط إن كان شيء خاطئاً أو ناقصاً."])
              : t(["Scan could not read your education, field or trade. Please open “Fix or add details” below and type them — then tap the big button.",
                   "Scan aap ki taleem, field ya hunar parh nahi saka. Neeche “Details theek / add karein” khol kar likh dein — phir bara button dabayein.",
                   "اسکین آپ کی تعلیم، فیلڈ یا ہنر پڑھ نہیں سکا۔ نیچے ”تفصیلات ٹھیک / شامل کریں“ کھول کر لکھ دیں — پھر بڑا بٹن دبائیں۔",
                   "لم يستطع المسح قراءة تعليمك أو مجالك أو مهنتك. افتح «صحّح أو أضف البيانات» أدناه واكتبها — ثم اضغط الزر الكبير."])} />
        </div>
        <details className="mt-4" open={!(p.education || p.field || p.trade)}>
          <summary className="flex min-h-[56px] cursor-pointer items-center rounded-2xl border-2 border-[var(--border)] px-4 py-3 text-base font-extrabold">
            {t(["Fix or add details (only if something is wrong or missing)", "Details theek / add karein (sirf agar kuch ghalat ya missing hai)", "تفصیلات ٹھیک / شامل کریں (صرف اگر کچھ غلط یا گم ہے)", "صحّح أو أضف البيانات (فقط إن كان شيء خاطئاً أو ناقصاً)"])}
          </summary>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {field(["Full name (as on passport)", "Poora naam (passport jaisa)", "پورا نام (پاسپورٹ جیسا)", "الاسم الكامل (كما في الجواز)"], "name")}
          {field(["Date of birth", "Date of birth", "تاریخ پیدائش", "تاريخ الميلاد"], "dob", { type: "date" })}
          {field(["Nationality", "Nationality", "قومیت", "الجنسية"], "nationality")}
          {field(["Age (from date of birth)", "Umar (date of birth se)", "عمر (تاریخ پیدائش سے)", "العمر (من تاريخ الميلاد)"], "age", { type: "number" })}
          {field(["Passport expiry date", "Passport expiry date", "پاسپورٹ ختم ہونے کی تاریخ", "تاريخ انتهاء الجواز"], "passportExpiry", { type: "date" })}
          {field(["National ID expiry date (CNIC in Pakistan)", "National ID expiry date (Pakistan mein CNIC)", "شناختی کارڈ ختم ہونے کی تاریخ", "تاريخ انتهاء الهوية"], "cnicExpiry", { type: "date" })}
          <label className="block">
            <span className="mb-1.5 block text-sm font-bold">{t(["Education level", "Taleem ki level", "تعلیم کی سطح", "المستوى التعليمي"])}</span>
            <select aria-label={t(["Education level", "Taleem ki level", "تعلیم کی سطح", "المستوى التعليمي"])} className={inputCls}
              value={p.education} onChange={(e) => set("education", e.target.value)}>
              <option value="">{t(["Select…", "Choose karein…", "منتخب کریں…", "اختر…"])}</option>
              {["Matric", "FSc / Intermediate", "Diploma (DAE)", "Bachelor", "Master", "PhD"].map((x) => <option key={x}>{x}</option>)}
            </select>
            {scanNote(p.education)}
          </label>
          {field(["Institution (school / university)", "Institution (school / university)", "ادارہ (اسکول / یونیورسٹی)", "المؤسسة (مدرسة / جامعة)"], "institution")}
          <label className="block">
            <span className="mb-1.5 block text-sm font-bold">{t(["Field / subject", "Field / subject", "فیلڈ / مضمون", "المجال / المادة"])}</span>
            <select aria-label={t(["Field / subject", "Field / subject", "فیلڈ / مضمون", "المجال / المادة"])} className={inputCls}
              value={p.field} onChange={(e) => set("field", e.target.value)}>
              <option value="">{t(["Select…", "Choose karein…", "منتخب کریں…", "اختر…"])}</option>
              {ALL_FIELD_LABELS.map((x) => <option key={x}>{x}</option>)}
            </select>
            {scanNote(p.field)}
          </label>
          {field(["Marks %", "Marks %", "نمبر ٪", "الدرجات ٪"], "marks", { type: "number", placeholder: "e.g. 78" })}
          {field(["CGPA (out of 4)", "CGPA (4 mein se)", "CGPA (4 میں سے)", "المعدل (من 4)"], "cgpa", { placeholder: "e.g. 3.40" })}
          {field(["Graduation year", "Graduation year", "گریجویشن سال", "سنة التخرج"], "graduationYear", { type: "number", placeholder: "e.g. 2024" })}
          <label className="block">
            <span className="mb-1.5 block text-sm font-bold">{t(["Language test", "Language test", "زبان ٹیسٹ", "اختبار اللغة"])}</span>
            <select aria-label={t(["Language test", "Language test", "زبان ٹیسٹ", "اختبار اللغة"])} className={inputCls}
              value={p.languageTest} onChange={(e) => set("languageTest", e.target.value)}>
              <option value="">{t(["Not done yet", "Abhi nahi kiya", "ابھی نہیں کیا", "لم يُجرَ بعد"])}</option>
              {["IELTS", "PTE", "TOEFL", "Duolingo", "Other"].map((x) => <option key={x}>{x}</option>)}
            </select>
            {scanNote(p.languageTest)}
          </label>
          {field(["Language score / band", "Language score / band", "زبان اسکور / بینڈ", "درجة اللغة"], "languageScore", { placeholder: "e.g. 6.5" })}
          {field(["Language test expiry (confirm rule)", "Language test expiry (rule confirm karein)", "زبان ٹیسٹ ختم تاریخ (قاعدہ تصدیق کریں)", "انتهاء اختبار اللغة (أكّد القاعدة)"], "languageExpiry", { type: "date" })}
          {field(["Work experience (years)", "Kaam ka tajurba (saal)", "کام کا تجربہ (سال)", "خبرة العمل (سنوات)"], "experience", { type: "number", placeholder: "e.g. 3" })}
          <label className="block">
            <span className="mb-1.5 block text-sm font-bold">{t(["Trade / skill (for jobs)", "Trade / hunar (jobs ke liye)", "ہنر (نوکریوں کے لیے)", "المهنة / المهارة (للوظائف)"])}</span>
            <select aria-label={t(["Trade / skill", "Trade / hunar", "ہنر", "المهنة"])} className={inputCls}
              value={p.trade} onChange={(e) => set("trade", e.target.value)}>
              <option value="">{t(["Select…", "Choose karein…", "منتخب کریں…", "اختر…"])}</option>
              {TRADES.filter((x) => x !== "All trades").map((x) => <option key={x}>{x}</option>)}
            </select>
            {scanNote(p.trade)}
          </label>
        </div>

        {/* Simple answers scan cannot know */}
        <h4 className="mt-6 font-extrabold">{t(["A few simple answers", "Chand asaan jawab", "چند آسان جواب", "بعض الإجابات البسيطة"])}</h4>
        <div className="mt-3 grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1.5 block text-sm font-bold">{t(["What do you want?", "Aap kya chahte hain?", "آپ کیا چاہتے ہیں؟", "ماذا تريد؟"])}</span>
            <select aria-label={t(["What do you want?", "Aap kya chahte hain?", "آپ کیا چاہتے ہیں؟", "ماذا تريد؟"])} className={inputCls}
              value={p.goal} onChange={(e) => { set("goal", e.target.value); setDoorFilter(e.target.value as ScanGoal); }}>
              <option value="study">{t(["Study", "Parhai (Study)", "پڑھائی", "الدراسة"])}</option>
              <option value="work">{t(["Job / Work", "Naukri (Job)", "نوکری", "وظيفة"])}</option>
              <option value="visit">{t(["Visit", "Visit", "وزٹ", "زيارة"])}</option>
              <option value="hajj">{t(["Hajj & Umrah", "Hajj & Umrah", "حج و عمرہ", "الحج والعمرة"])}</option>
            </select>
          </label>
          <label className="block">
            <span className="mb-1.5 block text-sm font-bold">{t(["How will you pay?", "Paisay kaisay dein ge?", "پیسے کیسے دیں گے؟", "كيف ستدفع؟"])}</span>
            <select aria-label={t(["How will you pay?", "Paisay kaisay dein ge?", "پیسے کیسے دیں گے؟", "كيف ستدفع؟"])} className={inputCls}
              value={p.budget} onChange={(e) => set("budget", e.target.value)}>
              <option value="scholarship">{t(["Scholarship — fees paid for me", "Scholarship — fees meri taraf se nahi", "اسکالرشپ — فیس میرے لیے ادا ہو", "منحة — تُدفع الرسوم عني"])}</option>
              <option value="own">{t(["My own money", "Mere apne paisay", "میرے اپنے پیسے", "مالي الخاص"])}</option>
              <option value="both">{t(["Show me both", "Dono dikhayein", "دونوں دکھائیں", "أرني الاثنين"])}</option>
            </select>
          </label>
          <label className="block">
            <span className="mb-1.5 block text-sm font-bold">{t(["Preferred country", "Pasandeeda mulk", "پسندیدہ ملک", "البلد المفضل"])}</span>
            <select aria-label={t(["Preferred country", "Pasandeeda mulk", "پسندیدہ ملک", "البلد المفضل"])} className={inputCls}
              value={p.country} onChange={(e) => set("country", e.target.value)}>
              <option value="any">{t(["Any country", "Koi bhi mulk", "کوئی بھی ملک", "أي بلد"])}</option>
              {[...new Set([...STUDY.map((s) => s.country), ...GUIDES.map((g) => g.destination), "Saudi Arabia"])].sort().map((c) => <option key={c}>{c}</option>)}
            </select>
          </label>
        </div>

        </details>
        {!confirmed ? (
          <button type="button" className="mt-5 flex min-h-[64px] w-full items-center justify-center gap-2 rounded-2xl bg-[#15803d] px-5 py-4 text-lg font-extrabold text-white"
            onClick={() => { setConfirmed(true); props.onConfirmed(); runResearch.mutate(); }}>
            <Sparkles size={20} aria-hidden />
            {t(["This is correct — open my Guide page", "Yeh theek hai — mera Guide page kholein", "یہ درست ہے — میرا گائیڈ پیج کھولیں", "هذا صحيح — افتح صفحة دليلي"])}
          </button>
        ) : (
          <div className="mt-5">
            <p role="status" className="flex items-center gap-2 rounded-2xl bg-[#15803d]/10 p-3.5 font-semibold text-[var(--teal)]">
              <CheckCircle2 size={19} aria-hidden />
              {t(["Details confirmed. Correct any field above if needed, then open your Guide page again.", "Details confirm ho gayin. Agar zaroorat ho to oopar koi field theek karein, phir apna Guide page dobara kholein.", "تفصیلات کی تصدیق ہو گئی۔ ضرورت ہو تو اوپر کوئی فیلڈ ٹھیک کریں، پھر اپنا گائیڈ پیج دوبارہ کھولیں۔", "تم تأكيد البيانات. صحّح أي حقل أعلاه إن لزم، ثم افتح صفحة دليلك مجدداً."])}
            </p>
            <button type="button" className="mt-3 flex min-h-[64px] w-full items-center justify-center gap-2 rounded-2xl bg-[#15803d] px-5 py-4 text-lg font-extrabold text-white"
              onClick={() => { props.onConfirmed(); runResearch.mutate(); }}>
              <Sparkles size={20} aria-hidden />
              {t(["Open my Guide page →", "Mera Guide page kholein →", "میرا گائیڈ پیج کھولیں ←", "افتح صفحة دليلي ←"])}
            </button>
          </div>
        )}
      </section>

      )}
      {props.view === "guide" && (
        <>
        <section className="rounded-3xl bg-[#14663d] p-5 text-white shadow-lg sm:p-6" aria-label={t(["Your Guide page", "Aap ka Guide page", "آپ کا گائیڈ پیج", "صفحة دليلك"])}>
          <p className="text-sm font-extrabold uppercase tracking-wide text-[#d9b45c]">
            {t(["Your Guide page — everything in one place", "Aap ka Guide page — sab kuch ek jagah", "آپ کا گائیڈ پیج — سب کچھ ایک جگہ", "صفحة دليلك — كل شيء في مكان واحد"])}
          </p>
          <h3 className="mt-1 text-2xl font-extrabold leading-tight sm:text-3xl">
            {(props.globalCtx?.destination && props.globalCtx.destination !== "any" ? `${props.globalCtx.destination} — ` : "")}
            {p.goal === "study" ? t(["Study guide", "Study guide", "اسٹڈی گائیڈ", "دليل الدراسة"]) : p.goal === "work" ? t(["Work guide", "Work guide", "ورک گائیڈ", "دليل العمل"]) : p.goal === "visit" ? t(["Visit guide", "Visit guide", "وزٹ گائیڈ", "دليل الزيارة"]) : t(["Hajj & Umrah guide", "Hajj & Umrah guide", "حج و عمرہ گائیڈ", "دليل الحج والعمرة"])}
          </h3>
          <StructuredText force className="mt-2 text-base leading-relaxed text-white/90" text={t(["You filled all the fields. This separate page now guides you step by step: suitable options, why they fit, what is missing, real cost, last date, documents, full process and the official website for each option.",
                "Aap ne saari fields fill kar di hain. Ab yeh alag page aap ko step by step guide karega: suitable options, kyun fit hain, kya kami hai, asal kharcha, aakhri tareekh, documents, poora process aur har option ki official website.",
                "آپ نے ساری فیلڈز بھر دی ہیں۔ اب یہ الگ صفحہ آپ کو قدم بہ قدم گائیڈ کرے گا: موزوں آپشنز، کیوں موزوں ہیں، کیا کمی ہے، اصل خرچہ، آخری تاریخ، دستاویزات، پورا عمل اور ہر آپشن کی سرکاری ویب سائٹ۔",
                "ملأت كل الحقول. هذه الصفحة المنفصلة ترشدك الآن خطوة بخطوة: الخيارات المناسبة، ولماذا تناسبك، وما الناقص، والتكلفة الحقيقية، وآخر موعد، والمستندات، والعملية كاملة والموقع الرسمي لكل خيار."])} />
          <ol className="mt-4 space-y-2.5">
            {[
              t(["Read the suitable options below — each says why it fits you and what is missing.", "Neeche suitable options parhein — har option batata hai kyun fit hai aur kya kami hai.", "نیچے موزوں آپشنز پڑھیں — ہر آپشن بتاتا ہے کیوں موزوں ہے اور کیا کمی ہے۔", "اقرأ الخيارات المناسبة أدناه — كل خيار يوضح لماذا يناسبك وما الناقص."]),
              t(["Choose 2–3 options and follow the full step-by-step process written on each card.", "2–3 options choose karein aur har card par likha poora step-by-step process follow karein.", "2–3 آپشنز منتخب کریں اور ہر کارڈ پر لکھا پورا قدم بہ قدم عمل فالو کریں۔", "اختر خيارين أو ثلاثة واتبع العملية كاملة خطوة بخطوة المكتوبة في كل بطاقة."]),
              t(["Make your Personal Report and build your file — documents stay on your phone.", "Apni Personal Report banayein aur file banayein — documents phone par rehte hain.", "اپنی ذاتی رپورٹ بنائیں اور فائل بنائیں — دستاویزات فون پر رہتی ہیں۔", "أنشئ تقريرك الشخصي وابنِ ملفك — المستندات تبقى على هاتفك."]),
              t(["Open the official website from your chosen option, apply yourself and pay only there. Never pay an agent.", "Apne choose kiye option se official website kholein, khud apply karein aur sirf wahin pay karein. Agent ko paisay kabhi na dein.", "اپنے منتخب آپشن سے سرکاری ویب سائٹ کھولیں، خود اپلائی کریں اور صرف وہیں ادا کریں۔ ایجنٹ کو پیسے کبھی نہ دیں۔", "افتح الموقع الرسمي من خيارك المختار، وقدّم بنفسك وادفع هناك فقط. لا تدفع لوكيل أبداً."]),
            ].map((stepText, i) => (
              <li key={i} className="flex gap-3 text-base leading-relaxed">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#d9b45c] text-sm font-extrabold text-[#1d4ed8]">{i + 1}</span>
                <span className="pt-0.5">{stepText}</span>
              </li>
            ))}
          </ol>
          {props.onBackToDetails && (
            <button type="button" onClick={props.onBackToDetails}
              className="mt-4 flex min-h-[52px] w-full items-center justify-center rounded-2xl border-2 border-white/50 bg-white/10 px-4 py-3 text-base font-extrabold text-white">
              {t(["← Back to my details & documents", "← Meri details aur documents par wapas", "میری تفصیلات اور دستاویزات پر واپس ←", "رجوع إلى بياناتي ومستنداتي ←"])}
            </button>
          )}
        </section>
        <section id="scan-related" className={`${card} scroll-mt-36`} aria-label="Things related to your CV and documents">
          {props.globalCtx?.nationality && (
            <div className="mb-4 space-y-3">
              <p className="rounded-2xl bg-[var(--surface2)] p-3.5 text-base font-extrabold">{globalSummary(props.globalCtx, t)}</p>
              <VisaRatioCard lang={lang} ctx={props.globalCtx} door={p.goal} />
            </div>
          )}
          <h3 className="flex items-center gap-2 text-lg font-extrabold">
            <Sparkles className="text-[var(--gold)]" aria-hidden />
            {t(["Step 4 of 6 — These things are related to your CV / documents", "Step 4 of 6 — Yeh cheezain aap ki CV / documents se related hain", "قدم 4 از 6 — یہ چیزیں آپ کی CV / دستاویزات سے متعلق ہیں", "الخطوة 4 من 6 — هذه الأشياء متعلقة بسيرتك الذاتية / مستنداتك"])}
          </h3>
          <StructuredText force className="mt-1 text-sm leading-relaxed text-[var(--dim)]" text={t([
              "Only official-source-verified options are shown, with source and checked date. No admission, visa or job is guaranteed, and there is no success percentage. Apply and pay yourself on the official website. Never pay an agent.",
              "Sirf official source se verified options dikhaye gaye hain, source aur checked date ke saath. Admission, visa ya job ki guarantee nahi, aur success percentage bhi nahi. Apply aur payment khud official website par karein. Agent ko paisay kabhi na dein.",
              "صرف سرکاری ذریعے سے تصدیق شدہ آپشنز دکھائے گئے ہیں، ذریعے اور چیک تاریخ کے ساتھ۔ داخلے، ویزا یا نوکری کی ضمانت نہیں، اور کامیابی کا فیصد بھی نہیں۔ اپلائی اور ادائیگی خود سرکاری ویب سائٹ پر کریں۔ ایجنٹ کو پیسے کبھی نہ دیں۔",
              "تُعرض فقط الخيارات الموثقة من مصدر رسمي، مع المصدر وتاريخ التحقق. لا ضمان لقبول أو تأشيرة أو وظيفة، ولا نسبة نجاح. قدّم وادفع بنفسك في الموقع الرسمي. لا تدفع لوكيل أبداً.",
            ])} />
          <p className="mt-3 rounded-2xl bg-[#15803d]/10 p-3.5 text-base font-semibold leading-relaxed">
            {t([
              `Related because your documents show: ${[p.education, p.field, p.trade, p.experience ? `${p.experience} years experience` : "", p.languageTest ? `${p.languageTest} ${p.languageScore}`.trim() : ""].filter(Boolean).join(" · ") || "details still missing — add education/field above and this list updates itself"}. Each option below says why it matches you and what is missing.`,
              `Related is liye hain kyunke aap ke documents mein hai: ${[p.education, p.field, p.trade, p.experience ? `${p.experience} saal tajurba` : "", p.languageTest ? `${p.languageTest} ${p.languageScore}`.trim() : ""].filter(Boolean).join(" · ") || "details abhi missing hain — oopar taleem/field likhein, yeh list khud update ho jayegi"}. Neeche har option batata hai ke woh aap se kyun match karta hai aur kya kami hai.`,
              `متعلق اس لیے ہیں کیونکہ آپ کی دستاویزات میں ہے: ${[p.education, p.field, p.trade].filter(Boolean).join(" · ") || "تفصیلات ابھی گم ہیں — اوپر تعلیم/فیلڈ لکھیں، یہ فہرست خود اپڈیٹ ہو جائے گی"}۔ نیچے ہر آپشن بتاتا ہے کہ وہ آپ سے کیوں ملتا ہے اور کیا کمی ہے۔`,
              `متعلقة لأن مستنداتك تُظهر: ${[p.education, p.field, p.trade].filter(Boolean).join(" · ") || "البيانات ما تزال ناقصة — أضف التعليم/المجال أعلاه وستتحدث هذه القائمة بنفسها"}. كل خيار أدناه يوضح لماذا يناسبك وما الناقص.`,
            ])}
          </p>
          <div className="mt-4 rounded-3xl border-2 border-[#a67c1f]/60 bg-[#a67c1f]/10 p-4 sm:p-5">
            <p className="text-base font-extrabold">
              {t(["Latest research for your CV / documents (official sources only)", "Aap ki CV / documents ke liye latest research (sirf official sources)", "آپ کی CV / دستاویزات کے لیے تازہ تحقیق (صرف سرکاری ذرائع)", "أحدث بحث لسيرتك الذاتية / مستنداتك (مصادر رسمية فقط)"])}
            </p>
            <StructuredText force className="mt-1 text-sm leading-relaxed text-[var(--dim)]" text={t([
                "Research starts automatically after scanning on official government/university/programme websites for your field, education and country. Only those words are searched — never your name, document or any number. Tap the button to research again.",
                "Scan ke baad research khud start ho jati hai — aap ki field, taleem aur mulk ke liye official government/university/programme websites par. Sirf yehi alfaz search honge — aap ka naam, document ya koi number kabhi nahi. Dobara research ke liye button dabayein.",
                "اسکین کے بعد تحقیق خود شروع ہو جاتی ہے — آپ کی فیلڈ، تعلیم اور ملک کے لیے سرکاری حکومتی/یونیورسٹی/پروگرام ویب سائٹس پر۔ صرف یہی الفاظ تلاش ہوں گے — آپ کا نام، دستاویز یا کوئی نمبر کبھی نہیں۔ دوبارہ تحقیق کے لیے بٹن دبائیں۔",
                "يبدأ البحث تلقائياً بعد المسح في مواقع حكومية/جامعية/برامج رسمية لمجالك وتعليمك وبلدك. تُبحث هذه الكلمات فقط — أبداً اسمك أو مستندك أو أي رقم. اضغط الزر للبحث مجدداً.",
              ])} />
            <button type="button" disabled={runResearch.isPending} onClick={() => runResearch.mutate()}
              className="mt-3 flex min-h-[60px] w-full items-center justify-center gap-2 rounded-2xl bg-[#1d4ed8] px-5 py-3.5 text-lg font-extrabold text-white disabled:opacity-50 dark:bg-[#d9b45c] dark:text-[#10222b]">
              <Search size={21} aria-hidden />
              {runResearch.isPending
                ? t(["Researching official sources…", "Official sources research ho rahe hain…", "سرکاری ذرائع تلاش ہو رہے ہیں…", "جارٍ البحث في المصادر الرسمية…"])
                : t(["Research latest related options", "Latest related options research karein", "تازہ متعلقہ آپشنز تلاش کریں", "ابحث عن أحدث الخيارات المتعلقة"])}
            </button>
            {researchMsg && <p role="alert" className="mt-3 rounded-2xl bg-[#b3261e]/10 p-3.5 font-semibold text-[var(--red)]">{researchMsg}</p>}
            {research && (
              <div className="mt-4">
                <p role="status" className="text-sm font-bold">
                  {t([
                    `Researched just now (${new Date(research.searchedAt).toLocaleString(localeForLang(lang))}) for: ${research.basedOn}. Official sources only — open each link and confirm deadline/fees there before applying.`,
                    `Abhi research ki (${new Date(research.searchedAt).toLocaleString(localeForLang(lang))}) is ke liye: ${research.basedOn}. Sirf official sources — har link khol kar deadline/fees wahin confirm karein, phir apply karein.`,
                    `ابھی تلاش کی (${new Date(research.searchedAt).toLocaleString(localeForLang(lang))}) اس کے لیے: ${research.basedOn}۔ صرف سرکاری ذرائع — ہر لنک کھول کر آخری تاریخ/فیس وہیں تصدیق کریں۔`,
                    `تم البحث الآن (${new Date(research.searchedAt).toLocaleString(localeForLang(lang))}) عن: ${research.basedOn}. مصادر رسمية فقط — افتح كل رابط وأكّد الموعد/الرسوم هناك قبل التقديم.`,
                  ])}
                </p>
                {research.results.length === 0 ? (
                  <p className="mt-2 rounded-2xl bg-[var(--surface)] p-3.5 font-semibold">
                    {t([
                      "No official result found in this research. We will not invent one — the verified related options below still apply, and daily official updates keep checking.",
                      "Is research mein koi official result nahi mila. Hum jhoota result nahi banayenge — neeche verified related options phir bhi hain, aur daily official updates check karte rehte hain.",
                      "اس تلاش میں کوئی سرکاری نتیجہ نہیں ملا۔ ہم جھوٹا نتیجہ نہیں بنائیں گے — نیچے تصدیق شدہ متعلقہ آپشنز پھر بھی ہیں۔",
                      "لا نتيجة رسمية في هذا البحث. لن نخترع واحدة — الخيارات المتعلقة الموثقة أدناه ما تزال سارية.",
                    ])}
                  </p>
                ) : (
                  <ul className="mt-3 space-y-3">
                    {research.results.map((r) => (
                      <li key={r.url} className="rounded-2xl bg-[var(--surface)] p-4">
                        <p className="font-extrabold">{r.title}</p>
                        <span className={`mt-1.5 inline-block ${eligibilityBadgeClass("check")}`}>{eligibilityBadge("check", t)}</span>
                        <StructuredText force className="mt-1 text-sm leading-relaxed text-[var(--dim)]" text={t(["Found by research — your eligibility for this exact programme/route is not confirmed here. Check marks/GPA, IELTS, subjects, funding and deadline on the official page before applying or paying.", "Research se mila — is exact programme/route ke liye aap ki eligibility yahan confirm nahi hai. Apply ya pay karne se pehle marks/GPA, IELTS, subjects, funding aur deadline official page par check karein.", "تحقیق سے ملا — اس درست پروگرام/راستے کے لیے آپ کی اہلیت یہاں تصدیق شدہ نہیں۔", "وجد بالبحث — أهليتك لهذا البرنامج/المسار الدقيق غير مؤكدة هنا."])} />
                        {r.snippet && <StructuredText text={r.snippet} className="mt-1.5 text-sm text-[var(--dim)]" />}
                        <DeadlineFeeBox facts={factsForOfficialUrl(r.url)} lang={lang} compact className="mt-2" />
                        <StepByStepLinks lang={lang} className="mt-2" steps={singleLinkStepLinks({ title: r.title, url: r.url, source: r.source ?? "", facts: factsForOfficialUrl(r.url) })} />
                        <a href={r.url} target="_blank" rel="noreferrer"
                          aria-label={`${t(["Open official site", "Official site kholein", "سرکاری ویب سائٹ کھولیں", "افتح الموقع الرسمي"])} ${domainOf(r.url)}`}
                          className="mt-2 flex min-h-[52px] items-center justify-center gap-2 rounded-2xl bg-[#15803d] px-4 py-3 text-center font-extrabold text-white">
                          <ExternalLink size={18} aria-hidden /> {domainOf(r.url)}
                        </a>
                        {r.source && <StructuredText text={r.source} heading={t(["Source", "Source", "ذریعہ", "المصدر"])} className="mt-2 text-xs text-[var(--dim)]" />}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>
          <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Opportunity type">
            {([
              ["all", ["All", "Sab", "سب", "الكل"] as Quad, Sparkles],
              ["study", ["Study", "Study", "اسٹڈی", "الدراسة"] as Quad, GraduationCap],
              ["work", ["Work", "Work", "ورک", "العمل"] as Quad, Briefcase],
              ["visit", ["Visit", "Visit", "وزٹ", "زيارة"] as Quad, Plane],
              ["hajj", ["Hajj & Umrah", "Hajj & Umrah", "حج و عمرہ", "الحج والعمرة"] as Quad, MoonStar],
            ] as const).map(([id, label, Icon]) => {
              const count = id === "all" ? opportunities.length : opportunities.filter((o) => o.door === id).length;
              return (
                <button key={id} type="button" aria-pressed={doorFilter === id}
                  onClick={() => setDoorFilter(id)}
                  className={`flex items-center gap-1.5 rounded-full border px-4 py-2.5 font-bold ${doorFilter === id ? "border-[#a67c1f] bg-[#a67c1f]/15" : "border-[var(--border)]"}`}>
                  <Icon size={16} aria-hidden /> {t(label)} ({count})
                </button>
              );
            })}
          </div>

          {undoSaved && (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[var(--surface2)] p-3.5" role="status">
              <p className="font-semibold">{t(["Opportunity removed from saved. Changed your mind?", "Opportunity saved se hat gayi. Irada badal gaya?", "موقع محفوظ سے ہٹ گیا۔ ارادہ بدل گیا؟", "أُزيلت الفرصة من المحفوظة. غيّرت رأيك؟"])}</p>
              <button type="button" onClick={() => { toggleSaved.mutate(undoSaved); setUndoSaved(null); }}
                className="flex min-h-[48px] items-center gap-2 rounded-2xl bg-[#1d4ed8] px-4 py-2.5 font-extrabold text-white dark:bg-[#d9b45c] dark:text-[#10222b]">
                <Undo2 size={18} aria-hidden /> {t(["Undo", "Wapas layein", "واپس لائیں", "تراجع"])}
              </button>
            </div>
          )}
          {visible.length === 0 ? (
            <StructuredText force className="mt-4 rounded-2xl bg-[var(--surface2)] p-4 font-semibold" text={t([
                "No eligible option to show for these details yet — options you are not eligible for are hidden, never shown as if you could apply. This is honest; we will not invent one. Check your education, field, marks/GPA and IELTS above, try “Any country”, or improve the missing piece first (IELTS, qualification, funds/home ties, employer offer). New verified options are added through daily updates.",
                "In details ke liye abhi dikhane ko koi eligible option nahi — jin options ke liye aap eligible nahi, woh chhupaye gaye hain, apply-able bana kar nahi dikhaye jatay. Yeh sach hai; hum jhoota option nahi banayenge. Oopar education, field, marks/GPA aur IELTS check karein, “Koi bhi mulk” try karein, ya pehle kami puri karein (IELTS, qualification, funds/home ties, employer offer). Naye verified options daily updates se aate hain.",
                "ان تفصیلات کے لیے ابھی کوئی تصدیق شدہ ملاپ نہیں ملا۔ یہ سچ ہے — ہم جھوٹا ملاپ نہیں بنائیں گے۔ ”کوئی بھی ملک“ آزمائیں، اوپر فیلڈ اور تعلیم چیک کریں، یا دوسرے دروازے دیکھیں۔",
                "لا مطابقة موثقة لهذه البيانات بعد. هذا صدق — لن نخترع واحدة. جرّب «أي بلد»، وتحقق من مجالك وتعليمك أعلاه، أو انظر في الأبواب الأخرى.",
              ])} />
          ) : (
            <div className="mt-4 space-y-4">
              {visible.map((o, idx) => {
                const docs = (ROUTES.find((r) => r.id === o.docsRoute)?.items.filter((i) => i.required) ?? [])
                  .map((i) => ({ id: i.id, en: i.en, ur: i.ur }));
                const ready = docs.filter((d) => props.readyTypes.includes(d.id));
                const missingDocs = docs.filter((d) => !props.readyTypes.includes(d.id));
                return (
                  <article key={o.key} className={`rounded-3xl border-2 p-4 sm:p-5 ${idx === 0 && o.eligibility === "yes" ? "border-[#15803d] bg-[#15803d]/5" : "border-[var(--border)]"}`}>
                    <div className="flex flex-wrap items-center gap-2">
                      {idx === 0 && o.eligibility === "yes" && (
                        <span className="flex items-center gap-1 rounded-full bg-[#15803d] px-3 py-1 text-xs font-extrabold text-white">
                          <Sparkles size={13} aria-hidden />
                          {t(["BEST SUITABLE FOR YOU", "AAP KE LIYE SAB SE SUITABLE", "آپ کے لیے سب سے موزوں", "الأكثر ملاءمة لك"])}
                        </span>
                      )}
                      <span className={eligibilityBadgeClass(o.eligibility)}>{eligibilityBadge(o.eligibility, t)}</span>
                      <span className="rounded-full bg-[#1d4ed8] px-3 py-1 text-xs font-extrabold text-white dark:bg-[#a67c1f] dark:text-[#0b1220]">
                        {o.door === "study" ? t(["STUDY", "STUDY", "اسٹڈی", "دراسة"]) : o.door === "work" ? t(["WORK", "WORK", "ورک", "عمل"]) : o.door === "visit" ? t(["VISIT", "VISIT", "وزٹ", "زيارة"]) : t(["HAJJ & UMRAH", "HAJJ & UMRAH", "حج و عمرہ", "الحج والعمرة"])}
                      </span>
                      {o.closest && (
                        <span className="rounded-full bg-[#9a6206]/15 px-3 py-1 text-xs font-extrabold text-[var(--amber)]">
                          {t(["Closest option to check — not a confirmed match", "Qareebi option check karein — confirmed match nahi", "قریبی آپشن چیک کریں — تصدیق شدہ ملاپ نہیں", "أقرب خيار للتحقق — ليست مطابقة مؤكدة"])}
                        </span>
                      )}
                    </div>
                    <h4 className="mt-2 text-lg font-extrabold">{o.title}</h4>
                    <ListingWarning warning={o.warning} className="mt-2 text-base" />
                    {o.why.length > 0 && (
                      <div className="mt-2">
                        <p className="text-sm font-extrabold text-[var(--teal)]">{t(["Why this matches you", "Yeh aap se kyun match karta hai", "یہ آپ سے کیوں ملتا ہے", "لماذا يناسبك هذا"])}</p>
                        <ul className="mt-1 list-disc space-y-1 pl-5 text-sm leading-relaxed">
                          {o.why.map((w) => <li key={w}>{w}</li>)}
                        </ul>
                      </div>
                    )}
                    {o.missing.length > 0 && (
                      <div className="mt-2">
                        <p className="text-sm font-extrabold text-[var(--amber)]">{t(["What is missing or must be fixed", "Kya kami hai ya theek karna hai", "کیا کمی ہے یا ٹھیک کرنا ہے", "ما الناقص أو يحتاج إصلاحاً"])}</p>
                        <ul className="mt-1 list-disc space-y-1 pl-5 text-sm leading-relaxed">
                          {o.missing.map((w) => <li key={w}>{w}</li>)}
                        </ul>
                      </div>
                    )}
                    <div className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
                      <p className="rounded-2xl bg-[var(--surface2)] p-3">
                        <Wallet size={16} className="mr-1.5 inline text-[var(--gold)]" aria-hidden />
                        <strong>{t(["Real cost: ", "Asal kharcha: ", "اصل لاگت: ", "التكلفة الحقيقية: "])}</strong>{o.cost}
                      </p>
                      <p className="rounded-2xl bg-[var(--surface2)] p-3">
                        <CalendarClock size={16} className="mr-1.5 inline text-[var(--gold)]" aria-hidden />
                        <strong>{t(["Last date: ", "Aakhri tareekh: ", "آخری تاریخ: ", "آخر موعد: "])}</strong>{o.lastDate}
                      </p>
                    </div>
                    <div className="mt-3 text-sm">
                      <p className="font-extrabold">{t(["Documents from your scanned file", "Aap ki scanned file se documents", "آپ کی اسکین فائل سے دستاویزات", "المستندات من ملفك الممسوح"])}</p>
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {ready.map((d) => (
                          <span key={d.id} className="rounded-full bg-[#15803d]/12 px-3 py-1.5 font-semibold text-[var(--teal)]">
                            ✓ {t([d.en, d.ur, d.en, d.en])}
                          </span>
                        ))}
                        {missingDocs.map((d) => (
                          <span key={d.id} className="rounded-full bg-[#b3261e]/10 px-3 py-1.5 font-semibold text-[var(--red)]">
                            ✕ {t([d.en, d.ur, d.en, d.en])}
                          </span>
                        ))}
                      </div>
                    </div>
                    <p className="mt-3 text-sm leading-relaxed">
                      <strong>{t(["Your next step: ", "Aap ka agla qadam: ", "آپ کا اگلا قدم: ", "خطوتك التالية: "])}</strong>{o.nextStep}
                    </p>
                    {idx === 0 ? (
                      <div className="mt-4 rounded-2xl bg-[var(--surface)] p-4">
                        <p className="text-base font-extrabold">{t(["Full step-by-step process", "Poora step-by-step process", "پورا قدم بہ قدم عمل", "العملية كاملة خطوة بخطوة"])}</p>
                        <ol className="mt-2 space-y-2.5">
                          {o.process.map((step, i) => (
                            <li key={i} className="flex gap-3 text-base leading-relaxed">
                              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#15803d] text-sm font-extrabold text-white">{i + 1}</span>
                              <span className="pt-0.5">{step}</span>
                            </li>
                          ))}
                        </ol>
                      </div>
                    ) : (
                      <details className="mt-3">
                        <summary className="flex min-h-[52px] cursor-pointer items-center rounded-2xl border-2 border-[var(--border)] px-4 py-3 text-base font-extrabold">
                          {t(["See full step-by-step process", "Poora step-by-step process dekhein", "پورا قدم بہ قدم عمل دیکھیں", "شاهد العملية كاملة خطوة بخطوة"])}
                        </summary>
                        <ol className="mt-3 space-y-2.5 px-1">
                          {o.process.map((step, i) => (
                            <li key={i} className="flex gap-3 text-base leading-relaxed">
                              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#1d4ed8] text-sm font-extrabold text-white dark:bg-[#a67c1f] dark:text-[#0b1220]">{i + 1}</span>
                              <span className="pt-0.5">{step}</span>
                            </li>
                          ))}
                        </ol>
                      </details>
                    )}
                    {(() => {
                      const isSaved = (props.data?.saved ?? []).some((x) => x.kind === o.door && x.refId === o.key);
                      return (
                        <button type="button" disabled={toggleSaved.isPending}
                          aria-label={`${isSaved ? t(["Remove from Favourites", "Favourites se hatayein", "محفوظ موقع ہٹائیں", "أزل الفرصة المحفوظة"]) : t(["Add to Favourites", "Favourites mein dalen", "پسندیدہ میں شامل کریں", "أضف إلى المفضلة"])}: ${o.title}`}
                          onClick={() => toggleSaved.mutate({ kind: o.door, refId: o.key, title: o.title })}
                          className={`mt-3 flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl border-2 px-4 py-3 font-extrabold disabled:opacity-50 ${isSaved ? "border-[#a67c1f] bg-[#a67c1f]/12" : "border-[var(--border)] bg-[var(--surface)]"}`}>
                          {isSaved ? <BookmarkCheck size={19} aria-hidden /> : <Bookmark size={19} aria-hidden />}
                          {isSaved
                            ? t(["In Favourites — tap to remove", "Favourites mein hai — hatane ke liye dabayein", "پسندیدہ میں ہے — ہٹانے کے لیے دبائیں", "في المفضلة — اضغط للإزالة"])
                            : t(["Add to Favourites", "Favourites mein dalen", "پسندیدہ میں شامل کریں", "أضف إلى المفضلة"])}
                        </button>
                      );
                    })()}
                    <DeadlineFeeBox facts={{ deadline: o.deadlineText, applicationFee: o.applicationFee }} lang={lang} compact className="mt-3" />
                    <StepByStepLinks lang={lang} className="mt-3" steps={singleLinkStepLinks({ title: o.title, url: o.url, source: o.source, facts: { deadline: o.deadlineText, applicationFee: o.applicationFee } })} />
                    <a href={o.url} target="_blank" rel="noreferrer"
                      aria-label={`${t(["Open official site", "Official site kholein", "سرکاری ویب سائٹ کھولیں", "افتح الموقع الرسمي"])} ${domainOf(o.url)}`}
                      className="mt-3 flex min-h-[56px] items-center justify-center gap-2 rounded-2xl bg-[#15803d] px-5 py-3.5 text-center font-extrabold text-white">
                      <ExternalLink size={19} aria-hidden />
                      {t(["Apply yourself on the official site", "Official site par khud apply karein", "سرکاری ویب سائٹ پر خود اپلائی کریں", "قدّم بنفسك في الموقع الرسمي"])}: {domainOf(o.url)}
                    </a>
                    <p className="mt-2 text-xs text-[var(--dim)]">
                      {t(["Source", "Source", "ذریعہ", "المصدر"])}: {o.source} · {t(["Checked", "Checked", "چیک کیا گیا", "تم التحقق"])}: {o.checked}
                    </p>
                  </article>
                );
              })}
            </div>
          )}
          {props.onOpenReport && (
            <div className="mt-5 rounded-3xl bg-[#1d4ed8] p-4 text-white sm:p-5">
              <p className="text-lg font-extrabold">
                {t(["Step 5 — Your Personal Report (A to Z)", "Step 5 — Aap ki Personal Report (A to Z)", "قدم 5 — آپ کی ذاتی رپورٹ (A to Z)", "الخطوة 5 — تقريرك الشخصي (من الألف إلى الياء)"])}
              </p>
              <StructuredText force className="mt-1 text-base leading-relaxed text-white/85" text={t(["One professional report with your best choices, expense, funding, IELTS bands, documents and process — download it and keep it. Only your preferences (education, field, marks) are saved for the report; your name, date of birth and document numbers are not saved.",
                    "Ek professional report aap ki best choices, kharcha, funding, IELTS bands, documents aur process ke saath — download karke rakh lein. Report ke liye sirf aap ki preferences (taleem, field, marks) save hoti hain; naam, date of birth aur document numbers save nahi hotay.",
                    "ایک پیشہ ورانہ رپورٹ آپ کی بہترین چوائسز، خرچہ، فنڈنگ، IELTS بینڈز، دستاویزات اور عمل کے ساتھ — ڈاؤن لوڈ کرکے رکھ لیں۔ رپورٹ کے لیے صرف آپ کی ترجیحات (تعلیم، فیلڈ، نمبر) محفوظ ہوتی ہیں؛ نام، تاریخ پیدائش اور دستاویز نمبر محفوظ نہیں ہوتے۔",
                    "تقرير احترافي واحد مع أفضل خياراتك والمصاريف والتمويل ودرجات IELTS والمستندات والعملية — نزّله واحتفظ به. تُحفظ تفضيلاتك فقط (التعليم، المجال، الدرجات) للتقرير؛ لا يُحفظ اسمك أو تاريخ ميلادك أو أرقام مستنداتك."])} />
              <button type="button" disabled={savePrefs.isPending}
                onClick={() => savePrefs.mutate(undefined, { onSuccess: () => props.onOpenReport?.() })}
                className="mt-3 flex min-h-[60px] w-full items-center justify-center gap-2 rounded-2xl bg-[#d9b45c] px-5 py-3.5 text-lg font-extrabold text-[#1d4ed8] disabled:opacity-50">
                <Sparkles size={21} aria-hidden />
                {savePrefs.isPending
                  ? t(["Preparing…", "Tayyar ho raha hai…", "تیار ہو رہا ہے…", "جارٍ التحضير…"])
                  : t(["Make my Personal Report →", "Meri Personal Report banayein →", "میری ذاتی رپورٹ بنائیں →", "أنشئ تقريري الشخصي ←"])}
              </button>
            </div>
          )}
        </section>
      {/* ---- Copy-ready summary + save choices ---- */}
      <section className={card} aria-label="Copy your details">
        <h3 className="flex items-center gap-2 text-lg font-extrabold">
          <ClipboardCopy className="text-[var(--gold)]" aria-hidden />
          {t(["Your details — copy for the official portal", "Aap ki details — official portal ke liye copy karein", "آپ کی تفصیلات — سرکاری پورٹل کے لیے کاپی کریں", "بياناتك — انسخها للبوابة الرسمية"])}
        </h3>
        <StructuredText force className="mt-1 text-sm leading-relaxed text-[var(--dim)]" text={t([
            "Use this to fill the official form yourself, field by field. Check every detail against your original documents before submitting — the official application is yours. Passport and national ID numbers are never written here; type those yourself from your documents.",
            "Is se official form khud field by field bharein. Submit karne se pehle har detail asli documents se check karein — official application aap ki hai. Passport aur national ID number yahan kabhi nahi likhe jate; woh documents se khud type karein.",
            "اس سے سرکاری فارم خود فیلڈ بہ فیلڈ بھریں۔ جمع کرانے سے پہلے ہر تفصیل اصل دستاویزات سے چیک کریں — سرکاری درخواست آپ کی ہے۔ پاسپورٹ اور شناختی کارڈ نمبر یہاں کبھی نہیں لکھے جاتے؛ وہ دستاویزات سے خود لکھیں۔",
            "استخدم هذا لملء النموذج الرسمي بنفسك، حقلاً بحقل. تحقق من كل تفصيل مقابل مستنداتك الأصلية قبل الإرسال — الطلب الرسمي طلبك. أرقام الجواز والهوية لا تُكتب هنا أبداً؛ اكتبها بنفسك من مستنداتك.",
          ])} />
        <textarea aria-label={t(["Your details summary", "Aap ki details summary", "آپ کی تفصیلات خلاصہ", "ملخص بياناتك"])}
          readOnly rows={12} className={`${inputCls} mt-3 font-mono text-sm`} value={summary} />
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          <button type="button" className={btnGold} onClick={() => void copySummary()}>
            <span className="flex items-center justify-center gap-2"><ClipboardCopy size={18} aria-hidden /> {t(["Copy my details", "Meri details copy karein", "میری تفصیلات کاپی کریں", "انسخ بياناتي"])}</span>
          </button>
          <button type="button" className={btnGhost} disabled={savePrefs.isPending} onClick={() => savePrefs.mutate()}>
            {savePrefs.isPending
              ? t(["Saving…", "Save ho raha hai…", "محفوظ ہو رہا ہے…", "جارٍ الحفظ…"])
              : t(["Save preferences on this device (no name / numbers)", "Preferences is device par save karein (naam / number nahi)", "ترجیحات اس ڈیوائس پر محفوظ کریں (نام / نمبر نہیں)", "احفظ التفضيلات على هذا الجهاز (بدون اسم / أرقام)"])}
          </button>
        </div>
        {copyMsg && <p role="status" className="mt-3 rounded-2xl bg-[#15803d]/10 p-3.5 font-semibold text-[var(--teal)]">{copyMsg}</p>}
        {saveMsg && <p role="status" className="mt-3 rounded-2xl bg-[var(--surface2)] p-3.5 font-semibold">{saveMsg}</p>}
        <p className="mt-3 flex items-start gap-2 text-sm leading-relaxed text-[var(--dim)]">
          <ShieldCheck size={18} className="mt-0.5 shrink-0 text-[var(--teal)]" aria-hidden />
          <span>
            {t([
              "Want to keep these details? Copy them into your PIN-encrypted Private Vault — that is the only place we can keep them safely. Otherwise they disappear when you close this page.",
              "Yeh details rakhna chahte hain? Inhein apne PIN-encrypted Private Vault mein copy kar dein — yahi ek mehfooz jagah hai. Warna page band karte hi yeh khatam ho jayengi.",
              "یہ تفصیلات رکھنا چاہتے ہیں؟ انہیں اپنے PIN-encrypted Private Vault میں کاپی کر دیں — یہی ایک محفوظ جگہ ہے۔ ورنہ صفحہ بند کرتے ہی یہ ختم ہو جائیں گی۔",
              "تريد الاحتفاظ بهذه البيانات؟ انسخها إلى خزنتك الخاصة المشفرة بـ PIN — هذا هو المكان الآمن الوحيد. وإلا تختفي عند إغلاق الصفحة.",
            ])}{" "}
            <button type="button" onClick={props.onOpenPrivacy} className="font-extrabold text-[var(--teal)] underline underline-offset-2">
              {t(["Open Private Vault", "Private Vault kholein", "Private Vault کھولیں", "افتح الخزنة الخاصة"])}
            </button>
          </span>
        </p>
      </section>
        </>
      )}
    </div>
  );
}

/* ---------------- matching (verified catalogue only) ---------------- */

function buildOpportunities(p: Profile, t: (q: Quad) => string, lang: Lang, ctx?: GlobalContext): Opportunity[] {
  const out: Opportunity[] = [];
  const marks = Number(p.marks);
  const passportDays = p.passportExpiry
    ? Math.ceil((new Date(`${p.passportExpiry}T00:00:00`).getTime() - Date.now()) / 86400000)
    : null;
  const passportGap = passportDays === null
    ? t(["Passport expiry is not confirmed. Most routes need a passport valid 6+ months.", "Passport expiry confirm nahi hai. Zyada tar routes mein passport 6+ mahinay valid chahiye.", "پاسپورٹ ختم تاریخ کی تصدیق نہیں۔ زیادہ تر راستوں میں پاسپورٹ 6+ مہینے کارآمد چاہیے۔", "لم يُؤكد انتهاء الجواز. معظم المسارات تحتاج جوازاً صالحاً 6+ أشهر."])
    : passportDays < 0
      ? t(["Your passport has expired. Renew it first — nothing can move without it.", "Aap ka passport expire ho chuka hai. Pehle renew karein — is ke baghair kuch nahi hoga.", "آپ کا پاسپورٹ ختم ہو چکا ہے۔ پہلے تجدید کریں — اس کے بغیر کچھ نہیں ہوگا۔", "انتهى جوازك. جدّده أولاً — لا شيء يتحرك بدونه."])
      : passportDays < 180
        ? t([`Your passport expires in ${passportDays} days. Renew it now — most routes need 6+ months validity.`, `Aap ka passport ${passportDays} din mein expire hoga. Abhi renew karein — zyada tar routes mein 6+ mahinay validity chahiye.`, `آپ کا پاسپورٹ ${passportDays} دن میں ختم ہوگا۔ ابھی تجدید کریں — زیادہ تر راستوں میں 6+ مہینے کارآمد چاہیے۔`, `ينتهي جوازك خلال ${passportDays} يوماً. جدّده الآن — معظم المسارات تحتاج صلاحية 6+ أشهر.`])
        : "";

  const finalSteps = [
    t(["Build your file here in Step 5 (documents stay on your phone), and make your Personal Report.",
       "Step 5 mein yahin apni file banayein (documents phone par rehte hain), aur Personal Report banayein.",
       "قدم 5 میں یہیں اپنی فائل بنائیں (دستاویزات فون پر رہتی ہیں)، اور ذاتی رپورٹ بنائیں۔",
       "ابنِ ملفك هنا في الخطوة 5 (المستندات تبقى على هاتفك)، وأنشئ تقريرك الشخصي."]),
    t(["Apply and pay yourself only on the official website below. Never pay an agent. Keep every receipt safe.",
       "Apply aur payment sirf neeche di gayi official website par khud karein. Agent ko paisay kabhi na dein. Har receipt mehfooz rakhein.",
       "اپلائی اور ادائیگی صرف نیچے دی گئی سرکاری ویب سائٹ پر خود کریں۔ ایجنٹ کو پیسے کبھی نہ دیں۔ ہر رسید محفوظ رکھیں۔",
       "قدّم وادفع بنفسك فقط في الموقع الرسمي أدناه. لا تدفع لوكيل أبداً. احتفظ بكل إيصال بأمان."]),
  ];

  /* Eligibility answers from the scanned/confirmed profile only.
     Exact marks/CGPA become the same bands the Guide uses; another
     English test is never converted into an IELTS band. Unknown
     facts stay unknown and produce "Check official page". */
  const cleanAnswers = (a: Record<string, string>) =>
    Object.fromEntries(Object.entries(a).filter(([, v]) => v));
  const marksBand = p.marks && marks >= 0 && marks <= 100
    ? marks >= 90 ? "m90" : marks >= 80 ? "m80" : marks >= 70 ? "m70"
      : marks >= 60 ? "m60" : marks >= 50 ? "m50" : "m40" : "";
  const cgpaNum = Number(p.cgpa);
  const gpaBand = p.cgpa && cgpaNum > 0 && cgpaNum <= 4
    ? cgpaNum >= 3.5 ? "g35" : cgpaNum >= 3 ? "g30" : cgpaNum >= 2.5 ? "g25" : "g20" : "";
  const langNum = Number(p.languageScore);
  const ieltsBand = p.languageTest === "IELTS" && langNum > 0
    ? langNum >= 7.5 ? "b75" : langNum >= 7 ? "b70" : langNum >= 6.5 ? "b65"
      : langNum >= 6 ? "b60" : langNum >= 5.5 ? "b55" : "b50" : "";
  const qualByEducation: Record<string, string> = {
    Matric: "matric", "FSc / Intermediate": "fsc", "Diploma (DAE)": "diploma",
    Bachelor: "bs", Master: "ms", PhD: "phd",
  };
  const desiredLevel = p.education === "Matric" ? "foundation"
    : p.education === "FSc / Intermediate" || p.education === "Diploma (DAE)" ? "bachelor"
    : p.education === "Bachelor" ? "master"
    : p.education === "Master" || p.education === "PhD" ? "phd" : "";
  const studyAnswers = cleanAnswers({
    qual: qualByEducation[p.education] ?? "",
    level: desiredLevel,
    marks: marksBand,
    gpa: gpaBand,
    ieltsDone: p.languageTest === "IELTS" ? "yes" : p.languageTest ? "other" : "",
    ieltsBand,
  });
  const workAnswers = cleanAnswers({
    jobQual: p.education === "Bachelor" || p.education === "Master" || p.education === "PhD" ? "degree"
      : p.education === "Diploma (DAE)" ? "diploma"
      : p.education === "FSc / Intermediate" ? "fsc"
      : p.education === "Matric" ? "matric" : "",
    experience: p.experience ? (Number(p.experience) >= 3 ? "much" : Number(p.experience) > 0 ? "some" : "none") : "",
    trade: p.trade,
    jobLanguage: p.languageScore ? "good" : "",
  });
  const capCheck = (v: { state: EligibilityState; notes: string[] }, note: string) => ({
    state: v.state === "yes" ? "check" as const : v.state,
    notes: [...new Set([...v.notes, note])],
  });
  const mergeVerdict = (why: string[], missing: string[], v: { state: EligibilityState; notes: string[] }) => ({
    why: [...new Set(v.state === "yes" ? [...v.notes, ...why] : why)],
    missing: [...new Set(v.state === "check" ? [...v.notes, ...missing] : missing)],
  });

  /* Study */
  const nextLevel = desiredLevel === "foundation" ? "Foundation / Diploma"
    : desiredLevel ? desiredLevel[0]!.toUpperCase() + desiredLevel.slice(1) : "next";
  const nationality = ctx?.nationality || p.nationality;
  const studyScored = STUDY
    .filter((s) => s.id !== "maeci-italy" && (!s.status || s.status === "open") && !isFullyExpired(s))
    .filter((s) => nationality === "Pakistan" || !isPakistanOnlyText(`${s.title} ${s.eligibility}`))
    .filter((s) => studyCountryInScope(s.country, p.country))
    .filter((s) => !p.field || listingFieldTier(s, p.field) !== "none" || s.subjects.includes("All subjects"))
    .filter((s) => p.budget !== "scholarship" || s.scholarship)
    .filter((s) => !desiredLevel || listingMatchesLevel(s, desiredLevel) || /\ball\b/i.test(s.level))
    .map((s) => {
      let score = 0;
      const why: string[] = [];
      const missing: string[] = [];
      if (p.field && verifiedFields(s).includes(p.field)) {
        score += 5;
        why.push(t([`Your field (${p.field}) is verified available here on the official programme finder.`, `Aap ki field (${p.field}) yahan official programme finder par verified mojood hai.`, `آپ کی فیلڈ (${p.field}) یہاں سرکاری پروگرام فائنڈر پر تصدیق شدہ موجود ہے۔`, `مجالك (${p.field}) متوفر هنا وموثق في مكتشف البرامج الرسمي.`]));
      } else if (p.field && listingFieldTier(s, p.field) === "related") {
        score += 3;
        why.push(t([`Related course in your same field: your exact field (${p.field}) is not verified here, but a related course from the same field family is — a real same-field option if going abroad in your field matters most. Confirm the exact programme officially.`, `Aap ki usi field ka related course: exact field (${p.field}) yahan verified nahi, lekin usi field family ka related course verified hai — apni field mein bahir jana ahem ho to yeh asal same-field option hai. Exact programme officially confirm karein.`, "آپ کی اسی فیلڈ کا متعلقہ کورس: درست فیلڈ یہاں تصدیق شدہ نہیں، لیکن اسی فیلڈ خاندان کا متعلقہ کورس تصدیق شدہ ہے۔ درست پروگرام سرکاری طور پر تصدیق کریں۔", "برنامج مرتبط في مجالك نفسه: مجالك الدقيق غير موثق هنا، لكن برنامجاً مرتبطاً من عائلة المجال نفسها موثق. أكّد البرنامج الدقيق رسمياً."]));
      } else if (p.field && s.subjects.includes("All subjects")) {
        score += 1;
      }
      if ((desiredLevel && listingMatchesLevel(s, desiredLevel)) || /\ball\b/i.test(s.level)) {
        score += 3;
        why.push(t([`It is for ${nextLevel} level — the next step after your ${p.education || "current"} education.`, `Yeh ${nextLevel} level ke liye hai — aap ki ${p.education || "maujooda"} taleem ke baad agla qadam.`, `یہ ${nextLevel} لیول کے لیے ہے — آپ کی ${p.education || "موجودہ"} تعلیم کے بعد اگلا قدم۔`, `هذا لمستوى ${nextLevel} — الخطوة التالية بعد تعليمك ${p.education || "الحالي"}.`]));
      }
      if (p.budget === "scholarship" && s.scholarship) {
        score += 3;
        why.push(t(["It is a scholarship, so fees can be covered. Applying is free or low cost.", "Yeh scholarship hai, fees cover ho sakti hai. Apply free ya kam kharchay mein hai.", "یہ اسکالرشپ ہے، فیس پوری ہو سکتی ہے۔ اپلائی مفت یا کم خرچے میں ہے۔", "هذه منحة، فقد تُغطى الرسوم. التقديم مجاني أو منخفض التكلفة."]));
      }
      if (p.budget === "own" && !s.scholarship) score += 3;
      if (p.budget === "both") score += 1;
      if (p.country !== "any" && s.country === p.country) {
        score += 4;
        why.push(t([`It is in ${s.country} — your preferred country.`, `Yeh ${s.country} mein hai — aap ka pasandeeda mulk.`, `یہ ${s.country} میں ہے — آپ کا پسندیدہ ملک۔`, `هذا في ${s.country} — بلدك المفضل.`]));
      }
      if (s.minMarks !== null) {
        if (p.marks && marks >= s.minMarks) {
          score += 2;
          why.push(t([`Your marks (${marks}%) meet the ${s.minMarks}% minimum.`, `Aap ke marks (${marks}%) ${s.minMarks}% minimum par poora utarte hain.`, `آپ کے نمبر (${marks}٪) ${s.minMarks}٪ کم از کم پر پورے اترتے ہیں۔`, `درجاتك (${marks}٪) تستوفي الحد الأدنى ${s.minMarks}٪.`]));
        } else {
          missing.push(t([`Needs about ${s.minMarks}% marks${p.marks ? ` — your documents show ${marks}%` : " — add your marks above"}.`, `Takreeban ${s.minMarks}% marks chahiye${p.marks ? ` — aap ke documents mein ${marks}% hain` : " — oopar marks likhein"}.`, `تقریباً ${s.minMarks}٪ نمبر چاہئیں${p.marks ? ` — آپ کی دستاویزات میں ${marks}٪ ہیں` : " — اوپر نمبر لکھیں"}۔`, `يحتاج نحو ${s.minMarks}٪${p.marks ? ` — مستنداتك تُظهر ${marks}٪` : " — أضف درجاتك أعلاه"}.`]));
        }
      }
      if (s.ielts === "Required" && !p.languageScore) {
        missing.push(t(["English test (IELTS or similar) is required. Book and prepare early.", "English test (IELTS waghera) lazmi hai. Jald book karke tayyari karein.", "انگریزی ٹیسٹ (IELTS وغیرہ) لازم ہے۔ جلد بک کرکے تیاری کریں۔", "اختبار الإنجليزية (IELTS أو مشابه) مطلوب. احجز واستعد مبكراً."]));
      }
      if (s.ielts === "Required" && p.languageScore) {
        why.push(t([`You already have a language score (${p.languageTest} ${p.languageScore}). Confirm the exact band this programme needs.`, `Aap ke paas language score hai (${p.languageTest} ${p.languageScore}). Is programme ka exact band confirm karein.`, `آپ کے پاس زبان اسکور ہے (${p.languageTest} ${p.languageScore})۔ اس پروگرام کا درست بینڈ تصدیق کریں۔`, `لديك درجة لغة (${p.languageTest} ${p.languageScore}). أكّد الدرجة الدقيقة لهذا البرنامج.`]));
      }
      if (s.scholarship) missing.push(t(["Scholarship is competitive and never guaranteed. Apply to 2–3 options.", "Scholarship mein muqabla hota hai, guarantee kabhi nahi. 2–3 options mein apply karein.", "اسکالرشپ میں مقابلہ ہوتا ہے، ضمانت کبھی نہیں۔ 2–3 آپشنز میں اپلائی کریں۔", "المنحة تنافسية وغير مضمونة أبداً. قدّم لخيارين أو ثلاثة."]));
      if (passportGap) missing.push(passportGap);
      const d = effectiveDaysLeft(s);
      if (d !== null && d >= 0 && d <= 45) missing.push(t([`Only ${d} days left. Start today.`, `Sirf ${d} din baqi hain. Aaj hi shuru karein.`, `صرف ${d} دن باقی ہیں۔ آج ہی شروع کریں۔`, `تبقّى ${d} يوماً فقط. ابدأ اليوم.`]));
      let verdict = studyEligibility(s, studyAnswers, t, { preferences: true, nationality });
      if (p.field && !verifiedFields(s).includes(p.field)) {
        const related = listingFieldTier(s, p.field) === "related";
        verdict = capCheck(verdict, related
          ? t([`Related same-field route: your exact field (${p.field}) is not verified on this route, a related course in the same field family is — confirm your exact programme on the official page.`, `Related same-field route: aap ki exact field (${p.field}) is route par verified nahi, usi field family ka related course verified hai — official page par apna exact programme confirm karein.`, "متعلقہ ہم فیلڈ راستہ: آپ کی درست فیلڈ اس راستے پر تصدیق شدہ نہیں، اسی فیلڈ خاندان کا متعلقہ کورس تصدیق شدہ ہے — سرکاری صفحے پر درست پروگرام تصدیق کریں۔", "مسار مرتبط في المجال نفسه: مجالك الدقيق غير موثق في هذا المسار، وبرنامج مرتبط من عائلة المجال نفسها موثق — أكّد برنامجك الدقيق في الصفحة الرسمية."])
          : t([`Your exact field (${p.field}) is not verified on this route — it is an all-subjects route, so confirm your programme on the official page.`, `Aap ki exact field (${p.field}) is route par verified nahi — yeh all-subjects route hai, official page par apna programme confirm karein.`, "آپ کی درست فیلڈ اس راستے پر تصدیق شدہ نہیں — سرکاری صفحے پر پروگرام تصدیق کریں۔", "مجالك الدقيق غير موثق في هذا المسار — أكّد برنامجك في الصفحة الرسمية."]));
      }
      if (desiredLevel === "bachelor" && (studyAnswers.qual === "fsc" || studyAnswers.qual === "diploma")) {
        verdict = capCheck(verdict, t(["Your FSc subjects are not in the scanned details — medical/engineering/computer programmes check subjects, so confirm yours on the official programme page.", "Aap ke FSc subjects scanned details mein nahi hain — medical/engineering/computer programmes subjects check karte hain, official programme page par apne subjects confirm karein.", "آپ کے ایف ایس سی مضامین اسکین تفصیلات میں نہیں — سرکاری پروگرام صفحے پر تصدیق کریں۔", "مواد FSc ليست في البيانات الممسوحة — أكّدها في صفحة البرنامج الرسمية."]));
      }
      if (passportDays !== null && passportDays < 180) {
        verdict = capCheck(verdict, passportGap);
      }
      return { s, score, why, missing, verdict };
    })
    .filter((x) => x.verdict.state !== "no")
    .sort((a, b) => a.verdict.state === b.verdict.state
      ? b.score - a.score : a.verdict.state === "yes" ? -1 : 1);
  const studyPick = studyScored.filter((x) => x.score >= 5).slice(0, 4);
  for (const { s, why, missing, verdict } of studyPick) {
    const merged = mergeVerdict(why, missing, verdict);
    out.push({
      key: `study-${s.id}`, door: "study", closest: false, eligibility: verdict.state, deadlineText: studyDeadlineFee(s).deadline, applicationFee: studyDeadlineFee(s).applicationFee,
      title: `${displayTitle(s)} — ${s.country}`,
      why: merged.why, missing: merged.missing,
      cost: `${studyApplicationFeeText(s).startsWith("FREE") ? t(["Applying is free. ", "Apply free hai. ", "اپلائی مفت ہے۔ ", "التقديم مجاني. "]) : ""}${firstSentence(s.funding)} ${t(["Other real costs (documents, test, travel) are separate — confirm the full cost on the official call before applying.", "Baqi asal kharchay (documents, test, safar) alag hain — apply se pehle official call par kul kharcha confirm karein.", "باقی اصل اخراجات (دستاویزات، ٹیسٹ، سفر) الگ ہیں — اپلائی سے پہلے سرکاری کال پر کل لاگت تصدیق کریں۔", "التكاليف الحقيقية الأخرى (مستندات، اختبار، سفر) منفصلة — أكّد التكلفة الكاملة في الإعلان الرسمي قبل التقديم."])}`,
      lastDate: s.deadline
        ? `${fmtDate(effectiveDeadline(s) ?? s.deadline, localeForLang(lang))}. ${firstSentence(displayDeadlineNote(s))}`
        : `Deadline not confirmed — check official page. ${firstSentence(displayDeadlineNote(s))}`,
      nextStep: s.steps[0] ?? t(["Open the official site below.", "Neeche official site kholein.", "نیچے سرکاری ویب سائٹ کھولیں۔", "افتح الموقع الرسمي أدناه."]),
      process: [...s.steps, ...finalSteps],
      url: s.url, source: s.source, checked: s.fieldChecked ?? s.lastChecked, warning: displayWarning(s),
      docsRoute: "study",
    });
  }

  /* Work */
  const workScored = JOB_CHANNELS
    .filter((j) => nationality === "Pakistan" || !/^(beoe|oec)-/i.test(j.id))
    .filter((j) => p.country === "any" || j.countries.includes(p.country))
    .map((j) => {
    let score = 0;
    const why: string[] = [];
    const missing: string[] = [];
    if (p.trade && j.trades.includes(p.trade)) {
      score += 5;
      why.push(t([`Your trade (${p.trade}) is listed in this official channel.`, `Aap ka hunar (${p.trade}) is official channel mein listed hai.`, `آپ کا ہنر (${p.trade}) اس سرکاری چینل میں درج ہے۔`, `مهنتك (${p.trade}) مدرجة في هذه القناة الرسمية.`]));
    }
    if (j.trades.includes("All trades")) score += 1;
    if (p.country !== "any" && j.countries.includes(p.country)) {
      score += 3;
      why.push(t([`It covers ${p.country} — your preferred country.`, `Yeh ${p.country} ko cover karta hai — aap ka pasandeeda mulk.`, `یہ ${p.country} کو شامل کرتا ہے — آپ کا پسندیدہ ملک۔`, `يغطي ${p.country} — بلدك المفضل.`]));
    }
    if (p.experience && Number(p.experience) >= 2) {
      score += 1;
      why.push(t([`Your ${p.experience} years of experience help here. Keep experience letters ready.`, `Aap ka ${p.experience} saal ka tajurba yahan madad karega. Experience letters tayyar rakhein.`, `آپ کا ${p.experience} سال کا تجربہ یہاں مدد کرے گا۔ تجربہ خطوط تیار رکھیں۔`, `خبرتك ${p.experience} سنوات تساعد هنا. جهّز خطابات الخبرة.`]));
    }
    if (!p.experience || Number(p.experience) === 0) {
      missing.push(t(["No experience confirmed. Some jobs need experience — check each listing, and never buy fake experience papers.", "Tajurba confirm nahi hai. Kuch jobs mein tajurba chahiye — har listing check karein, aur jhoote experience papers kabhi na khareedein.", "تجربے کی تصدیق نہیں۔ کچھ نوکریوں میں تجربہ چاہیے — ہر فہرست چیک کریں، اور جھوٹے تجربہ کاغذات کبھی نہ خریدیں۔", "لا خبرة مؤكدة. بعض الوظائف تحتاج خبرة — تحقق من كل إعلان، ولا تشترِ أوراق خبرة مزورة أبداً."]));
    }
    missing.push(firstSentence(j.scamCheck));
    if (passportGap) missing.push(passportGap);
    let verdict = workEligibility(j, workAnswers, t,
      p.trade ? { wantedTrades: [p.trade] } : undefined);
    if (p.trade && j.trades.includes("All trades") && !j.trades.includes(p.trade)) {
      verdict = capCheck(verdict, t([`General channel — the exact job advert must list your trade (${p.trade}) and qualification. Check it before applying.`, `General channel hai — exact job advert mein aap ka hunar (${p.trade}) aur qualification hona chahiye. Apply se pehle check karein.`, "عمومی چینل ہے — درست نوکری اشتہار میں آپ کا ہنر اور تعلیم ہونا چاہیے۔", "قناة عامة — يجب أن يذكر إعلان الوظيفة الدقيق مهنتك ومؤهلك."]));
    }
    if (passportDays !== null && passportDays < 180) verdict = capCheck(verdict, passportGap);
    return { j, score, why, missing, verdict };
  })
    .filter((x) => x.verdict.state !== "no")
    .sort((a, b) => a.verdict.state === b.verdict.state
      ? b.score - a.score : a.verdict.state === "yes" ? -1 : 1);
  const workPick = workScored
    .filter((x) => x.score >= 3 || (!!p.trade && x.j.trades.includes(p.trade)))
    .slice(0, 3);
  for (const { j, why, missing, verdict } of workPick) {
    const merged = mergeVerdict(why, missing, verdict);
    out.push({
      key: `work-${j.id}`, door: "work", closest: false, eligibility: verdict.state, deadlineText: jobDeadlineFee(j).deadline, applicationFee: jobDeadlineFee(j).applicationFee,
      title: j.title, why: merged.why, missing: merged.missing,
      cost: `${t(["Never pay anyone for a job. ", "Job ke liye kisi ko paisay kabhi na dein. ", "نوکری کے لیے کسی کو پیسے کبھی نہ دیں۔ ", "لا تدفع لأحد مقابل وظيفة أبداً. "])}${firstSentence(j.salaryNote)}`,
      lastDate: j.timelineLabel && j.deadlineNote ? j.deadlineNote
        : t(["Jobs change every day. Check the official list today.", "Jobs roz badalti hain. Aaj hi official list check karein.", "نوکریاں روز بدلتی ہیں۔ آج ہی سرکاری فہرست چیک کریں۔", "الوظائف تتغير كل يوم. تحقق من القائمة الرسمية اليوم."]),
      nextStep: j.how[0] ?? t(["Open the official site below.", "Neeche official site kholein.", "نیچے سرکاری ویب سائٹ کھولیں۔", "افتح الموقع الرسمي أدناه."]),
      process: [...j.how, ...finalSteps],
      url: j.url, source: j.source, checked: j.lastChecked,
      docsRoute: "work",
    });
  }

  /* Visit — funds/ties/history come from the saved Guide answers;
     without them this is "check official page", never eligible. */
  const visitVerdict = visitEligibility(loadEligibilityAnswers("visit") ?? {}, t);
  const visitGuides = visitVerdict.state === "no" ? []
    : (p.country !== "any" ? GUIDES.filter((g) => g.destination === p.country) : GUIDES.slice(0, 3)).slice(0, 3);
  for (const g of visitGuides) {
    const first = g.links[0];
    out.push({
      key: `visit-${g.destination}`, door: "visit", closest: false, eligibility: visitVerdict.state, deadlineText: guideDeadlineFee(g).deadline, applicationFee: guideDeadlineFee(g).applicationFee,
      title: `${g.destination} — ${t(["Visit visa", "Visit visa", "وزٹ ویزا", "تأشيرة زيارة"])}`,
      why: [...(visitVerdict.state === "yes" ? visitVerdict.notes : []), t(["Official authority and official apply link with full domain.", "Official authority aur official apply link full domain ke saath.", "سرکاری اتھارٹی اور سرکاری اپلائی لنک مکمل ڈومین کے ساتھ۔", "الجهة الرسمية ورابط التقديم الرسمي مع النطاق الكامل."])],
      missing: [...(visitVerdict.state === "check" ? visitVerdict.notes : []), t(["A visit visa does not allow work. Never pay for a guaranteed visa, fake booking or fake bank statement.", "Visit visa par kaam allowed nahi. Guaranteed visa, jaali booking ya jaali bank statement ke paisay kabhi na dein.", "وزٹ ویزا پر کام کی اجازت نہیں۔ گارنٹی شدہ ویزا، جعلی بکنگ یا جعلی بینک اسٹیٹمنٹ کے پیسے کبھی نہ دیں۔", "تأشيرة الزيارة لا تسمح بالعمل. لا تدفع أبداً مقابل تأشيرة مضمونة أو حجز مزور أو كشف حساب مزور."]), ...(passportGap ? [passportGap] : [])],
      cost: g.feeNote,
      lastDate: g.timeNote,
      nextStep: g.whereApply,
      process: [
        t(["Read the official visit rules and document list on the official site below.", "Neeche official site par visit rules aur documents list parhein.", "نیچے سرکاری ویب سائٹ پر وزٹ قواعد اور دستاویزات فہرست پڑھیں۔", "اقرأ قواعد الزيارة وقائمة المستندات في الموقع الرسمي أدناه."]),
        g.whereApply,
        t(["Fill the official form yourself with true details. Book hotel/flight only as the official rules say — never fake bookings.", "Official form sachhi details se khud bharein. Hotel/flight sirf official rules ke hisab se book karein — jaali booking kabhi nahi.", "سرکاری فارم سچی تفصیلات سے خود بھریں۔ ہوٹل/فلائٹ صرف سرکاری قواعد کے حساب سے بک کریں — جعلی بکنگ کبھی نہیں۔", "املأ النموذج الرسمي بنفسك ببيانات صادقة. احجز الفندق/الرحلة حسب القواعد الرسمية فقط — لا حجوزات مزورة أبداً."]),
        ...finalSteps,
      ],
      url: first?.url ?? "", source: g.authority, checked: "17 Dec 2026",
      docsRoute: "visit",
    });
  }

  /* Hajj & Umrah */
  const hajjVerdict = hajjEligibility(loadEligibilityAnswers("hajj") ?? {}, t, nationality);
  out.push({
    key: "hajj-umrah-official", door: "hajj", closest: false, eligibility: hajjVerdict.state, deadlineText: HAJJ_UMRAH_INFO_FACTS.deadline, applicationFee: HAJJ_UMRAH_INFO_FACTS.applicationFee,
    title: t(["Umrah / Hajj — official route", "Umrah / Hajj — official route", "عمرہ / حج — سرکاری راستہ", "العمرة / الحج — المسار الرسمي"]),
    why: [t(["Official Nusuk/KSA Visa/MoRA route with season deadlines and permit warnings.", "Official Nusuk/KSA Visa/MoRA route season deadlines aur permit warnings ke saath.", "سرکاری نسک/KSA Visa/وزارت راستہ سیزن تاریخوں اور پرمٹ انتباہات کے ساتھ۔", "مسار نسك/KSA Visa/الوزارة الرسمي مع مواعيد الموسم وتحذيرات التصاريح."])],
    missing: [...hajjVerdict.notes, t(["CHANGED (MoRA, checked 21 Dec 2026): Government Hajj 2027 registration REOPENED 21 Dec 2026 at 10:00am PKT for a few refund-vacated seats and is OPEN now, first-come first-served, lump sum via 1LINK PSID, Pak Hajj app / hajj.mora.gov.pk only; seat count/closing date not announced. Nusuk Umrah/Rawdah permits are free — never pay for a permit or guaranteed seat.", "CHANGED (MoRA, checked 21 Dec 2026): Government Hajj 2027 registration 21 Dec 2026 subah 10:00 PKT dobara KHUL chuki hai aur ab OPEN hai, refund se khali chand seats, first-come first-served, poori raqam 1LINK PSID se, sirf Pak Hajj app / hajj.mora.gov.pk; seat count/closing date announce nahi hui. Nusuk Umrah/Rawdah permits free hain — permit ya guaranteed seat ke paisay kabhi na dein.", "تبدیل شدہ (وزارت، تصدیق 21 دسمبر 2026): سرکاری حج 2027 رجسٹریشن 21 دسمبر 2026 صبح 10:00 دوبارہ کھل چکی ہے اور اب کھلی ہے، ریفنڈ سے خالی چند سیٹیں، پہلے آئیے پہلے پائیے، پوری رقم 1LINK PSID سے، صرف Pak Hajj ایپ / hajj.mora.gov.pk؛ سیٹ تعداد/اختتامی تاریخ کا اعلان نہیں ہوا۔ نسک عمرہ/روضہ پرمٹ مفت ہیں — پرمٹ یا گارنٹی شدہ سیٹ کے پیسے کبھی نہ دیں۔", "تغيّر (الوزارة، تحقق 21 ديسمبر 2026): أُعيد فتح تسجيل الحج الحكومي 2027 في 21 ديسمبر 2026 الساعة 10:00 لمقاعد قليلة شغرت بالاسترداد وهو مفتوح الآن، بالأسبقية، دفعة واحدة عبر 1LINK PSID، فقط Pak Hajj / hajj.mora.gov.pk؛ لم يُعلن عدد المقاعد/تاريخ الإغلاق. تصريحا نسك للعمرة والروضة مجانيان — لا تدفع مقابل تصريح أو مقعد مضمون."]), ...(passportGap ? [passportGap] : [])],
    cost: t(["Official Umrah visa US$101 + insurance (KSA Visa). Hajj 2027 official cost was Rs 1,200,000 long / Rs 1,300,000 short; re-verify next cycle.", "Official Umrah visa US$101 + insurance (KSA Visa). Hajj 2027 official cost Rs 12,00,000 long / Rs 13,00,000 short thi; next cycle dobara verify karein.", "سرکاری عمرہ ویزا 101 ڈالر + انشورنس (KSA Visa)۔ حج 2027 سرکاری لاگت 12,00,000 طویل / 13,00,000 مختصر تھی؛ اگلا سائیکل دوبارہ تصدیق کریں۔", "تأشيرة العمرة الرسمية 101 دولار + تأمين (KSA Visa). كانت تكلفة حج 2027 الرسمية 1,200,000 طويل / 1,300,000 قصير؛ تحقق للدورة التالية."]),
    lastDate: t(["Umrah 1448: last visa issuance 9 Mar 2027, last entry 23 Mar 2027, last departure 7 Apr 2027.", "Umrah 1448: visa aakhri tareekh 9 Mar 2027, entry 23 Mar 2027, wapsi 7 Apr 2027.", "عمرہ 1448: ویزا آخری تاریخ 9 مارچ 2027، داخلہ 23 مارچ 2027، واپسی 7 اپریل 2027۔", "عمرة 1448: آخر إصدار تأشيرة 9 مارس 2027، آخر دخول 23 مارس 2027، آخر مغادرة 7 أبريل 2027."]),
    nextStep: t(["Confirm your exact route on Nusuk/KSA Visa/MoRA before paying anyone.", "Kisi ko pay karne se pehle apna exact route Nusuk/KSA Visa/MoRA par confirm karein.", "کسی کو ادائیگی سے پہلے اپنا درست راستہ نسک/KSA Visa/وزارت پر تصدیق کریں۔", "أكّد مسارك الدقيق في نسك/KSA Visa/الوزارة قبل الدفع لأي شخص."]),
    process: [
      t(["Confirm your exact route and season dates on Nusuk / KSA Visa / MoRA (official sites).", "Apna exact route aur season dates Nusuk / KSA Visa / MoRA (official sites) par confirm karein.", "اپنا درست راستہ اور سیزن تاریخیں نسک / KSA Visa / وزارت (سرکاری ویب سائٹس) پر تصدیق کریں۔", "أكّد مسارك الدقيق وتواريخ الموسم في نسك / KSA Visa / الوزارة (مواقع رسمية)."]),
      t(["Get the full expense split in writing: visa, hotel distance, room sharing, transport, food. Compare in the separate Hajj & Umrah section.", "Poora kharcha likh kar lein: visa, hotel ki doori, room sharing, transport, khana. Alag Hajj & Umrah section mein compare karein.", "پورا خرچہ لکھ کر لیں: ویزا، ہوٹل کا فاصلہ، کمرہ شیئرنگ، ٹرانسپورٹ، کھانا۔ الگ حج و عمرہ سیکشن میں موازنہ کریں۔", "خذ تفصيل المصاريف كاملاً كتابة: التأشيرة، مسافة الفندق، مشاركة الغرفة، النقل، الطعام. قارن في قسم الحج والعمرة المنفصل."]),
      t(["Book and pay only through the official route. Nusuk permits are free — never pay for a permit or guaranteed seat.", "Booking aur payment sirf official route se karein. Nusuk permits free hain — permit ya guaranteed seat ke paisay kabhi na dein.", "بکنگ اور ادائیگی صرف سرکاری راستے سے کریں۔ نسک پرمٹ مفت ہیں — پرمٹ یا گارنٹی شدہ سیٹ کے پیسے کبھی نہ دیں۔", "احجز وادفع عبر المسار الرسمي فقط. تصاريح نسك مجانية — لا تدفع مقابل تصريح أو مقعد مضمون."]),
      ...finalSteps,
    ],
    url: "https://www.nusuk.sa/en/umrah-visa/", source: "nusuk.sa · ksavisa.sa · mora.gov.pk", checked: "17 Dec 2026",
    docsRoute: "hajj",
  });

  // Goal door first, then Study/Jobs deepest, then Visit/Hajj.
  const order: ScanGoal[] = [p.goal, "study", "work", "visit", "hajj"];
  return out.sort((a, b) => order.indexOf(a.door) - order.indexOf(b.door)
    || (a.eligibility === b.eligibility ? 0 : a.eligibility === "yes" ? -1 : 1));
}
