/* Pure calculator logic for the Tools hub (extracted 30 Dec 2026
   during the 100-demo-user test so every tool's maths can be tested
   with real-like inputs, and edge cases fixed in one place):
   - negative / nonsense typed amounts never produce negative money,
     percentages above 100, CGPA above 4.00 or fractional people;
   - Schengen overlapping trips are merged, never double-counted,
     and a trip with exit before entry is reported, not silently
     dropped;
   - timeline .ics dates are local calendar dates (no UTC shift).
   The UI components in tools.tsx / more-features.tsx render these
   results; they do not re-implement the maths. */

export const num = (v: string): number => {
  const n = parseFloat(v);
  return Number.isFinite(n) ? n : 0;
};
/** Money / counts typed by a person: never below zero. */
export const nonNeg = (v: string): number => Math.max(0, num(v));

/* ---------- IELTS ---------- */
export function ieltsOverall(scores: [number, number, number, number]): {
  avg: number; overall: number; weakestIndex: number;
} {
  const clamped = scores.map((s) => Math.min(9, Math.max(0, s))) as [number, number, number, number];
  const avg = clamped.reduce((a, b) => a + b, 0) / 4;
  // Official rule: average rounded to nearest half band; .25 rounds
  // up to next half, .75 up to next whole.
  const overall = Math.round(avg * 2 + 1e-9) / 2;
  return { avg, overall, weakestIndex: clamped.indexOf(Math.min(...clamped)) };
}

/* ---------- Marks / GPA ---------- */
export function marksResult(obtained: string, total: string, passPct: string): {
  pct: number; german: number | null; overTotal: boolean; belowPass: boolean;
} {
  const o = nonNeg(obtained), t = nonNeg(total), p = Math.min(99, nonNeg(passPct));
  const pct = t > 0 ? Math.min(100, (o / t) * 100) : 0;
  // Modified Bavarian formula (uni-assist estimate, 1.0 best, 4.0 pass).
  const german = t > 0 && pct >= p ? 1 + 3 * ((100 - pct) / (100 - p)) : null;
  return { pct, german, overTotal: t > 0 && o > t, belowPass: t > 0 && pct < p };
}
export function cgpaResult(semesters: { gpa: string; credits: string }[]): {
  cgpa: number | null; invalid: boolean;
} {
  let pts = 0, cr = 0, invalid = false;
  for (const s of semesters) {
    const g = num(s.gpa), c = num(s.credits);
    if (s.gpa.trim() && (g < 0 || g > 4)) invalid = true;
    if (g > 0 && g <= 4 && c > 0) { pts += g * c; cr += c; }
  }
  return { cgpa: cr > 0 ? pts / cr : null, invalid };
}

/* ---------- Age + passport ---------- */
export function exactAge(dob: string, onDate: string): { years: number; months: number; days: number } | null {
  if (!dob) return null;
  const b = new Date(`${dob}T00:00:00`);
  const at = onDate ? new Date(`${onDate}T00:00:00`) : new Date();
  if (Number.isNaN(b.getTime()) || Number.isNaN(at.getTime()) || at < b) return null;
  let years = at.getFullYear() - b.getFullYear();
  let months = at.getMonth() - b.getMonth();
  let days = at.getDate() - b.getDate();
  if (days < 0) { months -= 1; days += new Date(at.getFullYear(), at.getMonth(), 0).getDate(); }
  if (months < 0) { years -= 1; months += 12; }
  return { years, months, days };
}
export function passportMonthsLeft(expiry: string, travel: string): number | null {
  if (!expiry || !travel) return null;
  const e = new Date(`${expiry}T00:00:00`), tr = new Date(`${travel}T00:00:00`);
  if (Number.isNaN(e.getTime()) || Number.isNaN(tr.getTime())) return null;
  return (e.getTime() - tr.getTime()) / (1000 * 60 * 60 * 24 * 30.44);
}

/* ---------- Currency / funds / cost / savings ---------- */
export function currencyResult(amount: string, rate: string, feePct: string): {
  pkr: number; low: number; high: number; withFee: number; reverse100k: number;
} | null {
  const a = nonNeg(amount), r = nonNeg(rate);
  if (a <= 0 || r <= 0) return null;
  const pkr = a * r;
  return {
    pkr, low: pkr * 0.99, high: pkr * 1.01,
    withFee: pkr * (1 + Math.min(100, nonNeg(feePct)) / 100),
    reverse100k: 100000 / r,
  };
}
export function fundsResult(target: number, have: string, monthly: string): {
  shortfall: number; months: number | null; progressPct: number;
} {
  const t = Math.max(0, target), h = nonNeg(have), m = nonNeg(monthly);
  const shortfall = Math.max(0, t - h);
  return {
    shortfall,
    months: m > 0 ? Math.ceil(shortfall / m) : null,
    progressPct: t > 0 ? Math.min(100, (h / t) * 100) : 0,
  };
}
export function costTotal(values: string[]): number {
  return values.reduce((sum, v) => sum + nonNeg(v), 0);
}
export function savingsResult(total: string, saved: string, monthly: string, months: string): {
  remaining: number; monthsNeeded: number; neededMonthly: number; pct: number;
} {
  const t = nonNeg(total), s = nonNeg(saved), m = nonNeg(monthly), mo = Math.floor(nonNeg(months));
  const remaining = Math.max(0, t - s);
  return {
    remaining,
    monthsNeeded: m > 0 ? Math.ceil(remaining / m) : 0,
    neededMonthly: mo > 0 ? Math.ceil(remaining / mo) : 0,
    pct: t > 0 ? Math.min(100, Math.round((s / t) * 100)) : 0,
  };
}

