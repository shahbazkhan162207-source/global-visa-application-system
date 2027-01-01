/* Pure automation helpers (30 Dec 2026 full-software automation).
   Structured extraction + confidence classification for official
   updates. Rules that must never break:
   - A deadline/fee is extracted ONLY when the official text states
     it explicitly next to deadline/fee wording. Otherwise the
     field stays "Check official page" — never invented.
   - Eligibility or fee changes are NEVER high confidence: they go
     to the owner review queue, not auto-publish.
   - Auto-publish (Guide card) needs a verified watchlist source
     with a structured deadline/closure, or an official page whose
     explicit deadline was extracted AND which carries no
     eligibility/fee-change wording. */

const MONTH_NAMES: Record<string, number> = {
  january: 0, february: 1, march: 2, april: 3, may: 4, june: 5,
  july: 6, august: 7, september: 8, october: 9, november: 10, december: 11,
};
const MONTH_RE = "(January|February|March|April|May|June|July|August|September|October|November|December)";

export interface ExtractedDeadline { text: string; date: string | null }

function isoDate(y: number, m: number, d: number): string | null {
  if (d < 1 || d > 31 || m < 0 || m > 11) return null;
  const dt = new Date(Date.UTC(y, m, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m || dt.getUTCDate() !== d) return null;
  return dt.toISOString().slice(0, 10);
}

/** Explicit deadline only: a date within ~90 chars after deadline
 *  wording (deadline / closes / last date / apply by / open until),
 *  or a verified openUntil supplied by the watchlist registry. */
export function extractDeadline(
  title: string, snippet: string, openUntil?: string,
): ExtractedDeadline {
  if (openUntil && /^\d{4}-\d{2}-\d{2}$/.test(openUntil)) {
    const stated = `${title} ${snippet}`.match(
      new RegExp(`(?:deadline|closes?|last date|apply by|open until)[^.]{0,90}?\\b(\\d{1,2})\\s+${MONTH_RE}\\s+(20\\d{2})\\b`, "i"),
    ) ?? `${title} ${snippet}`.match(
      new RegExp(`(?:deadline|closes?|last date|apply by|open until)[^.]{0,90}?\\b${MONTH_RE}\\s+(\\d{1,2}),?\\s+(20\\d{2})\\b`, "i"),
    );
    return {
      text: stated ? clean(stated[0]) : `Deadline ${openUntil} (verified watchlist date — confirm time zone on the official page)`,
      date: openUntil,
    };
  }
  const text = `${title}. ${snippet}`;
  const patterns: { re: RegExp; dayFirst: boolean }[] = [
    { re: new RegExp(`(?:deadline|closes?|closing date|last date|apply by|applications? (?:close|end)|open until|submit by)[^.]{0,90}?\\b(\\d{1,2})\\s+${MONTH_RE}\\s+(20\\d{2})\\b`, "i"), dayFirst: true },
    { re: new RegExp(`(?:deadline|closes?|closing date|last date|apply by|applications? (?:close|end)|open until|submit by)[^.]{0,90}?\\b${MONTH_RE}\\s+(\\d{1,2}),?\\s+(20\\d{2})\\b`, "i"), dayFirst: false },
  ];
  for (const { re, dayFirst } of patterns) {
    const m = text.match(re);
    if (!m) continue;
    const day = Number(dayFirst ? m[1] : m[2]);
    const month = MONTH_NAMES[((dayFirst ? m[2] : m[1]) ?? "").toLowerCase()] ?? -1;
    const year = Number(m[3]);
    const date = isoDate(year, month, day);
    if (date) return { text: clean(m[0]), date };
  }
  return { text: "Check official page — no exact deadline extracted", date: null };
}

/** Explicit applying fee only: "no application fee" or a money amount
 *  in the same sentence as fee wording. Salary/threshold amounts are
 *  never labelled a fee. */
export function extractFee(title: string, snippet: string): string {
  const text = `${title}. ${snippet}`;
  if (/\bno (?:application |applying )?fee\b/i.test(text) || /\bfree to apply\b/i.test(text)) {
    return "FREE — official text says no application fee (confirm on the official page)";
  }
  for (const sentence of text.split(/(?<=[.!?])\s+/)) {
    if (!/\bfee\b/i.test(sentence)) continue;
    if (/\b(salary|threshold|income|allowance|stipend|tuition)\b/i.test(sentence) && !/\bapplication fee\b/i.test(sentence)) continue;
    const money = sentence.match(/(?:£|\$|€|Rs\.?|PKR|USD|EUR|GBP|AED|QAR|DKK|PLN|CZK|SEK|NOK|CHF|CAD|AUD)\s?[\d,]+(?:\.\d+)?/i);
    if (money) return `${clean(sentence).slice(0, 220)}`;
  }
  return "Check official page — exact applying fee not extracted";
}

function clean(s: string): string {
  return s.replace(/\s+/g, " ").trim().replace(/^[.\s]+/, "");
}

export type Confidence = "high" | "medium" | "low";
export interface Classification { confidence: Confidence; autoPublish: boolean; reason: string }

const SENSITIVE_RE = /\b(eligib\w*|fee|fees|salary|threshold|quota|refund|instalment|installment)\b/i;

export function classifyOfficialItem(input: {
  title: string; snippet: string; watchlist: boolean; verifiedAt?: string;
  openUntil?: string; status: string; deadlineDate: string | null;
  closureText: string; fetchFailed?: boolean;
}): Classification {
  const text = `${input.title} ${input.snippet}`;
  if (input.fetchFailed) {
    return { confidence: "medium", autoPublish: false,
      reason: "Official page could not be fetched this run; showing last verified note only. Review before publishing as a Guide card." };
  }
  if (input.watchlist && input.verifiedAt && (input.openUntil || input.closureText || input.status === "closed")) {
    return { confidence: "high", autoPublish: true,
      reason: "Verified watchlist source with a structured deadline/closure date." };
  }
  if (SENSITIVE_RE.test(text)) {
    return { confidence: "low", autoPublish: false,
      reason: "Mentions eligibility/fees/thresholds — uncertain items are never auto-published; owner review required." };
  }
  if (input.deadlineDate && input.status !== "closed") {
    return { confidence: "medium", autoPublish: false,
      reason: "Explicit deadline extracted from an official page, but the source is not a verified watchlist entry — review before Guide publication." };
  }
  return { confidence: "low", autoPublish: false,
    reason: "No structured deadline/closure extracted — review before Guide publication." };
}

/** Country named in a trailing "(Country)" in the title, else "". */
export function countryFromTitle(title: string): string {
  if (/\(multiple countries \(erasmus\+\)\)\s*$/i.test(title)) {
    return "Multiple countries (Erasmus+)";
  }
  const m = title.match(/\(([^()]{2,60})\)\s*$/);
  return m?.[1]?.trim() ?? "";
}

/** Short stable hash for dedupe/template keys (not security). */
export function shortHash(text: string): string {
  let h = 5381;
  for (let i = 0; i < text.length; i++) h = ((h << 5) + h + text.charCodeAt(i)) >>> 0;
  return h.toString(36);
}

/* ---- Self-improving loop: privacy-safe signals + learning rules ----
   Signals are day-level aggregate counts by allowlisted key only.
   Anything that could identify a person (digits, @, long free text,
   unknown key shapes) is rejected server-side, never stored. */
const SIGNAL_KEY_RE =
  /^(tab|back|door|guide_open|update_click|guide_card_click|save|apply_click|help|marketing):[a-z0-9][a-z0-9-]{0,39}$/;
const SEARCH_GAP_RE = /^search_gap:[a-z][a-z ]{2,39}$/;

export function normalizeSignalKey(raw: string): string | null {
  const key = raw.trim().toLowerCase().replace(/\s+/g, " ");
  if (SIGNAL_KEY_RE.test(key)) return key;
  if (SEARCH_GAP_RE.test(key)) {
    const term = key.slice("search_gap:".length).trim();
    // A no-result term bucket only: plain words, no numbers/identity.
    if (term.split(" ").length <= 4) return `search_gap:${term}`;
  }
  return null;
}

/** Check priority learned from behaviour: sources that change often
 *  or fail often are checked first next run. 0 = normal, 2 = first. */
export function sourcePriority(changeCount: number, consecutiveFailures: number): number {
  if (consecutiveFailures >= 3 || changeCount >= 5) return 2;
  if (consecutiveFailures >= 1 || changeCount >= 2) return 1;
  return 0;
}

export interface LearningDraft {
  dedupeKey: string; kind: string; title: string; detail: string;
  evidence: Record<string, number | string>;
  actionTaken: string; status: "observed" | "applied" | "needs_review";
  testResult: string; rollbackNote: string;
}

/** Turn aggregate evidence into learnings. Safe config learning
 *  (check priority) may apply itself; anything touching content,
 *  eligibility, fees or code becomes needs_review with a suggested
 *  rule/test — code is never self-edited live. */
export function deriveLearnings(input: {
  failingSources: { title: string; url: string; consecutiveFailures: number; changeCount: number }[];
  changingSources: { title: string; url: string; changeCount: number }[];
  pendingReviewKinds: Record<string, number>;
  signals: Record<string, number>;
}): LearningDraft[] {
  const out: LearningDraft[] = [];
  for (const s of input.failingSources) {
    if (s.consecutiveFailures >= 3) {
      out.push({
        dedupeKey: `learn|source-failing|${s.url}`,
        kind: "source_reliability",
        title: `Official source keeps failing: ${s.title}`,
        detail: "Checked first next run (priority 2) and kept on last verified note. If it stays broken, owner should replace the registry URL with the source's new official home — never a guessed link.",
        evidence: { consecutiveFailures: s.consecutiveFailures, changeCount: s.changeCount },
        actionTaken: "Check priority raised to 2 (safe config only).",
        status: "applied",
        testResult: "Priority rule unit-tested (tests/automation.test.ts).",
        rollbackNote: "Admin rollback resets this source priority to 0.",
      });
    }
  }
  for (const s of input.changingSources) {
    if (s.changeCount >= 3) {
      out.push({
        dedupeKey: `learn|source-changing|${s.url}`,
        kind: "source_reliability",
        title: `Official source changes often: ${s.title}`,
        detail: "Frequent fee/date/rule changes detected. Checked first next run so users see changes sooner.",
        evidence: { changeCount: s.changeCount },
        actionTaken: "Check priority raised by learned rule.",
        status: "applied",
        testResult: "Priority rule unit-tested (tests/automation.test.ts).",
        rollbackNote: "Admin rollback resets this source priority to 0.",
      });
    }
  }
  for (const [kind, count] of Object.entries(input.pendingReviewKinds)) {
    if (count >= 3) {
      out.push({
        dedupeKey: `learn|repeated-review|${kind}`,
        kind: "repeated_error",
        title: `Repeated review reason: ${kind} (${count} waiting)`,
        detail: "The same uncertainty keeps recurring. Suggested: add a verified registry entry or a regression test for this pattern, then approve the queue. No rule changes itself.",
        evidence: { pending: count },
        actionTaken: "None automatic — suggested rule/test for owner/developer review.",
        status: "needs_review",
        testResult: "Not applied; needs a test before any rule change.",
        rollbackNote: "Nothing applied, nothing to roll back.",
      });
    }
  }
  const top = (prefix: string) => Object.entries(input.signals)
    .filter(([k]) => k.startsWith(prefix))
    .sort((a, b) => b[1] - a[1]).slice(0, 5);
  for (const [key, count] of top("search_gap:")) {
    if (count >= 5) {
      out.push({
        dedupeKey: `learn|search-gap|${key}`,
        kind: "search_gap",
        title: `Users search "${key.slice("search_gap:".length)}" and find nothing (${count}×)`,
        detail: "Aggregate count only. Suggested: add this word as a search synonym or catalogue entry after verification.",
        evidence: { count },
        actionTaken: "None automatic — synonym/catalogue change needs review.",
        status: "needs_review",
        testResult: "Not applied; add synonym + search test before shipping.",
        rollbackNote: "Nothing applied, nothing to roll back.",
      });
    }
  }
  for (const [key, count] of top("back:")) {
    if (count >= 10) {
      out.push({
        dedupeKey: `learn|user-stuck|${key}`,
        kind: "user_stuck",
        title: `Users often go Back from ${key.slice(5)} (${count}×)`,
        detail: "Aggregate count only — a sign this step may confuse. Suggested: simplify this step's wording/order and re-test with demo users.",
        evidence: { count },
        actionTaken: "None automatic — UX change needs review + demo-user test.",
        status: "needs_review",
        testResult: "Not applied; demo-user regression required first.",
        rollbackNote: "Nothing applied, nothing to roll back.",
      });
    }
  }
  const marketing = top("marketing:");
  if (marketing.length > 0 && (marketing[0]?.[1] ?? 0) >= 5) {
    out.push({
      dedupeKey: "learn|marketing|top-source",
      kind: "marketing",
      title: `Top arrival source: ${marketing[0]?.[0].slice(10)} (${marketing[0]?.[1]}×)`,
      detail: "Aggregate arrival counts only (utm/ref bucket). Put more effort where real users actually come from; do not buy traffic on this alone.",
      evidence: Object.fromEntries(marketing),
      actionTaken: "Observed only — marketing spend stays owner decision.",
      status: "observed",
      testResult: "Counts only; no change applied.",
      rollbackNote: "Nothing applied, nothing to roll back.",
    });
  }
  const engagement = [...top("update_click:"), ...top("apply_click:"), ...top("save:")];
  if (engagement.length > 0 && (engagement[0]?.[1] ?? 0) >= 5) {
    out.push({
      dedupeKey: "learn|engagement|top-category",
      kind: "update_engagement",
      title: `Users act most on: ${engagement[0]?.[0]} (${engagement[0]?.[1]}×)`,
      detail: "Aggregate click/save/apply counts by category only. Keep those official sources freshest; never promote a route just because it is clicked if eligibility says no.",
      evidence: Object.fromEntries(engagement.slice(0, 6)),
      actionTaken: "Observed only — freshness priority stays source-based.",
      status: "observed",
      testResult: "Counts only; no change applied.",
      rollbackNote: "Nothing applied, nothing to roll back.",
    });
  }
  return out;
}

/* ---- Jobs updates (31 Dec 2026 owner ask) ----
   Same honesty contract as study: salary/sponsorship only when the
   official text states it, fee-demanding "jobs" are scams and are
   dropped before they can ever show, and sponsorship is never
   promised — "mentioned, confirm on the official page" at most. */

/** Explicit salary only: a money amount in a sentence that talks
 *  about salary/pay/wage. Otherwise check-official — a salary is
 *  never invented and never relabelled as a fee. */
export function extractSalary(title: string, snippet: string): string {
  const text = `${title}. ${snippet}`;
  for (const sentence of text.split(/(?<=[.!?])\s+/)) {
    if (!/\b(salary|pay|wage|wages|per month|per year|per annum|monthly)\b/i.test(sentence)) continue;
    if (/\b(fee|threshold|tuition)\b/i.test(sentence) && !/\bsalary\b/i.test(sentence)) continue;
    const money = sentence.match(/(?:£|\$|€|Rs\.?|PKR|USD|EUR|GBP|AED|QAR|SAR|DKK|PLN|CZK|SEK|NOK|CHF|CAD|AUD|KRW|JPY|₩|¥)\s?[\d,]+(?:\.\d+)?/i);
    if (money) return clean(sentence).slice(0, 220);
  }
  return "Check official listing — salary not stated in the official text we checked";
}

export type SponsorshipLabel =
  | "Visa sponsorship mentioned — confirm on the official page"
  | "No visa sponsorship stated — check official listing"
  | "Check official listing — sponsorship not stated";

/** Sponsorship wording only. "Sponsor licence / certificate of
 *  sponsorship / we sponsor" counts as mentioned (still confirm);
 *  an explicit no-sponsorship line wins; silence stays check. */
export function sponsorshipLabel(title: string, snippet: string): SponsorshipLabel {
  const text = `${title} ${snippet}`;
  if (/\b(no|not|without|unable to|cannot|can't)\b[^.]{0,40}\b(sponsor|sponsorship)\b/i.test(text)
    || /\bsponsorship (is )?not (available|offered)\b/i.test(text)) {
    return "No visa sponsorship stated — check official listing";
  }
  if (/\b(sponsor licence|sponsor license|certificate of sponsorship|visa sponsorship|we sponsor|sponsorship (available|offered|provided)|skilled worker sponsor|health and care worker sponsor)\b/i.test(text)) {
    return "Visa sponsorship mentioned — confirm on the official page";
  }
  return "Check official listing — sponsorship not stated";
}

/** Fee-demanding job text = scam pattern. Real official employers
 *  and government portals never ask the worker to pay an agent, a
 *  personal account, or WhatsApp for a job/permit/visa. Such items
 *  are dropped in the refresh before they can reach the feed. */
export function isScamJobText(title: string, snippet: string): boolean {
  const text = `${title} ${snippet}`.toLowerCase();
  const patterns = [
    /\bpay\b[^.]{0,60}\b(agent|personal account|whatsapp|easypaisa|jazzcash|western union|moneygram)\b/,
    /\b(send|deposit|transfer)\b[^.]{0,40}\b(fee|payment|money|amount)\b[^.]{0,40}\b(agent|whatsapp|personal)\b/,
    /\bguaranteed (visa|job)\b[^.]{0,60}\b(pay|fee|charges?)\b/,
    /\bprocessing fee\b[^.]{0,40}\b(whatsapp|agent|personal account)\b/,
    /\bcontact\b[^.]{0,30}\bwhatsapp\b[^.]{0,60}\b(fee|pay|payment|charges?)\b/,
  ];
  return patterns.some((re) => re.test(text));
}
