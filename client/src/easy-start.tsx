import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
ArrowLeft, BookOpen, Briefcase, Building2, CalendarClock, Car, CheckCircle2,
ChefHat, CircleHelp, Clock, Cpu, Crown, ExternalLink, FileCheck2, Globe2,
FlaskConical, GraduationCap, Hammer, HardHat, Home, Leaf, ListChecks, MoonStar, Palette, Plane,
RotateCcw, Scale, ScanSearch, ShieldAlert, ShieldCheck, Sparkles, Stethoscope, User, Users,
Volume2, Wallet, Wrench, type LucideIcon,
} from "lucide-react";
import { fmtDate, localeForLang, pick, type Lang, type Quad, speechLangFor } from "./i18n";
import { FUNDING_LABELS, JOB_CHANNELS, STUDY, fundingKind, isExpired, type FundingKind, type StudyListing } from "./catalogue";
import { api } from "./api";
import { trackUsage } from "./quality";
import { requirementFor } from "./requirements";
import { GUIDES } from "./visa-data";
import {
ALL_COUNTRIES_SORTED, CountryPicker, REGIONS, VisaRatioCard, directoryCountryFor,
countryTheme, flagEmoji, globalSummary, isPakistanOnlyText, loadGlobalContext, regionOf, regionTheme, saveGlobalContext,
type GlobalContext,
} from "./global-flow";
import { downloadBlob, mergeToPdf, type MergeEntry } from "./file-tools";
import { ProcessSteps } from "./process-steps";
import { CATEGORY_CHECKLISTS, CATEGORY_DOORS, CATEGORY_META, CATEGORY_QUESTIONS, categoryResults, type CategoryDoor } from "./visa-categories";
import { LEVEL_LABELS, directoryMatchesFieldSelection, fieldGroup, groupDirectoryByField, groupListingsByField, isExactSubfield, listingMatchesFieldSelection, listingMatchesLevel, listingMatchesSubfield } from "./field-groups";

// Easy Start — the main entry for a simple applicant.
// One question per screen, very large tap targets, plain words, Listen
// (browser text-to-speech), Back, and "I do not understand" help.
// Guidance only: results link to the official site; the user applies and
// pays there themselves. No success percentage, ever.

export type EasyDoor = "study" | "work" | "visit" | "hajj" | CategoryDoor;

interface Option { id: string; icon: LucideIcon; label: Quad; hint?: Quad }
interface Question { id: string; q: Quad; help: Quad; options: Option[] }

const DOORS: (Option & { id: EasyDoor })[] = [
  { id: "study", icon: GraduationCap,
    label: ["Study", "Parhai (Study)", "پڑھائی (اسٹڈی)", "الدراسة"],
    hint: ["University / scholarship", "University / scholarship", "یونیورسٹی / اسکالرشپ", "جامعة / منحة"] },
  { id: "work", icon: Briefcase,
    label: ["Job / Work", "Naukri (Job)", "نوکری (جاب)", "وظيفة / عمل"],
    hint: ["Work abroad — legal way", "Bahir kaam — legal tareeqa", "باہر کام — قانونی طریقہ", "عمل في الخارج — بطريقة قانونية"] },
  { id: "visit", icon: Plane,
    label: ["Visit", "Visit / Ghoomna", "وزٹ", "زيارة"],
    hint: ["Holiday / family", "Chhutti / family", "چھٹی / خاندان", "إجازة / عائلة"] },
  { id: "hajj", icon: MoonStar,
    label: ["Hajj & Umrah", "Hajj & Umrah", "حج و عمرہ", "الحج والعمرة"],
    hint: ["Official route & deadlines", "Official route aur deadlines", "سرکاری راستہ اور تاریخیں", "المسار الرسمي والمواعيد"] },
];

/* New categories (22 Dec 2026) sit behind "More visa types" on page 1
   so the first screen stays simple: 4 big buttons + one clear More. */
const MORE_DOORS: (Option & { id: EasyDoor })[] = CATEGORY_DOORS.map((id) => ({
  id, icon: CATEGORY_META[id].icon, label: CATEGORY_META[id].label, hint: CATEGORY_META[id].hint,
}));
const ALL_DOORS: (Option & { id: EasyDoor })[] = [...DOORS, ...MORE_DOORS];

/* Each purpose page has its own professional theme (owner order
   21 Dec 2026), one family: deep colour + gold accent. */
export const PURPOSE_THEMES: Record<EasyDoor, { primary: string; accent: string; soft: string }> = {
  study: { primary: "#3d5a99", accent: "#d9b45c", soft: "#e8edf6" },
  work: { primary: "#0f5f54", accent: "#d9b45c", soft: "#e2f0ec" },
  visit: { primary: "#1d6488", accent: "#d9b45c", soft: "#e4eff5" },
  hajj: { primary: "#0b3d2e", accent: "#c9a227", soft: "#e6efe9" },
  business: CATEGORY_META.business.theme,
  family: CATEGORY_META.family.theme,
  medical: CATEGORY_META.medical.theme,
  transit: CATEGORY_META.transit.theme,
};

const QUESTIONS: Record<EasyDoor, Question[]> = {
  study: [
    { id: "funding",
      q: ["How do you want to fund your study?", "Apni parhai ki funding kaisay chahte hain?", "اپنی پڑھائی کی فنڈنگ کیسے چاہتے ہیں؟", "كيف تريد تمويل دراستك؟"],
      help: ["Fully Funded means tuition plus living support (stipend/housing) is stated in the official call. Partially Funded covers only part — the rest is your own money. Tuition-Free / Tuition Covered means tuition is covered but living costs are yours. Scholarship / Discount means some help or a discount — never call it fully funded. Self-Funded means you or your family pays. After you tap one, the next page shows universities and study routes of that funding type in your chosen country. No scholarship is guaranteed.",
             "Fully Funded ka matlab hai official call mein tuition ke saath rehne ka support (stipend/housing) bhi likha hai. Partially Funded sirf kuch hissa cover karta hai — baqi apna paisa. Tuition-Free / Tuition Covered ka matlab hai tuition cover hai lekin rehne ka kharcha aap ka. Scholarship / Discount ka matlab hai kuch madad ya discount — use fully funded kabhi na samjhein. Self-Funded ka matlab hai aap ya family pay karegi. Ek dabane ke baad agla page aap ke choose kiye mulk mein usi funding type ki universities aur study routes dikhayega. Kisi scholarship ki guarantee nahi.",
             "Fully Funded کا مطلب ہے سرکاری کال میں ٹیوشن کے ساتھ رہنے کی مدد (وظیفہ/رہائش) بھی لکھی ہے۔ Partially Funded صرف کچھ حصہ پورا کرتا ہے — باقی اپنا پیسہ۔ Tuition-Free کا مطلب ہے ٹیوشن پوری ہے لیکن رہنے کا خرچ آپ کا۔ Scholarship / Discount کا مطلب ہے کچھ مدد یا رعایت — اسے مکمل فنڈڈ کبھی نہ سمجھیں۔ Self-Funded کا مطلب ہے آپ یا خاندان ادا کرے گا۔ ایک دبانے کے بعد اگلا صفحہ آپ کے منتخب ملک میں اسی فنڈنگ قسم کی یونیورسٹیاں اور اسٹڈی راستے دکھائے گا۔ کسی اسکالرشپ کی ضمانت نہیں۔",
             "الممول بالكامل يعني أن الرسوم ودعم المعيشة (راتب/سكن) مذكوران في الإعلان الرسمي. الممول جزئياً يغطي جزءاً فقط — والباقي مالك. بدون رسوم يعني الرسوم مغطاة لكن المعيشة عليك. المنحة/الخصم يعني بعض المساعدة أو خصماً — لا تسمّه ممولاً بالكامل أبداً. التمويل الذاتي يعني أنك أو عائلتك تدفع. بعد الضغط، تعرض الصفحة التالية جامعات ومسارات دراسة من نوع التمويل هذا في بلدك المختار. لا منحة مضمونة."],
      options: [
        { id: "fully-funded", icon: Crown, label: ["Fully Funded", "Fully Funded — poori funding", "مکمل فنڈڈ", "ممول بالكامل"],
          hint: ["Tuition + living support / stipend stated", "Tuition + rehne ka support / stipend likha hai", "ٹیوشن + رہنے کی مدد / وظیفہ لکھا ہے", "الرسوم + دعم المعيشة / راتب مذكور"] },
        { id: "partial", icon: Sparkles, label: ["Partially Funded", "Partially Funded — kuch funding", "جزوی فنڈڈ", "ممول جزئياً"],
          hint: ["Part covered — rest is your own money", "Kuch hissa cover — baqi apna paisa", "کچھ حصہ پورا — باقی اپنا پیسہ", "جزء مغطى — والباقي مالك"] },
        { id: "tuition", icon: GraduationCap, label: ["Tuition-Free / Tuition Covered", "Tuition-Free — tuition cover hai", "ٹیوشن فری / ٹیوشن پوری", "بدون رسوم / الرسوم مغطاة"],
          hint: ["Tuition covered — living cost is yours", "Tuition cover hai — rehne ka kharcha aap ka", "ٹیوشن پوری ہے — رہنے کا خرچ آپ کا", "الرسوم مغطاة — المعيشة عليك"] },
        { id: "discount-check", icon: FileCheck2, label: ["Scholarship / Discount — check official", "Scholarship / Discount — official check karein", "اسکالرشپ / رعایت — سرکاری چیک کریں", "منحة / خصم — تحقق رسمياً"],
          hint: ["Some help or discount — NOT fully funded", "Kuch madad ya discount — fully funded NAHI", "کچھ مدد یا رعایت — مکمل فنڈڈ نہیں", "بعض المساعدة أو خصم — ليس ممولاً بالكامل"] },
        { id: "self-funded", icon: Wallet, label: ["Self-Funded — my own money", "Self-Funded — mere apne paisay", "خود فنڈڈ — میرے اپنے پیسے", "تمويل ذاتي — مالي الخاص"],
          hint: ["You or your family pays the fees", "Aap ya family fees degi", "آپ یا خاندان فیس دے گا", "أنت أو عائلتك تدفع الرسوم"] },
        { id: "all", icon: Globe2, label: ["Show all funding types", "Saari funding types dikhayein", "تمام فنڈنگ اقسام دکھائیں", "أرني كل أنواع التمويل"],
          hint: ["Fully, partial, tuition, discount and self-funded", "Fully, partial, tuition, discount aur self-funded sab", "مکمل، جزوی، ٹیوشن، رعایت اور خود فنڈڈ سب", "الكامل والجزئي والرسوم والخصم والذاتي"] },
      ] },
    { id: "field",
      q: ["What do you want to study?", "Aap kya parhna chahte hain?", "آپ کیا پڑھنا چاہتے ہیں؟", "ماذا تريد أن تدرس؟"],
      help: ["Universities are arranged field by field — Computer/IT separate, Medical separate, and every other field separate. Choose your field; next we ask your exact field and your level (BS, MS, PhD…).",
             "Universities field ke hisab se arrange hain — Computer/IT alag, Medical alag, aur har doosri field alag. Apni field choose karein; aglay pages par exact field aur level (BS, MS, PhD…) poochha jayega.",
             "یونیورسٹیاں فیلڈ کے حساب سے ترتیب ہیں — کمپیوٹر/آئی ٹی الگ، طبی الگ، اور ہر دوسری فیلڈ الگ۔ اپنی فیلڈ منتخب کریں؛ اگلے صفحات پر درست فیلڈ اور لیول (BS، MS، PhD…) پوچھا جائے گا۔",
             "الجامعات مرتبة حسب المجال — الحاسوب منفصل، والطب منفصل، وكل مجال آخر منفصل. اختر مجالك؛ في الصفحات التالية نسأل عن مجالك الدقيق ومستواك (BS وMS وPhD…)."],
      options: [
        { id: "computer", icon: Cpu, label: ["Computer / IT / AI", "Computer / IT / AI", "کمپیوٹر / آئی ٹی / اے آئی", "حاسوب / تقنية / ذكاء اصطناعي"],
          hint: ["CS, Software, AI, Data, Cyber Security", "CS, Software, AI, Data, Cyber Security", "سی ایس، سافٹ ویئر، اے آئی، ڈیٹا، سائبر سیکیورٹی", "علوم الحاسوب، البرمجيات، الذكاء الاصطناعي، البيانات"] },
        { id: "medical", icon: Stethoscope, label: ["Medical & Health", "Medical aur Health", "طبی اور صحت", "الطب والصحة"],
          hint: ["Doctor, Dentist, Nursing, Pharmacy…", "Doctor, Dentist, Nursing, Pharmacy…", "ڈاکٹر، ڈینٹسٹ، نرسنگ، فارمیسی…", "طبيب، طبيب أسنان، تمريض، صيدلة…"] },
        { id: "engineering", icon: HardHat, label: ["Engineering", "Engineering", "انجینئرنگ", "هندسة"],
          hint: ["Civil, Electrical, Mechanical…", "Civil, Electrical, Mechanical…", "سول، الیکٹریکل، مکینیکل…", "مدنية، كهربائية، ميكانيكية…"] },
        { id: "business", icon: Briefcase, label: ["Business & Finance", "Business aur Finance", "کاروبار اور فنانس", "الأعمال والتمويل"],
          hint: ["MBA, Accounting, Finance, Marketing", "MBA, Accounting, Finance, Marketing", "ایم بی اے، اکاؤنٹنگ، فنانس، مارکیٹنگ", "إدارة أعمال، محاسبة، تمويل، تسويق"] },
        { id: "law", icon: Scale, label: ["Law", "Law (Qanoon)", "قانون", "القانون"] },
        { id: "science", icon: FlaskConical, label: ["Natural Sciences", "Natural Sciences", "قدرتی سائنسز", "العلوم الطبيعية"],
          hint: ["Physics, Chemistry, Biology, Maths", "Physics, Chemistry, Biology, Maths", "فزکس، کیمسٹری، بیالوجی، ریاضی", "فيزياء، كيمياء، أحياء، رياضيات"] },
        { id: "agriculture", icon: Leaf, label: ["Agriculture & Food", "Agriculture aur Food", "زراعت اور خوراک", "الزراعة والغذاء"] },
        { id: "design", icon: Palette, label: ["Architecture & Design", "Architecture aur Design", "فن تعمیر اور ڈیزائن", "العمارة والتصميم"] },
        { id: "arts", icon: BookOpen, label: ["Arts, Education & Social Sciences", "Arts, Education aur Social Sciences", "آرٹس، تعلیم اور سماجی سائنسز", "الآداب والتعليم والعلوم الاجتماعية"],
          hint: ["Teacher, Arts, Media, Public Policy", "Teacher, Arts, Media, Public Policy", "ٹیچر، آرٹس، میڈیا، پبلک پالیسی", "تعليم، آداب، إعلام، سياسة عامة"] },
        { id: "hospitality", icon: Plane, label: ["Hospitality & Tourism", "Hospitality aur Tourism", "مہمان نوازی اور سیاحت", "الضيافة والسياحة"] },
        { id: "all", icon: Globe2, label: ["All fields — show me everything", "Saari fields — sab kuch dikhayein", "تمام فیلڈز — سب کچھ دکھائیں", "كل المجالات — أرني كل شيء"] },
      ] },
    { id: "level",
      q: ["Which level do you want to study?", "Konsa level parhna hai — BS, MS ya konsa?", "کونسا لیول پڑھنا ہے — BS، MS یا کونسا؟", "أي مستوى تريد أن تدرس؟"],
      help: ["Choose your level: Diploma/Certificate, Bachelor/BS (first degree, incl. MBBS/BDS/PharmD/LLB), Master/MS (after Bachelor, incl. MBA/MPhil), PhD/Doctorate (research after Master), or Foundation/Language/Preparatory year before a degree. After this, only routes of this level and your field show — never all levels.",
             "Apna level choose karein: Diploma/Certificate, Bachelor/BS (pehli degree, MBBS/BDS/PharmD/LLB samait), Master/MS (Bachelor ke baad, MBA/MPhil samait), PhD/Doctorate (Master ke baad research), ya degree se pehle Foundation/Language/Preparatory saal. Is ke baad sirf isi level aur aap ki field ke routes dikhenge — saaray levels kabhi nahi.",
             "اپنا لیول منتخب کریں: ڈپلوما/سرٹیفکیٹ، بیچلر/BS (پہلی ڈگری، MBBS/BDS/PharmD/LLB سمیت)، ماسٹر/MS (بیچلر کے بعد، MBA/MPhil سمیت)، PhD/ڈاکٹریٹ (ماسٹر کے بعد تحقیق)، یا ڈگری سے پہلے فاؤنڈیشن/زبان/تیاری کا سال۔ اس کے بعد صرف اسی لیول اور آپ کی فیلڈ کے راستے دکھیں گے — سارے لیول کبھی نہیں۔",
             "اختر مستواك: دبلوم/شهادة، بكالوريوس/BS (أول درجة، تشمل MBBS/BDS/PharmD/LLB)، ماجستير/MS (بعد البكالوريوس، تشمل MBA/MPhil)، دكتوراه/PhD (بحث بعد الماجستير)، أو سنة تأسيسية/لغة/تحضيرية قبل الدرجة. بعد هذا تظهر مسارات هذا المستوى ومجالك فقط — لا كل المستويات أبداً."],
      options: [
        { id: "diploma", icon: FileCheck2, label: ["Diploma / Certificate", "Diploma / Certificate", "ڈپلوما / سرٹیفکیٹ", "دبلوم / شهادة"],
          hint: ["Short diploma or certificate course", "Chota diploma ya certificate course", "مختصر ڈپلوما یا سرٹیفکیٹ کورس", "دبلوم قصير أو دورة شهادة"] },
        { id: "bachelor", icon: GraduationCap, label: ["Bachelor / BS", "Bachelor / BS", "بیچلر / BS", "بكالوريوس / BS"],
          hint: ["First degree — BS, BA, BEng, MBBS, BDS, PharmD, LLB", "Pehli degree — BS, BA, BEng, MBBS, BDS, PharmD, LLB", "پہلی ڈگری — BS، BA، BEng، MBBS، BDS، PharmD، LLB", "أول درجة — BS وBA وBEng وMBBS وBDS وPharmD وLLB"] },
        { id: "master", icon: BookOpen, label: ["Master / MS", "Master / MS", "ماسٹر / MS", "ماجستير / MS"],
          hint: ["After Bachelor — MS, MA, MSc, MBA, MPhil", "Bachelor ke baad — MS, MA, MSc, MBA, MPhil", "بیچلر کے بعد — MS، MA، MSc، MBA، MPhil", "بعد البكالوريوس — MS وMA وMSc وMBA وMPhil"] },
        { id: "phd", icon: FlaskConical, label: ["PhD / Doctorate", "PhD / Doctorate", "PhD / ڈاکٹریٹ", "دكتوراه / PhD"],
          hint: ["Research degree after Master", "Master ke baad research degree", "ماسٹر کے بعد تحقیقی ڈگری", "درجة بحث بعد الماجستير"] },
        { id: "foundation", icon: Sparkles, label: ["Foundation / Language / Preparatory", "Foundation / Language / Preparatory saal", "فاؤنڈیشن / زبان / تیاری کا سال", "سنة تأسيسية / لغة / تحضيرية"],
          hint: ["Year before the degree — language or preparation", "Degree se pehle ka saal — zaban ya tayyari", "ڈگری سے پہلے کا سال — زبان یا تیاری", "سنة قبل الدرجة — لغة أو تحضير"] },
        { id: "all", icon: Globe2, label: ["All levels — show me everything", "Saaray levels — sab kuch dikhayein", "سارے لیول — سب کچھ دکھائیں", "كل المستويات — أرني كل شيء"] },
      ] },
    { id: "country",
      q: ["Which country?", "Konsa mulk?", "کونسا ملک؟", "أي بلد؟"],
      help: ["If you do not mind, choose “Any country”. You will see more options.",
             "Agar koi khaas mulk nahi, to “Koi bhi mulk” choose karein. Zyada options milenge.",
             "اگر کوئی خاص ملک نہیں، تو ”کوئی بھی ملک“ منتخب کریں۔ زیادہ آپشنز ملیں گے۔",
             "إذا لم يكن لديك بلد معين، اختر «أي بلد». سترى خيارات أكثر."],
      options: [
        { id: "any", icon: Globe2, label: ["Any country", "Koi bhi mulk", "کوئی بھی ملک", "أي بلد"] },
        { id: "Hungary", icon: Plane, label: ["Hungary", "Hungary", "ہنگری", "المجر"] },
        { id: "Germany", icon: Plane, label: ["Germany", "Germany", "جرمنی", "ألمانيا"] },
        { id: "Turkey (Türkiye)", icon: Plane, label: ["Türkiye", "Türkiye", "ترکی", "تركيا"] },
        { id: "Qatar", icon: Plane, label: ["Qatar", "Qatar", "قطر", "قطر"] },
        { id: "Saudi Arabia", icon: Plane, label: ["Saudi Arabia", "Saudi Arabia", "سعودی عرب", "السعودية"] },
        { id: "Italy", icon: Plane, label: ["Italy", "Italy", "اٹلی", "إيطاليا"] },
        { id: "France", icon: Plane, label: ["France", "France", "فرانس", "فرنسا"] },
        { id: "Portugal", icon: Plane, label: ["Portugal", "Portugal", "پرتگال", "البرتغال"] },
        { id: "Netherlands", icon: Plane, label: ["Netherlands", "Netherlands", "نیدرلینڈز", "هولندا"] },
        { id: "United Arab Emirates", icon: Plane, label: ["UAE (Dubai)", "UAE (Dubai)", "یو اے ای (دبئی)", "الإمارات (دبي)"] },
      ] },
  ],
  work: [
    { id: "trade",
      q: ["What work can you do?", "Aap kya kaam kar sakte hain?", "آپ کیا کام کر سکتے ہیں؟", "ما العمل الذي تستطيع القيام به؟"],
      help: ["Choose your main work. We will show safe, legal job channels for this work. Never pay anyone for a job.",
             "Apna main kaam choose karein. Hum is kaam ke liye safe, legal job channels dikhayenge. Job ke liye kisi ko paisay kabhi na dein.",
             "اپنا اصل کام منتخب کریں۔ ہم اس کام کے لیے محفوظ، قانونی جاب چینلز دکھائیں گے۔ نوکری کے لیے کسی کو پیسے کبھی نہ دیں۔",
             "اختر عملك الرئيسي. سنعرض قنوات وظائف آمنة وقانونية لهذا العمل. لا تدفع لأحد مقابل وظيفة أبداً."],
      options: [
        { id: "construction", icon: HardHat, label: ["Construction / Labour", "Construction / Mazdoor", "تعمیرات / مزدور", "بناء / عامل"] },
        { id: "driver", icon: Car, label: ["Driver", "Driver", "ڈرائیور", "سائق"] },
        { id: "skilled", icon: Wrench, label: ["Electrician / Plumber / Welder", "Electrician / Plumber / Welder", "الیکٹریشن / پلمبر / ویلڈر", "كهربائي / سباك / لحّام"] },
        { id: "medical", icon: Stethoscope, label: ["Nurse / Doctor", "Nurse / Doctor", "نرس / ڈاکٹر", "ممرض / طبيب"] },
        { id: "it", icon: Cpu, label: ["Computer / Engineer", "Computer / Engineer", "کمپیوٹر / انجینئر", "حاسوب / مهندس"] },
        { id: "chef", icon: ChefHat, label: ["Chef / Hotel work", "Chef / Hotel ka kaam", "شیف / ہوٹل کا کام", "طاهٍ / عمل فندقي"] },
        { id: "other", icon: Hammer, label: ["Other work", "Doosra kaam", "دوسرا کام", "عمل آخر"] },
      ] },
    { id: "experience",
      q: ["How much experience do you have?", "Aap ko kitna tajurba hai?", "آپ کو کتنا تجربہ ہے؟", "كم خبرتك؟"],
      help: ["Experience means time you have done this work. Be honest — your papers must match the truth.",
             "Tajurba matlab aap ne yeh kaam kitna arsa kiya hai. Sach batayein — aap ke papers sach se milne chahiye.",
             "تجربہ مطلب آپ نے یہ کام کتنا عرصہ کیا ہے۔ سچ بتائیں — آپ کے کاغذات سچ سے ملنے چاہئیں۔",
             "الخبرة تعني مدة قيامك بهذا العمل. كن صادقاً — يجب أن تطابق أوراقك الحقيقة."],
      options: [
        { id: "none", icon: User, label: ["No experience yet", "Abhi tajurba nahi", "ابھی تجربہ نہیں", "لا خبرة بعد"] },
        { id: "some", icon: Clock, label: ["1–2 years", "1–2 saal", "1–2 سال", "1–2 سنة"] },
        { id: "much", icon: CheckCircle2, label: ["3 years or more", "3 saal ya zyada", "3 سال یا زیادہ", "3 سنوات أو أكثر"] },
      ] },
    { id: "region",
      q: ["Where do you want to work?", "Kahan kaam karna chahte hain?", "کہاں کام کرنا چاہتے ہیں؟", "أين تريد أن تعمل؟"],
      help: ["Gulf means Saudi Arabia, UAE, Qatar and nearby countries. Europe means Germany, Italy and nearby countries.",
             "Gulf ka matlab hai Saudi Arabia, UAE, Qatar aur qareebi mulk. Europe ka matlab hai Germany, Italy aur qareebi mulk.",
             "گلف کا مطلب ہے سعودی عرب، یو اے ای، قطر اور قریبی ممالک۔ یورپ کا مطلب ہے جرمنی، اٹلی اور قریبی ممالک۔",
             "الخليج يعني السعودية والإمارات وقطر والدول القريبة. أوروبا تعني ألمانيا وإيطاليا والدول القريبة."],
      options: [
        { id: "any", icon: Globe2, label: ["Any country", "Koi bhi mulk", "کوئی بھی ملک", "أي بلد"] },
        { id: "gulf", icon: Plane, label: ["Gulf (Saudi, UAE, Qatar…)", "Gulf (Saudi, UAE, Qatar…)", "گلف (سعودی، یو اے ای، قطر…)", "الخليج (السعودية، الإمارات، قطر…)"] },
        { id: "europe", icon: Plane, label: ["Europe (Germany, Italy…)", "Europe (Germany, Italy…)", "یورپ (جرمنی، اٹلی…)", "أوروبا (ألمانيا، إيطاليا…)"] },
        { id: "korea", icon: Plane, label: ["South Korea", "South Korea", "جنوبی کوریا", "كوريا الجنوبية"] },
      ] },
  ],
  visit: [
    { id: "country",
      q: ["Which country do you want to visit?", "Kis mulk visit karna chahte hain?", "کس ملک کا وزٹ کرنا چاہتے ہیں؟", "أي بلد تريد زيارته؟"],
      help: ["Choose the country. A visit visa is only for a short visit — working on it is illegal in most countries.", "Mulk choose karein. Visit visa sirf short visit ke liye hai — is par kaam karna zyada tar mulkon mein illegal hai.", "ملک منتخب کریں۔ وزٹ ویزا صرف مختصر وزٹ کے لیے ہے — اس پر کام کرنا زیادہ تر ممالک میں غیر قانونی ہے۔", "اختر البلد. تأشيرة الزيارة لزيارة قصيرة فقط — العمل بها غير قانوني في معظم الدول."],
      options: [
        { id: "any", icon: Globe2, label: ["Show me options", "Options dikhayein", "آپشنز دکھائیں", "أرني الخيارات"] },
        { id: "Thailand", icon: Plane, label: ["Thailand", "Thailand", "تھائی لینڈ", "تايلاند"] },
        { id: "United Kingdom", icon: Plane, label: ["United Kingdom", "United Kingdom", "برطانیہ", "المملكة المتحدة"] },
        { id: "Canada", icon: Plane, label: ["Canada", "Canada", "کینیڈا", "كندا"] },
        { id: "United States", icon: Plane, label: ["United States", "United States", "امریکا", "الولايات المتحدة"] },
        { id: "United Arab Emirates", icon: Plane, label: ["UAE (Dubai)", "UAE (Dubai)", "یو اے ای (دبئی)", "الإمارات (دبي)"] },
        { id: "Germany", icon: Plane, label: ["Germany / Schengen", "Germany / Schengen", "جرمنی / شینگن", "ألمانيا / شنغن"] },
        { id: "Singapore", icon: Plane, label: ["Singapore", "Singapore", "سنگاپور", "سنغافورة"] },
      ] },
    { id: "purpose",
      q: ["Why are you visiting?", "Visit kyun karna hai?", "وزٹ کیوں کرنا ہے؟", "لماذا تزور؟"],
      help: ["Be honest. The officer checks your real reason, money, travel plan and proof you will return home.", "Sach batayein. Officer asal wajah, paisay, travel plan aur wapsi ka saboot check karta hai.", "سچ بتائیں۔ افسر اصل وجہ، پیسے، سفری منصوبہ اور واپسی کا ثبوت چیک کرتا ہے۔", "كن صادقاً. يتحقق الموظف من سببك الحقيقي ومالك وخطة سفرك ودليل عودتك."],
      options: [
        { id: "holiday", icon: Plane, label: ["Holiday / sightseeing", "Chhutti / ghoomna", "چھٹی / سیر", "إجازة / سياحة"] },
        { id: "family", icon: Users, label: ["Family / friends", "Family / dost", "خاندان / دوست", "عائلة / أصدقاء"] },
        { id: "business", icon: Briefcase, label: ["Business meeting", "Business meeting", "کاروباری میٹنگ", "اجتماع عمل"] },
      ] },
    { id: "when",
      q: ["When do you want to go?", "Kab jana hai?", "کب جانا ہے؟", "متى تريد الذهاب؟"],
      help: ["Apply early. Appointment waiting time in your country is extra, so do not book non-refundable tickets before the visa.", "Jald apply karein. Aap ke mulk mein appointment ka intezar alag hota hai, is liye visa se pehle non-refundable ticket na lein.", "جلد اپلائی کریں۔ آپ کے ملک میں اپائنٹمنٹ انتظار الگ ہوتا ہے، اس لیے ویزا سے پہلے ناقابل واپسی ٹکٹ نہ لیں۔", "قدّم مبكراً. وقت انتظار الموعد في بلدك إضافي، فلا تحجز تذاكر غير قابلة للاسترداد قبل التأشيرة."],
      options: [
        { id: "soon", icon: CalendarClock, label: ["In the next 1–3 months", "Aglay 1–3 mahinay mein", "اگلے 1–3 مہینے میں", "في الأشهر 1–3 القادمة"] },
        { id: "later", icon: CalendarClock, label: ["After 3 months", "3 mahinay ke baad", "3 مہینے کے بعد", "بعد 3 أشهر"] },
        { id: "notfixed", icon: CalendarClock, label: ["Date not fixed yet", "Tareekh abhi pakki nahi", "تاریخ ابھی پکی نہیں", "التاريخ غير ثابت بعد"] },
      ] },
    { id: "who",
      q: ["Alone or with family?", "Akelay ya family ke saath?", "اکیلے یا خاندان کے ساتھ؟", "وحدك أم مع العائلة؟"],
      help: ["Every person needs their own application and documents, including children. Family applications are checked together.", "Har banday ki apni application aur documents chahiye, bachon samait. Family applications saath check hoti hain.", "ہر بندے کی اپنی درخواست اور دستاویزات چاہئیں، بچوں سمیت۔ خاندانی درخواستیں ساتھ چیک ہوتی ہیں۔", "كل شخص يحتاج طلبه ومستنداته، بمن فيهم الأطفال. تُفحص طلبات العائلة معاً."],
      options: [
        { id: "alone", icon: User, label: ["Alone", "Akelay", "اکیلے", "وحدي"] },
        { id: "family", icon: Users, label: ["With family / children", "Family / bachon ke saath", "خاندان / بچوں کے ساتھ", "مع العائلة / الأطفال"] },
      ] },
  ],
  hajj: [
    { id: "journey",
      q: ["Hajj or Umrah?", "Hajj ya Umrah?", "حج یا عمرہ؟", "حج أم عمرة؟"],
      help: ["Hajj has fixed dates and country quota. Umrah is open most of the year with official season deadlines. Never pay for a guaranteed seat or a free Nusuk permit.", "Hajj ki fixed dates aur mulk quota hota hai. Umrah saal ke zyada hissay mein open hota hai official season deadlines ke saath. Guaranteed seat ya free Nusuk permit ke paisay kabhi na dein.", "حج کی مقررہ تاریخیں اور ملک کوٹہ ہوتا ہے۔ عمرہ سال کے زیادہ حصے میں سرکاری سیزن تاریخوں کے ساتھ کھلا ہوتا ہے۔ گارنٹی شدہ سیٹ یا مفت نسک پرمٹ کے پیسے کبھی نہ دیں۔", "للحج تواريخ ثابتة وحصة لكل بلد. العمرة مفتوحة معظم السنة بمواعيد موسم رسمية. لا تدفع أبداً مقابل مقعد مضمون أو تصريح نسك المجاني."],
      options: [
        { id: "umrah", icon: MoonStar, label: ["Umrah", "Umrah", "عمرہ", "عمرة"], hint: ["Check official season deadlines first", "Pehle official season deadlines check karein", "پہلے سرکاری سیزن تاریخیں چیک کریں", "تحقق أولاً من مواعيد الموسم الرسمية"] },
        { id: "hajj", icon: MoonStar, label: ["Hajj", "Hajj", "حج", "حج"], hint: ["Quota and fixed dates — official route only", "Quota aur fixed dates — sirf official route", "کوٹہ اور مقررہ تاریخیں — صرف سرکاری راستہ", "حصة وتواريخ ثابتة — المسار الرسمي فقط"] },
      ] },
    { id: "style",
      q: ["Simple or comfortable stay?", "Simple stay ya comfortable stay?", "سادہ قیام یا آرام دہ قیام؟", "إقامة بسيطة أم مريحة؟"],
      help: ["Money changes hotel distance, room sharing and transport comfort. It never changes the rites, and nobody can guarantee a permit or Rawdah slot.", "Paisay hotel ki doori, room sharing aur transport comfort badaltay hain. Manasik nahi badaltay, aur permit ya Rawdah slot ki guarantee koi nahi de sakta.", "پیسے ہوٹل کی دوری، کمرہ شیئرنگ اور ٹرانسپورٹ آرام بدلتے ہیں۔ مناسک نہیں بدلتے، اور پرمٹ یا روضہ سلاٹ کی ضمانت کوئی نہیں دے سکتا۔", "المال يغيّر مسافة الفندق ومشاركة الغرفة وراحة النقل. لا يغيّر المناسك، ولا أحد يضمن تصريحاً أو موعد روضة."],
      options: [
        { id: "simple", icon: Wallet, label: ["Simple / lower cost", "Simple / kam kharcha", "سادہ / کم خرچہ", "بسيطة / تكلفة أقل"] },
        { id: "comfort", icon: Crown, label: ["Comfortable / VIP area", "Comfortable / VIP area", "آرام دہ / وی آئی پی ایریا", "مريحة / منطقة VIP"] },
      ] },
    { id: "family",
      q: ["Alone, or family and children with you?", "Akelay, ya family aur bachay saath hain?", "اکیلے، یا خاندان اور بچے ساتھ ہیں؟", "وحدك، أم العائلة والأطفال معك؟"],
      help: ["Children cost depends on age and whether they need a bed/seat. The Hajj & Umrah separate page has the full family expense calculator.", "Bachon ka kharcha umar aur bed/seat par depend karta hai. Hajj & Umrah alag page par poora family expense calculator hai.", "بچوں کا خرچہ عمر اور بستر/سیٹ پر منحصر ہے۔ حج و عمرہ الگ صفحے پر پورا خاندانی اخراجات کیلکولیٹر ہے۔", "تكلفة الأطفال تعتمد على العمر والحاجة لسرير/مقعد. صفحة الحج والعمرة المنفصلة فيها حاسبة مصاريف العائلة كاملة."],
      options: [
        { id: "alone", icon: User, label: ["Alone", "Akelay", "اکیلے", "وحدي"] },
        { id: "family", icon: Users, label: ["Family with me", "Family saath hai", "خاندان ساتھ ہے", "العائلة معي"] },
        { id: "children", icon: Users, label: ["Family and small children", "Family aur chotay bachay", "خاندان اور چھوٹے بچے", "العائلة وأطفال صغار"] },
      ] },
  ],
  ...CATEGORY_QUESTIONS,
};


