import { useState } from "react";
import {
AlertTriangle, Bookmark, CheckCircle2, Copy, Download, ExternalLink, Mic, MicOff,
Plus, Search, ShieldAlert, Trash2, X,
} from "lucide-react";
import { JOB_CHANNELS, STUDY, displayTitle, effectiveStatus, isExpired, jobSector, studySector } from "./catalogue";
import { GUIDES } from "./visa-data";
import { downloadBlob, textDocumentPdf } from "./file-tools";
import { extractPdfText } from "./document-scan";
import { speechLangFor, type Lang, type Quad } from "./i18n";
import {
  eligibilityBadge, eligibilityBadgeClass, eligibilityBanner, hajjEligibility,
  loadEligibilityAnswers, studyEligibility, visitEligibility, workEligibility,
  type EligibilityState,
} from "./eligibility";

type LFn = (en: string, ur: string) => string;
const inputCls = "w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-3 text-base outline-none focus:border-[#a67c1f]";
const labelCls = "mb-1.5 block text-sm font-bold";
const cardCls = "rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-sm sm:p-6";
const btnCls = "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#1d4ed8] px-4 py-3 font-extrabold text-white dark:bg-[#a67c1f] dark:text-[#0b1220]";
const btn2Cls = "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3 font-extrabold";
export const domainOf = (url: string) => url.replace(/^https?:\/\//, "").split("/")[0] ?? url;
function num(v: string): number { const n = parseFloat(v.replace(/,/g, "")); return Number.isFinite(n) ? n : 0; }
function fmt(n: number): string { return Math.round(n).toLocaleString("en-PK"); }
function downloadText(filename: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" }));
  const a = document.createElement("a"); a.href = url; a.download = filename; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

/* ---------------- Voice search / control ---------------- */
export function VoiceSearchButton(props: { L: LFn; lang?: string; onText: (t: string) => void }) {
  const { L } = props;
  const [msg, setMsg] = useState("");
  const [listening, setListening] = useState(false);
  const start = () => {
    const w = window as unknown as Record<string, unknown>;
    const Ctor = (w["SpeechRecognition"] ?? w["webkitSpeechRecognition"]) as
      | (new () => { lang: string; interimResults: boolean; onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null; onerror: (() => void) | null; onend: (() => void) | null; start: () => void })
      | undefined;
    if (!Ctor) {
      setMsg(L("Voice search is not supported in this browser. Please type — typing always works.", "Is browser mein voice search support nahi hai. Type karein — typing hamesha kaam karti hai."));
      return;
    }
    try {
      const rec = new Ctor();
      rec.lang = speechLangFor((props.lang ?? "en") as Lang);
      rec.interimResults = false;
      setListening(true);
      setMsg(L("Listening… speak now. Your voice stays in your browser.", "Sun raha hai… ab bolein. Aap ki awaz browser mein rehti hai."));
      rec.onresult = (e) => {
        const text = e.results[0]?.[0]?.transcript ?? "";
        if (text) { props.onText(text); setMsg(L(`Heard: “${text}”`, `Suna: “${text}”`)); }
      };
      rec.onerror = () => { setListening(false); setMsg(L("Could not hear clearly, or microphone permission was denied. Please type instead.", "Awaz saaf nahi ayi, ya microphone permission nahi mili. Type karke try karein.")); };
      rec.onend = () => setListening(false);
      rec.start();
    } catch {
      setListening(false);
      setMsg(L("Voice search could not start. Please type instead.", "Voice search shuru nahi hua. Type karke try karein."));
    }
  };
  return (
    <span className="inline-flex flex-col items-start gap-1">
      <button type="button" onClick={start} aria-label={L("Search by voice", "Awaz se search karein")}
        className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[#a67c1f]/70 bg-[#a67c1f]/10 px-4 py-2.5 font-extrabold">
        {listening ? <MicOff size={17} aria-hidden /> : <Mic size={17} aria-hidden />}
        {listening ? L("Listening…", "Sun raha hai…") : L("Voice search", "Awaz se search")}
      </button>
      {msg && <span role="status" className="text-xs font-semibold text-[var(--dim)]">{msg}</span>}
    </span>
  );
}

/* ---------------- Official Websites directory (searchable) ---------------- */
export interface OfficialSite {
  id: string; name: string; country: string; purpose: "Study" | "Work" | "Visit" | "Hajj & Umrah";
  whatFor: string; url: string; source: string; lastChecked: string; sector: string;
}
export const OFFICIAL_SITES: OfficialSite[] = [
  ...STUDY.filter((s) => s.status !== "not-open-pakistan").map((s) => ({
    id: `study-${s.id}`, name: displayTitle(s), country: s.country, purpose: "Study" as const,
    whatFor: `${s.level} · ${s.institution}. ${effectiveStatus(s) === "discontinued" ? "DISCONTINUED — no applications are accepted; this official page is the closure notice, not an apply page. Do not pay anyone for a place." : effectiveStatus(s) === "closed" ? (isExpired(s.deadline) ? `CLOSED — deadline passed (${s.deadline}); check here for the next cycle, do not pay anyone promising a place now.` : "Currently closed — check here for the next cycle.") : effectiveStatus(s) === "upcoming" ? "UPCOMING — exact dates not officially announced yet; check here for the announcement." : effectiveStatus(s) === "unconfirmed" ? "Deadline not confirmed — check deadline and fees on this official page before applying." : "Apply yourself here; check deadline and fees on this official page."}${s.warning ? ` ${s.warning}` : ""}`,
    url: s.url, source: s.source, lastChecked: s.lastChecked,
    sector: studySector(s) === "private" ? "Private university" : "Government / public",
  })),
  ...JOB_CHANNELS.map((j) => ({
    id: `work-${j.id}`, name: j.title, country: j.countries.join(", "), purpose: "Work" as const,
    whatFor: j.whoCanApply ?? "Official job route — check the live list, salary and permit rules here.",
    url: j.url, source: j.source, lastChecked: j.lastChecked,
    sector: jobSector(j) === "private" ? "Private job / employer" : "Government / official route",
  })),
  ...GUIDES.flatMap((g) => g.links.map((l, i) => ({
    id: `visit-${g.destination}-${i}`, name: l.label, country: g.destination, purpose: "Visit" as const,
    whatFor: `${g.authority}. ${g.formName}. Visit route guidance — apply and pay only here. A visit visa does not allow work.`,
    url: l.url, source: domainOf(l.url), lastChecked: "17 Dec 2026", sector: "Government / official",
  }))),
  { id: "hajj-mora", name: "Ministry of Religious Affairs — Hajj announcements", country: "Pakistan", purpose: "Hajj & Umrah" as const, whatFor: "Official Pakistan Hajj scheme announcements, instalments and registration. Book/pay only in Pak Hajj app / official portal.", url: "https://mora.gov.pk/", source: "mora.gov.pk", lastChecked: "17 Dec 2026", sector: "Government / official" },
  { id: "hajj-apply", name: "Government Hajj online registration (Pak Hajj portal)", country: "Pakistan", purpose: "Hajj & Umrah" as const, whatFor: "Official Pak Hajj portal (hajj.mora.gov.pk). Hajj 2027 vacant-seat registration REOPENED 21 Dec 2026 10:00am PKT, first-come first-served; seat count/closing date not announced. Never pay a private operator directly.", url: "https://hajj.mora.gov.pk/login", source: "hajj.mora.gov.pk (MoRA official)", lastChecked: "21 Dec 2026", sector: "Government / official" },
  { id: "umrah-nusuk", name: "Nusuk — Umrah visa and permits", country: "Saudi Arabia", purpose: "Hajj & Umrah" as const, whatFor: "Official Umrah visa/permit route. Umrah and Rawdah permits are free — never pay anyone for a permit.", url: "https://www.nusuk.sa/en/umrah-visa/", source: "nusuk.sa", lastChecked: "17 Dec 2026", sector: "Government / official" },
  { id: "umrah-ksa", name: "KSA Visa — Umrah visa fees and rules", country: "Saudi Arabia", purpose: "Hajj & Umrah" as const, whatFor: "Official Umrah visa fee and validity rules. Confirm before paying any operator.", url: "https://ksavisa.sa/visa/umrah/details", source: "ksavisa.sa", lastChecked: "17 Dec 2026", sector: "Government / official" },
  { id: "hajj-ministry", name: "Saudi Ministry of Hajj and Umrah", country: "Saudi Arabia", purpose: "Hajj & Umrah" as const, whatFor: "Official Hajj/Umrah services, permits and awareness guides.", url: "https://haj.gov.sa/en/E-Services/Umrah-Permit-Application?sc_lang=en", source: "haj.gov.sa", lastChecked: "17 Dec 2026", sector: "Government / official" },
];

export function OfficialWebsites({ L, lang }: { L: LFn; lang?: string }) {
  const [query, setQuery] = useState("");
  const [purpose, setPurpose] = useState("All");
  const synonyms: Record<string, string> = {
    scholarship: "study", university: "study", job: "work", naukri: "work", germany: "germany", uk: "united kingdom",
    england: "united kingdom", america: "united states", usa: "united states",
    korea: "south korea", turkiye: "turkey", turkey: "turkey", visit: "visit", tourist: "visit", tourism: "visit",
    hajj: "hajj", umrah: "umrah", nusuk: "nusuk", saudi: "saudi arabia", dubai: "united arab emirates",
  };
  const q = query.trim().toLowerCase();
  const expanded = q.split(/\s+/).map((w) => synonyms[w] ?? w).join(" ");
  const quadT = (x: Quad) => L(x[0], x[1]);
  const savedByPurpose: Record<string, Record<string, string> | null> = {
    Study: loadEligibilityAnswers("study"), Work: loadEligibilityAnswers("work"),
    Visit: loadEligibilityAnswers("visit"), "Hajj & Umrah": loadEligibilityAnswers("hajj"),
  };
  const siteVerdict = (site: OfficialSite): { state: EligibilityState; hasAnswers: boolean; hide: boolean } => {
    const saved = savedByPurpose[site.purpose] ?? null;
    let state: EligibilityState = "check";
    let warningOnly = false;
    if (site.purpose === "Study") {
      const listing = STUDY.find((x) => `study-${x.id}` === site.id);
      if (listing) {
        state = studyEligibility(listing, saved ?? {}, quadT).state;
        warningOnly = ["closed", "discontinued", "not-open-pakistan"].includes(effectiveStatus(listing));
      }
    } else if (site.purpose === "Work") {
      const channel = JOB_CHANNELS.find((x) => `work-${x.id}` === site.id);
      if (channel) state = workEligibility(channel, saved ?? {}, quadT).state;
    } else if (site.purpose === "Visit") {
      state = visitEligibility(saved ?? {}, quadT).state;
    } else {
      state = hajjEligibility(saved ?? {}, quadT).state;
    }
    return { state: saved ? state : "check", hasAnswers: !!saved,
      hide: !!saved && state === "no" && !warningOnly };
  };
  const gatedSites = OFFICIAL_SITES.filter((site) => !siteVerdict(site).hide);
  const list = gatedSites.filter((s) =>
    (purpose === "All" || s.purpose === purpose) &&
    (!q || expanded.split(/\s+/).every((w) => `${s.name} ${s.country} ${s.purpose} ${s.whatFor} ${domainOf(s.url)} ${s.sector}`.toLowerCase().includes(w))),
  );
  const closest = list.length === 0
    ? gatedSites.filter((s) => purpose === "All" || s.purpose === purpose).slice(0, 3)
    : [];
  return (
    <div className="mt-5 space-y-4">
      <section className="rounded-3xl bg-[#1d4ed8] p-5 text-white shadow-lg sm:p-6">
        <h2 className="text-2xl font-extrabold">{L("Official Websites — search by country or purpose", "Official Websites — mulk ya purpose se search karein")}</h2>
        <p className="mt-2 leading-relaxed text-white/85">
          {L("Only real official government, university and employer websites. The full domain is shown on every button so you can check it before you tap. Apply and pay only on the official site. Fake look-alike sites and agents copy official names — always compare the domain letter by letter.",
             "Sirf asal official government, university aur employer websites. Har button par poora domain likha hai taake tap se pehle check kar saken. Apply aur payment sirf official site par karein. Jaali look-alike sites aur agents official naam copy karte hain — domain hamesha harf ba harf milayein.")}
        </p>
        <div className="mt-4 flex flex-wrap items-start gap-2">
          <div className="relative min-w-0 flex-1 basis-64">
            <Search size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-white/60" aria-hidden />
            <input aria-label={L("Search official websites by country or purpose", "Official websites mulk ya purpose se search karein")}
              value={query} onChange={(e) => setQuery(e.target.value)}
              placeholder={L("Search: Germany, scholarship, job, visit, Umrah…", "Search: Germany, scholarship, job, visit, Umrah…")}
              className="w-full rounded-xl border border-white/25 bg-white/10 py-3 pl-11 pr-3.5 text-base text-white placeholder:text-white/60 outline-none focus:border-[#d9b45c]" />
          </div>
          <VoiceSearchButton L={L} lang={lang} onText={setQuery} />
        </div>
        <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label={L("Filter by purpose", "Purpose se filter karein")}>
          {["All", "Study", "Work", "Visit", "Hajj & Umrah"].map((p) => (
            <button key={p} type="button" aria-pressed={purpose === p} onClick={() => setPurpose(p)}
              className={`min-h-11 rounded-full px-4 py-2.5 font-extrabold ${purpose === p ? "bg-[#d9b45c] text-[#1d4ed8]" : "border border-white/40 text-white"}`}>
              {p === "All" ? L("All purposes", "Sab purposes") : p}
            </button>
          ))}
        </div>
        <p aria-live="polite" className="mt-3 font-extrabold">{list.length} {L("official websites shown", "official websites dikh rahi hain")}</p>
        {(query || purpose !== "All") && (
          <div className="mt-2 flex flex-wrap gap-2">
            {query && (
              <span className="flex items-center gap-1 rounded-full bg-white/15 py-1 pl-3 pr-1 text-sm font-bold">
                {L("Search", "Search")}: {query}
                <button type="button" aria-label={L("Remove search filter", "Search filter hatayein")} onClick={() => setQuery("")} className="flex h-11 w-11 items-center justify-center rounded-full bg-white/20"><X size={14} aria-hidden /></button>
              </span>
            )}
            {purpose !== "All" && (
              <span className="flex items-center gap-1 rounded-full bg-white/15 py-1 pl-3 pr-1 text-sm font-bold">
                {purpose}
                <button type="button" aria-label={L("Remove purpose filter", "Purpose filter hatayein")} onClick={() => setPurpose("All")} className="flex h-11 w-11 items-center justify-center rounded-full bg-white/20"><X size={14} aria-hidden /></button>
              </span>
            )}
            <button type="button" onClick={() => { setQuery(""); setPurpose("All"); }} className="min-h-11 px-3 font-extrabold underline decoration-[#d9b45c] decoration-2 underline-offset-2">
              {L("Clear all filters", "Saaray filters clear karein")}
            </button>
          </div>
        )}
      </section>

      <p className="rounded-2xl bg-[var(--surface2)] p-4 text-base font-bold leading-relaxed" role="status">
        {eligibilityBanner(Object.values(savedByPurpose).some(Boolean), quadT)}
      </p>
      <p role="alert" className="rounded-2xl border border-[#b3261e]/40 bg-[#b3261e]/5 p-4 font-semibold leading-relaxed">
        <ShieldAlert size={17} className="mr-1.5 inline text-[var(--red)]" aria-hidden />
        {L("Warning: We have no link with any government, university or employer, and we never collect fees or documents. If a site asks for payment to a personal account, or the domain is even one letter different, stop — it is not official.",
           "Warning: Kisi government, university ya employer se hamara koi link nahi, aur hum kabhi fees ya documents nahi lete. Agar koi site personal account mein payment mange, ya domain mein ek harf bhi farq ho, ruk jayein — woh official nahi hai.")}
      </p>

      {(list.length ? list : closest).map((s) => (
        <article key={s.id} className={cardCls}>
          {list.length === 0 && <p className="mb-2 inline-block rounded-full bg-[#a67c1f]/15 px-3 py-1 text-xs font-extrabold text-[var(--amber)]">{L("CLOSEST OFFICIAL OPTION", "QAREEBI OFFICIAL OPTION")}</p>}
          <div className="flex flex-wrap gap-1.5">
            <span className="rounded-full bg-[#1d4ed8] px-3 py-1 text-xs font-extrabold text-white dark:bg-[#a67c1f] dark:text-[#0b1220]">{s.purpose}</span>
            <span className="rounded-full bg-[var(--surface2)] px-3 py-1 text-xs font-extrabold">{s.sector}</span>
            <span className="rounded-full bg-[var(--surface2)] px-3 py-1 text-xs font-extrabold">{s.country}</span>
            <span className={eligibilityBadgeClass(siteVerdict(s).state)}>{eligibilityBadge(siteVerdict(s).state, quadT)}</span>
          </div>
          <h3 className="mt-2 text-lg font-extrabold leading-snug">{s.name}</h3>
          <p className="mt-1.5 leading-relaxed"><strong>{L("What it is for:", "Yeh kis kaam ke liye hai:")}</strong> {s.whatFor}</p>
          <a href={s.url} target="_blank" rel="noreferrer" className={`${btnCls} mt-3 w-full sm:w-auto`}>
            {L("Open official website", "Official website kholein")} · <bdi dir="ltr">{domainOf(s.url)}</bdi> <ExternalLink size={16} aria-hidden />
          </a>
          <p className="mt-2 text-sm text-[var(--dim)]">
            <strong className="text-[var(--text)]">{L("Source:", "Source:")}</strong> {s.source} · <strong className="text-[var(--text)]">{L("Last checked:", "Last check:")}</strong> {s.lastChecked}
          </p>
        </article>
      ))}
      {list.length === 0 && (
        <section className={`${cardCls} text-center`}>
          <p className="font-extrabold">{L("No official website matches that search yet.", "Us search par abhi koi official website nahi mili.")}</p>
          <p className="mx-auto mt-2 max-w-xl leading-relaxed text-[var(--dim)]">
            {L("Try a country name (Germany, Canada, Saudi Arabia) or a simple word (scholarship, job, visit, Umrah). Options you are not eligible for are hidden; the closest eligible/check-official options are labelled above. We never guess a government link.",
               "Mulk ka naam (Germany, Canada, Saudi Arabia) ya asaan lafz (scholarship, job, visit, Umrah) try karein. Jin options ke liye aap eligible nahi, woh chhupaye gaye hain; qareebi eligible/check-official options oopar label ke saath hain. Hum government link ka andaza kabhi nahi lagatay.")}
          </p>
          <button type="button" onClick={() => { setQuery(""); setPurpose("All"); }} className={`${btnCls} mt-3`}>
            {L("Show all official websites", "Saari official websites dikhayein")}
          </button>
        </section>
      )}
    </div>
  );
}

/* ---------------- Practice form (rehearsal only) ---------------- */
export function PracticeFormTool({ L }: { L: LFn }) {
  const [f, setF] = useState<Record<string, string>>({});
  const [checked, setChecked] = useState(false);
  const fields: [string, string, string][] = [
    ["name", "Full name (exactly as on passport)", "Poora naam (bilkul passport jaisa)"],
    ["dob", "Date of birth (practice only)", "Date of birth (sirf practice)"],
    ["nationality", "Nationality", "Nationality"],
    ["destination", "Country you want to go to", "Kis mulk jana hai"],
    ["purpose", "Purpose: study / work / visit / Hajj-Umrah", "Purpose: study / work / visit / Hajj-Umrah"],
    ["travel", "Planned travel or start date", "Safar ya start ki planned date"],
    ["funds", "How will you pay fees and living costs?", "Fees aur rehne ka kharcha kaisay dein ge?"],
    ["family", "Spouse / children travelling with you?", "Spouse / bachay saath ja rahe hain?"],
    ["history", "Previous visas or refusals (be honest)", "Pehle visa ya refusal (sach likhein)"],
  ];
  const missing = fields.filter(([k]) => !(f[k] ?? "").trim());
  return (
    <div>
      <p role="alert" className="rounded-2xl border-2 border-[#b3261e]/50 bg-[#b3261e]/5 p-4 text-center text-lg font-extrabold leading-relaxed">
        PRACTICE — NOT AN OFFICIAL FORM — NEVER SUBMITTED
        <span className="block text-sm font-bold">{L("This only helps you rehearse. Nothing is sent anywhere. Do not type passport numbers, bank details, passwords or OTP codes here.", "Yeh sirf practice ke liye hai. Kuch kahin send nahi hota. Yahan passport number, bank details, password ya OTP na likhein.")}</span>
      </p>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        {fields.map(([k, en, ur]) => (
          <div key={k}>
            <label htmlFor={`practice-${k}`} className={labelCls}>{L(en, ur)}</label>
            <input id={`practice-${k}`} aria-label={L(en, ur)} className={inputCls} value={f[k] ?? ""}
              onChange={(e) => setF({ ...f, [k]: e.target.value })} />
          </div>
        ))}
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" className={btnCls} onClick={() => setChecked(true)}>{L("Check my practice form", "Mera practice form check karein")}</button>
        <button type="button" className={btn2Cls} onClick={() => { setF({}); setChecked(false); }}>{L("Clear and start again", "Clear karke dobara shuru karein")}</button>
      </div>
      {checked && (
        <div role="status" className="mt-4 rounded-2xl bg-[var(--surface2)] p-4 leading-relaxed">
          {missing.length === 0
            ? <p className="font-extrabold text-[var(--teal)]"><CheckCircle2 size={17} className="mr-1.5 inline" aria-hidden />{L("Practice complete. Now fill the real form yourself on the official website, with the same true answers.", "Practice mukammal. Ab asal form official website par khud bharein, wohi sachay jawab ke saath.")}</p>
            : <><p className="font-extrabold text-[var(--amber)]">{L("Still empty — the official form will ask these too:", "Abhi khaali hai — official form bhi yeh poochega:")}</p>
              <ul className="mt-1 list-disc pl-5">{missing.map(([k, en, ur]) => <li key={k}>{L(en, ur)}</li>)}</ul></>}
        </div>
      )}
    </div>
  );
}

/* ---------------- Savings plan ---------------- */
export function SavingsPlanTool({ L }: { L: LFn }) {
  /* Currency follows the user's own choice (25 Dec 2026 global
     audit) — never assumed PKR. */
  const CUR = (() => { try { return localStorage.getItem("currency") ?? "USD"; } catch { return "USD"; } })();
  const [total, setTotal] = useState("1500000");
  const [saved, setSaved] = useState("200000");
  const [monthly, setMonthly] = useState("80000");
  const [months, setMonths] = useState("12");
  const remaining = Math.max(0, num(total) - num(saved));
  const monthsNeeded = num(monthly) > 0 ? Math.ceil(remaining / num(monthly)) : 0;
  const neededMonthly = num(months) > 0 ? Math.ceil(remaining / num(months)) : 0;
  const pct = num(total) > 0 ? Math.min(100, Math.round((num(saved) / num(total)) * 100)) : 0;
  const field = (id: string, en: string, ur: string, v: string, set: (x: string) => void) => (
    <div><label htmlFor={id} className={labelCls}>{L(en, ur)}</label>
      <input id={id} aria-label={L(en, ur)} inputMode="numeric" type="number" min="0" className={inputCls} value={v} onChange={(e) => set(e.target.value)} /></div>
  );
  return (
    <div>
      <p className="leading-relaxed text-[var(--dim)]">{L("Plan monthly saving toward your real total cost (official fees + tests + documents + travel). This is your own plan — no one can guarantee a visa or a job.", "Apne asal kul kharchay (official fees + tests + documents + travel) ke liye mahina saving plan karein. Yeh aap ka apna plan hai — visa ya job ki guarantee koi nahi de sakta.")}</p>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        {field("save-total", `Total cost target (${CUR})`, `Kul kharcha target (${CUR})`, total, setTotal)}
        {field("save-saved", `Already saved (${CUR})`, `Pehle se bachaya hua (${CUR})`, saved, setSaved)}
        {field("save-monthly", `I can save every month (${CUR})`, `Har mahina bacha sakta hoon (${CUR})`, monthly, setMonthly)}
        {field("save-months", "Months I have before deadline", "Deadline se pehle mahinay", months, setMonths)}
      </div>
      <div role="status" className="mt-4 rounded-2xl bg-[var(--surface2)] p-4 leading-relaxed">
        <p className="text-sm font-extrabold uppercase tracking-wide text-[var(--dim)]">{L("Still to save", "Abhi bachana baaki")}</p>
        <p className="text-3xl font-extrabold">{CUR} {fmt(remaining)}</p>
        <div className="mt-2 h-3 overflow-hidden rounded-full bg-[var(--border)]" aria-hidden>
          <div className="h-full bg-[#15803d]" style={{ width: `${pct}%` }} />
        </div>
        <p className="mt-1 font-bold">{pct}% {L("saved", "bacha liya")}</p>
        <dl className="mt-2">
          <div className="flex flex-wrap justify-between gap-2"><dt>{L("At your monthly saving, time needed", "Aap ki mahina saving par, waqt chahiye")}</dt><dd className="font-extrabold">{monthsNeeded} {L("months", "mahinay")}</dd></div>
          <div className="flex flex-wrap justify-between gap-2"><dt>{L("To finish in your chosen months, save monthly", "Apne chosen mahinon mein khatam karne ke liye, har mahina bachayein")}</dt><dd className="font-extrabold">{CUR} {fmt(neededMonthly)}</dd></div>
        </dl>
        {remaining === 0 && <p className="mt-2 font-extrabold text-[var(--teal)]">{L("Target reached. Keep the money safe and confirm official fees before paying.", "Target poora. Paisay mehfooz rakhein aur pay karne se pehle official fees confirm karein.")}</p>}
      </div>
    </div>
  );
}

/* ---------------- Family plan ---------------- */
export function FamilyPlanTool({ L }: { L: LFn }) {
  const [door, setDoor] = useState("Study");
  const [spouse, setSpouse] = useState("1");
  const [children, setChildren] = useState("2");
  const [feeEach, setFeeEach] = useState("0");
  const people = 1 + num(spouse) + num(children);
  return (
    <div>
      <p className="leading-relaxed text-[var(--dim)]">{L("Family rules are different for every country and visa. Spouse work rights are never automatic, children need their own visa, and income, housing, marriage/birth certificates and per-person fees are checked by the official authority. Always confirm on the official website for your exact route.", "Family rules har mulk aur visa ke liye alag hain. Spouse ko kaam ka haq khud-ba-khud nahi milta, bachon ko apna visa chahiye, aur income, rehaish, marriage/birth certificates aur har shakhs ki fee official authority check karti hai. Apne exact route ke liye hamesha official website par confirm karein.")}</p>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <div><label htmlFor="family-door" className={labelCls}>{L("Your route", "Aap ka route")}</label>
          <select id="family-door" aria-label={L("Your route", "Aap ka route")} className={inputCls} value={door} onChange={(e) => setDoor(e.target.value)}>
            <option>Study</option><option>Work</option><option>Visit</option><option>Hajj & Umrah</option>
          </select></div>
        <div><label htmlFor="family-spouse" className={labelCls}>{L("Spouse travelling (0 or 1)", "Spouse saath (0 ya 1)")}</label>
          <input id="family-spouse" aria-label={L("Spouse travelling", "Spouse saath")} type="number" min="0" max="1" className={inputCls} value={spouse} onChange={(e) => setSpouse(e.target.value)} /></div>
        <div><label htmlFor="family-children" className={labelCls}>{L("Children travelling", "Bachay saath")}</label>
          <input id="family-children" aria-label={L("Children travelling", "Bachay saath")} type="number" min="0" className={inputCls} value={children} onChange={(e) => setChildren(e.target.value)} /></div>
        <div><label htmlFor="family-fee" className={labelCls}>{L("Official fee per person (from official site)", "Har shakhs ki official fee (official site se)")}</label>
          <input id="family-fee" aria-label={L("Official fee per person", "Har shakhs ki official fee")} type="number" min="0" className={inputCls} value={feeEach} onChange={(e) => setFeeEach(e.target.value)} /></div>
      </div>
      <div role="status" className="mt-4 space-y-2 rounded-2xl bg-[var(--surface2)] p-4 leading-relaxed">
        <p><strong>{L("People in this plan:", "Is plan mein log:")}</strong> <strong>{people}</strong> ({L("you + spouse + children", "aap + spouse + bachay")})</p>
        <p><strong>{L("Official fees estimate:", "Official fees estimate:")}</strong> <strong>{fmt(people * num(feeEach))}</strong> {L("(your typed per-person fee × people; confirm the real fee officially)", "(aap ki likhi per-person fee × log; asal fee officially confirm karein)")}</p>
        <ul className="list-disc space-y-1 pl-5">
          <li>{L("Documents usually needed: marriage certificate, children birth certificates, family registration, passports for everyone — attested/translated where the official list says so.", "Aam documents: marriage certificate, bachon ke birth certificates, family registration, sab ke passports — jahan official list kahe wahan attested/translated.")}</li>
          <li>{door === "Study" ? L("Study: some countries allow spouse/children, many do not. Check dependant rules and extra proof-of-funds before admission.", "Study: kuch mulk spouse/bachon ko ijazat dete hain, bohat se nahi. Admission se pehle dependant rules aur extra proof-of-funds check karein.")
            : door === "Work" ? L("Work: family residence usually needs a minimum salary, suitable housing and employer/government approval. Spouse work permission is separate.", "Work: family residence ke liye aam tor par minimum salary, munasib rehaish aur employer/government approval chahiye. Spouse ki work permission alag hoti hai.")
            : door === "Visit" ? L("Visit: every family member needs their own visit application, funds proof and return plan. A visit visa never allows work or settling.", "Visit: har family member ko apni alag visit application, funds proof aur wapsi plan chahiye. Visit visa par kaam ya settle hona allowed nahi.")
            : L("Hajj/Umrah: every pilgrim needs their own official booking/permit route. Family papers may be asked; permits are free and nobody can guarantee a seat or Rawdah slot.", "Hajj/Umrah: har zaair ko apna official booking/permit route chahiye. Family papers mange ja sakte hain; permits free hain aur seat ya Rawdah slot ki guarantee koi nahi de sakta.")}</li>
          <li>{L("School and health cover for children differ by country — check before you travel, never assume free schooling or treatment.", "Bachon ki school aur health cover har mulk mein alag hai — safar se pehle check karein, free school/ilaaj farz na karein.")}</li>
        </ul>
      </div>
    </div>
  );
}

/* ---------------- First 30 days ---------------- */
export function First30DaysTool({ L }: { L: LFn }) {
  const weeks: [string, string, string[]][] = [
    ["Week 1 — Land safely", "Hafta 1 — Mehfooz pohanchain", [
      "Keep passport, visa/permit, contract or admission letter copies on your phone and on paper.",
      "Buy a local SIM only from an official shop with your passport; never from a stranger.",
      "Confirm your housing address in writing. Do not pay rent to a personal account without a contract and receipt.",
      "Tell family your address and a local emergency number. Save embassy/consulate contact.",
    ]],
    ["Week 2 — Register and bank", "Hafta 2 — Registration aur bank", [
      "Complete local registration / residence permit steps before the official deadline.",
      "Open a bank account only at a real bank branch or official bank app. Never share OTP codes.",
      "Get your tax/social number if your country requires it for work or study.",
      "Learn bus/train routes and keep transport card topped up.",
    ]],
    ["Week 3 — Work or study properly", "Hafta 3 — Kaam ya study sahi tareeqay se", [
      "Work only for the employer and job on your permit. Working without a work permit is illegal in most countries.",
      "Keep your signed contract, payslips and attendance. Salary must match the contract.",
      "Students: register with your university, attend orientation, and follow work-hour limits.",
      "Start job search only through official/employer sites. Never pay for a job.",
    ]],
    ["Week 4 — Settle and stay safe", "Hafta 4 — Settle hon aur mehfooz rahen", [
      "Check health insurance is active and know your nearest hospital/clinic.",
      "Renewals: note visa, permit, passport and insurance expiry dates in your calendar.",
      "Send money home only through banks/licensed services with a receipt.",
      "If anyone threatens you or keeps your passport, contact police, labour office or your embassy.",
    ]],
  ];
  const [done, setDone] = useState<Record<string, boolean>>({});
  const total = weeks.reduce((a, w) => a + w[2].length, 0);
  const doneCount = Object.values(done).filter(Boolean).length;
  return (
    <div>
      <p className="leading-relaxed text-[var(--dim)]">{L("Plain-word checklist for your first month after arrival. Tick each item when done. Rules differ by country — your visa/permit conditions are final.", "Pohanchne ke baad pehle mahinay ki asaan checklist. Jo ho jaye tick karein. Rules har mulk mein alag hain — aap ke visa/permit ki shartein final hain.")}</p>
      <p aria-live="polite" className="mt-2 font-extrabold">{doneCount} / {total} {L("done", "ho gaya")}</p>
      {weeks.map(([en, ur, items]) => (
        <section key={en} className="mt-4 rounded-2xl border border-[var(--border)] p-4">
          <h4 className="font-extrabold">{L(en, ur)}</h4>
          <ul className="mt-2 space-y-2">
            {items.map((item) => (
              <li key={item}>
                <label className="flex cursor-pointer items-start gap-2.5 leading-relaxed">
                  <input type="checkbox" className="mt-1 h-5 w-5 shrink-0 accent-[#15803d]"
                    aria-label={item} checked={!!done[item]}
                    onChange={(e) => setDone({ ...done, [item]: e.target.checked })} />
                  <span>{item}</span>
                </label>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

/* ---------------- Final mistake-check + document perfection ---------------- */
const DOC_CHECKS: [string, string][] = [
  ["Correct document in correct checklist slot", "Sahi document sahi checklist slot mein"],
  ["Readable — not blurry, not dark, not cut off", "Parha ja sakay — blur, andhera ya kata hua na ho"],
  ["Correct orientation (not upside down / sideways)", "Sahi direction (ulta ya side par na ho)"],
  ["All pages present, no missing page", "Saaray pages hain, koi page missing nahi"],
  ["Name spelling same on every document", "Har document par naam ki spelling ek jaisi"],
  ["Expiry valid (passport / IELTS / medical / photo)", "Expiry valid hai (passport / IELTS / medical / photo)"],
  ["Photo size and background as officially required", "Photo size aur background official requirement jaisa"],
  ["No duplicate document uploaded twice", "Koi document do dafa upload nahi"],
  ["Filename clear and order correct (01, 02, 03…)", "Filename saaf aur tartib sahi (01, 02, 03…)"],
];
export function FinalCheckTool({ L }: { L: LFn }) {
  const [deadline, setDeadline] = useState("");
  const [passportExpiry, setPassportExpiry] = useState("");
  const [travel, setTravel] = useState("");
  const [namePassport, setNamePassport] = useState("");
  const [nameForm, setNameForm] = useState("");
  const [sizeMb, setSizeMb] = useState("");
  const [limitMb, setLimitMb] = useState("");
  const [fee, setFee] = useState("");
  const [link, setLink] = useState("");
  const [docs, setDocs] = useState<Record<string, string>>({});
  const [ran, setRan] = useState(false);
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const days = (iso: string) => iso ? Math.ceil((new Date(`${iso}T00:00:00`).getTime() - today.getTime()) / 86400000) : null;
  const results: { ok: boolean; text: string }[] = [];
  if (ran) {
    const dd = days(deadline);
    results.push(dd === null ? { ok: false, text: L("Deadline not entered — enter the official last date.", "Deadline nahi likhi — official last date likhein.") }
      : dd < 0 ? { ok: false, text: L("Deadline has passed. Do not pay anyone — prepare for the next cycle officially.", "Deadline guzar gayi. Kisi ko pay na karein — aglay cycle ki official tayyari karein.") }
      : { ok: true, text: L(`Deadline in ${dd} days.`, `Deadline mein ${dd} din baaki.`) });
    const pe = days(passportExpiry); const tv = days(travel);
    results.push(pe === null ? { ok: false, text: L("Passport expiry not entered.", "Passport expiry nahi likhi.") }
      : pe < 180 ? { ok: false, text: L("Passport expires in under 6 months — renew before applying where the 6-month rule applies.", "Passport 6 mahinay se kam mein expire hota hai — jahan 6-month rule hai wahan apply se pehle renew karein.") }
      : { ok: true, text: L("Passport validity looks fine (still check your route's exact rule).", "Passport validity theek lagti hai (apne route ka exact rule phir bhi check karein).") });
    if (tv !== null && pe !== null) results.push({ ok: pe > tv, text: pe > tv ? L("Passport is valid beyond your travel/start date.", "Passport aap ki travel/start date ke baad tak valid hai.") : L("Passport expires before travel/start — fix this first.", "Passport travel/start se pehle expire hota hai — pehle yeh theek karein.") });
    const norm = (x: string) => x.trim().toLowerCase().replace(/\s+/g, " ");
    results.push(!namePassport || !nameForm ? { ok: false, text: L("Enter name on passport and name on form to check spelling match.", "Naam match check karne ke liye passport wala aur form wala naam likhein.") }
      : norm(namePassport) === norm(nameForm) ? { ok: true, text: L("Names match exactly.", "Naam bilkul match karte hain.") }
      : { ok: false, text: L("Name mismatch! Fix the form to match the passport spelling exactly.", "Naam match nahi! Form ko passport spelling jaisa theek karein.") });
    results.push(!sizeMb || !limitMb ? { ok: false, text: L("Enter file size and portal limit (MB) to check size.", "Size check ke liye file size aur portal limit (MB) likhein.") }
      : num(sizeMb) <= num(limitMb) ? { ok: true, text: L("File size is within the portal limit.", "File size portal limit ke andar hai.") }
      : { ok: false, text: L("File is too big — compress it in File Builder, then re-check readability.", "File bohat bari hai — File Builder mein compress karein, phir readability dobara check karein.") });
    results.push({ ok: !!fee.trim(), text: fee.trim() ? L(`Fee you will pay: ${fee}. Pay only this amount, only on the official portal.`, `Jo fee dein ge: ${fee}. Sirf yahi amount, sirf official portal par dein.`) : L("Fee not entered — copy the exact fee from the official site.", "Fee nahi likhi — exact fee official site se likhein.") });
    results.push({ ok: /^https:\/\//i.test(link.trim()), text: /^https:\/\//i.test(link.trim()) ? L(`Official link domain: ${domainOf(link.trim())} — compare it letter by letter with the directory.`, `Official link domain: ${domainOf(link.trim())} — directory se harf ba harf milayein.`) : L("Paste the official https link and check its domain.", "Official https link paste karein aur domain check karein.") });
    for (const [en, ur] of DOC_CHECKS) {
      const v = docs[en] ?? "";
      results.push({ ok: v === "ready", text: `${L(en, ur)} — ${v === "ready" ? L("Ready", "Ready") : v === "fix" ? L("Fix this: replace / re-scan / edit in File Builder, then re-check.", "Fix this: File Builder mein replace / re-scan / edit karein, phir dobara check karein.") : L("Not checked yet.", "Abhi check nahi hua.")}` });
    }
  }
  const field = (id: string, en: string, ur: string, v: string, set: (x: string) => void, type = "text") => (
    <div><label htmlFor={id} className={labelCls}>{L(en, ur)}</label>
      <input id={id} aria-label={L(en, ur)} type={type} className={inputCls} value={v} onChange={(e) => set(e.target.value)} /></div>
  );
  return (
    <div>
      <p className="leading-relaxed text-[var(--dim)]">{L("Last check before you submit yourself on the official portal: deadline, passport expiry, name spelling, file size, fee and official link — plus document-by-document Ready / Fix this. We never claim a document is genuine or guaranteed accepted; the official authority decides.", "Official portal par khud submit karne se pehle aakhri check: deadline, passport expiry, naam spelling, file size, fee aur official link — aur har document ke liye Ready / Fix this. Hum kabhi nahi kehte ke document genuine hai ya lazmi accept hoga; faisla official authority ka hai.")}</p>
      <p role="alert" className="mt-3 rounded-2xl bg-[#b3261e]/5 p-3.5 font-bold leading-relaxed">
        {L("Never paste passwords, OTP codes or bank/card details here or anywhere except the official portal itself.", "Password, OTP ya bank/card details yahan ya kahin paste na karein — sirf official portal par.")}
      </p>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        {field("final-deadline", "Official deadline / last date", "Official deadline / last date", deadline, setDeadline, "date")}
        {field("final-passport", "Passport expiry date", "Passport expiry date", passportExpiry, setPassportExpiry, "date")}
        {field("final-travel", "Travel / course / job start date", "Travel / course / job start date", travel, setTravel, "date")}
        {field("final-fee", "Exact official fee (with currency)", "Exact official fee (currency ke saath)", fee, setFee)}
        {field("final-name-passport", "Name exactly as on passport", "Naam bilkul passport jaisa", namePassport, setNamePassport)}
        {field("final-name-form", "Name exactly as on your form", "Naam bilkul form jaisa", nameForm, setNameForm)}
        {field("final-size", "Your file size (MB)", "Aap ki file size (MB)", sizeMb, setSizeMb, "number")}
        {field("final-limit", "Portal size limit (MB)", "Portal size limit (MB)", limitMb, setLimitMb, "number")}
        <div className="sm:col-span-2">{field("final-link", "Official website link you will submit on", "Official website link jahan submit karein ge", link, setLink, "url")}</div>
      </div>
      <h4 className="mt-5 font-extrabold">{L("Document-by-document check", "Har document ka check")}</h4>
      <div className="mt-2 space-y-2">
        {DOC_CHECKS.map(([en, ur]) => (
          <div key={en} className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--border)] p-3.5">
            <span className="min-w-0 flex-1 basis-56 leading-relaxed">{L(en, ur)}</span>
            <span className="flex gap-2">
              <button type="button" aria-pressed={docs[en] === "ready"} aria-label={`${L("Ready", "Ready")}: ${L(en, ur)}`}
                onClick={() => setDocs({ ...docs, [en]: "ready" })}
                className={`min-h-11 rounded-xl px-4 py-2.5 font-extrabold ${docs[en] === "ready" ? "bg-[#15803d] text-white" : "border border-[var(--border)]"}`}>
                {L("Ready", "Ready")}
              </button>
              <button type="button" aria-pressed={docs[en] === "fix"} aria-label={`${L("Fix this", "Fix this")}: ${L(en, ur)}`}
                onClick={() => setDocs({ ...docs, [en]: "fix" })}
                className={`min-h-11 rounded-xl px-4 py-2.5 font-extrabold ${docs[en] === "fix" ? "bg-[#b3261e] text-white" : "border border-[var(--border)]"}`}>
                {L("Fix this", "Fix this")}
              </button>
            </span>
          </div>
        ))}
      </div>
      <button type="button" className={`${btnCls} mt-4`} onClick={() => setRan(true)}>
        {L("Run final mistake-check", "Final mistake-check chalain")}
      </button>
      {ran && (
        <div role="status" className="mt-4 space-y-2">
          <p className="font-extrabold">{results.filter((r) => r.ok).length} / {results.length} {L("ready", "ready")} · {results.filter((r) => !r.ok).length} {L("to fix", "theek karne hain")}</p>
          {results.map((r, i) => (
            <p key={i} className={`flex items-start gap-2 rounded-2xl p-3.5 leading-relaxed ${r.ok ? "bg-[#15803d]/5" : "bg-[#b3261e]/5 font-semibold"}`}>
              {r.ok ? <CheckCircle2 size={17} className="mt-0.5 shrink-0 text-[var(--teal)]" aria-hidden /> : <AlertTriangle size={17} className="mt-0.5 shrink-0 text-[var(--red)]" aria-hidden />}
              <span>{r.text}</span>
            </p>
          ))}
        </div>
      )}
    </div>
  );
}

/* ---------------- PhD Supervisor Finder ---------------- */
export interface Supervisor {
  id: string; name: string; title: string; university: string; country: string; department: string;
  research: string[]; education: string; history: string; publications: string;
  funding: string; students: string; accepting: string; email: string | null; url: string; lastChecked: string;
}
const NOT_STATED = "Not stated on official profile — check the official page or ask politely by email.";
export const SUPERVISORS: Supervisor[] = [
  { id: "xin-gao", name: "Prof. Xin Gao", title: "Professor, Computer Science", university: "KAUST (King Abdullah University of Science and Technology)", country: "Saudi Arabia", department: "Computer Science / Computational Bioscience",
    research: ["Artificial Intelligence", "Machine Learning", "Bioinformatics", "Computational Biology", "Healthcare AI"],
    education: "PhD Computer Science, University of Waterloo, Canada (2009); BSc Tsinghua University (2004).",
    history: "Professor at KAUST; associate editor of several bioinformatics/AI journals; 400+ research articles and 60+ international patents stated on official profile.",
    publications: "Recent listed: SkinGPT-4 dermatological diagnosis, Nature Communications (2024); PPML-Omics, Science Advances (2023).",
    funding: NOT_STATED, students: NOT_STATED, accepting: NOT_STATED, email: null,
    url: "https://www.kaust.edu.sa/en/study/faculty/xin-gao", lastChecked: "17 Dec 2026" },
  { id: "roberto-di-pietro", name: "Prof. Roberto Di Pietro", title: "Professor, Computer Science", university: "KAUST", country: "Saudi Arabia", department: "Computer Science (CEMSE)",
    research: ["Cybersecurity", "AI-driven Security", "Blockchain", "Cloud Security", "Applied Cryptography"],
    education: "PhD Computer Science, University of Rome (2004); MS Computer Science and MS Informatics, University of Pisa.",
    history: "25+ years in cybersecurity across private sector, government and academia; IEEE Fellow; ACM Distinguished Scientist (official profile).",
    publications: "Four books and extensive articles stated; example: PAST-AI, IEEE Transactions on Information Forensics and Security (2023).",
    funding: "Official profile states more than USD 9 million secured as LPI/PI.", students: NOT_STATED, accepting: NOT_STATED, email: null,
    url: "https://www.kaust.edu.sa/en/study/faculty/roberto-di-pietro", lastChecked: "17 Dec 2026" },
  { id: "ivan-viola", name: "Prof. Ivan Viola", title: "Professor, Computer Science", university: "KAUST", country: "Saudi Arabia", department: "Computer Science",
    research: ["Computer Graphics", "Visual Computing", "3D Visualization", "Nanovisualization", "Biology Visualization"],
    education: "PhD Computer Science, TU Wien, Austria (2005); MSc TU Wien (2002).",
    history: "Previously full professor at University of Bergen; Austrian Computer Graphics Award 2016 (official profile).",
    publications: "100+ scientific papers stated; example: Labels on Levels, IEEE Transactions on Visualization and Computer Graphics.",
    funding: NOT_STATED, students: NOT_STATED, accepting: NOT_STATED, email: null,
    url: "https://www.kaust.edu.sa/en/study/faculty/ivan-viola", lastChecked: "17 Dec 2026" },
  { id: "david-keyes", name: "Prof. David E. Keyes", title: "Professor, Applied Mathematics and Computational Science", university: "KAUST", country: "Saudi Arabia", department: "Applied Mathematics / Computer Science / Mechanical Engineering",
    research: ["Parallel Computing", "Numerical Analysis", "Computational Science", "Extreme Computing", "Data Science"],
    education: "PhD Applied Mathematics, Harvard University (1984); Princeton (1978).",
    history: "Founding dean of KAUST Mathematical and Computer Sciences and Engineering Division (2009–2012); SIAM/AMS/AAAS Fellow (official profile).",
    publications: "Co-created Newton–Krylov–Schwarz and Additive Schwarz Preconditioned Inexact Newton methods (official profile).",
    funding: NOT_STATED, students: NOT_STATED, accepting: NOT_STATED, email: null,
    url: "https://www.kaust.edu.sa/en/study/faculty/david-keyes", lastChecked: "17 Dec 2026" },
  { id: "basem-shihada", name: "Prof. Basem Shihada", title: "Professor, Computer Science", university: "KAUST", country: "Saudi Arabia", department: "Computer Science / Electrical and Computer Engineering",
    research: ["Wireless Systems", "Internet of Things", "Underwater Networks", "Molecular Communication", "Non-terrestrial Systems"],
    education: "PhD Computer Science, University of Waterloo, Canada (2007); MS Dalhousie; BS UAE University.",
    history: "KAUST founding faculty member (2008); led Aqua-Fi underwater Wi-Fi demonstration (official profile).",
    publications: "Extensive wireless/networking publications stated on official profile.",
    funding: NOT_STATED, students: NOT_STATED, accepting: NOT_STATED, email: null,
    url: "https://www.kaust.edu.sa/en/study/faculty/basem-shihada", lastChecked: "17 Dec 2026" },
  { id: "raian-ali", name: "Dr. Raian Ali", title: "Professor and UNESCO Chair", university: "Hamad Bin Khalifa University (HBKU)", country: "Qatar", department: "College of Science and Engineering — Computing and Electrical Engineering",
    research: ["Technology and Human Behaviour", "Digital Wellbeing", "Digital Addiction", "Human Factors in AI"],
    education: "PhD Computer Science, University of Trento, Italy (2010); BSc Informatics Engineering.",
    history: "UNESCO Chair in digital technologies and human behaviour (2025–2029); previously Bournemouth University and University of Limerick (official profile).",
    publications: "Recent listed: Can ChatGPT Be Addictive? Human-Centric Intelligent Systems (2025).",
    funding: "Official profile states he leads a USD 3.8 million digital citizenship cluster in Qatar (2022–2027).",
    students: "Official profile states the cluster supervises six projects with a team of 50; individual PhD vacancies not stated.",
    accepting: NOT_STATED, email: "raali2@hbku.edu.qa",
    url: "https://www.hbku.edu.qa/en/staff/raian-ali", lastChecked: "17 Dec 2026" },
  { id: "mohamed-abdallah", name: "Dr. Mohamed Mahmoud Abdallah", title: "Professor and Associate Dean", university: "Hamad Bin Khalifa University (HBKU)", country: "Qatar", department: "College of Science and Engineering — Computing and Electrical Engineering",
    research: ["AI for Smart Cities", "Wireless Networks", "Smart Grids", "Autonomous Vehicles", "Network Security"],
    education: "PhD Electrical and Computer Engineering, University of Maryland, College Park (2006); MSc Maryland; BSc Cairo University.",
    history: "HBKU founding faculty member; previously Cairo University and Texas A&M University at Qatar; 220+ papers and four patents stated (official profile).",
    publications: "Recent listed: federated edge learning, IEEE Transactions on Systems, Man, and Cybernetics (2023).",
    funding: NOT_STATED, students: NOT_STATED, accepting: NOT_STATED, email: "moabdallah@hbku.edu.qa",
    url: "https://www.hbku.edu.qa/en/staff/mohamed-abdallah", lastChecked: "17 Dec 2026" },
];

export function SupervisorFinder({ L, lang, onSave }: { L: LFn; lang?: string; onSave?: (s: Supervisor) => void }) {
  const [query, setQuery] = useState("");
  const [country, setCountry] = useState("All");
  const [copied, setCopied] = useState("");
  const list = SUPERVISORS.filter((s) =>
    (country === "All" || s.country === country) &&
    (!query.trim() || query.trim().toLowerCase().split(/\s+/).every((w) =>
      `${s.name} ${s.university} ${s.country} ${s.department} ${s.research.join(" ")}`.toLowerCase().includes(w))),
  );
  const copy = async (text: string, id: string) => {
    try { await navigator.clipboard.writeText(text); setCopied(id); }
    catch { setCopied(""); }
  };
  const template = (s: Supervisor) => [
    `Subject: PhD research interest — [your topic in 5-8 words]`,
    ``,
    `Dear Professor ${s.name.replace(/^(Prof\.|Dr\.)\s*/, "")},`,
    ``,
    `My name is [your full name] from Pakistan. I completed [degree, university, year, CGPA].`,
    `I read your official profile and your work on ${s.research[0] ?? "your research area"}. My research idea is: [2-3 lines in your own words — problem, method, why it matters].`,
    `I would be grateful to know whether you are accepting PhD students for [intake/year], and whether my topic fits your group.`,
    `Attached: my CV, transcripts, and a one-page research idea.`,
    ``,
    `Thank you for your time.`,
    `[Your full name] · [phone] · [email]`,
  ].join("\n");
  return (
    <div>
      <p className="leading-relaxed text-[var(--dim)]">
        {L("Only supervisors from official university profile pages. Official email is shown only where the university publicly lists it — never guessed, never private. Accepting-students status is shown only where officially stated; otherwise it says not stated.",
           "Sirf official university profile pages se supervisors. Official email sirf wahan jahan university ne publicly likha ho — kabhi guess nahi, kabhi private nahi. Accepting-students status sirf jahan officially likha ho; warna not stated likha hai.")}
      </p>
      <p role="alert" className="mt-3 rounded-2xl bg-[#b3261e]/5 p-3.5 font-bold leading-relaxed">
        {L("Never pay anyone for a supervisor or their email. Personalize every email — do not spam many professors with the same text. No reply does not mean rejection forever. Admission and funding are always the university's decision.",
           "Supervisor ya un ke email ke liye kisi ko kabhi pay na karein. Har email personalize karein — bohat se professors ko ek hi text spam na karein. Jawab na ana hamesha rejection nahi hota. Admission aur funding hamesha university ka faisla hai.")}
      </p>
      <div className="mt-4 flex flex-wrap items-start gap-2">
        <div className="relative min-w-0 flex-1 basis-56">
          <Search size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--dim)]" aria-hidden />
          <input aria-label={L("Search supervisors by field, topic, university or country", "Supervisors field, topic, university ya mulk se search karein")}
            value={query} onChange={(e) => setQuery(e.target.value)}
            placeholder={L("Search: AI, cybersecurity, wireless, Qatar…", "Search: AI, cybersecurity, wireless, Qatar…")}
            className={`${inputCls} pl-11`} />
        </div>
        <VoiceSearchButton L={L} lang={lang} onText={setQuery} />
        <select aria-label={L("Filter supervisors by country", "Supervisors mulk se filter karein")} className={`${inputCls} w-auto`} value={country} onChange={(e) => setCountry(e.target.value)}>
          <option value="All">{L("All countries", "Sab mulk")}</option>
          {[...new Set(SUPERVISORS.map((s) => s.country))].map((c) => <option key={c}>{c}</option>)}
        </select>
      </div>
      <p aria-live="polite" className="mt-2 font-extrabold">{list.length} {L("verified supervisor profiles shown", "verified supervisor profiles dikh rahe hain")}</p>
      <div className="mt-3 space-y-4">
        {list.map((s) => (
          <article key={s.id} className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-sm">
            <h4 className="text-lg font-extrabold leading-snug">{s.name}</h4>
            <p className="text-sm text-[var(--dim)]">{s.title} · {s.university} · {s.country}</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {s.research.map((r) => (
                <button key={r} type="button" aria-label={`Filter supervisors by ${r}`} onClick={() => setQuery(r)}
                  className="min-h-11 rounded-full bg-[var(--surface2)] px-3 py-2 text-xs font-extrabold">{r}</button>
              ))}
              <span className="inline-flex min-h-11 items-center rounded-full bg-[#a67c1f]/15 px-3 py-2 text-xs font-extrabold text-[var(--amber)]">
                {L("Accepting PhD students:", "PhD students le rahe hain:")} {s.accepting === NOT_STATED ? L("not stated on official profile", "official profile par nahi likha") : s.accepting}
              </span>
            </div>
            <dl className="mt-3 leading-relaxed">
              {[
                [L("Department", "Department"), s.department],
                [L("Education", "Education"), s.education],
                [L("Background / history", "Background / history"), s.history],
                [L("Recent publications / projects", "Recent publications / projects"), s.publications],
                [L("Funding / grants", "Funding / grants"), s.funding],
                [L("PhD students / completions", "PhD students / completions"), s.students],
              ].map(([k, v]) => (
                <div key={k} className="py-1.5"><dt className="inline font-extrabold">{k}: </dt><dd className="inline">{v}</dd></div>
              ))}
            </dl>
            {s.email ? (
              <p className="mt-3 flex flex-wrap items-center gap-2 rounded-2xl bg-[#15803d]/5 p-3.5">
                <strong>{L("Official university email (publicly listed):", "Official university email (publicly listed):")}</strong>
                <bdi dir="ltr" className="font-extrabold">{s.email}</bdi>
                <button type="button" aria-label={`Copy email of ${s.name}`} onClick={() => copy(s.email ?? "", s.id)} className={btn2Cls}>
                  <Copy size={15} aria-hidden /> {copied === s.id ? L("Copied ✓", "Copy ho gaya ✓") : L("Copy email", "Email copy karein")}
                </button>
              </p>
            ) : (
              <p className="mt-3 rounded-2xl bg-[var(--surface2)] p-3.5 font-semibold leading-relaxed">
                {L("No official email is publicly listed on this profile. Use the official profile/contact route below — we never guess an email address.", "Is profile par official email publicly listed nahi hai. Neeche official profile/contact route use karein — hum email ka andaza kabhi nahi lagatay.")}
              </p>
            )}
            <details className="mt-3 rounded-2xl border border-[var(--border)] p-3.5">
              <summary className="font-extrabold">{L("Respectful email template — rewrite in your own words", "Respectful email template — apne alfaaz mein dobara likhein")}</summary>
              <pre className="mt-2 whitespace-pre-wrap rounded-xl bg-[var(--surface2)] p-3.5 font-sans text-sm leading-relaxed">{template(s)}</pre>
              <p className="mt-2 text-sm leading-relaxed text-[var(--dim)]">{L("Attach: CV, transcripts, one-page research idea. Mention one specific paper/topic from their profile so the email is personal.", "Attach karein: CV, transcripts, one-page research idea. Un ke profile se ek specific paper/topic mention karein taake email personal lage.")}</p>
              <button type="button" aria-label={`Copy email template for ${s.name}`} onClick={() => copy(template(s), `tpl-${s.id}`)} className={`${btn2Cls} mt-2`}>
                <Copy size={15} aria-hidden /> {copied === `tpl-${s.id}` ? L("Copied ✓", "Copy ho gaya ✓") : L("Copy template", "Template copy karein")}
              </button>
            </details>
            <div className="mt-3 flex flex-wrap gap-2">
              <a href={s.url} target="_blank" rel="noreferrer" className={btnCls}>
                {L("Official profile", "Official profile")} · <bdi dir="ltr">{domainOf(s.url)}</bdi> <ExternalLink size={15} aria-hidden />
              </a>
              {onSave && (
                <button type="button" aria-label={`Save supervisor ${s.name}`} onClick={() => onSave(s)} className={btn2Cls}>
                  <Bookmark size={15} aria-hidden /> {L("Save supervisor", "Supervisor save karein")}
                </button>
              )}
            </div>
            <p className="mt-2 text-sm text-[var(--dim)]"><strong className="text-[var(--text)]">{L("Source:", "Source:")}</strong> {domainOf(s.url)} · <strong className="text-[var(--text)]">{L("Last checked:", "Last check:")}</strong> {s.lastChecked}</p>
          </article>
        ))}
        {list.length === 0 && (
          <section className={`${cardCls} text-center`}>
            <p className="font-extrabold">{L("No verified supervisor matches that search yet.", "Us search par abhi koi verified supervisor nahi mila.")}</p>
            <p className="mx-auto mt-2 max-w-xl leading-relaxed text-[var(--dim)]">{L("Try AI, cybersecurity, wireless, smart grids, or clear the search. More fields are added only after official-profile verification.", "AI, cybersecurity, wireless, smart grids try karein, ya search clear karein. Mazeed fields sirf official-profile verification ke baad add hoti hain.")}</p>
            <button type="button" onClick={() => { setQuery(""); setCountry("All"); }} className={`${btnCls} mt-3`}>{L("Show all supervisors", "Saaray supervisors dikhayein")}</button>
          </section>
        )}
      </div>
    </div>
  );
}

/* ---------------- Research Proposal Builder (auto first draft, editable) ---------------- */
export function ProposalBuilderTool({ L }: { L: LFn }) {
  const [a, setA] = useState<Record<string, string>>({});
  const [sections, setSections] = useState<{ title: string; body: string }[]>([]);
  const [msg, setMsg] = useState("");
  const set = (k: string, v: string) => setA({ ...a, [k]: v });
  const questions: [string, string, string, string][] = [
    ["topic", "Your research topic (one line)", "Aap ka research topic (ek line)", "e.g. Low-cost AI screening for diabetic eye disease in rural Pakistan"],
    ["field", "Field / programme", "Field / programme", "e.g. Computer Science — Artificial Intelligence"],
    ["supervisor", "Supervisor / university (if chosen)", "Supervisor / university (agar choose kiya)", "e.g. Prof. Xin Gao, KAUST"],
    ["background", "Your background (degree, university, CGPA, experience)", "Aap ka background (degree, university, CGPA, tajurba)", "e.g. MS Computer Science, COMSATS, CGPA 3.6, 2 years ML experience"],
    ["problem", "What is the problem?", "Masla kya hai?", "Describe the real problem in your own words"],
    ["why", "Why does it matter?", "Yeh kyun ahem hai?", "Who benefits, and what changes if solved?"],
    ["gap", "What is missing in current research? (literature gap)", "Current research mein kya kami hai? (literature gap)", "Only write gaps you have actually read about"],
    ["questions", "Your research questions (one per line)", "Aap ke research questions (har line mein ek)", "RQ1: …\nRQ2: …"],
    ["method", "How will you do it? (method)", "Aap kaisay karein ge? (method)", "Data, tools, steps, ethics/approvals if needed"],
    ["outcomes", "Expected results (honest, no fake results)", "Expected results (sach, jaali results nahi)", "What you expect to learn/build — not guaranteed"],
    ["timeline", "Timeline (months / years)", "Timeline (mahinay / saal)", "e.g. Year 1 literature + data; Year 2 model; Year 3 evaluation + thesis"],
    ["budget", "Budget items, if relevant", "Budget items, agar relevant hon", "e.g. Compute, data collection, travel — only real needs"],
    ["references", "References YOU have actually read (one per line)", "References jo aap ne asal mein parhi hain (har line mein ek)", "Author (Year). Title. Journal. — never invent references"],
  ];
  const generate = () => {
    const g = (k: string, fallback: string) => (a[k] ?? "").trim() || fallback;
    const topic = g("topic", "[Write your research topic]");
    setSections([
      { title: "Title", body: topic },
      { title: "Abstract", body: `This proposal studies ${topic.charAt(0).toLowerCase() + topic.slice(1)}. ${g("problem", "[Describe the problem in 2-3 lines.]")} The research will ${g("method", "[describe your method briefly]").toLowerCase()} Expected contribution: ${g("outcomes", "[state the honest expected contribution]").toLowerCase()} [DRAFT — rewrite this abstract in your own words after the full proposal is ready.]` },
      { title: "1. Introduction", body: `${g("why", "[Explain why this topic matters, in your own words.]")}\n\nApplicant background: ${g("background", "[Your degree, university, CGPA and relevant experience.]")}${a["supervisor"] ? `\n\nProposed supervisor/university: ${a["supervisor"]}. [Explain honestly how your topic connects to the supervisor's published research areas.]` : ""}` },
      { title: "2. Problem Statement", body: g("problem", "[State the exact problem. Who faces it, where, and what happens if it is not solved?]") },
      { title: "3. Literature Gap", body: `${g("gap", "[Summarize what previous studies did, then state clearly what is still missing. Cite only papers you have actually read.]")}\n\n[Guidance: read 10-20 recent papers from official journal/university pages. For each: what they did, what they found, what they did not do. The gap is your research space.]` },
      { title: "4. Research Questions and Objectives", body: g("questions", "RQ1: [Your first research question]\nRQ2: [Your second research question]\n\nObjectives:\n1. [Objective linked to RQ1]\n2. [Objective linked to RQ2]") },
      { title: "5. Methodology", body: g("method", "[Data sources, tools, step-by-step method, evaluation, and ethics/approvals if human/animal data is involved.]") },
      { title: "6. Expected Outcomes", body: `${g("outcomes", "[Honest expected outcomes. Never claim results you do not have.]")}\n\n[Note: expected outcomes are not guaranteed results.]` },
      { title: "7. Timeline", body: g("timeline", "[Year 1: literature and data. Year 2: main research. Year 3: evaluation, writing and defence — adjust to your university's rules.]") },
      { title: "8. Budget (if relevant)", body: g("budget", "[Only real, necessary items. If fully funded by scholarship, state that and remove this section if the university does not ask for it.]") },
      { title: "References", body: g("references", "[Add only references you have actually read and checked. Never invent authors, titles, journals or years.]") },
    ]);
    setMsg(L("First draft generated below from your answers. Edit every section and make it your own before sending.", "Pehla draft aap ke jawabaat se neeche ban gaya. Har section edit karke apna banayein, phir bhejein."));
  };
  const fullText = () => [
    "RESEARCH PROPOSAL — DRAFT (review, personalize and make it your own before sending)",
    "",
    ...sections.flatMap((s) => [s.title, "", s.body, ""]),
    "— Generated as a first draft from the student's own answers. No fake data or references were added.",
  ].join("\n");
  const words = sections.reduce((n, s) => n + s.body.split(/\s+/).filter(Boolean).length, 0);
  const checks = [
    ["Topic is specific, not too broad", "Topic specific hai, bohat broad nahi"],
    ["Every reference is real and read by me", "Har reference asal hai aur main ne parhi hai"],
    ["No fake data, results or supervisor claims", "Koi jaali data, results ya supervisor claims nahi"],
    ["Method can actually be done with my resources", "Method asal mein mere resources se ho sakta hai"],
    ["University word limit / format checked officially", "University word limit / format officially check kiya"],
    ["Proposal is in my own words (originality check)", "Proposal mere apne alfaaz mein hai (originality check)"],
  ] as const;
  const [doneChecks, setDoneChecks] = useState<Record<string, boolean>>({});
  return (
    <div>
      <p role="alert" className="rounded-2xl border-2 border-[#a67c1f]/60 bg-[#a67c1f]/10 p-4 font-bold leading-relaxed">
        {L("The website generates a complete FIRST DRAFT from your answers. It must become your own work: review, personalize and rewrite it before sending. Universities check originality. We never invent fake research, fake data or fake references, and no draft is guaranteed acceptable.",
           "Website aap ke jawabaat se mukammal FIRST DRAFT banati hai. Yeh aap ka apna kaam banna chahiye: bhejne se pehle review, personalize aur rewrite karein. Universities originality check karti hain. Hum jaali research, jaali data ya jaali references kabhi nahi banatay, aur koi draft guaranteed acceptable nahi hota.")}
      </p>
      <div className="mt-4 grid gap-4">
        {questions.map(([k, en, ur, ph]) => (
          <div key={k}>
            <label htmlFor={`proposal-${k}`} className={labelCls}>{L(en, ur)}</label>
            <textarea id={`proposal-${k}`} aria-label={L(en, ur)} rows={k === "topic" || k === "field" || k === "supervisor" ? 1 : 3}
              className={inputCls} placeholder={ph} value={a[k] ?? ""} onChange={(e) => set(k, e.target.value)} />
          </div>
        ))}
      </div>
      <button type="button" className={`${btnCls} mt-4`} onClick={generate}>
        {L("Generate my proposal draft", "Mera proposal draft banayein")}
      </button>
      {msg && <p role="status" className="mt-2 font-bold">{msg}</p>}
      {sections.length > 0 && (
        <div className="mt-5">
          <h4 className="text-lg font-extrabold">{L("Your editable draft", "Aap ka editable draft")} · {words} {L("words", "alfaaz")}</h4>
          <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">{L("Guidance: many universities ask for 1,500–3,000 words — always follow your university's official limit and format.", "Guidance: bohat si universities 1,500–3,000 alfaaz mangti hain — hamesha apni university ki official limit aur format follow karein.")}</p>
          <div className="mt-3 space-y-4">
            {sections.map((s, i) => (
              <section key={`${s.title}-${i}`} className="rounded-2xl border border-[var(--border)] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label htmlFor={`section-${i}`} className="font-extrabold">{s.title}</label>
                  <button type="button" aria-label={`Remove section ${s.title}`}
                    onClick={() => setSections(sections.filter((_, x) => x !== i))}
                    className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-[#b3261e]/50 px-3 py-2 font-extrabold text-[var(--red)]">
                    <Trash2 size={15} aria-hidden /> {L("Remove", "Hatayein")}
                  </button>
                </div>
                <textarea id={`section-${i}`} aria-label={`Edit section ${s.title}`} rows={Math.max(3, Math.ceil(s.body.length / 90))}
                  className={`${inputCls} mt-2 leading-relaxed`} value={s.body}
                  onChange={(e) => setSections(sections.map((x, xi) => xi === i ? { ...x, body: e.target.value } : x))} />
              </section>
            ))}
          </div>
          <button type="button" className={`${btn2Cls} mt-3`}
            onClick={() => setSections([...sections, { title: `New section ${sections.length + 1}`, body: "[Write here in your own words.]" }])}>
            <Plus size={16} aria-hidden /> {L("Add section", "Section add karein")}
          </button>
          <h4 className="mt-5 font-extrabold">{L("Final mistake-check before sending", "Bhejne se pehle final mistake-check")}</h4>
          <ul className="mt-2 space-y-2">
            {checks.map(([en, ur]) => (
              <li key={en}>
                <label className="flex cursor-pointer items-start gap-2.5 leading-relaxed">
                  <input type="checkbox" className="mt-1 h-5 w-5 shrink-0 accent-[#15803d]" aria-label={L(en, ur)}
                    checked={!!doneChecks[en]} onChange={(e) => setDoneChecks({ ...doneChecks, [en]: e.target.checked })} />
                  <span>{L(en, ur)}</span>
                </label>
              </li>
            ))}
          </ul>
          <div className="mt-4 flex flex-wrap gap-2">
            <button type="button" className={btnCls} onClick={() => downloadText("research-proposal-DRAFT.txt", fullText())}>
              <Download size={16} aria-hidden /> {L("Download draft (.txt)", "Draft download karein (.txt)")}
            </button>
            <button type="button" className={btn2Cls} onClick={async () => {
              try {
                const md = sections.map((s, i) => `${i === 0 ? "# " : "## "}${s.title}\n\n${s.body}`).join("\n\n");
                const bytes = await textDocumentPdf("Research Proposal DRAFT", `DRAFT - review, personalize and make it your own before sending.\n\n${md}`);
                downloadBlob(new Blob([bytes as BlobPart], { type: "application/pdf" }), "research-proposal-DRAFT.pdf");
                setMsg(L("Proposal PDF downloaded ✓", "Proposal PDF download ho gayi ✓"));
              } catch { setMsg(L("PDF could not be made — use the .txt download.", "PDF nahi bani — .txt download use karein.")); }
            }}>
              <Download size={16} aria-hidden /> {L("Download draft (PDF)", "Draft download karein (PDF)")}
            </button>
            <button type="button" className={btn2Cls} onClick={async () => { try { await navigator.clipboard.writeText(fullText()); setMsg(L("Draft copied ✓", "Draft copy ho gaya ✓")); } catch { setMsg(L("Copy failed — use download instead.", "Copy nahi hua — download use karein.")); } }}>
              <Copy size={16} aria-hidden /> {L("Copy draft", "Draft copy karein")}
            </button>
          </div>
          <p className="mt-2 text-sm leading-relaxed text-[var(--dim)]">{L("Next: attach this draft (after your own rewrite) with your CV and transcripts in the File Builder, then email the supervisor personally — never spam.", "Agla qadam: is draft ko (apni rewrite ke baad) CV aur transcripts ke saath File Builder mein lagayein, phir supervisor ko personally email karein — spam kabhi nahi.")}</p>
        </div>
      )}
    </div>
  );
}


/* ---------------- Document translation help (on-device only) ---------------- */
const TRANSLATION_LANGS: [string, string][] = [
  ["en", "English"], ["ur", "Urdu"], ["ar", "Arabic"], ["de", "German"], ["fr", "French"],
  ["es", "Spanish"], ["it", "Italian"], ["nl", "Dutch"], ["pt", "Portuguese"], ["pl", "Polish"],
  ["ro", "Romanian"], ["hr", "Croatian"], ["hu", "Hungarian"], ["tr", "Turkish"], ["ko", "Korean"],
  ["ja", "Japanese"], ["ms", "Malay"], ["zh", "Chinese"], ["ru", "Russian"],
];
/** Mask long ID-like numbers before translation/export. Dates and short marks stay. */
function maskSensitive(text: string): string {
  return text
    .replace(/\b\d{5}-\d{7}-\d\b/g, "*****-*******-*")
    .replace(/\b[A-Z]{1,3}\d{6,9}\b/g, (m) => `${m.slice(0, 2)}*****${m.slice(-2)}`)
    .replace(/\b\d{12,19}\b/g, (m) => `*****${m.slice(-4)}`);
}
export function DocumentTranslationTool({ L }: { L: LFn }) {
  const [sourceLang, setSourceLang] = useState("ur");
  const [targetLang, setTargetLang] = useState("en");
  const [original, setOriginal] = useState("");
  const [translated, setTranslated] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const targetName = TRANSLATION_LANGS.find(([c]) => c === targetLang)?.[1] ?? targetLang;
  const onPdf = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    try {
      const text = await extractPdfText(new Uint8Array(await file.arrayBuffer()));
      if (!text.trim()) setMsg(L("No readable text found in this PDF (it may be a scanned image). Type or paste the text instead — it stays on your device.",
        "Is PDF mein parhne wala text nahi mila (shayad scanned image hai). Text type/paste karein — device par hi rahega."));
      else { setOriginal(maskSensitive(text)); setMsg(L("Text extracted on your device. Sensitive numbers were masked. Check names and dates before translating.",
        "Text aap ke device par extract hua. Sensitive numbers mask kar diye. Translate se pehle naam aur dates check karein.")); }
    } catch { setMsg(L("Could not read this PDF. Type or paste the text instead.", "Yeh PDF parhi nahi gayi. Text type/paste karein.")); }
    setBusy(false);
  };
  const translate = async () => {
    const text = maskSensitive(original).trim();
    if (!text) { setMsg(L("First add the document text.", "Pehle document ka text add karein.")); return; }
    if (sourceLang === targetLang) { setTranslated(text); setMsg(L("Same language chosen — text copied for editing.", "Wohi zaban choose hui — text editing ke liye copy ho gaya.")); return; }
    setBusy(true);
    try {
      const w = window as unknown as Record<string, unknown>;
      const TranslatorCtor = w["Translator"] as
        | { create: (o: { sourceLanguage: string; targetLanguage: string }) => Promise<{ translate: (t: string) => Promise<string> }> }
        | undefined;
      if (!TranslatorCtor) throw new Error("unsupported");
      const translator = await TranslatorCtor.create({ sourceLanguage: sourceLang, targetLanguage: targetLang });
      const lines = text.split("\n");
      const out: string[] = [];
      for (const line of lines) out.push(line.trim() ? await translator.translate(line) : "");
      setTranslated(out.join("\n"));
      setMsg(L("Draft translation made on your device. Edit it, keep names/dates exact, and compare line by line with the original.",
        "Draft translation aap ke device par ban gayi. Edit karein, naam/dates bilkul exact rakhein, aur original se line by line milayein."));
    } catch {
      setTranslated(text);
      setMsg(L("On-device translation is not available in this browser, so we did NOT send your document anywhere. Your text is copied below — write/paste the translation yourself, or use a certified translator. Nothing left your device.",
        "Is browser mein on-device translation available nahi, is liye hum ne document kahin NAHI bheja. Text neeche copy hai — translation khud likhein/paste karein, ya certified translator use karein. Kuch bhi device se bahar nahi gaya."));
    }
    setBusy(false);
  };
  const downloadPdf = async () => {
    const body = [
      "# DRAFT TRANSLATION — NOT CERTIFIED",
      "",
      `Target language: ${targetName}. This is a helpful draft/understanding copy made on the user's device. It is NOT a certified or sworn translation. Many universities and embassies require certified/sworn translation by an authorised translator — follow their official instructions.`,
      "",
      "## Translated document (editable draft — check names, dates and numbers against the original)",
      "",
      maskSensitive(translated || original),
      "",
      "## Translator note",
      "Names, dates and document numbers must match the original exactly. Sensitive numbers are masked in this draft. Attach the original document with any certified translation as the authority instructs.",
    ].join("\n");
    const bytes = await textDocumentPdf(`Draft Translation (${targetName}) - NOT CERTIFIED`, body);
    downloadBlob(new Blob([bytes as BlobPart], { type: "application/pdf" }), `draft-translation-${targetLang}-NOT-CERTIFIED.pdf`);
    setMsg(L("Draft translation PDF downloaded ✓ — clearly marked NOT CERTIFIED.", "Draft translation PDF download ho gaya ✓ — saaf NOT CERTIFIED likha hai."));
  };
  return (
    <div>
      <div role="alert" className="rounded-2xl bg-[#9a6206]/10 p-4 leading-relaxed text-[var(--amber)]">
        <strong>{L("Important: this is a draft translation, NOT certified.", "Ahem: yeh draft translation hai, certified NAHI.")}</strong>{" "}
        {L("Many universities/embassies require certified/sworn translation by an authorised translator, often with the original attached. Never present this draft as certified. Check the official university/embassy document list first.",
           "Bohat si universities/embassies authorised translator ki certified/sworn translation mangti hain, aksar original ke saath. Is draft ko certified keh kar kabhi pesh na karein. Pehle official university/embassy document list check karein.")}
      </div>
      <p className="mt-3 leading-relaxed text-[var(--dim)]">
        {L("Your document and text stay on your device. We never send them to our server. Sensitive numbers are masked automatically. Names and dates must stay exact — check every line.",
           "Aap ka document aur text device par rehta hai. Hum server par kabhi nahi bhejte. Sensitive numbers auto mask ho jate hain. Naam aur dates bilkul exact rehne chahiyein — har line check karein.")}
      </p>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <label className="block"><span className={labelCls}>{L("Document language", "Document ki zaban")}</span>
          <select aria-label="Translation source language" className={inputCls} value={sourceLang} onChange={(e) => setSourceLang(e.target.value)}>
            {TRANSLATION_LANGS.map(([c, n]) => <option key={c} value={c}>{n}</option>)}
          </select></label>
        <label className="block"><span className={labelCls}>{L("Translate into", "Kis zaban mein translate karein")}</span>
          <select aria-label="Translation target language" className={inputCls} value={targetLang} onChange={(e) => setTargetLang(e.target.value)}>
            {TRANSLATION_LANGS.map(([c, n]) => <option key={c} value={c}>{n}</option>)}
          </select></label>
      </div>
      <label className="mt-4 flex min-h-11 cursor-pointer items-center justify-center rounded-xl border border-[var(--border)] px-4 py-3 font-extrabold">
        {L("Add PDF document (text read on device only)", "PDF document add karein (text sirf device par parha jayega)")}
        <input aria-label="Translation PDF document" type="file" accept="application/pdf" className="sr-only" onChange={(e) => void onPdf(e.target.files?.[0])} />
      </label>
      <label className="mt-4 block"><span className={labelCls}>{L("Original document text (headings/fields in order)", "Original document text (headings/fields tartib se)")}</span>
        <textarea aria-label="Original document text" className={inputCls} rows={7} value={original} onChange={(e) => setOriginal(e.target.value)}
          placeholder={L("Paste or type the document text. Do not type passport/ID/bank numbers.", "Document text paste/type karein. Passport/ID/bank number na likhein.")} /></label>
      <button type="button" className={`${btnCls} mt-3`} disabled={busy} onClick={() => void translate()}>
        {busy ? L("Working on your device…", "Device par kaam ho raha hai…") : L(`Translate draft into ${targetName} (on device)`, `${targetName} mein draft translate karein (device par)`)}
      </button>
      <label className="mt-4 block"><span className={labelCls}>{L("Translated draft — edit before export", "Translated draft — export se pehle edit karein")}</span>
        <textarea aria-label="Translated draft" className={inputCls} rows={8} value={translated} onChange={(e) => setTranslated(e.target.value)}
          placeholder={L("Translation draft will appear here. Keep headings, fields, names and dates in the same order as the original.", "Translation draft yahan aayegi. Headings, fields, naam aur dates original wali tartib mein rakhein.")} /></label>
      {msg && <p role="status" className="mt-3 font-semibold leading-relaxed">{msg}</p>}
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" className={btnCls} disabled={!translated.trim() && !original.trim()} onClick={() => void downloadPdf()}>
          <Download size={17} aria-hidden /> {L("Download draft translation PDF (NOT CERTIFIED)", "Draft translation PDF download karein (NOT CERTIFIED)")}
        </button>
        <button type="button" className={btn2Cls} onClick={() => { setOriginal(""); setTranslated(""); setMsg(L("Cleared from this screen.", "Is screen se saaf ho gaya.")); }}>
          <Trash2 size={17} aria-hidden /> {L("Clear text", "Text saaf karein")}
        </button>
      </div>
      <div className="mt-4 rounded-2xl bg-[var(--surface2)] p-4 leading-relaxed">
        <h4 className="font-extrabold">{L("When is certified translation officially required?", "Certified translation officially kab lazmi hoti hai?")}</h4>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li>{L("When the university/embassy document list says “certified”, “sworn”, “notarised” or “official translation”.", "Jab university/embassy list mein “certified”, “sworn”, “notarised” ya “official translation” likha ho.")}</li>
          <li>{L("Birth/marriage certificates, degrees/transcripts and court/legal papers are commonly asked certified.", "Birth/marriage certificate, degree/transcript aur court/legal papers aam tor par certified mange jate hain.")}</li>
          <li>{L("Use an authorised translator recognised in that country/system, keep the original attached, and verify the translator stamp/signature page.", "Us mulk/system ke recognised authorised translator se karwayein, original saath lagayein, aur stamp/signature page verify karein.")}</li>
        </ul>
      </div>
    </div>
  );
}