/* ---------- Chancenkarte / salary / family ---------- */
export function chancenkarteTotal(parts: number[]): number {
  return parts.reduce((a, b) => a + Math.max(0, b), 0);
}
export function salaryResult(salary: string, costs: string[], remit: string): {
  left: number; pctOfSalary: number; canRemit: boolean;
} {
  const s = nonNeg(salary);
  const left = s - costs.reduce((a, c) => a + nonNeg(c), 0);
  return {
    left,
    pctOfSalary: s > 0 ? Math.round((left / s) * 100) : 0,
    canRemit: left >= nonNeg(remit),
  };
}
export function familyResult(spouse: string, children: string, feeEach: string): {
  people: number; totalFee: number;
} {
  const sp = Math.min(1, Math.floor(nonNeg(spouse)));
  const ch = Math.min(20, Math.floor(nonNeg(children)));
  const people = 1 + sp + ch;
  return { people, totalFee: people * nonNeg(feeEach) };
}

/* ---------- Timeline (local dates, no UTC shift) ---------- */
export const isoLocalDate = (d: Date): string =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export function timelineSteps(
  goalIso: string,
  plan: [number, string][],
  today = new Date(),
): { iso: string; what: string; past: boolean }[] {
  if (!goalIso) return [];
  const base = new Date(`${goalIso}T00:00:00`);
  if (Number.isNaN(base.getTime())) return [];
  const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  return plan.map(([days, what]) => {
    const d = new Date(base.getFullYear(), base.getMonth(), base.getDate() - days);
    return { iso: isoLocalDate(d), what, past: days > 0 && d < todayStart };
  });
}

/* ---------- Schengen 90/180 ---------- */
export function schengenResult(
  trips: { entry: string; exit: string }[],
  plannedEntry: string,
  today = new Date(),
): { used: number; left: number; invalidTrips: number } | null {
  const day = 86400000;
  let invalidTrips = 0;
  const stays: { e: number; x: number }[] = [];
  for (const t of trips) {
    if (!t.entry && !t.exit) continue;
    const e = new Date(`${t.entry}T00:00:00`).getTime();
    const x = new Date(`${t.exit}T00:00:00`).getTime();
    if (!Number.isFinite(e) || !Number.isFinite(x) || x < e) { invalidTrips += 1; continue; }
    stays.push({ e, x });
  }
  if (stays.length === 0 && !plannedEntry && invalidTrips === 0) return null;
  const ref = plannedEntry
    ? new Date(`${plannedEntry}T00:00:00`).getTime()
    : new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();
  if (!Number.isFinite(ref)) return null;
  const windowStart = ref - 179 * day;
  // Clip to the 180-day window, then MERGE overlaps so the same day
  // is never counted twice (found in the 100-demo-user test).
  const clipped = stays
    .map((s) => ({ e: Math.max(s.e, windowStart), x: Math.min(s.x, ref) }))
    .filter((s) => s.x >= s.e)
    .sort((a, b) => a.e - b.e);
  let used = 0;
  let cur: { e: number; x: number } | null = null;
  for (const s of clipped) {
    if (!cur) { cur = { ...s }; continue; }
    if (s.e <= cur.x + day) { cur.x = Math.max(cur.x, s.x); continue; }
    used += Math.round((cur.x - cur.e) / day) + 1;
    cur = { ...s };
  }
  if (cur) used += Math.round((cur.x - cur.e) / day) + 1;
  return { used, left: Math.max(0, 90 - used), invalidTrips };
}

/* ---------- Scam red flags ---------- */
export type ScamLevel = "none" | "caution" | "high" | "scam";
export function scamResult(weights: number[], checked: boolean[]): { score: number; level: ScamLevel } {
  const score = weights.reduce((sum, w, i) => sum + (checked[i] ? w : 0), 0);
  const level: ScamLevel = score === 0 ? "none" : score <= 2 ? "caution" : score <= 5 ? "high" : "scam";
  return { score, level };
}

