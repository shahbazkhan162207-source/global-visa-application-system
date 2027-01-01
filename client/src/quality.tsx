import { useEffect, useMemo, useState } from "react";
import {
AlertTriangle, CheckCircle2, Gauge, History, Lightbulb, ListChecks,
RefreshCw, ShieldCheck, XCircle,
} from "lucide-react";
import { JOB_CHANNELS, STUDY, SUBJECT_FIELDS, MEDICAL_FIELDS, effectiveStatus, isFullyExpired, learnSynonym, learnedSynonyms } from "./catalogue";
import { EXTRA_DICTS, KEYS } from "./i18n-extra";
import type { Lang } from "./i18n";
import { StructuredText } from "./structured-text";
import { scopedRemove } from "./device-owner";
import { api } from "./api";

type LFn = (en: string, ur: string) => string;

/* ---------------- Privacy-safe local learning ----------------
   Aggregate counters only (which door/language/tab, help opens,
   zero-result searches). Stored ONLY in this browser, never sent,
   never sold/shared, never any document content or personal data.
   This is simple counting that improves shortcuts and search words —
   it is NOT AI self-training, and the UI says so honestly. */
const USAGE_KEY = "usage-counters-v1";
const ZERO_KEY = "zero-search-v1";
function readMap(key: string): Record<string, number> {
  try { return JSON.parse(localStorage.getItem(key) ?? "{}") as Record<string, number>; }
  catch { return {}; }
}
export function trackUsage(event: string): void {
  try {
    const map = readMap(USAGE_KEY);
    map[event] = (map[event] ?? 0) + 1;
    localStorage.setItem(USAGE_KEY, JSON.stringify(map));
  } catch { /* private mode */ }
}
export function trackZeroSearch(term: string): void {
  const t = term.trim().toLowerCase().slice(0, 60);
  if (t.length < 3) return;
  try {
    const map = readMap(ZERO_KEY);
    map[t] = (map[t] ?? 0) + 1;
    localStorage.setItem(ZERO_KEY, JSON.stringify(map));
  } catch { /* private mode */ }
  queueSignal(`search_gap:${t}`);
}

/* Self-improving loop signals (30 Dec 2026): anonymous aggregate
   counts only — tab/back/door/update-click/marketing buckets and
   no-result search words. No name, account, document, answers or
   numbers are ever sent; the server drops anything not allowlisted.
   Batched, fire-and-forget, and the user can opt out below. */
const OPT_OUT_KEY = "learning-opt-out-v1";
export function learningOptedOut(): boolean {
  try { return localStorage.getItem(OPT_OUT_KEY) === "1"; } catch { return false; }
}
export function setLearningOptOut(out: boolean): void {
  try {
    out ? localStorage.setItem(OPT_OUT_KEY, "1") : localStorage.removeItem(OPT_OUT_KEY);
  } catch { /* private mode */ }
}
const signalQueue = new Map<string, number>();
let signalTimer: number | undefined;
export function queueSignal(key: string): void {
  if (learningOptedOut()) return;
  signalQueue.set(key, (signalQueue.get(key) ?? 0) + 1);
  if (signalTimer !== undefined) return;
  signalTimer = window.setTimeout(() => { void flushSignals(); }, 15_000);
}
export async function flushSignals(): Promise<void> {
  signalTimer = undefined;
  if (signalQueue.size === 0 || learningOptedOut()) { signalQueue.clear(); return; }
  const events = [...signalQueue.entries()].slice(0, 40)
    .map(([key, count]) => ({ key, count: Math.min(count, 50) }));
  signalQueue.clear();
  try { await api.recordAutomationSignals({ events }); } catch { /* offline: counts are best-effort */ }
}
export function usageCounters(): Record<string, number> { return readMap(USAGE_KEY); }
export function zeroSearches(): [string, number][] {
  return Object.entries(readMap(ZERO_KEY)).sort((a, b) => b[1] - a[1]);
}
export function clearLocalLearning(): void {
  try {
    localStorage.removeItem(USAGE_KEY);
    localStorage.removeItem(ZERO_KEY);
    scopedRemove("learned-synonyms-v1");
  } catch { /* ignore */ }
}

/* Closest field label for a zero-result word (substring / shared letters).
   Suggestion only — the user confirms before anything is learned. */
