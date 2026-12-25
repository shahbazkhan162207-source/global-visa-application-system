import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import {
Download, KeyRound, Lock, ShieldCheck, ShieldX, Trash2, TriangleAlert, X,
} from "lucide-react";
import { api, type ApiResponse } from "./api";
import { downloadBlob, encryptVault, encryptVaultWithKey, makeVaultRecoveryKey, unlockVault } from "./file-tools";
import { localizeError, type Lang } from "./i18n";

type LFn = (en: string, ur: string) => string;
type Dashboard = ApiResponse<typeof api, "getDashboard">;
const card = "rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-sm sm:p-6";
const inputCls = "w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-3 text-base outline-none focus:border-[#a67c1f]";
const btnGold = "rounded-2xl bg-[#1d4ed8] px-5 py-3.5 font-bold text-white disabled:opacity-50 dark:bg-[#a67c1f] dark:text-[#0b1220]";
const btnGhost = "rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3 font-bold disabled:opacity-50";
const TOKEN_KEY = "visa-session-token";
export const getToken = () => { try { return localStorage.getItem(TOKEN_KEY) ?? ""; } catch { return ""; } };
export const setToken = (t: string) => { try { t ? localStorage.setItem(TOKEN_KEY, t) : localStorage.removeItem(TOKEN_KEY); } catch { /* private mode */ } };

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

/* Optional Google login only (owner order 24 Dec 2026: "login wegara
   na ho... open ho" + "professional google just or koi nhi").
   Everything is open without any login; this is the ONLY login method
   shown, for people who want it. Honest: live Google sign-in needs the
   owner's Google developer app set up on the site's own domain at
   public launch — until then this button does not sign anyone in and
   we never fake it. No CNIC login, no password login, nothing else. */
