// Private on-device document scanning.
//
// Everything in this module runs ONLY in the user's own browser, and only
// after the user explicitly gives permission in the File Builder UI.
// No function here makes a network call, uploads anything, or stores
// anything. Extracted text is used in memory to derive the fields below
// and is then discarded by the caller — it is never saved to the account
// or sent to our server. Sensitive numbers (passport / CNIC / bank) are
// only ever returned masked.
//
// Honest limits: this scan helps catch mistakes (wrong order, missing
// documents, blurry photos, expired documents, name spelling differences).
// It cannot prove a document is genuine and cannot verify anything with
// NADRA, a bank, a university or an embassy. The official authority
// always decides.

import { fieldForQuery } from "./catalogue";
import { isoLocalDate } from "./tools-core";
import type { Quad } from "./i18n";

export type DocTypeId =
  | "passport" | "cnic" | "photo" | "transcripts" | "certificates"
  | "funds" | "ielts" | "cv" | "admission" | "offer" | "experience"
  | "form" | "police" | "medical" | "employment" | "itinerary"
  | "insurance" | "invitation" | "family" | "protector" | "sop" | "unknown";

export const DOC_TYPE_LABELS: Record<DocTypeId, Quad> = {
  passport: ["Passport", "Passport", "پاسپورٹ", "جواز السفر"],
  cnic: ["National ID card (CNIC in Pakistan)", "National ID card (Pakistan mein CNIC)", "شناختی کارڈ", "بطاقة الهوية"],
  photo: ["Passport-size photo", "Passport-size photo", "پاسپورٹ سائز تصویر", "صورة بحجم الجواز"],
  transcripts: ["Degree / transcript / marks sheet", "Degree / transcript / marks sheet", "ڈگری / مارکس شیٹ", "شهادة / كشف درجات"],
  certificates: ["Education / skill certificate", "Education / skill certificate", "تعلیمی / مہارت سرٹیفکیٹ", "شهادة تعليم / مهارة"],
  funds: ["Bank statement / funds proof", "Bank statement / funds proof", "بینک اسٹیٹمنٹ", "كشف حساب بنكي"],
  ielts: ["IELTS / language test result", "IELTS / language test result", "IELTS / زبان ٹیسٹ نتیجہ", "نتيجة IELTS / اختبار لغة"],
  cv: ["CV / resume", "CV / resume", "سی وی", "السيرة الذاتية"],
  admission: ["Admission / offer letter (university)", "Admission / offer letter (university)", "داخلہ خط (یونیورسٹی)", "خطاب قبول (جامعة)"],
  offer: ["Job offer / contract", "Job offer / contract", "نوکری آفر / کنٹریکٹ", "عرض عمل / عقد"],
  experience: ["Experience letter", "Experience letter", "تجربہ خط", "خطاب خبرة"],
  form: ["Visa form / appointment receipt", "Visa form / appointment receipt", "ویزا فارم / اپائنٹمنٹ رسید", "نموذج تأشيرة / إيصال موعد"],
  police: ["Police character certificate", "Police character certificate", "پولیس کردار سرٹیفکیٹ", "شهادة حسن سيرة"],
  medical: ["Medical certificate", "Medical certificate", "طبی سرٹیفکیٹ", "شهادة طبية"],
  employment: ["Job / business proof + leave letter", "Job / business proof + leave letter", "نوکری / کاروبار ثبوت + چھٹی خط", "إثبات وظيفة / عمل + خطاب إجازة"],
  itinerary: ["Travel plan / hotel booking", "Travel plan / hotel booking", "سفری منصوبہ / ہوٹل بکنگ", "خطة سفر / حجز فندق"],
  insurance: ["Travel insurance", "Travel insurance", "سفری انشورنس", "تأمين سفر"],
  invitation: ["Invitation letter", "Invitation letter", "دعوت نامہ", "خطاب دعوة"],
  family: ["Family / relation proof", "Family / relation proof", "خاندانی ثبوت", "إثبات عائلة / قرابة"],
  protector: ["Protector stamp papers", "Protector stamp papers", "پروٹیکٹر کاغذات", "أوراق الحماية"],
  sop: ["SOP / motivation letter", "SOP / motivation letter", "SOP / موٹیویشن خط", "خطاب دافع"],
  unknown: ["Not sure — please choose", "Pata nahi — aap choose karein", "معلوم نہیں — آپ منتخب کریں", "غير متأكد — اختر بنفسك"],
};

