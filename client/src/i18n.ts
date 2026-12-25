// Global-ready language foundation.
// Listing facts (ids, dates, fees, URLs) live in data files; only display text
// is translated here, so a new language = one more dictionary, no rebuild of data.
import { translateExtra } from "./i18n-extra";
import { translateMain } from "./i18n-main";
import { translateCompare } from "./i18n-compare";

export type Lang = "ur-roman" | "en" | "ur" | "ar"
  | "bn" | "id" | "hi" | "tr" | "fr" | "ha" | "ps" | "pa" | "sd" | "es"
  | "de" | "ja" | "zh" | "ko" | "it" | "pt" | "ru" | "fa" | "th" | "vi" | "tl";
export const ALL_LANGS: Lang[] = ["en", "ur-roman", "ur", "ar", "bn", "id", "hi", "tr", "fr", "ha", "ps", "pa", "sd", "es", "de", "ja", "zh", "ko", "it", "pt", "ru", "fa", "th", "vi", "tl"];
export type Quad = [en: string, roman: string, ur: string, ar: string];

export const LANGUAGES: { id: Lang | string; label: string; native: string; dir: "ltr" | "rtl"; ready: boolean }[] = [
  { id: "en", label: "English", native: "English", dir: "ltr", ready: true },
  { id: "ur-roman", label: "Roman Urdu", native: "Roman Urdu", dir: "ltr", ready: true },
  { id: "ur", label: "Urdu", native: "اردو", dir: "rtl", ready: true },
  { id: "ar", label: "Arabic", native: "العربية", dir: "rtl", ready: true },
  // Added 18 Dec 2026, one by one, each tested before enabling:
  // Bangla, Indonesian/Malay, Hindi, Turkish, French, Hausa, Pashto,
  // Punjabi, Sindhi, Spanish (see i18n-extra.ts).
  { id: "bn", label: "Bangla", native: "বাংলা", dir: "ltr", ready: true },
  { id: "id", label: "Indonesian / Malay", native: "Bahasa Indonesia", dir: "ltr", ready: true },
  { id: "hi", label: "Hindi", native: "हिन्दी", dir: "ltr", ready: true },
  { id: "tr", label: "Turkish", native: "Türkçe", dir: "ltr", ready: true },
  { id: "fr", label: "French", native: "Français", dir: "ltr", ready: true },
  { id: "ha", label: "Hausa", native: "Hausa", dir: "ltr", ready: true },
  { id: "ps", label: "Pashto", native: "پښتو", dir: "rtl", ready: true },
  { id: "pa", label: "Punjabi", native: "ਪੰਜਾਬੀ", dir: "ltr", ready: true },
  { id: "sd", label: "Sindhi", native: "سنڌي", dir: "rtl", ready: true },
  { id: "es", label: "Spanish", native: "Español", dir: "ltr", ready: true },
  // Main world languages added 22 Dec 2026 (see i18n-main.ts).
  { id: "de", label: "German", native: "Deutsch", dir: "ltr", ready: true },
  { id: "ja", label: "Japanese", native: "日本語", dir: "ltr", ready: true },
  { id: "zh", label: "Chinese (Simplified)", native: "中文（简体）", dir: "ltr", ready: true },
  { id: "ko", label: "Korean", native: "한국어", dir: "ltr", ready: true },
  { id: "it", label: "Italian", native: "Italiano", dir: "ltr", ready: true },
  { id: "pt", label: "Portuguese", native: "Português", dir: "ltr", ready: true },
  { id: "ru", label: "Russian", native: "Русский", dir: "ltr", ready: true },
  { id: "fa", label: "Persian / Farsi", native: "فارسی", dir: "rtl", ready: true },
  { id: "th", label: "Thai", native: "ไทย", dir: "ltr", ready: true },
  { id: "vi", label: "Vietnamese", native: "Tiếng Việt", dir: "ltr", ready: true },
  { id: "tl", label: "Filipino / Tagalog", native: "Filipino", dir: "ltr", ready: true },
];

export const isRtl = (lang: Lang) => lang === "ur" || lang === "ar" || lang === "ps" || lang === "sd" || lang === "fa";
export const pick = (lang: Lang, q: Quad): string => {
  if (lang === "en") return q[0];
  if (lang === "ur-roman") return q[1];
  if (lang === "ur") return q[2];
  if (lang === "ar") return q[3];
  // Added languages: dictionary keyed by the English string; long
  // catalogue text falls back to verified English under the banner.
  return translateCompare(lang, q[0]) ?? translateExtra(lang, q[0]) ?? translateMain(lang, q[0]) ?? q[0];
};