/* Field -> sub-field, one page at a time (owner order 21 Dec 2026;
   research: top study platforms classify by discipline AND
   sub-discipline + level + country, and top visa apps open a
   dedicated page per destination country). After the user picks a
   broad field (Medical, Computer/IT, Construction...), the NEXT page
   asks the exact sub-field (Dentist, Doctor, AI, Electrician...) and
   only then moves forward. Technical names stay in English in every
   language, like country names. */
const tq = (en: string): Quad => [en, en, en, en];
interface SubOption { id: string; label: string; hint?: string }
const STUDY_SUBFIELDS: Record<string, SubOption[]> = {
  medical: [
    { id: "dentist", label: "Dentist (BDS / DDS)", hint: "Teeth doctor" },
    { id: "doctor", label: "Doctor (MBBS / MD)" },
    { id: "nurse", label: "Nursing & Midwifery" },
    { id: "pharmacy", label: "Pharmacy (PharmD)" },
    { id: "physio", label: "Physiotherapy & Rehabilitation" },
    { id: "lab", label: "Medical Laboratory / Radiology" },
    { id: "publichealth", label: "Public Health & Epidemiology" },
    { id: "vet", label: "Veterinary Medicine (DVM)" },
    { id: "other-medical", label: "Other medical field" },
  ],
  computer: [
    { id: "cs", label: "Computer Science (CS)" },
    { id: "software", label: "Software Engineering" },
    { id: "ai", label: "Artificial Intelligence (AI)" },
    { id: "data", label: "Data Science" },
    { id: "cyber", label: "Cyber Security" },
    { id: "itnetworks", label: "IT / Networks / Information Systems" },
    { id: "other-computer", label: "Other computer field" },
  ],
  engineering: [
    { id: "civil", label: "Civil Engineering" },
    { id: "electrical", label: "Electrical Engineering" },
    { id: "mechanical", label: "Mechanical Engineering" },
    { id: "chemical", label: "Chemical Engineering" },
    { id: "computer-eng", label: "Computer Engineering" },
    { id: "architecture", label: "Architecture / Urban Planning" },
    { id: "other-engineering", label: "Other engineering field" },
  ],
  business: [
    { id: "management", label: "Management / MBA" },
    { id: "accounting", label: "Accounting" },
    { id: "finance", label: "Finance / Islamic Finance" },
    { id: "marketing", label: "Marketing" },
    { id: "economics", label: "Economics" },
    { id: "other-business", label: "Other business field" },
  ],
  arts: [
    { id: "education", label: "Education / Teacher Training" },
    { id: "law", label: "Law (LLB / LLM)" },
    { id: "psychology", label: "Psychology" },
    { id: "media", label: "Journalism & Media" },
    { id: "social", label: "Social Sciences / Public Policy" },
    { id: "other-arts", label: "Other subject" },
  ],
  law: [
    { id: "llb", label: "Law (LLB)" },
    { id: "international-law", label: "International Law (LLM)" },
    { id: "business-law", label: "Business / Corporate Law" },
    { id: "other-law", label: "Other law field" },
  ],
  science: [
    { id: "physics", label: "Physics" },
    { id: "chemistry", label: "Chemistry" },
    { id: "biology", label: "Biological Sciences" },
    { id: "maths", label: "Mathematics / Statistics" },
    { id: "environment", label: "Environmental Science" },
    { id: "other-science", label: "Other science field" },
  ],
  agriculture: [
    { id: "agriculture-general", label: "Agriculture" },
    { id: "crop", label: "Crop / Plant Science" },
    { id: "animal", label: "Animal Science" },
    { id: "food", label: "Food Science & Technology" },
    { id: "other-agriculture", label: "Other agriculture field" },
  ],
  design: [
    { id: "architecture", label: "Architecture" },
    { id: "urban", label: "Urban Planning" },
    { id: "graphic", label: "Graphic / Product Design" },
    { id: "other-design", label: "Other design field" },
  ],
  hospitality: [
    { id: "hotel", label: "Hotel Management" },
    { id: "tourism", label: "Tourism Management" },
    { id: "culinary", label: "Culinary Arts (Chef)" },
    { id: "other-hospitality", label: "Other hospitality field" },
  ],
};
const WORK_SUBFIELDS: Record<string, SubOption[]> = {
  construction: [
    { id: "mason", label: "Mason (mistri)" },
    { id: "steel-fixer", label: "Steel Fixer" },
    { id: "scaffolder", label: "Scaffolder" },
    { id: "painter", label: "Painter" },
    { id: "labour", label: "Construction Worker / Helper" },
    { id: "cleaner", label: "Cleaner" },
    { id: "agriculture", label: "Agriculture Worker" },
  ],
  skilled: [
    { id: "electrician", label: "Electrician" },
    { id: "plumber", label: "Plumber" },
    { id: "welder", label: "Welder" },
    { id: "mechanic", label: "Mechanic" },
    { id: "technician", label: "Technician" },
    { id: "hvac", label: "AC / HVAC Technician" },
  ],
  medical: [
    { id: "nurse", label: "Nurse" },
    { id: "doctor", label: "Doctor" },
    { id: "dentist", label: "Dentist" },
    { id: "lab-tech", label: "Medical Laboratory Technician" },
    { id: "pharmacist", label: "Pharmacist" },
    { id: "care", label: "Care Worker" },
  ],
  it: [
    { id: "software", label: "Software / IT" },
    { id: "engineer", label: "Engineer" },
    { id: "data-ai", label: "Data / AI" },
    { id: "technician", label: "Technician" },
  ],
  chef: [
    { id: "chef", label: "Chef / Cook" },
    { id: "waiter", label: "Waiter / Service" },
    { id: "housekeeping", label: "Housekeeping" },
    { id: "hotel-desk", label: "Hotel Front Desk" },
  ],
  driver: [
    { id: "car-driver", label: "Car Driver" },
    { id: "truck-driver", label: "Truck Driver" },
    { id: "bus-driver", label: "Bus Driver" },
    { id: "delivery", label: "Delivery Rider / Driver" },
  ],
  other: [
    { id: "sales", label: "Sales / Shop Work" },
    { id: "office", label: "Office / Admin" },
    { id: "security", label: "Security Guard" },
    { id: "tailor", label: "Tailor" },
    { id: "beauty", label: "Barber / Beauty Work" },
    { id: "other-work", label: "Other work" },
  ],
};

/** The exact sub-field question for the broad field already chosen,
 *  or null when no broad field is chosen yet / door has none. */
function subQuestionFor(door: EasyDoor, answers: Record<string, string>): Question | null {
  const parentId = door === "study" ? "field" : door === "work" ? "trade" : "";
  if (!parentId) return null;
  const parent = answers[parentId];
  const subs = door === "study" ? (parent ? STUDY_SUBFIELDS[parent] : undefined)
                               : (parent ? WORK_SUBFIELDS[parent] : undefined);
  if (!subs) return null;
  const parentLabel = QUESTIONS[door].find((q) => q.id === parentId)?.options.find((o) => o.id === parent)?.label[0] ?? parent;
  return {
    id: door === "study" ? "subfield" : "subtrade",
    q: door === "study"
      ? [`${parentLabel} — which exact field?`, `${parentLabel} — exact konsi field?`, `${parentLabel} — درست کونسی فیلڈ؟`, `${parentLabel} — أي مجال بالضبط؟`]
      : [`${parentLabel} — which exact work?`, `${parentLabel} — exact konsa kaam?`, `${parentLabel} — درست کونسا کام؟`, `${parentLabel} — أي عمل بالضبط؟`],
    help: ["Choose your exact field. We match only options where this exact field is really available or listed — a broad field name alone is never proof.",
           "Apni exact field choose karein. Hum sirf woh options match karte hain jahan yeh exact field asal mein mojood ya listed hai — sirf broad field ka naam saboot nahi hota.",
           "اپنی درست فیلڈ منتخب کریں۔ ہم صرف وہ آپشنز ملاتے ہیں جہاں یہ درست فیلڈ اصل میں موجود یا درج ہے — صرف بڑی فیلڈ کا نام ثبوت نہیں ہوتا۔",
           "اختر مجالك الدقيق. نطابق فقط الخيارات التي يتوفر فيها هذا المجال الدقيق فعلاً أو يُدرج — اسم المجال الواسع وحده ليس دليلاً أبداً."],
    options: subs.map((o) => ({
      id: o.id,
      icon: door === "study" ? GraduationCap : Briefcase,
      label: tq(o.label),
      hint: o.hint ? tq(o.hint) : undefined,
    })),
  };
}

/** Full question list for a door, with the sub-field page inserted
 *  right after the broad field/trade page once it is chosen. */
function questionsFor(door: EasyDoor, answers: Record<string, string>): Question[] {
  const base = QUESTIONS[door];
  const sub = subQuestionFor(door, answers);
  if (!sub) return base;
  const parentId = door === "study" ? "field" : "trade";
  const idx = base.findIndex((q) => q.id === parentId);
  return [...base.slice(0, idx + 1), sub, ...base.slice(idx + 1)];
}

/* Funding page (owner order 21 Dec 2026): right after the country is
   chosen, the NEXT page asks the funding type — Fully Funded,
   Partially Funded, Tuition-Free/Tuition Covered, Scholarship/Discount,
   Self-Funded, or all — and the page after that shows universities /
   study routes of THAT funding type in the chosen country. Matching
   uses the catalogue's verified fundingKind classification; a discount
   or check-official scholarship is never shown as fully funded. */
export const FUNDING_KINDS_BY_ANSWER: Record<string, FundingKind[]> = {
  "fully-funded": ["fully-funded"],
  "partial": ["partial"],
  "tuition": ["tuition-only"],
  "discount-check": ["discount", "check-official"],
  "self-funded": ["self-funded"],
  "all": ["fully-funded", "partial", "tuition-only", "discount", "check-official", "self-funded"],
};
export function fundingMatches(answer: string | undefined, s: StudyListing): boolean {
  if (!answer) return true;
  const kinds = FUNDING_KINDS_BY_ANSWER[answer];
  return kinds ? kinds.includes(fundingKind(s)) : true;
}
export function fundingAnswerLabel(answer: string | undefined, t: (q: Quad) => string): string {
  const opt = QUESTIONS.study.find((q) => q.id === "funding")?.options.find((o) => o.id === answer);
  return opt ? t(opt.label) : t(["All funding types", "Saari funding types", "تمام فنڈنگ اقسام", "كل أنواع التمويل"]);
}

const CHECKLISTS: Record<EasyDoor, Quad[]> = {
  study: [
    ["Passport (valid 6+ months)", "Passport (6+ mahinay valid)", "پاسپورٹ (6+ مہینے کارآمد)", "جواز سفر (صالح 6+ أشهر)"],
    ["School / degree certificates", "School / degree certificates", "اسکول / ڈگری سرٹیفکیٹس", "شهادات المدرسة / الدرجة"],
    ["Marks sheets (transcripts)", "Marks sheets (transcripts)", "مارکس شیٹس", "كشوف الدرجات"],
    ["CNIC copy", "CNIC copy", "شناختی کارڈ کی نقل", "نسخة بطاقة الهوية"],
    ["Passport-size photos", "Passport-size photos", "پاسپورٹ سائز تصاویر", "صور بحجم الجواز"],
    ["English test result, if asked (IELTS)", "English test result, agar manga jaye (IELTS)", "انگریزی ٹیسٹ کا نتیجہ، اگر مانگا جائے (IELTS)", "نتيجة اختبار الإنجليزية إن طُلبت (IELTS)"],
  ],
  work: [
    ["Passport (valid 6+ months)", "Passport (6+ mahinay valid)", "پاسپورٹ (6+ مہینے کارآمد)", "جواز سفر (صالح 6+ أشهر)"],
    ["CNIC copy", "CNIC copy", "شناختی کارڈ کی نقل", "نسخة بطاقة الهوية"],
    ["Work experience papers", "Kaam ke tajurbay ke papers", "کام کے تجربے کے کاغذات", "أوراق خبرة العمل"],
    ["Skill certificate / diploma, if you have one", "Skill certificate / diploma, agar hai", "مہارت سرٹیفکیٹ / ڈپلومہ، اگر ہے", "شهادة مهارة / دبلوم إن وجدت"],
    ["Passport-size photos", "Passport-size photos", "پاسپورٹ سائز تصاویر", "صور بحجم الجواز"],
    ["Police character certificate (some countries)", "Police character certificate (kuch mulk)", "پولیس کردار سرٹیفکیٹ (کچھ ممالک)", "شهادة حسن سيرة من الشرطة (بعض الدول)"],
  ],
  visit: [
    ["Passport (valid 6+ months)", "Passport (6+ mahinay valid)", "پاسپورٹ (6+ مہینے کارآمد)", "جواز سفر (صالح 6+ أشهر)"],
    ["CNIC copy", "CNIC copy", "شناختی کارڈ کی نقل", "نسخة بطاقة الهوية"],
    ["Passport-size photos", "Passport-size photos", "پاسپورٹ سائز تصاویر", "صور بحجم الجواز"],
    ["Bank statement / funds proof", "Bank statement / funds proof", "بینک اسٹیٹمنٹ / فنڈز ثبوت", "كشف حساب / إثبات أموال"],
    ["Travel plan + return plan", "Travel plan + wapsi plan", "سفری منصوبہ + واپسی منصوبہ", "خطة سفر + خطة عودة"],
    ["Hotel booking or invitation", "Hotel booking ya invitation", "ہوٹل بکنگ یا دعوت نامہ", "حجز فندق أو دعوة"],
    ["Travel insurance, if required", "Travel insurance, agar lazmi ho", "ٹریول انشورنس، اگر لازم ہو", "تأمين سفر إن لزم"],
  ],
  hajj: [
    ["Passport", "Passport", "پاسپورٹ", "جواز سفر"],
    ["CNIC copy", "CNIC copy", "شناختی کارڈ کی نقل", "نسخة بطاقة الهوية"],
    ["Passport-size photos", "Passport-size photos", "پاسپورٹ سائز تصاویر", "صور بحجم الجواز"],
    ["Vaccination / health certificate", "Vaccination / health certificate", "ویکسینیشن / صحت سرٹیفکیٹ", "شهادة تطعيم / صحة"],
    ["Official booking proof (Pak Hajj app / Nusuk)", "Official booking proof (Pak Hajj app / Nusuk)", "سرکاری بکنگ ثبوت (Pak Hajj app / نسک)", "إثبات حجز رسمي (Pak Hajj / نسك)"],
    ["Official payment receipt", "Official payment receipt", "سرکاری ادائیگی رسید", "إيصال دفع رسمي"],
  ],
  ...CATEGORY_CHECKLISTS,
};

