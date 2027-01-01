import { useEffect, useState } from "react";
import { ChevronRight, Clock3, Trash2 } from "lucide-react";
import { fmtDate, isRtl, localeForLang, type Lang } from "./i18n";
import { deadlineChipKind } from "./compare";
import { JOB_CHANNELS, STUDY, displayTitle, effectiveDeadline, effectiveStatus, laterDeadlineOpen } from "./catalogue";
import { GUIDES } from "./visa-data";
import { DeadlineFeeBox, genericDeadlineFee, guideDeadlineFee, jobDeadlineFee, studyDeadlineFee, type DeadlineFeeFacts } from "./deadline-fee";
import { FlagCircle } from "./flag-circle";
import { countryIso, flagEmoji } from "./global-flow";
import { scopedGet, scopedRemove, scopedSet } from "./device-owner";

/* Recently viewed (26 Dec 2026, compare shift — ApplyBoard-style
   "last viewed" gap, our own way): when the user opens/chooses an
   option in the Guide, it is remembered ON THIS DEVICE ONLY
   (localStorage, works for guests, never sent to the server) so a
   closed tab or forgotten option is one tap away on the home page.
   Stored per item: option title, country, purpose/category, the
   verified deadline (only when the catalogue states one) and the
   route id needed to reopen the same Guide option. Never a name,
   document, passport or any number. Hajj/Umrah stays on its own
   page and is never recorded here. Max 8, newest first; viewing an
   option again moves it to the top; Clear wipes the list. Guidance
   only — reopening shows the same Guide; the user still applies
   and pays themselves on the official website. */

export type RecentPurpose =
  | "study" | "work" | "visit" | "business" | "family" | "medical" | "transit";

export interface RecentlyViewedItem {
  /** Route id to reopen the same Guide option: "<purpose>:<option key>". */
  routeId: string;
  title: string;
  country: string;
  purpose: RecentPurpose;
  /** Verified catalogue deadline (ISO date) or null = check official. */
  deadline: string | null;
  deadlineStatus?: string;
  deadlineChipLabel?: string;
  viewedAt: number;
}

const LS_KEY = "viyora-recently-viewed-v1";
const EVENT = "viyora-recently-viewed-changed";
const MAX_ITEMS = 8;
const PURPOSES: RecentPurpose[] = [
  "study", "work", "visit", "business", "family", "medical", "transit",
];

