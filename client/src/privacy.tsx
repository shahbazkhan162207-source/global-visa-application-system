import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import {
BadgeCheck, Download, KeyRound, Link2, Lock, LogOut, Mail, MonitorSmartphone,
ShieldCheck, ShieldX, Smartphone, Trash2, TriangleAlert, UserRound, X,
} from "lucide-react";
import { api, type ApiResponse } from "./api";
import { actionFields } from "@hatch/space-sdk/fields" with { type: "macro" };
import type { Actions } from "../../server/src/actions";
import { downloadBlob, encryptVault, encryptVaultWithKey, makeVaultRecoveryKey, unlockVault } from "./file-tools";
import { localizeError, type Lang } from "./i18n";
const FIELDS = actionFields<typeof Actions>();

type LFn = (en: string, ur: string) => string;
type Dashboard = ApiResponse<typeof api, "getDashboard">;
const card = "rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-sm sm:p-6";
const inputCls = "w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-3 text-base outline-none focus:border-[#a67c1f]";
const btnGold = "rounded-2xl bg-[#0c3d4f] px-5 py-3.5 font-bold text-white disabled:opacity-50 dark:bg-[#a67c1f] dark:text-[#0c3d4f]";
const btnGhost = "rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3 font-bold disabled:opacity-50";
const TOKEN_KEY = "visa-session-token";
export const getToken = () => { try { return localStorage.getItem(TOKEN_KEY) ?? ""; } catch { return ""; } };
export const setToken = (t: string) => { try { t ? localStorage.setItem(TOKEN_KEY, t) : localStorage.removeItem(TOKEN_KEY); } catch { /* private mode */ } };

export function formatCnic(v: string): string {
  const d = v.replace(/\D/g, "").slice(0, 13);
  if (d.length <= 5) return d;
  if (d.length <= 12) return `${d.slice(0, 5)}-${d.slice(5)}`;
  return `${d.slice(0, 5)}-${d.slice(5, 12)}-${d.slice(12)}`;
}
function passwordStrength(pw: string): number {
  let s = 0;
  if (pw.length >= 8) s++;
  if (pw.length >= 12) s++;
  if (/[A-Za-z]/.test(pw) && /\d/.test(pw)) s++;
  if (/[^A-Za-z0-9]/.test(pw)) s++;
  return s;
}
function GoogleMark() {
  return (
    <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden>
      <path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 8 3l5.7-5.7C34.3 6.1 29.3 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.6-.4-3.9z"/>
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 8 3l5.7-5.7C34.3 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/>
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/>
      <path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C36.9 39.2 44 34 44 24c0-1.3-.1-2.6-.4-3.9z"/>
    </svg>
  );
}

