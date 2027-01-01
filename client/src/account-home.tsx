import { useState } from "react";
import { StructuredText } from "./structured-text";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  BellRing, BookmarkCheck, ExternalLink, Heart, Inbox, MailOpen,
  PencilLine, PlusCircle, Sparkles, Trash2,
} from "lucide-react";
import { api, getSessionToken, type ApiResponse } from "./api";
import { JOB_CHANNELS, STUDY } from "./catalogue";
import { StepByStepLinks, guideStepLinks, hajjPakistanStepLinks, jobStepLinks, singleLinkStepLinks, studyStepLinks, umrahStepLinks, type OrderedStep } from "./step-links";
import { GUIDES } from "./visa-data";
import type { EasyDoor } from "./easy-start";
import type { GlobalContext } from "./global-flow";
import { pick, type Lang } from "./i18n";
import {
  DeadlineFeeBox, HAJJ_UMRAH_INFO_FACTS, factsForOfficialUrl,
  genericDeadlineFee, guideDeadlineFee, jobDeadlineFee, studyDeadlineFee,
  type DeadlineFeeFacts,
} from "./deadline-fee";

type LFn = (en: string, ur: string) => string;
export interface GuideEntry {
  door: EasyDoor;
  answers: Record<string, string>;
  ctx: GlobalContext;
  chosenKey?: string;
}
type SavedItem = ApiResponse<typeof api, "getDashboard">["saved"][number];
type Interest = ApiResponse<typeof api, "getMyInterests">["interests"][number];
type InboxItem = ApiResponse<typeof api, "getMyInbox">["items"][number];

const DOORS: EasyDoor[] = [
  "study", "work", "visit", "hajj", "business", "family", "medical", "transit",
];

/** Parse a saved interest back into the exact Guide entry. Anything
 *  malformed returns null — a broken/foreign record never opens a
 *  Guide with another person's or another country's answers. */
export function guideEntryFromInterest(interest: Interest): GuideEntry | null {
  try {
    const parsed = JSON.parse(interest.detailsJson || "{}") as Record<string, unknown>;
    const answersRaw = parsed["answers"];
    const ctxRaw = parsed["context"];
    if (!answersRaw || typeof answersRaw !== "object" || Array.isArray(answersRaw)) return null;
    if (!ctxRaw || typeof ctxRaw !== "object" || Array.isArray(ctxRaw)) return null;
    const door = interest.purpose as EasyDoor;
    if (!DOORS.includes(door)) return null;
    const answers: Record<string, string> = {};
    for (const [k, v] of Object.entries(answersRaw as Record<string, unknown>)) {
      if (typeof v === "string") answers[k.slice(0, 60)] = v.slice(0, 500);
    }
    const c = ctxRaw as Record<string, unknown>;
    const str = (k: string) => (typeof c[k] === "string" ? (c[k] as string).slice(0, 100) : "");
    const ctx: GlobalContext = {
      region: str("region"),
      residence: str("residence"),
      nationality: str("nationality"),
      destinationRegion: str("destinationRegion"),
      destination: str("destination") || interest.destination || "any",
    };
    return { door, answers, ctx };
  } catch {
    return null;
  }
}

function favouriteFacts(item: SavedItem): { facts: DeadlineFeeFacts; url: string } {
  const key = item.refId.replace(/^(study|work|visit)-/, "");
  if (item.kind === "study") {
    const s = STUDY.find((x) => x.id === key || x.id === item.refId);
    if (s) return { facts: studyDeadlineFee(s), url: s.url };
  }
  if (item.kind === "work") {
    const j = JOB_CHANNELS.find((x) => x.id === key || x.id === item.refId);
    if (j) return { facts: jobDeadlineFee(j), url: j.url };
  }
  if (item.kind === "visit") {
    const g = GUIDES.find((x) => `visit-${x.destination}` === item.refId || x.destination === key);
    if (g) return { facts: guideDeadlineFee(g), url: g.links[0]?.url ?? "" };
  }
  if (item.kind === "hajj" || item.refId.includes("hajj") || item.refId.includes("umrah")) {
    return { facts: HAJJ_UMRAH_INFO_FACTS, url: "https://www.nusuk.sa/en/umrah-visa/" };
  }
  return {
    facts: genericDeadlineFee(
      item.deadline
        ? `Saved date ${item.deadline} — confirm this deadline on the exact official page before applying; dates change.`
        : "Deadline / apply timing is not confirmed for this saved item — check the exact official page before applying.",
      "Exact applying fee is not confirmed for this saved item — check the official page before paying. Never pay an agent.",
    ),
    url: "",
  };
}


