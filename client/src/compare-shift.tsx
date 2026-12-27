import { useMemo, useState } from "react";
import { Check, Search, X } from "lucide-react";
import { pick, type Lang, type Quad } from "./i18n";
import { ALL_COUNTRIES_SORTED } from "./global-flow";

/* Compare-shift additions (25 Dec 2026, competitor-gap fix, our own
   way — no copied branding/content):
   1. Plain-language home search: typing country / purpose / field
      words shows tappable suggestions that route INTO the existing
      eligibility flow with those answers pre-filled (selected ✓ on
      their question pages). It never bypasses eligibility questions
      and never shows results directly. No match = honest message +
      the 4 main doors.
   2. One filter-chip row (Deadline soon · Scholarship · Fully
      funded · No application fee) reused above the home country
      list and above Guide results. Chips act only on verified
      catalogue fields at the call site; unknown fee/deadline is
      excluded, never shown as free/open. Tap again clears. */

export type SearchDoor =
  | "study" | "work" | "visit" | "hajj"
  | "business" | "family" | "medical" | "transit";

export interface SearchRoute {
  door: SearchDoor;
  answers: Record<string, string>;
  country: string; // "" = any country (region step comes next)
}

const DOOR_LABEL: Record<SearchDoor, Quad> = {
  study: ["Study / scholarship", "Parhai / scholarship", "پڑھائی / اسکالرشپ", "دراسة / منحة"],
  work: ["Job / Work", "Naukri (Job)", "نوکری (جاب)", "وظيفة / عمل"],
  visit: ["Visit", "Visit / Ghoomna", "وزٹ", "زيارة"],
  hajj: ["Hajj & Umrah", "Hajj & Umrah", "حج و عمرہ", "الحج والعمرة"],
  business: ["Business", "Business / Karobar", "کاروبار", "الأعمال"],
  family: ["Family / Spouse", "Family / Spouse", "خاندان / شریک حیات", "العائلة / الزوج"],
  medical: ["Medical", "Medical / Ilaaj", "طبی / علاج", "العلاج الطبي"],
  transit: ["Transit / layover check", "Transit / layover check", "ٹرانزٹ / قیام چیک", "فحص العبور / التوقف"],
};

const FIELD_LABEL: Record<string, Quad> = {
  computer: ["Computer / IT / AI", "Computer / IT / AI", "کمپیوٹر / آئی ٹی / اے آئی", "حاسوب / تقنية / ذكاء اصطناعي"],
  medical: ["Medical & Health", "Medical aur Health", "طبی اور صحت", "الطب والصحة"],
  engineering: ["Engineering", "Engineering", "انجینئرنگ", "هندسة"],
  business: ["Business & Finance", "Business aur Finance", "کاروبار اور فنانس", "الأعمال والتمويل"],
  law: ["Law", "Law (Qanoon)", "قانون", "القانون"],
  science: ["Natural Sciences", "Natural Sciences", "قدرتی سائنسز", "العلوم الطبيعية"],
  agriculture: ["Agriculture & Food", "Agriculture aur Food", "زراعت اور خوراک", "الزراعة والغذاء"],
  design: ["Architecture & Design", "Architecture aur Design", "فن تعمیر اور ڈیزائن", "العمارة والتصميم"],
  arts: ["Arts, Education & Social Sciences", "Arts, Education aur Social Sciences", "آرٹس، تعلیم اور سماجی سائنسز", "الآداب والتعليم والعلوم الاجتماعية"],
  hospitality: ["Hospitality & Tourism", "Hospitality aur Tourism", "مہمان نوازی اور سیاحت", "الضيافة والسياحة"],
};

const FUNDING_LABEL: Record<string, Quad> = {
  "fully-funded": ["Fully funded", "Fully Funded — poori funding", "مکمل فنڈڈ", "ممول بالكامل"],
  partial: ["Partially funded", "Partially Funded — kuch funding", "جزوی فنڈڈ", "ممول جزئياً"],
  tuition: ["Tuition-free", "Tuition-Free — tuition cover hai", "ٹیوشن فری", "بدون رسوم"],
  "self-funded": ["Self-funded", "Self-Funded — mere apne paisay", "خود فنڈڈ", "تمويل ذاتي"],
};

/* City / short-name aliases people actually type. Destination is
   always the real country name used everywhere else in the system. */
