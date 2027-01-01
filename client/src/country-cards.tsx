import { useState } from "react";
import { pick, type Lang, type Quad } from "./i18n";
import { STUDY, effectiveDeadline, effectiveDaysLeft, effectiveStatus, fundingKind } from "./catalogue";
import { studyApplicationFeeText } from "./deadline-fee-core";
import { ALL_COUNTRIES_SORTED } from "./global-flow";
import { FilterChips, type ChipId } from "./compare-shift";
import { countryIso, flagEmoji, regionOf } from "./global-flow";
import { FlagCircle } from "./flag-circle";
import { PhotoImg } from "./photo-img";
import type { CountryOpportunity } from "./opportunity-countries";
import { countryPhoto, REGION_PHOTOS } from "./country-photos";
import { StructuredText } from "./structured-text";

/* Atlys-style country cards, adapted our own way (owner order 24 Dec
   2026, "is tarah sy"): tall rounded photo card, famous-place picture,
   small round flag, country name in large letters over a dark gradient,
   bottom row TYPE | VALID/TIME | FEES, and a clear next line below.
   No copied branding/photos. Fee/time values come only from our
   verified guides (checked 16–17 Dec 2026); anything unverified says
   "Check official" — never invented, never a "visa by" guarantee date.
   A card is an entry into the eligibility questions, not a promise:
   every card carries the check-eligibility badge. */

interface CardMeta {
  type: string;
  valid: string;
  fees: string;
  next: Quad;
}

/* Card fact values in Urdu script (25 Dec 2026): labels already had
   Urdu, but values like CHECK OFFICIAL stayed English in Urdu mode.
   Amounts/codes (€90, CAD 100) stay as they are. */
const VALUE_UR: Record<string, string> = {
  "SCHENGEN": "شینگن", "90 / 180 DAYS": "90 / 180 دن", "ONLINE ROUTE": "آن لائن راستہ",
  "3–12 WEEKS": "3–12 ہفتے", "VISITOR": "وزٹر", "VISITOR 600": "وزٹر 600",
  "E-VISA*": "ای ویزا*", "E-VISA": "ای ویزا", "1 YEAR / 90 DAYS": "1 سال / 90 دن",
  "VISIT / WORK": "وزٹ / کام", "CHECK OFFICIAL": "سرکاری چیک کریں",
  "FROM AUD 250*": "AUD 250 سے*", "JOBS": "نوکریاں",
  "STUDY + JOBS": "اسٹڈی + نوکریاں", "SCHOLARSHIP": "اسکالرشپ",
};
/* Same for French/Spanish (26 Dec 2026 verification): card fact values
   leaked English on those two home screens. Amounts/codes stay. */
const VALUE_FR: Record<string, string> = {
  "SCHENGEN": "SCHENGEN", "90 / 180 DAYS": "90 / 180 JOURS", "ONLINE ROUTE": "VOIE EN LIGNE",
  "3–12 WEEKS": "3–12 SEMAINES", "VISITOR": "VISITEUR", "VISITOR 600": "VISITEUR 600",
  "E-VISA*": "E-VISA*", "E-VISA": "E-VISA", "1 YEAR / 90 DAYS": "1 AN / 90 JOURS",
  "VISIT / WORK": "VISITE / TRAVAIL", "CHECK OFFICIAL": "VÉRIFIER OFFICIEL",
  "FROM AUD 250*": "DÈS 250 AUD*", "JOBS": "EMPLOIS",
  "STUDY + JOBS": "ÉTUDES + EMPLOIS", "SCHOLARSHIP": "BOURSE",
};
const VALUE_ES: Record<string, string> = {
  "SCHENGEN": "SCHENGEN", "90 / 180 DAYS": "90 / 180 DÍAS", "ONLINE ROUTE": "RUTA EN LÍNEA",
  "3–12 WEEKS": "3–12 SEMANAS", "VISITOR": "VISITANTE", "VISITOR 600": "VISITANTE 600",
  "E-VISA*": "E-VISA*", "E-VISA": "E-VISA", "1 YEAR / 90 DAYS": "1 AÑO / 90 DÍAS",
  "VISIT / WORK": "VISITA / TRABAJO", "CHECK OFFICIAL": "VERIFICAR OFICIAL",
  "FROM AUD 250*": "DESDE 250 AUD*", "JOBS": "EMPLEOS",
  "STUDY + JOBS": "ESTUDIOS + EMPLEOS", "SCHOLARSHIP": "BECA",
};
const cardValue = (lang: Lang, v: string) =>
  lang === "ur" ? VALUE_UR[v] ?? v
  : lang === "fr" ? VALUE_FR[v] ?? v
  : lang === "es" ? VALUE_ES[v] ?? v
  : v;