const firstSentence = (s: string) => {
  const cut = s.split(/(?<=[.!?])\s/)[0] ?? s;
  return cut.length > 220 ? `${cut.slice(0, 217)}…` : cut;
};
const domainOf = (url: string) => url.replace(/^https?:\/\//, "").replace(/\/$/, "");

interface EasyResult {
  key: string;
  title: string;
  canApply: string;
  cost: string;
  lastDate: string;
  documents: string;
  nextStep: string;
  process: string[];
  why: string[];
  missing: string[];
  url: string;
  source: string;
  checked: string;
}

/* Full step-by-step process shown on the separate Guide page for every
   option (owner order 21 Dec 2026). Catalogue routes use their own
   verified steps; these are the safe official-channel steps. */
function officialProcess(t: (q: Quad) => string, first?: string): string[] {
  return [
    ...(first ? [first] : []),
    t(["Open the official website below and create your own account there. Never use an agent's account or email.",
       "Neeche official website kholein aur wahan apna account khud banayein. Agent ka account ya email kabhi use na karein.",
       "نیچے سرکاری ویب سائٹ کھولیں اور وہاں اپنا اکاؤنٹ خود بنائیں۔ ایجنٹ کا اکاؤنٹ یا ای میل کبھی استعمال نہ کریں۔",
       "افتح الموقع الرسمي أدناه وأنشئ حسابك بنفسك هناك. لا تستخدم حساب وكيل أو بريده أبداً."]),
    t(["On the official page, confirm eligibility, last date, fees and the exact document list for your nationality before paying anything.",
       "Official page par kuch pay karne se pehle apni nationality ke liye eligibility, aakhri tareekh, fees aur exact document list confirm karein.",
       "سرکاری صفحے پر کچھ ادا کرنے سے پہلے اپنی قومیت کے لیے اہلیت، آخری تاریخ، فیس اور درست دستاویز فہرست تصدیق کریں۔",
       "في الصفحة الرسمية، أكّد الأهلية وآخر موعد والرسوم وقائمة المستندات الدقيقة لجنسيتك قبل دفع أي شيء."]),
    t(["Prepare every document in the checklist below. Attest/apostille and translate only where the official rules ask.",
       "Neeche checklist ka har document tayyar karein. Attestation/apostille aur translation sirf wahan karwayein jahan official rules mangain.",
       "نیچے چیک لسٹ کی ہر دستاویز تیار کریں۔ تصدیق/اپوسٹل اور ترجمہ صرف وہاں کروائیں جہاں سرکاری قواعد مانگیں۔",
       "جهّز كل مستند في القائمة أدناه. صدّق وترجم فقط حيث تطلب القواعد الرسمية."]),
    t(["Fill the official form yourself, field by field, exactly as on your passport. Upload your file and pay only the official fee inside the official portal.",
       "Official form khud field by field bharein, bilkul passport jaisa. Apni file upload karein aur sirf official portal ke andar official fees pay karein.",
       "سرکاری فارم خود فیلڈ بہ فیلڈ بھریں، بالکل پاسپورٹ جیسا۔ اپنی فائل اپلوڈ کریں اور صرف سرکاری پورٹل کے اندر سرکاری فیس ادا کریں۔",
       "املأ النموذج الرسمي بنفسك، حقلاً بحقل، تماماً كما في جوازك. ارفع ملفك وادفع الرسوم الرسمية داخل البوابة الرسمية فقط."]),
    t(["If asked, book biometrics / appointment / interview only through the official channel, and track your status only on the official website.",
       "Agar manga jaye to biometrics / appointment / interview sirf official channel se book karein, aur status sirf official website par check karein.",
       "اگر مانگا جائے تو بائیو میٹرکس / اپائنٹمنٹ / انٹرویو صرف سرکاری چینل سے بک کریں، اور اسٹیٹس صرف سرکاری ویب سائٹ پر چیک کریں۔",
       "إن طُلب، احجز البصمات / الموعد / المقابلة عبر القناة الرسمية فقط، وتتبّع حالتك في الموقع الرسمي فقط."]),
    t(["Keep every receipt and reference number safe. Nobody can guarantee a visa, scholarship, job or seat — never pay for a guarantee.",
       "Har receipt aur reference number mehfooz rakhein. Visa, scholarship, job ya seat ki guarantee koi nahi de sakta — guarantee ke paisay kabhi na dein.",
       "ہر رسید اور حوالہ نمبر محفوظ رکھیں۔ ویزا، اسکالرشپ، نوکری یا سیٹ کی ضمانت کوئی نہیں دے سکتا — ضمانت کے پیسے کبھی نہ دیں۔",
       "احتفظ بكل إيصال ورقم مرجعي. لا أحد يضمن تأشيرة أو منحة أو وظيفة أو مقعداً — لا تدفع مقابل ضمان أبداً."]),
  ];
}

function studyResults(answers: Record<string, string>, t: (q: Quad) => string, lang: Lang, ctx: GlobalContext): EasyResult[] {
  // No degree selection (owner order 21 Dec 2026): universities are
  // arranged by field, and each route card shows its own levels.
  const field = answers.field ?? "all";
  const subfield = answers.subfield ?? "";
  const subLabel = isExactSubfield(subfield)
    ? (STUDY_SUBFIELDS[field] ?? []).find((o) => o.id === subfield)?.label ?? ""
    : "";
  const exactSub = (x: StudyListing) => listingMatchesSubfield(x, subfield);
  const fieldMatch = (s: StudyListing) => listingMatchesFieldSelection(s, field, subfield);
  const dest = ctx.destination !== "any" ? ctx.destination : (answers.country && answers.country !== "any" ? answers.country : "");
  const scored = STUDY
    .filter((s) => s.id !== "maeci-italy" && (!s.status || s.status === "open") && !isExpired(s.deadline)) // closed / not-open / deadline-expired routes are never shown as apply-able
    // A route whose own eligibility is for Pakistani nationals only is not
    // shown as apply-able to another nationality — their country may have
    // its own route on the same official site.
    .filter((s) => ctx.nationality === "Pakistan" || !isPakistanOnlyText(`${s.title} ${s.eligibility}`))
    .filter((s) => !dest || s.country === dest || s.country.includes("Multiple"))
    // Funding type chosen right after the country decides what shows:
    // Fully Funded never shows a discount/self-funded route, and so on.
    .filter((s) => fundingMatches(answers.funding, s))
    // Owner order 22 Dec 2026: a selected field shows ONLY that field's
    // routes (Medical -> only medical, IT/CS -> only IT/CS), and an exact
    // sub-field shows only routes verified for that exact sub-field.
    .filter((s) => fieldMatch(s))
    // Owner order 22 Dec 2026: the chosen level (BS/MS/PhD/Diploma…)
    // also hard-filters — only routes stating that level show.
    .filter((s) => listingMatchesLevel(s, answers.level))
    .map((s) => {
      let score = 0;
      const why: string[] = [];
      const missing: string[] = [];
      why.push(t([`Level match: you chose ${LEVEL_LABELS[answers.level ?? "all"] ?? "All levels"}; this route states: ${s.level}. Choose the exact programme on the official site.`, `Level match: aap ne ${LEVEL_LABELS[answers.level ?? "all"] ?? "All levels"} choose kiya; is route mein likha hai: ${s.level}. Exact programme official site par choose karein.`, `لیول میل: آپ نے ${LEVEL_LABELS[answers.level ?? "all"] ?? "All levels"} منتخب کیا؛ اس راستے میں لکھا ہے: ${s.level}۔ درست پروگرام سرکاری ویب سائٹ پر منتخب کریں۔`, `تطابق المستوى: اخترت ${LEVEL_LABELS[answers.level ?? "all"] ?? "All levels"}؛ هذا المسار يذكر: ${s.level}. اختر البرنامج الدقيق في الموقع الرسمي.`]));
      if (field !== "all" && fieldMatch(s)) { score += 4; why.push(t(["Your field is available here (checked on the official site).", "Aap ki field yahan mojood hai (official site par check kiya gaya).", "آپ کی فیلڈ یہاں موجود ہے (سرکاری ویب سائٹ پر چیک کیا گیا)۔", "مجالك متوفر هنا (تم التحقق في الموقع الرسمي)."])); }
      if (subLabel && exactSub(s)) { score += 3; why.push(t([`Your exact field — ${subLabel} — is named in the official programme list for this option.`, `Aap ki exact field — ${subLabel} — is option ki official programme list mein naam ke saath hai.`, `آپ کی درست فیلڈ — ${subLabel} — اس آپشن کی سرکاری پروگرام فہرست میں نام کے ساتھ ہے۔`, `مجالك الدقيق — ${subLabel} — مذكور بالاسم في قائمة البرامج الرسمية لهذا الخيار.`])); }
      else if (subLabel) { missing.push(t([`Confirm the exact ${subLabel} programme on the official programme finder before applying — a broad field name alone does not prove ${subLabel} is offered or funded here.`, `Apply karne se pehle official programme finder par exact ${subLabel} programme confirm karein — sirf broad field ka naam yeh saboot nahi ke ${subLabel} yahan offered ya funded hai.`, `اپلائی کرنے سے پہلے سرکاری پروگرام فائنڈر پر درست ${subLabel} پروگرام تصدیق کریں — صرف بڑی فیلڈ کا نام یہ ثبوت نہیں کہ ${subLabel} یہاں پیش یا فنڈ ہوتا ہے۔`, `أكّد برنامج ${subLabel} الدقيق في مكتشف البرامج الرسمي قبل التقديم — اسم المجال الواسع وحده لا يثبت أن ${subLabel} يُقدَّم أو يُموَّل هنا.`])); }
      if (answers.funding && answers.funding !== "all") { score += 3; why.push(t([`Funding matches your choice: ${fundingAnswerLabel(answers.funding, t)} (${FUNDING_LABELS[fundingKind(s)]}). Confirm exact coverage on the official call — no scholarship is guaranteed.`, `Funding aap ki choice se match hai: ${fundingAnswerLabel(answers.funding, t)} (${FUNDING_LABELS[fundingKind(s)]}). Exact coverage official call par confirm karein — kisi scholarship ki guarantee nahi.`, `فنڈنگ آپ کی چوائس سے ملتی ہے: ${fundingAnswerLabel(answers.funding, t)} (${FUNDING_LABELS[fundingKind(s)]})۔ درست کوریج سرکاری کال پر تصدیق کریں — کسی اسکالرشپ کی ضمانت نہیں۔`, `التمويل يطابق اختيارك: ${fundingAnswerLabel(answers.funding, t)} (${FUNDING_LABELS[fundingKind(s)]}). أكّد التغطية الدقيقة في الإعلان الرسمي — لا منحة مضمونة.`])); }
      else if (s.scholarship) { score += 1; why.push(t([`Funding: ${FUNDING_LABELS[fundingKind(s)]}.`, `Funding: ${FUNDING_LABELS[fundingKind(s)]}.`, `فنڈنگ: ${FUNDING_LABELS[fundingKind(s)]}۔`, `التمويل: ${FUNDING_LABELS[fundingKind(s)]}.`])); }
      if (dest && s.country === dest) { score += 4; why.push(t([`It is in ${s.country} — the country you chose.`, `Yeh ${s.country} mein hai — aap ka choose kiya mulk.`, `یہ ${s.country} میں ہے — آپ کا منتخب ملک۔`, `هذا في ${s.country} — البلد الذي اخترته.`])); }
      if (ctx.residence && ctx.residence !== ctx.nationality) missing.push(t([`You live in ${ctx.residence} with a ${ctx.nationality} passport: apply at the consulate/centre for ${ctx.residence}, and check whether this scholarship counts nationality, residence, or both.`,
        `Aap ${ctx.residence} mein rehte hain aur passport ${ctx.nationality} ka hai: ${ctx.residence} ke consulate/centre se apply karein, aur check karein ke scholarship nationality, residence, ya dono count karti hai.`,
        `آپ ${ctx.residence} میں رہتے ہیں اور پاسپورٹ ${ctx.nationality} کا ہے: ${ctx.residence} کے قونصل خانے/مرکز سے اپلائی کریں، اور چیک کریں کہ اسکالرشپ قومیت، رہائش، یا دونوں گنتی ہے۔`,
        `تقيم في ${ctx.residence} وجوازك من ${ctx.nationality}: قدّم لدى قنصلية/مركز ${ctx.residence}، وتحقق هل المنحة تحسب الجنسية أو الإقامة أو كليهما.`]));
      { const r = requirementFor(s); missing.push(t([`IELTS: ${r.ieltsAnswer} Minimum: ${r.ieltsOverall}; each module: ${r.ieltsEachModule}`,
        `IELTS: ${r.ieltsAnswer} Minimum: ${r.ieltsOverall}; har module: ${r.ieltsEachModule}`,
        `IELTS: ${r.ieltsAnswer} کم از کم: ${r.ieltsOverall}؛ ہر ماڈیول: ${r.ieltsEachModule}`,
        `IELTS: ${r.ieltsAnswer} الحد الأدنى: ${r.ieltsOverall}؛ كل قسم: ${r.ieltsEachModule}`])); }
      if (s.minMarks) missing.push(t([`You need about ${s.minMarks}% marks for this one.`, `Is ke liye takreeban ${s.minMarks}% marks chahiye.`, `اس کے لیے تقریباً ${s.minMarks}٪ نمبر چاہئیں۔`, `تحتاج نحو ${s.minMarks}٪ من الدرجات لهذا.`]));
      if (s.scholarship) missing.push(t(["Scholarship is not guaranteed. Many people apply. Apply to 2–3 options.", "Scholarship ki guarantee nahi. Bohot log apply karte hain. 2–3 options mein apply karein.", "اسکالرشپ کی ضمانت نہیں۔ بہت لوگ اپلائی کرتے ہیں۔ 2–3 آپشنز میں اپلائی کریں۔", "المنحة غير مضمونة. كثيرون يتقدمون. قدّم لخيارين أو ثلاثة."]));
      return { s, score, why, missing };
    })
    .sort((a, b) => b.score - a.score);
  const strong = scored.filter((x) => x.score >= 4).slice(0, 3);
  // A specific chosen country must never end in an empty screen: show its
  // closest verified routes, or an honest country roadmap when we have
  // no verified route loaded for it yet (never an invented one).
  const picked = strong.length ? strong : (dest || field !== "all") ? scored.slice(0, 3) : [];
  const levelLabel = answers.level && answers.level !== "all" ? LEVEL_LABELS[answers.level] ?? "" : "";
  const fieldLabel = [subLabel || (field !== "all" ? t(fieldGroup(field).label) : ""), levelLabel].filter(Boolean).join(" · ");
  if (dest && picked.length === 0) {
    return [{
      key: `study-generic-${dest}-${field}-${subfield}-${answers.level ?? ""}`,
      title: `${dest} — ${t(["Study", "Parhai (Study)", "پڑھائی (اسٹڈی)", "الدراسة"])}`,
      canApply: t([
        `We do not have a verified ${fundingAnswerLabel(answers.funding, t)}${fieldLabel ? ` ${fieldLabel}` : ""} study route loaded for ${dest} yet — only ${fieldLabel || "your chosen field"} routes are shown for your field, never other fields, so this list is honestly empty rather than filled with unrelated options, and we will not invent fees, deadlines or links. Go Back and choose another funding type to see other routes in ${dest}. Use the universities in ${dest} shown on this page: open the official university website, find Admissions / Apply, and check your exact programme, teaching language, fees and deadline there.`,
        `Hamary paas abhi ${dest} ke liye verified ${fundingAnswerLabel(answers.funding, t)}${fieldLabel ? ` ${fieldLabel}` : ""} study route load nahi hai — aap ki field ke liye sirf ${fieldLabel || "usi field"} ke routes dikhaye jatay hain, doosri fields kabhi nahi, is liye yeh list ghair-related options se bharne ke bajaye sach mein khaali hai, aur fees, deadlines ya links invent nahi karenge. Wapas ja kar doosri funding type choose karein taake ${dest} ke doosray routes dikhein. Is page par dikhai gayi ${dest} ki universities use karein: official university website kholein, Admissions / Apply dhoondhein, aur apna exact programme, teaching language, fees aur deadline wahan check karein.`,
        `ہمارے پاس ابھی ${dest} کے لیے تصدیق شدہ اسٹڈی راستہ لوڈ نہیں ہے، اس لیے فیس، تاریخیں یا لنکس ایجاد نہیں کریں گے۔ اس صفحے پر دکھائی گئی ${dest} کی یونیورسٹیاں استعمال کریں: سرکاری یونیورسٹی ویب سائٹ کھولیں، داخلہ/اپلائی تلاش کریں، اور اپنا درست پروگرام، تدریسی زبان، فیس اور آخری تاریخ وہاں چیک کریں۔`,
        `ليس لدينا مسار دراسة موثّق محمّل لـ${dest} بعد، فلن نخترع رسوماً أو مواعيد أو روابط. استخدم جامعات ${dest} المعروضة في هذه الصفحة: افتح موقع الجامعة الرسمي، وابحث عن القبول/التقديم، وتحقق من برنامجك الدقيق ولغة التدريس والرسوم والموعد هناك.`]),
      cost: t(["Pay only the fee shown inside the official university/government portal. Admission is never guaranteed and nobody can sell it to you.",
               "Sirf wohi fees dein jo official university/government portal ke andar dikhe. Admission ki guarantee kabhi nahi hoti aur koi use bech nahi sakta.",
               "صرف وہی فیس دیں جو سرکاری یونیورسٹی/حکومتی پورٹل کے اندر نظر آئے۔ داخلے کی ضمانت کبھی نہیں ہوتی اور کوئی اسے بیچ نہیں سکتا۔",
               "ادفع فقط الرسوم الظاهرة داخل بوابة الجامعة/الحكومة الرسمية. القبول غير مضمون أبداً ولا أحد يستطيع بيعه لك."]),
      lastDate: t(["Each university sets its own deadline. Check it on the official programme page and apply early — visa time is extra.",
                   "Har university ki apni deadline hoti hai. Official programme page par check karein aur jald apply karein — visa ka waqt alag lagta hai.",
                   "ہر یونیورسٹی کی اپنی آخری تاریخ ہوتی ہے۔ سرکاری پروگرام صفحے پر چیک کریں اور جلد اپلائی کریں — ویزا کا وقت الگ لگتا ہے۔",
                   "لكل جامعة موعدها الخاص. تحقق منه في صفحة البرنامج الرسمية وقدّم مبكراً — وقت التأشيرة إضافي."]),
      documents: t(["Passport, school/degree certificates, marks sheets, photos, and English test result if the programme asks. Full list below.",
                    "Passport, school/degree certificates, marks sheets, photos, aur English test result agar programme mange. Poori list neeche hai.",
                    "پاسپورٹ، اسکول/ڈگری سرٹیفکیٹس، مارکس شیٹس، تصاویر، اور انگریزی ٹیسٹ نتیجہ اگر پروگرام مانگے۔ پوری فہرست نیچے ہے۔",
                    "جواز، شهادات مدرسة/درجة، كشوف درجات، صور، ونتيجة اختبار إنجليزية إن طلبها البرنامج. القائمة الكاملة أدناه."]),
      nextStep: t([
        `Open a ${dest} university's official website from the list on this page, choose your programme, then scan your CV/documents here so we match your education and field to it.`,
        `Is page ki list se ${dest} ki kisi university ki official website kholein, apna programme choose karein, phir yahan apni CV/documents scan karein taake hum aap ki taleem aur field us se match karein.`,
        `اس صفحے کی فہرست سے ${dest} کی کسی یونیورسٹی کی سرکاری ویب سائٹ کھولیں، اپنا پروگرام منتخب کریں، پھر یہاں اپنی CV/دستاویزات اسکین کریں تاکہ ہم آپ کی تعلیم اور فیلڈ اس سے ملائیں۔`,
        `افتح الموقع الرسمي لإحدى جامعات ${dest} من القائمة في هذه الصفحة، واختر برنامجك، ثم امسح سيرتك/مستنداتك هنا لنطابق تعليمك ومجالك معه.`]),
      why: [t(["Honest country roadmap — no invented fee, deadline, link or percentage.", "Sachha country roadmap — koi invented fees, deadline, link ya percentage nahi.", "سچا ملکی روڈ میپ — کوئی ایجاد شدہ فیس، تاریخ، لنک یا فیصد نہیں۔", "خارطة بلد صادقة — لا رسوم أو مواعيد أو روابط أو نسب مخترعة."])],
      missing: [t(["Check recognition of the degree in your home country and the student-visa rules for your nationality before paying anything.",
                   "Kuch bhi pay karne se pehle degree ki recognition apne mulk mein aur apni nationality ke student-visa rules check karein.",
                   "کچھ بھی ادا کرنے سے پہلے ڈگری کی تسلیم اپنے ملک میں اور اپنی قومیت کے اسٹوڈنٹ ویزا قواعد چیک کریں۔",
                   "تحقق من الاعتراف بالدرجة في بلدك وقواعد تأشيرة الطالب لجنسيتك قبل دفع أي شيء."])],
      process: officialProcess(t),
      url: "", source: t(["Official university / government channel only", "Sirf official university / government channel", "صرف سرکاری یونیورسٹی / حکومتی چینل", "قناة الجامعة/الحكومة الرسمية فقط"]), checked: "20 Dec 2026",
    }];
  }
  return picked.map(({ s, why, missing }) => ({
    key: s.id,
    title: `${s.title} — ${s.country}`,
    canApply: firstSentence(s.eligibility),
    cost: `${s.budget === "Free to apply" ? t(["Applying is free. ", "Apply free hai. ", "اپلائی مفت ہے۔ ", "التقديم مجاني. "]) : ""}${firstSentence(s.funding)}`,
    lastDate: s.deadline
      ? `${fmtDate(s.deadline, localeForLang(lang))}. ${firstSentence(s.deadlineNote)}`
      : `Deadline not confirmed — check official page. ${firstSentence(s.deadlineNote)}`,
    documents: requirementFor(s).documents.join("; "),
    nextStep: s.steps[0] ?? t(["Open the official site below.", "Neeche official site kholein.", "نیچے سرکاری ویب سائٹ کھولیں۔", "افتح الموقع الرسمي أدناه."]),
    process: s.steps.length ? s.steps : officialProcess(t),
    why, missing,
    url: s.url, source: s.source, checked: s.lastChecked,
  }));
}

function workResults(answers: Record<string, string>, t: (q: Quad) => string, ctx: GlobalContext): EasyResult[] {
  const tradeMap: Record<string, string[]> = {
    construction: ["Construction Worker", "Steel Fixer", "Mason", "Scaffolder", "Cleaner", "Painter", "Manufacturing Worker", "Agriculture Worker"],
    driver: ["Driver"],
    skilled: ["Electrician", "Plumber", "Welder", "Technician", "Mechanic"],
    medical: ["Nurse", "Doctor"],
    it: ["IT", "Engineer"],
    chef: ["Chef", "Housekeeping"],
    other: ["All trades"],
  };
  const SUB_TRADE: Record<string, string[]> = {
    mason: ["Mason"], "steel-fixer": ["Steel Fixer"], scaffolder: ["Scaffolder"],
    painter: ["Painter"], labour: ["Construction Worker", "Manufacturing Worker"],
    cleaner: ["Cleaner"], agriculture: ["Agriculture Worker"],
    electrician: ["Electrician"], plumber: ["Plumber"], welder: ["Welder"],
    mechanic: ["Mechanic"], technician: ["Technician"], hvac: ["Technician"],
    nurse: ["Nurse"], doctor: ["Doctor"], dentist: ["Doctor"],
    "lab-tech": ["Technician"], pharmacist: ["Doctor"], care: ["Nurse", "Housekeeping"],
    software: ["IT"], engineer: ["Engineer"], "data-ai": ["IT"],
    chef: ["Chef"], waiter: ["Housekeeping"], housekeeping: ["Housekeeping"],
    "hotel-desk": ["Housekeeping"], "car-driver": ["Driver"], "truck-driver": ["Driver"],
    "bus-driver": ["Driver"], delivery: ["Driver"],
    sales: ["All trades"], office: ["All trades"], security: ["All trades"],
    tailor: ["All trades"], beauty: ["All trades"], "other-work": ["All trades"],
  };
  const wanted = (answers.subtrade ? SUB_TRADE[answers.subtrade] : undefined)
    ?? tradeMap[answers.trade ?? "other"] ?? ["All trades"];
  const dest = ctx.destination !== "any" ? ctx.destination : "";
  const scored = JOB_CHANNELS
    // Pakistan-government channels (BEOE/OEC) are for Pakistani workers;
    // other nationalities get the global channels instead.
    .filter((j) => ctx.nationality === "Pakistan" || !/beoe|oec|pakistan/i.test(`${j.id} ${j.title} ${j.source}`))
    .filter((j) => !dest || j.countries.includes(dest))
    .map((j) => {
    let score = 0;
    const why: string[] = [];
    const missing: string[] = [];
    if (j.trades.some((tr) => wanted.includes(tr))) { score += 4; why.push(t(["Your work is listed here.", "Aap ka kaam yahan listed hai.", "آپ کا کام یہاں درج ہے۔", "عملك مدرج هنا."])); }
    if (j.trades.includes("All trades")) { score += 1; }
    if (answers.region === "gulf" && j.region === "Gulf") { score += 3; why.push(t(["It is for Gulf countries — your choice.", "Yeh Gulf mulkon ke liye hai — aap ki pasand.", "یہ گلف ممالک کے لیے ہے — آپ کی پسند۔", "هذا لدول الخليج — اختيارك."])); }
    if (answers.region === "europe" && (j.region === "Europe" || j.countries.includes("Germany") || j.countries.includes("Italy"))) { score += 3; why.push(t(["It is for Europe — your choice.", "Yeh Europe ke liye hai — aap ki pasand.", "یہ یورپ کے لیے ہے — آپ کی پسند۔", "هذا لأوروبا — اختيارك."])); }
    if (answers.region === "korea" && j.countries.includes("South Korea")) { score += 4; why.push(t(["It is for South Korea — your choice.", "Yeh South Korea ke liye hai — aap ki pasand.", "یہ جنوبی کوریا کے لیے ہے — آپ کی پسند۔", "هذا لكوريا الجنوبية — اختيارك."])); }
    if (answers.experience === "none") missing.push(t(["You have no experience yet. Some jobs need experience — check each job carefully, and never pay to “buy” experience papers.", "Aap ko abhi tajurba nahi. Kuch jobs mein tajurba chahiye — har job ghaur se check karein, aur tajurbay ke jhoote papers kabhi na khareedein.", "آپ کو ابھی تجربہ نہیں۔ کچھ نوکریوں میں تجربہ چاہیے — ہر نوکری غور سے چیک کریں، اور تجربے کے جھوٹے کاغذات کبھی نہ خریدیں۔", "لا خبرة لديك بعد. بعض الوظائف تحتاج خبرة — تحقق من كل وظيفة، ولا تشترِ أوراق خبرة مزورة أبداً."]));
    missing.push(firstSentence(j.scamCheck));
    return { j, score, why, missing };
  }).sort((a, b) => b.score - a.score);
  const strongWork = scored.filter((x) => x.score >= 4).slice(0, 3);
  // A specific chosen country must never end in an empty screen: show its
  // closest verified work channels, or an honest country roadmap when we
  // have no verified channel loaded for it yet (never an invented one).
  const pickedWork = strongWork.length ? strongWork : dest ? scored.slice(0, 2) : [];
  if (dest && pickedWork.length === 0) {
    return [{
      key: `work-generic-${dest}`,
      title: `${dest} — ${t(["Job / Work", "Naukri (Job)", "نوکری (جاب)", "وظيفة / عمل"])}`,
      canApply: t([
        `We do not have a verified work channel loaded for ${dest} yet, so we will not invent jobs or links. A legal work route normally needs a real employer offer first, then a work permit/visa from the official ${dest} immigration authority. Check the official ${dest} government immigration/labour website and its embassy in ${ctx.residence || "your country of residence"}.`,
        `Hamary paas abhi ${dest} ke liye verified work channel load nahi hai, is liye jobs ya links invent nahi karenge. Legal work route mein aam tor par pehle asal employer ki offer chahiye, phir official ${dest} immigration authority se work permit/visa. Official ${dest} government immigration/labour website aur ${ctx.residence || "apne rehne walay mulk"} mein us ki embassy check karein.`,
        `ہمارے پاس ابھی ${dest} کے لیے تصدیق شدہ ورک چینل لوڈ نہیں ہے، اس لیے نوکریاں یا لنکس ایجاد نہیں کریں گے۔ قانونی ورک راستے میں عام طور پر پہلے اصل آجر کی پیشکش چاہیے، پھر سرکاری ${dest} امیگریشن اتھارٹی سے ورک پرمٹ/ویزا۔ سرکاری ${dest} حکومت امیگریشن/لیبر ویب سائٹ اور ${ctx.residence || "اپنے رہائشی ملک"} میں اس کا سفارت خانہ چیک کریں۔`,
        `ليس لدينا قناة عمل موثّقة محمّلة لـ${dest} بعد، فلن نخترع وظائف أو روابط. مسار العمل القانوني يحتاج عادة عرض صاحب عمل حقيقي أولاً، ثم تصريح عمل/تأشيرة من سلطة هجرة ${dest} الرسمية. تحقق من موقع حكومة ${dest} الرسمي للهجرة/العمل وسفارتها في ${ctx.residence || "بلد إقامتك"}.`]),
      cost: t(["Never pay anyone for a job, a work permit or an offer letter. A real employer does not sell jobs.",
               "Job, work permit ya offer letter ke liye kisi ko paisay kabhi na dein. Asal employer job bechta nahi.",
               "نوکری، ورک پرمٹ یا آفر لیٹر کے لیے کسی کو پیسے کبھی نہ دیں۔ اصل آجر نوکری بیچتا نہیں۔",
               "لا تدفع لأحد مقابل وظيفة أو تصريح عمل أو خطاب عرض أبداً. صاحب العمل الحقيقي لا يبيع الوظائف."]),
      lastDate: t(["Jobs change every day. Check official lists today and verify every employer before sending documents.",
                   "Jobs roz badalti hain. Aaj official lists check karein aur documents bhejne se pehle har employer verify karein.",
                   "نوکریاں روز بدلتی ہیں۔ آج سرکاری فہرستیں چیک کریں اور دستاویزات بھیجنے سے پہلے ہر آجر کی تصدیق کریں۔",
                   "الوظائف تتغير كل يوم. تحقق من القوائم الرسمية اليوم وتأكد من كل صاحب عمل قبل إرسال المستندات."]),
      documents: t(["Passport, CNIC copy, experience papers, skill certificate if you have one, photos. Full list below.",
                    "Passport, CNIC copy, tajurbay ke papers, skill certificate agar hai, photos. Poori list neeche hai.",
                    "پاسپورٹ، شناختی کارڈ نقل، تجربے کے کاغذات، مہارت سرٹیفکیٹ اگر ہے، تصاویر۔ پوری فہرست نیچے ہے۔",
                    "جواز، نسخة هوية، أوراق خبرة، شهادة مهارة إن وجدت، صور. القائمة الكاملة أدناه."]),
      nextStep: t([
        `Scan your CV/documents here so we match your trade and experience to ${dest}, and check only official ${dest} government channels for the work-permit rules for your nationality.`,
        `Yahan apni CV/documents scan karein taake hum aap ka hunar aur tajurba ${dest} se match karein, aur apni nationality ke work-permit rules sirf official ${dest} government channels par check karein.`,
        `یہاں اپنی CV/دستاویزات اسکین کریں تاکہ ہم آپ کا ہنر اور تجربہ ${dest} سے ملائیں، اور اپنی قومیت کے ورک پرمٹ قواعد صرف سرکاری ${dest} حکومتی چینلز پر چیک کریں۔`,
        `امسح سيرتك/مستنداتك هنا لنطابق مهنتك وخبرتك مع ${dest}، وتحقق من قواعد تصريح العمل لجنسيتك في قنوات حكومة ${dest} الرسمية فقط.`]),
      why: [t(["Honest country roadmap — no invented job, link or percentage.", "Sachha country roadmap — koi invented job, link ya percentage nahi.", "سچا ملکی روڈ میپ — کوئی ایجاد شدہ نوکری، لنک یا فیصد نہیں۔", "خارطة بلد صادقة — لا وظائف أو روابط أو نسب مخترعة."])],
      missing: [t(["A visit visa does not allow work in most countries. Never travel on a visit visa to work illegally.",
                   "Visit visa par zyada tar mulkon mein kaam allowed nahi. Illegal kaam ke liye visit visa par safar kabhi na karein.",
                   "وزٹ ویزا پر زیادہ تر ممالک میں کام کی اجازت نہیں۔ غیر قانونی کام کے لیے وزٹ ویزا پر سفر کبھی نہ کریں۔",
                   "تأشيرة الزيارة لا تسمح بالعمل في معظم الدول. لا تسافر بتأشيرة زيارة للعمل غير القانوني أبداً."])],
      process: officialProcess(t),
      url: "", source: t(["Official government immigration/labour channel only", "Sirf official government immigration/labour channel", "صرف سرکاری حکومتی امیگریشن/لیبر چینل", "قناة الحكومة الرسمية للهجرة/العمل فقط"]), checked: "20 Dec 2026",
    }];
  }
  return pickedWork.map(({ j, why, missing }) => ({
    key: j.id,
    title: j.title,
    canApply: t([`Countries: ${j.countries.join(", ")}. Work: ${j.trades.join(", ")}.`, `Mulk: ${j.countries.join(", ")}. Kaam: ${j.trades.join(", ")}.`, `ممالک: ${j.countries.join("، ")}۔ کام: ${j.trades.join("، ")}۔`, `الدول: ${j.countries.join("، ")}. العمل: ${j.trades.join("، ")}.`]),
    cost: `${t(["Never pay anyone for a job. ", "Job ke liye kisi ko paisay kabhi na dein. ", "نوکری کے لیے کسی کو پیسے کبھی نہ دیں۔ ", "لا تدفع لأحد مقابل وظيفة أبداً. "])}${firstSentence(j.salaryNote)}`,
    lastDate: t(["Jobs change every day. Check the official list today and apply fast to real jobs.", "Jobs roz badalti hain. Aaj hi official list check karein aur asal jobs mein jald apply karein.", "نوکریاں روز بدلتی ہیں۔ آج ہی سرکاری فہرست چیک کریں اور اصل نوکریوں میں جلد اپلائی کریں۔", "الوظائف تتغير كل يوم. تحقق من القائمة الرسمية اليوم وقدّم بسرعة للوظائف الحقيقية."]),
    documents: t(["Passport, CNIC copy, experience papers, photos. Full list below.", "Passport, CNIC copy, tajurbay ke papers, photos. Poori list neeche hai.", "پاسپورٹ، شناختی کارڈ نقل، تجربے کے کاغذات، تصاویر۔ پوری فہرست نیچے ہے۔", "جواز، نسخة هوية، أوراق خبرة، صور. القائمة الكاملة أدناه."]),
    nextStep: j.how[0] ?? t(["Open the official site below.", "Neeche official site kholein.", "نیچے سرکاری ویب سائٹ کھولیں۔", "افتح الموقع الرسمي أدناه."]),
    process: j.how.length ? j.how : officialProcess(t),
    why, missing,
    url: j.url, source: j.source, checked: j.lastChecked,
  }));
}


function visitResults(answers: Record<string, string>, t: (q: Quad) => string, ctx: GlobalContext): EasyResult[] {
  const dest = ctx.destination !== "any" ? ctx.destination : (answers.country && answers.country !== "any" ? answers.country : "");
  const chosen = dest ? GUIDES.filter((g) => g.destination === dest) : GUIDES.slice(0, 3);
  if (dest && chosen.length === 0) {
    // Honest global fallback: no verified guide loaded for this destination
    // yet — safe roadmap, no invented link, fee or ratio.
    return [{
      key: `visit-generic-${dest}`,
      title: `${dest} — ${t(["Visit visa", "Visit visa", "وزٹ ویزا", "تأشيرة زيارة"])}`,
      canApply: t([
        `We do not have a verified ${dest} guide loaded yet, so we will not invent fees or links. Check on the official ${dest} government/embassy website whether a ${ctx.nationality || "your"} passport needs a visa, an eVisa/ETA, or is visa-free — this depends on your nationality.`,
        `Hamary paas abhi verified ${dest} guide load nahi hai, is liye fees ya links invent nahi karenge. Official ${dest} government/embassy website par check karein ke ${ctx.nationality || "aap ke"} passport ko visa chahiye, eVisa/ETA chahiye, ya visa-free hai — yeh aap ki nationality par depend karta hai.`,
        `ہمارے پاس ابھی تصدیق شدہ ${dest} گائیڈ لوڈ نہیں ہے، اس لیے فیس یا لنکس ایجاد نہیں کریں گے۔ سرکاری ${dest} حکومت/سفارت خانہ ویب سائٹ پر چیک کریں کہ ${ctx.nationality || "آپ کے"} پاسپورٹ کو ویزا چاہیے، eVisa/ETA چاہیے، یا ویزا فری ہے — یہ آپ کی قومیت پر منحصر ہے۔`,
        `ليس لدينا دليل موثّق لـ${dest} محمّل بعد، فلن نخترع رسوماً أو روابط. تحقق في موقع حكومة/سفارة ${dest} الرسمي هل يحتاج جواز ${ctx.nationality || "بلدك"} تأشيرة أو تأشيرة إلكترونية أو إعفاء — يعتمد هذا على جنسيتك.`]),
      cost: t(["Pay only the fee shown inside the official portal. Never transfer visa fees to a personal account or agent.",
               "Sirf wohi fees dein jo official portal ke andar dikhe. Visa fees kabhi personal account ya agent ko transfer na karein.",
               "صرف وہی فیس دیں جو سرکاری پورٹل کے اندر نظر آئے۔ ویزا فیس کبھی ذاتی اکاؤنٹ یا ایجنٹ کو منتقل نہ کریں۔",
               "ادفع فقط الرسوم الظاهرة داخل البوابة الرسمية. لا تحوّل رسوم التأشيرة أبداً لحساب شخصي أو وكيل."]),
      lastDate: t(["Apply early. Appointment waiting time in your country of residence is extra — book through the official channel only.",
                   "Jald apply karein. Aap ke rehne walay mulk mein appointment ka intezar alag hota hai — booking sirf official channel se karein.",
                   "جلد اپلائی کریں۔ آپ کے رہائشی ملک میں اپائنٹمنٹ انتظار الگ ہوتا ہے — بکنگ صرف سرکاری چینل سے کریں۔",
                   "قدّم مبكراً. وقت انتظار الموعد في بلد إقامتك إضافي — احجز عبر القناة الرسمية فقط."]),
      documents: t(["Passport, photos, bank statement/funds, travel plan, hotel or invitation, insurance where required, and proof you will return. Full list below.",
                    "Passport, photos, bank statement/funds, travel plan, hotel ya invitation, jahan lazmi ho insurance, aur wapsi ka saboot. Poori list neeche hai.",
                    "پاسپورٹ، تصاویر، بینک اسٹیٹمنٹ/فنڈز، سفری منصوبہ، ہوٹل یا دعوت، جہاں لازم ہو انشورنس، اور واپسی کا ثبوت۔ پوری فہرست نیچے ہے۔",
                    "جواز، صور، كشف حساب/أموال، خطة سفر، فندق أو دعوة، تأمين إن لزم، ودليل عودة. القائمة الكاملة أدناه."]),
      nextStep: t([
        `Find the official ${dest} embassy/consulate for ${ctx.residence || "your country of residence"} through the ${dest} foreign-ministry website, then follow only that channel.`,
        `${ctx.residence || "Apne rehne walay mulk"} ke liye official ${dest} embassy/consulate ${dest} foreign-ministry website se dhoondhein, phir sirf usi channel ko follow karein.`,
        `${ctx.residence || "اپنے رہائشی ملک"} کے لیے سرکاری ${dest} سفارت خانہ/قونصل خانہ ${dest} وزارت خارجہ ویب سائٹ سے تلاش کریں، پھر صرف اسی چینل کی پیروی کریں۔`,
        `ابحث عن سفارة/قنصلية ${dest} الرسمية لـ${ctx.residence || "بلد إقامتك"} عبر موقع وزارة خارجية ${dest}، ثم اتبع تلك القناة فقط.`]),
      why: [t(["Honest global roadmap — no invented fee, link or percentage.", "Sachha global roadmap — koi invented fees, link ya percentage nahi.", "سچا عالمی روڈ میپ — کوئی ایجاد شدہ فیس، لنک یا فیصد نہیں۔", "خارطة عالمية صادقة — لا رسوم أو روابط أو نسب مخترعة."])],
      missing: [t(["A visit visa does not allow work in most countries. Never pay for a guaranteed visa or fake documents.",
                   "Visit visa par zyada tar mulkon mein kaam allowed nahi. Guaranteed visa ya jaali documents ke paisay kabhi na dein.",
                   "وزٹ ویزا پر زیادہ تر ممالک میں کام کی اجازت نہیں۔ گارنٹی شدہ ویزا یا جعلی دستاویزات کے پیسے کبھی نہ دیں۔",
                   "تأشيرة الزيارة لا تسمح بالعمل في معظم الدول. لا تدفع أبداً مقابل تأشيرة مضمونة أو مستندات مزورة."])],
      process: officialProcess(t),
      url: "", source: t(["Official embassy/government channel only", "Sirf official embassy/government channel", "صرف سرکاری سفارت خانہ/حکومتی چینل", "القناة الرسمية للسفارة/الحكومة فقط"]), checked: "18 Dec 2026",
    }];
  }
  return chosen.slice(0, 3).map((g) => {
    const first = g.links[0];
    return {
      key: `visit-${g.destination}`,
      title: `${g.destination} — ${t(["Visit visa", "Visit visa", "وزٹ ویزا", "تأشيرة زيارة"])}`,
      canApply: `${g.authority}. ${g.formName}.`,
      cost: g.feeNote,
      lastDate: g.timeNote,
      documents: t(["Passport, CNIC copy, photos, bank statement, travel plan, hotel/invitation and insurance where required. Full list below.", "Passport, CNIC copy, photos, bank statement, travel plan, hotel/invitation aur jahan lazmi ho insurance. Poori list neeche hai.", "پاسپورٹ، شناختی کارڈ نقل، تصاویر، بینک اسٹیٹمنٹ، سفری منصوبہ، ہوٹل/دعوت اور جہاں لازم ہو انشورنس۔ پوری فہرست نیچے ہے۔", "جواز، نسخة هوية، صور، كشف حساب، خطة سفر، فندق/دعوة وتأمين إن لزم. القائمة الكاملة أدناه."]),
      nextStep: g.whereApply,
      why: [t(["Official authority and official apply link are shown with the full domain.", "Official authority aur official apply link full domain ke saath dikhaya gaya hai.", "سرکاری اتھارٹی اور سرکاری اپلائی لنک مکمل ڈومین کے ساتھ دکھایا گیا ہے۔", "تظهر الجهة الرسمية ورابط التقديم الرسمي مع النطاق الكامل."])],
      missing: [t(["A visit visa does not allow work. Never pay for a guaranteed visa, fake booking or fake bank statement.", "Visit visa par kaam allowed nahi. Guaranteed visa, jaali booking ya jaali bank statement ke paisay kabhi na dein.", "وزٹ ویزا پر کام کی اجازت نہیں۔ گارنٹی شدہ ویزا، جعلی بکنگ یا جعلی بینک اسٹیٹمنٹ کے پیسے کبھی نہ دیں۔", "تأشيرة الزيارة لا تسمح بالعمل. لا تدفع أبداً مقابل تأشيرة مضمونة أو حجز مزور أو كشف حساب مزور."]), ...g.special.slice(0, 2)],
      process: officialProcess(t, g.whereApply),
      url: first?.url ?? "", source: g.authority, checked: "17 Dec 2026",
    };
  });
}

function hajjResults(answers: Record<string, string>, t: (q: Quad) => string): EasyResult[] {
  const umrah = answers.journey !== "hajj";
  const comfort = answers.style === "comfort";
  if (umrah) return [{
    key: "umrah-official",
    title: t(["Umrah — official route", "Umrah — official route", "عمرہ — سرکاری راستہ", "العمرة — المسار الرسمي"]),
    canApply: t(["Check your exact route on Nusuk / KSA Visa / MoRA before paying anyone. Pakistan routes may require a MoRA-attested operator; eligibility depends on passport and residence.", "Kisi ko pay karne se pehle apna exact route Nusuk / KSA Visa / MoRA par check karein. Pakistan route mein MoRA-attested operator lazmi ho sakta hai; eligibility passport aur residence par depend karti hai.", "کسی کو ادائیگی سے پہلے اپنا درست راستہ نسک / KSA Visa / وزارت پر چیک کریں۔ پاکستان راستے میں وزارت سے تصدیق شدہ آپریٹر لازم ہو سکتا ہے؛ اہلیت پاسپورٹ اور رہائش پر منحصر ہے۔", "تحقق من مسارك الدقيق في نسك / KSA Visa / الوزارة قبل الدفع لأي شخص. قد يتطلب مسار باكستان مشغّلاً معتمداً؛ وتعتمد الأهلية على الجواز والإقامة."]),
    cost: t(["Official Umrah visa: US$80 + US$10.50 + US$10.50 + medical insurance (KSA Visa). Hotel/transport/package prices are operator estimates — get the split in writing.", "Official Umrah visa: US$80 + US$10.50 + US$10.50 + medical insurance (KSA Visa). Hotel/transport/package prices operator estimates hain — split likh kar lein.", "سرکاری عمرہ ویزا: 80 + 10.50 + 10.50 ڈالر + طبی انشورنس (KSA Visa)۔ ہوٹل/ٹرانسپورٹ/پیکج قیمتیں آپریٹر تخمینے ہیں — تقسیم لکھ کر لیں۔", "تأشيرة العمرة الرسمية: 80 + 10.50 + 10.50 دولاراً + تأمين طبي (KSA Visa). أسعار الفندق/النقل/الباقة تقديرات مشغّل — خذ التفصيل كتابة."]),
    lastDate: t(["Umrah 1448: last visa issuance 9 Mar 2027, last entry 23 Mar 2027, last departure 7 Apr 2027. Confirm in Nusuk before booking.", "Umrah 1448: visa ki aakhri tareekh 9 Mar 2027, entry 23 Mar 2027, wapsi 7 Apr 2027. Booking se pehle Nusuk mein confirm karein.", "عمرہ 1448: ویزا آخری تاریخ 9 مارچ 2027، داخلہ 23 مارچ 2027، واپسی 7 اپریل 2027۔ بکنگ سے پہلے نسک میں تصدیق کریں۔", "عمرة 1448: آخر إصدار تأشيرة 9 مارس 2027، آخر دخول 23 مارس 2027، آخر مغادرة 7 أبريل 2027. أكّد في نسك قبل الحجز."]),
    documents: t(["Passport, CNIC copy, photos, vaccination/health papers and official booking proof. Full list below.", "Passport, CNIC copy, photos, vaccination/health papers aur official booking proof. Poori list neeche hai.", "پاسپورٹ، شناختی کارڈ نقل، تصاویر، ویکسینیشن/صحت کاغذات اور سرکاری بکنگ ثبوت۔ پوری فہرست نیچے ہے۔", "جواز، نسخة هوية، صور، أوراق تطعيم/صحة وإثبات حجز رسمي. القائمة الكاملة أدناه."]),
    nextStep: t(["Open Nusuk/KSA Visa below, confirm your route and season dates, then book only through the official route.", "Neeche Nusuk/KSA Visa kholein, apna route aur season dates confirm karein, phir sirf official route se book karein.", "نیچے نسک/KSA Visa کھولیں، اپنا راستہ اور سیزن تاریخیں تصدیق کریں، پھر صرف سرکاری راستے سے بک کریں۔", "افتح نسك/KSA Visa أدناه، أكّد مسارك وتواريخ الموسم، ثم احجز عبر المسار الرسمي فقط."]),
    why: [comfort ? t(["Comfortable/VIP money buys closer hotel and easier transport — not different rites.", "Comfortable/VIP paisa qareebi hotel aur asaan transport deta hai — manasik alag nahi hotay.", "آرام دہ/VIP پیسہ قریبی ہوٹل اور آسان ٹرانسپورٹ دیتا ہے — مناسک الگ نہیں ہوتے۔", "مال الراحة/VIP يشتري فندقاً أقرب ونقلاً أسهل — لا مناسك مختلفة."]) : t(["Simple stay keeps cost lower; check walking distance to Haram in minutes before booking.", "Simple stay kharcha kam rakhta hai; booking se pehle Haram tak paidal minutes check karein.", "سادہ قیام خرچہ کم رکھتا ہے؛ بکنگ سے پہلے حرم تک پیدل منٹ چیک کریں۔", "الإقامة البسيطة تخفض التكلفة؛ تحقق من دقائق المشي إلى الحرم قبل الحجز."])],
    missing: [t(["Nusuk Umrah and Rawdah permits are free — never pay anyone for a permit. Nobody can guarantee a Rawdah slot.", "Nusuk Umrah aur Rawdah permits free hain — permit ke paisay kisi ko kabhi na dein. Rawdah slot ki guarantee koi nahi de sakta.", "نسک عمرہ اور روضہ پرمٹ مفت ہیں — پرمٹ کے پیسے کسی کو کبھی نہ دیں۔ روضہ سلاٹ کی ضمانت کوئی نہیں دے سکتا۔", "تصريحا نسك للعمرة والروضة مجانيان — لا تدفع لأحد مقابل تصريح. لا أحد يضمن موعد روضة."])],
    process: officialProcess(t),
    url: "https://www.nusuk.sa/en/umrah-visa/", source: "nusuk.sa · ksavisa.sa · haj.gov.sa", checked: "17 Dec 2026",
  }];
  return [{
    key: "hajj-official",
    title: t(["Hajj — official Pakistan route", "Hajj — official Pakistan route", "حج — سرکاری پاکستان راستہ", "الحج — مسار باكستان الرسمي"]),
    canApply: t(["CHANGED (MoRA notice 17/18 Dec 2026, checked 21 Dec 2026): Government Hajj Scheme 2027 registration REOPENED 21 December 2026 at 10:00am PKT for a few refund-vacated long/short seats and is OPEN now, first-come first-served, only through the Pak Hajj app / hajj.mora.gov.pk, full lump sum via 1LINK PSID. Seat count and closing date are not announced. We never register or take payment — you do it yourself on the official app/portal.", "CHANGED (MoRA notice 17/18 Dec 2026, checked 21 Dec 2026): Government Hajj Scheme 2027 registration 21 December 2026 subah 10:00 PKT dobara KHUL chuki hai aur ab OPEN hai, refund se khali chand long/short seats, first-come first-served, sirf Pak Hajj app / hajj.mora.gov.pk se, poori raqam ek saath 1LINK PSID se. Seat count aur closing date announce nahi hui. Hum registration/payment kabhi nahi karte — aap khud official app/portal par karein.", "تبدیل شدہ (وزارت اعلان 17/18 دسمبر 2026، تصدیق 21 دسمبر 2026): سرکاری حج اسکیم 2027 رجسٹریشن 21 دسمبر 2026 صبح 10:00 دوبارہ کھل چکی ہے اور اب کھلی ہے، ریفنڈ سے خالی چند طویل/مختصر سیٹیں، پہلے آئیے پہلے پائیے، صرف Pak Hajj ایپ / hajj.mora.gov.pk سے، پوری رقم ایک ساتھ 1LINK PSID سے۔ سیٹ تعداد اور اختتامی تاریخ کا اعلان نہیں ہوا۔ ہم رجسٹریشن/ادائیگی کبھی نہیں کرتے — آپ خود سرکاری ایپ/پورٹل پر کریں۔", "تغيّر (إعلان الوزارة 17/18 ديسمبر 2026، تحقق 21 ديسمبر 2026): أُعيد فتح تسجيل حصة الحج الحكومية 2027 في 21 ديسمبر 2026 الساعة 10:00 لمقاعد قليلة طويلة/قصيرة شغرت بالاسترداد وهو مفتوح الآن، بالأسبقية، فقط عبر Pak Hajj / hajj.mora.gov.pk، دفعة واحدة عبر 1LINK PSID. لم يُعلن عدد المقاعد وتاريخ الإغلاق. لا نسجّل ولا نأخذ دفعاً أبداً — أنت تفعل ذلك بنفسك في التطبيق/البوابة الرسمية."]),
    cost: t(["Hajj 2027 official cost was Rs 1,200,000 long / Rs 1,300,000 short. Re-verify next cycle before budgeting; private prices are operator estimates, never official.", "Hajj 2027 official cost Rs 12,00,000 long / Rs 13,00,000 short thi. Budget se pehle next cycle dobara verify karein; private prices operator estimates hain, official kabhi nahi.", "حج 2027 سرکاری لاگت 12,00,000 روپے طویل / 13,00,000 مختصر تھی۔ بجٹ سے پہلے اگلا سائیکل دوبارہ تصدیق کریں؛ نجی قیمتیں آپریٹر تخمینے ہیں، سرکاری کبھی نہیں۔", "كانت تكلفة حج 2027 الرسمية 1,200,000 روبية طويل / 1,300,000 قصير. تحقق للدورة التالية قبل الميزانية؛ الأسعار الخاصة تقديرات مشغّلين، ليست رسمية أبداً."]),
    lastDate: t(["OPEN now — reopened 21 December 2026 at 10:00am PKT (MoRA), first-come first-served. Closing date and seat count not announced; anyone selling a guaranteed seat is a scam red flag.", "Ab OPEN hai — 21 December 2026 subah 10:00 PKT dobara KHUL chuka hai (MoRA), first-come first-served. Closing date aur seat count announce nahi hui; guaranteed seat bechne wala scam red flag hai.", "اب کھلا ہے — 21 دسمبر 2026 صبح 10:00 دوبارہ کھل چکا ہے (وزارت)، پہلے آئیے پہلے پائیے۔ اختتامی تاریخ اور سیٹ تعداد کا اعلان نہیں ہوا؛ گارنٹی شدہ سیٹ بیچنے والا اسکیم کی علامت ہے۔", "مفتوح الآن — أُعيد الفتح في 21 ديسمبر 2026 الساعة 10:00 (الوزارة)، بالأسبقية. لم يُعلن تاريخ الإغلاق وعدد المقاعد؛ من يبيع مقعداً مضموناً علامة احتيال."]),
    documents: t(["Passport, CNIC copy, photos, vaccination/health papers and official booking proof. Full list below.", "Passport, CNIC copy, photos, vaccination/health papers aur official booking proof. Poori list neeche hai.", "پاسپورٹ، شناختی کارڈ نقل، تصاویر، ویکسینیشن/صحت کاغذات اور سرکاری بکنگ ثبوت۔ پوری فہرست نیچے ہے۔", "جواز، نسخة هوية، صور، أوراق تطعيم/صحة وإثبات حجز رسمي. القائمة الكاملة أدناه."]),
    nextStep: t(["Open MoRA below and follow only the official announcement and Pak Hajj app / official portal.", "Neeche MoRA kholein aur sirf official announcement aur Pak Hajj app / official portal follow karein.", "نیچے وزارت کھولیں اور صرف سرکاری اعلان اور Pak Hajj app / سرکاری پورٹل کی پیروی کریں۔", "افتح الوزارة أدناه واتبع الإعلان الرسمي وPak Hajj / البوابة الرسمية فقط."]),
    why: [comfort ? t(["VIP money buys distance, room sharing and transport comfort — not a different Hajj.", "VIP paisa doori, room sharing aur transport comfort deta hai — alag Hajj nahi.", "VIP پیسہ دوری، کمرہ شیئرنگ اور ٹرانسپورٹ آرام دیتا ہے — الگ حج نہیں۔", "مال VIP يشتري المسافة ومشاركة الغرفة وراحة النقل — لا حجاً مختلفاً."]) : t(["Government simple package keeps the official cost and inclusions clear.", "Government simple package official cost aur shamil cheezein saaf rakhta hai.", "سرکاری سادہ پیکج سرکاری لاگت اور شامل چیزیں واضح رکھتا ہے۔", "الباقة الحكومية البسيطة تبقي التكلفة الرسمية والمشمولات واضحة."])],
    missing: [t(["Never pay a private operator directly. The package must appear inside Pak Hajj app / official system.", "Private operator ko direct payment kabhi na karein. Package Pak Hajj app / official system ke andar nazar aana chahiye.", "نجی آپریٹر کو براہ راست ادائیگی کبھی نہ کریں۔ پیکج Pak Hajj app / سرکاری نظام کے اندر نظر آنا چاہیے۔", "لا تدفع لمشغّل خاص مباشرة أبداً. يجب أن تظهر الباقة داخل Pak Hajj / النظام الرسمي."])],
    process: officialProcess(t),
    url: "https://www.mora.gov.pk/LatestNews", source: "mora.gov.pk · hajj.mora.gov.pk", checked: "21 Dec 2026",
  }];
}

/* Universities page shown IMMEDIATELY after the funding type is chosen
   (owner orders 21 Dec 2026): country -> funding type -> universities
   ARRANGED BY FIELD. No degree selection anywhere: Computer/IT
   separate, Medical separate, Engineering, Business and every other
   field in its own section. Tapping "Choose this field" in a section
   is the field selection and opens the exact sub-field page.
   Verified routes are grouped by their own verified subjects/tags;
   directory universities are grouped only by words in their name and
   labelled as such (the directory states no field or funding). */
const FIELD_COLOURS: Record<string, string> = {
  computer: "#1e3a5f", medical: "#7f1d2d", engineering: "#8a4a0e",
  business: "#0f5f54", law: "#3d2c6b", science: "#0d4d6b",
  agriculture: "#14532d", design: "#8a3324", arts: "#5c2e0e",
  hospitality: "#1d6488", all: "#0c3d4f", general: "#38505c",
};

function FundingUniversities(props: {
  lang: Lang;
  ctx: GlobalContext;
  funding: string;
  onContinue: () => void;
  onChooseField: (fieldId: string) => void;
  onChangeFunding: () => void;
  onOpenUniversities?: () => void;
}) {
  const { lang, ctx } = props;
  const t = (q: Quad) => pick(lang, q);
  const dest = ctx.destination;
  const fundingLabel = fundingAnswerLabel(props.funding, t);
  const filter = "show-all";
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const countriesQ = useQuery({
    queryKey: ["universities-countries"],
    queryFn: () => api.searchUniversities({ query: "", country: "", limit: 1, offset: 0 }),
    enabled: dest !== "any",
  });
  const dirCountry = countriesQ.data ? directoryCountryFor(dest, countriesQ.data.countries) : null;
  /* Field-name searches surface Medical / Technology / Business etc.
     universities beyond the first alphabetical page of the directory. */
  const uniQ = useQuery({
    queryKey: ["universities-field-groups", dirCountry],
    queryFn: async () => {
      const terms = ["", "medical", "technology", "business", "agriculture", "computer", "law"];
      const pages = await Promise.all(terms.map((term) =>
        api.searchUniversities({ query: term, country: dirCountry ?? "", limit: term ? 8 : 12, offset: 0 })));
      const seen = new Set<string>();
      const merged = pages.flatMap((pg) => pg.results).filter((u) => {
        const key = `${u.name}|${u.domains[0] ?? ""}`;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
      return { merged, totalMatches: pages[0]?.totalMatches ?? 0 };
    },
    enabled: !!dirCountry,
  });
  const routes = STUDY
    .filter((x) => x.id !== "maeci-italy" && (!x.status || x.status === "open") && !isExpired(x.deadline))
    .filter((x) => ctx.nationality === "Pakistan" || !isPakistanOnlyText(`${x.title} ${x.eligibility}`))
    .filter((x) => dest === "any" || x.country === dest || x.country.includes("Multiple"))
    .filter((x) => fundingMatches(props.funding, x));
  const routeGroups = groupListingsByField(routes);
  const universities = uniQ.data?.merged ?? [];
  const uniTotal = uniQ.data?.totalMatches ?? 0;
  const uniGroups = groupDirectoryByField(universities);
  const uniLoading = dest !== "any" && (countriesQ.isPending || (!!dirCountry && uniQ.isPending));
  const place = dest === "any" ? t(["worldwide", "duniya bhar mein", "دنیا بھر میں", "في العالم"]) : dest;
  const visibleRouteGroups = filter === "show-all" ? routeGroups : routeGroups.filter((x) => x.group.id === filter);
  const visibleUniGroups = filter === "show-all" ? uniGroups : uniGroups.filter((x) => x.group.id === filter);

  const chooseButton = (fieldId: string, label: string) => (
    <button type="button" onClick={() => props.onChooseField(fieldId)}
      aria-label={`${t(["Choose this field", "Yeh field choose karein", "یہ فیلڈ منتخب کریں", "اختر هذا المجال"])}: ${label}`}
      className="mt-3 flex min-h-[60px] w-full items-center justify-center gap-2 rounded-2xl px-5 py-3.5 text-base font-extrabold text-white shadow-sm"
      style={{ backgroundColor: FIELD_COLOURS[fieldId] ?? "#0c3d4f" }}>
      {fieldId === "all"
        ? t(["All Subjects →", "Saaray Subjects →", "تمام مضامین ←", "كل المواد ←"])
        : t([`Choose ${label} →`, `${label} choose karein →`, `${label} منتخب کریں ←`, `اختر ${label} ←`])}
    </button>
  );

  return (
    <div className="mt-5">
      <h2 className="text-2xl font-extrabold leading-tight">
        {t([`${fundingLabel} — ${place}`, `${fundingLabel} — ${place}`, `${fundingLabel} — ${place}`, `${fundingLabel} — ${place}`])}
      </h2>

      <h3 className="mt-4 flex items-center gap-2 text-xl font-extrabold">
        <Sparkles className="shrink-0 text-[var(--gold)]" aria-hidden />
        {t([`Study routes (${routes.length})`, `Study routes (${routes.length})`, `اسٹڈی راستے (${routes.length})`, `مسارات الدراسة (${routes.length})`])}
      </h3>

      {visibleRouteGroups.length > 0 ? visibleRouteGroups.map(({ group, items }) => {
        const Icon = group.icon;
        const colour = FIELD_COLOURS[group.id] ?? "#0c3d4f";
        const shown = expanded[group.id] ? items : items.slice(0, 3);
        return (
          <section key={group.id} className="mt-5 rounded-3xl border-2 bg-[var(--surface)] p-4 shadow-sm sm:p-5"
            style={{ borderColor: colour }}
            aria-label={`${t(group.label)} — ${items.length}`}>
            <h4 className="flex flex-wrap items-center gap-3 text-2xl font-extrabold leading-tight">
              <span aria-hidden className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-white" style={{ backgroundColor: colour }}>
                <Icon size={26} />
              </span>
              <span className="min-w-0 flex-1">{t(group.label)}</span>
              <span className="rounded-full px-3 py-1 text-sm font-extrabold text-white" style={{ backgroundColor: colour }}>{items.length}</span>
            </h4>
            <ul className="mt-3 space-y-3">
              {shown.map((x) => (
                <li key={x.id} className="rounded-2xl border border-[var(--border)] bg-[var(--surface2)]/40 p-4">
                  <p className="text-lg font-extrabold leading-snug">{x.title}</p>
                  <p className="mt-1 text-base font-semibold text-[var(--dim)]">{x.institution} · {x.country} · {x.level}</p>
                  <p className="mt-2 flex flex-wrap gap-1.5">
                    <span className="inline-block rounded-full bg-[#a67c1f]/15 px-3 py-1.5 text-sm font-extrabold text-[var(--amber)]">{FUNDING_LABELS[fundingKind(x)]}</span>
                    {x.subjects.map((sub) => (
                      <span key={sub} className="inline-block rounded-full bg-[var(--surface)] px-3 py-1.5 text-sm font-bold text-[var(--dim)]">{sub}</span>
                    ))}
                  </p>
                  <p className="mt-2 text-base leading-relaxed"><strong>{t(["What is covered:", "Kya cover hai:", "کیا پورا ہے:", "ما المغطى:"])}</strong> {firstSentence(x.funding)}</p>
                  <p className="mt-1 text-base leading-relaxed">
                    <strong>{t(["Last date:", "Aakhri tareekh:", "آخری تاریخ:", "آخر موعد:"])}</strong>{" "}
                    {x.deadline ? fmtDate(x.deadline, localeForLang(lang)) : t(["Not confirmed — check the official page", "Confirm nahi — official page check karein", "تصدیق شدہ نہیں — سرکاری صفحہ دیکھیں", "غير مؤكد — تحقق من الصفحة الرسمية"])}
                  </p>
                  <a href={x.url} target="_blank" rel="noreferrer"
                    aria-label={`${t(["Open official website", "Official website kholein", "سرکاری ویب سائٹ کھولیں", "افتح الموقع الرسمي"])}: ${domainOf(x.url)}`}
                    className="mt-3 flex min-h-[56px] items-center justify-between gap-3 rounded-2xl border-2 border-[#0c3d4f] bg-[var(--surface)] px-4 py-3 font-extrabold dark:border-[#a67c1f]">
                    <span className="break-all" dir="ltr">{domainOf(x.url)}</span>
                    <ExternalLink size={22} className="shrink-0" aria-hidden />
                  </a>
                </li>
              ))}
            </ul>
            {items.length > 3 && (
              <button type="button" aria-expanded={!!expanded[group.id]}
                onClick={() => setExpanded((e) => ({ ...e, [group.id]: !e[group.id] }))}
                className="mt-3 flex min-h-[52px] w-full items-center justify-center rounded-2xl border-2 border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-base font-extrabold">
                {expanded[group.id]
                  ? t([`Show less in ${t(group.label)}`, `${t(group.label)} mein kam dikhayein`, `${t(group.label)} میں کم دکھائیں`, `أظهر أقل في ${t(group.label)}`])
                  : t([`Show all ${items.length} in ${t(group.label)}`, `${t(group.label)} ke saaray ${items.length} dikhayein`, `${t(group.label)} کے تمام ${items.length} دکھائیں`, `أظهر كل ${items.length} في ${t(group.label)}`])}
              </button>
            )}
            {chooseButton(group.id, t(group.label))}
          </section>
        );
      }) : (
        <div className="mt-3 rounded-3xl bg-[var(--surface2)] p-4 sm:p-5">
          <p className="text-base font-bold leading-relaxed">
            {filter !== "show-all"
              ? t([`No verified ${fundingLabel} route is loaded for ${t(fieldGroup(filter).label)} in ${place} right now. This is the truth — we will not invent one. You can still choose this field below, check the universities under it, or choose another field or funding type.`,
                   `Abhi ${place} mein ${t(fieldGroup(filter).label)} ke liye verified ${fundingLabel} route load nahi hai. Yeh sach hai — hum jhoota route nahi banayenge. Aap phir bhi neeche yeh field choose kar sakte hain, is ke neeche universities check kar sakte hain, ya doosri field ya funding type choose kar sakte hain.`,
                   `ابھی ${place} میں ${t(fieldGroup(filter).label)} کے لیے تصدیق شدہ ${fundingLabel} راستہ لوڈ نہیں ہے۔ یہ سچ ہے — ہم جھوٹا راستہ نہیں بنائیں گے۔ آپ پھر بھی نیچے یہ فیلڈ منتخب کر سکتے ہیں، اس کے نیچے یونیورسٹیاں چیک کر سکتے ہیں، یا دوسری فیلڈ یا فنڈنگ قسم منتخب کر سکتے ہیں۔`,
                   `لا مسار ${fundingLabel} موثق محمّل لـ${t(fieldGroup(filter).label)} في ${place} الآن. هذه الحقيقة — لن نخترع مساراً. يمكنك مع ذلك اختيار هذا المجال أدناه، أو التحقق من الجامعات تحته، أو اختيار مجال أو نوع تمويل آخر.`])
              : t([`No verified ${fundingLabel} study route is loaded for ${place} right now. This is the truth — we will not label a discount or self-funded route as ${fundingLabel}. Choose another funding type, or check the universities below field by field on their official websites.`,
                   `Abhi ${place} ke liye verified ${fundingLabel} study route load nahi hai. Yeh sach hai — hum discount ya self-funded route ko ${fundingLabel} nahi kahenge. Doosri funding type choose karein, ya neeche universities ko field ke hisab se un ki official websites par check karein.`,
                   `ابھی ${place} کے لیے تصدیق شدہ ${fundingLabel} اسٹڈی راستہ لوڈ نہیں ہے۔ یہ سچ ہے — ہم رعایت یا خود فنڈڈ راستے کو ${fundingLabel} نہیں کہیں گے۔ دوسری فنڈنگ قسم منتخب کریں، یا نیچے یونیورسٹیوں کو فیلڈ کے حساب سے ان کی سرکاری ویب سائٹس پر چیک کریں۔`,
                   `لا مسار دراسة ${fundingLabel} موثق محمّل لـ${place} الآن. هذه الحقيقة — لن نسمّي خصماً أو تمويلاً ذاتياً ${fundingLabel}. اختر نوع تمويل آخر، أو تحقق من الجامعات أدناه مجالاً بمجال في مواقعها الرسمية.`])}
          </p>
          {filter !== "show-all" && chooseButton(filter, t(fieldGroup(filter).label))}
          <button type="button" onClick={props.onChangeFunding}
            className="mt-3 flex min-h-[56px] w-full items-center justify-center rounded-2xl border-2 border-[#177245] bg-[var(--surface)] px-4 py-3 text-base font-extrabold">
            {t(["Choose another funding type", "Doosri funding type choose karein", "دوسری فنڈنگ قسم منتخب کریں", "اختر نوع تمويل آخر"])}
          </button>
        </div>
      )}

      {dest !== "any" && (
        <>
          <h3 className="mt-7 flex items-center gap-2 text-xl font-extrabold">
            <Building2 className="shrink-0 text-[var(--teal)]" aria-hidden />
            {t([`Universities — ${dest}`, `Universities — ${dest}`, `یونیورسٹیاں — ${dest}`, `الجامعات — ${dest}`])}
          </h3>
          {uniLoading ? (
            <p role="status" className="mt-2 text-base font-semibold text-[var(--dim)]">
              {t(["Loading universities for this country… please wait.", "Is mulk ki universities load ho rahi hain… baraye meharbani intezar karein.", "اس ملک کی یونیورسٹیاں لوڈ ہو رہی ہیں… برائے مہربانی انتظار کریں۔", "جارٍ تحميل جامعات هذا البلد… يرجى الانتظار."])}
            </p>
          ) : universities.length > 0 ? (
            <>
              <p className="mt-1.5 text-base leading-relaxed">
                {t([`${uniTotal} universities in our directory for ${dest}. Showing ${universities.length} here, arranged by field.`, `${dest} ke liye hamari directory mein ${uniTotal} universities hain. Yahan ${universities.length} dikha rahe hain, field ke hisab se arrange.`, `${dest} کے لیے ہماری ڈائریکٹری میں ${uniTotal} یونیورسٹیاں ہیں۔ یہاں ${universities.length} دکھا رہے ہیں، فیلڈ کے حساب سے ترتیب۔`, `${uniTotal} جامعة في دليلنا لـ${dest}. نعرض ${universities.length} هنا، مرتبة حسب المجال.`])}
              </p>
              {visibleUniGroups.length > 0 ? visibleUniGroups.map(({ group, items }) => {
                const Icon = group.icon;
                const colour = FIELD_COLOURS[group.id] ?? "#38505c";
                return (
                  <section key={group.id} className="mt-4 rounded-3xl border-2 bg-[var(--surface)] p-4 shadow-sm"
                    style={{ borderColor: colour }} aria-label={`${t(group.label)} — ${items.length}`}>
                    <h4 className="flex flex-wrap items-center gap-3 text-xl font-extrabold leading-tight">
                      <span aria-hidden className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-white" style={{ backgroundColor: colour }}>
                        <Icon size={24} />
                      </span>
                      <span className="min-w-0 flex-1">{t(group.label)}</span>
                      <span className="rounded-full px-3 py-1 text-sm font-extrabold text-white" style={{ backgroundColor: colour }}>{items.length}</span>
                    </h4>
                    <ul className="mt-3 space-y-2">
                      {items.map((u) => {
                        const site = u.webPages[0] ?? "";
                        return (
                          <li key={`${u.name}-${u.domains[0] ?? ""}`} className="rounded-2xl border border-[var(--border)] bg-[var(--surface2)]/40 p-3.5">
                            <p className="text-base font-extrabold leading-snug">{u.name}</p>
                            {u.stateProvince && <p className="text-sm font-semibold text-[var(--dim)]">{u.stateProvince} · {dest}</p>}
                            {site && (
                              <a href={site} target="_blank" rel="noreferrer"
                                aria-label={`${t(["Open official website", "Official website kholein", "سرکاری ویب سائٹ کھولیں", "افتح الموقع الرسمي"])}: ${domainOf(site)}`}
                                className="mt-1.5 flex min-h-[48px] items-center justify-between gap-2 rounded-xl border-2 border-[#0c3d4f] bg-[var(--surface)] px-3.5 py-2 font-extrabold dark:border-[#a67c1f]">
                                <span className="break-all" dir="ltr">{domainOf(site)}</span>
                                <ExternalLink size={20} className="shrink-0" aria-hidden />
                              </a>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                    {group.id !== "general" && chooseButton(group.id, t(group.label))}
                  </section>
                );
              }) : (
                <p className="mt-2 rounded-2xl bg-[var(--surface2)] p-3.5 text-base leading-relaxed">
                  {t([`No ${t(fieldGroup(filter).label)}-named university in the list shown here. Tap “All fields” above, or see all universities in this country below and search there.`,
                      `Yahan dikhayi list mein ${t(fieldGroup(filter).label)} naam wali university nahi hai. Oopar “Saari fields” dabayein, ya neeche is mulk ki saari universities dekh kar wahan search karein.`,
                      `یہاں دکھائی فہرست میں ${t(fieldGroup(filter).label)} نام والی یونیورسٹی نہیں ہے۔ اوپر ”تمام فیلڈز“ دبائیں، یا نیچے اس ملک کی تمام یونیورسٹیاں دیکھ کر وہاں تلاش کریں۔`,
                      `لا جامعة باسم ${t(fieldGroup(filter).label)} في القائمة المعروضة هنا. اضغط «كل المجالات» أعلاه، أو شاهد كل جامعات هذا البلد أدناه وابحث هناك.`])}
                </p>
              )}
            </>
          ) : (
            <p className="mt-2 rounded-2xl bg-[var(--surface2)] p-3.5 text-base leading-relaxed">
              {t([`No universities loaded for ${dest} in our directory yet. This is the truth — we will not invent one.`,
                  `${dest} ke liye hamari directory mein abhi universities load nahi hain. Yeh sach hai — hum jhooti university nahi banayenge.`,
                  `${dest} کے لیے ہماری ڈائریکٹری میں ابھی یونیورسٹیاں لوڈ نہیں ہیں۔ یہ سچ ہے — ہم جھوٹی یونیورسٹی نہیں بنائیں گے۔`,
                  `لا جامعات محمّلة لـ${dest} في دليلنا بعد. هذه الحقيقة — لن نخترع جامعة.`])}
            </p>
          )}
          {props.onOpenUniversities && (
            <button type="button" onClick={props.onOpenUniversities}
              aria-label={t([`See all universities in ${dest}`, `${dest} ki saari universities dekhein`, `${dest} کی تمام یونیورسٹیاں دیکھیں`, `شاهد كل جامعات ${dest}`])}
              className="mt-4 flex min-h-[56px] w-full items-center justify-center gap-2 rounded-2xl bg-[#0c3d4f] px-5 py-3 text-base font-extrabold text-white dark:bg-[#a67c1f] dark:text-[#0c3d4f]">
              <Building2 size={22} aria-hidden />
              {t(["All universities", "Saari universities", "تمام یونیورسٹیاں", "كل الجامعات"])}
            </button>
          )}
        </>
      )}

      <button type="button" onClick={props.onContinue}
        className="mt-6 flex min-h-[68px] w-full items-center justify-center gap-2 rounded-3xl bg-[#177245] px-5 py-4 text-lg font-extrabold text-white shadow-md">
        {t(["Choose my field →", "Meri field choose karein →", "میری فیلڈ منتخب کریں ←", "اختر مجالي ←"])}
      </button>
      <button type="button" onClick={props.onChangeFunding}
        className="mt-3 flex min-h-[52px] w-full items-center justify-center rounded-2xl border-2 border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-base font-extrabold">
        {t(["Change funding type", "Funding type badlein", "فنڈنگ قسم بدلیں", "غيّر نوع التمويل"])}
      </button>
    </div>
  );
}

/* Suitable universities & work for the ONE specific country the user
   chose (destination region -> specific country -> this panel).
   Universities come from the global directory with official websites;
   study routes and work channels come from the verified catalogue,
   filtered to that country and open for the user's nationality.
   Honest empty states — nothing invented. */
function DestinationSpotlight(props: {
  lang: Lang;
  ctx: GlobalContext;
  door?: "study" | "work";
  funding?: string;
  /** Selected study field / exact sub-field: when set, ONLY that
   *  field's universities and routes show here (owner 22 Dec 2026). */
  field?: string;
  subfield?: string;
  /** Selected study level (BS/MS/PhD…): only routes stating it show. */
  level?: string;
  onOpenUniversities?: () => void;
}) {
  const { lang, ctx } = props;
  const t = (q: Quad) => pick(lang, q);
  const dest = ctx.destination;
  const showStudy = props.door !== "work";
  const showWork = props.door !== "study";
  const countriesQ = useQuery({
    queryKey: ["universities-countries"],
    queryFn: () => api.searchUniversities({ query: "", country: "", limit: 1, offset: 0 }),
    enabled: showStudy && dest !== "any",
  });
  const dirCountry = countriesQ.data ? directoryCountryFor(dest, countriesQ.data.countries) : null;
  const uniQ = useQuery({
    queryKey: ["universities-field-groups", dirCountry, props.field ?? "", props.subfield ?? ""],
    queryFn: async () => {
      const SUB_TERMS: Record<string, string> = {
        dentist: "dental", doctor: "medical", nurse: "nursing", pharmacy: "pharmacy",
        physio: "physiotherapy", vet: "veterinary", publichealth: "public health",
        cs: "computer", software: "software", ai: "artificial intelligence", data: "data",
        cyber: "cyber", itnetworks: "information technology", civil: "civil",
        electrical: "electrical", mechanical: "mechanical", chemical: "chemical",
        architecture: "architecture", education: "education", psychology: "psychology",
        media: "media", tourism: "tourism", hotel: "hospitality", culinary: "culinary",
      };
      const fieldTerm = (props.subfield && SUB_TERMS[props.subfield])
        || ({ medical: "medical", computer: "computer", engineering: "technology", business: "business", law: "law", science: "science", agriculture: "agriculture", design: "design", arts: "education", hospitality: "tourism" } as Record<string, string>)[props.field ?? ""]
        || "";
      const terms = [...new Set([fieldTerm, "", "medical", "technology", "business", "agriculture", "computer", "law"])];
      const pages = await Promise.all(terms.map((term) =>
        api.searchUniversities({ query: term, country: dirCountry ?? "", limit: term ? 8 : 12, offset: 0 })));
      const seen = new Set<string>();
      const merged = pages.flatMap((pg) => pg.results).filter((u) => {
        const key = `${u.name}|${u.domains[0] ?? ""}`;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
      return { merged, totalMatches: pages[0]?.totalMatches ?? 0 };
    },
    enabled: showStudy && !!dirCountry,
  });
  if (dest === "any") return null;
  const studyRoutes = STUDY
    .filter((s) => s.id !== "maeci-italy" && (!s.status || s.status === "open") && !isExpired(s.deadline))
    .filter((s) => ctx.nationality === "Pakistan" || !isPakistanOnlyText(`${s.title} ${s.eligibility}`))
    .filter((s) => s.country === dest || s.country.includes("Multiple"))
    .filter((s) => fundingMatches(props.funding, s))
    .filter((s) => listingMatchesFieldSelection(s, props.field, props.subfield))
    .filter((s) => listingMatchesLevel(s, props.level));
  const workChannels = JOB_CHANNELS
    .filter((j) => ctx.nationality === "Pakistan" || !/beoe|oec|pakistan/i.test(`${j.id} ${j.title} ${j.source}`))
    .filter((j) => j.countries.includes(dest))
    .slice(0, 4);
  const uniLoading = showStudy && (countriesQ.isPending || (!!dirCountry && uniQ.isPending));
  const allUniversities = uniQ.data?.merged ?? [];
  const universities = allUniversities.filter((u) =>
    directoryMatchesFieldSelection(u.name, props.field, props.subfield));
  const uniTotal = uniQ.data?.totalMatches ?? 0;
  const fieldSelected = !!props.field && props.field !== "all";
  const subLabel = isExactSubfield(props.subfield)
    ? (STUDY_SUBFIELDS[props.field ?? ""] ?? []).find((o) => o.id === props.subfield)?.label ?? ""
    : "";
  const levelLabel = props.level && props.level !== "all" ? LEVEL_LABELS[props.level] ?? "" : "";
  const fieldLabel = [subLabel || (fieldSelected ? t(fieldGroup(props.field!).label) : ""), levelLabel].filter(Boolean).join(" · ");

  return (
    <section className="mt-4 rounded-3xl border-2 border-[#177245]/50 bg-[#177245]/5 p-4 sm:p-5"
      aria-label={t([`Suitable in ${dest}: universities & work`, `${dest} mein suitable: universities aur work`, `${dest} میں موزوں: یونیورسٹیاں اور کام`, `المناسب في ${dest}: الجامعات والعمل`])}>
      <h3 className="flex items-center gap-2 text-xl font-extrabold leading-tight">
        <Building2 className="shrink-0 text-[var(--teal)]" aria-hidden />
        {t([`Suitable in ${dest}: universities & work`, `${dest} mein suitable: universities aur work`, `${dest} میں موزوں: یونیورسٹیاں اور کام`, `المناسب في ${dest}: الجامعات والعمل`])}
      </h3>
      <p className="mt-1.5 text-base leading-relaxed text-[var(--dim)]">
        {t(["Suitable means: in your chosen country, open now, and open for your nationality. Scan your CV or documents and we match them to your education, field and experience.",
            "Suitable ka matlab hai: aap ke choose kiye mulk mein, abhi open, aur aap ki nationality ke liye open. Apni CV ya documents scan karein, hum unhein aap ki taleem, field aur tajurbay se match karenge.",
            "موزوں کا مطلب ہے: آپ کے منتخب ملک میں، ابھی کھلا، اور آپ کی قومیت کے لیے کھلا۔ اپنی CV یا دستاویزات اسکین کریں، ہم انہیں آپ کی تعلیم، فیلڈ اور تجربے سے ملائیں گے۔",
            "المناسب يعني: في بلدك المختار، مفتوح الآن، ومفتوح لجنسيتك. امسح سيرتك الذاتية أو مستنداتك وسنطابقها مع تعليمك ومجالك وخبرتك."])}
      </p>

      {showStudy && (
        <div className="mt-4">
          <h4 className="flex items-center gap-2 text-lg font-extrabold">
            <GraduationCap className="shrink-0 text-[var(--gold)]" aria-hidden />
            {fieldLabel ? t([`${fieldLabel} universities in ${dest} — only your field`, `${dest} mein ${fieldLabel} universities — sirf aap ki field`, `${dest} میں ${fieldLabel} یونیورسٹیاں — صرف آپ کی فیلڈ`, `جامعات ${fieldLabel} في ${dest} — مجالك فقط`]) : t([`Universities in ${dest}`, `${dest} ki universities`, `${dest} کی یونیورسٹیاں`, `جامعات ${dest}`])}
          </h4>
          {uniLoading ? (
            <p role="status" className="mt-2 text-base font-semibold text-[var(--dim)]">
              {t(["Loading universities for this country… please wait.", "Is mulk ki universities load ho rahi hain… baraye meharbani intezar karein.", "اس ملک کی یونیورسٹیاں لوڈ ہو رہی ہیں… برائے مہربانی انتظار کریں۔", "جارٍ تحميل جامعات هذا البلد… يرجى الانتظار."])}
            </p>
          ) : universities.length > 0 ? (
            <>
              <p className="mt-1.5 text-base leading-relaxed">
                {fieldLabel
                  ? t([`Showing only ${fieldLabel} universities (${universities.length} found by field words in the university name) out of ${uniTotal} in our directory for ${dest}. Other fields and general universities are hidden because you selected ${fieldLabel}. Open the official university website and confirm the exact ${fieldLabel} programme there yourself — the directory does not state levels, so only the official programme page proves your level is offered.`,
                       `Sirf ${fieldLabel} universities dikh rahi hain (${universities.length} mili, university ke naam ke field alfaz se) — ${dest} ki directory ki kul ${uniTotal} mein se. Doosri fields aur general universities chhupayi gayi hain kyunke aap ne ${fieldLabel} select kiya. Official university website khol kar exact ${fieldLabel} programme khud confirm karein — directory level nahi batati, sirf official programme page hi saboot hai ke aap ka level wahan hai.`,
                       `صرف ${fieldLabel} یونیورسٹیاں دکھائی جا رہی ہیں (${universities.length} ملیں، یونیورسٹی کے نام کے فیلڈ الفاظ سے) — ${dest} کی ڈائریکٹری کی کل ${uniTotal} میں سے۔ دوسری فیلڈز اور عمومی یونیورسٹیاں چھپائی گئی ہیں کیونکہ آپ نے ${fieldLabel} منتخب کیا۔ سرکاری یونیورسٹی ویب سائٹ کھول کر درست ${fieldLabel} پروگرام خود تصدیق کریں۔`,
                       `تظهر جامعات ${fieldLabel} فقط (${universities.length} وُجدت بكلمات المجال في اسم الجامعة) من أصل ${uniTotal} في دليلنا لـ${dest}. المجالات الأخرى والجامعات العامة مخفية لأنك اخترت ${fieldLabel}. افتح موقع الجامعة الرسمي وأكّد برنامج ${fieldLabel} الدقيق بنفسك.`])
                  : t([`${uniTotal} universities in our directory for ${dest}. Open the official university website and find Admissions / Apply there yourself.`,
                    `${dest} ke liye hamari directory mein ${uniTotal} universities hain. Official university website khol kar Admissions / Apply khud dhoondhein.`,
                    `${dest} کے لیے ہماری ڈائریکٹری میں ${uniTotal} یونیورسٹیاں ہیں۔ سرکاری یونیورسٹی ویب سائٹ کھول کر داخلہ/اپلائی خود تلاش کریں۔`,
                    `${uniTotal} جامعة في دليلنا لـ${dest}. افتح موقع الجامعة الرسمي وابحث عن القبول/التقديم بنفسك.`])}
              </p>
              <p className="mt-1 text-base leading-relaxed text-[var(--dim)]">
                {t(["Arranged by field from words in each university's name (Medical, Technology, Business…); general universities are separate. The directory states no field or funding — confirm your exact programme on the official website.",
                    "Har university ke naam ke alfaz se field ke hisab se arrange (Medical, Technology, Business…); general universities alag hain. Directory field ya funding nahi batati — exact programme official website par confirm karein.",
                    "ہر یونیورسٹی کے نام کے الفاظ سے فیلڈ کے حساب سے ترتیب (Medical، Technology، Business…)؛ عمومی یونیورسٹیاں الگ ہیں۔ ڈائریکٹری فیلڈ یا فنڈنگ نہیں بتاتی — درست پروگرام سرکاری ویب سائٹ پر تصدیق کریں۔",
                    "مرتبة حسب المجال من كلمات في اسم كل جامعة (طبية، تقنية، أعمال…)؛ والجامعات العامة منفصلة. الدليل لا يذكر مجالاً أو تمويلاً — أكّد برنامجك الدقيق في الموقع الرسمي."])}
              </p>
              {groupDirectoryByField(universities).filter(({ group }) => !fieldSelected || group.id === props.field).map(({ group, items }) => {
                const Icon = group.icon;
                const colour = FIELD_COLOURS[group.id] ?? "#38505c";
                return (
                  <div key={group.id} className="mt-3">
                    <h5 className="flex items-center gap-2 text-base font-extrabold">
                      <span aria-hidden className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-white" style={{ backgroundColor: colour }}>
                        <Icon size={19} />
                      </span>
                      {t(group.label)} ({items.length})
                    </h5>
                    <ul className="mt-2 space-y-2">
                      {items.map((u) => {
                        const site = u.webPages[0] ?? "";
                        return (
                          <li key={`${u.name}-${u.domains[0] ?? ""}`} className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3.5">
                            <p className="text-base font-extrabold leading-snug">{u.name}</p>
                            {u.stateProvince && <p className="text-sm font-semibold text-[var(--dim)]">{u.stateProvince} · {dest}</p>}
                            {site && (
                              <a href={site} target="_blank" rel="noreferrer"
                                aria-label={`${t(["Open official website", "Official website kholein", "سرکاری ویب سائٹ کھولیں", "افتح الموقع الرسمي"])}: ${domainOf(site)}`}
                                className="mt-1.5 flex min-h-[48px] items-center justify-between gap-2 rounded-xl border-2 border-[#0c3d4f] px-3.5 py-2 font-extrabold dark:border-[#a67c1f]">
                                <span className="break-all" dir="ltr">{domainOf(site)}</span>
                                <ExternalLink size={20} className="shrink-0" aria-hidden />
                              </a>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                );
              })}
            </>
          ) : (
            <p className="mt-2 rounded-2xl bg-[var(--surface2)] p-3.5 text-base leading-relaxed">
              {fieldLabel
                ? t([`No ${fieldLabel}-named university was found for ${dest} in the directory list shown here, so this section is honestly empty — we will not fill it with other fields or general universities. Search the full directory below by name, or change your field.`,
                     `${dest} ke liye yahan dikhayi directory list mein ${fieldLabel} naam wali university nahi mili, is liye yeh section sach mein khaali hai — hum ise doosri fields ya general universities se nahi bharenge. Neeche poori directory naam se search karein, ya field badlein.`,
                     `${dest} کے لیے یہاں دکھائی ڈائریکٹری فہرست میں ${fieldLabel} نام والی یونیورسٹی نہیں ملی، اس لیے یہ سیکشن سچ میں خالی ہے — ہم اسے دوسری فیلڈز یا عمومی یونیورسٹیوں سے نہیں بھریں گے۔ نیچے پوری ڈائریکٹری نام سے تلاش کریں، یا فیلڈ بدلیں۔`,
                     `لم تُوجد جامعة باسم ${fieldLabel} لـ${dest} في قائمة الدليل المعروضة هنا، فهذا القسم فارغ بصدق — لن نملأه بمجالات أخرى أو جامعات عامة. ابحث في الدليل الكامل أدناه بالاسم، أو غيّر مجالك.`])
                : t([`No universities loaded for ${dest} in our directory yet. This is the truth — we will not invent one. Search the full directory below.`,
                  `${dest} ke liye hamari directory mein abhi universities load nahi hain. Yeh sach hai — hum jhooti university nahi banayenge. Neeche poori directory search karein.`,
                  `${dest} کے لیے ہماری ڈائریکٹری میں ابھی یونیورسٹیاں لوڈ نہیں ہیں۔ یہ سچ ہے — ہم جھوٹی یونیورسٹی نہیں بنائیں گے۔ نیچے پوری ڈائریکٹری تلاش کریں۔`,
                  `لا جامعات محمّلة لـ${dest} في دليلنا بعد. هذه الحقيقة — لن نخترع جامعة. ابحث في الدليل الكامل أدناه.`])}
            </p>
          )}
          {props.onOpenUniversities && (
            <button type="button" onClick={props.onOpenUniversities}
              aria-label={t([`See all universities in ${dest}`, `${dest} ki saari universities dekhein`, `${dest} کی تمام یونیورسٹیاں دیکھیں`, `شاهد كل جامعات ${dest}`])}
              className="mt-3 flex min-h-[56px] w-full items-center justify-center gap-2 rounded-2xl bg-[#0c3d4f] px-5 py-3 text-base font-extrabold text-white dark:bg-[#a67c1f] dark:text-[#0c3d4f]">
              <Building2 size={22} aria-hidden />
              {t(["See all universities in this country", "Is mulk ki saari universities dekhein", "اس ملک کی تمام یونیورسٹیاں دیکھیں", "شاهد كل جامعات هذا البلد"])}
            </button>
          )}

          <h4 className="mt-5 flex items-center gap-2 text-lg font-extrabold">
            <Sparkles className="shrink-0 text-[var(--gold)]" aria-hidden />
            {fieldLabel ? t([`${fieldLabel} study routes & scholarships in ${dest} — only your field`, `${dest} mein ${fieldLabel} study routes aur scholarships — sirf aap ki field`, `${dest} میں ${fieldLabel} اسٹڈی راستے اور اسکالرشپس — صرف آپ کی فیلڈ`, `مسارات ومنح ${fieldLabel} في ${dest} — مجالك فقط`]) : t([`Study routes & scholarships in ${dest}, arranged by field`, `${dest} mein study routes aur scholarships, field ke hisab se arrange`, `${dest} میں اسٹڈی راستے اور اسکالرشپس، فیلڈ کے حساب سے ترتیب`, `مسارات الدراسة والمنح في ${dest}، مرتبة حسب المجال`])}
          </h4>
          {studyRoutes.length > 0 ? groupListingsByField(studyRoutes).filter(({ group }) => !fieldSelected || group.id === props.field).map(({ group, items }) => {
            const Icon = group.icon;
            const colour = FIELD_COLOURS[group.id] ?? "#0c3d4f";
            return (
              <div key={group.id} className="mt-3">
                <h5 className="flex items-center gap-2 text-base font-extrabold">
                  <span aria-hidden className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-white" style={{ backgroundColor: colour }}>
                    <Icon size={19} />
                  </span>
                  {t(group.label)} ({items.length})
                </h5>
                <ul className="mt-2 space-y-2">
                  {items.slice(0, 3).map((s) => (
                    <li key={s.id} className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3.5">
                      <p className="text-base font-extrabold leading-snug">{s.title}</p>
                      <p className="mt-0.5 text-sm font-semibold text-[var(--dim)]">
                        {s.country} · {s.level}
                        {s.deadline ? <> · {t(["Last date", "Aakhri tareekh", "آخری تاریخ", "آخر موعد"])}: {fmtDate(s.deadline, localeForLang(lang))}</> : <> · {t(["Deadline not confirmed — check official page", "Deadline confirm nahi — official page check karein", "آخری تاریخ تصدیق شدہ نہیں — سرکاری صفحہ دیکھیں", "الموعد غير مؤكد — تحقق من الصفحة الرسمية"])}</>}
                      </p>
                      <a href={s.url} target="_blank" rel="noreferrer"
                        aria-label={`${t(["Open official website", "Official website kholein", "سرکاری ویب سائٹ کھولیں", "افتح الموقع الرسمي"])}: ${domainOf(s.url)}`}
                        className="mt-1.5 flex min-h-[48px] items-center justify-between gap-2 rounded-xl border-2 border-[#0c3d4f] px-3.5 py-2 font-extrabold dark:border-[#a67c1f]">
                        <span className="break-all" dir="ltr">{domainOf(s.url)}</span>
                        <ExternalLink size={20} className="shrink-0" aria-hidden />
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            );
          }) : (
            <p className="mt-2 rounded-2xl bg-[var(--surface2)] p-3.5 text-base leading-relaxed">
              {fieldLabel
                ? t([`We have no verified ${fieldLabel} study route loaded for ${dest} yet, so this section is honestly empty — other fields are not shown. Check the ${fieldLabel} universities above and the official embassy website — never pay an agent for admission.`,
                     `${dest} ke liye hamary paas abhi verified ${fieldLabel} study route load nahi hai, is liye yeh section sach mein khaali hai — doosri fields nahi dikhayi jatin. Oopar ${fieldLabel} universities aur official embassy website check karein — admission ke liye agent ko paisay kabhi na dein.`,
                     `${dest} کے لیے ہمارے پاس ابھی تصدیق شدہ ${fieldLabel} اسٹڈی راستہ لوڈ نہیں ہے، اس لیے یہ سیکشن سچ میں خالی ہے — دوسری فیلڈز نہیں دکھائی جاتیں۔ اوپر ${fieldLabel} یونیورسٹیاں اور سرکاری سفارت خانہ ویب سائٹ چیک کریں — داخلے کے لیے ایجنٹ کو پیسے کبھی نہ دیں۔`,
                     `ليس لدينا مسار دراسة موثّق لـ${fieldLabel} محمّل لـ${dest} بعد، فهذا القسم فارغ بصدق — لا تظهر مجالات أخرى. تحقق من جامعات ${fieldLabel} أعلاه وموقع السفارة الرسمي — لا تدفع لوكيل مقابل القبول أبداً.`])
                : t([`We have no verified study route loaded for ${dest} yet. Check the universities above and the official embassy website — never pay an agent for admission.`,
                  `${dest} ke liye hamary paas abhi verified study route load nahi hai. Oopar universities aur official embassy website check karein — admission ke liye agent ko paisay kabhi na dein.`,
                  `${dest} کے لیے ہمارے پاس ابھی تصدیق شدہ اسٹڈی راستہ لوڈ نہیں ہے۔ اوپر یونیورسٹیاں اور سرکاری سفارت خانہ ویب سائٹ چیک کریں — داخلے کے لیے ایجنٹ کو پیسے کبھی نہ دیں۔`,
                  `ليس لدينا مسار دراسة موثّق محمّل لـ${dest} بعد. تحقق من الجامعات أعلاه وموقع السفارة الرسمي — لا تدفع لوكيل مقابل القبول أبداً.`])}
            </p>
          )}
        </div>
      )}

      {showWork && (
        <div className="mt-5">
          <h4 className="flex items-center gap-2 text-lg font-extrabold">
            <Briefcase className="shrink-0 text-[var(--gold)]" aria-hidden />
            {t([`Work channels for ${dest}`, `${dest} ke liye work channels`, `${dest} کے لیے ورک چینلز`, `قنوات العمل لـ${dest}`])}
          </h4>
          {workChannels.length > 0 ? (
            <ul className="mt-2.5 space-y-2">
              {workChannels.map((j) => (
                <li key={j.id} className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3.5">
                  <p className="text-base font-extrabold leading-snug">{j.title}</p>
                  <p className="mt-0.5 text-sm font-semibold text-[var(--dim)]">
                    {t(["Work", "Kaam", "کام", "العمل"])}: {j.trades.join(", ")}
                  </p>
                  <a href={j.url} target="_blank" rel="noreferrer"
                    aria-label={`${t(["Open official website", "Official website kholein", "سرکاری ویب سائٹ کھولیں", "افتح الموقع الرسمي"])}: ${domainOf(j.url)}`}
                    className="mt-1.5 flex min-h-[48px] items-center justify-between gap-2 rounded-xl border-2 border-[#0c3d4f] px-3.5 py-2 font-extrabold dark:border-[#a67c1f]">
                    <span className="break-all" dir="ltr">{domainOf(j.url)}</span>
                    <ExternalLink size={20} className="shrink-0" aria-hidden />
                  </a>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 rounded-2xl bg-[var(--surface2)] p-3.5 text-base leading-relaxed">
              {t([`We have no verified work channel loaded for ${dest} yet. Use only the official labour/immigration website of ${dest} and its embassy — never pay anyone for a job.`,
                  `${dest} ke liye hamary paas abhi verified work channel load nahi hai. Sirf ${dest} ki official labour/immigration website aur us ki embassy use karein — job ke liye kisi ko paisay kabhi na dein.`,
                  `${dest} کے لیے ہمارے پاس ابھی تصدیق شدہ ورک چینل لوڈ نہیں ہے۔ صرف ${dest} کی سرکاری لیبر/امیگریشن ویب سائٹ اور اس کا سفارت خانہ استعمال کریں — نوکری کے لیے کسی کو پیسے کبھی نہ دیں۔`,
                  `ليس لدينا قناة عمل موثّقة محمّلة لـ${dest} بعد. استخدم موقع العمل/الهجرة الرسمي لـ${dest} وسفارتها فقط — لا تدفع لأحد مقابل وظيفة أبداً.`])}
            </p>
          )}
        </div>
      )}
    </section>
  );
}

/* Separate Guide page (owner order 21 Dec 2026): after the user fills
   every field, the response/guide opens as its OWN page — step-by-step
   roadmap, every suitable option with its full process, documents
   checklist and official links. Rendered by App as its own tab/page,
   never inline under the questions. */
export function EasyResultGuide(props: {
  lang: Lang;
  door: EasyDoor;
  answers: Record<string, string>;
  ctx: GlobalContext;
  onSeeMore: (door: EasyDoor) => void;
  onOpenFileBuilder: () => void;
  onOpenUniversities?: () => void;
  onChangeAnswers: () => void;
  onChangeDestination: () => void;
  onRestart: () => void;
}) {
  const { lang, door, answers } = props;
  const gctx = props.ctx;
  const t = (q: Quad) => pick(lang, q);
  const [ticked, setTicked] = useState<Record<string, boolean>>({});
  /* Chosen option (owner order 22 Dec 2026): requirements, document
     adding and missing-item warnings appear AFTER the user chooses a
     university/option — not at the start. Files stay on this device:
     only names are kept in page state, nothing is uploaded. */
  const [chosenKey, setChosenKey] = useState<string | null>(null);
  const [attached, setAttached] = useState<Record<string, string>>({});
  const [attachedFiles, setAttachedFiles] = useState<Record<string, File>>({});
  const [pdfBusy, setPdfBusy] = useState(false);
  const [pdfNote, setPdfNote] = useState("");
  const results = useMemo<EasyResult[]>(() => {
    if (door === "study") return studyResults(answers, t, lang, gctx);
    if (door === "work") return workResults(answers, t, gctx);
    if (door === "visit") return visitResults(answers, t, gctx);
    if (door === "hajj") return hajjResults(answers, t);
    return categoryResults(door, answers, t, gctx);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [door, answers, lang, gctx]);
  const destRegion = REGIONS.find((r) => r.id === gctx.destinationRegion);
  const destLabel = gctx.destination !== "any"
    ? gctx.destination
    : t(["Any country", "Koi bhi mulk", "کوئی بھی ملک", "أي بلد"]);
  const choiceChips = [
    gctx.residence ? `${t(["Living in", "Rehte hain", "رہتے ہیں", "يقيم في"])}: ${gctx.residence}` : "",
    gctx.nationality ? `${t(["Passport", "Passport", "پاسپورٹ", "جواز"])}: ${gctx.nationality}` : "",
    destRegion ? `${t(["Destination region", "Jane wala region", "جانے والا خطہ", "منطقة الوجهة"])}: ${t(destRegion.label)}` : "",
    `${t(["Destination country", "Jane wala mulk", "جانے والا ملک", "بلد الوجهة"])}: ${destLabel}`,
    ...questionsFor(door, answers).flatMap((q) => {
      const opt = q.options.find((o) => o.id === answers[q.id]);
      return opt ? [t(opt.label)] : [];
    }),
  ].filter(Boolean);
  const roadmap: string[] = [
    t(["Read your best options below. Each one says why it fits you and what is missing.",
       "Neeche apne behtareen options parhein. Har option batata hai ke woh aap ke liye kyun fit hai aur kya kami hai.",
       "نیچے اپنے بہترین آپشنز پڑھیں۔ ہر آپشن بتاتا ہے کہ وہ آپ کے لیے کیوں موزوں ہے اور کیا کمی ہے۔",
       "اقرأ أفضل خياراتك أدناه. كل خيار يوضح لماذا يناسبك وما الناقص."]),
    t(["Choose 2–3 options. Check the real cost and last date on each card — then confirm them again on the official website.",
       "2–3 options choose karein. Har card par asal kharcha aur aakhri tareekh check karein — phir official website par dobara confirm karein.",
       "2–3 آپشنز منتخب کریں۔ ہر کارڈ پر اصل خرچہ اور آخری تاریخ چیک کریں — پھر سرکاری ویب سائٹ پر دوبارہ تصدیق کریں۔",
       "اختر خيارين أو ثلاثة. تحقق من التكلفة الحقيقية وآخر موعد في كل بطاقة — ثم أكّدهما مجدداً في الموقع الرسمي."]),
    t(["Prepare your documents from the checklist on this page. Tick each one when it is ready.",
       "Is page ki checklist se apne documents tayyar karein. Jo tayyar ho jaye use tick kar dein.",
       "اس صفحے کی چیک لسٹ سے اپنی دستاویزات تیار کریں۔ جو تیار ہو جائے اسے ٹک کر دیں۔",
       "جهّز مستنداتك من قائمة هذا الصفحة. ضع علامة على كل مستند عند جاهزيته."]),
    t(["Make your file with the File Builder button below — documents stay on your phone, nothing is uploaded.",
       "Neeche File Builder button se apni file banayein — documents phone par rehte hain, kuch upload nahi hota.",
       "نیچے فائل بلڈر بٹن سے اپنی فائل بنائیں — دستاویزات فون پر رہتی ہیں، کچھ اپلوڈ نہیں ہوتا۔",
       "اصنع ملفك بزر منشئ الملف أدناه — المستندات تبقى على هاتفك، لا يُرفع شيء."]),
    t(["Open the official website from your chosen option, create your own account, fill the form yourself and pay only the official fee there.",
       "Apne choose kiye option se official website kholein, apna account khud banayein, form khud bharein aur sirf official fees wahin pay karein.",
       "اپنے منتخب آپشن سے سرکاری ویب سائٹ کھولیں، اپنا اکاؤنٹ خود بنائیں، فارم خود بھریں اور صرف سرکاری فیس وہیں ادا کریں۔",
       "افتح الموقع الرسمي من خيارك المختار، وأنشئ حسابك بنفسك، واملأ النموذج بنفسك وادفع الرسوم الرسمية هناك فقط."]),
    t(["Keep every receipt safe and track your status only on the official website. Never pay an agent — nobody can guarantee a visa, scholarship, job or seat.",
       "Har receipt mehfooz rakhein aur status sirf official website par check karein. Agent ko paisay kabhi na dein — visa, scholarship, job ya seat ki guarantee koi nahi de sakta.",
       "ہر رسید محفوظ رکھیں اور اسٹیٹس صرف سرکاری ویب سائٹ پر چیک کریں۔ ایجنٹ کو پیسے کبھی نہ دیں — ویزا، اسکالرشپ، نوکری یا سیٹ کی ضمانت کوئی نہیں دے سکتا۔",
       "احتفظ بكل إيصال وتتبّع حالتك في الموقع الرسمي فقط. لا تدفع لوكيل أبداً — لا أحد يضمن تأشيرة أو منحة أو وظيفة أو مقعداً."]),
  ];
  return (
        <div className="mt-5 space-y-4">
          {(() => { const th = gctx.destination !== "any" ? countryTheme(gctx.destination) : PURPOSE_THEMES[door]; return (
          <div className="overflow-hidden rounded-3xl text-white shadow-lg" style={{ background: `linear-gradient(120deg, ${th.primary} 55%, ${th.accent} 160%)` }}>
            <div className="flex items-center gap-4 p-5 sm:p-6">
              <span aria-hidden className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-white/15 text-4xl sm:h-20 sm:w-20 sm:text-5xl">
                {gctx.destination !== "any" ? countryTheme(gctx.destination).flag : "🌍"}
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-extrabold uppercase tracking-wide" style={{ color: th.accent === "#d9b45c" || th.accent === "#c9a227" ? "#f3d98b" : "#ffffff" }}>
                  {t(["Your Guide page — everything in one place", "Aap ka Guide page — sab kuch ek jagah", "آپ کا گائیڈ پیج — سب کچھ ایک جگہ", "صفحة دليلك — كل شيء في مكان واحد"])}
                </span>
                <span className="mt-0.5 block text-3xl font-extrabold leading-tight">
                  {destLabel} — {t(ALL_DOORS.find((d) => d.id === door)?.label ?? DOORS[0]!.label)}
                </span>
              </span>
            </div>
            <div aria-hidden className="h-1.5" style={{ background: th.accent }} />
          </div> ); })()}
          <div className="flex flex-wrap gap-2" aria-label={t(["Your choices", "Aap ki choices", "آپ کی چوائسز", "اختياراتك"])}>
            {choiceChips.map((c) => (
              <span key={c} className="rounded-full bg-[var(--surface2)] px-3.5 py-2 text-base font-bold">{c}</span>
            ))}
          </div>
          <div className="grid gap-2 sm:grid-cols-3">
            <button type="button" onClick={props.onChangeDestination}
              className="flex min-h-[56px] items-center justify-center gap-2 rounded-2xl border-2 border-[#177245] bg-[#177245]/8 px-4 py-3 text-base font-extrabold">
              <Globe2 size={20} aria-hidden />
              {t(["Change region / country", "Region / mulk badlein", "خطہ / ملک بدلیں", "غيّر المنطقة / البلد"])}
            </button>
            <button type="button" onClick={props.onChangeAnswers}
              className="flex min-h-[56px] items-center justify-center gap-2 rounded-2xl border-2 border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-base font-extrabold">
              {t(["Change my answers", "Mere jawab badlein", "میرے جواب بدلیں", "غيّر إجاباتي"])}
            </button>
            <button type="button" onClick={props.onRestart}
              className="flex min-h-[56px] items-center justify-center gap-2 rounded-2xl border-2 border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-base font-extrabold">
              <RotateCcw size={20} aria-hidden />
              {t(["Start again", "Dobara shuru karein", "دوبارہ شروع کریں", "ابدأ من جديد"])}
            </button>
          </div>
          <section className="rounded-3xl border-2 border-[#a67c1f]/60 bg-[#a67c1f]/8 p-4 sm:p-5" aria-label={t(["Step by step — what to do now", "Step by step — ab kya karna hai", "قدم بہ قدم — اب کیا کرنا ہے", "خطوة بخطوة — ماذا تفعل الآن"])}>
            <h3 className="flex items-center gap-2 text-xl font-extrabold">
              <ListChecks className="text-[var(--gold)]" aria-hidden />
              {t(["Step by step — what to do now", "Step by step — ab kya karna hai", "قدم بہ قدم — اب کیا کرنا ہے", "خطوة بخطوة — ماذا تفعل الآن"])}
            </h3>
            <p className="mt-1 text-base font-bold leading-relaxed">
              {t(["Full process for this category — where to go, what to do, documents, fees, with official links at each step.",
                  "Is category ka poora process — kahan jana hai, kya karna hai, documents, fees, har step par official links ke saath.",
                  "اس زمرے کا مکمل عمل — کہاں جانا ہے، کیا کرنا ہے، دستاویزات، فیس، ہر قدم پر سرکاری لنکس کے ساتھ۔",
                  "العملية الكاملة لهذه الفئة — أين تذهب، ماذا تفعل، المستندات، الرسوم، مع روابط رسمية في كل خطوة."])}
            </p>
            <ProcessSteps lang={lang} door={door} />
            <details className="mt-3 rounded-2xl bg-[var(--surface)]/70 p-3.5">
              <summary className="text-base font-extrabold">{t(["General roadmap (all categories)", "General roadmap (sab categories)", "عمومی روڈ میپ (تمام زمرے)", "خارطة طريق عامة (كل الفئات)"])}</summary>
              <ol className="mt-2 space-y-2.5">
                {roadmap.map((stepText, i) => (
                  <li key={i} className="flex gap-3 text-base leading-relaxed">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#177245] text-sm font-extrabold text-white">{i + 1}</span>
                    <span className="pt-0.5">{stepText}</span>
                  </li>
                ))}
              </ol>
            </details>
          </section>
          <h3 className="pt-2 text-2xl font-extrabold leading-tight">
            {t(["Your best options", "Aap ke behtareen options", "آپ کے بہترین آپشنز", "أفضل خياراتك"])}
          </h3>
          <p className="flex items-start gap-2.5 rounded-2xl border-2 border-[#b3261e]/50 bg-[#b3261e]/5 p-4 text-base font-bold leading-relaxed">
            <ShieldAlert className="mt-0.5 shrink-0 text-[var(--red)]" size={24} aria-hidden />
            {t(["Apply and pay ONLY on the official website below. Never pay an agent. Nobody can guarantee a visa, scholarship or job.",
                "Apply aur payment SIRF neeche di gayi official website par karein. Agent ko paisay kabhi na dein. Visa, scholarship ya job ki guarantee koi nahi de sakta.",
                "اپلائی اور ادائیگی صرف نیچے دی گئی سرکاری ویب سائٹ پر کریں۔ ایجنٹ کو پیسے کبھی نہ دیں۔ ویزا، اسکالرشپ یا نوکری کی ضمانت کوئی نہیں دے سکتا۔",
                "قدّم وادفع فقط في الموقع الرسمي أدناه. لا تدفع لوكيل أبداً. لا أحد يضمن تأشيرة أو منحة أو وظيفة."])}
          </p>

          <VisaRatioCard lang={lang} ctx={gctx} door={door} />
          {gctx.destination !== "any" && (door === "study" || door === "work") && (
            <DestinationSpotlight lang={lang} ctx={gctx} door={door} funding={door === "study" ? answers.funding : undefined} field={door === "study" ? answers.field : undefined} subfield={door === "study" ? answers.subfield : undefined} level={door === "study" ? answers.level : undefined} onOpenUniversities={props.onOpenUniversities} />
          )}
          <details className="rounded-2xl bg-[var(--surface2)] p-4">
            <summary className="text-base font-extrabold">{t(["How your passport & residence change this", "Aap ka passport aur residence isay kaisay badalte hain", "آپ کا پاسپورٹ اور رہائش اسے کیسے بدلتے ہیں", "كيف يغيّر جوازك وإقامتك هذا"])}</summary>
            <p className="mt-2 text-base leading-relaxed">
              {t([
                `Eligibility is checked against your ${gctx.nationality || "passport"} nationality; you normally apply at the embassy/consulate/centre in ${gctx.residence || "your country of residence"}. Documents are attested/apostilled and translated under residence and destination rules; fees and language tests are the destination's, shown on each option. If a scholarship is closed for your nationality, we hide it instead of wasting your money.`,
                `Eligibility aap ki ${gctx.nationality || "passport"} nationality se check hoti hai; aap aam tor par ${gctx.residence || "rehne walay mulk"} ki embassy/consulate/centre se apply karte hain. Documents attestation/apostille aur translation residence aur destination rules se hotay hain; fees aur language tests destination ke hotay hain, har option mein dikhaye gaye hain. Agar scholarship aap ki nationality ke liye band hai to hum use chhupa dete hain taake paisa zaya na ho.`,
                `اہلیت آپ کی ${gctx.nationality || "پاسپورٹ"} قومیت سے چیک ہوتی ہے؛ آپ عام طور پر ${gctx.residence || "رہائشی ملک"} کے سفارت خانے/قونصل خانے/مرکز سے اپلائی کرتے ہیں۔ دستاویزات کی تصدیق اور ترجمہ رہائش اور منزل کے قواعد سے ہوتے ہیں؛ فیس اور زبان ٹیسٹ منزل کے ہوتے ہیں، ہر آپشن میں دکھائے گئے ہیں۔ اگر اسکالرشپ آپ کی قومیت کے لیے بند ہے تو ہم اسے چھپا دیتے ہیں تاکہ پیسہ ضائع نہ ہو۔`,
                `تُفحص الأهلية حسب جنسيتك ${gctx.nationality || "جوازك"}؛ وتقدّم عادة لدى السفارة/القنصلية/المركز في ${gctx.residence || "بلد إقامتك"}. تُصدّق المستندات وتُترجم وفق قواعد الإقامة والوجهة؛ والرسوم واختبارات اللغة للوجهة، وتظهر في كل خيار. إن كانت منحة مغلقة لجنسيتك نخفيها بدل إضاعة مالك.`])}
            </p>
          </details>
          {results.length === 0 && (
            <p className="rounded-2xl bg-[var(--surface2)] p-4 text-base leading-relaxed">
              {t(["We do not have a verified option for this exact choice yet. This is the truth — we will not invent one. Tap “See more options” below, or go Back and choose “Any country”.",
                  "Is exact choice ke liye abhi hamaray paas verified option nahi hai. Yeh sach hai — hum jhoota option nahi banayenge. Neeche “Mazeed options dekhein” dabayein, ya Wapas ja kar “Koi bhi mulk” choose karein.",
                  "اس درست انتخاب کے لیے ابھی ہمارے پاس تصدیق شدہ آپشن نہیں ہے۔ یہ سچ ہے — ہم جھوٹا آپشن نہیں بنائیں گے۔ نیچے ”مزید آپشنز دیکھیں“ دبائیں، یا واپس جا کر ”کوئی بھی ملک“ منتخب کریں۔",
                  "ليس لدينا خيار موثّق لهذا الاختيار الدقيق بعد. هذه الحقيقة — لن نخترع خياراً. اضغط «عرض المزيد من الخيارات» أدناه، أو ارجع واختر «أي بلد»."])}
            </p>
          )}

          {results.map((r) => (
            <article key={r.key} className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-sm sm:p-5">
              <h3 className="text-xl font-extrabold leading-tight">{r.title}</h3>
              <dl className="mt-3 space-y-3 text-base leading-relaxed">
                {([
                  [CheckCircle2, t(["1. Can you apply?", "1. Kya aap apply kar sakte hain?", "1۔ کیا آپ اپلائی کر سکتے ہیں؟", "1. هل يمكنك التقديم؟"]), r.canApply],
                  [Wallet, t(["2. Total real cost", "2. Kul asal kharcha", "2۔ کل اصل خرچہ", "2. التكلفة الحقيقية الكاملة"]), r.cost],
                  [CalendarClock, t(["3. Last date", "3. Aakhri tareekh", "3۔ آخری تاریخ", "3. آخر موعد"]), r.lastDate],
                  [FileCheck2, t(["4. Documents needed", "4. Documents chahiye", "4۔ دستاویزات چاہئیں", "4. المستندات المطلوبة"]), r.documents],
                  [Sparkles, t(["5. Your next step", "5. Aap ka agla step", "5۔ آپ کا اگلا قدم", "5. خطوتك التالية"]), r.nextStep],
                ] as const).map(([Icon, label, value]) => (
                  <div key={label} className="flex gap-3">
                    <Icon className="mt-1 shrink-0 text-[var(--teal)]" size={22} aria-hidden />
                    <div>
                      <dt className="font-extrabold">{label}</dt>
                      <dd className="text-[var(--dim)]">{value}</dd>
                    </div>
                  </div>
                ))}
              </dl>
              <div className="mt-4 rounded-2xl bg-[var(--surface2)] p-4">
                <p className="text-base font-extrabold">{t(["Full step-by-step process for this option", "Is option ka poora step-by-step process", "اس آپشن کا پورا قدم بہ قدم عمل", "العملية كاملة خطوة بخطوة لهذا الخيار"])}</p>
                <ol className="mt-2 space-y-2.5">
                  {r.process.map((stepText, i) => (
                    <li key={i} className="flex gap-3 text-base leading-relaxed">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#0c3d4f] text-sm font-extrabold text-white dark:bg-[#a67c1f] dark:text-[#0c3d4f]">{i + 1}</span>
                      <span className="pt-0.5">{stepText}</span>
                    </li>
                  ))}
                </ol>
              </div>
              {r.why.length > 0 && (
                <div className="mt-4 rounded-2xl bg-[#177245]/10 p-3.5">
                  <p className="font-extrabold text-[var(--teal)]">{t(["Why this matches you", "Yeh aap ke liye kyun sahi hai", "یہ آپ کے لیے کیوں درست ہے", "لماذا يناسبك هذا"])}</p>
                  <ul className="mt-1 list-disc space-y-1 pl-5 text-base leading-relaxed">
                    {r.why.map((w) => <li key={w}>{w}</li>)}
                  </ul>
                </div>
              )}
              {r.missing.length > 0 && (
                <div className="mt-3 rounded-2xl bg-[#a67c1f]/10 p-3.5">
                  <p className="font-extrabold text-[var(--amber)]">{t(["What is missing / be careful", "Kya kami hai / ehtiyaat karein", "کیا کمی ہے / احتیاط کریں", "ما الناقص / انتبه"])}</p>
                  <ul className="mt-1 list-disc space-y-1 pl-5 text-base leading-relaxed">
                    {r.missing.map((m) => <li key={m}>{m}</li>)}
                  </ul>
                </div>
              )}
              <button type="button"
                onClick={() => { setChosenKey(r.key); window.setTimeout(() => document.getElementById("chosen-option-panel")?.scrollIntoView({ behavior: "smooth", block: "start" }), 50); }}
                aria-pressed={chosenKey === r.key}
                className={`mt-4 flex min-h-[60px] w-full items-center justify-center gap-2 rounded-2xl px-5 py-3.5 text-base font-extrabold ${chosenKey === r.key ? "bg-[#177245] text-white" : "border-2 border-[#177245] bg-[#177245]/8"}`}>
                <CheckCircle2 size={22} aria-hidden />
                {chosenKey === r.key
                  ? t(["Chosen — requirements & my file below", "Choose ho gaya — requirements aur meri file neeche hai", "منتخب ہو گیا — تقاضے اور میری فائل نیچے ہے", "تم الاختيار — المتطلبات وملفي أدناه"])
                  : t(["I choose this — show requirements & make my file", "Main yeh choose karta hoon — requirements dikhayein aur meri file banayein", "میں یہ منتخب کرتا ہوں — تقاضے دکھائیں اور میری فائل بنائیں", "أختار هذا — أرني المتطلبات واصنع ملفي"])}
              </button>
              {r.url && (
                <a href={r.url} target="_blank" rel="noreferrer"
                  aria-label={`${t(["Open official website", "Official website kholein", "سرکاری ویب سائٹ کھولیں", "افتح الموقع الرسمي"])}: ${domainOf(r.url)}`}
                  className="mt-4 flex min-h-[64px] items-center justify-between gap-3 rounded-2xl bg-[#0c3d4f] px-5 py-4 text-lg font-extrabold text-white dark:bg-[#a67c1f] dark:text-[#0c3d4f]">
                  <span>
                    {t(["Open official website — apply yourself", "Official website kholein — khud apply karein", "سرکاری ویب سائٹ کھولیں — خود اپلائی کریں", "افتح الموقع الرسمي — قدّم بنفسك"])}
                    <span className="block text-sm font-bold opacity-80" dir="ltr">{domainOf(r.url)}</span>
                  </span>
                  <ExternalLink size={24} className="shrink-0" aria-hidden />
                </a>
              )}
              <p className="mt-2.5 text-sm leading-relaxed text-[var(--dim)]">
                {t(["Source", "Source", "ماخذ", "المصدر"])}: {r.source} · {t(["Last checked", "Last checked", "آخری جانچ", "آخر تحقق"])} {r.checked}.{" "}
                {t(["Check again on the official site before paying anyone.", "Kisi ko pay karne se pehle official site par dobara check karein.", "کسی کو ادائیگی سے پہلے سرکاری ویب سائٹ پر دوبارہ چیک کریں۔", "تحقق مجدداً في الموقع الرسمي قبل الدفع لأي شخص."])}
              </p>
            </article>
          ))}

          {/* Chosen option: requirements + add documents + missing
              items, shown only after choosing (owner order 22 Dec 2026). */}
          <section id="chosen-option-panel" className="rounded-3xl border-2 border-[#177245]/60 bg-[var(--surface)] p-4 shadow-sm sm:p-5" aria-label={t(["Your chosen option — requirements and file", "Aap ka chosen option — requirements aur file", "آپ کا منتخب آپشن — تقاضے اور فائل", "خيارك المختار — المتطلبات والملف"])}>
            {(() => {
              const chosen = results.find((r) => r.key === chosenKey) ?? null;
              if (!chosen) return (<>
                <h3 className="flex items-center gap-2 text-xl font-extrabold">
                  <ListChecks className="text-[var(--gold)]" aria-hidden />
                  {t(["Optional — choose an option above first", "Pehle upar ek option choose karein", "پہلے اوپر ایک آپشن منتخب کریں", "اختر خياراً أعلاه أولاً"])}
                </h3>
                <p className="mt-2 text-base leading-relaxed">
                  {t(["Tap “I choose this” on any university / job / visa option above. Then — and only then — we show that option's full requirements, let you add your documents here, tell you exactly what is missing, and help you make one professional file for applying. Documents stay on your phone; nothing is uploaded.",
                      "Upar kisi university / job / visa option par “Main yeh choose karta hoon” dabayein. Phir — sirf tab — hum us option ki poori requirements dikhayenge, yahin documents dalne denge, exact kami batayenge, aur apply ke liye ek professional file banane mein madad karenge. Documents phone par hi rehte hain; kuch upload nahi hota.",
                      "اوپر کسی یونیورسٹی / نوکری / ویزا آپشن پر ”میں یہ منتخب کرتا ہوں“ دبائیں۔ پھر — صرف تب — ہم اس آپشن کے پورے تقاضے دکھائیں گے، یہیں دستاویزات ڈالنے دیں گے، درست کمی بتائیں گے، اور اپلائی کے لیے ایک پیشہ ورانہ فائل بنانے میں مدد کریں گے۔ دستاویزات فون پر ہی رہتی ہیں؛ کچھ اپلوڈ نہیں ہوتا۔",
                      "اضغط «أختار هذا» على أي خيار جامعة / وظيفة / تأشيرة أعلاه. عندها فقط نعرض متطلبات ذلك الخيار كاملة، ونتيح إضافة مستنداتك هنا، ونخبرك بالناقص بالضبط، ونساعدك في صنع ملف احترافي واحد للتقديم. المستندات تبقى على هاتفك؛ لا يُرفع شيء."])}
                </p>
              </>);
              const items = CHECKLISTS[door];
              const readyCount = items.filter((_, i) => ticked[`${door}-${i}`] || attached[`${door}-${i}`]).length;
              const missingItems = items.filter((_, i) => !ticked[`${door}-${i}`] && !attached[`${door}-${i}`]);
              const downloadSummary = () => {
                const lines = [
                  chosen.title, "",
                  `${t(["Destination", "Manzil", "منزل", "الوجهة"])}: ${destLabel}`,
                  `${t(["Official website", "Official website", "سرکاری ویب سائٹ", "الموقع الرسمي"])}: ${chosen.url || "-"}`,
                  `${t(["Source", "Source", "ماخذ", "المصدر"])}: ${chosen.source} · ${t(["Last checked", "Last checked", "آخری جانچ", "آخر تحقق"])} ${chosen.checked}`,
                  "", t(["Requirements", "Requirements", "تقاضے", "المتطلبات"]), chosen.canApply, chosen.documents,
                  "", t(["Cost", "Kharcha", "خرچہ", "التكلفة"]), chosen.cost,
                  "", t(["Last date", "Aakhri tareekh", "آخری تاریخ", "آخر موعد"]), chosen.lastDate,
                  "", t(["Documents added / ready", "Documents dalay / tayyar", "دستاویزات ڈالیں / تیار", "المستندات المضافة / الجاهزة"]),
                  ...items.map((item, i) => `${ticked[`${door}-${i}`] || attached[`${door}-${i}`] ? "[x]" : "[ ]"} ${t(item)}${attached[`${door}-${i}`] ? ` — ${attached[`${door}-${i}`]}` : ""}`),
                  "", t(["Still missing", "Abhi kami hai", "ابھی کمی ہے", "ما زال ناقصاً"]),
                  ...(missingItems.length ? missingItems.map((m) => `- ${t(m)}`) : [t(["Nothing from this checklist — confirm the exact list on the official site.", "Is checklist se kuch nahi — exact list official site par confirm karein.", "اس چیک لسٹ سے کچھ نہیں — درست فہرست سرکاری سائٹ پر تصدیق کریں۔", "لا شيء من هذه القائمة — أكّد القائمة الدقيقة في الموقع الرسمي."])]),
                  "", t(["Guidance only. Apply and pay yourself on the official website. No guarantee.", "Sirf guidance. Apply aur payment khud official website par karein. Koi guarantee nahi.", "صرف رہنمائی۔ اپلائی اور ادائیگی خود سرکاری ویب سائٹ پر کریں۔ کوئی ضمانت نہیں۔", "إرشاد فقط. قدّم وادفع بنفسك في الموقع الرسمي. لا ضمان."]),
                ];
                const blob = new Blob([lines.join("\n")], { type: "text/plain;charset=utf-8" });
                const a = document.createElement("a");
                a.href = URL.createObjectURL(blob);
                a.download = "my-application-file.txt";
                a.click();
                URL.revokeObjectURL(a.href);
              };
              const makePdf = async () => {
                const chosenFiles = items.map((item, i) => ({ item, file: attachedFiles[`${door}-${i}`] })).filter((x) => x.file);
                if (!chosenFiles.length) {
                  setPdfNote(t(["Add at least one PDF/JPG/PNG document above first, then tap this button.",
                    "Pehle upar kam az kam ek PDF/JPG/PNG document dalain, phir yeh button dabayein.",
                    "پہلے اوپر کم از کم ایک PDF/JPG/PNG دستاویز ڈالیں، پھر یہ بٹن دبائیں۔",
                    "أضف مستند PDF/JPG/PNG واحداً على الأقل أعلاه أولاً، ثم اضغط هذا الزر."]));
                  return;
                }
                setPdfBusy(true); setPdfNote("");
                try {
                  const entries: MergeEntry[] = [];
                  for (const { item, file } of chosenFiles) {
                    const name = file!.name.toLowerCase();
                    const isPdf = file!.type === "application/pdf" || name.endsWith(".pdf");
                    const isPng = file!.type === "image/png" || name.endsWith(".png");
                    entries.push({
                      name: `${item[0]} — ${file!.name}`,
                      kind: isPdf ? "pdf" : "image",
                      bytes: new Uint8Array(await file!.arrayBuffer()),
                      imageType: isPdf ? undefined : isPng ? "png" : "jpg",
                      rotation: 0,
                    });
                  }
                  const ascii = (x: string) => x.replace(/[^\x20-\x7E]/g, "");
                  const bytes = await mergeToPdf(entries, {
                    coverTitle: ascii(chosen.title) || "Application File",
                    coverLines: [
                      ascii(`${t(["Destination", "Manzil", "منزل", "الوجهة"])}: ${destLabel}`),
                      ascii(`${t(["Official website", "Official website", "سرکاری ویب سائٹ", "الموقع الرسمي"])}: ${chosen.url || "-"}`),
                      ascii(`${t(["Documents included", "Documents shamil", "دستاویزات شامل", "المستندات المضمنة"])}: ${entries.length} / ${items.length}`),
                      ...(missingItems.length
                        ? [ascii(t(["Still missing:", "Abhi kami hai:", "ابھی کمی ہے:", "ما زال ناقصاً:"])), ...missingItems.map((m) => ascii(`- ${m[0]}`))]
                        : [ascii(t(["Checklist complete - confirm exact list on official site.", "Checklist poori hai - exact list official site par confirm karein.", "چیک لسٹ پوری ہے - درست فہرست سرکاری سائٹ پر تصدیق کریں۔", "القائمة كاملة - أكّد القائمة الدقيقة في الموقع الرسمي."]))]),
                      ascii(t(["Guidance only. Apply and pay yourself on the official website. No guarantee.", "Sirf guidance. Apply aur payment khud official website par karein. Koi guarantee nahi.", "صرف رہنمائی۔ اپلائی اور ادائیگی خود سرکاری ویب سائٹ پر کریں۔ کوئی ضمانت نہیں۔", "إرشاد فقط. قدّم وادفع بنفسك في الموقع الرسمي. لا ضمان."])),
                    ],
                  });
                  downloadBlob(new Blob([bytes as BlobPart], { type: "application/pdf" }), "My-Application-File.pdf");
                  setPdfNote(t(["Your professional PDF file is downloading — cover page first, then your documents in checklist order. Missing items are listed on the cover.",
                    "Aap ki professional PDF file download ho rahi hai — pehle cover page, phir documents checklist order mein. Kami cover par likhi hai.",
                    "آپ کی پیشہ ورانہ PDF فائل ڈاؤن لوڈ ہو رہی ہے — پہلے کور پیج، پھر دستاویزات چیک لسٹ ترتیب میں۔ کمی کور پر لکھی ہے۔",
                    "ملف PDF الاحترافي يُنزّل الآن — صفحة غلاف أولاً، ثم مستنداتك بترتيب القائمة. الناقص مكتوب على الغلاف."]));
                } catch {
                  setPdfNote(t(["Sorry — one file could not be read. Use clear PDF/JPG/PNG files, or open the File Builder below.",
                    "Maaf karein — ek file parhi nahi ja saki. Saaf PDF/JPG/PNG files use karein, ya neeche File Builder kholein.",
                    "معاف کیجیے — ایک فائل پڑھی نہیں جا سکی۔ صاف PDF/JPG/PNG فائلیں استعمال کریں، یا نیچے فائل بلڈر کھولیں۔",
                    "عذراً — تعذّرت قراءة ملف. استخدم ملفات PDF/JPG/PNG واضحة، أو افتح منشئ الملف أدناه."]));
                } finally { setPdfBusy(false); }
              };
              return (<>
                <h3 className="flex items-center gap-2 text-xl font-extrabold">
                  <ListChecks className="text-[var(--gold)]" aria-hidden />
                  {t(["Your chosen option — requirements & file", "Aap ka chosen option — requirements aur file", "آپ کا منتخب آپشن — تقاضے اور فائل", "خيارك المختار — المتطلبات والملف"])}
                </h3>
                <p className="mt-1 text-lg font-extrabold leading-snug">{chosen.title}</p>
                <dl className="mt-3 space-y-2.5 text-base leading-relaxed">
                  <div><dt className="font-extrabold">{t(["Who can apply", "Kon apply kar sakta hai", "کون اپلائی کر سکتا ہے", "من يمكنه التقديم"])}</dt><dd className="text-[var(--dim)]">{chosen.canApply}</dd></div>
                  <div><dt className="font-extrabold">{t(["Documents needed for this option", "Is option ke liye documents chahiye", "اس آپشن کے لیے دستاویزات چاہئیں", "المستندات المطلوبة لهذا الخيار"])}</dt><dd className="text-[var(--dim)]">{chosen.documents}</dd></div>
                  <div><dt className="font-extrabold">{t(["Total real cost", "Kul asal kharcha", "کل اصل خرچہ", "التكلفة الحقيقية الكاملة"])}</dt><dd className="text-[var(--dim)]">{chosen.cost}</dd></div>
                  <div><dt className="font-extrabold">{t(["Last date", "Aakhri tareekh", "آخری تاریخ", "آخر موعد"])}</dt><dd className="text-[var(--dim)]">{chosen.lastDate}</dd></div>
                </dl>
                {chosen.missing.length > 0 && (
                  <div className="mt-3 rounded-2xl bg-[#a67c1f]/10 p-3.5">
                    <p className="font-extrabold text-[var(--amber)]">{t(["Be careful for this option", "Is option ke liye ehtiyaat", "اس آپشن کے لیے احتیاط", "انتبه لهذا الخيار"])}</p>
                    <ul className="mt-1 list-disc space-y-1 pl-5 text-base leading-relaxed">
                      {chosen.missing.map((m) => <li key={m}>{m}</li>)}
                    </ul>
                  </div>
                )}
                <p className="mt-4 text-base font-extrabold" aria-live="polite">
                  {readyCount} / {items.length} {t(["documents ready", "documents tayyar", "دستاویزات تیار", "مستندات جاهزة"])}
                </p>
                <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-[var(--border)]" role="progressbar" aria-valuenow={readyCount} aria-valuemin={0} aria-valuemax={items.length} aria-label={t(["Documents ready", "Documents tayyar", "دستاویزات تیار", "المستندات الجاهزة"])}>
                  <div className="h-full rounded-full bg-[#177245] transition-all" style={{ width: `${items.length ? (readyCount / items.length) * 100 : 0}%` }} />
                </div>
                <div className="mt-3 space-y-2">
                  {items.map((item, i) => {
                    const id = `${door}-${i}`;
                    const done = !!ticked[id] || !!attached[id];
                    return (
                      <div key={id} className={`rounded-2xl border-2 p-3.5 ${done ? "border-[#177245] bg-[#177245]/10" : "border-[var(--border)] bg-[var(--surface)]"}`}>
                        <label className="flex min-h-[44px] cursor-pointer items-center gap-3.5 text-base font-bold">
                          <input type="checkbox" checked={!!ticked[id]} onChange={(e) => setTicked((s) => ({ ...s, [id]: e.target.checked }))}
                            aria-label={t(item)} className="h-7 w-7 shrink-0 accent-[#177245]" />
                          <span className={done ? "line-through opacity-70" : ""}>{t(item)}</span>
                        </label>
                        <div className="mt-2 flex flex-wrap items-center gap-2 ps-10">
                          <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl border-2 border-[#0c3d4f] px-3.5 py-2 text-sm font-extrabold dark:border-[#a67c1f]">
                            {attached[id]
                              ? t(["Change document", "Document badlein", "دستاویز بدلیں", "غيّر المستند"])
                              : t(["Add document from my phone", "Phone se document dalain", "فون سے دستاویز ڈالیں", "أضف مستنداً من هاتفي"])}
                            <input type="file" accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png" className="sr-only" aria-label={`${t(["Add document", "Document dalain", "دستاویز ڈالیں", "أضف مستنداً"])}: ${t(item)}`}
                              onChange={(e) => { const f = e.target.files?.[0]; if (f) { setAttached((s) => ({ ...s, [id]: f.name })); setAttachedFiles((s) => ({ ...s, [id]: f })); } }} />
                          </label>
                          {attached[id] && <span className="min-w-0 break-all text-sm font-bold text-[var(--teal)]">✓ {attached[id]}</span>}
                        </div>
                      </div>
                    );
                  })}
                </div>
                <div className="mt-4 rounded-2xl bg-[#a67c1f]/10 p-3.5" aria-live="polite">
                  <p className="font-extrabold text-[var(--amber)]">
                    {missingItems.length
                      ? t([`Still missing (${missingItems.length}) — complete these before applying:`, `Abhi kami hai (${missingItems.length}) — apply se pehle yeh pooray karein:`, `ابھی کمی ہے (${missingItems.length}) — اپلائی سے پہلے یہ پورے کریں:`, `ما زال ناقصاً (${missingItems.length}) — أكمل هذه قبل التقديم:`])
                      : t(["Checklist complete — now confirm the exact document list on the official website before applying.", "Checklist poori hai — ab apply se pehle exact document list official website par confirm karein.", "چیک لسٹ پوری ہے — اب اپلائی سے پہلے درست دستاویز فہرست سرکاری ویب سائٹ پر تصدیق کریں۔", "القائمة كاملة — الآن أكّد قائمة المستندات الدقيقة في الموقع الرسمي قبل التقديم."])}
                  </p>
                  {missingItems.length > 0 && (
                    <ul className="mt-1 list-disc space-y-1 pl-5 text-base leading-relaxed">
                      {missingItems.map((m) => <li key={m[0]}>{t(m)}</li>)}
                    </ul>
                  )}
                </div>
                <p className="mt-3 text-sm font-semibold leading-relaxed text-[var(--dim)]">
                  {t(["Documents stay on your phone — files are kept only in this page on your device and merged here; nothing is uploaded to any server. PDF, JPG and PNG files merge into the PDF; other types (Word etc.) cannot merge — convert them to PDF first, or use the File Builder.",
                      "Documents phone par hi rehte hain — files sirf is page mein aap ke device par rehti hain aur yahin merge hoti hain; server par kuch upload nahi hota. PDF, JPG aur PNG files PDF mein merge hoti hain; doosri types (Word waghera) merge nahi hotin — pehle PDF bana lein, ya File Builder use karein.",
                      "دستاویزات فون پر ہی رہتی ہیں — فائلیں صرف اس صفحے میں آپ کے آلے پر رہتی ہیں اور یہیں ضم ہوتی ہیں؛ سرور پر کچھ اپلوڈ نہیں ہوتا۔ PDF، JPG اور PNG فائلیں PDF میں ضم ہوتی ہیں؛ دیگر اقسام (Word وغیرہ) ضم نہیں ہوتیں — پہلے PDF بنائیں، یا فائل بلڈر استعمال کریں۔",
                      "المستندات تبقى على هاتفك — الملفات تبقى في هذه الصفحة على جهازك وتُدمج هنا؛ لا يُرفع شيء لأي خادم. ملفات PDF وJPG وPNG تُدمج في PDF؛ الأنواع الأخرى (Word وغيرها) لا تُدمج — حوّلها إلى PDF أولاً أو استخدم منشئ الملف."])}
                </p>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <button type="button" onClick={downloadSummary}
                    className="flex min-h-[60px] items-center justify-center gap-2 rounded-2xl border-2 border-[#0c3d4f] px-4 py-3 text-base font-extrabold dark:border-[#a67c1f]">
                    {t(["Download my file summary", "Meri file summary download karein", "میری فائل خلاصہ ڈاؤن لوڈ کریں", "نزّل ملخص ملفي"])}
                  </button>
                  <button type="button" onClick={makePdf} disabled={pdfBusy}
                    className="flex min-h-[60px] items-center justify-center gap-2 rounded-2xl bg-[#177245] px-4 py-3 text-base font-extrabold text-white disabled:opacity-60">
                    <ShieldCheck size={22} aria-hidden />
                    {pdfBusy
                      ? t(["Making your PDF…", "Aap ki PDF ban rahi hai…", "آپ کی PDF بن رہی ہے…", "يُصنع ملف PDF…"])
                      : t(["Make my professional PDF file here", "Meri professional PDF file yahin banayein", "میری پیشہ ورانہ PDF فائل یہیں بنائیں", "اصنع ملف PDF الاحترافي هنا"])}
                  </button>
                </div>
                {pdfNote && <p role="status" aria-live="polite" className="mt-3 rounded-2xl bg-[#177245]/10 p-3.5 text-base font-bold leading-relaxed">{pdfNote}</p>}
                <button type="button" onClick={props.onOpenFileBuilder}
                  className="mt-3 flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl border-2 border-[var(--border)] px-4 py-3 text-base font-extrabold">
                  {t(["Advanced: open File Builder (scan, rename, zip)", "Advanced: File Builder kholein (scan, rename, zip)", "ایڈوانسڈ: فائل بلڈر کھولیں (اسکین، نام بدلیں، زپ)", "متقدم: افتح منشئ الملف (مسح، إعادة تسمية، ضغط)"])}
                </button>
              </>);
            })()}
          </section>

          <div className="grid gap-3 sm:grid-cols-2">
            <button type="button" onClick={() => props.onSeeMore(door)}
              className="min-h-[60px] rounded-2xl border-2 border-[#a67c1f] bg-[#a67c1f]/10 px-5 py-3.5 text-base font-extrabold">
              {t(["See more options (search & filters)", "Mazeed options dekhein (search aur filters)", "مزید آپشنز دیکھیں (سرچ اور فلٹرز)", "عرض المزيد من الخيارات (بحث وفلاتر)"])}
            </button>
            <button type="button" onClick={props.onRestart}
              className="flex min-h-[60px] items-center justify-center gap-2 rounded-2xl border-2 border-[var(--border)] bg-[var(--surface)] px-5 py-3.5 text-base font-extrabold">
              <RotateCcw size={20} aria-hidden /> {t(["Start again", "Dobara shuru karein", "دوبارہ شروع کریں", "ابدأ من جديد"])}
            </button>
          </div>
        </div>
  );
}

export function EasyStart(props: {
  lang: Lang;
  onSeeMore: (door: EasyDoor) => void;
  onOpenFileBuilder: () => void;
  onScanFirst: (goal: "study" | "work", ctx: GlobalContext) => void;
  onContextChange?: (ctx: GlobalContext) => void;
  onOpenUniversities?: () => void;
  /* After the LAST field is filled, App opens the separate Guide page. */
  onComplete: (door: EasyDoor, answers: Record<string, string>, ctx: GlobalContext) => void;
  /* Resume points used by the Guide page buttons. */
  initialDoor?: EasyDoor | null;
  initialAnswers?: Record<string, string>;
  initialGStep?: number;
  initialQIndex?: number;
  /* App hides all top tabs/options once the process starts (owner
     order 21 Dec 2026): chrome only on the start page. */
  onPhaseChange?: (phase: string) => void;
  onHome?: () => void;
}) {
  const { lang } = props;
  const t = (q: Quad) => pick(lang, q);
  /* Final flow (owner order 21 Dec 2026), every select opens the next page:
     PAGE 1 purpose (Study / Job / Visit / Hajj-Umrah, each its own theme)
     PAGE 2 destination region -> specific country (region theme)
     PAGE 3 country page (flag + flag-colour theme) with purpose options
     STUDY: funding type page right after the country, then the
     universities page arranged by field (no degree selection), then exact sub-field.
     FINAL separate Guide page (App tab) after the last field. */
  type Phase = "purpose" | "region" | "country" | "home" | "questions" | "universities";
  const [door, setDoor] = useState<EasyDoor | null>(props.initialDoor ?? null);
  const [answers, setAnswers] = useState<Record<string, string>>(props.initialAnswers ?? {});
  const [phase, setPhase] = useState<Phase>(() =>
    props.initialGStep === 3 && props.initialDoor ? "region"
    : props.initialDoor ? "questions"
    : "purpose");
  const [qIndex, setQIndex] = useState(() => {
    if (!props.initialDoor || props.initialQIndex === undefined) return 0;
    const qs = questionsFor(props.initialDoor, props.initialAnswers ?? {});
    return Math.max(0, Math.min(props.initialQIndex, qs.length - 1));
  });
  const [editHome, setEditHome] = useState<"residence" | "passport" | null>(null);
  const [helpOpen, setHelpOpen] = useState(false);
  const [showMoreDoors, setShowMoreDoors] = useState(false);
  const [voiceNote, setVoiceNote] = useState("");
  const [gctx, setGctx] = useState<GlobalContext>(() => loadGlobalContext());
  const updateCtx = (patch: Partial<GlobalContext>) => {
    setGctx((prev) => {
      const next = { ...prev, ...patch };
      saveGlobalContext(next);
      props.onContextChange?.(next);
      return next;
    });
  };

  const questions = door
    ? questionsFor(door, answers).filter((q) =>
        !(gctx.destination !== "any" && (q.id === "country" || q.id === "region")))
    : [];
  const question = phase === "questions" ? questions[qIndex] : undefined;
  const purposeTheme = door ? PURPOSE_THEMES[door] : { primary: "#0c3d4f", accent: "#d9b45c", soft: "#e4eef0" };
  const destRegion = REGIONS.find((r) => r.id === gctx.destinationRegion);
  const cTheme = gctx.destination !== "any"
    ? countryTheme(gctx.destination)
    : { ...purposeTheme, flag: "🌍" };
  const destLabel = gctx.destination !== "any"
    ? gctx.destination
    : t(["Any country", "Koi bhi mulk", "کوئی بھی ملک", "أي بلد"]);
  const homeStep: "residence" | "passport" | "options" =
    editHome ?? (!gctx.residence ? "residence" : !gctx.nationality ? "passport" : "options");

  const speak = (text: string) => {
    const noVoice = t(["Sorry — your phone does not have a voice for this language. Please read the words, or ask a family member to read them to you.",
                       "Maaf karein — aap ke phone mein is zaban ki awaaz nahi hai. Baraye meharbani alfaz parh lein, ya ghar ke kisi fard se parhwa lein.",
                       "معاف کیجیے — آپ کے فون میں اس زبان کی آواز نہیں ہے۔ برائے مہربانی الفاظ پڑھ لیں، یا گھر کے کسی فرد سے پڑھوا لیں۔",
                       "عذراً — هاتفك لا يحتوي صوتاً لهذه اللغة. اقرأ الكلمات، أو اطلب من أحد أفراد العائلة قراءتها لك."]);
    if (typeof window === "undefined" || !("speechSynthesis" in window)) { setVoiceNote(noVoice); return; }
    const synth = window.speechSynthesis;
    const want = speechLangFor(lang).split("-")[0] ?? "en";
    const voices = synth.getVoices();
    const voice = voices.find((v) => v.lang.toLowerCase().startsWith(want));
    if (!voice && lang !== "en") { setVoiceNote(noVoice); return; }
    setVoiceNote("");
    synth.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = voice?.lang ?? speechLangFor(lang);
    if (voice) u.voice = voice;
    u.rate = 0.92;
    synth.speak(u);
  };

  const go = (next: Phase) => { setHelpOpen(false); setPhase(next); };
  const choosePurpose = (d: EasyDoor) => {
    trackUsage(`door:${d}`);
    if (d !== door) { setAnswers({}); setQIndex(0); } setDoor(d); setEditHome(null);
    if (d === "hajj") {
      // Hajj/Umrah destination is Saudi Arabia — straight to its page.
      updateCtx({ destinationRegion: "middle-east-gulf", destination: "Saudi Arabia" });
      go("home");
    } else {
      go("region");
    }
  };
  const chooseAnswer = (q: Question, id: string) => {
    const nextAnswers = { ...answers, [q.id]: id };
    // Changing the broad field clears the old exact sub-field, so the
    // next page always asks the sub-fields of the NEW field.
    if (q.id === "field" && answers.field !== id) delete nextAnswers.subfield;
    if (q.id === "trade" && answers.trade !== id) delete nextAnswers.subtrade;
    setAnswers(nextAnswers);
    setHelpOpen(false);
    // Country -> funding type -> universities of that funding type.
    if (door === "study" && q.id === "funding") { go("universities"); return; }
    const nextQuestions = door
      ? questionsFor(door, nextAnswers).filter((x) =>
          !(gctx.destination !== "any" && (x.id === "country" || x.id === "region")))
      : [];
    if (door && qIndex >= nextQuestions.length - 1) { props.onComplete(door, nextAnswers, gctx); return; }
    setQIndex((i) => i + 1);
  };
  /* Choosing a field section on the universities page IS the field
     selection: straight to the exact sub-field page, then the level
     page (BS/MS/PhD…); All Fields goes straight to the level page. */
  const chooseFieldFromUniversities = (fieldId: string) => {
    const nextAnswers: Record<string, string> = { ...answers, field: fieldId };
    delete nextAnswers.subfield;
    delete nextAnswers.degree;
    delete nextAnswers.education;
    setAnswers(nextAnswers);
    setHelpOpen(false);
    const nextQuestions = questionsFor("study", nextAnswers).filter((x) =>
      !(gctx.destination !== "any" && (x.id === "country" || x.id === "region")));
    // All fields: still ask the level (BS/MS/PhD…) before the Guide.
    const idx = nextQuestions.findIndex((x) => x.id === (fieldId === "all" ? "level" : "subfield"));
    setQIndex(idx >= 0 ? idx : 1);
    go("questions");
  };
  const back = () => {
    setHelpOpen(false);
    if (phase === "region") { go("purpose"); return; }
    if (phase === "country") { go("region"); return; }
    if (phase === "home") {
      if (editHome === "passport") { setEditHome("residence"); return; }
      if (editHome === "residence") { setEditHome(null); return; }
      if (door === "hajj") { go("purpose"); return; }
      go(gctx.destinationRegion ? "country" : "region"); return;
    }
    if (phase === "universities") { setQIndex(0); go("questions"); return; }
    if (phase === "questions") {
      if (door === "study" && answers.funding && (qIndex === 1 || question?.id === "subfield" || (question?.id === "level" && answers.field === "all"))) { go("universities"); return; }
      if (qIndex > 0) { setQIndex((i) => i - 1); return; }
      go("home"); return;
    }
  };

  const phaseTitle: Quad =
    phase === "purpose" ? ["What do you want?", "Aap kya chahte hain?", "آپ کیا چاہتے ہیں؟", "ماذا تريد؟"]
    : phase === "region" ? ["Which region do you want to go to?", "Kis region mein jana hai?", "کس خطے میں جانا ہے؟", "إلى أي منطقة تريد الذهاب؟"]
    : phase === "country" ? ["Now choose the specific country", "Ab specific mulk choose karein", "اب مخصوص ملک منتخب کریں", "الآن اختر البلد المحدد"]
    : phase === "home" ? [`${destLabel} page`, `${destLabel} page`, `${destLabel} پیج`, `صفحة ${destLabel}`]
    : phase === "universities" ? [`${fundingAnswerLabel(answers.funding, t)} universities in ${destLabel}`, `${fundingAnswerLabel(answers.funding, t)} — ${destLabel} ki universities`, `${destLabel} کی یونیورسٹیاں`, `جامعات ${destLabel}`]
    : question ? question.q : ["Questions", "Sawal", "سوال", "أسئلة"];
  const screenText = phase === "purpose"
    ? `${t(phaseTitle)} ${DOORS.map((d) => t(d.label)).join(". ")}`
    : phase === "region"
    ? `${t(phaseTitle)} ${REGIONS.map((r) => t(r.label)).join(". ")}`
    : question
    ? `${t(question.q)} ${question.options.map((o) => t(o.label)).join(". ")}`
    : t(phaseTitle);

  /* Study always counts the exact sub-field + level pages, so the total
     never jumps mid-flow (funding 5, universities 6, field 7, sub-field 8, level 9). */
  const totalScreens = door === "study" ? 9 + (gctx.destination === "any" ? 1 : 0)
    : door === "hajj" ? 2 + questions.length : 4 + (door ? questions.length : 3);
  const currentScreen =
    phase === "purpose" ? 1
    : phase === "region" ? 2
    : phase === "country" ? 3
    : phase === "home" ? (door === "hajj" ? 2 : 4)
    : phase === "universities" ? 6
    : (door === "hajj" ? 3 : 5) + qIndex + (door === "study" && qIndex > 0 ? 1 : 0);
  const progressPct = Math.round((currentScreen / totalScreens) * 100);
  const bigOption = "flex min-h-[68px] w-full items-center gap-4 rounded-3xl border-2 border-[var(--border)] bg-[var(--surface)] p-3.5 text-left shadow-sm after:ms-auto after:shrink-0 after:text-2xl after:font-extrabold after:text-[var(--teal)] after:content-['→'] active:border-[#a67c1f] active:bg-[#a67c1f]/10 sm:p-5";

  useEffect(() => { props.onPhaseChange?.(phase); }, [phase]); // eslint-disable-line react-hooks/exhaustive-deps
  const sectionRef = useRef<HTMLElement | null>(null);
  const firstScreen = useRef(true);
  useEffect(() => {
    if (firstScreen.current) { firstScreen.current = false; return; }
    sectionRef.current?.scrollIntoView({ behavior: "auto", block: "start" });
  }, [phase, qIndex, homeStep]);

  const headerPanel = (theme: { primary: string; accent: string }, eyebrow: string, title: string, _sub?: string, flag?: string) => (
    <div className="overflow-hidden rounded-2xl text-white shadow-md" style={{ background: `linear-gradient(120deg, ${theme.primary} 55%, ${theme.accent} 170%)` }}>
      <div className="flex items-center gap-3 p-4">
        {flag && (
          <span aria-hidden className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white/15 text-3xl">{flag}</span>
        )}
        <span className="min-w-0">
          <span className="block text-xs font-extrabold uppercase tracking-wide text-[#f3d98b]">{eyebrow}</span>
          <span className="block text-2xl font-extrabold leading-tight">{title}</span>
        </span>
      </div>
    </div>
  );

  return (
    <section ref={sectionRef} id="easy-start" tabIndex={-1} className="scroll-mt-4 outline-none" aria-label={t(["Step by step", "Step by step", "قدم بہ قدم", "خطوة بخطوة"])}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="rounded-full px-3.5 py-1.5 text-sm font-extrabold text-white" style={{ backgroundColor: purposeTheme.primary }} aria-live="polite">
          {t(["Step", "Step", "قدم", "الخطوة"])} {currentScreen} / {totalScreens}
        </p>
        <span className="ms-auto flex gap-2">
          <button type="button" onClick={() => speak(screenText)} aria-label={t(["Listen", "Sunein", "سنیں", "استمع"])}
            className="flex min-h-[44px] w-11 items-center justify-center rounded-full bg-[#177245] py-2 text-white">
            <Volume2 size={19} aria-hidden />
          </button>
          <button type="button" onClick={() => { if (!helpOpen) trackUsage("help"); setHelpOpen((v) => !v); }} aria-expanded={helpOpen}
            aria-label={t(["I do not understand", "Mujhe samajh nahi aaya", "مجھے سمجھ نہیں آیا", "لا أفهم"])}
            className="flex min-h-[44px] w-11 items-center justify-center rounded-full border-2 border-[var(--border)] bg-[var(--surface)] py-2">
            <CircleHelp size={19} aria-hidden />
          </button>
        </span>
      </div>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[var(--border)]" role="progressbar" aria-valuenow={currentScreen} aria-valuemin={1} aria-valuemax={totalScreens} aria-label={t([`Progress: step ${currentScreen} of ${totalScreens}`, `Progress: step ${currentScreen} / ${totalScreens}`, `پیش رفت: قدم ${currentScreen} از ${totalScreens}`, `التقدم: الخطوة ${currentScreen} من ${totalScreens}`])}>
        <div className="h-full rounded-full transition-all" style={{ width: `${progressPct}%`, backgroundColor: purposeTheme.primary }} />
      </div>


      {phase !== "purpose" && (
      <div className="mt-3 flex flex-wrap items-center gap-2">
          <button type="button" onClick={back}
            className="flex min-h-[48px] items-center justify-center gap-1.5 rounded-full border-2 border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-base font-extrabold">
            <ArrowLeft size={20} aria-hidden /> {t(["Back", "Wapas", "واپس", "رجوع"])}
          </button>
        {props.onHome && (
          <button type="button" onClick={props.onHome} aria-label={t(["Home — back to start page", "Home — start page par wapas", "ہوم — اسٹارٹ پیج پر واپس", "الرئيسية — رجوع لصفحة البداية"])}
            className="flex min-h-[48px] items-center justify-center gap-1.5 rounded-full border-2 border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-base font-extrabold">
            <Home size={20} aria-hidden /> {t(["Home", "Home", "ہوم", "الرئيسية"])}
          </button>
        )}
      </div>
      )}
      {voiceNote && <p role="status" className="mt-3 rounded-2xl bg-[#a67c1f]/15 p-3.5 text-base font-semibold leading-relaxed">{voiceNote}</p>}
      {helpOpen && (
        <p className="mt-3 rounded-2xl bg-[var(--surface2)] p-4 text-base leading-relaxed">
          {question ? t(question.help) : t([
            "One question per page. Tap one big button and the next page opens by itself. First choose Study, Job, Visit or Hajj/Umrah — or tap More visa types for Business, Family/Spouse, Medical and Transit. Then choose the region and the specific country you want to go to. Then that country's page opens with its flag and your options. At the end, your separate Guide page shows everything step by step. We only show the path — you apply and pay yourself on the official website. No agent in the middle.",
            "Har page par ek sawal. Ek bara button dabayein, agla page khud khul jayega. Pehle Study, Job, Visit ya Hajj/Umrah choose karein — ya Business, Family/Spouse, Medical aur Transit ke liye Mazeed visa types dabayein. Phir region aur specific mulk choose karein jahan jana hai. Phir us mulk ka page us ke flag aur aap ke options ke saath khulay ga. Aakhir mein aap ka alag Guide page sab kuch step by step dikhayega. Hum sirf rasta dikhatay hain — apply aur payment aap khud official website par karein. Agent beech mein nahi.",
            "ہر صفحے پر ایک سوال۔ ایک بڑا بٹن دبائیں، اگلا صفحہ خود کھل جائے گا۔ پہلے اسٹڈی، جاب، وزٹ یا حج/عمرہ منتخب کریں۔ پھر خطہ اور مخصوص ملک منتخب کریں جہاں جانا ہے۔ پھر اس ملک کا صفحہ اس کے جھنڈے اور آپ کے آپشنز کے ساتھ کھلے گا۔ آخر میں آپ کا الگ گائیڈ پیج سب کچھ قدم بہ قدم دکھائے گا۔ ہم صرف راستہ دکھاتے ہیں — اپلائی اور ادائیگی آپ خود سرکاری ویب سائٹ پر کریں۔ ایجنٹ بیچ میں نہیں۔",
            "سؤال واحد في كل صفحة. اضغط زراً كبيراً واحداً وستُفتح الصفحة التالية بنفسها. اختر أولاً الدراسة أو العمل أو الزيارة أو الحج/العمرة. ثم اختر المنطقة والبلد المحدد الذي تريد الذهاب إليه. ثم تُفتح صفحة ذلك البلد بعلمه وخياراتك. في النهاية تعرض صفحة دليلك المنفصلة كل شيء خطوة بخطوة. نُريك الطريق فقط — وأنت تقدّم وتدفع بنفسك في الموقع الرسمي. لا وكيل في الوسط."])}
        </p>
      )}

      {/* ---------- PAGE 1: purpose ---------- */}
      {phase === "purpose" && (
        <div className="mt-4">
          <h2 className="text-[1.4rem] font-extrabold leading-tight sm:text-3xl">{t(["What do you want?", "Aap kya chahte hain?", "آپ کیا چاہتے ہیں؟", "ماذا تريد؟"])}</h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {DOORS.map((d) => {
              const Icon = d.icon;
              const th = PURPOSE_THEMES[d.id];
              return (
                <button key={d.id} type="button" onClick={() => choosePurpose(d.id)}
                  aria-label={`${t(d.label)} — ${t(["open next page", "agla page kholein", "اگلا صفحہ کھولیں", "افتح الصفحة التالية"])}`}
                  className="overflow-hidden rounded-3xl text-left text-white shadow-md"
                  style={{ background: `linear-gradient(120deg, ${th.primary} 55%, ${th.accent} 180%)` }}>
                  <span className="flex min-h-[80px] items-center gap-3.5 p-4">
                    <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white/15">
                      <Icon size={32} aria-hidden />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-2xl font-extrabold leading-tight">{t(d.label)}</span>
                      {d.hint && <span className="mt-1 block text-base leading-snug text-white/90">{t(d.hint)}</span>}
                    </span>
                    <span aria-hidden className="shrink-0 text-3xl font-extrabold">→</span>
                  </span>
                </button>
              );
            })}
          </div>
          <button type="button" onClick={() => setShowMoreDoors((v) => !v)} aria-expanded={showMoreDoors}
            aria-label={t(["More visa types — Business, Family, Medical, Transit", "Mazeed visa types — Business, Family, Medical, Transit", "مزید ویزا اقسام — کاروبار، خاندان، طبی، ٹرانزٹ", "أنواع تأشيرات أخرى — أعمال، عائلة، علاج، عبور"])}
            className="mt-3 flex min-h-[64px] w-full items-center justify-between gap-3 rounded-3xl border-2 border-[#a67c1f] bg-[#a67c1f]/10 px-5 py-4 text-left shadow-sm">
            <span>
              <span className="block text-xl font-extrabold leading-tight">{t(["More visa types", "Mazeed visa types", "مزید ویزا اقسام", "أنواع تأشيرات أخرى"])}</span>
              <span className="mt-0.5 block text-base font-semibold leading-snug text-[var(--dim)]">{t(["Business · Family / Spouse · Medical · Transit", "Business · Family / Spouse · Medical · Transit", "کاروبار · خاندان / شریک حیات · طبی · ٹرانزٹ", "أعمال · عائلة / زوج · علاج · عبور"])}</span>
            </span>
            <span aria-hidden className="shrink-0 text-3xl font-extrabold">{showMoreDoors ? "−" : "+"}</span>
          </button>
          {showMoreDoors && (
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {MORE_DOORS.map((d) => {
              const Icon = d.icon;
              const th = PURPOSE_THEMES[d.id];
              return (
                <button key={d.id} type="button" onClick={() => choosePurpose(d.id)}
                  aria-label={`${t(d.label)} — ${t(["open next page", "agla page kholein", "اگلا صفحہ کھولیں", "افتح الصفحة التالية"])}`}
                  className="overflow-hidden rounded-3xl text-left text-white shadow-md"
                  style={{ background: `linear-gradient(120deg, ${th.primary} 55%, ${th.accent} 180%)` }}>
                  <span className="flex min-h-[80px] items-center gap-3.5 p-4">
                    <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white/15">
                      <Icon size={32} aria-hidden />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-2xl font-extrabold leading-tight">{t(d.label)}</span>
                      {d.hint && <span className="mt-1 block text-base leading-snug text-white/90">{t(d.hint)}</span>}
                    </span>
                    <span aria-hidden className="shrink-0 text-3xl font-extrabold">→</span>
                  </span>
                </button>
              );
            })}
          </div>
          )}
          <section className="mt-5 rounded-3xl border-2 border-[#177245]/50 bg-[#177245]/5 p-4 sm:p-5" aria-label={t(["What you get here — free help", "Yahan aap ko kya milta hai — free madad", "یہاں آپ کو کیا ملتا ہے — مفت مدد", "ما تحصل عليه هنا — مساعدة مجانية"])}>
            <h3 className="text-xl font-extrabold">{t(["You apply yourself — we make it easy. Free help here:", "Apply aap khud karte hain — hum asaan karte hain. Yahan free madad:", "اپلائی آپ خود کرتے ہیں — ہم آسان کرتے ہیں۔ یہاں مفت مدد:", "تقدّم بنفسك — ونحن نجعلها سهلة. مساعدة مجانية هنا:"])}</h3>
            <ul className="mt-3 grid gap-2.5 text-base font-semibold leading-relaxed sm:grid-cols-2">
              {[
                ["✓ Right university / job / visa route for you, by field, level and funding", "✓ Aap ke liye sahi university / job / visa route, field, level aur funding ke hisaab se", "✓ آپ کے لیے درست یونیورسٹی / نوکری / ویزا راستہ، فیلڈ، لیول اور فنڈنگ کے مطابق", "✓ الجامعة / الوظيفة / مسار التأشيرة المناسب لك حسب المجال والمستوى والتمويل"],
                ["✓ Full process step by step, with official links at every step", "✓ Poora process step by step, har step par official links ke saath", "✓ مکمل عمل قدم بہ قدم، ہر قدم پر سرکاری لنکس کے ساتھ", "✓ العملية الكاملة خطوة بخطوة، مع روابط رسمية في كل خطوة"],
                ["✓ Requirements + documents check — we tell you what is missing", "✓ Requirements + documents check — jo kami hai hum batate hain", "✓ تقاضے + دستاویزات چیک — جو کمی ہے ہم بتاتے ہیں", "✓ المتطلبات + فحص المستندات — نخبرك بما هو ناقص"],
                ["✓ Professional PDF file + CV made on your phone, documents never uploaded", "✓ Professional PDF file + CV phone par banta hai, documents kabhi upload nahi hote", "✓ پیشہ ورانہ PDF فائل + CV فون پر بنتا ہے، دستاویزات کبھی اپلوڈ نہیں ہوتیں", "✓ ملف PDF احترافي + سيرة ذاتية على هاتفك، المستندات لا تُرفع أبداً"],
                ["✓ Real fees and total cost — agent extra shown separately", "✓ Asal fees aur total kharcha — agent extra alag dikhta hai", "✓ اصل فیس اور کل خرچ — ایجنٹ اضافی الگ دکھتا ہے", "✓ الرسوم الحقيقية والتكلفة الكلية — زيادة الوكيل تظهر منفصلة"],
                ["✓ Scam protection, deadline alerts and daily official updates", "✓ Scam se bachao, deadline alerts aur roz official updates", "✓ اسکیم سے بچاؤ، ڈیڈ لائن الرٹس اور روز سرکاری اپڈیٹس", "✓ حماية من الاحتيال، تنبيهات مواعيد وتحديثات رسمية يومية"],
              ].map((b) => <li key={b[0]} className="rounded-2xl bg-[var(--surface)] px-3.5 py-3">{t(b as [string, string, string, string])}</li>)}
            </ul>
            <p className="mt-3 text-base font-bold leading-relaxed">
              {t(["Agent takes money for this same information. Here it is free and official — you only pay the official fee on the official website.",
                  "Agent isi maloomat ke paisay leta hai. Yahan ye free aur official hai — aap sirf official fees official website par dete hain.",
                  "ایجنٹ اسی معلومات کے پیسے لیتا ہے۔ یہاں یہ مفت اور سرکاری ہے — آپ صرف سرکاری فیس سرکاری ویب سائٹ پر دیتے ہیں۔",
                  "الوكيل يأخذ مالاً مقابل هذه المعلومات نفسها. هنا مجانية ورسمية — تدفع فقط الرسوم الرسمية في الموقع الرسمي."])}
            </p>
          </section>
        </div>
      )}

      {/* ---------- PAGE 2a: destination region ---------- */}
      {phase === "region" && door && (
        <div className="mt-5">
          {headerPanel(purposeTheme,
            t(ALL_DOORS.find((d) => d.id === door)?.label ?? DOORS[0]!.label),
            t(["Which region?", "Konsa region?", "کونسا خطہ؟", "أي منطقة؟"]),
            t(["First choose the region. Then we show only that region's countries, and you choose the specific country.",
               "Pehle region choose karein. Phir hum sirf usi region ke mulk dikhayenge, aur aap specific mulk choose karenge.",
               "پہلے خطہ منتخب کریں۔ پھر ہم صرف اسی خطے کے ممالک دکھائیں گے، اور آپ مخصوص ملک منتخب کریں گے۔",
               "اختر المنطقة أولاً. ثم سنعرض دول تلك المنطقة فقط، وتختار البلد المحدد."]))}
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {REGIONS.map((r) => {
              const th = regionTheme(r.id);
              return (
                <button key={r.id} type="button" aria-label={t(r.label)} aria-pressed={gctx.destinationRegion === r.id}
                  onClick={() => {
                    updateCtx({ destinationRegion: r.id, destination: gctx.destination !== "any" && regionOf(gctx.destination)?.id === r.id ? gctx.destination : "any" });
                    go("country");
                  }}
                  className={`${bigOption} ${gctx.destinationRegion === r.id ? "border-[#a67c1f] bg-[#a67c1f]/10" : ""}`}>
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-white" style={{ backgroundColor: th.primary }}>
                    <Globe2 size={30} aria-hidden />
                  </span>
                  <span>
                    <span className="block text-xl font-extrabold leading-tight">{t(r.label)}</span>
                    <span className="mt-0.5 block text-sm font-semibold leading-snug text-[var(--dim)]">{r.examples}</span>
                  </span>
                </button>
              );
            })}
          </div>
          <button type="button" aria-label={t(["Any region — show me the most options", "Koi bhi region — sab se zyada options dikhayein", "کوئی بھی خطہ — سب سے زیادہ آپشنز دکھائیں", "أي منطقة — أرني أكثر الخيارات"])}
            onClick={() => { updateCtx({ destinationRegion: "", destination: "any" }); go("home"); }}
            className="mt-3 flex min-h-[68px] w-full items-center gap-4 rounded-3xl border-2 border-[#177245] bg-[#177245]/8 p-4 text-left shadow-sm sm:p-5">
            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#177245] text-white"><Globe2 size={30} aria-hidden /></span>
            <span className="block text-xl font-extrabold leading-tight">{t(["Any region", "Koi bhi region", "کوئی بھی خطہ", "أي منطقة"])}</span>
          </button>
        </div>
      )}

      {/* ---------- PAGE 2b: specific country in that region ---------- */}
      {phase === "country" && door && (
        <div className="mt-5">
          {headerPanel(regionTheme(gctx.destinationRegion),
            `${t(ALL_DOORS.find((d) => d.id === door)?.label ?? DOORS[0]!.label)} · ${destRegion ? t(destRegion.label) : ""}`,
            t(["Choose country", "Mulk choose karein", "ملک منتخب کریں", "اختر البلد"]),
            t(["Tap one country. That country's page will open with its flag, theme and your options.",
               "Ek mulk dabayein. Us mulk ka page us ke flag, theme aur aap ke options ke saath khulay ga.",
               "ایک ملک دبائیں۔ اس ملک کا صفحہ اس کے جھنڈے، تھیم اور آپ کے آپشنز کے ساتھ کھلے گا۔",
               "اضغط بلداً واحداً. ستُفتح صفحة ذلك البلد بعلمه ومظهره وخياراتك."]))}
          <div className="mt-4">
            <button type="button" aria-label={t(["Any country — show me the most options", "Koi bhi mulk — sab se zyada options dikhayein", "کوئی بھی ملک — سب سے زیادہ آپشنز دکھائیں", "أي بلد — أرني أكثر الخيارات"])}
              onClick={() => { updateCtx({ destination: "any" }); go("home"); }}
              className="mb-3 flex min-h-[68px] w-full items-center gap-4 rounded-3xl border-2 border-[#177245] bg-[#177245]/8 p-4 text-left shadow-sm sm:p-5">
              <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#177245] text-white"><Globe2 size={30} aria-hidden /></span>
              <span className="block text-xl font-extrabold leading-tight">{t(["Any country", "Koi bhi mulk", "کوئی بھی ملک", "أي بلد"])}</span>
            </button>
            <CountryPicker lang={lang} value={gctx.destination === "any" ? "" : gctx.destination}
              countries={destRegion?.countries ?? ALL_COUNTRIES_SORTED}
              searchLabel={["Search countries in this region…", "Is region ke mulk search karein…", "اس خطے کے ممالک تلاش کریں…", "ابحث عن دول هذه المنطقة…"]}
              onPick={(c) => { updateCtx({ destination: c, destinationRegion: regionOf(c)?.id ?? gctx.destinationRegion }); go("home"); }} />
          </div>
        </div>
      )}

      {/* ---------- PAGE 3: country page (flag theme) ---------- */}
      {phase === "home" && door && (
        <div className="mt-5">
          {headerPanel(cTheme,
            `${t(ALL_DOORS.find((d) => d.id === door)?.label ?? DOORS[0]!.label)}${destRegion ? ` · ${t(destRegion.label)}` : ""}`,
            destLabel,
            t([`You are now on the ${destLabel} page. Everything below is for ${destLabel} and your ${t(ALL_DOORS.find((d) => d.id === door)?.label ?? DOORS[0]!.label)} plan.`,
               `Aap ab ${destLabel} page par hain. Neeche sab kuch ${destLabel} aur aap ke ${t(ALL_DOORS.find((d) => d.id === door)?.label ?? DOORS[0]!.label)} plan ke liye hai.`,
               `آپ اب ${destLabel} پیج پر ہیں۔ نیچے سب کچھ ${destLabel} اور آپ کے منصوبے کے لیے ہے۔`,
               `أنت الآن في صفحة ${destLabel}. كل ما يلي لبلد ${destLabel} وخطتك.`]),
            cTheme.flag)}

          {homeStep === "residence" && (
            <div className="mt-5">
              <h2 className="text-2xl font-extrabold leading-tight">
                {t(["Which country do you live in now?", "Aap abhi kis mulk mein rehte hain?", "آپ ابھی کس ملک میں رہتے ہیں؟", "في أي بلد تقيم الآن؟"])}
              </h2>
              <div className="mt-3">
                <CountryPicker lang={lang} value={gctx.residence} countries={ALL_COUNTRIES_SORTED}
                  searchLabel={["Search your country…", "Apna mulk search karein…", "اپنا ملک تلاش کریں…", "ابحث عن بلدك…"]}
                  onPick={(c) => { updateCtx({ residence: c, region: regionOf(c)?.id ?? gctx.region }); setEditHome(gctx.nationality ? null : "passport"); }} />
              </div>
            </div>
          )}
          {homeStep === "passport" && (
            <div className="mt-5">
              <h2 className="text-2xl font-extrabold leading-tight">
                {t(["Which country's passport do you have?", "Aap ke paas kis mulk ka passport hai?", "آپ کے پاس کس ملک کا پاسپورٹ ہے؟", "جواز أي بلد لديك؟"])}
              </h2>
              {gctx.residence && (
                <button type="button" aria-label={`${t(["Same as above", "Oopar wala hi hai", "اوپر والا ہی ہے", "نفس ما سبق"])} — ${gctx.residence}`}
                  onClick={() => { updateCtx({ nationality: gctx.residence }); setEditHome(null); }}
                  className="mt-3 flex min-h-[68px] w-full items-center gap-4 rounded-3xl border-2 border-[#177245] bg-[#177245]/8 p-4 text-left shadow-sm sm:p-5">
                  <span aria-hidden className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#177245] text-3xl text-white">{flagEmoji(gctx.residence)}</span>
                  <span>
                    <span className="block text-xl font-extrabold leading-tight">{t(["Same as above", "Oopar wala hi hai", "اوپر والا ہی ہے", "نفس ما سبق"])} — {gctx.residence}</span>
                    <span className="mt-0.5 block text-base text-[var(--dim)]">{t(["My passport is from the country I live in", "Mera passport usi mulk ka hai jahan mein rehta/rehti hoon", "میرا پاسپورٹ اسی ملک کا ہے جہاں میں رہتا/رہتی ہوں", "جوازي من البلد الذي أقيم فيه"])}</span>
                  </span>
                </button>
              )}
              <div className="mt-3">
                <CountryPicker lang={lang} value={gctx.nationality} countries={ALL_COUNTRIES_SORTED}
                  searchLabel={["Search passport country…", "Passport wala mulk search karein…", "پاسپورٹ والا ملک تلاش کریں…", "ابحث عن بلد الجواز…"]}
                  onPick={(c) => { updateCtx({ nationality: c }); setEditHome(null); }} />
              </div>
            </div>
          )}

          {homeStep === "options" && (
            <div className="mt-5">
              <p className="flex flex-wrap items-center gap-2 rounded-2xl p-3.5 text-base font-extrabold" style={{ backgroundColor: cTheme.soft }}>
                <span aria-hidden>{flagEmoji(gctx.nationality)}</span> {globalSummary(gctx, t)}
                <button type="button" onClick={() => setEditHome("residence")}
                  className="ms-auto min-h-[44px] rounded-xl border-2 bg-[var(--surface)] px-3 py-1.5 text-sm font-extrabold" style={{ borderColor: cTheme.primary, color: cTheme.primary }}>
                  {t(["Change", "Badlein", "بدلیں", "غيّر"])}
                </button>
              </p>

              {(door === "study" || door === "work") && (
                <>
                  <button type="button" onClick={() => { setQIndex(0); go("questions"); }}
                    aria-label={door === "study"
                      ? t(["Continue — choose funding type", "Agay barhein — funding type choose karein", "آگے بڑھیں — فنڈنگ قسم منتخب کریں", "تابع — اختر نوع التمويل"])
                      : t(["Continue — answer simple questions", "Agay barhein — asaan sawalon ke jawab dein", "آگے بڑھیں — آسان سوالوں کے جواب دیں", "تابع — أجب عن أسئلة بسيطة"])}
                    className="mt-4 flex min-h-[64px] w-full items-center justify-center gap-2 rounded-2xl px-5 py-4 text-lg font-extrabold text-white shadow-md"
                    style={{ backgroundColor: purposeTheme.primary }}>
                    {door === "study"
                      ? t(["Continue — choose funding type →", "Agay barhein — funding type choose karein →", "آگے بڑھیں — فنڈنگ قسم منتخب کریں ←", "تابع — اختر نوع التمويل ←"])
                      : t(["Continue — first question →", "Agay barhein — pehla sawal →", "آگے بڑھیں — پہلا سوال ←", "تابع — السؤال الأول ←"])}
                  </button>
                  <button type="button" onClick={() => props.onScanFirst(door, gctx)}
                    aria-label={`${t(ALL_DOORS.find((d) => d.id === door)?.label ?? DOORS[0]!.label)} — ${t(["scan my CV or documents", "meri CV ya documents scan karein", "میری CV یا دستاویزات اسکین کریں", "امسح سيرتي الذاتية أو مستنداتي"])}`}
                    className="mt-3 flex min-h-[56px] w-full items-center justify-center gap-2 rounded-2xl border-2 bg-[var(--surface)] px-5 py-3 text-base font-extrabold"
                    style={{ borderColor: cTheme.primary, color: cTheme.primary }}>
                    <ScanSearch size={22} aria-hidden />
                    {t(["Scan CV / documents", "CV / documents scan karein", "CV / دستاویزات اسکین کریں", "امسح السيرة / المستندات"])}
                  </button>
                  {door === "work" && gctx.destination !== "any" && (
                    <DestinationSpotlight lang={lang} ctx={gctx} door={door} onOpenUniversities={props.onOpenUniversities} />
                  )}
                </>
              )}

              {(door !== "study" && door !== "work") && (
                <>
                  <button type="button" onClick={() => { setQIndex(0); go("questions"); }}
                    className="mt-3 flex min-h-[64px] w-full items-center justify-center gap-2 rounded-2xl px-5 py-4 text-lg font-extrabold text-white shadow-md"
                    style={{ backgroundColor: purposeTheme.primary }}>
                    {t(["Start — first question →", "Shuru karein — pehla sawal →", "شروع کریں — پہلا سوال ←", "ابدأ — السؤال الأول ←"])}
                  </button>
                  {door === "hajj" && (
                    <button type="button" onClick={() => props.onSeeMore("hajj")}
                      className="mt-3 flex min-h-[56px] w-full items-center justify-center gap-2 rounded-2xl border-2 bg-[var(--surface)] px-5 py-3 text-base font-extrabold"
                      style={{ borderColor: purposeTheme.primary, color: purposeTheme.primary }}>
                      <MoonStar size={22} aria-hidden />
                      {t(["Hajj & Umrah page", "Hajj & Umrah page", "حج و عمرہ صفحہ", "صفحة الحج والعمرة"])}
                    </button>
                  )}
                </>
              )}
            </div>
          )}
        </div>
      )}

      {/* ---------- STUDY: funding type chosen -> universities page ---------- */}
      {phase === "universities" && door === "study" && (
        <>
          <div className="mt-4 overflow-hidden rounded-2xl text-white shadow-md" style={{ background: `linear-gradient(120deg, ${cTheme.primary} 55%, ${cTheme.accent} 170%)` }}>
            <div className="flex items-center gap-3 p-4">
              <span aria-hidden className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white/15 text-3xl">{cTheme.flag}</span>
              <span className="min-w-0">
                <span className="block text-sm font-extrabold uppercase tracking-wide text-white/85">
                  {destRegion ? `${t(destRegion.label)} · ` : ""}{t(["Study", "Parhai (Study)", "پڑھائی (اسٹڈی)", "الدراسة"])} · {fundingAnswerLabel(answers.funding, t)}
                </span>
                <span className="block text-2xl font-extrabold leading-tight sm:text-3xl">{destLabel}</span>
              </span>
            </div>
          </div>
          <FundingUniversities lang={lang} ctx={gctx} funding={answers.funding ?? "all"}
            onChooseField={chooseFieldFromUniversities}
            onContinue={() => { setQIndex(1); go("questions"); }}
            onChangeFunding={() => { setQIndex(0); go("questions"); }}
            onOpenUniversities={props.onOpenUniversities} />
        </>
      )}

      {/* ---------- Purpose questions, one per page, country theme ---------- */}
      {phase === "questions" && door && question && (
        <div className="mt-5">
          <div className="overflow-hidden rounded-2xl text-white shadow-md" style={{ background: `linear-gradient(120deg, ${cTheme.primary} 55%, ${cTheme.accent} 170%)` }}>
            <div className="flex items-center gap-3 p-4">
              <span aria-hidden className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white/15 text-3xl">{cTheme.flag}</span>
              <span className="min-w-0">
                <span className="block text-sm font-extrabold uppercase tracking-wide text-white/85">
                  {destRegion ? `${t(destRegion.label)} · ` : ""}{t(ALL_DOORS.find((d) => d.id === door)?.label ?? DOORS[0]!.label)}
                </span>
                <span className="block text-2xl font-extrabold leading-tight sm:text-3xl">{destLabel}</span>
              </span>
            </div>
          </div>
          <h2 className="mt-4 text-2xl font-extrabold leading-tight sm:text-3xl">{t(question.q)}</h2>
          <div className={`mt-4 grid gap-3 ${question.options.length > 4 ? "sm:grid-cols-2" : ""}`}>
            {question.options.map((o) => {
              const Icon = o.icon;
              const selected = answers[question.id] === o.id;
              return (
                <button key={o.id} type="button" onClick={() => chooseAnswer(question, o.id)} aria-label={t(o.label)} aria-pressed={selected}
                  className={`${bigOption} ${selected ? "bg-[#a67c1f]/10" : ""}`}
                  style={selected ? { borderColor: cTheme.primary } : undefined}>
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl" style={{ backgroundColor: cTheme.soft, color: cTheme.primary }}>
                    <Icon size={30} aria-hidden />
                  </span>
                  <span>
                    <span className="block text-xl font-extrabold leading-tight">{t(o.label)}</span>
                    {o.hint && <span className="mt-0.5 block text-base leading-snug text-[var(--dim)]">{t(o.hint)}</span>}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
