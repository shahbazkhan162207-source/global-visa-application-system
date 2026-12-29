import { useEffect, useState } from "react";
import {
  AlertTriangle, Baby, CircleHelp, Volume2, BedDouble, Calculator, CalendarClock, CheckCircle2, Download,
  ExternalLink, HeartHandshake, Minus, MoonStar, Plus, ShieldAlert, ShieldCheck, TrainFront, Wallet, X
} from "lucide-react";
import { fmtDate, fmtMoney, localeForLang, pick, profileFor, type Lang, type Quad, speechLangFor } from "./i18n";
import { CompareButton, CompareTray, useCompare, type CompareItem, type CompareLabels } from "./compare";
import { PopupForm } from "./popup-form";
import { HotelDirectory, MyHajjPlan, OperatorPayCheck } from "./hajj-hotels";
import { DeadlineFeeBox, HAJJ_PAKISTAN_FACTS, HAJJ_UMRAH_INFO_FACTS, HOTEL_BOOKING_FACTS, UMRAH_OFFICIAL_FACTS } from "./deadline-fee";
import { StepByStepLinks, hajjPakistanStepLinks, umrahStepLinks } from "./step-links";
import { StructuredText } from "./structured-text";

// Guidance only. No booking, payment, submission, document collection,
// partnership or paid ranking. Every CTA shows the full official domain.
const SRC = {
  mora: "https://www.mora.gov.pk/LatestNews",
  moraApply: "https://hajj.mora.gov.pk/login",
  nusuk: "https://www.nusuk.sa/en/",
  nusukUmrahVisa: "https://www.nusuk.sa/en/umrah-visa/",
  rawdah: "https://www.nusuk.sa/en/service/rawdah-permit/",
  ksaVisaUmrah: "https://ksavisa.sa/visa/umrah/details",
  hajPermit: "https://haj.gov.sa/en/E-Services/Umrah-Permit-Application?sc_lang=en",
  umrahGuide: "https://haj.gov.sa/-/media/Project/HAJJ/PDF-and-FILES/Awareness-Guides/UMRAH-VISIT-GUIDE/English/EN-Umrah-visit-Guide.pdf",
  hajjGuide: "https://haj.gov.sa/-/media/Project/HAJJ/PDF-and-FILES/Awareness-Guides/HAJJ-GUIDE/en-hajj-guide.pdf",
  things: "https://haj.gov.sa/en/Umrah/Things-To-Remember?id=7",
};

const card = "rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-sm sm:p-6";
const inputCls = "w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-3 text-base outline-none focus:border-[#a67c1f]";

function FactMeta({ source, url, checked, lang }: { source: string; url: string; checked: string; lang: Lang }) {
  const t = (q: Quad) => pick(lang, q);
  const facts = url.includes("mora.gov.pk") ? HAJJ_PAKISTAN_FACTS : UMRAH_OFFICIAL_FACTS;
  return (
    <div className="mt-3">
      <DeadlineFeeBox facts={facts} lang={lang} compact />
      <p className="mt-2 text-xs leading-relaxed text-[var(--dim)]">
      {t(["Source", "Source", "ماخذ", "المصدر"])}:{" "}
      <a href={url} target="_blank" rel="noreferrer" className="font-bold underline decoration-[#a67c1f] decoration-2 underline-offset-2">{source}</a>
      {" · "}{t(["Last verified", "Last verified", "آخری تصدیق", "آخر تحقق"])} {checked}
      {" · "}{t(["Verify again on the official site before paying anyone.", "Kisi ko pay karne se pehle official site par dobara verify karein.", "کسی کو ادائیگی سے پہلے سرکاری ویب سائٹ پر دوبارہ تصدیق کریں۔", "تحقق مجدداً من الموقع الرسمي قبل الدفع لأي شخص."])}
      </p>
    </div>
  );
}

function OfficialLink({ href, children }: { href: string; children: React.ReactNode }) {
  const domain = href.replace(/^https?:\/\//, "").replace(/\/$/, "");
  return (
    <a href={href} target="_blank" rel="noreferrer"
      className="flex items-center justify-between gap-3 rounded-2xl bg-[#1d4ed8] px-4 py-3.5 font-bold text-white dark:bg-[#a67c1f] dark:text-[#0b1220]">
      <span>{children}<span className="block text-xs font-semibold opacity-80" dir="ltr">{domain}</span></span>
      <ExternalLink size={17} className="shrink-0" aria-hidden />
    </a>
  );
}

/* Hajj 2027 reopening countdown. Reopens 21 Dec 2026 10:00 PKT
   (= 05:00 UTC, MoRA notice 18/12/2026 on mora.gov.pk/LatestNews,
   rechecked 21 Dec 2026 on mora.gov.pk/LatestNews — top notice dated
   17 Dec 2026, reopening 21.12.2026). Before that moment this counts down;
   after it, the banner itself switches to "registration is open" —
   date logic only, never a fake live seat count (seat count and
   closing date were not announced). */
const HAJJ_REOPEN_UTC = Date.UTC(2026, 11, 21, 5, 0, 0);
/* Honest expiry (28 Dec 2026 audit): MoRA announced no closing date,
   so "open" must not stay hardcoded forever. 21 days after reopening
   (few refund seats, FCFS) the banner switches to "verify on MoRA"
   unless a fresh official check updates HAJJ_VERIFIED_UNTIL. */
const HAJJ_VERIFIED_UNTIL_UTC = Date.UTC(2027, 0, 11, 5, 0, 0);
function HajjReopenCountdown({ lang }: { lang: Lang }) {
  const t = (q: Quad) => pick(lang, q);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 15_000);
    return () => clearInterval(id);
  }, []);
  const diff = HAJJ_REOPEN_UTC - now;
  if (diff > 0) {
    const totalMinutes = Math.floor(diff / 60_000);
    const days = Math.floor(totalMinutes / 1440);
    const hours = Math.floor((totalMinutes % 1440) / 60);
    const minutes = totalMinutes % 60;
    const when = days > 0
      ? `${days} ${t(["day(s)", "din", "دن", "يوم"])}, ${hours} ${t(["hour(s)", "ghantay", "گھنٹے", "ساعة"])}, ${minutes} ${t(["minute(s)", "minute", "منٹ", "دقيقة"])}`
      : `${hours} ${t(["hour(s)", "ghantay", "گھنٹے", "ساعة"])}, ${minutes} ${t(["minute(s)", "minute", "منٹ", "دقيقة"])}`;
    return (
      <p className="mt-3 rounded-2xl bg-[#1d4ed8] p-4 text-center text-white" role="status">
        <span className="flex items-center justify-center gap-2 text-sm font-extrabold uppercase tracking-wide text-[#d9b45c]">
          <CalendarClock size={18} aria-hidden />
          {t(["Registration reopens in", "Registration dobara khulne mein baaki", "رجسٹریشن دوبارہ کھلنے میں باقی", "يُعاد فتح التسجيل خلال"])}
        </span>
        <span className="mt-1 block text-2xl font-extrabold">{when}</span>
        <span className="mt-1 block text-sm text-white/85">
          {t(["21 December 2026, 10:00am Pakistan time — be ready in the official Pak Hajj app / hajj.mora.gov.pk. Seats are few and first-come, first-served.",
              "21 December 2026, subah 10:00 Pakistan time — official Pak Hajj app / hajj.mora.gov.pk mein tayyar rahein. Seats chand hain aur first-come, first-served hain.",
              "21 دسمبر 2026، صبح 10:00 پاکستان وقت — سرکاری Pak Hajj ایپ / hajj.mora.gov.pk میں تیار رہیں۔ سیٹیں چند ہیں اور پہلے آئیے پہلے پائیے ہیں۔",
              "21 ديسمبر 2026، الساعة 10:00 صباحاً بتوقيت باكستان — كن جاهزاً في تطبيق Pak Hajj الرسمي / hajj.mora.gov.pk. المقاعد قليلة وبالأسبقية."])}
        </span>
      </p>
    );
  }
  const stale = now > HAJJ_VERIFIED_UNTIL_UTC;
  return (
    <p className="mt-3 rounded-2xl bg-[#0b3d2e] p-4 text-center text-white" role="status">
      <span className="flex items-center justify-center gap-2 text-sm font-extrabold uppercase tracking-wide text-[#d9b45c]">
        <CalendarClock size={18} aria-hidden />
        {stale
          ? t(["Check MoRA — seats may have finished", "MoRA check karein — seats khatam ho sakti hain", "وزارت چیک کریں — سیٹیں ختم ہو سکتی ہیں", "تحقق من الوزارة — قد تكون المقاعد انتهت"])
          : t(["Registration is now open", "Registration ab khul chuki hai", "رجسٹریشن اب کھل چکی ہے", "التسجيل مفتوح الآن"])}
      </span>
      <span className="mt-1 block text-sm leading-relaxed text-white/90">
        {t(["Registration reopened on 21 December 2026 at 10:00am PKT for a few refund-vacated seats. Seats may finish at any time and no live seat count is announced — check the official Pak Hajj app / hajj.mora.gov.pk and the MoRA announcements page right now. Guidance only: register and pay the full lump sum (1LINK PSID) yourself on the official app/portal.",
            "Registration 21 December 2026 subah 10:00 PKT refund se khali chand seats ke liye dobara khul chuki hai. Seats kabhi bhi khatam ho sakti hain aur live seat count announce nahi hua — abhi official Pak Hajj app / hajj.mora.gov.pk aur MoRA announcements page check karein. Sirf guidance hai: registration aur poori lump-sum payment (1LINK PSID) khud official app/portal par karein.",
            "رجسٹریشن 21 دسمبر 2026 صبح 10:00 بجے ریفنڈ سے خالی چند سیٹوں کے لیے دوبارہ کھل چکی ہے۔ سیٹیں کسی بھی وقت ختم ہو سکتی ہیں اور لائیو تعداد کا اعلان نہیں ہوا — ابھی سرکاری Pak Hajj ایپ / hajj.mora.gov.pk اور وزارت کا اعلانات صفحہ دیکھیں۔ صرف رہنمائی ہے: رجسٹریشن اور پوری یکمشت ادائیگی (1LINK PSID) خود سرکاری ایپ/پورٹل پر کریں۔",
            "أُعيد فتح التسجيل في 21 ديسمبر 2026 الساعة 10:00 صباحاً لمقاعد قليلة شغرت بالاسترداد. قد تنتهي المقاعد في أي وقت ولم يُعلن عدد حي — تحقق الآن من تطبيق Pak Hajj الرسمي / hajj.mora.gov.pk وصفحة إعلانات الوزارة. إرشاد فقط: سجّل وادفع المبلغ كاملاً دفعة واحدة (1LINK PSID) بنفسك في التطبيق/البوابة الرسمية."])}
      </span>
    </p>
  );
}

