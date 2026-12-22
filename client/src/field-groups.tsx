import {
  BookOpen, Briefcase, Building2, Cpu, FlaskConical, Globe2, HardHat,
  Leaf, Palette, Plane, Scale, Stethoscope, type LucideIcon,
} from "lucide-react";
import type { Quad } from "./i18n";
import type { StudyListing } from "./catalogue";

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
    nameWords: /computer|informatics|information technology|software/i,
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
    nameWords: /arts|humanities|education|pedagog|teacher|social/i,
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

/** Verified routes arranged into field sections (empty sections dropped). */
export function groupListingsByField(listings: StudyListing[]): { group: FieldGroup; items: StudyListing[] }[] {
  return FIELD_GROUPS
    .map((group) => ({ group, items: listings.filter((s) => group.matches(s)) }))
    .filter((x) => x.items.length > 0);
}

/** Directory universities arranged by words in their name only.
 *  Anything with no field word in its name is a general university. */
export function directoryFieldId(name: string): string {
  // Order matters: "University of Science and Technology" is a
  // technology university; "Agricultural University" before science.
  const order = ["medical", "computer", "agriculture", "business", "law", "design", "engineering", "hospitality", "arts", "science"];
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