const ALIASES: Record<string, string> = {
  dubai: "United Arab Emirates", "abu dhabi": "United Arab Emirates",
  uae: "United Arab Emirates", emirates: "United Arab Emirates",
  uk: "United Kingdom", britain: "United Kingdom", england: "United Kingdom",
  london: "United Kingdom", usa: "United States", america: "United States",
  "new york": "United States", korea: "South Korea", holland: "Netherlands",
  turkey: "Turkey (Türkiye)", turkiye: "Turkey (Türkiye)", "türkiye": "Turkey (Türkiye)",
  saudi: "Saudi Arabia", makkah: "Saudi Arabia", mecca: "Saudi Arabia",
  madinah: "Saudi Arabia", medina: "Saudi Arabia", riyadh: "Saudi Arabia",
  jeddah: "Saudi Arabia", doha: "Qatar", "hong kong": "Hong Kong",
  czech: "Czechia", russia: "Russia",
};

const has = (q: string, words: string[]) =>
  words.some((w) => new RegExp(`(^|[^a-z])${w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}([^a-z]|$)`).test(q));

function detectDoor(q: string): SearchDoor | null {
  if (has(q, ["transit", "layover", "stopover", "connecting flight", "airport change"])) return "transit";
  if (has(q, ["hajj", "umrah", "makkah", "mecca", "madinah", "medina"])) return "hajj";
  if (has(q, ["scholarship", "study", "parhai", "parhna", "university", "admission",
              "bachelor", "master", "masters", "phd", "mba", "degree", "student"])) return "study";
  if (has(q, ["medical", "treatment", "ilaaj", "ilaj", "hospital", "surgery", "patient"])) return "medical";
  if (has(q, ["spouse", "wife", "husband", "biwi", "shohar", "family visa", "family"])) return "family";
  if (has(q, ["business", "karobar", "trade fair", "conference", "invest"])) return "business";
  if (has(q, ["job", "naukri", "work", "kaam", "employment", "driver", "electrician",
              "plumber", "welder", "chef", "labour", "labor", "mazdoor", "construction"])) return "work";
  if (has(q, ["visit", "tourist", "tourism", "holiday", "ghoomna", "sair", "travel", "tour"])) return "visit";
  return null;
}

const FIELD_WORDS: [string, string[]][] = [
  ["computer", ["computer", "software", "artificial intelligence", "data science", "cyber", "information technology", "cs", "ai", "it"]],
  ["medical", ["mbbs", "bds", "doctor", "dentist", "nursing", "nurse", "pharmacy", "pharmd", "medical field"]],
  ["engineering", ["engineering", "civil", "electrical", "mechanical", "chemical engineer"]],
  ["business", ["mba", "accounting", "finance", "marketing", "management", "economics"]],
  ["law", ["law", "llb", "llm", "legal"]],
  ["science", ["physics", "chemistry", "biology", "maths", "mathematics", "science"]],
  ["agriculture", ["agriculture", "farming", "food science"]],
  ["design", ["architecture", "design", "graphic"]],
  ["arts", ["education", "teacher", "arts", "media", "psychology", "social"]],
  ["hospitality", ["hospitality", "hotel management", "tourism management"]],
];
function detectField(q: string): string | null {
  return FIELD_WORDS.find(([, words]) => has(q, words))?.[0] ?? null;
}
/* Multi-field search (27 Dec 2026): "CS IT software" or
   "computer and business" pre-ticks every named field + exact
   course, exactly like ticking them on the question pages. */
function detectFields(q: string): string[] {
  return FIELD_WORDS.filter(([, words]) => has(q, words)).map(([id]) => id);
}
const SUBFIELD_WORDS: [string, string[]][] = [
  ["cs", ["computer science", "cs"]],
  ["software", ["software engineering", "software"]],
  ["ai", ["artificial intelligence", "ai"]],
  ["data", ["data science"]],
  ["cyber", ["cyber security", "cybersecurity", "cyber"]],
  ["itnetworks", ["information technology", "information systems", "it", "networks"]],
  ["dentist", ["dentist", "bds", "dentistry"]],
  ["doctor", ["doctor", "mbbs"]],
  ["nurse", ["nursing", "nurse"]],
  ["pharmacy", ["pharmacy", "pharmd"]],
  ["management", ["mba", "management"]],
  ["accounting", ["accounting"]],
  ["finance", ["finance"]],
  ["marketing", ["marketing"]],
  ["civil", ["civil"]],
  ["electrical", ["electrical"]],
  ["mechanical", ["mechanical"]],
];
function detectSubfields(q: string): string[] {
  return SUBFIELD_WORDS.filter(([, words]) => has(q, words)).map(([id]) => id);
}

