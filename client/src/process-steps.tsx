// Guide process steps — destination-strict by construction
// (27 Dec 2026, owner repeated fault: China selected, UK/Canada/US/
// Schengen text, fees, sources and statistics still showed).
//
// Root fix: there is NO generic multi-country step list any more.
// Steps are generated for the ONE selected destination only:
//   - a country with a verified route in this file gets its own
//     steps, its own official links and its own fees;
//   - every other country gets neutral steps naming only that
//     country, with an honest "no verified official link loaded
//     yet" state — never another country's route as an example.
// Origin (residence/passport) is passed in only where the route
// itself depends on it (Hajj government scheme). The rendered-text
// matrix test (tests/guide-country-scope.test.ts) scans every
// destination x category, plus origin x destination combinations,
// for third-country names, fees, domains and sources.
import { ExternalLink } from "lucide-react";
import { pick, type Lang, type Quad } from "./i18n";
import { COUNTRIES } from "./visa-data";
import { loadGlobalContext } from "./global-flow";
import { DeadlineFeeBox, genericDeadlineFee } from "./deadline-fee";
import { StructuredText } from "./structured-text";

export interface ScopedStep {
  text: Quad;
  links: { label: string; url: string }[];
  fee?: Quad;
  time?: Quad;
}

type Link = { label: string; url: string };

const UK_VISITOR: Link = { label: "gov.uk — Standard Visitor (business, family visit, medical, transit)", url: "https://www.gov.uk/standard-visitor/print" };
const UK_FAMILY: Link = { label: "gov.uk — UK Family visa", url: "https://www.gov.uk/uk-family-visa" };
const UK_TRANSIT: Link = { label: "gov.uk — Transit visa", url: "https://www.gov.uk/transit-visa/print" };
const US_CATS: Link = { label: "travel.state.gov — All visa categories (B-1 business, B-2 medical/visit, C transit)", url: "https://travel.state.gov/content/travel/en/us-visas/visa-information-resources/all-visa-categories.html" };
const US_FAMILY: Link = { label: "travel.state.gov — Family immigration", url: "https://travel.state.gov/content/travel/en/us-visas/immigrate/family-immigration.html" };
const CA_FAMILY: Link = { label: "canada.ca — Family class", url: "https://www.canada.ca/en/immigration-refugees-citizenship/corporate/publications-manuals/operational-bulletins-manuals/permanent-residence/non-economic-classes/family-class-persons.html" };
const CA_TRANSIT: Link = { label: "canada.ca — Transit visa (fee-exempt, under 48 hours)", url: "https://www.canada.ca/en/immigration-refugees-citizenship/corporate/publications-manuals/operational-bulletins-manuals/temporary-residents/foreign-workers/unique-situations/transit-visa.html" };
const SCHENGEN: Link = { label: "exteriores.gob.es — Schengen visa (business, family, medical, transit)", url: "https://www.exteriores.gob.es/Consulados/losangeles/en/ServiciosConsulares/Paginas/Consular/Visados-Schengen.aspx" };
const SCHENGEN_ATV: Link = { label: "vm.ee — Schengen airport transit visa (Type A)", url: "https://vm.ee/en/consular-visa-and-travel-information/visa-information/application-schengen-visa" };
const INDIA_MED: Link = { label: "indiaingreece.gov.in — Medical & Medical Attendant visa (official example)", url: "https://www.indiaingreece.gov.in/page/medical-and-medical-attendant-visa/" };
const UAE_LINK: Link = { label: "u.ae — Where to apply for entry permits or visas", url: "https://u.ae/en/information-and-services/visa-and-emirates-id/Apply-and-track-visa/where-to-apply-for-entry-permits-or-visas" };
const PAK_HAJJ: Link = { label: "hajj.mora.gov.pk — Official Pak Hajj portal", url: "https://hajj.mora.gov.pk/login" };
const NUSUK: Link = { label: "nusuk.sa — Official Umrah visa", url: "https://www.nusuk.sa/en/umrah-visa/" };
/* China official route, verified 27 Dec 2026 on Chinese government
   pages: the MFA consular online application portal, and the
   Chinese Embassy visa instructions dated 7 Dec 2026 (Q1/Q2 family
   reunion, S1/S2 dependants, residence permit within 30 days). */
export const CHINA_APPLY: Link = { label: "consular.mfa.gov.cn — China Online Visa Application (official, apply yourself)", url: "https://consular.mfa.gov.cn/VISA/" };
export const CHINA_INSTRUCTIONS: Link = { label: "china-embassy.gov.cn — Instructions for Applying for a Visa to China, Q1/Q2/S1/S2 (official, dated 7 Dec 2026)", url: "https://se.china-embassy.gov.cn/eng/lsfw_0/swe123/202303/t20230314_11041349.htm" };
/* Denmark Work/SIRI official pages, verified 28 Dec 2026 (see
   DATA-PLAN): the SIRI announcement of the new Collective Agreement
   Scheme from 1 Jan 2027, plus the official Pay Limit and
   Supplementary Pay Limit scheme pages. 2027 amounts were announced
   by SIRI in Dec 2026; official application pages launch 1 Jan 2027,
   so every step says confirm there before applying. */
const DK_SIRI_NEWS: Link = { label: "nyidanmark.dk — SIRI: new Collective Agreement Scheme from 1 January 2027 (official)", url: "https://www.nyidanmark.dk/en-GB/News-Front-Page/2026/10/New-work-scheme-at-SIRI-per-1-January-2027" };
const DK_PAY_LIMIT: Link = { label: "nyidanmark.dk — Pay Limit Scheme (official SIRI rules and fee)", url: "https://www.nyidanmark.dk/en-GB/Applying/Work/Pay-limit-scheme" };
const DK_SUPPLEMENTARY: Link = { label: "nyidanmark.dk — Supplementary Pay Limit Scheme (official SIRI rules)", url: "https://www.nyidanmark.dk/en-GB/Applying/Work/Beloebsordningerne/Supplementary%20Pay%20Limit%20scheme" };
/* 2027 threshold updates (29 Dec 2026): Germany EU Blue Card,
   Netherlands Highly Skilled Migrant / EU Blue Card, and the UK
   Graduate visa each get dedicated Work Guide steps naming only
   their own country, figures and official link. */
const DE_BLUE_CARD: Link = { label: "make-it-in-germany.com — EU Blue Card (Federal Government)", url: "https://www.make-it-in-germany.com/en/visa-recognition/visa-types/eu-blue-card" };
const NL_IND_AMOUNTS: Link = { label: "ind.nl — Required amounts: income requirements (official IND)", url: "https://ind.nl/en/required-amounts-income-requirements" };
const UK_GRADUATE: Link = { label: "gov.uk — Graduate visa (official GOV.UK)", url: "https://www.gov.uk/graduate-visa" };

export const SCHENGEN_DESTS = new Set(["Germany", "France", "Spain", "Italy", "Netherlands", "Portugal", "Hungary", "Austria", "Belgium", "Czechia", "Denmark", "Estonia", "Finland", "Greece", "Latvia", "Lithuania", "Luxembourg", "Malta", "Poland", "Slovakia", "Slovenia", "Sweden", "Croatia", "Iceland", "Norway", "Switzerland", "Liechtenstein", "Bulgaria", "Romania"]);

const q = (en: string, ur: string, urdu: string, ar: string): Quad => [en, ur, urdu, ar];
const step = (n: number, text: Quad, links: Link[] = [], fee?: Quad, time?: Quad): ScopedStep => ({
  text: text.map((entry, i) => `${["Step", "Step", "قدم", "الخطوة"][i]} ${n} — ${entry}`) as Quad,
  links,
  ...(fee ? { fee } : {}),
  ...(time ? { time } : {}),
});

