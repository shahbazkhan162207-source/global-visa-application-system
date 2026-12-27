// Full process with official links for every category (22 Dec 2026,
// owner order: "poora process with link, kaha kaha pa, kaisa kaisa
// karna hai"). Each step says where to go, what to do, documents and
// fees where verified; links are the official pages already verified
// in DATA-PLAN.md. Guidance only — apply and pay yourself officially.
import { ExternalLink } from "lucide-react";
import { pick, type Lang, type Quad } from "./i18n";
import { loadGlobalContext } from "./global-flow";

export interface ProcessStep { text: Quad; links?: { label: string; url: string }[]; fee?: Quad; time?: Quad }

const UK_VISITOR = { label: "gov.uk — Standard Visitor (business, family visit, medical, transit)", url: "https://www.gov.uk/standard-visitor/print" };
const UK_FAMILY = { label: "gov.uk — UK Family visa", url: "https://www.gov.uk/uk-family-visa" };
const UK_TRANSIT = { label: "gov.uk — Transit visa", url: "https://www.gov.uk/transit-visa/print" };
const US_CATS = { label: "travel.state.gov — All visa categories (B-1 business, B-2 medical/visit, C transit)", url: "https://travel.state.gov/content/travel/en/us-visas/visa-information-resources/all-visa-categories.html" };
const US_FAMILY = { label: "travel.state.gov — Family immigration", url: "https://travel.state.gov/content/travel/en/us-visas/immigrate/family-immigration.html" };
const CA_FAMILY = { label: "canada.ca — Family class", url: "https://www.canada.ca/en/immigration-refugees-citizenship/corporate/publications-manuals/operational-bulletins-manuals/permanent-residence/non-economic-classes/family-class-persons.html" };
const CA_TRANSIT = { label: "canada.ca — Transit visa (fee-exempt, under 48 hours)", url: "https://www.canada.ca/en/immigration-refugees-citizenship/corporate/publications-manuals/operational-bulletins-manuals/temporary-residents/foreign-workers/unique-situations/transit-visa.html" };
const SCHENGEN = { label: "exteriores.gob.es — Schengen visa (business, family, medical, transit)", url: "https://www.exteriores.gob.es/Consulados/losangeles/en/ServiciosConsulares/Paginas/Consular/Visados-Schengen.aspx" };
const SCHENGEN_ATV = { label: "vm.ee — Schengen airport transit visa (Type A)", url: "https://vm.ee/en/consular-visa-and-travel-information/visa-information/application-schengen-visa" };
const INDIA_MED = { label: "indiaingreece.gov.in — Medical & Medical Attendant visa (official example)", url: "https://www.indiaingreece.gov.in/page/medical-and-medical-attendant-visa/" };
const UAE = { label: "u.ae — Where to apply for entry permits or visas", url: "https://u.ae/en/information-and-services/visa-and-emirates-id/Apply-and-track-visa/where-to-apply-for-entry-permits-or-visas" };
const PAK_HAJJ = { label: "hajj.mora.gov.pk — Official Pak Hajj portal", url: "https://hajj.mora.gov.pk/login" };
const NUSUK = { label: "nusuk.sa — Official Umrah visa", url: "https://www.nusuk.sa/en/umrah-visa/" };

