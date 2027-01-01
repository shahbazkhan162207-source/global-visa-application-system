import { useEffect, useMemo, useState } from "react";
import { ExternalLink, Globe2, Search, TriangleAlert } from "lucide-react";
import { pick, type Lang, type Quad } from "./i18n";
import { COUNTRIES } from "./visa-data";
import { countryPhoto, REGION_PHOTOS } from "./country-photos";
import { FlagCircle } from "./flag-circle";
import { PhotoImg } from "./photo-img";
import { DeadlineFeeBox, OFFICIAL_INFO_LINK_FACTS } from "./deadline-fee";
import { StructuredText } from "./structured-text";
import { scopedGet, scopedSet } from "./device-owner";

// Global-first foundation (owner order, 18 Dec 2026): before Study/Work we
// ask region -> country you live in -> your nationality/passport -> where
// you want to go. Anyone, in any country, going to any country.
// Visa ratio rule: ONLY official government-published approval/refusal
// statistics, with source + period, and a clear caveat that a past ratio
// is not your personal chance and never a guarantee. Where we have no
// verified official ratio, we say so — we never invent a percentage.

export interface GlobalContext {
  region: string;
  residence: string;    // country you live in now
  nationality: string;  // passport country
  destinationRegion: string; // region you want to go to, or "" for any region
  destination: string;  // specific country you want to go to, or "any"
}

export const EMPTY_GLOBAL: GlobalContext = { region: "", residence: "", nationality: "", destinationRegion: "", destination: "any" };

const LS_KEY = "global-context-v1";
export function loadGlobalContext(): GlobalContext {
  try {
    const raw = scopedGet(LS_KEY);
    if (raw) {
      const p = JSON.parse(raw) as Partial<GlobalContext>;
      const destination = p.destination ?? "any";
      return {
        region: p.region ?? "", residence: p.residence ?? "",
        nationality: p.nationality ?? "", destination,
        // Older saved contexts have no destination region — derive it
        // from the specific country so the flow stays consistent.
        destinationRegion: p.destinationRegion
          ?? (destination !== "any" ? regionOf(destination)?.id ?? "" : ""),
      };
    }
  } catch { /* ignore */ }
  return EMPTY_GLOBAL;
}
export function saveGlobalContext(ctx: GlobalContext) {
  scopedSet(LS_KEY, JSON.stringify(ctx));
}

export interface Region { id: string; label: Quad; examples: string; countries: string[] }

export const REGIONS: Region[] = [
  { id: "south-asia", label: ["South Asia", "South Asia", "جنوبی ایشیا", "جنوب آسيا"],
    examples: "Pakistan, India, Bangladesh, Nepal…",
    countries: ["Afghanistan", "Bangladesh", "Bhutan", "India", "Maldives", "Nepal", "Pakistan", "Sri Lanka"] },
  { id: "southeast-asia", label: ["Southeast Asia", "Southeast Asia", "جنوب مشرقی ایشیا", "جنوب شرق آسيا"],
    examples: "Indonesia, Malaysia, Philippines, Thailand…",
    countries: ["Brunei", "Cambodia", "Indonesia", "Laos", "Malaysia", "Myanmar", "Philippines", "Singapore", "Thailand", "Timor-Leste", "Vietnam"] },
  { id: "east-asia", label: ["East Asia", "East Asia", "مشرقی ایشیا", "شرق آسيا"],
    examples: "China, Japan, South Korea…",
    countries: ["China", "Hong Kong", "Japan", "Mongolia", "North Korea", "South Korea", "Taiwan"] },
  { id: "central-asia-caucasus", label: ["Central Asia & Caucasus", "Central Asia aur Caucasus", "وسط ایشیا و قفقاز", "آسيا الوسطى والقوقاز"],
    examples: "Kazakhstan, Uzbekistan, Azerbaijan…",
    countries: ["Armenia", "Azerbaijan", "Georgia", "Kazakhstan", "Kyrgyzstan", "Tajikistan", "Turkmenistan", "Uzbekistan"] },
  { id: "middle-east-gulf", label: ["Middle East & Gulf", "Middle East aur Gulf", "مشرق وسطیٰ و خلیج", "الشرق الأوسط والخليج"],
    examples: "Saudi Arabia, UAE, Qatar, Türkiye…",
    countries: ["Bahrain", "Cyprus", "Iran", "Iraq", "Israel", "Jordan", "Kuwait", "Lebanon", "Oman", "Palestine", "Qatar", "Saudi Arabia", "Syria", "Turkey (Türkiye)", "United Arab Emirates", "Yemen"] },
  { id: "europe", label: ["Europe", "Europe", "یورپ", "أوروبا"],
    examples: "Germany, UK, France, Italy, Spain…",
    countries: ["Albania", "Andorra", "Austria", "Belarus", "Belgium", "Bosnia and Herzegovina", "Bulgaria", "Croatia", "Czechia", "Denmark", "Estonia", "Finland", "France", "Germany", "Greece", "Hungary", "Iceland", "Ireland", "Italy", "Kosovo", "Latvia", "Liechtenstein", "Lithuania", "Luxembourg", "Malta", "Moldova", "Monaco", "Montenegro", "Netherlands", "North Macedonia", "Norway", "Poland", "Portugal", "Romania", "Russia", "San Marino", "Serbia", "Slovakia", "Slovenia", "Spain", "Sweden", "Switzerland", "Ukraine", "United Kingdom", "Vatican City"] },
  { id: "africa", label: ["Africa", "Africa", "افریقہ", "أفريقيا"],
    examples: "Nigeria, Egypt, Morocco, Kenya…",
    countries: ["Algeria", "Angola", "Benin", "Botswana", "Burkina Faso", "Burundi", "Cabo Verde", "Cameroon", "Central African Republic", "Chad", "Comoros", "Congo", "Côte d'Ivoire", "Djibouti", "Egypt", "Equatorial Guinea", "Eritrea", "Eswatini", "Ethiopia", "Gabon", "Gambia", "Ghana", "Guinea", "Guinea-Bissau", "Kenya", "Lesotho", "Liberia", "Libya", "Madagascar", "Malawi", "Mali", "Mauritania", "Mauritius", "Morocco", "Mozambique", "Namibia", "Niger", "Nigeria", "Rwanda", "Sao Tome and Principe", "Senegal", "Seychelles", "Sierra Leone", "Somalia", "South Africa", "South Sudan", "Sudan", "Tanzania", "Togo", "Tunisia", "Uganda", "Zambia", "Zimbabwe"] },
  { id: "north-america", label: ["North America", "North America", "شمالی امریکا", "أمريكا الشمالية"],
    examples: "United States, Canada, Mexico…",
    countries: ["Canada", "Mexico", "United States"] },
  { id: "latin-america-caribbean", label: ["Latin America & Caribbean", "Latin America aur Caribbean", "لاطینی امریکا و کیریبین", "أمريكا اللاتينية والكاريبي"],
    examples: "Brazil, Argentina, Colombia, Jamaica…",
    countries: ["Antigua and Barbuda", "Argentina", "Bahamas", "Barbados", "Belize", "Bolivia", "Brazil", "Chile", "Colombia", "Costa Rica", "Cuba", "Dominica", "Dominican Republic", "Ecuador", "El Salvador", "Grenada", "Guatemala", "Guyana", "Haiti", "Honduras", "Jamaica", "Nicaragua", "Panama", "Paraguay", "Peru", "Saint Kitts and Nevis", "Saint Lucia", "Saint Vincent and the Grenadines", "Suriname", "Trinidad and Tobago", "Uruguay", "Venezuela"] },
  { id: "oceania-pacific", label: ["Oceania & Pacific", "Oceania aur Pacific", "اوشیانا و بحر الکاہل", "أوقيانوسيا والمحيط الهادئ"],
    examples: "Australia, New Zealand, Fiji…",
    countries: ["Australia", "Fiji", "Kiribati", "Marshall Islands", "Micronesia", "Nauru", "New Zealand", "Palau", "Papua New Guinea", "Samoa", "Solomon Islands", "Tonga", "Tuvalu", "Vanuatu"] },
];

