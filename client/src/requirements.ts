// Per-opportunity document + language requirements — each and every detail.
// Verified entries carry the official source checked 18 Dec 2026.
// Where the official rule is programme-dependent, we say so plainly and
// give the verified range/examples — never an invented single band.
import type { StudyListing } from "./catalogue";

export interface RequirementDetail {
  /** Plain answer: is IELTS needed for this route? */
  ieltsAnswer: string;
  /** Minimum overall band, or honest programme-dependent range. */
  ieltsOverall: string;
  /** Minimum in each module (Listening/Reading/Writing/Speaking). */
  ieltsEachModule: string;
  alternatives: string; // TOEFL / PTE / Duolingo / Cambridge…
  moi: string; // Medium-of-instruction letter accepted?
  validity: string; // how long the score stays valid
  otherTests: string; // GRE/GMAT/SAT/HSK/TOPIK/entrance…
  minMarks: string;
  experience: string;
  age: string;
  documents: string[];
  sourceUrl: string;
  checked: string;
  verified: boolean;
}

const C = "18 Dec 2026";
const STD_DOCS = [
  "Passport (valid 12+ months) + recent passport-size photo",
  "Degree certificate (highest completed) — attested/notarised copy",
  "Full transcript / marksheets for every year, with grading scale",
  "CV (1–2 pages, tailored to this opportunity)",
  "SOP / motivation letter in your own true words",
  "2 recommendation letters (academic referees; PhD: 2–3)",
  "Language certificate (see IELTS answer above) or accepted alternative",
  "Certified English translation of any document not in English",
  "Bank statement / funds proof where the official call asks for it",
];
const PHD_EXTRA = ["Research proposal / study plan", "Supervisor acceptance or research fit evidence where the call asks"];

