import { useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft, BookOpen, Briefcase, Building2, CalendarClock, Car, CheckCircle2,
  ChefHat, CircleHelp, Clock, Cpu, Crown, ExternalLink, FileCheck2, Globe2,
  FlaskConical, GraduationCap, Hammer, HardHat, Home, Leaf, ListChecks, MoonStar, Palette, Plane,
  RotateCcw, Scale, ScanSearch, ShieldAlert, ShieldCheck, Sparkles, Stethoscope, User, Users,
  Heart, Volume2, Wallet, Wrench, type LucideIcon,
} from "lucide-react";
import { fmtDate, isRtl, localeForLang, pick, type Lang, type Quad, speechLangFor } from "./i18n";
import { FUNDING_LABELS, JOB_CHANNELS, STUDY, WORK_SUB_TRADE, WORK_TRADE_FAMILIES, displayDeadlineNote, displayTitle, displayWarning, effectiveDeadline, effectiveStatus, fundingKind, fundingTags, isExpired, isFullyExpired, laterDeadlineOpen, jobMatchTier, type FundingKind, type JobMatchTier, type StudyListing } from "./catalogue";
import { CompareButton, CompareTray, DaysLeftChip, ListingWarning, quadCompareLabels, useCompare, type CompareItem } from "./compare";
import { api, getSessionToken } from "./api";
import { trackUsage } from "./quality";
import { requirementFor } from "./requirements";
import {
  destinationLanguageTest, jobRequiredTests, requiredTestsSummary,
  studyRequiredTests, testStatusClass, TEST_STATUS_LABEL, type RequiredTest,
} from "./required-tests";
import { GUIDES } from "./visa-data";
import {
  ALL_COUNTRIES_SORTED, CountryPicker, REGIONS, VisaRatioCard, directoryCountryFor,
  CountryChangeBar, countryIso, countryTheme, flagEmoji, isPakistanOnlyText, loadGlobalContext, regionOf, regionTheme, saveGlobalContext, studyCountryInScope,
  type GlobalContext,
} from "./global-flow";
import { downloadBlob, mergeToPdf, type MergeEntry } from "./file-tools";
import { ProcessSteps, scopeTextToDestination, mentionedCountries } from "./process-steps";
import { CATEGORY_CHECKLISTS, CATEGORY_DOORS, CATEGORY_META, CATEGORY_QUESTIONS, categoryResults, type CategoryDoor } from "./visa-categories";
import { LEVEL_LABELS, SUBFIELD_TITLES, directoryMatchTier, directoryMatchedSubfields, exactSubfieldsOf, fieldGroup, groupDirectoryByField, groupListingsByField, joinSelection, listingMatchTier, listingMatchedSubfields, listingMatchesFieldSelection, listingMatchesLevel, parseSelection } from "./field-groups";
import {
  eligibilityBadge, eligibilityBadgeClass, hajjEligibility,
  saveEligibilityAnswers, studyEligibility, visitEligibility, workEligibility,
  type EligibilityState,
} from "./eligibility";
import { PopularCountryCards } from "./country-cards";
import { StructuredText } from "./structured-text";
import type { FeedUpdate } from "./opportunity-countries";
import { countryPhoto, REGION_PHOTOS } from "./country-photos";
import { FlagCircle } from "./flag-circle";
import { PhotoImg } from "./photo-img";
import { FilterChips, HomeSearch, type ChipId, type SearchRoute } from "./compare-shift";
import { recordRecentlyViewed } from "./recently-viewed";
import { FeeTransparencyCard, SelfTrackingTimeline } from "./certainty";
import { DeadlineFeeBox, DIRECTORY_UNIVERSITY_FACTS, HAJJ_PAKISTAN_FACTS, UMRAH_OFFICIAL_FACTS, guideDeadlineFee, jobDeadlineFee, studyDeadlineFee } from "./deadline-fee";
import { StepByStepLinks, guideStepLinks, hajjPakistanStepLinks, jobStepLinks, singleLinkStepLinks, studyStepLinks, umrahStepLinks, universityStepLinks, type OrderedStep } from "./step-links";
import { countryStudyPortal } from "./country-study-portals";

// Easy Start — the main entry for a simple applicant.
// One question per screen, very large tap targets, plain words, Listen
// (browser text-to-speech), Back, and "I do not understand" help.
// Guidance only: results link to the official site; the user applies and
// pays there themselves. No success percentage, ever.

export type EasyDoor = "study" | "work" | "visit" | "hajj" | CategoryDoor;

interface Option { id: string; icon: LucideIcon; label: Quad; hint?: Quad; groupLabel?: Quad }
interface Question {
  id: string; q: Quad; help: Quad; options: Option[];
  /* Multi-select (owner order 27 Dec 2026): tick one or many
     fields/courses at a time (CS + IT + Software…), then Continue.
     The answer stores the ticked ids joined with commas. */
  multi?: boolean;
}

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
      help: ["Fully Funded means tuition plus living support (stipend/housing) is stated in the official call. Partially Funded covers only part — the rest is your own money. Tuition-Free / Tuition Covered means tuition is covered but living costs are yours. Scholarship / Discount means some help or a discount — never call it fully funded. Self-Funded means you or your family pays. After you tap one, we ask your field, your exact sub-field and your level (BS/MS/PhD…). Only then your Guide shows universities and study routes of that funding type, field and level in your chosen country — never all fields. No scholarship is guaranteed.",
             "Fully Funded ka matlab hai official call mein tuition ke saath rehne ka support (stipend/housing) bhi likha hai. Partially Funded sirf kuch hissa cover karta hai — baqi apna paisa. Tuition-Free / Tuition Covered ka matlab hai tuition cover hai lekin rehne ka kharcha aap ka. Scholarship / Discount ka matlab hai kuch madad ya discount — use fully funded kabhi na samjhein. Self-Funded ka matlab hai aap ya family pay karegi. Ek dabane ke baad hum aap ki field, exact sub-field aur level (BS/MS/PhD…) poochhenge. Us ke baad hi Guide aap ke choose kiye mulk mein usi funding type, field aur level ki universities aur study routes dikhayega — saari fields kabhi nahi. Kisi scholarship ki guarantee nahi.",
             "Fully Funded کا مطلب ہے سرکاری کال میں ٹیوشن کے ساتھ رہنے کی مدد (وظیفہ/رہائش) بھی لکھی ہے۔ Partially Funded صرف کچھ حصہ پورا کرتا ہے — باقی اپنا پیسہ۔ Tuition-Free کا مطلب ہے ٹیوشن پوری ہے لیکن رہنے کا خرچ آپ کا۔ Scholarship / Discount کا مطلب ہے کچھ مدد یا رعایت — اسے مکمل فنڈڈ کبھی نہ سمجھیں۔ Self-Funded کا مطلب ہے آپ یا خاندان ادا کرے گا۔ ایک دبانے کے بعد ہم آپ کی فیلڈ، درست سب فیلڈ اور لیول (BS/MS/PhD…) پوچھیں گے۔ اس کے بعد ہی گائیڈ آپ کے منتخب ملک میں اسی فنڈنگ قسم، فیلڈ اور لیول کی یونیورسٹیاں اور اسٹڈی راستے دکھائے گا — ساری فیلڈز کبھی نہیں۔ کسی اسکالرشپ کی ضمانت نہیں۔",
             "الممول بالكامل يعني أن الرسوم ودعم المعيشة (راتب/سكن) مذكوران في الإعلان الرسمي. الممول جزئياً يغطي جزءاً فقط — والباقي مالك. بدون رسوم يعني الرسوم مغطاة لكن المعيشة عليك. المنحة/الخصم يعني بعض المساعدة أو خصماً — لا تسمّه ممولاً بالكامل أبداً. التمويل الذاتي يعني أنك أو عائلتك تدفع. بعد الضغط نسأل عن مجالك ومجالك الدقيق ومستواك (BS/MS/PhD…). بعد ذلك فقط يعرض دليلك جامعات ومسارات دراسة من نوع التمويل والمجال والمستوى هذا في بلدك المختار — لا كل المجالات أبداً. لا منحة مضمونة."],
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
    { id: "field", multi: true,
      q: ["What do you want to study? Tick one or many fields", "Aap kya parhna chahte hain? Ek ya zyada fields tick karein", "آپ کیا پڑھنا چاہتے ہیں؟ ایک یا زیادہ فیلڈز ٹک کریں", "ماذا تريد أن تدرس؟ ضع علامة على مجال واحد أو أكثر"],
      help: ["Tick one field or many fields together — for example Computer/IT plus Business. Then tick your exact courses (CS, IT, Software…) and your level (BS, MS, PhD…). Your Guide shows universities for ALL ticked fields together, each card labelled with its field. Fields you did not tick are never shown.",
             "Ek field ya zyada fields ek saath tick karein — maslan Computer/IT ke saath Business bhi. Phir apne exact courses (CS, IT, Software…) aur level (BS, MS, PhD…) tick karein. Guide saari tick ki gayi fields ki universities ek saath dikhayega, har card par us ki field ka label hoga. Jo field tick nahi ki, woh kabhi nahi dikhegi.",
             "ایک فیلڈ یا زیادہ فیلڈز ایک ساتھ ٹک کریں — مثلاً کمپیوٹر/آئی ٹی کے ساتھ کاروبار بھی۔ پھر اپنے درست کورسز (CS، IT، Software…) اور لیول (BS، MS، PhD…) ٹک کریں۔ گائیڈ ساری ٹک کی گئی فیلڈز کی یونیورسٹیاں ایک ساتھ دکھائے گا، ہر کارڈ پر اس کی فیلڈ کا لیبل ہوگا۔ جو فیلڈ ٹک نہیں کی وہ کبھی نہیں دکھے گی۔",
             "ضع علامة على مجال واحد أو مجالات كثيرة معاً — مثل الحاسوب مع الأعمال. ثم ضع علامة على برامجك الدقيقة (CS وIT والبرمجيات…) ومستواك (BS وMS وPhD…). سيعرض دليلك جامعات كل المجالات المختارة معاً، وكل بطاقة موسومة بمجالها. المجالات غير المختارة لا تظهر أبداً."],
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
  ],
  work: [
    { id: "trade", multi: true,
      q: ["What work can you do? Tick one or many", "Aap kya kaam kar sakte hain? Ek ya zyada tick karein", "آپ کیا کام کر سکتے ہیں؟ ایک یا زیادہ ٹک کریں", "ما العمل الذي تستطيع القيام به؟ ضع علامة على واحد أو أكثر"],
      help: ["Tick one kind of work or many together — for example Electrician/Plumber work plus Driver. Then tick your exact work. We show safe, legal job channels for ALL ticked work together, each labelled. Never pay anyone for a job.",
             "Ek kaam ya zyada kaam ek saath tick karein — maslan Electrician/Plumber ke saath Driver bhi. Phir apna exact kaam tick karein. Hum saaray tick kiye kaamon ke safe, legal job channels ek saath dikhayenge, har ek par label hoga. Job ke liye kisi ko paisay kabhi na dein.",
             "ایک کام یا زیادہ کام ایک ساتھ ٹک کریں — مثلاً الیکٹریشن/پلمبر کے ساتھ ڈرائیور بھی۔ پھر اپنا درست کام ٹک کریں۔ ہم سارے ٹک کیے کاموں کے محفوظ، قانونی جاب چینلز ایک ساتھ دکھائیں گے، ہر ایک پر لیبل ہوگا۔ نوکری کے لیے کسی کو پیسے کبھی نہ دیں۔",
             "ضع علامة على نوع عمل واحد أو أنواع كثيرة معاً — مثل الكهربائي/السباك مع السائق. ثم ضع علامة على عملك الدقيق. نعرض قنوات وظائف آمنة وقانونية لكل الأعمال المختارة معاً، وكل واحدة موسومة. لا تدفع لأحد مقابل وظيفة أبداً."],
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
   only then moves forward. Urdu script gets its own easy label
   (labelUr, 25 Dec 2026) so Urdu mode never falls back to English
   for the main question/options; degree codes (BDS, MBBS…) stay. */
interface SubOption { id: string; label: string; labelUr: string; hint?: string; hintUr?: string }
const STUDY_SUBFIELDS: Record<string, SubOption[]> = {
  medical: [
    { id: "dentist", label: "Dentist (BDS / DDS)", labelUr: "دانتوں کا ڈاکٹر (BDS / DDS)", hint: "Teeth doctor", hintUr: "دانتوں کا ڈاکٹر" },
    { id: "doctor", label: "Doctor (MBBS / MD)", labelUr: "ڈاکٹر (MBBS / MD)" },
    { id: "nurse", label: "Nursing & Midwifery", labelUr: "نرسنگ اور مڈوائفری" },
    { id: "pharmacy", label: "Pharmacy (PharmD)", labelUr: "فارمیسی (PharmD)" },
    { id: "physio", label: "Physiotherapy & Rehabilitation", labelUr: "فزیوتھراپی اور بحالی" },
    { id: "lab", label: "Medical Laboratory / Radiology", labelUr: "طبی لیبارٹری / ریڈیالوجی" },
    { id: "publichealth", label: "Public Health & Epidemiology", labelUr: "عوامی صحت اور وبائیات" },
    { id: "vet", label: "Veterinary Medicine (DVM)", labelUr: "جانوروں کی طب (DVM)" },
    { id: "other-medical", label: "Other medical field", labelUr: "دوسری طبی فیلڈ" },
  ],
  computer: [
    { id: "cs", label: "Computer Science (CS)", labelUr: "کمپیوٹر سائنس (CS)" },
    { id: "software", label: "Software Engineering", labelUr: "سافٹ ویئر انجینئرنگ" },
    { id: "ai", label: "Artificial Intelligence (AI)", labelUr: "مصنوعی ذہانت (AI)" },
    { id: "data", label: "Data Science", labelUr: "ڈیٹا سائنس" },
    { id: "cyber", label: "Cyber Security", labelUr: "سائبر سیکیورٹی" },
    { id: "itnetworks", label: "IT / Networks / Information Systems", labelUr: "آئی ٹی / نیٹ ورک / انفارمیشن سسٹمز" },
    { id: "other-computer", label: "Other computer field", labelUr: "دوسری کمپیوٹر فیلڈ" },
  ],
  engineering: [
    { id: "civil", label: "Civil Engineering", labelUr: "سول انجینئرنگ" },
    { id: "electrical", label: "Electrical Engineering", labelUr: "الیکٹریکل انجینئرنگ" },
    { id: "mechanical", label: "Mechanical Engineering", labelUr: "مکینیکل انجینئرنگ" },
    { id: "chemical", label: "Chemical Engineering", labelUr: "کیمیکل انجینئرنگ" },
    { id: "computer-eng", label: "Computer Engineering", labelUr: "کمپیوٹر انجینئرنگ" },
    { id: "other-engineering", label: "Other engineering field", labelUr: "دوسری انجینئرنگ فیلڈ" },
  ],
  business: [
    { id: "management", label: "Management / MBA", labelUr: "مینجمنٹ / MBA" },
    { id: "accounting", label: "Accounting", labelUr: "اکاؤنٹنگ" },
    { id: "finance", label: "Finance / Islamic Finance", labelUr: "فنانس / اسلامی فنانس" },
    { id: "marketing", label: "Marketing", labelUr: "مارکیٹنگ" },
    { id: "economics", label: "Economics", labelUr: "معاشیات" },
    { id: "other-business", label: "Other business field", labelUr: "دوسری کاروباری فیلڈ" },
  ],
  arts: [
    { id: "education", label: "Education / Teacher Training", labelUr: "تعلیم / اساتذہ کی تربیت" },
    { id: "psychology", label: "Psychology", labelUr: "نفسیات" },
    { id: "media", label: "Journalism & Media", labelUr: "صحافت اور میڈیا" },
    { id: "social", label: "Social Sciences / Public Policy", labelUr: "سماجی سائنسز / عوامی پالیسی" },
    { id: "other-arts", label: "Other subject", labelUr: "دوسرا مضمون" },
  ],
  law: [
    { id: "llb", label: "Law (LLB)", labelUr: "قانون (LLB)" },
    { id: "international-law", label: "International Law (LLM)", labelUr: "بین الاقوامی قانون (LLM)" },
    { id: "business-law", label: "Business / Corporate Law", labelUr: "کاروباری / کمپنی قانون" },
    { id: "other-law", label: "Other law field", labelUr: "دوسری قانونی فیلڈ" },
  ],
  science: [
    { id: "physics", label: "Physics", labelUr: "فزکس" },
    { id: "chemistry", label: "Chemistry", labelUr: "کیمسٹری" },
    { id: "biology", label: "Biological Sciences", labelUr: "حیاتیاتی سائنسز" },
    { id: "maths", label: "Mathematics / Statistics", labelUr: "ریاضی / شماریات" },
    { id: "environment", label: "Environmental Science", labelUr: "ماحولیاتی سائنس" },
    { id: "other-science", label: "Other science field", labelUr: "دوسری سائنس فیلڈ" },
  ],
  agriculture: [
    { id: "agriculture-general", label: "Agriculture", labelUr: "زراعت" },
    { id: "crop", label: "Crop / Plant Science", labelUr: "فصل / پودوں کی سائنس" },
    { id: "animal", label: "Animal Science", labelUr: "جانوروں کی سائنس" },
    { id: "food", label: "Food Science & Technology", labelUr: "خوراک سائنس اور ٹیکنالوجی" },
    { id: "other-agriculture", label: "Other agriculture field", labelUr: "دوسری زرعی فیلڈ" },
  ],
  design: [
    { id: "architecture", label: "Architecture", labelUr: "فن تعمیر" },
    { id: "urban", label: "Urban Planning", labelUr: "شہری منصوبہ بندی" },
    { id: "graphic", label: "Graphic / Product Design", labelUr: "گرافک / پروڈکٹ ڈیزائن" },
    { id: "other-design", label: "Other design field", labelUr: "دوسری ڈیزائن فیلڈ" },
  ],
  hospitality: [
    { id: "hotel", label: "Hotel Management", labelUr: "ہوٹل مینجمنٹ" },
    { id: "tourism", label: "Tourism Management", labelUr: "سیاحت مینجمنٹ" },
    { id: "culinary", label: "Culinary Arts (Chef)", labelUr: "کھانا پکانا (شیف)" },
    { id: "other-hospitality", label: "Other hospitality field", labelUr: "دوسری مہمان نوازی فیلڈ" },
  ],
};
const WORK_SUBFIELDS: Record<string, SubOption[]> = {
  construction: [
    { id: "mason", label: "Mason (mistri)", labelUr: "راج مستری" },
    { id: "steel-fixer", label: "Steel Fixer", labelUr: "اسٹیل فکسر" },
    { id: "scaffolder", label: "Scaffolder", labelUr: "مچان باندھنے والا" },
    { id: "painter", label: "Painter", labelUr: "پینٹر" },
    { id: "labour", label: "Construction Worker / Helper", labelUr: "تعمیراتی مزدور / مددگار" },
    { id: "cleaner", label: "Cleaner", labelUr: "صفائی والا" },
    { id: "agriculture", label: "Agriculture Worker", labelUr: "زرعی مزدور" },
  ],
  skilled: [
    { id: "electrician", label: "Electrician", labelUr: "الیکٹریشن" },
    { id: "plumber", label: "Plumber", labelUr: "پلمبر" },
    { id: "welder", label: "Welder", labelUr: "ویلڈر" },
    { id: "mechanic", label: "Mechanic", labelUr: "مکینک" },
    { id: "technician", label: "Technician", labelUr: "ٹیکنیشن" },
    { id: "hvac", label: "AC / HVAC Technician", labelUr: "اے سی / HVAC ٹیکنیشن" },
  ],
  medical: [
    { id: "nurse", label: "Nurse", labelUr: "نرس" },
    { id: "doctor", label: "Doctor", labelUr: "ڈاکٹر" },
    { id: "dentist", label: "Dentist", labelUr: "دانتوں کا ڈاکٹر" },
    { id: "lab-tech", label: "Medical Laboratory Technician", labelUr: "طبی لیبارٹری ٹیکنیشن" },
    { id: "pharmacist", label: "Pharmacist", labelUr: "فارماسسٹ" },
    { id: "care", label: "Care Worker", labelUr: "دیکھ بھال والا" },
  ],
  it: [
    { id: "software", label: "Software / IT", labelUr: "سافٹ ویئر / آئی ٹی" },
    { id: "engineer", label: "Engineer", labelUr: "انجینئر" },
    { id: "data-ai", label: "Data / AI", labelUr: "ڈیٹا / اے آئی" },
    { id: "technician", label: "Technician", labelUr: "ٹیکنیشن" },
  ],
  chef: [
    { id: "chef", label: "Chef / Cook", labelUr: "شیف / باورچی" },
    { id: "waiter", label: "Waiter / Service", labelUr: "ویٹر / سروس" },
    { id: "housekeeping", label: "Housekeeping", labelUr: "ہاؤس کیپنگ" },
    { id: "hotel-desk", label: "Hotel Front Desk", labelUr: "ہوٹل فرنٹ ڈیسک" },
  ],
  driver: [
    { id: "car-driver", label: "Car Driver", labelUr: "کار ڈرائیور" },
    { id: "truck-driver", label: "Truck Driver", labelUr: "ٹرک ڈرائیور" },
    { id: "bus-driver", label: "Bus Driver", labelUr: "بس ڈرائیور" },
    { id: "delivery", label: "Delivery Rider / Driver", labelUr: "ڈیلیوری رائیڈر / ڈرائیور" },
  ],
  other: [
    { id: "sales", label: "Sales / Shop Work", labelUr: "سیلز / دکان کا کام" },
    { id: "office", label: "Office / Admin", labelUr: "دفتر / ایڈمن" },
    { id: "security", label: "Security Guard", labelUr: "سیکیورٹی گارڈ" },
    { id: "tailor", label: "Tailor", labelUr: "درزی" },
    { id: "beauty", label: "Barber / Beauty Work", labelUr: "حجام / بیوٹی کا کام" },
    { id: "other-work", label: "Other work", labelUr: "دوسرا کام" },
  ],
};

/** Exact-course options for EVERY ticked broad field together
 *  (27 Dec 2026 multi-field): grouped under their field heading,
 *  so CS + IT + Software (all Computer) or CS + MBA (Computer +
 *  Business) can be ticked on one page. Duplicate work ids across
 *  families (Technician…) appear once. */
function subOptionsFor(door: EasyDoor, parentIds: string[]): Option[] {
  const seen = new Set<string>();
  const out: Option[] = [];
  for (const parent of parentIds) {
    const subs = door === "study" ? STUDY_SUBFIELDS[parent] : WORK_SUBFIELDS[parent];
    if (!subs) continue;
    const parentOpt = QUESTIONS[door].find((q) => q.id === (door === "study" ? "field" : "trade"))
      ?.options.find((o) => o.id === parent);
    for (const o of subs) {
      if (seen.has(o.id)) continue;
      seen.add(o.id);
      out.push({
        id: o.id,
        icon: door === "study" ? GraduationCap : Briefcase,
        label: [o.label, o.label, o.labelUr, o.label] as Quad,
        hint: o.hint ? [o.hint, o.hint, o.hintUr ?? o.hint, o.hint] as Quad : undefined,
        groupLabel: parentIds.length > 1 ? parentOpt?.label : undefined,
      });
    }
  }
  return out;
}

/** Plain label for one ticked exact course / work id, any field. */
function subLabelFor(door: EasyDoor, id: string, lang: Lang): string {
  const table = door === "study" ? STUDY_SUBFIELDS : WORK_SUBFIELDS;
  for (const subs of Object.values(table)) {
    const hit = subs.find((o) => o.id === id);
    if (hit) return lang === "ur" ? hit.labelUr : hit.label;
  }
  return SUBFIELD_TITLES[id] ?? id;
}

/** The exact sub-field question for the broad field(s) already
 *  ticked, or null when none ticked yet / door has none. */
function subQuestionFor(door: EasyDoor, answers: Record<string, string>): Question | null {
  const parentId = door === "study" ? "field" : door === "work" ? "trade" : "";
  if (!parentId) return null;
  const parents = parseSelection(answers[parentId]).filter((id) => id !== "all");
  const options = subOptionsFor(door, parents);
  if (!options.length) return null;
  const parentOpts = parents
    .map((id) => QUESTIONS[door].find((q) => q.id === parentId)?.options.find((o) => o.id === id))
    .filter((o): o is Option => !!o);
  const parentLabel = parentOpts.map((o) => o.label[0]).join(" + ") || parents.join(" + ");
  const parentLabelUr = parentOpts.map((o) => o.label[2]).join(" + ") || parentLabel;
  return {
    id: door === "study" ? "subfield" : "subtrade",
    multi: true,
    q: door === "study"
      ? [`${parentLabel} — tick your exact courses (one or many)`, `${parentLabel} — apne exact courses tick karein (ek ya zyada)`, `${parentLabelUr} — اپنے درست کورسز ٹک کریں (ایک یا زیادہ)`, `${parentLabel} — ضع علامة على برامجك الدقيقة (واحد أو أكثر)`]
      : [`${parentLabel} — tick your exact work (one or many)`, `${parentLabel} — apna exact kaam tick karein (ek ya zyada)`, `${parentLabelUr} — اپنا درست کام ٹک کریں (ایک یا زیادہ)`, `${parentLabel} — ضع علامة على عملك الدقيق (واحد أو أكثر)`],
    help: door === "study"
      ? ["Tick one exact course or many together — for example Computer Science + IT + Software Engineering. Universities for ALL ticked courses show together in your Guide, each card labelled with its course; exact-course options first, then related courses in the same field, labelled related. A broad field name alone is never proof of the exact course.",
           "Ek exact course ya zyada ek saath tick karein — maslan Computer Science + IT + Software Engineering. Guide mein saaray tick kiye courses ki universities ek saath dikhengi, har card par us ke course ka label hoga; exact course walay pehle, phir usi field ke related courses, related label ke saath. Sirf broad field ka naam exact course ka saboot nahi hota.",
           "ایک درست کورس یا زیادہ ایک ساتھ ٹک کریں — مثلاً کمپیوٹر سائنس + آئی ٹی + سافٹ ویئر انجینئرنگ۔ گائیڈ میں سارے ٹک کیے کورسز کی یونیورسٹیاں ایک ساتھ دکھیں گی، ہر کارڈ پر اس کے کورس کا لیبل ہوگا؛ درست کورس والے پہلے، پھر اسی فیلڈ کے متعلقہ کورسز، متعلقہ لیبل کے ساتھ۔ صرف بڑی فیلڈ کا نام درست کورس کا ثبوت نہیں ہوتا۔",
           "ضع علامة على برنامج دقيق واحد أو برامج كثيرة معاً — مثل علوم الحاسوب + تقنية المعلومات + هندسة البرمجيات. ستظهر جامعات كل البرامج المختارة معاً في دليلك، وكل بطاقة موسومة ببرنامجها؛ خيارات البرنامج الدقيق أولاً، ثم البرامج المرتبطة في المجال نفسه موسومة بأنها مرتبطة. اسم المجال الواسع وحده ليس دليلاً على البرنامج الدقيق أبداً."]
      : ["Tick one exact work or many together — for example Electrician + Plumber. Job channels for ALL ticked work show together, each labelled; exact-work jobs first, then related jobs in the same field, labelled Related same-field. A related job is never proof your exact work is offered; check the exact job advert on the official list. Never pay anyone for a job.",
           "Ek exact kaam ya zyada ek saath tick karein — maslan Electrician + Plumber. Saaray tick kiye kaamon ke job channels ek saath dikhenge, har ek par label hoga; exact kaam wali jobs pehle, phir usi field ki related jobs, Related same-field label ke saath. Related job saboot nahi ke exact kaam wahan hai; official list par exact job advert check karein. Job ke paisay kabhi na dein.",
           "ایک درست کام یا زیادہ ایک ساتھ ٹک کریں — مثلاً الیکٹریشن + پلمبر۔ سارے ٹک کیے کاموں کے جاب چینلز ایک ساتھ دکھیں گے، ہر ایک پر لیبل ہوگا؛ درست کام والی نوکریاں پہلے، پھر اسی فیلڈ کی متعلقہ نوکریاں۔ متعلقہ نوکری ثبوت نہیں کہ درست کام وہاں ہے؛ سرکاری فہرست پر درست نوکری اشتہار چیک کریں۔ نوکری کے پیسے کبھی نہ دیں۔",
           "ضع علامة على عمل دقيق واحد أو أعمال كثيرة معاً — مثل كهربائي + سباك. ستظهر قنوات وظائف كل الأعمال المختارة معاً، وكل واحدة موسومة؛ وظائف العمل الدقيق أولاً، ثم الوظائف المرتبطة في المجال نفسه موسومة بأنها مرتبطة. الوظيفة المرتبطة ليست دليلاً على أن عملك الدقيق متوفر؛ تحقق من إعلان الوظيفة الدقيق في القائمة الرسمية. لا تدفع لأحد مقابل وظيفة أبداً."],
    options,
  };
}

/* Country sets for eligibility questions (owner complaint 1 Jan
   2027: "har field ka lia same eligibility rakhi ha… har country
   ka same to nhi hota"). Questions must follow the DESTINATION
   country + category + field, and the HOME country: Germany Study
   asks blocked account/German, Canada Study GIC/funds, UK Work
   sponsor/salary, Saudi Visit host/sponsor, Hajj quota/operator —
   and a question that belongs to another route (Wafid/GAMCA
   medical for a UK job, HAT for Germany, GRE for Canada) is not
   asked at all. Unknown destination ("any") keeps the general
   set. Nothing invented: figures only where our verified
   catalogue states them, otherwise "check official". */
const GULF_DESTINATIONS = ["Saudi Arabia", "United Arab Emirates", "Qatar", "Kuwait", "Oman", "Bahrain"];
const SCHENGEN_DESTINATIONS = [
  "Germany", "France", "Italy", "Spain", "Netherlands", "Belgium", "Austria",
  "Switzerland", "Sweden", "Norway", "Denmark", "Finland", "Poland", "Czechia",
  "Greece", "Portugal", "Hungary", "Croatia", "Romania", "Bulgaria", "Slovakia",
  "Slovenia", "Lithuania", "Latvia", "Estonia", "Malta", "Luxembourg",
  "Iceland", "Liechtenstein",
];
const EU_DESTINATIONS = SCHENGEN_DESTINATIONS.filter(
  (c) => !["Switzerland", "Norway", "Iceland", "Liechtenstein"].includes(c),
);
const ENGLISH_DESTINATIONS = [
  "United Kingdom", "United States", "Canada", "Australia", "Ireland", "New Zealand",
];
const destIs = (destination: string, names: string[]): boolean =>
  names.some((n) => destination === n || destination.includes(n));

/** Full question list for a door, with the sub-field page inserted
 *  right after the broad field/trade page once it is chosen.
 *  Eligibility questions follow destination + home country. */
export function questionsFor(
  door: EasyDoor, answers: Record<string, string>, nationality = "",
  destination = "", residence = "",
): Question[] {
  const base = QUESTIONS[door];
  const sub = subQuestionFor(door, answers);
  const parentId = door === "study" ? "field" : "trade";
  const idx = base.findIndex((q) => q.id === parentId);
  const withSub = sub ? [...base.slice(0, idx + 1), sub, ...base.slice(idx + 1)] : base;
  const dest = destination && destination !== "any" ? destination : "";
  const countryQs = countryEligibilityQuestions(door, dest, answers, nationality, residence);
  if (door !== "study") {
    /* Protector is a Pakistan-only step: asked only of Pakistani
       users, never of anyone else (25 Dec 2026). Wafid/GAMCA
       medical belongs to Gulf work only — a UK/Germany/Korea job
       is never asked it (1 Jan 2027). */
    const gulfWork = !dest || destIs(dest, GULF_DESTINATIONS) || answers.region === "gulf";
    const extra = (DOOR_ELIGIBILITY_QUESTIONS[door] ?? [])
      .filter((q) => q.id !== "jobProtector" || nationality === "Pakistan")
      .filter((q) => q.id !== "jobMedical" || gulfWork);
    return [...withSub, ...extra, ...countryQs];
  }
  /* Eligibility check (owner order 24 Dec 2026): after level, ask what
     the person actually has — qualification, subjects + marks or GPA,
     IELTS done/band, IELTS or non-IELTS preference. Required-tests
     check (25 Dec 2026): then ask which required tests they have
     taken, with scores — HAT/USAT only for Pakistani users, their
     own national test for everyone else, GRE/GMAT/SAT and other
     language tests globally. Only questions that apply to their
     answers/nationality are asked, one per page. */
  const qual = answers.qual ?? "";
  const elig = ELIGIBILITY_QUESTIONS.filter((q) => {
    if (q.id === "fscSubjects") return qual === "fsc" || answers.level === "bachelor";
    if (q.id === "marks") return qual === "matric" || qual === "fsc";
    if (q.id === "gpa") return qual === "bs" || qual === "ms" || qual === "phd";
    if (q.id === "ieltsBand") return answers.ieltsDone === "yes";
    /* UI/UX check 25 Dec 2026: only ask what applies. Someone who
       already has IELTS is not asked IELTS-or-not again; GRE is a
       Master/PhD test; GMAT/SAT only for Business or Bachelor. */
    if (q.id === "ieltsPref") return answers.ieltsDone !== "yes";
    /* Destination decides which tests are even asked (1 Jan 2027):
       GRE/GMAT/SAT belong to USA routes in our catalogue — a
       Canada/Germany/UK applicant is not asked them. HAT/USAT is
       Pakistan-home AND only for destinations with HEC routes
       (China CSC, Hungary Stipendium, USA corridor/Fulbright) —
       a Pakistani going to Germany is not asked HAT. The sending-
       partner national test likewise only for China/Hungary.
       The generic "other language test" is replaced by the exact
       destination language question below (German for Germany,
       HSK for China…), and dropped for English destinations. */
    const usaRoute = !dest || dest === "United States";
    if (q.id === "greTest") return usaRoute && (answers.level === "master" || answers.level === "phd" || answers.level === "all");
    if (q.id === "gmatSat") return usaRoute && (parseSelection(answers.field).includes("business") || parseSelection(answers.field).includes("all") || answers.level === "bachelor" || answers.level === "all");
    const hecRoute = !dest || destIs(dest, ["China", "Hungary", "United States"]);
    if (q.id === "hatUsat") return nationality === "Pakistan" && hecRoute;
    if (q.id === "hatUsatScore") return nationality === "Pakistan" && hecRoute && (answers.hatUsat === "hat" || answers.hatUsat === "usat");
    if (q.id === "nationalTest") return nationality !== "Pakistan" && (!dest || destIs(dest, ["China", "Hungary"]));
    if (q.id === "greScore") return usaRoute && answers.greTest === "yes";
    if (q.id === "otherLanguageTest") return !dest;
    return true;
  }).map((question) => {
    /* MUST vs OPTIONAL on the test questions themselves: HAT/USAT
       is must on HEC routes; GRE/GMAT/SAT are optional for many
       programmes (must only where the exact route states it, for
       example Fulbright GRE) — not having them does not by
       itself make you ineligible. */
    if (question.id === "hatUsat" || question.id === "hatUsatScore") {
      return { ...question, q: [
        `MUST (required on HEC routes) — ${question.q[0]}`,
        `LAZMI (HEC routes par) — ${question.q[1]}`,
        `لازم (HEC راستوں پر) — ${question.q[2]}`,
        question.q[3],
      ] as Quad };
    }
    if (question.id === "greTest" || question.id === "gmatSat" || question.id === "otherLanguageTest") {
      return { ...question, q: [
        `OPTIONAL for many programmes — ${question.q[0]} (must only where your exact route states it; not having it does not by itself make you ineligible)`,
        `OPTIONAL bohat se programmes ke liye — ${question.q[1]} (lazmi sirf jahan exact route likha ho; na honay se khud eligible khatam nahi hota)`,
        `اختیاری بہت سے پروگرامز کے لیے — ${question.q[2]} (لازم صرف جہاں درست راستہ لکھا ہو؛ نہ ہونے سے خود اہلیت ختم نہیں ہوتی)`,
        question.q[3],
      ] as Quad };
    }
    return question;
  });
  return [...withSub, ...elig, ...countryQs];
}


/* Per-category eligibility questions (owner order 24 Dec 2026): every
   category asks what its requirements need — Job: qualification +
   language + offer; Visit: funds, travel history, ties; Business:
   role + company; Family: sponsor income + proof; Medical: treatment
   + funds; Transit: destination visa + passport validity; Hajj/Umrah:
   health + group. One easy question at a time; answers drive the
   suitability notes on the Guide. No invented requirements. */
/* dq: en / Roman Urdu / Urdu script (25 Dec 2026 — Urdu mode must
   not fall back to English for the main question or options). */
const dq = (id: string, en: string, ur: string, urScript: string, opts: [string, string, string, string][]): Question => ({
  id, q: [en, ur, urScript, en],
  help: ["Honest answer only — routes that clearly do not fit are hidden; the rest are matched to your answers. Where exact criteria are not in our catalogue, check the official page — it is always final.",
         "Sachha jawab dein — jo routes saaf fit nahi, woh chhupa diye jayenge; baqi aap ke jawabon se match honge. Jahan exact criteria catalogue mein nahi, official page check karein — wohi final hai.",
         "صرف سچا جواب دیں — جو راستے صاف موزوں نہیں، وہ چھپا دیے جائیں گے؛ باقی آپ کے جوابوں سے ملائے جائیں گے۔ جہاں درست معیار ہمارے کیٹلاگ میں نہیں، سرکاری صفحہ چیک کریں — وہی حتمی ہے۔",
         "Honest answer only — routes that clearly do not fit are hidden; the rest are matched to your answers. Where exact criteria are not in our catalogue, check the official page — it is always final."],
  options: opts.map(([oid, oen, our, ourScript]) => ({ id: oid, icon: CheckCircle2, label: [oen, our, ourScript, oen] as Quad })),
});
const DOOR_ELIGIBILITY_QUESTIONS: Partial<Record<EasyDoor, Question[]>> = {
  work: [
    dq("jobQual", "Eligibility check — your qualification?", "Eligibility check — aap ki qualification?", "اہلیت چیک — آپ کی تعلیم؟", [
      ["degree", "Bachelor / Master degree", "Bachelor / Master degree", "بیچلر / ماسٹر ڈگری"],
      ["diploma", "Diploma / skill certificate", "Diploma / skill certificate", "ڈپلوما / ہنر سرٹیفکیٹ"],
      ["fsc", "Higher secondary (FSc / Intermediate / A-Level / equivalent)", "Higher secondary (FSc / Intermediate / A-Level / equivalent)", "ہائر سیکنڈری (ایف ایس سی / انٹرمیڈیٹ / اے لیول / برابر)"],
      ["matric", "Matric or below", "Matric ya us se kam", "میٹرک یا اس سے کم"]]),
    dq("jobLanguage", "Your English / language level?", "Aap ki English / zaban ki level?", "آپ کی انگریزی / زبان کی سطح؟", [
      ["good", "Good English (can interview)", "Achhi English (interview de sakta hoon)", "اچھی انگریزی (انٹرویو دے سکتا ہوں)"],
      ["basic", "Basic English", "Basic English", "بنیادی انگریزی"],
      ["none", "No English yet", "Abhi English nahi", "ابھی انگریزی نہیں"]]),
    dq("jobOffer", "Do you have a job offer / employer?", "Kya aap ke paas job offer / employer hai?", "کیا آپ کے پاس نوکری کی پیشکش / آجر ہے؟", [
      ["offer", "Yes — offer / employer ready", "Haan — offer / employer tayyar hai", "ہاں — پیشکش / آجر تیار ہے"],
      ["searching", "Searching — no offer yet", "Dhoondh raha hoon — abhi offer nahi", "تلاش کر رہا ہوں — ابھی پیشکش نہیں"],
      ["none", "No offer, just exploring", "Offer nahi, sirf dekh raha hoon", "پیشکش نہیں، صرف دیکھ رہا ہوں"]]),
    dq("jobMedical", "Required tests check — have you done your medical test (for Gulf: Wafid/GAMCA medical)?", "Required tests check — kya aap ne medical test karwaya hai (Gulf ke liye: Wafid/GAMCA medical)?", "لازمی ٹیسٹ چیک — کیا آپ نے طبی ٹیسٹ کروایا ہے (گلف کے لیے: Wafid/GAMCA میڈیکل)؟", [
      ["done", "Yes — medical done / fit", "Haan — medical ho gaya / fit", "ہاں — میڈیکل ہو گیا / فٹ"],
      ["not-yet", "Not yet", "Abhi nahi", "ابھی نہیں"],
      ["not-sure", "Not sure if needed", "Pata nahi chahiye ya nahi", "پتا نہیں چاہیے یا نہیں"]]),
    dq("jobSkillTest", "Have you passed a trade / skills / driving test or licence for your work?", "Kya aap ne apnay kaam ka trade / skills / driving test ya licence pass kiya hai?", "کیا آپ نے اپنے کام کا ٹریڈ / اسکلز / ڈرائیونگ ٹیسٹ یا لائسنس پاس کیا ہے؟", [
      ["yes", "Yes — passed / licence ready", "Haan — pass / licence tayyar hai", "ہاں — پاس / لائسنس تیار ہے"],
      ["planned", "I will take it soon", "Jald dunga/dungi", "جلد دوں گا/گی"],
      ["no", "Not yet", "Abhi nahi", "ابھی نہیں"]]),
    dq("jobProtector", "Protector registration done? [Pakistan only — after visa + contract]", "Protector registration ho gayi? [Sirf Pakistan — visa + contract ke baad]", "پروٹیکٹر رجسٹریشن ہو گئی؟ [صرف پاکستان — ویزا + معاہدے کے بعد]", [
      ["done", "Yes — Protector done", "Haan — Protector ho gaya", "ہاں — پروٹیکٹر ہو گیا"],
      ["not-yet", "Not yet (normal before visa)", "Abhi nahi (visa se pehle normal hai)", "ابھی نہیں (ویزا سے پہلے معمول ہے)"]]),
  ],
  visit: [
    dq("visitFunds", "Eligibility check — your funds / bank statement?", "Eligibility check — aap ke funds / bank statement?", "اہلیت چیک — آپ کے فنڈز / بینک اسٹیٹمنٹ؟", [
      ["strong", "Strong — can show full trip cost", "Mazboot — poora trip kharcha dikha sakta hoon", "مضبوط — پورا سفری خرچہ دکھا سکتا ہوں"],
      ["some", "Some savings", "Kuch savings hain", "کچھ بچت ہے"],
      ["low", "Low / no bank statement yet", "Kam / abhi bank statement nahi", "کم / ابھی بینک اسٹیٹمنٹ نہیں"]]),
    dq("travelHistory", "Your travel history?", "Aap ki travel history?", "آپ کی سفری تاریخ؟", [
      ["travelled", "Travelled abroad before", "Pehle bahir safar kiya hai", "پہلے باہر سفر کیا ہے"],
      ["never", "Never travelled abroad", "Kabhi bahir safar nahi kiya", "کبھی باہر سفر نہیں کیا"],
      ["refusal", "Visa refused before", "Pehle visa refuse hua hai", "پہلے ویزا مسترد ہوا ہے"]]),
    dq("ties", "Your ties at home (job / business / study)?", "Ghar par aap ke ties (job / business / study)?", "گھر پر آپ کے تعلقات (نوکری / کاروبار / پڑھائی)؟", [
      ["job", "Job / business — can show proof", "Job / business — saboot dikha sakta hoon", "نوکری / کاروبار — ثبوت دکھا سکتا ہوں"],
      ["student", "Student — enrolled", "Student — enrolled hoon", "طالب علم — داخلہ ہے"],
      ["family", "Family at home", "Family ghar par hai", "خاندان گھر پر ہے"],
      ["none", "No strong ties yet", "Abhi mazboot ties nahi", "ابھی مضبوط تعلق نہیں"]]),
  ],
  business: [
    dq("bizRole", "Eligibility check — your role?", "Eligibility check — aap ka role?", "اہلیت چیک — آپ کا کردار؟", [
      ["owner", "Business owner / director", "Business owner / director", "کاروبار کا مالک / ڈائریکٹر"],
      ["employee", "Employee sent by company", "Company ka bheja employee", "کمپنی کا بھیجا ملازم"],
      ["freelancer", "Freelancer / self-employed", "Freelancer / self-employed", "فری لانسر / خود روزگار"]]),
    dq("bizCompany", "Is your company registered?", "Kya aap ki company registered hai?", "کیا آپ کی کمپنی رجسٹرڈ ہے؟", [
      ["registered", "Yes — registered, documents ready", "Haan — registered, documents tayyar", "ہاں — رجسٹرڈ، دستاویزات تیار"],
      ["not", "Not registered yet", "Abhi registered nahi", "ابھی رجسٹرڈ نہیں"]]),
  ],
  family: [
    dq("sponsorIncome", "Eligibility check — sponsor income abroad?", "Eligibility check — bahir sponsor ki income?", "اہلیت چیک — باہر اسپانسر کی آمدنی؟", [
      ["meets", "Sponsor earns enough (can show proof)", "Sponsor ki income kafi hai (saboot dikha sakta hai)", "اسپانسر کی آمدنی کافی ہے (ثبوت دکھا سکتا ہے)"],
      ["unsure", "Not sure", "Pata nahi", "پتا نہیں"],
      ["low", "Income is low", "Income kam hai", "آمدنی کم ہے"]]),
    dq("relationProof", "Relationship documents ready (marriage / birth certificate)?", "Rishtay ke documents tayyar hain (marriage / birth certificate)?", "رشتے کی دستاویزات تیار ہیں (نکاح / پیدائش سرٹیفکیٹ)؟", [
      ["ready", "Yes — ready", "Haan — tayyar hain", "ہاں — تیار ہیں"],
      ["not", "Not yet", "Abhi nahi", "ابھی نہیں"]]),
  ],
  medical: [
    dq("treatment", "Eligibility check — what treatment?", "Eligibility check — konsa ilaaj?", "اہلیت چیک — کونسا علاج؟", [
      ["surgery", "Surgery / operation", "Surgery / operation", "سرجری / آپریشن"],
      ["checkup", "Checkup / second opinion", "Checkup / second opinion", "چیک اپ / دوسری رائے"],
      ["long", "Long treatment (weeks/months)", "Lamba ilaaj (haftay/mahinay)", "لمبا علاج (ہفتے/مہینے)"]]),
    dq("medFunds", "Treatment + travel funds ready?", "Ilaaj + safar ke funds tayyar hain?", "علاج + سفر کے فنڈز تیار ہیں؟", [
      ["ready", "Yes — funds / insurance ready", "Haan — funds / insurance tayyar", "ہاں — فنڈز / انشورنس تیار"],
      ["partial", "Partially ready", "Kuch tayyar hain", "کچھ تیار ہیں"],
      ["no", "Not ready yet", "Abhi tayyar nahi", "ابھی تیار نہیں"]]),
  ],
  transit: [
    dq("destVisa", "Eligibility check — destination country visa?", "Eligibility check — manzil mulk ka visa?", "اہلیت چیک — منزل ملک کا ویزا؟", [
      ["have", "Yes — destination visa ready", "Haan — manzil ka visa tayyar hai", "ہاں — منزل کا ویزا تیار ہے"],
      ["not-needed", "Not needed for destination", "Manzil ke liye zaroorat nahi", "منزل کے لیے ضرورت نہیں"],
      ["not-yet", "Not yet", "Abhi nahi", "ابھی نہیں"]]),
    dq("passportValidity", "Passport validity?", "Passport ki validity?", "پاسپورٹ کی مدت؟", [
      ["6plus", "6+ months valid", "6+ mahinay valid", "6+ مہینے کارآمد"],
      ["less", "Less than 6 months", "6 mahinay se kam", "6 مہینے سے کم"]]),
  ],
  hajj: [
    dq("hajjHealth", "Eligibility check — age / health basics?", "Eligibility check — umar / sehat ki bunyad?", "اہلیت چیک — عمر / صحت کی بنیاد؟", [
      ["fit", "Fit to travel and walk", "Safar aur chalne ke liye fit hoon", "سفر اور چلنے کے لیے ٹھیک ہوں"],
      ["support", "Need wheelchair / support", "Wheelchair / support chahiye", "وہیل چیئر / مدد چاہیے"],
      ["medical", "Medical condition — doctor advice needed", "Medical masla hai — doctor ki salah chahiye", "طبی مسئلہ ہے — ڈاکٹر کی صلاح چاہیے"]]),
    dq("hajjGroup", "Travelling with a group?", "Group ke saath safar?", "گروپ کے ساتھ سفر؟", [
      ["group", "Licensed group / operator", "Licensed group / operator ke saath", "لائسنس یافتہ گروپ / آپریٹر کے ساتھ"],
      ["family", "With family", "Family ke saath", "خاندان کے ساتھ"],
      ["alone", "Alone", "Akelay", "اکیلے"]]),
  ],
};

/* Destination-country eligibility questions (1 Jan 2027): only the
   questions that route actually asks. Each is readiness only —
   the official page decides; figures only where our verified
   catalogue states them (Germany blocked account €11,904/year
   "re-verify on your German mission page"), otherwise the exact
   amount/rule is "check official", never invented. */
function countryEligibilityQuestions(
  door: EasyDoor, dest: string, answers: Record<string, string>,
  nationality: string, residence: string,
): Question[] {
  const out: Question[] = [];
  const ready: [string, string, string, string][] = [
    ["ready", "Yes — ready", "Haan — tayyar hai", "ہاں — تیار ہے"],
    ["planned", "Not yet — I will arrange it", "Abhi nahi — arrange karunga/karungi", "ابھی نہیں — انتظام کروں گا/گی"],
    ["no", "No — cannot arrange yet", "Nahi — abhi arrange nahi kar sakta/sakti", "نہیں — ابھی انتظام نہیں کر سکتا/سکتی"],
    ["not-sure", "Not sure — check official", "Pata nahi — official check karein", "پتا نہیں — سرکاری چیک کریں"],
  ];

  /* Destination language test, named exactly (German TestDaF for
     Germany, HSK for China, TOPIK/EPS-TOPIK for Korea…) — study
     and work only, never for English destinations. */
  const langTest = (door === "study" || door === "work") && dest
    ? destinationLanguageTest(dest) : null;
  if (langTest && !destIs(dest, ENGLISH_DESTINATIONS)) {
    out.push(dq("destLanguage",
      `${dest} language check — have you taken ${langTest.name}?`,
      `${dest} zaban check — kya aap ne ${langTest.name} diya hai?`,
      `${dest} زبان چیک — کیا آپ نے ${langTest.name} دیا ہے؟`, [
        ["yes", "Yes — taken", "Haan — diya hai", "ہاں — دیا ہے"],
        ["planned", "I will take it soon", "Jald dunga/dungi", "جلد دوں گا/گی"],
        ["english-route", "My programme/job is in English", "Mera programme/job English mein hai", "میرا پروگرام/نوکری انگریزی میں ہے"],
        ["no", "Not taken yet", "Abhi nahi diya", "ابھی نہیں دیا"],
      ]));
  }

  if (door === "study") {
    if (dest === "Germany") {
      out.push(dq("deBlocked",
        "Germany check — blocked account (Sperrkonto) / proof of funds ready? (about €11,904/year in our catalogue — re-verify the exact amount on your German mission page)",
        "Germany check — blocked account (Sperrkonto) / funds ka saboot tayyar hai? (hamary catalogue mein lagbhag €11,904/saal — exact raqam apni German mission page par dobara confirm karein)",
        "جرمنی چیک — بلاکڈ اکاؤنٹ (Sperrkonto) / فنڈز ثبوت تیار ہے؟ (ہمارے کیٹلاگ میں تقریباً €11,904/سال — درست رقم اپنی جرمن مشن صفحے پر دوبارہ تصدیق کریں)", ready));
    }
    if (dest === "Canada") {
      out.push(dq("caFunds",
        "Canada check — proof of funds readiness? Living costs CAD 23,448/year for 1 person outside Quebec (from 1 Sep 2026) plus tuition and travel; GIC is OPTIONAL (one accepted proof, not required); PAL where your province asks it. Exact amount/rule: check official IRCC page.",
        "Canada check — funds saboot ki tayyari? Rehne ka kharcha CAD 23,448/saal 1 banday ke liye Quebec se bahir (1 Sep 2026 se), tuition aur safar alag; GIC OPTIONAL hai (ek accepted saboot, lazmi nahi); PAL jahan province mangay. Exact raqam/rule: official IRCC page check karein.",
        "کینیڈا چیک — فنڈز ثبوت کی تیاری؟ رہنے کا خرچہ CAD 23,448/سال 1 بندے کے لیے کیوبیک سے باہر (1 ستمبر 2026 سے)، ٹیوشن اور سفر الگ؛ GIC اختیاری ہے (ایک قبول شدہ ثبوت، لازم نہیں)؛ PAL جہاں صوبہ مانگے۔ درست رقم/قاعدہ: سرکاری IRCC صفحہ چیک کریں۔", ready));
    }
    if (dest === "United Kingdom") {
      out.push(dq("ukCas",
        "UK check — CAS from a licensed sponsor university, and maintenance funds held as the official rule asks?",
        "UK check — licensed sponsor university se CAS, aur maintenance funds official rule ke mutabiq rakhe hue hain?",
        "برطانیہ چیک — لائسنس یافتہ اسپانسر یونیورسٹی سے CAS، اور مینٹیننس فنڈز سرکاری قاعدے کے مطابق رکھے ہوئے ہیں؟", ready));
      out.push(dq("ukTb",
        "UK check — TB test certificate, if your country of residence is on the UK list? (check the official UK list for your country)",
        "UK check — TB test certificate, agar aap ke rehne walay mulk ka naam UK list mein hai? (apnay mulk ke liye official UK list check karein)",
        "برطانیہ چیک — ٹی بی ٹیسٹ سرٹیفکیٹ، اگر آپ کے رہنے والے ملک کا نام برطانیہ کی فہرست میں ہے؟ (اپنے ملک کے لیے سرکاری فہرست چیک کریں)", ready));
    }
    if (dest === "United States") {
      out.push(dq("usI20",
        "USA check — university I-20 form, SEVIS fee and full first-year funds proof for the F-1 interview?",
        "USA check — university I-20 form, SEVIS fee aur F-1 interview ke liye pehle saal ke poore funds ka saboot?",
        "امریکا چیک — یونیورسٹی I-20 فارم، SEVIS فیس اور F-1 انٹرویو کے لیے پہلے سال کے پورے فنڈز کا ثبوت؟", ready));
    }
    if (dest === "Australia") {
      out.push(dq("auFunds",
        "Australia check — Genuine Student statement, OSHC health cover and funds proof readiness? (exact amounts: check official Home Affairs page)",
        "Australia check — Genuine Student statement, OSHC health cover aur funds saboot ki tayyari? (exact raqam: official Home Affairs page check karein)",
        "آسٹریلیا چیک — Genuine Student بیان، OSHC ہیلتھ کور اور فنڈز ثبوت کی تیاری؟ (درست رقم: سرکاری Home Affairs صفحہ چیک کریں)", ready));
    }
    if (dest === "France") {
      out.push(dq("frCampus",
        "France check — Études en France procedure (mandatory for many countries) and funds proof readiness?",
        "France check — Études en France procedure (bohat se mulkon ke liye lazmi) aur funds saboot ki tayyari?",
        "فرانس چیک — Études en France طریقہ (بہت سے ملکوں کے لیے لازم) اور فنڈز ثبوت کی تیاری؟", ready));
    }
    if (dest === "Italy") {
      out.push(dq("itPreEnrol",
        "Italy check — Universitaly pre-enrolment and Declaration of Value / CIMEA comparability readiness?",
        "Italy check — Universitaly pre-enrolment aur Declaration of Value / CIMEA comparability ki tayyari?",
        "اٹلی چیک — Universitaly پری انرولمنٹ اور Declaration of Value / CIMEA موازنہ کی تیاری؟", ready));
    }
    if (dest === "China" && answers.level === "bachelor") {
      out.push(dq("cnCsca",
        "China check — CSCA score report (required for Bachelor applicants on CSC routes)?",
        "China check — CSCA score report (CSC routes par Bachelor applicants ke liye lazmi)?",
        "چین چیک — CSCA اسکور رپورٹ (CSC راستوں پر بیچلر درخواست دہندگان کے لیے لازم)؟", ready));
    }
  }

  if (door === "work") {
    if (dest === "United Kingdom") {
      out.push(dq("ukSponsorSalary",
        "UK check — licensed sponsor employer, salary usually at least £41,700/year or your job going rate (whichever higher; lower floors for some groups), and English CEFR B2 for new Skilled Worker applicants? (exact threshold for your job code: check official GOV.UK page)",
        "UK check — licensed sponsor employer, salary aam tor par kam az kam £41,700/saal ya aap ki job ki going rate (jo zyada ho; kuch groups ke liye kam hadd), aur naye Skilled Worker applicants ke liye English CEFR B2? (job code ki exact hadd: official GOV.UK page check karein)",
        "برطانیہ چیک — لائسنس یافتہ اسپانسر آجر، تنخواہ عموماً کم از کم £41,700/سال یا آپ کی نوکری کی going rate (جو زیادہ ہو؛ کچھ گروپس کے لیے کم حد)، اور نئے Skilled Worker درخواست دہندگان کے لیے انگریزی CEFR B2؟ (جاب کوڈ کی درست حد: سرکاری GOV.UK صفحہ چیک کریں)۔", ready));
    }
    if (dest === "Germany") {
      out.push(dq("deRecognition",
        "Germany check — qualification recognition (Anerkennung) or Opportunity Card (Chancenkarte) points readiness?",
        "Germany check — qualification recognition (Anerkennung) ya Opportunity Card (Chancenkarte) points ki tayyari?",
        "جرمنی چیک — تعلیم کی منظوری (Anerkennung) یا Opportunity Card (Chancenkarte) پوائنٹس کی تیاری؟", ready));
    }
    if (dest === "Canada") {
      out.push(dq("caWork",
        "Canada check — employer with LMIA / job offer, or Express Entry points (language test + ECA credential assessment)?",
        "Canada check — LMIA / job offer wala employer, ya Express Entry points (language test + ECA credential assessment)?",
        "کینیڈا چیک — LMIA / نوکری پیشکش والا آجر، یا Express Entry پوائنٹس (زبان ٹیسٹ + ECA تعلیمی جائزہ)؟", ready));
    }
    if (dest === "Australia") {
      out.push(dq("auWork",
        "Australia check — skills assessment for your occupation, points and English test readiness?",
        "Australia check — apnay peshay ka skills assessment, points aur English test ki tayyari?",
        "آسٹریلیا چیک — اپنے پیشے کا اسکلز جائزہ، پوائنٹس اور انگریزی ٹیسٹ کی تیاری؟", ready));
    }
    if (dest === "United States") {
      out.push(dq("usWork",
        "USA check — US employer ready to file a work petition for you (route and lottery rules: check official USCIS page)?",
        "USA check — US employer aap ke liye work petition file karne ko tayyar hai (route aur lottery rules: official USCIS page check karein)?",
        "امریکا چیک — امریکی آجر آپ کے لیے ورک درخواست دائر کرنے کو تیار ہے (راستہ اور لاٹری قواعد: سرکاری USCIS صفحہ چیک کریں)؟", ready));
    }
    if (destIs(dest, GULF_DESTINATIONS)) {
      out.push(dq("gulfSponsor",
        `${dest} check — employer/sponsor ready, and does the visa profession match your qualification (attested degree where asked)?`,
        `${dest} check — employer/sponsor tayyar hai, aur kya visa profession aap ki qualification se milta hai (jahan manga jaye attested degree)?`,
        `${dest} چیک — آجر/کفیل تیار ہے، اور کیا ویزا پیشہ آپ کی تعلیم سے ملتا ہے (جہاں مانگا جائے تصدیق شدہ ڈگری)؟`, ready));
    }
    if (dest === "South Korea") {
      out.push(dq("krEps",
        "South Korea check — EPS-TOPIK Korean test (EPS route) or professional visa qualification readiness?",
        "South Korea check — EPS-TOPIK Korean test (EPS route) ya professional visa qualification ki tayyari?",
        "جنوبی کوریا چیک — EPS-TOPIK کورین ٹیسٹ (EPS راستہ) یا پروفیشنل ویزا تعلیم کی تیاری؟", ready));
    }
    if (dest === "Japan") {
      out.push(dq("jpSsw",
        "Japan check — Japanese level (JFT-Basic / JLPT N4 or above for Specified Skilled Worker) and skills test readiness?",
        "Japan check — Japanese level (Specified Skilled Worker ke liye JFT-Basic / JLPT N4 ya zyada) aur skills test ki tayyari?",
        "جاپان چیک — جاپانی سطح (Specified Skilled Worker کے لیے JFT-Basic / JLPT N4 یا زیادہ) اور اسکلز ٹیسٹ کی تیاری؟", ready));
    }
    if (destIs(dest, EU_DESTINATIONS) && dest !== "Germany") {
      out.push(dq("euBlueCard",
        `${dest} check — degree/qualification and a job salary that meets the EU Blue Card / national threshold? (exact threshold: check official page — salary is never a fee)`,
        `${dest} check — degree/qualification aur job salary jo EU Blue Card / national hadd puri kare? (exact hadd: official page check karein — salary kabhi fee nahi hoti)`,
        `${dest} چیک — ڈگری/تعلیم اور نوکری تنخواہ جو EU Blue Card / قومی حد پوری کرے؟ (درست حد: سرکاری صفحہ چیک کریں — تنخواہ کبھی فیس نہیں ہوتی)`, ready));
    }
  }

  if (door === "visit") {
    if (dest === "Saudi Arabia") {
      out.push(dq("saVisitHost",
        "Saudi check — host/sponsor in Saudi Arabia (Iqama holder) inviting you, or an eVisa basis (eligible residence visa / US, UK or Schengen visa)?",
        "Saudi check — Saudi Arabia mein host/sponsor (Iqama wala) aap ko bula raha hai, ya eVisa ki bunyad hai (eligible residence visa / US, UK ya Schengen visa)?",
        "سعودی چیک — سعودی عرب میں میزبان/کفیل (اقامہ والا) آپ کو بلا رہا ہے، یا eVisa کی بنیاد ہے (اہل رہائشی ویزا / امریکی، برطانوی یا شینگن ویزا)؟", [
          ["host", "Yes — host/sponsor in Saudi Arabia", "Haan — Saudi Arabia mein host/sponsor hai", "ہاں — سعودی عرب میں میزبان/کفیل ہے"],
          ["evisa-basis", "eVisa basis (residence / US-UK-Schengen visa)", "eVisa bunyad (residence / US-UK-Schengen visa)", "eVisa بنیاد (رہائش / امریکی-برطانوی-شینگن ویزا)"],
          ["neither", "Neither yet", "Abhi dono nahi", "ابھی دونوں نہیں"],
          ["not-sure", "Not sure — check official", "Pata nahi — official check karein", "پتا نہیں — سرکاری چیک کریں"],
        ]));
    }
    if (destIs(dest, SCHENGEN_DESTINATIONS)) {
      out.push(dq("schengenInsurance",
        `${dest} (Schengen) check — travel medical insurance of at least €30,000 cover, itinerary and accommodation proof?`,
        `${dest} (Schengen) check — kam az kam €30,000 cover wali travel medical insurance, itinerary aur rehne ka saboot?`,
        `${dest} (شینگن) چیک — کم از کم €30,000 کور والی ٹریول میڈیکل انشورنس، سفر منصوبہ اور رہنے کا ثبوت؟`, ready));
    }
    if (dest === "United States") {
      out.push(dq("usVisitInterview",
        "USA check — DS-160 form and embassy interview readiness (ties, funds and travel plan in your own words)?",
        "USA check — DS-160 form aur embassy interview ki tayyari (ties, funds aur travel plan apnay alfaaz mein)?",
        "امریکا چیک — DS-160 فارم اور سفارت انٹرویو کی تیاری (تعلقات، فنڈز اور سفری منصوبہ اپنے الفاظ میں)؟", ready));
    }
    if (dest === "United Arab Emirates") {
      out.push(dq("aeVisit",
        "UAE check — sponsor/hotel booking, return ticket and funds proof readiness?",
        "UAE check — sponsor/hotel booking, wapsi ticket aur funds saboot ki tayyari?",
        "یو اے ای چیک — کفیل/ہوٹل بکنگ، واپسی ٹکٹ اور فنڈز ثبوت کی تیاری؟", ready));
    }
    if (destIs(dest, ["Thailand", "Singapore", "Malaysia", "Indonesia", "Vietnam", "Sri Lanka", "Maldives", "Nepal"])) {
      out.push(dq("entryBasis",
        `${dest} check — is your passport visa-free, eVisa or visa-on-arrival there, or do you need a visa before travel? (depends on your nationality — check official page)`,
        `${dest} check — kya aap ka passport wahan visa-free, eVisa ya visa-on-arrival hai, ya safar se pehle visa chahiye? (aap ki nationality par hai — official page check karein)`,
        `${dest} چیک — کیا آپ کا پاسپورٹ وہاں ویزا فری، eVisa یا آمد پر ویزا ہے، یا سفر سے پہلے ویزا چاہیے؟ (آپ کی قومیت پر ہے — سرکاری صفحہ چیک کریں)`, [
          ["visa-free", "Visa-free / eVisa / on-arrival for my passport", "Mere passport ke liye visa-free / eVisa / on-arrival", "میرے پاسپورٹ کے لیے ویزا فری / eVisa / آمد پر ویزا"],
          ["visa-first", "Visa needed before travel", "Safar se pehle visa chahiye", "سفر سے پہلے ویزا چاہیے"],
          ["not-sure", "Not sure — check official", "Pata nahi — official check karein", "پتا نہیں — سرکاری چیک کریں"],
        ]));
    }
  }

  if (door === "business") {
    if (destIs(dest, SCHENGEN_DESTINATIONS)) {
      out.push(dq("schengenInsurance",
        `${dest} (Schengen) check — travel medical insurance of at least €30,000 cover and host invitation?`,
        `${dest} (Schengen) check — kam az kam €30,000 cover wali travel medical insurance aur host invitation?`,
        `${dest} (شینگن) چیک — کم از کم €30,000 کور والی ٹریول میڈیکل انشورنس اور میزبان دعوت؟`, ready));
    }
    if (dest === "Saudi Arabia") {
      out.push(dq("saBusinessInvite",
        "Saudi check — invitation from a Saudi company (Chamber/MOFA attested where asked)?",
        "Saudi check — Saudi company ka invitation (jahan manga jaye Chamber/MOFA attested)?",
        "سعودی چیک — سعودی کمپنی کی دعوت (جہاں مانگا جائے چیمبر/MOFA تصدیق شدہ)؟", ready));
    }
    if (dest === "United Arab Emirates") {
      out.push(dq("aeBusiness",
        "UAE check — host company / trade licence papers for the business visit?",
        "UAE check — business visit ke liye host company / trade licence papers?",
        "یو اے ای چیک — کاروباری وزٹ کے لیے میزبان کمپنی / تجارتی لائسنس کاغذات؟", ready));
    }
  }

  if (door === "family" && answers.goal === "live") {
    if (dest === "United Kingdom") {
      out.push(dq("ukFamilyIncome",
        "UK check — sponsor income meeting the official threshold, and English test (A1 for spouse/partner) readiness? (exact threshold: check official GOV.UK page)",
        "UK check — sponsor income official hadd puri karti hai, aur English test (spouse/partner ke liye A1) ki tayyari? (exact hadd: official GOV.UK page check karein)",
        "برطانیہ چیک — اسپانسر آمدنی سرکاری حد پوری کرتی ہے، اور انگریزی ٹیسٹ (شریک حیات کے لیے A1) کی تیاری؟ (درست حد: سرکاری GOV.UK صفحہ چیک کریں)", ready));
    }
    if (dest === "Germany" && answers.relation === "spouse") {
      out.push(dq("deFamilyGerman",
        "Germany check — spouse German language proof (usually A1) readiness? (exceptions: check official German mission page)",
        "Germany check — spouse ki German zaban ka saboot (aam tor par A1) ki tayyari? (exceptions: official German mission page check karein)",
        "جرمنی چیک — شریک حیات کی جرمن زبان کا ثبوت (عموماً A1) کی تیاری؟ (استثنا: سرکاری جرمن مشن صفحہ چیک کریں)", ready));
    }
    if (dest === "Canada") {
      out.push(dq("caFamilySponsor",
        "Canada check — sponsor undertaking and income proof (parents/grandparents route has its own income rule)?",
        "Canada check — sponsor undertaking aur income saboot (walidain/dada-dadi route ka apna income rule hai)?",
        "کینیڈا چیک — اسپانسر ذمہ داری اور آمدنی ثبوت (والدین/دادا دادی راستے کا اپنا آمدنی قاعدہ ہے)؟", ready));
    }
    if (dest === "Australia") {
      out.push(dq("auFamily",
        "Australia check — sponsor eligibility and assurance-of-support / income readiness where the route asks it?",
        "Australia check — sponsor eligibility aur assurance-of-support / income tayyari jahan route mangta hai?",
        "آسٹریلیا چیک — اسپانسر اہلیت اور assurance-of-support / آمدنی تیاری جہاں راستہ مانگتا ہے؟", ready));
    }
  }

  if (door === "medical") {
    if (dest === "India") {
      out.push(dq("inMedical",
        "India check — hospital invitation letter naming patient, treatment and attendant, as the medical visa asks?",
        "India check — hospital invitation letter jis mein mareez, ilaaj aur attendant ka naam ho, jaisa medical visa mangta hai?",
        "بھارت چیک — اسپتال دعوت خط جس میں مریض، علاج اور اٹینڈنٹ کا نام ہو، جیسا طبی ویزا مانگتا ہے؟", ready));
    }
    if (destIs(dest, ["Thailand", "Turkey (Türkiye)", "Turkiye", "United Arab Emirates", "Singapore", "Malaysia"])) {
      out.push(dq("medHospitalLetter",
        `${dest} check — hospital acceptance letter with treatment plan and cost estimate?`,
        `${dest} check — hospital acceptance letter ilaaj plan aur cost estimate ke saath?`,
        `${dest} چیک — اسپتال قبولیت خط علاج منصوبہ اور لاگت تخمینہ کے ساتھ؟`, ready));
    }
  }

  if (door === "transit") {
    if (destIs(dest, SCHENGEN_DESTINATIONS)) {
      out.push(dq("schengenTransit",
        `${dest} (Schengen) check — does your nationality need an airport transit visa there? (depends on your passport — check official list)`,
        `${dest} (Schengen) check — kya aap ki nationality ko wahan airport transit visa chahiye? (aap ke passport par hai — official list check karein)`,
        `${dest} (شینگن) چیک — کیا آپ کی قومیت کو وہاں ایئرپورٹ ٹرانزٹ ویزا چاہیے؟ (آپ کے پاسپورٹ پر ہے — سرکاری فہرست چیک کریں)`, [
          ["have", "Yes — transit visa ready / applied", "Haan — transit visa tayyar / apply kiya", "ہاں — ٹرانزٹ ویزا تیار / اپلائی کیا"],
          ["not-needed", "Not needed for my passport", "Mere passport ke liye zaroorat nahi", "میرے پاسپورٹ کے لیے ضرورت نہیں"],
          ["not-sure", "Not sure — check official", "Pata nahi — official check karein", "پتا نہیں — سرکاری چیک کریں"],
        ]));
    }
    if (dest === "United Kingdom") {
      out.push(dq("ukTransit",
        "UK check — Direct Airside Transit Visa (DATV) needed for your nationality, or an exemption (valid US/Canada/Schengen visa etc.)?",
        "UK check — aap ki nationality ke liye Direct Airside Transit Visa (DATV) chahiye, ya exemption hai (valid US/Canada/Schengen visa waghera)?",
        "برطانیہ چیک — آپ کی قومیت کے لیے Direct Airside Transit Visa (DATV) چاہیے، یا استثنا ہے (کارآمد امریکی/کینیڈین/شینگن ویزا وغیرہ)؟", [
          ["have", "DATV ready / applied", "DATV tayyar / apply kiya", "DATV تیار / اپلائی کیا"],
          ["exempt", "Exempt (valid visa of listed country)", "Exempt hoon (listed mulk ka valid visa)", "مستثنیٰ ہوں (درج ملک کا کارآمد ویزا)"],
          ["not-sure", "Not sure — check official", "Pata nahi — official check karein", "پتا نہیں — سرکاری چیک کریں"],
        ]));
    }
    if (dest === "United States") {
      out.push(dq("usTransit",
        "USA check — transit through the USA needs a US visa (C transit or B1/B2) even if you only change planes. Do you have one?",
        "USA check — USA se transit ke liye US visa (C transit ya B1/B2) chahiye, chahe sirf plane change ho. Kya aap ke paas hai?",
        "امریکا چیک — امریکا سے ٹرانزٹ کے لیے امریکی ویزا (C ٹرانزٹ یا B1/B2) چاہیے، چاہے صرف جہاز بدلنا ہو۔ کیا آپ کے پاس ہے؟", [
          ["have", "Yes — US visa ready", "Haan — US visa tayyar hai", "ہاں — امریکی ویزا تیار ہے"],
          ["applied", "Applied / interview booked", "Apply kiya / interview book hai", "اپلائی کیا / انٹرویو بک ہے"],
          ["no", "No US visa yet", "Abhi US visa nahi", "ابھی امریکی ویزا نہیں"],
        ]));
    }
  }

  if (door === "hajj") {
    if (answers.journey === "hajj") {
      if (nationality === "Pakistan" || residence === "Pakistan") {
        out.push(dq("pkHajjRoute",
          "Pakistan Hajj check — government scheme (MoRA) or licensed private Hajj operator, within Pakistan's quota?",
          "Pakistan Hajj check — government scheme (MoRA) ya licensed private Hajj operator, Pakistan ke quota ke andar?",
          "پاکستان حج چیک — حکومتی اسکیم (وزارت مذہبی امور) یا لائسنس یافتہ نجی حج آپریٹر، پاکستان کے کوٹے کے اندر؟", [
            ["government", "Government scheme (MoRA)", "Government scheme (MoRA)", "حکومتی اسکیم (وزارت مذہبی امور)"],
            ["private", "Licensed private operator", "Licensed private operator", "لائسنس یافتہ نجی آپریٹر"],
            ["not-decided", "Not decided yet", "Abhi faisla nahi", "ابھی فیصلہ نہیں"],
          ]));
      } else {
        out.push(dq("hajjQuotaRoute",
          "Hajj check — your country's quota route: licensed Hajj operator in your country, or Nusuk direct where your country is eligible?",
          "Hajj check — aap ke mulk ka quota route: apnay mulk ka licensed Hajj operator, ya Nusuk direct jahan aap ka mulk eligible ho?",
          "حج چیک — آپ کے ملک کا کوٹہ راستہ: اپنے ملک کا لائسنس یافتہ حج آپریٹر، یا نسک ڈائریکٹ جہاں آپ کا ملک اہل ہو؟", [
            ["operator", "Licensed operator in my country", "Mere mulk ka licensed operator", "میرے ملک کا لائسنس یافتہ آپریٹر"],
            ["nusuk", "Nusuk direct (my country eligible)", "Nusuk direct (mera mulk eligible hai)", "نسک ڈائریکٹ (میرا ملک اہل ہے)"],
            ["not-sure", "Not sure — check official", "Pata nahi — official check karein", "پتا نہیں — سرکاری چیک کریں"],
          ]));
      }
    }
    if (answers.journey === "umrah") {
      out.push(dq("umrahRoute",
        "Umrah check — Nusuk permit / licensed operator package, within official season deadlines?",
        "Umrah check — Nusuk permit / licensed operator package, official season deadlines ke andar?",
        "عمرہ چیک — نسک پرمٹ / لائسنس یافتہ آپریٹر پیکیج، سرکاری سیزن تاریخوں کے اندر؟", [
          ["nusuk", "Nusuk permit route", "Nusuk permit route", "نسک پرمٹ راستہ"],
          ["operator", "Licensed operator package", "Licensed operator package", "لائسنس یافتہ آپریٹر پیکیج"],
          ["not-decided", "Not decided yet", "Abhi faisla nahi", "ابھی فیصلہ نہیں"],
        ]));
    }
    out.push(dq("hajjVaccine",
      "Vaccination check — meningococcal (and other required) vaccination certificate readiness?",
      "Vaccination check — meningococcal (aur doosri lazmi) vaccination certificate ki tayyari?",
      "ویکسینیشن چیک — میننجوکوکل (اور دیگر لازم) ویکسینیشن سرٹیفکیٹ کی تیاری؟", ready));
  }
  /* Nationality / home-country document types (1 Jan 2027): the
     documents a person must arrange depend on WHERE their
     documents were issued — Pakistan: HEC/IBCC/MOFA attestation;
     India: APS certificate for Germany (documents issued in
     India; Pakistan documents do not need APS), MEA apostille
     where asked; everyone else: their own attestation/apostille
     as the destination asks. */
  if (door === "study" || door === "work") {
    if (nationality === "Pakistan" || residence === "Pakistan") {
      out.push(dq("pkAttestation",
        "Pakistan documents check — HEC attestation of degree/transcripts, IBCC attestation of Matric/FSc, and MOFA attestation where the destination asks it?",
        "Pakistan documents check — degree/transcripts ki HEC attestation, Matric/FSc ki IBCC attestation, aur jahan destination mangay MOFA attestation?",
        "پاکستان دستاویزات چیک — ڈگری/ٹرانسکرپٹس کی HEC تصدیق، میٹرک/ایف ایس سی کی IBCC تصدیق، اور جہاں منزل مانگے MOFA تصدیق؟", ready));
    } else if (nationality === "India" || residence === "India") {
      if (door === "study" && dest === "Germany") {
        out.push(dq("inAps",
          "India documents check — APS certificate (Academic Evaluation Centre, German Embassy New Delhi) for documents issued in India? Generally required for the German student visa; some Master fields also need the dMAT test — check aps-india.de official page. (Pakistan documents do not need APS.)",
          "India documents check — India se issue hue documents ke liye APS certificate (Academic Evaluation Centre, German Embassy New Delhi)? German student visa ke liye aam tor par lazmi hai; kuch Master fields mein dMAT test bhi chahiye — aps-india.de official page check karein. (Pakistan documents ko APS nahi chahiye.)",
          "بھارت دستاویزات چیک — بھارت سے جاری دستاویزات کے لیے APS سرٹیفکیٹ (اکیڈمک ایویلیوایشن سینٹر، جرمن سفارت نئی دہلی)؟ جرمن اسٹوڈنٹ ویزا کے لیے عموماً لازم ہے؛ کچھ ماسٹر فیلڈز میں dMAT ٹیسٹ بھی چاہیے — aps-india.de سرکاری صفحہ چیک کریں۔ (پاکستان دستاویزات کو APS نہیں چاہیے۔)", ready));
      } else {
        out.push(dq("inAttestation",
          "India documents check — MEA apostille / attestation of degree and documents where the destination asks it?",
          "India documents check — jahan destination mangay degree aur documents ki MEA apostille / attestation?",
          "بھارت دستاویزات چیک — جہاں منزل مانگے ڈگری اور دستاویزات کی MEA اپوسٹیل / تصدیق؟", ready));
      }
    } else if (nationality) {
      out.push(dq("homeAttestation",
        `Home documents check — degree/documents attested or apostilled in ${nationality} as the destination asks? (exact type: check official destination page)`,
        `Home documents check — degree/documents ${nationality} mein attested ya apostilled, jaisa destination mangay? (exact type: official destination page check karein)`,
        `گھریلو دستاویزات چیک — ڈگری/دستاویزات ${nationality} میں تصدیق شدہ یا اپوسٹیل، جیسا منزل مانگے؟ (درست قسم: سرکاری منزل صفحہ چیک کریں)`, ready));
    }
    /* Destination document types that are only sometimes asked —
       OPTIONAL here: not having them does not make you
       ineligible; they become required only if your exact
       university/employer asks. */
    if (door === "study" && dest === "Germany") {
      out.push(dq("deUniAssist",
        "Germany document — uni-assist VPD (preliminary review documentation), only if your university asks it?",
        "Germany document — uni-assist VPD (preliminary review documentation), sirf agar aap ki university mangay?",
        "جرمنی دستاویز — uni-assist VPD، صرف اگر آپ کی یونیورسٹی مانگے؟", ready));
    }
    if (dest === "United Kingdom") {
      out.push(dq("ukEcctis",
        "UK document — Ecctis degree comparability / English proficiency statement, only if you use your degree to prove qualification or English?",
        "UK document — Ecctis degree comparability / English proficiency statement, sirf agar degree se qualification ya English sabit karein?",
        "برطانیہ دستاویز — Ecctis ڈگری موازنہ / انگریزی مہارت بیان، صرف اگر ڈگری سے تعلیم یا انگریزی ثابت کریں؟", ready));
    }
    if (door === "study" && dest === "United States") {
      out.push(dq("usCredentialEval",
        "USA document — credential evaluation (for example WES), only if your university asks it?",
        "USA document — credential evaluation (maslan WES), sirf agar aap ki university mangay?",
        "امریکا دستاویز — تعلیمی جائزہ (مثلاً WES)، صرف اگر آپ کی یونیورسٹی مانگے؟", ready));
    }
  }

  /* MUST vs OPTIONAL, labelled on the question itself (1 Jan
     2027): MUST = route is decided on it. OPTIONAL = helps or
     sometimes asked; not having it does NOT make you ineligible. */
  const OPTIONAL_IDS = new Set(["destLanguage", "deUniAssist", "ukEcctis", "usCredentialEval"]);
  return out.map((question) => OPTIONAL_IDS.has(question.id)
    ? { ...question, q: [
        `OPTIONAL — ${question.q[0]} (not having it does not make you ineligible)`,
        `OPTIONAL — ${question.q[1]} (na ho to bhi eligible reh sakte hain)`,
        `اختیاری — ${question.q[2]} (نہ ہو تو بھی اہل رہ سکتے ہیں)`,
        question.q[3],
      ] as Quad }
    : { ...question, q: [
        `MUST (required) — ${question.q[0]}`,
        `LAZMI — ${question.q[1]}`,
        `لازم — ${question.q[2]}`,
        question.q[3],
      ] as Quad });
}

/* Suitability notes from the eligibility answers — plain, honest,
   official page final. Shown on every Guide card for that door. */
/* Urdu-script versions of the suitability notes above (25 Dec 2026),
   keyed by the English note so Urdu mode never shows English notes. */
const NOTE_UR: Record<string, string> = {
  "Most work visas need an employer/job offer first — apply only through official employer/government channels, never pay for a job.":
    "زیادہ تر ورک ویزوں کے لیے پہلے آجر/نوکری کی پیشکش چاہیے — صرف سرکاری آجر/حکومتی چینلز سے اپلائی کریں، نوکری کے پیسے کبھی نہ دیں۔",
  "No English yet: Gulf labour routes may still fit; skilled/Europe routes usually need language — check the official job page.":
    "انگریزی نہیں: گلف مزدور راستے موزوں ہو سکتے ہیں؛ ہنر مند/یورپ راستوں میں عموماً زبان چاہیے — سرکاری نوکری صفحہ چیک کریں۔",
  "No experience yet: entry-level/trainee routes fit you; experienced-only jobs will not.":
    "تجربہ نہیں: ابتدائی/ٹرینی راستے موزوں ہیں؛ صرف تجربہ کار والی نوکریاں نہیں۔",
  "Weak funds are the top visit-visa refusal reason — build a real bank statement first; never borrow money to show.":
    "کم فنڈز وزٹ ویزا مسترد ہونے کی سب سے بڑی وجہ ہے — پہلے اصلی بینک اسٹیٹمنٹ بنائیں؛ دکھانے کے لیے ادھار کبھی نہ لیں۔",
  "Previous refusal: declare it honestly and fix the refusal reason before applying again.":
    "پہلا انکار: سچ بتائیں اور دوبارہ اپلائی سے پہلے انکار کی وجہ ٹھیک کریں۔",
  "No strong home ties yet: show job/business/study/family proof of return — officers decide on this.":
    "مضبوط گھریلو تعلق نہیں: واپسی کا نوکری/کاروبار/پڑھائی/خاندان ثبوت دکھائیں — افسر اسی پر فیصلہ کرتا ہے۔",
  "No host company: business-visit routes usually need an invitation — get one from the real host first.":
    "میزبان کمپنی نہیں: کاروباری وزٹ راستوں میں عموماً دعوت نامہ چاہیے — پہلے اصلی میزبان سے لیں۔",
  "Company not registered: register and prepare tax/bank proof before applying.":
    "کمپنی رجسٹرڈ نہیں: اپلائی سے پہلے رجسٹر کریں اور ٹیکس/بینک ثبوت تیار کریں۔",
  "Sponsor income decides most family routes — confirm the official income threshold for your country first.":
    "اسپانسر آمدنی زیادہ تر خاندانی راستوں کا فیصلہ کرتی ہے — پہلے اپنے ملک کی سرکاری آمدنی حد تصدیق کریں۔",
  "Relationship documents (marriage/birth certificate, attested/translated) must be ready before applying.":
    "رشتے کی دستاویزات (نکاح/پیدائش سرٹیفکیٹ، تصدیق شدہ/ترجمہ شدہ) اپلائی سے پہلے تیار ہونی چاہئیں۔",
  "Hospital letter/appointment first — medical visas are decided on it.":
    "پہلے اسپتال خط/اپائنٹمنٹ — طبی ویزا کا فیصلہ اسی پر ہوتا ہے۔",
  "Treatment + travel funds (or insurance/sponsor proof) must be shown — prepare before applying.":
    "علاج + سفر فنڈز (یا انشورنس/اسپانسر ثبوت) دکھانا ہوگا — اپلائی سے پہلے تیار کریں۔",
  "Onward ticket + destination visa first — transit is decided on them.":
    "پہلے آگے کا ٹکٹ + منزل کا ویزا — ٹرانزٹ کا فیصلہ انہی پر ہوتا ہے۔",
  "Passport under 6 months: renew it first — most countries refuse entry.":
    "پاسپورٹ 6 مہینے سے کم: پہلے نیا بنوائیں — زیادہ تر ملک داخلہ مسترد کر دیتے ہیں۔",
  "Health support needed: take doctor advice + medical certificate, and choose a licensed operator who supports it.":
    "صحت مدد چاہیے: ڈاکٹر کی صلاح + طبی سرٹیفکیٹ لیں، اور لائسنس یافتہ آپریٹر منتخب کریں جو مدد دے۔",
  "Hajj is quota + licensed-operator only in most countries — alone/self Hajj routes generally do not exist; official route only.":
    "حج زیادہ تر ملکوں میں کوٹہ + لائسنس یافتہ آپریٹر سے ہی ہوتا ہے — اکیلے/خود حج راستہ عموماً نہیں ہوتا؛ صرف سرکاری راستہ۔",
};
function doorSuitabilityNotes(door: EasyDoor, a: Record<string, string>, t: (q: Quad) => string): string[] {
  const n: string[] = [];
  const add = (en: string, ur: string) => n.push(t([en, ur, NOTE_UR[en] ?? en, en]));
  if (door === "work") {
    if (a.jobOffer !== "offer") add("Most work visas need an employer/job offer first — apply only through official employer/government channels, never pay for a job.", "Zyada tar work visas ke liye pehle employer/job offer chahiye — sirf official employer/government channels se apply karein, job ke paisay kabhi na dein.");
    if (a.jobLanguage === "none") add("No English yet: Gulf labour routes may still fit; skilled/Europe routes usually need language — check the official job page.", "English nahi: Gulf labour routes fit ho sakte hain; skilled/Europe routes mein aam tor par zaban chahiye — official job page check karein.");
    if (a.experience === "none") add("No experience yet: entry-level/trainee routes fit you; experienced-only jobs will not.", "Tajurba nahi: entry-level/trainee routes fit hain; sirf experienced wali jobs nahi.");
  }
  if (door === "visit") {
    if (a.visitFunds === "low") add("Weak funds are the top visit-visa refusal reason — build a real bank statement first; never borrow money to show.", "Kam funds visit visa refuse ki sab se bari wajah hai — pehle asli bank statement banayein; dikhane ke liye udhaar kabhi na lein.");
    if (a.travelHistory === "refusal") add("Previous refusal: declare it honestly and fix the refusal reason before applying again.", "Pehla refusal: sach bataein aur dobara apply se pehle refusal ki wajah theek karein.");
    if (a.ties === "none") add("No strong home ties yet: show job/business/study/family proof of return — officers decide on this.", "Mazboot home ties nahi: wapas aane ka job/business/study/family saboot dikhayein — officer isi par faisla karta hai.");
  }
  if (door === "business") {
    if (a.invitation === "no-host") add("No host company: business-visit routes usually need an invitation — get one from the real host first.", "Host company nahi: business-visit routes mein aam tor par invitation chahiye — pehle asli host se lein.");
    if (a.bizCompany === "not") add("Company not registered: register and prepare tax/bank proof before applying.", "Company registered nahi: apply se pehle register karein aur tax/bank saboot tayyar karein.");
  }
  if (door === "family") {
    if (a.sponsorIncome === "low" || a.sponsorIncome === "unsure") add("Sponsor income decides most family routes — confirm the official income threshold for your country first.", "Sponsor income zyada tar family routes ka faisla karti hai — pehle apne mulk ki official income hadd confirm karein.");
    if (a.relationProof === "not") add("Relationship documents (marriage/birth certificate, attested/translated) must be ready before applying.", "Rishtay ke documents (marriage/birth certificate, attested/translated) apply se pehle tayyar honay chahiye.");
  }
  if (door === "medical") {
    if (a.hospital === "searching") add("Hospital letter/appointment first — medical visas are decided on it.", "Pehle hospital letter/appointment — medical visa ka faisla isi par hota hai.");
    if (a.medFunds !== "ready") add("Treatment + travel funds (or insurance/sponsor proof) must be shown — prepare before applying.", "Ilaaj + safar funds (ya insurance/sponsor saboot) dikhana hoga — apply se pehle tayyar karein.");
  }
  if (door === "transit") {
    if (a.onward === "neither" || a.destVisa === "not-yet") add("Onward ticket + destination visa first — transit is decided on them.", "Pehle onward ticket + manzil ka visa — transit ka faisla inhi par hota hai.");
    if (a.passportValidity === "less") add("Passport under 6 months: renew it first — most countries refuse entry.", "Passport 6 mahinay se kam: pehle renew karwayein — zyada tar mulk entry refuse kar dete hain.");
  }
  if (door === "hajj") {
    if (a.hajjHealth === "support" || a.hajjHealth === "medical") add("Health support needed: take doctor advice + medical certificate, and choose a licensed operator who supports it.", "Sehat support chahiye: doctor ki salah + medical certificate lein, aur licensed operator choose karein jo support de.");
    if (a.hajjGroup === "alone" && a.journey === "hajj") add("Hajj is quota + licensed-operator only in most countries — alone/self Hajj routes generally do not exist; official route only.", "Hajj zyada tar mulkon mein quota + licensed operator se hi hota hai — akelay/self Hajj route aam tor par nahi hota; sirf official route.");
  }
  /* Country-specific readiness answers (1 Jan 2027): a missing
     country requirement is named plainly, never hidden. */
  const countryMissing: [string, string, string][] = [
    ["deBlocked", "Germany blocked account / proof of funds is not ready yet — the student visa is decided on it; arrange it before applying and re-verify the exact amount on your German mission page.", "Germany blocked account / funds ka saboot abhi tayyar nahi — student visa ka faisla isi par hota hai; apply se pehle arrange karein aur exact raqam apni German mission page par dobara confirm karein."],
    ["caFunds", "Canada proof of funds / GIC and PAL readiness is incomplete — confirm the exact amount and PAL rule on the official IRCC page before applying.", "Canada funds saboot / GIC aur PAL tayyari adhuri hai — apply se pehle exact raqam aur PAL rule official IRCC page par confirm karein."],
    ["ukCas", "UK CAS and maintenance funds are not ready yet — no CAS, no Student visa application.", "UK CAS aur maintenance funds abhi tayyar nahi — CAS ke baghair Student visa application nahi hoti."],
    ["ukSponsorSalary", "UK licensed sponsor / salary threshold is not confirmed yet — the job must meet the official threshold for its job code; check GOV.UK before paying anyone.", "UK licensed sponsor / salary hadd abhi confirm nahi — job ko apnay job code ki official hadd puri karni hogi; kisi ko paisay dene se pehle GOV.UK check karein."],
    ["saVisitHost", "Saudi visit needs a host/sponsor in Saudi Arabia or an eVisa basis — without one, use the official embassy/operator route and check eligibility first.", "Saudi visit ke liye Saudi Arabia mein host/sponsor ya eVisa bunyad chahiye — us ke baghair official embassy/operator route use karein aur pehle eligibility check karein."],
    ["schengenInsurance", "Schengen travel medical insurance (at least €30,000 cover) is not ready yet — it is a required document, buy only a real policy.", "Schengen travel medical insurance (kam az kam €30,000 cover) abhi tayyar nahi — yeh lazmi document hai, sirf asli policy lein."],
    ["destLanguage", "Destination language test is not taken yet — programmes/jobs in that language will ask it; English-taught routes ask English proof instead. Check your exact programme/job page.", "Destination zaban ka test abhi nahi diya — us zaban ke programmes/jobs woh mangenge; English-taught routes English proof mangte hain. Apna exact programme/job page check karein."],
    ["hajjVaccine", "Required vaccination certificate is not ready yet — arrange it through an official/approved centre before travel.", "Lazmi vaccination certificate abhi tayyar nahi — safar se pehle official/approved centre se arrange karein."],
  ];
  for (const [id, en, ur] of countryMissing) {
    if (a[id] === "no" || a[id] === "planned" || a[id] === "neither") add(en, ur);
  }
  return n;
}

const ELIGIBILITY_QUESTIONS: Question[] = [
  { id: "qual",
    q: ["Eligibility check — your last completed qualification?", "Eligibility check — aap ki aakhri mukammal qualification?", "اہلیت چیک — آپ کی آخری مکمل تعلیم؟", "فحص الأهلية — آخر مؤهل أكملته؟"],
    help: ["We show ONLY universities you are eligible for. First tell us what you have completed.", "Hum SIRF wohi universities dikhayenge jin ke liye aap eligible hain. Pehle batayein aap ne kya mukammal kiya hai.", "ہم صرف وہی یونیورسٹیاں دکھائیں گے جن کے لیے آپ اہل ہیں۔ پہلے بتائیں آپ نے کیا مکمل کیا ہے۔", "سنعرض فقط الجامعات التي أنت مؤهل لها. أخبرنا أولاً بما أكملته."],
    options: [
      { id: "matric", icon: BookOpen, label: ["Secondary school (Matric / O-Level / equivalent)", "Secondary school (Matric / O-Level / equivalent)", "سیکنڈری اسکول (میٹرک / او لیول / برابر)", "ثانوية (Matric / O-Level / ما يعادلها)"] },
      { id: "fsc", icon: GraduationCap, label: ["Higher secondary (FSc / Intermediate / A-Level / equivalent)", "Higher secondary (FSc / Intermediate / A-Level / equivalent)", "ہائر سیکنڈری (ایف ایس سی / انٹرمیڈیٹ / اے لیول / برابر)", "ثانوية عليا (FSc / A-Level / ما يعادلها)"] },
      { id: "bs", icon: GraduationCap, label: ["Bachelor / BS completed", "Bachelor / BS mukammal", "بیچلر / BS مکمل", "بكالوريوس مكتمل"] },
      { id: "ms", icon: BookOpen, label: ["Master / MS completed", "Master / MS mukammal", "ماسٹر / MS مکمل", "ماجستير مكتمل"] },
      { id: "phd", icon: FlaskConical, label: ["PhD completed", "PhD mukammal", "پی ایچ ڈی مکمل", "دكتوراه مكتملة"] },
    ] },
  { id: "fscSubjects",
    q: ["Your higher-secondary subjects (FSc / Intermediate / A-Level or equivalent)?", "Aap ke higher-secondary subjects (FSc / Intermediate / A-Level ya equivalent)?", "آپ کے ہائر سیکنڈری مضامین (ایف ایس سی / انٹرمیڈیٹ / اے لیول یا برابر)؟", "مواد الثانوية العليا الخاصة بك؟"],
    help: ["Medical degrees (MBBS/BDS) normally need Pre-Medical. Engineering needs Pre-Engineering or equivalent — the official programme page is final.", "Medical degrees (MBBS/BDS) ke liye aam tor par Pre-Medical chahiye. Engineering ke liye Pre-Engineering — official programme page final hai.", "طبی ڈگریوں کے لیے عموماً پری میڈیکل چاہیے۔ انجینئرنگ کے لیے پری انجینئرنگ — سرکاری پروگرام صفحہ حتمی ہے۔", "الدرجات الطبية تحتاج عادة قبل الطب. الهندسة تحتاج قبل الهندسة — صفحة البرنامج الرسمية هي الحاسمة."],
    options: [
      { id: "pre-medical", icon: Stethoscope, label: ["Pre-Medical (Bio, Chem, Physics)", "Pre-Medical (Bio, Chem, Physics)", "پری میڈیکل", "قبل الطب"] },
      { id: "pre-engineering", icon: Wrench, label: ["Pre-Engineering (Maths, Physics, Chem)", "Pre-Engineering (Maths, Physics, Chem)", "پری انجینئرنگ", "قبل الهندسة"] },
      { id: "ics", icon: Cpu, label: ["ICS / Computer Science", "ICS / Computer Science", "آئی سی ایس / کمپیوٹر سائنس", "ICS / علوم حاسوب"] },
      { id: "commerce", icon: Briefcase, label: ["Commerce / Business", "Commerce / Business", "کامرس / بزنس", "تجارة / أعمال"] },
      { id: "arts", icon: Palette, label: ["Arts / Humanities / Other", "Arts / Humanities / Doosra", "آرٹس / دیگر", "آداب / أخرى"] },
    ] },
  { id: "marks",
    q: ["Your higher-secondary marks percentage?", "Aap ke higher-secondary marks percentage?", "آپ کے ہائر سیکنڈری نمبر فیصد؟", "نسبة درجات الثانوية العليا الخاصة بك؟"],
    help: ["Choose your band. Universities asking more than your band will NOT be shown.", "Apna band choose karein. Aap ke band se zyada mangne wali universities NAHI dikhayenge.", "اپنا بینڈ منتخب کریں۔ آپ کے بینڈ سے زیادہ مانگنے والی یونیورسٹیاں نہیں دکھائیں گے۔", "اختر نطاقك. لن نعرض جامعات تطلب أكثر من نطاقك."],
    options: [
      { id: "m90", icon: Crown, label: ["90% or above", "90% ya zyada", "90٪ یا زیادہ", "90٪ أو أكثر"] },
      { id: "m80", icon: Sparkles, label: ["80–89%", "80–89%", "80–89٪", "80–89٪"] },
      { id: "m70", icon: CheckCircle2, label: ["70–79%", "70–79%", "70–79٪", "70–79٪"] },
      { id: "m60", icon: CheckCircle2, label: ["60–69%", "60–69%", "60–69٪", "60–69٪"] },
      { id: "m50", icon: BookOpen, label: ["50–59%", "50–59%", "50–59٪", "50–59٪"] },
      { id: "m40", icon: BookOpen, label: ["Below 50%", "50% se kam", "50٪ سے کم", "أقل من 50٪"] },
    ] },
  { id: "gpa",
    q: ["Your GPA / CGPA — or your percentage?", "Aap ka GPA / CGPA — ya aap ki percentage?", "آپ کا GPA / CGPA — یا آپ کی فیصد؟", "معدلك GPA — أو نسبتك المئوية؟"],
    help: ["Choose the closest band. Many countries use percentage or a 10-point scale instead of 4.0 — the percentage in each option is the closest match. Universities asking a higher GPA will NOT be shown.",
           "Sab se qareeb wala band choose karein. Bohat se mulkon mein 4.0 ki jagah percentage ya 10-point scale hota hai — har option mein percentage sab se qareeb match hai. Zyada GPA mangne wali universities NAHI dikhayenge.",
           "قریب ترین بینڈ منتخب کریں۔ بہت سے ممالک میں 4.0 کی جگہ فیصد یا 10 پوائنٹ اسکیل ہوتا ہے۔ زیادہ GPA مانگنے والی یونیورسٹیاں نہیں دکھائیں گے۔",
           "اختر النطاق الأقرب. بلدان كثيرة تستخدم النسبة المئوية أو مقياس 10 بدلاً من 4.0. لن نعرض جامعات تطلب معدلاً أعلى."],
    options: [
      { id: "g35", icon: Crown, label: ["3.5 – 4.0 (about 85% or above)", "3.5 – 4.0 (lagbhag 85% ya zyada)", "3.5 – 4.0 (تقریباً 85٪ یا زیادہ)", "3.5 – 4.0 (حوالي 85٪ أو أكثر)"] },
      { id: "g30", icon: Sparkles, label: ["3.0 – 3.49 (about 75–84%)", "3.0 – 3.49 (lagbhag 75–84%)", "3.0 – 3.49 (تقریباً 75–84٪)", "3.0 – 3.49 (حوالي 75–84٪)"] },
      { id: "g25", icon: CheckCircle2, label: ["2.5 – 2.99 (about 65–74%)", "2.5 – 2.99 (lagbhag 65–74%)", "2.5 – 2.99 (تقریباً 65–74٪)", "2.5 – 2.99 (حوالي 65–74٪)"] },
      { id: "g20", icon: BookOpen, label: ["Below 2.5 (below about 65%)", "2.5 se kam (lagbhag 65% se kam)", "2.5 سے کم (تقریباً 65٪ سے کم)", "أقل من 2.5 (أقل من حوالي 65٪)"] },
    ] },
  { id: "ieltsDone",
    q: ["Have you done IELTS?", "Kya aap ne IELTS kiya hai?", "کیا آپ نے IELTS کیا ہے؟", "هل أجريت IELTS؟"],
    help: ["Honest answer only — we match universities to it.", "Sachha jawab dein — hum universities usi hisaab se match karenge.", "سچا جواب دیں — ہم یونیورسٹیاں اسی حساب سے ملائیں گے۔", "إجابة صادقة فقط — سنطابق الجامعات معها."],
    options: [
      { id: "yes", icon: CheckCircle2, label: ["Yes, I have IELTS", "Haan, mera IELTS hai", "ہاں، میرا IELTS ہے", "نعم، لدي IELTS"] },
      { id: "no", icon: BookOpen, label: ["No IELTS yet", "Abhi IELTS nahi", "ابھی IELTS نہیں", "لا IELTS بعد"] },
      { id: "other", icon: Globe2, label: ["TOEFL / PTE / Duolingo / other English test done", "TOEFL / PTE / Duolingo / doosra English test diya hai", "TOEFL / PTE / Duolingo / دوسرا انگریزی ٹیسٹ دیا ہے", "أجريت TOEFL / PTE / Duolingo / اختبار إنجليزية آخر"] },
      { id: "planned", icon: CalendarClock, label: ["I will do IELTS soon", "Jald IELTS karunga/karungi", "جلد IELTS کروں گا/گی", "سأجري IELTS قريباً"] },
    ] },
  { id: "ieltsBand",
    q: ["Your IELTS overall band score?", "Aap ka IELTS overall band score?", "آپ کا IELTS مجموعی بینڈ؟", "درجة IELTS العامة الخاصة بك؟"],
    help: ["Universities asking a higher band will NOT be shown.", "Zyada band mangne wali universities NAHI dikhayenge.", "زیادہ بینڈ مانگنے والی یونیورسٹیاں نہیں دکھائیں گے۔", "لن نعرض جامعات تطلب درجة أعلى."],
    options: [
      { id: "b75", icon: Crown, label: ["7.5 or above", "7.5 ya zyada", "7.5 یا زیادہ", "7.5 أو أكثر"] },
      { id: "b70", icon: Sparkles, label: ["7.0", "7.0", "7.0", "7.0"] },
      { id: "b65", icon: CheckCircle2, label: ["6.5", "6.5", "6.5", "6.5"] },
      { id: "b60", icon: CheckCircle2, label: ["6.0", "6.0", "6.0", "6.0"] },
      { id: "b55", icon: BookOpen, label: ["5.5", "5.5", "5.5", "5.5"] },
      { id: "b50", icon: BookOpen, label: ["5.0 or below", "5.0 ya kam", "5.0 یا کم", "5.0 أو أقل"] },
    ] },
  { id: "ieltsPref",
    q: ["IELTS or non-IELTS universities?", "IELTS wali ya non-IELTS universities?", "IELTS والی یا بغیر IELTS یونیورسٹیاں؟", "جامعات بـIELTS أم بدون IELTS؟"],
    help: ["Non-IELTS only = we hide every route that requires IELTS.", "Sirf non-IELTS = IELTS mangne wala har route chhupa denge.", "صرف بغیر IELTS = IELTS مانگنے والا ہر راستہ چھپا دیں گے۔", "بدون IELTS فقط = نخفي كل مسار يتطلب IELTS."],
    options: [
      { id: "non-ielts", icon: ShieldCheck, label: ["Non-IELTS only — no IELTS", "Sirf non-IELTS — IELTS nahi", "صرف بغیر IELTS", "بدون IELTS فقط"] },
      { id: "ielts-ok", icon: CheckCircle2, label: ["IELTS is fine for me", "IELTS mere liye theek hai", "IELTS میرے لیے ٹھیک ہے", "IELTS مناسب لي"] },
      { id: "both", icon: Globe2, label: ["Show both", "Dono dikhayein", "دونوں دکھائیں", "أرني كليهما"] },
    ] },
  /* Required-tests check (25 Dec 2026): ask first which tests the
     person has taken, with scores — then show only eligible
     options. HAT/USAT is Pakistan-only; everyone else is asked
     about their own country's national test instead. */
  { id: "hatUsat",
    q: ["Required tests check — have you taken the HEC test (HAT / USAT)? [Pakistan only]", "Required tests check — kya aap ne HEC test (HAT / USAT) diya hai? [Sirf Pakistan]", "لازمی ٹیسٹ چیک — کیا آپ نے HEC ٹیسٹ (HAT / USAT) دیا ہے؟ [صرف پاکستان]", "فحص الاختبارات المطلوبة — هل أجريت اختبار HEC (HAT / USAT)؟ [باكستان فقط]"],
    help: ["Some Pakistan/HEC scholarships require it: USAT for Bachelor, HAT for Master/PhD, minimum 50/100. Choose the test for your level. Routes needing a test you have not taken will be hidden or clearly marked — never shown as eligible.",
           "Kuch Pakistan/HEC scholarships mein yeh lazmi hai: Bachelor ke liye USAT, Master/PhD ke liye HAT, minimum 50/100. Apnay level ka test choose karein. Jin routes ko woh test chahiye jo aap ne nahi diya, woh chhupaye jayenge ya saaf mark honge — eligible kabhi nahi dikhayenge.",
           "کچھ پاکستان/HEC اسکالرشپس میں یہ لازم ہے: بیچلر کے لیے USAT، ماسٹر/پی ایچ ڈی کے لیے HAT، کم از کم 50/100۔ اپنے لیول کا ٹیسٹ منتخب کریں۔",
           "بعض منح باكستان/HEC تتطلبه: USAT للبكالوريوس، HAT للماجستير/الدكتوراه، بحد أدنى 50/100. اختر اختبار مستواك."],
    options: [
      { id: "hat", icon: CheckCircle2, label: ["Yes — HAT taken (Master/PhD)", "Haan — HAT diya hai (Master/PhD)", "ہاں — HAT دیا ہے (ماسٹر/پی ایچ ڈی)", "نعم — أجريت HAT"] },
      { id: "usat", icon: CheckCircle2, label: ["Yes — USAT taken (Bachelor)", "Haan — USAT diya hai (Bachelor)", "ہاں — USAT دیا ہے (بیچلر)", "نعم — أجريت USAT"] },
      { id: "planned", icon: CalendarClock, label: ["I will take it soon", "Jald dunga/dungi", "جلد دوں گا/گی", "سأجريه قريباً"] },
      { id: "none", icon: BookOpen, label: ["Not taken yet", "Abhi nahi diya", "ابھی نہیں دیا", "لم أجره بعد"] },
    ] },
  { id: "hatUsatScore",
    q: ["Your HAT / USAT score (out of 100)?", "Aap ka HAT / USAT score (100 mein se)?", "آپ کا HAT / USAT اسکور (100 میں سے)؟", "درجتك في HAT / USAT (من 100)؟"],
    help: ["HEC routes in our catalogue need minimum 50/100; one route states HAT 60%+. Below the stated score, that route is hidden until you retake.",
           "Hamary catalogue ke HEC routes ko minimum 50/100 chahiye; ek route mein HAT 60%+ likha hai. Stated score se kam ho to woh route dobara test tak chhupaya jayega.",
           "ہمارے کیٹلاگ کے HEC راستوں کو کم از کم 50/100 چاہیے؛ ایک راستے میں HAT 60%+ لکھا ہے۔",
           "مسارات HEC في كتالوجنا تحتاج 50/100 على الأقل؛ ومسار واحد يذكر HAT 60%+."],
    options: [
      { id: "s60", icon: Crown, label: ["60 or above", "60 ya zyada", "60 یا زیادہ", "60 أو أكثر"] },
      { id: "s50", icon: CheckCircle2, label: ["50–59", "50–59", "50–59", "50–59"] },
      { id: "below", icon: BookOpen, label: ["Below 50", "50 se kam", "50 سے کم", "أقل من 50"] },
    ] },
  { id: "nationalTest",
    q: ["Required tests check — have you taken your own country's national / entrance test, if your country or scholarship asks one?", "Required tests check — kya aap ne apnay mulk ka national / entrance test diya hai, agar aap ka mulk ya scholarship mangta hai?", "لازمی ٹیسٹ چیک — کیا آپ نے اپنے ملک کا قومی / داخلہ ٹیسٹ دیا ہے، اگر آپ کا ملک یا اسکالرشپ مانگتا ہے؟", "فحص الاختبارات المطلوبة — هل أجريت الاختبار الوطني / اختبار القبول في بلدك، إن كان بلدك أو المنحة يطلبه؟"],
    help: ["Every country is different: some scholarships are nominated through a national test in your own country. Pakistan's HAT/USAT does not apply to you. If your route needs a national test you have not taken, it will be marked clearly — check your own country's official scholarship page.",
           "Har mulk alag hai: kuch scholarships apnay mulk ke national test se nominate hoti hain. Pakistan ka HAT/USAT aap par apply nahi hota. Agar aap ke route ko national test chahiye jo aap ne nahi diya, woh saaf mark hoga — apnay mulk ki official scholarship page check karein.",
           "ہر ملک الگ ہے: کچھ اسکالرشپس اپنے ملک کے قومی ٹیسٹ سے نامزد ہوتی ہیں۔ پاکستان کا HAT/USAT آپ پر لاگو نہیں ہوتا۔",
           "كل بلد مختلف: بعض المنح تُرشَّح عبر اختبار وطني في بلدك. اختبار باكستان HAT/USAT لا ينطبق عليك."],
    options: [
      { id: "yes", icon: CheckCircle2, label: ["Yes — taken", "Haan — diya hai", "ہاں — دیا ہے", "نعم — أجريته"] },
      { id: "planned", icon: CalendarClock, label: ["I will take it soon", "Jald dunga/dungi", "جلد دوں گا/گی", "سأجريه قريباً"] },
      { id: "no", icon: BookOpen, label: ["Not taken yet", "Abhi nahi diya", "ابھی نہیں دیا", "لم أجره بعد"] },
      { id: "not-sure", icon: CircleHelp, label: ["Not sure / my country does not ask", "Pata nahi / mera mulk nahi mangta", "پتا نہیں / میرا ملک نہیں مانگتا", "غير متأكد / بلدي لا يطلبه"] },
    ] },
  { id: "greTest",
    q: ["Have you taken the GRE test?", "Kya aap ne GRE test diya hai?", "کیا آپ نے GRE ٹیسٹ دیا ہے؟", "هل أجريت اختبار GRE؟"],
    help: ["Some scholarships/programmes require GRE (for example Fulbright: 145+ in each section). Routes needing GRE you have not taken will be hidden or clearly marked.",
           "Kuch scholarships/programmes GRE mangte hain (masalan Fulbright: har section 145+). Jin routes ko GRE chahiye jo aap ne nahi diya, woh chhupaye jayenge ya saaf mark honge.",
           "کچھ اسکالرشپس/پروگرامز GRE مانگتے ہیں (مثلاً فل برائٹ: ہر سیکشن 145+)۔",
           "بعض المنح/البرامج تتطلب GRE (مثلاً فولبرايت: 145+ في كل قسم)."],
    options: [
      { id: "yes", icon: CheckCircle2, label: ["Yes — GRE taken", "Haan — GRE diya hai", "ہاں — GRE دیا ہے", "نعم — أجريت GRE"] },
      { id: "planned", icon: CalendarClock, label: ["I will take GRE soon", "Jald GRE dunga/dungi", "جلد GRE دوں گا/گی", "سأجري GRE قريباً"] },
      { id: "none", icon: BookOpen, label: ["No GRE yet", "Abhi GRE nahi", "ابھی GRE نہیں", "لا GRE بعد"] },
    ] },
  { id: "greScore",
    q: ["Your GRE score?", "Aap ka GRE score?", "آپ کا GRE اسکور؟", "درجتك في GRE؟"],
    help: ["Choose the closest. Fulbright states 145+ in EACH section; one HEC route states GRE 300+ total.",
           "Sab se qareeb wala choose karein. Fulbright har section mein 145+ mangta hai; ek HEC route GRE 300+ total mangta hai.",
           "قریب ترین منتخب کریں۔ فل برائٹ ہر سیکشن میں 145+ مانگتا ہے؛ ایک HEC راستہ GRE 300+ کل مانگتا ہے۔",
           "اختر الأقرب. فولبرايت يتطلب 145+ في كل قسم؛ ومسار HEC واحد يتطلب GRE 300+ إجمالاً."],
    options: [
      { id: "g300", icon: Crown, label: ["300+ total", "300+ total", "300+ کل", "300+ إجمالاً"] },
      { id: "g145", icon: CheckCircle2, label: ["145+ in each section (below 300 total)", "Har section 145+ (total 300 se kam)", "ہر سیکشن 145+ (کل 300 سے کم)", "145+ في كل قسم (أقل من 300 إجمالاً)"] },
      { id: "below", icon: BookOpen, label: ["Below 145 in a section", "Ek section mein 145 se kam", "ایک سیکشن میں 145 سے کم", "أقل من 145 في قسم"] },
    ] },
  { id: "gmatSat",
    q: ["Have you taken GMAT or SAT?", "Kya aap ne GMAT ya SAT diya hai?", "کیا آپ نے GMAT یا SAT دیا ہے؟", "هل أجريت GMAT أو SAT؟"],
    help: ["Some business/freshman programmes ask GMAT/SAT. The exact programme page decides the score — we mark those routes clearly.",
           "Kuch business/freshman programmes GMAT/SAT mangte hain. Exact score programme page tay karta hai — hum woh routes saaf mark karte hain.",
           "کچھ بزنس/فریش مین پروگرامز GMAT/SAT مانگتے ہیں۔ درست اسکور پروگرام صفحہ طے کرتا ہے۔",
           "بعض برامج الأعمال/السنة الأولى تتطلب GMAT/SAT. صفحة البرنامج الدقيقة تحدد الدرجة."],
    options: [
      { id: "gmat", icon: CheckCircle2, label: ["GMAT taken", "GMAT diya hai", "GMAT دیا ہے", "أجريت GMAT"] },
      { id: "sat", icon: CheckCircle2, label: ["SAT taken", "SAT diya hai", "SAT دیا ہے", "أجريت SAT"] },
      { id: "both", icon: Crown, label: ["Both GMAT and SAT taken", "GMAT aur SAT dono diye hain", "GMAT اور SAT دونوں دیے ہیں", "أجريت GMAT وSAT"] },
      { id: "planned", icon: CalendarClock, label: ["I will take it soon", "Jald dunga/dungi", "جلد دوں گا/گی", "سأجريه قريباً"] },
      { id: "none", icon: BookOpen, label: ["Neither yet", "Abhi dono nahi", "ابھی دونوں نہیں", "لا أي منهما بعد"] },
    ] },
  { id: "otherLanguageTest",
    q: ["Have you taken another language test (German, French, Chinese HSK, Korean TOPIK, Japanese JLPT, etc.)?", "Kya aap ne doosri zaban ka test diya hai (German, French, Chinese HSK, Korean TOPIK, Japanese JLPT waghera)?", "کیا آپ نے دوسری زبان کا ٹیسٹ دیا ہے (جرمن، فرانسیسی، چینی HSK، کورین TOPIK، جاپانی JLPT وغیرہ)؟", "هل أجريت اختبار لغة أخرى (الألمانية، الفرنسية، HSK الصينية، TOPIK الكورية، JLPT اليابانية، إلخ)؟"],
    help: ["Programmes taught in the local language ask its test: TestDaF/DSH/Goethe (German), DELF/DALF/TCF (French), HSK (Chinese), TOPIK (Korean), JLPT (Japanese), DELE (Spanish) and similar. English-taught programmes ask English proof instead.",
           "Local zaban mein parhaye janay walay programmes us ka test mangte hain: TestDaF/DSH/Goethe (German), DELF/DALF/TCF (French), HSK (Chinese), TOPIK (Korean), JLPT (Japanese), DELE (Spanish) waghera. English-taught programmes English proof mangte hain.",
           "مقامی زبان میں پڑھائے جانے والے پروگرامز اس کا ٹیسٹ مانگتے ہیں: TestDaF/DSH/Goethe (جرمن)، DELF/DALF/TCF (فرانسیسی)، HSK (چینی)، TOPIK (کورین)، JLPT (جاپانی)، DELE (ہسپانوی) وغیرہ۔",
           "البرامج المدرّسة باللغة المحلية تتطلب اختبارها: TestDaF/DSH/Goethe (الألمانية)، DELF/DALF/TCF (الفرنسية)، HSK (الصينية)، TOPIK (الكورية)، JLPT (اليابانية)، DELE (الإسبانية) ونحوها."],
    options: [
      { id: "yes", icon: CheckCircle2, label: ["Yes — taken", "Haan — diya hai", "ہاں — دیا ہے", "نعم — أجريته"] },
      { id: "planned", icon: CalendarClock, label: ["I will take it soon", "Jald dunga/dungi", "جلد دوں گا/گی", "سأجريه قريباً"] },
      { id: "no", icon: BookOpen, label: ["Not taken yet", "Abhi nahi diya", "ابھی نہیں دیا", "لم أجره بعد"] },
    ] },
];

/* Funding page (owner orders 21-23 Dec 2026): right after the country
   page (residence/passport), the NEXT page asks the funding type —
   Fully Funded, Partially Funded, Tuition-Free/Tuition Covered,
   Scholarship/Discount, Self-Funded, or all — then field, exact
   sub-field and level. Universities/routes appear ONLY on the Guide
   after that, filtered by country+funding+field+sub-field+level.
   Matching uses the catalogue's verified fundingKind classification;
   a discount or check-official scholarship is never fully funded. */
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
    ["National ID card copy", "National ID card copy", "شناختی کارڈ کی نقل", "نسخة بطاقة الهوية"],
    ["Passport-size photos", "Passport-size photos", "پاسپورٹ سائز تصاویر", "صور بحجم الجواز"],
    ["English test result, if asked (IELTS)", "English test result, agar manga jaye (IELTS)", "انگریزی ٹیسٹ کا نتیجہ، اگر مانگا جائے (IELTS)", "نتيجة اختبار الإنجليزية إن طُلبت (IELTS)"],
  ],
  work: [
    ["Passport (valid 6+ months)", "Passport (6+ mahinay valid)", "پاسپورٹ (6+ مہینے کارآمد)", "جواز سفر (صالح 6+ أشهر)"],
    ["National ID card copy", "National ID card copy", "شناختی کارڈ کی نقل", "نسخة بطاقة الهوية"],
    ["Work experience papers", "Kaam ke tajurbay ke papers", "کام کے تجربے کے کاغذات", "أوراق خبرة العمل"],
    ["Skill certificate / diploma, if you have one", "Skill certificate / diploma, agar hai", "مہارت سرٹیفکیٹ / ڈپلومہ، اگر ہے", "شهادة مهارة / دبلوم إن وجدت"],
    ["Passport-size photos", "Passport-size photos", "پاسپورٹ سائز تصاویر", "صور بحجم الجواز"],
    ["Police character certificate (some countries)", "Police character certificate (kuch mulk)", "پولیس کردار سرٹیفکیٹ (کچھ ممالک)", "شهادة حسن سيرة من الشرطة (بعض الدول)"],
  ],
  visit: [
    ["Passport (valid 6+ months)", "Passport (6+ mahinay valid)", "پاسپورٹ (6+ مہینے کارآمد)", "جواز سفر (صالح 6+ أشهر)"],
    ["National ID card copy", "National ID card copy", "شناختی کارڈ کی نقل", "نسخة بطاقة الهوية"],
    ["Passport-size photos", "Passport-size photos", "پاسپورٹ سائز تصاویر", "صور بحجم الجواز"],
    ["Bank statement / funds proof", "Bank statement / funds proof", "بینک اسٹیٹمنٹ / فنڈز ثبوت", "كشف حساب / إثبات أموال"],
    ["Travel plan + return plan", "Travel plan + wapsi plan", "سفری منصوبہ + واپسی منصوبہ", "خطة سفر + خطة عودة"],
    ["Hotel booking or invitation", "Hotel booking ya invitation", "ہوٹل بکنگ یا دعوت نامہ", "حجز فندق أو دعوة"],
    ["Travel insurance, if required", "Travel insurance, agar lazmi ho", "ٹریول انشورنس، اگر لازم ہو", "تأمين سفر إن لزم"],
  ],
  hajj: [
    ["Passport", "Passport", "پاسپورٹ", "جواز سفر"],
    ["National ID card copy", "National ID card copy", "شناختی کارڈ کی نقل", "نسخة بطاقة الهوية"],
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
  deadlineText: string;
  applicationFee: string;
  documents: string;
  nextStep: string;
  process: string[];
  why: string[];
  missing: string[];
  url: string;
  source: string;
  checked: string;
  /* Compare facts (23 Dec 2026): structured where the catalogue
     states them; absent = the compare table honestly says
     "Check official page" instead of inventing a figure. */
  country?: string;
  fundingType?: string;
  fee?: string;
  english?: string;
  levelField?: string;
  deadline?: string | null;
  deadlineStatus?: string;
  /* No-countdown chip label: institution/course-dependent or
     unconfirmed outer date — never days-left false hope. */
  deadlineChipLabel?: string;
  /* Safety-critical listing warning, rendered bold on the Guide
     card and in compare — never only inside lastDate prose. */
  warning?: string;
  /* Eligibility gate (24 Dec 2026): yes = stated criteria met;
     check = check official page, not confirmed eligible;
     no = only on the honest empty-state card, never an option. */
  eligibility?: EligibilityState;
  /* Filter-chip facts (25 Dec 2026): set only from verified
     catalogue fields; absent = unknown, and unknown is excluded by
     the chip — never shown as free/open/scholarship. */
  scholarship?: boolean;
  fullyFunded?: boolean;
  noFee?: boolean;
  /* Required tests check (25 Dec 2026): which tests this option
     requires / may require / does not require, nationality-aware. */
  requiredTests?: RequiredTest[];
  /* Work related-field tier (27 Dec 2026): exact work first, then
     related same-field jobs labelled as such, then general
     channels. Absent = no trade selection to tier against. */
  matchTier?: JobMatchTier;
  matchLabel?: string;
  /* Multi-field (27 Dec 2026): ticked course/work ids this card
     matches exactly (empty = related same-field only), so the
     Guide can label each card with its field and filter by one
     ticked field or all together. */
  matchFields?: string[];
  /* Ticked ids this card belongs under for the field filter:
     exact matches plus ticked fields it is related to. */
  filterFields?: string[];
  /* Best Match across ALL ticked fields: the top eligible card
     that matches the most ticked courses (study/work). */
  bestMatch?: boolean;
}

/* Full step-by-step process shown on the separate Guide page for every
   option (owner order 21 Dec 2026). Catalogue routes use their own
   verified steps; these are the safe official-channel steps. */
/* Verified official guide link for a destination, when we have one
   loaded (visa-data GUIDES, checked 16–17 Dec 2026). Generic roadmap
   cards use it so the Guide still carries a real official link;
   destinations without a guide stay link-less and say so. */
function officialGuideLink(dest: string): { url: string; label: string; checked: string } | null {
  const g = GUIDES.find((x) => x.destination === dest);
  const first = g?.links[0];
  return g && first ? { url: first.url, label: first.label, checked: g.lastChecked } : null;
}

function officialProcess(t: (q: Quad) => string, first?: string, hasUrl = true): string[] {
  return [
    ...(first ? [first] : []),
    hasUrl
      ? t(["Open the official website below and create your own account there. Never use an agent's account or email.",
       "Neeche official website kholein aur wahan apna account khud banayein. Agent ka account ya email kabhi use na karein.",
       "نیچے سرکاری ویب سائٹ کھولیں اور وہاں اپنا اکاؤنٹ خود بنائیں۔ ایجنٹ کا اکاؤنٹ یا ای میل کبھی استعمال نہ کریں۔",
       "افتح الموقع الرسمي أدناه وأنشئ حسابك بنفسك هناك. لا تستخدم حساب وكيل أو بريده أبداً."])
      : t(["No official link is loaded for this exact option yet, so type the official university / government / embassy address yourself — never use a link an agent sends you. Create your own account there; never use an agent's account or email.",
       "Is exact option ke liye abhi official link load nahi hai, is liye official university / government / embassy ka address khud type karein — agent ka bheja link kabhi use na karein. Wahan apna account khud banayein; agent ka account ya email kabhi use na karein.",
       "اس درست آپشن کے لیے ابھی سرکاری لنک لوڈ نہیں ہے، اس لیے سرکاری یونیورسٹی / حکومت / سفارت خانے کا پتہ خود لکھیں — ایجنٹ کا بھیجا لنک کبھی استعمال نہ کریں۔ وہاں اپنا اکاؤنٹ خود بنائیں۔",
       "لا رابط رسمي محمّل لهذا الخيار الدقيق بعد، فاكتب عنوان الجامعة/الحكومة/السفارة الرسمي بنفسك — لا تستخدم رابطاً يرسله وكيل. أنشئ حسابك بنفسك هناك."]),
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


/* Eligibility verdicts live in ./eligibility (shared by Guide,
   spotlight, catalogue, universities and scan matches): stated
   criteria not met = hidden; unknown criteria = "check official
   page", never invented eligibility. */


/* Destination-scope every rendered card string (27 Dec 2026):
   sentences naming a third country are dropped, so a China Guide
   can never carry another country's route text. Origin countries
   (the user's own residence/passport) stay allowed. */
function scopeResultText(r: EasyResult, door: string, dest: string, ctx: GlobalContext, t: (q: Quad) => string): EasyResult {
  if (!dest) return r;
  const origin = [ctx.residence, ctx.nationality].filter(Boolean).join(",");
  const sc = (x?: string) => x === undefined ? x : scopeTextToDestination(x, door, dest, origin);
  const scArr = (xs?: string[]) => xs?.map((x) => scopeTextToDestination(x, door, dest, origin)).filter(Boolean);
  /* A link that itself names a third country (e.g. a Pakistan-only
     programme page shown to another nationality) is swapped for
     the destination's verified official guide link, or removed. */
  const allowed = new Set([dest, ctx.residence, ctx.nationality].filter(Boolean));
  if (door === "hajj") allowed.add("Saudi Arabia");
  const urlBad = r.url ? mentionedCountries(r.url).some((c) => !allowed.has(c)) : false;
  const guideUrl = officialGuideLink(dest)?.url ?? "";
  const url = urlBad ? (mentionedCountries(guideUrl).some((c) => !allowed.has(c)) ? "" : guideUrl) : r.url;
  /* Empty-string fallbacks (100-demo-user test 30 Dec 2026): the
     scope scrubber can remove a whole fragment (e.g. a multi-country
     Erasmus deadline naming other countries), leaving "" — the card
     must still show honest deadline/fee text, never a blank. */
  const process = scArr(r.process) ?? [];
  return { ...r, url, title: sc(r.title) || r.title,
    canApply: sc(r.canApply) || "Check who can apply on the official page for your nationality.",
    cost: sc(r.cost) || "Check the exact cost on the official page before paying anyone.",
    lastDate: sc(r.lastDate) || "Check the exact last date on the official page.",
    documents: sc(r.documents) || "Check the exact document list on the official page for your nationality.",
    nextStep: sc(r.nextStep) || "Open the official page below and confirm eligibility, deadline and fee for your nationality before paying anything.",
    process: process.length >= 3 ? process : officialProcess(t, undefined, !!url),
    why: scArr(r.why) ?? [], missing: scArr(r.missing) ?? [],
    source: sc(r.source) || r.source, warning: sc(r.warning), fee: sc(r.fee),
    deadlineText: sc(r.deadlineText) || "No single confirmed deadline here — check the official page for your exact programme/route and nationality.",
    applicationFee: sc(r.applicationFee) || "Exact applying fee not confirmed here — check the official page before paying.", english: sc(r.english),
    levelField: sc(r.levelField), fundingType: sc(r.fundingType), matchLabel: sc(r.matchLabel),
    requiredTests: r.requiredTests?.map((x) => ({ ...x,
      name: scopeTextToDestination(x.name, door, dest, origin) || x.name,
      detail: scopeTextToDestination(x.detail, door, dest, origin) })).filter((x) => x.detail) };
}

export function studyResults(answers: Record<string, string>, t: (q: Quad) => string, lang: Lang, ctx: GlobalContext): EasyResult[] {
  // No degree selection (owner order 21 Dec 2026): universities are
  // arranged by field, and each route card shows its own levels.
  const field = answers.field ?? "all";
  const subfield = answers.subfield ?? "";
  /* Multi-field: every ticked exact course (CS + IT + Software…)
     matches together; each card is labelled with the ticked
     course(s) it matches, exact first, related after. */
  const tickedSubs = exactSubfieldsOf(subfield);
  const subLabel = tickedSubs.map((id) => subLabelFor("study", id, lang)).join(" + ");
  const matchedSubs = (x: StudyListing) => listingMatchedSubfields(x, subfield);
  const exactSub = (x: StudyListing) => matchedSubs(x).length > 0;
  const fieldMatch = (s: StudyListing) => listingMatchesFieldSelection(s, field, subfield);
  const dest = ctx.destination !== "any" ? ctx.destination : (answers.country && answers.country !== "any" ? answers.country : "");
  const scored = STUDY
    .filter((s) => s.id !== "maeci-italy" && (!s.status || s.status === "open") && !isFullyExpired(s)) // closed / not-open / deadline-expired routes are never shown as apply-able
    // A route whose own eligibility is for Pakistani nationals only is not
    // shown as apply-able to another nationality — their country may have
    // its own route on the same official site.
    .filter((s) => ctx.nationality === "Pakistan" || !isPakistanOnlyText(`${s.title} ${s.eligibility}`))
    .filter((s) => studyCountryInScope(s.country, dest))
    // Funding type chosen right after the country decides what shows:
    // Fully Funded never shows a discount/self-funded route, and so on.
    .filter((s) => fundingMatches(answers.funding, s))
    // Owner orders 22 + 27 Dec 2026: a selected field shows ONLY that
    // field family's routes (Medical -> only medical, IT/CS -> only
    // IT/CS); an exact sub-field (e.g. Computer Science) shows exact
    // routes first, then every related course in the same field
    // (Software, AI, Data, Cyber…) labelled related — never another
    // field, and never an empty list just because the exact course
    // is not verified here.
    .filter((s) => fieldMatch(s))
    // Owner order 22 Dec 2026: the chosen level (BS/MS/PhD/Diploma…)
    // also hard-filters — only routes stating that level show.
    .filter((s) => listingMatchesLevel(s, answers.level))
    .map((s) => {
      let score = 0;
      const why: string[] = [];
      const missing: string[] = [];
      why.push(t([`Level match: you chose ${LEVEL_LABELS[answers.level ?? "all"] ?? "All levels"}; this route states: ${s.level}. Choose the exact programme on the official site.`, `Level match: aap ne ${LEVEL_LABELS[answers.level ?? "all"] ?? "All levels"} choose kiya; is route mein likha hai: ${s.level}. Exact programme official site par choose karein.`, `لیول میل: آپ نے ${LEVEL_LABELS[answers.level ?? "all"] ?? "All levels"} منتخب کیا؛ اس راستے میں لکھا ہے: ${s.level}۔ درست پروگرام سرکاری ویب سائٹ پر منتخب کریں۔`, `تطابق المستوى: اخترت ${LEVEL_LABELS[answers.level ?? "all"] ?? "All levels"}؛ هذا المسار يذكر: ${s.level}. اختر البرنامج الدقيق في الموقع الرسمي.`]));
      const tier = listingMatchTier(s, field, subfield);
      const matched = matchedSubs(s);
      const matchedLabel = matched.map((id) => subLabelFor("study", id, lang)).join(" + ");
      if (!parseSelection(field).includes("all") && fieldMatch(s) && tier === "exact") { score += 4; why.push(t(["Your field is available here (checked on the official site).", "Aap ki field yahan mojood hai (official site par check kiya gaya).", "آپ کی فیلڈ یہاں موجود ہے (سرکاری ویب سائٹ پر چیک کیا گیا)۔", "مجالك متوفر هنا (تم التحقق في الموقع الرسمي)."])); }
      /* Best Match across ticked fields: matching more of the
         ticked exact courses ranks higher. */
      if (subLabel && exactSub(s)) { score += 3 * matched.length; why.push(t([`Your exact course${matched.length > 1 ? "s" : ""} — ${matchedLabel} — ${matched.length > 1 ? "are" : "is"} named in the official programme list for this option. Exact course options are shown first.`, `Aap ka exact course — ${matchedLabel} — is option ki official programme list mein naam ke saath hai. Exact course walay options sab se pehle dikhaye jatay hain.`, `آپ کا درست کورس — ${matchedLabel} — اس آپشن کی سرکاری پروگرام فہرست میں نام کے ساتھ ہے۔ درست کورس والے آپشنز سب سے پہلے دکھائے جاتے ہیں۔`, `برنامجك الدقيق — ${matchedLabel} — مذكور بالاسم في قائمة البرامج الرسمية لهذا الخيار. خيارات البرنامج الدقيق تظهر أولاً.`])); }
      else if (subLabel) { score += 1; why.push(t([`Related course in your same field: the exact ${subLabel} course is not verified for this option, but a related course from the same field family is (see Level / field on this card). If going abroad in your own field matters most, this is a real same-field option — choose the exact programme on the official site.`, `Aap ki usi field ka related course: exact ${subLabel} course is option ke liye verified nahi hai, lekin usi field family ka related course verified hai (is card par Level / field dekhein). Agar apni field mein bahir jana sab se ahem hai to yeh asal same-field option hai — exact programme official site par choose karein.`, `آپ کی اسی فیلڈ کا متعلقہ کورس: درست ${subLabel} کورس اس آپشن کے لیے تصدیق شدہ نہیں، لیکن اسی فیلڈ خاندان کا متعلقہ کورس تصدیق شدہ ہے۔ اگر اپنی فیلڈ میں بیرون ملک جانا سب سے اہم ہے تو یہ اصل ہم فیلڈ آپشن ہے — درست پروگرام سرکاری ویب سائٹ پر منتخب کریں۔`, `برنامج مرتبط في مجالك نفسه: برنامج ${subLabel} الدقيق غير موثّق لهذا الخيار، لكن برنامجاً مرتبطاً من عائلة المجال نفسها موثّق. إن كان السفر في مجالك هو الأهم فهذا خيار حقيقي في المجال نفسه — اختر البرنامج الدقيق في الموقع الرسمي.`]));
        missing.push(t([`This is a related same-field option, not proof that the exact ${subLabel} programme is offered or funded here — confirm the exact programme on the official programme finder before applying.`, `Yeh related same-field option hai, yeh saboot nahi ke exact ${subLabel} programme yahan offered ya funded hai — apply karne se pehle official programme finder par exact programme confirm karein.`, `یہ متعلقہ ہم فیلڈ آپشن ہے، یہ ثبوت نہیں کہ درست ${subLabel} پروگرام یہاں پیش یا فنڈ ہوتا ہے — اپلائی سے پہلے سرکاری پروگرام فائنڈر پر درست پروگرام تصدیق کریں۔`, `هذا خيار مرتبط في المجال نفسه، وليس دليلاً على أن برنامج ${subLabel} الدقيق يُقدَّم أو يُموَّل هنا — أكّد البرنامج الدقيق في مكتشف البرامج الرسمي قبل التقديم.`])); }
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
  /* Eligibility: hide every route whose stated criteria the person
     does not meet; eligible first, check-official after. */
  const eligActive = !!answers.qual;
  const withVerdict = scored.map((x) => ({ ...x, verdict: studyEligibility(x.s, answers, t, { preferences: true, nationality: ctx.nationality }) }));
  const eligible = withVerdict.filter((x) => x.verdict.state === "yes");
  const checkFirst = withVerdict.filter((x) => x.verdict.state === "check");
  const hiddenCount = withVerdict.length - eligible.length - checkFirst.length;
  // Owner order 29 Dec 2026: a chosen country's universities/routes
  // ALL show (France CS/AI/Data/Cyber included) — the 6-card cap is
  // only for any-country browsing.
  const strong = (dest ? [...eligible, ...checkFirst] : [...eligible, ...checkFirst].slice(0, 6)).map((x) => ({ ...x, why: [...x.verdict.notes, ...x.why], missing: x.verdict.state === "check" ? [t(["Check the official page first — some criteria for this route are not fully stated in our catalogue, so we do not call it confirmed eligible.", "Pehle official page check karein — is route ke kuch criteria catalogue mein mukammal nahi, is liye hum ise confirmed eligible nahi kehte.", "پہلے سرکاری صفحہ چیک کریں — کچھ معیار کیٹلاگ میں مکمل نہیں۔", "تحقق في الصفحة الرسمية أولاً — بعض المعايير غير مذكورة بالكامل في كتالوجنا."]), ...x.missing] : x.missing }));
  // A specific chosen country must never end in an empty screen: show its
  // closest verified routes, or an honest country roadmap when we have
  // no verified route loaded for it yet (never an invented one).
  const picked = strong;
  const levelLabel = answers.level && answers.level !== "all" ? LEVEL_LABELS[answers.level] ?? "" : "";
  const fieldLabel = [subLabel || parseSelection(field).filter((id) => id !== "all").map((id) => t(fieldGroup(id).label)).join(" + "), levelLabel].filter(Boolean).join(" · ");
  if (eligActive && picked.length === 0 && scored.length > 0) {
    return [{
      key: "study-eligibility-none", deadlineText: "No eligible route/deadline is shown for these answers — deadlines differ per university and must be checked on the official programme page.", applicationFee: "No applying fee is confirmed for an ineligible/unshown route — do not pay any agent for admission or a seat.",
      title: t(["No eligible university found for your criteria yet", "Aap ke criteria ke liye abhi koi eligible university nahi mili", "آپ کے معیار کے لیے ابھی کوئی اہل یونیورسٹی نہیں ملی", "لا جامعة مؤهلة لمعاييرك بعد"]),
      canApply: t([
        `${hiddenCount} route(s) were hidden because their stated criteria (qualification, marks/GPA or IELTS) do not match what you told us — we show only universities you can actually apply to. Go Back and change one answer (for example IELTS preference, funding type or country), or improve the missing piece first (IELTS, marks/GPA, previous qualification), then check again. Selection is never guaranteed anywhere.`,
        `${hiddenCount} route(s) chhupaye gaye kyunke un ke stated criteria (qualification, marks/GPA ya IELTS) aap ke jawab se match nahi karte — hum sirf wohi universities dikhate hain jahan aap waqai apply kar sakte hain. Wapas ja kar ek jawab badlein (maslan IELTS preference, funding type ya mulk), ya pehle kami puri karein (IELTS, marks/GPA, pichhli qualification), phir dobara check karein. Selection ki guarantee kahin nahi hoti.`,
        `${hiddenCount} راستے چھپائے گئے کیونکہ ان کے معیار آپ کے جواب سے میل نہیں کھاتے — ہم صرف وہی یونیورسٹیاں دکھاتے ہیں جہاں آپ واقعی اپلائی کر سکتے ہیں۔ واپس جا کر ایک جواب بدلیں یا پہلے کمی پوری کریں۔ انتخاب کی ضمانت کہیں نہیں ہوتی۔`,
        `أُخفي ${hiddenCount} مسار لأن معاييره لا تطابق إجاباتك — نعرض فقط الجامعات التي يمكنك التقديم لها فعلاً. ارجع وغيّر إجابة واحدة أو أكمل النقص أولاً. الاختيار غير مضمون أبداً.`]),
      cost: t(["Do not pay any agent for admission or a seat.", "Admission ya seat ke liye kisi agent ko paisay na dein.", "داخلے یا سیٹ کے لیے کسی ایجنٹ کو پیسے نہ دیں۔", "لا تدفع لوكيل مقابل قبول أو مقعد."]),
      lastDate: t(["Deadlines differ per university — check the official page.", "Har university ki deadline alag hai — official page check karein.", "ہر یونیورسٹی کی آخری تاریخ الگ ہے — سرکاری صفحہ چیک کریں۔", "المواعيد تختلف لكل جامعة — تحقق في الصفحة الرسمية."]),
      documents: t(["Keep passport, certificates and transcripts ready.", "Passport, certificates aur transcripts tayyar rakhein.", "پاسپورٹ، سرٹیفکیٹس اور ٹرانسکرپٹس تیار رکھیں۔", "جهّز الجواز والشهادات وكشوف الدرجات."]),
      nextStep: t(["Go Back, change one answer, and see your eligible list again.", "Wapas jayein, ek jawab badlein, aur eligible list dobara dekhein.", "واپس جائیں، ایک جواب بدلیں، اور اہل فہرست دوبارہ دیکھیں۔", "ارجع، غيّر إجابة واحدة، وانظر قائمة المؤهلة مجدداً."]),
      eligibility: "no" as const,
      why: [t(["Only eligible universities are shown — ineligible ones are hidden, never dressed up as options.", "Sirf eligible universities dikhayi jati hain — ineligible chhupayi jati hain, options bana kar nahi dikhayi jatin.", "صرف اہل یونیورسٹیاں دکھائی جاتی ہیں — نااہل چھپائی جاتی ہیں۔", "تُعرض الجامعات المؤهلة فقط — غير المؤهلة تُخفى."])],
      missing: [], process: officialProcess(t, undefined, false), country: dest || undefined, deadline: null,
      url: "", source: t(["Official university / government channel only", "Sirf official university / government channel", "صرف سرکاری یونیورسٹی / حکومتی چینل", "قناة الجامعة/الحكومة الرسمية فقط"]), checked: "24 Dec 2026",
    }];
  }
  if (dest && picked.length === 0) {
    const guideLink = officialGuideLink(dest);
    return [{
      key: `study-generic-${dest}-${field}-${subfield}-${answers.level ?? ""}`, eligibility: "check" as const, deadlineText: `No verified ${dest} deadline is loaded here — each university/programme sets its own; check the official programme page and apply early.`, applicationFee: `Exact ${dest} applying fee not confirmed here — pay only the fee shown inside the official university/government portal.`,
      title: `${dest} — ${t(["Study", "Parhai (Study)", "پڑھائی (اسٹڈی)", "الدراسة"])}`,
      canApply: t([
        `We do not have a verified ${fundingAnswerLabel(answers.funding, t)}${fieldLabel ? ` ${fieldLabel}` : ""} study route loaded for ${dest} yet — neither the exact course nor any related course from the same field family is verified here, and other fields are never shown for your field, so this list is honestly empty rather than filled with unrelated options. We will not invent fees, deadlines or links. Go Back and choose another funding type or a related course in your field to see other routes in ${dest}. Use the universities in ${dest} shown on this page: open the official university website, find Admissions / Apply, and check your exact programme, teaching language, fees and deadline there.`,
        `Hamary paas abhi ${dest} ke liye verified ${fundingAnswerLabel(answers.funding, t)}${fieldLabel ? ` ${fieldLabel}` : ""} study route load nahi hai — na exact course verified hai, na usi field family ka koi related course, aur doosri fields aap ki field ke liye kabhi nahi dikhayi jatin, is liye yeh list ghair-related options se bharne ke bajaye sach mein khaali hai. Fees, deadlines ya links invent nahi karenge. Wapas ja kar doosri funding type ya apni field ka related course choose karein taake ${dest} ke doosray routes dikhein. Is page par dikhai gayi ${dest} ki universities use karein: official university website kholein, Admissions / Apply dhoondhein, aur apna exact programme, teaching language, fees aur deadline wahan check karein.`,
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
      process: officialProcess(t, undefined, !!guideLink), country: dest, deadline: null,
      requiredTests: [
        { id: "generic-english", name: "English test (IELTS / TOEFL / PTE / Duolingo)", status: "check" as const,
          detail: "English-taught programmes set their own English test and score — check the exact programme page before booking. A test your programme does not name may not count." },
        ...(destinationLanguageTest(dest) ? [destinationLanguageTest(dest)!] : []),
        { id: "generic-aptitude", name: "GRE / GMAT / SAT / entrance test", status: "check" as const,
          detail: "Only if your exact programme asks it — the programme page names the test and score. Never book on an agent's word." },
      ],
      url: guideLink?.url ?? "", source: guideLink?.label ?? t(["Official university / government channel only", "Sirf official university / government channel", "صرف سرکاری یونیورسٹی / حکومتی چینل", "قناة الجامعة/الحكومة الرسمية فقط"]), checked: guideLink?.checked ?? "20 Dec 2026",
    }];
  }
  const bestKey = picked.find((x) => x.verdict.state === "yes" && matchedSubs(x.s).length > 0)?.s.id
    ?? picked.find((x) => matchedSubs(x.s).length > 0)?.s.id;
  return picked.map(({ s, why, missing, verdict }) => scopeResultText({
    matchFields: matchedSubs(s),
    filterFields: tickedSubs.filter((id) =>
      listingMatchTier(s, field, id) !== "none"),
    bestMatch: tickedSubs.length > 1 && s.id === bestKey,
    matchLabel: matchedSubs(s).length
      ? `${t(["Exact course", "Exact course", "درست کورس", "البرنامج الدقيق"])}: ${matchedSubs(s).map((id) => subLabelFor("study", id, lang)).join(" + ")}`
      : tickedSubs.length
        ? t(["Related same-field course", "Related same-field course", "متعلقہ ہم فیلڈ کورس", "برنامج مرتبط في المجال نفسه"])
        : undefined,
    eligibility: verdict.state,
    key: s.id, deadlineText: studyDeadlineFee(s).deadline, applicationFee: studyDeadlineFee(s).applicationFee,
    title: `${displayTitle(s)} — ${s.country}`,
    canApply: firstSentence(s.eligibility),
    cost: `${/^FREE\b/.test(studyDeadlineFee(s).applicationFee) ? t(["Applying is free. ", "Apply free hai. ", "اپلائی مفت ہے۔ ", "التقديم مجاني. "]) : ""}${firstSentence(s.funding)}`,
    lastDate: s.deadlineChipLabel && !laterDeadlineOpen(s)
      ? `${s.deadlineChipLabel}. ${displayDeadlineNote(s)}`
      : effectiveDeadline(s)
        ? `${fmtDate(effectiveDeadline(s) ?? "", localeForLang(lang))}. ${firstSentence(displayDeadlineNote(s))}`
        : `Deadline not confirmed — check official page. ${firstSentence(displayDeadlineNote(s))}`,
    documents: requirementFor(s).documents.join("; "),
    nextStep: s.steps[0] ?? t(["Open the official site below.", "Neeche official site kholein.", "نیچے سرکاری ویب سائٹ کھولیں۔", "افتح الموقع الرسمي أدناه."]),
    process: s.steps.length ? s.steps : officialProcess(t),
    why, missing,
    url: s.url, source: s.source, checked: s.lastChecked,
    country: s.country,
    fundingType: `${FUNDING_LABELS[fundingKind(s)]}${fundingTags(s).length ? ` · ${fundingTags(s).join(", ")}` : ""}`,
    fee: s.tuitionNote ?? (s.budget === "Free to apply"
      ? t(["Free to apply — confirm any programme fee on the official page.", "Apply free hai — programme fee official page par confirm karein.", "اپلائی مفت ہے — پروگرام فیس سرکاری صفحے پر تصدیق کریں۔", "التقديم مجاني — أكّد أي رسوم برنامج في الصفحة الرسمية."])
      : t([`Budget level: ${s.budget}. Exact fee — check official page.`, `Budget level: ${s.budget}. Exact fee — official page check karein.`, `بجٹ سطح: ${s.budget}۔ درست فیس — سرکاری صفحہ دیکھیں۔`, `مستوى الميزانية: ${s.budget}. الرسوم الدقيقة — تحقق من الصفحة الرسمية.`])),
    english: `${requirementFor(s).ieltsAnswer} ${t(["Minimum:", "Minimum:", "کم از کم:", "الحد الأدنى:"])} ${requirementFor(s).ieltsOverall}; ${t(["each module:", "har module:", "ہر ماڈیول:", "كل قسم:"])} ${requirementFor(s).ieltsEachModule}`,
    levelField: `${s.level} · ${[...(s.fieldTags ?? []), ...(s.medicalFields ?? []), ...s.subjects].slice(0, 6).join(", ")}`,
    deadline: effectiveDeadline(s),
    deadlineStatus: effectiveStatus(s),
    deadlineChipLabel: laterDeadlineOpen(s) ? s.laterDeadlineChipLabel : s.deadlineChipLabel,
    scholarship: s.scholarship,
    fullyFunded: fundingKind(s) === "fully-funded",
    noFee: /^FREE\b/.test(studyDeadlineFee(s).applicationFee),
    warning: displayWarning(s),
    requiredTests: studyRequiredTests(s, ctx.nationality),
  }, "study", dest, ctx, t));
}

export function workResults(answers: Record<string, string>, t: (q: Quad) => string, ctx: GlobalContext, lang: Lang = "en"): EasyResult[] {
  /* Work related-field expansion (27 Dec 2026, same rule as
     Study): exact work first, then related jobs in the same work
     family labelled "Related same-field", then general channels.
     Other families never show for the chosen trade. */
  /* Multi-work (27 Dec 2026, same pattern as Study fields): every
     ticked work family + exact work matches together, labelled. */
  const tickedTrades = parseSelection(answers.trade);
  const familyTrades = [...new Set((tickedTrades.length ? tickedTrades : ["other"])
    .flatMap((id) => WORK_TRADE_FAMILIES[id] ?? ["All trades"]))];
  const tickedSubs = parseSelection(answers.subtrade);
  const exactTrades = tickedSubs.length
    ? [...new Set(tickedSubs.flatMap((id) => WORK_SUB_TRADE[id] ?? []))]
    : familyTrades;
  const matchedSubsOf = (j: (typeof JOB_CHANNELS)[number]) =>
    tickedSubs.filter((id) => (WORK_SUB_TRADE[id] ?? []).some((tr) => j.trades.includes(tr)));
  const wanted = familyTrades;
  const dest = ctx.destination !== "any" ? ctx.destination : "";
  const scored = JOB_CHANNELS
    // Pakistan-government channels (BEOE/OEC) are for Pakistani workers;
    // other nationalities get the global channels instead.
    .filter((j) => ctx.nationality === "Pakistan" || !/^(beoe|oec)-/i.test(j.id))
    .filter((j) => !dest || j.countries.includes(dest))
    .map((j) => {
    let score = 0;
    const why: string[] = [];
    const missing: string[] = [];
    const tier = jobMatchTier(j, exactTrades, familyTrades);
    const matched = matchedSubsOf(j);
    if (tier === "exact") { score += 4 + 2 * Math.max(0, matched.length - 1); why.push(t([`Your exact work${matched.length ? ` — ${matched.map((id) => subLabelFor("work", id, lang)).join(" + ")}` : ""} — is listed here.`, `Aap ka exact kaam${matched.length ? ` — ${matched.map((id) => subLabelFor("work", id, lang)).join(" + ")}` : ""} — yahan listed hai.`, `آپ کا درست کام${matched.length ? ` — ${matched.map((id) => subLabelFor("work", id, lang)).join(" + ")}` : ""} — یہاں درج ہے۔`, `عملك الدقيق${matched.length ? ` — ${matched.map((id) => subLabelFor("work", id, lang)).join(" + ")}` : ""} — مدرج هنا.`])); }
    else if (tier === "related") { score += 2; why.push(t(["Related same-field work: your exact work is not listed here, but related work in the same field is. Check the exact job advert on the official list — a related job is not proof your exact work is offered.", "Related same-field kaam: aap ka exact kaam yahan listed nahi, lekin usi field ka related kaam hai. Official list par exact job advert check karein — related job saboot nahi ke exact kaam yahan hai.", "متعلقہ ہم فیلڈ کام: آپ کا درست کام یہاں درج نہیں، لیکن اسی فیلڈ کا متعلقہ کام ہے۔ سرکاری فہرست پر درست نوکری اشتہار چیک کریں۔", "عمل مرتبط في المجال نفسه: عملك الدقيق غير مدرج هنا، لكن عملاً مرتبطاً في المجال نفسه مدرج. تحقق من إعلان الوظيفة الدقيق في القائمة الرسمية."])); }
    else if (tier === "general") { score += 1; }
    if (answers.region === "gulf" && j.region === "Gulf") { score += 3; why.push(t(["It is for Gulf countries — your choice.", "Yeh Gulf mulkon ke liye hai — aap ki pasand.", "یہ گلف ممالک کے لیے ہے — آپ کی پسند۔", "هذا لدول الخليج — اختيارك."])); }
    if (answers.region === "europe" && (j.region === "Europe" || j.countries.includes("Germany") || j.countries.includes("Italy"))) { score += 3; why.push(t(["It is for Europe — your choice.", "Yeh Europe ke liye hai — aap ki pasand.", "یہ یورپ کے لیے ہے — آپ کی پسند۔", "هذا لأوروبا — اختيارك."])); }
    if (answers.region === "korea" && j.countries.includes("South Korea")) { score += 4; why.push(t(["It is for South Korea — your choice.", "Yeh South Korea ke liye hai — aap ki pasand.", "یہ جنوبی کوریا کے لیے ہے — آپ کی پسند۔", "هذا لكوريا الجنوبية — اختيارك."])); }
    if (answers.experience === "none") missing.push(t(["You have no experience yet. Some jobs need experience — check each job carefully, and never pay to “buy” experience papers.", "Aap ko abhi tajurba nahi. Kuch jobs mein tajurba chahiye — har job ghaur se check karein, aur tajurbay ke jhoote papers kabhi na khareedein.", "آپ کو ابھی تجربہ نہیں۔ کچھ نوکریوں میں تجربہ چاہیے — ہر نوکری غور سے چیک کریں، اور تجربے کے جھوٹے کاغذات کبھی نہ خریدیں۔", "لا خبرة لديك بعد. بعض الوظائف تحتاج خبرة — تحقق من كل وظيفة، ولا تشترِ أوراق خبرة مزورة أبداً."]));
    missing.push(firstSentence(j.scamCheck));
    return { j, score, why, missing, tier };
  }).sort((a, b) => b.score - a.score);
  /* Eligibility gate: channels whose stated requirements (trade,
     degree/professional qualification) do not match are hidden;
     offer/language/experience gaps are labelled check-official.
     Eligible first, then check-official. Never fall back to
     ineligible channels to fill the screen. */
  const tierRank = (tier: JobMatchTier) => tier === "exact" ? 0 : tier === "related" ? 1 : 2;
  const gatedWork = scored
    .map((x) => {
      const verdict = workEligibility(x.j, answers, t, { wantedTrades: wanted, nationality: ctx.nationality });
      const generalOnly = x.tier === "general";
      const relatedOnly = x.tier === "related";
      return { ...x, verdict: (generalOnly || relatedOnly) && verdict.state === "yes"
        ? { state: "check" as const, notes: [...verdict.notes, relatedOnly
            ? t(["Related same-field job — your exact work is not listed in this channel, related work in the same field is. The exact job advert must match your trade and qualification; check it on the official list before applying.", "Related same-field job hai — aap ka exact kaam is channel mein listed nahi, usi field ka related kaam hai. Exact job advert aap ke hunar aur qualification se match hona chahiye; apply se pehle official list par check karein.", "متعلقہ ہم فیلڈ نوکری ہے — آپ کا درست کام اس چینل میں درج نہیں، اسی فیلڈ کا متعلقہ کام ہے۔ درست نوکری اشتہار آپ کے ہنر اور تعلیم سے ملنا چاہیے۔", "وظيفة مرتبطة في المجال نفسه — عملك الدقيق غير مدرج في هذه القناة، وعمل مرتبط في المجال نفسه مدرج. يجب أن يطابق إعلان الوظيفة الدقيق مهنتك ومؤهلك."])
            : t(["General channel — the exact job advert must match your trade and qualification. Check it before applying.", "General channel hai — exact job advert aap ke hunar aur qualification se match hona chahiye. Apply se pehle check karein.", "عمومی چینل ہے — درست نوکری اشتہار آپ کے ہنر اور تعلیم سے ملنا چاہیے۔", "قناة عامة — يجب أن يطابق إعلان الوظيفة الدقيق مهنتك ومؤهلك."])] }
        : verdict };
    })
    .filter((x) => x.verdict.state !== "no" && x.tier !== "none" && x.score >= 1)
    .sort((a, b) => tierRank(a.tier) - tierRank(b.tier)
      || (a.verdict.state === b.verdict.state ? b.score - a.score : a.verdict.state === "yes" ? -1 : 1));
  const pickedWork = gatedWork.slice(0, 6);
  if (pickedWork.length === 0 && scored.length > 0) {
    return [{
      key: "work-eligibility-none", eligibility: "no" as const, deadlineText: "No eligible job/deadline is shown for these answers — live official adverts control closing dates.", applicationFee: "Never pay anyone for a job, work permit or offer letter; exact official fee only where a real official listing states it.",
      title: t(["No eligible job channel found for your answers yet", "Aap ke jawabon ke liye abhi koi eligible job channel nahi mila", "آپ کے جوابوں کے لیے ابھی کوئی اہل جاب چینل نہیں ملا", "لا قناة وظائف مؤهلة لإجاباتك بعد"]),
      canApply: t([
        "Channels that do not match your trade or qualification were hidden — we show only work routes you can actually use. Go Back and change one answer (trade, region or country), or improve the missing piece first: a skill/diploma certificate, experience letters, English, or a real employer offer. Never pay anyone for a job or offer letter.",
        "Jo channels aap ke hunar ya qualification se match nahi karte woh chhupaye gaye — hum sirf wohi work routes dikhate hain jo aap waqai use kar sakte hain. Wapas ja kar ek jawab badlein (hunar, region ya mulk), ya pehle kami puri karein: skill/diploma certificate, experience letters, English, ya asal employer offer. Job ya offer letter ke paisay kabhi na dein.",
        "جو چینلز آپ کے ہنر یا تعلیم سے میل نہیں کھاتے وہ چھپائے گئے — ہم صرف وہی ورک راستے دکھاتے ہیں جو آپ واقعی استعمال کر سکتے ہیں۔",
        "أُخفيت القنوات التي لا تطابق مهنتك أو مؤهلك — نعرض فقط مسارات العمل التي يمكنك استخدامها فعلاً."],
      ),
      cost: t(["Never pay anyone for a job, a work permit or an offer letter.", "Job, work permit ya offer letter ke liye kisi ko paisay kabhi na dein.", "نوکری، ورک پرمٹ یا آفر لیٹر کے لیے کسی کو پیسے کبھی نہ دیں۔", "لا تدفع لأحد مقابل وظيفة أو تصريح عمل أو خطاب عرض."]),
      lastDate: t(["Jobs change every day — check again after improving the missing piece.", "Jobs roz badalti hain — kami puri karke dobara check karein.", "نوکریاں روز بدلتی ہیں — کمی پوری کرکے دوبارہ چیک کریں۔", "الوظائف تتغير كل يوم — تحقق مجدداً بعد إكمال النقص."]),
      documents: t(["Passport, national ID card copy, experience papers, skill certificate if you have one, photos.", "Passport, national ID card copy, tajurbay ke papers, skill certificate agar hai, photos.", "پاسپورٹ، شناختی کارڈ نقل، تجربے کے کاغذات، مہارت سرٹیفکیٹ اگر ہے، تصاویر۔", "جواز، نسخة هوية، أوراق خبرة، شهادة مهارة إن وجدت، صور."]),
      nextStep: t(["Go Back, change one answer, and see your eligible list again.", "Wapas jayein, ek jawab badlein, aur eligible list dobara dekhein.", "واپس جائیں، ایک جواب بدلیں، اور اہل فہرست دوبارہ دیکھیں۔", "ارجع، غيّر إجابة واحدة، وانظر قائمة المؤهلة مجدداً."]),
      why: [t(["Only eligible job channels are shown — ineligible ones are hidden.", "Sirf eligible job channels dikhaye jatay hain — ineligible chhupaye jatay hain.", "صرف اہل جاب چینلز دکھائے جاتے ہیں — نااہل چھپائے جاتے ہیں۔", "تُعرض قنوات الوظائف المؤهلة فقط — غير المؤهلة تُخفى."])],
      missing: [], process: officialProcess(t, undefined, false), country: dest || undefined, deadline: null,
      url: "", source: t(["Official government immigration/labour channel only", "Sirf official government immigration/labour channel", "صرف سرکاری حکومتی امیگریشن/لیبر چینل", "قناة الحكومة الرسمية للهجرة/العمل فقط"]), checked: "24 Dec 2026",
    }];
  }
  if (dest && pickedWork.length === 0) {
    const guideLink = officialGuideLink(dest);
    return [{
      key: `work-generic-${dest}`, eligibility: "check" as const, deadlineText: `No verified ${dest} job deadline is loaded here — each live official advert controls its closing date.`, applicationFee: `Exact ${dest} applying fee not confirmed here — never pay anyone for a job; pay only an official fee stated in a real official listing.`,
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
      documents: t(["Passport, national ID card copy, experience papers, skill certificate if you have one, photos. Full list below.",
                    "Passport, national ID card copy, tajurbay ke papers, skill certificate agar hai, photos. Poori list neeche hai.",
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
      process: officialProcess(t, undefined, !!guideLink), country: dest, deadline: null,
      requiredTests: [
        ...(destinationLanguageTest(dest) ? [destinationLanguageTest(dest)!] : []),
        { id: "generic-medical", name: "Medical test", status: "check" as const,
          detail: "Work visas commonly need a medical at an approved centre (Gulf: Wafid/GAMCA) after a real offer/visa stage — book only through the official channel, never buy a fit report." },
        { id: "generic-skills", name: "Trade / skills / driving test or licence", status: "check" as const,
          detail: "Skilled, health and driver jobs commonly need the destination licence/registration or a skills test — check the official advert/regulator for your exact job." },
      ],
      url: guideLink?.url ?? "", source: guideLink?.label ?? t(["Official government immigration/labour channel only", "Sirf official government immigration/labour channel", "صرف سرکاری حکومتی امیگریشن/لیبر چینل", "قناة الحكومة الرسمية للهجرة/العمل فقط"]), checked: guideLink?.checked ?? "20 Dec 2026",
    }];
  }
  return pickedWork.map(({ j, why, missing, verdict, tier }) => scopeResultText({
    eligibility: verdict.state,
    key: j.id, deadlineText: jobDeadlineFee(j).deadline, applicationFee: jobDeadlineFee(j).applicationFee,
    title: j.title,
    warning: j.warning,
    canApply: `${t([`Country: ${dest || j.countries.join(", ")}. Work: ${j.trades.join(", ")}.`, `Mulk: ${dest || j.countries.join(", ")}. Kaam: ${j.trades.join(", ")}.`, `ملک: ${dest || j.countries.join("، ")}۔ کام: ${j.trades.join("، ")}۔`, `البلد: ${dest || j.countries.join("، ")}. العمل: ${j.trades.join("، ")}.`])}${j.whoCanApply ? ` ${j.whoCanApply}` : ""}${j.visaRoute ? ` ${j.visaRoute}` : ""}${j.sponsorship ? ` ${j.sponsorship}` : ""}`,
    cost: `${t(["Never pay anyone for a job. ", "Job ke liye kisi ko paisay kabhi na dein. ", "نوکری کے لیے کسی کو پیسے کبھی نہ دیں۔ ", "لا تدفع لأحد مقابل وظيفة أبداً. "])}${firstSentence(j.salaryNote)}`,
    /* Date-rule routes (Germany/Netherlands 2027 thresholds, UK
       Graduate application-date rule) show their own deadline note
       + timeline label in the Guide, Compare and Timeline instead
       of the generic jobs line (29 Dec 2026). */
    lastDate: j.timelineLabel && j.deadlineNote ? j.deadlineNote
      : t(["Jobs change every day. Check the official list today and apply fast to real jobs.", "Jobs roz badalti hain. Aaj hi official list check karein aur asal jobs mein jald apply karein.", "نوکریاں روز بدلتی ہیں۔ آج ہی سرکاری فہرست چیک کریں اور اصل نوکریوں میں جلد اپلائی کریں۔", "الوظائف تتغير كل يوم. تحقق من القائمة الرسمية اليوم وقدّم بسرعة للوظائف الحقيقية."]),
    deadlineChipLabel: j.timelineLabel,
    documents: `${t(["Passport, national ID card copy, experience papers, photos. Full list below.", "Passport, national ID card copy, tajurbay ke papers, photos. Poori list neeche hai.", "پاسپورٹ، شناختی کارڈ نقل، تجربے کے کاغذات، تصاویر۔ پوری فہرست نیچے ہے۔", "جواز، نسخة هوية، أوراق خبرة، صور. القائمة الكاملة أدناه."])}${j.documents ? ` ${j.documents}` : ""}`,
    nextStep: j.how[0] ?? t(["Open the official site below.", "Neeche official site kholein.", "نیچے سرکاری ویب سائٹ کھولیں۔", "افتح الموقع الرسمي أدناه."]),
    process: j.how.length ? j.how : officialProcess(t),
    why: [...verdict.notes, ...why], missing,
    url: j.url, source: j.source, checked: j.lastChecked,
    country: dest || j.countries.join(", "),
    fundingType: t(["No scholarship — a job. Nobody may charge you for a job.", "Scholarship nahi — job hai. Job ke liye koi paisa nahi le sakta.", "اسکالرشپ نہیں — نوکری ہے۔ نوکری کے لیے کوئی پیسہ نہیں لے سکتا۔", "لا منحة — وظيفة. لا أحد يأخذ مالاً مقابل وظيفة."]),
    fee: j.costNote ?? t(["Check official page — government fees only by official challan/receipt where stated.", "Official page check karein — government fees sirf official challan/receipt se, jahan likhi hon.", "سرکاری صفحہ دیکھیں — حکومتی فیس صرف سرکاری چالان/رسید سے، جہاں لکھی ہو۔", "تحقق من الصفحة الرسمية — رسوم حكومية بإيصال رسمي فقط حيث تُذكر."]),
    levelField: j.trades.join(", "),
    deadline: null,
    matchTier: tier,
    matchFields: matchedSubsOf(j),
    filterFields: tickedSubs.filter((id) =>
      jobMatchTier(j, WORK_SUB_TRADE[id] ?? [], familyTrades) !== "none"),
    bestMatch: tickedSubs.length > 1 && j.id === pickedWork.find((x) => x.tier === "exact")?.j.id,
    matchLabel: (j.id === "belgium-single-permit" || j.id === "austria-rwr-blue-card" || j.id === "sweden-work-permit" || j.id === "france-talent-work" || j.id === "spain-highly-qualified" || j.id === "spain-digital-nomad" || j.id === "italy-work" || j.id === "portugal-work" || j.id === "czechia-work" || j.id === "greece-work" || j.id === "malta-work" || j.id === "hungary-work" || j.id === "romania-work-visa" || j.id === "croatia-work-permit" || j.id === "lithuania-work" || j.id === "bulgaria-work" || j.id === "estonia-work" || j.id === "slovakia-work" || j.id === "cyprus-work" || j.id === "latvia-work" || j.id === "slovenia-work")
      ? t(["Check if you qualify — dedicated route, not every trade", "Check karein qualify karte hain ya nahi — dedicated route, har trade nahi", "چیک کریں آپ اہل ہیں یا نہیں — مخصوص راستہ، ہر ہنر نہیں", "تحقق هل تؤهل — مسار مخصص، ليس لكل مهنة"])
      : tier === "exact"
        ? `${t(["Exact work", "Exact kaam", "درست کام", "العمل الدقيق"])}${matchedSubsOf(j).length ? `: ${matchedSubsOf(j).map((id) => subLabelFor("work", id, lang)).join(" + ")}` : ""}`
        : tier === "related"
          ? t(["Related same-field job", "Related same-field job", "متعلقہ ہم فیلڈ نوکری", "وظيفة مرتبطة في المجال نفسه"])
          : t(["General channel — check exact advert", "General channel — exact advert check karein", "عمومی چینل — درست اشتہار چیک کریں", "قناة عامة — تحقق من الإعلان الدقيق"]),
    requiredTests: jobRequiredTests(j, ctx.nationality),
  }, "work", dest, ctx, t));
}


export function visitResults(answers: Record<string, string>, t: (q: Quad) => string, ctx: GlobalContext): EasyResult[] {
  const dest = ctx.destination !== "any" ? ctx.destination : (answers.country && answers.country !== "any" ? answers.country : "");
  const verdict = visitEligibility(answers, t);
  if (verdict.state === "no") {
    return [{
      key: "visit-eligibility-none", eligibility: "no" as const, deadlineText: "No eligible visit route/deadline is shown for these answers — apply only when funds and home-tie proof are real and ready.", applicationFee: "Exact applying fee not confirmed for an unshown route — do not pay an agent or buy fake documents.",
      title: t(["Visit visa — not ready yet", "Visit visa — abhi tayyar nahi", "وزٹ ویزا — ابھی تیار نہیں", "تأشيرة زيارة — غير جاهز بعد"]),
      canApply: verdict.notes.join(" "),
      cost: t(["Do not pay any agent or buy fake bank statements/bookings — that causes refusal and bans.", "Kisi agent ko paisay na dein aur jaali bank statement/booking na lein — is se refusal aur ban hota hai.", "کسی ایجنٹ کو پیسے نہ دیں اور جعلی بینک اسٹیٹمنٹ/بکنگ نہ لیں۔", "لا تدفع لوكيل ولا تشترِ كشوف حساب/حجوزات مزورة."]),
      lastDate: t(["Apply only when funds + home-tie proof are real and ready.", "Sirf tab apply karein jab funds + home-tie saboot asli aur tayyar ho.", "صرف تب اپلائی کریں جب فنڈز + گھر سے تعلق کا ثبوت اصل اور تیار ہو۔", "قدّم فقط عندما تكون الأموال + إثبات الروابط حقيقية وجاهزة."]),
      documents: t(["Bank statement, job/business/study proof, family proof, travel plan — build these first.", "Bank statement, job/business/study saboot, family saboot, travel plan — pehle yeh banayein.", "بینک اسٹیٹمنٹ، نوکری/کاروبار/تعلیم ثبوت، خاندان ثبوت، سفری منصوبہ — پہلے یہ بنائیں۔", "كشف حساب، إثبات عمل/دراسة، إثبات عائلة، خطة سفر — ابنِ هذه أولاً."]),
      nextStep: t(["Improve funds and home ties, then come back and check again — your eligible options will show here.", "Funds aur home ties behtar karein, phir wapas aa kar dobara check karein — eligible options yahan dikhenge.", "فنڈز اور گھر سے تعلق بہتر کریں، پھر واپس آ کر دوبارہ چیک کریں۔", "حسّن الأموال والروابط، ثم ارجع وتحقق مجدداً."]),
      why: [t(["Only ready/eligible visit options are shown — not-ready applications are stopped here, before money is wasted.", "Sirf tayyar/eligible visit options dikhaye jatay hain — na-tayyar application yahin roki jati hai, paisa zaya honay se pehle.", "صرف تیار/اہل وزٹ آپشنز دکھائے جاتے ہیں۔", "تُعرض خيارات الزيارة الجاهزة/المؤهلة فقط."])],
      missing: [], process: officialProcess(t, undefined, false), country: dest || undefined, deadline: null,
      url: "", source: t(["Official embassy/government channel only", "Sirf official embassy/government channel", "صرف سرکاری سفارت خانہ/حکومتی چینل", "القناة الرسمية للسفارة/الحكومة فقط"]), checked: "24 Dec 2026",
    }];
  }
  const chosen = dest ? GUIDES.filter((g) => g.destination === dest) : GUIDES.slice(0, 3);
  if (dest && chosen.length === 0) {
    // Honest global fallback: no verified guide loaded for this destination
    // yet — safe roadmap, no invented link, fee or ratio.
    return [{
      key: `visit-generic-${dest}`, deadlineText: `No verified ${dest} visit deadline/timing is loaded here — apply early through the official channel; appointment waiting time is extra.`, applicationFee: `Exact ${dest} applying fee not confirmed here — pay only the fee shown inside the official portal.`,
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
      process: officialProcess(t, undefined, false), country: dest, deadline: null, eligibility: "check" as const,
      url: "", source: t(["Official embassy/government channel only", "Sirf official embassy/government channel", "صرف سرکاری سفارت خانہ/حکومتی چینل", "القناة الرسمية للسفارة/الحكومة فقط"]), checked: "18 Dec 2026",
    }];
  }
  return chosen.slice(0, 3).map((g) => {
    const first = g.links[0];
    return {
      key: `visit-${g.destination}`, deadlineText: guideDeadlineFee(g).deadline, applicationFee: guideDeadlineFee(g).applicationFee,
      title: `${g.destination} — ${t(["Visit visa", "Visit visa", "وزٹ ویزا", "تأشيرة زيارة"])}`,
      canApply: `${g.authority}. ${g.formName}.`,
      cost: g.feeNote,
      lastDate: g.timeNote,
      documents: t(["Passport, national ID card copy, photos, bank statement, travel plan, hotel/invitation and insurance where required. Full list below.", "Passport, national ID card copy, photos, bank statement, travel plan, hotel/invitation aur jahan lazmi ho insurance. Poori list neeche hai.", "پاسپورٹ، شناختی کارڈ نقل، تصاویر، بینک اسٹیٹمنٹ، سفری منصوبہ، ہوٹل/دعوت اور جہاں لازم ہو انشورنس۔ پوری فہرست نیچے ہے۔", "جواز، نسخة هوية، صور، كشف حساب، خطة سفر، فندق/دعوة وتأمين إن لزم. القائمة الكاملة أدناه."]),
      nextStep: g.whereApply,
      eligibility: verdict.state,
      why: [...verdict.notes, t(["Official authority and official apply link are shown with the full domain.", "Official authority aur official apply link full domain ke saath dikhaya gaya hai.", "سرکاری اتھارٹی اور سرکاری اپلائی لنک مکمل ڈومین کے ساتھ دکھایا گیا ہے۔", "تظهر الجهة الرسمية ورابط التقديم الرسمي مع النطاق الكامل."])],
      missing: [t(["A visit visa does not allow work. Never pay for a guaranteed visa, fake booking or fake bank statement.", "Visit visa par kaam allowed nahi. Guaranteed visa, jaali booking ya jaali bank statement ke paisay kabhi na dein.", "وزٹ ویزا پر کام کی اجازت نہیں۔ گارنٹی شدہ ویزا، جعلی بکنگ یا جعلی بینک اسٹیٹمنٹ کے پیسے کبھی نہ دیں۔", "تأشيرة الزيارة لا تسمح بالعمل. لا تدفع أبداً مقابل تأشيرة مضمونة أو حجز مزور أو كشف حساب مزور."]), ...g.special.slice(0, 2)],
      process: officialProcess(t, g.whereApply),
      url: first?.url ?? "", source: g.authority, checked: "17 Dec 2026",
      country: g.destination, fee: g.feeNote, deadline: null,
    };
  });
}

export function hajjResults(answers: Record<string, string>, t: (q: Quad) => string, ctx?: GlobalContext): EasyResult[] {
  const verdict = hajjEligibility(answers, t, ctx?.nationality);
  const umrah = answers.journey !== "hajj";
  const comfort = answers.style === "comfort";
  /* Origin gate (27 Dec 2026): the Pakistan MoRA route is only for
     Pakistani passport holders. Every other origin gets the Saudi
     Nusuk route naming only Saudi Arabia + their own country. */
  const pakOrigin = !ctx?.nationality || ctx.nationality === "Pakistan";
  if (!pakOrigin) {
    const home = ctx?.nationality ?? "";
    return [scopeResultText({
      key: umrah ? "umrah-official-intl" : "hajj-official-intl", eligibility: verdict.state, deadlineText: umrah ? UMRAH_OFFICIAL_FACTS.deadline : "Hajj season/registration dates are announced officially each year — confirm your exact country route on Nusuk/Saudi Ministry pages; Pakistan government registration is a separate route.", applicationFee: umrah ? UMRAH_OFFICIAL_FACTS.applicationFee : "Exact Hajj package/applying amount depends on your country/operator and is not confirmed here — pay only official amounts; Nusuk permits are FREE.",
      title: t([umrah ? "Umrah — official Saudi route" : "Hajj — official Saudi route",
                umrah ? "Umrah — official Saudi route" : "Hajj — official Saudi route",
                umrah ? "عمرہ — سرکاری سعودی راستہ" : "حج — سرکاری سعودی راستہ",
                umrah ? "العمرة — المسار السعودي الرسمي" : "الحج — المسار السعودي الرسمي"]),
      canApply: t([
        `Apply only through the official Saudi channels: Nusuk for ${umrah ? "Umrah" : "Hajj"} permits/packages and KSA Visa for the visa, plus any official ${home} Hajj mission/authority route for your passport. Eligibility, quota and season dates depend on your passport and residence — confirm on Nusuk before paying anyone.`,
        `Sirf official Saudi channels se apply karein: ${umrah ? "Umrah" : "Hajj"} permit/package ke liye Nusuk aur visa ke liye KSA Visa, aur apne passport ke liye official ${home} Hajj mission/authority route. Eligibility, quota aur season dates passport aur residence par depend karti hain — kisi ko pay karne se pehle Nusuk par confirm karein.`,
        `صرف سرکاری سعودی چینلز سے اپلائی کریں: پرمٹ/پیکج کے لیے نسک اور ویزا کے لیے KSA Visa، اور اپنے پاسپورٹ کے لیے سرکاری ${home} حج مشن راستہ۔ اہلیت، کوٹہ اور سیزن تاریخیں پاسپورٹ اور رہائش پر منحصر ہیں — ادائیگی سے پہلے نسک پر تصدیق کریں۔`,
        `قدّم فقط عبر القنوات السعودية الرسمية: نسك للتصاريح/الباقات وKSA Visa للتأشيرة، ومسار بعثة الحج الرسمية لجوازك. الأهلية والحصص وتواريخ الموسم تعتمد على جوازك وإقامتك — أكّد في نسك قبل الدفع لأي شخص.`]),
      cost: t([
        "Pay only the official Saudi visa/permit fee inside the official portal and any package price split in writing. Nobody can guarantee a Hajj seat, an Umrah permit or a Rawdah slot.",
        "Sirf official Saudi visa/permit fees official portal ke andar dein aur package price split likh kar lein. Hajj seat, Umrah permit ya Rawdah slot ki guarantee koi nahi de sakta.",
        "صرف سرکاری سعودی ویزا/پرمٹ فیس سرکاری پورٹل کے اندر دیں اور پیکج قیمت کی تقسیم لکھ کر لیں۔ حج سیٹ، عمرہ پرمٹ یا روضہ سلاٹ کی ضمانت کوئی نہیں دے سکتا۔",
        "ادفع فقط رسوم التأشيرة/التصريح السعودية الرسمية داخل البوابة الرسمية، وخذ تفصيل سعر الباقة كتابة. لا أحد يضمن مقعد حج أو تصريح عمرة أو موعد روضة."]),
      lastDate: t([
        "Season dates and last visa/entry days are announced officially each year — confirm the current dates in Nusuk before booking travel.",
        "Season dates aur visa/entry ki aakhri tareekhen har saal officially announce hoti hain — safar book karne se pehle Nusuk mein current dates confirm karein.",
        "سیزن تاریخیں اور ویزا/داخلے کے آخری دن ہر سال سرکاری طور پر اعلان ہوتے ہیں — سفر بک کرنے سے پہلے نسک میں موجودہ تاریخیں تصدیق کریں۔",
        "تُعلن تواريخ الموسم وآخر أيام التأشيرة/الدخول رسمياً كل عام — أكّد التواريخ الحالية في نسك قبل حجز السفر."]),
      documents: t(["Passport, national ID card copy, photos, vaccination/health papers and official booking proof. Full list below.",
                    "Passport, national ID card copy, photos, vaccination/health papers aur official booking proof. Poori list neeche hai.",
                    "پاسپورٹ، شناختی کارڈ نقل، تصاویر، ویکسینیشن/صحت کاغذات اور سرکاری بکنگ ثبوت۔ پوری فہرست نیچے ہے۔",
                    "جواز، نسخة هوية، صور، أوراق تطعيم/صحة وإثبات حجز رسمي. القائمة الكاملة أدناه."]),
      nextStep: t(["Open Nusuk below, confirm your route and season dates for your passport, then book only through the official route.",
                   "Neeche Nusuk kholein, apne passport ke liye route aur season dates confirm karein, phir sirf official route se book karein.",
                   "نیچے نسک کھولیں، اپنے پاسپورٹ کے لیے راستہ اور سیزن تاریخیں تصدیق کریں، پھر صرف سرکاری راستے سے بک کریں۔",
                   "افتح نسك أدناه، أكّد مسارك وتواريخ الموسم لجوازك، ثم احجز عبر المسار الرسمي فقط."]),
      why: [comfort ? t(["Comfortable/VIP money buys closer hotel and easier transport — not different rites.", "Comfortable/VIP paisa qareebi hotel aur asaan transport deta hai — manasik alag nahi hotay.", "آرام دہ/VIP پیسہ قریبی ہوٹل اور آسان ٹرانسپورٹ دیتا ہے — مناسک الگ نہیں ہوتے۔", "مال الراحة/VIP يشتري فندقاً أقرب ونقلاً أسهل — لا مناسك مختلفة."]) : t(["Simple stay keeps cost lower; check walking distance to Haram in minutes before booking.", "Simple stay kharcha kam rakhta hai; booking se pehle Haram tak paidal minutes check karein.", "سادہ قیام خرچہ کم رکھتا ہے؛ بکنگ سے پہلے حرم تک پیدل منٹ چیک کریں۔", "الإقامة البسيطة تخفض التكلفة؛ تحقق من دقائق المشي إلى الحرم قبل الحجز."])],
      missing: [...verdict.notes, t(["Nusuk permits are free — never pay anyone for a permit. Nobody can guarantee a Rawdah slot.", "Nusuk permits free hain — permit ke paisay kisi ko kabhi na dein. Rawdah slot ki guarantee koi nahi de sakta.", "نسک پرمٹ مفت ہیں — پرمٹ کے پیسے کسی کو کبھی نہ دیں۔ روضہ سلاٹ کی ضمانت کوئی نہیں دے سکتا۔", "تصاريح نسك مجانية — لا تدفع لأحد مقابل تصريح. لا أحد يضمن موعد روضة."])],
      process: officialProcess(t),
      url: umrah ? "https://www.nusuk.sa/en/umrah-visa/" : "https://www.nusuk.sa/", source: "nusuk.sa · ksavisa.sa · haj.gov.sa", checked: "27 Dec 2026",
      country: "Saudi Arabia", deadline: null,
    }, "hajj", "Saudi Arabia", ctx ?? { region: "", residence: home, nationality: home, destinationRegion: "", destination: "Saudi Arabia" }, t)];
  }
  if (umrah) return [{
    key: "umrah-official", eligibility: verdict.state, deadlineText: UMRAH_OFFICIAL_FACTS.deadline, applicationFee: UMRAH_OFFICIAL_FACTS.applicationFee,
    title: t(["Umrah — official route", "Umrah — official route", "عمرہ — سرکاری راستہ", "العمرة — المسار الرسمي"]),
    canApply: t(["Check your exact route on Nusuk / KSA Visa / MoRA before paying anyone. Pakistan routes may require a MoRA-attested operator; eligibility depends on passport and residence.", "Kisi ko pay karne se pehle apna exact route Nusuk / KSA Visa / MoRA par check karein. Pakistan route mein MoRA-attested operator lazmi ho sakta hai; eligibility passport aur residence par depend karti hai.", "کسی کو ادائیگی سے پہلے اپنا درست راستہ نسک / KSA Visa / وزارت پر چیک کریں۔ پاکستان راستے میں وزارت سے تصدیق شدہ آپریٹر لازم ہو سکتا ہے؛ اہلیت پاسپورٹ اور رہائش پر منحصر ہے۔", "تحقق من مسارك الدقيق في نسك / KSA Visa / الوزارة قبل الدفع لأي شخص. قد يتطلب مسار باكستان مشغّلاً معتمداً؛ وتعتمد الأهلية على الجواز والإقامة."]),
    cost: t(["Official Umrah visa: USD 80 + USD 10.50 + USD 10.50 + medical insurance (KSA Visa). Hotel/transport/package prices are operator estimates — get the split in writing.", "Official Umrah visa: USD 80 + USD 10.50 + USD 10.50 + medical insurance (KSA Visa). Hotel/transport/package prices operator estimates hain — split likh kar lein.", "سرکاری عمرہ ویزا: 80 + 10.50 + 10.50 ڈالر + طبی انشورنس (KSA Visa)۔ ہوٹل/ٹرانسپورٹ/پیکج قیمتیں آپریٹر تخمینے ہیں — تقسیم لکھ کر لیں۔", "تأشيرة العمرة الرسمية: 80 + 10.50 + 10.50 دولاراً + تأمين طبي (KSA Visa). أسعار الفندق/النقل/الباقة تقديرات مشغّل — خذ التفصيل كتابة."]),
    lastDate: t(["Umrah 1448: last visa issuance 9 Mar 2027, last entry 23 Mar 2027, last departure 7 Apr 2027. Confirm in Nusuk before booking.", "Umrah 1448: visa ki aakhri tareekh 9 Mar 2027, entry 23 Mar 2027, wapsi 7 Apr 2027. Booking se pehle Nusuk mein confirm karein.", "عمرہ 1448: ویزا آخری تاریخ 9 مارچ 2027، داخلہ 23 مارچ 2027، واپسی 7 اپریل 2027۔ بکنگ سے پہلے نسک میں تصدیق کریں۔", "عمرة 1448: آخر إصدار تأشيرة 9 مارس 2027، آخر دخول 23 مارس 2027، آخر مغادرة 7 أبريل 2027. أكّد في نسك قبل الحجز."]),
    documents: t(["Passport, national ID card copy, photos, vaccination/health papers and official booking proof. Full list below.", "Passport, national ID card copy, photos, vaccination/health papers aur official booking proof. Poori list neeche hai.", "پاسپورٹ، شناختی کارڈ نقل، تصاویر، ویکسینیشن/صحت کاغذات اور سرکاری بکنگ ثبوت۔ پوری فہرست نیچے ہے۔", "جواز، نسخة هوية، صور، أوراق تطعيم/صحة وإثبات حجز رسمي. القائمة الكاملة أدناه."]),
    nextStep: t(["Open Nusuk/KSA Visa below, confirm your route and season dates, then book only through the official route.", "Neeche Nusuk/KSA Visa kholein, apna route aur season dates confirm karein, phir sirf official route se book karein.", "نیچے نسک/KSA Visa کھولیں، اپنا راستہ اور سیزن تاریخیں تصدیق کریں، پھر صرف سرکاری راستے سے بک کریں۔", "افتح نسك/KSA Visa أدناه، أكّد مسارك وتواريخ الموسم، ثم احجز عبر المسار الرسمي فقط."]),
    why: [comfort ? t(["Comfortable/VIP money buys closer hotel and easier transport — not different rites.", "Comfortable/VIP paisa qareebi hotel aur asaan transport deta hai — manasik alag nahi hotay.", "آرام دہ/VIP پیسہ قریبی ہوٹل اور آسان ٹرانسپورٹ دیتا ہے — مناسک الگ نہیں ہوتے۔", "مال الراحة/VIP يشتري فندقاً أقرب ونقلاً أسهل — لا مناسك مختلفة."]) : t(["Simple stay keeps cost lower; check walking distance to Haram in minutes before booking.", "Simple stay kharcha kam rakhta hai; booking se pehle Haram tak paidal minutes check karein.", "سادہ قیام خرچہ کم رکھتا ہے؛ بکنگ سے پہلے حرم تک پیدل منٹ چیک کریں۔", "الإقامة البسيطة تخفض التكلفة؛ تحقق من دقائق المشي إلى الحرم قبل الحجز."])],
    missing: [...verdict.notes, t(["Nusuk Umrah and Rawdah permits are free — never pay anyone for a permit. Nobody can guarantee a Rawdah slot.", "Nusuk Umrah aur Rawdah permits free hain — permit ke paisay kisi ko kabhi na dein. Rawdah slot ki guarantee koi nahi de sakta.", "نسک عمرہ اور روضہ پرمٹ مفت ہیں — پرمٹ کے پیسے کسی کو کبھی نہ دیں۔ روضہ سلاٹ کی ضمانت کوئی نہیں دے سکتا۔", "تصريحا نسك للعمرة والروضة مجانيان — لا تدفع لأحد مقابل تصريح. لا أحد يضمن موعد روضة."])],
    process: officialProcess(t),
    url: "https://www.nusuk.sa/en/umrah-visa/", source: "nusuk.sa · ksavisa.sa · haj.gov.sa", checked: "17 Dec 2026",
    country: "Saudi Arabia", deadline: "2027-03-09", deadlineStatus: "open",
  }];
  return [{
    key: "hajj-official", eligibility: verdict.state, deadlineText: HAJJ_PAKISTAN_FACTS.deadline, applicationFee: HAJJ_PAKISTAN_FACTS.applicationFee,
    title: t(["Hajj — official Pakistan route", "Hajj — official Pakistan route", "حج — سرکاری پاکستان راستہ", "الحج — مسار باكستان الرسمي"]),
    canApply: t(["CHANGED (MoRA notice 17/18 Dec 2026, checked 21 Dec 2026): Government Hajj Scheme 2027 registration REOPENED 21 December 2026 at 10:00am PKT for a few refund-vacated long/short seats and is OPEN now, first-come first-served, only through the Pak Hajj app / hajj.mora.gov.pk, full lump sum via 1LINK PSID. Seat count and closing date are not announced. We never register or take payment — you do it yourself on the official app/portal.", "CHANGED (MoRA notice 17/18 Dec 2026, checked 21 Dec 2026): Government Hajj Scheme 2027 registration 21 December 2026 subah 10:00 PKT dobara KHUL chuki hai aur ab OPEN hai, refund se khali chand long/short seats, first-come first-served, sirf Pak Hajj app / hajj.mora.gov.pk se, poori raqam ek saath 1LINK PSID se. Seat count aur closing date announce nahi hui. Hum registration/payment kabhi nahi karte — aap khud official app/portal par karein.", "تبدیل شدہ (وزارت اعلان 17/18 دسمبر 2026، تصدیق 21 دسمبر 2026): سرکاری حج اسکیم 2027 رجسٹریشن 21 دسمبر 2026 صبح 10:00 دوبارہ کھل چکی ہے اور اب کھلی ہے، ریفنڈ سے خالی چند طویل/مختصر سیٹیں، پہلے آئیے پہلے پائیے، صرف Pak Hajj ایپ / hajj.mora.gov.pk سے، پوری رقم ایک ساتھ 1LINK PSID سے۔ سیٹ تعداد اور اختتامی تاریخ کا اعلان نہیں ہوا۔ ہم رجسٹریشن/ادائیگی کبھی نہیں کرتے — آپ خود سرکاری ایپ/پورٹل پر کریں۔", "تغيّر (إعلان الوزارة 17/18 ديسمبر 2026، تحقق 21 ديسمبر 2026): أُعيد فتح تسجيل حصة الحج الحكومية 2027 في 21 ديسمبر 2026 الساعة 10:00 لمقاعد قليلة طويلة/قصيرة شغرت بالاسترداد وهو مفتوح الآن، بالأسبقية، فقط عبر Pak Hajj / hajj.mora.gov.pk، دفعة واحدة عبر 1LINK PSID. لم يُعلن عدد المقاعد وتاريخ الإغلاق. لا نسجّل ولا نأخذ دفعاً أبداً — أنت تفعل ذلك بنفسك في التطبيق/البوابة الرسمية."]),
    cost: t(["Hajj 2027 official cost was Rs 1,200,000 long / Rs 1,300,000 short. Re-verify next cycle before budgeting; private prices are operator estimates, never official.", "Hajj 2027 official cost Rs 12,00,000 long / Rs 13,00,000 short thi. Budget se pehle next cycle dobara verify karein; private prices operator estimates hain, official kabhi nahi.", "حج 2027 سرکاری لاگت 12,00,000 روپے طویل / 13,00,000 مختصر تھی۔ بجٹ سے پہلے اگلا سائیکل دوبارہ تصدیق کریں؛ نجی قیمتیں آپریٹر تخمینے ہیں، سرکاری کبھی نہیں۔", "كانت تكلفة حج 2027 الرسمية 1,200,000 روبية طويل / 1,300,000 قصير. تحقق للدورة التالية قبل الميزانية؛ الأسعار الخاصة تقديرات مشغّلين، ليست رسمية أبداً."]),
    lastDate: t(["OPEN now — reopened 21 December 2026 at 10:00am PKT (MoRA), first-come first-served. Closing date and seat count not announced; anyone selling a guaranteed seat is a scam red flag.", "Ab OPEN hai — 21 December 2026 subah 10:00 PKT dobara KHUL chuka hai (MoRA), first-come first-served. Closing date aur seat count announce nahi hui; guaranteed seat bechne wala scam red flag hai.", "اب کھلا ہے — 21 دسمبر 2026 صبح 10:00 دوبارہ کھل چکا ہے (وزارت)، پہلے آئیے پہلے پائیے۔ اختتامی تاریخ اور سیٹ تعداد کا اعلان نہیں ہوا؛ گارنٹی شدہ سیٹ بیچنے والا اسکیم کی علامت ہے۔", "مفتوح الآن — أُعيد الفتح في 21 ديسمبر 2026 الساعة 10:00 (الوزارة)، بالأسبقية. لم يُعلن تاريخ الإغلاق وعدد المقاعد؛ من يبيع مقعداً مضموناً علامة احتيال."]),
    documents: t(["Passport, national ID card copy, photos, vaccination/health papers and official booking proof. Full list below.", "Passport, national ID card copy, photos, vaccination/health papers aur official booking proof. Poori list neeche hai.", "پاسپورٹ، شناختی کارڈ نقل، تصاویر، ویکسینیشن/صحت کاغذات اور سرکاری بکنگ ثبوت۔ پوری فہرست نیچے ہے۔", "جواز، نسخة هوية، صور، أوراق تطعيم/صحة وإثبات حجز رسمي. القائمة الكاملة أدناه."]),
    nextStep: t(["Open MoRA below and follow only the official announcement and Pak Hajj app / official portal.", "Neeche MoRA kholein aur sirf official announcement aur Pak Hajj app / official portal follow karein.", "نیچے وزارت کھولیں اور صرف سرکاری اعلان اور Pak Hajj app / سرکاری پورٹل کی پیروی کریں۔", "افتح الوزارة أدناه واتبع الإعلان الرسمي وPak Hajj / البوابة الرسمية فقط."]),
    why: [comfort ? t(["VIP money buys distance, room sharing and transport comfort — not a different Hajj.", "VIP paisa doori, room sharing aur transport comfort deta hai — alag Hajj nahi.", "VIP پیسہ دوری، کمرہ شیئرنگ اور ٹرانسپورٹ آرام دیتا ہے — الگ حج نہیں۔", "مال VIP يشتري المسافة ومشاركة الغرفة وراحة النقل — لا حجاً مختلفاً."]) : t(["Government simple package keeps the official cost and inclusions clear.", "Government simple package official cost aur shamil cheezein saaf rakhta hai.", "سرکاری سادہ پیکج سرکاری لاگت اور شامل چیزیں واضح رکھتا ہے۔", "الباقة الحكومية البسيطة تبقي التكلفة الرسمية والمشمولات واضحة."])],
    missing: [...verdict.notes, t(["Never pay a private operator directly. The package must appear inside Pak Hajj app / official system.", "Private operator ko direct payment kabhi na karein. Package Pak Hajj app / official system ke andar nazar aana chahiye.", "نجی آپریٹر کو براہ راست ادائیگی کبھی نہ کریں۔ پیکج Pak Hajj app / سرکاری نظام کے اندر نظر آنا چاہیے۔", "لا تدفع لمشغّل خاص مباشرة أبداً. يجب أن تظهر الباقة داخل Pak Hajj / النظام الرسمي."])],
    process: officialProcess(t),
    url: "https://www.mora.gov.pk/LatestNews", source: "mora.gov.pk · hajj.mora.gov.pk", checked: "21 Dec 2026",
    country: "Saudi Arabia (via Pakistan)", deadline: null,
  }];
}

/* Field colours for the Guide's field sections. Universities/routes
   are shown ONLY on the Guide, after funding + field + exact
   sub-field + level are chosen (owner order 23 Dec 2026) — never an
   all-fields page before that. Directory universities are grouped
   only by words in their name and labelled as such. */
const FIELD_COLOURS: Record<string, string> = {
  computer: "#1e3a5f", medical: "#7f1d2d", engineering: "#8a4a0e",
  business: "#0f5f54", law: "#3d2c6b", science: "#0d4d6b",
  agriculture: "#14532d", design: "#8a3324", arts: "#5c2e0e",
  hospitality: "#1d6488", all: "#1d4ed8", general: "#38505c",
};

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
  /** Person's eligibility answers: routes/channels they are not
   *  eligible for are hidden here too, never shown as suitable. */
  answers?: Record<string, string>;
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
      /* Multi-field: search the directory for EVERY ticked exact
         course and field, so CS + IT + Software universities all
         come back together (deduped below). */
      const FIELD_TERMS: Record<string, string> = { medical: "medical", computer: "computer", engineering: "technology", business: "business", law: "law", science: "science", agriculture: "agriculture", design: "design", arts: "education", hospitality: "tourism" };
      const tickedTerms = [
        ...exactSubfieldsOf(props.subfield).map((id) => SUB_TERMS[id] ?? ""),
        ...parseSelection(props.field).map((id) => FIELD_TERMS[id] ?? ""),
      ].filter(Boolean);
      const terms = [...new Set([...tickedTerms, "", "medical", "technology", "business", "agriculture", "computer", "law"])].slice(0, 12);
      const pages = await Promise.all(terms.map((term) =>
        api.searchUniversities({ query: term, country: dirCountry ?? "", limit: term ? 8 : 12, offset: 0 })));
      const seen = new Set<string>();
      const merged = pages.flatMap((pg) => pg.results).filter((u) => {
        const key = `${u.name}|${u.domains[0] ?? ""}`;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
      return { merged, totalMatches: Math.max(0, ...pages.map((pg) => pg.totalMatches ?? 0)) };
    },
    enabled: showStudy && !!dirCountry,
  });
  if (dest === "any") return null;
  const studyRouteVerdicts = new Map(STUDY.map((x) => [x.id,
    studyEligibility(x, props.answers ?? {}, t, { preferences: true, nationality: ctx.nationality })]));
  const studyRoutes = STUDY
    .filter((s) => s.id !== "maeci-italy" && (!s.status || s.status === "open") && !isFullyExpired(s))
    .filter((s) => ctx.nationality === "Pakistan" || !isPakistanOnlyText(`${s.title} ${s.eligibility}`))
    .filter((s) => studyCountryInScope(s.country, dest))
    .filter((s) => fundingMatches(props.funding, s))
    .filter((s) => listingMatchesFieldSelection(s, props.field, props.subfield))
    .filter((s) => listingMatchesLevel(s, props.level))
    .filter((s) => studyRouteVerdicts.get(s.id)?.state !== "no")
    // Exact course first, related same-field courses after (27 Dec
    // 2026); eligibility "yes" before "check" inside each tier.
    .sort((a, b) => {
      const tier = (x: StudyListing) => listingMatchTier(x, props.field, props.subfield) === "exact" ? 0 : 1;
      if (tier(a) !== tier(b)) return tier(a) - tier(b);
      return studyRouteVerdicts.get(a.id)?.state === studyRouteVerdicts.get(b.id)?.state ? 0
        : studyRouteVerdicts.get(a.id)?.state === "yes" ? -1 : 1;
    });
  const workAnswers = props.answers ?? {};
  const tickedTradeIds = parseSelection(workAnswers.trade);
  const workFamilyTrades = tickedTradeIds.length
    ? [...new Set(tickedTradeIds.flatMap((id) => WORK_TRADE_FAMILIES[id] ?? ["All trades"]))] : null;
  const tickedSubtradeIds = parseSelection(workAnswers.subtrade);
  const workExactTrades = workFamilyTrades
    ? (tickedSubtradeIds.length
        ? [...new Set(tickedSubtradeIds.flatMap((id) => WORK_SUB_TRADE[id] ?? []))]
        : workFamilyTrades)
    : null;
  const workMatchedSubs = (j: (typeof JOB_CHANNELS)[number]) =>
    tickedSubtradeIds.filter((id) => (WORK_SUB_TRADE[id] ?? []).some((tr) => j.trades.includes(tr)));
  const workTierOf = (j: (typeof JOB_CHANNELS)[number]): JobMatchTier =>
    workExactTrades && workFamilyTrades ? jobMatchTier(j, workExactTrades, workFamilyTrades) : "exact";
  const workVerdicts = new Map(JOB_CHANNELS.map((j) => [j.id,
    workEligibility(j, workAnswers, t, workFamilyTrades ? { wantedTrades: workFamilyTrades } : undefined)]));
  const workChannels = JOB_CHANNELS
    .filter((j) => ctx.nationality === "Pakistan" || !/^(beoe|oec)-/i.test(j.id))
    .filter((j) => j.countries.includes(dest))
    .filter((j) => workTierOf(j) !== "none")
    .filter((j) => workVerdicts.get(j.id)?.state !== "no")
    .sort((a, b) => {
      const rank = (j: (typeof JOB_CHANNELS)[number]) => workTierOf(j) === "exact" ? 0 : workTierOf(j) === "related" ? 1 : 2;
      if (rank(a) !== rank(b)) return rank(a) - rank(b);
      return workVerdicts.get(a.id)?.state === workVerdicts.get(b.id)?.state ? 0
        : workVerdicts.get(a.id)?.state === "yes" ? -1 : 1;
    })
    .slice(0, 6);
  const uniLoading = showStudy && (countriesQ.isPending || (!!dirCountry && uniQ.isPending));
  const allUniversities = uniQ.data?.merged ?? [];
  // Owner order 29 Dec 2026: universities must show in EVERY
  // country, France included. A field selection never hides this
  // country's universities: exact-name first, related same-field
  // next, then the remaining directory universities labelled
  // check-official (never claimed exact/related).
  const uniTierRank = (name: string, sub: string) =>
    directoryMatchTier(name, props.field, sub) === "exact" ? 0
      : directoryMatchTier(name, props.field, sub) === "related" ? 1 : 2;
  const universities = [...allUniversities]
    .sort((a, b) => uniTierRank(a.name, props.subfield ?? "") - uniTierRank(b.name, props.subfield ?? ""));
  const uniTotal = uniQ.data?.totalMatches ?? 0;
  const destPortal = countryStudyPortal(dest);
  const uniLoadError = countriesQ.error ?? uniQ.error;
  const tickedFieldIds = parseSelection(props.field).filter((id) => id !== "all");
  const fieldSelected = tickedFieldIds.length > 0;
  const tickedSubIds = exactSubfieldsOf(props.subfield);
  const subLabel = tickedSubIds.map((id) => subLabelFor("study", id, lang)).join(" + ");
  const levelLabel = props.level && props.level !== "all" ? LEVEL_LABELS[props.level] ?? "" : "";
  const fieldLabel = [subLabel || tickedFieldIds.map((id) => t(fieldGroup(id).label)).join(" + "), levelLabel].filter(Boolean).join(" · ");
  /* Field filter chips (27 Dec 2026 multi-field): view ALL ticked
     fields together (default), or only one ticked course. Related
     same-field items stay visible under their own field's chip,
     labelled related — never silently mixed. */
  const [fieldChip, setFieldChip] = useState<string>("all-selected");
  const chipSubs = fieldChip === "all-selected" ? tickedSubIds : [fieldChip];
  const chipSubfield = joinSelection(chipSubs);
  const chipUniversities = fieldChip === "all-selected" ? universities
    : [...universities].sort((a, b) => uniTierRank(a.name, chipSubfield) - uniTierRank(b.name, chipSubfield));
  const chipRoutes = fieldChip === "all-selected" ? studyRoutes
    : studyRoutes.filter((x) => listingMatchesFieldSelection(x, props.field, chipSubfield));
  const chipExactUniCount = chipUniversities.filter((u) =>
    directoryMatchTier(u.name, props.field, chipSubfield) === "exact").length;
  const chipExactRouteCount = chipRoutes.filter((x) =>
    listingMatchTier(x, props.field, chipSubfield) === "exact").length;

  return (
    <section className="mt-4 rounded-3xl border-2 border-[#15803d]/50 bg-[#15803d]/5 p-4 sm:p-5"
      aria-label={t([`In ${dest}: eligibility-checked routes & universities`, `${dest} mein: eligibility-check kiye routes aur universities`, `${dest} میں: اہلیت چیک کیے راستے اور یونیورسٹیاں`, `في ${dest}: مسارات وجامعات مفحوصة الأهلية`])}>
      <h3 className="flex items-center gap-2 text-xl font-extrabold leading-tight">
        <Building2 className="shrink-0 text-[var(--teal)]" aria-hidden />
        {t([`In ${dest}: eligibility-checked routes & universities`, `${dest} mein: eligibility-check kiye routes aur universities`, `${dest} میں: اہلیت چیک کیے راستے اور یونیورسٹیاں`, `في ${dest}: مسارات وجامعات مفحوصة الأهلية`])}
      </h3>
      <StructuredText force className="mt-1.5 text-base leading-relaxed text-[var(--dim)]" text={t(["Routes below are checked against your answers: ineligible ones are hidden, “Check official page” is not confirmed eligible. Directory universities state no programme criteria, so each one is check-official-page until you confirm your exact programme there.",
            "Neeche routes aap ke jawabon se check kiye gaye hain: ineligible chhupaye gaye hain, “Official page check karein” confirmed eligible nahi hai. Directory universities programme criteria nahi batatin, is liye har ek official-page-check hai jab tak aap exact programme wahan confirm na karein.",
            "نیچے راستے آپ کے جوابوں سے چیک کیے گئے ہیں: نااہل چھپائے گئے ہیں۔ ڈائریکٹری یونیورسٹیاں پروگرام معیار نہیں بتاتیں۔",
            "المسارات أدناه مفحوصة مقابل إجاباتك: غير المؤهلة مخفية. جامعات الدليل لا تذكر معايير البرامج."])} />

      {showStudy && (
        <div className="mt-4">
          {tickedSubIds.length > 1 && (
            <div className="mb-3" aria-label={t(["Show ticked fields", "Tick ki gayi fields dikhayein", "ٹک کی گئی فیلڈز دکھائیں", "أظهر المجالات المختارة"])}>
              <p className="text-sm font-bold text-[var(--dim)]">{t([`Your ${tickedSubIds.length} ticked fields together — tap one to see only that field:`, `Aap ki ${tickedSubIds.length} tick ki gayi fields ek saath — sirf ek field dekhne ke liye use dabayein:`, `آپ کی ${tickedSubIds.length} ٹک کی گئی فیلڈز ایک ساتھ — صرف ایک فیلڈ دیکھنے کے لیے اسے دبائیں:`, `مجالاتك الـ${tickedSubIds.length} المختارة معاً — اضغط واحداً لرؤيته فقط:`])}</p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                <button type="button" aria-pressed={fieldChip === "all-selected"} onClick={() => setFieldChip("all-selected")}
                  className={`min-h-11 rounded-full border px-3.5 py-1.5 text-sm font-extrabold ${fieldChip === "all-selected" ? "border-[#1d4ed8] bg-[#1d4ed8] text-white" : "border-[var(--border-strong)] bg-[var(--surface)]"}`}>
                  {t(["All selected fields", "Saari tick ki gayi fields", "ساری ٹک کی گئی فیلڈز", "كل المجالات المختارة"])} ({tickedSubIds.length})
                </button>
                {tickedSubIds.map((id) => (
                  <button key={id} type="button" aria-pressed={fieldChip === id} onClick={() => setFieldChip(id)}
                    aria-label={`${t(["Show only", "Sirf dikhayein", "صرف دکھائیں", "أظهر فقط"])} ${subLabelFor("study", id, lang)}`}
                    className={`min-h-11 rounded-full border px-3.5 py-1.5 text-sm font-extrabold ${fieldChip === id ? "border-[#1d4ed8] bg-[#1d4ed8] text-white" : "border-[var(--border-strong)] bg-[var(--surface)]"}`}>
                    {subLabelFor("study", id, lang)}
                  </button>
                ))}
              </div>
            </div>
          )}
          <h4 className="flex items-center gap-2 text-lg font-extrabold">
            <GraduationCap className="shrink-0 text-[var(--gold)]" aria-hidden />
            {fieldLabel ? t([`${fieldLabel} universities in ${dest} — exact course first, related next, then check-official`, `${dest} mein ${fieldLabel} universities — exact course pehle, related baad mein, phir check-official`, `${dest} میں ${fieldLabel} یونیورسٹیاں — درست کورس پہلے، پھر متعلقہ ہم فیلڈ`, `جامعات ${fieldLabel} في ${dest} — البرنامج الدقيق أولاً، ثم المرتبط في المجال نفسه`]) : t([`Universities in ${dest}`, `${dest} ki universities`, `${dest} کی یونیورسٹیاں`, `جامعات ${dest}`])}
          </h4>
          {uniLoading ? (
            <p role="status" className="mt-2 text-base font-semibold text-[var(--dim)]">
              {t(["Loading universities for this country… please wait.", "Is mulk ki universities load ho rahi hain… baraye meharbani intezar karein.", "اس ملک کی یونیورسٹیاں لوڈ ہو رہی ہیں… برائے مہربانی انتظار کریں۔", "جارٍ تحميل جامعات هذا البلد… يرجى الانتظار."])}
            </p>
          ) : chipUniversities.length > 0 ? (
            <>
              <p className="mt-1.5 text-base leading-relaxed">
                {fieldLabel
                  ? t([`Showing ${chipUniversities.length} universities for ${dest} (${chipExactUniCount} named for your exact course first, related same-field next, then this country's other directory universities labelled check-official), out of ${uniTotal} in our directory. Universities always show — never an empty page. A check-official university is not claimed to offer your field: open its official website and confirm the exact ${fieldLabel} programme, deadline and fee there yourself.`,
                       `${dest} ke liye ${chipUniversities.length} universities dikh rahi hain (${chipExactUniCount} exact course ke naam wali pehle, related same-field baad mein, phir is mulk ki baaki directory universities check-official label ke saath), directory ki kul ${uniTotal} mein se. Universities hamesha dikhti hain — khaali page kabhi nahi. Check-official university ke baray mein dawa nahi ke wahan aap ki field hai: us ki official website khol kar exact ${fieldLabel} programme, deadline aur fee khud confirm karein.`,
                       `${fieldLabel} یونیورسٹیاں دکھائی جا رہی ہیں (${chipUniversities.length} ملیں، یونیورسٹی کے نام کے فیلڈ الفاظ سے) — ${dest} کی ڈائریکٹری کی کل ${uniTotal} میں سے۔ یونیورسٹیاں ہمیشہ دکھتی ہیں — درست پہلے، متعلقہ بعد میں، پھر اس ملک کی باقی یونیورسٹیاں چیک-آفیشل لیبل کے ساتھ۔ سرکاری یونیورسٹی ویب سائٹ کھول کر درست ${fieldLabel} پروگرام خود تصدیق کریں۔`,
                       `تظهر جامعات ${fieldLabel} (${chipUniversities.length} وُجدت بكلمات المجال في اسم الجامعة) من أصل ${uniTotal} في دليلنا لـ${dest}. الجامعات تظهر دائماً — الدقيقة أولاً، والمرتبطة بعدها، ثم بقية جامعات هذا البلد بوسم التحقق الرسمي. افتح موقع الجامعة الرسمي وأكّد برنامج ${fieldLabel} الدقيق بنفسك.`])
                  : t([`${uniTotal} universities in our directory for ${dest}. Open the official university website and find Admissions / Apply there yourself.`,
                    `${dest} ke liye hamari directory mein ${uniTotal} universities hain. Official university website khol kar Admissions / Apply khud dhoondhein.`,
                    `${dest} کے لیے ہماری ڈائریکٹری میں ${uniTotal} یونیورسٹیاں ہیں۔ سرکاری یونیورسٹی ویب سائٹ کھول کر داخلہ/اپلائی خود تلاش کریں۔`,
                    `${uniTotal} جامعة في دليلنا لـ${dest}. افتح موقع الجامعة الرسمي وابحث عن القبول/التقديم بنفسك.`])}
              </p>
              <StructuredText force className="mt-1 text-base leading-relaxed text-[var(--dim)]" text={t(["Arranged by field from words in each university's name (Medical, Technology, Business…); general universities are separate. The directory states no field or funding — confirm your exact programme on the official website.",
                    "Har university ke naam ke alfaz se field ke hisab se arrange (Medical, Technology, Business…); general universities alag hain. Directory field ya funding nahi batati — exact programme official website par confirm karein.",
                    "ہر یونیورسٹی کے نام کے الفاظ سے فیلڈ کے حساب سے ترتیب (Medical، Technology، Business…)؛ عمومی یونیورسٹیاں الگ ہیں۔ ڈائریکٹری فیلڈ یا فنڈنگ نہیں بتاتی — درست پروگرام سرکاری ویب سائٹ پر تصدیق کریں۔",
                    "مرتبة حسب المجال من كلمات في اسم كل جامعة (طبية، تقنية، أعمال…)؛ والجامعات العامة منفصلة. الدليل لا يذكر مجالاً أو تمويلاً — أكّد برنامجك الدقيق في الموقع الرسمي."])} />
              {(fieldSelected
                ? [{ group: fieldGroup(tickedFieldIds[0] ?? "all"), items: chipUniversities }]
                : groupDirectoryByField(chipUniversities)).map(({ group, items }) => {
                const Icon = group.icon;
                const colour = FIELD_COLOURS[group.id] ?? "#38505c";
                return (
                  <div key={group.id} className="mt-3">
                    <h5 className="flex items-center gap-2 text-base font-extrabold">
                      <span aria-hidden className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-white" style={{ backgroundColor: colour }}>
                        <Icon size={19} />
                      </span>
                      {fieldLabel ? `${fieldLabel} — ${t(["exact first, related next, then check-official", "exact pehle, related baad mein, phir check-official", "درست پہلے، متعلقہ بعد میں، پھر چیک-آفیشل", "الدقيق أولاً، والمرتبط بعده، ثم التحقق الرسمي"])}` : t(group.label)} ({items.length})
                    </h5>
                    <ul className="mt-2 space-y-2">
                      {items.map((u) => {
                        const site = u.webPages[0] ?? "";
                        return (
                          <li key={`${u.name}-${u.domains[0] ?? ""}`} className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3.5">
                            <p className="text-base font-extrabold leading-snug">{u.name}</p>
                            <span className={`mt-1.5 inline-block ${eligibilityBadgeClass("check")}`}>{eligibilityBadge("check", t)}</span>
                            {fieldLabel && (
                              <span className="ml-1.5 mt-1.5 inline-block rounded-full bg-[#1d4ed8]/10 px-3 py-1.5 text-xs font-extrabold text-[#1d4ed8] dark:text-[#93c5fd]">
                                {directoryMatchedSubfields(u.name, props.subfield).length
                                  ? `${t(["Exact course field in the name", "Exact course field naam mein hai", "درست کورس فیلڈ نام میں ہے", "مجال البرنامج الدقيق في الاسم"])}: ${directoryMatchedSubfields(u.name, props.subfield).map((id) => subLabelFor("study", id, lang)).join(" + ")}`
                                  : directoryMatchTier(u.name, props.field, chipSubfield) === "related"
                                    ? t(["Related same-field university — exact course not proven", "Related same-field university — exact course proven nahi", "متعلقہ ہم فیلڈ یونیورسٹی — درست کورس ثابت نہیں", "جامعة مرتبطة في المجال نفسه — البرنامج الدقيق غير مثبت"])
                                    : t([`Directory university in ${dest} — your exact programme is not verified here, check the official site`, `Directory university ${dest} mein — aap ka exact programme yahan verified nahi, official site check karein`, `ڈائریکٹری یونیورسٹی ${dest} میں — آپ کا درست پروگرام یہاں تصدیق شدہ نہیں، سرکاری سائٹ چیک کریں`, `جامعة دليل في ${dest} — برنامجك الدقيق غير موثّق هنا، تحقق من الموقع الرسمي`])}
                              </span>
                            )}
                            <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">{t(["Directory entry only — programme eligibility (marks/GPA, IELTS, subjects) is not stated here. Confirm your exact programme on the official website before applying or paying.", "Sirf directory entry hai — programme eligibility (marks/GPA, IELTS, subjects) yahan nahi likhi. Apply ya pay karne se pehle exact programme official website par confirm karein.", "صرف ڈائریکٹری اندراج ہے — پروگرام اہلیت یہاں نہیں لکھی۔", "إدخال دليل فقط — أهلية البرنامج غير مذكورة هنا."])}</p>
                            {u.stateProvince && <p className="text-sm font-semibold text-[var(--dim)]">{u.stateProvince} · {dest}</p>}
                            {site && (<>
                              <DeadlineFeeBox facts={DIRECTORY_UNIVERSITY_FACTS} lang={lang} compact className="mb-2" />
                              <StepByStepLinks lang={lang} className="mb-2" steps={universityStepLinks({ name: u.name, url: site, country: dest, residence: ctx.residence, facts: DIRECTORY_UNIVERSITY_FACTS })} />
                              <a href={site} target="_blank" rel="noreferrer"
                                aria-label={`${t(["Open official website", "Official website kholein", "سرکاری ویب سائٹ کھولیں", "افتح الموقع الرسمي"])}: ${domainOf(site)}`}
                                className="mt-1.5 flex min-h-[48px] items-center justify-between gap-2 rounded-xl border-2 border-[#1d4ed8] px-3.5 py-2 font-extrabold dark:border-[#a67c1f]">
                                <span className="break-all" dir="ltr">{domainOf(site)}</span>
                                <ExternalLink size={20} className="shrink-0" aria-hidden />
                              </a>
                            </>)}
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                );
              })}
            </>
          ) : uniLoadError ? (
            <div role="alert" className="mt-2 rounded-2xl bg-[#a51f18]/10 p-4">
              <p className="font-extrabold text-[var(--red)]">{t([`Universities for ${dest} could not load right now — this is a loading problem, not an empty country.`, `${dest} ki universities abhi load nahi hui — yeh loading ka masla hai, khaali mulk nahi hai.`, `${dest} کی یونیورسٹیاں ابھی لوڈ نہیں ہوئیں — یہ لوڈنگ کا مسئلہ ہے۔`, `تعذّر تحميل جامعات ${dest} الآن — هذه مشكلة تحميل.`])}</p>
              <p className="mt-1 text-base leading-relaxed">{t(["Check your internet and try again. The verified routes below still show.", "Internet check karke dobara koshish karein. Verified routes neeche phir bhi dikhte hain.", "انٹرنیٹ چیک کر کے دوبارہ کوشش کریں۔", "تحقق من الإنترنت وحاول مجدداً."])}</p>
              <button type="button" onClick={() => { void countriesQ.refetch(); void uniQ.refetch(); }}
                aria-label={t([`Try loading ${dest} universities again`, `${dest} ki universities dobara load karein`, `${dest} کی یونیورسٹیاں دوبارہ لوڈ کریں`, `حاول تحميل جامعات ${dest} مجدداً`])}
                className="mt-3 min-h-11 rounded-xl bg-[#1d4ed8] px-4 py-2.5 font-extrabold text-white dark:bg-[#a67c1f] dark:text-[#0b1220]">
                {t(["Try again", "Dobara koshish karein", "دوبارہ کوشش کریں", "حاول مجدداً"])}
              </button>
              {destPortal && (
                <div className="mt-3">
                  <p className="text-base leading-relaxed"><strong>{destPortal.label}.</strong> {destPortal.note}</p>
                  <a href={destPortal.url} target="_blank" rel="noreferrer"
                    aria-label={`${t(["Open official study route", "Official study route kholein", "سرکاری اسٹڈی راستہ کھولیں", "افتح مسار الدراسة الرسمي"])}: ${destPortal.label}`}
                    className="mt-2 flex min-h-[48px] items-center justify-between gap-2 rounded-xl border-2 border-[#1d4ed8] px-3.5 py-2 font-extrabold dark:border-[#a67c1f]">
                    <span className="break-all" dir="ltr">{destPortal.url}</span>
                    <ExternalLink size={20} className="shrink-0" aria-hidden />
                  </a>
                </div>
              )}
            </div>
          ) : (
            <div className="mt-2 rounded-2xl bg-[var(--surface2)] p-3.5">
              <p className="text-base leading-relaxed">
                {t([`No university for ${dest} is loaded in our directory yet — that is why this section has no university cards. This does not mean ${dest} has no universities, and we will not invent one. Use the official ${dest} study route below, in order, and confirm the institution, programme, deadline and fee there yourself. The verified routes below still show.`,
                     `Hamari directory mein ${dest} ki koi university abhi load nahi — is liye is section mein university cards nahi hain. Is ka matlab yeh nahi ke ${dest} mein universities nahi hain, aur hum jhooti university nahi banayenge. Neeche diya official ${dest} study route order mein use karein aur institution, programme, deadline aur fee wahin khud confirm karein. Verified routes neeche phir bhi dikhte hain.`,
                     `ہماری ڈائریکٹری میں ${dest} کی کوئی یونیورسٹی ابھی لوڈ نہیں — اس کا مطلب یہ نہیں کہ ${dest} میں یونیورسٹیاں نہیں ہیں۔ نیچے دیا سرکاری راستہ استعمال کریں۔`,
                     `لا جامعة لـ${dest} محمّلة في دليلنا بعد — وهذا لا يعني أن ${dest} بلا جامعات. استخدم المسار الرسمي أدناه.`])}
              </p>
              {destPortal ? (
                <>
                  <p className="mt-2 text-base leading-relaxed"><strong>{destPortal.label}.</strong> {destPortal.note}</p>
                  <DeadlineFeeBox facts={DIRECTORY_UNIVERSITY_FACTS} lang={lang} compact className="my-2" />
                  <StepByStepLinks lang={lang} className="mb-2" steps={universityStepLinks({ name: `${dest} official study route`, url: destPortal.url, country: dest, residence: ctx.residence, facts: DIRECTORY_UNIVERSITY_FACTS })} />
                  <a href={destPortal.url} target="_blank" rel="noreferrer"
                    aria-label={`${t(["Open official study route", "Official study route kholein", "سرکاری اسٹڈی راستہ کھولیں", "افتح مسار الدراسة الرسمي"])}: ${destPortal.label}`}
                    className="mt-1.5 flex min-h-[48px] items-center justify-between gap-2 rounded-xl border-2 border-[#1d4ed8] px-3.5 py-2 font-extrabold dark:border-[#a67c1f]">
                    <span className="break-all" dir="ltr">{destPortal.url}</span>
                    <ExternalLink size={20} className="shrink-0" aria-hidden />
                  </a>
                </>
              ) : (
                <p className="mt-2 text-base font-bold leading-relaxed">{t([`No verified official study portal for ${dest} is loaded yet, so we will not guess a link. Check recognition on WHED and confirm the institution with ${dest}'s education ministry / embassy directly before paying anyone.`, `${dest} ka verified official study portal abhi load nahi, is liye link ka andaza nahi lagayenge. WHED par recognition check karein aur institution ${dest} ki education ministry / embassy se direct confirm karein, paisay dene se pehle.`, `${dest} کا تصدیق شدہ سرکاری پورٹل ابھی موجود نہیں۔`, `لا بوابة دراسة رسمية موثّقة لـ${dest} محمّلة بعد.`])}</p>
              )}
            </div>
          )}
          {props.onOpenUniversities && (
            <button type="button" onClick={props.onOpenUniversities}
              aria-label={fieldLabel
                ? t([`See ${fieldLabel} and related same-field universities in ${dest}`, `${dest} mein ${fieldLabel} aur related same-field universities dekhein`, `${dest} میں ${fieldLabel} اور متعلقہ ہم فیلڈ یونیورسٹیاں دیکھیں`, `شاهد جامعات ${fieldLabel} والمرتبطة في المجال نفسه في ${dest}`])
                : t([`See all universities in ${dest}`, `${dest} ki saari universities dekhein`, `${dest} کی تمام یونیورسٹیاں دیکھیں`, `شاهد كل جامعات ${dest}`])}
              className="mt-3 flex min-h-[56px] w-full items-center justify-center gap-2 rounded-2xl bg-[#1d4ed8] px-5 py-3 text-base font-extrabold text-white dark:bg-[#a67c1f] dark:text-[#0b1220]">
              <Building2 size={22} aria-hidden />
              {fieldLabel
                ? t([`See ${fieldLabel} + related same-field universities in this country`, `Is mulk mein ${fieldLabel} + related same-field universities dekhein`, `اس ملک میں ${fieldLabel} + متعلقہ ہم فیلڈ یونیورسٹیاں دیکھیں`, `شاهد جامعات ${fieldLabel} والمرتبطة في المجال نفسه في هذا البلد`])
                : t(["See all universities in this country", "Is mulk ki saari universities dekhein", "اس ملک کی تمام یونیورسٹیاں دیکھیں", "شاهد كل جامعات هذا البلد"])}
            </button>
          )}

          <h4 className="mt-5 flex items-center gap-2 text-lg font-extrabold">
            <Sparkles className="shrink-0 text-[var(--gold)]" aria-hidden />
            {fieldLabel ? t([`${fieldLabel} study routes & scholarships in ${dest} — exact course first (${chipExactRouteCount}), then related same-field (${chipRoutes.length - chipExactRouteCount})`, `${dest} mein ${fieldLabel} study routes aur scholarships — exact course pehle (${chipExactRouteCount}), phir related same-field (${chipRoutes.length - chipExactRouteCount})`, `${dest} میں ${fieldLabel} اسٹڈی راستے اور اسکالرشپس — درست کورس پہلے (${chipExactRouteCount})، پھر متعلقہ ہم فیلڈ (${chipRoutes.length - chipExactRouteCount})`, `مسارات ومنح ${fieldLabel} في ${dest} — البرنامج الدقيق أولاً (${chipExactRouteCount})، ثم المرتبط في المجال نفسه (${chipRoutes.length - chipExactRouteCount})`]) : t([`Study routes & scholarships in ${dest}, arranged by field`, `${dest} mein study routes aur scholarships, field ke hisab se arrange`, `${dest} میں اسٹڈی راستے اور اسکالرشپس، فیلڈ کے حساب سے ترتیب`, `مسارات الدراسة والمنح في ${dest}، مرتبة حسب المجال`])}
          </h4>
          {chipRoutes.length > 0 ? (fieldSelected
            ? [{ group: fieldGroup(tickedFieldIds[0] ?? "all"), items: chipRoutes }]
            : groupListingsByField(chipRoutes)).map(({ group, items }) => {
            const Icon = group.icon;
            const colour = FIELD_COLOURS[group.id] ?? "#1d4ed8";
            return (
              <div key={group.id} className="mt-3">
                <h5 className="flex items-center gap-2 text-base font-extrabold">
                  <span aria-hidden className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-white" style={{ backgroundColor: colour }}>
                    <Icon size={19} />
                  </span>
                  {fieldLabel ? `${fieldLabel} — ${t(["exact first, related same-field after", "exact pehle, related same-field baad mein", "درست پہلے، متعلقہ ہم فیلڈ بعد میں", "الدقيق أولاً، والمرتبط في المجال نفسه بعده"])}` : t(group.label)} ({items.length})
                </h5>
                <ul className="mt-2 space-y-2">
                  {(fieldSelected ? items : items.slice(0, 3)).map((s) => (
                    <li key={s.id} className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3.5">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <p className="min-w-0 flex-1 text-base font-extrabold leading-snug">{displayTitle(s)}</p>
                        <span className="flex flex-wrap gap-1.5">
                          <span className={eligibilityBadgeClass(studyRouteVerdicts.get(s.id)?.state ?? "check")}>{eligibilityBadge(studyRouteVerdicts.get(s.id)?.state ?? "check", t)}</span>
                          {fieldLabel && (
                            <span className="rounded-full bg-[#1d4ed8]/10 px-3 py-1.5 text-xs font-extrabold text-[#1d4ed8] dark:text-[#93c5fd]">
                              {listingMatchedSubfields(s, props.subfield).length
                                ? `${t(["Exact course", "Exact course", "درست کورس", "البرنامج الدقيق"])}: ${listingMatchedSubfields(s, props.subfield).map((id) => subLabelFor("study", id, lang)).join(" + ")}`
                                : t(["Related same-field course", "Related same-field course", "متعلقہ ہم فیلڈ کورس", "برنامج مرتبط في المجال نفسه"])}
                            </span>
                          )}
                          <DaysLeftChip deadline={effectiveDeadline(s)} status={effectiveStatus(s)} labels={quadCompareLabels(t)} chipLabel={laterDeadlineOpen(s) ? s.laterDeadlineChipLabel : s.deadlineChipLabel} />
                        </span>
                      </div>
                      {(studyRouteVerdicts.get(s.id)?.notes.length ?? 0) > 0 && (
                        <ul className="mt-1 list-disc space-y-0.5 pl-5 text-sm leading-relaxed text-[var(--dim)]">
                          {studyRouteVerdicts.get(s.id)!.notes.slice(0, 3).map((n) => <li key={n}>{n}</li>)}
                        </ul>
                      )}
                      <p className="mt-0.5 text-sm font-semibold text-[var(--dim)]">
                        {s.country} · {s.level}
                        {s.deadlineChipLabel ? <> · {s.deadlineChipLabel}</> : s.deadline ? <> · {t(["Last date", "Aakhri tareekh", "آخری تاریخ", "آخر موعد"])}: {fmtDate(s.deadline, localeForLang(lang))}</> : <> · {t(["Deadline not confirmed — check official page", "Deadline confirm nahi — official page check karein", "آخری تاریخ تصدیق شدہ نہیں — سرکاری صفحہ دیکھیں", "الموعد غير مؤكد — تحقق من الصفحة الرسمية"])}</>}
                      </p>
                      <DeadlineFeeBox facts={studyDeadlineFee(s)} lang={lang} compact className="mb-2" />
                      <StepByStepLinks lang={lang} className="mb-2" steps={studyStepLinks(s)} />
                      <a href={s.url} target="_blank" rel="noreferrer"
                        aria-label={`${t(["Open official website", "Official website kholein", "سرکاری ویب سائٹ کھولیں", "افتح الموقع الرسمي"])}: ${domainOf(s.url)}`}
                        className="mt-1.5 flex min-h-[48px] items-center justify-between gap-2 rounded-xl border-2 border-[#1d4ed8] px-3.5 py-2 font-extrabold dark:border-[#a67c1f]">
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
                ? t([`We have no verified ${fieldLabel} study route loaded for ${dest} yet — neither the exact course nor any related course in the same field — so this section is honestly empty and other fields are not shown. Check the ${fieldLabel} and related same-field universities above and the official embassy website — never pay an agent for admission.`,
                     `${dest} ke liye hamary paas abhi verified ${fieldLabel} study route load nahi hai — na exact course, na usi field ka koi related course — is liye yeh section sach mein khaali hai aur doosri fields nahi dikhayi jatin. Oopar ${fieldLabel} aur related same-field universities aur official embassy website check karein — admission ke liye agent ko paisay kabhi na dein.`,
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
            {workFamilyTrades
              ? t([`Work channels for ${dest} — exact work first, then related same-field`, `${dest} ke liye work channels — exact kaam pehle, phir related same-field`, `${dest} کے لیے ورک چینلز — درست کام پہلے، پھر متعلقہ ہم فیلڈ`, `قنوات العمل لـ${dest} — العمل الدقيق أولاً، ثم المرتبط في المجال نفسه`])
              : t([`Work channels for ${dest}`, `${dest} ke liye work channels`, `${dest} کے لیے ورک چینلز`, `قنوات العمل لـ${dest}`])}
          </h4>
          {workChannels.length > 0 ? (
            <ul className="mt-2.5 space-y-2">
              {workChannels.map((j) => (
                <li key={j.id} className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3.5">
                  <p className="text-base font-extrabold leading-snug">{j.title}</p>
                  <span className={`mt-1.5 inline-block ${eligibilityBadgeClass(workVerdicts.get(j.id)?.state ?? "check")}`}>{eligibilityBadge(workVerdicts.get(j.id)?.state ?? "check", t)}</span>
                  {workFamilyTrades && (
                    <span className="ml-1.5 mt-1.5 inline-block rounded-full bg-[#1d4ed8]/10 px-3 py-1.5 text-xs font-extrabold text-[#1d4ed8] dark:text-[#93c5fd]">
                      {(j.id === "belgium-single-permit" || j.id === "austria-rwr-blue-card" || j.id === "sweden-work-permit" || j.id === "france-talent-work" || j.id === "spain-highly-qualified" || j.id === "spain-digital-nomad" || j.id === "italy-work" || j.id === "portugal-work" || j.id === "czechia-work" || j.id === "greece-work" || j.id === "malta-work" || j.id === "hungary-work" || j.id === "romania-work-visa" || j.id === "croatia-work-permit" || j.id === "lithuania-work" || j.id === "bulgaria-work" || j.id === "estonia-work" || j.id === "slovakia-work" || j.id === "cyprus-work" || j.id === "latvia-work" || j.id === "slovenia-work")
                        ? t(["Check if you qualify — dedicated route, not every trade", "Check karein qualify karte hain ya nahi — dedicated route, har trade nahi", "چیک کریں آپ اہل ہیں یا نہیں — مخصوص راستہ، ہر ہنر نہیں", "تحقق هل تؤهل — مسار مخصص، ليس لكل مهنة"])
                        : workTierOf(j) === "exact"
                          ? `${t(["Exact work", "Exact kaam", "درست کام", "العمل الدقيق"])}${workMatchedSubs(j).length ? `: ${workMatchedSubs(j).map((id) => subLabelFor("work", id, lang)).join(" + ")}` : ""}`
                          : workTierOf(j) === "related"
                            ? t(["Related same-field job", "Related same-field job", "متعلقہ ہم فیلڈ نوکری", "وظيفة مرتبطة في المجال نفسه"])
                            : t(["General channel — check exact advert", "General channel — exact advert check karein", "عمومی چینل — درست اشتہار چیک کریں", "قناة عامة — تحقق من الإعلان الدقيق"])}
                    </span>
                  )}
                  {(workVerdicts.get(j.id)?.notes.length ?? 0) > 0 && (
                    <ul className="mt-1 list-disc space-y-0.5 pl-5 text-sm leading-relaxed text-[var(--dim)]">
                      {workVerdicts.get(j.id)!.notes.slice(0, 3).map((n) => <li key={n}>{n}</li>)}
                    </ul>
                  )}
                  <p className="mt-0.5 text-sm font-semibold text-[var(--dim)]">
                    {t(["Work", "Kaam", "کام", "العمل"])}: {j.trades.join(", ")}
                  </p>
                  <DeadlineFeeBox facts={jobDeadlineFee(j)} lang={lang} compact className="mb-2" />
                  <StepByStepLinks lang={lang} className="mb-2" steps={jobStepLinks(j)} />
                  <a href={j.url} target="_blank" rel="noreferrer"
                    aria-label={`${t(["Open official website", "Official website kholein", "سرکاری ویب سائٹ کھولیں", "افتح الموقع الرسمي"])}: ${domainOf(j.url)}`}
                    className="mt-1.5 flex min-h-[48px] items-center justify-between gap-2 rounded-xl border-2 border-[#1d4ed8] px-3.5 py-2 font-extrabold dark:border-[#a67c1f]">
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

/* Save result (optional login, 29 Dec 2026): the Guide opens for
   everyone. A guest's save stays on this device and merges into the
   account if they later choose to log in; a signed-in user's save
   goes to their account database. Email updates are not faked —
   nothing is sent until the owner connects an email provider. */
function SaveResultCard(props: { t: (q: Quad) => string; door: EasyDoor; summary: string; signedIn?: boolean; onLoginOptional?: () => void }) {
  const { t } = props;
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const save = async () => {
    setBusy(true); setNote("");
    try {
      const r = await api.toggleSaved({ token: getSessionToken() || undefined, kind: props.door, refId: `guide-${props.door}-${props.summary}`.slice(0, 80), title: props.summary.slice(0, 200), deadline: null });
      setSaved(r.saved);
    } catch (e) { setNote(e instanceof Error ? e.message : "Could not save. Please try again."); }
    setBusy(false);
  };
  return (
    <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-sm sm:p-5" aria-label={t(["Add your result to Favourites", "Apna result Favourites mein dalen", "اپنا نتیجہ پسندیدہ میں شامل کریں", "أضف نتيجتك إلى المفضلة"])}>
      <h3 className="text-lg font-bold">{props.signedIn
        ? t(["Save your result in your account", "Apna result apne account mein save karein", "اپنا نتیجہ اپنے اکاؤنٹ میں محفوظ کریں", "احفظ نتيجتك في حسابك"])
        : t(["Save your result on this device", "Apna result is device par save karein", "اپنا نتیجہ اس ڈیوائس پر محفوظ کریں", "احفظ نتيجتك على هذا الجهاز"])}</h3>
      <StructuredText force className="mt-1 text-[15px] leading-relaxed text-[var(--dim)]" text={props.signedIn
          ? t(["Your result saves in your account, so you can come back to it anytime on any phone. Documents stay on your phone; Export/Delete My Data is in My Data & Privacy.",
              "Aap ka result aap ke account mein save hota hai, taake aap kabhi bhi kisi bhi phone se wapas aa saken. Documents phone par rehte hain; Export/Delete My Data, My Data & Privacy mein hai.",
              "آپ کا نتیجہ آپ کے اکاؤنٹ میں محفوظ ہوتا ہے۔ دستاویزات فون پر رہتی ہیں۔",
              "تُحفظ نتيجتك في حسابك. المستندات تبقى على هاتفك."])
          : t(["No login needed — this saves on this device. Login is optional: if you log in, our updates keep reaching you, all your data saves in your account on every device, and you use our tools signed in.",
              "Login zaroori nahi — ye is device par save hota hai. Login optional hai: agar login karein to hamari updates milti rahen gi, saara data account mein har device par save hoga, aur tools login karke use honge.",
              "لاگ ان ضروری نہیں — یہ اس ڈیوائس پر محفوظ ہوتا ہے۔ لاگ ان اختیاری ہے: اگر لاگ ان کریں تو ہماری اپڈیٹس ملتی رہیں گی، سارا ڈیٹا اکاؤنٹ میں ہر ڈیوائس پر محفوظ ہوگا، اور ٹولز لاگ ان کر کے استعمال ہوں گے۔",
              "لا حاجة لتسجيل الدخول — يُحفظ هذا على جهازك. تسجيل الدخول اختياري: إذا سجلت تصلك تحديثاتنا وتُحفظ كل بياناتك في حسابك على كل جهاز وتستخدم أدواتنا وأنت مسجل."])} />
      <button type="button" onClick={() => void save()} disabled={busy}
        className="mt-3 flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl bg-[#1d4ed8] px-5 py-3 font-semibold text-white dark:bg-[#7cc4de] dark:text-[#0b1116] sm:w-auto">
        <CheckCircle2 size={20} aria-hidden /> {saved
          ? (props.signedIn
            ? t(["Saved in your account ✓ — tap again to remove", "Account mein save ho gaya ✓ — hatane ke liye dobara dabayein", "آپ کے اکاؤنٹ میں محفوظ ہو گیا ✓", "تم الحفظ في حسابك ✓"])
            : t(["Saved on this device ✓ — tap again to remove", "Is device par save ho gaya ✓ — hatane ke liye dobara dabayein", "اس ڈیوائس پر محفوظ ہو گیا ✓", "تم الحفظ على هذا الجهاز ✓"]))
          : busy ? t(["Saving…", "Save ho raha hai…", "محفوظ ہو رہا ہے…", "جارٍ الحفظ…"]) : t(["Add this result to Favourites", "Ye result Favourites mein dalen", "یہ نتیجہ پسندیدہ میں شامل کریں", "أضف هذه النتيجة إلى المفضلة"])}
      </button>
      {!props.signedIn && props.onLoginOptional && (
        <button type="button" onClick={props.onLoginOptional}
          className="mt-2.5 flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-5 py-3 font-bold sm:w-auto">
          {t(["Login (optional) — updates + data in my account", "Login (optional) — updates + data mere account mein", "لاگ ان (اختیاری) — اپڈیٹس + ڈیٹا میرے اکاؤنٹ میں", "تسجيل الدخول (اختياري) — التحديثات + البيانات في حسابي"])}
        </button>
      )}
      {note && <p role="alert" className="mt-2 text-[15px] font-semibold text-[var(--red)]">{note}</p>}
    </section>
  );
}

/* Route badge (E2B2-style, adapted): does this route need anyone in
   the middle? Direct = you apply yourself on the official site.
   Depends = an official centre / licensed operator / employer step
   may be part of the official route — never a private agent selling
   a guarantee. Derived only from the route's own stated text. */
/* Required tests block (25 Dec 2026): every Guide option card and
   the chosen-option requirements panel show which tests are
   required, which to check officially, which are optional and
   which are not required — nationality-aware, never invented. */
export function RequiredTestsBlock(props: { tests?: RequiredTest[]; t: (q: Quad) => string }) {
  const tests = props.tests ?? [];
  if (!tests.length) return null;
  const t = props.t;
  return (
    <div className="mt-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3.5" aria-label={t(["Required tests", "Required tests", "لازمی ٹیسٹ", "الاختبارات المطلوبة"])}>
      <p className="text-base font-extrabold">{t(["Required tests — check before you apply", "Required tests — apply se pehle check karein", "لازمی ٹیسٹ — اپلائی سے پہلے چیک کریں", "الاختبارات المطلوبة — تحقق قبل التقديم"])}</p>
      <ul className="mt-2 space-y-2">
        {tests.map((x) => (
          <li key={x.id} className="text-base leading-relaxed">
            <span className="flex flex-wrap items-center gap-2">
              <span className={testStatusClass(x.status)}>{t(TEST_STATUS_LABEL[x.status])}</span>
              <strong>{x.name}</strong>
            </span>
            <StructuredText text={x.detail} className="mt-1 text-sm text-[var(--dim)]" />
          </li>
        ))}
      </ul>
      <p className="mt-2 text-sm font-semibold leading-relaxed text-[var(--dim)]">
        {t(["Book a test only on the official test provider's website, and only the exact test/version your official programme or visa page names.",
            "Test sirf official test provider ki website par book karein, aur sirf wohi exact test/version jo aap ka official programme ya visa page mangta hai.",
            "ٹیسٹ صرف سرکاری ٹیسٹ فراہم کنندہ کی ویب سائٹ پر بک کریں، اور صرف وہی درست ٹیسٹ/ورژن جو آپ کا سرکاری پروگرام یا ویزا صفحہ مانگتا ہے۔",
            "احجز الاختبار فقط في موقع مزوّد الاختبار الرسمي، وفقط الاختبار/الإصدار الدقيق الذي يسميه برنامجك أو صفحة تأشيرتك الرسمية."])}
      </p>
    </div>
  );
}

function routeKind(door: EasyDoor, r: EasyResult): "direct" | "depends" {
  if (door === "hajj") return "depends";
  const text = `${r.title} ${r.canApply} ${r.nextStep}`.toLowerCase();
  if (/beoe|promoter|licensed operator|authorised agent|authorized agent|moRA-attested|mora-attested|embassy\/consulate\/centre/.test(text)) return "depends";
  if (!r.url) return "depends";
  return "direct";
}
const ROUTE_LABEL: Record<"direct" | "depends", Quad> = {
  direct: ["Direct — no agent needed", "Direct — agent nahi chahiye", "براہ راست — ایجنٹ نہیں چاہیے", "مباشر — لا حاجة لوكيل"],
  depends: ["Depends — official centre/operator step", "Depends — official centre/operator step hai", "منحصر — سرکاری مرکز/آپریٹر قدم ہے", "يعتمد — خطوة مركز/مشغّل رسمي"],
};
/* Short fee for the card strip: only a figure the route itself
   states; otherwise honest "Check official", never invented. */
function shortFee(r: EasyResult, t: (q: Quad) => string): string {
  if (/^FREE\b/i.test(r.applicationFee)) return t(["FREE*", "FREE*", "مفت*", "مجاني*"]);
  /* Salary is never a fee: when the fee text says the exact fee is
     not confirmed / check official before any amount, later amounts
     in that text are salary floors — the chip must not lift one. */
  const m = r.applicationFee.match(/(?:US\$|USD|EUR|€|£|QR|QAR|AED|JPY|DKK|CAD|AUD|NZD|Rs\.?|PKR)\s?[\d,]+(?:\.\d+)?/i);
  const caveat = r.applicationFee.search(/not confirmed|check the official|check official/i);
  if (m && caveat >= 0 && caveat < (m.index ?? 0))
    return t(["Check official*", "Official check karein*", "سرکاری چیک کریں*", "تحقق رسمياً*"]);
  return m ? `${m[0]}*` : t(["Check official*", "Official check karein*", "سرکاری چیک کریں*", "تحقق رسمياً*"]);
}

/* Verified timeline line (25 Dec 2026): only a real catalogue
   deadline, or a processing range the route itself states in its
   verified time note. Anything else honestly says check official —
   processing times and decision dates are never invented. */
function timelineLine(r: EasyResult, t: (q: Quad) => string, lang: Lang): string {
  // Cutoff-aware status wins over the local calendar date: an open
  // listing whose stated date is already yesterday locally (east of
  // Europe, explicit official cutoff not yet reached) is closing
  // now, never expired.
  const deadlinePassed = !!r.deadline && isExpired(r.deadline) && r.deadlineStatus !== "open";
  if (r.deadlineChipLabel && !deadlinePassed) {
    return `${t(["Timeline", "Timeline", "ٹائم لائن", "الجدول الزمني"])}: ${r.deadlineChipLabel}`;
  }
  if (r.deadline && !deadlinePassed) {
    const rawDays = Math.round((new Date(`${r.deadline}T00:00:00`).getTime() - new Date(new Date().toDateString()).getTime()) / 86400000);
    const days = rawDays < 0 ? 0 : rawDays;
    const left = days === 0
      ? t(["last day today", "aaj aakhri din", "آج آخری دن", "اليوم آخر يوم"])
      : `${days} ${t(["days left", "din baqi", "دن باقی", "يوم متبقٍ"])}`;
    return `${t(["Timeline", "Timeline", "ٹائم لائن", "الجدول الزمني"])}: ${t(["Apply by", "Apply karein", "اپلائی کریں", "قدّم قبل"])} ${fmtDate(r.deadline, localeForLang(lang))} (${left})`;
  }
  const range = r.lastDate.match(/[^.]*\b\d+\s*(?:–|-|to|and)\s*\d+\s*(?:calendar\s*)?(?:days|weeks|months)\b[^.]*/i)
    ?? r.lastDate.match(/[^.]*\bdecisions?\b[^.]*\b\d+\s*(?:calendar\s*)?(?:days|weeks|months)\b[^.]*/i);
  if (range && !/check official|not confirmed|differ/i.test(range[0])) {
    return `${t(["Timeline", "Timeline", "ٹائم لائن", "الجدول الزمني"])}: ${range[0].trim()}.`;
  }
  return t(["Timeline: check official page", "Timeline: official page check karein", "ٹائم لائن: سرکاری صفحہ چیک کریں", "الجدول الزمني: تحقق في الصفحة الرسمية"]);
}

/* Chip predicate over verified fields only. Text fallbacks read the
   route's own stated fee/funding words (fee-exempt, fully funded);
   anything unknown returns false so the chip hides it honestly. */
function chipMatches(r: EasyResult, chip: ChipId): boolean {
  if (chip === "deadline") {
    if (!r.deadline || (isExpired(r.deadline) && r.deadlineStatus !== "open")) return false;
    const days = (new Date(`${r.deadline}T00:00:00`).getTime() - Date.now()) / 86400000;
    return days <= 90;
  }
  if (chip === "scholarship") {
    if (r.scholarship !== undefined) return r.scholarship;
    return !!r.fundingType && /scholarship/i.test(r.fundingType) && !/no scholarship/i.test(r.fundingType);
  }
  if (chip === "fully") {
    if (r.fullyFunded !== undefined) return r.fullyFunded;
    return !!r.fundingType && /^fully funded/i.test(r.fundingType);
  }
  if (r.noFee !== undefined) return r.noFee;
  return /fee-exempt|free to apply|applying is free/i.test(`${r.fee ?? ""} ${r.cost}`);
}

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
  /* Optional login (29 Dec 2026): guests see the benefit offer in
     the save card; signed-in users save straight to their account. */
  signedIn?: boolean;
  saved?: { kind: string; refId: string }[];
  onSavedChange?: () => void;
  onLoginOptional?: () => void;
  /* Easy country change in the Guide (27 Dec 2026): tap a chip in
     the always-visible bar, change only that country, results
     recompute strictly for the new country, answers preserved. */
  onContextChange?: (ctx: GlobalContext) => void;
  onRestart: () => void;
  /* Reopened from "Recently viewed" on the home page: the option key
     to mark chosen and scroll to, so the same option is in front of
     the user again. Absent on a normal Guide open. */
  initialChosenKey?: string;
}) {
  const { lang, door, answers } = props;
  const gctx = props.ctx;
  const t = (q: Quad) => pick(lang, q);
  const [ticked, setTicked] = useState<Record<string, boolean>>({});
  /* Chosen option (owner order 22 Dec 2026): requirements, document
     adding and missing-item warnings appear AFTER the user chooses a
     university/option — not at the start. Files stay on this device:
     only names are kept in page state, nothing is uploaded. */
  const [chosenKey, setChosenKey] = useState<string | null>(props.initialChosenKey ?? null);
  const queryClient = useQueryClient();
  const [favouriteOverrides, setFavouriteOverrides] = useState<Record<string, boolean>>({});
  const toggleFavourite = useMutation({
    mutationFn: (r: EasyResult) => api.toggleSaved({ token: getSessionToken() || undefined, kind: door, refId: r.key, title: r.title.slice(0, 200), deadline: r.deadline ?? null }),
    onSuccess: (res, r) => { setFavouriteOverrides((prev) => ({ ...prev, [r.key]: res.saved })); props.onSavedChange?.(); void queryClient.invalidateQueries({ queryKey: ["dashboard"] }); },
  });
  /* Recently viewed reopen: bring the same option card into view
     once. If it is no longer in the results (answers changed), the
     Guide simply opens at the top — nothing is invented. */
  const scrolledToChosen = useRef(false);
  useEffect(() => {
    if (scrolledToChosen.current || !props.initialChosenKey) return;
    scrolledToChosen.current = true;
    const timer = window.setTimeout(() => {
      document.getElementById(`guide-option-${props.initialChosenKey}`)
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 350);
    return () => window.clearTimeout(timer);
  }, [props.initialChosenKey]);
  /* Recently viewed (26 Dec 2026): choosing an option, or opening
     its official website, remembers it on this device only (title,
     country, purpose, verified deadline, route id — never personal
     data) so it can be reopened from the home page. Hajj/Umrah is
     its own page and is never recorded. */
  const rememberViewed = (r: EasyResult) => {
    if (door === "hajj") return;
    /* One destination country only: a work channel's country can be
       a list ("Germany, Italy, …"), and reopening with that whole
       list as the destination loses the option. Prefer the country
       the user actually chose; else the option's first country. */
    const country = gctx.destination !== "any" && gctx.destination
      ? gctx.destination
      : (r.country ?? "").split(",")[0]?.trim() ?? "";
    recordRecentlyViewed({
      routeId: `${door}:${r.key}`,
      title: r.title,
      country,
      purpose: door,
      deadline: r.deadline ?? null,
      deadlineStatus: r.deadlineStatus,
    });
  };
  /* Compare (23 Dec 2026): tick up to 3 Guide options, see country,
     funding, deadline + days left, fee, English and level/field
     side by side. Facts only — no ranking, no guarantee. */
  const compare = useCompare();
  /* One "Change answers" button (24 Dec 2026 simplification): the
     three change routes live behind it, not as three rival buttons. */
  const [showChange, setShowChange] = useState(false);
  const [chip, setChip] = useState<ChipId | null>(null);
  /* Multi-field filter (27 Dec 2026): all ticked fields together,
     or only one ticked course/work. */
  const [guideFieldChip, setGuideFieldChip] = useState<string>("all-selected");
  const guideTickedIds = door === "study" ? exactSubfieldsOf(answers.subfield)
    : door === "work" ? parseSelection(answers.subtrade) : [];
  /* Keep these answers on this device so catalogue,
     universities and category pages hide ineligible routes too. */
  useEffect(() => { saveEligibilityAnswers(door, answers); }, [door, answers]);
  const compareLabels = quadCompareLabels(t);
  const [attached, setAttached] = useState<Record<string, string>>({});
  const [attachedFiles, setAttachedFiles] = useState<Record<string, File>>({});
  const [pdfBusy, setPdfBusy] = useState(false);
  const [pdfNote, setPdfNote] = useState("");
  const results = useMemo<EasyResult[]>(() => {
    const base = door === "study" ? studyResults(answers, t, lang, gctx)
      : door === "work" ? workResults(answers, t, gctx, lang)
      : door === "visit" ? visitResults(answers, t, gctx)
      : door === "hajj" ? hajjResults(answers, t)
      : categoryResults(door, answers, t, gctx);
    const notes = door === "study" ? [] : doorSuitabilityNotes(door, answers, t);
    /* Hide routes whose own stated text clearly conflicts with the
       eligibility answers (verified text only, never invented). */
    const fits = (r: EasyResult) => {
      const text = `${r.title} ${r.canApply}`.toLowerCase();
      if (door === "work" && answers.experience === "none" && /(experienced|minimum [0-9]+ years|at least [0-9]+ years)/.test(text)) return false;
      if (door === "work" && answers.jobLanguage === "none" && /(ielts|language test required|english test required)/.test(text)) return false;
      if (door === "work" && answers.jobQual === "matric" && /(bachelor|degree required|graduate only)/.test(text)) return false;
      if (door === "family" && answers.goal === "visit" && /(live with family|family immigration|reunification|long-term residence)/.test(text)) return false;
      if (door === "family" && answers.goal !== "visit" && /standard visitor|visitor visa \(/.test(text)) return false;
      if (door === "transit" && answers.type === "airside" && /(leave airport|land border)/.test(text)) return false;
      return true;
    };
    const filtered = door === "study" ? base : base.filter(fits);
    /* Never fall back to ineligible options to fill the screen:
       an empty result shows the honest empty state below. */
    const shown = filtered;
    return notes.length ? shown.map((r) => ({ ...r, missing: [...notes, ...r.missing] })) : shown;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [door, answers, lang, gctx]);
  const fieldFiltered = guideFieldChip === "all-selected" || guideTickedIds.length < 2
    ? results
    : results.filter((r) => (r.filterFields ?? r.matchFields ?? []).includes(guideFieldChip));
  const shownResults = chip
    ? fieldFiltered.filter((r) => chipMatches(r, chip))
        .sort((a, b) => chip === "deadline"
          ? String(a.deadline).localeCompare(String(b.deadline)) : 0)
    : fieldFiltered;
  const destRegion = REGIONS.find((r) => r.id === gctx.destinationRegion);
  const destLabel = gctx.destination !== "any"
    ? gctx.destination
    : t(["Any country", "Koi bhi mulk", "کوئی بھی ملک", "أي بلد"]);
  const choiceChips = [
    gctx.residence ? `${t(["Living in", "Rehte hain", "رہتے ہیں", "يقيم في"])}: ${gctx.residence}` : "",
    gctx.nationality ? `${t(["Passport", "Passport", "پاسپورٹ", "جواز"])}: ${gctx.nationality}` : "",
    destRegion ? `${t(["Destination region", "Jane wala region", "جانے والا خطہ", "منطقة الوجهة"])}: ${t(destRegion.label)}` : "",
    `${t(["Destination country", "Jane wala mulk", "جانے والا ملک", "بلد الوجهة"])}: ${destLabel}`,
    ...questionsFor(door, answers, gctx.nationality, gctx.destination, gctx.residence).flatMap((q) => {
      const ids = parseSelection(answers[q.id]);
      const labels = ids
        .map((id) => q.options.find((o) => o.id === id))
        .filter((o): o is Option => !!o)
        .map((o) => t(o.label));
      return labels.length ? [labels.join(" + ")] : [];
    }),
  ].filter(Boolean);
  return (
        <div className="mt-5 space-y-4">
          <CountryChangeBar lang={lang} ctx={gctx} sticky lockDestination={door === "hajj"}
            onChange={(next) => { saveGlobalContext(next); props.onContextChange?.(next); }} />
          {(() => { const th = gctx.destination !== "any" ? countryTheme(gctx.destination) : PURPOSE_THEMES[door]; return (
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-sm">
            <div className="flex items-center gap-3.5 p-4 sm:gap-4 sm:p-6">
              {gctx.destination !== "any" ? (
                <FlagCircle iso={countryIso(gctx.destination)} fallback={flagEmoji(gctx.destination)}
                  size={56} className="ring-2 ring-[var(--border)]" />
              ) : (
                <span aria-hidden className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[var(--surface2)] text-3xl sm:h-16 sm:w-16 sm:text-4xl">🌍</span>
              )}
              <span className="min-w-0 flex-1">
                <span className="block text-xs font-bold uppercase tracking-wider" style={{ color: th.primary }}>
                  {t(["Your Guide", "Aap ka Guide", "آپ کا گائیڈ", "دليلك"])}
                </span>
                <span className="mt-1 block break-words text-[22px] font-bold leading-tight tracking-tight sm:text-3xl">
                  {destLabel} — {t(ALL_DOORS.find((d) => d.id === door)?.label ?? DOORS[0]!.label)}
                </span>
              </span>
            </div>
          </div> ); })()}
          <div>
            <h2 className="text-lg font-bold">{t(["Check your answers", "Apne jawab check karein", "اپنے جواب چیک کریں", "تحقق من إجاباتك"])}</h2>
            <p className="mt-0.5 text-[15px] leading-relaxed text-[var(--dim)]">{t(["Only options matching these answers are shown below. Wrong answer? Use Change below — nothing is lost.", "Neeche sirf wohi options hain jo in jawabon se match karte hain. Jawab ghalat hai? Neeche Change dabayein — kuch khatam nahi hoga.", "نیچے صرف وہی آپشنز ہیں جو ان جوابوں سے ملتے ہیں۔ جواب غلط ہے؟ نیچے تبدیلی دبائیں — کچھ ختم نہیں ہوگا۔", "تظهر أدناه الخيارات المطابقة لهذه الإجابات فقط. إجابة خاطئة؟ استخدم التغيير أدناه — لن يضيع شيء."])}</p>
          </div>
          {/* One summary line, not seven chips (24 Dec 2026 spec). */}
          <div className="rounded-2xl bg-[var(--surface2)] px-4 py-3 text-[15px] font-semibold leading-relaxed"
            aria-label={t(["Your choices", "Aap ki choices", "آپ کی چوائسز", "اختياراتك"])}>
            <StructuredText force text={choiceChips.join("\n")} />
          </div>
          <SaveResultCard t={t} door={door} signedIn={props.signedIn} onLoginOptional={props.onLoginOptional} summary={`${destLabel} — ${t(ALL_DOORS.find((d) => d.id === door)?.label ?? DOORS[0]!.label)}: ${choiceChips.join(" · ")}`} />
          <div>
            <button type="button" onClick={() => setShowChange((v) => !v)} aria-expanded={showChange}
              className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] px-4 py-3 text-base font-semibold shadow-sm">
              {t(["Change answers", "Jawab badlein", "جواب بدلیں", "غيّر الإجابات"])}
              <span aria-hidden>{showChange ? "−" : "+"}</span>
            </button>
            {showChange && (
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              <button type="button" onClick={props.onChangeAnswers}
                className="flex min-h-[52px] items-center justify-center gap-2 rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-[15px] font-semibold">
                {t(["Change my answers", "Mere jawab badlein", "میرے جواب بدلیں", "غيّر إجاباتي"])}
              </button>
              <button type="button" onClick={props.onRestart}
                className="flex min-h-[52px] items-center justify-center gap-2 rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-[15px] font-semibold">
                <RotateCcw size={19} aria-hidden />
                {t(["Start again", "Dobara shuru karein", "دوبارہ شروع کریں", "ابدأ من جديد"])}
              </button>
            </div>
            )}
          </div>
          <section className="rounded-3xl border-2 border-[#a67c1f]/60 bg-[#a67c1f]/8 p-4 sm:p-5" aria-label={t(["Step by step — what to do now", "Step by step — ab kya karna hai", "قدم بہ قدم — اب کیا کرنا ہے", "خطوة بخطوة — ماذا تفعل الآن"])}>
            <h3 className="flex items-center gap-2 text-xl font-extrabold">
              <ListChecks className="text-[var(--gold)]" aria-hidden />
              {t(["Step by step — what to do now", "Step by step — ab kya karna hai", "قدم بہ قدم — اب کیا کرنا ہے", "خطوة بخطوة — ماذا تفعل الآن"])}
            </h3>
            <p className="mt-1 text-base font-bold leading-relaxed">
              {gctx.destination !== "any" ? t([`Full process for ${gctx.destination} only — where to go, what to do, documents and fees for ${gctx.destination}, with its official links at each step. No other country is shown here.`,
                  `Poora process sirf ${gctx.destination} ke liye — kahan jana hai, kya karna hai, documents aur fees ${gctx.destination} ke, har step par usi ke official links. Doosra mulk yahan nahi dikhaya jata.`,
                  `مکمل عمل صرف ${gctx.destination} کے لیے — کہاں جانا ہے، کیا کرنا ہے، دستاویزات اور فیس اسی ملک کی، ہر قدم پر اسی کے سرکاری لنکس۔ کوئی دوسرا ملک یہاں نہیں دکھایا جاتا۔`,
                  `العملية الكاملة لـ${gctx.destination} فقط — أين تذهب، ماذا تفعل، المستندات والرسوم له، مع روابطه الرسمية في كل خطوة. لا يظهر أي بلد آخر هنا.`])
              : t(["Full process for this category — where to go, what to do and documents. Choose your destination country to see only its fees and official links.",
                  "Is category ka poora process — kahan jana hai, kya karna hai, documents, fees, har step par official links ke saath.",
                  "اس زمرے کا مکمل عمل — کہاں جانا ہے، کیا کرنا ہے، دستاویزات، فیس، ہر قدم پر سرکاری لنکس کے ساتھ۔",
                  "العملية الكاملة لهذه الفئة — أين تذهب، ماذا تفعل، المستندات، الرسوم، مع روابط رسمية في كل خطوة."])}
            </p>
            <ProcessSteps lang={lang} door={door} destination={gctx.destination} origin={[gctx.residence, gctx.nationality].filter(Boolean).join(",")} />
          </section>
          <h3 className="pt-2 text-2xl font-extrabold leading-tight">
            {t(["Options checked against your eligibility", "Aap ki eligibility se check kiye gaye options", "آپ کی اہلیت سے چیک کیے گئے آپشنز", "خيارات تم فحصها مقابل أهليتك"])}
          </h3>
          <div className="rounded-2xl bg-[var(--surface2)] p-3.5 text-base font-bold leading-relaxed" role="status">
            <StructuredText force text={t([`Eligible match: ${results.filter((r) => r.eligibility === "yes").length} · Check official page: ${results.filter((r) => r.eligibility === "check").length}. Options you are not eligible for are hidden — they are not shown at all. “Check official page” is not confirmed eligible.`,
                `Eligible match: ${results.filter((r) => r.eligibility === "yes").length} · Official page check karein: ${results.filter((r) => r.eligibility === "check").length}. Jin options ke liye aap eligible nahi, woh chhupaye gaye hain — bilkul nahi dikhaye jatay. “Official page check karein” confirmed eligible nahi hai.`,
                `اہل میل: ${results.filter((r) => r.eligibility === "yes").length} · سرکاری صفحہ چیک کریں: ${results.filter((r) => r.eligibility === "check").length}۔ جن آپشنز کے لیے آپ اہل نہیں وہ چھپائے گئے ہیں۔`,
                `تطابق مؤهل: ${results.filter((r) => r.eligibility === "yes").length} · تحقق في الصفحة الرسمية: ${results.filter((r) => r.eligibility === "check").length}. الخيارات غير المؤهلة لك مخفية.`])} />
          </div>
          <p className="flex items-start gap-2.5 rounded-2xl border-2 border-[#b3261e]/50 bg-[#b3261e]/5 p-4 text-base font-bold leading-relaxed">
            <ShieldAlert className="mt-0.5 shrink-0 text-[var(--red)]" size={24} aria-hidden />
            {results.some((r) => r.url)
              ? t(["Apply and pay ONLY on the official website below. Never pay an agent. Nobody can guarantee a visa, scholarship or job.",
                "Apply aur payment SIRF neeche di gayi official website par karein. Agent ko paisay kabhi na dein. Visa, scholarship ya job ki guarantee koi nahi de sakta.",
                "اپلائی اور ادائیگی صرف نیچے دی گئی سرکاری ویب سائٹ پر کریں۔ ایجنٹ کو پیسے کبھی نہ دیں۔ ویزا، اسکالرشپ یا نوکری کی ضمانت کوئی نہیں دے سکتا۔",
                "قدّم وادفع فقط في الموقع الرسمي أدناه. لا تدفع لوكيل أبداً. لا أحد يضمن تأشيرة أو منحة أو وظيفة."])
              : t(["Apply and pay ONLY on the official university / government / embassy website — type its address yourself; no official link is loaded for this exact option yet. Never pay an agent. Nobody can guarantee a visa, scholarship or job.",
                "Apply aur payment SIRF official university / government / embassy website par karein — us ka address khud type karein; is exact option ke liye abhi official link load nahi hai. Agent ko paisay kabhi na dein. Visa, scholarship ya job ki guarantee koi nahi de sakta.",
                "اپلائی اور ادائیگی صرف سرکاری یونیورسٹی / حکومت / سفارت خانے کی ویب سائٹ پر کریں — اس کا پتہ خود لکھیں؛ اس درست آپشن کے لیے ابھی سرکاری لنک لوڈ نہیں ہے۔ ایجنٹ کو پیسے کبھی نہ دیں۔",
                "قدّم وادفع فقط في موقع الجامعة/الحكومة/السفارة الرسمي — اكتب عنوانه بنفسك؛ لا رابط رسمي محمّل لهذا الخيار الدقيق بعد. لا تدفع لوكيل أبداً."])}
          </p>

          <VisaRatioCard lang={lang} ctx={gctx} door={door} />
          {gctx.destination !== "any" && (door === "study" || door === "work") && (
            <DestinationSpotlight lang={lang} ctx={gctx} door={door} answers={answers} funding={door === "study" ? answers.funding : undefined} field={door === "study" ? answers.field : undefined} subfield={door === "study" ? answers.subfield : undefined} level={door === "study" ? answers.level : undefined} onOpenUniversities={props.onOpenUniversities} />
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
            <StructuredText force className="rounded-2xl bg-[var(--surface2)] p-4 text-base leading-relaxed" text={t(["No eligible option found for your answers yet — ineligible options are hidden, never shown as if you could apply. Go Back and change one answer (country, funding, field or category detail), or improve the missing piece named in the notes above (IELTS, marks/GPA, qualification, funds, invitation, hospital letter or onward ticket), then check again. We will not invent an option or a guarantee.",
                  "Aap ke jawabon ke liye abhi koi eligible option nahi mila — ineligible options chhupaye jatay hain, aise nahi dikhaye jatay jaise aap apply kar sakte hon. Wapas ja kar ek jawab badlein (mulk, funding, field ya category detail), ya oopar notes mein likhi kami puri karein (IELTS, marks/GPA, qualification, funds, invitation, hospital letter ya onward ticket), phir dobara check karein. Hum option ya guarantee invent nahi karenge.",
                  "آپ کے جوابوں کے لیے ابھی کوئی اہل آپشن نہیں ملا — نااہل آپشنز چھپائے جاتے ہیں۔ واپس جا کر ایک جواب بدلیں یا کمی پوری کریں، پھر دوبارہ چیک کریں۔",
                  "لا خيار مؤهل لإجاباتك بعد — الخيارات غير المؤهلة مخفية. ارجع وغيّر إجابة واحدة أو أكمل النقص، ثم تحقق مجدداً."])} />
          )}

          {(results.length === 0 || results.every((r) => r.eligibility === "no")) && (() => {
            /* Killer feature: never a dead end. Name the nearest
               alternative and exactly what to improve — from the
               user's own answers only, no invented option. */
            const improve: Quad[] = door === "study" ? [
              ...(answers.funding === "fully-funded" ? [["Nearest alternative: try Partially Funded or Tuition-Free — fully funded seats are the fewest. Change one answer below and check again.", "Qareebi alternative: Partially Funded ya Tuition-Free try karein — fully funded seats sab se kam hoti hain. Neeche ek jawab badal kar dobara check karein.", "قریبی متبادل: جزوی فنڈڈ یا ٹیوشن فری آزمائیں — مکمل فنڈڈ سیٹیں سب سے کم ہوتی ہیں۔ نیچے ایک جواب بدل کر دوبارہ چیک کریں۔", "البديل الأقرب: جرّب التمويل الجزئي أو الإعفاء من الرسوم — مقاعد التمويل الكامل هي الأقل. غيّر إجابة واحدة أدناه وتحقق مجدداً."] as Quad] : []),
              ["Improve: IELTS/English score and marks/GPA open more routes next cycle. Keep certificates and transcripts ready.", "Behtar karein: IELTS/English score aur marks/GPA aglay cycle mein zyada routes kholte hain. Certificates aur transcripts tayyar rakhein.", "بہتر کریں: IELTS/انگریزی اسکور اور نمبر/GPA اگلے سائیکل میں زیادہ راستے کھولتے ہیں۔ سرٹیفکیٹس اور ٹرانسکرپٹس تیار رکھیں۔", "حسّن: درجة IELTS/الإنجليزية والعلامات/GPA تفتح مسارات أكثر في الدورة التالية. جهّز الشهادات وكشوف الدرجات."],
              ["Or change the country — the same field may be open and funded in another country.", "Ya mulk badal lein — wahi field doosray mulk mein open aur funded ho sakti hai.", "یا ملک بدل لیں — وہی فیلڈ دوسرے ملک میں کھلی اور فنڈڈ ہو سکتی ہے۔", "أو غيّر البلد — قد يكون المجال نفسه مفتوحاً وممولاً في بلد آخر."],
            ] : door === "work" ? [
              ...(answers.experience === "none" ? [[/pakistan/i.test(gctx.nationality) ? "Nearest alternative: get a skill certificate (NAVTTC/TEVTA) and 1–2 years experience first — most legal job routes ask for both." : "Nearest alternative: get a recognised skill certificate in your country and 1–2 years experience first — most legal job routes ask for both.", /pakistan/i.test(gctx.nationality) ? "Qareebi alternative: pehle skill certificate (NAVTTC/TEVTA) aur 1–2 saal tajurba lein — zyada tar legal job routes dono mangte hain." : "Qareebi alternative: pehle apne mulk ka recognised skill certificate aur 1–2 saal tajurba lein — zyada tar legal job routes dono mangte hain.", "قریبی متبادل: پہلے مہارت سرٹیفکیٹ اور 1–2 سال تجربہ لیں — زیادہ تر قانونی جاب راستے دونوں مانگتے ہیں۔", "البديل الأقرب: احصل أولاً على شهادة مهارة معترف بها وخبرة 1–2 سنة — معظم مسارات العمل القانونية تطلب كليهما."] as Quad] : []),
              [/pakistan/i.test(gctx.nationality) ? "Check only official BEOE/OEC lists. A real employer never asks you to pay for a job or permit." : "Check only official government job lists in your country. A real employer never asks you to pay for a job or permit.", /pakistan/i.test(gctx.nationality) ? "Sirf official BEOE/OEC lists check karein. Asal employer job ya permit ke paisay kabhi nahi mangta." : "Sirf apne mulk ki official government job lists check karein. Asal employer job ya permit ke paisay kabhi nahi mangta.", "صرف سرکاری فہرستیں چیک کریں۔ اصل آجر نوکری یا پرمٹ کے پیسے کبھی نہیں مانگتا۔", "تحقق فقط من قوائم الحكومة الرسمية في بلدك. صاحب العمل الحقيقي لا يطلب مالاً مقابل وظيفة أو تصريح أبداً."],
              ["Or change the country/trade — demand changes every week.", "Ya mulk/trade badal lein — demand har haftay badalti hai.", "یا ملک/ہنر بدل لیں — مانگ ہر ہفتے بدلتی ہے۔", "أو غيّر البلد/الحرفة — الطلب يتغيّر كل أسبوع."],
            ] : door === "visit" ? [
              ["Nearest alternative: a nearer/easier country first builds travel history, then harder countries get easier.", "Qareebi alternative: pehle qareebi/asaan mulk se travel history banayein, phir mushkil mulk asaan ho jatay hain.", "قریبی متبادل: پہلے قریبی/آسان ملک سے سفری تاریخ بنائیں، پھر مشکل ممالک آسان ہو جاتے ہیں۔", "البديل الأقرب: بلد أقرب/أسهل أولاً يبني تاريخ سفر، ثم تصبح الدول الأصعب أسهل."],
              ["Improve: real bank balance over time, job/business/study proof, and family/home ties. Never fake documents — refusal and bans follow.", "Behtar karein: waqt ke saath asal bank balance, job/business/study saboot, aur family/home ties. Jaali documents kabhi nahi — refusal aur ban hota hai.", "بہتر کریں: وقت کے ساتھ اصل بینک بیلنس، نوکری/کاروبار/تعلیم ثبوت، اور خاندان/گھر تعلق۔ جعلی دستاویزات کبھی نہیں — انکار اور پابندی ہوتی ہے۔", "حسّن: رصيد بنكي حقيقي مع الوقت، إثبات عمل/دراسة، وروابط عائلية. لا مستندات مزورة أبداً — الرفض والحظر يتبعان."],
            ] : door === "hajj" ? [
              ["Nearest alternative: Umrah in its official season, or prepare documents and money for the next Hajj cycle — quota seats are never sold by us or guaranteed by anyone.", "Qareebi alternative: official season mein Umrah, ya aglay Hajj cycle ke liye documents aur paisa tayyar karein — quota seats hum kabhi nahi bechte aur guarantee koi nahi de sakta.", "قریبی متبادل: سرکاری سیزن میں عمرہ، یا اگلے حج سائیکل کے لیے دستاویزات اور پیسہ تیار کریں — کوٹہ سیٹیں ہم کبھی نہیں بیچتے اور ضمانت کوئی نہیں دے سکتا۔", "البديل الأقرب: العمرة في موسمها الرسمي، أو جهّز المستندات والمال لدورة الحج التالية — مقاعد الحصة لا نبيعها ولا يضمنها أحد."],
            ] : [
              ["Nearest alternative: complete the one missing official paper for this category (invitation, hospital letter, onward ticket or relationship documents), then check again.", "Qareebi alternative: is category ka ek missing official paper mukammal karein (invitation, hospital letter, onward ticket ya rishtay ke documents), phir dobara check karein.", "قریبی متبادل: اس زمرے کا ایک غائب سرکاری کاغذ مکمل کریں (دعوت، ہسپتال خط، آگے کا ٹکٹ یا رشتے کی دستاویزات)، پھر دوبارہ چیک کریں۔", "البديل الأقرب: أكمل الورقة الرسمية الناقصة لهذه الفئة (دعوة، خطاب مستشفى، تذكرة متابعة أو مستندات علاقة)، ثم تحقق مجدداً."],
              ["Or change the country — rules differ by destination.", "Ya mulk badal lein — rules har destination ke alag hotay hain.", "یا ملک بدل لیں — قواعد ہر منزل کے الگ ہوتے ہیں۔", "أو غيّر البلد — القواعد تختلف حسب الوجهة."],
            ];
            return (
              <section className="rounded-2xl border border-[var(--accent)] bg-[var(--surface)] p-4 shadow-sm sm:p-5" aria-label={t(["Nearest alternative — what to improve", "Qareebi alternative — kya behtar karein", "قریبی متبادل — کیا بہتر کریں", "البديل الأقرب — ما الذي تحسّنه"])}>
                <h3 className="text-lg font-bold">{t(["Not eligible yet? Nearest alternative — what to improve", "Abhi eligible nahi? Qareebi alternative — kya behtar karein", "ابھی اہل نہیں؟ قریبی متبادل — کیا بہتر کریں", "غير مؤهل بعد؟ البديل الأقرب — ما الذي تحسّنه"])}</h3>
                <ul className="mt-2 list-disc space-y-1.5 pl-5 text-base leading-relaxed">
                  {improve.map((q) => <li key={q[0]}>{t(q)}</li>)}
                </ul>
                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  <button type="button" onClick={props.onChangeAnswers} className="flex min-h-[52px] items-center justify-center rounded-xl bg-[#1d4ed8] px-4 py-2.5 font-semibold text-white">
                    {t(["Change one answer & check again", "Ek jawab badal kar dobara check karein", "ایک جواب بدل کر دوبارہ چیک کریں", "غيّر إجابة واحدة وتحقق مجدداً"])}
                  </button>
                  <button type="button" onClick={props.onChangeDestination} className="flex min-h-[52px] items-center justify-center rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-4 py-2.5 font-semibold">
                    {t(["Try another country", "Doosra mulk try karein", "دوسرا ملک آزمائیں", "جرّب بلداً آخر"])}
                  </button>
                </div>
              </section>
            );
          })()}
          {results.length > 0 && (
            <StructuredText force className="rounded-2xl bg-[var(--surface2)] p-3.5 text-base font-bold leading-relaxed" text={t(["Want to compare? Tap “Compare” on 2–3 options below — country, funding, deadline and days left, fee and English requirement will show side by side. The chip on each card shows how many days are left, so apply first where time is shortest.",
                  "Compare karna hai? Neeche 2–3 options par “Compare” dabayein — mulk, funding, deadline aur baqi din, fee aur English requirement side by side dikhegi. Har card ki chip batati hai kitne din baqi hain, pehle wahan apply karein jahan waqt sab se kam hai.",
                  "موازنہ کرنا ہے؟ نیچے 2–3 آپشنز پر ”موازنہ“ دبائیں — ملک، فنڈنگ، آخری تاریخ اور باقی دن، فیس اور انگریزی تقاضہ ساتھ ساتھ دکھے گا۔ ہر کارڈ کی چپ بتاتی ہے کتنے دن باقی ہیں، پہلے وہاں اپلائی کریں جہاں وقت سب سے کم ہے۔",
                  "تريد المقارنة؟ اضغط «قارن» على خيارين أو ثلاثة أدناه — ستظهر الدولة والتمويل والموعد والأيام المتبقية والرسوم ومتطلب الإنجليزية جنباً إلى جنب. الشريحة على كل بطاقة توضح الأيام المتبقية، فقدّم أولاً حيث الوقت أقصر."])} />
          )}
          {results.length > 0 && guideTickedIds.length > 1 && (
            <div aria-label={t(["Show ticked fields", "Tick ki gayi fields dikhayein", "ٹک کی گئی فیلڈز دکھائیں", "أظهر المجالات المختارة"])}>
              <p className="text-sm font-bold text-[var(--dim)]">{t([`Your ${guideTickedIds.length} ticked ${door === "work" ? "work types" : "fields"} together — tap one to see only that ${door === "work" ? "work" : "field"}:`, `Aap ki ${guideTickedIds.length} tick ki gayi ${door === "work" ? "work types" : "fields"} ek saath — sirf ek dekhne ke liye use dabayein:`, `آپ کی ${guideTickedIds.length} ٹک کی گئی فیلڈز ایک ساتھ — صرف ایک دیکھنے کے لیے اسے دبائیں:`, `مجالاتك الـ${guideTickedIds.length} المختارة معاً — اضغط واحداً لرؤيته فقط:`])}</p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                <button type="button" aria-pressed={guideFieldChip === "all-selected"} onClick={() => setGuideFieldChip("all-selected")}
                  className={`min-h-11 rounded-full border px-3.5 py-1.5 text-sm font-extrabold ${guideFieldChip === "all-selected" ? "border-[#1d4ed8] bg-[#1d4ed8] text-white" : "border-[var(--border-strong)] bg-[var(--surface)]"}`}>
                  {t(["All selected fields", "Saari tick ki gayi fields", "ساری ٹک کی گئی فیلڈز", "كل المجالات المختارة"])} ({guideTickedIds.length})
                </button>
                {guideTickedIds.map((id) => (
                  <button key={id} type="button" aria-pressed={guideFieldChip === id} onClick={() => setGuideFieldChip(id)}
                    aria-label={`${t(["Show only", "Sirf dikhayein", "صرف دکھائیں", "أظهر فقط"])} ${subLabelFor(door === "work" ? "work" : "study", id, lang)}`}
                    className={`min-h-11 rounded-full border px-3.5 py-1.5 text-sm font-extrabold ${guideFieldChip === id ? "border-[#1d4ed8] bg-[#1d4ed8] text-white" : "border-[var(--border-strong)] bg-[var(--surface)]"}`}>
                    {subLabelFor(door === "work" ? "work" : "study", id, lang)}
                  </button>
                ))}
              </div>
            </div>
          )}
          {results.length > 0 && (
            <FilterChips lang={lang} active={chip} onChange={setChip}
              countText={`${t(["Showing", "Dikh rahay hain", "دکھ رہے ہیں", "عرض"])} ${shownResults.length} / ${results.length} ${t(["options", "options", "آپشنز", "خيارات"])}`} />
          )}
          {results.length > 0 && shownResults.length === 0 && (
            <p className="rounded-2xl bg-[var(--surface2)] p-4 text-base font-semibold leading-relaxed" role="status">
              {t(["No options match this filter. Tap the filter again to clear it.",
                  "Is filter se koi option match nahi karta. Saaf karne ke liye filter dobara dabayein.",
                  "اس فلٹر سے کوئی آپشن میل نہیں کھاتا۔ صاف کرنے کے لیے فلٹر دوبارہ دبائیں۔",
                  "لا خيارات تطابق هذه التصفية. اضغط التصفية مجدداً لمسحها."])}
            </p>
          )}
          {shownResults.map((r) => (
            <article key={r.key} id={`guide-option-${r.key}`} className="scroll-mt-24 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-sm sm:p-5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <h3 className="min-w-0 flex-1 text-xl font-extrabold leading-tight">{r.title}</h3>
                <span className="flex flex-wrap items-center gap-1.5">
                  {r.eligibility && <span className={eligibilityBadgeClass(r.eligibility)}>{eligibilityBadge(r.eligibility, t)}</span>}
                  {r.bestMatch && (
                    <span className="rounded-full bg-[#15803d] px-3 py-1.5 text-xs font-extrabold text-white">{t(["★ Best Match for your ticked fields", "★ Aap ki tick ki gayi fields ke liye Best Match", "★ آپ کی ٹک کی گئی فیلڈز کے لیے بہترین میل", "★ أفضل تطابق لمجالاتك المختارة"])}</span>
                  )}
                  {r.matchLabel && (
                    <span className="rounded-full bg-[#1d4ed8]/10 px-3 py-1.5 text-xs font-extrabold text-[#1d4ed8] dark:text-[#93c5fd]">{r.matchLabel}</span>
                  )}
                  {r.deadline !== undefined && (
                    <DaysLeftChip deadline={r.deadline} status={r.deadlineStatus} labels={compareLabels} chipLabel={r.deadlineChipLabel} />
                  )}
                </span>
              </div>
              <ListingWarning warning={r.warning} className="mt-3 text-base" />
              {/* Atlys-style fact strip, our own way: fee, time and
                  route on every card. * = figure stated by the route;
                  exact fee/time/validity always confirmed official. */}
              <div className="mt-3 grid grid-cols-3 gap-2 rounded-2xl bg-[var(--surface2)] px-3 py-2.5 text-center" aria-label={t(["Fee, time and route", "Fee, time aur route", "فیس، وقت اور راستہ", "الرسوم والوقت والمسار"])}>
                <span className="min-w-0">
                  <span className="block text-[11px] font-bold uppercase tracking-wider text-[var(--dim)]">{t(["Applying fee", "Applying fee", "اپلائی فیس", "رسوم التقديم"])}</span>
                  <span className="mt-0.5 block break-words text-sm font-bold leading-tight">{shortFee(r, t)}</span>
                </span>
                <span className="min-w-0">
                  <span className="block text-[11px] font-bold uppercase tracking-wider text-[var(--dim)]">{t(["Last date / time", "Aakhri tareekh / time", "آخری تاریخ / وقت", "آخر موعد / الوقت"])}</span>
                  <span className="mt-0.5 block break-words text-sm font-bold leading-tight">{r.deadlineChipLabel ?? (r.deadline ? fmtDate(r.deadline, localeForLang(lang)) : t(["Check official", "Official check karein", "سرکاری چیک کریں", "تحقق رسمياً"]))}</span>
                </span>
                <span className="min-w-0">
                  <span className="block text-[11px] font-bold uppercase tracking-wider text-[var(--dim)]">{t(["Route", "Route", "راستہ", "المسار"])}</span>
                  <span className={`mt-0.5 block break-words text-sm font-bold leading-tight ${routeKind(door, r) === "direct" ? "text-[var(--teal)]" : "text-[var(--amber)]"}`}>{t(ROUTE_LABEL[routeKind(door, r)])}</span>
                </span>
              </div>
              <div className="mt-2.5 flex items-start gap-2 text-[15px] font-semibold">
                <CalendarClock size={18} aria-hidden className="mt-0.5 shrink-0 text-[var(--accent)]" />
                <StructuredText text={timelineLine(r, t, lang)} className="min-w-0 flex-1" />
              </div>
              <dl className="mt-3 space-y-3 text-base leading-relaxed">
                {([
                  [CheckCircle2, t(["1. Can you apply?", "1. Kya aap apply kar sakte hain?", "1۔ کیا آپ اپلائی کر سکتے ہیں؟", "1. هل يمكنك التقديم؟"]), r.canApply],
                  [Wallet, t(["2. Total real cost", "2. Kul asal kharcha", "2۔ کل اصل خرچہ", "2. التكلفة الحقيقية الكاملة"]), r.cost],
                  [CalendarClock, t(["3. Deadline / apply timing", "3. Deadline / apply timing", "3۔ آخری تاریخ / اپلائی وقت", "3. الموعد النهائي / توقيت التقديم"]), r.deadlineText],
                  [Wallet, t(["4. Applying fee", "4. Applying fee", "4۔ اپلائی فیس", "4. رسوم التقديم"]), r.applicationFee],
                  [FileCheck2, t(["5. Documents needed", "5. Documents chahiye", "5۔ دستاویزات چاہئیں", "5. المستندات المطلوبة"]), r.documents],
                  [Sparkles, t(["6. Your next step", "6. Aap ka agla step", "6۔ آپ کا اگلا قدم", "6. خطوتك التالية"]), r.nextStep],
                ] as const).map(([Icon, label, value]) => (
                  <div key={label} className="flex gap-3">
                    <Icon className="mt-1 shrink-0 text-[var(--teal)]" size={22} aria-hidden />
                    <div>
                      <dt className="font-extrabold">{label}</dt>
                      <dd className="text-[var(--dim)]"><StructuredText text={value} /></dd>
                    </div>
                  </div>
                ))}
              </dl>
              <FeeTransparencyCard t={t} feeText={r.applicationFee} />
              <RequiredTestsBlock tests={r.requiredTests} t={t} />
              <div className="mt-4 rounded-2xl bg-[var(--surface2)] p-4">
                <p className="text-base font-extrabold">{t(["Full step-by-step process for this option", "Is option ka poora step-by-step process", "اس آپشن کا پورا قدم بہ قدم عمل", "العملية كاملة خطوة بخطوة لهذا الخيار"])}</p>
                <ol className="mt-2 space-y-2.5">
                  {r.process.map((stepText, i) => (
                    <li key={i} className="flex gap-3 text-base leading-relaxed">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#1d4ed8] text-sm font-extrabold text-white dark:bg-[#a67c1f] dark:text-[#0b1220]">{i + 1}</span>
                      <StructuredText text={stepText} className="min-w-0 flex-1 pt-0.5" />
                    </li>
                  ))}
                </ol>
              </div>
              {r.why.length > 0 && (
                <div className="mt-4 rounded-2xl bg-[#15803d]/10 p-3.5">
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
                onClick={() => { rememberViewed(r); setChosenKey(r.key); window.setTimeout(() => document.getElementById("chosen-option-panel")?.scrollIntoView({ behavior: "smooth", block: "start" }), 50); }}
                aria-pressed={chosenKey === r.key}
                className={`mt-4 flex min-h-[60px] w-full items-center justify-center gap-2 rounded-2xl px-5 py-3.5 text-base font-extrabold ${chosenKey === r.key ? "bg-[#15803d] text-white" : "border-2 border-[#15803d] bg-[#15803d]/8"}`}>
                <CheckCircle2 size={22} aria-hidden />
                {chosenKey === r.key
                  ? t(["Chosen — requirements & my file below", "Choose ho gaya — requirements aur meri file neeche hai", "منتخب ہو گیا — تقاضے اور میری فائل نیچے ہے", "تم الاختيار — المتطلبات وملفي أدناه"])
                  : t(["I choose this — show requirements & make my file", "Main yeh choose karta hoon — requirements dikhayein aur meri file banayein", "میں یہ منتخب کرتا ہوں — تقاضے دکھائیں اور میری فائل بنائیں", "أختار هذا — أرني المتطلبات واصنع ملفي"])}
              </button>
              {results.length > 0 && (
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <button type="button" disabled={toggleFavourite.isPending} aria-pressed={favouriteOverrides[r.key] ?? (props.saved ?? []).some((x) => x.kind === door && x.refId === r.key)}
                    aria-label={`${(favouriteOverrides[r.key] ?? (props.saved ?? []).some((x) => x.kind === door && x.refId === r.key)) ? t(["Remove from Favourites", "Favourites se hatayein", "پسندیدہ سے ہٹائیں", "إزالة من المفضلة"]) : t(["Add to Favourites", "Favourites mein dalen", "پسندیدہ میں شامل کریں", "أضف إلى المفضلة"])}: ${r.title}`}
                    onClick={() => toggleFavourite.mutate(r)}
                    className="flex min-h-12 items-center gap-2 rounded-2xl border border-[var(--border)] px-4 py-3 font-extrabold">
                    <Heart size={19} aria-hidden className={(favouriteOverrides[r.key] ?? (props.saved ?? []).some((x) => x.kind === door && x.refId === r.key)) ? "fill-[#b3261e] text-[#b3261e]" : ""} />
                    {(favouriteOverrides[r.key] ?? (props.saved ?? []).some((x) => x.kind === door && x.refId === r.key)) ? t(["In Favourites", "Favourites mein hai", "پسندیدہ میں ہے", "في المفضلة"]) : t(["Add to Favourites", "Favourites mein dalen", "پسندیدہ میں شامل کریں", "أضف إلى المفضلة"])}
                  </button>
                  <CompareButton active={compare.ids.includes(r.key)} title={r.title} labels={compareLabels}
                    onToggle={() => compare.toggle(r.key, compareLabels.maxThree)} />
                  <span className="text-sm font-semibold text-[var(--dim)]">
                    {t(["Tick 2–3 options, then compare side by side below.", "2–3 options tick karein, phir neeche side by side compare karein.", "2–3 آپشن ٹک کریں، پھر نیچے ساتھ ساتھ موازنہ کریں۔", "ضع علامة على خيارين أو ثلاثة، ثم قارن جنباً إلى جنب أدناه."])}
                  </span>
                </div>
              )}
              <StepByStepLinks lang={lang} className="mt-4" onOpen={() => rememberViewed(r)} steps={((): OrderedStep[] => {
                const study = STUDY.find((x) => x.id === r.key);
                if (study) return studyStepLinks(study);
                const job = JOB_CHANNELS.find((x) => x.id === r.key);
                if (job) return jobStepLinks(job);
                if (r.key.startsWith("visit-")) {
                  const guide = GUIDES.find((x) => `visit-${x.destination}` === r.key);
                  if (guide) return guideStepLinks(guide);
                }
                if (r.key === "hajj-official") return hajjPakistanStepLinks();
                if (r.key === "umrah-official" || r.key === "umrah-official-intl") return umrahStepLinks();
                return singleLinkStepLinks({ title: r.title, url: r.url, source: r.source, facts: { deadline: r.deadlineText, applicationFee: r.applicationFee } });
              })()} />
              {r.url && (<>
                <DeadlineFeeBox facts={{ deadline: r.deadlineText, applicationFee: r.applicationFee }} lang={lang} className="mt-4" />
                <a href={r.url} target="_blank" rel="noreferrer" onClick={() => rememberViewed(r)}
                  aria-label={`${t(["Open official website", "Official website kholein", "سرکاری ویب سائٹ کھولیں", "افتح الموقع الرسمي"])}: ${domainOf(r.url)}`}
                  className="mt-4 flex min-h-[64px] items-center justify-between gap-3 rounded-2xl bg-[#1d4ed8] px-5 py-4 text-lg font-extrabold text-white dark:bg-[#a67c1f] dark:text-[#0b1220]">
                  <span>
                    {t(["Open official website — apply yourself", "Official website kholein — khud apply karein", "سرکاری ویب سائٹ کھولیں — خود اپلائی کریں", "افتح الموقع الرسمي — قدّم بنفسك"])}
                    <span className="block text-sm font-bold opacity-80" dir="ltr">{domainOf(r.url)}</span>
                  </span>
                  <ExternalLink size={24} className="shrink-0" aria-hidden />
                </a>
              </>)}
              <StructuredText heading={t(["Source", "Source", "ماخذ", "المصدر"])} className="mt-3 text-sm text-[var(--dim)]"
                text={`${r.source}. ${t(["Last checked", "Last checked", "آخری جانچ", "آخر تحقق"])}: ${r.checked}. ${t(["Check again on the official site before paying anyone.", "Kisi ko pay karne se pehle official site par dobara check karein.", "کسی کو ادائیگی سے پہلے سرکاری ویب سائٹ پر دوبارہ چیک کریں۔", "تحقق مجدداً في الموقع الرسمي قبل الدفع لأي شخص."])}`} />
            </article>
          ))}

          {results.length > 0 && (
            <CompareTray
              labels={compareLabels} message={compare.message}
              onRemove={(id) => compare.toggle(id, compareLabels.maxThree)} onClear={compare.clear}
              items={compare.ids.map((id) => results.find((r) => r.key === id)).filter(Boolean).map((x) => {
                const r = x as EasyResult;
                const check = compareLabels.checkOfficialPage ?? "Check official page";
                return {
                  id: r.key, title: r.title,
                  subtitle: [r.country, r.levelField].filter(Boolean).join(" · ") || check,
                  url: r.url, source: `${r.source} · ${t(["Last checked", "Last checked", "آخری جانچ", "آخر تحقق"])} ${r.checked}`,
                  deadline: r.deadline ?? null, deadlineStatus: r.deadlineStatus, deadlineChipLabel: r.deadlineChipLabel, warning: r.warning, deadlineText: r.deadlineText, applicationFee: r.applicationFee,
                  rows: [
                    { label: t(["Country", "Mulk", "ملک", "الدولة"]), value: r.country ?? check },
                    { label: t(["Funding type", "Funding type", "فنڈنگ قسم", "نوع التمويل"]), value: r.fundingType ?? check },
                    { label: t(["Deadline", "Aakhri tareekh", "آخری تاریخ", "آخر موعد"]), value: r.deadlineText },
                    { label: t(["Fee / cost", "Fee / kharcha", "فیس / خرچہ", "الرسوم / التكلفة"]), value: r.applicationFee },
                    { label: t(["Total real cost", "Kul asal kharcha", "کل اصل خرچہ", "التكلفة الحقيقية الكاملة"]), value: r.cost },
                    { label: t(["IELTS / English", "IELTS / English", "IELTS / انگریزی", "IELTS / الإنجليزية"]), value: r.english ?? check },
                    { label: t(["Required tests", "Required tests", "لازمی ٹیسٹ", "الاختبارات المطلوبة"]), value: r.requiredTests?.length ? requiredTestsSummary(r.requiredTests) : check },
                    { label: t(["Level / field", "Level / field", "لیول / فیلڈ", "المستوى / المجال"]), value: r.levelField ?? check },
                  ],
                } satisfies CompareItem;
              })}
            />
          )}

          {/* Chosen option: requirements + add documents + missing
              items, shown only after choosing (owner order 22 Dec 2026). */}
          <section id="chosen-option-panel" className="screen-enter scroll-mt-24 rounded-3xl border-2 border-[#15803d]/60 bg-[var(--surface)] p-4 shadow-sm sm:p-5" aria-label={t(["Your chosen option — requirements and file", "Aap ka chosen option — requirements aur file", "آپ کا منتخب آپشن — تقاضے اور فائل", "خيارك المختار — المتطلبات والملف"])}>
            {(() => {
              const chosen = results.find((r) => r.key === chosenKey) ?? null;
              if (!chosen) return (<>
                <h3 className="flex items-center gap-2 text-xl font-extrabold">
                  <ListChecks className="text-[var(--gold)]" aria-hidden />
                  {t(["Optional — choose an option above first", "Pehle upar ek option choose karein", "پہلے اوپر ایک آپشن منتخب کریں", "اختر خياراً أعلاه أولاً"])}
                </h3>
                <StructuredText force className="mt-2 text-base leading-relaxed" text={t(["Tap “I choose this” on any university / job / visa option above. Then — and only then — we show that option's full requirements, let you add your documents here, tell you exactly what is missing, and help you make one professional file for applying. Documents stay on your phone; nothing is uploaded.",
                      "Upar kisi university / job / visa option par “Main yeh choose karta hoon” dabayein. Phir — sirf tab — hum us option ki poori requirements dikhayenge, yahin documents dalne denge, exact kami batayenge, aur apply ke liye ek professional file banane mein madad karenge. Documents phone par hi rehte hain; kuch upload nahi hota.",
                      "اوپر کسی یونیورسٹی / نوکری / ویزا آپشن پر ”میں یہ منتخب کرتا ہوں“ دبائیں۔ پھر — صرف تب — ہم اس آپشن کے پورے تقاضے دکھائیں گے، یہیں دستاویزات ڈالنے دیں گے، درست کمی بتائیں گے، اور اپلائی کے لیے ایک پیشہ ورانہ فائل بنانے میں مدد کریں گے۔ دستاویزات فون پر ہی رہتی ہیں؛ کچھ اپلوڈ نہیں ہوتا۔",
                      "اضغط «أختار هذا» على أي خيار جامعة / وظيفة / تأشيرة أعلاه. عندها فقط نعرض متطلبات ذلك الخيار كاملة، ونتيح إضافة مستنداتك هنا، ونخبرك بالناقص بالضبط، ونساعدك في صنع ملف احترافي واحد للتقديم. المستندات تبقى على هاتفك؛ لا يُرفع شيء."])} />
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
                  "", t(["Deadline / apply timing", "Deadline / apply timing", "آخری تاریخ / اپلائی وقت", "الموعد النهائي / توقيت التقديم"]), chosen.deadlineText,
                  "", t(["Applying fee", "Applying fee", "اپلائی فیس", "رسوم التقديم"]), chosen.applicationFee,
                  "", t(["Last date / timing detail", "Aakhri tareekh / timing detail", "آخری تاریخ / وقت تفصیل", "تفاصيل الموعد"]), chosen.lastDate,
                  ...(chosen.warning ? ["", chosen.warning] : []),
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
                  <div><dt className="font-extrabold">{t(["Deadline / apply timing", "Deadline / apply timing", "آخری تاریخ / اپلائی وقت", "الموعد النهائي / توقيت التقديم"])}</dt><dd className="text-[var(--dim)]">{chosen.deadlineText}</dd></div>
                  <div><dt className="font-extrabold">{t(["Applying fee", "Applying fee", "اپلائی فیس", "رسوم التقديم"])}</dt><dd className="text-[var(--dim)]">{chosen.applicationFee}</dd></div>
                  <div><dt className="font-extrabold">{t(["Timing detail", "Timing detail", "وقت تفصیل", "تفاصيل التوقيت"])}</dt><dd className="text-[var(--dim)]">{chosen.lastDate}</dd></div>
                </dl>
                <RequiredTestsBlock tests={chosen.requiredTests} t={t} />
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
                  <div className="h-full rounded-full bg-[#15803d] transition-all" style={{ width: `${items.length ? (readyCount / items.length) * 100 : 0}%` }} />
                </div>
                <div className="mt-3 space-y-2">
                  {items.map((item, i) => {
                    const id = `${door}-${i}`;
                    const done = !!ticked[id] || !!attached[id];
                    return (
                      <div key={id} className={`rounded-2xl border-2 p-3.5 ${done ? "border-[#15803d] bg-[#15803d]/10" : "border-[var(--border)] bg-[var(--surface)]"}`}>
                        <label className="flex min-h-[44px] cursor-pointer items-center gap-3.5 text-base font-bold">
                          <input type="checkbox" checked={!!ticked[id]} onChange={(e) => setTicked((s) => ({ ...s, [id]: e.target.checked }))}
                            aria-label={t(item)} className="h-7 w-7 shrink-0 accent-[#15803d]" />
                          <span className={done ? "line-through opacity-70" : ""}>{t(item)}</span>
                        </label>
                        <div className="mt-2 flex flex-wrap items-center gap-2 ps-10">
                          <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl border-2 border-[#1d4ed8] px-3.5 py-2 text-sm font-extrabold dark:border-[#a67c1f]">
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
                <SelfTrackingTimeline t={t} storageKey={chosen.key}
                  applyBy={chosen.deadlineText} />
                <StructuredText force className="mt-3 text-sm font-semibold leading-relaxed text-[var(--dim)]" text={t(["Documents stay on your phone — files are kept only in this page on your device and merged here; nothing is uploaded to any server. PDF, JPG and PNG files merge into the PDF; other types (Word etc.) cannot merge — convert them to PDF first, or use the File Builder.",
                      "Documents phone par hi rehte hain — files sirf is page mein aap ke device par rehti hain aur yahin merge hoti hain; server par kuch upload nahi hota. PDF, JPG aur PNG files PDF mein merge hoti hain; doosri types (Word waghera) merge nahi hotin — pehle PDF bana lein, ya File Builder use karein.",
                      "دستاویزات فون پر ہی رہتی ہیں — فائلیں صرف اس صفحے میں آپ کے آلے پر رہتی ہیں اور یہیں ضم ہوتی ہیں؛ سرور پر کچھ اپلوڈ نہیں ہوتا۔ PDF، JPG اور PNG فائلیں PDF میں ضم ہوتی ہیں؛ دیگر اقسام (Word وغیرہ) ضم نہیں ہوتیں — پہلے PDF بنائیں، یا فائل بلڈر استعمال کریں۔",
                      "المستندات تبقى على هاتفك — الملفات تبقى في هذه الصفحة على جهازك وتُدمج هنا؛ لا يُرفع شيء لأي خادم. ملفات PDF وJPG وPNG تُدمج في PDF؛ الأنواع الأخرى (Word وغيرها) لا تُدمج — حوّلها إلى PDF أولاً أو استخدم منشئ الملف."])} />
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <button type="button" onClick={downloadSummary}
                    className="flex min-h-[60px] items-center justify-center gap-2 rounded-2xl border-2 border-[#1d4ed8] px-4 py-3 text-base font-extrabold dark:border-[#a67c1f]">
                    {t(["Download my file summary", "Meri file summary download karein", "میری فائل خلاصہ ڈاؤن لوڈ کریں", "نزّل ملخص ملفي"])}
                  </button>
                  <button type="button" onClick={makePdf} disabled={pdfBusy}
                    className="flex min-h-[60px] items-center justify-center gap-2 rounded-2xl bg-[#15803d] px-4 py-3 text-base font-extrabold text-white disabled:opacity-60">
                    <ShieldCheck size={22} aria-hidden />
                    {pdfBusy
                      ? t(["Making your PDF…", "Aap ki PDF ban rahi hai…", "آپ کی PDF بن رہی ہے…", "يُصنع ملف PDF…"])
                      : t(["Make my professional PDF file here", "Meri professional PDF file yahin banayein", "میری پیشہ ورانہ PDF فائل یہیں بنائیں", "اصنع ملف PDF الاحترافي هنا"])}
                  </button>
                </div>
                {pdfNote && <p role="status" aria-live="polite" className="mt-3 rounded-2xl bg-[#15803d]/10 p-3.5 text-base font-bold leading-relaxed">{pdfNote}</p>}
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

/* Help-tab extras (24 Dec 2026 simplification spec): the "Not sure?"
   suitability check and the "Free help here" list moved OFF the first
   screen into Help — same content, same doors, nothing deleted. The
   first screen now shows only the one question + 4 cards + More. */
export function HelpExtras(props: { lang: Lang; onPickDoor: (door: EasyDoor) => void }) {
  const { lang } = props;
  const t = (q: Quad) => pick(lang, q);
  const [have, setHave] = useState<Record<string, boolean>>({});
  const [showSuit, setShowSuit] = useState(false);
  return (
    <div>
<section className="mt-6 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-sm sm:p-5" aria-label={t(["What can I do — suitability check", "Main kya kar sakta hoon — suitability check", "میں کیا کر سکتا ہوں — موزونیت چیک", "ماذا يمكنني أن أفعل — فحص الملاءمة"])}>
  <h3 className="text-lg font-bold">{t(["Not sure? Tell us what you have — we show only what you can do.", "Samajh nahi aa raha? Batayein aap ke paas kya hai — hum sirf wohi dikhayenge jo aap kar sakte hain.", "سمجھ نہیں آ رہا؟ بتائیں آپ کے پاس کیا ہے — ہم صرف وہی دکھائیں گے جو آپ کر سکتے ہیں۔", "غير متأكد؟ أخبرنا بما لديك — سنعرض فقط ما يمكنك فعله."])}</h3>
  <div className="mt-3 flex flex-wrap gap-2">
    {([
      ["passport", ["I have a passport", "Mere paas passport hai", "میرے پاس پاسپورٹ ہے", "لدي جواز سفر"]],
      ["education", ["FSc / degree completed", "FSc / degree mukammal hai", "ایف ایس سی / ڈگری مکمل ہے", "أكملت FSc / درجة"]],
      ["skill", ["I have a work skill / experience", "Mere paas kaam ki skill / tajurba hai", "میرے پاس کام کی مہارت / تجربہ ہے", "لدي مهارة عمل / خبرة"]],
      ["funds", ["I can pay official fees + travel", "Main official fees + safar pay kar sakta hoon", "میں سرکاری فیس + سفر ادا کر سکتا ہوں", "أستطيع دفع الرسوم الرسمية + السفر"]],
      ["family", ["Family / spouse abroad", "Family / spouse bahir hai", "خاندان / شریک حیات باہر ہے", "عائلة / زوج في الخارج"]],
      ["hajj", ["I want Hajj / Umrah", "Main Hajj / Umrah chahta hoon", "میں حج / عمرہ چاہتا ہوں", "أريد الحج / العمرة"]],
    ] as [string, Quad][]).map(([id, label]) => (
      <button key={id} type="button" aria-pressed={!!have[id]}
        onClick={() => { setHave((h) => ({ ...h, [id]: !h[id] })); setShowSuit(true); }}
        className={`min-h-[48px] rounded-full border px-4 py-2 text-[15px] font-semibold ${have[id] ? "border-[var(--accent)] bg-[var(--surface2)]" : "border-[var(--border)] bg-[var(--surface)]"}`}>
        {have[id] ? "✓ " : ""}{t(label)}
      </button>
    ))}
  </div>
  {showSuit && (() => {
    const suitable: EasyDoor[] = [
      ...(have.education ? ["study" as EasyDoor] : []),
      ...(have.skill ? ["work" as EasyDoor] : []),
      ...(have.funds ? ["visit" as EasyDoor, "medical" as EasyDoor] : []),
      ...(have.family ? ["family" as EasyDoor] : []),
      ...(have.funds && have.skill ? ["business" as EasyDoor] : []),
      ...(have.passport ? ["transit" as EasyDoor] : []),
      ...(have.hajj ? ["hajj" as EasyDoor] : []),
    ];
    return suitable.length ? (
      <div className="mt-4">
        <p className="font-bold">{t(["These are the things you can do — tap one:", "Ye cheezein aap kar sakte hain — ek dabayein:", "یہ چیزیں آپ کر سکتے ہیں — ایک دبائیں:", "هذه الأشياء يمكنك فعلها — اضغط واحداً:"])}</p>
        <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
          {suitable.map((d) => { const meta = ALL_DOORS.find((x) => x.id === d); if (!meta) return null; const Icon = meta.icon; return (
            <button key={d} type="button" onClick={() => props.onPickDoor(d)} aria-label={t(meta.label)}
              className="door-card flex min-h-[56px] items-center gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-2.5 text-left font-semibold">
              <Icon size={22} aria-hidden className="shrink-0 text-[var(--teal)]" /> {t(meta.label)}
              <span aria-hidden className="door-arrow ms-auto flex h-8 w-8 items-center justify-center rounded-full bg-[var(--surface2)] text-[var(--dim)]">→</span>
            </button> ); })}
        </div>
        {!have.passport && <p className="mt-3 text-[15px] font-medium text-[var(--dim)]">{t(["First step for every route: make your passport. Without it, no visa application can start.", "Har route ka pehla step: passport banwayein. Us ke baghair koi visa application shuru nahi hoti.", "ہر راستے کا پہلا قدم: پاسپورٹ بنوائیں۔ اس کے بغیر کوئی ویزا درخواست شروع نہیں ہوتی۔", "الخطوة الأولى لكل مسار: اصنع جواز سفرك. بدونه لا يبدأ أي طلب تأشيرة."])}</p>}
      </div>
    ) : <p className="mt-3 text-[15px] font-medium text-[var(--dim)]">{t(["Tap what you have above — your suitable options will appear here.", "Upar woh dabayein jo aap ke paas hai — suitable options yahan ayenge.", "اوپر وہ دبائیں جو آپ کے پاس ہے — موزوں آپشنز یہاں آئیں گے۔", "اضغط ما لديك أعلاه — ستظهر خياراتك المناسبة هنا."])}</p>;
  })()}
</section>
<section className="mt-9 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-sm sm:p-5" aria-label={t(["What you get here — free help", "Yahan aap ko kya milta hai — free madad", "یہاں آپ کو کیا ملتا ہے — مفت مدد", "ما تحصل عليه هنا — مساعدة مجانية"])}>
  <h3 className="text-lg font-bold">{t(["You apply yourself — we make it easy. Free help here:", "Apply aap khud karte hain — hum asaan karte hain. Yahan free madad:", "اپلائی آپ خود کرتے ہیں — ہم آسان کرتے ہیں۔ یہاں مفت مدد:", "تقدّم بنفسك — ونحن نجعلها سهلة. مساعدة مجانية هنا:"])}</h3>
  <ul className="mt-4 grid gap-x-8 gap-y-3.5 text-[15px] font-medium leading-relaxed sm:grid-cols-2">
    {[
      ["✓ Right university / job / visa route for you, by field, level and funding", "✓ Aap ke liye sahi university / job / visa route, field, level aur funding ke hisaab se", "✓ آپ کے لیے درست یونیورسٹی / نوکری / ویزا راستہ، فیلڈ، لیول اور فنڈنگ کے مطابق", "✓ الجامعة / الوظيفة / مسار التأشيرة المناسب لك حسب المجال والمستوى والتمويل"],
      ["✓ Full process step by step, with official links at every step", "✓ Poora process step by step, har step par official links ke saath", "✓ مکمل عمل قدم بہ قدم، ہر قدم پر سرکاری لنکس کے ساتھ", "✓ العملية الكاملة خطوة بخطوة، مع روابط رسمية في كل خطوة"],
      ["✓ Requirements + documents check — we tell you what is missing", "✓ Requirements + documents check — jo kami hai hum batate hain", "✓ تقاضے + دستاویزات چیک — جو کمی ہے ہم بتاتے ہیں", "✓ المتطلبات + فحص المستندات — نخبرك بما هو ناقص"],
      ["✓ Professional PDF file + CV made on your phone, documents never uploaded", "✓ Professional PDF file + CV phone par banta hai, documents kabhi upload nahi hote", "✓ پیشہ ورانہ PDF فائل + CV فون پر بنتا ہے، دستاویزات کبھی اپلوڈ نہیں ہوتیں", "✓ ملف PDF احترافي + سيرة ذاتية على هاتفك، المستندات لا تُرفع أبداً"],
      ["✓ Real fees and total cost — agent extra shown separately", "✓ Asal fees aur total kharcha — agent extra alag dikhta hai", "✓ اصل فیس اور کل خرچ — ایجنٹ اضافی الگ دکھتا ہے", "✓ الرسوم الحقيقية والتكلفة الكلية — زيادة الوكيل تظهر منفصلة"],
      ["✓ Scam protection, deadline alerts and daily official updates", "✓ Scam se bachao, deadline alerts aur roz official updates", "✓ اسکیم سے بچاؤ، ڈیڈ لائن الرٹس اور روز سرکاری اپڈیٹس", "✓ حماية من الاحتيال، تنبيهات مواعيد وتحديثات رسمية يومية"],
    ].map((b) => (
      <li key={b[0]} className="flex items-start gap-2.5">
        <CheckCircle2 size={19} aria-hidden className="mt-0.5 shrink-0 text-[#15803d]" />
        <span>{t(b as [string, string, string, string]).replace(/^✓\s*/, "")}</span>
      </li>
    ))}
  </ul>
  <p className="mt-5 rounded-xl bg-[var(--surface2)] px-4 py-3 text-[15px] font-semibold leading-relaxed">
    {t(["Agent takes money for this same information. Here it is free and official — you only pay the official fee on the official website.",
        "Agent isi maloomat ke paisay leta hai. Yahan ye free aur official hai — aap sirf official fees official website par dete hain.",
        "ایجنٹ اسی معلومات کے پیسے لیتا ہے۔ یہاں یہ مفت اور سرکاری ہے — آپ صرف سرکاری فیس سرکاری ویب سائٹ پر دیتے ہیں۔",
        "الوكيل يأخذ مالاً مقابل هذه المعلومات نفسها. هنا مجانية ورسمية — تدفع فقط الرسوم الرسمية في الموقع الرسمي."])}
  </p>
</section>
    </div>
  );
}

export function EasyStart(props: {
  lang: Lang;
  onSeeMore: (door: EasyDoor, answers?: Record<string, string>) => void;
  onOpenFileBuilder: () => void;
  onScanFirst: (goal: "study" | "work", ctx: GlobalContext) => void;
  onContextChange?: (ctx: GlobalContext) => void;
  onOpenUniversities?: () => void;
  /* After the LAST field is filled, App opens the separate Guide page. */
  onComplete: (door: EasyDoor, answers: Record<string, string>, ctx: GlobalContext) => void;
  /* Resume points used by the Guide page buttons. */
  initialDoor?: EasyDoor | null;
  initialAnswers?: Record<string, string>;
  /* Country tapped on the Updates tab cards: open that country's
     page directly (destination already saved in global context). */
  initialPickedCountry?: string;
  initialGStep?: number;
  initialQIndex?: number;
  /* App hides all top tabs/options once the process starts (owner
     order 21 Dec 2026): chrome only on the start page. */
  onPhaseChange?: (phase: string) => void;
  onHome?: () => void;
  /* Official updates feed — home country cards rank themselves by
     freshest jobs/scholarships from this + the verified catalogue. */
  updates?: FeedUpdate[];
}) {
  const { lang } = props;
  const t = (q: Quad) => pick(lang, q);
  /* Final flow (owner order 21 Dec 2026; residence-first guard
     28 Dec 2026), every select opens the next page:
     PAGE 0 residence -> passport (always first when not saved, even
     if a destination/deadline card was tapped first — that choice is
     remembered and resumed only after residence + passport)
     PAGE 1 purpose (Study / Job / Visit / Hajj-Umrah, each its own theme)
     PAGE 2 destination region -> specific country (region theme)
     PAGE 3 country page (flag + flag-colour theme) with purpose options
     STUDY: funding type right after the country page, then field ->
     exact sub-field -> level (BS/MS/PhD/Diploma…), and ONLY THEN the
     Guide with universities/routes filtered to that field+level.
     FINAL separate Guide page (App tab) after the last field. */
  type Phase = "origin" | "purpose" | "countryPurpose" | "region" | "country" | "home" | "questions";
  const [door, setDoor] = useState<EasyDoor | null>(props.initialDoor ?? null);
  const [answers, setAnswers] = useState<Record<string, string>>(props.initialAnswers ?? {});
  /* Country-first guard (28 Dec 2026): destination-first entry points
     (deadline strip, country cards, category/help shortcuts) used to
     jump straight to questions/region when residence + passport were
     not saved yet. Now origin always comes first; the tapped choice
     is remembered in props and resumed after Step 1 + Step 2. */
  const [originWasIncompleteAtStart] = useState(() => {
    const saved = loadGlobalContext();
    return !(saved.residence && saved.nationality);
  });
  const resumeAfterOrigin = (): Phase => {
    if (!originWasIncompleteAtStart) return "purpose";
    if (props.initialPickedCountry && props.initialDoor && props.initialDoor !== "hajj") return "questions";
    if (props.initialPickedCountry) return "countryPurpose";
    if (props.initialGStep === 3 && props.initialDoor) return "region";
    if (props.initialGStep === 4 && props.initialDoor) return "home";
    if (props.initialDoor) return "questions";
    return "purpose";
  };
  const [phase, setPhase] = useState<Phase>(() => {
    /* Start mein hi user bata de (25 Dec 2026): a new visitor first
       tells where they live + their passport country, then purpose,
       tests, options, fees and documents all follow that country.
       No country is assumed — not Pakistan, not any other. */
    if (originWasIncompleteAtStart) return "origin";
    if (props.initialPickedCountry && props.initialDoor && props.initialDoor !== "hajj") return "questions";
    if (props.initialPickedCountry) return "countryPurpose";
    if (props.initialGStep === 3 && props.initialDoor) return "region";
    if (props.initialGStep === 4 && props.initialDoor) return "home";
    if (props.initialDoor) return "questions";
    return "purpose";
  });
  const [qIndex, setQIndex] = useState(() => {
    if (!props.initialDoor || props.initialQIndex === undefined) return 0;
    const savedCtx = loadGlobalContext();
    const qs = questionsFor(props.initialDoor, props.initialAnswers ?? {}, savedCtx.nationality, savedCtx.destination, savedCtx.residence);
    return Math.max(0, Math.min(props.initialQIndex, qs.length - 1));
  });
  const [editHome, setEditHome] = useState<"residence" | "passport" | null>(null);
  const [helpOpen, setHelpOpen] = useState(false);
  const [showMoreDoors, setShowMoreDoors] = useState(false);
  const [pickedCountry, setPickedCountry] = useState(props.initialPickedCountry ?? "");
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
    ? questionsFor(door, answers, gctx.nationality, gctx.destination, gctx.residence).filter((q) =>
        !(gctx.destination !== "any" && (q.id === "country" || q.id === "region")))
    : [];
  const question = phase === "questions" ? questions[qIndex] : undefined;
  const purposeTheme = door ? PURPOSE_THEMES[door] : { primary: "#1d4ed8", accent: "#d9b45c", soft: "#e4eef0" };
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
    if (phase === "purpose") setPickedCountry("");
    if (d !== door) { setAnswers({}); setQIndex(0); } setDoor(d); setEditHome(null);
    if (d === "hajj") {
      // Hajj/Umrah destination is Saudi Arabia — straight to its page.
      updateCtx({ destinationRegion: "middle-east-gulf", destination: "Saudi Arabia" });
      go("home");
    } else if (gctx.destination !== "any") {
      go("home");
    } else {
      go("region");
    }
  };
  /* Plain-language search route (25 Dec 2026): pre-fill the typed
     answers (they show selected ✓ on their question pages) and enter
     the SAME flow — country page, then every eligibility question.
     Search never jumps to results. */
  const chooseSearch = (route: SearchRoute) => {
    trackUsage(`search:${route.door}`);
    setAnswers(route.answers); setQIndex(0); setDoor(route.door); setEditHome(null);
    setPickedCountry(route.country);
    if (route.door === "hajj") {
      updateCtx({ destinationRegion: "middle-east-gulf", destination: "Saudi Arabia" });
      go("home");
    } else if (route.country) {
      updateCtx({ destination: route.country, destinationRegion: regionOf(route.country)?.id ?? "" });
      go("home");
    } else {
      updateCtx({ destination: "any", destinationRegion: "" });
      go("region");
    }
  };
  const advanceFrom = (nextAnswers: Record<string, string>) => {
    setAnswers(nextAnswers);
    setHelpOpen(false);
    // Study order: funding -> fields (tick many) -> exact courses
    // (tick many) -> level -> Guide.
    const nextQuestions = door
      ? questionsFor(door, nextAnswers, gctx.nationality, gctx.destination, gctx.residence).filter((x) =>
          !(gctx.destination !== "any" && (x.id === "country" || x.id === "region")))
      : [];
    if (door && qIndex >= nextQuestions.length - 1) { props.onComplete(door, nextAnswers, gctx); return; }
    setQIndex((i) => i + 1);
  };
  const chooseAnswer = (q: Question, id: string) => {
    if (q.multi) { toggleAnswer(q, id); return; }
    advanceFrom({ ...answers, [q.id]: id });
  };
  /* Multi-select tick (27 Dec 2026): tapping ticks/unticks without
     leaving the page; Continue moves on. "All fields" is exclusive.
     Unticking a broad field removes only that field's exact
     courses — other ticked fields keep theirs, and Back returns
     here with every tick preserved. */
  const toggleAnswer = (q: Question, id: string) => {
    const current = parseSelection(answers[q.id]);
    let next: string[];
    if (id === "all") next = current.includes("all") ? [] : ["all"];
    else if (current.includes(id)) next = current.filter((x) => x !== id);
    else next = [...current.filter((x) => x !== "all"), id];
    const nextAnswers = { ...answers, [q.id]: joinSelection(next) };
    if (q.id === "field" || q.id === "trade") {
      const subId = q.id === "field" ? "subfield" : "subtrade";
      const allowed = new Set(subOptionsFor(door ?? "study", next.filter((x) => x !== "all")).map((o) => o.id));
      const kept = parseSelection(answers[subId]).filter((x) => allowed.has(x));
      if (kept.length) nextAnswers[subId] = joinSelection(kept);
      else delete nextAnswers[subId];
    }
    setAnswers(nextAnswers);
  };
  const continueMulti = (q: Question) => {
    if (!parseSelection(answers[q.id]).length) return;
    advanceFrom({ ...answers });
  };
  const back = () => {
    setHelpOpen(false);
    if (phase === "purpose") {
      // Back from "What do you want?" returns to the country question
      // itself, so a country picked by mistake can be re-selected at
      // once (owner report 25 Dec 2026: no Back after selecting the
      // country you live in).
      setEditHome("residence"); go("origin"); return;
    }
    if (phase === "origin") {
      // Passport screen (whether reached by picking residence or
      // resumed with only residence saved): Back re-opens the
      // residence question, never skips ahead to purpose.
      const onPassport = editHome === "passport" || (!!gctx.residence && !gctx.nationality && editHome !== "residence");
      if (onPassport) { setEditHome("residence"); return; }
      // Residence re-pick before a passport is chosen: Back returns
      // to the passport question it came from.
      if (!gctx.nationality && gctx.residence) { setEditHome("passport"); return; }
      go("purpose"); return;
    }
    if (phase === "countryPurpose") { go("purpose"); return; }
    if (phase === "region") { go("purpose"); return; }
    if (phase === "country") { go("region"); return; }
    if (phase === "home") {
      if (homeStep === "passport") { setEditHome("residence"); return; }
      if (editHome === "residence") { setEditHome(null); return; }
      if (door === "hajj") { go(pickedCountry ? "countryPurpose" : "purpose"); return; }
      if (pickedCountry) { go("countryPurpose"); return; }
      go(gctx.destinationRegion ? "country" : "region"); return;
    }
    if (phase === "questions") {
      if (qIndex > 0) { setQIndex((i) => i - 1); return; }
      go("home"); return;
    }
  };

  const phaseTitle: Quad =
    phase === "origin" ? ["First tell us your country", "Pehle apna mulk batayein", "پہلے اپنا ملک بتائیں", "أخبرنا أولاً ببلدك"]
    : phase === "purpose" ? ["What do you want?", "Aap kya chahte hain?", "آپ کیا چاہتے ہیں؟", "ماذا تريد؟"]
    : phase === "countryPurpose" ? [`${destLabel} — what do you want?`, `${destLabel} — aap kya chahte hain?`, `${destLabel} — آپ کیا چاہتے ہیں؟`, `${destLabel} — ماذا تريد؟`]
    : phase === "region" ? ["Which region do you want to go to?", "Kis region mein jana hai?", "کس خطے میں جانا ہے؟", "إلى أي منطقة تريد الذهاب؟"]
    : phase === "country" ? ["Now choose the specific country", "Ab specific mulk choose karein", "اب مخصوص ملک منتخب کریں", "الآن اختر البلد المحدد"]
    : phase === "home" ? [`${destLabel} page`, `${destLabel} page`, `${destLabel} پیج`, `صفحة ${destLabel}`]
    : question ? question.q : ["Questions", "Sawal", "سوال", "أسئلة"];
  const screenText = phase === "purpose"
    ? `${t(phaseTitle)} ${DOORS.map((d) => t(d.label)).join(". ")}`
    : phase === "region"
    ? `${t(phaseTitle)} ${REGIONS.map((r) => t(r.label)).join(". ")}`
    : question
    ? `${t(question.q)} ${question.options.map((o) => t(o.label)).join(". ")}`
    : t(phaseTitle);

  /* Progress shows only "Step N" (25 Dec 2026 fix): the number of
     questions depends on earlier answers (eligibility questions are
     added per category/answers), so any fixed total shown on screen 1
     would be wrong later. No total is shown, visible or in aria. */
  /* Continuous step numbers (UI/UX check 25 Dec 2026): country is
     always Step 1–2, so purpose is Step 3 — the counter never
     jumps back to 1 mid-journey, which confused users. */
  const currentScreen =
    phase === "origin" ? (editHome === "passport" || (gctx.residence && !gctx.nationality) ? 2 : 1)
    : phase === "purpose" ? 3
    : phase === "countryPurpose" ? 4
    : phase === "region" ? 4
    : phase === "country" ? 5
    : phase === "home" ? (door === "hajj" ? 4 : 6)
    : (door === "hajj" ? 5 : 7) + qIndex;
    const bigOption = "door-card flex min-h-[72px] w-full items-center gap-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 text-left shadow-sm after:ms-auto after:shrink-0 after:text-xl after:font-semibold after:text-[var(--dim)] after:content-['→'] hover:border-[var(--border-strong)] active:border-[var(--accent)] active:bg-[var(--surface2)] sm:p-5";

  useEffect(() => { props.onPhaseChange?.(phase); }, [phase]); // eslint-disable-line react-hooks/exhaustive-deps
  const sectionRef = useRef<HTMLElement | null>(null);
  const firstScreen = useRef(true);
  useEffect(() => {
    if (firstScreen.current) { firstScreen.current = false; return; }
    /* Every new screen starts at its top, moving SMOOTHLY (owner
       25 Dec 2026: selecting any option/university made the page
       vibrate/jerk). The old code force-scrolled instantly three
       times (0/60/180ms) on every selection — that triple jump was
       the vibration. Now: one gentle smooth scroll (skipped when
       already at the top) plus a soft fade/rise of the new screen.
       Reduced-motion users get an instant, still change. */
    const el = sectionRef.current;
    if (!el) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const raf = window.requestAnimationFrame(() => {
      const y = Math.max(0, el.getBoundingClientRect().top + window.scrollY - 8);
      if (Math.abs(window.scrollY - y) > 24) {
        window.scrollTo({ top: y, behavior: reduced ? "auto" : "smooth" });
      }
      if (!reduced && typeof el.animate === "function") {
        el.animate(
          [{ opacity: 0.35, transform: "translateY(10px)" },
           { opacity: 1, transform: "translateY(0)" }],
          { duration: 280, easing: "cubic-bezier(0.22, 0.61, 0.36, 1)" },
        );
      }
    });
    return () => window.cancelAnimationFrame(raf);
  }, [phase, qIndex, homeStep]);

  const headerPanel = (theme: { primary: string; accent: string }, eyebrow: string, title: string, _sub?: string, flagCountry?: string, photo?: string | null) => (
    <div className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-sm">
      {photo && (
        <div className="relative h-40 bg-[#1e293b] sm:h-52">
          <PhotoImg src={photo} alt={`${title} — famous place`} decoding="async" className="photo-fade absolute inset-0 h-full w-full object-cover" />
          <span aria-hidden className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
          <span className="absolute bottom-3 left-4 flex items-center gap-2 text-white">
            {flagCountry && <FlagCircle iso={countryIso(flagCountry)} fallback={flagEmoji(flagCountry)} size={40} className="shadow ring-2 ring-white/70" />}
            <span className="text-2xl font-bold uppercase tracking-wide [text-shadow:0_1px_8px_rgb(0_0_0/0.65)]">{title}</span>
          </span>
        </div>
      )}
      {photo ? (
        /* Photo already shows flag + country name — repeating them
           below wasted a whole block (UI/UX check 25 Dec 2026).
           Only the eyebrow line stays, compact. */
        <div className="px-4 py-2.5 sm:px-5">
          <span className="block text-xs font-bold uppercase tracking-wider" style={{ color: theme.primary }}>{eyebrow}</span>
        </div>
      ) : (
      <div className="flex items-center gap-3.5 px-4 py-4 sm:px-5">
        {flagCountry && (
          <FlagCircle iso={countryIso(flagCountry)} fallback={flagEmoji(flagCountry)} size={48} className="ring-2 ring-[var(--border)]" />
        )}
        <span className="min-w-0">
          <span className="block text-xs font-bold uppercase tracking-wider" style={{ color: theme.primary }}>{eyebrow}</span>
          <span className="mt-0.5 block text-2xl font-bold leading-tight">{title}</span>
        </span>
      </div>
      )}
    </div>
  );

  return (
    <section ref={sectionRef} id="easy-start" tabIndex={-1} className="scroll-mt-4 outline-none" aria-label={t(["Step by step", "Step by step", "قدم بہ قدم", "خطوة بخطوة"])}>
      {/* Back + Home, then the always-visible three-country bar
          (27 Dec 2026): residence / passport / destination chips —
          tap one to change ONLY that country, same screen, answers
          preserved. Nobody needs Back to fix a country any more.
          Back itself is one simple step back. */}
      <div className="app-topbar mb-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-2 shadow-sm">
        {!(phase === "origin" && editHome === null && !gctx.residence) && (
        <div className="mb-1.5 flex items-center gap-2">
          <button type="button" onClick={back}
            aria-label={t(["Back", "Wapas", "واپس", "رجوع"])}
            className="flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-2 text-base font-semibold">
            <ArrowLeft size={20} aria-hidden className={isRtl(lang) ? "rotate-180" : ""} /> {t(["Back", "Wapas", "واپس", "رجوع"])}
          </button>
          {props.onHome && (
            <button type="button" onClick={props.onHome} aria-label={t(["Home — back to start page", "Home — start page par wapas", "ہوم — اسٹارٹ پیج پر واپس", "الرئيسية — رجوع لصفحة البداية"])}
              className="flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-2 text-base font-semibold">
              <Home size={20} aria-hidden /> {t(["Home", "Home", "ہوم", "الرئيسية"])}
            </button>
          )}
        </div>
        )}
        <CountryChangeBar lang={lang} ctx={gctx} sticky lockDestination={door === "hajj"}
          onChange={(next) => {
            updateCtx(next);
            /* Changing a country mid-flow keeps every answer; only
               the question index is clamped if the new passport
               country has fewer questions. */
            if (phase === "questions" && door) {
              const qs = questionsFor(door, answers, next.nationality, next.destination, next.residence).filter((q) =>
                !(next.destination !== "any" && (q.id === "country" || q.id === "region")));
              if (qIndex > qs.length - 1) setQIndex(Math.max(0, qs.length - 1));
            }
            if (phase === "origin" && next.residence && next.nationality) { setEditHome(null); go(resumeAfterOrigin()); }
          }} />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-semibold text-[var(--dim)]" aria-live="polite">
          {t([`Step ${currentScreen}`, `Step ${currentScreen}`, `قدم ${currentScreen}`, `الخطوة ${currentScreen}`])}
        </p>
        <span className="ms-auto flex gap-2">
          <button type="button" onClick={() => speak(screenText)} aria-label={t(["Listen", "Sunein", "سنیں", "استمع"])}
            className="flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-sm font-semibold text-[var(--accent)] shadow-sm">
            <Volume2 size={19} aria-hidden /> {t(["Listen", "Sunein", "سنیں", "استمع"])}
          </button>
          <button type="button" onClick={() => { if (!helpOpen) trackUsage("help"); setHelpOpen((v) => !v); }} aria-expanded={helpOpen}
            aria-label={t(["I do not understand", "Mujhe samajh nahi aaya", "مجھے سمجھ نہیں آیا", "لا أفهم"])}
            className="flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-sm font-semibold shadow-sm">
            <CircleHelp size={19} aria-hidden /> {t(["Help", "Madad", "مدد", "مساعدة"])}
          </button>
        </span>
      </div>
      <div className="mt-2 flex gap-1.5" aria-hidden>
        {Array.from({ length: currentScreen }, (_, i) => (
          <span key={i} className="h-1.5 min-w-6 flex-1 rounded-full" style={{ backgroundColor: "#1d4ed8" }} />
        ))}
        <span className="h-1.5 min-w-10 flex-[2] rounded-full bg-[var(--surface2)]" />
      </div>


      {/* Selected-so-far summary (25 Dec 2026): one clear line of what
          the user has chosen, so nobody gets confused about where
          they are or which field's universities will show. */}
      {(() => {
        const chips: string[] = [];
        if (gctx.destination !== "any") chips.push(destLabel);
        if (door) chips.push(t(ALL_DOORS.find((d) => d.id === door)?.label ?? DOORS[0]!.label));
        if (door === "study" && answers.funding && answers.funding !== "all") chips.push(fundingAnswerLabel(answers.funding, t));
        if (door === "study" && answers.field && !parseSelection(answers.field).includes("all")) {
          const subs = parseSelection(answers.subfield);
          if (subs.length) for (const id of subs) chips.push(subLabelFor("study", id, lang));
          else for (const id of parseSelection(answers.field)) chips.push(t(fieldGroup(id).label));
        }
        if (door === "work" && answers.trade) {
          const subs = parseSelection(answers.subtrade);
          if (subs.length) for (const id of subs) chips.push(subLabelFor("work", id, lang));
        }
        if (door === "study" && answers.level && answers.level !== "all") chips.push(LEVEL_LABELS[answers.level] ?? answers.level);
        if (!chips.length) return null;
        return (
          <p className="mt-3 flex flex-wrap items-center gap-1.5" aria-label={t(["You selected", "Aap ne select kiya", "آپ نے منتخب کیا", "اخترت"])}>
            <span className="text-sm font-semibold text-[var(--dim)]">{t(["You selected:", "Aap ne select kiya:", "آپ نے منتخب کیا:", "اخترت:"])}</span>
            {chips.map((c) => (
              <span key={c} className="inline-flex min-h-9 items-center rounded-full bg-[#1d4ed8]/10 px-3 py-1 text-sm font-bold text-[var(--accent)]">✓ {c}</span>
            ))}
          </p>
        );
      })()}

      {voiceNote && <p role="status" className="mt-3 rounded-2xl bg-[#a67c1f]/15 p-3.5 text-base font-semibold leading-relaxed">{voiceNote}</p>}
      {helpOpen && (
        <StructuredText force className="mt-3 rounded-2xl bg-[var(--surface2)] p-4 text-base leading-relaxed" text={question ? t(question.help) : t([
            "One question per page. Tap one big button and the next page opens by itself. First choose Study, Job, Visit or Hajj/Umrah — or tap More visa types for Business, Family/Spouse, Medical and Transit. Then choose the region and the specific country you want to go to. Then that country's page opens with its flag and your options. At the end, your separate Guide page shows everything step by step. We only show the path — you apply and pay yourself on the official website. No agent in the middle.",
            "Har page par ek sawal. Ek bara button dabayein, agla page khud khul jayega. Pehle Study, Job, Visit ya Hajj/Umrah choose karein — ya Business, Family/Spouse, Medical aur Transit ke liye Mazeed visa types dabayein. Phir region aur specific mulk choose karein jahan jana hai. Phir us mulk ka page us ke flag aur aap ke options ke saath khulay ga. Aakhir mein aap ka alag Guide page sab kuch step by step dikhayega. Hum sirf rasta dikhatay hain — apply aur payment aap khud official website par karein. Agent beech mein nahi.",
            "ہر صفحے پر ایک سوال۔ ایک بڑا بٹن دبائیں، اگلا صفحہ خود کھل جائے گا۔ پہلے اسٹڈی، جاب، وزٹ یا حج/عمرہ منتخب کریں۔ پھر خطہ اور مخصوص ملک منتخب کریں جہاں جانا ہے۔ پھر اس ملک کا صفحہ اس کے جھنڈے اور آپ کے آپشنز کے ساتھ کھلے گا۔ آخر میں آپ کا الگ گائیڈ پیج سب کچھ قدم بہ قدم دکھائے گا۔ ہم صرف راستہ دکھاتے ہیں — اپلائی اور ادائیگی آپ خود سرکاری ویب سائٹ پر کریں۔ ایجنٹ بیچ میں نہیں۔",
            "سؤال واحد في كل صفحة. اضغط زراً كبيراً واحداً وستُفتح الصفحة التالية بنفسها. اختر أولاً الدراسة أو العمل أو الزيارة أو الحج/العمرة. ثم اختر المنطقة والبلد المحدد الذي تريد الذهاب إليه. ثم تُفتح صفحة ذلك البلد بعلمه وخياراتك. في النهاية تعرض صفحة دليلك المنفصلة كل شيء خطوة بخطوة. نُريك الطريق فقط — وأنت تقدّم وتدفع بنفسك في الموقع الرسمي. لا وكيل في الوسط."])} />
      )}

      {/* ---------- PAGE 0: your country first (25 Dec 2026) ---------- */}
      {phase === "origin" && (
        <div className="mt-3">
          <h2 className="text-[24px] font-bold leading-tight tracking-tight sm:text-[32px]">{t(["First, tell us your country", "Pehle apna mulk batayein", "پہلے اپنا ملک بتائیں", "أولاً، أخبرنا ببلدك"])}</h2>
          <p className="mt-2 text-base font-medium leading-relaxed text-[var(--dim)]">
            {t(["Everything after this follows your country — your tests, options, fees and documents. We do not assume any country.",
                "Is ke baad sab kuch aap ke mulk ke hisaab se hoga — aap ke tests, options, fees aur documents. Hum koi mulk assume nahi karte.",
                "اس کے بعد سب کچھ آپ کے ملک کے مطابق ہوگا — آپ کے ٹیسٹ، آپشنز، فیس اور دستاویزات۔ ہم کوئی ملک فرض نہیں کرتے۔",
                "كل ما بعد هذا يتبع بلدك — اختباراتك وخياراتك ورسومك ومستنداتك. لا نفترض أي بلد."])}
          </p>
          {(editHome === "passport" || (gctx.residence && !gctx.nationality && editHome !== "residence")) ? (
            <div className="mt-5">
              <h3 className="text-2xl font-extrabold leading-tight">{t(["Which country's passport do you have?", "Aap ke paas kis mulk ka passport hai?", "آپ کے پاس کس ملک کا پاسپورٹ ہے؟", "جواز أي بلد لديك؟"])}</h3>
              {gctx.residence && (
                <button type="button" aria-label={`${t(["Same as above", "Oopar wala hi hai", "اوپر والا ہی ہے", "نفس ما سبق"])} — ${gctx.residence}`}
                  onClick={() => { updateCtx({ nationality: gctx.residence }); setEditHome(null); go(resumeAfterOrigin()); }}
                  className="mt-3 flex door-card min-h-[72px] w-full items-center gap-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 text-left shadow-sm sm:p-5">
                  <FlagCircle iso={countryIso(gctx.residence)} fallback={flagEmoji(gctx.residence)} size={48} className="ring-2 ring-[var(--border)]" />
                  <span>
                    <span className="block text-xl font-extrabold leading-tight">{t(["Same as above", "Oopar wala hi hai", "اوپر والا ہی ہے", "نفس ما سبق"])} — {gctx.residence}</span>
                    <span className="mt-0.5 block text-base text-[var(--dim)]">{t(["My passport is from the country I live in", "Mera passport usi mulk ka hai jahan mein rehta/rehti hoon", "میرا پاسپورٹ اسی ملک کا ہے جہاں میں رہتا/رہتی ہوں", "جوازي من البلد الذي أقيم فيه"])}</span>
                  </span>
                </button>
              )}
              <div className="mt-3">
                <CountryPicker lang={lang} value={gctx.nationality} countries={ALL_COUNTRIES_SORTED}
                  searchLabel={["Search passport country…", "Passport wala mulk search karein…", "پاسپورٹ والا ملک تلاش کریں…", "ابحث عن بلد الجواز…"]}
                  onPick={(c) => { updateCtx({ nationality: c }); setEditHome(null); go(resumeAfterOrigin()); }} />
              </div>
            </div>
          ) : (
            <div className="mt-5">
              <h3 className="text-2xl font-extrabold leading-tight">{t(["Which country do you live in now?", "Aap abhi kis mulk mein rehte hain?", "آپ ابھی کس ملک میں رہتے ہیں؟", "في أي بلد تقيم الآن؟"])}</h3>
              <div className="mt-3">
                <CountryPicker lang={lang} value={gctx.residence} countries={ALL_COUNTRIES_SORTED}
                  searchLabel={["Search your country…", "Apna mulk search karein…", "اپنا ملک تلاش کریں…", "ابحث عن بلدك…"]}
                  onPick={(c) => { updateCtx({ residence: c, region: regionOf(c)?.id ?? gctx.region }); setEditHome("passport"); }} />
              </div>
            </div>
          )}
        </div>
      )}

      {/* ---------- PAGE 1: purpose ---------- */}
      {phase === "purpose" && (
        <div className="mt-3">
          <h2 className="text-[24px] font-bold leading-tight tracking-tight sm:text-[32px]">{t(["What do you want?", "Aap kya chahte hain?", "آپ کیا چاہتے ہیں؟", "ماذا تريد؟"])}</h2>
          <HomeSearch lang={lang} onRoute={chooseSearch}
            onCountry={(c) => { updateCtx({ destination: c, destinationRegion: regionOf(c)?.id ?? "" }); setPickedCountry(c); go("countryPurpose"); }}
            onDoor={(d) => choosePurpose(d)} />
          {/* 2x2 selector (Atlys-style entry, our own way): all 4 main
              choices + More fit a 390px phone without scrolling. */}
          <div className="mt-3 grid grid-cols-2 gap-2.5 sm:gap-3">
            {DOORS.map((d) => {
              const Icon = d.icon;
              const th = PURPOSE_THEMES[d.id];
              return (
                <button key={d.id} type="button" onClick={() => choosePurpose(d.id)}
                  aria-label={`${t(d.label)} — ${t(["open next page", "agla page kholein", "اگلا صفحہ کھولیں", "افتح الصفحة التالية"])}`}
                  className="door-card group rounded-2xl border border-[var(--border)] bg-[var(--surface)] text-left shadow-sm">
                  <span className="flex min-h-[104px] flex-col items-start gap-2 p-3.5 sm:min-h-[88px] sm:flex-row sm:items-center sm:gap-4 sm:p-5">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl sm:h-12 sm:w-12" style={{ backgroundColor: th.soft, color: th.primary }}>
                      <Icon size={24} aria-hidden />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[17px] font-bold leading-tight sm:text-xl">{t(d.label)}</span>
                      {d.hint && <span className="mt-0.5 block text-[13px] leading-snug text-[var(--dim)] sm:mt-1 sm:text-[15px]">{t(d.hint)}</span>}
                    </span>
                    <span aria-hidden className="door-arrow hidden h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--surface2)] text-lg font-semibold text-[var(--dim)] sm:flex">→</span>
                  </span>
                </button>
              );
            })}
          </div>
          <button type="button" onClick={() => setShowMoreDoors((v) => !v)} aria-expanded={showMoreDoors}
            aria-label={t(["More visa types — Business, Family, Medical, Transit", "Mazeed visa types — Business, Family, Medical, Transit", "مزید ویزا اقسام — کاروبار، خاندان، طبی، ٹرانزٹ", "أنواع تأشيرات أخرى — أعمال، عائلة، علاج، عبور"])}
            className="door-card mt-2.5 flex min-h-[60px] w-full items-center justify-between gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-left shadow-sm sm:px-5">
            <span>
              <span className="block text-lg font-bold leading-tight">{t(["More visa types", "Mazeed visa types", "مزید ویزا اقسام", "أنواع تأشيرات أخرى"])}</span>
              <span className="mt-0.5 block text-[15px] leading-snug text-[var(--dim)]">{t(["Business · Family / Spouse · Medical · Transit", "Business · Family / Spouse · Medical · Transit", "کاروبار · خاندان / شریک حیات · طبی · ٹرانزٹ", "أعمال · عائلة / زوج · علاج · عبور"])}</span>
            </span>
            <span aria-hidden className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--surface2)] text-xl font-semibold text-[var(--dim)]">{showMoreDoors ? "−" : "+"}</span>
          </button>
          <button type="button" onClick={() => choosePurpose("transit")}
            aria-label={t(["Transit / layover check", "Transit / layover check", "ٹرانزٹ / قیام چیک", "فحص العبور / التوقف"])}
            className="door-card mt-2.5 flex min-h-[56px] w-full items-center gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-4 py-2.5 text-left shadow-sm sm:px-5">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl" style={{ backgroundColor: PURPOSE_THEMES.transit.soft, color: PURPOSE_THEMES.transit.primary }}>
              <Plane size={22} aria-hidden />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[17px] font-bold leading-tight">{t(["Transit / layover check", "Transit / layover check", "ٹرانزٹ / قیام چیک", "فحص العبور / التوقف"])}</span>
              <span className="mt-0.5 block text-[13px] leading-snug text-[var(--dim)]">{t(["Airside or leave the airport · layover length · onward ticket", "Airside ya airport se bahir · layover kitna lamba · onward ticket", "ایئر سائیڈ یا ایئرپورٹ سے باہر · قیام کتنا لمبا · آگے کا ٹکٹ", "البقاء في منطقة العبور أو مغادرة المطار · مدة التوقف · تذكرة المتابعة"])}</span>
            </span>
            <span aria-hidden className="door-arrow flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--surface2)] text-lg font-semibold text-[var(--dim)]">→</span>
          </button>
          {showMoreDoors && (
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {MORE_DOORS.map((d) => {
              const Icon = d.icon;
              const th = PURPOSE_THEMES[d.id];
              return (
                <button key={d.id} type="button" onClick={() => choosePurpose(d.id)}
                  aria-label={`${t(d.label)} — ${t(["open next page", "agla page kholein", "اگلا صفحہ کھولیں", "افتح الصفحة التالية"])}`}
                  className="door-card group rounded-2xl border border-[var(--border)] bg-[var(--surface)] text-left shadow-sm">
                  <span className="flex min-h-[88px] items-center gap-4 p-4 sm:p-5">
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl" style={{ backgroundColor: th.soft, color: th.primary }}>
                      <Icon size={26} aria-hidden />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-xl font-bold leading-tight">{t(d.label)}</span>
                      {d.hint && <span className="mt-1 block text-[15px] leading-snug text-[var(--dim)]">{t(d.hint)}</span>}
                    </span>
                    <span aria-hidden className="door-arrow flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--surface2)] text-lg font-semibold text-[var(--dim)]">→</span>
                  </span>
                </button>
              );
            })}
          </div>
          )}
          {pickedCountry && (
            <p role="status" className="mt-4 rounded-2xl border border-[var(--accent)] bg-[var(--surface2)] px-4 py-3 text-base font-bold leading-relaxed">
              <FlagCircle iso={countryIso(pickedCountry)} fallback={flagEmoji(pickedCountry)} size={24} className="me-1.5 ring-1 ring-[var(--border)]" />{pickedCountry} — {t(["now choose Study, Job, Visit or Hajj & Umrah above. Then we check your eligibility and show only eligible options.", "ab oopar Study, Job, Visit ya Hajj & Umrah choose karein. Phir hum aap ki eligibility check karke sirf eligible options dikhayenge.", "اب اوپر اسٹڈی، جاب، وزٹ یا حج و عمرہ منتخب کریں۔ پھر ہم اہلیت چیک کر کے صرف اہل آپشنز دکھائیں گے۔", "الآن اختر الدراسة أو العمل أو الزيارة أو الحج والعمرة أعلاه. ثم نفحص أهليتك ونعرض الخيارات المؤهلة فقط."])}
            </p>
          )}
        </div>
      )}

      {/* ---------- COUNTRY PAGE (card tap): photo + what do you want there ---------- */}
      {phase === "countryPurpose" && (
        <div className="mt-5">
          {headerPanel(cTheme,
            t(["Check eligibility first", "Pehle eligibility check", "پہلے اہلیت چیک", "تحقق من الأهلية أولاً"]),
            destLabel,
            t([`You chose ${destLabel}. Now tell us what you want there — then we check your eligibility and show only eligible options.`,
               `Aap ne ${destLabel} choose kiya. Ab batayein wahan kya chahte hain — phir hum eligibility check karke sirf eligible options dikhayenge.`,
               `آپ نے ${destLabel} منتخب کیا۔ اب بتائیں وہاں کیا چاہتے ہیں — پھر ہم اہلیت چیک کر کے صرف اہل آپشنز دکھائیں گے۔`,
               `اخترت ${destLabel}. الآن أخبرنا بما تريده هناك — ثم نفحص أهليتك ونعرض الخيارات المؤهلة فقط.`]),
            gctx.destination !== "any" ? gctx.destination : undefined, gctx.destination !== "any" ? (countryPhoto(gctx.destination) ?? REGION_PHOTOS[regionOf(gctx.destination)?.id ?? ""] ?? null) : null)}
          <h2 className="mt-5 text-[26px] font-bold leading-tight tracking-tight sm:text-[30px]">
            {t([`What do you want in ${destLabel}?`, `${destLabel} mein aap kya chahte hain?`, `${destLabel} میں آپ کیا چاہتے ہیں؟`, `ماذا تريد في ${destLabel}؟`])}
          </h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {DOORS.filter((d) => d.id !== "hajj" || gctx.destination === "Saudi Arabia").map((d) => {
              const Icon = d.icon;
              const th = PURPOSE_THEMES[d.id];
              return (
                <button key={d.id} type="button" onClick={() => choosePurpose(d.id)}
                  aria-label={`${t(d.label)} — ${destLabel}`}
                  className="door-card group rounded-2xl border border-[var(--border)] bg-[var(--surface)] text-left shadow-sm">
                  <span className="flex min-h-[88px] items-center gap-4 p-4 sm:p-5">
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl" style={{ backgroundColor: th.soft, color: th.primary }}>
                      <Icon size={26} aria-hidden />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-xl font-bold leading-tight">{t(d.label)}</span>
                      {d.hint && <span className="mt-1 block text-[15px] leading-snug text-[var(--dim)]">{t(d.hint)}</span>}
                    </span>
                    <span aria-hidden className="door-arrow flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--surface2)] text-lg font-semibold text-[var(--dim)]">→</span>
                  </span>
                </button>
              );
            })}
          </div>
          <button type="button" onClick={() => setShowMoreDoors((v) => !v)} aria-expanded={showMoreDoors}
            aria-label={t(["More visa types — Business, Family, Medical, Transit", "Mazeed visa types — Business, Family, Medical, Transit", "مزید ویزا اقسام — کاروبار، خاندان، طبی، ٹرانزٹ", "أنواع تأشيرات أخرى — أعمال، عائلة، علاج، عبور"])}
            className="door-card mt-3 flex min-h-[72px] w-full items-center justify-between gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-4 py-4 text-left shadow-sm sm:px-5">
            <span>
              <span className="block text-lg font-bold leading-tight">{t(["More visa types", "Mazeed visa types", "مزید ویزا اقسام", "أنواع تأشيرات أخرى"])}</span>
              <span className="mt-0.5 block text-[15px] leading-snug text-[var(--dim)]">{t(["Business · Family / Spouse · Medical · Transit", "Business · Family / Spouse · Medical · Transit", "کاروبار · خاندان / شریک حیات · طبی · ٹرانزٹ", "أعمال · عائلة / زوج · علاج · عبور"])}</span>
            </span>
            <span aria-hidden className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--surface2)] text-xl font-semibold text-[var(--dim)]">{showMoreDoors ? "−" : "+"}</span>
          </button>
          {showMoreDoors && (
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {MORE_DOORS.map((d) => {
              const Icon = d.icon;
              const th = PURPOSE_THEMES[d.id];
              return (
                <button key={d.id} type="button" onClick={() => choosePurpose(d.id)}
                  aria-label={`${t(d.label)} — ${destLabel}`}
                  className="door-card group rounded-2xl border border-[var(--border)] bg-[var(--surface)] text-left shadow-sm">
                  <span className="flex min-h-[88px] items-center gap-4 p-4 sm:p-5">
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl" style={{ backgroundColor: th.soft, color: th.primary }}>
                      <Icon size={26} aria-hidden />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-xl font-bold leading-tight">{t(d.label)}</span>
                      {d.hint && <span className="mt-1 block text-[15px] leading-snug text-[var(--dim)]">{t(d.hint)}</span>}
                    </span>
                    <span aria-hidden className="door-arrow flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--surface2)] text-lg font-semibold text-[var(--dim)]">→</span>
                  </span>
                </button>
              );
            })}
          </div>
          )}
          <p className="mt-4 rounded-2xl bg-[var(--surface2)] px-4 py-3 text-[15px] font-semibold leading-relaxed">
            {t(["Next: simple questions. We show only the options you are eligible for — nothing else.",
                "Agla step: asaan sawal. Hum sirf wahi options dikhayenge jin ke liye aap eligible hain — aur kuch nahi.",
                "اگلا قدم: آسان سوال۔ ہم صرف وہی آپشنز دکھائیں گے جن کے لیے آپ اہل ہیں — اور کچھ نہیں۔",
                "التالي: أسئلة بسيطة. نعرض فقط الخيارات التي أنت مؤهل لها — لا شيء آخر."])}
          </p>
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
                  {REGION_PHOTOS[r.id] ? (
                    <PhotoImg src={REGION_PHOTOS[r.id]} alt="" aria-hidden loading="lazy" decoding="async" className="h-16 w-16 shrink-0 rounded-2xl bg-[var(--surface2)] object-cover" />
                  ) : (
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-white" style={{ backgroundColor: th.primary }}>
                      <Globe2 size={30} aria-hidden />
                    </span>
                  )}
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
            className="mt-3 flex door-card min-h-[72px] w-full items-center gap-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 text-left shadow-sm sm:p-5">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#15803d]/10 text-[#15803d]"><Globe2 size={26} aria-hidden /></span>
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
              className="mb-3 flex door-card min-h-[72px] w-full items-center gap-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 text-left shadow-sm sm:p-5">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#15803d]/10 text-[#15803d]"><Globe2 size={26} aria-hidden /></span>
              <span className="block text-xl font-extrabold leading-tight">{t(["Any country", "Koi bhi mulk", "کوئی بھی ملک", "أي بلد"])}</span>
            </button>
            <PopularCountryCards lang={lang} selected={gctx.destination}
              countries={destRegion?.countries ?? []}
              onPick={(c) => { updateCtx({ destination: c, destinationRegion: regionOf(c)?.id ?? gctx.destinationRegion }); go("home"); }} />
            <div className="mt-6">
            <CountryPicker lang={lang} value={gctx.destination === "any" ? "" : gctx.destination}
              countries={destRegion?.countries ?? ALL_COUNTRIES_SORTED}
              searchLabel={["Search country…", "Mulk search karein…", "ملک تلاش کریں…", "ابحث عن بلد…"]}
              onPick={(c) => { updateCtx({ destination: c, destinationRegion: regionOf(c)?.id ?? gctx.destinationRegion }); go("home"); }} />
            </div>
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
            gctx.destination !== "any" ? gctx.destination : undefined, gctx.destination !== "any" ? (countryPhoto(gctx.destination) ?? REGION_PHOTOS[regionOf(gctx.destination)?.id ?? ""] ?? null) : null)}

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
                  className="mt-3 flex door-card min-h-[72px] w-full items-center gap-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 text-left shadow-sm sm:p-5">
                  <FlagCircle iso={countryIso(gctx.residence)} fallback={flagEmoji(gctx.residence)} size={48} className="ring-2 ring-[var(--border)]" />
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

              {(door === "study" || door === "work") && (
                <>
                  <button type="button" onClick={() => { setQIndex(0); go("questions"); }}
                    aria-label={door === "study"
                      ? t(["Continue — choose funding type", "Agay barhein — funding type choose karein", "آگے بڑھیں — فنڈنگ قسم منتخب کریں", "تابع — اختر نوع التمويل"])
                      : t(["Continue — answer simple questions", "Agay barhein — asaan sawalon ke jawab dein", "آگے بڑھیں — آسان سوالوں کے جواب دیں", "تابع — أجب عن أسئلة بسيطة"])}
                    className="mt-4 flex min-h-[64px] w-full items-center justify-center gap-2 rounded-2xl px-5 py-4 text-lg font-extrabold text-white shadow-md"
                    style={{ backgroundColor: "#1d4ed8" }}>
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
                  {/* No work channels before the eligibility questions:
                      options show only after the check, in the Guide. */}
                </>
              )}

              {(door !== "study" && door !== "work") && (
                <>
                  <button type="button" onClick={() => { setQIndex(0); go("questions"); }}
                    className="mt-3 flex min-h-[64px] w-full items-center justify-center gap-2 rounded-2xl px-5 py-4 text-lg font-extrabold text-white shadow-md"
                    style={{ backgroundColor: "#1d4ed8" }}>
                    {t(["Start — first question →", "Shuru karein — pehla sawal →", "شروع کریں — پہلا سوال ←", "ابدأ — السؤال الأول ←"])}
                  </button>
                  {door === "hajj" && (
                    <button type="button" onClick={() => props.onSeeMore("hajj", answers)}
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

      {/* ---------- Purpose questions, one per page, country theme ---------- */}
      {phase === "questions" && door && question && (
        <div className="mt-5">
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-sm">
            <div className="flex items-center gap-3.5 px-4 py-4 sm:px-5">
              {gctx.destination !== "any" ? (
                <FlagCircle iso={countryIso(gctx.destination)} fallback={flagEmoji(gctx.destination)} size={48} className="ring-2 ring-[var(--border)]" />
              ) : (
                <span aria-hidden className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[var(--surface2)] text-3xl">🌍</span>
              )}
              <span className="min-w-0">
                <span className="block text-xs font-bold uppercase tracking-wider" style={{ color: cTheme.primary }}>
                  {destRegion ? `${t(destRegion.label)} · ` : ""}{t(ALL_DOORS.find((d) => d.id === door)?.label ?? DOORS[0]!.label)}
                </span>
                <span className="mt-0.5 block text-2xl font-bold leading-tight">{destLabel}</span>
              </span>
            </div>
          </div>
          <h2 className="mt-5 text-[28px] font-bold leading-tight tracking-tight sm:text-[32px]">{t(question.q)}</h2>
          {question.multi && (() => {
            const ticked = parseSelection(answers[question.id]);
            const tickedLabels = ticked
              .map((id) => question.options.find((o) => o.id === id))
              .filter((o): o is Option => !!o)
              .map((o) => t(o.label));
            return (
              <p role="status" className="mt-2 rounded-2xl bg-[var(--surface2)] px-4 py-3 text-base font-bold leading-relaxed">
                {ticked.length
                  ? t([`${ticked.length} selected: ${tickedLabels.join(" + ")}. Tick more, or press Continue below.`,
                       `${ticked.length} select ho gaye: ${tickedLabels.join(" + ")}. Aur tick karein, ya neeche Continue dabayein.`,
                       `${ticked.length} منتخب ہو گئے: ${tickedLabels.join(" + ")}۔ اور ٹک کریں، یا نیچے جاری رکھیں دبائیں۔`,
                       `تم اختيار ${ticked.length}: ${tickedLabels.join(" + ")}. ضع علامة على المزيد، أو اضغط تابع أدناه.`])
                  : t(["Tick one or many, then press Continue. Example: Computer Science + IT + Software Engineering together.",
                       "Ek ya zyada tick karein, phir Continue dabayein. Maslan: Computer Science + IT + Software Engineering ek saath.",
                       "ایک یا زیادہ ٹک کریں، پھر جاری رکھیں دبائیں۔ مثلاً: کمپیوٹر سائنس + آئی ٹی + سافٹ ویئر انجینئرنگ ایک ساتھ۔",
                       "ضع علامة على واحد أو أكثر، ثم اضغط تابع. مثال: علوم الحاسوب + تقنية المعلومات + هندسة البرمجيات معاً."])}
              </p>
            );
          })()}
          <div className={`mt-4 grid gap-3 ${question.options.length > 4 ? "sm:grid-cols-2" : ""}`}>
            {question.options.map((o, idx) => {
              const Icon = o.icon;
              const selected = question.multi
                ? parseSelection(answers[question.id]).includes(o.id)
                : answers[question.id] === o.id;
              const showGroup = !!o.groupLabel
                && (idx === 0 || question.options[idx - 1]?.groupLabel !== o.groupLabel);
              return (
                <div key={o.id} className="contents">
                  {showGroup && (
                    <h3 className="mt-2 text-base font-extrabold uppercase tracking-wide text-[var(--dim)] sm:col-span-2">
                      {t(o.groupLabel!)}
                    </h3>
                  )}
                  <button type="button" onClick={() => chooseAnswer(question, o.id)}
                    aria-label={question.multi
                      ? `${selected ? t(["Untick", "Tick hatayein", "ٹک ہٹائیں", "أزل العلامة"]) : t(["Tick", "Tick karein", "ٹک کریں", "ضع علامة"])}: ${t(o.label)}`
                      : t(o.label)}
                    aria-pressed={selected}
                    className={`door-card flex min-h-[72px] w-full items-center gap-4 rounded-2xl border bg-[var(--surface)] p-4 text-left shadow-sm hover:border-[var(--border-strong)] active:bg-[var(--surface2)] sm:p-5 ${selected ? "border-2" : "border-[var(--border)]"}`}
                    style={selected ? { borderColor: "#15803d", backgroundColor: "rgba(21,128,61,0.10)" } : undefined}>
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl" style={{ backgroundColor: cTheme.soft, color: cTheme.primary }}>
                      <Icon size={30} aria-hidden />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block break-words text-xl font-extrabold leading-tight">{t(o.label)}</span>
                      {o.hint && <span className="mt-0.5 block text-base leading-snug text-[var(--dim)]">{t(o.hint)}</span>}
                    </span>
                    {question.multi ? (
                      <span aria-hidden className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border-2 text-lg font-bold ${selected ? "border-[#15803d] bg-[#15803d] text-white" : "border-[var(--border-strong)] bg-[var(--surface)] text-transparent"}`}>✓</span>
                    ) : selected ? (
                      <span aria-hidden className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#15803d] text-base font-bold text-white">✓</span>
                    ) : (
                      <span aria-hidden className="shrink-0 text-xl font-semibold text-[var(--dim)]">→</span>
                    )}
                  </button>
                </div>
              );
            })}
          </div>
          {question.multi && (() => {
            const ticked = parseSelection(answers[question.id]);
            return (
              <div className="sticky bottom-safe-offset-3 z-10 mt-4">
                <button type="button" disabled={!ticked.length} onClick={() => continueMulti(question)}
                  aria-label={ticked.length
                    ? t([`Continue with ${ticked.length} selected`, `${ticked.length} select ke saath Continue karein`, `${ticked.length} منتخب کے ساتھ جاری رکھیں`, `تابع مع ${ticked.length} مختار`])
                    : t(["Tick at least one to continue", "Continue ke liye kam az kam ek tick karein", "جاری رکھنے کے لیے کم از کم ایک ٹک کریں", "ضع علامة على واحد على الأقل للمتابعة"])}
                  className="flex min-h-[64px] w-full items-center justify-center gap-2 rounded-2xl px-5 py-4 text-lg font-extrabold text-white shadow-md disabled:cursor-not-allowed disabled:opacity-45"
                  style={{ backgroundColor: "#1d4ed8" }}>
                  {ticked.length
                    ? t([`Continue with ${ticked.length} selected →`, `${ticked.length} select ke saath Continue →`, `${ticked.length} منتخب کے ساتھ جاری رکھیں ←`, `تابع مع ${ticked.length} مختار ←`])
                    : t(["Tick at least one to continue", "Continue ke liye kam az kam ek tick karein", "جاری رکھنے کے لیے کم از کم ایک ٹک کریں", "ضع علامة على واحد على الأقل للمتابعة"])}
                </button>
              </div>
            );
          })()}
        </div>
      )}
    </section>
  );
}