// Core-UI dictionary keyed by the English string used in L(en, roman) calls.
// Urdu-script and Arabic cover the core UI + guidance headings; long catalogue
// listings keep their verified English/Roman text until professionally translated,
// rather than shipping machine-guessed translations of official requirements.
const UR: Record<string, string> = {
  // Updates + card main labels (25 Dec 2026 Urdu leakage fix)
  "First seen here": "پہلی دفعہ یہاں دیکھا",
  "first seen here": "پہلی دفعہ یہاں دیکھا",
  "Officially CLOSED — do not apply/pay": "سرکاری طور پر بند — اپلائی/ادائیگی نہ کریں",
  "officially CLOSED": "سرکاری طور پر بند",
  "Not in latest check — not necessarily closed": "تازہ جانچ میں نہیں — لازمی بند نہیں",
  "not in latest check": "تازہ جانچ میں نہیں",
  "Current": "موجودہ",
  "current": "موجودہ",
  "What changed:": "کیا بدلا:",
  "Status note:": "حیثیت نوٹ:",
  "Official source": "سرکاری ماخذ",
  "Source:": "ماخذ:",
  "Last checked:": "آخری جانچ:",
  "Last seen in this feed:": "اس فیڈ میں آخری دفعہ دیکھا:",
  "Date stated in official text:": "سرکاری متن میں دی گئی تاریخ:",
  "First seen here:": "پہلی دفعہ یہاں دیکھا:",
  "Change noticed:": "تبدیلی دیکھی:",
  "Official closure noticed:": "سرکاری بند ہونا دیکھا:",
  "Official Updates — exact, with date & time": "سرکاری اپڈیٹس — درست، تاریخ اور وقت کے ساتھ",
  "Update log — latest run": "اپڈیٹ لاگ — تازہ رن",
  "Expired routes archived:": "میعاد ختم راستے محفوظ:",
  "By category:": "قسم کے حساب سے:",
  "Official domains in this feed:": "اس فیڈ کے سرکاری ڈومینز:",
  "Automatic runs:": "خودکار رن:",
  "Alerts for your saved opportunities": "آپ کے محفوظ مواقع کے الرٹس",
  "Fees Calculator": "فیس کیلکولیٹر",
  "Route Check": "راستہ چیک",
  "My Country": "میرا ملک",
  "My Details": "میری تفصیلات",
  "More sections": "مزید حصے",

  "Apply yourself. No agent needed.": "خود اپلائی کریں۔ ایجنٹ کی ضرورت نہیں۔",
  "Study, Work, Visit, Hajj & Umrah — step by step, without an agent.": "اسٹڈی، ورک، وزٹ اور حج و عمرہ — قدم بہ قدم، ایجنٹ کے بغیر۔",
  "Home + Profile": "ہوم + پروفائل",
  "Easy Start": "آسان آغاز",
  "Universities": "یونیورسٹیاں",
  "Official Websites": "سرکاری ویب سائٹس",
  "Easy Guide": "آسان گائیڈ",
  "My applications": "میری ایپلیکیشنز",
  "Study": "اسٹڈی",
  "Work": "ورک / جاب",
  "Visit": "وزٹ ویزا",
  "Hajj & Umrah": "حج و عمرہ",
  "Tools Hub": "ٹولز ہب",
  "File Builder": "فائل بلڈر",
  "Scam Checker": "اسکیم چیکر",
  "Account + Privacy": "اکاؤنٹ + پرائیویسی",
  "Updates + Data": "اپڈیٹس + ڈیٹا",
  "Open →": "کھولیں ←",
  "Loading your saved applications…": "آپ کی محفوظ ایپلیکیشنز لوڈ ہو رہی ہیں…",
  "Could not load saved data.": "محفوظ ڈیٹا لوڈ نہیں ہوا۔",
  "Try again": "دوبارہ کوشش کریں",
  "Log in": "لاگ اِن کریں",
  "Language": "زبان",
  "Visa rule updates": "روزانہ کی اپڈیٹس",
  "Refresh now": "ابھی ریفریش کریں",
  "Checking…": "چیک ہو رہا ہے…",
  "Back": "واپس",
  "Save my profile": "میرا پروفائل محفوظ کریں",
  "Saving…": "محفوظ ہو رہا ہے…",
  "My profile — fill once, use everywhere": "میرا پروفائل — ایک بار بھریں، ہر جگہ استعمال ہو",
  "Start my application": "میری ایپلیکیشن شروع کریں",
  "No saved applications yet": "ابھی کوئی محفوظ ایپلیکیشن نہیں",
  "Continue →": "جاری رکھیں ←",
  "Document checklist": "دستاویزات کی چیک لسٹ",
  "Official links, fees & timing": "سرکاری لنکس، فیس اور وقت",
  "Your exact roadmap": "آپ کا مکمل روڈ میپ",
  "Interview preparation": "انٹرویو کی تیاری",
  "Scam & agent-fraud shield": "اسکیم اور ایجنٹ فراڈ سے حفاظت",
  "Detailed destination guides": "تفصیلی منزل گائیڈز",
  "Deep routes for Pakistan first: Study in Europe and the Gulf, official Work channels (BEOE/OEC/EURES), and Visit routes (Schengen, UK, UAE, Türkiye). Every other country is in the route builder with a safe general roadmap. We only show you the path. You apply and pay yourself on the official website.": "پاکستان-اول گہرے راستے: یورپ + خلیج میں اسٹڈی، سرکاری ورک چینلز (BEOE/OEC/EURES)، وزٹ راستے (شینگن/برطانیہ/متحدہ عرب امارات/ترکیہ) اور حج و عمرہ رہنمائی۔ دیگر ممالک/مقاصد روٹ بلڈر میں عمومی محفوظ روڈ میپ کے ساتھ ہیں۔ ہم صرف راستہ دکھاتے ہیں — اپلائی اور ادائیگی آپ خود سرکاری ویب سائٹ پر کریں۔",
  "Honest promise: ": "سچی بات: ",
  "Our role — clear and simple: ": "ہمارا کام — صاف اور سادہ: ",
  "Study · Work · Visit · Hajj & Umrah": "اسٹڈی · ورک · وزٹ · حج و عمرہ",
  "four doors, one profile": "چار دروازے، ایک پروفائل",
  "Official links only": "صرف سرکاری لنکس",
  "Saved tracker": "محفوظ ٹریکر",
  "Step 1 — Your route": "قدم 1 — آپ کا راستہ",
  "Step 2 — Honest profile check": "قدم 2 — سچا پروفائل چیک",
  "Purpose of travel": "سفر کا مقصد",
  "Your readiness": "آپ کی تیاری",
  "Save my plan & see full roadmap →": "میرا پلان محفوظ کریں اور مکمل روڈ میپ دیکھیں ←",
  "Study — universities & scholarships": "اسٹڈی — یونیورسٹیاں اور اسکالرشپس",
  "Work — official job lists only": "ورک — صرف سرکاری جاب فہرستیں",
  "Real Fees Calculator — real fees, agent extra shown separately": "اصل فیس کیلکولیٹر — اصل فیس، ایجنٹ اضافی الگ",
  "Deadline alerts — your saved list": "ڈیڈ لائن الرٹس — آپ کی محفوظ فہرست",
  "Data freshness — admin view": "ڈیٹا تازگی — ایڈمن ویو",
  "Protector process — step by step": "پروٹیکٹر عمل — قدم بہ قدم",
  "CV Builder — from your profile": "سی وی بلڈر — آپ کے پروفائل سے",
  "File checklist — correct order, documents stay with you": "فائل چیک لسٹ — درست ترتیب، دستاویزات آپ کے پاس",
  "Timeline planner & tracker": "ٹائم لائن پلانر اور ٹریکر",
  "Your strengths": "آپ کی طاقت",
  "Gaps to fix before applying": "اپلائی سے پہلے ٹھیک کرنے والی کمیاں",
  "You are browsing as a guest. Guidance, Easy Start and the File Builder are open without login, but saved data (applications, profile, checklist, vault) belongs to your own account only — please log in to save or see it. Nobody else can ever see your saved data.": "آپ مہمان کے طور پر دیکھ رہے ہیں۔ رہنمائی، آسان آغاز اور فائل بلڈر لاگ اِن کے بغیر کھلے ہیں، لیکن محفوظ ڈیٹا (ایپلیکیشنز، پروفائل، چیک لسٹ، والٹ) صرف آپ کے اپنے اکاؤنٹ کا ہوتا ہے — محفوظ کرنے یا دیکھنے کے لیے لاگ اِن کریں۔ آپ کا محفوظ ڈیٹا کوئی اور کبھی نہیں دیکھ سکتا۔",
  "We only show the path and help. We have no link or partnership with any embassy, university, employer, agency, agent or government. We represent nobody. We never collect fees or documents, and we never apply or submit for anyone. We never ask for your passport number, bank or card details, or passwords and OTP codes for Gmail, banks, embassies or any other service. The only password here is the account password you create for this system. Recovery codes are only for this account. Always create your own official account, submit yourself, and pay only on the official government portal. Visa rules, fees and times change. Always verify on the official site in your guide before you pay or travel. Each visit guide shows its own last-checked date (most guides 16 Dec 2026; United States, Canada and Singapore fee notes 17 Dec 2026). Official announcements, fees, deadlines and rules are re-checked twice a day and on page open when stale, with exact date/time on every update. Public information and guidance only.": "ہم صرف راستہ دکھاتے اور مدد کرتے ہیں۔ کسی سفارتخانے، یونیورسٹی، آجر، ایجنسی، ایجنٹ یا حکومت سے ہمارا کوئی لنک یا شراکت نہیں۔ ہم کسی کے نمائندے نہیں۔ ہم کبھی فیس یا دستاویزات نہیں لیتے اور کسی کی طرف سے اپلائی/جمع نہیں کرتے۔ ہم کبھی آپ کا پاسپورٹ نمبر، بینک/کارڈ تفصیلات، یا Gmail، بینک، سفارتخانے یا کسی اور سروس کا پاس ورڈ/OTP نہیں مانگتے۔ یہاں صرف اس سسٹم کے اکاؤنٹ کا پاس ورڈ ہے جو آپ خود بناتے ہیں۔ ریکوری کوڈ صرف اسی اکاؤنٹ کے لیے ہے۔ ہمیشہ اپنا سرکاری اکاؤنٹ خود بنائیں، خود جمع کریں، اور صرف سرکاری حکومتی پورٹل پر ادا کریں۔ ویزا قواعد، فیس اور اوقات بدلتے رہتے ہیں۔ ادائیگی یا سفر سے پہلے گائیڈ میں دی گئی سرکاری ویب سائٹ پر لازمی تصدیق کریں۔ ہر وزٹ گائیڈ اپنی آخری تصدیق کی تاریخ دکھاتی ہے (زیادہ تر گائیڈز 16 دسمبر 2026؛ امریکا، کینیڈا اور سنگاپور فیس نوٹس 17 دسمبر 2026)۔ سرکاری اعلانات، فیس، آخری تاریخیں اور قواعد روزانہ دو بار اور پرانا ہونے پر صفحہ کھلنے پر دوبارہ چیک ہوتے ہیں، ہر اپڈیٹ پر درست تاریخ/وقت کے ساتھ۔ صرف عوامی معلومات اور رہنمائی۔",
  "CHANGED": "تبدیل شدہ",
  "NEW": "نیا",
  "CLOSED": "بند",
  "Personal Report": "ذاتی رپورٹ",
  "Quick links": "فوری لنکس",
  "Scam Checker — check the agent before you pay": "اسکیم چیکر — ادائیگی سے پہلے ایجنٹ چیک کریں",
  "Who are you checking? (name/company)": "آپ کس کو چیک کر رہے ہیں؟ (نام/کمپنی)",
  "e.g. ABC Travels, Lahore": "مثلاً ABC Travels، لاہور",
  "Verify OEP licence (BEOE)": "OEP لائسنس تصدیق کریں (BEOE)",
  "Save this check": "یہ چیک محفوظ کریں",
  "Saved checks": "محفوظ چیکس",
  "Does he promise guaranteed visa / 100% approval?": "کیا وہ گارنٹی شدہ ویزا / 100% منظوری کا وعدہ کرتا ہے؟",
  "Is money asked into a personal bank/Easypaisa/JazzCash account?": "کیا پیسا ذاتی بینک/Easypaisa/JazzCash اکاؤنٹ میں مانگا گیا ہے؟",
  "Are fake bank statement / documents / job offer offered?": "کیا جعلی بینک اسٹیٹمنٹ / دستاویزات / جاب آفر دی جا رہی ہے؟",
  "For a job: can he show BEOE licence number + Permission Number?": "جاب کے لیے: کیا وہ BEOE لائسنس نمبر + اجازت نمبر دکھا سکتا ہے؟",
  "Is government fee paid only on official portal/centre with receipt?": "کیا حکومتی فیس صرف سرکاری پورٹل/مرکز پر رسید کے ساتھ دی جاتی ہے؟",
  "Is there pressure: 'today only, pay now or seat gone'?": "کیا دباؤ ہے: 'صرف آج، ابھی ادا کرو ورنہ سیٹ گئی'؟",
  "Did he ask for your password, OTP or account login?": "کیا اس نے آپ کا پاس ورڈ، OTP یا اکاؤنٹ لاگ اِن مانگا؟",
  "HIGH RISK — do not pay": "زیادہ خطرہ — ادائیگی نہ کریں",
  "CAUTION — verify officially first": "احتیاط — پہلے سرکاری تصدیق کریں",
  "No red flags from answers — still verify officially": "جوابات میں خطرے کی نشانیاں نہیں — پھر بھی سرکاری تصدیق کریں",
  "Yes": "ہاں",
  "No": "نہیں",
  "Verify before any payment: BEOE licence + Permission Number for jobs; official portal for visas/scholarships. Information only — we have no link with any agent or agency, and this system never collects fees, documents, passwords or OTPs.": "کسی ادائیگی سے پہلے تصدیق کریں: جاب کے لیے BEOE لائسنس + اجازت نمبر؛ ویزا/اسکالرشپ کے لیے سرکاری پورٹل۔ صرف معلومات — کسی ایجنٹ یا ایجنسی سے ہمارا کوئی لنک نہیں، اور یہ سسٹم کبھی فیس، دستاویزات، پاس ورڈ یا OTP جمع نہیں کرتا۔",
  "Mobile-code and email recovery are currently disabled — no code is sent by SMS or email. Your recovery key is the only way to recover access, so keep it safe.": "موبائل کوڈ اور ای میل ریکوری اس وقت بند ہیں — SMS یا ای میل پر کوئی کوڈ نہیں بھیجا جاتا۔ رسائی واپس لینے کا واحد راستہ آپ کی ریکوری کی ہے، اس لیے اسے محفوظ رکھیں۔",
};
const AR: Record<string, string> = {
  "Apply yourself. No agent needed.": "قدّم بنفسك. لا تحتاج إلى وكيل.",
  "Study, Work, Visit, Hajj & Umrah — step by step, without an agent.": "الدراسة والعمل والزيارة والحج والعمرة — خطوة بخطوة، دون وكيل.",
  "Home + Profile": "الرئيسية + الملف",
  "Study": "الدراسة",
  "Easy Start": "بداية سهلة",
  "Universities": "الجامعات",
  "Official Websites": "المواقع الرسمية",
  "Easy Guide": "الدليل السهل",
  "My applications": "طلباتي",
  "Work": "العمل",
  "Visit": "الزيارة",
  "Hajj & Umrah": "الحج والعمرة",
  "Tools Hub": "الأدوات",
  "File Builder": "منشئ الملفات",
  "Scam Checker": "فاحص الاحتيال",
  "Account + Privacy": "الحساب + الخصوصية",
  "Updates + Data": "التحديثات + البيانات",
  "Open →": "افتح ←",
  "Loading your saved applications…": "جارٍ تحميل طلباتك المحفوظة…",
  "Could not load saved data.": "تعذر تحميل البيانات المحفوظة.",
  "Try again": "حاول مجدداً",
  "Log in": "تسجيل الدخول",
  "Language": "اللغة",
  "Visa rule updates": "التحديثات اليومية",
  "Refresh now": "حدّث الآن",
  "Checking…": "جارٍ الفحص…",
  "Back": "رجوع",
  "Save my profile": "حفظ ملفي",
  "Saving…": "جارٍ الحفظ…",
  "My profile — fill once, use everywhere": "ملفي — املأه مرة واحدة واستخدمه في كل مكان",
  "Start my application": "ابدأ طلبي",
  "No saved applications yet": "لا توجد طلبات محفوظة بعد",
  "Continue →": "متابعة ←",
  "Document checklist": "قائمة المستندات",
  "Official links, fees & timing": "الروابط الرسمية والرسوم والمواعيد",
  "Your exact roadmap": "خارطة طريقك الكاملة",
  "Interview preparation": "التحضير للمقابلة",
  "Scam & agent-fraud shield": "الحماية من الاحتيال والوكلاء",
  "Detailed destination guides": "أدلة الوجهات التفصيلية",
  "Deep routes for Pakistan first: Study in Europe and the Gulf, official Work channels (BEOE/OEC/EURES), and Visit routes (Schengen, UK, UAE, Türkiye). Every other country is in the route builder with a safe general roadmap. We only show you the path. You apply and pay yourself on the official website.": "مسارات عميقة باكستان أولاً: الدراسة في أوروبا والخليج، قنوات العمل الرسمية (BEOE/OEC/EURES)، مسارات الزيارة (شنغن/بريطانيا/الإمارات/تركيا) وإرشاد الحج والعمرة. دول وأغراض أخرى في منشئ المسارات بخارطة آمنة عامة. نُريك الطريق فقط — أنت تقدّم وتدفع بنفسك عبر الموقع الرسمي.",
  "Honest promise: ": "بصدق: ",
  "Our role — clear and simple: ": "دورنا — واضح وبسيط: ",
  "Study · Work · Visit · Hajj & Umrah": "الدراسة · العمل · الزيارة · الحج والعمرة",
  "four doors, one profile": "أربعة أبواب، ملف واحد",
  "Official links only": "روابط رسمية فقط",
  "Saved tracker": "متتبّع محفوظ",
  "Step 1 — Your route": "الخطوة 1 — مسارك",
  "Step 2 — Honest profile check": "الخطوة 2 — فحص ملف صادق",
  "Purpose of travel": "غرض السفر",
  "Your readiness": "جاهزيتك",
  "Save my plan & see full roadmap →": "احفظ خطتي واعرض خارطة الطريق الكاملة ←",
  "Study — universities & scholarships": "الدراسة — الجامعات والمنح",
  "Work — official job lists only": "العمل — قوائم وظائف رسمية فقط",
  "Real Fees Calculator — real fees, agent extra shown separately": "حاسبة الرسوم الحقيقية — الرسم الحقيقي وإضافة الوكيل منفصلة",
  "Deadline alerts — your saved list": "تنبيهات المواعيد — قائمتك المحفوظة",
  "Data freshness — admin view": "حداثة البيانات — عرض الإدارة",
  "Protector process — step by step": "إجراء الحماية — خطوة بخطوة",
  "CV Builder — from your profile": "منشئ السيرة — من ملفك",
  "File checklist — correct order, documents stay with you": "قائمة الملف — ترتيب صحيح، مستنداتك معك",
  "Timeline planner & tracker": "مخطط الجدول والمتتبّع",
  "Your strengths": "نقاط قوتك",
  "Gaps to fix before applying": "ثغرات تُصلح قبل التقديم",
  "You are browsing as a guest. Guidance, Easy Start and the File Builder are open without login, but saved data (applications, profile, checklist, vault) belongs to your own account only — please log in to save or see it. Nobody else can ever see your saved data.": "أنت تتصفح كضيف. الإرشاد والبداية السهلة ومنشئ الملفات مفتوحة دون تسجيل دخول، لكن البيانات المحفوظة (الطلبات، الملف، القائمة، الخزنة) تخص حسابك فقط — سجّل الدخول لحفظها أو رؤيتها. لا يمكن لأي شخص آخر رؤية بياناتك المحفوظة أبداً.",
  "We only show the path and help. We have no link or partnership with any embassy, university, employer, agency, agent or government. We represent nobody. We never collect fees or documents, and we never apply or submit for anyone. We never ask for your passport number, bank or card details, or passwords and OTP codes for Gmail, banks, embassies or any other service. The only password here is the account password you create for this system. Recovery codes are only for this account. Always create your own official account, submit yourself, and pay only on the official government portal. Visa rules, fees and times change. Always verify on the official site in your guide before you pay or travel. Each visit guide shows its own last-checked date (most guides 16 Dec 2026; United States, Canada and Singapore fee notes 17 Dec 2026). Official announcements, fees, deadlines and rules are re-checked twice a day and on page open when stale, with exact date/time on every update. Public information and guidance only.": "نُريك الطريق فقط ونساعدك. لا علاقة ولا شراكة لنا بأي سفارة أو جامعة أو صاحب عمل أو وكالة أو وكيل أو حكومة. لا نمثل أحداً. لا نجمع أبداً رسوماً أو مستندات، ولا نقدّم أو نرسل لأي شخص. لا نطلب أبداً رقم جواز سفرك أو بيانات بنك/بطاقة أو كلمات مرور ورموز OTP لـ Gmail أو البنوك أو السفارات أو أي خدمة أخرى. كلمة المرور الوحيدة هنا هي كلمة مرور حساب هذا النظام التي تنشئها بنفسك. رموز الاسترداد لهذا الحساب فقط. أنشئ دائماً حسابك الرسمي بنفسك، قدّم بنفسك، وادفع فقط عبر البوابة الحكومية الرسمية. قواعد التأشيرة والرسوم والأوقات تتغير. تحقق دائماً من الموقع الرسمي في دليلك قبل الدفع أو السفر. كل دليل زيارة يعرض تاريخ آخر تحقق له (معظم الأدلة 16 ديسمبر 2026؛ ملاحظات رسوم الولايات المتحدة وكندا وسنغافورة 17 ديسمبر 2026). الإعلانات الرسمية والرسوم والمواعيد والقواعد يُعاد فحصها مرتين يومياً وعند فتح الصفحة إذا قدمت، مع التاريخ/الوقت الدقيق على كل تحديث. معلومات عامة وإرشاد فقط.",
  "CHANGED": "تغيّر",
  "NEW": "جديد",
  "CLOSED": "مغلق",
  "Personal Report": "التقرير الشخصي",
  "Quick links": "روابط سريعة",
  "Scam Checker — check the agent before you pay": "فاحص الاحتيال — تحقق من الوكيل قبل الدفع",
  "Who are you checking? (name/company)": "من تتحقق منه؟ (الاسم/الشركة)",
  "e.g. ABC Travels, Lahore": "مثال ABC Travels، لاهور",
  "Verify OEP licence (BEOE)": "تحقق من ترخيص OEP (BEOE)",
  "Save this check": "احفظ هذا الفحص",
  "Saved checks": "الفحوصات المحفوظة",
  "Does he promise guaranteed visa / 100% approval?": "هل يعد بتأشيرة مضمونة / موافقة 100%؟",
  "Is money asked into a personal bank/Easypaisa/JazzCash account?": "هل يُطلب المال إلى حساب بنكي شخصي/Easypaisa/JazzCash؟",
  "Are fake bank statement / documents / job offer offered?": "هل تُعرض كشوف بنكية / مستندات / عروض عمل مزيفة؟",
  "For a job: can he show BEOE licence number + Permission Number?": "للوظيفة: هل يمكنه إظهار رقم ترخيص BEOE + رقم الإذن؟",
  "Is government fee paid only on official portal/centre with receipt?": "هل تُدفع الرسوم الحكومية فقط عبر البوابة/المركز الرسمي مع إيصال؟",
  "Is there pressure: 'today only, pay now or seat gone'?": "هل هناك ضغط: 'اليوم فقط، ادفع الآن وإلا ضاع المقعد'؟",
  "Did he ask for your password, OTP or account login?": "هل طلب كلمة مرورك أو OTP أو دخول حسابك؟",
  "HIGH RISK — do not pay": "خطر عالٍ — لا تدفع",
  "CAUTION — verify officially first": "حذر — تحقق رسمياً أولاً",
  "No red flags from answers — still verify officially": "لا علامات خطر من الإجابات — تحقق رسمياً مع ذلك",
  "Yes": "نعم",
  "No": "لا",
  "Verify before any payment: BEOE licence + Permission Number for jobs; official portal for visas/scholarships. Information only — we have no link with any agent or agency, and this system never collects fees, documents, passwords or OTPs.": "تحقق قبل أي دفع: ترخيص BEOE + رقم الإذن للوظائف؛ البوابة الرسمية للتأشيرات/المنح. معلومات فقط — لا علاقة لنا بأي وكيل أو وكالة، وهذا النظام لا يجمع أبداً رسوماً أو مستندات أو كلمات مرور أو OTP.",
  "Mobile-code and email recovery are currently disabled — no code is sent by SMS or email. Your recovery key is the only way to recover access, so keep it safe.": "استرداد الحساب برمز الجوال والبريد الإلكتروني معطّل حالياً — لا يُرسَل أي رمز عبر الرسائل النصية أو البريد الإلكتروني. مفتاح الاسترداد هو الطريقة الوحيدة لاستعادة الوصول، فاحتفظ به في مكان آمن.",
};

