/* Best-of additions (25 Dec 2026, owner order: "in ke best cheezain
   dalo" — ApplyBoard + Relocate.me). Adapted our own way, no copied
   branding/content. Guidance only: no agent, no fee collection, no
   guarantee, never a success %. Every signal below is read only from
   text already verified in our catalogue; anything not stated there
   is shown as "not stated — check official", never invented. */
import { useState } from "react";
import { CheckCircle2, Plane, Home, Languages, Wallet, FileCheck2, TriangleAlert } from "lucide-react";
import { JOB_CHANNELS, STUDY, effectiveStatus, type JobChannel, type StudyListing } from "./catalogue";
import { GUIDES } from "./visa-data";

type LFn = (en: string, ur: string) => string;

/* ---------- Relocation package signals (Relocate.me style) ----------
   A signal appears ONLY when the verified listing text itself
   mentions it. Scam-check text is excluded so a warning about fake
   "free flight" offers can never read as a real benefit. */
export interface RelocationSignal { id: string; en: string; ur: string }
const SIGNALS: { id: string; en: string; ur: string; re: RegExp }[] = [
  { id: "flight", en: "Flight / air ticket mentioned", ur: "Flight / air ticket ka zikr hai", re: /\b(airfare|air ticket|flight ticket|return ticket|travel ticket|free flight)\b/i },
  { id: "visa-help", en: "Visa / work-permit help mentioned", ur: "Visa / work-permit madad ka zikr hai", re: /\b(work permit|sponsor|visa route|permit approval|employer applies)\b/i },
  { id: "housing", en: "Housing / accommodation mentioned", ur: "Rehaish / accommodation ka zikr hai", re: /\b(accommodation|housing|dormitory|lodging|hostel)\b/i },
  { id: "language", en: "Language course / training mentioned", ur: "Language course / training ka zikr hai", re: /\b(language (course|training|test)|eps-topik|german a1|english b2)\b/i },
  { id: "moving", en: "Moving / settling money mentioned", ur: "Moving / settling paisay ka zikr hai", re: /\b(relocation (allowance|package|support)|moving allowance|settling[- ]in|joining bonus)\b/i },
];
function jobText(j: JobChannel): string {
  return [j.salaryNote, j.whoCanApply ?? "", j.visaRoute ?? "", j.sponsorship ?? "",
    j.costNote ?? "", j.documents ?? "", j.deadlineNote ?? "", ...j.how].join(" ");
}
export function relocationSignals(j: JobChannel): RelocationSignal[] {
  const text = jobText(j);
  return SIGNALS.filter((s) => s.re.test(text)).map(({ id, en, ur }) => ({ id, en, ur }));
}
const SIGNAL_ICON: Record<string, typeof Plane> = {
  flight: Plane, "visa-help": FileCheck2, housing: Home, language: Languages, moving: Wallet,
};

/* English working-language signal: only what the verified text says. */
export function languageSignal(j: JobChannel, L: LFn): string {
  const text = jobText(j);
  if (/\benglish\b/i.test(text))
    return L("English mentioned in the verified route text — confirm the exact working language on the official posting.",
             "Verified route text mein English ka zikr hai — exact working language official posting par confirm karein.");
  if (/korean|eps-topik/i.test(text))
    return L("Korean language test is part of this route (EPS-TOPIK) — English-only is not stated.",
             "Is route mein Korean language test hai (EPS-TOPIK) — sirf English ka nahi likha.");
  if (/german/i.test(text))
    return L("German is mentioned for this route — check the exact level on the official page.",
             "Is route ke liye German ka zikr hai — exact level official page par check karein.");
  return L("Working language not stated here — check the official posting before applying.",
           "Working language yahan nahi likhi — apply se pehle official posting check karein.");
}

/* Honest freshness: the catalogue's own checked date, never fresher.
   Closed/expired live demands live on the official list, not copied
   here, so a stale copied job can never be sold as open. */
export function FreshnessLine({ lastChecked, L }: { lastChecked: string; L: LFn }) {
  return (
    <p className="mt-2 text-xs font-semibold text-[var(--dim)]">
      {L(`Hand-checked against the official source · last checked ${lastChecked} · live demands change daily on the official list — closed demands are removed there, so always open the official list before applying.`,
         `Official source se haath se check kiya · last check ${lastChecked} · live demands official list par roz badalti hain — band demands wahan hat jati hain, is liye apply se pehle official list lazmi kholein.`)}
    </p>
  );
}

