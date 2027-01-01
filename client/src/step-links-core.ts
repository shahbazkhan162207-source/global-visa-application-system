// Step-by-step official links, in order (owner order 29 Dec 2026):
// "tum jab kisa ko links do to step by steps links do jaisa pehla
// university wala us ka bad jidr apply krna ho next phr step by step
// all links jidr jidr us na apply krna ho all must be shown" +
// "dekho jaisa best tarika ho".
//
// Best order everywhere it applies:
//   Step 1 university / programme / job / official route page
//   Step 2 apply portal (EVERY mandatory portal, e.g. both HEC and
//          Tempus for Stipendium Hungaricum, HEC + CSC for China)
//   Step 3 scholarship / funding, when it is a separate place
//   Step 4 documents / required test
//   Step 5 visa (official government page of that one country)
//
// Honesty rules, same as deadline-fee-core:
// - Only links already verified in this codebase are used: the
//   listing/guide/job URL, its official programme-finder source,
//   its verified requirements source, full URLs and bare official
//   domains already written in that listing's own verified steps,
//   and the visa guide of the SAME single destination country.
// - A link is never invented. A step with no verified link says
//   "check official" in words and shows no button.
// - One country's visa link never appears on another country's
//   route: multi-country routes get no single-country visa link.
// - Every step carries deadline + applying fee (exact, FREE, or
//   check-official), so no step can be read without them.
import type { JobChannel, StudyListing } from "./catalogue";
import { GUIDES, type Guide } from "./visa-data";
import { requirementFor } from "./requirements";
import {
  guideDeadlineFee, jobDeadlineFee, studyDeadlineFee,
  type DeadlineFeeFacts,
} from "./deadline-fee-core";
import type { Quad } from "./i18n";
import { countryStudyPortal } from "./country-study-portals";

export interface StepLinkItem { label: string; url: string }
export interface OrderedStep {
  /** Short step name, e.g. "University / programme page". */
  title: Quad;
  /** What the person does at this step, in plain words. */
  what: Quad;
  /** Verified official links for this step, in the order to use them.
   *  Empty = no verified link loaded; `what` says check official. */
  links: StepLinkItem[];
  facts: DeadlineFeeFacts;
}

const q = (en: string, ur: string, urdu: string, ar: string): Quad => [en, ur, urdu, ar];