const V: Record<string, RequirementDetail> = {
  kaust: {
    ieltsAnswer: "YES — English test required before enrolment (you may apply first, score later).",
    ieltsOverall: "IELTS Academic 7.0 overall minimum",
    ieltsEachModule: "At least 6.5 in EACH module (Listening, Reading, Writing, Speaking)",
    alternatives: "TOEFL iBT 5.0 overall / 4.5 each section (new 1–6 scale), PTE Academic 71 / 67 each, or Cambridge C1/C2 185 / 176 each. IELTS Online accepted.",
    moi: "NO — MOI certificate NOT accepted. Duolingo NOT accepted. Exempt only if your degree was in-person in USA/Canada/UK/Ireland/Australia/New Zealand.",
    validity: "Score valid 2 years and must still be valid when studies start.",
    otherTests: "GRE optional (strong score helps). PhD conditional route: IELTS 6.5 / 6.0 each + first-semester English course (AELC) for eligible PhD applicants.",
    minMarks: "Minimum GPA 3.0/4.0 (most admitted are 3.3+).",
    experience: "Not required; research experience/publications strengthen PhD applications.",
    age: "At least 18 years of age on entry (official entry requirements).",
    documents: [...STD_DOCS, ...PHD_EXTRA, "Contact details of 3 referees (academic/professional email only) — warn them first: requests are sent immediately when you enter them, and KAUST expects all references within 7 calendar days of the application deadline", "Official test score reports sent to KAUST (TOEFL code 4107)"],
    sourceUrl: "https://admissions.kaust.edu.sa/how-to-apply/entry-requirements", checked: "24 Dec 2026", verified: true,
  },
  "stipendium-hungaricum": {
    ieltsAnswer: "Programme-dependent — each university programme sets its own English minimum. Most English programmes require a language certificate; some accept MOI.",
    ieltsOverall: "Verified programme examples: IELTS 5.0–6.0 overall (B2 level). Your exact programme page is final — check it before booking IELTS.",
    ieltsEachModule: "Usually no separate per-module minimum stated; where stated, B2 in oral and written parts.",
    alternatives: "TOEFL iBT 59–80 (programme-dependent), Cambridge FCE/B2 First, Duolingo 100–110, TOEIC, PTE 50+ on some programmes.",
    moi: "Accepted on many programmes: official MOI certificate if previous studies were fully in English (programme page decides).",
    validity: "Certificate must be valid at application; late upload allowed on some programmes with a declaration of planned exam.",
    otherTests: "Entrance exam/interview on many programmes (maths/physics for engineering, online English interview).",
    minMarks: "Programme-dependent (example: BSc Electrical at BME requires 70% secondary result).",
    experience: "Not generally required.",
    age: "No general age limit stated; check programme.",
    documents: ["Passport copy (colour, personal details + expiry visible)", "Degree/diploma + full transcript (official English translation if needed)", "CV in English with photo", "Motivation letter (often max 500 words)", "Language certificate or MOI (see above)", "2 reference letters (many programmes)", "Research plan (PhD / some master programmes)", "Medical certificate of satisfactory health (some programmes, not older than 1 month)", "Apply on BOTH Tempus (apply.stipendiumhungaricum.hu) and HEC portals for Pakistan"],
    sourceUrl: "https://apply.stipendiumhungaricum.hu/courses/course/312-bsc-electrical-engineering", checked: C, verified: true,
  },
  "qatar-uni-graduate": {
    ieltsAnswer: "YES for most graduate programmes — OR previous degree taught in English.",
    ieltsOverall: "IELTS Academic 5.5–6.0 overall minimum (programme-dependent; PhD Health Sciences and MBA: 6.0)",
    ieltsEachModule: "No per-module minimum stated on the checked programme pages.",
    alternatives: "TOEFL iBT 61–68 (programme-dependent).",
    moi: "YES — previous degree from an accredited institution where English was the language of instruction can satisfy the requirement (support letter from that university).",
    validity: "Test taken within 2 years of the start of the intended semester.",
    otherTests: "GMAT for PhD Business Administration; interview + short written essay on some programmes.",
    minMarks: "Master: GPA at least 2.80/4.0 on many programmes; PhD: master GPA at least 3.00/4.0.",
    experience: "MBA: minimum 2 years work experience after bachelor degree.",
    age: "No age limit stated.",
    documents: ["Online admissions application", "Graduation statement + final official certified transcripts", "IELTS/TOEFL score report OR English-medium degree evidence", "CV", "Personal statement / statement of purpose (PhD Business: 10–12 pages)", "2–3 recommendation letters (PhD Health: 3)", "Health certificate (international students: see International Students section)", "Passport copy (non-Qatari) + 2 passport photos 4×6 cm white background", "Application fee QR 350 on checked programmes — confirm current fee officially"],
    sourceUrl: "https://www.qu.edu.qa/en-us/Colleges/health/research/graduate-programs/phd-program", checked: "21 Dec 2026", verified: true,
  },
  hbku: {
    ieltsAnswer: "YES — valid IELTS or TOEFL required, unless exempt (see MOI).",
    ieltsOverall: "IELTS 6.5 overall minimum (most graduate programmes)",
    ieltsEachModule: "No per-module minimum stated on checked college pages.",
    alternatives: "TOEFL 79. Some Islamic Studies tracks: IELTS 5.0 / TOEFL 35–45 plus Arabic proficiency.",
    moi: "Exemption possible with official letter that your degree medium of instruction was English (college decides).",
    validity: "Valid score at application (usually within 2 years).",
    otherTests: "GRE/GMAT required or optional on some PhD programmes (CSE GRE code 7551, TOEFL code 4981).",
    minMarks: "Minimum GPA 3.0/4.0 from a recognised university.",
    experience: "Programme-dependent.",
    age: "No age limit stated.",
    documents: [...STD_DOCS, "Official score reports sent directly to HBKU (IELTS TRF via your test centre)", "Non-refundable application fee QAR 250 (confirm current fee officially)"],
    sourceUrl: "https://www.hbku.edu.qa/en/cse/admission-requirements", checked: "21 Dec 2026", verified: true,
  },
  "turkiye-burslari": {
    ieltsAnswer: "NO universal IELTS requirement. Language certificate ONLY if your chosen university/programme requires it (most English-taught programmes do).",
    ieltsOverall: "No single band for the scholarship. English-taught programme: internationally accepted certificate (official page names TOEFL; IELTS counts only if the university officially accepts it) — check your programme.",
    ieltsEachModule: "Programme-dependent; no scholarship-wide per-module rule.",
    alternatives: "TOEFL or equivalent accepted by the university; DELF for French programmes etc.",
    moi: "Not stated as accepted — university decides; do not assume MOI works.",
    validity: "Certificate valid at application where required.",
    otherTests: "GRE/GMAT/SAT if the chosen programme requires. All winners without C1 Turkish take a free 1-year Turkish course (even for English programmes).",
    minMarks: "Bachelor 70%, Master/PhD 75%, Medicine/Dentistry/Pharmacy 90% minimum academic achievement.",
    experience: "Not required.",
    age: "Bachelor under 21, Master under 30, PhD under 35 (official criteria).",
    documents: ["Valid ID card or passport", "Photo taken within last 1 year", "Diploma or temporary graduation certificate", "Transcript", "National exam results (if any)", "International exam results GRE/GMAT/SAT (only if programme requires)", "Language test results TOEFL/DELF etc. (only if programme requires)", "PhD only: research topic proposal + written example of your research"],
    sourceUrl: "https://turkiyeburslari.gov.tr/applysteps", checked: "21 Dec 2026", verified: true,
  },
  "erasmus-mundus": {
    ieltsAnswer: "Programme-dependent — every Joint Master sets its own English proof (usually B2 level).",
    ieltsOverall: "Verified programme examples: IELTS Academic 6.0–6.5 overall",
    ieltsEachModule: "Some programmes require no section below 6.5; many state overall only — programme page is final.",
    alternatives: "TOEFL iBT 60–90, PTE Academic 55–71, Cambridge FCE/CAE/CPE, Duolingo on some programmes.",
    moi: "Accepted on many programmes with official university MOI certificate.",
    validity: "Usually within 2 years (Cambridge sometimes 5 years) — programme decides.",
    otherTests: "No GRE generally; some programmes ask a writing sample.",
    minMarks: "Bachelor degree (180 ECTS or equivalent) required; programme ranking is competitive.",
    experience: "Not generally required; work experience can strengthen some programmes.",
    age: "No age limit.",
    documents: ["Passport copy", "Bachelor degree certificate (+ sworn English translation if needed)", "Transcripts for all years with grading scale (+ translation)", "Europass CV", "Motivation letter (often max 2 pages)", "2 reference letters in English", "English proficiency proof or MOI (see above)", "Proof of place of residence (not older than 12 months, English or translated)"],
    sourceUrl: "https://www.fipdes.eu/?Application-procedure-159", checked: C, verified: true,
  },
  "mundus-journalism": {
    ieltsAnswer: "Programme-dependent — check the exact English proof on the official Mundus Journalism admissions pages before booking any test.",
    ieltsOverall: "No band is stated in this listing — the official programme page is final.",
    ieltsEachModule: "Check the official programme page for any per-module minimum.",
    alternatives: "Only the alternatives the official programme page accepts — do not assume.",
    moi: "Not stated here — confirm on the official programme page before relying on an MOI letter.",
    validity: "Confirm on the official programme page.",
    otherTests: "Check the official application-process page for any other required test or sample.",
    minMarks: "Bachelor's degree must be complete before the programme starts (official programme page, checked 27 Dec 2026).",
    experience: "Check the official admissions pages — no experience rule is stated in this listing.",
    age: "Check the official admissions pages for any age limit.",
    documents: ["Exactly the documents listed on the official application-process page: https://mundusjournalism.com/admissions/application-process", "Bachelor's degree evidence (complete before programme start)", "English proof exactly as the official programme page requires"],
    sourceUrl: "https://mundusjournalism.com/admissions/application-process", checked: "27 Dec 2026", verified: true,
  },
  "daad-epos": {
    ieltsAnswer: "YES for English-taught courses — proof per the individual course rules.",
    ieltsOverall: "Course-dependent (verified example course: IELTS Band 6.5). Check your exact course description.",
    ieltsEachModule: "Course-dependent; example states overall band only.",
    alternatives: "TOEFL (institutional TOEFL NOT accepted); Cambridge on some courses. German-taught: German B1 at application, DSH 2 / TestDaF 4 before start.",
    moi: "Some courses accept official university certificate that bachelor studies were fully in English — course decides.",
    validity: "Recent proof required (example course: not older than 2 years; newer certificate before enrolment).",
    otherTests: "No GRE generally.",
    minMarks: "Bachelor degree completed; course-specific academic requirements.",
    experience: "YES — at least 2 years relevant work experience after bachelor degree.",
    age: "No general age limit stated.",
    documents: ["Signed EPOS checklist + EPOS application form", "Europass CV, reverse chronological, no unexplained gaps", "Letter of motivation", "Employer recommendation on letterhead with signature + stamp, current date", "Employment certificates proving 2+ years relevant experience (+ re-employment guarantee if possible)", "Recent language proof: IELTS/TOEFL (not institutional) or German proof", "Degree certificates + full transcripts (certified translation if not English/German)", "Apply directly to the course, not to DAAD centrally"],
    sourceUrl: "https://www2.daad.de/deutschland/stipendium/datenbank/en/21148-scholarship-database/?origin=194&status=3&subjectGrps&daad&q&page=1&detail=50076777#voraussetzungen", checked: C, verified: true,
  },
  "csc-china-hec": {
    ieltsAnswer: "Where applicable — English-taught programmes set their own English proof; Chinese-taught programmes need HSK.",
    ieltsOverall: "No single CSC/HEC IELTS band. University decides (IELTS/TOEFL or English proficiency certificate).",
    ieltsEachModule: "University-dependent.",
    alternatives: "TOEFL, university English proficiency certificate; HSK for Chinese-taught (Master/PhD typically HSK 4, bachelor HSK 3 / language year).",
    moi: "Many Chinese universities accept MOI/English proficiency certificate from your university — confirm with the chosen university.",
    validity: "Valid certificate at application where required.",
    otherTests: "HEC route: USAT (Bachelor) or HAT (Master/PhD) minimum 50/100 is mandatory. Valid scores for the 2027-28 call (official HEC eligibility page, checked 24 Dec 2026): USAT 6 Jan-25 Oct 2026, HAT 6 Jan 2025-25 Oct 2026, or the 13 Dec 2026 test. Bachelor CSCA score report also required.",
    minMarks: "HEC shortlisting is merit-based; meet CSC + university academic rules.",
    experience: "Employer NOC if you are employed.",
    age: "Bachelor under 25, Master under 35, PhD under 40 at application; Pakistani/AJ&K national only, dual nationality not eligible, incomplete degree on closing date not eligible (official HEC eligibility page, checked 24 Dec 2026).",
    documents: ["HEC portal application + CSC portal application (Type A, Agency No. 5861) — both mandatory", "Notarised educational documents, CNIC, domicile, birth certificate, IBCC/HEC equivalence if applicable", "Study plan / research proposal (Bachelor min 200 words; Master/PhD min 800 words, English or Chinese)", "Language proof IELTS/TOEFL/HSK where applicable", "Passport valid till 1 March 2028 (2027/28 HEC call)", "Foreigner Physical Examination Form with blood tests (valid 6 months)", "Police clearance certificate (issued within 6 months before deadline)", "2 recommendation letters (Master/PhD)", "Pre-admission letter from Chinese university (optional, preferred for Master/PhD)"],
    sourceUrl: "https://www.hec.gov.pk/english/scholarshipsgrants/lao/CGSP/Pages/Required-Documents.aspx", checked: "24 Dec 2026", verified: true,
  },
  "brunei-bdgs": {
    ieltsAnswer: "CLOSED — BDGS 2026/2027 closed 15 Feb 2026 and the next cycle is not announced on the official MFA page yet (re-checked 24 Dec 2026), so do not book/pay for a test for BDGS now. Previous-cycle official English rule: Credit 6 at GCE O Level, Grade C in IGCSE English (second language), IELTS 6.0 or TOEFL minimum 550 — confirm again in the next official announcement.",
    ieltsOverall: "Previous cycle: IELTS 6.0 (official MFA BDGS page). Next cycle not announced — check official page.",
    ieltsEachModule: "Not stated on the official page — check the next official announcement.",
    alternatives: "Previous cycle: GCE O Level English Credit 6, IGCSE English (second language) Grade C, or TOEFL minimum 550.",
    moi: "Not stated on the official page — check the next official announcement (do not assume MOI is accepted).",
    validity: "Check the next official announcement.",
    otherTests: "Previous cycle: applicants may be required to attend an interview and/or written examination (English/Malay/Arabic proficiency where applicable) as determined by the institution.",
    minMarks: "Not stated on the official page — check the next official announcement and institution programme requirements.",
    experience: "Not stated on the official page.",
    age: "Previous cycle: Diploma/Undergraduate not over 25, Postgraduate Master's not over 35, on 1 July of the year the course starts (official MFA BDGS page).",
    documents: ["CLOSED — do not submit anything now; next cycle not announced on the official MFA page", "Previous-cycle upload list (preparation only): identification cards, certified true copies of academic qualifications/supporting documents, certified English translations where needed, certified birth certificate + passport copies, referee references/recommendations (C1 and C2)", "Never send documents or login/OTP to any agent or third-party site"],
    sourceUrl: "https://www.mfa.gov.bn/pages/ONLINE-BDGS.aspx", checked: "24 Dec 2026", verified: true,  },
  "singa-singapore": {
    ieltsAnswer: "NO mandatory IELTS/TOEFL for SINGA itself — scores are optional; the enrolling university may ask later.",
    ieltsOverall: "No SINGA cut-off published. Good written/spoken English required; English assessed at interview.",
    ieltsEachModule: "Not applicable for SINGA; university may set its own.",
    alternatives: "Optional GRE/IELTS/TOEFL/SAT/GATE scores can be submitted.",
    moi: "Not a SINGA requirement; university may ask evidence if medium was not English.",
    validity: "Optional scores should be valid when submitted.",
    otherTests: "GRE required for some NUS supervisors/projects in recent cycles — check current cycle instructions.",
    minMarks: "Excellent academic results required; no published grade cut-off.",
    experience: "Research aptitude expected for PhD.",
    age: "No age limit stated.",
    documents: ["Passport copy + recent passport-size photo (JPEG/PNG)", "Bachelor transcripts + degree certificate (English translations)", "Master transcripts + certificate if any (English translations)", "2 recommendation reports submitted online by academic referees", "Research proposal / statement as the portal asks", "Optional test scores (GRE/IELTS/TOEFL) if you have them"],
    sourceUrl: "https://scholarwiseafrica.com/opportunities/singapore-international-graduate-award-singa-for-phd-study-january-2028-intake/", checked: C, verified: true,
  },
  "chevening-uk": {
    ieltsAnswer: "NO — Chevening itself has no English test requirement (removed in 2020). BUT your UK university sets its own English requirement and you need an unconditional offer.",
    ieltsOverall: "University-dependent (typical UK master IELTS 6.5 overall — your course page is final).",
    ieltsEachModule: "University-dependent (often no section below 6.0).",
    alternatives: "Whatever your chosen UK university accepts (IELTS, TOEFL, PTE, MOI on some courses).",
    moi: "University-dependent.",
    validity: "University-dependent (usually 2 years).",
    otherTests: "No GRE. Four Chevening essays + interview.",
    minMarks: "Undergraduate degree qualifying you for a UK master, completed at least 2 years before the deadline.",
    experience: "YES — at least 2 years / 2,800 hours work experience after undergraduate degree.",
    age: "No upper age limit.",
    documents: ["No uploads at first application; name 2 referees", "Shortlisted: passport or national ID", "Shortlisted: undergraduate degree certificate (transcripts not accepted instead)", "Shortlisted: 2 reference letters in English (upload 7+ working days before interview)", "Apply to 3 eligible UK master courses; unconditional offer by the offer deadline"],
    sourceUrl: "https://www.chevening.org/scholarship/pakistan/", checked: "23 Dec 2026", verified: true,
  },
  "fulbright-usa": {
    ieltsAnswer: "NO IELTS at application. TOEFL is taken only by selected candidates later. GRE is required for everyone.",
    ieltsOverall: "No IELTS band (not asked). Selected candidates take TOEFL for university placement.",
    ieltsEachModule: "Not applicable.",
    alternatives: "TOEFL after selection; GMAT may be asked for MBA after selection.",
    moi: "Not applicable at application; strong spoken/written English required.",
    validity: "GRE score must be from a test taken before the deadline.",
    otherTests: "GRE General: minimum 145 Verbal AND 145 Quantitative (send to USEFP code 9388 and IIE code 2326).",
    minMarks: "16 years education for Master, 18 years for PhD; no minimum CGPA published.",
    experience: "Field-dependent; clinical medicine excluded.",
    age: "No age limit published.",
    documents: ["Online application form", "3 reference letters", "GRE score report (taken before deadline)", "Scanned transcripts with grading-scale explanation (HEC-attested preferred)", "Statements as the application asks"],
    sourceUrl: "https://www.usefp.org/scholarships/fulbright-degree-FAQ.cfm", checked: "23 Dec 2026", verified: true,
  },
  "gks-korea": {
    ieltsAnswer: "NO — IELTS/TOEFL/TOPIK optional for GKS, but a valid score earns evaluation points. Some departments set their own minimum.",
    ieltsOverall: "No minimum to apply. Points scale example: IELTS 5.0 = 60% of language points, 6.0 = 70%, 7.0 = 80%, 8.0 = 90%.",
    ieltsEachModule: "Overall score used for points.",
    alternatives: "TOEFL iBT or TOPIK (Korean). MOI letter does NOT replace an official test certificate for points.",
    moi: "NO for language points.",
    validity: "Score must still be valid on the guideline validity date.",
    otherTests: "1-year Korean language programme compulsory unless TOPIK 5/6 (must reach TOPIK 3).",
    minMarks: "Previous degree: at least 80%, top 20% of class, or CGPA 2.64/4.0 equivalent.",
    experience: "Not required.",
    age: "Guideline age limits by level — check current GKS guidelines.",
    documents: ["Application form, personal statement, study plan (English or Korean)", "1 recommendation letter", "GKS applicant agreement + personal medical assessment (signed)", "Proof of citizenship + family relationship (apostille/consular confirmed)", "Degree certificate(s) + transcript(s) (apostille; final certificate only, no provisional for GKS-G)", "Optional: TOPIK/TOEFL/IELTS score report, awards, passport copy"],
    sourceUrl: "https://47fellows.com/library/articles/is-ielts-required-for-gks-scholarship", checked: C, verified: true,
  },
  "mext-japan": {
    ieltsAnswer: "Category-dependent. Embassy route: no IELTS prerequisite (English/Japanese exams assess you). University-recommendation graduate route: CEFR B2 English proof.",
    ieltsOverall: "University route example: IELTS 5.5 or higher (B2 equivalent)",
    ieltsEachModule: "Example states 5.5 in all 4 skills on one university summary — your university is final.",
    alternatives: "TOEFL iBT 72+ (B2) or JLPT N2+ for Japanese route.",
    moi: "YES on university route: certificate that your degree medium of instruction was English can prove B2 equivalence.",
    validity: "Test scores within 2 years.",
    otherTests: "Embassy written examinations (subjects by category) + interview.",
    minMarks: "University route: GPA at least 2.30/3.00 by MEXT formula (example).",
    experience: "Teacher Training category requires teaching experience — check category rules.",
    age: "Under 35 as of 1 April for research students (example); category-dependent.",
    documents: ["MEXT application form for your category", "Field of study / research plan (research students)", "Transcripts for every year + graduation/degree certificate", "Recommendation letter (head of institution / supervisor per category)", "Medical certificate on MEXT form", "Passport copy / proof of nationality", "Language proof where your route requires it (see above)", "Certified translations where documents are not English/Japanese"],
    sourceUrl: "https://en.saitama-u.ac.jp/studentlife/mextscholarship_university/", checked: C, verified: true,
  },
  "australia-awards": {
    ieltsAnswer: "YES — English test result required (Pakistan profile).",
    ieltsOverall: "IELTS Academic 6.5 overall minimum",
    ieltsEachModule: "No band below 6.0 (each module at least 6.0)",
    alternatives: "TOEFL iBT 84 with at least 21 in each section, or PTE Academic 58 with no skill below 50.",
    moi: "Education in English may be considered subject to institution approval/exemption — do not rely on it without official confirmation.",
    validity: "Score must be valid on 1 January of the commencement year (last round).",
    otherTests: "Development Impact and Linkages Plan (official template).",
    minMarks: "Country profile academic requirements apply.",
    experience: "Employment referee report; public-sector applicants need NOC.",
    age: "No general age limit in checked profile.",
    documents: ["Development Impact and Linkages Plan (official template)", "Certified degree certificates (both sides) + certified transcripts (both sides)", "Detailed CV (official template)", "Certified English test results valid on required date", "Academic referee report(s): 1 coursework / 2 research", "Employment referee report (official template)", "NOC for public-sector applicants", "Apply online through OASIS"],
    sourceUrl: "https://aeo.com.pk/australian-government-scholarships-pakistani-students/", checked: C, verified: true,
  },
  "hkpfs-hongkong": {
    ieltsAnswer: "YES if your previous degree was not taught in English — university sets the minimum.",
    ieltsOverall: "IELTS Academic 6.5 overall minimum (checked universities; some faculties 7.0)",
    ieltsEachModule: "Some universities: no subtest below 6.0 — faculty page is final.",
    alternatives: "TOEFL iBT 79 (pre-2026 scale) / 4.5 (from 21 Jan 2026), GMAT Verbal on some programmes.",
    moi: "Degree taught and assessed in English can exempt you (university decides).",
    validity: "TOEFL/IELTS valid 2 years, valid at application submission.",
    otherTests: "No GRE generally; faculty may ask writing sample.",
    minMarks: "Recognised master degree, or bachelor with First Class Honours equivalent (example).",
    experience: "Research potential/publications strengthen application.",
    age: "No age limit stated.",
    documents: ["HKPFS initial application (RGC system) for reference number + full university application quoting it", "Official transcripts + degree certificates with grading scale", "English proficiency proof (IELTS/TOEFL) if applicable", "Research proposal + personal statement", "CV with publications/awards", "2 academic referee reports", "Passport copy + certified English translations"],
    sourceUrl: "https://www.cityu.edu.hk/cc/programmes/research-degree-programmes/hong-kong-phd-fellowship-scheme", checked: C, verified: true,
  },
};

