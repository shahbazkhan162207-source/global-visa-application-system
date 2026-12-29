// Email + password account form — the working sign-in today.
//
// Owner rule (29 Dec 2026): login is optional — this form is only
// for users who want updates + account-saved data. Google login goes live at public launch
// (owner's Google developer app + domain); until then this real
// email account is how login actually works end-to-end: account +
// session in the database, reload persistence, sign-out, and the
// user's details + interest saved on login. On the static GitHub
// Pages copy the same form creates a device-only account (labelled
// in the UI) because that copy has no server database.

import { useState, type FormEvent } from "react";
import { useMutation } from "@tanstack/react-query";
import { KeyRound, LogIn, UserPlus } from "lucide-react";
import { api } from "./api";
import { pick, type Lang } from "./i18n";
import { actionFields } from "@hatch/space-sdk/fields" with { type: "macro" };
import type { Actions } from "../../server/src/actions";
import { StructuredText } from "./structured-text";

const FIELDS = actionFields<typeof Actions>();
const inputCls =
  "w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-3 text-base outline-none focus:border-[#1d4ed8]";
const labelCls = "block text-[14.5px] font-bold";

export function EmailAuthForm(props: {
  lang: Lang;
  /** True on the static copy: account stays only on this device. */
  deviceOnly?: boolean;
  /** Called with the real session token after create/sign-in. */
  onLoggedIn: (token: string) => void;
}) {
  const { lang } = props;
  const [mode, setMode] = useState<"create" | "signin" | "recover">("create");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [recoveryKey, setRecoveryKey] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  /* After creating an account (or resetting with the recovery key)
     the one-time recovery key must be shown and acknowledged before
     continuing — it is the only password-reset path until the email
     provider is connected at launch. */
  const [pending, setPending] = useState<{ token: string; recoveryKey: string } | null>(null);

  const fail = (e: unknown) =>
    setError(e instanceof Error ? e.message
      : pick(lang, ["Login could not complete. Please try again.", "Login nahi ho saka. Dobara koshish karein.", "لاگ ان مکمل نہیں ہو سکا۔ دوبارہ کوشش کریں۔", "تعذر إكمال تسجيل الدخول. حاول مرة أخرى."]));

  const create = useMutation({
    mutationFn: () => api.createEmailAccount({ email: email.trim(), password, displayName: name.trim() }),
    onSuccess: (res) => setPending({ token: res.token, recoveryKey: res.recoveryKey }),
    onError: fail,
  });
  const signIn = useMutation({
    mutationFn: () => api.loginWithEmail({ email: email.trim(), password }),
    onSuccess: (res) => props.onLoggedIn(res.token),
    onError: fail,
  });
  const recover = useMutation({
    mutationFn: () => api.resetEmailPasswordWithRecoveryKey({
      email: email.trim(), recoveryKey: recoveryKey.trim(), newPassword,
    }),
    onSuccess: (res) => {
      setNotice(pick(lang, [
        "Password changed. Your new recovery key is below — save it, then sign in with your new password.",
        "Password badal gaya. Aap ki nayi recovery key neeche hai — save karein, phir naye password se sign in karein.",
        "پاس ورڈ بدل گیا۔ آپ کی نئی ریکوری کی نیچے ہے — محفوظ کریں، پھر نئے پاس ورڈ سے سائن ان کریں۔",
        "تم تغيير كلمة المرور. مفتاح الاسترداد الجديد بالأسفل — احفظه ثم سجّل الدخول بكلمة المرور الجديدة.",
      ]));
      setPending({ token: "", recoveryKey: res.recoveryKey });
    },
    onError: fail,
  });
  const busy = create.isPending || signIn.isPending || recover.isPending;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setError("");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError(pick(lang, ["Please write a correct email address.", "Sahi email address likhein.", "درست ای میل ایڈریس لکھیں۔", "اكتب عنوان بريد إلكتروني صحيحاً."]));
      return;
    }
    if (mode === "create" || mode === "recover") {
      const pw = mode === "create" ? password : newPassword;
      if (pw.length < 8 || !/[A-Za-z]/.test(pw) || !/\d/.test(pw)) {
        setError(pick(lang, [
          "Password must be at least 8 characters, with a letter and a number.",
          "Password kam az kam 8 characters ka ho, us mein harf aur number dono hon.",
          "پاس ورڈ کم از کم 8 حروف کا ہو، اس میں حرف اور نمبر دونوں ہوں۔",
          "يجب أن تكون كلمة المرور 8 أحرف على الأقل، وفيها حرف ورقم.",
        ]));
        return;
      }
    }
    if (mode === "create") create.mutate();
    else if (mode === "signin") signIn.mutate();
    else recover.mutate();
  };

  if (pending) {
    return (
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface2)] p-4">
        <h3 className="flex items-center gap-2 text-[17px] font-extrabold">
          <KeyRound size={19} aria-hidden className="text-[var(--teal)]" />
          {pick(lang, ["Save your recovery key", "Apni recovery key save karein", "اپنی ریکوری کی محفوظ کریں", "احفظ مفتاح الاسترداد"])}
        </h3>
        {notice && <p role="status" className="mt-2 text-[14.5px] leading-relaxed">{notice}</p>}
        <p className="mt-2 text-[14.5px] leading-relaxed text-[var(--dim)]">
          {pick(lang, [
            "If you forget your password, this key is the only way back into your account. Write it down or screenshot it now — it is shown only this once, and we cannot see it.",
            "Agar password bhool jayein to yehi key account mein wapas jane ka wahid rasta hai. Abhi likh lein ya screenshot le lein — ye sirf ek dafa dikhti hai, aur hum isay nahi dekh sakte.",
            "اگر پاس ورڈ بھول جائیں تو یہی کی اکاؤنٹ میں واپس جانے کا واحد راستہ ہے۔ ابھی لکھ لیں یا اسکرین شاٹ لے لیں — یہ صرف ایک دفعہ دکھتی ہے، اور ہم اسے نہیں دیکھ سکتے۔",
            "إذا نسيت كلمة المرور، فهذا المفتاح هو الطريق الوحيد للعودة إلى حسابك. اكتبه أو التقط صورة الآن — يظهر مرة واحدة فقط، ولا يمكننا رؤيته.",
          ])}
        </p>
        <p className="mt-3 select-all rounded-xl bg-[var(--surface)] px-4 py-3 text-center font-mono text-[18px] font-extrabold tracking-wider">
          {pending.recoveryKey}
        </p>
        <button type="button"
          onClick={() => {
            const token = pending.token;
            setPending(null);
            setNotice("");
            if (token) props.onLoggedIn(token);
            else setMode("signin");
          }}
          className="mt-3 flex min-h-[54px] w-full items-center justify-center rounded-2xl bg-[#15803d] px-5 py-3 text-[16px] font-extrabold text-white">
          {pending.token
            ? pick(lang, ["I saved my recovery key — continue", "Recovery key save kar li — aage barhein", "ریکوری کی محفوظ کر لی — آگے بڑھیں", "حفظت مفتاح الاسترداد — متابعة"])
            : pick(lang, ["I saved my recovery key — sign in", "Recovery key save kar li — sign in karein", "ریکوری کی محفوظ کر لی — سائن ان کریں", "حفظت مفتاح الاسترداد — تسجيل الدخول"])}
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate aria-label={pick(lang, [
      "Create account or sign in with email", "Email se account banayein ya sign in karein",
      "ای میل سے اکاؤنٹ بنائیں یا سائن ان کریں", "إنشاء حساب أو تسجيل الدخول بالبريد",
    ])}>
      <div className="grid grid-cols-2 gap-2" role="tablist" aria-label={pick(lang, ["Account", "Account", "اکاؤنٹ", "الحساب"])}>
        <button type="button" role="tab" aria-selected={mode === "create"}
          onClick={() => { setMode("create"); setError(""); }}
          className={`flex min-h-12 items-center justify-center gap-2 rounded-xl px-3 py-2.5 font-extrabold ${mode === "create" ? "bg-[#1d4ed8] text-white" : "border border-[var(--border)]"}`}>
          <UserPlus size={18} aria-hidden />
          {pick(lang, ["Create account", "Account banayein", "اکاؤنٹ بنائیں", "إنشاء حساب"])}
        </button>
        <button type="button" role="tab" aria-selected={mode === "signin"}
          onClick={() => { setMode("signin"); setError(""); }}
          className={`flex min-h-12 items-center justify-center gap-2 rounded-xl px-3 py-2.5 font-extrabold ${mode === "signin" ? "bg-[#1d4ed8] text-white" : "border border-[var(--border)]"}`}>
          <LogIn size={18} aria-hidden />
          {pick(lang, ["Sign in", "Sign in", "سائن ان", "تسجيل الدخول"])}
        </button>
      </div>

      <div className="mt-4 space-y-3.5">
        {mode === "create" && (
          <div>
            <label htmlFor="viyora-name" className={labelCls}>
              {pick(lang, ["Your name (optional)", "Aap ka naam (optional)", "آپ کا نام (اختیاری)", "اسمك (اختياري)"])}
            </label>
            <input id="viyora-name" {...FIELDS.createEmailAccount.displayName}
              autoComplete="name" value={name} onChange={(e) => setName(e.target.value)}
              className={`${inputCls} mt-1.5`} />
          </div>
        )}
        <div>
          <label htmlFor="viyora-email" className={labelCls}>
            {pick(lang, ["Email address", "Email address", "ای میل ایڈریس", "عنوان البريد الإلكتروني"])}
          </label>
          <input id="viyora-email" {...FIELDS.createEmailAccount.email}
            autoComplete="email" inputMode="email" dir="ltr"
            value={email} onChange={(e) => setEmail(e.target.value)}
            className={`${inputCls} mt-1.5`} />
        </div>
        {mode !== "recover" ? (
          <div>
            <label htmlFor="viyora-password" className={labelCls}>
              {pick(lang, ["Password", "Password", "پاس ورڈ", "كلمة المرور"])}
            </label>
            <input id="viyora-password" {...FIELDS.createEmailAccount.password} type="password"
              autoComplete={mode === "create" ? "new-password" : "current-password"}
              value={password} onChange={(e) => setPassword(e.target.value)}
              className={`${inputCls} mt-1.5`} />
            {mode === "create" && (
              <p className="mt-1.5 text-[13.5px] text-[var(--dim)]">
                {pick(lang, [
                  "At least 8 characters, with a letter and a number. This is your Viyora password — never use your Gmail password here.",
                  "Kam az kam 8 characters, harf aur number ke saath. Yeh aap ka Viyora password hai — yahan apna Gmail password kabhi na likhein.",
                  "کم از کم 8 حروف، حرف اور نمبر کے ساتھ۔ یہ آپ کا ویورا پاس ورڈ ہے — یہاں اپنا جی میل پاس ورڈ کبھی نہ لکھیں۔",
                  "8 أحرف على الأقل، مع حرف ورقم. هذه كلمة مرور Viyora — لا تستخدم كلمة مرور Gmail هنا أبداً.",
                ])}
              </p>
            )}
          </div>
        ) : (
          <>
            <div>
              <label htmlFor="viyora-recovery" className={labelCls}>
                {pick(lang, ["Recovery key", "Recovery key", "ریکوری کی", "مفتاح الاسترداد"])}
              </label>
              <input id="viyora-recovery" {...FIELDS.resetEmailPasswordWithRecoveryKey.recoveryKey}
                autoComplete="off" dir="ltr" value={recoveryKey}
                onChange={(e) => setRecoveryKey(e.target.value)}
                className={`${inputCls} mt-1.5 font-mono`} />
            </div>
            <div>
              <label htmlFor="viyora-new-password" className={labelCls}>
                {pick(lang, ["New password", "Naya password", "نیا پاس ورڈ", "كلمة المرور الجديدة"])}
              </label>
              <input id="viyora-new-password" {...FIELDS.resetEmailPasswordWithRecoveryKey.newPassword} type="password"
                autoComplete="new-password" value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className={`${inputCls} mt-1.5`} />
            </div>
          </>
        )}
      </div>

      {error && (
        <p role="alert" className="mt-3 rounded-2xl bg-[#b91c1c]/10 p-3.5 text-[14.5px] font-semibold leading-relaxed text-[var(--red)]">{error}</p>
      )}

      <button type="submit" disabled={busy}
        className="mt-4 flex min-h-[56px] w-full items-center justify-center rounded-2xl bg-[#15803d] px-5 py-3 text-[17px] font-extrabold text-white disabled:opacity-50">
        {busy
          ? pick(lang, ["Please wait…", "Thora intezar karein…", "تھوڑا انتظار کریں…", "يرجى الانتظار…"])
          : mode === "create"
            ? pick(lang, ["Create my account — see my Guide", "Mera account banayein — Guide dekhein", "میرا اکاؤنٹ بنائیں — گائیڈ دیکھیں", "إنشاء حسابي — رؤية دليلي"])
            : mode === "signin"
              ? pick(lang, ["Sign in — see my Guide", "Sign in — Guide dekhein", "سائن ان — گائیڈ دیکھیں", "تسجيل الدخول — رؤية دليلي"])
              : pick(lang, ["Set new password", "Naya password set karein", "نیا پاس ورڈ سیٹ کریں", "تعيين كلمة المرور الجديدة"])}
      </button>

      {props.deviceOnly && (
        <p className="mt-2.5 text-center text-[13.5px] leading-relaxed text-[var(--dim)]">
          {pick(lang, [
            "On this copy your account and saved data stay only in this browser on this device.",
            "Is copy par aap ka account aur saved data sirf is browser, is device par rehta hai.",
            "اس کاپی پر آپ کا اکاؤنٹ اور محفوظ ڈیٹا صرف اس براؤزر، اس ڈیوائس پر رہتا ہے۔",
            "في هذه النسخة يبقى حسابك وبياناتك في هذا المتصفح على هذا الجهاز فقط.",
          ])}
        </p>
      )}

      {mode === "signin" && (
        <button type="button" onClick={() => { setMode("recover"); setError(""); }}
          className="mt-2 flex min-h-11 w-full items-center justify-center px-4 py-2 font-bold text-[var(--dim)]">
          {pick(lang, ["Forgot password? Use your recovery key", "Password bhool gaye? Recovery key istemal karein", "پاس ورڈ بھول گئے؟ ریکوری کی استعمال کریں", "نسيت كلمة المرور؟ استخدم مفتاح الاسترداد"])}
        </button>
      )}
      {mode === "recover" && (
        <StructuredText force className="mt-2 rounded-xl bg-[var(--surface2)] p-3 text-[13.5px] leading-relaxed text-[var(--dim)]" text={pick(lang, [
            "Lost your recovery key too? For your safety nobody can reset this account without it — not even us. Create a new account with the same email below (Create account); your old saved Guide stays locked in the old account, and the new account starts fresh. Never pay anyone who promises to recover it.",
            "Recovery key bhi kho gayi? Aap ki hifazat ke liye is ke baghair koi account reset nahi kar sakta — hum bhi nahi. Neeche isi email se naya account banayein (Create account); purana saved Guide purane account mein band rahega, naya account fresh shuru hoga. Jo recover karne ka wada kare use paisay kabhi na dein.",
            "ریکوری کی بھی کھو گئی؟ آپ کی حفاظت کے لیے اس کے بغیر کوئی اکاؤنٹ ری سیٹ نہیں کر سکتا — ہم بھی نہیں۔ نیچے اسی ای میل سے نیا اکاؤنٹ بنائیں؛ پرانا محفوظ گائیڈ پرانے اکاؤنٹ میں بند رہے گا۔ جو بحالی کا وعدہ کرے اسے پیسے کبھی نہ دیں۔",
            "فقدت مفتاح الاسترداد أيضاً؟ لحمايتك لا يمكن لأحد إعادة تعيين الحساب بدونه — ولا نحن. أنشئ حساباً جديداً بنفس البريد أدناه؛ يبقى دليلك القديم مقفلاً في الحساب القديم. لا تدفع أبداً لمن يعد بالاسترداد.",
          ])} />
      )}
      {mode === "recover" && (
        <button type="button" onClick={() => { setMode("signin"); setError(""); }}
          className="mt-2 flex min-h-11 w-full items-center justify-center px-4 py-2 font-bold text-[var(--dim)]">
          {pick(lang, ["Back to sign in", "Sign in par wapas", "سائن ان پر واپس", "العودة إلى تسجيل الدخول"])}
        </button>
      )}
    </form>
  );
}