export const domainOfUrl = (url: string): string => {
  try { return new URL(url).hostname.replace(/^www\./, ""); }
  catch { return url.replace(/^https?:\/\//, "").split("/")[0] ?? url; }
};

const norm = (url: string) => url.trim().replace(/\/$/, "").toLowerCase();

function dedupeLinks(links: StepLinkItem[]): StepLinkItem[] {
  const seen = new Set<string>();
  const out: StepLinkItem[] = [];
  for (const l of links) {
    if (!l.url || !/^https?:\/\//i.test(l.url)) continue;
    const key = norm(l.url);
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(l);
  }
  return out;
}

/** Full URLs and bare official domains already written in a listing's
 *  own verified text (its steps). Nothing is constructed beyond
 *  putting https:// in front of a domain the verified text itself
 *  names as the place to apply/register. */
export function linksMentionedIn(texts: string[]): StepLinkItem[] {
  const out: StepLinkItem[] = [];
  for (const text of texts) {
    for (const m of text.matchAll(/https?:\/\/[^\s"'<>()\]]+/gi)) {
      const url = m[0].replace(/[.,;:]+$/, "");
      out.push({ label: domainOfUrl(url), url });
    }
    for (const m of text.matchAll(/(?<![\w@./-])((?:[a-z0-9-]+\.)+(?:gov\.pk|gov\.uk|gov\.tr|gov\.az|gov\.ro|gov\.my|gov\.id|gov\.sg|gov\.au|gov\.nz|gov\.in|gov\.bd|gov\.lk|gov\.np|gov|edu|ac\.uk|org|com|net|eu|de|fr|nl|it|es|pt|hu|pl|cz|sk|at|be|se|no|dk|fi|ie|ch|kr|jp|cn|qa|sa|ae|tr|pk))\b(?![\w/-])/gi)) {
      const domain = (m[1] ?? "").toLowerCase();
      if (!domain || domain.includes("..")) continue;
      out.push({ label: domain, url: `https://${domain}/` });
    }
  }
  return dedupeLinks(out);
}

const TEST_DOMAIN = /etc\.hec|hat|usat|ielts|toefl|pte|gre|gmat|topik|eps|imat|duolingo|cambridgeenglish/i;
const APPLY_DOMAIN = /apply|scholarship|admission|campus|portal|register|application|tbbs|siacas|oasis|studyinkorea|studyinromania|biasiswa|chevening|usefp|daad|grants\.at|oead|campusfrance|etudesenfrance|inception|etudier|ip-paris|monmaster|trouvermonmaster/i;

/** The visa guide for exactly this one destination, or null.
 *  Multi-country listings deliberately match nothing. */
export function visaGuideForCountry(country: string): Guide | null {
  const c = country.trim();
  if (!c || /multiple|\+|,|\//i.test(c)) return null;
  return GUIDES.find((g) => g.destination === c) ?? null;
}

const CHECK_OFFICIAL_FEE: DeadlineFeeFacts = {
  deadline: "No single fixed deadline is confirmed here — check the official page for this exact step before planning or paying.",
  applicationFee: "Exact applying fee not confirmed here — check the official page before paying. Never pay an agent for this step.",
};

/** Guides whose first link is a GENERAL visa portal that also covers
 *  study/work routes. Visit-only eVisas (Saudi tourist eVisa, Türkiye
 *  tourism/commerce e-Visa, UAE tourist visa, Australia Visitor 600,
 *  Thailand Tourist Visa, Singapore visiting page, Spain/Netherlands
 *  Schengen short-stay pages) are deliberately NOT used as a student/
 *  work visa link — that would be wrong information. */
const GENERAL_VISA_PORTAL_COUNTRIES = new Set([
  "China", "Portugal", "Germany", "United Kingdom", "United States",
  "Canada", "Italy", "France",
]);

function visaStep(country: string, kind: "study" | "work"): OrderedStep {
  const guide = visaGuideForCountry(country);
  const usableGuide = guide && GENERAL_VISA_PORTAL_COUNTRIES.has(guide.destination) ? guide : null;
  const title = q(
    kind === "study" ? "Student visa — official government page" : "Work visa / permit — official government page",
    kind === "study" ? "Student visa — official government page" : "Work visa / permit — official government page",
    kind === "study" ? "اسٹوڈنٹ ویزا — سرکاری حکومتی صفحہ" : "ورک ویزا / پرمٹ — سرکاری حکومتی صفحہ",
    kind === "study" ? "تأشيرة الطالب — صفحة الحكومة الرسمية" : "تأشيرة/تصريح العمل — صفحة الحكومة الرسمية");
  if (usableGuide && usableGuide.links[0]) {
    const guide = usableGuide;
    return {
      title,
      what: q(
        `After admission/offer, apply for the ${guide.destination} visa yourself only on this official ${guide.destination} government page. No other country's visa page applies here.`,
        `Admission/offer ke baad, ${guide.destination} visa sirf is official ${guide.destination} government page par khud apply karein. Kisi doosray mulk ki visa page yahan nahi lagti.`,
        `داخلے/آفر کے بعد، ${guide.destination} ویزا صرف اس سرکاری ${guide.destination} حکومتی صفحے پر خود اپلائی کریں۔`,
        `بعد القبول/العرض، قدّم لتأشيرة ${guide.destination} بنفسك في صفحة حكومة ${guide.destination} الرسمية هذه فقط.`),
      links: guide.links[0] ? [{ label: guide.links[0].label, url: guide.links[0].url }] : [],
      facts: guideDeadlineFee(guide),
    };
  }
  return {
    title,
    what: q(
      `After admission/offer, apply for the visa only through the official government / embassy channel of the exact country of your university/job (${country}). No single-country visa link is loaded here, so check that country's official embassy/government site — never an agent site.`,
      `Admission/offer ke baad, visa sirf apni university/job ke exact mulk (${country}) ke official government / embassy channel se apply karein. Yahan kisi ek mulk ka visa link loaded nahi, is liye usi mulk ki official embassy/government site check karein — agent site kabhi nahi.`,
      `داخلے/آفر کے بعد، ویزا صرف اپنی یونیورسٹی/ملازمت کے درست ملک (${country}) کے سرکاری حکومتی/سفارتی چینل سے اپلائی کریں۔`,
      `بعد القبول/العرض، قدّم للتأشيرة فقط عبر القناة الحكومية/السفارة الرسمية لبلد جامعتك/عملك الدقيق (${country}).`),
    links: [],
    facts: CHECK_OFFICIAL_FEE,
  };
}

/** A requirements source is shown as "official" only when it is the
 *  listing's own site family or a government/university domain.
 *  Third-party guide sites recorded in older data are never
 *  presented as official links. */
function isOfficialRequirementsSource(s: StudyListing, url: string): boolean {
  const d = domainOfUrl(url).toLowerCase();
  const own = domainOfUrl(s.url).toLowerCase();
  if (d === own || d.endsWith(`.${own}`) || own.endsWith(`.${d}`)) return true;
  const programme = domainOfUrl(s.fieldSourceUrl ?? s.medicalSourceUrl ?? "").toLowerCase();
  if (programme && (d === programme || d.endsWith(`.${programme}`))) return true;
  return /(^|\.)(gov|edu|ac\.[a-z]{2}|edu\.[a-z]{2}|gov\.[a-z]{2})$/.test(d) ||
    d.endsWith(".europa.eu");
}

/* ------------------------------------------------------------------ */
/* Study                                                               */
/* ------------------------------------------------------------------ */

export function studyStepLinks(s: StudyListing, now = new Date()): OrderedStep[] {
  const facts = studyDeadlineFee(s, now);
  const mentioned = linksMentionedIn([...s.steps, s.deadlineNote]);
  const programmeUrl = s.fieldSourceUrl ?? s.medicalSourceUrl ?? "";
  const req = requirementFor(s);
  const testLinks = mentioned.filter((l) => TEST_DOMAIN.test(l.url));
  const applyExtra = mentioned.filter((l) =>
    norm(l.url) !== norm(s.url) &&
    norm(l.url) !== norm(programmeUrl) &&
    !TEST_DOMAIN.test(l.url) &&
    !/eiffel/i.test(l.url) &&
    !/france-visas/i.test(l.url) &&
    APPLY_DOMAIN.test(domainOfUrl(l.url)));
  const fundingExtra = mentioned.filter((l) =>
    /funding|scholarship|eiffel/i.test(l.url) &&
    norm(l.url) !== norm(s.url) &&
    !applyExtra.some((a) => norm(a.url) === norm(l.url)));

  // Institution-only routes (Eiffel): the student must NOT be told
  // to apply/upload themselves — only the institution submits.
  const institutionOnly = /student cannot apply directly|you cannot apply yourself|students cannot apply directly/i
    .test(`${s.warning ?? ""} ${s.funding} ${s.eligibility}`);
  const steps: OrderedStep[] = [];

  steps.push({
    title: q("University / programme / official route page", "University / programme / official route page",
      "یونیورسٹی / پروگرام صفحہ", "صفحة الجامعة / البرنامج"),
    what: programmeUrl
      ? q(`First open the official programme finder/catalogue for ${s.institution} and confirm your exact programme, level and intake there.`,
          `Pehle ${s.institution} ka official programme finder/catalogue kholein aur apna exact programme, level aur intake wahin confirm karein.`,
          `پہلے ${s.institution} کا سرکاری پروگرام فائنڈر کھولیں اور اپنا درست پروگرام تصدیق کریں۔`,
          `افتح أولاً دليل البرامج الرسمي لـ ${s.institution} وأكّد برنامجك الدقيق هناك.`)
      : q(`First open the official page for ${s.title} (${s.institution}, ${s.country}) and confirm your exact programme, level, deadline and fee there.`,
          `Pehle ${s.title} (${s.institution}, ${s.country}) ki official page kholein aur exact programme, level, deadline aur fee wahin confirm karein.`,
          `پہلے ${s.title} (${s.institution}، ${s.country}) کا سرکاری صفحہ کھولیں اور تصدیق کریں۔`,
          `افتح أولاً الصفحة الرسمية لـ ${s.title} (${s.institution}، ${s.country}) وأكّد التفاصيل هناك.`),
    links: dedupeLinks([{ label: programmeUrl ? `Official programme finder — ${domainOfUrl(programmeUrl)}` : `Official page — ${domainOfUrl(s.url)}`, url: programmeUrl || s.url }]),
    facts,
  });

  steps.push({
    title: institutionOnly
      ? q("Institution submits — you cannot apply directly", "Institution submit karegi — aap direct apply nahi kar sakte",
          "ادارہ جمع کرے گا — آپ براہ راست اپلائی نہیں کر سکتے", "المؤسسة تقدّم — لا يمكنك التقديم مباشرة")
      : q("Apply here — official apply portal(s)", "Apply yahan karein — official apply portal(s)",
          "یہاں اپلائی کریں — سرکاری پورٹل", "قدّم هنا — بوابة التقديم الرسمية"),
    what: institutionOnly
      ? q("Do NOT apply yourself here: only the institution (your chosen university) can submit this nomination/application. Contact its International Relations / international office today, confirm its own internal deadline (earlier than the date above), and give your documents to the institution. The official call page linked here is for reading the rules — it is not a student application portal. Never pay anyone promising to submit for you.",
          "Yahan khud apply NA karein: sirf institution (aap ki chosen university) hi yeh nomination/application submit kar sakti hai. Aaj hi us ke International Relations / international office se rabta karein, us ki apni internal deadline confirm karein (oopar wali date se pehle hoti hai), aur documents institution ko dein. Yahan linked official call page sirf rules parhne ke liye hai — yeh student application portal nahi hai. Submit karne ka wada karne walay ko paisay kabhi na dein.",
          "یہاں خود اپلائی نہ کریں: صرف ادارہ (آپ کی منتخب یونیورسٹی) ہی یہ نامزدگی جمع کر سکتا ہے۔ آج ہی اس کے بین الاقوامی دفتر سے رابطہ کریں اور اس کی اندرونی آخری تاریخ تصدیق کریں۔",
          "لا تقدّم بنفسك هنا: المؤسسة فقط (جامعتك المختارة) يمكنها تقديم هذا الترشيح. اتصل بمكتبها الدولي اليوم وأكّد موعدها الداخلي.")
      : applyExtra.length > 0
      ? q("Apply yourself on EVERY portal listed in this step, in this order. Where two portals are listed, both are mandatory — missing one can cancel your application. Create your own account; never give your password/OTP to anyone.",
          "Is step ke HAR portal par isi order mein khud apply karein. Jahan do portal hain, dono lazmi hain — ek miss ho to application cancel ho sakti hai. Apna account khud banayein; password/OTP kisi ko na dein.",
          "اس قدم کے ہر پورٹل پر اسی ترتیب میں خود اپلائی کریں۔ جہاں دو پورٹل ہیں، دونوں لازم ہیں۔",
          "قدّم بنفسك في كل بوابة في هذه الخطوة وبهذا الترتيب. حيث توجد بوابتان فكلتاهما إلزامية.")
      : q("Apply yourself on this official portal. Create your own account with your own email; never give your password/OTP to anyone, and pay only the fee shown inside this portal.",
          "Is official portal par khud apply karein. Apna account apne email se banayein; password/OTP kisi ko na dein, aur sirf portal ke andar dikhne wali fee dein.",
          "اس سرکاری پورٹل پر خود اپلائی کریں۔ اپنا اکاؤنٹ اپنے ای میل سے بنائیں۔",
          "قدّم بنفسك في هذه البوابة الرسمية. أنشئ حسابك ببريدك الخاص."),
    links: dedupeLinks([
      ...(applyExtra.length > 0 && !APPLY_DOMAIN.test(domainOfUrl(s.url))
        ? []
        : [{ label: institutionOnly ? `Official call rules (institution-only) — ${domainOfUrl(s.url)}` : `Apply — ${domainOfUrl(s.url)}`, url: s.url }]),
      ...applyExtra.map((l) => ({ label: institutionOnly ? `Official page — ${l.label}` : `Apply here (mandatory where stated) — ${l.label}`, url: l.url })),
    ]),
    facts,
  });

  {
    steps.push({
      title: q("Scholarship / funding", "Scholarship / funding",
        "اسکالرشپ / فنڈنگ", "المنحة / التمويل"),
      what: institutionOnly
        ? q("This scholarship itself is the institution's nomination: the institution includes it with its submission in Step 2. Confirm the institution's internal process and internal deadline with its international office — there is no separate student scholarship form and no student application in Step 2. Never pay anyone for a nomination.",
            "Yeh scholarship khud institution ki nomination hai: institution ise Step 2 ki apni submission ke saath shamil karegi. Institution ke international office se us ka internal process aur internal deadline confirm karein — alag student scholarship form nahi hai aur Step 2 mein student application nahi hai. Nomination ke paisay kisi ko kabhi na dein.",
            "یہ اسکالرشپ خود ادارے کی نامزدگی ہے: ادارہ اسے قدم 2 کی اپنی جمع آوری کے ساتھ شامل کرے گا۔ ادارے کے بین الاقوامی دفتر سے اس کا اندرونی عمل اور آخری تاریخ تصدیق کریں۔",
            "هذه المنحة نفسها ترشيح المؤسسة: تدرجها المؤسسة مع تقديمها في الخطوة 2. أكّد عملية المؤسسة الداخلية وموعدها الداخلي مع مكتبها الدولي.")
        : fundingExtra.length > 0
        ? q("Funding has its own official place for this route — open it here and follow its exact call. Confirm eligibility for your country before applying or paying anything.",
            "Is route ki funding ki apni official jagah hai — yahan kholein aur us ki exact call follow karein. Apply ya payment se pehle apne mulk ki eligibility confirm karein.",
            "اس راستے کی فنڈنگ کی اپنی سرکاری جگہ ہے — یہاں کھولیں۔",
            "للتمويل مكان رسمي خاص في هذا المسار — افتحه هنا.")
        : s.scholarship
          ? q("No separate verified funding portal is loaded for this route: scholarship/funding is checked inside the same official application in Step 2 (or on the official page in Step 1). Do not pay anyone for a separate scholarship form.",
            "Is route ke liye alag verified funding portal loaded nahi: scholarship/funding Step 2 ki usi official application ke andar (ya Step 1 ki official page par) check hoti hai. Alag scholarship form ke paisay kisi ko na dein.",
            "اس راستے کے لیے الگ تصدیق شدہ فنڈنگ پورٹل موجود نہیں: اسکالرشپ قدم 2 کی اسی درخواست میں چیک ہوتی ہے۔",
            "لا بوابة تمويل منفصلة موثّقة لهذا المسار: تُفحص المنحة داخل طلب الخطوة 2 نفسه.")
          : q("This is a self-funded programme — there is no automatic scholarship form. Check funding/scholarship possibilities only on the official university page (Step 1) or the official funding page linked here where one is verified. Never pay anyone promising a scholarship.",
              "Yeh self-funded programme hai — automatic scholarship form nahi hai. Funding/scholarship sirf official university page (Step 1) par ya yahan linked verified official funding page par check karein. Scholarship ka wada karne walay ko paisay kabhi na dein.",
              "هذا برنامج ذاتي التمويل — لا نموذج منحة تلقائي. تحقق من التمويل فقط في الصفحة الرسمية للجامعة.",
              "هذا برنامج ذاتي التمويل — لا يوجد نموذج منحة تلقائي. تحقق من التمويل فقط في الصفحة الرسمية للجامعة."),
      links: fundingExtra.length > 0
        ? dedupeLinks(fundingExtra.map((l) => ({ label: `Funding — ${l.label}`, url: l.url })))
        : dedupeLinks([{ label: `Check funding on the official page — ${domainOfUrl(s.url)}`, url: s.url }]),
      facts,
    });
  }

  steps.push({
    title: q("Documents / required test", "Documents / required test",
      "دستاویزات / لازمی ٹیسٹ", "المستندات / الاختبار المطلوب"),
    what: institutionOnly
      ? q("Prepare exactly the documents this route asks for and give them to your institution's international office before ITS internal deadline — the institution uploads/submits them, not you. Do not upload anything to a student portal for this route.",
          "Sirf wohi documents tayyar karein jo yeh route mangta hai aur apni institution ke international office ko US ki internal deadline se pehle dein — institution hi upload/submit karegi, aap nahi. Is route ke liye kisi student portal par kuch upload na karein.",
          "صرف وہی دستاویزات تیار کریں جو یہ راستہ مانگتا ہے اور اپنے ادارے کے بین الاقوامی دفتر کو اس کی اندرونی آخری تاریخ سے پہلے دیں۔",
          "جهّز فقط المستندات التي يطلبها هذا المسار وسلّمها لمكتب مؤسستك الدولي قبل موعدها الداخلي.")
      : q(
      `Prepare exactly the documents and test this route asks for${req.verified ? " (checked on the official source linked here)" : " — programme-dependent, so confirm the exact list on the official page"}. Upload them yourself inside the Step 2 portal before the deadline.`,
      `Sirf wohi documents aur test tayyar karein jo yeh route mangta hai${req.verified ? " (yahan linked official source par check kiya gaya)" : " — programme par depend karta hai, exact list official page par confirm karein"}. Deadline se pehle Step 2 portal mein khud upload karein.`,
      `صرف وہی دستاویزات و ٹیسٹ تیار کریں جو یہ راستہ مانگتا ہے۔ آخری تاریخ سے پہلے قدم 2 پورٹل میں خود اپلوڈ کریں۔`,
      `جهّز فقط المستندات والاختبار الذي يطلبه هذا المسار. ارفعها بنفسك في بوابة الخطوة 2 قبل الموعد النهائي.`),
    links: dedupeLinks([
      ...(req.sourceUrl && isOfficialRequirementsSource(s, req.sourceUrl)
        ? [{ label: `Official requirements/documents — ${domainOfUrl(req.sourceUrl)}`, url: req.sourceUrl }]
        : []),
      ...testLinks.map((l) => ({ label: `Required test registration — ${l.label}`, url: l.url })),
    ]),
    facts: {
      deadline: facts.deadline,
      applicationFee: "Document/test charges are separate from the applying fee above: exact test/attestation fee is not confirmed here — pay only the official test centre / authority amount shown on its official page, with receipt.",
    },
  });

  steps.push(visaStep(s.country, "study"));
  return steps;
}

/* ------------------------------------------------------------------ */
/* Jobs                                                                */
/* ------------------------------------------------------------------ */

export function jobStepLinks(j: JobChannel): OrderedStep[] {
  const facts = jobDeadlineFee(j);
  const mentioned = linksMentionedIn(j.how);
  const applyExtra = mentioned.filter((l) => norm(l.url) !== norm(j.url) && !TEST_DOMAIN.test(l.url));
  const testLinks = mentioned.filter((l) => TEST_DOMAIN.test(l.url));
  const singleCountry = j.countries.length === 1 ? (j.countries[0] ?? "") : "";
  /* Dedicated Work routes (29 Dec 2026): Belgium / Austria / Poland
     and Luxembourg / Ireland General / Finland carry their own
     verified official permit pages in `how`, so the final step
     shows those official links in order instead of a generic
     "no link loaded" step that would contradict them. */
  const dedicatedWorkFinal: OrderedStep | null =
    ["belgium-single-permit", "austria-rwr-blue-card", "poland-residence-work",
     "luxembourg-work", "ireland-general-employment", "finland-work",
     "sweden-work-permit", "france-talent-work", "spain-highly-qualified", "spain-digital-nomad",
     "italy-work", "portugal-work", "czechia-work",
     "greece-work", "malta-work", "hungary-work",
     "romania-work-visa", "croatia-work-permit", "lithuania-work",
     "bulgaria-work", "estonia-work", "slovakia-work",
     "cyprus-work", "latvia-work", "slovenia-work"].includes(j.id)
      ? {
          title: q("Work visa / permit — official government page", "Work visa / permit — official government page",
            "ورک ویزا / پرمٹ — سرکاری حکومتی صفحہ", "تأشيرة/تصريح العمل — صفحة الحكومة الرسمية"),
          what: j.id === "spain-digital-nomad"
            ? q("Spain Digital Nomad: follow the official UGE teleworker route only on the official page(s) in this step, in this order — from abroad, the Spanish consulate teleworker visa (1 year); UGE initial-application fee exactly €73.26, consular fee check the official consulate page. Income €3,000.67/month from 1 Jan 2027 (200% of SMI) is income you show, not an applying fee.",
              "Spain Digital Nomad: official UGE teleworker route sirf is step ki official page(s) par isi order mein follow karein — bahar se Spanish consulate teleworker visa (1 saal); UGE initial-application fees exactly €73.26, consular fees official consulate page par check karein. Income €3,000.67/month 1 Jan 2027 se (SMI ka 200%) aap ki dikhai jane wali income hai, applying fees nahi.",
              "Spain Digital Nomad: سرکاری UGE teleworker راستہ صرف اس قدم کے سرکاری صفحات پر فالو کریں — بیرون ملک سے ہسپانوی قونصل خانہ ویزا (1 سال)؛ UGE فیس درست €73.26۔ آمدنی €3,000.67 ماہانہ درخواست فیس نہیں۔",
              "Spain Digital Nomad: اتبع مسار UGE الرسمي فقط في صفحات هذه الخطوة — من الخارج تأشيرة القنصلية الإسبانية (سنة واحدة)؛ رسم UGE الدقيق €73.26. الدخل €3,000.67 شهرياً ليس رسم تقديم.")
            : q(`After a real employer offer, follow the official ${singleCountry} permit route only on the official page(s) in this step, in this order. No other country's permit page applies here, and the salary threshold is pay to you, not an applying fee.`,
            `Asal employer offer ke baad, official ${singleCountry} permit route sirf is step ki official page(s) par isi order mein follow karein. Kisi doosray mulk ki permit page yahan nahi lagti, aur salary hadd aap ko milne wali tankhwah hai, applying fees nahi.`,
            `اصل آجر پیشکش کے بعد، سرکاری ${singleCountry} پرمٹ راستہ صرف اس قدم کے سرکاری صفحات پر اسی ترتیب میں فالو کریں۔ تنخواہ حد درخواست فیس نہیں۔`,
            `بعد عرض صاحب عمل حقيقي، اتبع مسار تصريح ${singleCountry} الرسمي فقط في صفحات هذه الخطوة الرسمية وبهذا الترتيب. حد الراتب ليس رسم تقديم.`),
          links: dedupeLinks([
            { label: `Official permit page — ${domainOfUrl(j.url)}`, url: j.url },
            ...applyExtra.map((l) => ({ label: `Official page — ${l.label}`, url: l.url })),
          ]),
          facts,
        }
      : null;
  const steps: OrderedStep[] = [
    {
      title: q("Official job list / employer page", "Official job list / employer page",
        "سرکاری ملازمت فہرست / آجر صفحہ", "قائمة الوظائف الرسمية / صفحة صاحب العمل"),
      what: q(`First open this official list/page and find the exact live job/demand. Check its closing date, licence/permission number where shown, and that the employer is real.`,
        `Pehle yeh official list/page kholein aur exact live job/demand dhoondein. Us ki closing date, licence/permission number jahan dikhe, aur employer asal hai ya nahi, check karein.`,
        `پہلے یہ سرکاری فہرست کھولیں اور درست لائیو ملازمت تلاش کریں۔`,
        `افتح أولاً هذه القائمة الرسمية وابحث عن الوظيفة الحية الدقيقة.`),
      links: dedupeLinks([{ label: `Official job list — ${domainOfUrl(j.url)}`, url: j.url }]),
      facts,
    },
    {
      title: q("Apply here — official apply place(s)", "Apply yahan karein — official apply jagah",
        "یہاں اپلائی کریں — سرکاری جگہ", "قدّم هنا — مكان التقديم الرسمي"),
      what: q("Apply yourself only through the official place(s) in this step, with your own account/email. Nobody may charge you for a job, interview or offer letter.",
        "Sirf is step ki official jagah se apne account/email se khud apply karein. Job, interview ya offer letter ke paisay koi nahi le sakta.",
        "صرف اس قدم کی سرکاری جگہ سے اپنے اکاؤنٹ سے خود اپلائی کریں۔",
        "قدّم بنفسك فقط عبر المكان الرسمي في هذه الخطوة وبحسابك الخاص."),
      links: dedupeLinks([
        { label: `Apply — ${domainOfUrl(j.url)}`, url: j.url },
        ...applyExtra.map((l) => ({ label: `Also here — ${l.label}`, url: l.url })),
      ]),
      facts,
    },
    {
      title: q("Documents / required test", "Documents / required test",
        "دستاویزات / لازمی ٹیسٹ", "المستندات / الاختبار المطلوب"),
      what: q(j.documents
        ? `Prepare: ${j.documents}`
        : "Prepare passport, CV, certificates and experience letters; attestation/medical/test only where the official listing asks. Keep originals with you — never hand your passport to an agent.",
        j.documents
          ? `Tayyar karein: ${j.documents}`
          : "Passport, CV, certificates aur experience letters tayyar karein; attestation/medical/test sirf jahan official listing mange. Asal documents apne paas rakhein — passport agent ko kabhi na dein.",
        "پاسپورٹ، CV، سرٹیفکیٹس اور تجربہ خطوط تیار کریں۔ اصل دستاویزات اپنے پاس رکھیں۔",
        "جهّز جواز السفر والسيرة الذاتية والشهادات وخطابات الخبرة. احتفظ بالأصول معك."),
      links: dedupeLinks(testLinks.map((l) => ({ label: `Required test — ${l.label}`, url: l.url }))),
      facts: {
        deadline: facts.deadline,
        applicationFee: "Document/test/medical charges are separate: exact amount is not confirmed here — pay only the official centre/authority amount with receipt, never cash to an agent.",
      },
    },
    dedicatedWorkFinal ?? visaStep(singleCountry || j.countries.join(", "), "work"),
  ];
  if (/^(beoe|oec)-/i.test(j.id)) {
    steps.push({
      title: q("Protector registration (Pakistan, after visa)", "Protector registration (Pakistan, visa ke baad)",
        "پروٹیکٹر رجسٹریشن (پاکستان، ویزا کے بعد)", "تسجيل الحماية (باكستان، بعد التأشيرة)"),
      what: q("After the work visa, complete Emigrant's Protector registration through BEOE's official process before travel. This is a government step — pay only official challan amounts.",
        "Work visa ke baad, safar se pehle BEOE ke official process se Emigrant's Protector registration mukammal karein. Yeh government step hai — sirf official challan amount dein.",
        "ورک ویزا کے بعد، سفر سے پہلے BEOE کے سرکاری عمل سے پروٹیکٹر رجسٹریشن مکمل کریں۔",
        "بعد تأشيرة العمل، أكمل تسجيل الحماية عبر عملية BEOE الرسمية قبل السفر."),
      links: [{ label: "BEOE — How to get Emigrant's Protection (official)", url: "https://beoe.gov.pk/how-to-get-emigrants-protection" }],
      facts: {
        deadline: "After visa issuance and before travel — confirm the exact timing/documents on the official BEOE page.",
        applicationFee: "Government challan amounts are displayed at the Protector office / BEOE — no exact total is confirmed here; pay only official challan amounts with receipt.",
      },
    });
  }
  return steps;
}

/* ------------------------------------------------------------------ */
/* Visit / category guides                                             */
/* ------------------------------------------------------------------ */

export function guideStepLinks(g: Guide): OrderedStep[] {
  const facts = guideDeadlineFee(g);
  const docLinks = g.links.filter((l) => /documentation|documents|required/i.test(l.label));
  const otherLinks = g.links.filter((l) => !docLinks.includes(l));
  const steps: OrderedStep[] = [
    {
      title: q(`${g.destination} visa — official route page`, `${g.destination} visa — official route page`,
        `${g.destination} ویزا — سرکاری راستہ صفحہ`, `تأشيرة ${g.destination} — صفحة المسار الرسمية`),
      what: q(`First read the official ${g.destination} route: ${g.formName}. Authority: ${g.authority}.`,
        `Pehle official ${g.destination} route parhein: ${g.formName}. Authority: ${g.authority}.`,
        `پہلے سرکاری ${g.destination} راستہ پڑھیں: ${g.formName}۔`,
        `اقرأ أولاً مسار ${g.destination} الرسمي: ${g.formName}.`),
      links: dedupeLinks(otherLinks.slice(0, 1).map((l) => ({ label: l.label, url: l.url }))),
      facts,
    },
    {
      title: q("Documents needed", "Documents jo chahiye",
        "دستاویزات جو چاہیے", "المستندات المطلوبة"),
      what: q(docLinks.length > 0
        ? "Open the official documentation list here and prepare exactly those documents. Build your file in order before you apply."
        : "Prepare passport, photo, funds proof, travel plan, stay proof/invitation and insurance where the official list asks. Confirm the exact list on the official route page in Step 1 — no separate verified documents link is loaded here.",
        docLinks.length > 0
          ? "Yahan official documentation list kholein aur sirf wohi documents tayyar karein. Apply se pehle file order mein banayein."
          : "Passport, photo, funds proof, travel plan, stay proof/invitation aur jahan official list mange insurance tayyar karein. Exact list Step 1 ki official page par confirm karein — alag verified documents link yahan loaded nahi.",
        "دستاویزات تیار کریں اور درست فہرست قدم 1 کے سرکاری صفحے پر تصدیق کریں۔",
        "جهّز المستندات وأكّد القائمة الدقيقة في الصفحة الرسمية في الخطوة 1."),
      links: dedupeLinks(docLinks.map((l) => ({ label: l.label, url: l.url }))),
      facts: {
        deadline: facts.deadline,
        applicationFee: "Document/insurance charges are separate from the visa fee: exact amount is not confirmed here — pay only official amounts with receipt.",
      },
    },
    {
      title: q("Apply here — official apply page(s)", "Apply yahan karein — official apply page(s)",
        "یہاں اپلائی کریں — سرکاری صفحہ", "قدّم هنا — صفحة التقديم الرسمية"),
      what: q(`${g.whereApply} Apply and pay yourself only on the official page(s) in this step — every official link for this route is shown here, in order.`,
        `${g.whereApply} Apply aur payment sirf is step ki official page(s) par khud karein — is route ke saaray official links yahan order mein hain.`,
        `اپلائی اور ادائیگی صرف اس قدم کے سرکاری صفحات پر خود کریں۔`,
        `قدّم وادفع بنفسك فقط في الصفحات الرسمية في هذه الخطوة.`),
      links: dedupeLinks(otherLinks.map((l) => ({ label: l.label, url: l.url }))),
      facts,
    },
    {
      title: q("Biometrics / appointment / decision", "Biometrics / appointment / faisla",
        "بائیو میٹرکس / اپائنٹمنٹ / فیصلہ", "البصمات / الموعد / القرار"),
      what: q("Give biometrics / attend the appointment only at the official centre named in your application, keep every receipt, and track the decision only on the official site. Nobody can guarantee a visa.",
        "Biometrics / appointment sirf application mein diye official centre mein dein, har receipt mehfooz rakhein, aur faisla sirf official site par check karein. Visa ki guarantee koi nahi de sakta.",
        "بائیو میٹرکس صرف سرکاری مرکز میں دیں اور فیصلہ سرکاری سائٹ پر دیکھیں۔",
        "أعطِ البصمات في المركز الرسمي فقط وتتبّع القرار في الموقع الرسمي فقط."),
      links: [],
      facts,
    },
  ];
  return steps;
}

/** Generic ordered chain for a single verified official link
 *  (category cards, Easy Start generic results, Hajj/Umrah):
 *  check route → documents → apply → appointment/decision.
 *  With no verified link, every step honestly says check official. */
export function singleLinkStepLinks(opts: {
  title: string;
  url: string;
  source: string;
  facts: DeadlineFeeFacts;
  applyWhat?: Quad;
}): OrderedStep[] {
  const has = /^https?:\/\//i.test(opts.url);
  const link = has ? [{ label: `${opts.source || "Official page"} — ${domainOfUrl(opts.url)}`, url: opts.url }] : [];
  const noLink = q(
    "No verified official link is loaded for this exact route yet, so we will not guess one. Use only the official government/embassy channel for your exact country and route — never an agent site.",
    "Is exact route ke liye abhi verified official link loaded nahi, is liye andaza nahi lagayenge. Sirf apne exact mulk aur route ka official government/embassy channel use karein — agent site kabhi nahi.",
    "اس درست راستے کے لیے ابھی تصدیق شدہ سرکاری لنک موجود نہیں۔ صرف سرکاری حکومتی/سفارتی چینل استعمال کریں۔",
    "لا رابط رسمي موثّق لهذا المسار الدقيق بعد. استخدم فقط القناة الحكومية/السفارة الرسمية.");
  return [
    {
      title: q("Official route page — check first", "Official route page — pehle check karein",
        "سرکاری راستہ صفحہ — پہلے دیکھیں", "صفحة المسار الرسمية — تحقق أولاً"),
      what: has
        ? q(`First open the official page for ${opts.title} and confirm eligibility, deadline and fee there.`,
            `Pehle ${opts.title} ki official page kholein aur eligibility, deadline aur fee wahin confirm karein.`,
            `پہلے ${opts.title} کا سرکاری صفحہ کھولیں اور تصدیق کریں۔`,
            `افتح أولاً الصفحة الرسمية لـ ${opts.title} وأكّد التفاصيل هناك.`)
        : noLink,
      links: link,
      facts: opts.facts,
    },
    {
      title: q("Documents needed", "Documents jo chahiye",
        "دستاویزات جو چاہیے", "المستندات المطلوبة"),
      what: q("Prepare exactly the documents the official page lists, in order, before you apply. Keep originals with you.",
        "Sirf wohi documents tayyar karein jo official page list karti hai, order mein, apply se pehle. Asal documents apne paas rakhein.",
        "صرف وہی دستاویزات تیار کریں جو سرکاری صفحہ بتاتا ہے۔",
        "جهّز فقط المستندات التي تذكرها الصفحة الرسمية."),
      links: [],
      facts: {
        deadline: opts.facts.deadline,
        applicationFee: "Document charges are separate from the applying fee: exact amount is not confirmed here — pay only official amounts with receipt.",
      },
    },
    {
      title: q("Apply here — official apply page", "Apply yahan karein — official apply page",
        "یہاں اپلائی کریں — سرکاری صفحہ", "قدّم هنا — صفحة التقديم الرسمية"),
      what: opts.applyWhat ?? (has
        ? q("Apply and pay yourself only on this official page, with your own account/email. Never give your password/OTP to anyone.",
            "Sirf is official page par apne account/email se khud apply aur pay karein. Password/OTP kisi ko na dein.",
            "صرف اس سرکاری صفحے پر اپنے اکاؤنٹ سے خود اپلائی اور ادائیگی کریں۔",
            "قدّم وادفع بنفسك فقط في هذه الصفحة الرسمية وبحسابك الخاص.")
        : noLink),
      links: link,
      facts: opts.facts,
    },
    {
      title: q("Appointment / decision", "Appointment / faisla",
        "اپائنٹمنٹ / فیصلہ", "الموعد / القرار"),
      what: q("Attend any appointment/biometrics only at the official centre named in your application, keep receipts, and track the decision only on the official site. Nobody can guarantee approval.",
        "Appointment/biometrics sirf application mein diye official centre mein dein, receipts mehfooz rakhein, aur faisla sirf official site par check karein. Approval ki guarantee koi nahi de sakta.",
        "اپائنٹمنٹ صرف سرکاری مرکز میں دیں اور فیصلہ سرکاری سائٹ پر دیکھیں۔",
        "احضر الموعد في المركز الرسمي فقط وتتبّع القرار في الموقع الرسمي فقط."),
      links: [],
      facts: opts.facts,
    },
  ];
}


/** Directory-university chain (acceptance fix 29 Dec 2026): the
 *  university itself first, then where to apply, then every further
 *  apply link in sequence. The directory states only name/country/
 *  official website, so programme, deadline and fee stay
 *  check-official on the university's own Admissions page. A
 *  verified country study portal is added in order where one is
 *  loaded; France + residence in Pakistan also gets the mandatory
 *  Études en France / Campus France Pakistan route with its real
 *  closed Candidature dates and PKR 30,000 fee. No apply portal is
 *  ever invented for a country that has none loaded. */
export function universityStepLinks(opts: {
  name: string;
  url: string;
  country: string;
  residence?: string;
  facts: DeadlineFeeFacts;
}): OrderedStep[] {
  const has = /^https?:\/\//i.test(opts.url);
  const uniLink = has
    ? [{ label: `${opts.name} — official university website (${domainOfUrl(opts.url)})`, url: opts.url }]
    : [];
  const portal = countryStudyPortal(opts.country);
  const francePakistan = opts.country === "France" && opts.residence === "Pakistan";
  const applyLinks: StepLinkItem[] = [];
  if (has) {
    applyLinks.push({
      label: `${opts.name} — Admissions / Apply on its official website (${domainOfUrl(opts.url)})`,
      url: opts.url,
    });
  }
  if (portal) applyLinks.push({ label: portal.label, url: portal.url });
  if (francePakistan) {
    applyLinks.push({
      label: "Campus France Pakistan — Études en France mandatory route (official)",
      url: "https://www.pakistan.campusfrance.org/apply-to-french-higher-education-institutions-through-etudes-en-france-candidature-campaign",
    });
  }
  const applyFacts: DeadlineFeeFacts = francePakistan
    ? {
        deadline: "University programme deadline: check official programme page. Études en France Candidature for September 2027 intake from Pakistan is CLOSED — applications closed 15 Dec 2026 and fee payment closed 20 Dec 2026; the Pre-Consular route with a final admission letter for Sep–Nov 2027 closes 30 Aug 2027. Confirm the current route on Campus France Pakistan before planning.",
        applicationFee: "University application fee: not stated in this directory — check official programme page. Études en France fee from Pakistan: PKR 30,000, non-refundable, only after Campus France Pakistan sends its payment request — never pay an agent for this.",
      }
    : opts.facts;
  const steps: OrderedStep[] = [
    {
      title: q(`University first — ${opts.name}`, `Pehle university — ${opts.name}`,
        `پہلے یونیورسٹی — ${opts.name}`, `الجامعة أولاً — ${opts.name}`),
      what: has
        ? q(`Step 1 is this university itself: open the official website of ${opts.name} in ${opts.country} and confirm your exact programme, level, language, deadline and fee there. This directory does not prove the programme exists.`,
            `Step 1 yehi university hai: ${opts.country} mein ${opts.name} ki official website kholein aur exact programme, level, language, deadline aur fee wahin confirm karein. Directory programme ke honay ka saboot nahi hai.`,
            `قدم 1 یہی یونیورسٹی ہے: ${opts.name} کی سرکاری ویب سائٹ کھول کر درست پروگرام خود تصدیق کریں۔`,
            `الخطوة 1 هي هذه الجامعة نفسها: افتح الموقع الرسمي لـ ${opts.name} وأكّد برنامجك الدقيق هناك.`)
        : q(`No verified official website is loaded for ${opts.name} in this directory, so we will not guess one. Search the university's exact official name and verify the domain before applying.`,
            `${opts.name} ki verified official website is directory mein loaded nahi, is liye andaza nahi lagayenge. University ka exact official naam search karke domain verify karein, phir apply karein.`,
            `${opts.name} کی تصدیق شدہ سرکاری ویب سائٹ یہاں موجود نہیں۔`,
            `لا موقع رسمي موثّق محمّل لـ ${opts.name} هنا.`),
      links: uniLink,
      facts: opts.facts,
    },
    {
      title: q("Where to apply — in this order", "Kahan apply karna hai — is order mein",
        "کہاں اپلائی کرنا ہے — اسی ترتیب میں", "أين تقدّم — بهذا الترتيب"),
      what: q(
        `Apply yourself in this order: first the Admissions / Apply route on ${opts.name}'s official website${portal ? `, then the official ${opts.country} study route linked here (${portal.note})` : ""}${francePakistan ? ", and for residence in Pakistan the mandatory Études en France route through Campus France Pakistan" : ""}. If the university page names a different official apply portal, that university instruction wins. Never pay an agent for admission.`,
        `Khud is order mein apply karein: pehle ${opts.name} ki official website par Admissions / Apply${portal ? `, phir yahan diya official ${opts.country} study route` : ""}${francePakistan ? ", aur Pakistan residence ke liye Campus France Pakistan se lazmi Études en France route" : ""}. Agar university page koi aur official apply portal bataye to wohi instruction final hai. Admission ke liye agent ko paisay kabhi na dein.`,
        `خود اسی ترتیب میں اپلائی کریں: پہلے ${opts.name} کی سرکاری ویب سائٹ پر داخلہ/اپلائی، پھر یہاں دیا سرکاری راستہ۔`,
        `قدّم بنفسك بهذا الترتيب: أولاً القبول/التقديم في موقع ${opts.name} الرسمي، ثم المسار الرسمي المرتبط هنا.`),
      links: dedupeLinks(applyLinks),
      facts: applyFacts,
    },
    {
      // Step 3 of 5 (31 Dec 2026): funding is its own step on every
      // university chain. The directory states no funding, so this
      // step can only point at the official university/country
      // pages — it must never claim fully/partially funded.
      title: q("Scholarship / funding — check official only", "Scholarship / funding — sirf official check karein",
        "اسکالرشپ / فنڈنگ — صرف سرکاری چیک کریں", "المنحة / التمويل — تحقق رسمياً فقط"),
      what: q(`Funding for ${opts.name} is not stated in this directory, so we will not call it fully funded, partially funded or self-funded. Check scholarship/funding only on the university's official website${portal ? ` and the official ${opts.country} study route` : ""}: read who can apply, what is covered (tuition only, or tuition + living), and the scholarship deadline — it is often earlier than the admission deadline. Never pay anyone promising a scholarship.`,
        `${opts.name} ki funding is directory mein likhi nahi, is liye hum isay fully funded, partially funded ya self-funded nahi kahenge. Scholarship/funding sirf university ki official website${portal ? ` aur official ${opts.country} study route` : ""} par check karein: kon apply kar sakta hai, kya cover hota hai (sirf tuition, ya tuition + living), aur scholarship deadline — aksar admission deadline se pehle hoti hai. Scholarship ka wada karne walay ko paisay kabhi na dein.`,
        `${opts.name} کی فنڈنگ اس ڈائریکٹری میں نہیں لکھی، اس لیے ہم اسے مکمل یا جزوی فنڈڈ نہیں کہیں گے۔ اسکالرشپ صرف یونیورسٹی کی سرکاری ویب سائٹ پر چیک کریں۔`,
        `تمويل ${opts.name} غير مذكور في هذا الدليل، لذا لن نصفه بأنه ممول كلياً أو جزئياً. تحقق من المنحة فقط في موقع الجامعة الرسمي.`),
      links: dedupeLinks([
        ...uniLink,
        ...(portal ? [{ label: portal.label, url: portal.url }] : []),
      ]),
      facts: {
        deadline: "Scholarship deadline is not stated in this directory — check the official scholarship page; it is often earlier than the admission deadline.",
        applicationFee: "No scholarship applying fee is stated here — a real scholarship does not charge you through an agent. Pay only a fee shown inside the official portal, with receipt.",
      },
    },
    {
      title: q("Documents / required test — confirm before paying", "Documents / required test — pay karne se pehle confirm karein",
        "دستاویزات، آخری تاریخ اور فیس — ادائیگی سے پہلے تصدیق کریں", "المستندات والموعد والرسوم — أكّد قبل الدفع"),
      what: q("Prepare exactly the documents and required test (for example IELTS/TOEFL, marks/GPA, subject prerequisites) the official programme / apply page lists. The directory states no deadline, test or applying fee, so all stay check-official until you read them on that page; tuition is not the application fee.",
        "Sirf wohi documents aur required test (masalan IELTS/TOEFL, marks/GPA, subject prerequisites) tayyar karein jo official programme / apply page list karta hai. Directory deadline, test ya applying fee nahi batati, is liye sab check-official hain jab tak aap us page par na parh lein; tuition application fee nahi hoti.",
        "صرف وہی دستاویزات تیار کریں جو سرکاری پروگرام صفحہ بتاتا ہے۔",
        "جهّز فقط المستندات التي تذكرها صفحة البرنامج الرسمية."),
      links: uniLink,
      facts: applyFacts,
    },
    {
      title: q(`Student visa — ${opts.country} official route only`, `Student visa — sirf ${opts.country} ka official route`,
        `طالب علم ویزا — صرف ${opts.country} کا سرکاری راستہ`, `تأشيرة الطالب — المسار الرسمي لـ ${opts.country} فقط`),
      what: francePakistan
        ? q("After admission and Études en France clearance, apply yourself for the long-stay student visa on France-Visas and attend TLScontact only as instructed officially. Nobody can guarantee a visa.",
            "Admission aur Études en France clearance ke baad long-stay student visa ke liye France-Visas par khud apply karein aur TLScontact sirf official instruction par jayein. Visa ki guarantee koi nahi de sakta.",
            "داخلے اور کلیئرنس کے بعد France-Visas پر خود اپلائی کریں۔",
            "بعد القبول والتخليص، قدّم بنفسك في France-Visas.")
        : q(`After admission, use only ${opts.country}'s official government student-visa route for your residence country. No verified single visa link is loaded on this directory card, so we will not guess one — check the official embassy / government page. Nobody can guarantee a visa.`,
            `Admission ke baad sirf ${opts.country} ka official government student-visa route use karein apne residence mulk ke hisab se. Is directory card par verified single visa link loaded nahi, is liye andaza nahi lagayenge — official embassy / government page check karein. Visa ki guarantee koi nahi de sakta.`,
            `داخلے کے بعد صرف ${opts.country} کا سرکاری طالب علم ویزا راستہ استعمال کریں۔`,
            `بعد القبول، استخدم فقط مسار تأشيرة الطالب الحكومي الرسمي لـ ${opts.country}.`),
      links: francePakistan
        ? [{ label: "France-Visas — long-stay student visa (official)", url: "https://france-visas.gouv.fr/en" }]
        : [],
      facts: {
        deadline: "Visa timing depends on admission and your residence country — check the official government visa page before booking anything.",
        applicationFee: "Visa fee is separate from the university application fee and is not stated on this directory card — pay only the official amount with receipt.",
      },
    },
  ];
  return steps;
}

/* ------------------------------------------------------------------ */
/* Hajj / Umrah (official links already verified in hajj.tsx /        */
/* DATA-PLAN.md — copied exactly, never constructed)                   */
/* ------------------------------------------------------------------ */

import { HAJJ_PAKISTAN_FACTS, UMRAH_OFFICIAL_FACTS } from "./deadline-fee-core";

export function hajjPakistanStepLinks(): OrderedStep[] {
  return [
    {
      title: q("Official Hajj announcement — check first", "Official Hajj announcement — pehle check karein",
        "سرکاری حج اعلان — پہلے دیکھیں", "إعلان الحج الرسمي — تحقق أولاً"),
      what: q("First read the latest official MoRA Hajj announcement: registration status, dates and cost for this cycle.",
        "Pehle MoRA ki latest official Hajj announcement parhein: is cycle ki registration status, dates aur cost.",
        "پہلے وزارت کی تازہ سرکاری حج announcement پڑھیں۔",
        "اقرأ أولاً أحدث إعلان حج رسمي من الوزارة."),
      links: [{ label: "MoRA — latest Hajj announcements (official)", url: "https://www.mora.gov.pk/LatestNews" }],
      facts: HAJJ_PAKISTAN_FACTS,
    },
    {
      title: q("Documents needed", "Documents jo chahiye", "دستاویزات جو چاہیے", "المستندات المطلوبة"),
      what: q("Prepare passport, CNIC, photos and bank details exactly as the official MoRA announcement lists. Keep originals with you.",
        "Passport, CNIC, photos aur bank details bilkul waisay tayyar karein jaisay official MoRA announcement list karti hai. Asal documents apne paas rakhein.",
        "پاسپورٹ، شناختی کارڈ، تصاویر اور بینک تفصیلات سرکاری اعلان کے مطابق تیار کریں۔",
        "جهّز جواز السفر والهوية والصور وتفاصيل البنك كما يذكر الإعلان الرسمي."),
      links: [],
      facts: {
        deadline: HAJJ_PAKISTAN_FACTS.deadline,
        applicationFee: "Document charges are separate from the Hajj package amount: exact amount is not confirmed here — pay only official amounts with receipt.",
      },
    },
    {
      title: q("Apply here — Government Hajj registration", "Apply yahan karein — Government Hajj registration",
        "یہاں اپلائی کریں — سرکاری حج رجسٹریشن", "قدّم هنا — تسجيل الحج الحكومي"),
      what: q("Register yourself only on the official Pak Hajj portal / Pak Hajj app and pay only the official 1LINK PSID amount. Never pay an operator or agent directly for a guaranteed seat.",
        "Sirf official Pak Hajj portal / Pak Hajj app par khud register karein aur sirf official 1LINK PSID amount dein. Guaranteed seat ke naam par operator/agent ko direct kabhi na dein.",
        "صرف سرکاری Pak Hajj پورٹل پر خود رجسٹر کریں اور صرف سرکاری رقم ادا کریں۔",
        "سجّل بنفسك فقط في بوابة Pak Hajj الرسمية وادفع المبلغ الرسمي فقط."),
      links: [{ label: "Pak Hajj portal — Government Hajj online registration (official)", url: "https://hajj.mora.gov.pk/login" }],
      facts: HAJJ_PAKISTAN_FACTS,
    },
    {
      title: q("Official Hajj guide — before travel", "Official Hajj guide — safar se pehle",
        "سرکاری حج گائیڈ — سفر سے پہلے", "دليل الحج الرسمي — قبل السفر"),
      what: q("Read the official Hajj guide before travel: rites, health, luggage and rules. Training/vaccination dates come from MoRA/Directorate announcements.",
        "Safar se pehle official Hajj guide parhein: manasik, sehat, samaan aur rules. Training/vaccination dates MoRA/Directorate announcements se aati hain.",
        "سفر سے پہلے سرکاری حج گائیڈ پڑھیں۔",
        "اقرأ دليل الحج الرسمي قبل السفر."),
      links: [{ label: "Ministry of Hajj & Umrah — official Hajj guide (PDF)", url: "https://haj.gov.sa/-/media/Project/HAJJ/PDF-and-FILES/Awareness-Guides/HAJJ-GUIDE/en-hajj-guide.pdf" }],
      facts: HAJJ_PAKISTAN_FACTS,
    },
  ];
}

export function umrahStepLinks(): OrderedStep[] {
  return [
    {
      title: q("Umrah visa rules & fees — check first", "Umrah visa rules aur fees — pehle check karein",
        "عمرہ ویزا قواعد و فیس — پہلے دیکھیں", "قواعد ورسوم تأشيرة العمرة — تحقق أولاً"),
      what: q("First read the official KSA Visa Umrah page: fee split, validity and season dates for your passport/residence route.",
        "Pehle official KSA Visa Umrah page parhein: fee split, validity aur season dates apne passport/residence route ke hisab se.",
        "پہلے سرکاری KSA Visa عمرہ صفحہ پڑھیں۔",
        "اقرأ أولاً صفحة تأشيرة العمرة الرسمية."),
      links: [{ label: "KSA Visa — Umrah visa fees & rules (official)", url: "https://ksavisa.sa/visa/umrah/details" }],
      facts: UMRAH_OFFICIAL_FACTS,
    },
    {
      title: q("Documents needed", "Documents jo chahiye", "دستاویزات جو چاہیے", "المستندات المطلوبة"),
      what: q("Prepare passport, photo, hotel/transport confirmation and vaccination proof exactly as your official route asks. Pakistan route is usually through a MoRA-attested operator — verify attestation officially before paying.",
        "Passport, photo, hotel/transport confirmation aur vaccination proof bilkul waisay tayyar karein jaisay official route mangta hai. Pakistan route aam tor par MoRA-attested operator se hota hai — pay karne se pehle attestation officially verify karein.",
        "پاسپورٹ، تصویر، ہوٹل/ٹرانسپورٹ تصدیق اور ویکسین ثبوت تیار کریں۔",
        "جهّز جواز السفر والصورة وتأكيد الفندق/النقل وإثبات التطعيم."),
      links: [{ label: "Ministry — official Umrah & visit guide (PDF)", url: "https://haj.gov.sa/-/media/Project/HAJJ/PDF-and-FILES/Awareness-Guides/UMRAH-VISIT-GUIDE/English/EN-Umrah-visit-Guide.pdf" }],
      facts: {
        deadline: UMRAH_OFFICIAL_FACTS.deadline,
        applicationFee: "Hotel/transport/document charges are separate from the Umrah visa fee: confirm the full written split before paying; Nusuk permits are FREE.",
      },
    },
    {
      title: q("Apply here — Nusuk Umrah visa", "Apply yahan karein — Nusuk Umrah visa",
        "یہاں اپلائی کریں — نسک عمرہ ویزا", "قدّم هنا — تأشيرة عمرة نسك"),
      what: q("Apply yourself only through the official Nusuk Umrah route for your eligibility, or your verified MoRA-attested operator where Pakistan rules require it. Pay only official amounts with receipt.",
        "Sirf official Nusuk Umrah route se khud apply karein apni eligibility ke hisab se, ya jahan Pakistan rules lazmi karein verified MoRA-attested operator se. Sirf official amount receipt ke saath dein.",
        "صرف سرکاری نسک عمرہ راستے سے خود اپلائی کریں۔",
        "قدّم بنفسك فقط عبر مسار عمرة نسك الرسمي."),
      links: [{ label: "Nusuk — apply for Umrah visa (official)", url: "https://www.nusuk.sa/en/umrah-visa/" }],
      facts: UMRAH_OFFICIAL_FACTS,
    },
    {
      title: q("Free permits — Umrah & Rawdah", "Free permits — Umrah aur Rawdah",
        "مفت پرمٹ — عمرہ و روضہ", "تصاريح مجانية — العمرة والروضة"),
      what: q("Book the free Umrah permit and Rawdah visit only on official Nusuk/Ministry pages. Anyone charging for these free permits is a scam sign.",
        "Free Umrah permit aur Rawdah visit sirf official Nusuk/Ministry pages par book karein. In free permits ke paisay mangna scam ki nishani hai.",
        "مفت عمرہ پرمٹ اور روضہ زیارت صرف سرکاری صفحات پر بک کریں۔",
        "احجز تصريح العمرة وزيارة الروضة المجانيين في الصفحات الرسمية فقط."),
      links: [
        { label: "Ministry — Umrah permit service (free, official)", url: "https://haj.gov.sa/en/E-Services/Umrah-Permit-Application?sc_lang=en" },
        { label: "Nusuk — book Rawdah visit (free, official)", url: "https://www.nusuk.sa/en/service/rawdah-permit/" },
      ],
      facts: {
        deadline: UMRAH_OFFICIAL_FACTS.deadline,
        applicationFee: "FREE — Nusuk Umrah and Rawdah permits are free. Never pay anyone for these permits.",
      },
    },
  ];
}
