import {
  BookOpen, Briefcase, Building2, Cpu, FlaskConical, Globe2, HardHat,
  Leaf, Palette, Plane, Scale, Stethoscope, type LucideIcon,
} from "lucide-react";
import type { Quad } from "./i18n";
import { listingFieldTier, verifiedFields, type StudyListing } from "./catalogue";

/* Field arrangement (owner order 21 Dec 2026): no degree-select step.
   Universities / study routes are arranged field by field — Computer/IT
   separate, Medical separate, then every other field. A verified route
   appears in a field section only when its own verified subjects /
   medicalFields / fieldTags name that field; an "All subjects" route
   goes in the All-subjects section and is never copied into every
   field as if each programme were verified. A route that really
   offers several fields appears in each of those sections.
   Directory universities carry no field data in the source, so they
   are grouped only by words in the university's own name and labelled
   as such — the exact programme must be confirmed officially. */

export interface FieldGroup {
  id: string;
  icon: LucideIcon;
  label: Quad;
  hint: Quad;
  /** Verified-route match from the listing's own verified tags. */
  matches: (s: StudyListing) => boolean;
  /** Directory grouping: words in the university name only. */
  nameWords: RegExp | null;
}

const has = (s: StudyListing, words: string[]) => {
  const hay = [...s.subjects, ...(s.fieldTags ?? [])].join(" | ").toLowerCase();
  return words.some((w) => hay.includes(w));
};

