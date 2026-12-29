import { useEffect, useState } from "react";
import { CheckCircle2, Download, Share, Smartphone } from "lucide-react";
import icon180 from "./assets/pwa/icon-180.png";
import icon192 from "./assets/pwa/icon-192.png";
import icon512 from "./assets/pwa/icon-512.png";
import { StructuredText } from "./structured-text";

type LFn = (en: string, ur: string) => string;

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

let deferredPrompt: BeforeInstallPromptEvent | null = null;
let pwaSetupDone = false;

function assetUrl(src: unknown): string {
  try {
    return new URL(String(src), document.baseURI).href;
  } catch {
    return String(src);
  }
}

/** Real PWA setup: manifest + Apple touch icon at runtime (the build
 *  serves hashed asset files, so the manifest is generated with the
 *  real icon URLs), plus service-worker registration where the host
 *  serves ./sw.js with a usable scope (public/static copy). Inside a
 *  sandboxed iframe registration simply fails silently — no fake
 *  install promise is made there; the card gives the browser's own
 *  Add-to-Home-Screen steps instead. */
export function setupPwa(): void {
  if (pwaSetupDone || typeof document === "undefined") return;
  pwaSetupDone = true;
  try {
    const manifest = {
      name: "Viyora — Apply yourself. No agent.",
      short_name: "Viyora",
      description: "Global self-apply visa guidance: Study, Job, Visit, Hajj/Umrah, Business, Family, Medical and Transit. Official links, deadlines and applying fees.",
      start_url: ".",
      scope: ".",
      display: "standalone",
      orientation: "portrait",
      background_color: "#0f2a5c",
      theme_color: "#0f2a5c",
      icons: [
        { src: assetUrl(icon192), sizes: "192x192", type: "image/png", purpose: "any" },
        { src: assetUrl(icon512), sizes: "512x512", type: "image/png", purpose: "any" },
        { src: assetUrl(icon512), sizes: "512x512", type: "image/png", purpose: "maskable" },
      ],
    };
    if (!document.querySelector('link[rel="manifest"]')) {
      const link = document.createElement("link");
      link.rel = "manifest";
      link.href = URL.createObjectURL(new Blob([JSON.stringify(manifest)], { type: "application/manifest+json" }));
      document.head.appendChild(link);
    }
    if (!document.querySelector('link[rel="apple-touch-icon"]')) {
      const touch = document.createElement("link");
      touch.rel = "apple-touch-icon";
      touch.setAttribute("sizes", "180x180");
      touch.href = assetUrl(icon180);
      document.head.appendChild(touch);
    }
  } catch { /* install card still gives manual steps */ }
  try {
    if ("serviceWorker" in navigator && window.isSecureContext) {
      void navigator.serviceWorker.register("./sw.js", { scope: "./" }).catch(() => undefined);
    }
  } catch { /* offline shell is best-effort on hosts that allow it */ }
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    deferredPrompt = event as BeforeInstallPromptEvent;
    window.dispatchEvent(new Event("viyora-install-available"));
  });
  window.addEventListener("appinstalled", () => {
    deferredPrompt = null;
    window.dispatchEvent(new Event("viyora-installed"));
  });
}

function isStandalone(): boolean {
  try {
    return window.matchMedia("(display-mode: standalone)").matches
      || (window.navigator as Navigator & { standalone?: boolean }).standalone === true;
  } catch {
    return false;
  }
}

function platform(): "ios" | "android" | "desktop" {
  const ua = navigator.userAgent.toLowerCase();
  if (/iphone|ipad|ipod/.test(ua) || (ua.includes("macintosh") && navigator.maxTouchPoints > 1)) return "ios";
  if (ua.includes("android")) return "android";
  return "desktop";
}

