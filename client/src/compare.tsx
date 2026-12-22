import { useEffect, useState } from "react";
import { ExternalLink, GitCompareArrows, X } from "lucide-react";

/* Compare tray: pick 2–3 options, see them side by side.
   Guidance only — no ranking, no paid placement, no guarantee.
   Every column keeps its official source link. */

export interface CompareItem {
  id: string;
  title: string;
  subtitle: string;
  rows: { label: string; value: string }[];
  url: string;
  source: string;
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
      <div className="sticky bottom-3 z-30 mt-4 rounded-3xl border border-[#a67c1f]/60 bg-[var(--surface)] p-4 shadow-xl pb-safe"
        aria-label={labels.trayTitle}>
        <p className="flex items-center gap-2 font-extrabold">
          <GitCompareArrows size={18} className="text-[var(--gold)]" aria-hidden />
          {labels.trayTitle} ({items.length}/3)
        </p>
        {props.message && <p role="status" className="mt-1 text-sm font-semibold text-[var(--amber)]">{props.message}</p>}
        <div className="mt-2 flex flex-wrap gap-1.5">
          {items.map((i) => (
            <span key={i.id} className="flex max-w-full items-center gap-1.5 rounded-full bg-[var(--surface2)] py-1.5 pl-3 pr-1.5 text-sm font-semibold">
              <span className="min-w-0 break-words">{i.title}</span>
              <button type="button" aria-label={`${labels.remove}: ${i.title}`} onClick={() => props.onRemove(i.id)}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[var(--border)]">
                <X size={14} aria-hidden />
              </button>
            </span>
          ))}
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" disabled={items.length < 2} onClick={() => setOpen(true)}
            className="min-h-11 flex-1 rounded-xl bg-[#0c3d4f] px-4 py-3 font-bold text-white disabled:opacity-50 dark:bg-[#a67c1f] dark:text-[#0c3d4f]">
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
                <article key={i.id} className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
                  <h4 className="font-extrabold leading-snug">{i.title}</h4>
                  <p className="mt-1 text-sm font-semibold text-[var(--dim)]">{i.subtitle}</p>
                  <dl className="mt-3">
                    {rowLabels.map((label) => (
                      <div key={label}>
                        <dt className="text-sm text-[var(--dim)]">{label}</dt>
                        <dd className="leading-relaxed">{i.rows.find((r) => r.label === label)?.value ?? "—"}</dd>
                      </div>
                    ))}
                  </dl>
                  <a href={i.url} target="_blank" rel="noreferrer"
                    className="mt-4 flex min-h-11 flex-wrap items-center justify-center gap-2 rounded-xl bg-[#0c3d4f] px-4 py-3 text-center font-extrabold leading-snug text-white dark:bg-[#a67c1f] dark:text-[#0c3d4f]">
                    {labels.officialSource} · <bdi dir="ltr">{i.url.replace(/^https?:\/\//, "").split("/")[0]}</bdi>
                    <ExternalLink size={15} aria-hidden />
                  </a>
                  <p className="mt-2 text-xs leading-relaxed text-[var(--dim)]">{i.source}</p>
                </article>
              ))}
            </div>
            <p className="mt-3 text-sm leading-relaxed text-[var(--dim)]">{labels.note}</p>
            <button type="button" onClick={() => setOpen(false)}
              className="mt-4 min-h-11 w-full rounded-xl bg-[#0c3d4f] px-4 py-3 font-bold text-white dark:bg-[#a67c1f] dark:text-[#0c3d4f]">
              {labels.close}
            </button>
          </div>
        </div>
      )}
    </>
  );
}
