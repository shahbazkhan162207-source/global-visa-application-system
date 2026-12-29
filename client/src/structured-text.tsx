// Professional structured presentation (owner order 29 Dec 2026):
// no paragraph form anywhere — short heading, bullet lines and
// label rows, adult big-company standard. Short text stays a single
// clean line; long verified text becomes short bullets. Wording is
// never changed, only presented (see structured-text-core.ts).
import { splitLabel, splitStructuredLines } from "./structured-text-core";

export { needsStructured, splitStructuredLines } from "./structured-text-core";

function Line(props: { line: string; strong?: boolean }) {
  const labelled = splitLabel(props.line);
  if (labelled) {
    return (
      <>
        <strong className="font-bold">{labelled.label}:</strong>{" "}
        <span className="break-words">{labelled.rest}</span>
      </>
    );
  }
  return (
    <span className={`break-words ${props.strong ? "font-bold" : ""}`}>
      {props.line}
    </span>
  );
}

/** Long text as short bullet lines; short text as one clean line.
 *  `heading` renders a small professional heading above the lines.
 *  `force` bullets even a two-sentence text. */
export function StructuredText(props: {
  text?: string | null;
  heading?: string;
  className?: string;
  force?: boolean;
  firstLineStrong?: boolean;
}) {
  const text = (props.text ?? "").trim();
  if (!text) return null;
  const lines = splitStructuredLines(text);
  const structured = props.force || lines.length > 1 || text.length > 170;
  return (
    <div className={props.className}>
      {props.heading && (
        <p className="text-[13px] font-bold uppercase tracking-wide text-[var(--dim)]">
          {props.heading}
        </p>
      )}
      {structured ? (
        <ul className={`${props.heading ? "mt-1.5" : ""} space-y-1.5`}>
          {lines.map((line, i) => (
            <li key={`${i}-${line.slice(0, 24)}`} className="flex items-start gap-2 leading-relaxed">
              <span aria-hidden className="mt-[0.55em] h-1.5 w-1.5 shrink-0 rounded-full bg-current opacity-50" />
              <span className="min-w-0">
                <Line line={line} strong={props.firstLineStrong && i === 0} />
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className={`${props.heading ? "mt-1" : ""} leading-relaxed`}>
          <Line line={lines[0] ?? text} strong={props.firstLineStrong} />
        </p>
      )}
    </div>
  );
}

/** One labelled fact row: small label above, structured value below.
 *  Used for Funding / Eligibility / Deadline / Source style facts so
 *  no fact is ever buried inside a paragraph. */
export function FactRow(props: {
  label: string;
  text?: string | null;
  className?: string;
  strong?: boolean;
}) {
  const text = (props.text ?? "").trim();
  if (!text) return null;
  return (
    <div className={props.className}>
      <dt className="text-[13px] font-bold uppercase tracking-wide text-[var(--dim)]">
        {props.label}
      </dt>
      <dd className="mt-0.5 min-w-0">
        <StructuredText text={text} firstLineStrong={props.strong} />
      </dd>
    </div>
  );
}