/* ---------------- Neutral steps: only the selected country ------- */
function neutralSteps(door: string, dest: string): ScopedStep[] {
  const d = dest || "your destination country";
  const apply = q(
    `Apply only through the official ${d} government / embassy / consulate channel for the country where you live. Create your own account there; never give your password or OTP to anyone, and pay only the fee shown inside the official portal — never to a personal account or agent.`,
    `Sirf official ${d} government / embassy / consulate channel se apply karein, apne rehne walay mulk se. Wahan apna account khud banayein; password ya OTP kisi ko na dein, aur sirf official portal mein dikhne wali fees dein — personal account ya agent ko kabhi nahi.`,
    `صرف سرکاری ${d} حکومت / سفارت خانہ / قونصل خانہ چینل سے اپلائی کریں، اپنے رہائشی ملک سے۔ وہاں اپنا اکاؤنٹ خود بنائیں؛ پاس ورڈ یا OTP کسی کو نہ دیں، اور صرف سرکاری پورٹل میں دکھنے والی فیس دیں۔`,
    `قدّم فقط عبر قناة حكومة/سفارة/قنصلية ${d} الرسمية في بلد إقامتك. أنشئ حسابك بنفسك هناك؛ لا تعطِ كلمة المرور أو OTP لأحد، وادفع فقط الرسوم الظاهرة داخل البوابة الرسمية.`);
  const finish = q(
    `Give biometrics / attend the appointment only at the official centre, keep every receipt, and track the decision only on the official ${d} website. Nobody can guarantee a visa — never pay for a guarantee.`,
    `Biometrics / appointment sirf official centre mein dein, har receipt mehfooz rakhein, aur faisla sirf official ${d} website par check karein. Visa ki guarantee koi nahi de sakta — guarantee ke paisay kabhi na dein.`,
    `بائیو میٹرکس / اپائنٹمنٹ صرف سرکاری مرکز میں دیں، ہر رسید محفوظ رکھیں، اور فیصلہ صرف سرکاری ${d} ویب سائٹ پر چیک کریں۔ ویزا کی ضمانت کوئی نہیں دے سکتا۔`,
    `أعطِ البصمات / احضر الموعد في المركز الرسمي فقط، واحتفظ بكل إيصال، وتتبّع القرار في موقع ${d} الرسمي فقط. لا أحد يضمن تأشيرة.`);
  const byDoor: Record<string, Quad[]> = {
    family: [
      q(`Decide first: a short visit to family in ${d}, or living together long-term in ${d}. A short visit is a visitor route; living together is a family/spouse residence or sponsorship route. The wrong route is a refusal risk.`,
        `Pehle faisla karein: ${d} mein family se short visit, ya ${d} mein long-term saath rehna. Short visit visitor route hai; saath rehna family/spouse residence ya sponsorship route hai. Ghalat route refusal ka risk hai.`,
        `پہلے فیصلہ کریں: ${d} میں خاندان سے مختصر ملاقات، یا ${d} میں طویل مدتی ساتھ رہنا۔ مختصر ملاقات وزٹر راستہ ہے؛ ساتھ رہنا خاندان/شریک حیات رہائش یا اسپانسرشپ راستہ ہے۔`,
        `قرر أولاً: زيارة قصيرة للعائلة في ${d}، أم العيش معاً طويلاً في ${d}. الزيارة القصيرة مسار زائر؛ والعيش معاً مسار إقامة/كفالة عائلة/زوج.`),
      q(`Check your family member's status in ${d}: a citizen / permanent resident usually sponsors through the family route; a family member on a work or student visa usually means a dependant route instead. Confirm which route ${d} gives for your exact relationship on the official ${d} page.`,
        `${d} mein family member ka status check karein: citizen / permanent resident aam tor par family route se sponsor karta hai; work ya student visa par ho to aam tor par dependant route hota hai. Apne exact rishtay ke liye ${d} konsa route deta hai, official ${d} page par confirm karein.`,
        `${d} میں خاندان کے فرد کی حیثیت چیک کریں: شہری / مستقل رہائشی عام طور پر خاندانی راستے سے اسپانسر کرتا ہے؛ ورک یا اسٹوڈنٹ ویزا پر ہو تو عام طور پر ڈیپنڈنٹ راستہ ہوتا ہے۔`,
        `تحقق من وضع فرد عائلتك في ${d}: المواطن/المقيم الدائم يكفل عادة عبر مسار العائلة؛ ومن على تأشيرة عمل/دراسة فالمسار عادة للمرافقين.`),
      q(`Prepare relationship proof: marriage certificate for a spouse, birth certificates for parents/children, family registration where asked, your family member's status proof in ${d}, invitation and host address, and income/housing proof where the ${d} route asks. Attest and translate only where ${d} officially asks.`,
        `Rishta saboot tayyar karein: spouse ke liye marriage certificate, walidain/bachon ke birth certificates, jahan manga jaye family registration, ${d} mein family member ka status saboot, invitation aur host address, aur jahan ${d} route mange income/housing saboot. Attestation/translation sirf jahan ${d} officially mange.`,
        `رشتہ ثبوت تیار کریں: شریک حیات کے لیے شادی سرٹیفکیٹ، والدین/بچوں کے پیدائش سرٹیفکیٹس، ${d} میں خاندان کے فرد کی حیثیت کا ثبوت، دعوت اور میزبان پتہ۔`,
        `جهّز إثبات العلاقة: شهادة زواج للزوج، شهادات ميلاد للوالدين/الأطفال، إثبات وضع فرد عائلتك في ${d}، الدعوة وعنوان المضيف.`),
      apply, finish,
    ],
    business: [
      q(`Confirm your activity in ${d} is a business visit: meetings, conference, interview, negotiating/signing deals, trade fair to promote (not sell), training. Paid work for a company in ${d} needs a work route, not a business visit.`,
        `Confirm karein ${d} mein aap ki activity business visit hai: meetings, conference, interview, deal negotiate/sign, trade fair mein promote (bechna nahi), training. ${d} ki company ke liye paid kaam ho to work route chahiye.`,
        `تصدیق کریں ${d} میں آپ کی سرگرمی کاروباری وزٹ ہے: میٹنگ، کانفرنس، انٹرویو، معاہدہ، تجارتی میلہ۔ ${d} کی کمپنی کے لیے معاوضہ والا کام ہو تو ورک راستہ چاہیے۔`,
        `أكّد أن نشاطك في ${d} زيارة أعمال: اجتماعات، مؤتمر، مقابلة، تفاوض/توقيع، معرض تجاري. العمل المدفوع لشركة في ${d} يحتاج مسار عمل.`),
      q(`Get the invitation letter from the host company in ${d}: company letterhead, signed/stamped, your name, purpose, exact dates, host name/address/contact and who pays. Without an invitation the case is weak.`,
        `${d} ki host company se invitation letter lein: company letterhead, sign/stamp, aap ka naam, maqsad, exact dates, host naam/address/contact aur kon pay karega. Invitation ke baghair case kamzor hota hai.`,
        `${d} کی میزبان کمپنی سے دعوت نامہ لیں: لیٹر ہیڈ، دستخط/مہر، آپ کا نام، مقصد، درست تاریخیں، میزبان نام/پتہ۔`,
        `احصل على خطاب الدعوة من الشركة المضيفة في ${d}: ترويسة الشركة، توقيع/ختم، اسمك، الغرض، التواريخ الدقيقة، اسم المضيف وعنوانه.`),
      q(`Prepare documents: passport, your company/employer letter (role, salary, leave approval), business registration/tax papers, bank statements, hotel and flight reservation, and travel insurance where ${d} requires it.`,
        `Documents tayyar karein: passport, apni company/employer letter (role, salary, leave approval), business registration/tax papers, bank statements, hotel aur flight reservation, aur jahan ${d} mange travel insurance.`,
        `دستاویزات تیار کریں: پاسپورٹ، اپنی کمپنی/آجر خط، کاروباری رجسٹریشن، بینک اسٹیٹمنٹ، ہوٹل و پرواز بکنگ۔`,
        `جهّز المستندات: جواز السفر، خط شركتك/صاحب عملك، تسجيل النشاط، كشوف بنكية، حجز فندق وطيران.`),
      apply, finish,
    ],
    medical: [
      q(`Emergency first: if life is in danger, go to the nearest hospital/emergency now — visa paperwork comes later. For planned treatment in ${d}, get your home doctor's referral letter (diagnosis and treatment needed).`,
        `Emergency pehle: jaan ko khatra ho to foran qareebi hospital/emergency jayein — visa paperwork baad mein. ${d} mein planned ilaaj ke liye apne doctor ka referral letter lein (bimari aur ilaaj jo chahiye).`,
        `ایمرجنسی پہلے: جان کو خطرہ ہو تو فوراً قریبی اسپتال جائیں۔ ${d} میں منصوبہ بند علاج کے لیے ڈاکٹر کا ریفرل خط لیں۔`,
        `الطوارئ أولاً: اذهب لأقرب مستشفى فوراً. للعلاج المخطط في ${d} احصل على خطاب إحالة من طبيبك.`),
      q(`Get the hospital confirmation letter from the treating hospital in ${d}: they accept you, treatment name, estimated cost and dates. Without this letter a medical case for ${d} is weak.`,
        `${d} ke ilaaj walay hospital se confirmation letter lein: wo aap ko accept karte hain, ilaaj ka naam, estimated cost aur dates. Is letter ke baghair ${d} medical case kamzor hota hai.`,
        `${d} کے علاج کرنے والے اسپتال سے تصدیقی خط لیں: قبولیت، علاج کا نام، تخمینی لاگت، تاریخیں۔`,
        `احصل على خطاب تأكيد من المستشفى المعالج في ${d}: القبول، اسم العلاج، التكلفة التقديرية، التواريخ.`),
      q(`Prepare money proof for treatment + travel + stay in ${d} (bank statements, sponsor or insurance letter), your medical records, and companion documents if someone travels with you. ${d} sets how many attendants are allowed — confirm on the official ${d} page.`,
        `${d} mein ilaaj + safar + stay ke paisay ka proof tayyar karein (bank statements, sponsor ya insurance letter), medical records, aur saath janay walay ke documents. Kitne attendant allowed hain, ${d} tay karta hai — official ${d} page par confirm karein.`,
        `${d} میں علاج + سفر + قیام کے پیسے کا ثبوت تیار کریں، طبی ریکارڈز، اور ساتھ جانے والے کی دستاویزات۔`,
        `جهّز إثبات مال العلاج + السفر + الإقامة في ${d}، والسجلات الطبية، ومستندات المرافق إن سافر معك.`),
      apply, finish,
    ],
    transit: [
      q(`Check your transit type in ${d}: stay airside inside the airport transit area, leave the airport / change airport, or pass through by land. Each has different rules — confirm the exact rule for your passport on the official ${d} page and with your airline before you fly.`,
        `${d} mein apni transit type check karein: airport transit area ke andar rehna, airport se bahir jana / airport change, ya land se guzarna. Har ek ke rules alag hain — apne passport ke liye exact rule official ${d} page aur airline se confirm karein.`,
        `${d} میں اپنی ٹرانزٹ قسم چیک کریں: ایئرپورٹ ٹرانزٹ ایریا کے اندر رہنا، ایئرپورٹ سے باہر جانا، یا زمینی گزرنا۔ ہر ایک کے قواعد الگ ہیں۔`,
        `تحقق من نوع عبورك في ${d}: البقاء داخل منطقة العبور، مغادرة المطار، أو المرور براً. لكل نوع قواعد مختلفة.`),
      q(`Prepare documents: passport, confirmed onward ticket, destination visa where required, and your full itinerary. Collecting baggage landside or leaving the transit area in ${d} generally needs a stronger visa than airside transit.`,
        `Documents tayyar karein: passport, confirmed onward ticket, jahan lazmi ho destination visa, aur poora itinerary. ${d} mein baggage landside lena ya transit area se bahir jana ho to aam tor par mazboot visa chahiye.`,
        `دستاویزات تیار کریں: پاسپورٹ، تصدیق شدہ اگلا ٹکٹ، منزل کا ویزا، مکمل سفرنامہ۔`,
        `جهّز المستندات: جواز، تذكرة متابعة مؤكدة، تأشيرة الوجهة إن لزمت، خط سير كامل.`),
      apply, finish,
    ],
    study: [
      q(`Choose the university and course in ${d} from your options, then open only that university's official website from the card and confirm course, fees, deadline and entry requirements there.`,
        `${d} mein university aur course options se choose karein, phir card se sirf us university ki official website khol kar course, fees, deadline aur entry requirements wahin confirm karein.`,
        `${d} میں یونیورسٹی و کورس منتخب کریں، پھر کارڈ سے صرف اس یونیورسٹی کی سرکاری ویب سائٹ کھول کر تصدیق کریں۔`,
        `اختر الجامعة والدورة في ${d}، ثم افتح موقع تلك الجامعة الرسمي فقط من البطاقة وأكّد التفاصيل هناك.`),
      q(`Prepare documents: transcripts/degrees (attested where asked), passport, language test if required, statement of purpose, recommendation letters and CV.`,
        `Documents tayyar karein: transcripts/degrees (jahan manga jaye attested), passport, language test agar lazmi ho, statement of purpose, recommendation letters aur CV.`,
        `دستاویزات تیار کریں: ٹرانسکرپٹ/ڈگری، پاسپورٹ، زبان ٹیسٹ، خطاب غرض، سفارشی خطوط، CV۔`,
        `جهّز المستندات: كشوف/شهادات، جواز، اختبار لغة إن لزم، خطاب غرض، خطابات توصية، سيرة ذاتية.`),
      q(`Apply on the university's official portal yourself before the deadline. When the offer letter arrives, accept it officially and pay only to the university account shown on its official site.`,
        `Deadline se pehle university ke official portal par khud apply karein. Offer letter aaye to officially accept karein aur payment sirf university ke official site par diye account mein karein.`,
        `آخری تاریخ سے پہلے یونیورسٹی کے سرکاری پورٹل پر خود اپلائی کریں۔ آفر لیٹر آئے تو سرکاری قبول کریں۔`,
        `قدّم بنفسك في بوابة الجامعة الرسمية قبل الموعد النهائي. عند وصول خطاب القبول اقبل رسمياً.`),
      q(`Then apply for the ${d} student visa on the official ${d} government site with your offer letter, funds proof and insurance, and give biometrics at the official centre in your country of residence.`,
        `Phir official ${d} government site par offer letter, funds proof aur insurance ke saath ${d} student visa apply karein, aur rehne walay mulk ke official centre mein biometrics dein.`,
        `پھر سرکاری ${d} حکومت سائٹ پر آفر لیٹر، فنڈز ثبوت اور انشورنس کے ساتھ اسٹوڈنٹ ویزا اپلائی کریں۔`,
        `ثم قدّم لتأشيرة طالب ${d} في موقع حكومة ${d} الرسمي مع خطاب القبول وإثبات الأموال والتأمين.`),
      finish,
    ],
    work: [
      q(`Job offer first: a work route for ${d} normally needs a real employer in ${d} and a contract. Verify the employer on its official company website/registry. A fake job offer asks for money first — that is a scam.`,
        `Pehle job offer: ${d} work route ke liye aam tor par ${d} mein asal employer aur contract chahiye. Employer ko us ki official company website/registry par verify karein. Fake job offer pehle paisay mangta hai — ye scam hai.`,
        `پہلے ملازمت کی پیشکش: ${d} ورک راستے کے لیے عام طور پر اصل آجر و معاہدہ چاہیے۔ جعلی پیشکش پہلے پیسے مانگتی ہے — یہ اسکیم ہے۔`,
        `عرض العمل أولاً: مسار عمل ${d} يحتاج عادة صاحب عمل حقيقياً في ${d} وعقداً. العرض المزيف يطلب المال أولاً.`),
      q(`Prepare documents: passport, CV, degrees/experience letters (attested where required), contract, and police/medical certificates where ${d} officially requires them.`,
        `Documents tayyar karein: passport, CV, degrees/experience letters (jahan lazmi ho attested), contract, aur police/medical certificates jahan ${d} officially mange.`,
        `دستاویزات تیار کریں: پاسپورٹ، CV، ڈگری/تجربہ خطوط، معاہدہ، پولیس/میڈیکل سرٹیفکیٹ جہاں لازم ہو۔`,
        `جهّز المستندات: جواز، سيرة ذاتية، شهادات/خبرة، عقد، شهادات شرطة/طبية عند اللزوم.`),
      q(`The employer in ${d} usually applies for work-permit approval first; then you apply for the ${d} work visa on the official ${d} government site from your option card.`,
        `${d} ka employer aam tor par pehle work permit approval ke liye apply karta hai; phir aap option card se official ${d} government site par ${d} work visa apply karte hain.`,
        `${d} کا آجر پہلے ورک پرمٹ منظوری لیتا ہے؛ پھر آپ سرکاری ${d} حکومت سائٹ پر ویزا اپلائی کرتے ہیں۔`,
        `صاحب العمل في ${d} يطلب تصريح العمل أولاً؛ ثم تقدّم أنت لتأشيرة عمل ${d} في موقع حكومة ${d} الرسمي.`),
      apply, finish,
    ],
    visit: [
      q(`Plan your ${d} visit: exact dates, cities, where you will stay (hotel booking or host invitation with address) and your return plan. A weak plan makes a weak case.`,
        `Apna ${d} visit plan karein: exact dates, sheher, kahan thehrenge (hotel booking ya host invitation address ke saath) aur wapsi ka plan. Kamzor plan kamzor case banata hai.`,
        `اپنا ${d} وزٹ منصوبہ بنائیں: درست تاریخیں، شہر، قیام کی جگہ، واپسی کا منصوبہ۔`,
        `خطط لزيارتك إلى ${d}: تواريخ دقيقة، مدن، مكان الإقامة، خطة العودة.`),
      q(`Prepare documents: passport, bank statements, job/business/study proof and leave letter, family ties at home, hotel/flight reservation, and travel insurance where ${d} requires it.`,
        `Documents tayyar karein: passport, bank statements, job/business/study proof aur leave letter, ghar family ties, hotel/flight reservation, aur jahan ${d} mange travel insurance.`,
        `دستاویزات تیار کریں: پاسپورٹ، بینک اسٹیٹمنٹ، ملازمت/کاروبار/تعلیم ثبوت، ہوٹل/پرواز بکنگ۔`,
        `جهّز المستندات: جواز، كشوف بنكية، إثبات عمل/دراسة، حجز فندق/طيران، تأمين سفر إن لزم.`),
      apply,
      q(`Attend biometrics/interview honestly: purpose, days, money and return plan. A visit visa for ${d} never allows work in ${d}.`,
        `Biometrics/interview mein sach batayein: maqsad, din, paisa aur wapsi plan. ${d} visit visa par ${d} mein kaam kabhi allowed nahi.`,
        `بائیو میٹرکس/انٹرویو میں سچ بتائیں: مقصد، دن، پیسہ اور واپسی منصوبہ۔ ${d} وزٹ ویزا پر کام جائز نہیں۔`,
        `في البصمات/المقابلة كن صادقاً: الغرض، الأيام، المال، خطة العودة. تأشيرة زيارة ${d} لا تسمح بالعمل في ${d}.`),
      finish,
    ],
    hajj: [
      q(`Hajj/Umrah travel is to Saudi Arabia. If ${d} is selected as the destination, change the destination above to Saudi Arabia so only the Saudi Arabia route shows.`,
        `Hajj/Umrah ka safar Saudi Arabia ka hota hai. Agar destination ${d} select hai to oopar destination Saudi Arabia kar dein taake sirf Saudi Arabia ka route dikhe.`,
        `حج/عمرہ کا سفر سعودی عرب کا ہوتا ہے۔ اگر منزل ${d} منتخب ہے تو اوپر منزل سعودی عرب کر دیں۔`,
        `سفر الحج/العمرة إلى السعودية. إن كانت الوجهة المختارة ${d} فغيّر الوجهة أعلاه إلى السعودية.`),
    ],
  };
  const texts = byDoor[door] ?? byDoor.visit!;
  return texts.map((text, i) => step(i + 1, text));
}