export const FIELD_GROUPS: FieldGroup[] = [
  {
    id: "computer", icon: Cpu,
    label: ["Computer / IT / AI", "Computer / IT / AI", "کمپیوٹر / آئی ٹی / اے آئی", "الحاسوب / تقنية المعلومات / الذكاء الاصطناعي"],
    hint: ["CS, Software, AI, Data, Cyber Security", "CS, Software, AI, Data, Cyber Security", "سی ایس، سافٹ ویئر، اے آئی، ڈیٹا، سائبر سیکیورٹی", "علوم الحاسوب، البرمجيات، الذكاء الاصطناعي، البيانات، الأمن السيبراني"],
    matches: (s) => has(s, ["computer science", "computing", "software engineering", "artificial intelligence", "data science", "cyber", "information systems", "information security"]),
    nameWords: /computer|informatics|information technology|software|artificial intelligence|data science|cyber/i,
  },
  {
    id: "medical", icon: Stethoscope,
    label: ["Medical & Health", "Medical aur Health", "طبی اور صحت", "الطب والصحة"],
    hint: ["Doctor, Dentist, Nursing, Pharmacy…", "Doctor, Dentist, Nursing, Pharmacy…", "ڈاکٹر، ڈینٹسٹ، نرسنگ، فارمیسی…", "طبيب، طبيب أسنان، تمريض، صيدلة…"],
    matches: (s) => (s.medicalFields?.length ?? 0) > 0
      || has(s, ["medicine", "health", "public health", "pharmacy", "nutrition", "biomedical"]),
    nameWords: /medical|medicine|health|dental|nursing|pharmacy|veterinary/i,
  },
  {
    id: "engineering", icon: HardHat,
    label: ["Engineering", "Engineering", "انجینئرنگ", "الهندسة"],
    hint: ["Civil, Electrical, Mechanical, Chemical…", "Civil, Electrical, Mechanical, Chemical…", "سول، الیکٹریکل، مکینیکل، کیمیکل…", "مدنية، كهربائية، ميكانيكية، كيميائية…"],
    matches: (s) => has(s, ["engineering", "mechatronics", "robotics"]),
    nameWords: /technolog|technical|engineering|polytechnic/i,
  },
  {
    id: "business", icon: Briefcase,
    label: ["Business & Finance", "Business aur Finance", "کاروبار اور فنانس", "الأعمال والتمويل"],
    hint: ["MBA, Accounting, Finance, Marketing…", "MBA, Accounting, Finance, Marketing…", "ایم بی اے، اکاؤنٹنگ، فنانس، مارکیٹنگ…", "إدارة أعمال، محاسبة، تمويل، تسويق…"],
    matches: (s) => has(s, ["business", "economics", "accounting", "finance", "marketing", "management"]),
    nameWords: /business|economics|management|finance|commerce/i,
  },
  {
    id: "law", icon: Scale,
    label: ["Law", "Law (Qanoon)", "قانون", "القانون"],
    hint: ["LLB, LLM, International Law", "LLB, LLM, International Law", "ایل ایل بی، ایل ایل ایم، بین الاقوامی قانون", "ليسانس قانون، ماجستير قانون، قانون دولي"],
    matches: (s) => has(s, ["law"]),
    nameWords: /\blaw\b|legal/i,
  },
  {
    id: "science", icon: FlaskConical,
    label: ["Natural Sciences", "Natural Sciences", "قدرتی سائنسز", "العلوم الطبيعية"],
    hint: ["Physics, Chemistry, Biology, Maths, Environment", "Physics, Chemistry, Biology, Maths, Environment", "فزکس، کیمسٹری، بیالوجی، ریاضی، ماحولیات", "فيزياء، كيمياء، أحياء، رياضيات، بيئة"],
    matches: (s) => has(s, ["physical sciences", "bioscience", "mathematics", "environment", "materials science", "chemistry", "statistics", "marine science", "biological"]),
    nameWords: /\bscience/i,
  },
  {
    id: "agriculture", icon: Leaf,
    label: ["Agriculture & Food", "Agriculture aur Food", "زراعت اور خوراک", "الزراعة والغذاء"],
    hint: ["Agriculture, Crop Science, Food Science…", "Agriculture, Crop Science, Food Science…", "زراعت، فصل سائنس، خوراک سائنس…", "زراعة، علوم المحاصيل، علوم الغذاء…"],
    matches: (s) => has(s, ["agriculture", "crop", "food science", "animal science", "forestry"]),
    nameWords: /agricultur|forestry|food/i,
  },
  {
    id: "design", icon: Palette,
    label: ["Architecture & Design", "Architecture aur Design", "فن تعمیر اور ڈیزائن", "العمارة والتصميم"],
    hint: ["Architecture, Urban Planning, Design", "Architecture, Urban Planning, Design", "فن تعمیر، شہری منصوبہ بندی، ڈیزائن", "عمارة، تخطيط حضري، تصميم"],
    matches: (s) => has(s, ["architecture", "urban planning", "design"]),
    nameWords: /architecture|design/i,
  },
  {
    id: "arts", icon: BookOpen,
    label: ["Arts, Education & Social Sciences", "Arts, Education aur Social Sciences", "آرٹس، تعلیم اور سماجی سائنسز", "الآداب والتعليم والعلوم الاجتماعية"],
    hint: ["Teacher, Arts, Media, Public Policy, Islamic Studies", "Teacher, Arts, Media, Public Policy, Islamic Studies", "ٹیچر، آرٹس، میڈیا، پبلک پالیسی، اسلامیات", "تعليم، آداب، إعلام، سياسة عامة، دراسات إسلامية"],
    matches: (s) => has(s, ["arts", "social sciences", "education", "islamic studies", "public policy", "history", "journalism", "media"]),
    nameWords: /arts|humanities|education|pedagog|teacher|social|psychology|journalism|media/i,
  },
  {
    id: "hospitality", icon: Plane,
    label: ["Hospitality & Tourism", "Hospitality aur Tourism", "مہمان نوازی اور سیاحت", "الضيافة والسياحة"],
    hint: ["Hotel Management, Tourism, Culinary", "Hotel Management, Tourism, Culinary", "ہوٹل مینجمنٹ، سیاحت، کھانا پکانا", "إدارة فنادق، سياحة، طهي"],
    matches: (s) => has(s, ["tourism", "hospitality", "culinary"]),
    nameWords: /tourism|hospitality|hotel|culinary/i,
  },
  {
    id: "all", icon: Globe2,
    label: ["All Subjects — choose your programme", "Saaray Subjects — apna programme choose karein", "تمام مضامین — اپنا پروگرام منتخب کریں", "كل المواد — اختر برنامجك"],
    hint: ["Open to many fields — check the exact programme officially", "Bohat si fields ke liye open — exact programme officially check karein", "بہت سی فیلڈز کے لیے کھلا — درست پروگرام سرکاری طور پر چیک کریں", "مفتوح لمجالات كثيرة — تحقق من البرنامج الدقيق رسمياً"],
    // All-subjects routes, plus any route no specific field claimed,
    // so a verified route is never lost from the arrangement.
    matches: (s) => s.subjects.some((x) => x.toLowerCase().includes("all subjects"))
      || !FIELD_GROUPS.slice(0, -1).some((g) => g.matches(s)),
    nameWords: null,
  },
];