export type ScanWarningCode =
  | "blurry" | "dark" | "bright" | "cropped" | "low-res" | "low-contrast"
  | "no-text-pdf" | "no-ocr" | "few-words" | "expired" | "expiring-soon"
  | "large-file" | "type-unsure";

export interface ScanFields {
  name: string;
  dateOfBirth: string; // ISO date, session-only, never saved to account
  nationality: string;
  expiryDate: string; // ISO date for passport / CNIC / language test
  education: string;
  institution: string;
  field: string;
  marksPercent: string;
  cgpa: string;
  graduationYear: string;
  languageTest: string;
  languageScore: string;
  experienceYears: string;
  trade: string; // job trade read from a CV / experience letter, for Work matching
  maskedId: string; // masked only, e.g. •••••-•••••••-1
}

export const EMPTY_SCAN_FIELDS: ScanFields = {
  name: "", dateOfBirth: "", nationality: "", expiryDate: "",
  education: "", institution: "", field: "", marksPercent: "", cgpa: "",
  graduationYear: "", languageTest: "", languageScore: "",
  experienceYears: "", trade: "", maskedId: "",
};

export interface ScanResult {
  type: DocTypeId;
  confidence: "high" | "medium" | "low";
  warnings: ScanWarningCode[];
  fields: ScanFields;
  textChars: number;
  ocrUsed: boolean;
  hash: string; // content hash, memory only, for duplicate detection
}

/* ---------------- helpers ---------------- */

const clean = (s: string) => s.replace(/\s+/g, " ").trim();

export function maskNumber(raw: string): string {
  const digits = raw.replace(/[^A-Za-z0-9]/g, "");
  if (digits.length <= 2) return "••";
  return `••••••${digits.slice(-2)}`;
}

const MONTHS: Record<string, number> = {
  jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8,
  sep: 9, sept: 9, oct: 10, nov: 11, dec: 12,
};