export function InstallAppCard({ L }: { L: LFn }) {
  const [installed, setInstalled] = useState(false);
  const [canPrompt, setCanPrompt] = useState(false);
  const [notice, setNotice] = useState("");
  const [device] = useState<"ios" | "android" | "desktop">(() => {
    try { return platform(); } catch { return "desktop"; }
  });

  useEffect(() => {
    setupPwa();
    setInstalled(isStandalone());
    setCanPrompt(deferredPrompt !== null);
    const onAvailable = () => setCanPrompt(true);
    const onInstalled = () => { setInstalled(true); setCanPrompt(false); };
    window.addEventListener("viyora-install-available", onAvailable);
    window.addEventListener("viyora-installed", onInstalled);
    return () => {
      window.removeEventListener("viyora-install-available", onAvailable);
      window.removeEventListener("viyora-installed", onInstalled);
    };
  }, []);

  const install = async () => {
    if (!deferredPrompt) {
      setNotice(L("Your browser has not offered the one-tap install here. Use the steps below — they install the same real app on your home screen.",
        "Aap ke browser ne yahan one-tap install offer nahi kiya. Neeche walay steps use karein — wohi asal app home screen par install hogi."));
      return;
    }
    try {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      deferredPrompt = null;
      setCanPrompt(false);
      setNotice(choice.outcome === "accepted"
        ? L("Installing Viyora on your home screen…", "Viyora home screen par install ho raha hai…")
        : L("Install cancelled. You can install any time with the steps below.", "Install cancel ho gaya. Neeche walay steps se kabhi bhi install kar sakte hain."));
    } catch {
      setNotice(L("Install prompt could not open. Use the steps below.", "Install prompt nahi khul saka. Neeche walay steps use karein."));
    }
  };

  const downloadGuide = () => {
    const text = [
      "Viyora — mobile install guide",
      "Apply yourself. No agent.",
      "",
      "ANDROID (Chrome):",
      "1. Open Viyora in Chrome.",
      "2. Tap the three-dot menu.",
      "3. Tap 'Install app' or 'Add to Home screen'.",
      "4. Confirm. Viyora opens full-screen from its home-screen icon.",
      "",
      "iPHONE / iPAD (Safari):",
      "1. Open Viyora in Safari.",
      "2. Tap the Share button.",
      "3. Tap 'Add to Home Screen'.",
      "4. Tap 'Add'. Viyora opens full-screen from its home-screen icon.",
      "",
      "Honest note: this is a real installable web app (PWA). A signed Android",
      "APK/AAB needs the owner's Android signing key (Capacitor or Trusted Web",
      "Activity route), and an iPhone App Store app needs the owner's Apple",
      "Developer Program account and App Store review. No fake APK/IPA file",
      "is provided.",
      "",
      "Guidance only: you apply and pay yourself on official websites.",
    ].join("\n");
    const url = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "viyora-install-guide.txt";
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 4000);
  };

  const steps = device === "ios"
    ? [
        L("Open Viyora in Safari (iPhone/iPad).", "Viyora ko Safari mein kholein (iPhone/iPad)."),
        L("Tap the Share button at the bottom.", "Neeche Share button dabayein."),
        L("Tap “Add to Home Screen”, then “Add”.", "“Add to Home Screen” dabayein, phir “Add”."),
        L("Viyora now opens full-screen from its icon, like an app.", "Ab Viyora icon se full-screen app ki tarah khulega."),
      ]
    : device === "android"
      ? [
          L("Open Viyora in Chrome (Android).", "Viyora ko Chrome mein kholein (Android)."),
          L("Tap the three-dot menu (top right).", "Three-dot menu dabayein (upar right)."),
          L("Tap “Install app” or “Add to Home screen” and confirm.", "“Install app” ya “Add to Home screen” dabakar confirm karein."),
          L("Viyora now opens full-screen from its icon, like an app.", "Ab Viyora icon se full-screen app ki tarah khulega."),
        ]
      : [
          L("Android: Chrome menu → “Install app” / “Add to Home screen”.", "Android: Chrome menu → “Install app” / “Add to Home screen”."),
          L("iPhone/iPad: Safari Share → “Add to Home Screen” → “Add”.", "iPhone/iPad: Safari Share → “Add to Home Screen” → “Add”."),
          L("Computer: browser address-bar install icon, if your browser shows one.", "Computer: browser address-bar ka install icon, agar browser dikhaye."),
        ];

  return (
    <section className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-sm sm:p-6"
      aria-label={L("Install Viyora app on mobile", "Viyora app mobile par install karein")}>
      <h2 className="flex items-center gap-2 text-xl font-extrabold">
        <Smartphone size={21} aria-hidden className="text-[var(--accent)]" />
        {L("Install Viyora app — Android, iPhone, computer", "Viyora app install karein — Android, iPhone, computer")}
      </h2>
      {installed ? (
        <p role="status" className="mt-3 flex items-start gap-2 rounded-2xl bg-[#15803d]/10 p-4 text-[15px] font-semibold leading-relaxed">
          <CheckCircle2 size={19} aria-hidden className="mt-0.5 shrink-0 text-[#15803d]" />
          {L("Viyora is installed on this device and running full-screen.", "Viyora is device par installed hai aur full-screen chal raha hai.")}
        </p>
      ) : (
        <>
          <p className="mt-1.5 text-[15px] leading-relaxed text-[var(--dim)]">
            {L("Install it on your home screen — it opens full-screen like an app on every phone. No app store needed.",
              "Home screen par install karein — har phone par app ki tarah full-screen khulega. App store ki zaroorat nahi.")}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" onClick={() => void install()}
              className="flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-[#15803d] px-4 py-3 font-extrabold text-white">
              <Download size={18} aria-hidden />
              {canPrompt
                ? L("Install app now", "Abhi app install karein")
                : L("Install app (steps below)", "App install karein (steps neeche)")}
            </button>
            <button type="button" onClick={downloadGuide}
              className="flex min-h-12 items-center justify-center gap-2 rounded-2xl border border-[var(--border)] px-4 py-3 font-bold">
              <Download size={18} aria-hidden />
              {L("Download install guide (.txt)", "Install guide download karein (.txt)")}
            </button>
          </div>
          {notice && <p role="status" className="mt-3 rounded-2xl bg-[var(--surface2)] p-3.5 text-[14.5px] font-semibold leading-relaxed">{notice}</p>}
          <ol className="mt-4 space-y-2">
            {steps.map((step, i) => (
              <li key={step} className="flex items-start gap-3 text-[15px] leading-relaxed">
                <span aria-hidden className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--accent)] text-sm font-extrabold text-white">{i + 1}</span>
                <span>{i === 0 && device === "ios" ? <Share size={16} aria-hidden className="mr-1 inline" /> : null}{step}</span>
              </li>
            ))}
          </ol>
        </>
      )}
      <StructuredText force className="mt-4 text-sm leading-relaxed text-[var(--dim)]" text={L("Honest note: this is the real installable app (PWA) for Android and iPhone. A signed Android APK file needs the owner's signing key (Capacitor/TWA route), and an iPhone App Store version needs the owner's Apple Developer account + App Store review — no fake APK/IPA file is given. Offline, the installed shell opens and clearly asks you to reconnect before trusting any deadline or fee.",
          "Sachai: ye Android aur iPhone ke liye asal installable app (PWA) hai. Signed Android APK file ke liye owner ki signing key chahiye (Capacitor/TWA rasta), aur iPhone App Store version ke liye owner ka Apple Developer account + App Store review chahiye — koi fake APK/IPA file nahi di jati. Offline mein installed shell khulta hai aur saaf kehta hai ke deadline/fee par bharosa karne se pehle dobara connect karein.")} />
    </section>
  );
}