const CHECK: Quad = ["Check official page for fee & time", "Fee aur time official page par check karein", "فیس اور وقت سرکاری صفحے پر چیک کریں", "تحقق من الرسوم والوقت في الصفحة الرسمية"];
const ELIGIBLE_FIRST: Quad = ["Eligibility first — tap, answer simple questions, only eligible options show", "Pehle eligibility — dabayein, asaan sawal dein, sirf eligible options dikhenge", "پہلے اہلیت — دبائیں، آسان سوال دیں، صرف اہل آپشنز دکھیں گے", "الأهلية أولاً — اضغط، أجب عن أسئلة بسيطة، وتظهر الخيارات المؤهلة فقط"];

const META: Record<string, CardMeta> = {
  "Germany": { type: "SCHENGEN", valid: "90 / 180 DAYS", fees: "€90*", next: ["Short-stay fee normally €90 · decision about 15 days · checked 16 Dec 2026 — verify official", "Short-stay fee aam tor par €90 · faisla takreeban 15 din · 16 Dec 2026 check — official verify karein", "مختصر قیام فیس عام طور پر €90 · فیصلہ تقریباً 15 دن — سرکاری تصدیق کریں", "رسوم الإقامة القصيرة عادة €90 · القرار نحو 15 يوماً — تحقق رسمياً"] },
  "Hungary": { type: "SCHENGEN", valid: "90 / 180 DAYS", fees: "€90*", next: ["Schengen short-stay fee normally €90 · checked 16 Dec 2026 — verify official", "Schengen short-stay fee aam tor par €90 · 16 Dec 2026 check — official verify karein", "شینگن مختصر قیام فیس عام طور پر €90 — سرکاری تصدیق کریں", "رسوم شنغن للإقامة القصيرة عادة €90 — تحقق رسمياً"] },
  "United Kingdom": { type: "ONLINE ROUTE", valid: "3–12 WEEKS", fees: "CHECK OFFICIAL", next: ["GOV.UK shows your exact fee before you pay · checked 16 Dec 2026", "GOV.UK payment se pehle exact fee dikhata hai · 16 Dec 2026 check", "GOV.UK ادائیگی سے پہلے درست فیس دکھاتا ہے", "يعرض GOV.UK رسومك الدقيقة قبل الدفع"] },
  "Canada": { type: "VISITOR", valid: "CHECK OFFICIAL", fees: "CAD 100*", next: ["Visitor fee CAD 100 + biometrics CAD 85 · checked 17 Dec 2026 — verify official", "Visitor fee CAD 100 + biometrics CAD 85 · 17 Dec 2026 check — official verify karein", "وزٹر فیس CAD 100 + بائیومیٹرکس CAD 85 — سرکاری تصدیق کریں", "رسوم الزائر CAD 100 + البصمات CAD 85 — تحقق رسمياً"] },
  "Australia": { type: "VISITOR 600", valid: "CHECK OFFICIAL", fees: "FROM AUD 250*", next: ["Visitor 600 from AUD 250 outside Australia · checked 16 Dec 2026 — verify official", "Visitor 600 Australia se bahir AUD 250 se · 16 Dec 2026 check — official verify karein", "وزٹر 600 آسٹریلیا سے باہر AUD 250 سے — سرکاری تصدیق کریں", "زائر 600 من AUD 250 خارج أستراليا — تحقق رسمياً"] },
  "Saudi Arabia": { type: "E-VISA*", valid: "1 YEAR / 90 DAYS", fees: "CHECK OFFICIAL", next: ["Tourist eVisa for eligible nationalities only · Hajj has its own official route", "Tourist eVisa sirf eligible nationalities ke liye · Hajj ka apna official route hai", "سیاحتی eVisa صرف اہل قومیتوں کے لیے · حج کا اپنا سرکاری راستہ ہے", "التأشيرة السياحية الإلكترونية للجنسيات المؤهلة فقط · للحج مساره الرسمي"] },
  "Turkey (Türkiye)": { type: "E-VISA*", valid: "CHECK OFFICIAL", fees: "CHECK OFFICIAL", next: ["e-Visa eligibility and fee depend on your nationality — official portal decides", "e-Visa eligibility aur fee aap ki nationality par hai — official portal decide karta hai", "e-Visa اہلیت اور فیس آپ کی قومیت پر ہے — سرکاری پورٹل فیصلہ کرتا ہے", "أهلية التأشيرة الإلكترونية ورسومها حسب جنسيتك — البوابة الرسمية تقرر"] },
  "Thailand": { type: "E-VISA", valid: "CHECK OFFICIAL", fees: "CHECK OFFICIAL", next: ["Official Thailand e-Visa · fee shown before payment · checked 16 Dec 2026", "Official Thailand e-Visa · fee payment se pehle dikhti hai · 16 Dec 2026 check", "سرکاری تھائی لینڈ e-Visa · فیس ادائیگی سے پہلے دکھتی ہے", "تأشيرة تايلاند الإلكترونية الرسمية · الرسوم تظهر قبل الدفع"] },
  "United Arab Emirates": { type: "VISIT / WORK", valid: "CHECK OFFICIAL", fees: "CHECK OFFICIAL", next: ["Government fee depends on visa type — verify on u.ae / ICP before paying anyone", "Government fee visa type par hai — kisi ko pay karne se pehle u.ae / ICP par verify karein", "سرکاری فیس ویزا قسم پر ہے — کسی کو ادائیگی سے پہلے u.ae / ICP پر تصدیق کریں", "الرسوم الحكومية حسب نوع التأشيرة — تحقق في u.ae / ICP قبل الدفع لأي شخص"] },
  "Sri Lanka": { type: "CHECK OFFICIAL", valid: "CHECK OFFICIAL", fees: "CHECK OFFICIAL", next: CHECK },
  "Morocco": { type: "CHECK OFFICIAL", valid: "CHECK OFFICIAL", fees: "CHECK OFFICIAL", next: CHECK },
  "Malaysia": { type: "CHECK OFFICIAL", valid: "CHECK OFFICIAL", fees: "CHECK OFFICIAL", next: CHECK },
};