function toIso(y: number, m: number, d: number): string {
  if (y < 1900 || y > 2100 || m < 1 || m > 12 || d < 1 || d > 31) return "";
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) return "";
  return `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

/** Parse a date written in common document formats. Day-first for a/b/yyyy. */
export function parseDocDate(raw: string): string {
  const s = clean(raw).replace(/,/g, " ");
  let m = s.match(/\b(\d{4})-(\d{1,2})-(\d{1,2})\b/);
  if (m) return toIso(Number(m[1]), Number(m[2]), Number(m[3]));
  m = s.match(/\b(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{4})\b/);
  if (m) {
    const a = Number(m[1]), b = Number(m[2]), y = Number(m[3]);
    // Pakistani documents are day/month/year. Only swap if day-first is impossible.
    return a > 12 ? toIso(y, b, a) : b > 12 ? toIso(y, a, b) : toIso(y, b, a);
  }
  m = s.match(/\b(\d{1,2})\s+([A-Za-z]{3,9})\.?\s+(\d{4})\b/);
  if (m) return toIso(Number(m[3]), MONTHS[(m[2] ?? "").slice(0, 4).toLowerCase()] ?? MONTHS[(m[2] ?? "").slice(0, 3).toLowerCase()] ?? 0, Number(m[1]));
  m = s.match(/\b([A-Za-z]{3,9})\.?\s+(\d{1,2})\s+(\d{4})\b/);
  if (m) return toIso(Number(m[3]), MONTHS[(m[1] ?? "").slice(0, 4).toLowerCase()] ?? MONTHS[(m[1] ?? "").slice(0, 3).toLowerCase()] ?? 0, Number(m[2]));
  m = s.match(/\b(\d{1,2})[\/.\-](\d{4})\b/);
  if (m) return toIso(Number(m[2]), Number(m[1]), 1);
  return "";
}

function dateNear(text: string, keywords: string[]): string {
  const lower = text.toLowerCase();
  for (const kw of keywords) {
    let idx = lower.indexOf(kw);
    while (idx >= 0) {
      const window = text.slice(idx, idx + 90);
      const found = window.match(/\d{4}-\d{1,2}-\d{1,2}|\d{1,2}[\/.\-]\d{1,2}[\/.\-]\d{4}|\d{1,2}\s+[A-Za-z]{3,9}\.?\s+\d{4}|[A-Za-z]{3,9}\.?\s+\d{1,2},?\s+\d{4}|\d{1,2}[\/.\-]\d{4}/);
      if (found) {
        const iso = parseDocDate(found[0]);
        if (iso) return iso;
      }
      idx = lower.indexOf(kw, idx + kw.length);
    }
  }
  return "";
}

export function ageFromDob(iso: string): string {
  if (!iso) return "";
  const dob = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(dob.getTime())) return "";
  const now = new Date();
  let age = now.getFullYear() - dob.getFullYear();
  if (now.getMonth() < dob.getMonth() || (now.getMonth() === dob.getMonth() && now.getDate() < dob.getDate())) age--;
  return age >= 0 && age <= 110 ? String(age) : "";
}

/* ---------------- document-type detection ---------------- */

const TYPE_KEYWORDS: [DocTypeId, string[]][] = [
  ["passport", ["passport", "islamic republic of pakistan passport", "passport no", "type p", "country code pak", "p<pak"]],
  ["cnic", ["computerised national identity card", "computerized national identity card", "national identity card", "cnic", "identity number", "nadra"]],
  ["ielts", ["ielts", "international english language testing", "overall band", "test report form", "pte academic", "toefl", "duolingo english test", "languagecert", "language certificate", "english language certificate"]],
  ["funds", ["bank statement", "statement of account", "account statement", "opening balance", "closing balance", "iban", "account title", "branch code"]],
  ["transcripts", ["transcript", "marks sheet", "mark sheet", "detailed marks", "result card", "cgpa", "degree certificate", "bachelor of", "master of", "secondary school certificate", "higher secondary", "board of intermediate", "matriculation", "degree"]],
  ["admission", ["admission letter", "offer of admission", "letter of acceptance", "acceptance letter", "unconditional offer", "conditional offer", "enrolment", "enrollment confirmation"]],
  ["offer", ["job offer", "offer of employment", "employment contract", "contract of employment", "appointment letter", "terms of employment"]],
  ["experience", ["experience letter", "experience certificate", "to whom it may concern", "served as", "employment certificate", "relieving letter"]],
  ["cv", ["curriculum vitae", "resume", "professional summary", "work experience", "career objective", "references available"]],
  ["police", ["police character certificate", "character certificate", "police clearance", "no criminal record"]],
  ["medical", ["medical certificate", "medical fitness", "fitness certificate", "vaccination", "immunization", "meningococcal"]],
  ["insurance", ["travel insurance", "insurance policy", "policy number", "sum insured", "medical expenses cover"]],
  ["itinerary", ["hotel booking", "booking confirmation", "reservation", "check-in", "check in", "flight itinerary", "travel itinerary", "e-ticket"]],
  ["invitation", ["invitation letter", "letter of invitation", "invite you to visit", "sponsor declaration"]],
  ["family", ["family registration certificate", "frc", "marriage certificate", "nikah", "birth certificate", "family certificate"]],
  ["protector", ["protector of emigrants", "protector stamp", "emigration registration"]],
  ["employment", ["leave letter", "no objection certificate", "noc", "employment letter", "salary slip", "pay slip", "business registration", "chamber of commerce"]],
  ["form", ["visa application form", "appointment confirmation", "biometrics appointment", "application receipt", "ds-160", "videx"]],
  ["sop", ["statement of purpose", "motivation letter", "personal statement"]],
  ["certificates", ["certificate of completion", "diploma", "trade test", "skill certificate", "course completion"]],
];

export function detectDocType(filename: string, text: string): { type: DocTypeId; confidence: "high" | "medium" | "low" } {
  const name = filename.toLowerCase().replace(/[-_]+/g, " ");
  const body = ` ${text.toLowerCase()} `;
  let best: { type: DocTypeId; score: number } = { type: "unknown", score: 0 };
  for (const [type, words] of TYPE_KEYWORDS) {
    let score = 0;
    for (const w of words) {
      if (name.includes(w)) score += 4;
      if (body.includes(w)) score += w.length > 14 ? 3 : 2;
    }
    if (score > best.score) best = { type, score };
  }
  // Filename-only hints (short words that would false-match inside body text)
  if (best.score === 0 && /(photo|picture|portrait|pic\b)/.test(name)) {
    return { type: "photo", confidence: "medium" };
  }
  if (best.score === 0 && /(^| )cv( |\.|$)/.test(name)) return { type: "cv", confidence: "medium" };
  if (best.score === 0 && /(^| )sop( |\.|$)/.test(name)) return { type: "sop", confidence: "medium" };
  if (best.score >= 6) return { type: best.type, confidence: "high" };
  if (best.score >= 3) return { type: best.type, confidence: "medium" };
  if (best.score > 0) return { type: best.type, confidence: "low" };
  return { type: "unknown", confidence: "low" };
}

/* ---------------- field extraction (memory only) ---------------- */

const EDUCATION_PATTERNS: [string, string[]][] = [
  ["PhD", ["doctor of philosophy", "phd", "ph.d"]],
  ["Master", ["master of", "master's degree", "msc", "m.sc", "ma ", "mba", "mphil", "m.phil", "master degree"]],
  ["Bachelor", ["bachelor of", "bachelor's degree", "bsc", "b.sc", "ba ", "bba", "mbbs", "bds", "pharmd", "bachelor degree", "bs "] ],
  ["Diploma (DAE)", ["diploma of associate engineer", "dae", "associate degree"]],
  ["FSc / Intermediate", ["higher secondary", "intermediate", "fsc", "f.sc", "a level", "hssc"]],
  ["Matric", ["secondary school certificate", "matriculation", "matric", "o level", "ssc"]],
];

function extractName(text: string): string {
  const patterns = [
    /(?:candidate(?:'s)? name|student name|applicant name|full name|account title|name of (?:the )?(?:student|candidate|applicant|holder))\s*[:\-]?\s*([A-Za-z][A-Za-z .']{2,48})/i,
    /\bname\s*[:\-]\s*([A-Za-z][A-Za-z .']{2,48})/i,
    /(?:surname|family name)\s*[:\-]?\s*([A-Za-z][A-Za-z .']{1,30})[\s\S]{0,60}?(?:given names?|first names?)\s*[:\-]?\s*([A-Za-z][A-Za-z .']{1,30})/i,
    /(?:given names?|first names?)\s*[:\-]?\s*([A-Za-z][A-Za-z .']{1,30})[\s\S]{0,60}?(?:surname|family name)\s*[:\-]?\s*([A-Za-z][A-Za-z .']{1,30})/i,
    /this is to certify that\s+(?:mr\.?|ms\.?|mrs\.?|miss)?\s*([A-Za-z][A-Za-z .']{2,48}?)(?:\s+has|\s+is|\s+was|,|\n)/i,
    /certify that\s+([A-Za-z][A-Za-z .']{2,48}?)\s+has (?:successfully|completed|passed|been awarded)/i,
  ];
  for (const p of patterns) {
    const m = text.match(p);
    if (!m) continue;
    const stopRe = /\b(date|father|mother|gender|sex|nationality|passport|cnic|identity|roll|reg|dob|birth|overall|band|score|bachelor|master|degree|transcript|test|result|cgpa|percentage|graduation|university|college|account|iban|opening|closing|balance|expiry|valid|surname|given|family)\b.*$/i;
    const part = (v: string | undefined) => clean((v ?? "").replace(stopRe, "")).split(" ").slice(0, 3).join(" ");
    const surnameFirst = /surname|family name/i.test(m[0].slice(0, 30));
    const raw = m[2] ? (surnameFirst ? `${part(m[2])} ${part(m[1])}` : `${part(m[1])} ${part(m[2])}`) : (m[1] ?? "");
    const name = clean(raw).replace(stopRe, "").trim();
    const words = name.split(" ").filter(Boolean);
    if (words.length >= 2 && words.length <= 6 && /^[A-Za-z .']+$/.test(name)) {
      return words.map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(" ");
    }
  }
  return "";
}

export function extractFields(type: DocTypeId, text: string): ScanFields {
  const f: ScanFields = { ...EMPTY_SCAN_FIELDS };
  if (!text.trim()) return f;
  const lower = text.toLowerCase();

  f.name = extractName(text);
  f.dateOfBirth = dateNear(text, ["date of birth", "dob", "born on", "birth date"]);
  f.expiryDate = dateNear(text, [
    "date of expiry", "expiry date", "expires on", "valid until", "valid till",
    "valid through", "expiry", "expiration date",
  ]);
  const nat = text.match(/nationality\s*[:\-]?\s*([A-Za-z][A-Za-z ]{2,30})/i);
  if (nat?.[1]) f.nationality = clean(nat[1]).replace(/\b(sex|gender|date|place|passport)\b.*$/i, "").trim();
  else if (lower.includes("islamic republic of pakistan") || lower.includes("pakistani")) f.nationality = "Pakistani";

  // Masked ID only — the full number is never returned or stored.
  const cnic = text.match(/\b\d{5}-\d{7}-\d\b/);
  const passportNo = text.match(/passport\s*(?:no\.?|number)\s*[:\-]?\s*([A-Z0-9]{6,12})/i);
  if (cnic) f.maskedId = maskNumber(cnic[0]);
  else if (passportNo?.[1]) f.maskedId = maskNumber(passportNo[1]);

  if (["transcripts", "certificates", "cv", "admission"].includes(type)) {
    for (const [level, words] of EDUCATION_PATTERNS) {
      if (words.some((w) => lower.includes(w))) { f.education = level; break; }
    }
    const inst = text.match(/\b((?:University|College|Institute|Board|School|Academy)(?:\s+of)?(?:\s+[A-Z][A-Za-z&.'-]+){0,5})/)
      ?? text.match(/([A-Z][A-Za-z&.'-]+(?:\s+[A-Z][A-Za-z&.'-]+){0,5}\s+(?:University|College|Institute|Board|School|Academy)\b)/);
    if (inst?.[1]) f.institution = clean(inst[1]).replace(/\b(TRANSCRIPT|Student|Candidate|Name|Bachelor|Master|Degree|Certificate|Result|Marks)\b.*$/, "").trim().slice(0, 80);
    f.field = fieldForQuery(text.slice(0, 4000)) ?? "";
    const cgpa = text.match(/cgpa\s*[:\-]?\s*([0-4](?:\.\d{1,2})?)\s*(?:\/\s*4(?:\.0)?)?/i)
      ?? text.match(/\b([0-4]\.\d{1,2})\s*\/\s*4(?:\.0)?\b/);
    if (cgpa?.[1]) f.cgpa = cgpa[1];
    const pct = text.match(/(?:percentage|marks obtained|obtained marks|total marks|aggregate)[^\d%]{0,40}(\d{2}(?:\.\d{1,2})?)\s*%/i)
      ?? text.match(/\b(\d{2}(?:\.\d{1,2})?)\s*%\s*(?:marks|aggregate|overall)?/i);
    if (pct?.[1]) {
      const v = Number(pct[1]);
      if (v >= 30 && v <= 100) f.marksPercent = String(Math.round(v));
    }
    const grad = text.match(/(?:graduat(?:ed|ion)|passed|completed|awarded|session|year of passing)[^\d]{0,30}((?:19|20)\d{2})/i)
      ?? text.match(/\b((?:19|20)\d{2})\s*[-–]\s*((?:19|20)\d{2})\b/);
    if (grad) f.graduationYear = grad[2] ?? grad[1] ?? "";
  }

  if (type === "ielts" || lower.includes("ielts") || lower.includes("overall band")) {
    f.languageTest = lower.includes("pte") ? "PTE" : lower.includes("toefl") ? "TOEFL" : lower.includes("duolingo") ? "Duolingo" : "IELTS";
    const band = text.match(/overall(?:\s+band)?(?:\s+score)?\s*[:\-]?\s*([0-9](?:\.[05])?)/i)
      ?? text.match(/band\s*score\s*[:\-]?\s*([0-9](?:\.[05])?)/i);
    if (band?.[1]) f.languageScore = band[1];
    if (!f.expiryDate) {
      const testDate = dateNear(text, ["test date", "date of test", "test report form date"]);
      // Language results are commonly accepted for about two years;
      // the user must confirm the exact rule with the institution.
      if (testDate) {
        const d = new Date(`${testDate}T00:00:00`);
        d.setFullYear(d.getFullYear() + 2);
        f.expiryDate = isoLocalDate(d); // local date — UTC slice shifted a day in PKT
      }
    }
  }

  if (["cv", "experience", "offer", "employment"].includes(type)) {
    const exp = text.match(/(\d{1,2}(?:\.\d)?)\s*\+?\s*years?(?:\s+of)?\s+(?:work\s+)?experience/i)
      ?? text.match(/experience[^\d]{0,25}(\d{1,2}(?:\.\d)?)\s*years?/i);
    if (exp?.[1]) f.experienceYears = exp[1];
    if (!f.field) f.field = fieldForQuery(text.slice(0, 4000)) ?? "";
    // Trade read straight from the CV / experience letter, so a Work user
    // never has to pick their trade from a list below.
    const TRADE_WORDS: [string, string[]][] = [
      ["Electrician", ["electrician", "electrical technician"]],
      ["Plumber", ["plumber", "plumbing"]],
      ["Welder", ["welder", "welding"]],
      ["Driver", ["driver", "driving licence", "driving license"]],
      ["Nurse", ["nurse", "nursing"]],
      ["Doctor", ["doctor", "mbbs", "medical officer"]],
      ["Chef", ["chef", "cook", "kitchen"]],
      ["Mason", ["mason", "masonry"]],
      ["Painter", ["painter", "painting"]],
      ["Scaffolder", ["scaffolder", "scaffolding"]],
      ["Steel Fixer", ["steel fixer", "steel fixing"]],
      ["Security Guard", ["security guard"]],
      ["Cleaner", ["cleaner", "cleaning"]],
      ["Housekeeping", ["housekeeping", "housekeeper"]],
      ["Technician", ["technician"]],
      ["IT", ["software developer", "software engineer", "web developer", "computer operator", "data entry", "it support"]],
      ["Engineer", ["engineer", "engineering"]],
      ["Construction Worker", ["construction worker", "construction labour", "construction labor"]],
      ["Manufacturing Worker", ["machine operator", "factory worker", "manufacturing"]],
      ["Agriculture Worker", ["agriculture worker", "farm worker"]],
    ];
    for (const [trade, words] of TRADE_WORDS) {
      if (words.some((w) => lower.includes(w))) { f.trade = trade; break; }
    }
  }
  return f;
}

/** Merge per-document fields into one auto-filled profile (first value wins). */
export function mergeScanFields(all: ScanFields[]): ScanFields {
  const out: ScanFields = { ...EMPTY_SCAN_FIELDS };
  for (const f of all) {
    (Object.keys(out) as (keyof ScanFields)[]).forEach((k) => {
      if (!out[k] && f[k]) out[k] = f[k];
    });
  }
  return out;
}

/** Names that do not match across documents (spelling check). */
export function nameMismatches(names: string[]): string[] {
  const norm = (s: string) => s.toLowerCase().replace(/[^a-z ]/g, "").split(" ").filter(Boolean).sort().join(" ");
  const uniq = [...new Map(names.filter(Boolean).map((n) => [norm(n), n])).values()];
  return uniq.length > 1 ? uniq : [];
}

/* ---------------- PDF text extraction (local, no upload) ---------------- */

function decodeLiteral(raw: string): string {
  return raw.replace(/\\([nrtbf()\\]|\d{1,3})/g, (_m, g: string) => {
    if (g === "n" || g === "r") return "\n";
    if (g === "t") return " ";
    if (/^\d+$/.test(g)) return String.fromCharCode(parseInt(g, 8));
    return g;
  });
}

function decodeHex(hex: string): string {
  const cleanHex = hex.replace(/\s+/g, "");
  const bytes: number[] = [];
  for (let i = 0; i + 1 < cleanHex.length; i += 2) bytes.push(parseInt(cleanHex.slice(i, i + 2), 16));
  // UTF-16BE (common for embedded-font PDFs)
  if (bytes.length >= 2 && (bytes[0] === 0xfe && bytes[1] === 0xff || bytes.filter((b, i) => i % 2 === 0 && b === 0).length > bytes.length / 4)) {
    let out = "";
    for (let i = 0; i + 1 < bytes.length; i += 2) {
      const code = ((bytes[i] ?? 0) << 8) | (bytes[i + 1] ?? 0);
      if (code > 31 && code < 0xfffd) out += String.fromCharCode(code);
    }
    return out;
  }
  return bytes.map((b) => String.fromCharCode(b)).join("");
}

async function inflate(bytes: Uint8Array): Promise<Uint8Array | null> {
  for (const format of ["deflate", "deflate-raw"] as const) {
    try {
      const stream = new Blob([bytes as BlobPart]).stream()
        .pipeThrough(new DecompressionStream(format));
      return new Uint8Array(await new Response(stream).arrayBuffer());
    } catch { /* try next format */ }
  }
  return null;
}

function textFromContentStream(content: string): string {
  const parts: string[] = [];
  const tokenRe = /\((?:\\.|[^()\\])*\)\s*(?:Tj|'|")|\[(?:[^\]]|\](?!\s*TJ))*\]\s*TJ|<([0-9A-Fa-f\s]{4,})>\s*(?:Tj|'|")|T\*|Td|TD/g;
  let m: RegExpExecArray | null;
  while ((m = tokenRe.exec(content)) !== null) {
    const tok = m[0];
    if (tok === "T*" || tok === "Td" || tok === "TD") { parts.push("\n"); continue; }
    if (m[1]) { parts.push(decodeHex(m[1])); continue; }
    const strings = tok.match(/\((?:\\.|[^()\\])*\)/g) ?? [];
    for (const s of strings) parts.push(decodeLiteral(s.slice(1, -1)));
    parts.push(" ");
  }
  return parts.join(" ");
}

/**
 * Extract readable text from a PDF in the browser. Works for PDFs with a
 * real text layer (most official letters, statements, certificates).
 * Scanned-image PDFs have no text layer — the caller warns honestly.
 */
export async function extractPdfText(
  bytes: Uint8Array,
  opts?: { cancelled?: () => boolean; onProgress?: (pct: number) => void },
): Promise<string> {
  const latin = new TextDecoder("latin1").decode(bytes);
  const streamRe = /stream\r?\n/g;
  const chunks: string[] = [];
  let match: RegExpExecArray | null;
  let scanned = 0;
  while ((match = streamRe.exec(latin)) !== null) {
    if (opts?.cancelled?.()) throw new Error("CANCELLED");
    const start = match.index + match[0].length;
    const end = latin.indexOf("endstream", start);
    if (end < 0) break;
    const dict = latin.slice(Math.max(0, match.index - 400), match.index);
    const raw = bytes.slice(start, end);
    // Trim trailing newline before endstream
    let data = raw;
    while (data.length && (data[data.length - 1] === 10 || data[data.length - 1] === 13)) data = data.slice(0, -1);
    let content: string | null = null;
    if (/FlateDecode/.test(dict)) {
      const inflated = await inflate(data);
      if (inflated) content = new TextDecoder("latin1").decode(inflated);
    } else if (!/Image|XObject|FontFile/.test(dict)) {
      content = new TextDecoder("latin1").decode(data);
    }
    if (content && /(Tj|TJ|BT)/.test(content)) chunks.push(textFromContentStream(content));
    scanned++;
    if (scanned % 8 === 0) {
      opts?.onProgress?.(Math.min(95, Math.round((end / latin.length) * 100)));
      await new Promise<void>((r) => setTimeout(r, 0));
    }
    if (chunks.join(" ").length > 120_000) break; // enough for detection
    streamRe.lastIndex = end + 9;
  }
  opts?.onProgress?.(100);
  return clean(chunks.join("\n")).slice(0, 120_000);
}

/* ---------------- image quality + OCR (local) ---------------- */

interface TextDetectorLike {
  detect: (source: ImageBitmap) => Promise<{ rawValue: string }[]>;
}

export function ocrAvailable(): boolean {
  return typeof window !== "undefined" && "TextDetector" in window;
}

async function ocrImage(bitmap: ImageBitmap): Promise<string> {
  const ctor = (window as unknown as { TextDetector?: new () => TextDetectorLike }).TextDetector;
  if (!ctor) return "";
  try {
    const detector = new ctor();
    const found = await detector.detect(bitmap);
    return found.map((x) => x.rawValue).join("\n");
  } catch {
    return "";
  }
}

export interface ImageQuality {
  width: number; height: number;
  warnings: ScanWarningCode[];
}

export async function analyseImage(blob: Blob): Promise<{ quality: ImageQuality; text: string; ocrUsed: boolean }> {
  const bitmap = await createImageBitmap(blob);
  const warnings: ScanWarningCode[] = [];
  const { width, height } = bitmap;
  if (Math.min(width, height) < 600) warnings.push("low-res");
  try {
    const scale = Math.min(1, 320 / Math.max(width, height));
    const w = Math.max(2, Math.round(width * scale));
    const h = Math.max(2, Math.round(height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = w; canvas.height = h;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (ctx) {
      ctx.drawImage(bitmap, 0, 0, w, h);
      const data = ctx.getImageData(0, 0, w, h).data;
      const gray = new Float32Array(w * h);
      let sum = 0;
      for (let i = 0; i < w * h; i++) {
        const g = 0.299 * (data[i * 4] ?? 0) + 0.587 * (data[i * 4 + 1] ?? 0) + 0.114 * (data[i * 4 + 2] ?? 0);
        gray[i] = g; sum += g;
      }
      const mean = sum / (w * h);
      let variance = 0;
      for (const g of gray) variance += (g - mean) ** 2;
      const std = Math.sqrt(variance / (w * h));
      if (mean < 70) warnings.push("dark");
      if (mean > 235) warnings.push("bright");
      if (std < 28) warnings.push("low-contrast");
      // Sharpness: variance of Laplacian — low means blurry.
      let lapSum = 0, lapSq = 0, n = 0;
      for (let y = 1; y < h - 1; y++) {
        for (let x = 1; x < w - 1; x++) {
          const i = y * w + x;
          const lap = 4 * (gray[i] ?? 0) - (gray[i - 1] ?? 0) - (gray[i + 1] ?? 0) - (gray[i - w] ?? 0) - (gray[i + w] ?? 0);
          lapSum += lap; lapSq += lap * lap; n++;
        }
      }
      const lapVar = n ? lapSq / n - (lapSum / n) ** 2 : 0;
      if (lapVar < 60) warnings.push("blurry");
      // Cropped: strong content touching all four edges suggests cut-off edges.
      const edgeDark = (idxs: number[]) => idxs.filter((i) => (gray[i] ?? 255) < mean - 40).length / Math.max(1, idxs.length);
      const top = Array.from({ length: w }, (_, x) => x);
      const bottom = Array.from({ length: w }, (_, x) => (h - 1) * w + x);
      const left = Array.from({ length: h }, (_, y) => y * w);
      const right = Array.from({ length: h }, (_, y) => y * w + (w - 1));
      if (edgeDark(top) > 0.25 && edgeDark(bottom) > 0.25 && edgeDark(left) > 0.25 && edgeDark(right) > 0.25) {
        warnings.push("cropped");
      }
    }
  } catch { /* quality analysis is best-effort */ }
  const text = await ocrImage(bitmap);
  bitmap.close();
  return { quality: { width, height, warnings }, text, ocrUsed: text.length > 0 };
}

/* ---------------- scan one file ---------------- */

export async function scanFile(
  file: { blob: Blob; name: string; kind: "pdf" | "image" },
  opts?: { cancelled?: () => boolean; onProgress?: (pct: number) => void },
): Promise<ScanResult> {
  const warnings: ScanWarningCode[] = [];
  if (file.blob.size > 15 * 1024 * 1024) warnings.push("large-file");
  let text = "";
  let ocrUsed = false;

  // Content hash for duplicate detection — memory only, never saved.
  let hash = "";
  try {
    const digest = await crypto.subtle.digest("SHA-256", await file.blob.arrayBuffer());
    hash = [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
  } catch { /* hash is optional */ }

  if (file.kind === "pdf") {
    if (file.blob.size <= 40 * 1024 * 1024) {
      text = await extractPdfText(new Uint8Array(await file.blob.arrayBuffer()), opts);
    }
    if (text.replace(/\s/g, "").length < 40) warnings.push("no-text-pdf");
  } else {
    const analysed = await analyseImage(file.blob);
    warnings.push(...analysed.quality.warnings);
    text = analysed.text;
    ocrUsed = analysed.ocrUsed;
    if (!ocrAvailable()) warnings.push("no-ocr");
    else if (text.replace(/\s/g, "").length < 20) warnings.push("few-words");
    // Portrait image with no readable text is most likely a photo.
    const { width, height } = analysed.quality;
    if (!text.trim() && height > width && width >= 300 && width <= 1600) {
      const fields = extractFields("photo", "");
      return { type: "photo", confidence: "medium", warnings, fields, textChars: 0, ocrUsed, hash };
    }
  }

  const detected = detectDocType(file.name, text);
  if (detected.confidence === "low") warnings.push("type-unsure");
  const fields = extractFields(detected.type, text);
  if (fields.expiryDate) {
    const days = Math.ceil((new Date(`${fields.expiryDate}T00:00:00`).getTime() - Date.now()) / 86400000);
    if (days < 0) warnings.push("expired");
    else if (days < 180) warnings.push("expiring-soon");
  }
  // `text` goes out of scope here — only derived fields are returned.
  return {
    type: detected.type,
    confidence: detected.confidence,
    warnings: [...new Set(warnings)],
    fields,
    textChars: text.length,
    ocrUsed,
    hash,
  };
}
