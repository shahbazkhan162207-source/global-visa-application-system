import { useEffect, useRef, useState } from "react";
import { pick, type Lang } from "./i18n";

/* Brand loading intro (25 Dec 2026, owner order: "ek brand ha na, ya
   hamara bhi brand show ho" — like the u.ae opening, our own brand).
   On every open the whole screen shows our mark forming line by
   line — gold ring, blue tile, plane — then "Viyora / Apply
   yourself" rises under it and the overlay fades smoothly into the
   home page after ~1s. Performance order 27 Dec 2026 ("kisi cheez
   mein 0.01 sec ka bhi time na lage") shortened the hold from 2.5s
   to ~1s and a tap anywhere skips straight in — the brand still
   shows on EVERY open/reopen, it just never makes anyone wait.

   Owner 25 Dec evening: "nhi a raha na" — it was not showing. Two
   causes fixed: (1) phones with animations turned off
   (prefers-reduced-motion) hid it completely — now those phones see
   the same brand, just still instead of moving; (2) reopening the
   already-open app from the background never replayed it — now
   coming back shows the brand again, like a fresh open.

   Owner 25 Dec night: "chay jitni bar be band kar ka khola banda
   branding lazmi show ho ek bar ka bad khatam na ho jay" — however
   many times a person closes and opens it, branding MUST show every
   time, never finish after once. So there is deliberately NO
   once/session/local-storage gate anywhere: every mount/reload
   shows it, and every return to the already-open app (visibility
   back, window focus back, back/forward-cache restore, page resume)
   replays it — even a quick close-and-reopen. The only guard is
   against flicker: a sub-350ms blur/focus blip while actively using
   the app is not a reopen, and the several return events that fire
   together for one reopen collapse into a single replay. The name
   shown is the current site name; the final brand name is still the
   owner's decision. */

const BRAND_MS = 1000;
// A return sooner than this after leaving is a flicker (keyboard,
// permission sheet), not a close-and-reopen.
const AWAY_MIN_MS = 350;
// visibility + focus + pageshow + resume all fire for ONE reopen;
// ignore repeats inside this window so it replays once, not in a loop.
const REPLAY_DEDUPE_MS = 1200;

