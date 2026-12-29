import { useEffect, useRef, useState, type ReactNode } from "react";
import { X } from "lucide-react";
import { StructuredText } from "./structured-text";

// Popup forms (owner order 22 Dec 2026): the page shows only a clean
// summary + one big button. The detail form opens in a popup, so the
// user never faces a wall of data. Closing returns to the same page;
// the form stays mounted (hidden) so typed data is never lost.
// Mobile: bottom sheet that fits the screen and scrolls inside itself.
export function PopupForm(props: {
  title: string;
  summary: string;
  openLabel: string;
  closeLabel: string;
  children: ReactNode;
  defaultOpen?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  hideSummary?: boolean;
}) {
  const [innerOpen, setInnerOpen] = useState(!!props.defaultOpen);
  const open = props.open ?? innerOpen;
  const setOpen = (v: boolean) => { setInnerOpen(v); props.onOpenChange?.(v); };
  const openBtnRef = useRef<HTMLButtonElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const wasOpen = useRef(false);

  useEffect(() => {
    if (open) {
      wasOpen.current = true;
      document.body.style.overflow = "hidden";
      const t = window.setTimeout(() => closeBtnRef.current?.focus(), 30);
      const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
      window.addEventListener("keydown", onKey);
      return () => {
        window.clearTimeout(t);
        window.removeEventListener("keydown", onKey);
        document.body.style.overflow = "";
      };
    }
    if (wasOpen.current) openBtnRef.current?.focus();
    return undefined;
  }, [open]);

  return (
    <>
      {!props.hideSummary && (
      <section className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-sm" aria-label={props.title}>
        <h3 className="text-xl font-extrabold leading-tight">{props.title}</h3>
        <StructuredText text={props.summary} className="mt-1.5 text-base text-[var(--dim)]" />
        <button type="button" ref={openBtnRef} onClick={() => setOpen(true)}
          aria-haspopup="dialog" aria-expanded={open} aria-label={`${props.openLabel} — ${props.title}`}
          className="mt-4 flex min-h-[60px] w-full items-center justify-center gap-2 rounded-2xl bg-[#1d4ed8] px-5 py-3.5 text-lg font-extrabold text-white shadow-md dark:bg-[#a67c1f] dark:text-[#0b1220] sm:w-auto sm:min-w-[18rem]">
          {props.openLabel} <span aria-hidden>→</span>
        </button>
      </section>
      )}
      <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-0 sm:items-center sm:p-4"
        role="dialog" aria-modal="true" aria-label={props.title} hidden={!open}
        onClick={(e) => { if (e.target === e.currentTarget) setOpen(false); }}>
        <div className="max-h-[92dvh] w-full max-w-2xl overflow-y-auto overscroll-contain rounded-t-3xl bg-[var(--bg)] p-4 pb-safe shadow-2xl sm:rounded-3xl sm:p-5">
          <div className="sticky top-0 z-10 -mx-4 -mt-4 mb-4 flex items-center gap-3 border-b border-[var(--border)] bg-[var(--bg)] px-4 py-3 sm:-mx-5 sm:-mt-5 sm:px-5">
            <h3 className="min-w-0 flex-1 text-lg font-extrabold leading-tight">{props.title}</h3>
            <button type="button" ref={closeBtnRef} onClick={() => setOpen(false)}
              aria-label={`${props.closeLabel} — ${props.title}`}
              className="flex min-h-[48px] shrink-0 items-center gap-1.5 rounded-full border-2 border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-base font-extrabold">
              <X size={20} aria-hidden /> {props.closeLabel}
            </button>
          </div>
          {props.children}
          <button type="button" onClick={() => setOpen(false)}
            aria-label={`${props.closeLabel} — ${props.title}`}
            className="mt-5 flex min-h-[56px] w-full items-center justify-center rounded-2xl border-2 border-[var(--border)] bg-[var(--surface)] px-5 py-3 text-base font-extrabold">
            {props.closeLabel}
          </button>
        </div>
      </div>
    </>
  );
}
