// Mid-flow login (owner rule 27 Dec 2026): the user starts the steps
// freely — home country, purpose, destination, eligibility answers —
// and login becomes compulsory only in the middle, before the
// Guide/result/save. Never a login wall on the first screen, and no
// "no login needed" wording anywhere. Answers are preserved across
// login and the user returns to the exact Guide they were heading to;
// their details + interest are saved to the database on login.
//
// Honest states: Google sign-in is live only when the owner's Google
// developer app is configured (auth-config.ts). Until then, where the
// hosting environment already has a signed-in account (Muse), that
// real account logs the user in now; on the static public copy the
// screen says plainly that Google login starts at public launch and
// never fakes a signed-in user.

import { useEffect, useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { BadgeCheck, BellRing, BookmarkCheck, ShieldCheck } from "lucide-react";
import { api, getSessionToken } from "./api";
import { googleLoginConfigured, GOOGLE_CLIENT_ID } from "./auth-config";
import { pick, type Lang } from "./i18n";
import { GoogleMark, setToken, useLoginState } from "./privacy";
import { EmailAuthForm } from "./email-auth";
import { isStaticHost } from "./local-api";

declare global {
  interface Window {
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
  onBack: () => void;
}) {
  const { lang } = props;
  const queryClient = useQueryClient();
  const status = useLoginState();
  const [consent, setConsent] = useState(false);
  const [showGoogleNote, setShowGoogleNote] = useState(false);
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
  const busy = platformLogin.isPending || googleLogin.isPending;

  return (
    <section className="mx-auto mt-5 w-full max-w-xl rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-sm sm:p-7"
      aria-label={pick(lang, ["Login to see your Guide", "Apna Guide dekhne ke liye login karein", "اپنا گائیڈ دیکھنے کے لیے لاگ ان کریں", "سجّل الدخول لرؤية دليلك"])}>
      <p className="flex items-center gap-2 text-[13px] font-extrabold uppercase tracking-wide text-[var(--teal)]">
        <BadgeCheck size={17} aria-hidden />
        {pick(lang, ["Your answers are saved", "Aap ke jawab save hain", "آپ کے جواب محفوظ ہیں", "إجاباتك محفوظة"])}
        {props.summary ? <span className="normal-case tracking-normal text-[var(--dim)]">· {props.summary}</span> : null}
      </p>
      <h2 data-page-heading tabIndex={-1} className="mt-2 text-[26px] font-extrabold leading-tight outline-none">
        {pick(lang, ["One login — and your Guide is ready", "Bas ek login — aur aap ka Guide tayyar", "بس ایک لاگ ان — اور آپ کا گائیڈ تیار", "تسجيل دخول واحد — ودليلك جاهز"])}
      </h2>
      <p className="mt-2 text-[15px] leading-relaxed text-[var(--dim)]">
        {pick(lang, [
          "You have done the hard part. Login now so your result, details and interest are saved in your account — then your Guide opens right where you left off, with the same answers.",
          "Mushkil hissa ho gaya. Ab login karein taake aap ka result, details aur interest aap ke account mein save ho jayein — phir aap ka Guide wahin se khulay ga jahan aap thay, unhi jawabon ke saath.",
          "مشکل حصہ ہو گیا۔ اب لاگ ان کریں تاکہ آپ کا نتیجہ، تفصیلات اور دلچسپی آپ کے اکاؤنٹ میں محفوظ ہو جائیں — پھر آپ کا گائیڈ وہیں سے کھلے گا جہاں آپ تھے، انہی جوابوں کے ساتھ۔",
          "لقد أنجزت الجزء الصعب. سجّل الدخول الآن لحفظ نتيجتك وتفاصيلك واهتمامك في حسابك — ثم يُفتح دليلك من حيث توقفت، بنفس الإجابات.",
        ])}
      </p>

      <ul className="mt-4 space-y-2.5 text-[15px] font-medium leading-relaxed">
        <li className="flex items-start gap-2.5">
          <BookmarkCheck size={19} aria-hidden className="mt-0.5 shrink-0 text-[var(--teal)]" />
          {pick(lang, ["Your Guide, saved options and checklist stay in your account on every device.", "Aap ka Guide, saved options aur checklist har device par aap ke account mein rahenge.", "آپ کا گائیڈ، محفوظ آپشنز اور چیک لسٹ ہر ڈیوائس پر آپ کے اکاؤنٹ میں رہیں گے۔", "يبقى دليلك وخياراتك المحفوظة وقائمتك في حسابك على كل جهاز."])}
        </li>
        <li className="flex items-start gap-2.5">
          <BellRing size={19} aria-hidden className="mt-0.5 shrink-0 text-[var(--teal)]" />
          {pick(lang, ["Deadline alerts for your interest group, so a last date never passes quietly.", "Aap ke interest group ki deadline alerts, taake koi last date chupke se na guzar jaye.", "آپ کے دلچسپی گروپ کی ڈیڈ لائن الرٹس، تاکہ کوئی آخری تاریخ خاموشی سے نہ گزر جائے۔", "تنبيهات المواعيد النهائية لمجموعة اهتمامك، حتى لا يمر أي موعد أخير بصمت."])}
        </li>
        <li className="flex items-start gap-2.5">
          <ShieldCheck size={19} aria-hidden className="mt-0.5 shrink-0 text-[var(--teal)]" />
          {pick(lang, ["Only you see your data. Your Viyora password is only for this sign-in form — we never ask for passport, bank details, Gmail password or OTP.", "Aap ka data sirf aap dekhte hain. Aap ka Viyora password sirf is sign-in form ke liye hai — hum passport, bank details, Gmail password ya OTP kabhi nahi mangte.", "آپ کا ڈیٹا صرف آپ دیکھتے ہیں۔ آپ کا ویورا پاس ورڈ صرف اس سائن ان فارم کے لیے ہے — ہم پاسپورٹ، بینک تفصیلات، جی میل پاس ورڈ یا او ٹی پی کبھی نہیں مانگتے۔", "بياناتك تراها أنت فقط. كلمة مرور Viyora لهذا النموذج فقط — لا نطلب الجواز أو تفاصيل البنك أو كلمة مرور Gmail أو رمز التحقق أبداً."])}
        </li>
      </ul>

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
            {pick(lang, ["Continue to my Guide", "Mere Guide par jayein", "میرے گائیڈ پر جائیں", "المتابعة إلى دليلي"])}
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
          <EmailAuthForm lang={lang} deviceOnly={isStaticHost()} onLoggedIn={finishLogin} />
          {!googleLoginConfigured() && (
            <div className="border-t border-[var(--border)] pt-4">
              <button type="button" onClick={() => setShowGoogleNote((v) => !v)} aria-expanded={showGoogleNote}
                className="flex min-h-[52px] w-full items-center justify-center gap-2.5 rounded-2xl border border-[var(--border-strong)] bg-white px-5 py-3 text-[15px] font-bold text-[#1f1f1f] shadow-sm">
                <GoogleMark /> Continue with Google
                <span className="rounded-full bg-[var(--surface2)] px-2 py-0.5 text-[12px] font-extrabold text-[var(--dim)]">
                  {pick(lang, ["at public launch", "public launch par", "عوامی لانچ پر", "عند الإطلاق العام"])}
                </span>
              </button>
              <p role="status" className="mt-2.5 text-center text-[13.5px] leading-relaxed text-[var(--dim)]">
                {pick(lang, [
                  "Google login goes live at public launch, after the owner's Google setup on this website's domain. Until then, the email account above is your real login — we never show a fake Google login.",
                  "Google login public launch par live hoga, owner ki Google setting ke baad is website ki domain par. Tab tak upar wala email account hi aap ka asal login hai — hum fake Google login kabhi nahi dikhate.",
                  "گوگل لاگ ان عوامی لانچ پر لائیو ہوگا، مالک کی گوگل سیٹنگ کے بعد اس ویب سائٹ کی ڈومین پر۔ تب تک اوپر والا ای میل اکاؤنٹ ہی آپ کا اصل لاگ ان ہے — ہم جعلی گوگل لاگ ان کبھی نہیں دکھاتے۔",
                  "يبدأ تسجيل الدخول عبر Google عند الإطلاق العام، بعد إعداد المالك على نطاق هذا الموقع. حتى ذلك الحين، حساب البريد أعلاه هو تسجيل دخولك الحقيقي — لا نعرض تسجيل دخول Google مزيفاً أبداً.",
                ])}
              </p>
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