/* ---------------- China: verified official route ------------------ */
function chinaSteps(door: string): ScopedStep[] {
  const applyOnline = q(
    "Apply yourself on the official China Online Visa Application portal below: register with your own email, choose the Chinese embassy/consulate for the country where you live, fill the form and upload your documents for online review. After online approval, submit your passport and originals where the portal tells you, then collect the visa and pay only the official fee there.",
    "Neeche official China Online Visa Application portal par khud apply karein: apni email se register karein, apne rehne walay mulk ki Chinese embassy/consulate choose karein, form bharein aur documents upload kar ke online review ke liye bhejein. Online approval ke baad passport aur originals wahan jama karein jahan portal bataye, phir visa lein aur sirf official fees wahin dein.",
    "نیچے سرکاری چائنا آن لائن ویزا پورٹل پر خود اپلائی کریں: اپنی ای میل سے رجسٹر کریں، اپنے رہائشی ملک کی چینی سفارت خانہ/قونصل خانہ منتخب کریں، فارم بھریں اور دستاویزات اپ لوڈ کریں۔ آن لائن منظوری کے بعد پاسپورٹ اور اصل دستاویزات جمع کریں۔",
    "قدّم بنفسك في بوابة طلب تأشيرة الصين الرسمية أدناه: سجّل ببريدك، اختر سفارة/قنصلية الصين في بلد إقامتك، املأ النموذج وارفع مستنداتك للمراجعة. بعد الموافقة قدّم جوازك والأصول حيث تخبرك البوابة.");
  const basic = q(
    "Basic documents for every China visa: passport valid 6+ months with blank visa pages, completed online application form, recent white-background photo, and proof of legal stay if you apply outside your passport country.",
    "Har China visa ke basic documents: passport 6+ mahinay valid khali visa pages ke saath, mukammal online application form, recent white-background photo, aur agar passport walay mulk se bahir apply karein to legal stay ka proof.",
    "ہر چائنا ویزا کی بنیادی دستاویزات: پاسپورٹ 6+ مہینے کارآمد، مکمل آن لائن فارم، حالیہ سفید پس منظر تصویر۔",
    "المستندات الأساسية لكل تأشيرة صين: جواز صالح 6+ أشهر، نموذج إلكتروني مكتمل، صورة حديثة بخلفية بيضاء.");
  const links = [CHINA_APPLY, CHINA_INSTRUCTIONS];
  if (door === "family") return [
    step(1, q(
      "China family route — first check WHO is in China. Family member is a Chinese citizen or has Chinese permanent residence: Q1 for family reunion over 180 days, Q2 for visiting relatives up to 180 days. Family member is a foreigner working or studying in China: S1 for spouse/parents/children under 18/parents-in-law over 180 days, S2 for family visit up to 180 days.",
      "China family route — pehle dekhein China mein KON hai. Family member Chinese citizen hai ya us ke paas Chinese permanent residence hai: Q1 family reunion 180 din se zyada, Q2 relatives visit 180 din tak. Family member China mein kaam ya study karne wala foreigner hai: S1 spouse/walidain/18 se kam bachay/sasural walidain ke liye 180 din se zyada, S2 family visit 180 din tak.",
      "چائنا خاندانی راستہ — پہلے دیکھیں چین میں کون ہے۔ خاندان کا فرد چینی شہری ہے یا اس کے پاس چینی مستقل رہائش ہے: Q1 خاندانی ملاپ 180 دن سے زیادہ، Q2 رشتہ داروں کی ملاقات 180 دن تک۔ خاندان کا فرد چین میں کام یا تعلیم کرنے والا غیر ملکی ہے: S1 شریک حیات/والدین/18 سے کم بچوں کے لیے 180 دن سے زیادہ، S2 خاندانی ملاقات 180 دن تک۔",
      "مسار عائلة الصين — تحقق أولاً ممن في الصين. فرد العائلة مواطن صيني أو لديه إقامة دائمة صينية: Q1 للم شمل العائلة أكثر من 180 يوماً، Q2 لزيارة الأقارب حتى 180 يوماً. فرد العائلة أجنبي يعمل أو يدرس في الصين: S1 للزوج/الوالدين/الأطفال دون 18 أكثر من 180 يوماً، S2 لزيارة العائلة حتى 180 يوماً."), links),
    step(2, q(
      "Invitation letter from your family member in China: your name, date of birth and passport number; purpose, arrival/departure dates, where you will live in China, your relationship and who pays; and the inviter's name, phone, address and signature.",
      "China mein family member ka invitation letter: aap ka naam, date of birth aur passport number; maqsad, arrival/departure dates, China mein kahan rahenge, aap ka rishta aur kon pay karega; aur bulane walay ka naam, phone, address aur signature.",
      "چین میں خاندان کے فرد کا دعوت نامہ: آپ کا نام، تاریخ پیدائش اور پاسپورٹ نمبر؛ مقصد، آمد/روانگی تاریخیں، چین میں کہاں رہیں گے، رشتہ اور کون ادا کرے گا؛ بلانے والے کا نام، فون، پتہ اور دستخط۔",
      "خطاب دعوة من فرد عائلتك في الصين: اسمك وتاريخ ميلادك ورقم جوازك؛ الغرض وتواريخ الوصول/المغادرة ومكان إقامتك في الصين وعلاقتك ومن يدفع؛ واسم الداعي وهاتفه وعنوانه وتوقيعه.")),
    step(3, q(
      "Relationship proof: marriage certificate, birth certificate, or notarised kinship certification showing your relationship. Also the inviter's proof: Chinese ID copy, or foreign passport + Chinese permanent residence permit copy (Q1/Q2); or the inviter's passport + China residence permit copy (S1/S2).",
      "Rishta saboot: marriage certificate, birth certificate, ya notarised kinship certification jo rishta dikhaye. Bulane walay ka proof bhi: Chinese ID copy, ya foreign passport + Chinese permanent residence permit copy (Q1/Q2); ya bulane walay ka passport + China residence permit copy (S1/S2).",
      "رشتہ ثبوت: شادی سرٹیفکیٹ، پیدائش سرٹیفکیٹ، یا نوٹرائزڈ رشتہ سرٹیفیکیشن۔ بلانے والے کا ثبوت بھی: چینی شناختی کارڈ نقل، یا غیر ملکی پاسپورٹ + چینی مستقل رہائش پرمٹ نقل (Q1/Q2)؛ یا بلانے والے کا پاسپورٹ + چین رہائشی پرمٹ نقل (S1/S2)۔",
      "إثبات العلاقة: شهادة زواج أو ميلاد أو شهادة قرابة موثقة. وإثبات الداعي: نسخة هوية صينية، أو جواز أجنبي + نسخة إقامة دائمة صينية (Q1/Q2)؛ أو جواز الداعي + نسخة إقامته في الصين (S1/S2).")),
    step(4, basic),
    step(5, applyOnline, links),
    step(6, q(
      "After entry on Q1 or S1: within 30 days of entering China, apply for a foreigner's residence permit at the exit/entry administration of the local public security organ where you will live in China. Q2/S2 short visits stay within the days printed on the visa. Nobody can guarantee a China visa.",
      "Q1 ya S1 par entry ke baad: China mein dakhil honay ke 30 din ke andar, jahan China mein rahenge wahan ki local public security ke exit/entry administration mein foreigner's residence permit ke liye apply karein. Q2/S2 short visit visa par likhe dinon ke andar rehta hai. China visa ki guarantee koi nahi de sakta.",
      "Q1 یا S1 پر داخلے کے بعد: چین میں داخل ہونے کے 30 دن کے اندر، جہاں چین میں رہیں گے وہاں کی مقامی پبلک سیکیورٹی کے ایگزٹ/انٹری انتظامیہ میں غیر ملکی رہائشی پرمٹ کے لیے اپلائی کریں۔ Q2/S2 مختصر ملاقات ویزا پر لکھے دنوں کے اندر رہتی ہے۔",
      "بعد الدخول بـQ1 أو S1: خلال 30 يوماً من دخول الصين، قدّم لتصريح إقامة أجنبي لدى إدارة الخروج/الدخول في الأمن العام المحلي حيث ستعيش في الصين. زيارات Q2/S2 القصيرة تبقى ضمن أيام التأشيرة.")),
  ];
  const chinaDoor: Record<string, Quad> = {
    business: q("China business route is the M visa for commercial and trade activities. You need documents on the commercial activity from your trade partner in China, or a trade-fair/other invitation letter from the inviting entity or individual in China with your details, visit purpose/dates, relationship and who pays.",
      "China business route M visa hai, commercial aur trade activities ke liye. China ke trade partner ke commercial activity documents, ya China ki inviting company/banday ka trade-fair/invitation letter chahiye jis mein aap ki details, visit maqsad/dates, rishta aur kon pay karega ho.",
      "چائنا کاروباری راستہ M ویزا ہے۔ چین کے تجارتی ساتھی کے دستاویزات یا دعوت نامہ چاہیے۔",
      "مسار أعمال الصين تأشيرة M للأنشطة التجارية. تحتاج مستندات النشاط التجاري من شريكك في الصين أو خطاب دعوة."),
    visit: q("China visit route is the L visa for tourism: round-trip ticket booking, hotel reservation and travel plan, or an invitation letter from an entity/individual in China. Visiting relatives who are Chinese citizens or permanent residents is Q2 (up to 180 days) — see the Family category for Q2 documents.",
      "China visit route L visa hai tourism ke liye: round-trip ticket booking, hotel reservation aur travel plan, ya China ki company/banday ka invitation letter. Chinese citizen ya permanent resident rishtedaron se milna Q2 hai (180 din tak) — Q2 documents ke liye Family category dekhein.",
      "چائنا وزٹ راستہ L ویزا ہے سیاحت کے لیے: واپسی ٹکٹ بکنگ، ہوٹل بکنگ اور سفری منصوبہ، یا دعوت نامہ۔",
      "مسار زيارة الصين تأشيرة L للسياحة: حجز تذكرة ذهاب وعودة وحجز فندق وخطة سفر، أو خطاب دعوة."),
    transit: q("China transit route is the G visa: you need an onward air/train/ship ticket with confirmed date and seat to your destination country or region. Visa-free transit policies exist for some passports and routes — confirm your exact passport and route on the official China pages below before you fly; never assume.",
      "China transit route G visa hai: destination mulk ke liye confirmed date aur seat wala onward air/train/ship ticket chahiye. Kuch passports/routes ke liye visa-free transit policies hain — udaan se pehle apna exact passport aur route neeche official China pages par confirm karein; andaza kabhi na lagayein.",
      "چائنا ٹرانزٹ راستہ G ویزا ہے: منزل کے لیے تصدیق شدہ تاریخ و سیٹ والا اگلا ٹکٹ چاہیے۔",
      "مسار عبور الصين تأشيرة G: تحتاج تذكرة متابعة مؤكدة التاريخ والمقعد إلى وجهتك."),
    study: q("China study route: X1 for study over 180 days, X2 for study up to 180 days. X1 needs the original admission letter from your school/entity in China plus the Visa Application for Study in China form (JW201 or JW202); after entry on X1, apply for a residence permit within 30 days where you will live in China.",
      "China study route: X1 study 180 din se zyada, X2 study 180 din tak. X1 ke liye China ke school/entity ka original admission letter aur Visa Application for Study in China form (JW201 ya JW202) chahiye; X1 entry ke baad 30 din ke andar China mein rehne wali jagah residence permit apply karein.",
      "چائنا اسٹڈی راستہ: X1 تعلیم 180 دن سے زیادہ، X2 تعلیم 180 دن تک۔ X1 کے لیے داخلہ خط اور JW201/JW202 فارم چاہیے۔",
      "مسار دراسة الصين: X1 للدراسة أكثر من 180 يوماً، X2 حتى 180 يوماً. X1 يحتاج خطاب قبول ونموذج JW201 أو JW202."),
    work: q("China work route is the Z visa. For a stay over 90 days you normally submit the Notification Letter of Foreigner's Work Permit in China (or the specific approval document for your work type). After entry, apply for a residence permit within 30 days where you will live in China.",
      "China work route Z visa hai. 90 din se zyada stay ke liye aam tor par Notification Letter of Foreigner's Work Permit in China (ya apne kaam ki qisam ka approval document) jama karte hain. Entry ke baad 30 din ke andar China mein rehne wali jagah residence permit apply karein.",
      "چائنا ورک راستہ Z ویزا ہے۔ 90 دن سے زیادہ قیام کے لیے ورک پرمٹ نوٹیفکیشن خط چاہیے۔ داخلے کے بعد 30 دن کے اندر رہائشی پرمٹ اپلائی کریں۔",
      "مسار عمل الصين تأشيرة Z. للإقامة أكثر من 90 يوماً تقدّم عادة خطاب إشعار تصريح عمل أجنبي في الصين."),
    medical: q("China's official visa category list has no separate medical-treatment category. Do not guess a category: ask the Chinese embassy/consulate for your country of residence which category fits your treatment trip, and prepare the hospital acceptance letter, treatment estimate and funds proof before applying.",
      "China ki official visa category list mein alag medical-treatment category nahi hai. Category ka andaza na lagayein: apne rehne walay mulk ki Chinese embassy/consulate se poochhein ke ilaaj ke safar ke liye konsi category hai, aur hospital acceptance letter, ilaaj estimate aur funds proof pehle tayyar karein.",
      "چین کی سرکاری ویزا فہرست میں الگ طبی علاج زمرہ نہیں ہے۔ زمرے کا اندازہ نہ لگائیں: چینی سفارت خانے سے پوچھیں۔",
      "قائمة فئات تأشيرة الصين الرسمية لا فيها فئة علاج طبي منفصلة. لا تخمّن الفئة: اسأل سفارة/قنصلية الصين."),
  };
  const first = chinaDoor[door];
  if (!first) return neutralSteps(door, "China");
  return [step(1, first, links), step(2, basic), step(3, applyOnline, links),
    step(4, q("Keep every receipt and check the visa category, entries and stay days printed on your China visa before you travel. Nobody can guarantee a China visa.",
      "Har receipt mehfooz rakhein aur safar se pehle apne China visa par likhi category, entries aur stay days check karein. China visa ki guarantee koi nahi de sakta.",
      "ہر رسید محفوظ رکھیں اور سفر سے پہلے چائنا ویزا پر لکھی کیٹیگری، انٹریز اور قیام دن چیک کریں۔",
      "احتفظ بكل إيصال وتحقق من فئة تأشيرة الصين وعدد الدخول وأيام الإقامة قبل السفر."))];
}

/* ------------- Denmark: dedicated Work/SIRI Guide -----------------
   Added 28 Dec 2026 (Talha change request): selecting Denmark for
   Work must not fall back to generic steps. Figures are the SIRI
   amounts announced for 1 Jan 2027 (Collective Agreement
   DKK 333,000 — citizens of 16 listed countries only; Pay Limit /
   Fast Track DKK 571,000; Supplementary Pay Limit DKK 462,000;
   SIRI fee DKK 6,395) — confirm on the official application pages
   launching 1 Jan 2027. The Pakistan-ineligible warning is shown
   when the user's own origin is Pakistan; other origins get the
   same citizenship check without naming a third country, so the
   country-scope matrix stays clean. Step 1 names all 16 eligible
   countries itself (28 Dec 2026 Talha request) so the user does
   not have to rely on the card below; allowedSet() below permits
   exactly those names for Denmark Work and nothing else. Other
   Denmark routes stay open — nothing here closes them. */