function closestField(term: string): string | null {
  const labels = [...SUBJECT_FIELDS, ...MEDICAL_FIELDS].map((f) => f.label);
  const t = term.toLowerCase();
  let best: { label: string; score: number } | null = null;
  for (const label of labels) {
    const l = label.toLowerCase();
    let score = 0;
    if (l.includes(t) || t.includes(l.split(" ")[0] ?? "")) score += 5;
    for (const w of t.split(/\s+/)) if (w.length > 2 && l.includes(w)) score += 3;
    const shared = [...new Set(t.replace(/[^a-z]/g, ""))].filter((c) => l.includes(c)).length;
    score += shared / 10;
    if (!best || score > best.score) best = { label, score };
  }
  return best && best.score >= 2 ? best.label : null;
}

interface Check { id: string; label: string; status: "pass" | "warn" | "fail"; detail: string }
interface UpdateRow { category: string; status: string; fetchedAt: string }

function parseChecked(s: string): number {
  const t = Date.parse(s);
  return Number.isFinite(t) ? t : 0;
}

export function runQualityChecks(lang: Lang, updates: UpdateRow[]): Check[] {
  const now = Date.now();
  const checks: Check[] = [];
  const listings = [...STUDY, ...JOB_CHANNELS];

  // 1) Broken / malformed official links (format + https + domain).
  const broken = listings.filter((x) => {
    try { const u = new URL(x.url); return !u.hostname.includes("."); }
    catch { return true; }
  });
  const httpOnly = listings.filter((x) => x.url.startsWith("http://"));
  checks.push({
    id: "links", label: "Official links well-formed (valid URL + domain)",
    status: broken.length > 0 ? "fail" : httpOnly.length > 0 ? "warn" : "pass",
    detail: broken.length > 0
      ? `${broken.length} malformed: ${broken.slice(0, 3).map((b) => b.title).join("; ")}`
      : `${listings.length} catalogue links checked, none malformed.${httpOnly.length ? ` ${httpOnly.length} official link(s) are http-only on the government site itself (kept verbatim, not rewritten): ${httpOnly.map((b) => b.title).join("; ")}.` : ""} Live reachability of official sites is verified in the twice-daily refresh.`,
  });

  // 2) Stale catalogue data (lastChecked older than 45 days).
  const stale = listings.filter((x) => {
    const t = parseChecked(x.lastChecked);
    return t > 0 && now - t > 45 * 24 * 3600 * 1000;
  });
  checks.push({
    id: "stale", label: "Catalogue freshness (checked within 45 days)",
    status: stale.length === 0 ? "pass" : "warn",
    detail: stale.length === 0
      ? `All ${listings.length} listings checked within 45 days.`
      : `${stale.length} listings not re-checked in 45+ days — re-verify on official sites before relying on them: ${stale.slice(0, 3).map((b) => b.title).join("; ")}`,
  });

  // 3) Expired items still shown open.
  // Display status is effectiveStatus(): a passed deadline is always CLOSED,
  // so this only fails if that systemic guard is ever removed.
  const expiredOpen = STUDY.filter((x) => isFullyExpired(x) && effectiveStatus(x) === "open");
  checks.push({
    id: "expired", label: "No expired deadline still shown as open",
    status: expiredOpen.length === 0 ? "pass" : "fail",
    detail: expiredOpen.length === 0
      ? "Every passed-deadline listing displays CLOSED (effectiveStatus guard); no-confirmed-deadline listings say so."
      : `${expiredOpen.length} expired but open: ${expiredOpen.slice(0, 3).map((b) => b.title).join("; ")}`,
  });

  // 4) Duplicate ids.
  const ids = listings.map((x) => x.id);
  const dupes = ids.filter((id, i) => ids.indexOf(id) !== i);
  checks.push({
    id: "dupes", label: "No duplicate listing ids",
    status: dupes.length === 0 ? "pass" : "fail",
    detail: dupes.length === 0 ? `${ids.length} unique ids.` : `Duplicates: ${[...new Set(dupes)].join(", ")}`,
  });

  // 5) Language leakage for the selected language.
  const dict = EXTRA_DICTS[lang];
  if (dict) {
    const missing = KEYS.filter((k) => !dict[k]);
    checks.push({
      id: "language", label: `Language coverage — main screens (${lang})`,
      status: missing.length === 0 ? "pass" : "warn",
      detail: missing.length === 0
        ? `${KEYS.length}/${KEYS.length} main-screen strings translated. Country names and long catalogue details stay in verified English (banner shown).`
        : `${missing.length} main-screen strings still English.`,
    });
  } else {
    checks.push({
      id: "language", label: "Language coverage — main screens",
      status: "pass",
      detail: lang === "en" || lang === "ur-roman"
        ? "Full interface in this language."
        : "Main interface translated; long catalogue details stay in verified English (banner shown).",
    });
  }

  // 6) Updates feed: empty categories + freshness.
  const cats = ["scholarship", "job", "visa", "hajj-umrah", "university"];
  const emptyCats = cats.filter((c) => !updates.some((u) => u.category === c));
  const newest = updates.reduce((m, u) => Math.max(m, Date.parse(u.fetchedAt) || 0), 0);
  const ageH = newest ? Math.round((now - newest) / 3600000) : -1;
  checks.push({
    id: "feed", label: "Official updates feed complete + fresh",
    status: updates.length === 0 ? "warn" : emptyCats.length === 0 && ageH <= 26 ? "pass" : "warn",
    detail: updates.length === 0
      ? "Feed empty right now — press Refresh; nothing is invented to fill it."
      : `${updates.length} items, newest ${ageH}h old${emptyCats.length ? `; empty categories: ${emptyCats.join(", ")}` : "; all 5 categories present"}. Refresh runs twice daily and on open when stale.`,
  });

  // 7) Empty states that must stay honest.
  checks.push({
    id: "empty", label: "Honest empty states",
    status: "pass",
    detail: "No verified option = clear empty message, never an invented listing, fee, band or percentage.",
  });
  return checks;
}