export function HajjDoor(props: { lang: Lang; nationality: string; residence: string; currency: string }) {
  const { lang } = props;
  const t = (q: Quad) => pick(lang, q);
  const nat = profileFor(props.nationality);
  const res = profileFor(props.residence);
  const locale = lang === "ur" || lang === "ar" ? nat.locale : lang === "en" || lang === "ur-roman" ? "en-PK" : localeForLang(lang);
  const umrahLastVisa = "2027-03-09";
  const [easyHelp, setEasyHelp] = useState(false);
  const goSection = (id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.scrollIntoView({ behavior: "auto", block: "start" });
    el.setAttribute("tabindex", "-1");
    el.focus({ preventScroll: true });
    el.style.outline = "3px solid #a67c1f";
    el.style.outlineOffset = "3px";
    window.setTimeout(() => { el.style.outline = ""; el.style.outlineOffset = ""; }, 2200);
  };
  const daysLeft = Math.ceil((new Date(`${umrahLastVisa}T00:00:00`).getTime() - Date.now()) / 86400000);
  const [hajjNow, setHajjNow] = useState(() => Date.now());
  useEffect(() => { const id = setInterval(() => setHajjNow(Date.now()), 15_000); return () => clearInterval(id); }, []);
  const hajjReopened = hajjNow >= HAJJ_REOPEN_UTC;

  return (
    <div className="mt-5 space-y-5">
      <section className="rounded-3xl bg-[#1d4ed8] p-5 text-white shadow-lg sm:p-6">
        <h2 className="flex items-center gap-2 text-2xl font-extrabold">
          <MoonStar className="text-[#d9b45c]" aria-hidden />
          {t(["Hajj & Umrah — guidance only, step by step", "Hajj & Umrah — sirf guidance, step by step", "حج و عمرہ — صرف رہنمائی، قدم بہ قدم", "الحج والعمرة — إرشاد فقط، خطوة بخطوة"])}
        </h2>
        <StructuredText force className="mt-2 leading-relaxed text-white/85" text={t([
            "We show the path and help you understand it. We have no link with any ministry, operator, hotel or agent. We never book, submit, collect money or documents, and we can never guarantee a visa, quota seat or Rawdah slot. You always apply, book and pay yourself on the official sites linked below.",
            "Hum sirf rasta dikhatay aur samjhatay hain. Kisi ministry, operator, hotel ya agent se hamara koi link nahi. Hum kabhi booking, submission, paisa ya documents collect nahi karte, aur visa, quota seat ya Rawdah slot ki guarantee kabhi nahi de sakte. Apply, booking aur payment hamesha aap khud neeche diye official sites par karein.",
            "ہم صرف راستہ دکھاتے اور سمجھاتے ہیں۔ کسی وزارت، آپریٹر، ہوٹل یا ایجنٹ سے ہمارا کوئی تعلق نہیں۔ ہم کبھی بکنگ، درخواست، رقم یا دستاویزات نہیں لیتے، اور ویزا، کوٹہ یا روضہ سلاٹ کی ضمانت کبھی نہیں دے سکتے۔ اپلائی، بکنگ اور ادائیگی ہمیشہ آپ خود نیچے دی گئی سرکاری ویب سائٹس پر کریں۔",
            "نُريك الطريق ونساعدك على فهمه فقط. لا علاقة لنا بأي وزارة أو مشغّل أو فندق أو وكيل. لا نحجز ولا نقدّم طلبات ولا نجمع مالاً أو مستندات، ولا نضمن أبداً تأشيرة أو مقعداً أو موعد روضة. أنت دائماً تقدّم وتحجز وتدفع بنفسك عبر المواقع الرسمية أدناه.",
          ])} />
        <p className="mt-3 rounded-2xl bg-white/10 p-3.5 text-sm leading-relaxed">
          {t(["Your route is set by passport AND residence separately:", "Aap ka route passport AUR residence dono se alag alag tay hota hai:", "آپ کا راستہ پاسپورٹ اور رہائش دونوں سے الگ الگ طے ہوتا ہے:", "يتحدد مسارك بجواز السفر ومحل الإقامة كلٌّ على حدة:"])}{" "}
          <strong>{nat.name}</strong> · {t(["living in", "rehte hain", "رہائش", "تقيم في"])} <strong>{res.name}</strong>
        </p>
      </section>

      {/* Hajj 2027 CHANGED — MoRA reopening notice (17/18 Dec 2026).
          Replaces the old closed warning. Guidance only: we never
          register, book or take payment; user does it themselves on
          the official Pak Hajj app / hajj.mora.gov.pk. */}
      <section className="rounded-3xl border-2 border-[#a67c1f] bg-[#a67c1f]/10 p-5 shadow-sm sm:p-6" aria-label="Hajj 2027 status changed">
        <p className="flex flex-wrap items-center gap-2">
          <span className="inline-flex min-h-11 items-center rounded-full bg-[#a67c1f] px-3.5 py-2 text-xs font-extrabold text-[#0b1220]">{t(["CHANGED", "TABDEEL SHUDA", "تبدیل شدہ", "تغيّر"])}</span>
          <span className="text-sm font-bold text-[var(--dim)]">
            {t(["Last checked 28 Dec 2026 · Source: mora.gov.pk (official MoRA notice, 18/12/2026; registration reopened 21 Dec 2026)",
                "Aakhri check 28 Dec 2026 · Source: mora.gov.pk (MoRA ka official notice 18/12/2026; registration 21 Dec 2026 dobara khuli)",
                "آخری تصدیق 28 دسمبر 2026 · ماخذ: mora.gov.pk (وزارت کا سرکاری اعلان 18/12/2026؛ رجسٹریشن 21 دسمبر 2026 دوبارہ کھلی)",
                "آخر تحقق 28 ديسمبر 2026 · المصدر: mora.gov.pk (إعلان الوزارة الرسمي 18/12/2026؛ أُعيد فتح التسجيل 21 ديسمبر 2026)"])}
          </span>
        </p>
        <h3 className="mt-2 flex items-center gap-2 text-xl font-extrabold">
          <AlertTriangle className="shrink-0 text-[var(--amber)]" aria-hidden />
          {hajjReopened
            ? t(["Hajj 2027 (Pakistan Government Scheme) — registration REOPENED 21 December 2026 at 10:00am PKT for a few refund-vacated seats (first-come, first-served)",
              "Hajj 2027 (Pakistan Government Scheme) — registration 21 December 2026 subah 10:00 PKT dobara KHUL chuki hai, refund se khali hui chand seats ke liye (first-come, first-served)",
              "حج 2027 (پاکستان سرکاری اسکیم) — رجسٹریشن 21 دسمبر 2026 صبح 10:00 بجے دوبارہ کھل چکی ہے، ریفنڈ سے خالی ہوئی چند سیٹوں کے لیے (پہلے آئیے پہلے پائیے)",
              "حج 2027 (الحصة الحكومية الباكستانية) — أُعيد فتح التسجيل في 21 ديسمبر 2026 الساعة 10:00 صباحاً لمقاعد قليلة شغرت بالاسترداد (بالأسبقية)"])
            : t(["Hajj 2027 (Pakistan Government Scheme) — registration REOPENS 21 December 2026 at 10:00am PKT for a few refund-vacated seats",
              "Hajj 2027 (Pakistan Government Scheme) — registration 21 December 2026 subah 10:00 PKT dobara KHUL rahi hai, refund se khali hui chand seats ke liye",
              "حج 2027 (پاکستان سرکاری اسکیم) — رجسٹریشن 21 دسمبر 2026 صبح 10:00 بجے دوبارہ کھل رہی ہے، ریفنڈ سے خالی ہوئی چند سیٹوں کے لیے",
              "حج 2027 (الحصة الحكومية الباكستانية) — يُعاد فتح التسجيل في 21 ديسمبر 2026 الساعة 10:00 صباحاً لمقاعد قليلة شغرت بالاسترداد"])}
        </h3>
        <HajjReopenCountdown lang={lang} />
        <ul className="mt-3 list-disc space-y-2 pl-5 leading-relaxed">
          <li>{t(["This replaces the old “closed” status. A few long-package and short-package seats became empty because of refunds. Seats are first-come, first-served.",
                  "Yeh purani “band” wali khabar ki jagah hai. Refund ki wajah se chand long-package aur short-package seats khali hui hain. Seats first-come, first-served hain — jo pehle, woh pehle.",
                  "یہ پرانی ”بند“ والی خبر کی جگہ ہے۔ ریفنڈ کی وجہ سے چند طویل اور مختصر پیکج سیٹیں خالی ہوئی ہیں۔ سیٹیں پہلے آئیے پہلے پائیے ہیں۔",
                  "هذا يحل محل خبر «المغلق» القديمة. شغرت مقاعد قليلة في الباقتين الطويلة والقصيرة بسبب الاسترداد. المقاعد بالأسبقية."])}</li>
          <li>{t(["Apply yourself only through the official Pak Hajj app or hajj.mora.gov.pk. The full amount is paid at once (lump sum) through a 1LINK PSID — not in instalments for these seats.",
                  "Apply sirf official Pak Hajj app ya hajj.mora.gov.pk se khud karein. Poori raqam ek saath (lump sum) 1LINK PSID se deni hai — in seats ke liye qistein nahi hain.",
                  "اپلائی صرف سرکاری Pak Hajj ایپ یا hajj.mora.gov.pk سے خود کریں۔ پوری رقم ایک ساتھ 1LINK PSID سے دینی ہے — ان سیٹوں کے لیے قسطیں نہیں ہیں۔",
                  "قدّم بنفسك فقط عبر تطبيق Pak Hajj الرسمي أو hajj.mora.gov.pk. يُدفع المبلغ كاملاً دفعة واحدة عبر 1LINK PSID — لا أقساط لهذه المقاعد."])}</li>
          <li><strong>{t(["OPEN now, but the closing date has NOT been announced and no seat count is announced — registration can close as soon as the seats finish, so check the official portal (Pak Hajj app / hajj.mora.gov.pk) immediately. The exact number of seats and the closing date have NOT been announced. Anyone quoting you a seat count, a guaranteed seat, or asking for money outside the official app/portal is a scam red flag — do not pay.",
                  "Abhi OPEN hai, lekin closing date announce NAHI hui aur seat count bhi announce nahi — seats khatam hotay hi band ho sakti hai, is liye official portal (Pak Hajj app / hajj.mora.gov.pk) foran check karein. Seats ki exact tadaad aur closing date announce NAHI hui. Jo koi seat count bataye, guaranteed seat ka wada kare, ya official app/portal se bahar paisa mange, woh scam red flag hai — pay na karein.",
                  "سیٹوں کی درست تعداد اور اختتامی تاریخ کا اعلان نہیں ہوا۔ جو کوئی سیٹوں کی تعداد بتائے، گارنٹی شدہ سیٹ کا وعدہ کرے، یا سرکاری ایپ/پورٹل سے باہر پیسے مانگے، وہ اسکیم کی علامت ہے — ادائیگی نہ کریں۔",
                  "لم يُعلن العدد الدقيق للمقاعد ولا تاريخ الإغلاق. من يذكر لك عدداً أو يعد بمقعد مضمون أو يطلب مالاً خارج التطبيق/البوابة الرسمية فهو علامة احتيال — لا تدفع."])}</strong></li>
          <li>{t(["Guidance only: we do not register you, book for you, or take any payment or documents. You register and pay yourself on the official app/portal. Earlier dates for the main cycle (scheme filled August 2026, private deadline 20 Nov 2026, second instalment 10 Dec 2026) still stand for that cycle.",
                  "Sirf guidance hai: hum aap ki registration, booking ya payment/documents nahi karte. Registration aur payment aap khud official app/portal par karein. Main cycle ki purani tareekhein (scheme August 2026 mein bhari, private deadline 20 Nov 2026, doosri qist 10 Dec 2026) us cycle ke liye waisi hi hain.",
                  "صرف رہنمائی ہے: ہم آپ کی رجسٹریشن، بکنگ یا ادائیگی/دستاویزات نہیں کرتے۔ رجسٹریشن اور ادائیگی آپ خود سرکاری ایپ/پورٹل پر کریں۔ مرکزی سائیکل کی پرانی تاریخیں (اسکیم اگست 2026 میں بھری، پرائیویٹ آخری تاریخ 20 نومبر 2026، دوسری قسط 10 دسمبر 2026) اس سائیکل کے لیے ویسے ہی ہیں۔",
                  "إرشاد فقط: لا نسجّلك ولا نحجز لك ولا نأخذ مالاً أو مستندات. أنت تسجّل وتدفع بنفسك في التطبيق/البوابة الرسمية. تواريخ الدورة الرئيسية السابقة (امتلأت الحصة في أغسطس 2026، آخر موعد خاص 20 نوفمبر 2026، القسط الثاني 10 ديسمبر 2026) قائمة لتلك الدورة."])}</li>
        </ul>
        <StepByStepLinks steps={hajjPakistanStepLinks()} lang={lang} className="mt-4" />
        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          <DeadlineFeeBox facts={HAJJ_PAKISTAN_FACTS} lang={lang} compact className="mb-2" />
          <OfficialLink href="https://www.mora.gov.pk/NewsDetail/ZWFjMTE4OWEtNTk2Mi00Y2Q0LTllOTYtNDZiZWU3YTg0ZTkz">{t(["Official MoRA reopening notice (18 Dec 2026)", "Official MoRA reopening notice (18 Dec 2026)", "سرکاری وزارت دوبارہ کھولنے کا اعلان (18 دسمبر 2026)", "إعلان الوزارة الرسمي لإعادة الفتح (18 ديسمبر 2026)"])}</OfficialLink>
          <OfficialLink href={SRC.mora}>{t(["MoRA latest Hajj announcements", "MoRA ki latest Hajj announcements", "وزارت مذہبی امور کی تازہ اعلانات", "أحدث إعلانات وزارة الشؤون الدينية"])}</OfficialLink>
          <OfficialLink href={SRC.moraApply}>{t(["Government Hajj online registration", "Sarkari Hajj online registration", "سرکاری حج آن لائن رجسٹریشن", "التسجيل الحكومي للحج عبر الإنترنت"])}</OfficialLink>
        </div>
        <FactMeta source="mora.gov.pk" url={SRC.mora} checked="28 Dec 2026" lang={lang} />
      </section>

      {/* Easy start for a first-time person: one simple question, big buttons. */}
      <section className={card} aria-label={t(["Easy start", "Asaan shuruaat", "آسان آغاز", "بداية سهلة"])}>
        <h3 className="text-xl font-extrabold">{t(["Start here — what do you want?", "Yahan se shuru karein — aap kya chahte hain?", "یہاں سے شروع کریں — آپ کیا چاہتے ہیں؟", "ابدأ هنا — ماذا تريد؟"])}</h3>
        <p className="mt-1 leading-relaxed text-[var(--dim)]">{t(["Tap one big button. No knowledge needed. Example: 2 people for Umrah — tap “Umrah cost”, then use + and − for people.",
          "Ek bara button dabayein. Koi knowledge nahi chahiye. Masalan: 2 banday Umrah ke liye — “Umrah kharcha” dabayein, phir bandon ke liye + aur − use karein.",
          "ایک بڑا بٹن دبائیں۔ کوئی علم نہیں چاہیے۔ مثال: 2 افراد عمرے کے لیے — ”عمرہ خرچ“ دبائیں، پھر افراد کے لیے + اور − استعمال کریں۔",
          "اضغط زراً كبيراً واحداً. لا تحتاج معرفة. مثال: شخصان للعمرة — اضغط «تكلفة العمرة» ثم استخدم + و− للأشخاص."])}</p>
        <div className="mt-3 grid gap-2.5 sm:grid-cols-3">
          {([
            ["hajj-calculator", ["Umrah cost", "Umrah kharcha", "عمرہ خرچ", "تكلفة العمرة"], ["How much for 1, 2 or family?", "1, 2 ya family ka kitna?", "1، 2 یا خاندان کا کتنا؟", "كم لشخص أو اثنين أو عائلة؟"]],
            ["hajj-packages", ["Hajj packages", "Hajj packages ki tafseel", "حج پیکجز", "باقات الحج"], ["Government / private, simple / VIP", "Sarkari / private, simple / VIP", "سرکاری / پرائیویٹ، سادہ / VIP", "حكومي / خاص، بسيط / VIP"]],
            ["hajj-children", ["Children cost", "Bachon ka kharcha", "بچوں کا خرچ", "تكلفة الأطفال"], ["Small child age-wise cost", "Chotay bachay age ke hisab se", "چھوٹے بچے عمر کے حساب سے", "الطفل الصغير حسب العمر"]],
          ] as [string, Quad, Quad][]).map(([id, label, sub]) => (
            <button key={id} type="button" aria-label={t(label)}
              onClick={() => goSection(id)}
              className="min-h-[92px] rounded-3xl border-2 border-[#0b3d2e]/40 bg-[#0b3d2e]/5 p-4 text-left">
              <span className="block text-lg font-extrabold">{t(label)} →</span>
              <span className="mt-0.5 block text-sm text-[var(--dim)]">{t(sub)}</span>
            </button>
          ))}
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" aria-label={t(["Listen", "Sunein", "سنیں", "استمع"])}
            onClick={() => { try { const u = new SpeechSynthesisUtterance(t(["Tap one big button. Umrah cost, Hajj packages, or children cost. We never take money or booking.", "Ek bara button dabayein. Umrah kharcha, Hajj packages, ya bachon ka kharcha. Hum paisa ya booking kabhi nahi lete.", "ایک بڑا بٹن دبائیں۔ عمرہ خرچ، حج پیکجز یا بچوں کا خرچ۔ ", "اضغط زراً كبيراً واحداً. تكلفة العمرة أو باقات الحج أو تكلفة الأطفال."])); u.lang = speechLangFor(lang); window.speechSynthesis.cancel(); window.speechSynthesis.speak(u); } catch { setEasyHelp(true); } }}
            className="flex min-h-12 items-center gap-1.5 rounded-full border border-[var(--border)] px-4 py-2.5 font-extrabold">
            <Volume2 size={20} aria-hidden /> {t(["Listen", "Sunein", "سنیں", "استمع"])}
          </button>
          <button type="button" aria-expanded={easyHelp} aria-label={t(["I do not understand", "Mujhe samajh nahi aaya", "مجھے سمجھ نہیں آیا", "لا أفهم"])}
            onClick={() => setEasyHelp((v) => !v)}
            className="flex min-h-12 items-center gap-1.5 rounded-full border border-[var(--border)] px-4 py-2.5 font-extrabold">
            <CircleHelp size={20} aria-hidden /> {t(["I do not understand", "Mujhe samajh nahi aaya", "مجھے سمجھ نہیں آیا", "لا أفهم"])}
          </button>
        </div>
        {easyHelp && <StructuredText force className="mt-3 rounded-2xl bg-[#a67c1f]/10 p-4 leading-relaxed" text={t([
          "Simple words: Package = hotel + flight + food together. VIP = hotel very near Haram, fewer people in room. Simple = hotel far, more people in room, less money. Permit = permission paper, it is FREE. Never pay any person here — this page only shows cost and official links.",
          "Asaan alfaaz: Package = hotel + flight + khana ek saath. VIP = hotel Haram ke bilkul paas, room mein kam log. Simple = hotel door, room mein zyada log, kam paisa. Permit = ijazat wala paper, yeh FREE hai. Yahan kisi ko paisa na dein — yeh page sirf kharcha aur official links dikhata hai.",
          "آسان الفاظ: پیکج = ہوٹل + پرواز + کھانا ایک ساتھ۔ VIP = ہوٹل حرم کے بالکل قریب، کمرے میں کم افراد۔ سادہ = ہوٹل دور، کمرے میں زیادہ افراد، کم رقم۔ پرمٹ = اجازت نامہ، یہ مفت ہے۔",
          "كلمات سهلة: الباقة = فندق + طيران + طعام معاً. VIP = فندق قريب جداً من الحرم وعدد أقل في الغرفة. البسيط = فندق أبعد وعدد أكثر ومال أقل. التصريح مجاني."])} />}
      </section>

      {/* Separate-section sub-menu: packages & expenses first. */}
      <nav className="flex flex-wrap gap-1.5" aria-label={t(["Hajj and Umrah sections", "Hajj aur Umrah ke hisay", "حج و عمرہ کے حصے", "أقسام الحج والعمرة"])}>
        {([
          ["hajj-packages", ["Packages & expenses", "Packages aur expenses", "پیکجز اور اخراجات", "الباقات والمصاريف"]],
          ["hajj-calculator", ["Expense calculator", "Kharcha calculator", "اخراجات کیلکولیٹر", "حاسبة المصاريف"]],
          ["hajj-children", ["Children age-wise", "Bachay age ke hisab se", "بچے عمر کے حساب سے", "الأطفال حسب العمر"]],
          ["hajj-my-plan", ["My plan", "Mera plan", "میرا منصوبہ", "خطتي"]],
          ["hajj-hotels-directory", ["Hotels, distance & charges", "Hotels, doori aur charges", "ہوٹل، فاصلہ اور چارجز", "الفنادق والمسافة والأسعار"]],
          ["hajj-operator-check", ["Before you pay — check", "Pay karne se pehle — check", "ادائیگی سے پہلے — چیک", "قبل الدفع — افحص"]],
          ["hajj-hotels", ["Hotel areas", "Hotel areas", "ہوٹل علاقے", "مناطق الفنادق"]],
          ["hajj-safety", ["Scam checker", "Dhoka check karein", "اسکیم چیکر", "فاحص الاحتيال"]],
        ] as [string, Quad][]).map(([id, label]) => (
          <button key={id} type="button"
            onClick={() => goSection(id)}
            className="min-h-11 rounded-full border border-[#0b3d2e]/40 bg-[var(--surface)] px-3.5 py-2 text-sm font-extrabold text-[var(--teal)]">
            {t(label)}
          </button>
        ))}
      </nav>

      <MyHajjPlan lang={lang} />
      <PackagesExpenses lang={lang} currency={props.currency} locale={locale} />
      <PopupForm title={pick(lang, ["Expense calculator — family & children", "Expense calculator — family aur bachay", "اخراجات کیلکولیٹر — خاندان اور بچے", "حاسبة المصاريف — العائلة والأطفال"])}
        summary={pick(lang, ["How many people, children by age, hotel distance — total estimate inside the popup.", "Kitnay banday, bachay age ke hisab se, hotel ki doori — kul estimate popup ke andar.", "کتنے افراد، بچے عمر کے حساب سے، ہوٹل کا فاصلہ — کل تخمینہ پاپ اپ کے اندر۔", "كم شخصاً، الأطفال حسب العمر، مسافة الفندق — التقدير الكامل داخل النافذة."])}
        openLabel={pick(lang, ["Open calculator", "Calculator kholein", "کیلکولیٹر کھولیں", "افتح الحاسبة"])}
        closeLabel={pick(lang, ["Close", "Band karein", "بند کریں", "إغلاق"])}>
        <CostCalculator lang={lang} currency={props.currency} locale={locale} />
      </PopupForm>

      {/* Hajj routes + costs */}
      <section className={card}>
        <h3 className="text-xl font-extrabold">{t(["Hajj routes & that cycle's official cost", "Hajj routes aur us cycle ki official cost", "حج کے راستے اور اس سائیکل کی سرکاری لاگت", "مسارات الحج وتكلفة تلك الدورة الرسمية"])}</h3>
        <div className="mt-3 space-y-3 leading-relaxed">
          <StructuredText heading={t(["Government scheme (Pakistan)", "Sarkari scheme (Pakistan)", "سرکاری اسکیم (پاکستان)", "الحصة الحكومية (باكستان)"])} text={t([
              "Hajj 2027 cost was Rs 1,200,000 (long, 38–42 days) / Rs 1,300,000 (short, 20–25 days), including flight, shared accommodation, food, transport, AC maktab, qurbani, training, vaccination, SIM, medical, takaful and 5L Zamzam. These are that cycle's official figures — re-verify next cycle before budgeting.",
              "Hajj 2027 cost Rs 12,00,000 (long, 38–42 din) / Rs 13,00,000 (short, 20–25 din) thi, jis mein flight, shared accommodation, khana, transport, AC maktab, qurbani, training, vaccination, SIM, medical, takaful aur 5L Zamzam shamil tha. Yeh us cycle ke official figures hain — next cycle budget se pehle dobara verify karein.",
              "حج 2027 کی لاگت 12,00,000 روپے (طویل، 38–42 دن) / 13,00,000 روپے (مختصر، 20–25 دن) تھی، جس میں پرواز، مشترکہ رہائش، کھانا، ٹرانسپورٹ، اے سی مکتب، قربانی، تربیت، ویکسین، سم، طبی سہولت، تکافل اور 5 لیٹر زمزم شامل تھا۔ یہ اس سائیکل کے سرکاری اعداد ہیں — اگلے سائیکل سے پہلے دوبارہ تصدیق کریں۔",
              "كانت تكلفة حج 2027 مبلغ 1,200,000 روبية (طويل 38–42 يوماً) / 1,300,000 روبية (قصير 20–25 يوماً) شاملة الطيران والسكن المشترك والطعام والنقل ومكتباً مكيّفاً والأضحية والتدريب والتطعيم وشريحة اتصال والرعاية الطبية والتكافل و5 لترات زمزم. هذه أرقام تلك الدورة الرسمية — تحقق مجدداً للدورة التالية.",
            ])} className="" />
          <StructuredText heading={t(["Private operators", "Private operators (company walay)", "پرائیویٹ آپریٹرز", "المشغّلون الخاصون"])} text={t([
              "Private package prices are operator estimates only — never official. Verify: the package must appear inside the Pak Hajj app, confirm with your regional Hajj Directorate, and pay only through the official digital system. Never pay a private operator directly (MoRA alert).",
              "Private package prices sirf operator estimates hain — official kabhi nahi. Verify karein: package Pak Hajj app ke andar nazar aana chahiye, apni regional Hajj Directorate se confirm karein, aur payment sirf official digital system se karein. Private operator ko direct payment kabhi na karein (MoRA alert).",
              "پرائیویٹ پیکج کی قیمتیں صرف آپریٹر کے تخمینے ہیں — سرکاری کبھی نہیں۔ تصدیق کریں: پیکج پاک حج ایپ میں نظر آنا چاہیے، اپنے علاقائی حج ڈائریکٹوریٹ سے تصدیق کریں، اور ادائیگی صرف سرکاری ڈیجیٹل نظام سے کریں۔ پرائیویٹ آپریٹر کو براہ راست ادائیگی کبھی نہ کریں (وزارت کا انتباہ)۔",
              "أسعار الباقات الخاصة تقديرات مشغّلين فقط — ليست رسمية أبداً. تحقق: يجب أن تظهر الباقة داخل تطبيق Pak Hajj، وأكّد مع مديرية الحج الإقليمية، وادفع فقط عبر النظام الرقمي الرسمي. لا تدفع لمشغّل خاص مباشرة أبداً (تنبيه الوزارة).",
            ])} className="" />
          <StructuredText heading={t(["Other countries", "Doosray mulk", "دیگر ممالک", "دول أخرى"])} text={t([
              "Hajj quota is allocated by country of residence/nationality. Some countries are served by the Nusuk Hajj direct programme; others through their national Hajj authority. Check your residence country on Nusuk — we never promise eligibility.",
              "Hajj quota residence/nationality ke mulk ke hisab se milta hai. Kuch mulk Nusuk Hajj direct programme mein hain; doosray apni national Hajj authority se jatay hain. Apna residence mulk Nusuk par check karein — hum eligibility ka wada kabhi nahi karte.",
              "حج کوٹہ رہائش/قومیت کے ملک کے حساب سے ملتا ہے۔ کچھ ممالک نسک حج ڈائریکٹ پروگرام میں ہیں؛ دیگر اپنی قومی حج اتھارٹی سے جاتے ہیں۔ اپنا رہائشی ملک نسک پر چیک کریں — ہم اہلیت کا وعدہ کبھی نہیں کرتے۔",
              "تُخصَّص حصة الحج حسب بلد الإقامة/الجنسية. بعض الدول ضمن برنامج نسك حج المباشر، وأخرى عبر سلطتها الوطنية للحج. تحقق من بلد إقامتك على نسك — لا نعد بالأهلية أبداً.",
            ])} className="" />
          <p>
            <strong>{t(["Simple vs VIP:", "Simple aur VIP mein farq:", "سادہ بمقابلہ وی آئی پی:", "البسيط مقابل VIP:"])}</strong>{" "}
            {t([
              "The rites are the same for everyone. VIP money buys distance to Haram, fewer people per room, better maktab zone in Mina, food and transport quality, and shorter duration — not a different Hajj.",
              "Manasik sab ke liye ek jaisay hain. VIP paisa Haram se doori kam, room mein kam log, Mina mein behtar maktab zone, khana/transport quality aur kam duration deta hai — alag Hajj nahi.",
              "مناسک سب کے لیے یکساں ہیں۔ وی آئی پی رقم حرم سے کم فاصلہ، کمرے میں کم افراد، منیٰ میں بہتر مکتب زون، کھانے/ٹرانسپورٹ کا معیار اور کم مدت دیتی ہے — الگ حج نہیں۔",
              "المناسك واحدة للجميع. مال VIP يشتري قرباً من الحرم وعدداً أقل في الغرفة ومنطقة مكتب أفضل في منى وجودة طعام ونقل ومدة أقصر — لا حجاً مختلفاً.",
            ])}
          </p>
        </div>
        <FactMeta source="mora.gov.pk" url={SRC.mora} checked="17 Dec 2026" lang={lang} />
      </section>

      {/* Umrah */}
      <section className={card}>
        <h3 className="flex items-center gap-2 text-xl font-extrabold">
          <CalendarClock className="text-[var(--gold)]" aria-hidden />
          {t(["Umrah 1448 — open now, official deadlines", "Umrah 1448 — abhi open, official deadlines", "عمرہ 1448 — ابھی کھلا ہے، سرکاری آخری تاریخیں", "عمرة 1448 — مفتوحة الآن، مواعيد رسمية"])}
        </h3>
        <div className="mt-3 grid gap-2 text-center sm:grid-cols-3">
          {[
            [t(["Last visa issuance", "Visa issuance ki aakhri tareekh", "ویزا جاری ہونے کی آخری تاریخ", "آخر إصدار تأشيرة"]), fmtDate("2027-03-09", localeForLang(lang))],
            [t(["Last entry", "Entry ki aakhri tareekh", "داخلے کی آخری تاریخ", "آخر دخول"]), fmtDate("2027-03-23", localeForLang(lang))],
            [t(["Last departure", "Wapsi ki aakhri tareekh", "واپسی کی آخری تاریخ", "آخر مغادرة"]), fmtDate("2027-04-07", localeForLang(lang))],
          ].map(([a, b]) => (
            <div key={a} className="rounded-2xl bg-[var(--surface2)] px-2 py-3">
              <div className="text-xs font-bold text-[var(--dim)]">{a}</div>
              <div className="font-extrabold">{b}</div>
            </div>
          ))}
        </div>
        <p className="mt-2 text-sm font-semibold text-[var(--amber)]">
          {daysLeft > 0
            ? t([`${daysLeft} days until last Umrah visa issuance. Ramadan is expected around 8 Feb–8/9 Mar 2027 (moon-sighting decides) — last 10 nights are peak; any price you hear for then is a market estimate, not official.`,
                 `Umrah visa issuance ki aakhri tareekh mein ${daysLeft} din baqi. Ramadan takreeban 8 Feb–8/9 Mar 2027 expected hai (chand dekhne se final) — aakhri 10 raatein peak hoti hain; us waqt ki koi bhi price market estimate hai, official nahi.`,
                 `عمرہ ویزا جاری ہونے کی آخری تاریخ میں ${daysLeft} دن باقی۔ رمضان تقریباً 8 فروری تا 8/9 مارچ 2027 متوقع ہے (چاند دیکھنے سے حتمی) — آخری 10 راتیں عروج ہوتی ہیں؛ اس وقت کی کوئی بھی قیمت مارکیٹ تخمینہ ہے، سرکاری نہیں۔`,
                 `تبقّى ${daysLeft} يوماً حتى آخر إصدار تأشيرة عمرة. يُتوقع رمضان نحو 8 فبراير–8/9 مارس 2027 (الرؤية تحسم) — العشر الأواخر ذروة؛ أي سعر حينها تقدير سوق لا رسمي.`])
            : t(["This Umrah season's visa issuance has closed — check Nusuk for the next season.", "Is Umrah season ki visa issuance band ho chuki — next season Nusuk par check karein.", "اس عمرہ سیزن کا ویزا اجرا بند ہو چکا — اگلا سیزن نسک پر دیکھیں۔", "أُغلق إصدار تأشيرات هذا الموسم — تحقق من نسك للموسم التالي."])}
        </p>
        <div className="mt-4 space-y-3 leading-relaxed">
          <StructuredText heading={t(["Pakistan passport + living in Pakistan", "Pakistan passport + Pakistan mein rehte hain", "پاکستانی پاسپورٹ + پاکستان میں رہائش", "جواز باكستاني + إقامة في باكستان"])} text={t(["Generally through a MoRA-attested Umrah operator, with hotel/transport booking reference recorded before the visa is issued. Nusuk Umrah direct booking exists for international pilgrims, but Pakistan operator-only reports conflict with it — we surface both honestly: confirm your exact route on Nusuk/MoRA before paying anyone, and never pay for a permit.",
                "Aam tor par MoRA-attested Umrah operator ke zariye, hotel/transport booking reference visa se pehle record hota hai. Nusuk Umrah direct international pilgrims ke liye hai, lekin Pakistan operator-only reports is se takrati hain — hum dono sach bata rahe hain: kisi ko pay karne se pehle apna exact route Nusuk/MoRA par confirm karein, aur permit ke paisay kabhi na dein.",
                "عام طور پر وزارت سے تصدیق شدہ عمرہ آپریٹر کے ذریعے، ہوٹل/ٹرانسپورٹ بکنگ حوالہ ویزا سے پہلے درج ہوتا ہے۔ نسک عمرہ ڈائریکٹ بین الاقوامی زائرین کے لیے ہے، لیکن پاکستان آپریٹر-صرف رپورٹس اس سے متصادم ہیں — ہم دونوں سچ بتا رہے ہیں: کسی کو ادائیگی سے پہلے اپنا درست راستہ نسک/وزارت پر تصدیق کریں، اور پرمٹ کے پیسے کبھی نہ دیں۔",
                "عادة عبر مشغّل عمرة معتمد من الوزارة، مع تسجيل مرجع حجز الفندق/النقل قبل إصدار التأشيرة. حجز نسك عمرة المباشر موجود للحجاج الدوليين، لكن تقارير «المشغّل فقط لباكستان» تتعارض معه — نعرض الاثنين بصدق: أكّد مسارك الدقيق على نسك/الوزارة قبل الدفع لأي شخص، ولا تدفع مقابل تصريح أبداً."])} className="" />
          <StructuredText heading={t(["Eligible nationality / GCC resident / US-UK-Schengen visa holder", "Eligible nationality / GCC resident / US-UK-Schengen visa holder", "اہل قومیت / جی سی سی رہائشی / امریکی-برطانوی-شینگن ویزا ہولڈر", "جنسية مؤهلة / مقيم خليجي / حامل تأشيرة أمريكية-بريطانية-شنغن"])} text={t(["Tourist eVisa route may allow Umrah, then book the free Nusuk Umrah permit. Eligibility depends on passport and residence separately — check the official list; we never promise eligibility.",
                "Tourist eVisa route se Umrah mumkin ho sakta hai, phir free Nusuk Umrah permit book karein. Eligibility passport aur residence dono par alag depend karti hai — official list check karein; hum eligibility ka wada kabhi nahi karte.",
                "سیاحتی ای ویزا راستے سے عمرہ ممکن ہو سکتا ہے، پھر مفت نسک عمرہ پرمٹ بک کریں۔ اہلیت پاسپورٹ اور رہائش دونوں پر الگ منحصر ہے — سرکاری فہرست دیکھیں؛ ہم اہلیت کا وعدہ کبھی نہیں کرتے۔",
                "قد يتيح مسار التأشيرة السياحية الإلكترونية العمرة، ثم احجز تصريح نسك المجاني. الأهلية تعتمد على الجواز والإقامة كلٌّ على حدة — تحقق من القائمة الرسمية؛ لا نعد بالأهلية أبداً."])} className="" />
          <StructuredText heading={t(["Official Umrah visa fee (KSA Visa)", "Official Umrah visa fee (KSA Visa)", "سرکاری عمرہ ویزا فیس (KSA Visa)", "رسوم تأشيرة العمرة الرسمية (KSA Visa)"])} text={t(["US$80 visa fee + US$10.50 visa digital services + US$10.50 insurance digital services = US$101, plus medical insurance priced by the insurer. Single-entry validity/stay 90 days; multiple-entry validity 1 year, stay 90 days. Umrah is available all year except Hajj season (15 Dhul Qa'dah–15 Dhul Hijjah). Anything above this in a package is hotel/transport/service — ask for the break-up in writing.",
                "US$80 visa fee + US$10.50 visa digital services + US$10.50 insurance digital services = US$101, is ke ilawa medical insurance jis ki price insurer tay karta hai. Single-entry validity/stay 90 din; multiple-entry validity 1 saal, stay 90 din. Umrah saal bhar mumkin hai siwaye Hajj season (15 Dhul Qa'dah–15 Dhul Hijjah). Package mein is se zyada rakam hotel/transport/service hai — break-up likh kar mangein.",
                "80 امریکی ڈالر ویزا فیس + 10.50 ڈالر ویزا ڈیجیٹل سروسز + 10.50 ڈالر انشورنس ڈیجیٹل سروسز = 101 ڈالر، اس کے علاوہ طبی انشورنس جس کی قیمت انشورر طے کرتا ہے۔ سنگل انٹری مدت/قیام 90 دن؛ ملٹی پل انٹری مدت 1 سال، قیام 90 دن۔ عمرہ سارا سال ممکن ہے سوائے حج سیزن (15 ذوالقعدہ تا 15 ذوالحجہ)۔ پیکج میں اس سے زیادہ رقم ہوٹل/ٹرانسپورٹ/سروس ہے — تفصیل لکھ کر مانگیں۔",
                "80 دولاراً رسم تأشيرة + 10.50 خدمات رقمية للتأشيرة + 10.50 خدمات رقمية للتأمين = 101 دولار، إضافة إلى تأمين طبي بسعر شركة التأمين. الدخول المفرد صلاحية/إقامة 90 يوماً؛ المتعدد صلاحية سنة وإقامة 90 يوماً. العمرة متاحة طوال العام عدا موسم الحج (15 ذو القعدة–15 ذو الحجة). ما زاد في الباقة فندق/نقل/خدمة — اطلب التفصيل كتابة."])} className="" />
          <StructuredText heading={t(["Permits are FREE", "Permits FREE hain", "پرمٹ مفت ہیں", "التصاريح مجانية"])} text={t(["Nusuk Umrah and Rawdah permits cost nothing — never pay anyone for a permit. Rawdah advance booking is once per 365 days with a confirmation window before your slot; arrive early with your entry code. Nobody can guarantee you a Rawdah slot.",
                "Nusuk Umrah aur Rawdah permits bilkul free hain — permit ke paisay kisi ko kabhi na dein. Rawdah advance booking 365 din mein ek dafa hoti hai, slot se pehle confirmation window hota hai; entry code ke saath jaldi pohanchain. Koi bhi Rawdah slot ki guarantee nahi de sakta.",
                "نسک عمرہ اور روضہ پرمٹ بالکل مفت ہیں — پرمٹ کے پیسے کسی کو کبھی نہ دیں۔ روضہ ایڈوانس بکنگ 365 دن میں ایک بار ہوتی ہے، سلاٹ سے پہلے تصدیقی ونڈو ہوتی ہے؛ انٹری کوڈ کے ساتھ جلدی پہنچیں۔ کوئی بھی روضہ سلاٹ کی ضمانت نہیں دے سکتا۔",
                "تصاريح نسك للعمرة والروضة مجانية تماماً — لا تدفع لأحد مقابل تصريح. حجز الروضة المسبق مرة كل 365 يوماً مع نافذة تأكيد قبل موعدك؛ احضر مبكراً برمز الدخول. لا أحد يضمن لك موعد روضة."])} className="" />
          <StructuredText heading={t(["Mahram", "Mahram", "محرم", "المحرم"])} text={t(["Saudi official rules currently allow women to perform Umrah/Hajj without a mahram under stated conditions, while scholarly opinions differ. We state the official position neutrally and give no fatwa — please ask a scholar you trust for your personal situation.",
                "Saudi official rules ke mutabiq khawateen stated conditions mein baghair mahram Umrah/Hajj kar sakti hain, jabke ulama ki raaye mein ikhtilaf hai. Hum official position neutral bata rahe hain, fatwa nahi dete — apni personal surat ke liye apne bharosay ke aalim se poochein.",
                "سعودی سرکاری قواعد کے مطابق خواتین بیان کردہ شرائط میں بغیر محرم عمرہ/حج کر سکتی ہیں، جبکہ علماء کی آراء میں اختلاف ہے۔ ہم سرکاری موقف غیر جانبداری سے بتا رہے ہیں، فتویٰ نہیں دیتے — اپنی ذاتی صورت کے لیے اپنے بھروسے کے عالم سے پوچھیں۔",
                "تسمح القواعد السعودية الرسمية حالياً للنساء بأداء العمرة/الحج دون محرم بشروط مذكورة، بينما تختلف آراء العلماء. نعرض الموقف الرسمي بحياد ولا نفتي — اسأل عالماً تثق به عن حالتك الشخصية."])} className="" />
          <StructuredText heading={t(["Health", "Sehat", "صحت", "الصحة"])} text={t(["Meningococcal ACYW/ACYWX vaccination at least 10 days before arrival, and a polio dose for arrivals from Pakistan, per Saudi health requirements — verify the current Saudi Ministry of Health edition for your season. Do not plan vaccination at the airport. We cannot give medical clearance; see your doctor, especially with chronic illness or pregnancy.",
                "Meningococcal ACYW/ACYWX vaccination arrival se kam az kam 10 din pehle, aur Pakistan se aanay walon ke liye polio dose, Saudi health requirements ke mutabiq — apne season ki current Saudi Ministry of Health edition verify karein. Airport par vaccination ka plan na banayein. Hum medical clearance nahi de sakte; apne doctor se milein, khaas tor par chronic bemari ya pregnancy mein.",
                "میننگوکوکل ACYW/ACYWX ویکسین آمد سے کم از کم 10 دن پہلے، اور پاکستان سے آنے والوں کے لیے پولیو خوراک، سعودی صحت تقاضوں کے مطابق — اپنے سیزن کا موجودہ سعودی وزارت صحت ایڈیشن تصدیق کریں۔ ایئرپورٹ پر ویکسین کا منصوبہ نہ بنائیں۔ ہم طبی کلیئرنس نہیں دے سکتے؛ اپنے ڈاکٹر سے ملیں، خاص طور پر دائمی بیماری یا حمل میں۔",
                "تطعيم المكورات السحائية ACYW/ACYWX قبل الوصول بعشرة أيام على الأقل، وجرعة شلل أطفال للقادمين من باكستان، وفق المتطلبات الصحية السعودية — تحقق من إصدار وزارة الصحة السعودية الحالي لموسمك. لا تخطط للتطعيم في المطار. لا نمنح تصريحاً طبياً؛ راجع طبيبك، خاصة مع مرض مزمن أو حمل."])} className="" />
        </div>
        <StepByStepLinks steps={umrahStepLinks()} lang={lang} className="mt-4" />
        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          <DeadlineFeeBox facts={UMRAH_OFFICIAL_FACTS} lang={lang} compact className="mb-2" />
          <OfficialLink href={SRC.nusukUmrahVisa}>{t(["Nusuk — apply for Umrah visa", "Nusuk — Umrah visa apply karein", "نسک — عمرہ ویزا اپلائی کریں", "نسك — قدّم لتأشيرة العمرة"])}</OfficialLink>
          <OfficialLink href={SRC.ksaVisaUmrah}>{t(["KSA Visa — Umrah visa fees & rules", "KSA Visa — Umrah visa fees aur rules", "KSA Visa — عمرہ ویزا فیس اور قواعد", "KSA Visa — رسوم وقواعد تأشيرة العمرة"])}</OfficialLink>
          <OfficialLink href={SRC.rawdah}>{t(["Nusuk — book Rawdah visit (free)", "Nusuk — Rawdah visit book karein (free)", "نسک — روضہ زیارت بک کریں (مفت)", "نسك — احجز زيارة الروضة (مجاني)"])}</OfficialLink>
          <OfficialLink href={SRC.hajPermit}>{t(["Ministry — Umrah permit service (free)", "Ministry — Umrah permit service (muft)", "وزارت — عمرہ پرمٹ سروس (مفت)", "الوزارة — خدمة تصريح العمرة (مجاني)"])}</OfficialLink>
        </div>
        <FactMeta source="ksavisa.sa · nusuk.sa · haj.gov.sa" url={SRC.ksaVisaUmrah} checked="17 Dec 2026" lang={lang} />
      </section>

      <HajjCompare lang={lang} />
      <HotelDirectory lang={lang} />
      <OperatorPayCheck lang={lang} />
      <HotelAreas lang={lang} />
      <PrepChecklist lang={lang} />
      <HajjScamChecker lang={lang} />

      <section className={card}>
        <h3 className="flex items-center gap-2 text-xl font-extrabold">
          <HeartHandshake className="text-[var(--teal)]" aria-hidden />
          {t(["Preparation, dua & etiquette", "Tayyari, dua aur adab", "تیاری، دعا اور آداب", "الاستعداد والدعاء والآداب"])}
        </h3>
        <ul className="mt-3 list-disc space-y-2 pl-5 leading-relaxed">
          {[
            t(["Learn the rites before you travel from a reliable teacher/guide; walk daily beforehand to build stamina; keep medicines and a medical report with you.",
               "Safar se pehle manasik kisi bharosay ke ustad/guide se seekhein; pehle se roz paidal chalein taake stamina banay; dawaaiyan aur medical report saath rakhein.",
               "سفر سے پہلے مناسک کسی بھروسے کے استاد/گائیڈ سے سیکھیں؛ پہلے سے روز پیدل چلیں تاکہ استقامت بنے؛ دوائیں اور طبی رپورٹ ساتھ رکھیں۔",
               "تعلّم المناسك قبل السفر من معلّم/دليل موثوق؛ امشِ يومياً لبناء اللياقة؛ واحمل أدويتك وتقريرك الطبي."]),
            t(["In the Haramain: patience in crowds, no pushing at the Black Stone or Rawdah, lower your voice, keep pathways clear, and follow staff instructions — they are for your safety.",
               "Haramain mein: bheed mein sabr, Hajr-e-Aswad ya Rawdah par dhakka nahi, awaaz halki rakhein, rastay khulay rakhein, aur staff ki hidayat par amal karein — yeh aap ki hifazat ke liye hai.",
               "حرمین میں: بھیڑ میں صبر، حجر اسود یا روضہ پر دھکا نہیں، آواز ہلکی رکھیں، راستے کھلے رکھیں، اور عملے کی ہدایت پر عمل کریں — یہ آپ کی حفاظت کے لیے ہے۔",
               "في الحرمين: اصبر في الزحام، لا تدافع عند الحجر الأسود أو الروضة، اخفض صوتك، وأبقِ الممرات مفتوحة، واتبع تعليمات الموظفين — فهي لسلامتك."]),
            t(["Make dua in your own words and language — Allah hears every language. Keep a small dua list for family and friends who asked you.",
               "Dua apne alfaaz aur apni zaban mein karein — Allah har zaban sunta hai. Ghar walon aur doston ki duaon ki choti list saath rakhein.",
               "دعا اپنے الفاظ اور اپنی زبان میں کریں — اللہ ہر زبان سنتا ہے۔ گھر والوں اور دوستوں کی دعاؤں کی چھوٹی فہرست ساتھ رکھیں۔",
               "ادعُ بكلماتك ولغتك — الله يسمع كل لغة. واحمل قائمة دعاء صغيرة لأهلك وأصدقائك."]),
          ].map((x) => <li key={x}>{x}</li>)}
        </ul>
        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          <DeadlineFeeBox facts={HAJJ_UMRAH_INFO_FACTS} lang={lang} compact className="mb-2" />
          <OfficialLink href={SRC.umrahGuide}>{t(["Official Umrah & visit guide (PDF)", "Official Umrah & visit guide (PDF)", "سرکاری عمرہ و زیارت گائیڈ (PDF)", "الدليل الرسمي للعمرة والزيارة (PDF)"])}</OfficialLink>
          <OfficialLink href={SRC.hajjGuide}>{t(["Official Hajj guide (PDF)", "Official Hajj guide (PDF)", "سرکاری حج گائیڈ (PDF)", "الدليل الرسمي للحج (PDF)"])}</OfficialLink>
        </div>
        <FactMeta source="haj.gov.sa" url={SRC.things} checked="17 Dec 2026" lang={lang} />
      </section>
    </div>
  );
}

