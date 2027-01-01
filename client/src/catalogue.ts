import { scopedGet, scopedSet } from "./device-owner";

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
  /** Explicit cutoff instant (ISO with offset) for the stored
   *  deadline, ONLY where the official page states an exact time
   *  and zone (1 Jan 2027 timezone fix). This is the LATEST stated
   *  official cutoff, as an exclusive instant: a "23:59 CET"
   *  deadline is stored as the following 00:00 CET, and "before
   *  00:00 CET" as that 00:00. Status/Closing Soon compare the
   *  current instant against it, never the user's local calendar
   *  date, so a user east of Europe is not told CLOSED hours
   *  early and a user west of Europe is not told open after it.
   *  Absent = no exact official time/zone verified; the plain
   *  calendar-date rule stays and no hour is invented. */
  deadlineCutoffAt?: string;
  /** Earliest stated official cutoff when official pages conflict
   *  (PlantHealth 00:00 CET 31 Dec vs before 00:00 CET 1 Jan;
   *  EMLE 23:59 CEST vs 23:59 CET) or when two mandatory portals
   *  close at different instants (Stipendium HEC before Tempus).
   *  Guidance is always submit before this earliest moment; the
   *  listing only switches to CLOSED after deadlineCutoffAt. */
  deadlineEarliestCutoffAt?: string;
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
  /** Explicit exclusive cutoff instant for nextRoundDeadline where
   *  the official page states an exact time/zone (Flood Risk /
   *  GroundwatCh Partner Countries 23:59 CET). Same rule as
   *  deadlineCutoffAt. */
  nextRoundCutoffAt?: string;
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
  /** Second, later deadline for another applicant group that stays
   *  open after the stored `deadline` passes (EMLE: non-European
   *  31 Dec 2026, European 15 Jan 2027). While it is still open the
   *  listing is NOT closed, but every surface must say the first
   *  group has closed (see laterDeadlineLabel / afterDeadline*). */
  laterDeadline?: string;
  /** Explicit exclusive cutoff instant for laterDeadline where the
   *  official page states an exact time/zone (EMLE European
   *  15 Jan 2027, 23:59 — latest stated zone CET). */
  laterDeadlineCutoffAt?: string;
  /** Earliest stated cutoff for the later group when official
   *  wording conflicts (EMLE CEST vs CET). */
  laterDeadlineEarliestCutoffAt?: string;
  /** Title suffix shown once the first deadline has passed and only
   *  the later group remains open, e.g. "non-European deadline
   *  passed … — European applicants only, closes 15 January 2027". */
  laterDeadlineLabel?: string;
  /** Short chip label while only the later group remains open,
   *  e.g. "European applicants only — 15 Jan 2027". */
  laterDeadlineChipLabel?: string;
  /** Verified closing time for the later deadline, shown next to
   *  its date on the home Closing Soon card. */
  laterDeadlineTimeLabel?: string;
  /** Context line on the home Closing Soon card while only the
   *  later group remains open (replaces closingSoonNote then). */
  laterClosingSoonNote?: string;
  /** Same-day tie-break while the later deadline is the one shown. */
  laterClosingSoonPriority?: number;
  /** Warning shown once the stored deadline has passed (replaces
   *  `warning`, whose "CLOSING TODAY / submit now" wording would
   *  otherwise stay wrongly visible after the date). */
  afterDeadlineWarning?: string;
  /** Deadline detail shown once the stored deadline has passed
   *  (replaces `deadlineNote` for the same reason). */
  afterDeadlineNote?: string;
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
  "finland-study": "self-funded",
  "turkiye-burslari": "check-official", "erasmus-mundus": "check-official",
  "glocal-erasmus": "check-official", "euroculture-erasmus": "check-official",
  "gem-erasmus": "check-official", "clmce-erasmus": "check-official",
  "fipdes-erasmus": "check-official", "epog-jm-erasmus": "check-official",
  "glodep-erasmus": "check-official", "planthealth-erasmus": "check-official",
  "emle-erasmus": "check-official", "globe-erasmus": "check-official",
  "ilspsd-erasmus": "check-official",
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
  "planthealth-erasmus": ["Exchange / programme funding"],
  "emle-erasmus": ["Exchange / programme funding"],
  "globe-erasmus": ["Exchange / programme funding"],
  "ilspsd-erasmus": ["Exchange / programme funding"],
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
  try { return JSON.parse(scopedGet(LEARNED_KEY) ?? "{}") as Record<string, string>; }
  catch { return {}; }
}
export function learnSynonym(term: string, label: string): void {
  try {
    const map = learnedSynonyms();
    map[term.trim().toLowerCase()] = label;
    scopedSet(LEARNED_KEY, JSON.stringify(map));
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
    deadline: "2027-02-01", deadlineCutoffAt: "2027-02-01T14:00:00+01:00", deadlineEarliestCutoffAt: "2027-02-01T16:00:00+05:00",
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
    deadlineNote: "No single deadline — each programme has its own; most close Oct–Jan; check your programme's official page. OPEN SEASON, PER-PROGRAMME DEADLINE \u2014 there is NO central Erasmus Mundus deadline and NO central application form, so this listing deliberately shows no single date and no countdown. You apply directly to the programme/consortium running your chosen master's, never to the European Commission. Scholarship deadlines are often earlier than self-funded deadlines for the same programme \u2014 do not plan around a later self-funded date if you need the scholarship. European Commission guidance (re-verified 28 Dec 2026): students from all over the world are welcome (Pakistan included); in most cases apply between October and January for courses starting the following academic year. Official student page: https://erasmus-plus.ec.europa.eu/opportunities/opportunities-for-individuals/students/erasmus-mundus-joint-masters \u2014 official catalogue: https://www.eacea.ec.europa.eu/scholarships/erasmus-mundus-catalogue_en . For the 2027 intake many scholarship deadlines fall in December 2026\u2013February 2027, but each consortium sets its own \u2014 check your exact programme in the official Erasmus Mundus catalogue, then confirm the deadline AND that 2027 scholarship funding still exists on that programme's own website; never copy a date from another programme or an unofficial site, and never pay anyone for a 'central' Erasmus Mundus form. Example only: Mundus Journalism 2027\u20132029 closes 10 January 2027, 13:00 CET (17:00 PKT, NOT midnight; re-checked 31 Dec 2026) \u2014 that date belongs to that one programme only (see its own listing below), not to Erasmus Mundus as a whole. WARNING \u2014 16 February 2027 is NOT a student deadline: that date is the institutional Erasmus+ call for universities/consortia to win grants to RUN Erasmus Mundus programmes; students never apply to that call.",
    warning: "EVERY PROGRAMME HAS ITS OWN DEADLINE (many close in January) — there is NO single Erasmus Mundus deadline and NO central application form. Check your chosen programme's official website and apply there directly to the institution/consortium, never to the European Commission. Scholarship deadlines are often earlier than self-funded deadlines.",
    eligibility: "Bachelor's degree (first degree), or final year of bachelor studies graduating before the master's programme starts; an officially recognised bachelor-equivalent level of learning may also count (official European Commission student page, checked 28 Dec 2026). Master's are 1 to 2 academic years (60, 90 or 120 ECTS) across at least 3 institutions in at least 3 countries. Students apply directly to the institution/consortium running the chosen programme; each programme sets its own entry requirements (including English level).",
    steps: ["Search the official Erasmus Mundus catalogue: https://www.eacea.ec.europa.eu/scholarships/erasmus-mundus-catalogue_en", "Shortlist programmes in your subject and open each programme's own website", "Confirm that programme still offers Erasmus Mundus scholarships for the 2027 intake, and note its exact scholarship deadline (often earlier than its self-funded deadline)", "Check its entry requirements and document list", "Apply directly on the programme website before its scholarship deadline — there is no central form and you never apply to the European Commission"],
    url: "https://erasmus-plus.ec.europa.eu/opportunities/opportunities-for-individuals/students/erasmus-mundus-joint-masters",
    source: "erasmus-plus.ec.europa.eu (official European Commission student page: https://erasmus-plus.ec.europa.eu/opportunities/opportunities-for-individuals/students/erasmus-mundus-joint-masters) + official Erasmus Mundus catalogue: https://www.eacea.ec.europa.eu/scholarships/erasmus-mundus-catalogue_en", lastChecked: "28 Dec 2026",
    medicalNote: "Generic 'Health' tag only — this is NOT proof of MBBS/BDS or any clinical programme. Erasmus Mundus Joint Masters are Master's-level; check the official Erasmus Mundus course catalogue for your exact field (e.g. public health, biomedical) and each programme's deadline before applying.",
  },
  {
    id: "planthealth-erasmus", status: "open",
    title: "PlantHealth — Plant Health in Sustainable Cropping Systems (Erasmus Mundus) — CLOSING TODAY, first scholarship call ends 31 December 2026, online before 1 January 2027, 00:00 CET (this programme only)",
    institution: "PlantHealth consortium, coordinated by Universitat Politècnica de València (Erasmus Mundus Joint Master)",
    country: "Multiple European countries", region: "Europe", level: "Master",
    subjects: ["Agriculture", "Environmental Science"],
    scholarship: true,
    funding: "NEW — CLOSING (checked 31 Dec 2026) • Scholarship: Erasmus Mundus Joint Masters scholarship covers 100% participation costs (tuition, full insurance, mandatory academic costs) + €1,400/month up to 24 months • Consortium scholarship: fee waiver for outstanding EU/non-EU candidates in the first call only; no travel/living cover stated • Places: up to 30 students recruited; competitive, no guarantee • Previous EMJM scholarship holders cannot apply again; no double EU funding • Guidance only: apply yourself on the official portal; Viyora collects no fees/documents",
    ielts: "Required", minMarks: null, budget: "Check official site",
    deadline: "2026-12-31", deadlineCutoffAt: "2027-01-01T00:00:00+01:00", deadlineEarliestCutoffAt: "2026-12-31T00:00:00+01:00",
    closingSoonPriority: 1,
    afterDeadlineWarning: "CLOSED: the first scholarship call ended 31 December 2026 (official times conflicted — earliest stated 00:00 CET, 31 December 2026; latest stated online before 1 January 2027, 00:00 CET = 04:00 PKT, 1 Jan — and that latest stated cutoff has now passed). Do not apply or pay anyone claiming late entry. Scholarships were first-call only — the second round 20 May–15 June 2027 is self-funded/external funds only, with no Erasmus Mundus scholarships. Programme-only deadline — Erasmus Mundus has no single deadline.",
    afterDeadlineNote: "CLOSED — first call ended 31 December 2026 (checked 31 Dec 2026) • Official times conflicted: one official page stated 00:00 CET on 31 December 2026 (04:00 PKT, 31 Dec) and the consortium Calendar stated 'Online application: before 01 January, 00:00 (CET)' = 04:00 PKT on 1 January 2027 — this listing only switched to CLOSED after that latest stated cutoff • Scholarships were first-call only • Results: accepted + scholarship lists end of February 2027 • Second round: 20 May–15 June 2027, self-funded/external funds only, no Erasmus Mundus scholarships • Fee: application fee was not stated on the official pages read — check official portal for the second round, never pay an agent • Link: https://www.planthealth.upv.es/web/apply/calendar-deadlines/ • Last checked: 31 Dec 2026 • This date is only for PlantHealth — Erasmus Mundus has no single deadline",
    deadlineTimeLabel: "official times conflict — earliest stated 00:00 CET, 31 Dec 2026 (04:00 PKT, 31 Dec); latest stated online before 00:00 CET, 1 Jan 2027 (04:00 PKT, 1 Jan); submit before the earliest",
    closingSoonNote: "CLOSING — submit now • Deadline: first call 1 Oct–31 Dec 2026; official times conflict — earliest stated 00:00 CET, 31 Dec 2026 (04:00 PKT, 31 Dec), latest stated online before 1 Jan 2027, 00:00 CET (04:00 PKT, 1 Jan) — submit before the earliest stated cutoff, do not rely on the later wording • Scholarships: first call only — second round 20 May–15 Jun 2027 is self-funded only, no Erasmus Mundus scholarships • Results: end of Feb 2027 • Fee: check official portal • Programme-only date — Erasmus Mundus has no single deadline",
    deadlineNote: "CLOSING — submit now, do not wait (checked 31 Dec 2026) • Deadline: first call open 1 October–31 December 2026 • Official time conflict: one official page states 00:00 CET on 31 December 2026 (04:00 PKT, 31 Dec) while the consortium Calendar states 'Online application: before 01 January, 00:00 (CET)' — that is 04:00 PKT on 1 January 2027 • Submit before the earliest stated cutoff; do not rely on the later wording • Official FAQ wording: first call usually 1 October to 31 December, scholarships only for first-call applicants • Check the official Calendar page right now before submitting — if the portal has already closed, do not pay anyone claiming late entry • Results: accepted + scholarship lists end of February 2027 • Second round: 20 May–15 June 2027, self-funded/external funds only, no Erasmus Mundus scholarships • Fee: application fee not stated on the official pages read — check official portal, never pay an agent • Link: https://www.planthealth.upv.es/web/apply/calendar-deadlines/ • Last checked: 31 Dec 2026 • This date is only for PlantHealth — Erasmus Mundus has no single deadline",
    warning: "CLOSING: first scholarship call ends 31 December 2026 — official times conflict: earliest stated 00:00 CET, 31 December 2026 (04:00 PKT, 31 Dec); latest stated online before 1 January 2027, 00:00 CET (04:00 PKT, 1 Jan). Submit before the earliest stated cutoff. Open the official Calendar page and submit NOW; check the portal is still open before relying on any later wording. Scholarships are first-call only — the May–June 2027 second round has no Erasmus Mundus scholarships. Programme-only deadline — Erasmus Mundus has no single deadline.",
    eligibility: "Degree: BSc (180 ECTS) in Agronomy / Agricultural Sciences or related field, with at least 4 ECTS in Plant Health or Crop Protection or equivalent • Final-year BSc: may apply; degree must be complete before the programme starts (end of August) or selection is cancelled • English: B2 CEFR certificate (IELTS/TOEFL iBT/Cambridge/Trinity ISE/ESOL/Oxford Test/PTE) unless native English, or university letter that the BSc was fully taught in English (certificate preferred) • References: 2, on the mandatory PlantHealth template with referee contact, original signature and official stamp • Documents: CV (Europass recommended), sealed degree certificate(s), full transcript(s), English proof, declaration on honour — incomplete applications are not considered; no post/email documents",
    steps: ["Open the official Calendar page NOW: https://www.planthealth.upv.es/web/apply/calendar-deadlines/ and confirm the portal is still open", "Read the official application procedure: https://www.planthealth.upv.es/web/apply/application-procedure/ — same online system for scholarship and self-funded applicants", "Create a new applicant account and complete the form in English with your preferred mobility scheme", "Upload: CV, sealed degree certificate (or final-year certificate + latest transcript), full transcript, B2 English certificate or medium-of-instruction letter, 2 reference letters on the mandatory template (signed + stamped), declaration on honour", "Submit yourself TODAY, before the earliest stated official cutoff (00:00 CET, 31 December 2026 = 04:00 PKT, 31 Dec); the latest stated wording is before 1 January 2027, 00:00 CET (04:00 PKT, 1 Jan) — do not rely on it — incomplete applications are not considered and a submitted application cannot be modified (a new account/application replaces it; most recent counts)", "Results end of February 2027; second round 20 May–15 June 2027 is self-funded only — never pay an agent"],
    url: "https://www.planthealth.upv.es/web/apply/calendar-deadlines/",
    source: "planthealth.upv.es (official PlantHealth pages, last checked 31 Dec 2026: calendar https://www.planthealth.upv.es/web/apply/calendar-deadlines/ + application procedure https://www.planthealth.upv.es/web/apply/application-procedure/ + financial support https://www.planthealth.upv.es/web/apply/financial-support/ + FAQ https://www.planthealth.upv.es/web/apply/faq/)", lastChecked: "31 Dec 2026",
    tuitionNote: "Applying fee: not stated on the official pages read — check official portal before paying; never pay an agent • Scholarship if awarded: 100% participation costs + €1,400/month up to 24 months • Consortium scholarship: fee waiver only, first call only • Last checked: 31 Dec 2026",
    fieldTags: ["Agriculture", "Crop / Plant Science"],
    fieldNote: "Verified on the official PlantHealth pages (checked 31 Dec 2026): Erasmus Mundus Master in Plant Health in Sustainable Cropping Systems for Agronomy/Agricultural Sciences graduates with plant-health/crop-protection credits. Programme existence is not proof of a scholarship place — up to 30 students, competitive.",
    fieldSourceUrl: "https://www.planthealth.upv.es/web/apply/application-procedure/",
    fieldChecked: "31 Dec 2026",
  },
  {
    id: "emle-erasmus", status: "open",
    title: "EMLE — European Master in Law and Economics 2027/2028 (Erasmus Mundus) — CLOSING TODAY for non-European applicants, 31 December 2026, 23:59 (this programme only)",
    institution: "EMLE consortium (Erasmus Mundus Joint Master, one-year LL.M.)",
    country: "Multiple European countries", region: "Europe", level: "Master",
    subjects: ["Law", "Economics", "Social Sciences"],
    scholarship: true,
    funding: "NEW — CLOSING (checked 31 Dec 2026) • Scholarship: highest-ranked admitted students may receive an Erasmus Mundus Joint Masters scholarship up to €1,400/month for travel, visa, installation and subsistence + insurance; about 15 per year — competitive, no guarantee • Tuition waiver: official page does not state in plain words whether scholarship holders still pay tuition — confirm with EMLE before accepting, do not assume FREE • One application: admitted applicants are automatically considered; indicate scholarship interest in the form, no separate scholarship form • Guidance only: apply yourself on the official portal; Viyora collects no fees/documents",
    ielts: "Required", minMarks: null, budget: "Check official site",
    deadline: "2026-12-31", deadlineCutoffAt: "2027-01-01T00:00:00+01:00", deadlineEarliestCutoffAt: "2027-01-01T00:00:00+02:00",
    closingSoonPriority: 2,
    laterDeadline: "2027-01-15", laterDeadlineCutoffAt: "2027-01-16T00:00:00+01:00", laterDeadlineEarliestCutoffAt: "2027-01-16T00:00:00+02:00",
    laterDeadlineLabel: "non-European deadline passed 31 December 2026 — European applicants only, closes 15 January 2027, 23:59 (this programme only)",
    laterDeadlineTimeLabel: "23:59 — European applicants only",
    laterDeadlineChipLabel: "European applicants only — 15 Jan 2027",
    laterClosingSoonNote: "European applicants only — non-European deadline passed 31 Dec 2026 (Pakistan included, do not apply or pay) • Deadline: European 15 Jan 2027, 23:59 • Complete applications only, with at least 1 reference letter • Fee: check official portal • Programme-only date — Erasmus Mundus has no single deadline",
    laterClosingSoonPriority: 6,
    afterDeadlineWarning: "NON-EUROPEAN DEADLINE PASSED: non-European applicants (Pakistan included) closed 31 December 2026, 23:59 — do not apply or pay anyone claiming late entry. European applicants only remain open to 15 January 2027, 23:59. Only fully completed applications including at least 1 reference letter are considered. Programme-only deadline — Erasmus Mundus has no single deadline.",
    afterDeadlineNote: "Non-European deadline passed 31 December 2026 — European applicants only now (checked 31 Dec 2026) • Deadline: European applicants 15 January 2027, 23:59; non-European applicants closed 31 December 2026, 23:59 • Category: European = EU Member State passport or associated country (North Macedonia, Serbia, Iceland, Liechtenstein, Norway, Türkiye); everyone else, Pakistan included, is non-European and can no longer apply in this call • Results: admission status by email in March 2027, waiting list April • Fee: application fee not stated on the official application page — check official portal, never pay an agent • Link: https://emle.org/application-2/ • Last checked: 31 Dec 2026 • This date is only for EMLE — Erasmus Mundus has no single deadline",
    deadlineTimeLabel: "23:59 — official page says CET (UTC+1) in one place and CEST (UTC+2) in another; submit well before both",
    closingSoonNote: "CLOSING TODAY for non-European applicants (Pakistan included) — submit now • Deadline: non-European 31 Dec 2026, 23:59; European 15 Jan 2027, 23:59 • Time conflict on official page: 23:59 CET (UTC+1) = 03:59 PKT 1 Jan, and 23:59 CEST (UTC+2) = 02:59 PKT 1 Jan — submit well before the earlier moment • Complete applications only, with at least 1 reference letter • Fee: check official portal • Programme-only date — Erasmus Mundus has no single deadline",
    deadlineNote: "CLOSING TODAY for non-European applicants — submit now (checked 31 Dec 2026) • Deadline: non-European applicants 31 December 2026, 23:59; European applicants 15 January 2027, 23:59 • Official time conflict — both wordings are on the official application page: '31 December 2026 at 23:59 CET (UTC+1)' (= 03:59 PKT, 1 Jan) and timeline '31 December 2026 (CEST 23:59, UTC+2)' (= 02:59 PKT, 1 Jan) — submit well before the earlier moment, do not rely on the last hour • Category: European = EU Member State passport or associated country (North Macedonia, Serbia, Iceland, Liechtenstein, Norway, Türkiye); everyone else, Pakistan included, is non-European; dual citizens choose one category and cannot change it after submission • Opened: 1 September 2026 • Results: admission status by email in March 2027, waiting list April • Fee: application fee not stated on the official application page — check official portal, never pay an agent • Link: https://emle.org/application-2/ • Last checked: 31 Dec 2026 • This date is only for EMLE — Erasmus Mundus has no single deadline",
    warning: "CLOSING TODAY for non-European applicants (Pakistan included): 31 December 2026, 23:59 — and the official page gives two time zones, CET (UTC+1, = 03:59 PKT 1 Jan) and CEST (UTC+2, = 02:59 PKT 1 Jan). Submit well before the earlier moment TODAY. Only fully completed applications including at least 1 reference letter are considered. European applicants close 15 January 2027. Programme-only deadline — Erasmus Mundus has no single deadline.",
    eligibility: "Degree: at least 240 ECTS; law and/or economics preferred — other degrees may apply if the motivation letter clearly shows interest in the economic analysis of law and willingness to study both subjects • Graduate before July of the start year; diploma copy before mid-July • Documents: degree certificate + transcript/supplement for each degree, 1-page motivation letter, at least 1 (preferably 2, maximum 2) recommendation letters via referees' professional email/standard form, proof of residence issued within 12 months before the deadline with name, address and date (passport is NOT proof of residence) • English: proof only from admitted students, not before the application deadline (May deadline; e.g. IELTS 7.0 with 6.0 per section, TOEFL iBT 95 — check official exemptions) • Incomplete applications are not reviewed",
    steps: ["Open the official EMLE application page NOW: https://emle.org/application-2/ and confirm your category — Pakistan passport = non-European, deadline TODAY 31 December 2026", "Apply online through the EMLE application platform linked on the official page; indicate Erasmus Mundus scholarship interest in the form (no separate scholarship form)", "Enter referees' professional email addresses early — they receive the standard review form automatically; at least 1 reference letter must be complete, maximum 2", "Upload: degree certificate + transcript/supplement per degree, 1-page motivation letter, proof of residence issued within 12 months (passport does not count); English proof is only needed after admission", "Submit yourself TODAY well before 23:59 CEST (UTC+2) = 02:59 PKT, 1 Jan — the earlier of the two official time wordings; only fully completed applications are considered", "Results by email March 2027, waiting list April; tuition if self-funded: non-European €12,000 (€800 first instalment, €11,200 by 31 May), European €7,500 (€800 + €6,700 by 31 May) — pay only on the official portal, never an agent"],
    url: "https://emle.org/application-2/",
    source: "emle.org (official EMLE application page, last checked 31 Dec 2026: https://emle.org/application-2/ + 2027/2028 call announcement https://emle.org/application-for-the-emle-2027-2028-open/)", lastChecked: "31 Dec 2026",
    tuitionNote: "Applying fee: not stated on the official application page — check official portal before paying; never pay an agent • Self-funded tuition: non-European €12,000/year, European €7,500/year; first instalment €800, second €11,200 / €6,700 due 31 May • Scholarship if awarded: up to €1,400/month + insurance; whether tuition is waived is not stated in plain words officially — confirm with EMLE • Last checked: 31 Dec 2026",
    fieldTags: ["Law (LLB)", "Economics"],
    fieldNote: "Verified on the official EMLE application page (checked 31 Dec 2026): one-year Erasmus Mundus European Master in Law and Economics (LL.M.) for law/economics backgrounds (other degrees with clear motivation). Programme existence is not proof of a scholarship place — about 15 scholarships per year, competitive.",
    fieldSourceUrl: "https://emle.org/application-2/",
    fieldChecked: "31 Dec 2026",
  },
  {
    id: "mundus-journalism", status: "open",
    title: "Mundus Journalism — Erasmus Mundus Master's in Journalism, Media and Globalisation 2027–2029 — OPEN, closes 10 January 2027, 13:00 CET (this programme only)",
    institution: "Mundus Journalism consortium (Erasmus Mundus Joint Master)",
    country: "Multiple European countries", region: "Europe", level: "Master",
    subjects: ["Social Sciences"],
    scholarship: true,
    funding: "UPDATED (checked 31 Dec 2026) • Scholarships expected: 10–15 for 2027–2029, all nationalities • Scholarship covers: full tuition waiver both years + €1,400/month up to 24 months + free health/liability insurance • One application: covers both admission and Erasmus Mundus scholarship — no separate scholarship form • Not eligible for scholarship: already completed a master's of 2+ years after a 3-year bachelor's, or previously received an Erasmus Mundus scholarship (self-funded admission still possible) • No guarantee: places are competitive and not promised • Guidance only: apply yourself on the official portal; Viyora collects no fees/documents and has no link with this programme",
    ielts: "Required", minMarks: null, budget: "Check official site",
    deadline: "2027-01-10", deadlineCutoffAt: "2027-01-10T13:00:00+01:00",
    deadlineTimeLabel: "13:00 CET (17:00 PKT) — NOT midnight",
    closingSoonNote: "UPDATED 31 Dec 2026 • Deadline: application period 1 Nov 2026 – 10 Jan 2027, closes 10 Jan 2027, 13:00 CET (17:00 PKT), NOT midnight • Safety deadline: treat 8 Jan 2027 as your deadline — IT Support only until 8 Jan 2027, 12:00 CET (university closed weekend); start your AU account early • One application: admission + scholarship together, no separate scholarship form • Results: by email 1 Mar 2027; if offered, confirm acceptance by 15 Mar 2027 • Programme-only date: Erasmus Mundus has no single deadline",
    deadlineNote: "UPDATED (checked 31 Dec 2026) • Deadline: application period 1 November 2026 – 10 January 2027, closes 10 January 2027, 13:00 CET (17:00 PKT), NOT midnight • Safety deadline: treat 8 January 2027 as your deadline — IT Support only until 8 January 2027, 12:00 CET (university closed weekend); start your AU account early • One application: admission + Erasmus Mundus scholarship together, no separate scholarship form • Results: by email 1 March 2027 • If offered: confirm acceptance by 15 March 2027 • Programme-only date: Erasmus Mundus has no single deadline; every programme has its own • Official link: https://mundusjournalism.com/admissions",
    warning: "Safety deadline 8 January 2027: IT Support only until 8 Jan 2027, 12:00 CET and the university is closed at the weekend — start your AU account early and do not wait for 10 Jan • Closing time: 10 Jan 2027, 13:00 CET (17:00 PKT), NOT midnight • Programme-only deadline: this date is only for Mundus Journalism 2027–2029, not a general Erasmus Mundus deadline • English: missing English documentation = cannot be considered",
    eligibility: "Bachelor: completed before the programme starts • Applying before graduating: allowed, but document completion by 1 Aug 2027 • Academic performance: above-average expected • Scholarship: 10–15 expected for 2027–2029, all nationalities; not eligible if you already completed a master's of 2+ years after a 3-year bachelor's or previously received an Erasmus Mundus scholarship (self-funded admission still possible) • English: CEFR C1 or above required for all unless native-speaker exempt per Year 2 specialisation; missing English documentation = cannot be considered • IELTS Academic: overall 7.0; Amsterdam track each component 6.5, centre test only, no One Skill Retake, under 2 years old; London/Munich/Prague tracks each component 6.0 with their own format/retake rules — check your chosen specialisation rules before booking a test • Exemption lists shown: Pakistan is not on them",
    steps: ["Open the official admissions page: https://mundusjournalism.com/admissions", "Read the official pages in order: application process https://mundusjournalism.com/admissions/application-process — admission requirements https://mundusjournalism.com/admissions/admission-requirements — tuition, stipends and scholarships https://mundusjournalism.com/admissions/tuition-stipends-and-scholarships", "Create/reactivate your AU account first, wait at least 30 minutes, set your password, wait at least another 30 minutes, set up 2FA, and allow up to 24 hours sync before contacting IT Support; the AU account email gives the Online Registration Form link — start early, IT Support ends 8 January 2027, 12:00 CET", "Choose your Year 2 specialisation carefully: the choice is binding and cannot change after final submission; check that specialisation's English rules before booking any test", "Prepare ONE Application Package PDF (max 100 MB) in the correct order with file name format Firstname Surname – City – EU/EEA or Non-EU citizenship: Application Form PDF first (includes Application Reflections, no separate motivation letter), CV max 2 pages, official graduation certificates + transcripts for all previous studies (certified English translations if not English), signed employer proof of journalism experience, exactly 3 work samples preferably English (links allowed, brief English summary if not English), English proof/exemption/waiver document, 2 signed reference letters on official letterhead (1 academic + 1 professional; unsigned not considered; confidential option via consortium contact on the official page)", "Upload your passport scan SEPARATELY in the Online Registration Form (valid, clear, max 10 MB) — not inside the Application Package PDF", "Draft first if needed: draft submission is possible with placeholder documents if you tick email copy + Save response to edit; edits are allowed until the deadline and the final version before the deadline is the one evaluated", "Submit yourself, complete, on the official portal well before 10 January 2027, 13:00 CET (17:00 PKT), NOT midnight — only complete applications before the deadline are considered and missing documents may make it ineligible; treat 8 January 2027 as your safety deadline", "Results by email 1 March 2027; if offered a place/scholarship, confirm acceptance by 15 March 2027; pay only on the official portal — Viyora collects no fees/documents and gives no guarantee"],
    url: "https://mundusjournalism.com/admissions",
    source: "mundusjournalism.com (official pages, last checked 31 Dec 2026: admissions https://mundusjournalism.com/admissions + application process https://mundusjournalism.com/admissions/application-process + admission requirements https://mundusjournalism.com/admissions/admission-requirements + tuition, stipends and scholarships https://mundusjournalism.com/admissions/tuition-stipends-and-scholarships); general Erasmus Mundus rule: https://erasmus-plus.ec.europa.eu/opportunities/opportunities-for-individuals/students/erasmus-mundus-joint-masters", lastChecked: "31 Dec 2026",
    tuitionNote: "Self-funded tuition 2027–2029 (not applying fee) • Year 1: €9,000 non-EU; EU/EEA no Year 1 tuition under Danish law • Year 2: €12,000 EU/EEA and non-EU • Payment: invoiced in instalments before each semester • Erasmus+ stipend: up to €6,000 for Year 2 expected for non-scholarship students — expected, not guaranteed; applied after course start via Aarhus • Last checked: 31 Dec 2026",
    fieldTags: ["Journalism & Media"],
    fieldNote: "Verified on the official programme pages (checked 31 Dec 2026): Erasmus Mundus Master's in Journalism, Media and Globalisation, 2027–2029 intake • Programme existence is not proof of a scholarship place: 10–15 Erasmus Mundus scholarships expected, all nationalities, no guarantee",
    fieldSourceUrl: "https://mundusjournalism.com/admissions",
    fieldChecked: "31 Dec 2026",
  },
  {
    id: "flood-risk-management", status: "open",
    title: "Flood Risk Management (Erasmus Mundus Joint Master) — OPEN, Partner Countries scholarship deadline 3 January 2027, 23:59 CET; Programme Countries 7 February 2027 (this programme only)",
    institution: "Flood Risk Management consortium (Erasmus Mundus Joint Master)",
    country: "Multiple European countries", region: "Europe", level: "Master",
    subjects: ["Civil Engineering", "Environmental Engineering", "Earth Science & Geology"],
    scholarship: true,
    funding: "Official programme page (checked 1 Jan 2027): Erasmus Mundus scholarships are competitive and final awarding depends on European Commission approval, with the outcome expected at the beginning of April 2027. No scholarship amount is stated in this listing — confirm exactly what the scholarship covers on the official programme page before you apply. We have no link with this programme; apply yourself on its official website — no agent, no guarantee.",
    ielts: "Required", minMarks: null, budget: "Check official site",
    deadline: "2027-02-07", deadlineCutoffAt: "2027-02-08T00:00:00+01:00",
    nextRoundDeadline: "2027-01-03", nextRoundCutoffAt: "2027-01-04T00:00:00+01:00",
    closingSoonPriority: 2,
    nextRoundNote: "Partner Countries (non-European, Pakistan included) scholarship deadline 3 January 2027, 23:59 CET (= 4 January 2027, 03:59 PKT). Programme Countries (and Albania, Bosnia and Herzegovina, Kosovo, Montenegro) close 7 February 2027, 23:59 CET — that 7 February date is NOT for Partner Country applicants — check which category your nationality falls in on the official Scholarships page; do not assume. English test result not ready? Submit by 3 January 2027 and upload the result by 1 February 2027, then re-submit and email the programme. This date is only for Flood Risk Management — Erasmus Mundus has no single deadline; every programme has its own. Last checked 1 Jan 2027.",
    deadlineChipLabel: "Partner Countries (e.g. Pakistan) scholarship deadline 3 Jan 2027, 23:59 CET (03:59 PKT, 4 Jan) · Programme Countries 7 Feb 2027, 23:59 CET — 7 Feb is NOT for Partner Countries",
    deadlineNote: "OPEN NOW — Partner Countries (non-European, e.g. Pakistan) scholarship deadline 3 January 2027, 23:59 CET (= 4 January 2027, 03:59 PKT), and Programme Countries (and Albania, Bosnia and Herzegovina, Kosovo, Montenegro) 7 February 2027, 23:59 CET (official programme page, checked 1 Jan 2027). The 7 February date is NOT for Partner Country applicants. Check the Partner/Programme Country definition for your nationality on the official Scholarships page — do not assume which category you are in. These dates are ONLY for Flood Risk Management — Erasmus Mundus as a whole has no single deadline, and every other programme has its own; you apply to this programme/consortium, never to the European Commission. Applications after your scholarship deadline are considered only for academic admission, not for a scholarship. If your English test result is not ready by 3 January, the official page allows you to upload it by 1 February 2027, re-submit your application and email the programme so scholarship consideration can remain. Outcome expected beginning of April 2027; final awarding depends on European Commission approval. Official page: https://www.floodriskmaster.org/apply — always re-check the exact requirements and closing time there before you submit.",
    warning: "This 3 January 2027, 23:59 CET Partner Countries deadline is ONLY for Flood Risk Management — it is NOT a general Erasmus Mundus deadline, and every programme has its own. Partner Country applicants (e.g. Pakistan) must meet 3 January 2027, 23:59 CET (03:59 PKT, 4 January) — the 7 February 2027 Programme Countries date does not apply to them. Check your category on the official Scholarships page; applications after your scholarship deadline are considered only for academic admission, not for a scholarship.",
    eligibility: "You need a first degree (BSc equivalent, 180 ECTS) with a GPA of at least B/B+ (US) or a UK 2nd upper, in civil/environmental engineering, geosciences, physical geography or a similar subject where mathematics and water subjects were studied, with mathematics and water knowledge and a recognised English test (official programme page, checked 1 Jan 2027). You may apply before your degree is complete if 120 ECTS are already done, but the degree must be complete by 15 August of the year the programme starts. If your English test result is not ready by 3 January, upload it by 1 February 2027, re-submit your application and email the programme so scholarship consideration can remain (official page condition).",
    steps: ["Open the official apply page: https://www.floodriskmaster.org/apply", "Check on the official Scholarships page whether your nationality is a Partner or Programme Country — that decides whether your scholarship deadline is 3 January 2027, 23:59 CET (03:59 PKT, 4 January; Partner Countries) or 7 February 2027, 23:59 CET (Programme Countries only)", "Check your degree subject, GPA, mathematics/water knowledge and recognised English test against the official requirements", "Submit yourself on the official programme website well before your category's scholarship deadline — after it, applications are only for academic admission, not a scholarship", "If your English result is late: upload it by 1 February 2027, re-submit the application and email the programme, exactly as the official page states"],
    url: "https://www.floodriskmaster.org/apply",
    source: "floodriskmaster.org (official programme apply page: https://www.floodriskmaster.org/apply); general Erasmus Mundus rule: https://erasmus-plus.ec.europa.eu/opportunities/opportunities-for-individuals/students/erasmus-mundus-joint-masters", lastChecked: "1 Jan 2027",
    fieldTags: ["Civil Engineering", "Environmental Engineering", "Earth Science & Geology"],
    fieldNote: "Verified on the official programme page (checked 1 Jan 2027): Erasmus Mundus Joint Master in Flood Risk Management for civil/environmental engineering, geosciences and physical geography backgrounds with mathematics and water subjects. Programme existence is not proof of a scholarship place — scholarships are competitive.",
    fieldSourceUrl: "https://www.floodriskmaster.org/apply",
    fieldChecked: "1 Jan 2027",
  },
  {
    id: "groundwatch", status: "open",
    title: "GroundwatCh — Groundwater and Global Change (Erasmus Mundus Joint Master) — OPEN, Partner Countries scholarship deadline 3 January 2027, 23:59 Dutch time/CET; Programme Countries 7 February 2027 (this programme only)",
    institution: "GroundwatCh consortium (Erasmus Mundus Joint Master)",
    country: "Multiple European countries", region: "Europe", level: "Master",
    subjects: ["Environmental Science", "Earth Science & Geology"],
    scholarship: true,
    funding: "Official programme page (checked 1 Jan 2027): about 15 Erasmus Mundus scholarships per year, competitive, covering participation costs (tuition, library/laboratory, full insurance and mandatory costs) plus €1,400 per month for 2 years. We have no link with this programme; apply yourself on its official website — no agent, no guarantee.",
    ielts: "Check programme", minMarks: null, budget: "Check official site",
    deadline: "2027-02-07", deadlineCutoffAt: "2027-02-08T00:00:00+01:00",
    nextRoundDeadline: "2027-01-03", nextRoundCutoffAt: "2027-01-04T00:00:00+01:00",
    closingSoonPriority: 3,
    nextRoundNote: "Partner Countries (non-European, e.g. Pakistan) scholarship deadline 3 January 2027, 23:59 Dutch time/CET (= 4 January 2027, 03:59 PKT). Programme Countries close 7 February 2027, 23:59 Dutch time/CET — that 7 February date is NOT for Partner Country applicants — your nationality decides your category, so check the official list on the programme page. English test result not ready? Submit your application by your scholarship deadline and upload the result by 1 February 2027, exactly as the official page allows. Outcome will be told in April 2027; after your scholarship deadline, an application is only for academic admission, not for a scholarship. This date is only for GroundwatCh — Erasmus Mundus has no single deadline; every programme has its own. Last checked 1 Jan 2027.",
    deadlineChipLabel: "Partner Countries (e.g. Pakistan) scholarship deadline 3 Jan 2027, 23:59 Dutch time/CET (03:59 PKT, 4 Jan) · Programme Countries 7 Feb 2027 — 7 Feb is NOT for Partner Countries",
    deadlineNote: "OPEN NOW — Partner Countries (non-European, e.g. Pakistan) scholarship deadline 3 January 2027, 23:59 Dutch time/CET (= 4 January 2027, 03:59 PKT), and Programme Countries 7 February 2027, 23:59 Dutch time/CET (official programme page, checked 1 Jan 2027). The 7 February date is NOT for Partner Country applicants. These dates are ONLY for GroundwatCh — Erasmus Mundus as a whole has no single deadline, and every other programme has its own; you apply to this programme/consortium, never to the European Commission. There is no separate scholarship form: in the admission application you must select 'Erasmus Mundus scholarship' at the funding question. Applications after your scholarship deadline are considered only for academic admission, not for a scholarship. English test result not ready by 3 January? The official page allows uploading it by 1 February 2027 if your application is submitted by the scholarship deadline — follow the official page condition exactly. Outcome expected April 2027. Official page: https://www.groundwatermaster.eu/scholarships — always re-check the exact requirements and closing time there before you submit.",
    warning: "This 3 January 2027, 23:59 Dutch time/CET Partner Countries deadline is ONLY for GroundwatCh — it is NOT a general Erasmus Mundus deadline, and every programme has its own. Partner Country applicants (e.g. Pakistan) must meet 3 January 2027, 23:59 Dutch time/CET (03:59 PKT, 4 January) — the 7 February 2027 Programme Countries date does not apply to them, and applications after the scholarship deadline are considered only for academic admission, not for a scholarship. There is no separate scholarship form: you must select 'Erasmus Mundus scholarship' at the funding question in the admission application, and if you have already received an Erasmus Mundus Joint Master scholarship before, you are not eligible again.",
    eligibility: "Check your exact academic entry requirements on the official programme page before applying — this listing does not replace them (checked 1 Jan 2027). Your nationality decides your deadline category: Programme Countries are Austria, Belgium, Bulgaria, Croatia, Cyprus, Czech Republic, Denmark, Estonia, Finland, France, Germany, Greece, Hungary, Iceland, Italy, Latvia, Liechtenstein, Lithuania, Luxembourg, Malta, Netherlands, Norway, North Macedonia, Poland, Portugal, Romania, Serbia, Slovenia, Slovakia, Spain, Sweden and Türkiye, and Partner Countries are all other countries (official programme page). If you hold double nationality, state your chosen nationality in the application. If you have already received an Erasmus Mundus Joint Master scholarship before, you are not eligible again.",
    steps: ["Open the official scholarships page: https://www.groundwatermaster.eu/scholarships", "Check your nationality against the official Programme Countries list — that decides whether your scholarship deadline is 3 January 2027, 23:59 Dutch time/CET (03:59 PKT, 4 January; Partner Countries) or 7 February 2027, 23:59 Dutch time/CET (Programme Countries only)", "In the admission application, select 'Erasmus Mundus scholarship' at the funding question — there is no separate scholarship form", "Submit yourself on the official programme website well before your category's scholarship deadline — after it, applications are only for academic admission, not a scholarship", "Outcome expected April 2027 — keep checking the official programme page"],
    url: "https://www.groundwatermaster.eu/scholarships",
    source: "groundwatermaster.eu (official programme scholarships page: https://www.groundwatermaster.eu/scholarships); general Erasmus Mundus rule: https://erasmus-plus.ec.europa.eu/opportunities/opportunities-for-individuals/students/erasmus-mundus-joint-masters", lastChecked: "1 Jan 2027",
    fieldTags: ["Environmental Science", "Earth Science & Geology"],
    fieldNote: "Verified on the official programme page (checked 1 Jan 2027): Erasmus Mundus Joint Master in Groundwater and Global Change — environmental science, geology/geosciences, water/groundwater and climate. Programme existence is not proof of a scholarship place — about 15 scholarships per year, competitive.",
    fieldSourceUrl: "https://www.groundwatermaster.eu/scholarships",
    fieldChecked: "1 Jan 2027",
  },
  {
    id: "cybersure", status: "open",
    title: "CYBERSURE — Cybersecurity and Assurance (Erasmus Mundus Joint Master) — OPEN, application deadline 4 January 2027, 23:59 GMT+1 (this programme only)",
    institution: "CYBERSURE consortium (Erasmus Mundus Joint Master)",
    country: "Multiple European countries", region: "Europe", level: "Master",
    subjects: ["Cybersecurity", "Computer Science", "Information Systems"],
    scholarship: true,
    funding: "Official programme page (checked 1 Jan 2027): full and partial scholarships are offered for 25–35 students per year, and the Erasmus Mundus scholarship covers tuition fees, travel costs and a monthly living allowance — the official page states no amount, so no amount is claimed here. Scholarships are competitive; confirm exactly what is covered on the official programme page before you apply. We have no link with this programme; apply yourself on its official website — no agent, no guarantee.",
    ielts: "Required", minMarks: null, budget: "Check official site",
    deadline: "2027-01-04", deadlineCutoffAt: "2027-01-05T00:00:00+01:00",
    closingSoonPriority: 1,
    deadlineTimeLabel: "23:59 GMT+1 (03:59 PKT, 5 Jan)",
    closingSoonNote: "This date is only for the CYBERSURE programme — Erasmus Mundus has no single deadline; every programme has its own (most close October–January). Deadline 4 January 2027, 23:59 GMT+1 (= 5 January 2027, 03:59 PKT). Only English test results and recommendation letters may still arrive by 18 January 2027 — every other document is due by 4 January, and non-EU/EEA applicants must have their Bachelor's degree completed with certificate + consolidated transcripts uploaded by 4 January.",
    deadlineNote: "OPEN NOW — application period 16 November 2026, 09:00 GMT+1 to 4 January 2027, 23:59 GMT+1 (= 5 January 2027, 03:59 PKT), when the online form closes; there is no extension of the main form (official programme page, checked 1 Jan 2027). All documents are due by 4 January EXCEPT English test results and recommendation letters, which may arrive by 18 January 2027. Non-EU/EEA applicants: Bachelor's degree must be completed and the degree certificate + consolidated transcripts uploaded by 4 January. This deadline is ONLY for CYBERSURE — Erasmus Mundus as a whole has no single deadline, and every other programme has its own; you apply to this programme/consortium, never to the European Commission. English test results must reach the CYBERSURE Admissions Office by 18 January 2027 — after that, no exception (official page). Selection results come by March 2027 at the latest; the offer-acceptance deadline is the one instructed in your offer letter (official page line: 31 May 2027); EU/EEA applicants with an incomplete degree must graduate by 31 July 2027, and certified copies must arrive by 15 August 2027. Official page: https://www.cybersure-master.eu/admission — always re-check the exact requirements and closing time there before you submit.",
    warning: "This 4 January 2027, 23:59 GMT+1 deadline is ONLY for CYBERSURE — it is NOT a general Erasmus Mundus deadline, and every programme has its own. Applicants from outside the EU/EEA must submit their final degree certificate and consolidated transcripts by the 4 January deadline — if your degree is not complete yet, read the official page very carefully before applying. Only English test results and recommendation letters may arrive by 18 January 2027 (no exception after that) — all other documents, including non-EU/EEA degree certificate + consolidated transcripts, are due by 4 January 2027, 23:59 GMT+1 (03:59 PKT, 5 January).",
    eligibility: "You need a bachelor's degree in Computer Science, Information Technology or a related field (180 ECTS / at least 3 years) from a recognised institution, and all nationalities may apply for this English-taught programme across seven European universities with 25–35 students per year (official programme page, checked 1 Jan 2027). Applicants from outside the EU/EEA must submit the final degree certificate and consolidated transcripts by the 4 January 2027 deadline; EU/EEA final-year students must graduate by 31 July 2027, and certified copies must arrive by 15 August 2027. English: IELTS Academic minimum 6.5 overall with Writing 6.0; or TOEFL iBT taken before 21 January 2026 scoring 92 with Writing 22; or TOEFL iBT taken on/after 21 January 2026 scoring 4.5/4.5/4.5; or C1 Advanced grade A/B/C; or C2 Proficiency grade A/B/C/C1. Scores cannot be combined; IELTS/TOEFL are valid 2 years and tests taken on/after 16 November 2024 are acceptable; IELTS Online and TOEFL Home Edition are accepted; exemptions apply only on the official page's conditions.",
    steps: ["Open the official admission page: https://www.cybersure-master.eu/admission", "Check your bachelor's field, degree documents and English score against the official requirements — outside EU/EEA, final degree certificate and consolidated transcripts are due by 4 January 2027", "Submit yourself on the official programme website well before 4 January 2027, 23:59 GMT+1, with all documents", "English test results and recommendation letters may reach the CYBERSURE Admissions Office by 18 January 2027 — no exception after that; every other document must already be in by 4 January 2027", "Selection results by March 2027 at the latest; accept any offer by the deadline instructed in your offer letter (official page line: 31 May 2027), and make sure certified copies arrive by 15 August 2027"],
    url: "https://www.cybersure-master.eu/admission",
    source: "cybersure-master.eu (official programme admission page: https://www.cybersure-master.eu/admission); general Erasmus Mundus rule: https://erasmus-plus.ec.europa.eu/opportunities/opportunities-for-individuals/students/erasmus-mundus-joint-masters", lastChecked: "1 Jan 2027",
    fieldTags: ["Cybersecurity", "Computer Science", "Information Systems"],
    fieldNote: "Verified on the official programme page (checked 1 Jan 2027): Erasmus Mundus Joint Master in Cybersecurity and Assurance for Computer Science, Information Technology and related bachelor's degrees. Programme existence is not proof of a scholarship place — full and partial scholarships are competitive.",
    fieldSourceUrl: "https://www.cybersure-master.eu/admission",
    fieldChecked: "1 Jan 2027",
  },
  {
    id: "globe-erasmus", status: "open",
    title: "GLOBE — Global Change Ecology and Biodiversity Management, 3rd edition 2027–2029 (Erasmus Mundus) — OPEN, Stage 1 deadline 4 January 2027, no application fee (this programme only)",
    institution: "GLOBE consortium, coordinated by Universidad Rey Juan Carlos (Erasmus Mundus Joint Master)",
    country: "Multiple European countries", region: "Europe", level: "Master",
    subjects: ["Environmental Science", "Agriculture"],
    scholarship: true,
    funding: "OPEN (checked 1 Jan 2027) • Scholarship: Erasmus Mundus Joint Masters scholarships cover the full 24 months including all participation fees + €1,400/month stipend • Places: up to 25 students in the 3rd edition (2027–2029); number of scholarships not stated — competitive, no guarantee • Participation costs shown on the official apply page are worded for the SECOND edition (2026–2028), not 2027–2029 — do not treat them as the current fee; check official page • Guidance only: apply yourself on the official portal; Viyora collects no fees/documents",
    ielts: "Required", minMarks: null, budget: "Free to apply",
    deadline: "2027-01-04",
    closingSoonPriority: 2,
    closingSoonNote: "Deadline: Stage 1 online form 28 Sep 2026–4 Jan 2027 — no closing clock time stated in the official wording — confirm the closing time on the official page and do not wait for the last day; submit by 3 Jan 2027 • Stage 1: form only, no supporting documents, no application fee • English B2 must already be met by 4 Jan 2027 (IELTS 5.5 / TOEFL iBT 72 / Cambridge B2 160); medium-of-instruction letter NOT accepted • Stage 2: Jan–Feb 2027, shortlisted applicants only • Programme-only date — Erasmus Mundus has no single deadline",
    deadlineNote: "OPEN NOW (checked 1 Jan 2027) • Deadline: Stage 1 online form open 28 September 2026 to 4 January 2027 — no closing clock time is stated in the official wording, so confirm the closing time on the official apply page, do not wait for the last day, and submit by 3 January 2027 — do not rely on an invented hour • Stage 1: online form only, no supporting documents required at this point, no application fee • Stage 2: January–February 2027, shortlisted applicants only, supporting documents then • Places: up to 25 students, 3rd edition 2027–2029 • Fee: FREE — official page states there is no application fee • Link: https://globe-master.eu/apply/ • Last checked: 1 Jan 2027 • This date is only for GLOBE — Erasmus Mundus has no single deadline",
    warning: "Stage 1 application period runs to 4 January 2027 with no closing clock time stated in the official wording — confirm the closing time on the official page, do not wait for the last day, and submit by 3 January 2027. English B2 must already be met by the Stage 1 deadline and a medium-of-instruction certificate is NOT accepted as proof. Programme-only deadline — Erasmus Mundus has no single deadline.",
    eligibility: "Degree: BSc or equivalent of at least 180 ECTS in biology, agriculture or environmental sciences, forestry, earth and environmental geography, natural resources or equivalent • English: minimum CEFR B2 met by the Stage 1 deadline 4 January 2027 — IELTS at least 5.5, TOEFL iBT at least 72, or Cambridge B2 score at least 160; medium-of-instruction letter not accepted; exemption only for nationals/BSc graduates of majority English-speaking countries (official list) • Stage 1 form asks: personal data, BSc details with GPA plus minimum passing and maximum possible grades, English certificate name and scores, link to a 1–2 minute introduction/motivation video, contact details for 2 referees • Declared data must match Stage 2 documents exactly — inconsistencies can mean rejection",
    steps: ["Open the official GLOBE apply page: https://globe-master.eu/apply/", "Check your BSc field (180 ECTS) and English B2 score — IELTS 5.5 / TOEFL iBT 72 / Cambridge B2 160 must be met by 4 January 2027; medium-of-instruction letter does not count", "Prepare a 1–2 minute introduction/motivation video link and contact details for 2 referees; note your exact GPA with your transcript's minimum passing and maximum possible grades", "Submit the Stage 1 online form yourself before 4 January 2027 — form only, no documents, no application fee; no closing time is stated in the official wording, so confirm it on the official page and submit by 3 January 2027 — do not wait for the last day", "If shortlisted, Stage 2 in January–February 2027: passport, authenticated/Apostille degree + translations, transcripts, official English proof, Europass CV, declaration of veracity and postgraduate eligibility certificate if your degree is outside the EHEA — never pay an agent"],
    url: "https://globe-master.eu/apply/",
    source: "globe-master.eu (official GLOBE apply page, last checked 1 Jan 2027: https://globe-master.eu/apply/)", lastChecked: "1 Jan 2027",
    tuitionNote: "Applying fee: FREE — official apply page states there is no application fee • Participation costs on the official page are worded for the second edition (2026–2028: €4,500/year Programme countries, €9,000/year third countries not associated) — that is NOT a confirmed 2027–2029 fee; check official page • Scholarship if awarded: full participation fees for 24 months + €1,400/month • Last checked: 1 Jan 2027",
    fieldTags: ["Environmental Science", "Agriculture"],
    fieldNote: "Verified on the official GLOBE apply page (checked 1 Jan 2027): Erasmus Mundus Joint Master in Global Change Ecology and Biodiversity Management, 3rd edition 2027–2029, up to 25 students. Programme existence is not proof of a scholarship place — scholarships are competitive.",
    fieldSourceUrl: "https://globe-master.eu/apply/",
    fieldChecked: "1 Jan 2027",
  },
  {
    id: "ilspsd-erasmus", status: "open",
    title: "ILSPSD — International Law of Security, Peace and Sustainable Development 2027–2029 (Erasmus Mundus) — OPEN, scholarship deadline 4 January 2027, 23:59 CET (this programme only)",
    institution: "ILSPSD consortium, coordinated by Leuphana University of Lüneburg (Erasmus Mundus Joint Master)",
    country: "Multiple European countries", region: "Europe", level: "Master",
    subjects: ["Law", "Political Science", "International Relations", "Social Sciences"],
    scholarship: true,
    funding: "OPEN (checked 1 Jan 2027) • Scholarship: €1,400/month for the full 24 months (travel, visa, installation, subsistence) + tuition fee exemption for scholarship recipients • Separate routes: scholarship application and self-funded application are separate procedures — use the scholarship form by 4 Jan 2027 if you need funding • Competitive, no guarantee • Guidance only: apply yourself on the official portal; Viyora collects no fees/documents",
    ielts: "Required", minMarks: null, budget: "Check official site",
    deadline: "2027-01-04", deadlineCutoffAt: "2027-01-05T00:00:00+01:00",
    closingSoonPriority: 3,
    deadlineTimeLabel: "23:59 CET (03:59 PKT, 5 Jan) — scholarship deadline",
    closingSoonNote: "Deadline: scholarship applications to 4 Jan 2027, 23:59 CET (03:59 PKT, 5 Jan) • Self-funded: to 31 Mar 2027, 23:59 CEST (02:59 PKT, 1 Apr) — no scholarship in that round • Tracks: LL.M. (60 ECTS law) or M.A. (60 ECTS relevant subjects) at Leuphana first • Fee: check official portal • Programme-only date — Erasmus Mundus has no single deadline",
    deadlineNote: "OPEN NOW (checked 1 Jan 2027) • Deadline: EMJM Scholarship application platform for the second intake (2027–2029) open until 4 January 2027, 23:59 CET (03:59 PKT, 5 Jan) • Self-funded applications stay open separately until 31 March 2027, 23:59 CEST (02:59 PKT, 1 Apr) — scholarship seekers must not wait for that date: after 4 January there is no scholarship, only the self-funded route • Apply online only through Leuphana's ILSPSD application portal; separate scholarship and self-funded procedures • Fee: application fee not stated on the official pages read — check official portal, never pay an agent • Link: https://master-international-law-erasmusmundus.eu/ • Last checked: 1 Jan 2027 • This date is only for ILSPSD — Erasmus Mundus has no single deadline",
    warning: "Scholarship deadline 4 January 2027, 23:59 CET (03:59 PKT, 5 Jan) — the 31 March 2027, 23:59 CEST date is a separate self-funded route only, with no scholarship. If you miss the scholarship deadline, do not expect funding later; the self-funded chance itself stays open to 31 March. Use the scholarship application form, not the self-funded form. Programme-only deadline — Erasmus Mundus has no single deadline.",
    eligibility: "Degree: undergraduate degree of at least 180 ECTS (or equivalent) from a fully accredited institution, granting access to master's studies in the issuing country • LL.M. track: 60 ECTS in law • M.A. track: 60 ECTS in relevant subjects (e.g. law, political science, international relations or related social sciences); track-specific requirements also apply for the Semester 3 partner (Glasgow, ULB Brussels, NOVA Lisbon or Tartu) • English: CEFR C1 minimum with a recognised test, unless your first language is English or your undergraduate degree was completed in English in a listed English-official-language country — check the official list and test scores before applying",
    steps: ["Open the official ILSPSD consortium site: https://master-international-law-erasmusmundus.eu/ and read the Step-by-Step Application Guide before starting", "Choose LL.M. track (60 ECTS law) or M.A. track (60 ECTS relevant subjects) and your Semester 3 partner track; check track-specific entry requirements", "Apply online only through Leuphana's ILSPSD application portal using the EMJM Scholarship form — separate from the self-funded form", "Submit yourself complete before 4 January 2027, 23:59 CET (03:59 PKT, 5 Jan) for scholarship consideration; self-funded applications close 31 March 2027, 23:59 CEST", "Scholarship if awarded: €1,400/month for 24 months + tuition exemption; never pay an agent or a central Erasmus form"],
    url: "https://master-international-law-erasmusmundus.eu/",
    source: "master-international-law-erasmusmundus.eu + leuphana.de (official ILSPSD consortium and Leuphana pages, last checked 1 Jan 2027: https://master-international-law-erasmusmundus.eu/ + https://www.leuphana.de/en/graduate-school/masters-programmes/international-law-of-security-peace-sustainable-development.html)", lastChecked: "1 Jan 2027",
    tuitionNote: "Applying fee: not stated on the official pages read — check official portal before paying; never pay an agent • Scholarship if awarded: €1,400/month for 24 months + tuition fee exemption • Self-funded tuition: check official consortium fees page for the 2027–2029 amount before applying • Last checked: 1 Jan 2027",
    fieldTags: ["International Law", "Political Science", "International Relations"],
    fieldNote: "Verified on the official ILSPSD consortium and Leuphana pages (checked 1 Jan 2027): Erasmus Mundus Joint Master in International Law of Security, Peace and Sustainable Development (LL.M./M.A. tracks), second intake 2027–2029. Programme existence is not proof of a scholarship place — scholarships are competitive.",
    fieldSourceUrl: "https://master-international-law-erasmusmundus.eu/",
    fieldChecked: "1 Jan 2027",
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
    deadline: "2027-01-07", deadlineCutoffAt: "2027-01-07T13:00:00+00:00",
    deadlineTimeLabel: "13:00 UK time",
    closingSoonNote: "This date is only for the IMSISS programme — Erasmus Mundus has no single deadline; every programme has its own (most close October–January). A University of Glasgow offer must come first for the scholarship (see warning below). Glasgow portal: once you start, you have 42 days to submit and can save and return. For September 2027 entry, all final documents are due by 21 August 2027, 23:59 UK time.",
    closingSoonWarning: "You must already hold a conditional or unconditional offer from the University of Glasgow to be considered for the scholarship — if your status is 'holding for documents' at the 7 January 2027 deadline, you will not be considered for a scholarship at all.",
    deadlineNote: "OPEN NOW — scholarship deadline 7 January 2027, 13:00 UK time (date unchanged), with all required documents including English proficiency proof submitted by then for scholarship consideration (official apply page, checked 30 Dec 2026). Apply online through the University of Glasgow portal: once you start, you have 42 days to submit and can save and return. Search options: Postgraduate Taught, Admit Term 2027/8, Full time, Programme Description 'Security'. Documents: degree certificate(s), transcripts, official English translations, 2 reference letters (headed paper, signed, dated within 24 months, official email; at least 1 academic), English evidence, CV, passport photo-page copy and personal statement. For September 2027 entry, all final documents must be in by 21 August 2027, 23:59 UK time. This deadline is ONLY for IMSISS — Erasmus Mundus as a whole has no single deadline, and every other programme has its own; you apply to this programme/consortium, never to the European Commission. For the scholarship you must first hold a conditional or unconditional offer from the University of Glasgow; if your status is 'holding for documents' at the deadline, you will not be considered for a scholarship. Results expected April 2027. Official pages: https://www.securityintelligence-erasmusmundus.eu/apply/ and https://www.securityintelligence-erasmusmundus.eu/scholarships-fees-and-funding/other-funding-opportunities/ — always re-check the exact requirements and closing time there before you submit.",
    warning: "This 7 January 2027, 13:00 UK time scholarship deadline is ONLY for IMSISS — it is NOT a general Erasmus Mundus deadline, and every programme has its own. You must already hold a conditional or unconditional offer from the University of Glasgow to be considered for the scholarship — if your status is 'holding for documents' at the deadline, you will not be considered for a scholarship at all. All required documents including English proficiency proof are due by the scholarship deadline; for September 2027 entry all final documents are due by 21 August 2027, 23:59 UK time, and a 'holding for documents' status will not be considered. If you have already received an Erasmus Mundus Joint Master scholarship before, you are not eligible.",
    eligibility: "You need a strict UK 2:1 Honours degree or international equivalent in a humanities or social sciences background (official apply page, checked 30 Dec 2026). Eligible backgrounds include Politics, International Relations, History, Peace Studies, Area/Cultural Studies, Law, Sociology, Anthropology, Criminology, Human Geography, Computing Science, Literature, Philosophy, Organizational Studies, Social/Public Policy, Global Studies, Psychology, Media/Journalism, Modern Languages, Economics, Environmental Studies and Management/Business. For Pathway B (Trento), Computer Science, Engineering and Philosophy backgrounds are not eligible, and a second language other than English/Italian at B2 level is required. For the scholarship you must first hold a conditional or unconditional University of Glasgow offer, with all documents including English proof by the deadline; previous Erasmus Mundus Joint Master scholarship holders are not eligible.",
    steps: ["Open the official apply page: https://www.securityintelligence-erasmusmundus.eu/apply/", "In the Glasgow portal search: Postgraduate Taught, Admit Term 2027/8, Full time, Programme Description 'Security' — once you start, you have 42 days to submit and can save and return", "Apply for admission first and secure a conditional or unconditional University of Glasgow offer — without it, you cannot be considered for the scholarship", "Upload: degree certificate(s), transcripts, official English translations, 2 reference letters (headed paper, signed, dated within 24 months, official email; at least 1 academic), English evidence, CV, passport photo-page copy and personal statement", "Submit yourself well before 7 January 2027, 13:00 UK time for scholarship consideration — 'holding for documents' status at the deadline means no scholarship consideration", "For September 2027 entry, all final documents by 21 August 2027, 23:59 UK time; results expected April 2027 — keep checking the official programme page"],
    url: "https://www.securityintelligence-erasmusmundus.eu/apply/",
    source: "securityintelligence-erasmusmundus.eu (official programme apply page: https://www.securityintelligence-erasmusmundus.eu/apply/ + funding page: https://www.securityintelligence-erasmusmundus.eu/scholarships-fees-and-funding/other-funding-opportunities/); general Erasmus Mundus rule: https://erasmus-plus.ec.europa.eu/opportunities/opportunities-for-individuals/students/erasmus-mundus-joint-masters", lastChecked: "30 Dec 2026",
    fieldTags: ["Political Science", "International Relations", "Social Sciences", "Law (LLB)"],
    fieldNote: "Verified on the official programme pages (checked 30 Dec 2026): Erasmus Mundus International Master in Security, Intelligence and Strategic Studies for humanities/social sciences backgrounds including Politics, International Relations and Law. Programme existence is not proof of a scholarship place — scholarships are competitive and need a University of Glasgow offer first.",
    fieldSourceUrl: "https://www.securityintelligence-erasmusmundus.eu/scholarships-fees-and-funding/other-funding-opportunities/",
    fieldChecked: "30 Dec 2026",
  },
  {
    id: "europubhealth-plus", status: "open",
    title: "Europubhealth+ — European Master in Public Health (Erasmus Mundus Joint Master) — OPEN, scholarship deadline 8 January 2027, 13:00 CET, January round only (this programme only)",
    institution: "Europubhealth+ consortium (Erasmus Mundus Joint Master)",
    country: "Multiple European countries", region: "Europe", level: "Master",
    subjects: ["Public Health"],
    scholarship: true,
    funding: "Official programme page (checked 30 Dec 2026): Erasmus Mundus scholarships are awarded only in the January (first) round — the 24 March 2027, 13:00 CET self-funded deadline is not a scholarship deadline, and no scholarship amount is stated in this listing. Funding is limited and there is no guarantee — the official advice is to explore alternative funding in advance. Scholarships are competitive; confirm exactly what the scholarship covers on the official programme page before you apply. We have no link with this programme; apply yourself on its official website — no agent, no guarantee.",
    ielts: "Required", minMarks: null, budget: "Check official site",
    deadline: "2027-01-08", deadlineCutoffAt: "2027-01-08T13:00:00+01:00",
    deadlineTimeLabel: "13:00 CET",
    closingSoonNote: "This date is only for the Europubhealth+ programme — Erasmus Mundus has no single deadline; every programme has its own (most close October–January). Scholarships are only in this January round (results mid-March 2027); the 24 March 2027, 13:00 CET deadline is self-funded only (results mid-May 2027), not for a scholarship. Funding is limited — no guarantee.",
    deadlineNote: "OPEN NOW — scholarship deadline 8 January 2027, 13:00 CET in the January (first) round, submit before that time; January results in mid-March 2027. The self-funded deadline is 24 March 2027, 13:00 CET, results mid-May 2027, and a March application is not considered for a scholarship (official programme page, checked 30 Dec 2026). This deadline is ONLY for Europubhealth+ — Erasmus Mundus as a whole has no single deadline, and every other programme has its own; you apply to this programme/consortium, never to the European Commission. Apply on the eMundus portal: the whole application is in English, with the required documents uploaded. Choose two different countries for the two years; neither may be your country of residence at enrolment. Language proficiency proof is mandatory — without it your application is not reviewed — so book your test early, as the official page advises. If you will need a visa, the official advice is to apply before the January deadline. Best-ranked January candidates have a 15-minute online interview on 18 February 2027, slots 08:00–20:00 CET, and the date/time cannot be changed; the shortlist is informed 1 week before and the exact slot 4 days before. Funding is limited with no guarantee — explore alternative funding in advance. Official page: https://www.europubhealth.org/application-procedure/ — always re-check the exact requirements and closing time there before you submit.",
    warning: "This 8 January 2027, 13:00 CET scholarship deadline is ONLY for Europubhealth+ — it is NOT a general Erasmus Mundus deadline, and every programme has its own. Scholarships are awarded only in the January round: the 24 March 2027 deadline is self-funded only, so a March application cannot get a scholarship. Language proficiency proof is mandatory — without it, your application is not reviewed. Funding is limited, no guarantee: explore alternative funding in advance. If shortlisted, the 18 February 2027 interview slot (08:00–20:00 CET) cannot be changed.",
    eligibility: "Language proficiency proof is mandatory — without it your application is not reviewed — and you must choose two different countries for the two years, neither of which may be your country of residence at enrolment (official programme page, checked 30 Dec 2026). Book your language test early, as the official page advises, and check your exact academic entry requirements on the official application-procedure page before applying — this listing does not replace them. If you will need a visa, the official advice is to apply before the January deadline.",
    steps: ["Open the official application-procedure page: https://www.europubhealth.org/application-procedure/", "Book your language test early — language proficiency proof is mandatory and without it your application is not reviewed", "Choose two different countries for the two years, neither being your country of residence at enrolment; explore alternative funding in advance — funding is limited, no guarantee", "Submit yourself on eMundus, whole application in English with required documents uploaded, before 8 January 2027, 13:00 CET for scholarship consideration — 24 March 2027, 13:00 CET is self-funded only", "Best-ranked January candidates: 15-minute online interview 18 February 2027, slots 08:00–20:00 CET, no date/time change (shortlist told 1 week before, exact slot 4 days before); January results mid-March 2027, self-funded results mid-May 2027"],
    url: "https://www.europubhealth.org/application-procedure/",
    source: "europubhealth.org (official programme application-procedure page: https://www.europubhealth.org/application-procedure/); general Erasmus Mundus rule: https://erasmus-plus.ec.europa.eu/opportunities/opportunities-for-individuals/students/erasmus-mundus-joint-masters", lastChecked: "30 Dec 2026",
    medicalFields: ["Public Health & Epidemiology"],
    medicalNote: "Verified on the official programme page (checked 30 Dec 2026): European Master in Public Health (Erasmus Mundus Joint Master) — a public-health master's, not an MBBS/BDS or clinical-degree route. Scholarships only in the January round (deadline 8 January 2027, 13:00 CET); March is self-funded only.",
    medicalSourceUrl: "https://www.europubhealth.org/application-procedure/",
    fieldTags: ["Public Health & Epidemiology"],
    fieldNote: "Verified on the official programme page (checked 30 Dec 2026): Erasmus Mundus Joint Master European Master in Public Health. Programme existence is not proof of a scholarship place — scholarships are competitive and only in the January round.",
    fieldSourceUrl: "https://www.europubhealth.org/application-procedure/",
    fieldChecked: "30 Dec 2026",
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
    deadline: "2027-01-14", deadlineCutoffAt: "2027-01-14T13:00:00+00:00",
    deadlineTimeLabel: "13:00 UK time",
    deadlineNote: "Deadline: Scholarship applications (all tracks) close 14 January 2027, 13:00 UK time • Results: April 2027 • Apply: University of Glasgow online system only — email applications/documents are not accepted • Self-funded Tracks A, B, C, E, F, G: EU/International 8 July 2027, 23:59 UK time; Home/RUK 24 August 2027, 23:59 UK time • Self-funded Track D: also 14 January 2027, 13:00 UK time • Self-funded Track I: 14 June 2027, 13:00 UK time • Track H: not recruiting for the 2027 intake • Track choice: choose only 1 study track and specify it on the application • Documents: everything required at initial submission — no resubmission opportunity, assessment is on the initial documents only • This date is only for GLOCAL — Erasmus Mundus has no single deadline; every programme has its own",
    closingSoonNote: "Deadline: Scholarship (all tracks) 14 January 2027, 13:00 UK time • Results: April 2027 • Apply: Glasgow online only — no email applications/documents • Documents: all at initial submission, no resubmission • Track: choose only 1; Track H not recruiting for 2027 • Programme-only date — Erasmus Mundus has no single deadline",
    warning: "Programme-only deadline — Erasmus Mundus has no single deadline and no central application form. Apply direct to this programme on its official page; do not use another programme date.",
    eligibility: "Track: choose only 1 study track and specify it on the application; Track H is not recruiting for the 2027 intake • Documents: all required documents at initial submission — no resubmission, assessment on initial documents only • English proof: must be ready by the scholarship deadline • References: 2, on headed paper, dated within 24 months, signed (a typed name is not enough), at least 1 academic, from an official email — references from personal email are not accepted • Check the official GLOCAL entry requirements and track rules before applying",
    steps: ["Open the official GLOCAL how-to-apply page: https://globallocal-erasmusmundus.eu/how-to-apply/", "Choose only 1 study track (not Track H — not recruiting for 2027) and specify it on the application", "Prepare every document before submitting: Scholarship/Self-Funding form; CV (Europass preferred); 2 signed references on headed paper dated within 24 months, at least 1 academic, official email only; transcripts + degree certificates (original + official English translation where applicable); English proof ready by the scholarship deadline; colour scan of passport photo page; personal statement maximum 1200 words", "Submit yourself only through the University of Glasgow online system before 14 January 2027, 13:00 UK time for scholarship — email applications/documents are not accepted and there is no resubmission", "Results April 2027; never pay an agent or a central Erasmus form"],
    url: "https://globallocal-erasmusmundus.eu/how-to-apply/",
    source: "globallocal-erasmusmundus.eu (official GLOCAL how-to-apply page: https://globallocal-erasmusmundus.eu/how-to-apply/)", lastChecked: "30 Dec 2026",
    fieldTags: ["History", "Social Sciences", "Business"],
    fieldNote: "Programme field and application rules verified on the official GLOCAL how-to-apply page checked 30 Dec 2026; exact entry background is in eligibility and on the official page.",
    fieldSourceUrl: "https://globallocal-erasmusmundus.eu/how-to-apply/",
    fieldChecked: "30 Dec 2026",
  },
  {
    id: "euroculture-erasmus", status: "open",
    title: "Euroculture — Society, Politics and Culture in a Global Context 2027–2029 (Erasmus Mundus) — OPEN, scholarship complete application by 15 January 2027 (this programme only)",
    institution: "Euroculture consortium (Erasmus Mundus Joint Master)",
    country: "Multiple European countries", region: "Europe", level: "Master",
    subjects: ["Social Sciences", "History", "Political Science"],
    scholarship: true,
    funding: "Scholarship: €1,400/month for 24 months (total €33,600), full tuition waiver and health insurance (official Euroculture admissions page, checked 30 Dec 2026) • Separate scholarship form: none — everything through the Euroculture Online Application Tool • Places are competitive; this listing does not promise a scholarship place • Guidance only: apply yourself direct to the programme; no agent and no guarantee",
    ielts: "Required", minMarks: null, budget: "Check official site",
    deadline: "2027-01-15",
    closingSoonPriority: 4,
    deadlineNote: "Deadline: Scholarship complete application by 15 January 2027 — the official page states no closing time, so submit a day early and do not rely on an invented hour • Intake: 2027–2029, applications open since 15 October 2026, 7 European partner universities • Self-funded recommended: non-EU/EEA passport 1 May 2027; EU/EEA 1 June 2027; self-funded rolling evaluation from end March 2027 • Bachelor rule: scholarship applicants must complete their Bachelor's by 15 January 2027 with official proof; self-funded applicants may apply before graduating if studies complete before the programme starts • Results: expected end March 2027 • This date is only for Euroculture — Erasmus Mundus has no single deadline",
    closingSoonNote: "Deadline: Scholarship complete application by 15 January 2027 (date only — no closing time stated officially; submit a day early) • Scholarship: €1,400/month × 24 months, full tuition waiver, health insurance; no separate form • Self-funded recommended: non-EU/EEA 1 May 2027, EU/EEA 1 June 2027 • Programme-only date — Erasmus Mundus has no single deadline",
    warning: "Programme-only deadline — Erasmus Mundus has no single deadline and no central application form. Apply direct to this programme on its official page; do not use another programme date.",
    eligibility: "Bachelor rule: scholarship applicants' Bachelor's must be complete by 15 January 2027 with official proof; self-funded applicants may apply before graduating if studies complete before the programme starts • Referees: contact details for 2 referees, at least 1 academic; referees receive a direct questionnaire and have 2 working weeks • Interview: shortlisted candidates may be interviewed • Background: Humanities/Social Sciences; Economics, Psychology, Management, Education, Social Work, Business, Accounting, Translation, Tourism, Engineering and exact sciences are generally unsuitable according to the official programme pages • English: IELTS Academic 6.5 with no section below 6.5, or an official alternative stated by the programme",
    steps: ["Open the official Euroculture admissions page: https://euroculture.wsmip.uj.edu.pl/admissions", "Apply only through the Euroculture Online Application Tool — there is no separate scholarship form", "Give contact details for 2 referees (at least 1 academic); warn them they will get a direct questionnaire with 2 working weeks to answer", "Submit yourself by 15 January 2027 for scholarship — no closing time is stated officially, so submit a day early", "Results expected end March 2027; shortlisted candidates may be interviewed; never pay an agent or a central Erasmus form"],
    url: "https://euroculture.wsmip.uj.edu.pl/admissions",
    source: "euroculture.wsmip.uj.edu.pl (official Euroculture admissions page: https://euroculture.wsmip.uj.edu.pl/admissions)", lastChecked: "30 Dec 2026",
    fieldTags: ["Social Sciences", "History", "Political Science", "International Relations"],
    fieldNote: "Programme field and application rules verified on the official Euroculture admissions page checked 30 Dec 2026; exact entry background is in eligibility and on the official page.",
    fieldSourceUrl: "https://euroculture.wsmip.uj.edu.pl/admissions",
    fieldChecked: "30 Dec 2026",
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
    deadline: "2027-01-15", deadlineCutoffAt: "2027-01-16T00:00:00+01:00",
    deadlineTimeLabel: "23:59 CET",
    closingSoonPriority: 5,
    deadlineNote: "Deadline: 15 January 2027, 23:59 CET; portal open since 1 October 2026 • Fee: no application fee • Scholarship: no separate application — a complete application is automatically considered • Track: only 1 of 4 tracks (Geospatial Planner / Analyst / Developer / Modeller); no track change after admission • Requirements: strict — people eligible before may no longer be eligible, and meeting the minimum does not guarantee admission • English test: complete it before the deadline; results after the deadline are not accepted and official scores can take weeks • Interview: highest-ranked about top 25 per track invited in February, interviews February–March; only those completing the interview stay scholarship-eligible — others may still be considered for admission, but not scholarship • Results: 31 March 2027 • Tuition payment deadline: 1 May 2027 • Certified graduation documents: by 31 July 2027 • Places: maximum 8 enrol per track, up to 100 provisional offers per track, places confirmed in order • This date is only for GEM — Erasmus Mundus has no single deadline",
    closingSoonNote: "Deadline: 15 January 2027, 23:59 CET • Fee: FREE — no application fee, no separate scholarship form (automatic consideration) • Track: only 1 of 4, no change after admission • English test: complete before the deadline — late results not accepted • Interview: about top 25/track, February–March, required to stay scholarship-eligible • Results: 31 March 2027 • Programme-only date — Erasmus Mundus has no single deadline",
    warning: "Programme-only deadline — Erasmus Mundus has no single deadline and no central application form. Apply direct to this programme on its official page; do not use another programme date.",
    eligibility: "Degree: First Class or Second Class Upper Bachelor's (or equivalent) • Track: only 1 of 4 tracks (Geospatial Planner / Analyst / Developer / Modeller), no change after admission • Requirements are strict — previously eligible applicants may no longer be eligible, and meeting the minimum does not guarantee admission • English test: completed before the deadline; results after the deadline are not accepted and official scores can take weeks • CV: official GEM template, maximum 2 pages — otherwise the application may be inadmissible",
    steps: ["Open the official GEM apply page: https://www.gem-msc.eu/apply-to-gem/", "Choose only 1 of the 4 tracks (Geospatial Planner / Analyst / Developer / Modeller) — no change after admission", "Prepare: CV on the official GEM template (maximum 2 pages), Bachelor's transcript, certified English translations where applicable, valid passport copy, financial-plan information in euros (no separate proof-of-funds upload)", "Complete your English test well before the deadline — results after 15 January 2027 are not accepted", "Submit yourself before 15 January 2027, 23:59 CET — no application fee and no separate scholarship form; results 31 March 2027; never pay an agent"],
    url: "https://www.gem-msc.eu/apply-to-gem/",
    source: "gem-msc.eu (official GEM apply page: https://www.gem-msc.eu/apply-to-gem/)", lastChecked: "30 Dec 2026",
    fieldTags: ["Environmental Science", "Earth Science & Geology", "Geography"],
    fieldNote: "Programme field and application rules verified on the official GEM apply page checked 30 Dec 2026; exact entry background is in eligibility and on the official page.",
    fieldSourceUrl: "https://www.gem-msc.eu/apply-to-gem/",
    fieldChecked: "30 Dec 2026",
  },
  {
    id: "clmce-erasmus", status: "open",
    title: "CLMCE — Children’s Literature, Media and Cultural Entrepreneurship (Erasmus Mundus, Glasgow) — OPEN, scholarship deadline 22 January 2027, 13:00 UK time (this programme only)",
    institution: "CLMCE consortium, University of Glasgow (Erasmus Mundus Joint Master)",
    country: "Multiple European countries", region: "Europe", level: "Master",
    subjects: ["Education", "Media", "Arts", "Social Sciences"],
    scholarship: true,
    funding: "Scholarship: all tuition fees + complete travel insurance + €1,400/month × 24 months (maximum €33,600) • Advance option: 3 × €1,000 advances deducted from the award, leaving €1,275/month • Places: up to 90 scholarships over 4 editions (2027–2029 is edition 4); maximum 6 per nationality over the 4 editions for regular scholarships • Preference when required: applicants without a completed Masters • Previous EMJM scholarship holders: not eligible • Competitive — no guarantee; guidance only, apply yourself on the official Glasgow portal, no agent",
    ielts: "Required", minMarks: null, budget: "Check official site",
    deadline: "2027-01-22", deadlineCutoffAt: "2027-01-22T13:00:00+00:00",
    deadlineTimeLabel: "13:00 UK time",
    deadlineNote: "Deadline: Scholarship 22 January 2027, 13:00 UK time • Entry: September 2027; applications opened 1 October 2026 • Self-funded: EU/International 8 July 2027, 23:59 UK time; UK applicants 24 August 2027, 23:59 UK time — no scholarship in the self-funded round • Apply: online to University of Glasgow only; 42 days to submit once started, save and return • Documents: all documents including English certificate at initial submission — no resubmission; 'holding for documents' = not considered for scholarship • Final-year students: conditional until final degree • Results: scholarship outcome April 2027 • Fee: application fee not stated on the official pages — check official portal before paying, never pay an agent • Link: https://www.gla.ac.uk/postgraduate/erasmusmundus/clmce/howtoapply/ • Scholarship details: https://www.gla.ac.uk/postgraduate/erasmusmundus/clmce/scholarships • Last checked: 30 Dec 2026 • This date is only for CLMCE — Erasmus Mundus has no single deadline",
    closingSoonNote: "Deadline: Scholarship 22 January 2027, 13:00 UK time • Self-funded: EU/International 8 July 2027, 23:59 UK time; UK 24 August 2027, 23:59 UK time — no scholarship in that round • Apply: Glasgow online only, 42 days once started • Documents: all at initial submission, no resubmission — 'holding for documents' = not considered • Fee: check official portal • Results: April 2027 • Programme-only date — Erasmus Mundus has no single deadline",
    warning: "Programme-only deadline — Erasmus Mundus has no single deadline and no central application form. Apply direct to this programme on its official page; do not use another programme date. 'Holding for documents' at the scholarship deadline = not considered for a scholarship.",
    eligibility: "Documents: CLMCE Scholarship Application Form 2027–2029 (Word — upload as PDF; not the self-funding form) • Degree certificate(s) + transcript(s) in original language + official English translations • References: 2 letters on headed paper (1 academic + 1 academic/professional), dated within 24 months, signed, official email; professional referee employed within the last 12 months • Current CV • English Language Test Certificate if first language is not English • Passport photo page copy • Semester 3 pathway: rank options 1–3 — first choice not guaranteed • Check the official CLMCE entry requirements before applying",
    steps: ["Open the official CLMCE how-to-apply page: https://www.gla.ac.uk/postgraduate/erasmusmundus/clmce/howtoapply/", "Complete the CLMCE Scholarship Application Form 2027–2029 (Word) and upload it as PDF — not the self-funding form", "Prepare every document before submitting: degree + transcripts (original + official English translations), 2 signed references on headed paper dated within 24 months with official email, current CV, English certificate if first language is not English, passport photo page copy; rank Semester 3 pathways 1–3", "Submit yourself online to the University of Glasgow only by 22 January 2027, 13:00 UK time — 42 days once started, no resubmission, 'holding for documents' = not considered", "Scholarship outcome April 2027; never pay an agent or a central Erasmus form"],
    url: "https://www.gla.ac.uk/postgraduate/erasmusmundus/clmce/howtoapply/",
    source: "gla.ac.uk (official University of Glasgow CLMCE pages: https://www.gla.ac.uk/postgraduate/erasmusmundus/clmce/howtoapply/ and https://www.gla.ac.uk/postgraduate/erasmusmundus/clmce/scholarships)", lastChecked: "30 Dec 2026",
    fieldTags: ["Education", "Journalism & Media", "Arts", "Social Sciences"],
    fieldNote: "Programme field and application rules verified on the official Glasgow CLMCE pages checked 30 Dec 2026; exact entry background is in eligibility and on the official page.",
    fieldSourceUrl: "https://www.gla.ac.uk/postgraduate/erasmusmundus/clmce/howtoapply/",
    fieldChecked: "30 Dec 2026",
  },
  {
    id: "fipdes-erasmus", status: "open",
    title: "FIPDes — Food Innovation and Product Design (Erasmus Mundus) — OPEN first round, online application before 25 January 2027, 14:00 CET (this programme only)",
    institution: "FIPDes consortium (Erasmus Mundus Joint Master)",
    country: "Multiple European countries", region: "Europe", level: "Master",
    subjects: ["Food Science", "Agriculture"],
    scholarship: true,
    funding: "Scholarship: participation costs covered (tuition, full insurance, mandatory costs) + €1,400/month up to 24 months (maximum €33,600) • Self-funded participation costs: non-EU €10,000/year, EU €5,000/year (official FIPDes scholarships page) • Intake: scholarships for 4 cohorts starting 2027–2029; none for 2025–2027 / 2026–2028 intakes • Up to 30 students recruited • Erasmus Mundus scholarship only once per student • Competitive — no guarantee; guidance only, apply yourself on the official portal, no agent",
    ielts: "Required", minMarks: null, budget: "Check official site",
    deadline: "2027-01-25", deadlineCutoffAt: "2027-01-25T14:00:00+01:00",
    deadlineTimeLabel: "before 14:00 CET",
    deadlineNote: "Deadline: First round online application before 25 January 2027, 14:00 CET (18:00 PKT) • Scholarship: only the first round is considered for Erasmus Mundus scholarships — second round has none • Apply: AgroParisTech Erasmus Mundus online tool, select 'FIPDes' in the drop-down after email verification; scholarship request inside the same application, no separate form • Validate: you must VALIDATE (last step) to be considered; incomplete applications are not considered; no documents by post/email • Referees: upload their own letters via the tool request • Results: April 2027 at the latest • Fee: application fee not stated on official pages — check official portal before paying, never pay an agent • Link: https://www.fipdes.eu/applications/application-procedure • Calendar: https://www.fipdes.eu/?FIPDes-application-Calendar-Deadlines • Scholarships/fees: https://www.fipdes.eu/?Scholarships-160 • Last checked: 30 Dec 2026 • This date is only for FIPDes — Erasmus Mundus has no single deadline",
    closingSoonNote: "Deadline: First round before 25 January 2027, 14:00 CET (18:00 PKT) • Scholarship: first round only — second round has none • Apply: AgroParisTech online tool, select 'FIPDes'; scholarship request in the same application • Must VALIDATE (last step) — incomplete = not considered, no post/email documents • Fee: check official portal • Results: April 2027 at the latest • Programme-only date — Erasmus Mundus has no single deadline",
    warning: "Programme-only deadline — Erasmus Mundus has no single deadline and no central application form. Apply direct to this programme on its official page; do not use another programme date. You must VALIDATE the application (last step) or it is not considered.",
    eligibility: "Documents: completed online form • Passport scan (photo/expiry/personal details; expired/no passport: passport application + expired passport or national ID) • CV (Europass if possible) • Motivation letter to the FIPDes Consortium (usually 1–2 pages) • BSc degree/equivalent copy; diploma translation if applicable (English/French/Italian/Swedish) • Transcripts each year (signed/stamped + grading explanation + translation if needed) • 2 recommendation letters in English (signed/stamped, uploaded by referees) • English proof (CEFR B2): IELTS Academic minimum 6.5, TOEFL iBT minimum 90 (or 4.5 since 2026), TOEFL ITP minimum 575, Cambridge FCE/CAE/CPE, OR official MOI certificate for an English-medium degree, mother-tongue passport, or 1+ year in an English-speaking country proof • Proof of residence (English or officially translated, not older than 12 months)",
    steps: ["Open the official FIPDes application-procedure page: https://www.fipdes.eu/applications/application-procedure", "Apply in the AgroParisTech Erasmus Mundus online tool — select 'FIPDes' in the drop-down after email verification; the scholarship request is inside the same application, no separate form", "Upload every document: online form, passport scan, CV (Europass if possible), motivation letter (usually 1–2 pages), BSc degree + translation if applicable, transcripts each year, English proof, proof of residence not older than 12 months; referees upload their own 2 letters via the tool request", "VALIDATE the application (last step) yourself before 25 January 2027, 14:00 CET (18:00 PKT) — incomplete applications are not considered and no documents are accepted by post/email", "Results April 2027 at the latest; never pay an agent or a central Erasmus form"],
    url: "https://www.fipdes.eu/applications/application-procedure",
    source: "fipdes.eu (official FIPDes pages: https://www.fipdes.eu/applications/application-procedure, calendar https://www.fipdes.eu/?FIPDes-application-Calendar-Deadlines, scholarships https://www.fipdes.eu/?Scholarships-160)", lastChecked: "30 Dec 2026",
    fieldTags: ["Food Science", "Agriculture"],
    fieldNote: "Programme field and application rules verified on the official FIPDes pages checked 30 Dec 2026; exact entry background is in eligibility and on the official page.",
    fieldSourceUrl: "https://www.fipdes.eu/applications/application-procedure",
    fieldChecked: "30 Dec 2026",
  },
  {
    id: "epog-jm-erasmus", status: "open",
    title: "EPOG-JM — Economic POlicies for the Global bifurcation (Erasmus Mundus, 2-year 2027–2029) — OPEN, deadline 27 January 2027, 13:00 Paris time (17:00 PKT) (this programme only)",
    institution: "EPOG-JM consortium (Erasmus Mundus Joint Master)",
    country: "Multiple European countries", region: "Europe", level: "Master",
    subjects: ["Economics", "Social Sciences"],
    scholarship: true,
    funding: "Scholarship: tuition fees covered (including health + accident insurance meeting European Commission minimum requirements) + €1,400/month during both academic years • All nationalities eligible if minimum academic requirements are met • Previous EMJM scholarship holders: not eligible • No other EU grant at the same time • Geographical diversity: no more than 10% of scholarship-selected students should share one nationality (top-up targeted-region scholarships are exempt from this rule); beyond that, enrolment without scholarship is possible • Self-funded tuition (official tuition page): waived to €1,000/year (insurance about €500 of it) if personal income during EPOG studies is below €26,400/year — parents' support and personal savings do not count as personal income; contact EPOG if your expected personal income is above that or another scholarship covers registration fees • Competitive — no guarantee; guidance only, apply yourself on the official portal, no agent",
    ielts: "Required", minMarks: null, budget: "Check official site",
    deadline: "2027-01-27", deadlineCutoffAt: "2027-01-27T13:00:00+01:00",
    deadlineTimeLabel: "13:00 Paris time (17:00 PKT)",
    deadlineNote: "Deadline: 27 January 2027, 13:00 Paris time (17:00 PKT) — 2-year EPOG-JM 2027–2029 cohort; application platform opened October 2026 • One application: admission + Erasmus Mundus scholarship together, no separate scholarship form • Warning: the separate 1-year EPOG programme is CLOSED in this call (opening expected March/April) — do not confuse the two; choose the correct 2-year EPOG-JM campaign on the application platform • Interviews: March 2027 (plan to be available) • Results: end of March 2027 • Documents: upload in the Attachments section of the online form — do NOT send by email; recommendation letters take time, start early • Fee: application fee not stated on the official pages — check official portal before paying, never pay an agent • Link: https://www.epog.eu/admission-and-scholarships/admission/ • Scholarships: https://www.epog.eu/admission-and-scholarships/scholarships • Tuition: https://www.epog.eu/admission-and-scholarships/tuition-fees/ • Last checked: 31 Dec 2026 • This date is only for EPOG-JM — Erasmus Mundus has no single deadline",
    closingSoonNote: "Deadline: 27 January 2027, 13:00 Paris time (17:00 PKT) • One application for admission + scholarship • Warning: 1-year EPOG is CLOSED (opening expected March/April) — choose the 2-year EPOG-JM campaign, do not confuse the two • Documents in the form Attachments section, never by email; start recommendation letters early • Fee: check official portal • Interviews March 2027, results end of March 2027 • Programme-only date — Erasmus Mundus has no single deadline",
    warning: "Programme-only deadline — Erasmus Mundus has no single deadline and no central application form. Apply direct to this programme on its official page; do not use another programme date. Do not confuse the open 2-year EPOG-JM with the closed 1-year EPOG.",
    eligibility: "Degree: Bachelor's or equivalent (180 ECTS) in economics, OR another field with at least 24 ECTS (or equivalent) in economics + 6 ECTS in statistics/econometrics; exact Major/Minor rules differ — check your chosen Major/Minor on the official admission page • Grades: Bachelor's GPA at least 70% of the maximum scale (selection criterion) • English: CEFR C1 or more — TOEFL iBT 95+, IELTS Academic 7.0+, C1 Advanced (CAE) Grade B+, C2 Proficiency (CPE) Grade C+, or PTE Academic 67+; no test needed for native speakers or a degree entirely taught in English; proof by 10 June at the latest (Major A / Minor C1 may be asked by end of April) • Documents: completed online form • Full CV (Europass possible, not mandatory) • Scanned diploma (at least 180 ECTS) + English translation if needed • Transcripts of all higher education with English translation if needed • English proof (or sworn statement) • Statement of purpose, maximum 500 words, with Major/Minor preference order • 2 recommendation letters from teachers/professors or job supervisors (date, name, institution, position, signature, stamp if available, phone + email) • Scanned valid passport (multiple nationalities: the passport of the nationality you apply with) • Graduation cut-off WARNING: the official admission page says candidates planning to graduate by 31 July can be provisionally accepted (degree copies by 31 August), while the official FAQ says graduate by 31 August at the latest — confirm the exact cut-off with EPOG officially before relying on either date",
    steps: ["Open the official EPOG admission page: https://www.epog.eu/admission-and-scholarships/admission/", "On the application platform choose the correct 2-year EPOG-JM 2027–2029 campaign — the 1-year EPOG is closed, do not confuse the two; one application covers admission + Erasmus Mundus scholarship", "Prepare and upload in the Attachments section (never by email): online form, full CV, scanned diploma + transcripts (English translations if needed), English proof or sworn statement, statement of purpose (max 500 words, Major/Minor preference order), 2 recommendation letters (start early — they take time), scanned valid passport", "If you graduate this year, confirm the graduation cut-off with EPOG officially — admission page says 31 July (degree copies by 31 August), FAQ says 31 August", "Submit yourself before 27 January 2027, 13:00 Paris time (17:00 PKT); interviews March 2027, results end of March 2027; never pay an agent or a central Erasmus form"],
    url: "https://www.epog.eu/admission-and-scholarships/admission/",
    source: "epog.eu (official EPOG pages: https://www.epog.eu/admission-and-scholarships/admission/ , https://www.epog.eu/admission-and-scholarships/scholarships , https://www.epog.eu/admission-and-scholarships/tuition-fees/ , FAQ https://www.epog.eu/news-and-faq/faq/)", lastChecked: "31 Dec 2026",
    fieldTags: ["Economics", "Social Sciences"],
    fieldNote: "Programme field and application rules verified on the official EPOG admission, scholarships and tuition pages checked 31 Dec 2026; exact entry background is in eligibility and on the official page.",
    fieldSourceUrl: "https://www.epog.eu/admission-and-scholarships/admission/",
    fieldChecked: "31 Dec 2026",
  },
  {
    id: "glodep-erasmus", status: "open",
    title: "GLODEP — Global Development Policy (Erasmus Mundus, intake 2027/2029) — OPEN 1st call to 31 January 2027 for scholarship seekers (this programme only)",
    institution: "GLODEP consortium (Erasmus Mundus Joint Master)",
    country: "Multiple European countries", region: "Europe", level: "Master",
    subjects: ["Economics", "Public Policy", "Social Sciences"],
    scholarship: true,
    funding: "EMJM scholarship: tuition €4,200/academic year paid direct to the consortium + €1,400/month allowance (travel, visa, installation, subsistence) + health insurance • GLODEP scholarship: tuition fee waiver + health insurance (no monthly allowance is stated for this scholarship on the official fees page) • Self-paid tuition: €4,200/academic year, paid by the end of September of that academic year, health insurance provided • Competitive — no guarantee; guidance only, apply yourself on the official portal, no agent",
    ielts: "Required", minMarks: null, budget: "Check official site",
    deadline: "2027-01-31",
    deadlineNote: "Deadline: 1st call 5 November 2026 – 31 January 2027 for EMJM/GLODEP scholarship seekers — this is the scholarship deadline; no closing time is stated on the official page, so submit before the last day (the official page warns the online system can slow down) and do not rely on an invented hour • 2nd call 1 February – 15 March 2027 is self-paid only (FAQ: 15 March, 23:59 CET) — if you want a scholarship, do not wait for the 2nd call • Follow the deadlines on the GLODEP page, not the overall deadlines inside the application system (official warning) • Fee: check official portal for exact fee — pay before your call deadline; the FAQ says the application must be submitted AND paid before the deadline or it is invalid/ineligible, and its generic 'payment before 15 March 2027' line does NOT extend the 31 January scholarship call • Results: admission March 2nd half on the portal; online interview April 1st half for top-ranked admitted applicants; scholarship selected April 2nd half by email • Programme start: mid-September 2027, orientation week before that • Link: https://glodep.eu/admission/criteria-and-requirements/ • Fees/funding: https://glodep.eu/admission/fees-and-funding/ • FAQ: https://glodep.eu/faq/ • Last checked: 31 Dec 2026 • This date is only for GLODEP — Erasmus Mundus has no single deadline",
    closingSoonNote: "Deadline: 1st scholarship call to 31 January 2027 — no closing time stated officially, submit before the last day (system can slow down) • 2nd call 1 February – 15 March 2027 self-paid only — scholarship seekers must not wait • Fee: check official portal for exact fee — pay before your call deadline or the application is invalid • Follow GLODEP page deadlines, not system deadlines • Programme-only date — Erasmus Mundus has no single deadline",
    warning: "Programme-only deadline — Erasmus Mundus has no single deadline and no central application form. Apply direct to this programme on its official page; do not use another programme date. Scholarship seekers: the 31 January 2027 1st call is your deadline — the 2nd call is self-paid only.",
    eligibility: "Degree: relevant degree (e.g. development studies, economics, geography, international relations, sociology) with at least 60 ECTS (or equivalent) in economics during the bachelor's • Grades: German 2.5/5, French 13/20, or equivalent GPA 2.7/4 • English: C1 — IELTS minimum 7.0, TOEFL iBT 95, paper TOEFL 577, Cambridge First grade A / scale 173, TOEIC 945, English-medium degree/MOI letter, or native-speaker Declaration of Honour; only these are accepted and no lower score is accepted; language certificate must be attached by end of January 2027 for scholarship applicants • Competition: highly competitive — several hundred applications a year (FAQ: approx 750 applications, average 25 students per intake); no guarantee • 6 documents, all PDF, all in English (certified translation) except the diploma: (1) diploma scan — if not finished, Declaration of Honour stating when you will receive it, (2) transcript/diploma supplement, (3) English proof as above, (4) CV maximum 3 A4 pages, Europass format required, (5) motivation letter maximum 500 words, (6) international passport copy valid at least to September 2029 — nationality cannot be changed later • Any missing/unreadable document = incomplete application • Diploma certification/recognition is NOT needed at application stage — it follows after admission • No hard copies, everything electronic; attachments cannot be changed after submitting; documents by email are not considered",
    steps: ["Open the official GLODEP criteria page: https://glodep.eu/admission/criteria-and-requirements/", "Apply in the 1st call (to 31 January 2027) if you want the EMJM/GLODEP scholarship — the 2nd call to 15 March 2027 is self-paid only; follow GLODEP page deadlines, not the application system's overall deadlines", "Prepare the 6 PDF documents in English (diploma excepted): diploma scan or Declaration of Honour, transcript/diploma supplement, English proof (IELTS 7.0 / TOEFL iBT 95 / paper TOEFL 577 / Cambridge First A or 173 / TOEIC 945 / MOI / native-speaker declaration), Europass CV max 3 A4 pages, motivation letter max 500 words, passport copy valid to at least September 2029", "Submit AND pay yourself before 31 January 2027 — no closing time is stated, so do not leave it to the last day (system can slow down); attachments cannot be changed after submitting and email documents are not considered", "Admission results March 2nd half on the portal, scholarship interviews April 1st half, scholarship selected April 2nd half by email; never pay an agent or a central Erasmus form"],
    url: "https://glodep.eu/admission/criteria-and-requirements/",
    source: "glodep.eu (official GLODEP pages: https://glodep.eu/admission/criteria-and-requirements/ , https://glodep.eu/admission/fees-and-funding/ , https://glodep.eu/faq/)", lastChecked: "31 Dec 2026",
    fieldTags: ["Economics", "Public Policy", "Social Sciences"],
    fieldNote: "Programme field and application rules verified on the official GLODEP criteria, fees and FAQ pages checked 31 Dec 2026; exact entry background is in eligibility and on the official page.",
    fieldSourceUrl: "https://glodep.eu/admission/criteria-and-requirements/",
    fieldChecked: "31 Dec 2026",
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
    nextRoundNote: "Round 2 deadline 3 January 2027 (decisions released by 17 March 2027). Round 3 opens 4 January 2027, deadline 21 March 2027 (decisions by 12 May 2027); Fall semester starts 29 August 2027. KAUST says these dates are tentative and may change with application volume, and no closing hour is stated on the official page — submit at least one day before your round deadline. KAUST does NOT fully close on 3 January: missing Round 2 does not end the chance, Round 3 follows. Last checked 1 Jan 2027.",
    deadlineChipLabel: "Round 2 deadline 3 Jan 2027 · Round 3 opens 4 Jan, deadline 21 Mar 2027 — KAUST does NOT fully close on 3 Jan (dates tentative)",
    warning: "Round 2 deadline 3 January 2027; Round 3 opens 4 January 2027 with deadline 21 March 2027 — KAUST does NOT fully close on 3 January. KAUST says these dates are tentative and may change with application volume; no closing hour is stated on the official page, so submit at least one day before your round deadline. Missing 3 January does not end the chance — Round 3 opens 4 January, deadline 21 March 2027, decisions by 12 May 2027.",
    deadlineNote: "OPEN NOW — Fall 2027 MS/PhD has TWO rounds left (official timeline checked 1 Jan 2027): Round 2 deadline 3 January 2027 (decisions released by 17 March 2027), then Round 3 OPENS 4 January 2027 with deadline 21 March 2027 (decisions by 12 May 2027); the Fall semester starts 29 August 2027 — so KAUST does NOT fully close on 3 January; if you miss Round 2, apply in Round 3. The date above (21 March 2027) is the final Round 3 deadline. KAUST says all these dates are tentative and may change based on application volume. Warn your 3 referees now — KAUST expects all references within 7 calendar days after your round deadline. Fall 2027 entry applications are open for MS, MS/PhD and PhD applicants. No closing hour or timezone is stated on the official page — do not invent one; submit at least one day before your round deadline and always re-check the official timeline. REFERENCES: late references may delay your application (official entry-requirements page, checked 24 Dec 2026) — tell your referees NOW, before you enter their details, because the reference request is sent to them immediately when you add them. Spring 2027 was PhD-only and its Round 1 deadline (27 September 2026) is CLOSED — do not apply for Spring 2027.",
    eligibility: "Relevant bachelor's for MS, relevant master's for PhD (professional master's not automatically equivalent — declare it); minimum GPA 3.0/4.0, at least 18 years of age on entry, English proficiency evidence (official entry requirements, re-verified 24 Dec 2026). Strong academic record essential — competition is high.",
    steps: ["Choose one MS/MS-PhD/PhD programme", "Create account on KAUST admissions portal", "Upload official transcripts (English or certified translation, with grading scale), CV and ~750-word statement of purpose", "Warn your 3 referees first, then add their contact details — reference requests are sent as soon as you enter them, and KAUST expects all references within 7 calendar days of your round deadline (Round 2: 3 January 2027; Round 3: 21 March 2027)", "Submit at least one day before your round deadline — Round 2: 3 January 2027 (no closing hour stated), or Round 3 (opens 4 January 2027): 21 March 2027, decisions by 12 May 2027; dates are tentative and may change with application volume, so re-check the official timeline; fellowship terms are confirmed in the offer"],
    url: "https://admissions.kaust.edu.sa/how-to-apply/admission-timelines",
    source: "admissions.kaust.edu.sa (official timeline checked 1 Jan 2027: https://admissions.kaust.edu.sa/how-to-apply/admission-timelines + entry-requirements page) + https://www.kaust.edu.sa/study/applying-to-kaust", lastChecked: "1 Jan 2027",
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
    id: "finland-study",
    title: "Finland — University Study (residence permit for studies; Migri fee €670 online from 1 Jan 2027)",
    institution: "Finnish universities / universities of applied sciences (admission first, then Migri residence permit for studies)",
    country: "Finland", region: "Europe", level: "Bachelor / Master",
    subjects: ["All subjects"],
    scholarship: false,
    funding: "Self-funded route; tuition varies by programme — verify on the institution's official page. Migri first residence-permit-for-studies processing fee from 1 Jan 2027: €670 online (was €600); applications pending before 1 Jan 2027 stay on the old €600 online fee. Tuition and living-cost proof are separate from this processing fee.",
    ielts: "Check programme", minMarks: null, budget: "Medium",
    deadline: null,
    deadlineChipLabel: "Institution deadline — Migri study-permit fee €670 online from 1 Jan 2027 (was €600)",
    deadlineNote: "No single central deadline — each Finnish institution sets its own admission deadline; check your exact programme. After admission, apply for the residence permit for studies in Enter Finland: online first-permit fee €670 from 1 Jan 2027 (was €600); applications pending before 1 Jan 2027 stay on the old fee.",
    warning: "FEE CHANGE 1 JAN 2027: Migri first residence permit for studies costs €670 online from 1 Jan 2027 (was €600). Applications already pending before 1 Jan 2027 stay on the old €600 online fee. Pay only in Enter Finland / officially — Migri does not start processing before the fee is paid, and nobody can guarantee admission or a permit.",
    eligibility: "Accepted as a student at a Finnish educational institution for studies leading to a degree or vocational qualification (or exchange studies), with sufficient funds and health insurance as Migri requires — confirm the exact requirements on the official Migri studies page before applying.",
    steps: ["Get admitted to a Finnish institution first — check the exact programme, tuition and deadline on its official page", "Apply yourself for the residence permit for studies in Enter Finland and pay the processing fee there: €670 online from 1 Jan 2027 (was €600; applications pending before 1 Jan 2027 stay on the old fee) — official Migri page https://migri.fi/en/residence-permit-application-for-studies", "Visit a Finnish mission abroad to prove your identity as instructed", "Wait for the Migri decision before travelling to study; keep every receipt"],
    url: "https://migri.fi/en/residence-permit-application-for-studies",
    source: "Finnish Immigration Service (Migri, migri.fi) residence permit application for studies, checked 29 Dec 2026; 2027 fee from the fee decree taking effect 1 Jan 2027 — confirm in Enter Finland before paying",
    lastChecked: "29 Dec 2026",
    medicalNote: "Generic 'All subjects' is NOT proof that medicine, dentistry or any clinical programme is covered — check your exact programme on the Finnish institution's official page, including Finnish/Swedish-language clinical requirements and recognition.",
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
    deadline: "2027-01-05", deadlineCutoffAt: "2027-01-05T16:00:00+05:00",
    deadlineTimeLabel: "4:00 PM Pakistan time (16:00 PKT)",
    deadlineNote: "OPEN NOW — Type A (HEC route), academic year 2027: HEC is the nominating agency for Pakistani students, and the HEC portal deadline is Tuesday 5 January 2027, 4:00 PM Pakistan Standard Time; WARNING — only applications marked SUBMITTED on the HEC scholarship portal are considered, SAVED ones are NOT. Official HEC announcement last checked 31 Dec 2026 — recheck the official HEC page yourself before submitting, because announcements can change; 61 seats: 25 Bachelors, 21 Masters, 15 PhD. Submit on BOTH portals — scholarship.hec.gov.pk AND campuschina.org (Type A, Agency Number 5861). WARNING — ONLY applications marked SUBMITTED on the HEC portal will be considered; an application left as SAVED will NOT be considered, and one portal alone is not complete. Note: CSC 2027-28 may also appear in HEC inactive/archive lists, but the official announcement deadline above has not passed — do not treat it as closed; log in to the HEC portal yourself and confirm your own application shows SUBMITTED before the deadline. SEPARATE Type B (university) route: each Chinese university sets its own deadline — there is no single Type B date; see the separate Type B listing below and check your chosen university official page.",
    warning: "WARNING: only SUBMITTED applications on the HEC portal are considered \u2014 SAVED applications are NOT considered. Submit on BOTH portals (scholarship.hec.gov.pk AND campuschina.org, Type A, Agency Number 5861) and confirm your HEC application shows SUBMITTED before Tuesday 5 January 2027, 4:00 PM Pakistan time. Last checked 31 Dec 2026 — recheck the official HEC page before submitting.",
    eligibility: "Pakistani/AJ&K national; dual nationality holders are NOT eligible (official HEC eligibility page, re-verified 24 Dec 2026). An incomplete degree on the closing date makes you ineligible. Bachelor: Intermediate/A-level (12 years), under 25. Master: 16-year Bachelor, under 35. PhD: MS/MPhil, under 40. USAT (Bachelor) or HAT (Master/PhD) score at least 50/100 is mandatory — without it your application will not be considered. Valid scores for this call: USAT obtained 6 January-25 October 2026; HAT obtained 6 January 2025-25 October 2026; or the USAT/HAT test tentatively scheduled 13 December 2026. Bachelor applicants also need a valid CSCA score. Passport valid to 1 Mar 2028.",
    steps: ["Apply on HEC scholarship portal scholarship.hec.gov.pk and SUBMIT (not just save) — saved applications are not considered", "Apply on CSC portal campuschina.org — Type A, Agency Number 5861", "Upload clear documents and your valid USAT/HAT score; study plan/research proposal", "Before 5 Jan 2027 4:00 PM Pakistan time, log in again and confirm the HEC portal shows your application as SUBMITTED", "Recheck the official HEC announcement page (linked here, last checked 31 Dec 2026) yourself before you finally submit"],
    url: "https://www.hec.gov.pk/english/HECAnnouncements/Pages/cgs.aspx", source: "hec.gov.pk (official announcement last checked 31 Dec 2026 — recheck the official HEC page before submitting: https://www.hec.gov.pk/english/HECAnnouncements/Pages/cgs.aspx + eligibility page)", lastChecked: "31 Dec 2026",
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
    funding: "Monthly allowance €1,200 (Master) or €2,000 (PhD), from 1 January 2026, plus services such as international/national transport, insurance, housing search and cultural activities (official Campus France pages, checked 31 Dec 2026). Tuition/fees are NOT paid by Eiffel. Funded study must begin between 1 September and 30 November 2027 and cannot be postponed. You cannot apply yourself — only a French higher education institution can submit your application.",
    ielts: "Check programme", minMarks: null, budget: "Low",
    deadline: "2027-01-06",
    deadlineChipLabel: "Institution-only date 6 Jan 2027 — your deadline is earlier",
    closingSoonInclude: true,
    closingSoonWarning: "Institution-only date — students cannot apply directly to Campus France. A French university must nominate you, and its internal deadline is earlier (often already passed in November/December). Only continue if your university is already processing your file. One Campus France line says 8 Jan — treat 6 Jan as the safe date and confirm on the official page.",
    warning: "6 JANUARY 2027 IS NOT YOUR DEADLINE. That date is only for French higher education institutions to send applications to Campus France — the call is exclusively for French institutions and a student cannot apply directly. Your real deadline is your chosen French institution's own internal deadline, which is earlier than 6 January and for many institutions may already have passed in November–December 2026. Contact the institution's International Relations office immediately and confirm your internal deadline today. (The official Campus France call page headline says 8 January 2027 while its body says 6 January 2027 — treat 6 January as the safe institution date; results from 12 April 2027.)",
    deadlineNote: "OPEN — institution-only submission; 6 January 2027 is NOT the student deadline (last checked 31 Dec 2026). The official Campus France call page https://www.campusfrance.org/en/actu/call-for-france-excellence-eiffel-applications-2027 says in its headline that the call is open until 8 January 2027, but its body says the call is open until 6 January 2027 and is exclusively for French higher education institutions, and that applications must be submitted solely by the institutions — a student cannot apply directly. Treat 6 January 2027 as the safe date for the INSTITUTION to send the file to Campus France (programme timeline: reception by Campus France 6 January 2027 included; call opened October 2026; results from 12 April 2027; the official 2027 Regulations PDF states no submission deadline, so it does not settle the 6 vs 8 January conflict). Your own deadline is your French institution's internal nomination deadline, which is earlier — many may already have closed in November–December 2026 — so confirm it with the institution's International Relations office immediately; if its internal date has passed, prepare for the next call. If selected, your funded study must begin between 1 September and 30 November 2027 and cannot be postponed, and Eiffel does not pay tuition/fees (monthly allowance €1,200 Master / €2,000 doctoral from 1 January 2026).",
    eligibility: "International applicants up to 29 years old at Master's level and up to 35 at PhD level, in the seven official fields listed here, admitted or applying to a French institution that agrees to submit the Eiffel file. The institution submits; a direct student application is not accepted. Funded study must begin 1 September–30 November 2027 and cannot be postponed (checked 31 Dec 2026).",
    steps: ["Apply for admission to a French institution in one of the seven official Eiffel fields", "Ask its international office today whether it will nominate you, what its internal deadline is, and to confirm 6 January 2027 (not the 8 January line on the Campus France news page)", "Institution submits to Campus France by 6 Jan 2027 included — do not wait for 6 Jan yourself", "Results from 12 Apr 2027", "If selected, start your funded study between 1 Sep and 30 Nov 2027 — it cannot be postponed, and tuition/fees are not paid by Eiffel"],
    url: "https://www.campusfrance.org/en/actu/call-for-france-excellence-eiffel-applications-2027", source: "campusfrance.org (official 2027 call page last checked 31 Dec 2026: headline 8 Jan 2027 vs body 6 Jan 2027, exclusively for French higher education institutions, applications solely by institutions; programme page https://www.campusfrance.org/en/france-excellence-eiffel-scholarship-program : call opened Oct 2026, reception by Campus France 6 Jan 2027 included, results from 12 Apr 2027; 2027 Regulations PDF — no deadline stated)", lastChecked: "31 Dec 2026",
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
    deadline: "2027-01-06", deadlineCutoffAt: "2027-01-07T00:00:00+00:00",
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
    title: "Italy Decreto Flussi 2027 — employer-filed quota entry (165,850 entries)",
    source: "Italian Government — Decreto Flussi 2026–2028 (DPCM 2 Oct 2025; joint circular 7185 of 1 Oct 2026), checked 30 Dec 2026. See also the dedicated Italy Work card in this system for the EU Blue Card route",
    countries: ["Italy"], region: "Europe",
    trades: ["All trades", "Construction Worker", "Agriculture Worker", "Driver", "Technician", "Cleaner"],
    salaryNote: "Quota-based and employer-led: Decreto Flussi 2027 has 165,850 entries — 76,200 non-seasonal, 89,000 seasonal and 650 self-employed. The Italian employer files in the official window; the worker does not apply directly. Worker-paid 'Flussi slots' are a classic scam. The EU Blue Card is outside this quota — see the dedicated Italy Work card in this system (no fixed statutory amount; collective-agreement pay not below ISTAT average, guidance about €36,278–€36,300/year).",
    how: ["Check if you qualify first: this quota route is shown for every trade, but only a real Italian employer who files for you makes it possible — the worker does not apply directly", "Find a real Italian employer willing to file for Decreto Flussi 2027 (165,850 entries: 76,200 non-seasonal, 89,000 seasonal, 650 self-employed)", "Employer submits in the official Flussi window on the official portal", "After nulla osta, apply for work visa at the Italian consulate; check the exact applying fee on the official page and pay only officially", "Never pay for a quota slot"],
    scamCheck: "QUOTA SLOT SCAM WARNING: if someone sells you a Flussi place/slot for lakhs, walk away — only an Italian employer can file, the worker does not apply directly, and nobody can sell a quota place (2027: 165,850 entries — 76,200 non-seasonal, 89,000 seasonal, 650 self-employed).",
    url: "https://www.esteri.it/en/ministero/sportello_info/domandefrequenti/sezione_visti_entrare_in_italia/",
    lastChecked: "30 Dec 2026",
    warning: "EMPLOYER-LED QUOTA: Decreto Flussi 2027 = 165,850 entries (76,200 non-seasonal, 89,000 seasonal, 650 self-employed). The worker does not apply directly — never pay anyone for a quota slot. EU Blue Card is outside the quota; see the dedicated Italy Work card in this system.",
    skillLevel: "Employer-led quota worker entry",
    whoCanApply: "Check if you qualify first — shown for every trade, but only workers with a real Italian employer who files in the official Decreto Flussi 2027 window (165,850 entries: 76,200 non-seasonal, 89,000 seasonal, 650 self-employed). The worker does not apply directly.",
    visaRoute: "Decreto Flussi 2027 quota entry via employer-filed nulla osta, then consular work visa.",
    costNote: "Exact applying fee not confirmed here — check the official Italian consulate/portal page before paying; pay only officially. Never pay for a quota slot.",
    documents: "Passport, employer-filed nulla osta, contract and documents on the official Italian consulate list.",
    deadlineNote: "Employer files in the official Decreto Flussi 2027 window for 165,850 entries (76,200 non-seasonal, 89,000 seasonal, 650 self-employed) — check the official Italian page for the current window; worker does not apply directly.",
    timelineLabel: "Flussi 2027 quota 165,850 (76,200 non-seasonal / 89,000 seasonal / 650 self-employed), employer-led",
    sponsorship: "Italian employer files — worker does not apply directly.",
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
    id: "belgium-single-permit", title: "Belgium Single Permit / EU Blue Card — salary threshold depends on the region of work (Flanders / Wallonia / Brussels)",
    source: "Official Belgian regional pages checked 29 Dec 2026: Flanders (vlaanderen.be), Wallonia (emploi.wallonie.be) and Brussels (economie-emploi.brussels). There is no flat national figure — the region of the principal place of work decides",
    countries: ["Belgium"], region: "Europe",
    /* All trades (29 Dec 2026 trade-gating fix): the dedicated
       Belgium card/Guide shows for every chosen trade so selecting
       Belgium never gives a blank/generic-only result — but it is
       check-if-you-qualify, never guaranteed eligible: the
       categories below need a highly skilled diploma/qualification
       and the region salary threshold, and the employer applies. */
    trades: ["All trades", "Engineer", "IT", "Doctor", "Technician"],
    salaryNote: "No flat national figure — the region of your principal place of work decides the salary threshold. Flanders (gross annual): highly qualified €50,278, reduced €40,222.40, EU Blue Card €65,362, managerial €80,445; conversion note: local Belgian employment divides the annual amount by 13.92, posting divides it by 12. Wallonia (gross annual): highly qualified €54,709 (under 30: €43,767), EU Blue Card €70,741 (less than 3 years' relevant experience: €56,593), management €91,275. Brussels (gross monthly, only basic remuneration counts, and the figures remain subject to regional government approval — confirm on the official Brussels page before signing): highly qualified €4,015.44/month, EU Blue Card €5,148.00/month, management €7,207.20/month. These thresholds are gross salary your contract must pay you — they are not an applying fee.",
    how: ["Find a real Belgian employer offer first, and fix the principal place of work — that region (Flanders, Wallonia or Brussels) decides which salary threshold applies; there is no flat national figure", "Flanders principal place of work: check the official Flanders pages — highly skilled €50,278/year (reduced €40,222.40) https://www.vlaanderen.be/en/working-enterprise-and-investment/working/employing-a-foreigner-in-flanders/categories/highly-skilled ; managerial €80,445/year https://www.vlaanderen.be/en/working-enterprise-and-investment/working/employing-a-foreigner-in-flanders/categories/managerial ; EU Blue Card €65,362/year https://www.vlaanderen.be/en/working-enterprise-and-investment/working/employing-a-foreigner-in-flanders/categories/european-blue-card ; wages conversion (local employment divide by 13.92, posting divide by 12) https://www.vlaanderen.be/en/working-enterprise-and-investment/working/employing-a-foreigner-in-flanders/wages-and-allowances", "Wallonia principal place of work: check the official Wallonia salary thresholds — highly qualified €54,709/year (under 30: €43,767), EU Blue Card €70,741/year (less than 3 years' relevant experience: €56,593), management €91,275/year https://emploi.wallonie.be/actualite/autorisations-de-travail-et-permis-de-travail-b-seuils-salariaux-a-respecter-par-les-employeurs", "Brussels principal place of work: only basic monthly remuneration counts — highly qualified €4,015.44/month, EU Blue Card €5,148.00/month, management €7,207.20/month, subject to regional government approval, so confirm the current figures on the official Brussels page before signing https://economie-emploi.brussels/permis-unique-remuneration-minimum", "The employer applies for the single permit / work authorisation with the competent region; check the exact applying fee on that region's official page and pay only officially — the salary threshold is pay to you, never a fee to an agent", "Do not travel to Belgium to work before your permit is granted; keep the signed contract showing the gross salary for your region and category"],
    scamCheck: "Nobody can sell you a Belgian job, single permit or Blue Card. A contract below your region's threshold (Flanders / Wallonia / Brussels) does not meet the rule, and anyone asking you to pay the salary-threshold amount as a 'fee' is scamming you — that money is salary paid to you.",
    url: "https://www.vlaanderen.be/en/working-enterprise-and-investment/working/employing-a-foreigner-in-flanders/categories/highly-skilled", lastChecked: "29 Dec 2026",
    warning: "REGION DECIDES — NO FLAT NATIONAL FIGURE: the salary threshold follows the region of your principal place of work. Flanders gross annual: highly qualified €50,278, reduced €40,222.40, EU Blue Card €65,362, managerial €80,445 (local Belgian employment: divide by 13.92; posting: divide by 12). Wallonia gross annual: highly qualified €54,709 (under 30: €43,767), EU Blue Card €70,741 (less than 3 years' relevant experience: €56,593), management €91,275. Brussels gross monthly, only basic remuneration counts and subject to regional government approval: highly qualified €4,015.44/month, EU Blue Card €5,148.00/month, management €7,207.20/month — confirm Brussels figures on the official Brussels page before signing.",
    skillLevel: "Highly qualified / managerial (degree level for highly qualified and Blue Card categories)",
    whoCanApply: "Check if you qualify first — this Belgium card is shown for every trade (including Construction Worker, Driver and Cleaner) so you can see the real route, but it is NOT guaranteed eligible for every trade: the highly qualified / EU Blue Card categories below need a highly skilled diploma/qualification and the region salary threshold, and the employer applies for the single permit. Workers with a real Belgian employer offer whose gross salary meets the threshold of the region of the principal place of work and their category: Flanders highly qualified €50,278/year (reduced €40,222.40), EU Blue Card €65,362/year, managerial €80,445/year; Wallonia highly qualified €54,709/year (under 30: €43,767), EU Blue Card €70,741/year (less than 3 years' relevant experience: €56,593), management €91,275/year; Brussels (basic monthly remuneration only, subject to regional government approval) highly qualified €4,015.44/month, EU Blue Card €5,148.00/month, management €7,207.20/month.",
    visaRoute: "Single permit (work + residence) via the region of the principal place of work, or EU Blue Card where the category and salary fit. The region decides the salary threshold — there is no flat national figure.",
    costNote: "Exact applying fee not confirmed here — check the official page of the region of your principal place of work (Flanders, Wallonia or Brussels) before paying anything, and pay only officially. The salary thresholds are gross salary your contract must pay you — they are not a fee you pay anyone, and nobody may charge you that amount.",
    documents: "Passport, signed employment contract stating gross salary, principal place of work and category, qualification evidence for highly qualified / Blue Card categories. Exact list on the official regional page for your case.",
    deadlineNote: "No single deadline — employer-led, after a real job offer. The region of the principal place of work decides the threshold: Flanders €50,278 / €40,222.40 / €65,362 / €80,445 a year; Wallonia €54,709 (€43,767 under 30) / €70,741 (€56,593 with less than 3 years' relevant experience) / €91,275 a year; Brussels €4,015.44 / €5,148.00 / €7,207.20 a month on basic remuneration only, subject to regional government approval — confirm on the official regional page before signing.",
    timelineLabel: "Region decides: Flanders / Wallonia / Brussels thresholds — no flat national figure",
    sponsorship: "Belgian employer offer required first — the employer applies with the region of the principal place of work.",
  },
  {
    id: "austria-rwr-blue-card", title: "Austria EU Blue Card / Red-White-Red Card — 2027 salary thresholds from 1 Jan 2027",
    source: "Official Austrian migration portal (migration.gv.at), checked 29 Dec 2026; 2027 salary thresholds apply from 1 Jan 2027 (reported 21 Dec 2026) — the official portal still displayed the 2026 figures when checked on 29 Dec 2026, so confirm the updated official page before signing or applying",
    countries: ["Austria"], region: "Europe",
    /* All trades (29 Dec 2026 trade-gating fix): the dedicated
       Austria card/Guide shows for every chosen trade so selecting
       Austria never gives a blank/generic-only result — but it is
       check-if-you-qualify, never guaranteed eligible: points,
       salary threshold and labour-market test decide, and a real
       job offer is required first. */
    trades: ["All trades", "Engineer", "IT", "Doctor", "Technician", "Nurse", "Electrician", "Chef"],
    salaryNote: "From 1 Jan 2027: EU Blue Card €57,791 gross/year across 14 payments; Red-White-Red Card (other key workers) €3,705 gross/month plus special payments. Old 2026 figures were €55,678/year (EU Blue Card) and €3,465/month (other key workers) — do not plan a 2027 application on the old 2026 figures. These thresholds are gross salary your contract must pay you — they are not an applying fee.",
    how: ["Get a real Austrian employer job offer first — both routes need an employer and a job offer", "EU Blue Card from 1 Jan 2027: contract salary at least €57,791 gross/year across 14 payments (old 2026 figure: €55,678/year) — check the official page https://www.migration.gv.at/en/types-of-immigration/permanent-immigration/eubluecard/index.html", "Red-White-Red Card, other key workers, from 1 Jan 2027: at least €3,705 gross/month plus special payments (old 2026 figure: €3,465/month), 55 of 90 points and a labour-market test; the card is generally valid 24 months — check the official page https://www.migration.gv.at/en/types-of-immigration/permanent-immigration/other-key-workers/index.html", "Confirm the updated 2027 figures on the official Austrian page before signing — the portal still showed the 2026 figures when checked on 29 Dec 2026", "Apply through the official Austrian route with the signed contract; check the exact applying fee on the official page and pay only officially — the salary threshold is pay to you, never a fee to an agent", "Do not travel to Austria to work before your card/permit is granted"],
    scamCheck: "Nobody can sell you an Austrian job, EU Blue Card or Red-White-Red Card, and nobody can sell you points. A contract at the old 2026 salary (€55,678/year or €3,465/month) does not meet the 2027 threshold, and anyone asking you to pay the salary amount as a 'fee' is scamming you.",
    url: "https://www.migration.gv.at/en/types-of-immigration/permanent-immigration/eubluecard/index.html", lastChecked: "29 Dec 2026",
    warning: "2027 SALARY THRESHOLDS FROM 1 JAN 2027: EU Blue Card €57,791 gross/year across 14 payments (old 2026 figure: €55,678/year); Red-White-Red Card other key workers €3,705 gross/month plus special payments (old 2026 figure: €3,465/month). The official Austrian portal still displayed the 2026 figures when checked on 29 Dec 2026 — confirm the updated official page before signing or applying. The thresholds are salary paid to you, not an applying fee.",
    skillLevel: "Highly qualified (EU Blue Card) / key worker with points (Red-White-Red Card)",
    whoCanApply: "Check if you qualify first — this Austria card is shown for every trade (including Construction Worker, Driver and Cleaner) so you can see the real route, but it is NOT guaranteed eligible for every trade: a real job offer is required first, and points, the salary threshold and the labour-market test decide. Workers with a real Austrian employer offer: EU Blue Card at €57,791 gross/year across 14 payments from 1 Jan 2027 (old 2026: €55,678/year), or Red-White-Red Card other key workers at €3,705 gross/month plus special payments from 1 Jan 2027 (old 2026: €3,465/month) with 55 of 90 points and a labour-market test; card generally valid 24 months.",
    visaRoute: "EU Blue Card, or Red-White-Red Card (other key workers: 55 of 90 points, labour-market test, generally 24 months).",
    costNote: "Exact applying fee not confirmed here — check the official Austrian migration portal page for your route before paying anything, and pay only officially. The salary thresholds are gross salary your contract must pay you — they are not a fee you pay anyone, and nobody may charge you that amount.",
    documents: "Passport, signed employment contract / job offer stating gross salary, qualification and points evidence for your route. Exact list on the official Austrian page for your route.",
    deadlineNote: "No single deadline — employer-led, after a real job offer. From 1 Jan 2027: EU Blue Card €57,791 gross/year across 14 payments (old 2026: €55,678/year); Red-White-Red Card other key workers €3,705 gross/month plus special payments (old 2026: €3,465/month). Confirm the updated figures on the official Austrian page before signing.",
    timelineLabel: "2027 thresholds from 1 Jan 2027: Blue Card €57,791/yr (14 payments); other key workers €3,705/mo + special payments",
    sponsorship: "Austrian employer job offer required first for both routes.",
  },
  {
    id: "poland-residence-work", title: "Poland Temporary Residence & Work Permit / EU Blue Card — at least PLN 4,950/month from 1 Jan 2027",
    source: "Official Polish MOS portal (mos.cudzoziemcy.gov.pl, including the EU Blue Card Q&A page) and gov.pl minimum-wage pages, checked 29 Dec 2026",
    countries: ["Poland"], region: "Europe",
    trades: ["All trades", "Engineer", "IT", "Technician", "Electrician", "Construction Worker", "Driver", "Chef", "Cleaner", "Nurse"],
    salaryNote: "From 1 Jan 2027, temporary residence-and-work permit pay must be at least PLN 4,950 gross/month, whatever your working hours or contract type; the minimum hourly rate is PLN 32.30. The old 2026 figure was PLN 4,806/month — do not plan a 2027 case on the old figure. Poland EU Blue Card salary: for applications submitted in 2026, annual gross pay must be at least 160,264.08 PLN (monthly gross pay above 13,355.34 PLN), calculated as 1.5 x 8,903.56 PLN x 12 (the 150% of the previous year's average wage rule) — that is the 2026-applications figure; the 2027 amount is not published yet, so check the official MOS Blue Card page before signing. These amounts are gross salary your contract must pay you — they are not an applying fee.",
    how: ["Get a real Polish employer offer / contract first, with gross monthly pay written in the contract", "Temporary residence-and-work permit (single permit) from 1 Jan 2027: pay at least PLN 4,950 gross/month whatever your hours or contract type (old 2026 figure: PLN 4,806/month); minimum hourly rate PLN 32.30 — official MOS pages https://mos.cudzoziemcy.gov.pl/en/categories-information/possibilities-legalization/non-eu-continued-stay/permit-temporary/work/single-permit/ and requirements https://mos.cudzoziemcy.gov.pl/en/categories-information/possibilities-legalization/non-eu-continued-stay/permit-temporary/work/single-permit/requirements/", "Minimum-wage check on the official gov.pl pages: monthly https://www.gov.pl/web/family/minimum-wage and hourly PLN 32.30 from 1 Jan 2027 https://www.gov.pl/web/family/Minimum-hourly-rate", "EU Blue Card — legal residence first: when you apply, you must already be legally residing in Poland (some stay purposes are excluded), so this card cannot be applied for directly from Pakistan — first check a legal entry/residence route on the official MOS requirements page https://mos.cudzoziemcy.gov.pl/en/categories-information/possibilities-legalization/non-eu-continued-stay/permit-temporary/work/blue-card/requirements/", "EU Blue Card salary and qualification: applications submitted in 2026 need annual gross pay of at least 160,264.08 PLN (monthly gross above 13,355.34 PLN; formula 1.5 x 8,903.56 PLN x 12, the 150% rule) — the 2027 amount is not published yet, check official. Qualification: at least a 3-year higher-education diploma, or 5 years of professional experience (in some professions, 3 years within the last 7 years) — official MOS Blue Card page https://mos.cudzoziemcy.gov.pl/en/categories-information/possibilities-legalization/non-eu-continued-stay/permit-temporary/work/blue-card/", "EU Blue Card contract and MOS order: contract of at least 6 months; the employer first completes and signs Annex No. 1 electronically in MOS, and only then can you apply through MOS. Applying fee exact: 440 PLN, paid in advance when submitting the application — official MOS Q&A https://www.mos.cudzoziemcy.gov.pl/en/question-and-answer-database/permits-residence-and-work/eu-blue-card (checked 29 Dec 2026). Processing after a complete application is 60 days on the official page; the permit is issued for the employment period plus 3 months, at most 3 years", "Single permit applying fee is separate and not confirmed here — check the official MOS single-permit page before paying; never mix it with the Blue Card 440 PLN fee, and never pay the salary amount to anyone as a fee", "Do not travel to Poland to work before your permit is granted; keep the signed contract showing the gross monthly pay"],
    scamCheck: "Nobody can sell you a Polish job, work permit or Blue Card. A contract below PLN 4,950 gross/month does not meet the 2027 rule whatever the hours or contract type. The Blue Card salary figure 160,264.08 PLN/year is for applications submitted in 2026 only — anyone quoting a confirmed 2027 Blue Card salary amount is inventing it (not published yet — check the official MOS page). The Blue Card applying fee is exactly 440 PLN paid in advance on submission; anyone asking you to pay the salary threshold (160,264.08 PLN, or PLN 4,950/month) as a 'fee' is scamming you — that is pay to you. And nobody can apply for the Blue Card for you directly from Pakistan: you must already be legally residing in Poland when you apply.",
    url: "https://mos.cudzoziemcy.gov.pl/en/categories-information/possibilities-legalization/non-eu-continued-stay/permit-temporary/work/single-permit/", lastChecked: "29 Dec 2026",
    warning: "UPDATED CONTRACT WARNING: if your case was filed in 2026 at PLN 4,806/month but is decided in 2027, you need an updated contract/annex at the new level of at least PLN 4,950 gross/month — arrange it with the employer before the decision. From 1 Jan 2027 the minimum is PLN 4,950 gross/month whatever your hours or contract type (old 2026 figure: PLN 4,806/month), and the minimum hourly rate is PLN 32.30. EU BLUE CARD — LEGAL RESIDENCE IN POLAND REQUIRED: when you apply you must already be legally residing in Poland (some stay purposes are excluded), so the Blue Card cannot be applied for directly from Pakistan — check a legal entry/residence route on the official MOS page first. Blue Card salary for applications submitted in 2026 is at least 160,264.08 PLN annual gross (monthly gross above 13,355.34 PLN; 1.5 x 8,903.56 PLN x 12); the 2027 amount is not published yet — check official, do not trust an invented figure. Blue Card applying fee is exactly 440 PLN, paid in advance when submitting.",
    skillLevel: "Worker (temporary residence and work) / highly qualified (EU Blue Card)",
    whoCanApply: "Workers with a real Polish employer contract paying at least PLN 4,950 gross/month from 1 Jan 2027, whatever the working hours or contract type (old 2026 figure: PLN 4,806/month; minimum hourly rate PLN 32.30). EU Blue Card: highly qualified workers who are already legally residing in Poland when they apply (some stay purposes excluded — not directly from Pakistan), with a contract of at least 6 months, annual gross pay of at least 160,264.08 PLN for applications submitted in 2026 (monthly gross above 13,355.34 PLN; 2027 amount not published yet — check official), and at least a 3-year higher-education diploma or 5 years of professional experience (some professions: 3 years within the last 7 years).",
    visaRoute: "Temporary residence and work permit (single permit), or EU Blue Card for highly qualified work — Blue Card only if you are already legally residing in Poland when you apply, contract at least 6 months, employer signs Annex No. 1 in MOS first, permit for the employment period plus 3 months, at most 3 years.",
    costNote: "EU Blue Card applying fee exact: 440 PLN, paid in advance when submitting the application (official MOS Q&A, checked 29 Dec 2026: https://www.mos.cudzoziemcy.gov.pl/en/question-and-answer-database/permits-residence-and-work/eu-blue-card). Single-permit (temporary residence and work) applying fee is separate and not confirmed here — check the official MOS single-permit page before paying, and pay only officially; do not mix the two fees. The salary figures (PLN 4,950/month; Blue Card 160,264.08 PLN/year for 2026 applications) are gross salary your contract must pay you — they are not a fee you pay anyone, and nobody may charge you that amount.",
    documents: "Passport, signed contract stating gross monthly pay (at least PLN 4,950/month from 1 Jan 2027 for the single permit; Blue Card contract at least 6 months), employer documents for your permit type. Blue Card also: proof you are legally residing in Poland, diploma (at least 3-year higher education) or professional-experience evidence (5 years; some professions 3 years in the last 7), and the employer's electronically signed Annex No. 1 in MOS before you apply. Exact list on the official MOS requirements page for your route. If your case was filed in 2026 at PLN 4,806 and is decided in 2027, add the updated contract/annex at the PLN 4,950 level.",
    deadlineNote: "No single deadline — employer/contract based. From 1 Jan 2027: at least PLN 4,950 gross/month whatever your hours or contract type (old 2026 figure: PLN 4,806/month), minimum hourly rate PLN 32.30. A case filed in 2026 at PLN 4,806 but decided in 2027 needs an updated contract/annex at the new PLN 4,950 level. EU Blue Card: salary at least 160,264.08 PLN annual gross for applications submitted in 2026 (2027 amount not published yet — check official); processing 60 days after a complete application on the official page; permit for the employment period plus 3 months, at most 3 years; applying fee 440 PLN in advance on submission.",
    timelineLabel: "From 1 Jan 2027: at least PLN 4,950/month (any hours/contract); hourly PLN 32.30 · Blue Card fee 440 PLN",
    sponsorship: "Polish employer offer/contract required first; for the Blue Card the employer must complete and sign Annex No. 1 electronically in MOS before you can apply, and you must already be legally residing in Poland.",
  },
  {
    id: "luxembourg-work", title: "Luxembourg Work — Salaried Worker (ADEM certificate) / EU Blue Card €65,652/year",
    source: "Official Luxembourg Guichet.lu pages checked 29 Dec 2026: salaried-worker visa D, highly qualified workers (EU Blue Card) and social parameters (social minimum wage). The social minimum wage rise from 1 Jan 2027 is stated with its old figures labelled — confirm the updated amount on the official social-parameters page before signing",
    countries: ["Luxembourg"], region: "Europe",
    trades: ["All trades", "Engineer", "IT", "Doctor", "Technician", "Electrician", "Nurse", "Chef", "Construction Worker", "Driver", "Cleaner"],
    salaryNote: "Salaried-worker permit: your contract must pay at least the applicable social minimum wage — from 1 Jan 2027 €2,876.60/month gross unqualified and €3,451.92/month gross qualified (old figures, labelled old: €2,771.33/month unqualified and €3,325.59/month qualified). Minimum wage alone does NOT guarantee the permit: your employer must also obtain the ADEM labour-market certificate authorising them to hire you. EU Blue Card: one single threshold of €65,652/year gross since 3 Mar 2026 — there is no lower shortage-occupation figure. These amounts are gross salary your contract must pay you — they are not an applying fee.",
    how: ["Get a real Luxembourg employer offer first, with a dated, signed contract stating gross salary at least at the applicable social minimum wage (from 1 Jan 2027: €2,876.60/month unqualified, €3,451.92/month qualified; old figures €2,771.33 / €3,325.59) — official salaried-worker page https://guichet.public.lu/en/citoyens/immigration/vivre/non-luxembourg/immigration/pays-tiers/salarie/salarie-pays-tiers.html and social minimum wage amounts https://guichet.public.lu/en/citoyens/outils/parametres-sociaux.html", "Salaried-worker route: the employer declares the vacancy to ADEM (National Employment Agency) for the labour-market test and must obtain the ADEM certificate authorising them to hire the person of their choice — without that certificate the minimum-wage contract alone does not get you the permit", "EU Blue Card route (highly qualified): contract of at least 6 months paying at least €65,652/year gross — one single threshold since 3 Mar 2026, no lower shortage figure — official page https://guichet.public.lu/en/citoyens/immigration/vivre/non-luxembourg/immigration/pays-tiers/hautement-qualifie.html", "Before travelling, apply yourself for the long-stay visa D through the Luxembourg diplomatic/consular representation for your country of residence (long-stay visas are issued only by Luxembourg embassies or the embassy representing Luxembourg there); applications submitted from inside Luxembourg are inadmissible", "After arrival: declaration of arrival at your commune, medical check-up, then apply for the residence permit before your visa D expires and pay the €80 residence-permit issuance fee only officially — check the exact visa D fee on the official page/representation before paying; the salary amounts are pay to you, never a fee to an agent", "Do not travel to Luxembourg to work before your visa D / permit is granted; keep the signed contract and the ADEM certificate safe"],
    scamCheck: "Nobody can sell you a Luxembourg job, ADEM certificate, visa D or EU Blue Card. A minimum-wage contract without the employer's ADEM labour-market certificate does not guarantee a salaried-worker permit, there is no lower Blue Card shortage figure below €65,652/year, and anyone asking you to pay the salary amount as a 'fee' is scamming you — that money is salary paid to you.",
    url: "https://guichet.public.lu/en/citoyens/immigration/vivre/non-luxembourg/immigration/pays-tiers/salarie/salarie-pays-tiers.html", lastChecked: "29 Dec 2026",
    warning: "MINIMUM WAGE ALONE IS NOT A PERMIT GUARANTEE: the salaried-worker permit needs BOTH a contract paying at least the applicable social minimum wage (from 1 Jan 2027: €2,876.60/month gross unqualified, €3,451.92/month gross qualified; old figures €2,771.33 / €3,325.59) AND the employer's ADEM labour-market certificate. EU Blue Card: one single threshold of €65,652/year gross since 3 Mar 2026 — no lower shortage-occupation figure exists, so do not trust anyone quoting one.",
    skillLevel: "Salaried worker (any job with ADEM certificate) / highly qualified (EU Blue Card)",
    whoCanApply: "Workers with a real Luxembourg employer offer: salaried-worker permit with a contract at least at the applicable social minimum wage (from 1 Jan 2027: €2,876.60/month gross unqualified, €3,451.92/month gross qualified; old figures €2,771.33 / €3,325.59) plus the employer's ADEM labour-market certificate; or EU Blue Card for highly qualified work paying at least €65,652/year gross (single threshold since 3 Mar 2026, no lower shortage figure).",
    visaRoute: "Long-stay visa D before travel, then residence permit after arrival: salaried-worker permit (ADEM certificate required) or EU Blue Card (€65,652/year gross).",
    costNote: "Residence-permit issuance fee €80 after approval, paid only officially; check the exact visa D fee on the official Guichet.lu page / Luxembourg representation before paying — no exact visa D fee is confirmed here. The social minimum wage (€2,876.60 / €3,451.92 a month from 1 Jan 2027) and the Blue Card €65,652/year are gross salary your contract must pay you — they are not a fee you pay anyone, and nobody may charge you that amount.",
    documents: "Passport (all pages), criminal-record extract or affidavit, CV, diplomas/professional qualifications, dated signed employment contract stating gross salary at least at the applicable social minimum wage, the employer's ADEM certificate (salaried-worker route), travel health insurance. Exact list on the official Guichet.lu page for your route.",
    deadlineNote: "No single deadline — employer/ADEM-certificate based, and the visa D must be approved before you travel. Social minimum wage from 1 Jan 2027: €2,876.60/month gross unqualified, €3,451.92/month gross qualified (old figures €2,771.33 / €3,325.59 — confirm the updated official social-parameters page before signing). EU Blue Card threshold €65,652/year gross since 3 Mar 2026, no lower shortage figure.",
    timelineLabel: "From 1 Jan 2027 minimum wage €2,876.60 / €3,451.92 a month + ADEM certificate; Blue Card €65,652/yr",
    sponsorship: "Luxembourg employer offer required first; for the salaried-worker route the employer must also obtain the ADEM labour-market certificate.",
  },
  {
    id: "ireland-general-employment", title: "Ireland General Employment Permit — €36,605 floor from 1 Mar 2026 (no January 2027 increase)",
    source: "Government of Ireland (enterprise.gov.ie) General Employment Permit page, checked 29 Dec 2026. The January 2027 increase will not be implemented — no invented 2027 figure is shown; the 1 Mar 2026 floors below are the figures to plan on, confirm on the official page before applying",
    countries: ["Ireland"], region: "Europe",
    trades: ["All trades", "Nurse", "Chef", "Cleaner", "Housekeeping", "Construction Worker", "Technician", "Engineer", "IT", "Driver"],
    salaryNote: "Minimum annual remuneration from 1 Mar 2026: generally €36,605; €34,009 if you hold a relevant degree issued by an Irish third-level college in the previous 12 months; €32,691 for healthcare assistant, home support worker, meat processor operative and horticulture worker (with a minimum hourly rate of €16.12 for those roles). The January 2027 increase will not be implemented — do not plan on, or pay anyone quoting, an invented 2027 figure. These floors are salary your contract must pay you — they are not an applying fee. The separate Critical Skills Employment Permit card keeps its own figures (€40,904 / €68,911 / €36,848).",
    how: ["Get a real job offer from a bona fide employer trading in Ireland, in an occupation that is not on the Ineligible List of Occupations, paying at least your floor (€36,605 generally; €34,009 recent Irish graduate; €32,691 healthcare assistant / home support / meat / horticulture) — official page https://enterprise.gov.ie/en/what-we-do/workplace-and-skills/employment-permits/permit-types/general-employment-permit/general-employment-permit.html", "Check the Labour Market Needs Test: it is required in most cases (employer advertises on DSP Employment Services/EURES plus one more online platform), with the exceptions stated on the official page; the 50:50 rule also applies unless an exception fits", "Apply at least 12 weeks before the proposed start date on Employment Permits Online (you or the employer can apply) and pay the processing fee only officially: €1,000 for a permit of 6–24 months, €500 for 6 months or less", "If the employer is the applicant, they may not deduct the permit fee or any related charge from your pay — anyone charging you for the job or permit is scamming you", "After the permit is granted, apply for an entry visa at your local Irish embassy/consulate if your nationality needs one; do not travel to work before the permit is granted"],
    scamCheck: "Nobody can sell you an Irish job or General Employment Permit, and there is no January 2027 salary figure to sell you either — the increase will not be implemented, so anyone quoting a higher 2027 floor (or a shortcut around the €36,605 / €34,009 / €32,691 floors) is inventing it. Where the employer applies, they may not deduct permit charges from your remuneration.",
    url: "https://enterprise.gov.ie/en/what-we-do/workplace-and-skills/employment-permits/permit-types/general-employment-permit/general-employment-permit.html", lastChecked: "29 Dec 2026",
    warning: "NO JANUARY 2027 INCREASE: the January 2027 increase will not be implemented and no 2027 figure is confirmed here — do not trust an invented 2027 amount. Plan on the 1 Mar 2026 floors: €36,605 generally, €34,009 for a recent Irish graduate (relevant Irish third-level degree in the previous 12 months), €32,691 for healthcare assistant / home support worker / meat processor operative / horticulture worker. The floors are salary paid to you, not an applying fee.",
    skillLevel: "Broad range of occupations (all eligible unless on the Ineligible List)",
    whoCanApply: "Workers with a real Irish employer offer in an eligible occupation paying at least €36,605/year from 1 Mar 2026 (€34,009 recent Irish graduate; €32,691 healthcare assistant / home support / meat / horticulture), meeting the Labour Market Needs Test and 50:50 rule unless an official exception applies. No January 2027 increase figure applies.",
    visaRoute: "General Employment Permit (initially up to 2 years, renewable), then entry visa/residence as required. Critical Skills is a separate permit with its own card (€40,904 / €68,911 / €36,848).",
    costNote: "Processing fee €1,000 for a permit of 6–24 months (€500 for 6 months or less), paid only through the official application; 90% is refunded if unsuccessful. Where the employer is the applicant they may not deduct the fee from your pay. The €36,605 / €34,009 / €32,691 floors are salary your contract must pay you — not a fee you pay anyone.",
    documents: "Passport, job offer/contract stating annual remuneration, qualifications/skills/experience evidence for the job, employer details. Exact checklist on the official enterprise.gov.ie page.",
    deadlineNote: "No single deadline — apply at least 12 weeks before the proposed start date. Salary floors from 1 Mar 2026: €36,605 generally, €34,009 recent Irish graduate, €32,691 healthcare assistant / home support / meat / horticulture. The January 2027 increase will not be implemented — no invented 2027 figure; confirm on the official page before applying.",
    timelineLabel: "Floors from 1 Mar 2026: €36,605 / €34,009 / €32,691 — no January 2027 increase",
    sponsorship: "Irish employer job offer required first (you or the employer applies; Labour Market Needs Test in most cases).",
  },
  {
    id: "finland-work", title: "Finland Work Residence Permit — employed-person fee €1,000 online from 1 Jan 2027; specialist / EU Blue Card €530",
    source: "Finnish Immigration Service (Migri, migri.fi) employed-person, specialist and employee-information pages, checked 29 Dec 2026; 2027 processing fees from the fee decree taking effect 1 Jan 2027 — confirm the amount in Enter Finland before paying. 2027 salary limits are not published yet, so the salary figures below keep their 2026 label",
    countries: ["Finland"], region: "Europe",
    trades: ["All trades", "Engineer", "IT", "Doctor", "Nurse", "Technician", "Electrician", "Chef", "Construction Worker", "Driver", "Cleaner"],
    salaryNote: "Salary limits for 2027 are NOT published yet — these are the 2026 limits, labelled 2026, and must be rechecked with Migri in January 2027 before signing: specialist / EU Blue Card at least €3,937/month gross in 2026, fringe benefits not counted; employed person (labour-market-tested) at least €1,600/month gross in 2026 and at least the applicable collective agreement. Processing fees from 1 Jan 2027 (online first permit): employed person €1,000 (was €750), specialist / EU Blue Card €530 (unchanged). Applications already pending before 1 Jan 2027 stay on the old fees. The salary limits are pay to you — they are not an applying fee.",
    how: ["Get a real job in Finland first — you must have the job before applying for a first residence permit, and the first permit is applied for from abroad, not in Finland", "Employed-person route (labour-market-tested): official Migri page https://migri.fi/en/residence-permit-for-an-employee — 2026 salary limit at least €1,600/month gross plus the applicable collective agreement (2027 limit not published yet, recheck with Migri in January); online first-permit fee €1,000 from 1 Jan 2027 (was €750)", "Specialist / EU Blue Card route (expert duties, higher education or proven special expertise): official Migri page https://migri.fi/en/residence-permit-for-a-specialist — 2026 salary limit at least €3,937/month gross, fringe benefits not counted (2027 limit not published yet, recheck with Migri in January); online first-permit fee €530 from 1 Jan 2027, unchanged", "Apply yourself in Enter Finland and pay the processing fee there — Migri does not start processing before the fee is paid; applications pending before 1 Jan 2027 stay on the old fees (€750 employed person / €530 specialist and Blue Card online)", "Visit a Finnish mission abroad to prove your identity as instructed, and do not start working before the residence permit is granted"],
    scamCheck: "Nobody can sell you a Finnish job or residence permit, and nobody can quote you a confirmed 2027 salary limit — Migri has not published the 2027 limits yet, so anyone stating one as fact is inventing it; recheck with Migri in January 2027. Pay the processing fee only in Enter Finland / officially.",
    url: "https://migri.fi/en/residence-permit-for-an-employee", lastChecked: "29 Dec 2026",
    warning: "2027 SALARY LIMITS NOT PUBLISHED YET: specialist / EU Blue Card €3,937/month gross (fringe benefits not counted) and employed-person €1,600/month gross are 2026 limits — keep the 2026 label and recheck with Migri in January 2027 before signing. Fees from 1 Jan 2027 (online first permit): employed person €1,000 (was €750), specialist / EU Blue Card €530 unchanged; applications pending before 1 Jan 2027 stay on the old fees. Salary limits are pay to you, not an applying fee.",
    skillLevel: "Employed person (labour-market-tested) / specialist & EU Blue Card (expert duties)",
    whoCanApply: "Workers with a real job in Finland: employed-person permit (labour-market testing may apply; 2026 salary limit €1,600/month gross plus collective agreement) or specialist / EU Blue Card for expert duties (2026 salary limit €3,937/month gross, fringe benefits not counted). 2027 salary limits are not published yet — recheck with Migri in January 2027.",
    visaRoute: "First residence permit for work applied for from abroad via Enter Finland: employed person (labour-market-tested), specialist, or EU Blue Card.",
    costNote: "Online first-permit processing fee from 1 Jan 2027: employed person €1,000 (was €750); specialist / EU Blue Card €530, unchanged. Applications pending before 1 Jan 2027 stay on the old fees. Pay only in Enter Finland / officially — Migri does not process before payment. The €3,937/month and €1,600/month figures are 2026 salary limits paid to you, not a fee you pay anyone.",
    documents: "Passport, passport photo, employment terms from the employer, degree/expertise evidence for specialist / Blue Card. Exact attachments on the official Migri page for your permit.",
    deadlineNote: "No single deadline — job-offer based, first permit applied for from abroad. Fees from 1 Jan 2027: employed person €1,000 online (was €750), specialist / EU Blue Card €530 online unchanged; pending pre-1-Jan applications stay on old fees. Salary limits €3,937/month (specialist/Blue Card, fringe benefits not counted) and €1,600/month (employed person) are 2026 limits — 2027 limits not published yet, recheck with Migri in January 2027.",
    timelineLabel: "Fees from 1 Jan 2027: employed €1,000 · specialist/Blue Card €530 online; salary limits still 2026 — recheck Migri in January",
    sponsorship: "Finnish employer job required first; employer supplies the terms of employment.",
  },
  {
    id: "sweden-work-permit", title: "Sweden Work Permit — salary floor SEK 34,470/month before tax (90% of median, from 1 Jun 2026)",
    source: "Swedish Migration Agency (migrationsverket.se) salary-requirements page and EU Blue Card employer page, checked 30 Dec 2026; median salary published by Statistics Sweden (SCB)",
    countries: ["Sweden"], region: "Europe",
    /* All trades (30 Dec 2026, Denmark pattern): the dedicated
       Sweden card/Guide shows for every chosen trade so selecting
       Sweden never gives a blank/generic-only result — but it is
       check-if-you-qualify, never guaranteed eligible: the salary
       floor and a real Swedish employer offer decide. */
    trades: ["All trades", "Engineer", "IT", "Technician", "Electrician", "Nurse", "Chef", "Construction Worker", "Driver", "Cleaner"],
    salaryNote: "From 1 Jun 2026 the work-permit salary requirement is at least 90% of the median salary in Sweden at the time you apply. The median published by Statistics Sweden (SCB) is SEK 38,300/month, so the floor is SEK 34,470/month before tax. Exempt occupations/groups: at least 75% of the median = SEK 28,725/month before tax. EU Blue Card: SEK 53,625/month. Old figures, labelled old: the previous 80% rule was SEK 30,640/month — do not plan a new application on the old figure. IMPORTANT: the median salary is updated every June, so SEK 34,470 is NOT a fixed 2027 figure — the median current when you apply is the one that counts, so recheck the official page before signing. These amounts are salary your contract must pay you — they are not an applying fee.",
    how: ["Check if you qualify first: this Sweden route is shown for every trade, but your trade alone does not make you eligible — a real Swedish employer offer paying at least the salary floor decides", "Get a real job offer from a Swedish employer with salary at least SEK 34,470/month before tax (90% of the SEK 38,300 median, from 1 Jun 2026), or SEK 28,725/month if your occupation/group is on the official exempt list (75%) — official salary-requirements page https://www.migrationsverket.se/en/word-explanations/salary-requirements-for-a-work-permit.html", "Extensions: from 2 Dec 2026 the new salary requirement also applies to extension applications, including permits first granted under the old rules (old 80% figure: SEK 30,640/month, labelled old) — check the official page before extending https://www.migrationsverket.se/en/news/2026-06-16-new-median-salary-affects-the-salary-requirement-for-work-permits.html", "EU Blue Card route: salary at least SEK 53,625/month — official page https://www.migrationsverket.se/en/employers/you-want-to-employ/employing-someone-from-outside-the-eu-eea/employment/eu-blue-cards/flikar/important-to-know.html", "Median warning: the median salary is updated every June and SEK 34,470 is not a fixed 2027 figure — the median current when you apply counts, so recheck the official Swedish Migration Agency page before signing or applying", "Apply through the official Swedish Migration Agency route with the signed contract; check the exact applying fee on the official page and pay only officially — the salary floor is pay to you, never a fee to an agent", "Do not travel to Sweden to work before your permit is granted; keep the signed contract showing the monthly salary before tax"],
    scamCheck: "Nobody can sell you a Swedish job or work permit. A contract below SEK 34,470/month before tax (or below SEK 28,725/month for an exempt occupation/group) does not meet the rule, the old SEK 30,640/month figure does not meet the new requirement, and anyone asking you to pay the salary amount as a 'fee' is scamming you — that money is salary paid to you. Anyone quoting SEK 34,470 as a fixed 2027 figure is also wrong: the median updates every June.",
    url: "https://www.migrationsverket.se/en/word-explanations/salary-requirements-for-a-work-permit.html", lastChecked: "30 Dec 2026",
    warning: "MEDIAN UPDATES EVERY JUNE — SEK 34,470 IS NOT A FIXED 2027 FIGURE: from 1 Jun 2026 the floor is 90% of the median salary current when you apply (median SEK 38,300, floor SEK 34,470/month before tax; exempt occupations/groups 75% = SEK 28,725/month). From 2 Dec 2026 extensions must also meet the new requirement (old 80% figure SEK 30,640/month, labelled old). EU Blue Card: SEK 53,625/month. Recheck the official page before signing — the salary floor is pay to you, not an applying fee.",
    skillLevel: "Worker / specialist (salary floor decides)",
    whoCanApply: "Check if you qualify first — this Sweden card is shown for every trade (including Construction Worker, Driver and Cleaner) so you can see the real route, but it is NOT guaranteed eligible for every trade: a real Swedish employer offer paying at least the salary floor decides. Workers with a real Swedish employer offer: at least SEK 34,470/month before tax (90% of the SEK 38,300 median, from 1 Jun 2026), or SEK 28,725/month for exempt occupations/groups (75%). Extensions from 2 Dec 2026 must also meet the new requirement. The median updates every June, so SEK 34,470 is not a fixed 2027 figure.",
    visaRoute: "Work permit via the Swedish Migration Agency (salary at least 90% of the median current when you apply; 75% for exempt occupations/groups), or EU Blue Card at SEK 53,625/month.",
    costNote: "Exact applying fee not confirmed here — check the official Swedish Migration Agency page for your route before paying anything, and pay only officially. The salary floor (SEK 34,470/month, or SEK 28,725/month exempt; EU Blue Card SEK 53,625/month) is salary your contract must pay you — it is not a fee you pay anyone, and nobody may charge you that amount.",
    documents: "Passport, signed employment contract / job offer stating monthly salary before tax, qualification documents for the job. Exact list on the official Swedish Migration Agency page for your route.",
    deadlineNote: "No single deadline — employer-offer based. Salary floor from 1 Jun 2026: SEK 34,470/month before tax (90% of median SEK 38,300); exempt occupations/groups SEK 28,725/month (75%); extensions from 2 Dec 2026 must meet the new requirement (old 80% figure SEK 30,640/month). The median is updated every June — SEK 34,470 is not a fixed 2027 figure, recheck the official page when you apply.",
    timelineLabel: "Floor SEK 34,470/mo before tax (90% of median SEK 38,300); median updates every June — not a fixed 2027 figure",
    sponsorship: "Swedish employer job offer required first, paying at least the salary floor for your case.",
  },
  {
    id: "france-talent-work", title: "France Talent Work — salarié qualifié €39,582/year; EU Blue Card €59,373/year",
    source: "Service Public (service-public.gouv.fr) talent card page, verified 21 Dec 2026, checked 30 Dec 2026; thresholds from the arrêté of 21 Aug 2025 fixing the reference salary",
    countries: ["France"], region: "Europe",
    /* All trades (30 Dec 2026, Denmark pattern): shown for every
       chosen trade, check-if-you-qualify only — salarié qualifié
       is not a general foreign-degree route. */
    trades: ["All trades", "Engineer", "IT", "Doctor", "Technician"],
    salaryNote: "Talent salarié qualifié: gross salary at least €39,582/year. Talent EU Blue Card: gross salary at least €59,373/year. Both come from the reference salary fixed by the arrêté of 21 Aug 2025 (€39,582; Blue Card = 1.5 times it) — the old 2x SMIC calculation no longer applies, so do not plan on an old 2x SMIC figure. Founder route (talent porteur de projet, company creation): resources at least €22,768.20/year (full-time SMIC gross annual at 1 Dec 2026) plus at least €30,000 project funding. These amounts are salary/resources your contract or project must show — they are not an applying fee.",
    how: ["Check if you qualify first: this France route is shown for every trade, but your trade alone does not make you eligible — salarié qualifié is NOT a general foreign-degree route", "Salarié qualifié (€39,582/year gross) covers only three cases: a master's-level degree obtained in France with a contract over 3 months; an R&D role with an innovative company; or an intra-group transfer (salarié en mission) — official page https://www.service-public.gouv.fr/particuliers/vosdroits/F16922", "Coming from abroad with a non-French degree: the usual route is the EU Blue Card (€59,373/year gross) with a contract of at least 6 months and a degree of at least 3 years of higher education, or qualifying professional experience — official page https://www.service-public.gouv.fr/particuliers/vosdroits/F16922", "Threshold basis: arrêté of 21 Aug 2025 reference salary €39,582/year (Blue Card €59,373/year = 1.5 times it); the old 2x SMIC calculation is gone — do not trust anyone quoting it", "Founder route instead of a job: resources at least €22,768.20/year (full-time SMIC at 1 Dec 2026) plus at least €30,000 project funding, with a master's-level degree or 5 years of comparable experience and a real, serious company-creation project in France", "Apply through the official French route for your case (long-stay visa / residence card as instructed officially); check the exact applying fee on the official page and pay only officially — the salary threshold is pay to you, never a fee to an agent", "Do not travel to France to work before your visa/card is granted; keep the signed contract showing the gross annual salary"],
    scamCheck: "Nobody can sell you a French job, talent card or Blue Card. Salarié qualifié at €39,582/year is not open to every foreign degree — it needs a master's obtained in France, an innovative-company R&D role, or an intra-group transfer; a non-French degree from abroad usually means the Blue Card at €59,373/year. Anyone quoting the old 2x SMIC figure, or asking you to pay the salary amount as a 'fee', is scamming you.",
    url: "https://www.service-public.gouv.fr/particuliers/vosdroits/F16922", lastChecked: "30 Dec 2026",
    warning: "SALARIÉ QUALIFIÉ IS NOT A GENERAL FOREIGN-DEGREE ROUTE: €39,582/year gross covers only a master's obtained in France, an innovative-company R&D role, or an intra-group transfer. From abroad with a non-French degree the usual route is the EU Blue Card at €59,373/year gross, contract at least 6 months, degree of at least 3 years or qualifying experience. Thresholds come from the arrêté of 21 Aug 2025 reference salary — the old 2x SMIC calculation no longer applies. Founder resources: €22,768.20/year (SMIC at 1 Dec 2026). Salary thresholds are pay to you, not an applying fee.",
    skillLevel: "Highly qualified (talent salarié qualifié / EU Blue Card)",
    whoCanApply: "Check if you qualify first — this France card is shown for every trade (including Construction Worker, Driver and Cleaner) so you can see the real route, but it is NOT guaranteed eligible for every trade. Salarié qualifié (€39,582/year gross): only a master's-level degree obtained in France, an innovative-company R&D role, or an intra-group transfer — not a general foreign-degree route. EU Blue Card (€59,373/year gross): degree of at least 3 years of higher education or qualifying professional experience, contract at least 6 months — the usual route from abroad with a non-French degree. Founder: resources €22,768.20/year plus €30,000 project funding.",
    visaRoute: "Talent residence card: salarié qualifié (€39,582/year, three cases only), EU Blue Card (€59,373/year, contract 6+ months), or founder/project-leader route (resources €22,768.20/year).",
    costNote: "Exact applying fee not confirmed here — check the official Service Public talent page for your case before paying anything, and pay only officially. The salary thresholds (€39,582/year salarié qualifié; €59,373/year Blue Card) and founder resources (€22,768.20/year) are salary/resources you must show — they are not a fee you pay anyone, and nobody may charge you that amount.",
    documents: "Passport, signed contract stating gross annual salary and duration, degree/experience evidence for your route (master's obtained in France, innovative-company R&D role, or intra-group transfer for salarié qualifié; 3+ year degree or qualifying experience for Blue Card). Exact list on the official Service Public page for your case.",
    deadlineNote: "No single deadline — contract/project based. Salarié qualifié €39,582/year gross; EU Blue Card €59,373/year gross (arrêté of 21 Aug 2025 reference salary; old 2x SMIC calculation no longer applies). Founder resources €22,768.20/year (full-time SMIC at 1 Dec 2026) plus €30,000 project funding. Confirm current figures on the official page before signing.",
    timelineLabel: "Salarié qualifié €39,582/yr (France master's / innovative R&D / intra-group only); Blue Card €59,373/yr",
    sponsorship: "French employer contract required first for salarié qualifié / Blue Card; founder route needs your own real project and funding.",
  },
  {
    id: "spain-highly-qualified", title: "Spain Highly Qualified Work — EU Blue Card and national permit €41,356.36/year (reduced Blue Card €33,085.09)",
    source: "Spanish Ministry of Inclusion (inclusion.gob.es) sheet 66 highly qualified professionals and UGE authorisations page, checked 30 Dec 2026; June 2026 salary-threshold update",
    countries: ["Spain"], region: "Europe",
    /* All trades (30 Dec 2026, Denmark pattern): shown for every
       chosen trade, check-if-you-qualify only. */
    trades: ["All trades", "Engineer", "IT", "Doctor", "Technician"],
    salaryNote: "EU Blue Card general threshold and national Highly Qualified permit: both €41,356.36/year gross. Reduced EU Blue Card threshold €33,085.09/year gross applies ONLY if you obtained your qualification within the last 3 years, or the job is a Group 1-2 shortage occupation — the national permit has NO reduced figure. Old figures, labelled old: €54,142, €40,077 and €39,269.92 a year — do not plan on them. Separate figures, not this route: minimum wage (SMI) from 1 Jan 2027 is €1,286/month in 14 payments = €18,004/year, and Digital Nomad income is €3,000.67/month — see the dedicated Spain Digital Nomad card, Guide steps and fee route in this system for that route's own rules. No 2027 Blue Card figure is invented here: the threshold updates after the INE salary survey, expected mid-2027, so recheck the official page before signing. These amounts are salary your contract must pay you — they are not an applying fee.",
    how: ["Check if you qualify first: this Spain route is shown for every trade, but your trade alone does not make you eligible — a real Spanish employer offer at the salary threshold and a higher-education qualification (or comparable experience) decide", "EU Blue Card general and national Highly Qualified permit: contract salary at least €41,356.36/year gross for both — official sheet 66 https://www.inclusion.gob.es/web/migraciones/w/66.-autorizacion-inicial-de-residencia-y-trabajo-de-profesionales-altamente-cualificados", "Reduced Blue Card €33,085.09/year gross ONLY for qualification obtained within the last 3 years or a Group 1-2 shortage occupation; the national permit has no reduced figure — official UGE page https://inclusion.gob.es/web/unidadgrandesempresas/autorizaciones-y-requisitos", "Old figures €54,142 / €40,077 / €39,269.92 a year are old, labelled old — do not sign a contract based on them, and do not trust an invented 2027 Blue Card figure: the update follows the INE salary survey, expected mid-2027", "Separate routes, do not mix: SMI minimum wage from 1 Jan 2027 is €1,286/month in 14 payments (€18,004/year) and Digital Nomad income is €3,000.67/month — see the dedicated Spain Digital Nomad card, Guide steps and fee route in this system; neither replaces the €41,356.36/year highly qualified threshold", "The employer files electronically with the UGE-CE; check the exact applying fee on the official page/form before paying and pay only officially — the salary threshold is pay to you, never a fee to an agent", "Do not travel to Spain to work before your authorisation is granted; keep the signed contract showing the gross annual salary"],
    scamCheck: "Nobody can sell you a Spanish job, Blue Card or highly qualified permit. The reduced €33,085.09/year figure is Blue Card only and only for qualification within 3 years or a Group 1-2 shortage occupation — the national permit has no reduced figure. Old figures (€54,142 / €40,077 / €39,269.92) and any invented 2027 Blue Card figure are not to be trusted, and anyone asking you to pay the salary amount as a 'fee' is scamming you.",
    url: "https://www.inclusion.gob.es/web/migraciones/w/66.-autorizacion-inicial-de-residencia-y-trabajo-de-profesionales-altamente-cualificados", lastChecked: "30 Dec 2026",
    warning: "REDUCED FIGURE IS BLUE CARD ONLY: general EU Blue Card and national Highly Qualified permit are both €41,356.36/year gross; reduced €33,085.09/year gross only for qualification within the last 3 years or a Group 1-2 shortage occupation, and the national permit has no reduced figure. Old figures €54,142 / €40,077 / €39,269.92 a year, labelled old. No invented 2027 Blue Card figure — update after the INE salary survey, expected mid-2027. SMI from 1 Jan 2027 (€1,286/month, 14 payments, €18,004/year) and Digital Nomad income (€3,000.67/month) are separate — Digital Nomad now has its own dedicated Spain card, Guide steps and fee route in this system. Salary thresholds are pay to you, not an applying fee.",
    skillLevel: "Highly qualified (EU Blue Card / national highly qualified permit)",
    whoCanApply: "Check if you qualify first — this Spain card is shown for every trade (including Construction Worker, Driver and Cleaner) so you can see the real route, but it is NOT guaranteed eligible for every trade. Workers with a real Spanish employer offer and higher-education qualification (or comparable experience): EU Blue Card general €41,356.36/year gross, national Highly Qualified permit €41,356.36/year gross, reduced Blue Card €33,085.09/year gross only for qualification within the last 3 years or a Group 1-2 shortage occupation (national permit: no reduced figure).",
    visaRoute: "Residence and work authorisation for highly qualified professionals via UGE-CE: EU Blue Card (€41,356.36/year; reduced €33,085.09 in the two stated cases) or national highly qualified permit (€41,356.36/year, no reduced figure).",
    costNote: "Exact applying fee not confirmed here — check the official inclusion.gob.es page/form for your case before paying anything, and pay only officially. The salary thresholds (€41,356.36/year; reduced Blue Card €33,085.09/year) are gross salary your contract must pay you — they are not a fee you pay anyone, and nobody may charge you that amount.",
    documents: "Passport, signed contract stating gross annual salary, higher-education qualification (or comparable experience evidence), and for the reduced Blue Card figure proof of qualification within 3 years or Group 1-2 shortage occupation. Exact list on official sheet 66.",
    deadlineNote: "No single deadline — employer/UGE-CE filing based. Blue Card general and national permit €41,356.36/year gross; reduced Blue Card €33,085.09/year only in the two stated cases (old figures €54,142 / €40,077 / €39,269.92). No 2027 Blue Card figure invented here — update after the INE salary survey, expected mid-2027; recheck the official page before signing. SMI from 1 Jan 2027: €1,286/month in 14 payments (€18,004/year); Digital Nomad income €3,000.67/month — see the dedicated Spain Digital Nomad card, Guide steps and fee route in this system.",
    timelineLabel: "Blue Card + national €41,356.36/yr; reduced Blue Card €33,085.09 (3-yr qualification / Group 1-2 shortage only)",
    sponsorship: "Spanish employer offer required first; employer files electronically with the UGE-CE.",
  },
  {
    id: "spain-digital-nomad", title: "Spain Digital Nomad (International Teleworker) — remote income €3,000.67/month from 1 Jan 2027 (200% of SMI)",
    source: "Spanish Ministry of Inclusion (inclusion.gob.es) UGE international teleworkers page and official teleworker FAQ, checked 30 Dec 2026; Ley 14/2013 art. 74 bis",
    countries: ["Spain"], region: "Europe",
    /* All trades (30 Dec 2026, Denmark pattern): shown for every
       chosen trade, check-if-you-qualify only — remote work for a
       company outside Spain and the income floor decide. */
    trades: ["All trades", "Engineer", "IT", "Doctor", "Technician"],
    salaryNote: "Income floor from 1 Jan 2027: €3,000.67/month from your work. It is tied to the minimum wage (SMI): SMI from 1 Jan 2027 is €1,286/month in 14 payments = €18,004/year, and the teleworker test is 200% of SMI — €18,004 x 200% / 12 months = €3,000.67/month. When SMI changes, this floor changes with it, so recheck the official page before applying. Family amounts in the official UGE FAQ are additions on top of the main applicant's 200% of SMI (family unit of two: at least a further 75% of SMI; each additional family member: a further +25% of SMI) — never a total below the single-applicant floor; confirm the exact euro total for your family on the official page. This income is money you must earn/show from remote work — it is not an applying fee, and nobody may charge you this amount.",
    how: ["Check if you qualify first: this Spain Digital Nomad route is shown for every trade, but your trade alone does not make you eligible — qualified remote work for a company outside Spain and income of at least €3,000.67/month from 1 Jan 2027 decide", "Remote work only: the work must be done exclusively through computer, telematic and telecommunications systems for a company established outside Spain — duties needing on-site supervision/management, production, human-resources management or sales visits do not fit (official UGE teleworker FAQ https://inclusion.gob.es/documents/d/unidadgrandesempresas/digital-nomad-faqs-english)", "Employer/client limits: the company or group must show real and continuous activity for at least 1 year, your employment or professional relationship must already exist for at least 3 months before applying, and the company must document that the work can be done remotely — official UGE teleworkers page https://bibliovirtual.inclusion.gob.es/web/unidadgrandesempresas/teletrabajadores", "Employee vs professional: as an employee you may work in Spain only for the foreign company; as a self-employed professional you must keep the foreign-company relationship and work for a company in Spain is allowed only as a professional (never employment) relationship and never more than 20% of your total professional activity. If the company has a branch in Spain, that is an intra-company transfer case, not a teleworker case", "Qualification: graduate/postgraduate of a recognised university, vocational training or business school, or at least 3 years of professional experience. Income: at least €3,000.67/month from 1 Jan 2027 (200% of SMI €1,286/month in 14 payments = €18,004/year, annualised over 12 months) — income you show, not a fee", "Applying: from abroad you apply at the Spanish consulate for the international teleworker visa (residence and work for 1 year) — you cannot apply directly from abroad for the residence authorisation. The UGE initial-application fee is exactly €73.26 (main applicant and each family member, official UGE FAQ, paid online in advance); the consular visa fee is separate — check the official consulate page for your residence before paying, and pay only officially", "Social Security registration in Spain is mandatory and you need public cover or equivalent private health insurance with an insurer authorised in Spain (travel, reimbursement-only, waiting-period or co-payment policies are not accepted). Nobody can guarantee this visa/authorisation"],
    scamCheck: "Nobody can sell you a Spain Digital Nomad visa, a foreign employer, or remote income. The €3,000.67/month is income you must earn/show from 1 Jan 2027 (200% of SMI €1,286/month in 14 payments) — anyone asking you to pay that amount as a 'fee' is scamming you. The exact UGE initial-application fee in the official FAQ is €73.26; the consular visa fee must be checked on the official consulate page. An employee working for a Spanish company, or a professional doing more than 20% of activity for Spain, does not fit this route.",
    url: "https://bibliovirtual.inclusion.gob.es/web/unidadgrandesempresas/teletrabajadores", lastChecked: "30 Dec 2026",
    warning: "REMOTE WORK FOR A COMPANY OUTSIDE SPAIN ONLY: work exclusively through computer/telematic/telecommunications systems; company real and continuous activity at least 1 year; your relationship at least 3 months; employee = foreign company only; self-employed professional = Spanish-company work max 20% of total professional activity, professional relationship only, never employment. Income floor €3,000.67/month from 1 Jan 2027, tied to SMI €1,286/month in 14 payments (€18,004/year) at 200% — income you show, not an applying fee. UGE initial-application fee exactly €73.26 (official FAQ); consular visa fee separate, check the official consulate page.",
    skillLevel: "Qualified remote professional (international teleworker)",
    whoCanApply: "Check if you qualify first — this Spain Digital Nomad card is shown for every trade (including Construction Worker, Driver and Cleaner) so you can see the real route, but it is NOT guaranteed eligible for every trade. Qualified professionals (graduate/postgraduate of a recognised university, vocational training or business school, or at least 3 years of professional experience) working remotely, exclusively through computer/telematic/telecommunications systems, for a company outside Spain with at least 1 year of real continuous activity and a relationship of at least 3 months, with income at least €3,000.67/month from 1 Jan 2027 (200% of SMI).",
    visaRoute: "International teleworker visa from the Spanish consulate (1 year) when applying from abroad, or UGE residence authorisation where you are legally in Spain / within the official window before the visa expires. Employee: foreign company only. Professional: Spanish-company work max 20%, professional relationship only.",
    costNote: "Applying fee exact for UGE initial applications: €73.26 for the main applicant and each family member (official UGE teleworker FAQ, paid online in advance with the NRC reference). Consular teleworker-visa fee is separate and not confirmed here — check the official Spanish consulate page for your country of residence before paying; pay only officially. The €3,000.67/month income floor (200% of SMI €1,286/month in 14 payments from 1 Jan 2027) is income you must earn/show — it is not a fee you pay anyone.",
    documents: "Passport, company certificate (relationship at least 3 months, remote-work permission/terms, income), company registry/activity proof (real continuous activity at least 1 year), degree/vocational/business-school qualification or 3 years of professional experience proof, income proof at least €3,000.67/month from 1 Jan 2027, health insurance/Social Security route, criminal-record and family documents where asked. Exact list on the official UGE teleworkers page / consulate page.",
    deadlineNote: "No single deadline — relationship/income based: company activity at least 1 year and your relationship at least 3 months before applying. Income floor €3,000.67/month from 1 Jan 2027, tied to SMI €1,286/month in 14 payments (€18,004/year) at 200% annualised over 12 months; when SMI changes the floor changes — recheck the official page. From abroad: consular teleworker visa (1 year), not a direct residence-authorisation application.",
    timelineLabel: "Digital Nomad income €3,000.67/mo from 1 Jan 2027 (200% of SMI €1,286 x14); UGE fee €73.26, consular fee check official",
    sponsorship: "No Spanish employer sponsorship: a real company outside Spain (activity at least 1 year, relationship at least 3 months) and documented remote work are required; Spanish-company work only for professionals, max 20%.",
  },
  {
    id: "italy-work", title: "Italy Work — EU Blue Card (no fixed statutory amount; ISTAT average, guidance about €36,278–€36,300/year) + Decreto Flussi 2027 quota 165,850",
    source: "Italian Government — Ministry of Foreign Affairs visa pages (esteri.it) and Interior Ministry Decreto Flussi 2026–2028 (DPCM 2 Oct 2025; joint circular 7185 of 1 Oct 2026), checked 30 Dec 2026",
    countries: ["Italy"], region: "Europe",
    /* All trades (30 Dec 2026, Denmark pattern): shown for every
       chosen trade, check-if-you-qualify only — Blue Card needs
       high qualification; quota route is employer-led. */
    trades: ["All trades", "Engineer", "IT", "Doctor", "Technician", "Construction Worker", "Agriculture Worker", "Driver", "Cleaner"],
    salaryNote: "EU Blue Card has NO fixed statutory amount in Italy: contract pay must follow the applicable collective agreement and must not be below the ISTAT average gross annual pay. Current guidance is about €36,278–€36,300/year (earlier guidance was about €35,500/year) — it changes with ISTAT data, so never treat €36,278–€36,300 as a flat permanent figure; confirm the current ISTAT-based amount officially before signing. Blue Card contract at least 6 months, and the Blue Card is OUTSIDE the Decreto Flussi quota. Separate quota route (employer-led): Decreto Flussi 2027 has 165,850 entries — 76,200 non-seasonal, 89,000 seasonal and 650 self-employed. The worker does not apply directly for a quota place; the Italian employer files. Salary amounts are pay to you — they are not an applying fee.",
    how: ["Check if you qualify first: this Italy route is shown for every trade, but your trade alone does not make you eligible — the EU Blue Card needs high qualification and a real Italian employer offer; the quota route needs an Italian employer who files for you", "EU Blue Card (outside the Decreto Flussi quota): contract or binding offer of at least 6 months, pay per the applicable collective agreement and not below the ISTAT average gross annual pay — current guidance about €36,278–€36,300/year, earlier about €35,500/year, changes with ISTAT data, no fixed statutory amount and no flat permanent figure. Employer applies for the nulla osta; official visa guidance https://www.esteri.it/en/ministero/sportello_info/domandefrequenti/sezione_visti_entrare_in_italia/", "Decreto Flussi 2027 quota route (employer-led): 165,850 entries in total — 76,200 non-seasonal, 89,000 seasonal, 650 self-employed. The Italian employer files on the official portal in the official window; the worker does not apply directly and cannot buy a quota slot — official Flussi notice https://prefettura.interno.gov.it/it/prefetture/perugia/notizie/dpcm-flussi-2026-2028-precompilazione-domande", "After the nulla osta, apply for the work visa at the Italian consulate for your residence; check the exact applying fee on the official consulate/portal page and pay only officially — the salary amount is pay to you, never a fee to an agent", "Do not travel to Italy to work before your visa/permit is granted; keep the signed contract showing pay and duration"],
    scamCheck: "QUOTA SLOT SCAM WARNING: nobody can sell you a Decreto Flussi quota slot, a nulla osta, or an EU Blue Card. The quota route is employer-led (165,850 entries in 2027: 76,200 non-seasonal, 89,000 seasonal, 650 self-employed) and the worker does not apply directly — anyone asking lakhs for a 'Flussi slot' is scamming you. The Blue Card has no fixed statutory amount: pay follows the collective agreement and the ISTAT average (guidance about €36,278–€36,300/year, earlier about €35,500) and changes with ISTAT data — anyone quoting a flat permanent Blue Card figure, or asking you to pay the salary amount as a fee, is scamming you.",
    url: "https://www.esteri.it/en/ministero/sportello_info/domandefrequenti/sezione_visti_entrare_in_italia/", lastChecked: "30 Dec 2026",
    warning: "NO FIXED BLUE CARD AMOUNT: Italy's EU Blue Card pay follows the applicable collective agreement and must not be below the ISTAT average gross annual pay — current guidance about €36,278–€36,300/year, earlier about €35,500/year, and it changes with ISTAT data; do not plan on a flat permanent figure. Contract at least 6 months; Blue Card is outside the Decreto Flussi quota. Quota route is employer-led: Decreto Flussi 2027 = 165,850 entries (76,200 non-seasonal, 89,000 seasonal, 650 self-employed); the worker does not apply directly — never pay for a quota slot. Salary is pay to you, not an applying fee.",
    skillLevel: "EU Blue Card: highly qualified. Decreto Flussi quota: employer-led worker entry",
    whoCanApply: "Check if you qualify first — this Italy card is shown for every trade (including Construction Worker, Driver and Cleaner) so you can see the real routes, but it is NOT guaranteed eligible for every trade. EU Blue Card: highly qualified worker with a real Italian employer contract/offer of at least 6 months, pay per collective agreement and not below the ISTAT average gross annual pay (guidance about €36,278–€36,300/year, earlier about €35,500, changes with ISTAT data; no fixed statutory amount), outside the quota. Decreto Flussi 2027 quota (165,850 entries: 76,200 non-seasonal, 89,000 seasonal, 650 self-employed): only through an Italian employer who files — the worker does not apply directly.",
    visaRoute: "EU Blue Card residence permit (outside Decreto Flussi quota, contract 6+ months, collective-agreement + ISTAT-average pay rule) or Decreto Flussi 2027 quota entry via employer-filed nulla osta then consular work visa (165,850 entries: 76,200 non-seasonal, 89,000 seasonal, 650 self-employed).",
    costNote: "Exact applying fee not confirmed here — check the official Italian consulate/portal page for your route before paying anything, and pay only officially. The Blue Card salary guidance (about €36,278–€36,300/year, earlier about €35,500, ISTAT-based, no fixed statutory amount) is gross pay your contract must give you — it is not a fee you pay anyone, and nobody may charge you that amount or sell you a quota slot.",
    documents: "Passport, signed contract/offer stating pay and duration (Blue Card: at least 6 months, collective-agreement pay not below ISTAT average), qualification evidence for the Blue Card, nulla osta for the quota route. Exact list on the official Italian consulate/portal page for your route.",
    deadlineNote: "Blue Card: no quota deadline — employer/contract based, outside Decreto Flussi; pay guidance about €36,278–€36,300/year (earlier about €35,500) changes with ISTAT data, confirm current amount officially. Decreto Flussi 2027: employer files in the official window for 165,850 entries (76,200 non-seasonal, 89,000 seasonal, 650 self-employed); worker does not apply directly — check the official Italian page for the current window and never pay for a quota slot.",
    timelineLabel: "Blue Card: no fixed amount, ISTAT average (guidance €36,278–€36,300/yr, was ~€35,500), contract 6+ months, outside quota · Flussi 2027: 165,850 (76,200 / 89,000 / 650), employer-led",
    sponsorship: "Italian employer required first: Blue Card employer applies for nulla osta; Decreto Flussi quota is employer-filed — the worker does not apply directly.",
  },
  {
    id: "portugal-work", title: "Portugal Work — D1 employed (minimum wage €920/month in 2026; €970 from 1 Jan 2027 approved) / D3 highly qualified / EU Blue Card",
    source: "AIMA (aima.gov.pt) and Portuguese Ministry of Foreign Affairs visa portal, checked 30 Dec 2026; minimum wage €970 approved by Council of Ministers 16 Dec 2026 — decree-law publication status to confirm officially",
    countries: ["Portugal"], region: "Europe",
    /* All trades (30 Dec 2026, Denmark pattern): shown for every
       chosen trade, check-if-you-qualify only. */
    trades: ["All trades", "Engineer", "IT", "Doctor", "Technician", "Construction Worker", "Driver", "Cleaner", "Chef"],
    salaryNote: "Minimum wage: €920/month in 2026; €970/month from 1 Jan 2027 was approved by the Council of Ministers on 16 Dec 2026 — honest status label: approved, confirm the published decree-law / official page before relying on €970 as in force. D1 employed work has NO salary multiple beyond the minimum wage — pay must respect Portuguese labour law including the minimum wage (€920/month in 2026; €970/month approved from 1 Jan 2027). D3 highly qualified (employee track): at least 1.5x the national average gross salary OR 3x the IAS; IAS 2026 is €537.13, so 3x IAS = €1,611.39/month in 2026 — the 2027 IAS was not published yet, so €1,611.39 is NOT a 2027 floor. D3 shortage occupations: 1.2x the national average OR 2x the IAS. EU Blue Card has NO IAS alternative: 1.5x the national average, shortage occupations 1.2x; AIMA states €2,157/month, shortage €1,725.60/month, with the caveat that this reference uses 2023 salary data — confirm the current figure officially before signing. These amounts are salary your contract must pay you — they are not an applying fee.",
    how: ["Check if you qualify first: this Portugal route is shown for every trade, but your trade alone does not make you eligible — a real Portuguese employer contract and the salary rule for your route (D1, D3 or Blue Card) decide", "D1 employed work: contract/promise with a Portuguese employer; no salary multiple beyond the minimum wage — €920/month in 2026, €970/month from 1 Jan 2027 approved by the Council of Ministers on 16 Dec 2026 (confirm the published decree-law / official page before relying on €970). Apply for the residence visa at the Portuguese consulate first — official visa portal https://pedidodevistos.mne.gov.pt", "D3 highly qualified (employee track): contract at least 1.5x the national average gross salary OR 3x the IAS (IAS 2026 €537.13, so 3x = €1,611.39/month in 2026; 2027 IAS not published yet, so €1,611.39 is not a 2027 floor); shortage occupations 1.2x the average OR 2x the IAS", "EU Blue Card: NO IAS alternative — 1.5x the national average gross salary, shortage occupations 1.2x. AIMA states €2,157/month and shortage €1,725.60/month based on 2023 salary data (reference caveat) — confirm the current official figure before signing. Official AIMA page https://aima.gov.pt", "After the residence visa, apply to AIMA in Portugal for the residence permit within the visa validity. Check the exact applying fees on the official consulate/AIMA pages and pay only officially — salary amounts are pay to you, never a fee to an agent. Do not travel to work before your visa/permit is granted"],
    scamCheck: "Nobody can sell you a Portuguese job, D1/D3 visa, Blue Card or AIMA permit. Do not mix the routes: D1 has no salary multiple beyond the minimum wage (€920/month in 2026; €970 approved from 1 Jan 2027, decree-law publication to confirm); D3 is 1.5x average or 3x IAS (€1,611.39/month with IAS 2026 €537.13 — not a 2027 floor, 2027 IAS not published yet); the Blue Card has no IAS alternative (1.5x average, shortage 1.2x; AIMA €2,157/month, shortage €1,725.60, 2023 salary data caveat). Anyone asking you to pay a salary amount as a 'fee' is scamming you.",
    url: "https://aima.gov.pt", lastChecked: "30 Dec 2026",
    warning: "DO NOT MIX D1 / D3 / BLUE CARD: D1 employed work has no salary multiple beyond the minimum wage (€920/month in 2026; €970/month from 1 Jan 2027 approved by the Council of Ministers 16 Dec 2026 — confirm published decree-law/official page before relying on it). D3 highly qualified: 1.5x national average OR 3x IAS (IAS 2026 €537.13 = €1,611.39/month; 2027 IAS not published yet, so €1,611.39 is not a 2027 floor); shortage 1.2x average OR 2x IAS. EU Blue Card: no IAS alternative, 1.5x average / shortage 1.2x; AIMA €2,157/month, shortage €1,725.60/month, 2023 salary data reference caveat. Salary thresholds are pay to you, not an applying fee.",
    skillLevel: "D1: employed worker. D3 / EU Blue Card: highly qualified",
    whoCanApply: "Check if you qualify first — this Portugal card is shown for every trade (including Construction Worker, Driver and Cleaner) so you can see the real routes, but it is NOT guaranteed eligible for every trade. D1: worker with a real Portuguese employer contract/promise, pay at least the minimum wage (€920/month in 2026; €970 approved from 1 Jan 2027, decree-law publication to confirm), no salary multiple beyond that. D3 highly qualified employee: 1.5x national average or 3x IAS (€1,611.39/month in 2026; not a 2027 floor), shortage 1.2x or 2x IAS. EU Blue Card: 1.5x average / shortage 1.2x, no IAS alternative (AIMA €2,157/month, shortage €1,725.60, 2023 data caveat).",
    visaRoute: "Residence visa at the Portuguese consulate (D1 employed work, or D3 highly qualified / Blue Card track), then AIMA residence permit in Portugal. D1 minimum wage €920/month (2026) / €970 approved from 1 Jan 2027; D3 1.5x average or 3x IAS; Blue Card 1.5x average, no IAS alternative.",
    costNote: "Exact applying fee not confirmed here — check the official Portuguese consulate page (visa) and AIMA page (residence permit) for your route before paying anything, and pay only officially. The salary amounts (minimum wage €920/month in 2026, €970 approved from 1 Jan 2027; D3 €1,611.39/month in 2026; Blue Card AIMA €2,157/month, shortage €1,725.60) are gross pay your contract must give you — they are not a fee you pay anyone.",
    documents: "Passport, signed contract/promise stating salary, qualification evidence for D3/Blue Card, criminal-record and other documents on the official consulate/AIMA list for your route.",
    deadlineNote: "No single deadline — contract based; residence visa first, then AIMA permit within visa validity. Minimum wage €920/month in 2026, €970/month from 1 Jan 2027 approved 16 Dec 2026 (confirm published decree-law). D3 3x IAS = €1,611.39/month in 2026 only (2027 IAS not published yet). Blue Card AIMA €2,157/month / shortage €1,725.60 uses 2023 salary data — confirm current figure officially.",
    timelineLabel: "D1 minimum wage €920/mo (2026), €970 approved 1 Jan 2027 · D3 1.5x avg or 3x IAS (€1,611.39 in 2026, not 2027 floor) · Blue Card 1.5x avg, no IAS (AIMA €2,157, shortage €1,725.60, 2023 data)",
    sponsorship: "Portuguese employer contract/promise required first for D1, D3 and Blue Card.",
  },
  {
    id: "czechia-work", title: "Czechia Work — Employee Card (minimum wage CZK 24,900/month from 1 Jan 2027) / EU Blue Card CZK 73,823 gross/month (decisions until 30 Apr 2027)",
    source: "Czech Ministry of the Interior Information Portal for Foreigners (ipc.gov.cz) Blue Card and employee card pages, checked 30 Dec 2026",
    countries: ["Czechia"], region: "Europe",
    /* All trades (30 Dec 2026, Denmark pattern): shown for every
       chosen trade, check-if-you-qualify only. */
    trades: ["All trades", "Engineer", "IT", "Doctor", "Technician", "Construction Worker", "Driver", "Cleaner"],
    salaryNote: "Employee Card floor is the minimum wage: CZK 22,400/month in 2026; from 1 Jan 2027 CZK 24,900/month (CZK 148.30/hour), at least 15 hours/week, and the job must be a listed vacancy in the central register. EU Blue Card: CZK 73,823 gross/month (CZK 885,870/year), which is 1.5x the announced average gross annual wage of CZK 590,580 — this figure applies ONLY to decisions from 1 May 2026 to 30 Apr 2027, it changes every May, and the DECISION date counts, not the filing date: a case filed before May but decided from 1 May 2027 falls under the new figure. Blue Card contract at least 6 months at full statutory weekly hours. These amounts are salary your contract must pay you — they are not an applying fee.",
    how: ["Check if you qualify first: this Czechia route is shown for every trade, but your trade alone does not make you eligible — a real Czech employer job that is a listed vacancy and the salary floor for your card decide", "Employee Card: listed vacancy in the central register, at least 15 hours/week, pay at least the minimum wage — CZK 22,400/month in 2026, CZK 24,900/month from 1 Jan 2027 (CZK 148.30/hour). Official employee card page https://mzv.gov.cz/losangeles/en/visa_information/long_term_residence_permit/employee_card.html?force_format=mobile", "EU Blue Card: highly qualified job, contract at least 6 months at full statutory weekly hours, salary at least CZK 73,823 gross/month (CZK 885,870/year = 1.5x announced average CZK 590,580) — ONLY for decisions 1 May 2026 to 30 Apr 2027; the figure changes every May and the decision date counts, not the filing date, so April 2027 expiry matters. Official Blue Card page https://ipc.gov.cz/en/visa-and-residence-permit-types/third-country-nationals/long-term-residence-permits/blue-card/?iqTabs=%7B%220%22%3A2%7D", "Apply in person at a Czech diplomatic mission abroad (consular fee CZK 5,000) or, if already legally in Czechia on a qualifying basis, at a Ministry of the Interior office (fee CZK 2,500) — pay only officially. Do not start work before the card/confirmation is granted"],
    scamCheck: "Nobody can sell you a Czech job, listed vacancy, Employee Card or Blue Card. The Blue Card figure CZK 73,823 gross/month (CZK 885,870/year) expires for decisions after 30 Apr 2027 and changes every May — the decision date counts, not filing — so anyone promising CZK 73,823 as a permanent figure is wrong. Employee Card pay floor is the minimum wage (CZK 22,400/month in 2026; CZK 24,900/month from 1 Jan 2027, CZK 148.30/hour, at least 15 hours/week, listed vacancy). Anyone asking you to pay a salary amount as a 'fee' is scamming you; official fees are CZK 5,000 abroad / CZK 2,500 in Czechia.",
    url: "https://ipc.gov.cz/en/visa-and-residence-permit-types/third-country-nationals/long-term-residence-permits/blue-card/?iqTabs=%7B%220%22%3A2%7D", lastChecked: "30 Dec 2026",
    warning: "BLUE CARD FIGURE EXPIRES IN APRIL: CZK 73,823 gross/month (CZK 885,870/year, 1.5x announced average CZK 590,580) applies only to decisions from 1 May 2026 to 30 Apr 2027, changes every May, and the decision date counts — not the filing date. Contract at least 6 months, full statutory hours. Employee Card: listed vacancy, at least 15 hours/week, pay at least minimum wage CZK 22,400/month in 2026 and CZK 24,900/month from 1 Jan 2027 (CZK 148.30/hour). Salary amounts are pay to you, not an applying fee.",
    skillLevel: "Employee Card: worker in a listed vacancy. EU Blue Card: highly qualified",
    whoCanApply: "Check if you qualify first — this Czechia card is shown for every trade (including Construction Worker, Driver and Cleaner) so you can see the real routes, but it is NOT guaranteed eligible for every trade. Employee Card: worker with a real Czech employer job that is a listed vacancy, at least 15 hours/week, pay at least minimum wage (CZK 22,400/month in 2026; CZK 24,900/month from 1 Jan 2027, CZK 148.30/hour). EU Blue Card: highly qualified worker, contract at least 6 months at full statutory hours, salary at least CZK 73,823 gross/month (CZK 885,870/year) for decisions 1 May 2026–30 Apr 2027 only.",
    visaRoute: "Long-term residence permit: Employee Card (listed vacancy, 15+ hours/week, minimum-wage floor) or EU Blue Card (highly qualified, contract 6+ months full statutory hours, CZK 73,823 gross/month for decisions until 30 Apr 2027).",
    costNote: "Applying fee exact (official ipc.gov.cz, checked 30 Dec 2026): CZK 5,000 consular fee when applying at a Czech diplomatic mission abroad; CZK 2,500 administrative fee when applying inside Czechia. Pay only officially. The salary amounts (minimum wage CZK 22,400/month in 2026, CZK 24,900/month from 1 Jan 2027; Blue Card CZK 73,823 gross/month) are gross pay your contract must give you — they are not a fee you pay anyone.",
    documents: "Passport, application form with listed-vacancy number, contract stating salary and hours (Employee Card: at least 15 hours/week and at least minimum wage; Blue Card: at least 6 months, full statutory hours, at least CZK 73,823 gross/month), qualification evidence for Blue Card, accommodation and criminal-record documents. Exact list on the official ipc.gov.cz page for your card.",
    deadlineNote: "No single deadline — listed-vacancy/contract based. Employee Card minimum wage CZK 22,400/month in 2026, CZK 24,900/month from 1 Jan 2027 (CZK 148.30/hour). Blue Card CZK 73,823 gross/month (CZK 885,870/year) only for decisions 1 May 2026–30 Apr 2027; changes every May, decision date counts not filing — recheck the official page if your decision may fall from 1 May 2027.",
    timelineLabel: "Employee Card: min wage CZK 22,400/mo (2026), CZK 24,900 from 1 Jan 2027, 15+ hrs/week, listed vacancy · Blue Card CZK 73,823 gross/mo, decisions 1 May 2026–30 Apr 2027 only",
    sponsorship: "Czech employer job required first, as a listed vacancy in the central register for your card.",
  },
  {
    id: "greece-work", title: "Greece Work — Metaklisi employer invitation (2026 quota 94,240) / EU Blue Card 1.6x average salary",
    source: "Greek Ministry of Labour and Social Affairs — Work for third country nationals in Greece (ypergasias.gov.gr) and EU Immigration Portal Greece Blue Card page (home-affairs.ec.europa.eu), checked 30 Dec 2026. The portal euro figure is a 2024 figure — no current 2027 euro threshold is shown here",
    countries: ["Greece"], region: "Europe",
    /* All trades (30 Dec 2026, Denmark pattern): the dedicated
       Greece card/Guide shows for every chosen trade so selecting
       Greece never gives a blank/generic-only result — but it is
       check-if-you-qualify, never guaranteed eligible: Metaklisi
       is employer/quota-led and the Blue Card needs high
       qualification at 1.6x the average gross annual salary. */
    trades: ["All trades", "Engineer", "IT", "Doctor", "Nurse", "Technician", "Electrician", "Chef", "Construction Worker", "Driver", "Cleaner", "Agriculture Worker"],
    salaryNote: "Minimum wage €920/month from 1 April 2026, paid in 14 payments = €12,880/year; there is NO change on 1 January 2027 and no invented 2027 minimum — the €920/month rate stays until a new official decision. EU Blue Card: gross salary at least 1.6x the average gross annual salary in Greece, contract at least 6 months, card valid 3 years. The EU Immigration Portal figure €31,918.83 is labelled 2024 — it is NOT a current 2027 figure, so confirm the current threshold officially before signing. Metaklisi (employer invitation) is employer/quota-led: 2026 quota 94,240 in total — 44,240 dependent employment, 48,000 seasonal, 2,000 highly qualified. The 2027 quota is not announced yet — no invented 2027 total. The worker does not apply directly. Salary amounts are pay to you, never an applying fee.",
    how: ["Check if you qualify first: this Greece route is shown for every trade, but your trade alone does not make you eligible — a real Greek employer and the quota/Blue Card rules decide", "Metaklisi (employer invitation): the Greek employer applies for a named worker inside the quota — 2026 quota 94,240 (44,240 dependent, 48,000 seasonal, 2,000 highly qualified); the 2027 quota is not announced yet and the worker does not apply directly. Official page https://ypergasias.gov.gr/en/labour-relations/individual-employment-relations/work-for-third-country-nationals-in-greece", "EU Blue Card (highly qualified): contract at least 6 months, gross salary at least 1.6x the average gross annual salary in Greece, card valid 3 years. The portal figure €31,918.83 is a 2024 figure, not a current 2027 threshold — confirm the current figure officially. Official portal page https://home-affairs.ec.europa.eu/policies/migration-and-asylum/eu-immigration-portal/eu-blue-card/eu-blue-card-greece_en", "Minimum wage floor: €920/month from 1 April 2026 in 14 payments (€12,880/year), no change on 1 January 2027 — a contract below the legal minimum does not meet the rule", "After employer approval, apply for the national visa at the Greek consulate for your residence, then the residence permit in Greece. Check the exact applying fee on the official Greek page/consulate and pay only officially. Do not travel to Greece to work before your visa/permit is granted"],
    scamCheck: "QUOTA / METAKLISI SCAM WARNING: Metaklisi is employer/quota-led and the worker does not apply directly — nobody can sell you a quota place, an invitation approval or a Greek job. The 2026 quota is 94,240 (44,240 dependent, 48,000 seasonal, 2,000 highly qualified) and the 2027 quota is not announced yet, so anyone quoting a 2027 total or selling a 2027 slot is inventing it. Anyone asking you to pay a salary amount as a 'fee' is scamming you.",
    url: "https://ypergasias.gov.gr/en/labour-relations/individual-employment-relations/work-for-third-country-nationals-in-greece", lastChecked: "30 Dec 2026",
    warning: "EMPLOYER-LED QUOTA — WORKER DOES NOT APPLY DIRECTLY: Metaklisi 2026 quota is 94,240 (44,240 dependent employment, 48,000 seasonal, 2,000 highly qualified); the 2027 quota is not announced yet — never pay anyone for a quota place or an invented 2027 total. Minimum wage €920/month from 1 April 2026 in 14 payments (€12,880/year), no change on 1 January 2027. EU Blue Card needs 1.6x the average gross annual salary with a contract of at least 6 months, valid 3 years; the portal figure €31,918.83 is a 2024 figure, not a current 2027 threshold.",
    skillLevel: "Metaklisi quota worker entry (dependent/seasonal) and highly qualified EU Blue Card",
    whoCanApply: "Check if you qualify first — this Greece card is shown for every trade (including Construction Worker, Driver and Cleaner) so you can see the real routes, but it is NOT guaranteed eligible for every trade. Metaklisi: worker named by a real Greek employer inside the quota (2026: 94,240 = 44,240 dependent, 48,000 seasonal, 2,000 highly qualified; 2027 quota not announced yet) — the worker does not apply directly. EU Blue Card: highly qualified worker with a contract of at least 6 months paying at least 1.6x the average gross annual salary in Greece (portal €31,918.83 is a 2024 figure, not current 2027), card valid 3 years. Minimum wage €920/month from 1 April 2026, 14 payments, €12,880/year, no 1 January 2027 change.",
    visaRoute: "Employer-invitation (Metaklisi) admission inside the annual quota, then national visa and residence permit for work; or EU Blue Card for highly qualified employment (1.6x average gross annual salary, contract 6+ months, valid 3 years).",
    costNote: "Exact applying fee not confirmed here — check the official Greek Ministry/consulate page for your route before paying anything, and pay only officially. The salary amounts (minimum wage €920/month in 14 payments; Blue Card 1.6x average, portal €31,918.83 labelled 2024) are gross pay your contract must give you — they are not a fee you pay anyone, and nobody may charge you for a quota place.",
    documents: "Passport, employer invitation/approval or signed contract stating salary and duration, qualification evidence for the Blue Card. Exact list on the official Greek page for your route.",
    deadlineNote: "No single deadline — employer/quota based. 2026 quota 94,240 (44,240 dependent, 48,000 seasonal, 2,000 highly qualified); 2027 quota not announced yet, no invented total. Minimum wage €920/month from 1 April 2026 (14 payments, €12,880/year), no change on 1 January 2027. Blue Card portal figure €31,918.83 is 2024-labelled, not a current 2027 threshold.",
    timelineLabel: "Metaklisi 2026 quota 94,240, employer-led · minimum wage €920/mo, 14 payments, no 1 Jan 2027 change · Blue Card 1.6x average (portal €31,918.83 = 2024 figure)",
    sponsorship: "Greek employer required first — Metaklisi is employer/quota-led and the worker does not apply directly.",
  },
  {
    id: "malta-work", title: "Malta Work — Single Permit (no named salary floor) / Key Employee €45,000 / Specialist €30,000 / EU Blue Card 1.5x average",
    source: "Identità Malta — Working & Residing in Malta (identita.gov.mt, checked 30 Dec 2026) for the Single Permit, Key Employee Initiative, Specialist Employee Initiative and current €600 fee; EU Immigration Portal Malta Blue Card page (home-affairs.ec.europa.eu) for the 2024-based portal figure. Minimum wage legal notice published 24 December 2026. The €800 fee plus €400/year adult contribution is announced only — not law yet",
    countries: ["Malta"], region: "Europe",
    /* All trades (30 Dec 2026, Denmark pattern): the dedicated
       Malta card/Guide shows for every chosen trade so selecting
       Malta never gives a blank/generic-only result — but it is
       check-if-you-qualify, never guaranteed eligible: a real
       Maltese employer applies and labour-market/qualification
       rules decide. */
    trades: ["All trades", "Engineer", "IT", "Doctor", "Nurse", "Technician", "Electrician", "Chef", "Construction Worker", "Driver", "Cleaner"],
    salaryNote: "Single Permit has NO named salary floor — there is no fixed Single Permit salary threshold to quote; the employer offer, labour-market test and the legal minimum wage decide. Minimum wage: €229.44/week in 2026 and €239.85/week from 1 January 2027 (legal notice published 24 December 2026). Key Employee Initiative: annual gross salary at least €45,000/year. Specialist Employee Initiative: annual gross salary at least €30,000/year. EU Blue Card: salary at least 1.5x the average gross annual salary — Identità does not publish a euro amount for it, and the EU portal figure €34,956 is 2024-based (average €23,304), so it is NOT a fixed 2027 figure. Salary amounts are pay to you, never an applying fee.",
    how: ["Check if you qualify first: this Malta route is shown for every trade, but your trade alone does not make you eligible — a real Maltese employer offer and the route rules decide", "Single Permit: no named salary floor; employer applies online and you endorse it, labour-market testing applies, pay at least the minimum wage (€229.44/week in 2026; €239.85/week from 1 January 2027, legal notice 24 December 2026). Official page https://identita.gov.mt/working-residing-in-malta/", "Key Employee Initiative (managerial/highly technical): annual gross salary at least €45,000/year with qualifications/warrant/experience evidence. Specialist Employee Initiative: annual gross salary at least €30,000/year with MQF Level 6+ qualification related to the job, or a lower related qualification plus at least 3 years' directly relevant experience. Official Specialist page https://identita.gov.mt/expatriates-unit-main-page/noneu-nationals/employment-related-permits/highly-qualified-individuals/specialist-employee-initiative/who-is-eligible/", "EU Blue Card: salary at least 1.5x the average gross annual salary; Identità does not publish a euro amount and the portal figure €34,956 is 2024-based — do not treat it as a fixed 2027 figure. Official portal page https://home-affairs.ec.europa.eu/policies/migration-and-asylum/eu-immigration-portal/eu-blue-card/eu-blue-card-malta_en", "Pay the current fee only officially: first-time Single Permit €600 today. The announced €800 fee plus €400/year adult contribution is NOT law yet (Parliament resumes 11 January 2027) — do not pay the announced amounts to anyone before they become law and appear on the official page. Do not start work before your permit/interim receipt is granted"],
    scamCheck: "Nobody can sell you a Maltese job, Single Permit, Key Employee or Specialist place. The Single Permit has no named salary floor, so anyone quoting a fixed Single Permit salary threshold as an official rule is inventing it; the Blue Card portal figure €34,956 is 2024-based, not a fixed 2027 figure. The announced €800 fee plus €400/year adult contribution is not law yet (Parliament resumes 11 January 2027) — current first-time fee is €600, paid only officially.",
    url: "https://identita.gov.mt/working-residing-in-malta/", lastChecked: "30 Dec 2026",
    warning: "NO NAMED SINGLE PERMIT SALARY FLOOR: do not trust a fixed Single Permit salary threshold quoted as official. Minimum wage €229.44/week in 2026, €239.85/week from 1 January 2027 (legal notice 24 December 2026). Key Employee €45,000/year, Specialist €30,000/year. Blue Card is 1.5x the average gross annual salary — Identità publishes no euro amount and the portal €34,956 is 2024-based, not a fixed 2027 figure. Fee today €600; announced €800 plus €400/year adult contribution is NOT law yet (Parliament resumes 11 January 2027).",
    skillLevel: "Single Permit (employer-led) and highly qualified Key Employee / Specialist / EU Blue Card routes",
    whoCanApply: "Check if you qualify first — this Malta card is shown for every trade (including Construction Worker, Driver and Cleaner) so you can see the real routes, but it is NOT guaranteed eligible for every trade. Single Permit: worker with a confirmed Maltese employer offer (no named salary floor; minimum wage €229.44/week in 2026, €239.85/week from 1 January 2027). Key Employee: managerial/highly technical role at €45,000/year or more. Specialist: €30,000/year or more with MQF Level 6+ related qualification or lower related qualification plus 3 years' relevant experience. EU Blue Card: highly qualified, salary at least 1.5x the average gross annual salary (no Identità euro amount; portal €34,956 is 2024-based).",
    visaRoute: "Single Permit (combined work + residence, employer applies online), with Key Employee Initiative / Specialist Employee Initiative fast tracks and the EU Blue Card for highly qualified work.",
    costNote: "Current fee exact (Identità, checked 30 Dec 2026): first-time Single Permit €600, renewal €150/year, change of employer €600 — pay only officially. ANNOUNCED, NOT LAW YET: €800 fee plus €400/year adult contribution; Parliament resumes 11 January 2027, so do not pay the announced amounts before they become law and appear officially. Salary amounts (minimum wage €239.85/week from 1 January 2027; Key Employee €45,000/year; Specialist €30,000/year; Blue Card 1.5x average) are gross pay your contract must give you — not a fee.",
    documents: "Passport, confirmed Maltese employer offer/contract stating gross salary, qualification/experience evidence for Key Employee / Specialist / Blue Card. Exact list on the official Identità page for your route.",
    deadlineNote: "No single deadline — employer-led; Identità decision may take up to 4 months for a Single Permit. Minimum wage €239.85/week from 1 January 2027 (legal notice 24 December 2026). Announced €800 fee plus €400/year adult contribution is not law yet — Parliament resumes 11 January 2027; current fee €600.",
    timelineLabel: "Single Permit: no named salary floor · minimum wage €239.85/week from 1 Jan 2027 · Key €45,000 / Specialist €30,000 · fee €600 today, €800 + €400 announced not law",
    sponsorship: "Maltese employer offer required first — the employer initiates and submits the online application.",
  },
  {
    id: "hungary-work", title: "Hungary Work — EU Blue Card HUF 1,091,244/month from 1 Jan 2027; ordinary employment permit only Armenia / Georgia / Philippines",
    source: "National Directorate-General for Aliens Policing (OIF, oif.gov.hu) residence permit for the purpose of employment and procedural fees pages, checked 30 Dec 2026; 2027 Blue Card salary figures and 2027 minimum wages as stated in this system. Hungary Study (Stipendium Hungaricum) is a separate route and is unchanged",
    countries: ["Hungary"], region: "Europe",
    /* All trades (30 Dec 2026, Denmark pattern): the dedicated
       Hungary card/Guide shows for every chosen trade so selecting
       Hungary never gives a blank/generic-only result — but it is
       check-if-you-qualify, never guaranteed eligible, and the
       ordinary employment route is NOT open to Pakistan. */
    trades: ["All trades", "Engineer", "IT", "Doctor", "Nurse", "Technician", "Electrician", "Chef", "Construction Worker", "Driver", "Cleaner"],
    salaryNote: "EU Blue Card from 1 January 2027: gross salary at least HUF 1,091,244/month, or HUF 872,995/month for listed health occupations; contract at least 6 months. The 2027 figures also apply to cards valid in 2027 and to applications filed in 2026 but decided in 2027. The 2026 figures (HUF 1,001,048/month; listed health HUF 800,838/month) are OLD — do not plan a 2027 case on them. Minimum wage HUF 347,000/month and guaranteed wage minimum HUF 396,000/month from 1 January 2027 are general pay floors, far below the Blue Card threshold. Guest-worker route closed to new applicants from 6 June 2026; the ordinary residence permit for employment is only for citizens of Armenia, Georgia and the Philippines — Pakistan is NOT eligible. 2027 quota 10,000 including extensions. Salary amounts are pay to you, never an applying fee.",
    how: ["Check if you qualify first: this Hungary route is shown for every trade, but your trade alone does not make you eligible — and the ordinary employment route is only for citizens of Armenia, Georgia and the Philippines, so it is not open to Pakistan", "EU Blue Card (highly qualified): contract at least 6 months, gross salary at least HUF 1,091,244/month from 1 January 2027 (listed health occupations HUF 872,995/month); 2027 figures apply to cards valid in 2027 and to 2026-filed cases decided in 2027; 2026 figures HUF 1,001,048 / HUF 800,838 are old", "Ordinary residence permit for employment: only citizens of Armenia, Georgia and the Philippines. Official OIF page https://oif.gov.hu/en/residence-permit-for-the-purpose-of-employment — guest-worker route closed to new applicants from 6 June 2026, and the 2027 quota is 10,000 including extensions", "General pay floors from 1 January 2027: minimum wage HUF 347,000/month, guaranteed wage minimum HUF 396,000/month — these do not make an ordinary route open to Pakistan and are far below the Blue Card threshold", "Apply through the official Hungarian route for your case and pay only the official fee: residence permit + entry visa EUR 110 at a diplomatic mission/consular post; EU Blue Card in Hungary HUF 39,000 in person or HUF 26,000 via Enter Hungary. Official fees page https://oif.gov.hu/en/eljarasi-dijak — do not travel to Hungary to work before your permit is granted"],
    scamCheck: "AGENT SCAM WARNING: the ordinary Hungary employment route is only for citizens of Armenia, Georgia and the Philippines and the guest-worker route closed to new applicants from 6 June 2026 — any agent who asks a Pakistani citizen for money in the name of the ordinary/guest-worker route is cheating you, because Pakistan is not eligible and no agent can put you on that route. The 2027 quota is 10,000 including extensions; nobody can sell you a quota place. The EU Blue Card (HUF 1,091,244/month from 1 January 2027) is a separate highly qualified route — its salary is pay to you, not a fee.",
    url: "https://oif.gov.hu/en/residence-permit-for-the-purpose-of-employment", lastChecked: "30 Dec 2026",
    warning: "PAKISTAN IS NOT ELIGIBLE for Hungary's ordinary employment route: the residence permit for the purpose of employment is only for citizens of Armenia, Georgia and the Philippines, and the guest-worker route closed to new applicants from 6 June 2026. Do not pay any agent for that route — it is not open to Pakistanis. The separate EU Blue Card route needs high qualification, a contract of at least 6 months and gross salary of at least HUF 1,091,244/month from 1 January 2027 (listed health HUF 872,995/month; 2026 figures HUF 1,001,048 / HUF 800,838 are old). 2027 quota 10,000 including extensions.",
    skillLevel: "EU Blue Card highly qualified route; ordinary employment route restricted by citizenship",
    whoCanApply: "Check if you qualify first — this Hungary card is shown for every trade (including Construction Worker, Driver and Cleaner) so you can see the real rules, but it is NOT guaranteed eligible for every trade and the ordinary route is not open to Pakistan. EU Blue Card: highly qualified worker, contract at least 6 months, gross salary at least HUF 1,091,244/month from 1 January 2027 (listed health occupations HUF 872,995/month), applying also to cards valid in 2027 and 2026-filed cases decided in 2027. Ordinary residence permit for employment: citizens of Armenia, Georgia and the Philippines only — Pakistan is not eligible; guest-worker route closed to new applicants from 6 June 2026. Minimum wage HUF 347,000/month, guaranteed HUF 396,000/month from 1 January 2027.",
    visaRoute: "EU Blue Card for highly qualified employment; ordinary residence permit for the purpose of employment only for citizens of Armenia, Georgia and the Philippines (guest-worker route closed to new applicants from 6 June 2026; 2027 quota 10,000 including extensions).",
    costNote: "Applying fee exact (official OIF fees page, checked 30 Dec 2026): residence permit + entry visa EUR 110 at a diplomatic mission/consular post; EU Blue Card application in Hungary HUF 39,000 in person or HUF 26,000 via Enter Hungary — pay only officially. Salary amounts (Blue Card HUF 1,091,244/month from 1 January 2027, listed health HUF 872,995/month; minimum wage HUF 347,000/month, guaranteed HUF 396,000/month) are gross pay your contract must give you — they are not a fee you pay anyone.",
    documents: "Passport, preliminary agreement/contract of at least 6 months stating gross salary for the Blue Card, qualification evidence. Exact list on the official OIF page for your route.",
    deadlineNote: "No single deadline — employer/contract based. Blue Card 2027 salary figures (HUF 1,091,244/month; listed health HUF 872,995/month) apply from 1 January 2027, including cards valid in 2027 and 2026-filed cases decided in 2027; 2026 figures are old. Guest-worker route closed to new applicants from 6 June 2026; ordinary route only Armenia/Georgia/Philippines; 2027 quota 10,000 including extensions.",
    timelineLabel: "Blue Card HUF 1,091,244/mo from 1 Jan 2027 (health HUF 872,995) · ordinary route only Armenia/Georgia/Philippines — Pakistan not eligible · quota 10,000 incl. extensions",
    sponsorship: "Hungarian employer contract required first; ordinary route additionally restricted to citizens of Armenia, Georgia and the Philippines.",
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
    id: "romania-work-visa", title: "Romania Work — WorkinRomania D/AM1 highly qualified / D/AM2 shortage-list (372 occupations), 2026 quota 90,000",
    source: "WorkinRomania.gov.ro official visas & residence and employers pages, checked 31 Dec 2026. The separate work permit (aviz de muncă) ended on 27 April 2026 under Ordinance 32/2026. The 2027 D/AM2 quota figure 80,000 is a draft only — not adopted, not settled. The 2027 average-wage figure RON 9,649 is not shown as in force without published-law confirmation",
    countries: ["Romania"], region: "Europe",
    /* All trades (31 Dec 2026, Denmark pattern): dedicated
       Romania card/Guide for every trade, check-if-you-qualify,
       never guaranteed: D/AM2 needs a shortage-list occupation
       inside the quota and the employer/agency files. */
    trades: ["All trades", "Engineer", "IT", "Doctor", "Nurse", "Technician", "Electrician", "Chef", "Construction Worker", "Driver", "Cleaner", "Agriculture Worker"],
    salaryNote: "Minimum wage RON 4,325/month from 1 July 2026, and the same RON 4,325/month on 1 January 2027 — no invented rise. D/AM1 / EU Blue Card salary floor is the average gross wage: RON 9,192/month for 2026. A 2027 figure of RON 9,649/month is NOT shown as in force here without published-law confirmation — confirm the current floor officially before signing. D/AM2 (permanent/seasonal) is only for occupations on the shortage list of 372 occupations, inside the annual quota: 90,000 in 2026. The 2027 quota figure 80,000 is only a draft, not adopted — never treat it as settled. Salary amounts are pay to you, never an applying fee.",
    how: ["Check if you qualify first: this Romania route is shown for every trade, but your trade alone does not make you eligible — a real Romanian employer, the shortage list and the quota decide. The old separate work permit (aviz de muncă) ended on 27 April 2026 under Ordinance 32/2026; there is no aviz to buy or apply for", "D/AM1 (highly qualified): vacant job requiring highly qualified workers for at least 6 months; salary floor is the average gross wage — RON 9,192/month for 2026; a 2027 figure RON 9,649/month is not in force here without published-law confirmation. Official page https://workinromania.gov.ro/workinro/default/vize-si-sedere?lang=en", "D/AM2 (permanent/seasonal): only if your occupation is on the shortage list of 372 occupations and a quota place remains — 2026 quota 90,000; the 2027 figure 80,000 is a draft only, not adopted or settled. Minimum wage RON 4,325/month from 1 July 2026, same on 1 January 2027, no invented rise. Official employers page https://workinromania.gov.ro/workinro/default/angajatori?lang=en", "Employer/agency files, worker does not file directly: the employer (D/AM1) or an authorised placement agency / authorised employer (D/AM2) submits the single application on WorkinRomania.gov.ro after a firm job offer; only then do you apply for the D/AM visa at the Romanian consulate, then the residence permit after entry", "Check the exact applying fee on the official WorkinRomania/consulate page and pay only officially. Do not travel to Romania to work before your visa/permit is granted"],
    scamCheck: "QUOTA-SLOT SCAM WARNING: the employer or authorised agency files on WorkinRomania.gov.ro — the worker does not file directly, and nobody can sell you a quota slot, an aviz de muncă (abolished 27 April 2026, Ordinance 32/2026) or a guaranteed D/AM2 place. The 2026 D/AM2 quota is 90,000 and the 2027 figure 80,000 is only a draft, not adopted — anyone selling a settled 2027 slot is inventing it. Anyone asking you to pay a salary amount as a 'fee' is scamming you.",
    url: "https://workinromania.gov.ro/workinro/default/vize-si-sedere?lang=en", lastChecked: "31 Dec 2026",
    warning: "EMPLOYER/AGENCY FILES — WORKER DOES NOT FILE DIRECTLY: aviz de muncă ended 27 April 2026 (Ordinance 32/2026); use WorkinRomania.gov.ro only. D/AM1 highly qualified (6+ months, average-gross-wage floor RON 9,192/month in 2026; RON 9,649 for 2027 not in force without published-law confirmation). D/AM2 permanent/seasonal only for the 372-occupation shortage list inside the quota (2026: 90,000; 2027: 80,000 draft only, not adopted). Minimum wage RON 4,325/month from 1 July 2026, same 1 January 2027.",
    skillLevel: "D/AM1 highly qualified and D/AM2 permanent/seasonal shortage-list worker entry",
    whoCanApply: "Check if you qualify first — this Romania card is shown for every trade (including Construction Worker, Driver and Cleaner) so you can see the real routes, but it is NOT guaranteed eligible for every trade. D/AM1: highly qualified worker, job at least 6 months, salary at least the average gross wage (RON 9,192/month in 2026; 2027 RON 9,649 not confirmed in force). D/AM2: permanent/seasonal worker whose occupation is on the 372-occupation shortage list, inside the quota (2026: 90,000; 2027 80,000 draft only), minimum wage RON 4,325/month from 1 July 2026 and unchanged on 1 January 2027. The employer/agency files; the worker does not file directly.",
    visaRoute: "Single application on WorkinRomania.gov.ro by the employer/authorised agency, then D/AM1 or D/AM2 long-stay work visa at the consulate and residence permit after entry. No separate aviz de muncă since 27 April 2026 (Ordinance 32/2026).",
    costNote: "Exact applying fee not confirmed here — check the official WorkinRomania/consulate page for your route before paying anything, and pay only officially. Salary amounts (minimum wage RON 4,325/month; D/AM1 average-gross floor RON 9,192/month in 2026) are gross pay your contract must give you — not a fee, and nobody may charge you for a quota slot.",
    documents: "Passport, firm job offer and signed contract stating salary and duration, qualification evidence for D/AM1 / shortage occupation for D/AM2. Exact list on the official WorkinRomania page for your route.",
    deadlineNote: "No single deadline — employer/quota based. D/AM2 2026 quota 90,000; 2027 quota 80,000 is a draft only, not adopted or settled. Shortage list: 372 occupations. Minimum wage RON 4,325/month from 1 July 2026, same on 1 January 2027. D/AM1 floor RON 9,192/month in 2026; RON 9,649 for 2027 not shown in force without published-law confirmation.",
    timelineLabel: "aviz de muncă ended 27 Apr 2026 · D/AM2 shortage list 372, 2026 quota 90,000 (2027 80,000 draft only) · minimum wage RON 4,325/mo · D/AM1 floor RON 9,192/mo (2026)",
    sponsorship: "Romanian employer / authorised placement agency filing required — the worker does not file directly.",
  },
  {
    id: "croatia-work-permit", title: "Croatia Work — stay and work permit (HZZ labour-market test) / EU Blue Card €3,024/month (2026 reference)",
    source: "Croatian Ministry of the Interior (mup.gov.hr) work of third-country nationals and highly-qualified stay-and-work pages, checked 31 Dec 2026. Blue Card euro figures are the dated 2026 reference (1.5x the previous year's average) — no invented 2027 figure",
    countries: ["Croatia"], region: "Europe",
    /* All trades (31 Dec 2026, Denmark pattern): dedicated
       Croatia card/Guide for every trade, check-if-you-qualify,
       never guaranteed: ordinary permit usually needs the HZZ
       labour-market test; Blue Card needs high qualification. */
    trades: ["All trades", "Engineer", "IT", "Doctor", "Nurse", "Technician", "Electrician", "Chef", "Construction Worker", "Driver", "Cleaner", "Agriculture Worker"],
    salaryNote: "Minimum wage rises from €1,050/month to €1,130/month on 1 January 2027. Night, Sunday and overtime supplements do NOT count toward the minimum wage, and a sector collective agreement can set a higher floor for your sector — the higher floor wins. Ordinary stay and work permit usually needs the HZZ (Croatian Employment Service) labour-market test. EU Blue Card: no labour-market test, contract at least 6 months, gross salary at least 1.5x the previous year's average gross salary — €3,024/month as the dated 2026 reference, or €2,419.20/month if your qualification was obtained within the last 3 years. No invented 2027 Blue Card figure — recheck the new average officially. Salary amounts are pay to you, never an applying fee.",
    how: ["Check if you qualify first: this Croatia route is shown for every trade, but your trade alone does not make you eligible — a real Croatian employer and the permit rules decide. You may work only in the job and for the employer named in your permit", "Ordinary stay and work permit: the employer usually must request the HZZ labour-market test and Employment Service opinion first. Pay at least the minimum wage — €1,050/month in 2026, €1,130/month from 1 January 2027; night/Sunday/overtime supplements do not count toward it, and a sector agreement may set a higher floor. Official page https://mup.gov.hr/aliens-281621/stay-and-work/281663", "EU Blue Card (highly qualified): no labour-market test, contract at least 6 months, gross salary at least 1.5x the previous year's average — €3,024/month (dated 2026 reference), or €2,419.20/month if your qualification is within the last 3 years; no invented 2027 figure. Official page https://mup.gov.hr/aliens-281621/stay-and-work-of-high-qualified-third-country-nationals/281692", "Apply through the official Croatian route for your case (diplomatic mission/consular post or police administration as instructed) with passport, contract stating gross salary and duration, and qualification evidence for the Blue Card", "Pay only the official fee: €74.32 for the granted stay and work permit, plus €31.85 for the biometric residence permit (€59.73 accelerated) and €9.29 issuance fee — pay only officially. Do not start work before your permit is granted"],
    scamCheck: "Nobody can sell you a Croatian job, stay and work permit or EU Blue Card. The ordinary permit usually needs the HZZ labour-market test — anyone promising to skip every test for an ordinary job, quoting an invented 2027 Blue Card figure instead of the dated 2026 reference €3,024/month (€2,419.20 recent qualification), or asking you to pay a salary amount as a 'fee' is scamming you. Working for a different employer/job than your permit names is illegal.",
    url: "https://mup.gov.hr/aliens-281621/stay-and-work/281663", lastChecked: "31 Dec 2026",
    warning: "HZZ TEST USUALLY REQUIRED for the ordinary permit; EU Blue Card has no labour-market test but needs high qualification, a contract of at least 6 months and gross salary of at least 1.5x the previous year's average (€3,024/month dated 2026 reference; €2,419.20/month if qualification within 3 years — no invented 2027 figure). Minimum wage €1,050/month rising to €1,130/month on 1 January 2027; night/Sunday/overtime supplements do not count toward it and a sector agreement can set a higher floor.",
    skillLevel: "Ordinary stay and work permit (HZZ-tested) and highly qualified EU Blue Card",
    whoCanApply: "Check if you qualify first — this Croatia card is shown for every trade (including Construction Worker, Driver and Cleaner) so you can see the real routes, but it is NOT guaranteed eligible for every trade. Ordinary permit: worker hired by a Croatian employer, usually after the HZZ labour-market test, paid at least the minimum wage (€1,130/month from 1 January 2027, supplements excluded, sector agreement may be higher). EU Blue Card: highly qualified worker, contract at least 6 months, gross salary at least €3,024/month (2026 reference) or €2,419.20/month with a qualification from the last 3 years, no labour-market test.",
    visaRoute: "Stay and work permit for the named job/employer (usually HZZ labour-market test + Employment Service opinion), or EU Blue Card stay and work permit for highly qualified employment (no test, contract 6+ months).",
    costNote: "Applying fee exact (official mup.gov.hr, checked 31 Dec 2026): €74.32 for the granted stay and work permit, plus €31.85 for the biometric residence permit (€59.73 accelerated procedure) and an additional €9.29 issuance fee — pay only officially. Salary amounts (minimum wage €1,130/month from 1 January 2027; Blue Card €3,024/month 2026 reference, €2,419.20 recent qualification) are gross pay your contract must give you — not a fee.",
    documents: "Passport, employment contract stating gross salary and duration, qualification evidence for the Blue Card, accommodation/health evidence where required. Exact list on the official mup.gov.hr page for your route.",
    deadlineNote: "No single deadline — employer/HZZ-test based. Minimum wage €1,050/month to €1,130/month on 1 January 2027 (night/Sunday/overtime excluded; sector agreement may set higher). Blue Card €3,024/month and €2,419.20/month are dated 2026 references (1.5x previous year's average) — no invented 2027 figure, recheck officially.",
    timelineLabel: "Minimum wage €1,130/mo from 1 Jan 2027 · ordinary permit usually HZZ test · Blue Card €3,024/mo (2026 ref., €2,419.20 recent qualification), no test",
    sponsorship: "Croatian employer required first; ordinary route usually needs the HZZ labour-market test.",
  },
  {
    id: "lithuania-work", title: "Lithuania Work — temporary residence for work (2027 quota 25,500) / EU Blue Card €3,617.10/month outside quota",
    source: "EU Immigration Portal Lithuania Blue Card page (home-affairs.ec.europa.eu, checked 31 Dec 2026) for the Blue Card formula/contract, with the May 2026 average-wage figures stated in this system. Average-based figures change in spring 2027 — they are not fixed 2027 figures. Exact applying fee is not confirmed here — check the official Migration Department/MIGRIS page",
    countries: ["Lithuania"], region: "Europe",
    /* All trades (31 Dec 2026, Denmark pattern): dedicated
       Lithuania card/Guide for every trade, check-if-you-qualify,
       never guaranteed: quota, qualification/experience/pay
       tests and the Blue Card salary decide. */
    trades: ["All trades", "Engineer", "IT", "Doctor", "Nurse", "Technician", "Electrician", "Chef", "Construction Worker", "Driver", "Cleaner", "Agriculture Worker"],
    salaryNote: "Minimum wage €1,245/month (€7.61/hour) from 1 January 2027 — but the minimum wage alone does NOT satisfy the immigration tests. Ordinary work route inside the quota (25,500 places in 2027; the 2026 quota was exhausted in September 2026): you need a matching qualification, OR at least 1 year of relevant experience in the last 3 years, OR pay of at least €2,411.40/month. After the quota is exhausted, pay must be at least €2,893.68/month, or 1x the average (€2,411.40/month) for a listed shortage occupation. EU Blue Card is outside the quota: contract at least 6 months, gross salary at least €3,617.10/month, or €2,893.68/month for a listed shortage occupation. These average-based figures come from May 2026 and will change in spring 2027 — do not treat them as fixed 2027 figures. Salary amounts are pay to you, never an applying fee.",
    how: ["Check if you qualify first: this Lithuania route is shown for every trade, but your trade alone does not make you eligible — a real Lithuanian employer, the quota and the qualification/experience/pay tests decide. Minimum wage €1,245/month (€7.61/hour) from 1 January 2027 alone does not pass the immigration tests", "Ordinary temporary residence for work: 2027 quota 25,500 places (2026 quota exhausted in September 2026). Inside the quota you need one of: matching qualification, or 1 year of relevant experience in the last 3 years, or pay of at least €2,411.40/month. After quota exhaustion: pay at least €2,893.68/month, or 1x average €2,411.40/month for a listed shortage occupation", "EU Blue Card (highly qualified, outside the quota): contract at least 6 months, gross salary at least €3,617.10/month, or €2,893.68/month for a listed shortage occupation. Official portal page https://home-affairs.ec.europa.eu/policies/migration-and-asylum/eu-immigration-portal/eu-blue-card/eu-blue-card-lithuania_en", "Average-figure caveat: €2,411.40 / €2,893.68 / €3,617.10 are May 2026 average-based figures and change in spring 2027 — they are not fixed 2027 figures, so confirm the current average officially before signing", "Apply through the official Lithuanian Migration Department/MIGRIS route for your case with passport, contract stating gross salary and duration, and qualification/experience evidence. Check the exact applying fee on the official page and pay only officially. Do not travel to Lithuania to work before your permit is granted"],
    scamCheck: "QUOTA SCAM WARNING: nobody can sell you a Lithuania quota place, a work permit or an EU Blue Card. The 2026 quota was exhausted in September 2026 and the 2027 quota is 25,500 — anyone selling a guaranteed slot, claiming the €1,245/month minimum wage alone passes the immigration tests, or quoting the May 2026 average figures (€2,411.40 / €2,893.68 / €3,617.10) as fixed 2027 figures is misleading you. Anyone asking you to pay a salary amount as a 'fee' is scamming you.",
    url: "https://home-affairs.ec.europa.eu/policies/migration-and-asylum/eu-immigration-portal/eu-blue-card/eu-blue-card-lithuania_en", lastChecked: "31 Dec 2026",
    warning: "QUOTA + TESTS DECIDE: 2027 quota 25,500 (2026 exhausted September 2026). Ordinary route needs matching qualification OR 1 year experience in the last 3 years OR pay €2,411.40/month; after quota exhaustion €2,893.68/month (listed shortage 1x average €2,411.40/month). EU Blue Card outside quota: contract 6+ months, €3,617.10/month (shortage €2,893.68/month). Minimum wage €1,245/month (€7.61/hour) from 1 January 2027 alone does not satisfy the tests. Average figures are May 2026 and change spring 2027 — not fixed 2027 figures.",
    skillLevel: "Ordinary temporary residence for work (quota) and highly qualified EU Blue Card (outside quota)",
    whoCanApply: "Check if you qualify first — this Lithuania card is shown for every trade (including Construction Worker, Driver and Cleaner) so you can see the real routes, but it is NOT guaranteed eligible for every trade. Ordinary: worker with a Lithuanian employer inside the 2027 quota of 25,500 who has a matching qualification, or 1 year of relevant experience in the last 3 years, or pay of at least €2,411.40/month (after quota exhaustion €2,893.68/month; listed shortage 1x average). EU Blue Card: highly qualified worker outside the quota, contract at least 6 months, gross salary at least €3,617.10/month (listed shortage €2,893.68/month). Minimum wage €1,245/month from 1 January 2027 alone is not enough.",
    visaRoute: "Temporary residence permit for work inside the annual quota (2027: 25,500), or EU Blue Card temporary residence for highly qualified work outside the quota (contract 6+ months).",
    costNote: "EU Blue Card fee exact (EU Immigration Portal Lithuania page, checked 31 Dec 2026): €160 initial/renewal/replacement, €320 express — pay only officially. Ordinary-route fee not confirmed here — check the official Lithuanian Migration Department/MIGRIS page before paying. Salary amounts (minimum wage €1,245/month; ordinary pay test €2,411.40/month, post-quota €2,893.68/month; Blue Card €3,617.10/month, shortage €2,893.68/month — May 2026 average figures, changing spring 2027) are gross pay your contract must give you — not a fee, and nobody may charge you for a quota place.",
    documents: "Passport, employer contract/offer stating gross salary and duration, matching qualification or experience evidence. Exact list on the official Migration Department/MIGRIS page for your route.",
    deadlineNote: "No single deadline — quota based. 2027 quota 25,500; 2026 quota exhausted in September 2026. Minimum wage €1,245/month (€7.61/hour) from 1 January 2027, alone insufficient for the tests. Average-based figures (€2,411.40 / €2,893.68 / €3,617.10) are May 2026 and change in spring 2027 — not fixed 2027 figures.",
    timelineLabel: "2027 quota 25,500 (2026 exhausted Sep 2026) · minimum wage €1,245/mo alone insufficient · Blue Card €3,617.10/mo outside quota (May 2026 figures)",
    sponsorship: "Lithuanian employer required first; ordinary route counts against the annual quota, Blue Card is outside it.",
  },
  {
    id: "bulgaria-work", title: "Bulgaria Work — Single Permit (labour-market test, 20%/35% headcount quota) / EU Blue Card 1.5x average wage",
    source: "EU Immigration Portal Bulgaria employed-worker and EU Blue Card pages, checked 31 Dec 2026. Blue Card salary is a formula (at least 1.5x the national average gross wage), not a fixed permanent euro amount — the nearby estimate is dated December 2026 and is not a fixed 2027 figure",
    countries: ["Bulgaria"], region: "Europe",
    /* All trades (31 Dec 2026, Denmark pattern): dedicated
       Bulgaria card/Guide for every trade, check-if-you-qualify,
       never guaranteed: Single Permit is employer-led with a
       labour-market test and headcount quota; Blue Card is
       outside the quota but needs high qualification. */
    trades: ["All trades", "Engineer", "IT", "Doctor", "Nurse", "Technician", "Electrician", "Chef", "Construction Worker", "Driver", "Cleaner", "Agriculture Worker"],
    salaryNote: "Minimum wage rises from \u20ac620.20/month to \u20ac660/month on 1 January 2027. Single Permit (ordinary employment): employer-led, labour-market test, and a headcount quota — third-country nationals employed by the employer over the previous 12 months may not exceed 20% of its average headcount, or 35% for small and medium-sized enterprises (SMEs); permit up to 3 years. EU Blue Card is outside that quota: contract at least 6 months, gross salary at least 1.5x the national average gross wage. That is a formula, not a fixed permanent euro amount — a nearby indicative estimate is about \u20ac2,120/month in December 2026, with that dated caveat; it is NOT a fixed 2027 figure, so the employer must calculate it from the latest average-wage data when the contract is signed. Salary amounts are pay to you, never an applying fee.",
    how: ["Check if you qualify first: this Bulgaria route is shown for every trade, but your trade alone does not make you eligible — a real Bulgarian employer, the labour-market test and the headcount quota decide. Minimum wage \u20ac620.20/month rising to \u20ac660/month on 1 January 2027", "Single Permit (ordinary): the employer applies first and must pass the labour-market test. Headcount quota: third-country staff employed over the previous 12 months may not exceed 20% of the employer's average headcount, or 35% for an SME. Permit up to 3 years. Official page https://home-affairs.ec.europa.eu/policies/migration-and-asylum/eu-immigration-portal/employed-worker-bulgaria_en", "EU Blue Card (highly qualified, outside the quota): contract at least 6 months, gross salary at least 1.5x the national average gross wage — a formula, not a fixed permanent euro amount. Nearby indicative estimate about \u20ac2,120/month in December 2026 only, not a fixed 2027 figure; confirm the calculation officially at signing. Official page https://home-affairs.ec.europa.eu/policies/migration-and-asylum/eu-immigration-portal/eu-blue-card/eu-blue-card-bulgaria_en", "After employer approval, apply for the type D visa at the Bulgarian consulate for your residence, then the permit/card after entry, with passport and signed contract stating gross salary and duration", "EU Blue Card fee exact (EU Immigration Portal, checked 31 Dec 2026): \u20ac55, express issuance \u20ac45 (10 working days) or \u20ac112 (3 working days) — pay only officially. Single Permit fee: check the official Bulgarian page before paying. Do not travel to Bulgaria to work before your visa/permit is granted"],
    scamCheck: "QUOTA SCAM WARNING: nobody can sell you a Bulgaria headcount-quota place, a Single Permit or an EU Blue Card. The Single Permit quota is 20% of average headcount (35% for SMEs) with a labour-market test — anyone promising to skip the test/quota for an ordinary job, quoting the December 2026 Blue Card estimate of about \u20ac2,120/month as a fixed 2027 figure, or asking you to pay a salary amount as a 'fee' is scamming you.",
    url: "https://home-affairs.ec.europa.eu/policies/migration-and-asylum/eu-immigration-portal/employed-worker-bulgaria_en", lastChecked: "31 Dec 2026",
    warning: "EMPLOYER-LED + QUOTA: Single Permit needs the labour-market test and the headcount quota (20% of average headcount, 35% for SMEs), up to 3 years. EU Blue Card is outside the quota: contract 6+ months, salary at least 1.5x the national average gross wage — a formula, not a fixed euro amount (nearby estimate about \u20ac2,120/month, December 2026, not fixed 2027). Minimum wage \u20ac620.20/month to \u20ac660/month on 1 January 2027.",
    skillLevel: "Single Permit ordinary employment (labour-market test + headcount quota) and highly qualified EU Blue Card (outside quota)",
    whoCanApply: "Check if you qualify first — this Bulgaria card is shown for every trade (including Construction Worker, Driver and Cleaner) so you can see the real routes, but it is NOT guaranteed eligible for every trade. Single Permit: worker hired by a Bulgarian employer who passes the labour-market test inside the 20% headcount quota (35% SME), permit up to 3 years, paid at least the minimum wage (\u20ac660/month from 1 January 2027). EU Blue Card: highly qualified worker outside the quota, contract at least 6 months, gross salary at least 1.5x the national average gross wage (formula; about \u20ac2,120/month indicative December 2026 estimate, not fixed 2027).",
    visaRoute: "Employer-led Single Permit for residence and work (labour-market test + 20%/35% headcount quota, up to 3 years), or EU Blue Card for highly qualified employment outside the quota (contract 6+ months, 1.5x average wage).",
    costNote: "EU Blue Card fee exact (EU Immigration Portal Bulgaria page, checked 31 Dec 2026): \u20ac55 initial/renewal/replacement, express issuance \u20ac45 (10 working days) or \u20ac112 (3 working days) — pay only officially. Single Permit exact fee not confirmed here — check the official Bulgarian page before paying. Salary amounts (minimum wage \u20ac660/month from 1 January 2027; Blue Card 1.5x average, about \u20ac2,120/month December 2026 estimate) are gross pay your contract must give you — not a fee, and nobody may charge you for a quota place.",
    documents: "Passport, employer contract/offer stating gross salary and duration, qualification evidence for the Blue Card, accommodation/health evidence where required. Exact list on the official Bulgarian page for your route.",
    deadlineNote: "No single deadline — employer/labour-market-test/quota based. Minimum wage \u20ac620.20/month to \u20ac660/month on 1 January 2027. Single Permit quota 20% of average headcount (35% SME), up to 3 years. Blue Card 1.5x average wage is a formula; about \u20ac2,120/month is a dated December 2026 estimate, not a fixed 2027 figure.",
    timelineLabel: "Minimum wage \u20ac660/mo from 1 Jan 2027 \u00b7 Single Permit test + 20%/35% quota, up to 3 years \u00b7 Blue Card 1.5x average (formula, ~\u20ac2,120 Dec 2026 est.)",
    sponsorship: "Bulgarian employer required first; Single Permit counts against the headcount quota, Blue Card is outside it.",
  },
  {
    id: "estonia-work", title: "Estonia Work — residence permit for employment \u20ac2,092/month floor / EU Blue Card \u20ac3,138/month (listed \u20ac2,594)",
    source: "Estonian Police and Border Guard Board (politsei.ee) residence permit for employment salary table and state-fee page, and EU Immigration Portal Estonia Blue Card page, checked 31 Dec 2026. The 1 January 2027 labour-shortage route cap and sector list are draft/proposed in this system — not shown as settled; check the official final position. The minimum wage is separate from the permit salary rule — do not mix them",
    countries: ["Estonia"], region: "Europe",
    /* All trades (31 Dec 2026, Denmark pattern): dedicated
       Estonia card/Guide for every trade, check-if-you-qualify,
       never guaranteed: the average-wage salary floor, the
       employer and the quota/cap decide. */
    trades: ["All trades", "Engineer", "IT", "Doctor", "Nurse", "Technician", "Electrician", "Chef", "Construction Worker", "Driver", "Cleaner", "Agriculture Worker"],
    salaryNote: "Ordinary residence permit for employment: general salary floor is the average gross wage — \u20ac2,092/month for applications accepted from 5 March 2026 to March 2027, resetting in March 2027. EU Blue Card is outside the quota: contract at least 6 months, salary at least 1.5x average = \u20ac3,138/month, or 1.24x = \u20ac2,594/month for listed occupations (same 5 March 2026 to March 2027 window). Labour-shortage route from 1 January 2027 for listed industries at 0.8x = \u20ac1,674/month with a cap of 2,569: the cap and sector list are draft/proposed here, NOT settled — check the official final list/cap before relying on it. Minimum wage is separate from the permit salary rule (\u20ac946/month in late 2026, \u20ac997/month from 1 January 2027) — minimum wage alone does not meet the \u20ac2,092 permit floor; do not mix them. Salary amounts are pay to you, never an applying fee.",
    how: ["Check if you qualify first: this Estonia route is shown for every trade, but your trade alone does not make you eligible — a real Estonian employer, the salary floor and the quota/cap decide. The minimum wage (\u20ac997/month from 1 January 2027) is separate from the permit salary rule and alone does not qualify you", "Ordinary residence permit for employment: salary at least the average gross wage, \u20ac2,092/month for applications accepted 5 March 2026 to March 2027; the figure resets in March 2027. Official page https://www.politsei.ee/en/instructions/residence-permit-for-employment", "EU Blue Card (highly qualified, outside the quota): contract at least 6 months, salary at least 1.5x average = \u20ac3,138/month, or 1.24x = \u20ac2,594/month for listed occupations, same window to March 2027. Official page https://home-affairs.ec.europa.eu/policies/migration-and-asylum/eu-immigration-portal/eu-blue-card/eu-blue-card-estonia_en", "Labour-shortage route from 1 January 2027: listed industries only, salary at least 0.8x average = \u20ac1,674/month, cap 2,569 — WARNING: the cap and sector list are draft/proposed in this system, not settled; check the official final list and cap before signing or paying anyone", "Apply through the official Estonian route for your case (foreign representation or Police and Border Guard Board as instructed) with passport and contract stating gross salary and duration. State fee exact (official politsei.ee): \u20ac250 in Estonia, \u20ac280 at a foreign representation for a temporary residence permit for employment — pay only officially. Do not travel to Estonia to work before your permit is granted"],
    scamCheck: "QUOTA/CAP SCAM WARNING: nobody can sell you an Estonia quota or labour-shortage cap place, a work permit or an EU Blue Card. The shortage route (0.8x = \u20ac1,674/month, cap 2,569, listed industries from 1 January 2027) is draft/proposed here, not settled — anyone selling a guaranteed shortage place, claiming the \u20ac997/month minimum wage meets the \u20ac2,092/month permit floor, or asking you to pay a salary amount as a 'fee' is scamming you.",
    url: "https://www.politsei.ee/en/instructions/residence-permit-for-employment", lastChecked: "31 Dec 2026",
    warning: "SALARY FLOOR DECIDES: ordinary floor \u20ac2,092/month (applications 5 Mar 2026–Mar 2027, resets Mar 2027). Blue Card outside quota: contract 6+ months, \u20ac3,138/month (1.5x), listed occupations \u20ac2,594/month (1.24x). Shortage route from 1 Jan 2027 at 0.8x = \u20ac1,674/month, cap 2,569, listed industries — draft/proposed cap and sector list, not settled, check official final. Minimum wage (\u20ac997/month from 1 Jan 2027) is separate and does not meet the permit floor.",
    skillLevel: "Ordinary residence permit for employment (average-wage floor) and highly qualified EU Blue Card (outside quota)",
    whoCanApply: "Check if you qualify first — this Estonia card is shown for every trade (including Construction Worker, Driver and Cleaner) so you can see the real routes, but it is NOT guaranteed eligible for every trade. Ordinary: worker with an Estonian employer paying at least \u20ac2,092/month (5 March 2026 to March 2027 window). EU Blue Card: highly qualified worker outside the quota, contract at least 6 months, at least \u20ac3,138/month or \u20ac2,594/month in a listed occupation. Shortage route from 1 January 2027 (listed industries, \u20ac1,674/month, cap 2,569) is draft/proposed, not settled. Minimum wage alone does not qualify you.",
    visaRoute: "Temporary residence permit for employment (general floor = average gross wage), EU Blue Card outside the quota (contract 6+ months), and the proposed 1 January 2027 labour-shortage route for listed industries (draft/proposed cap/list — check official final).",
    costNote: "Applying fee exact (official politsei.ee state-fee page, checked 31 Dec 2026): temporary residence permit for employment \u20ac250 in Estonia, \u20ac280 at a foreign representation — pay only officially. Salary amounts (ordinary \u20ac2,092/month; Blue Card \u20ac3,138/month, listed \u20ac2,594/month; proposed shortage 0.8x \u20ac1,674/month; minimum wage \u20ac997/month separate) are gross pay your contract must give you — not a fee, and nobody may charge you for a quota/cap place.",
    documents: "Passport, employer contract/offer stating gross salary and duration, qualification evidence for the Blue Card. Exact list on the official politsei.ee page for your route.",
    deadlineNote: "No single deadline — employer/salary-floor based. Salary table \u20ac1,674 / \u20ac2,092 / \u20ac2,594 / \u20ac3,138 applies to applications accepted 5 March 2026 to March 2027 and resets in March 2027. Shortage route from 1 January 2027: cap 2,569 and sector list draft/proposed, not settled — check official final. Minimum wage separate from permit rule.",
    timelineLabel: "Ordinary floor \u20ac2,092/mo to Mar 2027 \u00b7 Blue Card \u20ac3,138 (listed \u20ac2,594) outside quota \u00b7 shortage 0.8x \u20ac1,674 cap 2,569 draft/proposed",
    sponsorship: "Estonian employer required first; Blue Card is outside the quota, shortage cap is draft/proposed.",
  },
  {
    id: "slovakia-work", title: "Slovakia Work — temporary residence for employment (single permit) / EU Blue Card 1.2x previous-year average",
    source: "IOM Migration Information Centre Slovakia (mic.iom.sk) temporary-residence-employment and EU Blue Card pages and EU Immigration Portal Slovakia Blue Card page, checked 31 Dec 2026. Slovakia Study NSP is separate and unchanged — this is the Work route only. Interim 2027 Blue Card figures are labelled interim and are not shown as confirmed without official confirmation",
    countries: ["Slovakia"], region: "Europe",
    /* All trades (31 Dec 2026, Denmark pattern): dedicated
       Slovakia Work card/Guide for every trade,
       check-if-you-qualify, never guaranteed. Slovakia Study
       NSP stays separate. */
    trades: ["All trades", "Engineer", "IT", "Doctor", "Nurse", "Technician", "Electrician", "Chef", "Construction Worker", "Driver", "Cleaner", "Agriculture Worker"],
    salaryNote: "Minimum wage rises from \u20ac915/month to \u20ac972/month in 2027. EU Blue Card salary is at least 1.2x the previous-year average wage, or 1.0x for a recent graduate whose degree was obtained within the last 3 years. For 2026 applications the base (2025 average) is \u20ac1,620/month, so the floor is \u20ac1,944/month and the recent-graduate floor is \u20ac1,620/month. For 2027 applications the base is the 2026 average; until the full-year figure is published the first-three-quarters average is used — interim figures \u20ac1,994.40/month (graduate \u20ac1,662/month) are INTERIM only, not confirmed final without official confirmation. Contract at least 6 months, card up to 5 years, fee \u20ac250 exact. From 1 January 2027 the government may set a yearly maximum on ordinary vacancy confirmations; no maximum has been published — do not invent a quota. The Blue Card is outside any such cap. Salary amounts are pay to you, never an applying fee.",
    how: ["Check if you qualify first: this Slovakia Work route is shown for every trade, but your trade alone does not make you eligible — a real Slovak employer and the vacancy confirmation decide. This is Work only; Slovakia Study NSP is separate. Minimum wage \u20ac915/month rising to \u20ac972/month in 2027", "Ordinary temporary residence for employment (single permit): the employer usually reports the vacancy and the Labour Office issues a confirmation of the possibility to fill it before you apply. From 1 January 2027 the government may set a yearly maximum on ordinary confirmations, but no maximum has been published — anyone quoting an invented quota number is guessing. Official page https://mic.iom.sk/en/residence/temporary-residence/983-temporary-residence-employment.html", "EU Blue Card (highly qualified, outside any ordinary-confirmation cap): contract at least 6 months, salary at least 1.2x the previous-year average, or 1.0x if your degree is within the last 3 years. 2026 applications: base \u20ac1,620, floor \u20ac1,944, graduate \u20ac1,620. 2027 applications: base is the 2026 average (first-three-quarters average until full-year publication); interim \u20ac1,994.40 / graduate \u20ac1,662 are interim only, not confirmed final. Card up to 5 years. Official page https://mic.iom.sk/en/residence/temporary-residence/236-modra-karta-eu-2.html?tmpl=component&print=1&layout=default", "Apply at the Slovak embassy accredited to your residence (or Foreign Police if legally in Slovakia) within the confirmation validity, with passport, contract stating gross salary and duration, and qualification evidence for the Blue Card", "Fee exact (official mic.iom.sk / EU Immigration Portal, checked 31 Dec 2026): EU Blue Card administrative fee \u20ac250, plus residence-card issue/delivery \u20ac10 (30 days) or \u20ac39 (2 working days) — pay only officially. Do not travel to Slovakia to work before your permit is granted"],
    scamCheck: "QUOTA/MAXIMUM SCAM WARNING: nobody can sell you a Slovakia vacancy confirmation, a single permit or an EU Blue Card. From 1 January 2027 the government may set a yearly maximum on ordinary confirmations, but no maximum has been published — anyone selling a place under an invented quota number, quoting interim Blue Card figures \u20ac1,994.40 / \u20ac1,662 as confirmed final, mixing this Work route with Slovakia Study NSP, or asking you to pay a salary amount as a 'fee' is scamming you. The Blue Card is outside any such cap.",
    url: "https://mic.iom.sk/en/residence/temporary-residence/983-temporary-residence-employment.html", lastChecked: "31 Dec 2026",
    warning: "WORK ONLY — Slovakia Study NSP is separate. Minimum wage \u20ac915/month to \u20ac972/month in 2027. Blue Card: 1.2x previous-year average (recent graduate within 3 years 1.0x), contract 6+ months, card up to 5 years, fee \u20ac250 exact. 2026 applications floor \u20ac1,944 (graduate \u20ac1,620, base \u20ac1,620); 2027 interim \u20ac1,994.40 (graduate \u20ac1,662) is interim only, not confirmed final. From 1 Jan 2027 a yearly maximum on ordinary confirmations may be set; none published, no invented quota; Blue Card outside any cap.",
    skillLevel: "Ordinary temporary residence for employment (single permit, vacancy confirmation) and highly qualified EU Blue Card (outside any ordinary cap)",
    whoCanApply: "Check if you qualify first — this Slovakia Work card is shown for every trade (including Construction Worker, Driver and Cleaner) so you can see the real routes, but it is NOT guaranteed eligible for every trade. Ordinary: worker with a Slovak employer and a Labour Office vacancy confirmation, paid at least the minimum wage (\u20ac972/month in 2027); a yearly maximum on ordinary confirmations may be set from 1 January 2027 but none is published. EU Blue Card: highly qualified worker, contract at least 6 months, salary at least 1.2x previous-year average (2026 applications \u20ac1,944/month; recent graduate \u20ac1,620/month; 2027 interim \u20ac1,994.40 / \u20ac1,662 not confirmed final), card up to 5 years. Slovakia Study NSP is a separate study route.",
    visaRoute: "Temporary residence for employment based on a Labour Office vacancy confirmation (single permit), or EU Blue Card temporary residence for highly qualified employment (contract 6+ months, up to 5 years, outside any ordinary-confirmation maximum).",
    costNote: "Applying fee exact (official mic.iom.sk and EU Immigration Portal, checked 31 Dec 2026): EU Blue Card \u20ac250, plus residence-card issue/delivery \u20ac10 within 30 days or \u20ac39 within 2 working days — pay only officially. Salary amounts (minimum wage \u20ac972/month in 2027; Blue Card 2026 floor \u20ac1,944/month, graduate \u20ac1,620/month; 2027 interim \u20ac1,994.40 / \u20ac1,662 not confirmed final) are gross pay your contract must give you — not a fee, and nobody may charge you for a confirmation place.",
    documents: "Passport, Labour Office vacancy confirmation, employer contract stating gross salary and duration, qualification evidence for the Blue Card, criminal-record and accommodation documents where required. Exact list on the official mic.iom.sk page for your route.",
    deadlineNote: "No single deadline — employer/vacancy-confirmation based. Minimum wage \u20ac915/month to \u20ac972/month in 2027. Blue Card base is the previous-year average: 2026 applications base \u20ac1,620, floor \u20ac1,944, graduate \u20ac1,620; 2027 base is the 2026 average (first-three-quarters until full-year publication), interim \u20ac1,994.40 / graduate \u20ac1,662 not confirmed final. Yearly maximum on ordinary confirmations may be set from 1 January 2027; none published. Slovakia Study NSP separate.",
    timelineLabel: "Minimum wage \u20ac972/mo in 2027 \u00b7 Blue Card 1.2x prev-year avg (2026 floor \u20ac1,944; 2027 interim \u20ac1,994.40) \u00b7 fee \u20ac250 \u00b7 NSP separate",
    sponsorship: "Slovak employer and Labour Office vacancy confirmation required first; Blue Card is outside any ordinary-confirmation maximum.",
  },
  {
    id: "cyprus-work", title: "Cyprus Work — general permit (labour-market test) / BFU highly-paid €2,500/month / EU Blue Card three sectors only",
    source: "Cyprus Migration Department (gov.cy) remunerated-employment single permit (GEN) and EU Blue Card pages, checked 31 Dec 2026. This covers the Republic of Cyprus only — the north of the island is not covered, and Cyprus is not in Schengen, so a Cyprus permit is not a Schengen visa. The Blue Card salary floor is set by ministerial decree, not fixed permanently in law — recheck the live decree before filing",
    countries: ["Cyprus"], region: "Europe",
    /* All trades (31 Dec 2026, Denmark pattern): dedicated
       Cyprus card/Guide for every trade, check-if-you-qualify,
       never guaranteed: Republic only (north not covered), not
       Schengen; general permit employer-led with labour-market
       test, BFU highly-paid route, Blue Card three sectors. */
    trades: ["All trades", "Engineer", "IT", "Doctor", "Nurse", "Technician", "Electrician", "Chef", "Construction Worker", "Driver", "Cleaner", "Agriculture Worker"],
    salaryNote: "Republic of Cyprus only — the north of the island is not covered, and Cyprus is not in Schengen. Minimum wage €979/month on hiring, rising to €1,088/month after 6 months with the same employer. General employment permit: employer-led, with a Department of Labour labour-market test and sealed contract. BFU highly-paid route (company registered with the Business Facilitation Unit / Business Support Center): salary at least €2,500/month, contract at least 2 years, no labour-market test; the €2,000/month grace for renewing existing key-personnel permits with the same employer ended on 31 December 2026. EU Blue Card: only ICT, pharmaceutical research and maritime (excluding captains and ship crew) — for every other sector the quota is zero. Blue Card gross salary at least €43,632/year, set by ministerial decree and not fixed permanently, contract at least 6 months, complete applications examined within 90 days. Salary amounts are pay to you, never an applying fee.",
    how: ["Check if you qualify first: this Cyprus route is shown for every trade, but your trade alone does not make you eligible — a real employer in the Republic of Cyprus decides. The north of the island is not covered and Cyprus is not in Schengen, so this permit does not give Schengen travel. Minimum wage €979/month on hiring, €1,088/month after 6 months with the same employer", "General employment permit (single permit GEN): the employer leads and must pass the Department of Labour labour-market test with a sealed contract before the entry/residence-and-work application. Official page https://www.gov.cy/mip-md/en/documents/remunerated-employment-single-permit-gen/", "BFU highly-paid route: only for staff of a company registered with the Business Facilitation Unit (Business Support Center) — salary at least €2,500/month, contract at least 2 years, no labour-market test. The €2,000/month renewal grace for existing key personnel with the same employer ended on 31 December 2026, so a renewal below €2,500/month no longer qualifies on that grace", "EU Blue Card (highly qualified): only ICT, pharmaceutical research and maritime excluding captains and ship crew — every other sector has a zero quota, so salary and qualifications alone cannot carry an application outside those sectors. Gross salary at least €43,632/year under the current ministerial decree (decree-set, not permanently fixed — recheck before filing), contract at least 6 months, submitted at the Migration Department headquarters in Nicosia, complete applications examined within 90 days. Official page https://www.gov.cy/mip-md/en/documents/eu-blue-card/", "General permit fees exact (official gov.cy GEN page, checked 31 Dec 2026): entry permit + temporary residence and work permit €120, issuance/renewal €130, first registration in the aliens registry €70 — pay only officially. Blue Card / BFU route fee: check the official gov.cy page for your route before paying. Do not travel to Cyprus to work before your entry permit/permit is granted"],
    scamCheck: "SECTOR/QUOTA SCAM WARNING: nobody can sell you a Cyprus work permit, a BFU place or an EU Blue Card. The Blue Card is open only to ICT, pharmaceutical research and maritime (not captains/crew) — the quota for other sectors is zero. Anyone selling a Blue Card for another trade, promising Schengen travel on a Cyprus permit, claiming the north of the island is covered, quoting the €2,000/month BFU grace after 31 December 2026, or asking you to pay a salary amount as a 'fee' is scamming you.",
    url: "https://www.gov.cy/mip-md/en/documents/remunerated-employment-single-permit-gen/", lastChecked: "31 Dec 2026",
    warning: "REPUBLIC ONLY, NOT SCHENGEN: the north of the island is not covered and a Cyprus permit is not a Schengen visa. Minimum wage €979/month on hiring, €1,088/month after 6 months with the same employer. General permit employer-led with labour-market test. BFU highly-paid €2,500/month, contract 2+ years, no labour-market test; €2,000 grace ended 31 Dec 2026. Blue Card only ICT / pharmaceutical research / maritime (not captains/crew), other sectors quota zero, €43,632/year decree-set floor, contract 6+ months, decision 90 days.",
    skillLevel: "General employment permit (labour-market test), BFU highly-paid employment, and highly qualified EU Blue Card (three sectors only)",
    whoCanApply: "Check if you qualify first — this Cyprus card is shown for every trade (including Construction Worker, Driver and Cleaner) so you can see the real routes, but it is NOT guaranteed eligible for every trade. General: worker hired by an employer in the Republic of Cyprus who passes the labour-market test, paid at least the minimum wage (€979/month on hiring, €1,088/month after 6 months). BFU: highly-paid staff of a registered company at €2,500/month or more with a contract of at least 2 years. EU Blue Card: highly qualified worker only in ICT, pharmaceutical research or maritime (excluding captains/crew) at €43,632/year or more, contract at least 6 months; all other sectors quota zero.",
    visaRoute: "Employer-led general employment single permit (GEN, labour-market test), BFU highly-paid residence and employment permit for registered-company staff, or EU Blue Card for the three decree sectors only.",
    costNote: "General permit fees exact (official gov.cy GEN page, checked 31 Dec 2026): entry permit + temporary residence and work permit €120, issuance/renewal €130, first aliens-registry registration €70 — pay only officially. Blue Card / BFU fee not confirmed here — check the official gov.cy page for your route before paying. Salary amounts (minimum wage €979/€1,088 per month; BFU €2,500/month; Blue Card €43,632/year decree-set) are gross pay your contract must give you — not a fee, and nobody may charge you for a quota-zero sector place.",
    documents: "Passport, employer contract stating gross salary and duration, Department of Labour sealed contract for the general route, qualification evidence for BFU/Blue Card routes. Exact list on the official gov.cy page for your route.",
    deadlineNote: "No single deadline — employer based. Minimum wage €979/month on hiring, €1,088/month after 6 months with the same employer. BFU €2,000/month renewal grace ended 31 December 2026. Blue Card complete applications examined within 90 days; €43,632/year floor is decree-set, not permanently fixed. Republic of Cyprus only, not Schengen.",
    timelineLabel: "Republic only, not Schengen · minimum wage €979→€1,088/mo · BFU €2,500/mo, contract 2+ years · Blue Card 3 sectors, €43,632/year",
    sponsorship: "Employer in the Republic of Cyprus required first; BFU route needs a registered company, Blue Card only in the three decree sectors.",
  },
  {
    id: "latvia-work", title: "Latvia Work — temporary residence for employment (up to 1 year) / EU Blue Card €2,723/month (shortage €2,178)",
    source: "Office of Citizenship and Migration Affairs (pmlp.gov.lv) employment-of-foreigners and necessary-subsistence pages and Ministry of Welfare (lm.gov.lv) minimum-wage page, checked 31 Dec 2026. Blue Card and sector figures apply from 1 April 2026 and reset every 1 April — no 2027 figure is shown before the official reset. Which Latvian mission covers your residence must be confirmed officially before paying or travelling; filing where you live is not assumed here",
    countries: ["Latvia"], region: "Europe",
    /* All trades (31 Dec 2026, Denmark pattern): dedicated
       Latvia card/Guide for every trade, check-if-you-qualify,
       never guaranteed: ordinary permit up to 1 year with the
       NVA vacancy test, Blue Card 2 years without the NVA
       opinion; minimum wage is not the permit floor. */
    trades: ["All trades", "Engineer", "IT", "Doctor", "Nurse", "Technician", "Electrician", "Chef", "Construction Worker", "Driver", "Cleaner", "Agriculture Worker"],
    salaryNote: "Minimum wage €780/month — that is not the permit salary floor and alone does not qualify you. Ordinary temporary residence permit for employment: up to 1 year at a time, employer-led with the State Employment Agency (NVA) vacancy test/opinion; required pay is the sector average gross wage or the sectoral general-agreement minimum, and at least €1,815/month where the sector average is above the national average. EU Blue Card: 2 years, salary at least 1.5x the previous-year average = €2,723/month, or 1.2x = €2,178/month for a Cabinet-listed shortage speciality; no NVA opinion is needed for the Blue Card. Figures apply from 1 April 2026 and reset every 1 April — do not use an invented 2027 figure. Salary amounts are pay to you, never an applying fee.",
    how: ["Check if you qualify first: this Latvia route is shown for every trade, but your trade alone does not make you eligible — a real Latvian employer and the salary rules decide. Minimum wage €780/month is not the permit floor", "Ordinary temporary residence permit for employment (up to 1 year): the employer registers the vacancy with the State Employment Agency (NVA) for the vacancy test/opinion, then files the sponsorship request; required pay is the sector average or sectoral general-agreement minimum, at least €1,815/month where the sector average exceeds the national average. Official page https://www.pmlp.gov.lv/en/employment-foreigners", "EU Blue Card (highly qualified, 2 years): salary at least €2,723/month (1.5x previous-year average) or €2,178/month (1.2x) for a Cabinet-listed shortage speciality, from 1 April 2026, resetting every 1 April — no invented 2027 figure. No NVA opinion is needed for the Blue Card. Official figures https://www.pmlp.gov.lv/en/necessary-subsistence-0", "Apply through the official Latvian route for your case with passport and contract stating gross salary and duration. Confirm officially which Latvian diplomatic/consular mission covers your country of residence before paying or travelling — do not assume you can file where you live, and do not pay anyone who promises a filing place", "State fees exact (official pmlp.gov.lv price list, checked 31 Dec 2026): ordinary residence-permit review €160 (30 days), €280 (10 working days) or €560 (5 working days); EU Blue Card review €160 (10 working days) or €280 (5 working days) — pay only officially. Do not travel to Latvia to work before your permit is granted"],
    scamCheck: "PERMIT SCAM WARNING: nobody can sell you a Latvia work permit or EU Blue Card, skip the NVA vacancy test on the ordinary route, or guarantee where you may file. Anyone claiming the €780/month minimum wage meets the permit salary rules, quoting an invented 2027 Blue Card figure before the 1 April reset, promising a permit longer than 1 year on the ordinary route, or asking you to pay a salary amount as a 'fee' is scamming you.",
    url: "https://www.pmlp.gov.lv/en/employment-foreigners", lastChecked: "31 Dec 2026",
    warning: "MINIMUM WAGE IS NOT THE FLOOR: €780/month alone does not qualify you. Ordinary permit up to 1 year, NVA vacancy test, sector average/agreement minimum, at least €1,815/month where the sector average is above the national average. Blue Card 2 years, €2,723/month (1.5x), shortage €2,178/month (1.2x), from 1 Apr 2026, resets every 1 Apr, no NVA opinion, no invented 2027 figure. Fees €160/€280/€560, Blue Card €160/€280. Confirm the competent Latvian mission officially before paying/travelling.",
    skillLevel: "Ordinary temporary residence for employment (up to 1 year, NVA vacancy test) and highly qualified EU Blue Card (2 years)",
    whoCanApply: "Check if you qualify first — this Latvia card is shown for every trade (including Construction Worker, Driver and Cleaner) so you can see the real routes, but it is NOT guaranteed eligible for every trade. Ordinary: worker with a Latvian employer who passes the NVA vacancy test, paid the sector average/agreement minimum (at least €1,815/month where that rule applies), permit up to 1 year. EU Blue Card: highly qualified worker paid at least €2,723/month, or €2,178/month in a Cabinet-listed shortage speciality, card 2 years, no NVA opinion. Minimum wage €780/month alone is not enough.",
    visaRoute: "Temporary residence permit for employment up to 1 year (employer sponsorship after the NVA vacancy test), or EU Blue Card temporary residence for highly qualified employment (2 years).",
    costNote: "Applying fees exact (official pmlp.gov.lv, checked 31 Dec 2026): ordinary review €160 within 30 days, €280 within 10 working days, €560 within 5 working days; EU Blue Card review €160 within 10 working days, €280 within 5 working days — pay only officially. Salary amounts (minimum wage €780/month, not the floor; ordinary sector rule at least €1,815/month where it applies; Blue Card €2,723/month, shortage €2,178/month, resetting every 1 April) are gross pay your contract must give you — not a fee.",
    documents: "Passport, employer sponsorship approval, contract stating gross salary and duration, qualification evidence for the Blue Card. Exact list on the official pmlp.gov.lv page for your route; confirm the competent Latvian mission for your residence officially.",
    deadlineNote: "No single deadline — employer based. Ordinary permit up to 1 year, Blue Card 2 years. Salary figures from 1 April 2026 reset every 1 April; no 2027 figure before the official reset. Minimum wage €780/month is not the permit floor.",
    timelineLabel: "Ordinary up to 1 year + NVA test · Blue Card 2 years €2,723/mo (shortage €2,178) · fees €160/€280/€560",
    sponsorship: "Latvian employer sponsorship required first; ordinary route needs the NVA vacancy opinion, Blue Card does not.",
  },
  {
    id: "slovenia-work", title: "Slovenia Work — single permit (ESS consent, first up to 2 years) / EU Blue Card at average gross salary",
    source: "Infotujci (Government Office for Support and Integration of Migrants) single-permit page and EU Immigration Portal Slovenia Blue Card page, checked 31 Dec 2026. Minimum wage €1,481.88/month is the 2026 figure — no 2027 figure is shown before official publication. The shortage-occupation labour-test exemption decree ran to 31 December 2026; until renewal is officially confirmed it is not shown as current for 2027",
    countries: ["Slovenia"], region: "Europe",
    /* All trades (31 Dec 2026, Denmark pattern): dedicated
       Slovenia card/Guide for every trade, check-if-you-
       qualify, never guaranteed: employer with a named job
       first, ESS consent mandatory, labour test normally;
       no-contract permit offers are a scam. */
    trades: ["All trades", "Engineer", "IT", "Doctor", "Nurse", "Technician", "Electrician", "Chef", "Construction Worker", "Driver", "Cleaner", "Agriculture Worker"],
    salaryNote: "Minimum wage €1,481.88/month in 2026 — no invented 2027 figure. Single permit for residence and work: a Slovenian employer with a named job must hire you first; the first permit runs for the contract length up to 2 years, renewals up to 3 years. Employment Service of Slovenia (ESS) consent is mandatory and the labour-market test normally applies; the shortage-occupation exemption decree ran to 31 December 2026 and is not shown as current for 2027 until renewal is officially confirmed. EU Blue Card: salary at least the average gross salary itself — about €2,536/month on the dated 2025 average, labelled dated, not a fixed current figure — contract at least 6 months, and the ESS check still applies. Fees €70 in Slovenia, €102 at an embassy, card €15.47. Salary amounts are pay to you, never an applying fee.",
    how: ["Check if you qualify first: this Slovenia route is shown for every trade, but your trade alone does not make you eligible — a Slovenian employer must hire you first for a named job. There is no permit you can buy without a contract. Minimum wage €1,481.88/month in 2026; no invented 2027 figure", "Single permit for residence and work: first permit for the contract length, at most 2 years; renewal up to 3 years. The administrative unit obtains Employment Service of Slovenia (ESS) consent — consent is mandatory and the labour-market test normally applies. The shortage-occupation exemption decree ran to 31 December 2026; do not rely on it for 2027 until renewal is officially confirmed. Official page https://infotujci.si/en/vsebina/drzavljani-izven-eu/temporary-residence-permit/based-on-employment/enotno-dovoljenje-za-prebivanje-in-delo-drzavljanov-tretjih-drzav/", "EU Blue Card (highly qualified): contract at least 6 months, salary at least the average gross salary itself — about €2,536/month on the dated 2025 average (dated label; confirm the current published average officially before signing). The ESS consent/labour-market check still applies to the Blue Card. Official page https://home-affairs.ec.europa.eu/policies/migration-and-asylum/eu-immigration-portal/eu-blue-card/eu-blue-card-slovenia_en", "Apply at the Slovenian embassy/consulate for your residence or let the employer apply in Slovenia, with passport and signed contract stating gross salary and duration", "Fees exact (checked 31 Dec 2026): administrative fee €70 at an administrative unit in Slovenia, €102 at an embassy abroad, plus residence card €15.47 — pay only officially. Do not travel to Slovenia to work before your permit is granted"],
    scamCheck: "NO-CONTRACT SCAM WARNING: nobody can sell you a Slovenia single permit or EU Blue Card without a real Slovenian employer and a named job/contract first — a permit offer with no contract is a scam. Anyone claiming the shortage-occupation exemption is current for 2027 before renewal is officially confirmed, quoting an invented 2027 minimum wage, presenting the dated about €2,536/month Blue Card average as a fixed current figure, or asking you to pay a salary amount as a 'fee' is scamming you.",
    url: "https://infotujci.si/en/vsebina/drzavljani-izven-eu/temporary-residence-permit/based-on-employment/enotno-dovoljenje-za-prebivanje-in-delo-drzavljanov-tretjih-drzav/", lastChecked: "31 Dec 2026",
    warning: "EMPLOYER + ESS CONSENT DECIDE: named job/contract first, ESS consent mandatory, labour test normally. Single permit first up to 2 years, renewal up to 3 years. Minimum wage €1,481.88/month in 2026, no invented 2027 figure. Shortage exemption decree ran to 31 Dec 2026 — not current for 2027 until renewal confirmed. Blue Card at the average gross salary itself (about €2,536/month dated 2025 average), contract 6+ months, ESS check applies. Fees €70 / embassy €102 / card €15.47.",
    skillLevel: "Single permit for residence and work (ESS consent) and highly qualified EU Blue Card (average-salary floor)",
    whoCanApply: "Check if you qualify first — this Slovenia card is shown for every trade (including Construction Worker, Driver and Cleaner) so you can see the real routes, but it is NOT guaranteed eligible for every trade. Single permit: worker hired first by a Slovenian employer for a named job, ESS consent with labour-market test normally, paid at least the minimum wage (€1,481.88/month in 2026), first permit up to 2 years. EU Blue Card: highly qualified worker, contract at least 6 months, salary at least the average gross salary itself (about €2,536/month dated 2025 average), ESS check still applies.",
    visaRoute: "Single permit for residence and work issued by an administrative unit with ESS consent (first up to 2 years, renewal up to 3 years), or EU Blue Card single permit for highly qualified employment (contract 6+ months).",
    costNote: "Applying fees exact (checked 31 Dec 2026): €70 at an administrative unit in Slovenia, €102 at a Slovenian embassy abroad, plus residence card €15.47 — pay only officially. Salary amounts (minimum wage €1,481.88/month in 2026; Blue Card average gross salary itself, about €2,536/month dated 2025 average) are gross pay your contract must give you — not a fee, and nobody may sell a permit without a contract.",
    documents: "Passport, employer-signed contract stating gross salary and duration, health insurance, criminal-record certificate, qualification evidence for the Blue Card. Exact list on the official Infotujci page for your route.",
    deadlineNote: "No single deadline — employer/ESS-consent based. Minimum wage €1,481.88/month in 2026; 2027 figure not shown before official publication. Shortage-occupation exemption decree ran to 31 December 2026 — renewal must be officially confirmed before relying on it in 2027. Blue Card average figure is dated (2025 average).",
    timelineLabel: "Minimum wage €1,481.88/mo (2026) · single permit up to 2 years + ESS consent · Blue Card ~€2,536/mo dated avg",
    sponsorship: "Slovenian employer with a named job required first; ESS consent is mandatory for the single permit and the Blue Card.",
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
    id: "belgium-single-permit",
    title: "Belgium Single Permit / EU Blue Card (region decides the salary threshold)",
    official: [
      { item: "Applying fee", amount: "Exact fee not confirmed here — check the official page of the region of your principal place of work (Flanders, Wallonia or Brussels) before paying; pay only officially" },
      { item: "Flanders salary threshold — highly qualified (gross annual; salary paid to you, not a fee)", amount: "€50,278/year; reduced €40,222.40/year" },
      { item: "Flanders salary threshold — EU Blue Card (gross annual)", amount: "€65,362/year" },
      { item: "Flanders salary threshold — managerial (gross annual)", amount: "€80,445/year" },
      { item: "Flanders conversion note", amount: "Local Belgian employment: divide the annual amount by 13.92; posting: divide by 12" },
      { item: "Wallonia salary threshold — highly qualified (gross annual; salary paid to you, not a fee)", amount: "€54,709/year; under 30: €43,767/year" },
      { item: "Wallonia salary threshold — EU Blue Card (gross annual)", amount: "€70,741/year; less than 3 years' relevant experience: €56,593/year" },
      { item: "Wallonia salary threshold — management (gross annual)", amount: "€91,275/year" },
      { item: "Brussels salary threshold — highly qualified (gross monthly, basic remuneration only, subject to regional government approval)", amount: "€4,015.44/month — confirm on the official Brussels page before signing" },
      { item: "Brussels salary threshold — EU Blue Card (gross monthly, basic remuneration only, subject to regional government approval)", amount: "€5,148.00/month — confirm on the official Brussels page before signing" },
      { item: "Brussels salary threshold — management (gross monthly, basic remuneration only, subject to regional government approval)", amount: "€7,207.20/month — confirm on the official Brussels page before signing" },
    ],
    note: "Official Belgian regional pages, checked 29 Dec 2026. There is no flat national figure — the region of your principal place of work (Flanders, Wallonia or Brussels) decides the salary threshold, and that threshold is gross salary your contract must pay you, never an applying fee or an agent charge. Brussels counts only basic monthly remuneration and its figures remain subject to regional government approval — confirm them on the official Brussels page before signing.",
    url: "https://www.vlaanderen.be/en/working-enterprise-and-investment/working/employing-a-foreigner-in-flanders/categories/highly-skilled",
  },
  {
    id: "austria-rwr-blue-card",
    title: "Austria EU Blue Card / Red-White-Red Card",
    official: [
      { item: "Applying fee", amount: "Exact fee not confirmed here — check the official Austrian migration portal page for your route before paying; pay only officially" },
      { item: "EU Blue Card salary threshold from 1 Jan 2027 (gross annual, 14 payments; salary paid to you, not a fee)", amount: "€57,791/year across 14 payments (old 2026 figure: €55,678/year)" },
      { item: "Red-White-Red Card other key workers salary threshold from 1 Jan 2027 (gross monthly plus special payments; salary paid to you, not a fee)", amount: "€3,705/month plus special payments (old 2026 figure: €3,465/month)" },
    ],
    note: "Official Austrian migration portal checked 29 Dec 2026; the 2027 thresholds apply from 1 Jan 2027 and the portal still displayed the 2026 figures when checked on 29 Dec 2026 — confirm the updated official page before signing or applying. The thresholds are gross salary your contract must pay you, never an applying fee or an agent charge. Other key workers also need 55 of 90 points and a labour-market test; the card is generally valid 24 months.",
    url: "https://www.migration.gv.at/en/types-of-immigration/permanent-immigration/eubluecard/index.html",
  },
  {
    id: "poland-residence-work",
    title: "Poland Temporary Residence & Work Permit / EU Blue Card",
    official: [
      { item: "EU Blue Card applying fee (exact, official MOS Q&A checked 29 Dec 2026)", amount: "440 PLN, paid in advance when submitting the application" },
      { item: "Single-permit (temporary residence and work) applying fee", amount: "Separate fee, not confirmed here — check the official MOS single-permit page before paying; pay only officially. Do not mix it with the Blue Card 440 PLN fee" },
      { item: "Temporary residence-and-work permit minimum pay from 1 Jan 2027 (gross monthly, any hours or contract type; salary paid to you, not a fee)", amount: "At least PLN 4,950/month (old 2026 figure: PLN 4,806/month)" },
      { item: "Minimum hourly rate from 1 Jan 2027 (salary paid to you, not a fee)", amount: "PLN 32.30/hour" },
      { item: "EU Blue Card salary threshold — applications submitted in 2026 (salary paid to you, not a fee)", amount: "At least 160,264.08 PLN annual gross (monthly gross above 13,355.34 PLN; formula 1.5 x 8,903.56 PLN x 12, the 150% rule). The 2027 amount is not published yet — check the official MOS Blue Card page" },
    ],
    note: "Official Polish MOS and gov.pl pages, checked 29 Dec 2026. WARNING: a case filed in 2026 at PLN 4,806/month but decided in 2027 needs an updated contract/annex at the new level of at least PLN 4,950 gross/month. The PLN 4,950/month (any hours or contract type) and PLN 32.30/hour are gross salary your contract must pay you, never an applying fee or an agent charge. EU Blue Card: applying fee exactly 440 PLN paid in advance on submission (official MOS Q&A https://www.mos.cudzoziemcy.gov.pl/en/question-and-answer-database/permits-residence-and-work/eu-blue-card, checked 29 Dec 2026); salary at least 160,264.08 PLN annual gross for applications submitted in 2026 (monthly gross above 13,355.34 PLN), 2027 amount not published yet — check official. You must already be legally residing in Poland when you apply (some stay purposes excluded), so the Blue Card cannot be applied for directly from Pakistan; contract at least 6 months, employer signs Annex No. 1 in MOS first, processing 60 days after a complete application, permit for the employment period plus 3 months, at most 3 years; qualification at least a 3-year higher-education diploma or 5 years of professional experience (some professions 3 years in the last 7).",
    url: "https://mos.cudzoziemcy.gov.pl/en/categories-information/possibilities-legalization/non-eu-continued-stay/permit-temporary/work/single-permit/",
  },
  {
    id: "luxembourg-work",
    title: "Luxembourg Work — Salaried Worker (ADEM) / EU Blue Card",
    official: [
      { item: "Residence-permit issuance fee (after approval) + visa D fee", amount: "€80 issuance fee after approval; exact visa D fee varies by representation — verify on the official Guichet.lu page before paying" },
      { item: "Social minimum wage from 1 Jan 2027 — unqualified (gross monthly; salary paid to you, not a fee)", amount: "€2,876.60/month gross (old figure: €2,771.33/month)" },
      { item: "Social minimum wage from 1 Jan 2027 — qualified (gross monthly; salary paid to you, not a fee)", amount: "€3,451.92/month gross (old figure: €3,325.59/month)" },
      { item: "EU Blue Card salary threshold since 3 Mar 2026 (gross annual; salary paid to you, not a fee)", amount: "€65,652/year gross — one single threshold, no lower shortage-occupation figure" },
    ],
    note: "Official Luxembourg Guichet.lu pages, checked 29 Dec 2026. The salaried-worker permit needs BOTH a contract at least at the applicable social minimum wage (from 1 Jan 2027: €2,876.60/month unqualified, €3,451.92/month qualified; old figures €2,771.33 / €3,325.59) AND the employer's ADEM labour-market certificate — minimum wage alone is not a permit guarantee. EU Blue Card: €65,652/year gross since 3 Mar 2026, no lower shortage figure. Salary amounts are gross pay your contract must give you, never an applying fee or agent charge; confirm the updated social minimum wage on the official social-parameters page before signing.",
    url: "https://guichet.public.lu/en/citoyens/immigration/vivre/non-luxembourg/immigration/pays-tiers/salarie/salarie-pays-tiers.html",
  },
  {
    id: "ireland-employment-permits",
    title: "Ireland Employment Permits — General / Critical Skills",
    official: [
      { item: "General Employment Permit processing fee (6–24 months)", amount: "€1,000 (€500 for 6 months or less); 90% refunded if unsuccessful" },
      { item: "Critical Skills Employment Permit processing fee", amount: "€1,000 stated officially — verify on enterprise.gov.ie before paying" },
      { item: "General Employment Permit salary floor from 1 Mar 2026 — general (salary paid to you, not a fee)", amount: "€36,605/year minimum annual remuneration" },
      { item: "General Employment Permit salary floor from 1 Mar 2026 — recent Irish graduate (salary paid to you, not a fee)", amount: "€34,009/year (relevant Irish third-level degree in the previous 12 months)" },
      { item: "General Employment Permit salary floor from 1 Mar 2026 — healthcare assistant / home support / meat / horticulture (salary paid to you, not a fee)", amount: "€32,691/year (minimum hourly rate €16.12 for those roles)" },
      { item: "Critical Skills salary floors (salary paid to you, not a fee)", amount: "€40,904 listed jobs with relevant degree; €36,848 recent graduates; €68,911 other eligible jobs" },
    ],
    note: "Government of Ireland (enterprise.gov.ie), checked 29 Dec 2026. The January 2027 increase will not be implemented — no invented 2027 figure is shown anywhere; plan on the 1 Mar 2026 General floors (€36,605 / €34,009 / €32,691) and the unchanged Critical Skills figures (€40,904 / €68,911 / €36,848). Salary floors are pay your contract must give you, never an applying fee. Where the employer is the applicant, they may not deduct permit charges from your remuneration.",
    url: "https://enterprise.gov.ie/en/what-we-do/workplace-and-skills/employment-permits/permit-types/general-employment-permit/general-employment-permit.html",
  },
  {
    id: "finland-work-permits",
    title: "Finland Work Residence Permits (Migri)",
    official: [
      { item: "First residence permit, employed person (labour-market-tested) — online fee from 1 Jan 2027", amount: "€1,000 online (was €750); applications pending before 1 Jan 2027 stay on the old fee" },
      { item: "First residence permit, specialist / EU Blue Card — online fee from 1 Jan 2027", amount: "€530 online, unchanged; applications pending before 1 Jan 2027 stay on the old fee" },
      { item: "Specialist / EU Blue Card salary limit — 2026 limit (gross monthly, fringe benefits not counted; salary paid to you, not a fee)", amount: "€3,937/month gross in 2026 — 2027 limit not published yet, recheck with Migri in January 2027" },
      { item: "Employed-person salary limit — 2026 limit (gross monthly; salary paid to you, not a fee)", amount: "€1,600/month gross in 2026 plus the applicable collective agreement — 2027 limit not published yet, recheck with Migri in January 2027" },
    ],
    note: "Finnish Immigration Service (Migri), checked 29 Dec 2026. Online first-permit fees from 1 Jan 2027: employed person €1,000 (was €750), specialist / EU Blue Card €530 unchanged; applications pending before 1 Jan 2027 stay on the old fees, and Migri does not start processing before the fee is paid in Enter Finland. Salary limits for 2027 are not published yet: €3,937/month (specialist/Blue Card, fringe benefits not counted) and €1,600/month (employed person) are 2026 limits — recheck with Migri in January 2027. Salary limits are pay to you, never an applying fee.",
    url: "https://migri.fi/en/residence-permit-for-an-employee",
  },
  {
    id: "sweden-work-permit",
    title: "Sweden Work Permit / EU Blue Card (Swedish Migration Agency)",
    official: [
      { item: "Applying fee", amount: "Exact fee not confirmed here — check the official Swedish Migration Agency page for your route before paying; pay only officially" },
      { item: "Salary floor from 1 Jun 2026 — 90% of median SEK 38,300 (monthly before tax; salary paid to you, not a fee)", amount: "SEK 34,470/month before tax — median updates every June, so this is not a fixed 2027 figure; the median current when you apply counts" },
      { item: "Salary floor — exempt occupations/groups, 75% of median (monthly before tax; salary paid to you, not a fee)", amount: "SEK 28,725/month before tax" },
      { item: "EU Blue Card salary threshold (monthly; salary paid to you, not a fee)", amount: "SEK 53,625/month" },
      { item: "Old salary figure — previous 80% rule (labelled old; salary paid to you, not a fee)", amount: "SEK 30,640/month (old) — extensions from 2 Dec 2026 must meet the new requirement" },
    ],
    note: "Swedish Migration Agency (migrationsverket.se), checked 30 Dec 2026. From 1 Jun 2026 the floor is 90% of the median current when you apply (median SEK 38,300, floor SEK 34,470/month before tax; exempt occupations/groups 75% = SEK 28,725/month); extensions from 2 Dec 2026 must also meet the new requirement (old 80% figure SEK 30,640/month, labelled old). EU Blue Card SEK 53,625/month. The median is updated every June — SEK 34,470 is NOT a fixed 2027 figure, recheck the official page before signing. Salary amounts are gross pay your contract must give you, never an applying fee or agent charge.",
    url: "https://www.migrationsverket.se/en/word-explanations/salary-requirements-for-a-work-permit.html",
  },
  {
    id: "france-talent-work",
    title: "France Talent Work — salarié qualifié / EU Blue Card / founder",
    official: [
      { item: "Applying fee", amount: "Exact fee not confirmed here — check the official Service Public talent page for your case before paying; pay only officially" },
      { item: "Talent salarié qualifié salary threshold (gross annual; salary paid to you, not a fee)", amount: "€39,582/year gross — only France master's, innovative-company R&D role, or intra-group transfer; not a general foreign-degree route" },
      { item: "Talent EU Blue Card salary threshold (gross annual; salary paid to you, not a fee)", amount: "€59,373/year gross — contract at least 6 months, degree of at least 3 years or qualifying experience" },
      { item: "Founder resources (annual; resources you must show, not a fee)", amount: "€22,768.20/year (full-time SMIC gross annual at 1 Dec 2026) plus at least €30,000 project funding" },
    ],
    note: "Service Public (service-public.gouv.fr), verified 21 Dec 2026, checked 30 Dec 2026. Thresholds come from the reference salary fixed by the arrêté of 21 Aug 2025 (€39,582/year; Blue Card €59,373/year = 1.5 times it) — the old 2x SMIC calculation no longer applies. Salarié qualifié is not a general foreign-degree route; from abroad with a non-French degree the usual route is the Blue Card. Founder resources €22,768.20/year (SMIC at 1 Dec 2026). Salary/resources amounts are never an applying fee or agent charge.",
    url: "https://www.service-public.gouv.fr/particuliers/vosdroits/F16922",
  },
  {
    id: "spain-highly-qualified",
    title: "Spain Highly Qualified Work — EU Blue Card / national permit (UGE-CE)",
    official: [
      { item: "Applying fee", amount: "Exact fee not confirmed here — check the official inclusion.gob.es page/form for your case before paying; pay only officially" },
      { item: "EU Blue Card general salary threshold (gross annual; salary paid to you, not a fee)", amount: "€41,356.36/year gross" },
      { item: "National Highly Qualified permit salary threshold (gross annual; salary paid to you, not a fee)", amount: "€41,356.36/year gross — no reduced figure for the national permit" },
      { item: "Reduced EU Blue Card salary threshold (gross annual; salary paid to you, not a fee)", amount: "€33,085.09/year gross — only qualification within the last 3 years or Group 1-2 shortage occupation" },
      { item: "Old salary figures (labelled old; salary paid to you, not a fee)", amount: "€54,142 / €40,077 / €39,269.92 a year (old) — no invented 2027 Blue Card figure; update after the INE salary survey, expected mid-2027" },
      { item: "SMI minimum wage from 1 Jan 2027 — separate figure (salary paid to you, not a fee)", amount: "€1,286/month in 14 payments = €18,004/year" },
      { item: "Digital Nomad income — separate dedicated route, see the Spain Digital Nomad fee route (income you must show, not a fee)", amount: "€3,000.67/month" },
    ],
    note: "Spanish Ministry of Inclusion (inclusion.gob.es) sheet 66 and UGE page, checked 30 Dec 2026. Blue Card general and national Highly Qualified permit are both €41,356.36/year gross; reduced €33,085.09/year is Blue Card only, for qualification within 3 years or a Group 1-2 shortage occupation. Old figures €54,142 / €40,077 / €39,269.92 a year, labelled old; no 2027 Blue Card figure is invented here — the update follows the INE salary survey, expected mid-2027. SMI from 1 Jan 2027 (€1,286/month, 14 payments, €18,004/year) and Digital Nomad income (€3,000.67/month) are separate — see the dedicated Spain Digital Nomad card, Guide steps and fee route in this system. Salary amounts are gross pay your contract must give you, never an applying fee.",
    url: "https://www.inclusion.gob.es/web/migraciones/w/66.-autorizacion-inicial-de-residencia-y-trabajo-de-profesionales-altamente-cualificados",
  },
  {
    id: "spain-digital-nomad",
    title: "Spain Digital Nomad / International Teleworker (UGE + consular visa)",
    official: [
      { item: "UGE initial-application fee (exact, official UGE teleworker FAQ checked 30 Dec 2026)", amount: "€73.26 for the main applicant and each family member, paid online in advance (NRC reference) — pay only officially" },
      { item: "Consular international teleworker visa fee (applying from abroad)", amount: "Separate fee, exact amount not confirmed here — check the official Spanish consulate page for your country of residence before paying; pay only officially" },
      { item: "Digital Nomad income floor from 1 Jan 2027 — 200% of SMI (income you must earn/show, not a fee)", amount: "€3,000.67/month — SMI from 1 Jan 2027 is €1,286/month in 14 payments = €18,004/year; €18,004 x 200% / 12 months = €3,000.67/month. When SMI changes, the floor changes with it" },
      { item: "Family income addition on top of the main applicant 200% of SMI (official UGE FAQ percentages; income you must show, not a fee)", amount: "Family unit of two: at least a further 75% of SMI on top of the main 200%; each additional family member: a further +25% of SMI — never a total below the single-applicant floor; confirm the exact euro total for your family on the official page" },
    ],
    note: "Spanish Ministry of Inclusion UGE international teleworkers page and official teleworker FAQ, checked 30 Dec 2026. Remote work exclusively through computer/telematic/telecommunications systems for a company outside Spain: company real and continuous activity at least 1 year, your relationship at least 3 months, qualification or at least 3 years of professional experience. Employee: foreign company only. Self-employed professional: Spanish-company work max 20% of total professional activity, professional relationship only, never employment. Income floor €3,000.67/month from 1 Jan 2027 is tied to SMI (€1,286/month in 14 payments = €18,004/year, at 200%) and is income you earn/show, never an applying fee or agent charge. UGE initial-application fee is exactly €73.26; the consular visa fee is separate — check the official consulate page.",
    url: "https://bibliovirtual.inclusion.gob.es/web/unidadgrandesempresas/teletrabajadores",
  },
  {
    id: "italy-work",
    title: "Italy Work — EU Blue Card / Decreto Flussi 2027 quota",
    official: [
      { item: "Applying fee", amount: "Exact fee not confirmed here — check the official Italian consulate/portal page for your route before paying; pay only officially" },
      { item: "EU Blue Card salary rule — no fixed statutory amount (salary paid to you, not a fee)", amount: "Pay per applicable collective agreement and not below ISTAT average gross annual pay; current guidance about €36,278–€36,300/year, earlier about €35,500/year, changes with ISTAT data — not a flat permanent figure" },
      { item: "EU Blue Card contract / quota position", amount: "Contract at least 6 months; Blue Card is outside the Decreto Flussi quota" },
      { item: "Decreto Flussi 2027 quota (employer-led; worker does not apply directly)", amount: "165,850 entries: 76,200 non-seasonal, 89,000 seasonal, 650 self-employed — never pay for a quota slot" },
    ],
    note: "Italian Government pages, checked 30 Dec 2026. Blue Card has no fixed statutory amount: collective-agreement pay not below the ISTAT average gross annual pay, guidance about €36,278–€36,300/year (earlier about €35,500), changing with ISTAT data. Quota route is employer-led (165,850 entries in 2027) with the quota-slot scam warning: nobody can sell a slot. Salary amounts are gross pay your contract must give you, never an applying fee.",
    url: "https://www.esteri.it/en/ministero/sportello_info/domandefrequenti/sezione_visti_entrare_in_italia/",
  },
  {
    id: "portugal-work",
    title: "Portugal Work — D1 / D3 / EU Blue Card (AIMA)",
    official: [
      { item: "Applying fee", amount: "Exact fee not confirmed here — check the official Portuguese consulate page (visa) and AIMA page (residence permit) before paying; pay only officially" },
      { item: "Minimum wage — D1 floor, no salary multiple beyond it (salary paid to you, not a fee)", amount: "€920/month in 2026; €970/month from 1 Jan 2027 approved by Council of Ministers 16 Dec 2026 — confirm published decree-law/official page before relying on €970" },
      { item: "D3 highly qualified salary threshold (salary paid to you, not a fee)", amount: "1.5x national average gross salary OR 3x IAS; IAS 2026 €537.13 so 3x = €1,611.39/month in 2026 — 2027 IAS not published yet, €1,611.39 is not a 2027 floor; shortage 1.2x average OR 2x IAS" },
      { item: "EU Blue Card salary threshold — no IAS alternative (salary paid to you, not a fee)", amount: "1.5x national average, shortage 1.2x; AIMA €2,157/month, shortage €1,725.60/month, based on 2023 salary data (reference caveat) — confirm current figure officially" },
    ],
    note: "AIMA and Portuguese foreign-ministry visa portal, checked 30 Dec 2026. D1 has no multiple beyond the minimum wage; D3 has the IAS alternative, the Blue Card does not. €970 minimum wage from 1 Jan 2027 is approved (16 Dec 2026) with decree-law publication status to confirm officially; €1,611.39 is a 2026 D3 figure only. Salary amounts are gross pay your contract must give you, never an applying fee.",
    url: "https://aima.gov.pt",
  },
  {
    id: "czechia-work",
    title: "Czechia Work — Employee Card / EU Blue Card (ipc.gov.cz)",
    official: [
      { item: "Applying fee — at a Czech diplomatic mission abroad (exact, official ipc.gov.cz)", amount: "CZK 5,000 consular fee" },
      { item: "Applying fee — inside Czechia (exact, official ipc.gov.cz)", amount: "CZK 2,500 administrative fee" },
      { item: "Employee Card salary floor — minimum wage, listed vacancy, at least 15 hours/week (salary paid to you, not a fee)", amount: "CZK 22,400/month in 2026; CZK 24,900/month from 1 Jan 2027 (CZK 148.30/hour)" },
      { item: "EU Blue Card salary threshold — decisions 1 May 2026 to 30 Apr 2027 only (salary paid to you, not a fee)", amount: "CZK 73,823 gross/month (CZK 885,870/year = 1.5x announced average CZK 590,580); changes every May, decision date counts not filing; contract at least 6 months, full statutory hours" },
    ],
    note: "Czech Ministry of the Interior ipc.gov.cz, checked 30 Dec 2026. Blue Card CZK 73,823 gross/month expires for decisions after 30 Apr 2027 — April expiry matters and the decision date counts, not filing. Employee Card needs a listed vacancy and at least 15 hours/week at the minimum-wage floor. Salary amounts are gross pay your contract must give you, never an applying fee; official fees are CZK 5,000 abroad / CZK 2,500 in Czechia.",
    url: "https://ipc.gov.cz/en/visa-and-residence-permit-types/third-country-nationals/long-term-residence-permits/blue-card/?iqTabs=%7B%220%22%3A2%7D",
  },
  {
    id: "greece-work",
    title: "Greece Work — Metaklisi quota / EU Blue Card (ypergasias.gov.gr)",
    official: [
      { item: "Applying fee", amount: "Exact fee not confirmed here — check the official Greek Ministry/consulate page for your route before paying; pay only officially" },
      { item: "Minimum wage from 1 Apr 2026 — 14 payments, no change on 1 Jan 2027 (salary paid to you, not a fee)", amount: "€920/month in 14 payments = €12,880/year; no invented 2027 minimum" },
      { item: "EU Blue Card salary threshold — 1.6x average gross annual salary, contract 6+ months, valid 3 years (salary paid to you, not a fee)", amount: "At least 1.6x the average gross annual salary in Greece; portal figure €31,918.83 is labelled 2024, not a current 2027 figure — confirm current threshold officially" },
      { item: "Metaklisi quota 2026 (employer-led; worker does not apply directly)", amount: "94,240 total: 44,240 dependent, 48,000 seasonal, 2,000 highly qualified; 2027 quota not announced yet — never pay for a quota place" },
    ],
    note: "Greek Ministry of Labour (ypergasias.gov.gr) and EU Immigration Portal Greece page, checked 30 Dec 2026. Minimum wage €920/month from 1 April 2026 in 14 payments (€12,880/year), no change on 1 January 2027. Blue Card 1.6x average gross annual salary, contract at least 6 months, valid 3 years; portal €31,918.83 is a 2024 figure with that caveat, not current 2027. Metaklisi is employer/quota-led (2026 quota 94,240; 2027 not announced) with the quota scam warning: nobody can sell a place. Salary amounts are gross pay your contract must give you, never an applying fee.",
    url: "https://ypergasias.gov.gr/en/labour-relations/individual-employment-relations/work-for-third-country-nationals-in-greece",
  },
  {
    id: "malta-work",
    title: "Malta Work — Single Permit / Key Employee / Specialist / EU Blue Card (Identità)",
    official: [
      { item: "Applying fee — first-time Single Permit (exact, official Identità, checked 30 Dec 2026)", amount: "€600 current fee; renewal €150/year, change of employer €600 — pay only officially" },
      { item: "Announced fee change — NOT law yet (Parliament resumes 11 Jan 2027)", amount: "Announced €800 fee plus €400/year adult contribution — do not pay announced amounts before they become law and appear officially; current fee is €600" },
      { item: "Single Permit salary floor", amount: "No named salary floor — no fixed Single Permit salary threshold; employer offer, labour-market test and minimum wage decide" },
      { item: "Minimum wage (salary paid to you, not a fee)", amount: "€229.44/week in 2026; €239.85/week from 1 Jan 2027 (legal notice published 24 Dec 2026)" },
      { item: "Key Employee Initiative salary threshold (salary paid to you, not a fee)", amount: "At least €45,000/year gross" },
      { item: "Specialist Employee Initiative salary threshold (salary paid to you, not a fee)", amount: "At least €30,000/year gross, with MQF Level 6+ related qualification or lower related qualification plus 3 years' relevant experience" },
      { item: "EU Blue Card salary threshold — 1.5x average (salary paid to you, not a fee)", amount: "At least 1.5x the average gross annual salary; Identità publishes no euro amount, portal €34,956 is 2024-based — not a fixed 2027 figure" },
    ],
    note: "Identità Malta (identita.gov.mt), checked 30 Dec 2026. Single Permit has no named salary floor; minimum wage €229.44/week in 2026 and €239.85/week from 1 January 2027 (legal notice 24 December 2026). Key Employee €45,000/year, Specialist €30,000/year. Blue Card 1.5x average with no Identità euro amount; portal €34,956 is 2024-based. Current fee €600; announced €800 plus €400/year adult contribution is not law yet (Parliament resumes 11 January 2027). Salary amounts are gross pay your contract must give you, never an applying fee.",
    url: "https://identita.gov.mt/working-residing-in-malta/",
  },
  {
    id: "hungary-work",
    title: "Hungary Work — EU Blue Card / ordinary employment permit (OIF)",
    official: [
      { item: "Applying fee — residence permit + entry visa at a diplomatic mission/consular post (exact, official OIF)", amount: "EUR 110 — pay only officially" },
      { item: "Applying fee — EU Blue Card in Hungary (exact, official OIF)", amount: "HUF 39,000 in person; HUF 26,000 via Enter Hungary — pay only officially" },
      { item: "EU Blue Card salary threshold from 1 Jan 2027 — contract 6+ months (salary paid to you, not a fee)", amount: "At least HUF 1,091,244/month gross; listed health occupations HUF 872,995/month; applies to cards valid in 2027 and 2026-filed cases decided in 2027" },
      { item: "Old Blue Card salary figures — 2026, labelled old (salary paid to you, not a fee)", amount: "HUF 1,001,048/month; listed health HUF 800,838/month (old — do not plan a 2027 case on these)" },
      { item: "Minimum wage / guaranteed wage minimum from 1 Jan 2027 (salary paid to you, not a fee)", amount: "HUF 347,000/month minimum wage; HUF 396,000/month guaranteed wage minimum" },
      { item: "Ordinary employment route citizenship rule + quota", amount: "Only citizens of Armenia, Georgia and the Philippines — Pakistan is NOT eligible; guest-worker route closed to new applicants from 6 Jun 2026; 2027 quota 10,000 including extensions — never pay for a quota place" },
    ],
    note: "OIF (oif.gov.hu), checked 30 Dec 2026. Blue Card HUF 1,091,244/month from 1 January 2027 (listed health HUF 872,995/month), contract at least 6 months, applying to cards valid in 2027 and 2026-filed cases decided in 2027; 2026 figures HUF 1,001,048 / HUF 800,838 are old. Minimum wage HUF 347,000/month, guaranteed HUF 396,000/month. Ordinary route only Armenia/Georgia/Philippines — Pakistan not eligible, guest-worker closed to new applicants from 6 June 2026, 2027 quota 10,000 including extensions. Hungary Study is separate and unchanged. Salary amounts are gross pay your contract must give you, never an applying fee.",
    url: "https://oif.gov.hu/en/residence-permit-for-the-purpose-of-employment",
  },
  {
    id: "romania-work-visa",
    title: "Romania Work — WorkinRomania D/AM1 / D/AM2 (workinromania.gov.ro)",
    official: [
      { item: "Applying fee", amount: "Exact fee not confirmed here — check the official WorkinRomania/consulate page for your route before paying; pay only officially" },
      { item: "Minimum wage from 1 Jul 2026, same on 1 Jan 2027 (salary paid to you, not a fee)", amount: "RON 4,325/month — no invented rise on 1 Jan 2027" },
      { item: "D/AM1 / EU Blue Card salary floor — average gross wage (salary paid to you, not a fee)", amount: "RON 9,192/month for 2026; a 2027 figure RON 9,649/month is not shown as in force without published-law confirmation" },
      { item: "D/AM2 shortage list + quota (employer/agency files; worker does not file directly)", amount: "372 shortage occupations; 2026 quota 90,000; 2027 quota 80,000 is a draft only, not adopted or settled — never pay for a quota slot" },
    ],
    note: "WorkinRomania.gov.ro official pages, checked 31 Dec 2026. Aviz de muncă ended 27 April 2026 under Ordinance 32/2026. D/AM1 highly qualified 6+ months at the average-gross floor (RON 9,192/month in 2026; RON 9,649 for 2027 not in force without published-law confirmation). D/AM2 permanent/seasonal only for the 372-occupation shortage list inside the quota (2026: 90,000; 2027: 80,000 draft only). Minimum wage RON 4,325/month from 1 July 2026, same 1 January 2027. Employer/agency files; quota-slot scam warning. Salary amounts are gross pay your contract must give you, never an applying fee.",
    url: "https://workinromania.gov.ro/workinro/default/vize-si-sedere?lang=en",
  },
  {
    id: "croatia-work-permit",
    title: "Croatia Work — stay and work permit / EU Blue Card (mup.gov.hr)",
    official: [
      { item: "Applying fee — granted stay and work permit (exact, official mup.gov.hr)", amount: "€74.32 — pay only officially" },
      { item: "Biometric residence permit (exact, official mup.gov.hr)", amount: "€31.85 regular procedure; €59.73 accelerated; plus €9.29 issuance fee" },
      { item: "Minimum wage (salary paid to you, not a fee)", amount: "€1,050/month in 2026; €1,130/month from 1 Jan 2027; night/Sunday/overtime supplements do not count toward it; a sector agreement can set a higher floor" },
      { item: "EU Blue Card salary threshold — 1.5x previous year's average, contract 6+ months, no HZZ test (salary paid to you, not a fee)", amount: "€3,024/month dated 2026 reference; €2,419.20/month if qualification within the last 3 years; no invented 2027 figure" },
      { item: "Ordinary permit labour-market test", amount: "Usually requires the HZZ labour-market test and Employment Service opinion" },
    ],
    note: "Croatian Ministry of the Interior (mup.gov.hr), checked 31 Dec 2026. Minimum wage €1,050/month rising to €1,130/month on 1 January 2027, night/Sunday/overtime excluded, sector agreement may set higher. Ordinary permit usually needs the HZZ labour-market test. Blue Card: no test, contract at least 6 months, 1.5x previous year's average — €3,024/month dated 2026 reference, €2,419.20/month recent qualification, no invented 2027 figure. Fees exact: €74.32 + €31.85 (€59.73 accelerated) + €9.29. Salary amounts are gross pay your contract must give you, never an applying fee.",
    url: "https://mup.gov.hr/aliens-281621/stay-and-work/281663",
  },
  {
    id: "lithuania-work",
    title: "Lithuania Work — temporary residence for work / EU Blue Card (Migration Department)",
    official: [
      { item: "Applying fee — EU Blue Card (exact, EU Immigration Portal)", amount: "€160 initial/renewal/replacement; €320 express — pay only officially. Ordinary-route fee: check official MIGRIS page" },
      { item: "Minimum wage from 1 Jan 2027 (salary paid to you, not a fee)", amount: "€1,245/month (€7.61/hour) — alone it does not satisfy the immigration tests" },
      { item: "Ordinary route tests + quota (salary paid to you, not a fee)", amount: "2027 quota 25,500 (2026 exhausted September 2026); matching qualification OR 1 year experience in last 3 years OR pay €2,411.40/month; after quota exhaustion €2,893.68/month, listed shortage 1x average €2,411.40/month" },
      { item: "EU Blue Card salary threshold — outside quota, contract 6+ months (salary paid to you, not a fee)", amount: "€3,617.10/month; listed shortage €2,893.68/month; May 2026 average figures, change spring 2027 — not fixed 2027 figures" },
    ],
    note: "EU Immigration Portal Lithuania page checked 31 Dec 2026, with May 2026 average figures. Minimum wage €1,245/month (€7.61/hour) from 1 January 2027 alone does not satisfy the tests. 2027 quota 25,500, 2026 exhausted September 2026. Ordinary: matching qualification or 1 year experience in 3 years or pay €2,411.40/month; post-quota €2,893.68/month, listed shortage 1x average. Blue Card outside quota €3,617.10/month, shortage €2,893.68/month, contract 6+ months. Average figures change spring 2027, not fixed 2027. Salary amounts are gross pay your contract must give you, never an applying fee; never pay for a quota place.",
    url: "https://home-affairs.ec.europa.eu/policies/migration-and-asylum/eu-immigration-portal/eu-blue-card/eu-blue-card-lithuania_en",
  },
  {
    id: "bulgaria-work",
    title: "Bulgaria Work — Single Permit / EU Blue Card (EU Immigration Portal)",
    official: [
      { item: "Applying fee — EU Blue Card (exact, EU Immigration Portal, checked 31 Dec 2026)", amount: "\u20ac55 initial/renewal/replacement; express issuance \u20ac45 (10 working days) or \u20ac112 (3 working days) — pay only officially" },
      { item: "Applying fee — Single Permit", amount: "Exact fee not confirmed here — check the official Bulgarian page before paying; pay only officially" },
      { item: "Minimum wage (salary paid to you, not a fee)", amount: "\u20ac620.20/month in 2026; \u20ac660/month from 1 Jan 2027" },
      { item: "Single Permit labour-market test + headcount quota (employer-led, up to 3 years)", amount: "Third-country staff over previous 12 months max 20% of average headcount, 35% for SMEs — never pay for a quota place" },
      { item: "EU Blue Card salary threshold — 1.5x national average, contract 6+ months, outside quota (salary paid to you, not a fee)", amount: "Formula, not a fixed permanent euro amount; nearby indicative estimate about \u20ac2,120/month in December 2026 only — not a fixed 2027 figure" },
    ],
    note: "EU Immigration Portal Bulgaria pages, checked 31 Dec 2026. Minimum wage \u20ac620.20/month to \u20ac660/month on 1 January 2027. Single Permit employer-led with labour-market test and 20%/35% headcount quota, up to 3 years. Blue Card outside quota, contract at least 6 months, salary at least 1.5x national average gross wage — formula, about \u20ac2,120/month December 2026 estimate, not fixed 2027. Blue Card fee \u20ac55 exact; Single Permit fee check official. Salary amounts are gross pay your contract must give you, never an applying fee; quota scam warning.",
    url: "https://home-affairs.ec.europa.eu/policies/migration-and-asylum/eu-immigration-portal/employed-worker-bulgaria_en",
  },
  {
    id: "estonia-work",
    title: "Estonia Work — residence permit for employment / EU Blue Card (politsei.ee)",
    official: [
      { item: "Applying fee — temporary residence permit for employment (exact, official politsei.ee)", amount: "\u20ac250 in Estonia; \u20ac280 at a foreign representation — pay only officially" },
      { item: "Ordinary salary floor — average gross wage (salary paid to you, not a fee)", amount: "\u20ac2,092/month for applications accepted 5 Mar 2026 to Mar 2027; resets Mar 2027" },
      { item: "EU Blue Card salary threshold — outside quota, contract 6+ months (salary paid to you, not a fee)", amount: "1.5x average = \u20ac3,138/month; listed occupations 1.24x = \u20ac2,594/month; same window to Mar 2027" },
      { item: "Labour-shortage route from 1 Jan 2027 — listed industries (salary paid to you, not a fee)", amount: "0.8x average = \u20ac1,674/month, cap 2,569 — cap and sector list draft/proposed, not settled; check official final before relying on it" },
      { item: "Minimum wage — separate from permit salary rule (salary paid to you, not a fee)", amount: "\u20ac946/month in late 2026; \u20ac997/month from 1 Jan 2027 — alone it does not meet the \u20ac2,092 permit floor; do not mix them" },
    ],
    note: "Police and Border Guard Board (politsei.ee) salary table and state-fee page, checked 31 Dec 2026. Ordinary floor \u20ac2,092/month (5 March 2026 to March 2027, resets March 2027). Blue Card outside quota \u20ac3,138/month, listed \u20ac2,594/month, contract 6+ months. Shortage route from 1 January 2027 at 0.8x \u20ac1,674/month, cap 2,569, listed industries — draft/proposed cap/list, not settled, official final check warning. Minimum wage separate. Fee \u20ac250/\u20ac280 exact. Salary amounts are gross pay, never an applying fee; quota/cap scam warning.",
    url: "https://www.politsei.ee/en/instructions/residence-permit-for-employment",
  },
  {
    id: "slovakia-work",
    title: "Slovakia Work — temporary residence for employment / EU Blue Card (mic.iom.sk)",
    official: [
      { item: "Applying fee — EU Blue Card (exact, official mic.iom.sk / EU Immigration Portal)", amount: "\u20ac250, plus residence-card issue/delivery \u20ac10 (30 days) or \u20ac39 (2 working days) — pay only officially" },
      { item: "Minimum wage (salary paid to you, not a fee)", amount: "\u20ac915/month in 2026; \u20ac972/month in 2027" },
      { item: "EU Blue Card salary threshold — 1.2x previous-year average, contract 6+ months, card up to 5 years (salary paid to you, not a fee)", amount: "2026 applications: base \u20ac1,620, floor \u20ac1,944/month, recent graduate (degree within 3 years, 1.0x) \u20ac1,620/month" },
      { item: "EU Blue Card 2027 applications — interim only (salary paid to you, not a fee)", amount: "Base is 2026 average (first-three-quarters average until full-year publication); interim \u20ac1,994.40/month, graduate \u20ac1,662/month — interim, not confirmed final without official confirmation" },
      { item: "Ordinary vacancy confirmations — possible yearly maximum from 1 Jan 2027", amount: "Government may set a yearly maximum; no maximum published — no invented quota. Blue Card outside any such cap — never pay for a confirmation place" },
    ],
    note: "IOM Migration Information Centre Slovakia (mic.iom.sk) and EU Immigration Portal, checked 31 Dec 2026. Slovakia Study NSP is separate. Minimum wage \u20ac915/month to \u20ac972/month in 2027. Blue Card 1.2x previous-year average (graduate 1.0x), contract 6+ months, card up to 5 years, fee \u20ac250 exact plus \u20ac10/\u20ac39 card. 2026 floor \u20ac1,944 (graduate \u20ac1,620); 2027 interim \u20ac1,994.40 (graduate \u20ac1,662) not confirmed final. Possible yearly maximum on ordinary confirmations from 1 January 2027, none published; Blue Card outside cap. Salary amounts are gross pay, never an applying fee.",
    url: "https://mic.iom.sk/en/residence/temporary-residence/983-temporary-residence-employment.html",
  },
  {
    id: "cyprus-work",
    title: "Cyprus Work — general permit / BFU highly-paid / EU Blue Card (gov.cy)",
    official: [
      { item: "Applying fee — general permit entry + residence/work permit (exact, official gov.cy GEN page)", amount: "€120; issuance/renewal €130; first aliens-registry registration €70 — pay only officially" },
      { item: "Applying fee — EU Blue Card / BFU route", amount: "Exact fee not confirmed here — check the official gov.cy page for your route before paying; pay only officially" },
      { item: "Minimum wage (salary paid to you, not a fee)", amount: "€979/month on hiring; €1,088/month after 6 months with the same employer" },
      { item: "BFU highly-paid route — registered company, no labour-market test (salary paid to you, not a fee)", amount: "At least €2,500/month, contract at least 2 years; €2,000/month renewal grace ended 31 Dec 2026" },
      { item: "EU Blue Card — ICT / pharmaceutical research / maritime only, other sectors quota zero (salary paid to you, not a fee)", amount: "At least €43,632/year, decree-set not permanently fixed; contract 6+ months; complete applications examined within 90 days" },
    ],
    note: "Cyprus Migration Department (gov.cy) GEN and EU Blue Card pages, checked 31 Dec 2026. Republic of Cyprus only — north not covered, Cyprus is not in Schengen. Minimum wage €979/month on hiring, €1,088/month after 6 months. General permit employer-led with labour-market test, fees €120/€130/€70 exact. BFU highly-paid €2,500/month, contract 2+ years, no labour test, €2,000 grace ended 31 December 2026. Blue Card three sectors only (other sectors quota zero), €43,632/year decree-set, contract 6+ months, decision 90 days. Salary amounts are gross pay, never an applying fee; sector/quota scam warning.",
    url: "https://www.gov.cy/mip-md/en/documents/remunerated-employment-single-permit-gen/",
  },
  {
    id: "latvia-work",
    title: "Latvia Work — temporary residence for employment / EU Blue Card (pmlp.gov.lv)",
    official: [
      { item: "Applying fee — ordinary residence-permit review (exact, official pmlp.gov.lv)", amount: "€160 within 30 days; €280 within 10 working days; €560 within 5 working days — pay only officially" },
      { item: "Applying fee — EU Blue Card review (exact, official pmlp.gov.lv)", amount: "€160 within 10 working days; €280 within 5 working days — pay only officially" },
      { item: "Minimum wage — not the permit floor (salary paid to you, not a fee)", amount: "€780/month; alone it does not qualify you for a permit" },
      { item: "Ordinary permit — up to 1 year, NVA vacancy test (salary paid to you, not a fee)", amount: "Sector average or sectoral general-agreement minimum; at least €1,815/month where the sector average is above the national average" },
      { item: "EU Blue Card — 2 years, no NVA opinion (salary paid to you, not a fee)", amount: "€2,723/month (1.5x previous-year average); shortage speciality €2,178/month (1.2x); from 1 Apr 2026, resets every 1 Apr — no invented 2027 figure" },
    ],
    note: "Office of Citizenship and Migration Affairs (pmlp.gov.lv) and Ministry of Welfare (lm.gov.lv), checked 31 Dec 2026. Minimum wage €780/month is not the permit floor. Ordinary permit up to 1 year with NVA vacancy test, sector pay rule at least €1,815/month where it applies, fees €160/€280/€560 exact. Blue Card 2 years, €2,723/month (shortage €2,178/month) from 1 April 2026 resetting every 1 April, no NVA opinion, fees €160/€280 exact. Confirm the competent Latvian mission for your residence officially before paying/travelling. Salary amounts are gross pay, never an applying fee.",
    url: "https://www.pmlp.gov.lv/en/employment-foreigners",
  },
  {
    id: "slovenia-work",
    title: "Slovenia Work — single permit / EU Blue Card (Infotujci)",
    official: [
      { item: "Applying fee — single permit / Blue Card (exact, checked 31 Dec 2026)", amount: "€70 at an administrative unit in Slovenia; €102 at an embassy abroad; plus residence card €15.47 — pay only officially" },
      { item: "Minimum wage (salary paid to you, not a fee)", amount: "€1,481.88/month in 2026; no invented 2027 figure" },
      { item: "Single permit — ESS consent mandatory, labour test normally", amount: "First permit contract length up to 2 years, renewal up to 3 years; shortage-exemption decree ran to 31 Dec 2026, not current for 2027 until renewal confirmed" },
      { item: "EU Blue Card salary — average gross salary itself, contract 6+ months, ESS check applies (salary paid to you, not a fee)", amount: "About €2,536/month on the dated 2025 average — dated label, confirm the current published average officially" },
    ],
    note: "Infotujci single-permit page and EU Immigration Portal Slovenia Blue Card page, checked 31 Dec 2026. Employer with a named job first; ESS consent mandatory, labour test normally; first permit up to 2 years, renewal up to 3 years. Minimum wage €1,481.88/month in 2026, no invented 2027 figure. Shortage exemption decree to 31 December 2026 only until renewal confirmed. Blue Card at the average gross salary itself, about €2,536/month dated 2025 average, contract 6+ months, ESS check applies. Fees €70/€102 + card €15.47 exact. Salary amounts are gross pay, never an applying fee; no-contract permit scam warning.",
    url: "https://infotujci.si/en/vsebina/drzavljani-izven-eu/temporary-residence-permit/based-on-employment/enotno-dovoljenje-za-prebivanje-in-delo-drzavljanov-tretjih-drzav/",
  },
  {
    id: "finland-study-permit",
    title: "Finland Residence Permit for Studies (Migri)",
    official: [
      { item: "First residence permit for studies — online fee from 1 Jan 2027", amount: "€670 online (was €600); applications pending before 1 Jan 2027 stay on the old €600 online fee" },
    ],
    note: "Finnish Immigration Service (Migri), checked 29 Dec 2026. First study-permit fee €670 online from 1 Jan 2027 (was €600); applications pending before 1 Jan 2027 stay on the old fee. Pay only in Enter Finland / officially — Migri does not start processing before payment. Tuition and living-cost proof are separate from this processing fee; confirm them on your institution's official page and the Migri studies page.",
    url: "https://migri.fi/en/residence-permit-application-for-studies",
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
 *  the next day is -1 (passed). This plain-date rule is ONLY for
 *  listings whose official page states no exact time/zone. Where an
 *  exact official cutoff instant is verified (deadlineCutoffAt),
 *  the listing-aware helpers below compare instants instead, so
 *  the user's local calendar date never closes a European-time
 *  deadline hours early (or keeps it open hours late). */
export function daysUntil(iso: string | null, now: Date = new Date()): number | null {
  if (!iso) return null;
  const t = new Date(`${iso}T00:00:00`).getTime();
  if (Number.isNaN(t)) return null;
  const today = new Date(now); today.setHours(0, 0, 0, 0);
  return Math.round((t - today.getTime()) / 86400000);
}
export function isExpired(iso: string | null, now: Date = new Date()): boolean {
  const d = daysUntil(iso, now);
  return d !== null && d < 0;
}

/* ---------- explicit cutoff instants (1 Jan 2027 timezone fix) ---------- */

/** Has an explicit exclusive cutoff instant passed? Invalid/absent
 *  instants never count as passed — the plain-date rule decides. */
export function cutoffPassed(cutoffAt: string | null | undefined, now: Date = new Date()): boolean {
  if (!cutoffAt) return false;
  const t = Date.parse(cutoffAt);
  return !Number.isNaN(t) && now.getTime() >= t;
}
/** The stored deadline has passed: by its explicit latest stated
 *  official cutoff instant where one is verified, else by the
 *  plain calendar-date rule. */
export function listingDeadlinePassed(
  s: Pick<StudyListing, "deadline" | "deadlineCutoffAt">, now: Date = new Date(),
): boolean {
  return s.deadlineCutoffAt ? cutoffPassed(s.deadlineCutoffAt, now) : isExpired(s.deadline, now);
}
/** The later group's deadline has passed (same rule). */
export function laterDeadlinePassed(
  s: Pick<StudyListing, "laterDeadline" | "laterDeadlineCutoffAt">, now: Date = new Date(),
): boolean {
  return s.laterDeadlineCutoffAt
    ? cutoffPassed(s.laterDeadlineCutoffAt, now)
    : isExpired(s.laterDeadline ?? null, now);
}
/** The next round's deadline has passed (same rule). */
export function nextRoundPassed(
  s: Pick<StudyListing, "nextRoundDeadline" | "nextRoundCutoffAt">, now: Date = new Date(),
): boolean {
  return s.nextRoundCutoffAt
    ? cutoffPassed(s.nextRoundCutoffAt, now)
    : isExpired(s.nextRoundDeadline ?? null, now);
}
/** Calendar days to a deadline, cutoff-aware: with an explicit
 *  cutoff the count points at the user's local date of the last
 *  open moment (cutoff minus 1ms), so on 1 Jan in Pakistan a
 *  31 Dec 23:59 CET deadline reads 0 days (closing now), never
 *  -1/CLOSED, while it is still before the cutoff instant.
 *  Returns -1 once the cutoff instant itself has passed. */
export function daysUntilCutoff(
  iso: string | null | undefined, cutoffAt: string | null | undefined, now: Date = new Date(),
): number | null {
  if (cutoffAt) {
    const t = Date.parse(cutoffAt);
    if (!Number.isNaN(t)) {
      if (now.getTime() >= t) return -1;
      const lastOpen = new Date(t - 1); lastOpen.setHours(0, 0, 0, 0);
      const today = new Date(now); today.setHours(0, 0, 0, 0);
      return Math.round((lastOpen.getTime() - today.getTime()) / 86400000);
    }
  }
  return daysUntil(iso ?? null, now);
}

/** Split-deadline listings (31 Dec 2026 year-transition fix): the
 *  stored deadline has passed but a later group is still open
 *  (EMLE European applicants to 15 Jan 2027). The listing must not
 *  read CLOSED for that group, and must not read open for the
 *  group whose date has passed. Cutoff-aware: EMLE only switches
 *  to European-only wording after the latest stated non-European
 *  cutoff instant (23:59 CET, 31 Dec 2026) has passed. */
export function laterDeadlineOpen(s: StudyListing, now: Date = new Date()): boolean {
  return listingDeadlinePassed(s, now) && !!s.laterDeadline && !laterDeadlinePassed(s, now);
}
/** Every stated deadline for this listing has passed. */
export function isFullyExpired(s: StudyListing, now: Date = new Date()): boolean {
  return listingDeadlinePassed(s, now) && !laterDeadlineOpen(s, now);
}
/** The deadline a countdown should point at today: the later
 *  group's date once the first date has passed, else the stored
 *  deadline. */
export function effectiveDeadline(s: StudyListing, now: Date = new Date()): string | null {
  return laterDeadlineOpen(s, now) ? (s.laterDeadline ?? s.deadline) : s.deadline;
}
/** Explicit cutoff instant for the deadline effectiveDeadline()
 *  points at (null = no exact official time/zone verified). */
export function effectiveCutoffAt(s: StudyListing, now: Date = new Date()): string | null {
  return laterDeadlineOpen(s, now)
    ? (s.laterDeadlineCutoffAt ?? null)
    : (s.deadlineCutoffAt ?? null);
}
/** Days left to the effective deadline, cutoff-aware (0 = closing
 *  now/today in absolute time, -1 = cutoff instant passed). */
export function effectiveDaysLeft(s: StudyListing, now: Date = new Date()): number | null {
  return daysUntilCutoff(effectiveDeadline(s, now), effectiveCutoffAt(s, now), now);
}
/** Conflicting-official-times phase note: the earliest stated
 *  cutoff has passed but the latest stated cutoff has not yet
 *  passed in absolute time. The listing must not read CLOSED yet,
 *  and must not promise the portal is still open either. */
export function cutoffPhaseNote(s: StudyListing, now: Date = new Date()): string | undefined {
  const later = laterDeadlineOpen(s, now);
  const earliest = later ? s.laterDeadlineEarliestCutoffAt : s.deadlineEarliestCutoffAt;
  const latest = later ? s.laterDeadlineCutoffAt : s.deadlineCutoffAt;
  if (!earliest || !latest) return undefined;
  if (!cutoffPassed(earliest, now) || cutoffPassed(latest, now)) return undefined;
  return "Time check: the earliest stated official cutoff has already passed, but the latest stated official cutoff has not yet passed. The portal may already be closed — open the official page NOW and submit immediately only if it still accepts your application. Do not rely on the remaining time, and never pay anyone claiming late entry.";
}
/** Warning as displayed today: after the stored deadline passes,
 *  the after-deadline wording replaces any "CLOSING TODAY / submit
 *  now" text so no surface keeps urging a closed application.
 *  Between conflicting earliest/latest cutoffs the phase note is
 *  appended so neither CLOSED nor a false promise is shown. */
export function displayWarning(s: StudyListing, now: Date = new Date()): string | undefined {
  const base = listingDeadlinePassed(s, now) && s.afterDeadlineWarning ? s.afterDeadlineWarning : s.warning;
  const phase = cutoffPhaseNote(s, now);
  if (!phase) return base;
  return base ? `${base} ${phase}` : phase;
}
/** Deadline detail as displayed today (same rule as the warning). */
export function displayDeadlineNote(s: StudyListing, now: Date = new Date()): string {
  return listingDeadlinePassed(s, now) && s.afterDeadlineNote ? s.afterDeadlineNote : s.deadlineNote;
}

export type EffectiveStatus = "open" | "upcoming" | "closed" | "discontinued" | "not-open-pakistan" | "unconfirmed";
/** The status every screen must display. A passed stated deadline is ALWAYS
 *  CLOSED, even if the stored status still says open — where an exact
 *  official cutoff instant is verified, "passed" means that instant
 *  (latest stated, if official times conflict), never the user's
 *  local calendar date. The two permanent warnings keep their
 *  stronger label after a date passes: a programme that has been
 *  discontinued, and a route Pakistan is not eligible for. No
 *  confirmed deadline and no stored status = "unconfirmed" (say so; never
 *  imply open). */
export function effectiveStatus(s: StudyListing, now: Date = new Date()): EffectiveStatus {
  if (s.status === "discontinued" || s.status === "not-open-pakistan") return s.status;
  if (isFullyExpired(s, now)) return "closed";
  // First group's date passed, later group still open: still open,
  // with the after-deadline wording naming who can still apply.
  if (laterDeadlineOpen(s, now) && (!s.status || s.status === "open")) return "open";
  if (s.status) return s.status;
  return s.deadline ? "open" : "unconfirmed";
}
/** Title as displayed: a passed deadline strips any "— OPEN…" claim. */
/** Short card title + separate detail (28 Dec 2026 audit): long
 *  catalogue titles split at the first " — " so cards stay scannable;
 *  the detail part renders as its own line, never lost. */
export function shortTitle(s: StudyListing, now: Date = new Date()): string {
  return displayTitle(s, now).split(" — ")[0] ?? displayTitle(s, now);
}
export function titleDetail(s: StudyListing, now: Date = new Date()): string {
  const parts = displayTitle(s, now).split(" — ");
  return parts.length > 1 ? parts.slice(1).join(" — ") : "";
}
export function displayTitle(s: StudyListing, now: Date = new Date()): string {
  if (!listingDeadlinePassed(s, now)) {
    // Still before the explicit cutoff instant, but the user's
    // local date is already past the stated deadline date (east of
    // Europe): "CLOSING TODAY" would name the wrong local day, so
    // say CLOSING NOW and let the exact cutoff label carry the time.
    if (s.deadlineCutoffAt && isExpired(s.deadline, now)) {
      return s.title.replace(/CLOSING TODAY/i, "CLOSING NOW");
    }
    return s.title;
  }
  // Strip the stale claim segment ("— OPEN…", "— CLOSING TODAY…",
  // "— NEW — CLOSING…") so a passed deadline never keeps urging
  // applications; the dated facts stay in the deadline detail.
  const base = s.title.replace(/\s*[—-]\s*(?:NEW\s*[—-]\s*)?(?:OPEN|CLOSING TODAY|CLOSING|UPCOMING)\b.*$/i, "");
  if (laterDeadlineOpen(s, now)) {
    return `${base} — ${s.laterDeadlineLabel ?? "later deadline still open — check the official page for who can still apply"}`;
  }
  if (/closed/i.test(s.title) && !/closing today/i.test(s.title)) return s.title;
  // Auto-CLOSED on every surface once the exact official cutoff
  // passes (1 Jan 2027 rule): name the cutoff instant in its own
  // official zone and in PKT, so the title alone can never read
  // as open.
  const cutoff = s.laterDeadlineCutoffAt ?? s.deadlineCutoffAt;
  const label = cutoff ? cutoffClosedLabel(cutoff) : null;
  if (label) return `${base} — CLOSED (${label} — do not apply or pay)`;
  return `${base} — CLOSED (deadline passed — do not apply or pay)`;
}
/** "call closed 1 Jan 2027 00:00 CET / 1 Jan 2027 04:00 PKT" for an
 *  explicit cutoff instant. The first timestamp uses the offset
 *  stored in the ISO string itself — that offset IS the official
 *  zone the page stated (+01:00 CET, +00:00 UK time, +05:00 PKT) —
 *  never a conversion into some other zone presented as official. */
export function cutoffClosedLabel(cutoffAt: string): string | null {
  const at = new Date(cutoffAt);
  if (Number.isNaN(at.getTime())) return null;
  const m = cutoffAt.match(/([+-])(\d{2}):(\d{2})$/);
  const offsetMin = m ? (m[1] === "-" ? -1 : 1) * (Number(m[2]) * 60 + Number(m[3])) : 0;
  const zoneLabel = offsetMin === 60 ? "CET" : offsetMin === 120 ? "CEST"
    : offsetMin === 0 ? "UK time" : offsetMin === 300 ? "PKT"
    : `GMT${offsetMin >= 0 ? "+" : "−"}${Math.abs(offsetMin) / 60}`;
  const fmt = (mins: number) => new Date(at.getTime() + mins * 60000).toLocaleString("en-GB", {
    timeZone: "UTC", day: "numeric", month: "short", year: "numeric",
    hour: "2-digit", minute: "2-digit", hour12: false,
  }).replace(",", "");
  return offsetMin === 300
    ? `call closed ${fmt(300)} PKT`
    : `call closed ${fmt(offsetMin)} ${zoneLabel} / ${fmt(300)} PKT`;
}
/** Near-deadline sort key: future deadlines first (soonest first), then
 *  no-confirmed-deadline, then already-passed deadlines last. Passed
 *  deadlines are never "near" and never sort to the top. Cutoff-aware
 *  where the caller passes the full listing. */
export function deadlineSortKey(
  s: {
    deadline: string | null; status?: string; laterDeadline?: string;
    deadlineCutoffAt?: string; laterDeadlineCutoffAt?: string;
  },
  now: Date = new Date(),
): number {
  // Split deadline: once the first date passes, sort by the later
  // group's still-open date, never as already-passed.
  const firstPassed = s.deadlineCutoffAt
    ? cutoffPassed(s.deadlineCutoffAt, now)
    : isExpired(s.deadline, now);
  const laterPassed = s.laterDeadlineCutoffAt
    ? cutoffPassed(s.laterDeadlineCutoffAt, now)
    : isExpired(s.laterDeadline ?? null, now);
  const laterOpen = firstPassed && !!s.laterDeadline && !laterPassed;
  const d = laterOpen
    ? daysUntilCutoff(s.laterDeadline ?? s.deadline, s.laterDeadlineCutoffAt, now)
    : daysUntilCutoff(s.deadline, s.deadlineCutoffAt, now);
  if (d !== null && d < 0) return 40000 - d; // passed: always last
  if (!laterOpen && (s.status === "closed" || s.status === "discontinued" || s.status === "upcoming" || s.status === "not-open-pakistan"))
    return 30000 + (d ?? 5000); // not open now: never near-deadline
  if (d === null) return 10000; // deadline not confirmed
  return d;
}

export interface ClosingSoonItem {
  s: StudyListing;
  date: string;
  days: number;
  usingRound: boolean;
  usingLater: boolean;
  priority: number;
  /** Explicit exclusive cutoff instant for `date`, where the
   *  official page states an exact time/zone — the card counts
   *  down to this instant in the final 24 hours. */
  cutoffAt: string | null;
}
/** Home Closing Soon selection (one place): open listings whose
 *  nearest actionable deadline is 0–30 days away, soonest first.
 *  The nearest date is a verified next round when one is still
 *  ahead (KAUST Round 2), else the stored deadline, else — once
 *  that passes — a later group's still-open deadline (EMLE
 *  European). Cutoff-aware (1 Jan 2027 timezone fix): where an
 *  exact official cutoff instant is verified, a listing stays on
 *  the strip until that instant passes in absolute time — never
 *  dropped at the user's local midnight east of Europe, and
 *  never kept after the instant for a user west of Europe. A
 *  listing 31 days out (GLODEP on 31 Dec 2026) stays out and
 *  enters by itself the next day at 30 days. */
export function closingSoonListings(now: Date = new Date()): ClosingSoonItem[] {
  return STUDY
    .filter((s) => effectiveStatus(s, now) === "open" && (!s.deadlineChipLabel || s.nextRoundDeadline || (s.closingSoonInclude && s.closingSoonWarning)))
    .map((s): ClosingSoonItem | null => {
      if (s.nextRoundDeadline && !nextRoundPassed(s, now)) {
        const roundDays = daysUntilCutoff(s.nextRoundDeadline, s.nextRoundCutoffAt, now);
        if (roundDays !== null && roundDays >= 0) {
          return { s, date: s.nextRoundDeadline, days: roundDays, usingRound: true, usingLater: false, priority: s.closingSoonPriority ?? 99, cutoffAt: s.nextRoundCutoffAt ?? null };
        }
      }
      if (laterDeadlineOpen(s, now) && s.laterDeadline) {
        const days = daysUntilCutoff(s.laterDeadline, s.laterDeadlineCutoffAt, now);
        return days === null ? null
          : { s, date: s.laterDeadline, days, usingRound: false, usingLater: true, priority: s.laterClosingSoonPriority ?? 99, cutoffAt: s.laterDeadlineCutoffAt ?? null };
      }
      const days = daysUntilCutoff(s.deadline, s.deadlineCutoffAt, now);
      return s.deadline && days !== null
        ? { s, date: s.deadline, days, usingRound: false, usingLater: false, priority: s.closingSoonPriority ?? 99, cutoffAt: s.deadlineCutoffAt ?? null }
        : null;
    })
    .filter((x): x is ClosingSoonItem => x !== null && x.days >= 0 && x.days <= 30)
    .sort((a, b) => {
      const aCut = a.cutoffAt ? Date.parse(a.cutoffAt) : Number.POSITIVE_INFINITY;
      const bCut = b.cutoffAt ? Date.parse(b.cutoffAt) : Number.POSITIVE_INFINITY;
      return a.days - b.days
        || (aCut === bCut ? 0 : aCut - bCut)
        || a.date.localeCompare(b.date)
        || a.priority - b.priority;
    });
}