export const POPULAR_COUNTRIES = [
  "Germany", "United Kingdom", "Hungary", "United Arab Emirates",
  "Saudi Arabia", "Thailand", "Canada", "Australia",
  "Turkey (Türkiye)", "Malaysia", "Sri Lanka", "Morocco",
];

const OPP_BADGE: Record<CountryOpportunity["badge"], { bg: string; label: (o: CountryOpportunity) => Quad }> = {
  new: { bg: "#b91c1c", label: (o) => o.kind === "job"
    ? ["NEW jobs", "NAYI jobs", "نئی نوکریاں", "وظائف جديدة"]
    : ["NEW scholarship", "NAYI scholarship", "نئی اسکالرشپ", "منحة جديدة"] },
  changed: { bg: "#b45309", label: () => ["Updated", "Update hua", "اپڈیٹ ہوا", "تم التحديث"] },
  open: { bg: "#15803d", label: (o) => o.kind === "job"
    ? ["Jobs route open", "Jobs route open hai", "نوکریوں کا راستہ کھلا ہے", "مسار الوظائف مفتوح"]
    : ["Scholarship open", "Scholarship open hai", "اسکالرشپ کھلی ہے", "المنحة مفتوحة"] },
  upcoming: { bg: "#1d4ed8", label: () => ["Coming soon", "Jald aa raha hai", "جلد آ رہا ہے", "قريباً"] },
};