/** Favourite -> its real ordered step chain (owner order 29 Dec 2026:
 *  links always step by step, all shown). */
function favouriteStepLinks(item: SavedItem, url: string, facts: DeadlineFeeFacts): OrderedStep[] {
  const key = item.refId.replace(/^(study|work|visit)-/, "");
  if (item.kind === "study") {
    const st = STUDY.find((x) => x.id === key || x.id === item.refId);
    if (st) return studyStepLinks(st);
  }
  if (item.kind === "work") {
    const j = JOB_CHANNELS.find((x) => x.id === key || x.id === item.refId);
    if (j) return jobStepLinks(j);
  }
  if (item.kind === "visit") {
    const g = GUIDES.find((x) => `visit-${x.destination}` === item.refId || x.destination === key);
    if (g) return guideStepLinks(g);
  }
  if (item.refId.includes("umrah")) return umrahStepLinks();
  if (item.kind === "hajj" || item.refId.includes("hajj")) return hajjPakistanStepLinks();
  return singleLinkStepLinks({ title: item.title, url, source: item.kind, facts });
}

const card = "rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-sm sm:p-6";
const btnPrimary = "flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-[#15803d] px-4 py-3 font-extrabold text-white disabled:opacity-50";
const btnGhost = "flex min-h-12 items-center justify-center gap-2 rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3 font-bold disabled:opacity-50";