export function GoogleLoginCard(props: { L: LFn }) {
  const { L } = props;
  const [showNote, setShowNote] = useState(false);
  return (
    <section className={card} aria-label={L("Optional Google login", "Optional Google login")}>
      <h2 className="flex items-center gap-2 text-xl font-bold">
        <ShieldCheck className="text-[var(--teal)]" aria-hidden />
        {L("Open for everyone — no login needed", "Sab ke liye open — login ki zaroorat nahi")}
      </h2>
      <p className="mt-1.5 text-[15px] leading-relaxed text-[var(--dim)]">
        {L("Use everything freely without any account. Your saved applications, checklist, profile and file stay on this phone/browser. If you want to log in, Google is the only option — professional and simple, no password to remember here.",
           "Baghair kisi account ke sab kuch free use karein. Aap ki saved applications, checklist, profile aur file isi phone/browser mein rehti hai. Agar login karna chahen to sirf Google option hai — professional aur asaan, yahan koi password yaad nahi rakhna.")}
      </p>
      <button type="button" onClick={() => setShowNote(true)} aria-label="Continue with Google"
        aria-expanded={showNote}
        className="mt-4 flex min-h-[52px] w-full items-center justify-center gap-2.5 whitespace-nowrap rounded-xl border border-[var(--border-strong)] bg-white px-4 py-3 text-[15px] font-semibold text-[#1f1f1f] shadow-sm sm:w-auto sm:min-w-[300px] sm:px-5 sm:text-base">
        <GoogleMark /> Continue with Google
        <span className="shrink-0 whitespace-nowrap rounded-full bg-[#15803d]/10 px-2.5 py-0.5 text-xs font-bold text-[#15803d]">
          {L("Optional", "Optional")}
        </span>
      </button>
      {showNote && (
        <div className="mt-3 rounded-2xl bg-[var(--surface2)] p-4 text-sm leading-relaxed" role="status">
          <p className="font-bold">{L("Honest note — Google login starts at public launch", "Sachhi baat — Google login public launch par shuru hoga")}</p>
          <p className="mt-1">
            {L("Live Google sign-in needs a Google developer app set up by the owner on this website's own domain. That setup happens at public launch — until then, this button does not sign you in, and we never show a fake login. Nothing is blocked: everything works open, without login, and your saved data stays on this device. When Google login goes live, sign-in will happen only on Google's own official page — we will never ask for your Gmail password.",
               "Live Google sign-in ke liye owner ko is website ki apni domain par Google developer app setup karna hoga. Yeh setup public launch par hoga — tab tak yeh button login nahi karta, aur hum fake login kabhi nahi dikhate. Kuch bhi band nahi hai: sab kuch open chalta hai, baghair login, aur saved data isi device par rehta hai. Jab Google login live hoga, sign-in sirf Google ki apni official page par hoga — hum aap ka Gmail password kabhi nahi mangenge.")}
          </p>
        </div>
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
              <li>{L("No login is needed at all. Everything is open, and saved data stays on this phone/browser.", "Login ki bilkul zaroorat nahi. Sab kuch open hai, aur saved data isi phone/browser mein rehta hai.")}</li>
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
            {L("When you tap \u201cYes, scan on my phone\u201d, your browser reads the documents on your device to detect the type, fill your name and details, warn about blurry/expired/missing/duplicate documents, and match verified opportunities. Documents, extracted text and personal numbers are never sent anywhere, never saved anywhere else, and never shown to anyone else. Passport, CNIC and bank numbers are only shown masked. Auto-filled details stay on your device for the session; keep them only inside the PIN-encrypted Private Vault below if you choose. Scan helps catch mistakes — it cannot prove a document is genuine or verify with NADRA, a bank, a university or an embassy.", "Jab aap \u201cHaan, mere phone par scan karein\u201d dabate hain, to aap ka browser documents aap ke device par parhta hai — type pehchanne, naam aur details bharne, blurry/expire/missing/duplicate documents ki warning dene, aur verified opportunities match karne ke liye. Documents, nikla hua text aur personal numbers kabhi kahin nahi jatay, kahin aur save nahi hotay, aur kisi aur ko nahi dikhte. Passport, CNIC aur bank numbers sirf masked dikhte hain. Auto-filled details sirf is session ke liye device par rehti hain; rakhna chahen to sirf neeche walay PIN-encrypted Private Vault mein rakhein. Scan ghalti pakarne mein madad karta hai — document ke asli honay ka saboot nahi de sakta, aur NADRA, bank, university ya embassy se verify nahi kar sakta.")}
          </p>
          <p className="rounded-2xl bg-[var(--surface2)] p-4">
            <strong>{L("Saved data protection: ", "Saved data ki hifazat: ")}</strong>
            {L("Saved data stays on this phone/browser — there is no account and no login, so nobody else can see it from anywhere else. For extra protection, the Private Vault below encrypts in your browser with your PIN; only unreadable encrypted data is kept, and we cannot read it either.", "Saved data isi phone/browser mein rehta hai — koi account ya login nahi, is liye kahin aur se koi aur nahi dekh sakta. Extra hifazat ke liye neeche wala Private Vault aap ke browser mein aap ke PIN se encrypt karta hai; sirf unreadable encrypted data rehta hai, aur hum bhi nahi parh saktay.")}
          </p>
          <p className="rounded-2xl bg-[var(--surface2)] p-4">
            <strong>{L("Simply: ", "Saaf baat: ")}</strong>
            {L("Everything is open without login. The Private Vault is encrypted with your own PIN. If you forget the PIN, only your saved recovery key can open it. We cannot open it either. That is why you should write the recovery key on paper and keep it safe.", "Sab kuch baghair login ke open hai. Private Vault aap ke apnay PIN se encrypted hai; PIN bhool jayein to sirf aap ki saved recovery key kholegi, hum bhi nahi khol saktay. Isi liye recovery key kagaz par likh kar mehfooz rakhein.")}
          </p>
          <p className="rounded-2xl bg-[var(--surface2)] p-4">
            <strong>{L("A clear word about NADRA: ", "NADRA ke baray mein saaf baat: ")}</strong>
            {L("We do not check NADRA records, and we cannot. That would need permission and integration, which we do not have and do not take. We never ask for your CNIC for login.", "Hum NADRA records check nahi karte aur kar bhi nahi saktay — us ke liye permission/integration chahiye jo hamaray paas nahi aur hum lete bhi nahi. Hum login ke liye aap ka CNIC kabhi nahi mangte.")}
          </p>
        </div>
      </section>

      <section className={card}>
        <h2 className="flex items-center gap-2 text-xl font-extrabold"><Lock className="text-[var(--gold)]" aria-hidden /> {L("Private Vault — end-to-end encrypted notes", "Private Vault — end-to-end encrypted notes")}</h2>
        <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">
          {L("Write your private notes here (for example, application numbers and dates). They are encrypted in your browser with your PIN and kept on this device. We cannot read them either. If you forget your PIN, only your recovery key can open it.", "Apni private notes (masalan application numbers, dates) yahan likhein. Yeh aap ke browser mein aap ke PIN se encrypt hoti hain aur isi device par rehti hain — hum bhi nahi parh saktay. PIN bhool jayein to sirf recovery key kholegi.")}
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
