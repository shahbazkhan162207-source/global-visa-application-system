// "All official links — step by step, in order" (owner order
// 29 Dec 2026). Every route shows its full ordered chain:
// Step 1 university/programme/route page, Step 2 apply portal(s),
// Step 3 scholarship/funding if separate, Step 4 documents/test,
// Step 5 visa official. Each step shows deadline + applying fee
// and only verified official links; a step with no verified link
// says check official and shows no button. See step-links-core.ts.
import { ExternalLink, ListChecks } from "lucide-react";
import { pick, type Lang, type Quad } from "./i18n";
import { DeadlineFeeBox } from "./deadline-fee";
import { StructuredText } from "./structured-text";
import { domainOfUrl, type OrderedStep } from "./step-links-core";

export {
  guideStepLinks, hajjPakistanStepLinks, jobStepLinks, singleLinkStepLinks, studyStepLinks, umrahStepLinks, universityStepLinks,
  type OrderedStep,
} from "./step-links-core";

export function StepByStepLinks(props: {
  steps: OrderedStep[];
  lang?: Lang;
  L?: (en: string, ur: string) => string;
  className?: string;
  /** Called when a step link is opened (e.g. recently-viewed). */
  onOpen?: () => void;
}) {
  const t = (quad: Quad): string => props.lang
    ? pick(props.lang, quad)
    : props.L
      ? props.L(quad[0], quad[1])
      : quad[0];
  const heading = t([
    "All official links — step by step, in order",
    "Saaray official links — step by step, order mein",
    "تمام سرکاری لنکس — قدم بہ قدم، ترتیب میں",
    "كل الروابط الرسمية — خطوة بخطوة، بالترتيب",
  ]);
  const stepWord = t(["Step", "Step", "قدم", "الخطوة"]);
  return (
    <section
      className={`rounded-2xl border-2 border-[#15803d]/50 bg-[#15803d]/5 p-3.5 ${props.className ?? ""}`}
      aria-label={heading}
    >
      <h4 className="flex items-center gap-2 text-base font-extrabold leading-snug">
        <ListChecks size={19} className="shrink-0 text-[var(--teal)]" aria-hidden />
        {heading}
      </h4>
      <StructuredText force className="mt-1 text-sm font-semibold text-[var(--dim)]" text={t([
          "Do Step 1 first, then Step 2, and so on. Apply and pay yourself only on these official links — never pay an agent.",
          "Pehle Step 1 karein, phir Step 2, isi order mein. Apply aur payment sirf in official links par khud karein — agent ko kabhi paisay na dein.",
          "پہلے قدم 1 کریں، پھر قدم 2، اسی ترتیب میں۔ اپلائی و ادائیگی صرف ان سرکاری لنکس پر خود کریں۔",
          "افعل الخطوة 1 أولاً، ثم الخطوة 2، بهذا الترتيب. قدّم وادفع بنفسك في هذه الروابط الرسمية فقط.",
        ])} />
      <ol className="mt-3 space-y-3">
        {props.steps.map((step, i) => (
          <li key={`${i}-${step.title[0]}`} className="flex gap-3">
            <span
              aria-hidden
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#1d4ed8] text-base font-extrabold text-white dark:bg-[#a67c1f] dark:text-[#0b1220]"
            >
              {i + 1}
            </span>
            <div className="min-w-0 flex-1">
              <p className="font-extrabold leading-snug">
                {stepWord} {i + 1} — {t(step.title)}
              </p>
              <StructuredText text={t(step.what)} className="mt-0.5 text-sm" />
              <DeadlineFeeBox
                facts={step.facts}
                {...(props.lang ? { lang: props.lang } : {})}
                {...(props.L ? { L: props.L } : {})}
                compact
                className="mt-2"
              />
              {step.links.length > 0 ? (
                <div className="mt-2 flex flex-wrap gap-2">
                  {step.links.map((link) => (
                    <a
                      key={link.url}
                      href={link.url}
                      target="_blank"
                      rel="noreferrer"
                      onClick={props.onOpen}
                      aria-label={`${stepWord} ${i + 1}: ${link.label} (${domainOfUrl(link.url)})`}
                      className="flex min-h-11 max-w-full flex-wrap items-center gap-1.5 rounded-xl bg-[#1d4ed8] px-3.5 py-2.5 text-sm font-bold leading-snug text-white dark:bg-[#a67c1f] dark:text-[#0b1220]"
                    >
                      <span className="min-w-0 break-words">{link.label}</span>
                      <bdi dir="ltr" className="break-all opacity-85">{domainOfUrl(link.url)}</bdi>
                      <ExternalLink size={15} className="shrink-0" aria-hidden />
                    </a>
                  ))}
                </div>
              ) : (
                <p className="mt-2 rounded-xl bg-[var(--surface2)] px-3 py-2 text-sm font-bold leading-relaxed">
                  {t([
                    "No verified link for this step — check the official page above. Do not use an agent link.",
                    "Is step ka verified link nahi — oopar wali official page check karein. Agent link use na karein.",
                    "اس قدم کا تصدیق شدہ لنک نہیں — اوپر والا سرکاری صفحہ دیکھیں۔",
                    "لا رابط موثّق لهذه الخطوة — تحقق من الصفحة الرسمية أعلاه.",
                  ])}
                </p>
              )}
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