export const PROCESS: Record<string, ProcessStep[]> = {
  business: [
    { text: ["Step 1 — Confirm your activity is allowed: meetings, conference, interview, negotiating/signing deals, trade fair (promote, not sell), training. Paid work for a local company needs a Work visa, not Business.",
      "Step 1 — Confirm karein aap ki activity allowed hai: meetings, conference, interview, deal negotiate/sign, trade fair (promote, bechna nahi), training. Local company ke liye paid kaam ho to Work visa chahiye, Business nahi.",
      "قدم 1 — تصدیق کریں آپ کی سرگرمی جائز ہے: میٹنگ، کانفرنس، انٹرویو، معاہدہ، تجارتی میلہ۔ مقامی کمپنی کے لیے معاوضے والا کام ہو تو ورک ویزا چاہیے۔",
      "الخطوة 1 — تأكد أن نشاطك مسموح: اجتماعات، مؤتمر، مقابلة، تفاوض/توقيع صفقات، معرض تجاري. العمل المدفوع لشركة محلية يحتاج تأشيرة عمل."],
      links: [UK_VISITOR, US_CATS, SCHENGEN] },
    { text: ["Step 2 — Get the invitation letter from the host company: company letterhead, signed/stamped, your name, purpose, exact dates, host name/address/contact. No invitation = weak case; ask the host first.",
      "Step 2 — Host company se invitation letter lein: company letterhead, sign/stamp, aap ka naam, maqsad, exact dates, host ka naam/address/contact. Invitation na ho to case kamzor hota hai; pehle host se mangain.",
      "قدم 2 — میزبان کمپنی سے دعوت نامہ لیں: لیٹر ہیڈ، دستخط/مہر، آپ کا نام، مقصد، درست تاریخیں، میزبان کا نام/پتہ۔",
      "الخطوة 2 — احصل على خطاب الدعوة من الشركة المضيفة: ترويسة الشركة، توقيع/ختم، اسمك، الغرض، التواريخ الدقيقة، اسم المضيف وعنوانه."] },
    { text: ["Step 3 — Prepare documents: passport, your company letter (your job/role, salary, leave approval), bank statements, business registration/tax papers, hotel + flight reservation, travel insurance (Schengen: at least €30,000 cover).",
      "Step 3 — Documents tayyar karein: passport, apni company ka letter (job/role, salary, leave approval), bank statements, business registration/tax papers, hotel + flight reservation, travel insurance (Schengen: kam az kam €30,000 cover).",
      "قدم 3 — دستاویزات تیار کریں: پاسپورٹ، اپنی کمپنی کا خط، بینک اسٹیٹمنٹ، کاروباری رجسٹریشن، ہوٹل و پرواز بکنگ، سفری انشورنس۔",
      "الخطوة 3 — جهّز المستندات: جواز السفر، خط شركتك، كشوف بنكية، تسجيل النشاط، حجز فندق وطيران، تأمين سفر."] },
    { text: ["Step 4 — Fill the official form yourself online (UK Standard Visitor £135 up to 6 months; US B-1 US$185; Schengen normally €90 — verify before paying). Create your own account; never give password/OTP to anyone.",
      "Step 4 — Official form khud online bharein (UK Standard Visitor £135, 6 months tak; US B-1 US$185; Schengen aam tor par €90 — pay karne se pehle verify karein). Apna account khud banayein; password/OTP kisi ko na dein.",
      "قدم 4 — سرکاری فارم خود آن لائن بھریں اور صرف سرکاری فیس ادا کریں۔ اپنا اکاؤنٹ خود بنائیں؛ پاس ورڈ/OTP کسی کو نہ دیں۔",
      "الخطوة 4 — املأ النموذج الرسمي بنفسك عبر الإنترنت وادفع الرسوم الرسمية فقط. أنشئ حسابك بنفسك؛ لا تعطِ كلمة المرور/OTP لأحد."],
      links: [UK_VISITOR, US_CATS, SCHENGEN, UAE] , fee: ["Fees: UK £135 · US B-1 US$185 · Schengen €90 (verify)", "Fees: UK £135 · US B-1 US$185 · Schengen €90 (verify karein)", "فیس: برطانیہ £135 · امریکا US$185 · شینگن €90", "الرسوم: بريطانيا £135 · أمريكا US$185 · شنغن €90"], time: ["UK: apply max 3 months before, decision usually 3 weeks · Schengen: apply 6 months–15 days before, decision 15 days (up to 45)", "UK: safar se max 3 months pehle apply, decision aam tor par 3 haftay · Schengen: 6 months–15 din pehle apply, decision 15 din (45 tak)", "برطانیہ: زیادہ سے زیادہ 3 ماہ پہلے، فیصلہ عام طور پر 3 ہفتے · شینگن: فیصلہ 15 دن (45 تک)", "بريطانيا: قبل 3 أشهر كحد أقصى، القرار عادة 3 أسابيع · شنغن: القرار 15 يوماً (حتى 45)"] },
    { text: ["Step 5 — Book biometrics/appointment at the official visa centre in the country where you live, take passport + printed form + documents. Keep every receipt.",
      "Step 5 — Jis mulk mein rehte hain wahan ke official visa centre mein biometrics/appointment book karein, passport + printed form + documents le jayein. Har receipt mehfooz rakhein.",
      "قدم 5 — رہائشی ملک کے سرکاری ویزا مرکز میں بائیومیٹرکس/اپائنٹمنٹ بک کریں، پاسپورٹ و دستاویزات لے جائیں۔",
      "الخطوة 5 — احجز البصمات/الموعد في مركز التأشيرات الرسمي في بلد إقامتك، وخذ جواز السفر والمستندات."] },
    { text: ["Step 6 — Interview if called: answer honestly — who invited you, what meeting, how many days, who pays. Track status only on the official website. Nobody can guarantee the visa.",
      "Step 6 — Interview ho to sach jawab dein — kis ne bulaya, kya meeting hai, kitne din, kharcha kon dega. Status sirf official website par check karein. Visa ki guarantee koi nahi de sakta.",
      "قدم 6 — انٹرویو ہو تو سچ جواب دیں۔ اسٹیٹس صرف سرکاری ویب سائٹ پر دیکھیں۔ ویزا کی ضمانت کوئی نہیں دیتا۔",
      "الخطوة 6 — في المقابلة أجب بصدق. تتبّع الحالة في الموقع الرسمي فقط. لا أحد يضمن التأشيرة."] },
  ],
  family: [
    { text: ["Step 1 — Decide: short visit (weeks) or live long-term with family. Short visit = visitor visa; living = family/spouse route. Wrong route = refusal risk.",
      "Step 1 — Faisla karein: short visit (haftay) ya family ke saath long-term rehna. Short visit = visitor visa; rehna = family/spouse route. Ghalat route = refusal ka risk.",
      "قدم 1 — فیصلہ کریں: مختصر ملاقات یا خاندان کے ساتھ طویل رہائش۔ غلط راستہ = انکار کا خطرہ۔",
      "الخطوة 1 — قرر: زيارة قصيرة أم إقامة طويلة مع العائلة. الطريق الخاطئ = خطر الرفض."],
      links: [UK_FAMILY, US_FAMILY, CA_FAMILY] },
    { text: ["Step 2 — Check sponsor status: citizen/permanent resident can sponsor family; sponsor on work/student visa usually means dependant route, not family visa. UK partner route: both 18+, English, minimum income usually £29,000/year (exceptions exist).",
      "Step 2 — Sponsor ka status check karein: citizen/permanent resident family sponsor kar sakta hai; sponsor work/student visa par ho to aam tor par dependant route hota hai, family visa nahi. UK partner route: dono 18+, English, minimum income aam tor par £29,000/saal (exceptions hain).",
      "قدم 2 — اسپانسر کی حیثیت دیکھیں: شہری/مستقل رہائشی اسپانسر کر سکتا ہے؛ ورک/اسٹوڈنٹ ویزا پر ہو تو ڈیپنڈنٹ راستہ ہوتا ہے۔",
      "الخطوة 2 — تحقق من حالة الكفيل: المواطن/المقيم الدائم يمكنه الكفالة؛ من على تأشيرة عمل/دراسة فالطريق عادة للمرافقين."] },
    { text: ["Step 3 — Relationship proof: marriage certificate (attested + translated if needed), birth certificates, photos/chat/call history, sponsor passport/status, sponsor income + housing proof.",
      "Step 3 — Relationship proof: marriage certificate (attested + translation agar chahiye), birth certificates, photos/chat/call history, sponsor passport/status, sponsor income + rehaish proof.",
      "قدم 3 — رشتے کا ثبوت: نکاح نامہ (تصدیق شدہ)، پیدائش سرٹیفکیٹ، تصاویر/چیٹ، اسپانسر کی آمدنی و رہائش کا ثبوت۔",
      "الخطوة 3 — إثبات العلاقة: عقد زواج مصدّق، شهادات ميلاد، صور/محادثات، دخل الكفيل وإثبات السكن."] },
    { text: ["Step 4 — Apply on the official site yourself (UK outside-UK family visa £2,064 + healthcare surcharge may apply; US starts with Form I-130 petition; Canada sponsor signs support undertaking). Verify fees before paying.",
      "Step 4 — Official site par khud apply karein (UK outside-UK family visa £2,064 + healthcare surcharge lag sakta hai; US Form I-130 petition se shuru hota hai; Canada sponsor support undertaking sign karta hai). Fees pay karne se pehle verify karein.",
      "قدم 4 — سرکاری سائٹ پر خود اپلائی کریں۔ فیس ادائیگی سے پہلے تصدیق کریں۔",
      "الخطوة 4 — قدّم بنفسك في الموقع الرسمي. تحقق من الرسوم قبل الدفع."],
      links: [UK_FAMILY, US_FAMILY, CA_FAMILY] },
    { text: ["Step 5 — Biometrics at the official centre in your residence country; medical/English test only from approved centres listed officially. Keep receipts; track only officially.",
      "Step 5 — Residence mulk ke official centre mein biometrics; medical/English test sirf officially listed approved centres se. Receipts mehfooz; status sirf official.",
      "قدم 5 — سرکاری مرکز میں بائیومیٹرکس؛ میڈیکل/انگریزی ٹیسٹ صرف منظور شدہ مراکز سے۔",
      "الخطوة 5 — البصمات في المركز الرسمي؛ الفحص الطبي/اختبار اللغة من مراكز معتمدة رسمياً فقط."] },
    { text: ["Step 6 — Parents long stay: check Super Visa type routes (Canada: multiple-entry up to 10 years, stay up to 5 years, host income + private medical insurance + medical exam). No agent, no guarantee.",
      "Step 6 — Walidain long stay: Super Visa type routes check karein (Canada: multiple-entry 10 saal tak, stay 5 saal tak, host income + private medical insurance + medical exam). Agent nahi, guarantee nahi.",
      "قدم 6 — والدین کی طویل رہائش: سپر ویزا راستے دیکھیں۔ ایجنٹ نہیں، ضمانت نہیں۔",
      "الخطوة 6 — إقامة الوالدين الطويلة: تحقق من مسارات التأشيرة الفائقة. لا وكيل، لا ضمان."],
      links: [CA_FAMILY] },
  ],
  medical: [
    { text: ["Step 1 — Emergency first: if life is in danger, go to the nearest hospital/emergency now — visa paperwork comes later. For planned treatment, get your home doctor's referral letter (diagnosis, treatment needed).",
      "Step 1 — Emergency pehle: jaan ko khatra ho to foran qareebi hospital/emergency jayein — visa paperwork baad mein. Planned ilaaj ke liye apne doctor ka referral letter lein (bimari, ilaaj jo chahiye).",
      "قدم 1 — ایمرجنسی پہلے: جان کو خطرہ ہو تو فوراً قریبی اسپتال جائیں۔ منصوبہ بند علاج کے لیے ڈاکٹر کا ریفرل خط لیں۔",
      "الخطوة 1 — الطوارئ أولاً: اذهب لأقرب مستشفى فوراً. للعلاج المخطط احصل على خطاب إحالة من طبيبك."] },
    { text: ["Step 2 — Hospital confirmation letter from the treating hospital abroad: they accept you, treatment name, estimated cost, dates. Without this letter the medical visa case is weak.",
      "Step 2 — Bahar ke ilaaj walay hospital se confirmation letter: wo aap ko accept karte hain, ilaaj ka naam, estimated cost, dates. Is letter ke baghair medical visa case kamzor hota hai.",
      "قدم 2 — علاج کرنے والے اسپتال سے تصدیقی خط: قبولیت، علاج کا نام، تخمینی لاگت، تاریخیں۔",
      "الخطوة 2 — خطاب تأكيد من المستشفى المعالج: القبول، اسم العلاج، التكلفة التقديرية، التواريخ."],
      links: [INDIA_MED, UK_VISITOR, US_CATS] },
    { text: ["Step 3 — Money proof: bank statements showing treatment + travel + stay cost, or sponsor/insurance letter. UK private treatment: prove condition, arrangements and ability to pay with doctor letter.",
      "Step 3 — Paisay ka proof: bank statements jin se ilaaj + safar + rehaish ka kharcha saaf ho, ya sponsor/insurance letter. UK private ilaaj: bimari, arrangements aur pay karne ki salahiyat doctor letter ke saath sabit karein.",
      "قدم 3 — رقم کا ثبوت: بینک اسٹیٹمنٹ یا اسپانسر/انشورنس خط۔",
      "الخطوة 3 — إثبات المال: كشوف بنكية أو خطاب كفيل/تأمين."] },
    { text: ["Step 4 — Attendant: usually max 2 attendants with the patient (India Medical Attendant rule). Attendant applies linked to the patient's visa — same hospital letter copy.",
      "Step 4 — Attendant: aam tor par patient ke saath zyada se zyada 2 attendant (India Medical Attendant rule). Attendant patient ke visa se linked apply karta hai — wohi hospital letter copy.",
      "قدم 4 — تیماردار: عام طور پر زیادہ سے زیادہ 2۔ تیماردار مریض کے ویزا سے منسلک اپلائی کرتا ہے۔",
      "الخطوة 4 — المرافق: عادة بحد أقصى مرافقان، ويقدّم مرتبطاً بتأشيرة المريض."],
      links: [INDIA_MED] },
    { text: ["Step 5 — Fill official form yourself, pay only official fee (UK Standard Visitor £135; US B-2 US$185; Schengen normally €90 + €30,000 insurance — verify). Biometrics at official centre in residence country.",
      "Step 5 — Official form khud bharein, sirf official fees dein (UK £135; US B-2 US$185; Schengen aam tor par €90 + €30,000 insurance — verify karein). Residence mulk ke official centre mein biometrics.",
      "قدم 5 — سرکاری فارم خود بھریں، صرف سرکاری فیس دیں۔ سرکاری مرکز میں بائیومیٹرکس۔",
      "الخطوة 5 — املأ النموذج الرسمي بنفسك وادفع الرسوم الرسمية فقط. البصمات في المركز الرسمي."],
      links: [UK_VISITOR, US_CATS, SCHENGEN] },
    { text: ["Step 6 — After arrival: follow registration rules (India: register within 14 days if visa validity over 180 days). Keep hospital bills/receipts. No agent can guarantee a medical visa.",
      "Step 6 — Pohanchne ke baad: registration rules follow karein (India: visa validity 180 din se zyada ho to 14 din ke andar register). Hospital bills/receipts mehfooz rakhein. Medical visa ki guarantee koi agent nahi de sakta.",
      "قدم 6 — پہنچنے کے بعد رجسٹریشن قواعد پر عمل کریں۔ اسپتال بل/رسیدیں محفوظ رکھیں۔",
      "الخطوة 6 — بعد الوصول اتبع قواعد التسجيل. احتفظ بفواتير المستشفى."] },
  ],
  transit: [
    { text: ["Step 1 — Check your transit type: stay airside (no border control), leave airport/change airport, or land crossing. Each has different visa rules — check the exact transit country officially.",
      "Step 1 — Apni transit type check karein: airside rehna (border control nahi), airport se bahar/change, ya land crossing. Har ek ke rules alag hain — exact transit mulk officially check karein.",
      "قدم 1 — اپنی ٹرانزٹ قسم دیکھیں: ایئر سائیڈ، ہوائی اڈے سے باہر، یا زمینی۔ ہر ایک کے قواعد الگ ہیں۔",
      "الخطوة 1 — تحقق من نوع العبور: داخل المطار، مغادرة المطار، أو بري. لكل نوع قواعد مختلفة."],
      links: [UK_TRANSIT, CA_TRANSIT, SCHENGEN_ATV] },
    { text: ["Step 2 — Pakistani passport + Schengen airport: airport transit visa (Type A) is required in all Schengen states unless an exemption applies (valid Schengen/EU/EEA/Canada/Japan/US visa or qualifying residence permit, EU family member, diplomatic passport, crew).",
      "Step 2 — Pakistani passport + Schengen airport: airport transit visa (Type A) tamam Schengen states mein lazmi hai jab tak exemption na ho (valid Schengen/EU/EEA/Canada/Japan/US visa ya qualifying residence permit, EU family member, diplomatic passport, crew).",
      "قدم 2 — پاکستانی پاسپورٹ + شینگن ہوائی اڈا: ایئرپورٹ ٹرانزٹ ویزا لازم ہے جب تک چھوٹ نہ ہو۔",
      "الخطوة 2 — جواز باكستاني + مطار شنغن: تأشيرة عبور مطار لازمة ما لم يوجد إعفاء."],
      links: [SCHENGEN_ATV] },
    { text: ["Step 3 — Documents: passport, confirmed onward ticket (under 48 hours for UK Visitor in Transit £74.50 / Canada fee-exempt transit), destination visa where required, full itinerary. Over 48 hours or frequent transit may need a visitor visa instead.",
      "Step 3 — Documents: passport, confirmed onward ticket (UK Visitor in Transit £74.50 / Canada fee-exempt transit ke liye 48 ghante se kam), destination visa jahan lazmi ho, poora itinerary. 48 ghante se zyada ya bar bar transit ho to visitor visa chahiye ho sakta hai.",
      "قدم 3 — دستاویزات: پاسپورٹ، تصدیق شدہ اگلا ٹکٹ، منزل کا ویزا، مکمل سفرنامہ۔",
      "الخطوة 3 — المستندات: جواز، تذكرة متابعة مؤكدة، تأشيرة الوجهة، خط سير كامل."],
      links: [UK_TRANSIT, CA_TRANSIT] , fee: ["UK Visitor in Transit £74.50 · Canada transit fee-exempt", "UK Visitor in Transit £74.50 · Canada transit fee-exempt", "برطانیہ ٹرانزٹ £74.50 · کینیڈا ٹرانزٹ فیس معاف", "عبور بريطانيا £74.50 · عبور كندا معفى من الرسوم"], time: ["UK transit decision usually within 3 weeks; stay under 48 hours", "UK transit decision aam tor par 3 hafton mein; stay 48 ghante se kam", "برطانیہ ٹرانزٹ فیصلہ عام طور پر 3 ہفتوں میں؛ قیام 48 گھنٹے سے کم", "قرار عبور بريطانيا عادة خلال 3 أسابيع؛ الإقامة أقل من 48 ساعة"] },
    { text: ["Step 4 — Apply officially yourself before travel; airline can refuse boarding without the right transit visa. Verify fee on the official site (UK Direct Airside fee: check GOV.UK).",
      "Step 4 — Safar se pehle khud officially apply karein; sahi transit visa na ho to airline boarding rok sakti hai. Fees official site par verify karein.",
      "قدم 4 — سفر سے پہلے خود سرکاری اپلائی کریں؛ درست ٹرانزٹ ویزا نہ ہو تو ایئر لائن روک سکتی ہے۔",
      "الخطوة 4 — قدّم رسمياً بنفسك قبل السفر؛ قد ترفض شركة الطيران الصعود بدون تأشيرة عبور صحيحة."],
      links: [UK_TRANSIT, US_CATS] },
    { text: ["Step 5 — Baggage warning: collecting/rechecking baggage landside or leaving the transit area generally needs a short-stay/visitor visa, not airport transit. Confirm with airline + official page.",
      "Step 5 — Baggage warning: baggage landside lena/recheck karna ya transit area se bahar jana ho to aam tor par short-stay/visitor visa chahiye, airport transit nahi. Airline + official page se confirm karein.",
      "قدم 5 — سامان کی تنبیہ: لینڈ سائیڈ سامان لینا ہو تو عام طور پر وزٹر ویزا چاہیے۔",
      "الخطوة 5 — تحذير الأمتعة: استلام الأمتعة خارج منطقة العبور يحتاج عادة تأشيرة زيارة."] },
  ],
  study: [
    { text: ["Step 1 — Choose university + course from your options; open ONLY the university's official website from the card and confirm course, fees, deadline and entry requirements there.",
      "Step 1 — Options se university + course choose karein; card se SIRF university ki official website kholein aur course, fees, deadline aur entry requirements wahin confirm karein.",
      "قدم 1 — یونیورسٹی و کورس منتخب کریں؛ کارڈ سے صرف یونیورسٹی کی سرکاری ویب سائٹ کھول کر تصدیق کریں۔",
      "الخطوة 1 — اختر الجامعة والدورة؛ افتح موقع الجامعة الرسمي فقط من البطاقة وأكّد التفاصيل هناك."] },
    { text: ["Step 2 — Documents: transcripts/degrees (attested), passport, language test (IELTS etc. if required), SOP, recommendation letters, CV. Use the chosen-option panel below to add documents and see what is missing.",
      "Step 2 — Documents: transcripts/degrees (attested), passport, language test (IELTS waghera agar lazmi ho), SOP, recommendation letters, CV. Neeche chosen-option panel mein documents dal kar kami dekhein.",
      "قدم 2 — دستاویزات: ٹرانسکرپٹ/ڈگری، پاسپورٹ، زبان ٹیسٹ، SOP، سفارشی خطوط، CV۔",
      "الخطوة 2 — المستندات: كشوف/شهادات، جواز، اختبار لغة، خطاب غرض، خطابات توصية، سيرة ذاتية."] },
    { text: ["Step 3 — Apply on the university official portal yourself before the deadline; scholarship application is usually inside the same portal or the official scholarship page on your card.",
      "Step 3 — Deadline se pehle university ke official portal par khud apply karein; scholarship application aam tor par usi portal ya card par diye official scholarship page mein hoti hai.",
      "قدم 3 — آخری تاریخ سے پہلے یونیورسٹی کے سرکاری پورٹل پر خود اپلائی کریں۔",
      "الخطوة 3 — قدّم بنفسك في بوابة الجامعة الرسمية قبل الموعد النهائي."] },
    { text: ["Step 4 — When the offer letter arrives, accept it officially, pay only official deposit/fees to the university account shown on its official site — never to an agent's personal account.",
      "Step 4 — Offer letter aaye to officially accept karein, deposit/fees sirf university ke official site par diye account mein dein — agent ke personal account mein kabhi nahi.",
      "قدم 4 — آفر لیٹر آئے تو سرکاری قبول کریں، فیس صرف یونیورسٹی کے سرکاری اکاؤنٹ میں دیں۔",
      "الخطوة 4 — عند وصول خطاب القبول اقبل رسمياً وادفع لحساب الجامعة الرسمي فقط."] },
    { text: ["Step 5 — Student visa: apply on the destination government's official site with offer letter, funds proof, insurance; biometrics at official centre in residence country. Track only officially; no guarantee.",
      "Step 5 — Student visa: destination government ki official site par offer letter, funds proof, insurance ke saath apply karein; residence mulk ke official centre mein biometrics. Status sirf official; guarantee nahi.",
      "قدم 5 — اسٹوڈنٹ ویزا: منزل کی حکومت کی سرکاری سائٹ پر اپلائی کریں؛ بائیومیٹرکس سرکاری مرکز میں۔",
      "الخطوة 5 — تأشيرة الطالب: قدّم في موقع حكومة الوجهة الرسمي؛ البصمات في المركز الرسمي."] },
  ],
  work: [
    { text: ["Step 1 — Job offer first: work visa normally needs a real employer + contract. Verify the employer on its official company website/registry; fake job offers ask money first — that is a scam.",
      "Step 1 — Pehle job offer: work visa ke liye aam tor par asal employer + contract chahiye. Employer ko us ki official company website/registry par verify karein; fake job offers pehle paisay mangte hain — ye scam hai.",
      "قدم 1 — پہلے ملازمت کی پیشکش: ورک ویزا کے لیے اصل آجر و معاہدہ چاہیے۔ جعلی پیشکش پہلے پیسے مانگتی ہے — یہ اسکیم ہے۔",
      "الخطوة 1 — عرض العمل أولاً: تأشيرة العمل تحتاج صاحب عمل حقيقياً وعقداً. العروض المزيفة تطلب المال أولاً."] },
    { text: ["Step 2 — Documents: passport, CV, degrees/experience letters (attested if required), contract, police/medical certificates where officially required.",
      "Step 2 — Documents: passport, CV, degrees/experience letters (attested agar lazmi ho), contract, police/medical certificates jahan officially lazmi hon.",
      "قدم 2 — دستاویزات: پاسپورٹ، CV، ڈگری/تجربہ خطوط، معاہدہ، پولیس/میڈیکل سرٹیفکیٹ جہاں لازم ہو۔",
      "الخطوة 2 — المستندات: جواز، سيرة ذاتية، شهادات/خبرة، عقد، شهادات شرطة/طبية عند اللزوم."] },
    { text: ["Step 3 — Employer usually applies for work permit approval first; then you apply for the visa on the destination government's official site from your option card.",
      "Step 3 — Employer aam tor par pehle work permit approval ke liye apply karta hai; phir aap option card se destination government ki official site par visa apply karte hain.",
      "قدم 3 — آجر پہلے ورک پرمٹ منظوری لیتا ہے؛ پھر آپ سرکاری سائٹ پر ویزا اپلائی کرتے ہیں۔",
      "الخطوة 3 — صاحب العمل يطلب تصريح العمل أولاً؛ ثم تقدّم أنت للتأشيرة في الموقع الرسمي."] },
    { text: ["Step 4 — Pay only official government fees yourself; never pay an agent for a 'guaranteed job/visa'. Biometrics at official centre; track only officially.",
      "Step 4 — Sirf official government fees khud dein; 'guaranteed job/visa' ke liye agent ko kabhi paisay na dein. Official centre mein biometrics; status sirf official.",
      "قدم 4 — صرف سرکاری فیس خود دیں؛ گارنٹی شدہ نوکری/ویزا کے لیے ایجنٹ کو پیسے نہ دیں۔",
      "الخطوة 4 — ادفع الرسوم الحكومية الرسمية فقط؛ لا تدفع لوكيل مقابل وظيفة/تأشيرة مضمونة."] },
  ],
  visit: [
    { text: ["Step 1 — Plan: exact dates, cities, where you will stay (hotel booking or host invitation with address), return plan. Weak plan = weak case.",
      "Step 1 — Plan: exact dates, sheher, kahan thehrenge (hotel booking ya host invitation address ke saath), wapsi ka plan. Kamzor plan = kamzor case.",
      "قدم 1 — منصوبہ: درست تاریخیں، شہر، قیام کی جگہ، واپسی کا منصوبہ۔",
      "الخطوة 1 — الخطة: تواريخ دقيقة، مدن، مكان الإقامة، خطة العودة."],
      links: [UK_VISITOR, US_CATS, SCHENGEN] },
    { text: ["Step 2 — Documents: passport, bank statements, job/business proof + leave letter, family ties at home, hotel/flight reservation, travel insurance (Schengen at least €30,000).",
      "Step 2 — Documents: passport, bank statements, job/business proof + leave letter, ghar family ties, hotel/flight reservation, travel insurance (Schengen kam az kam €30,000).",
      "قدم 2 — دستاویزات: پاسپورٹ، بینک اسٹیٹمنٹ، ملازمت/کاروبار ثبوت، ہوٹل/پرواز بکنگ، سفری انشورنس۔",
      "الخطوة 2 — المستندات: جواز، كشوف بنكية، إثبات عمل، حجز فندق/طيران، تأمين سفر."] },
    { text: ["Step 3 — Fill official form yourself and pay only official fee (UK £135; US B-2 US$185; Schengen normally €90; Canada visitor CAD 100 + biometrics CAD 85 — verify before paying).",
      "Step 3 — Official form khud bharein aur sirf official fees dein (UK £135; US B-2 US$185; Schengen aam tor par €90; Canada visitor CAD 100 + biometrics CAD 85 — pay se pehle verify karein).",
      "قدم 3 — سرکاری فارم خود بھریں اور صرف سرکاری فیس دیں۔ ادائیگی سے پہلے تصدیق کریں۔",
      "الخطوة 3 — املأ النموذج الرسمي بنفسك وادفع الرسوم الرسمية فقط. تحقق قبل الدفع."],
      links: [UK_VISITOR, US_CATS, SCHENGEN] },
    { text: ["Step 4 — Biometrics/appointment at official centre in residence country; interview honestly (purpose, days, money, return). Track only officially. Visit visa never allows work.",
      "Step 4 — Residence mulk ke official centre mein biometrics/appointment; interview mein sach (maqsad, din, paisa, wapsi). Status sirf official. Visit visa par kaam kabhi allowed nahi.",
      "قدم 4 — سرکاری مرکز میں بائیومیٹرکس؛ انٹرویو میں سچ۔ وزٹ ویزا پر کام جائز نہیں۔",
      "الخطوة 4 — البصمات في المركز الرسمي؛ الصدق في المقابلة. تأشيرة الزيارة لا تسمح بالعمل."] },
  ],
  hajj: [
    { text: ["Step 1 — Hajj government route (Pakistan): register only on the official Pak Hajj app/portal; pay only through official 1LINK PSID. Anyone selling a 'guaranteed seat' outside is a scam.",
      "Step 1 — Hajj government route (Pakistan): sirf official Pak Hajj app/portal par register karein; payment sirf official 1LINK PSID se. Bahar 'guaranteed seat' bechne wala scam hai.",
      "قدم 1 — حج سرکاری راستہ: صرف سرکاری پاک حج ایپ/پورٹل پر رجسٹر کریں؛ ادائیگی صرف 1LINK PSID سے۔",
      "الخطوة 1 — الحج الحكومي: سجّل في بوابة الحج الرسمية فقط وادفع عبر القناة الرسمية فقط."],
      links: [PAK_HAJJ] },
    { text: ["Step 2 — Umrah: official Nusuk route or MoRA-attested operator with hotel/transport reference before visa; confirm exact route officially. Nusuk Umrah/Rawdah permits are free.",
      "Step 2 — Umrah: official Nusuk route ya MoRA-attested operator hotel/transport reference ke saath visa se pehle; exact route officially confirm karein. Nusuk Umrah/Rawdah permits free hain.",
      "قدم 2 — عمرہ: سرکاری نسک راستہ یا تصدیق شدہ آپریٹر؛ درست راستہ سرکاری تصدیق کریں۔",
      "الخطوة 2 — العمرة: طريق نسك الرسمي أو مشغّل معتمد؛ أكّد الطريق رسمياً."],
      links: [NUSUK, PAK_HAJJ] },
    { text: ["Step 3 — Hotels: check exact hotel name, walking minutes to Haram gate, room sharing (sharing/quad/triple/double) and total price in writing — see Hotels section on the Hajj & Umrah page.",
      "Step 3 — Hotels: exact hotel naam, Haram gate tak walking minutes, room sharing (sharing/quad/triple/double) aur total price likha hua lein — Hajj & Umrah page par Hotels section dekhein.",
      "قدم 3 — ہوٹل: درست نام، حرم تک پیدل منٹ، کمرہ شیئرنگ اور کل قیمت تحریری لیں۔",
      "الخطوة 3 — الفنادق: الاسم الدقيق، دقائق المشي للحرم، مشاركة الغرفة والسعر الكلي كتابة."] },
    { text: ["Step 4 — Before paying any operator, run the 'Before you pay — check' list on the Hajj & Umrah page. Never share password/OTP/bank card; we never book or take payment.",
      "Step 4 — Kisi operator ko pay karne se pehle Hajj & Umrah page par 'Before you pay — check' list chalain. Password/OTP/bank card kabhi na dein; hum booking/payment kabhi nahi karte.",
      "قدم 4 — کسی آپریٹر کو ادائیگی سے پہلے چیک لسٹ دیکھیں۔ پاس ورڈ/OTP/کارڈ کبھی نہ دیں۔",
      "الخطوة 4 — قبل الدفع لأي مشغّل راجع قائمة التحقق. لا تشارك كلمة المرور/OTP/البطاقة أبداً."] },
  ],
};


