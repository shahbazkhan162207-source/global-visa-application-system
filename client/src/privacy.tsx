import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
Download, KeyRound, Lock, Mail, ShieldCheck, ShieldX, Trash2, TriangleAlert, X,
} from "lucide-react";
import { api, getSessionToken, type ApiResponse } from "./api";
import { googleLoginConfigured } from "./auth-config";
import { actionFields } from "@hatch/space-sdk/fields" with { type: "macro" };
import type { Actions } from "../../server/src/actions";

const FIELDS = actionFields<typeof Actions>();
import { downloadBlob, encryptVault, encryptVaultWithKey, makeVaultRecoveryKey, unlockVault } from "./file-tools";
import { localizeError, type Lang } from "./i18n";
import { EmailAuthForm } from "./email-auth";
import { isStaticHost } from "./local-api";
import { StructuredText } from "./structured-text";
import {
  clearDeviceOwnerKey, ownerKeyForAccountId, scopedGet, scopedRemove,
  scopedSet, setDeviceOwnerKey,
} from "./device-owner";

type LFn = (en: string, ur: string) => string;
type Dashboard = ApiResponse<typeof api, "getDashboard">;
const card = "rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-sm sm:p-6";
const inputCls = "w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-3 text-base outline-none focus:border-[#a67c1f]";
const btnGold = "rounded-2xl bg-[#1d4ed8] px-5 py-3.5 font-bold text-white disabled:opacity-50 dark:bg-[#a67c1f] dark:text-[#0b1220]";
const btnGhost = "rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3 font-bold disabled:opacity-50";
const TOKEN_KEY = "visa-session-token";
export const getToken = () => { try { return localStorage.getItem(TOKEN_KEY) ?? ""; } catch { return ""; } };
export const setToken = (t: string) => {
  try { t ? localStorage.setItem(TOKEN_KEY, t) : localStorage.removeItem(TOKEN_KEY); } catch { /* private mode */ }
  /* Sign-out closes the account's device partition at once: the next
     person on this phone starts as a guest and cannot see this
     account's device-saved rows or scoped values. */
  if (!t) clearDeviceOwnerKey();
};

export type LoginState = ApiResponse<typeof api, "getAccountStatus">;
/** Signed-in state from the server session (persists across reloads
 *  via the stored session token until sign-out or expiry). */
export function useLoginState() {
  return useQuery({
    /* Token-scoped key: a previous account's cached state can never
       render for the next account on this device. */
    queryKey: ["login-state", getSessionToken()],
    queryFn: async () => {
      const status = await api.getAccountStatus({ token: getSessionToken() || undefined });
      /* Keep the device partition pointed at the signed-in account;
         guest/dead session = guest partition only. */
      if (status.authenticated && status.accountId !== null) {
        setDeviceOwnerKey(ownerKeyForAccountId(status.accountId));
      } else {
        clearDeviceOwnerKey();
      }
      return status;
    },
    staleTime: 30_000,
    refetchOnWindowFocus: false,
  });
}

export function GoogleMark() {
  return (
    <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden>
      <path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 8 3l5.7-5.7C34.3 6.1 29.3 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.6-.4-3.9z"/>
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 8 3l5.7-5.7C34.3 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/>
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/>
      <path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C36.9 39.2 44 34 44 24c0-1.3-.1-2.6-.4-3.9z"/>
    </svg>
  );
}

/* Account card (owner login rule 29 Dec 2026): login is optional —
   everything works as a guest; login adds updates, account-saved
   data and signed-in tools. Google is
   the public login; it goes live when the owner's Google developer
   app is configured at launch (auth-config.ts). Where the hosting
   environment already has a signed-in account, that real account
   logs in now. Signed-in state, interest groups and sign-out live
   here; details + interest are saved to the database on login. */
