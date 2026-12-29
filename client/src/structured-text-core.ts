// Structured professional text (owner order 29 Dec 2026):
// "koi bhi cheez paragraph form mein mat do" — no long paragraphs
// anywhere, professional adult big-company standard. Long verified
// text (warnings, funding, eligibility, deadline notes, sources) is
// presented as a short heading + short bullet lines / label rows.
// This splitter only re-presents the exact verified wording: it
// never adds, removes or reorders facts, and it must never break a
// domain, URL, decimal, time or abbreviation into pieces.

const ABBREVIATIONS = new Set([
  "e.g", "i.e", "etc", "approx", "no", "nos", "mr", "mrs", "ms", "dr",
  "st", "vs", "u.s", "u.k", "u.a.e", "ph.d", "m.phil", "b.sc", "m.sc",
]);

/** Split one block of prose into short presentable lines. */
export function splitStructuredLines(text: string): string[] {
  const clean = text.replace(/\s+/g, " ").trim();
  if (!clean) return [];
  // Explicit separators already in the data come first.
  const segments = clean
    .split(/\s*(?:\n|•|\|)\s*/)
    .flatMap((part) => splitSentences(part))
    .flatMap((part) => splitLongClauses(part));
  const lines = segments
    .map((line) => line.trim().replace(/\.$/, "").trim())
    .filter((line) => line.length > 0);
  // Professional finish: a dependent fragment ("do not assume",
  // "every programme has its own") never stands alone as a bullet,
  // and every bullet starts capitalised (domains/URLs untouched).
  const merged: string[] = [];
  for (const line of lines) {
    const prev = merged[merged.length - 1];
    if (prev !== undefined && line.length < 40 && /^[a-z]/.test(line)) {
      merged[merged.length - 1] = `${prev}; ${line}`;
    } else {
      merged.push(line);
    }
  }
  return merged.map((line) => {
    const firstWord = line.split(" ")[0] ?? "";
    if (/^[a-z][a-z'-]+$/.test(firstWord)) {
      return line.charAt(0).toUpperCase() + line.slice(1);
    }
    return line;
  });
}

function splitSentences(text: string): string[] {
  const out: string[] = [];
  let start = 0;
  for (let i = 0; i < text.length - 1; i += 1) {
    const ch = text[i];
    if (ch !== "." && ch !== "!" && ch !== "?") continue;
    const next = text[i + 1];
    if (next !== " ") continue;
    const after = text[i + 2] ?? "";
    // A new sentence starts with a capital, digit, quote or bracket.
    if (!/[A-Z0-9"“'(]/.test(after)) continue;
    const before = text.slice(start, i);
    const lastToken = (before.split(" ").pop() ?? "").toLowerCase();
    // Abbreviations and initials (U.S., e.g., Dr.) are not endings.
    if (ABBREVIATIONS.has(lastToken)) continue;
    // "Jan. 2027" is a date, not a sentence ending.
    if (/^(jan|feb|mar|apr|jun|jul|aug|sep|sept|oct|nov|dec)$/.test(lastToken) && /[0-9]/.test(after)) continue;
    if (/^[a-z]$/.test(lastToken)) continue;
    // A domain/URL ending a sentence is a real ending; a decimal
    // (1.5) never reaches here because no space follows the dot.
    out.push(text.slice(start, i + 1));
    start = i + 2;
  }
  out.push(text.slice(start));
  return out.filter((part) => part.trim().length > 0);
}

function splitLongClauses(text: string): string[] {
  let parts = [text];
  // Semicolons separate independent facts in long lines.
  parts = parts.flatMap((part) =>
    part.length > 110 ? part.split(/;\s+/) : [part],
  );
  // Route-by-route lists pack many entries into one sentence:
  // "… (Fulbright …), Stipendium …; KAUST …, CSC …" — split very
  // long lines at entry boundaries so each bullet is one entry.
  parts = parts.flatMap((part) =>
    part.length > 260 ? part.split(/\),\s+(?=[A-Z(])/) : [part],
  );
  // Long requirement/coverage lists are comma-separated items:
  // one bullet per item, tiny fragments merged into the previous.
  parts = parts.flatMap((part) => {
    if (part.length <= 300) return [part];
    const items: string[] = [];
    for (const item of part.split(/,\s+/)) {
      const prev = items[items.length - 1];
      if (prev !== undefined && (item.length < 35 || prev.length < 35)) {
        items[items.length - 1] = `${prev}, ${item}`;
      } else {
        items.push(item);
      }
    }
    return items;
  });
  // Very long lines split once at a spaced em dash, only when both
  // sides stay meaningful on their own.
  parts = parts.flatMap((part) => {
    if (part.length <= 170) return [part];
    const idx = part.indexOf(" — ", 50);
    if (idx === -1 || part.length - idx < 45) return [part];
    return [part.slice(0, idx), part.slice(idx + 3)];
  });
  return parts.map(cleanLine);
}

/** Remove bracket fragments left by entry splitting so no bullet
 *  starts or ends with an unbalanced parenthesis. */
function cleanLine(line: string): string {
  let out = line.trim();
  const opens = (out.match(/\(/g) ?? []).length;
  const closes = (out.match(/\)/g) ?? []).length;
  if (closes > opens && out.endsWith(")")) out = out.slice(0, -1).trim();
  if (opens > closes && out.startsWith("(")) out = out.slice(1).trim();
  return out;
}

/** True when the text is long enough to need bullet presentation. */
export function needsStructured(text: string): boolean {
  const lines = splitStructuredLines(text);
  return lines.length > 1 || text.trim().length > 170;
}

/** "Label: rest" lines render as a bold label row. */
export function splitLabel(line: string): { label: string; rest: string } | null {
  const match = line.match(/^([A-Z][A-Za-z0-9 /&()'’-]{2,42}):\s+(.+)$/);
  if (!match) return null;
  const label = match[1] ?? "";
  // Times (16:00) and URLs never match: the label must contain a
  // letter and must not be a single short word like "Note" alone
  // followed by a URL.
  if (!/[A-Za-z]/.test(label)) return null;
  return { label, rest: match[2] ?? "" };
}
