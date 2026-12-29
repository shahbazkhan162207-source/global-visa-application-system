import { useMemo, useState } from "react";
import { BedDouble, CheckCircle2, Download, ExternalLink, ListChecks, MoonStar, Search, ShieldAlert, Users } from "lucide-react";
import { pick, type Lang, type Quad } from "./i18n";
import { DeadlineFeeBox, HAJJ_UMRAH_INFO_FACTS, HOTEL_BOOKING_FACTS } from "./deadline-fee";
import { StructuredText } from "./structured-text";

/* Hajj/Umrah professional help (owner orders 22 Dec 2026): hotels with
   names, distance and charges; a simple personal plan; and a
   before-you-pay operator check. Guidance only — no booking, no
   payment, no operator ranking/endorsement, no guarantee.
   Hotel nightly prices are dated listing snapshots (HotelsCombined /
   medina.city, Nov–Dec 2026) and change daily with season/Ramadan.
   Package hotel names/prices are operator-listed examples from
   Pakistan Umrah listings checked 22 Dec 2026 — always confirm the
   exact hotel, distance, sharing and total in writing before paying. */

const card = "rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-sm sm:p-6";
const domainOf = (url: string) => url.replace(/^https?:\/\//, "").replace(/\/$/, "");

interface Hotel {
  name: string; city: "Makkah" | "Madinah"; tier: "premium" | "near" | "budget";
  distance: string; charge: string; note: string; source: string; url: string; checked: string;
}

const HOTELS: Hotel[] = [
  // Makkah — Clock Towers / Haram front (premium)
  { name: "Makkah Clock Royal Tower — A Fairmont Hotel", city: "Makkah", tier: "premium", distance: "Clock Towers, steps from Masjid al-Haram", charge: "≈ US$303 / room / night (listing snapshot)", note: "76-floor clock tower; Kaaba/Haram-view rooms cost more. Ramadan/Hajj prices are far higher.", source: "HotelsCombined Makkah listings", url: "https://www.hotelscombined.com/Place/Makkah_Province.htm", checked: "17 Dec 2026" },
  { name: "Swissôtel Makkah", city: "Makkah", tier: "premium", distance: "Clock Towers, direct Haram access", charge: "≈ US$274 / room / night (listing snapshot)", note: "One elevator from room to Haram/mall entrance; Ajyad Street side.", source: "HotelsCombined Makkah listings", url: "https://www.hotelscombined.com/Place/Makkah_Province.htm", checked: "17 Dec 2026" },
  { name: "Mövenpick Hotel & Residences Hajar Tower Makkah", city: "Makkah", tier: "premium", distance: "Clock Towers, facing King Abdul Aziz Gate", charge: "≈ US$252 / room / night (listing snapshot)", note: "Directly on the Haram court. Confirm tower, floor and view in writing.", source: "HotelsCombined Makkah listings", url: "https://www.hotelscombined.com/Place/Makkah_Province.htm", checked: "17 Dec 2026" },
  { name: "Swissôtel Al Maqam Makkah", city: "Makkah", tier: "premium", distance: "Clock Towers complex", charge: "≈ US$250 / room / night (listing snapshot)", note: "Renewed 2025; private entrances from Um Al Qura Tunnel / Ibrahim Al Khalil Street.", source: "HotelsCombined Makkah listings", url: "https://www.hotelscombined.com/Place/Makkah_Province.htm", checked: "17 Dec 2026" },
  { name: "InterContinental Dar Al Tawhid Makkah", city: "Makkah", tier: "premium", distance: "In front of Masjid al-Haram", charge: "≈ US$374 / room / night (listing snapshot)", note: "Among the closest luxury hotels; price rises sharply in Ramadan/Hajj.", source: "HotelsCombined Mecca design hotels", url: "https://www.hotelscombined.com/Place/Mecca-Design-Hotels.Hde.7523.ksp", checked: "19 Nov 2026" },
  { name: "Makkah Hotel", city: "Makkah", tier: "near", distance: "Haram square, in front of King Fahd Gate", charge: "≈ US$216 / room / night (listing snapshot)", note: "614 rooms on Ibrahim Al Khalil Street. Note: some budget packages also use the name “Makkah Hotel” for a different property — always confirm the exact address.", source: "HotelsCombined Mecca design hotels", url: "https://www.hotelscombined.com/Place/Mecca-Design-Hotels.Hde.7523.ksp", checked: "19 Nov 2026" },
  // Makkah — package hotels (operator-listed examples)
  { name: "Emar Andalusia (package example)", city: "Makkah", tier: "near", distance: "≈ 300 m from Haram (operator-listed)", charge: "In 21-day package from Islamabad: quad PKR 329,079 / person (with Markazia Madinah)", note: "Operator-listed example only, not an endorsement. Confirm hotel name + distance in writing.", source: "Al Ehram Travels 21-day packages", url: "https://alehramtravels.com/umrah-packages/21-days-umrah-packages-from-islamabad/", checked: "22 Dec 2026" },
  { name: "Fajar Al Badih 5 (package example)", city: "Makkah", tier: "near", distance: "≈ 550 m from Haram (operator-listed)", charge: "In 22-day VIP package: quad PKR 342,600 / person (with Marjan Markazia Madinah)", note: "Operator-listed example (prices as listed 1 Nov 2026). Confirm before paying.", source: "Al AFAQ Umrah from Islamabad", url: "https://alafaqtravels.com/news/umrah-package-from-islamabad", checked: "22 Dec 2026" },
  { name: "Diwan Al Bait (package example)", city: "Makkah", tier: "near", distance: "≈ 500–600 m from Haram (operator-listed)", charge: "In 21-day Platinum package: sharing PKR 318,500 / person", note: "Operator-listed example only. Walking route/hill matters — ask for minutes, not only metres.", source: "TripplannerPK 21-day packages", url: "https://tripplannerpk.com/blog/21-days-umrah-package-prices-pakistan-2026", checked: "22 Dec 2026" },
  { name: "Saif Al Majd (package example)", city: "Makkah", tier: "near", distance: "≈ 650 m from Haram (operator-listed)", charge: "In 22-day Luxury package: sharing PKR 290,100 / person", note: "Operator-listed example (1 Nov 2026 prices). Confirm shuttle/walking route.", source: "Al AFAQ Umrah from Islamabad", url: "https://alafaqtravels.com/news/umrah-package-from-islamabad", checked: "22 Dec 2026" },
  { name: "Taj Fiddi Hotel (package example)", city: "Makkah", tier: "budget", distance: "≈ 700–800 m from Haram (operator-listed)", charge: "In 21-day Gold package: sharing PKR 283,500 / person", note: "Operator-listed example only.", source: "TripplannerPK 21-day packages", url: "https://tripplannerpk.com/blog/21-days-umrah-package-prices-pakistan-2026", checked: "22 Dec 2026" },
  { name: "Qila Ajyad (package example)", city: "Makkah", tier: "budget", distance: "≈ 1,000 m + complimentary shuttle (operator-listed)", charge: "In 21-day package: sharing PKR 242,329 / person", note: "Shuttle timings decide real ease — get them in writing.", source: "Al Ehram Travels 21-day packages", url: "https://alehramtravels.com/umrah-packages/21-days-umrah-packages-from-islamabad/", checked: "22 Dec 2026" },
  { name: "Jada Khalil (package example)", city: "Makkah", tier: "budget", distance: "≈ 1,200 m from Haram (operator-listed)", charge: "In 21-day Comfort package: sharing PKR 247,841 / person", note: "Operator-listed example only.", source: "Al Ehram Travels 21-day packages", url: "https://alehramtravels.com/umrah-packages/21-days-umrah-packages-from-islamabad/", checked: "22 Dec 2026" },
  { name: "Ajwa Ziafa / Azizia shuttle hotels (package example)", city: "Makkah", tier: "budget", distance: "Azizia area — shuttle service (operator-listed)", charge: "In 21-day Shuttle Saver package: sharing PKR 238,328 / person", note: "Cheapest style; you depend on shuttle timings for every prayer. Not ideal for elderly without help.", source: "Al Ehram Travels 21-day packages", url: "https://alehramtravels.com/umrah-packages/21-days-umrah-packages-from-islamabad/", checked: "22 Dec 2026" },
  // Madinah — Markaziyah (premium/near)
  { name: "Anwar Al Madinah Mövenpick", city: "Madinah", tier: "premium", distance: "≈ 150 m walk to courtyard gates 326–327 (north-west)", charge: "From SAR 707 / night (Nov 2026 check) · ≈ US$228 listing snapshot 17 Dec 2026", note: "1,335 rooms, directly adjacent to Masjid an-Nabawi; near women's prayer entrance side.", source: "medina.city + HotelsCombined", url: "https://medina.city/hotels?stars=5&max=800", checked: "22 Dec 2026" },
  { name: "Pullman Zamzam Madina", city: "Madinah", tier: "premium", distance: "≈ 180 m walk to courtyard gate 366 (south side)", charge: "From SAR 507 / night (Nov 2026 check) · ≈ US$167 listing snapshot 17 Dec 2026", note: "834 rooms in two towers. Women's entrance (gates 28–30) is ≈ 550 m — plan the walk.", source: "medina.city + HotelsCombined", url: "https://medina.city/hotels?stars=5&max=800", checked: "22 Dec 2026" },
  { name: "Sofitel Shahd Al Madinah", city: "Madinah", tier: "premium", distance: "≈ 240 m, Central Area (Markaziyah)", charge: "≈ SAR 860 / night (≈ US$230, Sep 2026 listing)", note: "5-star central hotel; Ramadan prices far higher.", source: "EasyNusuk Madinah hotels guide", url: "https://easynusuk.com/articles/madinah-hotels-nabawi/", checked: "22 Dec 2026" },
  { name: "Dallah Taibah Hotel", city: "Madinah", tier: "near", distance: "North Central Area, steps from Masjid an-Nabawi", charge: "≈ US$137 / room / night (listing snapshot)", note: "Confirm exact gate distance for your room/tower before booking.", source: "HotelsCombined Prophet's Mosque hotels", url: "https://www.hotelscombined.com/Place/Al_Masjid_Al_Nabawi.htm", checked: "26 Nov 2026" },
  { name: "Taiba Front Hotel", city: "Madinah", tier: "near", distance: "Musab Bin Omair St, minutes from Masjid an-Nabawi", charge: "≈ US$141 / room / night (listing snapshot)", note: "Confirm walking minutes to the gate you will actually use.", source: "HotelsCombined Al Madinah listings", url: "https://www.hotelscombined.com/Place/Al_Madinah_Province.htm", checked: "13 Dec 2026" },
  // Madinah — package hotels
  { name: "Marjan International Markazia (package example)", city: "Madinah", tier: "near", distance: "≈ 150 m, Markazia (operator-listed)", charge: "In 22-day Star/VIP packages: quad from PKR 311,000 / person", note: "Operator-listed example (1 Nov 2026 prices). Confirm exact hotel in writing — “Markazia/similar” is not a hotel name.", source: "Al AFAQ Umrah from Islamabad", url: "https://alafaqtravels.com/news/umrah-package-from-islamabad", checked: "22 Dec 2026" },
  { name: "Burj Mukhtara (package example)", city: "Madinah", tier: "near", distance: "≈ 300–400 m (operator-listed)", charge: "In 21-day Platinum package: sharing PKR 318,500 / person", note: "Operator-listed example only.", source: "TripplannerPK 21-day packages", url: "https://tripplannerpk.com/blog/21-days-umrah-package-prices-pakistan-2026", checked: "22 Dec 2026" },
  { name: "Argwan Madina (package example)", city: "Madinah", tier: "near", distance: "≈ 350 m (operator-listed)", charge: "In 22-day Deluxe package: sharing PKR 282,900 / person", note: "Operator-listed example (1 Nov 2026 prices).", source: "Al AFAQ Umrah from Islamabad", url: "https://alafaqtravels.com/news/umrah-package-from-islamabad", checked: "22 Dec 2026" },
  { name: "Qamar Taiba (package example)", city: "Madinah", tier: "budget", distance: "≈ 500 m (operator-listed)", charge: "In 22-day Luxury package: sharing PKR 290,100 / person", note: "Operator-listed example only.", source: "Al AFAQ Umrah from Islamabad", url: "https://alafaqtravels.com/news/umrah-package-from-islamabad", checked: "22 Dec 2026" },
  { name: "Essa Karim Hotel (package example)", city: "Madinah", tier: "budget", distance: "≈ 600 m (operator-listed)", charge: "In 21-day Gold package: sharing PKR 283,500 / person", note: "Operator-listed example only.", source: "TripplannerPK 21-day packages", url: "https://tripplannerpk.com/blog/21-days-umrah-package-prices-pakistan-2026", checked: "22 Dec 2026" },
  { name: "Rou Al Salam (package example)", city: "Madinah", tier: "budget", distance: "≈ 800–850 m (operator-listed)", charge: "In 21-day package: sharing PKR 242,329 / person", note: "Operator-listed example only.", source: "Al Ehram Travels 21-day packages", url: "https://alehramtravels.com/umrah-packages/21-days-umrah-packages-from-islamabad/", checked: "22 Dec 2026" },
  { name: "Kinan Madina (package example)", city: "Madinah", tier: "budget", distance: "≈ 900 m (operator-listed)", charge: "In 21-day Shuttle Saver package: sharing PKR 238,328 / person", note: "Operator-listed example only.", source: "Al Ehram Travels 21-day packages", url: "https://alehramtravels.com/umrah-packages/21-days-umrah-packages-from-islamabad/", checked: "22 Dec 2026" },
];

export function HotelDirectory({ lang }: { lang: Lang }) {
  const t = (q: Quad) => pick(lang, q);
  const [city, setCity] = useState<"all" | "Makkah" | "Madinah">("all");
  const [tier, setTier] = useState<"all" | Hotel["tier"]>("all");
  const [query, setQuery] = useState("");
  const list = useMemo(() => HOTELS.filter((h) =>
    (city === "all" || h.city === city) &&
    (tier === "all" || h.tier === tier) &&
    (!query.trim() || `${h.name} ${h.city}`.toLowerCase().includes(query.trim().toLowerCase()))),
  [city, tier, query]);
  const chip = (active: boolean) =>
    `min-h-[48px] rounded-full border-2 px-4 py-2 text-base font-extrabold ${active ? "border-[#0b3d2e] bg-[#0b3d2e] text-white" : "border-[var(--border)] bg-[var(--surface)]"}`;
  return (
    <section id="hajj-hotels-directory" className={`${card} scroll-mt-[132px] lg:scroll-mt-[76px]`}>
      <h3 className="flex items-center gap-2 text-xl font-extrabold">
        <BedDouble className="text-[var(--teal)]" aria-hidden />
        {t(["Hotels — names, distance & charges", "Hotels — naam, doori aur charges", "ہوٹل — نام، فاصلہ اور چارجز", "الفنادق — الأسماء والمسافة والأسعار"])}
      </h3>
      <StructuredText force className="mt-2 text-base leading-relaxed" text={t(["Real hotel names in Makkah and Madinah with Haram distance and charges. Nightly prices are dated listing snapshots and change every day — Ramadan and Hajj are far more expensive. Package prices are operator-listed examples per person (flight + hotels + transport style packages), not our booking and not an endorsement. We never book or take payment: confirm the exact hotel name, distance in walking minutes, room sharing and total in writing, then book/pay yourself through the official route.",
            "Makkah aur Madinah ke asal hotel naam, Haram se doori aur charges. Raat ki prices dated listing snapshots hain aur roz badalti hain — Ramadan aur Hajj mein bohat zyada hoti hain. Package prices operator-listed examples hain per person (flight + hotels + transport style), hamari booking nahi aur endorsement bhi nahi. Hum kabhi booking/payment nahi karte: exact hotel naam, paidal minutes mein doori, room sharing aur total likh kar confirm karein, phir official route se khud book/pay karein.",
            "مکہ اور مدینہ کے اصل ہوٹل نام، حرم سے فاصلہ اور چارجز۔ رات کی قیمتیں تاریخ شدہ لسٹنگ اسنیپ شاٹس ہیں اور روز بدلتی ہیں — رمضان اور حج میں بہت زیادہ ہوتی ہیں۔ پیکج قیمتیں آپریٹر درج مثالیں ہیں فی شخص (پرواز + ہوٹل + ٹرانسپورٹ طرز)، ہماری بکنگ نہیں اور تائید بھی نہیں۔ ہم کبھی بکنگ/ادائیگی نہیں کرتے: درست ہوٹل نام، پیدل منٹوں میں فاصلہ، کمرہ شیئرنگ اور کل لکھ کر تصدیق کریں، پھر سرکاری راستے سے خود بک/ادا کریں۔",
            "أسماء فنادق حقيقية في مكة والمدينة مع المسافة عن الحرم والأسعار. أسعار الليلة لقطات مؤرخة وتتغير يومياً — رمضان والحج أغلى بكثير. أسعار الباقات أمثلة مشغّلين للشخص (طيران + فنادق + نقل)، ليست حجزنا ولا تأييداً. لا نحجز ولا نأخذ دفعاً أبداً: أكّد اسم الفندق الدقيق والمسافة بدقائق المشي ومشاركة الغرفة والمجموع كتابة، ثم احجز وادفع بنفسك عبر المسار الرسمي."])} />
      <div className="mt-3 rounded-2xl bg-[#0b3d2e]/5 p-4 text-base leading-relaxed">
        <p className="font-extrabold">{t(["Room sharing — simple words", "Room sharing — asaan alfaaz", "کمرہ شیئرنگ — آسان الفاظ", "مشاركة الغرفة — كلمات سهلة"])}</p>
        <ul className="mt-1 list-disc space-y-1 pl-5">
          <li>{t(["Sharing = 5–6 people in one room (cheapest per person). Quad = 4, Triple = 3, Double = 2, Single = alone (most expensive).",
                    "Sharing = ek room mein 5–6 banday (per person sab se sasta). Quad = 4, Triple = 3, Double = 2, Single = akelay (sab se mehenga).",
                    "شیئرنگ = ایک کمرے میں 5–6 افراد (فی شخص سب سے سستا)۔ کواڈ = 4، ٹرپل = 3، ڈبل = 2، سنگل = اکیلے (سب سے مہنگا)۔",
                    "المشاركة = 5–6 أشخاص في غرفة (الأرخص للشخص). الرباعية = 4، الثلاثية = 3، المزدوجة = 2، المفردة = وحدك (الأغلى)."])}</li>
          <li>{t(["Per-bed share vs whole room: always ask whether the price is per person or per room, and whether children get their own bed.",
                    "Per-bed share vs poora room: hamesha poochhein price per person hai ya per room, aur bachon ko apna bed milega ya nahi.",
                    "فی بستر شیئر بمقابلہ پورا کمرہ: ہمیشہ پوچھیں قیمت فی شخص ہے یا فی کمرہ، اور بچوں کو اپنا بستر ملے گا یا نہیں۔",
                    "حصة السرير مقابل الغرفة كاملة: اسأل دائماً هل السعر للشخص أم للغرفة، وهل للأطفال سرير خاص."])}</li>
          <li>{t(["Distance truth: metres can hide hills, tunnels and crowds. Ask walking minutes to the exact Haram gate, and shuttle timings if the hotel is far.",
                    "Doori ki sachhai: metres pahari, tunnel aur bheed chhupa sakte hain. Exact Haram gate tak paidal minutes poochhein, aur hotel door ho to shuttle timings bhi.",
                    "فاصلے کی سچائی: میٹر پہاڑی، سرنگ اور بھیڑ چھپا سکتے ہیں۔ درست حرم گیٹ تک پیدل منٹ پوچھیں، اور ہوٹل دور ہو تو شٹل اوقات بھی۔",
                    "حقيقة المسافة: الأمتار قد تخفي تلالاً وأنفاقاً وزحاماً. اسأل دقائق المشي إلى باب الحرم الدقيق، ومواعيد الحافلة إن كان الفندق بعيداً."])}</li>
        </ul>
      </div>
      <label className="mt-4 block">
        <span className="mb-1.5 flex items-center gap-2 text-base font-extrabold"><Search size={20} aria-hidden />
          {t(["Search hotel name", "Hotel ka naam search karein", "ہوٹل کا نام تلاش کریں", "ابحث عن اسم فندق"])}</span>
        <input value={query} onChange={(e) => setQuery(e.target.value)} type="search"
          aria-label={t(["Search hotel name", "Hotel ka naam search karein", "ہوٹل کا نام تلاش کریں", "ابحث عن اسم فندق"])}
          placeholder={t(["e.g. Fairmont, Zamzam, Kinan…", "masalan Fairmont, Zamzam, Kinan…", "مثلاً Fairmont، Zamzam، Kinan…", "مثل Fairmont وZamzam وKinan…"])}
          className="min-h-[56px] w-full rounded-2xl border-2 border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-base font-semibold" />
      </label>
      <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label={t(["City", "Sheher", "شہر", "المدينة"])}>
        {(["all", "Makkah", "Madinah"] as const).map((c) => (
          <button key={c} type="button" aria-pressed={city === c} onClick={() => setCity(c)} className={chip(city === c)}>
            {c === "all" ? t(["Both cities", "Dono sheher", "دونوں شہر", "المدينتان"]) : c}
          </button>
        ))}
      </div>
      <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label={t(["Hotel level", "Hotel level", "ہوٹل لیول", "مستوى الفندق"])}>
        {([["all", ["All levels", "Saaray levels", "تمام لیول", "كل المستويات"]],
           ["premium", ["Premium / Haram front", "Premium / Haram front", "پریمیم / حرم سامنے", "فاخر / أمام الحرم"]],
           ["near", ["Near / walking", "Qareeb / paidal", "قریب / پیدل", "قريب / مشي"]],
           ["budget", ["Budget / shuttle", "Budget / shuttle", "بجٹ / شٹل", "اقتصادي / حافلة"]]] as [typeof tier, Quad][]).map(([id, label]) => (
          <button key={id} type="button" aria-pressed={tier === id} onClick={() => setTier(id)} className={chip(tier === id)}>{t(label)}</button>
        ))}
      </div>
      <p className="mt-3 text-base font-bold" aria-live="polite">
        {list.length} {t(["hotels shown", "hotels dikhaye gaye", "ہوٹل دکھائے گئے", "فنادق معروضة"])}
      </p>
      {list.length === 0 && (
        <p className="mt-2 rounded-2xl bg-[var(--surface2)] p-4 text-base leading-relaxed">
          {t(["No hotel matches that search. Clear the search or choose Both cities / All levels.",
              "Us search se koi hotel match nahi hua. Search saaf karein ya Dono sheher / Saaray levels choose karein.",
              "اس تلاش سے کوئی ہوٹل میچ نہیں ہوا۔ تلاش صاف کریں یا دونوں شہر / تمام لیول منتخب کریں۔",
              "لا فندق يطابق هذا البحث. امسح البحث أو اختر المدينتين / كل المستويات."])}
        </p>
      )}
      <div className="mt-3 grid gap-3 lg:grid-cols-2">
        {list.map((h) => (
          <article key={h.name} className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-sm">
            <p className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-[#0b3d2e] px-3 py-1 text-sm font-extrabold text-white">{h.city}</span>
              <span className="rounded-full bg-[#a67c1f]/15 px-3 py-1 text-sm font-extrabold">
                {h.tier === "premium" ? t(["Premium", "Premium", "پریمیم", "فاخر"]) : h.tier === "near" ? t(["Near / walking", "Qareeb / paidal", "قریب / پیدل", "قريب / مشي"]) : t(["Budget", "Budget", "بجٹ", "اقتصادي"])}
              </span>
            </p>
            <h4 className="mt-2 text-lg font-extrabold leading-snug">{h.name}</h4>
            <p className="mt-1.5 text-base leading-relaxed"><strong>{t(["Distance", "Doori", "فاصلہ", "المسافة"])}:</strong> {h.distance}</p>
            <p className="mt-1 text-base leading-relaxed"><strong>{t(["Charges", "Charges", "چارجز", "الأسعار"])}:</strong> {h.charge}</p>
            <StructuredText text={h.note} className="mt-1 text-base text-[var(--dim)]" />
            <DeadlineFeeBox facts={HOTEL_BOOKING_FACTS} lang={lang} compact className="mt-2" />
            <p className="mt-2 text-sm leading-relaxed text-[var(--dim)]">
              {t(["Source", "Source", "ماخذ", "المصدر"])}:{" "}
              <a href={h.url} target="_blank" rel="noreferrer" className="font-bold underline decoration-[#a67c1f] decoration-2 underline-offset-2">
                {h.source} · <span dir="ltr">{domainOf(h.url)}</span>
              </a>{" "}
              · {t(["Checked", "Checked", "تصدیق", "تحقق"])} {h.checked}.{" "}
              {t(["Estimate/listing price — confirm live price before paying.", "Estimate/listing price — pay karne se pehle live price confirm karein.", "تخمینہ/لسٹنگ قیمت — ادائیگی سے پہلے لائیو قیمت تصدیق کریں۔", "سعر تقديري/إدراج — أكّد السعر الحي قبل الدفع."])}
            </p>
          </article>
        ))}
      </div>
      <div className="mt-4 rounded-2xl bg-[#a67c1f]/10 p-4 text-base leading-relaxed">
        <p className="font-extrabold">{t(["Example package charges (operator-listed, per person)", "Example package charges (operator-listed, per person)", "مثال پیکج چارجز (آپریٹر درج، فی شخص)", "أمثلة أسعار باقات (مشغّل، للشخص)"])}</p>
        <ul className="mt-1 list-disc space-y-1 pl-5">
          <li>21-day Umrah from Islamabad (13 nights Makkah + 8 Madinah style listings): sharing from PKR 238,328 (shuttle hotels) to quad PKR 329,079 (300 m Makkah / Markazia Madinah). Source: alehramtravels.com, checked 22 Dec 2026.</li>
          <li>22-day Umrah from Islamabad (13 + 8 nights, prices as listed 1 Nov 2026): Economy sharing PKR 257,900 · Deluxe PKR 282,900 · Luxury PKR 290,100 · VIP quad PKR 342,600. Source: alafaqtravels.com, checked 22 Dec 2026.</li>
          <li>21-day Umrah (12 + 8 nights): Silver sharing PKR 265,000 · Gold PKR 283,500 · Platinum PKR 318,500. Source: tripplannerpk.com, checked 22 Dec 2026.</li>
        </ul>
        <StructuredText force className="mt-2 font-semibold" text={t(["These are examples to understand the market — not a recommendation. Dates, flights, food, visa and transport inclusions differ; get the full split in writing and verify the operator/package in the official system before paying anyone.",
              "Yeh market samajhne ke examples hain — recommendation nahi. Dates, flights, khana, visa aur transport inclusions alag hotay hain; poora split likh kar lein aur kisi ko pay karne se pehle operator/package official system mein verify karein.",
              "یہ مارکیٹ سمجھنے کی مثالیں ہیں — سفارش نہیں۔ تاریخیں، پروازیں، کھانا، ویزا اور ٹرانسپورٹ شمولیت الگ ہوتی ہے؛ پورا تقسیم لکھ کر لیں اور کسی کو ادائیگی سے پہلے آپریٹر/پیکج سرکاری نظام میں تصدیق کریں۔",
              "هذه أمثلة لفهم السوق — ليست توصية. التواريخ والطيران والطعام والتأشيرة والنقل تختلف؛ خذ التفصيل كاملاً كتابة وتحقق من المشغّل/الباقة في النظام الرسمي قبل الدفع لأي شخص."])} />
      </div>
    </section>
  );
}

export function MyHajjPlan({ lang }: { lang: Lang }) {
  const t = (q: Quad) => pick(lang, q);
  const [journey, setJourney] = useState<"hajj" | "umrah">("umrah");
  const [who, setWho] = useState<"alone" | "family" | "children" | "elderly">("alone");
  const [tier, setTier] = useState<"simple" | "standard" | "vip">("standard");
  const steps: string[] = [
    journey === "hajj"
      ? t(["Hajj: register only through the official Pak Hajj app / hajj.mora.gov.pk (Pakistan) or your residence country's official Hajj authority / Nusuk Hajj where it applies. Never pay for a guaranteed seat.",
           "Hajj: registration sirf official Pak Hajj app / hajj.mora.gov.pk (Pakistan) ya apne residence mulk ki official Hajj authority / Nusuk Hajj se karein jahan apply ho. Guaranteed seat ke paisay kabhi na dein.",
           "حج: رجسٹریشن صرف سرکاری Pak Hajj ایپ / hajj.mora.gov.pk (پاکستان) یا اپنے رہائشی ملک کی سرکاری حج اتھارٹی / نسک حج سے کریں جہاں لاگو ہو۔ گارنٹی شدہ سیٹ کے پیسے کبھی نہ دیں۔",
           "الحج: سجّل فقط عبر Pak Hajj / hajj.mora.gov.pk الرسمي (باكستان) أو سلطة الحج الرسمية في بلد إقامتك / نسك حج حيث ينطبق. لا تدفع مقابل مقعد مضمون أبداً."])
      : t(["Umrah: confirm your exact route on Nusuk / KSA Visa / MoRA before paying anyone. Pakistan routes may require a MoRA-attested operator; Umrah and Rawdah permits in Nusuk are free.",
           "Umrah: kisi ko pay karne se pehle apna exact route Nusuk / KSA Visa / MoRA par confirm karein. Pakistan route mein MoRA-attested operator lazmi ho sakta hai; Nusuk mein Umrah aur Rawdah permits free hain.",
           "عمرہ: کسی کو ادائیگی سے پہلے اپنا درست راستہ نسک / KSA Visa / وزارت پر تصدیق کریں۔ پاکستان راستے میں وزارت سے تصدیق شدہ آپریٹر لازم ہو سکتا ہے؛ نسک میں عمرہ اور روضہ پرمٹ مفت ہیں۔",
           "العمرة: أكّد مسارك الدقيق في نسك / KSA Visa / الوزارة قبل الدفع لأي شخص. قد يتطلب مسار باكستان مشغّلاً معتمداً؛ تصريحا العمرة والروضة في نسك مجانيان."]),
    who === "children"
      ? t(["Children: cost depends on age, bed and flight seat. Use the children age-wise table and expense calculator on this page before choosing a package.",
           "Bachay: kharcha umar, bed aur flight seat par depend karta hai. Package choose karne se pehle is page ki children age-wise table aur expense calculator use karein.",
           "بچے: خرچہ عمر، بستر اور پرواز سیٹ پر منحصر ہے۔ پیکج منتخب کرنے سے پہلے اس صفحے کی بچوں عمر جدول اور اخراجات کیلکولیٹر استعمال کریں۔",
           "الأطفال: التكلفة تعتمد على العمر والسرير ومقعد الطيران. استخدم جدول الأطفال حسب العمر وحاسبة المصاريف في هذه الصفحة قبل اختيار باقة."])
      : who === "elderly"
      ? t(["Elderly parents: choose walking-distance hotels (minutes, not metres), fewer people per room, and confirm wheelchair/transport help in writing. Shuttle-only hotels are hard for elderly pilgrims.",
           "Buzurg walidain: paidal doori walay hotels choose karein (minutes, metres nahi), room mein kam log, aur wheelchair/transport madad likh kar confirm karein. Sirf shuttle walay hotels buzurgon ke liye mushkil hotay hain.",
           "بزرگ والدین: پیدل فاصلے والے ہوٹل منتخب کریں (منٹ، میٹر نہیں)، کمرے میں کم افراد، اور وہیل چیئر/ٹرانسپورٹ مدد لکھ کر تصدیق کریں۔ صرف شٹل والے ہوٹل بزرگوں کے لیے مشکل ہوتے ہیں۔",
           "الوالدان المسنّان: اختر فنادق على مسافة مشي (دقائق لا أمتار)، وعدداً أقل في الغرفة، وأكّد مساعدة الكرسي/النقل كتابة. فنادق الحافلة فقط صعبة على المسنّين."])
      : who === "family"
      ? t(["Family: decide room sharing together (quad/triple/double) and whether children get their own bed. Get hotel names for both cities in writing.",
           "Family: room sharing mil kar tay karein (quad/triple/double) aur bachon ko apna bed milega ya nahi. Dono shehron ke hotel naam likh kar lein.",
           "خاندان: کمرہ شیئرنگ مل کر طے کریں (کواڈ/ٹرپل/ڈبل) اور بچوں کو اپنا بستر ملے گا یا نہیں۔ دونوں شہروں کے ہوٹل نام لکھ کر لیں۔",
           "العائلة: قرروا مشاركة الغرفة معاً (رباعية/ثلاثية/مزدوجة) وهل للأطفال سرير خاص. خذ أسماء فنادق المدينتين كتابة."])
      : t(["Alone: sharing rooms keep cost low; confirm who you will share with and the exact hotel before paying.",
           "Akelay: sharing rooms kharcha kam rakhte hain; pay karne se pehle confirm karein kis ke saath share hoga aur exact hotel konsa hai.",
           "اکیلے: شیئرنگ کمرے خرچہ کم رکھتے ہیں؛ ادائیگی سے پہلے تصدیق کریں کس کے ساتھ شیئر ہوگا اور درست ہوٹل کونسا ہے۔",
           "وحدك: غرف المشاركة تخفض التكلفة؛ أكّد مع من ستشارك والفندق الدقيق قبل الدفع."]),
    tier === "vip"
      ? t(["VIP money buys Haram-front hotel, fewer roommates and easier transport — not different rites and not a guaranteed permit/seat.",
           "VIP paisa Haram-front hotel, kam roommates aur asaan transport deta hai — alag manasik nahi aur guaranteed permit/seat bhi nahi.",
           "VIP پیسہ حرم سامنے ہوٹل، کم ساتھی اور آسان ٹرانسپورٹ دیتا ہے — الگ مناسک نہیں اور گارنٹی شدہ پرمٹ/سیٹ بھی نہیں۔",
           "مال VIP يشتري فندقاً أمام الحرم ورفقاء أقل ونقلاً أسهل — لا مناسك مختلفة ولا تصريح/مقعداً مضموناً."])
      : tier === "simple"
      ? t(["Simple stay: budget/shuttle hotels keep cost low. Check shuttle timings for Fajr and late prayers before booking.",
           "Simple stay: budget/shuttle hotels kharcha kam rakhte hain. Booking se pehle Fajr aur late namazon ke shuttle timings check karein.",
           "سادہ قیام: بجٹ/شٹل ہوٹل خرچہ کم رکھتے ہیں۔ بکنگ سے پہلے فجر اور دیر کی نمازوں کے شٹل اوقات چیک کریں۔",
           "إقامة بسيطة: فنادق اقتصادية/حافلة تخفض التكلفة. تحقق من مواعيد الحافلة للفجر والصلوات المتأخرة قبل الحجز."])
      : t(["Standard stay: walking hotels around 300–800 m balance cost and ease for most families. Compare walking minutes, not only metres.",
           "Standard stay: 300–800 m paidal hotels zyada tar families ke liye kharcha aur asani balance karte hain. Sirf metres nahi, paidal minutes compare karein.",
           "معیاری قیام: 300–800 میٹر پیدل ہوٹل زیادہ تر خاندانوں کے لیے خرچہ اور آسانی متوازن کرتے ہیں۔ صرف میٹر نہیں، پیدل منٹ موازنہ کریں۔",
           "إقامة معيارية: فنادق مشي 300–800 م توازن التكلفة والسهولة لمعظم العائلات. قارن دقائق المشي لا الأمتار فقط."]),
    t(["Before paying any operator, complete the operator check below. Keep every receipt; pay only through the official system.",
       "Kisi operator ko pay karne se pehle neeche operator check poora karein. Har receipt mehfooz rakhein; payment sirf official system se karein.",
       "کسی آپریٹر کو ادائیگی سے پہلے نیچے آپریٹر چیک پورا کریں۔ ہر رسید محفوظ رکھیں؛ ادائیگی صرف سرکاری نظام سے کریں۔",
       "قبل الدفع لأي مشغّل، أكمل فحص المشغّل أدناه. احتفظ بكل إيصال؛ ادفع عبر النظام الرسمي فقط."]),
  ];
  const download = () => {
    const text = [
      t(["My Hajj/Umrah plan", "Mera Hajj/Umrah plan", "میرا حج/عمرہ منصوبہ", "خطة الحج/العمرة الخاصة بي"]),
      `${journey} · ${who} · ${tier}`, "",
      ...steps.map((s, i) => `${i + 1}. ${s}`), "",
      "Official: hajj.mora.gov.pk · mora.gov.pk · nusuk.sa · ksavisa.sa · haj.gov.sa",
      t(["Guidance only. Book and pay yourself on official sites. No guarantee.",
         "Sirf guidance. Booking aur payment khud official sites par karein. Koi guarantee nahi.",
         "صرف رہنمائی۔ بکنگ اور ادائیگی خود سرکاری سائٹس پر کریں۔ کوئی ضمانت نہیں۔",
         "إرشاد فقط. احجز وادفع بنفسك في المواقع الرسمية. لا ضمان."]),
    ].join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" }));
    a.download = "my-hajj-umrah-plan.txt"; a.click();
    URL.revokeObjectURL(a.href);
  };
  const group = <T extends string>(label: Quad, value: T, set: (v: T) => void, opts: [T, Quad][]) => (
    <div className="mt-3">
      <p className="text-base font-extrabold">{t(label)}</p>
      <div className="mt-1.5 flex flex-wrap gap-2" role="group" aria-label={t(label)}>
        {opts.map(([id, l]) => (
          <button key={id} type="button" aria-pressed={value === id} onClick={() => set(id)}
            className={`min-h-[52px] rounded-2xl border-2 px-4 py-2.5 text-base font-extrabold ${value === id ? "border-[#0b3d2e] bg-[#0b3d2e] text-white" : "border-[var(--border)] bg-[var(--surface)]"}`}>
            {t(l)}
          </button>
        ))}
      </div>
    </div>
  );
  return (
    <section id="hajj-my-plan" className={`${card} scroll-mt-[132px] lg:scroll-mt-[76px]`}>
      <h3 className="flex items-center gap-2 text-xl font-extrabold">
        <MoonStar className="text-[var(--teal)]" aria-hidden />
        {t(["My Hajj / Umrah plan — 3 taps", "Mera Hajj / Umrah plan — 3 taps", "میرا حج / عمرہ منصوبہ — 3 ٹیپس", "خطة الحج / العمرة — 3 ضغطات"])}
      </h3>
      <p className="mt-1 text-base leading-relaxed text-[var(--dim)]">
        {t(["Tap your choices. Your personal next steps appear below — no form, nothing sent anywhere.",
            "Apni choices dabayein. Aap ke personal next steps neeche ayenge — koi form nahi, kuch kahin send nahi hota.",
            "اپنی پسند دبائیں۔ آپ کے ذاتی اگلے قدم نیچے آئیں گے — کوئی فارم نہیں، لاگ ان نہیں، کچھ کہیں بھیجا نہیں جاتا۔",
            "اضغط اختياراتك. خطواتك التالية الشخصية تظهر أدناه — لا نموذج ولا دخول ولا يُرسل شيء."])}
      </p>
      {group(["1. Hajj or Umrah?", "1. Hajj ya Umrah?", "1۔ حج یا عمرہ؟", "1. حج أم عمرة؟"], journey, setJourney,
        [["umrah", ["Umrah", "Umrah", "عمرہ", "عمرة"]], ["hajj", ["Hajj", "Hajj", "حج", "حج"]]])}
      {group(["2. Who is travelling?", "2. Kon safar kar raha hai?", "2۔ کون سفر کر رہا ہے؟", "2. من يسافر؟"], who, setWho,
        [["alone", ["Alone", "Akelay", "اکیلے", "وحدي"]],
         ["family", ["Family", "Family", "خاندان", "عائلة"]],
         ["children", ["Family + small children", "Family + chotay bachay", "خاندان + چھوٹے بچے", "عائلة + أطفال صغار"]],
         ["elderly", ["Elderly parents", "Buzurg walidain", "بزرگ والدین", "والدان مسنّان"]]])}
      {group(["3. Stay level?", "3. Stay level?", "3۔ قیام لیول؟", "3. مستوى الإقامة؟"], tier, setTier,
        [["simple", ["Simple / budget", "Simple / budget", "سادہ / بجٹ", "بسيط / اقتصادي"]],
         ["standard", ["Standard / walking", "Standard / paidal", "معیاری / پیدل", "معياري / مشي"]],
         ["vip", ["Comfortable / VIP", "Comfortable / VIP", "آرام دہ / VIP", "مريح / VIP"]]])}
      <ol className="mt-4 space-y-2.5" aria-live="polite">
        {steps.map((s, i) => (
          <li key={i} className="flex gap-3 text-base leading-relaxed">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#0b3d2e] text-sm font-extrabold text-white">{i + 1}</span>
            <span className="pt-0.5">{s}</span>
          </li>
        ))}
      </ol>
      <DeadlineFeeBox facts={HAJJ_UMRAH_INFO_FACTS} lang={lang} compact className="mt-4" />
      <div className="mt-4 grid gap-2 sm:grid-cols-2">
        {([["https://hajj.mora.gov.pk/login", ["Pak Hajj official registration", "Pak Hajj official registration", "پاک حج سرکاری رجسٹریشن", "تسجيل Pak Hajj الرسمي"]],
           ["https://www.nusuk.sa/en/umrah-visa/", ["Nusuk — Umrah visa & permits (free)", "Nusuk — Umrah visa aur permits (free)", "نسک — عمرہ ویزا اور پرمٹ (مفت)", "نسك — تأشيرة العمرة والتصاريح (مجاني)"]]] as [string, Quad][]).map(([href, label]) => (
          <a key={href} href={href} target="_blank" rel="noreferrer"
            aria-label={`${t(label)}: ${domainOf(href)}`}
            className="flex min-h-[56px] items-center justify-between gap-3 rounded-2xl bg-[#1d4ed8] px-4 py-3 font-extrabold text-white dark:bg-[#a67c1f] dark:text-[#0b1220]">
            <span>{t(label)}<span className="block text-sm font-bold opacity-80" dir="ltr">{domainOf(href)}</span></span>
            <ExternalLink size={20} className="shrink-0" aria-hidden />
          </a>
        ))}
      </div>
      <button type="button" onClick={download}
        className="mt-3 flex min-h-[52px] items-center gap-2 rounded-2xl border-2 border-[var(--border)] px-5 py-3 font-extrabold">
        <Download size={19} aria-hidden /> {t(["Download my plan (.txt)", "Mera plan download karein (.txt)", "میرا منصوبہ ڈاؤن لوڈ کریں (.txt)", "نزّل خطتي (.txt)"])}
      </button>
    </section>
  );
}

export function OperatorPayCheck({ lang }: { lang: Lang }) {
  const t = (q: Quad) => pick(lang, q);
  const items: Quad[] = [
    ["Operator is officially attested/verified (MoRA list / official system), not only a shop board or WhatsApp number.",
     "Operator officially attested/verified hai (MoRA list / official system), sirf dukaan board ya WhatsApp number nahi.",
     "آپریٹر سرکاری تصدیق شدہ ہے (وزارت فہرست / سرکاری نظام)، صرف دکان بورڈ یا واٹس ایپ نمبر نہیں۔",
     "المشغّل معتمد رسمياً (قائمة الوزارة / النظام الرسمي)، لا مجرد لوحة محل أو رقم واتساب."],
    ["Package appears inside Pak Hajj app / Nusuk / official system where required — I saw it myself.",
     "Package Pak Hajj app / Nusuk / official system ke andar nazar aata hai jahan lazmi hai — maine khud dekha.",
     "پیکج Pak Hajj ایپ / نسک / سرکاری نظام کے اندر نظر آتا ہے جہاں لازم ہے — میں نے خود دیکھا۔",
     "تظهر الباقة داخل Pak Hajj / نسك / النظام الرسمي حيث يلزم — رأيتها بنفسي."],
    ["Written split: visa, hotel (exact name + distance), transport, food, flight — each price separate.",
     "Likha hua split: visa, hotel (exact naam + doori), transport, khana, flight — har price alag.",
     "لکھا ہوا تقسیم: ویزا، ہوٹل (درست نام + فاصلہ)، ٹرانسپورٹ، کھانا، پرواز — ہر قیمت الگ۔",
     "تفصيل مكتوب: التأشيرة، الفندق (الاسم الدقيق + المسافة)، النقل، الطعام، الطيران — كل سعر منفصل."],
    ["Room sharing in writing: sharing/quad/triple/double, per person or per room, children bed yes/no.",
     "Room sharing likh kar: sharing/quad/triple/double, per person ya per room, bachon ka bed haan/nahi.",
     "کمرہ شیئرنگ لکھ کر: شیئرنگ/کواڈ/ٹرپل/ڈبل، فی شخص یا فی کمرہ، بچوں کا بستر ہاں/نہیں۔",
     "مشاركة الغرفة كتابة: مشاركة/رباعية/ثلاثية/مزدوجة، للشخص أم للغرفة، سرير الأطفال نعم/لا."],
    ["Payment only through the official system/bank channel with an official receipt — no personal account, no cash without receipt.",
     "Payment sirf official system/bank channel se official receipt ke saath — personal account nahi, baghair receipt cash nahi.",
     "ادائیگی صرف سرکاری نظام/بینک چینل سے سرکاری رسید کے ساتھ — ذاتی اکاؤنٹ نہیں، بغیر رسید نقد نہیں۔",
     "الدفع عبر النظام الرسمي/البنك فقط بإيصال رسمي — لا حساب شخصي ولا نقد بلا إيصال."],
    ["No guaranteed seat / visa / Rawdah slot promise, and no pressure like “pay in 10 minutes or seat gone”.",
     "Guaranteed seat / visa / Rawdah slot ka wada nahi, aur “10 minute mein pay karo warna seat gayi” jaisa pressure nahi.",
     "گارنٹی شدہ سیٹ / ویزا / روضہ سلاٹ کا وعدہ نہیں، اور ”10 منٹ میں ادا کرو ورنہ سیٹ گئی“ جیسا دباؤ نہیں۔",
     "لا وعد بمقعد/تأشيرة/موعد روضة مضمون، ولا ضغط مثل «ادفع في 10 دقائق وإلا ضاع المقعد»."],
    ["Nobody asked for my password, OTP, bank card details or original passport to keep.",
     "Kisi ne mera password, OTP, bank card details ya asal passport rakhne ke liye nahi manga.",
     "کسی نے میرا پاس ورڈ، OTP، بینک کارڈ تفصیلات یا اصل پاسپورٹ رکھنے کے لیے نہیں مانگا۔",
     "لم يطلب أحد كلمة مروري أو رمز OTP أو تفاصيل بطاقتي أو الاحتفاظ بجوازي الأصلي."],
  ];
  const [done, setDone] = useState<Record<number, boolean>>({});
  const count = items.filter((_, i) => done[i]).length;
  const verdict = count === items.length
    ? t(["All checks pass. Still confirm live details on the official site before paying, and keep every receipt.",
         "Saaray checks pass hain. Phir bhi pay karne se pehle official site par live details confirm karein, aur har receipt mehfooz rakhein.",
         "تمام چیک پاس ہیں۔ پھر بھی ادائیگی سے پہلے سرکاری سائٹ پر لائیو تفصیلات تصدیق کریں، اور ہر رسید محفوظ رکھیں۔",
         "كل الفحوص ناجحة. مع ذلك أكّد التفاصيل الحية في الموقع الرسمي قبل الدفع، واحتفظ بكل إيصال."])
    : count >= 4
    ? t([`Not yet — ${items.length - count} check(s) missing. Complete them in writing before paying anything.`,
         `Abhi nahi — ${items.length - count} check(s) baqi hain. Kuch pay karne se pehle likh kar pooray karein.`,
         `ابھی نہیں — ${items.length - count} چیک باقی ہیں۔ کچھ ادا کرنے سے پہلے لکھ کر پورے کریں۔`,
         `ليس بعد — ${items.length - count} فحص ناقص. أكملها كتابة قبل دفع أي شيء.`])
    : t(["STOP — do not pay yet. Most safety checks are missing. Verify the operator/package in the official system first.",
         "RUKAIN — abhi pay na karein. Zyada tar safety checks baqi hain. Pehle operator/package official system mein verify karein.",
         "رکیں — ابھی ادا نہ کریں۔ زیادہ تر حفاظتی چیک باقی ہیں۔ پہلے آپریٹر/پیکج سرکاری نظام میں تصدیق کریں۔",
         "توقف — لا تدفع بعد. معظم فحوص السلامة ناقصة. تحقق من المشغّل/الباقة في النظام الرسمي أولاً."]);
  return (
    <section id="hajj-operator-check" className={`${card} scroll-mt-[132px] lg:scroll-mt-[76px]`}>
      <h3 className="flex items-center gap-2 text-xl font-extrabold">
        <ListChecks className="text-[var(--teal)]" aria-hidden />
        {t(["Before you pay any operator — check", "Operator ko pay karne se pehle — check", "آپریٹر کو ادائیگی سے پہلے — چیک", "قبل الدفع لأي مشغّل — افحص"])}
        <span className="text-base text-[var(--dim)]">({count}/{items.length})</span>
      </h3>
      <p className="mt-1 text-base leading-relaxed text-[var(--dim)]">
        {t(["Tick only what is truly done. This check stays on your phone — nothing is sent anywhere.",
            "Sirf wohi tick karein jo asal mein ho gaya hai. Yeh check phone par rehta hai — kuch kahin send nahi hota.",
            "صرف وہی ٹک کریں جو اصل میں ہو گیا ہے۔ یہ چیک فون پر رہتا ہے — کچھ کہیں بھیجا نہیں جاتا۔",
            "ضع علامة فقط على ما تم فعلاً. يبقى هذا الفحص على هاتفك — لا يُرسل شيء."])}
      </p>
      <ul className="mt-3 space-y-2">
        {items.map((x, i) => (
          <li key={x[0]}>
            <label className={`flex min-h-[56px] cursor-pointer items-start gap-3 rounded-2xl border-2 p-3.5 ${done[i] ? "border-[#15803d] bg-[#15803d]/10" : "border-[var(--border)]"}`}>
              <input type="checkbox" checked={!!done[i]} aria-label={t(x)}
                onChange={(e) => setDone({ ...done, [i]: e.target.checked })}
                className="mt-1 h-6 w-6 shrink-0 accent-[#15803d]" />
              <span className="font-semibold leading-relaxed">{t(x)}</span>
            </label>
          </li>
        ))}
      </ul>
      <p role="status" aria-live="polite"
        className={`mt-3 flex items-start gap-2.5 rounded-2xl p-4 text-base font-extrabold leading-relaxed ${count === items.length ? "bg-[#15803d]/10 text-[var(--teal)]" : "bg-[#b3261e]/8 text-[var(--red)]"}`}>
        {count === items.length ? <CheckCircle2 className="mt-0.5 shrink-0" size={22} aria-hidden /> : <ShieldAlert className="mt-0.5 shrink-0" size={22} aria-hidden />}
        {verdict}
      </p>
      <p className="mt-2 flex items-center gap-2 text-sm font-semibold text-[var(--dim)]">
        <Users size={16} aria-hidden />
        {t(["Guidance only — we never book, collect money/documents, or guarantee a seat, visa or permit.",
            "Sirf guidance — hum kabhi booking, paisa/documents collect, ya seat/visa/permit guarantee nahi karte.",
            "صرف رہنمائی — ہم کبھی بکنگ، پیسہ/دستاویزات جمع، یا سیٹ/ویزا/پرمٹ ضمانت نہیں کرتے۔",
            "إرشاد فقط — لا نحجز ولا نجمع مالاً/مستندات ولا نضمن مقعداً أو تأشيرة أو تصريحاً أبداً."])}
      </p>
    </section>
  );
}