export const DENMARK_COLLECTIVE_AGREEMENT_COUNTRIES = [
  "Albania", "Australia", "Brazil", "Canada", "China", "Hong Kong",
  "India", "Japan", "Malaysia", "Moldova", "Montenegro",
  "North Macedonia", "Serbia", "Singapore", "Ukraine",
  "United Kingdom", "United States",
] as const;
function denmarkWorkSteps(origin: string): ScopedStep[] {
  const pakistanOrigin = /pakistan/i.test(origin);
  const links = [DK_SIRI_NEWS, DK_PAY_LIMIT, DK_SUPPLEMENTARY];
  return [
    step(1, pakistanOrigin
      ? q("⚠️ WARNING — PAKISTAN IS NOT ELIGIBLE for Denmark's new Collective Agreement Scheme. From 1 January 2027 this lower-salary route (at least DKK 333,000/year) is ONLY for citizens of 16 listed countries (Albania, Australia, Brazil, Canada, China including Hong Kong, India, Japan, Malaysia, Moldova, Montenegro, North Macedonia, Serbia, Singapore, Ukraine, UK and USA), with a SIRI-certified employer and a job covered by a collective agreement — Pakistan is not on that list. AGENT SCAM WARNING: any agent who asks a Pakistani citizen for money in the name of this scheme is cheating you — no agent can put you on that route. Do not pay.",
          "⚠️ WARNING — PAKISTAN Denmark ki nayi Collective Agreement Scheme ke liye ELIGIBLE NAHI hai. 1 January 2027 se yeh kam-salary route (kam az kam DKK 333,000/saal) SIRF 16 listed mulkon ke shehriyon ke liye hai (Albania, Australia, Brazil, Canada, China bashamool Hong Kong, India, Japan, Malaysia, Moldova, Montenegro, North Macedonia, Serbia, Singapore, Ukraine, UK aur USA), SIRI-certified employer aur collective agreement walay kaam ke saath — Pakistan is list mein nahi hai. AGENT SCAM WARNING: jo agent Pakistani shehri se is scheme ke naam par paisay mangay, woh dhoka de raha hai — koi agent aap ko is route par nahi dal sakta. Paisay na dein.",
          "⚠️ انتباہ — پاکستان ڈنمارک کی نئی Collective Agreement Scheme کے لیے اہل نہیں ہے۔ 1 جنوری 2027 سے یہ کم تنخواہ راستہ (کم از کم DKK 333,000 سالانہ) صرف 16 درج ممالک کے شہریوں کے لیے ہے (Albania, Australia, Brazil, Canada, China including Hong Kong, India, Japan, Malaysia, Moldova, Montenegro, North Macedonia, Serbia, Singapore, Ukraine, UK and USA) — پاکستان اس فہرست میں نہیں ہے۔ ایجنٹ اسکیم انتباہ: جو ایجنٹ پاکستانی شہری سے اس اسکیم کے نام پر پیسے مانگے وہ دھوکا دے رہا ہے۔ پیسے نہ دیں۔",
          "⚠️ تحذير — باكستان غير مؤهلة لنظام الاتفاق الجماعي الجديد في الدنمارك. من 1 يناير 2027 هذا المسار (DKK 333,000 سنوياً على الأقل) لمواطني 16 دولة مدرجة فقط (Albania, Australia, Brazil, Canada, China including Hong Kong, India, Japan, Malaysia, Moldova, Montenegro, North Macedonia, Serbia, Singapore, Ukraine, UK and USA) — باكستان ليست في القائمة. تحذير احتيال: أي وكيل يطلب مالاً من مواطن باكستاني باسم هذا النظام يخدعك. لا تدفع.")
      : q("⚠️ WARNING — Denmark's new Collective Agreement Scheme is NOT open to everyone. From 1 January 2027 this lower-salary route (at least DKK 333,000/year) is ONLY for citizens of 16 listed countries (Albania, Australia, Brazil, Canada, China including Hong Kong, India, Japan, Malaysia, Moldova, Montenegro, North Macedonia, Serbia, Singapore, Ukraine, UK and USA), with a SIRI-certified employer and a job covered by a collective agreement. Check your own citizenship against the official 16-country list in this step before anything else. AGENT SCAM WARNING: any agent who asks you for money in the name of this scheme when your citizenship is not on that list is cheating you. Do not pay.",
          "⚠️ WARNING — Denmark ki nayi Collective Agreement Scheme har kisi ke liye open nahi hai. 1 January 2027 se yeh kam-salary route (kam az kam DKK 333,000/saal) SIRF 16 listed mulkon ke shehriyon ke liye hai (Albania, Australia, Brazil, Canada, China bashamool Hong Kong, India, Japan, Malaysia, Moldova, Montenegro, North Macedonia, Serbia, Singapore, Ukraine, UK aur USA), SIRI-certified employer aur collective agreement walay kaam ke saath. Sab se pehle apni citizenship is step mein di gayi official 16-mulk list se check karein. AGENT SCAM WARNING: agar aap ki citizenship is list mein nahi aur agent is scheme ke naam par paisay mangay to woh dhoka hai. Paisay na dein.",
          "⚠️ انتباہ — ڈنمارک کی نئی Collective Agreement Scheme ہر کسی کے لیے کھلی نہیں ہے۔ 1 جنوری 2027 سے یہ راستہ (کم از کم DKK 333,000 سالانہ) صرف 16 درج ممالک کے شہریوں کے لیے ہے (Albania, Australia, Brazil, Canada, China including Hong Kong, India, Japan, Malaysia, Moldova, Montenegro, North Macedonia, Serbia, Singapore, Ukraine, UK and USA)۔ سب سے پہلے اپنی شہریت اس قدم میں دی گئی سرکاری فہرست سے چیک کریں۔ ایجنٹ اسکیم انتباہ: شہریت فہرست میں نہ ہو اور ایجنٹ اس نام پر پیسے مانگے تو وہ دھوکا ہے۔ پیسے نہ دیں۔",
          "⚠️ تحذير — نظام الاتفاق الجماعي الجديد في الدنمارك ليس مفتوحاً للجميع. من 1 يناير 2027 هذا المسار (DKK 333,000 سنوياً على الأقل) لمواطني 16 دولة مدرجة فقط (Albania, Australia, Brazil, Canada, China including Hong Kong, India, Japan, Malaysia, Moldova, Montenegro, North Macedonia, Serbia, Singapore, Ukraine, UK and USA). تحقق من جنسيتك مقابل القائمة الرسمية في هذه الخطوة أولاً. تحذير احتيال: أي وكيل يطلب مالاً باسم هذا النظام وجنسيتك ليست في القائمة يخدعك. لا تدفع."),
        links),
    step(2, q(pakistanOrigin
        ? "Other Denmark work routes are NOT closed for Pakistan. From 1 January 2027: Pay Limit Scheme and the Fast Track pay-limit track need a salary of at least DKK 571,000/year; the Supplementary Pay Limit Scheme needs at least DKK 462,000/year. Positive List routes also stay open if your job is on the list. Every route needs a real Danish employer offer first — nobody can sell you a Danish job or permit."
        : "Other Denmark work routes stay open if you meet their own conditions. From 1 January 2027: Pay Limit Scheme and the Fast Track pay-limit track need a salary of at least DKK 571,000/year; the Supplementary Pay Limit Scheme needs at least DKK 462,000/year. Positive List routes also stay open if your job is on the list. Every route needs a real Danish employer offer first — nobody can sell you a Danish job or permit.",
        pakistanOrigin
        ? "Pakistan walon ke baqi Denmark work routes band NAHI hain. 1 January 2027 se: Pay Limit Scheme aur Fast Track pay-limit track ke liye salary kam az kam DKK 571,000/saal; Supplementary Pay Limit Scheme ke liye kam az kam DKK 462,000/saal. Positive List routes bhi open hain agar aap ka kaam list mein ho. Har route ke liye pehle asal Danish employer ki offer chahiye — Danish job ya permit koi bech nahi sakta."
        : "Baqi Denmark work routes open hain agar aap un ki apni shartein puri karein. 1 January 2027 se: Pay Limit Scheme aur Fast Track pay-limit track ke liye salary kam az kam DKK 571,000/saal; Supplementary Pay Limit Scheme ke liye kam az kam DKK 462,000/saal. Positive List routes bhi open hain agar aap ka kaam list mein ho. Har route ke liye pehle asal Danish employer ki offer chahiye — Danish job ya permit koi bech nahi sakta.",
        pakistanOrigin
        ? "پاکستان والوں کے باقی ڈنمارک ورک راستے بند نہیں ہیں۔ 1 جنوری 2027 سے: Pay Limit اور Fast Track کے لیے تنخواہ کم از کم DKK 571,000 سالانہ؛ Supplementary Pay Limit کے لیے کم از کم DKK 462,000 سالانہ۔ ہر راستے کے لیے پہلے اصل ڈینش آجر کی پیشکش چاہیے۔"
        : "باقی ڈنمارک ورک راستے کھلے ہیں اگر آپ ان کی شرائط پوری کریں۔ 1 جنوری 2027 سے: Pay Limit اور Fast Track کے لیے تنخواہ کم از کم DKK 571,000 سالانہ؛ Supplementary Pay Limit کے لیے کم از کم DKK 462,000 سالانہ۔ ہر راستے کے لیے پہلے اصل ڈینش آجر کی پیشکش چاہیے۔",
        pakistanOrigin
        ? "مسارات عمل الدنمارك الأخرى ليست مغلقة أمام باكستان. من 1 يناير 2027: Pay Limit وFast Track براتب DKK 571,000 سنوياً على الأقل؛ Supplementary Pay Limit براتب DKK 462,000 سنوياً على الأقل. كل مسار يحتاج عرض صاحب عمل دنماركي حقيقي أولاً."
        : "مسارات عمل الدنمارك الأخرى تبقى مفتوحة إن حققت شروطها. من 1 يناير 2027: Pay Limit وFast Track براتب DKK 571,000 سنوياً على الأقل؛ Supplementary Pay Limit براتب DKK 462,000 سنوياً على الأقل. كل مسار يحتاج عرض صاحب عمل دنماركي حقيقي أولاً."),
      [DK_PAY_LIMIT, DK_SUPPLEMENTARY]),
    step(3, q("Employer first: get a real job offer from a Danish employer that meets your scheme's salary threshold, with a signed contract stating salary and terms. For Fast Track (and the Collective Agreement Scheme) the employer must also be SIRI-certified for that scheme before you can apply. Verify the employer yourself — a fake offer asks for money first, and that is a scam.",
      "Pehle employer: asal Danish employer se job offer lein jo aap ki scheme ki salary hadd puri kare, signed contract ke saath jis mein salary aur terms likhe hon. Fast Track (aur Collective Agreement Scheme) ke liye employer ka us scheme ke liye SIRI-certified hona bhi lazmi hai, tab hi aap apply kar sakte hain. Employer ko khud verify karein — fake offer pehle paisay mangta hai, aur woh scam hai.",
      "پہلے آجر: اصل ڈینش آجر سے ملازمت کی پیشکش لیں جو آپ کی اسکیم کی تنخواہ حد پوری کرے، دستخط شدہ معاہدے کے ساتھ۔ Fast Track کے لیے آجر کا SIRI-certified ہونا بھی لازم ہے۔ آجر کو خود تصدیق کریں — جعلی پیشکش پہلے پیسے مانگتی ہے۔",
      "صاحب العمل أولاً: احصل على عرض عمل حقيقي من صاحب عمل دنماركي يحقق حد راتب نظامك، بعقد موقّع يذكر الراتب والشروط. لـFast Track يجب أن يكون صاحب العمل معتمداً من SIRI لذلك النظام قبل أن تقدّم. تحقق من صاحب العمل بنفسك.")),
    step(4, q("Prepare your documents: passport, signed employment contract / job offer stating salary and terms, and qualification documents for the job. The exact document list is on the official SIRI scheme page for your route below — follow only that list.",
      "Documents tayyar karein: passport, signed employment contract / job offer jis mein salary aur terms likhe hon, aur kaam ke qualification documents. Exact document list neeche aap ki route ki official SIRI scheme page par hai — sirf wahi list follow karein.",
      "دستاویزات تیار کریں: پاسپورٹ، دستخط شدہ معاہدہ/پیشکش جس میں تنخواہ اور شرائط ہوں، اور اہلیت دستاویزات۔ درست فہرست سرکاری SIRI صفحے پر ہے۔",
      "جهّز مستنداتك: جواز، عقد عمل/عرض موقّع يذكر الراتب والشروط، ومستندات مؤهلات العمل. القائمة الدقيقة في صفحة نظام SIRI الرسمية لمسارك أدناه."), links),
    step(5, q("Apply yourself on the official nyidanmark.dk application for your scheme: create a case order ID and pay the SIRI fee only inside the official application. The announced SIRI work-scheme fee from 1 January 2027 is DKK 6,395 (2026 fee DKK 6,810) — the official application pages launch on 1 January 2027, so confirm the exact amount there before paying. Never pay an agent for a Denmark job, employer certification or permit.",
      "Apni scheme ki official nyidanmark.dk application par khud apply karein: case order ID banayein aur SIRI fees sirf official application ke andar dein. 1 January 2027 se announced SIRI work-scheme fees DKK 6,395 hai (2026 fees DKK 6,810) — official application pages 1 January 2027 ko launch hongi, is liye pay karne se pehle exact amount wahin confirm karein. Denmark job, employer certification ya permit ke liye agent ko paisay kabhi na dein.",
      "اپنی اسکیم کی سرکاری nyidanmark.dk درخواست پر خود اپلائی کریں: کیس آرڈر ID بنائیں اور SIRI فیس صرف سرکاری درخواست کے اندر دیں۔ 1 جنوری 2027 سے فیس DKK 6,395 ہے — ادائیگی سے پہلے درست رقم وہیں تصدیق کریں۔ ایجنٹ کو پیسے کبھی نہ دیں۔",
      "قدّم بنفسك في طلب nyidanmark.dk الرسمي لنظامك: أنشئ رقم طلب قضية وادفع رسم SIRI داخل الطلب الرسمي فقط. الرسم المعلن من 1 يناير 2027 هو DKK 6,395 — أكّد المبلغ الدقيق هناك قبل الدفع. لا تدفع لوكيل أبداً."),
      links,
      q("SIRI fee: DKK 6,395 from 1 Jan 2027 (confirm on nyidanmark.dk)", "SIRI fees: DKK 6,395, 1 Jan 2027 se (nyidanmark.dk par confirm karein)", "SIRI فیس: DKK 6,395، 1 جنوری 2027 سے", "رسم SIRI: DKK 6,395 من 1 يناير 2027")),
    step(6, q("Wait for the SIRI decision — do not travel to Denmark to work before your residence and work permit is granted. Keep every receipt and your case order ID safe, and check your case only through the official nyidanmark.dk channel. Nobody can guarantee a Danish work permit.",
      "SIRI ke faislay ka intezar karein — residence aur work permit milne se pehle Denmark kaam ke liye safar na karein. Har receipt aur case order ID mehfooz rakhein, aur case sirf official nyidanmark.dk channel se check karein. Danish work permit ki guarantee koi nahi de sakta.",
      "SIRI کے فیصلے کا انتظار کریں — رہائشی اور ورک پرمٹ ملنے سے پہلے ڈنمارک کام کے لیے سفر نہ کریں۔ ہر رسید محفوظ رکھیں۔ ضمانت کوئی نہیں دے سکتا۔",
      "انتظر قرار SIRI — لا تسافر إلى الدنمارك للعمل قبل منح تصريح الإقامة والعمل. احتفظ بكل إيصال. لا أحد يضمن تصريح عمل دنماركي.")),
  ];
}

/* ------------- 2027 threshold routes (29 Dec 2026) --------------- */
function germanyWorkSteps(): ScopedStep[] {
  return [
    step(1, q("Germany EU Blue Card salary thresholds from 1 Jan 2027: €53,100/year gross standard; €48,108.60/year reduced for shortage occupations, recent graduates whose degree is within 3 years, and qualifying IT specialists — the reduced rate needs Federal Employment Agency approval. The 2026 figures were €50,700 / €45,934.20 — do not plan a 2027 application on the old figures.",
      "Germany EU Blue Card salary hadd 1 Jan 2027 se: €53,100/saal gross standard; €48,108.60/saal reduced shortage occupations, recent graduates jin ki degree 3 saal ke andar hai, aur qualifying IT specialists ke liye — reduced rate par Federal Employment Agency approval lazmi hai. 2026 figures €50,700 / €45,934.20 theen — 2027 application purane figures par plan na karein.",
      "جرمنی EU Blue Card تنخواہ حد 1 جنوری 2027 سے: €53,100 سالانہ معیاری؛ €48,108.60 سالانہ کم شرح۔ 2026 کے اعداد €50,700 / €45,934.20 تھے — 2027 درخواست پرانے اعداد پر نہ بنائیں۔",
      "حدود راتب EU Blue Card في ألمانيا من 1 يناير 2027: €53,100 سنوياً قياسي؛ €48,108.60 سنوياً مخفّض. أرقام 2026 كانت €50,700 / €45,934.20 — لا تخطط لطلب 2027 على الأرقام القديمة."),
      [DE_BLUE_CARD],
      q("Blue Card salary from 1 Jan 2027: €53,100 / €48,108.60 a year gross", "Blue Card salary 1 Jan 2027 se: €53,100 / €48,108.60 saal gross", "Blue Card تنخواہ 1 جنوری 2027 سے: €53,100 / €48,108.60 سالانہ", "راتب Blue Card من 1 يناير 2027: €53,100 / €48,108.60 سنوياً")),
    step(2, q("Job offer first: get a qualified job offer in Germany paying at least the threshold for your case, and prove a recognised academic or comparable qualification. Verify the employer yourself — a fake offer asks for money first, and that is a scam. The threshold is salary paid to you, never a fee to an agent.",
      "Pehle job offer: Germany mein qualified job offer lein jo aap ke case ki hadd ke barabar ya zyada salary de, aur recognised academic/comparable qualification sabit karein. Employer khud verify karein — fake offer pehle paisay mangta hai, woh scam hai. Hadd aap ko milne wali salary hai, agent ki fees kabhi nahi.",
      "پہلے ملازمت کی پیشکش: جرمنی میں اہل پیشکش لیں جو آپ کے کیس کی حد کے برابر تنخواہ دے، اور تسلیم شدہ اہلیت ثابت کریں۔ جعلی پیشکش پہلے پیسے مانگتی ہے۔",
      "عرض العمل أولاً: احصل على عرض عمل مؤهل في ألمانيا براتب يحقق حد حالتك، وأثبت مؤهلاً أكاديمياً معترفاً به. العرض المزيف يطلب المال أولاً.")),
    step(3, q("Apply yourself for the EU Blue Card visa at the German mission for your residence or via the Consular Services Portal, with passport, degree and recognition evidence, job contract stating gross salary, and health insurance. The national visa fee is normally €75 — verify on the German mission page and pay only officially.",
      "Apne rehne walay mulk ki German mission ya Consular Services Portal par EU Blue Card visa khud apply karein: passport, degree aur recognition saboot, gross salary likha job contract, health insurance. National visa fees aam tor par €75 hai — German mission page par verify karein aur payment sirf officially karein.",
      "رہائشی ملک کے جرمن مشن یا قونصلر پورٹل پر خود اپلائی کریں: پاسپورٹ، ڈگری، معاہدہ، صحت انشورنس۔ قومی ویزا فیس عام طور پر €75 ہے۔",
      "قدّم بنفسك لتأشيرة EU Blue Card لدى البعثة الألمانية في بلد إقامتك أو عبر البوابة القنصلية، مع الجواز والشهادة والعقد والتأمين الصحي. رسم التأشيرة الوطنية عادة €75."),
      [DE_BLUE_CARD],
      q("National visa fee normally €75 (verify with German mission)", "National visa fees aam tor par €75 (German mission se verify karein)", "قومی ویزا فیس عام طور پر €75", "رسم التأشيرة الوطنية عادة €75")),
    step(4, q("After arrival in Germany, register your address and get the EU Blue Card residence permit before your entry visa expires. Keep every receipt and track only through official German channels. Nobody can guarantee a Blue Card.",
      "Germany pohanchne ke baad address register karein aur entry visa khatam honay se pehle EU Blue Card residence permit lein. Har receipt mehfooz rakhein aur status sirf official German channels se check karein. Blue Card ki guarantee koi nahi de sakta.",
      "جرمنی پہنچنے کے بعد پتہ رجسٹر کریں اور انٹری ویزا ختم ہونے سے پہلے رہائشی پرمٹ لیں۔ ضمانت کوئی نہیں دے سکتا۔",
      "بعد الوصول إلى ألمانيا سجّل عنوانك واحصل على تصريح إقامة EU Blue Card قبل انتهاء تأشيرة الدخول. لا أحد يضمن Blue Card.")),
  ];
}

function netherlandsWorkSteps(): ScopedStep[] {
  return [
    step(1, q("Netherlands salary criteria from 1 Jan 2027, gross per month without holiday allowance: Highly Skilled Migrant €6,168 (age 30+), €4,523 (under 30), €3,241 reduced; EU Blue Card €6,168, reduced €4,935. Your application date decides which year's figures apply — the 2026 figures were €5,942 / €4,357 / €3,122 and €5,942 / €4,754.",
      "Netherlands salary criteria 1 Jan 2027 se, gross per month holiday allowance ke baghair: Highly Skilled Migrant €6,168 (umar 30+), €4,523 (30 se kam), €3,241 reduced; EU Blue Card €6,168, reduced €4,935. Application date faisla karti hai kis saal ke figures lagenge — 2026 figures €5,942 / €4,357 / €3,122 aur €5,942 / €4,754 theen.",
      "نیدرلینڈز تنخواہ معیار 1 جنوری 2027 سے، ماہانہ مجموعی بغیر چھٹی الاؤنس: €6,168 (30+)، €4,523 (30 سے کم)، €3,241 کم؛ EU Blue Card €6,168، کم €4,935۔ درخواست کی تاریخ فیصلہ کرتی ہے۔",
      "معايير راتب هولندا من 1 يناير 2027، شهرياً إجمالياً دون بدل إجازة: €6,168 (30+)، €4,523 (تحت 30)، €3,241 مخفّض؛ EU Blue Card €6,168، مخفّض €4,935. تاريخ الطلب يقرر أرقام أي سنة تنطبق."),
      [NL_IND_AMOUNTS],
      q("2027 criteria: HSM €6,168/€4,523/€3,241 · Blue Card €6,168/€4,935 a month", "2027 criteria: HSM €6,168/€4,523/€3,241 · Blue Card €6,168/€4,935 mahina", "2027 معیار: €6,168/€4,523/€3,241 · €6,168/€4,935 ماہانہ", "معايير 2027: €6,168/€4,523/€3,241 · €6,168/€4,935 شهرياً")),
    step(2, q("Recognised sponsor first: only a recognised sponsor employer in the Netherlands can hire a Highly Skilled Migrant, and the contract salary must meet the criterion for your case at market rate. A random company promising this visa, or asking you to pay for it, is a scam sign.",
      "Pehle recognised sponsor: Netherlands mein sirf recognised sponsor employer Highly Skilled Migrant hire kar sakta hai, aur contract salary aap ke case ki criterion market rate par puri kare. Random company ka visa wada, ya paisay mangna, scam ki nishani hai.",
      "پہلے تسلیم شدہ اسپانسر: نیدرلینڈز میں صرف تسلیم شدہ اسپانسر آجر Highly Skilled Migrant رکھ سکتا ہے۔ بے ترتیب کمپنی کا وعدہ اسکیم ہے۔",
      "الكفيل المعترف به أولاً: في هولندا لا يوظّف Highly Skilled Migrant إلا صاحب عمل كفيل معترف به، وبراتب يحقق معيار حالتك. وعد شركة عشوائية علامة احتيال.")),
    step(3, q("The sponsor employer applies to the IND for your residence permit. The IND application fee for Highly Skilled Migrant / EU Blue Card is €438 from 1 Jan 2027 (2026 fee €423) — verify on ind.nl. The salary criteria are pay your contract must give you, never a fee to an agent.",
      "Sponsor employer IND mein aap ke residence permit ke liye apply karta hai. Highly Skilled Migrant / EU Blue Card ki IND application fees 1 Jan 2027 se €438 hai (2026 fees €423) — ind.nl par verify karein. Salary criteria aap ko milne wali tankhwah hai, agent ki fees kabhi nahi.",
      "اسپانسر آجر IND میں رہائشی پرمٹ کے لیے اپلائی کرتا ہے۔ IND فیس 1 جنوری 2027 سے €438 ہے (2026 میں €423) — ind.nl پر تصدیق کریں۔",
      "يتقدّم صاحب العمل الكفيل إلى IND لتصريح إقامتك. رسم IND من 1 يناير 2027 هو €438 (كان €423 في 2026) — تحقق في ind.nl."),
      [NL_IND_AMOUNTS],
      q("IND fee €438 from 1 Jan 2027 (verify on ind.nl)", "IND fees €438, 1 Jan 2027 se (ind.nl par verify karein)", "IND فیس €438، 1 جنوری 2027 سے", "رسم IND ‏€438 من 1 يناير 2027")),
    step(4, q("Collect your MVV entry visa if your nationality needs one, travel only after approval, and register in the Netherlands after arrival. Keep every receipt and check your case only through official IND channels. Nobody can guarantee a permit.",
      "Agar aap ki nationality ko MVV entry visa chahiye to woh lein, safar sirf approval ke baad karein, aur Netherlands pohanch kar register karein. Har receipt mehfooz rakhein aur case sirf official IND channels se check karein. Permit ki guarantee koi nahi de sakta.",
      "اگر MVV انٹری ویزا چاہیے تو لیں، سفر صرف منظوری کے بعد کریں، اور نیدرلینڈز پہنچ کر رجسٹر کریں۔ ضمانت کوئی نہیں دے سکتا۔",
      "استلم تأشيرة دخول MVV إن احتاجتها جنسيتك، وسافر بعد الموافقة فقط، وسجّل في هولندا بعد الوصول. لا أحد يضمن تصريحاً.")),
  ];
}