export function BrandIntro({ lang }: { lang: Lang }) {
  const [phase, setPhase] = useState<"show" | "leaving" | "gone">("show");
  // First-paint splash handover: index.html already shows the same
  // logo before JS runs; remove that copy now (this overlay replaces
  // it pixel-for-pixel) and count the ~1s from when it first painted,
  // so a slow download never adds a second wait on top.
  const splashAt = useRef<number>(Date.now());
  useEffect(() => {
    const w = window as unknown as { __brandSplashAt?: number; __brandSplashTaken?: boolean };
    if (typeof w.__brandSplashAt === "number") splashAt.current = w.__brandSplashAt;
    w.__brandSplashTaken = true;
    document.getElementById("brand-splash")?.remove();
  }, []);
  const [run, setRun] = useState(0);
  // When the person left (hidden / blurred / frozen). Null = here.
  const awayAt = useRef<number | null>(null);
  // Mount itself is a showing, so the pageshow/focus that accompany a
  // fresh load don't restart it; only a later return does.
  const lastShownAt = useRef<number>(Date.now());

  // Replay on EVERY return: closing and reopening must show the
  // branding every single time, however often and however quickly.
  // No storage of any kind remembers that it already played.
  useEffect(() => {
    const replay = () => {
      const now = Date.now();
      if (now - lastShownAt.current < REPLAY_DEDUPE_MS) return;
      lastShownAt.current = now;
      setRun((r) => r + 1);
      setPhase("show");
    };
    const markAway = () => {
      if (awayAt.current === null) awayAt.current = Date.now();
    };
    const markBack = () => {
      const away = awayAt.current;
      awayAt.current = null;
      // Only a real departure counts: focus/visibility events with no
      // preceding leave (active use, first load) never replay, and a
      // flicker shorter than AWAY_MIN_MS is not a reopen.
      if (away !== null && Date.now() - away >= AWAY_MIN_MS) replay();
    };
    const onVisibility = () => {
      if (document.visibilityState === "hidden") markAway();
      else markBack();
    };
    const onPageShow = (e: PageTransitionEvent) => {
      // Back/forward-cache restore IS a reopen, always replay.
      if (e.persisted) {
        awayAt.current = null;
        replay();
      }
    };
    const onResume = () => {
      // Page Lifecycle resume (frozen/discarded page brought back).
      awayAt.current = null;
      replay();
    };
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("blur", markAway);
    window.addEventListener("focus", markBack);
    window.addEventListener("pageshow", onPageShow);
    document.addEventListener("freeze", markAway);
    document.addEventListener("resume", onResume);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("blur", markAway);
      window.removeEventListener("focus", markBack);
      window.removeEventListener("pageshow", onPageShow);
      document.removeEventListener("freeze", markAway);
      document.removeEventListener("resume", onResume);
    };
  }, []);

  useEffect(() => {
    if (phase !== "show") return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const elapsed = run === 0 ? Date.now() - splashAt.current : 0;
    const leave = window.setTimeout(
      () => setPhase("leaving"),
      Math.max(0, BRAND_MS - elapsed),
    );
    // Cleanup runs when the intro starts leaving (timer or skip), so
    // scrolling is restored and the key listener removed right then —
    // the component itself stays mounted returning null afterwards.
    return () => {
      document.body.style.overflow = prevOverflow;
      window.clearTimeout(leave);
    };
  }, [phase, run]);

  // After the fade, unmount the overlay.
  useEffect(() => {
    if (phase !== "leaving") return;
    const gone = window.setTimeout(() => setPhase("gone"), 240);
    return () => window.clearTimeout(gone);
  }, [phase]);

  if (phase === "gone") return null;

  return (
    <div
      aria-hidden="true"
      onPointerDown={() => { if (phase === "show") setPhase("leaving"); }}
      data-brand-intro={phase}
      data-brand-run={run}
      className={`brand-intro${phase === "leaving" ? " brand-intro-leaving" : ""}`}
    >
      <div className="brand-intro-inner" key={run}>
        <svg className="brand-intro-mark" viewBox="0 0 160 160" role="presentation">
          {/* Gold ring sweeping around the mark */}
          <circle className="brand-ring" cx="80" cy="80" r="72" pathLength={100} />
          {/* Blue tile, same shape as the header logo */}
          <rect className="brand-tile" x="38" y="38" width="84" height="84" rx="22" pathLength={100} />
          <rect className="brand-tile-fill" x="38" y="38" width="84" height="84" rx="22" />
          {/* Plane (same Lucide plane as the header), drawn line by line */}
          <g transform="translate(52 52) scale(2.35)">
            <path
              className="brand-plane"
              pathLength={100}
              d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.9.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z"
            />
          </g>
        </svg>
        <p className="brand-intro-name" dir="ltr">Viyora</p>
        <span className="brand-intro-line" aria-hidden="true" />
        <p className="brand-intro-tag">
          {pick(lang, ["Apply yourself. No agent.", "Khud apply karein. Agent nahi.", "خود اپلائی کریں۔ ایجنٹ نہیں۔", "قدّم بنفسك. لا وكيل."])}
        </p>
        <p className="brand-intro-vision">
          {pick(lang, ["Study, Job, Visit, Hajj/Umrah — one clear path, official links only, no agent in the middle.",
                       "Study, Job, Visit, Hajj/Umrah — ek saaf rasta, sirf official links, agent beech mein nahi.",
                       "اسٹڈی، جاب، وزٹ، حج/عمرہ — ایک صاف راستہ، صرف سرکاری لنکس، ایجنٹ بیچ میں نہیں۔",
                       "الدراسة والعمل والزيارة والحج/العمرة — طريق واحد واضح، روابط رسمية فقط، لا وكيل في الوسط."])}
        </p>
      </div>
    </div>
  );
}