export function GoogleLoginCard(props: { L: LFn; lang?: Lang; onLogin?: () => void }) {
  const { L } = props;
  const queryClient = useQueryClient();
  const status = useLoginState();
  const [showNote, setShowNote] = useState(false);
  const [error, setError] = useState("");
  const data = status.data;
  const interests = useQuery({
    queryKey: ["my-interests", getSessionToken()],
    queryFn: () => api.getMyInterests({ token: getSessionToken() || undefined }),
    enabled: data?.authenticated === true,
    staleTime: 30_000,
  });
  const finish = (token: string) => {
    setToken(token);
    void queryClient.invalidateQueries({ queryKey: ["login-state"] });
    void queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    void queryClient.invalidateQueries({ queryKey: ["my-interests"] });
    props.onLogin?.();
  };
  const platformLogin = useMutation({
    mutationFn: () => api.loginWithPlatformAccount({}),
    onSuccess: (res) => finish(res.token),
    onError: (e) => setError(e instanceof Error ? e.message : L("Login could not complete. Please try again.", "Login nahi ho saka. Dobara koshish karein.")),
  });
  const signOut = useMutation({
    mutationFn: () => api.logout({ token: getSessionToken() }),
    onSettled: () => {
      setToken("");
      void queryClient.invalidateQueries({ queryKey: ["login-state"] });
      void queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      void queryClient.invalidateQueries({ queryKey: ["my-interests"] });
    },
  });
  return (
    <section className={card} aria-label={L("Your account and login", "Aap ka account aur login")}>
      <h2 className="flex items-center gap-2 text-xl font-bold">
        <ShieldCheck className="text-[var(--teal)]" aria-hidden />
        {data?.authenticated
          ? L("You are signed in", "Aap signed in hain")
          : L("Login (optional) — updates + your data in your account", "Login (optional) — updates + aap ka data aap ke account mein")}
      </h2>
      {data?.authenticated ? (
        <>
          <p role="status" className="mt-2 rounded-2xl bg-[#15803d]/10 p-3.5 text-[15px] font-bold text-[var(--teal)]">
            {L("Signed in", "Signed in")}
            {data.displayName || data.emailMasked ? ` · ${data.displayName || data.emailMasked}` : ""}
            {data.provider ? ` · ${data.provider === "google" ? "Google" : data.provider === "apple" ? "Apple" : data.provider === "platform" ? L("signed-in account", "signed-in account") : data.provider}` : ""}
          </p>
          <p className="mt-2 text-[15px] leading-relaxed text-[var(--dim)]">
            {L("Your details, interest, Guide and saved options are in your account in the database — only you can see them, on any device where you sign in.",
               "Aap ki details, interest, Guide aur saved options database mein aap ke account mein hain — sirf aap dekh sakte hain, jis device par bhi sign in karein.")}
          </p>
          {(interests.data?.interests.length ?? 0) > 0 && (
            <>
              <h3 className="mt-4 text-base font-bold">{L("My interest groups", "Mere interest groups")}</h3>
              <ul className="mt-2 space-y-1.5">
                {interests.data?.interests.map((x) => (
                  <li key={x.groupKey} className="flex flex-wrap gap-x-2 text-[14.5px] font-medium">
                    <span className="font-bold">{x.groupKey}</span>
                    <span className="text-[var(--dim)]">
                      {x.alertConsent
                        ? L("deadline alerts on", "deadline alerts on hain")
                        : L("alerts off", "alerts off hain")}
                    </span>
                  </li>
                ))}
              </ul>
            </>
          )}
          <button type="button" disabled={signOut.isPending} onClick={() => signOut.mutate()}
            className={`${btnGhost} mt-4 min-h-12`}>
            {signOut.isPending ? L("Signing out…", "Sign out ho raha hai…") : L("Sign out", "Sign out")}
          </button>
        </>
      ) : (
        <>
          <StructuredText force className="mt-1.5 text-[15px] leading-relaxed text-[var(--dim)]" text={L("Everything works without login — steps, Guide, country pages and tools, with saves on this device. Login only if you want the benefits: our updates keep reaching you, all your data saves in your account on every device, and you use our tools signed in.",
               "Sab kuch login ke baghair chalta hai — steps, Guide, mulk walay pages aur tools, saves is device par. Login sirf tab karein jab faiday chahein: hamari updates milti rahen gi, saara data account mein har device par save hoga, aur tools login karke use honge.")} />
          {error && <p role="alert" className="mt-3 rounded-2xl bg-[#b91c1c]/10 p-3.5 text-[14.5px] font-semibold text-[var(--red)]">{error}</p>}
          <div className="mt-4 space-y-4">
            {data?.platformAvailable && (
              <button type="button" disabled={platformLogin.isPending}
                onClick={() => { setError(""); platformLogin.mutate(); }}
                className="flex min-h-[52px] w-full items-center justify-center rounded-2xl bg-[#1d4ed8] px-5 py-3 text-[15px] font-extrabold text-white disabled:opacity-50">
                {platformLogin.isPending
                  ? L("Logging in…", "Login ho raha hai…")
                  : L("Continue with your signed-in account", "Apne signed-in account se continue karein")}
              </button>
            )}
            <EmailAuthForm lang={props.lang ?? "en"} deviceOnly={isStaticHost()} onLoggedIn={finish} />
            {!googleLoginConfigured() && (
              <div className="border-t border-[var(--border)] pt-4">
                <button type="button" onClick={() => setShowNote((v) => !v)} aria-label="Continue with Google"
                  aria-expanded={showNote}
                  className="flex min-h-[52px] w-full items-center justify-center gap-2.5 rounded-xl border border-[var(--border-strong)] bg-white px-4 py-3 text-[15px] font-semibold text-[#1f1f1f] shadow-sm">
                  <GoogleMark /> Continue with Google
                  <span className="rounded-full bg-[var(--surface2)] px-2 py-0.5 text-[12px] font-extrabold text-[var(--dim)]">
                    {L("at public launch", "public launch par")}
                  </span>
                </button>
                <div role="status"><StructuredText force className="mt-2.5 text-center text-[13.5px] leading-relaxed text-[var(--dim)]" text={L("Google and Apple account login start at public launch, after the owner's Google developer app and Apple Developer Program setup on this website's own domain. Until then the email account above is your real login — we never show a fake Google/Apple login, and we will never ask for your Gmail or Apple password. iPhone install works now: Safari Share → Add to Home Screen.",
                     "Google aur Apple account login public launch par shuru honge, owner ki Google developer app aur Apple Developer Program setup is website ki apni domain par honay ke baad. Tab tak upar wala email account hi aap ka asal login hai — hum fake Google/Apple login kabhi nahi dikhate, aur aap ka Gmail ya Apple password kabhi nahi mangenge. iPhone install abhi chalta hai: Safari Share → Add to Home Screen.")} /></div>
              </div>
            )}
          </div>
        </>
      )}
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
    onSuccess: () => { setMsg(L("Your private notes are saved encrypted on this device ✓ Nobody can read them without your PIN.", "Private notes is device par encrypted save ho gaye ✓ PIN ke baghair koi nahi parh sakta.")); props.invalidate(); },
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
          <div className="rounded-2xl bg-[#15803d]/5 p-4">
            <h3 className="font-extrabold text-[var(--teal)]">{L("What we collect (only what is needed)", "Hum kya lete hain (sirf zaroori)")}</h3>
            <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm leading-relaxed">
              <li>{L("Basic profile details you write yourself (education, subject, budget, etc.) — for matching.", "Profile ki basic maloomat jo aap khud likhte hain (education, subject, budget waghera) — matching ke liye.")}</li>
              <li>{L("Checklist progress, tracker dates/notes, and saved scholarships/jobs — so you can continue anytime.", "Checklist progress, tracker dates/notes, saved scholarships/jobs — taake aap continue kar saken.")}</li>
              <li>{L("Your login identity (Google at public launch) and your interest group, saved when you choose to log in — so your result and deadline alerts stay yours.", "Aap ki login pehchan (public launch par Google) aur aap ka interest group, jo login karne par save hota hai — taake aap ka result aur deadline alerts aap ke hi rahen.")}</li>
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
          <StructuredText heading={L("Document protection (the strongest): ", "Documents ki hifazat (sab se mazboot): ")} text={L("In the File Builder, your documents are processed inside your own browser. They are not uploaded at all. This goes beyond end-to-end encryption, because the data never travels, so nobody in between can read it.", "File Builder mein documents aap ke browser ke andar hi process hotay hain — upload hi nahi hotay. Yeh end-to-end encryption se bhi aagay hai, kyun ke data safar hi nahi karta, to beech mein koi parh hi nahi sakta.")} className="rounded-2xl bg-[var(--surface2)] p-4" />
          <p className="rounded-2xl bg-[var(--surface2)] p-4">
            <strong>{L("Document scan (only with your permission): ", "Document scan (sirf aap ki permission se): ")}</strong>
            {L("When you tap \u201cYes, scan on my phone\u201d, your browser reads the documents on your device to detect the type, fill your name and details, warn about blurry/expired/missing/duplicate documents, and match verified opportunities. Documents, extracted text and personal numbers are never sent anywhere, never saved anywhere else, and never shown to anyone else. Passport, CNIC and bank numbers are only shown masked. Auto-filled details stay on your device for the session; keep them only inside the PIN-encrypted Private Vault below if you choose. Scan helps catch mistakes — it cannot prove a document is genuine or verify with NADRA, a bank, a university or an embassy.", "Jab aap \u201cHaan, mere phone par scan karein\u201d dabate hain, to aap ka browser documents aap ke device par parhta hai — type pehchanne, naam aur details bharne, blurry/expire/missing/duplicate documents ki warning dene, aur verified opportunities match karne ke liye. Documents, nikla hua text aur personal numbers kabhi kahin nahi jatay, kahin aur save nahi hotay, aur kisi aur ko nahi dikhte. Passport, CNIC aur bank numbers sirf masked dikhte hain. Auto-filled details sirf is session ke liye device par rehti hain; rakhna chahen to sirf neeche walay PIN-encrypted Private Vault mein rakhein. Scan ghalti pakarne mein madad karta hai — document ke asli honay ka saboot nahi de sakta, aur NADRA, bank, university ya embassy se verify nahi kar sakta.")}
          </p>
          <StructuredText heading={L("Saved data protection: ", "Saved data ki hifazat: ")} text={L("After login, your saved data lives in your own account in the database, separate for every user — nobody else can see it. Data saved on this device before login is merged into your account, never deleted. For extra protection, the Private Vault below encrypts in your browser with your PIN; only unreadable encrypted data is kept, and we cannot read it either.", "Login ke baad aap ka saved data database mein aap ke apnay account mein rehta hai, har user ka alag — koi aur nahi dekh sakta. Login se pehle is device par save data aap ke account mein merge ho jata hai, delete kabhi nahi hota. Extra hifazat ke liye neeche wala Private Vault aap ke browser mein aap ke PIN se encrypt karta hai; sirf unreadable encrypted data rehta hai, aur hum bhi nahi parh saktay.")} className="rounded-2xl bg-[var(--surface2)] p-4" />
          <StructuredText heading={L("Simply: ", "Saaf baat: ")} text={L("Login is optional; if you log in, your answers and interest are saved to your account. The Private Vault is encrypted with your own PIN. If you forget the PIN, only your saved recovery key can open it. We cannot open it either. That is why you should write the recovery key on paper and keep it safe.", "Login optional hai; agar login karein to aap ke jawab aur interest aap ke account mein save ho jayein ge. Private Vault aap ke apnay PIN se encrypted hai; PIN bhool jayein to sirf aap ki saved recovery key kholegi, hum bhi nahi khol saktay. Isi liye recovery key kagaz par likh kar mehfooz rakhein.")} className="rounded-2xl bg-[var(--surface2)] p-4" />
          <p className="rounded-2xl bg-[var(--surface2)] p-4">
            <strong>{L("A clear word about NADRA: ", "NADRA ke baray mein saaf baat: ")}</strong>
            {L("We do not check NADRA records, and we cannot. That would need permission and integration, which we do not have and do not take. We never ask for your CNIC for login.", "Hum NADRA records check nahi karte aur kar bhi nahi saktay — us ke liye permission/integration chahiye jo hamaray paas nahi aur hum lete bhi nahi. Hum login ke liye aap ka CNIC kabhi nahi mangte.")}
          </p>
        </div>
      </section>

      <section className={card}>
        <h2 className="flex items-center gap-2 text-xl font-extrabold"><Lock className="text-[var(--gold)]" aria-hidden /> {L("Private Vault — end-to-end encrypted notes", "Private Vault — end-to-end encrypted notes")}</h2>
        <StructuredText force className="mt-1 text-sm leading-relaxed text-[var(--dim)]" text={L("Write your private notes here (for example, application numbers and dates). They are encrypted in your browser with your PIN and kept on this device. We cannot read them either. If you forget your PIN, only your recovery key can open it.", "Apni private notes (masalan application numbers, dates) yahan likhein. Yeh aap ke browser mein aap ke PIN se encrypt hoti hain aur isi device par rehti hain — hum bhi nahi parh saktay. PIN bhool jayein to sirf recovery key kholegi.")} />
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
          {L("The export contains your applications, profile, checklist and tracker. Deleting removes all saved data on this device forever. It cannot come back.", "Export mein aap ki applications, profile, checklist aur tracker aata hai. Delete karne se is device ka saara saved data hamesha ke liye khatam ho jata hai — wapas nahi aata.")}
        </p>
        {msg && <p role="status" className="mt-4 rounded-2xl bg-[#15803d]/10 p-3.5 font-semibold text-[var(--teal)]">{msg}</p>}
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
              {L("Your applications, profile, checklist, tracker and encrypted vault on this device will all be deleted forever and cannot come back. It is better to export first.", "Is device par aap ki applications, profile, checklist, tracker aur encrypted vault — sab hamesha ke liye delete ho jayega aur wapas nahi aayega. Pehle Export kar lena behtar hai.")}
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


/* ---------- Email deadline alerts + admin (launch backend) ----------
   Consent-based subscribe -> automatic follow-up group on the server.
   Honest: emails start only after the owner connects an email
   provider at public launch; until then follow-ups are queued, not
   sent, and the UI says exactly that. Admin panel is owner-only on
   the server (getAdminOverview returns no data to anyone else). */
const ALERT_TOKEN_KEY = "visa-alert-unsubscribe-token";
export function EmailAlertsCard(props: { L: LFn }) {
  const { L } = props;
  const [email, setEmail] = useState("");
  const [purpose, setPurpose] = useState<"study" | "work" | "visit" | "hajj" | "business" | "family" | "medical" | "transit">("study");
  const [destination, setDestination] = useState("");
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState("");
  const [hasToken, setHasToken] = useState(() => !!scopedGet(ALERT_TOKEN_KEY));
  const subscribe = useMutation({
    mutationFn: () => api.subscribeEmailAlerts({ email: email.trim(), purpose, destination: destination.trim(), nationality: "", criteriaJson: "{}", consent: true }),
    onSuccess: (res) => {
      if (res.unsubscribeToken) {
        scopedSet(ALERT_TOKEN_KEY, res.unsubscribeToken);
        setHasToken(true);
      }
      setError("");
      setDone(res.status === "saved_on_device"
        ? L("Saved on this device only. This copy of the site has no server, so you are not in a follow-up group yet — save again on the live website at launch to join your group. Nothing was sent.",
            "Sirf isi device par save hua. Is copy ke paas server nahi, is liye aap abhi follow-up group mein nahi — launch par live website par dobara save karein taake group join ho. Kuch bheja nahi gaya.")
        : L(`Request saved for group ${res.groupKey}. A verification email will confirm this address when the email system goes live at public launch — until then nothing is sent and follow-ups stay safely queued. If this email was saved before, verification at launch is what confirms any change.`,
            `Group ${res.groupKey} ke liye request save ho gayi. Public launch par email system live hone par verification email se yeh address confirm hoga — tab tak kuch bheja nahi jata aur follow-ups mehfooz queue mein rahenge. Agar yeh email pehle save tha, to koi bhi tabdeeli launch par verification se hi confirm hogi.`));
    },
    onError: (e) => setError(e instanceof Error ? e.message : L("Could not save. Please check the email and try again.", "Save nahi hua. Email check karke dobara koshish karein.")),
  });
  const unsubscribe = useMutation({
    mutationFn: () => api.unsubscribeEmailAlerts({ unsubscribeToken: scopedGet(ALERT_TOKEN_KEY) ?? "" }),
    onSuccess: () => {
      scopedRemove(ALERT_TOKEN_KEY);
      setHasToken(false); setDone(L("Unsubscribed. No more follow-up emails will be queued for you.", "Unsubscribe ho gaya. Ab aap ke liye follow-up emails queue nahi hongi."));
    },
    onError: (e) => setError(e instanceof Error ? e.message : L("Could not unsubscribe. Please try again.", "Unsubscribe nahi hua. Dobara koshish karein.")),
  });
  const submit = () => {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) { setError(L("Please write a correct email address.", "Baraye meharbani sahi email likhein.")); return; }
    if (!consent) { setError(L("Please tick the consent box first — we only email people who ask.", "Baraye meharbani pehle consent box tick karein — hum sirf unhi ko email karte hain jo kehte hain.")); return; }
    setError(""); subscribe.mutate();
  };
  return (
    <section className={card} aria-label={L("Email deadline alerts", "Email deadline alerts")}>
      <h2 className="flex items-center gap-2 text-xl font-bold"><Mail className="text-[var(--accent)]" aria-hidden />{L("Email deadline alerts", "Email deadline alerts")}</h2>
      <p className="mt-2 text-[15px] leading-relaxed text-[var(--dim)]">
        {L("Optional. Tell us your purpose and destination country, and follow-up emails for your group (deadlines, next steps) will be prepared for you. Free, no agent, unsubscribe any time.",
           "Optional hai. Apna purpose aur destination mulk batayein, aap ke group ke follow-up emails (deadlines, next steps) aap ke liye tayyar honge. Free, agent nahi, kabhi bhi unsubscribe karein.")}
      </p>
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold">{L("Email", "Email")}</span>
          <input {...FIELDS.subscribeEmailAlerts.email} autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)}
            aria-label={L("Email", "Email")} placeholder="you@example.com" className={inputCls} />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold">{L("Purpose", "Purpose")}</span>
          <select aria-label={L("Purpose", "Purpose")} value={purpose} onChange={(e) => setPurpose(e.target.value as typeof purpose)} className={inputCls}>
            <option value="study">{L("Study", "Study")}</option>
            <option value="work">{L("Job", "Job")}</option>
            <option value="visit">{L("Visit", "Visit")}</option>
            <option value="hajj">Hajj &amp; Umrah</option>
            <option value="business">{L("Business", "Business")}</option>
            <option value="family">{L("Family / Spouse", "Family / Spouse")}</option>
            <option value="medical">{L("Medical", "Medical")}</option>
            <option value="transit">{L("Transit", "Transit")}</option>
          </select>
        </label>
        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold">{L("Destination country (optional)", "Destination mulk (optional)")}</span>
          <input {...FIELDS.subscribeEmailAlerts.destination} value={destination} onChange={(e) => setDestination(e.target.value)} list="viyora-country-list"
            aria-label={L("Destination country (optional)", "Destination mulk (optional)")} placeholder="Germany" className={inputCls} />
          <datalist id="viyora-country-list">
            {["Germany","United Kingdom","Canada","Australia","United States","Saudi Arabia","United Arab Emirates","Qatar","Hungary","Italy","France","Netherlands","Sweden","Norway","Finland","Ireland","New Zealand","Japan","South Korea","China","Malaysia","Turkey"].map((c) => <option key={c} value={c} />)}
          </datalist>
        </label>
      </div>
      <label className="mt-3 flex items-start gap-2.5 text-[15px] leading-relaxed">
        <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-1 h-5 w-5 shrink-0" />
        <span>{L("Yes, email me deadline and next-step follow-ups for my group. I can unsubscribe any time.", "Haan, mere group ki deadline aur next-step follow-up emails bhejein. Mein kabhi bhi unsubscribe kar sakta/sakti hoon.")}</span>
      </label>
      {error && <p role="alert" className="mt-3 rounded-xl bg-[#b91c1c]/10 p-3 text-[15px] font-semibold text-[var(--red)]">{error}</p>}
      {done && <p role="status" className="mt-3 rounded-xl bg-[#15803d]/10 p-3 text-[15px] font-semibold leading-relaxed text-[var(--teal)]">{done}</p>}
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" onClick={submit} disabled={subscribe.isPending} className={btnGold}>
          {subscribe.isPending ? L("Saving…", "Save ho raha hai…") : L("Save my email alerts", "Meri email alerts save karein")}
        </button>
        {hasToken && (
          <button type="button" onClick={() => unsubscribe.mutate()} disabled={unsubscribe.isPending} className={btnGhost}>
            {L("Unsubscribe", "Unsubscribe")}
          </button>
        )}
      </div>
    </section>
  );
}

