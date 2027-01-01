import { useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, Briefcase, CircleHelp, FileDown, FileText, GraduationCap, ShieldAlert, Sparkles, Volume2 } from "lucide-react";
import { parseProfile } from "./doors";
import {
DOC_KEYS, TEST_REPORT_INPUT, buildReportText, rankJobs, rankStudy, workRuleFor,
type ReportInput,
} from "./report-core";
import { loadGlobalContext } from "./global-flow";
import { requirementFor } from "./requirements";
import { downloadBlob, textDocumentPdf } from "./file-tools";
import { pick, type Lang, type Quad, speechLangFor } from "./i18n";
import { ListingWarning } from "./compare";
import { eligibilityBadge, eligibilityBadgeClass } from "./eligibility";
import { DeadlineFeeBox, jobDeadlineFee, studyDeadlineFee } from "./deadline-fee";
import { StructuredText } from "./structured-text";

type LFn = (en: string, ur: string) => string;
const inputCls = "w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-3.5 text-base outline-none focus:border-[#a67c1f]";
const btnGold = "inline-flex min-h-14 items-center justify-center gap-2 rounded-2xl bg-[#1d4ed8] px-5 py-3.5 text-base font-extrabold text-white disabled:opacity-60 dark:bg-[#a67c1f] dark:text-[#0b1220]";

function Field(props: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-base font-bold">{props.label}</span>
      {props.children}
      {props.hint && <span className="mt-1 block text-sm text-[var(--dim)]">{props.hint}</span>}
    </label>
  );
}

const STEPS: { title: Quad; help: Quad }[] = [
  { title: ["Step 1 of 4 — What do you want?", "Step 1 of 4 — Aap kya chahte hain?", "قدم 1 از 4 — آپ کیا چاہتے ہیں؟", "الخطوة 1 من 4 — ماذا تريد؟"],
    help: ["No knowledge needed. Just tap one big button. Example: tap Study if you want to study in another country. You can change it later with Back.",
           "Koi knowledge nahi chahiye. Sirf ek bara button dabayein. Masalan: doosray mulk mein parhna hai to Study dabayein. Back se baad mein badal sakte hain.",
           "کوئی علم نہیں چاہیے۔ صرف ایک بڑا بٹن دبائیں۔ مثال: دوسرے ملک میں پڑھنا ہے تو اسٹڈی دبائیں۔",
           "لا تحتاج معرفة. اضغط زراً كبيراً واحداً. مثال: اضغط الدراسة إن أردت الدراسة في بلد آخر."] },
  { title: ["Step 2 of 4 — Your study", "Step 2 of 4 — Aap ki parhai", "قدم 2 از 4 — آپ کی تعلیم", "الخطوة 2 من 4 — دراستك"],
    help: ["Write only what you know. Empty boxes are OK — nothing breaks. IELTS is an English test. If you have not taken it, tap “Not taken yet”. Example: field = Computer Science, marks = CGPA 3.4.",
           "Sirf jo pata hai woh likhein. Khali box theek hai — kuch kharab nahi hoga. IELTS English ka test hai. Nahi diya to “Not taken yet” dabayein. Masalan: field = Computer Science, marks = CGPA 3.4.",
           "صرف جو معلوم ہے وہ لکھیں۔ خالی خانہ ٹھیک ہے۔ IELTS انگریزی کا ٹیسٹ ہے۔ نہیں دیا تو ”Not taken yet“ دبائیں۔",
           "اكتب فقط ما تعرفه. الخانات الفارغة مقبولة. IELTS اختبار إنجليزية. إن لم تأخذه اضغط «Not taken yet»."] },
  { title: ["Step 3 of 4 — Money and countries", "Step 3 of 4 — Paisa aur mulk", "قدم 3 از 4 — رقم اور ممالک", "الخطوة 3 من 4 — المال والدول"],
    help: ["Fully funded means scholarship pays tuition and living help. Monthly/one-time kharcha software ne andaza bhar diya hai (masalan Rs 1,80,000 mahina, Rs 4,50,000 one-time) — apne mulk ke hisab se badal dein, khali bhi theek hai.",
           "Fully funded matlab scholarship tuition aur rehne ka kharcha deti hai. Mahina kharcha nahi pata to khali chhor dein — hum number invent nahi karenge.",
           "Fully funded مطلب اسکالرشپ فیس اور رہائش دیتی ہے۔ ماہانہ خرچ معلوم نہ ہو تو خالی چھوڑ دیں۔",
           "Fully funded تعني أن المنحة تدفع الرسوم ومساعدة المعيشة. إن لم تعرف التكلفة الشهرية اتركها فارغة."] },
  { title: ["Step 4 of 4 — Your documents + report", "Step 4 of 4 — Documents + report", "قدم 4 از 4 — دستاویزات + رپورٹ", "الخطوة 4 من 4 — مستنداتك + التقرير"],
    help: ["Tap only documents you really have. Green means ready. Then tap the big download button. Your report shows documents needed and IELTS minimum bands for every choice.",
           "Sirf woh documents dabayein jo asal mein hain. Green matlab tayyar. Phir bara download button dabayein. Report mein har choice ke documents aur IELTS minimum bands honge.",
           "صرف وہ دستاویزات دبائیں جو واقعی ہیں۔ سبز مطلب تیار۔ پھر بڑا ڈاؤن لوڈ بٹن دبائیں۔",
           "اضغط فقط المستندات التي لديك فعلاً. الأخضر يعني جاهز. ثم اضغط زر التنزيل الكبير."] },
];