// Server auth errors are bilingual "Roman Urdu / English". Show only the
// half that matches the chosen language, so English mode never shows Roman
// Urdu and Roman Urdu mode never shows the English half.
export function localizeError(message: string, lang: Lang): string {
  const parts = message.split(" / ");
  if (parts.length < 2) return message;
  const roman = parts[0] ?? message;
  const english = parts.slice(1).join(" / ");
  return lang === "ur" || lang === "ur-roman" ? roman : english;
}

export type LFn = (en: string, roman: string) => string;
export function makeL(lang: Lang): LFn {
  return (en, roman) => {
    if (lang === "en") return en;
    if (lang === "ur-roman") return roman;
    if (lang === "ur") return UR[en] ?? roman;
    if (lang === "ar") return AR[en] ?? en;
    return translateExtra(lang, en) ?? translateMain(lang, en) ?? translateCompare(lang, en) ?? en;
  };
}

/* ---------- Global country foundation (facts separate from text) ---------- */
export interface CountryProfile {
  code: string; name: string; currency: string; locale: string;
  hajj: "pakistan-govt" | "nusuk-direct-check" | "own-authority";
}
export const COUNTRY_PROFILES: CountryProfile[] = [
  { code: "PK", name: "Pakistan", currency: "PKR", locale: "ur-PK", hajj: "pakistan-govt" },
  { code: "IN", name: "India", currency: "INR", locale: "en-IN", hajj: "own-authority" },
  { code: "BD", name: "Bangladesh", currency: "BDT", locale: "bn-BD", hajj: "own-authority" },
  { code: "ID", name: "Indonesia", currency: "IDR", locale: "id-ID", hajj: "own-authority" },
  { code: "EG", name: "Egypt", currency: "EGP", locale: "ar-EG", hajj: "own-authority" },
  { code: "NG", name: "Nigeria", currency: "NGN", locale: "en-NG", hajj: "own-authority" },
  { code: "GB", name: "United Kingdom", currency: "GBP", locale: "en-GB", hajj: "nusuk-direct-check" },
  { code: "US", name: "United States", currency: "USD", locale: "en-US", hajj: "nusuk-direct-check" },
  { code: "AE", name: "United Arab Emirates", currency: "AED", locale: "ar-AE", hajj: "nusuk-direct-check" },
  { code: "SA", name: "Saudi Arabia", currency: "SAR", locale: "ar-SA", hajj: "nusuk-direct-check" },
  { code: "OTHER", name: "Other country", currency: "USD", locale: "en", hajj: "nusuk-direct-check" },
];
/* Unknown/other code never falls back to a specific country
   (25 Dec 2026 global audit): neutral OTHER profile instead. */