export function loadRecentlyViewed(): RecentlyViewedItem[] {
  try {
    const raw = scopedGet(LS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((x): x is RecentlyViewedItem => {
        if (!x || typeof x !== "object") return false;
        const i = x as Partial<RecentlyViewedItem>;
        return typeof i.routeId === "string" && i.routeId.length > 0
          && typeof i.title === "string" && i.title.trim().length > 0
          && typeof i.country === "string"
          && PURPOSES.includes(i.purpose as RecentPurpose)
          && (i.deadline === null || typeof i.deadline === "string");
      })
      .slice(0, MAX_ITEMS)
      .map((item) => {
        /* Heal stale stored records from the current catalogue: a
           deadline change (or removal, e.g. ADB-JSP becoming
           institution-dependent with deadline null) must update an
           old Recently Viewed chip/title, never show the old date. */
        const key = item.routeId.includes(":") ? item.routeId.slice(item.routeId.indexOf(":") + 1) : item.routeId;
        if (item.purpose === "study") {
          const s = STUDY.find((x) => x.id === key);
          if (s) return { ...item, title: displayTitle(s), country: s.country, deadline: effectiveDeadline(s), deadlineStatus: effectiveStatus(s), deadlineChipLabel: laterDeadlineOpen(s) ? s.laterDeadlineChipLabel : s.deadlineChipLabel };
        }
        if (item.purpose === "work") {
          const j = JOB_CHANNELS.find((x) => x.id === key);
          if (j) return { ...item, title: j.title, country: j.countries[0] ?? item.country, deadline: null, deadlineStatus: "check" };
        }
        if (item.purpose === "visit") {
          const g = GUIDES.find((x) => x.destination === item.country || `visit-${x.destination}` === key);
          if (g) return { ...item, country: g.destination, deadline: null, deadlineStatus: "check" };
        }
        return item;
      });
  } catch {
    return [];
  }
}

export function recordRecentlyViewed(item: {
  routeId: string;
  title: string;
  country: string;
  purpose: string;
  deadline?: string | null;
  deadlineStatus?: string;
}): void {
  if (!PURPOSES.includes(item.purpose as RecentPurpose)) return; // Hajj/Umrah excluded
  const title = item.title.trim().slice(0, 200);
  if (!title || !item.routeId) return;
  const entry: RecentlyViewedItem = {
    routeId: item.routeId.slice(0, 300),
    title,
    country: item.country.trim().slice(0, 80),
    purpose: item.purpose as RecentPurpose,
    deadline: item.deadline && /^\d{4}-\d{2}-\d{2}$/.test(item.deadline) ? item.deadline : null,
    deadlineStatus: item.deadlineStatus?.slice(0, 40),
    viewedAt: Date.now(),
  };
  try {
    const next = [entry, ...loadRecentlyViewed().filter((x) => x.routeId !== entry.routeId)]
      .slice(0, MAX_ITEMS);
    scopedSet(LS_KEY, JSON.stringify(next));
    window.dispatchEvent(new Event(EVENT));
  } catch { /* private mode — the Guide still works, nothing is kept */ }
}

export function clearRecentlyViewed(): void {
  try {
    scopedRemove(LS_KEY);
    window.dispatchEvent(new Event(EVENT));
  } catch { /* ignore */ }
}

/* Heading/buttons in every ready language (26 Dec 2026): English,
   Roman Urdu, Urdu script and Arabic first, then the other 21 ready
   languages — no English leakage. Catalogue option titles stay in
   their verified English (stated banner policy); country names too. */
interface Strings {
  heading: string;
  clear: string;
  openAgain: string;
  checkOfficial: string;
  closed: string;
  closingSoon: string;
  deadlineToday: string;
  daysLeft: string;
  purposes: Record<RecentPurpose, string>;
}

const S = (
  heading: string, clear: string, openAgain: string, checkOfficial: string,
  closed: string, closingSoon: string, deadlineToday: string, daysLeft: string,
  study: string, work: string, visit: string, business: string,
  family: string, medical: string, transit: string,
): Strings => ({
  heading, clear, openAgain, checkOfficial, closed, closingSoon,
  deadlineToday, daysLeft,
  purposes: { study, work, visit, business, family, medical, transit },
});

const STRINGS: Record<Lang, Strings> = {
  en: S("Recently viewed", "Clear", "Open again", "Check official page", "CLOSED", "Closing soon", "Deadline today", "days left", "Study", "Job", "Visit", "Business", "Family / Spouse", "Medical", "Transit"),
  "ur-roman": S("Haal hi mein dekha gaya", "Clear karein", "Dobara kholein", "Official page check karein", "BAND", "Jald band ho raha hai", "Deadline aaj hai", "din baqi", "Study", "Job", "Visit", "Business / Karobar", "Family / Spouse", "Medical / Ilaaj", "Transit / Guzarna"),
  ur: S("حال ہی میں دیکھا گیا", "صاف کریں", "دوبارہ کھولیں", "سرکاری صفحہ دیکھیں", "بند", "جلد بند ہو رہا ہے", "آخری تاریخ آج ہے", "دن باقی", "اسٹڈی", "جاب", "وزٹ", "کاروبار", "خاندان / شریک حیات", "طبی / علاج", "ٹرانزٹ / گزرنا"),
  ar: S("شوهد مؤخراً", "مسح", "افتح مجدداً", "تحقق من الصفحة الرسمية", "مغلق", "يُغلق قريباً", "الموعد النهائي اليوم", "يوم متبقٍ", "الدراسة", "العمل", "الزيارة", "الأعمال", "العائلة / الزوج", "العلاج الطبي", "العبور / الترانزيت"),
  bn: S("সম্প্রতি দেখা", "মুছুন", "আবার খুলুন", "অফিসিয়াল পেজ দেখুন", "বন্ধ", "শীঘ্রই বন্ধ হচ্ছে", "আজ শেষ তারিখ", "দিন বাকি", "পড়াশোনা", "চাকরি", "ভিজিট", "ব্যবসা", "পরিবার / স্বামী-স্ত্রী", "চিকিৎসা", "ট্রানজিট"),
  id: S("Baru dilihat", "Hapus", "Buka lagi", "Cek halaman resmi", "DITUTUP", "Segera ditutup", "Batas akhir hari ini", "hari tersisa", "Studi", "Pekerjaan", "Kunjungan", "Bisnis", "Keluarga / Pasangan", "Medis", "Transit"),
  hi: S("हाल ही में देखा गया", "साफ़ करें", "फिर खोलें", "आधिकारिक पेज देखें", "बंद", "जल्द बंद हो रहा है", "आज अंतिम तिथि", "दिन शेष", "अध्ययन", "नौकरी", "विज़िट", "व्यवसाय", "परिवार / जीवनसाथी", "चिकित्सा", "ट्रांज़िट"),
  tr: S("Son görüntülenenler", "Temizle", "Tekrar aç", "Resmi sayfayı kontrol edin", "KAPALI", "Yakında kapanıyor", "Son tarih bugün", "gün kaldı", "Eğitim", "İş", "Ziyaret", "İş / Ticaret", "Aile / Eş", "Tıbbi", "Transit"),
  fr: S("Récemment consulté", "Effacer", "Rouvrir", "Voir la page officielle", "FERMÉ", "Ferme bientôt", "Échéance aujourd'hui", "jours restants", "Études", "Emploi", "Visite", "Affaires", "Famille / Conjoint", "Médical", "Transit"),
  ha: S("An duba kwanan nan", "Share", "Buɗe kuma", "Duba shafin hukuma", "AN RUFE", "Zai rufe nan ba da jimawa ba", "Ranar ƙarshe yau", "kwanaki sun rage", "Karatu", "Aiki", "Ziyara", "Kasuwanci", "Iyali / Miji ko Mata", "Lafiya", "Wucewa"),
  ps: S("په دې وروستیو کې کتل شوي", "پاک کړئ", "بیا پرانیزئ", "رسمي پاڼه وګورئ", "تړل شوی", "ژر تړل کېږي", "وروستۍ نېټه نن ده", "ورځې پاتې دي", "زده کړه", "دنده", "لیدنه", "سوداګري", "کورنۍ / مېړه یا ښځه", "طبي", "ټرانزیټ"),
  pa: S("ਹਾਲ ਹੀ ਵਿੱਚ ਵੇਖਿਆ", "ਸਾਫ਼ ਕਰੋ", "ਫਿਰ ਖੋਲ੍ਹੋ", "ਅਧਿਕਾਰਤ ਪੰਨਾ ਵੇਖੋ", "ਬੰਦ", "ਜਲਦੀ ਬੰਦ ਹੋ ਰਿਹਾ ਹੈ", "ਆਖਰੀ ਤਾਰੀਖ਼ ਅੱਜ ਹੈ", "ਦਿਨ ਬਾਕੀ", "ਪੜ੍ਹਾਈ", "ਨੌਕਰੀ", "ਵਿਜ਼ਿਟ", "ਕਾਰੋਬਾਰ", "ਪਰਿਵਾਰ / ਜੀਵਨ ਸਾਥੀ", "ਮੈਡੀਕਲ", "ਟ੍ਰਾਂਜ਼ਿਟ"),
  sd: S("تازو ڏٺل", "صاف ڪريو", "ٻيهر کوليو", "سرڪاري صفحو ڏسو", "بند", "جلد بند ٿي رهيو آهي", "آخري تاريخ اڄ آهي", "ڏينهن باقي", "پڙهائي", "نوڪري", "وزٽ", "ڪاروبار", "خاندان / جيون ساٿي", "طبي", "ٽرانزٽ"),
  es: S("Visto recientemente", "Borrar", "Abrir de nuevo", "Consulta la página oficial", "CERRADO", "Cierra pronto", "Fecha límite hoy", "días restantes", "Estudios", "Empleo", "Visita", "Negocios", "Familia / Cónyuge", "Médico", "Tránsito"),
  de: S("Zuletzt angesehen", "Löschen", "Erneut öffnen", "Offizielle Seite prüfen", "GESCHLOSSEN", "Schließt bald", "Frist heute", "Tage übrig", "Studium", "Arbeit", "Besuch", "Geschäft", "Familie / Ehepartner", "Medizinisch", "Transit"),
  ja: S("最近見たもの", "消去", "もう一度開く", "公式ページを確認", "終了", "まもなく終了", "今日が締切", "日残り", "留学", "仕事", "訪問", "ビジネス", "家族／配偶者", "医療", "トランジット"),
  zh: S("最近查看", "清除", "再次打开", "查看官方页面", "已关闭", "即将关闭", "今天截止", "天剩余", "留学", "工作", "访问", "商务", "家庭／配偶", "医疗", "过境"),
  ko: S("최근 본 항목", "지우기", "다시 열기", "공식 페이지 확인", "마감", "곧 마감", "오늘 마감", "일 남음", "유학", "일자리", "방문", "사업", "가족 / 배우자", "의료", "환승"),
  it: S("Visti di recente", "Cancella", "Apri di nuovo", "Controlla la pagina ufficiale", "CHIUSO", "Chiude presto", "Scadenza oggi", "giorni rimasti", "Studio", "Lavoro", "Visita", "Affari", "Famiglia / Coniuge", "Medico", "Transito"),
  pt: S("Vistos recentemente", "Limpar", "Abrir novamente", "Veja a página oficial", "FECHADO", "Fecha em breve", "Prazo hoje", "dias restantes", "Estudos", "Emprego", "Visita", "Negócios", "Família / Cônjuge", "Médico", "Trânsito"),
  ru: S("Недавно просмотрено", "Очистить", "Открыть снова", "Проверьте официальную страницу", "ЗАКРЫТО", "Скоро закрывается", "Срок сегодня", "дней осталось", "Учёба", "Работа", "Визит", "Бизнес", "Семья / супруг(а)", "Медицина", "Транзит"),
  fa: S("اخیراً دیده‌شده", "پاک کردن", "دوباره باز کنید", "صفحه رسمی را بررسی کنید", "بسته شده", "به‌زودی بسته می‌شود", "مهلت امروز است", "روز مانده", "تحصیل", "کار", "دیدار", "تجارت", "خانواده / همسر", "پزشکی", "ترانزیت"),
  th: S("ดูล่าสุด", "ล้าง", "เปิดอีกครั้ง", "ดูหน้าเว็บทางการ", "ปิดแล้ว", "ใกล้ปิด", "หมดเขตวันนี้", "วันเหลือ", "เรียน", "งาน", "เยี่ยมเยียน", "ธุรกิจ", "ครอบครัว / คู่สมรส", "การแพทย์", "ทรานซิต"),
  vi: S("Đã xem gần đây", "Xóa", "Mở lại", "Xem trang chính thức", "ĐÃ ĐÓNG", "Sắp đóng", "Hạn chót hôm nay", "ngày còn lại", "Du học", "Việc làm", "Thăm", "Kinh doanh", "Gia đình / Vợ chồng", "Y tế", "Quá cảnh"),
  tl: S("Kamakailang tiningnan", "Burahin", "Buksan ulit", "Tingnan ang opisyal na page", "SARADO", "Magsasara na", "Deadline ngayon", "araw na natitira", "Pag-aaral", "Trabaho", "Pagbisita", "Negosyo", "Pamilya / Asawa", "Medikal", "Transit"),
};

function recentFacts(item: RecentlyViewedItem): DeadlineFeeFacts {
  const key = item.routeId.includes(":") ? item.routeId.slice(item.routeId.indexOf(":") + 1) : item.routeId;
  if (item.purpose === "study") { const s = STUDY.find((x) => x.id === key); if (s) return studyDeadlineFee(s); }
  if (item.purpose === "work") { const j = JOB_CHANNELS.find((x) => x.id === key); if (j) return jobDeadlineFee(j); }
  if (item.purpose === "visit") { const g = GUIDES.find((x) => x.destination === item.country || `visit-${x.destination}` === key); if (g) return guideDeadlineFee(g); }
  return genericDeadlineFee(
    `Deadline / apply timing for this ${item.purpose} route in ${item.country || "the selected country"} is not confirmed here — check the exact official page before applying.`,
    `Exact applying fee for this ${item.purpose} route is not confirmed here — check the official page before paying. Never pay an agent.`,
  );
}

export function RecentlyViewedSection(props: {
  lang: Lang;
  onOpen: (item: RecentlyViewedItem) => void;
}) {
  const [items, setItems] = useState<RecentlyViewedItem[]>(() => loadRecentlyViewed());
  useEffect(() => {
    const reload = () => setItems(loadRecentlyViewed());
    reload();
    window.addEventListener(EVENT, reload);
    window.addEventListener("storage", reload);
    return () => {
      window.removeEventListener(EVENT, reload);
      window.removeEventListener("storage", reload);
    };
  }, []);
  /* No history = no section at all: the home page stays simple
     (Step 1 + 4 big buttons + More) until the user views an option. */
  if (items.length === 0) return null;
  const s = STRINGS[props.lang] ?? STRINGS.en;
  const rtl = isRtl(props.lang);
  return (
    <section aria-label={s.heading}
      className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-sm sm:p-5">
      <div className="flex items-center gap-2">
        <Clock3 size={20} aria-hidden className="shrink-0 text-[var(--accent)]" />
        <h2 className="min-w-0 flex-1 text-lg font-extrabold leading-tight">{s.heading}</h2>
        <button type="button"
          onClick={() => { clearRecentlyViewed(); setItems([]); }}
          aria-label={`${s.clear} — ${s.heading}`}
          className="flex min-h-11 shrink-0 items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm font-bold">
          <Trash2 size={16} aria-hidden />
          {s.clear}
        </button>
      </div>
      <ul className="mt-3 space-y-2">
        {items.map((item) => {
          const { kind, days } = deadlineChipKind(item.deadline, item.deadlineStatus);
          const chipText = item.deadlineChipLabel && kind !== "closed" ? item.deadlineChipLabel
            : kind === "closed" ? s.closed
            : kind === "today" ? s.deadlineToday
            : kind === "closing-soon" ? `${s.closingSoon} — ${days ?? 0} ${s.daysLeft}`
            : kind === "days" ? `${days ?? 0} ${s.daysLeft}`
            : s.checkOfficial;
          const chipTone = kind === "closed"
            ? "bg-[#b3261e] text-white"
            : kind === "closing-soon" || kind === "today"
              ? "bg-[#b3261e]/12 text-[var(--red)]"
              : kind === "days"
                ? "bg-[#15803d]/15 text-[var(--teal)]"
                : "bg-[#a67c1f]/20 text-[var(--amber)]";
          /* Older stored items may carry a multi-country list from a
             work channel; show its first country (the one reopening
             uses) so the row and flag stay single-country. */
          const displayCountry = item.country.split(",")[0]?.trim() ?? "";
          const meta = [s.purposes[item.purpose], displayCountry].filter(Boolean).join(" · ");
          return (
            <li key={item.routeId}>
              <button type="button" onClick={() => props.onOpen(item)}
                aria-label={`${s.openAgain}: ${item.title}${meta ? ` — ${meta}` : ""}`}
                className="flex min-h-[56px] w-full items-center gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-3 text-start shadow-sm">
                {displayCountry ? (
                  <FlagCircle iso={countryIso(displayCountry)} fallback={flagEmoji(displayCountry)}
                    size={40} className="shrink-0 ring-1 ring-[var(--border)]" />
                ) : (
                  <span aria-hidden className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--surface2)] text-lg">🌍</span>
                )}
                <span className="min-w-0 flex-1">
                  <span className="block break-words text-[15px] font-bold leading-snug">{item.title}</span>
                  {meta && (
                    <span className="mt-0.5 block break-words text-sm font-medium leading-snug text-[var(--dim)]">{meta}</span>
                  )}
                  <span className="mt-1.5 flex flex-wrap items-center gap-1.5">
                    <span className={`inline-flex max-w-full items-center rounded-full px-2.5 py-1 text-xs font-extrabold leading-snug ${chipTone}`}>
                      <span className="min-w-0 break-words">{chipText}</span>
                    </span>
                    {item.deadline && kind !== "check" && (
                      <span className="text-xs font-semibold text-[var(--dim)]">
                        {fmtDate(item.deadline, localeForLang(props.lang))}
                      </span>
                    )}
                  </span>
                  <span className="mt-2 block"><DeadlineFeeBox facts={recentFacts(item)} lang={props.lang} compact /></span>
                </span>
                <ChevronRight size={20} aria-hidden
                  className={`shrink-0 text-[var(--dim)] ${rtl ? "rotate-180" : ""}`} />
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