export function formatDeadline(iso: string): string {
  const d = new Date(`${iso}T00:00:00`);
  return Number.isNaN(d.getTime()) ? iso
    : d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

export function CountryPhotoCard(props: {
  lang: Lang;
  country: string;
  selected?: boolean;
  opp?: CountryOpportunity;
  onPick: (country: string) => void;
  /* Position in its grid: only the first row loads eagerly, the rest
     lazy-load as the person scrolls (performance pass 27 Dec 2026). */
  index?: number;
}) {
  const t = (q: Quad) => pick(props.lang, q);
  /* Every country has its own famous-place photo; the region photo is
     only a never-blank fallback for a name not in the photo map. */
  const photo = countryPhoto(props.country)
    ?? REGION_PHOTOS[regionOf(props.country)?.id ?? ""]
    ?? null;
  const opp = props.opp;
  const meta: CardMeta = META[props.country] ?? {
    type: opp?.kind === "job" ? "JOBS" : opp?.kind === "both" ? "STUDY + JOBS" : "SCHOLARSHIP",
    valid: "CHECK OFFICIAL", /* deadline shows once, below the card */
    fees: "CHECK OFFICIAL",
    next: CHECK,
  };
  const display = props.country === "Turkey (Türkiye)" ? "Türkiye" : props.country;
  return (
    <div className="cv-auto min-w-0">
      <button type="button" onClick={() => props.onPick(props.country)}
        aria-label={`${props.country} — ${t(["check my eligibility", "meri eligibility check karein", "میری اہلیت چیک کریں", "تحقق من أهليتي"])}`}
        aria-pressed={!!props.selected}
        className={`group relative block aspect-[3/5] w-full overflow-hidden rounded-[1.4rem] bg-[#1e293b] text-left shadow-md transition-transform active:scale-[0.99] sm:aspect-[2/3] lg:aspect-[3/4] ${props.selected ? "ring-4 ring-[var(--accent)]" : ""}`}>
        {!photo && (
          <span aria-hidden className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-[#0f2a5c] to-[#1d4ed8] text-6xl font-extrabold text-[#f5c95c]">{display.charAt(0)}</span>
        )}
        {photo && (
          <PhotoImg src={photo} alt={`${display} — famous place`} decoding="async"
            loading={(props.index ?? 99) < 2 ? "eager" : "lazy"}
            onError={(e) => {
              const img = e.currentTarget;
              const fallback = REGION_PHOTOS[regionOf(props.country)?.id ?? ""];
              if (fallback && img.src !== new URL(fallback, window.location.href).href) img.src = fallback;
            }}
            className="photo-fade absolute inset-0 h-full w-full object-cover" />
        )}
        {/* Light gradient, bottom half only (25 Dec 2026): the old 74%
            black overlay hid the country picture almost completely —
            cards looked like plain dark boxes. The photo now shows;
            only the name/facts strip at the bottom is shaded. */}
        <span aria-hidden className="absolute inset-x-0 bottom-0 h-[54%] bg-gradient-to-t from-black/85 via-black/30 to-transparent" />
        <span className="absolute left-3 top-3 flex max-w-[calc(100%-1.5rem)] flex-col items-start gap-1.5">
          {opp && (
            <span className="rounded-full px-2.5 py-1 text-[11px] font-extrabold uppercase leading-tight tracking-wide text-white shadow"
              style={{ backgroundColor: OPP_BADGE[opp.badge].bg }}>
              {t(OPP_BADGE[opp.badge].label(opp))}
            </span>
          )}
          {/* Solid dark-amber pill: the translucent check badge was
              unreadable over photos, and the long label wrapped into
              the flag circle at 390px. */}
          <span className="rounded-full bg-[#92400e] px-2.5 py-1 text-[11px] font-bold leading-tight text-white shadow">
            {t(["Check eligibility", "Pehle eligibility", "پہلے اہلیت چیک", "تحقق من الأهلية"])}
          </span>
          {/* Route (Direct / official channel) lives in the fact rows
              below, not as a third top pill: at 390px three pills met
              the flag circle and hid each other's words. */}
        </span>
        <span className="absolute inset-x-0 bottom-0 p-3.5 pb-4 text-white sm:p-4">
          {/* Real flag image filling the whole circle (object-cover on a
              square flag). Emoji flags rendered tiny/blank on some phones
              — Qatar's white band disappeared in the white circle. The
              emoji stays behind as a fallback if the image ever fails. */}
          <span className="flex justify-center">
            <FlagCircle iso={countryIso(props.country)} fallback={flagEmoji(props.country)}
              size={36} className="shadow ring-2 ring-white" />
          </span>
          {/* Name always fully visible: wraps instead of clipping, with a
              fixed line-height so tall Urdu/Arabic line spacing can never
              squeeze or cut the letters. */}
          <span style={{ lineHeight: 1.2 }}
            className="mt-1.5 block max-w-full break-words px-0.5 py-0.5 text-center text-[17px] font-bold uppercase tracking-wide [text-shadow:0_1px_8px_rgb(0_0_0/0.6)] sm:text-[21px]">
            {display}
          </span>
          {/* Fact rows, not 3 narrow columns: at 390px a column is
              ~47px and words broke mid-letter (SCHEN/GEN, OFFICI/AL).
              One row per fact keeps every word whole. */}
          <span className="mt-2 block border-t border-white/35 pt-1.5">
            {([[t(["TYPE", "TYPE", "قسم", "النوع"]), cardValue(props.lang, meta.type)],
               [t(["VALID / TIME", "VALID / TIME", "مدت / وقت", "الصلاحية / الوقت"]), cardValue(props.lang, meta.valid)],
               [t(["APPLYING FEE", "APPLYING FEE", "اپلائی فیس", "رسوم التقديم"]), cardValue(props.lang, meta.fees)],
               [t(["DEADLINE", "DEADLINE", "آخری تاریخ", "الموعد النهائي"]), opp?.deadlineChipLabel ?? (opp?.deadline ? formatDeadline(opp.deadline) : t(["CHECK OFFICIAL", "CHECK OFFICIAL", "سرکاری چیک کریں", "تحقق رسمياً"]))],
               [t(["ROUTE", "ROUTE", "راستہ", "المسار"]),
                props.country === "Saudi Arabia" || /via hec|designated institution|institution submits|institution-only|through hec/i.test(opp?.title ?? "")
                  ? t(["Depends — official channel step", "Depends — official channel step hai", "منحصر — سرکاری چینل قدم ہے", "يعتمد — خطوة قناة رسمية"])
                  : t(["Direct — apply yourself", "Direct — khud apply karein", "براہ راست — خود اپلائی کریں", "مباشر — قدّم بنفسك"])]] as [string, string][]).map(([label, value]) => (
              <span key={label} className="flex items-baseline justify-between gap-2 py-0.5">
                <span className="shrink-0 text-[10px] font-bold uppercase tracking-wider text-white/75">{label}</span>
                <span className="text-end text-[12px] font-bold leading-tight sm:text-[13px]">{value}</span>
              </span>
            ))}
          </span>
        </span>
      </button>
      {opp ? (
        <p className="px-1 pt-2 text-[13px] font-medium leading-snug text-[var(--dim)]">
          <strong className="text-[var(--text)]">{opp.title}</strong>
          {opp.deadlineChipLabel ? (
            <> — <strong className="text-[var(--text)]">{opp.deadlineChipLabel}</strong></>
          ) : !opp.deadline ? (
            <> — {t(["deadline not confirmed — check official page", "deadline confirm nahi — official page check karein", "آخری تاریخ تصدیق شدہ نہیں — سرکاری صفحہ دیکھیں", "الموعد غير مؤكد — تحقق من الصفحة الرسمية"])}</>
          ) : opp.deadline && (
            <> — {t(["deadline", "aakhri tareekh", "آخری تاریخ", "الموعد النهائي"])} <strong className="text-[var(--text)]">{formatDeadline(opp.deadline)}</strong>
            {opp.daysLeft !== null && opp.daysLeft >= 0 && (
              <> ({opp.daysLeft === 0
                ? t(["last day today", "aaj aakhri din", "آج آخری دن", "اليوم آخر يوم"])
                : `${opp.daysLeft} ${t(["days left", "din baqi", "دن باقی", "يوم متبقٍ"])}`})</>
            )}</>
          )}
        </p>
      ) : (
        <p className="px-1 pt-2 text-[13px] font-medium leading-snug text-[var(--dim)]">
          <strong className="text-[var(--text)]">{t(["Deadline / apply timing:", "Deadline / apply timing:", "آخری تاریخ / اپلائی وقت:", "الموعد النهائي / توقيت التقديم:"])}</strong>{" "}
          {t(["No single fixed deadline is confirmed for this country card — the exact route/programme deadline must be checked on the official page after eligibility.", "Is country card ke liye ek fixed deadline confirm nahi — exact route/programme ki deadline eligibility ke baad official page par check karein.", "اس ملک کارڈ کے لیے ایک مقررہ آخری تاریخ تصدیق شدہ نہیں — درست راستے/پروگرام کی آخری تاریخ اہلیت کے بعد سرکاری صفحے پر دیکھیں۔", "لا موعد نهائي ثابت مؤكد لبطاقة هذا البلد — يجب التحقق من موعد المسار/البرنامج الدقيق في الصفحة الرسمية بعد الأهلية."])}{" "}
          {t(meta.next)}
        </p>
      )}
      <p className="px-1 pt-1 text-[12px] leading-snug text-[var(--dim)]">
        {opp
          ? t([`Source: official feed / verified catalogue · updated ${new Date(opp.freshAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}`,
               `Source: official feed / verified catalogue · update ${new Date(opp.freshAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}`,
               "ماخذ: سرکاری فیڈ / تصدیق شدہ کیٹلاگ",
               "المصدر: خلاصة رسمية / كتالوج موثّق"])
          : t(["Source: our verified guide · checked 16–17 Dec 2026",
               "Source: hamari verified guide · 16–17 Dec 2026 check",
               "ماخذ: ہماری تصدیق شدہ گائیڈ · 16–17 دسمبر 2026 جانچ",
               "المصدر: دليلنا الموثّق · تم التحقق 16–17 ديسمبر 2026"])}
      </p>
    </div>
  );
}

export function PopularCountryCards(props: {
  lang: Lang;
  selected?: string;
  onPick: (country: string) => void;
  countries?: string[];
  /* Home only: countries ranked by freshest jobs/scholarships. They
     come first; popular countries fill the remaining slots. */
  opportunities?: CountryOpportunity[];
}) {
  const t = (q: Quad) => pick(props.lang, q);
  const [chip, setChip] = useState<ChipId | null>(null);
  const opps = props.countries ? [] : (props.opportunities ?? []);
  const oppByCountry = new Map(opps.map((o) => [o.country, o]));
  /* Region page: photo cards for the best-known countries first (every
     country still appears with its photo in the search picker below,
     so none is missing — the card grid just stays scannable). */
  const list = props.countries
    ? [...POPULAR_COUNTRIES.filter((c) => props.countries!.includes(c)),
       ...props.countries.filter((c) => !POPULAR_COUNTRIES.includes(c))].slice(0, 12)
    : [...opps.map((o) => o.country),
       ...POPULAR_COUNTRIES.filter((c) => !oppByCountry.has(c))].slice(0, 12);
  /* Filter chips (25 Dec 2026): countries rebuilt from verified
     catalogue fields only. A listing counts only when it is open or
     upcoming and its deadline has not passed; unknown fee/deadline
     never counts as free/open. Multi-country routes are excluded —
     a card is one country. */
  const chipCountries = (() => {
    if (!chip || props.countries) return null;
    const live = STUDY.filter((x) =>
      ALL_COUNTRIES_SORTED.includes(x.country)
      && (effectiveStatus(x) === "open" || effectiveStatus(x) === "upcoming")
      && (effectiveDaysLeft(x) === null || (effectiveDaysLeft(x) ?? -1) >= 0));
    const byCountry = new Map<string, number>();
    for (const x of live) {
      const match = chip === "deadline"
        ? effectiveStatus(x) === "open" && effectiveDeadline(x) !== null && (effectiveDaysLeft(x) ?? 999) <= 90
        : chip === "scholarship" ? x.scholarship
        : chip === "fully" ? fundingKind(x) === "fully-funded"
        : studyApplicationFeeText(x).startsWith("FREE");
      if (!match) continue;
      const key = chip === "deadline" ? (effectiveDaysLeft(x) ?? 999) : 0;
      if (!byCountry.has(x.country) || key < (byCountry.get(x.country) ?? 999)) {
        byCountry.set(x.country, key);
      }
    }
    if (chip === "deadline") {
      for (const o of opps) {
        if (o.daysLeft !== null && o.daysLeft >= 0 && o.daysLeft <= 90
            && (!byCountry.has(o.country) || o.daysLeft < (byCountry.get(o.country) ?? 999))) {
          byCountry.set(o.country, o.daysLeft);
        }
      }
    }
    return [...byCountry.entries()]
      .sort((a, b) => chip === "deadline" ? a[1] - b[1] : a[0].localeCompare(b[0]))
      .map(([c]) => c);
  })();
  const shownList = chipCountries ? chipCountries.slice(0, 12) : list;
  if (!list.length && !chipCountries) return null;
  const latest = opps.length ? Math.max(...opps.map((o) => o.freshAt)) : 0;
  const heading: Quad = opps.length
    ? ["New jobs & scholarships by country", "Nayi jobs aur scholarships — mulk ke hisaab se", "نئی نوکریاں اور اسکالرشپس — ملک کے حساب سے", "وظائف ومنح جديدة حسب البلد"]
    : ["Popular countries", "Popular mulk", "مشہور ممالک", "دول شائعة"];
  return (
    <section className="mt-8" aria-label={t(heading)}>
      <h3 className="text-[22px] font-bold leading-tight tracking-tight">
        {t(heading)}
      </h3>
      <p className="mt-1 text-[15px] leading-relaxed text-[var(--dim)]">
        {opps.length
          ? t([`This list updates itself: countries with new jobs or scholarships come first${latest ? ` (latest update ${new Date(latest).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })})` : ""}. Tap a country, answer simple questions — only eligible options show.`,
               `Ye list khud update hoti hai: jin mulkon mein nayi jobs ya scholarships aayi hain wo pehle aate hain${latest ? ` (aakhri update ${new Date(latest).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })})` : ""}. Mulk dabayein, asaan sawal dein — sirf eligible options dikhenge.`,
               "یہ فہرست خود اپڈیٹ ہوتی ہے: جن ملکوں میں نئی نوکریاں یا اسکالرشپس آئی ہیں وہ پہلے آتے ہیں۔ ملک دبائیں، آسان سوال دیں — صرف اہل آپشنز دکھیں گے۔",
               "هذه القائمة تحدّث نفسها: الدول التي وصلتها وظائف أو منح جديدة تأتي أولاً. اضغط بلداً وأجب عن أسئلة بسيطة — تظهر الخيارات المؤهلة فقط."])
          : t(ELIGIBLE_FIRST)}
      </p>
      {!props.countries && (
        <FilterChips lang={props.lang} active={chip} onChange={setChip}
          countText={`${t(["Showing", "Dikh rahay hain", "دکھ رہے ہیں", "عرض"])} ${shownList.length} / ${chipCountries ? chipCountries.length : list.length} ${t(["countries", "mulk", "ممالک", "دول"])}`} />
      )}
      {chipCountries && shownList.length === 0 && (
        <p className="mt-3 rounded-2xl bg-[var(--surface2)] p-4 text-base font-semibold leading-relaxed" role="status">
          {t(["No options match this filter. Tap the filter again to clear it.",
              "Is filter se koi option match nahi karta. Saaf karne ke liye filter dobara dabayein.",
              "اس فلٹر سے کوئی آپشن میل نہیں کھاتا۔ صاف کرنے کے لیے فلٹر دوبارہ دبائیں۔",
              "لا خيارات تطابق هذه التصفية. اضغط التصفية مجدداً لمسحها."])}
        </p>
      )}
      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
        {shownList.map((c, i) => (
          <CountryPhotoCard key={c} index={i} lang={props.lang} country={c} opp={oppByCountry.get(c)}
            selected={props.selected === c} onPick={props.onPick} />
        ))}
      </div>
      <StructuredText force className="mt-3 text-[13px] leading-relaxed text-[var(--dim)]" text={t(["197 countries & territories in total (including Hong Kong, Kosovo, Palestine, Taiwan and Vatican City) — search any of them in Step 1. * Fee/time from our verified guides (checked 16–17 Dec 2026). PKR amount software Fees Calculator mein dated rate par khud batata hai (SBP 24 Dec 2026, checked 27 Dec 2026) — aap ko rate likhna nahi. Always verify the exact fee on the official website before paying — we never take visa fees.",
            "Kul 197 countries & territories hain (Hong Kong, Kosovo, Palestine, Taiwan, Vatican City shamil) — Step 1 mein koi bhi search karein. * Fee/time hamari verified guides se hai (16–17 Dec 2026 check). PKR raqam software Fees Calculator mein dated rate par khud batata hai (SBP 24 Dec 2026, checked 27 Dec 2026) — aap ko rate likhna nahi. Pay karne se pehle exact fee hamesha official website par verify karein — hum visa fees kabhi nahi lete.",
            "* فیس/وقت ہماری تصدیق شدہ گائیڈز سے ہے۔ ادائیگی سے پہلے درست فیس ہمیشہ سرکاری ویب سائٹ پر تصدیق کریں — ہم ویزا فیس کبھی نہیں لیتے۔",
            "* الرسوم/الوقت من أدلتنا الموثقة. تحقق دائماً من الرسوم الدقيقة في الموقع الرسمي قبل الدفع — لا نأخذ رسوم تأشيرة أبداً."])} />
    </section>
  );
}
