import { useEffect, useState } from "react";
import { CalendarClock, ExternalLink, GitCompareArrows, TriangleAlert, Wallet, X } from "lucide-react";
import type { Quad } from "./i18n";
import { StepByStepLinks, jobStepLinks, singleLinkStepLinks, studyStepLinks } from "./step-links";
import { JOB_CHANNELS, STUDY } from "./catalogue";
import { StructuredText } from "./structured-text";

/* Compare tray: pick 2–3 options, see them side by side.
   Guidance only — no ranking, no paid placement, no guarantee.
   Every column keeps its official source link.
   Pattern (23 Dec 2026 compare rotation): wishlist + side-by-side
   facts (country, funding, deadline + days left, fee, English,
   level/field) with fee+time upfront — our own wording/layout,
   no other site's branding or content copied. Unknown facts say
   "Check official page" — never an invented figure. */

export interface CompareItem {
  id: string;
  title: string;
  subtitle: string;
  rows: { label: string; value: string }[];
  url: string;
  source: string;
  /** Verified ISO deadline where the catalogue states one; null =
   *  not confirmed (chip says check official page). Undefined =
   *  no single deadline for this kind (e.g. Hajj packages). */
  deadline?: string | null;
  /** Effective status (open/closed/upcoming/…) so a closed listing
   *  never reads as days-left open. */
  deadlineStatus?: string;
  /** No-countdown chip label (institution/course-dependent or
   *  unconfirmed outer date): chip shows this instead of days
   *  left, so it never gives false hope. CLOSED still wins. */
  deadlineChipLabel?: string;
  /** Mandatory deadline/status text shown immediately before the
   *  official link in the compare popup (29 Dec 2026 owner rule:
   *  every university/link must show its deadline). */
  deadlineText: string;
  /** Mandatory applying-fee text (exact, FREE, or check-official)
   *  shown with the deadline before the official link. Tuition /
   *  total cost / salary must never be passed here as the fee. */
  applicationFee: string;
  /** Safety-critical listing warning (e.g. CSC/HEC submitted-only),
   *  rendered as a bold alert inside the compare popup — never
   *  buried in the deadline row text. */
  warning?: string;
}

/** Bold safety warning block for a listing (24 Dec 2026): the CSC/HEC
 *  "only SUBMITTED applications are considered — SAVED are NOT"
 *  warning lived only inside deadlineNote prose and a Guide probe's
 *  rendered tree did not show it. Every surface that shows the
 *  listing renders this instead of relying on prose. */
export function ListingWarning(props: { warning?: string; className?: string }) {
  if (!props.warning) return null;
  // Professional structured warning (29 Dec 2026): short heading +
  // short bullet lines, never one bold paragraph.
  return (
    <div role="alert" className={`rounded-2xl border border-[#b3261e]/50 bg-[#b3261e]/5 p-3.5 text-[var(--red)] ${props.className ?? ""}`}>
      <p className="flex items-center gap-2 text-[13px] font-bold uppercase tracking-wide">
        <TriangleAlert size={17} className="shrink-0" aria-hidden />
        Important — read first
      </p>
      <StructuredText text={props.warning} force firstLineStrong className="mt-2" />
    </div>
  );
}

export interface CompareLabels {
  add: string;
  added: string;
  trayTitle: string;
  compareNow: string;
  clear: string;
  remove: string;
  close: string;
  needTwo: string;
  maxThree: string;
  officialSource: string;
  note: string;
  /** Days-left chip wording. Optional so older label sets keep
   *  working; missing wording falls back to clear English. */
  closingSoon?: string;
  closed?: string;
  deadlineToday?: string;
  checkOfficialPage?: string;
  daysLeft?: (days: number) => string;
  deadlineLabel?: string;
  applyingFeeLabel?: string;
}

/** Calendar days from today to an ISO deadline (deadline day = 0). */
export function daysLeftUntil(deadline: string | null | undefined): number | null {
  if (!deadline) return null;
  const t = new Date(`${deadline}T00:00:00`).getTime();
  if (Number.isNaN(t)) return null;
  const today = new Date(); today.setHours(0, 0, 0, 0);
  return Math.round((t - today.getTime()) / 86400000);
}

export type DeadlineChipKind = "closed" | "closing-soon" | "today" | "days" | "check";

/** One honest chip rule everywhere (Guide, doors, Saved, compare):
 *  passed deadline or closed status = CLOSED; 1–30 days = Closing
 *  soon; deadline day = today; more = days left; no verified date
 *  = check official page. A closed/upcoming listing's future date
 *  is never shown as open days left. */