function unitedKingdomWorkSteps(): ScopedStep[] {
  return [
    step(1, q("United Kingdom Graduate visa — only if you are already in the United Kingdom on a Student visa and successfully completed an eligible course there. Its length is decided by your application date, not your graduation or decision date: apply on or before 31 Dec 2026 for 2 years; apply on or after 1 Jan 2027 for 18 months after a bachelor's, master's or other eligible non-doctoral course, or 3 years after a PhD or other doctorate. The Budget announcement about 2 years for graduates of high-compliance universities is not in the Immigration Rules yet — do not plan on it.",
      "United Kingdom Graduate visa — sirf tab jab aap pehle se United Kingdom mein Student visa par hain aur wahan eligible course mukammal kiya hai. Length application date se tay hoti hai, graduation ya decision date se nahi: 31 Dec 2026 ya pehle apply = 2 saal; 1 Jan 2027 ya baad bachelor's/master's/other eligible non-doctoral = 18 months, PhD/doctorate = 3 saal. High-compliance universities ke liye 2 saal wali Budget announcement abhi Immigration Rules mein nahi aayi — is par plan na karein.",
      "برطانیہ Graduate ویزا — صرف تب جب آپ پہلے سے برطانیہ میں Student ویزا پر ہوں اور اہل کورس مکمل کیا ہو۔ مدت درخواست کی تاریخ سے طے ہوتی ہے: 31 دسمبر 2026 تک = 2 سال؛ 1 جنوری 2027 سے = 18 مہینے، PhD = 3 سال۔ بجٹ اعلان ابھی Immigration Rules میں نہیں آیا۔",
      "تأشيرة Graduate في بريطانيا — فقط إن كنت في بريطانيا أصلاً بتأشيرة طالب وأكملت دورة مؤهلة هناك. المدة يقررها تاريخ الطلب: حتى 31 ديسمبر 2026 = سنتان؛ من 1 يناير 2027 = 18 شهراً، والدكتوراه = 3 سنوات. إعلان الميزانية ليس في قواعد الهجرة بعد."),
      [UK_GRADUATE],
      q("Apply by 31 Dec 2026: 2 years · From 1 Jan 2027: 18 months (PhD 3 years)", "31 Dec 2026 tak apply: 2 saal · 1 Jan 2027 se: 18 months (PhD 3 saal)", "31 دسمبر 2026 تک: 2 سال · 1 جنوری 2027 سے: 18 مہینے (PhD 3 سال)", "حتى 31 ديسمبر 2026: سنتان · من 1 يناير 2027: 18 شهراً (دكتوراه 3 سنوات)")),
    step(2, q("Check eligibility on GOV.UK: you are in the United Kingdom, your current visa is a Student visa, you completed an eligible course with a licensed sponsor with a track record of compliance, and your provider has told the Home Office you completed it. You do not need a job offer or employer sponsorship for the Graduate visa, and you must apply before your Student visa expires.",
      "GOV.UK par eligibility check karein: aap United Kingdom mein hain, current visa Student visa hai, eligible course licensed sponsor (track record of compliance) se mukammal kiya hai, aur provider ne Home Office ko completion bata di hai. Graduate visa ke liye job offer ya employer sponsorship nahi chahiye, aur Student visa khatam honay se pehle apply lazmi hai.",
      "GOV.UK پر اہلیت چیک کریں: آپ برطانیہ میں ہیں، موجودہ ویزا Student ہے، اہل کورس مکمل کیا ہے۔ ملازمت کی پیشکش لازم نہیں، اور Student ویزا ختم ہونے سے پہلے اپلائی لازم ہے۔",
      "تحقق من الأهلية في GOV.UK: أنت في بريطانيا، تأشيرتك الحالية طالب، أكملت دورة مؤهلة لدى كفيل مرخّص. لا تحتاج عرض عمل، ويجب أن تقدّم قبل انتهاء تأشيرة الطالب.")),
    step(3, q("Apply online yourself on GOV.UK and pay only there: application fee £937 plus Immigration Health Surcharge — £2,070 for 2 years, £1,552.50 for 18 months, £3,105 for 3 years. Prove your identity with the ID Check app or at a UKVCAS service point; decisions usually take about 8 weeks.",
      "GOV.UK par khud online apply karein aur payment sirf wahin karein: application fees £937 plus Immigration Health Surcharge — 2 saal £2,070, 18 months £1,552.50, 3 saal £3,105. Identity ID Check app ya UKVCAS service point se sabit karein; faisla aam tor par 8 haftay lagta hai.",
      "GOV.UK پر خود آن لائن اپلائی کریں: فیس £937 علاوہ ہیلتھ سرچارج — 2 سال £2,070، 18 مہینے £1,552.50، 3 سال £3,105۔ فیصلہ عام طور پر 8 ہفتے۔",
      "قدّم بنفسك عبر الإنترنت في GOV.UK وادفع هناك فقط: رسم £937 إضافة إلى رسم الصحة — سنتان £2,070، 18 شهراً £1,552.50، 3 سنوات £3,105. القرار عادة نحو 8 أسابيع."),
      [UK_GRADUATE],
      q("Fee £937 + surcharge £2,070 / £1,552.50 / £3,105 by length", "Fees £937 + surcharge £2,070 / £1,552.50 / £3,105 length ke hisab se", "فیس £937 + سرچارج £2,070 / £1,552.50 / £3,105", "الرسم £937 + رسم الصحة £2,070 / £1,552.50 / £3,105"),
      q("Decision usually within 8 weeks", "Faisla aam tor par 8 hafton mein", "فیصلہ عام طور پر 8 ہفتوں میں", "القرار عادة خلال 8 أسابيع")),
    step(4, q("Not in the United Kingdom on a Student visa? The Graduate visa does not apply to you yet — use the sponsored work routes on the option cards below instead, and never pay anyone for a job, a sponsorship certificate or a guaranteed visa.",
      "United Kingdom mein Student visa par nahi hain? Graduate visa abhi aap par apply nahi hota — neeche option cards par sponsored work routes dekhein, aur job, sponsorship certificate ya guaranteed visa ke paisay kabhi na dein.",
      "برطانیہ میں Student ویزا پر نہیں ہیں؟ Graduate ویزا ابھی آپ پر لاگو نہیں — نیچے اسپانسر شدہ ورک راستے دیکھیں۔",
      "لست في بريطانيا بتأشيرة طالب؟ تأشيرة Graduate لا تنطبق عليك بعد — انظر مسارات العمل المكفولة في البطاقات أدناه.")),
  ];
}