export function AdminPanel(props: { L: LFn }) {
  const { L } = props;
  const queryClient = useQueryClient();
  const overview = useQuery({ queryKey: ["admin-overview"], queryFn: () => api.getAdminOverview({}) });
  const automation = useQuery({ queryKey: ["automation-status"], queryFn: () => api.getAutomationStatus({}) });
  const rollback = useMutation({
    mutationFn: (id: number) => api.rollbackLearning({ id }),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["automation-status"] }),
  });
  const decide = useMutation({
    mutationFn: (input: { id: number; decision: "approved" | "rejected" }) =>
      api.decideReviewItem(input),
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["automation-status"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
  const [refreshMsg, setRefreshMsg] = useState("");
  const refreshUpdates = useMutation({
    mutationFn: () => api.refreshVisaUpdates({ trigger: "admin" }),
    onSuccess: () => { setRefreshMsg(L("Official updates refreshed.", "Official updates refresh ho gaye.")); queryClient.invalidateQueries({ queryKey: ["admin-overview"] }); queryClient.invalidateQueries({ queryKey: ["automation-status"] }); queryClient.invalidateQueries({ queryKey: ["dashboard"] }); },
    onError: (e) => setRefreshMsg(e instanceof Error ? e.message : L("Refresh failed — try again.", "Refresh nahi hua — dobara koshish karein.")),
  });
  const queue = useMutation({
    mutationFn: (groupKey: string) => api.queueGroupFollowup({ groupKey, templateKey: "deadline-reminder" }),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["admin-overview"] }),
  });
  const data = overview.data;
  if (!data?.isOwner) return null;
  const stats: [string, number][] = [
    [L("Accounts", "Accounts"), data.accounts],
    [L("Applications", "Applications"), data.applications],
    [L("Saved items", "Saved items"), data.savedItems],
    [L("Profiles saved", "Profiles saved"), data.profiles],
    [L("Email subscribers (verified)", "Email subscribers (verified)"), data.subscribersActive],
    [L("Email subscribers (pending verification)", "Email subscribers (verification baqi)"), data.subscribersPending],
    [L("Unsubscribed", "Unsubscribed"), data.subscribersUnsubscribed],
    [L("Saved interests", "Saved interests"), data.interests],
    [L("Official updates stored", "Official updates stored"), data.updatesTotal],
  ];
  const setup: [string, boolean][] = [
    [L("Database + server actions", "Database + server actions"), data.launchSetup.database],
    [L("Admin panel (owner-only)", "Admin panel (sirf owner)"), data.launchSetup.adminPanel],
    [L("Google login live (owner Google app + domain)", "Google login live (owner Google app + domain)"), data.launchSetup.googleLoginLive],
    [L("Apple login live (owner Apple Developer account + domain)", "Apple login live (owner Apple Developer account + domain)"), data.launchSetup.appleLoginLive],
    [L("Email provider live (owner setup)", "Email provider live (owner setup)"), data.launchSetup.emailProviderLive],
    [L("Custom domain live (owner setup)", "Custom domain live (owner setup)"), data.launchSetup.customDomainLive],
  ];
  return (
    <section className={card} aria-label={L("Admin panel", "Admin panel")}>
      <h2 className="flex items-center gap-2 text-xl font-bold"><ShieldCheck className="text-[var(--accent)]" aria-hidden />{L("Admin panel (owner only)", "Admin panel (sirf owner)")}</h2>
      <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
        {stats.map(([label, value]) => (
          <div key={label} className="rounded-2xl bg-[var(--surface2)] p-3.5">
            <p className="text-2xl font-extrabold leading-none">{value}</p>
            <p className="mt-1.5 text-[13px] font-semibold leading-snug text-[var(--dim)]">{label}</p>
          </div>
        ))}
      </div>
      <h3 className="mt-5 text-base font-bold">{L("Automatic follow-up groups", "Automatic follow-up groups")}</h3>
      {data.groups.length === 0 ? (
        <p className="mt-1.5 text-[15px] text-[var(--dim)]">{L("No subscribers yet. Groups appear automatically when people save email alerts.", "Abhi koi subscriber nahi. Jab log email alerts save karenge, groups khud ban jayenge.")}</p>
      ) : (
        <ul className="mt-2 space-y-2">
          {data.groups.map((g) => (
            <li key={g.groupKey} className="flex flex-wrap items-center gap-2 rounded-2xl border border-[var(--border)] p-3">
              <span className="min-w-0 flex-1 text-[15px] font-bold">{g.groupKey} <span className="font-semibold text-[var(--dim)]">· {g.subscribers}</span></span>
              <button type="button" disabled={queue.isPending} onClick={() => queue.mutate(g.groupKey)}
                aria-label={`${L("Queue follow-up for group", "Group ke liye follow-up queue karein")} ${g.groupKey}`}
                className="min-h-11 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-3.5 py-2 text-sm font-bold">
                {L("Queue follow-up", "Follow-up queue karein")}
              </button>
            </li>
          ))}
        </ul>
      )}
      {data.interestGroups.length > 0 && (
        <p className="mt-3 text-[14px] leading-relaxed text-[var(--dim)]">
          {L("Interest groups (signed-in users):", "Interest groups (signed-in users):")} {data.interestGroups.map((x) => `${x.groupKey} × ${x.users}`).join(" · ")}
        </p>
      )}
      <p className="mt-3 text-[14px] leading-relaxed text-[var(--dim)]">
        {L("Queue:", "Queue:")} {data.queue.length ? data.queue.map((q) => `${q.status} × ${q.count}`).join(" · ") : "0"}
        {" — "}{L("pending_provider means safely queued; sending starts when the email provider is connected at launch. Nothing is ever shown as sent before it is sent.",
                  "pending_provider ka matlab hai mehfooz queue mein hai; bhejna launch par email provider connect hone se shuru hoga. Jo bheja nahi gaya, woh kabhi bheja hua nahi dikhaya jata.")}
      </p>
      {data.applicationsByPurpose.length > 0 && (
        <p className="mt-3 text-[14px] leading-relaxed text-[var(--dim)]">
          {L("Applications by purpose:", "Purpose ke hisaab se applications:")} {data.applicationsByPurpose.map((x) => `${x.purpose} × ${x.count}`).join(" · ")}
        </p>
      )}
      {data.recentSubscribers.length > 0 && (
        <>
          <h3 className="mt-5 text-base font-bold">{L("Recent email subscribers (masked)", "Haaliya email subscribers (masked)")}</h3>
          <ul className="mt-2 space-y-1.5">
            {data.recentSubscribers.map((x, i) => (
              <li key={`${x.emailMasked}-${i}`} className="flex flex-wrap gap-x-2 text-[14px] font-medium">
                <span className="font-bold">{x.emailMasked}</span>
                <span className="text-[var(--dim)]">{x.groupKey} · {x.status}</span>
              </li>
            ))}
          </ul>
        </>
      )}
      {data.recentApplications.length > 0 && (
        <>
          <h3 className="mt-5 text-base font-bold">{L("Recent applications (no personal details)", "Haaliya applications (personal details baghair)")}</h3>
          <ul className="mt-2 space-y-1.5">
            {data.recentApplications.map((a, i) => (
              <li key={`${a.destination}-${i}`} className="flex flex-wrap gap-x-2 text-[14px] font-medium">
                <span className="font-bold">{a.destination}</span>
                <span className="text-[var(--dim)]">{a.purpose} · {a.stage}</span>
              </li>
            ))}
          </ul>
        </>
      )}
      <p className="mt-3 text-[14px] leading-relaxed text-[var(--dim)]">
        {L("Catalogue editing: scholarship/job catalogue entries are verified in code (GitHub) so nothing unverified goes live; official updates refresh from here and automatically twice daily.",
           "Catalogue editing: scholarship/job catalogue entries code (GitHub) mein verify hoti hain taake ghair-verified kuch live na ho; official updates yahan se aur roz do dafa khud refresh hote hain.")}
      </p>
      <div className="mt-5 flex flex-wrap gap-2">
        <button type="button" disabled={refreshUpdates.isPending} onClick={() => refreshUpdates.mutate()}
          className="min-h-11 rounded-xl bg-[#1d4ed8] px-4 py-2 text-sm font-bold text-white disabled:opacity-50">
          {refreshUpdates.isPending ? L("Refreshing official updates…", "Official updates refresh ho rahay hain…") : L("Refresh official updates now", "Official updates abhi refresh karein")}
        </button>
      </div>
      {refreshMsg && <p role="status" className="mt-2 text-[14px] font-semibold text-[var(--teal)]">{refreshMsg}</p>}
      <h3 className="mt-5 text-base font-bold">{L("Automation control room — whole software", "Automation control room — poora software")}</h3>
      <p className="mt-1.5 text-[14px] leading-relaxed text-[var(--dim)]">
        {L("The software checks its official source registry by itself twice a day (about 9:35am and 10:20pm PKT) and on page open when stale — no one has to be online. Each run retries failed official pages once, drops duplicates, auto-closes passed deadlines, queues matching users' inbox/email follow-ups, and writes a run log below. Only high-confidence structured items (verified source + exact deadline/closure) auto-publish as Guide cards. Uncertain eligibility/fee items, broken links and redirects wait in the review queue — they are never auto-published. This is safe automation, not a promise that 100% runs without review.",
           "Software apni official source registry khud roz 2 dafa check karta hai (lag bhag 9:35am aur 10:20pm PKT) aur page khulne par jab purana ho — kisi ka online hona lazmi nahi. Har run failed official pages ko ek dafa dobara try karta hai, duplicates hatata hai, guzri deadlines khud band karta hai, matching users ke inbox/email follow-ups queue karta hai, aur neeche run log likhta hai. Sirf high-confidence structured items (verified source + exact deadline/closure) khud Guide cards ban kar publish hote hain. Eligibility/fees wali ghair-yaqeeni cheezein, toote links aur redirects review queue mein rehte hain — kabhi khud publish nahi hote. Yeh mehfooz automation hai, yeh waada nahi ke 100% baghair review chalega.")}
      </p>
      {automation.data?.isOwner ? (
        <>
          <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            {([
              [L("Registry sources", "Registry sources"), automation.data.sourcesTotal],
              [L("Sources OK", "Sources OK"), automation.data.sourcesOk],
              [L("Fetch failed", "Fetch failed"), automation.data.sourcesFetchFailed],
              [L("Broken links", "Toote links"), automation.data.sourcesBroken],
              [L("Search queries", "Search queries"), automation.data.searchQueries],
              [L("Pending review", "Review baqi"), automation.data.pendingReview],
              [L("Published Guide cards", "Published Guide cards"), automation.data.publishedGuideCards],
            ] as [string, number][]).map(([label, value]) => (
              <div key={label} className="rounded-2xl bg-[var(--surface2)] p-3.5">
                <p className="text-2xl font-extrabold leading-none">{value}</p>
                <p className="mt-1.5 text-[13px] font-semibold leading-snug text-[var(--dim)]">{label}</p>
              </div>
            ))}
          </div>
          {automation.data.failingSources.length > 0 && (
            <>
              <h4 className="mt-4 text-[15px] font-bold">{L("Failing official sources (failure alert)", "Fail honay walay official sources (failure alert)")}</h4>
              <ul className="mt-2 space-y-1.5">
                {automation.data.failingSources.map((x) => (
                  <li key={x.url} className="rounded-xl border border-[var(--border)] p-3 text-[14px] leading-relaxed">
                    <strong>{x.lastStatus === "broken" ? L("BROKEN", "TOOTA LINK") : L("FETCH FAILED", "FETCH FAILED")}</strong>
                    {" · "}{x.title}
                    <br /><span className="text-[var(--dim)]">
                      {x.url}{x.httpStatus ? ` · HTTP ${x.httpStatus}` : ""} · {L("consecutive failures", "lagataar failures")}: {x.consecutiveFailures}
                      {x.lastOkAt ? ` · ${L("last OK", "aakhri OK")}: ${new Date(x.lastOkAt).toLocaleString()}` : ""}
                      {" · "}{L("retry: next scheduled run, page-open check, or Refresh above", "retry: agla scheduled run, page-open check, ya oopar Refresh")}
                    </span>
                  </li>
                ))}
              </ul>
            </>
          )}
          <h4 className="mt-4 text-[15px] font-bold">{L("Review queue — approve to publish, reject to drop", "Review queue — approve = publish, reject = khatam")}</h4>
          {automation.data.reviewQueue.length === 0 ? (
            <p className="mt-1.5 text-[15px] text-[var(--dim)]">{L("Nothing waiting. Uncertain official items will appear here instead of publishing themselves.", "Kuch baqi nahi. Ghair-yaqeeni official items khud publish honay ke bajaye yahan ayenge.")}</p>
          ) : (
            <ul className="mt-2 space-y-2.5">
              {automation.data.reviewQueue.map((x) => (
                <li key={x.id} className="rounded-2xl border border-[var(--border)] p-3.5">
                  <p className="text-[15px] font-bold leading-snug">{x.title}</p>
                  <p className="mt-1 text-[14px] leading-relaxed text-[var(--dim)]">
                    {x.kind} · {x.category}{x.country ? ` · ${x.country}` : ""} · {L("confidence", "confidence")}: {x.confidence}
                    <br />{L("Deadline", "Deadline")}: {x.deadlineText}
                    <br />{L("Applying fee", "Applying fee")}: {x.feeText}
                    <br />{L("Official link", "Official link")}: <a href={x.url} target="_blank" rel="noreferrer" className="font-semibold underline">{x.url}</a>
                    <br />{L("Why queued", "Queue mein kyun")}: {x.reason}
                  </p>
                  {x.snippet && <p className="mt-1.5 text-[14px] leading-relaxed text-[var(--dim)]">{x.snippet.slice(0, 320)}</p>}
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    <button type="button" disabled={decide.isPending}
                      onClick={() => decide.mutate({ id: x.id, decision: "approved" })}
                      aria-label={`${L("Approve and publish", "Approve karke publish karein")} ${x.title}`}
                      className="min-h-11 rounded-xl bg-[#15803d] px-4 py-2 text-sm font-bold text-white disabled:opacity-50">
                      {L("Approve — publish Guide card", "Approve — Guide card publish karein")}
                    </button>
                    <button type="button" disabled={decide.isPending}
                      onClick={() => decide.mutate({ id: x.id, decision: "rejected" })}
                      aria-label={`${L("Reject", "Reject karein")} ${x.title}`}
                      className="min-h-11 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-4 py-2 text-sm font-bold disabled:opacity-50">
                      {L("Reject", "Reject")}
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
          <h4 className="mt-4 text-[15px] font-bold">{L("Self-improving loop — what it learned", "Self-improving loop — kya seekha")}</h4>
          <p className="mt-1 text-[14px] leading-relaxed text-[var(--dim)]">
            {L("Loop: official data → change understood → draft → test → high-confidence auto-publish / uncertain to review → user results (anonymous counts only) → learn → next check better. Safe config learning (check priority) applies itself with a rollback; content, eligibility, fee or code changes never apply themselves — they wait here for review with a suggested test.",
               "Loop: official data → tabdeeli samjhi → draft → test → pakki cheez auto-publish / shak wali review → user result (sirf anonymous counts) → seekha → agla check behtar. Mehfooz config learning (check priority) rollback ke saath khud lagti hai; content, eligibility, fee ya code tabdeeli kabhi khud nahi lagti — suggested test ke saath yahan review ka intezar karti hai.")}
          </p>
          {automation.data.topSignals.length > 0 && (
            <p className="mt-2 text-[14px] leading-relaxed text-[var(--dim)]">
              {L("Top anonymous signals (30 days):", "Top anonymous signals (30 din):")}{" "}
              {automation.data.topSignals.map((x) => `${x.key} × ${x.count}`).join(" · ")}
            </p>
          )}
          {automation.data.learnings.length === 0 ? (
            <p className="mt-1.5 text-[15px] text-[var(--dim)]">{L("No learnings yet — they appear after automation runs and anonymous user counts build up.", "Abhi koi learning nahi — automation runs aur anonymous user counts ke baad ayengi.")}</p>
          ) : (
            <ul className="mt-2 space-y-2">
              {automation.data.learnings.map((x) => (
                <li key={x.id} className="rounded-2xl border border-[var(--border)] p-3.5">
                  <p className="text-[15px] font-bold leading-snug">
                    <span className="me-2 rounded-full bg-[var(--surface2)] px-2.5 py-1 text-xs font-extrabold">{x.status}</span>
                    {x.title}
                  </p>
                  <p className="mt-1.5 text-[14px] leading-relaxed text-[var(--dim)]">
                    {x.detail}
                    <br />{L("Evidence (counts)", "Evidence (counts)")}: {x.evidenceJson}
                    <br />{L("Action taken", "Action liya")}: {x.actionTaken}
                    <br />{L("Test", "Test")}: {x.testResult}
                    <br />{L("Rollback", "Rollback")}: {x.rollbackNote}
                  </p>
                  {x.status === "applied" && (
                    <button type="button" disabled={rollback.isPending}
                      onClick={() => rollback.mutate(x.id)}
                      aria-label={`${L("Roll back learning", "Learning rollback karein")} ${x.title}`}
                      className="mt-2.5 min-h-11 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-4 py-2 text-sm font-bold disabled:opacity-50">
                      {L("Roll back this learning", "Yeh learning rollback karein")}
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
          <h4 className="mt-4 text-[15px] font-bold">{L("Automation run log (latest first)", "Automation run log (latest pehle)")}</h4>
          {automation.data.runs.length === 0 ? (
            <p className="mt-1.5 text-[15px] text-[var(--dim)]">{L("No run logged yet — tap Refresh official updates above; scheduled runs will log themselves here.", "Abhi koi run log nahi — oopar Refresh dabayein; scheduled runs khud yahan log honge.")}</p>
          ) : (
            <ul className="mt-2 space-y-1.5">
              {automation.data.runs.map((r) => (
                <li key={r.id} className="rounded-xl bg-[var(--surface2)] p-3 text-[14px] leading-relaxed">
                  <strong>{r.status.toUpperCase()}</strong> · {r.trigger} · {new Date(r.startedAt).toLocaleString()}
                  <br /><span className="text-[var(--dim)]">
                    {L("sources", "sources")} {r.sourcesOk}/{r.sourcesChecked} OK · {L("failed", "failed")} {r.sourcesFailed} · {L("search", "search")} {r.searchQueries - r.searchFailed}/{r.searchQueries} · {L("duplicates dropped", "duplicates hataye")} {r.duplicatesDropped}
                    <br />NEW {r.newCount} · CHANGED {r.changedCount} · CLOSED {r.closedCount} · {L("drafts queued", "drafts queue")} {r.draftsCreated} · {L("auto-published", "auto-published")} {r.autoPublished} · {L("emails queued", "emails queue")} {r.queuedEmails} · {L("inbox matched", "inbox matched")} {r.inboxMatched}
                    {r.error ? <><br />{L("Error", "Error")}: {r.error}</> : null}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </>
      ) : (
        <p className="mt-2 text-[14px] text-[var(--dim)]">{L("Automation registry is empty until the first run — tap Refresh official updates above.", "Pehle run se pehle automation registry khaali hai — oopar Refresh dabayein.")}</p>
      )}
      <h3 className="mt-5 text-base font-bold">{L("Developer access — how it works", "Developer access — tareeqa")}</h3>
      <ul className="mt-2 list-disc space-y-1.5 pl-5 text-[14px] leading-relaxed text-[var(--dim)]">
        <li>{L("Code: invite the developer as a collaborator on the GitHub repository (owner sends the invite from GitHub settings). They clone, branch, and open pull requests — no password is ever shared in chat.",
               "Code: developer ko GitHub repository par collaborator invite karein (owner GitHub settings se invite bhejta hai). Woh clone, branch aur pull request karega — password kabhi chat mein share nahi hota.")}</li>
        <li>{L("This Space: share edit access from Muse sharing, like the current collaborator. The developer then edits through their own Muse.",
               "Yeh Space: Muse sharing se edit access dein, maujooda collaborator ki tarah. Developer phir apni Muse se edit karega.")}</li>
        <li>{L("Admin panel: owner-only. It opens here in My Data only when the owner is signed in — there is no separate admin password to give anyone.",
               "Admin panel: sirf owner ke liye. Yeh yahan My Data mein sirf tab khulta hai jab owner signed in ho — kisi ko dene ke liye alag admin password hai hi nahi.")}</li>
        <li>{L("User data: developers work on code and test data, not production user data. One user never sees another user's profile or applications.",
               "User data: developer code aur test data par kaam karta hai, asal user data par nahi. Ek user doosre user ka profile ya applications kabhi nahi dekhta.")}</li>
      </ul>
      <h3 className="mt-5 text-base font-bold">{L("Launch setup — honest status", "Launch setup — sachhi status")}</h3>
      <ul className="mt-2 space-y-1.5">
        {setup.map(([label, live]) => (
          <li key={label} className="flex items-center gap-2.5 text-[15px] font-medium">
            <span aria-hidden className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[13px] font-bold text-white ${live ? "bg-[#15803d]" : "bg-[#b45309]"}`}>{live ? "✓" : "…"}</span>
            {label} — <strong>{live ? L("live", "live") : L("owner setup at launch", "launch par owner setup")}</strong>
          </li>
        ))}
      </ul>
    </section>
  );
}


export function TermsCard(props: { L: LFn }) {
  const { L } = props;
  const lines: [string, string][] = [
    ["Guidance only. This website explains routes and links to official websites. It is not a government website, not an agent, and it never submits applications or collects visa fees for you.",
     "Sirf guidance hai. Yeh website rastay samjhati hai aur official websites ke links deti hai. Yeh government website nahi, agent nahi, aur aap ki taraf se application submit ya visa fees kabhi nahi leti."],
    ["No guarantee. Eligibility shown here is a first check from your answers. The official authority decides every application, fee and deadline — always verify on the official website before paying anyone.",
     "Guarantee nahi. Yahan eligibility aap ke jawabon se pehla check hai. Har application, fee aur deadline ka faisla official authority karti hai — kisi ko pay karne se pehle hamesha official website par verify karein."],
    ["Your responsibility. You apply and pay yourself, with true documents. Only enter your Viyora password on Viyora's own sign-in form; never share your password, OTP, passport or bank details with any person or agent.",
     "Aap ki zimmedari. Aap khud apply aur pay karte hain, sachay documents ke saath. Apna Viyora password sirf Viyora ke apne sign-in form par likhein; password, OTP, passport ya bank details kisi shakhs ya agent ko kabhi na dein."],
    ["Your data. Saved profiles and applications stay partitioned per account/device; one user never sees another user's data. Email alerts exist only with your consent and you can unsubscribe any time.",
     "Aap ka data. Saved profiles aur applications har account/device ke hisaab se alag rehte hain; ek user doosre ka data kabhi nahi dekhta. Email alerts sirf aap ki razamandi se hain aur aap kabhi bhi unsubscribe kar sakte hain."],
    ["Changes. Rules, fees and deadlines change. We refresh official updates and mark changed/closed items, but the official website is always the final word.",
     "Tabdeeliyan. Rules, fees aur deadlines badalte rehte hain. Hum official updates refresh karte hain aur changed/closed mark karte hain, lekin final baat hamesha official website ki hai."],
  ];
  return (
    <section className={card} aria-label={L("Terms", "Terms / Sharaait")}>
      <h2 className="text-xl font-bold">{L("Terms — simple words", "Terms — asaan alfaaz mein")}</h2>
      <ul className="mt-3 list-disc space-y-2.5 pl-5 text-[15px] leading-relaxed text-[var(--dim)]">
        {lines.map(([en, ur]) => <li key={en.slice(0, 24)}>{L(en, ur)}</li>)}
      </ul>
    </section>
  );
}

/* Launch-readiness status (27 Dec 2026): shows honestly whether this
   copy is connected to the server backend, and which owner setup steps
   remain before public launch. No fake "live" claims. */
export function SystemStatusCard(props: { L: LFn }) {
  const { L } = props;
  const status = useQuery({ queryKey: ["system-status"], queryFn: () => api.getSystemStatus({}) });
  const d = status.data;
  const rows: [string, boolean][] = d ? [
    [L("Server backend + database", "Server backend + database"), d.backendLive && d.databaseLive],
    [L("Admin panel (owner only)", "Admin panel (sirf owner)"), d.launchSetup.adminPanel],
    [L("Custom domain (owner setup at launch)", "Custom domain (launch par owner setup)"), d.launchSetup.customDomainLive],
    [L("Google login (owner Google app at launch)", "Google login (launch par owner Google app)"), d.launchSetup.googleLoginLive],
    [L("Apple login (owner Apple Developer account at launch)", "Apple login (launch par owner Apple Developer account)"), d.launchSetup.appleLoginLive],
    [L("Email sending (owner email provider at launch)", "Email bhejna (launch par owner email provider)"), d.launchSetup.emailProviderLive],
  ] : [];
  return (
    <section className={card} aria-label={L("System status", "System status")}>
      <h2 className="flex items-center gap-2 text-xl font-bold">
        <ShieldCheck className="text-[var(--teal)]" aria-hidden />
        {L("System status — what is live", "System status — kya live hai")}
      </h2>
      {status.isPending ? (
        <p className="mt-2 text-[15px] text-[var(--dim)]">{L("Checking…", "Check ho raha hai…")}</p>
      ) : status.isError || !d ? (
        <p className="mt-2 text-[15px] leading-relaxed text-[var(--dim)]">
          {L("Could not check the server just now. Everything still works on this device; your saved data is safe here.",
             "Abhi server check nahi ho saka. Sab kuch isi device par chalta rahega; aap ka saved data yahan mehfooz hai.")}
        </p>
      ) : (
        <>
          <p className="mt-1.5 text-[15px] leading-relaxed text-[var(--dim)]">
            {d.backendLive
              ? L(`Backend is connected. Official updates stored: ${d.updatesTotal}${d.updatesLatestAt ? ` · last checked ${new Date(d.updatesLatestAt).toLocaleString()}` : ""}. Login is optional, and a signed-in account's details, interest and saved data live in the server database, separate for every user.`,
                  `Backend connected hai. Official updates stored: ${d.updatesTotal}${d.updatesLatestAt ? ` · aakhri check ${new Date(d.updatesLatestAt).toLocaleString()}` : ""}. Login optional hai, aur signed-in account ki details, interest aur saved data server database mein rehte hain, har user ke alag.`)
              : L("This copy runs on this device only (no server). Everything works here; saved data stays in this browser. The live website connects the same system to the server backend.",
                  "Yeh copy sirf isi device par chalti hai (server nahi). Sab kuch yahin chalta hai; saved data isi browser mein rehta hai. Live website par yehi system server backend se connected hota hai.")}
          </p>
          {d.automation && (
            <p className="mt-2 text-[15px] leading-relaxed text-[var(--dim)]">
              {L(`Automation: ${d.automation.sourcesTotal} official sources registered (${d.automation.sourcesOk} OK, ${d.automation.sourcesFailed} failing), last run ${d.automation.lastRunStatus}${d.automation.lastRunAt ? ` at ${new Date(d.automation.lastRunAt).toLocaleString()}` : ""}, ${d.automation.pendingReview} item(s) waiting in owner review, ${d.automation.publishedGuideCards} published Guide card(s). Uncertain eligibility/fee items are never auto-published.`,
                 `Automation: ${d.automation.sourcesTotal} official sources registered (${d.automation.sourcesOk} OK, ${d.automation.sourcesFailed} failing), aakhri run ${d.automation.lastRunStatus}${d.automation.lastRunAt ? ` ${new Date(d.automation.lastRunAt).toLocaleString()} par` : ""}, ${d.automation.pendingReview} item(s) owner review mein baqi, ${d.automation.publishedGuideCards} published Guide card(s). Eligibility/fees wali ghair-yaqeeni cheezein kabhi khud publish nahi hotin.`)}
            </p>
          )}
          <ul className="mt-3 space-y-2">
            {rows.map(([label, live]) => (
              <li key={label} className="flex flex-wrap items-center gap-2 rounded-2xl border border-[var(--border)] p-3 text-[15px]">
                <span className="min-w-0 flex-1 font-semibold">{label}</span>
                <strong className={live ? "text-[var(--teal)]" : "text-[var(--amber)]"}>
                  {live ? L("Live", "Live") : L("Owner setup at launch", "Launch par owner setup")}
                </strong>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