export function regionOf(country: string): Region | null {
  return REGIONS.find((r) => r.countries.includes(country)) ?? null;
}

/* Country-scope for study routes (owner order 29 Dec 2026: "koi be
   kisi be country ka data dosri country ma mix na ho"): a route shows
   under a chosen destination only if it IS that country, or it is a
   genuinely multi-country programme whose stated scope includes the
   destination's region/country (Erasmus "Multiple European
   countries" under Germany yes, under China/Canada no). No chosen
   destination ("any"/empty) shows everything, labelled as itself. */
export function studyCountryInScope(country: string, dest: string): boolean {
  if (!dest || dest === "any") return true;
  if (country === dest) return true;
  if (!country.includes("Multiple")) return false;
  const regionId = regionOf(dest)?.id ?? "";
  if (/European/.test(country)) return regionId === "europe";
  if (country.includes(dest)) return true;
  if (dest === "United States" && /U\.S\./.test(country)) return true;
  if (/Europe/.test(country) && regionId === "europe") return true;
  if (/Africa/.test(country) && regionId === "africa") return true;
  if (/Oceania/.test(country) && regionId === "oceania-pacific") return true;
  return false;
}
/* Browse-list destination scope (owner report 29 Dec 2026: "show all
   routes to aga france ka link kue show hota ha sra routes kue nhi
   show hota"). A chosen destination (e.g. France) scopes browse
   lists to that country ONLY until the person explicitly taps
   "Show all routes" — that tap must really show every country's
   routes, so showAll (and typing a search) turns the scope off.
   The saved destination itself is never erased: turning show-all
   off again brings the chosen country back. */
export function browseScopeDestination(destination: string, query: string, showAll: boolean): string {
  if (showAll || query.trim()) return "";
  return destination && destination !== "any" ? destination : "";
}
export const ALL_COUNTRIES_SORTED = [...new Set([...COUNTRIES, "Kosovo", "Mexico", "Jamaica", "Kenya", "Ghana", "Morocco", "Tunisia", "Kuwait", "Oman", "Bahrain", "Jordan", "Lebanon", "Mongolia", "New Zealand", "Mexico", "Côte d'Ivoire", "Hong Kong", ...REGIONS.flatMap((r) => r.countries)])].sort((a, b) => a.localeCompare(b));

export const SCHENGEN = new Set([
  "Austria", "Belgium", "Bulgaria", "Croatia", "Czechia", "Denmark", "Estonia", "Finland",
  "France", "Germany", "Greece", "Hungary", "Iceland", "Italy", "Latvia", "Liechtenstein",
  "Lithuania", "Luxembourg", "Malta", "Netherlands", "Norway", "Poland", "Portugal",
  "Romania", "Slovakia", "Slovenia", "Spain", "Sweden", "Switzerland",
]);

/* ---------- Official visa-ratio statistics (verified 18 Dec 2026) ---------- */
export interface VisaRatio {
  headline: string;      // plain-words figure
  detail: string;        // basis: route, period, who was counted
  source: string;
  url: string;
  official: boolean;     // false = no verified official ratio loaded
}

const EC_URL = "https://home-affairs.ec.europa.eu/news/visa-applications-reach-117-million-eu-and-schengen-associated-countries-2025-05-20_en";
// EC statistics page (provenance): https://home-affairs.ec.europa.eu/policies/schengen/schengen-visas/eu-visa-policy/statistics-short-stay-visas_en
// European Commission, short-stay (Schengen) visas 2024, published 20 May 2025.
// Country figures are by country from which applications were made.
const SCHENGEN_REFUSED_2024: Record<string, number> = {
  Bangladesh: 54.9, Senegal: 46.8, Nigeria: 45.9, Congo: 43.0, Mauritania: 32.5,
  Ecuador: 29.6, Syria: 27.0, Iran: 26.0, "Turkey (Türkiye)": 14.5,
  "Cabo Verde": 13.4, Russia: 7.5,
};
const CANADA_URL = "https://www.canada.ca/en/immigration-refugees-citizenship/corporate/transparency/committees/cimm-feb-28-2024/intake-output-issued.html";
// IRCC dashboard (extracted 26 Feb 2024): study-permit approval rate 2023,
// by country of residence, top-10 countries. Approval = approved/(approved+refused).
const CANADA_STUDY_APPROVED_2023: Record<string, number> = {
  India: 73, Nigeria: 35, Philippines: 67, China: 78, Algeria: 35,
  Nepal: 62, Iran: 51, Ghana: 45, Cameroon: 32, Bangladesh: 39,
};
const US_URL = "https://travel.state.gov/content/dam/visas/Statistics/Non-Immigrant-Statistics/RefusalRates/FY25.pdf";
const US_METHOD_URL = "https://travel.state.gov/content/travel/en/legal/visa-law0/visa-statistics/nonimmigrant-visa-statistics/nonimmigrant-b-visa-adjusted-refusal-rates-by-nationality.html";
// U.S. Department of State, adjusted refusal rate, B (visitor) visas only,
// by nationality, fiscal year 2025. NOT study/work visas.
const US_B_REFUSED_FY2025: Record<string, number> = {
  Afghanistan: 63.25, Albania: 37.32, Algeria: 51.23, Angola: 54.33, Argentina: 7.47,
  Australia: 22.93, Bangladesh: 61.45, Bolivia: 29.83, Cambodia: 30.71, Cameroon: 60.55,
  Canada: 53.10, China: 20.21, Colombia: 32.84, Egypt: 47.61, Fiji: 32.83,
  Finland: 18.09, France: 9.67, Gabon: 44.63, Guinea: 66.90, India: 22.04,
  Indonesia: 26.69, Iran: 62.44, Japan: 5.68, Mozambique: 24.75, Namibia: 16.54,
  Nepal: 69.47, Niger: 38.23, Nigeria: 57.00, Oman: 3.14, Pakistan: 52.32,
  Palau: 80.00, Russia: 40.38, "San Marino": 20.00,
};
const UK_STATS_URL = "https://www.gov.uk/government/statistics/immigration-system-statistics-year-ending-september-2026/how-many-people-come-to-the-uk-each-year";