/* ------------- Other verified destinations (own route only) ------ */
function verifiedSteps(door: string, dest: string, origin: string): ScopedStep[] | null {
  if (dest === "China") return chinaSteps(door);
  if (dest === "Denmark" && door === "work") return denmarkWorkSteps(origin);
  if (dest === "Germany" && door === "work") return germanyWorkSteps();
  if (dest === "Netherlands" && door === "work") return netherlandsWorkSteps();
  if (dest === "United Kingdom" && door === "work") return unitedKingdomWorkSteps();
  /* Study/Work routes for other destinations live on the option
     cards (verified catalogue); the process steps stay neutral
     naming only the destination — never a visitor route shown as
     a study/work route. */
  if (door === "study" || door === "work") return null;
  if (door === "hajj") {
    if (dest !== "Saudi Arabia") return null;
    const pakistanOrigin = /pakistan/i.test(origin);
    return [
      step(1, pakistanOrigin
        ? q("Hajj government route (Pakistan): register only on the official Pak Hajj app/portal and pay only through the official 1LINK PSID. Anyone selling a 'guaranteed seat' outside the official system is a scam.",
            "Hajj government route (Pakistan): sirf official Pak Hajj app/portal par register karein aur payment sirf official 1LINK PSID se karein. Official system se bahir 'guaranteed seat' bechne wala scam hai.",
            "حج سرکاری راستہ (پاکستان): صرف سرکاری Pak Hajj ایپ/پورٹل پر رجسٹر کریں اور ادائیگی صرف 1LINK PSID سے کریں۔",
            "مسار الحج الحكومي (باكستان): سجّل في بوابة الحج الرسمية فقط وادفع عبر القناة الرسمية فقط.")
        : q("Hajj/Umrah route: check your exact route on the official Nusuk / KSA Visa pages for your passport and country of residence before paying anyone. Permits in Nusuk are free.",
            "Hajj/Umrah route: kisi ko pay karne se pehle apne passport aur rehne walay mulk ke liye exact route official Nusuk / KSA Visa pages par check karein. Nusuk permits free hain.",
            "حج/عمرہ راستہ: کسی کو ادائیگی سے پہلے اپنے پاسپورٹ اور رہائشی ملک کے لیے درست راستہ سرکاری نسک صفحات پر چیک کریں۔",
            "مسار الحج/العمرة: تحقق من مسارك الدقيق في صفحات نسك الرسمية لجوازك وبلد إقامتك قبل الدفع."),
        pakistanOrigin ? [PAK_HAJJ, NUSUK] : [NUSUK]),
      step(2, q("Umrah: use the official Nusuk route, or an officially attested operator with hotel/transport reference confirmed before the visa. Confirm the exact route officially for your passport and residence.",
        "Umrah: official Nusuk route use karein, ya officially attested operator hotel/transport reference ke saath visa se pehle confirm kar ke. Apne passport aur residence ke liye exact route officially confirm karein.",
        "عمرہ: سرکاری نسک راستہ استعمال کریں، یا تصدیق شدہ آپریٹر؛ درست راستہ سرکاری تصدیق کریں۔",
        "العمرة: استخدم طريق نسك الرسمي أو مشغّلاً معتمداً؛ أكّد الطريق رسمياً لجوازك وإقامتك."), [NUSUK]),
      step(3, q("Hotels: check the exact hotel name, walking minutes to the Haram gate, room sharing and total price in writing before paying any operator. Never share password/OTP/bank card; we never book or take payment.",
        "Hotels: kisi operator ko pay karne se pehle exact hotel naam, Haram gate tak walking minutes, room sharing aur total price likha hua lein. Password/OTP/bank card kabhi na dein; hum booking/payment kabhi nahi karte.",
        "ہوٹل: کسی آپریٹر کو ادائیگی سے پہلے درست نام، حرم تک پیدل منٹ، کمرہ شیئرنگ اور کل قیمت تحریری لیں۔",
        "الفنادق: تحقق من الاسم الدقيق ودقائق المشي للحرم ومشاركة الغرفة والسعر الكلي كتابة قبل الدفع.")),
    ];
  }
  if (dest === "United Kingdom") {
    if (door === "family") return [
      step(1, q("Decide: short family visit to the United Kingdom (Standard Visitor, usually up to 6 months) or living with family in the United Kingdom (Family visa). The wrong route is a refusal risk.",
        "Faisla karein: United Kingdom mein short family visit (Standard Visitor, aam tor par 6 mahinay tak) ya United Kingdom mein family ke saath rehna (Family visa). Ghalat route refusal ka risk hai.",
        "فیصلہ کریں: برطانیہ میں مختصر خاندانی ملاقات یا خاندان کے ساتھ رہنا۔",
        "قرر: زيارة عائلة قصيرة إلى بريطانيا أم العيش مع العائلة في بريطانيا."), [UK_FAMILY, UK_VISITOR]),
      step(2, q("Family visa partner route: both partners 18+, English knowledge, and minimum income usually £29,000/year combined (exceptions exist). A sponsor on a work/student visa usually means a dependant route instead.",
        "Family visa partner route: dono partner 18+, English, aur minimum income aam tor par £29,000/saal combined (exceptions hain). Sponsor work/student visa par ho to aam tor par dependant route hota hai.",
        "خاندانی ویزا پارٹنر راستہ: دونوں 18+، انگریزی، اور کم از کم آمدنی عام طور پر £29,000 سالانہ۔",
        "مسار شريك تأشيرة العائلة: كلاهما 18+، معرفة إنجليزية، ودخل أدنى عادة £29,000 سنوياً.")),
      step(3, q("Relationship proof: marriage certificate (attested + translated if needed), birth certificates, photos/chat/call history, sponsor passport/status, sponsor income and housing proof.",
        "Rishta saboot: marriage certificate (attested + translation agar chahiye), birth certificates, photos/chat/call history, sponsor passport/status, sponsor income aur rehaish proof.",
        "رشتہ ثبوت: شادی سرٹیفکیٹ، پیدائش سرٹیفکیٹس، تصاویر/چیٹ، اسپانسر آمدنی و رہائش ثبوت۔",
        "إثبات العلاقة: عقد زواج مصدّق، شهادات ميلاد، صور/محادثات، دخل الكفيل وإثبات السكن.")),
      step(4, q("Apply yourself on GOV.UK. Outside the United Kingdom, the family visa fee is £2,064 for partner/parent/child and per dependant, plus healthcare surcharge where it applies — verify on GOV.UK before paying.",
        "GOV.UK par khud apply karein. United Kingdom se bahir family visa fees £2,064 partner/parent/child aur har dependant ke liye hai, plus healthcare surcharge jahan lage — pay karne se pehle GOV.UK par verify karein.",
        "GOV.UK پر خود اپلائی کریں۔ برطانیہ سے باہر خاندانی ویزا فیس £2,064 ہے، علاوہ ہیلتھ کیئر سرچارج۔",
        "قدّم بنفسك في GOV.UK. خارج بريطانيا رسم تأشيرة العائلة £2,064، إضافة إلى رسم الرعاية الصحية حيث ينطبق."),
        [UK_FAMILY], q("Fee: £2,064 + healthcare surcharge where it applies (verify on GOV.UK)", "Fees: £2,064 + healthcare surcharge jahan lage (GOV.UK par verify karein)", "فیس: £2,064 + ہیلتھ کیئر سرچارج", "الرسوم: £2,064 + رسم الرعاية الصحية")),
      step(5, q("Give biometrics at the official visa application centre in your country of residence, keep receipts, and track only on GOV.UK. Nobody can guarantee a visa.",
        "Apne rehne walay mulk ke official visa application centre mein biometrics dein, receipts mehfooz rakhein, aur status sirf GOV.UK par check karein. Visa ki guarantee koi nahi de sakta.",
        "رہائشی ملک کے سرکاری ویزا مرکز میں بائیو میٹرکس دیں اور اسٹیٹس صرف GOV.UK پر چیک کریں۔",
        "أعطِ البصمات في مركز طلب التأشيرة الرسمي في بلد إقامتك وتتبّع في GOV.UK فقط.")),
    ];
    if (door === "transit") return [
      step(1, q("United Kingdom transit: Direct Airside Transit (changing flights without UK border control) or Visitor in Transit (through border control, leaving within 48 hours). Longer or frequent transit may need a Standard Visitor visa. Whether you need one depends on your nationality — check GOV.UK.",
        "United Kingdom transit: Direct Airside Transit (UK border control ke baghair flight change) ya Visitor in Transit (border control se guzar kar 48 ghantay ke andar nikalna). Lambay ya baar baar transit ke liye Standard Visitor visa chahiye ho sakta hai. Aap ko chahiye ya nahi, nationality par hai — GOV.UK check karein.",
        "برطانیہ ٹرانزٹ: ڈائریکٹ ایئر سائیڈ یا وزٹر ان ٹرانزٹ (48 گھنٹے کے اندر نکلنا)۔",
        "عبور بريطانيا: عبور جوي مباشر أو زائر عبور (مغادرة خلال 48 ساعة)."), [UK_TRANSIT]),
      step(2, q("Documents: passport, confirmed onward ticket within 48 hours for Visitor in Transit, destination visa where required, full itinerary. Collecting baggage landside generally needs Visitor in Transit or a visitor visa.",
        "Documents: passport, Visitor in Transit ke liye 48 ghantay ke andar confirmed onward ticket, jahan lazmi ho destination visa, poora itinerary. Baggage landside lena ho to aam tor par Visitor in Transit ya visitor visa chahiye.",
        "دستاویزات: پاسپورٹ، تصدیق شدہ اگلا ٹکٹ، منزل کا ویزا، مکمل سفرنامہ۔",
        "المستندات: جواز، تذكرة متابعة مؤكدة، تأشيرة الوجهة، خط سير كامل."), [UK_TRANSIT],
        q("Visitor in Transit fee: £74.50 (verify on GOV.UK)", "Visitor in Transit fees: £74.50 (GOV.UK par verify karein)", "وزٹر ان ٹرانزٹ فیس: £74.50", "رسم زائر العبور: £74.50"),
        q("Decision usually within 3 weeks; stay under 48 hours", "Faisla aam tor par 3 hafton mein; stay 48 ghantay se kam", "فیصلہ عام طور پر 3 ہفتوں میں؛ قیام 48 گھنٹے سے کم", "القرار عادة خلال 3 أسابيع؛ الإقامة أقل من 48 ساعة")),
      step(3, q("Apply yourself on GOV.UK before travel. The airline can refuse boarding without the right United Kingdom transit visa.",
        "Safar se pehle GOV.UK par khud apply karein. Sahi United Kingdom transit visa na ho to airline boarding rok sakti hai.",
        "سفر سے پہلے GOV.UK پر خود اپلائی کریں۔",
        "قدّم بنفسك في GOV.UK قبل السفر."), [UK_TRANSIT]),
    ];
    return [
      step(1, q(`United Kingdom ${door === "business" ? "business visit" : door === "medical" ? "private medical treatment" : "visit"} is normally the Standard Visitor route, usually up to 6 months. It never allows work in the United Kingdom.`,
        `United Kingdom ${door === "business" ? "business visit" : door === "medical" ? "private medical treatment" : "visit"} aam tor par Standard Visitor route hai, aam tor par 6 mahinay tak. United Kingdom mein kaam kabhi allowed nahi.`,
        `برطانیہ وزٹ عام طور پر اسٹینڈرڈ وزٹر راستہ ہے، عام طور پر 6 مہینے تک۔`,
        `زيارة بريطانيا عادة مسار الزائر القياسي، عادة حتى 6 أشهر.`), [UK_VISITOR]),
      step(2, q(door === "business" ? "Permitted business activities when not paid by a United Kingdom organisation: meetings, conferences, interviews, negotiating/signing deals, trade fairs to promote (not sell). Get the host invitation letter with purpose, dates and host details."
        : door === "medical" ? "Prove your condition, treatment arrangements and ability to pay, with a doctor/consultant letter and hospital confirmation."
        : "Prepare your travel plan, where you will stay, funds proof and return plan.",
        door === "business" ? "Allowed business activities jab United Kingdom organisation pay na kare: meetings, conferences, interviews, deal negotiate/sign, trade fair mein promote (bechna nahi). Host invitation letter maqsad, dates aur host details ke saath lein."
        : door === "medical" ? "Apni bimari, ilaaj arrangements aur pay karne ki salahiyat doctor/consultant letter aur hospital confirmation ke saath sabit karein."
        : "Apna travel plan, kahan thehrenge, funds proof aur wapsi plan tayyar karein.",
        "دستاویزات اور مقصد کا ثبوت تیار کریں۔", "جهّز إثبات الغرض والمستندات.")),
      step(3, q("Apply yourself on GOV.UK and pay only there. Standard Visitor fee is £135 for up to 6 months — verify on GOV.UK before paying. Apply at most 3 months before travel; decisions usually take about 3 weeks.",
        "GOV.UK par khud apply karein aur payment sirf wahin karein. Standard Visitor fees £135 hai 6 mahinay tak — pay karne se pehle GOV.UK par verify karein. Safar se zyada se zyada 3 mahinay pehle apply karein; faisla aam tor par 3 haftay lagta hai.",
        "GOV.UK پر خود اپلائی کریں۔ اسٹینڈرڈ وزٹر فیس £135 ہے۔",
        "قدّم بنفسك في GOV.UK. رسم الزائر القياسي £135."), [UK_VISITOR],
        q("Fee: £135 up to 6 months (verify on GOV.UK)", "Fees: £135, 6 mahinay tak (GOV.UK par verify karein)", "فیس: £135، 6 مہینے تک", "الرسوم: £135 حتى 6 أشهر"),
        q("Apply max 3 months before; decision usually 3 weeks", "Safar se max 3 mahinay pehle apply; faisla aam tor par 3 haftay", "سفر سے زیادہ سے زیادہ 3 مہینے پہلے؛ فیصلہ عام طور پر 3 ہفتے", "قدّم قبل 3 أشهر كحد أقصى؛ القرار عادة 3 أسابيع")),
      step(4, q("Give biometrics at the official centre in your country of residence, keep receipts, track only on GOV.UK. Nobody can guarantee a visa.",
        "Rehne walay mulk ke official centre mein biometrics dein, receipts mehfooz rakhein, status sirf GOV.UK par. Visa ki guarantee koi nahi de sakta.",
        "رہائشی ملک کے سرکاری مرکز میں بائیو میٹرکس دیں۔", "أعطِ البصمات في المركز الرسمي في بلد إقامتك.")),
    ];
  }
  if (dest === "United States") {
    if (door === "family") return [
      step(1, q("Living permanently in the United States needs an immigrant visa. Your sponsor must be a qualifying relative who is a United States citizen or lawful permanent resident; which relatives qualify depends on the sponsor's status — check the official family immigration page below.",
        "United States mein hamesha rehna ho to immigrant visa chahiye. Sponsor qualifying rishtedar hona chahiye jo United States citizen ya lawful permanent resident ho; konsay rishtedar qualify karte hain sponsor status par hai — neeche official family immigration page check karein.",
        "امریکا میں مستقل رہنا ہو تو امیگرنٹ ویزا چاہیے۔ اسپانسر اہل رشتہ دار ہونا چاہیے۔",
        "العيش دائماً في أمريكا يحتاج تأشيرة هجرة. الكفيل قريب مؤهل مواطن أمريكي أو مقيم دائم."), [US_FAMILY]),
      step(2, q("The sponsor usually starts with Form I-130 petition to USCIS. After approval the case moves to the National Visa Center: fees, Affidavit of Support, documents, then a consular interview.",
        "Sponsor aam tor par Form I-130 petition USCIS ko bhej kar shuru karta hai. Approval ke baad case National Visa Center jata hai: fees, Affidavit of Support, documents, phir consular interview.",
        "اسپانسر عام طور پر فارم I-130 درخواست سے شروع کرتا ہے۔",
        "يبدأ الكفيل عادة بعريضة نموذج I-130. بعد الموافقة ينتقل الملف إلى المركز الوطني للتأشيرات.")),
      step(3, q("Relationship proof: marriage/birth certificates with attestation/translation where asked, sponsor status proof, and honest evidence of a real relationship. Pay only official fees on the official sites; never pay an agent for a guaranteed immigrant visa.",
        "Rishta saboot: marriage/birth certificates attestation/translation ke saath jahan manga jaye, sponsor status proof, aur asli rishtay ka sachha saboot. Sirf official sites par official fees dein; guaranteed immigrant visa ke liye agent ko paisay kabhi na dein.",
        "رشتہ ثبوت: شادی/پیدائش سرٹیفکیٹس، اسپانسر حیثیت ثبوت۔",
        "إثبات العلاقة: شهادات زواج/ميلاد وإثبات وضع الكفيل."), [US_FAMILY]),
      step(4, q("Family Preference categories can have long waits by category and country. Check the official Visa Bulletin and track only officially. Nobody can guarantee a visa.",
        "Family Preference categories mein category aur mulk ke hisab se lamba intezar ho sakta hai. Official Visa Bulletin check karein aur status sirf officially dekhein. Visa ki guarantee koi nahi de sakta.",
        "خاندانی ترجیح زمروں میں لمبا انتظار ہو سکتا ہے۔ سرکاری ویزا بلیٹن چیک کریں۔",
        "قد تطول الانتظارات حسب الفئة والبلد. تحقق من نشرة التأشيرات الرسمية.")),
    ];
    const cat = door === "business" ? "B-1 business visitor" : door === "transit" ? "C transit" : door === "medical" ? "B-2 visitor for medical treatment" : "B-2 visitor";
    return [
      step(1, q(`United States route for this purpose is the ${cat} category. A visitor/transit visa never allows employment in the United States.`,
        `Is maqsad ke liye United States route ${cat} category hai. Visitor/transit visa par United States mein nokri kabhi allowed nahi.`,
        `اس مقصد کے لیے امریکا راستہ ${cat} زمرہ ہے۔`,
        `مسار أمريكا لهذا الغرض فئة ${cat}.`), [US_CATS]),
      step(2, q("Prepare purpose proof: invitation/meeting details for business, hospital letter and funds for medical, onward ticket and destination visa for transit, travel plan and return ties for a visit.",
        "Maqsad ka proof tayyar karein: business ke liye invitation/meeting details, medical ke liye hospital letter aur funds, transit ke liye onward ticket aur destination visa, visit ke liye travel plan aur wapsi ties.",
        "مقصد کا ثبوت تیار کریں۔", "جهّز إثبات الغرض.")),
      step(3, q("Fill Form DS-160 yourself, pay only the official fee through the official channel for your country (B1/B2 fee stated in this system: US$185 — verify your exact category fee officially), then attend the embassy/consulate interview where required.",
        "Form DS-160 khud bharein, sirf official fee apne mulk ke official channel se dein (B1/B2 fees is system mein US$185 hai — apni exact category fees officially verify karein), phir jahan lazmi ho embassy/consulate interview dein.",
        "فارم DS-160 خود بھریں اور صرف سرکاری فیس دیں۔",
        "املأ نموذج DS-160 بنفسك وادفع الرسوم الرسمية فقط."), [US_CATS],
        q("B1/B2 fee: US$185 (verify officially)", "B1/B2 fees: US$185 (officially verify karein)", "B1/B2 فیس: US$185", "رسم B1/B2: US$185")),
      step(4, q("Interview honestly: purpose, days, money and return plan. Track only officially. Nobody can guarantee a visa.",
        "Interview mein sach batayein: maqsad, din, paisa aur wapsi plan. Status sirf officially. Visa ki guarantee koi nahi de sakta.",
        "انٹرویو میں سچ بتائیں۔", "في المقابلة كن صادقاً.")),
    ];
  }
  if (dest === "Canada") {
    if (door === "family") return [
      step(1, q("Canada family class covers spouse/common-law/conjugal partner, dependent child, parent, grandparent and specified other relatives. The sponsor is generally a Canadian citizen/permanent resident aged 18+ who signs a support undertaking.",
        "Canada family class mein spouse/common-law/conjugal partner, dependent child, walidain, dada/dadi/nana/nani aur kuch makhsoos rishtedar aate hain. Sponsor aam tor par Canadian citizen/permanent resident 18+ hota hai jo support undertaking sign karta hai.",
        "کینیڈا فیملی کلاس میں شریک حیات، منحصر بچہ، والدین اور دادا دادی شامل ہیں۔",
        "فئة عائلة كندا تشمل الزوج والطفل المعال والوالدين والأجداد."), [CA_FAMILY]),
      step(2, q("Parents/grandparents long stay: Canada Super Visa is multiple-entry up to 10 years with stays up to 5 years per entry; it needs host income/support declaration, private medical insurance and a medical exam. Parents/Grandparents permanent-residence intake is limited and periodic — never assume it is open.",
        "Walidain ki lambi stay: Canada Super Visa multiple-entry 10 saal tak hai, har entry par stay 5 saal tak; host income/support declaration, private medical insurance aur medical exam chahiye. Parents/Grandparents permanent-residence intake limited aur periodic hai — open samajh kar kabhi na chalein.",
        "والدین کی لمبی قیام: کینیڈا سپر ویزا ملٹی پل انٹری 10 سال تک ہے۔",
        "إقامة الوالدين الطويلة: سوبر فيزا كندا متعددة الدخول حتى 10 سنوات."), [CA_FAMILY]),
      step(3, q("Relationship proof: marriage/birth certificates with attestation/translation where asked, sponsor status proof, sponsor income and housing proof.",
        "Rishta saboot: marriage/birth certificates attestation/translation ke saath jahan manga jaye, sponsor status proof, sponsor income aur rehaish proof.",
        "رشتہ ثبوت: شادی/پیدائش سرٹیفکیٹس، اسپانسر حیثیت و آمدنی ثبوت۔",
        "إثبات العلاقة: شهادات زواج/ميلاد وإثبات وضع ودخل الكفيل.")),
      step(4, q("Apply yourself through the official IRCC channel and pay only there. Sponsorship, processing, biometrics and insurance costs are on canada.ca — verify before paying. Visitor visa alone is CAD 100 + biometrics CAD 85 where they apply.",
        "Official IRCC channel se khud apply karein aur payment sirf wahin karein. Sponsorship, processing, biometrics aur insurance kharchay canada.ca par hain — pay karne se pehle verify karein. Visitor visa akela CAD 100 + biometrics CAD 85 hai jahan lage.",
        "سرکاری IRCC چینل سے خود اپلائی کریں۔ اخراجات canada.ca پر ہیں۔",
        "قدّم بنفسك عبر قناة IRCC الرسمية وادفع هناك فقط."), [CA_FAMILY]),
      step(5, q("Give biometrics at the official centre, keep receipts, track only on canada.ca. Nobody can guarantee a visa.",
        "Official centre mein biometrics dein, receipts mehfooz rakhein, status sirf canada.ca par. Visa ki guarantee koi nahi de sakta.",
        "سرکاری مرکز میں بائیو میٹرکس دیں۔", "أعطِ البصمات في المركز الرسمي.")),
    ];
    if (door === "transit") return [
      step(1, q("Canada transit visa is a fee-exempt temporary resident visa for visa-required nationals not eligible for an eTA who transit through Canada in less than 48 hours. Prove transit between international flights, a valid destination visa where required, and that the purpose is solely transit.",
        "Canada transit visa fee-exempt temporary resident visa hai un nationals ke liye jin ko visa chahiye, eTA eligible nahi, aur Canada se 48 ghantay se kam mein guzarte hain. International flights ke darmiyan transit, jahan lazmi ho destination visa, aur sirf transit maqsad sabit karein.",
        "کینیڈا ٹرانزٹ ویزا فیس معاف ہے، 48 گھنٹے سے کم گزرنے کے لیے۔",
        "تأشيرة عبور كندا معفاة من الرسوم للعبور أقل من 48 ساعة."), [CA_TRANSIT],
        q("Canada transit: fee-exempt (verify on canada.ca)", "Canada transit: fee-exempt (canada.ca par verify karein)", "کینیڈا ٹرانزٹ: فیس معاف", "عبور كندا: معفى من الرسوم")),
      step(2, q("Apply yourself through the official IRCC channel before travel and confirm processing time on canada.ca. The airline can refuse boarding without the right Canada transit document.",
        "Safar se pehle official IRCC channel se khud apply karein aur processing time canada.ca par confirm karein. Sahi Canada transit document na ho to airline boarding rok sakti hai.",
        "سفر سے پہلے سرکاری IRCC چینل سے خود اپلائی کریں۔",
        "قدّم بنفسك عبر قناة IRCC الرسمية قبل السفر."), [CA_TRANSIT]),
    ];
    return [
      step(1, q(`Canada ${door === "business" ? "business visit" : door === "medical" ? "medical visit" : "family visit"} normally uses the visitor visa route with purpose proof (invitation, hospital letter, funds, return plan). A visitor visa does not allow work in Canada.`,
        `Canada ${door === "business" ? "business visit" : door === "medical" ? "medical visit" : "family visit"} aam tor par visitor visa route se hota hai maqsad proof ke saath (invitation, hospital letter, funds, wapsi plan). Visitor visa par Canada mein kaam allowed nahi.`,
        `کینیڈا وزٹ عام طور پر وزٹر ویزا راستے سے ہوتا ہے۔`,
        `زيارة كندا عادة عبر مسار تأشيرة الزائر.`)),
      step(2, q("Apply yourself through the official IRCC portal. Visitor visa processing is CAD 100 per person and biometrics CAD 85 per person where they apply — verify on canada.ca before paying.",
        "Official IRCC portal se khud apply karein. Visitor visa processing CAD 100 per person aur biometrics CAD 85 per person hai jahan lage — pay karne se pehle canada.ca par verify karein.",
        "سرکاری IRCC پورٹل سے خود اپلائی کریں۔ وزٹر ویزا CAD 100 اور بائیو میٹرکس CAD 85 ہے۔",
        "قدّم بنفسك عبر بوابة IRCC الرسمية. تأشيرة الزائر CAD 100 والبصمات CAD 85."),
        [], q("Visitor CAD 100 + biometrics CAD 85 (verify on canada.ca)", "Visitor CAD 100 + biometrics CAD 85 (canada.ca par verify karein)", "وزٹر CAD 100 + بائیو میٹرکس CAD 85", "زائر CAD 100 + بصمات CAD 85")),
      step(3, q("Give biometrics at the official centre, keep receipts, track only on canada.ca. Nobody can guarantee a visa.",
        "Official centre mein biometrics dein, receipts mehfooz rakhein, status sirf canada.ca par. Visa ki guarantee koi nahi de sakta.",
        "سرکاری مرکز میں بائیو میٹرکس دیں۔", "أعطِ البصمات في المركز الرسمي.")),
    ];
  }
  if (SCHENGEN_DESTS.has(dest)) {
    if (door === "family") {
      if (dest === "Germany") return [
        step(1, q("Living together long-term in Germany is family reunification, not a short-stay Schengen (Type C) visit. A spouse/registered partner or minor child joins a person with a German residence permit, settlement permit or EU Blue Card; the joining spouse must be at least 18, with health insurance and resources for the family. Language rules depend on the sponsor's status — confirm officially.",
          "Germany mein long-term saath rehna family reunification hai, short-stay Schengen (Type C) visit nahi. Spouse/registered partner ya minor child us banday ke paas jata hai jis ke paas German residence permit, settlement permit ya EU Blue Card ho; joining spouse kam az kam 18 ho, health insurance aur family ke resources hon. Language rules sponsor status par hain — officially confirm karein.",
          "جرمنی میں طویل مدتی ساتھ رہنا خاندانی ملاپ ہے، مختصر شینگن وزٹ نہیں۔",
          "العيش معاً طويلاً في ألمانيا لمّ شمل عائلة، لا زيارة شنغن قصيرة.")),
        step(2, q("Apply for the family-reunification entry visa online via the Federal Foreign Office Consular Services Portal or at the German embassy for your residence. Visa fee €75; residence permit fees in Germany may add up to €100 — verify with your German embassy before paying.",
          "Family-reunification entry visa Federal Foreign Office Consular Services Portal par online ya apne rehne walay mulk ki German embassy se apply karein. Visa fees €75 hai; Germany mein residence permit fees €100 tak aur lag sakti hai — pay karne se pehle German embassy se verify karein.",
          "خاندانی ملاپ انٹری ویزا آن لائن یا جرمن سفارت خانے سے اپلائی کریں۔ فیس €75 ہے۔",
          "قدّم لتأشيرة دخول لمّ الشمل عبر البوابة القنصلية أو سفارة ألمانيا. الرسم €75."),
          [], q("Family-reunification visa fee €75 (verify with German embassy)", "Family-reunification visa fees €75 (German embassy se verify karein)", "خاندانی ملاپ ویزا فیس €75", "رسم تأشيرة لمّ الشمل €75")),
        step(3, q("After arrival in Germany, register your address and apply for the residence permit at the local foreigners authority before the entry visa expires. Parents/parents-in-law may join only in limited cases — confirm with the German embassy/foreigners authority.",
          "Germany pohanchne ke baad address register karein aur entry visa khatam honay se pehle local foreigners authority mein residence permit apply karein. Walidain/sasural walidain sirf limited cases mein join kar sakte hain — German embassy/foreigners authority se confirm karein.",
          "جرمنی پہنچنے کے بعد پتہ رجسٹر کریں اور رہائشی پرمٹ اپلائی کریں۔",
          "بعد الوصول إلى ألمانيا سجّل عنوانك وقدّم لتصريح الإقامة.")),
      ];
      return [
        step(1, q(`Living together long-term in ${dest} is family reunification / a family residence permit — not a short-stay Schengen (Type C) visitor visa, which covers visits up to 90 days only. A sponsor legally resident in ${dest} with a residence permit of at least one year and reasonable prospects of staying permanently may be joined by spouse and minor children; dependent parents or a partner may join only where ${dest} rules allow.`,
          `${dest} mein long-term saath rehna family reunification / family residence permit hai — short-stay Schengen (Type C) visitor visa nahi, jo sirf 90 din tak visit ke liye hai. ${dest} mein legally resident sponsor jis ke paas kam az kam ek saal ka residence permit ho, us ke paas spouse aur minor children aa sakte hain; dependent walidain ya partner sirf jahan ${dest} rules allow karein.`,
          `${dest} میں طویل مدتی ساتھ رہنا خاندانی ملاپ / رہائشی پرمٹ ہے، مختصر شینگن وزٹ نہیں۔`,
          `العيش معاً طويلاً في ${dest} لمّ شمل/تصريح إقامة عائلة، لا تأشيرة شنغن قصيرة.`)),
        step(2, q(`Conditions in ${dest} may include adequate accommodation, health insurance, sufficient regular stable income, and integration/language measures. Family members granted reunification get residence permits of at least one year, renewable, and may need an entry visa first depending on nationality.`,
          `${dest} mein shartein adequate accommodation, health insurance, kaafi regular stable income, aur integration/language measures ho sakti hain. Reunification milne par family members ko kam az kam ek saal ka residence permit milta hai, renewable, aur nationality ke hisab se pehle entry visa chahiye ho sakta hai.`,
          `${dest} میں شرائط مناسب رہائش، صحت انشورنس، مستحکم آمدنی اور زبان اقدامات ہو سکتی ہیں۔`,
          `قد تشمل شروط ${dest} سكناً مناسباً وتأميناً صحياً ودخلاً مستقراً كافياً.`)),
        step(3, q(`Fee and processing time are set by ${dest} national rules — check them on the official ${dest} immigration/embassy page before paying, apply well in advance through the official ${dest} channel, and never pay an agent for a guaranteed family visa.`,
          `Fees aur processing time ${dest} ke national rules se hain — pay karne se pehle official ${dest} immigration/embassy page par check karein, official ${dest} channel se waqt par apply karein, aur guaranteed family visa ke liye agent ko paisay kabhi na dein.`,
          `فیس اور وقت ${dest} کے قومی قواعد سے ہیں — سرکاری صفحے پر چیک کریں۔`,
          `الرسوم والوقت وفق قواعد ${dest} الوطنية — تحقق في الصفحة الرسمية.`)),
      ];
    }
    if (door === "transit") return [
      step(1, q(`${dest} airport transit: a Type A airport transit visa allows transit through the international airport area without entering Schengen. Whether your nationality needs one, and whether an exemption applies to you, must be confirmed for ${dest} on the official page below and with your airline.`,
        `${dest} airport transit: Type A airport transit visa Schengen mein enter kiye baghair international airport area se guzarne deta hai. Aap ki nationality ko chahiye ya nahi, aur exemption lagti hai ya nahi, ${dest} ke liye neeche official page aur airline se confirm karein.`,
        `${dest} ایئرپورٹ ٹرانزٹ: Type A ویزا شینگن میں داخل ہوئے بغیر گزرنے دیتا ہے۔`,
        `عبور مطار ${dest}: تأشيرة عبور مطار Type A تسمح بالمرور دون دخول شنغن.`), [SCHENGEN_ATV]),
      step(2, q(`Leaving the transit area, collecting baggage landside, or travelling through Schengen territory generally needs a Type C short-stay visa instead. Documents: passport, onward ticket, destination visa where required, full itinerary.`,
        `Transit area se bahir jana, baggage landside lena, ya Schengen territory se safar karna ho to aam tor par Type C short-stay visa chahiye. Documents: passport, onward ticket, jahan lazmi ho destination visa, poora itinerary.`,
        `ٹرانزٹ ایریا سے باہر جانا ہو تو عام طور پر Type C ویزا چاہیے۔`,
        `مغادرة منطقة العبور تحتاج عادة تأشيرة Type C.`), [SCHENGEN_ATV, SCHENGEN]),
      step(3, q(`Apply yourself through the official ${dest} consulate/visa centre for your country of residence before travel. The airline can refuse boarding without the right transit visa.`,
        `Safar se pehle apne rehne walay mulk ke official ${dest} consulate/visa centre se khud apply karein. Sahi transit visa na ho to airline boarding rok sakti hai.`,
        `سفر سے پہلے سرکاری ${dest} قونصل خانے سے خود اپلائی کریں۔`,
        `قدّم بنفسك عبر قنصلية ${dest} الرسمية قبل السفر.`)),
    ];
    return [
      step(1, q(`${dest} short-stay Schengen (Type C) allows up to 90 days in any 180-day period for tourism, business, visiting family and medical treatment. Apply at the ${dest} consulate responsible for your residence (main destination rule). Travel medical insurance must cover at least €30,000 throughout Schengen.`,
        `${dest} short-stay Schengen (Type C) kisi bhi 180 din mein 90 din tak tourism, business, family visit aur medical treatment ke liye hai. Apne rehne walay mulk ke zimmedar ${dest} consulate mein apply karein. Travel medical insurance poori Schengen mein kam az kam €30,000 cover kare.`,
        `${dest} مختصر شینگن (Type C) 180 دن میں 90 دن تک ہے۔ سفری طبی انشورنس کم از کم €30,000 ہو۔`,
        `شنغن ${dest} قصيرة الإقامة (Type C) حتى 90 يوماً في 180 يوماً. تأمين طبي لا يقل عن €30,000.`), [SCHENGEN]),
      step(2, q(door === "business" ? `Business documents for ${dest}: official invitation from the inviting company on company paper, signed/stamped, with purpose, dates and host details, plus your company papers and funds proof.`
        : door === "medical" ? `Medical documents for ${dest}: referring doctor/institution certificate plus receiving medical institution confirmation that it can perform the treatment, accepts you as patient, and the estimated cost.`
        : `Documents for ${dest}: passport, travel plan, hotel or host invitation with address, funds proof, return plan and insurance.`,
        door === "business" ? `${dest} business documents: inviting company ka official invitation company paper par, signed/stamped, maqsad, dates aur host details ke saath, plus apni company papers aur funds proof.`
        : door === "medical" ? `${dest} medical documents: referring doctor/institution certificate plus receiving medical institution ki confirmation ke wo ilaaj kar sakta hai, aap ko patient accept karta hai, aur estimated cost.`
        : `${dest} documents: passport, travel plan, hotel ya host invitation address ke saath, funds proof, wapsi plan aur insurance.`,
        `${dest} دستاویزات تیار کریں۔`, `جهّز مستندات ${dest}.`)),
      step(3, q(`Apply yourself through the official ${dest} consulate/visa centre. Schengen short-stay fee is normally €90 for adults and €45 for children aged 6–12 — verify the exact ${dest} fee before paying. Decisions normally take about 15 calendar days after a complete application; apply between 6 months and 15 days before travel.`,
        `Official ${dest} consulate/visa centre se khud apply karein. Schengen short-stay fees aam tor par baron ke liye €90 aur 6–12 saal bachon ke liye €45 hai — pay karne se pehle exact ${dest} fees verify karein. Faisla mukammal application ke baad aam tor par 15 calendar din lagta hai; safar se 6 mahinay se 15 din pehle apply karein.`,
        `سرکاری ${dest} قونصل خانے سے خود اپلائی کریں۔ شینگن فیس عام طور پر €90 ہے۔`,
        `قدّم بنفسك عبر قنصلية ${dest} الرسمية. رسم شنغن عادة €90.`), [SCHENGEN],
        q("Schengen fee normally €90 adults / €45 children 6–12 (verify)", "Schengen fees aam tor par €90 baray / €45 bachay 6–12 (verify karein)", "شینگن فیس عام طور پر €90 / €45", "رسم شنغن عادة €90 / €45"),
        q("Decision normally about 15 days; apply 6 months–15 days before", "Faisla aam tor par 15 din; safar se 6 mahinay–15 din pehle apply", "فیصلہ عام طور پر 15 دن", "القرار عادة 15 يوماً")),
      step(4, q(`Give biometrics at the official centre, keep receipts, track only officially. Nobody can guarantee a visa.`,
        `Official centre mein biometrics dein, receipts mehfooz rakhein, status sirf officially. Visa ki guarantee koi nahi de sakta.`,
        `سرکاری مرکز میں بائیو میٹرکس دیں۔`, `أعطِ البصمات في المركز الرسمي.`)),
    ];
  }
  if (dest === "India" && door === "medical") return [
    step(1, q("India Medical visa is for travelling to India for medical treatment; Medical Attendant visa is for accompanying a patient, maximum two attendants per patient.",
      "India Medical visa India mein ilaaj ke liye hai; Medical Attendant visa mareez ke saath janay ke liye hai, har mareez ke zyada se zyada do attendant.",
      "بھارت میڈیکل ویزا علاج کے لیے ہے؛ اٹینڈنٹ ویزا مریض کے ساتھ جانے کے لیے، زیادہ سے زیادہ دو۔",
      "تأشيرة الهند الطبية للعلاج في الهند؛ وتأشيرة المرافق بحد أقصى مرافقان."), [INDIA_MED]),
    step(2, q("Prepare the hospital acceptance/appointment letter with treatment estimate, medical records, doctor referral, and funds proof for treatment + stay + return. Apply through your own Indian mission/official portal and confirm eligibility for your nationality/residence — do not assume e-Medical eligibility.",
      "Hospital acceptance/appointment letter ilaaj estimate ke saath, medical records, doctor referral, aur ilaaj + stay + wapsi funds proof tayyar karein. Apni Indian mission/official portal se apply karein aur apni nationality/residence ke liye eligibility confirm karein — e-Medical eligibility andaza na lagayein.",
      "اسپتال قبولیت خط، طبی ریکارڈز اور فنڈز ثبوت تیار کریں۔",
      "جهّز خطاب قبول المستشفى والسجلات الطبية وإثبات الأموال."), [INDIA_MED]),
    step(3, q("Register in India within 14 days of arrival if your visa validity exceeds 180 days. Fee depends on nationality and visa type — verify with your Indian mission before paying.",
      "Agar visa validity 180 din se zyada ho to India pohanchne ke 14 din ke andar register karein. Fees nationality aur visa type par hai — pay karne se pehle apni Indian mission se verify karein.",
      "اگر ویزا مدت 180 دن سے زیادہ ہو تو بھارت پہنچنے کے 14 دن کے اندر رجسٹر کریں۔",
      "سجّل في الهند خلال 14 يوماً إن تجاوزت صلاحية التأشيرة 180 يوماً.")),
  ];
  if (dest === "United Arab Emirates" && door === "business") return [
    step(1, q("United Arab Emirates has a visit visa to explore investment/business opportunities: single-entry 60, 90 or 120 days, no United Arab Emirates sponsor/host required for that route, for financially solvent/qualified investors and entrepreneurs or people working in the same line of business at home. Proof of investment/solvency and a refundable guarantee may be required. It does not allow taking a job.",
      "United Arab Emirates mein investment/business explore karne ka visit visa hai: single-entry 60, 90 ya 120 din, is route ke liye United Arab Emirates sponsor/host lazmi nahi, financially solvent/qualified investors aur entrepreneurs ke liye. Investment/solvency proof aur refundable guarantee lag sakti hai. Is par nokri allowed nahi.",
      "متحدہ عرب امارات میں سرمایہ کاری/کاروبار دیکھنے کا وزٹ ویزا ہے: 60، 90 یا 120 دن۔",
      "لدى الإمارات تأشيرة زيارة لاستكشاف الاستثمار/الأعمال: 60 أو 90 أو 120 يوماً."), [UAE_LINK]),
    step(2, q("Apply only through the official United Arab Emirates channel for your emirate/route and verify fees and any refundable guarantee on u.ae before paying — do not rely on agent-quoted totals.",
      "Sirf apne emirate/route ke official United Arab Emirates channel se apply karein aur fees/refundable guarantee pay karne se pehle u.ae par verify karein — agent ke bataye total par bharosa na karein.",
      "صرف سرکاری متحدہ عرب امارات چینل سے اپلائی کریں اور فیس u.ae پر تصدیق کریں۔",
      "قدّم عبر قناة الإمارات الرسمية فقط وتحقق من الرسوم في u.ae."), [UAE_LINK]),
  ];
  return null;
}

