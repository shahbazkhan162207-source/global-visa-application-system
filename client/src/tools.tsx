import { useMemo, useState } from "react";
import {
AlarmClock, ArrowLeftRight, BadgeEuro, Calculator, CalendarDays, ClipboardList,
Coins, ExternalLink, FileText, GraduationCap, Landmark, Languages, MessageCircleQuestion,
Scale, Search, ShieldAlert, Sparkles, Timer, Wallet, Wrench,
} from "lucide-react";
import { STUDY, daysUntil, deadlineSortKey, displayTitle, effectiveStatus, isExpired } from "./catalogue";
import {
FamilyPlanTool, FinalCheckTool, First30DaysTool, OfficialWebsites, PracticeFormTool,
DocumentTranslationTool, ProposalBuilderTool, SavingsPlanTool, SupervisorFinder, VoiceSearchButton,
} from "./more-features";
import { PopupForm } from "./popup-form";
import { ListingWarning } from "./compare";
import {
  eligibilityBadge, eligibilityBadgeClass, eligibilityBanner, eligibilityHidesRoute,
  loadEligibilityAnswers, showAllEligibilityBanner, studyEligibility,
} from "./eligibility";
import type { Quad } from "./i18n";
import { FX_CHECKED, FX_SOURCE, PKR_PER, pkrPer } from "./fx-rates";
import { DeadlineFeeBox, genericDeadlineFee, studyDeadlineFee, type DeadlineFeeFacts } from "./deadline-fee";
import { StructuredText } from "./structured-text";

type LFn = (en: string, ur: string) => string;

const inputCls = "w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-3 text-base outline-none focus:border-[#a67c1f]";
const labelCls = "mb-1.5 block text-sm font-semibold";
const cardCls = "rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-sm sm:p-6";
const resultCls = "mt-4 rounded-2xl bg-[var(--surface2)] p-4";
const btnCls = "rounded-xl bg-[#1d4ed8] px-4 py-3 font-bold text-white dark:bg-[#a67c1f] dark:text-[#0b1220]";

function num(v: string): number { const n = parseFloat(v); return Number.isFinite(n) ? n : 0; }
function fmt(n: number, digits = 0): string {
  return n.toLocaleString("en-PK", { maximumFractionDigits: digits, minimumFractionDigits: digits });
}
function downloadIcs(filename: string, events: { date: string; title: string; description?: string }[]) {
  const stamp = new Date().toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
  const body = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//KhudApply Tools//EN",
    ...events.flatMap((e, i) => ["BEGIN:VEVENT", `UID:tool-${i}-${e.date}@khudapply`, `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${e.date.replace(/-/g, "")}`, `SUMMARY:${e.title.replace(/[,;]/g, " ")}`,
      ...(e.description ? [`DESCRIPTION:${e.description.replace(/[,;\n]/g, " ")}`] : []), "END:VEVENT"]),
    "END:VCALENDAR"].join("\r\n");
  const url = URL.createObjectURL(new Blob([body], { type: "text/calendar;charset=utf-8" }));
  const a = document.createElement("a"); a.href = url; a.download = filename; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
function downloadText(filename: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url; a.download = filename; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
function SourceNote({ L, children, href, facts }: { L: LFn; children: string; href?: string; facts?: DeadlineFeeFacts }) {
  return (
    <div className="mt-3">
      {facts && <DeadlineFeeBox facts={facts} L={L} compact className="mb-2" />}
    <p className="text-xs leading-relaxed text-[var(--dim)]">
      {children}{" "}
      {href && (
        <a href={href} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-bold text-[var(--teal)] underline">
          {L("Official source", "Official source")} <ExternalLink size={12} aria-hidden />
        </a>
      )}
    </p>
    </div>
  );
}

/* ---------- 1. IELTS ---------- */
function IeltsTool({ L }: { L: LFn }) {
  const [scores, setScores] = useState({ listening: "6.5", reading: "6.0", writing: "6.0", speaking: "6.5" });
  const [target, setTarget] = useState("6.5");
  const vals = [num(scores.listening), num(scores.reading), num(scores.writing), num(scores.speaking)];
  const avg = vals.reduce((a, b) => a + b, 0) / 4;
  // Official rule: average rounded to nearest half band; .25 rounds up to next half, .75 up to next whole.
  const overall = Math.round(avg * 2 + 1e-9) / 2;
  const weakest = ["Listening", "Reading", "Writing", "Speaking"][vals.indexOf(Math.min(...vals))] ?? "";
  const need = Math.max(0, num(target) - overall);
  return (
    <div>
      <div className="grid grid-cols-2 gap-3">
        {(Object.keys(scores) as (keyof typeof scores)[]).map((k) => (
          <div key={k}>
            <label htmlFor={`ielts-${k}`} className={labelCls}>{k[0]?.toUpperCase()}{k.slice(1)} band</label>
            <select id={`ielts-${k}`} aria-label={`${k} band`} value={scores[k]}
              onChange={(e) => setScores({ ...scores, [k]: e.target.value })} className={inputCls}>
              {Array.from({ length: 19 }, (_, i) => (i * 0.5).toFixed(1)).map((v) => <option key={v} value={v}>{v}</option>)}
            </select>
          </div>
        ))}
      </div>
      <div className="mt-3 max-w-xs">
        <label htmlFor="ielts-target" className={labelCls}>{L("Your target overall band", "Aap ka target overall band")}</label>
        <select id="ielts-target" aria-label="Target overall band" value={target} onChange={(e) => setTarget(e.target.value)} className={inputCls}>
          {["5.0", "5.5", "6.0", "6.5", "7.0", "7.5", "8.0"].map((v) => <option key={v} value={v}>{v}</option>)}
        </select>
      </div>
      <div className={resultCls} role="status">
        <p className="text-sm text-[var(--dim)]">{L("Average of 4 skills", "4 skills ka average")}: <strong className="text-[var(--text)]">{avg.toFixed(3)}</strong></p>
        <p className="mt-1 text-3xl font-extrabold">{L("Overall band", "Overall band")}: {overall.toFixed(1)}</p>
        <p className="mt-2 text-sm leading-relaxed">
          {need <= 0
            ? L(`Target reached. Weakest skill is ${weakest} — many universities also require a minimum in each skill, so check your programme page.`,
                `Target mil gaya. Sab se kamzor skill ${weakest} hai — bohat si universities har skill mein minimum bhi mangti hain, apni programme page check karein.`)
            : L(`You are ${need.toFixed(1)} band below target. Improving your weakest skill (${weakest}) by 0.5 raises the average by 0.125 — often enough to cross the rounding line.`,
                `Aap target se ${need.toFixed(1)} band neeche hain. Sab se kamzor skill (${weakest}) mein 0.5 behtari average ko 0.125 barha deti hai — aksar rounding line cross karne ke liye kaafi hota hai.`)}
        </p>
      </div>
      <SourceNote L={L}>
        {L("Rule: overall = average of the 4 skills, rounded to the nearest half band; an average ending in .25 rounds up to the next half band and .75 rounds up to the next whole band (IELTS official scoring rule, checked 17 Dec 2026). Your test report form is the only official score.",
           "Rule: overall = 4 skills ka average, nearest half band tak round; average .25 par khatam ho to aglay half band tak upar, .75 par aglay whole band tak upar (IELTS official scoring rule, 17 Dec 2026 check). Asal official score sirf aap ki test report hai.")}
      </SourceNote>
    </div>
  );
}

/* ---------- 2. Marks / GPA ---------- */
function MarksTool({ L }: { L: LFn }) {
  const [obtained, setObtained] = useState("880"); // MASALAN example — user badal de
  const [total, setTotal] = useState("1100");
  const [pass, setPass] = useState("33");
  const o = num(obtained), t = num(total), p = num(pass);
  const pct = t > 0 ? (o / t) * 100 : 0;
  // Modified Bavarian formula used by uni-assist for German grade estimate (1.0 best, 4.0 pass).
  const german = t > 0 && p >= 0 && p < 100 && pct >= p
    ? 1 + 3 * ((100 - pct) / (100 - p)) : null;
  const [semesters, setSemesters] = useState<{ gpa: string; credits: string }[]>([
    { gpa: "", credits: "18" }, { gpa: "", credits: "18" },
  ]);
  const cgpa = useMemo(() => {
    let pts = 0, cr = 0;
    for (const s of semesters) { const g = num(s.gpa), c = num(s.credits); if (g > 0 && c > 0) { pts += g * c; cr += c; } }
    return cr > 0 ? pts / cr : null;
  }, [semesters]);
  return (
    <div className="space-y-6">
      <div>
        <h3 className="font-bold">{L("Percentage + German grade estimate", "Percentage + German grade estimate")}</h3>
        <div className="mt-3 grid grid-cols-3 gap-3">
          <div><label htmlFor="mk-obt" className={labelCls}>{L("Marks obtained", "Hasil marks")}</label>
            <input id="mk-obt" aria-label="Marks obtained" inputMode="decimal" value={obtained} onChange={(e) => setObtained(e.target.value)} placeholder="e.g. 880" className={inputCls} /></div>
          <div><label htmlFor="mk-tot" className={labelCls}>{L("Total marks", "Total marks")}</label>
            <input id="mk-tot" aria-label="Total marks" inputMode="decimal" value={total} onChange={(e) => setTotal(e.target.value)} className={inputCls} /></div>
          <div><label htmlFor="mk-pass" className={labelCls}>{L("Pass % (min)", "Pass % (kam az kam)")}</label>
            <input id="mk-pass" aria-label="Pass percentage" inputMode="decimal" value={pass} onChange={(e) => setPass(e.target.value)} className={inputCls} /></div>
        </div>
        {o > 0 && t > 0 && (
          <div className={resultCls} role="status">
            <p className="text-2xl font-extrabold">{pct.toFixed(2)}%</p>
            {german !== null && <p className="mt-1 text-sm">{L("Estimated German grade (1.0 = best, 4.0 = pass)", "Estimated German grade (1.0 = best, 4.0 = pass)")}: <strong>{german.toFixed(2)}</strong></p>}
            {pct < p && <p className="mt-1 text-sm font-semibold text-[var(--red)]">{L("Below the pass percentage you entered.", "Aap ke likhe pass percentage se neeche hai.")}</p>}
          </div>
        )}
        <SourceNote L={L}>
          {L("German estimate uses the modified Bavarian formula universities/uni-assist commonly apply. It is an estimate only — each university converts officially, and HEC Pakistan has no single CGPA-to-percentage formula (do not trust anyone presenting ×25 as an official HEC rule) — universities convert by their own policy, so always ask the receiving university.",
             "German estimate modified Bavarian formula se hai jo universities/uni-assist aam tor par lagatay hain. Yeh sirf estimate hai — har university khud officially convert karti hai, HEC Pakistan ka koi ek CGPA-to-percentage formula nahi hai (jo ×25 ko official HEC rule kahay, us par bharosa na karein) — har university apni policy se convert karti hai, receiving university se lazmi poochein.")}
        </SourceNote>
      </div>
      <div>
        <h3 className="font-bold">{L("CGPA calculator (credit-weighted)", "CGPA calculator (credit-weighted)")}</h3>
        <div className="mt-3 space-y-2">
          {semesters.map((s, i) => (
            <div key={i} className="grid grid-cols-2 gap-3">
              <div><label htmlFor={`gpa-${i}`} className={labelCls}>Semester {i + 1} GPA</label>
                <input id={`gpa-${i}`} aria-label={`Semester ${i + 1} GPA`} inputMode="decimal" value={s.gpa} placeholder="e.g. 3.40"
                  onChange={(e) => setSemesters(semesters.map((x, j) => j === i ? { ...x, gpa: e.target.value } : x))} className={inputCls} /></div>
              <div><label htmlFor={`cr-${i}`} className={labelCls}>{L("Credit hours", "Credit hours")}</label>
                <input id={`cr-${i}`} aria-label={`Semester ${i + 1} credit hours`} inputMode="decimal" value={s.credits}
                  onChange={(e) => setSemesters(semesters.map((x, j) => j === i ? { ...x, credits: e.target.value } : x))} className={inputCls} /></div>
            </div>
          ))}
        </div>
        <button type="button" className="mt-3 rounded-xl border border-[var(--border)] px-4 py-2.5 font-semibold"
          onClick={() => setSemesters([...semesters, { gpa: "", credits: "18" }])}>
          + {L("Add semester", "Semester jorein")}
        </button>
        {cgpa !== null && <div className={resultCls} role="status"><p className="text-2xl font-extrabold">CGPA: {cgpa.toFixed(2)} / 4.00</p></div>}
      </div>
    </div>
  );
}

/* ---------- 3. Age + passport validity ---------- */
function AgeTool({ L }: { L: LFn }) {
  const [dob, setDob] = useState("");
  const [onDate, setOnDate] = useState("");
  const [expiry, setExpiry] = useState("");
  const [travel, setTravel] = useState("");
  const age = useMemo(() => {
    if (!dob) return null;
    const b = new Date(`${dob}T00:00:00`);
    const at = onDate ? new Date(`${onDate}T00:00:00`) : new Date();
    if (Number.isNaN(b.getTime()) || Number.isNaN(at.getTime()) || at < b) return null;
    let years = at.getFullYear() - b.getFullYear();
    let months = at.getMonth() - b.getMonth();
    let days = at.getDate() - b.getDate();
    if (days < 0) { months -= 1; days += new Date(at.getFullYear(), at.getMonth(), 0).getDate(); }
    if (months < 0) { years -= 1; months += 12; }
    return { years, months, days };
  }, [dob, onDate]);
  const passport = useMemo(() => {
    if (!expiry || !travel) return null;
    const e = new Date(`${expiry}T00:00:00`), tr = new Date(`${travel}T00:00:00`);
    if (Number.isNaN(e.getTime()) || Number.isNaN(tr.getTime())) return null;
    const monthsLeft = (e.getTime() - tr.getTime()) / (1000 * 60 * 60 * 24 * 30.44);
    return monthsLeft;
  }, [expiry, travel]);
  return (
    <div className="space-y-6">
      <div>
        <h3 className="font-bold">{L("Exact age (for age limits in scholarships/jobs)", "Exact umar (scholarship/job age limits ke liye)")}</h3>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <div><label htmlFor="age-dob" className={labelCls}>{L("Date of birth", "Tareekh-e-paidaish")}</label>
            <input id="age-dob" aria-label="Date of birth" type="date" value={dob} onChange={(e) => setDob(e.target.value)} className={inputCls} /></div>
          <div><label htmlFor="age-on" className={labelCls}>{L("Age on this date (optional)", "Is tareekh par umar (optional)")}</label>
            <input id="age-on" aria-label="Age on date" type="date" value={onDate} onChange={(e) => setOnDate(e.target.value)} className={inputCls} /></div>
        </div>
        {age && <div className={resultCls} role="status"><p className="text-2xl font-extrabold">{age.years} {L("years", "saal")}, {age.months} {L("months", "mahinay")}, {age.days} {L("days", "din")}</p>
          <p className="mt-1 text-sm text-[var(--dim)]">{age.years >= 35 && <strong>{L("Age note: Chancenkarte age points drop after 35 and again after 40 — plan early. ", "Age note: Chancenkarte age points 35 ke baad aur phir 40 ke baad kam hotay hain — jaldi plan karein. ")}</strong>}{L("Scholarships often check age on the deadline date — put the deadline above to be sure. Your date of birth stays in this browser only; nothing is saved or sent.",
            "Scholarships aksar deadline wali tareekh par umar check karti hain — yakeen ke liye oopar deadline likhein. Aap ki tareekh-e-paidaish sirf is browser mein rehti hai; kuch save ya send nahi hota.")}</p></div>}
      </div>
      <div>
        <h3 className="font-bold">{L("Passport validity checker", "Passport validity checker")}</h3>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <div><label htmlFor="pp-exp" className={labelCls}>{L("Passport expiry date", "Passport expiry date")}</label>
            <input id="pp-exp" aria-label="Passport expiry date" type="date" value={expiry} onChange={(e) => setExpiry(e.target.value)} className={inputCls} /></div>
          <div><label htmlFor="pp-travel" className={labelCls}>{L("Travel / return date", "Safar / wapsi ki tareekh")}</label>
            <input id="pp-travel" aria-label="Travel date" type="date" value={travel} onChange={(e) => setTravel(e.target.value)} className={inputCls} /></div>
        </div>
        {passport !== null && (
          <div className={resultCls} role="status">
            <p className={`text-lg font-extrabold ${passport >= 6 ? "text-[var(--teal)]" : "text-[var(--red)]"}`}>
              {passport >= 6
                ? L(`About ${passport.toFixed(1)} months validity left — meets the common 6-month rule.`, `Takreeban ${passport.toFixed(1)} mahinay validity baaki — aam 6-month rule poora hai.`)
                : passport >= 0
                  ? L(`Only about ${passport.toFixed(1)} months left — many countries refuse entry/visa below 6 months. Renew first.`, `Sirf takreeban ${passport.toFixed(1)} mahinay baaki — bohat se mulk 6 mahinay se kam par visa/entry nahi dete. Pehle renew karein.`)
                  : L("Passport expires before your travel date. Renew first.", "Passport safar se pehle expire ho jata hai. Pehle renew karein.")}
            </p>
            <p className="mt-1 text-sm text-[var(--dim)]">{L("Never type your passport number here — only dates. Each country sets its own rule; verify on the official site.", "Yahan passport number kabhi na likhein — sirf dates. Har mulk ka apna rule hai; official site par verify karein.")}</p>
          </div>
        )}
      </div>
    </div>
  );
}

/* ---------- 4. Currency ---------- */
function CurrencyTool({ L }: { L: LFn }) {
  const [amount, setAmount] = useState("90");
  const [code, setCode] = useState("EUR");
  const [rate, setRate] = useState(String(pkrPer("EUR"))); // software ka rate, user badal sakta hai
  const [feePct, setFeePct] = useState("2");
  const a = num(amount), r = num(rate);
  const pkr = a * r;
  const withFee = pkr * (1 + num(feePct) / 100);
  return (
    <div>
      <p className="text-sm leading-relaxed text-[var(--dim)]">
        {L(`Rate software khud batata hai: ${FX_SOURCE}. Ye indicative hai, bank/open-market rate kuch rupay mukhtalif ho sakta hai — chahen to apna bank rate likh kar badal dein.`,
           `Rate software khud batata hai: SBP interbank close 24 Dec 2026, checked ${FX_CHECKED}. Ye indicative hai, bank/open-market rate kuch rupay mukhtalif ho sakta hai — chahen to apna bank rate likh kar badal dein.`)}
      </p>
      <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div><label htmlFor="cur-amt" className={labelCls}>{L("Amount", "Amount")}</label>
          <input id="cur-amt" aria-label="Foreign amount" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} className={inputCls} /></div>
        <div><label htmlFor="cur-code" className={labelCls}>{L("Currency", "Currency")}</label>
          <select id="cur-code" aria-label="Currency" value={code} onChange={(e) => { setCode(e.target.value); setRate(String(pkrPer(e.target.value))); }} className={inputCls}>
            {Object.keys(PKR_PER).filter((c) => c !== "PKR").map((c) => <option key={c} value={c}>{c}</option>)}
          </select></div>
        <div><label htmlFor="cur-rate" className={labelCls}>1 {code} = PKR</label>
          <input id="cur-rate" aria-label="Rate in PKR" inputMode="decimal" value={rate} onChange={(e) => setRate(e.target.value)} placeholder={L("today's rate", "aaj ka rate")} className={inputCls} /></div>
        <div><label htmlFor="cur-fee" className={labelCls}>{L("Bank/card fee %", "Bank/card fee %")}</label>
          <input id="cur-fee" aria-label="Bank fee percent" inputMode="decimal" value={feePct} onChange={(e) => setFeePct(e.target.value)} className={inputCls} /></div>
      </div>
      {r > 0 && a > 0 ? (
        <div className={resultCls} role="status">
          <p className="text-sm">{fmt(a, 2)} {code} × {fmt(r, 2)} = </p>
          <p className="text-3xl font-extrabold">Rs {fmt(pkr * 0.99)} – {fmt(pkr * 1.01)}</p>
          <p className="mt-1 text-xs text-[var(--dim)]">{L(`Range (±1%) because rates move. Software rate: ${FX_SOURCE}. Apna bank rate likhein to woh use hoga.`, `Range (±1%) kyunke rate badalta rehta hai. Software rate: SBP 24 Dec 2026, checked ${FX_CHECKED}. Apna bank rate likhein to woh use hoga.`)}</p>
          <p className="mt-1 text-sm">{L("With bank/card fee", "Bank/card fee ke saath")}: <strong>Rs {fmt(withFee)}</strong> · {L("Reverse", "Ulta hisaab")}: Rs 100,000 = {fmt(100000 / r, 2)} {code}</p>
          <p className="mt-2 text-sm font-semibold text-[var(--amber)]">
            {L("If an agent asks much more than this for the same official fee, ask where the extra goes — in writing, with a government receipt.",
               "Agar agent isi official fee ke is se bohat zyada mangay, poochein extra kahan jata hai — likh kar, government receipt ke saath.")}
          </p>
        </div>
      ) : <p className="mt-3 text-sm text-[var(--dim)]">{L("Amount likhein — rate software ne de diya hai, result khud aye ga.", "Amount likhein — rate software ne de diya hai, result khud aye ga.")}</p>}
    </div>
  );
}

