import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { BookOpen, Building2, Download, ExternalLink, GraduationCap, Search, ShieldAlert } from "lucide-react";
import { api } from "./api";
import { actionFields } from "@hatch/space-sdk/fields" with { type: "macro" };
import type { Actions } from "../../server/src/actions";
import { FUNDING_LABELS, FUNDING_TAGS, JOB_CHANNELS, STUDY, displayDeadlineNote, displayTitle, displayWarning, effectiveDeadline, effectiveStatus, fundingKind, fundingTags, isFullyExpired, jobSector, listingFieldTier, studySector, listingDeadlinePassed } from "./catalogue";
import { VoiceSearchButton, domainOf } from "./more-features";
import { pick, type LFn, type Lang, type Quad } from "./i18n";
import { downloadBlob, textDocumentPdf } from "./file-tools";
import { GUIDES } from "./visa-data";
import { directoryCountryFor, loadGlobalContext } from "./global-flow";
import { countryStudyPortal } from "./country-study-portals";
import { CompareButton, CompareTray, ListingWarning, defaultCompareLabels, useCompare, type CompareItem } from "./compare";
import {
  SaveButton, ShareDetailsButton, UniversityDetail, admissionLabel,
  routeCompareItem, universityCompareItem, universityProfileKey, type SavedRef,
} from "./university-detail";
import {
  profileFromDirectory, profileFromRoute, routeSuggestionsForQuery,
  summarizeUniversity, verifiedRoutesForUniversity, type UniversityProfile,
} from "./university-detail-core";
import { countriesEquivalent, scoreTextQuery } from "../../server/src/university-search-core";
import { FactRow, StructuredText } from "./structured-text";
import { trackZeroSearch } from "./quality";
import { StepByStepLinks, studyStepLinks, universityStepLinks } from "./step-links";
import { DeadlineFeeBox, DIRECTORY_UNIVERSITY_FACTS, HAJJ_PAKISTAN_FACTS, OFFICIAL_INFO_LINK_FACTS, UMRAH_OFFICIAL_FACTS, guideDeadlineFee, jobDeadlineFee, studyDeadlineFee } from "./deadline-fee";
import { SUBFIELD_LABELS, SUBFIELD_TITLES, directoryMatchTier, directoryMatchedSubfields, fieldGroup, groupDirectoryByField, groupIdForFieldLabel, groupListingsByField, listingMatchTier, listingMatchedSubfields, listingMatchesFieldSelection, listingMatchesLevel, parseSelection, selectedFieldTitle } from "./field-groups";
import {
  eligibilityBadge, eligibilityBadgeClass, eligibilityBanner, eligibilityHidesRoute,
  hajjEligibility, loadEligibilityAnswers, showAllEligibilityBanner,
  studyEligibility, visitEligibility, workEligibility,
} from "./eligibility";
const FIELDS = actionFields<typeof Actions>();

const card = "rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-sm";
const inputCls = "w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-3 text-base outline-none";
const chip = "inline-flex min-h-11 items-center rounded-full bg-[var(--surface2)] px-3 py-2 text-xs font-extrabold";
const primaryBtn = "flex min-h-11 items-center justify-center gap-2 rounded-2xl bg-[#1d4ed8] px-5 py-3 font-extrabold text-white dark:bg-[#a67c1f] dark:text-[#0b1220]";
const WHED_URL = "https://whed.net/home.php";

export type { SavedRef };