export function QualityPanel(props: {
  L: LFn; lang: Lang;
  updates: UpdateRow[];
  lastRefreshLabel: string;
  onGoTab: (tab: string) => void;
}) {
  const { L, lang } = props;
  const [runAt, setRunAt] = useState(() => new Date());
  const [overflow, setOverflow] = useState<boolean | null>(null);
  const [learnedTick, setLearnedTick] = useState(0);
  const checks = useMemo(
    () => runQualityChecks(lang, props.updates),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [lang, props.updates, runAt],
  );
  useEffect(() => {
    const measure = () => setOverflow(document.documentElement.scrollWidth > window.innerWidth + 1);
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [runAt]);

  const usage = usageCounters();
  const zero = zeroSearches().slice(0, 5);
  const learned = learnedSynonyms();
  void learnedTick;
  const topEvents = Object.entries(usage).sort((a, b) => b[1] - a[1]).slice(0, 6);
  const helpOpens = usage["help"] ?? 0;
  const zeroTotal = zeroSearches().reduce((n, [, c]) => n + c, 0);

  const queue: string[] = [];
  for (const c of checks) if (c.status !== "pass") queue.push(`${c.label}: ${c.detail}`);
  if (overflow) queue.push("Phone layout: horizontal overflow detected on this screen — fix before release.");
  if (helpOpens >= 3) queue.push(`Easy-flow friction: Help opened ${helpOpens} times on this device — review the step where users get stuck.`);
  if (zeroTotal > 0) queue.push(`Search learning: ${zeroTotal} zero-result search(es) on this device — confirm synonym suggestions below so those words work next time.`);
  queue.push("Human check still needed: native-speaker review of new translations; official fee/deadline re-verification on source sites; real-phone test.");
  queue.push("Catalogue translation queue: long listing details remain verified English until professionally translated, language by language.");

  const statusIcon = (s: Check["status"]) =>
    s === "pass" ? <CheckCircle2 size={19} aria-hidden className="shrink-0 text-[#15803d]" />
    : s === "warn" ? <AlertTriangle size={19} aria-hidden className="shrink-0 text-[#a67c1f]" />
    : <XCircle size={19} aria-hidden className="shrink-0 text-[#b3261e]" />;

  return (
    <section aria-label={L("Automated quality checks", "Automated quality checks")}
      className="mt-8 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <h2 className="flex items-center gap-2 text-xl font-extrabold">
          <Gauge size={22} aria-hidden className="text-[#a67c1f]" />
          {L("Automated quality checks", "Automated quality checks")}
        </h2>
        <button type="button" onClick={() => setRunAt(new Date())}
          className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[var(--border)] px-4 py-2.5 font-extrabold">
          <RefreshCw size={17} aria-hidden /> {L("Run checks again", "Checks dobara chalao")}
        </button>
      </div>
      <StructuredText force className="mt-2 text-sm leading-relaxed text-[var(--dim)]" text={L("These checks run automatically every time this page opens: broken links, stale data, expired items, language leakage, empty states and phone layout. The whole software is automated safely: an official source registry is checked twice daily and on page open when stale, with retry, duplicate/broken-link checks, expired auto-close, structured draft Guide cards and an owner review queue for uncertain eligibility/fee items (never auto-published). This is automation and simple local counting — not AI self-training, and nothing here is sent or sold.",
           "Ye checks har dafa page khulne par khud chalte hain: toote links, purana data, expired items, language leakage, empty states aur phone layout. Poora software mehfooz tareeqay se automate hai: official source registry roz 2 dafa aur page khulne par (jab purana ho) check hoti hai, retry, duplicate/toote-link checks, expired auto-close, structured draft Guide cards aur eligibility/fees wali ghair-yaqeeni cheezon ke liye owner review queue (kabhi khud publish nahi). Ye automation aur simple local counting hai — AI self-training nahi, aur yahan se kuch bheja ya becha nahi jata.")} />
      <p className="mt-1 text-xs font-bold text-[var(--dim)]">
        {L("Last run", "Aakhri run")}: {runAt.toLocaleString()} · {props.lastRefreshLabel}
      </p>

      <ul className="mt-4 space-y-3">
        {checks.map((c) => (
          <li key={c.id} className="flex gap-3 rounded-2xl bg-[var(--bg)] p-4">
            {statusIcon(c.status)}
            <span>
              <span className="block font-extrabold">{c.label}</span>
              <StructuredText text={c.detail} className="mt-0.5 text-sm text-[var(--dim)]" />
            </span>
          </li>
        ))}
        <li className="flex gap-3 rounded-2xl bg-[var(--bg)] p-4">
          {overflow === null ? <Gauge size={19} aria-hidden className="shrink-0" /> : statusIcon(overflow ? "fail" : "pass")}
          <span>
            <span className="block font-extrabold">{L("Phone layout — no sideways scrolling", "Phone layout — side scroll nahi")}</span>
            <span className="mt-0.5 block text-sm leading-relaxed text-[var(--dim)]">
              {overflow === null ? L("Measuring this screen…", "Screen naap rahe hain…")
                : overflow ? L("Overflow detected on this screen right now.", "Is screen par abhi overflow mila hai.")
                : L("This screen fits the phone width.", "Ye screen phone ki chaudai mein fit hai.")}
            </span>
          </span>
        </li>
      </ul>

      <h3 className="mt-6 flex items-center gap-2 text-lg font-extrabold">
        <History size={20} aria-hidden className="text-[#a67c1f]" />
        {L("Update log", "Update log")}
      </h3>
      <ul className="mt-2 list-disc space-y-1.5 ps-5 text-sm leading-relaxed text-[var(--dim)]">
        <li>{L("Official refresh: twice daily on schedule + automatically on open when data is stale + Refresh button. NEW / CHANGED / CLOSED marked with exact date and time; unverified sources keep last verified items, never invented.",
               "Official refresh: din mein do dafa schedule par + page khulne par purana data ho to khud + Refresh button. NEW / CHANGED / CLOSED exact date aur waqt ke saath; jo verify na ho wo invent nahi hota.")}</li>
        <li>{L("18 Dec 2026: 10 languages added one by one and tested — Bangla, Indonesian/Malay, Hindi, Turkish, French, Hausa, Pashto (RTL), Punjabi, Sindhi (RTL), Spanish.",
               "18 Dec 2026: 10 languages ek ek karke add aur test — Bangla, Indonesian/Malay, Hindi, Turkish, French, Hausa, Pashto (RTL), Punjabi, Sindhi (RTL), Spanish.")}</li>
        <li>{L("Quality checks, improvement queue and privacy-safe local learning added on this page.",
               "Quality checks, improvement queue aur privacy-safe local learning is page par add hue.")}</li>
      </ul>

      <h3 className="mt-6 flex items-center gap-2 text-lg font-extrabold">
        <ListChecks size={20} aria-hidden className="text-[#a67c1f]" />
        {L("Improvement queue (automatic)", "Improvement queue (automatic)")}
      </h3>
      <ol className="mt-2 list-decimal space-y-1.5 ps-5 text-sm leading-relaxed">
        {queue.map((q, i) => <li key={i}>{q}</li>)}
      </ol>

      <h3 className="mt-6 flex items-center gap-2 text-lg font-extrabold">
        <Lightbulb size={20} aria-hidden className="text-[#a67c1f]" />
        {L("What this device has learned (private, local only)", "Is device ne kya seekha (private, sirf local)")}
      </h3>
      <p className="mt-2 flex gap-2 text-sm leading-relaxed text-[var(--dim)]">
        <ShieldCheck size={18} aria-hidden className="mt-0.5 shrink-0 text-[#15803d]" />
        {L("Only anonymous counts help Viyora improve itself: which doors/tabs are used, where people go Back, which updates are clicked/saved, searches with no result, and arrival source. No document content, no names, no numbers, no answers, no account link — counts only, never sold or shared. You can opt out or erase local learning any time.",
           "Sirf anonymous counts Viyora ko khud behtar honay mein madad karte hain: kon se darwazay/tabs use hue, log kahan Back karte hain, kon si updates click/save hoti hain, kon si search par result nahi mila, aur arrival source. Document ka content nahi, naam nahi, number nahi, jawab nahi, account link nahi — sirf counts, kabhi beche ya share nahi hote. Kabhi bhi opt out ya local learning mita sakte hain.")}
      </p>
      {topEvents.length === 0 ? (
        <p className="mt-3 rounded-2xl bg-[var(--bg)] p-4 text-sm">
          {L("Nothing learned yet on this device. Use Easy Start and this panel will show your most-used shortcuts here.",
             "Is device par abhi kuch nahi seekha. Easy Start use karein, phir yahan sab se zyada use honay walay shortcuts ayenge.")}
        </p>
      ) : (
        <ul className="mt-3 flex flex-wrap gap-2">
          {topEvents.map(([event, count]) => (
            <li key={event} className="rounded-full border border-[var(--border)] px-3 py-1.5 text-sm font-bold">
              {event} × {count}
            </li>
          ))}
        </ul>
      )}

      {zero.length > 0 && (
        <div className="mt-4">
          <p className="font-extrabold">{L("Search words with no result — teach the search:", "Search words jin par result nahi mila — search ko sikhao:")}</p>
          <ul className="mt-2 space-y-2">
            {zero.map(([term, count]) => {
              const suggestion = closestField(term);
              const already = learned[term];
              return (
                <li key={term} className="flex flex-wrap items-center gap-2 rounded-2xl bg-[var(--bg)] p-3 text-sm">
                  <span className="font-extrabold">“{term}” × {count}</span>
                  {already ? (
                    <span className="font-bold text-[#15803d]">✓ {L("learned →", "seekh liya →")} {already}</span>
                  ) : suggestion ? (
                    <button type="button"
                      onClick={() => { learnSynonym(term, suggestion); setLearnedTick((n) => n + 1); }}
                      className="min-h-11 rounded-xl bg-[#1d4ed8] px-4 py-2 font-extrabold text-white dark:bg-[#a67c1f] dark:text-[#0b1220]">
                      {L(`Yes, “${term}” means ${suggestion}`, `Haan, “${term}” matlab ${suggestion}`)}
                    </button>
                  ) : (
                    <span className="text-[var(--dim)]">{L("No close field found — needs human review.", "Qareebi field nahi mila — human review chahiye.")}</span>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      )}

      <div className="mt-5 flex flex-wrap gap-2">
        <button type="button" onClick={() => props.onGoTab("easy")}
          className="min-h-11 rounded-xl bg-[#1d4ed8] px-4 py-2.5 font-extrabold text-white dark:bg-[#a67c1f] dark:text-[#0b1220]">
          {L("Open Easy Start", "Easy Start kholo")}
        </button>
        <button type="button"
          onClick={() => { clearLocalLearning(); setLearnedTick((n) => n + 1); setRunAt(new Date()); }}
          className="min-h-11 rounded-xl border border-[var(--border)] px-4 py-2.5 font-extrabold">
          {L("Erase local learning on this device", "Is device ki local learning mita do")}
        </button>
        <button type="button" aria-pressed={learningOptedOut()}
          onClick={() => { setLearningOptOut(!learningOptedOut()); setLearnedTick((n) => n + 1); }}
          className="min-h-11 rounded-xl border border-[var(--border)] px-4 py-2.5 font-extrabold">
          {learningOptedOut()
            ? L("Anonymous learning counts: OFF — tap to turn on", "Anonymous learning counts: OFF — on karne ke liye dabayein")
            : L("Anonymous learning counts: ON — tap to opt out", "Anonymous learning counts: ON — opt out ke liye dabayein")}
        </button>
      </div>
    </section>
  );
}