export function deadlineChipKind(
  deadline: string | null | undefined,
  status?: string,
): { kind: DeadlineChipKind; days: number | null } {
  const rawDays = daysLeftUntil(deadline);
  if (status === "closed" || status === "discontinued" || status === "not-open-pakistan")
    return { kind: "closed", days: rawDays };
  // Cutoff-aware status wins over the local calendar date (1 Jan
  // 2027 timezone fix): callers pass effectiveStatus(), which
  // compares the explicit official cutoff instant where one is
  // verified. An "open" listing whose stated date is already
  // yesterday locally (east of Europe, cutoff not yet reached in
  // absolute time) is closing now — 0 days — never CLOSED.
  const days = status === "open" && rawDays !== null && rawDays < 0 ? 0 : rawDays;
  if (days !== null && days < 0) return { kind: "closed", days };
  if (days === null || status === "upcoming" || status === "unconfirmed")
    return { kind: "check", days };
  if (days === 0) return { kind: "today", days };
  if (days <= 30) return { kind: "closing-soon", days };
  return { kind: "days", days };
}

export function deadlineChipText(
  deadline: string | null | undefined,
  status: string | undefined,
  labels: CompareLabels,
  chipLabel?: string,
): string {
  const { kind, days } = deadlineChipKind(deadline, status);
  if (chipLabel && kind !== "closed") return chipLabel;
  const left = labels.daysLeft ?? ((n: number) => `${n} days left`);
  switch (kind) {
    case "closed": return labels.closed ?? "CLOSED";
    case "today": return labels.deadlineToday ?? "Deadline today";
    case "closing-soon": return `${labels.closingSoon ?? "Closing soon"} — ${left(days ?? 0)}`;
    case "days": return left(days ?? 0);
    default: return labels.checkOfficialPage ?? "Check official page";
  }
}

/** Small days-left chip shown beside a deadline on Guide/door/Saved
 *  cards so the user sees at a glance what to apply to first. */
export function DaysLeftChip(props: {
  deadline: string | null | undefined; status?: string; labels: CompareLabels;
  /** No-countdown label for institution/course-dependent or
   *  unconfirmed dates — never a days-left promise. */
  chipLabel?: string;
}) {
  const { kind } = deadlineChipKind(props.deadline, props.status);
  const tone = kind === "closed"
    ? "bg-[#b3261e] text-white"
    : props.chipLabel
      ? "bg-[#b3261e]/12 text-[var(--red)]"
      : kind === "closing-soon" || kind === "today"
        ? "bg-[#b3261e]/12 text-[var(--red)]"
        : kind === "days"
          ? "bg-[#15803d]/15 text-[var(--teal)]"
          : "bg-[#a67c1f]/20 text-[var(--amber)]";
  return (
    <span className={`inline-flex max-w-full items-center gap-1 rounded-full px-2.5 py-1 text-xs font-extrabold leading-snug ${tone}`}>
      <CalendarClock size={13} className="shrink-0" aria-hidden />
      <span className="min-w-0 break-words">{deadlineChipText(props.deadline, props.status, props.labels, props.chipLabel)}</span>
    </span>
  );
}

export function defaultCompareLabels(L: (en: string, ur: string) => string): CompareLabels {
  return {
    add: L("Compare", "Compare karein"),
    added: L("In compare ✓", "Compare mein hai ✓"),
    trayTitle: L("Compare tray", "Compare tray"),
    compareNow: L("Compare side by side", "Side by side compare karein"),
    clear: L("Clear", "Clear karein"),
    remove: L("Remove", "Hatayein"),
    close: L("Close comparison", "Comparison band karein"),
    needTwo: L("Pick at least 2 options to compare.", "Compare ke liye kam az kam 2 options chunein."),
    maxThree: L("Compare holds up to 3 options. Remove one to add another.", "Compare mein zyada se zyada 3 options aate hain. Naya jorne ke liye ek hatayein."),
    officialSource: L("Official source", "Official source"),
    note: L("Side-by-side facts only — no ranking and no guarantee. Always verify cost, deadline and eligibility on the official source before you apply or pay. You apply and pay yourself; we have no link with any institution, employer, operator or embassy.",
            "Sirf side-by-side facts hain — koi ranking ya guarantee nahi. Apply ya pay karne se pehle cost, deadline aur eligibility official source par lazmi verify karein. Apply aur payment aap khud karte hain; kisi institution, employer, operator ya embassy se hamara koi link nahi."),
    closingSoon: L("Closing soon", "Jald band ho raha hai"),
    closed: L("CLOSED", "BAND"),
    deadlineToday: L("Deadline today", "Deadline aaj hai"),
    checkOfficialPage: L("Check official page", "Official page check karein"),
    daysLeft: (n) => L(`${n} days left`, `${n} din baqi`),
    deadlineLabel: L("Deadline / apply timing", "Deadline / apply timing"),
    applyingFeeLabel: L("Applying fee", "Applying fee"),
  };
}