function detectAnswers(q: string, door: SearchDoor): Record<string, string> {
  const a: Record<string, string> = {};
  if (door === "study") {
    if (has(q, ["fully funded", "full scholarship", "free scholarship", "full funding"])) a.funding = "fully-funded";
    else if (has(q, ["partial", "partially funded"])) a.funding = "partial";
    else if (has(q, ["tuition free", "tuition-free", "no tuition"])) a.funding = "tuition";
    else if (has(q, ["self funded", "self-funded", "apne paisay", "own money"])) a.funding = "self-funded";
    const fields = detectFields(q);
    if (fields.length) a.field = fields.join(",");
    const subs = detectSubfields(q);
    if (subs.length && fields.length) a.subfield = subs.join(",");
    if (has(q, ["phd", "doctorate"])) a.level = "phd";
    else if (has(q, ["master", "masters", "mba", "mphil", "ms"])) a.level = "master";
    else if (has(q, ["bachelor", "bs", "undergraduate"])) a.level = "bachelor";
    else if (has(q, ["diploma", "certificate"])) a.level = "diploma";
  }
  if (door === "work") {
    const trades: string[] = [];
    if (has(q, ["driver"])) trades.push("driver");
    if (has(q, ["electrician", "plumber", "welder"])) trades.push("skilled");
    if (has(q, ["nurse", "doctor"])) trades.push("medical");
    if (has(q, ["chef", "hotel", "cook"])) trades.push("chef");
    if (has(q, ["computer", "engineer", "it"])) trades.push("it");
    if (has(q, ["construction", "labour", "labor", "mazdoor"])) trades.push("construction");
    if (trades.length) a.trade = trades.join(",");
  }
  if (door === "visit" && has(q, ["tourist", "holiday", "ghoomna", "sair", "sightseeing"])) a.purpose = "holiday";
  if (door === "hajj") a.journey = has(q, ["umrah"]) ? "umrah" : "hajj";
  return a;
}

interface Suggestion {
  key: string;
  label: string;
  route: SearchRoute | null; // null = country only (purpose asked next)
  countryOnly?: string;
}