/* ================= Global Universities ================= */
export function GlobalUniversities(props: { L: LFn; lang: Lang; saved: SavedRef[]; invalidate?: () => void; initialCountry?: string; initialQuery?: string }) {
  const { L, lang } = props;
  const P = (q: Quad) => pick(lang, q);
  const [query, setQuery] = useState(props.initialQuery ?? "");
  const [submitted, setSubmitted] = useState(props.initialQuery ?? "");
  /* University detail page (31 Dec 2026): tapping a suggestion or
     "View details" opens that one university's full profile;
     Back returns to these exact results/filters. */
  const [detail, setDetail] = useState<UniversityProfile | null>(null);
  const [suggestOpen, setSuggestOpen] = useState(false);
  const [suggestIndex, setSuggestIndex] = useState(-1);
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const compare = useCompare();
  const compareLabels = defaultCompareLabels(L);
  const [compareItems, setCompareItems] = useState<Record<string, CompareItem>>({});
  const toggleCompare = (item: CompareItem) => {
    setCompareItems((prev) => ({ ...prev, [item.id]: item }));
    compare.toggle(item.id, compareLabels.maxThree);
  };
  const [country, setCountry] = useState("");
  /* Chosen destination scope (acceptance fix 29 Dec 2026): when the
     chosen country has no directory match, stay scoped to that
     country with its honest empty state + official portal — never
     silently fall back to showing every country. */
  const [scopedCountry, setScopedCountry] = useState<string | null>(null);
  const [offset, setOffset] = useState(0);
  const [sector, setSector] = useState("All");
  const [level, setLevel] = useState("All");
  const [field, setField] = useState("All");
  const [funding, setFunding] = useState("All");
  const [english, setEnglish] = useState("All");
  const [tuitionKnown, setTuitionKnown] = useState(false);
  const [showAll, setShowAll] = useState(false);

  const uni = useQuery({
    queryKey: ["universities", submitted, country, offset],
    queryFn: () => api.searchUniversities({ query: submitted, country, limit: 20, offset }),
    staleTime: 5 * 60_000,
  });

  /* Self-improving loop: a submitted university search that finds
     nothing (directory AND verified routes) becomes one anonymous
     search-gap count, so the automation learnings can suggest the
     missing alias/catalogue entry for review. No personal data;
     plain-word terms only, server drops anything else. */
  const zeroReportedRef = useRef("");
  useEffect(() => {
    const term = submitted.trim().toLowerCase();
    if (term.length < 3 || !uni.data || uni.data.totalMatches > 0) return;
    if (routeSuggestionsForQuery(submitted, country).length > 0) return;
    if (zeroReportedRef.current === term) return;
    zeroReportedRef.current = term;
    trackZeroSearch(`uni ${term}`);
  }, [submitted, country, uni.data]);

  /* Type-ahead suggestions (31 Dec 2026): naam type karte hi qareebi
     universities — short names (KAUST/HBKU) and close spellings
     included, same shared search core as the server. Debounced and
     cached so typing never hammers the directory; the selected
     country filter applies to suggestions too (no country mixing). */
  useEffect(() => {
    const t = window.setTimeout(() => setDebouncedQuery(query.trim()), 280);
    return () => window.clearTimeout(t);
  }, [query]);
  const suggest = useQuery({
    queryKey: ["university-suggestions", debouncedQuery, country],
    queryFn: () => api.searchUniversities({ query: debouncedQuery, country, limit: 8, offset: 0 }),
    enabled: suggestOpen && debouncedQuery.length >= 2 && !detail,
    staleTime: 5 * 60_000,
  });
  const routeSuggestions = useMemo(
    () => (suggestOpen && debouncedQuery.length >= 2
      ? routeSuggestionsForQuery(debouncedQuery, country)
      : []),
    [suggestOpen, debouncedQuery, country],
  );
  /* One suggestion per university: a verified-route suggestion is
     dropped when a directory suggestion already covers its routes
     (e.g. HBKU route + Hamad Bin Khalifa University directory row). */
  const directorySuggestions = suggest.data?.results ?? [];
  const coveredRouteIds = useMemo(() => new Set(
    directorySuggestions.flatMap((u) =>
      verifiedRoutesForUniversity(profileFromDirectory(u)).map((s) => s.id)),
  ), [directorySuggestions]);
  const visibleRouteSuggestions = routeSuggestions.filter(
    (r) => !r.routeIds.some((id) => coveredRouteIds.has(id)),
  );
  type Suggestion =
    | { kind: "directory"; profile: UniversityProfile; label: string; sub: string; matchKind: string }
    | { kind: "route"; profile: UniversityProfile; label: string; sub: string; matchKind: string };
  const suggestions: Suggestion[] = [
    ...visibleRouteSuggestions.map((r): Suggestion => ({
      kind: "route",
      profile: r.profile,
      label: r.institution,
      sub: `${r.country} · ${L("Verified route in Viyora", "Viyora mein verified route")}`,
      matchKind: "verified",
    })),
    ...directorySuggestions.map((u): Suggestion => ({
      kind: "directory",
      profile: profileFromDirectory(u),
      label: u.name,
      sub: `${u.country}${u.stateProvince ? ` · ${u.stateProvince}` : ""}${u.domains[0] ? ` · ${u.domains[0]}` : ""}`,
      matchKind: u.matchKind,
    })),
  ].slice(0, 8);
  const openDetail = (profile: UniversityProfile) => {
    setDetail(profile);
    setSuggestOpen(false);
    setSuggestIndex(-1);
  };

  // Open filtered to the specific destination country chosen in Easy
  // Start (destination region -> specific country), resolving the
  // directory's own country name (e.g. Turkey) once its list loads.
  const initialApplied = useRef(false);
  useEffect(() => {
    if (initialApplied.current || !props.initialCountry || !uni.data) return;
    initialApplied.current = true;
    const matched = directoryCountryFor(props.initialCountry, uni.data.countries);
    setScopedCountry(props.initialCountry);
    if (matched) { setCountry(matched); setOffset(0); }
  }, [props.initialCountry, uni.data]);

  const fields = useMemo(() => [...new Set(STUDY.flatMap((s) => [...s.subjects, ...(s.fieldTags ?? []), ...(s.medicalFields ?? [])]))].filter((f) => f !== "All subjects").sort(), []);
  const savedAnswers = useMemo(() => loadEligibilityAnswers("study"), []);
  /* Selected-field lock (owner 25 Dec 2026): the field chosen in the
     step-by-step flow follows the user here — only that field's
     universities show, no others, until the user explicitly taps
     "Show all fields". */
  const [fieldLock, setFieldLock] = useState<{ field: string; subfield: string } | null>(() => {
    const a = loadEligibilityAnswers("study");
    return a?.field && a.field !== "all" ? { field: a.field, subfield: a.subfield ?? "" } : null;
  });
  const lockTitle = fieldLock ? selectedFieldTitle(fieldLock.field, fieldLock.subfield) : "";
  /* Show ALL universities/routes means all (29 Dec 2026 owner report):
     country filter off (not only France), field lock off, every
     filter cleared, not-eligible routes shown with their red label. */
  const showEveryUniversity = () => {
    setDetail(null); setSuggestOpen(false);
    setShowAll(true); setQuery(""); setSubmitted(""); setCountry(""); setScopedCountry(null); setOffset(0);
    setFieldLock(null); setField("All"); setSector("All"); setLevel("All");
    setFunding("All"); setEnglish("All"); setTuitionKnown(false);
  };
  const verdicts = useMemo(() => new Map(STUDY.map((x) => [x.id,
    studyEligibility(x, savedAnswers ?? {}, P, { nationality: loadGlobalContext().nationality })])), [savedAnswers]); // eslint-disable-line react-hooks/exhaustive-deps
  /* Country + name-search scope for verified routes (31 Dec 2026):
     a selected/scoped country shows ONLY that country's routes
     (consortium routes keep their own label and join only through
     a named university, never by country guessing), and a typed
     university name filters routes to that name — searching Oxford
     must never list every scholarship in the world below it. */
  const routeCountryScope = country || scopedCountry || "";
  const routeInCountryScope = (s: (typeof STUDY)[number]): boolean => {
    if (!routeCountryScope || showAll) return true;
    if (countriesEquivalent(s.country, routeCountryScope)) return true;
    return s.country.split(/[,/+]| and /i)
      .some((part) => countriesEquivalent(part.trim(), routeCountryScope));
  };
  const routeMatchesSearch = (s: (typeof STUDY)[number]): boolean => {
    if (!submitted.trim()) return true;
    return Math.max(
      scoreTextQuery(s.institution, submitted),
      scoreTextQuery(s.title, submitted) - 40,
      scoreTextQuery(`${s.country} ${s.subjects.join(" ")}`, submitted) - 120,
    ) >= 380;
  };
  const verified = STUDY.filter((s) =>
    routeInCountryScope(s) && routeMatchesSearch(s) &&
    !eligibilityHidesRoute(!!savedAnswers, verdicts.get(s.id)?.state ?? "check", showAll,
      ["closed", "discontinued", "not-open-pakistan"].includes(effectiveStatus(s))) &&
    (sector === "All" || studySector(s) === sector) &&
    (level === "All" || listingMatchesLevel(s, level)) &&
    // A selected field shows ONLY that field family (27 Dec 2026):
    // the exact course first, then every related course in the same
    // field — verified labels only; "All subjects"/broad tags and
    // other field families never count.
    (!fieldLock || listingMatchesFieldSelection(s, fieldLock.field, fieldLock.subfield)) &&
    (fieldLock || field === "All" || listingFieldTier(s, field) !== "none") &&
    (funding === "All" || fundingKind(s) === funding) &&
    (english === "All" || s.ielts === english) &&
    (!tuitionKnown || Boolean(s.tuitionNote)),
  );
  // Directory universities follow the same selected field family:
  // exact-course-named universities first, related same-field names
  // after — never all universities, never another field.
  const fieldSubfield = field === "All" ? undefined
    : Object.entries(SUBFIELD_LABELS).find(([, labels]) => labels.includes(field))?.[0];
  const fieldGroupId = field === "All" ? undefined : groupIdForFieldLabel(field) ?? undefined;
  const directoryTierOf = (name: string) => fieldLock
    ? directoryMatchTier(name, fieldLock.field, fieldLock.subfield)
    : field === "All" ? "exact" as const
      : (fieldSubfield || fieldGroupId)
        ? directoryMatchTier(name, fieldGroupId, fieldSubfield)
        : "none" as const;
  // Owner order 29 Dec 2026: universities must show in EVERY country.
  // A field lock never hides a country's universities: exact-name
  // first, related same-field next, then the country's remaining
  // directory universities clearly labelled check-official (never
  // claimed exact/related — the directory states no programmes).
  const tierRank = (name: string) => directoryTierOf(name) === "exact" ? 0
    : directoryTierOf(name) === "related" ? 1 : 2;
  const scopedUnmatched = !!scopedCountry && !country && !showAll;
  const scopedPortal = scopedCountry ? countryStudyPortal(scopedCountry) : null;
  const residenceCountry = useMemo(() => loadGlobalContext().residence, []);
  const directoryResults = scopedUnmatched ? []
    : [...(uni.data?.results ?? [])].sort((a, b) => tierRank(a.name) - tierRank(b.name));
  // Exact course first in the verified list too.
  const verifiedTierOf = (s: (typeof STUDY)[number]) => fieldLock
    ? listingMatchTier(s, fieldLock.field, fieldLock.subfield)
    : field === "All" ? "exact" as const : listingFieldTier(s, field);
  verified.sort((a, b) => (verifiedTierOf(a) === "exact" ? 0 : 1)
    - (verifiedTierOf(b) === "exact" ? 0 : 1));
  const activeFieldTitle = lockTitle || (field !== "All" ? field : "");
  const submit = (q: string) => { setSubmitted(q.trim()); setOffset(0); setSuggestOpen(false); };

  if (detail) {
    return (
      <>
        <UniversityDetail profile={detail} L={L} lang={lang} saved={props.saved}
          invalidate={props.invalidate} residence={residenceCountry}
          directoryFetchedAt={uni.data?.fetchedAt}
          compareIds={compare.ids} onToggleCompare={toggleCompare}
          onBack={() => setDetail(null)} />
        <CompareTray labels={compareLabels} message={compare.message}
          onRemove={(id) => compare.toggle(id, compareLabels.maxThree)}
          onClear={compare.clear}
          items={compare.ids.map((id) => compareItems[id]).filter(Boolean) as CompareItem[]} />
      </>
    );
  }

  return (
    <div className="mt-5 space-y-5">
      <section className="rounded-3xl bg-[#1d4ed8] p-5 text-white shadow-lg sm:p-6">
        <h2 className="flex items-center gap-2 text-2xl font-extrabold">
          <Building2 className="shrink-0 text-[#d9b45c]" aria-hidden />
          {P(["Universities of the whole world", "Poori duniya ki universities", "دنیا بھر کی یونیورسٹیاں", "جامعات العالم كله"])}
        </h2>
        <p className="mt-2 leading-relaxed text-white/90">
          {uni.data
            ? P([
                `Now searchable: ${uni.data.totalInstitutions.toLocaleString()} universities in ${uni.data.totalCountries} countries, each with its official website. The world has about 21,000 recognised institutions (up to about 32,000 broader), so coverage keeps expanding through the daily refresh — we never invent a university.`,
                `Ab search ho sakti hain: ${uni.data.totalInstitutions.toLocaleString()} universities, ${uni.data.totalCountries} mulkon mein, har ek ki official website ke saath. Duniya mein lag bhag 21,000 recognised institutions hain (wasee gintee 32,000 tak), is liye daily refresh se coverage barhti rahegi — hum university invent kabhi nahi karte.`,
                `اب تلاش ممکن ہے: ${uni.data.totalInstitutions.toLocaleString()} یونیورسٹیاں، ${uni.data.totalCountries} ممالک میں، ہر ایک کی سرکاری ویب سائٹ کے ساتھ۔ دنیا میں تقریباً 21,000 تسلیم شدہ ادارے ہیں، اس لیے کوریج روزانہ بڑھتی رہے گی۔`,
                `يمكن البحث الآن في ${uni.data.totalInstitutions.toLocaleString()} جامعة في ${uni.data.totalCountries} دولة، لكل منها موقعها الرسمي. يوجد في العالم نحو 21,000 مؤسسة معترف بها، لذا تتوسع التغطية يومياً.`,
              ])
            : L("Loading the global university directory… please wait.", "Global university directory load ho rahi hai… baraye meharbani intezar karein.")}
        </p>
        <div className="mt-3 flex flex-wrap gap-1.5">
          <span className="inline-flex min-h-11 items-center rounded-full bg-white/15 px-3 py-2 text-xs font-extrabold">{L("Complete: name · country · domain · official website", "Mukammal: naam · mulk · domain · official website")}</span>
          <span className="inline-flex min-h-11 items-center rounded-full bg-white/15 px-3 py-2 text-xs font-extrabold">{L("Partial: city/state sometimes", "Adhoora: sheher/state kabhi kabhi")}</span>
          <span className="inline-flex min-h-11 items-center rounded-full bg-[#d9b45c] px-3 py-2 text-xs font-extrabold text-[#1d4ed8]">{L("Check official site: government/private · fields · tuition · deadline · recognition", "Official site par check karein: government/private · fields · tuition · deadline · recognition")}</span>
        </div>
      </section>

      {fieldLock && (
        <section className="rounded-3xl border-2 border-[#15803d]/50 bg-[#15803d]/5 p-4 sm:p-5" role="status" aria-label={L(`Your selected field: ${lockTitle}`, `Aap ki selected field: ${lockTitle}`)}>
          <h3 className="text-lg font-extrabold">{L(`Your selected field: ${lockTitle}`, `Aap ki selected field: ${lockTitle}`)}</h3>
          <p className="mt-1 leading-relaxed text-[var(--dim)]">
            {L(`${lockTitle} exact-course universities and routes are shown first on this page, then related same-field, then this country's other directory universities labelled check-official — universities always show, never an empty page. A check-official university is not claimed to offer your field: confirm the exact programme on its official site. To see a different field, go Back in the step-by-step flow and choose it, or show all fields here.`,
               `Is page par ${lockTitle} exact course wali universities aur routes pehle dikhte hain, phir related same-field, phir is mulk ki baaki directory universities check-official label ke saath — universities hamesha dikhti hain, khaali page kabhi nahi. Check-official university ke baray mein yeh dawa nahi ke wahan aap ki field hai: exact programme us ki official site par confirm karein. Doosri field dekhni hai to step-by-step flow mein Back ja kar woh choose karein, ya yahan saari fields dikhayein.`)}
          </p>
          <button type="button" onClick={() => { setFieldLock(null); setField("All"); setOffset(0); }}
            aria-label={L("Show all fields", "Saari fields dikhayein")}
            className="mt-3 min-h-11 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-4 py-2.5 font-bold">
            {L("Show all fields", "Saari fields dikhayein")}
          </button>
        </section>
      )}
      <section className={card} aria-label="Global university directory search">
        <h3 className="text-xl font-extrabold">{P(["Search a university by name", "University naam se search karein", "یونیورسٹی نام سے تلاش کریں", "ابحث عن جامعة بالاسم"])}</h3>
        <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">
          {L("Type a university name — suggestions appear as you type, including short names (KAUST, HBKU) and close spellings. Open one to see admissions status, subjects, funding type, deadline, applying fee and step-by-step official apply links. Verified details are shown where Viyora has checked them; everything else says Check Official.",
             "University ka naam likhein — type karte hi suggestions aayengi, short naam (KAUST, HBKU) aur qareebi spelling bhi. Ek kholein to admissions status, subjects, funding type, deadline, applying fee aur step-by-step official apply links dikhenge. Jahan Viyora ne verify kiya hai wahan verified details, baaki sab Check Official.")}
        </p>
        <form className="mt-4 grid gap-3 sm:grid-cols-[1fr_auto]" onSubmit={(e) => {
          e.preventDefault();
          const picked = suggestIndex >= 0 ? suggestions[suggestIndex] : undefined;
          if (picked) { openDetail(picked.profile); return; }
          submit(query);
        }}>
          <div className="relative">
            <label className="block">
              <span className="mb-1 block text-sm font-bold">{L("University name, city, country or domain", "University naam, sheher, mulk ya domain")}</span>
              <input {...FIELDS.searchUniversities.query}
                role="combobox" aria-expanded={suggestOpen && suggestions.length > 0}
                aria-controls="university-suggestions" aria-autocomplete="list"
                aria-activedescendant={suggestIndex >= 0 ? `university-suggestion-${suggestIndex}` : undefined}
                aria-label="Search universities by name city country or domain" className={inputCls} value={query}
                autoComplete="off"
                onFocus={() => setSuggestOpen(true)}
                onBlur={() => window.setTimeout(() => setSuggestOpen(false), 180)}
                onChange={(e) => { setQuery(e.target.value); setSuggestOpen(true); setSuggestIndex(-1); }}
                onKeyDown={(e) => {
                  if (e.key === "ArrowDown") {
                    e.preventDefault(); setSuggestOpen(true);
                    setSuggestIndex((i) => Math.min(suggestions.length - 1, i + 1));
                  } else if (e.key === "ArrowUp") {
                    e.preventDefault();
                    setSuggestIndex((i) => Math.max(-1, i - 1));
                  } else if (e.key === "Escape") {
                    setSuggestOpen(false); setSuggestIndex(-1);
                  }
                }}
                placeholder={L("e.g. Oxford, KAUST, Karachi, metu.edu.tr…", "masalan Oxford, KAUST, Karachi, metu.edu.tr…")} />
            </label>
            {suggestOpen && debouncedQuery.length >= 2 && (
              <div className="absolute inset-x-0 top-full z-30 mt-1 overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-xl">
                {suggest.isFetching && suggestions.length === 0 ? (
                  <p role="status" className="px-4 py-3 font-semibold">
                    {L("Finding universities…", "Universities dhoondh rahe hain…")}
                  </p>
                ) : suggestions.length === 0 ? (
                  <p role="status" className="px-4 py-3 font-semibold leading-relaxed">
                    {L(`No close university name for “${debouncedQuery}”${country ? ` in ${country}` : ""}. Try a shorter name or clear the country filter.`,
                       `“${debouncedQuery}” ke qareeb koi university naam nahi mila${country ? ` ${country} mein` : ""}. Chota naam likhein ya country filter clear karein.`)}
                  </p>
                ) : (
                  <ul id="university-suggestions" role="listbox"
                    aria-label={L("University suggestions", "University suggestions")}>
                    {suggestions.map((suggestion, i) => (
                      <li key={`${suggestion.kind}-${suggestion.label}-${suggestion.sub}`}
                        id={`university-suggestion-${i}`} role="option"
                        aria-selected={i === suggestIndex}>
                        <button type="button"
                          aria-label={`${L("Open details", "Details kholein")}: ${suggestion.label}, ${suggestion.sub}`}
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => openDetail(suggestion.profile)}
                          onMouseEnter={() => setSuggestIndex(i)}
                          className={`flex min-h-11 w-full items-center justify-between gap-3 px-4 py-3 text-left ${i === suggestIndex ? "bg-[var(--surface2)]" : ""}`}>
                          <span className="min-w-0">
                            <span className="block font-extrabold leading-snug">{suggestion.label}</span>
                            <span className="block text-sm font-semibold text-[var(--dim)]">{suggestion.sub}</span>
                          </span>
                          <span className="shrink-0 rounded-full bg-[#a67c1f]/20 px-2.5 py-1 text-xs font-extrabold text-[var(--amber)]">
                            {suggestion.matchKind === "verified"
                              ? L("Verified route", "Verified route")
                              : suggestion.matchKind === "alias"
                                ? L("Short name match", "Short naam match")
                                : suggestion.matchKind === "close-spelling"
                                  ? L("Close spelling", "Qareebi spelling")
                                  : L("View details", "Details dekhein")}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>
          <button type="submit" className={`${primaryBtn} self-end`} aria-label="Search universities">
            <Search size={18} aria-hidden /> {L("Search", "Search karein")}
          </button>
        </form>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1 block text-sm font-bold">{L("Country", "Mulk")}</span>
            <select {...FIELDS.searchUniversities.country} aria-label="University country filter" className={inputCls} value={country}
              onChange={(e) => { setCountry(e.target.value); setScopedCountry(e.target.value || null); setOffset(0); setShowAll(false); }}>
              <option value="">{L("All countries", "Saaray mulk")}</option>
              {(uni.data?.countries ?? []).map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </label>
          <div className="self-end">
            <VoiceSearchButton L={L} lang={lang} onText={(t) => { setQuery(t); submit(t); }} />
          </div>
        </div>

        {uni.isPending && <p role="status" className="mt-4 font-semibold">{L("Searching universities… please wait.", "Universities search ho rahi hain… baraye meharbani intezar karein.")}</p>}
        {uni.error && (
          <div role="alert" className="mt-4 rounded-2xl bg-[#a51f18]/10 p-4">
            <p className="font-bold text-[var(--red)]">{L("University directory could not load right now.", "University directory abhi load nahi hui.")}</p>
            <p className="mt-1 text-sm leading-relaxed">{L("Check your internet and try again. The verified routes below still work.", "Internet check karke dobara koshish karein. Neeche wale verified routes phir bhi chaltay hain.")}</p>
            <button type="button" onClick={() => uni.refetch()} className="mt-3 min-h-11 rounded-xl bg-[#1d4ed8] px-4 py-2.5 font-bold text-white dark:bg-[#a67c1f] dark:text-[#0b1220]">
              {L("Try again", "Dobara koshish karein")}
            </button>
          </div>
        )}
        {uni.data && (
          <>
            <p role="status" className="mt-4 font-bold">
              {scopedUnmatched
                ? <><strong>0</strong> {L(`universities for ${scopedCountry} in our directory yet — official study route below, no other country mixed in`, `universities ${scopedCountry} ke liye hamari directory mein abhi nahi — official study route neeche hai, koi doosra mulk mix nahi`)}</>
                : activeFieldTitle
                ? <><strong>{directoryResults.length}</strong> {L(`universities shown — ${activeFieldTitle} exact course first, then related same-field, then other universities of this country labelled check-official, out of ${uni.data.totalMatches.toLocaleString()} in the directory`, `universities dikh rahi hain — ${activeFieldTitle} exact course pehle, phir related same-field, phir is mulk ki baaki universities check-official label ke saath, directory ki kul ${uni.data.totalMatches.toLocaleString()} mein se`)}</>
                : <><strong>{uni.data.totalMatches.toLocaleString()}</strong> {L("universities found", "universities mili")}</>}
              {submitted ? <> · {L("Search:", "Search:")} <strong>{submitted}</strong></> : null}
              {country ? <> · <strong>{country}</strong></> : null}
              {activeFieldTitle ? <> · <strong>{activeFieldTitle}</strong></> : null}
            </p>
            {country && (
              <div className="mt-3 rounded-2xl border-2 border-[#a67c1f]/60 bg-[#a67c1f]/5 p-4" role="status">
                <p className="font-extrabold leading-relaxed">
                  {L(`Right now only ${country} universities are shown, because ${country} is selected above. That is why other countries' universities are not below.`,
                     `Abhi sirf ${country} ki universities dikh rahi hain, kyun ke oopar ${country} select hai. Isi liye doosray mulkon ki universities neeche nahi hain.`)}
                </p>
                <button type="button" onClick={showEveryUniversity}
                  aria-label={L("Show all universities — every country", "Saari universities dikhayein — har mulk ki")}
                  className="mt-3 min-h-11 rounded-xl bg-[#1d4ed8] px-4 py-2.5 font-extrabold text-white dark:bg-[#a67c1f] dark:text-[#0b1220]">
                  {L("Show all universities — every country", "Saari universities dikhayein — har mulk ki")}
                </button>
              </div>
            )}
            <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">
              {L("Source: Hipo university-domains-list (MIT licence)", "Source: Hipo university-domains-list (MIT licence)")} ·{" "}
              <DeadlineFeeBox facts={OFFICIAL_INFO_LINK_FACTS} L={L} compact className="my-2" />
              <a className="font-bold underline" href={uni.data.repoUrl} target="_blank" rel="noreferrer">github.com/Hipo/university-domains-list</a> ·{" "}
              {L("Directory checked:", "Directory check ki gayi:")} <strong>{new Date(uni.data.fetchedAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}</strong>
              {uni.data.stale ? <> · <strong className="text-[var(--amber)]">{L("Showing last verified copy — source did not respond just now.", "Aakhri verified copy dikh rahi hai — source ne abhi jawab nahi diya.")}</strong></> : null}
            </p>
            {directoryResults.length === 0 ? (
              <div className="mt-4 rounded-2xl bg-[var(--surface2)] p-4 text-center">
                {scopedUnmatched && scopedCountry && (
                  <div className="mx-auto mb-4 max-w-2xl text-left">
                    <p className="font-extrabold leading-relaxed">{L(`No university for ${scopedCountry} is loaded in our directory yet — that is why no university cards show here. This does not mean ${scopedCountry} has no universities, and we will not invent one or mix in another country.`, `Hamari directory mein ${scopedCountry} ki koi university abhi load nahi — is liye yahan university cards nahi dikh rahe. Is ka matlab yeh nahi ke ${scopedCountry} mein universities nahi hain, aur hum jhooti university ya doosra mulk mix nahi karenge.`)}</p>
                    {scopedPortal ? (<>
                      <p className="mt-2 leading-relaxed"><strong>{scopedPortal.label}.</strong> {scopedPortal.note}</p>
                      <DeadlineFeeBox facts={DIRECTORY_UNIVERSITY_FACTS} L={L} compact className="my-2" />
                      <StepByStepLinks lang={lang} className="mb-2" steps={universityStepLinks({ name: `${scopedCountry} official study route`, url: scopedPortal.url, country: scopedCountry, residence: residenceCountry, facts: DIRECTORY_UNIVERSITY_FACTS })} />
                      <a href={scopedPortal.url} target="_blank" rel="noreferrer"
                        aria-label={`${L("Open official study route", "Official study route kholein")}: ${scopedPortal.label}`}
                        className="mt-1.5 flex min-h-[48px] items-center justify-between gap-2 rounded-xl border-2 border-[#1d4ed8] px-3.5 py-2 font-extrabold dark:border-[#a67c1f]">
                        <span className="break-all" dir="ltr">{scopedPortal.url}</span>
                        <ExternalLink size={20} className="shrink-0" aria-hidden />
                      </a>
                    </>) : (
                      <p className="mt-2 font-bold leading-relaxed">{L(`No verified official study portal for ${scopedCountry} is loaded yet, so we will not guess a link. Check recognition on WHED and confirm the institution with the education ministry / embassy directly.`, `${scopedCountry} ka verified official study portal abhi load nahi, is liye link ka andaza nahi lagayenge. WHED par recognition check karein.`)}</p>
                    )}
                  </div>
                )}
                <p className="font-bold">{activeFieldTitle ? L(`The directory has no university for this search/country on this page — that is why nothing shows here. Try the next page, another country, or show all universities. The verified routes below still show your field.`, `Directory mein is search/mulk ke liye is page par koi university nahi — is liye yahan kuch nahi dikh raha. Agla page, doosra mulk, ya saari universities dikha kar dekhein. Neeche verified routes mein aap ki field phir bhi dikhti hai.`) : L("No university matches that search.", "Us search par koi university nahi mili.")}</p>
                <p className="mx-auto mt-1 max-w-xl text-sm leading-relaxed text-[var(--dim)]">
                  {L("Try a shorter name, the country only, or clear the country filter. If it is still missing, check recognition on WHED and search the university's own official name — never pay an agent who promises admission.",
                     "Chota naam, sirf mulk, ya country filter clear karke dekhein. Phir bhi na mile to WHED par recognition check karein aur university ka asal official naam search karein — admission guarantee dene wale agent ko paisay kabhi na dein.")}
                </p>
                <button type="button" aria-label={L("Show all universities — every country", "Saari universities dikhayein — har mulk ki")} onClick={showEveryUniversity}
                  className="mt-3 min-h-11 rounded-xl bg-[#1d4ed8] px-4 py-2.5 font-bold text-white dark:bg-[#a67c1f] dark:text-[#0b1220]">
                  {L("Show all universities — every country", "Saari universities dikhayein — har mulk ki")}
                </button>
              </div>
            ) : (
              <>
              <StructuredText force className="mt-3 text-base leading-relaxed text-[var(--dim)]" text={activeFieldTitle
                  ? L(`${activeFieldTitle} exact-course universities are shown first below, then related same-field, then this country's remaining directory universities labelled check-official — universities always show. Exact/related is matched by field words in the name; a check-official university is not claimed to offer your field. The directory states no programmes, so confirm your exact programme, deadline and fee on the official website.`,
                      `Neeche ${activeFieldTitle} exact course wali universities pehle dikh rahi hain, phir related same-field, phir is mulk ki baaki directory universities check-official label ke saath — universities hamesha dikhti hain. Exact/related naam ke field alfaz se match hai; check-official university ke baray mein dawa nahi ke wahan aap ki field hai. Directory programmes nahi batati, is liye exact programme, deadline aur fee official website par confirm karein.`)
                  : P(["Arranged by field from words in each university's name — Computer/IT separate, Medical separate, Engineering, Business and every other field separate; general universities in their own section. The directory states no field or funding, so confirm your exact programme on the official website.",
                    "Har university ke naam ke alfaz se field ke hisab se arrange — Computer/IT alag, Medical alag, Engineering, Business aur har doosri field alag; general universities apne section mein. Directory field ya funding nahi batati, is liye exact programme official website par confirm karein.",
                    "ہر یونیورسٹی کے نام کے الفاظ سے فیلڈ کے حساب سے ترتیب — کمپیوٹر/آئی ٹی الگ، طبی الگ، انجینئرنگ، کاروبار اور ہر دوسری فیلڈ الگ؛ عمومی یونیورسٹیاں اپنے سیکشن میں۔ ڈائریکٹری فیلڈ یا فنڈنگ نہیں بتاتی، اس لیے درست پروگرام سرکاری ویب سائٹ پر تصدیق کریں۔",
                    "مرتبة حسب المجال من كلمات في اسم كل جامعة — الحاسوب منفصل، والطب منفصل، والهندسة والأعمال وكل مجال آخر منفصل؛ والجامعات العامة في قسمها. الدليل لا يذكر مجالاً أو تمويلاً، فأكّد برنامجك الدقيق في الموقع الرسمي."])} />
              <div className="mt-4 space-y-5">
                {(activeFieldTitle
                  ? [{ group: fieldGroup(parseSelection(fieldLock?.field)[0] ?? fieldGroupId ?? "all"), items: directoryResults }]
                  : groupDirectoryByField(directoryResults)).map(({ group, items }) => {
                  const Icon = group.icon;
                  return (
                  <section key={group.id} aria-label={`${P(group.label)} — ${items.length}`}>
                    <h4 className="flex items-center gap-2 text-xl font-extrabold">
                      <Icon size={24} aria-hidden className="shrink-0 text-[var(--gold)]" />
                      {activeFieldTitle ? `${activeFieldTitle} — ${L("exact first, related next, then check-official universities of this country", "exact pehle, related baad mein, phir is mulk ki check-official universities")}` : P(group.label)} ({items.length})
                    </h4>
                    <p className="mt-0.5 text-base font-semibold text-[var(--dim)]">{activeFieldTitle ? L("Exact/related matched by field words in the name; the rest are this country's universities labelled check-official. Confirm the exact programme on the official website.", "Exact/related naam ke field alfaz se match; baaki is mulk ki universities check-official label ke saath. Exact programme official website par confirm karein.") : P(group.hint)}</p>
                    <div className="mt-2.5 space-y-3">
                {items.map((u) => {
                  const url = u.webPages[0] ?? (u.domains[0] ? `https://${u.domains[0]}` : "");
                  const profile = profileFromDirectory(u);
                  const summary = summarizeUniversity(profile);
                  return (
                    <article key={`${u.name}-${u.country}-${u.domains[0] ?? ""}`} className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <h4 className="min-w-0 flex-1 text-lg font-extrabold">{u.name}</h4>
                        <SaveButton L={L} saved={props.saved} invalidate={props.invalidate} kind="university"
                          refId={`${u.name}|${u.country}`.slice(0, 80)} title={u.name} deadline={summary.nearestDeadline} />
                      </div>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        <span className={eligibilityBadgeClass("check")}>{eligibilityBadge("check", P)}</span>
                        <span className={`${chip} bg-[#15803d]/15 text-[var(--teal)]`}>{admissionLabel(summary.admission, L)}</span>
                        {(summary.fundingLabels.length ? summary.fundingLabels : [L("Funding: Check Official", "Funding: Check Official")]).map((f) => (
                          <span key={f} className={`${chip} bg-[#a67c1f]/20 text-[var(--amber)]`}>{f}</span>
                        ))}
                        {u.matchKind === "close-spelling" && <span className={chip}>{L("Close spelling match — confirm this is your university", "Qareebi spelling match — confirm karein yehi aap ki university hai")}</span>}
                        {u.matchKind === "alias" && <span className={chip}>{L("Short name match", "Short naam match")}</span>}
                        {activeFieldTitle && <span className={`${chip} bg-[#1d4ed8]/10 text-[#1d4ed8] dark:text-[#93c5fd]`}>{fieldLock && directoryMatchedSubfields(u.name, fieldLock.subfield).length ? `${L("Exact course field in the name", "Exact course field naam mein hai")}: ${directoryMatchedSubfields(u.name, fieldLock.subfield).map((id) => SUBFIELD_TITLES[id] ?? id).join(" + ")}` : directoryTierOf(u.name) === "exact" ? L("Exact course field in the name", "Exact course field naam mein hai") : directoryTierOf(u.name) === "related" ? L("Related same-field university — exact course not proven", "Related same-field university — exact course proven nahi") : L(`Directory university in ${u.country} — your exact programme is not verified here, check the official site`, `Directory university ${u.country} mein — aap ka exact programme yahan verified nahi, official site check karein`)}</span>}
                        <span className={`${chip} bg-[#1d4ed8] text-white dark:bg-[#a67c1f] dark:text-[#0b1220]`}>{u.country}</span>
                        {u.stateProvince && <span className={chip}>{u.stateProvince}</span>}
                        {u.domains.map((d) => <span key={d} className={chip}><bdi dir="ltr">{d}</bdi></span>)}
                        {summary.routes.length > 0
                          ? <span className={chip}>{L(`${summary.routes.length} verified route(s) — open details`, `${summary.routes.length} verified route — details kholein`)}</span>
                          : <span className={chip}>{L("Subjects/levels/deadline: Check Official", "Subjects/levels/deadline: Check Official")}</span>}
                      </div>
                      {summary.subjects.length > 0 && (
                        <p className="mt-2 text-sm font-semibold leading-relaxed text-[var(--dim)]">
                          <strong className="text-[var(--text)]">{L("Subjects (verified routes):", "Subjects (verified routes):")}</strong>{" "}
                          {summary.subjects.slice(0, 8).join(", ")}{summary.subjects.length > 8 ? "…" : ""}
                          {summary.levels.length ? <> · <strong className="text-[var(--text)]">{L("Levels:", "Levels:")}</strong> {summary.levels.join(" / ")}</> : null}
                        </p>
                      )}
                      <DeadlineFeeBox facts={{ deadline: summary.deadlineText, applicationFee: summary.applicationFeeText }} L={L} compact className="mt-3" />
                      <div className="mt-3 flex flex-wrap items-start gap-2">
                        <button type="button" onClick={() => openDetail(profile)}
                          aria-label={`${L("View details", "Details dekhein")}: ${u.name}, ${u.country}`}
                          className="flex min-h-11 items-center gap-1.5 rounded-xl bg-[#15803d] px-4 py-2.5 font-extrabold text-white">
                          {L("View details — admissions, subjects, funding, apply steps",
                             "Details dekhein — admissions, subjects, funding, apply steps")}
                        </button>
                        <CompareButton active={compare.ids.includes(universityProfileKey(profile))}
                          title={u.name} labels={compareLabels}
                          onToggle={() => toggleCompare(universityCompareItem(profile, L))} />
                        <ShareDetailsButton L={L} profile={profile} />
                      </div>
                      {url ? (
                        <a href={url} target="_blank" rel="noreferrer"
                          aria-label={`${L("Official university website — find Admissions / Apply there", "Official university website — wahan Admissions / Apply dhoondhein")}: ${u.name} (${domainOf(url)})`}
                          className="mt-3 flex min-h-11 items-center justify-between gap-3 rounded-xl bg-[#1d4ed8] px-4 py-3 font-extrabold text-white dark:bg-[#a67c1f] dark:text-[#0b1220]">
                          <span>{L("Official university website — find Admissions / Apply there", "Official university website — wahan Admissions / Apply dhoondhein")} · <bdi dir="ltr">{domainOf(url)}</bdi></span>
                          <ExternalLink size={16} className="shrink-0" aria-hidden />
                        </a>
                      ) : (
                        <p role="alert" className="mt-3 rounded-xl bg-[#8a5705]/10 p-3 font-bold text-[var(--amber)]">
                          {L("Official website not listed in directory source — search the university's exact official name and verify the domain before applying.", "Directory source mein official website likhi nahi — university ka exact official naam search karke domain verify karein, phir apply karein.")}
                        </p>
                      )}
                    </article>
                  );
                })}
                    </div>
                  </section>
                  );
                })}
              </div>
              </>
            )}
            <div className="mt-4 flex flex-wrap gap-2">
              <button type="button" disabled={offset === 0} onClick={() => setOffset(Math.max(0, offset - 20))}
                className="min-h-11 rounded-xl border border-[var(--border)] px-4 py-2.5 font-bold disabled:opacity-50">
                {L("Previous 20", "Pichli 20")}
              </button>
              <button type="button" disabled={offset + 20 >= uni.data.totalMatches} onClick={() => setOffset(offset + 20)}
                className="min-h-11 rounded-xl border border-[var(--border)] px-4 py-2.5 font-bold disabled:opacity-50">
                {L("Show next 20", "Agli 20 dikhayein")}
              </button>
            </div>
          </>
        )}
        <div className="mt-4 rounded-2xl bg-[#8a5705]/10 p-4 leading-relaxed">
          <p className="flex items-center gap-2 font-extrabold text-[var(--amber)]"><ShieldAlert size={18} aria-hidden /> {L("Recognition warning", "Recognition warning")}</p>
          <StructuredText force className="mt-1 text-sm leading-relaxed" text={L("A listing here does not prove a degree is recognised in Pakistan. Before paying, check the institution on WHED (IAU/UNESCO) and confirm HEC equivalence — and PM&DC/council rules for medical/dental degrees.",
               "Yahan listing ka matlab ye nahi ke degree Pakistan mein recognised hai. Paisay dene se pehle WHED (IAU/UNESCO) par institution check karein aur HEC equivalence confirm karein — medical/dental ke liye PM&DC/council rules bhi.")} />
          <DeadlineFeeBox facts={OFFICIAL_INFO_LINK_FACTS} L={L} compact className="mt-2" />
          <a href={WHED_URL} target="_blank" rel="noreferrer" className="mt-2 inline-flex min-h-11 items-center gap-1.5 font-extrabold underline decoration-[#a67c1f] decoration-2 underline-offset-2">
            {L("Check recognition on WHED", "WHED par recognition check karein")} · <bdi dir="ltr">whed.net</bdi> <ExternalLink size={15} aria-hidden />
          </a>
        </div>
      </section>

      <section className={card} aria-label="Verified study routes with complete data">
        <h3 className="flex items-center gap-2 text-xl font-extrabold">
          <GraduationCap className="shrink-0 text-[var(--gold)]" aria-hidden />
          {P(["Verified routes with complete data", "Mukammal data wale verified routes", "مکمل ڈیٹا والے تصدیق شدہ راستے", "مسارات موثقة ببيانات كاملة"])}
        </h3>
        <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">
          {L(`${STUDY.length} verified Study routes (${STUDY.filter((s) => studySector(s) === "government").length} government/public, ${STUDY.filter((s) => studySector(s) === "private").length} private) with field, level, funding, deadline and official apply link. Field/level/tuition filters are truthful only here, where official sources state them.`,
             `${STUDY.length} verified Study routes (${STUDY.filter((s) => studySector(s) === "government").length} government/public, ${STUDY.filter((s) => studySector(s) === "private").length} private) field, level, funding, deadline aur official apply link ke saath. Field/level/tuition filters sirf yahan sach hain, jahan official sources likhtay hain.`)}
        </p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <label className="block"><span className="mb-1 block text-sm font-bold">{L("Government / Private", "Government / Private")}</span>
            <select aria-label="Verified route sector filter" className={inputCls} value={sector} onChange={(e) => setSector(e.target.value)}>
              <option value="All">{L("Both government + private", "Government + private dono")}</option>
              <option value="government">{L("Government / public only", "Sirf government / public")}</option>
              <option value="private">{L("Private only", "Sirf private")}</option>
            </select></label>
          <label className="block"><span className="mb-1 block text-sm font-bold">{L("Level", "Level")}</span>
            <select aria-label="Verified route level filter" className={inputCls} value={level} onChange={(e) => setLevel(e.target.value)}>
              <option value="All">{L("All levels", "Saaray levels")}</option>
              <option value="diploma">Diploma / Certificate</option><option value="bachelor">Bachelor / BS</option><option value="master">Master / MS</option><option value="phd">PhD / Doctorate</option><option value="foundation">Foundation / Language / Preparatory</option>
            </select></label>
          <label className="block"><span className="mb-1 block text-sm font-bold">{L("Field", "Field")}</span>
            <select aria-label="Verified route field filter" className={inputCls} value={fieldLock ? "All" : field} disabled={!!fieldLock} onChange={(e) => setField(e.target.value)}>
              <option value="All">{L("All fields", "Saari fields")}</option>
              {fields.map((f) => <option key={f} value={f}>{f}</option>)}
            </select></label>
          <label className="block"><span className="mb-1 block text-sm font-bold">{L("Funding", "Funding")}</span>
            <select aria-label="Verified route funding filter" className={inputCls} value={funding} onChange={(e) => setFunding(e.target.value)}>
              <option value="All">{L("All funding", "Saari funding")}</option>
              {Object.entries(FUNDING_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select></label>
          <label className="block"><span className="mb-1 block text-sm font-bold">{L("English / IELTS", "English / IELTS")}</span>
            <select aria-label="Verified route English filter" className={inputCls} value={english} onChange={(e) => setEnglish(e.target.value)}>
              <option value="All">{L("Any English rule", "Koi bhi English rule")}</option>
              <option value="Required">{L("IELTS required", "IELTS lazmi")}</option>
              <option value="Sometimes">{L("Sometimes", "Kabhi kabhi")}</option>
              <option value="Check programme">{L("Check programme", "Programme check karein")}</option>
            </select></label>
          <label className="flex min-h-11 items-center gap-3 self-end rounded-xl border border-[var(--border)] px-3.5 py-3 font-bold">
            <input type="checkbox" className="h-6 w-6" checked={tuitionKnown} onChange={(e) => setTuitionKnown(e.target.checked)} />
            {L("Tuition stated officially", "Tuition officially likhi ho")}
          </label>
        </div>
        <p className="mt-3 rounded-2xl bg-[var(--surface2)] p-3.5 text-base font-bold leading-relaxed" role="status">{showAll && savedAnswers ? showAllEligibilityBanner(P) : eligibilityBanner(!!savedAnswers, P)}</p>
        <p role="status" className="mt-3 font-bold"><strong>{verified.length}</strong> {L("verified routes shown for the selected field family and level — exact course first, then related same-field courses; Computer/IT separate, Medical separate, and every other field separate.", "verified routes selected field family aur level ke dikh rahe hain — exact course pehle, phir related same-field courses; Computer/IT alag, Medical alag, aur har doosri field alag.")}</p>
        {verified.length === 0 ? (
          <div className="mt-3 rounded-2xl bg-[var(--surface2)] p-4 text-center">
            <p className="font-bold">{L("No verified route matches those filters — neither the exact course nor any related course in the same field. Clear one filter (for example funding or level) to see same-field options.", "Un filters par koi verified route nahi mila — na exact course, na usi field ka related course. Same-field options dekhne ke liye ek filter clear karein (maslan funding ya level).")}</p>
            <button type="button" aria-label={L("Clear filters — show all routes, every country", "Filters clear karein — saaray routes dikhayein, har mulk ke")}
              onClick={showEveryUniversity}
              className="mt-3 min-h-11 rounded-xl bg-[#1d4ed8] px-4 py-2.5 font-bold text-white dark:bg-[#a67c1f] dark:text-[#0b1220]">
              {L("Clear filters — show all routes, every country", "Filters clear karein — saaray routes dikhayein, har mulk ke")}
            </button>
          </div>
        ) : (
          <div className="mt-3 space-y-5">
            {(activeFieldTitle
              ? [{ group: fieldGroup(parseSelection(fieldLock?.field)[0] ?? fieldGroupId ?? "all"), items: verified }]
              : groupListingsByField(verified)).map(({ group, items }) => {
              const Icon = group.icon;
              return (
              <section key={group.id} aria-label={`${P(group.label)} — ${items.length}`}>
                <h4 className="flex items-center gap-2 text-xl font-extrabold">
                  <Icon size={24} aria-hidden className="shrink-0 text-[var(--gold)]" />
                  {activeFieldTitle ? `${activeFieldTitle} — ${L("exact first, related next, then check-official universities of this country", "exact pehle, related baad mein, phir is mulk ki check-official universities")}` : P(group.label)} ({items.length})
                </h4>
                <p className="mt-0.5 text-base font-semibold text-[var(--dim)]">{activeFieldTitle ? L("Routes verified for your exact course first, then related courses in the same field family, labelled related.", "Aap ke exact course ke verified routes pehle, phir usi field family ke related courses, related label ke saath.") : P(group.hint)}</p>
                <div className="mt-2.5 space-y-3">
            {items.map((s) => (
              <article key={s.id} className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <h4 className="min-w-0 text-lg font-extrabold">{displayTitle(s)}</h4>
                  <SaveButton L={L} saved={props.saved} invalidate={props.invalidate} kind="study" refId={s.id} title={displayTitle(s)} deadline={effectiveDeadline(s)} />
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  <span className={eligibilityBadgeClass(savedAnswers ? (verdicts.get(s.id)?.state ?? "check") : "check")}>{eligibilityBadge(savedAnswers ? (verdicts.get(s.id)?.state ?? "check") : "check", P)}</span>
                  <span className={`${chip} bg-[#1d4ed8] text-white dark:bg-[#a67c1f] dark:text-[#0b1220]`}>{studySector(s) === "private" ? L("Private university", "Private university") : L("Government / public", "Government / public")}</span>
                  {activeFieldTitle && <span className={`${chip} bg-[#1d4ed8]/10 text-[#1d4ed8] dark:text-[#93c5fd]`}>{fieldLock && listingMatchedSubfields(s, fieldLock.subfield).length ? `${L("Exact course", "Exact course")}: ${listingMatchedSubfields(s, fieldLock.subfield).map((id) => SUBFIELD_TITLES[id] ?? id).join(" + ")}` : verifiedTierOf(s) === "exact" ? L("Exact course", "Exact course") : L("Related same-field course", "Related same-field course")}</span>}
                  <span className={chip}>{s.country}</span><span className={chip}>{s.level}</span>
                  <span className={`${chip} bg-[#a67c1f]/20 text-[var(--amber)]`}>{FUNDING_LABELS[fundingKind(s)]}</span>
                  {fundingTags(s).map((t) => <span key={t} className={chip}>{t}</span>)}
                </div>
                <dl className="mt-3 space-y-3 rounded-2xl bg-[var(--surface2)] p-4">
                  <FactRow label={L("Deadline", "Deadline")} strong text={isFullyExpired(s) ? `CLOSED — ${L("deadline passed", "deadline guzar gayi")} (${s.deadline})` : effectiveDeadline(s) ?? L("Deadline not confirmed — check official page", "Deadline confirm nahi — official page check karein")} />
                  <FactRow label={L("Deadline details", "Deadline ki tafseel")} text={displayDeadlineNote(s)} />
                  <FactRow label={L("Funding", "Funding")} text={s.funding} />
                  <FactRow label={L("Tuition / total cost (not applying fee)", "Tuition / total cost (applying fee nahi)")} text={s.tuitionNote} strong />
                  <FactRow label={L("Recognition", "Recognition")} text={s.recognitionNote} />
                </dl>
                {savedAnswers && (verdicts.get(s.id)?.notes.length ?? 0) > 0 && (
                  <ul className="mt-2 list-disc space-y-1 rounded-2xl bg-[var(--surface2)] p-3.5 pl-8 text-sm leading-relaxed">
                    {verdicts.get(s.id)!.notes.slice(0, 4).map((n) => <li key={n}>{n}</li>)}
                  </ul>
                )}
                <ListingWarning warning={displayWarning(s)} className="mt-3 text-base" />
                <div className="mt-3 flex flex-wrap items-start gap-2">
                  <button type="button" onClick={() => openDetail(profileFromRoute(s))}
                    aria-label={`${L("View university details", "University details dekhein")}: ${s.institution}, ${s.country}`}
                    className="flex min-h-11 items-center gap-1.5 rounded-xl bg-[#15803d] px-4 py-2.5 font-extrabold text-white">
                    {L("View university details", "University details dekhein")}
                  </button>
                  <CompareButton active={compare.ids.includes(s.id)} title={displayTitle(s)}
                    labels={compareLabels} onToggle={() => toggleCompare(routeCompareItem(s, L))} />
                </div>
                <DeadlineFeeBox facts={studyDeadlineFee(s)} L={L} compact className="mt-3" />
                <StepByStepLinks lang={lang} className="mt-3" steps={studyStepLinks(s)} />
                {effectiveStatus(s) === "closed" || effectiveStatus(s) === "discontinued" || effectiveStatus(s) === "upcoming" || effectiveStatus(s) === "not-open-pakistan" ? (
                  <p role="alert" className="mt-3 rounded-xl bg-[#a51f18]/10 p-3 font-extrabold text-[var(--red)]">
                    {effectiveStatus(s) === "discontinued"
                      ? L("DISCONTINUED — no applications are accepted and there is no next cycle. Do not apply or pay anyone for this route.", "DISCONTINUED — applications nahi li ja rahi aur agla cycle nahi hai. Is route ke liye apply ya payment kisi ko na karein.")
                      : effectiveStatus(s) === "upcoming"
                        ? L("UPCOMING — exact dates not officially announced yet; not open to apply today. Check the official page.", "UPCOMING — exact dates abhi officially announce nahi huin; aaj apply open nahi. Official page check karein.")
                        : effectiveStatus(s) === "not-open-pakistan"
                        ? L("NOT OPEN TO PAKISTAN — do not apply or pay anyone for this route.", "PAKISTAN KE LIYE OPEN NAHI — is route ke liye apply ya payment kisi ko na karein.")
                        : <>CLOSED — {listingDeadlinePassed(s) ? L("deadline passed. Apply button removed; prepare for the next cycle and never pay anyone promising a place now.", "deadline guzar gayi. Apply button hata diya; agli dafa ki tayari karein aur ab jagah ka wada karne wale ko paisay kabhi na dein.") : L("currently closed; prepare for the next cycle and check the official page.", "abhi band hai; agli dafa ki tayari karein aur official page check karein.")}</>}
                  </p>
                ) : (
                  <a href={s.url} target="_blank" rel="noreferrer"
                    className="mt-3 flex min-h-11 items-center justify-between gap-3 rounded-xl bg-[#1d4ed8] px-4 py-3 font-extrabold text-white dark:bg-[#a67c1f] dark:text-[#0b1220]">
                    <span>{effectiveStatus(s) === "unconfirmed" ? L("Official site — check deadline, then apply there", "Official site — deadline check karein, phir wahan apply karein") : L("Apply yourself on official site", "Official site par khud apply karein")} · <bdi dir="ltr">{domainOf(s.url)}</bdi></span>
                    <ExternalLink size={16} className="shrink-0" aria-hidden />
                  </a>
                )}
                <StructuredText text={`${s.source}. ${L("Last checked", "Aakhri check")}: ${s.lastChecked}`} heading={L("Source", "Source")} className="mt-3 text-sm text-[var(--dim)]" />
              </article>
            ))}
                </div>
              </section>
              );
            })}
          </div>
        )}
      </section>
      <CompareTray labels={compareLabels} message={compare.message}
        onRemove={(id) => compare.toggle(id, compareLabels.maxThree)}
        onClear={compare.clear}
        items={compare.ids.map((id) => compareItems[id]).filter(Boolean) as CompareItem[]} />
    </div>
  );
}

/* ================= Opportunities summary ================= */
function ExampleLink({ L, url, label }: { L: LFn; url: string; label?: string }) {
  return (
    <a href={url} target="_blank" rel="noreferrer"
      className="mt-2 flex min-h-11 items-center justify-between gap-3 rounded-xl bg-[#1d4ed8] px-4 py-3 font-extrabold text-white dark:bg-[#a67c1f] dark:text-[#0b1220]">
      <span>{label ?? L("Apply yourself on official site", "Official site par khud apply karein")} · <bdi dir="ltr">{domainOf(url)}</bdi></span>
      <ExternalLink size={16} className="shrink-0" aria-hidden />
    </a>
  );
}

export function OpportunitiesSummary({ L, lang }: { L: LFn; lang: Lang }) {
  const P = (q: Quad) => pick(lang, q);
  const fundingCounts = Object.keys(FUNDING_LABELS).map((k) => ({
    label: FUNDING_LABELS[k as keyof typeof FUNDING_LABELS],
    count: STUDY.filter((s) => fundingKind(s) === k).length,
  }));
  const tagCounts = FUNDING_TAGS.map((t) => ({ label: t, count: STUDY.filter((s) => fundingTags(s).includes(t)).length }));
  const savedStudy = loadEligibilityAnswers("study");
  const savedWork = loadEligibilityAnswers("work");
  const savedVisit = loadEligibilityAnswers("visit");
  const savedHajj = loadEligibilityAnswers("hajj");
  const studyVerdict = (s: (typeof STUDY)[number]) => studyEligibility(s, savedStudy ?? {}, P, { nationality: loadGlobalContext().nationality });
  const workVerdict = (j: (typeof JOB_CHANNELS)[number]) => workEligibility(j, savedWork ?? {}, P);
  const visitVerdict = visitEligibility(savedVisit ?? {}, P);
  const hajjVerdict = hajjEligibility(savedHajj ?? {}, P);
  const studyExamples = ["stipendium-hungaricum", "kaust", "aus-sharjah-private", "aub-beirut-private"]
    .map((id) => STUDY.find((s) => s.id === id)).filter(Boolean)
    .filter((s) => !(savedStudy && studyVerdict(s!).state === "no"
      && !["closed", "discontinued", "not-open-pakistan"].includes(effectiveStatus(s!))))
    // Selected field only: examples from another field never show.
    .filter((s) => listingMatchesFieldSelection(s!, savedStudy?.field, savedStudy?.subfield));
  const jobExamples = ["beoe-foreign-jobs", "uk-health-care-worker", "private-microsoft"]
    .map((id) => JOB_CHANNELS.find((j) => j.id === id)).filter(Boolean)
    .filter((j) => !(savedWork && workVerdict(j!).state === "no"));
  const visitExamples = savedVisit && visitVerdict.state === "no" ? []
    : GUIDES.filter((g) => ["Thailand", "United Kingdom", "Germany"].includes(g.destination));
  
  return (
    <section className={card} aria-label="Opportunities summary">
      <h3 className="text-xl font-extrabold">{P(["Opportunities summary", "Opportunities ki summary", "مواقع کا خلاصہ", "ملخص الفرص"])}</h3>
      <StructuredText force className="mt-1 text-sm leading-relaxed text-[var(--dim)]" text={L("Every example below is eligibility-checked against your saved answers: ineligible examples are hidden, and “Check official page” is not confirmed eligible. Apply and pay only on the official site — never through an agent.",
           "Neeche har example aap ke saved jawabon se eligibility-check hai: ineligible examples chhupaye gaye hain, aur “Official page check karein” confirmed eligible nahi hai. Apply aur payment sirf official site par karein — agent ke zariye kabhi nahi.")} />

      <h4 className="mt-5 text-lg font-extrabold">Study — <strong>{STUDY.length}</strong> {L("verified routes", "verified routes")}</h4>
      <div className="mt-2 flex flex-wrap gap-1.5">
        <span className={chip}>{L("Government/public:", "Government/public:")} <strong>{STUDY.filter((s) => studySector(s) === "government").length}</strong></span>
        <span className={chip}>{L("Private:", "Private:")} <strong>{STUDY.filter((s) => studySector(s) === "private").length}</strong></span>
        {fundingCounts.map((f) => <span key={f.label} className={chip}>{f.label}: <strong>{f.count}</strong></span>)}
      </div>
      <h5 className="mt-4 font-extrabold">{L("Scholarship types", "Scholarship types")}</h5>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {tagCounts.map((t) => (
          <span key={t.label} className={`${chip} ${t.count === 0 ? "opacity-70" : ""}`}>
            {t.label}: <strong>{t.count}</strong>{t.count === 0 ? ` (${L("none verified yet", "abhi koi verified nahi")})` : ""}
          </span>
        ))}
      </div>
      <div className="mt-3 space-y-3">
        {studyExamples.map((s) => s && (
          <article key={s.id} className="rounded-2xl border border-[var(--border)] p-4">
            <h5 className="font-extrabold">{displayTitle(s)}</h5>
            <div className="mt-2 flex flex-wrap gap-1.5">
              <span className={eligibilityBadgeClass(savedStudy ? studyVerdict(s).state : "check")}>{eligibilityBadge(savedStudy ? studyVerdict(s).state : "check", P)}</span>
              <span className={chip}>{studySector(s) === "private" ? "Private" : "Government/public"}</span>
              <span className={chip}>{s.country}</span><span className={chip}>{s.level}</span>
              <span className={`${chip} bg-[#a67c1f]/20 text-[var(--amber)]`}>{FUNDING_LABELS[fundingKind(s)]}</span>
            </div>
            <dl className="mt-3 space-y-3 rounded-2xl bg-[var(--surface2)] p-4">
              <FactRow label={L("Deadline", "Deadline")} strong text={isFullyExpired(s) ? `CLOSED — ${L("deadline passed", "deadline guzar gayi")} (${s.deadline})` : effectiveDeadline(s) ?? L("Deadline not confirmed — check official page", "Deadline confirm nahi — official page check karein")} />
              <FactRow label={L("Funding", "Funding")} text={s.funding} />
              <FactRow label={L("Last checked", "Aakhri check")} text={s.lastChecked} strong />
            </dl>
            <ListingWarning warning={displayWarning(s)} className="mt-3 text-base" />
            <DeadlineFeeBox facts={studyDeadlineFee(s)} L={L} compact className="mt-2" />
            {effectiveStatus(s) === "closed" || effectiveStatus(s) === "discontinued" || effectiveStatus(s) === "upcoming" || effectiveStatus(s) === "not-open-pakistan"
              ? <p role="alert" className="mt-2 rounded-xl bg-[#a51f18]/10 p-3 font-extrabold text-[var(--red)]">{effectiveStatus(s) === "discontinued" ? L("DISCONTINUED — no applications accepted; do not apply or pay.", "DISCONTINUED — applications nahi li ja rahi; apply ya payment na karein.") : effectiveStatus(s) === "upcoming" ? L("UPCOMING — exact dates not announced yet; not open today.", "UPCOMING — exact dates abhi announce nahi huin; aaj open nahi.") : effectiveStatus(s) === "not-open-pakistan" ? L("NOT OPEN TO PAKISTAN — do not apply or pay.", "PAKISTAN KE LIYE OPEN NAHI — apply ya payment na karein.") : <>CLOSED — {listingDeadlinePassed(s) ? L("deadline passed; apply link removed, prepare for next cycle.", "deadline guzar gayi; apply link hata diya, agli dafa ki tayari karein.") : L("currently closed; prepare for next cycle.", "abhi band hai; agli dafa ki tayari karein.")}</>}</p>
              : <ExampleLink L={L} url={s.url} label={effectiveStatus(s) === "unconfirmed" ? L("Official site — check deadline, then apply there", "Official site — deadline check karein, phir wahan apply karein") : undefined} />}
          </article>
        ))}
      </div>

      <h4 className="mt-6 text-lg font-extrabold">Jobs — <strong>{JOB_CHANNELS.length}</strong> {L("verified routes", "verified routes")}</h4>
      <div className="mt-2 flex flex-wrap gap-1.5">
        <span className={chip}>{L("Government/official:", "Government/official:")} <strong>{JOB_CHANNELS.filter((j) => jobSector(j) === "government").length}</strong></span>
        <span className={chip}>{L("Private employer:", "Private employer:")} <strong>{JOB_CHANNELS.filter((j) => jobSector(j) === "private").length}</strong></span>
      </div>
      <div className="mt-3 space-y-3">
        {jobExamples.map((j) => j && (
          <article key={j.id} className="rounded-2xl border border-[var(--border)] p-4">
            <h5 className="font-extrabold">{j.title}</h5>
            <div className="mt-2 flex flex-wrap gap-1.5">
              <span className={eligibilityBadgeClass(savedWork ? workVerdict(j).state : "check")}>{eligibilityBadge(savedWork ? workVerdict(j).state : "check", P)}</span>
              <span className={chip}>{jobSector(j) === "private" ? L("Private job", "Private job") : L("Government/official route", "Government/official route")}</span>
              {j.countries.slice(0, 4).map((c) => <span key={c} className={chip}>{c}</span>)}
            </div>
            <dl className="mt-3 space-y-3 rounded-2xl bg-[var(--surface2)] p-4">
              <FactRow label={L("Salary", "Salary")} text={j.salaryNote} strong />
              <FactRow label={L("Deadline", "Deadline")} text={j.deadlineNote ?? L("Check the official list — demands open and close there.", "Official list check karein — demands wahan khulti band hoti hain.")} />
              <FactRow label={L("Last checked", "Aakhri check")} text={j.lastChecked} strong />
            </dl>
            <DeadlineFeeBox facts={jobDeadlineFee(j)} L={L} compact className="mt-2" />
            <ExampleLink L={L} url={j.url} />
          </article>
        ))}
      </div>

      <h4 className="mt-6 text-lg font-extrabold">Visit — <strong>{GUIDES.length}</strong> {L("country guides", "country guides")}</h4>
      <div className="mt-2 flex flex-wrap gap-1.5">
        <span className={chip}>Schengen: <strong>{GUIDES.filter((g) => g.schengen).length}</strong></span>
        <span className={chip}>{L("Other countries:", "Doosray mulk:")} <strong>{GUIDES.filter((g) => !g.schengen).length}</strong></span>
        <span className={chip}>{L("No work on visit visa", "Visit visa par kaam nahi")}</span>
      </div>
      <div className="mt-3 space-y-3">
        {visitExamples.map((g) => (
          <article key={g.destination} className="rounded-2xl border border-[var(--border)] p-4">
            <h5 className="font-extrabold">{g.destination} — {L("Visit visa", "Visit visa")}</h5>
            <div className="mt-2 flex flex-wrap gap-1.5">
              <span className={eligibilityBadgeClass(savedVisit ? visitVerdict.state : "check")}>{eligibilityBadge(savedVisit ? visitVerdict.state : "check", P)}</span>
              <span className={chip}>{g.destination}</span>
              <span className={chip}>{g.schengen ? "Schengen short-stay" : L("Visit visa", "Visit visa")}</span>
              <span className={chip}>{L("No work allowed", "Kaam allowed nahi")}</span>
            </div>
            <dl className="mt-3 space-y-3 rounded-2xl bg-[var(--surface2)] p-4">
              <FactRow label={L("Official fee", "Official fee")} text={g.feeNote} strong />
              <FactRow label={L("Processing time", "Processing time")} text={g.timeNote} />
              <FactRow label={L("Last checked", "Aakhri check")} text="17 Dec 2026" strong />
            </dl>
            {g.links[0] && <><DeadlineFeeBox facts={guideDeadlineFee(g)} L={L} compact className="mt-2" /><ExampleLink L={L} url={g.links[0].url} /></>}
          </article>
        ))}
      </div>

      <h4 className="mt-6 text-lg font-extrabold">Hajj & Umrah — <strong>4</strong> {L("official options", "official options")}</h4>
      <div className="mt-2 flex flex-wrap gap-1.5">
        <span className={chip}>Hajj government long</span><span className={chip}>Hajj government short</span>
        <span className={chip}>Umrah operator route</span><span className={chip}>Umrah Nusuk route</span>
        <span className={chip}>{L("Permits free", "Permits free")}</span>
      </div>
      <div className="mt-3 space-y-3">
        {[
          { title: "Umrah — Nusuk / KSA Visa official route", cost: "Official Umrah visa US$101 + insurance (KSA Visa). Hotel/transport are operator estimates.", deadline: "Umrah 1448: last visa issuance 9 Mar 2027; last entry 23 Mar 2027; last departure 7 Apr 2027.", url: "https://www.nusuk.sa/en/umrah-visa/" },
          { title: "Hajj — Pakistan government route", cost: "Hajj 2027 official cost was Rs 1,200,000 long / Rs 1,300,000 short. Re-verify next cycle.", deadline: "CHANGED (MoRA, checked 21 Dec 2026): registration REOPENED 21 Dec 2026 at 10:00am PKT for a few refund-vacated seats and is OPEN now, first-come first-served, lump sum via 1LINK PSID, Pak Hajj app / hajj.mora.gov.pk only; seat count/closing date not announced.", url: "https://hajj.mora.gov.pk/login" },
        ].map((x) => (
          <article key={x.title} className="rounded-2xl border border-[var(--border)] p-4">
            <h5 className="font-extrabold">{x.title}</h5>
            <div className="mt-2 flex flex-wrap gap-1.5"><span className={eligibilityBadgeClass(savedHajj ? hajjVerdict.state : "check")}>{eligibilityBadge(savedHajj ? hajjVerdict.state : "check", P)}</span><span className={chip}>Hajj & Umrah</span><span className={chip}>{L("Official route", "Official route")}</span><span className={chip}>{L("No guaranteed seat/permit", "Seat/permit guarantee nahi")}</span></div>
            <dl className="mt-3 space-y-3 rounded-2xl bg-[var(--surface2)] p-4">
              <FactRow label={L("Cost", "Cost")} text={x.cost} strong />
              <FactRow label={L("Deadline / status", "Deadline / status")} text={x.deadline} strong />
              <FactRow label={L("Last checked", "Aakhri check")} text="17 Dec 2026" strong />
            </dl>
            <DeadlineFeeBox facts={x.title.startsWith("Umrah") ? UMRAH_OFFICIAL_FACTS : HAJJ_PAKISTAN_FACTS} L={L} compact className="mt-2" />
            <ExampleLink L={L} url={x.url} />
          </article>
        ))}
      </div>

    </section>
  );
}

/* ================= Easy Guide ================= */
const GUIDE_SECTIONS: { title: Quad; body: Quad[] }[] = [
  {
    title: ["1. The 6 easy steps", "1. 6 asaan steps", "1. چھ آسان قدم", "1. الخطوات الست السهلة"],
    body: [
      ["Step 1 Choose: Study, Job, Visit or Hajj/Umrah (Study and Jobs are deepest). Step 2 Add documents: photos or PDFs from your phone. Step 3 Check details: the website fills what it reads — you correct and confirm. Step 4 See opportunities matched to you. Step 5 Build your file in the correct order. Step 6 Apply yourself on the official website. We never apply or take fees for you.",
       "Step 1 Choose karein: Study, Job, Visit ya Hajj/Umrah (Study aur Jobs sab se gehre hain). Step 2 Documents dalen: phone se photos ya PDFs. Step 3 Details check karein: website jo parhti hai woh bharti hai — aap theek karke confirm karein. Step 4 Apni matched opportunities dekhein. Step 5 Sahi tartib mein file banayein. Step 6 Official website par khud apply karein. Hum aap ki jagah apply ya fees kabhi nahi lete.",
       "قدم 1 منتخب کریں: اسٹڈی، جاب، وزٹ یا حج/عمرہ۔ قدم 2 دستاویزات شامل کریں۔ قدم 3 تفصیلات چیک اور درست کریں۔ قدم 4 اپنے مواقع دیکھیں۔ قدم 5 درست ترتیب میں فائل بنائیں۔ قدم 6 سرکاری ویب سائٹ پر خود اپلائی کریں۔ ہم آپ کی جگہ اپلائی یا فیس کبھی نہیں لیتے۔",
       "الخطوة 1 اختر: الدراسة أو العمل أو الزيارة أو الحج/العمرة. الخطوة 2 أضف المستندات. الخطوة 3 راجع التفاصيل وصححها. الخطوة 4 شاهد الفرص المناسبة. الخطوة 5 أنشئ ملفك بالترتيب الصحيح. الخطوة 6 قدّم بنفسك عبر الموقع الرسمي. نحن لا نقدّم ولا نأخذ رسوماً أبداً."],
    ],
  },
  {
    title: ["2. Scan documents and check auto-filled details", "2. Documents scan karein aur auto-filled details check karein", "2. دستاویزات اسکین کریں اور خودکار تفصیلات چیک کریں", "2. امسح المستندات وراجع التفاصيل المعبأة تلقائياً"],
    body: [
      ["Scanning happens only inside your phone/browser, with your permission. Documents and passport/ID numbers never go to our server. Always check every filled detail — name spelling, dates, expiry — and edit, add, or delete anything wrong before you continue.",
       "Scan sirf aap ke phone/browser ke andar hota hai, aap ki permission se. Documents aur passport/ID numbers hamaray server par kabhi nahi jatay. Har bhari detail hamesha check karein — naam ki spelling, dates, expiry — aur galat cheez edit, add ya delete karke aagay barhein.",
       "اسکین صرف آپ کے فون/براؤزر کے اندر، آپ کی اجازت سے ہوتا ہے۔ دستاویزات اور پاسپورٹ/شناختی نمبر ہمارے سرور پر کبھی نہیں جاتے۔ ہر تفصیل چیک کریں اور غلط چیز درست کریں۔",
       "يتم المسح داخل هاتفك/متصفحك فقط وبإذنك. المستندات وأرقام الجواز/الهوية لا تصل إلى خادمنا أبداً. راجع كل تفصيلة وصحح أي خطأ."],
    ],
  },
  {
    title: ["3. Find Study, Job, Visit and Hajj/Umrah opportunities and scholarships", "3. Study, Job, Visit aur Hajj/Umrah opportunities aur scholarships dhoondhein", "3. اسٹڈی، جاب، وزٹ، حج/عمرہ مواقع اور اسکالرشپس تلاش کریں", "3. ابحث عن فرص الدراسة والعمل والزيارة والحج/العمرة والمنح"],
    body: [
      ["Use simple words in search, or tap tags: government/private, fully funded/partial/discount, level, field, country, deadline. A discount is never fully funded. Closed scholarships say prepare for next cycle; routes not open to Pakistan are warnings — never pay anyone for them.",
       "Search mein asaan alfaz likhein, ya tags dabayein: government/private, fully funded/partial/discount, level, field, mulk, deadline. Discount kabhi fully funded nahi hota. Band scholarships par agli dafa ki tayari likha hota hai; Pakistan ke liye band routes warnings hain — un ke liye kisi ko paisay kabhi na dein.",
       "آسان الفاظ میں تلاش کریں یا ٹیگز دبائیں: سرکاری/نجی، مکمل فنڈڈ/جزوی/رعایت، لیول، شعبہ، ملک، آخری تاریخ۔ رعایت کبھی مکمل فنڈڈ نہیں ہوتی۔",
       "ابحث بكلمات بسيطة أو اضغط الوسوم: حكومي/خاص، ممول بالكامل/جزئي/خصم، المستوى، المجال، الدولة، الموعد النهائي. الخصم ليس تمويلاً كاملاً أبداً."],
    ],
  },
  {
    title: ["4. Use official apply links safely", "4. Official apply links mehfooz tareeqay se istemal karein", "4. سرکاری اپلائی لنکس محفوظ طریقے سے استعمال کریں", "4. استخدم روابط التقديم الرسمية بأمان"],
    body: [
      ["Every opportunity button shows the full official domain. Check the domain matches the government/university/employer before you type anything or pay. Apply and pay only on that official site. Look-alike sites and agents charging extra for the same form are scams.",
       "Har opportunity button par full official domain likha hota hai. Kuch likhne ya pay karne se pehle domain government/university/employer se match karein. Apply aur payment sirf usi official site par karein. Milti-julti sites aur usi form ke extra paisay lene wale agent scam hain.",
       "ہر بٹن پر مکمل سرکاری ڈومین لکھا ہوتا ہے۔ ادائیگی سے پہلے ڈومین ملائیں۔ اپلائی اور ادائیگی صرف سرکاری سائٹ پر کریں۔",
       "كل زر يعرض النطاق الرسمي الكامل. تحقق من النطاق قبل الدفع. قدّم وادفع عبر الموقع الرسمي فقط."],
    ],
  },
  {
    title: ["5. Build a perfect file", "5. Perfect file banayein", "5. بہترین فائل بنائیں", "5. أنشئ ملفاً مثالياً"],
    body: [
      ["Each document shows Ready or Fix this with the reason: blurry, dark, cut off, wrong way, expired, duplicate, name mismatch, too big for the portal. Fix it, replace it, or re-scan, then re-check. Rename, reorder, rotate, clean up, compress, add cover/checklist pages, and download merged PDF, ZIP, or separate files — all on your device.",
       "Har document par Ready ya Fix this wajah ke saath ata hai: blur, andhera, kata hua, ulta, expire, duplicate, naam ka farq, portal ke liye zyada bara. Theek karein, badlein ya dobara scan karein, phir re-check karein. Rename, tartib, rotate, clean-up, compress, cover/checklist page, aur merged PDF/ZIP/separate download — sab aap ke device par.",
       "ہر دستاویز پر Ready یا Fix this وجہ کے ساتھ آتا ہے۔ درست کریں، بدلیں یا دوبارہ اسکین کریں۔ سب کچھ آپ کے آلے پر ہوتا ہے۔",
       "كل مستند يعرض Ready أو Fix this مع السبب. صحّحه أو استبدله أو أعد مسحه. كل شيء يتم على جهازك."],
    ],
  },
  {
    title: ["6. Contact PhD supervisors", "6. PhD supervisors se rabta karein", "6. پی ایچ ڈی سپروائزرز سے رابطہ کریں", "6. تواصل مع مشرفي الدكتوراه"],
    body: [
      ["Use only official university profile pages. Email only where the official profile publicly lists it — never guess an address and never pay anyone for a supervisor. Personalise every email with your topic, attach CV, research idea and transcripts, and do not spam many professors with the same text. No reply does not mean rejection forever; admission and funding are always the university's decision.",
       "Sirf official university profile pages istemal karein. Email sirf wahan karein jahan official profile par publicly likha ho — address guess kabhi na karein aur supervisor ke liye kisi ko paisay kabhi na dein. Har email apne topic ke saath personalise karein, CV, research idea aur transcripts lagayein, aur ek hi text bohat se professors ko na bhejein. Jawab na ana hamesha ki rejection nahi; admission aur funding hamesha university ka faisla hai.",
       "صرف سرکاری یونیورسٹی پروفائل استعمال کریں۔ ای میل صرف وہیں کریں جہاں سرکاری طور پر درج ہو۔ ہر ای میل ذاتی بنائیں، سی وی اور تحقیقی خیال منسلک کریں۔",
       "استخدم صفحات الجامعة الرسمية فقط. راسل فقط حيث يُنشر البريد رسمياً. خصّص كل رسالة وأرفق السيرة وفكرة البحث."],
    ],
  },
  {
    title: ["7. Scam warnings — read before paying anyone", "7. Scam warnings — kisi ko paisay dene se pehle parhein", "7. اسکیم انتباہ — کسی کو ادائیگی سے پہلے پڑھیں", "7. تحذيرات الاحتيال — اقرأ قبل الدفع لأي شخص"],
    body: [
      ["Never pay for a guaranteed visa, admission, job, scholarship, or supervisor. For Pakistan foreign jobs verify the BEOE licence and Permission Number; for other countries verify your own official labour/emigration authority. Never share passport/ID copies, bank details, passwords, or OTP codes with an agent. If a deal sounds too easy, check it in the Scam Checker first.",
       "Guaranteed visa, admission, job, scholarship ya supervisor ke paisay kabhi na dein. Pakistan foreign jobs ke liye BEOE licence aur Permission Number verify karein; doosray mulkon ke liye apni official labour/emigration authority verify karein. Passport/ID copies, bank details, passwords ya OTP codes agent ko kabhi na dein. Deal zyada asaan lage to pehle Scam Checker mein check karein.",
       "گارنٹی شدہ ویزا، داخلے، نوکری یا اسکالرشپ کے پیسے کبھی نہ دیں۔ پاسپورٹ/شناختی کاپیاں، بینک تفصیلات، پاس ورڈ یا او ٹی پی کبھی نہ دیں۔",
       "لا تدفع أبداً مقابل تأشيرة أو قبول أو وظيفة أو منحة مضمونة. لا تشارك نسخ الجواز/الهوية أو بيانات البنك أو كلمات المرور أو رموز التحقق."],
    ],
  },
];

export function guideText(lang: Lang): string {
  const lines: string[] = [
    `# ${pick(lang, ["Easy Guide — Apply Yourself, No Agent in the Middle", "Easy Guide — Khud Apply Karein, Agent Beech Mein Nahi", "Easy Guide — Apply Yourself, No Agent in the Middle", "Easy Guide — Apply Yourself, No Agent in the Middle"])}`,
    "",
  ];
  for (const s of GUIDE_SECTIONS) {
    lines.push(`## ${pick(lang, s.title)}`, "");
    for (const b of s.body) lines.push(pick(lang, b), "");
  }
  lines.push(
    `## ${pick(lang, ["Opportunities at a glance", "Opportunities ek nazar mein", "Opportunities at a glance", "Opportunities at a glance"])}`,
    "",
    `Study: ${STUDY.length} verified routes (${STUDY.filter((s) => studySector(s) === "government").length} government/public, ${STUDY.filter((s) => studySector(s) === "private").length} private).`,
    `Jobs: ${JOB_CHANNELS.length} verified routes (${JOB_CHANNELS.filter((j) => jobSector(j) === "government").length} government/official, ${JOB_CHANNELS.filter((j) => jobSector(j) === "private").length} private employer).`,
    `Visit: ${GUIDES.length} country guides (${GUIDES.filter((g) => g.schengen).length} Schengen, ${GUIDES.filter((g) => !g.schengen).length} other countries). Example Thailand official apply: https://www.thaievisa.go.th/visa/tourist-visa (thaievisa.go.th), Thailand guide last checked ${GUIDES.find((g) => g.destination === "Thailand")?.lastChecked ?? "16 Dec 2026"}.`,
    "Hajj & Umrah: 4 official options (Hajj government long/short, Umrah operator route, Umrah Nusuk route). Example Umrah official apply: https://www.nusuk.sa/en/umrah-visa/ (nusuk.sa), official visa US$101 + insurance, last checked 17 Dec 2026. Hajj 2027 CHANGED — OPEN: reopened 21 Dec 2026 10:00am PKT for a few refund-vacated seats, first-come first-served; seat count/closing date not announced (MoRA, checked 21 Dec 2026); official app/portal only.",
    "",
    pick(lang, [
      "Apply and pay only on the official website shown on each opportunity. No visa, admission, job, scholarship, or quota is ever guaranteed.",
      "Apply aur payment sirf har opportunity par dikhai gayi official website par karein. Visa, admission, job, scholarship ya quota ki guarantee kabhi nahi hoti.",
      "Apply and pay only on the official website shown on each opportunity. No visa, admission, job, scholarship, or quota is ever guaranteed.",
      "Apply and pay only on the official website shown on each opportunity. No visa, admission, job, scholarship, or quota is ever guaranteed.",
    ]),
  );
  return lines.join("\n");
}

export function UserGuide({ L, lang }: { L: LFn; lang: Lang }) {
  const P = (q: Quad) => pick(lang, q);
  const [msg, setMsg] = useState("");
  const downloadTxt = () => {
    downloadBlob(new Blob([guideText(lang)], { type: "text/plain;charset=utf-8" }), "easy-guide.txt");
    setMsg(L("Guide downloaded as easy-guide.txt — open it on your phone anytime.", "Guide easy-guide.txt download ho gayi — phone par kabhi bhi kholein."));
  };
  const downloadPdf = async () => {
    try {
      const bytes = await textDocumentPdf("Easy Guide - Apply Yourself", guideText(lang === "en" || lang === "ur-roman" ? lang : "en"));
      downloadBlob(new Blob([bytes as BlobPart], { type: "application/pdf" }), "easy-guide.pdf");
      setMsg(lang !== "en" && lang !== "ur-roman"
        ? L("Guide PDF downloaded (English text — PDF fonts cannot draw every script; use the .txt for your language).", "Guide PDF download ho gayi.")
        : L("Guide downloaded as easy-guide.pdf.", "Guide easy-guide.pdf download ho gayi."));
    } catch {
      setMsg(L("PDF could not be made on this device — download the .txt guide instead.", "Is device par PDF nahi bani — .txt guide download karein."));
    }
  };
  return (
    <div className="mt-5 space-y-5">
      <section className="rounded-3xl bg-[#1d4ed8] p-5 text-white shadow-lg sm:p-6">
        <h2 className="flex items-center gap-2 text-2xl font-extrabold">
          <BookOpen className="shrink-0 text-[#d9b45c]" aria-hidden />
          {P(["Easy Guide", "Easy Guide", "آسان گائیڈ", "الدليل السهل"])}
        </h2>
        <p className="mt-2 leading-relaxed text-white/90">
          {P([
            "Apply yourself. No agent in the middle. This guide explains the 6 steps, scanning, opportunities, official links, perfect files, PhD supervisors, and scam warnings in easy words.",
            "Khud apply karein. Agent beech mein nahi. Ye guide 6 steps, scan, opportunities, official links, perfect file, PhD supervisors aur scam warnings asaan alfaz mein samjhati hai.",
            "خود اپلائی کریں۔ ایجنٹ درمیان میں نہیں۔ یہ گائیڈ چھ قدم، اسکین، مواقع، سرکاری لنکس، بہترین فائل، سپروائزرز اور اسکیم انتباہ آسان الفاظ میں سمجھاتی ہے۔",
            "قدّم بنفسك. لا وكيل في المنتصف. يشرح هذا الدليل الخطوات الست والمسح والفرص والروابط الرسمية والملف المثالي والمشرفين وتحذيرات الاحتيال بكلمات سهلة.",
          ])}
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" onClick={downloadTxt} className="flex min-h-11 items-center gap-2 rounded-2xl bg-[#d9b45c] px-5 py-3 font-extrabold text-[#1d4ed8]">
            <Download size={17} aria-hidden /> {L("Download guide (.txt)", "Guide download karein (.txt)")}
          </button>
          <button type="button" onClick={downloadPdf} className="flex min-h-11 items-center gap-2 rounded-2xl border border-white/40 px-5 py-3 font-extrabold text-white">
            <Download size={17} aria-hidden /> {L("Download guide (PDF)", "Guide download karein (PDF)")}
          </button>
        </div>
        {msg && <p role="status" className="mt-3 font-bold">{msg}</p>}
      </section>
      {GUIDE_SECTIONS.map((s) => (
        <section key={s.title[0]} className={card}>
          <h3 className="text-xl font-extrabold">{P(s.title)}</h3>
          {s.body.map((b, i) => <p key={i} className="mt-2 leading-relaxed">{P(b)}</p>)}
        </section>
      ))}
      <OpportunitiesSummary L={L} lang={lang} />
    </div>
  );
}