export const profileFor = (code: string): CountryProfile =>
  COUNTRY_PROFILES.find((c) => c.code === code)
  ?? COUNTRY_PROFILES.find((c) => c.code === "OTHER")!;

// Date language follows the chosen UI language, not the passport country:
// English/Roman Urdu readers get English month names, Urdu script gets
// Urdu month names, Arabic gets Arabic month names.
export const localeForLang = (lang: Lang): string =>
  lang === "ur" ? "ur-PK" : lang === "ur-roman" ? "en-GB"
  : lang === "ar" ? "ar" : lang === "bn" ? "bn-BD" : lang === "id" ? "id-ID"
  : lang === "hi" ? "hi-IN" : lang === "tr" ? "tr-TR" : lang === "fr" ? "fr-FR"
  : lang === "ha" ? "ha-NG" : lang === "ps" ? "ps-AF" : lang === "pa" ? "pa-IN"
  : lang === "sd" ? "sd-PK" : lang === "es" ? "es-ES"
  : lang === "de" ? "de-DE" : lang === "ja" ? "ja-JP" : lang === "zh" ? "zh-CN"
  : lang === "ko" ? "ko-KR" : lang === "it" ? "it-IT" : lang === "pt" ? "pt-BR"
  : lang === "ru" ? "ru-RU" : lang === "fa" ? "fa-IR" : lang === "th" ? "th-TH"
  : lang === "vi" ? "vi-VN" : lang === "tl" ? "fil-PH" : "en-GB";
// Voice for Listen: ask the device for this language; if it has none the
// UI shows the honest no-voice message in the chosen language.
export const speechLangFor = (lang: Lang): string =>
  lang === "ur" ? "ur-PK" : lang === "ur-roman" ? "en-GB"
  : lang === "ar" ? "ar-SA" : lang === "en" ? "en-GB" : localeForLang(lang);

export function fmtMoney(amount: number, currency: string, locale: string): string {
  try {
    return new Intl.NumberFormat(locale, { style: "currency", currency, maximumFractionDigits: 0 }).format(amount);
  } catch {
    return `${currency} ${Math.round(amount).toLocaleString()}`;
  }
}
export function fmtDate(iso: string, locale: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  try {
    return new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", year: "numeric" }).format(d);
  } catch {
    return d.toLocaleDateString();
  }
}