/* ---------------- Hotel areas (information only) ---------------- */

/* Compare Hajj/Umrah options side by side — guidance only, no booking. */
function HajjCompare({ lang }: { lang: Lang }) {
  const t = (q: Quad) => pick(lang, q);
  const compare = useCompare();
  const labels: CompareLabels = {
    add: t(["Compare", "Compare karein", "موازنہ کریں", "قارن"]),
    added: t(["In compare ✓", "Compare mein hai ✓", "موازنہ میں ہے ✓", "في المقارنة ✓"]),
    trayTitle: t(["Compare tray", "Compare tray", "موازنہ ٹرے", "صينية المقارنة"]),
    compareNow: t(["Compare side by side", "Side by side compare karein", "ساتھ ساتھ موازنہ کریں", "قارن جنباً إلى جنب"]),
    clear: t(["Clear", "Clear karein", "صاف کریں", "مسح"]),
    remove: t(["Remove", "Hatayein", "ہٹائیں", "إزالة"]),
    close: t(["Close comparison", "Comparison band karein", "موازنہ بند کریں", "إغلاق المقارنة"]),
    needTwo: t(["Pick at least 2 options to compare.", "Compare ke liye kam az kam 2 options chunein.", "موازنہ کے لیے کم از کم 2 آپشن چنیں۔", "اختر خيارين على الأقل للمقارنة."]),
    maxThree: t(["Compare holds up to 3 options. Remove one to add another.", "Compare mein zyada se zyada 3 options aate hain. Naya jorne ke liye ek hatayein.", "موازنہ میں زیادہ سے زیادہ 3 آپشن آتے ہیں۔ نیا جوڑنے کے لیے ایک ہٹائیں۔", "المقارنة تستوعب 3 خيارات كحد أقصى. أزل واحداً لإضافة آخر."]),
    officialSource: t(["Official source", "Official source", "سرکاری ماخذ", "المصدر الرسمي"]),
    deadlineLabel: t(["Deadline / apply timing", "Deadline / apply timing", "آخری تاریخ / اپلائی وقت", "الموعد النهائي / توقيت التقديم"]),
    applyingFeeLabel: t(["Applying fee", "Applying fee", "اپلائی فیس", "رسوم التقديم"]),
    note: t([
      "Side-by-side facts only — no ranking, no booking, no guarantee of visa, quota seat or Rawdah slot. Verify cost and dates on the official source, and apply/book/pay yourself only there. We have no link with any ministry, operator, hotel or agent.",
      "Sirf side-by-side facts hain — koi ranking, booking ya visa/quota/Rawdah slot ki guarantee nahi. Cost aur dates official source par verify karein, aur apply/booking/payment sirf wahin khud karein. Kisi ministry, operator, hotel ya agent se hamara koi link nahi.",
      "صرف ساتھ ساتھ حقائق ہیں — کوئی رینکنگ، بکنگ یا ویزا/کوٹہ/روضہ سلاٹ کی ضمانت نہیں۔ لاگت اور تاریخیں سرکاری ماخذ پر تصدیق کریں، اور اپلائی/بکنگ/ادائیگی صرف وہیں خود کریں۔ کسی وزارت، آپریٹر، ہوٹل یا ایجنٹ سے ہمارا کوئی تعلق نہیں۔",
      "حقائق جنباً إلى جنب فقط — لا ترتيب ولا حجز ولا ضمان تأشيرة أو مقعد أو موعد روضة. تحقق من التكلفة والتواريخ في المصدر الرسمي، وقدّم واحجز وادفع بنفسك هناك فقط. لا علاقة لنا بأي وزارة أو مشغّل أو فندق أو وكيل."]),
  };
  const row = (en: string, ur: string, urd: string, ar: string): Quad => [en, ur, urd, ar];
  const options: (CompareItem & { blurb: Quad })[] = [
    {
      id: "hajj-govt-long",
      deadlineText: HAJJ_PAKISTAN_FACTS.deadline, applicationFee: HAJJ_PAKISTAN_FACTS.applicationFee, title: t(row("Hajj — Government long package (Pakistan)", "Hajj — Government long package (Pakistan)", "حج — سرکاری طویل پیکج (پاکستان)", "الحج — الباقة الحكومية الطويلة (باكستان)")),
      subtitle: "MoRA · 38–42 days", url: SRC.mora, source: "mora.gov.pk",
      blurb: row("That cycle: Rs 1,200,000 all-in. CHANGED (checked 21 Dec 2026): a few refund-vacated seats REOPENED 21 Dec 2026, 10:00am PKT and registration is OPEN now, first-come first-served, lump sum via 1LINK PSID (MoRA). Seat count/closing date not announced.", "Us cycle mein: Rs 12,00,000 sab shamil. CHANGED (checked 21 Dec 2026): refund se khali chand seats 21 Dec 2026 subah 10:00 PKT dobara KHUL chuki hain, registration ab OPEN hai, first-come first-served, poori raqam ek saath 1LINK PSID se (MoRA). Seat count/closing date announce nahi hui.", "اس سائیکل میں: 12,00,000 روپے سب شامل۔ تبدیل شدہ، تصدیق 21 دسمبر 2026: ریفنڈ سے خالی چند سیٹیں 21 دسمبر 2026 صبح 10:00 دوبارہ کھل چکی ہیں، رجسٹریشن اب کھلی ہے، پہلے آئیے پہلے پائیے، پوری رقم ایک ساتھ 1LINK PSID سے (وزارت)۔ سیٹ تعداد/اختتامی تاریخ کا اعلان نہیں ہوا۔", "تلك الدورة: 1,200,000 روبية شاملاً كل شيء. تغيّر، تحقق 21 ديسمبر 2026: مقاعد قليلة شغرت بالاسترداد أُعيد فتحها 21 ديسمبر 2026 الساعة 10:00 والتسجيل مفتوح الآن، بالأسبقية، دفعة واحدة عبر 1LINK PSID (الوزارة). لم يُعلن عدد المقاعد/تاريخ الإغلاق."),
      rows: [
        { label: t(row("Cost", "Cost", "لاگت", "التكلفة")), value: t(row("Rs 1,200,000 (Hajj 2027 cycle, incl. flight, shared stay, food, transport, AC maktab, qurbani, training, vaccination, SIM, medical, takaful, 5L Zamzam). Re-verify next cycle.", "Rs 12,00,000 (Hajj 2027 cycle, flight, shared stay, khana, transport, AC maktab, qurbani, training, vaccination, SIM, medical, takaful, 5L Zamzam shamil). Next cycle dobara verify karein.", "12,00,000 روپے (حج 2027 سائیکل، پرواز، مشترکہ رہائش، کھانا، ٹرانسپورٹ، اے سی مکتب، قربانی، تربیت، ویکسین، سم، طبی، تکافل، 5 لیٹر زمزم شامل)۔ اگلا سائیکل دوبارہ تصدیق کریں۔", "1,200,000 روبية (دورة حج 2027، شامل الطيران والسكن المشترك والطعام والنقل ومكتباً مكيّفاً والأضحية والتدريب والتطعيم وشريحة والرعاية والتكافل و5 لترات زمزم). تحقق للدورة التالية.")) },
        { label: t(row("Deadline / status", "Aakhri tareekh / status", "آخری تاریخ / حیثیت", "الموعد / الحالة")), value: t(row("CHANGED (MoRA notice 17 Dec 2026, checked 21 Dec 2026): registration REOPENED 21 Dec 2026 at 10:00am PKT for a few refund-vacated long/short seats and is OPEN now, first-come first-served, full lump sum via 1LINK PSID, only in Pak Hajj app / hajj.mora.gov.pk. Seat count and closing date not announced.", "CHANGED (MoRA notice 17 Dec 2026, checked 21 Dec 2026): registration 21 Dec 2026 subah 10:00 PKT dobara KHUL chuki hai aur ab OPEN hai, refund se khali chand long/short seats, first-come first-served, poori raqam ek saath 1LINK PSID se, sirf Pak Hajj app / hajj.mora.gov.pk mein. Seat count aur closing date announce nahi hui.", "تبدیل شدہ (وزارت اعلان 17/18 دسمبر 2026، تصدیق 21 دسمبر 2026): رجسٹریشن 21 دسمبر 2026 صبح 10:00 دوبارہ کھل چکی ہے اور اب کھلی ہے، ریفنڈ سے خالی چند طویل/مختصر سیٹیں، پہلے آئیے پہلے پائیے، پوری رقم ایک ساتھ 1LINK PSID سے، صرف Pak Hajj ایپ / hajj.mora.gov.pk میں۔ سیٹ تعداد اور اختتامی تاریخ کا اعلان نہیں ہوا۔", "تغيّر (إعلان الوزارة 17/18 ديسمبر 2026، تحقق 21 ديسمبر 2026): أُعيد فتح التسجيل 21 ديسمبر 2026 الساعة 10:00 لمقاعد قليلة طويلة/قصيرة شغرت بالاسترداد وهو مفتوح الآن، بالأسبقية، دفعة واحدة عبر 1LINK PSID، فقط في Pak Hajj / hajj.mora.gov.pk. لم يُعلن عدد المقاعد وتاريخ الإغلاق.")) },
        { label: t(row("Eligibility", "Eligibility", "اہلیت", "الأهلية")), value: t(row("Pakistan government scheme rules for that cycle (passport, health/vaccination, prior-Hajj rules). Check MoRA announcement.", "Us cycle ke Pakistan government scheme rules (passport, sehat/vaccination, pehle Hajj ke rules). MoRA announcement check karein.", "اس سائیکل کے پاکستانی سرکاری اسکیم قواعد (پاسپورٹ، صحت/ویکسین، سابقہ حج قواعد)۔ وزارت کا اعلان چیک کریں۔", "قواعد الحصة الحكومية الباكستانية لتلك الدورة (الجواز، الصحة/التطعيم، قواعد الحج السابق). راجع إعلان الوزارة.")) },
        { label: t(row("Language / support", "Zuban / support", "زبان / معاونت", "اللغة / الدعم")), value: t(row("Urdu/English training and guidance in the scheme; rites guidance in your language via official guides.", "Scheme mein Urdu/English training aur guidance; manasik guidance official guides se apni zuban mein.", "اسکیم میں اردو/انگریزی تربیت اور رہنمائی؛ مناسک رہنمائی سرکاری گائیڈز سے اپنی زبان میں۔", "تدريب وإرشاد بالأردية/الإنجليزية في الحصة؛ وإرشاد المناسك بلغتك عبر الأدلة الرسمية.")) },
        { label: t(row("Funding", "Funding", "فنڈنگ", "التمويل")), value: t(row("Self-paid in official instalments only. No agent, no direct operator payment.", "Sirf official qiston mein khud payment. Koi agent nahi, operator ko direct payment nahi.", "صرف سرکاری قسطوں میں خود ادائیگی۔ کوئی ایجنٹ نہیں، آپریٹر کو براہ راست ادائیگی نہیں۔", "دفع ذاتي بالأقساط الرسمية فقط. لا وكيل ولا دفع مباشر لمشغّل.")) },
      ],
    },
    {
      id: "hajj-govt-short",
      deadlineText: HAJJ_PAKISTAN_FACTS.deadline, applicationFee: HAJJ_PAKISTAN_FACTS.applicationFee, title: t(row("Hajj — Government short package (Pakistan)", "Hajj — Government short package (Pakistan)", "حج — سرکاری مختصر پیکج (پاکستان)", "الحج — الباقة الحكومية القصيرة (باكستان)")),
      subtitle: "MoRA · 20–25 days", url: SRC.mora, source: "mora.gov.pk",
      blurb: row("That cycle: Rs 1,300,000, fewer days. CHANGED: a few refund-vacated short seats REOPENED 21 Dec 2026, 10:00am PKT — registration OPEN now, first-come first-served (MoRA, checked 21 Dec 2026).", "Us cycle mein: Rs 13,00,000, kam din. CHANGED: refund se khali chand short seats 21 Dec 2026 subah 10:00 PKT dobara KHUL chuki hain — registration ab OPEN hai, first-come first-served (MoRA, checked 21 Dec 2026).", "اس سائیکل میں: 13,00,000 روپے، کم دن۔ تبدیل شدہ: ریفنڈ سے خالی چند مختصر سیٹیں 21 دسمبر 2026 صبح 10:00 دوبارہ کھل چکی ہیں، رجسٹریشن اب کھلی ہے، پہلے آئیے پہلے پائیے (وزارت، تصدیق 21 دسمبر 2026)۔", "تلك الدورة: 1,300,000 روبية، أيام أقل. تغيّر: مقاعد قصيرة قليلة شغرت بالاسترداد أُعيد فتحها 21 ديسمبر 2026 الساعة 10:00 والتسجيل مفتوح الآن، بالأسبقية (الوزارة، تحقق 21 ديسمبر 2026)."),
      rows: [
        { label: t(row("Cost", "Cost", "لاگت", "التكلفة")), value: t(row("Rs 1,300,000 (Hajj 2027 cycle). Shorter stay costs more per day — compare what is included on MoRA.", "Rs 13,00,000 (Hajj 2027 cycle). Kam stay ka per-day kharcha zyada hai — MoRA par shamil cheezein compare karein.", "13,00,000 روپے (حج 2027 سائیکل)۔ کم قیام کا یومیہ خرچ زیادہ ہے — وزارت پر شامل چیزیں موازنہ کریں۔", "1,300,000 روبية (دورة حج 2027). الإقامة الأقصر أغلى يومياً — قارن المشمولات لدى الوزارة.")) },
        { label: t(row("Deadline / status", "Aakhri tareekh / status", "آخری تاریخ / حیثیت", "الموعد / الحالة")), value: t(row("CHANGED — OPEN: reopened 21 Dec 2026, 10:00am PKT, first-come first-served, lump sum 1LINK PSID, Pak Hajj app / hajj.mora.gov.pk only. Seat count/closing date not announced (MoRA, checked 21 Dec 2026).", "CHANGED — OPEN: 21 Dec 2026 subah 10:00 PKT dobara KHUL chuka hai, first-come first-served, poori raqam 1LINK PSID se, sirf Pak Hajj app / hajj.mora.gov.pk. Seat count/closing date announce nahi hui (MoRA, checked 21 Dec 2026).", "تبدیل شدہ — کھلا ہے: 21 دسمبر 2026 صبح 10:00 دوبارہ کھل چکا ہے، پہلے آئیے پہلے پائیے، پوری رقم 1LINK PSID سے، صرف Pak Hajj ایپ / hajj.mora.gov.pk۔ سیٹ تعداد/اختتامی تاریخ کا اعلان نہیں ہوا (وزارت، تصدیق 21 دسمبر 2026)۔", "تغيّر — مفتوح الآن: أُعيد الفتح 21 ديسمبر 2026 الساعة 10:00، بالأسبقية، دفعة واحدة 1LINK PSID، فقط Pak Hajj / hajj.mora.gov.pk. لم يُعلن عدد المقاعد/تاريخ الإغلاق (الوزارة، تحقق 21 ديسمبر 2026).")) },
        { label: t(row("Eligibility", "Eligibility", "اہلیت", "الأهلية")), value: t(row("Same government scheme rules; short package suits limited leave, not limited budget.", "Wohi government scheme rules; short package kam chhutti walon ke liye hai, kam budget walon ke liye nahi.", "وہی سرکاری اسکیم قواعد؛ مختصر پیکج کم چھٹی والوں کے لیے ہے، کم بجٹ والوں کے لیے نہیں۔", "قواعد الحصة الحكومية نفسها؛ الباقة القصيرة تناسب إجازة محدودة لا ميزانية محدودة.")) },
        { label: t(row("Language / support", "Zuban / support", "زبان / معاونت", "اللغة / الدعم")), value: t(row("Urdu/English scheme training and official guides.", "Urdu/English scheme training aur official guides.", "اردو/انگریزی اسکیم تربیت اور سرکاری گائیڈز۔", "تدريب الحصة بالأردية/الإنجليزية والأدلة الرسمية.")) },
        { label: t(row("Funding", "Funding", "فنڈنگ", "التمويل")), value: t(row("Self-paid official instalments only.", "Sirf official qiston mein khud payment.", "صرف سرکاری قسطوں میں خود ادائیگی۔", "دفع ذاتي بالأقساط الرسمية فقط.")) },
      ],
    },
    {
      id: "umrah-operator",
      deadlineText: UMRAH_OFFICIAL_FACTS.deadline, applicationFee: UMRAH_OFFICIAL_FACTS.applicationFee, title: t(row("Umrah — via MoRA-attested operator (Pakistan route)", "Umrah — MoRA-attested operator se (Pakistan route)", "عمرہ — وزارت سے تصدیق شدہ آپریٹر سے (پاکستان راستہ)", "العمرة — عبر مشغّل معتمد من الوزارة (مسار باكستان)")),
      subtitle: "Umrah 1448 · open", url: SRC.ksaVisaUmrah, source: "ksavisa.sa",
      blurb: row("Official visa fee US$80 + service/insurance items; package price is an operator estimate.", "Official visa fee US$80 + service/insurance items; package price operator estimate hai.", "سرکاری ویزا فیس 80 امریکی ڈالر + سروس/انشورنس؛ پیکج قیمت آپریٹر تخمینہ ہے۔", "رسوم التأشيرة الرسمية 80 دولاراً + خدمات/تأمين؛ سعر الباقة تقدير مشغّل."),
      rows: [
        { label: t(row("Cost", "Cost", "لاگت", "التكلفة")), value: t(row("Official Umrah visa: US$80 + US$10.50 + US$10.50 + insurance (KSA Visa). Hotel/transport/package prices are operator estimates — get the split in writing.", "Official Umrah visa: US$80 + US$10.50 + US$10.50 + insurance (KSA Visa). Hotel/transport/package prices operator estimates hain — split likh kar lein.", "سرکاری عمرہ ویزا: 80 + 10.50 + 10.50 ڈالر + انشورنس (KSA Visa)۔ ہوٹل/ٹرانسپورٹ/پیکج قیمتیں آپریٹر تخمینے ہیں — تقسیم لکھ کر لیں۔", "تأشيرة العمرة الرسمية: 80 + 10.50 + 10.50 دولاراً + تأمين (KSA Visa). أسعار الفندق/النقل/الباقة تقديرات مشغّل — خذ التفصيل كتابة.")) },
        { label: t(row("Deadline / status", "Aakhri tareekh / status", "آخری تاریخ / حیثیت", "الموعد / الحالة")), value: t(row("Umrah 1448: last visa issuance 9 Mar 2027, last entry 23 Mar 2027, last departure 7 Apr 2027.", "Umrah 1448: visa ki aakhri tareekh 9 Mar 2027, entry 23 Mar 2027, wapsi 7 Apr 2027.", "عمرہ 1448: ویزا آخری تاریخ 9 مارچ 2027، داخلہ 23 مارچ 2027، واپسی 7 اپریل 2027۔", "عمرة 1448: آخر إصدار تأشيرة 9 مارس 2027، آخر دخول 23 مارس 2027، آخر مغادرة 7 أبريل 2027.")) },
        { label: t(row("Eligibility", "Eligibility", "اہلیت", "الأهلية")), value: t(row("Pakistan route generally needs a MoRA-attested operator with hotel/transport reference before visa. Verify the operator officially.", "Pakistan route mein aam tor par visa se pehle MoRA-attested operator aur hotel/transport reference chahiye. Operator officially verify karein.", "پاکستان راستے میں عام طور پر ویزا سے پہلے وزارت سے تصدیق شدہ آپریٹر اور ہوٹل/ٹرانسپورٹ حوالہ چاہیے۔ آپریٹر سرکاری طور پر تصدیق کریں۔", "مسار باكستان يحتاج عادة مشغّلاً معتمداً من الوزارة مع مرجع فندق/نقل قبل التأشيرة. تحقق من المشغّل رسمياً.")) },
        { label: t(row("Language / support", "Zuban / support", "زبان / معاونت", "اللغة / الدعم")), value: t(row("Nusuk permits (Umrah/Rawdah) are free — anyone charging for the permit itself is a red flag.", "Nusuk permits (Umrah/Rawdah) muft hain — permit ke paisay mangne wala red flag hai.", "نسک پرمٹ (عمرہ/روضہ) مفت ہیں — پرمٹ کے پیسے مانگنے والا خطرے کی علامت ہے۔", "تصاريح نسك (العمرة/الروضة) مجانية — من يطلب مالاً مقابل التصريح علامة خطر.")) },
        { label: t(row("Funding", "Funding", "فنڈنگ", "التمويل")), value: t(row("Self-paid. Pay only against written package split and official receipts.", "Khud payment. Sirf likhi hui package split aur official receipts par pay karein.", "خود ادائیگی۔ صرف لکھی ہوئی پیکج تقسیم اور سرکاری رسیدوں پر ادائیگی کریں۔", "دفع ذاتي. ادفع فقط مقابل تفصيل باقة مكتوب وإيصالات رسمية.")) },
      ],
    },
    {
      id: "umrah-nusuk",
      deadlineText: UMRAH_OFFICIAL_FACTS.deadline, applicationFee: UMRAH_OFFICIAL_FACTS.applicationFee, title: t(row("Umrah — Nusuk / tourist eVisa route (eligible passports)", "Umrah — Nusuk / tourist eVisa route (eligible passports)", "عمرہ — نسک / سیاحتی ای ویزا راستہ (اہل پاسپورٹ)", "العمرة — مسار نسك / التأشيرة السياحية الإلكترونية (جوازات مؤهلة)")),
      subtitle: "Nusuk · eligibility varies", url: SRC.nusukUmrahVisa, source: "nusuk.sa",
      blurb: row("Direct route only where officially eligible — Pakistan eligibility is conflicting, never assume.", "Direct route sirf jahan officially eligible ho — Pakistan eligibility mutazaad hai, kabhi assume na karein.", "براہ راست راستہ صرف جہاں سرکاری طور پر اہل ہو — پاکستان اہلیت متضاد ہے، کبھی فرض نہ کریں۔", "مسار مباشر فقط حيث الأهلية رسمية — أهلية باكستان متضاربة، لا تفترض أبداً."),
      rows: [
        { label: t(row("Cost", "Cost", "لاگت", "التكلفة")), value: t(row("Visa/permit fees as shown inside Nusuk/KSA Visa at application; Umrah and Rawdah permits themselves are free.", "Visa/permit fees application ke waqt Nusuk/KSA Visa ke andar dikhti hain; Umrah aur Rawdah permits khud muft hain.", "ویزا/پرمٹ فیس درخواست کے وقت نسک/KSA Visa میں دکھتی ہے؛ عمرہ اور روضہ پرمٹ خود مفت ہیں۔", "رسوم التأشيرة/التصريح تظهر داخل نسك/KSA Visa عند التقديم؛ تصريحا العمرة والروضة مجانيان.")) },
        { label: t(row("Deadline / status", "Aakhri tareekh / status", "آخری تاریخ / حیثیت", "الموعد / الحالة")), value: t(row("Same Umrah 1448 season dates; Rawdah permit is advance-booked, once per 365 days, with a confirmation window.", "Wohi Umrah 1448 season dates; Rawdah permit pehle book hota hai, 365 din mein ek dafa, confirmation window ke saath.", "وہی عمرہ 1448 سیزن تاریخیں؛ روضہ پرمٹ پہلے بک ہوتا ہے، 365 دن میں ایک بار، تصدیقی ونڈو کے ساتھ۔", "تواريخ موسم عمرة 1448 نفسها؛ تصريح الروضة يُحجز مسبقاً مرة كل 365 يوماً مع نافذة تأكيد.")) },
        { label: t(row("Eligibility", "Eligibility", "اہلیت", "الأهلية")), value: t(row("Tourist eVisa + free Nusuk permit for eligible/GCC/US-UK-Schengen holders. Direct Nusuk vs Pakistan operator-only guidance conflicts — confirm your exact passport+residence officially before paying anyone.", "Eligible/GCC/US-UK-Schengen holders ke liye tourist eVisa + muft Nusuk permit. Direct Nusuk aur Pakistan operator-only guidance mein tazad hai — kisi ko pay karne se pehle apna exact passport+residence officially confirm karein.", "اہل/GCC/US-UK-Schengen حاملین کے لیے سیاحتی ای ویزا + مفت نسک پرمٹ۔ براہ راست نسک اور پاکستان آپریٹر-صرف رہنمائی میں تضاد ہے — کسی کو ادائیگی سے پہلے اپنا درست پاسپورٹ+رہائش سرکاری طور پر تصدیق کریں۔", "تأشيرة سياحية إلكترونية + تصريح نسك مجاني للمؤهلين/الخليج/أمريكا-بريطانيا-شنغن. إرشاد نسك المباشر ومسار المشغّل لباكستان متضاربان — أكّد جوازك وإقامتك رسمياً قبل الدفع لأي شخص.")) },
        { label: t(row("Language / support", "Zuban / support", "زبان / معاونت", "اللغة / الدعم")), value: t(row("Nusuk app/site in multiple languages; you manage permits yourself.", "Nusuk app/site kai zubanon mein hai; permits aap khud manage karte hain.", "نسک ایپ/سائٹ کئی زبانوں میں ہے؛ پرمٹ آپ خود سنبھالتے ہیں۔", "تطبيق/موقع نسك بلغات متعددة؛ تدير التصاريح بنفسك.")) },
        { label: t(row("Funding", "Funding", "فنڈنگ", "التمويل")), value: t(row("Self-paid on official sites only. We never book or collect money.", "Sirf official sites par khud payment. Hum kabhi booking ya paisa collect nahi karte.", "صرف سرکاری سائٹس پر خود ادائیگی۔ ہم کبھی بکنگ یا رقم جمع نہیں کرتے۔", "دفع ذاتي في المواقع الرسمية فقط. لا نحجز ولا نجمع مالاً أبداً.")) },
      ],
    },
    {
      id: "hotel-vip",
      deadlineText: HOTEL_BOOKING_FACTS.deadline, applicationFee: HOTEL_BOOKING_FACTS.applicationFee, title: t(row("Hotel area — VIP (closest to Haram)", "Hotel area — VIP (Haram ke sab se qareeb)", "ہوٹل علاقہ — VIP (حرم کے سب سے قریب)", "منطقة فندق — VIP (الأقرب للحرم)")),
      subtitle: "Makkah 0–150 m · Madinah 50–400 m", url: SRC.nusuk, source: "nusuk.sa",
      blurb: row("Clock Tower/Jabal Omar; Markaziyah inner. Premium price, flat walk.", "Clock Tower/Jabal Omar; Markaziyah inner. Premium price, seedha paidal rasta.", "کلاک ٹاور/جبل عمر؛ مرکزیہ اندرونی۔ پریمیم قیمت، ہموار پیدل راستہ۔", "برج الساعة/جبل عمر؛ المركزية الداخلية. سعر مرتفع ومشي مستوٍ."),
      rows: [
        { label: t(row("Cost", "Cost", "لاگت", "التكلفة")), value: t(row("Premium market estimate, peak in Ramadan — verify exact hotel/room/sharing before paying. No paid ranking here.", "Premium market estimate, Ramadan mein sab se zyada — pay karne se pehle exact hotel/room/sharing verify karein. Yahan koi paid ranking nahi.", "پریمیم مارکیٹ تخمینہ، رمضان میں سب سے زیادہ — ادائیگی سے پہلے درست ہوٹل/کمرہ/شیئرنگ تصدیق کریں۔ یہاں کوئی پیڈ رینکنگ نہیں۔", "تقدير سوق مرتفع، ذروته في رمضان — تحقق من الفندق/الغرفة/المشاركة قبل الدفع. لا ترتيب مدفوع هنا.")) },
        { label: t(row("Deadline / status", "Aakhri tareekh / status", "آخری تاریخ / حیثیت", "الموعد / الحالة")), value: t(row("Book only after visa route is confirmed; you book/pay yourself on Nusuk or a trusted site.", "Booking sirf visa route confirm honay ke baad; booking/payment aap khud Nusuk ya trusted site par karein.", "بکنگ صرف ویزا راستہ تصدیق کے بعد؛ بکنگ/ادائیگی آپ خود نسک یا قابل بھروسہ سائٹ پر کریں۔", "احجز فقط بعد تأكيد مسار التأشيرة؛ تحجز وتدفع بنفسك عبر نسك أو موقع موثوق.")) },
        { label: t(row("Eligibility", "Eligibility", "اہلیت", "الأهلية")), value: t(row("Best for elderly/wheelchair and short stays; lifts busy at prayer times.", "Buzurg/wheelchair aur short stay ke liye behtareen; namaz ke waqt lifts busy hoti hain.", "بزرگ/وہیل چیئر اور مختصر قیام کے لیے بہترین؛ نماز کے وقت لفٹیں مصروف ہوتی ہیں۔", "الأفضل لكبار السن/الكراسي والإقامات القصيرة؛ المصاعد مزدحمة وقت الصلاة.")) },
        { label: t(row("Language / support", "Zuban / support", "زبان / معاونت", "اللغة / الدعم")), value: t(row("Compare by walking minutes, slope, shuttle and people-per-room — not stars.", "Paidal minutes, charhai, shuttle aur room mein logon se compare karein — stars se nahi.", "پیدل منٹ، چڑھائی، شٹل اور کمرے میں افراد سے موازنہ کریں — ستاروں سے نہیں۔", "قارن بدقائق المشي والانحدار والنقل وعدد الأشخاص بالغرفة — لا بالنجوم.")) },
        { label: t(row("Funding", "Funding", "فنڈنگ", "التمويل")), value: t(row("Self-paid. We never book.", "Khud payment. Hum kabhi booking nahi karte.", "خود ادائیگی۔ ہم کبھی بکنگ نہیں کرتے۔", "دفع ذاتي. لا نحجز أبداً.")) },
      ],
    },
    {
      id: "hotel-simple",
      deadlineText: HOTEL_BOOKING_FACTS.deadline, applicationFee: HOTEL_BOOKING_FACTS.applicationFee, title: t(row("Hotel area — Simple / budget", "Hotel area — Simple / budget", "ہوٹل علاقہ — سادہ / بجٹ", "منطقة فندق — بسيطة / اقتصادية")),
      subtitle: "Makkah 700 m–6 km · Madinah 400–900 m", url: SRC.nusuk, source: "nusuk.sa",
      blurb: row("Misfalah/Jarwal walk or Aziziyah shuttle; Markaziyah outer. Cheapest rooms.", "Misfalah/Jarwal paidal ya Aziziyah shuttle; Markaziyah outer. Sab se saste rooms.", "مسفلہ/جرول پیدل یا عزیزیہ شٹل؛ مرکزیہ بیرونی۔ سب سے سستے کمرے۔", "مشي المسفلة/جرول أو نقل العزيزية؛ المركزية الخارجية. أرخص الغرف."),
      rows: [
        { label: t(row("Cost", "Cost", "لاگت", "التكلفة")), value: t(row("Lowest market estimate; confirm shuttle timing/frequency and room sharing in writing.", "Sab se kam market estimate; shuttle timing/frequency aur room sharing likh kar confirm karein.", "سب سے کم مارکیٹ تخمینہ؛ شٹل وقت/تعدد اور کمرہ شیئرنگ لکھ کر تصدیق کریں۔", "أدنى تقدير سوق؛ أكّد مواعيد النقل ومشاركة الغرفة كتابة.")) },
        { label: t(row("Deadline / status", "Aakhri tareekh / status", "آخری تاریخ / حیثیت", "الموعد / الحالة")), value: t(row("Book only after visa route is confirmed; you book/pay yourself.", "Booking sirf visa route confirm honay ke baad; booking/payment aap khud karein.", "بکنگ صرف ویزا راستہ تصدیق کے بعد؛ بکنگ/ادائیگی آپ خود کریں۔", "احجز فقط بعد تأكيد مسار التأشيرة؛ تحجز وتدفع بنفسك.")) },
        { label: t(row("Eligibility", "Eligibility", "اہلیت", "الأهلية")), value: t(row("Suits fit walkers and longer stays; slope/shuttle matters for elderly.", "Sehatmand paidal chalne walon aur lambe stay ke liye theek; buzurgon ke liye charhai/shuttle ahem hai.", "صحت مند پیدل چلنے والوں اور طویل قیام کے لیے ٹھیک؛ بزرگوں کے لیے چڑھائی/شٹل اہم ہے۔", "يناسب القادرين على المشي والإقامات الطويلة؛ الانحدار/النقل مهم لكبار السن.")) },
        { label: t(row("Language / support", "Zuban / support", "زبان / معاونت", "اللغة / الدعم")), value: t(row("Check exact walking minutes and which gate the hotel faces.", "Exact paidal minutes aur hotel kis gate ki taraf hai, check karein.", "درست پیدل منٹ اور ہوٹل کس دروازے کی طرف ہے، چیک کریں۔", "تحقق من دقائق المشي الدقيقة والباب الذي يواجهه الفندق.")) },
        { label: t(row("Funding", "Funding", "فنڈنگ", "التمويل")), value: t(row("Self-paid. We never book.", "Khud payment. Hum kabhi booking nahi karte.", "خود ادائیگی۔ ہم کبھی بکنگ نہیں کرتے۔", "دفع ذاتي. لا نحجز أبداً.")) },
      ],
    },
  ];
  return (
    <section className={card} aria-label={labels.trayTitle}>
      <h3 className="text-xl font-extrabold">{t(row("Compare Hajj & Umrah options", "Hajj & Umrah options compare karein", "حج و عمرہ آپشنز کا موازنہ کریں", "قارن خيارات الحج والعمرة"))}</h3>
      <StructuredText force className="mt-1 text-sm leading-relaxed text-[var(--dim)]" text={t(row("Pick 2–3 options — government long/short, Umrah routes, VIP vs simple hotel areas — and compare cost, deadline, eligibility, language and funding side by side. Guidance only: we never book, submit or collect money/documents.",
               "2–3 options chunein — government long/short, Umrah routes, VIP vs simple hotel areas — aur cost, deadline, eligibility, zuban aur funding side by side compare karein. Sirf guidance hai: hum kabhi booking, submission ya paisa/documents collect nahi karte.",
               "2–3 آپشن چنیں — سرکاری طویل/مختصر، عمرہ راستے، VIP بمقابلہ سادہ ہوٹل علاقے — اور لاگت، آخری تاریخ، اہلیت، زبان اور فنڈنگ ساتھ ساتھ موازنہ کریں۔ صرف رہنمائی ہے: ہم کبھی بکنگ، درخواست یا رقم/دستاویزات جمع نہیں کرتے۔",
               "اختر 2–3 خيارات — الحكومي الطويل/القصير، مسارات العمرة، مناطق VIP مقابل البسيطة — وقارن التكلفة والموعد والأهلية واللغة والتمويل جنباً إلى جنب. إرشاد فقط: لا نحجز ولا نقدّم ولا نجمع مالاً/مستندات أبداً."))} />
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        {options.map((o) => (
          <article key={o.id} className="rounded-2xl border border-[var(--border)] p-4">
            <h4 className="font-extrabold leading-snug">{o.title}</h4>
            <p className="mt-0.5 text-xs font-semibold text-[var(--dim)]">{o.subtitle}</p>
            <p className="mt-1.5 text-sm leading-relaxed text-[var(--dim)]">{t(o.blurb)}</p>
            <DeadlineFeeBox facts={{ deadline: o.deadlineText, applicationFee: o.applicationFee }} lang={lang} compact className="mt-2.5" />
            <div className="mt-2.5">
              <CompareButton active={compare.ids.includes(o.id)} title={o.title} labels={labels}
                onToggle={() => compare.toggle(o.id, labels.maxThree)} />
            </div>
          </article>
        ))}
      </div>
      <CompareTray labels={labels} message={compare.message}
        onRemove={(id) => compare.toggle(id, labels.maxThree)} onClear={compare.clear}
        items={compare.ids.map((id) => options.find((o) => o.id === id)).filter(Boolean) as CompareItem[]} />
    </section>
  );
}

