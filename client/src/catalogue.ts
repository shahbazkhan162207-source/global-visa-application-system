// Verified catalogue — every listing links to its official source.
// Fees/deadlines shown only where the official page stated them (checked 16 Dec 2026).
// Anything not verified says "check the official site" instead of guessing.

export interface StudyListing {
  id: string;
  title: string;
  institution: string;
  country: string;
  region: "Europe" | "Gulf" | "Europe + Gulf" | "Asia" | "North America" | "Oceania" | "Global";
  /** open = apply now; upcoming = expected window, exact dates not announced yet, NOT open;
   *  closed = yearly cycle closed, prepare for next; discontinued = programme ended, do not
   *  prepare for a next Vanier-style cycle; not-open-pakistan = warning only, never apply/pay.
   *  Absent = no confirmed status/deadline — display must say deadline not confirmed, never imply open.
   *  A passed deadline overrides open/upcoming/closed (see effectiveStatus), but a country
   *  ineligibility or discontinued warning stays visible after its stated date passes. */
  status?: "open" | "upcoming" | "closed" | "discontinued" | "not-open-pakistan";
  level: string; // Bachelor / Master / PhD / All
  subjects: string[];
  scholarship: boolean;
  funding: string;
  ielts: string; // "Required" | "Sometimes" | "Check programme"
  minMarks: number | null; // % where officially stated
  budget: "Free to apply" | "Low" | "Medium" | "Check official site";
  deadline: string | null; // ISO date where verified
  deadlineNote: string;
  /** When set, NO days-left countdown is shown anywhere (Guide,
   *  Compare, Saved, Updates, Personal Report): the stored deadline
   *  is an outer/institution/course-dependent bound, not the
   *  student's own date, so a countdown would give false hope
   *  (Eiffel institution-only, Gates course-dependent, Hungaricum
   *  HEC date unconfirmed). The chip shows this label instead;
   *  the date still drives expiry/sorting. */
  deadlineChipLabel?: string;
  /** Nearest actionable round deadline (ISO date) when the stored
   *  `deadline` is a later final round (KAUST: Round 2 closes
   *  3 Jan 2027, final Round 3 deadline 21 Mar 2027). The home
   *  Closing Soon strip counts down to this round first, so a
   *  multi-round listing is never hidden by its final date; after
   *  this round passes it falls back to the stored final deadline. */
  nextRoundDeadline?: string;
  /** Short plain-words note shown with the next-round date on the
   *  home Closing Soon card (what opens next, tentative dates). */
  nextRoundNote?: string;
  /** Verified closing time shown next to the date on the home
   *  Closing Soon card, e.g. "4:00 PM Pakistan time (16:00 PKT)".
   *  Only where the official page states a time — never guessed. */
  deadlineTimeLabel?: string;
  /** Short plain-words context line on the home Closing Soon card
   *  (KAUST nextRoundNote style): who this date is for / what it is
   *  NOT, so a narrow deadline is never read as a general one
   *  (Mundus Journalism programme-only, MEXT school-teachers-only). */
  closingSoonNote?: string;
  /** Bold safety line on the home Closing Soon card, rendered as its
   *  own alert (Eiffel institution-only, MEXT Research closed). */
  closingSoonWarning?: string;
  /** Opt-in: show this listing on the home Closing Soon strip even
   *  though it carries a deadlineChipLabel (institution-only date).
   *  Only honoured when closingSoonWarning is set, so the card can
   *  never appear without its bold warning (Eiffel, 29 Dec 2026). */
  closingSoonInclude?: boolean;
  /** Same-day tie-break on the home Closing Soon strip (lower
   *  first) when several verified deadlines share one date
   *  (3 Jan 2027: KAUST Round 2, Flood Risk, GroundwatCh). */
  closingSoonPriority?: number;
  /** Safety-critical warning that must be rendered as its own bold
   *  alert on every surface showing this listing (Guide card,
   *  compare popup, Personal Report, saved alerts, Official
   *  Updates feed) — never buried inside deadlineNote prose, where
   *  first-sentence truncation can hide it. */
  warning?: string;
  eligibility: string;
  steps: string[];
  url: string;
  source: string;
  lastChecked: string;
  /** Specific medical fields verified on the official programme finder/source.
   *  Absent = not verified for a specific clinical field; "All subjects" or a
   *  generic "Health" tag is never proof MBBS/BDS/clinical programmes exist. */
  medicalFields?: string[];
  medicalNote?: string;
  medicalSourceUrl?: string;
  /** Specific non-medical fields verified on an official programme finder /
   *  catalogue (see fieldSourceUrl + fieldChecked). Programme existence is
   *  NOT proof of scholarship coverage or admission — check the official call. */
  fieldTags?: string[];
  fieldNote?: string;
  fieldSourceUrl?: string;
  fieldChecked?: string;
  /** government = government/public route; private = private university. Absent = government/public route. */
  sector?: "government" | "private";
  tuitionNote?: string;
  recognitionNote?: string;
}
export function studySector(s: StudyListing): "government" | "private" { return s.sector ?? "government"; }
export type FundingKind = "fully-funded" | "partial" | "tuition-only" | "discount" | "self-funded" | "check-official" | "not-open" | "closed";
/** Explicit classification from each listing's verified funding text (17 Dec 2026).
 *  A discount is never fully funded; not-open warnings are never scholarships. */
const FUNDING_KIND_BY_ID: Record<string, FundingKind> = {
  "stipendium-hungaricum": "fully-funded", "kaust": "fully-funded",
  "qatar-uni-undergrad": "fully-funded", "qatar-uni-graduate": "fully-funded",
  "csc-china-hec": "fully-funded", "brunei-bdgs": "fully-funded", // BDGS previous cycle: tuition exemption + BND 500/150 allowances + airfare stated on official MFA page; status CLOSED 15 Feb 2026, next cycle not announced (24 Dec 2026) — CLOSED label, never open
  "singa-singapore": "fully-funded", "mext-teacher-training": "fully-funded",
  "chevening-uk": "fully-funded", "fulbright-usa": "fully-funded",
  "commonwealth-uk": "fully-funded", "commonwealth-shared-uk": "fully-funded", "gks-korea": "fully-funded",
  "mext-japan": "fully-funded", "romania-mfa": "fully-funded",
  "knb-indonesia": "fully-funded", "mis-malaysia": "fully-funded",
  "ireland-goi": "fully-funded", "australia-awards": "fully-funded", "gates-cambridge-uk": "fully-funded",
  "azerbaijan-heydar": "fully-funded", "kau-saudi": "fully-funded",
  "world-in-serbia": "fully-funded",
  "daad-epos": "partial", "hbku": "partial", "italy-self-funded": "partial",
  "eiffel-france": "partial", "slovakia-nsp": "partial",
  "us-pak-knowledge-corridor": "partial", "russia-quota": "partial",
  "aus-sharjah-private": "tuition-only", "aub-beirut-private": "discount",
  "aub-mastercard-foundation": "fully-funded",
  "germany-self-funded": "self-funded", "portugal-study": "self-funded",
  "france-study": "self-funded", "netherlands-study": "self-funded", "uae-study": "self-funded",
  "turkiye-burslari": "check-official", "erasmus-mundus": "check-official",
  "glocal-erasmus": "check-official", "euroculture-erasmus": "check-official",
  "gem-erasmus": "check-official", "clmce-erasmus": "check-official",
  "fipdes-erasmus": "check-official", "epog-jm-erasmus": "check-official",
  "glodep-erasmus": "check-official",
  "daad-database": "check-official", "hkpfs-hongkong": "check-official",
  "maeci-italy": "not-open", "si-sweden-not-open": "not-open",
  "csc-china-type-b": "check-official", "si-pioneering-women-stem-not-open": "not-open",
  "swiss-excellence": "closed",
  "banach-poland-not-open": "not-open", "vlir-belgium-not-open": "not-open",
  "manaaki-nz-not-open": "not-open", "taiwan-icdf-not-open": "not-open",
  "vanier-canada-discontinued": "closed", "cgrs-d-canada": "partial",
  "jj-wbgsp-2027": "fully-funded", "adb-jsp": "fully-funded",
  "nl-scholarship-netherlands": "partial",
  "ernst-mach-worldwide-austria": "closed",
  "ernst-mach-fachhochschule-austria": "check-official",
  "ernst-mach-follow-up-austria": "check-official",
  "ernst-mach-asea-uninet-not-open": "not-open",
};
export function fundingKind(s: StudyListing): FundingKind {
  return FUNDING_KIND_BY_ID[s.id] ?? (s.scholarship ? "check-official" : "self-funded");
}
export const FUNDING_LABELS: Record<FundingKind,string> = {
  "fully-funded":"Fully funded (tuition + living support stated)",
  "partial":"Partial scholarship",
  "tuition-only":"Tuition-only / tuition covered",
  "discount":"Scholarship / discount (not fully funded)",
  "self-funded":"Self-funded (no scholarship in this route)",
  "check-official":"Scholarship — check official coverage",
  "not-open":"Not open to Pakistan — warning only",
  "closed":"Closed / discontinued — do not apply",
};
export type FundingTag = "Government scholarship" | "University scholarship" | "Private discount" | "Foundation / NGO" | "Corporate / company" | "Merit-based" | "Need-based" | "Assistantship (RA/TA)" | "Exchange / programme funding" | "Sports / talent" | "Religious / community" | "Loan (repay — not a scholarship)";
const EXTRA_FUNDING_TAGS: Record<string, FundingTag[]> = {
  "erasmus-mundus": ["Exchange / programme funding", "Merit-based"],
  "mundus-journalism": ["Exchange / programme funding"],
  "flood-risk-management": ["Exchange / programme funding"],
  "groundwatch": ["Exchange / programme funding"],
  "cybersure": ["Exchange / programme funding"],
  "imsiss": ["Exchange / programme funding"],
  "europubhealth-plus": ["Exchange / programme funding"],
  "glocal-erasmus": ["Exchange / programme funding"],
  "euroculture-erasmus": ["Exchange / programme funding"],
  "gem-erasmus": ["Exchange / programme funding"],
  "clmce-erasmus": ["Exchange / programme funding"],
  "fipdes-erasmus": ["Exchange / programme funding"],
  "epog-jm-erasmus": ["Exchange / programme funding"],
  "glodep-erasmus": ["Exchange / programme funding"],
  "slovakia-nsp": ["Exchange / programme funding"],
  "eiffel-france": ["Merit-based"],
  "hkpfs-hongkong": ["Merit-based"],
  "fulbright-usa": ["Merit-based"],
  "italy-self-funded": ["Need-based"],
  "commonwealth-uk": ["Need-based"], "commonwealth-shared-uk": ["Need-based"],
  "qatar-uni-undergrad": ["University scholarship"],
  "qatar-uni-graduate": ["University scholarship"],
  "aus-sharjah-private": ["Private discount", "Merit-based"],
  "aub-beirut-private": ["Private discount", "Merit-based", "Assistantship (RA/TA)"],
  "aub-mastercard-foundation": ["Foundation / NGO", "Need-based"],
};
export function fundingTags(s: StudyListing): FundingTag[] {
  if (fundingKind(s) === "not-open" || fundingKind(s) === "closed" || !s.scholarship) return [];
  const out = new Set<FundingTag>();
  if (studySector(s) === "government") out.add("Government scholarship");
  if (studySector(s) === "private") out.add("University scholarship");
  for (const t of EXTRA_FUNDING_TAGS[s.id] ?? []) out.add(t);
  return [...out];
}
export const FUNDING_TAGS: FundingTag[] = ["Government scholarship","University scholarship","Private discount","Foundation / NGO","Corporate / company","Merit-based","Need-based","Assistantship (RA/TA)","Exchange / programme funding","Sports / talent","Religious / community","Loan (repay — not a scholarship)"];

const CHECKED = "16 Dec 2026";
export const MEDICAL_CHECKED = "17 Dec 2026";

/* ---- Medical & health fields taxonomy (all fields, filterable) ---- */
export interface MedicalField { label: string; group: string; synonyms: string[] }
export const MEDICAL_FIELDS: MedicalField[] = [
  { label: "Medicine (MBBS / MD)", group: "Clinical degrees", synonyms: ["medicine", "mbbs", "md", "doctor", "medical", "general medicine", "physician"] },
  { label: "Dentistry (BDS / DDS)", group: "Clinical degrees", synonyms: ["dentistry", "dentist", "dental", "bds", "dds", "dental medicine", "dental surgery"] },
  { label: "Nursing & Midwifery", group: "Nursing & rehabilitation", synonyms: ["nursing", "nurse", "midwifery", "midwife", "bsn", "patient care"] },
  { label: "Pharmacy (PharmD)", group: "Clinical degrees", synonyms: ["pharmacy", "pharmacist", "pharmd", "pharmaceutical", "pharmacology"] },
  { label: "Physiotherapy & Rehabilitation", group: "Nursing & rehabilitation", synonyms: ["physiotherapy", "physiotherapist", "physio", "dpt", "rehabilitation", "physical therapy"] },
  { label: "Medical Laboratory Technology", group: "Allied Health", synonyms: ["medical laboratory", "lab technician", "mlt", "laboratory technology", "medical lab", "clinical laboratory"] },
  { label: "Radiology / Medical Imaging", group: "Allied Health", synonyms: ["radiology", "radiographer", "medical imaging", "imaging technology", "x-ray", "sonography", "ultrasound"] },
  { label: "Anaesthesia Technology", group: "Allied Health", synonyms: ["anaesthesia", "anesthesia", "anaesthesia technology", "anesthesia technology"] },
  { label: "Operation Theatre Technology", group: "Allied Health", synonyms: ["operation theatre", "operating theatre", "surgical technology", "ott", "operation theater"] },
  { label: "Optometry", group: "Allied Health", synonyms: ["optometry", "optometrist", "vision science", "eye"] },
  { label: "Speech Therapy", group: "Allied Health", synonyms: ["speech therapy", "speech therapist", "speech language", "logopaedics", "audiology"] },
  { label: "Occupational Therapy", group: "Allied Health", synonyms: ["occupational therapy", "occupational therapist", "ergotherapy"] },
  { label: "Respiratory Therapy", group: "Allied Health", synonyms: ["respiratory therapy", "respiratory therapist", "respiratory care"] },
  { label: "Dialysis Technology", group: "Allied Health", synonyms: ["dialysis", "dialysis technology", "renal technology"] },
  { label: "Cardiac Perfusion", group: "Allied Health", synonyms: ["cardiac perfusion", "perfusionist", "perfusion technology", "cardiovascular technology"] },
  { label: "Public Health & Epidemiology", group: "Health sciences", synonyms: ["public health", "epidemiology", "mph", "global health", "community health"] },
  { label: "Biomedical Sciences / Biotechnology", group: "Health sciences", synonyms: ["biomedical", "biotechnology", "bioscience", "biomedical science", "molecular biology", "biochemistry"] },
  { label: "Nutrition & Dietetics", group: "Health sciences", synonyms: ["nutrition", "dietetics", "dietitian", "dietician", "human nutrition", "food science"] },
  { label: "Psychology", group: "Health sciences", synonyms: ["psychology", "psychologist", "clinical psychology", "mental health"] },
  { label: "Veterinary Medicine (DVM)", group: "Clinical degrees", synonyms: ["veterinary", "vet", "dvm", "veterinary medicine", "animal medicine"] },
  { label: "Health Management", group: "Health sciences", synonyms: ["health management", "healthcare management", "hospital management", "health administration", "health economics"] },
];
export const MEDICAL_FIELD_LABELS = MEDICAL_FIELDS.map((f) => f.label);

/** Map a free-text query (dentist, BDS, nurse, physio…) to a medical field. */
export function medicalFieldForQuery(query: string): string | null {
  const q = query.trim().toLowerCase();
  if (!q) return null;
  // Most specific wins: exact label, then longest synonym phrase
  // ("medical laboratory", "dental medicine", "veterinary medicine")
  // before any single-word synonym ("medical", "medicine").
  for (const f of MEDICAL_FIELDS) if (f.label.toLowerCase() === q) return f.label;
  let best: { label: string; len: number } | null = null;
  for (const f of MEDICAL_FIELDS) {
    for (const s of f.synonyms) {
      const hit = s.includes(" ") ? q.includes(s) : q.split(/\s+/).includes(s);
      if (hit && (!best || s.length > best.len)) best = { label: f.label, len: s.length };
    }
  }
  return best?.label ?? null;
}
/* Related-field expansion (owner order 27 Dec 2026): "Ek specific
   course agr nhi ha to us field ke show honi chahiye" — e.g. searching
   Computer Science must also show every related Computer/IT course
   (Software, AI, Data, Cyber, Information Systems…), and the same for
   every study field in the world. Exact course first, then related
   courses from the SAME field family (taxonomy group), clearly
   labelled related — a related course is never claimed to be the
   exact course, and another field family never shows. */
export function relatedFieldLabels(label: string): string[] {
  const def = fieldDef(label);
  if (!def) return [];
  const all = [...SUBJECT_FIELDS, ...MEDICAL_FIELDS];
  const sameGroup = all
    .filter((f) => f.group === def.group && f.label !== label)
    .map((f) => f.label);
  // Medicine is one family: Dentist <-> Doctor/Nursing/Pharmacy/
  // Physio/Lab/Public Health/Vet… are all related same-field courses.
  const medicalFamily = MEDICAL_FIELDS.some((f) => f.label === label)
    ? MEDICAL_FIELD_LABELS.filter((l) => l !== label) : [];
  // Cross-listed neighbours in the taxonomy's broad lists, both ways
  // (e.g. Computer Engineering <-> Computer Science) count as related.
  const broad = "broad" in def ? def.broad : [];
  const reverseBroad = SUBJECT_FIELDS
    .filter((f) => f.label !== label && f.broad.includes(label))
    .map((f) => f.label);
  return [...new Set([...sameGroup, ...medicalFamily, ...reverseBroad,
    ...broad.filter((b) => b !== label && ALL_FIELD_LABELS.includes(b))])];
}

/** "exact" = verified for this exact course/field; "related" =
 *  verified for a related course in the same field family only. */
export function listingFieldTier(s: StudyListing, label: string): "exact" | "related" | "none" {
  const verified = verifiedFields(s);
  if (verified.includes(label)) return "exact";
  return relatedFieldLabels(label).some((l) => verified.includes(l)) ? "related" : "none";
}

export function listingMatchesQuery(s: StudyListing, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  const hay = `${s.title} ${s.institution} ${s.country} ${s.subjects.join(" ")} ${(s.medicalFields ?? []).join(" ")} ${(s.fieldTags ?? []).join(" ")}`.toLowerCase();
  const field = fieldForQuery(q);
  if (field) {
    // Specific field search: exact course first, then every related
    // course in the same field family (verified field tags only —
    // "All subjects"/broad tags never count). Extra words (e.g. a
    // country) must still match the listing text.
    if (listingFieldTier(s, field) === "none") return false;
    const def = fieldDef(field);
    const synWords = new Set([field.toLowerCase(), ...(def?.synonyms ?? [])].join(" ").split(/\s+/));
    const extra = q.split(/\s+/).filter((w) => !synWords.has(w) && w.length > 2);
    return extra.every((w) => hay.includes(w));
  }
  return q.split(/\s+/).every((w) => hay.includes(w));
}

/* ---- Complete subject taxonomy (beyond medicine) ----
   A field is tagged on a route ONLY when verified: an exact subject on the
   listing (checked against its official source), a verified medicalFields
   tag, or a fieldTags entry verified on an official programme finder /
   catalogue with source link + checked date. "All subjects" or a broad tag
   (Engineering, Business, Health…) is NEVER proof a specific branch exists.
   Fields with no verified route show an honest empty state plus the closest
   broad routes to check officially. */
export interface SubjectField { label: string; group: string; synonyms: string[]; broad: string[] }
const F = (label: string, group: string, synonyms: string[], broad: string[]): SubjectField => ({ label, group, synonyms, broad });
export const SUBJECT_FIELDS: SubjectField[] = [
  F("Engineering", "Engineering", ["engineering", "engineer", "be", "bsc engineering"], ["Engineering"]),
  F("Civil Engineering", "Engineering", ["civil engineering", "civil engineer", "structural engineering", "construction engineering"], ["Engineering"]),
  F("Electrical Engineering", "Engineering", ["electrical engineering", "electrical engineer", "electronics engineering", "power engineering"], ["Engineering"]),
  F("Mechanical Engineering", "Engineering", ["mechanical engineering", "mechanical engineer"], ["Engineering"]),
  F("Chemical Engineering", "Engineering", ["chemical engineering", "chemical engineer", "process engineering"], ["Engineering"]),
  F("Computer Engineering", "Engineering", ["computer engineering", "computer science engineering", "computer engineer"], ["Engineering", "Computer Science"]),
  F("Mechatronics & Robotics", "Engineering", ["mechatronics", "robotics", "mechatronics engineering"], ["Engineering"]),
  F("Industrial Engineering", "Engineering", ["industrial engineering", "industrial and systems engineering", "systems engineering"], ["Engineering"]),
  F("Environmental Engineering", "Engineering", ["environmental engineering"], ["Engineering", "Environment"]),
  F("Petroleum & Energy Engineering", "Engineering", ["petroleum engineering", "energy engineering", "oil and gas", "renewable energy"], ["Engineering"]),
  F("Aerospace Engineering", "Engineering", ["aerospace engineering", "aeronautical engineering", "aviation engineering"], ["Engineering"]),
  F("Bioengineering", "Engineering", ["bioengineering", "biomedical engineering"], ["Engineering", "Biomedical Sciences / Biotechnology"]),
  F("Materials Science & Engineering", "Engineering", ["materials science", "materials engineering", "material science"], ["Engineering", "Physical Sciences"]),
  F("Computer Science", "Computer Science, AI & Data", ["computer science", "computing", "cs", "bsc computer science", "bscs"], ["Computer Science"]),
  F("Software Engineering", "Computer Science, AI & Data", ["software engineering", "software developer", "bsse"], ["Computer Science"]),
  F("Artificial Intelligence", "Computer Science, AI & Data", ["artificial intelligence", "ai", "machine learning", "deep learning"], ["Computer Science"]),
  F("Data Science", "Computer Science, AI & Data", ["data science", "data analytics", "data analyst", "big data"], ["Computer Science", "Statistics"]),
  F("Cybersecurity", "Computer Science, AI & Data", ["cybersecurity", "cyber security", "information security", "ethical hacking"], ["Computer Science"]),
  F("Information Systems", "Computer Science, AI & Data", ["information systems", "information technology", "it", "mis", "management information systems"], ["Computer Science", "Business"]),
  F("Statistics", "Computer Science, AI & Data", ["statistics", "statistician"], ["Mathematics"]),
  F("Business", "Business & Finance", ["business", "bba", "commerce"], ["Business"]),
  F("Business Administration (MBA)", "Business & Finance", ["mba", "business administration", "master of business administration"], ["Business"]),
  F("Accounting", "Business & Finance", ["accounting", "accountant", "acca", "audit"], ["Business"]),
  F("Finance", "Business & Finance", ["finance", "banking", "financial management"], ["Business"]),
  F("Marketing", "Business & Finance", ["marketing", "digital marketing"], ["Business"]),
  F("Management", "Business & Finance", ["management", "project management", "hr", "human resources"], ["Business"]),
  F("Economics", "Business & Finance", ["economics", "economist"], ["Business", "Social Sciences"]),
  F("Islamic Finance", "Business & Finance", ["islamic finance", "islamic banking"], ["Business", "Islamic Studies"]),
  F("Supply Chain & Logistics", "Business & Finance", ["supply chain", "logistics", "procurement"], ["Business", "Engineering"]),
  F("Entrepreneurship", "Business & Finance", ["entrepreneurship", "startup", "innovation management"], ["Business"]),
  F("Law (LLB)", "Law", ["law", "llb", "lawyer", "legal studies", "advocate"], ["Law"]),
  F("International Law", "Law", ["international law", "llm"], ["Law"]),
  F("Business Law", "Law", ["business law", "commercial law", "corporate law"], ["Law", "Business"]),
  F("Arts", "Arts & Humanities", ["arts", "humanities", "ba"], ["Arts"]),
  F("History", "Arts & Humanities", ["history", "historian"], ["Arts", "Social Sciences"]),
  F("Languages & Translation", "Arts & Humanities", ["languages", "translation", "linguistics", "english literature", "arabic language"], ["Arts"]),
  F("Journalism & Media", "Arts & Humanities", ["journalism", "media studies", "mass communication", "film studies"], ["Arts", "Social Sciences"]),
  F("Islamic Studies", "Arts & Humanities", ["islamic studies", "sharia", "theology", "religious studies"], ["Islamic Studies"]),
  F("Fine Arts", "Arts & Humanities", ["fine arts", "painting", "sculpture", "music"], ["Arts"]),
  F("Social Sciences", "Social Sciences", ["social sciences", "social science"], ["Social Sciences"]),
  F("Public Policy", "Social Sciences", ["public policy", "public administration", "governance"], ["Public Policy", "Social Sciences"]),
  F("International Relations", "Social Sciences", ["international relations", "ir", "diplomacy", "global affairs"], ["Social Sciences"]),
  F("Political Science", "Social Sciences", ["political science", "politics"], ["Social Sciences"]),
  F("Sociology", "Social Sciences", ["sociology", "anthropology", "social work"], ["Social Sciences"]),
  F("Mathematics", "Natural Sciences", ["mathematics", "maths", "applied mathematics"], ["Mathematics"]),
  F("Physics", "Natural Sciences", ["physics", "applied physics", "physical sciences"], ["Physical Sciences"]),
  F("Chemistry", "Natural Sciences", ["chemistry", "chemist"], ["Physical Sciences"]),
  F("Biological Sciences", "Natural Sciences", ["biology", "biological sciences", "bioscience", "life sciences", "botany", "zoology"], ["Bioscience"]),
  F("Environmental Science", "Natural Sciences", ["environmental science", "environment", "climate science", "ecology"], ["Environment"]),
  F("Earth Science & Geology", "Natural Sciences", ["geology", "earth science", "geophysics", "mining"], ["Physical Sciences", "Environment"]),
  F("Marine Science", "Natural Sciences", ["marine science", "oceanography", "marine biology"], ["Environment", "Bioscience"]),
  F("Agriculture", "Agriculture & Food", ["agriculture", "agricultural sciences", "farming"], ["Agriculture"]),
  F("Crop / Plant Science", "Agriculture & Food", ["crop science", "plant science", "horticulture", "agronomy"], ["Agriculture"]),
  F("Animal Science", "Agriculture & Food", ["animal science", "livestock", "poultry science"], ["Agriculture"]),
  F("Food Science & Technology", "Agriculture & Food", ["food science", "food technology", "food safety"], ["Agriculture", "Nutrition"]),
  F("Forestry", "Agriculture & Food", ["forestry", "forest science"], ["Agriculture", "Environment"]),
  F("Architecture", "Architecture & Design", ["architecture", "architect", "barch"], ["Design", "Engineering"]),
  F("Urban Planning", "Architecture & Design", ["urban planning", "city planning", "urbanism", "town planning"], ["Urban Planning", "Design"]),
  F("Design", "Architecture & Design", ["design", "graphic design", "interior design", "fashion design", "product design", "ui ux"], ["Design", "Arts"]),
  F("Education", "Education", ["education", "teacher training", "bed", "teaching", "pedagogy"], ["Education"]),
  F("Early Childhood Education", "Education", ["early childhood", "montessori", "kindergarten teacher"], ["Education"]),
  F("Special Education", "Education", ["special education", "inclusive education"], ["Education"]),
  F("Tourism", "Hospitality & Tourism", ["tourism", "tourism management", "travel management"], ["Tourism", "Business"]),
  F("Hospitality & Hotel Management", "Hospitality & Tourism", ["hospitality", "hotel management", "hotel", "hospitality management"], ["Tourism", "Business"]),
  F("Culinary Arts", "Hospitality & Tourism", ["culinary", "chef", "cooking", "culinary arts"], ["Tourism"]),
  F("Aviation & Pilot Training", "Aviation & Maritime", ["aviation", "pilot", "flight training", "airline pilot", "cpl"], ["Engineering"]),
  F("Aircraft Maintenance", "Aviation & Maritime", ["aircraft maintenance", "aviation maintenance", "ame"], ["Engineering"]),
  F("Maritime & Nautical Science", "Aviation & Maritime", ["maritime", "nautical", "seafarer", "merchant navy", "marine engineering"], ["Engineering"]),
  F("Trades & Vocational (DAE / Diploma)", "Trades & Vocational", ["dae", "diploma", "vocational", "technician", "electrician", "plumber", "welder", "hvac", "automotive", "construction trades"], ["Engineering"]),
];
export const SUBJECT_FIELD_LABELS = SUBJECT_FIELDS.map((f) => f.label);
export const ALL_FIELD_LABELS = [...SUBJECT_FIELD_LABELS, ...MEDICAL_FIELD_LABELS];

/** Exact subject names on listings that verify a taxonomy field. */
const SUBJECT_FIELD_ALIASES: Record<string, string> = {
  "Computing": "Computer Science",
  "Bioscience": "Biological Sciences",
  "Biomedical Sciences": "Biomedical Sciences / Biotechnology",
  "Nutrition": "Nutrition & Dietetics",
  "Public Health": "Public Health & Epidemiology",
  "Health Sciences": "",
  "Health": "",
  "Medicine": "",
  "All subjects": "",
};

/** Verified specific fields for a listing — never from broad/"All subjects" tags. */
export function verifiedFields(s: StudyListing): string[] {
  const out = new Set<string>([...(s.fieldTags ?? []), ...(s.medicalFields ?? [])]);
  for (const sub of s.subjects) {
    if (ALL_FIELD_LABELS.includes(sub)) out.add(sub);
    const alias = SUBJECT_FIELD_ALIASES[sub];
    if (alias) out.add(alias);
  }
  return [...out];
}
export function fieldDef(label: string): SubjectField | MedicalField | undefined {
  return SUBJECT_FIELDS.find((f) => f.label === label) ?? MEDICAL_FIELDS.find((f) => f.label === label);
}
/* Locally learned search synonyms: when a search finds nothing, the
   quality panel suggests the closest field; only after the user confirms
   is the word remembered — on this device only, never sent anywhere. */
const LEARNED_KEY = "learned-synonyms-v1";
export function learnedSynonyms(): Record<string, string> {
  try { return JSON.parse(localStorage.getItem(LEARNED_KEY) ?? "{}") as Record<string, string>; }
  catch { return {}; }
}
export function learnSynonym(term: string, label: string): void {
  try {
    const map = learnedSynonyms();
    map[term.trim().toLowerCase()] = label;
    localStorage.setItem(LEARNED_KEY, JSON.stringify(map));
  } catch { /* private mode: learning simply does not persist */ }
}
/** Map any common word (dentist, AI, MBA, pilot, chef…) to a field label. */
export function fieldForQuery(query: string): string | null {
  const q = ` ${query.trim().toLowerCase()} `;
  if (!q.trim()) return null;
  const learned = learnedSynonyms()[q.trim()];
  if (learned) return learned;
  let best: { label: string; len: number } | null = null;
  for (const f of [...SUBJECT_FIELDS, ...MEDICAL_FIELDS]) {
    if (q.trim() === f.label.toLowerCase()) return f.label;
    for (const syn of f.synonyms) {
      const hit = syn.includes(" ") ? q.includes(` ${syn} `) || q.includes(syn) : q.split(/\s+/).includes(syn);
      if (hit && (!best || syn.length > best.len)) best = { label: f.label, len: syn.length };
    }
  }
  return best?.label ?? null;
}
/** Broad routes worth checking officially for a field with no verified route. */
export function closestBroadRoutes(fieldLabel: string, listings: StudyListing[]): StudyListing[] {
  const def = SUBJECT_FIELDS.find((f) => f.label === fieldLabel);
  const broad = def?.broad ?? [];
  return listings.filter((s) =>
    !verifiedFields(s).includes(fieldLabel) &&
    (s.subjects.some((x) => broad.includes(x)) || s.subjects.includes("All subjects")),
  ).slice(0, 3);
}

export const STUDY: StudyListing[] = [
  {
    id: "stipendium-hungaricum",
    title: "Stipendium Hungaricum Scholarship 2027/28 — OPEN", status: "open",
    institution: "Hungarian Government (Tempus Public Foundation) + HEC Pakistan",
    country: "Hungary", region: "Europe", level: "Bachelor / Master / PhD",
    subjects: ["Engineering", "Computer Science", "Medicine", "Business", "Agriculture", "Social Sciences", "Arts"],
    scholarship: true,
    funding: "Official 2027/28 Calls (checked 23 Dec 2026): tuition-free education; monthly stipend HUF 43,700 for bachelor/master/one-tier master (12 months a year) and HUF 140,000 (doctoral first phase) rising to HUF 180,000 (second phase); free dormitory place if capacity allows or HUF 40,000/month accommodation contribution; medical cover plus supplementary insurance up to HUF 65,000/year. The Calls warn this is a contribution and does not fully cover living costs — you need some of your own money, especially in Budapest. Application has no additional costs; the official Call advises not applying through agencies. We have no link with this programme; apply yourself on the official portals.",
    ielts: "Check programme", minMarks: null, budget: "Free to apply",
    deadline: "2027-02-01",
    warning: "PAKISTAN — BOTH PORTALS CLOSE 1 FEBRUARY 2027 (HEC 16:00 PKT; Tempus 14:00 CET). 15 January 2027 was the original date — it was extended to 1 February 2027, so old pages showing 15 January are out of date. Do not leave it to the last day. Nomination from Pakistan is routed through HEC, and applying on BOTH portals is mandatory: scholarship.hec.gov.pk AND apply.stipendiumhungaricum.hu — missing either one means your candidature will not be considered. A HAT/USAT score of minimum 50% is mandatory (HAT validity 2 years, USAT validity 1 year); without it your application will not be processed. HEC confirmed its deadline in its 23 December 2026 announcement: 1 February 2027, 16:00 Pakistan time. Hungary (Tempus) also closes 1 February 2027, 14:00 CET. Finish BOTH portals well before 1 February — servers get busy on the last day.",
    deadlineNote: "CONFIRMED — both deadlines are 1 February 2027: HEC Pakistan 16:00 PKT (HEC announcement 23 Dec 2026) and Tempus Hungary 14:00 CET. OPEN: the original official apply news (14 December 2026) set the Hungarian deadline at 15 January 2027, 2 p.m. Central European Time, and later official Stipendium Hungaricum news (22 December 2026) extended the Hungarian (Tempus) portal to 1 February 2027, closing 14:00 CET — submit well before it. PAKISTAN: all nominations are routed through HEC and BOTH portals are mandatory (scholarship.hec.gov.pk and apply.stipendiumhungaricum.hu). HEC's confirmed deadline is 1 February 2027, 16:00 PKT (HEC announcement 23 Dec 2026); Tempus closes the same day 14:00 CET. Register for HAT/USAT at etc.hec.gov.pk (minimum 50% mandatory; HAT validity 2 years, USAT 1 year) and finish both portals well before 1 February. Apply on https://apply.stipendiumhungaricum.hu/ and scholarship.hec.gov.pk — both portals are mandatory. Sending partners forward nomination lists by 28 February 2027 (official Call — confirm any change on the official page); only nominated applicants are considered.",
    eligibility: "Bachelor, master, one-tier master (e.g. Medicine, Dentistry, Pharmacy, Law, Architecture, Veterinary) and doctoral full-degree studies; Pakistan is a listed sending partner in both official 2027/28 Calls, and you may apply only for the scholarship types/study fields agreed for Pakistan. You must hold the citizenship of your sending country. Not eligible: Hungarian citizens including dual citizens, stateless persons and refugees/protected persons (official Call); applicants born after 31 August 2009 (under 18 on 31 August 2027, except Dance). Each Sending Partner (HEC for Pakistan) may set its own deadline, requirements and test — confirm the current HEC criteria, approved fields, HEC deadline and test requirement on hec.gov.pk / scholarship.hec.gov.pk for 2027/28 before applying; HEC confirmed the 2027/28 deadline as 1 February 2027, 16:00 PKT (announcement 23 Dec 2026). HAT/USAT minimum 50% score is mandatory (HAT validity 2 years, USAT 1 year). Documents in the official Call include online form with recent photo, motivation letter (minimum 1 page), proof of language proficiency, school/degree certificates and transcripts with translations where needed, passport or national ID copy, and acceptance of the Statement for Application in the online system; doctoral applicants also need a research plan, recommendation letter and, where the doctoral school requires it, a supervisor statement. Up to two programme choices, in preference order.",
    steps: ["Read the official 2027/28 Call for your level (bachelor/master/one-tier or doctoral) — apply at https://apply.stipendiumhungaricum.hu/", "Check scholarship.hec.gov.pk / HEC announcements for approved fields, your HEC deadline (confirmed: 1 February 2027, 16:00 PKT — HEC announcement 23 Dec 2026) and the HAT/USAT requirement (minimum 50%; HAT validity 2 years, USAT 1 year); register for the test at etc.hec.gov.pk as soon as possible", "Choose up to two programmes in preference order (full-degree mode, not partial/exchange, unless you want exchange)", "Submit the complete application on the Hungarian portal (apply.stipendiumhungaricum.hu) well before 1 February 2027, 14:00 CET — do not leave it to the last day", "Also submit on the HEC portal (scholarship.hec.gov.pk) by 1 February 2027, 16:00 PKT, and complete HAT/USAT registration at etc.hec.gov.pk early — missing either portal means your candidature will not be considered"],
    url: "https://stipendiumhungaricum.hu/news/application-deadline-extended-to-1-february-2027-important-updates-for-applicants/",
    source: "stipendiumhungaricum.hu (official apply news 14 Dec 2026: 15 Jan 2027 2pm CET; official extension news 22 Dec 2026: Tempus portal extended to 1 Feb 2027) + hec.gov.pk How to Apply https://www.hec.gov.pk/english/scholarshipsgrants/lao/shsp/Pages/How-to-Apply.aspx and Eligibility Criteria https://www.hec.gov.pk/english/scholarshipsgrants/lao/SHSP/Pages/Eligibility-Criteria.aspx (HEC announcement 23 Dec 2026: HEC deadline confirmed 1 Feb 2027 16:00 PKT; Tempus 1 Feb 2027 14:00 CET; both portals mandatory, HAT/USAT minimum 50%, HAT validity 2 years, USAT 1 year)", lastChecked: "28 Dec 2026",
    medicalFields: ["Medicine (MBBS / MD)", "Dentistry (BDS / DDS)", "Nursing & Midwifery", "Pharmacy (PharmD)", "Physiotherapy & Rehabilitation", "Public Health & Epidemiology", "Psychology", "Veterinary Medicine (DVM)"],
    medicalNote: "Verified on the official Study Finder (Tempus Public Foundation): English-taught one-tier Medicine, Dentistry/Dental Medicine, Pharmacy and Veterinary Medicine, plus Bachelor Nursing and Patient Care [Nurse], Nursing and Patient Care [Physiotherapist], MSc Public Health and Psychology — all marked available in Stipendium Hungaricum. Entrance exam/interview and B2 English apply per programme; check each programme page before choosing your two preferences.",
    medicalSourceUrl: "https://studyfinder.tpf.hu?level=one-tier-master&scholarship%5B0%5D=sh",
    fieldTags: ["Computer Science", "Computer Engineering"],
    fieldNote: "Verified on the official Hungary Study Finder: English-taught Computer Science and Computer Science Engineering programmes marked available in Stipendium Hungaricum. Entrance exam and English level (often B2/IELTS 5.5) apply per programme.",
    fieldSourceUrl: "https://studyfinder.tpf.hu/programmes/1264/computer-science-engineering",
    fieldChecked: "17 Dec 2026",
  },
  {
    id: "turkiye-burslari", status: "upcoming",
    title: "Türkiye Scholarships (Türkiye Bursları) — IsDB Joint 2027: applications 10 January–20 February 2027, PAKISTAN = PhD high-technology ONLY (not Bachelor/Master); general 2027 call separate, not published yet (checked 28 Dec 2026)",
    institution: "Government of Türkiye (YTB) — IsDB Joint co-funded with the Islamic Development Bank",
    country: "Turkey (Türkiye)", region: "Europe + Gulf", level: "Bachelor / Master / PhD",
    subjects: ["Engineering", "Medicine", "Social Sciences", "Business", "Islamic Studies", "Arts", "Health Sciences"],
    scholarship: true,
    funding: "Government scholarship — official scope: university/department placement, monthly stipend, tuition fee, 1-year Turkish language course, accommodation, health insurance and once-off flight ticket at the start and on graduation (official programme page, re-checked 26 Dec 2026). NEW — IsDB Joint Scholarship Program 2027 (official YTB announcement dated 23 December 2026): co-funded by YTB and the Islamic Development Bank, and covers a monthly stipend, accommodation support, tuition fees, health insurance, a one-year Turkish language course and one-time round-trip airfare. The exact 2027 stipend amounts are NOT stated on the official announcement — do not rely on any 2027 figure anyone quotes before the official call states it. We have no link with this programme; apply yourself on the official portal — no agent, no fee to anyone, no guarantee.",
    ielts: "Check programme", minMarks: null, budget: "Check official site",
    deadline: "2027-02-20",
    deadlineNote: "NEW/CHANGED (checked 26 Dec 2026): 20 February 2027 is ONLY the officially confirmed IsDB Joint closing date — the general Türkiye Scholarships 2027 dates are NOT announced yet. (a) IsDB Joint Scholarship Program 2027: application dates 10 January–20 February 2027 are official (YTB announcement dated 23 December 2026; the official page states no closing time, so submit well before 20 February); the window is not open yet. (b) General programme: the exact 2027 call/dates are NOT published yet — the latest general announcement on the official site is still the 2026 period (10 January–20 February 2026), checked 26 Dec 2026. The usual annual window is 10 January–20 February, but wait for the official general announcement before planning around those dates, and never pay anyone promising early/confirmed entry. Official IsDB announcement (with the eligible fields/countries list linked from it): https://www.turkiyeburslari.gov.tr/news/ytb-islamic-development-bank-isdb-joint-scholarship-program-2027-applicaiton-period-128",
    warning: "PAKISTAN = PhD HIGH-TECHNOLOGY ONLY for the Türkiye Scholarships–IsDB Joint Program 2027 — Pakistan appears ONLY in the official PhD Merit/High Technology country list; Pakistan is NOT in the Associate, Bachelor's or Master's (LDMC) lists, so Pakistani Bachelor/Master applicants cannot use this joint programme. Applications 10 January–20 February 2027, only through the official Türkiye Scholarships website, select Yes under Joint Scholarship Programs (official YTB announcement 23 Dec 2026). The general Türkiye Scholarships 2027 call is a SEPARATE announcement and its dates are NOT confirmed by these IsDB dates — never pay anyone promising early or confirmed entry.",
    eligibility: "International students for associate, bachelor, graduate (master/PhD) and art scholarship programmes (official page). Check equivalence and validity of your chosen field in your own country before applying, as the official page advises. NEW — IsDB Joint Scholarship Program 2027: for high-achieving students from Islamic Development Bank (IsDB) member countries and Muslim communities in other countries, at Associate, Bachelor, Master's and PhD levels (official YTB announcement, 23 December 2026). The eligible fields/countries list is linked from that official announcement — in that official PDF, Pakistan appears ONLY in the PhD Merit/High Technology list and is NOT in the Associate, Bachelor's or Master's (LDMC) country lists. So for Pakistan this joint programme is PhD high-technology only, not Bachelor/Master.",
    steps: ["Watch turkiyeburslari.gov.tr for the official general 2027 announcement; IsDB Joint applicants prepare documents now for the 10 January 2027 opening", "IsDB Joint: check your country and field on the eligible fields/countries list linked from the official announcement before applying — do not assume eligibility", "Create TBBS account only when applications officially open (IsDB Joint: 10 January 2027)", "Fill profile, education and programme choices", "Upload transcripts and documents", "Write letter of intent in your own words", "IsDB Joint applicants: select “Yes” under “Joint Scholarship Programs” on the application screen", "Submit yourself only through the official Türkiye Scholarships website before the announced closing date (IsDB Joint: 20 February 2027, no closing time stated — submit well before) and keep your application number"],
    url: "https://www.turkiyeburslari.gov.tr/fulltimeprograms",
    source: "turkiyeburslari.gov.tr (official programme page + official YTB IsDB Joint announcement dated 23 Dec 2026: https://www.turkiyeburslari.gov.tr/news/ytb-islamic-development-bank-isdb-joint-scholarship-program-2027-applicaiton-period-128)", lastChecked: "28 Dec 2026",
    medicalFields: ["Medicine (MBBS / MD)", "Dentistry (BDS / DDS)", "Pharmacy (PharmD)"],
    medicalNote: "Official programme page: Bachelor's health sciences include Medicine, Dentistry and Pharmacy with a minimum 90% academic score. IMPORTANT: Türkiye Scholarships does NOT award graduate (Master's/PhD) scholarships in health sciences — do not plan a nursing/public-health/pharmacy master's on this scholarship. Check equivalence and validity of the field in Pakistan before applying, as the official page advises.",
    medicalSourceUrl: "https://turkiyeburslari.gov.tr/fulltimeprograms",
  },
  {
    id: "erasmus-mundus",
    title: "Erasmus Mundus Joint Masters (EU scholarships) — per-programme deadline, no single student deadline",
    institution: "European Commission / Erasmus+ — university consortia",
    country: "Multiple European countries", region: "Europe", level: "Master",
    subjects: ["Engineering", "Computer Science", "Environment", "Public Policy", "Business", "Health", "Social Sciences"],
    scholarship: true,
    funding: "Official European Commission pages (checked 28 Dec 2026): full scholarships may be offered to the best-ranked students worldwide, covering participation costs (so scholarship holders do not pay tuition/participation costs) and contributing to travel, visa and a living allowance; the official Erasmus Mundus page states the EU scholarship for individuals is €1,400 per month, maximum 24 months. Not every programme has scholarship places — some catalogue programmes are near or past the end of their funding, so confirm on the programme's own site that Erasmus Mundus scholarships are actually offered for the 2027 intake before you invest time. We have no link with any programme; apply yourself to the consortium.",
    ielts: "Check programme", minMarks: null, budget: "Free to apply",
    deadline: null,
    deadlineNote: "No single deadline — each programme has its own; most close Oct–Jan; check your programme's official page. OPEN SEASON, PER-PROGRAMME DEADLINE \u2014 there is NO central Erasmus Mundus deadline and NO central application form, so this listing deliberately shows no single date and no countdown. You apply directly to the programme/consortium running your chosen master's, never to the European Commission. Scholarship deadlines are often earlier than self-funded deadlines for the same programme \u2014 do not plan around a later self-funded date if you need the scholarship. European Commission guidance (re-verified 28 Dec 2026): students from all over the world are welcome (Pakistan included); in most cases apply between October and January for courses starting the following academic year. Official student page: https://erasmus-plus.ec.europa.eu/opportunities/opportunities-for-individuals/students/erasmus-mundus-joint-masters \u2014 official catalogue: https://www.eacea.ec.europa.eu/scholarships/erasmus-mundus-catalogue_en . For the 2027 intake many scholarship deadlines fall in December 2026\u2013February 2027, but each consortium sets its own \u2014 check your exact programme in the official Erasmus Mundus catalogue, then confirm the deadline AND that 2027 scholarship funding still exists on that programme's own website; never copy a date from another programme or an unofficial site, and never pay anyone for a 'central' Erasmus Mundus form. Example only: Mundus Journalism 2027\u20132029 closes 10 January 2027, 13:00 CET \u2014 that date belongs to that one programme only (see its own listing below), not to Erasmus Mundus as a whole. WARNING \u2014 16 February 2027 is NOT a student deadline: that date is the institutional Erasmus+ call for universities/consortia to win grants to RUN Erasmus Mundus programmes; students never apply to that call.",
    warning: "EVERY PROGRAMME HAS ITS OWN DEADLINE (many close in January) — there is NO single Erasmus Mundus deadline and NO central application form. Check your chosen programme's official website and apply there directly to the institution/consortium, never to the European Commission. Scholarship deadlines are often earlier than self-funded deadlines.",
    eligibility: "Bachelor's degree (first degree), or final year of bachelor studies graduating before the master's programme starts; an officially recognised bachelor-equivalent level of learning may also count (official European Commission student page, checked 28 Dec 2026). Master's are 1 to 2 academic years (60, 90 or 120 ECTS) across at least 3 institutions in at least 3 countries. Students apply directly to the institution/consortium running the chosen programme; each programme sets its own entry requirements (including English level).",
    steps: ["Search the official Erasmus Mundus catalogue: https://www.eacea.ec.europa.eu/scholarships/erasmus-mundus-catalogue_en", "Shortlist programmes in your subject and open each programme's own website", "Confirm that programme still offers Erasmus Mundus scholarships for the 2027 intake, and note its exact scholarship deadline (often earlier than its self-funded deadline)", "Check its entry requirements and document list", "Apply directly on the programme website before its scholarship deadline — there is no central form and you never apply to the European Commission"],
    url: "https://erasmus-plus.ec.europa.eu/opportunities/opportunities-for-individuals/students/erasmus-mundus-joint-masters",
    source: "erasmus-plus.ec.europa.eu (official European Commission student page: https://erasmus-plus.ec.europa.eu/opportunities/opportunities-for-individuals/students/erasmus-mundus-joint-masters) + official Erasmus Mundus catalogue: https://www.eacea.ec.europa.eu/scholarships/erasmus-mundus-catalogue_en", lastChecked: "28 Dec 2026",
    medicalNote: "Generic 'Health' tag only — this is NOT proof of MBBS/BDS or any clinical programme. Erasmus Mundus Joint Masters are Master's-level; check the official Erasmus Mundus course catalogue for your exact field (e.g. public health, biomedical) and each programme's deadline before applying.",
  },
  {
    id: "mundus-journalism", status: "open",
    title: "Mundus Journalism — Erasmus Mundus Master's in Journalism, Media and Globalisation 2027–2029 — OPEN, closes 10 January 2027, 13:00 CET (this programme only)",
    institution: "Mundus Journalism consortium (Erasmus Mundus Joint Master)",
    country: "Multiple European countries", region: "Europe", level: "Master",
    subjects: ["Social Sciences"],
    scholarship: true,
    funding: "Official programme pages (checked 27 Dec 2026): 10–15 Erasmus Mundus scholarships are expected for the 2027–2029 intake, open to all nationalities. Confirm on the official programme page exactly what the scholarship covers before you apply — no amount or fee for this programme is stated here. We have no link with this programme; apply yourself on its official website — no agent, no guarantee.",
    ielts: "Check programme", minMarks: null, budget: "Check official site",
    deadline: "2027-01-10",
    deadlineTimeLabel: "13:00 CET (5:00 PM Pakistan time)",
    closingSoonNote: "This date is only for the Mundus Journalism programme — Erasmus Mundus has no single deadline; every programme has its own (most close October–January). Check your own programme's official site today.",
    deadlineNote: "OPEN NOW — application period 1 November 2026 to 10 January 2027, 13:00 CET (5:00 PM Pakistan time) (official programme admissions pages, re-checked 29 Dec 2026). This deadline is ONLY for Mundus Journalism 2027–2029 — Erasmus Mundus as a whole has no single deadline, and every other programme has its own. Results are expected by 1 March 2027. IT support for this application is available only until 8 January 2027, 12:00 CET, so do not leave submission to the last day. Official pages: https://mundusjournalism.com/admissions and https://mundusjournalism.com/admissions/application-process — always re-check the exact requirements and closing time there before you submit.",
    warning: "This 10 January 2027, 13:00 CET deadline is ONLY for Mundus Journalism 2027–2029 — it is NOT a general Erasmus Mundus deadline. Every Erasmus Mundus programme has its own deadline; check your programme's official page. IT support for this application ends 8 January 2027, 12:00 CET — do not wait for the last day.",
    eligibility: "All nationalities may apply for the expected 10–15 Erasmus Mundus scholarships (official programme page, checked 27 Dec 2026). Your bachelor's degree must be complete before the programme starts. Check the exact entry requirements, English level and document list on the official admissions pages before applying — this listing does not replace them.",
    steps: ["Open the official admissions page: https://mundusjournalism.com/admissions", "Read the official application process: https://mundusjournalism.com/admissions/application-process", "Check your bachelor's will be complete before the programme starts, and prepare exactly the documents the official page lists", "Submit yourself on the official programme website well before 10 January 2027, 13:00 CET (IT support ends 8 January 2027, 12:00 CET)", "Results are expected by 1 March 2027 — keep checking the official programme page"],
    url: "https://mundusjournalism.com/admissions",
    source: "mundusjournalism.com (official programme admissions: https://mundusjournalism.com/admissions + application process: https://mundusjournalism.com/admissions/application-process); general Erasmus Mundus rule: https://erasmus-plus.ec.europa.eu/opportunities/individuals/students/erasmus-mundus-joint-masters", lastChecked: "29 Dec 2026",
    fieldTags: ["Journalism & Media"],
    fieldNote: "Verified on the official programme pages (checked 27 Dec 2026): Erasmus Mundus Master's in Journalism, Media and Globalisation, 2027–2029 intake. Programme existence is not proof of a scholarship place — 10–15 Erasmus Mundus scholarships are expected, all nationalities.",
    fieldSourceUrl: "https://mundusjournalism.com/admissions",
    fieldChecked: "27 Dec 2026",
  },
  {
    id: "flood-risk-management", status: "open",
    title: "Flood Risk Management (Erasmus Mundus Joint Master) — OPEN, Partner Countries scholarship deadline 3 January 2027, 23:59 CET; Programme Countries 7 February 2027 (this programme only)",
    institution: "Flood Risk Management consortium (Erasmus Mundus Joint Master)",
    country: "Multiple European countries", region: "Europe", level: "Master",
    subjects: ["Civil Engineering", "Environmental Engineering", "Earth Science & Geology"],
    scholarship: true,
    funding: "Official programme page (checked 29 Dec 2026): Erasmus Mundus scholarships are competitive and final awarding depends on European Commission approval, with the outcome expected at the beginning of April 2027. No scholarship amount is stated in this listing — confirm exactly what the scholarship covers on the official programme page before you apply. We have no link with this programme; apply yourself on its official website — no agent, no guarantee.",
    ielts: "Required", minMarks: null, budget: "Check official site",
    deadline: "2027-02-07",
    nextRoundDeadline: "2027-01-03",
    closingSoonPriority: 2,
    nextRoundNote: "Partner Countries scholarship deadline 3 January 2027, 23:59 CET. Programme Countries (and Albania, Bosnia and Herzegovina, Kosovo, Montenegro) close 7 February 2027, 23:59 CET — check which category your nationality falls in on the official Scholarships page; do not assume. This date is only for Flood Risk Management — Erasmus Mundus has no single deadline; every programme has its own.",
    deadlineChipLabel: "Partner Countries scholarship deadline 3 Jan 2027, 23:59 CET · Programme Countries 7 Feb 2027, 23:59 CET — check your category on the official Scholarships page",
    deadlineNote: "OPEN NOW — Partner Countries scholarship deadline 3 January 2027, 23:59 CET, and Programme Countries (and Albania, Bosnia and Herzegovina, Kosovo, Montenegro) 7 February 2027, 23:59 CET (official programme page, checked 29 Dec 2026). Check the Partner/Programme Country definition for your nationality on the official Scholarships page — do not assume which category you are in. These dates are ONLY for Flood Risk Management — Erasmus Mundus as a whole has no single deadline, and every other programme has its own; you apply to this programme/consortium, never to the European Commission. Applications after your scholarship deadline are considered only for academic admission, not for a scholarship. If your English test result is not ready by 3 January, the official page allows you to upload it by 1 February 2027, re-submit your application and email the programme so scholarship consideration can remain. Outcome expected beginning of April 2027; final awarding depends on European Commission approval. Official page: https://www.floodriskmaster.org/apply — always re-check the exact requirements and closing time there before you submit.",
    warning: "This 3 January 2027, 23:59 CET Partner Countries deadline is ONLY for Flood Risk Management — it is NOT a general Erasmus Mundus deadline, and every programme has its own. Check whether your nationality is a Partner or Programme Country on the official Scholarships page before you plan around either date; applications after your scholarship deadline are considered only for academic admission, not for a scholarship.",
    eligibility: "You need a first degree (BSc equivalent, 180 ECTS) with a GPA of at least B/B+ (US) or a UK 2nd upper, in civil/environmental engineering, geosciences, physical geography or a similar subject where mathematics and water subjects were studied, with mathematics and water knowledge and a recognised English test (official programme page, checked 29 Dec 2026). You may apply before your degree is complete if 120 ECTS are already done, but the degree must be complete by 15 August of the year the programme starts. If your English test result is not ready by 3 January, upload it by 1 February 2027, re-submit your application and email the programme so scholarship consideration can remain (official page condition).",
    steps: ["Open the official apply page: https://www.floodriskmaster.org/apply", "Check on the official Scholarships page whether your nationality is a Partner or Programme Country — that decides whether your scholarship deadline is 3 January or 7 February 2027, 23:59 CET", "Check your degree subject, GPA, mathematics/water knowledge and recognised English test against the official requirements", "Submit yourself on the official programme website well before your category's scholarship deadline — after it, applications are only for academic admission, not a scholarship", "If your English result is late: upload it by 1 February 2027, re-submit the application and email the programme, exactly as the official page states"],
    url: "https://www.floodriskmaster.org/apply",
    source: "floodriskmaster.org (official programme apply page: https://www.floodriskmaster.org/apply); general Erasmus Mundus rule: https://erasmus-plus.ec.europa.eu/opportunities/opportunities-for-individuals/students/erasmus-mundus-joint-masters", lastChecked: "29 Dec 2026",
    fieldTags: ["Civil Engineering", "Environmental Engineering", "Earth Science & Geology"],
    fieldNote: "Verified on the official programme page (checked 29 Dec 2026): Erasmus Mundus Joint Master in Flood Risk Management for civil/environmental engineering, geosciences and physical geography backgrounds with mathematics and water subjects. Programme existence is not proof of a scholarship place — scholarships are competitive.",
    fieldSourceUrl: "https://www.floodriskmaster.org/apply",
    fieldChecked: "29 Dec 2026",
  },
  {
    id: "groundwatch", status: "open",
    title: "GroundwatCh — Groundwater and Global Change (Erasmus Mundus Joint Master) — OPEN, Partner Countries scholarship deadline 3 January 2027, 23:59 Dutch time; Programme Countries 7 February 2027 (this programme only)",
    institution: "GroundwatCh consortium (Erasmus Mundus Joint Master)",
    country: "Multiple European countries", region: "Europe", level: "Master",
    subjects: ["Environmental Science", "Earth Science & Geology"],
    scholarship: true,
    funding: "Official programme page (checked 29 Dec 2026): about 15 Erasmus Mundus scholarships per year, competitive, covering participation costs (tuition, library/laboratory, full insurance and mandatory costs) plus €1,400 per month for 2 years. We have no link with this programme; apply yourself on its official website — no agent, no guarantee.",
    ielts: "Check programme", minMarks: null, budget: "Check official site",
    deadline: "2027-02-07",
    nextRoundDeadline: "2027-01-03",
    closingSoonPriority: 3,
    nextRoundNote: "Partner Countries scholarship deadline 3 January 2027, 23:59 Dutch time. Programme Countries close 7 February 2027, 23:59 Dutch time — your nationality decides your category, so check the official list on the programme page. This date is only for GroundwatCh — Erasmus Mundus has no single deadline; every programme has its own.",
    deadlineChipLabel: "Partner Countries scholarship deadline 3 Jan 2027, 23:59 Dutch time · Programme Countries 7 Feb 2027, 23:59 Dutch time — nationality decides your category",
    deadlineNote: "OPEN NOW — Partner Countries scholarship deadline 3 January 2027, 23:59 Dutch time, and Programme Countries 7 February 2027, 23:59 Dutch time (official programme page, checked 29 Dec 2026). These dates are ONLY for GroundwatCh — Erasmus Mundus as a whole has no single deadline, and every other programme has its own; you apply to this programme/consortium, never to the European Commission. There is no separate scholarship form: in the admission application you must select 'Erasmus Mundus scholarship' at the funding question. Applications after your scholarship deadline are considered only for academic admission, not for a scholarship. Outcome expected April 2027. Official page: https://www.groundwatermaster.eu/scholarships — always re-check the exact requirements and closing time there before you submit.",
    warning: "This 3 January 2027, 23:59 Dutch time Partner Countries deadline is ONLY for GroundwatCh — it is NOT a general Erasmus Mundus deadline, and every programme has its own. There is no separate scholarship form: you must select 'Erasmus Mundus scholarship' at the funding question in the admission application, and if you have already received an Erasmus Mundus Joint Master scholarship before, you are not eligible again.",
    eligibility: "Check your exact academic entry requirements on the official programme page before applying — this listing does not replace them (checked 29 Dec 2026). Your nationality decides your deadline category: Programme Countries are Austria, Belgium, Bulgaria, Croatia, Cyprus, Czech Republic, Denmark, Estonia, Finland, France, Germany, Greece, Hungary, Iceland, Italy, Latvia, Liechtenstein, Lithuania, Luxembourg, Malta, Netherlands, Norway, North Macedonia, Poland, Portugal, Romania, Serbia, Slovenia, Slovakia, Spain, Sweden and Türkiye, and Partner Countries are all other countries (official programme page). If you hold double nationality, state your chosen nationality in the application. If you have already received an Erasmus Mundus Joint Master scholarship before, you are not eligible again.",
    steps: ["Open the official scholarships page: https://www.groundwatermaster.eu/scholarships", "Check your nationality against the official Programme Countries list — that decides whether your scholarship deadline is 3 January or 7 February 2027, 23:59 Dutch time", "In the admission application, select 'Erasmus Mundus scholarship' at the funding question — there is no separate scholarship form", "Submit yourself on the official programme website well before your category's scholarship deadline — after it, applications are only for academic admission, not a scholarship", "Outcome expected April 2027 — keep checking the official programme page"],
    url: "https://www.groundwatermaster.eu/scholarships",
    source: "groundwatermaster.eu (official programme scholarships page: https://www.groundwatermaster.eu/scholarships); general Erasmus Mundus rule: https://erasmus-plus.ec.europa.eu/opportunities/opportunities-for-individuals/students/erasmus-mundus-joint-masters", lastChecked: "29 Dec 2026",
    fieldTags: ["Environmental Science", "Earth Science & Geology"],
    fieldNote: "Verified on the official programme page (checked 29 Dec 2026): Erasmus Mundus Joint Master in Groundwater and Global Change — environmental science, geology/geosciences, water/groundwater and climate. Programme existence is not proof of a scholarship place — about 15 scholarships per year, competitive.",
    fieldSourceUrl: "https://www.groundwatermaster.eu/scholarships",
    fieldChecked: "29 Dec 2026",
  },
  {
    id: "cybersure", status: "open",
    title: "CYBERSURE — Cybersecurity and Assurance (Erasmus Mundus Joint Master) — OPEN, application deadline 4 January 2027, 23:59 GMT+1 (this programme only)",
    institution: "CYBERSURE consortium (Erasmus Mundus Joint Master)",
    country: "Multiple European countries", region: "Europe", level: "Master",
    subjects: ["Cybersecurity", "Computer Science", "Information Systems"],
    scholarship: true,
    funding: "Official programme page (checked 29 Dec 2026): full and partial scholarships are offered, and the Erasmus Mundus scholarship covers tuition fees, travel costs and a monthly living allowance — the official page states no amount, so no amount is claimed here. Scholarships are competitive; confirm exactly what is covered on the official programme page before you apply. We have no link with this programme; apply yourself on its official website — no agent, no guarantee.",
    ielts: "Required", minMarks: null, budget: "Check official site",
    deadline: "2027-01-04",
    deadlineTimeLabel: "23:59 GMT+1",
    closingSoonNote: "This date is only for the CYBERSURE programme — Erasmus Mundus has no single deadline; every programme has its own (most close October–January). English test results must reach the CYBERSURE Admissions Office by 18 January 2027 — no exception after that.",
    deadlineNote: "OPEN NOW — application deadline 4 January 2027, 23:59 GMT+1, when the online form closes with all documents (official programme page, checked 29 Dec 2026). This deadline is ONLY for CYBERSURE — Erasmus Mundus as a whole has no single deadline, and every other programme has its own; you apply to this programme/consortium, never to the European Commission. English test results must reach the CYBERSURE Admissions Office by 18 January 2027 — after that, no exception (official page). Official page: https://www.cybersure-master.eu/admission — always re-check the exact requirements and closing time there before you submit.",
    warning: "This 4 January 2027, 23:59 GMT+1 deadline is ONLY for CYBERSURE — it is NOT a general Erasmus Mundus deadline, and every programme has its own. Applicants from outside the EU/EEA must submit their final degree certificate and consolidated transcripts by the 4 January deadline — if your degree is not complete yet, read the official page very carefully before applying. English test results must reach the Admissions Office by 18 January 2027, with no exception after that.",
    eligibility: "You need a bachelor's degree in Computer Science, Information Technology or a related field (180 ECTS / at least 3 years) from a recognised institution, and all nationalities may apply for this English-taught programme across seven European universities with 25–35 students per year (official programme page, checked 29 Dec 2026). Applicants from outside the EU/EEA must submit the final degree certificate and consolidated transcripts by the 4 January 2027 deadline; EU/EEA final-year students must graduate by 31 July 2027. English: IELTS Academic 6.5 overall with Writing 6.0; or TOEFL iBT taken before 21 January 2026 scoring 92 with Writing 22; or the new TOEFL 4.5 in each component; or C1 Advanced grade A/B/C; or C2 Proficiency grade A/B/C/C1. Scores cannot be combined, validity is 2 years, and IELTS Online / TOEFL Home are accepted in the 2027 round; exemptions apply only on the official page's conditions.",
    steps: ["Open the official admission page: https://www.cybersure-master.eu/admission", "Check your bachelor's field, degree documents and English score against the official requirements — outside EU/EEA, final degree certificate and consolidated transcripts are due by 4 January 2027", "Submit yourself on the official programme website well before 4 January 2027, 23:59 GMT+1, with all documents", "Make sure your English test results reach the CYBERSURE Admissions Office by 18 January 2027 — no exception after that"],
    url: "https://www.cybersure-master.eu/admission",
    source: "cybersure-master.eu (official programme admission page: https://www.cybersure-master.eu/admission); general Erasmus Mundus rule: https://erasmus-plus.ec.europa.eu/opportunities/opportunities-for-individuals/students/erasmus-mundus-joint-masters", lastChecked: "29 Dec 2026",
    fieldTags: ["Cybersecurity", "Computer Science", "Information Systems"],
    fieldNote: "Verified on the official programme page (checked 29 Dec 2026): Erasmus Mundus Joint Master in Cybersecurity and Assurance for Computer Science, Information Technology and related bachelor's degrees. Programme existence is not proof of a scholarship place — full and partial scholarships are competitive.",
    fieldSourceUrl: "https://www.cybersure-master.eu/admission",
    fieldChecked: "29 Dec 2026",
  },
  {
    id: "imsiss", status: "open",
    title: "IMSISS — International Master in Security, Intelligence and Strategic Studies (Erasmus Mundus) — OPEN, scholarship deadline 7 January 2027, 13:00 UK time (this programme only)",
    institution: "IMSISS consortium (Erasmus Mundus Joint Master)",
    country: "Multiple European countries", region: "Europe", level: "Master",
    subjects: ["Political Science", "International Relations", "Social Sciences"],
    scholarship: true,
    funding: "Official programme pages (checked 29 Dec 2026): the Erasmus Mundus scholarship covers full tuition including the deposit (recipients are not liable for tuition), full insurance, an optional travel/installation contribution and monthly subsistence — either three €1,000 advances plus €1,275 per month, or €1,400 per month for 2 years. Scholarships are competitive, with geographical balance: in regular scholarships, a maximum of 6 per nationality over four editions. Results expected April 2027. We have no link with this programme; apply yourself on its official website — no agent, no guarantee.",
    ielts: "Required", minMarks: null, budget: "Check official site",
    deadline: "2027-01-07",
    deadlineTimeLabel: "13:00 UK time",
    closingSoonNote: "This date is only for the IMSISS programme — Erasmus Mundus has no single deadline; every programme has its own (most close October–January). A University of Glasgow offer must come first for the scholarship (see warning below).",
    closingSoonWarning: "You must already hold a conditional or unconditional offer from the University of Glasgow to be considered for the scholarship — if your status is 'holding for documents' at the 7 January 2027 deadline, you will not be considered for a scholarship at all.",
    deadlineNote: "OPEN NOW — scholarship deadline 7 January 2027, 13:00 UK time, with all documents including English proof submitted by then (official programme pages, checked 29 Dec 2026). This deadline is ONLY for IMSISS — Erasmus Mundus as a whole has no single deadline, and every other programme has its own; you apply to this programme/consortium, never to the European Commission. For the scholarship you must first hold a conditional or unconditional offer from the University of Glasgow; if your status is 'holding for documents' at the deadline, you will not be considered for a scholarship. Results expected April 2027. Official pages: https://www.securityintelligence-erasmusmundus.eu/apply/ and https://www.securityintelligence-erasmusmundus.eu/scholarships-fees-and-funding/other-funding-opportunities/ — always re-check the exact requirements and closing time there before you submit.",
    warning: "This 7 January 2027, 13:00 UK time scholarship deadline is ONLY for IMSISS — it is NOT a general Erasmus Mundus deadline, and every programme has its own. You must already hold a conditional or unconditional offer from the University of Glasgow to be considered for the scholarship — if your status is 'holding for documents' at the deadline, you will not be considered for a scholarship at all. All documents including English proof are due by the deadline, and if you have already received an Erasmus Mundus Joint Master scholarship before, you are not eligible.",
    eligibility: "You need a strict UK 2:1 Honours degree or international equivalent in a humanities or social sciences background (official programme pages, checked 29 Dec 2026). Eligible backgrounds include Politics, International Relations, History, Peace Studies, Area/Cultural Studies, Law, Sociology, Anthropology, Criminology, Human Geography, Computing Science, Literature, Philosophy, Organizational Studies, Social/Public Policy, Global Studies, Psychology, Media/Journalism, Modern Languages, Economics, Environmental Studies and Management/Business. For Pathway B (Trento), Computer Science, Engineering and Philosophy backgrounds are not eligible, and a second language other than English/Italian at B2 level is required. For the scholarship you must first hold a conditional or unconditional University of Glasgow offer, with all documents including English proof by the deadline; previous Erasmus Mundus Joint Master scholarship holders are not eligible.",
    steps: ["Open the official apply page: https://www.securityintelligence-erasmusmundus.eu/apply/", "Apply for admission first and secure a conditional or unconditional University of Glasgow offer — without it, you cannot be considered for the scholarship", "Submit all documents including English proof yourself on the official programme website well before 7 January 2027, 13:00 UK time — 'holding for documents' status at the deadline means no scholarship consideration", "Read the official funding page: https://www.securityintelligence-erasmusmundus.eu/scholarships-fees-and-funding/other-funding-opportunities/", "Results expected April 2027 — keep checking the official programme page"],
    url: "https://www.securityintelligence-erasmusmundus.eu/apply/",
    source: "securityintelligence-erasmusmundus.eu (official programme apply page: https://www.securityintelligence-erasmusmundus.eu/apply/ + funding page: https://www.securityintelligence-erasmusmundus.eu/scholarships-fees-and-funding/other-funding-opportunities/); general Erasmus Mundus rule: https://erasmus-plus.ec.europa.eu/opportunities/opportunities-for-individuals/students/erasmus-mundus-joint-masters", lastChecked: "29 Dec 2026",
    fieldTags: ["Political Science", "International Relations", "Social Sciences", "Law (LLB)"],
    fieldNote: "Verified on the official programme pages (checked 29 Dec 2026): Erasmus Mundus International Master in Security, Intelligence and Strategic Studies for humanities/social sciences backgrounds including Politics, International Relations and Law. Programme existence is not proof of a scholarship place — scholarships are competitive and need a University of Glasgow offer first.",
    fieldSourceUrl: "https://www.securityintelligence-erasmusmundus.eu/scholarships-fees-and-funding/other-funding-opportunities/",
    fieldChecked: "29 Dec 2026",
  },
  {
    id: "europubhealth-plus", status: "open",
    title: "Europubhealth+ — European Master in Public Health (Erasmus Mundus Joint Master) — OPEN, scholarship deadline 8 January 2027, 13:00 CET, January round only (this programme only)",
    institution: "Europubhealth+ consortium (Erasmus Mundus Joint Master)",
    country: "Multiple European countries", region: "Europe", level: "Master",
    subjects: ["Public Health"],
    scholarship: true,
    funding: "Official programme page (checked 29 Dec 2026): Erasmus Mundus scholarships are awarded only in the January (first) round — the 24 March 2027, 13:00 CET self-funded deadline is not a scholarship deadline, and no scholarship amount is stated in this listing. Scholarships are competitive; confirm exactly what the scholarship covers on the official programme page before you apply. We have no link with this programme; apply yourself on its official website — no agent, no guarantee.",
    ielts: "Required", minMarks: null, budget: "Check official site",
    deadline: "2027-01-08",
    deadlineTimeLabel: "13:00 CET",
    closingSoonNote: "This date is only for the Europubhealth+ programme — Erasmus Mundus has no single deadline; every programme has its own (most close October–January). Scholarships are only in this January round; the 24 March 2027 deadline is self-funded only, not for a scholarship.",
    deadlineNote: "OPEN NOW — scholarship deadline 8 January 2027, 13:00 CET in the January (first) round; the self-funded deadline is 24 March 2027, 13:00 CET and a March application is not considered for a scholarship (official programme page, checked 29 Dec 2026). This deadline is ONLY for Europubhealth+ — Erasmus Mundus as a whole has no single deadline, and every other programme has its own; you apply to this programme/consortium, never to the European Commission. Applications are on eMundus in English with all documents uploaded. If you will need a visa, the official advice is to apply before the January deadline. Interviews for the best-ranked first-round candidates are on 18 February 2027, with results in mid-March 2027. Official page: https://www.europubhealth.org/application-procedure/ — always re-check the exact requirements and closing time there before you submit.",
    warning: "This 8 January 2027, 13:00 CET scholarship deadline is ONLY for Europubhealth+ — it is NOT a general Erasmus Mundus deadline, and every programme has its own. Scholarships are awarded only in the January round: the 24 March 2027 deadline is self-funded only, so a March application cannot get a scholarship. Language proficiency is mandatory — without it, your application is not reviewed.",
    eligibility: "Language proficiency is mandatory — without it your application is not reviewed — and you must choose two different countries for the two years, neither of which may be your country of residence at enrolment (official programme page, checked 29 Dec 2026). Book your language test early, as the official page advises, and check your exact academic entry requirements on the official application-procedure page before applying — this listing does not replace them. If you will need a visa, the official advice is to apply before the January deadline.",
    steps: ["Open the official application-procedure page: https://www.europubhealth.org/application-procedure/", "Book your language test early — language proficiency is mandatory and without it your application is not reviewed", "Choose two different countries for the two years, neither being your country of residence at enrolment", "Submit yourself on eMundus in English, with all documents uploaded, well before 8 January 2027, 13:00 CET for scholarship consideration — March is self-funded only", "Interviews for best-ranked first-round candidates: 18 February 2027; results mid-March 2027"],
    url: "https://www.europubhealth.org/application-procedure/",
    source: "europubhealth.org (official programme application-procedure page: https://www.europubhealth.org/application-procedure/); general Erasmus Mundus rule: https://erasmus-plus.ec.europa.eu/opportunities/opportunities-for-individuals/students/erasmus-mundus-joint-masters", lastChecked: "29 Dec 2026",
    medicalFields: ["Public Health & Epidemiology"],
    medicalNote: "Verified on the official programme page (checked 29 Dec 2026): European Master in Public Health (Erasmus Mundus Joint Master) — a public-health master's, not an MBBS/BDS or clinical-degree route. Scholarships only in the January round (deadline 8 January 2027, 13:00 CET); March is self-funded only.",
    medicalSourceUrl: "https://www.europubhealth.org/application-procedure/",
    fieldTags: ["Public Health & Epidemiology"],
    fieldNote: "Verified on the official programme page (checked 29 Dec 2026): Erasmus Mundus Joint Master European Master in Public Health. Programme existence is not proof of a scholarship place — scholarships are competitive and only in the January round.",
    fieldSourceUrl: "https://www.europubhealth.org/application-procedure/",
    fieldChecked: "29 Dec 2026",
  },
  {
    id: "glocal-erasmus", status: "open",
    title: "GLOCAL — Global Markets, Local Creativities (Erasmus Mundus Joint Master) — OPEN, scholarship deadline 14 January 2027, 13:00 UK time (this programme only)",
    institution: "GLOCAL consortium, University of Glasgow led (Erasmus Mundus Joint Master)",
    country: "Multiple European countries", region: "Europe", level: "Master",
    subjects: ["History", "Social Sciences", "Business"],
    scholarship: true,
    funding: "Erasmus Mundus scholarship places are programme-specific and competitive; where awarded, the official Erasmus Mundus scholarship covers participation costs and contributes to travel/visa/living costs (€1,400/month, maximum 24 months on the official European Commission page). This listing does not promise a scholarship place or amount for this exact programme — confirm the current intake, scholarship places and participation costs on the official programme page. Guidance only: apply yourself direct to the programme; no agent and no guarantee.",
    ielts: "Required", minMarks: null, budget: "Check official site",
    deadline: "2027-01-14",
    deadlineTimeLabel: "13:00 UK time",
    deadlineNote: "Scholarship deadline 14 January 2027, 13:00 UK time for all tracks; outcome expected April 2027. Apply online through Glasgow only — no email application. All documents, including English proof, must be supplied at initial submission; there is no resubmission. Choose one track only. Track H is not recruiting for 2027. This date is only for GLOCAL — Erasmus Mundus has no single deadline; every programme has its own.",
    closingSoonNote: "Scholarship deadline 14 January 2027, 13:00 UK time for all tracks; outcome expected April 2027. Apply online through Glasgow only — no email application. All documents, including English proof, must be supplied at initial submission; there is no resubmission. Choose one track only. Track H is not recruiting for 2027. This date is only for GLOCAL — Erasmus Mundus has no single deadline; every programme has its own.",
    warning: "Programme-only deadline — Erasmus Mundus has no single deadline and no central application form. Apply direct to this programme on its official page; do not use another programme date.",
    eligibility: "Check the official GLOCAL entry requirements and track rules before applying. One track only; Track H is not recruiting for 2027; English proof must be ready by the deadline and all documents are required at initial submission with no resubmission.",
    steps: ["Open the official programme page linked here", "Confirm this exact programme, track, scholarship round and document list", "Prepare every required document before starting/submitting where the programme requires it", "Apply yourself direct to the programme before its own deadline", "Never pay an agent or a central Erasmus form"],
    url: "https://globallocal-erasmusmundus.eu/how-to-apply/",
    source: "globallocal-erasmusmundus.eu (official GLOCAL how-to-apply page)", lastChecked: "29 Dec 2026",
    fieldTags: ["History", "Social Sciences", "Business"],
    fieldNote: "Programme field verified from the official programme title/page checked 29 Dec 2026; exact entry background is in eligibility and on the official page.",
    fieldSourceUrl: "https://globallocal-erasmusmundus.eu/how-to-apply/",
    fieldChecked: "29 Dec 2026",
  },
  {
    id: "euroculture-erasmus", status: "open",
    title: "Euroculture — Society, Politics and Culture in a Global Context 2027–2029 (Erasmus Mundus) — OPEN, scholarship complete application by 15 January 2027 (this programme only)",
    institution: "Euroculture consortium (Erasmus Mundus Joint Master)",
    country: "Multiple European countries", region: "Europe", level: "Master",
    subjects: ["Social Sciences", "History", "Political Science"],
    scholarship: true,
    funding: "Erasmus Mundus scholarship places are programme-specific and competitive; where awarded, the official Erasmus Mundus scholarship covers participation costs and contributes to travel/visa/living costs (€1,400/month, maximum 24 months on the official European Commission page). This listing does not promise a scholarship place or amount for this exact programme — confirm the current intake, scholarship places and participation costs on the official programme page. Guidance only: apply yourself direct to the programme; no agent and no guarantee.",
    ielts: "Required", minMarks: null, budget: "Check official site",
    deadline: "2027-01-15",
    
    deadlineNote: "Scholarship complete application by 15 January 2027. The official page states no closing time, so submit a day early and do not rely on an invented hour. Bachelor completion proof is required by 15 January; the diploma itself is not required at that stage. Self-funded recommended deadlines are later: non-EU/EEA 1 May 2027 and EU/EEA 1 June 2027 — do not confuse them with the scholarship deadline. This date is only for Euroculture — Erasmus Mundus has no single deadline.",
    closingSoonNote: "Scholarship complete application by 15 January 2027. The official page states no closing time, so submit a day early and do not rely on an invented hour. Bachelor completion proof is required by 15 January; the diploma itself is not required at that stage. Self-funded recommended deadlines are later: non-EU/EEA 1 May 2027 and EU/EEA 1 June 2027 — do not confuse them with the scholarship deadline. This date is only for Euroculture — Erasmus Mundus has no single deadline.",
    warning: "Programme-only deadline — Erasmus Mundus has no single deadline and no central application form. Apply direct to this programme on its official page; do not use another programme date.",
    eligibility: "Humanities/Social Sciences background. Economics, Psychology, Management, Education, Social Work, Business, Accounting, Translation, Tourism, Engineering and exact sciences are generally unsuitable according to the official page. IELTS Academic 6.5 with no section below 6.5, or an official alternative stated by the programme.",
    steps: ["Open the official programme page linked here", "Confirm this exact programme, track, scholarship round and document list", "Prepare every required document before starting/submitting where the programme requires it", "Apply yourself direct to the programme before its own deadline", "Never pay an agent or a central Erasmus form"],
    url: "https://www.euroculturemaster.eu/application-procedure",
    source: "euroculturemaster.eu (official Euroculture application procedure)", lastChecked: "29 Dec 2026",
    fieldTags: ["Social Sciences", "History", "Political Science", "International Relations"],
    fieldNote: "Programme field verified from the official programme title/page checked 29 Dec 2026; exact entry background is in eligibility and on the official page.",
    fieldSourceUrl: "https://www.euroculturemaster.eu/application-procedure",
    fieldChecked: "29 Dec 2026",
  },
  {
    id: "gem-erasmus", status: "open",
    title: "GEM — Geo-information Science and Earth Observation for Environmental Modelling and Management (Erasmus Mundus, ITC Twente) — OPEN, deadline 15 January 2027, 23:59 CET, no application fee (this programme only)",
    institution: "GEM consortium / University of Twente ITC (Erasmus Mundus Joint Master)",
    country: "Multiple European countries", region: "Europe", level: "Master",
    subjects: ["Environmental Science", "Earth Science & Geology", "Geography"],
    scholarship: true,
    funding: "Erasmus Mundus scholarship places are programme-specific and competitive; where awarded, the official Erasmus Mundus scholarship covers participation costs and contributes to travel/visa/living costs (€1,400/month, maximum 24 months on the official European Commission page). This listing does not promise a scholarship place or amount for this exact programme — confirm the current intake, scholarship places and participation costs on the official programme page. Guidance only: apply yourself direct to the programme; no agent and no guarantee.",
    ielts: "Required", minMarks: null, budget: "Free to apply",
    deadline: "2027-01-15",
    deadlineTimeLabel: "23:59 CET",
    deadlineNote: "Deadline 15 January 2027, 23:59 CET. Scholarship consideration is automatic — no separate scholarship form and no application fee. Choose one track only; the track cannot be changed. English test must be completed before the deadline; late results are not accepted. Top about 25 per track have a recorded interview in February–March, required for scholarship consideration; results 31 March 2027. This date is only for GEM — Erasmus Mundus has no single deadline.",
    closingSoonNote: "Deadline 15 January 2027, 23:59 CET. Scholarship consideration is automatic — no separate scholarship form and no application fee. Choose one track only; the track cannot be changed. English test must be completed before the deadline; late results are not accepted. Top about 25 per track have a recorded interview in February–March, required for scholarship consideration; results 31 March 2027. This date is only for GEM — Erasmus Mundus has no single deadline.",
    warning: "Programme-only deadline — Erasmus Mundus has no single deadline and no central application form. Apply direct to this programme on its official page; do not use another programme date.",
    eligibility: "First or Second Upper Bachelor degree as stated officially. One track only and no track change. English test completed before the deadline; late English results are not accepted.",
    steps: ["Open the official programme page linked here", "Confirm this exact programme, track, scholarship round and document list", "Prepare every required document before starting/submitting where the programme requires it", "Apply yourself direct to the programme before its own deadline", "Never pay an agent or a central Erasmus form"],
    url: "https://www.gem-msc.eu/apply-to-gem/",
    source: "gem-msc.eu (official GEM apply page)", lastChecked: "29 Dec 2026",
    fieldTags: ["Environmental Science", "Earth Science & Geology", "Geography"],
    fieldNote: "Programme field verified from the official programme title/page checked 29 Dec 2026; exact entry background is in eligibility and on the official page.",
    fieldSourceUrl: "https://www.gem-msc.eu/apply-to-gem/",
    fieldChecked: "29 Dec 2026",
  },
  {
    id: "clmce-erasmus", status: "open",
    title: "CLMCE — Children’s Literature, Media and Cultural Entrepreneurship (Erasmus Mundus, Glasgow) — OPEN, scholarship deadline 22 January 2027, 13:00 UK time (this programme only)",
    institution: "CLMCE consortium, University of Glasgow (Erasmus Mundus Joint Master)",
    country: "Multiple European countries", region: "Europe", level: "Master",
    subjects: ["Education", "Media", "Arts", "Social Sciences"],
    scholarship: true,
    funding: "Erasmus Mundus scholarship places are programme-specific and competitive; where awarded, the official Erasmus Mundus scholarship covers participation costs and contributes to travel/visa/living costs (€1,400/month, maximum 24 months on the official European Commission page). This listing does not promise a scholarship place or amount for this exact programme — confirm the current intake, scholarship places and participation costs on the official programme page. Guidance only: apply yourself direct to the programme; no agent and no guarantee.",
    ielts: "Required", minMarks: null, budget: "Check official site",
    deadline: "2027-01-22",
    deadlineTimeLabel: "13:00 UK time",
    deadlineNote: "Scholarship deadline 22 January 2027, 13:00 UK time. Self-funded deadlines are later: EU/International 8 July 2027, 23:59 UK time and UK 24 August 2027 — do not confuse them with the scholarship deadline. Apply online through Glasgow only; once started you have 42 days. All documents including English proof are required at initial submission with no resubmission, except the final degree only if currently studying. Outcome expected April 2027. This date is only for CLMCE — Erasmus Mundus has no single deadline.",
    closingSoonNote: "Scholarship deadline 22 January 2027, 13:00 UK time. Self-funded deadlines are later: EU/International 8 July 2027, 23:59 UK time and UK 24 August 2027 — do not confuse them with the scholarship deadline. Apply online through Glasgow only; once started you have 42 days. All documents including English proof are required at initial submission with no resubmission, except the final degree only if currently studying. Outcome expected April 2027. This date is only for CLMCE — Erasmus Mundus has no single deadline.",
    warning: "Programme-only deadline — Erasmus Mundus has no single deadline and no central application form. Apply direct to this programme on its official page; do not use another programme date.",
    eligibility: "Check the official CLMCE entry requirements. All documents including English proof at initial submission, no resubmission; final-degree exception only if currently studying.",
    steps: ["Open the official programme page linked here", "Confirm this exact programme, track, scholarship round and document list", "Prepare every required document before starting/submitting where the programme requires it", "Apply yourself direct to the programme before its own deadline", "Never pay an agent or a central Erasmus form"],
    url: "https://www.gla.ac.uk/postgraduate/erasmusmundus/clmce/howtoapply/",
    source: "gla.ac.uk (official University of Glasgow CLMCE how-to-apply page)", lastChecked: "29 Dec 2026",
    fieldTags: ["Education", "Journalism & Media", "Arts", "Social Sciences"],
    fieldNote: "Programme field verified from the official programme title/page checked 29 Dec 2026; exact entry background is in eligibility and on the official page.",
    fieldSourceUrl: "https://www.gla.ac.uk/postgraduate/erasmusmundus/clmce/howtoapply/",
    fieldChecked: "29 Dec 2026",
  },
  {
    id: "fipdes-erasmus", status: "open",
    title: "FIPDes — Food Innovation and Product Design (Erasmus Mundus) — OPEN first round, online application before 25 January 2027, 14:00 CET (this programme only)",
    institution: "FIPDes consortium (Erasmus Mundus Joint Master)",
    country: "Multiple European countries", region: "Europe", level: "Master",
    subjects: ["Food Science", "Agriculture"],
    scholarship: true,
    funding: "Erasmus Mundus scholarship places are programme-specific and competitive; where awarded, the official Erasmus Mundus scholarship covers participation costs and contributes to travel/visa/living costs (€1,400/month, maximum 24 months on the official European Commission page). This listing does not promise a scholarship place or amount for this exact programme — confirm the current intake, scholarship places and participation costs on the official programme page. Guidance only: apply yourself direct to the programme; no agent and no guarantee.",
    ielts: "Required", minMarks: null, budget: "Check official site",
    deadline: "2027-01-25",
    deadlineTimeLabel: "before 14:00 CET",
    deadlineNote: "First round is open: complete the online application before 25 January 2027, 14:00 CET. Only the first round gives an Erasmus Mundus scholarship chance. You must validate the application; documents are not accepted by post/email. Results by April 2027 at the latest. This date is only for FIPDes — Erasmus Mundus has no single deadline.",
    closingSoonNote: "First round is open: complete the online application before 25 January 2027, 14:00 CET. Only the first round gives an Erasmus Mundus scholarship chance. You must validate the application; documents are not accepted by post/email. Results by April 2027 at the latest. This date is only for FIPDes — Erasmus Mundus has no single deadline.",
    warning: "Programme-only deadline — Erasmus Mundus has no single deadline and no central application form. Apply direct to this programme on its official page; do not use another programme date.",
    eligibility: "Erasmus Mundus scholarships: 4 intakes from 2027–2029, all nationalities/residence, Bachelor or Master holders as stated officially. IELTS Academic minimum 6.5 or official alternatives/MOI stated by FIPDes. Scholarship covers participation costs plus €1,400/month for maximum 24 months where awarded.",
    steps: ["Open the official programme page linked here", "Confirm this exact programme, track, scholarship round and document list", "Prepare every required document before starting/submitting where the programme requires it", "Apply yourself direct to the programme before its own deadline", "Never pay an agent or a central Erasmus form"],
    url: "https://www.fipdes.eu/?FIPDes-application-Calendar-Deadlines",
    source: "fipdes.eu (official FIPDes application calendar/deadlines + scholarships page https://www.fipdes.eu/?Scholarships-160)", lastChecked: "29 Dec 2026",
    fieldTags: ["Food Science", "Agriculture"],
    fieldNote: "Programme field verified from the official programme title/page checked 29 Dec 2026; exact entry background is in eligibility and on the official page.",
    fieldSourceUrl: "https://www.fipdes.eu/?FIPDes-application-Calendar-Deadlines",
    fieldChecked: "29 Dec 2026",
  },
  {
    id: "epog-jm-erasmus", status: "open",
    title: "EPOG-JM — Economic Policies for the Global Bifurcation (Erasmus Mundus, 2-year 2027–2029) — OPEN, deadline 27 January 2027, 13:00 Paris time (this programme only)",
    institution: "EPOG-JM consortium (Erasmus Mundus Joint Master)",
    country: "Multiple European countries", region: "Europe", level: "Master",
    subjects: ["Economics", "Social Sciences"],
    scholarship: true,
    funding: "Erasmus Mundus scholarship places are programme-specific and competitive; where awarded, the official Erasmus Mundus scholarship covers participation costs and contributes to travel/visa/living costs (€1,400/month, maximum 24 months on the official European Commission page). This listing does not promise a scholarship place or amount for this exact programme — confirm the current intake, scholarship places and participation costs on the official programme page. Guidance only: apply yourself direct to the programme; no agent and no guarantee.",
    ielts: "Check programme", minMarks: null, budget: "Check official site",
    deadline: "2027-01-27",
    deadlineTimeLabel: "13:00 Paris time",
    deadlineNote: "Deadline 27 January 2027, 13:00 Paris time for the 2-year EPOG-JM 2027–2029 programme. Interviews March 2027; results end March 2027. The separate 1-year EPOG is closed (opening March/April expected) — do not confuse the two. Recommendation letters take time, so start early. This date is only for EPOG-JM — Erasmus Mundus has no single deadline.",
    closingSoonNote: "Deadline 27 January 2027, 13:00 Paris time for the 2-year EPOG-JM 2027–2029 programme. Interviews March 2027; results end March 2027. The separate 1-year EPOG is closed (opening March/April expected) — do not confuse the two. Recommendation letters take time, so start early. This date is only for EPOG-JM — Erasmus Mundus has no single deadline.",
    warning: "Programme-only deadline — Erasmus Mundus has no single deadline and no central application form. Apply direct to this programme on its official page; do not use another programme date.",
    eligibility: "Economics-focused 2-year programme; check exact degree/field and language requirements on the official EPOG admission page. Start recommendation letters early.",
    steps: ["Open the official programme page linked here", "Confirm this exact programme, track, scholarship round and document list", "Prepare every required document before starting/submitting where the programme requires it", "Apply yourself direct to the programme before its own deadline", "Never pay an agent or a central Erasmus form"],
    url: "https://www.epog.eu/admission-and-scholarships/admission/",
    source: "epog.eu (official EPOG admission and scholarships page)", lastChecked: "29 Dec 2026",
    fieldTags: ["Economics", "Social Sciences"],
    fieldNote: "Programme field verified from the official programme title/page checked 29 Dec 2026; exact entry background is in eligibility and on the official page.",
    fieldSourceUrl: "https://www.epog.eu/admission-and-scholarships/admission/",
    fieldChecked: "29 Dec 2026",
  },
  {
    id: "glodep-erasmus", status: "open",
    title: "GLODEP — Global Development Policy (Erasmus Mundus) — OPEN 1st call to 31 January 2027 for scholarship seekers (this programme only)",
    institution: "GLODEP consortium (Erasmus Mundus Joint Master)",
    country: "Multiple European countries", region: "Europe", level: "Master",
    subjects: ["Economics", "Public Policy", "Social Sciences"],
    scholarship: true,
    funding: "Erasmus Mundus scholarship places are programme-specific and competitive; where awarded, the official Erasmus Mundus scholarship covers participation costs and contributes to travel/visa/living costs (€1,400/month, maximum 24 months on the official European Commission page). This listing does not promise a scholarship place or amount for this exact programme — confirm the current intake, scholarship places and participation costs on the official programme page. Guidance only: apply yourself direct to the programme; no agent and no guarantee.",
    ielts: "Required", minMarks: null, budget: "Check official site",
    deadline: "2027-01-31",
    
    deadlineNote: "1st call 5 November 2026–31 January 2027 for EMJM/GLODEP scholarship seekers. The official page states no closing time, so submit a day early and do not rely on an invented hour. 2nd call 1 February–15 March 2027 is self-paid only — do not confuse it with the scholarship call. Follow this programme page deadlines, not generic system deadlines. This date is only for GLODEP — Erasmus Mundus has no single deadline.",
    closingSoonNote: "1st call 5 November 2026–31 January 2027 for EMJM/GLODEP scholarship seekers. The official page states no closing time, so submit a day early and do not rely on an invented hour. 2nd call 1 February–15 March 2027 is self-paid only — do not confuse it with the scholarship call. Follow this programme page deadlines, not generic system deadlines. This date is only for GLODEP — Erasmus Mundus has no single deadline.",
    warning: "Programme-only deadline — Erasmus Mundus has no single deadline and no central application form. Apply direct to this programme on its official page; do not use another programme date.",
    eligibility: "Minimum 60 ECTS economics in the bachelor degree; GPA equivalent 2.7/4; English C1 — IELTS minimum 7, TOEFL iBT 95, or MOI as stated officially; language certificate by end January 2027 for scholarship; passport valid at least to September 2029.",
    steps: ["Open the official programme page linked here", "Confirm this exact programme, track, scholarship round and document list", "Prepare every required document before starting/submitting where the programme requires it", "Apply yourself direct to the programme before its own deadline", "Never pay an agent or a central Erasmus form"],
    url: "https://glodep.eu/admission/criteria-and-requirements/",
    source: "glodep.eu (official GLODEP admission criteria and requirements)", lastChecked: "29 Dec 2026",
    fieldTags: ["Economics", "Public Policy", "Social Sciences"],
    fieldNote: "Programme field verified from the official programme title/page checked 29 Dec 2026; exact entry background is in eligibility and on the official page.",
    fieldSourceUrl: "https://glodep.eu/admission/criteria-and-requirements/",
    fieldChecked: "29 Dec 2026",
  },
  {
    id: "daad-epos",
    title: "DAAD EPOS — Development-Related Postgraduate Courses (per-course deadlines, no single DAAD deadline)",
    institution: "DAAD (German Academic Exchange Service)",
    country: "Germany", region: "Europe", level: "Master / PhD",
    subjects: ["Engineering", "Environment", "Public Health", "Agriculture", "Economics", "Urban Planning", "Education"],
    scholarship: true,
    funding: "Monthly payments of €992 for graduates; doctoral candidates €1,300 (€1,400 from February 2026), plus insurance contributions and travel allowance (official DAAD EPOS page, checked 21 Dec 2026). CHANGED (re-checked 24 Dec 2026): DAAD websites/portals are offline after a 17 Dec cyberattack (official DAAD incident page, status 21 Dec 2026), so these figures could not be re-opened today — re-confirm them on the official EPOS page when DAAD is back before relying on them.",
    ielts: "Check programme", minMarks: null, budget: "Free to apply",
    deadline: null,
    deadlineNote: "PER-COURSE DEADLINE — DAAD is not one single scholarship with one date. The official DAAD EPOS page points to its list of postgraduate courses with application deadlines for 2027/2028; each course sets its own deadline and some courses close earlier than others. Official DAAD database entries show a selection decision in March 2027 with funding from 1 October 2027 for some EPOS entries — that is not every course, so confirm your exact course. Applications go directly to the course, not to DAAD (applications sent to DAAD are not forwarded). CHANGED — DAAD OFFLINE: DAAD states its IT systems were hit by a cyberattack on 17 Dec 2026, affected websites/portals stay offline over the New Year period, no applications can currently be submitted through the DAAD application system, and application deadlines falling before 10 January will be extended, with further details to be published on its official interim page https://www.daad-interim.de/en/ (status 21 Dec 2026, re-checked 24 Dec 2026 — portal still offline, extended dates not published yet); affected websites/systems remain offline over the turn of the year and portal communication is unavailable. EPOS applications go to the course itself, so also check your exact course website for its own deadline/extension — never pay anyone claiming a DAAD shortcut while DAAD is offline. SCAM WARNING (official DAAD interim page, status 21 Dec 2026, re-checked 24 Dec 2026 — portal still offline, extended dates not published yet): be especially alert to suspicious emails relating to DAAD or from addresses resembling official DAAD addresses — under no circumstances disclose bank details or passwords, and do not open suspicious emails or click links from unknown/suspicious senders. Only use the official DAAD website/portal (type daad.de / daad-interim.de yourself); DAAD's official interim page is https://www.daad-interim.de/en/ .",
    eligibility: "Graduates from development/newly industrialised countries on the official EPOS eligible-countries list, with at least two years' related professional experience after a related bachelor's degree (normally four years, results in the upper third; degree normally not more than six years old; resident in Germany no more than 15 months at the deadline). Pakistan: confirm Pakistan on the official eligible-countries list when the DAAD site returns — that list could not be re-opened on 24 Dec 2026 because DAAD is offline after the cyberattack, so do not rely on aggregator copies.",
    steps: ["Check the official DAAD interim page first (daad-interim.de) — DAAD portals are offline over the turn of the year and deadlines falling before 10 January will be extended", "SCAM WARNING: fake DAAD emails can arrive — never give bank details or passwords to anyone, do not click suspicious links, use only the official DAAD website/portal", "Check the EPOS 2027/2028 course list for your subject and its own deadline", "Confirm Pakistan is on the official eligible-countries list when DAAD is back", "Prepare degree, experience proof and motivation letter", "Apply directly to the course (not DAAD) before its deadline; up to three courses, in priority order"],
    url: "https://www2.daad.de/deutschland/stipendium/datenbank/en/21148-scholarship-database?detail=50076777",
    source: "daad.de (official EPOS page + official DAAD interim page daad-interim.de/en)", lastChecked: "24 Dec 2026",
    medicalFields: ["Public Health & Epidemiology"],
    medicalSourceUrl: "https://www2.daad.de/deutschland/stipendium/datenbank/en/21148-scholarship-database?detail=50076777",
    medicalNote: "EPOS course list includes public-health-related postgraduate courses; clinical MBBS/BDS is not part of EPOS. Apply directly to the course and check its exact subject and deadline.",
  },
  {
    id: "daad-database",
    title: "DAAD programmes for Pakistan — each programme has its own deadline (EPOS / Helmut Schmidt / Doctoral / Research)",
    institution: "DAAD",
    country: "Germany", region: "Europe", level: "Master / PhD",
    subjects: ["All subjects"],
    scholarship: true,
    funding: "DAAD is not a single scholarship. Families relevant to Pakistan include EPOS, Helmut-Schmidt (public policy/good governance, selected English-taught master\u2019s), doctoral/bi-national doctoral, research grants and field-specific (e.g. arts/architecture) programmes in the official DAAD database — always confirm Pakistan eligibility on the exact programme page. The general DAAD master\u2019s scholarship is NOT open to Pakistan — do not plan around it.",
    ielts: "Check programme", minMarks: null, budget: "Free to apply",
    deadline: null,
    deadlineNote: "EACH PROGRAMME HAS ITS OWN DEADLINE — there is no single DAAD date. CHANGED (re-checked 24 Dec 2026): DAAD websites/portals (including daad.pk) are offline after a 17 Dec cyberattack, the DAAD application system is shut (no applications can currently be submitted, portal communication unavailable, affected systems offline over the turn of the year), and application deadlines falling before 10 January will be extended — further details on the official DAAD interim page https://www.daad-interim.de/en/ (status 21 Dec 2026, re-checked 24 Dec 2026 — portal still offline, extended dates not published yet). DAAD Pakistan (daad.pk, checked 21 Dec 2026) lists Doctoral Programmes, Bi-nationally Supervised Doctoral Degrees, Research Grants and Medical Doctor scholarships as generally closing at the end of August, so the 2026 rounds are CLOSED and the exact next dates are not announced yet — check the official page. EPOS, Graduate School and DLR/DAAD deadlines are per programme announcement/course; Helmut-Schmidt and arts/field programmes likewise follow their own current call in the DAAD database. Never trust an aggregator date — the official DAAD programme page is final. SCAM WARNING (official DAAD interim page, status 21 Dec 2026, re-checked 24 Dec 2026 — portal still offline, extended dates not published yet): be especially alert to suspicious emails relating to DAAD or from addresses resembling official DAAD addresses — under no circumstances disclose bank details or passwords, and do not open suspicious emails or click links from unknown/suspicious senders. Only use the official DAAD website/portal (type daad.de / daad-interim.de yourself); DAAD's official interim page is https://www.daad-interim.de/en/ .",
    eligibility: "Depends on programme (status, subject, experience).",
    steps: ["SCAM WARNING: fake DAAD emails can arrive — never give bank details or passwords to anyone, do not click suspicious links, use only the official DAAD website/portal (daad-interim.de while DAAD is offline)", "Open the DAAD Pakistan programmes page (daad.pk) when DAAD is back", "Open the exact programme announcement for your level/subject", "Note its own deadline — do not use another programme\u2019s date", "For EPOS, apply directly to the chosen course, not to DAAD", "Apply exactly where that programme says, yourself, on the official portal"],
    url: "https://www.daad.pk/en/find-funding/daad-scholarship-programmes-for-pakistan/",
    source: "daad.pk (official DAAD Pakistan) + official DAAD interim page daad-interim.de/en", lastChecked: "24 Dec 2026",
    medicalNote: "'All subjects' here is NOT proof that MBBS, BDS or any clinical programme is open to Pakistan. Only DAAD families open to Pakistan (EPOS, Helmut Schmidt, doctoral/research) belong here — set country of origin to Pakistan in the official DAAD database and check your exact field.",
  },
  {
    id: "maeci-italy", status: "not-open-pakistan",
    title: "MAECI Italian Government Scholarships — CLOSED and NOT open to Pakistan (2026/27)",
    institution: "Italian Ministry of Foreign Affairs (Study in Italy portal)",
    country: "Italy", region: "Europe", level: "Master / PhD",
    subjects: ["Engineering", "Design", "Business", "Arts", "Social Sciences", "All subjects"],
    scholarship: false,
    funding: "WARNING — calendar only, never apply or pay anyone for MAECI as a Pakistani applicant for 2026/27: Pakistan was NOT on that call's official eligible-countries list (it had been listed in earlier calls, which is why old posts and agents still claim it is open — do not trust them). For eligible countries only, the official 2026/27 call paid a total of €10,800 over 9 months in 3 instalments plus health/accident insurance — that figure does NOT make Pakistan eligible. Every call publishes its OWN eligible-countries list; check that list first, before collecting documents or paying anyone. The separate Italy route for Pakistanis is university admission + DSU regional grants (see the Italy public-university listing — DSU is a different, income-based regional route, not MAECI).",
    ielts: "Check programme", minMarks: null, budget: "Free to apply",
    deadline: "2026-03-26",
    deadlineNote: "CLOSED — the 2026/27 call closed 26 March 2026 at 14:00 Italian time (official MAECI call, re-checked 22 Dec 2026), and Pakistan was not on its eligible-countries list, so Pakistani citizens could not apply in that round. The 2027/28 call and its country list were not announced on the official Study in Italy portal when checked on 22 Dec 2026 — watch the official Call page and re-check the new list when it appears; never assume Pakistan returns. Scholarship application and university enrolment/pre-enrolment are two separate procedures.",
    eligibility: "Citizens of countries on the official eligible list for that call only, selection by citizenship — Pakistan is not eligible for 2026/27. New Bachelor's students were also excluded in 2026/27 (Bachelor's only as renewals for earlier 'Costruiamo il futuro' holders).",
    steps: ["Do NOT apply or pay anyone for MAECI 2026/27 as a Pakistani citizen", "When a new call appears, open the official Call page and check its eligible-countries list first", "Only if Pakistan is on that new list: register on the Study in Italy portal yourself and apply there", "Separately complete university admission/pre-enrolment — it is a different procedure", "For Italy now, look at university admission + DSU regional grants instead"],
    url: "https://studyinitaly.esteri.it/ListaBandi",
    source: "studyinitaly.esteri.it / esteri.it (official MAECI call)", lastChecked: "22 Dec 2026",
    medicalNote: "CLOSED and NOT open to Pakistan for 2026/27 — no medical field (MBBS/BDS or other) can be applied for through MAECI by Pakistani applicants this cycle. Single-cycle degrees were also excluded in the 2026/27 call.",
  },
  {
    id: "kaust",
    title: "KAUST Fellowship — MS / PhD (fully funded) — OPEN (Round 2 to 3 Jan 2027; Round 3 opens 4 Jan, deadline 21 Mar 2027)", status: "open",
    institution: "King Abdullah University of Science and Technology", sector: "private", tuitionNote: "KAUST Fellowship: full tuition and bench fees (worth up to USD 35,000/year), monthly stipend, base accommodation, health insurance and relocation support (official Fees & Funding page, re-verified 21 Dec 2026). Some students with external sponsorship/funding may not be eligible for the Fellowship (official page).", recognitionNote: "Private research university. Before admission, verify HEC equivalence for your exact degree title in Pakistan.",
    country: "Saudi Arabia", region: "Gulf", level: "Master / PhD",
    subjects: ["Computer Science", "Engineering", "Environment", "Bioscience", "Mathematics", "Physical Sciences"],
    scholarship: true,
    funding: "KAUST Fellowship (official Fees & Funding page, re-verified 21 Dec 2026): full tuition and bench fee coverage (worth up to USD 35,000/year), monthly stipend worth USD 20,000/year for MS and USD 25,000–30,000/year for PhD depending on qualifications and academic progress, base accommodation, health insurance and relocation support — total value calculated by KAUST at USD 70,000–80,000/year. Some students with external sponsorship/funding may not be eligible.",
    ielts: "Required", minMarks: null, budget: "Check official site",
    deadline: "2027-03-21",
    nextRoundDeadline: "2027-01-03",
    closingSoonPriority: 1,
    nextRoundNote: "Round 2 deadline 3 January 2027. Round 3 opens 4 January 2027, deadline 21 March 2027 — dates are tentative, and KAUST does NOT fully close on 3 January.",
    deadlineChipLabel: "Round 2 deadline 3 Jan 2027 · Round 3 opens 4 Jan, deadline 21 Mar 2027 — KAUST does NOT fully close on 3 Jan (dates tentative)",
    warning: "Round 2 deadline 3 January 2027; Round 3 opens 4 January 2027 with deadline 21 March 2027 — KAUST does NOT fully close on 3 January. KAUST says these dates are tentative and may change; no closing hour is stated, so submit well before your round deadline.",
    deadlineNote: "OPEN NOW — Fall 2027 MS/PhD has TWO rounds left (official timeline checked 29 Dec 2026): Round 2 deadline 3 January 2027 (decisions by 17 March 2027), then Round 3 OPENS 4 January 2027 with deadline 21 March 2027 (decisions by 12 May 2027) — so KAUST does NOT fully close on 3 January; if you miss Round 2, apply in Round 3. The date above (21 March 2027) is the final Round 3 deadline. KAUST says all these dates are tentative and may change based on application volume. Warn your 3 referees now — KAUST expects all references within 7 calendar days after your round deadline. Fall 2027 entry applications are open for MS, MS/PhD and PhD applicants. No closing hour or timezone is stated on the official page, so submit well before your round deadline and always re-check the official timeline. REFERENCES: late references may delay your application (official entry-requirements page, checked 24 Dec 2026) — tell your referees NOW, before you enter their details, because the reference request is sent to them immediately when you add them. Spring 2027 was PhD-only and its Round 1 deadline (27 September 2026) is CLOSED — do not apply for Spring 2027.",
    eligibility: "Relevant bachelor's for MS, relevant master's for PhD (professional master's not automatically equivalent — declare it); minimum GPA 3.0/4.0, at least 18 years of age on entry, English proficiency evidence (official entry requirements, re-verified 24 Dec 2026). Strong academic record essential — competition is high.",
    steps: ["Choose one MS/MS-PhD/PhD programme", "Create account on KAUST admissions portal", "Upload official transcripts (English or certified translation, with grading scale), CV and ~750-word statement of purpose", "Warn your 3 referees first, then add their contact details — reference requests are sent as soon as you enter them, and KAUST expects all references within 7 calendar days of your round deadline (Round 2: 3 January 2027; Round 3: 21 March 2027)", "Submit well before your round deadline — Round 2: 3 January 2027, or Round 3 (opens 4 January 2027): 21 March 2027; dates are tentative, so re-check the official timeline; fellowship terms are confirmed in the offer"],
    url: "https://admissions.kaust.edu.sa/how-to-apply/admission-timelines",
    source: "admissions.kaust.edu.sa (official timeline checked 29 Dec 2026: https://admissions.kaust.edu.sa/how-to-apply/admission-timelines + entry-requirements page) + https://www.kaust.edu.sa/study/applying-to-kaust", lastChecked: "29 Dec 2026",
    medicalFields: ["Biomedical Sciences / Biotechnology"],
    medicalSourceUrl: "https://admissions.kaust.edu.sa/how-to-apply/admission-timelines",
    medicalNote: "Bioscience at KAUST is research-based (MS/PhD), not a clinical MBBS/BDS or licence to practise medicine. Check the exact programme and supervisor fit on the official admissions pages.",
    fieldTags: ["Artificial Intelligence", "Computer Science", "Electrical Engineering", "Computer Engineering", "Chemical Engineering", "Mechanical Engineering", "Statistics", "Chemistry", "Materials Science & Engineering", "Environmental Science", "Marine Science", "Crop / Plant Science", "Bioengineering", "Mathematics"],
    fieldNote: "Verified on the official KAUST Academic Programs by Division page: Computer Science offers an Artificial Intelligence track; Electrical and Computer Engineering, Chemical/Mechanical/Materials engineering, Statistics, Chemistry, Environmental/Marine/Crop science and Bioengineering programmes are listed. MS/PhD research degrees only — supervisor/programme fit and GPA 3.0+ matter.",
    fieldSourceUrl: "https://www.kaust.edu.sa/en/study/division-programs",
    fieldChecked: "17 Dec 2026",
  },
  {
    id: "qatar-uni-undergrad",
    title: "Qatar University — International Students Scholarship (Bachelor)",
    institution: "Qatar University",
    country: "Qatar", region: "Gulf", level: "Bachelor",
    subjects: ["Engineering", "Business", "Medicine", "Computer Science", "Arts", "Law", "Education"],
    scholarship: true,
    funding: "Tuition + textbook exemption, QR 500 monthly, student housing with transport, annual round-trip airfare, residence permit under QU sponsorship (official scholarships page).",
    ielts: "Sometimes", minMarks: 95, budget: "Check official site",
    deadline: null,
    deadlineNote: "Apply during the announced application period for international students — dates are announced each cycle on the official site.",
    eligibility: "High school certificate with minimum 95% average, final acceptance to QU, and college admission requirements met. Competitive selection.",
    steps: ["Wait for the announced international application period", "Apply online for undergraduate admission", "Complete the Scholarship Application section inside the same application", "Send original high school transcript as instructed", "No documents beyond admission documents are required"],
    url: "https://www.qu.edu.qa/en-us/students/admission/scholarships",
    source: "qu.edu.qa (official)", lastChecked: CHECKED,
    medicalFields: ["Medicine (MBBS / MD)", "Dentistry (BDS / DDS)", "Nursing & Midwifery", "Pharmacy (PharmD)", "Public Health & Epidemiology", "Biomedical Sciences / Biotechnology", "Nutrition & Dietetics", "Psychology"],
    medicalNote: "Qatar University's official colleges page lists Colleges of Medicine, Dental Medicine, Nursing, Pharmacy and Health Sciences (biomedical sciences, human nutrition, public health). Admission is competitive, college requirements differ (e.g. higher school percentages and English/maths tests for health colleges), and international-scholarship eligibility must be confirmed for your college in the announced application period — check the official undergraduate admissions page.",
    medicalSourceUrl: "https://www.qu.edu.qa/en-us/colleges",
    fieldTags: ["Civil Engineering", "Electrical Engineering", "Mechanical Engineering", "Chemical Engineering", "Computer Engineering", "Computer Science", "Architecture", "Industrial Engineering", "Mechatronics & Robotics", "Accounting", "Finance", "Marketing", "Management", "Economics", "Information Systems", "Law (LLB)", "Education", "Chemistry", "Mathematics", "Statistics", "History", "Journalism & Media"],
    fieldNote: "Verified on the official Qatar University available-majors / colleges pages (Engineering incl. Civil, Electrical, Mechanical, Chemical, Computer, Architecture, Industrial, Mechatronics; Business incl. Accounting, Finance, Marketing, Management, Economics, MIS; Law LLB; Education; Arts & Sciences). Some majors are gender/track-specific and international-scholarship eligibility must be confirmed for your college in the announced period.",
    fieldSourceUrl: "https://qu.edu.qa/en-us/students/registration/majors-and-minors/Pages/available-majors.aspx",
    fieldChecked: "17 Dec 2026",
  },
  {
    id: "qatar-uni-graduate",
    title: "Qatar University — Graduate Scholarships Fall 2027 (OPEN, designated programmes only)", status: "open",
    institution: "Qatar University",
    country: "Qatar", region: "Gulf", level: "Master / PhD",
    subjects: ["Public Health", "Nutrition", "Biomedical Sciences", "Pharmacy", "Computing", "Materials Science", "Engineering"],
    scholarship: true,
    funding: "Three categories (official QU announcement + Graduate Scholarships page, re-verified 23 Dec 2026): (1) Full Scholarship Package — full tuition waiver + monthly stipend, the ONLY category international students can apply for (international stipend QAR 6,000/month master, QAR 10,000/month PhD, for non-employed full-time students, plus QAR 4,000/month housing allowance, airfare and healthcare); (2) 100% tuition waiver for Qatari/Qatar-resident PhD students; (3) 50% partial tuition waiver for Qatari/Qatar-resident master's students. Monthly stipends are under the Full Scholarship Package only. There is no separate scholarship form to send: only applicants with final unconditional admission are considered, upon nomination by their academic department through the graduate admission application (nomination looks at academic achievement, research ability and fit with programme priorities); admission does not guarantee a scholarship. Graduate application fee QR 350 non-refundable (Visa/MasterCard in the online application; application incomplete until paid). This graduate scholarship is separate from the QU undergraduate international scholarship — do not mix them.",
    ielts: "Check programme", minMarks: null, budget: "Check official site",
    deadline: "2027-02-28",
    deadlineNote: "OPEN — Fall 2027 graduate applications opened 1 December 2026 and run until Sunday, 28 February 2027 (last day for the online admission + student-visa applications and all required documents) through QU's online admissions portal (official announcement + Graduate Admissions timeline, re-verified 23 Dec 2026). Original copies of all required documents, including official transcripts, must reach the Admissions Department by 21 April 2027; admission decisions are announced 2 May 2027. Scholarships are limited to designated programmes only, NOT every graduate programme: Master's — MSc in Public Health, Nutrition, Biomedical Sciences, Pharmacy, Computing, Materials Science and Technology; PhD — Health Sciences, Biological and Environmental Sciences, Computer Science, Computer Engineering, Electrical Engineering, Civil Engineering.",
    eligibility: "Final unconditional admission to one of the designated Master's/PhD programmes listed in the announcement, pass the personal interview set by the programme, and full-time study for the Full Scholarship Package (official announcement). International students: Full Scholarship Package only.",
    steps: ["Check your programme is on the designated covered list in the official announcement — other programmes admit students but do not carry these scholarships", "Review admission requirements and documents for your programme on QU's Graduate Scholarships / Graduate Admissions pages", "Apply yourself online for Fall 2027 graduate admission (and student visa, as an international applicant) before 28 Feb 2027 and pay the QR 350 fee inside the portal only", "Upload all required documents by 28 Feb 2027; there is no separate scholarship form — your department nominates admitted students", "Submit original documents incl. official transcripts to the Admissions Department by 21 Apr 2027; decisions 2 May 2027"],
    url: "https://www.qu.edu.qa/en-us/newsroom/newsdetails/33938",
    source: "qu.edu.qa (official announcement + Graduate Admissions)", lastChecked: "23 Dec 2026",
    medicalFields: ["Public Health & Epidemiology", "Nutrition & Dietetics", "Pharmacy (PharmD)", "Biomedical Sciences / Biotechnology"],
    medicalNote: "Official QU Health graduate programmes include Master of Public Health, MSc in Biomedical Science, MSc in Nutrition, MSc in Pharmacy and Doctor of Pharmacy (PharmD). Only programmes on the covered list get the Full Scholarship Package — confirm yours before applying.",
    medicalSourceUrl: "https://www.qu.edu.qa/en-us/Colleges/health/research/graduate-programs",
  },
  {
    id: "hbku",
    title: "Hamad Bin Khalifa University (HBKU) — Graduate Admissions (OPEN, funding varies by programme)", status: "open",
    institution: "HBKU, Education City, Doha", sector: "private", tuitionNote: "Official tuition examples: many master programmes QAR 90,000–144,000 total; PhD programmes QAR 150,000–240,000 total; bachelor engineering QAR 290,250 total (official Tuition Fees page, checked 17 Dec 2026). Funding is NOT fully funded across the board — waiver rates depend on programme type (see funding) and awards are not guaranteed.", recognitionNote: "Private university (Qatar Foundation). Verify HEC equivalence for your exact degree title before paying.",
    country: "Qatar", region: "Gulf", level: "Master / PhD",
    subjects: ["Engineering", "Computer Science", "Health", "Islamic Studies", "Law", "Public Policy", "Economics"],
    scholarship: true,
    funding: "NOT fully funded across the board. Official HBKU Scholarship Guidelines for Graduate Programs (re-verified 23 Dec 2026, https://www.hbku.edu.qa/en/scholarship): tuition waiver rates for HBKU-sponsored graduate students — PhD (STEM and SHAPE/S.J.D.) 100%, STEM MS 75%, SHAPE MS/MA and J.D. 60%, LL.M. 0%, MS Economics 0%, certificate programmes 0%. Stipends go only to selected full-time graduate students serving as RA and/or TA, depending on funds (international rates listed: PhD QAR 9,000/month for 45 months, master's QAR 7,000/month for 21 months; stipend holders work as RA 10 hours/week) — a stipend is NOT guaranteed. Housing is NOT paid by HBKU: students cover housing (QF dormitory or external) from their stipend or personal funds, and meal plans are not separately included. International students are provided one single round-trip airfare during their candidature (inbound at programme start, outbound at graduation). Waivers/stipends depend on available funds, merit or need, and are reviewed annually; no separate scholarship application is needed (considered during admissions). Non-refundable application fee QAR 250 where stated on college admission pages.",
    ielts: "Required", minMarks: null, budget: "Low",
    deadline: "2027-02-01",
    deadlineNote: "OPEN — online graduate admission application opened 1 October 2026; admission application deadline for INTERNATIONAL graduate applicants is 1 February 2027 (official graduate admissions page, re-verified 23 Dec 2026). Separate date: Qatari and resident applicants who wish to apply for funding have a 15 March 2027 deadline — that later date is NOT for international applicants, so do not wait for March.",
    eligibility: "Relevant bachelor's (master's for PhD) with strong record — minimum 3.0 GPA/4.0 on checked college pages; valid IELTS 6.5 or TOEFL 79 on most graduate programmes unless exempt (some Islamic Studies tracks differ). Up to two applications per academic year. Check your college's exact requirements and funding rate before applying.",
    steps: ["Choose college and programme; check its tuition-waiver rate (LL.M. and MS Economics are 0%)", "Check admission requirements (GPA, IELTS/TOEFL, documents) on your college page", "Apply online yourself before 1 Feb 2027 as an international applicant", "Pay the QAR 250 application fee only inside the official portal; scholarships are considered during admissions, no separate form"],
    url: "https://www.hbku.edu.qa/en/graduate-admissions",
    source: "hbku.edu.qa (official graduate admissions + scholarship guidelines)", lastChecked: "23 Dec 2026",
    medicalNote: "Generic 'Health' tag only — check the official HBKU college/programme pages for your exact medical field; do not assume MBBS/BDS or a clinical licence route.",
    fieldTags: ["Data Science", "Electrical Engineering", "Mechanical Engineering", "Chemical Engineering", "Computer Engineering", "Law (LLB)", "International Law", "Business Law", "Public Policy", "Islamic Finance", "Architecture", "Urban Planning"],
    fieldNote: "Verified on the official HBKU Academic Degrees catalogue (Data Science and Engineering MS, Electrical/Mechanical/Chemical/Computer engineering, LLM International Law and International Economic & Business Law, Public Policy MPP, Islamic Finance, Islamic Art/Architecture/Urbanism). Funding is limited/competitive — confirm your exact programme is funded before applying.",
    fieldSourceUrl: "https://catalog.hbku.edu.qa/academic-degrees/",
    fieldChecked: "17 Dec 2026",
  },
  {
    id: "germany-self-funded",
    title: "Germany — Public University Study (self-funded route)",
    institution: "German public universities via DAAD / university portals",
    country: "Germany", region: "Europe", level: "Bachelor / Master",
    subjects: ["Engineering", "Computer Science", "Business", "All subjects"],
    scholarship: false,
    funding: "No scholarship in this route. Tuition and semester fees vary by university/state — verify on the university's own page. Budget for living costs and proof of funds for the visa.",
    ielts: "Check programme", minMarks: null, budget: "Medium",
    deadline: null,
    deadlineNote: "Each university/programme sets its own deadline (winter/summer intake). Check the programme page.",
    eligibility: "Recognised qualification for the level; language proof for the programme language; proof of funds for student visa.",
    steps: ["Shortlist programmes on DAAD/university sites", "Check recognition of your Pakistani qualification", "Apply to the university (or uni-assist if required)", "Arrange proof of funds + health insurance", "Apply for national student visa at German mission"],
    url: "https://www.auswaertiges-amt.de/en/visa-service/215870-215870",
    source: "auswaertiges-amt.de (official)", lastChecked: CHECKED,
    medicalFields: ["Medicine (MBBS / MD)", "Dentistry (BDS / DDS)", "Veterinary Medicine (DVM)", "Nursing & Midwifery", "Physiotherapy & Rehabilitation"],
    medicalNote: "DAAD (official): medicine, dentistry and veterinary medicine in Germany are state-examination programmes, usually NOT Bachelor/Master, and good German is essential — lectures/exams are usually in German and some institutions require C2 German by enrolment. Nursing/physiotherapy routes also normally require strong German (often C1) and state recognition. Check the official DAAD subject pages and each university before planning.",
    medicalSourceUrl: "https://www.daad.de/en/studying-in-germany/universities/subject-groups/medicine-health-sciences/",
  },
  {
    id: "italy-self-funded",
    title: "Italy — Public University Study + Regional (DSU) Grants",
    institution: "Italian public universities / regional right-to-study agencies",
    country: "Italy", region: "Europe", level: "Bachelor / Master",
    subjects: ["Engineering", "Medicine", "Design", "Business", "All subjects"],
    scholarship: true,
    funding: "Tuition depends on family income and course (official Study in Italy). Proof-of-funds figure €10,179.85/year to re-verify on official consulate/Universitaly pages. DSU regional grants are a SEPARATE route from MAECI (which was not open to Pakistan for 2026/27): they are income-based, run by each region/university, and applied for through your university's region — amounts and deadlines are only in each regional call, never a single national figure or date.",
    ielts: "Check programme", minMarks: null, budget: "Low",
    deadline: null,
    deadlineNote: "University pre-enrolment and DSU calls run on yearly cycles with their own windows per university/region — do not assume a DSU call is open today; check your exact university and region pages for the current cycle (re-checked 22 Dec 2026; no single DSU deadline exists to publish here).",
    eligibility: "Recognised qualification; pre-enrolment for visa applicants residing abroad; income documents for DSU.",
    steps: ["Choose university and course (Universitaly list via official portal)", "Complete pre-enrolment procedure", "Apply for study visa at Italian consulate", "After enrolment, apply for regional DSU grant in its window"],
    url: "https://studyinitaly.esteri.it/Static/Procedureiscrizione",
    source: "studyinitaly.esteri.it (official)", lastChecked: "22 Dec 2026",
    medicalFields: ["Medicine (MBBS / MD)", "Dentistry (BDS / DDS)", "Veterinary Medicine (DVM)"],
    medicalNote: "English-taught single-cycle Medicine and Surgery, Dentistry and Dental Prosthodontics, and Veterinary Medicine at Italian public universities use the national IMAT admission test via Universitaly (official), with a separate non-EU places reserve and pre-enrolment. Dates/fees are set each year — check Universitaly IMAT page for the current cycle. Admission is by ranking, never guaranteed.",
    medicalSourceUrl: "https://www.universitaly.it/en/imat",
  },
  {
    id: "portugal-study",
    title: "Portugal — University Study (national visa route)",
    institution: "Portuguese universities / consulate + AIMA",
    country: "Portugal", region: "Europe", level: "Bachelor / Master / PhD",
    subjects: ["Engineering", "Business", "Tourism", "All subjects"],
    scholarship: false,
    funding: "Self-funded unless you win a university/government scholarship. Tuition varies — verify on the university page.",
    ielts: "Check programme", minMarks: null, budget: "Medium",
    deadline: null,
    deadlineNote: "University deadlines vary. Residence visa is valid 4 months/2 entries — then apply to AIMA for residence permit.",
    eligibility: "Admission letter, proof of funds, insurance, criminal-record certificate where required.",
    steps: ["Apply to university and get admission", "Gather national-visa documents (official list)", "Apply at Portuguese consulate/visa centre for your residence country", "After arrival, apply to AIMA within visa validity"],
    url: "https://vistos.mne.gov.pt/en/national-visas/necessary-documentation",
    source: "vistos.mne.gov.pt (official)", lastChecked: CHECKED,
    medicalNote: "No specific medical field verified for this route yet — check the official programme finder/university pages for MBBS/BDS/nursing etc., the teaching language (clinical years usually need Portuguese) and recognition before applying.",
  },
  {
    id: "france-paris-saclay-ai",
    title: "Université Paris-Saclay — Master Artificial Intelligence (M1/M2, English)",
    institution: "Université Paris-Saclay", country: "France", region: "Europe", level: "Master",
    subjects: ["Computer Science", "Artificial Intelligence", "Data Science"],
    scholarship: false,
    funding: "Self-funded university programme (tuition is not the applying fee — confirm the exact non-EU tuition on the official programme page). Scholarship possibility: France Excellence Eiffel only through the French institution's nomination (institution-only, see its own listing); no scholarship is guaranteed.",
    ielts: "Check programme", minMarks: null, budget: "Medium",
    deadline: null,
    deadlineNote: "PAKISTAN: Études en France (EeF) is mandatory for a long-stay student visa. Campus France Pakistan Candidature for September 2027 intake CLOSED 15 December 2026 (fee payment closed 20 December 2026); with a final admission letter, the Pre-Consular EeF file for September–November 2027 intake closes 30 August 2027. The university's own Inception application window is separate — confirm its exact current dates on the official programme page (previous cycle M1 15 Jan–16 Mar, M2 1 Mar–1 Apr; do not treat those as 2027 dates).",
    eligibility: "M1: Bachelor in Computer Science, Statistics or Mathematics (or equivalent) with good mathematics + computer science background; English B2 minimum (proof required; English-medium bachelor may be accepted). M2 direct entry only with M1-level AI equivalent. All mandatory classes taught in English; no French proof required (official programme page, checked 29 Dec 2026).",
    steps: ["Step 1 — Open the official programme page and confirm M1/M2 entry, English B2 proof and documents", "Step 2 — Apply to the university yourself on its official Inception platform https://inception.universite-paris-saclay.fr when its window is open, AND complete Études en France through Campus France Pakistan https://www.pakistan.campusfrance.org/apply-to-french-higher-education-institutions-through-etudes-en-france-candidature-campaign (mandatory from Pakistan; Candidature closed 15 Dec 2026, Pre-Consular with admission letter by 30 Aug 2027 for Sep–Nov 2027 intake)", "Step 3 — Scholarship: ask the university international office about France Excellence Eiffel nomination https://www.campusfrance.org/en/actu/call-for-france-excellence-eiffel-applications-2027 — only the institution can submit, never pay anyone", "Step 4 — Documents/test: transcripts, CV, English B2 certificate or English-medium proof, auto-evaluation form from the programme site", "Step 5 — After admission + EeF clearance, apply for the long-stay student visa on France-Visas https://france-visas.gouv.fr/en"],
    url: "https://ai-master.lisn.upsaclay.fr/admissions/what-is-this-master-program/",
    source: "ai-master.lisn.upsaclay.fr (official Université Paris-Saclay AI Master page, checked 29 Dec 2026) + pakistan.campusfrance.org EeF Candidature page (checked 29 Dec 2026)",
    lastChecked: "29 Dec 2026",
    fieldTags: ["Artificial Intelligence", "Computer Science", "Data Science"],
    fieldNote: "Verified on the official programme page: Master Artificial Intelligence, mandatory classes in English, English B2, M1/M2 entry routes.",
    fieldSourceUrl: "https://ai-master.lisn.upsaclay.fr/admissions/what-is-this-master-program/",
    fieldChecked: "29 Dec 2026",
  },
  {
    id: "france-grenoble-ensimag-ai",
    title: "Grenoble INP – Ensimag (UGA) — Master of Artificial Intelligence (English)",
    institution: "Grenoble INP – Ensimag, Université Grenoble Alpes", country: "France", region: "Europe", level: "Master",
    subjects: ["Computer Science", "Artificial Intelligence", "Data Science"],
    scholarship: false,
    funding: "Self-funded university programme (confirm exact non-EU tuition on the official page; tuition is not the applying fee). France Excellence Eiffel only through institution nomination; no scholarship guaranteed.",
    ielts: "Check programme", minMarks: null, budget: "Medium",
    deadline: null,
    deadlineNote: "PAKISTAN: Études en France mandatory. Campus France Pakistan Candidature closed 15 December 2026; Pre-Consular with final admission letter closes 30 August 2027 for September–November 2027 intake. Grenoble CS/AI tracks also require a second university application (FSA) with your EeF ID — confirm its exact current deadline on the official UGA page.",
    eligibility: "M1: Bachelor (3+ years) in Computer Science, Computer Engineering, Mathematics or Applied Mathematics; M2: first year of master with 60 ECTS in a matching field. Strong mathematics and programming required (official Ensimag page, checked 29 Dec 2026).",
    steps: ["Step 1 — Open the official Ensimag Master AI page and confirm M1/M2 entry requirements", "Step 2 — Apply through Études en France via Campus France Pakistan https://www.pakistan.campusfrance.org/apply-to-french-higher-education-institutions-through-etudes-en-france-candidature-campaign AND the second Grenoble university application (FSA, include your EeF ID) as the official UGA page instructs https://etudier.univ-grenoble-alpes.fr/en/apply-and-register/application/all-procedures/apply-on-the-etudes-en-france-pef-platform/", "Step 3 — Scholarship: France Excellence Eiffel only through the institution https://www.campusfrance.org/en/actu/call-for-france-excellence-eiffel-applications-2027", "Step 4 — Documents/test: degree, transcripts, CV, English proof as the official page lists", "Step 5 — After admission + EeF clearance, long-stay student visa on France-Visas https://france-visas.gouv.fr/en"],
    url: "https://ensimag.grenoble-inp.fr/fr/formation/master-of-artificial-intelligence",
    source: "ensimag.grenoble-inp.fr (official Grenoble INP – Ensimag page, checked 29 Dec 2026) + etudier.univ-grenoble-alpes.fr EeF procedure (checked 29 Dec 2026)",
    lastChecked: "29 Dec 2026",
    fieldTags: ["Artificial Intelligence", "Computer Science", "Data Science"],
    fieldNote: "Verified on the official Ensimag page: Master of Artificial Intelligence, 2 years or M2-only 1 year, Grenoble campus.",
    fieldSourceUrl: "https://ensimag.grenoble-inp.fr/fr/formation/master-of-artificial-intelligence",
    fieldChecked: "29 Dec 2026",
  },
  {
    id: "france-grenoble-mosig-cs",
    title: "Université Grenoble Alpes — MoSIG Master of Science in Informatics (English)",
    institution: "Université Grenoble Alpes (UFR IM²AG + Grenoble INP – Ensimag)", country: "France", region: "Europe", level: "Master",
    subjects: ["Computer Science", "Artificial Intelligence", "Data Science", "Cybersecurity"],
    scholarship: false,
    funding: "Self-funded university programme (confirm exact non-EU tuition officially; tuition is not the applying fee). Eiffel only through institution nomination; no scholarship guaranteed.",
    ielts: "Check programme", minMarks: null, budget: "Medium",
    deadline: null,
    deadlineNote: "PAKISTAN: Études en France mandatory; Candidature closed 15 December 2026, Pre-Consular with admission letter by 30 August 2027 for September–November 2027 intake. MoSIG also requires the second Grenoble FSA application with EeF ID — confirm exact current dates officially.",
    eligibility: "BSc in Computer Engineering or Computer Science, engineering degree or equivalent, from any country; courseware in English; apply for full 2 years or M2 only according to background (official UGA MoSIG page, checked 29 Dec 2026).",
    steps: ["Step 1 — Open the official MoSIG page and confirm tracks (AI/data, distributed computing, cybersecurity) and entry level", "Step 2 — Études en France via Campus France Pakistan https://www.pakistan.campusfrance.org/apply-to-french-higher-education-institutions-through-etudes-en-france-candidature-campaign AND second Grenoble FSA application with EeF ID per official UGA instructions https://etudier.univ-grenoble-alpes.fr/en/apply-and-register/application/all-procedures/apply-on-the-etudes-en-france-pef-platform/", "Step 3 — Scholarship: Eiffel through institution only https://www.campusfrance.org/en/actu/call-for-france-excellence-eiffel-applications-2027", "Step 4 — Documents/test: degree, transcripts, CV, English proof as listed officially", "Step 5 — Visa after admission + EeF clearance: France-Visas https://france-visas.gouv.fr/en"],
    url: "https://master-informatique.univ-grenoble-alpes.fr/academic-program/master-of-science-mosig/master-of-science-mosig-79796.kjsp",
    source: "master-informatique.univ-grenoble-alpes.fr (official UGA MoSIG page, checked 29 Dec 2026)",
    lastChecked: "29 Dec 2026",
    fieldTags: ["Computer Science", "Artificial Intelligence", "Data Science", "Cybersecurity"],
    fieldNote: "Verified on the official UGA page: MoSIG Master of Science in Informatics in English, open to BSc Computer Science/Engineering from any country.",
    fieldSourceUrl: "https://master-informatique.univ-grenoble-alpes.fr/academic-program/master-of-science-mosig/master-of-science-mosig-79796.kjsp",
    fieldChecked: "29 Dec 2026",
  },
  {
    id: "france-grenoble-cybersecurity",
    title: "Université Grenoble Alpes — Master 2 Cybersecurity (English)",
    institution: "Université Grenoble Alpes", country: "France", region: "Europe", level: "Master",
    subjects: ["Cybersecurity", "Computer Science"],
    scholarship: false,
    funding: "Self-funded university programme (confirm exact non-EU tuition officially). Eiffel only through institution nomination; no scholarship guaranteed.",
    ielts: "Check programme", minMarks: null, budget: "Medium",
    deadline: null,
    deadlineNote: "PAKISTAN: Études en France mandatory; Candidature closed 15 December 2026, Pre-Consular with admission letter by 30 August 2027 for September–November 2027 intake. Cybersecurity track also needs the second Grenoble FSA application with EeF ID — confirm exact dates officially. This is an M2 (second-year) programme: you need M1-level mathematics/computer science first.",
    eligibility: "Second-year programme (semesters 9–10) following M1 in mathematics or computer science or equivalent; mandatory semester-9 courses in English; semester 10 research internship (official UGA page, checked 29 Dec 2026).",
    steps: ["Step 1 — Open the official UGA Cybersecurity page and confirm M1-equivalent entry", "Step 2 — Études en France via Campus France Pakistan https://www.pakistan.campusfrance.org/apply-to-french-higher-education-institutions-through-etudes-en-france-candidature-campaign AND Grenoble FSA second application with EeF ID https://etudier.univ-grenoble-alpes.fr/en/apply-and-register/application/all-procedures/apply-on-the-etudes-en-france-pef-platform/", "Step 3 — Scholarship: Eiffel through institution only https://www.campusfrance.org/en/actu/call-for-france-excellence-eiffel-applications-2027", "Step 4 — Documents/test: M1 transcripts, CV, English proof as listed officially", "Step 5 — Visa after admission + EeF clearance: France-Visas https://france-visas.gouv.fr/en"],
    url: "https://master-informatique.univ-grenoble-alpes.fr/academic-program/cybersecurity/cybersecurity-79397.kjsp",
    source: "master-informatique.univ-grenoble-alpes.fr (official UGA Cybersecurity page, checked 29 Dec 2026)",
    lastChecked: "29 Dec 2026",
    fieldTags: ["Cybersecurity", "Computer Science"],
    fieldNote: "Verified on the official UGA page: M2 Cybersecurity, courses in English, after M1 mathematics/computer science.",
    fieldSourceUrl: "https://master-informatique.univ-grenoble-alpes.fr/academic-program/cybersecurity/cybersecurity-79397.kjsp",
    fieldChecked: "29 Dec 2026",
  },
  {
    id: "france-sorbonne-cs-digit",
    title: "Sorbonne Université — Master of Computer Science, DIGIT International track (English)",
    institution: "Sorbonne Université", country: "France", region: "Europe", level: "Master",
    subjects: ["Computer Science", "Cybersecurity", "Data Science"],
    scholarship: false,
    funding: "Self-funded university programme (confirm exact non-EU differentiated tuition and any exemption criteria on the official Sorbonne page; tuition is not the applying fee). Eiffel only through institution nomination.",
    ielts: "Check programme", minMarks: null, budget: "Medium",
    deadline: null,
    deadlineNote: "PAKISTAN: Études en France mandatory for the long-stay student visa; Candidature closed 15 December 2026, Pre-Consular with admission letter by 30 August 2027 for September–November 2027 intake. Sorbonne M1 application also goes through the national master portal in spring — confirm exact current dates on the official Sorbonne page.",
    eligibility: "Bachelor in Computer Science or equivalent; DIGIT track lets non-French-speaking international students build a curriculum from English-taught courses (networks, security, vision, bioinformatics themes); English B2 minimum, C1 recommended for English courses (official Sorbonne page, checked 29 Dec 2026).",
    steps: ["Step 1 — Open the official Sorbonne Master of Computer Science page and confirm DIGIT English courses + entry level", "Step 2 — Études en France via Campus France Pakistan https://www.pakistan.campusfrance.org/apply-to-french-higher-education-institutions-through-etudes-en-france-candidature-campaign plus the Sorbonne/national master application exactly as the official page instructs for your year (M1/M2)", "Step 3 — Scholarship: Eiffel through institution only https://www.campusfrance.org/en/actu/call-for-france-excellence-eiffel-applications-2027", "Step 4 — Documents/test: degree, transcripts, English B2/C1 proof as listed officially", "Step 5 — Visa after admission + EeF clearance: France-Visas https://france-visas.gouv.fr/en"],
    url: "https://sciences.sorbonne-universite.fr/en/study/degree-seeking/masters/master-computer-science",
    source: "sciences.sorbonne-universite.fr (official Sorbonne Master of Computer Science page, checked 29 Dec 2026)",
    lastChecked: "29 Dec 2026",
    fieldTags: ["Computer Science", "Cybersecurity", "Data Science"],
    fieldNote: "Verified on the official Sorbonne page: Master of Computer Science with DIGIT international English track.",
    fieldSourceUrl: "https://sciences.sorbonne-universite.fr/en/study/degree-seeking/masters/master-computer-science",
    fieldChecked: "29 Dec 2026",
  },
  {
    id: "france-ip-paris-data-ai",
    title: "Institut Polytechnique de Paris — Master's in Data and Artificial Intelligence (DataAI, English)",
    institution: "Institut Polytechnique de Paris", country: "France", region: "Europe", level: "Master",
    subjects: ["Data Science", "Artificial Intelligence", "Computer Science"],
    scholarship: false,
    funding: "Self-funded university programme (official 2026-27 non-EU tuition for international master tracks is in the IP Paris fees document — confirm your exact track amount there; tuition is not the applying fee). Eiffel/school aid only through the institution; no scholarship guaranteed.",
    ielts: "Check programme", minMarks: null, budget: "Medium",
    deadline: null,
    deadlineNote: "University application (official IP Paris 2027 admissions guide, checked 29 Dec 2026): Master's sessions 28 Oct 2026–14 Jan 2027, 15 Jan–31 Mar 2027, 1 Apr–31 May 2027 via IP Paris platform or MonMaster depending on profile. PAKISTAN: Études en France is still mandatory for the visa — Candidature closed 15 Dec 2026; with final admission, Pre-Consular EeF by 30 Aug 2027 for Sep–Nov 2027 intake. Do not miss either side.",
    eligibility: "M1: Bachelor in Computer Science (France or abroad). M2: first year of Master's in Computer Science or equivalent. Two-year research-oriented programme preparing for PhD (official IP Paris page, checked 29 Dec 2026).",
    steps: ["Step 1 — Open the official IP Paris DataAI page and confirm M1/M2 entry + documents", "Step 2 — Apply to the university yourself online via the IP Paris platform / MonMaster as the official 2027 admissions guide instructs https://www.ip-paris.fr/en/news/masters-and-phd-tracks-your-guide-2027-admissions AND complete Études en France via Campus France Pakistan https://www.pakistan.campusfrance.org/apply-to-french-higher-education-institutions-through-etudes-en-france-candidature-campaign (mandatory from Pakistan for the visa)", "Step 3 — Scholarship: Eiffel/school aid through institution only https://www.campusfrance.org/en/actu/call-for-france-excellence-eiffel-applications-2027", "Step 4 — Documents/test: degree, transcripts, CV, English proof as the official page lists", "Step 5 — Visa after admission + EeF clearance: France-Visas https://france-visas.gouv.fr/en"],
    url: "https://www.ip-paris.fr/en/education/graduate-programs/masters-science/computer-science-program/masters-data-and-artificial-intelligence",
    source: "ip-paris.fr (official DataAI programme page + 2027 admissions guide, checked 29 Dec 2026)",
    lastChecked: "29 Dec 2026",
    fieldTags: ["Data Science", "Artificial Intelligence", "Computer Science"],
    fieldNote: "Verified on the official IP Paris page: two-year Master's in Data and Artificial Intelligence, M1/M2 entry.",
    fieldSourceUrl: "https://www.ip-paris.fr/en/education/graduate-programs/masters-science/computer-science-program/masters-data-and-artificial-intelligence",
    fieldChecked: "29 Dec 2026",
  },
  {
    id: "france-cote-azur-cs",
    title: "Université Côte d'Azur — Master Computer Science (AI / Data / Cybersecurity tracks, English possible)",
    institution: "Université Côte d'Azur", country: "France", region: "Europe", level: "Master",
    subjects: ["Computer Science", "Artificial Intelligence", "Data Science", "Cybersecurity"],
    scholarship: false,
    funding: "Self-funded university programme (confirm exact non-EU tuition officially; tuition is not the applying fee). Eiffel only through institution nomination.",
    ielts: "Check programme", minMarks: null, budget: "Medium",
    deadline: null,
    deadlineNote: "PAKISTAN: Études en France mandatory; the official UniCA page states the EeF procedure from 1 October 2026 with embassy-set deadline — Campus France Pakistan Candidature closed 15 December 2026, Pre-Consular with admission letter by 30 August 2027 for September–November 2027 intake. Confirm your exact track deadline on the official UniCA page.",
    eligibility: "Selective admission; Bachelor-level computer science background; specialisations include Artificial Intelligence, Data Science, Cyber Security, Software Systems; 100% English programme possible by module choice (official UniCA page, checked 29 Dec 2026).",
    steps: ["Step 1 — Open the official UniCA Master Computer Science page and choose your track (AI/Data/Cybersecurity/Software)", "Step 2 — Études en France via Campus France Pakistan https://www.pakistan.campusfrance.org/apply-to-french-higher-education-institutions-through-etudes-en-france-candidature-campaign exactly as the UniCA admission section instructs for EeF-country residents", "Step 3 — Scholarship: Eiffel through institution only https://www.campusfrance.org/en/actu/call-for-france-excellence-eiffel-applications-2027", "Step 4 — Documents/test: degree, transcripts, CV, English proof as listed officially", "Step 5 — Visa after admission + EeF clearance: France-Visas https://france-visas.gouv.fr/en"],
    url: "https://univ-cotedazur.fr/formation/offre-de-formation/master-informatique",
    source: "univ-cotedazur.fr (official Master Computer Science page, checked 29 Dec 2026)",
    lastChecked: "29 Dec 2026",
    fieldTags: ["Computer Science", "Artificial Intelligence", "Data Science", "Cybersecurity"],
    fieldNote: "Verified on the official UniCA page: Master Computer Science with AI, Data Science and Cyber Security specialisations, English programme possible.",
    fieldSourceUrl: "https://univ-cotedazur.fr/formation/offre-de-formation/master-informatique",
    fieldChecked: "29 Dec 2026",
  },
  {
    id: "france-study",
    title: "France — Études en France + University Study route (Pakistan: EeF mandatory)",
    institution: "Campus France Pakistan (Études en France) + French universities / France-Visas",
    country: "France", region: "Europe", level: "Bachelor / Master",
    subjects: ["Engineering", "Business", "Arts", "All subjects"],
    scholarship: false,
    funding: "Self-funded route; France Excellence Eiffel scholarship only through French institution nomination (see its listing). Beware fraudulent sites claiming to help obtain French visas (France-Visas warning).",
    ielts: "Check programme", minMarks: null, budget: "Medium",
    deadline: null,
    deadlineNote: "PAKISTAN: Études en France (EeF) is mandatory before the long-stay student visa. Campus France Pakistan Candidature for Sep 2027 intake closed 15 Dec 2026 (fee payment 20 Dec 2026); Pre-Consular with final admission letter: 30 Dec 2026 for Jan–Mar 2027 intake, 30 Aug 2027 for Sep–Nov 2027 intake. EeF fee PKR 30,000 non-refundable, paid only after Campus France Pakistan payment request. University deadlines are separate — check each programme above.",
    eligibility: "Pakistani nationals / residents in Pakistan applying for a programme longer than 3 months must complete Études en France through Campus France Pakistan (country of residence), then France-Visas long-stay student visa (VLS-TS). Admission, funds, accommodation and insurance per official checklists.",
    steps: ["Step 1 — Choose real universities/programmes above or in the official Campus France catalogue https://www.campusfrance.org/en/finding-a-university-programme-France", "Step 2 — Apply through Études en France via Campus France Pakistan https://www.pakistan.campusfrance.org/apply-to-french-higher-education-institutions-through-etudes-en-france-candidature-campaign and directly to the university where its official page requires a second application", "Step 3 — Scholarship: Eiffel only through institution nomination https://www.campusfrance.org/en/actu/call-for-france-excellence-eiffel-applications-2027", "Step 4 — Documents: passport valid 18 months after intake, photo, SSC/HSSC preferably IBCC-attested, degree/transcript preferably HEC-attested, CV, English proof (official Campus France Pakistan list)", "Step 5 — After admission + EeF clearance, France-Visas long-stay student visa https://france-visas.gouv.fr/en then TLScontact appointment as instructed officially"],
    url: "https://www.campusfrance.org/en/finding-a-university-programme-France",
    source: "pakistan.campusfrance.org EeF Candidature + long-stay student visa pages (official, checked 29 Dec 2026) + france-visas.gouv.fr", lastChecked: "29 Dec 2026",
    medicalNote: "No specific medical field verified for this route yet — check official university/France-Visas pages for your exact field, French-language clinical requirements and recognition before applying.",
  },
  {
    id: "netherlands-study",
    title: "Netherlands — University Study (sponsor/MVV route)",
    institution: "Dutch universities (recognised sponsors)",
    country: "Netherlands", region: "Europe", level: "Bachelor / Master",
    subjects: ["Engineering", "Business", "Agriculture", "All subjects"],
    scholarship: false,
    funding: "Self-funded route; tuition varies by programme — verify on university page. University usually acts as sponsor for MVV/residence permit.",
    ielts: "Required", minMarks: null, budget: "Medium",
    deadline: null,
    deadlineNote: "University deadlines vary; sponsor submits MVV application after admission.",
    eligibility: "Admission to recognised sponsor institution, funds, English proof.",
    steps: ["Apply to university", "Accept offer and pay as instructed by university only", "University files MVV/residence application", "Collect MVV and travel, then register locally"],
    url: "https://www.netherlandsworldwide.nl/visa-the-netherlands/step-by-step-schengen-visa",
    source: "netherlandsworldwide.nl (official)", lastChecked: CHECKED,
    medicalNote: "No specific medical field verified for this route yet — check the official university programme pages for your exact field, Dutch-language clinical requirements and recognition before applying.",
  },
  {
    id: "nl-scholarship-netherlands", status: "open",
    title: "Netherlands NL Scholarship 2027/28 — €5,000 first year only (OPEN, per-university deadlines)",
    institution: "Dutch Ministry of Education, Culture and Science + participating Dutch institutions (Study in NL / Nuffic)",
    country: "Netherlands", region: "Europe", level: "Bachelor / Master",
    subjects: ["All subjects"],
    scholarship: true,
    funding: "PARTIAL, one-time help — NOT full tuition and NOT fully funded: €5,000 received in the first year of studies only (official Study in NL page, checked 22 Dec 2026). You still pay the rest of tuition and all living costs yourself, so budget for the full Dutch tuition of your programme before applying. Financed by the Dutch Ministry of Education, Culture and Science together with participating research universities and universities of applied sciences.",
    ielts: "Check programme", minMarks: null, budget: "Check official site",
    deadline: null,
    deadlineNote: "OPEN for 2027/28 (official Study in NL: 'The application period for the 2027-2028 academic year is currently open', checked 22 Dec 2026) — but there is NO single central deadline and no central application form. You apply through a participating institution, and each institution sets its own closing date and fields of study for 2027/28 — check YOUR chosen institution's own website for its exact deadline; do not use another university's date or an aggregator date. The participating list changes every year (2027/28 research universities on the official page include Eindhoven TU, Maastricht, Radboud, Groningen, Twente, Utrecht, VU Amsterdam and Wageningen, plus many universities of applied sciences).",
    eligibility: "Non-EEA nationality (Pakistan qualifies on nationality), applying for a full-time Bachelor's or Master's at a participating Dutch institution, meeting that institution's specific requirements, and you must not already hold a degree from an institution in the Netherlands (official criteria).",
    steps: ["Pick a participating institution for 2027/28 from the official Study in NL list", "Open that institution's own NL Scholarship page for its fields, requirements and exact closing date", "Apply for the full-time Bachelor's/Master's programme as that institution instructs", "Apply for the NL Scholarship exactly where/how that institution says — there is no central form", "Budget the remaining tuition + living costs yourself; €5,000 is first-year help only"],
    url: "https://www.studyinnl.org/finances/nl-scholarship",
    source: "studyinnl.org (official Study in NL)", lastChecked: "22 Dec 2026",
    medicalNote: "Generic 'All subjects' is NOT proof that medicine, dentistry or any clinical programme is covered — fields of study for 2027/28 are set per institution. Check your exact programme on the participating institution's official page, including Dutch-language clinical requirements and recognition.",
  },
  {
    id: "ernst-mach-fachhochschule-austria", status: "open",
    title: "Austria Ernst Mach Grant — Fachhochschule study stay 2027/28 (OPEN to 1 Feb 2027, not a full degree)",
    institution: "OeAD (Austrian Agency for Education and Internationalisation)",
    country: "Austria", region: "Europe", level: "Bachelor / Master",
    subjects: ["All subjects"],
    scholarship: true,
    funding: "Short study/research stay grant at an Austrian University of Applied Sciences (Fachhochschule), 4–10 months, no extension — this is NOT a full Bachelor's/Master's degree scholarship and does not finance a complete degree in Austria (official OeAD FAQ). This is a supplementary grant: OeAD's official FAQ warns the scholarship rate might not cover all expenses, actual living costs in Austria are higher than the grant itself, and own funds are required (health insurance, accommodation, travel and residence-permit proof of funds on top). The monthly rate is published in the official grants.at call for this track — check it there before budgeting. No amount is claimed here because it was not stated on the official OeAD overview/FAQ pages re-checked 23 Dec 2026; do not budget on a figure from a non-official guide.",
    ielts: "Check programme", minMarks: null, budget: "Free to apply",
    deadline: "2027-02-01",
    deadlineNote: "OPEN — deadline 1 February 2027, 23:59 CET for stays in academic year 2027/28 (official OeAD overview + FAQ, re-checked 23 Dec 2026); results expected by email in July 2027; documents after the deadline are not accepted. This Fachhochschule track is separate from the Worldwide track, which already CLOSED on 1 December 2026 — do not mix the two deadlines.",
    eligibility: "Undergraduate/graduate students from non-European universities (Pakistan qualifies on country) pursuing a Bachelor's or Master's; Bachelor's students must have completed at least 4 semesters; age limit 35; you must first be accepted as an exchange scholar or free mover by an Austrian University of Applied Sciences (confirmation enclosed) — regular Austrian universities are not eligible hosts, and regular students already enrolled in Austria are not eligible. Your home university must confirm in writing that at least 16 ECTS taken in Austria will be recognised (official OeAD FAQ, re-checked 23 Dec 2026).",
    steps: ["Confirm you are a Bachelor's (4+ semesters done) or Master's student at a non-European university and under 35", "Get accepted as an exchange/visiting scholar by an Austrian University of Applied Sciences (Fachhochschule)", "Open the official OeAD/grants.at call for this exact track and check the monthly rate and documents", "Apply online yourself before 1 Feb 2027, 23:59 CET", "Plan own funds on top of the grant — OeAD says it may not cover all costs"],
    url: "https://oead.at/en/study-research-teaching/overview-grants-and-scholarships/ernst-mach-grant#c16454",
    source: "oead.at (official OeAD Ernst Mach page)", lastChecked: "23 Dec 2026",
    medicalNote: "Exchange/visiting stay only at a University of Applied Sciences — not an MBBS/BDS or clinical licence route. Check your exact field and host acceptance on official OeAD/Fachhochschule pages.",
  },
  {
    id: "ernst-mach-worldwide-austria", status: "closed",
    title: "Austria Ernst Mach Grant — Worldwide research stay 2027/28 (CLOSED 1 Dec 2026)",
    institution: "OeAD (Austrian Agency for Education and Internationalisation)",
    country: "Austria", region: "Europe", level: "Master / PhD",
    subjects: ["All subjects"],
    scholarship: true,
    funding: "Short research-stay grant (1–9 months, no extension) for young researchers from all disciplines and all countries except Austria — NOT a full degree scholarship and not for financing a complete PhD/Master's in Austria (official OeAD FAQ). Supplementary grant: OeAD warns the rate may not cover all expenses and own funds are required. Monthly rate is in the official grants.at call; no amount claimed here — none was stated on the official OeAD overview pages re-checked 23 Dec 2026.",
    ielts: "Check programme", minMarks: null, budget: "Free to apply",
    deadline: "2026-12-01",
    deadlineNote: "CLOSED — the deadline was brought forward this year to 1 December 2026, 23:59 CET for 2027/28 stays (official OeAD overview re-checked 23 Dec 2026: worldwide applications run September to 1 December). WARNING: older guides that still say 1 February 2027 for the Worldwide track are WRONG — 1 Feb 2027 is the Fachhochschule and Follow-Up tracks only. Do not pay anyone promising a late Worldwide application; prepare for the next cycle and watch oead.at/grants.at for its dates.",
    eligibility: "PhD students, postgraduates, post-docs and researchers at universities outside Austria, all fields, age limit 35; a confirmation of academic supervision from an Austrian professor is required; regular students already enrolled at an Austrian university are not eligible (official OeAD).",
    steps: ["Do not apply now — this track closed 1 Dec 2026", "For the next cycle, find an Austrian professor/institute and get supervision confirmation early", "Watch the official OeAD/grants.at call for the next deadline — do not trust old-guide dates", "Apply online yourself in that window; plan own funds on top of the grant"],
    url: "https://oead.at/en/study-research-teaching/overview-grants-and-scholarships/ernst-mach-grant#c16454",
    source: "oead.at (official OeAD Ernst Mach page)", lastChecked: "23 Dec 2026",
    medicalNote: "Visiting research stay only — not an MBBS/BDS, clinical training or licence route, and not a full degree.",
  },
  {
    id: "ernst-mach-follow-up-austria", status: "open",
    title: "Austria Ernst Mach Follow-Up Grant 2027/28 — former OeAD holders only (OPEN to 1 Feb 2027)",
    institution: "OeAD (Austrian Agency for Education and Internationalisation)",
    country: "Austria", region: "Europe", level: "PhD",
    subjects: ["All subjects"],
    scholarship: true,
    funding: "Short follow-up research stay (1–3 months) for former OeAD scholarship holders only — not a degree scholarship and not open to first-time applicants. Monthly rate is in the official grants.at call for this track; check it there. No amount claimed here — none was stated on the official OeAD overview pages re-checked 23 Dec 2026.",
    ielts: "Check programme", minMarks: null, budget: "Free to apply",
    deadline: "2027-02-01",
    deadlineNote: "OPEN to 1 February 2027 for 2027/28 (official OeAD overview re-checked 23 Dec 2026: applications September to 1 February) — but ONLY for people who already received an OeAD-administered grant in the past. If you have never held an OeAD scholarship, this track is not for you; look at the Fachhochschule track (students) or the next Worldwide cycle (researchers) instead.",
    eligibility: "Postdoctoral researchers and lecturers from non-European developing countries, employed at a higher-education institution/university, who previously received an OeAD grant; at least 3 years must have passed since the last OeAD-funded research stay in Austria at the start of the grant; age limit 45 (official OeAD).",
    steps: ["Confirm you previously held an OeAD-administered grant and 3+ years have passed since that stay", "Confirm postdoc/lecturer employment at a university in a non-European developing country", "Open the official OeAD/grants.at call for the Follow-Up track and check rate/documents", "Apply online yourself before 1 Feb 2027"],
    url: "https://oead.at/en/study-research-teaching/overview-grants-and-scholarships/ernst-mach-grant#c16454",
    source: "oead.at (official OeAD Ernst Mach page)", lastChecked: "23 Dec 2026",
    medicalNote: "Former-OeAD-holder research stay only — not a clinical degree or licence route.",
  },
  {
    id: "ernst-mach-asea-uninet-not-open", status: "not-open-pakistan",
    title: "Austria Ernst Mach ASEA-UNINET — NOT open to Pakistan (warning only)",
    institution: "OeAD (Austrian Agency for Education and Internationalisation)",
    country: "Austria", region: "Europe", level: "Bachelor / Master / PhD",
    subjects: ["All subjects"],
    scholarship: false,
    funding: "WARNING — do not apply or pay anyone for ASEA-UNINET as a Pakistani applicant: it is open only to Indonesia, Malaysia, the Philippines, Thailand and Vietnam (official OeAD, checked 22 Dec 2026). It is also the only Ernst Mach track with a full PhD option (up to 36 months) — that does not make it available to Pakistan. Pakistani applicants should look at the Fachhochschule track, the Follow-Up track (former holders only), or the next Worldwide cycle instead.",
    ielts: "Check programme", minMarks: null, budget: "Free to apply",
    deadline: "2027-03-01",
    deadlineNote: "Eligible-country deadline 1 March 2027 (official OeAD) — shown only so you can recognise the listing; Pakistan is not an eligible country for this track, so there is nothing for a Pakistani citizen to apply for here.",
    eligibility: "Only undergraduates, graduates, postgraduates and postdocs from Indonesia, Malaysia, Philippines, Thailand or Vietnam (official OeAD). Pakistan is not included.",
    steps: ["Do NOT apply or pay anyone for ASEA-UNINET as a Pakistani citizen", "Use the Fachhochschule / Follow-Up / next Worldwide listings instead, if you fit those tracks"],
    url: "https://oead.at/en/study-research-teaching/overview-grants-and-scholarships/ernst-mach-grant#c16454",
    source: "oead.at (official OeAD Ernst Mach page)", lastChecked: "23 Dec 2026",
    medicalNote: "Not open to Pakistan in any field, including medical fields.",
  },
  {
    id: "uae-study",
    title: "UAE — University Study (student residence route)",
    institution: "UAE universities (sponsor for student residence)",
    country: "United Arab Emirates", region: "Gulf", level: "Bachelor / Master",
    subjects: ["Business", "Engineering", "Computer Science", "Health"],
    scholarship: false,
    funding: "Self-funded; some universities offer merit discounts — verify only on the university's official page. Passport must be valid at least 6 months.",
    ielts: "Check programme", minMarks: null, budget: "Medium",
    deadline: null,
    deadlineNote: "Intakes vary by university. Student residence is arranged through the university/sponsor channels (ICP/GDRFA).",
    eligibility: "Admission letter, attested certificates, funds, medical fitness where required.",
    steps: ["Apply directly on university website", "Get admission and pay fees to university account only", "University sponsors student entry permit/residence", "Complete medical and Emirates ID after arrival"],
    url: "https://u.ae/en/information-and-services/visa-and-emirates-id/Apply-and-track-visa/where-to-apply-for-entry-permits-or-visas",
    source: "u.ae (official)", lastChecked: CHECKED,
    medicalNote: "Generic 'Health' tag only — check each UAE university's official programme page for your exact field (medicine, dentistry, nursing, pharmacy, allied health), accreditation and whether the degree leads to a practice licence.",
  },

  {
    id: "csc-china-hec", title: "Chinese Government Scholarship 2027–28 (via HEC) — OPEN",
    institution: "China Scholarship Council via HEC Pakistan", country: "China", region: "Asia", level: "Bachelor / Master / PhD",
    subjects: ["All subjects"], scholarship: true, status: "open",
    funding: "Fully funded: tuition, dormitory or housing subsidy, monthly stipend, health insurance. Travel is your own cost. 61 seats for Pakistan (25 Bachelors, 21 Masters, 15 PhD). No application fee; only USAT/HAT test fee.",
    ielts: "Sometimes", minMarks: null, budget: "Free to apply",
    deadline: "2027-01-05",
    deadlineTimeLabel: "4:00 PM Pakistan time (16:00 PKT)",
    deadlineNote: "OPEN NOW — Type A (HEC route): HEC portal deadline Tuesday 5 January 2027, 4:00 PM Pakistan time; WARNING — only SUBMITTED applications are considered, SAVED ones are NOT. Official HEC announcement checked 29 Dec 2026; 61 seats: 25 Bachelors, 21 Masters, 15 PhD. Submit on BOTH portals — scholarship.hec.gov.pk AND campuschina.org (Type A, Agency Number 5861). WARNING — ONLY applications marked SUBMITTED on the HEC portal will be considered; an application left as SAVED will NOT be considered, and one portal alone is not complete. Note: CSC 2027-28 may also appear in HEC inactive/archive lists, but the official announcement deadline above has not passed — do not treat it as closed; log in to the HEC portal yourself and confirm your own application shows SUBMITTED before the deadline. SEPARATE Type B (university) route: each Chinese university sets its own deadline — there is no single Type B date; see the separate Type B listing below and check your chosen university official page.",
    warning: "WARNING: only SUBMITTED applications on the HEC portal are considered \u2014 SAVED applications are NOT considered. Submit on BOTH portals (scholarship.hec.gov.pk AND campuschina.org, Type A, Agency Number 5861) and confirm your HEC application shows SUBMITTED before Tuesday 5 January 2027, 4:00 PM Pakistan time.",
    eligibility: "Pakistani/AJ&K national; dual nationality holders are NOT eligible (official HEC eligibility page, re-verified 24 Dec 2026). An incomplete degree on the closing date makes you ineligible. Bachelor: Intermediate/A-level (12 years), under 25. Master: 16-year Bachelor, under 35. PhD: MS/MPhil, under 40. USAT (Bachelor) or HAT (Master/PhD) score at least 50/100 is mandatory — without it your application will not be considered. Valid scores for this call: USAT obtained 6 January-25 October 2026; HAT obtained 6 January 2025-25 October 2026; or the USAT/HAT test tentatively scheduled 13 December 2026. Bachelor applicants also need a valid CSCA score. Passport valid to 1 Mar 2028.",
    steps: ["Apply on HEC scholarship portal scholarship.hec.gov.pk and SUBMIT (not just save) — saved applications are not considered", "Apply on CSC portal campuschina.org — Type A, Agency Number 5861", "Upload clear documents and your valid USAT/HAT score; study plan/research proposal", "Before 5 Jan 2027 4:00 PM Pakistan time, log in again and confirm the HEC portal shows your application as SUBMITTED"],
    url: "https://www.hec.gov.pk/english/HECAnnouncements/Pages/cgs.aspx", source: "hec.gov.pk (official announcement checked 29 Dec 2026: https://www.hec.gov.pk/english/HECAnnouncements/Pages/cgs.aspx + eligibility page)", lastChecked: "29 Dec 2026",
  },
  {
    id: "csc-china-type-b", title: "Chinese Government Scholarship Type B (University Route) — deadline set by each university",
    institution: "China Scholarship Council via designated Chinese universities", country: "China", region: "Asia", level: "Master / PhD (levels vary by university)",
    subjects: ["All subjects"], scholarship: true,
    funding: "Separate from the HEC Type A route above: you apply to ONE designated Chinese university, which recommends candidates to CSC. Coverage and any university application fee are set in that university\u2019s official call — check it before paying anything, and pay only through the university\u2019s own official system. No stipend figure is shown here because no single official Type B amount was verified for all universities.",
    ielts: "Check programme", minMarks: null, budget: "Check official site",
    deadline: null,
    deadlineNote: "NO SINGLE DEADLINE — each university sets its own Type B application window and agency number, so this listing deliberately shows no invented date (checked 22 Dec 2026). HEC does not nominate Type B applicants; the 5 Jan 2027 HEC deadline and Agency Number 5861 belong to Type A only. Find your chosen university\u2019s official international-admissions / CSC page, note ITS deadline and agency number, and apply there plus on the CSC portal as that university instructs.",
    eligibility: "Set by the chosen university and CSC for its programme (degree, age, language and document rules vary). Category B applicants can choose only one university. Confirm every requirement on that university\u2019s official page — do not rely on agent lists.",
    steps: ["Choose one designated Chinese university and open its official CSC / international admissions page", "Note that university\u2019s own deadline and Type B agency number", "Apply in the university\u2019s system and on campuschina.org exactly as the university instructs", "Keep both submission confirmations; HEC cannot help with Type B"],
    url: "https://www.campuschina.org/", source: "campuschina.org (official CSC portal, as linked by HEC) — per-university deadlines on each university official page", lastChecked: "22 Dec 2026",
  },
  {
    id: "brunei-bdgs", title: "Brunei Darussalam Government Scholarship (BDGS) — CLOSED: 2026/2027 cycle closed 15 Feb 2026, next cycle not announced yet",
    institution: "Ministry of Foreign Affairs, Brunei Darussalam", country: "Brunei", region: "Asia", level: "Diploma / Bachelor / Master",
    subjects: ["All subjects"], scholarship: true, status: "closed",
    funding: "CLOSED — do not apply now. The official MFA Brunei BDGS page (re-checked 24 Dec 2026) still shows the 2026/2027 academic session only, with closing date 15 February 2026 — that cycle is closed, and no 2027/2028 announcement was found on the official page. Previous-cycle terms stated on that official page (for preparation only, next cycle may differ): tuition-fee exemption including acceptance/examination/registration/orientation fees, economy air ticket to Brunei and back on completion, monthly personal allowance BND 500, monthly meals allowance BND 150, annual book allowance BND 600, residential-college accommodation, baggage allowance (BND 250 ASEAN / BND 500 outside ASEAN) and comprehensive insurance. Institutions named for 2026/2027: Universiti Brunei Darussalam (UBD), Universiti Islam Sultan Sharif Ali (UNISSA), Universiti Teknologi Brunei (UTB), Kolej Universiti Perguruan Ugama Seri Begawan (KUPU SB) and Politeknik Brunei (PB). Do not trust dates or figures quoted by aggregator/agent sites for a new cycle — only a new announcement on the official MFA page counts.",
    ielts: "Check programme", minMarks: null, budget: "Check official site",
    deadline: "2026-02-15",
    deadlineNote: "CLOSED — the 2026/2027 cycle closed on 15 February 2026 (official MFA Brunei BDGS page, re-checked 24 Dec 2026). The next cycle (2027/2028) has NOT been announced on the official page yet, so there is no opening or closing date to plan around and no application to submit. Check the official MFA page linked here for a new announcement; anyone claiming BDGS is open now, or selling a place/form, is not telling the truth.",
    warning: "CLOSED — Brunei BDGS 2026/2027 closed 15 Feb 2026 and the next cycle is not announced on the official MFA page yet (checked 24 Dec 2026). Do not apply and do not pay anyone who says it is open.",
    eligibility: "Previous-cycle (2026/2027) official rules, for preparation only: Diploma/Undergraduate applicants must not exceed age 25 and Postgraduate Master's applicants age 35 on 1 July of the year the course starts; English proficiency Credit 6 at GCE O Level, Grade C in IGCSE English (second language), IELTS 6.0 or TOEFL minimum 550; intended primarily for international students studying in Brunei for the first time — Bruneians, Brunei Permanent Residents and students who have studied at Brunei tertiary institutions are NOT eligible. Confirm every rule again in the next official announcement before spending money on tests or documents.",
    steps: ["Do NOT apply now — the 2026/2027 cycle closed 15 Feb 2026", "Watch the official MFA Brunei BDGS page linked here for the next-cycle announcement", "Prepare certified copies + certified English translations of academic documents, birth certificate and passport meanwhile", "When a new cycle is officially announced, apply yourself only through the official route stated there — never pay an agent"],
    url: "https://www.mfa.gov.bn/pages/ONLINE-BDGS.aspx", source: "mfa.gov.bn (official MFA Brunei BDGS page — 2026/2027 session, closing date 15 February 2026)", lastChecked: "24 Dec 2026",  },
  {
    id: "eiffel-france", title: "France Excellence Eiffel Scholarship 2027 — OPEN (French institution nominates you; 6 Jan 2027 is NOT your deadline)",
    institution: "Campus France / French Ministry for Europe and Foreign Affairs", country: "France", region: "Europe", level: "Master / PhD",
    subjects: ["Biology and Health", "Ecological Transition", "Mathematics and Digital", "Engineering Sciences", "History, French Language and Civilization", "Law and Political Science", "Economics and Management"], scholarship: true, status: "open",
    funding: "Monthly allowance €1,200 (Master) or €2,000 (PhD), from January 2026, plus services such as international/national transport, insurance, housing search and cultural activities (official Campus France student page). Tuition fees are NOT covered. You cannot apply yourself — only a French higher education institution can submit your application.",
    ielts: "Check programme", minMarks: null, budget: "Low",
    deadline: "2027-01-06",
    deadlineChipLabel: "Institution-only date 6 Jan 2027 — your deadline is earlier",
    closingSoonInclude: true,
    closingSoonWarning: "Institution-only date — students cannot apply directly to Campus France. A French university must nominate you, and its internal deadline is earlier (often already passed in November/December). Only continue if your university is already processing your file. One Campus France line says 8 Jan — treat 6 Jan as the safe date and confirm on the official page.",
    warning: "6 JANUARY 2027 IS NOT YOUR DEADLINE. That date is only for French higher education institutions to send applications to Campus France — the call is exclusively for French institutions and a student cannot apply directly. Your real deadline is your chosen French institution's own internal deadline, which is earlier than 6 January and for many institutions may already have passed in November–December 2026. Contact the institution's International Relations office immediately and confirm your internal deadline today. (The official Campus France call page headline says 8 January 2027 while its body says 6 January 2027 — treat 6 January as the safe institution date; results from 12 April 2027.)",
    deadlineNote: "OPEN — institution-only submission; 6 January 2027 is NOT the student deadline (last checked 29 Dec 2026). The official Campus France call page https://www.campusfrance.org/en/actu/call-for-france-excellence-eiffel-applications-2027 says in its headline that the call is open until 8 January 2027, but its body says the call is open until 6 January 2027 and is exclusively for French higher education institutions, and that applications must be submitted solely by the institutions — a student cannot apply directly. Treat 6 January 2027 as the safe date for the INSTITUTION to send the file to Campus France (programme timeline: reception by Campus France 6 January 2027 included; call opened October 2026; results from 12 April 2027; the official 2027 Regulations PDF states no submission deadline, so it does not settle the 6 vs 8 January conflict). Your own deadline is your French institution's internal nomination deadline, which is earlier — many may already have closed in November–December 2026 — so confirm it with the institution's International Relations office immediately; if its internal date has passed, prepare for the next call.",
    eligibility: "International applicants up to 29 years old at Master's level and up to 35 at PhD level, in the seven official fields listed here, admitted or applying to a French institution that agrees to submit the Eiffel file. The institution submits; a direct student application is not accepted.",
    steps: ["Apply for admission to a French institution in one of the seven official Eiffel fields", "Ask its international office today whether it will nominate you, what its internal deadline is, and to confirm 6 January 2027 (not the 8 January line on the Campus France news page)", "Institution submits to Campus France by 6 Jan 2027 included — do not wait for 6 Jan yourself", "Results from 12 Apr 2027"],
    url: "https://www.campusfrance.org/en/actu/call-for-france-excellence-eiffel-applications-2027", source: "campusfrance.org (official 2027 call page checked 29 Dec 2026: headline 8 Jan 2027 vs body 6 Jan 2027, exclusively for French higher education institutions, applications solely by institutions; programme page https://www.campusfrance.org/en/france-excellence-eiffel-scholarship-program : call opened Oct 2026, reception by Campus France 6 Jan 2027 included, results from 12 Apr 2027; 2027 Regulations PDF — no deadline stated)", lastChecked: "29 Dec 2026",
  },
  {
    id: "us-pak-knowledge-corridor", title: "US–Pakistan Knowledge Corridor PhD Scholarship — OPEN",
    institution: "HEC Pakistan", country: "United States", region: "North America", level: "PhD",
    subjects: ["Engineering", "Computer Science", "Agriculture", "Health Sciences"], scholarship: true, status: "open",
    funding: "Category I (top-50 QS US universities): full tuition, US$19,200/yr stipend, health insurance. Category II (51–100 QS): tuition up to US$12,000/yr plus support. Return airfare included. You must return and serve in Pakistan.",
    ielts: "Check programme", minMarks: null, budget: "Free to apply",
    deadline: "2027-03-30",
    deadlineNote: "OPEN NOW until 30 Mar 2027 (Fall 2027 session) on HEC's active scholarships list.",
    eligibility: "Pakistani/AJK national, minimum 16-year Bachelor, age 35 (40 for regular government/faculty/researchers), no existing PhD, GRE 300+ or HAT 60%+ for Category I. J-1 visa only.",
    steps: ["Check eligibility and priority subject areas on HEC", "Secure admission at an eligible US university", "Apply online via HEC scholarships portal", "Sign return-and-serve agreement if selected"],
    url: "https://www.hec.gov.pk/english/services/students/HRD/Pages/Active-Scholarships.aspx", source: "hec.gov.pk (official)", lastChecked: "17 Dec 2026",
  },
  {
    id: "singa-singapore", title: "SINGA PhD Scholarship, Singapore (Jan 2028 intake) — OPEN",
    institution: "A*STAR with NTU/NUS/SUTD/SMU/SIT", country: "Singapore", region: "Asia", level: "PhD",
    subjects: ["Engineering", "Computer Science", "Physical Sciences", "Bioscience"], scholarship: true, status: "open",
    funding: "Fully funded PhD: full tuition up to 4 years, monthly stipend, airfare and settling-in support. January intake is A*STAR and NTU projects only.",
    ielts: "Check programme", minMarks: null, budget: "Free to apply",
    deadline: "2027-06-01",
    deadlineNote: "OPEN NOW for January 2028 intake, deadline 1 Jun 2027, 23:59 Singapore time. August intake (all partners) closes 1 Dec each year.",
    eligibility: "International graduates in science/engineering who have not studied at a Singapore tertiary institution. Strong academic record and research interest required.",
    steps: ["Choose up to three A*STAR/NTU projects", "Apply on the official A*STAR applicant portal", "Arrange two referee reports", "Submit before 1 Jun 2027 Singapore time"],
    url: "https://www.a-star.edu.sg/bii/join-us/graduate-research", source: "a-star.edu.sg (official)", lastChecked: "17 Dec 2026",
  },
  {
    id: "mext-teacher-training", title: "MEXT Teacher Training Scholarship 2027, Japan — OPEN",
    institution: "Embassy of Japan in Pakistan / MEXT", country: "Japan", region: "Asia", level: "Certificate (non-degree training)",
    subjects: ["Education"], scholarship: true, status: "open",
    funding: "Japanese government MEXT teacher-training scholarship for Pakistani school teachers: non-degree training/research on school education in Japan (eighteen-month period, certificate on completion, courses usually start in October, Japanese language training provided beforehand — official Embassy of Japan in Pakistan page, re-checked 24 Dec 2026). This is NOT a Bachelor/Master/PhD degree course. No stipend amount is stated on the official embassy page read, so no figure is claimed here — check the official page. The Embassy charges no application fee and has no representatives/agents in Pakistan (official embassy pages, checked 21 Dec 2026).",
    ielts: "Check programme", minMarks: null, budget: "Free to apply",
    deadline: "2027-01-22",
    closingSoonNote: "Only for Pakistan's serving school teachers: 5+ years teaching in primary/secondary or teacher-training schools (university faculty not eligible), born on or after 2 April 1992. Non-degree 18-month training via the Embassy of Japan in Pakistan — not Bachelor/Master/PhD. No closing time is stated on the official page.",
    closingSoonWarning: "MEXT Research (Master/PhD) for Pakistan is CLOSED for 2027 — its last date was 26 May 2026. Do not read this card as a Master/PhD deadline.",
    warning: "MEXT Research (Master/PhD) for Pakistan is CLOSED for 2027 — its last date was 26 May 2026. This 22 January 2027 date is ONLY for serving school teachers (non-degree teacher training) — do not read it as a Master/PhD deadline.",
    deadlineNote: "OPEN NOW — last date to submit application is 22 January 2027 (official Embassy of Japan in Pakistan page, re-checked 29 Dec 2026; no closing hour is published, so post well before the date). POSTAL SUBMISSION ONLY: envelope marked \u2018MEXT Teachers Training Scholarship\u2019 to Public Affairs Section, Embassy of Japan, Diplomatic Enclave 1, Islamabad. If you wish to appear for test & interview in Karachi (if shortlisted), write \u2018MEXT Teachers Training Scholarship Application\u2019 outside the envelope and send it to Consulate General of Japan, 6/2 Civil Lines, Abdullah Haroon Road, Karachi. Do NOT send your application directly to MEXT in Japan. Only shortlisted candidates are contacted for the written test. No application fee — never pay an agent.",
    eligibility: "Pakistani teachers (official embassy page, re-checked 24 Dec 2026): born on or after 2 April 1992; graduate of a university or teacher-training school with five years or more total teaching at primary/secondary educational institutions or teacher-training schools (excluding universities) as of 1 October 2027; in-service university faculty members are NOT eligible. You must be willing to learn Japanese and receive research guidance in Japanese, as many universities conduct courses only in Japanese.",
    steps: ["Open the official Embassy of Japan in Pakistan page linked here and follow its REQUIRED DOCUMENTS section exactly — send only the initial documents listed there (check the official page; do not use an agent's list)", "Mark the envelope 'MEXT Teachers Training Scholarship'", "Post it to Public Affairs Section, Embassy of Japan, Diplomatic Enclave 1, Islamabad — or, for Karachi test/interview, to Consulate General of Japan, 6/2 Civil Lines, Abdullah Haroon Road, Karachi", "Post well before 22 Jan 2027 (no closing hour published); only shortlisted candidates are contacted for test/interview"],
    url: "https://www.pk.emb-japan.go.jp/itpr_en/MEXT_Teachers_Training.html", source: "pk.emb-japan.go.jp (official Embassy of Japan in Pakistan — MEXT Teacher Training 2027: https://www.pk.emb-japan.go.jp/itpr_en/MEXT_Teachers_Training.html; MEXT Research closed: https://www.pk.emb-japan.go.jp/itpr_en/MEXT_Research_Scholarship.html)", lastChecked: "29 Dec 2026",
    medicalFields: ["Education"], medicalNote: "Field named in the official call/programme list checked 21 Dec 2026 — admission, language of clinical training and licence/recognition must still be confirmed on the official programme page.",
  },
  {
    id: "russia-quota", title: "Russian Government Scholarship (State Quota) 2027/28 — CONFIRM CHANNEL: official portal shut down",
    institution: "Government of Russia / Rossotrudnichestvo", country: "Russia", region: "Europe", level: "Bachelor / Master / PhD",
    subjects: ["All subjects"], scholarship: true, status: "closed",
    funding: "Tuition-free places at Russian universities (30,000 quota places/year worldwide), state stipend and dormitory possible depending on university/grades. Applying is free — never pay an agent for 'quota registration'.",
    ielts: "Check programme", minMarks: null, budget: "Free to apply",
    deadline: "2027-01-15",
    deadlineNote: "CONFIRM CHANNEL FIRST — do not pay or register on any look-alike site. The official Study in Russia portal (studyinrussia.ru, checked 20 Dec 2026) states: \"The education-in-russia.com portal has been shut down. Check Rossotrudnichestvo's official channels to find out when applications open.\" The previously published non-CIS deadline was 15 Jan 2027, but with the portal shut that date/channel must be re-confirmed with the Russian House / Russian Embassy / Rossotrudnichestvo official channels (rs.gov.ru) before you rely on it. Applying is free.",
    eligibility: "Foreign applicants choosing up to six Russian universities. Documents need Russian notarised translations. Medical degrees: check PM&DC recognition before choosing.",
    steps: ["Check Rossotrudnichestvo official channels (rs.gov.ru / Russian House) for the new application channel and dates", "Only register on the channel they announce — never a look-alike site", "Choose up to six universities when applications open", "Upload documents with notarised Russian translations and make sure status reads Submitted, not Draft"],
    url: "https://studyinrussia.ru/en/education", source: "studyinrussia.ru (official Study in Russia portal); channel via Rossotrudnichestvo rs.gov.ru", lastChecked: "20 Dec 2026",
    medicalFields: ["Medicine (MBBS / MD)", "Dentistry (BDS / DDS)"], medicalNote: "Field named in the official call/programme list checked 17 Dec 2026 — admission, language of clinical training and licence/recognition must still be confirmed on the official programme page.",
  },
  {
    id: "chevening-uk", title: "Chevening Scholarship, UK (Pakistan) — CLOSED, next round not announced yet",
    institution: "UK Government (FCDO)", country: "United Kingdom", region: "Europe", level: "Master",
    subjects: ["All subjects"], scholarship: true, status: "closed",
    funding: "Fully funded one-year taught Master in the UK — Master only, not Bachelor or PhD. The official Chevening Pakistan page (re-checked 28 Dec 2026) states applications for 2027–2028 Chevening Scholarships are now CLOSED. The next round opening date is not announced yet — no opening month is confirmed, so do not trust any rumoured date — Chevening only says to keep an eye on its channels. Do not pay anyone promising a place now.",
    ielts: "Check programme", minMarks: null, budget: "Free to apply",
    deadline: null,
    deadlineNote: "CLOSED for 2027–2028 (official chevening.org Pakistan page, re-checked 28 Dec 2026; official application timeline shows applications closed in October 2026). For the current cycle only: shortlisted applicants are interviewed March–April 2027 and successful candidates must receive and submit at least one unconditional UK university offer by 17:00 BST on 8 July 2027, with studies beginning September/October 2027 (official Chevening timeline). Next round: not announced yet — check the official page. No opening date is confirmed, so do not plan around any rumoured month. Prepare essays, references and course choices meanwhile.",
    eligibility: "Citizen of a Chevening-eligible country (Pakistan page applies), undergraduate degree finished at least 2 years before the application deadline, at least 2 years / 2,800 hours work experience acquired after the undergraduate degree, apply to 3 different eligible UK master courses, commit to returning home for at least 2 years after the scholarship (official Chevening eligibility criteria, checked 23 Dec 2026).",
    steps: ["Watch chevening.org Pakistan page", "Prepare leadership essays in your own words", "Research 3 eligible UK courses", "Apply only on chevening.org when it opens"],
    url: "https://www.chevening.org/scholarship/pakistan/", source: "chevening.org (official Pakistan page re-checked 28 Dec 2026: 2027-2028 applications CLOSED, next round date not announced; eligibility criteria and application timeline)", lastChecked: "28 Dec 2026",
  },
  {
    id: "fulbright-usa", title: "Fulbright Degree Program, USA (via USEFP) — CLOSED, next round not announced",
    institution: "USEFP / US Government", country: "United States", region: "North America", level: "Master / PhD",
    subjects: ["All subjects"], scholarship: true, status: "closed",
    funding: "CLOSED — do not apply now. Fully funded Master/PhD in the USA: tuition, textbooks, airfare, living stipend, health insurance, visa fees, a computer and settling-in allowance (official USEFP pages, checked 27 Dec 2026). USEFP states: in 2027 it hopes to award 100 Fulbright scholarships — hoped, not a guaranteed number of places. The 2027 Fulbright Degree programme is CLOSED — its deadline was 1 April 2026 and the official page shows current status Closed. The next cycle is not yet announced — no guessed date. Applying is free; never pay an agent for forms. Take the GRE early — it must be taken before the deadline.",
    ielts: "Check programme", minMarks: null, budget: "Free to apply",
    deadline: null,
    deadlineNote: "CLOSED for the 2027 cycle (official USEFP Fulbright Degree page, checked 27 Dec 2026: current status Closed; the deadline was 1 April 2026). The next cycle is not yet announced — check the official USEFP page linked here and do not trust a guessed date. Beware fake 'Fulbright deadlines' on social media — Pakistanis apply only through USEFP, online, themselves.",
    eligibility: "Pakistani citizen residing in Pakistan, applying through USEFP (confirm citizenship/residence eligibility on the official USEFP page), 16 years education for Master / 18 years for PhD, GRE required for all applicants (minimum 145 on each section, taken before the deadline; official USEFP FAQ, checked 23 Dec 2026), all disciplines except clinical medicine, return to Pakistan within 30 days of completing the program and serve a minimum 2-year residency requirement.",
    steps: ["Take GRE early", "Line up referees and transcripts", "Watch usefp.org for the next call", "Apply online on usefp.org only"],
    url: "https://www.usefp.org/scholarships/fulbright-degree.cfm", source: "usefp.org (official USEFP Fulbright Degree page — 2027 programme Closed, deadline was 1 Apr 2026; next cycle not yet announced)", lastChecked: "27 Dec 2026",
  },
  {
    id: "vanier-canada-discontinued", title: "Vanier Canada Graduate Scholarships — DISCONTINUED / CLOSED, do not apply",
    institution: "Government of Canada (CIHR / NSERC / SSHRC)", country: "Canada", region: "North America", level: "PhD",
    subjects: ["Health", "Natural Sciences and Engineering", "Social Sciences and Humanities"], scholarship: false, status: "discontinued",
    funding: "DISCONTINUED — the official Vanier page states: \"We are no longer accepting applications for the Vanier Canada Graduate Scholarships\" and points readers to the Canada Graduate Research Scholarship – Doctoral (CGRS-D) as the new harmonized programme (checked 21 Dec 2026). There is no next Vanier deadline to prepare for. The old Vanier value still shown on the archived official page is NOT a current offer — do not pay anyone selling a Vanier application, nomination or place.",
    ielts: "Check programme", minMarks: null, budget: "Check official site",
    deadline: null,
    deadlineNote: "DISCONTINUED / CLOSED (official vanier.gc.ca notice, checked 21 Dec 2026). No applications are being accepted and no next Vanier date is announced. Use the separate CGRS-D listing below for the replacement doctoral route.",
    eligibility: "No one can apply for Vanier now. Doctoral applicants should check CGRS-D eligibility instead, including its international-applicant registration rule.",
    steps: ["Do not apply for Vanier and do not pay anyone for a Vanier place", "Read the official discontinuation notice on vanier.gc.ca", "Check the CGRS-D listing below and the official agency page for the replacement route"],
    url: "https://vanier.gc.ca/en/home-accueil.html", source: "vanier.gc.ca (official Government of Canada)", lastChecked: "21 Dec 2026",
  },
  {
    id: "cgrs-d-canada", title: "Canada Graduate Research Scholarship – Doctoral (CGRS-D) — CLOSED, 17 Oct 2026 direct deadline passed",
    institution: "CIHR / NSERC / SSHRC (Canada Research Training Awards Suite)", country: "Canada", region: "North America", level: "PhD",
    subjects: ["Health", "Natural Sciences and Engineering", "Social Sciences and Humanities"], scholarship: true, status: "closed",
    funding: "Replacement harmonized doctoral route after Vanier. Official NSERC programme page: CAD $40,000 per year for 36 months. This listing does not claim tuition is covered — check the official agency page and your institution for what the award does and does not pay.",
    ielts: "Check programme", minMarks: null, budget: "Check official site",
    deadline: "2026-10-17",
    deadlineNote: "CLOSED for this cycle — the official direct-to-agency deadline was 17 October (2026 cycle, now passed; checked 21 Dec 2026). If you apply through a Canadian institution, its internal deadline is set by that institution and is often significantly earlier than the agency deadline, so never plan around 17 October alone. The next cycle's exact dates are not stated here — check the official agency page when the new competition is announced.",
    eligibility: "Doctoral applicants who have completed no more than 36 months of full-time equivalent study in the doctoral programme (or relevant joint programme) by 31 December of the application year. INTERNATIONAL RULE: if you are not a Canadian citizen, permanent resident or protected person, you must be registered in your doctoral programme at an eligible Canadian institution by the application deadline; up to 15% of awards are available to international applicants (official NSERC page). Apply through a Canadian institution or directly to the correct agency (CIHR, NSERC or SSHRC) according to your registration status — the wrong channel means rejection.",
    steps: ["First secure doctoral admission/registration at an eligible Canadian institution", "Ask that institution for its internal CGRS-D deadline well before October", "Choose the agency matching your research area: CIHR (health), NSERC (natural sciences/engineering) or SSHRC (social sciences/humanities)", "Submit yourself through the correct official channel before the institutional or agency deadline, whichever applies to you"],
    url: "https://nserc-crsng.canada.ca/en/funding-opportunity/canada-graduate-research-scholarship-doctoral-program", source: "nserc-crsng.canada.ca (official NSERC CGRS-D programme page)", lastChecked: "21 Dec 2026",
  },
  {
    id: "commonwealth-uk", title: "Commonwealth Scholarship, UK (via HEC) — CLOSED for 2027/28",
    institution: "Commonwealth Scholarship Commission UK / HEC", country: "United Kingdom", region: "Europe", level: "Master / PhD",
    subjects: ["All subjects"], scholarship: true, status: "closed",
    funding: "Fully funded Master/PhD in the UK for candidates who could not otherwise afford it. 2027/28 round CLOSED 20 Oct 2026 (26 Master + 30 PhD nominations for Pakistan). Nomination does not guarantee an award.",
    ielts: "Check programme", minMarks: null, budget: "Free to apply",
    deadline: null,
    deadlineNote: "CLOSED. Prepare HAT score and study plan for the next yearly call; dates not announced.",
    eligibility: "Pakistani/AJ&K national and resident, first division in 16-year Bachelor (Master) or 17/18-year degree (PhD), HAT at least 60/100, no dual nationality.",
    steps: ["Take HAT and aim for 60+", "Shortlist 3 UK universities/courses", "Apply on CSC and HEC portals when the call opens", "HEC nominates, CSC makes final selection"],
    url: "https://www.hec.gov.pk/english/HECAnnouncements/Pages/CW-Scholarship.aspx", source: "hec.gov.pk (official)", lastChecked: "17 Dec 2026",
  },
  {
    id: "commonwealth-shared-uk", title: "Commonwealth Shared Scholarships, UK (Master\u2019s) — CLOSED for 2027/28",
    institution: "Commonwealth Scholarship Commission in the UK (CSC) + participating UK universities", country: "United Kingdom", region: "Europe", level: "Master",
    subjects: ["All subjects"], scholarship: true, status: "closed",
    funding: "Jointly funded by the CSC and participating UK universities: approved tuition fees covered in full, approved airfare, and a living stipend of \u00a31,712 per month (\u00a32,000 in the London metropolitan area) at current rates (official CSC page). Master\u2019s courses only — not undergraduate or PhD.",
    ielts: "Check programme", minMarks: null, budget: "Free to apply",
    deadline: null,
    deadlineNote: "CLOSED. Official CSC page (re-verified 21 Dec 2026): applications for Commonwealth Shared Scholarships for the 2027/28 academic year are now closed; the closing date was 16:00 GMT on Thursday 10 December 2026, for study in the UK beginning September/October 2027. Applications were made via CSC Central to an approved Master\u2019s course at a participating UK university. The next round is not announced yet — check the official CSC page. This is a SEPARATE route from the Commonwealth Master\u2019s/PhD (HEC-nominated) scholarship listed above.",
    eligibility: "Citizen/refugee of an eligible Commonwealth country (Pakistan is on the official eligible list) and permanently resident there; first degree of at least upper second-class (2:1) standard by September 2027 (or lower second plus a relevant postgraduate qualification); unable to afford UK study without the scholarship; not studied/worked more than one academic year in a high-income country (official CSC page). The CSC does not require IELTS, but your university may require English evidence.",
    steps: ["Wait for the next round to be announced on the official CSC page", "Choose an approved Master\u2019s course at a participating UK university", "Apply for university admission as well as the scholarship", "Apply via CSC Central before the announced closing date"],
    url: "https://cscuk.fcdo.gov.uk/scholarships/commonwealth-shared-scholarships-applications/", source: "cscuk.fcdo.gov.uk (official CSC)", lastChecked: "21 Dec 2026",
  },
  {
    id: "gates-cambridge-uk", title: "Gates Cambridge Scholarship 2027 entry, University of Cambridge — course-dependent deadline: OPEN only for courses with 6 Jan 2027 funding deadline (8 Dec 2026 courses CLOSED)",
    institution: "Gates Cambridge Trust, University of Cambridge", country: "United Kingdom", region: "Europe", level: "Master / PhD",
    subjects: ["All subjects"], scholarship: true, status: "open",
    funding: "Around 70 full-cost scholarships each year for outstanding applicants from countries outside the UK, in any subject at Cambridge (about two-thirds for PhD students). Covers the University Composition Fee, a maintenance allowance (£23,152 for 12 months at the 2026-27 rate), one economy single airfare at the start and end of the course, and inbound visa costs plus the Immigration Health Surcharge. The Cambridge application fee is NOT covered by Gates Cambridge.",
    ielts: "Check programme", minMarks: null, budget: "Low",
    deadline: "2027-01-06",
    deadlineChipLabel: "Course-dependent date — check your exact course (no single deadline)",
    warning: "6 JANUARY 2027 IS NOT THE DEADLINE FOR EVERY COURSE. Gates Cambridge 2027/8 is course-dependent: usually either Tuesday 8 December 2026 or Wednesday 6 January 2027, 23:59 UK time, according to your course's Course Funding Deadline in the Cambridge Course Directory. Many courses had the 8 December 2026 deadline and that date has already passed. Check your exact course in the Course Directory now; if your Course Application Deadline is earlier than the funding deadline, your whole application — including funding sections and references — must be complete and submitted by that earlier date.",
    deadlineNote: "Course-dependent deadline — no single date for all courses (last checked 27 Dec 2026 on the official timeline https://www.gatescambridge.org/apply/timeline/). For 2027/8 entry the deadline is usually either Tuesday 8 December 2026 or Wednesday 6 January 2027, 23:59 UK time, by the Course Funding Deadline for your exact course in the Cambridge Course Directory. Courses with an 8 December 2026 funding deadline are CLOSED for 2027 entry — that date has passed — so 6 January must never be read as a universal deadline. If the Course Application Deadline is earlier than the Course Funding Deadline, the entire application, including funding sections and references, must be complete and submitted by the Course Application Deadline (PhD in Law and MLitt often have an earlier application deadline — check carefully). Applications opened 11 September 2026. The US round (US citizens resident in the USA) closed 14 October 2026 and does not apply to applicants from Pakistan.",
    eligibility: "Citizen of any country outside the United Kingdom (Pakistan is eligible; UK dual citizens are also eligible), applying for a PhD (full-time or part-time pilot), a full-time MLitt, or a one-year full-time postgraduate course (for example MPhil, MRes, LLM) at Cambridge. NOT eligible (official eligibility/FAQ pages): undergraduate degrees including a second BA, MASt, MSt, PGCert, PGDip, MBA, EMBA and Global EMBA, MFin, Executive Master of Accounting, BusD (Doctor of Business), Doctor of Education, PGCE, MBBChir Clinical Studies, MD Doctor of Medicine, PhD in Experimental Cardiovascular Research, Graduate Course in Medicine (A101), Master of Conservation of Easel Painting, part-time degrees other than the PhD, and degrees that come with full funding as standard such as the BBSRC DTP PhD in Biological Sciences. Gates Cambridge has no own English test score and no minimum GPA, but the University of Cambridge English and course entry requirements apply.",
    steps: ["Check your exact course in the Cambridge Course Directory: confirm it is Gates-eligible and note its Course Funding Deadline (6 Jan 2027 = still open; 8 Dec 2026 = closed) and any earlier Course Application Deadline", "Apply once through the Cambridge Graduate Application Portal — course admission, College place and Gates Cambridge funding are one combined application, there is no separate scholarship form", "Complete the Gates Cambridge funding section (four selection questions) and arrange two academic references plus a separate Gates Cambridge reference", "Make sure every referee submits by your deadline — references are due by the same deadline, so apply a few days early"],
    url: "https://www.gatescambridge.org/apply/timeline/", source: "gatescambridge.org (official timeline checked 27 Dec 2026: course-dependent deadline usually 8 Dec 2026 or 6 Jan 2027, 23:59 UK time, by Course Funding Deadline; earlier Course Application Deadline wins; plus eligibility, how-to-apply and FAQ pages)", lastChecked: "27 Dec 2026",
  },
  {
    id: "gks-korea", title: "Global Korea Scholarship (GKS), South Korea — Undergraduate 2027 CLOSED 30 Sep 2026; Graduate 2027 UPCOMING, not announced yet",
    institution: "NIIED, Government of Korea", country: "South Korea", region: "Asia", level: "Bachelor / Master / PhD",
    subjects: ["All subjects"], scholarship: true, status: "upcoming",
    funding: "Fully funded (official Study in Korea / NIIED page, re-checked 24 Dec 2026: airfare, Korean language training fees, tuition and monthly allowances — the official page does not state stipend amounts, so no amount is claimed here; amounts are only in the official guidelines for the cycle). Undergraduate 2027 Embassy Track for Pakistan is CLOSED — online application ran 15–30 Sep 2026, until 2:00pm PKT / 6:00pm KST on 30 Sep 2026 (Korean Embassy in Pakistan notice). Graduate 2027 (Master/PhD) is still UPCOMING / not yet open as of 27 Dec 2026 — the official Study in Korea schedule table shows: announcement in February, application submission February–March, screening/review April–June, final results in June. That is the official schedule pattern, NOT confirmed exact 2027 dates; exact dates and deadline are set per Korean Embassy / university when the 2027 announcement is published — check the official page. Apply only via the official Embassy Track (Korean Embassy in your home country) or University Track (direct to a GKS university) — never pay an agent fee.",
    ielts: "Check programme", minMarks: null, budget: "Free to apply",
    deadline: null,
    deadlineNote: "UPCOMING / NOT YET OPEN for Graduate 2027 as of 27 Dec 2026 (official Study in Korea page re-checked 27 Dec 2026; guidelines are posted in February and submission runs February–March — no exact 2027 date announced yet, do not invent one). Official schedule table: announcement expected February, application submission February–March (Embassy Track via the Korean Embassy in your home country / University Track direct to a GKS university), screening April–June, final results June. Exact 2027 dates, deadline and Pakistan quota are NOT published yet — they will be confirmed per embassy/university in the official announcement, so no exact deadline is shown here. Undergraduate 2027 Embassy Track is CLOSED (30 Sep 2026). ONE TRACK ONLY: Embassy Track OR University Track, never both. No agent fee — apply only through the official embassy/university route.",
    eligibility: "Official Study in Korea general rules (re-checked 24 Dec 2026): applicant and both parents hold non-Korean citizenship; graduate age under 40; bachelor\u2019s or master\u2019s degree graduated; previous degree average GPA at least 80%. Exact Pakistan quota, documents and dates are only in the official 2027 guidelines when announced — check the official page, do not trust agent figures.",
    steps: ["Watch the GKS Notice board on studyinkorea.go.kr and the Korean Embassy in Pakistan page", "Choose ONE track only — Embassy Track OR University Track, never both", "Prepare attested transcripts, personal statement and study plan meanwhile", "Apply online only on studyinkorea.go.kr when the official notice opens", "Embassy/university first round, then NIIED rounds"],
    url: "https://www.studyinkorea.go.kr/ko/plan/scholarship.do", source: "studyinkorea.go.kr (official Study in Korea / NIIED GKS page + official schedule table) + overseas.mofa.go.kr (Korean Embassy Pakistan, official)", lastChecked: "27 Dec 2026",
  },
  {
    id: "mext-japan", title: "MEXT Scholarship, Japan (Research & Undergraduate 2027) — CLOSED, next round not announced yet",
    institution: "Embassy of Japan in Pakistan / MEXT", country: "Japan", region: "Asia", level: "Bachelor / Master / PhD",
    subjects: ["All subjects"], scholarship: true, status: "closed",
    funding: "Japanese government MEXT scholarships through the Embassy of Japan in Pakistan. Official embassy pages (checked 21 Dec 2026): Research Scholarship 2027 (Master/PhD) is CLOSED — last date to apply was 26 May 2026; Undergraduate Scholarship 2027 is CLOSED — last date to apply was 5 Jun 2026; shortlisted candidates have already been contacted. The next round is not announced yet — no opening month is confirmed. MEXT Teacher Training 2027 is a separate OPEN listing in this catalogue. The Embassy charges no application fee and has no representatives/agents in Pakistan.",
    ielts: "Check programme", minMarks: null, budget: "Free to apply",
    deadline: null,
    deadlineNote: "CLOSED for 2027 (Research last date 26 May 2026; Undergraduate last date 5 Jun 2026 — official embassy pages, checked 21 Dec 2026). Next round: not announced yet — watch the official embassy MEXT page linked here. Application is by post to the embassy/consulate when a call opens; no fee, and receipt is not confirmed.",
    eligibility: "Pakistani applicants through the Embassy of Japan in Pakistan: Research = university graduates (16/18 years of education) for Master/PhD; Undergraduate = high-school graduates (12 years of education) for Bachelor degree (official embassy MEXT index page). Only shortlisted candidates are contacted for test/interview.",
    steps: ["Watch the official embassy MEXT page for the next announcement", "Prepare attested degree/transcripts meanwhile", "When a call opens, post the packet to Islamabad or Karachi by the stated last date", "Sit embassy exams and interview only if shortlisted"],
    url: "https://www.pk.emb-japan.go.jp/itpr_en/education.html", source: "pk.emb-japan.go.jp (official Embassy of Japan in Pakistan MEXT pages)", lastChecked: "21 Dec 2026",
  },
  {
    id: "romania-mfa", title: "Romania Government (MFA) Scholarship for non-EU citizens — CLOSED (2026/27 closed 31 Mar 2026; 2027/28 not yet announced)",
    institution: "Ministry of Foreign Affairs, Romania", country: "Romania", region: "Europe", level: "Bachelor / Master / PhD",
    subjects: ["All subjects"], scholarship: true, status: "closed",
    funding: "CLOSED — do not apply now. Official programme terms (re-checked 27 Dec 2026): exemption from registration/application-processing/Romanian-language-test/doctoral-admission/aptitude-test fees; tuition financed for the Romanian preparatory year and for the degree (not more than one study cycle); a monthly scholarship during the preparatory year and during Bachelor/Master/PhD studies; student-dormitory accommodation financed within the allocated subsidy, subject to available places. The official pages do NOT state the monthly scholarship amount, so no stipend figure is claimed here — do not trust amounts quoted by unofficial sites. NOT awarded for Medicine, Dental Medicine or Pharmacy.",
    ielts: "Check programme", minMarks: null, budget: "Free to apply",
    deadline: null,
    deadlineNote: "CLOSED — the 2026-2027 cycle ran 16 February–31 March 2026, results around 15 July 2026, and is now closed; the 2027-2028 cycle is NOT yet announced (official Study in Romania MFA 2026-2027 page and mae.ro, re-checked 27 Dec 2026). The previous call ran February–March, so keep checking the official portal from January — but a February–March 2027 window is only that past pattern, NOT a confirmed deadline; never pay anyone promising confirmed 2027 dates or a place. Applications are online ONLY through scholarships.studyinromania.gov.ro; files sent by post, email or to embassies/ministry offices are not considered (official terms).",
    eligibility: "Foreign citizens from all non-EU countries (Pakistan is non-EU and is not in the official exception list), except: citizens of Romanian origin/historical communities, people who requested/acquired protection in Romania, stateless persons officially resident in Romania, diplomatic/consular/international-organisation staff and families in Romania, and holders of a Romanian state scholarship for the same study cycle. You need good results: average of the study years for your last graduated school at least 7 (seven) on the Romanian scoring system or the \u2018Good\u2019 equivalent. Bachelor (3–6 years) and Master (1, 1.5 or 2 years) are in Romanian ONLY, with a Romanian preparatory year if you do not speak Romanian; PhD (4 years) may be in English or another language set by the doctoral school, but needs the doctoral tutor\u2019s written agreement before applying plus an admission interview. All fields EXCEPT Medicine, Dental Medicine and Pharmacy. Study documents must be apostilled (Hague) or authenticated by the relevant home-country authorities; you must hold your diploma/certificate and a valid passport when you apply.",
    steps: ["Watch mae.ro and studyinromania.gov.ro for the official 2027/28 announcement — do not apply before it appears", "Prepare diploma, transcripts, birth certificate, passport copy and CV with authorised translations (English/French/Spanish/Romanian) and apostille/authentication", "PhD only: get the doctoral tutor\u2019s written agreement before applying", "Apply yourself online ONLY on scholarships.studyinromania.gov.ro during the announced window; results come by email"],
    url: "https://studyinromania.gov.ro/mfa_2026-2027", source: "studyinromania.gov.ro/mfa_2026-2027 + mae.ro/en/node/10251 (official MFA pages — 2026-2027 cycle 16 Feb–31 Mar 2026 closed, results around 15 Jul 2026; 2027-2028 not yet announced; non-EU, online only via Study in Romania, medicine/dental/pharmacy not awarded, documents apostilled/authenticated)", lastChecked: "27 Dec 2026",
    medicalNote: "Official exclusion: Romania MFA scholarships are NOT awarded in Medicine, Dental Medicine or Pharmacy — do not plan MBBS, BDS or PharmD on this scholarship.",
  },
  {
    id: "knb-indonesia", title: "KNB Scholarship, Indonesia — CLOSED, next cycle expected Feb 2027",
    institution: "Government of Indonesia", country: "Indonesia", region: "Asia", level: "Bachelor / Master / PhD",
    subjects: ["All subjects"], scholarship: true, status: "closed",
    funding: "Fully funded Bachelor/Master/PhD at Indonesian partner universities: tuition, living allowance, settlement, return flight, health insurance. 2026 applications closed 31 Mar 2026; 2027 schedule not confirmed by the provider.",
    ielts: "Check programme", minMarks: null, budget: "Free to apply",
    deadline: null,
    deadlineNote: "CLOSED. Do not trust any '30 Jun 2027 deadline' claim until the official KNB portal confirms a new cycle.",
    eligibility: "Developing-country applicants; age limits in 2026 were 21 (Bachelor), 35 (Master), 40 (PhD). Indonesian Embassy recommendation letter required.",
    steps: ["Download offering letter from KNB portal when open", "Get Indonesian Embassy recommendation", "Apply online on the KNB portal", "Embassy and university verification rounds"],
    url: "https://io.uns.ac.id/study-at-uns/scholarship/knb/", source: "Indonesian university official page linking KNB portal", lastChecked: "17 Dec 2026",
  },
  {
    id: "mis-malaysia", title: "Malaysia International Scholarship (MIS) — 2026/2027 CLOSED, next round UPCOMING not announced",
    institution: "Ministry of Higher Education, Malaysia", country: "Malaysia", region: "Asia", level: "Master / PhD",
    subjects: ["All subjects"], scholarship: true, status: "upcoming",
    funding: "Postgraduate (Master/PhD) scholarship by the Malaysian Government to attract top international talent to Malaysian universities (official MOHE portal, checked 22 Dec 2026). The official portal page does not state benefit amounts, so no tuition or monthly amount is claimed here — amounts are only in the official guidelines when a new round is announced. Do not trust amounts quoted by unofficial sites.",
    ielts: "Check programme", minMarks: null, budget: "Free to apply",
    deadline: null,
    deadlineNote: "CLOSED for 2026/2027 — official MOHE portal (checked 22 Dec 2026) states the application for the 2026/2027 academic year is now closed, and applicants may check application status and confirm offers during the checking period 08 October 2026 to 31 December 2026. The 2027/2028 round has NOT been announced yet — UPCOMING. Warning: some unofficial websites already advertise an April 2027 deadline; that date is NOT confirmed by MOHE. Past windows are only a pattern, never a confirmed date. Watch biasiswa.mohe.gov.my for the official announcement.",
    eligibility: "International graduates with outstanding academic and co-curricular backgrounds for postgraduate (Master/PhD) study at leading Malaysian universities (official portal). Exact CGPA, age and language rules are only in the official guidelines for the round — confirm them when the 2027/2028 announcement appears.",
    steps: ["Watch biasiswa.mohe.gov.my for the official 2027/2028 announcement — do not apply before it appears", "Prepare transcripts, research proposal and references meanwhile", "Apply yourself on the MIS online application system only when officially open", "Check application/offer status on the portal during the announced checking period"],
    url: "https://biasiswa.mohe.gov.my/INTER/index.php", source: "biasiswa.mohe.gov.my (official MOHE MIS portal)", lastChecked: "22 Dec 2026",
  },
  {
    id: "ireland-goi", title: "Government of Ireland International Education Scholarship (GOI-IES) — UPCOMING, 2027 call not yet announced",
    institution: "Higher Education Authority (HEA), Ireland", country: "Ireland", region: "Europe", level: "Master / PhD",
    subjects: ["All subjects"], scholarship: true, status: "upcoming",
    funding: "2026 previous call, for preparation only (NOT confirmed 2027 terms): one year of full-time study at NFQ level 9 or 10 (master's, postgraduate diploma or PhD), full fee waiver from the host Irish institution plus a €10,000 stipend, about 60 scholarships expected in 2026. The 2027 call is NOT published yet (HEA official page, re-checked 28 Dec 2026: information will be published in due course, check regularly), so the 2027 award count, amounts and dates are not confirmed — do not pay anyone promising a 2027 place.",
    ielts: "Check programme", minMarks: null, budget: "Low",
    deadline: null,
    deadlineNote: "UPCOMING / NOT YET ANNOUNCED — no guessed deadline or countdown. HEA official GOI-IES page (re-checked 28 Dec 2026): \u201cInformation on the 2027 call will be published on this webpage in due course. At this stage, the HEA is not in a position to respond to queries about the 2027 call.\u201d No 2027 opening or closing date is confirmed. For pattern only, the 2026 call deadline was 12 March 2026 — that is not a confirmed 2027 date. Get your Irish institution offer first, then watch the HEA page.",
    eligibility: "2026 previous-call rules, for preparation only (confirm again in the 2027 call document): domiciliary of origin outside the EU/EEA, Switzerland and the United Kingdom; you must already hold an offer of a place as an international fee-paying student on a full-time, in-person course at an eligible Irish institution (taught master's at least one year, postgraduate diploma NFQ 9 at least one year, or research master's/PhD at least one year); not previously held a GOI-IES scholarship; Russian and Belarusian citizens were not eligible in the 2026 call.",
    steps: ["Apply to eligible Irish institutions and secure an offer first — no offer means no GOI-IES application", "Watch the official HEA GOI-IES page for the 2027 call document and dates", "Apply on the HEA online portal only during the announced call", "Confirm your course accepts GOI-IES scholars with the institution"],
    url: "https://hea.ie/policy/internationalisation/goi-ies/", source: "hea.ie (official HEA GOI-IES page re-checked 28 Dec 2026: 2027 call not yet published; 2026 call document for preparation only)", lastChecked: "28 Dec 2026",
  },
  {
    id: "australia-awards", title: "Australia Awards Scholarship (Pakistan) — CLOSED 30 Apr 2026, next intake not yet announced",
    institution: "Australian Government (DFAT) / Australia Awards Pakistan", country: "Australia", region: "Oceania", level: "Master",
    subjects: ["All subjects"], scholarship: true, status: "closed",
    funding: "CLOSED — do not apply now. Fully funded master's-level study in Australia for Pakistan (master's only in the study-commencing-2027 intake — no bachelor's or PhD for Pakistan): tuition, airfare, establishment and living allowances. The official DFAT opening/closing page (checked 27 Dec 2026) shows the study-commencing-2027 intake for Pakistan OPENED 1 Feb 2026, 09:00 AEDT and CLOSED 30 Apr 2026, 14:00 AEST. The next (2028) intake dates are NOT yet announced on the official page — do not guess a February 2027 reopening or trust any exact date seen elsewhere.",
    ielts: "Required", minMarks: null, budget: "Free to apply",
    deadline: null,
    deadlineNote: "CLOSED. Study-commencing-2027 intake for Pakistan opened 1 February 2026, 09:00 AEDT and closed 30 April 2026, 14:00 AEST (official DFAT opening/closing page, checked 27 Dec 2026); late applications and documents were not considered. The next intake is NOT yet announced on the official page — check the official DFAT page linked here, do not plan around an invented date and do not pay anyone promising a place while closed. Prepare IELTS and your Development Impact and Linkages Plan meanwhile.",
    eligibility: "2027 Pakistan profile (confirm again when the next round opens): Pakistani citizen currently residing in Pakistan and applying from Pakistan; not an Australian citizen/permanent resident or applying to live in Australia permanently; completed 16 years of education and five years of relevant work experience in Pakistan; not more than 45 years of age when applying; submit a Development Impact and Linkages Plan; return to Pakistan for at least two years after study. Pakistan priority areas in 2027: climate change, empowerment of women and girls, agriculture and water security, infrastructure, inclusive economic development.",
    steps: ["Do NOT apply now — the 2027 intake closed 30 Apr 2026", "Prepare English test (IELTS/TOEFL/PTE) and referee reports", "Write your Development Impact and Linkages Plan", "Watch the official DFAT opening/closing page for the next intake announcement", "Apply online through OASIS only when a new round officially opens — late applications are not considered"],
    url: "https://www.dfat.gov.au/people-to-people/australia-awards/australia-awards-scholarships-opening-and-closing-dates", source: "dfat.gov.au (official DFAT Australia Awards opening and closing dates — Pakistan study-commencing-2027 opened 1 Feb 2026 09:00 AEDT, closed 30 Apr 2026 14:00 AEST; next intake not yet announced)", lastChecked: "27 Dec 2026",
  },
  {
    id: "azerbaijan-heydar", title: "Heydar Aliyev International Education Grant, Azerbaijan — CLOSED, next call expected early 2027",
    institution: "Government of Azerbaijan", country: "Azerbaijan", region: "Asia", level: "Bachelor / Master / PhD",
    subjects: ["All subjects", "Medicine"], scholarship: true, status: "closed",
    funding: "100 grants/year: tuition, flights, monthly allowance, medical insurance, visa. Includes general medicine and medical residency. 2026/27 nomination closed 15 Apr 2026; next dates not published. Nomination by your home government is required first.",
    ielts: "Check programme", minMarks: null, budget: "Free to apply",
    deadline: null,
    deadlineNote: "CLOSED. Stage 1 is nomination through home-country authorities; only nominated candidates reach the online SIACAS stage.",
    eligibility: "Citizens of OIC / Non-Aligned Movement / Small Island states and related countries — Pakistan is in OIC/NAM; confirm your country is on the call annex.",
    steps: ["Ask home authorities/embassy about nomination", "Submit nomination file by the stage-1 deadline", "If nominated, register on SIACAS portal.edu.az", "Selection committee decision is final"],
    url: "https://studyinazerbaijan.edu.az/financial-support", source: "studyinazerbaijan.edu.az (official)", lastChecked: "17 Dec 2026",
    medicalFields: ["Medicine (MBBS / MD)"], medicalNote: "Field named in the official call/programme list checked 17 Dec 2026 — admission, language of clinical training and licence/recognition must still be confirmed on the official programme page.",
  },
  {
    id: "kau-saudi", title: "King Abdulaziz University Scholarship, Saudi Arabia — CLOSED, next round not announced",
    institution: "King Abdulaziz University, Jeddah", country: "Saudi Arabia", region: "Gulf", level: "Bachelor / Master / PhD",
    subjects: ["All subjects"], scholarship: true, status: "closed",
    funding: "Fully funded external scholarships via the official Study in Saudi platform: stipend, arrival allowance, healthcare, accommodation subject to availability. Last window 16 Sep–6 Oct 2026, now closed; next round not announced.",
    ielts: "Sometimes", minMarks: null, budget: "Free to apply",
    deadline: null,
    deadlineNote: "CLOSED. Windows can be only about three weeks — keep documents ready and watch the Study in Saudi platform and KAU announcements.",
    eligibility: "Non-Saudi students outside Saudi Arabia; Master age ≤30, PhD ≤35, minimum 'Very Good' grade, IELTS 5 / TOEFL iBT 61 where required, two academic recommendations.",
    steps: ["Create Study in Saudi profile", "Choose KAU programme when window opens", "Upload attested documents and recommendations", "University then Ministry review"],
    url: "https://kau.edu.sa/en/page-legacy/international-student-scholarships", source: "kau.edu.sa (official)", lastChecked: "17 Dec 2026",
  },
  {
    id: "hkpfs-hongkong", title: "Hong Kong PhD Fellowship Scheme — CLOSED for 2027/28",
    institution: "Research Grants Council, Hong Kong", country: "Hong Kong", region: "Asia", level: "PhD",
    subjects: ["All subjects"], scholarship: true, status: "closed",
    funding: "Generous PhD fellowship at eight Hong Kong universities for outstanding students worldwide. 2027/28 initial applications closed 1 Dec 2026, 12:00 noon Hong Kong time. Next yearly call expected Sep 2027.",
    ielts: "Check programme", minMarks: null, budget: "Low",
    deadline: null,
    deadlineNote: "CLOSED. Two steps: initial application to RGC for a reference number, then full applications to up to two universities — both around 1 Dec.",
    eligibility: "Outstanding PhD applicants of any nationality meeting university admission requirements.",
    steps: ["Submit RGC initial application Sep–1 Dec", "Get HKPFS reference number", "Submit full applications to chosen universities", "Universities nominate to RGC"],
    url: "https://www.ugc.edu.hk/eng/rgc/funding_opport/hkpfs/call_letter.html", source: "ugc.edu.hk (official)", lastChecked: "17 Dec 2026",
  },
  {
    id: "world-in-serbia", title: "World in Serbia Scholarship — CLOSED, next call not announced",
    institution: "Ministry of Education, Serbia", country: "Serbia", region: "Europe", level: "Bachelor / Master / PhD",
    subjects: ["All subjects"], scholarship: true, status: "closed",
    funding: "Serbian language year, then degree in Serbian: tuition waived, dormitory, meals, health insurance, RSD 18,000/month. For Non-Aligned Movement countries including Pakistan, but your country authority must nominate you. 2026 call closed 1 Jun 2026.",
    ielts: "Check programme", minMarks: null, budget: "Free to apply",
    deadline: null,
    deadlineNote: "CLOSED. Serbia has no embassy in Pakistan — ask Serbia's Ministry of Education how Pakistani candidates are nominated before the next call.",
    eligibility: "Citizens of NAM member/observer states nominated by their competent authority; documents translated into English or Serbian.",
    steps: ["Confirm nomination route for Pakistan", "Prepare translated certified documents", "Submit online form and email scans to the ministry", "Final list announced by the ministry"],
    url: "https://prosveta.gov.rs/wp-content/uploads/2026/05/WORLD-IN-SERBIA-PROJECT-DESCRIPTION-2026-2027-2028.pdf", source: "prosveta.gov.rs (official)", lastChecked: "17 Dec 2026",
  },
  {
    id: "slovakia-nsp", title: "Slovakia National Scholarship Programme — Closed now — next window deadline 30 Apr 2027",
    institution: "SAIA / Ministry of Education, Slovakia", country: "Slovakia", region: "Europe", level: "Master / PhD",
    subjects: ["All subjects"], scholarship: true, status: "closed",
    funding: "Monthly scholarship for study/research stays at Slovak universities (mobility stay, not a full degree). Two deadlines yearly: 30 Apr and 31 Oct, 16:00 Bratislava time. Next: 30 Apr 2027 for 2027/28 stays; portal opens at least 6 weeks before.",
    ielts: "Check programme", minMarks: null, budget: "Free to apply",
    deadline: "2027-04-30",
    deadlineNote: "CLOSED NOW — next window deadline 30 April 2027, 16:00 CET (official scholarships.sk programme terms: deadlines 30 April and 31 October; re-verified 20 Dec 2026). This is the next actionable window, not an open-now call. You need a host institution acceptance letter; the original must reach SAIA by noon on the 3rd working day after the deadline.",
    eligibility: "International Master/PhD students, teachers, researchers and artists (not Slovak citizens) with a Slovak host institution.",
    steps: ["Find a Slovak host and get acceptance letter", "Apply online at scholarships.sk when portal opens", "Send original acceptance letter to SAIA on time", "Results before the stay"],
    url: "https://www.scholarships.sk/en/main/programme-terms-and-conditions/", source: "scholarships.sk (official NSP programme)", lastChecked: "20 Dec 2026",
  },
  {
    id: "swiss-excellence", title: "Swiss Government Excellence Scholarships 2027\u201328 — CLOSED for Pakistan (deadline was 31 Oct 2026)",
    institution: "Swiss Confederation / Federal Commission for Scholarships (FCS), via SERI (sbfi.admin.ch)", country: "Switzerland", region: "Europe", level: "Research Fellowship / PhD",
    subjects: ["All subjects"], scholarship: true, status: "closed",
    funding: "Monthly contribution CHF 2,450 for basic living expenses of one person (research, PhD and art scholarships; not a salary), plus compulsory health-insurance premiums for non-EU/EFTA holders, one-time CHF 600 rental-deposit grant, Half-Fare Travelcard and a return flight allowance for non-EU/EFTA holders (amount by country). Tuition/semester fees are NOT covered \u2014 holders pay them themselves (approx. CHF 600\u20132,000 per semester where charged). Postdoctoral scholarships are no longer awarded from 2027/28 (official sbfi.admin.ch FAQ).",
    ielts: "Check programme", minMarks: null, budget: "Check official site",
    deadline: "2026-10-31",
    deadlineNote: "CLOSED for Pakistan: the official sbfi.admin.ch Asia country list (checked 22 Dec 2026) shows Pakistan \u2014 call opened 20 August 2026, online application deadline 31 October 2026, 11:59 PM Swiss local time, scholarship types Research Fellowship and PhD only (no Arts type for Pakistan). That date has passed, so do not pay anyone promising a late place. The next cycle is not announced here \u2014 check the official country list again when sbfi.admin.ch publishes it; no next date is invented.",
    eligibility: "Postgraduate researchers in any discipline for research at a Swiss cantonal university, university of applied sciences, ETH Zurich/EPFL or an ETH Domain research institute. Prerequisite: an academic supervisor in Switzerland willing to direct and guide the proposed research. You must live in Switzerland (city/canton of the host institution); the amount covers one person only, no family allowances. Art scholarships (first Master\u2019s at a conservatory/art school) are for a limited country list and were not a Pakistan type in the 2027\u201328 Asia list.",
    steps: ["Wait for the next official call on sbfi.admin.ch and check Pakistan\u2019s types/deadline in the country PDF first", "Find a Swiss academic supervisor willing to back your research before applying", "Register and apply only via GO ESKAS (go.eskas.ch) \u2014 never by email or paper", "Budget for semester fees yourself; the scholarship does not cover tuition"],
    url: "https://www.sbfi.admin.ch/en/swiss-government-excellence-scholarships-at-a-glance", source: "sbfi.admin.ch (official at-a-glance page + Asia country PDF + FAQ)", lastChecked: "22 Dec 2026",
  },
  {
    id: "si-sweden-not-open", title: "SI Scholarship for Global Professionals, Sweden — NOT OPEN to Pakistan for 2027/28 (SI portal UPCOMING 8\u201324 Feb 2027 for eligible countries)",
    institution: "Swedish Institute", country: "Sweden", region: "Europe", level: "Master",
    subjects: ["Governance", "Public Health", "Entrepreneurship and Innovation", "STEM"], scholarship: false, status: "not-open-pakistan",
    funding: "WARNING: Pakistan, India and Nepal are NOT on the official 34 eligible-country list for 2027/28 — Bangladesh is the only South Asian country listed (si.se, re-verified 28 Dec 2026). Do not pay any agent, or a university fee, hoping for this scholarship from Pakistan. For eligible citizens only, SI states: full tuition paid to the university, SEK 12,000/month living allowance, one-time SEK 15,000 travel grant (SEK 10,000 for Armenia, Azerbaijan, Belarus, Georgia, Moldova, Ukraine); insurance and the University Admissions application fee are NOT covered.",
    ielts: "Check programme", minMarks: null, budget: "Check official site",
    deadline: "2027-02-24",
    deadlineChipLabel: "NOT OPEN to Pakistan — eligible countries: university application by 15 Jan 2027 first",
    warning: "PAKISTAN IS NOT ELIGIBLE for SI Global Professionals 2027/28 — only the 34 listed citizenships can apply. Eligible citizens: apply to a Swedish master's via University Admissions by 15 January 2027 FIRST, then the SI portal 8-24 February 2027 (closes 14:59 CET); results 22 April 2027. Work + leadership experience required (3,000 hours for most listed countries).",
    deadlineNote: "NOT OPEN to Pakistani citizens in this cycle — no exception or workaround. For ELIGIBLE countries only (official si.se key dates): Swedish master\u2019s applications via University Admissions 16 October 2026 \u2013 15 January 2027 (open now); SI scholarship portal UPCOMING 8\u201324 February 2027, closing 14:59 CET on 24 Feb; university admissions announcement 1 April 2027; SI scholarship announcement 22 April 2027. The 24 Feb date above is the eligible-country SI portal closing date, not an opening for Pakistan.",
    eligibility: "Citizens of the 34 listed countries only (Armenia, Azerbaijan, Bangladesh, Belarus, Bolivia, Brazil, Colombia, Ecuador, Egypt, Ethiopia, Georgia, Guatemala, Indonesia, Iraq, Jordan, Kenya, Liberia, Malaysia, Mexico, Moldova, Morocco, Nigeria, Peru, Philippines, Rwanda, Senegal, South Africa, Tanzania, Thailand, Uganda, Ukraine, Uzbekistan, Vietnam, Zambia) \u2014 Pakistan is not listed. Eligible applicants also need an eligible English-taught master\u2019s in Governance, Public Health, Entrepreneurship and Innovation or STEM, demonstrated work experience (at least 3,000 hours before Feb 2027 for most listed countries, incl. Bangladesh, from max 3 employers) and leadership experience.",
    steps: ["First check your citizenship on the official si.se eligible-country list", "If your country is Pakistan, India or Nepal: do not apply and do not pay anyone for this route", "Eligible citizens: apply to master\u2019s programmes via University Admissions by 15 Jan 2027, then submit on the SI portal 8\u201324 Feb 2027 yourself", "Check the official list again next cycle \u2014 countries can change between calls"],
    url: "https://si.se/en/apply/scholarships/swedish-institute-scholarships-for-global-professionals/", source: "si.se (official Global Professionals page, re-checked 28 Dec 2026: 34 eligible citizenships, Pakistan not listed; University Admissions to 15 Jan 2027, SI portal 8-24 Feb 2027 14:59 CET, results 22 Apr 2027)", lastChecked: "28 Dec 2026",
    medicalFields: ["Public Health & Epidemiology"], medicalNote: "Public Health is one of the four official SI study fields (si.se, checked 28 Dec 2026) \u2014 but Pakistan is not an eligible country this cycle, and admission/licence recognition must still be confirmed on the official programme page.",
  },
  {
    id: "si-pioneering-women-stem-not-open", title: "SI Pioneering Women in STEM, Sweden — NOT OPEN to Pakistan for 2027/28 (separate from Global Professionals)",
    institution: "Swedish Institute", country: "Sweden", region: "Europe", level: "Master",
    subjects: ["STEM"], scholarship: false, status: "not-open-pakistan",
    funding: "WARNING: this is a SEPARATE Swedish Institute scholarship for female citizens of only 10 countries \u2014 Bangladesh, Indonesia, Kenya, Malaysia, Nigeria, Philippines, Rwanda, South Africa, Thailand, Vietnam (si.se, re-checked 28 Dec 2026). Pakistan is NOT listed, so Pakistani women cannot apply in this cycle; do not pay anyone promising a place. For eligible citizens only, SI states full tuition, SEK 12,000/month and a one-time SEK 15,000 travel grant; insurance and the University Admissions fee are not covered.",
    ielts: "Check programme", minMarks: null, budget: "Check official site",
    deadline: "2027-02-24",
    deadlineChipLabel: "NOT OPEN to Pakistan — eligible women: university application by 15 Jan 2027 first",
    warning: "PAKISTAN IS NOT ELIGIBLE for SI Pioneering Women in STEM 2027/28 — only female citizens of Bangladesh, Indonesia, Kenya, Malaysia, Nigeria, Philippines, Rwanda, South Africa, Thailand and Vietnam. Eligible citizens: University Admissions by 15 January 2027 first, then SI portal 8-24 February 2027 (closes 14:59 CET).",
    deadlineNote: "NOT OPEN to Pakistan. For ELIGIBLE countries only (official si.se key dates): master\u2019s applications via University Admissions 16 October 2026 \u2013 15 January 2027; SI portal UPCOMING 8\u201324 February 2027, closing 14:59 CET on 24 Feb; admissions announcement 1 April 2027; SI announcement 22 April 2027. Do not merge this with Global Professionals above \u2014 different country list, women in STEM only.",
    eligibility: "Female citizens of the 10 listed countries only, applying to an eligible English-taught STEM master\u2019s, liable for tuition fees, with at least 3,000 hours of work experience before February 2027 (max 3 employers) plus leadership experience, and no previous SI scholarship or Swedish degree (official si.se). Pakistan is not listed.",
    steps: ["Check the official si.se 10-country list first", "If you are a citizen of Pakistan: do not apply or pay for this route this cycle", "Eligible citizens: University Admissions by 15 Jan 2027, then SI portal 8\u201324 Feb 2027 yourself", "Look at other verified routes instead"],
    url: "https://si.se/en/apply/scholarships/pioneeringwomeninstem/", source: "si.se (official Pioneering Women in STEM page, re-checked 28 Dec 2026: 10 eligible countries, Pakistan not listed; same key dates)", lastChecked: "28 Dec 2026",
  },
  {
    id: "banach-poland-not-open", title: "Banach NAWA Scholarship, Poland — NOT OPEN to Pakistan in latest call",
    institution: "NAWA, Poland", country: "Poland", region: "Europe", level: "Master",
    subjects: ["All subjects"], scholarship: false, status: "not-open-pakistan",
    funding: "WARNING: Pakistan was NOT among the 36 eligible countries in the 2026 Banach call (closed 8 May 2026). Do not pay anyone promising a Banach place from Pakistan. If Pakistan appears on a future official call, that is the day to move.",
    ielts: "Check programme", minMarks: null, budget: "Check official site",
    deadline: null,
    deadlineNote: "NOT OPEN to Pakistan in the latest call; 2027/28 call not announced.",
    eligibility: "Citizens of the 36 countries named in each call only.",
    steps: ["Check the official NAWA call country list", "Do not pay agents for this route", "Consider other verified routes"],
    url: "https://nawa.gov.pl/en/nawa/news/call-for-applications-banach-nawa-2026", source: "nawa.gov.pl (official)", lastChecked: "17 Dec 2026",
  },
  {
    id: "jj-wbgsp-2027", title: "Joint Japan/World Bank Graduate Scholarship (JJ/WBGSP) 2027 — UPCOMING windows, Pakistan eligible, admission first",
    institution: "World Bank / Government of Japan (JJ/WBGSP)", country: "Multiple countries — 44 participating master's programmes at 24 universities (U.S., Europe, Africa, Oceania, Japan)", region: "Global", level: "Master",
    subjects: ["Public Policy", "Economics", "Development Studies", "Public Health", "Environment", "Infrastructure", "Tax Policy"], scholarship: true, status: "upcoming",
    funding: "Official worldbank.org (re-verified 27 Dec 2026, unchanged): subject to available funding, scholarships for 44 Participating Master's Programs in 24 universities in the U.S., Europe, Africa, Oceania and Japan, in key development areas including economic policy management, tax policy and infrastructure management. A JJ/WBGSP scholarship provides tuition, a monthly living stipend, round-trip airfare, health insurance and a travel allowance. No stipend figure is shown here — the official main page read did not state an amount.",
    ielts: "Check programme", minMarks: null, budget: "Check official site",
    deadline: "2027-05-21",
    deadlineChipLabel: "Admission first — W1 closes 26 Feb 2027, W2 closes 21 May 2027",
    deadlineNote: "UPCOMING — two official application windows (worldbank.org, re-verified 27 Dec 2026, unchanged): Window #1 from 18 January to 26 February 2027, and Window #2 from 29 March to 21 May 2027 (the date above is the Window #2 closing date). You must apply in the window under which your target programme is listed — Window #1 programmes close 26 Feb 2027, so do not wait for May. ADMISSION FIRST: if you are not admitted to one of the 44 Participating Master's Programs, you are not eligible to apply for a JJ/WBGSP Scholarship in 2027. The application-form link is only communicated to candidates admitted unconditionally (except for finance) to a participating programme AND shortlisted as eligible by that university — there is no public link to apply through, and anyone selling one is cheating you.",
    eligibility: "Pakistan IS on the official JJ/WBGSP 2027 eligible-countries list (worldbank.org eligible-countries page, re-checked 24 Dec 2026). Open to citizens of the listed developing countries with relevant professional experience and a history of supporting their country's development efforts, applying to a master's degree programme in a development-related topic. After the degree, scholars commit to return to their home country. Exact experience/degree rules are in the official application guidelines for your window — read them on worldbank.org before spending money; no years-of-experience figure is claimed here because the 2027 main/eligible-countries pages read did not state one.",
    steps: ["Check Pakistan and your citizenship on the official 2027 eligible-countries list", "Choose only from the official 44 Participating Master's Programs list and note its window (1 or 2)", "Apply for admission to that programme yourself and contact the university about unconditional admission (except finance) + JJ/WBGSP shortlisting", "Only if the university shortlists you will you receive the JJ/WBGSP application link — submit yourself inside your window", "Never pay an agent for a JJ/WBGSP link or place"],
    warning: "ADMISSION FIRST — you cannot apply to the World Bank directly. The JJ/WBGSP application-form link is sent ONLY to candidates admitted unconditionally (except finance) to one of the 44 Participating Master\u2019s Programs AND shortlisted as eligible by that university. First get admission to a participating programme and ask that university; never pay an agent for a direct form/link.",
    url: "https://www.worldbank.org/en/programs/scholarships/jj-wbgsp", source: "worldbank.org (official JJ/WBGSP page + 2027 eligible-countries list, Pakistan listed; re-verified 27 Dec 2026)", lastChecked: "27 Dec 2026",
    medicalFields: ["Public Health & Epidemiology"], medicalNote: "Participating programmes include public-health master's (e.g. Johns Hopkins MPH, Leeds MPH International, KIT/VU Public Health and Health Equity — official 2027 participating list, checked 22 Dec 2026). This is NOT an MBBS/BDS or clinical-degree route; confirm your exact programme on the official list.",
  },
  {
    id: "adb-jsp", title: "ADB-Japan Scholarship Program (ADB-JSP) — OPEN via designated institutions, Pakistan eligible; deadline depends on the institution",
    institution: "Asian Development Bank + Government of Japan (27 designated institutions, 17 in Japan)", country: "Japan + Asia-Pacific designated institutions", region: "Asia", level: "Master",
    subjects: ["Economics", "Business", "Engineering", "Computer Science", "Environment", "Development Studies", "Public Policy", "Agriculture", "Health"], scholarship: true, status: "open",
    funding: "Official adb.org (checked 22 Dec 2026): full tuition fees, monthly subsistence allowance including housing, books and instructional materials, medical insurance and travel expenses; a special thesis-preparation grant may be available for research scholars. At Ritsumeikan Asia Pacific University (APU) the official 2027 Graduate Application Handbook states full admission fee + full tuition + monthly subsistence allowance of JPY 144,000 including housing (amount subject to change), books, medical insurance and economy airfare home–APU; initial period one year, second-year extension based on academic performance.",
    ielts: "Check programme", minMarks: null, budget: "Check official site",
    deadline: null,
    deadlineNote: "NO SINGLE ADB DEADLINE — the deadline depends on the designated institution you choose, so this listing deliberately shows no fixed date (official ADB institutions list, re-verified 26 Dec 2026). Apply to the institution, not to ADB, and start well before its intake. One institution example only: Ritsumeikan APU's own deadline is 8 January 2027, assessment and fee by 23:59 Japan time, no extension (official APU handbook, re-verified 26 Dec 2026) — that date belongs to APU alone, not to ADB-JSP as a whole. Request forms from, and send documents to, your chosen partner institution, which shortlists; ADB makes the final selection (adb.org). Per-institution deadlines vary (official ADB institutions list, re-verified 26 Dec 2026 — e.g. Hitotsubashi, International University of Japan and Kobe: early January; Keio science/technology: November; Institute of Science Tokyo: early April; Nagasaki: early April; United Nations University: early February; for Ritsumeikan APU the ADB list states only September intake / January deadline, no exact day), so check your exact institution on the official ADB institution list now. APU detail confirmed on the official APU 2027 Graduate Application Handbook (admissions.apu.ac.jp handbook, re-verified 24 Dec 2026): APU accepts ADB-JSP only for September 2027 enrollment (Graduate School of Asia Pacific Studies master's), first round 5 November 2026 has PASSED, remaining deadline 8 January 2027. APU handbook rules: deadlines will not be extended under any circumstances; your application is complete only after the fee is paid, the online application is submitted AND the online assessment is completed by 23:59 Japan time on the deadline day; credit-card fee payment cannot be accepted after 23:59 Japan time that day; the application fee cannot be waived (overseas applicants JPY 5,500 by credit card). APU recommends candidates in mid-March and ADB-JSP final results are decided by end of June (timing subject to change).",
    eligibility: "Pakistan IS on the official ADB-JSP citizenship list (adb.org, checked 22 Dec 2026). General requirements: national of an ADB borrowing member / Japanese ODA scholarship-eligible country; no dual citizenship of a developed country; admission to an approved master's course at a Designated Institution; bachelor's degree or equivalent with superior academic record; at least 2 years' full-time professional work experience after the degree; English proficiency; not more than 35 years old at application (waiver only in exceptional cases with Government of Japan endorsement); good health; agree to return and work in your home country for at least 2 years after studies; not ADB/designated-institution staff or close relatives; not living/working outside your home country; not already enrolled in a graduate programme. APU handbook adds: in principle no bachelor's/master's obtained outside your home country, no second master's, family income not over US$50,000/year and individual income not over US$25,000/year (income certificate if selected).",
    steps: ["Confirm your citizenship (Pakistan is listed) and 2+ years' work experience on the official adb.org page", "Pick a designated institution and approved master's from the official ADB institutions list — note ITS deadline, not a generic one", "Apply to the institution yourself, well before its intake, and ask to be considered for ADB-JSP inside that application (example only — APU: submit, pay the fee and complete the online assessment by 23:59 Japan time on 8 Jan 2027, no extension; every other institution has its own date)", "Institution shortlists, ADB selects finally — never pay anyone promising an ADB place", "Plan the 2-year return-home commitment honestly before applying"],
    url: "https://www.adb.org/work-with-us/careers/japan-scholarship-program/institutions", source: "adb.org (official institutions list — per-institution intake/deadline months, re-verified 26 Dec 2026; official programme page) + APU 2027 Graduate Application Handbook (official university, admissions.apu.ac.jp)", lastChecked: "26 Dec 2026",
  },
  {
    id: "vlir-belgium-not-open", title: "VLIR-UOS ICP Connect, Belgium — NOT OPEN to Pakistan for 2027/28 (call deadline 28 Feb 2027 for eligible countries only)",
    institution: "VLIR-UOS, Belgium", country: "Belgium", region: "Europe", level: "Bachelor / Master",
    subjects: ["All subjects"], scholarship: false, status: "not-open-pakistan",
    funding: "WARNING: Pakistan is NOT on the official 25 eligible-country list for 2027/28 (vliruos.be country list, re-verified 22 Dec 2026). Pakistani nationals cannot apply regardless of grades or experience, and there is no workaround — do not spend money preparing documents or pay anyone for this call. The 2027-2028 ICP Connect call is open only to nationals who also reside in one of the 25 listed countries.",
    ielts: "Check programme", minMarks: null, budget: "Check official site",
    deadline: "2027-02-28",
    deadlineNote: "NOT OPEN to Pakistan in this cycle — the 28 February 2027 date above is the eligible-country call/programme closing date, not an opening for Pakistan. For ELIGIBLE countries only: programme deadlines VARY and can be earlier than 28 Feb 2027 (official vliruos.be programme pages, checked 22 Dec 2026 — e.g. MSc Nutrition and Food Systems closes 28/02/27, while KU Leuven's official ICP Connect page gives 1 February 2027 for its programme), so eligible citizens must check their exact programme page. The country list is updated between calls — check vliruos.be again next cycle.",
    eligibility: "Nationals AND residents of the 25 listed countries only (official vliruos.be list): Benin, Burkina Faso, Burundi, Cameroon, DR Congo, Ethiopia, Guinea, Kenya, Madagascar, Mozambique, Niger, Senegal, South Africa, Tanzania, Uganda, Zimbabwe, Morocco, Palestine, Bolivia, Cuba, Ecuador, Peru, Indonesia, Philippines, Vietnam. Pakistan, India and Bangladesh are not listed. Official age limits for eligible candidates: bachelor/initial master not older than 35 on 1 January of the intake year (bachelor at least 19), advanced master not older than 45.",
    steps: ["Check your nationality on the official country list: https://www.vliruos.be/country-list-icp-scholarships", "If your country is Pakistan: do not apply and do not pay anyone for this route this cycle", "Eligible citizens: check your exact programme's own deadline on vliruos.be — it may close before 28 Feb 2027", "Look at other verified routes instead"],
    url: "https://www.vliruos.be/get-funded", source: "vliruos.be (official get-funded call page + country list + programme pages)", lastChecked: "22 Dec 2026",
  },
  {
    id: "manaaki-nz-not-open", title: "Manaaki New Zealand Scholarships — UPCOMING for eligible countries; NOT OPEN to Pakistan",
    institution: "Education New Zealand / MFAT", country: "New Zealand", region: "Oceania", level: "Bachelor / Master / PhD (levels vary by eligible country)",
    subjects: ["Recommended subjects vary by eligible country"], scholarship: false, status: "not-open-pakistan",
    funding: "WARNING: Pakistan, India and Bangladesh are NOT on the Manaaki eligible-country list. Eligible countries are the listed Pacific countries plus, in Asia, Cambodia, Indonesia, Lao PDR, Malaysia, Nepal, Philippines, Thailand, Timor-Leste and Viet Nam. Anyone selling a 'Manaaki / New Zealand government scholarship' place for Pakistan is cheating you. No stipend or tuition figure is shown here — eligible citizens must check current coverage on the official Manaaki pages.",
    ielts: "Check programme", minMarks: null, budget: "Check official site",
    deadline: "2027-03-31",
    deadlineNote: "UPCOMING for eligible countries only: the next tertiary round is expected to open 1 March 2027 and close 31 March 2027 (University of Otago official Manaaki page, checked 21 Dec 2026; confirm on nzscholarships.govt.nz before applying). This is NOT an opening for Pakistan, India or Bangladesh. Official Manaaki guidance warns the application system may close early for countries with a large volume of applications, so eligible citizens should apply as early as possible and not wait for 31 March.",
    eligibility: "Citizens of the eligible Pacific and Asian countries listed on the official Manaaki eligible-countries page only. Pakistan, India and Bangladesh are not listed, so citizens of those countries cannot apply in this round. Study level and recommended subjects vary by country — check your own country page officially.",
    steps: ["First check your citizenship on the official Manaaki eligible-countries page", "If your country is Pakistan, India or Bangladesh: do not apply and do not pay anyone for this route", "Eligible citizens: prepare early and apply yourself on the official Manaaki portal when it opens", "New Zealand university scholarships are a separate route — check each university's official page"],
    url: "https://www.nzscholarships.govt.nz/check-eligible-countries/", source: "nzscholarships.govt.nz (official eligible countries) + otago.ac.nz (official university 2027 dates)", lastChecked: "21 Dec 2026",
  },
  {
    id: "taiwan-icdf-not-open", title: "TaiwanICDF International Higher Education Scholarship 2027 — NOT OPEN TO PAKISTAN (Pakistan not in the official 52-country list)",
    institution: "TaiwanICDF", country: "Taiwan", region: "Asia", level: "Bachelor / Master / PhD (eligible countries only)",
    subjects: ["All subjects"], scholarship: false, status: "not-open-pakistan",
    funding: "WARNING — NOT OPEN TO PAKISTAN: the official 2027 TaiwanICDF guidebook (icdf.org.tw, checked 22 Dec 2026) lists exactly 52 beneficiary countries and Pakistan is NOT one of them, so Pakistani citizens cannot apply in this cycle and there is no workaround. Some aggregator sites wrongly say Pakistan is eligible — do not believe them and do not pay anyone for this route. For ELIGIBLE countries only, the guidebook says the scholarship helps with tuition/approved fees, a monthly living allowance by degree level, accommodation, insurance and eligible airfare (no monthly amount is printed in the guidebook, so none is claimed here); spouse/children costs are not covered.",
    ielts: "Check programme", minMarks: null, budget: "Check official site",
    deadline: "2027-03-15",
    deadlineNote: "NOT OPEN to Pakistan — the 15 March 2027 date is the eligible-country closing date, not an opening for Pakistan. For ELIGIBLE countries only (official 2027 guidebook): TaiwanICDF application period 1 December 2026–15 March 2027 for selected English-taught Bachelor/Master/PhD programmes (35 programmes listed), and you must ALSO complete your chosen university\u2019s separate admissions process — the two applications are separate and their deadlines may differ, so check your exact programme/university deadline. Bachelor\u2019s programmes are open only to citizens of Taiwan\u2019s diplomatic allies (marked * in the guidebook list). The guidebook says final eligibility is confirmed in the official 2027 announcement.",
    eligibility: "Citizens of the 52 listed beneficiary countries only (official guidebook, by region): Central America — Belize*, Guatemala*, Mexico; Caribbean — Haiti*, Saint Kitts and Nevis*, Saint Lucia*, Saint Vincent and the Grenadines*; South America — Argentina, Bolivia, Brazil, Colombia, Ecuador, Paraguay*, Peru, Uruguay; Europe — Albania, Bosnia and Herzegovina, Hungary, Kosovo, Latvia, Montenegro, North Macedonia, Poland, Serbia; Africa — Côte d\u2019Ivoire, Djibouti, Eswatini*, Ethiopia, Kenya, Senegal, South Africa, Somaliland, Tanzania, Uganda; Asia and Pacific — Fiji, India, Indonesia, Laos, Malaysia, Marshall Islands*, Myanmar, Palau*, Philippines, Sri Lanka, Thailand, Timor-Leste, Tuvalu*, Vietnam; Other — Jordan, Mongolia, Russia, Türkiye. Pakistan, Bangladesh and Nigeria do not appear. (* = diplomatic ally; Bachelor\u2019s only for * countries.)",
    steps: ["Check your citizenship against the official 52-country list in the guidebook linked here", "If your country is Pakistan: do not apply and do not pay anyone for this route this cycle", "Eligible citizens: apply to TaiwanICDF online 1 Dec 2026–15 Mar 2027 AND separately to your chosen university by its own deadline", "Look at other verified routes instead"],
    url: "https://www.icdf.org.tw/wSite/DownloadFile?type=attach&file=f1796733757690.pdf&realname=2027+TaiwanICDF+Scholarship+Application+Guidebook_v2.pdf", source: "icdf.org.tw (official 2027 TaiwanICDF Scholarship Application Guidebook)", lastChecked: "22 Dec 2026",
  },
  {
    id: "aus-sharjah-private", title: "American University of Sharjah (AUS) — Private university, President's Scholarship for students outside UAE",
    institution: "American University of Sharjah", sector: "private",
    country: "United Arab Emirates", region: "Gulf", level: "Bachelor / Master",
    subjects: ["Engineering", "Computer Science", "Business", "Arts"],
    scholarship: true,
    funding: "President's Scholarship (outside UAE): 100 percent of tuition and lab fees plus application fee waiver (official AUS scholarships page). Merit Scholarships cover 10 to 20 percent of tuition and lab fees. Full undergraduate tuition without scholarship: AED 110,876 per academic year (2026-2027, official tuition page). A discount is NOT fully funded.",
    ielts: "Required", minMarks: null, budget: "Check official site",
    deadline: "2027-04-01",
    deadlineNote: "President's Scholarship Fall 2027 application deadline: 1 April 2027 (official). You must first receive an AUS admission offer. IELTS 7.0 or TOEFL iBT 94 required for President's Scholarship applicants.",
    eligibility: "President's Scholarship is open to applicants who completed secondary education outside the UAE. AUS states it is licensed and accredited in the UAE and accredited in the USA (official FAQ).",
    steps: ["Create account on apply.aus.edu yourself", "Complete admission application and get an offer", "Then apply for President's Scholarship before 1 Apr 2027", "Verify HEC equivalence for your degree title", "Never pay an agent for AUS admission"],
    url: "https://www.aus.edu/admissions/financial-grants-and-scholarships",
    source: "aus.edu (official university)", lastChecked: "17 Dec 2026",
    tuitionNote: "Undergraduate tuition AED 55,438 per semester / AED 110,876 per year (2026-2027) before any scholarship; application fee AED 400 + 5% VAT (official).",
    recognitionNote: "Private, independent, non-profit university. Verify HEC Pakistan equivalence before paying any deposit.",
  },
  {
    id: "aub-beirut-private", status: "closed", title: "American University of Beirut (AUB) — Private university, CLOSED: freshman deadline 20 Dec 2026 has passed",
    institution: "American University of Beirut", sector: "private",
    country: "Lebanon", region: "Gulf", level: "Bachelor / Master",
    subjects: ["Business", "Engineering", "Arts", "Social Sciences"],
    scholarship: true,
    funding: "Freshman: SAT superscore above 1500 receives a 10% scholarship (official freshman page) — this is a discount, NOT fully funded. MBA estimated total tuition USD 44,784 (36 credits at USD 1,244/credit, official OSB page); merit scholarships/assistantships are partial and competitive.",
    ielts: "Check programme", minMarks: null, budget: "Check official site",
    deadline: "2026-12-20",
    deadlineNote: "CLOSED — regular freshman (and sophomore) admission Fall 2027-28 deadline was 20 December 2026 and has now passed (official AUB Apply as Freshman page; checked 21 Dec 2026). Next freshman cycle is not confirmed here — check AUB official deadlines. Do not pay anyone promising late entry. Graduate/MBA routes have their own dates on official AUB pages. Application fee was USD 50 non-refundable for that cycle.",
    eligibility: "Freshman applicants finishing 12 years of schooling; SAT route or without-SAT route per official page. Graduate routes have their own GPA/English rules. ELIGIBILITY WARNING — AUB Mastercard Foundation Scholars Program: AUB's official pages say it targets students from sub-Saharan Africa, Palestinian and Syrian refugees and needy Lebanese, so most other nationalities (including Pakistan) are generally NOT eligible. Check eligibility on the official AUB page before spending time or money on that programme.",
    steps: ["This freshman window is closed — check AUB official deadlines for the next cycle", "Before considering the Mastercard Foundation Scholars Program, check its target-group eligibility on the official AUB page", "Apply yourself only on official AUB admissions pages when a cycle is open", "Verify HEC equivalence for your degree title", "Never pay an agent for AUB admission"],
    url: "https://www.aub.edu.lb/admissions/Sophomore-freshmen/Pages/Apply-Freshmen.aspx",
    source: "aub.edu.lb (official university)", lastChecked: "21 Dec 2026",
    tuitionNote: "MBA USD 1,244 per credit, estimated total USD 44,784 before any aid (official). Undergraduate tuition: check official tuition calculator.",
    recognitionNote: "Private university. Verify HEC Pakistan equivalence and, for health degrees, PM&DC/council rules before paying.",
  },
  {
    id: "aub-mastercard-foundation", status: "closed", title: "AUB Mastercard Foundation Scholars Program — CLOSED / next cycle not confirmed, eligibility warning",
    institution: "American University of Beirut (AUB) + Mastercard Foundation", sector: "private",
    country: "Lebanon", region: "Gulf", level: "Master",
    subjects: ["All subjects"],
    scholarship: true,
    funding: "AUB official financing page: full tuition support, monthly stipend, medical insurance, housing, books and laptop, plus travel/flights for the target groups below. This is NOT open to everyone — read the eligibility warning first.",
    ielts: "Check programme", minMarks: null, budget: "Check official site",
    deadline: null,
    deadlineNote: "CLOSED / NOT CONFIRMED — no current-cycle application deadline was confirmed on the official AUB page checked 21 Dec 2026, and the next cycle is not confirmed. Do not pay anyone promising a place or a late entry; check the official AUB page for any new cycle announcement.",
    eligibility: "ELIGIBILITY WARNING: AUB's official pages say the programme targets academically promising, financially disadvantaged students from sub-Saharan Africa, Palestinian and Syrian refugees and needy Lebanese. Most other nationalities (including Pakistan) are generally NOT eligible. Check eligibility on the official AUB page before spending time or money.",
    steps: ["Check target-group eligibility on the official AUB page first", "If you are not in a target group, do not apply or pay anyone for this programme", "Watch the official AUB page for a next-cycle announcement", "Apply yourself only through official AUB channels if a cycle opens and you are eligible"],
    url: "https://www.aub.edu.lb/osb/MSBA/Pages/Financing.aspx",
    source: "aub.edu.lb (official university financing/scholarships)", lastChecked: "21 Dec 2026",
    recognitionNote: "Private university. Verify HEC Pakistan equivalence before paying any deposit.",
  },
];

export interface JobChannel {
  id: string;
  title: string;
  source: string;
  countries: string[];
  region: "Europe" | "Gulf" | "Asia" | "Global" | "North America" | "Oceania";
  trades: string[];
  salaryNote: string;
  how: string[];
  scamCheck: string;
  url: string;
  lastChecked: string;
  /** government = government/official route; private = private employer. Absent = government/official. */
  sector?: "government" | "private";
  employer?: string;
  skillLevel?: string;
  whoCanApply?: string;
  visaRoute?: string;
  costNote?: string;
  documents?: string;
  deadlineNote?: string;
  /** Short date-rule label for the Guide fact strip, Timeline line
   *  and self-tracking "Apply by" (29 Dec 2026): routes whose
   *  figures/length turn on a stated date (Germany/Netherlands
   *  2027 thresholds, UK Graduate application-date rule) show that
   *  rule instead of a generic "check official" timeline. Absent =
   *  no stated date rule; never invent one. */
  timelineLabel?: string;
  sponsorship?: string;
  /** Safety-critical warning rendered as its own bold alert on the
   *  Work card, Guide result and compare popup (same rule as
   *  StudyListing.warning) — e.g. a route Pakistan is not eligible
   *  for inside an otherwise open country route. */
  warning?: string;
}
export function jobSector(j: JobChannel): "government" | "private" { return j.sector ?? "government"; }

/* Work related-field expansion (owner order 27 Dec 2026, same rule
   as Study): exact work first, then every related job in the same
   work family, labelled "Related same-field" — never claimed as
   the exact work, and other families never shown for a chosen
   trade. "All trades" channels are general, shown after related. */
export const WORK_TRADE_FAMILIES: Record<string, string[]> = {
  construction: ["Construction Worker", "Steel Fixer", "Mason", "Scaffolder", "Cleaner", "Painter", "Manufacturing Worker", "Agriculture Worker", "Fisheries Worker"],
  driver: ["Driver"],
  skilled: ["Electrician", "Plumber", "Welder", "Technician", "Mechanic"],
  medical: ["Nurse", "Doctor"],
  it: ["IT", "Engineer"],
  chef: ["Chef", "Housekeeping"],
  other: ["All trades", "Security Guard", "Cleaner", "Housekeeping"],
};
/** Exact catalogue trades for each exact sub-trade choice.
 *  Empty = no catalogue channel lists this exact work by name
 *  (e.g. Pharmacist, Dentist, Sales): those users must only ever
 *  see "Related same-field" / "General channel" labels — a Doctor
 *  or All-trades channel is never their "Exact work" (27 Dec 2026
 *  honesty fix; related jobs still show via the family list). */
export const WORK_SUB_TRADE: Record<string, string[]> = {
  mason: ["Mason"], "steel-fixer": ["Steel Fixer"], scaffolder: ["Scaffolder"],
  painter: ["Painter"], labour: ["Construction Worker"],
  cleaner: ["Cleaner"], agriculture: ["Agriculture Worker"],
  electrician: ["Electrician"], plumber: ["Plumber"], welder: ["Welder"],
  mechanic: ["Mechanic"], technician: ["Technician"], hvac: [],
  nurse: ["Nurse"], doctor: ["Doctor"], dentist: [],
  "lab-tech": [], pharmacist: [], care: [],
  software: ["IT"], engineer: ["Engineer"], "data-ai": [],
  chef: ["Chef"], waiter: [], housekeeping: ["Housekeeping"],
  "hotel-desk": [], "car-driver": ["Driver"], "truck-driver": ["Driver"],
  "bus-driver": ["Driver"], delivery: ["Driver"],
  sales: [], office: [], security: ["Security Guard"],
  tailor: [], beauty: [], "other-work": [],
};
/** Same-family trades for one exact trade (itself included). */
export function workTradeFamily(trade: string): string[] {
  for (const family of Object.values(WORK_TRADE_FAMILIES)) {
    if (family.includes(trade)) return family;
  }
  return [trade];
}
export type JobMatchTier = "exact" | "related" | "general" | "none";
/** exact = channel lists the exact work chosen; related = channel
 *  lists related work in the same family only; general = "All
 *  trades" channel with no exact/related trade listed; none =
 *  another family, never shown for the chosen trade. */
export function jobMatchTier(j: JobChannel, exactTrades: string[], familyTrades: string[]): JobMatchTier {
  if (j.trades.some((tr) => exactTrades.includes(tr))) return "exact";
  if (j.trades.some((tr) => tr !== "All trades" && familyTrades.includes(tr))) return "related";
  if (j.trades.includes("All trades")) return "general";
  return "none";
}

export const JOB_CHANNELS: JobChannel[] = [
  {
    id: "beoe-foreign-jobs",
    title: "BEOE Foreign Jobs — Pakistan Government job list",
    source: "Bureau of Emigration & Overseas Employment (beoe.gov.pk)",
    countries: ["Saudi Arabia", "United Arab Emirates", "Qatar", "Bahrain", "Oman", "Kuwait", "Romania", "Japan"],
    region: "Gulf",
    trades: ["Construction Worker", "Steel Fixer", "Plumber", "Electrician", "Driver", "Welder", "Scaffolder", "Security Guard", "Cleaner", "Mason", "Painter", "Technician"],
    salaryNote: "Salary is printed on every official listing (e.g. SAR amounts for Saudi jobs). If an agent quotes a different salary, trust the BEOE listing.",
    how: ["Open the official BEOE Foreign Jobs list", "Search your trade and country", "Note the Permission No. and OEP licence number", "Verify the OEP licence is Valid on BEOE list", "Apply through that licensed OEP only — never an unlicensed middleman"],
    scamCheck: "Every real demand has a Permission Number (valid 120 days) and a licensed OEP. No permission number = do not pay.",
    url: "https://beoe.gov.pk/foreign-jobs?sort=salary_min&order=asc&page=302",
    lastChecked: CHECKED,
  },
  {
    id: "oec-jobs",
    title: "OEC — Overseas Employment Corporation (Government of Pakistan)",
    source: "OEC (oec.gov.pk)",
    countries: ["Saudi Arabia", "United Arab Emirates", "Qatar", "Bahrain", "Italy", "Japan", "Malaysia", "South Korea"],
    region: "Global",
    trades: ["Nurse", "Doctor", "Electrician", "Mason", "Technician", "Driver", "Mechanic", "Housekeeping", "Construction Worker", "IT"],
    salaryNote: "Salary and terms are in each official OEC advertisement. Registration/application on the OEC website is free; some postings mention a small bank challan (Rs. 500–1000) clearly in the ad — pay only that, via challan.",
    how: ["Create account on oec.gov.pk yourself", "Complete profile and upload documents", "Apply only to current listings that match you", "Generate PSID/challan only if the ad states it", "Never pay any person claiming to be OEC"],
    scamCheck: "OEC warns against unofficial websites/agents asking for money. Helpdesk UAN 0311-0011-632 (official FAQ).",
    url: "https://oec.gov.pk/faqs",
    lastChecked: CHECKED,
  },
  {
    id: "oec-eps-korea",
    title: "OEC EPS Korea — Government-to-Government worker programme",
    source: "OEC EPS (oec.gov.pk)",
    countries: ["South Korea"],
    region: "Asia",
    trades: ["Manufacturing Worker", "Construction Worker", "Agriculture Worker", "Fisheries Worker"],
    salaryNote: "Minimum ₩9,160 per hour stated on official EPS page. Contract terms are set by the EPS programme.",
    how: ["Register with OEC", "Pass EPS-TOPIK Korean language test (training at OEC centres)", "Pass skills test for your trade", "Submit medical, police clearance and documents", "Travel and start work under EPS contract"],
    scamCheck: "EPS is only through OEC. Anyone selling a Korea job outside EPS is a scam.",
    url: "https://oec.gov.pk/eps",
    lastChecked: CHECKED,
  },
  {
    id: "eures-europe",
    title: "EURES — Official European job vacancies",
    source: "European Commission EURES (eures.europa.eu)",
    countries: ["Germany", "Netherlands", "Italy", "Spain", "France", "Portugal", "Poland", "Romania"],
    region: "Europe",
    trades: ["Nurse", "Engineer", "IT", "Electrician", "Welder", "Driver", "Chef", "Technician", "Construction Worker"],
    salaryNote: "Salary/conditions are in each vacancy. EURES is free for jobseekers. Non-EU workers still need a work permit — employer must sponsor where required.",
    how: ["Search vacancies on EURES portal", "Check if the employer accepts non-EU applicants / sponsors permits", "Apply directly to employer with your CV", "Never pay for a job offer or permit", "Verify company on official registers before sending documents"],
    scamCheck: "Real employers do not ask workers to pay for jobs, permits or 'processing' to personal accounts.",
    url: "https://eures.europa.eu/jobseekers_en",
    lastChecked: CHECKED,
  },
  {
    id: "beoe-oep-list",
    title: "BEOE Licensed OEP List — verify any agent before paying",
    source: "BEOE (beoe.gov.pk)",
    countries: ["Saudi Arabia", "United Arab Emirates", "Qatar", "Bahrain", "Oman", "Kuwait"],
    region: "Gulf",
    trades: ["All trades"],
    salaryNote: "Licence list shows Valid / Invalid / Expired licences with expiry dates. Only deal with a Valid licence holder.",
    how: ["Ask the agent for OEPL licence number and office address", "Find it on the official BEOE OEP list", "Check status = Valid and expiry date", "Ask for the job Permission Number and match it on Foreign Jobs", "Get written receipt for every payment"],
    scamCheck: "Unlicensed recruiter = illegal recruitment. Walk away.",
    url: "https://beoe.gov.pk/list-of-oeps?amp%3Border=asc&%3Bpage=7&pe=all&show=active&sort=licence_valid.licence_num&direction=desc&page=12",
    lastChecked: CHECKED,
  },
  {
    id: "denmark-work-siri",
    title: "Denmark Work Permit (SIRI) — Pay Limit DKK 571,000/yr from 1 Jan 2027; new Collective Agreement Scheme (DKK 333,000) NOT open to Pakistan",
    source: "SIRI / New to Denmark (nyidanmark.dk — official Collective Agreement Scheme page, checked 28 Dec 2026); 2027 amounts announced by SIRI in December 2026 as reported by Deloitte Denmark and KPMG Denmark — confirm on the official application pages launching 1 Jan 2027",
    countries: ["Denmark"], region: "Europe",
    trades: ["All trades", "Engineer", "IT", "Technician", "Electrician", "Nurse", "Chef", "Construction Worker", "Driver", "Cleaner"],
    salaryNote: "Announced for 1 January 2027 (official SIRI application pages launch that day — confirm the amount there before applying; the official scheme page checked 28 Dec 2026 still states DKK 322,000 at 2026 level for the new scheme): Pay Limit Scheme and Fast Track pay-limit track at least DKK 571,000/year; Supplementary Pay Limit Scheme at least DKK 462,000/year. The NEW Collective Agreement Scheme (from 1 Jan 2027) allows at least DKK 333,000/year (2027 level) only with a SIRI-certified employer, a job covered by a collective agreement, and citizenship of one of 16 listed countries — Pakistan is NOT on that list, so this lower-salary route is NOT for Pakistani citizens. Other Denmark routes (Pay Limit, Supplementary Pay Limit, Fast Track, Positive Lists) stay open to Pakistanis who meet their own conditions.",
    how: ["First check your citizenship against the official scheme rules — the Collective Agreement Scheme is only for citizens of the 16 listed countries; Pakistan is not listed", "Find a real Danish employer offer that meets the salary threshold of your scheme (Pay Limit DKK 571,000 or Supplementary Pay Limit DKK 462,000 from 1 Jan 2027)", "For Fast Track / Collective Agreement routes, the employer must be SIRI-certified for that scheme before you can apply", "Create a case order ID and pay the SIRI fee (DKK 6,395 from 1 Jan 2027) only inside the official application", "Submit the application yourself on nyidanmark.dk with the signed contract and documents (official scheme pages launch 1 Jan 2027)", "Wait for the SIRI decision — do not travel to Denmark to work before your permit is granted"],
    scamCheck: "AGENT SCAM WARNING: any agent who asks a Pakistani citizen for money in the name of Denmark's Collective Agreement Scheme is cheating you — Pakistan is not on the 16-country list, so no agent can put you on that route. Nobody can sell a Danish job, employer certification or work permit.",
    url: "https://www.nyidanmark.dk/en-GB/News-Front-Page/2026/10/New-work-scheme-at-SIRI-per-1-January-2027",
    lastChecked: "28 Dec 2026",
    warning: "Collective Agreement Scheme (DKK 333,000/year from 1 Jan 2027) is ONLY for citizens of 16 listed countries — check your citizenship on the official list before paying anyone. PAKISTAN IS NOT ELIGIBLE for Denmark's new Collective Agreement Scheme — this lower-salary route (DKK 333,000/year from 1 Jan 2027) is only for citizens of 16 listed countries and Pakistan is not one of them. Any agent who asks a Pakistani citizen for money in the name of this scheme is cheating you — do not pay. Other Denmark work routes are NOT closed for Pakistan: the Pay Limit (DKK 571,000/year) and Supplementary Pay Limit (DKK 462,000/year) schemes from 1 Jan 2027 still apply if you have a real employer offer meeting the threshold.",
    skillLevel: "Salary-based permit schemes (the job offer decides)",
    whoCanApply: "Pay Limit / Supplementary Pay Limit / Fast Track / Positive List routes: anyone with a real Danish job offer meeting that scheme's salary and conditions. Collective Agreement Scheme (from 1 Jan 2027, DKK 333,000/year): citizens of ONLY these 16 countries — Albania, Australia, Brazil, Canada, China (including Hong Kong), India, Japan, Malaysia, Moldova, Montenegro, North Macedonia, Serbia, Singapore, Ukraine, United Kingdom and United States — with a SIRI-certified employer and a job covered by a collective agreement. Pakistan is not on this list.",
    visaRoute: "Residence and work permit via SIRI (Danish Agency for International Recruitment and Integration): Pay Limit Scheme, Supplementary Pay Limit Scheme, Fast Track Scheme, Positive Lists, and from 1 Jan 2027 the Collective Agreement Scheme for the 16 listed citizenships only.",
    costNote: "SIRI work-scheme application fee DKK 6,395 from 1 January 2027 (2026 fee DKK 6,810), paid only inside the official application with your case order ID. Never pay an agent for a Denmark job or permit. WARNING: the Collective Agreement Scheme (DKK 333,000/year) is only for citizens of 16 listed countries — check your citizenship on the official list before paying anyone. Pakistan is NOT eligible, and any agent asking a Pakistani citizen for money in that scheme's name is cheating you. Pay Limit / Fast Track DKK 571,000/year and Supplementary Pay Limit DKK 462,000/year routes stay open with a real employer offer.",
    documents: "Passport, signed employment contract / job offer stating salary and terms, qualification documents for the job, fee receipt with case order ID. Exact list on the official SIRI scheme page for your route.",
    deadlineNote: "No single deadline — apply after a real job offer. The new thresholds (DKK 571,000 / 462,000 / 333,000) and fee (DKK 6,395) apply from 1 January 2027, and the official Collective Agreement application pages launch on nyidanmark.dk on 1 January 2027.",
    sponsorship: "Employer offer required first — a real Danish employer must offer you the job; for Fast Track and Collective Agreement routes the employer must also be SIRI-certified for that scheme before you apply.",
  },
  {
    id: "germany-chancenkarte",
    title: "Germany Chancenkarte (Opportunity Card) — job search route",
    source: "Make it in Germany (Federal Government)",
    countries: ["Germany"], region: "Europe",
    trades: ["Engineer", "IT", "Nurse", "Technician", "Electrician", "All trades"],
    salaryNote: "No job guaranteed: 1-year card to search for qualified work. Proof of funds: blocked account at least €1,091/month (as of 2026, official) or declaration of commitment.",
    how: ["Check qualification recognition route", "If not fully recognised: score at least 6 points (language, experience, age, links)", "German A1 or English B2 minimum", "Arrange blocked account / commitment", "Apply via Consular Services Portal / German mission"],
    scamCheck: "Nobody can sell you points or a Chancenkarte. Recognition and language certificates must be real.",
    url: "https://www.make-it-in-germany.com/en/visa-recognition/opportunity-card",
    lastChecked: CHECKED,
  },
  {
    id: "germany-ausbildung",
    title: "Germany Ausbildung (vocational training) — verify current rules",
    source: "Make it in Germany / German missions",
    countries: ["Germany"], region: "Europe",
    trades: ["Nurse", "Electrician", "Technician", "Chef", "Construction Worker"],
    salaryNote: "Training salary and minimums change — blueprint figure €724/month minimum (2026) and German B1 to re-verify on official pages before relying on them.",
    how: ["Learn German to B1 (usually required)", "Find a real training contract with a German company", "Check recognition/visa requirements on official pages", "Apply for training visa at German mission"],
    scamCheck: "Never buy an Ausbildung contract. Verify the company and contract directly.",
    url: "https://www.make-it-in-germany.com/en/visa-recognition/skilled-immigration-act",
    lastChecked: CHECKED,
  },
  {
    id: "italy-flussi",
    title: "Italy Decreto Flussi — employer-filed work entry",
    source: "Italian Government (employer submits the application)",
    countries: ["Italy"], region: "Europe",
    trades: ["Construction Worker", "Agriculture Worker", "Driver", "Technician", "Cleaner"],
    salaryNote: "Quota-based and employer-filed: the Italian employer submits during the official window. Worker-paid 'Flussi slots' are a classic scam.",
    how: ["Find a real Italian employer willing to file", "Employer submits in the official Flussi window", "After nulla osta, apply for work visa at Italian consulate", "Never pay for a quota slot"],
    scamCheck: "If someone sells you a Flussi place for lakhs, walk away — only an employer can file.",
    url: "https://www.esteri.it/en/ministero/sportello_info/domandefrequenti/sezione_visti_entrare_in_italia/",
    lastChecked: CHECKED,
  },
  {
    id: "saudi-qiwa-check",
    title: "Saudi Arabia — verify offer on Qiwa / Musaned before paying",
    source: "Saudi official platforms (verify via employer)",
    countries: ["Saudi Arabia"], region: "Gulf",
    trades: ["All trades", "Construction Worker", "Driver", "Cleaner", "Technician"],
    salaryNote: "Your contract should match the Qiwa-documented contract; domestic work goes through Musaned. Salary in contract = salary you must receive via Wage Protection.",
    how: ["Ask employer/OEP for contract copy before payment", "Match salary, job title and employer name with BEOE permission", "After arrival, ensure Qiwa contract documentation", "Keep contract + payslips; complain via official channels if unpaid"],
    scamCheck: "Contract salary lower than agent promise = stop and re-verify before Protector.",
    url: "https://beoe.gov.pk/how-to-get-emigrants-protection",
    lastChecked: CHECKED,
  },
  {
    id: "uk-health-care-worker", title: "UK Health and Care Worker visa — doctors, nurses, health professionals",
    source: "GOV.UK (gov.uk)", countries: ["United Kingdom"], region: "Europe",
    trades: ["Nurse", "Doctor", "Technician", "All trades"],
    salaryNote: "Usually at least £25,000 a year or the going rate for the job, whichever is higher (GOV.UK). No Immigration Health Surcharge on this route.",
    how: ["Get a confirmed job offer from a Home Office approved employer", "Employer gives you a certificate of sponsorship", "Apply online on GOV.UK up to 3 months before start date", "Prove English and identity; decision usually within 3 weeks"],
    scamCheck: "No approved employer + no certificate of sponsorship = no visa. Never pay for a sponsorship certificate. Note: overseas care-worker recruitment rules have tightened — check exact eligibility on GOV.UK.",
    url: "https://www.gov.uk/health-care-worker-visa/print", lastChecked: "17 Dec 2026",
    skillLevel: "Skilled health professional", whoCanApply: "Qualified doctor, nurse, health professional or adult social care professional with a confirmed eligible job offer.",
    visaRoute: "Health and Care Worker visa (up to 5 years)", costNote: "Visa fee shown inside GOV.UK application; no healthcare surcharge on this route. Pay only on GOV.UK.",
    documents: "Passport, certificate of sponsorship, job offer, English proof, qualification/registration evidence, TB certificate where required.",
    deadlineNote: "No fixed deadline — apply after job offer, up to 3 months before start. Check official list.",
    sponsorship: "Sponsorship required — approved employer must sponsor you.",
  },
  {
    id: "uk-skilled-worker", title: "UK Skilled Worker visa — sponsored skilled jobs",
    source: "GOV.UK (gov.uk)", countries: ["United Kingdom"], region: "Europe",
    trades: ["Engineer", "IT", "Nurse", "Technician", "Chef", "All trades"],
    salaryNote: "Standard salary at least £41,700 a year or the going rate, whichever is higher (GOV.UK). Some discounted cases from £33,400; healthcare/education and Immigration Salary List rules differ.",
    how: ["Find a job with a licensed sponsor employer", "Check salary meets threshold and going rate", "Employer issues certificate of sponsorship", "Apply online on GOV.UK and prove English"],
    scamCheck: "Working without the correct work visa is illegal. Anyone selling a sponsor job or certificate is scamming you.",
    url: "https://www.gov.uk/skilled-worker-visa/print", lastChecked: "17 Dec 2026",
    skillLevel: "Skilled (degree-level, RQF 6+ for most new routes)", whoCanApply: "Skilled workers with a sponsored eligible job meeting salary and English rules.",
    visaRoute: "Skilled Worker visa", costNote: "Fee + Immigration Health Surcharge shown inside GOV.UK application. Pay only on GOV.UK.",
    documents: "Passport, certificate of sponsorship, English proof, funds evidence where required, TB certificate where required.",
    deadlineNote: "No fixed deadline — depends on job offer. Check official list.",
    sponsorship: "Sponsorship required — licensed sponsor employer only.",
  },
  {
    id: "uk-graduate-visa", title: "UK Graduate visa — 18 months from 1 Jan 2027 for bachelor's/master's (2 years if you apply by 31 Dec 2026; PhD 3 years)",
    source: "GOV.UK (gov.uk)", countries: ["United Kingdom"], region: "Europe",
    trades: ["All trades"],
    salaryNote: "No job offer or salary threshold: apply by 31 Dec 2026 for 2 years, or from 1 Jan 2027 for 18 months (bachelor's/master's/other eligible non-doctoral) or 3 years (PhD/doctorate). The application date decides the length — not your graduation date and not the decision date.",
    how: ["Be in the United Kingdom on a Student visa (or Tier 4) and successfully complete an eligible course with a licensed sponsor that has a track record of compliance", "Wait until your education provider has told the Home Office you successfully completed the course — you do not have to wait for graduation or a certificate", "Apply online yourself on GOV.UK before your Student visa expires: on or before 31 Dec 2026 for 2 years, or on or after 1 Jan 2027 for 18 months (bachelor's/master's/other eligible non-doctoral) or 3 years (PhD/doctorate)", "Pay the £937 application fee plus the Immigration Health Surcharge on GOV.UK, prove your identity, and usually get a decision within 8 weeks"],
    scamCheck: "Nobody can sell you a Graduate visa, a longer stay, or a place on a 'high-compliance university' list. The Budget announcement about 2 years for graduates of high-compliance universities is not in the Immigration Rules yet — do not pay anyone who promises it.",
    url: "https://www.gov.uk/graduate-visa", lastChecked: "29 Dec 2026",
    warning: "APPLICATION DATE DECIDES THE LENGTH — not your graduation date and not the decision date: apply on or before 31 Dec 2026 and the Graduate visa lasts 2 years; apply on or after 1 Jan 2027 and a bachelor's, master's or other eligible non-doctoral course gives 18 months, while a PhD or other doctorate gives 3 years. The Budget announcement about 2 years for graduates of high-compliance universities is NOT in the Immigration Rules yet — it is not promised and you must not plan on it.",
    skillLevel: "Degree level — eligible course completed in the United Kingdom", whoCanApply: "People in the United Kingdom on a Student visa (or Tier 4) who successfully completed an eligible course (usually a bachelor's degree, master's degree, PhD/doctorate or other eligible course) with a licensed sponsor with a track record of compliance, and whose provider has told the Home Office they completed it. Apply before the Student visa expires.",
    visaRoute: "Graduate visa: 2 years if you apply on or before 31 Dec 2026; 18 months from 1 Jan 2027 for bachelor's/master's/other eligible non-doctoral courses; 3 years for a PhD/doctorate. It cannot be extended.",
    costNote: "Application fee £937 plus Immigration Health Surcharge: £2,070 for 2 years (apply by 31 Dec 2026), £1,552.50 for 18 months (apply from 1 Jan 2027), £3,105 for 3 years (PhD/doctorate). Pay only on GOV.UK.",
    documents: "Valid passport or travel document, CAS reference number from your Student visa application, identity proof via the UK Immigration ID Check app or a UKVCAS service point; scholarship/sponsorship approval letter only where it applies.",
    deadlineNote: "Apply before your Student visa expires. Length by application date: on or before 31 Dec 2026 = 2 years; on or after 1 Jan 2027 = 18 months for bachelor's/master's/other eligible non-doctoral courses, 3 years for a PhD/doctorate. The application date decides — not graduation or decision date.",
    timelineLabel: "Apply by 31 Dec 2026 for 2 years; from 1 Jan 2027: 18 months (PhD 3 years)",
    sponsorship: "No employer sponsorship needed — you apply yourself on GOV.UK after completing an eligible course.",
  },
  {
    id: "nhs-jobs", title: "NHS Jobs — official UK health service vacancies",
    source: "NHS Jobs (jobs.nhs.uk)", countries: ["United Kingdom"], region: "Europe",
    trades: ["Nurse", "Doctor", "Technician", "Cleaner", "All trades"],
    salaryNote: "Salary is printed on every advert. EXAMPLE ONLY (checked 17 Dec 2026, that advert was due to close 29 Dec 2026 — it may now be closed and is NOT a live vacancy): Registered Nurse Band 5, £32,073–£39,043 a year. Always check NHS Jobs (jobs.nhs.uk) for live adverts, current salary and closing date before applying.",
    how: ["Search live vacancies on jobs.nhs.uk", "Read salary, closing date and registration requirements", "Check the advert says Skilled Worker sponsorship applications are welcome", "Apply yourself on NHS Jobs — never through an agent"],
    scamCheck: "NHS never charges you for a job. UK professional registration (e.g. NMC) is required for clinical roles.",
    url: "https://www.jobs.nhs.uk/candidate/search/results?distance=20&language=", lastChecked: "17 Dec 2026",
    skillLevel: "Health professional / support", whoCanApply: "Health workers meeting the advert's registration and experience rules.",
    visaRoute: "Health and Care Worker / Skilled Worker where the advert offers sponsorship",
    costNote: "Applying is free. Visa costs only on GOV.UK after a real offer.",
    documents: "CV/application form, qualification and registration evidence, references, passport.",
    deadlineNote: "Each advert has its own closing date — example adverts expire; check the live official list on jobs.nhs.uk.",
    sponsorship: "Only where the advert states sponsorship is welcome — read every advert.",
  },
  {
    id: "canada-jobbank-lmia", title: "Canada Job Bank + LMIA — employer-supported work permits",
    source: "Government of Canada (canada.ca / jobbank.gc.ca)", countries: ["Canada"], region: "North America",
    trades: ["Construction Worker", "Driver", "Chef", "Technician", "Nurse", "IT", "Engineer", "All trades"],
    salaryNote: "Employer must pay at least the Job Bank median/prevailing wage for the occupation and location (official LMIA pages). Salary is in each job posting.",
    how: ["Search Job Bank and filter for jobs open to foreign workers / LMIA", "Employer usually needs a Labour Market Impact Assessment (LMIA)", "Get a real job offer and LMIA number", "Apply for work permit yourself on canada.ca"],
    scamCheck: "Job Bank is a job list, not a work permit. Many jobs are only for Canadians/authorized workers. Never pay for an LMIA.",
    url: "https://www.canada.ca/en/employment-social-development/services/foreign-workers/median-wage/high.html", lastChecked: "17 Dec 2026",
    skillLevel: "All skill levels (stream depends on wage)", whoCanApply: "Workers with a real Canadian job offer where the employer completes LMIA requirements.",
    visaRoute: "Temporary Foreign Worker Program work permit (high-wage up to 3 years; low-wage rules restricted)",
    costNote: "Work-permit and biometrics fees shown on canada.ca. Employer pays LMIA processing — workers must not pay for a job.",
    documents: "Passport, job offer, LMIA letter, qualifications/experience, police/medical where required.",
    deadlineNote: "No fixed deadline — check official list and LMIA validity.",
    sponsorship: "Employer support (LMIA) usually required.",
  },
  {
    id: "nz-aewv", title: "New Zealand Accredited Employer Work Visa (AEWV)",
    source: "Immigration New Zealand (immigration.govt.nz)", countries: ["New Zealand"], region: "Oceania",
    trades: ["Construction Worker", "Driver", "Chef", "Technician", "Nurse", "Engineer", "All trades"],
    salaryNote: "Pay is in each job offer; employer must be accredited and pass a job check. Recruitment costs are paid by the employer (official).",
    how: ["Find a job with an accredited employer", "Employer passes job check and invites you to apply", "Apply for AEWV online yourself", "Prove experience/qualification: usually 3 years relevant experience or NZQCF Level 4+ qualification unless exempt"],
    scamCheck: "Seasonal RSE route is for eligible Pacific nations — not Pakistan. Never pay recruitment costs the employer must pay.",
    url: "https://www.immigration.govt.nz/work/for-employers/hiring-people-from-overseas/hiring-people-from-overseas-not-in-new-zealand/hiring-migrants-for-202425-seasonal-peaks/", lastChecked: "17 Dec 2026",
    skillLevel: "Skilled / experienced worker", whoCanApply: "Workers invited by an accredited employer after a job check.",
    visaRoute: "Accredited Employer Work Visa (up to 5 years most roles; 3 years for lower skill levels)",
    costNote: "Worker visa fee NZD 1,540 stated in official comparison table; employer job-check fee NZD 735. Verify before paying.",
    documents: "Passport, job offer/invitation, experience/qualification evidence, health/character documents.",
    deadlineNote: "No fixed deadline — depends on employer job check. Check official list.",
    sponsorship: "Accredited employer sponsorship required.",
  },
  {
    id: "japan-ssw", title: "Japan Specified Skilled Worker (SSW) — skills + Japanese tests",
    source: "Government of Japan SSW portal (ssw.go.jp)", countries: ["Japan"], region: "Asia",
    trades: ["Construction Worker", "Technician", "Cleaner", "Chef", "Nurse", "All trades"],
    salaryNote: "Salary is in the employment contract with the Japanese accepting organization. Check the contract before signing.",
    how: ["Pass the skills test for your field", "Pass JFT-Basic or JLPT N4+ Japanese (nursing care has an extra Japanese test)", "Sign contract with a Japanese employer", "Certificate of Eligibility is applied for in Japan (1–3 months), then visa at Japanese mission"],
    scamCheck: "Official portal lists 19 SSW(i) fields; Food Service Industry is not accepting new applications at this time. Check current test schedule officially — past dates are not upcoming.",
    url: "https://www.ssw.go.jp/en/about/step/", lastChecked: "17 Dec 2026",
    skillLevel: "Skilled worker (test-based)", whoCanApply: "Workers who pass field skills test + Japanese language test and get a contract.",
    visaRoute: "Specified Skilled Worker (i) status of residence",
    costNote: "Test and visa fees shown on official test/mission pages. Never pay an agent for a contract.",
    documents: "Passport, skills test pass, Japanese test pass, employment contract, medical where required.",
    deadlineNote: "Test dates change — check official schedule.",
    sponsorship: "Japanese employer (accepting organization) required.",
  },
  {
    id: "malaysia-employment-pass", title: "Malaysia Employment Pass — professional / IT jobs (employer applies)",
    source: "Malaysia ESD / MYXpats (esd.imi.gov.my)", countries: ["Malaysia"], region: "Asia",
    trades: ["IT", "Engineer", "Technician", "All trades"],
    salaryNote: "Salary is in the employer offer and must meet Employment Pass category rules — check official ESD guidance.",
    how: ["Get a job offer from a Malaysian company", "Company must be registered with ESD and applies for your pass", "You cannot apply for your own Employment Pass", "Enter Malaysia only after pass approval"],
    scamCheck: "Expatriates cannot apply for their own immigration passes (official FAQ). Malaysia domestic-helper approved-country list does not include Pakistan — do not buy that route.",
    url: "https://esd.imi.gov.my/portal/faq/myxpats/index.php?query", lastChecked: "17 Dec 2026",
    skillLevel: "Professional / skilled", whoCanApply: "Professionals hired by an ESD-registered Malaysian company.",
    visaRoute: "Employment Pass via MYXpats/ESD",
    costNote: "Pass fees are handled through the employer/ESD process — verify officially, never pay a middleman.",
    documents: "Passport, degree/experience evidence, employment contract, company documents (employer side).",
    deadlineNote: "No fixed deadline — employer-led. Check official list.",
    sponsorship: "Employer sponsorship required.",
  },
  {
    id: "uae-mohre", title: "UAE MOHRE work permit — employer recruits from outside UAE",
    source: "UAE Ministry of Human Resources (mohre.gov.ae)", countries: ["United Arab Emirates"], region: "Gulf",
    trades: ["Construction Worker", "Driver", "Cleaner", "Technician", "Chef", "Security Guard", "All trades"],
    salaryNote: "Salary must match your signed job offer/contract. Official guidance: recruitment, travel and residency costs are borne by the employer.",
    how: ["Get a signed job offer from a licensed UAE establishment", "Employer applies for work permit through MOHRE (worker must be 18+)", "Verify offer/contract details before Protector in Pakistan", "Keep your signed offer copy; MOHRE call centre 600590000"],
    scamCheck: "Working without a work permit is illegal. If contract salary is lower than the agent promise, stop and re-verify.",
    url: "https://mohre.gov.ae/en/services/recruiting-a-worker-from-overseas-2022", lastChecked: "17 Dec 2026",
    skillLevel: "All skill levels", whoCanApply: "Workers aged 18+ recruited by a UAE establishment with quota/licence.",
    visaRoute: "MOHRE work permit (2 years) + residence process",
    costNote: "Official employer service fees listed by MOHRE (application 50; issuance by category). Worker should not pay recruitment costs.",
    documents: "Passport, signed offer/contract, photo, medical, Protector documents in Pakistan.",
    deadlineNote: "No fixed deadline — employer-led. Check official list.",
    sponsorship: "UAE employer sponsorship required.",
  },
  {
    id: "germany-blue-card", title: "Germany EU Blue Card — €53,100/year from 1 Jan 2027 (reduced €48,108.60)",
    source: "Make it in Germany (Federal Government)", countries: ["Germany"], region: "Europe",
    trades: ["Engineer", "IT", "Doctor", "Technician"],
    salaryNote: "From 1 Jan 2027: €53,100/year gross standard; €48,108.60/year reduced for shortage occupations, recent graduates (degree within 3 years) and qualifying IT specialists, with Federal Employment Agency approval. 2026 figures were €50,700/year standard and €45,934.20/year reduced — do not plan a 2027 application on the old 2026 figures.",
    how: ["Get a qualified job offer in Germany paying at least the threshold for your case (€53,100/year standard, or €48,108.60/year reduced, from 1 Jan 2027)", "Prove recognised academic/comparable qualification (reduced rate: shortage occupation, degree within the last 3 years, or qualifying IT specialist — Federal Employment Agency approval applies)", "Apply for EU Blue Card visa at German mission / Consular Services Portal", "Register and get residence permit after arrival"],
    scamCheck: "Nobody can sell you a Blue Card or a fake degree recognition. Salary in contract must meet the official threshold — from 1 Jan 2027 that is €53,100/year standard or €48,108.60/year reduced, not the old 2026 figures.",
    url: "https://www.make-it-in-germany.com/en/visa-recognition/visa-types/eu-blue-card", lastChecked: "29 Dec 2026",
    warning: "2027 SALARY THRESHOLDS: from 1 Jan 2027 the Germany EU Blue Card needs €53,100/year gross (standard) or €48,108.60/year (reduced: shortage occupations, recent graduates whose degree is within 3 years, and qualifying IT specialists, with Federal Employment Agency approval). The 2026 figures (€50,700 / €45,934.20) are old — a contract that only meets the 2026 figure does not meet the 2027 threshold.",
    skillLevel: "Highly qualified / degree level", whoCanApply: "Graduates with recognised qualification and a qualified German job offer paying at least €53,100/year gross from 1 Jan 2027, or €48,108.60/year on the reduced rate (shortage occupation, degree within 3 years, or qualifying IT specialist, with Federal Employment Agency approval).",
    visaRoute: "EU Blue Card residence permit",
    costNote: "National visa fee normally €75 (verify on German mission page). The €53,100 / €48,108.60 from 1 Jan 2027 is the gross salary your contract must pay you — it is not a fee you pay anyone.",
    documents: "Passport, degree + recognition evidence, job contract stating gross salary, health insurance, photos.",
    deadlineNote: "No fixed deadline — job-offer based. Salary thresholds from 1 Jan 2027: €53,100/year standard, €48,108.60/year reduced (2026 figures were €50,700 / €45,934.20).",
    timelineLabel: "2027 thresholds from 1 Jan 2027: €53,100 / €48,108.60",
    sponsorship: "German employer job offer required.",
  },
  {
    id: "ireland-critical-skills", title: "Ireland Critical Skills Employment Permit",
    source: "Government of Ireland (enterprise.gov.ie)", countries: ["Ireland"], region: "Europe",
    trades: ["IT", "Engineer", "Nurse", "Doctor", "Technician"],
    salaryNote: "From 1 Mar 2026: Critical Skills list jobs with relevant degree minimum €40,904; recent graduates €36,848; other eligible jobs over €68,911 (official).",
    how: ["Get an eligible job offer in Ireland", "Apply for Critical Skills Employment Permit at least 12 weeks before start", "Processing fee €1,000 (official)", "Then apply for entry visa/residence as required"],
    scamCheck: "If the employer applies, they may not deduct permit application charges from you (official).",
    url: "https://enterprise.gov.ie/en/what-we-do/workplace-and-skills/employment-permits/permit-types/critical-skills-employment-permit/critical-skills-employment-permits.html", lastChecked: "17 Dec 2026",
    skillLevel: "Highly skilled", whoCanApply: "Skilled workers with an eligible Irish job offer meeting salary rules.",
    visaRoute: "Critical Skills Employment Permit",
    costNote: "Permit processing fee €1,000 stated officially. Verify before paying.",
    documents: "Passport, job offer/contract, degree/qualification evidence, employer details.",
    deadlineNote: "Apply at least 12 weeks before proposed start (official).",
    sponsorship: "Irish employer job offer required.",
  },
  {
    id: "netherlands-hsm", title: "Netherlands Highly Skilled Migrant / EU Blue Card — 2027 salary criteria from 1 Jan 2027",
    source: "IND Netherlands (ind.nl)", countries: ["Netherlands"], region: "Europe",
    trades: ["IT", "Engineer", "Technician", "Doctor"],
    salaryNote: "From 1 Jan 2027, gross per month without holiday allowance: Highly Skilled Migrant €6,168 (age 30+), €4,523 (under 30), €3,241 reduced; EU Blue Card €6,168, reduced €4,935. Your application date decides which year's figures apply. 2026 figures were: Highly Skilled Migrant €5,942 (30+), €4,357 (under 30), €3,122 reduced; EU Blue Card €5,942, reduced €4,754 (official IND).",
    how: ["Get a job with a recognised sponsor employer in the Netherlands paying at least the salary criterion for your case", "Check your application date: applications from 1 Jan 2027 use the 2027 figures (€6,168 / €4,523 / €3,241 Highly Skilled Migrant; €6,168 / €4,935 EU Blue Card, gross per month without holiday allowance)", "Employer applies to IND for your residence permit", "Collect MVV/entry visa if required", "Register in the Netherlands after arrival"],
    scamCheck: "Only recognised sponsors can hire Highly Skilled Migrants. A random company promising this visa is a red flag. From 1 Jan 2027 the contract salary must meet the 2027 criteria — the old 2026 figures no longer apply to new applications.",
    url: "https://ind.nl/en/required-amounts-income-requirements", lastChecked: "29 Dec 2026",
    warning: "APPLICATION DATE DECIDES THE FIGURES: Netherlands applications from 1 Jan 2027 use the 2027 gross monthly salary criteria without holiday allowance — Highly Skilled Migrant €6,168 (age 30+), €4,523 (under 30), €3,241 reduced; EU Blue Card €6,168, reduced €4,935. The 2026 figures (€5,942 / €4,357 / €3,122 and €5,942 / €4,754) are old and do not apply to a 2027 application.",
    skillLevel: "Highly skilled", whoCanApply: "Highly skilled workers hired by a recognised Dutch sponsor at market-rate salary meeting the criterion for their case (from 1 Jan 2027: €6,168/month age 30+, €4,523 under 30, €3,241 reduced; EU Blue Card €6,168, reduced €4,935 — gross, without holiday allowance).",
    visaRoute: "Highly Skilled Migrant / EU Blue Card residence permit",
    costNote: "IND application fee €438 from 1 Jan 2027 for Highly Skilled Migrant / EU Blue Card (2026 fee €423) — verify on ind.nl; sponsor usually handles the application. The salary criteria are pay your contract must give you, not a fee you pay.",
    documents: "Passport, employment contract stating gross monthly salary, degree evidence, employer sponsor details.",
    deadlineNote: "No fixed deadline — employer-led. Your application date decides the year's salary figures: from 1 Jan 2027 use €6,168 / €4,523 / €3,241 (Highly Skilled Migrant) and €6,168 / €4,935 (EU Blue Card); 2026 figures were €5,942 / €4,357 / €3,122 and €5,942 / €4,754.",
    timelineLabel: "Application date decides: 2027 figures from 1 Jan 2027",
    sponsorship: "Recognised sponsor employer required.",
  },
  {
    id: "australia-skills-in-demand", title: "Australia Skills in Demand visa (subclass 482)",
    source: "Australian Home Affairs (immi.homeaffairs.gov.au)", countries: ["Australia"], region: "Oceania",
    trades: ["Engineer", "IT", "Nurse", "Chef", "Technician", "Construction Worker"],
    salaryNote: "Salary is in the nominated job and must meet Australian market/award rules. Check the official visa page for your occupation.",
    how: ["Get nominated by an approved Australian employer for an eligible occupation", "Prove skills and at least 12 months work experience in the occupation/related field", "Apply online in ImmiAccount yourself", "Complete health/character checks if asked"],
    scamCheck: "Only a real work permit allows work. Never pay for a nomination or a fake job offer.",
    url: "https://immi.homeaffairs.gov.au/employer-subsite/Pages/compare-sponsored-skilled-visa-options.aspx", lastChecked: "17 Dec 2026",
    skillLevel: "Skilled", whoCanApply: "Skilled workers nominated by an Australian employer in an eligible occupation.",
    visaRoute: "Skills in Demand visa subclass 482 (generally 1–4 years)",
    costNote: "Visa charge shown on official Home Affairs page/estimator. Pay only in ImmiAccount.",
    documents: "Passport, nomination, skills/experience evidence, English evidence where required, health/character documents.",
    deadlineNote: "No fixed deadline — nomination based. Check official list.",
    sponsorship: "Australian employer sponsorship/nomination required.",
  },
  {
    id: "qatar-work-rp", title: "Qatar work residence permit — employer-led, contract attestation",
    source: "Hukoomi Qatar (hukoomi.gov.qa)", countries: ["Qatar"], region: "Gulf",
    trades: ["Construction Worker", "Driver", "Cleaner", "Technician", "Security Guard", "All trades"],
    salaryNote: "Salary must match your attested contract. You can review the contract in several languages and approve/reject it (official Hukoomi service).",
    how: ["Get a job offer from a Qatari employer", "Employer handles work residence permit paperwork", "Review and attest your contract (service fee QR 60 stated officially)", "Complete Protector process in Pakistan before travel"],
    scamCheck: "Never travel to work without a real work permit. Family residence needs authenticated marriage/birth certificates and employer NOC/salary certificate.",
    url: "https://hukoomi.gov.qa/en/articles/residence-and-work-permits", lastChecked: "17 Dec 2026",
    skillLevel: "All skill levels", whoCanApply: "Workers hired by a Qatari employer who completes RP paperwork.",
    visaRoute: "Work Residence Permit (temporary visa converted to RP)",
    costNote: "Contract attestation fee QR 60 (official). Other government fees via employer/official channels.",
    documents: "Passport, employment contract, medical, police clearance where required, Protector documents.",
    deadlineNote: "No fixed deadline — employer-led. Check official list.",
    sponsorship: "Qatari employer sponsorship required.",
  },
  {
    id: "romania-work-visa", title: "Romania WorkinRomania D/AM1 & D/AM2 work visas (2026)",
    source: "Romanian Government hub (hub.mai.gov.ro)", countries: ["Romania"], region: "Europe",
    trades: ["Construction Worker", "Driver", "Cleaner", "Technician", "Chef", "All trades"],
    salaryNote: "Salary is in the firm job offer/contract (Romanian + worker language/international language). Verify minimums on the official page.",
    how: ["Get a firm job offer from a Romanian employer", "Employer or authorised placement agency submits single application via WorkinRomania", "Worker does not submit alone", "Apply for work visa after approval"],
    scamCheck: "If an agent in Pakistan sells a Romania slot without a real employer application, walk away and verify BEOE permission/licence.",
    url: "https://hub.mai.gov.ro/workinro/default/vize-si-sedere?lang=en&utm", lastChecked: "17 Dec 2026",
    skillLevel: "Worker / seasonal / permanent", whoCanApply: "Workers with a firm Romanian job offer filed by employer/authorised agency.",
    visaRoute: "D/AM1 / D/AM2 long-stay work visa",
    costNote: "Official fees shown in WorkinRomania process. Never pay for a quota slot.",
    documents: "Passport, job offer/contract, qualifications/experience, medical/police where required.",
    deadlineNote: "Employer-filed windows — check official list.",
    sponsorship: "Romanian employer/agency filing required.",
  },
  {
    id: "croatia-work-permit", title: "Croatia stay and work permit — employer + labour-market test",
    source: "Croatian Ministry of Interior (mup.gov.hr)", countries: ["Croatia"], region: "Europe",
    trades: ["Construction Worker", "Chef", "Driver", "Technician", "Cleaner", "All trades"],
    salaryNote: "Salary is in the employment contract for the exact job/employer named in the permit. Verify current minimums officially.",
    how: ["Get a job offer from a Croatian employer", "Employer requests labour-market test / Employment Service opinion where required", "Stay and work permit is issued for that job and employer only", "Apply for visa/residence as instructed"],
    scamCheck: "You may work only in the job/employer named in your permit. Changing employer without a new permit is illegal.",
    url: "https://mup.gov.hr/aliens-281621/stay-and-work/work-of-third-country-nationals/281663", lastChecked: "17 Dec 2026",
    skillLevel: "Worker / skilled", whoCanApply: "Third-country workers hired by a Croatian employer through the permit process.",
    visaRoute: "Stay and work permit",
    costNote: "Permit/visa fees shown on official Croatian pages — verify before paying anyone.",
    documents: "Passport, employment contract, qualifications, accommodation/health evidence where required.",
    deadlineNote: "No fixed deadline — employer-led. Check official list.",
    sponsorship: "Croatian employer sponsorship required.",
  },
  {
    id: "private-microsoft", title: "Microsoft Careers — Private job (official employer site)",
    source: "Microsoft (careers.microsoft.com)", countries: ["United States", "Canada", "Netherlands", "France", "Singapore", "Australia"], region: "Global",
    trades: ["IT", "Engineer", "Technician"],
    salaryNote: "Salary is stated in each job posting where the law/employer publishes it. If not stated, it is not stated — do not trust an agent's figure.",
    how: ["Search jobs on careers.microsoft.com yourself", "Read location, work pattern and qualifications", "Apply only on the official Microsoft careers site", "Check visa sponsorship wording in the exact posting"],
    scamCheck: "Private job: Microsoft never charges candidates. Emails must come from Microsoft domains — verify sender carefully.",
    url: "https://careers.microsoft.com/v2/global/en/locations/amsterdam.html", lastChecked: "17 Dec 2026",
    sector: "private", employer: "Microsoft", skillLevel: "Professional / IT",
    whoCanApply: "Candidates meeting the exact posting qualifications and work-authorization rules.",
    visaRoute: "Depends on country/posting — sponsorship only where the posting states it",
    costNote: "Applying is free. Never pay for a private job offer.",
    documents: "CV, qualifications/experience evidence, work-authorization documents after offer.",
    deadlineNote: "Each posting has its own dates — check official list.",
    sponsorship: "Not stated generally — check the exact posting.",
  },
  {
    id: "private-amazon", title: "Amazon Jobs — Private job (official employer site)",
    source: "Amazon (amazon.jobs)", countries: ["United States", "Canada", "Spain", "Germany", "United Kingdom"], region: "Global",
    trades: ["IT", "Engineer", "Technician", "Driver", "Cleaner", "All trades"],
    salaryNote: "Pay is printed in many postings (examples checked 17 Dec 2026: Mechatronics Technician Brampton CAD 38/hour; Data Center Technician Glendale USD 27.98–48.99/hour with a note that Amazon does not sponsor immigration for that role).",
    how: ["Search live jobs on amazon.jobs yourself", "Read pay, location, deadline and sponsorship note in the exact posting", "Apply only on amazon.jobs", "Never pay anyone claiming to arrange an Amazon job"],
    scamCheck: "Private job: some Amazon roles clearly state no immigration sponsorship. If sponsorship is not stated, assume you need existing work authorization.",
    url: "https://www.amazon.jobs/en/jobs/10631334/mechatronics-robotics-technician", lastChecked: "17 Dec 2026",
    sector: "private", employer: "Amazon", skillLevel: "All levels (posting-specific)",
    whoCanApply: "Candidates meeting the exact posting qualifications and work-authorization rules.",
    visaRoute: "Posting-specific; many roles require existing work authorization",
    costNote: "Applying is free. Never pay for a private job offer.",
    documents: "CV/application, qualifications/experience, work-authorization documents after offer.",
    deadlineNote: "Each posting has its own deadline — check official list; expired postings disappear.",
    sponsorship: "Only where the exact posting states it; some postings state no sponsorship.",
  },
  {
    id: "private-siemens", title: "Siemens Careers Marketplace — Private job (official employer site)",
    source: "Siemens (jobs.siemens.com)", countries: ["Germany", "Italy", "Singapore", "Saudi Arabia", "United States"], region: "Global",
    trades: ["Engineer", "IT", "Technician", "Electrician"],
    salaryNote: "Salary is stated in each posting where published; otherwise not stated. Do not trust outside figures.",
    how: ["Search by keyword, country and field on jobs.siemens.com", "Read Job ID, location and experience level", "Apply only on the official Siemens careers marketplace", "Check work-permit/sponsorship wording in the exact posting"],
    scamCheck: "Private job: Siemens never charges candidates. Verify the domain is jobs.siemens.com before entering documents.",
    url: "https://jobs.siemens.com/en_US/externaljobs/SearchJobs/Software?&42390=[102155]&42390_format=17550&folderRecordsPerPage=6&listFilterMode=1", lastChecked: "17 Dec 2026",
    sector: "private", employer: "Siemens", skillLevel: "Professional / engineering / IT",
    whoCanApply: "Candidates meeting the exact posting qualifications and work-authorization rules.",
    visaRoute: "Depends on country/posting — sponsorship only where stated",
    costNote: "Applying is free. Never pay for a private job offer.",
    documents: "CV, degree/experience evidence, work-authorization documents after offer.",
    deadlineNote: "Each posting has its own dates — check official list.",
    sponsorship: "Not stated generally — check the exact posting.",
  },

];

export const PROTECTOR_STEPS: { titleEn: string; title: string; detailEn: string; detail: string }[] = [
  { titleEn: "1. Verify the job first", title: "1. Job pehle verify karein",
    detailEn: "On BEOE Foreign Jobs, check that the Permission Number and the OEP licence are valid. Or use the OEC / direct employer route.",
    detail: "BEOE Foreign Jobs par Permission Number aur OEP licence Valid check karein — ya OEC / direct employer route use karein." },
  { titleEn: "2. Get the visa and contract", title: "2. Visa + contract hasil karein",
    detailEn: "Get the host country's work visa and the employer's signed employment contract (Foreign Service Agreement). Read the salary, duty hours and accommodation in the contract.",
    detail: "Host country ka work visa aur employer ke signed employment contract (Foreign Service Agreement) lein. Contract mein salary, duty hours, accommodation sab parhein." },
  { titleEn: "3. Prepare your documents", title: "3. Documents tayyar karein",
    detailEn: "Valid passport, CNIC copy, visa, signed contract, insurance certificate (State Life), medical fitness (approved centre, where required), police character certificate (specified countries).",
    detail: "Valid passport, CNIC copy, visa, signed contract, insurance certificate (State Life), medical fitness (approved centre, jahan lazmi ho), police character certificate (specified countries)." },
  { titleEn: "4. Pay government fees by challan", title: "4. Government fees challan se dein",
    detailEn: "Registration fee, welfare fund, emigration promotion fee and (on the OEP route) service charges — only by official challan/receipt. Never into a personal account.",
    detail: "Registration fee, welfare fund, emigration promotion fee aur (OEP route par) service charges — sirf official challan/receipt se. Personal account mein kabhi nahi." },
  { titleEn: "5. Register at the Protector office", title: "5. Protector office registration",
    detailEn: "Register at the Protector of Emigrants office (direct or OEP route): documents verified, briefing, registration number, Protector sticker/stamp on your passport.",
    detail: "Direct ya OEP route se Protector of Emigrants office mein registration: documents verify, briefing, registration number, passport par Protector sticker/stamp." },
  { titleEn: "6. Briefing and travel", title: "6. Briefing aur safar",
    detailEn: "In the orientation briefing, understand your legal rights. Take your passport and documents back, then travel. Always keep a copy of your contract with you.",
    detail: "Orientation briefing mein apne legal rights samjhein, passport/documents wapas lein, phir safar karein. Contract ki copy hamesha apne paas rakhein." },
];

export interface FeeRoute {
  id: string;
  title: string;
  official: { item: string; amount: string }[];
  note: string;
  url: string;
}

export const FEE_ROUTES: FeeRoute[] = [
  {
    id: "denmark-work",
    title: "Denmark Work Permit (SIRI schemes)",
    official: [
      { item: "SIRI work-scheme application fee (from 1 Jan 2027)", amount: "DKK 6,395 announced (2026 fee: DKK 6,810) — confirm on official page from 1 Jan 2027" },
      { item: "Salary threshold — Pay Limit / Fast Track (from 1 Jan 2027)", amount: "At least DKK 571,000/year (announced for 2027)" },
      { item: "Salary threshold — Supplementary Pay Limit (from 1 Jan 2027)", amount: "At least DKK 462,000/year (announced for 2027)" },
      { item: "Salary threshold — NEW Collective Agreement Scheme (from 1 Jan 2027)", amount: "At least DKK 333,000/year announced for 2027 (official page: DKK 322,000 at 2026 level) — ONLY for citizens of 16 listed countries; Pakistan is NOT eligible" },
    ],
    note: "WARNING: Pakistan is not on the Collective Agreement Scheme's 16-country list (Albania, Australia, Brazil, Canada, China incl. Hong Kong, India, Japan, Malaysia, Moldova, Montenegro, North Macedonia, Serbia, Singapore, Ukraine, UK, USA) — any agent asking a Pakistani citizen for money in this scheme's name is cheating you. Pay the SIRI fee only inside the official application on nyidanmark.dk with your case order ID; 2027 amounts were announced by SIRI in December 2026 (reported by Deloitte/KPMG Denmark) — confirm on the official application pages launching 1 Jan 2027.",
    url: "https://www.nyidanmark.dk/en-GB/News-Front-Page/2026/10/New-work-scheme-at-SIRI-per-1-January-2027",
  },
  {
    id: "germany-national",
    title: "Germany National Visa (study / work / family, long stay)",
    official: [
      { item: "National visa fee", amount: "Normally €75" },
      { item: "EU Blue Card salary threshold from 1 Jan 2027 — standard (salary paid to you, not a fee)", amount: "€53,100/year gross (2026 figure was €50,700/year)" },
      { item: "EU Blue Card salary threshold from 1 Jan 2027 — reduced: shortage occupations, recent graduates (degree within 3 years), qualifying IT specialists, with Federal Employment Agency approval (salary paid to you, not a fee)", amount: "€48,108.60/year gross (2026 figure was €45,934.20/year)" },
      { item: "Blocked account / proof of funds (study)", amount: "€11,904/year figure to re-verify on your German mission page before relying on it" },
    ],
    note: "Germany Foreign Office figures, checked 29 Dec 2026. From 1 Jan 2027 the EU Blue Card salary threshold is €53,100/year gross standard and €48,108.60/year reduced — that is salary your contract must pay you, never a fee to an agent. Verify before paying; fees are paid only officially.",
    url: "https://www.auswaertiges-amt.de/en/visa-service/215870-215870",
  },
  {
    id: "netherlands-hsm-blue-card",
    title: "Netherlands Highly Skilled Migrant / EU Blue Card",
    official: [
      { item: "IND application fee — Highly Skilled Migrant / EU Blue Card (from 1 Jan 2027)", amount: "€438 (2026 fee was €423) — verify on ind.nl" },
      { item: "Salary criterion from 1 Jan 2027 — Highly Skilled Migrant age 30+ (gross per month, without holiday allowance; salary paid to you, not a fee)", amount: "€6,168/month (2026 figure was €5,942/month)" },
      { item: "Salary criterion from 1 Jan 2027 — Highly Skilled Migrant under 30 (gross per month, without holiday allowance)", amount: "€4,523/month (2026 figure was €4,357/month)" },
      { item: "Salary criterion from 1 Jan 2027 — Highly Skilled Migrant reduced (gross per month, without holiday allowance)", amount: "€3,241/month (2026 figure was €3,122/month)" },
      { item: "Salary criterion from 1 Jan 2027 — EU Blue Card (gross per month, without holiday allowance)", amount: "€6,168/month (2026 figure was €5,942/month)" },
      { item: "Salary criterion from 1 Jan 2027 — EU Blue Card reduced (gross per month, without holiday allowance)", amount: "€4,935/month (2026 figure was €4,754/month)" },
    ],
    note: "IND figures, checked 29 Dec 2026. Your application date decides which year's salary criteria apply: applications from 1 Jan 2027 use the 2027 figures above. Only a recognised sponsor employer can apply for a Highly Skilled Migrant — the salary criteria are pay your contract must give you, never a fee to an agent. Verify the IND fee on ind.nl before paying.",
    url: "https://ind.nl/en/required-amounts-income-requirements",
  },
  {
    id: "hungary-scholarship",
    title: "Stipendium Hungaricum Scholarship (Hungary)",
    official: [
      { item: "Application on Hungarian portal", amount: "Free" },
      { item: "HEC Pakistan application/test", amount: "As announced by HEC — verify" },
      { item: "Tuition if selected", amount: "Tuition-free (scholarship)" },
    ],
    note: "CONFIRMED — both portals close 1 February 2027: HEC Pakistan 16:00 PKT (HEC announcement 23 Dec 2026) and Tempus Hungary 14:00 CET (official news 22 Dec 2026). Nomination from Pakistan is through HEC, BOTH portals (scholarship.hec.gov.pk and apply.stipendiumhungaricum.hu) are mandatory, and HAT/USAT minimum 50% is mandatory (HAT validity 2 years, USAT validity 1 year). Finish both portals well before 1 February. Anyone charging you to 'get' this scholarship is selling something the state gives free.",
    url: "https://stipendiumhungaricum.hu/news/application-deadline-extended-to-1-february-2027-important-updates-for-applicants/",
  },
  {
    id: "turkiye-scholarship",
    title: "Türkiye Scholarships",
    official: [
      { item: "TBBS online application", amount: "Free of charge" },
      { item: "Tuition if selected", amount: "Covered by scholarship (see official call)" },
    ],
    note: "No agent is authorised to apply for you. UPCOMING (checked 28 Dec 2026): IsDB Joint Scholarship Program 2027 applications 10 January–20 February 2027, only via the official Türkiye Scholarships website (select Yes under Joint Scholarship Programs). PAKISTAN = PhD high-technology ONLY — Pakistan is not in the Associate/Bachelor/Master (LDMC) lists. The general Türkiye Scholarships 2027 call is separate and not published yet — never pay anyone promising early/confirmed entry.",
    url: "https://www.turkiyeburslari.gov.tr/fulltimeprograms",
  },
  {
    id: "uk-study-work",
    title: "UK Study / Work Visa",
    official: [
      { item: "Other routes (study/work)", amount: "Exact amount shown inside GOV.UK application" },
      { item: "Immigration Health Surcharge (longer visas)", amount: "Shown in GOV.UK application" },
      { item: "Document upload (self-service)", amount: "Normally free" },
    ],
    note: "Never trust an agent's UK fee figure — GOV.UK shows your exact fee before payment. Finishing an eligible course in the United Kingdom? The Graduate visa has its own fee route below — its length depends on your application date (2 years if you apply by 31 Dec 2026; 18 months from 1 Jan 2027 for bachelor's/master's/other eligible non-doctoral courses; 3 years for a PhD/doctorate).",
    url: "https://www.gov.uk/apply-to-come-to-the-uk/print",
  },
  {
    id: "uk-graduate-visa",
    title: "UK Graduate Visa (after an eligible course in the United Kingdom)",
    official: [
      { item: "Total to pay on GOV.UK — 18 months, apply on or after 1 Jan 2027 (bachelor's/master's/other eligible non-doctoral)", amount: "£2,489.50 total = £937 application fee + £1,552.50 Immigration Health Surcharge" },
      { item: "Total to pay on GOV.UK — 2 years, apply on or before 31 Dec 2026", amount: "£3,007 total = £937 application fee + £2,070 Immigration Health Surcharge" },
      { item: "Total to pay on GOV.UK — 3 years, PhD/doctorate", amount: "£4,042 total = £937 application fee + £3,105 Immigration Health Surcharge" },
      { item: "Application fee (every length)", amount: "£937" },
      { item: "Immigration Health Surcharge by length", amount: "£1,552.50 for 18 months; £2,070 for 2 years; £3,105 for 3 years" },
    ],
    note: "GOV.UK figures, checked 29 Dec 2026. The application date decides the length — not your graduation date and not the decision date: apply on or before 31 Dec 2026 for 2 years; apply on or after 1 Jan 2027 for 18 months (bachelor's/master's/other eligible non-doctoral) or 3 years (PhD/doctorate). Apply in the United Kingdom before your Student visa expires. The Budget announcement about 2 years for graduates of high-compliance universities is not in the Immigration Rules yet — do not plan on it and do not pay anyone who promises it.",
    url: "https://www.gov.uk/graduate-visa",
  },
  {
    id: "gulf-work",
    title: "Gulf Work via Licensed OEP (Pakistan Protector route)",
    official: [
      { item: "Protector registration + welfare + promotion fees", amount: "Government challan amounts — displayed at PE office / BEOE" },
      { item: "State Life insurance", amount: "Official premium with certificate" },
      { item: "OEP service charges", amount: "Only as prescribed, with receipt (refundable security where applicable)" },
      { item: "Medical (approved centre)", amount: "Centre fee with receipt" },
    ],
    note: "If total demand is lakhs with no permission number, no licence and no receipts — that is the agent scam this system exists to stop.",
    url: "https://beoe.gov.pk/how-to-get-emigrants-protection",
  },
  {
    id: "oec-korea",
    title: "OEC EPS Korea / OEC Jobs",
    official: [
      { item: "OEC registration & application", amount: "Free on oec.gov.pk" },
      { item: "Specific posting challan (only if ad states)", amount: "Rs. 500–1000 bank challan" },
    ],
    note: "OEC warns against unofficial sites/agents asking for money (official FAQ).",
    url: "https://oec.gov.pk/faqs",
  },
  {
    id: "schengen-visit",
    title: "Schengen Visit Visa (short stay)",
    official: [
      { item: "Adult short-stay fee", amount: "€90" },
      { item: "Child aged 6–12", amount: "€45" },
      { item: "Travel insurance / bookings", amount: "Your real bookings only — never fake reservations" },
    ],
    note: "European Commission Schengen fee. Long-stay national visa fees differ. Verify on the official consulate/portal before paying.",
    url: "https://home-affairs.ec.europa.eu/policies/schengen/visa-policy/applying-schengen-visa_en?prefLang=de",
  },
  {
    id: "uk-visit",
    title: "UK Standard Visitor Visa",
    official: [
      { item: "Visitor visa (6 months)", amount: "£135 — verify exact fee in GOV.UK flow" },
      { item: "Document upload (self-service)", amount: "Normally free" },
    ],
    note: "Apply only on GOV.UK. A visitor visa does not allow work and cannot be switched into work inside the UK.",
    url: "https://www.gov.uk/apply-to-come-to-the-uk/print",
  },
  {
    id: "umrah-official",
    title: "Umrah Visa (official KSA Visa)",
    official: [
      { item: "Visa fee", amount: "US$80" },
      { item: "Visa digital services", amount: "US$10.50" },
      { item: "Insurance digital services", amount: "US$10.50" },
      { item: "Medical insurance", amount: "Priced by insurer" },
      { item: "Nusuk Umrah/Rawdah permits", amount: "Free — never pay anyone for a permit" },
    ],
    note: "Hotel/transport/package prices above the official visa cost are operator estimates. Get the split in writing.",
    url: "https://ksavisa.sa/visa/umrah/details",
  },
];

export const SUBJECTS = ["All subjects", ...ALL_FIELD_LABELS];
export const TRADES = ["All trades", "Construction Worker", "Steel Fixer", "Plumber", "Electrician", "Welder", "Driver", "Mason", "Painter", "Scaffolder", "Security Guard", "Cleaner", "Technician", "Nurse", "Doctor", "Chef", "IT", "Engineer", "Manufacturing Worker", "Agriculture Worker", "Housekeeping"];

/** Calendar-day difference: deadline day itself is 0 (still open that day),
 *  the next day is -1 (passed). Never time-of-day based, so a deadline that
 *  passed yesterday can never still read as open/0-days-left today. */
export function daysUntil(iso: string | null): number | null {
  if (!iso) return null;
  const t = new Date(`${iso}T00:00:00`).getTime();
  if (Number.isNaN(t)) return null;
  const today = new Date(); today.setHours(0, 0, 0, 0);
  return Math.round((t - today.getTime()) / 86400000);
}
export function isExpired(iso: string | null): boolean {
  const d = daysUntil(iso);
  return d !== null && d < 0;
}

export type EffectiveStatus = "open" | "upcoming" | "closed" | "discontinued" | "not-open-pakistan" | "unconfirmed";
/** The status every screen must display. A passed stated deadline is ALWAYS
 *  CLOSED, even if the stored status still says open. The two permanent
 *  warnings keep their stronger label after a date passes: a programme that
 *  has been discontinued, and a route Pakistan is not eligible for. No
 *  confirmed deadline and no stored status = "unconfirmed" (say so; never
 *  imply open). */
export function effectiveStatus(s: StudyListing): EffectiveStatus {
  if (s.status === "discontinued" || s.status === "not-open-pakistan") return s.status;
  if (isExpired(s.deadline)) return "closed";
  if (s.status) return s.status;
  return s.deadline ? "open" : "unconfirmed";
}
/** Title as displayed: a passed deadline strips any "— OPEN…" claim. */
/** Short card title + separate detail (28 Dec 2026 audit): long
 *  catalogue titles split at the first " — " so cards stay scannable;
 *  the detail part renders as its own line, never lost. */
export function shortTitle(s: StudyListing): string {
  return displayTitle(s).split(" — ")[0] ?? displayTitle(s);
}
export function titleDetail(s: StudyListing): string {
  const parts = displayTitle(s).split(" — ");
  return parts.length > 1 ? parts.slice(1).join(" — ") : "";
}
export function displayTitle(s: StudyListing): string {
  if (!isExpired(s.deadline)) return s.title;
  if (/closed/i.test(s.title)) return s.title;
  return `${s.title.replace(/\s*[—-]\s*OPEN.*$/i, "")} — CLOSED (deadline passed)`;
}
/** Near-deadline sort key: future deadlines first (soonest first), then
 *  no-confirmed-deadline, then already-passed deadlines last. Passed
 *  deadlines are never "near" and never sort to the top. */
export function deadlineSortKey(s: { deadline: string | null; status?: string }): number {
  const d = daysUntil(s.deadline);
  if (d !== null && d < 0) return 40000 - d; // passed: always last
  if (s.status === "closed" || s.status === "discontinued" || s.status === "upcoming" || s.status === "not-open-pakistan")
    return 30000 + (d ?? 5000); // not open now: never near-deadline
  if (d === null) return 10000; // deadline not confirmed
  return d;
}