export function PersonalReport(props: { L: LFn; lang?: Lang; profileJson?: string }) {
  const { L } = props;
  const lang: Lang = props.lang ?? "en";
  const t = (q: Quad) => pick(lang, q);
  const saved = parseProfile(props.profileJson);
  const [step, setStep] = useState(0);
  const [helpOpen, setHelpOpen] = useState(false);
  const [input, setInput] = useState<ReportInput>({
    name: saved.name, goal: "Both", level: "Master", field: saved.subject,
    education: saved.education, marks: saved.marks, ielts: saved.ielts,
    budgetPkr: saved.budget, fundingPref: "fully-funded", countries: saved.countries,
    trade: saved.trade, experience: saved.experience,
    documentsReady: saved.passport ? ["passport"] : [],
    monthlyLivingPkr: "180000", oneTimePkr: "450000", nationality: loadGlobalContext().nationality, // software ka andaza (masalan) — badal sakte hain, khali bhi theek
  });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const set = (patch: Partial<ReportInput>) => setInput((v) => ({ ...v, ...patch }));
  const study = useMemo(() => (input.goal !== "Job" ? rankStudy(input) : []), [input]);
  const jobs = useMemo(() => (input.goal !== "Study" ? rankJobs(input) : []), [input]);
  const today = new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
  const cur = STEPS[step] ?? STEPS[0]!;

  const speak = () => {
    try {
      const u = new SpeechSynthesisUtterance(`${t(cur.title)}. ${t(cur.help)}`);
      u.lang = speechLangFor(lang);
      window.speechSynthesis.cancel(); window.speechSynthesis.speak(u);
    } catch { setMsg(L("Listen is not available on this device. Please read the help text.", "Is device par Listen available nahi. Help text parh lein.")); }
  };

  const download = async (data: ReportInput, test: boolean) => {
    setBusy(true); setMsg("");
    try {
      const text = buildReportText(data, today, test);
      const bytes = await textDocumentPdf(`Personal Report - ${data.name || "Candidate"}`, text, { testMark: test });
      downloadBlob(new Blob([bytes.buffer as ArrayBuffer], { type: "application/pdf" }),
        `${test ? "TEST_" : ""}Personal-Report-${(data.name || "candidate").replace(/[^a-z0-9]+/gi, "-")}.pdf`);
      setMsg(L("Report PDF downloaded. It was made on your device — your documents were not uploaded anywhere.",
               "Report PDF download ho gayi. Yeh aap ke device par bani hai — documents kahin upload nahi hue."));
    } catch {
      setMsg(L("Could not make the PDF. Do not worry — tap Text version below, it has the same report.", "PDF nahi ban saki. Fikar na karein — neeche Text version dabayein, us mein wahi report hai."));
    } finally { setBusy(false); }
  };
  const downloadTxt = () => {
    const text = buildReportText(input, today);
    downloadBlob(new Blob([text], { type: "text/plain" }), `Personal-Report-${(input.name || "candidate").replace(/[^a-z0-9]+/gi, "-")}.txt`);
  };

  const goalBtn = (goal: ReportInput["goal"], icon: React.ReactNode, q: Quad, sub: Quad) => (
    <button key={goal} type="button" aria-pressed={input.goal === goal} aria-label={t(q)}
      onClick={() => set({ goal })}
      className={`flex min-h-[96px] w-full items-center gap-4 rounded-3xl border-2 p-5 text-left ${input.goal === goal ? "border-[#15803d] bg-[#15803d]/10" : "border-[var(--border)] bg-[var(--surface)]"}`}>
      <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#1d4ed8] text-white">{icon}</span>
      <span><span className="block text-xl font-extrabold">{t(q)}{input.goal === goal ? " ✓" : ""}</span>
      <span className="mt-0.5 block text-sm leading-relaxed text-[var(--dim)]">{t(sub)}</span></span>
    </button>
  );

  return (
    <section className="mt-5 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-sm sm:p-6">
      <h2 className="flex items-center gap-2 text-xl font-bold">
        <FileText className="text-[var(--gold)]" aria-hidden />
        {L("Personal Report — your A to Z pack", "Personal Report — aap ka A to Z pack")}
      </h2>
      <StructuredText force className="mt-1 text-base leading-relaxed text-[var(--dim)]" text={t(["Answer 4 easy steps. You get: best universities/jobs for you, documents needed, IELTS needed or not + minimum bands, expense, funding, work hours during study, and next steps. Made on your phone.",
            "4 asaan steps ke jawab dein. Aap ko milega: aap ke liye best universities/jobs, kon se documents chahiye, IELTS chahiye ya nahi + minimum bands, kharcha, funding, study ke saath work hours, aur next steps. Aap ke phone par banti hai.",
            "4 آسان قدموں کے جواب دیں۔ آپ کو ملے گا: بہترین یونیورسٹیاں/نوکریاں، دستاویزات، IELTS چاہیے یا نہیں + کم از کم بینڈز، خرچ، فنڈنگ اور اگلے قدم۔",
            "أجب عن 4 خطوات سهلة. ستحصل على أفضل الجامعات/الوظائف، والمستندات، وهل تحتاج IELTS + الحد الأدنى، والمصاريف والخطوات التالية."])} />

      <div className="mt-4" aria-label={t(cur.title)}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-lg font-extrabold">{t(cur.title)}</p>
          <span className="flex gap-2">
            <button type="button" onClick={speak} aria-label={t(["Listen", "Sunein", "سنیں", "استمع"])}
              className="flex min-h-12 items-center gap-1.5 rounded-full border border-[var(--border)] px-4 py-2.5 font-extrabold">
              <Volume2 size={20} aria-hidden /> {t(["Listen", "Sunein", "سنیں", "استمع"])}
            </button>
            <button type="button" onClick={() => setHelpOpen((v) => !v)} aria-expanded={helpOpen}
              aria-label={t(["I do not understand", "Mujhe samajh nahi aaya", "مجھے سمجھ نہیں آیا", "لا أفهم"])}
              className="flex min-h-12 items-center gap-1.5 rounded-full border border-[var(--border)] px-4 py-2.5 font-extrabold">
              <CircleHelp size={20} aria-hidden /> {t(["I do not understand", "Mujhe samajh nahi aaya", "مجھے سمجھ نہیں آیا", "لا أفهم"])}
            </button>
          </span>
        </div>
        <div className="mt-2 h-3 overflow-hidden rounded-full bg-[var(--surface2)]" role="progressbar" aria-valuenow={step + 1} aria-valuemin={1} aria-valuemax={4} aria-label={t(cur.title)}>
          <div className="h-full bg-[#15803d] transition-all" style={{ width: `${((step + 1) / 4) * 100}%` }} />
        </div>
        {helpOpen && <p className="mt-3 rounded-2xl bg-[#a67c1f]/10 p-4 text-base leading-relaxed">{t(cur.help)}</p>}
      </div>

      {step === 0 && (
        <div className="mt-5 space-y-3">
          {goalBtn("Study", <GraduationCap size={28} aria-hidden />, ["Study", "Study (parhai)", "اسٹڈی (تعلیم)", "الدراسة"], ["I want to study in another country", "Mein doosray mulk mein parhna chahta/chahti hoon", "میں دوسرے ملک میں پڑھنا چاہتا/چاہتی ہوں", "أريد الدراسة في بلد آخر"])}
          {goalBtn("Job", <Briefcase size={28} aria-hidden />, ["Job", "Job (nokri)", "نوکری", "العمل"], ["I want to work in another country", "Mein doosray mulk mein kaam karna chahta/chahti hoon", "میں دوسرے ملک میں کام کرنا چاہتا/چاہتی ہوں", "أريد العمل في بلد آخر"])}
          {goalBtn("Both", <Sparkles size={28} aria-hidden />, ["Both — show me everything", "Dono — sab dikhayein", "دونوں — سب دکھائیں", "كلاهما — أرني كل شيء"], ["Study and job both. Best if you are not sure.", "Study aur job dono. Agar sure nahi hain to yeh best hai.", "اسٹڈی اور نوکری دونوں۔ اگر یقین نہ ہو تو یہ بہترین ہے۔", "الدراسة والعمل معاً. الأفضل إن لم تكن متأكداً."])}
          <Field label={L("Your name (you can leave empty)", "Aap ka naam (khali bhi chhor sakte hain)")} hint={L("Example: Ahmed Khan. Only used on your report cover.", "Masalan: Ahmed Khan. Sirf report cover par use hoga.")}>
            <input aria-label={L("Your name", "Aap ka naam")} className={inputCls} value={input.name} onChange={(e) => set({ name: e.target.value })} placeholder="Ahmed Khan" />
          </Field>
        </div>
      )}

      {step === 1 && (
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <Field label={L("Which level do you want?", "Konsa level chahiye?")} hint={L("Bachelor = after Inter. Master = after BS. PhD = after Master/MPhil.", "Bachelor = Inter ke baad. Master = BS ke baad. PhD = Master/MPhil ke baad.")}>
            <select aria-label={L("Study level", "Study level")} className={inputCls} value={input.level} onChange={(e) => set({ level: e.target.value })}>
              {["Bachelor", "Master", "PhD", "Any"].map((v) => <option key={v} value={v}>{v === "Any" ? L("Any / not sure", "Koi bhi / sure nahi") : v}</option>)}
            </select>
          </Field>
          <Field label={L("Your field / subject", "Aap ka field / subject")} hint={L("Example: Computer Science, Dentistry (BDS), Nursing, Business", "Masalan: Computer Science, Dentistry (BDS), Nursing, Business")}>
            <input aria-label={L("Field / subject", "Field / subject")} className={inputCls} value={input.field} onChange={(e) => set({ field: e.target.value })} placeholder="Computer Science" />
          </Field>
          <Field label={L("Your last education", "Aap ki aakhri taleem")} hint={L("Example: BS Computer Science, 2024", "Masalan: BS Computer Science, 2024")}>
            <input aria-label={L("Education", "Education")} className={inputCls} value={input.education} onChange={(e) => set({ education: e.target.value })} placeholder="BS Computer Science, 2024" />
          </Field>
          <Field label={L("Marks / CGPA", "Marks / CGPA")} hint={L("Example: CGPA 3.4/4.0 or 78%", "Masalan: CGPA 3.4/4.0 ya 78%")}>
            <input aria-label={L("Marks / CGPA", "Marks / CGPA")} className={inputCls} value={input.marks} onChange={(e) => set({ marks: e.target.value })} placeholder="CGPA 3.4/4.0" />
          </Field>
          <div className="sm:col-span-2">
            <Field label={L("IELTS — English test score", "IELTS — English test score")} hint={L("Tap a button, or type your score. No score is OK — report will tell you where IELTS is needed and minimum bands.", "Button dabayein, ya score likhein. Score na hona theek hai — report batayegi kahan IELTS chahiye aur minimum bands kitne hain.")}>
              <input aria-label={L("IELTS / language", "IELTS / language")} className={inputCls} value={input.ielts} onChange={(e) => set({ ielts: e.target.value })} placeholder="6.5" />
            </Field>
            <div className="mt-2 flex flex-wrap gap-2">
              {["Not taken yet", "5.5", "6.0", "6.5", "7.0", "MOI available"].map((v) => (
                <button key={v} type="button" aria-pressed={input.ielts === v} aria-label={`IELTS ${v}`} onClick={() => set({ ielts: v })}
                  className={`min-h-12 rounded-full px-4 py-2.5 font-extrabold ${input.ielts === v ? "bg-[#15803d] text-white" : "border border-[var(--border)]"}`}>
                  {v === "Not taken yet" ? L("Not taken yet", "Abhi nahi diya") : v === "MOI available" ? L("MOI letter hai", "MOI letter hai") : v}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2 grid gap-3 sm:grid-cols-2">
            {([["fully-funded", L("Fully funded only", "Sirf fully funded"), L("Scholarship pays tuition + living help", "Scholarship tuition + rehne ka kharcha de")],
               ["any", L("Any funding", "Koi bhi funding"), L("Show partial and self-funded too", "Partial aur self-funded bhi dikhayein")]] as const).map(([v, label, sub]) => (
              <button key={v} type="button" aria-pressed={input.fundingPref === v} aria-label={label} onClick={() => set({ fundingPref: v })}
                className={`min-h-[84px] rounded-3xl border-2 p-4 text-left ${input.fundingPref === v ? "border-[#15803d] bg-[#15803d]/10" : "border-[var(--border)]"}`}>
                <span className="block text-lg font-extrabold">{label}{input.fundingPref === v ? " ✓" : ""}</span>
                <span className="text-sm text-[var(--dim)]">{sub}</span>
              </button>
            ))}
          </div>
          <Field label={L("Preferred countries (optional)", "Pasandeeda mulk (optional)")} hint={L("Example: Germany Hungary. Empty = all countries.", "Masalan: Germany Hungary. Khali = sab mulk.")}>
            <input aria-label={L("Preferred countries", "Pasandeeda mulk")} className={inputCls} value={input.countries} onChange={(e) => set({ countries: e.target.value })} placeholder="Germany Hungary" />
          </Field>
          <Field label={L("Your trade / profession (for jobs)", "Aap ka hunar / profession (jobs ke liye)")} hint={L("Example: Plumber, Nurse, Software developer", "Masalan: Plumber, Nurse, Software developer")}>
            <input aria-label={L("Trade / profession", "Trade / profession")} className={inputCls} value={input.trade} onChange={(e) => set({ trade: e.target.value })} placeholder="Plumber" />
          </Field>
          <Field label={L("Mahina rehne ka kharcha (Rs) — software ka andaza", "Mahina rehne ka kharcha (Rs) — software ka andaza")} hint={L("Masalan Rs 1,80,000 — mulk/sheher se badalta hai, badal dein ya khali kar dein.", "Masalan Rs 1,80,000 — mulk/sheher se badalta hai, badal dein ya khali kar dein.")}>
            <input aria-label={L("Monthly living estimate in rupees", "Mahina living estimate rupees mein")} inputMode="numeric" className={inputCls} value={input.monthlyLivingPkr} onChange={(e) => set({ monthlyLivingPkr: e.target.value })} placeholder="180000" />
          </Field>
          <Field label={L("One-time kharcha: visa + ticket + medical (Rs) — software ka andaza", "One-time kharcha: visa + ticket + medical (Rs) — software ka andaza")} hint={L("Masalan Rs 4,50,000 — badal dein ya khali kar dein.", "Masalan Rs 4,50,000 — badal dein ya khali kar dein.")}>
            <input aria-label={L("One-time estimate in rupees", "One-time estimate rupees mein")} inputMode="numeric" className={inputCls} value={input.oneTimePkr} onChange={(e) => set({ oneTimePkr: e.target.value })} placeholder="450000" />
          </Field>
        </div>
      )}

      {step === 3 && (
        <div className="mt-5">
          <fieldset>
            <legend className="text-base font-bold">{L("Tap documents you really have (green = ready)", "Jo documents asal mein hain woh dabayein (green = tayyar)")}</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {DOC_KEYS.map((d) => {
                const on = input.documentsReady.includes(d.key);
                return (
                  <button key={d.key} type="button" aria-pressed={on} aria-label={d.label}
                    onClick={() => set({ documentsReady: on ? input.documentsReady.filter((k) => k !== d.key) : [...input.documentsReady, d.key] })}
                    className={`min-h-12 rounded-full px-4 py-2.5 font-bold ${on ? "bg-[#15803d] text-white" : "border border-[var(--border)]"}`}>
                    {on ? "✓ " : ""}{d.label}
                  </button>
                );
              })}
            </div>
          </fieldset>

          {(study.length > 0 || jobs.length > 0) ? (
            <div className="mt-5 rounded-2xl bg-[var(--surface2)] p-4" aria-label={L("Report preview", "Report preview")}>
              <h3 className="text-lg font-extrabold">{L("Preview — choices checked against your eligibility", "Preview — aap ki eligibility se check kiye choices")}</h3>
              <p className="mt-1 text-sm font-semibold text-[var(--dim)]">{L("Eligible matches come first. “Check official page” is not confirmed eligible. Ineligible options are hidden.", "Eligible matches pehle aate hain. “Official page check karein” confirmed eligible nahi hai. Ineligible options chhupaye gaye hain.")}</p>
              <ol className="mt-2 list-decimal space-y-3 pl-5 leading-relaxed">
                {study.map((r) => { const req = requirementFor(r.listing); return (
                  <li key={r.listing.id}>
                    <strong>{r.listing.title}</strong> — {r.listing.country}
                    <span className={`ml-2 inline-block ${eligibilityBadgeClass(r.eligibility)}`}>{eligibilityBadge(r.eligibility, t)}</span>
                    <DeadlineFeeBox facts={studyDeadlineFee(r.listing)} L={L} compact className="my-2" />
                    <ListingWarning warning={r.listing.warning} className="my-2 text-sm" />
                    <span className="block text-sm"><strong>IELTS:</strong> {req.ieltsAnswer} <strong>{L("Minimum:", "Minimum:")}</strong> {req.ieltsOverall}; {L("each module", "har module")}: {req.ieltsEachModule}</span>
                    <span className="block text-sm"><strong>{L("Documents:", "Documents:")}</strong> {req.documents.slice(0, 4).join("; ")}…</span>
                    <span className="block text-sm text-[var(--dim)]">{L("Work during study:", "Study ke saath kaam:")} {workRuleFor(r.listing.country)?.duringStudy.split(";")[0] ?? L("check official", "official check karein")}</span>
                  </li>); })}
                {jobs.map((r) => (
                  <li key={r.channel.id}><strong>{r.channel.title}</strong> — {r.channel.countries.join(", ")}
                    <span className={`ml-2 inline-block ${eligibilityBadgeClass(r.eligibility)}`}>{eligibilityBadge(r.eligibility, t)}</span>
                    <DeadlineFeeBox facts={jobDeadlineFee(r.channel)} L={L} compact className="my-2" /></li>
                ))}
              </ol>
              <p className="mt-2 text-sm text-[var(--dim)]">
                {L("Full detail for every choice — all documents, IELTS bands, expense, fees, next steps — is in the PDF below.",
                   "Har choice ki poori detail — sab documents, IELTS bands, kharcha, fees, next steps — neeche PDF mein hai.")}
              </p>
            </div>
          ) : (
            <div className="mt-5 rounded-2xl bg-[var(--surface2)] p-4">
              <p className="font-bold">{L("No eligible choice to show with these answers yet. Do not worry.", "In jawabon par abhi dikhane ko koi eligible choice nahi. Fikar na karein.")}</p>
              <StructuredText force className="mt-1 text-sm leading-relaxed text-[var(--dim)]" text={L("Ineligible options are hidden, never shown as if you could apply. Tap Back and change one answer (level, field, funding, country or trade), or improve the missing piece first (qualification, marks/GPA, IELTS, experience, employer offer). Your report will still download with next steps.", "Ineligible options chhupaye gaye hain, apply-able bana kar nahi dikhaye jatay. Back dabayein aur ek jawab badlein (level, field, funding, mulk ya hunar), ya pehle kami puri karein (qualification, marks/GPA, IELTS, tajurba, employer offer). Report phir bhi next steps ke saath download hogi.")} />
            </div>
          )}

          <div className="mt-5 flex flex-wrap gap-3">
            <button type="button" className={`${btnGold} min-h-16 flex-1 text-lg`} disabled={busy} onClick={() => download(input, false)}>
              <FileDown aria-hidden /> {busy ? L("Making PDF… please wait", "PDF ban rahi hai… intezar karein") : L("Download my Personal Report (PDF)", "Meri Personal Report download karein (PDF)")}
            </button>
            <button type="button" className="min-h-14 rounded-2xl border border-[var(--border)] px-5 py-3.5 font-bold" onClick={downloadTxt}>
              {L("Text version", "Text version")}
            </button>
            <button type="button" className="min-h-14 rounded-2xl border border-[var(--border)] px-5 py-3.5 font-bold" disabled={busy}
              onClick={() => download(TEST_REPORT_INPUT, true)}>
              {L("TEST sample report", "TEST sample report")}
            </button>
          </div>
        </div>
      )}

      <div className="mt-6 flex gap-3">
        <button type="button" disabled={step === 0} onClick={() => { setHelpOpen(false); setStep((s) => Math.max(0, s - 1)); }}
          aria-label={t(["Back", "Wapas", "واپس", "رجوع"])}
          className="flex min-h-14 flex-1 items-center justify-center gap-2 rounded-2xl border-2 border-[var(--border)] px-5 py-3.5 text-base font-extrabold disabled:opacity-40">
          <ArrowLeft size={20} aria-hidden /> {t(["Back", "Wapas", "واپس", "رجوع"])}
        </button>
        {step < 3 && (
          <button type="button" onClick={() => { setHelpOpen(false); setStep((s) => Math.min(3, s + 1)); }}
            aria-label={t(["Next", "Agla", "اگلا", "التالي"])}
            className="flex min-h-14 flex-[2] items-center justify-center gap-2 rounded-2xl bg-[#15803d] px-5 py-3.5 text-lg font-extrabold text-white">
            {t(["Next →", "Agla →", "اگلا ←", "التالي ←"])} <ArrowRight size={20} aria-hidden />
          </button>
        )}
      </div>
      {msg && <p role="status" className="mt-3 font-semibold">{msg}</p>}
      <p className="mt-3 flex items-start gap-2 text-sm leading-relaxed text-[var(--dim)]">
        <ShieldAlert className="mt-0.5 shrink-0" aria-hidden />
        {L("No success percentage, no invented fees or bands. Confirm everything on the official site on the day you apply, and pay only there.",
           "Koi success percentage nahi, koi invented fees ya bands nahi. Apply walay din official site par sab confirm karein, aur payment sirf wahin karein.")}
      </p>
    </section>
  );
}