export function HomeSearch(props: {
  lang: Lang;
  onRoute: (route: SearchRoute) => void;
  onCountry: (country: string) => void;
  onDoor: (door: SearchDoor) => void;
}) {
  const { lang } = props;
  const t = (q: Quad) => pick(lang, q);
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();

  const suggestions = useMemo<Suggestion[]>(() => {
    if (q.length < 2) return [];
    const out: Suggestion[] = [];
    const seen = new Set<string>();
    const push = (s: Suggestion) => { if (!seen.has(s.key) && out.length < 6) { seen.add(s.key); out.push(s); } };

    /* Country: alias, full name inside the query, or partial typing. */
    let country = "";
    for (const [alias, dest] of Object.entries(ALIASES)) {
      if (has(q, [alias])) { country = dest; break; }
    }
    if (!country) {
      const named = ALL_COUNTRIES_SORTED
        .filter((c) => q.includes(c.toLowerCase()))
        .sort((a, b) => b.length - a.length)[0];
      if (named) country = named;
    }
    const partialCountries = country ? [] : ALL_COUNTRIES_SORTED
      .filter((c) => c.toLowerCase().startsWith(q) || c.toLowerCase().split(/[\s()]+/).some((w) => w.startsWith(q)))
      .slice(0, 4);

    const door = detectDoor(q);
    const field = detectField(q);
    const effectiveDoor: SearchDoor | null = door ?? (field ? "study" : null);

    const labelFor = (d: SearchDoor, c: string, answers: Record<string, string>) => {
      const parts: string[] = [];
      if (c) parts.push(c === "Turkey (Türkiye)" ? "Türkiye" : c);
      parts.push(t(DOOR_LABEL[d]));
      if (answers.funding && FUNDING_LABEL[answers.funding]) parts.push(t(FUNDING_LABEL[answers.funding]!));
      if (answers.field) {
        const labels = answers.field.split(",")
          .filter((id) => FIELD_LABEL[id])
          .map((id) => t(FIELD_LABEL[id]!));
        if (labels.length) parts.push(labels.join(" + "));
      }
      return parts.join(" — ");
    };

    if (effectiveDoor) {
      const answers = detectAnswers(q, effectiveDoor);
      push({
        key: `main-${effectiveDoor}-${country}`,
        label: labelFor(effectiveDoor, country, answers),
        route: { door: effectiveDoor, answers, country },
      });
      /* Same purpose, any country — when a country was named, offer
         the wider search too; when none was named, offer the other
         main purposes for the typed field/funding words. */
      if (country && effectiveDoor !== "hajj") {
        push({
          key: `any-${effectiveDoor}`,
          label: labelFor(effectiveDoor, "", answers),
          route: { door: effectiveDoor, answers, country: "" },
        });
      }
    }
    if (country && !effectiveDoor) {
      for (const d of ["study", "work", "visit"] as SearchDoor[]) {
        const answers = detectAnswers(q, d);
        push({ key: `${country}-${d}`, label: labelFor(d, country, answers), route: { door: d, answers, country } });
      }
      push({
        key: `country-${country}`,
        label: `${country === "Turkey (Türkiye)" ? "Türkiye" : country} — ${t(["choose what you want there", "wahan kya chahte hain choose karein", "وہاں کیا چاہتے ہیں منتخب کریں", "اختر ما تريده هناك"])}`,
        route: null, countryOnly: country,
      });
    }
    for (const c of partialCountries) {
      if (effectiveDoor) {
        const answers = detectAnswers(q, effectiveDoor);
        push({ key: `partial-${c}-${effectiveDoor}`, label: labelFor(effectiveDoor, c, answers), route: { door: effectiveDoor, answers, country: c } });
      } else {
        push({
          key: `partial-${c}`,
          label: `${c === "Turkey (Türkiye)" ? "Türkiye" : c} — ${t(["choose what you want there", "wahan kya chahte hain choose karein", "وہاں کیا چاہتے ہیں منتخب کریں", "اختر ما تريده هناك"])}`,
          route: null, countryOnly: c,
        });
      }
    }
    /* Transit is always one tap away when the word is typed, even
       with a country named for another purpose. */
    if (has(q, ["transit", "layover", "stopover"]) && effectiveDoor !== "transit") {
      push({ key: "transit", label: t(DOOR_LABEL.transit), route: { door: "transit", answers: {}, country } });
    }
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, lang]);

  const noMatch = q.length >= 2 && suggestions.length === 0;
  const pickSuggestion = (s: Suggestion) => {
    if (s.route) props.onRoute(s.route);
    else if (s.countryOnly) props.onCountry(s.countryOnly);
  };

  return (
    <div className="mt-3">
      <label htmlFor="home-plain-search" className="sr-only">
        {t(["Search — type a country, purpose or field", "Search — mulk, maqsad ya field likhein", "تلاش — ملک، مقصد یا فیلڈ لکھیں", "بحث — اكتب بلداً أو غرضاً أو مجالاً"])}
      </label>
      <div className="relative">
        <Search size={20} aria-hidden className="pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2 text-[var(--dim)]" />
        <input id="home-plain-search" type="search" value={query} autoComplete="off"
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && suggestions[0]) { e.preventDefault(); pickSuggestion(suggestions[0]); } }}
          placeholder={t(["Type what you want — Germany scholarship, Dubai visit, transit…",
                          "Jo chahte hain likhein — Germany scholarship, Dubai visit, transit…",
                          "جو چاہتے ہیں لکھیں — جرمنی اسکالرشپ، دبئی وزٹ، ٹرانزٹ…",
                          "اكتب ما تريده — منحة ألمانيا، زيارة دبي، عبور…"])}
          aria-describedby="home-search-hint"
          className="min-h-[52px] w-full rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] ps-11 pe-11 text-base shadow-sm" />
        {query && (
          <button type="button" onClick={() => setQuery("")}
            aria-label={t(["Clear search", "Search saaf karein", "تلاش صاف کریں", "مسح البحث"])}
            className="absolute end-1.5 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-xl text-[var(--dim)]">
            <X size={20} aria-hidden />
          </button>
        )}
      </div>
      {suggestions.length > 0 && (
        <div className="mt-2 overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-sm"
          role="listbox" aria-label={t(["Search suggestions", "Search suggestions", "تلاش تجاویز", "اقتراحات البحث"])}>
          {suggestions.map((s) => (
            <button key={s.key} type="button" role="option" aria-selected={false}
              onClick={() => pickSuggestion(s)}
              className="flex min-h-[52px] w-full items-center gap-2.5 border-b border-[var(--border)] px-4 py-2.5 text-start text-[15px] font-semibold last:border-b-0">
              <Search size={17} aria-hidden className="shrink-0 text-[var(--accent)]" />
              <span className="min-w-0 flex-1">{s.label}</span>
              <span aria-hidden className="shrink-0 text-[var(--dim)]">→</span>
            </button>
          ))}
          <p id="home-search-hint" className="px-4 py-2 text-[13px] leading-snug text-[var(--dim)]">
            {t(["Tap a suggestion — we still ask the eligibility questions, step by step.",
                "Suggestion dabayein — hum phir bhi eligibility sawal step by step poochhenge.",
                "تجویز دبائیں — ہم پھر بھی اہلیت کے سوال قدم بہ قدم پوچھیں گے۔",
                "اضغط اقتراحاً — ما زلنا نسأل أسئلة الأهلية، خطوة بخطوة."])}
          </p>
        </div>
      )}
      {noMatch && (
        <div className="mt-2 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3.5 shadow-sm" role="status">
          <p className="text-[15px] font-semibold leading-relaxed">
            {t(["No match found. Try a country name, or choose one of these:",
                "Koi match nahi mila. Mulk ka naam likhein, ya in mein se ek choose karein:",
                "کوئی میل نہیں ملا۔ ملک کا نام لکھیں، یا ان میں سے ایک منتخب کریں:",
                "لا توجد نتيجة مطابقة. جرّب اسم بلد، أو اختر أحد هذه:"])}
          </p>
          <div className="mt-2.5 grid grid-cols-2 gap-2">
            {(["study", "work", "visit", "hajj"] as SearchDoor[]).map((d) => (
              <button key={d} type="button" onClick={() => props.onDoor(d)}
                className="flex min-h-[48px] items-center justify-center rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-2 text-[15px] font-semibold">
                {t(DOOR_LABEL[d])}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/* ---------------- Filter chips ---------------- */

export type ChipId = "deadline" | "scholarship" | "fully" | "nofee";

export const CHIPS: { id: ChipId; label: Quad }[] = [
  { id: "deadline", label: ["Deadline soon", "Deadline jald hai", "آخری تاریخ قریب ہے", "الموعد النهائي قريب"] },
  { id: "scholarship", label: ["Scholarship", "Scholarship", "اسکالرشپ", "منحة"] },
  { id: "fully", label: ["Fully funded", "Fully Funded", "مکمل فنڈڈ", "ممول بالكامل"] },
  { id: "nofee", label: ["No application fee", "Application fee nahi", "درخواست فیس نہیں", "بدون رسوم طلب"] },
];

export function FilterChips(props: {
  lang: Lang;
  active: ChipId | null;
  onChange: (chip: ChipId | null) => void;
  /** Honest count line, already translated by the caller. */
  countText: string;
}) {
  const t = (q: Quad) => pick(props.lang, q);
  return (
    <div className="mt-3">
      <div className="flex flex-wrap gap-2" role="group"
        aria-label={t(["Filter", "Filter", "فلٹر", "تصفية"])}>
        {CHIPS.map((c) => {
          const active = props.active === c.id;
          return (
            <button key={c.id} type="button" aria-pressed={active}
              aria-label={active
                ? `${t(c.label)} — ${t(["Tap again to clear", "Saaf karne ke liye dobara dabayein", "صاف کرنے کے لیے دوبارہ دبائیں", "اضغط مجدداً للمسح"])}`
                : t(c.label)}
              onClick={() => props.onChange(active ? null : c.id)}
              className={`flex min-h-[44px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3.5 py-2 text-sm font-semibold ${
                active
                  ? "border-[#1d4ed8] bg-[#1d4ed8] text-white"
                  : "border-[var(--border-strong)] bg-[var(--surface)] text-[var(--text)]"}`}>
              {active && <Check size={16} aria-hidden />}
              {t(c.label)}
            </button>
          );
        })}
      </div>
      <p className="mt-1.5 text-[13px] leading-snug text-[var(--dim)]" role="status">
        <strong className="text-[var(--text)]">{props.countText}</strong>{" "}
        {props.active
          ? t(["Options with an unknown fee or deadline are hidden by this filter — unknown is not free or open.",
               "Jin options ki fee ya deadline maloom nahi, woh is filter mein chhupay hain — maloom na hona free ya open nahi hota.",
               "جن آپشنز کی فیس یا آخری تاریخ معلوم نہیں، وہ اس فلٹر میں چھپے ہیں — معلوم نہ ہونا مفت یا کھلا نہیں ہوتا۔",
               "الخيارات ذات الرسوم أو الموعد غير المعروف مخفية بهذه التصفية — غير المعروف ليس مجانياً ولا مفتوحاً."])
          : t(["Only verified catalogue facts are used. An unknown fee or deadline is never shown as free or open.",
               "Sirf verified catalogue facts use hotay hain. Maloom na fee ya deadline kabhi free ya open nahi dikhai jati.",
               "صرف تصدیق شدہ کیٹلاگ حقائق استعمال ہوتے ہیں۔ نامعلوم فیس یا آخری تاریخ کبھی مفت یا کھلی نہیں دکھائی جاتی۔",
               "تُستخدم حقائق الكتالوج الموثقة فقط. الرسوم أو الموعد غير المعروف لا يُعرض أبداً كمجانّي أو مفتوح."])}
      </p>
    </div>
  );
}
