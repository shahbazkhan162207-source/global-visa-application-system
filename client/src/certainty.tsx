/* Certainty UX (27 Dec 2026, owner order: best of top visa apps in
   our own way). Two pieces:
   1. FeeTransparencyCard — official fee vs agent extra vs Viyora 0,
      on every Guide option. We never invent an agent price: the
      honest line is that agent extra is not needed at all, and a
      paid "guarantee" is a scam sign.
   2. SelfTrackingTimeline — Search → Documents → Submit official →
      Decision → Visa. The user ticks stages themselves on their own
      device (localStorage); Viyora submits nothing and tracks
      nothing for them. Guidance only, no guarantee. */
import { useEffect, useState } from "react";
import { BadgeCheck, Landmark, ShieldAlert, Sparkles } from "lucide-react";
import type { Quad } from "./i18n";
import { scopedGet, scopedSet } from "./device-owner";

type T = (q: Quad) => string;

export function FeeTransparencyCard({ t, feeText }: { t: T; feeText: string }) {
  const rows = [
    {
      icon: Landmark,
      label: t(["You pay — official fee only", "Aap pay karte hain — sirf official fee", "آپ ادا کرتے ہیں — صرف سرکاری فیس", "تدفع — الرسوم الرسمية فقط"]),
      value: feeText,
      note: t([
        "Pay only inside the official website below, from your own account. Keep the receipt.",
        "Sirf neeche wali official website ke andar, apne account se pay karein. Receipt mehfooz rakhein.",
        "صرف نیچے والی سرکاری ویب سائٹ کے اندر، اپنے اکاؤنٹ سے ادا کریں۔ رسید محفوظ رکھیں۔",
        "ادفع فقط داخل الموقع الرسمي أدناه، من حسابك. احتفظ بالإيصال.",
      ]),
    },
    {
      icon: ShieldAlert,
      label: t(["Agent extra — not needed", "Agent ka extra — zaroorat nahi", "ایجنٹ کا اضافی — ضرورت نہیں", "زيادة الوكيل — غير لازمة"]),
      value: t(["Rs 0 needed", "Rs 0 chahiye", "Rs 0 درکار", "لا حاجة لأي مبلغ"]),
      note: t([
        "Nobody can guarantee a visa, scholarship or job. Anyone charging for a guarantee, a seat or a “confirmed” file is a scam sign — walk away.",
        "Visa, scholarship ya job ki guarantee koi nahi de sakta. Jo guarantee, seat ya “confirmed” file ke paisay mangay, woh scam ki nishani hai — wahan se hat jayein.",
        "ویزا، اسکالرشپ یا نوکری کی ضمانت کوئی نہیں دے سکتا۔ جو ضمانت یا سیٹ کے پیسے مانگے وہ دھوکے کی نشانی ہے۔",
        "لا أحد يضمن تأشيرة أو منحة أو وظيفة. من يطلب مالاً مقابل ضمان أو مقعد فهو علامة احتيال — ابتعد.",
      ]),
    },
    {
      icon: Sparkles,
      label: t(["Viyora — guidance only", "Viyora — sirf guidance", "ویورا — صرف رہنمائی", "فيورا — إرشاد فقط"]),
      value: t(["Rs 0 · no documents taken", "Rs 0 · documents nahi liye jatay", "Rs 0 · دستاویزات نہیں لی جاتیں", "0 · لا نأخذ مستندات"]),
      note: t([
        "We take no fee, no documents and no passport/bank details. You apply and pay yourself on the official site.",
        "Hum koi fee, documents ya passport/bank details nahi lete. Apply aur payment aap khud official site par karte hain.",
        "ہم کوئی فیس، دستاویزات یا پاسپورٹ/بینک تفصیلات نہیں لیتے۔ اپلائی اور ادائیگی آپ خود سرکاری سائٹ پر کرتے ہیں۔",
        "لا نأخذ رسوماً ولا مستندات ولا تفاصيل جواز/بنك. تقدّم وتدفع بنفسك في الموقع الرسمي.",
      ]),
    },
  ];
  return (
    <section
      className="mt-4 overflow-hidden rounded-2xl border-2 border-[#a67c1f]/70"
      aria-label={t(["Official fee, agent extra and Viyora fee", "Official fee, agent extra aur Viyora fee", "سرکاری فیس، ایجنٹ اضافی اور ویورا فیس", "الرسوم الرسمية وزيادة الوكيل ورسوم فيورا"])}
    >
      <p className="bg-[#0b1e4b] px-4 py-2.5 text-base font-extrabold text-white dark:bg-[#12295e]">
        {t(["💰 What you really pay — no hidden fee", "💰 Aap asal mein kya pay karte hain — koi hidden fee nahi", "💰 آپ اصل میں کیا ادا کرتے ہیں — کوئی چھپی فیس نہیں", "💰 ما تدفعه فعلاً — لا رسوم مخفية"])}
      </p>
      <dl className="divide-y divide-[var(--border)] bg-[var(--surface)]">
        {rows.map(({ icon: Icon, label, value, note }) => (
          <div key={label} className="flex gap-3 px-4 py-3">
            <Icon className="mt-0.5 shrink-0 text-[var(--gold)]" size={22} aria-hidden />
            <div className="min-w-0">
              <dt className="text-sm font-extrabold uppercase tracking-wide text-[var(--dim)]">{label}</dt>
              <dd className="break-words text-base font-extrabold leading-snug">{value}</dd>
              <dd className="mt-0.5 text-sm leading-relaxed text-[var(--dim)]">{note}</dd>
            </div>
          </div>
        ))}
      </dl>
    </section>
  );
}