export const fieldGroup = (id: string): FieldGroup =>
  FIELD_GROUPS.find((g) => g.id === id) ?? FIELD_GROUPS[FIELD_GROUPS.length - 1]!;

/** Verified routes arranged into field sections (empty sections
 *  dropped). Strict classification: a route sits in a field section
 *  only when its own labels classify into that field; "All subjects"
 *  routes sit only in the All-subjects section, never copied into
 *  every field. */
export function groupListingsByField(listings: StudyListing[]): { group: FieldGroup; items: StudyListing[] }[] {
  return FIELD_GROUPS
    .map((group) => ({
      group,
      items: listings.filter((s) => group.id === "all"
        ? s.subjects.some((x) => x.toLowerCase().includes("all subjects"))
          || ![...s.subjects, ...verifiedFields(s)].some((label) => groupIdForFieldLabel(label))
        : listingMatchesFieldSelection(s, group.id)),
    }))
    .filter((x) => x.items.length > 0);
}

/** Directory universities arranged by words in their name only.
 *  Anything with no field word in its name is a general university. */
export function directoryFieldId(name: string): string {
  // Order matters: "University of Science and Technology" is a
  // technology university; "Agricultural University" before science.
  const order = ["medical", "hospitality", "law", "design", "computer", "agriculture", "business", "arts", "engineering", "science"];
  for (const id of order) {
    const g = fieldGroup(id);
    if (g.nameWords?.test(name)) return id;
  }
  return "general";
}

export const GENERAL_GROUP: FieldGroup = {
  id: "general", icon: Building2,
  label: ["General Universities", "General Universities", "عمومی یونیورسٹیاں", "جامعات عامة"],
  hint: ["Many fields — check programmes on the official website", "Bohat si fields — programmes official website par check karein", "بہت سی فیلڈز — پروگرام سرکاری ویب سائٹ پر چیک کریں", "مجالات كثيرة — تحقق من البرامج في الموقع الرسمي"],
  matches: () => false,
  nameWords: null,
};

export function groupDirectoryByField<T extends { name: string }>(items: T[]): { group: FieldGroup; items: T[] }[] {
  const byId = new Map<string, T[]>();
  for (const item of items) {
    const id = directoryFieldId(item.name);
    byId.set(id, [...(byId.get(id) ?? []), item]);
  }
  return [...FIELD_GROUPS.filter((g) => g.id !== "all"), GENERAL_GROUP]
    .map((group) => ({ group, items: byId.get(group.id) ?? [] }))
    .filter((x) => x.items.length > 0);
}

/* ---- Field / sub-field filtering (owner orders 22 + 27 Dec 2026) ----
   "Jab hum field select karte hain to sirf usi field ki related
   universities show honi chahiye, saari nahi" (22 Dec) and "Ek
   specific course agr nhi ha to us field ke show honi chahiye"
   (27 Dec): once a field is selected, ONLY that field family shows
   — Medical -> only medical, Computer/IT -> only computer/IT — and
   an exact sub-field (Computer Science, Dentist, Civil…) shows the
   exact course FIRST, then every related course in the same field
   family (CS -> Software, AI, Data, Cyber, IT…), clearly labelled
   related, never claimed as the exact course. This applies to
   every study field. Verified routes match on their verified field
   labels only ("All subjects" never counts). Directory universities
   carry no field data, so they match on field words in their own
   name only and are labelled as such; general universities are NOT
   shown under a selected field, because nothing proves they offer it. */