export function visaRatioFor(ctx: GlobalContext, door: string, t: (q: Quad) => string): VisaRatio {
  const dest = ctx.destination;
  const caveat = t([
    "This is a past overall ratio for many people. It is NOT your personal chance and NOT a guarantee. Your own documents, funds and true purpose decide your case.",
    "Yeh bohat se logon ka purana overall ratio hai. Yeh aap ki personal chance NAHI hai aur guarantee bhi NAHI. Aap ke apne documents, funds aur asal maksad aap ka case decide karte hain.",
    "یہ بہت سے لوگوں کا پرانا مجموعی تناسب ہے۔ یہ آپ کا ذاتی موقع نہیں اور ضمانت بھی نہیں۔ آپ کی اپنی دستاویزات، فنڈز اور اصل مقصد آپ کا کیس طے کرتے ہیں۔",
    "هذه نسبة إجمالية سابقة لكثير من الناس. ليست فرصتك الشخصية وليست ضماناً. مستنداتك وأموالك وغرضك الحقيقي هي ما يقرر قضيتك.",
  ]);
  if (dest !== "any" && SCHENGEN.has(dest) && ["visit", "business", "medical", "transit"].includes(door)) {
    const byResidence = SCHENGEN_REFUSED_2024[ctx.residence];
    return {
      headline: byResidence !== undefined
        ? t([`Schengen short-stay visas: ${byResidence}% refused (applications made from ${ctx.residence}, 2024)`,
             `Schengen short-stay visas: ${byResidence}% refused (${ctx.residence} se ki gayi applications, 2024)`,
             `شینگن مختصر قیام ویزے: ${byResidence}٪ مسترد (${ctx.residence} سے کی گئی درخواستیں، 2024)`,
             `تأشيرات شنغن قصيرة الإقامة: رُفضت ${byResidence}٪ (طلبات قُدمت من ${ctx.residence}، 2024)`])
        : t([`Schengen short-stay visas: 14.8% refused overall in 2024 (11.7 million applications)`,
             `Schengen short-stay visas: 2024 mein overall 14.8% refused (11.7 million applications)`,
             `شینگن مختصر قیام ویزے: 2024 میں مجموعی طور پر 14.8٪ مسترد (11.7 ملین درخواستیں)`,
             `تأشيرات شنغن قصيرة الإقامة: رُفضت 14.8٪ إجمالاً في 2024 (11.7 مليون طلب)`]),
      detail: `${t([
        "Official European Commission figures for short-stay (visit) visas only — study/work long-stay visas are decided separately. Full country-by-country tables are in the official statistics file.",
        "Official European Commission figures sirf short-stay (visit) visas ke liye hain — study/work long-stay visas alag decide hotay hain. Har mulk ki poori tables official statistics file mein hain.",
        "سرکاری یورپی کمیشن اعداد صرف مختصر قیام (وزٹ) ویزوں کے لیے ہیں — اسٹڈی/ورک طویل قیام ویزے الگ طے ہوتے ہیں۔ ہر ملک کی مکمل جداول سرکاری شماریات فائل میں ہیں۔",
        "أرقام المفوضية الأوروبية الرسمية لتأشيرات الإقامة القصيرة (الزيارة) فقط — تأشيرات الدراسة/العمل طويلة الإقامة تُقرر منفصلة. الجداول الكاملة لكل بلد في ملف الإحصاءات الرسمي.",
      ])} ${caveat}`,
      source: "European Commission (home-affairs.ec.europa.eu), published 20 May 2025 · checked 18 Dec 2026",
      url: EC_URL, official: true,
    };
  }
  if (dest === "Canada" && door === "study") {
    const byResidence = CANADA_STUDY_APPROVED_2023[ctx.residence];
    return {
      headline: byResidence !== undefined
        ? t([`Canada study permits: ${byResidence}% approved (people living in ${ctx.residence}, 2023)`,
             `Canada study permits: ${byResidence}% approved (${ctx.residence} mein rehne walay log, 2023)`,
             `کینیڈا اسٹڈی پرمٹ: ${byResidence}٪ منظور (${ctx.residence} میں رہنے والے لوگ، 2023)`,
             `تصاريح الدراسة في كندا: قُبلت ${byResidence}٪ (أشخاص يقيمون في ${ctx.residence}، 2023)`])
        : t([`Canada study permits: 60% approved overall in 2023`,
             `Canada study permits: 2023 mein overall 60% approved`,
             `کینیڈا اسٹڈی پرمٹ: 2023 میں مجموعی طور پر 60٪ منظور`,
             `تصاريح الدراسة في كندا: قُبلت 60٪ إجمالاً في 2023`]),
      detail: `${t([
        "Official IRCC figures, by country of residence (top-10 countries published). Newer country-by-country approval rates have not been published in this dashboard — check IRCC for the latest.",
        "Official IRCC figures, rehne walay mulk ke hisab se (top-10 mulk published hain). Is dashboard mein nayi country-by-country approval rates publish nahi huin — latest ke liye IRCC check karein.",
        "سرکاری IRCC اعداد، رہائش کے ملک کے حساب سے (ٹاپ 10 ممالک شائع ہیں)۔ اس ڈیش بورڈ میں نئی ملک بہ ملک منظوری شرحیں شائع نہیں ہوئیں — تازہ ترین کے لیے IRCC چیک کریں۔",
        "أرقام IRCC الرسمية، حسب بلد الإقامة (أعلى 10 دول منشورة). لم تُنشر معدلات قبول أحدث لكل بلد في هذه اللوحة — تحقق من IRCC للأحدث.",
      ])} ${caveat}`,
      source: "IRCC / canada.ca dashboard, data extracted 26 Feb 2024 · checked 18 Dec 2026",
      url: CANADA_URL, official: true,
    };
  }
  if (dest === "United States" && ["visit", "business", "medical", "transit"].includes(door)) {
    const byNationality = US_B_REFUSED_FY2025[ctx.nationality];
    return {
      headline: byNationality !== undefined
        ? t([`USA visitor (B) visas: ${byNationality}% refused for ${ctx.nationality} nationals (fiscal year 2025)`,
             `USA visitor (B) visas: ${ctx.nationality} nationals ke liye ${byNationality}% refused (fiscal year 2025)`,
             `امریکا وزٹر (B) ویزے: ${ctx.nationality} شہریوں کے لیے ${byNationality}٪ مسترد (مالی سال 2025)`,
             `تأشيرات زائر أمريكا (B): رُفضت ${byNationality}٪ لمواطني ${ctx.nationality} (السنة المالية 2025)`])
        : t([`USA publishes visitor-visa refusal rates by nationality every year — open the official table for ${ctx.nationality || "your nationality"}`,
             `USA har saal nationality ke hisab se visitor-visa refusal rates publish karta hai — ${ctx.nationality || "apni nationality"} ke liye official table kholein`,
             `امریکا ہر سال قومیت کے حساب سے وزٹر ویزا مسترد شرحیں شائع کرتا ہے — ${ctx.nationality || "اپنی قومیت"} کے لیے سرکاری جدول کھولیں`,
             `تنشر أمريكا كل سنة معدلات رفض تأشيرة الزائر حسب الجنسية — افتح الجدول الرسمي لـ${ctx.nationality || "جنسيتك"}`]),
      detail: `${t([
        "Official U.S. Department of State adjusted refusal rate for B (tourist/business) visas only, counted by nationality. It does not cover student (F) or work visas — the USA does not publish a refusal rate by nationality for those.",
        "Official U.S. Department of State adjusted refusal rate sirf B (tourist/business) visas ke liye hai, nationality ke hisab se. Yeh student (F) ya work visas ko cover nahi karta — USA un ke liye nationality-wise refusal rate publish nahi karta.",
        "سرکاری امریکی محکمہ خارجہ کی ایڈجسٹ شدہ مسترد شرح صرف B (سیاح/کاروبار) ویزوں کے لیے ہے، قومیت کے حساب سے۔ یہ طالب علم (F) یا ورک ویزوں کو شامل نہیں کرتی — امریکا ان کے لیے قومیت وار شرح شائع نہیں کرتا۔",
        "معدل الرفض المعدّل الرسمي لوزارة الخارجية الأمريكية لتأشيرات B (سياحة/أعمال) فقط، حسب الجنسية. لا يشمل تأشيرات الطالب (F) أو العمل — أمريكا لا تنشر معدل رفض حسب الجنسية لها.",
      ])} ${caveat}`,
      source: "U.S. Department of State (travel.state.gov), FY2025 table · checked 18 Dec 2026",
      url: byNationality !== undefined ? US_URL : US_METHOD_URL, official: true,
    };
  }
  if (dest === "United Kingdom") {
    return {
      headline: t([
        "UK publishes visa outcomes by nationality and route in its official statistics datasets",
        "UK apni official statistics datasets mein nationality aur route ke hisab se visa outcomes publish karta hai",
        "برطانیہ اپنے سرکاری شماریات ڈیٹا سیٹس میں قومیت اور راستے کے حساب سے ویزا نتائج شائع کرتا ہے",
        "تنشر بريطانيا نتائج التأشيرات حسب الجنسية والمسار في مجموعات إحصاءاتها الرسمية",
      ]),
      detail: `${t([
        "We have not loaded an exact nationality ratio for the UK here, so we will not guess one. Open the official Home Office statistics and check the Vis_D02 dataset for your nationality and route (visit / study / work).",
        "Hum ne yahan UK ke liye exact nationality ratio load nahi kiya, is liye guess nahi karenge. Official Home Office statistics kholein aur apni nationality aur route (visit / study / work) ke liye Vis_D02 dataset check karein.",
        "ہم نے یہاں برطانیہ کے لیے درست قومیت تناسب لوڈ نہیں کیا، اس لیے اندازہ نہیں لگائیں گے۔ سرکاری ہوم آفس شماریات کھولیں اور اپنی قومیت اور راستے (وزٹ / اسٹڈی / ورک) کے لیے Vis_D02 ڈیٹا سیٹ چیک کریں۔",
        "لم نحمّل هنا نسبة جنسية دقيقة لبريطانيا، فلن نخمّن. افتح إحصاءات وزارة الداخلية الرسمية وتحقق من مجموعة Vis_D02 لجنسيتك ومسارك (زيارة / دراسة / عمل).",
      ])} ${caveat}`,
      source: "UK Home Office immigration system statistics (gov.uk) · checked 18 Dec 2026",
      url: UK_STATS_URL, official: true,
    };
  }
  return {
    headline: t([
      dest === "any"
        ? "Visa ratio depends on the destination — choose a country to see its official ratio where one is published"
        : `No verified official visa ratio loaded for ${dest} yet`,
      dest === "any"
        ? "Visa ratio destination par depend karta hai — mulk choose karein taake jahan official ratio publish hai wahan dikhayein"
        : `${dest} ke liye abhi verified official visa ratio load nahi hai`,
      dest === "any"
        ? "ویزا تناسب منزل پر منحصر ہے — ملک منتخب کریں تاکہ جہاں سرکاری تناسب شائع ہے وہاں دکھائیں"
        : `${dest} کے لیے ابھی تصدیق شدہ سرکاری ویزا تناسب لوڈ نہیں ہے`,
      dest === "any"
        ? "نسبة التأشيرة تعتمد على الوجهة — اختر بلداً لترى النسبة الرسمية حيث تُنشر"
        : `لا نسبة تأشيرة رسمية موثقة محمّلة لـ${dest} بعد`,
    ]),
    detail: `${t([
      "Many governments do not publish approval/refusal ratios by nationality. Anyone who gives you an exact percentage without an official source is guessing or selling something. We show a ratio only when a government published it.",
      "Bohat si governments nationality ke hisab se approval/refusal ratios publish nahi kartin. Jo banda official source ke baghair exact percentage de, woh guess kar raha hai ya kuch bech raha hai. Hum ratio sirf tab dikhate hain jab government ne publish kiya ho.",
      "بہت سی حکومتیں قومیت کے حساب سے منظوری/مسترد تناسب شائع نہیں کرتیں۔ جو شخص سرکاری ماخذ کے بغیر درست فیصد دے، وہ اندازہ لگا رہا ہے یا کچھ بیچ رہا ہے۔ ہم تناسب صرف تب دکھاتے ہیں جب حکومت نے شائع کیا ہو۔",
      "كثير من الحكومات لا تنشر نسب قبول/رفض حسب الجنسية. من يعطيك نسبة دقيقة دون مصدر رسمي يخمّن أو يبيع شيئاً. نعرض النسبة فقط عندما تنشرها حكومة.",
    ])} ${caveat}`,
    source: t(["No official ratio loaded — honest empty state", "Official ratio load nahi — sachhi khaali halat", "سرکاری تناسب لوڈ نہیں — سچی خالی حالت", "لا نسبة رسمية محمّلة — حالة فارغة صادقة"]),
    url: "", official: false,
  };
}