/** Compare labels for Quad screens (Guide/Hajj): English, Roman Urdu,
 *  Urdu script and Arabic are written here; the other 21 languages
 *  resolve through pick()'s dictionaries where an entry exists and
 *  otherwise fall back to the clear English wording — no leakage of
 *  a half-translated string. */
export function quadCompareLabels(t: (q: Quad) => string): CompareLabels {
  return {
    add: t(["Compare", "Compare karein", "موازنہ کریں", "قارن"]),
    added: t(["In compare ✓", "Compare mein hai ✓", "موازنہ میں ہے ✓", "في المقارنة ✓"]),
    trayTitle: t(["Compare tray", "Compare tray", "موازنہ ٹرے", "صينية المقارنة"]),
    compareNow: t(["Compare side by side", "Side by side compare karein", "ساتھ ساتھ موازنہ کریں", "قارن جنباً إلى جنب"]),
    clear: t(["Clear", "Clear karein", "صاف کریں", "مسح"]),
    remove: t(["Remove", "Hatayein", "ہٹائیں", "إزالة"]),
    close: t(["Close comparison", "Comparison band karein", "موازنہ بند کریں", "إغلاق المقارنة"]),
    needTwo: t(["Pick at least 2 options to compare.", "Compare ke liye kam az kam 2 options chunein.", "موازنہ کے لیے کم از کم 2 آپشن چنیں۔", "اختر خيارين على الأقل للمقارنة."]),
    maxThree: t(["Compare holds up to 3 options. Remove one to add another.", "Compare mein zyada se zyada 3 options aate hain. Naya jorne ke liye ek hatayein.", "موازنہ میں زیادہ سے زیادہ 3 آپشن آتے ہیں۔ نیا جوڑنے کے لیے ایک ہٹائیں۔", "المقارنة تستوعب 3 خيارات كحد أقصى. أزل واحداً لإضافة آخر."]),
    officialSource: t(["Official source", "Official source", "سرکاری ماخذ", "المصدر الرسمي"]),
    note: t([
      "Side-by-side facts only — no ranking and no guarantee. Always verify cost, deadline and eligibility on the official source before you apply or pay. You apply and pay yourself; we have no link with any institution, employer, operator or embassy.",
      "Sirf side-by-side facts hain — koi ranking ya guarantee nahi. Apply ya pay karne se pehle cost, deadline aur eligibility official source par lazmi verify karein. Apply aur payment aap khud karte hain; kisi institution, employer, operator ya embassy se hamara koi link nahi.",
      "صرف ساتھ ساتھ حقائق ہیں — کوئی رینکنگ یا ضمانت نہیں۔ اپلائی یا ادائیگی سے پہلے لاگت، آخری تاریخ اور اہلیت سرکاری ماخذ پر لازمی تصدیق کریں۔ اپلائی اور ادائیگی آپ خود کرتے ہیں؛ کسی ادارے، آجر، آپریٹر یا سفارت خانے سے ہمارا کوئی تعلق نہیں۔",
      "حقائق جنباً إلى جنب فقط — لا ترتيب ولا ضمان. تحقق دائماً من التكلفة والموعد والأهلية في المصدر الرسمي قبل التقديم أو الدفع. تقدّم وتدفع بنفسك؛ لا علاقة لنا بأي مؤسسة أو صاحب عمل أو مشغّل أو سفارة."]),
    closingSoon: t(["Closing soon", "Jald band ho raha hai", "جلد بند ہو رہا ہے", "يُغلق قريباً"]),
    closed: t(["CLOSED", "BAND", "بند", "مغلق"]),
    deadlineToday: t(["Deadline today", "Deadline aaj hai", "آخری تاریخ آج ہے", "الموعد النهائي اليوم"]),
    checkOfficialPage: t(["Check official page", "Official page check karein", "سرکاری صفحہ دیکھیں", "تحقق من الصفحة الرسمية"]),
    daysLeft: (n) => t([`${n} days left`, `${n} din baqi`, `${n} دن باقی`, `${n} يوم متبقٍ`]),
    deadlineLabel: t(["Deadline / apply timing", "Deadline / apply timing", "آخری تاریخ / اپلائی وقت", "الموعد النهائي / توقيت التقديم"]),
    applyingFeeLabel: t(["Applying fee", "Applying fee", "اپلائی فیس", "رسوم التقديم"]),
  };
}