/* ------------------------------------------------------------------
   Destination-strict scoping (27 Dec 2026, Shahbaz video AGAIN:
   Family Guide still showed UK Family visa / travel.state.gov /
   canada.ca green links, Canada Super Visa text and gov.uk fee
   sources). The first fix only hid links when a destination was
   saved, and never touched the step TEXT — so UK income rules,
   Canada Super Visa and multi-country fees still showed for every
   selected country, and with no saved destination every link showed.

   Rule now, no exceptions: the Guide process shows ONLY the
   selected destination country — its steps, links, fees, times and
   sources. Any sentence/clause naming another country (or its
   currency/domain) is removed. No destination chosen = neutral
   steps with no country examples at all. No verified link for the
   selected country + category = honest empty state, never another
   country's link as an "example".
   ------------------------------------------------------------------ */
const LINK_COUNTRY: [RegExp, string][] = [
  [/gov\.uk/, "United Kingdom"], [/travel\.state\.gov/, "United States"],
  [/canada\.ca/, "Canada"], [/u\.ae/, "United Arab Emirates"],
  [/indiaingreece|gov\.in/, "India"], [/nusuk\.sa/, "Saudi Arabia"],
  [/mora\.gov\.pk/, "Pakistan"],
];
const SCHENGEN_DESTS = new Set(["Germany","France","Spain","Italy","Netherlands","Portugal","Hungary","Austria","Belgium","Czechia","Denmark","Estonia","Finland","Greece","Latvia","Lithuania","Luxembourg","Malta","Poland","Slovakia","Slovenia","Sweden","Croatia","Iceland","Norway","Switzerland","Liechtenstein","Bulgaria","Romania"]);
function linkBelongs(url: string, dest: string): boolean {
  if (!dest || dest === "any") return false;
  if (/exteriores\.gob\.es|vm\.ee/.test(url)) return SCHENGEN_DESTS.has(dest);
  const hit = LINK_COUNTRY.find(([re]) => re.test(url));
  return hit ? hit[1] === dest : false;
}