function HotelAreas({ lang }: { lang: Lang }) {
  const t = (q: Quad) => pick(lang, q);
  const [city, setCity] = useState<"makkah" | "madinah">("makkah");
  const rows: Record<string, { area: string; walk: Quad; note: Quad; tier: string }[]> = {
    makkah: [
      { area: "Clock Tower / Jabal Omar", walk: ["0–150 m, flat", "0–150 m, seedha", "0–150 میٹر، ہموار", "0–150 م، مستوٍ"], tier: "VIP", note: ["Closest to Haram; premium price, lifts busy at prayer times.", "Haram ke sab se qareeb; premium price, namaz ke waqt lifts busy.", "حرم کے سب سے قریب؛ پریمیم قیمت، نماز کے وقت لفٹیں مصروف۔", "الأقرب للحرم؛ سعر مرتفع، والمصاعد مزدحمة وقت الصلاة."] },
      { area: "Ajyad / Ibrahim Khalil Road", walk: ["150–700 m, steep in parts", "150–700 m, kuch jagah charhai", "150–700 میٹر، کہیں چڑھائی", "150–700 م، منحدر جزئياً"], tier: "VIP–Mid", note: ["Walkable for most; slope matters for elderly/wheelchair.", "Zyada tar ke liye paidal mumkin; buzurg/wheelchair ke liye charhai ahem hai.", "اکثر کے لیے پیدل ممکن؛ بزرگ/وہیل چیئر کے لیے چڑھائی اہم ہے۔", "قابل للمشي لمعظم الناس؛ الانحدار مهم لكبار السن/الكراسي."] },
      { area: "Misfalah / Jarwal", walk: ["700 m–1.5 km walk", "700 m–1.5 km paidal", "700 میٹر–1.5 کلومیٹر پیدل", "700 م–1.5 كم مشياً"], tier: "Simple–Mid", note: ["Budget walk; check exact walking minutes, not stars.", "Budget walk; stars nahi, exact paidal minutes check karein.", "بجٹ واک؛ ستارے نہیں، درست پیدل منٹ چیک کریں۔", "مشي اقتصادي؛ تحقق من دقائق المشي لا النجوم."] },
      { area: "Aziziyah / Shisha / Kudai", walk: ["3–6 km, shuttle needed", "3–6 km, shuttle lazmi", "3–6 کلومیٹر، شٹل لازمی", "3–6 كم، يلزم نقل ترددي"], tier: "Simple", note: ["Cheapest rooms; confirm shuttle timing/frequency in writing.", "Sab se saste rooms; shuttle timing/frequency likh kar confirm karein.", "سب سے سستے کمرے؛ شٹل وقت/تعدد لکھ کر تصدیق کریں۔", "أرخص الغرف؛ أكّد مواعيد النقل الترددي كتابة."] },
    ],
    madinah: [
      { area: "Markaziyah (inner)", walk: ["50–400 m, flat", "50–400 m, seedha", "50–400 میٹر، ہموار", "50–400 م، مستوٍ"], tier: "VIP", note: ["Closest to Masjid-e-Nabvi gates; premium in Ramadan.", "Masjid-e-Nabvi gates ke sab se qareeb; Ramadan mein premium.", "مسجد نبوی کے دروازوں کے سب سے قریب؛ رمضان میں پریمیم۔", "الأقرب لأبواب المسجد النبوي؛ مرتفع في رمضان."] },
      { area: "Markaziyah (outer) / Quba Road side", walk: ["400–900 m walk", "400–900 m paidal", "400–900 میٹر پیدل", "400–900 م مشياً"], tier: "Simple–Mid", note: ["Good balance; check which gate your hotel faces.", "Acha balance; check karein hotel kis gate ki taraf hai.", "اچھا توازن؛ دیکھیں ہوٹل کس دروازے کی طرف ہے۔", "توازن جيد؛ تحقق من الباب الذي يواجهه الفندق."] },
    ],
  };
  return (
    <section id="hajj-hotels" className={`${card} scroll-mt-[132px] lg:scroll-mt-[76px]`}>
      <h3 className="flex items-center gap-2 text-xl font-extrabold">
        <BedDouble className="text-[var(--gold)]" aria-hidden />
        {t(["Hotel areas — compare by walking minutes, not stars", "Hotel areas — stars nahi, paidal minutes se compare karein", "ہوٹل علاقے — ستاروں سے نہیں، پیدل منٹ سے موازنہ کریں", "مناطق الفنادق — قارن بدقائق المشي لا بالنجوم"])}
      </h3>
      <StructuredText force className="mt-1 text-sm leading-relaxed text-[var(--dim)]" text={t(["Information only — we have no hotel partnership or paid ranking, and we never book. You book and pay yourself on Nusuk or a trusted site. Distances are approximate area bands; verify the exact hotel location, slope, shuttle and people-per-room before paying.",
            "Sirf information hai — kisi hotel se hamari partnership ya paid ranking nahi, aur hum booking kabhi nahi karte. Booking aur payment aap khud Nusuk ya trusted site par karein. Distances takreeban area bands hain; pay karne se pehle exact hotel location, charhai, shuttle aur room mein logon ki tadaad verify karein.",
            "صرف معلومات ہے — کسی ہوٹل سے ہماری شراکت یا پیڈ رینکنگ نہیں، اور ہم بکنگ کبھی نہیں کرتے۔ بکنگ اور ادائیگی آپ خود نسک یا قابل بھروسہ سائٹ پر کریں۔ فاصلے تقریبی علاقائی حدود ہیں؛ ادائیگی سے پہلے درست مقام، چڑھائی، شٹل اور کمرے میں افراد کی تعداد تصدیق کریں۔",
            "معلومات فقط — لا شراكة فندقية ولا ترتيب مدفوع، ولا نحجز أبداً. أنت تحجز وتدفع بنفسك عبر نسك أو موقع موثوق. المسافات نطاقات تقريبية؛ تحقق من الموقع الدقيق والانحدار والنقل وعدد الأشخاص بالغرفة قبل الدفع."])} />
      <div className="mt-3 flex gap-2" role="group" aria-label="Hotel city">
        {(["makkah", "madinah"] as const).map((c) => (
          <button key={c} type="button" aria-pressed={city === c} onClick={() => setCity(c)}
            className={`rounded-xl px-4 py-2.5 font-bold ${city === c ? "bg-[#1d4ed8] text-white dark:bg-[#a67c1f] dark:text-[#0b1220]" : "border border-[var(--border)]"}`}>
            {c === "makkah" ? t(["Makkah", "Makkah", "مکہ", "مكة"]) : t(["Madinah", "Madinah", "مدینہ", "المدينة"])}
          </button>
        ))}
      </div>
      <div className="mt-3 space-y-2">
        {(rows[city] ?? []).map((r) => (
          <article key={r.area} className="rounded-2xl border border-[var(--border)] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="font-extrabold">{r.area}</h4>
              <span className="rounded-full bg-[#a67c1f]/15 px-2.5 py-1 text-xs font-extrabold">{r.tier}</span>
            </div>
            <p className="mt-1 text-sm font-semibold text-[var(--teal)]">{t(r.walk)}</p>
            <p className="mt-0.5 text-sm leading-relaxed text-[var(--dim)]">{t(r.note)}</p>
          </article>
        ))}
      </div>
      <p className="mt-3 flex items-start gap-2 text-sm leading-relaxed">
        <TrainFront size={17} className="mt-0.5 shrink-0 text-[var(--gold)]" aria-hidden />
        <span>{t(["Haramain high-speed train Makkah–Madinah takes about 2h15. Book only on the official site sar.hhr.sa — you book and pay yourself; we never book.",
                   "Haramain high-speed train Makkah–Madinah takreeban 2 ghantay 15 minute leti hai. Booking sirf official site sar.hhr.sa par karein — booking aur payment aap khud karein; hum kabhi booking nahi karte.",
                   "حرمین ہائی اسپیڈ ٹرین مکہ–مدینہ تقریباً 2 گھنٹے 15 منٹ لیتی ہے۔ بکنگ صرف سرکاری سائٹ sar.hhr.sa پر کریں — بکنگ اور ادائیگی آپ خود کریں؛ ہم کبھی بکنگ نہیں کرتے۔",
                   "قطار الحرمين السريع مكة–المدينة يستغرق نحو ساعتين وربع. احجز فقط عبر الموقع الرسمي sar.hhr.sa — أنت تحجز وتدفع بنفسك؛ لا نحجز أبداً."])}</span>
      </p>
    </section>
  );
}

/* ---------------- Packages & expenses (separate section) ----------------
   Official figures and estimates are always labelled separately.
   We invent no package prices: hotel/flight/food rates are the user's
   own entered quotes in the calculator below. */
function Badge({ kind, lang }: { kind: "official" | "estimate" | "quote"; lang: Lang }) {
  const t = (q: Quad) => pick(lang, q);
  const label = kind === "official"
    ? t(["OFFICIAL", "OFFICIAL", "سرکاری", "رسمي"])
    : kind === "quote"
      ? t(["YOUR QUOTE", "AAP KA QUOTE", "آپ کا کوٹ", "عرضك"])
      : t(["ESTIMATE", "ESTIMATE", "تخمینہ", "تقدير"]);
  const cls = kind === "official"
    ? "bg-[#15803d]/15 text-[var(--teal)]"
    : kind === "quote"
      ? "bg-[#1d4ed8]/10 text-[var(--text)]"
      : "bg-[#a67c1f]/20 text-[var(--amber)]";
  return <span className={`rounded-full px-2 py-0.5 text-[11px] font-extrabold tracking-wide ${cls}`}>{label}</span>;
}