/** Exact verified field labels for each exact sub-field choice. */
export const SUBFIELD_LABELS: Record<string, string[]> = {
  dentist: ["Dentistry (BDS / DDS)"],
  doctor: ["Medicine (MBBS / MD)"],
  nurse: ["Nursing & Midwifery"],
  pharmacy: ["Pharmacy (PharmD)"],
  physio: ["Physiotherapy & Rehabilitation"],
  lab: ["Medical Laboratory Technology", "Radiology / Medical Imaging"],
  publichealth: ["Public Health & Epidemiology"],
  vet: ["Veterinary Medicine (DVM)"],
  cs: ["Computer Science"],
  software: ["Software Engineering"],
  ai: ["Artificial Intelligence"],
  data: ["Data Science", "Statistics"],
  cyber: ["Cybersecurity"],
  itnetworks: ["Information Systems"],
  civil: ["Civil Engineering"],
  electrical: ["Electrical Engineering"],
  mechanical: ["Mechanical Engineering"],
  chemical: ["Chemical Engineering"],
  "computer-eng": ["Computer Engineering"],
  architecture: ["Architecture", "Urban Planning"],
  management: ["Management", "Business Administration (MBA)"],
  accounting: ["Accounting"],
  finance: ["Finance", "Islamic Finance"],
  marketing: ["Marketing"],
  economics: ["Economics"],
  education: ["Education", "Early Childhood Education", "Special Education"],
  law: ["Law (LLB)", "International Law", "Business Law"],
  psychology: ["Psychology"],
  media: ["Journalism & Media"],
  social: ["Social Sciences", "Public Policy", "International Relations", "Political Science", "Sociology"],
  llb: ["Law (LLB)"],
  "international-law": ["International Law"],
  "business-law": ["Business Law"],
  physics: ["Physics"],
  chemistry: ["Chemistry"],
  biology: ["Biological Sciences", "Biomedical Sciences / Biotechnology"],
  maths: ["Mathematics", "Statistics"],
  environment: ["Environmental Science", "Environmental Engineering"],
  "agriculture-general": ["Agriculture"],
  crop: ["Crop / Plant Science"],
  animal: ["Animal Science"],
  food: ["Food Science & Technology", "Nutrition & Dietetics"],
  urban: ["Urban Planning"],
  graphic: ["Design"],
  hotel: ["Hospitality & Hotel Management"],
  tourism: ["Tourism"],
  culinary: ["Culinary Arts"],
};

/* Multi-field selection (owner order 27 Dec 2026: "at a time hum
   different fields bhi select kar sakte hain, jaise CS aur IT ya
   Software — in sab ke related universities bhi dikhen"). A field
   or sub-field answer may hold several ids joined with commas
   ("computer,business" / "cs,itnetworks,software"); every helper
   below understands both the old single id and the multi list, so
   saved answers, search pre-fills and interest records keep
   working. Matching is a UNION: a route/university for ANY
   selected field shows, labelled with the field(s) it matches;
   exact-course matches for any selected course rank first, then
   related courses from the selected field families — never an
   unselected field without a label. */
export const parseSelection = (value?: string): string[] =>
  (value ?? "").split(",").map((x) => x.trim()).filter(Boolean);
export const joinSelection = (ids: string[]): string =>
  [...new Set(ids.filter(Boolean))].join(",");

/** Exact sub-field ids inside a (possibly multi) selection. */
export const exactSubfieldsOf = (subfield?: string): string[] =>
  parseSelection(subfield).filter((id) => !id.startsWith("other") && id in SUBFIELD_LABELS);

/** True when the user picked at least one real exact sub-field
 *  (not only "Other…"). */
export const isExactSubfield = (subfield?: string): boolean =>
  exactSubfieldsOf(subfield).length > 0;

/** Selected exact sub-fields this verified route belongs to
 *  (verified labels only) — used for per-card field labels. */
export function listingMatchedSubfields(s: StudyListing, subfield?: string): string[] {
  const verified = verifiedFields(s);
  return exactSubfieldsOf(subfield).filter((id) =>
    (SUBFIELD_LABELS[id] ?? []).some((l) => verified.includes(l)));
}

/** Verified route belongs to at least one selected exact sub-field. */
export function listingMatchesSubfield(s: StudyListing, subfield?: string): boolean {
  if (!isExactSubfield(subfield)) return true;
  return listingMatchedSubfields(s, subfield).length > 0;
}