/* ---------- 5. Proof of funds ---------- */
const FUND_TARGETS = [
  { id: "de-study", label: "Germany study blocked account — €11,904 / year (€992/month)", amount: 11904, code: "EUR", note: "Amount since 1 Jan 2025, checked 17 Dec 2026. This money stays yours and returns monthly — it is not a fee. Re-verify on your German mission page before transferring." },
  { id: "de-chance", label: "Germany Chancenkarte — €1,091 / month × 12 = €13,092", amount: 13092, code: "EUR", note: "2026 monthly figure (Make it in Germany). Prove for your whole stay; re-verify before applying." },
  { id: "it-study", label: "Italy study proof of funds — about €10,180 / year (re-verify)", amount: 10180, code: "EUR", note: "Figure from blueprint research — labelled re-verify on the official Italian consulate/university page before relying on it." },
  { id: "custom", label: "My own target", amount: 0, code: "EUR", note: "Type the amount from your official university/embassy page." },
];
function FundsTool({ L }: { L: LFn }) {
  const [targetId, setTargetId] = useState("de-study");
  const [custom, setCustom] = useState("");
  const [have, setHave] = useState("");
  const [monthly, setMonthly] = useState("");
  const [rate, setRate] = useState(String(pkrPer("EUR"))); // software ka rate
  const preset = FUND_TARGETS.find((f) => f.id === targetId) ?? FUND_TARGETS[0]!;
  const target = targetId === "custom" ? num(custom) : preset.amount;
  const shortfall = Math.max(0, target - num(have));
  const months = num(monthly) > 0 ? Math.ceil(shortfall / num(monthly)) : null;
  return (
    <div>
      <p className="text-sm text-[var(--dim)]">{L("No bank details, no account numbers — only amounts you type. Nothing is saved or sent.", "Koi bank details ya account number nahi — sirf amounts jo aap likhein. Kuch save ya send nahi hota.")}</p>
      <div className="mt-3">
        <label htmlFor="fund-target" className={labelCls}>{L("Proof-of-funds target", "Proof-of-funds target")}</label>
        <select id="fund-target" aria-label="Proof of funds target" value={targetId} onChange={(e) => setTargetId(e.target.value)} className={inputCls}>
          {FUND_TARGETS.map((f) => <option key={f.id} value={f.id}>{f.label}</option>)}
        </select>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-3">
        {targetId === "custom" && <div><label htmlFor="fund-custom" className={labelCls}>{L("Target amount", "Target amount")}</label>
          <input id="fund-custom" aria-label="Custom target amount" inputMode="decimal" value={custom} onChange={(e) => setCustom(e.target.value)} className={inputCls} /></div>}
        <div><label htmlFor="fund-have" className={labelCls}>{L("Already saved", "Pehle se saved")}</label>
          <input id="fund-have" aria-label="Already saved" inputMode="decimal" value={have} onChange={(e) => setHave(e.target.value)} placeholder="0" className={inputCls} /></div>
        <div><label htmlFor="fund-monthly" className={labelCls}>{L("Can save monthly", "Mahina save kar saktay hain")}</label>
          <input id="fund-monthly" aria-label="Monthly saving" inputMode="decimal" value={monthly} onChange={(e) => setMonthly(e.target.value)} placeholder="0" className={inputCls} /></div>
        <div><label htmlFor="fund-rate" className={labelCls}>1 {preset.code} = PKR ({L("optional", "optional")})</label>
          <input id="fund-rate" aria-label="Rate in PKR" inputMode="decimal" value={rate} onChange={(e) => setRate(e.target.value)} placeholder={L("today's rate", "aaj ka rate")} className={inputCls} /></div>
      </div>
      {target > 0 && (
        <div className={resultCls} role="status">
          <div className="h-3 overflow-hidden rounded-full bg-[var(--border)]" role="progressbar" aria-valuenow={Math.min(100, (num(have) / target) * 100)} aria-valuemin={0} aria-valuemax={100} aria-label="Funds progress">
            <div className="h-full bg-[#15803d]" style={{ width: `${Math.min(100, (num(have) / target) * 100)}%` }} />
          </div>
          <p className="mt-2 text-lg font-extrabold">
            {shortfall <= 0
              ? L("Target reached — now keep the money traceable and do not borrow-and-return; embassies check history.", "Target poora — ab paisa traceable rakhein aur borrow-and-return na karein; embassies history check karti hain.")
              : L(`Shortfall: ${fmt(shortfall)} ${preset.code}${num(rate) > 0 ? ` (about Rs ${fmt(shortfall * num(rate))})` : ""}`, `Kami: ${fmt(shortfall)} ${preset.code}${num(rate) > 0 ? ` (takreeban Rs ${fmt(shortfall * num(rate))})` : ""}`)}
          </p>
          {shortfall > 0 && months !== null && <p className="mt-1 text-sm">{L(`At this saving speed: about ${months} month(s) to reach the target. Start the account/history early — sudden large deposits are a top refusal reason.`,
            `Is saving speed par target tak takreeban ${months} mahinay. Account/history jaldi shuru karein — achanak bari deposits refusal ki sab se bari wajah hain.`)}</p>}
        </div>
      )}
      <SourceNote L={L}>{preset.note}</SourceNote>
    </div>
  );
}