function PackagesExpenses({ lang, currency, locale }: { lang: Lang; currency: string; locale: string }) {
  const t = (q: Quad) => pick(lang, q);
  const tiers: { name: Quad; makkah: Quad; madinah: Quad; sharing: Quad; food: Quad }[] = [
    {
      name: ["SIMPLE (budget)", "SIMPLE (budget)", "سادہ (بجٹ)", "بسيط (اقتصادي)"],
      makkah: ["700 m–1.5 km walk (Misfalah/Jarwal) or 3–6 km shuttle (Aziziyah/Shisha/Kudai)", "700 m–1.5 km paidal (Misfalah/Jarwal) ya 3–6 km shuttle (Aziziyah/Shisha/Kudai)", "700 میٹر–1.5 کلومیٹر پیدل (مسفلہ/جرول) یا 3–6 کلومیٹر شٹل (عزیزیہ/شیشہ/کدی)", "مشي 700 م–1.5 كم (المسفلة/جرول) أو نقل 3–6 كم (العزيزية/الششة/كدي)"],
      madinah: ["400–900 m walk (Markaziyah outer / Quba Road side)", "400–900 m paidal (Markaziyah outer / Quba Road side)", "400–900 میٹر پیدل (مرکزیہ بیرونی / قباء روڈ طرف)", "مشي 400–900 م (المركزية الخارجية / جهة طريق قباء)"],
      sharing: ["Usually quad sharing (4 in a room) — cheapest per person", "Aam tor par quad sharing (room mein 4) — per person sab se sasta", "عام طور پر کواڈ شیئرنگ (کمرے میں 4) — فی فرد سب سے سستا", "عادة مشاركة رباعية (4 في الغرفة) — الأرخص للشخص"],
      food: ["Basic food / own food, shared bus transport", "Saada khana / apna khana, shared bus transport", "سادہ کھانا / اپنا کھانا، مشترکہ بس ٹرانسپورٹ", "طعام بسيط / طعامك الخاص، نقل بالحافلة المشتركة"],
    },
    {
      name: ["STANDARD (mid)", "STANDARD (mid)", "معیاری (درمیانہ)", "قياسي (متوسط)"],
      makkah: ["150–700 m walk (Ajyad / Ibrahim Khalil Road; slope in parts)", "150–700 m paidal (Ajyad / Ibrahim Khalil Road; kuch jagah charhai)", "150–700 میٹر پیدل (اجیاد / ابراہیم خلیل روڈ؛ کہیں چڑھائی)", "مشي 150–700 م (أجياد / طريق إبراهيم الخليل؛ انحدار جزئي)"],
      madinah: ["200–600 m walk (Markaziyah)", "200–600 m paidal (Markaziyah)", "200–600 میٹر پیدل (مرکزیہ)", "مشي 200–600 م (المركزية)"],
      sharing: ["Usually triple sharing (3 in a room)", "Aam tor par triple sharing (room mein 3)", "عام طور پر ٹرپل شیئرنگ (کمرے میں 3)", "عادة مشاركة ثلاثية (3 في الغرفة)"],
      food: ["Hotel breakfast or set meals, shared transport", "Hotel nashta ya set khana, shared transport", "ہوٹل ناشتہ یا مقررہ کھانا، مشترکہ ٹرانسپورٹ", "فطور فندق أو وجبات محددة، نقل مشترك"],
    },
    {
      name: ["VIP (expensive, near Haram)", "VIP (mehenga, Haram ke qareeb)", "وی آئی پی (مہنگا، حرم کے قریب)", "VIP (مرتفع، قرب الحرم)"],
      makkah: ["0–150 m, flat (Clock Tower / Jabal Omar) — most expensive hotels", "0–150 m, seedha (Clock Tower / Jabal Omar) — sab se mehngay hotels", "0–150 میٹر، ہموار (کلاک ٹاور / جبل عمر) — سب سے مہنگے ہوٹل", "0–150 م، مستوٍ (برج الساعة / جبل عمر) — أغلى الفنادق"],
      madinah: ["50–400 m, flat (Markaziyah inner, near Masjid-e-Nabvi gates)", "50–400 m, seedha (Markaziyah inner, Masjid-e-Nabvi gates ke qareeb)", "50–400 میٹر، ہموار (مرکزیہ اندرونی، مسجد نبوی کے دروازوں کے قریب)", "50–400 م، مستوٍ (المركزية الداخلية، قرب أبواب المسجد النبوي)"],
      sharing: ["Usually double sharing (2 in a room) or single — highest per person", "Aam tor par double sharing (room mein 2) ya single — per person sab se zyada", "عام طور پر ڈبل شیئرنگ (کمرے میں 2) یا سنگل — فی فرد سب سے زیادہ", "عادة مشاركة مزدوجة (2 في الغرفة) أو مفرد — الأعلى للشخص"],
      food: ["Buffet meals, private / fast transport, Haramain train option", "Buffet khana, private / tez transport, Haramain train option", "بوفے کھانا، پرائیویٹ / تیز ٹرانسپورٹ، حرمین ٹرین آپشن", "وجبات بوفيه، نقل خاص / سريع، خيار قطار الحرمين"],
    },
  ];
  const childRows: { age: Quad; umrah: Quad; hajj: Quad }[] = [
    {
      age: ["Baby under 2 years (infant)", "2 saal se chota bacha (infant)", "2 سال سے چھوٹا بچہ (انفنٹ)", "رضيع دون سنتين"],
      umrah: ["Own passport + own visa + insurance — visa fee same as adult, no child discount listed officially. Nusuk Umrah permit is for children over 5; children of all ages may enter the Grand Mosque for prayers with parents (haj.gov.sa). Flight: commonly about 10% of adult fare on lap, no seat — estimate, check your airline; taxes extra. Hotel: usually shares parents' bed.", "Apna passport + apna visa + insurance — visa fee adult jitni, official child discount listed nahi. Nusuk Umrah permit 5 saal se baray bachon ke liye hai; har age ke bachay walidain ke saath Grand Mosque mein namaz ke liye ja saktay hain (haj.gov.sa). Flight: aam tor par godi mein adult fare ka takreeban 10%, seat nahi — estimate hai, apni airline se check karein; taxes alag. Hotel: aam tor par walidain ke bed par.", "اپنا پاسپورٹ + اپنا ویزا + انشورنس — ویزا فیس بالغ جتنی، سرکاری بچہ رعایت درج نہیں۔ نسک عمرہ پرمٹ 5 سال سے بڑے بچوں کے لیے ہے؛ ہر عمر کے بچے والدین کے ساتھ مسجد الحرام میں نماز کے لیے جا سکتے ہیں (haj.gov.sa)۔ پرواز: عام طور پر گود میں بالغ کرایے کا تقریباً 10٪، نشست نہیں — تخمینہ ہے، اپنی ایئرلائن سے چیک کریں؛ ٹیکس الگ۔ ہوٹل: عام طور پر والدین کے بستر پر۔", "جواز خاص + تأشيرة خاصة + تأمين — رسم التأشيرة كالبالغ، لا خصم أطفال رسمي مذكور. تصريح نسك للعمرة للأطفال فوق 5 سنوات؛ ويمكن للأطفال بكل الأعمار دخول المسجد الحرام للصلاة مع الوالدين (haj.gov.sa). الطيران: عادة نحو 10٪ من أجرة البالغ على الحضن دون مقعد — تقدير، تحقق من شركتك؛ الضرائب إضافية. الفندق: عادة يشارك سرير الوالدين."],
      hajj: ["Not permitted for Hajj under the under-12 rule (see below).", "Under-12 rule ke tehat Hajj ke liye allowed nahi (neeche dekhein).", "12 سال سے کم قاعدے کے تحت حج کے لیے اجازت نہیں (نیچے دیکھیں)۔", "غير مسموح للحج وفق قاعدة دون 12 سنة (انظر أدناه)."],
    },
    {
      age: ["Child 2–4 years", "Bacha 2–4 saal", "بچہ 2–4 سال", "طفل 2–4 سنوات"],
      umrah: ["Own passport + visa + insurance, visa fee same as adult. Own flight seat: commonly about 75% of adult fare — estimate, some fares give no child discount, check airline. Hotel bed: shares parents' bed or extra bed if you pay for it — ask operator in writing. Food: small portion, estimate.", "Apna passport + visa + insurance, visa fee adult jitni. Apni flight seat: aam tor par adult fare ka takreeban 75% — estimate hai, kuch fares par child discount nahi milta, airline se check karein. Hotel bed: walidain ke bed par ya extra bed agar pay karein — operator se likh kar poochein. Khana: chota hissa, estimate.", "اپنا پاسپورٹ + ویزا + انشورنس، ویزا فیس بالغ جتنی۔ اپنی پرواز نشست: عام طور پر بالغ کرایے کا تقریباً 75٪ — تخمینہ ہے، کچھ کرایوں پر بچہ رعایت نہیں ملتی، ایئرلائن سے چیک کریں۔ ہوٹل بستر: والدین کے بستر پر یا اضافی بستر اگر ادائیگی کریں — آپریٹر سے لکھ کر پوچھیں۔ کھانا: چھوٹا حصہ، تخمینہ۔", "جواز + تأشيرة + تأمين خاص، رسم التأشيرة كالبالغ. مقعد طيران خاص: عادة نحو 75٪ من أجرة البالغ — تقدير، وبعض الأسعار بلا خصم أطفال، تحقق من الشركة. سرير الفندق: يشارك سرير الوالدين أو سرير إضافي إن دفعت — اسأل المشغّل كتابة. الطعام: حصة صغيرة، تقدير."],
      hajj: ["Not permitted for Hajj under the under-12 rule.", "Under-12 rule ke tehat Hajj ke liye allowed nahi.", "12 سال سے کم قاعدے کے تحت حج کے لیے اجازت نہیں۔", "غير مسموح للحج وفق قاعدة دون 12 سنة."],
    },
    {
      age: ["Child 5–11 years", "Bacha 5–11 saal", "بچہ 5–11 سال", "طفل 5–11 سنة"],
      umrah: ["Own passport + visa + insurance, visa fee same as adult. Nusuk Umrah permit needed (over 5, free). Flight seat commonly about 75% — estimate, check airline. Hotel: often needs own bed in sharing count — confirm in writing. Food: about half adult portion — estimate.", "Apna passport + visa + insurance, visa fee adult jitni. Nusuk Umrah permit lazmi (5 se bara, free). Flight seat aam tor par takreeban 75% — estimate, airline se check karein. Hotel: aksar sharing count mein apna bed chahiye — likh kar confirm karein. Khana: takreeban aadha adult hissa — estimate.", "اپنا پاسپورٹ + ویزا + انشورنس، ویزا فیس بالغ جتنی۔ نسک عمرہ پرمٹ لازم (5 سے بڑا، مفت)۔ پرواز نشست عام طور پر تقریباً 75٪ — تخمینہ، ایئرلائن سے چیک کریں۔ ہوٹل: اکثر شیئرنگ گنتی میں اپنا بستر چاہیے — لکھ کر تصدیق کریں۔ کھانا: تقریباً آدھا بالغ حصہ — تخمینہ۔", "جواز + تأشيرة + تأمين خاص، رسم التأشيرة كالبالغ. تصريح نسك للعمرة لازم (فوق 5، مجاني). مقعد الطيران عادة نحو 75٪ — تقدير، تحقق من الشركة. الفندق: غالباً يحتاج سريراً خاصاً في عدد المشاركة — أكّد كتابة. الطعام: نحو نصف حصة البالغ — تقدير."],
      hajj: ["Not permitted for Hajj under the under-12 rule.", "Under-12 rule ke tehat Hajj ke liye allowed nahi.", "12 سال سے کم قاعدے کے تحت حج کے لیے اجازت نہیں۔", "غير مسموح للحج وفق قاعدة دون 12 سنة."],
    },
    {
      age: ["12–17 years", "12–17 saal", "12–17 سال", "12–17 سنة"],
      umrah: ["Counts as adult for visa, flight seat, hotel bed and food in almost every package.", "Visa, flight seat, hotel bed aur khanay mein takreeban har package mein adult count hota hai.", "ویزا، پرواز نشست، ہوٹل بستر اور کھانے میں تقریباً ہر پیکج میں بالغ شمار ہوتا ہے۔", "يُحسب بالغاً في التأشيرة ومقعد الطيران وسرير الفندق والطعام في كل باقة تقريباً."],
      hajj: ["Allowed for Hajj from Pakistan in the 2026 policy (12 and above; a brief under-15 bar was reversed in May 2026). Full package price like an adult — no child discount in the government scheme. Re-check the age rule for your Hajj year on mora.gov.pk before paying.", "Pakistan se Hajj 2026 policy mein allowed tha (12 ya zyada; under-15 wali mukhtasar pabandi May 2026 mein wapas le li gayi). Adult jaisa poora package price — government scheme mein child discount nahi. Apne Hajj saal ka age rule pay karne se pehle mora.gov.pk par dobara check karein.", "پاکستان سے حج 2026 پالیسی میں اجازت تھی (12 یا زیادہ؛ 15 سے کم والی مختصر پابندی مئی 2026 میں واپس لے لی گئی)۔ بالغ جیسی مکمل پیکج قیمت — سرکاری اسکیم میں بچہ رعایت نہیں۔ اپنے حج سال کا عمر قاعدہ ادائیگی سے پہلے mora.gov.pk پر دوبارہ چیک کریں۔", "كان مسموحاً لحج باكستان في سياسة 2026 (12 فأكثر؛ وأُلغي حظر دون 15 القصير في مايو 2026). سعر باقة كامل كالبالغ — لا خصم أطفال في الحصة الحكومية. أعد التحقق من قاعدة العمر لسنة حجك على mora.gov.pk قبل الدفع."],
    },
  ];
  return (
    <section id="hajj-packages" className={`${card} scroll-mt-[132px] lg:scroll-mt-[76px]`}>
      <h3 className="flex items-center gap-2 text-xl font-extrabold">
        <Wallet className="text-[var(--gold)]" aria-hidden />
        {t(["Packages & expenses — Simple, Standard, VIP", "Packages aur expenses — Simple, Standard, VIP", "پیکجز اور اخراجات — سادہ، معیاری، وی آئی پی", "الباقات والمصاريف — بسيط، قياسي، VIP"])}
      </h3>
      <p className="mt-1.5 text-sm leading-relaxed text-[var(--dim)]">
        {t(["The rites are the same in every package. Money changes only hotel distance from Haram, people per room, food, transport and duration. ",
            "Manasik har package mein ek jaisay hain. Paisa sirf Haram se hotel ki doori, room mein logon ki tadaad, khana, transport aur duration badalta hai. ",
            "مناسک ہر پیکج میں یکساں ہیں۔ رقم صرف حرم سے ہوٹل کا فاصلہ، کمرے میں افراد، کھانا، ٹرانسپورٹ اور مدت بدلتی ہے۔ ",
            "المناسك واحدة في كل باقة. المال يغيّر فقط بُعد الفندق عن الحرم وعدد الأشخاص بالغرفة والطعام والنقل والمدة. "])}
        <Badge kind="official" lang={lang} />{" "}
        {t(["= government figure. ", "= government figure hai. ", "= سرکاری اعداد ہے۔ ", "= رقم حكومي. "])}
        <Badge kind="estimate" lang={lang} />{" "}
        {t(["= market/airline estimate — check before paying. ", "= market/airline estimate hai — pay karne se pehle check karein. ", "= مارکیٹ/ایئرلائن تخمینہ ہے — ادائیگی سے پہلے چیک کریں۔ ", "= تقدير سوق/طيران — تحقق قبل الدفع. "])}
        <Badge kind="quote" lang={lang} />{" "}
        {t(["= only if you yourself typed a rate in the calculator (optional small link). Rates software khud batata hai — aap ko kuch likhna nahi. We never book or collect money.",
            "= sirf tab jab aap ne khud calculator mein koi rate likha ho (optional chota link). Rates software khud batata hai — aap ko kuch likhna nahi. Hum kabhi booking ya paisa collect nahi karte.",
            "= صرف تب جب آپ نے خود کیلکولیٹر میں کوئی نرخ لکھا ہو (اختیاری چھوٹا لنک)۔ نرخ سافٹ ویئر خود بتاتا ہے — آپ کو کچھ لکھنا نہیں۔",
            "= فقط إن كتبت سعراً بنفسك في الحاسبة (رابط صغير اختياري). البرنامج يخبرك بالأسعار — لا تحتاج كتابة شيء."])}
      </p>

      <h4 className="mt-5 text-base font-extrabold">{t(["Umrah packages (durations: 7, 12, 15 or 21 nights)", "Umrah packages (duration: 7, 12, 15 ya 21 raatein)", "عمرہ پیکجز (مدت: 7، 12، 15 یا 21 راتیں)", "باقات العمرة (المدة: 7 أو 12 أو 15 أو 21 ليلة)"])}</h4>
      <div className="mt-2.5 grid gap-2.5 lg:grid-cols-3">
        {tiers.map((x) => (
          <article key={x.name[0]} className="rounded-2xl border border-[var(--border)] p-4">
            <h5 className="font-extrabold">{t(x.name)}</h5>
            <ul className="mt-2 space-y-1.5 text-sm leading-relaxed">
              <li><strong>{t(["Makkah hotel:", "Makkah hotel:", "مکہ ہوٹل:", "فندق مكة:"])}</strong> {t(x.makkah)}</li>
              <li><strong>{t(["Madinah hotel:", "Madinah hotel:", "مدینہ ہوٹل:", "فندق المدينة:"])}</strong> {t(x.madinah)}</li>
              <li><strong>{t(["Room:", "Room:", "کمرہ:", "الغرفة:"])}</strong> {t(x.sharing)}</li>
              <li><strong>{t(["Food/transport:", "Khana/transport:", "کھانا/ٹرانسپورٹ:", "الطعام/النقل:"])}</strong> {t(x.food)}</li>
            </ul>
          </article>
        ))}
      </div>
      <p className="mt-2.5 flex flex-wrap items-center gap-1.5 text-sm leading-relaxed">
        <Badge kind="official" lang={lang} />
        <span>{t(["Umrah visa for every traveller, adult or child: US$80 + US$10.50 + US$10.50 = US$101, plus medical insurance priced by the insurer (ksavisa.sa). Nusuk Umrah/Rawdah permits are free. Everything above this in a package is flight, hotel, transport, food and service — get the break-up in writing.",
                   "Har traveller ke liye Umrah visa, adult ho ya bacha: US$80 + US$10.50 + US$10.50 = US$101, is ke ilawa medical insurance jis ki price insurer tay karta hai (ksavisa.sa). Nusuk Umrah/Rawdah permits free hain. Package mein is se zyada rakam flight, hotel, transport, khana aur service hai — break-up likh kar lein.",
                   "ہر مسافر کے لیے عمرہ ویزا، بالغ ہو یا بچہ: 80 + 10.50 + 10.50 = 101 امریکی ڈالر، اس کے علاوہ طبی انشورنس جس کی قیمت انشورر طے کرتا ہے (ksavisa.sa)۔ نسک عمرہ/روضہ پرمٹ مفت ہیں۔ پیکج میں اس سے زیادہ رقم پرواز، ہوٹل، ٹرانسپورٹ، کھانا اور سروس ہے — تفصیل لکھ کر لیں۔",
                   "تأشيرة العمرة لكل مسافر، بالغاً أو طفلاً: 80 + 10.50 + 10.50 = 101 دولار، إضافة إلى تأمين طبي بسعر شركة التأمين (ksavisa.sa). تصريحا نسك للعمرة/الروضة مجانيان. ما زاد في الباقة طيران وفندق ونقل وطعام وخدمة — خذ التفصيل كتابة."])}</span>
      </p>

      <h4 className="mt-5 text-base font-extrabold">{t(["Hajj packages — Government vs Private", "Hajj packages — Sarkari aur Private ka farq", "حج پیکجز — سرکاری بمقابلہ پرائیویٹ", "باقات الحج — الحكومي مقابل الخاص"])}</h4>
      <div className="mt-2.5 grid gap-2.5 sm:grid-cols-2">
        <article className="rounded-2xl border border-[var(--border)] p-4">
          <h5 className="flex flex-wrap items-center gap-2 font-extrabold">
            {t(["Government long — 38–42 days", "Government long — 38–42 din", "سرکاری طویل — 38–42 دن", "الحكومي الطويل — 38–42 يوماً"])} <Badge kind="official" lang={lang} />
          </h5>
          <p className="mt-1.5 text-2xl font-extrabold">{fmtMoney(1200000, "PKR", locale)} <span className="text-sm font-bold text-[var(--dim)]">{t(["per person, Hajj 2027 cycle", "har banday ka, Hajj 2027 cycle", "فی فرد، حج 2027 سائیکل", "للشخص، دورة حج 2027"])}</span></p>
          <StructuredText force className="mt-1 text-sm leading-relaxed text-[var(--dim)]" text={t(["Flight, shared accommodation, food, transport, AC maktab, qurbani, training, vaccination, SIM, medical, takaful and 5L Zamzam included. CHANGED (checked 21 Dec 2026): a few refund-vacated seats REOPENED 21 Dec 2026 10:00am PKT and registration is OPEN now (first-come first-served) — see the notice at the top of this page and mora.gov.pk.",
                "Flight, shared accommodation, khana, transport, AC maktab, qurbani, training, vaccination, SIM, medical, takaful aur 5L Zamzam shamil. CHANGED (checked 21 Dec 2026): refund se khali chand seats 21 Dec 2026 subah 10:00 PKT dobara KHUL chuki hain, registration ab OPEN hai (first-come first-served) — is page ke oopar wala notice aur mora.gov.pk dekhein.",
                "پرواز، مشترکہ رہائش، کھانا، ٹرانسپورٹ، اے سی مکتب، قربانی، تربیت، ویکسین، سم، طبی، تکافل اور 5 لیٹر زمزم شامل۔ تبدیل شدہ، تصدیق 21 دسمبر 2026: ریفنڈ سے خالی چند سیٹیں 21 دسمبر 2026 صبح 10:00 دوبارہ کھل چکی ہیں، رجسٹریشن اب کھلی ہے، پہلے آئیے پہلے پائیے — اس صفحے کے اوپر والا اعلان اور mora.gov.pk دیکھیں۔",
                "شامل الطيران والسكن المشترك والطعام والنقل ومكتباً مكيّفاً والأضحية والتدريب والتطعيم وشريحة والرعاية والتكافل و5 لترات زمزم. تغيّر، تحقق 21 ديسمبر 2026: مقاعد قليلة شغرت بالاسترداد أُعيد فتحها 21 ديسمبر 2026 الساعة 10:00 والتسجيل مفتوح الآن، بالأسبقية — راجع الإعلان أعلى هذه الصفحة وmora.gov.pk."])} />
        </article>
        <article className="rounded-2xl border border-[var(--border)] p-4">
          <h5 className="flex flex-wrap items-center gap-2 font-extrabold">
            {t(["Government short — 20–25 days", "Government short — 20–25 din", "سرکاری مختصر — 20–25 دن", "الحكومي القصير — 20–25 يوماً"])} <Badge kind="official" lang={lang} />
          </h5>
          <p className="mt-1.5 text-2xl font-extrabold">{fmtMoney(1300000, "PKR", locale)} <span className="text-sm font-bold text-[var(--dim)]">{t(["per person, Hajj 2027 cycle", "har banday ka, Hajj 2027 cycle", "فی فرد، حج 2027 سائیکل", "للشخص، دورة حج 2027"])}</span></p>
          <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">
            {t(["Same inclusions, fewer days — suits limited leave, costs more per day. Two people = double, three = triple: there is no family discount in the government scheme.",
                "Wohi inclusions, kam din — kam chhutti walon ke liye, per day kharcha zyada. Do banday = double, teen = triple: government scheme mein family discount nahi hota.",
                "وہی شمولات، کم دن — کم چھٹی والوں کے لیے، یومیہ خرچ زیادہ۔ دو افراد = دوگنا، تین = تین گنا: سرکاری اسکیم میں خاندانی رعایت نہیں ہوتی۔",
                "المشمولات نفسها، أيام أقل — يناسب إجازة محدودة ويكلّف أكثر يومياً. شخصان = الضعف، ثلاثة = ثلاثة أضعاف: لا خصم عائلي في الحصة الحكومية."])}
          </p>
        </article>
        <article className="rounded-2xl border border-[var(--border)] p-4 sm:col-span-2">
          <h5 className="flex flex-wrap items-center gap-2 font-extrabold">
            {t(["Private Hajj — Simple / Standard / VIP", "Private Hajj — Simple / Standard / VIP", "پرائیویٹ حج — سادہ / معیاری / وی آئی پی", "الحج الخاص — بسيط / قياسي / VIP"])} <Badge kind="estimate" lang={lang} />
          </h5>
          <StructuredText force className="mt-1.5 text-sm leading-relaxed" text={t(["Private prices are operator indicative rates only, never official. Software andaza: Simple Rs 13,75,000–16,50,000, Standard Rs 18,50,000–19,50,000, VIP Rs 27,50,000–29,15,000 per person (checked 27 Dec 2026). Simple = farther hotel, quad sharing, basic maktab. Standard = walkable hotel, triple sharing. VIP = hotel near Haram, double sharing, better Mina maktab zone, buffet food, private transport, shorter duration. The package must appear inside the Pak Hajj app; confirm with your regional Hajj Directorate and pay only through the official digital system — never directly to an operator (MoRA alert). Calculator mein sirf log aur package choose karein — software family total khud batayega. Check karein qurbani/airfare shamil hai ya nahi.",
                "Private prices sirf operator ke andaza rates hain, official kabhi nahi. Software andaza: Simple Rs 13,75,000–16,50,000, Standard Rs 18,50,000–19,50,000, VIP Rs 27,50,000–29,15,000 per person (checked 27 Dec 2026). Simple = door hotel, quad sharing, saada maktab. Standard = paidal hotel, triple sharing. VIP = Haram ke qareeb hotel, double sharing, Mina mein behtar maktab zone, buffet khana, private transport, kam duration. Package Pak Hajj app ke andar nazar aana chahiye; apni regional Hajj Directorate se confirm karein aur payment sirf official digital system se karein — operator ko direct kabhi nahi (MoRA alert). Calculator mein sirf log aur package choose karein — software family total khud batayega. Check karein qurbani/airfare shamil hai ya nahi.",
                "پرائیویٹ قیمتیں صرف آپریٹر کوٹس ہیں، سرکاری کبھی نہیں۔ سادہ = دور ہوٹل، کواڈ شیئرنگ، سادہ مکتب۔ معیاری = پیدل ہوٹل، ٹرپل شیئرنگ۔ وی آئی پی = حرم کے قریب ہوٹل، ڈبل شیئرنگ، منیٰ میں بہتر مکتب زون، بوفے کھانا، پرائیویٹ ٹرانسپورٹ، کم مدت۔ پیکج پاک حج ایپ میں نظر آنا چاہیے؛ اپنے علاقائی حج ڈائریکٹوریٹ سے تصدیق کریں اور ادائیگی صرف سرکاری ڈیجیٹل نظام سے کریں — آپریٹر کو براہ راست کبھی نہیں (وزارت کا انتباہ)۔ آپریٹر کا فی فرد کوٹ کیلکولیٹر میں لکھیں تاکہ خاندانی کل نظر آئے؛ چیک کریں قربانی شامل ہے یا نہیں۔",
                "الأسعار الخاصة عروض مشغّلين فقط، ليست رسمية أبداً. البسيط = فندق أبعد، مشاركة رباعية، مكتب بسيط. القياسي = فندق يُمشى إليه، مشاركة ثلاثية. VIP = فندق قرب الحرم، مشاركة مزدوجة، منطقة مكتب أفضل في منى، بوفيه، نقل خاص، مدة أقصر. يجب أن تظهر الباقة داخل تطبيق Pak Hajj؛ أكّد مع مديرية الحج الإقليمية وادفع فقط عبر النظام الرقمي الرسمي — لا للمشغّل مباشرة أبداً (تنبيه الوزارة). اكتب عرض المشغّل للشخص في الحاسبة لترى إجمالي عائلتك؛ وتحقق هل الأضحية مشمولة."])} />
        </article>
      </div>

      <h4 id="hajj-children" className="mt-6 flex scroll-mt-[132px] lg:scroll-mt-[76px] items-center gap-2 text-base font-extrabold">
        <Baby className="text-[var(--gold)]" aria-hidden />
        {t(["Small children with you — age-wise expense rules", "Chotay bachay saath hon to — age ke hisab se expense rules", "چھوٹے بچے ساتھ ہوں تو — عمر کے حساب سے اخراجات کے قواعد", "الأطفال الصغار معك — قواعد المصاريف حسب العمر"])}
      </h4>
      <div className="mt-2.5 space-y-2.5">
        {childRows.map((r) => (
          <article key={r.age[0]} className="rounded-2xl border border-[var(--border)] p-4">
            <h5 className="font-extrabold">{t(r.age)}</h5>
            <p className="mt-1.5 text-sm leading-relaxed"><strong>Umrah:</strong> {t(r.umrah)}</p>
            <p className="mt-1 text-sm leading-relaxed"><strong>Hajj:</strong> {t(r.hajj)}</p>
          </article>
        ))}
      </div>
      <p className="mt-2.5 text-sm leading-relaxed text-[var(--dim)]">
        {t([`Amounts elsewhere on this page are in ${currency} unless marked PKR or US$. Flight child percentages are common airline practice, not a Saudi rule — your airline's fare rules decide. Hotel child-bed practice is the operator's/hotel's rule — get it in writing before paying.`,
            `Is page par baqi rakam ${currency} mein hai, siwaye jahan PKR ya US$ likha ho. Flight child percentages aam airline practice hai, Saudi rule nahi — aap ki airline ke fare rules tay karte hain. Hotel child-bed practice operator/hotel ka rule hai — pay karne se pehle likh kar lein.`,
            `اس صفحے پر باقی رقم ${currency} میں ہے، سوائے جہاں PKR یا US$ لکھا ہو۔ پرواز بچہ فیصد عام ایئرلائن عمل ہے، سعودی قاعدہ نہیں — آپ کی ایئرلائن کے کرایہ قواعد طے کرتے ہیں۔ ہوٹل بچہ بستر عمل آپریٹر/ہوٹل کا قاعدہ ہے — ادائیگی سے پہلے لکھ کر لیں۔`,
            `المبالغ الأخرى في هذه الصفحة بـ${currency} ما لم تُذكر PKR أو US$. نسب طيران الأطفال ممارسة شركات شائعة، ليست قاعدة سعودية — قواعد أجرة شركتك تحسم. ممارسة سرير الطفل بالفندق قاعدة المشغّل/الفندق — خذها كتابة قبل الدفع.`])}
      </p>
      <FactMeta source="ksavisa.sa · haj.gov.sa · mora.gov.pk" url={SRC.ksaVisaUmrah} checked="18 Dec 2026" lang={lang} />
    </section>
  );
}

/* ---------------- Family expense calculator ----------------
   27 Dec 2026 fix (Shahbaz: "ye to hamara software ko batana chahiye,
   un se kyun pooch rahe ho?"): the software itself tells the rates.
   The user only answers easy choices about themselves (Umrah/Hajj,
   how many people, children ages, nights, hotel near/far, sharing).
   Every rate is a dated range labelled OFFICIAL or ESTIMATE with its
   source — never a fake-exact price, never invented. Typing your own
   rate is an optional small link on the result screen only.
   Rates (checked 27 Dec 2026):
   - Umrah visa US$101/person OFFICIAL (ksavisa.sa: $80 + $10.50 +
     $10.50, checked 25 Dec 2026); medical insurance SAR 87–180
     ESTIMATE (insurer/age decides; Wego/UmrahDIY guides 2026).
   - Flight Pakistan–Saudi return PKR 110,000–220,000 ESTIMATE
     (Bonita Travels guide updated 24 Dec 2026; live lowest Jeddah
     return PKR 152,040 / Madinah PKR 172,330 found 27 Dec 2026).
   - Hotel per room/night SAR by distance ESTIMATE (EasyNusuk ranges
     checked Nov 2026): Makkah simple 150–350, standard 350–700,
     VIP 900–2,500; Madinah simple 120–280, standard 300–600,
     VIP 800–1,800. Ramadan last 10 nights can be several times more.
   - Transport SAR 200–400/person whole trip ESTIMATE (shared
     transfers + Makkah–Madinah + Ziyarat; car Jeddah→Makkah
     SAR 200–240/vehicle, Makkah→Madinah SAR 340–456/vehicle,
     shared bus SAR 60/seat — operator rate lists 24–27 Dec 2026).
   - Food SAR/day ESTIMATE (StayNearHaram checked 23 Nov 2026):
     simple 30–60, standard 60–120, VIP 120–200.
   - Qurbani (Adahi) SAR 706–720 OFFICIAL (Nusuk Hajj 2027 listings
     SAR 705.87 read 24 Dec 2026; Hajj 2026 unified SAR 720).
   - Private Hajj per person ESTIMATE, operator indicative all-in
     (Raahi Group Hajj 2027, checked 27 Dec 2026): economy
     ~PKR 1,450,000, standard ~PKR 1,850,000, premium ~PKR 2,750,000;
     ranges below also cover Kimi.pk basic-from-PKR 1,375,000 and
     Country Club premium up to PKR 2,915,000 (excl. airfare there) —
     inclusion of airfare/qurbani must be checked in writing.
   - Government Hajj Rs 1,200,000 long / Rs 1,300,000 short OFFICIAL
     (MoRA, Hajj 2027 cycle) — unchanged.
   - Conversion: US$1 ≈ Rs 276 (SBP interbank close 24 Dec 2026,
     checked 27 Dec 2026); SAR 1 ≈ Rs 75 (open-market approx.,
     24 Dec 2026). Bank/open-market dealing rates differ a little. */
