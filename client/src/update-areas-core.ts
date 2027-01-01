/* Updates areas (31 Dec 2026 owner ask): "Updates ke andar bhi alag
   alag kar dena hai ke jobs ki alag updates hain, study ki alag
   updates hain, aur jo doosre visas hain un ke naye rules alag.
   Banda apni marzi se select kare kaun si updates dekhni hain."

   One pure classifier: every feed item lands in exactly ONE area.
   The stored category decides first (scholarship → Study, job →
   Jobs, hajj-umrah → Hajj/Umrah, university → Universities); the
   broad "visa" category is split by its own official wording into
   Visit / Business / Family-Spouse / Medical / Transit, and
   anything left is Visa Rules & Fees. A job can never appear under
   Study and a scholarship never under Jobs — mixing is impossible
   by construction, and tests pin it. */

export type UpdateArea =
  | "study" | "jobs" | "visit" | "business" | "family"
  | "medical" | "transit" | "hajj-umrah" | "visa-rules" | "universities";

export const UPDATE_AREAS: { id: UpdateArea | "all"; en: string; ur: string }[] = [
  { id: "all", en: "All updates", ur: "Sab updates" },
  { id: "study", en: "Study Updates", ur: "Study Updates" },
  { id: "jobs", en: "Jobs Updates", ur: "Jobs Updates" },
  { id: "visit", en: "Visit Visa", ur: "Visit Visa" },
  { id: "business", en: "Business Visa", ur: "Business Visa" },
  { id: "family", en: "Family / Spouse", ur: "Family / Spouse" },
  { id: "medical", en: "Medical Visa", ur: "Medical Visa" },
  { id: "transit", en: "Transit Visa", ur: "Transit Visa" },
  { id: "hajj-umrah", en: "Hajj & Umrah", ur: "Hajj & Umrah" },
  { id: "visa-rules", en: "Visa Rules & Fees", ur: "Visa Rules & Fees" },
  { id: "universities", en: "Universities", ur: "Universities" },
];

export function updateAreaLabel(area: UpdateArea): string {
  return UPDATE_AREAS.find((a) => a.id === area)?.en ?? area;
}

const FAMILY_RE = /\b(spouse|family (visa|reunification|permit|member)|partner visa|dependent|dependant|marriage visa|fianc)/i;
const MEDICAL_RE = /\b(medical (visa|treatment)|patient visa|treatment visa|healthcare visa)\b/i;
const TRANSIT_RE = /\b(transit visa|airport transit|transit without visa)\b/i;
const BUSINESS_RE = /\b(business (visa|visitor|travel)|investor visa|entrepreneur visa|startup visa|start-up visa|trade fair|conference visa)\b/i;
const VISIT_RE = /\b(visitor visa|visit visa|tourist visa|tourism visa|b1\/b2|b-?2 visa|schengen (short-stay|visa)|eta\b|e-?visa for tourism)\b/i;

/** Exactly one area per item. Stored category wins; only the broad
 *  "visa" bucket is split by wording, most specific first. */
export function updateAreaOf(item: {
  category: string; title: string; snippet?: string;
}): UpdateArea {
  switch (item.category) {
    case "scholarship": return "study";
    case "job": return "jobs";
    case "hajj-umrah": return "hajj-umrah";
    case "university": return "universities";
    default: break;
  }
  const text = `${item.title} ${item.snippet ?? ""}`;
  if (FAMILY_RE.test(text)) return "family";
  if (MEDICAL_RE.test(text)) return "medical";
  if (TRANSIT_RE.test(text)) return "transit";
  if (BUSINESS_RE.test(text)) return "business";
  if (VISIT_RE.test(text)) return "visit";
  return "visa-rules";
}
