import { useMemo, useState } from "react";
import {
  ArrowRight, Briefcase, ExternalLink, HeartPulse, Landmark, ListChecks,
  Plane, Search, ShieldAlert, Users, type LucideIcon,
} from "lucide-react";
import { pick, type Lang, type Quad } from "./i18n";
import { GUIDES } from "./visa-data";
import { DeadlineFeeBox, categoryDeadlineFee } from "./deadline-fee";
import { StepByStepLinks, singleLinkStepLinks } from "./step-links";
import { CHINA_APPLY, ProcessSteps, scopeTextToDestination } from "./process-steps";
import {
  categoryEligibility, eligibilityBadge, eligibilityBadgeClass, eligibilityBanner,
  eligibilityHidesRoute, loadEligibilityAnswers, showAllEligibilityBanner,
  type EligibilityState,
} from "./eligibility";
import { browseScopeDestination, loadGlobalContext, type GlobalContext } from "./global-flow";
import { FactRow, StructuredText } from "./structured-text";

/* New visa categories (owner order 22 Dec 2026): Business, Family/Spouse,
   Medical and Transit join Study / Job / Visit behind "More visa types"
   so the first screen stays simple. Hajj & Umrah stays its own separate
   section. Guidance only: official links, checked dates, no agent, no
   fee/document collection, no guarantee or success percentage — ever.
   Facts below were checked on official government pages on
   22 Dec 2026 (see DATA-PLAN.md for every source URL). */

export type CategoryDoor = "business" | "family" | "medical" | "transit";

export interface CatOption { id: string; icon: LucideIcon; label: Quad; hint?: Quad }
export interface CatQuestion { id: string; q: Quad; help: Quad; options: CatOption[] }

export const CATEGORY_META: Record<CategoryDoor, {
  icon: LucideIcon; label: Quad; hint: Quad;
  theme: { primary: string; accent: string; soft: string };
  warning: Quad;
}> = {
  business: {
    icon: Briefcase,
    label: ["Business", "Business / Karobar", "کاروبار", "الأعمال"],
    hint: ["Meeting, conference, trade fair, investment", "Meeting, conference, trade fair, investment", "میٹنگ، کانفرنس، تجارتی میلہ، سرمایہ کاری", "اجتماع، مؤتمر، معرض تجاري، استثمار"],
    theme: { primary: "#5b3a8a", accent: "#d9b45c", soft: "#efeaf7" },
    warning: ["A business visit is NOT a work visa. You may attend meetings and sign deals, but you cannot take a local job or do paid work for a local company unless that country gives you a work permit.",
      "Business visit work visa NAHI hai. Meeting aur deal sign kar sakte hain, lekin local job ya local company ka paid kaam nahi kar sakte jab tak woh mulk work permit na de.",
      "کاروباری وزٹ ورک ویزا نہیں ہے۔ میٹنگ اور معاہدہ کر سکتے ہیں، لیکن مقامی نوکری یا مقامی کمپنی کا معاوضہ والا کام نہیں کر سکتے جب تک وہ ملک ورک پرمٹ نہ دے۔",
      "زيارة الأعمال ليست تأشيرة عمل. يمكنك حضور الاجتماعات وتوقيع الصفقات، لكن لا يمكنك أخذ وظيفة محلية أو عمل مدفوع لشركة محلية ما لم تمنحك تلك الدولة تصريح عمل."],
  },
  family: {
    icon: Users,
    label: ["Family / Spouse", "Family / Spouse", "خاندان / شریک حیات", "العائلة / الزوج"],
    hint: ["Visit family or live together", "Family se milna ya saath rehna", "خاندان سے ملنا یا ساتھ رہنا", "زيارة العائلة أو العيش معاً"],
    theme: { primary: "#8a2d4d", accent: "#d9b45c", soft: "#f7eaf0" },
    warning: ["A short family VISIT and living together LONG-TERM are two different visas. Long-term family/spouse routes usually need sponsor status, relationship proof, income and language rules — always confirm on the official site. Nobody can guarantee a family visa.",
      "Short family VISIT aur LONG-TERM saath rehna do alag visas hain. Long-term family/spouse routes mein aam tor par sponsor status, rishta saboot, income aur language rules hotay hain — hamesha official site par confirm karein. Family visa ki guarantee koi nahi de sakta.",
      "مختصر خاندانی وزٹ اور طویل مدتی ساتھ رہنا دو الگ ویزے ہیں۔ طویل مدتی خاندان/شریک حیات راستوں میں عام طور پر اسپانسر حیثیت، رشتہ ثبوت، آمدنی اور زبان قواعد ہوتے ہیں — ہمیشہ سرکاری سائٹ پر تصدیق کریں۔ خاندانی ویزا کی ضمانت کوئی نہیں دے سکتا۔",
      "زيارة العائلة القصيرة والعيش معاً طويلاً تأشيرتان مختلفتان. مسارات العائلة/الزوج طويلة الأمد تحتاج عادة وضع الكفيل وإثبات العلاقة والدخل واللغة — أكّد دائماً في الموقع الرسمي. لا أحد يضمن تأشيرة عائلية."],
  },
  medical: {
    icon: HeartPulse,
    label: ["Medical", "Medical / Ilaaj", "طبی / علاج", "العلاج الطبي"],
    hint: ["Treatment abroad + companion", "Bahir ilaaj + saath janay wala", "باہر علاج + ساتھ جانے والا", "علاج في الخارج + مرافق"],
    theme: { primary: "#0e6b7a", accent: "#d9b45c", soft: "#e6f3f5" },
    warning: ["A medical visa needs a real hospital letter/appointment and proof you can pay for treatment. In a true emergency do not wait for a visa guide — contact the hospital and your nearest embassy/consulate through official channels at once. No one can guarantee a medical visa or faster decision.",
      "Medical visa ke liye asli hospital letter/appointment aur ilaaj ke paisay ka saboot chahiye. Asli emergency mein visa guide ka intezar na karein — hospital aur qareebi embassy/consulate se official channel par foran rabta karein. Medical visa ya jaldi faislay ki guarantee koi nahi de sakta.",
      "طبی ویزا کے لیے اصل اسپتال خط/اپائنٹمنٹ اور علاج کے پیسے کا ثبوت چاہیے۔ اصل ایمرجنسی میں ویزا گائیڈ کا انتظار نہ کریں — اسپتال اور قریبی سفارت خانے سے سرکاری چینل پر فوراً رابطہ کریں۔ طبی ویزا یا جلدی فیصلے کی ضمانت کوئی نہیں دے سکتا۔",
      "تأشيرة العلاج تحتاج خطاب/موعد مستشفى حقيقياً وإثبات قدرتك على دفع العلاج. في الطوارئ الحقيقية لا تنتظر دليل تأشيرة — اتصل بالمستشفى وأقرب سفارة عبر القنوات الرسمية فوراً. لا أحد يضمن تأشيرة طبية أو قراراً أسرع."],
  },
  transit: {
    icon: Plane,
    label: ["Transit", "Transit / Guzarna", "ٹرانزٹ / گزرنا", "العبور / الترانزيت"],
    hint: ["Pass through another country", "Doosray mulk se guzarna", "دوسرے ملک سے گزرنا", "المرور عبر بلد آخر"],
    theme: { primary: "#7a4a0e", accent: "#d9b45c", soft: "#f7f0e6" },
    warning: ["Transit rules depend on your passport, the transit country, whether you leave the airport transit area, and your onward ticket/visa. Staying longer than the transit limit usually needs a visitor visa instead. Always confirm with the transit country's official site AND your airline before you fly.",
      "Transit rules aap ke passport, transit mulk, airport transit area se bahir janay, aur onward ticket/visa par depend karte hain. Transit limit se zyada rukna ho to aam tor par visitor visa chahiye. Udaan se pehle transit mulk ki official site AUR apni airline dono se confirm karein.",
      "ٹرانزٹ قواعد آپ کے پاسپورٹ، ٹرانزٹ ملک، ایئرپورٹ ٹرانزٹ ایریا سے باہر جانے، اور آگے کے ٹکٹ/ویزا پر منحصر ہیں۔ ٹرانزٹ حد سے زیادہ رکنا ہو تو عام طور پر وزٹر ویزا چاہیے۔ پرواز سے پہلے ٹرانزٹ ملک کی سرکاری سائٹ اور اپنی ایئرلائن دونوں سے تصدیق کریں۔",
      "تعتمد قواعد العبور على جوازك وبلد العبور وما إذا كنت تغادر منطقة العبور وتذكرتك/تأشيرتك التالية. البقاء أطول من حد العبور يحتاج عادة تأشيرة زائر. أكّد دائماً مع الموقع الرسمي لبلد العبور وشركة طيرانك قبل السفر."],
  },
};

export const CATEGORY_DOORS: CategoryDoor[] = ["business", "family", "medical", "transit"];