/** Plain title for an exact sub-field id (banners / headings). */
export const SUBFIELD_TITLES: Record<string, string> = {
  dentist: "Dentist (BDS / DDS)", doctor: "Doctor (MBBS / MD)",
  nurse: "Nursing & Midwifery", pharmacy: "Pharmacy (PharmD)",
  physio: "Physiotherapy & Rehabilitation", lab: "Medical Laboratory / Radiology",
  publichealth: "Public Health & Epidemiology", vet: "Veterinary Medicine (DVM)",
  cs: "Computer Science (CS)", software: "Software Engineering",
  ai: "Artificial Intelligence (AI)", data: "Data Science",
  cyber: "Cyber Security", itnetworks: "IT / Networks / Information Systems",
  civil: "Civil Engineering", electrical: "Electrical Engineering",
  mechanical: "Mechanical Engineering", chemical: "Chemical Engineering",
  "computer-eng": "Computer Engineering", architecture: "Architecture",
  management: "Management / MBA", accounting: "Accounting",
  finance: "Finance / Islamic Finance", marketing: "Marketing",
  economics: "Economics", education: "Education / Teacher Training",
  law: "Law (LLB / LLM)", psychology: "Psychology",
  media: "Journalism & Media", social: "Social Sciences / Public Policy",
  llb: "Law (LLB)", "international-law": "International Law (LLM)",
  "business-law": "Business / Corporate Law", physics: "Physics",
  chemistry: "Chemistry", biology: "Biological Sciences",
  maths: "Mathematics / Statistics", environment: "Environmental Science",
  "agriculture-general": "Agriculture", crop: "Crop / Plant Science",
  animal: "Animal Science", food: "Food Science & Technology",
  urban: "Urban Planning", graphic: "Graphic / Product Design",
  hotel: "Hotel Management", tourism: "Tourism Management",
  culinary: "Culinary Arts (Chef)",
};

/** The one label that names the user's field selection, or "" when
 *  no specific field is selected ("all" = user asked for everything). */
export function selectedFieldTitle(field?: string, subfield?: string): string {
  const exact = exactSubfieldsOf(subfield);
  if (exact.length) return exact.map((id) => SUBFIELD_TITLES[id] ?? id).join(" + ");
  const fields = parseSelection(field).filter((id) => id !== "all");
  if (!fields.length) return "";
  return fields.map((id) => fieldGroup(id).label[0]).join(" + ");
}

/** Broad field families of every selected exact sub-field. */
export function parentFieldsForSubfields(field?: string, subfield?: string): string[] {
  const parents = parseSelection(field).filter((id) => id !== "all");
  if (parents.length) return parents;
  const out: string[] = [];
  for (const id of exactSubfieldsOf(subfield)) {
    for (const label of SUBFIELD_LABELS[id] ?? []) {
      const g = groupIdForFieldLabel(label);
      if (g && !out.includes(g)) out.push(g);
    }
  }
  return out;
}

/** Broad field family a sub-field belongs to (cs -> computer,
 *  dentist -> medical, civil -> engineering…), from its verified
 *  labels; the flow's own field choice wins when given. */
export function parentFieldForSubfield(field?: string, subfield?: string): string {
  return parentFieldsForSubfields(field, subfield)[0] ?? "";
}

/** Match tier for the user's selection: "exact" = verified for the
 *  exact course chosen; "related" = verified for a related course
 *  in the same field family (shown after exact, labelled related);
 *  "none" = another field family, never shown. Without an exact
 *  sub-field, a broad-field match is "exact" for that field. */
export function listingMatchTier(
  s: StudyListing, field?: string, subfield?: string,
): "exact" | "related" | "none" {
  const exact = exactSubfieldsOf(subfield);
  if (exact.length) {
    if (listingMatchedSubfields(s, subfield).length > 0) return "exact";
    const parents = parentFieldsForSubfields(field, subfield);
    const labels = [...s.subjects, ...verifiedFields(s)];
    if (parents.length && labels.some((label) => {
      const g = groupIdForFieldLabel(label);
      return !!g && parents.includes(g);
    })) return "related";
    // Same taxonomy family even when the broad group differs
    // (e.g. Computer Engineering <-> Computer Science).
    return exact.some((id) => (SUBFIELD_LABELS[id] ?? []).some(
      (label) => listingFieldTier(s, label) === "related")) ? "related" : "none";
  }
  const fields = parseSelection(field);
  if (!fields.length || fields.includes("all")) return "exact";
  const labels = [...s.subjects, ...verifiedFields(s)];
  return labels.some((label) => {
    const g = groupIdForFieldLabel(label);
    return !!g && fields.includes(g);
  }) ? "exact" : "none";
}