/** The exact steps the Guide renders for a destination + origin.
 *  Exported so the matrix test scans the same output the user sees. */
export function scopedProcessSteps(door: string, dest: string, origin = ""): ScopedStep[] {
  const hasDest = !!dest && dest !== "any";
  if (!hasDest) return neutralSteps(door, "");
  return verifiedSteps(door, dest, origin) ?? neutralSteps(door, dest);
}

/* ------------------------------------------------------------------
   Text scrubber for any remaining free-text help lines: a sentence
   may stay only when every country it mentions is the selected
   destination, the user's own origin, or (for Schengen destinations)
   Schengen/EU. Country names come from the full country list plus
   common aliases, currencies and official domains.
   ------------------------------------------------------------------ */
const ALIASES: [RegExp, string][] = [
  [/\bUK\b/, "United Kingdom"],
  [/United Kingdom|British|Britain|gov\.uk|£/i, "United Kingdom"],
  [/\bUSA?\b/, "United States"],
  [/United States|American|travel\.state\.gov|US\$|\bI-130\b|\bB-[12]\b/i, "United States"],
  [/Canada|Canadian|canada\.ca|\bCAD\b|Super Visa/i, "Canada"],
  [/Schengen|home-affairs\.ec\.europa\.eu/i, "Schengen"],
  [/\bEU\b/, "European Union"],
  [/European Union|EEA|€/i, "European Union"],
  [/Saudi|nusuk\.sa|Nusuk|ksavisa/i, "Saudi Arabia"],
  [/Pakistan|Pak Hajj|mora\.gov\.pk|1LINK|PSID|MoRA|CNIC|BEOE|NAVTTC/i, "Pakistan"],
  [/China|Chinese|consular\.mfa\.gov\.cn|china-embassy|\bQ[12]\b|\bS[12]\b/i, "China"],
  [/\bUAE\b|United Arab Emirates|u\.ae/i, "United Arab Emirates"],
  [/Turkiye|Türkiye|Turkish/i, "Turkey (Türkiye)"],
  [/Holland|Dutch/i, "Netherlands"],
  [/Korea/i, "South Korea"],
];
const DEMONYMS: [string, string][] = [
  ["Indian", "India"], ["Pakistani", "Pakistan"], ["Bangladeshi", "Bangladesh"],
  ["Nepali", "Nepal"], ["Afghan", "Afghanistan"], ["Iranian", "Iran"], ["Iraqi", "Iraq"],
  ["Syrian", "Syria"], ["Yemeni", "Yemen"], ["Omani", "Oman"], ["Qatari", "Qatar"],
  ["Kuwaiti", "Kuwait"], ["Bahraini", "Bahrain"], ["Jordanian", "Jordan"], ["Lebanese", "Lebanon"],
  ["Israeli", "Israel"], ["Palestinian", "Palestine"], ["Egyptian", "Egypt"], ["Moroccan", "Morocco"],
  ["Algerian", "Algeria"], ["Tunisian", "Tunisia"], ["Libyan", "Libya"], ["Sudanese", "Sudan"],
  ["Ethiopian", "Ethiopia"], ["Kenyan", "Kenya"], ["Ghanaian", "Ghana"], ["Nigerian", "Nigeria"],
  ["Cameroonian", "Cameroon"], ["Senegalese", "Senegal"], ["German", "Germany"], ["French", "France"],
  ["Spanish", "Spain"], ["Italian", "Italy"], ["Portuguese", "Portugal"], ["Polish", "Poland"],
  ["Swedish", "Sweden"], ["Norwegian", "Norway"], ["Danish", "Denmark"], ["Finnish", "Finland"],
  ["Irish", "Ireland"], ["Greek", "Greece"], ["Czech", "Czechia"], ["Hungarian", "Hungary"],
  ["Romanian", "Romania"], ["Bulgarian", "Bulgaria"], ["Croatian", "Croatia"], ["Serbian", "Serbia"],
  ["Albanian", "Albania"], ["Macedonian", "North Macedonia"], ["Slovenian", "Slovenia"],
  ["Slovak", "Slovakia"], ["Lithuanian", "Lithuania"], ["Latvian", "Latvia"], ["Estonian", "Estonia"],
  ["Icelandic", "Iceland"], ["Swiss", "Switzerland"], ["Austrian", "Austria"], ["Belgian", "Belgium"],
  ["Maltese", "Malta"], ["Cypriot", "Cyprus"], ["Russian", "Russia"], ["Ukrainian", "Ukraine"],
  ["Georgian", "Georgia"], ["Armenian", "Armenia"], ["Azerbaijani", "Azerbaijan"], ["Kazakh", "Kazakhstan"],
  ["Uzbek", "Uzbekistan"], ["Mongolian", "Mongolia"], ["Japanese", "Japan"], ["Thai", "Thailand"],
  ["Vietnamese", "Vietnam"], ["Cambodian", "Cambodia"], ["Malaysian", "Malaysia"], ["Indonesian", "Indonesia"],
  ["Singaporean", "Singapore"], ["Filipino", "Philippines"], ["Philippine", "Philippines"],
  ["Australian", "Australia"], ["Mexican", "Mexico"], ["Brazilian", "Brazil"], ["Chilean", "Chile"],
  ["Peruvian", "Peru"], ["Colombian", "Colombia"], ["Venezuelan", "Venezuela"], ["Cuban", "Cuba"],
  ["Jamaican", "Jamaica"], ["Haitian", "Haiti"], ["Fijian", "Fiji"], ["Samoan", "Samoa"],
  ["Tongan", "Tonga"], ["Taiwanese", "Taiwan"],
];
const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const COUNTRY_RES: [RegExp, string][] = [
  ...ALIASES,
  ...DEMONYMS.map(([d, c]) => [new RegExp(`\\b${d}\\b`, "i"), c] as [RegExp, string]),
  ...[...COUNTRIES, "Kosovo"].map((c) => {
    const core = c.replace(/\s*\([^)]*\)\s*$/, "").trim();
    return [new RegExp(`\\b${escapeRe(core)}\\b`, "i"), c] as [RegExp, string];
  }),
];