/* ---------------- Account: Google primary, CNIC secondary ---------------- */
export function AccountPanel(props: { L: LFn; lang: Lang; invalidate: () => void; gate?: boolean; onAuthed?: () => void }) {
  const { L } = props;
  const [mode, setMode] = useState<"login" | "signup" | "forgot">("login");
  const [cnic, setCnic] = useState("");
  const [password, setPassword] = useState("");
  const [mobile, setMobile] = useState("");
  const [email, setEmail] = useState("");
  const [recoveryKeyInput, setRecoveryKeyInput] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [code, setCode] = useState("");
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");
  const [savedRecoveryKey, setSavedRecoveryKey] = useState("");
  const [googleInfo, setGoogleInfo] = useState(false);
  const [token, setTokenState] = useState(getToken());

  const status = useQuery({
    queryKey: ["account-status", token],
    queryFn: () => api.getAccountStatus({ token: token || undefined }),
  });
  const st = status.data;
  const refresh = () => { void status.refetch(); props.invalidate(); };
  const fail = (e: unknown) => setError(e instanceof Error ? localizeError(e.message, props.lang) : L("Something went wrong. Please try again.", "Kuch ghalat ho gaya — dobara koshish karein."));
  const authed = (t: string) => { setToken(t); setTokenState(t); props.onAuthed?.(); refresh(); };

  const signup = useMutation({
    mutationFn: () => api.createAccount({ cnic, password, mobile }),
    onSuccess: (r) => { setSavedRecoveryKey(r.recoveryKey); setMsg(L("Account created ✓ Please save the recovery key below now. It will not be shown again.", "Account ban gaya ✓ Neeche wali recovery key abhi save kar lein — yeh dobara nahi dikhegi.")); authed(r.token); },
    onError: fail,
  });
  const login = useMutation({
    mutationFn: () => api.login({ cnic, password }),
    onSuccess: (r) => { setMsg(L("You are logged in ✓", "Login ho gaya ✓")); authed(r.token); },
    onError: fail,
  });
  const logout = useMutation({
    mutationFn: () => api.logout({ token }),
    onSuccess: () => { setToken(""); setTokenState(""); setMsg(L("You have signed out.", "Sign out ho gaya.")); refresh(); },
    onError: fail,
  });
  const signOutAll = useMutation({
    mutationFn: () => api.signOutEverywhere({ token }),
    onSuccess: () => { setToken(""); setTokenState(""); setMsg(L("You have signed out on every device.", "Har device se sign out ho gaya.")); refresh(); },
    onError: fail,
  });
  const linkGmail = useMutation({
    mutationFn: () => api.linkGmail({ token, email }),
    onSuccess: () => { setMsg(L("Your Gmail link is saved. Google verification will work when this website is live on its own domain with Google login set up. Until then, it is unverified. We never write a fake verified.", "Gmail link save ho gaya. Google se verify tab hoga jab website apni domain par Google login setup ke saath live hogi — tab tak yeh unverified hai, hum jhoota verified nahi likhte.")); refresh(); },
    onError: fail,
  });
  const unlinkGmail = useMutation({
    mutationFn: () => api.unlinkGmail({ token }), onSuccess: refresh, onError: fail,
  });
  const mobileRecovery = useMutation({
    mutationFn: () => api.requestMobileRecovery({ cnic, mobile }),
    onSuccess: (r) => setMsg(L(`CNIC and mobile matched (${r.mobileMasked}). Honest note: live SMS is not connected yet (it needs an SMS provider account), so no code was sent. For now, reset your password with your recovery key below.`, `CNIC + mobile match ho gaya (${r.mobileMasked}). Sachhi baat: live SMS abhi connected nahi hai (SMS provider account chahiye), is liye code bheja NAHI gaya. Abhi password recovery key se reset karein — neeche wala option.`)),
    onError: fail,
  });
  const emailRecovery = useMutation({
    mutationFn: () => api.requestEmailRecovery({ email }),
    onSuccess: (r) => setMsg(L(`Gmail matched (${r.gmailMasked}). Honest note: live email/Google recovery is not connected yet (it needs Google app setup), so no link was sent. For now, reset with your recovery key.`, `Gmail match ho gaya (${r.gmailMasked}). Sachhi baat: live email/Google recovery abhi connected nahi hai (Google app setup chahiye), is liye link bheja NAHI gaya. Abhi recovery key se reset karein.`)),
    onError: fail,
  });
  const resetByKey = useMutation({
    mutationFn: () => api.resetPasswordWithRecoveryKey({ cnic, recoveryKey: recoveryKeyInput, newPassword }),
    onSuccess: (r) => { setSavedRecoveryKey(r.recoveryKey); setMsg(L("Password reset ✓ Please save your new recovery key, then log in.", "Password reset ho gaya ✓ Nayi recovery key save kar lein, phir login karein.")); setMode("login"); refresh(); },
    onError: fail,
  });
  const resetByCode = useMutation({
    mutationFn: () => api.resetPasswordWithCode({ cnic, code, newPassword }),
    onSuccess: () => { setMsg(L("Password reset ✓ Please log in now.", "Password reset ho gaya ✓ Ab login karein.")); setMode("login"); refresh(); },
    onError: fail,
  });
  const sessions = useQuery({
    queryKey: ["sessions", token], enabled: !!st?.authenticated && !!token,
    queryFn: () => api.listSessions({ token }),
  });

  const strength = passwordStrength(password);
  const busy = signup.isPending || login.isPending;

  return (
    <section className={card} aria-label="Account login">
      <h2 className="flex items-center gap-2 text-xl font-extrabold">
        <UserRound className="text-[var(--gold)]" aria-hidden /> {L("My Account — Log in", "Mera Account — Login")}
      </h2>

      {st?.authenticated ? (
        <div className="mt-4 space-y-4">
          <div className="rounded-2xl bg-[#177245]/10 p-4">
            <p className="flex items-center gap-2 font-extrabold text-[var(--teal)]"><BadgeCheck aria-hidden /> {L("You are logged in", "Aap login hain")}</p>
            <p className="mt-1 text-sm">{L("CNIC", "CNIC")}: <strong>{st.cnicMasked}</strong> · {L("Mobile", "Mobile")}: <strong>{st.mobileMasked}</strong>
              {st.gmailMasked && <> · Gmail: <strong>{st.gmailMasked}</strong> {st.gmailVerified ? "✓" : L("(unverified)", "(unverified)")}</>}</p>
            <p className="mt-1 text-xs text-[var(--dim)]">{L("Your CNIC is always shown masked, never in full. Your session ends by itself after 12 hours.", "CNIC hamesha masked dikhta hai, poora kabhi nahi. Session 12 ghantay baad khud khatam ho jata hai.")}</p>
          </div>

          <div className="rounded-2xl border border-[var(--border)] p-4">
            <h3 className="flex items-center gap-2 font-bold"><Link2 size={18} aria-hidden /> {L("Link your Gmail (recommended)", "Gmail link karein (recommended)")}</h3>
            <p className="mt-1 text-sm text-[var(--dim)]">
              {L("Linking Gmail means one account will open with both Google and CNIC in future. Your profile, checklist and tracker stay the same. We never ask for your Gmail password. Google login always happens on Google's own official page.", "Gmail link karne se aindah ek hi account Google aur CNIC dono se khulega — profile, checklist aur tracker ek hi rahenge. Hum aap ka Gmail password kabhi nahi mangte; Google login hamesha Google ki apni official page par hota hai.")}
            </p>
            {st.gmailMasked ? (
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <span className="font-bold">{st.gmailMasked}</span>
                <button type="button" className={btnGhost} onClick={() => unlinkGmail.mutate()}>{L("Remove Gmail", "Gmail hatayein")}</button>
              </div>
            ) : (
              <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                <input aria-label="Gmail address to link" {...FIELDS.linkGmail.email} type="email" className={inputCls} value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@gmail.com" />
                <button type="button" className={`${btnGold} shrink-0`} disabled={!email.includes("@") || linkGmail.isPending} onClick={() => { setError(""); linkGmail.mutate(); }}>
                  {linkGmail.isPending ? L("Linking…", "Link ho raha hai…") : L("Link Gmail", "Gmail link karein")}
                </button>
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-[var(--border)] p-4">
            <h3 className="flex items-center gap-2 font-bold"><MonitorSmartphone size={18} aria-hidden /> {L("Signed-in sessions", "Signed-in sessions")}</h3>
            <ul className="mt-2 space-y-1.5 text-sm">
              {(sessions.data?.sessions ?? []).map((s) => (
                <li key={s.id} className="flex flex-wrap justify-between gap-2 rounded-xl bg-[var(--surface2)] px-3 py-2">
                  <span>{new Date(s.createdAt).toLocaleString()} {s.current && <strong className="text-[var(--teal)]">({L("this device", "yeh device")})</strong>}</span>
                  <span className="text-[var(--dim)]">{L("expires", "khatam")}: {new Date(s.expiresAt).toLocaleString()}</span>
                </li>
              ))}
              {sessions.isPending && <li className="text-[var(--dim)]">{L("Loading sessions…", "Sessions load ho rahe hain…")}</li>}
            </ul>
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" className={btnGhost} onClick={() => logout.mutate()}>
                <span className="flex items-center gap-1.5"><LogOut size={16} aria-hidden /> {L("Sign out", "Sign out")}</span>
              </button>
              <button type="button" className={`${btnGhost} text-[var(--red)]`} onClick={() => signOutAll.mutate()}>
                {L("Sign out everywhere", "Har jagah se sign out")}
              </button>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-[var(--dim)]">
              <strong className="text-[var(--text)]">{L("Two-step verification (advice): ", "Two-step verification (mashwara): ")}</strong>
              {L("Please turn on Google 2-Step Verification for your Gmail. Never use this account's password anywhere else. When live Google login is connected, Google's 2-step will be your second layer of protection.", "Apne Gmail par Google ki 2-Step Verification lazmi on rakhein, aur is account ka password kahin aur use na karein. Jab live Google login connect hoga to Google ki 2-step hi aap ki doosri hifazat hogi.")}
            </p>
          </div>
        </div>
      ) : (
        <div className="mt-4">
          {/* Google primary */}
          <button type="button" onClick={() => setGoogleInfo(true)} aria-label="Continue with Google"
            className="flex w-full items-center justify-center gap-3 rounded-2xl border-2 border-[var(--border)] bg-[var(--surface)] px-5 py-4 text-lg font-extrabold shadow-sm">
            <GoogleMark /> {L("Continue with Google", "Continue with Google")}
            <span className="rounded-full bg-[#177245]/15 px-2.5 py-1 text-xs font-extrabold text-[var(--teal)]">{L("RECOMMENDED", "RECOMMENDED")}</span>
          </button>
          <p className="mt-2 text-center text-sm leading-relaxed text-[var(--dim)]">
            {L("Google login is the easiest and safest option. There is no password to remember, and recovery is easy. We never ask for your Gmail password. Login always happens on Google's own official page.", "Google login sab se asaan aur mehfooz hai — password yaad rakhna nahi parta, recovery bhi asaan hoti hai. Hum aap ka Gmail password kabhi nahi mangte; login hamesha Google ki apni official page par hota hai.")}
          </p>
          {googleInfo && (
            <div className="mt-3 rounded-2xl bg-[#a67c1f]/10 p-4 text-sm leading-relaxed" role="status">
              <p className="font-extrabold">{L("Honest note — one setup step for Google login is still left", "Sachhi baat — Google login ka ek setup step baaki hai")}</p>
              <p className="mt-1">
                {L("Live Google sign-in needs a Google developer app (consent screen) set up on this website's own domain. The owner will do this with their Google account when the site goes public. Until then, we do not show a fake Google login. For now, create a CNIC account below and link your Gmail. When Google login goes live, the same account will also open with Google, and your data will stay the same.", "Live Google sign-in ke liye website ko apni domain par Google developer app (consent screen) setup chahiye, jo owner ke Google account se hoga jab site public hogi. Tab tak hum fake Google login nahi dikhatay. Abhi neeche CNIC account banayein aur apna Gmail link kar dein — jab Google login live hoga, wohi account Google se bhi khulega, data ek hi rahega.")}
              </p>
            </div>
          )}

          <div className="my-5 flex items-center gap-3" aria-hidden>
            <span className="h-px flex-1 bg-[var(--border)]" />
            <span className="text-sm font-bold text-[var(--dim)]">{L("or log in with CNIC", "ya CNIC se login karein")}</span>
            <span className="h-px flex-1 bg-[var(--border)]" />
          </div>

          <div className="grid grid-cols-3 gap-2" role="group" aria-label="Account mode">
            {([["login", L("Login", "Login")], ["signup", L("Create account", "Account banayein")], ["forgot", L("Forgot your password?", "Password bhool gaye?")]] as const).map(([m, label]) => (
              <button key={m} type="button" aria-pressed={mode === m} onClick={() => { setMode(m); setError(""); setMsg(""); }}
                className={`rounded-2xl border px-2 py-3 text-sm font-extrabold ${mode === m ? "border-[#a67c1f] bg-[#a67c1f]/15" : "border-[var(--border)]"}`}>{label}</button>
            ))}
          </div>

          <div className="mx-auto mt-4 max-w-md space-y-3">
            <label className="block">
              <span className="mb-1.5 block text-sm font-bold">{L("CNIC number (username only)", "CNIC number (sirf username hai)")}</span>
              <input aria-label="CNIC number" {...FIELDS.createAccount.cnic} inputMode="numeric" autoComplete="username" className={inputCls}
                value={cnic} onChange={(e) => setCnic(formatCnic(e.target.value))} placeholder="35202-1234567-1" />
              <span className="mt-1 block text-xs text-[var(--dim)]">
                {L("We do NOT check anything with NADRA. Your CNIC is only a login username. It is saved hashed (unreadable) and always shown masked.", "Hum NADRA se kuch check NAHI karte — CNIC sirf login username hai. Yeh hashed (unreadable) save hota hai aur hamesha masked dikhta hai.")}
              </span>
            </label>

            {mode !== "forgot" && (
              <label className="block">
                <span className="mb-1.5 block text-sm font-bold">{L("Password", "Password")}</span>
                <input aria-label="Password" {...FIELDS.createAccount.password} type="password" autoComplete={mode === "signup" ? "new-password" : "current-password"}
                  className={inputCls} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" />
                {mode === "signup" && password && (
                  <span className="mt-1.5 block">
                    <span className="flex gap-1" aria-label={`Password strength ${strength} of 4`}>
                      {[0, 1, 2, 3].map((i) => <span key={i} className={`h-2 flex-1 rounded-full ${i < strength ? (strength >= 3 ? "bg-[#177245]" : "bg-[#a67c1f]") : "bg-[var(--border)]"}`} />)}
                    </span>
                    <span className="mt-1 block text-xs text-[var(--dim)]">{L("At least 8 characters, with a letter and a number. A longer password is safer.", "Kam az kam 8 characters, letter + number lazmi. Lamba password zyada mehfooz hai.")}</span>
                  </span>
                )}
              </label>
            )}

            {mode === "signup" && (
              <label className="block">
                <span className="mb-1.5 flex items-center gap-1.5 text-sm font-bold"><Smartphone size={15} aria-hidden /> {L("Mobile number (for recovery)", "Mobile number (recovery ke liye)")}</span>
                <input aria-label="Mobile number" {...FIELDS.createAccount.mobile} inputMode="tel" autoComplete="tel" className={inputCls}
                  value={mobile} onChange={(e) => setMobile(e.target.value)} placeholder="0300-1234567" />
              </label>
            )}

            {mode === "forgot" && (
              <div className="space-y-4">
                <div className="rounded-2xl border border-[var(--border)] p-4">
                  <h3 className="font-bold">{L("Method 1 — Recovery key (works now)", "Tareeqa 1 — Recovery key (abhi kaam karta hai)")}</h3>
                  <label className="mt-3 block">
                    <span className="mb-1.5 flex items-center gap-1.5 text-sm font-bold"><KeyRound size={15} aria-hidden /> {L("Recovery key", "Recovery key")}</span>
                    <input aria-label="Recovery key" {...FIELDS.resetPasswordWithRecoveryKey.recoveryKey} className={inputCls} value={recoveryKeyInput} onChange={(e) => setRecoveryKeyInput(e.target.value.toUpperCase())} placeholder="XXXX-XXXX-XXXX-XXXX" />
                  </label>
                  <label className="mt-3 block">
                    <span className="mb-1.5 block text-sm font-bold">{L("New password", "Naya password")}</span>
                    <input aria-label="New password" {...FIELDS.resetPasswordWithRecoveryKey.newPassword} type="password" autoComplete="new-password" className={inputCls} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="••••••••" />
                  </label>
                  <button type="button" className={`${btnGold} mt-3 w-full`} disabled={resetByKey.isPending}
                    onClick={() => { setError(""); resetByKey.mutate(); }}>
                    {resetByKey.isPending ? L("Resetting…", "Reset ho raha hai…") : L("Reset password with recovery key", "Recovery key se password reset karein")}
                  </button>
                </div>
                <div className="rounded-2xl border border-[var(--border)] p-4">
                  <h3 className="font-bold">{L("Method 2 — Mobile code / Gmail link", "Tareeqa 2 — Mobile code / Gmail link")}</h3>
                  <p className="mt-1 text-sm text-[var(--dim)]">
                    {L("Live SMS and email recovery need a provider setup, which is still pending. So we never falsely say \"code sent\". You can verify your CNIC + mobile or Gmail to check that the account matches.", "Live SMS aur email recovery ke liye provider setup chahiye jo abhi baaki hai — is liye hum jhoota \"code bhej diya\" nahi kehte. CNIC + mobile ya Gmail verify karke dekh saktay hain ke account match hota hai.")}
                  </p>
                  <label className="mt-3 block">
                    <span className="mb-1.5 block text-sm font-bold">{L("Registered mobile", "Registered mobile")}</span>
                    <input aria-label="Registered mobile" {...FIELDS.requestMobileRecovery.mobile} inputMode="tel" className={inputCls} value={mobile} onChange={(e) => setMobile(e.target.value)} placeholder="0300-1234567" />
                  </label>
                  <button type="button" className={`${btnGhost} mt-2 w-full`} disabled={mobileRecovery.isPending}
                    onClick={() => { setError(""); mobileRecovery.mutate(); }}>
                    {L("Verify mobile (for the code)", "Mobile verify karein (code ke liye)")}
                  </button>
                  <label className="mt-3 block">
                    <span className="mb-1.5 flex items-center gap-1.5 text-sm font-bold"><Mail size={15} aria-hidden /> {L("Linked Gmail", "Linked Gmail")}</span>
                    <input aria-label="Linked Gmail" {...FIELDS.requestEmailRecovery.email} type="email" className={inputCls} value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@gmail.com" />
                  </label>
                  <button type="button" className={`${btnGhost} mt-2 w-full`} disabled={emailRecovery.isPending}
                    onClick={() => { setError(""); emailRecovery.mutate(); }}>
                    {L("Verify Gmail (for the recovery link)", "Gmail verify karein (recovery link ke liye)")}
                  </button>
                  <label className="mt-3 block">
                    <span className="mb-1.5 block text-sm font-bold">{L("Code (when live SMS is connected)", "Code (jab live SMS connect ho)")}</span>
                    <input aria-label="One-time code" {...FIELDS.resetPasswordWithCode.code} inputMode="numeric" className={inputCls} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))} placeholder="123456" />
                  </label>
                  <button type="button" className={`${btnGhost} mt-2 w-full`} disabled={resetByCode.isPending || code.length !== 6}
                    onClick={() => { setError(""); resetByCode.mutate(); }}>
                    {L("Reset password with code", "Code se password reset karein")}
                  </button>
                </div>
              </div>
            )}

            {mode !== "forgot" && (
              <button type="button" className={`${btnGold} w-full`} disabled={busy}
                onClick={() => { setError(""); setMsg(""); mode === "signup" ? signup.mutate() : login.mutate(); }}>
                {busy ? L("Please wait…", "Please wait…") : mode === "signup" ? L("Create account", "Account banayein") : L("Log in with CNIC", "CNIC se login karein")}
              </button>
            )}
            <p className="text-center text-xs leading-relaxed text-[var(--dim)]">
              {L("After 5 wrong attempts, the account locks for 15 minutes. Your password is saved hashed. We cannot read it either.", "5 ghalat koshishon par account 15 minute lock ho jata hai. Password hashed save hota hai — hum bhi nahi parh saktay.")}
            </p>
          </div>
        </div>
      )}

      {savedRecoveryKey && (
        <div className="mt-4 rounded-2xl border-2 border-[#a67c1f] bg-[#a67c1f]/10 p-4" role="alert">
          <p className="flex items-center gap-2 font-extrabold"><KeyRound aria-hidden /> {L("Your recovery key — save it now!", "Aap ki recovery key — abhi save kar lein!")}</p>
          <p className="mt-2 break-all rounded-xl bg-[var(--surface)] px-4 py-3 text-center text-xl font-extrabold tracking-widest">{savedRecoveryKey}</p>
          <p className="mt-2 text-sm leading-relaxed">
            {L("Write this key on paper and keep it in a safe place. If you forget your password, this key brings your account back. This key will not be shown again, and we cannot give it back to you.", "Yeh key kagaz par likh kar mehfooz jagah rakhein. Password bhool jayein to isi se account wapas milega. Yeh key dobara nahi dikhegi aur hum isay wapas nahi de saktay.")}
          </p>
          <button type="button" className={`${btnGhost} mt-3`} onClick={() => setSavedRecoveryKey("")}>
            {L("I have saved it ✓", "Save kar li hai ✓")}
          </button>
        </div>
      )}
      {msg && <p role="status" className="mt-4 rounded-2xl bg-[#177245]/10 p-3.5 font-semibold text-[var(--teal)]">{msg}</p>}
      {error && <p role="alert" className="mt-4 flex items-start gap-2 rounded-2xl bg-[#b3261e]/10 p-3.5 font-semibold text-[var(--red)]"><TriangleAlert size={18} className="mt-0.5 shrink-0" aria-hidden /><span>{error}</span></p>}
    </section>
  );
}