/** Verified route belongs to the selected field family — STRICT
 *  about the family (owner 25 Dec 2026: "jo field select ho us
 *  hisab sa university bataya kro, dosri koi na hoya kra"), with
 *  related-course expansion inside that family (27 Dec 2026: a
 *  specific course that is not available still shows every related
 *  course of the same field). "All subjects", a neighbouring
 *  field's name inside a label (Software Engineering is Computer,
 *  not Engineering; Business Law is Law, not Business), or a
 *  generic tag never counts. "all"/empty = all fields asked for. */
export function listingMatchesFieldSelection(
  s: StudyListing, field?: string, subfield?: string,
): boolean {
  return listingMatchTier(s, field, subfield) !== "none";
}

/** Directory-university name words for each exact sub-field. Only a
 *  name that itself names the sub-field counts (e.g. "Dental" for
 *  Dentist) — a general/medical name never proves Dentistry. */
const SUBFIELD_NAME_WORDS: Record<string, RegExp> = {
  dentist: /dental|dentistry|stomatolog/i,
  doctor: /\bmedical\b|\bmedicine\b/i,
  nurse: /nursing|midwifery/i,
  pharmacy: /pharmacy|pharmaceutical/i,
  physio: /physiotherap|rehabilitation/i,
  lab: /medical laboratory|radiology|medical imaging/i,
  publichealth: /public health/i,
  vet: /veterinary/i,
  cs: /computer science|computing|informatics/i,
  software: /software/i,
  ai: /artificial intelligence/i,
  data: /data science/i,
  cyber: /cyber/i,
  itnetworks: /information technology|information systems/i,
  civil: /civil engineering/i,
  electrical: /electrical/i,
  mechanical: /mechanical/i,
  chemical: /chemical/i,
  "computer-eng": /computer engineering/i,
  architecture: /architecture/i,
  management: /management|business administration/i,
  accounting: /accounting/i,
  finance: /finance|banking/i,
  marketing: /marketing/i,
  economics: /economics/i,
  education: /education|pedagog|teacher/i,
  law: /\blaw\b|legal/i,
  psychology: /psychology/i,
  media: /journalism|media|communication/i,
  social: /social|public policy/i,
  llb: /\blaw\b|legal/i,
  "international-law": /international law/i,
  "business-law": /business law|commercial law/i,
  physics: /physics/i,
  chemistry: /chemistry/i,
  biology: /biology|biological|bioscience/i,
  maths: /mathematics|statistics/i,
  environment: /environment/i,
  "agriculture-general": /agricultur/i,
  crop: /crop|plant|horticulture|agronomy/i,
  animal: /animal|livestock/i,
  food: /food/i,
  urban: /urban/i,
  graphic: /design/i,
  hotel: /hotel|hospitality/i,
  tourism: /tourism/i,
  culinary: /culinary/i,
};

/** Directory match tier, judged only by field words in the
 *  university's own name: "exact" names the exact sub-field
 *  (e.g. "Dental" for Dentist, "Computer" for CS); "related" names
 *  the same field family (e.g. a Technology/Software university
 *  for CS, a Medical university for Dentist) — shown after exact
 *  and labelled related, never claimed to offer the exact course.
 *  General universities (no field word) are always "none" under a
 *  selected field, because nothing proves they offer it. */
/** Selected exact sub-fields named in this university's own name. */
export function directoryMatchedSubfields(name: string, subfield?: string): string[] {
  return exactSubfieldsOf(subfield).filter((id) => SUBFIELD_NAME_WORDS[id]?.test(name));
}

export function directoryMatchTier(
  name: string, field?: string, subfield?: string,
): "exact" | "related" | "none" {
  const exact = exactSubfieldsOf(subfield);
  if (exact.length) {
    if (directoryMatchedSubfields(name, subfield).length > 0) return "exact";
    const parents = parentFieldsForSubfields(field, subfield);
    if (!parents.length) return "none";
    if (parents.includes(directoryFieldId(name))) return "related";
    // Technology/technical/polytechnic universities are the related
    // home of Computer/IT courses even though their name classifies
    // as Engineering; likewise any same-family name word counts.
    return parents.some((parent) => {
      const familyWords = parent === "computer"
        ? /computer|informatics|information|software|data|cyber|technolog|technical|polytechnic/i
        : fieldGroup(parent).nameWords;
      return !!familyWords?.test(name);
    }) ? "related" : "none";
  }
  const fields = parseSelection(field);
  if (!fields.length || fields.includes("all")) return "exact";
  return fields.includes(directoryFieldId(name)) ? "exact" : "none";
}