/* ---------- 6. Chancenkarte ---------- */
function ChancenkarteTool({ L }: { L: LFn }) {
  const [recognition, setRecognition] = useState(0);
  const [german, setGerman] = useState(0);
  const [english, setEnglish] = useState(0);
  const [experience, setExperience] = useState(0);
  const [age, setAge] = useState(0);
  const [shortage, setShortage] = useState(0);
  const [stay, setStay] = useState(0);
  const [partner, setPartner] = useState(0);
  const [basic, setBasic] = useState({ qual: false, lang: false });
  const total = recognition + german + english + experience + age + shortage + stay + partner;
  const Row = ({ label, value, set, options }: { label: string; value: number; set: (n: number) => void; options: { label: string; points: number }[] }) => (
    <fieldset className="mt-4">
      <legend className="text-sm font-semibold">{label}</legend>
      <div className="mt-1.5 flex flex-wrap gap-2">
        {options.map((o) => (
          <button key={o.label} type="button" aria-pressed={value === o.points && (o.points !== 0 || true)}
            aria-label={`${label}: ${o.label}`}
            onClick={() => set(o.points)}
            className={`rounded-full border px-3 py-2 text-sm font-semibold ${value === o.points ? "border-[#1d4ed8] bg-[#1d4ed8] text-white dark:border-[#a67c1f] dark:bg-[#a67c1f] dark:text-[#0b1220]" : "border-[var(--border)]"}`}>
            {o.label} · {o.points}
          </button>
        ))}
      </div>
    </fieldset>
  );
  return (
    <div>
      <StructuredText force className="text-sm leading-relaxed text-[var(--dim)]" text={L("Germany's Opportunity Card: come for up to 1 year to look for qualified work, no job offer needed. Two doors: fully recognised qualification (no points), or points route below — minimum 6 points.",
           "Germany ki Opportunity Card: baghair job offer ke 1 saal tak qualified kaam dhoondhne ayen. Do darwazay: fully recognised qualification (points nahi), ya neeche wala points route — kam az kam 6 points.")} />
      <div className="mt-3 space-y-2">
        <label className="flex items-start gap-3 rounded-2xl border border-[var(--border)] p-3.5">
          <input type="checkbox" checked={basic.qual} aria-label="Recognised qualification in home country"
            onChange={(e) => setBasic({ ...basic, qual: e.target.checked })} className="mt-1 h-5 w-5 accent-[#15803d]" />
          <span className="text-sm font-semibold">{L("Basic requirement 1: degree, or vocational training of at least 2 years, recognised in the country where I earned it",
            "Basic requirement 1: degree, ya kam az kam 2 saal ki vocational training, jo us mulk mein recognised ho jahan hasil ki")}</span>
        </label>
        <label className="flex items-start gap-3 rounded-2xl border border-[var(--border)] p-3.5">
          <input type="checkbox" checked={basic.lang} aria-label="German A1 or English B2"
            onChange={(e) => setBasic({ ...basic, lang: e.target.checked })} className="mt-1 h-5 w-5 accent-[#15803d]" />
          <span className="text-sm font-semibold">{L("Basic requirement 2: German A1 or English B2", "Basic requirement 2: German A1 ya English B2")}</span>
        </label>
      </div>
      <Row label={L("Partial recognition in Germany", "Germany mein partial recognition")} value={recognition} set={setRecognition}
        options={[{ label: L("No", "Nahi"), points: 0 }, { label: L("Yes, partial equivalence found", "Haan, partial equivalence mili"), points: 4 }]} />
      <Row label={L("German language", "German zaban")} value={german} set={setGerman}
        options={[{ label: L("Below A2", "A2 se neeche"), points: 0 }, { label: "A2", points: 1 }, { label: "B1", points: 2 }, { label: "B2+", points: 3 }]} />
      <Row label={L("English C1 or native", "English C1 ya native")} value={english} set={setEnglish}
        options={[{ label: L("No", "Nahi"), points: 0 }, { label: L("Yes", "Haan"), points: 1 }]} />
      <Row label={L("Work experience in your field (after qualification)", "Apne field mein work experience (qualification ke baad)")} value={experience} set={setExperience}
        options={[{ label: L("Under 2 years", "2 saal se kam"), points: 0 }, { label: L("2+ yrs in last 5", "Last 5 mein 2+ saal"), points: 2 }, { label: L("5+ yrs in last 7", "Last 7 mein 5+ saal"), points: 3 }]} />
      <Row label={L("Age when applying", "Apply karte waqt umar")} value={age} set={setAge}
        options={[{ label: L("Over 40", "40 se zyada"), points: 0 }, { label: "36–40", points: 1 }, { label: L("35 or younger", "35 ya kam"), points: 2 }]} />
      <Row label={L("Qualification in a shortage occupation", "Qualification shortage occupation mein")} value={shortage} set={setShortage}
        options={[{ label: L("No / not sure", "Nahi / pata nahi"), points: 0 }, { label: L("Yes", "Haan"), points: 1 }]} />
      <Row label={L("Legal stay in Germany 6+ months in last 5 years (not tourist)", "Last 5 saal mein Germany mein 6+ mahinay legal stay (tourist nahi)")} value={stay} set={setStay}
        options={[{ label: L("No", "Nahi"), points: 0 }, { label: L("Yes", "Haan"), points: 1 }]} />
      <Row label={L("Spouse/partner also qualifies and moves with you", "Spouse/partner bhi qualify karta hai aur saath jata hai")} value={partner} set={setPartner}
        options={[{ label: L("No", "Nahi"), points: 0 }, { label: L("Yes", "Haan"), points: 1 }]} />
      <div className={resultCls} role="status">
        <p className="text-3xl font-extrabold">{total} / 6 {L("points needed", "points chahiye")}</p>
        <StructuredText force className="mt-1 text-sm leading-relaxed font-semibold" text={!basic.qual || !basic.lang
            ? L("First complete both basic requirements — points do not count without them.", "Pehle dono basic requirements poori karein — un ke baghair points nahi chaltay.")
            : total >= 6
              ? L("Points threshold reached on your answers. Every point must be proved with certificates at the appointment, and you must show about €1,091/month for your stay. Run the official Self-Check before applying.",
                  "Aap ke jawabaat par points threshold poora hai. Har point appointment par certificates se prove karna hoga, aur stay ke liye takreeban €1,091/mahina dikhana hoga. Apply se pehle official Self-Check lazmi karein.")
              : L(`You need ${6 - total} more point(s). Fastest honest gains: German B1 (+2), experience proof, or partial recognition (+4).`,
                  `Aap ko ${6 - total} aur point(s) chahiye. Sab se tez sachay tareeqay: German B1 (+2), experience proof, ya partial recognition (+4).`)} />
      </div>
      <SourceNote L={L} facts={genericDeadlineFee("No single fixed deadline is confirmed here — Germany Opportunity Card timing depends on the German mission appointment and your documents; check the official page before applying.", "Germany national visa fee is normally €75 — verify the exact fee on the official mission page before paying. The €1,091/month funds proof is not the applying fee.")} href="https://www.make-it-in-germany.com/en/visa-recognition/opportunity-card">
        {L("Official points table (Residence Act §20b) via Make it in Germany, checked 17 Dec 2026. Rules can change by regulation — official source prevails.",
           "Official points table (Residence Act §20b) Make it in Germany se, 17 Dec 2026 check. Rules badal saktay hain — official source hi final hai.")}
      </SourceNote>
    </div>
  );
}

/* ---------- 7. Deadline calendar ---------- */
function DeadlinesTool({ L }: { L: LFn }) {
  const [query, setQuery] = useState("");
  const [showAllDeadlines, setShowAllDeadlines] = useState(false);
  const savedAnswers = useMemo(() => loadEligibilityAnswers("study"), []);
  const quadT = (q: Quad) => L(q[0], q[1]);
  const rows = useMemo(() => STUDY
    .map((s) => ({ s, days: daysUntil(s.deadline),
      verdict: studyEligibility(s, savedAnswers ?? {}, quadT) }))
    /* Eligibility gate: with saved answers, open routes this person
       is not eligible for are hidden here too. Closed/not-open
       warnings stay, labelled not eligible, so no agent can sell
       them. Without answers everything is "check official page". */
    .filter(({ s, verdict }) => !eligibilityHidesRoute(!!savedAnswers, verdict.state, showAllDeadlines,
      ["closed", "discontinued", "not-open-pakistan"].includes(effectiveStatus(s))))
    .filter(({ s }) => !query || `${s.title} ${s.country}`.toLowerCase().includes(query.toLowerCase()))
    // Near-deadline first; no-confirmed-deadline next; passed deadlines last.
    .sort((a, b) => deadlineSortKey(a.s) - deadlineSortKey(b.s)),
  [query, savedAnswers, showAllDeadlines]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div>
      <label htmlFor="dl-search" className={labelCls}>{L("Search deadlines", "Deadlines search karein")}</label>
      <input id="dl-search" aria-label="Search deadlines" value={query} onChange={(e) => setQuery(e.target.value)}
        placeholder={L("e.g. Hungary, Erasmus, KAUST…", "masalan Hungary, Erasmus, KAUST…")} className={inputCls} />
      <p className="mt-3 rounded-2xl bg-[var(--surface2)] p-3.5 text-base font-bold leading-relaxed" role="status">
        {showAllDeadlines && savedAnswers ? showAllEligibilityBanner(quadT) : eligibilityBanner(!!savedAnswers, quadT)}
      </p>
      <button type="button" aria-label={L("Show all deadlines — every country", "Saari deadlines dikhayein — har mulk ki")}
        onClick={() => { setShowAllDeadlines(true); setQuery(""); }}
        className={`${btnCls} mt-3`}>
        {L(`Show all deadlines — every country (${STUDY.length})`, `Saari deadlines dikhayein — har mulk ki (${STUDY.length})`)}
      </button>
      <ul className="mt-4 space-y-2">
        {rows.map(({ s, days, verdict }) => (
          <li key={s.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border)] p-3.5">
            <div className="min-w-0">
              <p className="font-bold">{displayTitle(s)}</p>
              <span className={`mt-1.5 inline-block ${eligibilityBadgeClass(savedAnswers ? verdict.state : "check")}`}>{eligibilityBadge(savedAnswers ? verdict.state : "check", quadT)}</span>
              <p className="text-sm text-[var(--dim)]">{s.country} · {s.deadline ? `${effectiveStatus(s) === "not-open-pakistan" ? L("Eligible-country closing date", "Eligible mulkon ki closing date") : L("Deadline", "Deadline")} ${s.deadline}${isExpired(s.deadline) ? ` — ${L("passed (CLOSED)", "guzar gayi (BAND)")}` : ""}` : `${effectiveStatus(s) === "discontinued" ? L("Discontinued — no deadline.", "Discontinued — koi deadline nahi.") : L("Deadline not confirmed — check official page.", "Deadline confirm nahi — official page check karein.")} ${s.deadlineNote}`}</p>
              <ListingWarning warning={s.warning} className="mt-2 text-sm" />
              <DeadlineFeeBox facts={studyDeadlineFee(s)} L={L} compact className="mt-2" />
              <a href={s.url} target="_blank" rel="noreferrer" className="text-sm font-bold text-[var(--teal)] underline">
                {L("Official page", "Official page")} · {L("last checked", "last checked")} {s.lastChecked}
              </a>
            </div>
            <span className={`shrink-0 rounded-full px-3 py-1.5 text-sm font-extrabold ${days === null ? "bg-[var(--surface2)]" : days < 0 ? "bg-[#b3261e]/10 text-[var(--red)]" : days <= 30 ? "bg-[#a67c1f]/20 text-[var(--amber)]" : "bg-[#15803d]/15 text-[var(--teal)]"}`}>
              {effectiveStatus(s) === "discontinued" ? L("DISCONTINUED — do not apply", "DISCONTINUED — apply na karein")
                : effectiveStatus(s) === "not-open-pakistan" ? L("UPCOMING for eligible countries — not open to Pakistan", "Eligible mulkon ke liye UPCOMING — Pakistan ke liye open nahi")
                : days !== null && days < 0 ? L("CLOSED — deadline passed", "BAND — deadline guzar gayi")
                : effectiveStatus(s) === "closed" ? L("Closed now — next cycle", "Abhi band — agla cycle")
                : effectiveStatus(s) === "upcoming" ? L("Upcoming — dates not announced", "Upcoming — dates announce nahi huin")
                : days === null ? L("Deadline not confirmed", "Deadline confirm nahi")
                : days === 0 ? L("Deadline today", "Deadline aaj hai")
                : `${days} ${L("days left", "din baaki")}`}
            </span>
          </li>
        ))}
        {rows.length === 0 && <li className="py-6 text-center font-semibold text-[var(--dim)]">{showAllDeadlines
          ? L("No deadline matches that search — show all is on, so nothing is hidden. Clear the search to see every country's deadlines.", "Us search par koi deadline match nahi — show all on hai, is liye kuch chhupa nahi. Har mulk ki deadlines dekhne ke liye search clear karein.")
          : L("No eligible deadline to show for your answers/search. Ineligible open routes are hidden until you tap show all above — or improve the missing piece (IELTS, marks/GPA, qualification) and check again.", "Aap ke jawabon/search ke liye dikhane ko koi eligible deadline nahi. Ineligible open routes oopar show all dabane tak chhupaye gaye hain — ya kami puri karke (IELTS, marks/GPA, qualification) dobara check karein.")}</li>}
      </ul>
      <button type="button" className={`${btnCls} mt-4`}
        onClick={() => downloadIcs("scholarship-deadlines.ics", rows.filter((r) => r.s.deadline && !isExpired(r.s.deadline) && effectiveStatus(r.s) === "open").map((r) => ({ date: r.s.deadline!, title: `Deadline: ${r.s.title}`, description: `${studyDeadlineFee(r.s).deadline} Applying fee: ${studyDeadlineFee(r.s).applicationFee}${r.s.warning ? ` ${r.s.warning}` : ""}` })))}>
        {L("Add deadlines to my phone calendar (.ics)", "Deadlines phone calendar mein jorein (.ics)")}
      </button>
      <SourceNote L={L}>{L("Only verified deadlines from our catalogue are counted down. 'TBA' items show the official pattern — never trust an agent's invented closing date.",
        "Sirf catalogue ki verified deadlines countdown hoti hain. 'TBA' par official pattern dikhta hai — agent ki banayi closing date par kabhi bharosa na karein.")}</SourceNote>
    </div>
  );
}