/* ---------------- Privacy & Security + Vault + Export/Delete ---------------- */
export function PrivacySection(props: { data: Dashboard | undefined; L: LFn; lang: Lang; invalidate: () => void }) {
  const { L } = props;
  const [pin, setPin] = useState("");
  const [vaultText, setVaultText] = useState<string | null>(null);
  const [, setVaultKey] = useState("");
  const [dataKeyB64, setDataKeyB64] = useState("");
  const [recoveryInput, setRecoveryInput] = useState("");
  const [showRecovery, setShowRecovery] = useState(false);
  const [newVaultKey, setNewVaultKey] = useState("");
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const hasVault = !!(props.data?.vaultCiphertext);

  const saveVault = useMutation({
    mutationFn: (ciphertext: string) => api.saveVault({ token: getToken() || undefined, ciphertext }),
    onSuccess: () => { setMsg(L("Your private notes are saved encrypted ✓ Only unreadable encrypted data went to the server.", "Private notes encrypted save ho gaye ✓ Server par sirf unreadable encrypted data gaya hai.")); props.invalidate(); },
    onError: (e) => setError(e instanceof Error ? localizeError(e.message, props.lang) : L("Could not save. Please try again.", "Save nahi hua.")),
  });
  const deleteAll = useMutation({
    mutationFn: () => api.deleteAllMyData({ token: getToken() || undefined, confirm: true }),
    onSuccess: () => { setToken(""); setConfirmDelete(false); setVaultText(null); setMsg(L("All your saved data has been deleted ✓ Your documents were never with us.", "Aap ka saara saved data delete ho gaya ✓ Documents to kabhi hamaray paas thay hi nahi.")); props.invalidate(); },
    onError: (e) => setError(e instanceof Error ? localizeError(e.message, props.lang) : L("Could not delete. Please try again.", "Delete nahi hua.")),
  });

  async function createVault() {
    setError("");
    if (pin.length < 6) { setError(L("Please make your vault PIN at least 6 characters.", "Vault PIN kam az kam 6 characters ka rakhein.")); return; }
    const key = makeVaultRecoveryKey();
    const ciphertext = await encryptVault(vaultText ?? "", pin, key);
    setVaultKey(key); setNewVaultKey(key);
    saveVault.mutate(ciphertext);
  }
  async function unlock(via: "pin" | "recovery") {
    setError("");
    try {
      const unlocked = await unlockVault(props.data?.vaultCiphertext ?? "", via === "pin" ? pin : recoveryInput, via);
      setVaultText(unlocked.text);
      setDataKeyB64(unlocked.dataKeyB64);
      if (via === "recovery") setMsg(L("Opened with your recovery key ✓ Now set a new PIN and save again.", "Recovery key se khul gaya ✓ Ab naya PIN set karke dobara save karein."));
    } catch {
      setError(L("The PIN or recovery key is wrong. Please type it correctly and try again.", "PIN / recovery key ghalat hai. Sahi likh kar dobara koshish karein."));
    }
  }
  async function saveVaultText() {
    setError("");
    if (pin.length < 6) { setError(L("To save, please type your vault PIN (6+ characters).", "Save karne ke liye apna vault PIN (6+ characters) likhein.")); return; }
    if (!dataKeyB64) {
      setError(L("Please unlock the vault with your PIN first, then save.", "Pehle PIN se vault unlock karein, phir save karein."));
      return;
    }
    const ciphertext = await encryptVaultWithKey(vaultText ?? "", dataKeyB64, pin, props.data?.vaultCiphertext ?? "");
    saveVault.mutate(ciphertext);
  }

  function exportData() {
    const payload = {
      exportedAt: new Date().toISOString(),
      note: "Your saved data from this system. Documents were never stored here — they stay on your device. Vault contents are encrypted and only open with your PIN/recovery key.",
      applications: props.data?.applications ?? [],
      profile: safeParse(props.data?.profileJson), cv: safeParse(props.data?.cvJson),
      savedItems: props.data?.saved ?? [], fileChecklist: props.data?.fileItems ?? [],
      scamChecks: props.data?.scamChecks ?? [],
      vaultCiphertext: props.data?.vaultCiphertext ?? "",
    };
    downloadBlob(new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" }), "mera-data-export.json");
    setMsg(L("Your data has downloaded ✓", "Aap ka data download ho gaya ✓"));
  }

  return (
    <div className="space-y-5">
      <section className={card}>
        <h2 className="flex items-center gap-2 text-xl font-extrabold"><ShieldCheck className="text-[var(--teal)]" aria-hidden /> {L("Privacy & Security — clear and simple", "Privacy & Security — saaf saaf")}</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl bg-[#177245]/5 p-4">
            <h3 className="font-extrabold text-[var(--teal)]">{L("What we collect (only what is needed)", "Hum kya lete hain (sirf zaroori)")}</h3>
            <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm leading-relaxed">
              <li>{L("Basic profile details you write yourself (education, subject, budget, etc.) — for matching.", "Profile ki basic maloomat jo aap khud likhte hain (education, subject, budget waghera) — matching ke liye.")}</li>
              <li>{L("Checklist progress, tracker dates/notes, and saved scholarships/jobs — so you can continue anytime.", "Checklist progress, tracker dates/notes, saved scholarships/jobs — taake aap continue kar saken.")}</li>
              <li>{L("CNIC + mobile + Gmail for login — all three hashed (unreadable) and masked, never in plain text.", "Login ke liye CNIC + mobile + Gmail — teeno hashed (unreadable) + masked, plain text mein kabhi nahi.")}</li>
            </ul>
          </div>
          <div className="rounded-2xl bg-[#b3261e]/5 p-4">
            <h3 className="flex items-center gap-1.5 font-extrabold text-[var(--red)]"><ShieldX size={18} aria-hidden /> {L("What we never collect", "Hum kabhi nahi lete")}</h3>
            <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm leading-relaxed">
              <li>{L("Your documents, scans and bank statements — they stay only on your phone. They never go to our server.", "Aap ke documents, scans, bank statements — yeh sirf aap ke phone par rehte hain, server par kabhi nahi jatay.")}</li>
              <li>{L("Passport number, bank/card details, Gmail password, OTP codes — we never ask for these.", "Passport number, bank/card details, Gmail password, OTP codes — kabhi nahi mangte.")}</li>
              <li>{L("No advertising trackers. We never sell or share your data.", "Koi advertising tracker nahi, data bechna/share karna bilkul nahi.")}</li>
            </ul>
          </div>
        </div>
        <div className="mt-4 space-y-3 text-sm leading-relaxed">
          <p className="rounded-2xl bg-[var(--surface2)] p-4">
            <strong>{L("Document protection (the strongest): ", "Documents ki hifazat (sab se mazboot): ")}</strong>
            {L("In the File Builder, your documents are processed inside your own browser. They are not uploaded at all. This goes beyond end-to-end encryption, because the data never travels, so nobody in between can read it.", "File Builder mein documents aap ke browser ke andar hi process hotay hain — upload hi nahi hotay. Yeh end-to-end encryption se bhi aagay hai, kyun ke data safar hi nahi karta, to beech mein koi parh hi nahi sakta.")}
          </p>
          <p className="rounded-2xl bg-[var(--surface2)] p-4">
            <strong>{L("Document scan (only with your permission): ", "Document scan (sirf aap ki permission se): ")}</strong>
            {L("When you tap \u201cYes, scan on my phone\u201d, your browser reads the documents on your device to detect the type, fill your name and details, warn about blurry/expired/missing/duplicate documents, and match verified opportunities. Documents, extracted text and personal numbers are never sent to our server, never saved to your account, and never shown to anyone else. Passport, CNIC and bank numbers are only shown masked. Auto-filled details stay on your device for the session; keep them only inside the PIN-encrypted Private Vault below if you choose. Scan helps catch mistakes — it cannot prove a document is genuine or verify with NADRA, a bank, a university or an embassy.", "Jab aap \u201cHaan, mere phone par scan karein\u201d dabate hain, to aap ka browser documents aap ke device par parhta hai — type pehchanne, naam aur details bharne, blurry/expire/missing/duplicate documents ki warning dene, aur verified opportunities match karne ke liye. Documents, nikla hua text aur personal numbers kabhi hamaray server par nahi jatay, account mein save nahi hotay, aur kisi aur ko nahi dikhte. Passport, CNIC aur bank numbers sirf masked dikhte hain. Auto-filled details sirf is session ke liye device par rehti hain; rakhna chahen to sirf neeche walay PIN-encrypted Private Vault mein rakhein. Scan ghalti pakarne mein madad karta hai — document ke asli honay ka saboot nahi de sakta, aur NADRA, bank, university ya embassy se verify nahi kar sakta.")}
          </p>
          <p className="rounded-2xl bg-[var(--surface2)] p-4">
            <strong>{L("Saved data protection: ", "Saved data ki hifazat: ")}</strong>
            {L("Anything saved travels over an encrypted HTTPS connection and stays only in your account. Another user cannot see it. CNIC, mobile and Gmail are hashed, and your password is PBKDF2-hashed. We do not falsely label ordinary HTTPS as \"end-to-end encryption\". The real end-to-end protection is the Private Vault below, which encrypts in your browser with your PIN.", "Jo kuch save hota hai woh encrypted HTTPS connection se jata hai aur sirf aap ke account mein rehta hai — doosra user nahi dekh sakta. CNIC/mobile/Gmail hashed hain, password PBKDF2-hashed hai. Hum aam HTTPS ko \"end-to-end encryption\" keh kar jhoota label nahi lagatay — asal end-to-end sirf neeche wala Private Vault hai, jo aap ke PIN se aap ke browser mein encrypt hota hai.")}
          </p>
          <p className="rounded-2xl bg-[var(--surface2)] p-4">
            <strong>{L("Two layers, simply: ", "Do layers samajh lein: ")}</strong>
            {L("(1) Account login — if you forget your password, your recovery key brings it back (mobile code / Gmail in future). (2) Private Vault — this is encrypted with your own PIN. If you forget the PIN, only your saved recovery key can open it. We cannot open it either. That is why you should write recovery keys on paper and keep them safe.", "(1) Account login — password bhool jayein to recovery key (aur aindah mobile code / Gmail) se wapas mil jata hai. (2) Private Vault — yeh aap ke apnay PIN se encrypted hai; PIN bhool jayein to sirf aap ki saved recovery key kholegi, hum bhi nahi khol saktay. Isi liye recovery keys kagaz par likh kar mehfooz rakhein.")}
          </p>
          <p className="rounded-2xl bg-[var(--surface2)] p-4">
            <strong>{L("A clear word about NADRA: ", "NADRA ke baray mein saaf baat: ")}</strong>
            {L("We do not check NADRA records, and we cannot. That would need permission and integration, which we do not have and do not take. Your CNIC is only a login username.", "Hum NADRA records check nahi karte aur kar bhi nahi saktay — us ke liye permission/integration chahiye jo hamaray paas nahi aur hum lete bhi nahi. CNIC sirf login username hai.")}
          </p>
        </div>
      </section>

      <section className={card}>
        <h2 className="flex items-center gap-2 text-xl font-extrabold"><Lock className="text-[var(--gold)]" aria-hidden /> {L("Private Vault — end-to-end encrypted notes", "Private Vault — end-to-end encrypted notes")}</h2>
        <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">
          {L("Write your private notes here (for example, application numbers and dates). They are encrypted in your browser with your PIN. Only unreadable encrypted data goes to the server. We cannot read it either. If you forget your PIN, only your recovery key can open it.", "Apni private notes (masalan application numbers, dates) yahan likhein. Yeh aap ke browser mein aap ke PIN se encrypt hoti hain — server par sirf unreadable encrypted data jata hai, hum bhi nahi parh saktay. PIN bhool jayein to sirf recovery key kholegi.")}
        </p>
        <div className="mx-auto mt-4 max-w-md space-y-3">
          <label className="block">
            <span className="mb-1.5 block text-sm font-bold">{L("Vault PIN (6+ characters)", "Vault PIN (6+ characters)")}</span>
            <input aria-label="Vault PIN" type="password" className={inputCls} value={pin} onChange={(e) => setPin(e.target.value)} placeholder="••••••" />
          </label>
          {hasVault && vaultText === null && (
            <>
              <button type="button" className={`${btnGold} w-full`} onClick={() => void unlock("pin")}>{L("Open vault with PIN", "PIN se vault kholein")}</button>
              <button type="button" className="w-full text-sm font-bold text-[var(--teal)]" onClick={() => setShowRecovery((v) => !v)}>
                {L("Forgot your PIN? Open with recovery key", "PIN bhool gaye? Recovery key se kholein")}
              </button>
              {showRecovery && (
                <>
                  <input aria-label="Vault recovery key" className={inputCls} value={recoveryInput}
                    onChange={(e) => setRecoveryInput(e.target.value.toUpperCase())} placeholder="XXXXX-XXXXX-XXXXX-XXXXX" />
                  <button type="button" className={`${btnGhost} w-full`} onClick={() => void unlock("recovery")}>{L("Open with recovery key", "Recovery key se kholein")}</button>
                </>
              )}
            </>
          )}
          {(!hasVault || vaultText !== null) && (
            <>
              <label className="block">
                <span className="mb-1.5 block text-sm font-bold">{L("Private notes", "Private notes")}</span>
                <textarea aria-label="Private notes" rows={5} className={inputCls} value={vaultText ?? ""}
                  onChange={(e) => setVaultText(e.target.value)}
                  placeholder={L("e.g. Application reference, appointment date, your own reminder… (never write your passport number here)", "masalan: Application reference, appointment date, apni yaad-dahani… (passport number yahan bhi na likhein)")} />
              </label>
              {!hasVault
                ? <button type="button" className={`${btnGold} w-full`} disabled={saveVault.isPending} onClick={() => void createVault()}>
                    {saveVault.isPending ? L("Encrypting and saving…", "Encrypt + save ho raha hai…") : L("Create vault and save encrypted", "Vault banayein + encrypted save karein")}
                  </button>
                : <button type="button" className={`${btnGold} w-full`} disabled={saveVault.isPending} onClick={() => void saveVaultText()}>
                    {saveVault.isPending ? L("Encrypting and saving…", "Encrypt + save ho raha hai…") : L("Save encrypted", "Encrypted save karein")}
                  </button>}
              {vaultText !== null && (
                <button type="button" className={`${btnGhost} w-full`} onClick={() => { setVaultText(null); setPin(""); setDataKeyB64(""); }}>
                  {L("Lock the vault", "Vault band karein (lock)")}
                </button>
              )}
            </>
          )}
        </div>
        {newVaultKey && (
          <div className="mt-4 rounded-2xl border-2 border-[#a67c1f] bg-[#a67c1f]/10 p-4" role="alert">
            <p className="flex items-center gap-2 font-extrabold"><KeyRound aria-hidden /> {L("Vault recovery key — save it now!", "Vault recovery key — abhi save kar lein!")}</p>
            <p className="mt-2 break-all rounded-xl bg-[var(--surface)] px-4 py-3 text-center text-lg font-extrabold tracking-widest">{newVaultKey}</p>
            <p className="mt-2 text-sm">{L("If you forget your PIN, only this key can open the vault. We cannot give it back. Write it on paper and keep it safe.", "PIN bhool jayein to sirf yahi key vault kholegi. Hum wapas nahi de saktay — kagaz par likh kar mehfooz rakhein.")}</p>
            <button type="button" className={`${btnGhost} mt-3`} onClick={() => setNewVaultKey("")}>{L("I have saved it ✓", "Save kar li hai ✓")}</button>
          </div>
        )}
      </section>

      <section className={card}>
        <h2 className="text-xl font-extrabold">{L("My data — under my control", "Mera data — mere control mein")}</h2>
        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          <button type="button" className={btnGhost} onClick={exportData}>
            <span className="flex items-center justify-center gap-2"><Download size={18} aria-hidden /> {L("Export My Data (download)", "Export My Data (download)")}</span>
          </button>
          <button type="button" className={`${btnGhost} text-[var(--red)]`} onClick={() => setConfirmDelete(true)}>
            <span className="flex items-center justify-center gap-2"><Trash2 size={18} aria-hidden /> {L("Delete My Data", "Delete My Data")}</span>
          </button>
        </div>
        <p className="mt-2 text-sm text-[var(--dim)]">
          {L("The export contains your applications, profile, checklist and tracker. Deleting removes all saved data forever, including your account. It cannot come back.", "Export mein aap ki applications, profile, checklist aur tracker aata hai. Delete karne se account samait saara saved data hamesha ke liye khatam ho jata hai — wapas nahi aata.")}
        </p>
        {msg && <p role="status" className="mt-4 rounded-2xl bg-[#177245]/10 p-3.5 font-semibold text-[var(--teal)]">{msg}</p>}
        {error && <p role="alert" className="mt-4 flex items-start gap-2 rounded-2xl bg-[#b3261e]/10 p-3.5 font-semibold text-[var(--red)]"><TriangleAlert size={18} className="mt-0.5 shrink-0" aria-hidden /><span>{error}</span></p>}
      </section>

      {confirmDelete && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-3 sm:items-center" role="dialog" aria-modal="true" aria-label="Confirm delete my data">
          <div className="w-full max-w-md rounded-3xl bg-[var(--surface)] p-5 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <h3 className="text-lg font-extrabold text-[var(--red)]">{L("Delete all your data?", "Saara data delete karein?")}</h3>
              <button type="button" aria-label="Cancel delete" onClick={() => setConfirmDelete(false)} className="rounded-xl border border-[var(--border)] p-2"><X size={18} aria-hidden /></button>
            </div>
            <p className="mt-2 text-sm leading-relaxed">
              {L("Your account, applications, profile, checklist, tracker and encrypted vault will all be deleted forever and cannot come back. It is better to export first.", "Account, applications, profile, checklist, tracker aur encrypted vault — sab hamesha ke liye delete ho jayega aur wapas nahi aayega. Pehle Export kar lena behtar hai.")}
            </p>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <button type="button" className={btnGhost} onClick={() => setConfirmDelete(false)}>{L("Cancel", "Cancel")}</button>
              <button type="button" disabled={deleteAll.isPending} onClick={() => deleteAll.mutate()}
                className="rounded-2xl bg-[#b3261e] px-5 py-3.5 font-bold text-white disabled:opacity-50">
                {deleteAll.isPending ? L("Deleting…", "Delete ho raha hai…") : L("Yes, delete it", "Haan, delete karein")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
function safeParse(json: string | undefined): unknown {
  try { return JSON.parse(json ?? "{}"); } catch { return {}; }
}