const STAGES: Quad[] = [
  ["Search & choose", "Search aur choose", "تلاش اور انتخاب", "ابحث واختر"],
  ["Documents ready", "Documents tayyar", "دستاویزات تیار", "المستندات جاهزة"],
  ["Submit on official site yourself", "Official site par khud submit", "سرکاری سائٹ پر خود جمع", "قدّم بنفسك في الموقع الرسمي"],
  ["Decision", "Decision / faisla", "فیصلہ", "القرار"],
  ["Visa & travel", "Visa aur safar", "ویزا اور سفر", "التأشيرة والسفر"],
];

export function SelfTrackingTimeline({ t, storageKey, applyBy }: { t: T; storageKey: string; applyBy?: string }) {
  const key = `viyora-track:${storageKey}`;
  const [done, setDone] = useState<boolean[]>(() => STAGES.map(() => false));
  useEffect(() => {
    try {
      const raw = scopedGet(key);
      if (raw) {
        const parsed = JSON.parse(raw) as unknown;
        if (Array.isArray(parsed)) setDone(STAGES.map((_, i) => parsed[i] === true));
      }
    } catch { /* device storage unavailable — timeline still works for this visit */ }
  }, [key]);
  const toggle = (i: number, value: boolean) => {
    setDone((prev) => {
      const next = prev.map((v, j) => (j === i ? value : v));
      scopedSet(key, JSON.stringify(next));
      return next;
    });
  };
  const doneCount = done.filter(Boolean).length;
  const nextIndex = done.findIndex((v) => !v);
  return (
    <section
      className="mt-4 rounded-2xl border-2 border-[#1d4ed8]/50 bg-[var(--surface)] p-4 dark:border-[#a67c1f]/60"
      aria-label={t(["My journey — self-tracking timeline", "Mera safar — khud tracking timeline", "میرا سفر — خود ٹریکنگ ٹائم لائن", "رحلتي — خط زمني للتتبع الذاتي"])}
    >
      <p className="flex items-center gap-2 text-base font-extrabold">
        <BadgeCheck className="shrink-0 text-[var(--gold)]" size={22} aria-hidden />
        {t(["My journey — tick each stage yourself", "Mera safar — har stage khud tick karein", "میرا سفر — ہر مرحلہ خود ٹک کریں", "رحلتي — ضع علامة على كل مرحلة بنفسك"])}
      </p>
      <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">
        {t([
          "You tick these on your own phone. Viyora submits nothing and tracks nothing for you — status is checked only on the official website.",
          "Yeh aap apne phone par khud tick karte hain. Viyora kuch submit ya track nahi karta — status sirf official website par check hota hai.",
          "یہ آپ اپنے فون پر خود ٹک کرتے ہیں۔ ویورا کچھ جمع یا ٹریک نہیں کرتا — اسٹیٹس صرف سرکاری ویب سائٹ پر دیکھا جاتا ہے۔",
          "تضع العلامات على هاتفك بنفسك. فيورا لا يقدّم ولا يتتبع شيئاً عنك — الحالة تُتحقق في الموقع الرسمي فقط.",
        ])}
      </p>
      {applyBy && (
        <p className="mt-2 rounded-xl bg-[#a67c1f]/12 px-3 py-2 text-sm font-bold leading-relaxed">
          {t(["Deadline / apply timing:", "Deadline / apply timing:", "آخری تاریخ / اپلائی وقت:", "الموعد النهائي / توقيت التقديم:"])} {applyBy}
        </p>
      )}
      <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-[var(--border)]" role="progressbar"
        aria-valuenow={doneCount} aria-valuemin={0} aria-valuemax={STAGES.length}
        aria-label={t(["Journey progress", "Safar progress", "سفر کی پیش رفت", "تقدم الرحلة"])}>
        <div className="h-full rounded-full bg-gradient-to-r from-[#1d4ed8] to-[#a67c1f] transition-all"
          style={{ width: `${(doneCount / STAGES.length) * 100}%` }} />
      </div>
      <ol className="mt-3 space-y-2">
        {STAGES.map((stage, i) => {
          const isDone = done[i] === true;
          const isNext = i === nextIndex;
          return (
            <li key={stage[0]} className={`rounded-xl border-2 px-3 py-2 ${isDone ? "border-[#15803d] bg-[#15803d]/10" : isNext ? "border-[#a67c1f] bg-[#a67c1f]/8" : "border-[var(--border)]"}`}>
              <label className="flex min-h-[44px] cursor-pointer items-center gap-3 text-base font-bold">
                <input type="checkbox" checked={isDone} onChange={(e) => toggle(i, e.target.checked)}
                  aria-label={t(stage)} className="h-7 w-7 shrink-0 accent-[#15803d]" />
                <span className={isDone ? "line-through opacity-70" : ""}>
                  {i + 1}. {t(stage)}
                  {isNext && (
                    <span className="ms-2 rounded-full bg-[#a67c1f] px-2.5 py-0.5 text-xs font-extrabold text-white dark:text-[#0b1220]">
                      {t(["NEXT", "AGLA", "اگلا", "التالي"])}
                    </span>
                  )}
                </span>
              </label>
            </li>
          );
        })}
      </ol>
      <p className="mt-2 text-sm font-semibold leading-relaxed text-[var(--dim)]" aria-live="polite">
        {nextIndex === -1
          ? t(["All stages ticked. Keep every receipt and reference number safe.", "Sab stages tick ho gaye. Har receipt aur reference number mehfooz rakhein.", "تمام مراحل ٹک ہو گئے۔ ہر رسید اور حوالہ نمبر محفوظ رکھیں۔", "تم وضع علامة على كل المراحل. احتفظ بكل إيصال ورقم مرجعي."])
          : `${t(["What's next:", "Agla step:", "اگلا قدم:", "ما التالي:"])} ${t(STAGES[nextIndex] as Quad)}`}
      </p>
    </section>
  );
}