export function AccountHome(props: {
  L: LFn;
  lang: Lang;
  signedIn: boolean;
  saved: SavedItem[];
  invalidate: () => void;
  compact?: boolean;
  onOpenGuide: (entry: GuideEntry) => void;
  onEditGuide: (entry: GuideEntry) => void;
  onNewGuide: () => void;
  onGoMyData?: () => void;
}) {
  const { L, lang } = props;
  const t = (q: [string, string, string, string]) => pick(lang, q);
  const queryClient = useQueryClient();
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [notice, setNotice] = useState("");

  const interests = useQuery({
    queryKey: ["my-interests", getSessionToken()],
    queryFn: () => api.getMyInterests({ token: getSessionToken() || undefined }),
    enabled: props.signedIn,
    staleTime: 30_000,
  });
  const inbox = useQuery({
    queryKey: ["my-inbox", getSessionToken()],
    queryFn: () => api.getMyInbox({ token: getSessionToken() || undefined }),
    enabled: props.signedIn,
    staleTime: 30_000,
  });

  const refreshAccount = () => {
    void queryClient.invalidateQueries({ queryKey: ["my-interests"] });
    void queryClient.invalidateQueries({ queryKey: ["my-inbox"] });
    props.invalidate();
  };
  const deleteInterest = useMutation({
    mutationFn: (id: number) => api.deleteInterest({ token: getSessionToken() || undefined, id }),
    onSuccess: () => {
      setConfirmDeleteId(null);
      setNotice(L("Saved Guide deleted. Your account, Favourites and applications were not touched.",
        "Saved Guide delete ho gaya. Aap ka account, Favourites aur applications mehfooz hain."));
      refreshAccount();
    },
    onError: (e) => setNotice(e instanceof Error ? e.message : L("Could not delete. Please try again.", "Delete nahi ho saka. Dobara koshish karein.")),
  });
  const markRead = useMutation({
    mutationFn: (args: { key?: string; all?: boolean }) =>
      api.markInboxRead({ token: getSessionToken() || undefined, key: args.key, all: args.all ?? false }),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["my-inbox"] }),
    onError: (e) => setNotice(e instanceof Error ? e.message : L("Could not mark read. Please try again.", "Read mark nahi ho saka. Dobara koshish karein.")),
  });
  const removeFavourite = useMutation({
    mutationFn: (item: SavedItem) => api.toggleSaved({
      token: getSessionToken() || undefined,
      kind: item.kind, refId: item.refId, title: item.title, deadline: item.deadline,
    }),
    onSuccess: () => { setNotice(L("Removed from Favourites.", "Favourites se hata diya.")); refreshAccount(); },
    onError: (e) => setNotice(e instanceof Error ? e.message : L("Could not remove. Please try again.", "Hataya nahi ja saka. Dobara koshish karein.")),
  });

  const interestRows = interests.data?.interests ?? [];
  const latest = interestRows[0];
  const latestEntry = latest ? guideEntryFromInterest(latest) : null;
  const inboxItems = inbox.data?.items ?? [];
  const unread = inbox.data?.unread ?? 0;

  if (props.compact) {
    if (!props.signedIn) return null;
    return (
      <section className={card} aria-label={L("Your account Guide, Favourites and inbox", "Aap ka account Guide, Favourites aur inbox")}>
        <h2 className="flex items-center gap-2 text-lg font-extrabold">
          <Sparkles size={20} aria-hidden className="text-[var(--gold)]" />
          {t(["Your account — Guide from your saved data", "Aap ka account — saved data se Guide", "آپ کا اکاؤنٹ — محفوظ ڈیٹا سے گائیڈ", "حسابك — الدليل من بياناتك المحفوظة"])}
        </h2>
        {latest && latestEntry ? (
          <p className="mt-1.5 text-[15px] leading-relaxed text-[var(--dim)]">
            {latest.purpose} · {latest.destination || L("any country", "koi bhi mulk")}
            {latest.homeCountry ? ` · ${L("home", "home")}: ${latest.homeCountry}` : ""}
          </p>
        ) : (
          <p className="mt-1.5 text-[15px] leading-relaxed text-[var(--dim)]">
            {L("Answer the simple questions once and your Guide will save in your account — every time it opens from your own data.",
              "Asaan sawalon ke jawab ek dafa dein, Guide account mein save ho jayega — har dafa aap ke apne data se khulega.")}
          </p>
        )}
        <div className="mt-3 grid gap-2 sm:grid-cols-3">
          {latestEntry && (
            <button type="button" className={btnPrimary} onClick={() => props.onOpenGuide(latestEntry)}>
              {L("Open my Guide", "Mera Guide kholein")}
            </button>
          )}
          <button type="button" className={btnGhost} onClick={() => props.onGoMyData?.()}>
            <Inbox size={18} aria-hidden />
            {L("My Inbox", "Mera Inbox")}{unread > 0 ? ` (${unread} ${L("unread", "unread")})` : ""}
          </button>
          <button type="button" className={btnGhost} onClick={() => props.onGoMyData?.()}>
            <Heart size={18} aria-hidden />
            {L("My Favourites", "Meri Favourites")} ({props.saved.length})
          </button>
        </div>
      </section>
    );
  }

  return (
    <div className="space-y-5">
      <section className={card} aria-label={L("My saved Guides from my account data", "Mere account data se saved Guides")}>
        <h2 className="flex items-center gap-2 text-xl font-extrabold">
          <Sparkles size={21} aria-hidden className="text-[var(--gold)]" />
          {t(["My Guide — from my saved account data", "Mera Guide — mere saved account data se", "میرا گائیڈ — میرے محفوظ اکاؤنٹ ڈیٹا سے", "دليلي — من بيانات حسابي المحفوظة"])}
        </h2>
        <p className="mt-1.5 text-[15px] leading-relaxed text-[var(--dim)]">
          {props.signedIn
            ? L("Every saved Guide below opens from your own answers. Edit answers to update it, or start a new Guide/data — your account, Favourites and applications stay safe.",
                "Neeche har saved Guide aap ke apne jawabon se khulta hai. Jawab edit karke update karein, ya naya Guide/data shuru karein — account, Favourites aur applications mehfooz rahenge.")
            : L("Login is optional. As a guest your Guide and Favourites stay on this device; login to keep them in your account on every device and receive matched updates in your inbox.",
                "Login optional hai. Guest ke tor par Guide aur Favourites is device par rehte hain; login karein to har device par account mein rahenge aur matched updates inbox mein milengi.")}
        </p>
        {notice && <p role="status" className="mt-3 rounded-2xl bg-[var(--surface2)] p-3.5 text-[14.5px] font-semibold leading-relaxed">{notice}</p>}
        {props.signedIn && interests.isPending && (
          <p role="status" className="mt-3 text-[15px] font-semibold text-[var(--dim)]">{L("Loading your saved Guides…", "Aap ke saved Guides load ho rahe hain…")}</p>
        )}
        {props.signedIn && !interests.isPending && interestRows.length === 0 && (
          <p className="mt-3 rounded-2xl bg-[var(--surface2)] p-4 text-[15px] leading-relaxed">
            {L("No saved Guide in your account yet. Start the simple questions — when your Guide opens, it saves here automatically.",
              "Account mein abhi koi saved Guide nahi. Asaan sawal shuru karein — Guide khulte hi yahan khud save ho jayega.")}
          </p>
        )}
        <div className="mt-4 space-y-3">
          {interestRows.map((interest) => {
            const entry = guideEntryFromInterest(interest);
            return (
              <article key={interest.id} className="rounded-2xl border border-[var(--border)] p-4">
                <h3 className="font-extrabold leading-snug">
                  {interest.purpose} · {interest.destination || L("any country", "koi bhi mulk")}
                </h3>
                <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">
                  {interest.homeCountry ? `${L("Home country", "Home mulk")}: ${interest.homeCountry} · ` : ""}
                  {L("Updated", "Update")}: {new Date(interest.updatedAt).toLocaleDateString()}
                  {" · "}{interest.alertConsent ? L("deadline alerts on", "deadline alerts on hain") : L("alerts off", "alerts off hain")}
                </p>
                {!entry && (
                  <p role="alert" className="mt-2 text-sm font-semibold leading-relaxed text-[var(--red)]">
                    {L("This saved record could not be read safely, so it will not open. Start a new Guide or delete this record.",
                      "Ye saved record mehfooz tareeqay se parha nahi ja saka, is liye nahi khulega. Naya Guide shuru karein ya ye record delete karein.")}
                  </p>
                )}
                <div className="mt-3 flex flex-wrap gap-2">
                  {entry && (
                    <button type="button" className={btnPrimary} onClick={() => props.onOpenGuide(entry)}>
                      {L("Open Guide from my data", "Mere data se Guide kholein")}
                    </button>
                  )}
                  {entry && (
                    <button type="button" className={btnGhost} onClick={() => props.onEditGuide(entry)}>
                      <PencilLine size={17} aria-hidden /> {L("Edit / update answers", "Jawab edit / update karein")}
                    </button>
                  )}
                  {confirmDeleteId === interest.id ? (
                    <>
                      <button type="button" disabled={deleteInterest.isPending}
                        className="flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-[#b91c1c] px-4 py-3 font-extrabold text-white disabled:opacity-50"
                        onClick={() => deleteInterest.mutate(interest.id)}>
                        {deleteInterest.isPending ? L("Deleting…", "Delete ho raha hai…") : L("Yes, delete this saved Guide", "Haan, ye saved Guide delete karein")}
                      </button>
                      <button type="button" className={btnGhost} onClick={() => setConfirmDeleteId(null)}>
                        {L("Keep it", "Rehne dein")}
                      </button>
                    </>
                  ) : (
                    <button type="button" className={btnGhost} onClick={() => setConfirmDeleteId(interest.id)}
                      aria-label={`${L("Delete saved Guide", "Saved Guide delete karein")}: ${interest.purpose} ${interest.destination}`}>
                      <Trash2 size={17} aria-hidden /> {L("Delete", "Delete")}
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
        <button type="button" className={`${btnGhost} mt-4 w-full`} onClick={props.onNewGuide}>
          <PlusCircle size={18} aria-hidden />
          {L("Start new Guide / new data", "Naya Guide / naya data shuru karein")}
        </button>
        <p className="mt-2 text-sm leading-relaxed text-[var(--dim)]">
          {L("New data with the same purpose and country updates that saved Guide; a different purpose or country creates another saved Guide. Nothing is deleted unless you tap Delete.",
            "Wohi purpose aur mulk ka naya data usi saved Guide ko update karega; alag purpose ya mulk se doosra saved Guide banega. Delete dabaye baghair kuch delete nahi hota.")}
        </p>
      </section>

      <section className={card} aria-label={L("My Favourites", "Meri Favourites")}>
        <h2 className="flex items-center gap-2 text-xl font-extrabold">
          <Heart size={21} aria-hidden className="text-[var(--red)]" />
          {t(["My Favourites", "Meri Favourites", "میری پسندیدہ", "مفضلتي"])} ({props.saved.length})
        </h2>
        <p className="mt-1.5 text-[15px] leading-relaxed text-[var(--dim)]">
          {props.signedIn
            ? L("Saved in your account — only you can see them, on any device where you sign in. Deadline and applying fee are shown with every favourite.",
                "Account mein saved hain — sirf aap dekh sakte hain, jis device par bhi sign in karein. Har favourite ke saath deadline aur applying fee dikhti hai.")
            : L("Saved on this device as a guest. Login and they move into your account. Deadline and applying fee are shown with every favourite.",
                "Guest ke tor par is device par saved hain. Login karein to account mein chale jayenge. Har favourite ke saath deadline aur applying fee dikhti hai.")}
        </p>
        {props.saved.length === 0 ? (
          <p className="mt-3 rounded-2xl bg-[var(--surface2)] p-4 text-[15px] leading-relaxed">
            {L("No Favourites yet. Tap “Add to Favourites” on any university, job, visit route or option and it will appear here.",
              "Abhi koi Favourite nahi. Kisi university, job, visit route ya option par “Favourites mein dalen” dabayein, woh yahan aa jayega.")}
          </p>
        ) : (
          <div className="mt-4 space-y-3">
            {props.saved.map((item) => {
              const { facts, url } = favouriteFacts(item);
              return (
                <article key={`${item.kind}-${item.refId}`} className="rounded-2xl border border-[var(--border)] p-4">
                  <p className="text-xs font-extrabold uppercase tracking-wide text-[var(--dim)]">{item.kind}</p>
                  <h3 className="mt-1 font-extrabold leading-snug">{item.title}</h3>
                  <DeadlineFeeBox facts={facts} lang={lang} compact className="mt-3" />
                  <StepByStepLinks lang={lang} className="mt-3" steps={favouriteStepLinks(item, url, facts)} />
                  <div className="mt-3 flex flex-wrap gap-2">
                    {url && (
                      <a href={url} target="_blank" rel="noreferrer" className={btnPrimary}
                        aria-label={`${L("Open official site", "Official site kholein")}: ${item.title}`}>
                        {L("Official site", "Official site")} <ExternalLink size={16} aria-hidden />
                      </a>
                    )}
                    <button type="button" disabled={removeFavourite.isPending} className={btnGhost}
                      onClick={() => removeFavourite.mutate(item)}
                      aria-label={`${L("Remove from Favourites", "Favourites se hatayein")}: ${item.title}`}>
                      <BookmarkCheck size={17} aria-hidden /> {L("Remove", "Hatayein")}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <section className={card} aria-label={L("My Inbox mailbox", "Mera Inbox mailbox")}>
        <h2 className="flex flex-wrap items-center gap-2 text-xl font-extrabold">
          <Inbox size={21} aria-hidden className="text-[var(--accent)]" />
          {t(["My Inbox — updates for my account", "Mera Inbox — mere account ki updates", "میرا ان باکس — میرے اکاؤنٹ کی اپڈیٹس", "صندوق الوارد — تحديثات حسابي"])}
          {unread > 0 && (
            <span className="rounded-full bg-[#b91c1c] px-2.5 py-1 text-xs font-extrabold text-white">
              {unread} {L("unread", "unread")}
            </span>
          )}
        </h2>
        {!props.signedIn ? (
          <StructuredText force className="mt-2 rounded-2xl bg-[var(--surface2)] p-4 text-[15px] leading-relaxed" text={L("Login (optional) to get your own mailbox here: official updates matched to your saved Guide, Favourites and profile will show in this inbox with read/unread. Without login, everything else still works and the public Updates page stays open.",
              "Login (optional) karein to yahan aap ka apna mailbox milega: saved Guide, Favourites aur profile se matched official updates is inbox mein read/unread ke saath dikhengi. Login ke baghair baaki sab chalta hai aur public Updates page khula rehta hai.")} />
        ) : (
          <>
            <p className="mt-1.5 flex items-start gap-2 text-[15px] leading-relaxed text-[var(--dim)]">
              <BellRing size={18} aria-hidden className="mt-0.5 shrink-0" />
              <span>
                {L("Only real official updates matched to your own account details show here. Email sending starts only when the owner connects an email provider and you have given alert consent — this inbox inside Viyora works now and never claims an email was sent.",
                  "Yahan sirf asal official updates dikhti hain jo aap ke apne account details se match hon. Email bhejna tab shuru hoga jab owner email provider connect kare aur aap ne alert consent di ho — Viyora ke andar ye inbox abhi chalta hai aur kabhi jhoota email-sent nahi kehta.")}
              </span>
            </p>
            {inbox.isPending && (
              <p role="status" className="mt-3 text-[15px] font-semibold text-[var(--dim)]">{L("Loading your inbox…", "Aap ka inbox load ho raha hai…")}</p>
            )}
            {!inbox.isPending && inboxItems.length === 0 && (
              <p className="mt-3 rounded-2xl bg-[var(--surface2)] p-4 text-[15px] leading-relaxed">
                {inbox.data?.hasBasis
                  ? L("No matched official update for your account details right now. When a deadline, fee or rule for your Guide/Favourites changes, it will appear here.",
                      "Aap ke account details ke liye abhi koi matched official update nahi. Jab aap ke Guide/Favourites ki deadline, fee ya rule badlegi, woh yahan aa jayegi.")
                  : L("Your inbox is empty because no Guide, Favourite or preferred country is saved yet. Complete your Guide or add a Favourite and matched updates will show here.",
                      "Inbox khaali hai kyunke abhi koi Guide, Favourite ya preferred country save nahi. Guide mukammal karein ya Favourite dalen, matched updates yahan dikhengi.")}
              </p>
            )}
            {unread > 0 && (
              <button type="button" disabled={markRead.isPending} className={`${btnGhost} mt-3`}
                onClick={() => markRead.mutate({ all: true })}>
                <MailOpen size={17} aria-hidden />
                {markRead.isPending ? L("Marking…", "Mark ho raha hai…") : L("Mark all read", "Sab read mark karein")}
              </button>
            )}
            <div className="mt-4 space-y-3">
              {inboxItems.map((item: InboxItem) => {
                const baseFacts = factsForOfficialUrl(item.url, item.category);
                const facts = item.status === "closed"
                  ? { deadline: `Official update says CLOSED — do not apply/pay. ${baseFacts.deadline}`, applicationFee: baseFacts.applicationFee }
                  : baseFacts;
                return (
                  <article key={item.key}
                    className={`rounded-2xl border p-4 ${item.read ? "border-[var(--border)]" : "border-[#a67c1f]/70 bg-[#a67c1f]/5"}`}>
                    <div className="flex flex-wrap gap-1.5">
                      <span className={`rounded-full px-2.5 py-1 text-xs font-extrabold ${item.read ? "bg-[var(--surface2)]" : "bg-[#b91c1c] text-white"}`}>
                        {item.read ? L("Read", "Read") : L("Unread", "Unread")}
                      </span>
                      <span className="rounded-full bg-[var(--surface2)] px-2.5 py-1 text-xs font-extrabold">{item.category}</span>
                      {item.country && <span className="rounded-full bg-[var(--surface2)] px-2.5 py-1 text-xs font-extrabold">{item.country}</span>}
                      <span className="rounded-full bg-[var(--surface2)] px-2.5 py-1 text-xs font-extrabold">{item.status}</span>
                    </div>
                    <p className="mt-2 text-sm font-semibold leading-relaxed text-[var(--dim)]">
                      {L("Why this is in your inbox", "Ye aap ke inbox mein kyun hai")}: {item.matchReason}
                    </p>
                    <DeadlineFeeBox facts={facts} lang={lang} compact className="mt-3" />
                    <StepByStepLinks lang={lang} className="mt-3" steps={singleLinkStepLinks({ title: item.title, url: item.url, source: item.source, facts })} />
                    <a href={item.url} target="_blank" rel="noreferrer"
                      onClick={() => { if (!item.read) markRead.mutate({ key: item.key }); }}
                      className="mt-3 block text-[17px] font-bold leading-snug underline decoration-[#a67c1f] decoration-2 underline-offset-2">
                      {item.title}
                    </a>
                    {item.snippet && <StructuredText text={item.snippet} className="mt-1.5 text-[15px] text-[var(--dim)]" />}
                    <p className="mt-2 text-sm text-[var(--dim)]">
                      {L("Source", "Source")}: {item.source} · {new Date(item.fetchedAt).toLocaleDateString()}
                    </p>
                    {!item.read && (
                      <button type="button" disabled={markRead.isPending} className={`${btnGhost} mt-3`}
                        onClick={() => markRead.mutate({ key: item.key })}
                        aria-label={`${L("Mark read", "Read mark karein")}: ${item.title}`}>
                        <MailOpen size={17} aria-hidden /> {L("Mark read", "Read mark karein")}
                      </button>
                    )}
                  </article>
                );
              })}
            </div>
          </>
        )}
      </section>
    </div>
  );
}