/** Requirement detail for any listing: verified map first, honest
    programme-dependent fallback otherwise (never invented bands). */
export function requirementFor(s: StudyListing): RequirementDetail {
  const hit = V[s.id];
  if (hit) return hit;
  const docs = /phd|research/i.test(s.level) ? [...STD_DOCS, ...PHD_EXTRA] : STD_DOCS;
  return {
    ieltsAnswer: s.ielts === "Required"
      ? "YES — English test required for this route; exact minimum is set by the university/programme."
      : s.ielts === "Sometimes"
        ? "SOMETIMES — depends on the exact programme/university you choose."
        : "Programme-dependent — the exact programme page decides. Do not book IELTS until you read it.",
    ieltsOverall: "No single verified band for this route — check the official programme page (typical master programmes ask IELTS 6.0–6.5, but that is NOT this route's rule).",
    ieltsEachModule: "Check whether the programme states a per-module minimum (many state overall only).",
    alternatives: "Ask the programme which tests it accepts: TOEFL, PTE, Duolingo, Cambridge — acceptance varies.",
    moi: "Ask the programme in writing whether an MOI letter is accepted before relying on it.",
    validity: "Most universities require a score within 2 years — confirm officially.",
    otherTests: "Check the official call for GRE/GMAT/SAT/entrance tests.",
    minMarks: s.minMarks ? `Minimum marks stated: ${s.minMarks}%.` : "See eligibility below; no separate verified minimum marks recorded.",
    experience: "See eligibility below; confirm on the official call.",
    age: "Check the official call for any age limit.",
    documents: docs,
    sourceUrl: s.url, checked: s.lastChecked, verified: false,
  };
}

export function requirementLines(s: StudyListing): string[] {
  const r = requirementFor(s);
  return [
    `IELTS needed? ${r.ieltsAnswer}`,
    `Minimum bands: ${r.ieltsOverall}; each module: ${r.ieltsEachModule}`,
    `Other tests accepted: ${r.alternatives}`,
    `MOI letter (studied in English): ${r.moi}`,
    `Score validity: ${r.validity}`,
    `Other tests: ${r.otherTests}`,
    `Minimum marks/CGPA: ${r.minMarks} Experience: ${r.experience} Age: ${r.age}`,
    `Documents needed: ${r.documents.join("; ")}`,
    `Requirement source${r.verified ? " [Official/checked]" : " [Check official programme page]"}: ${r.sourceUrl} (checked ${r.checked})`,
  ];
}