/* Country mentions in step text, all four languages + currency and
   official-domain tokens. A fragment may stay only when every
   country it mentions is allowed for the selected destination. */
const COUNTRY_TOKENS: { country: string; re: RegExp }[] = [
  { country: "United Kingdom", re: /\bUK\b|United Kingdom|British|gov\.uk|£|برطانیہ|بريطانيا/i },
  { country: "United States", re: /\bUSA?\b|United States|travel\.state\.gov|US\$|I-130|B-1|B-2|امریکا|أمريكا/i },
  { country: "Canada", re: /Canada|Canadian|canada\.ca|\bCAD\b|Super Visa|کینیڈا|كندا/i },
  { country: "Schengen", re: /Schengen|€|\bEU\b|EEA|شینگن|شنغن/i },
  { country: "India", re: /\bIndia\b|Indian|بھارت|الهند/i },
  { country: "United Arab Emirates", re: /\bUAE\b|United Arab Emirates|u\.ae|متحدہ عرب امارات|الإمارات/i },
  { country: "Saudi Arabia", re: /Saudi|nusuk\.sa|Nusuk|سعودی|السعودية/i },
  { country: "Pakistan", re: /Pakistan|Pak Hajj|mora\.gov\.pk|1LINK|PSID|MoRA|پاکستان|باكستان/i },
  { country: "Japan", re: /Japan|جاپان|اليابان/i },
  { country: "Germany", re: /Germany|German|جرمنی|ألمانيا/i },
];