/* ---------- Final mistake-check helpers ---------- */
export const namesMatch = (a: string, b: string): boolean => {
  const norm = (x: string) => x.trim().toLowerCase().replace(/\s+/g, " ");
  return !!a.trim() && !!b.trim() && norm(a) === norm(b);
};
export function fileSizeOk(sizeMb: string, limitMb: string): boolean | null {
  if (!sizeMb.trim() || !limitMb.trim()) return null;
  const s = num(sizeMb), l = num(limitMb);
  if (s < 0 || l <= 0) return false;
  return s <= l;
}

/* ---------- Passport & document expiry (31 Dec 2026) ----------
   Dates only — never a passport/document number, name or bank detail.
   Pure browser maths: nothing is saved or sent. No country-specific
   validity rule is claimed here; levels are honest general warnings
   and the UI tells the user to confirm the exact rule on the
   destination country's official website. Document lines use only
   the expiry date the user typed — no fixed validity period (for
   example a language-test lifetime) is asserted. */
export type ExpiryLevel = "expired" | "strong" | "warning" | "ok";
export type DocExpiryLevel = "expired" | "within30" | "within90" | "ok";

const parseDay = (iso: string): Date | null => {
  if (!iso) return null;
  const d = new Date(`${iso}T00:00:00`);
  return Number.isNaN(d.getTime()) ? null : d;
};
const addMonths = (d: Date, months: number): Date => {
  const out = new Date(d.getFullYear(), d.getMonth() + months, 1);
  const lastDay = new Date(out.getFullYear(), out.getMonth() + 1, 0).getDate();
  out.setDate(Math.min(d.getDate(), lastDay));
  return out;
};
/* Calendar-consistent months so the displayed number never
   contradicts the 3/6-month warning band (1 Jan → 1 Jul = 6.0). */
const monthsBetween = (from: Date, to: Date): number => {
  if (to < from) return -monthsBetween(to, from);
  let whole = (to.getFullYear() - from.getFullYear()) * 12 + (to.getMonth() - from.getMonth());
  if (addMonths(from, whole) > to) whole -= 1;
  const start = addMonths(from, whole);
  const span = addMonths(from, whole + 1).getTime() - start.getTime();
  return whole + (span > 0 ? (to.getTime() - start.getTime()) / span : 0);
};

export interface DocumentExpiryInput {
  travelDate: string;
  passportExpiry: string;
  returnDate: string;
  blankPages: "" | "0" | "1" | "2+";
  languageExpiry: string;
  medicalExpiry: string;
  policeExpiry: string;
}
export interface DocumentExpiryResult {
  errors: ("travelMissing" | "passportMissing" | "blankPagesMissing" | "returnBeforeTravel")[];
  passport: { monthsAfterTravel: number; level: ExpiryLevel } | null;
  returnValidity: { monthsAfterReturn: number; level: ExpiryLevel } | null;
  blankPages: { value: "0" | "1" | "2+"; level: ExpiryLevel } | null;
  documents: { key: "language" | "medical" | "police"; expiry: string; daysAfterTravel: number; level: DocExpiryLevel }[];
}

const passportLevel = (from: Date, expiry: Date): ExpiryLevel =>
  expiry < from ? "expired"
    : expiry < addMonths(from, 3) ? "strong"
    : expiry < addMonths(from, 6) ? "warning"
    : "ok";

export function documentExpiryCheck(input: DocumentExpiryInput): DocumentExpiryResult {
  const travel = parseDay(input.travelDate);
  const expiry = parseDay(input.passportExpiry);
  const ret = parseDay(input.returnDate);
  const errors: DocumentExpiryResult["errors"] = [];
  if (!travel) errors.push("travelMissing");
  if (!expiry) errors.push("passportMissing");
  if (!input.blankPages) errors.push("blankPagesMissing");
  if (travel && ret && ret < travel) errors.push("returnBeforeTravel");

  const passport = travel && expiry
    ? { monthsAfterTravel: monthsBetween(travel, expiry), level: passportLevel(travel, expiry) }
    : null;
  const returnValidity = ret && expiry && !(travel && ret < travel)
    ? { monthsAfterReturn: monthsBetween(ret, expiry), level: passportLevel(ret, expiry) }
    : null;
  const blankPages = input.blankPages
    ? {
        value: input.blankPages,
        level: (input.blankPages === "0" ? "strong" : input.blankPages === "1" ? "warning" : "ok") as ExpiryLevel,
      }
    : null;

  const documents: DocumentExpiryResult["documents"] = [];
  if (travel) {
    const docs: [DocumentExpiryResult["documents"][number]["key"], string][] = [
      ["language", input.languageExpiry],
      ["medical", input.medicalExpiry],
      ["police", input.policeExpiry],
    ];
    for (const [key, iso] of docs) {
      const d = parseDay(iso);
      if (!d) continue;
      const days = Math.round((d.getTime() - travel.getTime()) / 86400000);
      documents.push({
        key, expiry: iso, daysAfterTravel: days,
        level: days < 0 ? "expired" : days <= 30 ? "within30" : days <= 90 ? "within90" : "ok",
      });
    }
  }
  return { errors, passport, returnValidity, blankPages, documents };
}