export function VisaRatioCard(props: { lang: Lang; ctx: GlobalContext; door: string }) {
  const t = (q: Quad) => pick(props.lang, q);
  const ratio = visaRatioFor(props.ctx, props.door, t);
  return (
    <section className="rounded-3xl border-2 border-[#1d4ed8]/30 bg-[var(--surface)] p-4 shadow-sm sm:p-5"
      aria-label={t(["Official visa ratio", "Official visa ratio", "سرکاری ویزا تناسب", "نسبة التأشيرة الرسمية"])}>
      <h3 className="flex items-center gap-2 text-lg font-extrabold">
        <Globe2 className="text-[var(--gold)]" aria-hidden />
        {t(["Visa ratio — official figures only", "Visa ratio — sirf official figures", "ویزا تناسب — صرف سرکاری اعداد", "نسبة التأشيرة — أرقام رسمية فقط"])}
      </h3>
      <p className="mt-2 text-xl font-extrabold leading-snug">{ratio.headline}</p>
      <p className="mt-2 flex items-start gap-2 text-base leading-relaxed text-[var(--dim)]">
        <TriangleAlert size={20} className="mt-0.5 shrink-0 text-[var(--amber)]" aria-hidden />
        <span>{ratio.detail}</span>
      </p>
      {ratio.url && <DeadlineFeeBox facts={OFFICIAL_INFO_LINK_FACTS} lang={props.lang} compact className="mt-3" />}
      {ratio.url && (<a href={ratio.url} target="_blank" rel="noreferrer"
        aria-label={`${t(["Open official statistics source", "Official statistics source kholein", "سرکاری شماریات ماخذ کھولیں", "افتح مصدر الإحصاءات الرسمي"])}: ${ratio.url.replace(/^https?:\/\//, "")}`}
        className="mt-3 flex min-h-[56px] items-center justify-between gap-3 rounded-2xl border-2 border-[#1d4ed8] px-4 py-3 font-extrabold dark:border-[#a67c1f]">
        <span>
          {t(["Check the official statistics yourself", "Official statistics khud check karein", "سرکاری شماریات خود چیک کریں", "تحقق من الإحصاءات الرسمية بنفسك"])}
          <span className="block text-sm font-bold text-[var(--dim)]" dir="ltr">{ratio.url.replace(/^https?:\/\//, "").replace(/\/$/, "")}</span>
        </span>
        <ExternalLink size={22} className="shrink-0" aria-hidden />
      </a>)}
      <StructuredText text={ratio.source} heading="Source" className="mt-2 text-sm text-[var(--dim)]" />
    </section>
  );
}

/* ---------- Easy country picker: search + big tap targets ---------- */
export function CountryPicker(props: {
  lang: Lang;
  countries: string[];
  value: string;
  onPick: (country: string) => void;
  searchLabel: Quad;
}) {
  const t = (q: Quad) => pick(props.lang, q);
  const [query, setQuery] = useState("");
  /* Common destination/origin countries first (alphabetical — no
     country is the assumed default, 25 Dec 2026), then the rest
     alphabetical, with search. The selected country is pinned
     first. Pinned names only appear when in this list. */
  const { pinned, rest } = useMemo(() => {
    /* Alphabetical mix of common destination AND origin countries
       (UI/UX check 25 Dec 2026): this list is shown when the user
       tells us THEIR country, so big origin countries (India,
       Bangladesh, Philippines…) belong here too — not only
       destinations, and no one country is favoured. */
    const COMMON = ["Australia", "Bangladesh", "Canada", "China", "France", "Germany",
      "India", "Indonesia", "Italy", "Japan", "Malaysia", "Nepal", "Netherlands",
      "Nigeria", "Pakistan", "Philippines", "Qatar", "Saudi Arabia", "South Korea",
      "Spain", "Sri Lanka", "Turkey (Türkiye)", "United Arab Emirates",
      "United Kingdom", "United States", "Vietnam"];
    const q = query.trim().toLowerCase();
    const match = (c: string) => !q || c.toLowerCase().includes(q);
    const pinnedList = COMMON.filter((c) => props.countries.includes(c) && match(c));
    if (props.value && props.countries.includes(props.value) && match(props.value)) {
      const i = pinnedList.indexOf(props.value);
      if (i > 0) pinnedList.splice(i, 1);
      if (i !== 0) pinnedList.unshift(props.value);
    }
    const restList = [...props.countries]
      .filter((c) => !pinnedList.includes(c) && match(c))
      .sort((a, b) => a.localeCompare(b));
    return { pinned: pinnedList, rest: restList };
  }, [props.countries, props.value, query]);
  const list = [...pinned, ...rest];
  /* Performance (27 Dec 2026): render the first chunk only — 197
     photo+flag buttons at once made typing/scrolling jank on cheap
     phones. Search narrows instantly; "Show more" reveals the rest
     in chunks. Nothing is removed, every country stays reachable. */
  const PAGE = 48;
  const [shown, setShown] = useState(PAGE);
  useEffect(() => { setShown(PAGE); }, [query, props.countries]);
  const visible = list.slice(0, shown);
  return (
    <div>
      <label className="flex min-h-[60px] items-center gap-3 rounded-2xl border-2 border-[var(--border)] bg-[var(--surface)] px-4 py-3">
        <Search size={24} aria-hidden className="shrink-0 text-[var(--dim)]" />
        <span className="sr-only">{t(props.searchLabel)}</span>
        <input value={query} onChange={(e) => setQuery(e.target.value)}
          placeholder={t(props.searchLabel)} aria-label={t(props.searchLabel)}
          className="country-search-input w-full bg-transparent text-lg font-semibold outline-none" />
      </label>
      <div className="mt-3 max-h-[52vh] overflow-y-auto pe-1" role="listbox" aria-label={t(props.searchLabel)}>
        {pinned.length > 0 && !query.trim() && (
          <p className="pb-1.5 pt-1 text-sm font-bold text-[var(--dim)]">
            {t(["Common countries", "Aam mulk", "عام ملک", "دول شائعة"])}
          </p>
        )}
        <div className="grid gap-2 sm:grid-cols-2">
        {visible.map((c) => (
          <button key={c} type="button" role="option" aria-selected={props.value === c}
            onClick={() => props.onPick(c)} aria-label={c}
            className={`cv-auto-sm flex min-h-[60px] items-center gap-3 rounded-2xl border-2 px-4 py-3 text-left text-lg font-extrabold ${props.value === c ? "border-[#a67c1f] bg-[#a67c1f]/12" : "border-[var(--border)] bg-[var(--surface)]"}`}>
            {/* Every country shows its famous-place photo (region photo
                only as a never-blank fallback for an unknown name). */}
            <PhotoImg src={countryPhoto(c) ?? REGION_PHOTOS[regionOf(c)?.id ?? ""] ?? ""} alt="" aria-hidden loading="lazy" decoding="async"
              onError={(e) => {
                const img = e.currentTarget;
                const fallback = REGION_PHOTOS[regionOf(c)?.id ?? ""];
                if (fallback && img.src !== new URL(fallback, window.location.href).href) img.src = fallback;
                else img.style.visibility = "hidden";
              }}
              className="h-12 w-12 shrink-0 rounded-xl bg-[var(--surface2)] object-cover" />
            <FlagCircle iso={countryIso(c)} fallback={flagEmoji(c)} size={32} className="ring-1 ring-[var(--border)]" />
            <span className="min-w-0 flex-1">{c}</span>
            <span aria-hidden className="shrink-0 text-xl font-extrabold text-[var(--teal)]">→</span>
          </button>
        ))}
        </div>
        {list.length > visible.length && (
          <button type="button" onClick={() => setShown((n) => n + PAGE * 2)}
            className="mt-2 flex min-h-[52px] w-full items-center justify-center rounded-2xl border-2 border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-base font-extrabold">
            {t(["Show more — countries & territories", "Aur dikhayein — countries & territories", "مزید دکھائیں — ممالک و علاقے", "عرض المزيد — دول وأقاليم"])}
            {" "}({visible.length} / {list.length})
          </button>
        )}
        {list.length === 0 && (
          <p className="p-3 text-base font-semibold text-[var(--dim)]">
            {t(["No country with that name. Check the spelling, or clear the search.", "Is naam ka koi mulk nahi. Spelling check karein, ya search saaf karein.", "اس نام کا کوئی ملک نہیں۔ املا چیک کریں، یا سرچ صاف کریں۔", "لا بلد بهذا الاسم. تحقق من الإملاء، أو امسح البحث."])}
          </p>
        )}
      </div>
    </div>
  );
}


/* ------------------------------------------------------------------
   Easy country change (27 Dec 2026, owner: "kisi be country ko
   select kar dia chay current jis ma hum hain or passport wali ya
   jidr jana ha to agr un ma sa kisi ko be change krna ha to easily
   ho ska ya both confusing ha back ma confuse kr raha ha").
   One always-visible bar with the three countries. Tap a chip ->
   picker opens for THAT country only -> pick -> done, same screen,
   every other answer preserved. Back is never needed to change a
   country, and Cancel changes nothing.
   ------------------------------------------------------------------ */
export type CountrySlot = "residence" | "passport" | "destination";

export function CountryChangeBar(props: {
  lang: Lang;
  ctx: GlobalContext;
  onChange: (next: GlobalContext) => void;
  /* Hajj/Umrah destination is Saudi Arabia — that chip is shown but
     not changeable there; residence/passport still are. */
  lockDestination?: boolean;
  sticky?: boolean;
}) {
  const t = (q: Quad) => pick(props.lang, q);
  const [open, setOpen] = useState<CountrySlot | null>(null);
  const [done, setDone] = useState("");
  /* Confirmation shows briefly, then clears so it never lingers on
     later screens. */
  useEffect(() => {
    if (!done) return;
    const id = setTimeout(() => setDone(""), 6000);
    return () => clearTimeout(id);
  }, [done]);
  const { ctx } = props;
  const slots: { id: CountrySlot; label: Quad; value: string; search: Quad }[] = [
    { id: "residence",
      label: ["I live in", "Main yahan hoon", "میں یہاں ہوں", "أقيم في"],
      value: ctx.residence,
      search: ["Search country you live in…", "Rehne wala mulk search karein…", "رہنے والا ملک تلاش کریں…", "ابحث عن بلد إقامتك…"] },
    { id: "passport",
      label: ["Passport", "Passport", "پاسپورٹ", "الجواز"],
      value: ctx.nationality,
      search: ["Search passport country…", "Passport wala mulk search karein…", "پاسپورٹ والا ملک تلاش کریں…", "ابحث عن بلد الجواز…"] },
    { id: "destination",
      label: ["Going to", "Jana hai", "جانا ہے", "أذهب إلى"],
      value: ctx.destination === "any" ? "" : ctx.destination,
      search: ["Search destination country…", "Jana wala mulk search karein…", "جانے والا ملک تلاش کریں…", "ابحث عن بلد الوجهة…"] },
  ];
  const pickCountry = (slot: CountrySlot, country: string) => {
    const next: GlobalContext = slot === "residence"
      ? { ...ctx, residence: country, region: regionOf(country)?.id ?? ctx.region }
      : slot === "passport"
      ? { ...ctx, nationality: country }
      : { ...ctx, destination: country, destinationRegion: regionOf(country)?.id ?? "" };
    props.onChange(next);
    setOpen(null);
    const slotLabel = t(slots.find((s) => s.id === slot)?.label ?? slots[0]!.label);
    const shown = country === "any" ? t(["Any country", "Koi bhi mulk", "کوئی بھی ملک", "أي بلد"]) : country;
    setDone(t([`Done: ${slotLabel} is now ${shown}. Your other answers are unchanged.`,
      `Ho gaya: ${slotLabel} ab ${shown} hai. Baaki jawab wohi hain.`,
      `ہو گیا: ${slotLabel} اب ${shown} ہے۔ باقی جواب وہی ہیں۔`,
      `تم: ${slotLabel} الآن ${shown}. إجاباتك الأخرى كما هي.`]));
  };
  const openSlot = slots.find((s) => s.id === open);
  return (
    <div className={props.sticky ? "app-topbar rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-2 shadow-sm" : ""}>
      <div className="grid grid-cols-3 gap-1.5" role="group"
        aria-label={t(["Your countries — tap one to change only that country", "Aap ke mulk — sirf wohi mulk badalne ke liye us par tap karein", "آپ کے ملک — صرف وہی ملک بدلنے کے لیے اس پر ٹیپ کریں", "بلدانك — اضغط واحداً لتغيير ذلك البلد فقط"])}>
        {slots.map((s) => {
          const locked = s.id === "destination" && props.lockDestination;
          return (
            <button key={s.id} type="button" disabled={locked}
              aria-expanded={open === s.id}
              aria-label={locked
                ? `${t(s.label)}: ${s.value} — ${t(["fixed for Hajj/Umrah", "Hajj/Umrah ke liye fixed hai", "حج/عمرہ کے لیے مقرر ہے", "ثابت للحج/العمرة"])}`
                : `${t(["Change", "Badlein", "بدلیں", "غيّر"])} — ${t(s.label)}: ${s.value || t(["not chosen yet", "abhi choose nahi kiya", "ابھی منتخب نہیں کیا", "لم يُختر بعد"])}`}
              onClick={() => { setDone(""); setOpen(open === s.id ? null : s.id); }}
              className={`flex min-h-[56px] min-w-0 flex-col items-start justify-center gap-0.5 rounded-xl border-2 px-2 py-1.5 text-left ${open === s.id ? "border-[#a67c1f] bg-[#a67c1f]/10" : "border-[var(--border)] bg-[var(--surface)]"} ${locked ? "opacity-70" : ""}`}>
              <span className="flex w-full items-center gap-1 text-[11px] font-extrabold uppercase tracking-wide text-[var(--dim)]">
                <span className="min-w-0 flex-1 truncate">{t(s.label)}</span>
                {!locked && <span aria-hidden className="shrink-0 text-[13px] font-extrabold text-[var(--accent)]">✎</span>}
              </span>
              <span className="flex w-full min-w-0 items-center gap-1.5">
                {s.value && <FlagCircle iso={countryIso(s.value)} fallback={flagEmoji(s.value)} size={18} className="shrink-0 ring-1 ring-[var(--border)]" />}
                <span className="min-w-0 flex-1 truncate text-[13px] font-extrabold leading-tight">
                  {s.value || (s.id === "destination"
                    ? t(["Any country", "Koi bhi mulk", "کوئی بھی ملک", "أي بلد"])
                    : t(["Choose", "Choose karein", "منتخب کریں", "اختر"]))}
                </span>
              </span>
            </button>
          );
        })}
      </div>
      {done && !open && (
        <p role="status" className="mt-1.5 rounded-xl bg-[#15803d]/10 px-3 py-2 text-sm font-extrabold">✓ {done}</p>
      )}
      {openSlot && (
        <div className="mt-2 rounded-2xl border-2 border-[#a67c1f]/60 bg-[var(--surface)] p-3">
          <p className="text-base font-extrabold leading-snug">
            {t([`Change only this: ${t(openSlot.label)}`, `Sirf ye badlein: ${t(openSlot.label)}`, `صرف یہ بدلیں: ${t(openSlot.label)}`, `غيّر هذا فقط: ${t(openSlot.label)}`])}
            {openSlot.value ? ` — ${openSlot.value}` : ""}
          </p>
          <p className="mt-0.5 text-sm font-semibold text-[var(--dim)]">
            {t(["Pick the new country below. Nothing else changes — your other answers stay as they are.",
              "Neeche naya mulk choose karein. Aur kuch nahi badlega — baaki jawab wohi rahenge.",
              "نیچے نیا ملک منتخب کریں۔ اور کچھ نہیں بدلے گا — باقی جواب وہی رہیں گے۔",
              "اختر البلد الجديد أدناه. لن يتغير شيء آخر — إجاباتك الأخرى تبقى كما هي."])}
          </p>
          {openSlot.id === "destination" && ctx.destination !== "any" && (
            <button type="button" onClick={() => pickCountry("destination", "any")}
              aria-label={t(["Going to: any country", "Jana hai: koi bhi mulk", "جانا ہے: کوئی بھی ملک", "أذهب إلى: أي بلد"])}
              className="mt-2 flex min-h-[52px] w-full items-center gap-3 rounded-2xl border-2 border-[var(--border)] bg-[var(--surface)] px-4 py-2.5 text-left text-base font-extrabold">
              <span aria-hidden className="text-2xl">🌍</span>
              {t(["Any country — show me all options", "Koi bhi mulk — saaray options dikhayein", "کوئی بھی ملک — سارے آپشنز دکھائیں", "أي بلد — أرني كل الخيارات"])}
            </button>
          )}
          <div className="mt-2">
            <CountryPicker lang={props.lang} value={openSlot.value} countries={ALL_COUNTRIES_SORTED}
              searchLabel={openSlot.search}
              onPick={(c) => pickCountry(openSlot.id, c)} />
          </div>
          <button type="button" onClick={() => setOpen(null)}
            aria-label={t(["Cancel — change nothing", "Cancel — kuch na badlein", "منسوخ — کچھ نہ بدلیں", "إلغاء — لا تغيّر شيئاً"])}
            className="mt-2 flex min-h-[52px] w-full items-center justify-center rounded-2xl border-2 border-[var(--border-strong)] bg-[var(--surface)] px-4 py-2.5 text-base font-extrabold">
            {t(["Cancel — change nothing", "Cancel — kuch na badlein", "منسوخ — کچھ نہ بدلیں", "إلغاء — لا تغيّر شيئاً"])}
          </button>
        </div>
      )}
    </div>
  );
}


/** The university directory (Hipo list) names some countries differently
 *  from our country list (e.g. "Turkey", "Czech Republic",
 *  "Korea, Republic of"). Match a chosen destination to the directory's
 *  own country name so suitable universities for that specific country
 *  are found instead of an empty list. Returns null when the directory
 *  has no such country — the UI then says so honestly. */
const DIRECTORY_COUNTRY_ALIASES: Record<string, string[]> = {
  "Turkey (Türkiye)": ["Turkiye", "Turkey"],
  "Vatican City": ["Holy See (Vatican City State)"],
  "Taiwan": ["Taiwan, Province of China"],
  "Czechia": ["Czech Republic"],
  "South Korea": ["Korea, Republic of", "South Korea"],
  "North Korea": ["Korea, Democratic People's Republic of", "North Korea"],
  "Russia": ["Russian Federation"],
  "Iran": ["Iran, Islamic Republic of"],
  "Vietnam": ["Viet Nam"],
  "Syria": ["Syrian Arab Republic"],
  "Moldova": ["Moldova, Republic of"],
  "Tanzania": ["Tanzania, United Republic of"],
  "Venezuela": ["Venezuela, Bolivarian Republic of"],
  "Bolivia": ["Bolivia, Plurinational State of"],
  "North Macedonia": ["North Macedonia", "Macedonia, the Former Yugoslav Republic Of", "Macedonia"],
  "Palestine": ["Palestine, State of"],
  "Laos": ["Lao People's Democratic Republic"],
  "Brunei": ["Brunei Darussalam"],
  "Cabo Verde": ["Cape Verde", "Cabo Verde"],
  "Eswatini": ["Eswatini", "Swaziland"],
  "Micronesia": ["Micronesia, Federated States of"],
  "Congo": ["Congo", "Congo, The Democratic Republic of the"],
  "United States": ["United States"],
  "United Kingdom": ["United Kingdom"],
};

export function directoryCountryFor(destination: string, directoryCountries: string[]): string | null {
  if (!destination || destination === "any") return null;
  const byLower = new Map(directoryCountries.map((c) => [c.toLowerCase(), c]));
  const candidates = [
    destination,
    destination.replace(/\s*\([^)]*\)\s*$/, "").trim(),
    ...(DIRECTORY_COUNTRY_ALIASES[destination] ?? []),
  ];
  for (const candidate of candidates) {
    const hit = byLower.get(candidate.toLowerCase());
    if (hit) return hit;
  }
  const core = (candidates[1] ?? destination).toLowerCase();
  return directoryCountries.find((c) => c.toLowerCase().startsWith(`${core},`)) ?? null;
}

export function globalSummary(ctx: GlobalContext, t: (q: Quad) => string): string {
  const destRegion = ctx.destination !== "any" ? regionOf(ctx.destination) : null;
  const dest = ctx.destination === "any"
    ? t(["any country", "koi bhi mulk", "کوئی بھی ملک", "أي بلد"])
    : destRegion ? `${ctx.destination} (${t(destRegion.label)})` : ctx.destination;
  return t([
    `${ctx.nationality || "?"} passport · living in ${ctx.residence || "?"} · going to ${dest}`,
    `${ctx.nationality || "?"} passport · ${ctx.residence || "?"} mein rehte hain · ${dest} jana hai`,
    `${ctx.nationality || "?"} پاسپورٹ · ${ctx.residence || "?"} میں رہتے ہیں · ${dest} جانا ہے`,
    `جواز ${ctx.nationality || "?"} · يقيم في ${ctx.residence || "?"} · يريد الذهاب إلى ${dest}`,
  ]);
}

/** True when a listing's own eligibility text restricts it to Pakistani
 *  nationals/citizens — such a route must not be shown as apply-able to
 *  another nationality. The official site may have a route for them. */
export function isPakistanOnlyText(text: string): boolean {
  return /pakistani (national|citizen|teacher|applicant)/i.test(text)
    || /pakistan\/aj&?k national/i.test(text)
    || /only for pakistan/i.test(text);
}

/* ---------- Professional themes: every region & country its own ----------
   Owner order 21 Dec 2026: each page has its own professional theme —
   purpose pages, region pages and country pages (flag + flag colours) —
   while the whole software stays one calm professional family.
   `primary` is always dark enough for white text; `accent` is the flag's
   second colour; `soft` is a light tint for panels behind dark text. */
export interface PlaceTheme { primary: string; accent: string; soft: string }

export const REGION_THEMES: Record<string, PlaceTheme> = {
  "south-asia": { primary: "#14532d", accent: "#d9a441", soft: "#e7f2e9" },
  "southeast-asia": { primary: "#0f5f54", accent: "#e0a458", soft: "#e2f0ec" },
  "east-asia": { primary: "#7f1d2d", accent: "#2b4c7e", soft: "#f6e8ea" },
  "central-asia-caucasus": { primary: "#0e5a6d", accent: "#d9a441", soft: "#e2eff2" },
  "middle-east-gulf": { primary: "#0b3d2e", accent: "#c9a227", soft: "#e6efe9" },
  "europe": { primary: "#1e3a5f", accent: "#d9b45c", soft: "#e6ecf4" },
  "africa": { primary: "#7c3f16", accent: "#1e6b4f", soft: "#f5ece3" },
  "north-america": { primary: "#1f3557", accent: "#b3261e", soft: "#e7ecf3" },
  "latin-america-caribbean": { primary: "#8a3324", accent: "#177e70", soft: "#f6ebe6" },
  "oceania-pacific": { primary: "#0d4d6b", accent: "#2aa7a0", soft: "#e2eff4" },
};
export const regionTheme = (regionId: string): PlaceTheme =>
  REGION_THEMES[regionId] ?? { primary: "#1d4ed8", accent: "#d9b45c", soft: "#e4eef0" };

/* ISO 3166-1 alpha-2 codes for flag emoji (regional indicator pairs). */
const COUNTRY_ISO: Record<string, string> = Object.fromEntries(
  ("Afghanistan:AF|Albania:AL|Algeria:DZ|Andorra:AD|Angola:AO|Antigua and Barbuda:AG|Argentina:AR|Armenia:AM|Australia:AU|Austria:AT|Azerbaijan:AZ|Bahamas:BS|Bahrain:BH|Bangladesh:BD|Barbados:BB|Belarus:BY|Belgium:BE|Belize:BZ|Benin:BJ|Bhutan:BT|Bolivia:BO|Bosnia and Herzegovina:BA|Botswana:BW|Brazil:BR|Brunei:BN|Bulgaria:BG|Burkina Faso:BF|Burundi:BI|Cabo Verde:CV|Cambodia:KH|Cameroon:CM|Canada:CA|Central African Republic:CF|Chad:TD|Chile:CL|China:CN|Colombia:CO|Comoros:KM|Congo:CG|Côte d'Ivoire:CI|Costa Rica:CR|Croatia:HR|Cuba:CU|Cyprus:CY|Czechia:CZ|Denmark:DK|Djibouti:DJ|Dominica:DM|Dominican Republic:DO|Ecuador:EC|Egypt:EG|El Salvador:SV|Equatorial Guinea:GQ|Eritrea:ER|Estonia:EE|Eswatini:SZ|Ethiopia:ET|Fiji:FJ|Finland:FI|France:FR|Gabon:GA|Gambia:GM|Georgia:GE|Germany:DE|Ghana:GH|Greece:GR|Grenada:GD|Guatemala:GT|Guinea:GN|Guinea-Bissau:GW|Guyana:GY|Haiti:HT|Honduras:HN|Hong Kong:HK|Hungary:HU|Iceland:IS|India:IN|Indonesia:ID|Iran:IR|Iraq:IQ|Ireland:IE|Israel:IL|Italy:IT|Jamaica:JM|Japan:JP|Jordan:JO|Kazakhstan:KZ|Kenya:KE|Kiribati:KI|Kosovo:XK|Kuwait:KW|Kyrgyzstan:KG|Laos:LA|Latvia:LV|Lebanon:LB|Lesotho:LS|Liberia:LR|Libya:LY|Liechtenstein:LI|Lithuania:LT|Luxembourg:LU|Madagascar:MG|Malawi:MW|Malaysia:MY|Maldives:MV|Mali:ML|Malta:MT|Marshall Islands:MH|Mauritania:MR|Mauritius:MU|Mexico:MX|Micronesia:FM|Moldova:MD|Monaco:MC|Mongolia:MN|Montenegro:ME|Morocco:MA|Mozambique:MZ|Myanmar:MM|Namibia:NA|Nauru:NR|Nepal:NP|Netherlands:NL|New Zealand:NZ|Nicaragua:NI|Niger:NE|Nigeria:NG|North Korea:KP|North Macedonia:MK|Norway:NO|Oman:OM|Pakistan:PK|Palau:PW|Palestine:PS|Panama:PA|Papua New Guinea:PG|Paraguay:PY|Peru:PE|Philippines:PH|Poland:PL|Portugal:PT|Qatar:QA|Romania:RO|Russia:RU|Rwanda:RW|Saint Kitts and Nevis:KN|Saint Lucia:LC|Saint Vincent and the Grenadines:VC|Samoa:WS|San Marino:SM|Sao Tome and Principe:ST|Saudi Arabia:SA|Senegal:SN|Serbia:RS|Seychelles:SC|Sierra Leone:SL|Singapore:SG|Slovakia:SK|Slovenia:SI|Solomon Islands:SB|Somalia:SO|South Africa:ZA|South Korea:KR|South Sudan:SS|Spain:ES|Sri Lanka:LK|Sudan:SD|Suriname:SR|Sweden:SE|Switzerland:CH|Syria:SY|Taiwan:TW|Tajikistan:TJ|Tanzania:TZ|Thailand:TH|Timor-Leste:TL|Togo:TG|Tonga:TO|Trinidad and Tobago:TT|Tunisia:TN|Turkey (Türkiye):TR|Turkmenistan:TM|Tuvalu:TV|Uganda:UG|Ukraine:UA|United Arab Emirates:AE|United Kingdom:GB|United States:US|Uruguay:UY|Uzbekistan:UZ|Vanuatu:VU|Vatican City:VA|Venezuela:VE|Vietnam:VN|Yemen:YE|Zambia:ZM|Zimbabwe:ZW")
    .split("|").map((pair) => { const i = pair.lastIndexOf(":"); return [pair.slice(0, i), pair.slice(i + 1)]; }),
);

export function flagEmoji(country: string): string {
  const iso = COUNTRY_ISO[country];
  if (!iso || iso.length !== 2) return "🌍";
  return String.fromCodePoint(...[...iso].map((c) => 0x1f1e6 + c.charCodeAt(0) - 65));
}

/** ISO 3166-1 alpha-2 code for a country in our list ("" if unknown).
 *  Used to load the real flag image on country cards. */
export function countryIso(country: string): string {
  return COUNTRY_ISO[country] ?? "";
}

/* Flag-colour themes for the most-chosen destinations; every other
   country uses its region theme with its own flag, so each country page
   is still clearly its own. */
const COUNTRY_THEMES: Record<string, PlaceTheme> = {
  "Germany": { primary: "#1a1a1a", accent: "#dd0000", soft: "#f3ecec" },
  "United Kingdom": { primary: "#1e2a5a", accent: "#c8102e", soft: "#e8ebf4" },
  "United States": { primary: "#1f3557", accent: "#b22234", soft: "#e7ecf3" },
  "Canada": { primary: "#8f1d22", accent: "#d80621", soft: "#f7e8e9" },
  "Australia": { primary: "#0d2c54", accent: "#e8a33d", soft: "#e6ecf4" },
  "New Zealand": { primary: "#123a5f", accent: "#c8102e", soft: "#e6eef4" },
  "Saudi Arabia": { primary: "#0b3d2e", accent: "#c9a227", soft: "#e6efe9" },
  "United Arab Emirates": { primary: "#0b3d2e", accent: "#c8102e", soft: "#e8f0ea" },
  "Qatar": { primary: "#5c0e2e", accent: "#8a1538", soft: "#f4e7ec" },
  "Kuwait": { primary: "#14532d", accent: "#c8102e", soft: "#e8f0ea" },
  "Oman": { primary: "#7f1d2d", accent: "#1e6b4f", soft: "#f4e9ea" },
  "Bahrain": { primary: "#8f1d22", accent: "#ce1126", soft: "#f7e8e9" },
  "Turkey (Türkiye)": { primary: "#8f1016", accent: "#e30a17", soft: "#f7e7e8" },
  "Italy": { primary: "#14532d", accent: "#cd212a", soft: "#e8f0ea" },
  "France": { primary: "#1e2a5a", accent: "#c8102e", soft: "#e8ebf4" },
  "Spain": { primary: "#8f1016", accent: "#e8a33d", soft: "#f7ece6" },
  "Portugal": { primary: "#14532d", accent: "#c8102e", soft: "#e8f0ea" },
  "Netherlands": { primary: "#8a3c0e", accent: "#e87722", soft: "#f7ede3" },
  "Hungary": { primary: "#14532d", accent: "#c8102e", soft: "#e8f0ea" },
  "Poland": { primary: "#8f1016", accent: "#dc143c", soft: "#f7e7e8" },
  "Ireland": { primary: "#14532d", accent: "#e87722", soft: "#e9f1ea" },
  "Sweden": { primary: "#0d3a5f", accent: "#e8c33d", soft: "#e6eef4" },
  "Norway": { primary: "#7f1d2d", accent: "#00285e", soft: "#f2e9ec" },
  "Finland": { primary: "#0d3a5f", accent: "#2f6fb2", soft: "#e6eef4" },
  "Denmark": { primary: "#8f1016", accent: "#c60c30", soft: "#f7e7e8" },
  "Switzerland": { primary: "#8f1016", accent: "#da291c", soft: "#f7e7e8" },
  "Austria": { primary: "#8f1016", accent: "#ed2939", soft: "#f7e7e8" },
  "Belgium": { primary: "#1a1a1a", accent: "#e8c33d", soft: "#f3efe6" },
  "Greece": { primary: "#0d3a6b", accent: "#2f6fb2", soft: "#e6edf5" },
  "Czechia": { primary: "#1e3a5f", accent: "#c8102e", soft: "#e8ecf3" },
  "South Korea": { primary: "#1e2a5a", accent: "#c8102e", soft: "#e8ebf4" },
  "Japan": { primary: "#5c1220", accent: "#bc002d", soft: "#f5e8eb" },
  "China": { primary: "#8f1016", accent: "#e8c33d", soft: "#f7ece3" },
  "Malaysia": { primary: "#1e2a5a", accent: "#e8c33d", soft: "#e9ebf2" },
  "Thailand": { primary: "#1e2a5a", accent: "#c8102e", soft: "#e8ebf4" },
  "Singapore": { primary: "#8f1016", accent: "#ef3340", soft: "#f7e7e8" },
  "Indonesia": { primary: "#8f1016", accent: "#e70011", soft: "#f7e7e8" },
  "Philippines": { primary: "#1e2a5a", accent: "#e8c33d", soft: "#e9ebf2" },
  "Vietnam": { primary: "#8f1016", accent: "#e8c33d", soft: "#f7ece3" },
  "Pakistan": { primary: "#0b3d2e", accent: "#1e8a4c", soft: "#e6efe9" },
  "India": { primary: "#8a4a0e", accent: "#1e6b4f", soft: "#f6eee2" },
  "Bangladesh": { primary: "#14532d", accent: "#c8102e", soft: "#e8f0ea" },
  "Nepal": { primary: "#1e2a5a", accent: "#c8102e", soft: "#e8ebf4" },
  "Sri Lanka": { primary: "#5c2e0e", accent: "#e8a33d", soft: "#f5eee4" },
  "Egypt": { primary: "#5c1220", accent: "#c9a227", soft: "#f4ece2" },
  "Morocco": { primary: "#8f1016", accent: "#1e6b4f", soft: "#f4eae6" },
  "South Africa": { primary: "#14532d", accent: "#e8a33d", soft: "#e9f0e7" },
  "Nigeria": { primary: "#14532d", accent: "#1e8a4c", soft: "#e7f2e9" },
  "Kenya": { primary: "#1a1a1a", accent: "#1e6b4f", soft: "#ecefe9" },
  "Brazil": { primary: "#14532d", accent: "#e8c33d", soft: "#e9f1e4" },
  "Mexico": { primary: "#14532d", accent: "#c8102e", soft: "#e8f0ea" },
  "Russia": { primary: "#1e3a5f", accent: "#c8102e", soft: "#e8ecf3" },
  "Ukraine": { primary: "#0d3a6b", accent: "#e8c33d", soft: "#e8eef2" },
  "Kazakhstan": { primary: "#0e5a6d", accent: "#e8c33d", soft: "#e4eff0" },
  "Uzbekistan": { primary: "#0d4d6b", accent: "#1e8a4c", soft: "#e4eff2" },
  "Azerbaijan": { primary: "#0d4d6b", accent: "#1e8a4c", soft: "#e4eff2" },
  "Georgia": { primary: "#7f1d2d", accent: "#e70011", soft: "#f5e8ea" },
  "Iran": { primary: "#14532d", accent: "#c8102e", soft: "#e8f0ea" },
  "Iraq": { primary: "#1a1a1a", accent: "#1e6b4f", soft: "#ecefe9" },
  "Jordan": { primary: "#1a1a1a", accent: "#1e6b4f", soft: "#ecefe9" },
  "Cyprus": { primary: "#8a5a0e", accent: "#d57800", soft: "#f6efe2" },
  "Malta": { primary: "#8f1016", accent: "#cf142b", soft: "#f7e7e8" },
  "Romania": { primary: "#1e2a5a", accent: "#e8c33d", soft: "#e9ebf2" },
  "Bulgaria": { primary: "#14532d", accent: "#c8102e", soft: "#e8f0ea" },
  "Croatia": { primary: "#8f1016", accent: "#1e2a5a", soft: "#f2e9ec" },
  "Serbia": { primary: "#7f1d2d", accent: "#1e2a5a", soft: "#f2e9ec" },
  "Lithuania": { primary: "#14532d", accent: "#e8c33d", soft: "#e9f1e4" },
  "Latvia": { primary: "#6e1220", accent: "#9e1b32", soft: "#f4e8ea" },
  "Estonia": { primary: "#0d3a6b", accent: "#1a1a1a", soft: "#e7edf2" },
};

export function countryTheme(country: string): PlaceTheme & { flag: string } {
  const base = COUNTRY_THEMES[country] ?? regionTheme(regionOf(country)?.id ?? "");
  return { ...base, flag: flagEmoji(country) };
}