/* ---------- 8. Country compare ---------- */
const COMPARE: Record<string, { cost: string; language: string; study: string; work: string; note: string }> = {
  Germany: { cost: "Medium — blocked account €11,904/yr proof", language: "German helps hugely; English programmes exist", study: "Many public universities low/no tuition — verify per programme", work: "Chancenkarte + Ausbildung routes; recognition matters", note: "Best value if you learn German." },
  Hungary: { cost: "Low–Medium", language: "English programmes common", study: "Stipendium Hungaricum: tuition-free + stipend (both portals close 1 Feb 2027 — HEC Pakistan 16:00 PKT, Tempus Hungary 14:00 CET; both portals mandatory, HAT/USAT minimum 50%)", work: "Smaller job market than Germany", note: "Strongest scholarship door right now." },
  "Turkey (Türkiye)": { cost: "Low–Medium", language: "Turkish for most jobs; English programmes exist", study: "Türkiye Scholarships — IsDB Joint 2027 announced (applications 10 Jan–20 Feb 2027); general 2027 call not published yet, check official site", work: "Work permit via employer", note: "Culturally familiar, affordable." },
  Italy: { cost: "Medium — funds proof about €10,180/yr (re-verify)", language: "Italian needed for most work", study: "DSU regional scholarships; MAECI not open to Pakistan 2026/27", work: "Seasonal/work routes are quota-based — verify officially", note: "Do not buy MAECI dreams from agents." },
  "United Kingdom": { cost: "High — fees + health surcharge in GOV.UK flow", language: "English", study: "World-class but expensive; scholarships competitive", work: "Sponsored work visas; salary thresholds apply", note: "Visitor visa £135/6 months — apply on GOV.UK only." },
  "United Arab Emirates": { cost: "Medium–High living cost", language: "English + Urdu widely spoken", study: "Private universities, fees vary", work: "Employer-sponsored; verify offer + contract before paying anyone", note: "Tourist visa is sponsor-applied (AED 210/30d figure — re-verify)." },
  "Saudi Arabia": { cost: "Medium; employer often covers housing (check contract)", language: "Arabic helps; English/Urdu common at work", study: "KAUST fellowship for research masters/PhD", work: "Largest Gulf demand via BEOE/OEC + Protector route", note: "Never pay lakhs without Permission Number + receipts." },
  Qatar: { cost: "High living cost", language: "English widely used", study: "Qatar University / HBKU scholarships (verify deadlines)", work: "Employer-sponsored", note: "Small, rich, competitive." },
};
function CompareTool({ L }: { L: LFn }) {
  const names = Object.keys(COMPARE);
  const [a, setA] = useState("Germany");
  const [b, setB] = useState("Hungary");
  const rows: [string, (c: (typeof COMPARE)[string]) => string][] = [
    [L("Cost level", "Kharcha level"), (c) => c.cost],
    [L("Language reality", "Zaban ki haqeeqat"), (c) => c.language],
    [L("Study door", "Study darwaza"), (c) => c.study],
    [L("Work door", "Work darwaza"), (c) => c.work],
    [L("Honest note", "Sachhi note"), (c) => c.note],
  ];
  return (
    <div>
      <div className="grid grid-cols-2 gap-3">
        <div><label htmlFor="cmp-a" className={labelCls}>{L("Country 1", "Mulk 1")}</label>
          <select id="cmp-a" aria-label="Country 1" value={a} onChange={(e) => setA(e.target.value)} className={inputCls}>
            {names.map((n) => <option key={n} value={n}>{n}</option>)}</select></div>
        <div><label htmlFor="cmp-b" className={labelCls}>{L("Country 2", "Mulk 2")}</label>
          <select id="cmp-b" aria-label="Country 2" value={b} onChange={(e) => setB(e.target.value)} className={inputCls}>
            {names.map((n) => <option key={n} value={n}>{n}</option>)}</select></div>
      </div>
      <div className="mt-4 overflow-hidden rounded-2xl border border-[var(--border)]">
        <table className="w-full text-left text-sm">
          <thead><tr className="bg-[var(--surface2)]"><th className="p-3 font-bold">{L("Compare", "Muqabla")}</th><th className="p-3 font-bold">{a}</th><th className="p-3 font-bold">{b}</th></tr></thead>
          <tbody>
            {rows.map(([label, get]) => (
              <tr key={label} className="border-t border-[var(--border)] align-top">
                <th className="p-3 font-semibold">{label}</th>
                <td className="p-3">{get(COMPARE[a]!)}</td>
                <td className="p-3">{get(COMPARE[b]!)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <SourceNote L={L}>{L("Qualitative guidance from our verified catalogue (checked 16–17 Dec 2026), not a ranking or promise. Work rights and post-study rules change — confirm on the official country page in your guide before deciding.",
        "Yeh hamari verified catalogue se qualitative guidance hai (16–17 Dec 2026 check), koi ranking ya wada nahi. Work rights aur post-study rules badaltay hain — faislay se pehle guide ke official country page par confirm karein.")}</SourceNote>
    </div>
  );
}

/* ---------- 9. Salary vs living ---------- */
function SalaryTool({ L }: { L: LFn }) {
  // MASALAN example numbers taake result pehle se nazar aye — apne offer letter ke numbers likhein.
  const [salary, setSalary] = useState("2500");
  const [rent, setRent] = useState("600");
  const [food, setFood] = useState("400");
  const [transport, setTransport] = useState("150");
  const [other, setOther] = useState("150");
  const [remit, setRemit] = useState("1000");
  const s = num(salary);
  const costs = num(rent) + num(food) + num(transport) + num(other);
  const left = s - costs;
  const fields: [string, string, (v: string) => void][] = [
    [L("Monthly salary (offer letter)", "Mahina salary (offer letter)"), salary, setSalary],
    [L("Rent / accommodation", "Kiraya / rehaish"), rent, setRent],
    [L("Food", "Khana"), food, setFood],
    [L("Transport", "Transport"), transport, setTransport],
    [L("Other (phone, fees…)", "Doosra (phone, fees…)"), other, setOther],
    [L("Want to send home", "Ghar bhejna hai"), remit, setRemit],
  ];
  return (
    <div>
      <StructuredText force className="text-sm text-[var(--dim)]" text={L("Neeche MASALAN numbers hain taake hisaab samajh aye — apne asal offer letter aur check kiye kiraye ke numbers likhein. Sab boxes mein ek hi currency (masalan AED ya SAR). Hum salary/kharcha invent nahi karte.",
        "Neeche MASALAN numbers hain taake hisaab samajh aye — apne asal offer letter aur check kiye kiraye ke numbers likhein. Sab boxes mein ek hi currency (masalan AED ya SAR). Hum salary/kharcha invent nahi karte.")} />
      <div className="mt-3 grid grid-cols-2 gap-3">
        {fields.map(([label, value, set]) => (
          <div key={label}><label htmlFor={`sal-${label}`} className={labelCls}>{label}</label>
            <input id={`sal-${label}`} aria-label={label} inputMode="decimal" value={value} onChange={(e) => set(e.target.value)} placeholder="0" className={inputCls} /></div>
        ))}
      </div>
      {s > 0 && (
        <div className={resultCls} role="status">
          <p className="text-lg font-extrabold">{L("Left after living costs", "Rehne ke kharchon ke baad baaki")}: {fmt(left)} ({s > 0 ? Math.round((left / s) * 100) : 0}% {L("of salary", "salary ka")})</p>
          <p className="mt-1 text-sm leading-relaxed">
            {left < 0
              ? L("This offer does not cover living costs — renegotiate or walk away. Do not pay an agent for a job that loses money.", "Yeh offer rehne ke kharchay poora nahi karti — dobara baat karein ya chhor dein. Nuqsan wali job ke liye agent ko paisay na dein.")
              : num(remit) > 0 && left < num(remit)
                ? L(`You can send home at most ${fmt(left)} — less than your ${fmt(num(remit))} goal. Check if housing/food is employer-paid in the contract.`,
                    `Aap zyada se zyada ${fmt(left)} ghar bhej saktay hain — aap ke ${fmt(num(remit))} goal se kam. Contract mein check karein rehaish/khana employer deta hai ya nahi.`)
                : L("Workable on these numbers. Still verify the employer, Permission Number and contract before paying anything.", "In numbers par kaam chal sakta hai. Phir bhi kuch pay karne se pehle employer, Permission Number aur contract verify karein.")}
          </p>
        </div>
      )}
    </div>
  );
}

/* ---------- 10. Backward timeline ---------- */
function TimelineTool({ L }: { L: LFn }) {
  const [goal, setGoal] = useState("");
  const [kind, setKind] = useState("study");
  const steps = useMemo(() => {
    if (!goal) return [];
    const base = new Date(`${goal}T00:00:00`);
    if (Number.isNaN(base.getTime())) return [];
    const fmtD = (d: Date) => d.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
    const minus = (days: number) => { const d = new Date(base); d.setDate(d.getDate() - days); return fmtD(d); };
    const plans: Record<string, [number, string][]> = {
      study: [
        [180, L("Shortlist programmes; start IELTS/language prep; passport valid 6+ months", "Programmes shortlist; IELTS/language tayyari shuru; passport 6+ mahinay valid")],
        [150, L("Transcripts, degree attestation (HEC/IBCC where required), reference letters", "Transcripts, degree attestation (HEC/IBCC jahan lazmi), reference letters")],
        [120, L("SOP in your own words; scholarship applications submitted", "SOP apne alfaaz mein; scholarship applications submit")],
        [90, L("Admission decision; proof-of-funds / blocked account arranged", "Admission decision; proof-of-funds / blocked account tayyar")],
        [60, L("Visa application on official portal + appointment booked", "Official portal par visa application + appointment book")],
        [30, L("Biometrics done; keep travel refundable until visa approved", "Biometrics ho jayein; visa approve honay tak travel refundable rakhein")],
        [7, L("Documents packed, copies saved, accommodation confirmed", "Documents pack, copies save, rehaish confirm")],
        [0, L("Intake / travel date", "Intake / travel date")],
      ],
      work: [
        [120, L("Verify job on BEOE/OEC/EURES or direct employer; check licence + Permission Number", "BEOE/OEC/EURES ya direct employer par job verify; licence + Permission Number check")],
        [90, L("CV ready; interview; signed contract — read salary, hours, housing", "CV tayyar; interview; signed contract — salary, hours, rehaish parhein")],
        [60, L("Medical (approved centre), police certificate, insurance", "Medical (approved centre), police certificate, insurance")],
        [45, L("Work visa process via official channel; fees only with receipts", "Official channel se work visa; fees sirf receipts ke saath")],
        [21, L("Protector registration + briefing (Pakistan route)", "Protector registration + briefing (Pakistan route)")],
        [7, L("Ticket, contract copy, emergency contacts saved", "Ticket, contract copy, emergency contacts save")],
        [0, L("Joining / travel date", "Joining / travel date")],
      ],
      visit: [
        [90, L("Check official visit rules, passport validity and exact fee on the official site", "Official visit rules, passport validity aur exact fee official site par check karein")],
        [60, L("Bank statement history ready; travel plan and stay proof honest and matching", "Bank statement history tayyar; travel plan aur stay proof sachha aur matching")],
        [45, L("Submit yourself on the official portal; book biometrics only through official channel", "Official portal par khud submit karein; biometrics sirf official channel se book karein")],
        [21, L("Keep travel refundable until visa is approved; never buy fake bookings", "Visa approve honay tak travel refundable rakhein; jaali bookings kabhi na khareedein")],
        [7, L("Copies saved, insurance active, return plan clear", "Copies save, insurance active, wapsi plan saaf")],
        [0, L("Travel date", "Travel date")],
      ],
      business: [
        [60, L("Host invitation, company papers and event registration ready", "Host invitation, company papers aur event registration tayyar")],
        [45, L("Submit yourself on the official portal; biometrics only through official channel", "Official portal par khud submit karein; biometrics sirf official channel se")],
        [14, L("Travel plan, hotel and return plan matching documents", "Travel plan, hotel aur wapsi plan documents se match")],
        [0, L("Travel date", "Travel date")],
      ],
      family: [
        [180, L("Relationship certificates attested/translated where officially asked; sponsor status/income ready", "Rishta certificates attested/translated jahan officially manga jaye; sponsor status/income tayyar")],
        [120, L("Language test if your route asks; funds history ready", "Language test agar route mangay; funds history tayyar")],
        [60, L("Submit yourself on the official portal; keep every receipt", "Official portal par khud submit karein; har receipt mehfooz rakhein")],
        [0, L("Travel / joining date", "Travel / joining date")],
      ],
      medical: [
        [45, L("Hospital acceptance letter with treatment and estimated cost ready", "Hospital acceptance letter ilaaj aur estimated cost ke saath tayyar")],
        [30, L("Funds/insurance proof for treatment, stay and return ready", "Ilaaj, stay aur wapsi ke funds/insurance saboot tayyar")],
        [21, L("Submit yourself on the official portal (urgent care: contact hospital/embassy officially at once)", "Official portal par khud submit karein (urgent ilaaj: hospital/embassy se official rabta foran karein)")],
        [0, L("Treatment / travel date", "Ilaaj / travel date")],
      ],
      transit: [
        [30, L("Onward ticket and destination visa confirmed", "Onward ticket aur manzil visa confirm")],
        [21, L("Check transit rule for your passport on official site and with airline", "Apne passport ka transit rule official site aur airline se check karein")],
        [7, L("Itinerary, hotel if leaving airport, copies saved", "Itinerary, hotel agar airport se bahir jana hai, copies save")],
        [0, L("Travel date", "Travel date")],
      ],
  hajj: [
        [180, L("Watch MoRA/Nusuk official announcements; passport and health papers ready", "MoRA/Nusuk official announcements dekhein; passport aur health papers tayyar")],
        [120, L("Save toward official cost; never pay for guaranteed seat or free permit", "Official cost ke liye bachayein; guaranteed seat ya free permit ke paisay kabhi na dein")],
        [60, L("Book only through Pak Hajj app / Nusuk / official route; package must appear officially", "Sirf Pak Hajj app / Nusuk / official route se book karein; package officially nazar aana chahiye")],
        [30, L("Vaccination/health, hotel distance in walking minutes, transport confirmed in writing", "Vaccination/health, hotel paidal minutes, transport likh kar confirm")],
        [7, L("Permits, copies, emergency contacts and family plan saved", "Permits, copies, emergency contacts aur family plan save")],
        [0, L("Departure date", "Departure date")],
      ],
    };
    return (plans[kind] ?? plans.study!).map(([d, what]) => ({ when: minus(d), iso: new Date(base.getTime() - d * 86400000).toISOString().slice(0, 10), what, past: minus(d) && new Date(base.getTime() - d * 86400000) < new Date() && d > 0 }));
  }, [goal, kind, L]);
  return (
    <div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div><label htmlFor="tl-kind" className={labelCls}>{L("I am planning for", "Main planning kar raha hoon")}</label>
          <select id="tl-kind" aria-label="Planning type" value={kind} onChange={(e) => setKind(e.target.value)} className={inputCls}>
            <option value="study">{L("Study intake", "Study intake")}</option>
            <option value="work">{L("Job joining", "Job joining")}</option>
            <option value="visit">{L("Visit travel", "Visit travel")}</option>
            <option value="business">{L("Business travel", "Business travel")}</option>
            <option value="family">{L("Family / spouse", "Family / spouse")}</option>
            <option value="medical">{L("Medical travel", "Medical travel")}</option>
            <option value="transit">{L("Transit travel", "Transit travel")}</option>
            <option value="hajj">{L("Hajj / Umrah departure", "Hajj / Umrah departure")}</option>
          </select></div>
        <div><label htmlFor="tl-goal" className={labelCls}>{L("Target date", "Target date")}</label>
          <input id="tl-goal" aria-label="Target date" type="date" value={goal} onChange={(e) => setGoal(e.target.value)} className={inputCls} /></div>
      </div>
      {steps.length > 0 ? (
        <>
          <ol className="mt-4 space-y-2">
            {steps.map((s) => (
              <li key={s.what} className={`flex flex-wrap gap-x-3 rounded-xl px-3.5 py-2.5 text-sm ${s.past ? "bg-[#b3261e]/5" : "bg-[var(--surface2)]"}`}>
                <strong className="shrink-0">{s.when}</strong>
                <span>{s.what}{s.past ? ` — ${L("date passed: do this first, today", "date guzar gayi: yeh pehle, aaj hi karein")}` : ""}</span>
              </li>
            ))}
          </ol>
          <button type="button" className={`${btnCls} mt-4`}
            onClick={() => downloadText("my-timeline.txt", steps.map((s) => `${s.when} — ${s.what}`).join("\n"))}>
            {L("Download my timeline (.txt)", "Meri timeline download karein (.txt)")}
          </button>
          <button type="button" className="ml-2 mt-4 rounded-xl border border-[var(--border)] px-4 py-3 font-bold"
            onClick={() => downloadIcs("my-timeline.ics", steps.map((s) => ({ date: s.iso, title: s.what })))}>
            {L("Add to phone calendar (.ics)", "Phone calendar mein jorein (.ics)")}
          </button>
        </>
      ) : <p className="mt-3 text-sm text-[var(--dim)]">{L("Pick your target date — we count backwards so nothing is left to the last week.", "Apni target date choose karein — hum peeche se gin kar plan banatay hain taake kuch aakhri haftay par na rahay.")}</p>}
    </div>
  );
}

/* ---------- 11. Schengen 90/180 ---------- */
function SchengenTool({ L }: { L: LFn }) {
  const [trips, setTrips] = useState<{ entry: string; exit: string }[]>([{ entry: "", exit: "" }]);
  const [plannedEntry, setPlannedEntry] = useState("");
  const result = useMemo(() => {
    const day = 86400000;
    const stays = trips
      .map((t) => ({ e: new Date(`${t.entry}T00:00:00`).getTime(), x: new Date(`${t.exit}T00:00:00`).getTime() }))
      .filter((t) => Number.isFinite(t.e) && Number.isFinite(t.x) && t.x >= t.e);
    if (stays.length === 0 && !plannedEntry) return null;
    const ref = plannedEntry ? new Date(`${plannedEntry}T00:00:00`).getTime() : Date.now();
    if (!Number.isFinite(ref)) return null;
    const windowStart = ref - 179 * day;
    let used = 0;
    for (const s of stays) {
      const from = Math.max(s.e, windowStart);
      const to = Math.min(s.x, ref);
      if (to >= from) used += Math.round((to - from) / day) + 1;
    }
    return { used, left: Math.max(0, 90 - used) };
  }, [trips, plannedEntry]);
  return (
    <div>
      <p className="text-sm leading-relaxed text-[var(--dim)]">
        {L("Schengen short-stay rule: maximum 90 days in any 180-day period. Entry and exit days both count. Add your past trips to see how many days you have left.",
           "Schengen short-stay rule: kisi bhi 180 din mein zyada se zyada 90 din. Entry aur exit dono din ginay jatay hain. Apni purani trips jor kar dekhein kitnay din baaki hain.")}
      </p>
      <div className="mt-3 space-y-2">
        {trips.map((t, i) => (
          <div key={i} className="grid grid-cols-2 gap-3">
            <div><label htmlFor={`sch-e-${i}`} className={labelCls}>{L("Entry date", "Entry date")} {i + 1}</label>
              <input id={`sch-e-${i}`} aria-label={`Trip ${i + 1} entry date`} type="date" value={t.entry}
                onChange={(e) => setTrips(trips.map((x, j) => j === i ? { ...x, entry: e.target.value } : x))} className={inputCls} /></div>
            <div><label htmlFor={`sch-x-${i}`} className={labelCls}>{L("Exit date", "Exit date")} {i + 1}</label>
              <input id={`sch-x-${i}`} aria-label={`Trip ${i + 1} exit date`} type="date" value={t.exit}
                onChange={(e) => setTrips(trips.map((x, j) => j === i ? { ...x, exit: e.target.value } : x))} className={inputCls} /></div>
          </div>
        ))}
      </div>
      <button type="button" className="mt-3 rounded-xl border border-[var(--border)] px-4 py-2.5 font-semibold"
        onClick={() => setTrips([...trips, { entry: "", exit: "" }])}>+ {L("Add trip", "Trip jorein")}</button>
      <div className="mt-3 max-w-xs">
        <label htmlFor="sch-plan" className={labelCls}>{L("Planned next entry (optional)", "Agli planned entry (optional)")}</label>
        <input id="sch-plan" aria-label="Planned entry date" type="date" value={plannedEntry} onChange={(e) => setPlannedEntry(e.target.value)} className={inputCls} />
      </div>
      {result && (
        <div className={resultCls} role="status">
          <p className="text-2xl font-extrabold">{result.used} {L("days used", "din istemal")} · {result.left} {L("days left", "din baaki")}</p>
          <p className="mt-1 text-sm">{result.left <= 0
            ? L("You have used the full 90 days in this window — entering again now risks refusal/ban. Wait until old days fall out of the 180-day window.",
                "Is window mein pooray 90 din istemal ho gaye — ab dobara entry par refusal/ban ka risk hai. Purane din 180-day window se bahar honay ka intezar karein.")
            : L("Count carefully and keep boarding passes/stamps. Border officers decide entry; this is a planning aid, not permission.",
                "Ehtiyaat se ginein aur boarding pass/stamps sambhal kar rakhein. Entry ka faisla border officer ka hota hai; yeh planning help hai, permission nahi.")}</p>
        </div>
      )}
      <SourceNote L={L} facts={genericDeadlineFee("Schengen short-stay: apply no earlier than 6 months and normally no later than 15 calendar days before travel; decisions normally take about 15 calendar days — check the exact consulate/VFS page.", "Schengen short-stay visa fee is normally €90 for adults and €45 for children aged 6–12 — verify exemptions and service charges on the official page before paying.")} href="https://home-affairs.ec.europa.eu/policies/schengen/visa-policy/applying-schengen-visa_en?prefLang=de">
        {L("90/180 rule: European Commission Schengen visa policy (checked 16 Dec 2026).", "90/180 rule: European Commission Schengen visa policy (16 Dec 2026 check).")}
      </SourceNote>
    </div>
  );
}

/* ---------- 12. Interview practice ---------- */
const INTERVIEW: Record<string, { q: string; tip: string }[]> = {
  study: [
    { q: "Why this course, and why this university?", tip: "Name 2–3 real modules/facilities from the programme page and link them to your past studies. Generic praise sounds copied." },
    { q: "Why not study this in Pakistan?", tip: "Give a specific gap (specialisation, lab, accreditation) — never insult your own country or say 'to settle abroad' if the visa is temporary." },
    { q: "Who is paying, and what is their income source?", tip: "Know exact figures from your own documents. Numbers that don't match your bank statement are the fastest refusal." },
    { q: "What will you do after graduating?", tip: "A believable plan connected to your field and home ties. If post-study work exists, know its real rules — don't invent." },
    { q: "What are your marks / IELTS / gaps?", tip: "Explain gaps honestly with proof (job letters, courses). Hiding a gap is worse than the gap." },
  ],
  work: [
    { q: "What job will you do, for which employer, at what salary?", tip: "Match your contract exactly: title, salary, hours, housing. If you don't know, the officer assumes the job is fake." },
    { q: "What experience do you have for this work?", tip: "Describe real tasks, tools and years. Certificates must match what you say." },
    { q: "How did you find this job and how much did you pay?", tip: "Answer truthfully. Licensed route + receipts = strength. 'Agent ne sab kiya' = danger." },
    { q: "What are your rights if salary is not paid?", tip: "Know your contract, Protector briefing points and embassy labour contact. This shows you are protected, not trafficked." },
  ],
  visit: [
    { q: "Why are you visiting, and for how many days?", tip: "Your dates, cities, hotel/invitation and return plan must match your documents exactly." },
    { q: "Who is paying for this trip?", tip: "Know your bank balance, income source and trip budget. Sudden deposits and fake statements are refusal risks." },
    { q: "What will you do there — will you work?", tip: "A visit visa never allows work. Say your real holiday/family/business purpose clearly." },
    { q: "What ties bring you back home?", tip: "Job, family, property, study or business ties — honest proof, not invented letters." },
  ],
  business: [
    { q: "What business will you do there, and who invited you?", tip: "Meeting/event, host company, dates and who pays — exactly as in the invitation. A business visit is not a local job." },
    { q: "What is your role in your own company?", tip: "Job title, company business and income, matching your company papers." },
  ],
  family: [
    { q: "Who are you joining or visiting, and what is your relationship?", tip: "Host name, status, address and job — exactly as in the invitation/sponsor documents." },
    { q: "What is your sponsor's status and income?", tip: "Citizen/PR/visa status and income figures exactly as in the sponsor documents." },
  ],
  medical: [
    { q: "What treatment, at which hospital, and what will it cost?", tip: "Hospital name, treatment, dates and estimated cost exactly as in the hospital letter." },
    { q: "Who pays for treatment and stay?", tip: "Real funds/insurance/sponsor source, matching your bank or insurance papers." },
  ],
  transit: [
    { q: "Where are you travelling to, and when do you leave the transit country?", tip: "Final destination, onward flight time and destination visa — exactly as on your ticket." },
    { q: "Will you leave the airport during the stop?", tip: "Answer truthfully; leaving the transit area can change the visa you need." },
  ],
  hajj: [
    { q: "Which official route did you book through?", tip: "Pak Hajj app / Nusuk / MoRA-attested route only. The package should appear in the official system." },
    { q: "What did you pay, and to whom?", tip: "Keep official receipts. Permits are free; guaranteed seat/Rawdah slot claims are red flags." },
    { q: "Where will you stay and how far is Haram?", tip: "Know hotel area and walking minutes, transport and room sharing from your written package." },
    { q: "Are your health/vaccination papers ready?", tip: "Follow only the official health rules for your season and keep certificates with passport copies." },
  ],
};
function InterviewTool({ L }: { L: LFn }) {
  const [door, setDoor] = useState("study");
  const [idx, setIdx] = useState(0);
  const [showTip, setShowTip] = useState(false);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const list = INTERVIEW[door] ?? INTERVIEW.study!;
  const current = list[Math.min(idx, list.length - 1)]!;
  const key = `${door}-${idx}`;
  return (
    <div>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Interview door">
        {([["study", "Study"], ["work", "Work"], ["visit", "Visit"], ["business", "Business"], ["family", "Family"], ["medical", "Medical"], ["transit", "Transit"], ["hajj", "Hajj & Umrah"]] as const).map(([id, label]) => (
          <button key={id} type="button" aria-pressed={door === id} aria-label={`${label} interview`}
            onClick={() => { setDoor(id); setIdx(0); setShowTip(false); }}
            className={`rounded-full border px-4 py-2.5 font-bold ${door === id ? "border-[#1d4ed8] bg-[#1d4ed8] text-white dark:border-[#a67c1f] dark:bg-[#a67c1f] dark:text-[#0b1220]" : "border-[var(--border)]"}`}>
            {label}
          </button>
        ))}
      </div>
      <div className="mt-4 rounded-2xl bg-[#1d4ed8] p-5 text-white">
        <p className="text-xs font-bold text-[#d9b45c]">{L("Question", "Sawal")} {idx + 1} / {list.length}</p>
        <p className="mt-1 text-xl font-extrabold leading-snug">{current.q}</p>
        <p className="mt-2 text-sm text-white/75">{L("Say your answer out loud, in your own true words, before opening the guidance.", "Guidance kholne se pehle apna jawab buland awaz mein, apne sachay alfaaz mein bolein.")}</p>
      </div>
      <label htmlFor="int-notes" className={`${labelCls} mt-4`}>{L("My answer points (only in this browser, never sent)", "Mere jawab ke points (sirf is browser mein, kabhi send nahi)")}</label>
      <textarea id="int-notes" aria-label="My answer points" rows={3} value={notes[key] ?? ""}
        onChange={(e) => setNotes({ ...notes, [key]: e.target.value })}
        placeholder={L("Bullet points from your real documents…", "Apne asal documents se bullet points…")} className={inputCls} />
      {showTip && <p className="mt-3 rounded-2xl bg-[var(--surface2)] p-4 text-sm leading-relaxed"><strong>{L("Guidance: ", "Guidance: ")}</strong>{current.tip}</p>}
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" className="rounded-xl border border-[var(--border)] px-4 py-3 font-bold" onClick={() => setShowTip(!showTip)}>
          {showTip ? L("Hide guidance", "Guidance chhupayein") : L("Show guidance", "Guidance dikhayein")}
        </button>
        <button type="button" className={btnCls} disabled={idx >= list.length - 1}
          onClick={() => { setIdx(idx + 1); setShowTip(false); }}>
          {L("Next question →", "Agla sawal →")}
        </button>
        {idx > 0 && <button type="button" className="rounded-xl border border-[var(--border)] px-4 py-3 font-bold"
          onClick={() => { setIdx(idx - 1); setShowTip(false); }}>{L("← Previous", "← Pichla")}</button>}
      </div>
      <SourceNote L={L}>{L("Practice only — we never write fake answers for you. Officers compare answers with your documents; truth is the only safe script.",
        "Sirf practice — hum aap ke liye jhootay jawab kabhi nahi likhte. Officers jawab documents se milatay hain; sach hi wahid safe script hai.")}</SourceNote>
    </div>
  );
}

/* ---------- 13. SOP structure builder ---------- */
function SopTool({ L }: { L: LFn }) {
  const prompts: [string, string][] = [
    ["past", L("1. Your background — studies/work so far, in facts", "1. Aap ka background — ab tak ki parhai/kaam, facts mein")],
    ["whyCourse", L("2. Why this exact course — modules, skills you lack", "2. Yeh exact course kyun — modules, jo skills kam hain")],
    ["whyUni", L("3. Why this university/country — specific, researched reasons", "3. Yeh university/mulk kyun — specific, research ki hui wajah")],
    ["funds", L("4. Funding — who pays, from what real source", "4. Funding — kon pay karega, kis asal source se")],
    ["future", L("5. Future plan — what this degree/job changes for you", "5. Future plan — yeh degree/job aap ke liye kya badlay gi")],
    ["ties", L("6. Ties & honesty — gaps explained, return/commitment where relevant", "6. Ties aur sachhai — gaps ki wazahat, jahan relevant wapsi/commitment")],
  ];
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const words = Object.values(answers).join(" ").trim().split(/\s+/).filter(Boolean).length;
  const build = () => prompts.map(([k, label]) => `${label}\n${answers[k] ?? ""}`).join("\n\n");
  return (
    <div>
      <p className="rounded-2xl bg-[#a67c1f]/10 p-4 text-sm leading-relaxed">
        <strong>{L("Your words only. ", "Sirf aap ke alfaaz. ")}</strong>
        {L("This builder gives structure and questions — it never writes a fake SOP for you. Universities detect copied/AI-generic letters, and your interview answers must match your letter.",
           "Yeh builder structure aur sawal deta hai — aap ke liye jhooti SOP kabhi nahi likhta. Universities copied/AI-generic letters pakar leti hain, aur interview jawab letter se match honay chahiye.")}
      </p>
      <div className="mt-4 space-y-4">
        {prompts.map(([k, label]) => (
          <div key={k}>
            <label htmlFor={`sop-${k}`} className={labelCls}>{label}</label>
            <textarea id={`sop-${k}`} aria-label={label} rows={3} value={answers[k] ?? ""}
              onChange={(e) => setAnswers({ ...answers, [k]: e.target.value })} className={inputCls} />
          </div>
        ))}
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <span className="rounded-full bg-[var(--surface2)] px-3 py-1.5 text-sm font-bold">{words} {L("words", "alfaaz")}</span>
        <button type="button" className={btnCls} onClick={() => downloadText("my-sop-outline.txt", build())}>
          {L("Download my outline (.txt)", "Mera outline download karein (.txt)")}
        </button>
      </div>
      <p className="mt-2 text-xs text-[var(--dim)]">{L("Typical SOP: 600–1,000 words unless the university says otherwise. Nothing you type is saved or sent by us.",
        "Aam SOP: 600–1,000 alfaaz, jab tak university kuch aur na kahay. Jo aap likhein woh hum save ya send nahi karte.")}</p>
    </div>
  );
}

/* ---------- 14. Appointment readiness ---------- */
function AppointmentTool({ L }: { L: LFn }) {
  const items = [
    L("Appointment confirmation printed / saved offline", "Appointment confirmation print / offline save"),
    L("Passport + copies of previous visas/refusals", "Passport + puranay visas/refusals ki copies"),
    L("Application form signed, details match passport exactly", "Application form signed, details passport se exact match"),
    L("Photos in the exact size/background the official page states", "Photos exact size/background mein jo official page kehti hai"),
    L("Fee payment method ready (official amount verified today)", "Fee payment method tayyar (official amount aaj verify kiya)"),
    L("Originals + one copy set, in checklist order (File Builder)", "Originals + ek copy set, checklist order mein (File Builder)"),
    L("Bank statements recent, stamped/signed as required, no sudden deposits unexplained", "Bank statements recent, stamped/signed jahan lazmi, achanak deposits ki wazahat tayyar"),
    L("I can explain my purpose, funds and ties in my own words", "Main apna purpose, funds aur ties apne alfaaz mein samjha sakta hoon"),
    L("No one sold me this appointment — booked via official channel", "Appointment kisi ne bechi nahi — official channel se book ki"),
  ];
  const [checked, setChecked] = useState<boolean[]>(items.map(() => false));
  const done = checked.filter(Boolean).length;
  return (
    <div>
      <div className="h-3 overflow-hidden rounded-full bg-[var(--border)]" role="progressbar" aria-valuenow={done} aria-valuemin={0} aria-valuemax={items.length} aria-label="Appointment readiness">
        <div className="h-full bg-[#15803d]" style={{ width: `${(done / items.length) * 100}%` }} />
      </div>
      <p className="mt-2 font-extrabold" role="status">{done}/{items.length} — {done === items.length ? L("Ready. Reach 30 minutes early, phone silent, truth ready.", "Tayyar. 30 minute pehle pohnchein, phone silent, sach tayyar.") : L("Fix the unticked items before your appointment day.", "Appointment walay din se pehle baaki items theek karein.")}</p>
      <ul className="mt-3 space-y-2">
        {items.map((item, i) => (
          <li key={item}>
            <label className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-3.5 ${checked[i] ? "border-[#15803d]/40 bg-[#15803d]/5" : "border-[var(--border)]"}`}>
              <input type="checkbox" checked={!!checked[i]} aria-label={item}
                onChange={(e) => setChecked(checked.map((c, j) => j === i ? e.target.checked : c))}
                className="mt-1 h-5 w-5 shrink-0 accent-[#15803d]" />
              <span className="font-semibold">{item}</span>
            </label>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ---------- 15. Expanded scam red flags ---------- */
function RedFlagsTool({ L }: { L: LFn }) {
  const flags: [string, number][] = [
    [L("Guarantees visa / 100% approval / 'setting' inside embassy", "Visa guarantee / 100% approval / embassy mein 'setting'"), 3],
    [L("Asks for cash / personal bank account, no government receipt", "Cash / personal bank account mangta hai, government receipt nahi"), 3],
    [L("Job offer with no BEOE Permission Number or licence to check", "Job offer baghair BEOE Permission Number ya licence check ke"), 3],
    [L("Asks for your passport to 'keep' before any official process", "Kisi official process se pehle passport 'rakhne' ko mangta hai"), 3],
    [L("Fake bank statement / fake degree / fake experience letter offered", "Fake bank statement / fake degree / fake experience letter offer"), 3],
    [L("Fee many times the official fee, no written break-up", "Official fee se kai guna zyada, likha hua break-up nahi"), 2],
    [L("Pressure: 'pay today, seat khatam ho jayegi'", "Pressure: 'aaj pay karo, seat khatam ho jayegi'"), 2],
    [L("WhatsApp-only contact, no office, no written agreement", "Sirf WhatsApp contact, office nahi, likha agreement nahi"), 2],
    [L("Sells appointments / IELTS results / medical reports", "Appointments / IELTS results / medical reports bechta hai"), 3],
    [L("Says scholarship is 'confirm' for a fee (scholarships are free to apply)", "Fee par scholarship 'confirm' kehta hai (scholarships apply free hoti hain)"), 2],
  ];
  const [checked, setChecked] = useState<boolean[]>(flags.map(() => false));
  const score = flags.reduce((sum, [, w], i) => sum + (checked[i] ? w : 0), 0);
  const verdict = score === 0
    ? L("No red flags ticked. Still verify everything on official sites before paying.", "Koi red flag tick nahi. Phir bhi pay karne se pehle sab official sites par verify karein.")
    : score <= 2
      ? L("Caution: get everything in writing, demand government receipts, verify licence/permission yourself.", "Ehtiyaat: sab likh kar lein, government receipts mangein, licence/permission khud verify karein.")
      : score <= 5
        ? L("High risk: do not pay. Verify on BEOE/official portal first — or walk away.", "High risk: pay na karein. Pehle BEOE/official portal par verify karein — ya chhor dein.")
        : L("Almost certainly a scam. Do not pay, do not hand over passport/documents. Report to FIA Cyber Crime (1991) / BEOE.", "Takreeban yaqeeni scam hai. Pay na karein, passport/documents na dein. FIA Cyber Crime (1991) / BEOE ko report karein.");
  return (
    <div>
      <p className="text-sm text-[var(--dim)]">{L("Tick everything the agent/person has said or done. Be honest — this protects your money.", "Jo kuch agent/banday ne kaha ya kiya, sab tick karein. Sach likhein — yeh aap ke paisay ki hifazat hai.")}</p>
      <ul className="mt-3 space-y-2">
        {flags.map(([flag], i) => (
          <li key={flag}>
            <label className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-3.5 ${checked[i] ? "border-[#b3261e]/40 bg-[#b3261e]/5" : "border-[var(--border)]"}`}>
              <input type="checkbox" checked={!!checked[i]} aria-label={flag}
                onChange={(e) => setChecked(checked.map((c, j) => j === i ? e.target.checked : c))}
                className="mt-1 h-5 w-5 shrink-0 accent-[#b3261e]" />
              <span className="font-semibold">{flag}</span>
            </label>
          </li>
        ))}
      </ul>
      <div className={resultCls} role="status">
        <p className={`text-lg font-extrabold ${score >= 6 ? "text-[var(--red)]" : score >= 3 ? "text-[var(--amber)]" : "text-[var(--teal)]"}`}>{verdict}</p>
      </div>
    </div>
  );
}

/* ---------- Hub ---------- */

/* ---------- Real total cost calculator ---------- */
function CostTool({ L }: { L: LFn }) {
  const rows: [string, string, string][] = [
    ["official", L("Official fees (visa / application / tuition deposit)", "Official fees (visa / application / tuition deposit)"), L("Only from the official portal — type the exact amount you saw there.", "Sirf official portal se — wahan jo amount dekha wohi likhen.")],
    ["tests", L("Tests (IELTS / language / entrance)", "Tests (IELTS / language / entrance)"), L("Test centre fee from its official page.", "Test centre ki official fee.")],
    ["docs", L("Documents (attestation, translation, medical, police)", "Documents (attestation, translation, medical, police)"), L("Government/HEC/IBCC and authorised charges only.", "Sirf government/HEC/IBCC aur authorised charges.")],
    ["travel", L("Travel (ticket, insurance, first weeks living)", "Travel (ticket, insurance, pehle hafton ka kharcha)"), L("Your own estimate — check airline/insurer pages.", "Apna estimate — airline/insurer pages se check karein.")],
    ["other", L("Other (courier, photos, bank charges)", "Other (courier, photos, bank charges)"), L("Small costs people forget.", "Chhotay kharchay jo log bhool jatay hain.")],
  ];
  const [vals, setVals] = useState<Record<string, string>>({});
  const [agent, setAgent] = useState("");
  const total = rows.reduce((sum, [id]) => sum + num(vals[id] ?? ""), 0);
  const agentNum = num(agent);
  return (
    <div>
      <p className="text-sm leading-relaxed text-[var(--dim)]">{L("Official fee software batata hai — neeche chip dabayein, rakam khud bhar jayegi. Baaki kharchay nahi pata to 0 chhor dein, total mein shamil nahi honge. Agent ka extra alag dikhta hai.", "Official fee software batata hai — neeche chip dabayein, rakam khud bhar jayegi. Baaki kharchay nahi pata to 0 chhor dein, total mein shamil nahi honge. Agent ka extra alag dikhta hai.")}</p>
      <div className="mt-3 flex flex-wrap gap-1.5" role="group" aria-label="Official fee quick fill">
        {([["Schengen visit €90", 90 * pkrPer("EUR")], ["Germany study €75", 75 * pkrPer("EUR")], ["UK visitor £135", 135 * pkrPer("GBP")], ["Umrah visa US$101", 101 * pkrPer("USD")]] as [string, number][]).map(([lab, v]) => (
          <button key={lab} type="button" aria-label={`${lab} — Rs ${Math.round(v).toLocaleString()} official fee bharein`}
            onClick={() => setVals((x) => ({ ...x, official: String(Math.round(v)) }))}
            className="min-h-11 rounded-full border border-[var(--border-strong)] bg-[var(--surface)] px-3.5 py-2 text-sm font-extrabold">
            {lab} ≈ Rs {Math.round(v).toLocaleString()}
          </button>
        ))}
      </div>
      <p className="mt-1.5 text-xs font-semibold text-[var(--dim)]">{L(`Conversion software rate par hai (${FX_SOURCE}). Pay karne se pehle official site par exact fee verify karein.`, `Conversion software rate par hai (SBP 24 Dec 2026, checked ${FX_CHECKED}). Pay karne se pehle official site par exact fee verify karein.`)}</p>
      <div className="mt-4 space-y-3">
        {rows.map(([id, label, hint]) => (
          <div key={id}>
            <label htmlFor={`cost-${id}`} className={labelCls}>{label} (PKR)</label>
            <input id={`cost-${id}`} aria-label={label} inputMode="numeric" type="number" min="0" value={vals[id] ?? ""}
              onChange={(e) => setVals((v) => ({ ...v, [id]: e.target.value }))} className={inputCls} placeholder="0" />
            <p className="mt-1 text-xs text-[var(--dim)]">{hint}</p>
          </div>
        ))}
        <div>
          <label htmlFor="cost-agent" className={labelCls}>{L("Agent is asking extra (PKR) — optional", "Agent extra mang raha hai (PKR) — optional")}</label>
          <input id="cost-agent" aria-label="Agent extra charge" inputMode="numeric" type="number" min="0" value={agent}
            onChange={(e) => setAgent(e.target.value)} className={inputCls} placeholder="0" />
        </div>
      </div>
      <div className={resultCls} role="status" aria-live="polite">
        <p className="text-sm font-bold uppercase tracking-wide text-[var(--dim)]">{L("Your real total cost", "Aap ka asal kul kharcha")}</p>
        <p className="mt-1 text-3xl font-extrabold">PKR {fmt(total)}</p>
        <ul className="mt-2 space-y-1 text-sm">
          {rows.map(([id, label]) => <li key={id} className="flex justify-between gap-3"><span>{label}</span><strong>PKR {fmt(num(vals[id] ?? ""))}</strong></li>)}
        </ul>
        {agentNum > 0 && <p className="mt-3 rounded-xl bg-[#b3261e]/10 p-3 font-semibold text-[var(--red)]">{L(`Agent extra: PKR ${fmt(agentNum)} — this is not an official fee. You can apply yourself and keep this money.`, `Agent extra: PKR ${fmt(agentNum)} — ye official fee nahi hai. Aap khud apply karke ye paisay bacha saktay hain.`)}</p>}
        <p className="mt-2 text-xs text-[var(--dim)]">{L("Estimate from your typed amounts. Always confirm fees on the official portal before paying anyone.", "Ye aap ke likhe amounts ka estimate hai. Kisi ko pay karne se pehle fees official portal par lazmi confirm karein.")}</p>
      </div>
    </div>
  );
}

export function ToolsHub({ L, lang, saved = [], invalidate }: { L: LFn; lang?: string; saved?: { kind: string; refId: string }[]; invalidate?: () => void }) {
  const saveSupervisor = async (s: { name: string; university: string }) => {
    const { api, getSessionToken } = await import("./api");
    await api.toggleSaved({ token: getSessionToken() || undefined, kind: "supervisor", refId: `${s.name}|${s.university}`.slice(0, 80), title: `${s.name} — ${s.university}`.slice(0, 200), deadline: null });
    invalidate?.();
  };
  void saved;
  const tools = [
    { id: "cost", icon: Calculator, title: L("Real Total Cost Calculator", "Asal Kul Kharcha Calculator"), desc: L("Official fees + tests + documents + travel, clearly separated", "Official fees + tests + documents + travel, saaf alag alag"), render: () => <CostTool L={L} /> },
    { id: "ielts", icon: Languages, title: L("IELTS Band Calculator", "IELTS Band Calculator"), desc: L("Overall band with official rounding + target gap", "Official rounding ke saath overall band + target gap"), render: () => <IeltsTool L={L} /> },
    { id: "marks", icon: GraduationCap, title: L("Marks % / GPA / German Grade", "Marks % / GPA / German Grade"), desc: L("Percentage, CGPA and German grade estimate", "Percentage, CGPA aur German grade estimate"), render: () => <MarksTool L={L} /> },
    { id: "age", icon: Timer, title: L("Age + Passport Validity", "Umar + Passport Validity"), desc: L("Exact age on any date; 6-month passport rule", "Kisi date par exact umar; 6-month passport rule"), render: () => <AgeTool L={L} /> },
    { id: "currency", icon: Coins, title: L("PKR Currency Converter", "PKR Currency Converter"), desc: L("Official fees rupay mein — rate software batata hai", "Official fees rupay mein — rate software batata hai"), render: () => <CurrencyTool L={L} /> },
    { id: "funds", icon: Wallet, title: L("Proof-of-Funds Planner", "Proof-of-Funds Planner"), desc: L("Blocked account target, shortfall, saving months", "Blocked account target, kami, saving mahinay"), render: () => <FundsTool L={L} /> },
    { id: "chancenkarte", icon: BadgeEuro, title: L("Germany Chancenkarte Points", "Germany Chancenkarte Points"), desc: L("Official 6-point checker, step by step", "Official 6-point checker, step by step"), render: () => <ChancenkarteTool L={L} /> },
    { id: "deadlines", icon: CalendarDays, title: L("Deadline Calendar", "Deadline Calendar"), desc: L("Verified scholarship deadlines with countdowns", "Verified scholarship deadlines countdown ke saath"), render: () => <DeadlinesTool L={L} /> },
    { id: "compare", icon: Scale, title: L("Country Comparison", "Mulk Comparison"), desc: L("Cost, language, study & work doors side by side", "Kharcha, zaban, study aur work darwazay saath saath"), render: () => <CompareTool L={L} /> },
    { id: "salary", icon: ArrowLeftRight, title: L("Salary vs Living Cost", "Salary vs Rehne ka Kharcha"), desc: L("Will this job actually leave money to send home?", "Kya is job se asal mein ghar bhejne ko bachega?"), render: () => <SalaryTool L={L} /> },
    { id: "timeline", icon: AlarmClock, title: L("Backward Timeline Planner", "Backward Timeline Planner"), desc: L("From intake/travel date, count backwards", "Intake/travel date se peeche gin kar plan"), render: () => <TimelineTool L={L} /> },
    { id: "schengen", icon: Landmark, title: L("Schengen 90/180 Calculator", "Schengen 90/180 Calculator"), desc: L("Days used and days left in Europe", "Europe mein istemal din aur baaki din"), render: () => <SchengenTool L={L} /> },
    { id: "interview", icon: MessageCircleQuestion, title: L("Interview Practice", "Interview Practice"), desc: L("Real questions by door, your own true answers", "Darwazay ke hisaab se asal sawal, aap ke sachay jawab"), render: () => <InterviewTool L={L} /> },
    { id: "sop", icon: FileText, title: L("SOP Structure Builder", "SOP Structure Builder"), desc: L("Structure + prompts, always your own words", "Structure + prompts, hamesha aap ke apne alfaaz"), render: () => <SopTool L={L} /> },
    { id: "appointment", icon: ClipboardList, title: L("Appointment Readiness", "Appointment Readiness"), desc: L("Day-before checklist so nothing is forgotten", "Ek din pehle ki checklist, kuch na bhoolay"), render: () => <AppointmentTool L={L} /> },
    { id: "redflags", icon: ShieldAlert, title: L("Scam Red-Flag Checker", "Scam Red-Flag Checker"), desc: L("Tick what the agent said — get a clear verdict", "Agent ne jo kaha tick karein — saaf verdict lein"), render: () => <RedFlagsTool L={L} /> },
    { id: "official", icon: Landmark, title: L("Official Websites Search", "Official Websites Search"), desc: L("Government/university/employer sites by country and purpose", "Government/university/employer sites mulk aur purpose se"), render: () => <OfficialWebsites L={L} lang={lang} /> },
    { id: "practice", icon: ClipboardList, title: L("Practice Form (Rehearsal)", "Practice Form (Rehearsal)"), desc: L("PRACTICE only — never submitted, no sensitive numbers", "Sirf PRACTICE — kabhi submit nahi, sensitive numbers nahi"), render: () => <PracticeFormTool L={L} /> },
    { id: "savings", icon: Wallet, title: L("Money / Savings Plan", "Money / Savings Plan"), desc: L("Monthly saving toward fees and total cost", "Fees aur kul kharchay ke liye mahina saving"), render: () => <SavingsPlanTool L={L} /> },
    { id: "family", icon: Sparkles, title: L("Family Plan Guidance", "Family Plan Guidance"), desc: L("Spouse/children rules, documents and per-person fees", "Spouse/bachon ke rules, documents aur per-person fees"), render: () => <FamilyPlanTool L={L} /> },
    { id: "first30", icon: CalendarDays, title: L("First 30 Days After Arrival", "Pohanchne Ke Baad Pehle 30 Din"), desc: L("SIM, bank, housing, registration, work — week by week", "SIM, bank, rehaish, registration, kaam — hafta ba hafta"), render: () => <First30DaysTool L={L} /> },
    { id: "finalcheck", icon: ShieldAlert, title: L("Final Mistake-Check", "Final Mistake-Check"), desc: L("Deadline, expiry, name, size, fee, link + documents Ready/Fix", "Deadline, expiry, naam, size, fee, link + documents Ready/Fix"), render: () => <FinalCheckTool L={L} /> },
    { id: "supervisors", icon: GraduationCap, title: L("PhD Supervisor Finder", "PhD Supervisor Finder"), desc: L("Official profiles, history, official emails where listed", "Official profiles, history, official emails jahan listed hon"), render: () => <SupervisorFinder L={L} lang={lang} onSave={(s) => { void saveSupervisor(s); }} /> },
    { id: "proposal", icon: FileText, title: L("Research Proposal Builder", "Research Proposal Builder"), desc: L("Auto first draft from your answers — edit and make it yours", "Aap ke jawabaat se auto first draft — edit karke apna banayein"), render: () => <ProposalBuilderTool L={L} /> },
    { id: "translation", icon: Languages, title: L("Document Translation (Draft)", "Document Translation (Draft)"), desc: L("On-device draft translation, editable PDF — not certified", "Device par draft translation, editable PDF — certified nahi"), render: () => <DocumentTranslationTool L={L} /> },
  ];
  const [active, setActive] = useState("cost");
  const [toolOpen, setToolOpen] = useState(false);
  const [query, setQuery] = useState("");
  const synonyms: Record<string, string> = { paisa: "savings money", saving: "savings", family: "family spouse children", supervisor: "supervisor phd professor", proposal: "proposal research phd", official: "official websites government", practice: "practice form", arrival: "first 30 days", check: "final mistake check" };
  const visible = tools.filter((t) => !query || query.toLowerCase().split(/\s+/).every((w) => `${t.title} ${t.desc} ${synonyms[w] ?? ""}`.toLowerCase().includes(w) || (synonyms[w] ?? "").split(" ").some((x) => `${t.title} ${t.desc}`.toLowerCase().includes(x))));
  const current = tools.find((t) => t.id === active) ?? tools[0]!;
  return (
    <div className="mt-5 space-y-5">
      <section className="rounded-3xl bg-[#1d4ed8] p-5 text-white shadow-lg sm:p-6">
        <h2 className="flex items-center gap-2 text-2xl font-extrabold">
          <Wrench className="text-[#d9b45c]" aria-hidden /> {L("Tools Hub — free tools", "Tools Hub — free tools")}
        </h2>
        <StructuredText force className="mt-2 max-w-2xl text-sm leading-relaxed text-white/85" text={L("The calculators and checkers the world's best sites give their users — rebuilt for Pakistani students and workers, in Roman Urdu, on your phone. All tools work without login; login is optional — signed in, your saved items stay in your account and our updates keep reaching you.",
             "Jo calculators aur checkers duniya ki best sites apne users ko deti hain — Pakistani students aur workers ke liye dobara banaye, Roman Urdu mein, aap ke phone par. Saaray tools login ke baghair chaltay hain; login optional hai — login karke saved items account mein rehte hain aur hamari updates milti rahen gi.")} />
        <div className="relative mt-4 max-w-md">
          <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-white/60" aria-hidden />
          <input aria-label={L("Search tools", "Tools search karein")} value={query} onChange={(e) => setQuery(e.target.value)}
            placeholder={L("Search tools… e.g. IELTS, salary, deadline", "Tools search karein… masalan IELTS, salary, deadline")}
            className="w-full rounded-xl border border-white/25 bg-white/10 py-3 pl-11 pr-3.5 text-base text-white placeholder:text-white/60 outline-none focus:border-[#d9b45c]" />
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <VoiceSearchButton L={L} lang={lang} onText={setQuery} />
          <span aria-live="polite" className="font-extrabold text-white">{visible.length} {L("tools shown", "tools dikh rahe hain")}</span>
          {query && <button type="button" onClick={() => setQuery("")} className="min-h-11 px-3 font-extrabold text-white underline decoration-[#d9b45c] decoration-2 underline-offset-2">{L("Clear search", "Search clear karein")}</button>}
        </div>
      </section>

      <section className="grid grid-cols-2 gap-2.5 lg:grid-cols-3" aria-label={L("All tools", "Tamam tools")}>
        {visible.map((t) => {
          const Icon = t.icon;
          const isActive = t.id === active;
          return (
            <button key={t.id} type="button" aria-pressed={isActive} aria-label={`Open tool: ${t.title}`}
              onClick={() => { setActive(t.id); setToolOpen(true); }}
              className={`rounded-2xl border p-4 text-left shadow-sm ${isActive ? "border-[#a67c1f] bg-[#a67c1f]/10" : "border-[var(--border)] bg-[var(--surface)]"}`}>
              <Icon size={24} className="text-[var(--gold)]" aria-hidden />
              <span className="mt-1.5 block font-extrabold leading-snug">{t.title}</span>
              <span className="mt-0.5 block text-xs leading-snug text-[var(--dim)]">{t.desc}</span>
            </button>
          );
        })}
        {visible.length === 0 && (
          <p className="col-span-full py-8 text-center text-[var(--dim)]">
            {L("No tool matches. Try: IELTS, GPA, salary, Schengen, SOP…", "Koi tool match nahi. Try karein: IELTS, GPA, salary, Schengen, SOP…")}
          </p>
        )}
      </section>

      <PopupForm hideSummary open={toolOpen} onOpenChange={setToolOpen}
        title={current.title} summary={current.desc}
        openLabel={L("Open tool", "Tool kholein")} closeLabel={L("Close", "Band karein")}>
        <p className="mb-4 flex items-center gap-1.5 text-sm font-semibold text-[var(--teal)]">
          <Sparkles size={16} aria-hidden /> {L("Runs only in your browser — nothing saved, nothing sent.", "Sirf aap ke browser mein chalta hai — kuch save nahi, kuch send nahi.")}
        </p>
        {current.render()}
      </PopupForm>

      <details className={cardCls}>
        <summary className="flex items-center gap-2 text-xl font-extrabold">
          <ShieldAlert className="text-[var(--gold)]" aria-hidden /> {L("Trust Centre — the source of every number", "Trust Centre — har number ka source")}
        </summary>
        <StructuredText force className="mt-2 text-sm leading-relaxed text-[var(--dim)]" text={L("No paid ranking, no featured listings, no success percentages, no trackers. Every figure below shows its official source and last-checked date; anything unverified is labelled re-verify. A job listing is never a work permit — Pakistanis still need the official visa/Protector route.",
             "Koi paid ranking nahi, featured listings nahi, success percentages nahi, trackers nahi. Neeche har figure ka official source aur last-checked date hai; jo unverified hai us par re-verify likha hai. Job listing kabhi work permit nahi hoti — Pakistaniyon ko official visa/Protector route phir bhi chahiye.")} />
        <ul className="mt-3 space-y-2 text-sm leading-relaxed">
          {[
            ["IELTS rounding (.25/.75 up)", "IELTS official scoring rule", "17 Dec 2026"],
            ["Germany blocked account €992/mo · €11,904/yr", "German Federal Foreign Office / DAAD figure since 1 Jan 2025", "17 Dec 2026"],
            ["Chancenkarte €1,091/mo · 6 points table", "Make it in Germany (Federal Government)", "17 Dec 2026"],
            ["Schengen 90/180 · €90/€45 fee", "European Commission", "16 Dec 2026"],
            ["Scholarship deadlines", "Each listing's official page (see Deadline Calendar)", "16 Dec 2026"],
            ["Italy funds ~€10,180/yr", "Blueprint research — RE-VERIFY on official consulate page", "16 Dec 2026"],
            ["Currency conversion", "Your own bank/exchange rate, entered by you today", "—"],
            ["Hotel-area walking bands (approx., verify exact hotel)", "Area geography — information only, no partnership/ranking", "17 Dec 2026"],
            ["UK Health/Skilled Worker salary thresholds", "GOV.UK official visa pages", "17 Dec 2026"],
            ["Germany EU Blue Card from 1 Jan 2027: €53,100 / reduced €48,108.60 a year gross (2026 figures were €50,700 / €45,934.20)", "Make it in Germany (Federal Government)", "29 Dec 2026"],
            ["UK Graduate visa length by application date: 2 years if you apply by 31 Dec 2026; 18 months from 1 Jan 2027 (bachelor's/master's/other eligible non-doctoral); PhD 3 years · fee £937 + health surcharge £2,070 / £1,552.50 / £3,105", "GOV.UK Graduate visa (official)", "29 Dec 2026"],
            ["Ireland Critical Skills €40,904 / €36,848 / €68,911", "enterprise.gov.ie (Government of Ireland)", "17 Dec 2026"],
            ["Netherlands salary criteria from 1 Jan 2027 (gross/month, no holiday allowance): Highly Skilled Migrant €6,168 / €4,523 / €3,241 · EU Blue Card €6,168 / reduced €4,935 — application date decides (2026 figures were €5,942 / €4,357 / €3,122 and €5,942 / €4,754)", "IND ind.nl", "29 Dec 2026"],
            ["Canada study/work biometrics CAD 85 where required", "canada.ca (IRCC)", "17 Dec 2026"],
            ["USA student/work visa fees — verify exact category", "travel.state.gov (US Department of State)", "17 Dec 2026"],
            ["AUS tuition AED 110,876/year; President's Scholarship 100%", "aus.edu official tuition/scholarships pages", "17 Dec 2026"],
            ["HBKU tuition examples QAR 64,000–290,250 by programme", "hbku.edu.qa official Tuition Fees page", "17 Dec 2026"],
            ["Supervisor emails (HBKU only, publicly listed)", "hbku.edu.qa official staff profiles", "17 Dec 2026"],
            ["Thailand e-Visa tourist documents / 20,000 THB evidence", "thaievisa.go.th official tourist visa page", "17 Dec 2026"],
            ["Singapore visa S$30 processing fee", "ica.gov.sg official visiting Singapore page", "17 Dec 2026"],
            ["Umrah visa US$101 + insurance; permits free", "ksavisa.sa · nusuk.sa · haj.gov.sa", "17 Dec 2026"],
            ["Hajj 2027 Rs 1,200,000 long / Rs 1,300,000 short; CHANGED — OPEN: vacant-seat registration reopened 21 Dec 2026 10:00am PKT, few refund seats, first-come first-served, lump sum 1LINK PSID, seat count/closing date not announced", "mora.gov.pk announcements", "21 Dec 2026"],
          ].map(([what, source, checked]) => (
            <li key={what} className="flex flex-wrap justify-between gap-2 rounded-xl bg-[var(--surface2)] px-3.5 py-2.5">
              <span><strong>{what}</strong><br /><span className="text-[var(--dim)]">{source}</span></span>
              <span className="shrink-0 font-bold">{checked}</span>
            </li>
          ))}
        </ul>
        <h4 className="mt-5 font-extrabold">{L("Glossary — hard words in easy English", "Glossary — mushkil alfaaz asaan mein")}</h4>
        <dl className="mt-2 grid gap-2 text-sm sm:grid-cols-2">
          {[
            ["Blocked account (Sperrkonto)", L("Your own money locked in Germany, released monthly — proof you can live there. Not a fee.", "Aap ka apna paisa Germany mein band, mahina mahina milta hai — rehne ka saboot. Fee nahi hai.")],
            ["Protector", L("Pakistan government registration before working abroad — your legal protection.", "Bahar kaam se pehle Pakistan government ki registration — aap ki legal hifazat.")],
            ["Permission Number", L("BEOE approval number for a foreign job demand. No number = do not pay.", "Foreign job demand ka BEOE approval number. Number nahi = pay na karein.")],
            ["OEP", L("Overseas Employment Promoter — a licensed agent. Check the licence on the BEOE site.", "Overseas Employment Promoter — licensed agent. Licence BEOE site par check karein.")],
            ["SOP / Motivation letter", L("Your own story: why this course, why you. Copied letters get caught.", "Aap ki apni kahani: yeh course kyun, aap kyun. Copied letters pakray jatay hain.")],
            ["Biometrics", L("Fingerprints and photo at the visa centre. Book the appointment only through the official channel.", "Visa centre par fingerprints + photo. Appointment sirf official channel se.")],
          ].map(([term, def]) => (
            <div key={term} className="rounded-xl border border-[var(--border)] p-3">
              <dt className="font-bold">{term}</dt><dd className="mt-0.5 text-[var(--dim)]">{def}</dd>
            </div>
          ))}
        </dl>
      </details>
    </div>
  );
}