/** Directory university belongs to the selected field family
 *  (exact course name first, related same-field names after). */
export function directoryMatchesFieldSelection(
  name: string, field?: string, subfield?: string,
): boolean {
  return directoryMatchTier(name, field, subfield) !== "none";
}

/** Broad field-group id for a specific verified field label (used to
 *  filter directory universities by the same field the user picked
 *  for verified routes). Null = no name-based group for that label. */
export function groupIdForFieldLabel(label: string): string | null {
  const l = label.trim().toLowerCase();
  if (!l || l === "all subjects" || l === "stem") return null;
  // Order is the strictness: the most specific field wins, so a label
  // is never counted for a neighbouring field just because its name
  // contains that field's word.
  if (/hospitality|hotel management|tourism|culinary/.test(l)) return "hospitality";
  if (/\blaw\b|legal/.test(l)) return "law"; // Business Law -> Law, never Business
  if (/architecture|urban planning|\bdesign\b/.test(l)) return "design";
  if (/software engineering|computer science|computing|artificial intelligence|data science|cyber|information systems|information technology/.test(l)) return "computer";
  if (/medicine|dentistry|nursing|midwifery|pharmacy|physiotherapy|medical|radiology|anaesthesia|anesthesia|operation theatre|optometry|speech therapy|occupational therapy|respiratory|dialysis|cardiac|public health|biomedical|nutrition|dietetics|veterinary|health/.test(l)) return "medical";
  if (/agriculture|crop|plant science|animal science|food science|forestry/.test(l)) return "agriculture";
  if (/business|accounting|finance|marketing|management|economics|supply chain|logistics|entrepreneurship|commerce/.test(l)) return "business";
  if (/psychology|education|teacher|arts|humanities|history|languages|translation|journalism|media|islamic studies|social|public policy|international relations|political|sociology|governance|development studies/.test(l)) return "arts";
  if (/engineering|mechatronics|robotics|materials science|aviation|aircraft|maritime|nautical|trades|vocational/.test(l)) return "engineering";
  if (/mathematics|statistics|physics|chemistry|biological|bioscience|biology|environment|earth science|geology|marine science|physical sciences|natural sciences/.test(l)) return "science";
  return null;
}

/* ---- Study level filtering (owner order 22 Dec 2026) ----
   "Jab study ka poochain to saath yeh bhi ho: konsa BS, MS ya jo jo
   bhi hote hain." The user picks a level (Diploma / Bachelor-BS /
   Master-MS / PhD / Foundation-Language / All) and only routes whose
   stated level includes it show, together with the field filter.
   Directory universities state no level, so they are never claimed
   to offer a level — the exact programme is confirmed officially. */
export const LEVEL_LABELS: Record<string, string> = {
  diploma: "Diploma / Certificate",
  bachelor: "Bachelor / BS",
  master: "Master / MS",
  phd: "PhD / Doctorate",
  foundation: "Foundation / Language / Preparatory",
  all: "All levels",
};

export function listingMatchesLevel(s: StudyListing, level?: string): boolean {
  if (!level || level === "all") return true;
  const text = s.level.toLowerCase();
  switch (level) {
    case "diploma":
      return /diploma|certificate|associate|vocational/.test(text);
    case "bachelor":
      return /bachelor|undergraduate|\bbs\b|\bba\b|\bbsc\b|mbbs|bds|pharmd|\bllb\b|beng/.test(text);
    case "master":
      return /master|postgraduate|\bms\b|\bma\b|\bmsc\b|mba|mphil/.test(text.replace(/undergraduate/g, ""));
    case "phd":
      return /phd|doctorate|doctoral|dphil|research fellowship/.test(text);
    case "foundation":
      return /foundation|preparatory|language|pathway/.test(text);
    default:
      return true;
  }
}