function allowedCountries(door: string, dest: string): Set<string> {
  const allowed = new Set<string>();
  if (!dest || dest === "any") return allowed;
  allowed.add(dest);
  if (SCHENGEN_DESTS.has(dest)) allowed.add("Schengen");
  /* Hajj is inherently Saudi Arabia, applied for from Pakistan in
     the verified route we hold — both may show ONLY when one of
     them is the selected destination, never for e.g. China. */
  if (door === "hajj" && (dest === "Saudi Arabia" || dest === "Pakistan")) {
    allowed.add("Saudi Arabia");
    allowed.add("Pakistan");
  }
  return allowed;
}

function fragmentOk(text: string, allowed: Set<string>): boolean {
  return COUNTRY_TOKENS.every(({ country, re }) => !re.test(text) || allowed.has(country));
}

/** Remove other-country clauses inside parentheses first, so a
 *  generic sentence with a country example in brackets survives
 *  without the example. */
function cleanParentheticals(text: string, allowed: Set<string>): string {
  return text.replace(/\(([^()]*)\)/g, (_m, inner: string) => {
    const kept = inner.split(/;\s+|\s+\/\s+/).filter((f) => fragmentOk(f, allowed));
    return kept.length ? `(${kept.join("; ")})` : "";
  });
}

/** Keep only sentences/clauses that mention no other country. */
export function scopeTextToDestination(text: string, door: string, dest: string): string {
  const allowed = allowedCountries(door, dest);
  /* Semicolons outside parentheses separate clauses that may belong
     to different countries — turn them into sentence breaks so the
     kept text still reads as proper sentences. */
  let depth = 0;
  const cleaned = [...cleanParentheticals(text, allowed)].map((ch, i, arr) => {
    if (ch === "(") depth++;
    if (ch === ")") depth = Math.max(0, depth - 1);
    return ch === ";" && depth === 0 && arr[i + 1] === " " ? "." : ch;
  }).join("");
  const fragments = cleaned
    .split(/(?<=[.!?؟۔])\s+/)
    .map((f) => f.trim())
    .filter((f) => f.length > 0 && fragmentOk(f, allowed));
  return fragments.join(" ").replace(/\s+([.,;:!?؟۔])/g, "$1").replace(/\s{2,}/g, " ")
    .replace(/\. ([a-z])/g, (_m, c: string) => `. ${c.toUpperCase()}`).trim();
}