export const CATEGORY_QUESTIONS: Record<CategoryDoor, CatQuestion[]> = {
  business: [
    { id: "purpose",
      q: ["What is the business purpose?", "Business ka maqsad kya hai?", "کاروبار کا مقصد کیا ہے؟", "ما غرض العمل؟"],
      help: ["Meeting/conference, trade fair, negotiating a contract, or exploring investment are business-visit activities in most countries. Taking a local job is work, not business visit.",
        "Meeting/conference, trade fair, contract negotiate karna, ya investment dekhna zyada tar mulkon mein business-visit activities hain. Local job lena kaam hai, business visit nahi.",
        "میٹنگ/کانفرنس، تجارتی میلہ، معاہدہ مذاکرات، یا سرمایہ کاری دیکھنا زیادہ تر ممالک میں کاروباری وزٹ سرگرمیاں ہیں۔ مقامی نوکری لینا کام ہے، کاروباری وزٹ نہیں۔",
        "الاجتماع/المؤتمر والمعرض التجاري والتفاوض على عقد واستكشاف الاستثمار أنشطة زيارة أعمال في معظم الدول. أخذ وظيفة محلية عمل، ليس زيارة أعمال."],
      options: [
        { id: "meeting", icon: Users, label: ["Meeting / conference", "Meeting / conference", "میٹنگ / کانفرنس", "اجتماع / مؤتمر"] },
        { id: "trade-fair", icon: Briefcase, label: ["Trade fair / exhibition", "Trade fair / exhibition", "تجارتی میلہ / نمائش", "معرض تجاري"] },
        { id: "contract", icon: ListChecks, label: ["Negotiate / sign a contract", "Contract negotiate / sign karna", "معاہدہ مذاکرات / دستخط", "التفاوض / توقيع عقد"] },
        { id: "invest", icon: Landmark, label: ["Explore investment / start a business", "Investment dekhna / business shuru karna", "سرمایہ کاری دیکھنا / کاروبار شروع کرنا", "استكشاف استثمار / بدء عمل"] },
      ] },
    { id: "invitation",
      q: ["Do you have a host-company invitation?", "Host company ka invitation hai?", "میزبان کمپنی کا دعوت نامہ ہے؟", "هل لديك دعوة من شركة مضيفة؟"],
      help: ["An official invitation on company letterhead — purpose, dates, host name and address, who pays — is the strongest business-visit document. Without it, prepare your own company papers and event registration.",
        "Company letterhead par official invitation — maqsad, dates, host naam aur address, kon pay karega — business visit ka sab se mazboot document hai. Us ke baghair apni company papers aur event registration tayyar karein.",
        "کمپنی لیٹر ہیڈ پر سرکاری دعوت — مقصد، تاریخیں، میزبان نام اور پتہ، کون ادا کرے گا — کاروباری وزٹ کی سب سے مضبوط دستاویز ہے۔ اس کے بغیر اپنی کمپنی کاغذات اور ایونٹ رجسٹریشن تیار کریں۔",
        "دعوة رسمية على ورق الشركة — الغرض والتواريخ واسم المضيف وعنوانه ومن يدفع — أقوى مستند لزيارة الأعمال. بدونها جهّز أوراق شركتك وتسجيل الفعالية."],
      options: [
        { id: "yes", icon: ListChecks, label: ["Yes — invitation ready", "Haan — invitation tayyar hai", "ہاں — دعوت تیار ہے", "نعم — الدعوة جاهزة"] },
        { id: "not-yet", icon: Search, label: ["Not yet — will get one", "Abhi nahi — le loonga", "ابھی نہیں — لے لوں گا", "ليس بعد — سأحصل على واحدة"] },
        { id: "no-host", icon: Briefcase, label: ["No host company", "Koi host company nahi", "کوئی میزبان کمپنی نہیں", "لا توجد شركة مضيفة"] },
      ] },
    { id: "duration",
      q: ["How long / how often?", "Kitni dair / kitni baar?", "کتنی دیر / کتنی بار؟", "كم المدة / كم مرة؟"],
      help: ["Short trips fit a business-visitor visa. Long or very frequent stays may need a different route — the official site decides.",
        "Choti trips business-visitor visa mein fit hoti hain. Lambi ya bohat zyada baar stays ke liye doosra route ho sakta hai — official site faisla karti hai.",
        "مختصر سفر کاروباری وزٹر ویزا میں فٹ ہوتے ہیں۔ لمبے یا بہت بار قیام کے لیے دوسرا راستہ ہو سکتا ہے — سرکاری سائٹ فیصلہ کرتی ہے۔",
        "الرحلات القصيرة تناسب تأشيرة زائر الأعمال. الإقامات الطويلة أو المتكررة جداً قد تحتاج مساراً آخر — الموقع الرسمي يقرر."],
      options: [
        { id: "few-days", icon: Plane, label: ["A few days", "Kuch din", "کچھ دن", "بضعة أيام"] },
        { id: "1-3-months", icon: Plane, label: ["1–3 months", "1–3 mahinay", "1–3 مہینے", "1–3 أشهر"] },
        { id: "frequent", icon: Plane, label: ["Frequent travel", "Baar baar safar", "بار بار سفر", "سفر متكرر"] },
      ] },
  ],
  family: [
    { id: "relation",
      q: ["Who are you joining or visiting?", "Kis ke paas ja rahe hain?", "کس کے پاس جا رہے ہیں؟", "من ستنضم إليه أو تزوره؟"],
      help: ["Relationship proof is the heart of a family application: marriage certificate for a spouse, birth certificates for children/parents, and honest evidence of a real relationship.",
        "Rishta saboot family application ka dil hai: spouse ke liye marriage certificate, bachon/walidain ke liye birth certificates, aur asli rishtay ka sachha saboot.",
        "رشتہ ثبوت خاندانی درخواست کا دل ہے: شریک حیات کے لیے شادی سرٹیفکیٹ، بچوں/والدین کے لیے پیدائش سرٹیفکیٹس، اور اصل رشتے کا سچا ثبوت۔",
        "إثبات العلاقة قلب طلب العائلة: شهادة زواج للزوج، وشهادات ميلاد للأطفال/الوالدين، ودليل صادق على علاقة حقيقية."],
      options: [
        { id: "spouse", icon: Users, label: ["Spouse / partner", "Spouse / partner", "شریک حیات / ساتھی", "الزوج / الشريك"] },
        { id: "parent", icon: Users, label: ["Parent", "Walid / walida", "والد / والدہ", "الوالد / الوالدة"] },
        { id: "child", icon: Users, label: ["Child", "Bacha / bachi", "بچہ / بچی", "الطفل"] },
        { id: "relative", icon: Users, label: ["Other relative / friend", "Doosra rishtedar / dost", "دوسرا رشتہ دار / دوست", "قريب آخر / صديق"] },
      ] },
    { id: "goal",
      q: ["What is your goal?", "Aap ka maqsad kya hai?", "آپ کا مقصد کیا ہے؟", "ما هدفك؟"],
      help: ["Short visit = visitor visa. Living together long-term = family/spouse settlement route with sponsor, income and language rules. Parents' long stay has its own route only where your destination country offers one — the Guide shows only your selected country's route.",
        "Short visit = visitor visa. Long-term saath rehna = family/spouse settlement route jis mein sponsor, income aur language rules hotay hain. Walidain ki lambi stay ka alag route sirf tab hota hai jab aap ka destination mulk woh route deta ho — Guide sirf select kiye mulk ka route dikhata hai.",
        "مختصر وزٹ = وزٹر ویزا۔ طویل مدتی ساتھ رہنا = خاندان/شریک حیات سیٹلمنٹ راستہ جس میں اسپانسر، آمدنی اور زبان قواعد ہوتے ہیں۔ والدین کی لمبی قیام کا الگ راستہ صرف تب ہوتا ہے جب آپ کا منزل ملک وہ راستہ دیتا ہو — گائیڈ صرف منتخب ملک کا راستہ دکھاتا ہے۔",
        "الزيارة القصيرة = تأشيرة زائر. العيش معاً طويلاً = مسار استقرار عائلة/زوج بقواعد كفيل ودخل ولغة. لإقامة الوالدين الطويلة مسار خاص فقط حيث تمنحه دولة وجهتك — يعرض الدليل مسار بلدك المختار فقط."],
      options: [
        { id: "visit", icon: Plane, label: ["Short visit only", "Sirf short visit", "صرف مختصر وزٹ", "زيارة قصيرة فقط"] },
        { id: "live", icon: Users, label: ["Live together long-term", "Long-term saath rehna", "طویل مدتی ساتھ رہنا", "العيش معاً طويلاً"] },
        { id: "parents-long", icon: Users, label: ["Parents' long stay", "Walidain ki lambi stay", "والدین کی لمبی قیام", "إقامة طويلة للوالدين"] },
      ] },
    { id: "sponsor",
      q: ["What is your family member's status there?", "Wahan family member ka status kya hai?", "وہاں خاندان کے فرد کی حیثیت کیا ہے؟", "ما وضع فرد عائلتك هناك؟"],
      help: ["Citizen/permanent-resident sponsors use family routes. If your family member is there on a work or student visa, you usually need a dependant route instead — not a family settlement visa.",
        "Citizen/permanent-resident sponsors family routes use karte hain. Agar family member wahan work ya student visa par hai to aam tor par dependant route chahiye — family settlement visa nahi.",
        "شہری/مستقل رہائشی اسپانسر خاندانی راستے استعمال کرتے ہیں۔ اگر خاندان کا فرد وہاں ورک یا اسٹوڈنٹ ویزا پر ہے تو عام طور پر ڈیپنڈنٹ راستہ چاہیے — خاندانی سیٹلمنٹ ویزا نہیں۔",
        "الكفلاء المواطنون/المقيمون الدائمون يستخدمون مسارات العائلة. إن كان فرد عائلتك هناك بتأشيرة عمل أو دراسة فتحتاج عادة مسار مرافق — لا تأشيرة استقرار عائلي."],
      options: [
        { id: "citizen-pr", icon: Landmark, label: ["Citizen / permanent resident", "Citizen / permanent resident", "شہری / مستقل رہائشی", "مواطن / مقيم دائم"] },
        { id: "work-study", icon: Briefcase, label: ["On a work / student visa", "Work / student visa par hai", "ورک / اسٹوڈنٹ ویزا پر ہے", "بتأشيرة عمل / دراسة"] },
        { id: "not-sure", icon: Search, label: ["Not sure", "Pata nahi", "پتا نہیں", "غير متأكد"] },
      ] },
  ],
  medical: [
    { id: "who",
      q: ["Who is travelling?", "Kon safar kar raha hai?", "کون سفر کر رہا ہے؟", "من يسافر؟"],
      help: ["The patient needs the hospital letter. A companion/attendant usually gets a linked visa — your destination country sets how many attendants are allowed — the Guide shows only your selected country's rule.",
        "Mareez ko hospital letter chahiye. Saath janay walay ko aam tor par linked visa milta hai — aap ka destination mulk tay karta hai kitne attendant allowed hain — Guide sirf select kiye mulk ka rule dikhata hai.",
        "مریض کو اسپتال خط چاہیے۔ ساتھ جانے والے کو عام طور پر منسلک ویزا ملتا ہے — آپ کا منزل ملک طے کرتا ہے کتنے اٹینڈنٹ جائز ہیں — گائیڈ صرف منتخب ملک کا قاعدہ دکھاتا ہے۔",
        "المريض يحتاج خطاب المستشفى. المرافق يحصل عادة على تأشيرة مرتبطة — دولة وجهتك تحدد عدد المرافقين المسموح — يعرض الدليل قاعدة بلدك المختار فقط."],
      options: [
        { id: "patient", icon: HeartPulse, label: ["Patient only", "Sirf mareez", "صرف مریض", "المريض فقط"] },
        { id: "companion", icon: Users, label: ["Companion / attendant", "Saath janay wala", "ساتھ جانے والا", "المرافق"] },
        { id: "both", icon: Users, label: ["Patient + companion", "Mareez + saath wala", "مریض + ساتھ والا", "المريض + المرافق"] },
      ] },
    { id: "hospital",
      q: ["Do you have hospital confirmation?", "Hospital ki confirmation hai?", "اسپتال کی تصدیق ہے؟", "هل لديك تأكيد من المستشفى؟"],
      help: ["The hospital letter should name the patient, the treatment, that the hospital accepts the patient, and the estimated cost. Without it, most medical visas cannot be decided.",
        "Hospital letter mein mareez ka naam, ilaaj, hospital ki acceptance, aur estimated cost hona chahiye. Us ke baghair zyada tar medical visas ka faisla nahi ho sakta.",
        "اسپتال خط میں مریض کا نام، علاج، اسپتال کی قبولیت، اور تخمینہ لاگت ہونا چاہیے۔ اس کے بغیر زیادہ تر طبی ویزوں کا فیصلہ نہیں ہو سکتا۔",
        "يجب أن يذكر خطاب المستشفى اسم المريض والعلاج وقبول المستشفى والتكلفة التقديرية. بدونه لا يمكن البت في معظم التأشيرات الطبية."],
      options: [
        { id: "ready", icon: ListChecks, label: ["Hospital letter / appointment ready", "Hospital letter / appointment tayyar hai", "اسپتال خط / اپائنٹمنٹ تیار ہے", "خطاب / موعد المستشفى جاهز"] },
        { id: "searching", icon: Search, label: ["Still searching for a hospital", "Abhi hospital dhoondh raha hoon", "ابھی اسپتال ڈھونڈ رہا ہوں", "ما زلت أبحث عن مستشفى"] },
        { id: "urgent", icon: HeartPulse, label: ["Urgent / emergency", "Urgent / emergency hai", "ارجنٹ / ایمرجنسی ہے", "عاجل / طارئ"] },
      ] },
    { id: "payer",
      q: ["Who pays for the treatment?", "Ilaaj ke paisay kon dega?", "علاج کے پیسے کون دے گا؟", "من يدفع للعلاج؟"],
      help: ["You must prove the money for treatment, stay and return travel. Insurance or a government/sponsor letter must be real and verifiable — never buy fake papers.",
        "Ilaaj, stay aur wapsi safar ke paisay ka saboot lazmi hai. Insurance ya government/sponsor letter asli aur verifiable hona chahiye — jaali papers kabhi na khareedein.",
        "علاج، قیام اور واپسی سفر کے پیسے کا ثبوت لازم ہے۔ انشورنس یا حکومت/اسپانسر خط اصل اور قابل تصدیق ہونا چاہیے — جعلی کاغذات کبھی نہ خریدیں۔",
        "يجب إثبات مال العلاج والإقامة وسفر العودة. التأمين أو خطاب الحكومة/الكفيل يجب أن يكون حقيقياً وقابلاً للتحقق — لا تشترِ أوراقاً مزورة أبداً."],
      options: [
        { id: "self", icon: Users, label: ["Myself / my family", "Main / meri family", "میں / میرا خاندان", "أنا / عائلتي"] },
        { id: "insurance", icon: ShieldAlert, label: ["Insurance", "Insurance", "انشورنس", "التأمين"] },
        { id: "sponsor", icon: Landmark, label: ["Government / sponsor", "Government / sponsor", "حکومت / اسپانسر", "الحكومة / الكفيل"] },
      ] },
  ],
  transit: [
    { id: "type",
      q: ["What kind of transit is it?", "Transit kis qisam ka hai?", "ٹرانزٹ کس قسم کا ہے؟", "ما نوع العبور؟"],
      help: ["Staying inside the airport international transit area is airside transit. Leaving the airport, collecting baggage landside, changing airports, or travelling through the country by land usually needs a stronger visa.",
        "Airport international transit area ke andar rehna airside transit hai. Airport se bahir jana, baggage landside lena, airport change karna, ya mulk se land se guzarna aam tor par mazboot visa mangta hai.",
        "ایئرپورٹ بین الاقوامی ٹرانزٹ ایریا کے اندر رہنا ایئر سائیڈ ٹرانزٹ ہے۔ ایئرپورٹ سے باہر جانا، سامان لینڈ سائیڈ لینا، ایئرپورٹ بدلنا، یا ملک سے زمینی گزرنا عام طور پر مضبوط ویزا مانگتا ہے۔",
        "البقاء داخل منطقة العبور الدولية في المطار عبور جوي. مغادرة المطار أو استلام الأمتعة أو تغيير المطار أو المرور براً يحتاج عادة تأشيرة أقوى."],
      options: [
        { id: "airside", icon: Plane, label: ["Change plane, stay in transit area", "Plane change, transit area mein rehna", "جہاز بدلنا، ٹرانزٹ ایریا میں رہنا", "تغيير الطائرة، البقاء في منطقة العبور"] },
        { id: "leave-airport", icon: Plane, label: ["Leave airport / change airport", "Airport se bahir / airport change", "ایئرپورٹ سے باہر / ایئرپورٹ بدلنا", "مغادرة المطار / تغيير المطار"] },
        { id: "land", icon: Plane, label: ["Pass through by land", "Land se guzarna", "زمین سے گزرنا", "المرور براً"] },
      ] },
    { id: "layover",
      q: ["How long is the stop?", "Stop kitni dair ka hai?", "اسٹاپ کتنی دیر کا ہے؟", "كم مدة التوقف؟"],
      help: ["Many transit visas allow under 48 hours only — your selected transit country's official rule decides. Longer stops usually need a visitor visa.",
        "Bohat se transit visas sirf 48 ghantay se kam allow karte hain — select kiye transit mulk ka official rule faisla karta hai. Lambay stops ke liye aam tor par visitor visa chahiye.",
        "بہت سے ٹرانزٹ ویزے صرف 48 گھنٹے سے کم کی اجازت دیتے ہیں — منتخب ٹرانزٹ ملک کا سرکاری قاعدہ فیصلہ کرتا ہے۔ لمبے اسٹاپس کے لیے عام طور پر وزٹر ویزا چاہیے۔",
        "كثير من تأشيرات العبور تسمح بأقل من 48 ساعة فقط — قاعدة بلد عبورك المختار الرسمية تقرر. التوقفات الأطول تحتاج عادة تأشيرة زائر."],
      options: [
        { id: "under-24", icon: Plane, label: ["Under 24 hours", "24 ghantay se kam", "24 گھنٹے سے کم", "أقل من 24 ساعة"] },
        { id: "24-48", icon: Plane, label: ["24–48 hours", "24–48 ghantay", "24–48 گھنٹے", "24–48 ساعة"] },
        { id: "over-48", icon: Plane, label: ["Over 48 hours", "48 ghantay se zyada", "48 گھنٹے سے زیادہ", "أكثر من 48 ساعة"] },
      ] },
    { id: "onward",
      q: ["Onward ticket and destination visa?", "Onward ticket aur manzil ka visa?", "آگے کا ٹکٹ اور منزل کا ویزا؟", "تذكرة المتابعة وتأشيرة الوجهة؟"],
      help: ["Transit officers and airlines check that you can really enter your final destination. A confirmed onward ticket and destination visa (where required) are essential.",
        "Transit officers aur airlines check karte hain ke aap asal mein apni aakhri manzil mein enter kar sakte hain. Confirmed onward ticket aur manzil ka visa (jahan lazmi ho) zaroori hai.",
        "ٹرانزٹ افسران اور ایئرلائنز چیک کرتے ہیں کہ آپ اصل میں اپنی آخری منزل میں داخل ہو سکتے ہیں۔ تصدیق شدہ آگے کا ٹکٹ اور منزل کا ویزا (جہاں لازم ہو) ضروری ہے۔",
        "يتحقق ضباط العبور وشركات الطيران أنك تستطيع فعلاً دخول وجهتك النهائية. تذكرة متابعة مؤكدة وتأشيرة وجهة (إن لزمت) ضروريتان."],
      options: [
        { id: "both", icon: ListChecks, label: ["Have both", "Dono hain", "دونوں ہیں", "لديّ كلاهما"] },
        { id: "ticket-only", icon: Plane, label: ["Ticket only", "Sirf ticket hai", "صرف ٹکٹ ہے", "التذكرة فقط"] },
        { id: "neither", icon: Search, label: ["Not yet", "Abhi nahi", "ابھی نہیں", "ليس بعد"] },
      ] },
  ],
};