const USD_PKR = 276.11;
const SAR_PKR = 75;
type Range = [number, number];
const HOTEL_SAR: Record<"simple" | "standard" | "vip", { makkah: Range; madinah: Range }> = {
  simple: { makkah: [150, 350], madinah: [120, 280] },
  standard: { makkah: [350, 700], madinah: [300, 600] },
  vip: { makkah: [900, 2500], madinah: [800, 1800] },
};
const FOOD_SAR: Record<"simple" | "standard" | "vip", Range> = { simple: [30, 60], standard: [60, 120], vip: [120, 200] };
const PRIVATE_HAJJ_PKR: Record<"simple" | "standard" | "vip", Range> = {
  simple: [1375000, 1650000], standard: [1850000, 1950000], vip: [2750000, 2915000],
};

function CostCalculator({ lang, currency, locale }: { lang: Lang; currency: string; locale: string }) {
  void currency; // Rates are Pakistan rates, always shown in Rs + US$ clearly.
  const t = (q: Quad) => pick(lang, q);
  const [journey, setJourney] = useState<"umrah" | "hajj-govt" | "hajj-private">("umrah");
  const [step, setStep] = useState(0);
  const [tier, setTier] = useState<"simple" | "standard" | "vip">("standard");
  const [govtPkg, setGovtPkg] = useState<"long" | "short">("long");
  const [adults, setAdults] = useState(1);
  const [childrenAges, setChildrenAges] = useState<string[]>([]);
  const [sharing, setSharing] = useState(3);
  const [hotelMode, setHotelMode] = useState<"share" | "room">("share");
  const [childBed, setChildBed] = useState(false);
  const [nightsM, setNightsM] = useState("7");
  const [nightsD, setNightsD] = useState("5");
  const [qurbaniIncluded, setQurbaniIncluded] = useState(true);
  /* Optional own rates — small link on the result only, never asked. */
  const [showOwn, setShowOwn] = useState(false);
  const [own, setOwn] = useState<Record<string, string>>({});
  const setOwnRate = (k: string, v: string) => setOwn((o) => ({ ...o, [k]: v }));
  const num = (s: string) => Number((s ?? "").replace(/[^0-9.]/g, "")) || 0;
  const ages = childrenAges.map((a) => Math.min(17, Math.max(0, num(a))));
  const infants = ages.filter((a) => a < 2).length;
  const kids = ages.filter((a) => a >= 2 && a < 12).length;
  const teens = ages.filter((a) => a >= 12).length;
  const under12 = infants + kids;
  const travellers = adults + ages.length;
  const eligibleHajj = adults + teens;
  const nights = num(nightsM) + num(nightsD);
  const beds = adults + teens + (childBed ? kids : 0);
  const rooms = Math.max(1, Math.ceil(beds / sharing));
  const rs = (v: number) => fmtMoney(Math.round(v), "PKR", locale);
  const rsRange = (r: Range) => r[0] === r[1] ? rs(r[0]) : `${rs(r[0])} – ${rs(r[1])}`;
  const scale = (r: Range, f: number): Range => [r[0] * f, r[1] * f];
  const ownRange = (key: string, fallback: Range, count: number): { range: Range; kind: "estimate" | "quote" } =>
    num(own[key] ?? "") > 0
      ? { range: [num(own[key] ?? "") * count, num(own[key] ?? "") * count], kind: "quote" }
      : { range: scale(fallback, count), kind: "estimate" };

  type Row = { label: string; kind: "official" | "estimate" | "quote"; range: Range; source: string };
  const hotelNight = (city: "makkah" | "madinah", ownKey: string): { range: Range; kind: "estimate" | "quote" } => {
    const perRoom: Range = scale(HOTEL_SAR[tier][city], SAR_PKR);
    const factor = hotelMode === "room" ? rooms : beds / sharing;
    return num(own[ownKey] ?? "") > 0
      ? { range: scale([num(own[ownKey] ?? ""), num(own[ownKey] ?? "")], factor), kind: "quote" }
      : { range: scale(perRoom, factor), kind: "estimate" };
  };
  const flightUnits = (adults + teens) + kids * 0.75 + infants * 0.1;
  const foodUnits = (adults + teens) + kids * 0.5;
  const seats = adults + teens + kids;
  const rows: Row[] = journey === "umrah" ? [
    { label: t([`Umrah visa US$101 × ${travellers} person(s) — child also full`, `Umrah visa US$101 × ${travellers} banday — bachay ka bhi poora`, `عمرہ ویزا 101 ڈالر × ${travellers} افراد — بچے کا بھی مکمل`, `تأشيرة العمرة 101 دولار × ${travellers} شخص — الطفل كاملة أيضاً`]),
      kind: "official", range: scale([101 * USD_PKR, 101 * USD_PKR], travellers),
      source: "ksavisa.sa (official) · checked 25 Dec 2026 · US$1 ≈ Rs 276" },
    { label: t([`Medical insurance × ${travellers}`, `Medical insurance × ${travellers}`, `طبی انشورنس × ${travellers}`, `التأمين الطبي × ${travellers}`]),
      ...ownRange("insurance", scale([87, 180], SAR_PKR), travellers),
      source: t(["SAR 87–180 per person, insurer/age decides · guides checked Dec 2026", "SAR 87–180 per person, insurer/age tay karta hai · Dec 2026 guides", "87–180 ریال فی فرد، انشورر/عمر طے کرتی ہے · دسمبر 2026 گائیڈز", "87–180 ريالاً للشخص، شركة التأمين/العمر تحسم · أدلة ديسمبر 2026"]) },
    { label: t([`Flight Pakistan ⇄ Saudi return — ${adults + teens} adult, ${kids} child (75%), ${infants} baby (10%)`, `Flight Pakistan ⇄ Saudi return — ${adults + teens} adult, ${kids} bacha (75%), ${infants} baby (10%)`, `پرواز پاکستان ⇄ سعودی واپسی — ${adults + teens} بالغ، ${kids} بچہ (75٪)، ${infants} بچہ (10٪)`, `الطيران باكستان ⇄ السعودية ذهاب وعودة — ${adults + teens} بالغ، ${kids} طفل (75٪)، ${infants} رضيع (10٪)`]),
      ...ownRange("flight", [110000, 220000], flightUnits),
      source: t(["Rs 1,10,000–2,20,000 adult return, city/date decides (Karachi sasta) · fare guide updated 24 Dec 2026, live lowest Jeddah Rs 1,52,040 on 27 Dec 2026", "Rs 1,10,000–2,20,000 adult return, sheher/date tay karti hai (Karachi sasta) · fare guide 24 Dec 2026 update, 27 Dec 2026 live sab se kam Jeddah Rs 1,52,040", "1,10,000–2,20,000 روپے بالغ واپسی، شہر/تاریخ طے کرتی ہے · کرایہ گائیڈ 24 دسمبر 2026، جدہ کم ترین 1,52,040 (27 دسمبر 2026)", "110,000–220,000 روبية عودة البالغ، المدينة/التاريخ تحسم · دليل 24 ديسمبر 2026، أدنى جدة 152,040 في 27 ديسمبر 2026"]) },
    { label: t([`Hotel Makkah ${num(nightsM)} night(s) — ${tier.toUpperCase()}, ${hotelMode === "room" ? `${rooms} room(s)` : `${sharing} sharing, ${beds} bed(s)`}`, `Hotel Makkah ${num(nightsM)} raat — ${tier.toUpperCase()}, ${hotelMode === "room" ? `${rooms} room` : `${sharing} sharing, ${beds} bed`}`, `ہوٹل مکہ ${num(nightsM)} رات — ${tier.toUpperCase()}`, `فندق مكة ${num(nightsM)} ليلة — ${tier.toUpperCase()}`]),
      range: scale(hotelNight("makkah", "hotelM").range, num(nightsM)), kind: hotelNight("makkah", "hotelM").kind,
      source: `SAR ${HOTEL_SAR[tier].makkah[0]}–${HOTEL_SAR[tier].makkah[1]} / room / night · EasyNusuk ranges checked Nov 2026 · SAR 1 ≈ Rs 75` },
    { label: t([`Hotel Madinah ${num(nightsD)} night(s) — ${tier.toUpperCase()}, ${hotelMode === "room" ? `${rooms} room(s)` : `${sharing} sharing, ${beds} bed(s)`}`, `Hotel Madinah ${num(nightsD)} raat — ${tier.toUpperCase()}, ${hotelMode === "room" ? `${rooms} room` : `${sharing} sharing, ${beds} bed`}`, `ہوٹل مدینہ ${num(nightsD)} رات — ${tier.toUpperCase()}`, `فندق المدينة ${num(nightsD)} ليلة — ${tier.toUpperCase()}`]),
      range: scale(hotelNight("madinah", "hotelD").range, num(nightsD)), kind: hotelNight("madinah", "hotelD").kind,
      source: `SAR ${HOTEL_SAR[tier].madinah[0]}–${HOTEL_SAR[tier].madinah[1]} / room / night · EasyNusuk ranges checked Nov 2026 · SAR 1 ≈ Rs 75` },
    { label: t([`Transport poora safar × ${seats} seat(s) — airport, Makkah–Madinah, Ziyarat (shared)`, `Transport poora safar × ${seats} seat — airport, Makkah–Madinah, Ziyarat (shared)`, `ٹرانسپورٹ پورا سفر × ${seats} نشست — ایئرپورٹ، مکہ–مدینہ، زیارت (مشترکہ)`, `النقل كامل الرحلة × ${seats} مقعد — المطار، مكة–المدينة، الزيارات (مشترك)`]),
      ...ownRange("transport", scale([200, 400], SAR_PKR), seats),
      source: t(["SAR 200–400 per person shared · operator rate lists 24–27 Dec 2026 (car Jeddah→Makkah SAR 200–240, Makkah→Madinah SAR 340–456 per vehicle)", "SAR 200–400 per person shared · operator rate lists 24–27 Dec 2026 (car Jeddah→Makkah SAR 200–240, Makkah→Madinah SAR 340–456 per vehicle)", "200–400 ریال فی فرد مشترکہ · آپریٹر نرخ 24–27 دسمبر 2026", "200–400 ريال للشخص مشترك · قوائم مشغّلين 24–27 ديسمبر 2026"]) },
    { label: t([`Khana ${nights} din — adult poora, bacha aadha`, `Khana ${nights} din — adult poora, bacha aadha`, `کھانا ${nights} دن — بالغ پورا، بچہ آدھا`, `الطعام ${nights} يوم — البالغ كامل، الطفل نصف`]),
      ...ownRange("food", scale(FOOD_SAR[tier], SAR_PKR), foodUnits * nights),
      source: `SAR ${FOOD_SAR[tier][0]}–${FOOD_SAR[tier][1]} / person / day · StayNearHaram checked 23 Nov 2026` },
    ...(num(own["shopping"] ?? "") > 0 ? [{ label: t([`Shopping / extra × ${travellers} (aap ka likha)`, `Shopping / extra × ${travellers} (aap ka likha)`, `خریداری / اضافی × ${travellers}`, `تسوق / إضافي × ${travellers}`]),
      kind: "quote" as const, range: scale([num(own["shopping"] ?? ""), num(own["shopping"] ?? "")], travellers), source: t(["Aap ka apna andaza", "Aap ka apna andaza", "آپ کا اپنا اندازہ", "تقديرك الخاص"]) }] : []),
  ] : journey === "hajj-govt" ? [
    { label: t([`Government Hajj ${govtPkg === "long" ? "long (38–42 days)" : "short (20–25 days)"} × ${eligibleHajj} person(s) aged 12+ — flight, hotel, khana, transport, qurbani shamil`, `Government Hajj ${govtPkg === "long" ? "long (38–42 din)" : "short (20–25 din)"} × ${eligibleHajj} banday (12+) — flight, hotel, khana, transport, qurbani shamil`, `سرکاری حج ${govtPkg === "long" ? "طویل (38–42 دن)" : "مختصر (20–25 دن)"} × ${eligibleHajj} افراد (12+)`, `الحج الحكومي ${govtPkg === "long" ? "الطويل (38–42 يوماً)" : "القصير (20–25 يوماً)"} × ${eligibleHajj} شخص (12+)`]),
      kind: "official", range: scale(govtPkg === "long" ? [1200000, 1200000] : [1300000, 1300000], eligibleHajj),
      source: "mora.gov.pk (official) · Hajj 2027 cycle · checked 21 Dec 2026" },
    ...(num(own["shopping"] ?? "") > 0 ? [{ label: t([`Shopping / extra × ${eligibleHajj} (aap ka likha)`, `Shopping / extra × ${eligibleHajj} (aap ka likha)`, `خریداری / اضافی × ${eligibleHajj}`, `تسوق / إضافي × ${eligibleHajj}`]),
      kind: "quote" as const, range: scale([num(own["shopping"] ?? ""), num(own["shopping"] ?? "")], eligibleHajj), source: t(["Aap ka apna andaza", "Aap ka apna andaza", "آپ کا اپنا اندازہ", "تقديرك الخاص"]) }] : []),
  ] : [
    { label: t([`Private Hajj ${tier.toUpperCase()} package × ${eligibleHajj} person(s) aged 12+`, `Private Hajj ${tier.toUpperCase()} package × ${eligibleHajj} banday (12+)`, `پرائیویٹ حج ${tier.toUpperCase()} پیکج × ${eligibleHajj} افراد (12+)`, `باقة الحج الخاص ${tier.toUpperCase()} × ${eligibleHajj} شخص (12+)`]),
      ...ownRange("privateQuote", PRIVATE_HAJJ_PKR[tier], eligibleHajj),
      source: t(["Operator indicative rates Hajj 2027, checked 27 Dec 2026 — official price nahi. Airfare/qurbani shamil hai ya nahi, likh kar confirm karein.", "Operator indicative rates Hajj 2027, checked 27 Dec 2026 — official price nahi. Airfare/qurbani shamil hai ya nahi, likh kar confirm karein.", "آپریٹر اشاراتی نرخ حج 2027، تصدیق 27 دسمبر 2026 — سرکاری قیمت نہیں۔", "أسعار مشغّلين إرشادية لحج 2027، تحقق 27 ديسمبر 2026 — ليست رسمية."]) },
    ...(!qurbaniIncluded ? [{ label: t([`Qurbani (Adahi) × ${eligibleHajj}`, `Qurbani (Adahi) × ${eligibleHajj}`, `قربانی (اضاحی) × ${eligibleHajj}`, `الأضحية × ${eligibleHajj}`]),
      ...ownRange("qurbani", scale([706, 720], SAR_PKR), eligibleHajj),
      source: t(["SAR 706–720 official Adahi/Nusuk · Hajj 2027 listing SAR 705.87 read 24 Dec 2026; 2026 SAR 720", "SAR 706–720 official Adahi/Nusuk · Hajj 2027 listing SAR 705.87 (24 Dec 2026); 2026 SAR 720", "706–720 ریال سرکاری اضاحی/نسک · حج 2027 فہرست 705.87 (24 دسمبر 2026)", "706–720 ريالاً رسمي أضاحي/نسك · قائمة حج 2027 ‏705.87 (24 ديسمبر 2026)"]) }] : []),
    ...(num(own["shopping"] ?? "") > 0 ? [{ label: t([`Shopping / extra × ${eligibleHajj} (aap ka likha)`, `Shopping / extra × ${eligibleHajj} (aap ka likha)`, `خریداری / اضافی × ${eligibleHajj}`, `تسوق / إضافي × ${eligibleHajj}`]),
      kind: "quote" as const, range: scale([num(own["shopping"] ?? ""), num(own["shopping"] ?? "")], eligibleHajj), source: t(["Aap ka apna andaza", "Aap ka apna andaza", "آپ کا اپنا اندازہ", "تقديرك الخاص"]) }] : []),
  ];
  const total: Range = [rows.reduce((s, r) => s + r.range[0], 0), rows.reduce((s, r) => s + r.range[1], 0)];
  const perCount = journey === "umrah" ? Math.max(1, travellers) : Math.max(1, eligibleHajj);
  const perPerson: Range = [total[0] / perCount, total[1] / perCount];
  const usdRange = (r: Range) => `US$${Math.round(r[0] / USD_PKR).toLocaleString("en-PK")} – US$${Math.round(r[1] / USD_PKR).toLocaleString("en-PK")}`;
  const pickTier = (x: "simple" | "standard" | "vip") => {
    setTier(x);
    setSharing(x === "simple" ? 4 : x === "standard" ? 3 : 2);
  };
  const steps = journey === "hajj-govt"
    ? ["journey", "people", "stay", "result"] as const
    : ["journey", "people", "stay", "sharing", "result"] as const;
  const stepId = steps[Math.min(step, steps.length - 1)]!;
  const goStep = (id: string) => setStep(Math.max(0, steps.indexOf(id as never)));
  const journeyLabel = journey === "umrah" ? "Umrah"
    : journey === "hajj-govt" ? t(["Hajj — Government", "Hajj — Government (sarkari)", "حج — سرکاری", "الحج — الحكومي"])
    : t(["Hajj — Private", "Hajj — Private", "حج — پرائیویٹ", "الحج — الخاص"]);
  const summaryLines = [
    journeyLabel,
    t([`${adults} adult(s)${ages.length ? ` + ${ages.length} child(ren) (ages ${ages.join(", ")})` : ""}`,
       `${adults} adult${ages.length ? ` + ${ages.length} bachay (age ${ages.join(", ")})` : ""}`,
       `${adults} بالغ${ages.length ? ` + ${ages.length} بچے (عمر ${ages.join("، ")})` : ""}`,
       `${adults} بالغ${ages.length ? ` + ${ages.length} طفل (الأعمار ${ages.join("، ")})` : ""}`]),
    ...(journey === "umrah" ? [t([`${nights} nights (${num(nightsM)} Makkah + ${num(nightsD)} Madinah) · ${tier.toUpperCase()} · ${sharing === 2 ? "Double" : sharing === 3 ? "Triple" : "Quad"} sharing`,
      `${nights} raatein (${num(nightsM)} Makkah + ${num(nightsD)} Madinah) · ${tier.toUpperCase()} · ${sharing === 2 ? "Double" : sharing === 3 ? "Triple" : "Quad"} sharing`,
      `${nights} راتیں (${num(nightsM)} مکہ + ${num(nightsD)} مدینہ) · ${tier.toUpperCase()}`,
      `${nights} ليلة (${num(nightsM)} مكة + ${num(nightsD)} المدينة) · ${tier.toUpperCase()}`])] : []),
    ...(journey === "hajj-govt" ? [t([govtPkg === "long" ? "Government long 38–42 days" : "Government short 20–25 days",
      govtPkg === "long" ? "Government long 38–42 din" : "Government short 20–25 din",
      govtPkg === "long" ? "سرکاری طویل 38–42 دن" : "سرکاری مختصر 20–25 دن",
      govtPkg === "long" ? "الحكومي الطويل 38–42 يوماً" : "الحكومي القصير 20–25 يوماً"])] : []),
    ...(journey === "hajj-private" ? [tier.toUpperCase()] : []),
  ];
  const summaryText = [
    `Viyora — ${t(["Hajj/Umrah expense summary", "Hajj/Umrah kharcha summary", "حج/عمرہ اخراجات خلاصہ", "ملخص مصاريف الحج/العمرة"])}`,
    ...summaryLines,
    ...rows.map((r) => `${r.label} [${r.kind.toUpperCase()}]: ${rsRange(r.range)} (${r.source})`),
    `${t(["Total (range)", "Kul kharcha (range)", "کل خرچ (رینج)", "الإجمالي (نطاق)"])}: ${rsRange(total)} · ${usdRange(total)}`,
    `${t(["Average per person", "Per person average", "فی فرد اوسط", "المتوسط للشخص"])}: ${rsRange(perPerson)}`,
    t(["Guidance only — no booking/payment here. OFFICIAL = government figure; ESTIMATE = dated market range, check before paying. Verify on mora.gov.pk / nusuk.sa / ksavisa.sa.",
       "Sirf guidance hai — yahan booking/payment nahi. OFFICIAL = sarkari figure; ESTIMATE = date ke saath market range, pay karne se pehle check karein. mora.gov.pk / nusuk.sa / ksavisa.sa par verify karein.",
       "صرف رہنمائی ہے — یہاں بکنگ/ادائیگی نہیں۔ سرکاری = حکومتی اعداد؛ تخمینہ = تاریخ کے ساتھ مارکیٹ رینج۔",
       "إرشاد فقط — لا حجز/دفع هنا. الرسمي = رقم حكومي؛ التقدير = نطاق سوق مؤرخ."]),
  ].join("\n");
  const shareSummary = async () => {
    try {
      if (navigator.share) { await navigator.share({ title: "Viyora Hajj/Umrah kharcha", text: summaryText }); return; }
      throw new Error("no share");
    } catch {
      const url = URL.createObjectURL(new Blob([summaryText], { type: "text/plain" }));
      const aEl = document.createElement("a");
      aEl.href = url; aEl.download = "hajj-umrah-kharcha-summary.txt"; aEl.click();
      URL.revokeObjectURL(url);
    }
  };
  const bigCard = (selected: boolean, onClick: () => void, title: string, hint: string) => (
    <button type="button" aria-pressed={selected} aria-label={title} onClick={onClick}
      className={`flex min-h-[76px] w-full items-center gap-3.5 rounded-2xl border p-4 text-left shadow-sm ${selected ? "border-2 border-[#15803d]" : "border-[var(--border)] bg-[var(--surface)]"}`}
      style={selected ? { backgroundColor: "rgba(21,128,61,0.10)" } : undefined}>
      <span className="min-w-0 flex-1">
        <span className="block break-words text-xl font-extrabold leading-tight">{title}</span>
        <span className="mt-0.5 block text-base leading-snug text-[var(--dim)]">{hint}</span>
      </span>
      <span aria-hidden className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border-2 text-lg font-bold ${selected ? "border-[#15803d] bg-[#15803d] text-white" : "border-[var(--border-strong)] text-transparent"}`}>✓</span>
    </button>
  );
  const stepper = (label: string, value: number, set: (v: number) => void, min: number, max: number) => (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border)] p-4">
      <span className="text-lg font-extrabold">{label}</span>
      <span className="flex items-center gap-2">
        <button type="button" aria-label={`${label} — ${t(["one less", "ek kam", "ایک کم", "أقل بواحد"])}`} onClick={() => set(Math.max(min, value - 1))}
          className="flex h-12 w-12 items-center justify-center rounded-xl border border-[var(--border-strong)] font-extrabold"><Minus size={20} aria-hidden /></button>
        <span aria-live="polite" className="min-w-12 text-center text-2xl font-extrabold">{value}</span>
        <button type="button" aria-label={`${label} — ${t(["one more", "ek zyada", "ایک زیادہ", "أكثر بواحد"])}`} onClick={() => set(Math.min(max, value + 1))}
          className="flex h-12 w-12 items-center justify-center rounded-xl border border-[var(--border-strong)] font-extrabold"><Plus size={20} aria-hidden /></button>
      </span>
    </div>
  );
  const ownField = (key: string, label: string) => (
    <label className="block">
      <span className="mb-1.5 block text-sm font-semibold">{label}</span>
      <input aria-label={label} inputMode="numeric" className={inputCls} value={own[key] ?? ""}
        onChange={(e) => setOwnRate(key, e.target.value)} placeholder={t(["Khali = software ka rate", "Khali = software ka rate", "خالی = سافٹ ویئر کا نرخ", "فارغ = سعر البرنامج"])} />
    </label>
  );

  return (
    <section id="hajj-calculator" className={`${card} scroll-mt-[132px] lg:scroll-mt-[76px]`}>
      <h3 className="flex items-center gap-2 text-xl font-extrabold">
        <Calculator className="text-[var(--gold)]" aria-hidden />
        {t(["Hajj / Umrah kharcha — software rates khud batayega", "Hajj / Umrah kharcha — software rates khud batayega", "حج / عمرہ خرچ — سافٹ ویئر نرخ خود بتائے گا", "مصاريف الحج / العمرة — البرنامج يخبرك بالأسعار"])}
      </h3>
      <StructuredText force className="mt-1.5 text-base leading-relaxed text-[var(--dim)]" text={t(["Aap ko koi rate likhna nahi hai. Sirf asaan sawalon ke jawab dein — kitne log, kitni raatein, hotel qareeb ya door. Rates, kul kharcha aur per person software khud batayega, Rs aur US$ dono mein, source aur date ke saath. Hum kabhi booking ya paisa nahi lete.",
            "Aap ko koi rate likhna nahi hai. Sirf asaan sawalon ke jawab dein — kitne log, kitni raatein, hotel qareeb ya door. Rates, kul kharcha aur per person software khud batayega, Rs aur US$ dono mein, source aur date ke saath. Hum kabhi booking ya paisa nahi lete.",
            "آپ کو کوئی نرخ لکھنا نہیں ہے۔ صرف آسان سوالوں کے جواب دیں — کتنے لوگ، کتنی راتیں، ہوٹل قریب یا دور۔ نرخ، کل خرچ اور فی فرد سافٹ ویئر خود بتائے گا، روپے اور ڈالر دونوں میں، ماخذ اور تاریخ کے ساتھ۔",
            "لا تحتاج كتابة أي سعر. أجب فقط عن أسئلة سهلة — كم شخصاً، كم ليلة، الفندق قريب أم بعيد. البرنامج يخبرك بالأسعار والإجمالي وللشخص، بالروبية والدولار، مع المصدر والتاريخ."])} />
      <p className="mt-3 text-sm font-bold text-[var(--dim)]" aria-live="polite">
        {t([`Step ${Math.min(step, steps.length - 1) + 1} of ${steps.length}`, `Step ${Math.min(step, steps.length - 1) + 1} of ${steps.length}`, `قدم ${Math.min(step, steps.length - 1) + 1} از ${steps.length}`, `الخطوة ${Math.min(step, steps.length - 1) + 1} من ${steps.length}`])}
        {" · "}{summaryLines.join(" · ")}
      </p>
      <div className="mt-1.5 flex gap-1.5" aria-hidden>
        {steps.map((id, i) => (
          <span key={id} className="h-1.5 flex-1 rounded-full" style={{ backgroundColor: i <= step ? "#15803d" : "var(--surface2)" }} />
        ))}
      </div>
      {/* Live example/preview on every step — result is never a surprise. */}
      <div className="mt-3 rounded-2xl bg-[#0b3d2e] p-4 text-white" aria-live="polite">
        <p className="text-sm font-bold text-white/85">
          {t(["Masalan isi selection par andaza (rates software ke):", "Masalan isi selection par andaza (rates software ke):", "مثال اسی انتخاب پر اندازہ (نرخ سافٹ ویئر کے):", "مثال على هذا الاختيار (الأسعار من البرنامج):"])}
        </p>
        <p className="mt-1 flex flex-wrap items-baseline justify-between gap-2">
          <strong className="text-lg">{t(["Kul kharcha", "Kul kharcha", "کل خرچ", "الإجمالي"])}</strong>
          <strong className="text-2xl">{rsRange(total)}</strong>
        </p>
        <p className="mt-0.5 flex flex-wrap justify-between gap-2 text-white/90">
          <span>{t(["Per person", "Per person", "فی فرد", "للشخص"])} {rsRange(perPerson)}</span>
          <span dir="ltr">{usdRange(total)}</span>
        </p>
      </div>

      {stepId === "journey" && (
        <div className="mt-5">
          <h4 className="text-2xl font-extrabold leading-tight">{t(["Umrah or Hajj?", "Umrah ya Hajj?", "عمرہ یا حج؟", "عمرة أم حج؟"])}</h4>
          <div className="mt-3 grid gap-3">
            {bigCard(journey === "umrah", () => setJourney("umrah"), "Umrah",
              t(["Visa + flight + hotel + khana — rates software batayega", "Visa + flight + hotel + khana — rates software batayega", "ویزا + پرواز + ہوٹل + کھانا — نرخ سافٹ ویئر بتائے گا", "تأشيرة + طيران + فندق + طعام — البرنامج يخبرك بالأسعار"]))}
            {bigCard(journey === "hajj-govt", () => setJourney("hajj-govt"),
              t(["Hajj — Government (sarkari)", "Hajj — Government (sarkari)", "حج — سرکاری", "الحج — الحكومي"]),
              t(["Official price: long Rs 12,00,000 · short Rs 13,00,000 per person (Hajj 2027)", "Official price: long Rs 12,00,000 · short Rs 13,00,000 per person (Hajj 2027)", "سرکاری قیمت: طویل 12,00,000 روپے · مختصر 13,00,000 روپے فی فرد (حج 2027)", "السعر الرسمي: الطويل 1,200,000 · القصير 1,300,000 روبية للشخص (حج 2027)"]))}
            {bigCard(journey === "hajj-private", () => setJourney("hajj-private"),
              t(["Hajj — Private operator", "Hajj — Private operator", "حج — پرائیویٹ آپریٹر", "الحج — مشغّل خاص"]),
              t(["Software andaza rate batayega — official price nahi hai", "Software andaza rate batayega — official price nahi hai", "سافٹ ویئر اندازہ نرخ بتائے گا — سرکاری قیمت نہیں ہے", "البرنامج يخبرك بسعر تقديري — ليس سعراً رسمياً"]))}
          </div>
        </div>
      )}

      {stepId === "people" && (
        <div className="mt-5">
          <h4 className="text-2xl font-extrabold leading-tight">{t(["How many people?", "Kitne log jayenge?", "کتنے لوگ جائیں گے؟", "كم شخصاً سيذهب؟"])}</h4>
          <div className="mt-3 grid gap-3">
            {stepper(t(["Adults (18+)", "Adults (18+)", "بالغ (18+)", "البالغون (18+)"]), adults, setAdults, 1, 20)}
            <button type="button" onClick={() => setChildrenAges([...childrenAges, "4"])}
              className="flex min-h-[60px] w-full items-center justify-center gap-2 rounded-2xl border-2 border-[#0b3d2e] px-4 py-3 text-lg font-extrabold">
              <Baby size={22} aria-hidden /> {t(["Add a child", "Bacha jorein", "بچہ جوڑیں", "أضف طفلاً"])}
            </button>
            {childrenAges.map((_age, i) => {
              const a = ages[i] ?? 0;
              const band = a < 2
                ? t(["Baby (under 2): godi flight (10%), bed share, visa poora", "Baby (2 se chota): godi flight (10%), bed share, visa poora", "بچہ (2 سے چھوٹا): گود پرواز (10٪)، بستر شریک، ویزا مکمل", "رضيع (دون 2): طيران على الحضن (10٪)، يشارك السرير، تأشيرة كاملة"])
                : a < 12
                  ? t(["Child: apni seat (75%), visa poora, 5+ ho to Nusuk permit free", "Bacha: apni seat (75%), visa poora, 5+ ho to Nusuk permit free", "بچہ: اپنی نشست (75٪)، ویزا مکمل، 5+ ہو تو نسک پرمٹ مفت", "طفل: مقعد خاص (75٪)، تأشيرة كاملة، تصريح نسك مجاني إن فوق 5"])
                  : t(["12+ : price mein adult; Hajj allowed", "12+ : price mein adult; Hajj allowed", "12+ : قیمت میں بالغ؛ حج اجازت", "12+ : بالغ في السعر؛ الحج مسموح"]);
              return (
                <div key={i} className="rounded-2xl bg-[var(--surface2)] p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <strong className="text-lg">{t([`Child ${i + 1} — age?`, `Bacha ${i + 1} — age kitni hai?`, `بچہ ${i + 1} — عمر کتنی ہے؟`, `الطفل ${i + 1} — كم العمر؟`])}</strong>
                    <button type="button" aria-label={`Remove child ${i + 1}`}
                      onClick={() => setChildrenAges(childrenAges.filter((_, j) => j !== i))}
                      className="flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface)]"><X size={18} aria-hidden /></button>
                  </div>
                  <div className="mt-2 grid grid-cols-2 gap-1.5" role="group" aria-label={`Child ${i + 1} age`}>
                    {[[1, "0–1"], [4, "2–4"], [8, "5–11"], [14, "12–17"]].map(([v, lab]) => (
                      <button key={lab} type="button" aria-pressed={a === v}
                        aria-label={`Child ${i + 1} age ${lab} years`}
                        onClick={() => setChildrenAges(childrenAges.map((x, j) => j === i ? String(v) : x))}
                        className={`min-h-12 rounded-xl px-3 py-2.5 text-base font-extrabold ${a === v ? "bg-[#0b3d2e] text-white" : "border border-[var(--border-strong)] bg-[var(--surface)]"}`}>
                        {lab} {t(["years", "saal", "سال", "سنة"])}
                      </button>
                    ))}
                  </div>
                  <p className="mt-2 text-sm font-semibold text-[var(--dim)]">{band}</p>
                </div>
              );
            })}
            {journey !== "umrah" && under12 > 0 && (
              <p role="alert" className="flex items-start gap-2 rounded-2xl bg-[#b3261e]/10 p-4 text-base font-semibold text-[var(--red)]">
                <AlertTriangle size={20} className="mt-0.5 shrink-0" aria-hidden />
                <span>{t([`${under12} child(ren) under 12 cannot go for Hajj (under-12 rule) — not counted in Hajj total. Umrah has no minimum age. Re-check on mora.gov.pk.`,
                            `${under12} bachay 12 se chotay hain — Hajj par nahi ja sakte (under-12 rule), Hajj total mein shamil nahi. Umrah mein minimum age nahi. mora.gov.pk par dobara check karein.`,
                            `${under12} بچے 12 سے چھوٹے ہیں — حج پر نہیں جا سکتے (12 سے کم قاعدہ)، حج کل میں شامل نہیں۔ عمرہ میں کم از کم عمر نہیں۔ mora.gov.pk پر دوبارہ چیک کریں۔`,
                            `${under12} طفل دون 12 لا يمكنه الحج (قاعدة دون 12) — لا يُحسب في إجمالي الحج. العمرة بلا حد أدنى. تحقق على mora.gov.pk.`])}</span>
              </p>
            )}
          </div>
        </div>
      )}

      {stepId === "stay" && journey === "umrah" && (
        <div className="mt-5">
          <h4 className="text-2xl font-extrabold leading-tight">{t(["How many nights? Hotel how near Haram?", "Kitni raatein? Hotel Haram se kitna qareeb?", "کتنی راتیں؟ ہوٹل حرم سے کتنا قریب؟", "كم ليلة؟ وكم قرب الفندق من الحرم؟"])}</h4>
          <div className="mt-3 grid grid-cols-2 gap-2.5" role="group" aria-label={t(["Umrah duration", "Umrah duration", "عمرہ مدت", "مدة العمرة"])}>
            {([[7, 4, 3], [12, 7, 5], [15, 8, 7], [21, 12, 9]] as const).map(([totalN, m, d]) => (
              <button key={totalN} type="button" aria-pressed={nights === totalN}
                aria-label={`${totalN} nights: ${m} Makkah, ${d} Madinah`}
                onClick={() => { setNightsM(String(m)); setNightsD(String(d)); }}
                className={`min-h-[64px] rounded-2xl border p-3 text-left ${nights === totalN ? "border-2 border-[#15803d]" : "border-[var(--border)] bg-[var(--surface)]"}`} style={nights === totalN ? { backgroundColor: "rgba(21,128,61,0.10)" } : undefined}>
                <span className="block text-xl font-extrabold">{totalN} {t(["nights", "raatein", "راتیں", "ليلة"])}</span>
                <span className="block text-sm font-semibold text-[var(--dim)]">{m} Makkah + {d} Madinah</span>
              </button>
            ))}
          </div>
          <div className="mt-3 grid gap-3">
            {stepper(t(["Nights in Makkah", "Makkah mein raatein", "مکہ میں راتیں", "ليالي مكة"]), num(nightsM), (v) => setNightsM(String(v)), 0, 60)}
            {stepper(t(["Nights in Madinah", "Madinah mein raatein", "مدینہ میں راتیں", "ليالي المدينة"]), num(nightsD), (v) => setNightsD(String(v)), 0, 60)}
          </div>
          <h5 className="mt-5 text-lg font-extrabold">{t(["Hotel — Haram se kitna qareeb? (rate software batayega)", "Hotel — Haram se kitna qareeb? (rate software batayega)", "ہوٹل — حرم سے کتنا قریب؟ (نرخ سافٹ ویئر بتائے گا)", "الفندق — كم قرب الحرم؟ (البرنامج يخبرك بالسعر)"])}</h5>
          <div className="mt-2 grid gap-3">
            {bigCard(tier === "simple", () => pickTier("simple"),
              t(["Simple — sasta, hotel door", "Simple — sasta, hotel door", "سادہ — سستا، ہوٹل دور", "بسيط — اقتصادي، فندق بعيد"]),
              t([`700 m–1.5 km walk ya shuttle · Makkah hotel SAR 150–350/room/night · khana SAR 30–60/din`, `700 m–1.5 km paidal ya shuttle · Makkah hotel SAR 150–350/room/raat · khana SAR 30–60/din`, `700 میٹر–1.5 کلومیٹر پیدل یا شٹل · مکہ ہوٹل 150–350 ریال/کمرہ/رات · کھانا 30–60 ریال/دن`, `مشي 700 م–1.5 كم أو نقل · فندق مكة 150–350 ريالاً/غرفة/ليلة · طعام 30–60/يوم`]))}
            {bigCard(tier === "standard", () => pickTier("standard"),
              t(["Standard — darmiyana", "Standard — darmiyana", "معیاری — درمیانہ", "قياسي — متوسط"]),
              t([`150–700 m walk · Makkah hotel SAR 350–700/room/night · khana SAR 60–120/din`, `150–700 m paidal · Makkah hotel SAR 350–700/room/raat · khana SAR 60–120/din`, `150–700 میٹر پیدل · مکہ ہوٹل 350–700 ریال/کمرہ/رات · کھانا 60–120 ریال/دن`, `مشي 150–700 م · فندق مكة 350–700 ريالاً/غرفة/ليلة · طعام 60–120/يوم`]))}
            {bigCard(tier === "vip", () => pickTier("vip"),
              t(["VIP — Haram ke bilkul paas", "VIP — Haram ke bilkul paas", "وی آئی پی — حرم کے بالکل پاس", "VIP — قرب الحرم تماماً"]),
              t([`0–150 m (Clock Tower / Jabal Omar) · Makkah hotel SAR 900–2,500/room/night · khana SAR 120–200/din`, `0–150 m (Clock Tower / Jabal Omar) · Makkah hotel SAR 900–2,500/room/raat · khana SAR 120–200/din`, `0–150 میٹر (کلاک ٹاور / جبل عمر) · مکہ ہوٹل 900–2,500 ریال/کمرہ/رات · کھانا 120–200 ریال/دن`, `0–150 م (برج الساعة / جبل عمر) · فندق مكة 900–2,500 ريالاً/غرفة/ليلة · طعام 120–200/يوم`]))}
          </div>
          <p className="mt-2 text-sm font-semibold text-[var(--amber)]">
            {t(["Ramadan ki aakhri 10 raaton mein hotel kai guna mehenga ho sakta hai — woh dates hon to package quote likh kar lein.",
                "Ramadan ki aakhri 10 raaton mein hotel kai guna mehenga ho sakta hai — woh dates hon to package quote likh kar lein.",
                "رمضان کی آخری 10 راتوں میں ہوٹل کئی گنا مہنگا ہو سکتا ہے — وہ تاریخیں ہوں تو پیکج کوٹ لکھ کر لیں۔",
                "في العشر الأواخر من رمضان قد يكون الفندق أغلى بعدة مرات — خذ عرض الباقة كتابة لتلك التواريخ."])}
          </p>
        </div>
      )}
      {stepId === "stay" && journey === "hajj-govt" && (
        <div className="mt-5">
          <h4 className="text-2xl font-extrabold leading-tight">{t(["Long stay or short stay?", "Lamba stay ya chota stay?", "لمبا قیام یا چھوٹا قیام؟", "إقامة طويلة أم قصيرة؟"])}</h4>
          <div className="mt-3 grid gap-3">
            {bigCard(govtPkg === "long", () => setGovtPkg("long"),
              t(["Long — 38–42 days", "Long — 38–42 din", "طویل — 38–42 دن", "الطويل — 38–42 يوماً"]),
              t(["Rs 12,00,000 per person OFFICIAL (Hajj 2027). Flight, hotel, khana, transport, qurbani shamil.", "Rs 12,00,000 per person OFFICIAL (Hajj 2027). Flight, hotel, khana, transport, qurbani shamil.", "12,00,000 روپے فی فرد سرکاری (حج 2027)۔ پرواز، ہوٹل، کھانا، ٹرانسپورٹ، قربانی شامل۔", "1,200,000 روبية للشخص رسمي (حج 2027). الطيران والفندق والطعام والنقل والأضحية مشمولة."]))}
            {bigCard(govtPkg === "short", () => setGovtPkg("short"),
              t(["Short — 20–25 days", "Short — 20–25 din", "مختصر — 20–25 دن", "القصير — 20–25 يوماً"]),
              t(["Rs 13,00,000 per person OFFICIAL (Hajj 2027). Kam chhutti walon ke liye.", "Rs 13,00,000 per person OFFICIAL (Hajj 2027). Kam chhutti walon ke liye.", "13,00,000 روپے فی فرد سرکاری (حج 2027)۔ کم چھٹی والوں کے لیے۔", "1,300,000 روبية للشخص رسمي (حج 2027). لإجازة محدودة."]))}
          </div>
          <p className="mt-3 rounded-2xl bg-[var(--surface2)] p-4 text-base leading-relaxed">
            {t(["Room sharing government scheme tay karti hai — family discount nahi hota. 2 log = double price, 3 log = triple.",
                "Room sharing government scheme tay karti hai — family discount nahi hota. 2 log = double price, 3 log = triple.",
                "کمرہ شیئرنگ سرکاری اسکیم طے کرتی ہے — خاندانی رعایت نہیں ہوتی۔ 2 لوگ = دوگنی قیمت، 3 لوگ = تین گنا۔",
                "مشاركة الغرفة تحددها الحصة الحكومية — لا خصم عائلي. شخصان = ضعف السعر، ثلاثة = ثلاثة أضعاف."])}
          </p>
        </div>
      )}
      {stepId === "stay" && journey === "hajj-private" && (
        <div className="mt-5">
          <h4 className="text-2xl font-extrabold leading-tight">{t(["Package kaisa chahiye? (rate software batayega)", "Package kaisa chahiye? (rate software batayega)", "پیکج کیسا چاہیے؟ (نرخ سافٹ ویئر بتائے گا)", "أي باقة تريد؟ (البرنامج يخبرك بالسعر)"])}</h4>
          <div className="mt-3 grid gap-3">
            {bigCard(tier === "simple", () => pickTier("simple"), t(["Simple — sasta", "Simple — sasta", "سادہ — سستا", "بسيط — اقتصادي"]),
              t([`Door hotel, quad sharing · andaza ${rsRange(PRIVATE_HAJJ_PKR.simple)} per person`, `Door hotel, quad sharing · andaza ${rsRange(PRIVATE_HAJJ_PKR.simple)} per person`, `دور ہوٹل، کواڈ شیئرنگ · اندازہ ${rsRange(PRIVATE_HAJJ_PKR.simple)} فی فرد`, `فندق بعيد، مشاركة رباعية · تقدير ${rsRange(PRIVATE_HAJJ_PKR.simple)} للشخص`]))}
            {bigCard(tier === "standard", () => pickTier("standard"), t(["Standard — darmiyana", "Standard — darmiyana", "معیاری — درمیانہ", "قياسي — متوسط"]),
              t([`Paidal hotel, triple sharing · andaza ${rsRange(PRIVATE_HAJJ_PKR.standard)} per person`, `Paidal hotel, triple sharing · andaza ${rsRange(PRIVATE_HAJJ_PKR.standard)} per person`, `پیدل ہوٹل، ٹرپل شیئرنگ · اندازہ ${rsRange(PRIVATE_HAJJ_PKR.standard)} فی فرد`, `فندق يُمشى إليه، مشاركة ثلاثية · تقدير ${rsRange(PRIVATE_HAJJ_PKR.standard)} للشخص`]))}
            {bigCard(tier === "vip", () => pickTier("vip"), t(["VIP — Haram ke paas", "VIP — Haram ke paas", "وی آئی پی — حرم کے پاس", "VIP — قرب الحرم"]),
              t([`Qareeb hotel, double sharing, buffet · andaza ${rsRange(PRIVATE_HAJJ_PKR.vip)} per person`, `Qareeb hotel, double sharing, buffet · andaza ${rsRange(PRIVATE_HAJJ_PKR.vip)} per person`, `قریب ہوٹل، ڈبل شیئرنگ، بوفے · اندازہ ${rsRange(PRIVATE_HAJJ_PKR.vip)} فی فرد`, `فندق قريب، مشاركة مزدوجة، بوفيه · تقدير ${rsRange(PRIVATE_HAJJ_PKR.vip)} للشخص`]))}
          </div>
          <p className="mt-3 text-base font-semibold text-[var(--amber)]">
            {t(["Ye operator ke andaza rates hain (checked 27 Dec 2026), official nahi. Package Pak Hajj app mein nazar aana chahiye; airfare/qurbani shamil hai ya nahi likh kar confirm karein.",
                "Ye operator ke andaza rates hain (checked 27 Dec 2026), official nahi. Package Pak Hajj app mein nazar aana chahiye; airfare/qurbani shamil hai ya nahi likh kar confirm karein.",
                "یہ آپریٹر کے اندازہ نرخ ہیں (تصدیق 27 دسمبر 2026)، سرکاری نہیں۔ پیکج پاک حج ایپ میں نظر آنا چاہیے۔",
                "هذه أسعار مشغّلين تقديرية (تحقق 27 ديسمبر 2026)، ليست رسمية. يجب أن تظهر الباقة في تطبيق Pak Hajj."])}
          </p>
        </div>
      )}

      {stepId === "sharing" && journey === "umrah" && (
        <div className="mt-5">
          <h4 className="text-2xl font-extrabold leading-tight">{t(["Room mein kitne log?", "Room mein kitne log share karenge?", "کمرے میں کتنے لوگ شیئر کریں گے؟", "كم شخصاً في الغرفة؟"])}</h4>
          <div className="mt-3 grid gap-3">
            {bigCard(sharing === 2, () => setSharing(2), t(["Double — 2 log / room", "Double — room mein 2 log", "ڈبل — کمرے میں 2 لوگ", "مزدوجة — شخصان/غرفة"]),
              t(["Zyada araam, per person zyada kharcha", "Zyada araam, per person zyada kharcha", "زیادہ آرام، فی فرد زیادہ خرچ", "راحة أكثر، تكلفة أعلى للشخص"]))}
            {bigCard(sharing === 3, () => setSharing(3), t(["Triple — 3 log / room", "Triple — room mein 3 log", "ٹرپل — کمرے میں 3 لوگ", "ثلاثية — 3 أشخاص/غرفة"]),
              t(["Darmiyana kharcha", "Darmiyana kharcha", "درمیانہ خرچ", "تكلفة متوسطة"]))}
            {bigCard(sharing === 4, () => setSharing(4), t(["Quad — 4 log / room", "Quad — room mein 4 log", "کواڈ — کمرے میں 4 لوگ", "رباعية — 4 أشخاص/غرفة"]),
              t(["Per person sab se sasta", "Per person sab se sasta", "فی فرد سب سے سستا", "الأرخص للشخص"]))}
          </div>
          <h5 className="mt-5 text-lg font-extrabold">{t(["Hotel ka paisa kaisay count karein?", "Hotel ka paisa kaisay count karein?", "ہوٹل کا پیسہ کیسے شمار کریں؟", "كيف نحسب مال الفندق؟"])}</h5>
          <div className="mt-2 grid gap-3 sm:grid-cols-2">
            {bigCard(hotelMode === "share", () => setHotelMode("share"),
              t(["Per bed share (package)", "Per bed share (package)", "فی بستر حصہ (پیکج)", "حصة سرير (باقة)"]),
              t(["Package mein aam tor par yehi hota hai", "Package mein aam tor par yehi hota hai", "پیکج میں عام طور پر یہی ہوتا ہے", "هذا هو المعتاد في الباقة"]))}
            {bigCard(hotelMode === "room", () => setHotelMode("room"),
              t(["Poora room (family)", "Poora room (family)", "پورا کمرہ (خاندان)", "غرفة كاملة (عائلة)"]),
              t(["Khud hotel book karein to", "Khud hotel book karein to", "خود ہوٹل بک کریں تو", "إن حجزت الفندق بنفسك"]))}
          </div>
          {kids > 0 && (
            <label className="mt-3 flex cursor-pointer items-start gap-3 rounded-2xl border border-[var(--border)] p-4">
              <input type="checkbox" checked={childBed} onChange={(e) => setChildBed(e.target.checked)}
                aria-label={t(["Child 2-11 needs own hotel bed", "Bacha 2-11 ko apna hotel bed chahiye", "بچہ 2-11 کو اپنا ہوٹل بستر چاہیے", "الطفل 2-11 يحتاج سرير فندق خاص"])}
                className="mt-1 h-6 w-6 shrink-0 accent-[#0b3d2e]" />
              <span className="text-base font-semibold">
                {t(["Child (2–11) ka apna hotel bed hai. Agar bacha walidain ke bed par sota hai to tick hata dein — hotel se likh kar confirm karein.",
                    "Bacha (2–11) ka apna hotel bed hai. Agar bacha walidain ke bed par sota hai to tick hata dein — hotel se likh kar confirm karein.",
                    "بچہ (2–11) کا اپنا ہوٹل بستر ہے۔ اگر بچہ والدین کے بستر پر سوتا ہے تو نشان ہٹا دیں — ہوٹل سے لکھ کر تصدیق کریں۔",
                    "للطفل (2–11) سرير فندق خاص. إن نام مع الوالدين ألغِ التحديد — أكّد مع الفندق كتابة."])}
              </span>
            </label>
          )}
        </div>
      )}
      {stepId === "sharing" && journey === "hajj-private" && (
        <div className="mt-5">
          <h4 className="text-2xl font-extrabold leading-tight">{t(["Qurbani package mein shamil hai?", "Qurbani package mein shamil hai?", "قربانی پیکج میں شامل ہے؟", "هل الأضحية مشمولة في الباقة؟"])}</h4>
          <p className="mt-1.5 text-base text-[var(--dim)]">
            {t(["Nahi pata to “Nahi” dabayein — software qurbani ka official rate (SAR 706–720) khud jod dega.",
                "Nahi pata to “Nahi” dabayein — software qurbani ka official rate (SAR 706–720) khud jod dega.",
                "نہیں پتا تو ”نہیں“ دبائیں — سافٹ ویئر قربانی کا سرکاری نرخ (706–720 ریال) خود جوڑ دے گا۔",
                "إن لم تعرف اضغط «لا» — البرنامج يضيف سعر الأضحية الرسمي (706–720 ريالاً) بنفسه."])}
          </p>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {bigCard(qurbaniIncluded, () => setQurbaniIncluded(true),
              t(["Haan, shamil hai", "Haan, shamil hai", "ہاں، شامل ہے", "نعم، مشمولة"]),
              t(["Alag paisa nahi lagega", "Alag paisa nahi lagega", "الگ پیسہ نہیں لگے گا", "لا مال إضافي"]))}
            {bigCard(!qurbaniIncluded, () => setQurbaniIncluded(false),
              t(["Nahi / nahi pata", "Nahi / nahi pata", "نہیں / نہیں پتا", "لا / لا أعرف"]),
              t(["Software official qurbani rate jod dega", "Software official qurbani rate jod dega", "سافٹ ویئر سرکاری قربانی نرخ جوڑ دے گا", "البرنامج يضيف سعر الأضحية الرسمي"]))}
          </div>
        </div>
      )}

      {stepId === "result" && (
        <div className="mt-5">
          <h4 className="text-2xl font-extrabold leading-tight">{t(["Aap ka kharcha — saaf hisaab, rates software ke", "Aap ka kharcha — saaf hisaab, rates software ke", "آپ کا خرچ — صاف حساب، نرخ سافٹ ویئر کے", "مصاريفك — حساب واضح، الأسعار من البرنامج"])}</h4>
          <div className="mt-3 rounded-3xl bg-[#0b3d2e] p-5 text-white">
            <p className="text-base font-bold text-white/85">{summaryLines.join(" · ")}</p>
            <p className="mt-2 flex flex-wrap items-baseline justify-between gap-2">
              <strong className="text-lg">{t(["Kul kharcha (total)", "Kul kharcha (total)", "کل خرچ", "الإجمالي"])}</strong>
              <strong className="text-3xl">{rsRange(total)}</strong>
            </p>
            <p className="mt-1 flex flex-wrap items-baseline justify-between gap-2 text-white/90">
              <span>{t(["Per person average", "Per person average", "فی فرد اوسط", "المتوسط للشخص"])}</span>
              <strong className="text-xl">{rsRange(perPerson)}</strong>
            </p>
            <p className="mt-1 text-sm text-white/80" dir="ltr">{usdRange(total)} · US$1 ≈ Rs 276 · SAR 1 ≈ Rs 75 (checked 27 Dec 2026)</p>
            <p className="mt-1 text-sm text-white/80">
              {t(["Range is liye hai ke flight/hotel date aur sheher se badaltay hain — jhoota exact number nahi diya.",
                  "Range is liye hai ke flight/hotel date aur sheher se badaltay hain — jhoota exact number nahi diya.",
                  "رینج اس لیے ہے کہ پرواز/ہوٹل تاریخ اور شہر سے بدلتے ہیں — جھوٹا درست نمبر نہیں دیا۔",
                  "النطاق لأن الطيران/الفندق يتغيران بالتاريخ والمدينة — لا رقم دقيق مزيف."])}
            </p>
          </div>

          <ul className="mt-4 space-y-1.5" aria-label={t(["Har cheez alag line mein", "Har cheez alag line mein", "ہر چیز الگ لائن میں", "كل بند في سطر منفصل"])}>
            {rows.map((r) => (
              <li key={r.label} className="rounded-xl bg-[var(--surface2)] px-3.5 py-3">
                <span className="flex flex-wrap items-center justify-between gap-2">
                  <span className="flex min-w-0 flex-wrap items-center gap-2 text-base font-semibold">{r.label} <Badge kind={r.kind} lang={lang} /></span>
                  <strong className="text-base">{rsRange(r.range)}</strong>
                </span>
                <span className="mt-0.5 block text-xs font-semibold text-[var(--dim)]">{r.source}</span>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-sm font-semibold text-[var(--dim)]">
            <Badge kind="official" lang={lang} /> {t(["= sarkari figure. ", "= sarkari figure. ", "= سرکاری اعداد۔ ", "= رقم حكومي. "])}
            <Badge kind="estimate" lang={lang} /> {t(["= date ke saath market andaza, check karein. ", "= date ke saath market andaza, check karein. ", "= تاریخ کے ساتھ مارکیٹ اندازہ، چیک کریں۔ ", "= تقدير سوق مؤرخ، تحقق. "])}
            <Badge kind="quote" lang={lang} /> {t(["= aap ka likha rate (sirf agar aap ne neeche likha ho).", "= aap ka likha rate (sirf agar aap ne neeche likha ho).", "= آپ کا لکھا نرخ۔", "= السعر الذي كتبته."])}
          </p>

          {/* Optional own rate — small link only, never the main flow. */}
          <button type="button" aria-expanded={showOwn} onClick={() => setShowOwn((v) => !v)}
            className="mt-4 min-h-11 text-base font-extrabold text-[var(--teal)] underline decoration-2 underline-offset-4">
            {t(["Mere paas apna rate hai — badalna hai (optional)", "Mere paas apna rate hai — badalna hai (optional)", "میرے پاس اپنا نرخ ہے — بدلنا ہے (اختیاری)", "لدي سعري الخاص — أريد تغييره (اختياري)"])}
          </button>
          {showOwn && (
            <div className="mt-2 rounded-2xl border border-[var(--border)] p-4">
              <p className="text-sm leading-relaxed text-[var(--dim)]">
                {t(["Sirf woh rate likhein jo aap ko kisi ne diya ho, Rs mein. Khali chhorne par software ka rate rahega. Kuch save/send nahi hota.",
                    "Sirf woh rate likhein jo aap ko kisi ne diya ho, Rs mein. Khali chhorne par software ka rate rahega. Kuch save/send nahi hota.",
                    "صرف وہ نرخ لکھیں جو آپ کو کسی نے دیا ہو، روپوں میں۔ خالی چھوڑنے پر سافٹ ویئر کا نرخ رہے گا۔",
                    "اكتب فقط السعر الذي أُعطي لك، بالروبية. إن تركته فارغاً يبقى سعر البرنامج."])}
              </p>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                {journey === "umrah" && <>
                  {ownField("flight", t(["Flight return per adult (Rs)", "Flight return per adult (Rs)", "پرواز واپسی فی بالغ (روپے)", "الطيران عودة للبالغ (روبية)"]))}
                  {ownField("hotelM", t(["Makkah hotel per room/night (Rs)", "Makkah hotel per room/raat (Rs)", "مکہ ہوٹل فی کمرہ/رات (روپے)", "فندق مكة للغرفة/ليلة (روبية)"]))}
                  {ownField("hotelD", t(["Madinah hotel per room/night (Rs)", "Madinah hotel per room/raat (Rs)", "مدینہ ہوٹل فی کمرہ/رات (روپے)", "فندق المدينة للغرفة/ليلة (روبية)"]))}
                  {ownField("transport", t(["Transport poora safar per seat (Rs)", "Transport poora safar per seat (Rs)", "ٹرانسپورٹ پورا سفر فی نشست (روپے)", "النقل كامل الرحلة للمقعد (روبية)"]))}
                  {ownField("food", t(["Khana per adult/din (Rs)", "Khana per adult/din (Rs)", "کھانا فی بالغ/دن (روپے)", "الطعام للبالغ/يوم (روبية)"]))}
                  {ownField("insurance", t(["Insurance per person (Rs)", "Insurance per person (Rs)", "انشورنس فی فرد (روپے)", "التأمين للشخص (روبية)"]))}
                </>}
                {journey === "hajj-private" && <>
                  {ownField("privateQuote", t(["Operator package per person (Rs)", "Operator package per person (Rs)", "آپریٹر پیکج فی فرد (روپے)", "باقة المشغّل للشخص (روبية)"]))}
                  {!qurbaniIncluded && ownField("qurbani", t(["Qurbani per person (Rs)", "Qurbani per person (Rs)", "قربانی فی فرد (روپے)", "الأضحية للشخص (روبية)"]))}
                </>}
                {ownField("shopping", t(["Shopping / extra per person (Rs, optional)", "Shopping / extra per person (Rs, optional)", "خریداری / اضافی فی فرد (روپے، اختیاری)", "تسوق / إضافي للشخص (روبية، اختياري)"]))}
                {ownField("packageQuote", t(["Kisi agent ka poora package quote compare ke liye (Rs, optional)", "Kisi agent ka poora package quote compare ke liye (Rs, optional)", "کسی ایجنٹ کا مکمل پیکج کوٹ موازنہ کے لیے (روپے، اختیاری)", "عرض باقة وكيل كامل للمقارنة (روبية، اختياري)"]))}
              </div>
              {num(own["packageQuote"] ?? "") > 0 && (
                <p className="mt-3 rounded-xl bg-[#b3261e]/5 p-3.5 font-semibold leading-relaxed" role="status">
                  {num(own["packageQuote"] ?? "") > total[1]
                    ? t([`Agent quote ${rs(num(own["packageQuote"] ?? ""))} hamaray andazay ki oopar wali hadd ${rs(total[1])} se bhi zyada hai — break-up likh kar mangein: visa, flight, hotel naam/doori, khana, transport.`,
                         `Agent quote ${rs(num(own["packageQuote"] ?? ""))} hamaray andazay ki oopar wali hadd ${rs(total[1])} se bhi zyada hai — break-up likh kar mangein: visa, flight, hotel naam/doori, khana, transport.`,
                         `ایجنٹ کوٹ ${rs(num(own["packageQuote"] ?? ""))} ہمارے اندازے کی اوپر والی حد ${rs(total[1])} سے بھی زیادہ ہے — تفصیل لکھ کر مانگیں۔`,
                         `عرض الوكيل ${rs(num(own["packageQuote"] ?? ""))} فوق حد تقديرنا العليا ${rs(total[1])} — اطلب التفصيل كتابة.`])
                    : t([`Agent quote ${rs(num(own["packageQuote"] ?? ""))} hamaray andaza range ${rsRange(total)} ke andar/qareeb hai — phir bhi hotel naam, doori aur inclusions likh kar confirm karein.`,
                         `Agent quote ${rs(num(own["packageQuote"] ?? ""))} hamaray andaza range ${rsRange(total)} ke andar/qareeb hai — phir bhi hotel naam, doori aur inclusions likh kar confirm karein.`,
                         `ایجنٹ کوٹ ${rs(num(own["packageQuote"] ?? ""))} ہمارے اندازہ رینج ${rsRange(total)} کے اندر/قریب ہے — پھر بھی ہوٹل نام اور شمولات لکھ کر تصدیق کریں۔`,
                         `عرض الوكيل ${rs(num(own["packageQuote"] ?? ""))} داخل/قرب نطاق تقديرنا ${rsRange(total)} — أكّد اسم الفندق والمشمولات كتابة.`])}
                </p>
              )}
            </div>
          )}

          <h5 className="mt-5 text-lg font-extrabold">{t(["Kuch badalna hai? Ek tap mein wapas jayein — jawab mehfooz rahenge", "Kuch badalna hai? Ek tap mein wapas jayein — jawab mehfooz rahenge", "کچھ بدلنا ہے؟ ایک ٹیپ میں واپس جائیں — جواب محفوظ رہیں گے", "تريد تغيير شيء؟ ارجع بضغطة واحدة — تبقى الإجابات محفوظة"])}</h5>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {steps.slice(0, -1).map((id) => (
              <button key={id} type="button" onClick={() => goStep(id)}
                aria-label={`${t(["Change", "Badlein", "بدلیں", "غيّر"])}: ${id}`}
                className="min-h-11 rounded-full border border-[var(--border-strong)] bg-[var(--surface)] px-3.5 py-2 text-sm font-extrabold">
                {id === "journey" ? journeyLabel
                  : id === "people" ? t([`${travellers} log`, `${travellers} log`, `${travellers} لوگ`, `${travellers} شخص`])
                  : id === "stay" ? (journey === "umrah" ? t([`${nights} raatein · ${tier.toUpperCase()}`, `${nights} raatein · ${tier.toUpperCase()}`, `${nights} راتیں · ${tier.toUpperCase()}`, `${nights} ليلة · ${tier.toUpperCase()}`]) : t(["Stay", "Stay", "قیام", "الإقامة"]))
                  : journey === "umrah" ? t([`${sharing} sharing`, `${sharing} sharing`, `${sharing} شیئرنگ`, `مشاركة ${sharing}`]) : t(["Qurbani", "Qurbani", "قربانی", "الأضحية"])} ✎
              </button>
            ))}
          </div>

          <button type="button" onClick={() => void shareSummary()}
            className="mt-4 flex min-h-[60px] w-full items-center justify-center gap-2 rounded-2xl bg-[#1d4ed8] px-5 py-3.5 text-lg font-extrabold text-white dark:bg-[#a67c1f] dark:text-[#0b1220]">
            <Download size={22} aria-hidden />
            {t(["Summary share / download karein", "Summary share / download karein", "خلاصہ شیئر / ڈاؤن لوڈ کریں", "شارك / نزّل الملخص"])}
          </button>

          <StructuredText force className="mt-4 text-base leading-relaxed text-[var(--dim)]" text={t(["Pay karne se pehle: hotel naam, Haram se doori, sharing, khana, transport aur qurbani (Hajj) likh kar lein. Hajj package Pak Hajj app mein, Umrah Nusuk/MoRA par verify karein. Payment sirf official system se. Nusuk permit ke paisay ya “guaranteed seat” = dhoka.",
                "Pay karne se pehle: hotel naam, Haram se doori, sharing, khana, transport aur qurbani (Hajj) likh kar lein. Hajj package Pak Hajj app mein, Umrah Nusuk/MoRA par verify karein. Payment sirf official system se. Nusuk permit ke paisay ya “guaranteed seat” = dhoka.",
                "ادائیگی سے پہلے: ہوٹل نام، حرم سے فاصلہ، شیئرنگ، کھانا، ٹرانسپورٹ اور قربانی (حج) لکھ کر لیں۔ حج پیکج پاک حج ایپ میں، عمرہ نسک/وزارت پر تصدیق کریں۔ ادائیگی صرف سرکاری نظام سے۔",
                "قبل الدفع: خذ اسم الفندق والبُعد عن الحرم والمشاركة والطعام والنقل والأضحية كتابة. تحقق من باقة الحج في Pak Hajj والعمرة على نسك/الوزارة. الدفع عبر النظام الرسمي فقط."])} />
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            <DeadlineFeeBox facts={HAJJ_UMRAH_INFO_FACTS} lang={lang} compact className="mb-2" />
            <OfficialLink href={SRC.ksaVisaUmrah}>{t(["KSA Visa — Umrah visa fees & rules", "KSA Visa — Umrah visa fees aur rules", "KSA Visa — عمرہ ویزا فیس اور قواعد", "KSA Visa — رسوم وقواعد تأشيرة العمرة"])}</OfficialLink>
            <OfficialLink href={SRC.mora}>{t(["MoRA — Hajj announcements & policy", "MoRA — Hajj announcements aur policy", "وزارت مذہبی امور — حج اعلانات اور پالیسی", "وزارة الشؤون الدينية — إعلانات وسياسة الحج"])}</OfficialLink>
            <OfficialLink href={SRC.nusukUmrahVisa}>{t(["Nusuk — Umrah visa & free permits", "Nusuk — Umrah visa aur free permits", "نسک — عمرہ ویزا اور مفت پرمٹ", "نسك — تأشيرة العمرة والتصاريح المجانية"])}</OfficialLink>
            <OfficialLink href={SRC.moraApply}>{t(["Government Hajj online registration", "Sarkari Hajj online registration", "سرکاری حج آن لائن رجسٹریشن", "التسجيل الحكومي للحج عبر الإنترنت"])}</OfficialLink>
          </div>
          <FactMeta source="ksavisa.sa · mora.gov.pk · nusuk.sa" url={SRC.ksaVisaUmrah} checked="27 Dec 2026" lang={lang} />
        </div>
      )}

      {/* Back / Next — answers always preserved */}
      <div className="sticky bottom-safe-offset-3 z-10 mt-6 flex gap-2.5">
        {step > 0 && (
          <button type="button" onClick={() => setStep(step - 1)}
            aria-label={t(["Back — answers stay saved", "Back — jawab mehfooz rahenge", "واپس — جواب محفوظ رہیں گے", "رجوع — تبقى الإجابات محفوظة"])}
            className="flex min-h-[60px] flex-1 items-center justify-center rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] px-4 py-3.5 text-lg font-extrabold shadow-md">
            ← {t(["Back", "Back", "واپس", "رجوع"])}
          </button>
        )}
        {stepId !== "result" ? (
          <button type="button" onClick={() => setStep(Math.min(step + 1, steps.length - 1))}
            aria-label={step === steps.length - 2
              ? t(["See my total kharcha", "Mera kul kharcha dekhein", "میرا کل خرچ دیکھیں", "شاهد إجمالي مصاريفي"])
              : t(["Next", "Agla sawal", "اگلا سوال", "التالي"])}
            className="flex min-h-[60px] flex-[2] items-center justify-center rounded-2xl bg-[#0b3d2e] px-4 py-3.5 text-lg font-extrabold text-white shadow-md">
            {step === steps.length - 2
              ? t(["Mera kul kharcha dekhein →", "Mera kul kharcha dekhein →", "میرا کل خرچ دیکھیں ←", "شاهد إجمالي مصاريفي ←"])
              : t(["Next →", "Agla sawal →", "اگلا سوال ←", "التالي ←"])}
          </button>
        ) : (
          <button type="button" onClick={() => setStep(0)}
            aria-label={t(["Start again", "Dobara shuru karein", "دوبارہ شروع کریں", "ابدأ من جديد"])}
            className="flex min-h-[60px] flex-[2] items-center justify-center rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] px-4 py-3.5 text-lg font-extrabold shadow-md">
            {t(["Dobara hisaab karein", "Dobara hisaab karein", "دوبارہ حساب کریں", "احسب من جديد"])}
          </button>
        )}
      </div>
    </section>
  );
}


/* ---------------- Preparation / packing checklist ---------------- */
function PrepChecklist({ lang }: { lang: Lang }) {
  const t = (q: Quad) => pick(lang, q);
  const items: Quad[] = [
    ["Passport valid 6+ months + copies on your phone", "Passport 6+ months valid + copies phone mein", "پاسپورٹ 6+ ماہ کارآمد + کاپیاں فون میں", "جواز صالح 6+ أشهر + نسخ على هاتفك"],
    ["Visa printout + hotel/transport booking references", "Visa printout + hotel/transport booking references", "ویزا پرنٹ + ہوٹل/ٹرانسپورٹ بکنگ حوالے", "نسخة التأشيرة + مراجع حجز الفندق/النقل"],
    ["Vaccination certificates (meningococcal, polio if required)", "Vaccination certificates (meningococcal, polio agar lazmi)", "ویکسین سرٹیفکیٹ (میننگوکوکل، پولیو اگر لازم)", "شهادات التطعيم (السحائي، الشلل إن لزم)"],
    ["Nusuk app installed, account ready, permits booked", "Nusuk app installed, account tayyar, permits book", "نسک ایپ انسٹال، اکاؤنٹ تیار، پرمٹ بک", "تطبيق نسك مثبّت، حساب جاهز، تصاريح محجوزة"],
    ["Ihram (men), comfortable walking shoes/sandals", "Ihram (mard), araam-deh paidal shoes/sandals", "احرام (مرد)، آرام دہ پیدل جوتے/چپل", "إحرام (رجال)، حذاء/صندل مريح للمشي"],
    ["Medicines + medical report + glasses spare", "Dawaaiyan + medical report + extra chashma", "دوائیں + طبی رپورٹ + اضافی عینک", "أدوية + تقرير طبي + نظارة احتياطية"],
    ["Unscented soap/toiletries for ihram, small backpack", "Ihram ke liye baghair khushbu soap, chota backpack", "احرام کے لیے بے خوشبو صابن، چھوٹا بیگ", "صابون بلا عطر للإحرام، حقيبة ظهر صغيرة"],
    ["Power bank, charger, SIM/eSIM plan, some Saudi riyal cash", "Power bank, charger, SIM/eSIM plan, kuch Saudi riyal cash", "پاور بینک، چارجر، سم/ای سم پلان، کچھ سعودی ریال نقد", "بطارية متنقلة، شاحن، خطة شريحة، بعض الريالات نقداً"],
    ["Dua list, prayer mat, water bottle, umbrella/hat", "Dua list, ja-e-namaz, pani bottle, chhatri/topi", "دعا فہرست، جائے نماز، پانی بوتل، چھتری/ٹوپی", "قائمة دعاء، سجادة، قارورة ماء، مظلة/قبعة"],
    ["Family copies of itinerary + emergency contacts", "Ghar walon ke paas itinerary copies + emergency contacts", "گھر والوں کے پاس سفرنامہ کاپیاں + ہنگامی رابطے", "نسخ خط سير لدى العائلة + جهات طوارئ"],
  ];
  const [done, setDone] = useState<Record<number, boolean>>(() => {
    try { return JSON.parse(localStorage.getItem("hajj-prep-checklist") ?? "{}") as Record<number, boolean>; }
    catch { return {}; }
  });
  useEffect(() => {
    try { localStorage.setItem("hajj-prep-checklist", JSON.stringify(done)); } catch { /* private mode */ }
  }, [done]);
  const count = items.filter((_, i) => done[i]).length;
  const download = () => {
    const text = items.map((x, i) => `${done[i] ? "[x]" : "[ ]"} ${t(x)}`).join("\n");
    const url = URL.createObjectURL(new Blob([text], { type: "text/plain" }));
    const a = document.createElement("a");
    a.href = url; a.download = "hajj-umrah-checklist.txt"; a.click();
    URL.revokeObjectURL(url);
  };
  return (
    <section id="hajj-safety" className={`${card} scroll-mt-[132px] lg:scroll-mt-[76px]`}>
      <h3 className="flex items-center gap-2 text-xl font-extrabold">
        <CheckCircle2 className="text-[var(--teal)]" aria-hidden />
        {t(["Preparation & packing checklist", "Tayyari aur packing checklist", "تیاری اور پیکنگ چیک لسٹ", "قائمة الاستعداد والتجهيز"])}
        <span className="text-base text-[var(--dim)]">({count}/{items.length})</span>
      </h3>
      <p className="mt-1 text-sm text-[var(--dim)]">
        {t(["Ticks are saved only on this device/browser so you can continue later — nothing is sent to any server. Documents stay on your own device.",
            "Ticks sirf is device/browser par save hotay hain taake baad mein continue kar sakain — server par kuch send nahi hota. Documents aap ke apne device par rehte hain.",
            "نشان صرف اس براؤزر ٹیب میں رہتے ہیں — کچھ محفوظ یا بھیجا نہیں جاتا۔ دستاویزات آپ کے اپنے آلے پر رہتی ہیں۔",
            "تبقى العلامات في تبويب المتصفح فقط — لا يُحفظ ولا يُرسل شيء. مستنداتك على جهازك."])}
      </p>
      <ul className="mt-3 space-y-2">
        {items.map((x, i) => (
          <li key={x[0]}>
            <label className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-3.5 ${done[i] ? "border-[#15803d]/40 bg-[#15803d]/5" : "border-[var(--border)]"}`}>
              <input type="checkbox" checked={!!done[i]} aria-label={t(x)}
                onChange={(e) => setDone({ ...done, [i]: e.target.checked })}
                className="mt-1 h-5 w-5 shrink-0 accent-[#15803d]" />
              <span className={`font-semibold ${done[i] ? "line-through opacity-70" : ""}`}>{t(x)}</span>
            </label>
          </li>
        ))}
      </ul>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" onClick={download} className="flex min-h-[52px] items-center gap-2 rounded-2xl border border-[var(--border)] px-5 py-3.5 font-bold">
          <Download size={17} aria-hidden /> {t(["Download checklist (.txt)", "Checklist download karein (.txt)", "چیک لسٹ ڈاؤن لوڈ کریں (.txt)", "تنزيل القائمة (.txt)"])}
        </button>
        <button type="button" onClick={() => setDone({})} className="min-h-[52px] rounded-2xl border border-[var(--border)] px-5 py-3.5 font-bold">
          {t(["Clear all ticks", "Saaray ticks saaf karein", "تمام نشان صاف کریں", "امسح كل العلامات"])}
        </button>
      </div>
    </section>
  );
}

