// Optional login (owner rule 29 Dec 2026, supersedes the 27 Dec
// compulsory mid-flow login): everything works without login — steps,
// Guide/result, catalogue pages and tools, with saves on this device.
// Login is offered only for its benefits: updates/deadline alerts,
// all data saved in the account on every device, and tools/saved
// items kept in the account. "Continue without login" is always
// visible; answers are preserved either way, and on login the user's
// details + interest are saved to the database and the exact Guide
// they were viewing reopens.
//
// Honest states: Google sign-in is live only when the owner's Google
// developer app is configured (auth-config.ts). Until then, where the
// hosting environment already has a signed-in account (Muse), that
// real account logs the user in now; on the static public copy the
// screen says plainly that Google login starts at public launch and
// never fakes a signed-in user.

import { useEffect, useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { BadgeCheck, BellRing, BookmarkCheck, ShieldCheck, Wrench } from "lucide-react";
import { api, getSessionToken } from "./api";
import { APPLE_CLIENT_ID, APPLE_REDIRECT_URI, appleLoginConfigured, googleLoginConfigured, GOOGLE_CLIENT_ID } from "./auth-config";
import { pick, type Lang } from "./i18n";
import { GoogleMark, setToken, useLoginState } from "./privacy";
import { EmailAuthForm } from "./email-auth";
import { isStaticHost } from "./local-api";
import { StructuredText } from "./structured-text";

declare global {
  interface Window {
    AppleID?: {
      auth: {
        init: (opts: Record<string, unknown>) => void;
        signIn: () => Promise<{
          authorization?: { id_token?: string };
          user?: { name?: { firstName?: string; lastName?: string } };
        }>;
      };
    };
    google?: {
      accounts: {
        id: {
          initialize: (opts: {
            client_id: string;
            callback: (res: { credential?: string }) => void;
          }) => void;
          renderButton: (el: HTMLElement, opts: Record<string, unknown>) => void;
        };
      };
    };
  }
}

export function LoginGate(props: {
  lang: Lang;
  /** e.g. "Study · Germany" — what the user just chose, shown back. */
  summary?: string;
  /** Called after a real login; App saves interest + merges device
   *  data, then opens the exact Guide. */
  onLoggedIn: (alertConsent: boolean) => void;
  /** Continue without login — the Guide/pages open as a guest. */
  onSkip: () => void;
  onBack: () => void;
}) {
  const { lang } = props;
  const queryClient = useQueryClient();
  const status = useLoginState();
  const [consent, setConsent] = useState(false);
  const [showGoogleNote, setShowGoogleNote] = useState(false);
  const [appleBusy, setAppleBusy] = useState(false);
  const [error, setError] = useState("");
  const googleBtnRef = useRef<HTMLDivElement | null>(null);
  const consentRef = useRef(consent);
  consentRef.current = consent;

  const finishLogin = (token: string) => {
    setToken(token);
    void queryClient.invalidateQueries({ queryKey: ["login-state"] });
    void queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    props.onLoggedIn(consentRef.current);
  };

  const platformLogin = useMutation({
    mutationFn: () => api.loginWithPlatformAccount({}),
    onSuccess: (res) => finishLogin(res.token),
    onError: (e) => setError(e instanceof Error ? e.message
      : pick(lang, ["Login could not complete. Please try again.", "Login nahi ho saka. Dobara koshish karein.", "لاگ ان مکمل نہیں ہو سکا۔ دوبارہ کوشش کریں۔", "تعذر إكمال تسجيل الدخول. حاول مرة أخرى."])),
  });

  const googleLogin = useMutation({
    mutationFn: (idToken: string) => api.completeGoogleLogin({ idToken }),
    onSuccess: (res) => finishLogin(res.token),
    onError: (e) => setError(e instanceof Error ? e.message
      : pick(lang, ["Google login could not complete. Please try again.", "Google login nahi ho saka. Dobara koshish karein.", "گوگل لاگ ان مکمل نہیں ہو سکا۔ دوبارہ کوشش کریں۔", "تعذر إكمال تسجيل الدخول عبر Google. حاول مرة أخرى."])),
  });


  const appleLogin = useMutation({
    mutationFn: (args: { idToken: string; displayName?: string }) => api.completeAppleLogin(args),
    onSuccess: (res) => finishLogin(res.token),
    onError: (e) => setError(e instanceof Error ? e.message
      : pick(lang, ["Apple login could not complete. Please try again.", "Apple login nahi ho saka. Dobara koshish karein.", "ایپل لاگ ان مکمل نہیں ہو سکا۔ دوبارہ کوشش کریں۔", "تعذر إكمال تسجيل الدخول عبر Apple. حاول مرة أخرى."])),
  });

  /* Real Sign in with Apple, only when the owner's Apple Developer
     Services ID + verified domain return URL are configured. Until
     then the honest launch note below shows instead — no fake
     Apple button. */
  const startAppleLogin = async () => {
    if (!appleLoginConfigured()) return;
    setError("");
    setAppleBusy(true);
    try {
      if (!window.AppleID) {
        await new Promise<void>((resolve, reject) => {
          const script = document.createElement("script");
          script.src = "https://appleid.cdn-apple.com/appleauth/static/jsapi/appleid/1/en_US/appleid.auth.js";
          script.async = true;
          script.onload = () => resolve();
          script.onerror = () => reject(new Error("Apple sign-in script could not load."));
          document.head.appendChild(script);
        });
      }
      if (!window.AppleID) throw new Error("Apple sign-in is not available in this browser.");
      window.AppleID.auth.init({
        clientId: APPLE_CLIENT_ID,
        scope: "name email",
        redirectURI: APPLE_REDIRECT_URI,
        usePopup: true,
      });
      const result = await window.AppleID.auth.signIn();
      const idToken = result.authorization?.id_token;
      if (!idToken) throw new Error("Apple did not return a sign-in token. Please try again.");
      const displayName = [result.user?.name?.firstName, result.user?.name?.lastName]
        .filter(Boolean).join(" ").slice(0, 80) || undefined;
      appleLogin.mutate({ idToken, displayName });
    } catch (e) {
      setError(e instanceof Error ? e.message
        : pick(lang, ["Apple login could not complete. Please try again.", "Apple login nahi ho saka. Dobara koshish karein.", "ایپل لاگ ان مکمل نہیں ہو سکا۔ دوبارہ کوشش کریں۔", "تعذر إكمال تسجيل الدخول عبر Apple. حاول مرة أخرى."]));
    } finally {
      setAppleBusy(false);
    }
  };

  const signOut = useMutation({
    mutationFn: () => api.logout({ token: getSessionToken() }),
    onSettled: () => {
      setToken("");
      void queryClient.invalidateQueries({ queryKey: ["login-state"] });
      void queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });

  /* Real Google Identity Services button, only when the owner's
     Google app is configured at launch. */
  useEffect(() => {
    if (!googleLoginConfigured() || !googleBtnRef.current) return;
    const render = () => {
      if (!window.google || !googleBtnRef.current) return;
      window.google.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: (res) => {
          if (res.credential) googleLogin.mutate(res.credential);
        },
      });
      googleBtnRef.current.innerHTML = "";
      window.google.accounts.id.renderButton(googleBtnRef.current, {
        theme: "outline", size: "large", width: 320,
        text: "continue_with", shape: "rectangular",
      });
    };
    if (window.google) { render(); return; }
    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.onload = render;
    document.head.appendChild(script);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const data = status.data;
  const busy = platformLogin.isPending || googleLogin.isPending || appleLogin.isPending || appleBusy;

  return (
    <section className="mx-auto mt-5 w-full max-w-xl rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-sm sm:p-7"
      aria-label={pick(lang, ["Login (optional) and its benefits", "Login (optional) aur is ke faiday", "لاگ ان (اختیاری) اور اس کے فائدے", "تسجيل الدخول (اختياري) وفوائده"])}>
      <p className="flex items-center gap-2 text-[13px] font-extrabold uppercase tracking-wide text-[var(--teal)]">
        <BadgeCheck size={17} aria-hidden />
        {pick(lang, ["Login is optional", "Login optional hai", "لاگ ان اختیاری ہے", "تسجيل الدخول اختياري"])}
        {props.summary ? <span className="normal-case tracking-normal text-[var(--dim)]">· {props.summary}</span> : null}
      </p>
      <h2 data-page-heading tabIndex={-1} className="mt-2 text-[26px] font-extrabold leading-tight outline-none">
        {pick(lang, ["Use everything without login — login only for extra benefits", "Sab kuch login ke baghair use karein — login sirf extra faidon ke liye", "سب کچھ لاگ ان کے بغیر استعمال کریں — لاگ ان صرف اضافی فائدوں کے لیے", "استخدم كل شيء دون تسجيل دخول — سجّل فقط للمزايا الإضافية"])}
      </h2>
      <StructuredText force className="mt-2 text-[15px] leading-relaxed text-[var(--dim)]" text={pick(lang, [
          "Your Guide, every country page and all tools work without login — your saves stay on this device. If you choose to log in, you get the benefits below and everything moves into your account.",
          "Aap ka Guide, har mulk ka page aur saaray tools login ke baghair chaltay hain — aap ke saves is device par rehte hain. Agar aap login karna chahein to neeche walay faiday milenge aur sab kuch aap ke account mein chala jayega.",
          "آپ کا گائیڈ، ہر ملک کا صفحہ اور تمام ٹولز لاگ ان کے بغیر چلتے ہیں — آپ کے سیوز اس ڈیوائس پر رہتے ہیں۔ اگر آپ لاگ ان کرنا چاہیں تو نیچے والے فائدے ملیں گے اور سب کچھ آپ کے اکاؤنٹ میں چلا جائے گا۔",
          "دليلك وكل صفحات البلدان وكل الأدوات تعمل دون تسجيل دخول — وتبقى محفوظاتك على هذا الجهاز. إذا اخترت تسجيل الدخول تحصل على المزايا أدناه وينتقل كل شيء إلى حسابك.",
        ])} />

      <ul className="mt-4 space-y-2.5 text-[15px] font-medium leading-relaxed">
        <li className="flex items-start gap-2.5">
          <BookmarkCheck size={19} aria-hidden className="mt-0.5 shrink-0 text-[var(--teal)]" />
          {pick(lang, ["All your data saves in your account — Guide, details, saved options and checklist on every device.", "Aap ka saara data account mein save ho jata hai — Guide, details, saved options aur checklist har device par.", "آپ کا سارا ڈیٹا اکاؤنٹ میں محفوظ ہو جاتا ہے — گائیڈ، تفصیلات، محفوظ آپشنز اور چیک لسٹ ہر ڈیوائس پر۔", "تُحفظ كل بياناتك في حسابك — الدليل والتفاصيل والخيارات المحفوظة والقائمة على كل جهاز."])}
        </li>
        <li className="flex items-start gap-2.5">
          <BellRing size={19} aria-hidden className="mt-0.5 shrink-0 text-[var(--teal)]" />
          {pick(lang, ["Our updates keep reaching you — deadline alerts for your interest group, so a last date never passes quietly.", "Hamari updates aap ko milti rahen gi — aap ke interest group ki deadline alerts, taake koi last date chupke se na guzar jaye.", "ہماری اپڈیٹس آپ کو ملتی رہیں گی — آپ کے دلچسپی گروپ کی ڈیڈ لائن الرٹس، تاکہ کوئی آخری تاریخ خاموشی سے نہ گزر جائے۔", "تصلك تحديثاتنا باستمرار — تنبيهات المواعيد النهائية لمجموعة اهتمامك، حتى لا يمر أي موعد أخير بصمت."])}
        </li>
        <li className="flex items-start gap-2.5">
          <Wrench size={19} aria-hidden className="mt-0.5 shrink-0 text-[var(--teal)]" />
          {pick(lang, ["Use our tools signed in — your saved results, checklists and file stay in your account, not just this phone.", "Hamare tools login karke use karein — aap ke saved results, checklists aur file sirf is phone par nahi, aap ke account mein rehte hain.", "ہمارے ٹولز لاگ ان کر کے استعمال کریں — آپ کے محفوظ نتائج، چیک لسٹیں اور فائل صرف اس فون پر نہیں، آپ کے اکاؤنٹ میں رہتے ہیں۔", "استخدم أدواتنا وأنت مسجل — تبقى نتائجك المحفوظة وقوائمك وملفك في حسابك، لا على هذا الهاتف فقط."])}
        </li>
        <li className="flex items-start gap-2.5">
          <ShieldCheck size={19} aria-hidden className="mt-0.5 shrink-0 text-[var(--teal)]" />
          {pick(lang, ["Only you see your data. Your Viyora password is only for this sign-in form — we never ask for passport, bank details, Gmail password or OTP.", "Aap ka data sirf aap dekhte hain. Aap ka Viyora password sirf is sign-in form ke liye hai — hum passport, bank details, Gmail password ya OTP kabhi nahi mangte.", "آپ کا ڈیٹا صرف آپ دیکھتے ہیں۔ آپ کا ویورا پاس ورڈ صرف اس سائن ان فارم کے لیے ہے — ہم پاسپورٹ، بینک تفصیلات، جی میل پاس ورڈ یا او ٹی پی کبھی نہیں مانگتے۔", "بياناتك تراها أنت فقط. كلمة مرور Viyora لهذا النموذج فقط — لا نطلب الجواز أو تفاصيل البنك أو كلمة مرور Gmail أو رمز التحقق أبداً."])}
        </li>
      </ul>

      {!data?.authenticated && (
        <button type="button" onClick={props.onSkip}
          className="mt-5 flex min-h-[56px] w-full items-center justify-center rounded-2xl bg-[#15803d] px-5 py-3 text-center text-[16px] font-extrabold leading-snug text-white">
          {pick(lang, [
            props.summary ? "Continue without login — open my Guide" : "Continue without login",
            props.summary ? "Login ke baghair continue karein — mera Guide kholein" : "Login ke baghair continue karein",
            props.summary ? "لاگ ان کے بغیر جاری رکھیں — میرا گائیڈ کھولیں" : "لاگ ان کے بغیر جاری رکھیں",
            props.summary ? "المتابعة دون تسجيل دخول — افتح دليلي" : "المتابعة دون تسجيل دخول",
          ])}
        </button>
      )}

      <label className="mt-4 flex items-start gap-2.5 rounded-2xl bg-[var(--surface2)] p-3.5 text-[14.5px] font-medium leading-relaxed">
        <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)}
          className="mt-0.5 h-5 w-5 shrink-0" />
        <span>{pick(lang, [
          "Yes, send me deadline and next-step follow-ups for my interest group. I can opt out any time.",
          "Haan, mere interest group ki deadline aur next-step follow-ups bhejein. Mein kabhi bhi band kar sakta/sakti hoon.",
          "ہاں، میرے دلچسپی گروپ کی ڈیڈ لائن اور اگلے قدم کی فالو اپ بھیجیں۔ میں کبھی بھی بند کر سکتا/سکتی ہوں۔",
          "نعم، أرسلوا لي متابعات المواعيد النهائية والخطوات التالية لمجموعة اهتمامي. يمكنني الإلغاء في أي وقت.",
        ])}</span>
      </label>

      {error && (
        <p role="alert" className="mt-3 rounded-2xl bg-[#b91c1c]/10 p-3.5 text-[14.5px] font-semibold leading-relaxed text-[var(--red)]">{error}</p>
      )}

      {data?.authenticated ? (
        <div className="mt-5 space-y-2.5">
          <p role="status" className="rounded-2xl bg-[#15803d]/10 p-3.5 text-[15px] font-bold text-[var(--teal)]">
            {pick(lang, ["You are signed in", "Aap signed in hain", "آپ سائن ان ہیں", "أنت مسجل الدخول"])}
            {data.displayName || data.emailMasked ? ` · ${data.displayName || data.emailMasked}` : ""}
          </p>
          <button type="button" onClick={() => props.onLoggedIn(consent)}
            className="flex min-h-[56px] w-full items-center justify-center rounded-2xl bg-[#15803d] px-5 py-3 text-[17px] font-extrabold text-white">
            {pick(lang, [props.summary ? "Continue to my Guide" : "Continue", props.summary ? "Mere Guide par jayein" : "Continue karein", props.summary ? "میرے گائیڈ پر جائیں" : "جاری رکھیں", props.summary ? "المتابعة إلى دليلي" : "متابعة"])}
          </button>
          <button type="button" disabled={signOut.isPending} onClick={() => signOut.mutate()}
            className="flex min-h-12 w-full items-center justify-center rounded-2xl border border-[var(--border)] px-5 py-2.5 font-bold disabled:opacity-50">
            {pick(lang, ["Sign out", "Sign out", "سائن آؤٹ", "تسجيل الخروج"])}
          </button>
        </div>
      ) : (
        <div className="mt-5 space-y-4">
          {/* Working sign-in first: the hosting account when one is
              signed in, otherwise the email account below. Google is
              last until it goes live at public launch — never a dead
              primary button. */}
          {data?.platformAvailable && (
            <button type="button" disabled={busy} onClick={() => { setError(""); platformLogin.mutate(); }}
              className="flex min-h-[56px] w-full items-center justify-center rounded-2xl bg-[#1d4ed8] px-5 py-3 text-[16px] font-extrabold text-white disabled:opacity-50">
              {platformLogin.isPending
                ? pick(lang, ["Logging in…", "Login ho raha hai…", "لاگ ان ہو رہا ہے…", "جارٍ تسجيل الدخول…"])
                : pick(lang, ["Continue with your signed-in account", "Apne signed-in account se continue karein", "اپنے سائن ان اکاؤنٹ سے جاری رکھیں", "المتابعة بحسابك المسجل"])}
            </button>
          )}
          {googleLoginConfigured() && (
            <div ref={googleBtnRef} className="flex min-h-[52px] items-center justify-center" aria-label="Continue with Google" />
          )}
          {appleLoginConfigured() && (
            <button type="button" disabled={busy} onClick={() => void startAppleLogin()}
              className="flex min-h-[56px] w-full items-center justify-center rounded-2xl bg-black px-5 py-3 text-[16px] font-extrabold text-white disabled:opacity-50">
              {appleBusy || appleLogin.isPending
                ? pick(lang, ["Apple login…", "Apple login ho raha hai…", "ایپل لاگ ان ہو رہا ہے…", "جارٍ تسجيل الدخول عبر Apple…"])
                : pick(lang, ["Continue with Apple", "Apple account se continue karein", "ایپل اکاؤنٹ سے جاری رکھیں", "المتابعة بحساب Apple"])}
            </button>
          )}
          <EmailAuthForm lang={lang} deviceOnly={isStaticHost()} onLoggedIn={finishLogin} />
          {!googleLoginConfigured() && (
            <div className="border-t border-[var(--border)] pt-4">
              <button type="button" onClick={() => setShowGoogleNote((v) => !v)} aria-expanded={showGoogleNote}
                className="mx-auto flex min-h-11 items-center justify-center gap-2 rounded-xl px-3 py-2 text-[13.5px] font-semibold text-[var(--dim)]">
                <GoogleMark /> {pick(lang, ["Google login — at public launch", "Google login — public launch par", "گوگل لاگ ان — عوامی لانچ پر", "تسجيل الدخول عبر Google — عند الإطلاق العام"])}
              </button>
              <div role="status"><StructuredText force className="mt-2.5 text-center text-[13.5px] leading-relaxed text-[var(--dim)]" text={pick(lang, [
                  "Google login goes live at public launch, after the owner's Google setup on this website's domain. Until then, the email account above is your real login — we never show a fake Google login.",
                  "Google login public launch par live hoga, owner ki Google setting ke baad is website ki domain par. Tab tak upar wala email account hi aap ka asal login hai — hum fake Google login kabhi nahi dikhate.",
                  "گوگل لاگ ان عوامی لانچ پر لائیو ہوگا، مالک کی گوگل سیٹنگ کے بعد اس ویب سائٹ کی ڈومین پر۔ تب تک اوپر والا ای میل اکاؤنٹ ہی آپ کا اصل لاگ ان ہے — ہم جعلی گوگل لاگ ان کبھی نہیں دکھاتے۔",
                  "يبدأ تسجيل الدخول عبر Google عند الإطلاق العام، بعد إعداد المالك على نطاق هذا الموقع. حتى ذلك الحين، حساب البريد أعلاه هو تسجيل دخولك الحقيقي — لا نعرض تسجيل دخول Google مزيفاً أبداً.",
                ])} /></div>
            </div>
          )}
          {!appleLoginConfigured() && (
            <div className="border-t border-[var(--border)] pt-4">
              <p className="text-center text-[13.5px] font-semibold text-[var(--dim)]">
                {pick(lang, ["Apple account login — at public launch", "Apple account login — public launch par", "ایپل اکاؤنٹ لاگ ان — عوامی لانچ پر", "تسجيل الدخول بحساب Apple — عند الإطلاق العام"])}
              </p>
              <div role="status"><StructuredText force className="mt-2 text-center text-[13.5px] leading-relaxed text-[var(--dim)]" text={pick(lang, [
                  "Sign in with Apple is code-ready and goes live after the owner enrols in the Apple Developer Program and verifies this website's domain with Apple. Until then, the email account above is your real login — we never show a fake Apple login. iPhone install already works: Safari Share → Add to Home Screen.",
                  "Sign in with Apple code-ready hai aur owner ke Apple Developer Program enrolment aur is website ki domain Apple se verify honay ke baad live hoga. Tab tak upar wala email account hi aap ka asal login hai — hum fake Apple login kabhi nahi dikhate. iPhone install abhi chalta hai: Safari Share → Add to Home Screen.",
                  "سائن ان ود ایپل کوڈ کے لحاظ سے تیار ہے اور مالک کے ایپل ڈویلپر پروگرام اندراج اور اس ویب سائٹ کی ڈومین ایپل سے تصدیق کے بعد لائیو ہوگا۔ تب تک اوپر والا ای میل اکاؤنٹ ہی آپ کا اصل لاگ ان ہے — ہم جعلی ایپل لاگ ان کبھی نہیں دکھاتے۔ آئی فون انسٹال ابھی چلتا ہے: Safari Share → Add to Home Screen۔",
                  "تسجيل الدخول عبر Apple جاهز في الكود ويبدأ بعد انضمام المالك إلى برنامج مطوري Apple وتوثيق نطاق هذا الموقع لدى Apple. حتى ذلك الحين، حساب البريد أعلاه هو تسجيل دخولك الحقيقي — لا نعرض تسجيل دخول Apple مزيفاً أبداً. تثبيت iPhone يعمل الآن: Safari مشاركة ← إضافة إلى الشاشة الرئيسية.",
                ])} /></div>
            </div>
          )}
          {status.isPending && (
            <p role="status" className="text-center text-sm font-semibold text-[var(--dim)]">
              {pick(lang, ["Checking login…", "Login check ho raha hai…", "لاگ ان چیک ہو رہا ہے…", "جارٍ التحقق من تسجيل الدخول…"])}
            </p>
          )}
        </div>
      )}

      <button type="button" onClick={props.onBack}
        className="mt-4 flex min-h-12 w-full items-center justify-center rounded-2xl px-5 py-2.5 font-bold text-[var(--dim)]">
        {pick(lang, ["Back to my answers", "Mere jawabon par wapas", "میرے جوابوں پر واپس", "العودة إلى إجاباتي"])}
      </button>
    </section>
  );
}