export const CATEGORY_CHECKLISTS: Record<CategoryDoor, Quad[]> = {
  business: [
    ["Passport (valid 6+ months)", "Passport (6+ mahinay valid)", "پاسپورٹ (6+ مہینے کارآمد)", "جواز سفر (صالح 6+ أشهر)"],
    ["Host-company invitation (purpose, dates, address)", "Host company invitation (maqsad, dates, address)", "میزبان کمپنی دعوت (مقصد، تاریخیں، پتہ)", "دعوة الشركة المضيفة (الغرض، التواريخ، العنوان)"],
    ["Your company papers / employer letter", "Apni company papers / employer letter", "اپنی کمپنی کاغذات / آجر خط", "أوراق شركتك / خطاب صاحب العمل"],
    ["Event / meeting registration, if any", "Event / meeting registration, agar hai", "ایونٹ / میٹنگ رجسٹریشن، اگر ہے", "تسجيل الفعالية / الاجتماع إن وجد"],
    ["Bank statement / funds proof", "Bank statement / funds proof", "بینک اسٹیٹمنٹ / فنڈز ثبوت", "كشف حساب / إثبات أموال"],
    ["Travel plan + return plan", "Travel plan + wapsi plan", "سفری منصوبہ + واپسی منصوبہ", "خطة سفر + خطة عودة"],
    ["Travel insurance, if required", "Travel insurance, agar lazmi ho", "ٹریول انشورنس، اگر لازم ہو", "تأمين سفر إن لزم"],
  ],
  family: [
    ["Passport (valid 6+ months)", "Passport (6+ mahinay valid)", "پاسپورٹ (6+ مہینے کارآمد)", "جواز سفر (صالح 6+ أشهر)"],
    ["Relationship proof (marriage / birth certificates)", "Rishta saboot (marriage / birth certificates)", "رشتہ ثبوت (شادی / پیدائش سرٹیفکیٹس)", "إثبات العلاقة (شهادات زواج / ميلاد)"],
    ["Sponsor status proof (citizen / PR / visa)", "Sponsor status saboot (citizen / PR / visa)", "اسپانسر حیثیت ثبوت (شہری / PR / ویزا)", "إثبات وضع الكفيل (مواطن / إقامة دائمة / تأشيرة)"],
    ["Invitation + host address / accommodation", "Invitation + host address / rehaish", "دعوت + میزبان پتہ / رہائش", "دعوة + عنوان المضيف / السكن"],
    ["Income / funds proof (sponsor and/or you)", "Income / funds saboot (sponsor aur/ya aap)", "آمدنی / فنڈز ثبوت (اسپانسر اور/یا آپ)", "إثبات الدخل / الأموال (الكفيل و/أو أنت)"],
    ["Language test, if the route asks", "Language test, agar route mangay", "زبان ٹیسٹ، اگر راستہ مانگے", "اختبار لغة إن طلب المسار"],
    ["National ID card copy + photos", "National ID card copy + photos", "شناختی کارڈ نقل + تصاویر", "نسخة هوية + صور"],
  ],
  medical: [
    ["Passport (valid 6+ months)", "Passport (6+ mahinay valid)", "پاسپورٹ (6+ مہینے کارآمد)", "جواز سفر (صالح 6+ أشهر)"],
    ["Hospital appointment / acceptance letter + cost estimate", "Hospital appointment / acceptance letter + cost estimate", "اسپتال اپائنٹمنٹ / قبولیت خط + لاگت تخمینہ", "موعد / خطاب قبول المستشفى + تقدير التكلفة"],
    ["Medical records + doctor referral", "Medical records + doctor referral", "طبی ریکارڈز + ڈاکٹر ریفرل", "السجلات الطبية + إحالة الطبيب"],
    ["Funds proof for treatment + stay + return", "Ilaaj + stay + wapsi ke funds saboot", "علاج + قیام + واپسی کے فنڈز ثبوت", "إثبات أموال العلاج + الإقامة + العودة"],
    ["Companion documents, if travelling together", "Saath walay ke documents, agar saath ja rahe hain", "ساتھ والے کی دستاویزات، اگر ساتھ جا رہے ہیں", "مستندات المرافق إن سافر معك"],
    ["Insurance / sponsor letter, if paying that way", "Insurance / sponsor letter, agar us tareeqay se payment hai", "انشورنس / اسپانسر خط، اگر اس طریقے سے ادائیگی ہے", "خطاب التأمين / الكفيل إن كان الدفع هكذا"],
    ["National ID card copy + photos", "National ID card copy + photos", "شناختی کارڈ نقل + تصاویر", "نسخة هوية + صور"],
  ],
  transit: [
    ["Passport (valid for the whole journey)", "Passport (pooray safar ke liye valid)", "پاسپورٹ (پورے سفر کے لیے کارآمد)", "جواز سفر (صالح طوال الرحلة)"],
    ["Confirmed onward ticket", "Confirmed onward ticket", "تصدیق شدہ آگے کا ٹکٹ", "تذكرة متابعة مؤكدة"],
    ["Destination visa, where required", "Manzil ka visa, jahan lazmi ho", "منزل کا ویزا، جہاں لازم ہو", "تأشيرة الوجهة إن لزمت"],
    ["Full itinerary (every flight / border)", "Poora itinerary (har flight / border)", "پورا سفر نامہ (ہر پرواز / سرحد)", "خط سير كامل (كل رحلة / حد)"],
    ["Funds proof for the stop", "Stop ke liye funds saboot", "اسٹاپ کے لیے فنڈز ثبوت", "إثبات أموال للتوقف"],
    ["Hotel booking, if leaving the airport", "Hotel booking, agar airport se bahir jana hai", "ہوٹل بکنگ، اگر ایئرپورٹ سے باہر جانا ہے", "حجز فندق إن غادرت المطار"],
  ],
};

export interface CatResult {
  key: string; title: string; canApply: string; cost: string; lastDate: string;
  deadlineText: string; applicationFee: string;
  documents: string; nextStep: string; process: string[]; why: string[];
  missing: string[]; url: string; source: string; checked: string;
  /* Compare facts where known; absent = "Check official page". */
  country?: string; fundingType?: string; fee?: string; english?: string;
  levelField?: string; deadline?: string | null; deadlineStatus?: string;
  eligibility?: EligibilityState;
}

const CHECKED = "22 Dec 2026";
const SCHENGEN = new Set(["Portugal", "Germany", "Italy", "Spain", "France", "Netherlands",
  "Austria", "Belgium", "Croatia", "Czechia", "Denmark", "Estonia", "Finland", "Greece",
  "Hungary", "Iceland", "Latvia", "Liechtenstein", "Lithuania", "Luxembourg", "Malta",
  "Norway", "Poland", "Slovakia", "Slovenia", "Sweden", "Switzerland"]);
/* Schengen states whose nationals list for airport transit includes
   Pakistan in every Schengen state (Estonian MFA, checked 22 Dec 2026). */