/* ---------------- Hajj/Umrah scam checker ---------------- */
function HajjScamChecker({ lang }: { lang: Lang }) {
  const t = (q: Quad) => pick(lang, q);
  const flags: Quad[] = [
    ["Selling a “guaranteed Hajj 2027 seat” now", "Ab “guaranteed Hajj 2027 seat” bech raha hai", "اب ”گارنٹی شدہ حج 2027 سیٹ“ بیچ رہا ہے", "يبيع «مقعد حج 2027 مضموناً» الآن"],
    ["Asks payment to a personal account / direct to operator", "Personal account / operator ko direct payment mangta hai", "ذاتی اکاؤنٹ / آپریٹر کو براہ راست ادائیگی مانگتا ہے", "يطلب الدفع لحساب شخصي / للمشغّل مباشرة"],
    ["Package does not appear inside Pak Hajj app / Nusuk", "Package Pak Hajj app / Nusuk mein nazar nahi aata", "پیکج پاک حج ایپ / نسک میں نظر نہیں آتا", "الباقة لا تظهر في تطبيق Pak Hajj / نسك"],
    ["Charges money for Nusuk Umrah/Rawdah permit", "Nusuk Umrah/Rawdah permit ke paisay mangta hai", "نسک عمرہ/روضہ پرمٹ کے پیسے مانگتا ہے", "يطلب مالاً مقابل تصريح نسك للعمرة/الروضة"],
    ["No written break-up of visa/hotel/transport/food", "Visa/hotel/transport/khanay ka likha break-up nahi deta", "ویزا/ہوٹل/ٹرانسپورٹ/کھانے کی لکھی تفصیل نہیں دیتا", "لا يعطي تفصيلاً مكتوباً للتأشيرة/الفندق/النقل/الطعام"],
    ["“Hotel 5 minutes” but no hotel name/location in writing", "“Hotel 5 minute” lekin hotel naam/location likh kar nahi", "”ہوٹل 5 منٹ“ لیکن ہوٹل نام/مقام لکھ کر نہیں", "«الفندق 5 دقائق» دون اسم/موقع مكتوب"],
    ["Pressure: pay today or price/seat gone", "Pressure: aaj pay karo warna price/seat gayi", "دباؤ: آج ادائیگی کرو ورنہ قیمت/سیٹ گئی", "ضغط: ادفع اليوم وإلا ذهب السعر/المقعد"],
    ["Asks for your Nusuk/Gmail password or OTP", "Aap ka Nusuk/Gmail password ya OTP mangta hai", "آپ کا نسک/جی میل پاس ورڈ یا او ٹی پی مانگتا ہے", "يطلب كلمة مرور نسك/Gmail أو رمز التحقق"],
  ];
  const [sel, setSel] = useState<Record<number, boolean>>({});
  const n = flags.filter((_, i) => sel[i]).length;
  return (
    <section className={card}>
      <h3 className="flex items-center gap-2 text-xl font-extrabold">
        <ShieldAlert className="text-[var(--red)]" aria-hidden />
        {t(["Hajj/Umrah scam checker", "Hajj/Umrah dhoka check", "حج/عمرہ اسکیم چیکر", "فاحص احتيال الحج/العمرة"])}
      </h3>
      <p className="mt-1 text-sm text-[var(--dim)]">
        {t(["Tick anything the seller is doing. Even one tick means verify officially before any payment.",
            "Jo kuch seller kar raha hai us par tick karein. Ek tick bhi ho to payment se pehle official verify lazmi hai.",
            "جو کچھ بیچنے والا کر رہا ہے اس پر نشان لگائیں۔ ایک نشان بھی ہو تو ادائیگی سے پہلے سرکاری تصدیق لازم ہے۔",
            "علّم ما يفعله البائع. علامة واحدة تعني التحقق رسمياً قبل أي دفع."])}
      </p>
      <ul className="mt-3 space-y-2">
        {flags.map((f, i) => (
          <li key={f[0]}>
            <label className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-3.5 ${sel[i] ? "border-[#b3261e]/50 bg-[#b3261e]/5" : "border-[var(--border)]"}`}>
              <input type="checkbox" checked={!!sel[i]} aria-label={t(f)}
                onChange={(e) => setSel({ ...sel, [i]: e.target.checked })}
                className="mt-1 h-5 w-5 shrink-0 accent-[#b3261e]" />
              <span className="font-semibold">{t(f)}</span>
            </label>
          </li>
        ))}
      </ul>
      <div role="status" className={`mt-4 rounded-2xl p-4 ${n >= 2 ? "bg-[#b3261e]/10" : n === 1 ? "bg-[#9a6206]/10" : "bg-[#15803d]/10"}`}>
        <p className="flex items-center gap-2 text-lg font-extrabold">
          <ShieldCheck aria-hidden />
          {n >= 2
            ? t(["HIGH RISK — do not pay. Verify on mora.gov.pk / nusuk.sa first.", "HIGH RISK — pay na karein. Pehle mora.gov.pk / nusuk.sa par verify karein.", "زیادہ خطرہ — ادائیگی نہ کریں۔ پہلے mora.gov.pk / nusuk.sa پر تصدیق کریں۔", "خطر عالٍ — لا تدفع. تحقق أولاً على mora.gov.pk / nusuk.sa."])
            : n === 1
              ? t(["CAUTION — one red flag. Verify officially before paying.", "CAUTION — ek red flag hai. Pay karne se pehle official verify karein.", "احتیاط — ایک خطرے کی علامت ہے۔ ادائیگی سے پہلے سرکاری تصدیق کریں۔", "تنبيه — علامة خطر واحدة. تحقق رسمياً قبل الدفع."])
              : t(["No red flags ticked — still verify package in Pak Hajj app/Nusuk and pay only through official system.", "Koi red flag tick nahi — phir bhi package Pak Hajj app/Nusuk mein verify karein aur payment sirf official system se karein.", "کوئی خطرے کی علامت نہیں — پھر بھی پیکج پاک حج ایپ/نسک میں تصدیق کریں اور ادائیگی صرف سرکاری نظام سے کریں۔", "لا علامات خطر — مع ذلك تحقق من الباقة في Pak Hajj/نسك وادفع عبر النظام الرسمي فقط."])}
        </p>
      </div>
    </section>
  );
}