export function RelocationSignals({ job, L }: { job: JobChannel; L: LFn }) {
  const signals = relocationSignals(job);
  return (
    <div className="mt-3 rounded-2xl bg-[var(--surface2)] p-3.5">
      <p className="text-sm font-extrabold">{L("Relocation package signals", "Relocation package signals")}</p>
      {signals.length > 0 ? (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {signals.map((s) => {
            const Icon = SIGNAL_ICON[s.id] ?? CheckCircle2;
            return (
              <span key={s.id} className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-[#15803d]/12 px-3 py-2 text-xs font-extrabold text-[var(--teal)]">
                <Icon size={15} aria-hidden /> {L(s.en, s.ur)}
              </span>
            );
          })}
        </div>
      ) : (
        <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">
          {L("Not stated in the verified route text — flight, housing, language course or moving money are NOT promised here. Ask the employer / check the official posting in writing before you accept.",
             "Verified route text mein nahi likha — flight, rehaish, language course ya moving paisa yahan promise NAHI hai. Accept karne se pehle employer se / official posting par likha hua confirm karein.")}
        </p>
      )}
      <p className="mt-2 text-sm leading-relaxed"><strong>{L("Working language:", "Working language:")}</strong> {languageSignal(job, L)}</p>
    </div>
  );
}

/* ---------- Study card facts: tuition / deadline / intake ----------
   Intake is quoted only when the verified listing itself states a
   session/intake; otherwise it honestly says check official. */
export function intakeText(s: StudyListing, L: LFn): string {
  const hay = `${s.title} ${s.deadlineNote}`;
  const m = hay.match(/\b(Fall|Spring|Winter|Summer|January|September|October)\s+20\d\d\b/) ??
    hay.match(/\b20\d\d\/\d\d\b/) ?? hay.match(/\bintake[^.]{0,40}/i);
  if (m) return L(`${m[0]} — confirm the exact start on the official page.`,
                  `${m[0]} — exact start official page par confirm karein.`);
  return L("Not stated in the verified listing — check the official programme page.",
           "Verified listing mein nahi likha — official programme page check karein.");
}
export function tuitionText(s: StudyListing, L: LFn): string {
  if (s.tuitionNote) return s.tuitionNote;
  if (s.budget === "Free to apply")
    return L("Free to apply — confirm any tuition/programme fee on the official page before paying.",
             "Apply free hai — tuition/programme fee pay karne se pehle official page par confirm karein.");
  return L(`Budget level: ${s.budget}. Exact tuition/fee — check the official page; never pay an agent's quoted fee.`,
           `Budget level: ${s.budget}. Exact tuition/fee — official page check karein; agent ki batayi fee kabhi na dein.`);
}

/* Before-you-submit warning (ApplyBoard document-check feel). */
export function BeforeSubmitWarning({ gaps, L }: { gaps: number; L: LFn }) {
  return (
    <p role="alert" className="mt-3 flex items-start gap-2 rounded-2xl bg-[#9a6206]/8 p-3.5 text-sm font-semibold leading-relaxed">
      <TriangleAlert size={17} className="mt-0.5 shrink-0 text-[var(--amber)]" aria-hidden />
      <span>
        {L("Before you submit:", "Submit karne se pehle:")}{" "}
        {gaps > 0
          ? L(`your profile shows ${gaps} gap(s) for this route — fix them first, then match every document name, date and amount against the official checklist. Submit yourself on the official site only; nobody here submits or takes your fee.`,
              `aap ke profile mein is route ke liye ${gaps} kami/kamiyan hain — pehle woh theek karein, phir har document ka naam, tareekh aur rakam official checklist se match karein. Submit khud sirf official site par karein; yahan koi submit ya fee nahi leta.`)
          : L("match every document name, date and amount against the official checklist, then submit yourself on the official site only. Nobody here submits or takes your fee, and no result is guaranteed.",
              "har document ka naam, tareekh aur rakam official checklist se match karein, phir submit khud sirf official site par karein. Yahan koi submit ya fee nahi leta, aur result ki guarantee nahi hai.")}
      </span>
    </p>
  );
}

/* ---------- Country guide summary (Relocate.me style) ----------
   Visa fee/time only from our verified guides; salary only from
   verified job-channel text; tax / cost of living / healthcare are
   NOT invented — the summary says what to check officially. */
export function CountryGuideSummary({ L }: { L: LFn }) {
  const countries = [...new Set(JOB_CHANNELS.flatMap((j) => j.countries))].sort();
  const [country, setCountry] = useState(countries.includes("Germany") ? "Germany" : countries[0] ?? "");
  const guide = GUIDES.find((g) => g.destination === country);
  const jobs = JOB_CHANNELS.filter((j) => j.countries.includes(country));
  const study = STUDY.filter((s) => s.country === country);
  const openStudy = study.filter((s) => effectiveStatus(s) === "open").length;
  const checked = [guide?.lastChecked, ...jobs.map((j) => j.lastChecked)].filter(Boolean).sort().pop();
  const rows: [string, string][] = [
    [L("Visa route", "Visa route"), guide
      ? `${guide.whereApply} ${L("Fee:", "Fee:")} ${guide.feeNote} ${L("Time:", "Time:")} ${guide.timeNote}`
      : L("No verified visa guide for this country here yet — use the destination government's official embassy/immigration site, typed by you.",
          "Is mulk ki verified visa guide yahan abhi nahi — destination government ki official embassy/immigration site khud type karke use karein.")],
    [L("Jobs & salary", "Jobs aur salary"), jobs.length
      ? `${jobs.length} ${L("verified job route(s) mention this country.", "verified job route is mulk ka zikr karte hain.")} ${jobs[0]?.salaryNote ?? ""}`
      : L("No verified job route mentions this country yet.", "Abhi koi verified job route is mulk ka zikr nahi karta.")],
    [L("Study", "Study"), study.length
      ? `${study.length} ${L("verified study route(s)", "verified study route")} · ${openStudy} ${L("open now — see the Study section for tuition, deadline and intake on each card.", "abhi open — har card par tuition, deadline aur intake Study section mein dekhein.")}`
      : L("No verified study route for this country yet.", "Is mulk ke liye abhi verified study route nahi.")],
    [L("Tax, cost of living, healthcare", "Tax, rehaish ka kharcha, healthcare"),
      L("Not verified here, so no figure is shown. Before you move, check officially: income-tax rules for your exact visa, monthly rent/food/transport in your exact city, and whether your visa includes public healthcare or needs private insurance. Never plan on an agent's quoted numbers.",
        "Yahan verified nahi, is liye koi figure nahi dikhayi. Move se pehle officially check karein: aap ke exact visa par income-tax rules, apne exact sheher mein monthly rent/khana/transport, aur visa mein public healthcare hai ya private insurance chahiye. Agent ke bataye numbers par plan kabhi na banayein.")],
  ];
  return (
    <section className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-sm sm:p-6" aria-label="Country guide summary">
      <h3 className="text-xl font-bold">{L("Country guide — quick summary", "Country guide — mukhtasar summary")}</h3>
      <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">
        {L("Visa, jobs/salary and study from our verified listings only. Tax, cost of living and healthcare are never guessed.",
           "Visa, jobs/salary aur study sirf hamari verified listings se. Tax, rehaish kharcha aur healthcare ka andaza kabhi nahi lagaya jata.")}
      </p>
      <label className="mt-3 block">
        <span className="mb-1.5 block text-sm font-semibold">{L("Choose a country", "Mulk choose karein")}</span>
        <select aria-label="Country guide country" value={country} onChange={(e) => setCountry(e.target.value)}
          className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-3 text-base outline-none focus:border-[#a67c1f]">
          {countries.map((c) => <option key={c}>{c}</option>)}
        </select>
      </label>
      <dl className="mt-3 rounded-2xl bg-[var(--surface2)] p-4 leading-relaxed">
        {rows.map(([k, v]) => (
          <div key={k}><dt className="inline">{k}: </dt><dd className="inline">{v}</dd></div>
        ))}
      </dl>
      {checked && <FreshnessLine lastChecked={checked} L={L} />}
    </section>
  );
}

/* ---------- Application journey tracker (ApplyBoard style) ----------
   Search → Documents → Submit official → Decision → Visa/travel.
   Tapping a step sets the tracker stage; saving stays with the
   existing Save tracker button. No success % anywhere. */
export const JOURNEY_STEPS: { stage: string; en: string; ur: string; hintEn: string; hintUr: string }[] = [
  { stage: "preparing", en: "1. Search & choose", ur: "1. Search aur choose", hintEn: "Pick only eligible options; compare fee, deadline and documents.", hintUr: "Sirf eligible options chunein; fee, deadline aur documents compare karein." },
  { stage: "preparing", en: "2. Documents", ur: "2. Documents", hintEn: "Tick the checklist only when the real document is ready.", hintUr: "Checklist sirf tab tick karein jab asli document tayyar ho." },
  { stage: "submitted", en: "3. Submit official", ur: "3. Official submit", hintEn: "Submit and pay yourself on the official site only.", hintUr: "Submit aur payment khud sirf official site par karein." },
  { stage: "waiting", en: "4. Decision", ur: "4. Decision", hintEn: "Track status only on the official website. No one can guarantee it.", hintUr: "Status sirf official website par check karein. Guarantee koi nahi de sakta." },
  { stage: "approved", en: "5. Visa / travel", ur: "5. Visa / safar", hintEn: "Keep travel refundable until the visa is in your hand.", hintUr: "Visa haath mein aane tak travel refundable rakhein." },
];
const STAGE_INDEX: Record<string, number> = {
  preparing: 1, form: 2, appointment: 2, submitted: 3, waiting: 3, approved: 4, refused: 3,
};
export function JourneyTracker({ stage, done, total, onPick, L }: {
  stage: string; done: number; total: number; onPick: (stage: string) => void; L: LFn;
}) {
  const current = STAGE_INDEX[stage] ?? 1;
  return (
    <div>
      <ol className="grid gap-2 sm:grid-cols-5">
        {JOURNEY_STEPS.map((s, i) => {
          const state = i < current ? "done" : i === current ? "now" : "later";
          return (
            <li key={s.en}>
              <button type="button" aria-label={`Journey step ${L(s.en, s.ur)}`} aria-current={state === "now" ? "step" : undefined}
                onClick={() => onPick(s.stage)}
                className={`min-h-11 w-full rounded-2xl border p-3 text-left ${state === "now" ? "border-[#1d4ed8] bg-[#1d4ed8]/8" : state === "done" ? "border-[#15803d]/50 bg-[#15803d]/8" : "border-[var(--border)] bg-[var(--surface2)]"}`}>
                <span className="flex items-center gap-1.5 text-sm font-extrabold">
                  {state === "done" && <CheckCircle2 size={15} className="shrink-0 text-[var(--teal)]" aria-hidden />}
                  {L(s.en, s.ur)}
                </span>
                <span className="mt-1 block text-xs leading-relaxed text-[var(--dim)]">{L(s.hintEn, s.hintUr)}</span>
              </button>
            </li>
          );
        })}
      </ol>
      {total > 0 && done < total && current >= 2 && (
        <p role="alert" className="mt-3 flex items-start gap-2 rounded-2xl bg-[#9a6206]/8 p-3.5 text-sm font-semibold leading-relaxed">
          <TriangleAlert size={17} className="mt-0.5 shrink-0 text-[var(--amber)]" aria-hidden />
          <span>{L(`Before you submit: ${total - done} checklist document(s) are still unticked. Do not submit or pay until every required document is ready and matches the official checklist.`,
                    `Submit se pehle: ${total - done} checklist document abhi tick nahi hue. Jab tak har lazmi document tayyar aur official checklist se match na ho, submit ya payment na karein.`)}</span>
        </p>
      )}
      <p className="mt-2 text-xs text-[var(--dim)]">
        {L("Tap a step to set your stage, then press Save tracker below. This tracker never shows a success percentage.",
           "Step par tap karke apna stage set karein, phir neeche Save tracker dabayein. Yeh tracker success percentage kabhi nahi dikhata.")}
      </p>
    </div>
  );
}