export function useCompare() {
  const [ids, setIds] = useState<string[]>([]);
  const [message, setMessage] = useState("");
  const toggle = (id: string, maxMessage: string) => {
    setIds((prev) => {
      if (prev.includes(id)) { setMessage(""); return prev.filter((x) => x !== id); }
      if (prev.length >= 3) { setMessage(maxMessage); return prev; }
      setMessage("");
      return [...prev, id];
    });
  };
  return { ids, toggle, clear: () => { setIds([]); setMessage(""); }, message };
}

export function CompareButton(props: {
  active: boolean; title: string; labels: CompareLabels; onToggle: () => void;
}) {
  return (
    <button type="button" aria-pressed={props.active}
      aria-label={`${props.active ? props.labels.remove : props.labels.add}: ${props.title}`}
      onClick={props.onToggle}
      className={`flex min-h-11 items-center gap-1.5 rounded-xl border px-3 py-2.5 text-sm font-bold ${props.active ? "border-[#a67c1f] bg-[#a67c1f]/15" : "border-[var(--border)]"}`}>
      <GitCompareArrows size={16} aria-hidden />
      {props.active ? props.labels.added : props.labels.add}
    </button>
  );
}

export function CompareTray(props: {
  items: CompareItem[]; labels: CompareLabels; message?: string;
  onRemove: (id: string) => void; onClear: () => void;
}) {
  const [open, setOpen] = useState(false);
  const { items, labels } = props;
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open ]);
  if (items.length === 0 && !props.message) return null;
  const rowLabels = [...new Set(items.flatMap((i) => i.rows.map((r) => r.label)))];
  return (
    <>
      <div className="sticky bottom-safe-offset-3 z-30 mt-4 rounded-3xl border border-[#a67c1f]/60 bg-[var(--surface)] p-4 shadow-xl"
        aria-label={labels.trayTitle}>
        <p className="flex items-center gap-2 font-extrabold">
          <GitCompareArrows size={18} className="text-[var(--gold)]" aria-hidden />
          {labels.trayTitle} ({items.length}/3)
        </p>
        {props.message && <p role="status" className="mt-1 text-sm font-semibold text-[var(--amber)]">{props.message}</p>}
        <div className="mt-2 flex flex-wrap gap-1.5">
          {items.map((i) => (
            <span key={i.id} className="flex max-w-full flex-wrap items-center gap-1.5 rounded-full bg-[var(--surface2)] py-1.5 pl-3 pr-1.5 text-sm font-semibold">
              <span className="min-w-0 break-words">{i.title}</span>
              {i.deadline !== undefined && <DaysLeftChip deadline={i.deadline} status={i.deadlineStatus} labels={labels} chipLabel={i.deadlineChipLabel} />}
              <span className="inline-flex max-w-full items-center gap-1 rounded-full bg-[#a67c1f]/20 px-2.5 py-1 text-xs font-extrabold leading-snug text-[var(--amber)]">
                <Wallet size={13} className="shrink-0" aria-hidden />
                <span className="min-w-0 break-words">{labels.applyingFeeLabel ?? "Applying fee"}: {i.applicationFee}</span>
              </span>
              <button type="button" aria-label={`${labels.remove}: ${i.title}`} onClick={() => props.onRemove(i.id)}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[var(--border)]">
                <X size={14} aria-hidden />
              </button>
            </span>
          ))}
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" disabled={items.length < 2} onClick={() => setOpen(true)}
            className="min-h-11 flex-1 rounded-xl bg-[#1d4ed8] px-4 py-3 font-bold text-white disabled:opacity-50 dark:bg-[#a67c1f] dark:text-[#0b1220]">
            {items.length < 2 ? labels.needTwo : labels.compareNow}
          </button>
          <button type="button" onClick={props.onClear}
            className="min-h-11 rounded-xl border border-[var(--border)] px-4 py-3 font-bold">
            {labels.clear}
          </button>
        </div>
      </div>

      {open && items.length >= 2 && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3" role="dialog" aria-modal="true" aria-label={labels.compareNow}>
          <div className="max-h-[92dvh] w-full max-w-4xl overflow-auto rounded-3xl bg-[var(--surface)] p-5 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <h3 className="flex items-center gap-2 text-xl font-extrabold">
                <GitCompareArrows className="text-[var(--gold)]" aria-hidden /> {labels.compareNow}
              </h3>
              <button type="button" aria-label={labels.close} onClick={() => setOpen(false)}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[var(--border)]">
                <X size={19} aria-hidden />
              </button>
            </div>
            <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {items.map((i) => (
                <article key={i.id} className="min-w-0 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
                  <h4 className="break-words font-extrabold leading-snug">{i.title}</h4>
                  <p className="mt-1 break-words text-sm font-semibold text-[var(--dim)]">{i.subtitle}</p>
                  {i.deadline !== undefined && (
                    <p className="mt-2"><DaysLeftChip deadline={i.deadline} status={i.deadlineStatus} labels={labels} chipLabel={i.deadlineChipLabel} /></p>
                  )}
                  <ListingWarning warning={i.warning} className="mt-3 text-base" />
                  <dl className="mt-3">
                    {rowLabels.map((label) => (
                      <div key={label} className="min-w-0">
                        <dt className="text-sm font-bold text-[var(--dim)]">{label}</dt>
                        <dd className="min-w-0"><StructuredText text={i.rows.find((r) => r.label === label)?.value ?? "—"} /></dd>
                      </div>
                    ))}
                  </dl>
                  <div className="mt-4 grid gap-2 rounded-2xl border-2 border-[#a67c1f]/50 bg-[#a67c1f]/10 p-3.5">
                    <p className="flex items-start gap-2 leading-relaxed">
                      <CalendarClock size={19} className="mt-0.5 shrink-0 text-[var(--gold)]" aria-hidden />
                      <span className="min-w-0 flex-1"><strong>{labels.deadlineLabel ?? "Deadline / apply timing"}</strong><StructuredText text={i.deadlineText} /></span>
                    </p>
                    <p className="flex items-start gap-2 leading-relaxed">
                      <Wallet size={19} className="mt-0.5 shrink-0 text-[var(--gold)]" aria-hidden />
                      <span className="min-w-0 flex-1"><strong>{labels.applyingFeeLabel ?? "Applying fee"}</strong><StructuredText text={i.applicationFee} /></span>
                    </p>
                  </div>
                  <StepByStepLinks className="mt-4" steps={(() => {
                    const st = STUDY.find((x) => x.id === i.id);
                    if (st) return studyStepLinks(st);
                    const j = JOB_CHANNELS.find((x) => x.id === i.id);
                    if (j) return jobStepLinks(j);
                    return singleLinkStepLinks({ title: i.title, url: i.url, source: i.source, facts: { deadline: i.deadlineText, applicationFee: i.applicationFee } });
                  })()} />
                  {i.url ? (
                    <a href={i.url} target="_blank" rel="noreferrer"
                      className="mt-4 flex min-h-11 flex-wrap items-center justify-center gap-2 rounded-xl bg-[#1d4ed8] px-4 py-3 text-center font-extrabold leading-snug text-white dark:bg-[#a67c1f] dark:text-[#0b1220]">
                      {labels.officialSource} · <bdi dir="ltr">{i.url.replace(/^https?:\/\//, "").split("/")[0]}</bdi>
                      <ExternalLink size={15} aria-hidden />
                    </a>
                  ) : (
                    <p className="mt-4 rounded-xl bg-[var(--surface2)] px-4 py-3 text-center font-extrabold leading-snug">
                      {labels.checkOfficialPage ?? "Check official page"}
                    </p>
                  )}
                  <StructuredText text={i.source} heading="Source" className="mt-3 text-xs text-[var(--dim)]" />
                </article>
              ))}
            </div>
            <StructuredText text={labels.note} className="mt-3 text-sm text-[var(--dim)]" />
            <button type="button" onClick={() => setOpen(false)}
              className="mt-4 min-h-11 w-full rounded-xl bg-[#1d4ed8] px-4 py-3 font-bold text-white dark:bg-[#a67c1f] dark:text-[#0b1220]">
              {labels.close}
            </button>
          </div>
        </div>
      )}
    </>
  );
}