function scopeChipToDestination(text: string, door: string, dest: string): string {
  const allowed = allowedCountries(door, dest);
  return text.split(/\s*·\s*/).filter((seg) => fragmentOk(seg, allowed)).join(" · ").trim();
}

export interface ScopedStep {
  text: Quad;
  links: { label: string; url: string }[];
  fee?: Quad;
  time?: Quad;
}

/** The exact steps the Guide renders for a destination — exported
 *  so the all-countries × all-categories matrix test checks the
 *  same output the user sees, not a copy of the logic. */
export function scopedProcessSteps(door: string, dest: string): ScopedStep[] {
  const steps = PROCESS[door] ?? [];
  const scoped: ScopedStep[] = [];
  for (const s of steps) {
    const text = s.text.map((entry) => scopeTextToDestination(entry, door, dest)) as Quad;
    /* Drop a step that was entirely another country's route
       (e.g. Canada Super Visa when China is selected). */
    if ((text[0] ?? "").replace(/^(Step|قدم|الخطوة)\s*\d+\s*—?\s*/i, "").trim().length < 15) continue;
    /* Orphan remainder of another country's step (its Step label
       sentence was removed) is dropped, never shown label-less. */
    if (!/^(Step|قدم|الخطوة)\s*\d+/i.test(text[0] ?? "")) continue;
    const fee = s.fee
      ? (s.fee.map((entry) => scopeChipToDestination(entry, door, dest)) as Quad)
      : undefined;
    const time = s.time
      ? (s.time.map((entry) => scopeChipToDestination(entry, door, dest)) as Quad)
      : undefined;
    scoped.push({
      text,
      links: (s.links ?? []).filter((l) => linkBelongs(l.url, dest)),
      ...(fee && fee[0] ? { fee } : {}),
      ...(time && time[0] ? { time } : {}),
    });
  }
  /* Renumber after drops so steps always read 1, 2, 3… */
  scoped.forEach((s, i) => {
    s.text = s.text.map((entry) =>
      entry.replace(/^(Step|قدم|الخطوة)\s*\d+/i, (_m, word: string) => `${word} ${i + 1}`),
    ) as Quad;
  });
  return scoped;
}