const domainOf = (url: string) => url.replace(/^https?:\/\//, "").replace(/\/$/, "");

function processSteps(t: (q: Quad) => string, first?: string, hasUrl = true): string[] {
  return [
    ...(first ? [first] : []),
    hasUrl
      ? t(["Open the official website below and create your own account there. Never use an agent's account or email.",
       "Neeche official website kholein aur wahan apna account khud banayein. Agent ka account ya email kabhi use na karein.",
       "نیچے سرکاری ویب سائٹ کھولیں اور وہاں اپنا اکاؤنٹ خود بنائیں۔ ایجنٹ کا اکاؤنٹ یا ای میل کبھی استعمال نہ کریں۔",
       "افتح الموقع الرسمي أدناه وأنشئ حسابك بنفسك هناك. لا تستخدم حساب وكيل أو بريده أبداً."])
      : t(["No official link is loaded for this exact option yet, so type the official government / embassy address yourself — never use a link an agent sends you. Create your own account there; never use an agent's account or email.",
       "Is exact option ke liye abhi official link load nahi hai, is liye official government / embassy ka address khud type karein — agent ka bheja link kabhi use na karein. Wahan apna account khud banayein; agent ka account ya email kabhi use na karein.",
       "اس درست آپشن کے لیے ابھی سرکاری لنک لوڈ نہیں ہے، اس لیے سرکاری حکومت / سفارت خانے کا پتہ خود لکھیں — ایجنٹ کا بھیجا لنک کبھی استعمال نہ کریں۔ وہاں اپنا اکاؤنٹ خود بنائیں۔",
       "لا رابط رسمي محمّل لهذا الخيار الدقيق بعد، فاكتب عنوان الحكومة/السفارة الرسمي بنفسك — لا تستخدم رابطاً يرسله وكيل. أنشئ حسابك بنفسك هناك."]),
    t(["On the official page, confirm eligibility, fees and the exact document list for your nationality before paying anything.",
       "Official page par kuch pay karne se pehle apni nationality ke liye eligibility, fees aur exact document list confirm karein.",
       "سرکاری صفحے پر کچھ ادا کرنے سے پہلے اپنی قومیت کے لیے اہلیت، فیس اور درست دستاویز فہرست تصدیق کریں۔",
       "في الصفحة الرسمية، أكّد الأهلية والرسوم وقائمة المستندات الدقيقة لجنسيتك قبل دفع أي شيء."]),
    t(["Prepare every document in the checklist. Attest/apostille and translate only where the official rules ask.",
       "Checklist ka har document tayyar karein. Attestation/apostille aur translation sirf wahan karwayein jahan official rules mangain.",
       "چیک لسٹ کی ہر دستاویز تیار کریں۔ تصدیق/اپوسٹل اور ترجمہ صرف وہاں کروائیں جہاں سرکاری قواعد مانگیں۔",
       "جهّز كل مستند في القائمة. صدّق وترجم فقط حيث تطلب القواعد الرسمية."]),
    t(["Fill the official form yourself, exactly as on your passport. Pay only the official fee inside the official portal — never to a personal account.",
       "Official form khud bharein, bilkul passport jaisa. Sirf official portal ke andar official fees pay karein — personal account par kabhi nahi.",
       "سرکاری فارم خود بھریں، بالکل پاسپورٹ جیسا۔ صرف سرکاری پورٹل کے اندر سرکاری فیس ادا کریں — ذاتی اکاؤنٹ پر کبھی نہیں۔",
       "املأ النموذج الرسمي بنفسك، تماماً كما في جوازك. ادفع الرسوم الرسمية داخل البوابة الرسمية فقط — لا لحساب شخصي أبداً."]),
    t(["Book biometrics / appointment only through the official channel, keep every receipt, and track status only on the official website. Nobody can guarantee a visa — never pay for a guarantee.",
       "Biometrics / appointment sirf official channel se book karein, har receipt mehfooz rakhein, aur status sirf official website par check karein. Visa ki guarantee koi nahi de sakta — guarantee ke paisay kabhi na dein.",
       "بائیو میٹرکس / اپائنٹمنٹ صرف سرکاری چینل سے بک کریں، ہر رسید محفوظ رکھیں، اور اسٹیٹس صرف سرکاری ویب سائٹ پر چیک کریں۔ ویزا کی ضمانت کوئی نہیں دے سکتا — ضمانت کے پیسے کبھی نہ دیں۔",
       "احجز البصمات / الموعد عبر القناة الرسمية فقط، واحتفظ بكل إيصال، وتتبّع الحالة في الموقع الرسمي فقط. لا أحد يضمن تأشيرة — لا تدفع مقابل ضمان أبداً."]),
  ];
}

function answerNotes(door: CategoryDoor, answers: Record<string, string>, t: (q: Quad) => string, nationality: string, dest = ""): { why: string[]; missing: string[] } {
  const why: string[] = [t(CATEGORY_META[door].hint)];
  const missing: string[] = [t(CATEGORY_META[door].warning)];
  if (door === "business") {
    if (answers.invitation === "yes") why.push(t(["You already have a host invitation — the strongest business document.", "Aap ke paas host invitation hai — business ka sab se mazboot document.", "آپ کے پاس میزبان دعوت ہے — کاروبار کی سب سے مضبوط دستاویز۔", "لديك دعوة مضيف — أقوى مستند أعمال."]));
    if (answers.invitation !== "yes") missing.push(t(["Missing: host-company invitation on letterhead (purpose, dates, host address, who pays), or event registration + your own company papers.", "Kami: host company invitation letterhead par (maqsad, dates, host address, kon pay karega), ya event registration + apni company papers.", "کمی: میزبان کمپنی دعوت لیٹر ہیڈ پر (مقصد، تاریخیں، میزبان پتہ، کون ادا کرے گا)، یا ایونٹ رجسٹریشن + اپنی کمپنی کاغذات۔", "الناقص: دعوة الشركة المضيفة على ورقها (الغرض، التواريخ، عنوان المضيف، من يدفع)، أو تسجيل فعالية + أوراق شركتك."]));
    if (answers.purpose === "invest") missing.push(t(["Exploring investment is a visit activity; actually running a business or living there needs the investor/residence route of that country — confirm officially.", "Investment dekhna visit activity hai; asal business chalana ya wahan rehna us mulk ke investor/residence route se hota hai — officially confirm karein.", "سرمایہ کاری دیکھنا وزٹ سرگرمی ہے؛ اصل کاروبار چلانا یا وہاں رہنا اس ملک کے سرمایہ کار/رہائش راستے سے ہوتا ہے — سرکاری تصدیق کریں۔", "استكشاف الاستثمار نشاط زيارة؛ تشغيل عمل أو العيش هناك يحتاج مسار مستثمر/إقامة في تلك الدولة — أكّد رسمياً."]));
  }
  if (door === "family") {
    if (answers.goal === "live" && answers.sponsor === "work-study") missing.push(t(["Important: your family member is on a work/student visa, so a family settlement visa usually does NOT apply — check the dependant route on the official site instead.", "Zaroori: aap ka family member work/student visa par hai, is liye family settlement visa aam tor par apply NAHI hota — official site par dependant route check karein.", "اہم: آپ کا خاندان کا فرد ورک/اسٹوڈنٹ ویزا پر ہے، اس لیے خاندانی سیٹلمنٹ ویزا عام طور پر لاگو نہیں ہوتا — سرکاری سائٹ پر ڈیپنڈنٹ راستہ چیک کریں۔", "مهم: فرد عائلتك بتأشيرة عمل/دراسة، لذا تأشيرة الاستقرار العائلي عادة لا تنطبق — تحقق من مسار المرافق في الموقع الرسمي."]));
    if (answers.goal === "live") missing.push(t(["Long-term routes check sponsor income, relationship proof and often language. Prepare marriage/birth certificates with attestation/translation where officially asked.", "Long-term routes sponsor income, rishta saboot aur aksar language check karte hain. Marriage/birth certificates attestation/translation ke saath tayyar karein jahan officially manga jaye.", "طویل مدتی راستے اسپانسر آمدنی، رشتہ ثبوت اور اکثر زبان چیک کرتے ہیں۔ شادی/پیدائش سرٹیفکیٹس تصدیق/ترجمہ کے ساتھ تیار کریں جہاں سرکاری مانگا جائے۔", "المسارات طويلة الأمد تفحص دخل الكفيل وإثبات العلاقة واللغة غالباً. جهّز شهادات الزواج/الميلاد مع التصديق/الترجمة حيث يُطلب رسمياً."]));
    if (answers.goal === "visit") why.push(t(["A short family visit is a visitor visa — show invitation, host status/address, funds and your return plan.", "Short family visit visitor visa hai — invitation, host status/address, funds aur wapsi plan dikhayein.", "مختصر خاندانی وزٹ وزٹر ویزا ہے — دعوت، میزبان حیثیت/پتہ، فنڈز اور واپسی منصوبہ دکھائیں۔", "زيارة العائلة القصيرة تأشيرة زائر — أظهر الدعوة ووضع/عنوان المضيف والأموال وخطة العودة."]));
  }
  if (door === "medical") {
    if (answers.hospital === "ready") why.push(t(["Hospital letter ready — keep the treatment estimate and acceptance with your file.", "Hospital letter tayyar hai — ilaaj estimate aur acceptance file ke saath rakhein.", "اسپتال خط تیار ہے — علاج تخمینہ اور قبولیت فائل کے ساتھ رکھیں۔", "خطاب المستشفى جاهز — احتفظ بتقدير العلاج والقبول مع ملفك."]));
    if (answers.hospital === "searching") missing.push(t(["Missing: hospital acceptance/appointment letter naming the patient, treatment and estimated cost. Most medical visas cannot be decided without it.", "Kami: hospital acceptance/appointment letter jis mein mareez, ilaaj aur estimated cost ho. Us ke baghair zyada tar medical visas ka faisla nahi ho sakta.", "کمی: اسپتال قبولیت/اپائنٹمنٹ خط جس میں مریض، علاج اور تخمینہ لاگت ہو۔ اس کے بغیر زیادہ تر طبی ویزوں کا فیصلہ نہیں ہو سکتا۔", "الناقص: خطاب قبول/موعد مستشفى يذكر المريض والعلاج والتكلفة التقديرية. بدونه لا يُبت في معظم التأشيرات الطبية."]));
    if (answers.hospital === "urgent") missing.push(t(["Urgent: contact the hospital and your nearest embassy/consulate through official channels now. Do not delay urgent care for paperwork, and never pay anyone promising a faster visa.", "Urgent: hospital aur qareebi embassy/consulate se official channel par abhi rabta karein. Paperwork ke liye urgent ilaaj late na karein, aur jaldi visa ka wada karne walay ko paisay kabhi na dein.", "ارجنٹ: اسپتال اور قریبی سفارت خانے سے سرکاری چینل پر ابھی رابطہ کریں۔ کاغذی کارروائی کے لیے ارجنٹ علاج دیر نہ کریں، اور جلدی ویزا کا وعدہ کرنے والے کو پیسے کبھی نہ دیں۔", "عاجل: اتصل بالمستشفى وأقرب سفارة عبر القنوات الرسمية الآن. لا تؤخر علاجاً عاجلاً للأوراق، ولا تدفع أبداً لمن يعد بتأشيرة أسرع."]));
  }
  if (door === "transit") {
    if (answers.layover === "over-48") missing.push(t(["Over 48 hours usually needs a visitor visa, not a transit visa — check the transit country's official rule for your passport.", "48 ghantay se zyada ke liye aam tor par visitor visa chahiye, transit visa nahi — apne passport ke liye transit mulk ka official rule check karein.", "48 گھنٹے سے زیادہ کے لیے عام طور پر وزٹر ویزا چاہیے، ٹرانزٹ ویزا نہیں — اپنے پاسپورٹ کے لیے ٹرانزٹ ملک کا سرکاری قاعدہ چیک کریں۔", "أكثر من 48 ساعة يحتاج عادة تأشيرة زائر لا عبور — تحقق من قاعدة بلد العبور الرسمية لجوازك."]));
    if (answers.onward !== "both") missing.push(t(["Missing: confirmed onward ticket and destination visa (where required). Airlines can refuse boarding without them.", "Kami: confirmed onward ticket aur manzil ka visa (jahan lazmi ho). Un ke baghair airline boarding rok sakti hai.", "کمی: تصدیق شدہ آگے کا ٹکٹ اور منزل کا ویزا (جہاں لازم ہو)۔ ان کے بغیر ایئرلائن بورڈنگ روک سکتی ہے۔", "الناقص: تذكرة متابعة مؤكدة وتأشيرة وجهة (إن لزمت). قد ترفض شركات الطيران الصعود بدونهما."]));
    if (/pakistan/i.test(nationality) && dest && SCHENGEN.has(dest)) missing.push(t([`Pakistani passport: ${dest} airport transit (Type A) is generally required unless an exemption applies to you. Confirm your exact exemption on the official ${dest} page and with your airline before you fly.`, `Pakistani passport: ${dest} airport transit (Type A) aam tor par lazmi hai jab tak exemption na lage. Apni exact exemption official ${dest} page aur airline se confirm karein.`, `پاکستانی پاسپورٹ: ${dest} ایئرپورٹ ٹرانزٹ (Type A) عام طور پر لازم ہے جب تک چھوٹ نہ لگے۔`, `جواز باكستاني: عبور مطار ${dest} (Type A) مطلوب عموماً ما لم ينطبق إعفاء.`]));
  }
  return { why, missing };
}

interface VerifiedCard { dest: string; title: string; canApply: string; cost: string; lastDate: string; url: string; source: string; checked?: string }

function verifiedCard(door: CategoryDoor, dest: string, answers: Record<string, string>): VerifiedCard | null {
  const guide = GUIDES.find((g) => g.destination === dest);
  const schengen = SCHENGEN.has(dest);
  if (dest === "China") {
    /* Verified 27 Dec 2026 on Chinese government pages: MFA consular
       online application portal + Chinese Embassy visa instructions
       dated 7 Dec 2026 (Q1/Q2/S1/S2, residence permit in 30 days). */
    const chinaSource = "Chinese Ministry of Foreign Affairs consular portal + Chinese Embassy visa instructions dated 7 Dec 2026 (official)";
    if (door === "family") return { dest, title: "China — Family reunion Q1/Q2 · dependant S1/S2",
      canApply: "First check who is in China. Family member is a Chinese citizen or has Chinese permanent residence: Q1 = family reunion, stay over 180 days; Q2 = visiting relatives, stay up to 180 days. Family member is a foreigner working or studying in China: S1 = spouse, parents, sons/daughters under 18 or parents-in-law, stay over 180 days; S2 = family visit, stay up to 180 days. Documents: invitation letter from your family member in China (your details, purpose, dates, where you will live, relationship, who pays, inviter name/phone/address/signature); relationship proof (marriage certificate, birth certificate or notarised kinship certification); inviter proof — Chinese ID copy or foreign passport + Chinese permanent residence permit copy for Q1/Q2, inviter passport + China residence permit copy for S1/S2. After entry on Q1 or S1, apply for a foreigner's residence permit within 30 days at the local public security exit/entry administration where you will live in China.",
      cost: "China visa fee depends on your nationality, entries and processing speed and is shown by the official portal / Chinese embassy or consulate for your country of residence — verify there before paying. Pay only the official fee; never pay an agent for a guaranteed China visa.",
      lastDate: "Apply online first on the official China portal below and upload documents for online review; after approval submit your passport and originals where the portal tells you. Processing time is set by the Chinese embassy/consulate handling your case — check it there and apply early.",
      url: CHINA_APPLY.url, source: chinaSource, checked: "27 Dec 2026" };
    if (door === "business") return { dest, title: "China — Business visa (M)",
      canApply: "M visa is for commercial and trade activities in China. You need documents on the commercial activity from your trade partner in China, or a trade-fair/other invitation letter from the inviting entity or individual in China with your details, visit purpose/dates, relationship and who pays. Paid employment in China needs the Z work route instead.",
      cost: "China visa fee depends on your nationality, entries and processing speed — verify on the official China portal / Chinese embassy or consulate before paying. Pay only the official fee.",
      lastDate: "Apply online first on the official China portal below; after online approval submit your passport and originals where the portal tells you. Apply early.",
      url: CHINA_APPLY.url, source: chinaSource, checked: "27 Dec 2026" };
    if (door === "transit") return { dest, title: "China — Transit visa (G)",
      canApply: "G visa is for transiting through China. You need an onward air/train/ship ticket with confirmed date and seat to your destination country or region. Visa-free transit policies exist for some passports and routes — confirm your exact passport and route on the official China pages before you fly; never assume.",
      cost: "China visa fee depends on your nationality and entries — verify on the official China portal / Chinese embassy or consulate before paying. Pay only the official fee.",
      lastDate: "Apply online first on the official China portal below, well before your flight. The airline can refuse boarding without the right China transit document.",
      url: CHINA_APPLY.url, source: chinaSource, checked: "27 Dec 2026" };
    return { dest, title: "China — Medical treatment (no separate medical category)",
      canApply: "China's official visa category list has no separate medical-treatment category. Do not guess a category: ask the Chinese embassy/consulate for your country of residence which category fits your treatment trip. Prepare the hospital acceptance letter in China with treatment estimate, your medical records and doctor referral, and funds proof for treatment + stay + return before applying.",
      cost: "China visa fee depends on your nationality, entries and processing speed — verify with the Chinese embassy/consulate before paying. Hospital treatment cost must be proved with funds documents; pay the hospital only through its official channel.",
      lastDate: "Confirm the correct category with the Chinese embassy/consulate first, then apply online on the official China portal below. In a true emergency do not wait for paperwork — contact the hospital and your nearest embassy through official channels at once.",
      url: CHINA_APPLY.url, source: chinaSource, checked: "27 Dec 2026" };
  }
  if (dest === "United Kingdom") {
    if (door === "family" && answers.goal !== "visit") return { dest, title: "United Kingdom — Family visa (live with family)",
      canApply: "For living with a family member in the UK for more than 6 months. Partner route generally needs a qualifying sponsor (British/settled status etc.), a recognised relationship, English knowledge and the financial requirement (partner minimum income usually £29,000/year combined, exceptions apply). If your family member is temporarily in the UK on a work/student visa, a dependant route may apply instead.",
      cost: "Outside the UK: £2,064 for partner/parent/child and £2,064 per dependant, plus healthcare surcharge where it applies (GOV.UK stated £2,587.50 per adult for 2 years 6 months). Verify on GOV.UK before paying.",
      lastDate: "Apply online before travel; visitor/short-visa holders usually must leave the UK to apply for a family visa. Decision times are on GOV.UK — check before booking travel.",
      url: "https://www.gov.uk/uk-family-visa", source: "GOV.UK — UK family visa (official)", checked: "23 Dec 2026" };
    if (door === "transit") return { dest, title: "United Kingdom — Transit visa",
      canApply: "Direct Airside Transit visa: changing flights without going through UK border control. Visitor in Transit visa: going through border control and leaving within 48 hours. Longer or frequent transit may need a Standard Visitor visa instead. Whether you need one depends on your nationality — check GOV.UK.",
      cost: "Visitor in Transit visa: £74.50. Verify the Direct Airside Transit fee and your nationality rule on GOV.UK before paying.",
      lastDate: "Decision usually within 3 weeks after your appointment (GOV.UK). Apply in good time before your flight.",
      url: "https://www.gov.uk/transit-visa/print", source: "GOV.UK — Transit visa (official)" };
    return { dest, title: `United Kingdom — Standard Visitor (${door === "business" ? "business" : door === "medical" ? "medical treatment" : "family visit"})`,
      canApply: door === "business"
        ? "Standard Visitor covers permitted business activities when not paid by a UK organisation/client: meetings, conferences, interviews, negotiating/signing deals, trade fairs to promote (not sell), site visits and work-related training if employed overseas. Other paid/unpaid work needs a work visa. Usually up to 6 months."
        : door === "medical"
        ? "Standard Visitor covers private medical treatment: prove your condition, treatment arrangements, ability to pay, and a doctor/consultant letter. NHS treatment is generally only where your own government pays under a reciprocal arrangement, apart from specified exceptions."
        : "Standard Visitor covers tourism and seeing family/friends, usually up to 6 months. It is not a route to live in the UK.",
      cost: "Standard Visitor visa: £135 for up to 6 months. Verify on GOV.UK before paying.",
      lastDate: "Earliest application is usually 3 months before travel. Decision times are on GOV.UK.",
      url: "https://www.gov.uk/standard-visitor/print", source: "GOV.UK — Standard Visitor visa (official)" };
  }
  if (dest === "United States") {
    if (door === "family" && answers.goal !== "visit") return { dest, title: "United States — Family immigration (immigrant visa)",
      canApply: "Living permanently in the US needs an immigrant visa. Sponsor must be an immediate relative aged 21+ who is a US citizen or lawful permanent resident. US citizens can petition for spouse, son/daughter, parent, brother/sister; permanent residents only for spouse and unmarried son/daughter. Spouse route starts with Form I-130 to USCIS, then National Visa Center, fees, Affidavit of Support, documents and consular interview.",
      cost: "Petition, visa and support fees are listed on travel.state.gov/USCIS — verify every fee on the official site before paying. Never pay an agent for a guaranteed immigrant visa.",
      lastDate: "Family Preference categories can have long waits by category and country. Check the official Visa Bulletin on travel.state.gov.",
      url: "https://travel.state.gov/content/travel/en/us-visas/immigrate/family-immigration.html", source: "U.S. Department of State — Family Immigration (official)" };
    const cat = door === "business" ? "B-1 business visitor" : door === "transit" ? "C transit" : "B-2 visitor (medical treatment / family visit)";
    return { dest, title: `United States — ${cat}`,
      canApply: `Official category directory: business visitor = B-1, medical treatment and tourism/family visit = B-2, transiting the United States = C. Apply with Form DS-160 and attend the embassy/consulate interview where required. A visitor/transit visa never allows US employment.`,
      cost: "B1/B2 application fee stated in this system: US$185, non-refundable — verify the current fee for your exact category on travel.state.gov before paying.",
      lastDate: "Interview waiting times vary by embassy/consulate. Apply early through the official channel only.",
      url: "https://travel.state.gov/content/travel/en/us-visas/visa-information-resources/all-visa-categories.html", source: "U.S. Department of State — All Visa Categories (official)" };
  }
  if (dest === "Canada") {
    if (door === "transit") return { dest, title: "Canada — Transit visa",
      canApply: "A fee-exempt temporary resident visa for visa-required nationals not eligible for an eTA who transit through Canada to another country in less than 48 hours. Prove transit between two international flights (or a stopping international flight), a valid destination visa where required, and that the purpose is solely transit. Issued single-entry or two-entry.",
      cost: "Transit visa processing is fee-exempt; biometrics are required but fee-exempt. Verify on canada.ca.",
      lastDate: "Apply before travel through IRCC; processing times are on canada.ca.",
      url: "https://www.canada.ca/en/immigration-refugees-citizenship/corporate/publications-manuals/operational-bulletins-manuals/temporary-residents/foreign-workers/unique-situations/transit-visa.html", source: "IRCC / canada.ca — Transit visa (official)" };
    if (door === "family" && answers.goal !== "visit") return { dest, title: "Canada — Family class / Super Visa",
      canApply: "Family class covers spouse/common-law/conjugal partner, dependent child, parent, grandparent and specified other relatives. Sponsor is generally a Canadian citizen/permanent resident aged 18+ who signs a support undertaking. Parents/grandparents may use the Super Visa (multiple-entry up to 10 years, stays up to 5 years per entry; host income/support declaration, private medical insurance and medical exam required). Parents/Grandparents permanent-residence intake is limited/periodic — never assume it is open.",
      cost: "Sponsorship, processing, biometrics and insurance costs are on canada.ca — verify before paying. Visitor visa alone is CAD 100 + biometrics CAD 85 where they apply.",
      lastDate: "Check intake status and processing times on canada.ca before making plans.",
      url: "https://www.canada.ca/en/immigration-refugees-citizenship/corporate/publications-manuals/operational-bulletins-manuals/permanent-residence/non-economic-classes/family-class-persons.html", source: "IRCC / canada.ca — Family class (official)", checked: "23 Dec 2026" };
    return { dest, title: `Canada — Visitor visa (${door === "business" ? "business visit" : door === "medical" ? "medical visit" : "family visit"})`,
      canApply: "Visitor visa does not allow work in Canada. Business meetings, family visits and medical visits use the visitor route with purpose proof (invitation, hospital letter, funds, return plan). Study/work need their own routes.",
      cost: "Visitor visa processing CAD 100 per person (family maximum CAD 500 where eligible); biometrics CAD 85 per person (family maximum CAD 170 where eligible). Verify on canada.ca.",
      lastDate: "Apply through the IRCC portal; processing times are on canada.ca. Apply early.",
      url: guide?.links[0]?.url ?? "https://www.canada.ca/en/immigration-refugees-citizenship/services/application/application-forms-guides.html",
      source: "IRCC / canada.ca (official)" };
  }
  /* Family long-term (live together / parents' long stay) is a residence
     route — never the short-stay visitor/Type C card below. Checked on
     official pages 23 Dec 2026 (see DATA-PLAN.md). */
  if (door === "family" && (answers.goal === "live" || answers.goal === "parents-long")) {
    if (dest === "Germany") return { dest, title: "Germany — Family reunification (long-term residence route)",
      canApply: "Living together long-term in Germany is family reunification, not a short-stay Schengen (Type C) visit. A spouse/registered partner or minor child joins a person who holds a German residence permit, settlement permit or EU Blue Card; the joining spouse must be at least 18, with adequate health insurance and resources to care for the family (language rules depend on the sponsor's status — confirm officially). Apply for the family-reunification entry visa online via the Federal Foreign Office Consular Services Portal or at the German embassy for your residence, then register your address in Germany and apply for the residence permit at the local foreigners authority before the entry visa expires. Parents/parents-in-law may join only in limited cases (for example a sponsor whose work residence permit was first issued after 1 March 2024) — confirm with the German embassy/foreigners authority. If your family member is only on a student/short work visa, a dependant route may apply instead.",
      cost: "Family-reunification visa fee €75 (official Make it in Germany overview, Jan 2026); residence permit fees in Germany may add up to €100. Verify the exact fee with your German embassy before paying — pay only through the official channel.",
      lastDate: "Processing may take some time and appointment waiting times vary by German mission — apply well in advance and check the current time with your German embassy. No fixed decision time is promised.",
      url: "https://www.make-it-in-germany.com/en/visa-recognition/family-reunification/spouses-joining-non-eu-citizens/print",
      source: "Make it in Germany (official German government portal) — Spouses joining non-EU citizens / family reunification", checked: "23 Dec 2026" };
    if (schengen) return { dest, title: `${dest} — Family reunification (long-term residence route)`,
      canApply: `Living together long-term in ${dest} is family reunification / a family residence permit — NOT a short-stay Schengen (Type C) visitor visa, which only covers visits up to 90 days. Under EU family-reunification rules, a sponsor who is legally resident with a residence permit of at least one year and reasonable prospects of staying permanently may be joined by their spouse and minor children; dependent parents or an unmarried/registered partner may join only where that country's rules allow. Conditions may include adequate accommodation, health insurance, sufficient regular stable income, and integration/language measures. ${dest === "Denmark" ? "Confirm the exact Danish family-reunification rules with the Danish authorities. " : ""}Family members granted reunification get residence permits (at least one year, renewable) and may need an entry visa first, depending on nationality. If your family member is only on a student/short work visa, a dependant route may apply instead.`,
      cost: `Fee and processing time depend on ${dest}'s national rules — check them on the official ${dest} immigration/embassy page linked from the EU Immigration Portal before paying. Never pay an agent for a guaranteed family visa.`,
      lastDate: `Apply through the official ${dest} channel well in advance; decision times are set nationally — check the official ${dest} page. No fixed decision time is promised here.`,
      url: "https://home-affairs.ec.europa.eu/policies/migration-and-asylum/eu-immigration-portal/already-eu_en",
      source: "European Commission — EU Immigration Portal, family reunification (official)", checked: "23 Dec 2026" };
    return { dest, title: `${dest} — Family / spouse long-term residence route`,
      canApply: `Living together long-term in ${dest} needs that country's family/spouse residence or sponsorship route — it is NOT a short visitor visa. It usually depends on your family member's status there (citizen/permanent resident sponsors use family routes; a work/student visa usually means a dependant route instead), relationship proof, sponsor income/support, and sometimes language/health rules. Parents' long stay has its own route only in some countries. Confirm the exact route for your nationality on the official ${dest} government/embassy website before paying anything.`,
      cost: `Check the fee on the official ${dest} government/embassy page before paying — we do not invent fees. Pay only inside the official portal, never to a personal account or agent.`,
      lastDate: `Processing times are set by ${dest} and vary by route — check the official page and apply early. No decision time or approval is guaranteed.`,
      url: guide?.links[0]?.url ?? "", source: guide?.authority ?? `Official ${dest} government/embassy channel only`, checked: "23 Dec 2026" };
  }
  if (schengen) {
    const docs = door === "business" ? "Official invitation from the inviting company on company paper, signed/stamped, with purpose, dates and host details."
      : door === "family" ? "Personal invitation with your name, host name/address and duration; an official sponsorship form may be required by that consulate."
      : door === "medical" ? "Referring doctor/institution certificate plus receiving medical institution confirmation that it can perform the treatment, accepts you as patient, and the estimated cost."
      : "Valid visa for the next/final destination where required, onward ticket/reservation, and proof/explanation of the onward journey.";
    return { dest, title: `${dest} — Schengen ${door === "transit" ? "airport transit (Type A) / short-stay" : "short-stay visa (Type C)"}`,
      canApply: door === "transit"
        ? `Type A airport transit visa allows transit through the international airport area of ${dest} without entering Schengen. Whether your nationality needs one, and whether an exemption applies to you, must be confirmed for ${dest} on the official page and with your airline. Leaving the transit area or travelling through Schengen territory generally needs a Type C short-stay visa.`
        : `Schengen short-stay allows up to 90 days in any 180-day period for tourism, business, visiting family, medical treatment and other non-gainful activities. Apply at the consulate of your main destination. Travel medical insurance must cover repatriation, urgent healthcare and emergency hospital treatment throughout Schengen, at least €30,000. ${docs}`,
      cost: "Schengen short-stay fee normally €90 adults, €45 children aged 6–12. Verify the exact fee (and airport-transit fee) with the consulate before paying.",
      lastDate: "Short-stay decisions normally about 15 calendar days after a complete application, longer if more checks are needed. Apply between 6 months and 15 days before travel; appointment waiting time is extra.",
      url: door === "transit"
        ? "https://vm.ee/en/consular-visa-and-travel-information/visa-information/application-schengen-visa"
        : (guide?.links[0]?.url ?? "https://www.exteriores.gob.es/Consulados/losangeles/en/ServiciosConsulares/Paginas/Consular/Visados-Schengen.aspx"),
      source: door === "transit" ? `${dest} consulate / Schengen airport transit guidance (official)` : (guide?.authority ?? "Schengen consulate (official)") };
  }
  if (dest === "India" && door === "medical") return { dest, title: "India — Medical visa + Medical Attendant visa",
    canApply: "Medical visa is for travelling to India for medical treatment; Medical Attendant visa is for accompanying a patient, maximum two attendants per patient. Registration is required within 14 days of arrival if visa validity exceeds 180 days. Apply through your own Indian mission/official portal and confirm eligibility for your nationality/residence — do not assume e-Medical eligibility.",
    cost: "Visa fee depends on nationality and visa type — verify with your Indian mission/official portal before paying. Hospital treatment cost must be proved with funds documents.",
    lastDate: "Apply at least three weeks before planned travel except urgent care (consulate guidance). Hospital invitation/appointment should carry the Medical and Ayush Visa Portal reference where required.",
    url: "https://www.indiaingreece.gov.in/page/medical-and-medical-attendant-visa/", source: "Embassy of India (official example page) — apply via your own Indian mission" };
  if (dest === "United Arab Emirates" && door === "business") return { dest, title: "United Arab Emirates — Visit visa to explore business/investment",
    canApply: "UAE has a visit visa to explore investment/business opportunities: single-entry 60, 90 or 120 days, no UAE sponsor/host required for that route, for financially solvent/qualified investors and entrepreneurs or people working in the same line of business at home. Proof of investment/solvency and a refundable guarantee may be required. It does not allow taking a job; paid project work needs the proper work/mission permit through a UAE company.",
    cost: "Fees and any refundable guarantee must be verified on u.ae / ICP / GDRFA before paying — do not rely on agent-quoted totals.",
    lastDate: "Apply through the official UAE channel for your emirate/route; confirm validity and entry window on u.ae.",
    url: "https://u.ae/en/information-and-services/visa-and-emirates-id/Apply-and-track-visa/where-to-apply-for-entry-permits-or-visas",
    source: "u.ae — UAE Government portal (official)" };
  if (guide) return { dest, title: `${dest} — ${door} route (official guide)`,
    canApply: `${guide.authority}. ${guide.formName}. ${guide.whereApply}`,
    cost: guide.feeNote, lastDate: guide.timeNote,
    url: guide.links[0]?.url ?? "", source: guide.authority };
  return null;
}

export function categoryResults(door: CategoryDoor, answers: Record<string, string>, t: (q: Quad) => string, ctx: GlobalContext): CatResult[] {
  const dest = ctx.destination !== "any" ? ctx.destination : "";
  const verdict = categoryEligibility(door, answers, t);
  if (verdict.state === "no") {
    return [{
      key: `${door}-eligibility-none`, eligibility: "no" as const, deadlineText: "No eligible route/deadline is shown for these answers — apply only when the missing piece is real and ready.", applicationFee: "Exact applying fee not confirmed for an unshown route — do not pay an agent or buy fake papers.",
      title: t(["Not ready / not eligible yet — fix this first", "Abhi tayyar / eligible nahi — pehle yeh theek karein", "ابھی تیار / اہل نہیں — پہلے یہ ٹھیک کریں", "غير جاهز / غير مؤهل بعد — أصلح هذا أولاً"]),
      canApply: verdict.notes.join(" "),
      cost: t(["Do not pay any agent or buy fake papers — that causes refusal and bans.", "Kisi agent ko paisay na dein aur jaali papers na lein — is se refusal aur ban hota hai.", "کسی ایجنٹ کو پیسے نہ دیں اور جعلی کاغذات نہ لیں۔", "لا تدفع لوكيل ولا تشترِ أوراقاً مزورة."]),
      lastDate: t(["Apply only when the missing piece is real and ready.", "Sirf tab apply karein jab kami asli aur tayyar ho.", "صرف تب اپلائی کریں جب کمی اصل اور تیار ہو۔", "قدّم فقط عندما يكون النقص حقيقياً وجاهزاً."]),
      documents: t(["Build the missing proof first (funds, passport validity, invitation, hospital letter or onward ticket).", "Pehle missing saboot banayein (funds, passport validity, invitation, hospital letter ya onward ticket).", "پہلے گمشدہ ثبوت بنائیں۔", "ابنِ الإثبات الناقص أولاً."]),
      nextStep: t(["Fix the missing piece, then come back and check again — your eligible options will show here.", "Kami puri karein, phir wapas aa kar dobara check karein — eligible options yahan dikhenge.", "کمی پوری کریں، پھر واپس آ کر دوبارہ چیک کریں۔", "أكمل النقص، ثم ارجع وتحقق مجدداً."]),
      process: processSteps(t, undefined, false),
      why: [t(["Only eligible options are shown — not-ready applications are stopped here, before money is wasted.", "Sirf eligible options dikhaye jatay hain — na-tayyar application yahin roki jati hai, paisa zaya honay se pehle.", "صرف اہل آپشنز دکھائے جاتے ہیں۔", "تُعرض الخيارات المؤهلة فقط."])],
      missing: [], url: "", country: dest || undefined, deadline: null,
      source: t(["Official embassy/government channel only", "Sirf official embassy/government channel", "صرف سرکاری سفارت خانہ/حکومتی چینل", "القناة الرسمية للسفارة/الحكومة فقط"]),
      checked: CHECKED,
    }];
  }
  const notes = answerNotes(door, answers, t, ctx.nationality || "", dest);
  const docsText = CATEGORY_CHECKLISTS[door].slice(0, 4).map((d) => t(d)).join("; ") + ". " +
    t(["Full checklist below — after you choose an option, add your documents there and we tell you what is missing.",
       "Poori checklist neeche hai — option choose karne ke baad wahan apne documents dalain, kami hum wahin batayenge.",
       "پوری چیک لسٹ نیچے ہے — آپشن منتخب کرنے کے بعد وہاں اپنی دستاویزات ڈالیں، کمی ہم وہیں بتائیں گے۔",
       "القائمة الكاملة أدناه — بعد اختيار خيار، أضف مستنداتك هناك وسنخبرك بالناقص."]);
  const make = (c: VerifiedCard): CatResult => ({
    key: `${door}-${c.dest}`, title: c.title, canApply: c.canApply, cost: c.cost, deadlineText: categoryDeadlineFee(c.cost, c.lastDate, door).deadline, applicationFee: categoryDeadlineFee(c.cost, c.lastDate, door).applicationFee,
    lastDate: c.lastDate, documents: docsText,
    nextStep: t(["Open the official website below, confirm eligibility and fees for your nationality, then apply and pay yourself there.",
      "Neeche official website kholein, apni nationality ke liye eligibility aur fees confirm karein, phir khud apply aur payment wahin karein.",
      "نیچے سرکاری ویب سائٹ کھولیں، اپنی قومیت کے لیے اہلیت اور فیس تصدیق کریں، پھر خود اپلائی اور ادائیگی وہیں کریں۔",
      "افتح الموقع الرسمي أدناه، وأكّد الأهلية والرسوم لجنسيتك، ثم قدّم وادفع بنفسك هناك."]),
    process: processSteps(t, undefined, !!c.url), why: [...verdict.notes, ...notes.why], missing: notes.missing,
    eligibility: verdict.state,
    url: c.url, source: c.source, checked: c.checked ?? CHECKED,
    country: c.dest, fee: c.cost, deadline: null,
  });
  if (dest) {
    const card = verifiedCard(door, dest, answers);
    if (card) return [make(card)];
    return [{
      key: `${door}-generic-${dest}`, deadlineText: `No verified ${dest} ${door} deadline/timing is loaded here — apply early through the official channel; appointment waiting time is extra.`, applicationFee: `Exact ${dest} ${door} applying fee not confirmed here — pay only the fee shown inside the official portal.${door === "medical" ? " Hospital/treatment cost is separate from the visa applying fee." : ""}`,
      title: `${dest} — ${t(CATEGORY_META[door].label)}`,
      canApply: t([
        `We do not have a verified ${dest} ${door} guide loaded yet, so we will not invent fees or links. Check on the official ${dest} government/embassy website whether a ${ctx.nationality || "your"} passport needs a visa, an eVisa/ETA, or is visa-free for this purpose — it depends on your nationality and exact purpose.`,
        `Hamary paas abhi verified ${dest} ${door} guide load nahi hai, is liye fees ya links invent nahi karenge. Official ${dest} government/embassy website par check karein ke ${ctx.nationality || "aap ke"} passport ko is maqsad ke liye visa chahiye, eVisa/ETA chahiye, ya visa-free hai — yeh nationality aur exact maqsad par depend karta hai.`,
        `ہمارے پاس ابھی تصدیق شدہ ${dest} ${door} گائیڈ لوڈ نہیں ہے، اس لیے فیس یا لنکس ایجاد نہیں کریں گے۔ سرکاری ${dest} حکومت/سفارت خانہ ویب سائٹ پر چیک کریں کہ ${ctx.nationality || "آپ کے"} پاسپورٹ کو اس مقصد کے لیے ویزا چاہیے، eVisa/ETA چاہیے، یا ویزا فری ہے — یہ قومیت اور درست مقصد پر منحصر ہے۔`,
        `ليس لدينا دليل ${door} موثّق لـ${dest} محمّل بعد، فلن نخترع رسوماً أو روابط. تحقق في موقع حكومة/سفارة ${dest} الرسمي هل يحتاج جواز ${ctx.nationality || "بلدك"} تأشيرة أو تأشيرة إلكترونية أو إعفاء لهذا الغرض — يعتمد على جنسيتك والغرض الدقيق.`]),
      cost: t(["Pay only the fee shown inside the official portal. Never transfer visa fees to a personal account or agent.",
        "Sirf wohi fees dein jo official portal ke andar dikhe. Visa fees kabhi personal account ya agent ko transfer na karein.",
        "صرف وہی فیس دیں جو سرکاری پورٹل کے اندر نظر آئے۔ ویزا فیس کبھی ذاتی اکاؤنٹ یا ایجنٹ کو منتقل نہ کریں۔",
        "ادفع فقط الرسوم الظاهرة داخل البوابة الرسمية. لا تحوّل رسوم التأشيرة أبداً لحساب شخصي أو وكيل."]),
      lastDate: t(["Apply early. Appointment waiting time in your country of residence is extra — book through the official channel only.",
        "Jald apply karein. Rehne walay mulk mein appointment intezar alag hota hai — booking sirf official channel se karein.",
        "جلد اپلائی کریں۔ رہائشی ملک میں اپائنٹمنٹ انتظار الگ ہوتا ہے — بکنگ صرف سرکاری چینل سے کریں۔",
        "قدّم مبكراً. وقت انتظار الموعد في بلد إقامتك إضافي — احجز عبر القناة الرسمية فقط."]),
      documents: docsText,
      nextStep: t([`Find the official ${dest} embassy/consulate for ${ctx.residence || "your country of residence"} through the ${dest} foreign-ministry website, then follow only that channel.`,
        `${ctx.residence || "Apne rehne walay mulk"} ke liye official ${dest} embassy/consulate ${dest} foreign-ministry website se dhoondhein, phir sirf usi channel ko follow karein.`,
        `${ctx.residence || "اپنے رہائشی ملک"} کے لیے سرکاری ${dest} سفارت خانہ/قونصل خانہ ${dest} وزارت خارجہ ویب سائٹ سے تلاش کریں، پھر صرف اسی چینل کی پیروی کریں۔`,
        `ابحث عن سفارة/قنصلية ${dest} الرسمية لـ${ctx.residence || "بلد إقامتك"} عبر موقع وزارة خارجية ${dest}، ثم اتبع تلك القناة فقط.`]),
      process: processSteps(t, undefined, false),
      eligibility: "check" as const,
      why: [...verdict.notes, t(["Honest global roadmap — no invented fee, link or percentage. Eligibility for this exact country is not confirmed — check the official page.", "Sachha global roadmap — koi invented fees, link ya percentage nahi. Is exact mulk ke liye eligibility confirm nahi — official page check karein.", "سچا عالمی روڈ میپ — کوئی ایجاد شدہ فیس، لنک یا فیصد نہیں۔", "خارطة عالمية صادقة — لا رسوم أو روابط أو نسب مخترعة."]), ...notes.why],
      missing: notes.missing, url: "", country: dest, deadline: null,
      source: t(["Official embassy/government channel only", "Sirf official embassy/government channel", "صرف سرکاری سفارت خانہ/حکومتی چینل", "القناة الرسمية للسفارة/الحكومة فقط"]),
      checked: CHECKED,
    }];
  }
  const dests = door === "medical"
    ? ["United Kingdom", "United States", "Canada", "Germany", "India"]
    : door === "business"
    ? ["United Kingdom", "United States", "Canada", "Germany", "United Arab Emirates"]
    : ["United Kingdom", "United States", "Canada", "Germany"];
  return dests.map((d) => verifiedCard(door, d, answers)).filter((c): c is VerifiedCard => !!c).map(make);
}

/* Detailed category page (More list / Guide "See more options"):
   searchable verified destination cards, documents, warnings, and a
   big Start button into the same simple question flow. */
export function CategoryDoorPage(props: { lang: Lang; door: CategoryDoor; onStart: (door: CategoryDoor) => void }) {
  const { lang, door } = props;
  const t = (q: Quad) => pick(lang, q);
  const meta = CATEGORY_META[door];
  const Icon = meta.icon;
  const [query, setQuery] = useState("");
  const [showAllCards, setShowAllCards] = useState(false);
  const showEveryCard = () => { setShowAllCards(true); setQuery(""); };
  const savedAnswers = useMemo(() => loadEligibilityAnswers(door), [door]);
  const verdict = categoryEligibility(door, savedAnswers ?? {}, t);
  const selectedDest = (() => {
    const d = loadGlobalContext().destination;
    return d && d !== "any" ? d : "";
  })();
  const cards = useMemo(() => {
    const dests = ["United Kingdom", "United States", "Canada", "Germany", "France", "Spain", "Italy", "Netherlands", "Portugal",
      ...(door === "medical" ? ["India"] : []), ...(door === "business" ? ["United Arab Emirates"] : []),
      "Australia", "Thailand", "Singapore", "Turkey (Türkiye)"];
    const answers: Record<string, string> = savedAnswers ?? (door === "family" ? { goal: "live" } : {});
    /* Country-mismatch fix (27 Dec 2026): selected destination
       strictly controls cards — China selected means no UK card.
       "Show all" turns that scope off (29 Dec 2026 owner report:
       show-all still showed only France), as does typing a search. */
    const scopedTo = browseScopeDestination(loadGlobalContext().destination, query, showAllCards);
    const scoped = scopedTo ? dests.filter((d) => d === scopedTo) : dests;
    return scoped.map((d) => verifiedCard(door, d, answers)).filter((c): c is VerifiedCard => !!c)
      .filter((c) => !query.trim() || `${c.dest} ${c.title}`.toLowerCase().includes(query.trim().toLowerCase()));
  }, [door, query, savedAnswers, showAllCards]);
  return (
    <div className="mt-5 space-y-4">
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-sm">
        <div className="flex items-center gap-4 p-5 sm:p-6">
          <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl" style={{ backgroundColor: meta.theme.soft, color: meta.theme.primary }}><Icon size={28} aria-hidden /></span>
          <span className="min-w-0">
            <span className="block text-[26px] font-bold leading-tight tracking-tight sm:text-3xl">{t(meta.label)}</span>
            <span className="mt-1 block text-base leading-relaxed text-[var(--dim)]">{t(meta.hint)}</span>
          </span>
        </div>
      </div>
      <p className="flex items-start gap-2.5 rounded-2xl border-2 border-[#b3261e]/50 bg-[#b3261e]/5 p-4 text-base font-bold leading-relaxed">
        <ShieldAlert className="mt-0.5 shrink-0 text-[var(--red)]" size={24} aria-hidden />{t(meta.warning)}
      </p>
      <button type="button" onClick={() => props.onStart(door)}
        className="flex min-h-[64px] w-full items-center justify-center gap-2 rounded-2xl bg-[#15803d] px-5 py-4 text-lg font-extrabold text-white">
        {t([`Start ${t(meta.label)} — simple questions`, `${t(meta.label)} shuru karein — asaan sawal`, `${t(meta.label)} شروع کریں — آسان سوال`, `ابدأ ${t(meta.label)} — أسئلة بسيطة`])}
        <ArrowRight size={22} aria-hidden />
      </button>
      {(selectedDest || showAllCards) && !query.trim() && (
        <section className="rounded-3xl border-2 border-[#a67c1f]/60 bg-[#a67c1f]/5 p-4 sm:p-5" role="status">
          <p className="font-extrabold leading-relaxed">
            {showAllCards
              ? t([`All countries: ${cards.length} verified country cards shown below — every country, not only ${selectedDest || "one country"}.`,
                   `Saaray mulk: neeche ${cards.length} verified country cards dikh rahe hain — har mulk ke, sirf ${selectedDest || "ek mulk"} ke nahi.`,
                   `تمام ممالک: نیچے ${cards.length} کارڈز دکھ رہے ہیں — ہر ملک کے۔`,
                   `كل الدول: ${cards.length} بطاقة ظاهرة أدناه — كل دولة.`])
              : t([`Right now only ${selectedDest} is shown, because ${selectedDest} is your selected destination. That is why other countries are not below.`,
                   `Abhi sirf ${selectedDest} dikh raha hai, kyun ke aap ka selected destination ${selectedDest} hai. Isi liye doosray mulk neeche nahi hain.`,
                   `ابھی صرف ${selectedDest} دکھ رہا ہے کیونکہ یہی آپ کی منتخب منزل ہے۔`,
                   `يظهر الآن ${selectedDest} فقط لأنه وجهتك المختارة.`])}
          </p>
          {showAllCards ? (
            selectedDest && (
              <button type="button" onClick={() => setShowAllCards(false)}
                aria-label={t([`Show only ${selectedDest} again`, `Sirf ${selectedDest} dobara dikhayein`, `صرف ${selectedDest} دوبارہ دکھائیں`, `أظهر ${selectedDest} فقط مجدداً`])}
                className="mt-3 min-h-11 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-4 py-2.5 font-extrabold">
                {t([`Show only ${selectedDest} again`, `Sirf ${selectedDest} dobara dikhayein`, `صرف ${selectedDest} دوبارہ دکھائیں`, `أظهر ${selectedDest} فقط مجدداً`])}
              </button>
            )
          ) : (
            <button type="button" onClick={showEveryCard}
              aria-label={t(["Show all routes — every country", "Saaray routes dikhayein — har mulk ke", "تمام راستے دکھائیں — ہر ملک کے", "أظهر كل المسارات — كل دولة"])}
              className="mt-3 min-h-11 rounded-xl bg-[#1d4ed8] px-4 py-2.5 font-extrabold text-white dark:bg-[#a67c1f] dark:text-[#0b1220]">
              {t(["Show all routes — every country", "Saaray routes dikhayein — har mulk ke", "تمام راستے دکھائیں — ہر ملک کے", "أظهر كل المسارات — كل دولة"])}
            </button>
          )}
        </section>
      )}
      <div className="rounded-2xl bg-[var(--surface2)] p-4 text-base" role="status">
        <StructuredText force text={showAllCards && savedAnswers ? showAllEligibilityBanner(t) : eligibilityBanner(!!savedAnswers, t)} />
        {savedAnswers && verdict.notes.length > 0 && (
          <ul className="mt-2 space-y-1.5">
            {verdict.notes.map((n) => <li key={n} className="flex items-start gap-2 leading-relaxed"><span aria-hidden className="mt-[0.55em] h-1.5 w-1.5 shrink-0 rounded-full bg-current opacity-50" /><span>{n}</span></li>)}
          </ul>
        )}
      </div>
      {eligibilityHidesRoute(!!savedAnswers, verdict.state, showAllCards) ? (
        <section className="rounded-2xl border-2 border-[#b3261e]/50 bg-[#b3261e]/5 p-4 text-base font-bold leading-relaxed" role="alert">
          <StructuredText force className="" text={t(["No eligible option to show yet — fix the missing piece above, then start the questions again. Ineligible options are hidden until you tap show all, and then they carry a red not-eligible label.", "Abhi dikhane ke liye koi eligible option nahi — oopar wali kami puri karein, phir sawal dobara shuru karein. Ineligible options show all dabane tak chhupaye jatay hain, phir laal not-eligible label ke saath dikhte hain.", "ابھی دکھانے کے لیے کوئی اہل آپشن نہیں — کمی پوری کریں۔", "لا خيار مؤهل لعرضه بعد — أكمل النقص أعلاه."])} />
          <button type="button" onClick={showEveryCard}
            aria-label={t(["Show all routes anyway — labelled not eligible", "Phir bhi saaray routes dikhayein — not eligible label ke saath", "پھر بھی تمام راستے دکھائیں", "أظهر كل المسارات على أي حال"])}
            className="mt-3 min-h-11 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-4 py-2.5 font-extrabold">
            {t(["Show all routes anyway (labelled not eligible)", "Phir bhi saaray routes dikhayein (not eligible label ke saath)", "پھر بھی تمام راستے دکھائیں (لیبل کے ساتھ)", "أظهر كل المسارات على أي حال (مع ملصق)"])}
          </button>
        </section>
      ) : (<>
      <label className="block">
        <span className="mb-1.5 flex items-center gap-2 text-base font-extrabold"><Search size={20} aria-hidden />
          {t(["Search country", "Mulk search karein", "ملک تلاش کریں", "ابحث عن بلد"])}</span>
        <input value={query} onChange={(e) => setQuery(e.target.value)} type="search"
          aria-label={t(["Search country", "Mulk search karein", "ملک تلاش کریں", "ابحث عن بلد"])}
          placeholder={t(["Type a country name…", "Mulk ka naam likhein…", "ملک کا نام لکھیں…", "اكتب اسم بلد…"])}
          className="min-h-[56px] w-full rounded-2xl border-2 border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-base font-semibold" />
      </label>
      {cards.length === 0 && (
        <section className="rounded-2xl bg-[var(--surface2)] p-4 text-center text-base leading-relaxed">
          <p>{t(["No verified card for that search yet. Use Start above and choose your country — we show an honest roadmap and never invent fees or links.",
            "Us search ke liye abhi verified card nahi hai. Upar Start use karein aur apna mulk choose karein — hum sachha roadmap dikhayenge, fees ya links invent nahi karenge.",
            "اس تلاش کے لیے ابھی تصدیق شدہ کارڈ نہیں ہے۔ اوپر اسٹارٹ استعمال کریں اور اپنا ملک منتخب کریں — ہم سچا روڈ میپ دکھائیں گے، فیس یا لنکس ایجاد نہیں کریں گے۔",
            "لا بطاقة موثّقة لهذا البحث بعد. استخدم ابدأ أعلاه واختر بلدك — نعرض خارطة صادقة ولا نخترع رسوماً أو روابط."])}</p>
          <button type="button" onClick={showEveryCard}
            aria-label={t(["Show all routes — every country", "Saaray routes dikhayein — har mulk ke", "تمام راستے دکھائیں — ہر ملک کے", "أظهر كل المسارات — كل دولة"])}
            className="mt-3 min-h-11 rounded-xl bg-[#1d4ed8] px-4 py-2.5 font-extrabold text-white dark:bg-[#a67c1f] dark:text-[#0b1220]">
            {t(["Show all routes — every country", "Saaray routes dikhayein — har mulk ke", "تمام راستے دکھائیں — ہر ملک کے", "أظهر كل المسارات — كل دولة"])}
          </button>
        </section>
      )}
      {cards.map((c) => (
        <article key={`${door}-${c.dest}`} className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-sm sm:p-5">
          <h3 className="text-xl font-extrabold leading-tight">{c.title}</h3>
          <span className={`mt-2 inline-block ${eligibilityBadgeClass(savedAnswers ? verdict.state : "check")}`}>{eligibilityBadge(savedAnswers ? verdict.state : "check", t)}</span>
          <dl className="mt-3 space-y-3 rounded-2xl bg-[var(--surface2)] p-4">
            <FactRow label={t(["Can you apply?", "Kya aap apply kar sakte hain?", "کیا آپ اپلائی کر سکتے ہیں؟", "هل يمكنك التقديم؟"])} text={c.canApply} />
            <FactRow label={t(["Cost", "Kharcha", "خرچہ", "التكلفة"])} text={c.cost} strong />
            <FactRow label={t(["Timing", "Waqt", "وقت", "التوقيت"])} text={c.lastDate} strong />
          </dl>
          <StepByStepLinks lang={lang} className="mt-3" steps={singleLinkStepLinks({ title: c.title, url: c.url, source: c.source, facts: categoryDeadlineFee(c.cost, c.lastDate, door) })} />
          {c.url && (<>
            <DeadlineFeeBox facts={categoryDeadlineFee(c.cost, c.lastDate, door)} lang={lang} compact className="mt-3" />
            <a href={c.url} target="_blank" rel="noreferrer"
              aria-label={`${t(["Open official website", "Official website kholein", "سرکاری ویب سائٹ کھولیں", "افتح الموقع الرسمي"])}: ${domainOf(c.url)}`}
              className="mt-3 flex min-h-[56px] items-center justify-between gap-3 rounded-2xl bg-[#1d4ed8] px-5 py-3.5 text-base font-extrabold text-white dark:bg-[#a67c1f] dark:text-[#0b1220]">
              <span>{t(["Open official website — apply yourself", "Official website kholein — khud apply karein", "سرکاری ویب سائٹ کھولیں — خود اپلائی کریں", "افتح الموقع الرسمي — قدّم بنفسك"])}
                <span className="block text-sm font-bold opacity-80" dir="ltr">{domainOf(c.url)}</span></span>
              <ExternalLink size={22} className="shrink-0" aria-hidden />
            </a>
          </>)}
          <StructuredText heading={t(["Source", "Source", "ماخذ", "المصدر"])} className="mt-3 text-sm text-[var(--dim)]"
            text={`${c.source}. ${t(["Last checked", "Last checked", "آخری جانچ", "آخر تحقق"])}: ${c.checked ?? CHECKED}. ${t(["Verify on the official site before paying.", "Pay karne se pehle official site par verify karein.", "ادائیگی سے پہلے سرکاری سائٹ پر تصدیق کریں۔", "تحقق في الموقع الرسمي قبل الدفع."])}`} />
        </article>
      ))}
      </>)}
      <section className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-sm sm:p-5">
        <h3 className="text-xl font-extrabold">{t([door === "business" ? "Business visa — poori help, step by step" : door === "family" ? "Family — poori help, step by step" : door === "medical" ? "Medical — poori help, step by step" : "Transit — poori help, step by step",
          door === "business" ? "Business visa — poori help, step by step" : door === "family" ? "Family — poori help, step by step" : door === "medical" ? "Medical — poori help, step by step" : "Transit — poori help, step by step",
          "مکمل رہنمائی — قدم بہ قدم", "مساعدة كاملة — خطوة بخطوة"])}</h3>
        <ul className="mt-2 list-disc space-y-1.5 pl-5 text-base leading-relaxed">
          {(door === "business" ? [
            "Kya allowed hai: meeting, conference/seminar, contract negotiate/sign, trade fair mein promote (direct sell nahi), site visit/inspection, interview. Local job ya local company ka paid kaam allowed NAHI — woh work visa hai.",
            "Route aur fee sirf select kiye mulk ki hogi — oopar card aur neeche steps mein usi mulk ki official fee aur link hai, doosray mulk ki nahi. Fee refusal par aam tor par wapas nahi hoti.",
            "Invitation letter mazboot banayein: host company letterhead, aap ka naam/passport, maqsad, exact dates, address, kon pay karega, host ka naam/designation/signature. Jaali invitation = refusal + aindah nuqsan.",
            "Apni company documents: employer letter (role, salary, trip maqsad/dates, kon pay karega), business registration, NTN/tax return, company bank statement, purani business relationship ka saboot (emails/contracts/invoices).",
            "Kharcha: official fee oopar, hotel/ticket apni dates par official/airline se, insurance Schengen €30,000 cover lazmi. Agent extra: guaranteed business visa ya jaali invitation bechna dhoka hai.",
            "Refusal wajahen: officer ko laga aap wahan kaam karein ge, funds/ties kamzor, maqsad saaf nahi, invitation kamzor/jaali. Sachha maqsad + mazboot kagaz hi rasta hai.",
            "Apply: oopar card ke official link se khud, appointment/biometrics khud, Save + tracker/alerts on karein taake dates yaad rahein.",
          ] : door === "family" ? [
            "Pehle maqsad saaf karein: family se milna (visit) ya wahan rehna (spouse/family residence) — dono ke route, fee aur documents alag hain, software sawalon mein alag karta hai.",
            "Rishta saboot: marriage/birth certificate, family registration, photos/communication jahan official list mange — jaali rishta kabhi nahi.",
            "Sponsor ki income/housing proof aksar lazmi hota hai residence route mein; exact rakam official site batati hai, software andaza nahi deta.",
            "Kharcha har banday ka alag; bachon ke documents + consent jahan mange. Agent guarantee dhoka hai.",
          ] : door === "medical" ? [
            "Pehle hospital se official appointment/estimate letter lein — ilaaj, dates, kharcha likha ho. Baghair hospital letter medical visa kamzor hota hai.",
            "Apni medical reports, doctor referral, funds proof (ilaaj + stay + wapsi), attendant ka alag form/fee jahan allowed ho.",
            "Kharcha: visa fee card par, ilaaj ka kharcha sirf hospital ke official estimate se — software andaza nahi deta. Jaali hospital letter dhoka hai.",
            "Emergency mein pehle hospital/embassy ki official helpline; software booking ya payment nahi leta.",
          ] : [
            "Pehle check karein transit visa chahiye ya nahi — ye passport + airport + layover time par hai; kuch mulk airport se bahar na niklein to visa nahi mangtay, kuch mangtay hain.",
            "Aglay mulk ka valid visa + confirmed onward ticket aam tor par lazmi hai.",
            "Layover lamba ho to hotel/entry rules official airline/immigration se confirm karein. Agent ko transit guarantee ke paisay na dein.",
          ]).map((x) => scopeTextToDestination(x, door, loadGlobalContext().destination, [loadGlobalContext().residence, loadGlobalContext().nationality].filter(Boolean).join(","))).filter(Boolean).map((x) => <li key={x}>{x}</li>)}
        </ul>
      </section>
      <section className="rounded-3xl border-2 border-[#a67c1f]/60 bg-[#a67c1f]/8 p-4 sm:p-5">
        <h3 className="flex items-center gap-2 text-xl font-extrabold"><ListChecks className="text-[var(--gold)]" aria-hidden />
          {t(["Full process — step by step, with official links", "Poora process — step by step, official links ke saath", "مکمل عمل — قدم بہ قدم، سرکاری لنکس کے ساتھ", "العملية الكاملة — خطوة بخطوة، مع روابط رسمية"])}</h3>
        <p className="mt-1 text-base font-bold leading-relaxed">
          {t(["Where to go, what to do, documents and fees at each step. Apply and pay yourself only on the official links.",
              "Har step par kahan jana hai, kya karna hai, documents aur fees. Apply aur payment sirf official links par khud karein.",
              "ہر قدم پر کہاں جانا ہے، کیا کرنا ہے، دستاویزات اور فیس۔ اپلائی و ادائیگی صرف سرکاری لنکس پر خود کریں۔",
              "في كل خطوة أين تذهب وماذا تفعل والمستندات والرسوم. قدّم وادفع بنفسك في الروابط الرسمية فقط."])}
        </p>
        <ProcessSteps lang={lang} door={door} destination={loadGlobalContext().destination} origin={[loadGlobalContext().residence, loadGlobalContext().nationality].filter(Boolean).join(",")} />
      </section>
      <section className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-sm sm:p-5">
        <h3 className="flex items-center gap-2 text-xl font-extrabold"><ListChecks className="text-[var(--gold)]" aria-hidden />
          {t(["Documents usually needed", "Aam tor par chahiye documents", "عام طور پر چاہیے دستاویزات", "المستندات المطلوبة عادة"])}</h3>
        <ul className="mt-2 list-disc space-y-1.5 pl-5 text-base leading-relaxed">
          {CATEGORY_CHECKLISTS[door].map((d) => <li key={d[0]}>{t(d)}</li>)}
        </ul>
        <p className="mt-3 text-base font-semibold leading-relaxed text-[var(--dim)]">
          {t(["Exact list depends on your nationality and the official route. Guidance only — you apply and pay yourself on the official website. No guarantee.",
            "Exact list aap ki nationality aur official route par depend karti hai. Sirf guidance — apply aur payment aap khud official website par karein. Koi guarantee nahi.",
            "درست فہرست آپ کی قومیت اور سرکاری راستے پر منحصر ہے۔ صرف رہنمائی — اپلائی اور ادائیگی آپ خود سرکاری ویب سائٹ پر کریں۔ کوئی ضمانت نہیں۔",
            "القائمة الدقيقة تعتمد على جنسيتك والمسار الرسمي. إرشاد فقط — تقدّم وتدفع بنفسك في الموقع الرسمي. لا ضمان."])}
        </p>
      </section>
    </div>
  );
}
