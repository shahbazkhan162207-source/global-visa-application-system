import { useEffect, useState } from "react";
import {
AlertTriangle, Baby, CircleHelp, Volume2, BedDouble, Calculator, CalendarClock, CheckCircle2, Download,
ExternalLink, HeartHandshake, Minus, MoonStar, Plus, ShieldAlert, ShieldCheck, TrainFront,
Users, Wallet, X,
} from "lucide-react";
import { fmtDate, fmtMoney, localeForLang, pick, profileFor, type Lang, type Quad, speechLangFor } from "./i18n";
import { CompareButton, CompareTray, useCompare, type CompareItem, type CompareLabels } from "./compare";
import { PopupForm } from "./popup-form";
import { HotelDirectory, MyHajjPlan, OperatorPayCheck } from "./hajj-hotels";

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
  return (
    <p className="mt-3 text-xs leading-relaxed text-[var(--dim)]">
      {t(["Source", "Source", "ماخذ", "المصدر"])}:{" "}
      <a href={url} target="_blank" rel="noreferrer" className="font-bold underline decoration-[#a67c1f] decoration-2 underline-offset-2">{source}</a>
      {" · "}{t(["Last verified", "Last verified", "آخری تصدیق", "آخر تحقق"])} {checked}
      {" · "}{t(["Verify again on the official site before paying anyone.", "Kisi ko pay karne se pehle official site par dobara verify karein.", "کسی کو ادائیگی سے پہلے سرکاری ویب سائٹ پر دوبارہ تصدیق کریں۔", "تحقق مجدداً من الموقع الرسمي قبل الدفع لأي شخص."])}
    </p>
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
  return (
    <p className="mt-3 rounded-2xl bg-[#0b3d2e] p-4 text-center text-white" role="status">
      <span className="flex items-center justify-center gap-2 text-sm font-extrabold uppercase tracking-wide text-[#d9b45c]">
        <CalendarClock size={18} aria-hidden />
        {t(["Registration is now open", "Registration ab khul chuki hai", "رجسٹریشن اب کھل چکی ہے", "التسجيل مفتوح الآن"])}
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
        <p className="mt-2 leading-relaxed text-white/85">
          {t([
            "We show the path and help you understand it. We have no link with any ministry, operator, hotel or agent. We never book, submit, collect money or documents, and we can never guarantee a visa, quota seat or Rawdah slot. You always apply, book and pay yourself on the official sites linked below.",
            "Hum sirf rasta dikhatay aur samjhatay hain. Kisi ministry, operator, hotel ya agent se hamara koi link nahi. Hum kabhi booking, submission, paisa ya documents collect nahi karte, aur visa, quota seat ya Rawdah slot ki guarantee kabhi nahi de sakte. Apply, booking aur payment hamesha aap khud neeche diye official sites par karein.",
            "ہم صرف راستہ دکھاتے اور سمجھاتے ہیں۔ کسی وزارت، آپریٹر، ہوٹل یا ایجنٹ سے ہمارا کوئی تعلق نہیں۔ ہم کبھی بکنگ، درخواست، رقم یا دستاویزات نہیں لیتے، اور ویزا، کوٹہ یا روضہ سلاٹ کی ضمانت کبھی نہیں دے سکتے۔ اپلائی، بکنگ اور ادائیگی ہمیشہ آپ خود نیچے دی گئی سرکاری ویب سائٹس پر کریں۔",
            "نُريك الطريق ونساعدك على فهمه فقط. لا علاقة لنا بأي وزارة أو مشغّل أو فندق أو وكيل. لا نحجز ولا نقدّم طلبات ولا نجمع مالاً أو مستندات، ولا نضمن أبداً تأشيرة أو مقعداً أو موعد روضة. أنت دائماً تقدّم وتحجز وتدفع بنفسك عبر المواقع الرسمية أدناه.",
          ])}
        </p>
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
            {t(["Last checked 21 Dec 2026 · Source: mora.gov.pk (official MoRA notice, 17/18 Dec 2026)",
                "Aakhri check 21 Dec 2026 · Source: mora.gov.pk (MoRA ka official notice, 17/18 Dec 2026)",
                "آخری تصدیق 21 دسمبر 2026 · ماخذ: mora.gov.pk (وزارت کا سرکاری اعلان، 17/18 دسمبر 2026)",
                "آخر تحقق 21 ديسمبر 2026 · المصدر: mora.gov.pk (إعلان الوزارة الرسمي، 17/18 ديسمبر 2026)"])}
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
          <li><strong>{t(["The exact number of seats and the closing date have NOT been announced. Anyone quoting you a seat count, a guaranteed seat, or asking for money outside the official app/portal is a scam red flag — do not pay.",
                  "Seats ki exact tadaad aur closing date announce NAHI hui. Jo koi seat count bataye, guaranteed seat ka wada kare, ya official app/portal se bahar paisa mange, woh scam red flag hai — pay na karein.",
                  "سیٹوں کی درست تعداد اور اختتامی تاریخ کا اعلان نہیں ہوا۔ جو کوئی سیٹوں کی تعداد بتائے، گارنٹی شدہ سیٹ کا وعدہ کرے، یا سرکاری ایپ/پورٹل سے باہر پیسے مانگے، وہ اسکیم کی علامت ہے — ادائیگی نہ کریں۔",
                  "لم يُعلن العدد الدقيق للمقاعد ولا تاريخ الإغلاق. من يذكر لك عدداً أو يعد بمقعد مضمون أو يطلب مالاً خارج التطبيق/البوابة الرسمية فهو علامة احتيال — لا تدفع."])}</strong></li>
          <li>{t(["Guidance only: we do not register you, book for you, or take any payment or documents. You register and pay yourself on the official app/portal. Earlier dates for the main cycle (scheme filled August 2026, private deadline 20 Nov 2026, second instalment 10 Dec 2026) still stand for that cycle.",
                  "Sirf guidance hai: hum aap ki registration, booking ya payment/documents nahi karte. Registration aur payment aap khud official app/portal par karein. Main cycle ki purani tareekhein (scheme August 2026 mein bhari, private deadline 20 Nov 2026, doosri qist 10 Dec 2026) us cycle ke liye waisi hi hain.",
                  "صرف رہنمائی ہے: ہم آپ کی رجسٹریشن، بکنگ یا ادائیگی/دستاویزات نہیں کرتے۔ رجسٹریشن اور ادائیگی آپ خود سرکاری ایپ/پورٹل پر کریں۔ مرکزی سائیکل کی پرانی تاریخیں (اسکیم اگست 2026 میں بھری، پرائیویٹ آخری تاریخ 20 نومبر 2026، دوسری قسط 10 دسمبر 2026) اس سائیکل کے لیے ویسے ہی ہیں۔",
                  "إرشاد فقط: لا نسجّلك ولا نحجز لك ولا نأخذ مالاً أو مستندات. أنت تسجّل وتدفع بنفسك في التطبيق/البوابة الرسمية. تواريخ الدورة الرئيسية السابقة (امتلأت الحصة في أغسطس 2026، آخر موعد خاص 20 نوفمبر 2026، القسط الثاني 10 ديسمبر 2026) قائمة لتلك الدورة."])}</li>
        </ul>
        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          <OfficialLink href={SRC.mora}>{t(["MoRA latest Hajj announcements", "MoRA ki latest Hajj announcements", "وزارت مذہبی امور کی تازہ اعلانات", "أحدث إعلانات وزارة الشؤون الدينية"])}</OfficialLink>
          <OfficialLink href={SRC.moraApply}>{t(["Government Hajj online registration", "Sarkari Hajj online registration", "سرکاری حج آن لائن رجسٹریشن", "التسجيل الحكومي للحج عبر الإنترنت"])}</OfficialLink>
        </div>
        <FactMeta source="mora.gov.pk" url={SRC.mora} checked="21 Dec 2026" lang={lang} />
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
            onClick={() => { try { const u = new SpeechSynthesisUtterance(t(["Tap one big button. Umrah cost, Hajj packages, or children cost. No login needed. We never take money or booking.", "Ek bara button dabayein. Umrah kharcha, Hajj packages, ya bachon ka kharcha. Login nahi chahiye. Hum paisa ya booking kabhi nahi lete.", "ایک بڑا بٹن دبائیں۔ عمرہ خرچ، حج پیکجز یا بچوں کا خرچ۔ لاگ اِن نہیں چاہیے۔", "اضغط زراً كبيراً واحداً. تكلفة العمرة أو باقات الحج أو تكلفة الأطفال. لا حاجة لتسجيل الدخول."])); u.lang = speechLangFor(lang); window.speechSynthesis.cancel(); window.speechSynthesis.speak(u); } catch { setEasyHelp(true); } }}
            className="flex min-h-12 items-center gap-1.5 rounded-full border border-[var(--border)] px-4 py-2.5 font-extrabold">
            <Volume2 size={20} aria-hidden /> {t(["Listen", "Sunein", "سنیں", "استمع"])}
          </button>
          <button type="button" aria-expanded={easyHelp} aria-label={t(["I do not understand", "Mujhe samajh nahi aaya", "مجھے سمجھ نہیں آیا", "لا أفهم"])}
            onClick={() => setEasyHelp((v) => !v)}
            className="flex min-h-12 items-center gap-1.5 rounded-full border border-[var(--border)] px-4 py-2.5 font-extrabold">
            <CircleHelp size={20} aria-hidden /> {t(["I do not understand", "Mujhe samajh nahi aaya", "مجھے سمجھ نہیں آیا", "لا أفهم"])}
          </button>
        </div>
        {easyHelp && <p className="mt-3 rounded-2xl bg-[#a67c1f]/10 p-4 leading-relaxed">{t([
          "Simple words: Package = hotel + flight + food together. VIP = hotel very near Haram, fewer people in room. Simple = hotel far, more people in room, less money. Permit = permission paper, it is FREE. Never pay any person here — this page only shows cost and official links.",
          "Asaan alfaaz: Package = hotel + flight + khana ek saath. VIP = hotel Haram ke bilkul paas, room mein kam log. Simple = hotel door, room mein zyada log, kam paisa. Permit = ijazat wala paper, yeh FREE hai. Yahan kisi ko paisa na dein — yeh page sirf kharcha aur official links dikhata hai.",
          "آسان الفاظ: پیکج = ہوٹل + پرواز + کھانا ایک ساتھ۔ VIP = ہوٹل حرم کے بالکل قریب، کمرے میں کم افراد۔ سادہ = ہوٹل دور، کمرے میں زیادہ افراد، کم رقم۔ پرمٹ = اجازت نامہ، یہ مفت ہے۔",
          "كلمات سهلة: الباقة = فندق + طيران + طعام معاً. VIP = فندق قريب جداً من الحرم وعدد أقل في الغرفة. البسيط = فندق أبعد وعدد أكثر ومال أقل. التصريح مجاني."])}</p>}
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
          <p>
            <strong>{t(["Government scheme (Pakistan):", "Sarkari scheme (Pakistan):", "سرکاری اسکیم (پاکستان):", "الحصة الحكومية (باكستان):"])}</strong>{" "}
            {t([
              "Hajj 2027 cost was Rs 1,200,000 (long, 38–42 days) / Rs 1,300,000 (short, 20–25 days), including flight, shared accommodation, food, transport, AC maktab, qurbani, training, vaccination, SIM, medical, takaful and 5L Zamzam. These are that cycle's official figures — re-verify next cycle before budgeting.",
              "Hajj 2027 cost Rs 12,00,000 (long, 38–42 din) / Rs 13,00,000 (short, 20–25 din) thi, jis mein flight, shared accommodation, khana, transport, AC maktab, qurbani, training, vaccination, SIM, medical, takaful aur 5L Zamzam shamil tha. Yeh us cycle ke official figures hain — next cycle budget se pehle dobara verify karein.",
              "حج 2027 کی لاگت 12,00,000 روپے (طویل، 38–42 دن) / 13,00,000 روپے (مختصر، 20–25 دن) تھی، جس میں پرواز، مشترکہ رہائش، کھانا، ٹرانسپورٹ، اے سی مکتب، قربانی، تربیت، ویکسین، سم، طبی سہولت، تکافل اور 5 لیٹر زمزم شامل تھا۔ یہ اس سائیکل کے سرکاری اعداد ہیں — اگلے سائیکل سے پہلے دوبارہ تصدیق کریں۔",
              "كانت تكلفة حج 2027 مبلغ 1,200,000 روبية (طويل 38–42 يوماً) / 1,300,000 روبية (قصير 20–25 يوماً) شاملة الطيران والسكن المشترك والطعام والنقل ومكتباً مكيّفاً والأضحية والتدريب والتطعيم وشريحة اتصال والرعاية الطبية والتكافل و5 لترات زمزم. هذه أرقام تلك الدورة الرسمية — تحقق مجدداً للدورة التالية.",
            ])}
          </p>
          <p>
            <strong>{t(["Private operators:", "Private operators (company walay):", "پرائیویٹ آپریٹرز:", "المشغّلون الخاصون:"])}</strong>{" "}
            {t([
              "Private package prices are operator estimates only — never official. Verify: the package must appear inside the Pak Hajj app, confirm with your regional Hajj Directorate, and pay only through the official digital system. Never pay a private operator directly (MoRA alert).",
              "Private package prices sirf operator estimates hain — official kabhi nahi. Verify karein: package Pak Hajj app ke andar nazar aana chahiye, apni regional Hajj Directorate se confirm karein, aur payment sirf official digital system se karein. Private operator ko direct payment kabhi na karein (MoRA alert).",
              "پرائیویٹ پیکج کی قیمتیں صرف آپریٹر کے تخمینے ہیں — سرکاری کبھی نہیں۔ تصدیق کریں: پیکج پاک حج ایپ میں نظر آنا چاہیے، اپنے علاقائی حج ڈائریکٹوریٹ سے تصدیق کریں، اور ادائیگی صرف سرکاری ڈیجیٹل نظام سے کریں۔ پرائیویٹ آپریٹر کو براہ راست ادائیگی کبھی نہ کریں (وزارت کا انتباہ)۔",
              "أسعار الباقات الخاصة تقديرات مشغّلين فقط — ليست رسمية أبداً. تحقق: يجب أن تظهر الباقة داخل تطبيق Pak Hajj، وأكّد مع مديرية الحج الإقليمية، وادفع فقط عبر النظام الرقمي الرسمي. لا تدفع لمشغّل خاص مباشرة أبداً (تنبيه الوزارة).",
            ])}
          </p>
          <p>
            <strong>{t(["Other countries:", "Doosray mulk:", "دیگر ممالک:", "دول أخرى:"])}</strong>{" "}
            {t([
              "Hajj quota is allocated by country of residence/nationality. Some countries are served by the Nusuk Hajj direct programme; others through their national Hajj authority. Check your residence country on Nusuk — we never promise eligibility.",
              "Hajj quota residence/nationality ke mulk ke hisab se milta hai. Kuch mulk Nusuk Hajj direct programme mein hain; doosray apni national Hajj authority se jatay hain. Apna residence mulk Nusuk par check karein — hum eligibility ka wada kabhi nahi karte.",
              "حج کوٹہ رہائش/قومیت کے ملک کے حساب سے ملتا ہے۔ کچھ ممالک نسک حج ڈائریکٹ پروگرام میں ہیں؛ دیگر اپنی قومی حج اتھارٹی سے جاتے ہیں۔ اپنا رہائشی ملک نسک پر چیک کریں — ہم اہلیت کا وعدہ کبھی نہیں کرتے۔",
              "تُخصَّص حصة الحج حسب بلد الإقامة/الجنسية. بعض الدول ضمن برنامج نسك حج المباشر، وأخرى عبر سلطتها الوطنية للحج. تحقق من بلد إقامتك على نسك — لا نعد بالأهلية أبداً.",
            ])}
          </p>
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
          <p><strong>{t(["Pakistan passport + living in Pakistan:", "Pakistan passport + Pakistan mein rehte hain:", "پاکستانی پاسپورٹ + پاکستان میں رہائش:", "جواز باكستاني + إقامة في باكستان:"])}</strong>{" "}
            {t(["Generally through a MoRA-attested Umrah operator, with hotel/transport booking reference recorded before the visa is issued. Nusuk Umrah direct booking exists for international pilgrims, but Pakistan operator-only reports conflict with it — we surface both honestly: confirm your exact route on Nusuk/MoRA before paying anyone, and never pay for a permit.",
                "Aam tor par MoRA-attested Umrah operator ke zariye, hotel/transport booking reference visa se pehle record hota hai. Nusuk Umrah direct international pilgrims ke liye hai, lekin Pakistan operator-only reports is se takrati hain — hum dono sach bata rahe hain: kisi ko pay karne se pehle apna exact route Nusuk/MoRA par confirm karein, aur permit ke paisay kabhi na dein.",
                "عام طور پر وزارت سے تصدیق شدہ عمرہ آپریٹر کے ذریعے، ہوٹل/ٹرانسپورٹ بکنگ حوالہ ویزا سے پہلے درج ہوتا ہے۔ نسک عمرہ ڈائریکٹ بین الاقوامی زائرین کے لیے ہے، لیکن پاکستان آپریٹر-صرف رپورٹس اس سے متصادم ہیں — ہم دونوں سچ بتا رہے ہیں: کسی کو ادائیگی سے پہلے اپنا درست راستہ نسک/وزارت پر تصدیق کریں، اور پرمٹ کے پیسے کبھی نہ دیں۔",
                "عادة عبر مشغّل عمرة معتمد من الوزارة، مع تسجيل مرجع حجز الفندق/النقل قبل إصدار التأشيرة. حجز نسك عمرة المباشر موجود للحجاج الدوليين، لكن تقارير «المشغّل فقط لباكستان» تتعارض معه — نعرض الاثنين بصدق: أكّد مسارك الدقيق على نسك/الوزارة قبل الدفع لأي شخص، ولا تدفع مقابل تصريح أبداً."])}</p>
          <p><strong>{t(["Eligible nationality / GCC resident / US-UK-Schengen visa holder:", "Eligible nationality / GCC resident / US-UK-Schengen visa holder:", "اہل قومیت / جی سی سی رہائشی / امریکی-برطانوی-شینگن ویزا ہولڈر:", "جنسية مؤهلة / مقيم خليجي / حامل تأشيرة أمريكية-بريطانية-شنغن:"])}</strong>{" "}
            {t(["Tourist eVisa route may allow Umrah, then book the free Nusuk Umrah permit. Eligibility depends on passport and residence separately — check the official list; we never promise eligibility.",
                "Tourist eVisa route se Umrah mumkin ho sakta hai, phir free Nusuk Umrah permit book karein. Eligibility passport aur residence dono par alag depend karti hai — official list check karein; hum eligibility ka wada kabhi nahi karte.",
                "سیاحتی ای ویزا راستے سے عمرہ ممکن ہو سکتا ہے، پھر مفت نسک عمرہ پرمٹ بک کریں۔ اہلیت پاسپورٹ اور رہائش دونوں پر الگ منحصر ہے — سرکاری فہرست دیکھیں؛ ہم اہلیت کا وعدہ کبھی نہیں کرتے۔",
                "قد يتيح مسار التأشيرة السياحية الإلكترونية العمرة، ثم احجز تصريح نسك المجاني. الأهلية تعتمد على الجواز والإقامة كلٌّ على حدة — تحقق من القائمة الرسمية؛ لا نعد بالأهلية أبداً."])}</p>
          <p><strong>{t(["Official Umrah visa fee (KSA Visa):", "Official Umrah visa fee (KSA Visa):", "سرکاری عمرہ ویزا فیس (KSA Visa):", "رسوم تأشيرة العمرة الرسمية (KSA Visa):"])}</strong>{" "}
            {t(["US$80 visa fee + US$10.50 visa digital services + US$10.50 insurance digital services = US$101, plus medical insurance priced by the insurer. Single-entry validity/stay 90 days; multiple-entry validity 1 year, stay 90 days. Umrah is available all year except Hajj season (15 Dhul Qa'dah–15 Dhul Hijjah). Anything above this in a package is hotel/transport/service — ask for the break-up in writing.",
                "US$80 visa fee + US$10.50 visa digital services + US$10.50 insurance digital services = US$101, is ke ilawa medical insurance jis ki price insurer tay karta hai. Single-entry validity/stay 90 din; multiple-entry validity 1 saal, stay 90 din. Umrah saal bhar mumkin hai siwaye Hajj season (15 Dhul Qa'dah–15 Dhul Hijjah). Package mein is se zyada rakam hotel/transport/service hai — break-up likh kar mangein.",
                "80 امریکی ڈالر ویزا فیس + 10.50 ڈالر ویزا ڈیجیٹل سروسز + 10.50 ڈالر انشورنس ڈیجیٹل سروسز = 101 ڈالر، اس کے علاوہ طبی انشورنس جس کی قیمت انشورر طے کرتا ہے۔ سنگل انٹری مدت/قیام 90 دن؛ ملٹی پل انٹری مدت 1 سال، قیام 90 دن۔ عمرہ سارا سال ممکن ہے سوائے حج سیزن (15 ذوالقعدہ تا 15 ذوالحجہ)۔ پیکج میں اس سے زیادہ رقم ہوٹل/ٹرانسپورٹ/سروس ہے — تفصیل لکھ کر مانگیں۔",
                "80 دولاراً رسم تأشيرة + 10.50 خدمات رقمية للتأشيرة + 10.50 خدمات رقمية للتأمين = 101 دولار، إضافة إلى تأمين طبي بسعر شركة التأمين. الدخول المفرد صلاحية/إقامة 90 يوماً؛ المتعدد صلاحية سنة وإقامة 90 يوماً. العمرة متاحة طوال العام عدا موسم الحج (15 ذو القعدة–15 ذو الحجة). ما زاد في الباقة فندق/نقل/خدمة — اطلب التفصيل كتابة."])}</p>
          <p><strong>{t(["Permits are FREE:", "Permits FREE hain:", "پرمٹ مفت ہیں:", "التصاريح مجانية:"])}</strong>{" "}
            {t(["Nusuk Umrah and Rawdah permits cost nothing — never pay anyone for a permit. Rawdah advance booking is once per 365 days with a confirmation window before your slot; arrive early with your entry code. Nobody can guarantee you a Rawdah slot.",
                "Nusuk Umrah aur Rawdah permits bilkul free hain — permit ke paisay kisi ko kabhi na dein. Rawdah advance booking 365 din mein ek dafa hoti hai, slot se pehle confirmation window hota hai; entry code ke saath jaldi pohanchain. Koi bhi Rawdah slot ki guarantee nahi de sakta.",
                "نسک عمرہ اور روضہ پرمٹ بالکل مفت ہیں — پرمٹ کے پیسے کسی کو کبھی نہ دیں۔ روضہ ایڈوانس بکنگ 365 دن میں ایک بار ہوتی ہے، سلاٹ سے پہلے تصدیقی ونڈو ہوتی ہے؛ انٹری کوڈ کے ساتھ جلدی پہنچیں۔ کوئی بھی روضہ سلاٹ کی ضمانت نہیں دے سکتا۔",
                "تصاريح نسك للعمرة والروضة مجانية تماماً — لا تدفع لأحد مقابل تصريح. حجز الروضة المسبق مرة كل 365 يوماً مع نافذة تأكيد قبل موعدك؛ احضر مبكراً برمز الدخول. لا أحد يضمن لك موعد روضة."])}</p>
          <p><strong>{t(["Mahram:", "Mahram:", "محرم:", "المحرم:"])}</strong>{" "}
            {t(["Saudi official rules currently allow women to perform Umrah/Hajj without a mahram under stated conditions, while scholarly opinions differ. We state the official position neutrally and give no fatwa — please ask a scholar you trust for your personal situation.",
                "Saudi official rules ke mutabiq khawateen stated conditions mein baghair mahram Umrah/Hajj kar sakti hain, jabke ulama ki raaye mein ikhtilaf hai. Hum official position neutral bata rahe hain, fatwa nahi dete — apni personal surat ke liye apne bharosay ke aalim se poochein.",
                "سعودی سرکاری قواعد کے مطابق خواتین بیان کردہ شرائط میں بغیر محرم عمرہ/حج کر سکتی ہیں، جبکہ علماء کی آراء میں اختلاف ہے۔ ہم سرکاری موقف غیر جانبداری سے بتا رہے ہیں، فتویٰ نہیں دیتے — اپنی ذاتی صورت کے لیے اپنے بھروسے کے عالم سے پوچھیں۔",
                "تسمح القواعد السعودية الرسمية حالياً للنساء بأداء العمرة/الحج دون محرم بشروط مذكورة، بينما تختلف آراء العلماء. نعرض الموقف الرسمي بحياد ولا نفتي — اسأل عالماً تثق به عن حالتك الشخصية."])}</p>
          <p><strong>{t(["Health:", "Sehat:", "صحت:", "الصحة:"])}</strong>{" "}
            {t(["Meningococcal ACYW/ACYWX vaccination at least 10 days before arrival, and a polio dose for arrivals from Pakistan, per Saudi health requirements — verify the current Saudi Ministry of Health edition for your season. Do not plan vaccination at the airport. We cannot give medical clearance; see your doctor, especially with chronic illness or pregnancy.",
                "Meningococcal ACYW/ACYWX vaccination arrival se kam az kam 10 din pehle, aur Pakistan se aanay walon ke liye polio dose, Saudi health requirements ke mutabiq — apne season ki current Saudi Ministry of Health edition verify karein. Airport par vaccination ka plan na banayein. Hum medical clearance nahi de sakte; apne doctor se milein, khaas tor par chronic bemari ya pregnancy mein.",
                "میننگوکوکل ACYW/ACYWX ویکسین آمد سے کم از کم 10 دن پہلے، اور پاکستان سے آنے والوں کے لیے پولیو خوراک، سعودی صحت تقاضوں کے مطابق — اپنے سیزن کا موجودہ سعودی وزارت صحت ایڈیشن تصدیق کریں۔ ایئرپورٹ پر ویکسین کا منصوبہ نہ بنائیں۔ ہم طبی کلیئرنس نہیں دے سکتے؛ اپنے ڈاکٹر سے ملیں، خاص طور پر دائمی بیماری یا حمل میں۔",
                "تطعيم المكورات السحائية ACYW/ACYWX قبل الوصول بعشرة أيام على الأقل، وجرعة شلل أطفال للقادمين من باكستان، وفق المتطلبات الصحية السعودية — تحقق من إصدار وزارة الصحة السعودية الحالي لموسمك. لا تخطط للتطعيم في المطار. لا نمنح تصريحاً طبياً؛ راجع طبيبك، خاصة مع مرض مزمن أو حمل."])}</p>
        </div>
        <div className="mt-4 grid gap-2 sm:grid-cols-2">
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
    note: t([
      "Side-by-side facts only — no ranking, no booking, no guarantee of visa, quota seat or Rawdah slot. Verify cost and dates on the official source, and apply/book/pay yourself only there. We have no link with any ministry, operator, hotel or agent.",
      "Sirf side-by-side facts hain — koi ranking, booking ya visa/quota/Rawdah slot ki guarantee nahi. Cost aur dates official source par verify karein, aur apply/booking/payment sirf wahin khud karein. Kisi ministry, operator, hotel ya agent se hamara koi link nahi.",
      "صرف ساتھ ساتھ حقائق ہیں — کوئی رینکنگ، بکنگ یا ویزا/کوٹہ/روضہ سلاٹ کی ضمانت نہیں۔ لاگت اور تاریخیں سرکاری ماخذ پر تصدیق کریں، اور اپلائی/بکنگ/ادائیگی صرف وہیں خود کریں۔ کسی وزارت، آپریٹر، ہوٹل یا ایجنٹ سے ہمارا کوئی تعلق نہیں۔",
      "حقائق جنباً إلى جنب فقط — لا ترتيب ولا حجز ولا ضمان تأشيرة أو مقعد أو موعد روضة. تحقق من التكلفة والتواريخ في المصدر الرسمي، وقدّم واحجز وادفع بنفسك هناك فقط. لا علاقة لنا بأي وزارة أو مشغّل أو فندق أو وكيل."]),
  };
  const row = (en: string, ur: string, urd: string, ar: string): Quad => [en, ur, urd, ar];
  const options: (CompareItem & { blurb: Quad })[] = [
    {
      id: "hajj-govt-long", title: t(row("Hajj — Government long package (Pakistan)", "Hajj — Government long package (Pakistan)", "حج — سرکاری طویل پیکج (پاکستان)", "الحج — الباقة الحكومية الطويلة (باكستان)")),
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
      id: "hajj-govt-short", title: t(row("Hajj — Government short package (Pakistan)", "Hajj — Government short package (Pakistan)", "حج — سرکاری مختصر پیکج (پاکستان)", "الحج — الباقة الحكومية القصيرة (باكستان)")),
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
      id: "umrah-operator", title: t(row("Umrah — via MoRA-attested operator (Pakistan route)", "Umrah — MoRA-attested operator se (Pakistan route)", "عمرہ — وزارت سے تصدیق شدہ آپریٹر سے (پاکستان راستہ)", "العمرة — عبر مشغّل معتمد من الوزارة (مسار باكستان)")),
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
      id: "umrah-nusuk", title: t(row("Umrah — Nusuk / tourist eVisa route (eligible passports)", "Umrah — Nusuk / tourist eVisa route (eligible passports)", "عمرہ — نسک / سیاحتی ای ویزا راستہ (اہل پاسپورٹ)", "العمرة — مسار نسك / التأشيرة السياحية الإلكترونية (جوازات مؤهلة)")),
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
      id: "hotel-vip", title: t(row("Hotel area — VIP (closest to Haram)", "Hotel area — VIP (Haram ke sab se qareeb)", "ہوٹل علاقہ — VIP (حرم کے سب سے قریب)", "منطقة فندق — VIP (الأقرب للحرم)")),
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
      id: "hotel-simple", title: t(row("Hotel area — Simple / budget", "Hotel area — Simple / budget", "ہوٹل علاقہ — سادہ / بجٹ", "منطقة فندق — بسيطة / اقتصادية")),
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
      <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">
        {t(row("Pick 2–3 options — government long/short, Umrah routes, VIP vs simple hotel areas — and compare cost, deadline, eligibility, language and funding side by side. Guidance only: we never book, submit or collect money/documents.",
               "2–3 options chunein — government long/short, Umrah routes, VIP vs simple hotel areas — aur cost, deadline, eligibility, zuban aur funding side by side compare karein. Sirf guidance hai: hum kabhi booking, submission ya paisa/documents collect nahi karte.",
               "2–3 آپشن چنیں — سرکاری طویل/مختصر، عمرہ راستے، VIP بمقابلہ سادہ ہوٹل علاقے — اور لاگت، آخری تاریخ، اہلیت، زبان اور فنڈنگ ساتھ ساتھ موازنہ کریں۔ صرف رہنمائی ہے: ہم کبھی بکنگ، درخواست یا رقم/دستاویزات جمع نہیں کرتے۔",
               "اختر 2–3 خيارات — الحكومي الطويل/القصير، مسارات العمرة، مناطق VIP مقابل البسيطة — وقارن التكلفة والموعد والأهلية واللغة والتمويل جنباً إلى جنب. إرشاد فقط: لا نحجز ولا نقدّم ولا نجمع مالاً/مستندات أبداً."))}
      </p>
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        {options.map((o) => (
          <article key={o.id} className="rounded-2xl border border-[var(--border)] p-4">
            <h4 className="font-extrabold leading-snug">{o.title}</h4>
            <p className="mt-0.5 text-xs font-semibold text-[var(--dim)]">{o.subtitle}</p>
            <p className="mt-1.5 text-sm leading-relaxed text-[var(--dim)]">{t(o.blurb)}</p>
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
      <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">
        {t(["Information only — we have no hotel partnership or paid ranking, and we never book. You book and pay yourself on Nusuk or a trusted site. Distances are approximate area bands; verify the exact hotel location, slope, shuttle and people-per-room before paying.",
            "Sirf information hai — kisi hotel se hamari partnership ya paid ranking nahi, aur hum booking kabhi nahi karte. Booking aur payment aap khud Nusuk ya trusted site par karein. Distances takreeban area bands hain; pay karne se pehle exact hotel location, charhai, shuttle aur room mein logon ki tadaad verify karein.",
            "صرف معلومات ہے — کسی ہوٹل سے ہماری شراکت یا پیڈ رینکنگ نہیں، اور ہم بکنگ کبھی نہیں کرتے۔ بکنگ اور ادائیگی آپ خود نسک یا قابل بھروسہ سائٹ پر کریں۔ فاصلے تقریبی علاقائی حدود ہیں؛ ادائیگی سے پہلے درست مقام، چڑھائی، شٹل اور کمرے میں افراد کی تعداد تصدیق کریں۔",
            "معلومات فقط — لا شراكة فندقية ولا ترتيب مدفوع، ولا نحجز أبداً. أنت تحجز وتدفع بنفسك عبر نسك أو موقع موثوق. المسافات نطاقات تقريبية؛ تحقق من الموقع الدقيق والانحدار والنقل وعدد الأشخاص بالغرفة قبل الدفع."])}
      </p>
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
        {t(["= rate you type yourself in the calculator. We invent no package prices and we never book or collect money.",
            "= woh rate jo aap khud calculator mein likhtay hain. Hum package prices invent nahi karte aur kabhi booking ya paisa collect nahi karte.",
            "= وہ نرخ جو آپ خود کیلکولیٹر میں لکھتے ہیں۔ ہم پیکج قیمتیں ایجاد نہیں کرتے اور کبھی بکنگ یا رقم جمع نہیں کرتے۔",
            "= السعر الذي تكتبه بنفسك في الحاسبة. لا نخترع أسعار باقات ولا نحجز ولا نجمع مالاً أبداً."])}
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
          <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">
            {t(["Flight, shared accommodation, food, transport, AC maktab, qurbani, training, vaccination, SIM, medical, takaful and 5L Zamzam included. CHANGED (checked 21 Dec 2026): a few refund-vacated seats REOPENED 21 Dec 2026 10:00am PKT and registration is OPEN now (first-come first-served) — see the notice at the top of this page and mora.gov.pk.",
                "Flight, shared accommodation, khana, transport, AC maktab, qurbani, training, vaccination, SIM, medical, takaful aur 5L Zamzam shamil. CHANGED (checked 21 Dec 2026): refund se khali chand seats 21 Dec 2026 subah 10:00 PKT dobara KHUL chuki hain, registration ab OPEN hai (first-come first-served) — is page ke oopar wala notice aur mora.gov.pk dekhein.",
                "پرواز، مشترکہ رہائش، کھانا، ٹرانسپورٹ، اے سی مکتب، قربانی، تربیت، ویکسین، سم، طبی، تکافل اور 5 لیٹر زمزم شامل۔ تبدیل شدہ، تصدیق 21 دسمبر 2026: ریفنڈ سے خالی چند سیٹیں 21 دسمبر 2026 صبح 10:00 دوبارہ کھل چکی ہیں، رجسٹریشن اب کھلی ہے، پہلے آئیے پہلے پائیے — اس صفحے کے اوپر والا اعلان اور mora.gov.pk دیکھیں۔",
                "شامل الطيران والسكن المشترك والطعام والنقل ومكتباً مكيّفاً والأضحية والتدريب والتطعيم وشريحة والرعاية والتكافل و5 لترات زمزم. تغيّر، تحقق 21 ديسمبر 2026: مقاعد قليلة شغرت بالاسترداد أُعيد فتحها 21 ديسمبر 2026 الساعة 10:00 والتسجيل مفتوح الآن، بالأسبقية — راجع الإعلان أعلى هذه الصفحة وmora.gov.pk."])}
          </p>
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
            {t(["Private Hajj — Simple / Standard / VIP", "Private Hajj — Simple / Standard / VIP", "پرائیویٹ حج — سادہ / معیاری / وی آئی پی", "الحج الخاص — بسيط / قياسي / VIP"])} <Badge kind="quote" lang={lang} />
          </h5>
          <p className="mt-1.5 text-sm leading-relaxed">
            {t(["Private prices are operator quotes only, never official. Simple = farther hotel, quad sharing, basic maktab. Standard = walkable hotel, triple sharing. VIP = hotel near Haram, double sharing, better Mina maktab zone, buffet food, private transport, shorter duration. The package must appear inside the Pak Hajj app; confirm with your regional Hajj Directorate and pay only through the official digital system — never directly to an operator (MoRA alert). Type the operator's per-person quote into the calculator to see your family total; check whether qurbani is included.",
                "Private prices sirf operator quotes hain, official kabhi nahi. Simple = door hotel, quad sharing, saada maktab. Standard = paidal hotel, triple sharing. VIP = Haram ke qareeb hotel, double sharing, Mina mein behtar maktab zone, buffet khana, private transport, kam duration. Package Pak Hajj app ke andar nazar aana chahiye; apni regional Hajj Directorate se confirm karein aur payment sirf official digital system se karein — operator ko direct kabhi nahi (MoRA alert). Operator ka per-person quote calculator mein likhein taake family total nazar aye; check karein qurbani shamil hai ya nahi.",
                "پرائیویٹ قیمتیں صرف آپریٹر کوٹس ہیں، سرکاری کبھی نہیں۔ سادہ = دور ہوٹل، کواڈ شیئرنگ، سادہ مکتب۔ معیاری = پیدل ہوٹل، ٹرپل شیئرنگ۔ وی آئی پی = حرم کے قریب ہوٹل، ڈبل شیئرنگ، منیٰ میں بہتر مکتب زون، بوفے کھانا، پرائیویٹ ٹرانسپورٹ، کم مدت۔ پیکج پاک حج ایپ میں نظر آنا چاہیے؛ اپنے علاقائی حج ڈائریکٹوریٹ سے تصدیق کریں اور ادائیگی صرف سرکاری ڈیجیٹل نظام سے کریں — آپریٹر کو براہ راست کبھی نہیں (وزارت کا انتباہ)۔ آپریٹر کا فی فرد کوٹ کیلکولیٹر میں لکھیں تاکہ خاندانی کل نظر آئے؛ چیک کریں قربانی شامل ہے یا نہیں۔",
                "الأسعار الخاصة عروض مشغّلين فقط، ليست رسمية أبداً. البسيط = فندق أبعد، مشاركة رباعية، مكتب بسيط. القياسي = فندق يُمشى إليه، مشاركة ثلاثية. VIP = فندق قرب الحرم، مشاركة مزدوجة، منطقة مكتب أفضل في منى، بوفيه، نقل خاص، مدة أقصر. يجب أن تظهر الباقة داخل تطبيق Pak Hajj؛ أكّد مع مديرية الحج الإقليمية وادفع فقط عبر النظام الرقمي الرسمي — لا للمشغّل مباشرة أبداً (تنبيه الوزارة). اكتب عرض المشغّل للشخص في الحاسبة لترى إجمالي عائلتك؛ وتحقق هل الأضحية مشمولة."])}
          </p>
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

/* ---------------- Family expense calculator ---------------- */
function CostCalculator({ lang, currency, locale }: { lang: Lang; currency: string; locale: string }) {
  const t = (q: Quad) => pick(lang, q);
  const [journey, setJourney] = useState<"umrah" | "hajj-govt" | "hajj-private">("umrah");
  const [tier, setTier] = useState<"simple" | "standard" | "vip">("standard");
  const [govtPkg, setGovtPkg] = useState<"long" | "short">("long");
  const [adults, setAdults] = useState(2);
  const [childrenAges, setChildrenAges] = useState<string[]>([]);
  const [sharing, setSharing] = useState(3);
  const [hotelMode, setHotelMode] = useState<"share" | "room">("share");
  const [childBed, setChildBed] = useState(false);
  const [nightsM, setNightsM] = useState("7");
  const [nightsD, setNightsD] = useState("5");
  const [hotelM, setHotelM] = useState("");
  const [hotelD, setHotelD] = useState("");
  const [flight, setFlight] = useState("");
  const [infantPct, setInfantPct] = useState("10");
  const [childPct, setChildPct] = useState("75");
  const [transport, setTransport] = useState("");
  const [foodDay, setFoodDay] = useState("");
  const [childFoodPct, setChildFoodPct] = useState("50");
  const [insurance, setInsurance] = useState("");
  const [usdRate, setUsdRate] = useState("");
  const [privateQuote, setPrivateQuote] = useState("");
  const [qurbani, setQurbani] = useState("");
  const [qurbaniIncluded, setQurbaniIncluded] = useState(true);
  const [other, setOther] = useState("");
  const [quote, setQuote] = useState("");
  const num = (s: string) => Number(s.replace(/[^0-9.]/g, "")) || 0;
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
  const hotelPerNight = (rate: number) => hotelMode === "room" ? rate * rooms : (rate / sharing) * beds;
  const money = (v: number) => fmtMoney(v, currency, locale);

  const rows: { label: string; kind: "official" | "estimate" | "quote"; value: number; show: boolean }[] = journey === "umrah" ? [
    { label: t([`Official Umrah visa US$101 × ${travellers} traveller(s) (insurance extra)`, `Official Umrah visa US$101 × ${travellers} traveller (insurance alag)`, `سرکاری عمرہ ویزا 101 ڈالر × ${travellers} مسافر (انشورنس الگ)`, `تأشيرة العمرة الرسمية 101 دولار × ${travellers} مسافر (التأمين إضافي)`]), kind: "official", value: 101 * num(usdRate) * travellers, show: true },
    { label: t([`Medical insurance × ${travellers} (your entered price)`, `Medical insurance × ${travellers} (aap ki likhi price)`, `طبی انشورنس × ${travellers} (آپ کی درج قیمت)`, `التأمين الطبي × ${travellers} (السعر الذي أدخلته)`]), kind: "quote", value: num(insurance) * travellers, show: true },
    { label: t([`Flights — ${adults + teens} adult, ${kids} child (${childPct || 0}%), ${infants} infant (${infantPct || 0}%)`, `Flights — ${adults + teens} adult, ${kids} bacha (${childPct || 0}%), ${infants} infant (${infantPct || 0}%)`, `پروازیں — ${adults + teens} بالغ، ${kids} بچہ (${childPct || 0}٪)، ${infants} انفنٹ (${infantPct || 0}٪)`, `الطيران — ${adults + teens} بالغ، ${kids} طفل (${childPct || 0}٪)، ${infants} رضيع (${infantPct || 0}٪)`]), kind: "estimate", value: num(flight) * ((adults + teens) + kids * num(childPct) / 100 + infants * num(infantPct) / 100), show: true },
    { label: t([`Hotel Makkah ${num(nightsM)} night(s), ${hotelMode === "room" ? `${rooms} room(s)` : `${beds} bed share(s) of ${sharing}`}`, `Hotel Makkah ${num(nightsM)} raat, ${hotelMode === "room" ? `${rooms} room` : `${sharing} mein ${beds} bed share`}`, `ہوٹل مکہ ${num(nightsM)} رات، ${hotelMode === "room" ? `${rooms} کمرے` : `${sharing} میں ${beds} بستر حصے`}`, `فندق مكة ${num(nightsM)} ليلة، ${hotelMode === "room" ? `${rooms} غرفة` : `${beds} حصة سرير من ${sharing}`}`]), kind: "quote", value: hotelPerNight(num(hotelM)) * num(nightsM), show: true },
    { label: t([`Hotel Madinah ${num(nightsD)} night(s), ${hotelMode === "room" ? `${rooms} room(s)` : `${beds} bed share(s) of ${sharing}`}`, `Hotel Madinah ${num(nightsD)} raat, ${hotelMode === "room" ? `${rooms} room` : `${sharing} mein ${beds} bed share`}`, `ہوٹل مدینہ ${num(nightsD)} رات، ${hotelMode === "room" ? `${rooms} کمرے` : `${sharing} میں ${beds} بستر حصے`}`, `فندق المدينة ${num(nightsD)} ليلة، ${hotelMode === "room" ? `${rooms} غرفة` : `${beds} حصة سرير من ${sharing}`}`]), kind: "quote", value: hotelPerNight(num(hotelD)) * num(nightsD), show: true },
    { label: t([`Transport × ${adults + teens + kids} seat(s) (infant on lap = no seat)`, `Transport × ${adults + teens + kids} seat (infant godi mein = seat nahi)`, `ٹرانسپورٹ × ${adults + teens + kids} نشست (انفنٹ گود میں = نشست نہیں)`, `النقل × ${adults + teens + kids} مقعد (الرضيع على الحضن = بلا مقعد)`]), kind: "quote", value: num(transport) * (adults + teens + kids), show: true },
    { label: t([`Food ${nights} day(s) — adults full, children ${childFoodPct || 0}%, infant 0`, `Khana ${nights} din — adult poora, bachay ${childFoodPct || 0}%, infant 0`, `کھانا ${nights} دن — بالغ پورا، بچے ${childFoodPct || 0}٪، انفنٹ 0`, `الطعام ${nights} يوم — البالغ كامل، الأطفال ${childFoodPct || 0}٪، الرضيع 0`]), kind: "estimate", value: num(foodDay) * nights * ((adults + teens) + kids * num(childFoodPct) / 100), show: true },
    { label: t([`Other / shopping / Ziyarat × ${travellers}`, `Deegar / shopping / Ziyarat × ${travellers}`, `دیگر / خریداری / زیارت × ${travellers}`, `أخرى / تسوق / زيارات × ${travellers}`]), kind: "estimate", value: num(other) * travellers, show: num(other) > 0 },
  ] : journey === "hajj-govt" ? [
    { label: t([`Government Hajj ${govtPkg === "long" ? "long (38–42 days)" : "short (20–25 days)"} × ${eligibleHajj} person(s) aged 12+`, `Government Hajj ${govtPkg === "long" ? "long (38–42 din)" : "short (20–25 din)"} × ${eligibleHajj} banday (12+)`, `سرکاری حج ${govtPkg === "long" ? "طویل (38–42 دن)" : "مختصر (20–25 دن)"} × ${eligibleHajj} افراد (12+)`, `الحج الحكومي ${govtPkg === "long" ? "الطويل (38–42 يوماً)" : "القصير (20–25 يوماً)"} × ${eligibleHajj} شخص (12+)`]), kind: "official", value: (govtPkg === "long" ? 1200000 : 1300000) * eligibleHajj, show: true },
    { label: t([`Other / shopping × ${eligibleHajj}`, `Deegar / shopping × ${eligibleHajj}`, `دیگر / خریداری × ${eligibleHajj}`, `أخرى / تسوق × ${eligibleHajj}`]), kind: "estimate", value: num(other) * eligibleHajj, show: num(other) > 0 },
  ] : [
    { label: t([`Private Hajj operator quote × ${eligibleHajj} person(s) aged 12+`, `Private Hajj operator quote × ${eligibleHajj} banday (12+)`, `پرائیویٹ حج آپریٹر کوٹ × ${eligibleHajj} افراد (12+)`, `عرض مشغّل الحج الخاص × ${eligibleHajj} شخص (12+)`]), kind: "quote", value: num(privateQuote) * eligibleHajj, show: true },
    { label: t([`Qurbani × ${eligibleHajj} (not included in quote)`, `Qurbani × ${eligibleHajj} (quote mein shamil nahi)`, `قربانی × ${eligibleHajj} (کوٹ میں شامل نہیں)`, `الأضحية × ${eligibleHajj} (غير مشمولة في العرض)`]), kind: "quote", value: qurbaniIncluded ? 0 : num(qurbani) * eligibleHajj, show: !qurbaniIncluded },
    { label: t([`Other / shopping × ${eligibleHajj}`, `Deegar / shopping × ${eligibleHajj}`, `دیگر / خریداری × ${eligibleHajj}`, `أخرى / تسوق × ${eligibleHajj}`]), kind: "estimate", value: num(other) * eligibleHajj, show: num(other) > 0 },
  ];
  const visible = rows.filter((r) => r.show);
  const total = visible.reduce((s, r) => s + r.value, 0);
  const perTraveller = travellers > 0 ? total / (journey === "umrah" ? travellers : Math.max(1, eligibleHajj)) : 0;
  const extra = num(quote) > 0 ? Math.max(0, num(quote) - total) : 0;
  const tierNote: Record<string, Quad> = {
    simple: ["Far hotel / shuttle, quad sharing, basic food — cheapest.", "Door hotel / shuttle, quad sharing, saada khana — sab se sasta.", "دور ہوٹل / شٹل، کواڈ شیئرنگ، سادہ کھانا — سب سے سستا۔", "فندق بعيد / نقل ترددي، مشاركة رباعية، طعام بسيط — الأرخص."],
    standard: ["Walkable hotel, triple sharing, set meals — middle.", "Paidal hotel, triple sharing, set khana — darmiyana.", "پیدل ہوٹل، ٹرپل شیئرنگ، مقررہ کھانا — درمیانہ۔", "فندق يُمشى إليه، مشاركة ثلاثية، وجبات محددة — متوسط."],
    vip: ["Expensive hotel near Haram, double sharing, buffet, private transport.", "Haram ke qareeb mehenga hotel, double sharing, buffet, private transport.", "حرم کے قریب مہنگا ہوٹل، ڈبل شیئرنگ، بوفے، پرائیویٹ ٹرانسپورٹ۔", "فندق مرتفع قرب الحرم، مشاركة مزدوجة، بوفيه، نقل خاص."],
  };
  const pickTier = (x: "simple" | "standard" | "vip") => {
    setTier(x);
    setSharing(x === "simple" ? 4 : x === "standard" ? 3 : 2);
  };
  const field = (label: string, value: string, set: (v: string) => void, ph = "0") => (
    <label className="block">
      <span className="mb-1.5 block text-sm font-semibold">{label}</span>
      <input aria-label={label} inputMode="numeric" className={inputCls} value={value} onChange={(e) => set(e.target.value)} placeholder={ph} />
    </label>
  );
  const seg = <T extends string>(label: string, value: T, options: { id: T; label: string }[], set: (v: T) => void) => (
    <div>
      <span className="mb-1.5 block text-sm font-semibold">{label}</span>
      <div className="flex flex-wrap gap-1.5" role="group" aria-label={label}>
        {options.map((o) => (
          <button key={o.id} type="button" aria-pressed={value === o.id} aria-label={`${label}: ${o.label}`} onClick={() => set(o.id)}
            className={`min-h-11 rounded-xl px-3.5 py-2.5 text-sm font-extrabold ${value === o.id ? "bg-[#0b3d2e] text-white" : "border border-[var(--border)]"}`}>
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
  return (
    <section id="hajj-calculator" className={`${card} scroll-mt-[132px] lg:scroll-mt-[76px]`}>
      <h3 className="flex items-center gap-2 text-xl font-extrabold">
        <Calculator className="text-[var(--gold)]" aria-hidden />
        {t(["Family expense calculator — how many people, how much", "Family expense calculator — kitnay banday, kitna kharcha", "خاندانی اخراجات کیلکولیٹر — کتنے افراد، کتنا خرچ", "حاسبة مصاريف العائلة — كم شخصاً، كم التكلفة"])}
      </h3>
      <p className="mt-1.5 text-sm leading-relaxed text-[var(--dim)]">
        {t([`Choose journey and package, add adults and each child's age, then type the rates from quotes you received (hotel per room per night, flight, food). Amounts in ${currency}${journey === "hajj-govt" ? " — government Hajj price is official PKR" : ""}. Nothing you type is saved or sent. We never book or collect money — you book and pay yourself only on official sites.`,
            `Journey aur package chunein, adults aur har bachay ki age jorein, phir jo quotes milay hain un ke rates likhein (hotel per room per night, flight, khana). Rakam ${currency} mein hai${journey === "hajj-govt" ? " — government Hajj price official PKR hai" : ""}. Jo likhtay hain woh save ya send nahi hota. Hum kabhi booking ya paisa collect nahi karte — booking aur payment aap khud sirf official sites par karein.`,
            `سفر اور پیکج چنیں، بالغ اور ہر بچے کی عمر جوڑیں، پھر جو کوٹس ملے ہیں ان کے نرخ لکھیں (ہوٹل فی کمرہ فی رات، پرواز، کھانا)۔ رقم ${currency} میں ہے${journey === "hajj-govt" ? " — سرکاری حج قیمت سرکاری PKR ہے" : ""}۔ جو لکھتے ہیں وہ محفوظ یا بھیجا نہیں جاتا۔ ہم کبھی بکنگ یا رقم جمع نہیں کرتے — بکنگ اور ادائیگی آپ خود صرف سرکاری سائٹس پر کریں۔`,
            `اختر الرحلة والباقة، أضف البالغين وعمر كل طفل، ثم اكتب الأسعار من العروض التي تلقيتها (الفندق للغرفة لليلة، الطيران، الطعام). المبالغ بـ${currency}${journey === "hajj-govt" ? " — سعر الحج الحكومي PKR رسمي" : ""}. ما تكتبه لا يُحفظ ولا يُرسل. لا نحجز ولا نجمع مالاً أبداً — أنت تحجز وتدفع بنفسك في المواقع الرسمية فقط.`])}
      </p>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        {seg(t(["Journey", "Journey", "سفر", "الرحلة"]), journey, [
          { id: "umrah", label: "Umrah" },
          { id: "hajj-govt", label: t(["Hajj Government", "Hajj Government", "حج سرکاری", "الحج الحكومي"]) },
          { id: "hajj-private", label: t(["Hajj Private", "Hajj Private", "حج پرائیویٹ", "الحج الخاص"]) },
        ], setJourney)}
        {seg(t(["Package type", "Package type", "پیکج قسم", "نوع الباقة"]), tier, [
          { id: "simple", label: t(["Simple", "Simple", "سادہ", "بسيط"]) },
          { id: "standard", label: t(["Standard", "Standard", "معیاری", "قياسي"]) },
          { id: "vip", label: "VIP" },
        ], pickTier)}
      </div>
      <p className="mt-2 text-sm font-semibold text-[var(--teal)]">{t(tierNote[tier]!)}</p>

      {journey === "umrah" && (
        <div className="mt-4">
          <span className="mb-1.5 block text-sm font-semibold">{t(["Umrah duration", "Umrah duration", "عمرہ مدت", "مدة العمرة"])}</span>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label={t(["Umrah duration", "Umrah duration", "عمرہ مدت", "مدة العمرة"])}>
            {([[7, 4, 3], [12, 7, 5], [15, 8, 7], [21, 12, 9]] as const).map(([totalN, m, d]) => (
              <button key={totalN} type="button" aria-pressed={nights === totalN}
                aria-label={`${totalN} nights: ${m} Makkah, ${d} Madinah`}
                onClick={() => { setNightsM(String(m)); setNightsD(String(d)); }}
                className={`min-h-11 rounded-xl px-3.5 py-2.5 text-sm font-extrabold ${nights === totalN ? "bg-[#0b3d2e] text-white" : "border border-[var(--border)]"}`}>
                {totalN} {t(["nights", "raatein", "راتیں", "ليلة"])} ({m}+{d})
              </button>
            ))}
          </div>
        </div>
      )}
      {journey === "hajj-govt" && (
        <div className="mt-4">
          {seg(t(["Government package", "Government package", "سرکاری پیکج", "الباقة الحكومية"]), govtPkg, [
            { id: "long", label: t(["Long 38–42 days", "Long 38–42 din", "طویل 38–42 دن", "الطويل 38–42 يوماً"]) },
            { id: "short", label: t(["Short 20–25 days", "Short 20–25 din", "مختصر 20–25 دن", "القصير 20–25 يوماً"]) },
          ], setGovtPkg)}
        </div>
      )}

      {/* People */}
      <div className="mt-5 rounded-2xl border border-[var(--border)] p-4">
        <h4 className="flex items-center gap-2 font-extrabold">
          <Users size={18} className="text-[var(--gold)]" aria-hidden />
          {t(["How many people?", "Kitnay banday hain?", "کتنے افراد ہیں؟", "كم شخصاً؟"])}
        </h4>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <span className="text-sm font-semibold">{t(["Adults (18+)", "Adults (18+)", "بالغ (18+)", "البالغون (18+)"])}</span>
          <div className="flex items-center gap-2">
            <button type="button" aria-label={t(["One adult less", "Ek adult kam", "ایک بالغ کم", "بالغ أقل"])} onClick={() => setAdults(Math.max(1, adults - 1))}
              className="flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--border)] font-extrabold"><Minus size={18} aria-hidden /></button>
            <span aria-live="polite" className="min-w-10 text-center text-xl font-extrabold">{adults}</span>
            <button type="button" aria-label={t(["One adult more", "Ek adult zyada", "ایک بالغ زیادہ", "بالغ أكثر"])} onClick={() => setAdults(Math.min(20, adults + 1))}
              className="flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--border)] font-extrabold"><Plus size={18} aria-hidden /></button>
          </div>
          <button type="button" onClick={() => setChildrenAges([...childrenAges, "4"])}
            className="flex min-h-11 items-center gap-1.5 rounded-xl bg-[#0b3d2e] px-3.5 py-2.5 text-sm font-extrabold text-white">
            <Baby size={17} aria-hidden /> {t(["Add a child", "Bacha jorein", "بچہ جوڑیں", "أضف طفلاً"])}
          </button>
        </div>
        {childrenAges.map((age, i) => {
          const a = ages[i] ?? 0;
          const band = a < 2
            ? t(["Infant — lap flight, shares bed, full visa fee", "Infant — godi flight, bed share, poori visa fee", "انفنٹ — گود پرواز، بستر شریک، مکمل ویزا فیس", "رضيع — طيران على الحضن، يشارك السرير، رسم تأشيرة كامل"])
            : a < 12
              ? t(["Child — own seat, full visa fee, Nusuk permit if over 5", "Bacha — apni seat, poori visa fee, 5 se bara ho to Nusuk permit", "بچہ — اپنی نشست، مکمل ویزا فیس، 5 سے بڑا ہو تو نسک پرمٹ", "طفل — مقعد خاص، رسم تأشيرة كامل، تصريح نسك إن فوق 5"])
              : t(["Counts as adult for price; Hajj allowed 12+", "Price mein adult count; Hajj 12+ allowed", "قیمت میں بالغ شمار؛ حج 12+ اجازت", "يُحسب بالغاً في السعر؛ الحج مسموح 12+"]);
          return (
            <div key={i} className="mt-2.5 flex flex-wrap items-center gap-2.5 rounded-xl bg-[var(--surface2)] p-3">
              <label className="flex items-center gap-2 text-sm font-semibold">
                {t([`Child ${i + 1} age (years)`, `Bacha ${i + 1} age (saal)`, `بچہ ${i + 1} عمر (سال)`, `عمر الطفل ${i + 1} (سنوات)`])}
                <input aria-label={`Child ${i + 1} age in years`} inputMode="numeric" value={age}
                  onChange={(e) => setChildrenAges(childrenAges.map((x, j) => j === i ? e.target.value : x))}
                  className="w-20 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5 text-base outline-none focus:border-[#a67c1f]" />
              </label>
              <span className="flex-1 text-sm text-[var(--dim)]">{band}</span>
              <button type="button" aria-label={`Remove child ${i + 1}`}
                onClick={() => setChildrenAges(childrenAges.filter((_, j) => j !== i))}
                className="flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--border)]"><X size={17} aria-hidden /></button>
            </div>
          );
        })}
        {journey !== "umrah" && under12 > 0 && (
          <p role="alert" className="mt-3 flex items-start gap-2 rounded-xl bg-[#b3261e]/10 p-3.5 text-sm font-semibold text-[var(--red)]">
            <AlertTriangle size={18} className="mt-0.5 shrink-0" aria-hidden />
            <span>{t([`${under12} child(ren) under 12 cannot go for Hajj under the under-12 rule, so they are NOT counted in the Hajj total below. Umrah has no such minimum age. Re-check your Hajj year's rule on mora.gov.pk.`,
                        `${under12} bacha/bachay 12 se chotay hain — under-12 rule ke tehat Hajj par nahi ja saktay, is liye neeche Hajj total mein shamil NAHI hain. Umrah mein aisi minimum age nahi hai. Apne Hajj saal ka rule mora.gov.pk par dobara check karein.`,
                        `${under12} بچہ/بچے 12 سے چھوٹے ہیں — 12 سے کم قاعدے کے تحت حج پر نہیں جا سکتے، اس لیے نیچے حج کل میں شامل نہیں ہیں۔ عمرہ میں ایسی کم از کم عمر نہیں ہے۔ اپنے حج سال کا قاعدہ mora.gov.pk پر دوبارہ چیک کریں۔`,
                        `${under12} طفل دون 12 لا يمكنه الذهاب للحج وفق قاعدة دون 12، لذا لا يُحسب في إجمالي الحج أدناه. العمرة بلا حد أدنى كهذا. أعد التحقق من قاعدة سنة حجك على mora.gov.pk.`])}</span>
          </p>
        )}
      </div>

      {/* Rates */}
      {journey === "umrah" && (
        <>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {seg(t(["Room sharing", "Room sharing", "کمرہ شیئرنگ", "مشاركة الغرفة"]), String(sharing) as "2" | "3" | "4", [
              { id: "2", label: t(["Double (2)", "Double (2)", "ڈبل (2)", "مزدوجة (2)"]) },
              { id: "3", label: t(["Triple (3)", "Triple (3)", "ٹرپل (3)", "ثلاثية (3)"]) },
              { id: "4", label: t(["Quad (4)", "Quad (4)", "کواڈ (4)", "رباعية (4)"]) },
            ], (v) => setSharing(Number(v)))}
            {seg(t(["Hotel payment", "Hotel payment", "ہوٹل ادائیگی", "دفع الفندق"]), hotelMode, [
              { id: "share", label: t(["Per bed share (package)", "Per bed share (package)", "فی بستر حصہ (پیکج)", "حصة سرير (باقة)"]) },
              { id: "room", label: t(["Whole room(s) (family)", "Poora room (family)", "پورا کمرہ (خاندان)", "غرفة كاملة (عائلة)"]) },
            ], setHotelMode)}
          </div>
          <label className="mt-3 flex cursor-pointer items-start gap-3 rounded-2xl border border-[var(--border)] p-3.5">
            <input type="checkbox" checked={childBed} onChange={(e) => setChildBed(e.target.checked)}
              aria-label={t(["Child 2-11 needs own hotel bed", "Bacha 2-11 ko apna hotel bed chahiye", "بچہ 2-11 کو اپنا ہوٹل بستر چاہیے", "الطفل 2-11 يحتاج سرير فندق خاص"])}
              className="mt-1 h-5 w-5 shrink-0 accent-[#0b3d2e]" />
            <span className="text-sm font-semibold">
              {t(["Child (2–11) needs own hotel bed. Untick if the child shares parents' bed — confirm with hotel/operator in writing.",
                  "Bacha (2–11) ko apna hotel bed chahiye. Agar bacha walidain ke bed par sota hai to untick karein — hotel/operator se likh kar confirm karein.",
                  "بچہ (2–11) کو اپنا ہوٹل بستر چاہیے۔ اگر بچہ والدین کے بستر پر سوتا ہے تو نشان ہٹائیں — ہوٹل/آپریٹر سے لکھ کر تصدیق کریں۔",
                  "الطفل (2–11) يحتاج سرير فندق خاصاً. ألغِ التحديد إن شارك سرير الوالدين — أكّد مع الفندق/المشغّل كتابة."])}
            </span>
          </label>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {field(t(["Nights in Makkah", "Makkah mein raatein", "مکہ میں راتیں", "ليالي مكة"]), nightsM, setNightsM, "7")}
            {field(t(["Nights in Madinah", "Madinah mein raatein", "مدینہ میں راتیں", "ليالي المدينة"]), nightsD, setNightsD, "5")}
            {field(t([`Makkah hotel per room/night (${currency})`, `Makkah hotel per room/night (${currency})`, `مکہ ہوٹل فی کمرہ/رات (${currency})`, `فندق مكة للغرفة/ليلة (${currency})`]), hotelM, setHotelM)}
            {field(t([`Madinah hotel per room/night (${currency})`, `Madinah hotel per room/night (${currency})`, `مدینہ ہوٹل فی کمرہ/رات (${currency})`, `فندق المدينة للغرفة/ليلة (${currency})`]), hotelD, setHotelD)}
            {field(t([`Adult flight return (${currency})`, `Adult flight return (${currency})`, `بالغ واپسی پرواز (${currency})`, `طيران بالغ ذهاب وعودة (${currency})`]), flight, setFlight)}
            {field(t(["Child flight % of adult (estimate)", "Bacha flight adult ka % (estimate)", "بچہ پرواز بالغ کا ٪ (تخمینہ)", "طيران الطفل ٪ من البالغ (تقدير)"]), childPct, setChildPct, "75")}
            {field(t(["Infant flight % of adult (estimate)", "Infant flight adult ka % (estimate)", "انفنٹ پرواز بالغ کا ٪ (تخمینہ)", "طيران الرضيع ٪ من البالغ (تقدير)"]), infantPct, setInfantPct, "10")}
            {field(t([`Transport per seat (${currency})`, `Transport per seat (${currency})`, `ٹرانسپورٹ فی نشست (${currency})`, `النقل للمقعد (${currency})`]), transport, setTransport)}
            {field(t([`Food per adult/day (${currency})`, `Khana per adult/day (${currency})`, `کھانا فی بالغ/دن (${currency})`, `الطعام للبالغ/يوم (${currency})`]), foodDay, setFoodDay)}
            {field(t(["Child food % of adult (estimate)", "Bacha khana adult ka % (estimate)", "بچہ کھانا بالغ کا ٪ (تخمینہ)", "طعام الطفل ٪ من البالغ (تقدير)"]), childFoodPct, setChildFoodPct, "50")}
            {field(t([`Insurance per person (${currency})`, `Insurance per person (${currency})`, `انشورنس فی فرد (${currency})`, `التأمين للشخص (${currency})`]), insurance, setInsurance)}
            {field(t([`US$1 = ${currency} (your bank rate)`, `US$1 = ${currency} (aap ka bank rate)`, `1 امریکی ڈالر = ${currency} (آپ کا بینک نرخ)`, `1 دولار = ${currency} (سعر بنكك)`]), usdRate, setUsdRate)}
          </div>
        </>
      )}
      {journey === "hajj-private" && (
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {field(t([`Operator quote per person (${currency})`, `Operator quote per person (${currency})`, `آپریٹر کوٹ فی فرد (${currency})`, `عرض المشغّل للشخص (${currency})`]), privateQuote, setPrivateQuote)}
          {!qurbaniIncluded && field(t([`Qurbani per person (${currency})`, `Qurbani per person (${currency})`, `قربانی فی فرد (${currency})`, `الأضحية للشخص (${currency})`]), qurbani, setQurbani)}
          <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-[var(--border)] p-3.5">
            <input type="checkbox" checked={qurbaniIncluded} onChange={(e) => setQurbaniIncluded(e.target.checked)}
              aria-label={t(["Qurbani included in operator quote", "Qurbani operator quote mein shamil hai", "قربانی آپریٹر کوٹ میں شامل ہے", "الأضحية مشمولة في عرض المشغّل"])}
              className="mt-1 h-5 w-5 shrink-0 accent-[#0b3d2e]" />
            <span className="text-sm font-semibold">{t(["Qurbani is included in the operator quote", "Qurbani operator quote mein shamil hai", "قربانی آپریٹر کوٹ میں شامل ہے", "الأضحية مشمولة في عرض المشغّل"])}</span>
          </label>
        </div>
      )}
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        {field(t([`Other / shopping per person (${currency}, optional)`, `Deegar / shopping per person (${currency}, optional)`, `دیگر / خریداری فی فرد (${currency}، اختیاری)`, `أخرى / تسوق للشخص (${currency}، اختياري)`]), other, setOther)}
        {field(t([`Full package quote to compare (${currency}, optional)`, `Compare ke liye poora package quote (${currency}, optional)`, `موازنہ کے لیے مکمل پیکج کوٹ (${currency}، اختیاری)`, `عرض باقة كامل للمقارنة (${currency}، اختياري)`]), quote, setQuote)}
      </div>

      {/* Result */}
      <ul className="mt-5 space-y-1.5 text-sm" aria-label={t(["Expense break-up", "Expense break-up", "اخراجات کی تفصیل", "تفصيل المصاريف"])}>
        {visible.map((r) => (
          <li key={r.label} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[var(--surface2)] px-3.5 py-2.5">
            <span className="flex flex-wrap items-center gap-2">{r.label} <Badge kind={r.kind} lang={lang} /></span>
            <strong>{journey === "hajj-govt" && r.kind === "official" ? fmtMoney(r.value, "PKR", locale) : money(r.value)}</strong>
          </li>
        ))}
        <li className="rounded-2xl bg-[#0b3d2e] px-4 py-4 text-white">
          <span className="flex flex-wrap items-baseline justify-between gap-2">
            <strong className="text-base">
              {journey === "umrah"
                ? t([`Total for ${travellers} traveller(s) — ${adults} adult(s)${ages.length ? ` + ${ages.length} child(ren)` : ""}`, `Kul ${travellers} traveller ke liye — ${adults} adult${ages.length ? ` + ${ages.length} bachay` : ""}`, `کل ${travellers} مسافروں کے لیے — ${adults} بالغ${ages.length ? ` + ${ages.length} بچے` : ""}`, `الإجمالي لـ${travellers} مسافر — ${adults} بالغ${ages.length ? ` + ${ages.length} طفل` : ""}`])
                : t([`Total for ${eligibleHajj} Hajj pilgrim(s) aged 12+`, `Kul ${eligibleHajj} Hajj pilgrim (12+) ke liye`, `کل ${eligibleHajj} حجاج (12+) کے لیے`, `الإجمالي لـ${eligibleHajj} حاج (12+)`])}
            </strong>
            <strong className="text-2xl">{journey === "hajj-govt" ? fmtMoney(total, "PKR", locale) : money(total)}</strong>
          </span>
          <span className="mt-1 block text-sm text-white/85">
            {t(["Average per person: ", "Per person average: ", "فی فرد اوسط: ", "المتوسط للشخص: "])}
            <strong>{journey === "hajj-govt" ? fmtMoney(perTraveller, "PKR", locale) : money(perTraveller)}</strong>
            {journey === "umrah" && ages.length > 0 && t([" (children cost less on flight/food, but visa is full — so average is lower than adult cost)", " (bachon ka flight/khana kam hai, lekin visa poora hai — is liye average adult cost se kam hai)", " (بچوں کی پرواز/کھانا کم ہے، لیکن ویزا مکمل ہے — اس لیے اوسط بالغ لاگت سے کم ہے)", " (طيران/طعام الأطفال أقل، لكن التأشيرة كاملة — لذا المتوسط أقل من تكلفة البالغ)"])}
          </span>
          {total === 0 && (
            <span className="mt-1 block text-sm font-semibold text-[#d9b45c]">
              {t(["Type your quoted rates above and the total will appear here.", "Oopar apne quoted rates likhein, total yahan nazar aye ga.", "اوپر اپنے کوٹ نرخ لکھیں، کل یہاں نظر آئے گا۔", "اكتب أسعار عروضك أعلاه وسيظهر الإجمالي هنا."])}
            </span>
          )}
        </li>
        {num(quote) > 0 && (
          <li className="flex flex-wrap justify-between gap-2 rounded-xl bg-[#b3261e]/5 px-3.5 py-3">
            <span>{t(["Package quote above your calculated total (service/margin — ask break-up in writing)", "Package quote aap ke calculated total se oopar (service/margin — break-up likh kar mangein)", "پیکج کوٹ آپ کے حسابی کل سے اوپر (سروس/منافع — تفصیل لکھ کر مانگیں)", "عرض الباقة فوق إجماليك المحسوب (خدمة/هامش — اطلب التفصيل كتابة)"])}</span>
            <strong>{money(extra)}</strong>
          </li>
        )}
      </ul>
      <p className="mt-3 text-sm leading-relaxed text-[var(--dim)]">
        {t(["Before paying anyone: get hotel names, exact distance/walking minutes, room sharing, food, transport and qurbani (Hajj) in writing; verify Hajj packages inside the Pak Hajj app and Umrah route on Nusuk/MoRA; pay only through official systems. Anyone charging for a Nusuk permit or selling a “guaranteed Hajj 2027 seat” is a scam red flag.",
            "Kisi ko pay karne se pehle: hotel naam, exact doori/paidal minutes, room sharing, khana, transport aur qurbani (Hajj) likh kar lein; Hajj packages Pak Hajj app mein aur Umrah route Nusuk/MoRA par verify karein; payment sirf official systems se karein. Nusuk permit ke paisay mangne wala ya “guaranteed Hajj 2027 seat” bechne wala scam red flag hai.",
            "کسی کو ادائیگی سے پہلے: ہوٹل نام، درست فاصلہ/پیدل منٹ، کمرہ شیئرنگ، کھانا، ٹرانسپورٹ اور قربانی (حج) لکھ کر لیں؛ حج پیکجز پاک حج ایپ میں اور عمرہ راستہ نسک/وزارت پر تصدیق کریں؛ ادائیگی صرف سرکاری نظاموں سے کریں۔ نسک پرمٹ کے پیسے مانگنے والا یا ”گارنٹی شدہ حج 2027 سیٹ“ بیچنے والا اسکیم ہے۔",
            "قبل الدفع لأي شخص: خذ أسماء الفنادق والمسافة الدقيقة/دقائق المشي ومشاركة الغرفة والطعام والنقل والأضحية (الحج) كتابة؛ تحقق من باقات الحج داخل Pak Hajj ومسار العمرة على نسك/الوزارة؛ وادفع عبر الأنظمة الرسمية فقط. من يطلب مالاً مقابل تصريح نسك أو يبيع «مقعد حج 2027 مضموناً» علامة احتيال."])}
      </p>
      <div className="mt-4 grid gap-2 sm:grid-cols-2">
        <OfficialLink href={SRC.ksaVisaUmrah}>{t(["KSA Visa — Umrah visa fees & rules", "KSA Visa — Umrah visa fees aur rules", "KSA Visa — عمرہ ویزا فیس اور قواعد", "KSA Visa — رسوم وقواعد تأشيرة العمرة"])}</OfficialLink>
        <OfficialLink href={SRC.mora}>{t(["MoRA — Hajj announcements & policy", "MoRA — Hajj announcements aur policy", "وزارت مذہبی امور — حج اعلانات اور پالیسی", "وزارة الشؤون الدينية — إعلانات وسياسة الحج"])}</OfficialLink>
        <OfficialLink href={SRC.nusukUmrahVisa}>{t(["Nusuk — Umrah visa & free permits", "Nusuk — Umrah visa aur free permits", "نسک — عمرہ ویزا اور مفت پرمٹ", "نسك — تأشيرة العمرة والتصاريح المجانية"])}</OfficialLink>
        <OfficialLink href={SRC.moraApply}>{t(["Government Hajj online registration", "Sarkari Hajj online registration", "سرکاری حج آن لائن رجسٹریشن", "التسجيل الحكومي للحج عبر الإنترنت"])}</OfficialLink>
      </div>
      <FactMeta source="ksavisa.sa · haj.gov.sa · mora.gov.pk" url={SRC.ksaVisaUmrah} checked="18 Dec 2026" lang={lang} />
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