export function ProcessSteps({ lang, door, destination }: { lang: Lang; door: string; destination?: string }) {
  const dest = destination ?? loadGlobalContext().destination;
  const hasDest = !!dest && dest !== "any";
  const steps = scopedProcessSteps(door, hasDest ? dest : "any");
  if (!steps.length) return null;
  const hasVerifiedLink = steps.some((s) => s.links.length > 0);
  return (
    <ol className="mt-3 space-y-3">
      <li className="rounded-2xl bg-[#15803d]/10 p-3 text-sm font-extrabold" role="status">
        {hasDest
          ? pick(lang, [`Selected country: ${dest} — the steps, links and fees below are for ${dest} only. No other country's route, link or fee is shown here.`,
              `Select kiya mulk: ${dest} — neeche steps, links aur fees sirf ${dest} ke hain. Doosray mulk ka route, link ya fees yahan nahi dikhaya jata.`,
              `منتخب ملک: ${dest} — نیچے قدم، لنکس اور فیس صرف اسی ملک کے ہیں۔ کسی دوسرے ملک کا راستہ، لنک یا فیس یہاں نہیں دکھایا جاتا۔`,
              `البلد المختار: ${dest} — الخطوات والروابط والرسوم أدناه لـ${dest} فقط. لا يظهر هنا مسار أو رابط أو رسم لأي بلد آخر.`])
          : pick(lang, ["No country selected yet — these are neutral steps with no country's links or fees. Choose your destination country and only that country's official links and fees will show.",
              "Abhi koi mulk select nahi — ye neutral steps hain, kisi mulk ke links ya fees nahi. Apna destination mulk choose karein, phir sirf usi mulk ke official links aur fees dikhenge.",
              "ابھی کوئی ملک منتخب نہیں — یہ غیر جانبدار قدم ہیں، کسی ملک کے لنکس یا فیس نہیں۔ اپنا منزل ملک منتخب کریں، پھر صرف اسی کے سرکاری لنکس اور فیس دکھیں گے۔",
              "لم يُختر بلد بعد — هذه خطوات محايدة بلا روابط أو رسوم لأي بلد. اختر بلد وجهتك وستظهر روابطه ورسومه الرسمية فقط."])}
      </li>
      {steps.map((s, i) => (
        <li key={i} className="flex gap-3 text-base leading-relaxed">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#15803d] text-sm font-extrabold text-white">{i + 1}</span>
          <span className="min-w-0 pt-0.5">
            {pick(lang, s.text)}
            {(s.fee || s.time) && (
              <span className="mt-2 flex flex-wrap gap-2">
                {s.fee && <span className="rounded-full bg-[#a67c1f]/15 px-3 py-1.5 text-sm font-extrabold">💷 {pick(lang, s.fee)}</span>}
                {s.time && <span className="rounded-full bg-[#15803d]/12 px-3 py-1.5 text-sm font-extrabold">⏱ {pick(lang, s.time)}</span>}
              </span>
            )}
            {s.links.map((l) => (
              <a key={l.url} href={l.url} target="_blank" rel="noreferrer"
                className="mt-1.5 flex min-h-[48px] items-center gap-2 rounded-xl border-2 border-[#15803d]/50 bg-[#15803d]/5 px-3 py-2 text-sm font-extrabold text-[#0f5a34] dark:text-emerald-300">
                <ExternalLink size={18} aria-hidden className="shrink-0" />
                <span className="break-all">{l.label}</span>
              </a>
            ))}
          </span>
        </li>
      ))}
      {hasDest && !hasVerifiedLink && (
        <li className="rounded-2xl border-2 border-[#b3261e]/40 bg-[#b3261e]/5 p-3.5 text-base font-bold leading-relaxed" role="status">
          {pick(lang, [`No verified official link for ${dest} in this category is loaded in these steps yet — so we show none, rather than another country's link. Use the official ${dest} government / embassy website (type its address yourself, or open it from your option card below if one is shown there) and confirm the route, fee and documents there before paying anyone.`,
            `${dest} ke liye is category ka verified official link in steps mein abhi load nahi hai — is liye koi link nahi dikhaya, doosray mulk ka link bhi nahi. Official ${dest} government / embassy website use karein (address khud type karein, ya neeche option card mein ho to wahan se kholein) aur kisi ko pay karne se pehle route, fees aur documents wahin confirm karein.`,
            `${dest} کے لیے اس زمرے کا تصدیق شدہ سرکاری لنک ان قدموں میں ابھی لوڈ نہیں ہے — اس لیے کوئی لنک نہیں دکھایا، کسی دوسرے ملک کا بھی نہیں۔ سرکاری ${dest} حکومت / سفارت خانہ ویب سائٹ استعمال کریں اور کسی کو ادائیگی سے پہلے راستہ، فیس اور دستاویزات وہیں تصدیق کریں۔`,
            `لا رابط رسمي موثّق لـ${dest} في هذه الفئة محمّل في هذه الخطوات بعد — لذا لا نعرض أي رابط، ولا رابط بلد آخر. استخدم موقع حكومة/سفارة ${dest} الرسمي وأكّد المسار والرسوم والمستندات هناك قبل الدفع لأي أحد.`])}
        </li>
      )}
      <li className="pt-1 text-sm font-semibold leading-relaxed text-[var(--dim)]">
        {hasDest
          ? pick(lang, [`Fees and times change — always verify them on the official ${dest} page for this route before paying. Guidance only, no guarantee.`,
              `Fees aur time badalte hain — pay karne se pehle is route ke liye official ${dest} page par hamesha verify karein. Sirf guidance, guarantee nahi.`,
              `فیس اور وقت بدلتے ہیں — ادائیگی سے پہلے اس راستے کے لیے سرکاری ${dest} صفحے پر ہمیشہ تصدیق کریں۔ صرف رہنمائی، ضمانت نہیں۔`,
              `الرسوم والأوقات تتغير — تحقق دائماً في صفحة ${dest} الرسمية لهذا المسار قبل الدفع. إرشاد فقط، لا ضمان.`])
          : pick(lang, ["Fees and times depend on the destination country — choose your country to see only its official figures. Guidance only, no guarantee.",
              "Fees aur time destination mulk par depend karte hain — apna mulk choose karein taake sirf usi ke official figures dikhen. Sirf guidance, guarantee nahi.",
              "فیس اور وقت منزل ملک پر منحصر ہیں — اپنا ملک منتخب کریں تاکہ صرف اسی کے سرکاری اعداد دکھیں۔ صرف رہنمائی، ضمانت نہیں۔",
              "الرسوم والأوقات تعتمد على بلد الوجهة — اختر بلدك لترى أرقامه الرسمية فقط. إرشاد فقط، لا ضمان."])}
      </li>
    </ol>
  );
}
