import { CalendarClock, Wallet } from "lucide-react";
import { pick, type Lang } from "./i18n";
import type { DeadlineFeeFacts } from "./deadline-fee-core";
import { StructuredText } from "./structured-text";

export type { DeadlineFeeFacts } from "./deadline-fee-core";
export {
  DIRECTORY_UNIVERSITY_FACTS, OFFICIAL_INFO_LINK_FACTS, RESEARCH_RESULT_FACTS,
  categoryDeadlineFee, factsForOfficialUrl, feeRouteDeadlineFee, feeRouteFeeItems, feeRouteFixedFee, feeRouteSalaryItems, formatDeadlineDate, genericDeadlineFee,
  HAJJ_PAKISTAN_FACTS, HAJJ_UMRAH_INFO_FACTS, HOTEL_BOOKING_FACTS, UMRAH_OFFICIAL_FACTS, supervisorDeadlineFee,
  guideDeadlineFee, jobApplicationFeeText, jobDeadlineFee, jobDeadlineText,
  studyApplicationFeeText, studyDeadlineFee, studyDeadlineText,
} from "./deadline-fee-core";

/** The mandatory pair beside every university / route / official link:
 *  deadline (or honest status/timing) + applying fee (exact, FREE, or
 *  check-official). Rendered immediately before the official link so
 *  it cannot be buried in prose or separated from the link. */
export function DeadlineFeeBox(props: {
  facts: DeadlineFeeFacts;
  lang?: Lang;
  L?: (en: string, ur: string) => string;
  compact?: boolean;
  className?: string;
}) {
  const deadlineLabel = props.lang
    ? pick(props.lang, ["Deadline / apply timing", "Deadline / apply timing", "آخری تاریخ / اپلائی وقت", "الموعد النهائي / توقيت التقديم"])
    : props.L
      ? props.L("Deadline / apply timing", "Deadline / apply timing")
      : "Deadline / apply timing";
  const feeLabel = props.lang
    ? pick(props.lang, ["Applying fee", "Applying fee", "اپلائی فیس", "رسوم التقديم"])
    : props.L
      ? props.L("Applying fee", "Applying fee")
      : "Applying fee";
  const text = props.compact ? "text-sm" : "text-base";
  return (
    <div
      className={`grid gap-2 rounded-2xl border-2 border-[#a67c1f]/50 bg-[#a67c1f]/10 p-3.5 ${props.className ?? ""}`}
      aria-label={`${deadlineLabel}: ${props.facts.deadline}. ${feeLabel}: ${props.facts.applicationFee}`}
    >
      <div className={`flex items-start gap-2 ${text}`}>
        <CalendarClock size={19} className="mt-0.5 shrink-0 text-[var(--gold)]" aria-hidden />
        <div className="min-w-0 flex-1">
          <p className="text-[13px] font-bold uppercase tracking-wide text-[var(--dim)]">{deadlineLabel}</p>
          <StructuredText text={props.facts.deadline} firstLineStrong />
        </div>
      </div>
      <div className={`flex items-start gap-2 ${text}`}>
        <Wallet size={19} className="mt-0.5 shrink-0 text-[var(--gold)]" aria-hidden />
        <div className="min-w-0 flex-1">
          <p className="text-[13px] font-bold uppercase tracking-wide text-[var(--dim)]">{feeLabel}</p>
          <StructuredText text={props.facts.applicationFee} firstLineStrong />
        </div>
      </div>
    </div>
  );
}