export function mentionedCountries(text: string): string[] {
  const found = new Set<string>();
  for (const [re, country] of COUNTRY_RES) if (re.test(text)) found.add(country);
  /* Compound names contain a shorter country name — keep only the
     compound unless the shorter one is also named on its own. */
  const compounds: [string, string][] = [
    ["North Korea", "South Korea"], ["South Sudan", "Sudan"],
    ["Guinea-Bissau", "Guinea"], ["Equatorial Guinea", "Guinea"],
    ["Papua New Guinea", "Guinea"], ["Dominican Republic", "Dominica"],
  ];
  for (const [compound, shorter] of compounds) {
    if (found.has(compound) && !new RegExp(`\\b${shorter}\\b(?!-)`, "i").test(text.replace(new RegExp(compound, "gi"), ""))) {
      found.delete(shorter);
    }
  }
  return [...found];
}

function allowedSet(door: string, dest: string, origin: string): Set<string> {
  const allowed = new Set<string>();
  if (dest && dest !== "any") allowed.add(dest);
  for (const o of origin.split(",").map((s) => s.trim()).filter(Boolean)) allowed.add(o);
  if (SCHENGEN_DESTS.has(dest)) { allowed.add("Schengen"); allowed.add("European Union"); }
  if (door === "hajj" && dest === "Saudi Arabia") allowed.add("Saudi Arabia");
  /* Denmark Work Step 1 names the Collective Agreement Scheme's
     16 eligible countries on purpose — permit exactly those. */
  if (door === "work" && dest === "Denmark") {
    for (const c of DENMARK_COLLECTIVE_AGREEMENT_COUNTRIES) allowed.add(c);
  }
  return allowed;
}

function fragmentOk(text: string, allowed: Set<string>): boolean {
  return mentionedCountries(text).every((c) => allowed.has(c));
}

function cleanParentheticals(text: string, allowed: Set<string>): string {
  return text.replace(/\(([^()]*)\)/g, (_m, inner: string) => {
    const kept = inner.split(/;\s+|\s+\/\s+/).filter((f) => fragmentOk(f, allowed));
    return kept.length ? `(${kept.join("; ")})` : "";
  });
}

/** Keep only sentences/clauses that mention no third country. */
export function scopeTextToDestination(text: string, door: string, dest: string, origin = ""): string {
  const allowed = allowedSet(door, dest, origin);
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
  return fragments.join(" ").replace(/\s+([.,;:!?؟۔])/g, "$1").replace(/\s{2,}/g, " ").trim();
}

export function ProcessSteps({ lang, door, destination, origin }: {
  lang: Lang; door: string; destination?: string; origin?: string;
}) {
  const ctx = loadGlobalContext();
  const dest = destination ?? ctx.destination;
  const org = origin ?? [ctx.residence, ctx.nationality].filter(Boolean).join(",");
  const hasDest = !!dest && dest !== "any";
  const steps = scopedProcessSteps(door, hasDest ? dest : "any", org);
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
            <StructuredText text={pick(lang, s.text)} />
            {(s.fee || s.time) && (
              <span className="mt-2 flex flex-wrap gap-2">
                {s.fee && <span className="rounded-full bg-[#a67c1f]/15 px-3 py-1.5 text-sm font-extrabold">{pick(lang, ["Fee", "Fee", "فیس", "الرسوم"])}: {pick(lang, s.fee)}</span>}
                {s.time && <span className="rounded-full bg-[#15803d]/12 px-3 py-1.5 text-sm font-extrabold">{pick(lang, ["Time", "Waqt", "وقت", "الوقت"])}: {pick(lang, s.time)}</span>}
              </span>
            )}
            {s.links.length > 0 && (
              <DeadlineFeeBox lang={lang} compact className="mt-2" facts={genericDeadlineFee(
                s.time ? pick(lang, s.time) : hasDest
                  ? pick(lang, [`Deadline / apply timing for this ${dest} route is not confirmed in this step — check the exact official ${dest} page below before applying.`, `Is ${dest} route ki deadline / apply timing is step mein confirm nahi — apply se pehle neeche exact official ${dest} page check karein.`, `اس ${dest} راستے کی آخری تاریخ / اپلائی وقت اس قدم میں تصدیق شدہ نہیں — اپلائی سے پہلے نیچے درست سرکاری ${dest} صفحہ دیکھیں۔`, `الموعد النهائي / توقيت التقديم لمسار ${dest} غير مؤكد في هذه الخطوة — تحقق من صفحة ${dest} الرسمية الدقيقة أدناه قبل التقديم.`])
                  : pick(lang, ["Deadline / apply timing depends on the destination country and exact route — choose your country, then check its official page.", "Deadline / apply timing destination mulk aur exact route par depend karta hai — apna mulk choose karein, phir us ka official page check karein.", "آخری تاریخ / اپلائی وقت منزل ملک اور درست راستے پر منحصر ہے — اپنا ملک منتخب کریں، پھر اس کا سرکاری صفحہ دیکھیں۔", "الموعد النهائي / توقيت التقديم يعتمد على بلد الوجهة والمسار الدقيق — اختر بلدك ثم تحقق من صفحته الرسمية."]),
                s.fee ? pick(lang, s.fee) : hasDest
                  ? pick(lang, [`Exact applying fee for this ${dest} route is not confirmed in this step — check the exact official ${dest} page below before paying. Never pay an agent.`, `Is ${dest} route ki exact applying fee is step mein confirm nahi — pay karne se pehle neeche exact official ${dest} page check karein. Agent ko kabhi pay na karein.`, `اس ${dest} راستے کی درست اپلائی فیس اس قدم میں تصدیق شدہ نہیں — ادائیگی سے پہلے نیچے درست سرکاری ${dest} صفحہ دیکھیں۔ ایجنٹ کو کبھی ادائیگی نہ کریں۔`, `رسوم التقديم الدقيقة لمسار ${dest} غير مؤكدة في هذه الخطوة — تحقق من صفحة ${dest} الرسمية الدقيقة أدناه قبل الدفع. لا تدفع لوكيل أبداً.`])
                  : pick(lang, ["Exact applying fee depends on the destination country and exact route — choose your country, then check its official page before paying.", "Exact applying fee destination mulk aur exact route par depend karti hai — apna mulk choose karein, phir pay karne se pehle us ka official page check karein.", "درست اپلائی فیس منزل ملک اور درست راستے پر منحصر ہے — اپنا ملک منتخب کریں، پھر ادائیگی سے پہلے اس کا سرکاری صفحہ دیکھیں۔", "رسوم التقديم الدقيقة تعتمد على بلد الوجهة والمسار الدقيق — اختر بلدك ثم تحقق من صفحته الرسمية قبل الدفع."]),
              )} />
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
          <StructuredText force text={pick(lang, [`No verified official link for ${dest} in this category is loaded in these steps yet — so we show none, rather than another country's link. Use the official ${dest} government / embassy website (type its address yourself, or open it from your option card below if one is shown there) and confirm the route, fee and documents there before paying anyone.`,
            `${dest} ke liye is category ka verified official link in steps mein abhi load nahi hai — is liye koi link nahi dikhaya, doosray mulk ka link bhi nahi. Official ${dest} government / embassy website use karein (address khud type karein, ya neeche option card mein ho to wahan se kholein) aur kisi ko pay karne se pehle route, fees aur documents wahin confirm karein.`,
            `${dest} کے لیے اس زمرے کا تصدیق شدہ سرکاری لنک ان قدموں میں ابھی لوڈ نہیں ہے — اس لیے کوئی لنک نہیں دکھایا، کسی دوسرے ملک کا بھی نہیں۔ سرکاری ${dest} حکومت / سفارت خانہ ویب سائٹ استعمال کریں اور کسی کو ادائیگی سے پہلے راستہ، فیس اور دستاویزات وہیں تصدیق کریں۔`,
            `لا رابط رسمي موثّق لـ${dest} في هذه الفئة محمّل في هذه الخطوات بعد — لذا لا نعرض أي رابط، ولا رابط بلد آخر. استخدم موقع حكومة/سفارة ${dest} الرسمي وأكّد المسار والرسوم والمستندات هناك قبل الدفع لأي أحد.`])} />
        </li>
      )}
      <li className="pt-1 text-sm font-semibold leading-relaxed text-[var(--dim)]">
        <StructuredText force text={hasDest
          ? pick(lang, [`Fees and times change — always verify them on the official ${dest} page for this route before paying. Guidance only, no guarantee.`,
              `Fees aur time badalte hain — pay karne se pehle is route ke liye official ${dest} page par hamesha verify karein. Sirf guidance, guarantee nahi.`,
              `فیس اور وقت بدلتے ہیں — ادائیگی سے پہلے اس راستے کے لیے سرکاری ${dest} صفحے پر ہمیشہ تصدیق کریں۔ صرف رہنمائی، ضمانت نہیں۔`,
              `الرسوم والأوقات تتغير — تحقق دائماً في صفحة ${dest} الرسمية لهذا المسار قبل الدفع. إرشاد فقط، لا ضمان.`])
          : pick(lang, ["Fees and times depend on the destination country — choose your country to see only its official figures. Guidance only, no guarantee.",
              "Fees aur time destination mulk par depend karte hain — apna mulk choose karein taake sirf usi ke official figures dikhen. Sirf guidance, guarantee nahi.",
              "فیس اور وقت منزل ملک پر منحصر ہیں — اپنا ملک منتخب کریں تاکہ صرف اسی کے سرکاری اعداد دکھیں۔ صرف رہنمائی، ضمانت نہیں۔",
              "الرسوم والأوقات تعتمد على بلد الوجهة — اختر بلدك لترى أرقامه الرسمية فقط. إرشاد فقط، لا ضمان."])} />
      </li>
    </ol>
  );
}
