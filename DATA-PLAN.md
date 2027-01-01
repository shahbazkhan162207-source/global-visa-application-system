# Data Plan

## Context provenance
- `muja is trn kee cheez tayar kr ka do jis ma jo log be kisi be country ka lia study visa ka lia apply krna chata han ya job visa ka lia ya tourisim ka lia ya kisi be purpose ka lia world ke kisi be country ka to wo bagair kisi agent ka hamara software ya system ya website ka through kar skn with 0% risk or sab kuch wo khud krn every thing .` (verbatim request; shaped a self-apply system for any country/purpose, with honest framing that no system can promise 0% risk/guaranteed visa — final decision is always the government/embassy)
- Parent direction: detailed guided routes first for Portugal/Schengen, Germany, UK, USA, Canada, Australia, UAE, Saudi Arabia, Turkey, Italy, Spain, France, Netherlands; searchable world country list; eligibility/readiness, roadmap, tickable saved checklist, official links only, fee/time marked verify-on-official-site, timeline planner, form guidance, appointment/biometrics, interview prep, refusal-risk + scam shield, saved tracker/dashboard, English + Roman Urdu toggle, never ask passport numbers/passwords/OTPs/payment details.

## Tested sources
### Official government visa pages (browser.search, 2026-12-16)
**Used by**: client-side curated destination guides (outbound official links only; no runtime fetch of these hosts)
**Test command**: `browser.search` queries incl. `UK official apply for a visa gov.uk`, `Canada official apply visitor visa canada.ca IRCC`, `USA official DS-160 travel.state.gov`, `site:vistos.mne.gov.pt`, `site:auswaertiges-amt.de`, `site:france-visas.gouv.fr`, `site:esteri.it`, `site:exteriores.gob.es`, `site:netherlandsworldwide.nl`, `site:immi.homeaffairs.gov.au`, `site:u.ae`, `site:visa.visitsaudi.com`, `site:evisa.gov.tr`, EU Schengen home-affairs
**Sample output / verbatim URLs to use exactly**:
- UK: https://www.gov.uk/apply-to-come-to-the-uk/print (gov.uk: check visa, prepare documents, apply online, biometrics, decision usually 3-12 weeks)
- Canada: https://www.canada.ca/en/immigration-refugees-citizenship/services/application/application-forms-guides.html and https://www.canada.ca/en/immigration-refugees-citizenship/services/visit-canada/portal-application-process.html (IRCC portal)
- USA: https://travel.state.gov/content/travel/en/us-visas/visa-information-resources/forms/ds-160-online-nonimmigrant-visa-application.html (DS-160, then schedule interview, pay fee)
- Portugal: https://vistos.mne.gov.pt/en/national-visas/general-information , https://vistos.mne.gov.pt/en/national-visas/necessary-documentation , https://vistos.mne.gov.pt/en/short-stay-visas-schengen/required-documentation/short-stay-visa (residence visa 4 months/2 entries then AIMA; short-stay docs)
- Germany: https://www.auswaertiges-amt.de/en/visa-service/215870-215870 (Schengen up to 90 days, national visa longer; Schengen fee normally EUR 90, national EUR 75 per that page — shown as verify-on-official-site)
- France: https://france-visas.gouv.fr/en (5 steps, beware fraudulent sites)
- Italy: https://www.esteri.it/en/ministero/sportello_info/domandefrequenti/sezione_visti_entrare_in_italia/ (Visa for Italy database, apply at competent consulate, Schengen 15 days extendable 45)
- Spain: https://www.exteriores.gob.es:443/Embajadas/riad/en/ServiciosConsulares/Paginas/Consular/Visados-Schengen.aspx (Schengen docs/procedure; consulate of main destination)
- Netherlands: https://www.netherlandsworldwide.nl/visa-the-netherlands/step-by-step-schengen-visa (7 steps, fee normally EUR 90, avg 18-21 days per that page — verify)
- EU Schengen: https://home-affairs.ec.europa.eu/policies/schengen/visa-policy/applying-schengen-visa_en?prefLang=de (90/180 days, apply at main-destination consulate, 15 days-6 months before, EUR 90 adult, normal processing 15 days)
- Australia: https://immi.homeaffairs.gov.au/visas/getting-a-visa/visa-listing/visitor-600 (Visitor 600, from AUD 250 outside Australia per page — verify; ImmiAccount flow)
- UAE: https://u.ae/en/information-and-services/visa-and-emirates-id/Types-of-visas/tourist-visa and https://u.ae/en/information-and-services/visa-and-emirates-id/Apply-and-track-visa/where-to-apply-for-entry-permits-or-visas (embassies do not issue tourist visas; ICP/GDRFA/airline/hotel/licensed agent; passport 6 months)
- Saudi Arabia: https://visa.visitsaudi.com/ (official eVisa, 72 eligible countries, 1-year multiple entry up to 90 days, tourism/Umrah excl. Hajj/study/work)
- Turkey: https://evisa.gov.tr/en/ (official e-Visa portal; tourism/commerce only, work/study via mission)
**Processing**: Guides show only facts supported above; every fee/time labelled 'Verify on the official site before you pay/apply — rules change.' No approval rates invented. Non-detailed countries get the generic safe roadmap + instruction to use that country's official embassy/government portal found via official channels (no guessed URLs).

## Web-search sources
### Daily visa-rule refresh
**Delivered by**: `refreshVisaUpdates` action (scheduled daily + manual Refresh button) using `ctx.tool.web_search`
**Checked with**: browser.search probes above returned official pages with current fee/time/process facts; runtime refresh searches for recent official visa rule changes for major destinations and stores a dated updates feed (title, snippet, source URL from search result) — never overwrites user applications/checklists.

## Long-term data behavior
- **Refresh policy**: daily cron schedule for `refreshVisaUpdates`; manual refresh in UI; stored updates shown with last-checked date.
- **Growth**: user applications, checklist ticks, tracker stages/notes/dates persist in DB; updates feed capped to latest entries.
- **Ordering**: applications newest first; updates newest first.
- **Time semantics**: created/updated instants rendered viewer-local; user-entered target travel/appointment dates stored as plain dates.

## Rejected approaches
- **Tried**: claiming 0% risk / guaranteed visa as literally requested.
  **Why rejected**: dishonest and harmful; system instead removes agent fraud, wrong documents and mistakes, and states plainly the embassy/government decides.
- **Tried**: collecting passport numbers/passwords/payment to 'submit for' the user.
  **Why rejected**: unsafe; user always submits and pays only on the official portal themselves.
- **Tried**: inventing fees/times/links for all ~195 countries.
  **Why rejected**: unverifiable; detailed verified guides for 13 major destinations + Schengen rules, generic safe roadmap for the rest.

## Expansion 16 Dec 2026 night (Study/Work/Visit doors, blueprint corrections)
Trust-and-calendar product: curated catalogue, explainable matching (reasons+gaps, never success %), Real Fees Calculator (official / other real costs / agent-added estimate), freshness rules (expired hidden, work re-checked daily/hidden after 7 days unchecked, fees >45 days re-check), Roman Urdu default.
Corrections applied: MAECI NOT open to Pakistan 2026/27 (calendar-only, never listed as open); DAAD only families open to Pakistan (EPOS/Helmut Schmidt/doctoral — general DAAD master's NOT for Pakistan); Türkiye Burslari 10 Jan–20 Feb pattern, 2027 dates unannounced; Hungary deadline 15 Jan 2027 dual Tempus+HEC; Schengen €90/€45; UK Standard Visitor £135/6 months; Türkiye e-Visa only with valid Schengen/US/UK/Ireland visa/permit else sticker; UAE sponsor-applied (markup exposed); Germany blocked-account €11,904/yr, Italy funds €10,179.85/yr, Ausbildung €724/mo+B1, Chancenkarte 6 points + €1,091/mo — labelled re-verify on official portal where not directly confirmed in this build's checks. No employer-paid job posting, partnership, commission, expert review, placement or submission — ever (owner standing rule below). Nobody is ever charged for a job.

### Official sources checked 2026-12-16 (verbatim URLs used in catalogue)
- Stipendium Hungaricum 2027/28 deadline 15 Jan 2027 2pm CET: https://stipendiumhungaricum.hu/news/apply-for-the-2027-2028-stipendium-hungaricum-scholarship-programme/ ; Pakistan dual-portal: https://stipendiumhungaricum.hu/partners/?partner=pakistan
- Türkiye Scholarships annual 10 Jan–20 Feb TBBS: https://www.turkiyeburslari.gov.tr/fulltimeprograms
- Erasmus Mundus Joint Masters (Oct–Jan, apply to programme): https://erasmus-plus.ec.europa.eu/opportunities/individuals/students/erasmus-mundus-joint-masters
- DAAD EPOS (€992/mo, 2yrs experience, apply to course): https://www2.daad.de/deutschland/stipendium/datenbank/en/21148-scholarship-database?detail=50076777
- MAECI/Study in Italy calls + FAQ (free, separate enrolment): https://studyinitaly.esteri.it/listabandi , https://studyinitaly.esteri.it/Static/FAQ
- KAUST Fellowship + Fall 2027 deadline 3 Jan 2027: https://admissions.kaust.edu.sa/fees-funding , https://admissions.kaust.edu.sa/how-to-apply/admission-timelines
- Qatar University scholarships (95% undergrad; graduate full package to 28 Feb 2027): https://www.qu.edu.qa/en-us/students/admission/scholarships , https://www.qu.edu.qa/en-us/newsroom/newsdetails/33938
- HBKU graduate deadline 1 Feb 2027 intl: https://www.hbku.edu.qa/en/graduate-admissions
- BEOE foreign jobs / OEP list / protector / permission 120 days: https://beoe.gov.pk/foreign-jobs?sort=salary_min&order=asc&page=302 , https://beoe.gov.pk/how-to-get-emigrants-protection , http://beoe.gov.pk/permission-for-processing-foreign-demand
- OEC FAQ/EPS Korea (₩9,160/hr, free registration): https://oec.gov.pk/faqs , https://oec.gov.pk/eps
- EURES jobseekers: https://eures.europa.eu/jobseekers_en
- UK Standard Visitor £135: https://www.gov.uk/standard-visitor ; PKR fee service: https://visa-fees.homeoffice.gov.uk/y/pakistan/pkr/visit/all
- Chancenkarte 6 points, €1,091/mo 2026: https://www.make-it-in-germany.com/en/visa-recognition/opportunity-card


## Owner standing rule (Shahbaz, 16 Dec 2026 night) — guidance only, no link with anything
Verbatim: `tum sirf wo kam krna jis ma huma kisi cheez ke permision na leni parha hum sirf logn ko path dekhn ga or help krn ga baki hamara kisi cheez ma physical koi link nhi ho ga.`
Applied throughout: only work needing no one's permission. We only show people the path and help them understand it. We are NOT a partner/agent/representative of any embassy, university, employer, agency or government; no partnership, commission, employer job-posting, expert-review, placement or application-submission features or claims in copy or UI; no collecting fees or documents on anyone's behalf. File Builder is a checklist + correct file-order guide only — user documents are never uploaded/stored with us (only checklist name/status metadata the user types); documents stay on the user's own phone/computer and go directly to the official portal by the user's own hand. Kept: public official information with source links + last-checked dates, eligibility matching with reasons/gaps, real-fees guidance, step-by-step path, CV builder, scam-checker guidance, tracker, deadline alerts (saved list in-system). Plain Roman Urdu disclaimer shown in hero and footer: hum sirf rasta dikhatay aur help kartay hain, kisi embassy/university/employer/agent se hamara koi link nahi, apply aur fees hamesha khud official website par. Any earlier money-model ideas (university commission, employer posting fees, affiliates, expert review) are cancelled by this rule and must not be built or claimed.

## Local File Builder + Privacy + Account (16 Dec 2026 night, owner-approved)
- File Builder processes documents ONLY in the user's browser (pdf-lib + jszip, client-side): route checklist (Study/Work/Visit) with progress/missing warnings, add PDF/images, assign to checklist, reorder (drag + buttons), auto-rename (01_Passport.pdf), merge to one ordered PDF with optional cover page, image/PDF compress with before/after, rotate, passport-photo crop/resize (35x45, 2x2, 35x35, 45x45), checks (portal size limit, duplicates, unsupported format, manual expiry), download merged PDF / renamed ZIP / checklist PDF. No network call carries file contents; final step is download then upload yourself on the official portal.
- Privacy: minimum profile data; never passport number/bank/Gmail password/OTP. Saved data over HTTPS, per-user account. Private Vault is true client-side end-to-end encryption (AES-GCM, PBKDF2 PIN-derived key + recovery-key wrap; server stores ciphertext only; forgotten PIN recoverable only with saved recovery key). Ordinary HTTPS is never labelled end-to-end. Export My Data (JSON) and Delete My Data (all saved data incl. account) implemented. No ad trackers, no data selling.
- Account: Continue with Google is the primary/recommended method in UI; live Google OAuth needs owner's Google developer app/consent setup on public domain — not wired yet, UI says so plainly, no fake sign-in. CNIC + password secondary (CNIC username only, format check, NO NADRA verification, stored hashed + masked; password PBKDF2; mobile hashed + masked; lockout 5 fails/15 min; 12h sessions, list + sign out everywhere). Gmail linking saved hashed+masked as unverified until Google setup; conflicts explained in Roman Urdu. Recovery: recovery key works now; mobile-code and Gmail-link flows built server-side but live SMS/email delivery needs provider setup — UI honestly says code/link NOT sent. Two-step guidance for Gmail.

## Tools Hub upgrade (17 Dec 2026, owner overnight mandate: best of best)
Competitor patterns studied and adapted (guidance-only, no partnership/commission/submission): ApplyBoard matching/tracker, Studyportals compare/wishlist, Atlys transparent fee split, Wise calculator clarity, Airbnb search, EURES filters, Relocate.me salary/relocation clarity. Implemented 15 browser-only tools (no login, nothing typed is saved/sent): IELTS band calculator (official rounding: average to nearest half band, .25 up to next half, .75 up to next whole — verified via browser.search 17 Dec 2026), marks %/CGPA/German-grade estimate (modified Bavarian formula, labelled estimate), exact age + passport 6-month validity, PKR converter (user-entered rate only, no invented live rate), proof-of-funds planner (Germany blocked account €11,904/yr = €992/mo since 1 Jan 2025, verified 17 Dec 2026; Chancenkarte €1,091/mo 2026; Italy ~€10,180 labelled re-verify), Chancenkarte points checker (official §20b table via Make it in Germany https://www.make-it-in-germany.com/en/visa-recognition/opportunity-card — partial recognition 4, German A2/B1/B2+ 1/2/3, English C1 1, experience 2/3, age ≤35 2 / 36–40 1, shortage/previous-stay/partner 1 each, minimum 6, basics: recognised qualification + German A1 or English B2), deadline calendar from verified catalogue, qualitative country comparison, salary-vs-living-cost (user numbers only), backward timeline planner with .txt download, Schengen 90/180 calculator, interview practice by door (own true words), SOP structure builder (prompts only, never fake writing), appointment-readiness checklist, expanded scam red-flag checker with verdict + FIA 1991/BEOE reporting. Deliberately NOT built: live currency rates (would need a paid/keyed feed — user rate is honest), fake SOP/answer writing, success-% predictions, any submission/placement/commission feature (owner standing rule).

## Hajj & Umrah + Global/Languages + Daily Updates (17 Dec 2026)
Owner direction: global later so foundation global now; languages; daily new updates (jobs/scholarships/rules); Hajj & Umrah system (visa, hotels, VIP + simple). Standing rules unchanged: guidance only, no permission needed, no physical link with ministry/operator/hotel/agent/embassy/university/employer, no booking/payment/submission/document collection, user applies/books/pays themselves on official/trusted sites, documents on user's device, never guarantee visa/quota/booking. Every CTA shows full official domain.
Research applied (Dec 2026): Hajj 2027 Pakistan CLOSED (govt filled Aug 2026, private deadline 20 Nov 2026, govt 2nd instalment last date 10 Dec 2026, MoRA); guaranteed-seat selling = scam flag; next cycle 2027-2030 four-year policy digital first-come no balloting 60/40, book/pay only Pak Hajj app/hajj portal; govt Hajj 2027 Rs1,200,000 long 38-42d / Rs1,300,000 short 20-25d incl flight/shared stay/food/transport/AC maktab/qurbani/training/vaccination/SIM/medical/takaful/5L Zamzam (that cycle, re-verify); private = operator estimates, verify in Pak Hajj app + regional Directorate, pay only official digital system, never direct to operator. Umrah 1448: last visa issuance 9 Mar 2027, last entry 23 Mar 2027, last departure 7 Apr 2027. Routes by passport AND residence separately; Pakistan generally MoRA-attested operator with hotel/transport reference before visa; tourist eVisa + free Nusuk permit for eligible/GCC/US-UK-Schengen; Nusuk direct vs Pakistan operator-only conflict surfaced honestly, no eligibility promise. Permits free; Rawdah advance once/365 days + confirmation window. Mahram neutral official position + scholarly difference, no fatwa. Health meningococcal ACYW/ACYWX >=10 days before arrival, polio for Pakistan arrivals, verify Saudi MoH edition, no airport vaccination plan, no medical clearance. Hotel areas by walking/slope/shuttle/occupancy not stars (Makkah Clock Tower/Jabal Omar 0-150m VIP, Ajyad/Ibrahim Khalil 150-700m steep, Misfalah/Jarwal 700m-1.5km, Aziziyah/Shisha/Kudai 3-6km shuttle; Madinah Markaziyah inner 50-400m, outer 400-900m). Simple vs VIP = distance/occupancy/maktab/food/transport/duration, not rites. Haramain train ~2h15, book only sar.hhr.sa. Ramadan expected 8 Feb-8/9 Mar 2027 moon caveat, peak prices labelled market estimates.
Official sources checked 17 Dec 2026 (verbatim): https://www.mora.gov.pk/LatestNews ; https://applyonline.hajjinfo.org/ ; https://www.mora.gov.pk/NewsDetail/OTFkZjNmNjktZDdiMy00YTgyLWI1NDEtMGMxZjNmZjIwNmMx ; https://ksavisa.sa/visa/umrah/details (Umrah visa $80+$10.50+$10.50+insurance, single 90/90, multiple 1yr/90, except 15 Dhul Qa'dah-15 Dhul Hijjah); https://haj.gov.sa/en/Media-Center/Ministry-News/Ministry-of-Hajj-and-Umrah-launches-Nusuk-Umrah-service-to-enable-pilgrims-from-outside-the-Kingdom (Nusuk Umrah direct, umrah.nusuk.sa); https://haj.gov.sa/en/E-Services/Umrah-Permit-Application?sc_lang=en (permit free); https://www.nusuk.sa/en/umrah-visa/ ; https://www.nusuk.sa/en/service/rawdah-permit/ ; https://www.nusuk.sa/en/rawdah/ ; http://www.nusuk.sa/en/ ; https://haj.gov.sa/-/media/Project/HAJJ/PDF-and-FILES/Awareness-Guides/UMRAH-VISIT-GUIDE/English/EN-Umrah-visit-Guide.pdf ; https://haj.gov.sa/-/media/Project/HAJJ/PDF-and-FILES/Awareness-Guides/HAJJ-GUIDE/en-hajj-guide.pdf ; https://haj.gov.sa/en/Umrah/Things-To-Remember?id=7
Languages: Roman Urdu default, Urdu script + English + Arabic live (core UI + full Hajj door; long catalogue listings keep verified EN/Roman until professional translation), RTL + Nastaliq line-height, Gregorian+Hijri dual dates moon caveat, lakh grouping via locale. Next order: Bangla, Indonesian/Malay, Hindi, Turkish, French, Hausa/Pashto/Punjabi/Sindhi, Spanish later (switcher architecture ready, shown coming soon). Global foundation: passport/residence selectors change Hajj route/currency/date format; listing facts separated from language text (i18n.ts). Daily updates: refreshVisaUpdates expanded to scholarship/job/visa/hajj-umrah official queries, category + new/changed/current marking vs previous feed, expired drops out, stale banner >48h, category filters; alerts opt-in saved list only. NOT built: booking/payment/submission/document collection/partnerships/paid ranking/guarantees/fatwa/medical clearance.

## Easy professional English default (17 Dec 2026, owner order)
Owner: "English ma ho profesional easy". Easy professional English (short clear sentences, no jargon) is now the default language for new visitors; a saved language choice is remembered on the device and respected. Roman Urdu, Urdu script and Arabic stay available in a prominent button language switcher (hero + footer, English first, coming-soon languages listed). English mode audited for zero Roman Urdu leakage: File Builder and Account/Privacy (previously Roman in both L() slots) fully translated to easy English with Roman kept as the second slot; checklist hints, Protector steps, door/tool headings, locked banner, placeholders and bilingual server auth errors (client shows only the matching half via localizeError) all fixed. Guidance-only/no-agent/no-physical-link rules, official sources, privacy protections and all features unchanged.

## All medical fields in Study (17 Dec 2026, owner order)
Owner asked whether all medical fields (incl. Dentist/BDS) were in Study programs and ordered all medical fields added. Taxonomy (21 fields, grouped Clinical degrees / Nursing & rehabilitation / Allied Health / Health sciences): Medicine (MBBS/MD), Dentistry (BDS/DDS), Nursing & Midwifery, Pharmacy (PharmD), Physiotherapy & Rehabilitation, Medical Laboratory Technology, Radiology/Medical Imaging, Anaesthesia Technology, Operation Theatre Technology, Optometry, Speech Therapy, Occupational Therapy, Respiratory Therapy, Dialysis Technology, Cardiac Perfusion, Public Health & Epidemiology, Biomedical Sciences/Biotechnology, Nutrition & Dietetics, Psychology, Veterinary Medicine (DVM), Health Management. Search synonyms: dentist/dental/BDS=Dentistry, doctor/MBBS=Medicine, nurse=Nursing, physio/DPT=Physiotherapy, pharmacist/PharmD=Pharmacy, lab technician=MLT, vet/DVM=Veterinary, etc. Medical filter matches ONLY verified `medicalFields` tags; "All subjects"/generic "Health" never counts as proof of MBBS/BDS/clinical availability. Fields with no verified route show an honest empty state (not silent zero) with official checks to make. Existing 16 listings, URLs, deadlines and saved-item refIds preserved; tagging only where verified below, otherwise generic note + "check official programme finder".
Verified 17 Dec 2026 (verbatim URLs used in catalogue/guidance):
- Hungary Study Finder one-tier Stipendium Hungaricum (Dental Medicine/Dentistry, General Medicine/Medicine, Pharmacy, Veterinary Medicine, English): https://studyfinder.tpf.hu?level=one-tier-master&scholarship%5B0%5D=sh ; Nursing [Nurse]: https://studyfinder.tpf.hu/programmes/1353/nursing-and-patient-care-nurse ; Physiotherapist: https://studyfinder.tpf.hu/programmes/1354/nursing-and-patient-care-physiotherapist ; Public Health MSc: https://studyfinder.tpf.hu/programmes/1359/public-health ; Psychology: https://studyfinder.tpf.hu/programmes/1680/psychology
- Türkiye Scholarships full-time (Bachelor health sciences; Medicine/Dentistry/Pharmacy 90%; graduate health sciences NOT awarded; check equivalence/validity at home): https://turkiyeburslari.gov.tr/fulltimeprograms and criteria https://turkiyeburslari.gov.tr/scholarshipsprograms
- Qatar University colleges (Medicine, Dental Medicine, Nursing, Pharmacy, Health Sciences biomedical/nutrition/public health): https://www.qu.edu.qa/en-us/colleges ; graduate health programmes (MPH, MSc Biomedical, MSc Nutrition, MSc Pharmacy, PharmD): https://www.qu.edu.qa/en-us/Colleges/health/research/graduate-programs
- Italy IMAT Universitaly (English single-cycle Medicine and Surgery, Dentistry and Dental Prosthodontics, Veterinary Medicine admission test): https://www.universitaly.it/en/imat
- DAAD Medicine and health sciences (state-exam medicine/dentistry/veterinary, German essential, some C2): https://www.daad.de/en/studying-in-germany/universities/subject-groups/medicine-health-sciences/
- PM&DC Pakistan (foreign medical/dental registration, NRE/NEB notices; check before admission abroad): https://pmdc.pk/ and https://pmdc.pk/Publication/PressReleases
Guidance section (easy English + Roman Urdu, switcher preserved): Pakistan recognition (PM&DC/NRE/NEB, councils/HEC for other fields), admission ≠ practice licence, clinical language, entrance/equivalence tests; no admission/licence guarantee, no success %. Daily updates refresh now also searches official medical scholarship/recognition sources. No new route/country added without verified fees/eligibility/deadlines; guidance-only/no-agent/no-physical-link unchanged.

## Professional upgrade (17 Dec 2026, owner: "Profesional banata jao isa")
Complete subject taxonomy beyond medicine (engineering branches, CS/AI/data, business/finance, law, arts/humanities, social sciences, natural sciences, agriculture, architecture/design, education, hospitality/tourism, aviation/maritime, trades) with common-word synonyms (AI, MBA, LLB, civil, pilot, chef, DAE…), honest empty states, and specific field tags ONLY where verified on an official programme finder/catalogue with source link + checked date; broad/"All subjects" tags never prove a specific branch. Compare tray (2–3 side by side: cost, deadline, eligibility, language, funding, official source) for Study, Work, Visit and Hajj/Umrah options. Search/filter v2: editable filter chips, live result count, zero-result recovery explaining what is missing + closest verified/broad options clearly labelled. Fees v2: total cost first as a dated range (±3% around the user's own entered bank rate, never a fake-exact/live rate), official vs other real costs vs estimates split. Polish: 44px tap targets, visible focus, no mobile cut-off, labelled loading, centred compare popup, reduced-motion support. All standing rules preserved (guidance only, no agent/partnership/commission/placement/submission/booking, no fees/documents collected, documents in user's browser, Gmail-first + CNIC secondary, encrypted vault, official sources + checked dates, no guarantee/success %; existing listings and saved-item refIds unchanged).
Verified 17 Dec 2026 (verbatim URLs used in catalogue field tags):
- Hungary Study Finder Computer Science Engineering (Stipendium Hungaricum, English): https://studyfinder.tpf.hu/programmes/1264/computer-science-engineering
- Qatar University available majors (Engineering/Business/Law/Education/Arts majors): https://qu.edu.qa/en-us/students/registration/majors-and-minors/Pages/available-majors.aspx ; colleges: https://www.qu.edu.qa/en-us/colleges
- KAUST Academic Programs by Division (CS AI track, ECE, Chemical/Mechanical/Materials, Statistics, Chemistry, Environmental/Marine/Crop, Bioengineering): https://www.kaust.edu.sa/en/study/division-programs
- HBKU Academic Degrees catalogue (Data Science, engineering, LLM law, Public Policy, Islamic Finance, Architecture/Urbanism): https://catalog.hbku.edu.qa/academic-degrees/
Programme existence is not proof of scholarship coverage/admission — UI says confirm exact programme + funding on the official call. Daily updates refresh now also searches official engineering/CS/AI/business/law scholarship sources.

## Easy Start guided journey (17 Dec 2026, owner: "apply krna wala ko easily samaj a jay")
First experience redesigned for a simple applicant (low literacy/English, cheap phone, no agent): prominent Easy Start as main entry on Home — one question per screen, very large tap targets (76px options, 64px official CTA), icons, short easy professional English with Roman Urdu/Urdu/Arabic quads for every Easy Start string, simple progress (Step X of Y + bar), Back, "I do not understand" plain explanation per question, no jargon without explanation (scholarship, Schengen, Gulf, VIP, experience explained). Flow: 1) What do you want? Study/Job/Visit/Hajj-Umrah with icon pictures. 2) Door-only simple questions (Study: education, field incl. Doctor/Dentist/Nurse, scholarship/own money, country/any; Work: trade, experience, region; Visit: where, when, alone/family; Hajj-Umrah: Hajj/Umrah, simple/VIP). 3) Result in plain words from the existing verified catalogue/guides only (MAECI not-open never shown as apply-able): five facts each — Can you apply? Total real cost. Last date. Documents needed. Your next step — plus why it matches and what is missing; never success %. Honest empty state when no verified match. 4) One big official-site button per result showing full domain + plain warning (apply/pay only here, never pay an agent, no guarantee). 5) Simple tick-box document checklist linked to local File Builder (documents stay in browser). Listen button uses browser speechSynthesis in chosen language (en/ur/ar voice matching; Roman Urdu uses Urdu voice); honest fallback message when device has no voice for the language or no TTS. Advanced search/filters/tools/compare unchanged behind tabs + "See more options" disclosure on Home (country settings/profile/fees/route check collapsed by default); hero slimmed so first screen is not crowded. No login needed to reach result + official next step. All standing rules preserved; listings/refIds unchanged; no new external source (reuses verified catalogue, guides, Hajj/Umrah facts and official URLs already recorded above).

## On-device document scan + auto-fill + opportunities + easy 6-step journey (17 Dec 2026, owner orders)
Owner: website should scan/read user documents, auto-fill name and all details, find opportunities, build the file; steps must be easy; full add/edit/remove/delete/undo control; professional design, calm colour scheme, strict layout + mobile fit, final quality check.
Implemented, all client-side (no new external source, no new package, no document/text/number ever sent to server or saved to account):
- Explicit permission before scanning each batch or single file ("Yes, scan on my phone" / "Add without scanning" / per-file Scan / Replace). PDF text extraction in-browser (FlateDecode inflate + Tj/TJ parsing); image quality analysis (blurry/dark/bright/cropped/low-res/low-contrast via canvas) + native TextDetector OCR where the browser provides it, honest "OCR not available in this browser" warning otherwise — no CDN model, so nothing leaves the device. Scanned-image PDFs warn honestly.
- Detection: passport, CNIC, photo, degree/transcript, certificates, bank/funds, IELTS/language, CV, admission, job offer, experience, form, police, medical, employment, itinerary, insurance, invitation, family, protector, SOP. Confidence in plain words; user confirms/corrects type; expiry (passport/CNIC/language, test-date+2y labelled confirm-rule), duplicate by content hash, missing vs route checklist (Study/Work/Visit/Hajj-Umrah), name-spelling mismatch across documents, correct order + auto-rename, merged PDF/ZIP as before. Sensitive numbers returned masked only; extracted text discarded after deriving fields.
- Auto-fill review: name, DOB, nationality, age, passport/CNIC expiry, education, institution, field, marks/CGPA, graduation year, language test/score/expiry, experience, trade — every field editable, "Filled from scan — please check" vs "Scan could not read — please type", session-only; copy-ready field-by-field summary (numbers never written, type yourself) with check-before-submit warning; save only non-sensitive preferences to account on explicit tap (merged, preserving existing profile); keep details only via copy into PIN-encrypted Private Vault.
- Opportunities from confirmed profile + simple answers across Study/Work/Visit/Hajj-Umrah using only the verified catalogue/guides/Hajj facts already recorded above (source + checked date, full official domain CTA, why it matches, what is missing/fix, real cost, last date, documents ready vs missing from scanned file, next step; closest options labelled not-confirmed; MAECI never apply-able; Hajj 2027 closed honestly; no guarantee, no success %).
- Easy 6-step journey everywhere: 1 Choose Study/Job/Visit/Hajj-Umrah, 2 Add documents, 3 Check your details, 4 See your opportunities, 5 Build your file, 6 Apply yourself on the official website — Step X of 6, one plain sentence what to do now, what happens next, big Back/Listen/Help, visible language switcher, no login wall, advanced options behind "See more options".
- Full control: add/remove/replace/reorder documents, edit every auto-filled detail, delete scanned details, add missing manually, save/remove opportunities, edit checklist name/note/status, remove built file and build again, clear all local scan data — every delete/remove has plain confirm + Undo where feasible; matching/checklist/order/downloads update immediately.
- Design/colour/layout/mobile: calm petrol primary #0c3d4f, muted gold accent, success/warning/error only for meaning, door colours one family (Study indigo, Work teal, Visit sky, Hajj/Umrah deep green), contrast-checked text, 44px+ tap targets, no horizontal scroll, popups fit small screens, RTL safeguards. Verified with sample documents (passport/transcript/IELTS/bank/CNIC PDFs: type, name, DOB, expiry, marks/CGPA, band, institution, field extracted; sensitive numbers masked, never in derived fields) and phone/desktop audit + probe journey; Shahbaz real-phone test still required (photo OCR availability, Listen voice, File Builder merged-PDF/photo crop).

## Study catalogue expansion (17 Dec 2026)
Expanded from 16 to 43 verified Study listings. New open-now: CSC China via HEC (deadline 5 Jan 2027, hec.gov.pk), Brunei BDGS (15 Feb 2027, mfa.gov.bn), France Eiffel (institution deadline 6 Jan 2027, campusfrance.org), US–Pakistan Knowledge Corridor PhD (30 Mar 2027, hec.gov.pk), SINGA Singapore Jan-2028 intake (1 Jun 2027, a-star.edu.sg), MEXT Teacher Training (22 Jan 2027, pk.emb-japan.go.jp), Russian Government Quota (15 Jan 2027 for Pakistan; portal moved 1 Dec 2026 — listing warns to confirm channel officially). Closed yearly cycles labelled prepare-for-next with last dates and honest "next dates not announced": Chevening (chevening.org), Fulbright/USEFP, Commonwealth via HEC, GKS Korea (Korean Embassy Pakistan), MEXT research/undergraduate, Romania MFA (mae.ro; medicine/dentistry/pharmacy excluded), KNB Indonesia, MIS Malaysia (biasiswa.mohe.gov.my), Ireland GOI-IES, Australia Awards (dfat.gov.au), Azerbaijan Heydar Aliyev (studyinazerbaijan.edu.az; includes general medicine), KAU Saudi (kau.edu.sa), Hong Kong PhD Fellowship (ugc.edu.hk), World in Serbia (prosveta.gov.rs), Slovakia NSP (next 30 Apr 2027). Not-open-to-Pakistan warnings (never shown as apply-able in Easy Start/scan matching): Swedish Institute 2027/28 (si.se), Banach NAWA Poland (nawa.gov.pl), VLIR-UOS Belgium (vliruos.be), Manaaki NZ (nzscholarships.govt.nz), TaiwanICDF (icdf.org.tw), plus existing MAECI Italy and DAAD general-master's limits. Status field (open/closed/not-open-pakistan) drives badges, sorting (open first) and matching exclusion. Audit fixes same round: Easy Start no longer shows conflicting "Step X of 5" (now Question N + Step X of 6 journey, progress bar on 6-step scale); top tab navigation wraps on phones instead of horizontal scrolling.

## Features completion + robot tests (17 Dec 2026)
- Already present and verified: tracker, scam checker (BEOE/domain), interview, SOP/CV, compare 2-3, country guides, saved opportunities, daily official updates (cron global-visa-daily-refresh daily ~09:35 PKT, enabled).
- Added: deadline+document-expiry+appointment/target alerts in My alerts with phone-calendar (.ics, 7-day reminder) download; email/SMS alerts noted as public-launch setup. Real Total Cost Calculator tool (official fees/tests/documents/travel/other separated, agent extra shown separately). Help/FAQ with Listen under Tools Hub. Tools count 16.
- Robot test users (sample only, no real data, nothing saved to server): BS (Inter CS 78% scholarship) 4 open CS results; MS (Bachelor CS CGPA 3.4 IELTS 6.5) 6; PhD (Master CS CGPA 3.6 fully-funded) 5. All level-correct, open-only; closed/not-open never in matching. CSC/Brunei/Eiffel not CS-field-tagged (tags only where official-source verified) so absent from CS-filtered robot results — honest, not a bug.
- Sample files built in test only (/tmp/robot-files/, deletable, marked TEST): each robot merged PDF 6 pages (cover + 5 docs) ~7.1 KB, ZIP ~7.7 KB containing 00_Checklist.txt + 02_Passport.pdf, 03_CNIC.pdf, 04_Photo.png, 05_Transcript.pdf, 06_IELTS_Certificate.pdf; ZIP integrity verified. No sample content sent to or saved on server.

## 17 Dec 2026 final direction — four doors remain
- Owner first asked to remove Hajj/Umrah, then keep only Study/Jobs, then reversed: **Visit and Hajj/Umrah also remain**. Final scope is four doors — **Study, Job, Visit, Hajj/Umrah** — with Study and Jobs deepest/primary. Removal was cancelled; Visit/Hajj listings were restored/kept in Easy Start, tabs/door cards, scan matching, File Builder routes, Official Websites directory, Daily Updates categories, guide/opportunities summary, tags, compare, saved items and report examples.
- Daily update system inside website: existing daily 09:35 Asia/Karachi `refreshVisaUpdates` schedule kept; categories scholarships, jobs, visa rules, Hajj/Umrah, universities; NEW/CHANGED/CLOSED/current marks, update log, saved alerts, expired Study routes archived/apply removed, stale 45+ day flag. University directory re-verified daily from Hipo source below.
- Global university directory source: Hipo university-domains-list (MIT), repository https://github.com/Hipo/university-domains-list and raw JSON https://raw.githubusercontent.com/Hipo/university-domains-list/master/world_universities_and_domains.json tested 17 Dec 2026 (10,278 records, 201 countries). Complete: name/country/alpha code/domains/web pages. Partial: state/province sometimes. Not in source: reliable city, government/private, fields, levels, tuition, scholarships, language, deadlines, recognition — UI says check official university site. Recognition check links to WHED https://whed.net/home.php ; WHED bulk data is not copied due IP/permission. Target remains about 21,000 recognised / up to about 32,000 broader; do not claim all are fully listed yet.
- New verified Study/Job/private/supervisor sources checked 17 Dec 2026 include AUS https://www.aus.edu/admissions/financial-grants-and-scholarships , AUB https://www.aub.edu.lb/admissions/Sophomore-freshmen/Pages/Apply-Freshmen.aspx , KAUST https://admissions.kaust.edu.sa/fees-funding , HBKU https://www.hbku.edu.qa/en/tuition-fees , UK Health and Care Worker https://www.gov.uk/health-care-worker-visa/print , UK Skilled Worker https://www.gov.uk/skilled-worker-visa/print , NHS Jobs https://www.jobs.nhs.uk/candidate/search/results?distance=20&language= , Germany Blue Card https://www.make-it-in-germany.com/en/visa-recognition/visa-types/eu-blue-card , Ireland Critical Skills https://enterprise.gov.ie/en/what-we-do/workplace-and-skills/employment-permits/permit-types/critical-skills-employment-permits.html , Netherlands IND https://ind.nl/en/required-amounts-income-requirements . Supervisor official profiles checked 17 Dec 2026: KAUST Xin Gao/Roberto Di Pietro/Ivan Viola/David Keyes/Basem Shihada and HBKU Raian Ali/Mohamed Mahmoud Abdallah; only HBKU publicly listed official emails are shown.
- Visit/Hajj examples kept with official links: Thailand e-Visa https://www.thaievisa.go.th/visa/tourist-visa , Singapore ICA https://www.ica.gov.sg/about-ica/news-and-publications/public-advisories/visiting-singapore , Nusuk Umrah https://www.nusuk.sa/en/umrah-visa/ , KSA Visa Umrah https://ksavisa.sa/visa/umrah/details , Pakistan Hajj registration https://applyonline.hajjinfo.org/ . Hajj 2027 closed honestly; Umrah permits free; no guaranteed seat/permit/Rawdah slot.


## Country-aware designed CV Builder (17 Dec 2026)
Owner: professional CV from user's data, not plain text, and according to each country. CV Builder now generates a designed print-ready PDF locally (petrol/gold header, contact line, headings, bold key facts, skill/language tags) from confirmed profile/user-entered data only; missing data is flagged, never invented; editable sections incl. custom add/remove; Study/Job purpose; destination-country guidance profiles (Europe/Europass, UK, USA, Canada, Australia/New Zealand, Gulf, Korea/Japan/Malaysia/Singapore, general) covering photo/no-photo norms, date format, language section, work-rights note and page-length guidance, labelled guidance not guarantee — employer/university instructions win. Official guidance checked 17 Dec 2026: Europass CV https://europass.europa.eu/en/create-europass-cv (best-known Europe format, reverse chronological, tailored About Me, professional email/photograph guidance) and Government of Canada Job Bank https://www.on.jobbank.gc.ca/findajob/resources/write-good-resume (two pages max, no photo, leave out age/marital status, never SIN). Other country norms are presented as common guidance, not official rules. CV edits/photo stay on device (local/session); PDF is made in browser; no documents or sensitive numbers sent to server. TEST sample CV PDF produced for owner inspection.

- Document translation help (17 Dec 2026): on-device only draft translation (browser Translator API where available; honest no-send fallback with editable draft), PDF text extracted locally, sensitive numbers masked, names/dates exact warning, editable before export, downloadable PDF clearly marked DRAFT/NOT CERTIFIED, guidance on when certified/sworn translation is officially required. No document/text sent to server. TEST sample translated document produced for owner inspection.

## Professional CV redesign (17 Dec 2026, owner: "bacho wali cv banai ha us nay")
Owner judged the previous CV childish (large petrol header band, gold rule, pill-shaped skill/language tags, duplicated key-facts box). Researched current professional CV/resume standards online 17 Dec 2026 and redesigned both the PDF output (`designedCvPdf`) and the in-app preview to an executive adult standard:
- White A4 page, 18mm margins, single column top-to-bottom (ATS-safe reading order), Helvetica/Arial-metric 10.5pt body, name 23pt, headline + section headings letter-spaced uppercase 10.5pt, restrained deep-navy (#13293d) + slate palette, hairline rules only — no coloured bands, pill tags, icons, skill bars/charts or decorative shapes.
- Standard headings and order: Job = Professional Summary, Core Skills, Professional Experience, Education, Certifications & Training, Languages, Achievements; Study = About Me/Study Objective, Education (and Training), Core Skills, Language Skills/Languages, Certifications, Achievements, Work Experience; custom editable sections kept. Experience/education entries render as bold title + quiet organisation/dates detail line with plain round bullets; skills are plain ATS-readable text, languages are labelled rows (CEFR where the user states it).
- Country rules unchanged: UK/Canada/US/Australia etc. no photo; Germany/Europass photo optional, About Me + Education and Training + Language Skills headings; UAE/Gulf photo common with nationality/visa-status line. Only a truthful work-rights/visa line sits in the header; education/experience are no longer duplicated in a facts box; the amateur "X format · date" line was removed from the CV face. Missing facts still flagged, never invented; edits/photo stay on-device; PDF made in browser.
- Long names/emails/URLs/headings wrap or break safely (no clipping/overlap, verified by rendered pages + text bounding boxes within margins; multi-page flow keeps footer/page numbers).
- TEST samples regenerated in the new design (1 page each, A4): TEST_CV-Germany-Study.pdf, TEST_CV-United-Kingdom-Job.pdf, TEST_CV-Canada-Job.pdf, TEST_CV-United-Arab-Emirates-Job.pdf in TEST-samples/, all marked TEST SAMPLE — NOT A REAL PERSON.
Research sources checked 17 Dec 2026 (verbatim URLs):
- ATS format standards (single column, standard headings, 10.5–12pt common font, 0.5–1in margins, one accent colour at most, no tables/icons/skill bars, section order by career stage): https://atsresumeonline.com/blog/best-ats-resume-format/ and https://hirelyguide.com/resume/ats-friendly-resume-guide/ats-resume-format-guide/ and https://jobwise.cv/ats-friendly-resume-format-for-2026-the-layout-that-gets-past-the-bots/
- Europass structure/order, CEFR language skills, photo norms by country: https://takemeup.cv/en/guides/europass-cv-format and https://www.monster.com/career-advice/resume/europass-cv (official builder already recorded above: https://europass.europa.eu/en/create-europass-cv)
- UK/Canada no-photo, one-column, length norms: https://lamwork.com/resume-templates and https://www.resumere.co.uk/profession/software-engineer (Canada Job Bank official guidance already recorded above)
- UAE/Gulf CV (photo common, nationality + visa status at top, 1–2 A4 pages, reverse chronological): https://www.bayt.com/en/blog/32538/cv-format-for-uae-jobs-the-complete-2026-guide/ and https://atscvfixer.com/blog/dubai-uae-cv-format

## Professional web + mobile layout pass (17 Dec 2026, owner: "Web mobile ka ups is ka layout or design thk kro profesional ho")
Design-only pass, no data/source/feature change: compact hero with headline visible on phone, trust chips (2x2 short labels on phone, one row on desktop), language switcher in one compact row, two-tier navigation (six main doors sticky 3x2 phone grid / one desktop row; eight supporting sections as non-sticky chips), section change scrolls to top, Easy Start 6-step numbered stepper (short labels on phone, full on desktop, full text in aria-label), File Builder journey 3-across on phone, wider desktop container (max-w-6xl), footer with quick links, global CSS spacing/card/dialog/print system (popups capped to viewport height with internal scroll, phone card padding/radius fit, hover depth only on hover devices, reduced-motion and RTL rules preserved). All four doors, listings/apply links, scan/auto-fill, File Builder, executive CV design and daily updates unchanged. Verified by audit desktop 1440 + mobile 390 (no overflow/clipping) and probe across main sections; Shahbaz real-phone screenshot test still required.

## Hajj/Umrah separate section + family expenses (18 Dec 2026, owner order)
Owner: "hajj umrah ka ilahda section banao... expenses different packages kitna banda hon to kitna or chota bacha be sth hon age wise tab be kitna expensive hotels ka hisab sa be sab kuch ho lakin wo is study wala visa or job ka ilawa ek side pa ho". Implemented: Hajj & Umrah removed from the Study/Job/Visit/File primary tab row and door cards; it now sits as its own full-width deep-green side banner ("Separate section — apart from Study & Job") plus footer link, opening a dedicated page with sub-menu (Packages & expenses, Expense calculator, Children age-wise, Hotels & distance, Scam checker). Study/Job/Visit/File/Easy Start intact.
Packages: Umrah Simple/Standard/VIP by Makkah/Madinah hotel distance bands (Simple 700m-1.5km walk or 3-6km shuttle / Madinah 400-900m, quad; Standard 150-700m / 200-600m, triple; VIP 0-150m Clock Tower/Jabal Omar / 50-400m Markaziyah inner, double), durations 7/12/15/21 nights; Hajj Government long Rs1,200,000 38-42d / short Rs1,300,000 20-25d per person (Hajj 2027 cycle official, closed, re-verify) with no family discount; Hajj Private Simple/Standard/VIP as operator quote only, Pak Hajj app verification, qurbani included-or-extra. Official vs Estimate vs Your Quote badges on every figure; no package prices invented — hotel/flight/food/transport/insurance rates are user-entered quotes.
Family calculator: journey (Umrah/Hajj Govt/Hajj Private), tier (sets sharing quad/triple/double), adults stepper, add each child with age; age bands infant <2 / child 2-11 / 12-17 adult-priced; room sharing double/triple/quad, per-bed-share vs whole-room hotel payment, child own-bed toggle, nights Makkah/Madinah, hotel per room/night, adult flight with child % (default 75) and infant % (default 10) labelled airline estimates, transport per seat (infant lap no seat), food per adult/day with child % (default 50), insurance per person, US$ rate for official US$101 visa x every traveller, private quote x 12+, qurbani, other, package-quote comparison; grand total + per-person average + break-up. Under-12 children excluded from Hajj totals with warning.
Children rules checked 18 Dec 2026: Umrah visa fee same for adult/child/infant, own passport/visa/insurance, no official child discount listed (ksavisa.sa Umrah details already recorded; corroborated by search results https://gotravel.pk/umrah/umrah-visa-price and https://qaaf.com.pk/umrah-visa-fee-calculator/ — operator/guide sites, used only as corroboration, official figure remains KSA Visa US$101+insurance). Nusuk Umrah permit for children over 5, children of all ages may enter Grand Mosque for prayers with parents: https://haj.gov.sa/en/Umrah/Things-To-Remember (official, checked 18 Dec 2026). Hajj under-12 not permitted, 12+ allowed in Pakistan 2026 policy after brief under-15 bar reversed May 2026: https://www.dawn.com/news/1997082 and https://www.arabnews.pk/pakistan/pakistan-allows-hajj-pilgrims-above-12-after-saudi-arabia-reverses-age-restriction-2642061 (news reports of MoRA/Saudi directives; UI tells users to re-check their Hajj year on mora.gov.pk). Airline infant ~10% lap / child 2-11 ~75% is common carrier practice, not a Saudi rule (e.g. https://www.finnair.com/us-en/frequently-asked-questions/children/how-much-do-tickets-cost-for-infants-and-children--1905544) — UI labels it estimate, editable %, check airline, taxes extra, some fares no child discount. Guidance only unchanged: no booking/payment/submission/collection/partnership, official links with full domains, source + last-checked 18 Dec 2026, scam warnings.

### Official updates strengthening (18 Dec 2026, owner order: exact, time-wise, change on announcement)
- refreshVisaUpdates now runs twice daily (~09:35 + ~22:21 Asia/Karachi) plus automatically on page open when last check >12h old, plus manual Refresh.
- Official-domain gate: only government/university/programme domains shown (allowlist + .gov.xx/.gob.xx/.gouv.xx/.go.xx patterns); Hajj/Umrah sources mora.gov.pk, nusuk.sa, ksavisa.sa, haj.gov.sa, hajjinfo.org. Non-official results dropped, never presented as exact.
- Exact timeline per item: firstSeenAt + changedAt (migration 0007) shown in PKT with last-checked date/time, full domain and Official source badge; NEW/CHANGED/CLOSED sorted first.
- CHANGED compares normalised text (search formatting noise ignored). If a category's official sources fail, its items stay last-verified with old check time — never falsely CLOSED. Closed items archived once with closing date/time, apply action removed; expired catalogue deadlines/packages already auto-closed in UI.
- Announcement-focused queries added (Mora Hajj notification, Nusuk/KSA Visa Umrah fee/validity, visa fee increase effective dates, scholarship deadline announcements/extensions); queries run in parallel batches with per-category failure tracking.

### Personal Report builder (18 Dec 2026)
- New Personal Report tab: confirmed profile (prefilled from saved profile) -> ranked study/job choices, funding/expense (official vs user estimate), application fees, CV/document suitability per opportunity, destination work-during-study + post-study rules, timeline, missing items, scam warnings; PDF/text generated on device.
- Student work rules verified 18 Dec 2026 against official sources: UK gov.uk (20h term degree-level; Graduate 18mo from 1 Jan 2027, PhD 3y), Germany make-it-in-germany/s.16b (140 full/280 half days), Canada canada.ca IRCC (24h/week off campus), Australia homeaffairs (48h/fortnight), USA studyinthestates.dhs.gov (on-campus 20h; OPT 12mo + STEM 24mo), Hungary Act XC 2023 s.54 (30h/week term, 90 days full-time, 9mo job-seek), Italy DPR 394/1999 art.14 (20h/week, 1040h/year, 9-12mo job-search), France service-public.gouv.fr F2713 (964h/year), Ireland irishimmigration.ie Stamp 2 (20h term/40h holidays), NZ immigration.govt.nz (25h/week from 3 Nov 2025 grants, PSWV up to 3y), Japan ISA (28h/week with permission), Korea hikorea manual (10-30h by level/TOPIK). Gulf: no general student work right verified = check-official, do not plan income. Unlisted countries: check-official, never guessed. No success %.

## Documents + IELTS each-detail + easy-for-everyone UX (18 Dec 2026)
Owner: "kon kon sa document... IELTS chaya ho ga ya nhi... minimum kitna bands... each and every detail, professionally apply" + process easy for every person with or without knowledge.
- New `client/src/requirements.ts`: per-opportunity IELTS answer (yes/no/programme-dependent), minimum overall bands, per-module minimum, alternatives (TOEFL/PTE/Duolingo/Cambridge), MOI acceptance, score validity, other tests (GRE/GMAT/HSK/TOPIK), minimum marks, experience, age, full document list, source + checked date. Verified 18 Dec 2026 on official/checked sources: KAUST IELTS 7.0/6.5 each, MOI not accepted (https://admissions.kaust.edu.sa/how-to-apply/entry-requirements); Stipendium programme examples IELTS 5.0-6.0 B2, MOI often accepted (https://apply.stipendiumhungaricum.hu/courses/course/312-bsc-electrical-engineering); Qatar graduate IELTS 5.5-6.0 or English-medium degree (https://www.qu.edu.qa/en-us/Colleges/health/research/graduate-programs/phd-program); HBKU IELTS 6.5/TOEFL 79, MOI exemption possible (https://www.hbku.edu.qa/en/cse/admission-requirements); Turkiye no universal IELTS, documents list (https://turkiyeburslari.gov.tr/applysteps); Erasmus programme examples IELTS 6.0-6.5 (https://www.fipdes.eu/?Application-procedure-159); DAAD EPOS course-dependent, 2yr experience, documents order (https://www2.daad.de/deutschland/stipendium/datenbank/en/21148-scholarship-database/?origin=194&status=3&subjectGrps&daad&q&page=1&detail=50076777#voraussetzungen); CSC/HEC documents + HAT/USAT (https://www.hec.gov.pk/english/scholarshipsgrants/lao/CGSP/Pages/Required-Documents.aspx); Brunei IELTS 6.0/TOEFL 550/O-Level/IGCSE, age 25/35; SINGA no mandatory IELTS; Chevening no own IELTS, university decides, 2800h experience; Fulbright GRE 145+145, no IELTS, TOEFL after selection; GKS IELTS optional points; MEXT B2/IELTS 5.5 university route or MOI, embassy exam route; Australia Awards IELTS 6.5/no band below 6.0; HKPFS IELTS 6.5 university-dependent. Routes without a verified single band say programme-dependent with what to check — never invented.
- Shown in: Study card "Documents + IELTS — each and every detail" expandable, compare tray, Easy Start results (documents + IELTS minimum), Personal Report preview + PDF/text per choice.
- Easy-for-everyone: Personal Report rebuilt as 4-step wizard (one simple question group per screen, very large icon goal buttons, Step X of 4 + progress bar, Back/Next always, Listen + "I do not understand" plain help with examples in EN/Roman Urdu/Urdu/Arabic, IELTS tap-chips incl. Not taken yet/MOI, empty boxes forgiven, helpful empty state with next step, no login). Hajj/Umrah page: easy-start big-button chooser (Umrah cost / Hajj packages / Children cost) + Listen + I-do-not-understand plain-words glossary, still separate section. Whole site: "I am stuck — help me in easy words" big button under navigation to Easy Guide. Advanced features remain behind See more options / secondary chips.

## Scan-first easy flow (18 Dec 2026, owner order)
Owner: "cv scan or document scan kr ka batana wala easy option ho jo khud neecha sa na slect krna chayan wo apna document ya cv sa check kr lain apna lia suitable cheez phr us ka process una batao", clarified order: first ask Study or Work, then ask for CV or documents. Implemented: home Easy Start Step 1 is two big Study / Work buttons (Visit and separate Hajj/Umrah remain as other options; manual simple-questions fallback for users with no CV/documents); Step 2 big "Scan my CV" / "Scan my documents" buttons in File Builder with the chosen Study/Work route already set (Visit/Hajj smaller separate options, changeable), plus "type my details myself" manual fallback; Step 3 plain summary of what scan found (goal, name, education, field, trade, experience, marks, language) — user only checks and taps one big confirm, full edit fields behind "Fix or add details"; Step 4 suitable options filtered to the chosen Study/Work door first, best option badged "BEST SUITABLE FOR YOU" with full numbered step-by-step process from the verified catalogue steps (other options behind disclosure), why/missing/cost/last date/documents/official link as before; Step 5 build file + Personal Report button (saves only non-sensitive preferences, then opens Personal Report); Step 6 apply yourself on official site. CV scan now also reads job trade (electrician/plumber/welder/driver/nurse/doctor/chef/mason/IT/engineer etc.) for Work matching so no trade list selection is needed. All on-device, permission-first, documents never uploaded; guidance-only/no-agent/no-guarantee/no-success-% unchanged; no new external source.

## Global-first flow + official visa ratio (18 Dec 2026, owner order)
Owner: "sab sa pehla region kis region ma hain kis country pa phr kis country ka national han kue ka hum ya golab community tak karna chata hn jis country ma be koi ho jidr be jana chata ho us hisab sa udr ka visa ratio sab kuc through out the world".
Implemented: Easy Start now asks FIRST (1) region (10 regions covering 195 countries), (2) country you live in (residence), (3) nationality/passport country ("Same as above" big button), (4) destination country or Any country — then Study/Work, then CV/document scan (existing flow). Context saved on device only (localStorage), shown as summary chips with Change, threaded into scan matching, Hajj/Umrah nationality/residence, and the route builder. Matching adapts: destination filters Study/Work/Visit results; routes whose own eligibility is Pakistani-nationals-only (and Pakistan-government BEOE/OEC job channels) are hidden for other nationalities instead of being shown as apply-able; residence≠nationality adds consulate/eligibility-basis warning; generic honest roadmap for destinations without a verified guide (no invented fee/link). Daily refresh now also checks official visa-statistics sources.
Visa ratio rule (never invent %): only official government-published approval/refusal statistics with source, period, basis and caveat "past ratio is not your personal chance/guarantee". Verified 18 Dec 2026:
- Schengen short-stay 2024, European Commission (published 20 May 2025): 11.7M applications, 14.8% refused overall; by country applications made from: Bangladesh 54.9%, Senegal 46.8%, Nigeria 45.9%, Congo (Brazzaville) 43%, Mauritania 32.5%, Ecuador 29.6%, Syria 27%, Iran 26%, Türkiye 14.5%, Cabo Verde 13.4%, Russia 7.5%. Verbatim: https://home-affairs.ec.europa.eu/news/visa-applications-reach-117-million-eu-and-schengen-associated-countries-2025-05-20_en and statistics index https://home-affairs.ec.europa.eu/policies/schengen/schengen-visas/eu-visa-policy/statistics-short-stay-visas_en
- Canada study permits 2023 approval by country of residence (IRCC dashboard, extracted 26 Feb 2024): overall 60%; India 73%, China 78%, Philippines 67%, Nepal 62%, Iran 51%, Ghana 45%, Bangladesh 39%, Nigeria 35%, Algeria 35%, Cameroon 32%. Verbatim: https://www.canada.ca/en/immigration-refugees-citizenship/corporate/transparency/committees/cimm-feb-28-2024/intake-output-issued.html
- USA B (visitor) adjusted refusal rate by nationality FY2025 (State Department; B visas only, not F/work): subset loaded incl. Pakistan 52.32%, India 22.04%, Bangladesh 61.45%, Nigeria 57.00%, China 20.21%, Nepal 69.47%, Iran 62.44%, Egypt 47.61%, Indonesia 26.69%, Japan 5.68%, Oman 3.14%. Verbatim: https://travel.state.gov/content/dam/visas/Statistics/Non-Immigrant-Statistics/RefusalRates/FY25.pdf and method https://travel.state.gov/content/travel/en/legal/visa-law0/visa-statistics/nonimmigrant-visa-statistics/nonimmigrant-b-visa-adjusted-refusal-rates-by-nationality.html
- UK: official Home Office statistics publish outcomes by nationality/route (Vis_D02); no exact ratio loaded here, UI links the dataset and refuses to guess. Verbatim: https://www.gov.uk/government/statistics/immigration-system-statistics-year-ending-september-2026/how-many-people-come-to-the-uk-each-year
- All other destinations: honest "no verified official ratio loaded / many governments do not publish by nationality" state. Honest counts: 195 countries in region picker; verified detailed guides/catalogue remain as previously recorded (not every country has a verified route yet).

## 10 languages + automation/quality/local learning (18 Dec 2026, owner orders)
Owner: "Saari 10 languages ek ek karke add karo" + everything automated alongside, self-learning continuously, best-of-best professional like world's top products, within honest limits.
- Languages added one by one, each count-verified before enabling: Bangla (bn), Indonesian/Malay (id), Hindi (hi), Turkish (tr), French (fr), Hausa (ha), Pashto (ps, RTL), Punjabi Gurmukhi (pa), Sindhi (sd, RTL), Spanish (es). Total 14 selectable (English, Roman Urdu, Urdu, Arabic + 10). `client/src/i18n-extra.ts`: 482 English keys (main screens: hero/nav/buttons/help/errors, Easy Start global flow region/residence/nationality/destination/Study-Work/Scan CV-documents, manual questions, results, document checklist, scan/file builder, check-details/suitable options, Personal Report headings/fields, separate Hajj/Umrah entry, route-builder purposes/profile questions/strengths/gaps/stages) each translated in all 10 (482/482 verified per language), plus 20 template patterns for interpolated strings (step numbers, country summary, official visa-ratio headlines, expiry/deadline/marks sentences) preserving values exactly.
- Correct scripts + Noto fonts (Bengali/Devanagari/Gurmukhi/Naskh Arabic) + line-height; Pashto/Sindhi RTL via isRtl; locale + Listen voice per language with honest no-voice message in the chosen language; saved language validated against all 14 codes; hero language picker is one clear select, footer big buttons in each native script; Roman Urdu leakage branches removed (Urdu text only for ur/ur-roman; Scam Checker English for new languages until translated).
- Honest limits, banner in every non-English/Roman language: country names stay English; long catalogue listing details, official programme names and source names stay in verified English until professionally translated, so official requirements are never mistranslated. Translations are plain-language and count/alignment tested; independent native-speaker certification has NOT been done and is in the improvement queue. No new external source was used for language data (no URLs added).
- Automation: existing twice-daily official refresh + on-open stale refresh + manual Refresh unchanged. New `client/src/quality.tsx` QualityPanel in Updates + Data runs automatically on open: malformed/broken official links (https+domain over whole catalogue; live reachability verified in refresh), stale catalogue (>45 days), expired-but-open deadlines, duplicate ids, language coverage/leakage for selected language, updates-feed completeness/freshness, honest empty states, phone horizontal-overflow measurement; update log; automatic improvement queue generated from failed/warn checks + friction counters + standing human-check items (native review, official re-verification, real-phone test, catalogue translation).
- Local learning (privacy-safe, honestly NOT AI self-training): aggregate counters only (tab/door/language/help opens) + zero-result search terms, stored only in the browser localStorage, never sent/sold/shared, no document content/names/numbers, erasable in panel. Zero-result terms get a closest-field synonym suggestion; only after user confirms is the word learned locally and used by catalogue field search (`learnedSynonyms` in catalogue.ts). Top-product patterns applied without copying branding/content: one-question-at-a-time progress flow (Duolingo-style), clear cards/official-link clarity (Airbnb/Booking-style), search+filters with honest empty states (Studyportals/ApplyBoard-style), separate Hajj/Umrah door, quality/update transparency. Guidance-only/no-agent/no-guarantee rules unchanged.

## Post-scan related research fix (18 Dec 2026, owner report)
Owner: "Document scan krna ka bad huma kue nhi research kr ka batata ya ka ap ka cv ya document ka related ya cheezain han" (after scanning, why doesn't it research and tell things related to my CV/documents). Root cause: related options were buried below the whole scanned-file list and gated behind a confirm button, so after scanning the user only saw file cards. Fix: ScanOpportunities now renders immediately after the scan section (before the file-order list), page auto-scrolls to it after a scan, related options show automatically with a plain "related because your documents show: education · field · trade…" line (no confirm wall; confirm now also triggers research), and new `researchRelated` action does live research on official government/university/programme domains only (same official-domain gate as updates engine) using only user-approved non-sensitive terms (goal/field/education/trade/nationality/destination — never name, document text or numbers), returning official links with searched date/time and an honest empty state. Guidance-only/no-agent/no-guarantee unchanged.

## Feed honesty fix + Hajj reopening + deadline re-verification (20 Dec 2026 shift)
- **Feed status bug fixed**: disappearing from capped search results is NEVER CLOSED. Missing items become neutral `archived` ("Not in latest check — not necessarily closed") keeping original first-seen and last-seen dates; CLOSED only when the official page itself says applications/registration closed or deadline passed (phrase quoted in change note, closure-noticed date = detection date). Migration 0008 reclassifies the 16 false-closed rows to archived, clears their invented closure date, preserves first_seen; saved applications/checklist/profile untouched.
- **NEW honesty**: `published_at` (official publication date stated in text/URL, future dates rejected as deadlines) stored separately from first-seen-here. Announcements published >90 days ago (e.g. June 2023 US fee announcement) are "First seen here"/Current, never NEW, and sort below CHANGED/NEW. Client also guards legacy rows the same way.
- **CHANGED honesty**: meaningful signature only (money amounts, dates, percentages, rule keywords); dynamic counts (BEOE job totals) and snippet rotation never mark CHANGED. Change note lists what figures/dates/keywords appeared/disappeared. Legacy rows with no signature baseline become Current on first run (no mass CHANGED).
- **Dedupe**: one row per canonical URL and per topic+country; generic per-country fee tables get the country in the title from the official URL path (e.g. "Visa Application Fees — Cuba").
- **Fixed official watchlist** fetched directly each run (URLs verified earlier, recorded above): MoRA LatestNews https://www.mora.gov.pk/LatestNews , Nusuk Umrah visa, KSA Visa Umrah, haj.gov.sa permit, KAUST timelines, Stipendium Hungaricum news, HEC CSC announcement https://www.hec.gov.pk/english/HECAnnouncements/Pages/cgs.aspx , DAAD database, gov.uk Health and Care Worker + Standard Visitor, UK visa fees Pakistan https://visa-fees.homeoffice.gov.uk/y/pakistan/pkr/visit/all , Australia Visitor 600, BEOE protector, Make it in Germany Chancenkarte. Watchlist fetch failure keeps last-verified row, never closed/archived. Every feed item shows official source link + last-checked (PKT), plus published/first-seen/change dates where known.
- **Hajj 2027 CHANGED** (MoRA notice 17/18 Dec 2026, https://www.mora.gov.pk/LatestNews , last checked 20 Dec 2026): Government Hajj Scheme 2027 registration reopens 21 Dec 2026 10:00 PKT, few refund-vacated long/short seats, first-come first-served, Pak Hajj app / hajj.mora.gov.pk, full lump sum via 1LINK PSID; seat count and closing date NOT announced (stated plainly, no number invented). Old closed warning replaced on Hajj side page (prominent CHANGED notice), compare rows, Easy Start, scan opportunities, guide and tools. Guidance only — no registration/payment by us. Nusuk link fixed to https://www.nusuk.sa/en/ .
- **Deadlines re-verified 20 Dec 2026 on official pages, marked OPEN**: KAUST Fall 2027 MS/MS-PhD/PhD deadline 3 Jan 2027, dates tentative (https://admissions.kaust.edu.sa/how-to-apply/admission-timelines — opened and read 20 Dec 2026); Stipendium Hungaricum 2027/28 deadline 15 Jan 2027 2pm CET (https://stipendiumhungaricum.hu/news/apply-for-the-2027-2028-stipendium-hungaricum-scholarship-programme/ — opened and read 20 Dec 2026, announcement dated 14 Dec 2026); Chinese Government Scholarship Type A via HEC deadline 5 Jan 2027 4:00pm PKT, 61 seats (25 Bachelor/21 Master/15 PhD), submit on BOTH scholarship.hec.gov.pk and campuschina.org Type A Agency Number 5861 (https://www.hec.gov.pk/english/HECAnnouncements/Pages/cgs.aspx — opened and read 20 Dec 2026; Type A/Agency 5861 also on HEC How-to-Apply page found via search). Catalogue lastChecked updated to 20 Dec 2026 for these three only.
- **Small fixes**: Easy Start progress bar + Question N of M advance on every screen (4 global + door + questions + result); Easy Start study results now filter deadline-expired listings (isExpired) like Study door/Personal Report; mobile hero compacted (short mobile intro) so primary tabs incl. Visit/My File reach first screen; catalogue/guides freshness (per-listing last-checked 16–20 Dec 2026) stated separately from the feed's twice-daily claim in Study door and Updates log.

## Per-user privacy partitioning + Hajj countdown + feed cleanup (20 Dec 2026 shift)
- **Privacy fix (launch-critical)**: verified bug — guest `getDashboard` returned shared single-tenant saved data (1 application + checklist, profileJson, cvJson). Now multi-account: migration 0009 adds nullable `account_id` to applications, checklist_items, user_profile, saved_items, file_items, scam_checks, user_vault, user_sessions; unique indexes on user_account(cnic_hash), user_account(gmail_hash), user_profile(account_id), user_vault(account_id). Sessions belong to one account; legacy sessions (account_id NULL) unlock nothing. `getDashboard` without a valid session returns ONLY the public updates feed + empty personal sections + `authenticated:false`; guests no longer receive even masked CNIC/mobile/Gmail. All personal writes require a session and are scoped `id AND account_id`; another user's row is "not found in your account". Guest saves are refused with a clear login message (never a shared server pool); StartFlow pre-checks and keeps answers on screen. `deleteAllMyData` deletes only the caller's account + rows. **Legacy unowned rows (account_id NULL) are NOT deleted and NOT shown to anyone** — hidden until an owner claim/migration is built; UI never mentions them as someone else's data. Account lookup is by cnic_hash; duplicate CNIC signup refused; Gmail cannot link to two accounts; lockout/recovery/password-reset are per-account; sessions list/sign-out-everywhere scoped to own account.
- **Hajj reopening countdown** (source https://www.mora.gov.pk/LatestNews , MoRA notice 18/12/2026, last checked 20 Dec 2026): Hajj/Umrah side page banner now has a live countdown to 21 Dec 2026 10:00 PKT (05:00 UTC) and auto-switches after that moment to "registration is now open — seats may finish, check official Pak Hajj app / hajj.mora.gov.pk + MoRA page" (date logic only, no live seat count; seat count/closing date not announced, stated plainly; full lump sum via 1LINK PSID; guidance only). Hajj stays a separate section.
- **Feed cleanup**: archived ("not in latest check") items no longer mix into the default feed — separate collapsed "Older / not in latest check" section (explicit archived filter still shows them in the main list). Standing reference pages (per-country visa fee tables incl. child-visitor fees, statistics/refusal-rate pages) and announcements with an official date >90 days old (e.g. 2023 notices) are never marked NEW or CHANGED — enforced in refresh marking, in `getDashboard` display status, and in the client effective-mark guard. Returning from archived is Current, not CHANGED; NEW only for a genuinely new official announcement.

## Destination region -> specific country -> suitable universities & work (20 Dec 2026, owner order)
Owner: "jab koi select kara na ka usa kon sa region ma jana ha us ja bad kon se country be specific country then phr us ka upr us ka hisab sa suitable university and work phr dekhna ha" (when someone selects which region they want to go to, then which specific country, then suitable university and work according to that country must be shown). Implemented in Easy Start global flow, now 5 steps: your region -> country you live in -> nationality/passport -> **destination region** (10 regions, or Any region) -> **specific country** (only that region's countries, searchable, or Any country). `GlobalContext.destinationRegion` persisted on device; older saved contexts derive it from the specific country. Immediately after a specific country is chosen (Study/Work choice screen and again door-filtered on the result screen) a "Suitable in {country}: universities & work" panel shows, for that one country only: universities from the existing global directory (Hipo list, official websites, count + first 6 + button opening the Universities tab pre-filtered to that country; directory country-name aliases resolved, e.g. Turkey/Czech Republic/Korea, Republic of), verified open study routes/scholarships in that country open for the user's nationality (catalogue, official domain links, last date), and verified work channels covering that country (nationality-gated BEOE/OEC hidden for non-Pakistani nationals). Honest empty states where nothing verified is loaded — no invented university/job/fee/link. Easy Start Study/Work results for a specific country now fall back to that country's closest verified routes or an honest country roadmap instead of an empty screen. New strings translated in all 14 languages (Quad + i18n-extra keys 482+ and templates; Global step now "of 5"). No new external source; guidance-only/no-agent/no-guarantee unchanged.

## Catalogue freshness + language leakage + separate pages (20 Dec 2026 night shift)
Owner complaint (verbatim): "Yar ya jab be hum koi option slect krta han matlab study ka lia alaida paj ho hajj ummarh ka alaida work visa ka alaida aisa samaj he nhi ati or jab be koi option slect krn to aga barhna chaya na aisa to samaj he nhi a rhi muja khud be aisa lagta ha jaisa demo button options han sra" + "Hn or sab kuch working ho plz ma khud itna din ho ga muja abi tak ya software chalana nhi aya to log kia chalyn ga". Root cause: the same big hero + navigation stayed on top after every tab change and the page scrolled back to it, so on a phone the newly selected page was below the fold and buttons felt like demos. Fix: home hero only on the Easy Start home page (with one big "Start here — answer simple questions" button that jumps to Easy Start); every other option (Study, Work, Visit, Hajj & Umrah separate page, File Builder, Universities, Official Websites, Easy Guide, Tools Hub, My applications, Scam Checker, Account + Privacy, Personal Report, Updates + Data, application details) opens as its own page with a clear "You are here" heading, Back + Home buttons, language picker, unmistakable active menu state (Hajj & Umrah now also in the main 6-button menu, still its own separate green page), and secondary sections behind a clear "More options" toggle. Easy Start: one question per screen, selecting an answer auto-advances AND scrolls the new question to the top below the sticky menu, clear "Step X / Y" progress, arrows on big options and country rows. Hajj interior section buttons jump instantly to their section heading with a highlight ring. No feature/data removed; guidance-only/no-agent/no-guarantee, per-user partitioning, region -> specific country -> suitable universities/work, and 14 languages preserved.
- **Near-deadline catalogue re-verified 20 Dec 2026 on official sources only** (lastChecked bumped to 20 Dec 2026 only where actually verified): AUB Beirut freshman Fall 2027-28 regular deadline 20 Dec 2026, decisions by end March 2027, USD 50 fee, deadline-day urgency + closed-after wording (https://www.aub.edu.lb/admissions/Sophomore-freshmen/Pages/Apply-Freshmen.aspx); France Excellence Eiffel 2027 deadline 6 Jan 2027 is institution-to-Campus-France only — students cannot apply directly, university internal nomination deadlines are earlier (https://www.campusfrance.org/en/france-excellence-eiffel-scholarship-program and http://www.campusfrance.org/en/actu/call-for-france-excellence-eiffel-applications-2027); KAUST Fall 2027 Round 2 deadline 3 Jan 2027, dates tentative (https://admissions.kaust.edu.sa/how-to-apply/admission-timelines); CSC China via HEC 2027-28, 61 seats for Pakistan (25 Bachelor/21 Master/15 PhD), HEC portal deadline 5 Jan 2027 4:00pm PKT (https://www.hec.gov.pk/english/HECAnnouncements/Pages/cgs.aspx); Stipendium Hungaricum 2027/2028 deadline 15 Jan 2027 2pm CET (https://stipendiumhungaricum.hu/news/apply-for-the-2027-2028-stipendium-hungaricum-scholarship-programme/); Slovakia National Scholarship Programme annual deadlines 30 April and 31 October 16:00 CET — labelled "Closed now — next window deadline 30 Apr 2027" with official programme-terms link (https://www.scholarships.sk/en/main/programme-terms-and-conditions/).
- **Russia State Quota corrected**: removed non-official scholarship.ac.pk link. Official Study in Russia states the education-in-russia.com portal has been shut down and to check Rossotrudnichestvo official channels for when applications open (https://studyinrussia.ru/en/education and https://rs.gov.ru/en/activity/education-in-russia/). Listing now status closed / "CONFIRM CHANNEL: official portal shut down"; previously published non-CIS deadline 15 Jan 2027 must be re-confirmed through Rossotrudnichestvo/Russian House/Russian Embassy official channels; applying is free, look-alike-site warning kept.
- **Honest labelling kept**: NHS Jobs advert is EXAMPLE ONLY (checked 17 Dec 2026, closing 29 Dec 2026, may now be closed — check jobs.nhs.uk for live adverts); Australia Awards stays CLOSED (2027 intake closed 30 Apr 2026, DFAT official, reopening expected early 2027, exact dates unpublished); Türkiye Bursları annual 10 Jan–20 Feb pattern labelled upcoming/expected with 2027 announcement not yet published officially; Erasmus Mundus per-programme deadline wording (no single deadline). Deadline badges: deadline day reads "Deadline today", expired reads CLOSED, closed-with-future-date reads "Closed now — next window deadline".
- **Visit guides honest dates**: `Guide.lastChecked` added for all 15 guides — United States/Canada/Singapore 17 Dec 2026, the other 12 guides 16 Dec 2026; every guide card/compare/detail shows its own date, footer states the same split, no date falsely bumped.
- **Language leakage fixed**: 91 new keys (i18n-extra keys 495+) translated in bn/id/hi/tr/fr/ha/ps/pa/sd/es — guest banner, footer, mobile hero, honest language banner, NEW/CHANGED/CLOSED badges, Hajj countdown units/headings/guidance/reopening bullets/packages/calculator/compare labels, Scam Checker headings/labels/verdicts; Urdu-script and Arabic dictionaries gained guest banner/footer/badges/Personal Report/Scam Checker so Urdu mode no longer falls back to Roman Urdu; Roman Urdu nav + Hajj labels Romanised; Roman mode dates/money use Latin locale (no Urdu-script month names/digits); 22 separate-page navigation keys (586+) translated in all 10 added languages. Banner honestly states long catalogue details and some long Hajj detail text remain in verified English until translated; country names stay English. Hajj countdown target 21 Dec 2026 10:00 PKT and auto-switch unchanged; seat count/closing date still not announced, never invented.
- **Top-website patterns combined (owner: "Ya sri websites ko combine kro na tum in jasi banao na" + "Or designing me in sa inspire ho ka best wali kro")** — patterns only, no branding/logo/colours/content copied, own petrol/gold identity kept: Atlys-like first screen (one clear question, big Start button, destination select, scan, advance every step, few words, trust facts official-links/no-agent/docs-on-phone); Studyportals-like Study search (country/region, field, level, funding filters, cards with fees/budget, deadline badge, IELTS/requirements chips, source + last-checked); ApplyBoard-like profile matching without an agent (match reasons + gaps, never success %, official link, user applies themselves); iVisa-like nationality/residence -> destination checker with official fee separated from other costs in guides/results/report; EURES-like official job coverage in an easy design with Relocate.me-style sponsorship/relocation/sector tags and filters; Nusuk/Pak Hajj official Hajj/Umrah guidance on its own separate page. Design: clean modern layout, open spacing, big buttons, clear cards with tags/chips and bold key numbers, each page its own heading colour (Study indigo, Work teal, Visit sky, Hajj/Umrah deep green, Scam Checker deep red, Report violet) within one professional family, mobile fit with proper line spacing, professional loading/empty/error states, 14 languages incl. RTL preserved.

## Catalogue freshness + deadline-passed safety (21 Dec 2026 shift)
- **Systemic guard** (`catalogue.ts`): `daysUntil` is now calendar-day based (deadline day = 0, next day = -1; previously time-of-day rounding could read a yesterday-passed deadline as 0 days left). New `effectiveStatus()` — a passed stated deadline always displays CLOSED even if stored status says open; no confirmed deadline + no status displays "DEADLINE NOT CONFIRMED — check official page", never open. `displayTitle()` strips "— OPEN…" claims on passed listings; `deadlineSortKey()` puts future deadlines first, unconfirmed next, passed last (passed deadlines are never near-deadline/top-sorted, and are excluded from calendar .ics exports). Applied in Study door (passed listings now shown CLOSED at the end instead of hidden), Deadline calendar tool, Universities guide + opportunities examples, Official Websites directory, Easy Start/scan results, Personal Report gaps, saved-alert sorting, admin freshness view and the quality panel check. New stored status `upcoming` (expected window, exact dates not announced, not open) is excluded from apply-able recommendations like closed.
- **Australia Awards** re-verified 21 Dec 2026 on DFAT official dates page https://www.dfat.gov.au/people-to-people/australia-awards/australia-awards-scholarships-opening-and-closing-dates : study-commencing-2027 round for Pakistan opened 1 Feb 2026, CLOSED 30 Apr 2026 14:00 AEST. Listing deadline set to 2026-04-30 (shows CLOSED/passed), next round stated not yet announced on that page (removed earlier "reopening expected early 2027" wording), official link updated to the dates page, lastChecked 21 Dec 2026.
- **Türkiye Bursları / Türkiye Scholarships** re-checked 21 Dec 2026 (official turkiyeburslari.gov.tr; latest official announcement found is the 2026 period, e.g. https://turkiyeburslari.gov.tr/news/turkiye-scholarships-2026-applications-121 ): marked `upcoming` — usual January–February window expected, exact 2027 dates NOT officially announced yet, never presented as confirmed-open; steps/fee-note/compare text updated to match; lastChecked 21 Dec 2026.
- **AUB**: the catalogue's 20 Dec 2026 AUB deadline was the freshman admission deadline (no separate Mastercard listing existed). Freshman listing now status closed / CLOSED title / passed-deadline wording, next cycle not confirmed, lastChecked 21 Dec 2026. Added a separate AUB Mastercard Foundation Scholars Program listing (status closed, next cycle/deadline not confirmed — no Mastercard deadline date invented) with the eligibility warning from AUB's official financing page https://www.aub.edu.lb/osb/MSBA/Pages/Financing.aspx (targets sub-Saharan Africa, Palestinian and Syrian refugees and needy Lebanese; most other nationalities including Pakistan generally not eligible — check official AUB page first), lastChecked 21 Dec 2026. Same warning added to the AUB freshman listing eligibility.
- No other listing's lastChecked date was bumped this shift. Guidance-only/no-agent/no-guarantee, privacy partitioning, updates feed and Hajj countdown unchanged.

## Shift 21 Dec 2026 (05:09 PKT) — Chevening / Fulbright / DAAD + Hajj reopening
- **Chevening (Pakistan)** re-verified 21 Dec 2026 on official https://www.chevening.org/scholarship/pakistan/ : page states "Applications for 2027-2028 Chevening Scholarships are now closed" and only says keep an eye on channels for reopening. Listing: status closed, next round "not announced yet — check official page"; removed earlier unconfirmed "closed 6 Oct 2026" date and "expected Aug 2027" pattern wording (not stated on the official page today); lastChecked 21 Dec 2026.
- **Fulbright Degree Program via USEFP (Pakistan)** re-verified 21 Dec 2026 on official https://www.usefp.org/scholarships/fulbright-degree-FAQ.cfm : deadline stated "Applications must be submitted online by April 1, 2026", GRE before deadline (min 145/section), all disciplines except clinical medicine, free to apply, return within 30 days + 2-year residency. Listing: CLOSED, next round not announced yet; lastChecked 21 Dec 2026.
- **DAAD (Pakistan)** re-verified 21 Dec 2026: EPOS official page https://www2.daad.de/deutschland/stipendium/datenbank/en/21148-scholarship-database?detail=50076777 (per-course deadlines, 2027/2028 course list, apply directly to course not DAAD, €992 graduates / €1,300 doctoral, €1,400 from Feb 2026) and DAAD Pakistan https://www.daad.pk/en/find-funding/daad-scholarship-programmes-for-pakistan/ (Doctoral / Bi-national / Research Grants / Medical Doctor generally end-of-August — 2026 rounds closed, exact next dates not announced; EPOS/Graduate School/DLR per announcement). Helmut-Schmidt official page https://www.daad.de/en/studying-in-germany/scholarships/daad-funding-programmes/helmut-schmidt-programme/ confirms selected English-taught public-policy master's, own current call. Both DAAD listings now state per-programme deadlines, no single DAAD date, no invented Jan-2027 opening; daad-database link now daad.pk Pakistan page; lastChecked 21 Dec 2026.
- **Hajj 2027 Government Scheme vacant seats** rechecked 21 Dec 2026 on official https://www.mora.gov.pk/LatestNews (top notice dated 17 Dec 2026: "Government Hajj scheme 2027 registration once again re-open on 21.12.2026"; detail page is image-only). Countdown target unchanged: 21 Dec 2026 10:00 PKT = 05:00 UTC; heading + banner now both switch to REOPENED/OPEN at/after that moment (15s tick), first-come-first-served, seat count/closing date still not announced (not invented), official Pak Hajj app / hajj.mora.gov.pk route only, lump sum 1LINK PSID. Hajj/Umrah stays its own side page. lastChecked 21 Dec 2026.
- Guidance only preserved: no guarantee/success %, no fees/documents collected, user applies/pays themselves on official portals. User data/accounts/updates feed untouched.

## Shift 21 Dec 2026 (09:08 PKT) — Stipendium Hungaricum / Commonwealth Shared / Erasmus Mundus + Hajj confirm
- **Stipendium Hungaricum 2027/2028** re-verified 21 Dec 2026 on official https://stipendiumhungaricum.hu/news/apply-for-the-2027-2028-stipendium-hungaricum-scholarship-programme/ (news dated 14 Dec 2026): applications open, complete-application deadline 15 January 2027, 2 p.m. Central European Time (shown also as 6 p.m. PKT), bachelor's/master's/one-tier master's + doctoral calls. Listing stays OPEN, lastChecked 21 Dec 2026. Pakistan/HEC wording softened to honest "check HEC (hec.gov.pk) for its own deadline" — no HEC 2027/28 date was verified on hec.gov.pk this shift, so no HEC date/test claim is stated as fact.
- **Commonwealth Shared Scholarships 2027/28** verified 21 Dec 2026 on official https://cscuk.fcdo.gov.uk/scholarships/commonwealth-shared-scholarships-applications/ : applications now CLOSED, closing date was 16:00 GMT Thursday 10 December 2026, study beginning Sep/Oct 2027, via CSC Central, approved Master's course at participating UK university, Pakistan on eligible list, jointly funded (full approved tuition, airfare, stipend £1,712/mo, £2,000 London, current rates), CSC does not require IELTS (university may). Added as a NEW separate catalogue listing `commonwealth-shared-uk` (status closed, next round not announced), explicitly distinct from the existing Commonwealth Master's/PhD (HEC-nominated) listing. The "extended from 8 Dec" detail was not stated on the official page fetched, so it is not claimed in the catalogue.
- **Erasmus Mundus Joint Masters** re-verified 21 Dec 2026 on official https://erasmus-plus.ec.europa.eu/opportunities/individuals/students/erasmus-mundus-joint-masters : no single student deadline (deadline stays null), EC guidance Oct–Jan for following academic year, apply directly to the programme via official course catalogue. Title/deadlineNote now state per-programme wording explicitly and warn that any single advertised student date / institutional Erasmus+ call date is not a student deadline (16 Feb 2027 institutional date is NOT shown anywhere as a student deadline — grep confirmed absent). lastChecked 21 Dec 2026.
- **Hajj 2027 Government Scheme vacant seats** confirmed unchanged in code: countdown/flip at 21 Dec 2026 10:00 PKT (05:00 UTC, 15s tick), before = countdown (not OPEN), at/after = REOPENED/OPEN banner, first-come-first-served via Pak Hajj app / hajj.mora.gov.pk, full lump sum via 1LINK PSID, no seat count and no closing date announced (stated plainly), guidance only. Source mora.gov.pk, last checked 21 Dec 2026 (previous shift).
- Guidance only preserved: no agent/partnership/commission/placement/submission, no fees/documents collected, no passport/bank, no guarantee/success %. Purpose-first flow, Easy Start, File Builder, Personal Report, Scam Checker, 14 languages, guest privacy, saved data, updates feed untouched.

## Shift 21 Dec 2026 (13:08 PKT) — Hajj OPEN state + MEXT / GKS re-verification
- **Hajj 2027 Government Scheme vacant seats** re-verified 21 Dec 2026 (after the 10:00 PKT reopening) on official https://www.mora.gov.pk/LatestNews (top notice dated 17 Dec 2026: "Government Hajj scheme 2027 registration once again re-open on 21.12.2026"). Hajj/Umrah separate page heading + banner switch to REOPENED / "Registration is now open" at/after 21 Dec 2026 10:00 PKT (05:00 UTC, 15s tick) — no countdown shown after that moment; first-come-first-served wording kept; seat count and closing date still NOT announced (stated plainly, never invented); full lump sum via 1LINK PSID; guidance only. Official apply button now links the Pak Hajj portal https://hajj.mora.gov.pk/login (URL as printed in MoRA notices on mora.gov.pk) instead of applyonline.hajjinfo.org — same fix in Official Websites directory, Easy Start, scan opportunities, universities guide, tools and Hajj compare/package rows, whose wording was updated from future "reopens/reopening" to past "REOPENED — OPEN now" with last-checked 21 Dec 2026.
- **MEXT (Japan)** re-verified 21 Dec 2026 on official Embassy of Japan in Pakistan pages: index https://www.pk.emb-japan.go.jp/itpr_en/education.html (Research CLOSED, Undergraduate CLOSED, Teachers-Training NOW OPEN; no representatives, no application fee); Undergraduate 2027 https://www.pk.emb-japan.go.jp/itpr_en/MEXT_Undergrad_Scholarship.html CLOSED, last date was 5 Jun 2026; Research 2027 https://www.pk.emb-japan.go.jp/itpr_en/MEXT_Research_Scholarship.html CLOSED, last date was 26 May 2026 (confirmed on the official page itself, so the date is shown); Teacher Training 2027 https://www.pk.emb-japan.go.jp/itpr_en/MEXT_Teachers_Training.html OPEN, last date 22 Jan 2027, non-degree certificate course (not Bachelor/Master/PhD), 5+ years primary/secondary (or teacher-training school, excluding universities) teaching as of 1 Oct 2027, born on/after 2 Apr 1992, in-service university faculty not eligible. Catalogue fixes: Teacher Training level corrected Master -> "Certificate (non-degree training)"; combined Research & Undergraduate listing link corrected from the Teacher Training page to the official MEXT index page; removed unverified allowance/mark-minimum figures and "expected Apr 2027 / watch from Mar 2027" wording — next round stated not announced yet. lastChecked 21 Dec 2026 for both MEXT listings.
- **GKS (South Korea)** re-verified 21 Dec 2026 on official https://www.studyinkorea.go.kr/ko/plan/scholarship.do (NIIED Study in Korea) and Korean Embassy in Pakistan notice https://overseas.mofa.go.kr/pk-en/brd/m_3150/view.do?seq=762182 : Undergraduate 2027 Embassy Track for Pakistan CLOSED — online application 15–30 Sep 2026 until 2:00pm PKT / 6:00pm KST 30 Sep 2026. Graduate 2027 NOT officially announced yet — listing status changed closed -> upcoming, title/deadlineNote say "UPCOMING, not announced yet", and the earlier "graduate call expected Feb 2027" / quota/date claims were removed (no February date presented as confirmed). lastChecked 21 Dec 2026.
- Purpose-first flow, guest privacy partition, saved data, accounts and updates feed untouched. Guidance only preserved: no agent/partnership/commission/placement/submission, no fees/documents collected, no passport/bank, no guarantee/success %.

## Shift 21 Dec 2026 (17:08 PKT) — KAUST / HBKU / Qatar University / Türkiye Burslari re-verification
- **KAUST** re-verified 21 Dec 2026 on official https://admissions.kaust.edu.sa/how-to-apply/admission-timelines , https://admissions.kaust.edu.sa/fees-funding and https://admissions.kaust.edu.sa/how-to-apply/entry-requirements : Fall 2027 OPEN for MS/MS-PhD/PhD, Round 2 deadline 3 January 2027, KAUST states dates are tentative and may change with application volume (caveat shown; no deadline time/timezone stated officially, none invented). Spring 2027 was PhD-only, Round 1 deadline 27 September 2026 — now stated CLOSED in the listing. Fellowship: full tuition/bench up to USD 35,000/year, stipend USD 20,000/year MS and USD 25,000–30,000 PhD, base accommodation, health insurance, relocation; external-sponsorship eligibility caveat added. Entry: GPA 3.0/4.0 minimum, 18+ on entry (requirements age fixed), IELTS Academic 7.0/6.5 each module etc. unchanged after re-check. Budget label softened to "Check official site" (no application-fee statement on the official pages read). lastChecked 21 Dec 2026.
- **HBKU** re-verified 21 Dec 2026 on official https://www.hbku.edu.qa/en/graduate-admissions , https://www.hbku.edu.qa/en/scholarship and https://www.hbku.edu.qa/en/cse/admission-requirements : international graduate deadline 1 February 2027 (opened 1 Oct 2026); Qatari/resident funding deadline 15 March 2027 shown separately and explicitly not for international applicants. Funding corrected from generic "limited waivers" to the official guideline rates — PhD 100%, STEM MS 75%, SHAPE MS/MA + J.D. 60%, LL.M. 0%, MS Economics 0%, certificates 0% — never "fully funded across the board"; stipends only for selected full-time RA/TA students depending on funds (international PhD QAR 9,000/mo, master's QAR 7,000/mo), not guaranteed, reviewed annually, no separate scholarship application. IELTS 6.5/TOEFL 79, GPA 3.0/4.0, QAR 250 non-refundable fee confirmed on official college page; listing ielts set Required, status open, lastChecked 21 Dec 2026.
- **Qatar University graduate scholarships Fall 2027** re-verified 21 Dec 2026 on official https://www.qu.edu.qa/en-us/newsroom/newsdetails/33938 (requirements example page https://www.qu.edu.qa/en-us/Colleges/health/research/graduate-programs/phd-program also re-opened): OPEN until Sunday 28 February 2027 via online admissions portal, designated Master's/PhD programmes only (full covered list now in deadlineNote). Three categories stated exactly: Full Scholarship Package (only category for international students; stipend QAR 6,000/mo master, QAR 10,000/mo PhD, non-employed full-time, + QAR 4,000/mo housing, airfare, healthcare), PhD 100% tuition waiver and Master's 50% partial waiver for Qatari/Qatar-resident students only; stipends under Full Package only. Explicitly separated from the QU undergraduate international scholarship (that listing untouched). Status open, lastChecked 21 Dec 2026.
- **Türkiye Burslari / Türkiye Scholarships** re-verified 21 Dec 2026 on official https://www.turkiyeburslari.gov.tr/fulltimeprograms and https://turkiyeburslari.gov.tr/applysteps : status stays UPCOMING — official annual application period 10 January–20 February every year via TBBS, but the specific 2027 call is NOT published yet (latest official announcement found is the 2026 period https://turkiyeburslari.gov.tr/news/turkiye-scholarships-2026-applications-121 ); never shown confirmed-open. Official scope (placement, stipend, tuition, 1-year Turkish course, accommodation, health insurance, flights) added; NO 2027 stipend figure claimed. Budget label softened to "Check official site" (no fee statement on official pages read). lastChecked 21 Dec 2026.
- Study-door catalogue-freshness line updated (English + Roman Urdu) to list KAUST/HBKU/Qatar University graduate among 21 Dec 2026 re-verified. No other listing dates bumped. Purpose-first flow, guest privacy partition, saved data, accounts, Hajj/Umrah separate page and updates feed untouched. Guidance only preserved: no agent/partnership/commission/placement/submission, no fees/documents collected, no passport/bank, no guarantee/success %.

## Purpose → continent/region → country logo page → field → exact sub-field (21 Dec 2026, owner order)
Owner flow restated: page 1 visa purpose (Visit/Job/Study/Hajj-Umrah), then continent/region, then specific country, then entry into that country's logo/flag-theme page at top, then enter data: first broad field options, then inside them the exact option one by one (CS/IT, or Medical → Dentist, etc.), advancing page by page; every selected country has its own professional theme.
Research checked 21 Dec 2026 (browser.search): top visa apps open a dedicated page per destination country after passport+destination selection (Atlys student-visa country pages list documents/fees/time per country: https://www.atlys.com/en-US/visa/student-visa); top study platforms classify programmes by discipline AND sub-discipline + education level + country/continent (Studyportals classification via OECD.AI: https://oecd.ai/en/studyportals ; Studyportals filter set incl. Discipline, Education-level, Country, Continent: https://socket.dev/npm/package/@studyportals/search-filters). Patterns adapted only — no copy, no partnership/commission/submission; guidance-only standing rule unchanged.
Implemented: Study questions now education → degree wanted (Bachelor/Master/PhD/Diploma) → broad field → exact sub-field page (Medical: Dentist BDS/Doctor MBBS/Nurse/Pharmacy/Physio/Lab-Radiology/Public Health/Vet; Computer: CS/Software/AI/Data/Cyber/IT-Networks; Engineering/Business/Arts likewise) → money → separate Guide page. Work: broad trade → exact work page (Electrician/Plumber/Mason/Nurse/Doctor/Dentist/Chef/Driver types...) → experience → Guide. Exact sub-field boosts only listings whose verified medicalFields/fieldTags name it; otherwise Guide warns to confirm exact programme on official finder (broad name never proof). Country logo: flag medallion on every country-picker button, region buttons show example flags, country home + every question page + Guide page carry the selected country's flag, name, region/purpose eyebrow and flag-colour theme/accent stripe; choice trail chips show field → sub-field progress. Changing broad field clears stale sub-field.

## Funding page after country, then universities (21 Dec 2026, owner order)
Owner: "country ka bad ya option ay next page pa funded fully funded ya jo jo hon then usa aga university show ho jhn wo option slect krna ka bad". Study flow is now: purpose -> region -> specific country -> country flag-theme page -> FIRST question = funding type (Fully Funded / Partially Funded / Tuition-Free-Tuition Covered / Scholarship-Discount-check-official / Self-Funded / Show all) -> immediately a universities page for that funding type in the chosen country (verified open study routes filtered by the catalogue's fundingKind classification, with funding badge, what is covered, last date and official domain; then directory universities with official websites, plainly labelled that the directory does not state funding) -> degree/field/sub-field questions -> separate Guide page (also funding-filtered). A discount/check-official route is never shown as fully funded; no verified route of the chosen type in that country shows an honest empty state with a change-funding button. Universities no longer show on the Study country page before funding is chosen. No new external source; reuses verified catalogue + university directory already recorded above.

## Field-arranged universities, no degree selection (21 Dec 2026)
- Owner order verbatim: "Ya degree slect krna ke zarurat nhi universities hisab sa arrange hon mtlb it ya cs sa relted alaida phr medical or be jitni fields hon" + "Ya jis trn tuma baitar or profesional lga" (best/professional way, decide yourself).
- Study flow: purpose -> continent -> country (flag theme) -> funding type -> universities arranged by field -> exact sub-field -> separate Guide page. The education and degree-select questions were removed entirely; each route card shows its own levels.
- Field sections (client/src/field-groups.tsx): Computer/IT/AI, Medical & Health, Engineering, Business & Finance, Law, Natural Sciences, Agriculture & Food, Architecture & Design, Arts/Education/Social Sciences, Hospitality & Tourism, All Subjects. Verified routes join a section only via their own verified subjects/medicalFields/fieldTags; All-subjects routes stay in their own section, never copied into every field. Field filter chips + per-section "Choose this field" button (that tap is the field selection).
- Directory universities (Hipo source has no field/funding data) are grouped only by words in the university name and labelled as such, with general universities separate; exact programme/field/funding must be confirmed on the official website. Same arrangement on the Guide spotlight and the Universities directory page. No new external source or URL was added.

## Shift 21 Dec 2026 (21:09 PKT) — Vanier/CGRS-D, Eiffel, Manaaki re-verification
- **Vanier Canada Graduate Scholarships — DISCONTINUED (new warning listing `vanier-canada-discontinued`, status `discontinued`, lastChecked 21 Dec 2026).** Official https://vanier.gc.ca/en/home-accueil.html states: "We are no longer accepting applications for the Vanier Canada Graduate Scholarships. Please refer to the Canada Graduate Research Scholarship - Doctoral program web page for information regarding the new harmonized program." No next Vanier date is shown or invented; the old Vanier value on the archived page is explicitly not presented as a current offer. New `discontinued` status + `closed` funding kind render DISCONTINUED/CLOSED badges, are excluded from scholarships-only filter, Easy Start/scan apply-able results and Personal Report ranking, and never read as prepare-for-next.
- **Canada Graduate Research Scholarship – Doctoral (CGRS-D) — NEW replacement listing `cgrs-d-canada`, status closed, lastChecked 21 Dec 2026.** Official NSERC programme page http://www.nserc-crsng.gc.ca/Students-Etudiants/PG-CS/CGSD-BESCD_eng.asp?wbdisable=true : CAD $40,000 per year, 36 months; through a Canadian institution contact the institution (often significantly earlier than the agency deadline), direct to agency 17 October (2026 cycle deadline 2026-10-17, now passed, so the listing displays CLOSED — deadline passed); no more than 36 months full-time equivalent doctoral study by 31 Dec of application year; international applicants (not Canadian citizen/PR/protected person) must be registered in their doctoral programme at an eligible Canadian institution by the application deadline, up to 15% of awards for international applicants; apply through institution or directly to CIHR/NSERC/SSHRC by registration status. Tuition coverage is not claimed. Next cycle exact dates not stated.
- **France Excellence Eiffel 2027 — re-verified 21 Dec 2026, stays OPEN (institution-only).** Official programme page https://www.campusfrance.org/en/france-excellence-eiffel-scholarship-program : call opened October 2026, deadline for reception of applications by Campus France 6 January 2027 included, results from 12 April 2027, only applications submitted by French higher education institutions are accepted; age up to 29 (Master) / 35 (PhD). Official student page https://www.campusfrance.org/en/node/303563 : seven fields (Biology and Health; Ecological Transition; Mathematics and Digital; Engineering Sciences; History, French Language and Civilization; Law and Political Science; Economics and Management — listing subjects corrected from "All subjects" to these seven), €1,200/month Master and €2,000/month PhD from January 2026 plus services, tuition fees not covered. News line http://www.campusfrance.org/en/actu/call-for-france-excellence-eiffel-applications-2027 mentions 8 Jan 2027 in one line and 6 Jan 2027 in the body; listing keeps programme-page 6 Jan 2027 as primary and warns 6 Jan is not the student's personal deadline — institution internal deadline is earlier.
- **Manaaki New Zealand Scholarships — UPCOMING for eligible countries, NOT OPEN to Pakistan/India/Bangladesh (status stays `not-open-pakistan`, lastChecked 21 Dec 2026).** Official eligible-countries page https://www.nzscholarships.govt.nz/check-eligible-countries/ (Pacific list; Asia: Cambodia, Indonesia, Lao PDR, Malaysia, Nepal, Philippines, Thailand, Timor-Leste, Viet Nam; Pakistan/India/Bangladesh not listed) and official early-close warning on https://www.nzscholarships.govt.nz/application-opening-and-closing-dates-for-your-country/ and https://www.nzscholarships.govt.nz/how-to-apply-for-a-scholarship/ (system may close early for countries with large application volume; apply as early as possible). The fetched official Manaaki dates page still showed stale 2024-round text and did not itself state the 2027 dates, so the 1–31 March 2027 window is labelled "expected" from the official University of Otago Manaaki page https://www.otago.ac.nz/international/future-students/fees-scholarships/international-scholarships/manaaki-scholarships ("next round expected to be open from 1 March – 31 March 2027") with confirm-on-nzscholarships.govt.nz wording; deadline field 2027-03-31 renders as "Eligible-country closing date" with an UPCOMING/NOT OPEN TO PAKISTAN badge, never days-left for a Pakistani user. No stipend/tuition figure shown. `effectiveStatus` now keeps `not-open-pakistan`/`discontinued` labels after a stated date passes instead of downgrading them to generic CLOSED.
- Guidance only preserved: no agent/partnership/commission/placement/submission, no fees/documents collected, no passport/bank, no guarantee/success %. Purpose-first flow, guest privacy partition, saved data, accounts, Hajj/Umrah separate page and updates feed untouched.

## Shift 22 Dec 2026 (01:08 PKT) — CSC Type A/Type B, Swedish Institute x2, Swiss Excellence re-verification
- **Chinese Government Scholarship 2027–28, Pakistan Type A (HEC)** re-verified 22 Dec 2026 on official https://www.hec.gov.pk/english/HECAnnouncements/Pages/cgs.aspx : 61 seats (25 Bachelor / 21 Master / 15 PhD), HEC scholarship portal deadline Tuesday 5 January 2027, 4:00 PM Pakistan Standard Time, only applications marked SUBMITTED on the HEC portal considered (saved not considered). Eligibility page https://www.hec.gov.pk/english/scholarshipsgrants/lao/CGSP/Pages/Eligibility-Criteria.aspx confirms Pakistani/AJ&K, no dual nationality, age/degree rules and USAT/HAT minimum 50/100. Listing stays OPEN, both-portals warning kept (scholarship.hec.gov.pk + campuschina.org Type A Agency Number 5861), lastChecked 22 Dec 2026. No stipend amount added (official pages read did not state one).
- **CSC Type B (university route) — NEW separate listing `csc-china-type-b`, no single deadline invented.** Per-university windows/agency numbers; HEC does not nominate Type B and the 5 Jan 2027 / 5861 details are Type A only. Official portal link http://www.campuschina.org/ as printed on HEC's own how-to-apply page; a university Type B example (Fudan, Category Type B, one school only) is hosted on hec.gov.pk at https://www.hec.gov.pk/english/HECAnnouncements/Documents/Announcement/scholarship/Pioneer-Program-Brochure.pdf . Status left unconfirmed (deadline null) so it never reads as a confirmed open call with a fake date; funding kind check-official, lastChecked 22 Dec 2026.
- **SI Scholarship for Global Professionals 2027/28 — NOT OPEN to Pakistan (confirmed).** Official https://si.se/en/apply/scholarships/swedish-institute-scholarships-for-global-professionals/ : 34 eligible countries, Pakistan/India/Nepal not listed, Bangladesh the only South Asian country; University Admissions 16 Oct 2026–15 Jan 2027, SI portal UPCOMING 8–24 Feb 2027 closing 14:59 CET, admissions announcement 1 Apr 2027, SI announcement 22 Apr 2027; fields Governance / Public Health / Entrepreneurship and Innovation / STEM; full tuition + SEK 12,000/month + SEK 15,000 travel grant (SEK 10,000 for six named countries), insurance and University Admissions fee not covered; work experience at least 3,000 hours before Feb 2027 for most listed countries incl. Bangladesh (max 3 employers) plus leadership experience. Listing link corrected from the Pioneering Women page to the Global Professionals page, deadline field 2027-02-24 labelled eligible-country portal closing only, lastChecked 22 Dec 2026.
- **SI Pioneering Women in STEM — NEW separate listing `si-pioneering-women-stem-not-open`, NOT OPEN to Pakistan.** Official https://si.se/en/apply/scholarships/pioneeringwomeninstem/ : female citizens of 10 countries only (Bangladesh, Indonesia, Kenya, Malaysia, Nigeria, Philippines, Rwanda, South Africa, Thailand, Vietnam), same key dates as above, full tuition + SEK 12,000/month + SEK 15,000 travel grant, at least 3,000 hours work experience. Explicitly not merged with Global Professionals. lastChecked 22 Dec 2026.
- **Swiss Government Excellence Scholarships 2027–28 — NEW listing `swiss-excellence`, CLOSED for Pakistan.** Official https://www.sbfi.admin.ch/en/swiss-government-excellence-scholarships-at-a-glance and its Asia country PDF https://www.sbfi.admin.ch/dam/en/sd-web/ETBRLVHEDk7K/2026-08-04_Asia_List_of_countries_and_territories_complete.pdf : Pakistan call opened 20 Aug 2026, deadline 31 Oct 2026 11:59 PM Swiss local time, types Research Fellowship + PhD only (no Arts for Pakistan) — date passed, so CLOSED, no next date invented. CHF 2,450/month, health-insurance premiums for non-EU/EFTA, CHF 600 rental-deposit grant, Half-Fare Travelcard, return flight allowance; tuition/semester fees NOT covered (approx. CHF 600–2,000/semester own cost); supervisor backing prerequisite, must reside in Switzerland; postdoctoral no longer awarded from 2027/28 per official FAQ https://www.sbfi.admin.ch/en/faq-swiss-government-excellence-scholarships . Apply only via GO ESKAS, never email/paper. lastChecked 22 Dec 2026.
- Study-door catalogue-freshness line updated (English + Roman Urdu) for the 22 Dec 2026 re-verifications. No other listing dates bumped. Purpose-first flow, Hajj/Umrah separate page, guest privacy partition, saved data, accounts and updates feed untouched. Guidance only preserved: no agent/partnership/commission/placement/submission, no fees/documents collected, no passport/bank, no guarantee/success %.

## Shift 22 Dec 2026 (05:10 PKT) — Australia Awards, Gates Cambridge, Ireland GOI-IES re-verification
- **Australia Awards Pakistan — UPCOMING (status changed closed → upcoming, deadline field null, lastChecked 22 Dec 2026).** Official homepage https://australiaawardspakistan.org/ (opened 22 Dec 2026): "Applications will open soon — Applications for Australia Awards Scholarships will reopen in early 2027." No exact next-round opening/closing dates are published there, so no February–April window is shown as confirmed. Previous round facts from the official 2027 country profile https://australiaawardspakistan.org/wp-content/uploads/sites/7/2026/01/Country-Profile-Intake-2027.pdf : master's-level studies commencing 2027 only for Pakistan, opened 1 Feb 2026, closed 30 Apr 2026 14:00 AEST, late applications not considered, OASIS only; Pakistani citizen residing in Pakistan, 16 years education + five years relevant work experience in Pakistan, age not more than 45, Development Impact and Linkages Plan, return to Pakistan at least two years; priority areas climate change, empowerment of women and girls, agriculture and water security, infrastructure, inclusive economic development. Listing link moved from DFAT dates page to the official Pakistan homepage.
- **Gates Cambridge Scholarship 2027 entry — NEW listing `gates-cambridge-uk`, OPEN only for 6 Jan 2027 funding-deadline courses (deadline field 2027-01-06, funding kind fully-funded, lastChecked 22 Dec 2026).** Official timeline https://www.gatescambridge.org/apply/timeline/ : applications for 2027/8 opened 11 Sep 2026; international-round deadline is the course's Course Funding Deadline, usually Tue 8 Dec 2026 (passed — those courses CLOSED) or Wed 6 Jan 2027, full application by 11:59pm UK time; if the Course Application Deadline is earlier, everything including funding and references is due then (PhD in Law/MLitt often earlier); US round closed 14 Oct 2026. Official eligibility https://www.gatescambridge.org/apply/eligibility/ : citizen of any country outside the UK; PhD (full/part-time pilot), MLitt full-time, one-year full-time postgraduate with exceptions; excluded list copied from that page + FAQ https://www.gatescambridge.org/apply/frequently-asked-questions/ (undergraduate/second BA, MASt, MSt, PGCert, PGDip, MBA/EMBA/Global EMBA, MFin, Executive Master of Accounting, BusD, Doctor of Education, PGCE, MBBChir, MD, PhD Experimental Cardiovascular Research, Graduate Course in Medicine A101, Master of Conservation of Easel Painting, part-time non-PhD, full-funding-as-standard degrees e.g. BBSRC DTP). Official how-to-apply https://www.gatescambridge.org/apply/how-to-apply/ : one combined Graduate Application Portal application (course + College + Gates funding section, four selection questions), two academic references plus a separate Gates reference, all references due by the deadline. Funding figures from official programme page https://www.gatescambridge.org/programme/the-scholarship/ : around 70 full-cost awards/year, Composition Fee, maintenance £23,152/12 months at 2026-27 rate, airfares, visa + Immigration Health Surcharge; application fee not covered (FAQ). No GPA/English score set by Gates itself (FAQ).
- **Ireland GOI-IES — UPCOMING, 2027 call not yet announced (status closed → upcoming, link corrected to HEA, lastChecked 22 Dec 2026).** Official HEA page https://hea.ie/policy/internationalisation/goi-ies/ (opened 22 Dec 2026): NFQ 9/10 master's/postgraduate diploma/PhD; "2027 Call updates — Information on the 2027 call will be published on this webpage in due course. At this stage, the HEA is not in a position to respond to queries about the 2027 call." No 2027 date is shown as confirmed; the 2026 deadline (12 Mar 2026) is labelled pattern/previous call only. Award facts labelled as last published (2026) call from official call document https://hea.ie/assets/uploads/2026/01/2026-GOI-IES-Call-Document.pdf and FAQ https://hea.ie/assets/uploads/2026/01/2026-GOI-IES-FAQs_Updated_28-January-2026.pdf : expected 60 scholarships, €10,000 stipend + full fee waiver for one year full-time in-person study; domiciliary of origin outside EU/EEA, Switzerland and UK; Irish institution offer required before applying; not previously held GOI-IES; Russian/Belarusian citizens ineligible in 2026.
- Study-door catalogue-freshness line updated (English + Roman Urdu) for these three 22 Dec 2026 re-verifications. Purpose-first flow, Hajj/Umrah separate page, guest privacy partition, saved data, accounts and updates feed untouched. Guidance only preserved: no agent/partnership/commission/placement/submission, no fees/documents collected, no passport/bank, no guarantee/success %.

## Shift 22 Dec 2026 (09:09 PKT) — JJ/WBGSP, ADB-JSP (+APU), VLIR-UOS re-verification
- **Joint Japan/World Bank Graduate Scholarship Program (JJ/WBGSP) 2027 — NEW listing `jj-wbgsp-2027`, status upcoming, deadline field 2027-05-21 (Window #2 close), funding kind fully-funded, lastChecked 22 Dec 2026.** Official https://www.worldbank.org/en/programs/scholarships/jj-wbgsp (opened 22 Dec 2026): open to citizens of certain developing countries with relevant professional experience applying to a development-related master's; subject to available funding, 44 Participating Master's Programs in 24 universities in the U.S., Europe, Africa, Oceania and Japan (economic policy management, tax policy, infrastructure management named); not admitted to one of the 44 = not eligible in 2027; Window #1 18 Jan–26 Feb 2027, Window #2 29 Mar–21 May 2027; application-form link only communicated to candidates admitted unconditionally (except finance) AND shortlisted by the participating university; return-home commitment; benefits tuition + monthly living stipend + round-trip airfare + health insurance + travel allowance (no stipend figure on the page read, none claimed; no years-of-experience figure claimed — 2027 main page did not state one). Official eligible list https://www.worldbank.org/en/programs/scholarships/brief/countries-eligible-for-jjwbgsp-scholarship includes Pakistan. Participating programmes https://www.worldbank.org/en/brief/2026/08/21/jjwbgsp-participating-programs and Window #1 list https://www.worldbank.org/en/programs/scholarships/brief/jjwbgsp-participating-programs-2022-2024-application-window-1 (Window #1 programmes named; apply in your programme's window). New `Global` study region added so multi-region routes match any region filter.
- **ADB-Japan Scholarship Program (ADB-JSP) — NEW listing `adb-jsp`, status open, deadline field 2027-01-08 (verified remaining APU deadline; per-institution deadlines vary), funding kind fully-funded, lastChecked 22 Dec 2026.** Official https://www.adb.org/work-with-us/careers/japan-scholarship-program (opened 22 Dec 2026): 27 selected institutions across Asia and the Pacific including 17 in Japan; full tuition, monthly subsistence incl. housing, books/materials, medical insurance, travel; eligibility incl. Pakistan on the citizenship list, admission to approved master's at a Designated Institution, bachelor's with superior record, 2+ years' full-time professional experience, age not over 35 (exceptional waiver only), return-home 2 years, not living/working outside home country, not already enrolled; apply to the partner institution, NOT directly to ADB; institution shortlists, ADB final selection. Official institutions list https://www.adb.org/work-with-us/careers/japan-scholarship-program/institutions : per-institution intake/deadline months vary (Hitotsubashi/IUJ/Kobe early January, Keio November, Institute of Science Tokyo early April, Ritsumeikan APU September intake / January deadline). APU exact dates verified on the official APU 2027 Graduate Application Handbook https://s3-ap-northeast-1.amazonaws.com/apumate-doc/international/application_handbook_GR_27.pdf (admissions.apu.ac.jp handbook, opened 22 Dec 2026): ADB-JSP September 2027 enrollment only, submit by 5 Nov 2026 (passed) or 8 Jan 2027; GSA master's; full admission + tuition, JPY 144,000/month incl. housing (subject to change), books, medical, economy airfare; 1 year + possible 2nd-year extension; income caps family US$50,000 / individual US$25,000; APU recommends mid-March, ADB-JSP final by end of June (subject to change). The 8 Jan 2027 date IS claimed because the official handbook states it.
- **VLIR-UOS ICP Connect 2027/28 Belgium — re-verified, stays NOT OPEN to Pakistan, deadline field 2027-02-28 labelled eligible-country closing only, lastChecked 22 Dec 2026.** Official https://www.vliruos.be/get-funded (opened 22 Dec 2026): ICP Connect scholarships for students from 25 countries, call "ICP Connect Scholarships - Academic year 2027-2028" open. Official country list https://www.vliruos.be/country-list-icp-scholarships (opened 22 Dec 2026): Benin, Burkina Faso, Burundi, Cameroon, DR Congo, Ethiopia, Guinea, Kenya, Madagascar, Mozambique, Niger, Senegal, South Africa, Tanzania, Uganda, Zimbabwe, Morocco, Palestine, Bolivia, Cuba, Ecuador, Peru, Indonesia, Philippines, Vietnam (=25); Pakistan/India/Bangladesh NOT listed; nationality + residence in a listed country required. Official programme page https://www.vliruos.be/get-funded/master-science-nutrition-and-food-systems : applications open 01/10/26, deadline 28/02/27, age limits 35 (bachelor/initial master, bachelor min 19) / 45 (advanced master) on 1 Jan of intake year. Programme deadlines vary/earlier: KU Leuven official https://www.kuleuven.be/scholarships/year/2027-2028/icp-connect-scholarship gives 1 Feb 2027 for its programme (its "28 eligible countries" line conflicts with VLIRUOS's own 25-country list — listing follows VLIRUOS official list and does not claim 28 or any Mali addition, which was not on the official list opened). Never shown apply-able for Pakistan.
- Study-door catalogue-freshness line updated (English + Roman Urdu) for these three. Purpose-first flow, Hajj/Umrah separate page, guest privacy partition, saved data, accounts and updates feed untouched. Guidance only preserved: no agent/partnership/commission/placement/submission, no fees/documents collected, no passport/bank, no guarantee/success %.

## Simplification (22 Dec 2026, owner: complications khatam, simple step by step)
First screen now shows only: short heading + language, Step 1/… + Listen/Help, and the 4 big choices (Study / Job / Visit / Hajj & Umrah). Removed duplicate sticky menu, duplicate Hajj banner, long hero text/pills/scroll button, secondary chips, stuck button and long footer (short guidance-only disclaimer kept). Every other section (My File, Help, all Study/Job/Visit/Hajj pages, Universities, Official Websites, Tools, My applications, Scam Checker, Account, Report, Updates) lives in one "More options" list below the choices; advanced panels stay behind it. In-flow: removed 6-step strip and nested card, Back/Home + Listen/Help one compact row, region cards without repeated text, country page has one clear Continue (funding/questions) with CV scan as secondary, Guide page intro/duplicate summary removed and passport/residence explanation collapsed. Flow unchanged: purpose → region → country (flag theme) → residence → passport → funding (Study) → universities by field → exact sub-field → separate Guide page. No data/source change.

## Popup forms + UI/UX/design/layout/buttons (22 Dec 2026, owner orders)
Detail-entry forms now open in a popup (bottom sheet on phone, centred on desktop, scrolls inside, Close/Escape/backdrop, focus returns, typed data kept because the form stays mounted hidden). Page shows only summary + one big button. Wrapped: country/currency settings, My details profile, Real fees calculator, Full route check, Log in/create account, Scam Checker, Personal Report (4 steps), every Tools Hub tool (tap tool card → popup), Hajj expense calculator. Trust Centre collapsed. Duplicate advanced door/file/tools cards removed (already in More options). Buttons ≥48px, bold, clear press/hover; dialog width fixed; field boxes roomy; phone padding set. Attractive colour/icon purpose cards kept, layout simple. No data/source change.

## To-the-point declutter (22 Dec 2026, owner: "complictions na hon... zara gach mach na ho, to the points just chezay hon")
No data/source/feature removed. Home: hero shrunk to one slim bar ("Apply yourself. No agent." + language), guest banner removed from home (still on My Applications/Account), purpose cards compact with short hints, no subtitle/extra Hajj line, Listen/Help icon-only, thin progress bar. "More" now short labels in a 2-column grid; the 4 advanced panels (My Country, My Details, Fees Calculator, Route Check) are 4 small buttons opening the same popup forms (no summary cards). Footer is one short guidance-only line (duplicate footer language list removed; top selector only, widened so the language name is not truncated on mobile). Secondary pages: compact header bar (Back, Home, short title, language) — no "You are here" or instruction paragraph; page titles shortened to 1-2 words. Flow pages: country/region/question/universities headers compact (flag + name only, no sub-paragraphs), duplicate Change-region/purpose buttons removed (Back/Home remain), residence/passport explanations, choice-trail chips and last-question banner removed, universities intro paragraphs and group hints removed, headings/buttons shortened. Flow unchanged: purpose → region → country (flag theme) → residence → passport → funding (Study) → universities by field → exact sub-field → separate Guide page. Guidance-only/no-agent/no-guarantee preserved in the slim bar + footer line.
Universities-by-field page: duplicate field filter chips removed (sections below are already arranged by field with their own Choose buttons), so routes/universities start right under the heading.

## GitHub public upload (22 Dec 2026, owner: "Public repo banao aur upload karo")
- GitHub account connected: `shahbazkhan162207-source`. No repo named `global-visa-application-system` exists yet (search 22 Dec 2026: only the private `panda-bowl-pos`).
- `create_repository` (public, autoInit false) was attempted with owner approval and GitHub returned **403 "Resource not accessible by integration"** — the Muse GitHub App cannot create a new repository in his personal account. Do not retry creation and do not start any separate gh/PAT auth flow.
- **Owner step needed:** Shahbaz creates an empty **public** repo named `global-visa-application-system` at github.com/new (no README/.gitignore/license), then grants Muse access to it via https://github.com/apps/meta-muse-ai/installations/new (select that repository), then says it is done. After that, push the prepared snapshot in one commit to `main`.
- Prepared clean snapshot: `~/workspace/github-upload/global-visa-application-system/` (50 UTF-8 files, ~2.24 MB) with NUL-delimited manifest at `~/workspace/github-upload/global-visa-application-system.paths`. Push command: `github push-files --owner shahbazkhan162207-source --repo global-visa-application-system --branch main --message "Initial public release: Global Visa Application System" --source-dir ~/workspace/github-upload/global-visa-application-system --paths-file ~/workspace/github-upload/global-visa-application-system.paths`. Before pushing, re-check the repo is still empty (or reconcile), refresh the snapshot from the artifact if source changed since 22 Dec 2026, and after confirmed success write the sync record to `~/workspace/github-upload/global-visa-application-system.muse-github-snapshot-sync.json`.
- Snapshot contents: `README.md`, `.gitignore`, sanitized `package.json` (registry versions; local `file:` paths and overrides removed), `space.json`, `tsconfig.base.json`, `client/` (index, build, tsconfig, all `src/`), `server/` (tsconfig, all `src/`), `drizzle/` (9 migrations + journal). Same `README.md`/`.gitignore` also added to the artifact root.
- Deliberately excluded from the public repo: `app.db*` and any user/account data, `node_modules/`, build output, `audits/`, `.harness/`, `TEST-samples/` (binary), `icon.webp` (binary — snapshot push is UTF-8 only), `DATA-PLAN.md` and `AGENTS.md` (internal notes), `bun.lock`/`bunfig.toml` (local machine paths). Secret scan of the snapshot (private keys, GitHub/OpenAI/AWS tokens, local paths, owner name) was clean; the only emails/numbers in source are placeholders (`you@example.com`, `0300-1234567`, `35202-1234567-1`) and two official HBKU staff emails already shown in the app.
- No open-source license was added (owner did not choose one); README states all rights reserved. App UI unchanged — no GitHub link added, per the owner's to-the-point/no-gach-mach order.

## GitHub Pages live system (22 Dec 2026, owner: "github sy banou na" — Pages link showed only README)
- Repo now exists and Pages is on, but with no root index.html Pages rendered README.md. Fix: root `index.html` = complete built client inlined into one file (`scripts/build-github-pages.mjs` regenerates it from client/dist) + `.nojekyll`, so https://shahbazkhan162207-source.github.io/global-visa-application-system/ opens the full system.
- Static-host mode (`client/src/local-api.ts`, wired via custom fetch in `client/src/api.ts`): on *.github.io (or when ./actions is plainly absent) the same action contract runs in the visitor's browser. Account + saved data in localStorage on that device only, same hashing/masking/lockout rules as server auth; guests see no personal data. In the Muse space the real server answers first — behaviour unchanged.
- Universities: browser fetches the same Hipo directory URL already recorded above (raw.githubusercontent.com, CORS-open; verified 22 Dec 2026: 10,278 institutions / 201 countries). Official updates on Pages: fixed official watchlist as direct links with honest note (no fake NEW/CHANGED/CLOSED — browsers cannot read most gov pages due to CORS). Related research on Pages: matches from the verified in-app catalogue, labelled as catalogue matches with last-checked dates. No new external source added.

## Shift 22 Dec 2026 (13:10 PKT) — Brunei BDGS, TaiwanICDF, Romania MFA re-verification + field-only filter
- **Brunei BDGS 2027/28 — existing listing `brunei-bdgs` updated, status open (listed + portal login live), deadline field null, lastChecked 22 Dec 2026.** Official https://www.mfa.gov.bn/Pages/Scholarship.aspx (checked 22 Dec 2026): item 1 lists "THE GOVERNMENT OF BRUNEI DARUSSALAM SCHOLARSHIP FOR FOREIGN STUDENTS TENABLE IN BRUNEI DARUSSALAM (BDGS) ACADEMIC SESSION 2027/2028", linking to the official portal https://apps.katalyst.gov.bn/mfa/BDGS-V3/loginApplicant (public page: 2027/2028 title, Applicant Login, email + OTP; detailed pages redirect to login). NOT stated on any public official page checked, therefore NOT claimed: opening date, closing date/time/timezone (aggregator 15 Feb 2027 23:59 Brunei time not presented as confirmed), participating institutions count/names (secondary sources conflict 5 vs 6 incl. JPMC/JCHS), age limits, English thresholds, BND benefit figures, Pakistan-specific eligibility or permanent-resident exclusion, separate institution-application rule. Older official page https://www.mfa.gov.bn/pages/online-bdgs2.aspx still shows the 2025/2026 cycle (Diploma/Bachelor/Master, UBD/UNISSA/UTB/KUPU SB/Politeknik Brunei, July/August 2025 start) and is explicitly not evidence for 2027/2028. A swissuniversities.ch reproduction (six institutions, BND figures, 15.02.2027) is not Brunei MFA and was not used. `requirements.ts` Brunei entry replaced the same way: English/age/documents "confirm inside official portal", verified:false, source MFA scholarship page, checked 22 Dec 2026.
- **TaiwanICDF 2027 — existing listing `taiwan-icdf-not-open` updated, status not-open-pakistan, scholarship:false, deadline field 2027-03-15 labelled eligible-country closing only, lastChecked 22 Dec 2026.** Official guidebook https://www.icdf.org.tw/wSite/DownloadFile?type=attach&file=f1796733757690.pdf&realname=2027+TaiwanICDF+Scholarship+Application+Guidebook_v2.pdf (checked 22 Dec 2026): application period 1 December 2026–15 March 2027; selected English-taught Bachelor/Master/PhD programmes; exactly 52 beneficiary countries in seven regions — Pakistan is NOT listed (Bangladesh and Nigeria also absent); Bachelor's only for diplomatic allies marked *; 35 programmes; applicants apply both to TaiwanICDF and separately to the chosen university (deadlines may differ); final eligibility confirmed in the official 2027 announcement; coverage categories tuition/approved fees, monthly living allowance by level, accommodation, insurance, eligible airfare — no monthly amount printed, none claimed; spouse/children costs not covered. Listing title/funding warn NOT OPEN TO PAKISTAN and that some aggregators wrongly claim Pakistan is eligible; never shown apply-able.
- **Romania MFA Scholarship — existing listing `romania-mfa` updated, status closed → upcoming, deadline field null, lastChecked 22 Dec 2026.** Official https://www.mae.ro/en/node/10251 , https://studyinromania.gov.ro/mfa_2026-2027 and https://scholarships.studyinromania.gov.ro/scholarship-about (checked 22 Dec 2026): only the 2026/27 cycle is shown (applications 16 February–31 March 2026, closed; results around 15 July 2026); no 2027/28 call announced — February–March 2027 labelled expected annual pattern only, never a confirmed date. Eligible: foreign citizens of all non-EU countries with official exceptions (Romanian origin/historical communities, protection in Romania, stateless residents of Romania, diplomatic/consular/international-organisation staff and families in Romania, existing Romanian state scholarship holders same cycle); Pakistan is non-EU and not in the exception list (explained as logic, no Pakistan-specific announcement claimed). Average at least 7/10 or "Good"; Bachelor 3–6 years, Master 1/1.5/2 years, PhD 4 years; Bachelor/Master Romanian only with preparatory year for non-Romanian speakers (official exemptions aside); PhD may be English/other doctoral-school language, needs tutor's written agreement before applying + admission interview; all fields except Medicine, Dental Medicine, Pharmacy (medicalNote added); apostille/authentication, diploma + valid passport at application; online only via scholarships.studyinromania.gov.ro. Official facilities: fee exemptions, financed tuition (preparatory + degree, one cycle), monthly scholarship, dormitory within subsidy subject to places — monthly amount not stated officially, previous €65–85 claim removed, no stipend figure claimed.
- **Field-only filter (owner order 22 Dec 2026: "jab hum field select karte hain to sirf usi field ki related universities show honi chahiye, saari nahi").** New helpers in `client/src/field-groups.tsx`: exact sub-field → verified field labels (`SUBFIELD_LABELS`, e.g. Dentist → Dentistry (BDS / DDS), AI → Artificial Intelligence), `listingMatchesFieldSelection` (verified labels only; "All subjects"/broad tags never count for an exact sub-field), `directoryMatchesFieldSelection` (directory universities match only on field words in their own name; general universities hidden once a field is selected; exact sub-field needs the sub-field word in the name, e.g. "Dental"), `groupIdForFieldLabel`. Applied in: Easy Start `studyResults()` (hard filter — destination/funding score can no longer resurrect other fields; honest empty roadmap names the field), Guide page `DestinationSpotlight` (receives answers.field/subfield; headings/counts/empty states say "only your field"; directory search term follows the field), Global Universities page (verified filter exact-label only, "All subjects" leak removed and dropped from field options; directory results filtered to the same field). Pre-selection universities-by-field screen (where the user chooses the field) intentionally still shows field sections; after choosing, only that field shows. Directory grouping remains name-based and labelled as such — never claimed as proof a university offers the exact programme. Guidance-only rules, purpose-first flow, Hajj/Umrah separation untouched.
- **Study level question (owner order 22 Dec 2026: "jab study ka poochain to saath yeh bhi ho konsa BS, MS ya jo jo bhi hote hain") — supersedes the earlier no-degree-selection rule.** Easy Start Study flow now asks level after exact sub-field (All Fields goes straight to level): Diploma/Certificate, Bachelor/BS (incl. MBBS/BDS/PharmD/LLB), Master/MS (incl. MBA/MPhil), PhD/Doctorate, Foundation/Language/Preparatory, All levels. `listingMatchesLevel` in `field-groups.tsx` hard-filters verified routes by the level stated in the catalogue (applied in Easy Start results, Guide-page spotlight, and the Global Universities verified-route level filter, which gained Diploma/Foundation options). Field + level combine: only routes matching both show; honest empty state names field · level. Directory universities state no level, so they are never claimed to offer the chosen level — Guide text says only the official programme page proves it.

## Expansion 22 Dec 2026 (Business, Family/Spouse, Medical, Transit + Hajj/Umrah professional help + hotels)
Owner orders: add more categories and improve them before sharing; everything professional; Hajj/Umrah stays a separate side page; hotels with names/distance/charges; after choosing a university/option show its requirements, let the user add documents there (optional), make a professional file and tell what is missing then — not at the start; Back goes step by step with selections preserved, Home stays separate. Guidance only throughout: no booking/payment/submission, no fee/document collection, documents stay on the user's device, no visa/seat/permit guarantee or success percentage.

### New categories (checked 22 Dec 2026, official pages)
- UK Standard Visitor (business/medical/family visit, £135 up to 6 months, permitted business activities, private medical proof): https://www.gov.uk/standard-visitor/print
- UK Family visa (live >6 months, £2,064 + healthcare surcharge, partner income usually £29,000, dependant route if sponsor on work/student visa): https://www.gov.uk/uk-family-visa
- UK Transit (Direct Airside vs Visitor in Transit £74.50, leave within 48h, decision usually 3 weeks): https://www.gov.uk/transit-visa/print
- Canada transit visa (fee-exempt, <48h, onward proof): https://www.canada.ca/en/immigration-refugees-citizenship/corporate/publications-manuals/operational-bulletins-manuals/temporary-residents/foreign-workers/unique-situations/transit-visa.html
- Canada family class + Super Visa notes: https://www.canada.ca/en/immigration-refugees-citizenship/corporate/publications-manuals/operational-bulletins-manuals/permanent-residence/non-economic-classes/family-class-persons.html
- USA categories B-1/B-2/C: https://travel.state.gov/content/travel/en/us-visas/visa-information-resources/all-visa-categories.html
- USA family immigration (I-130, sponsor rules): https://travel.state.gov/content/travel/en/us-visas/immigrate/family-immigration.html
- Schengen short-stay (90/180, business/family/medical/transit, €30,000 insurance): https://www.exteriores.gob.es/Consulados/losangeles/en/ServiciosConsulares/Paginas/Consular/Visados-Schengen.aspx
- Schengen airport transit Type A (Pakistan on all-Schengen list, exemptions): https://vm.ee/en/consular-visa-and-travel-information/visa-information/application-schengen-visa
- India Medical + Medical Attendant (max 2 attendants, registration >180 days): https://www.indiaingreece.gov.in/page/medical-and-medical-attendant-visa/ (official Embassy of India example; users apply via own Indian mission, e-Medical eligibility not assumed)
- UAE business-exploration visit visa (60/90/120 days, no sponsor, solvency/guarantee may apply; fees verified on u.ae/ICP/GDRFA, secondary fee figures not shown as official): https://u.ae/en/information-and-services/visa-and-emirates-id/Apply-and-track-visa/where-to-apply-for-entry-permits-or-visas
- Existing verified GUIDES (UK/US/Canada/Schengen/UAE etc., checked 16–17 Dec 2026) reused for other destinations; destinations without a verified guide get an honest no-invented-fee/link roadmap.

### Hajj/Umrah hotels — names, distance, charges (checked 22 Dec 2026)
Nightly prices are dated listing snapshots, never live quotes; package prices are operator-listed examples per person, labelled as such, no endorsement/ranking, no booking by us.
- Makkah premium listings (Fairmont Clock Royal Tower ≈$303, Swissôtel Makkah ≈$274, Mövenpick Hajar ≈$252, Swissôtel Al Maqam ≈$250; price data 17 Dec 2026): https://www.hotelscombined.com/Place/Makkah_Province.htm
- Makkah Hotel ≈$216, Dar Al Tawhid ≈$374 (19 Nov 2026): https://www.hotelscombined.com/Place/Mecca-Design-Hotels.Hde.7523.ksp
- Madinah distances/from-prices (Anwar Al Madinah Mövenpick 150m from SAR 707; Pullman Zamzam 180m from SAR 507; checked Nov 2026): https://medina.city/hotels?stars=5&max=800
- Madinah listings (Anwar ≈$228, Pullman Zamzam ≈$167; 17 Dec 2026): https://www.hotelscombined.com/Place/Medinah.htm
- Dallah Taibah ≈$137 (26 Nov 2026): https://www.hotelscombined.com/Place/Al_Masjid_Al_Nabawi.htm
- Taiba Front ≈$141 (13 Dec 2026): https://www.hotelscombined.com/Place/Al_Madinah_Province.htm
- Sofitel Shahd Al Madinah ≈SAR 860/$230, Anwar ≈SAR 575, Pullman Zamzam ≈SAR 470 (Sep–Nov 2026 listings): https://easynusuk.com/articles/madinah-hotels-nabawi/
- Pakistan Umrah package hotel names/distances/per-person prices (examples only): https://tripplannerpk.com/blog/21-days-umrah-package-prices-pakistan-2026 · https://alafaqtravels.com/news/umrah-package-from-islamabad (prices as listed 1 Nov 2026) · https://alehramtravels.com/umrah-packages/21-days-umrah-packages-from-islamabad/
- Hajj/Umrah additions: My Plan (3 taps), hotel directory with search/city/level filters + sharing explainer, before-you-pay operator check with verdict, preparation checklist ticks saved only on the user's device (localStorage) with clear/reset. Official Hajj/Umrah facts unchanged from 17–21 Dec 2026 checks (MoRA reopening, Umrah 1448 deadlines, Nusuk free permits).

### Chosen-option requirements & file (all categories)
After step-by-step selection, each Guide option has an optional "I choose this" action. Only then: that option's requirements, document checklist with per-item add-from-phone (file names only in page state; documents never leave the device), live missing-items list, downloadable file summary, and File Builder for one professional PDF. Back is step-by-step everywhere in Easy Start and from the Guide page back to the last question with selections preserved; Home is a separate button.

## Languages expansion (22 Dec 2026)
Owner order: German, Japanese, Chinese and the other main languages.
Added de, ja, zh (Simplified), ko, it, pt, ru, fa (RTL), th, vi, tl in
client/src/i18n-main.ts — core easy-flow/buttons/help/errors translated;
long catalogue details stay verified English under the honest banner;
not native-speaker certified. Total 25 languages.

## Full process with links (22 Dec 2026)
Owner order: Business select karein to poora process links ke saath.
client/src/process-steps.tsx: per-category step-by-step process
(where/what/documents/fees + official links) for Business, Family,
Medical, Transit, Study, Work, Visit, Hajj — shown in Guide and on
each category page. Links reuse already-verified official URLs.

## Process fees/time research (22 Dec 2026)
UK Standard Visitor: £135, apply max 3 months before travel, decision
usually within 3 weeks (GOV.UK figures summarised in checked secondary
guides; official link in steps). Schengen: €90 adults / €45 age 6-11,
apply 6 months to 15 days before, decision 15 calendar days up to 45
(EU Visa Code). Shown as fee/time chips per step with verify warning.

## Catalogue batch 22 Dec 2026 (17:08 PKT shift): GKS / MIS / Erasmus Mundus
All three already existed — updated in place, no duplicates.
- Korea GKS (gks-korea): official Study in Korea GKS page checked 22 Dec
  2026 — benefits airfare/language fees/tuition/monthly allowances (no
  amounts on official page, none claimed); graduate pattern announcement
  Feb, applications Feb–Mar; no 2027 graduate guidelines published yet =
  UPCOMING/not announced; Undergraduate 2027 Embassy Track CLOSED
  30 Sep 2026 (Korean Embassy Pakistan notice, prior check). Added
  one-track-only warning (Embassy OR University, never both). Listing URL
  now the official GKS page:
  https://www.studyinkorea.go.kr/ko/plan/scholarship.do?tab=gks-tab1-2
- Malaysia MIS (mis-malaysia): official MOHE portal checked 22 Dec 2026 —
  2026/2027 application CLOSED, status/offer checking 08 Oct–31 Dec 2026;
  2027/2028 not announced = UPCOMING. Removed unverified RM1,500/month +
  24-institutions claim (not on official portal page). Aggregator
  April 2027 deadline flagged unconfirmed.
  https://biasiswa.mohe.gov.my/INTER/index.php
- Erasmus Mundus Joint Masters (erasmus-mundus): official European
  Commission student page re-checked 22 Dec 2026 — worldwide incl.
  Pakistan, apply Oct–Jan pattern direct to consortium, per-programme
  deadlines, scholarships may not exist in every programme. Added clear
  warning: 16 Feb 2027 = institutional grant call for universities to run
  programmes, NOT a student deadline (never shown as student deadline;
  deadline field stays null).
  https://erasmus-plus.ec.europa.eu/opportunities/individuals/students/erasmus-mundus-joint-masters

## Catalogue batch 22 Dec 2026 (21:08 PKT shift): Italy MAECI / Netherlands NL / Austria Ernst Mach
- Italy MAECI (maeci-italy, existed — updated, no duplicate; also fixed missing
  status: now status not-open-pakistan + scholarship false so it can never show
  as an open scholarship): official MAECI 2026/27 call PDF (esteri.it) checked
  22 Dec 2026 — deadline 26 Mar 2026, €10,800/9 months in 3 instalments for
  eligible countries only, selection by citizenship, list on Study in Italy
  portal; Pakistan NOT on 2026/27 list (prior-cycle presence = old posts/agents
  warning), 2027/28 call/list not announced on official portal at check.
  https://studyinitaly.esteri.it/ListaBandi
  https://iicberlino.esteri.it/wp-content/uploads/2026/03/BORSE-DI-STUDIO-ORDINARIE-E-ITALOFONIA-A.A.-2026-2027_A03.pdf
- Italy DSU (italy-self-funded, existed): clarified DSU is a separate
  income-based regional route, per-region/university call, no single national
  amount/date claimed (secondary Jul–Sep 2026 closing claim NOT published —
  not verified on an official regional page this shift).
- Netherlands NL Scholarship (nl-scholarship-netherlands, NEW): official
  Study in NL checked 22 Dec 2026 — 2027/28 OPEN, €5,000 first year only,
  explicitly not full tuition, non-EEA, full-time Bachelor/Master at
  participating institutions, no central deadline/form (per-institution
  closing dates). Secondary per-university dates (Radboud/Twente/Wageningen/
  Utrecht amounts) NOT published — not verified on those university pages
  this shift; general check-your-institution wording used.
  https://www.studyinnl.org/finances/nl-scholarship
- Austria Ernst Mach (NEW, tracks separate): official OeAD overview + 2027/28
  news + FAQs checked 22 Dec 2026. Worldwide CLOSED 1 Dec 2026 23:59 CET
  (brought forward; old-guide 1 Feb 2027 warning), 1–9 months, age 35, all
  countries except Austria. Fachhochschule OPEN to 1 Feb 2027 23:59 CET,
  non-European Bachelor (4+ semesters)/Master, 4–10 months, host acceptance
  first. Follow-Up OPEN to 1 Feb 2027, former OeAD holders only, 1–3 months,
  age 45, 3-year gap. ASEA-UNINET separate not-open-pakistan warning (only
  Indonesia/Malaysia/Philippines/Thailand/Vietnam). Not full-degree (except
  ASEA PhD, not for Pakistan). Monthly amount NOT published — secondary
  €1,300 not stated on official OeAD overview pages checked (grants.at call
  holds the rate); own-funds warning from OeAD FAQ included instead.
  https://oead.at/en/study-research-teaching/overview-grants-and-scholarships/ernst-mach-grant#c16454
  https://oead.at/en/news/article/2026/09/oead-scholarship-programmes-and-further-grants-to-austria-for-2027-28

## Shift 23 Dec 2026 (01:08 PKT) — Study flow order fix + Fulbright / Chevening / DAAD EPOS
- **Study flow order fixed** (Shahbaz orders 22 Dec): purpose -> region -> country (flag-theme page) -> residence/passport -> funding -> field -> exact sub-field -> level (Diploma/Certificate, Bachelor/BS, Master/MS, PhD/Doctorate, Foundation/Language/Preparatory, All levels) -> ONLY THEN Guide with universities/routes filtered by country+funding+field+exact sub-field+level. The all-fields universities page that opened right after funding (before field/level) was removed entirely; the redundant late Study country question was removed (country is chosen before funding). One consistent Study step total (8) from screen 1 — no 7->10->9 jump. Country search placeholder shortened to "Search country…" (all languages). Directory universities keep name-word filtering disclosure; general/other-field universities hidden when a field is selected; honest empty states; directory level = confirm on official site. Discount never labelled fully funded. No new external source.
- **Fulbright Pakistan (USEFP)** re-verified 23 Dec 2026 on official https://www.usefp.org/scholarships/fulbright-degree-FAQ.cfm : deadline stated "Applications must be submitted online by April 1, 2026" (2027 cycle CLOSED), "In 2027, USEFP hopes to award 100 Fulbright scholarships", GRE required for all, minimum 145 on each section, taken before deadline, 16 years education Master / 18 PhD, all disciplines except clinical medicine, return to Pakistan within 30 days + minimum 2-year residency, free to apply. Next (2028) cycle not announced on that page. Listing status closed, lastChecked 23 Dec 2026; requirements source link corrected from a non-official guide to the official USEFP FAQ.
- **Chevening Pakistan** re-verified 23 Dec 2026 on official https://www.chevening.org/scholarship/pakistan/ ("Applications for 2027-2028 Chevening Scholarships are now closed", keep an eye on channels), official eligibility criteria (2,800 hours / 2 years work experience after undergraduate degree, undergraduate finished at least 2 years before application deadline, 3 eligible UK courses, return home at least 2 years) and official timeline https://www.chevening.org/scholarships/application-timeline/ (applications close October 2026; current cycle unconditional-offer deadline 17:00 BST 8 July 2027; studies Sep/Oct 2027). Master only. Next round not announced. Listing status closed, lastChecked 23 Dec 2026; requirements source link corrected to the official Chevening Pakistan page.
- **DAAD EPOS Germany** checked 23 Dec 2026: official DAAD pages (EPOS https://www2.daad.de/deutschland/stipendium/datenbank/en/21148-scholarship-database?detail=50076777 and DAAD Pakistan https://www.daad.pk/en/find-funding/daad-scholarship-programmes-for-pakistan/ ) currently serve only the official incident notice — DAAD IT systems hit by a cyberattack on 17 Dec 2026, affected sites/portals offline over the New Year period, DAAD application system shut (no submissions currently), application deadlines expiring by 10 January will be extended, details to follow on that page (notice status 21 Dec 2026). EPOS facts kept from the 21 Dec 2026 official check (per-course deadlines on the 2027/2028 course list, apply directly to the course not DAAD, €992 graduates / €1,300 doctoral, €1,400 from Feb 2026, at least 2 years' related professional experience) and now explicitly flagged "could not be re-opened 23 Dec — re-confirm when DAAD is back"; official DAAD database entries showing selection decision March 2027 / funding from 1 October 2027 for some EPOS entries noted as per-course, never one central deadline. Pakistan on the official eligible-countries list could NOT be re-verified today because that list is offline with DAAD — listing says confirm on the official list when DAAD returns (aggregator copies not relied on). Both DAAD listings lastChecked 23 Dec 2026.
- Guidance only preserved: no agent/commission/placement/submission, no fees/documents collected, no passport/bank, no guarantee/success %. Hajj/Umrah separate side page untouched; first screen unchanged (no clutter added); user data/accounts/privacy partition untouched.

## Shift 23 Dec 2026 (05:08 PKT) — Stipendium Hungaricum / Erasmus Mundus / Romania MFA
- **Stipendium Hungaricum 2027/28 (OPEN, status open, deadline 2027-01-15)**
  re-verified 23 Dec 2026 on official announcement + both Calls:
  Hungarian portal complete application by 15 Jan 2027 2 p.m. CET (6 p.m.
  PKT); bachelor/master/one-tier/doctoral; Pakistan listed sending
  partner; stipend HUF 43,700/month (BA/MA/one-tier), doctoral
  HUF 140,000 -> 180,000, dormitory or HUF 40,000/month, medical +
  supplementary insurance up to HUF 65,000/year; contribution-not-full-
  living-costs warning; Hungarian dual citizens/stateless/refugees not
  eligible; born after 31 Aug 2009 not eligible (except Dance);
  nomination lists by 28 Feb 2027; up to two choices.
  https://stipendiumhungaricum.hu/news/apply-for-the-2027-2028-stipendium-hungaricum-scholarship-programme/
  https://stipendiumhungaricum.hu/wp-content/uploads/2026/12/BA_MA_OTM_Call_for_Applications_2027_28.pdf
  https://stipendiumhungaricum.hu/wp-content/uploads/2026/12/PhD_Call_for_Applications_2027_28.pdf
  HEC: official HEC How-to-Apply page checked 23 Dec 2026 still shows
  2026-27 cycle (HEC portal closed 15 Jan 2026 1600 PKT) — both-portals
  mandatory + nominations routed through HEC confirmed there, but NO
  official 2027/28 HEC closing time found on hec.gov.pk, so secondary
  "15 Jan 2027 4 p.m. PKT" claims were NOT published as confirmed;
  listing says confirm on hec.gov.pk, may close earlier, finish both
  portals well before 15 Jan. Secondary "deadline extended to 1 Feb
  2027" claim also NOT published — not on official announcement/Calls
  checked today.
  https://www.hec.gov.pk/english/scholarshipsgrants/lao/shsp/Pages/How-to-Apply.aspx
- **Erasmus Mundus Joint Masters (per-programme, deadline null)**
  re-verified 23 Dec 2026 on official EC student + organisations pages:
  worldwide incl. Pakistan, apply direct to consortium, no central
  deadline/form, mostly Oct-Jan (many 2027 scholarship deadlines
  Dec 2026-Feb 2027 per programme), bachelor or final year graduating
  before start, 1-2 years, full scholarships cover participation costs
  + travel/visa/living contribution, EU scholarship €1,400/month max
  24 months. Warning kept/strengthened: some catalogue programmes'
  funding ended — confirm 2027 scholarship places on programme's own
  site; 16 Feb 2027 institutional date is NOT a student deadline.
  https://erasmus-plus.ec.europa.eu/opportunities/individuals/students/erasmus-mundus-joint-masters
  https://erasmus-plus.ec.europa.eu/opportunities/organisations/cooperation-among-organisations-and-institutions/erasmus-mundus-joint-masters
- **Romania MFA (UPCOMING, status upcoming, deadline null)** re-checked
  23 Dec 2026: official mae.ro + Study in Romania MFA 2026-2027 pages
  still show only 2026/27 (16 Feb-31 Mar 2026 CLOSED, results ~15 Jul
  2026); 2027/28 NOT announced, Feb-Mar pattern labelled past pattern
  only, never a confirmed deadline. Non-EU incl. Pakistan, BS/MS/PhD,
  Medicine/Dental Medicine/Pharmacy excluded, average at least 7/10,
  Romanian-only Bachelor/Master + preparatory year, online only via
  scholarships.studyinromania.gov.ro, monthly amount still not stated
  officially so no figure claimed.
  https://www.mae.ro/en/node/10251
  https://studyinromania.gov.ro/mfa_2026-2027
- Catalogue freshness note (doors.tsx, EN + Roman Urdu) updated to move
  these three to the 23 Dec 2026 group. Guidance only preserved; first
  screen / Study flow / Hajj side page / guest privacy untouched; no
  user data changed.
- **Mobile 390px full-path test 23 Dec 2026 (this shift):** all 8 categories
  walked end to end in the probe (Study/Job/Visit/Hajj & Umrah + Business/
  Family/Medical/Transit via More visa types; Europe→Germany, Pakistan
  passport/residence, questions, Guide). First screen = Step 1, 4 big
  buttons + More visa types only; Back step-by-step with answers preserved
  ([pressed]); requirements panel only after "I choose this"; Guides show
  official link + fee/cost + time/last date (e.g. Schengen €90, ~15 days;
  Hajj Rs 1,200,000/1,300,000 official, reopened 21 Dec 2026 FCFS); Hajj
  side page shows hotel names, Haram distance, charges, room sharing.
  No overflow/console errors/demo buttons/guidance-only violations found.
  Bugs fixed: in-flow Home button could do nothing when the remount nonce
  (Date.now()) did not change — nonce now always increments (App.tsx);
  English Study step had Roman Urdu mixed in and "panel above"/"Fees
  above" wording corrected (process-steps.tsx). No saved data touched.

## Shift 23 Dec 2026 (13:09 PKT) — Family long-term Guide fix + DAAD scam warning
- **Family/Spouse long-term fix**: Guide main card for "Live together
  long-term" / "Parents' long stay" no longer falls through to the
  Schengen short-stay (Type C) or generic visitor card. Germany =
  family reunification (Make it in Germany, official; spouse 18+,
  residence permit/settlement/EU Blue Card sponsor, health insurance +
  resources, Consular Services Portal/embassy entry visa then residence
  permit; visa fee €75 and residence-permit fees up to €100 from the
  official Make it in Germany family-reunification overview, Jan 2026;
  parents/parents-in-law only limited cases e.g. sponsor permit first
  issued after 1 Mar 2024). Other Schengen/EU = EU family reunification
  (European Commission EU Immigration Portal: sponsor residence permit
  ≥1 year + reasonable prospects, spouse/minor children, dependent
  parents/partner only where national rules allow, accommodation/health
  insurance/stable income/integration may be required; 25 of 27 EU
  countries, Denmark/Ireland excluded — Denmark card says so; fee/time
  = check official national page, not invented). Other destinations =
  honest long-term family/spouse residence-route card (not visitor),
  fee/time check official page. UK family visa and Canada family class
  re-verified 23 Dec 2026; short-visit cards unchanged. Requirements/
  missing only after choosing an option; Back/Home unchanged.
  https://www.make-it-in-germany.com/en/visa-recognition/family-reunification/spouses-joining-non-eu-citizens/print
  https://www.make-it-in-germany.com/fileadmin/1_Rebrush_2022/a_Fachkraefte/PDF-Dateien/3_Visum_u_Aufenthalt/Visagrafik_EN/Visum_Familiennachzug_EN.pdf
  https://home-affairs.ec.europa.eu/policies/migration-and-asylum/eu-immigration-portal/already-eu_en
  https://www.gov.uk/uk-family-visa
  https://www.canada.ca/en/immigration-refugees-citizenship/corporate/publications-manuals/operational-bulletins-manuals/permanent-residence/non-economic-classes/family-class-persons.html
- **DAAD scam warning + portal status** verified 23 Dec 2026 on the
  official DAAD interim page (status 21 Dec 2026): cyberattack 17 Dec,
  affected websites/systems offline over the turn of the year, DAAD
  application system offline (no applications can currently be
  submitted), portal communication unavailable, application deadlines
  falling before 10 January will be extended (further details on that
  page). Warning added to both DAAD listings and the Scam Checker:
  suspicious/fake DAAD emails, never disclose bank details or passwords,
  do not open/click suspicious emails, only official DAAD
  website/portal. Wording corrected from "expiring by 10 January" to
  the official English "falling before 10 January".
  https://www.daad-interim.de/en/
- Guidance only preserved; first screen unchanged; no saved data touched.

## Shift 23 Dec 2026 (17:09 PKT) — Feb-deadline batch re-verified official
- **HBKU** (hbku.edu.qa graduate admissions + scholarship guidelines,
  re-checked 23 Dec 2026): international graduate deadline 1 Feb 2027;
  15 Mar 2027 is Qatari/resident funding only, not international.
  Waivers: PhD 100%, STEM MS 75%, SHAPE MS/MA + J.D. 60%, LL.M./MS
  Economics/certificates 0% (Master's partial — not fully funded).
  International stipends (selected RA/TA only, not guaranteed): PhD
  QAR 9,000/mo 45 months, Master's QAR 7,000/mo 21 months. NEW detail:
  housing NOT paid by HBKU (from stipend/personal funds), no separate
  meal plan, one round-trip airfare for international students, no
  separate scholarship form (considered during admissions).
  https://www.hbku.edu.qa/en/graduate-admissions
  https://www.hbku.edu.qa/en/scholarship
- **Qatar University Fall 2027 graduate** (qu.edu.qa announcement +
  Graduate Admissions/Graduate Scholarships + Apply pages, re-checked
  23 Dec 2026): opened 1 Dec 2026, deadline Sun 28 Feb 2027 (admission
  + student visa + all documents), originals incl. transcripts by
  21 Apr 2027, decisions 2 May 2027. Three categories; international =
  Full Scholarship Package only (full waiver + stipend QAR 6,000/mo
  Master's / QAR 10,000/mo PhD non-employed full-time + QAR 4,000/mo
  housing + airfare + healthcare); PhD 100% and Master's 50% waivers
  are Qatari/Qatar-resident only. Designated programmes only (Master's:
  Public Health, Nutrition, Biomedical Sciences, Pharmacy, Computing,
  Materials Science & Technology; PhD: Health Sciences, Biological &
  Environmental Sciences, Computer Science, Computer Engineering,
  Electrical Engineering, Civil Engineering). No separate scholarship
  form — departments nominate finally-admitted students through the
  admission application; admission does not guarantee a scholarship.
  Graduate application fee QR 350 non-refundable.
  https://www.qu.edu.qa/en-us/newsroom/newsdetails/33938
  https://www.qu.edu.qa/en-us/students/admission/graduate#graduate-scholarships
  https://www.qu.edu.qa/en-us/students/admission/apply
- **Austria Ernst Mach** (oead.at overview + FH FAQ, re-checked
  23 Dec 2026): Worldwide CLOSED 1 Dec 2026 (Sep–1 Dec window; old
  1 Feb guides wrong); Fachhochschule OPEN to 1 Feb 2027 23:59 CET,
  4–10 months exchange/free-mover stay at a University of Applied
  Sciences, NOT a full degree, age 35, Bachelor's 4+ semesters, home
  university must recognise ≥16 ECTS; Follow-Up OPEN to 1 Feb 2027,
  former OeAD holders only (postdocs/lecturers, 3+ years since last
  stay, age 45). Supplementary-grant warning confirmed in official
  FAQ (rate may not cover all expenses, living costs higher than the
  grant, own funds required). EUR 1,300/month NOT confirmed on the
  official OeAD overview/FAQ pages and grants.at call text did not
  load in text fetch, so no amount is claimed — check-official wording
  kept. ASEA-UNINET not open to Pakistan (unchanged).
  https://oead.at/en/study-research-teaching/overview-grants-and-scholarships/ernst-mach-grant
  https://oead.at/en/study-research-teaching/overview-grants-and-scholarships/ernst-mach-grant/faq-ernst-mach-grant-fachhochschule
- Guidance only preserved; first screen unchanged; no saved data touched.
- Compare rotation (23 Dec 2026 21:08 PKT): pattern only (wishlist +
  side-by-side tuition/deadline/English, fee+time upfront) — no
  branding/content copied, no new external source. Compare already
  existed on Study/Work/Visit doors + Hajj page; completed it on the
  Guide results and Saved/shortlist (tick up to 3; rows: country,
  funding type, deadline + days-left chip, fee, IELTS/English,
  level/field, official link; unknown = "Check official page").
  One shared chip rule (compare.tsx): passed/closed = CLOSED,
  1–30 days = Closing soon, deadline day = today, else days left,
  no verified date = Check official page. Guide cards + spotlight
  route cards + Saved rows show the chip; first screen unchanged;
  guidance only, no ranking/guarantee, saved data untouched.

## Shift 24 Dec 2026 (01:08 PKT) — Stipendium Hungaricum deadline extension
- **CHANGED, official-source verified 24 Dec 2026:** Stipendium
  Hungaricum 2027/2028 application deadline extended from
  15 January 2027 to **1 February 2027** (official news dated
  22 December 2026, opened and read this shift). The news states
  no closing time, so the old 2 p.m. CET claim was removed
  everywhere. Main website stipendiumhungaricum.hu temporarily
  unavailable 23 December 2026 to 4 January 2027; application
  platform https://apply.stipendiumhungaricum.hu/ stays accessible.
  https://stipendiumhungaricum.hu/news/application-deadline-extended-to-1-february-2027-important-updates-for-applicants/
- Updated everywhere: catalogue listing (deadline 2027-02-01,
  deadlineNote/steps/url/source/lastChecked 24 Dec 2026), fee-route
  note, doors catalogue-freshness text (EN + Roman Urdu), tools
  country-compare Hungary row, Official Updates watchlist wording
  (server actions + local-api GitHub Pages seed). Guide cards,
  compare table, days-left chip and Personal Report already read
  the catalogue deadline live (39 days left on 24 Dec 2026, so no
  "Closing soon" under the 30-day rule). Saved/deadline alerts now
  resolve the catalogue's current deadline for study rows
  (display, sort, calendar download, chip) so old saved rows never
  show the stale 15 Jan date.
- Pakistan warning kept: nominations routed through HEC, both
  portals mandatory; HEC site still shows the previous cycle, so
  the HEC 2027/2028 portal deadline is not yet confirmed — users
  told to check scholarship.hec.gov.pk / HEC announcements and not
  assume the HEC date moved to 1 February.
- Guidance only preserved; first screen unchanged; no saved or
  personal data touched.

## Shift 24 Dec 2026 (05:08 PKT) — nearest January deadlines safety batch (KAUST / CSC-HEC / Eiffel / ADB-JSP-APU)
All four re-verified 24 Dec 2026 on official pages only (opened and read this shift); lastChecked bumped to 24 Dec 2026 only for these listings. All four deadlines (3/5/6/8 Jan 2027) are within 30 days, so the existing days-left chip shows "Closing soon" from the catalogue deadline in Guide/compare/saved alerts/Personal Report — no chip code change needed.
- **KAUST (Saudi Arabia) — OPEN, unchanged date, references warning added.** Official timeline https://admissions.kaust.edu.sa/how-to-apply/admission-timelines : Fall 2027 MS/MS-PhD/PhD Round 2 deadline 3 January 2027, dates tentative/may change with application volume, no extension stated, no deadline time/timezone stated. Official entry requirements https://admissions.kaust.edu.sa/how-to-apply/entry-requirements : 3 referees (academic/professional email only), requests sent immediately when details are entered, all references expected within 7 calendar days of the application deadline, late references may delay the application — listing + steps + requirements detail now tell users to warn referees before entering them.
- **Chinese Government Scholarship 2027–28 via HEC (Type A) — OPEN, SUBMITTED warning strengthened.** Official announcement https://www.hec.gov.pk/english/HECAnnouncements/Pages/cgs.aspx : 61 seats (25 Bachelor / 21 Master / 15 PhD), HEC portal deadline Tuesday 5 January 2027 04:00 PM Pakistan time, only applications marked SUBMITTED considered, SAVED not considered. Official eligibility https://www.hec.gov.pk/english/scholarshipsgrants/lao/CGSP/Pages/Eligibility-Criteria.aspx : Pakistani/AJ&K only, dual nationality ineligible, incomplete degree on closing date ineligible, age Bachelor under 25 / Master under 35 / PhD under 40, USAT (Bachelor) / HAT (Master/PhD) minimum 50/100 mandatory, valid windows USAT 6 Jan–25 Oct 2026, HAT 6 Jan 2025–25 Oct 2026, or the 13 Dec 2026 test. Listing notes CSC may appear in HEC inactive/archive lists but is NOT closed — users told to confirm SUBMITTED status on the HEC portal themselves. Requirements detail (age/otherTests/checked) updated to match.
- **France Excellence Eiffel 2027 — OPEN institution-only, official contradiction warning added.** Official programme page https://www.campusfrance.org/en/france-excellence-eiffel-scholarship-program : deadline for reception of applications 6 January 2027 included, only French higher education institutions may submit, results from 12 April 2027. Official news page https://www.campusfrance.org/en/actu/call-for-france-excellence-eiffel-applications-2027 : first line says open until 8 January 2027 while its body says 6 January 2027 — listing now warns plainly: treat 6 January as the real/safe deadline, do not wait for the 8th, confirm with the French institution (whose internal deadline is earlier still).
- **ADB-Japan Scholarship / Ritsumeikan APU — exact date CONFIRMED official, kept and strengthened.** ADB institutions list https://www.adb.org/work-with-us/careers/japan-scholarship-program/institutions states only September intake / January deadline for APU (no exact day). The official APU 2027 Graduate Application Handbook https://s3-ap-northeast-1.amazonaws.com/apumate-doc/international/application_handbook_GR_27.pdf (admissions.apu.ac.jp handbook, retrieved and read 24 Dec 2026) confirms: ADB-JSP September 2027 enrollment only, submit by 5 Nov 2026 (passed) or 8 Jan 2027; deadlines will not be extended under any circumstances; application complete only after fee paid + online application submitted + online assessment completed by 23:59 Japan time on the deadline day; credit-card payments cannot be accepted after 23:59 Japan time that day; application fee cannot be waived (overseas applicants JPY 5,500 by credit card); APU recommends mid-March, ADB-JSP final by end of June (subject to change). The 8 Jan 2027 / 23:59 Japan time / no-extension details are therefore published as official-handbook facts, not secondary claims. `adb.org` + `apu.ac.jp` added to the feed official-domain suffixes.
- **Feed:** Official Updates watchlist (server `actions.ts` + `local-api.ts` GitHub Pages mirror) — KAUST and CSC notes updated with deadline/warnings; NEW watchlist entries for Eiffel (campusfrance.org programme page) and ADB-JSP institutions list (adb.org) with the same warnings, so the feed covers all four. Existing stored feed rows refresh on the next feed run; no stored/personal data edited by hand.
- **Freshness line:** doors catalogue-freshness text (EN + Roman Urdu) moved KAUST/CSC/Eiffel/ADB-JSP into the 24 Dec 2026 re-verified group and out of the 21/22 Dec groups.
- Guidance only preserved: no agent/partnership/commission/placement/submission, no fees/documents collected, users apply/pay themselves on official portals, no guarantee/success %. First screen unchanged, no clutter added. Guest privacy untouched; no saved data overwritten or deleted.

## Shift 24 Dec 2026 (follow-up) — CSC/HEC SUBMITTED warning rendered, not just stored
- Problem: the "only SUBMITTED applications on the HEC portal are considered — SAVED applications are NOT considered" warning lived only inside the CSC listing's deadlineNote prose; a recorded Guide probe's rendered accessibility tree did not show WARNING/SAVED text.
- Fix: new first-class `warning` field on StudyListing (catalogue.ts), set on csc-china-hec with the exact submitted-only wording + both-portals/Agency 5861 + 5 Jan 2027 4:00 PM PKT confirm step. Shared bold `ListingWarning` alert component (compare.tsx) renders it wherever the listing appears: Guide card (easy-start, under the title), compare popup (CompareItem.warning), Study door card, universities verified-route + opportunities cards, scan-opportunities card, tools deadline list, Official Websites directory text, admin freshness list.
- Personal Report (report-core): explicit `- WARNING: …` line right after the deadline line (on-screen text, .txt and PDF all carry it).
- Saved alerts: saved-list row shows the warning bold under the deadline; feed-section saved alerts append it; calendar .ics downloads (saved alerts + tools deadlines) carry it as the event DESCRIPTION.
- Official Updates feed: a feed row matching a catalogue listing with a warning (official URL match, or hec.gov.pk + Chinese Government Scholarship/CGS title) renders the bold warning under the snippet, so a stale stored snippet can never hide it.
- January batch facts unchanged (KAUST 3 Jan, CSC 5 Jan 4PM PKT, Eiffel 6 Jan safe deadline, ADB-JSP APU 8 Jan). First screen unchanged, guidance only, no saved/personal data touched.

## Shift 24 Dec 2026 (09:08 PKT) — Brunei BDGS error fix + JJ/WBGSP / GKS / MEXT Teacher re-verify
All four re-verified 24 Dec 2026 on official pages opened and read this shift; lastChecked 24 Dec 2026.
- **Brunei BDGS — CHANGED to CLOSED (error fix).** Official MFA page https://www.mfa.gov.bn/pages/ONLINE-BDGS.aspx still shows 2026/2027 session, closing date 15 February 2026; no 2027/2028 announcement found. Listing was wrongly "open / portal live" — now status closed, deadline 2026-02-15 (CLOSED chip, no days-left urgency), funding-kind fully-funded (official previous-cycle terms) with CLOSED status so it stays visible labelled closed/prepare-for-next like Chevening/MEXT, bold warning on every surface, requirements detail rewritten from the official page (age 25/35, IELTS 6.0/TOEFL 550/O-Level Credit 6/IGCSE C, BND 500+150+600 previous-cycle terms labelled preparation-only, 5 institutions). Guide/Compare/Report/saved alerts read catalogue status/deadline/warning live, so none presents it as open.
- **JJ/WBGSP 2027 — verified, warning added.** https://www.worldbank.org/en/programs/scholarships/jj-wbgsp : Window #1 18 Jan–26 Feb 2027, Window #2 29 Mar–21 May 2027, 44 Participating Master's Programs / 24 universities, form link only to unconditional-admit (except finance) + university-shortlisted candidates. Pakistan IS on official 2027 eligible list https://www.worldbank.org/en/programs/scholarships/brief/countries-eligible-for-jjwbgsp-scholarship (re-checked 24 Dec 2026). Deadline field stays Window #2 close 2027-05-21 with per-programme window warning; admission-first now a bold warning field.
- **Korea GKS Graduate 2027 — UPCOMING verified.** https://www.studyinkorea.go.kr/ko/plan/scholarship.do official schedule: announcement February, submission February–March (Embassy/University Track), screening April–June, final results June; graduate age under 40, GPA 80%+. No exact 2027 deadline/quota published — none invented; deadline stays null (Check-official-page chip). URL normalised to the official page without tab query.
- **MEXT Teacher Training 2027 Pakistan — OPEN verified.** https://www.pk.emb-japan.go.jp/itpr_en/MEXT_Teachers_Training.html : last date 22 Jan 2027 (no closing hour published — none invented; 29 days left on 24 Dec = Closing-soon chip), born on/after 2 Apr 1992, graduate + 5+ years primary/secondary (excl. universities) as of 1 Oct 2027, postal only (Islamabad Public Affairs Section, Diplomatic Enclave 1, envelope marked; Karachi Consulate General 6/2 Civil Lines, Abdullah Haroon Road), 18-month non-degree, Oct start, Japanese training. Required-documents list was not readable in the official page text fetched, so listing now says follow the official page's REQUIRED DOCUMENTS section exactly instead of naming unverified documents; no stipend figure published (none stated).
- **Feed/watchlist:** 4 NEW watchlist entries (server actions.ts + local-api.ts mirror) with CLOSED/UPCOMING/OPEN notes above. Freshness line (EN + Roman Urdu) moved JJ/WBGSP + GKS to 24 Dec group, added Brunei CLOSED + MEXT Teacher.
- Guidance only preserved; first screen unchanged; no saved/personal data touched.

## Shift 24 Dec 2026 (13:09 PKT) — TESTING rotation: saved compare LIVE click test
- **Saved compare live-tested end to end (sandbox TEST account only; durable saved rows untouched, guest dashboard returns saved=[] / authenticated=false).** Saved 5 TEST rows (CSC China via HEC, Brunei BDGS CLOSED, JJ/WBGSP, MEXT Teacher Training, one unknown refId), logged in on mobile 390px, ticked CSC + Brunei + JJ/WBGSP (tray 3/3), 4th tick (MEXT) correctly refused with "Compare holds up to 3 options" message. Side-by-side popup verified per column: country, funding type + detail, deadline + chip (CSC "Closing soon — 12 days left (2027-01-05)"; Brunei "CLOSED (2026-02-15)" with no days-left/closing-soon; JJ/WBGSP upcoming "Check official page (2027-05-21)" with both windows explained), fee/cost (CSC free-to-apply; Brunei/JJ exact fee = check official page), IELTS/English, level/field, official source links (hec.gov.pk / mfa.gov.bn / worldbank.org). CSC submitted-only warning and JJ admission-first + Brunei CLOSED warnings render as bold alerts inside the popup. Unknown saved row compares honestly: every row "Check official page", no invented link.
- **Study-door compare live-tested** with Brunei + CSC via search: same popup, Brunei CLOSED alert/chip, CSC warning + Closing soon 12 days. **Guide flow live-walked** (Study → East Asia → China → Pakistan residence/passport → Fully Funded → CS → Master): results show one honest compare option for that narrow match; ticking it shows tray 1/3 with disabled "Pick at least 2 options to compare" — no fake second option, closed listings stay out of matching.
- **Mobile 390px:** audit overflow 0, console errors none throughout probe; Back walks step-by-step (Step 3 → 2 → 1), Home returns to Step 1; first screen unchanged, Hajj/Umrah stays its own door.
- **DAAD:** 24 Dec 2026 recheck (portal still offline after 17 Dec cyberattack, deadlines before 10 Jan 2027 to be extended, new dates not published) — both DAAD listings' lastChecked and checked-on wording refreshed to 24 Dec 2026; no invented date. No other code change was needed: no broken link, stale claim, language leakage or layout fault found in the tested surfaces.

## Professional UI design system v2 (24 Dec 2026, owner order)
Owner: "Ui plz profesional software ke trn kro developers na reject kr de ha best kro research kro top ke sab kuch or both simple or profesional ui ho" (make the UI like professional software, developers rejected it, research the top, very simple and professional UI).
Research: top public-service design patterns (GOV.UK Design System analysis) — functional colour only (colour carries a job, never decoration), one primary action per page, one question per page with Back + Continue, hairline borders, flat surfaces, small legible type scale, narrow reading column, summary/task-list patterns. Sources checked 24 Dec 2026 (verbatim): https://www.interfacelab.design/design-md/govuk-service/preview.html ; https://uxkb.fuguux.com/wiki/govuk-2026-design-system/
Applied: Public Sans typeface, neutral slate palette (bg #f5f6f8, ink #101828, hairline #e2e6ea, one petrol accent #0a4a63, green only for primary/complete), all gradients removed, door/category/guide heroes become white panels with tinted icon chips + coloured eyebrow, slim white app bar (slogan + language), inner pages white bar with Back/Home + coloured accent bar, step pill becomes plain "Step X of Y" + thin progress, trust checklist becomes clean check list (no boxed cards), global hairline borders / 16-12 radius scale / quiet shadows / 700 max heading weight / accent focus+selected rings, dark mode re-tokenised to match. No feature, data, listing, rule or flow changed — visual system only.
Ease-first pass (same order, owner add-on "logon ke liye asani jitna ho sakta ha"): Listen/Help buttons now carry visible words (not icon-only), Back label always visible on phones, "More" renamed to plain "More options — Help, Tools, Account", mobile heading wraps in full (no truncation), option rows 68px minimum. One question per screen, big targets and plain words remain the rule on every screen.

## Eligibility matching (24 Dec 2026, owner order)
Study flow now asks, one question per page after level: last completed
qualification, FSc subjects (where relevant), FSc marks band or GPA band,
IELTS done/planned/not, IELTS band, IELTS vs non-IELTS preference.
Guide shows ONLY routes whose stated catalogue criteria are met
(minMarks, IELTS answer/band range in requirements.ts, GPA stated in
requirements/eligibility text, qualification-for-level). Routes whose
exact criterion is not in the catalogue are marked "check official page
first", never called confirmed eligible. Ineligible routes are hidden
with an honest count when none remain. No invented cut-offs, no success
percentage, no selection guarantee. Home also has a suitability checker
("what you have" chips -> only suitable visa categories).
Per-category eligibility questions added for Job (qualification, language,
offer), Visit (funds, travel history, ties), Business (role, company
registration; invitation already asked), Family (sponsor income,
relationship proof; relation/goal/sponsor status already asked), Medical
(treatment, funds; hospital letter/payer already asked), Transit
(destination visa, passport validity; type/layover/onward already asked),
Hajj/Umrah (health, group; journey/budget/family already asked). Answers
drive honest suitability notes on the Guide; official page final.

## Best-fit UI/UX v4 (24 Dec 2026, owner order)
Owner: "sb sy best ui/ux mari websute py implement kro" + "dundh ky" +
"jo mary website ky sth match krti ho or us ka lia sab sa best ho" +
"us ui desgin ko us sa be or zayada baitar krna ha apna hisab sa"
(implement the best UI/UX, find it yourself, it must match my website
and be best for it, then make it even better than that design our way).
Research (deep research 24 Dec 2026, live-verified Untitled UI + Atlys,
index for the rest): adopt GOV.UK flow patterns (one question per page,
Back, check answers, error summary), Untitled UI FREE / shadcn visual
system, Atlys hero + fee/time card rhythm, ApplyBoard eligible-only
cards + login at save, Lucide icons, Inter + Noto scripts. Avoid:
Dribbble concept copying, login before value, greyed ineligible bulk,
dense sidebar filters on mobile, fake-government branding, guarantees.
Sources (verbatim): https://www.untitledui.com/free-figma-ui-kit ;
https://www.atlys.com/en-US/visa ;
https://www.gov.uk/service-manual/design/form-structure ;
https://www.applyboard.com/blog/how-to-use-applyboard-quick-search ;
https://www.ivisa.com/visas ; https://ux4g.pages.dev/case-study/evisa/
Applied, adapted to this product (not copied): Inter typeface; report
palette (bg #F8FAFC, ink #0F172A, secondary #475569, border #E2E8F0,
one primary blue #1D4ED8, success #15803D, warning #B45309, error
#B91C1C, hero navy #0B1220); deep-navy hero with one promise + trust
strip and white purpose selector cards below; 16px cards / 12px
buttons-inputs, hairline borders, 48px touch floor, 72px option rows,
#93C5FD focus ring, selected = primary ring + visible check badge;
"Step X of Y" + 4px progress; sticky bottom Back/Home action bar in
thumb reach during the flow (tapping an option is the Continue);
question headings 28/32px; Guide gains GOV.UK "Check your answers"
heading above choice chips; Continue/Start unified to primary blue;
Any-region/country cards restyled to the same white card language.
No feature, data, listing, rule, flow order or language changed.


## Open system — no login, Google only optional (24 Dec 2026, owner order)
Owner: "login wegara na ho... open ho" + "login koi karna chay to login
with google add kar do" + "hn professional google just or koi nhi".
Applied: every login prompt/gate removed (result save card, guest
banner, My Applications gate, Account tab CNIC/password forms, save
plan login check). Everything works open without an account; personal
saved data (applications, checklists, profile/CV, saved items, file
checklist, scam checks, encrypted vault) is kept locally on the
device/browser under an open device-local profile. Existing data is
not deleted: earlier local-account rows on the device stay visible,
and server rows saved earlier under a session token are merged into
the dashboard alongside local rows (local ids offset to avoid
collisions); new saves go to the device. The only login shown is a
quiet professional "Continue with Google" button (hero + My Data &
Privacy), honest that live Google sign-in activates only after owner
Google developer app/domain setup at public launch — never faked, no
CNIC/email/password login shown anywhere. Guidance-only rules,
eligibility filtering and best UI/UX v4 unchanged.

## Atlys-style country photo cards + eligibility-first (24 Dec 2026)
Owner: liked https://www.atlys.com/en-PK/visa ("ya muja achi lgi ha"),
"countries ka hisab sa pictures or sab kuch", and screenshot "is tarah
sy" (tall photo cards, round flag, big country name over dark gradient,
TYPE | VALID | FEES row, next line below). Adapted our own way — no
Atlys branding, content, photos or assets copied; no fake "visa by"
guarantee dates. Cards are an entry into eligibility questions (badge
"Check eligibility first"); only eligible options show after answers,
unknown criteria labelled "Check official page".
Country photos: free-licence Unsplash/Pexels images found via image
search 24 Dec 2026, downloaded, centre-cropped/compressed to 720x960
JPEG (~50–140 KB each) into client/src/assets/countries/ (owned bytes,
no remote URLs at runtime). Sources (page_url / media_url):
- Germany (Brandenburg Gate): https://www.germanytravelguide.co.uk/berlin-travel-guide-history-culture-museums-family-attractions/ ; https://www.germanytravelguide.co.uk/wp-content/uploads/2025/12/evgeni-tcherkasski-VFDnln0wQE4-unsplash-scaled.jpg
- United Kingdom (Big Ben): https://www.plumguide.com/destination/travel-guide/london ; https://images.ctfassets.net/i3kf1olze1gn/7eIPoqt7viVWA1q4uPQnEY/6a0764f1556dc14dbb7762712fe58494/marcin-nowak-iXqTqC-f6jI-unsplash-2__2_.jpg
- Hungary (Budapest Parliament): https://eupoliticalreport.com/category/human-rights-3/page/3/ ; https://eupoliticalreport.com/wp-content/uploads/2025/05/ingrid-martinussen-6fv4S665O-g-unsplash-scaled.jpg
- UAE (Dubai): https://offshoretravelmagazine.com/author/choggbaxter-net/page/24/ ; https://offshoretravelmagazine.com/wp-content/uploads/2023/10/zq-lee-VbDjv8-8ibc-unsplash-1024x683.jpg
- Saudi Arabia (Kaaba): https://www.esquireme.com/news/53622-saudi-arabia-only-the-fully-vaccinated-will-allowed-to-perform-hajj-in-2021 ; https://www.esquireme.com/cloud/2021/09/08/vtriXvzr-ishan-seefromthesky-66Tu10CxYY0-unsplash-1200x900.jpg
- Thailand (temple): https://www.spensersembrat.com/travel-and-tourism.html ; https://www.spensersembrat.com/assets/images/37260544-44f_spenser-sembrat--9wNfekObMU-unsplash.jpg
- Canada (Toronto): https://playbackonline.ca/ ; https://cdn.playbackonline.ca/wp/wp-content/uploads/2025/05/Toronto-Unsplash.jpg
- Australia (Sydney): Pexels photo 7549817 ; https://images.pexels.com/photos/7549817/pexels-photo-7549817.jpeg
- Türkiye (Cappadocia): https://www.theblondeabroad.com/10-places-to-visit-in-turkey-that-arent-istanbul/ ; https://www.theblondeabroad.com/wp-content/uploads/2021/09/alex-azabache-b5a_p1JWHX8-unsplash.jpg
- Sri Lanka: https://www.theultimatetravelcompany.co.uk/indian-subcontinent/sri-lanka ; https://www.theultimatetravelcompany.co.uk/wp-content/uploads/2024/01/sander-traa-2vNC1J_TafQ-unsplash-1200x900.jpg
- Morocco (Sahara): https://trovatrip.com/traveler/trip-prep/morocco-destination-guide ; https://trovatrip.com/hubfs/carlos-leret-kiYzznir-uo-unsplash.jpg
- Malaysia (Petronas): https://blog.routeflags.com/category/service/ ; https://blog.routeflags.com/wp-content/uploads/2024/08/izuddin-helmi-adnan-1e71PSox7m8-unsplash-576x1024.jpg
Card TYPE/VALID/FEES values only from our verified guides checked
16–17 Dec 2026 (Schengen €90/90-in-180, UK 3–12 weeks fee in GOV.UK
flow, Canada CAD 100+85, Australia Visitor 600 from AUD 250, Saudi
eVisa 1 year/90 days eligible nationalities); unverified = "Check
official". Eligibility gating strengthened everywhere via
client/src/eligibility.ts (yes/check/no; ineligible hidden in
personalised results; unknown = check official; honest empty states).

## Every country photo — no country missing (24 Dec 2026)

Owner report: some home country cards showed no image (Qatar, Japan,
France, China…), then: "poori dunia ma jitni countries han sab ke lgi
honi chayan koi ek be miss nhi honi chaya". Cause: only 12 popular
countries had photos; the self-updating opportunity list surfaces any
country with new jobs/scholarships, and those fell back to a
colour+flag card. Fix: a real famous-place photo for all 197
countries in the system (196 region countries incl. newly added
Côte d'Ivoire, plus Hong Kong), owned bytes in
`client/src/assets/countries/`, cropped 600x800, lazy-loaded;
region photo fallback so no card can ever be blank. Photos found
via image search (landmark query per country), preflighted with a
cross-origin referer, visually checked on contact sheets (correct
country, no watermark). Source page + image URL per country:

- Afghanistan (Band-e Amir lakes Afghanistan): https://www.joaoleitao.com/visit-afghanistan-attractions/ ; https://www.joaoleitao.com/wp-content/uploads/2026/08/nr26-afg2-band-e-amir.jpg
- Albania (Berat castle Albania old town): https://bookinal.com/destinations ; https://yjhfnpzqhiljkgxdbmka.supabase.co/storage/v1/object/public/hotel-images/destination-temp/1784116823423-yplgh3-berat-castle-e1740666865777.jpg
- Algeria (Algiers Algeria Casbah waterfront): https://casbah-alger.com/fr/eau/ ; https://casbah-alger.com/wp-content/uploads/2018/03/32370304691_b64ca5ce51_k.jpg
- Andorra (Andorra la Vella Pyrenees mountains): https://www.traveloffpath.com/this-tiny-lesser-known-country-in-europe-wants-more-tourists-to-find-it/ ; https://www.traveloffpath.com/wp-content/uploads/2024/06/Aerial-view-of-Andorra-cityscape-and-mountains.jpg
- Angola (Luanda Angola skyline bay): https://www.thegef.org/events/angola-ecw-2019 ; https://www.thegef.org/sites/default/files/events/shutterstock_luanda_city.jpg
- Antigua and Barbuda (St John's Antigua harbour beach): https://meine-landausfluege.de/st-johnsantigua-kreuzfahrt-hafenterminal/ ; https://cdn.meine-landausfluege.de/wp-content/uploads/2022/12/St.-Johns-Antigua.jpg
- Argentina (Buenos Aires Argentina Obelisco avenue): https://winclap.com/about ; https://cdn.prod.website-files.com/6926f634e2aef95eb2156acb/6952d4b6beafadabb2b2f719_Buenos%20Aires%2C%20Argentina.webp
- Armenia (Yerevan Armenia Mount Ararat): https://brockhaus.de/ecs/julex/adult/eriwan ; https://dam.ne.se/image/authenticated/s--h1wBrwO9--/t_high_res/qjni0w0tyje5dc28uc9l.jpg
- Austria (Hallstatt Austria lake village): https://advocaciavirtual.com/imposto-renda-ganho-capital-fundo/ ; https://advocaciavirtual.com/wp-content/uploads/2024/12/house-inicio.jpg
- Azerbaijan (Baku Azerbaijan Flame Towers skyline): https://www.islands.com/1808741/cities-world-most-iconic-breathtaking-downtown-skylines/ ; https://www.islands.com/img/gallery/cities-across-the-world-with-the-most-iconic-and-breathtaking-downtown-skylines/baku-azerbaijan-1741707599.jpg
- Bahamas (Nassau Bahamas beach turquoise): https://destinationlesstravel.com/best-things-to-do-in-nassau-bahamas/?gad_source=1&gclid=Cj0KCQiAqL28BhCrARIsACYJvkdwmfs9L1-zDRKZnbG_5-7yCpZVV5taEg5XnLe_WHL5bQVpgWb4cVAaAgHsEALw_wcB ; https://destinationlesstravel.com/wp-content/uploads/2024/12/A-beach-in-Nassau-Bahamas.jpg
- Bahrain (Manama Bahrain skyline): https://www.travelsafe-abroad.com/cost-of-living/bahrain/ ; https://www.travelsafe-abroad.com/wp-content/uploads/iStock-501543440.jpg
- Bangladesh (Dhaka Bangladesh skyline river): https://www.worldatlas.com/contributor/victor-kiprop/59 ; https://www.worldatlas.com/r/w1200/upload/50/de/44/4286b1bd-4354-4303-bd29-ed1a0fc0c0e6.jpeg
- Barbados (Bridgetown Barbados beach coast): https://www.celebritycruises.com/blog/best-time-to-visit-barbados& ; https://www.celebritycruises.com/blog/content/uploads/2022/10/best-time-to-visit-barbados-hero-1920x890.jpg
- Belarus (Minsk Belarus city avenue): https://vgn.me/cities/tallinn ; https://vgn.me/assets/minsk-B15NKLkI.jpg
- Belgium (Bruges Belgium canal old town): https://blog-staging.jaywaytravel.com/trip-ideas/uk-mainland-europe ; https://blog-staging.jaywaytravel.com/wp-content/uploads/2026/05/bruges.jpg
- Belize (Great Blue Hole Belize aerial): https://belize-travel-blog.chaacreek.com/2020/03/visit-belize-in-july/ ; https://belize-travel-blog.chaacreek.com/wp-content/uploads/2015/01/Great-Blue-Hole.jpg
- Benin (Ganvie Benin stilt village lake): https://wpjourneys.com/long-coast-expedition/ ; https://wpjourneys.com/images/quality-2026-09/benin-ganvie-stilt-village-lake-nokoue-9079e20ca4.jpg
- Bhutan (Paro Taktsang Tiger's Nest Bhutan monastery): https://thepointsguy.com/travel/visiting-bhutan ; https://runway-media-production.global.ssl.fastly.net/us/originals/2023/02/20230220_Spirit-Sanctuary-Hyatt-Bhutan_RSmith_107.jpg
- Bolivia (Salar de Uyuni Bolivia salt flat): https://www.kevinandamanda.com/salt-flats-bolivia/ ; https://www.kevinandamanda.com/wp-content/uploads/2018/04/salar-de-uyuni-salt-flats-3-day-tour-ultimate-guide-02.jpg
- Bosnia and Herzegovina (Mostar Bosnia Stari Most bridge): https://www.thediaryofanomad.com/warm-places-europe-april/ ; https://www.thediaryofanomad.com/wp-content/uploads/2022/03/warm-places-europe-october-13.jpg
- Botswana (Okavango Delta Botswana elephant): https://africanbushcamps.com/okavango-delta-safari/ ; https://africanbushcamps.com/wp-content/uploads/2022/01/Okavango-Delta_17-1024x683.jpg
- Brazil (Rio de Janeiro Christ the Redeemer Brazil): https://www.traveloffpath.com/top-6-trending-travel-destinations-for-2023/ ; https://www.traveloffpath.com/wp-content/uploads/2022/12/10-Countries-That-Still-Have-Travel-Restrictions-Entering-202-edited.jpg
- Brunei (Brunei Sultan Omar Ali Saifuddien Mosque): https://skolkah.web.app/sultan-omar-ali-saifuddin-mosque.html ; https://theworldtravelguy.com/wp-content/uploads/2018/12/DSCF3035n2.jpg
- Bulgaria (Sofia Bulgaria Alexander Nevsky Cathedral): https://www.mapsnbags.com/cheapest-places-to-visit-in-europe/ ; https://www.mapsnbags.com/wp-content/uploads/2023/10/Alexander-Nevsky-Cathedral-downtown-Sofia-Bulgaria.jpg
- Burkina Faso (Ouagadougou Burkina Faso city): https://powersofafrica.com/ ; https://powersofafrica.com/pouvoirsafriqueen/uploads/images/2026/12/04/17231.png
- Burundi (Bujumbura Burundi Lake Tanganyika): https://thetravelfugitive.com/checking-out-bujumbura ; https://thetravelfugitive.com/wp-content/uploads/2023/08/29.3-BURUNDI-BUJUMBURA-AERIAL-VIEW-HOUSES-BUILDINGS-SEA-DRONE-SUNNY-EAST-AFRICAN-SERIES-WEB-SIZE-1024x682.jpg
- Cabo Verde (Cape Verde island beach Santa Maria Sal): https://kaapverdie.nl/wat-te-doen-in-kaapverdie/ ; https://kaapverdie.nl/wp-content/uploads/2025/05/beste-reistijd-sal-kaapverdie-strand-santa-maria-zwemmen-surfen-1024x682.jpg
- Cambodia (Angkor Wat Cambodia temple sunrise): https://freedomdestinations.co.uk/blog/where-is-this-south-east-asia ; https://freedomdestinations.co.uk/wp-content/uploads/AdobeStock_187222028.jpg
- Cameroon (Yaounde Cameroon city hills): https://www.milehacker.com/travel/cameroon/centre/best-time-to-visit-yaounde-weather-seasons-climate/ ; https://img.milehacker.com/images/locations/4774231d3c15d2b5b448fc7b7e5b3c7f/w1200.webp
- Central African Republic (Bangui Central African Republic river): https://www.radiondekeluka.org/74516-montee-des-eaux-les-riverains-de-loubangui-a-bangui-sous-la-menace-dinondations ; https://www.radiondekeluka.org/wp-content/uploads/2024/09/b5cbc0da-0115-4619-81dd-c5785863b8e5.jpeg
- Chad (N'Djamena Chad city): https://visitndjamena.com/ ; https://vnetwork.b-cdn.net/parking/visitndjamena/hero.jpg
- Chile (Santiago Chile Andes mountains skyline): https://wifitribe.co/blog/best-places-to-live-in-south-america/ ; https://wifitribe.co/wp-content/uploads/2023/01/3-1-1000x563.png
- China (Great Wall of China mountains): https://trexperienceperu.com/blog/new-seven-wonders-of-the-world ; https://trexperienceperu.com/sites/default/files/2022-12/great-wall-of-china-new-seven-wonders-of-the-world.jpg
- Colombia (Cartagena Colombia old town colourful street): https://www.freetworoam.com/2019/09/23/cartagena-through-my-lens-a-photo-essay/ ; https://www.freetworoam.com/wp-content/uploads/2019/09/DSC_0994.jpg
- Comoros (Moroni Comoros coast mosque): https://songscribe.ru/foto/komodskie/ostrova ; https://palitka.com/wp-content/uploads/2022/11/30573452120_8ed6446f51_b.jpg
- Congo (Brazzaville Congo river skyline):  ; https://bwmfufrbhjkiifwlawul.supabase.co/storage/v1/object/public/hero-bento/destinations/og-brazzaville.png
- Costa Rica (Arenal Volcano Costa Rica): https://adventurousmiriam.com/arenal-volcano-facts/ ; https://adventurousmiriam.com/wp-content/uploads/2024/01/Best-Arenal-tours.jpg
- Croatia (Dubrovnik Croatia old town coast): https://www.gamintraveler.com/2026/07/17/why-your-300000-retirement-lasts-8-years-in-california-22-years-in-croatia/ ; https://www.gamintraveler.com/wp-content/uploads/2025/10/croatia-3.png
- Cuba (Havana Cuba old town classic car): https://johnbarclayphotography.com/category/nik-software/ ; https://johnbarclayphotography.com/wp-content/uploads/2013/01/Cuba_2013Jan13_0074-copy.jpg
- Cyprus (Paphos Cyprus coast harbour): https://breakzy.nl/autoroute-op-cyprus-van-halloumi-tot-hoofdstad/ ; https://breakzy.nl/wp-content/uploads/2025/02/Paphos-1024x673.jpg
- Czechia (Prague Czechia Charles Bridge castle): https://erds.designindaba.com/viewer/prague-calendar-2024.html ; https://i2.wp.com/www.triptipedia.com/tip/img/TmuZxaBzp.jpg
- Côte d'Ivoire (Abidjan Ivory Coast skyline lagoon bridge): http://www.id4africa.com/ ; https://id4africa.com/wp-content/uploads/2025/09/Abidjan-treated-Wide-1920x951.jpg
- Denmark (Copenhagen Denmark Nyhavn harbour): https://www.allcleartravel.co.uk/blog/where-is-cool-in-august/ ; https://res.cloudinary.com/dttwa61aq/image/upload/q_auto:good/v1784109323/all_clear_uk/blog/2026/Nyhavn_Copenhagen_Denmark.webp
- Djibouti (Djibouti City coast): https://arkasline.com.tr/en/country/djibouti/ ; https://arkasline.com.tr/en/wp-content/uploads/2024/06/djibouti-1.jpg
- Dominica (Roseau Dominica coast mountains): https://www.celebritycruises.com/blog/best-islands-to-visit-in-october ; https://www.celebritycruises.com/blog/content/uploads/2023/07/best-islands-to-visit-in-october-dominica-roseau-1024x680.jpg
- Dominican Republic (Santo Domingo Dominican Republic old town): https://santodomingomap.com/blog/santo-domingo-for-groups/ ; https://santo.tours/assets/sd-colonial-zone-i2_H6kUi.jpg
- Ecuador (Quito Ecuador old town volcano): https://www.ticotrip.com/ecuador.html ; https://www.ticotrip.com/assets/ecuador/centro-historico-w1920.webp
- Egypt (Pyramids of Giza Egypt sphinx): https://www.bunniktours.com.au/tours/europe/turkiye-and-egypt-in-style ; https://cdn.bunniktours.com.au/public/gallery_images/Europe%202026/T%C3%BCrkiye%20%26%20Egypt%20In-Style/2023%20-%20The%20Great%20Sphinx%20%26%20Pyramids%20of%20Giza%20-%20Cairo%20-%20Egypt%20-%20Dennis%20Bunnik-feature.png
- El Salvador (San Salvador El Salvador volcano city): https://www.noticiaslagaceta.com/tag/el-salvador/page/69/ ; https://www.noticiaslagaceta.com/wp-content/uploads/2023/07/el-salvador2.jpg
- Equatorial Guinea (Malabo Equatorial Guinea coast): https://esim.holafly.com/es/blog/consejos-viaje/que-ver-en-guinea-ecuatorial/ ; https://media.holafly.com/sites/21/2025/04/malabo-capital-guinea-ecuatorial-768x512.jpg
- Eritrea (Asmara Eritrea cathedral street): https://www.habeshahistory.com/architecture/churches ; https://www.habeshahistory.com/media/source/efa66375382fa3ebf1f43939e7f3bf20d9818f12b0d7ccb18a6d50b4eae087e7.webp
- Estonia (Tallinn Estonia old town towers): https://www.imaginecruising.co.uk/holidays/28-day-scandinavia-land-of-the-midnight-sun-sky-princess-29-05-2027-28-nights/ ; https://www.imaginecruising.co.uk/wp-content/uploads/2023/09/Tallinn-Estonia-Sunset-View_j8w1h8-1024x679.jpg
- Eswatini (Eswatini mountains valley Mbabane): https://www.worldnomads.com/travel-safety/southern-africa/swaziland/swaziland-travel-safety ; https://media.worldnomads.com/travel-safety/swaziland/swaziland-valley-of-ezulwini-gettyimages-1051594302.jpg
- Ethiopia (Lalibela Ethiopia rock church): https://www.travellistings.org/The-Rock-Churches-of-Lalibela,-Ethiopia:-A-Journey-Through-Time-and-Spirituality/B114.htm ; https://www.travellistings.org/Files/7HJJ2xJTFO.jpg
- Fiji (Fiji island beach palm turquoise): https://www.wellsgraytours.com/tours/fiji-to-auckland-on-luxury-yacht/ ; https://www.wellsgraytours.com/wp-content/uploads/2025/07/Fiji-ADobe-Stock-scaled.jpeg
- Finland (Helsinki Finland cathedral harbour): https://fastcover.com.au/blog/top-majestic-cruise-destinations-insider-tips ; https://fastcover.com.au/media/18664/helsinki-finland.jpg
- France (Eiffel Tower Paris France): https://www.topworldimages.com/france/2025/Eiffel_Tower ; https://www.topworldimages.com/photos/Eiffel-Tower11.jpg
- Gabon (Libreville Gabon coast city): https://sd.ehalal.io/muslim-friendly-travel-2024/Gabon ; https://upload.wikimedia.org/wikipedia/commons/4/4f/Front_de_mer.jpg
- Gambia (Banjul Gambia river coast): https://sakh-tour.com/foto/stolitsa-gambiya ; https://i.pinimg.com/736x/e8/18/2a/e8182ac87a111c02c90175eaa7f14d4f.jpg
- Georgia (Tbilisi Georgia old town river): https://natuerlich.reisen/georgien/gruppenreisen/ ; https://cdn.fastpixel.io/fp/ret_img+v_ee22+sc_0x86:1134x358:1134x358+q_lossy+to_webp/cdn.natuerlich.reisen%2Fwp-content%2Fuploads%2F2025%2F06%2Fdatasiteswebbuwufotsmyrdbxiotmpgeorgien-blick_ueber_tbilissi-credit_monticellllo-stock-adobe-com-KAXzna.jpg
- Ghana (Accra Ghana Independence Arch): https://www.wanderlustmagazine.com/quiz/squares-plazas-quiz/ ; https://www.wanderlustmagazine.com/wp-content/uploads/2023/11/8-black-star-square-shutterstock_1709789116-web.jpg
- Greece (Santorini Greece white village caldera): https://www.imaginecruising.co.uk/holidays/flavours-of-italy-immersive-food-and-wine-tours-with-oceania-cruises-voyage/ ; https://www.imaginecruising.co.uk/wp-content/uploads/2026/11/Itin-1-Santorini-1024x769.jpg
- Grenada (St George's Grenada harbour): https://thelegationtimes.com/en/grenada-investment-migration-agency-chief-resigns-20261220-7697/ ; https://thelegationtimes.com/wp-content/uploads/2026/12/st-georges-grenada-waterfront-church.webp
- Guatemala (Tikal Guatemala Maya pyramid jungle): https://www.centraldereservas.com/blog/que-ver-en-guatemala-el-corazon-de-la-cultura-maya ; https://blog.centraldereservas.com/wp-content/uploads/2023/05/tikal-parque-nacional-guatemala.jpg
- Guinea (Conakry Guinea coast city): https://www.partir.com/Guinee/lieux-d-interet.html ; https://images.partir.com/9fL-6BR02gi3Bf1lMKHcQiOSXRg=/800x600/filters:sharpen(0.3,0.3,true)/lieux-interet/guinee/guinee-conakry.jpg
- Guinea-Bissau (Bissau Guinea-Bissau street): https://www.stunningtravel.nl/visum-guinee-bissau/ ; https://www.stunningtravel.nl/wp-content/uploads/2018/11/Bissau-Guinee-Bissau06.jpg
- Guyana (Kaieteur Falls Guyana waterfall): https://www.viajar.es/paises/guyana/vacunas/ ; https://www.viajar.es/assets/guyana-bg.jpg
- Haiti (Citadelle Laferriere Haiti fortress): https://haitiwonderland.es/haiti/turismo/que-importancia-tiene-el-turismo-en-haiti/334 ; https://haitiwonderland.es/assets/images/upload/blog/haiti-une-valorisation-du-patrimoine-culturel-et-historique--1736042468.jpg
- Honduras (Copan Honduras Maya ruins): https://chasingfrontiers.com/es/country/honduras/ ; https://chasingfrontiers.com/wp-content/uploads/2024/09/copan-_getting.png
- Hong Kong (Hong Kong skyline Victoria Harbour): https://andystravelblog.com/category/photography-2/page/36/ ; https://andystravelblog.com/wp-content/uploads/2016/03/hong-kong-long-exposure-1-2-1080x675.jpg
- Iceland (Kirkjufell Iceland waterfall mountain): https://www.beach-backgrounds.com/the-stunning-waterfall-at-kirkjufellsfoss-iceland/ ; https://www.beach-backgrounds.com/wordpress/uploads/the-stunning-waterfall-at-kirkjufellsfoss-iceland-scaled.jpg
- India (Taj Mahal Agra India): https://talkofthetowntravel.com/vacation-packages/jewish-heritage-tour-of-india/ ; https://talkofthetowntravel.com/wp-content/uploads/2018/12/TTT_Taj-Mahal.jpg
- Indonesia (Bali Indonesia temple gate): https://clairesfootsteps.com/what-to-pack-for-bali/ ; https://clairesfootsteps.com/wp-content/uploads/2018/03/shutterstock_599071352.jpg
- Iran (Isfahan Iran Naqsh-e Jahan square mosque): https://es.pinterest.com/pin/viajarairan-savitur-agenciadeviajesdemalaga--289215607321993975/ ; https://i.pinimg.com/originals/80/f6/da/80f6da8648db5533a7a106b6d18ad946.jpg
- Iraq (Erbil Citadel Iraq Kurdistan): https://www.wandersmiles.com/things-see-erbil-iraqi-kurdistan/ ; https://www.wandersmiles.com/wp-content/uploads/2019/06/citadel-erbil-kurdistan.jpg
- Ireland (Cliffs of Moher Ireland): https://www.theevolista.com/7-days-in-ireland-itinerary/ ; https://www.theevolista.com/wp-content/uploads/2018/05/Cliffs-of-Moher.jpg
- Israel (Jerusalem old city skyline): https://groundworkonline.com/series ; https://groundworkonline-webassets.s3.amazonaws.com/siteMedia/Episodes/Acts.jpg
- Italy (Rome Colosseum Italy): https://travel-pursuit.co.uk/rome-italy/ ; https://travel-pursuit.co.uk/wp-content/uploads/2022/11/ancient-colosseum-in-rome-2021-08-26-17-20-17-utc-scaled.webp
- Jamaica (Dunn's River Falls Jamaica): https://www.viajar.es/paises/jamaica/seguro-de-viaje/ ; https://www.viajar.es/assets/jamaica-bg.jpg
- Japan (Mount Fuji Chureito Pagoda Japan): https://www.journeyfable.com/ ; https://journeyfable.com/images/red-pagoda-chureito-and-mount-fuji-at-sunset-2026-03-18-17-36-42-utc.webp
- Jordan (Petra Jordan Treasury canyon): https://theplanetd.com/petra-jordan-the-lost-city-by-day-photography/ ; https://theplanetd.com/images/things-to-do-in-petra-jordan-8.jpg
- Kazakhstan (Astana Kazakhstan Bayterek tower): https://anodkatod.ru/astana/tour/2024/ ; https://i.pinimg.com/originals/e6/e0/7c/e6e07cd6113db117f50134af4363e71d.jpg
- Kenya (Nairobi Kenya skyline): https://www.travelanddestinations.com/city-breaks-quick-guide-visiting-nairobi/ ; https://www.travelanddestinations.com/wp-content/uploads/2023/08/Nairobi-skyline.jpg
- Kiribati (Tarawa Kiribati atoll lagoon): https://www.nationalgeographic.com/science/article/climate-report-global-warming-sea-level-rise-carbon-emissions ; https://i.natgeofe.com/n/5b516438-4c23-4247-89c1-bf10ea626e0d/01_climate_report.jpg
- Kosovo (Pristina Kosovo city): https://unric.org/en/denmark-sweden-and-greenland-in-a-new-global-alliance-to-seek-an-end-to-oil-and-gas-production/page/35/?f%5B0%5D=types%3Afaculty&f%5B1%5D=academic_area%3A1001&f%5B2%5D=types%3Afaculty&field_format_value=3&field_programme_type%5B0%5D=161&name&page=16&search_api_fulltext&sf192435719=1 ; https://unric.org/en/wp-content/uploads/sites/15/2025/11/jonathan-ansel-moy-de-vitry-5i2fqqNd4Q4-unsplash-1024x790.jpg
- Kuwait (Kuwait Towers Kuwait City skyline): https://www.kuwait.to/page/7730/ ; https://www.kuwait.to/wp-content/uploads/2024/10/1805940.jpg
- Kyrgyzstan (Issyk-Kul lake Kyrgyzstan mountains): https://nevsedoma.com.ua/451318-issyk-kul-ozero-kyrgyzstan-22foto.html ; https://cn19.nevsedoma.com.ua/p/19/1970/112_files/1572808935-issyk-kul-ozero-kyrgyzstan-4.jpg
- Laos (Luang Prabang Laos temple monks): https://worldwildbrice.net/2017/10/10/ceremonie-aumone-moines-luang-prabang/ ; https://worldwildbrice.net/wp-content/uploads/2017/09/ceremonie-aumone-luang-prabang-6.jpg
- Latvia (Riga Latvia old town river): https://www.btechpro.lv/ ; https://www.btechpro.lv/media/e27b92b13c8f/img/bg/footer.png
- Lebanon (Beirut Lebanon Raouche Rocks coast): https://saadtours.com/experiences/test/ ; https://saadtours.com/wp-content/uploads/2023/05/shutterstock_763094053-scaled.jpg
- Lesotho (Maletsunyane Falls Lesotho): https://www.natureslight.co.za/blog/photographing-lesotho ; https://www.natureslight.co.za/uploads/2/0/8/1/20817686/2203-28-0155-maletsunyane-gorge-evm-pano-1_orig.jpg
- Liberia (Monrovia Liberia coast city): https://berlia-desy.netlify.app/liberia/ ; https://i.pinimg.com/originals/bf/d2/4e/bfd24efff6acbccb775b23d3caac5985.jpg
- Libya (Leptis Magna Libya Roman ruins): https://reisaddict.nl/afrika/libie/ ; https://reisaddict.nl/wp-content/uploads/2023/05/Depositphotos_242199426_XL-1024x681.jpg
- Liechtenstein (Vaduz Castle Liechtenstein): https://fineartamerica.com/featured/swiss-castle-2-dan-leffel.html?product=adult-tshirt ; https://images.fineartamerica.com/images/artworkimages/medium/2/swiss-castle-2-dan-leffel.jpg
- Lithuania (Vilnius Lithuania old town tower): https://www.myglobalviewpoint.com/most-beautiful-places-in-the-baltic-sea/ ; https://www.myglobalviewpoint.com/wp-content/uploads/2023/10/12-stunning-hidden-gems-in-the-baltic-sea-you-need-to-see-1024x676.webp
- Luxembourg (Luxembourg City old town valley): https://www.jbs.cam.ac.uk/events/emba-programmes-meet-the-admissions-team-luxembourg/ ; https://www.jbs.cam.ac.uk/wp-content/uploads/2024/10/luxembourg-city-718x576-1.jpg
- Madagascar (Avenue of the Baobabs Madagascar):  ; https://www.maskar.fr/wp-content/uploads/Globatlas-ocean-indien-03.webp
- Malawi (Lake Malawi beach boats): https://classicsafaricompany.com.au/places/african-wildlife-safaris/malawi/ ; https://classicsafaricompany.com.au/wp-content/uploads/690_shutterstock_92866654-Fishing-Lake-Malawi.jpg
- Maldives (Maldives island aerial turquoise lagoon): https://property-maldives.com/articles/maldives-vs-dubai-bali-property-investment/ ; https://property-maldives.com/images/investment-islands-hero.webp
- Mali (Djenne Mali Great Mosque mud): https://palinstravels.co.uk/highlights/ ; https://palinstravels.co.uk/wp-content/uploads/2023/09/article-Sahara_Day42_01-1536x1024.jpg
- Malta (Valletta Malta harbour skyline): https://www.thecrazytourist.com/25-best-things-malta/ ; https://www.thecrazytourist.com/wp-content/uploads/2017/07/Valletta-Harbor.jpg
- Marshall Islands (Majuro Marshall Islands atoll): https://www.infomarshallislands.com/category/fact-file/ ; https://www.infomarshallislands.com/wp-content/uploads/2025/01/logans-majuro-aerial.jpg
- Mauritania (Chinguetti Mauritania desert town): https://meridiela.com/countries/ ; https://img.meridiela.com/place-heroes/mauritania/mauritania-chinguetti_01_place.jpg
- Mauritius (Le Morne Mauritius beach mountain): https://deateasetripglobal.com.ng/visa-free-countries-for-nigerians/ ; https://deateasetripglobal.com.ng/wp-content/uploads/2026/12/visa-free-countries-for-nigerians-mauritius-le-morne.jpg
- Mexico (Chichen Itza pyramid Mexico): https://playadelcarmenadventures.com/adventure-at-chichen-itza-classic-tour-cenote-and-valladolid/ ; https://d.playadelcarmenadventures.com/wp-content/uploads/adventure-at-chichen-itza-classic-tour-cenote-and-valladolid-9.jpg
- Micronesia (Pohnpei Micronesia island coast): https://www.pohnpei-adventure.com/sokehs-island/ ; https://www.pohnpei-adventure.com/wp-content/uploads/sokehs-island_001.jpg
- Moldova (Chisinau Moldova city arch): https://www.thewomtravel.fr/destinations/actualites-voyage/voyage-surprise-tendance.html ; https://www.thewomtravel.fr/content/uploads/sites/4/2026/08/Chisinau-830x554.jpg
- Monaco (Monte Carlo Monaco harbour yachts): https://www.guides-france.com/visiter-monte-carlo/ ; https://www.guides-france.com/wp-content/uploads/2024/04/Monte-Carlo-1024x683.jpg.webp
- Mongolia (Mongolia steppe ger mountains): https://www.artofit.org/ideas/steppy ; https://i.pinimg.com/originals/d8/94/19/d894191e095c8ef72cf8190c117fd375.png
- Montenegro (Kotor Montenegro bay old town): https://www.bigblue.rs/sr/location/kotor ; https://b2cservice.bigblue.rs/media/images/location/0/789/540
- Mozambique (Maputo Mozambique skyline bay): https://www.krugerparkhostel.com/Blog/places-to-visit-in-mozambique/ ; https://www.krugerparkhostel.com/Blog/places-to-visit-in-mozambique/maputu.jpg
- Myanmar (Bagan Myanmar temples sunrise balloons): https://darter.in/2016/03/18/myanmar-photography/ ; https://darter.in/wp-content/uploads/2016/03/bagan-ballons-myanmar-photography.jpg
- Namibia (Sossusvlei Namibia red dunes): https://www.leisure.com/african-safaris?page=6 ; https://cms-image-contents.s3-us-west-1.amazonaws.com/2023/leisure-dune-namibia-1674106418-r.jpg
- Nauru (Nauru island coast): https://www.xplorer.co.il/map/pacific/nauru?i=money_exchange ; https://cdn.xplorer.co.il/World_Images/Global/9076_nauru.jpg
- Nepal (Kathmandu Nepal Himalayas temple): https://experiencenotfeltpossible.com/everest-base-camp-trek/ ; https://experiencenotfeltpossible.com/wp-content/uploads/2025/12/Kathmandu-scaled.jpeg
- Netherlands (Amsterdam canals Netherlands houses): https://www.joinmytrip.com/blog/en/10-best-places-to-visit-in-the-netherlands/ ; https://www.joinmytrip.com/blog/wp-content/uploads/2023/02/image-103.png
- New Zealand (Milford Sound New Zealand fjord): https://mungart.com/search/%D0%94%D0%BE%D0%BA%20%D0%9A%D0%BE%D0%BC%20%D0%92%20%D0%9D%D0%BE%D0%B2%D0%BE%D0%B9%20%D0%97%D0%B5%D0%BB%D0%B0%D0%BD%D0%B4%D0%B8%D0%B8%20%D0%98 ; https://pokeda.ru/wp-content/uploads/kak-poluchit-pmg-v-novoj-zelandii-1500x1000.jpg
- Nicaragua (Leon Cathedral Nicaragua): http://adventurousmiriam.com/leon-nicaragua-travel/ ; https://adventurousmiriam.com/wp-content/uploads/2014/03/49974955281_605a69409e_c.jpg
- Niger (Niamey Niger river bridge): https://www.travelsvenue.com/2018/12/Visit-Niger-Niamey.html ; https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEjW-_VzCd1eXChD_93mGF4AG4nGxBe_c57SgYdLag_TbV_rbMVHCiwxk8xFmf_gkq2EAvp13mdc2o-QHtA2oPdnwdX7lWMJZbROxtnY3SXl2Y56-_iRGmMy5gmvW20BkbxbSkatZcGQltk/s720/Niger_Niamey-94.jpg
- Nigeria (Lagos Nigeria skyline bridge): https://www.expedia.dk/Lagos-Ajah.dx553248635976008479 ; https://images.trvl-media.com/place/553248635976008479/f9269215-b72d-472e-872e-f18270ac177c.jpg
- North Korea (Pyongyang North Korea skyline): https://tour.kllvx.com/notes/14694.html ; https://tour.kllvx.com/UploadFiles/202111/2021111719255036.jpg
- North Macedonia (Lake Ohrid North Macedonia church): https://www.loveexploring.com/gallerylist/586549/the-top-attraction-in-every-european-country ; https://loveincorporated.blob.core.windows.net/contentimages/gallery/de48a3a3-655f-4502-98dd-a754773ff600-Lake%20Ohrid%20Macedonia.jpg
- Norway (Geiranger fjord Norway waterfall): https://tour.concejomunicipaldechinu.gov.co/en/geirangerfjord-tour-from-bergen.html ; https://i.pinimg.com/originals/b6/40/b3/b640b377a6d04519bf08b60b2568a9d6.jpg
- Oman (Muscat Oman Sultan Qaboos Grand Mosque): https://melkq.com/%da%86%d8%b1%d8%a7-%d8%b9%d9%85%d8%a7%d9%86%d8%9f/ ; https://melkq.com/wp-content/uploads/2025/11/Gray-Line-Muscat-Oman-2-scaled-1-1024x683.jpg
- Pakistan (Badshahi Mosque Lahore Pakistan): https://pakistan.com/lahore/lahore-places-worship/ ; https://pakistan.com/wp-content/uploads/2020/03/shutterstock_560373556.jpg
- Palau (Palau Rock Islands lagoon aerial): https://ultima-frontera.com/experiencias-submarinas/baja-california/ ; https://ultima-frontera.com/wp-content/uploads/2025/03/cab_aloj_palau_AG.webp
- Palestine (Dome of the Rock Jerusalem): https://www.celebritycruises.com/blog/things-to-do-in-jerusalem ; https://www.celebritycruises.com/blog/content/uploads/2021/03/things-to-do-in-jerusalem-dome-of-the-rock-1024x524.jpg
- Panama (Panama City skyline bay): https://www.escapeartist.com/blog/panama-holiday-calendar/ ; https://www.escapeartist.com/wp-content/uploads/2025/03/1-2-2.webp
- Papua New Guinea (Port Moresby Papua New Guinea harbour): https://yumibooking.com/ ; https://yumibooking.com/wp-content/plugins/yumibooking/public/assets/img/dest-port-moresby.jpg
- Paraguay (Asuncion Paraguay river skyline): https://www.worldatlas.com/gdp/richest-countries-in-south-america.html ; https://www.worldatlas.com/r/w768/upload/fe/2e/73/shutterstock-2321922321.jpg
- Peru (Machu Picchu Peru mountains): https://www.curatedtravel.com.sg/inspirations/ ; https://www.curatedtravel.com.sg/wp-content/uploads/2016/07/inspirations-may-machu-picchu.jpg
- Philippines (El Nido Palawan Philippines lagoon): https://distant-worlds.ghost.io/make-it-the-future-but-filipino-part-one/ ; https://storage.ghost.io/c/31/07/3107dda9-b4bb-484e-a6b6-56ee8a53af7f/content/images/2025/06/steep-karst-cliffs-of-el-nido-in-palawan.png
- Poland (Warsaw Poland old town castle square): https://www.poland.travel/ja/ ; https://www.poland.travel/ja/wp-content/uploads/sites/30/2023/02/206197146_Warszawa_plac_zamkowy_Adobe-xl-1200x733.jpg
- Portugal (Lisbon Portugal yellow tram street): https://ilovemoving.com/moving-to-lisbon/ ; https://ilovemoving.com/wp-content/uploads/2023/06/yellow-tram-in-the-narrow-street.jpeg
- Qatar (Doha Qatar skyline West Bay): https://www.groundup.ai/resources/blog/adaro-logistics-and-unilever-adopt-groundupai-agentic-ai-for-cognitive-maintenance ; https://www.groundup.ai/api/media/file/4-1.png
- Romania (Bran Castle Romania Transylvania): https://www.viajar.es/paises/rumania/es-seguro-viajar-a-rumania/ ; https://www.viajar.es/assets/rumania-bg.jpg
- Russia (Moscow Saint Basil Cathedral Red Square): https://jeopardylabs.com/play/project90-info-night ; https://worldatlas.com/r/w727-h434-c727x434/upload/0b/be/ed/shutterstock-296800937.jpg
- Rwanda (Kigali Rwanda hills city): http://wondersound.app/location/kigali-hills/ ; https://assets.wondersound.app/images/kigali-hills.webp
- Saint Kitts and Nevis (Brimstone Hill Saint Kitts fortress): https://www.expedia.nl/St-Kitts-En-Nevis.dx130 ; https://images.trvl-media.com/place/6080069/7639e88c-e583-464c-b5b7-5477534c2617.jpg
- Saint Lucia (Pitons Saint Lucia mountains bay):  ; https://century.capital/wp-content/uploads/2016/01/about-cip.jpg
- Saint Vincent and the Grenadines (Kingstown Saint Vincent harbour): https://www.whereandwhen.net/budget/saint-vincent-and-the-grenadines/kingstown/ ; https://www.whereandwhen.net/site/images/illustration/kingstown_292.jpg
- Samoa (Samoa island beach palm): https://www.travelmanagers.com.au/special-interest/reasons-why-samoa-should-be-your-next-holiday-destination/ ; https://www.travelmanagers.com.au/wp-content/uploads/2024/06/Untitled-design-2024-06-20T130159.280.png
- San Marino (San Marino Three Towers mountain): https://es.wallpapers.com/fondos-de-pantalla/trestorres-medievales-de-san-marino-zms0qkvxegsor6yv.html ; https://wallpapers.com/images/high/san-marino-medieval-three-towers-zms0qkvxegsor6yv.webp
- Sao Tome and Principe (Sao Tome Principe island beach Africa): https://pelorustravel.com/us/experiences?page=4 ; https://dx466kr41l2b.cloudfront.net/images/sao-tome-principe-94-dsc05045.jpg
- Senegal (Dakar Senegal African Renaissance Monument): https://jetblacktravel.com/place/senegal/ ; https://jetblacktravel.com/wp-content/uploads/2024/02/converted_IMG_6843-1.png.webp
- Serbia (Belgrade Serbia fortress Danube): https://www.odysseytraveller.com/articles/?filter=latest ; https://www.odysseytraveller.com/app/uploads/2026/10/fortress-ridge-above-two-rivers-5db7453e5516f3b52e487ff1d48f0546.jpg
- Seychelles (Anse Source d'Argent Seychelles beach granite): https://www.redpineapple.info/gonen/ ; https://www.redpineapple.info/wp-content/uploads/2025/04/Depositphotos_193063944_L.jpg
- Sierra Leone (Freetown Sierra Leone coast hills): https://www.solofemaletravelers.club/solo-female-travel-safety-sierra-leone-sl/ ; https://www.solofemaletravelers.club/wp-content/uploads/2022/08/Sierra-Leone-1.png
- Singapore (Singapore Marina Bay Sands skyline): https://vacations.aircanada.com/en/asia-tour-packages ; https://vacations.aircanada.com/.imaging/focalarea/tabletlandscape/800x/dam/jcr:f946b5d3-3ddf-4f71-8a00-99c403e315b2/Bali-Long-Stay-Escape-202506-SINBLO-09_Singapore-Marina-Bay.2025-06-09-16-37-23.jpg
- Slovakia (Bratislava Castle Slovakia Danube): https://www.alakai.pt/tr/idea/69697713/self-guided-cycling-from-vienna-to-budapest ; https://cdn.travelconline.com/images/fit-in/2000x0/filters:quality(75):strip_metadata():format(webp)/https%3A%2F%2Fassets2.exodus.co.uk%2Fuploads%2F2019%2F06%2FBratislava-AdobeStock_456761820.jpeg
- Slovenia (Lake Bled Slovenia island church): https://cotur.co.mz/en/idea/69695490/secrets-of-slovenia-self-guided-cycling ; https://cdn.travelconline.com/images/fit-in/2000x0/filters:quality(75):strip_metadata():format(webp)/https%3A%2F%2Fassets2.exodus.co.uk%2Fuploads%2F2021%2F12%2FLake-Bled-AdobeStock_183315944.jpeg
- Solomon Islands (Honiara Solomon Islands coast): https://pockettravel.com/exploring-honiara/ ; https://pockettravel.com/wp-content/uploads/2025/03/Honiara.jpg
- Somalia (Mogadishu Somalia coast city): https://www.zaytunatravel.com/destinations/mogadishu ; https://www.zaytunatravel.com/assets/destination-mogadishu-Cd4XI0j2.jpg
- South Africa (Cape Town Table Mountain South Africa):  ; https://dynamic-media.tacdn.com/media/attractions-content--1x-1/0b/e2/04/27.jpg
- South Korea (Seoul South Korea Gyeongbokgung palace): https://www.jsdbiz.com/lp/somalia-visa-for-venezuela-citizens ; https://cdn.jsdbiz.com/img/dst/v2/explore/south-korea-explore-desktop.webp
- South Sudan (Juba South Sudan Nile river): https://pickvisa.com/blog/instagrammable-places-in-juba ; https://thoth.pickvisa.com/wp-content/uploads/2020/12/south-sudan-nile-river.jpg
- Spain (Barcelona Sagrada Familia Spain): https://signature.gr/tour-item/varkeloni-4-imeres/ ; https://signature.gr/wp-content/uploads/2026/08/1-9.png
- Sudan (Meroe pyramids Sudan desert): https://www.factinate.com/things/41-facts-mayan-civilization-4 ; https://www.factinate.com/storage/app/media/factinate/2017/06/32482936350_6aeee42530_k.jpg
- Suriname (Paramaribo Suriname wooden cathedral): https://www.wikiwand.com/en/Saint_Peter_and_Paul_Cathedral,_Paramaribo ; https://upload.wikimedia.org/wikipedia/commons/thumb/7/70/St_Petrus_en_Paulus_kathedraal_Paramaribo%2C_Suriname.jpg/1280px-St_Petrus_en_Paulus_kathedraal_Paramaribo%2C_Suriname.jpg
- Sweden (Stockholm Sweden Gamla Stan waterfront): https://www.houfy.com/d/sweden ; https://www.assets.houfy.com/assets/images/destinationpage/sweden.jpg
- Switzerland (Matterhorn Zermatt Switzerland): https://www.travala.com/blog/switzerland-your-ultimate-travel-guide/ ; https://cdn1.travala.com/blog-wordpress/wp-content/uploads/2025/04/09194222/zermatt-switzerland.jpeg
- Syria (Damascus Syria Umayyad Mosque): http://forum.awd.ru/viewtopic.php?f=697&t=110039 ; https://forum.awd.ru/gallery/images/upload/002/501/002501a4e736aa2521506a5e2d8d46ff.jpg
- Taiwan (Taipei 101 Taiwan skyline):  ; https://runway-media-production.global.ssl.fastly.net/us/originals/2018/09/GettyImages-162993109.jpg
- Tajikistan (Pamir mountains Tajikistan valley): https://travelfree.info/best-places-to-visit-in-tajikistan/ ; https://travelfree.info/wp-content/uploads/2021/08/tajikistan-4797503_1280-e1627893232195.jpg
- Tanzania (Mount Kilimanjaro Tanzania elephants): https://www.cortglobal.com/tanzania/ ; https://file-optimizer.s3.amazonaws.com/cort-global/country/tanzania/tanzania.jpg
- Timor-Leste (Dili Timor-Leste coast statue): https://faszination-suedostasien.de/dili-tipps/ ; https://faszination-suedostasien.de/wp-content/uploads/2025/05/timor-leste-dili-cristo-rei-statue-aussicht-von-oben-2587896511.jpg
- Togo (Lome Togo coast city): https://www.trabber.pe/vuelos-jaguaruna-lome-jjg-lfw/ ; https://upload.wikimedia.org/wikipedia/commons/thumb/3/32/C%E2%80%99est_Lom%C3%A9.jpg/960px-C%E2%80%99est_Lom%C3%A9.webp
- Tonga (Nuku'alofa Tonga island coast): https://uniting.church/author/bethanyb/page/2/ ; https://uniting.church/wp-content/uploads/2025/10/Panorama-Nukualofa-City-Landscape-Tongatapu-MUST-CREDIT-tongapocketguide.com-1.jpg
- Trinidad and Tobago (Maracas Bay Trinidad beach): https://www.afar.com/tips-and-news/travel-news ; https://k3-prod-afar-media.s3.us-west-2.amazonaws.com/brightspot/aa/d8/ab9dd72b48b6894233d58cc7bfac/trinidad-maracas-bay-shutterstock-51302806.jpg
- Tunisia (Sidi Bou Said Tunisia blue white village): https://www.traveloffpath.com/sam-sears-travel-writer/ ; https://www.traveloffpath.com/wp-content/uploads/2026/04/5-Whitewashed-Destinations-Everyone-Should-Visit-At-Least-Once--1024x683.jpg
- Turkmenistan (Ashgabat Turkmenistan white marble city): https://secca.eu/author/secca_admin/page/3/ ; https://secca.eu/wp-content/uploads/2023/09/Ashgabat-1024x682.jpg
- Tuvalu (Funafuti Tuvalu atoll aerial): https://iugs-geoheritage.org/geoheritage_sites/funafuti-atoll-tuvalu/ ; https://iugs-geoheritage.org/wp-content/uploads/2022/07/006-1_Funafuti-Atoll.jpg
- Uganda (Murchison Falls Uganda waterfall): https://www.greatmigrationadventures.com/uganda-safaris/ ; https://www.greatmigrationadventures.com/wp-content/uploads/2026/09/murchison-falls-waterfall-landscape-uganda-1024x683.webp
- Ukraine (Kyiv Ukraine Saint Sophia cathedral): https://learningapps.org/show.php?id=pdd6u98rk20 ; https://dbimg.eu/i/zwrry45icj.jpg
- United States (Statue of Liberty New York): https://www.marinareservation.com/articles/things-to-do-in-new-york-city/ ; https://www.marinareservation.com/articles/wp-content/uploads/2023/10/Statue-of-Liberty-1024x768.jpg
- Uruguay (Montevideo Uruguay rambla skyline): https://cruiseports.co/montevideo-uruguay-cruise-port/ ; https://cruiseports.co/wp-content/uploads/2026/09/montevideo-rambla-waterfront-promenade.webp
- Uzbekistan (Samarkand Registan Uzbekistan): https://central-asia.guide/china-launches-visa-free-travel-with-kazakhstan-and-uzbekistan-to-boost-silk-road-tourism/ ; https://central-asia.guide/wp-content/uploads/2021/12/Samarkand_Registan_Uzbekistan.jpg
- Vanuatu (Port Vila Vanuatu island harbour): https://vanuatupassport.us/home/ ; https://vanuatupassport.us/us/wp-content/uploads/2016/07/slider_port-vila.jpg
- Vatican City (St Peter's Basilica Vatican City square): https://www.toursbylocals.com/tours/italy/roma/french-tours ; https://storage.googleapis.com/tblv3_bucket_us/guides/65030/1385083/aed0cecb-321b-4fad-830a-5a6cbbff86c7-3b44b5000d3ada04c028c395cd05cbfb_L.JPG
- Venezuela (Angel Falls Venezuela waterfall):  ; https://wallpapercave.com/dwp1x/wp5823363.jpg
- Vietnam (Ha Long Bay Vietnam limestone islands): http://l2ttjre5.com/index.php/zixun/1371.html ; https://cdn3.sgliulian.com/wp-content/uploads/2016/07/halong-bay-vietnam_1.jpg
- Yemen (Sanaa Yemen old city tower houses): https://www.artofit.org/image-gallery/118782508915925410/yemeni-architecture-sana-a-yemen/ ; https://i.pinimg.com/originals/64/6f/0a/646f0ab331ca7b3b9c7903b27c03551f.jpg
- Zambia (Victoria Falls Zambia waterfall): https://www.earthtrekkers.com/zambia-travel-guide/ ; https://www.earthtrekkers.com/wp-content/uploads/2025/08/Victoria-Falls.jpg.optimal.jpg
- Zimbabwe (Victoria Falls Zimbabwe bridge gorge): https://freedomdestinations.co.uk/africa/zimbabwe/safaris/hwange-victoria-falls ; https://freedomdestinations.co.uk/wp-content/uploads/VictoriaFalls.jpg

## 24 Dec 2026 — collaborator security fix + country photos
- Mobile/email recovery disabled until real SMS/email delivery is connected: no code is generated or accepted, earlier codes are cleared, responses are generic (no CNIC/Gmail enumeration), recovery-key reset unchanged. Login failure counter is now one atomic UPDATE with lock expiry clearing the counter.
- Official-source gate: HTTPS only; blanket github.com removed (only the exact Hipo university-directory repo URL allowed). Per-viewer burst limits on refreshVisaUpdates (peer 1/10min) and researchRelated (peer 6/10min); scheduled/agent runs unthrottled.
- Country photos: all 197 re-encoded 480px wide, progressive JPEG q72 (16.1MB -> 9.7MB) for faster loading on phones; cards/region/header photos load eagerly with dark placeholder + region-photo fallback on error; picker thumbs keep lazy loading with placeholder + fallback.
- TEST-samples/ moved out of the artifact to ~/workspace/global-visa-test-samples/ (preserved, 34 files; not referenced by code) because the collaborator security review could not review the candidate PDF and stopped activation; three-candidate limit was reached, so this build did not activate.

## 24 Dec 2026 — competitor best practices picked (owner order)
Patterns adapted our own way, no branding/content/assets copied: Atlys-style
fee/time/route strip on every Guide option card + 2x2 purpose selector +
one promise/one trust line; GOV.UK/France-Visas one-question screens,
"Check your answers" summary with Change, personalised checklist after
choosing (already present, kept); VisaField eligibility-first + document
check + not-an-agency line; E2B2-style Direct/Depends route badge on Guide
cards and country photo cards; iVisa-style honest not-government/not-agency
disclaimer in the top trust line; Mastersportal/Studyportals save+compare
and search-first progressive filters (already present, kept); Nusuk official
Hajj/Umrah route kept separate with Depends badge; not-eligible now shows
nearest alternative + what to improve (from the user's own answers only);
source + last-checked on every Guide card (already present, kept) and
fee/time checked note under country cards. First screen simplified per
ui-simplification-spec-2026-12-24.md: thin top bar, Google moved off the
top (optional, in My Data), Step label without total, 4 cards + More fit
390px without scroll, country-card deadline shown once. Fees shown only
where the route itself states a figure, otherwise "Check official".

## 24 Dec 2026 — country-card flag images (Talha screenshot fix)
- Qatar card flag circle appeared blank white and the name looked cut on a
  collaborator's phone: the badge used a flag emoji, which renders tiny or
  blank on some devices, and Qatar's white band vanished on the white circle.
- Fix: real square flag images from the `flag-icons` npm package (MIT,
  installed via the artifact package tool, v7.9.0), one per country in our
  196-country list (`client/src/flag-images.ts`), shown with object-cover
  filling the whole round badge; emoji remains only as an image-failure
  fallback. Country name now wraps with a fixed line-height so it is never
  clipped. Same component renders every country card, so all flags fixed.

## 24 Dec 2026 — UI simplification shift (developers rejected UI)
- First screen is now one question only: thin top bar (logo + one headline
  line + Language), one trust line ("Free · Official links only · No login
  needed"), "What do you want?" + 4 cards (Study, Job/Work, Visit,
  Hajj & Umrah) + More visa types (Business/Family/Medical/Transit) +
  one Help/Tools/My Data button. Guidance-only disclaimer once, in footer.
- Country updates cards moved to the Updates tab (tap opens that country's
  page in the flow); "Not sure?" suitability check + "Free help here" list
  moved to Help. Nothing deleted; Google login stays in My Data only.
- Guide: answer chips became one summary line; three change buttons are
  behind one "Change answers" button; header flag/title no longer clipped.
- Country picker: Pakistan + common countries first ("Common countries"),
  then alphabetical, search unchanged. Step label shows no total; Back/Home
  labelled the same on every step screen.

## Shift 25 Dec 2026 (05:10 PKT) — January Study deadlines in Updates feed
- Research fix from official sources, verified 25 Dec 2026. Updates
  feed/watchlist (server `actions.ts` + `local-api.ts` mirror) titles made
  exact and notes re-checked 25 Dec 2026:
  - "Chinese Government Scholarship (CSC) 2027-28 via HEC — 61 seats for
    Pakistan, HEC portal deadline 5 January 2027, 4:00 PM Pakistan time
    (China)" — https://www.hec.gov.pk/english/HECAnnouncements/Pages/cgs.aspx
    — 61 seats (25 Bachelors, 21 Masters, 15 PhD); only SUBMITTED HEC-portal
    applications considered, saved ones not; note states applying on BOTH
    portals (HEC scholarship portal + campuschina.org Type A) is mandatory.
  - "MEXT Teacher Training Scholarship 2027 — Pakistan deadline
    22 January 2027 (Japan)" —
    https://www.pk.emb-japan.go.jp/itpr_en/MEXT_Teachers_Training.html —
    5+ years primary/secondary teaching experience, born on or after
    2 April 1992, application posted to Embassy of Japan Islamabad /
    Consulate General Karachi.
  - "KAUST Fall 2027 admission — application deadline 3 January 2027
    (Saudi Arabia)" —
    https://admissions.kaust.edu.sa/how-to-apply/admission-timelines —
    Round 2 deadline 3 January 2027, decisions by 17 March 2027.
- All three stay OPEN (not expired/closed): watchlist entries carry an
  `openUntil` guard so a generic closure phrase elsewhere on the official
  page (e.g. an earlier closed round) can never auto-mark them CLOSED
  before their deadline. Verified status notes (OPEN/CHANGED/CLOSED/
  UPCOMING) now win over generic meta descriptions in feed snippets, so
  deadlines/warnings cannot be hidden.
- Updates cards now show the same honest days-left chip as Study cards
  (matched by official URL to the catalogue listing's verified
  deadline/status): KAUST 2027-01-03, CSC 2027-01-05, MEXT 2027-01-22 —
  all "Closing soon" until their dates, never closed early.
- Catalogue `lastChecked` for kaust / csc-china-hec / mext-teacher-training
  bumped to 25 Dec 2026; doors freshness line notes the re-verification.
- Nothing deleted: saved data, accounts, guides, rest of feed, 8
  categories, separate Hajj/Umrah page, languages and one-question flow
  untouched. Guidance only, disclaimer once in footer, no
  guarantee/success percentage, no fees/documents collected — user applies
  on the official portal themselves.
- Root cause found same shift: CSC/MEXT were in the watchlist but missing
  from the stored feed because their official sites block automated
  fetches (hec.gov.pk connection reset; pk.emb-japan.go.jp HTTP 403 to the
  feed fetcher, both reproduced 25 Dec 2026), and a failed watchlist fetch
  with no previous row inserted nothing. Fix: research-verified watchlist
  entries (`verifiedAt`) stay in the feed with their verified note and
  honest checked date when the fetch fails, until their deadline passes;
  unverified entries keep the previous-row behaviour. KAUST fetch works
  (HTTP 200) and its entry was already stored.

## 25 Dec 2026 — Suriname flag circle (Talha request)
- Suriname's real flag (`SR`, flag-icons 1x1/sr.svg) was already in
  `FLAG_IMAGES` for the photo cards (197/197 countries have a flag image),
  but the country picker rows, country-page header circles, Guide header
  and summary lines still showed flag emoji — that is where Suriname (and
  every country) could show as emoji/letters on some phones.
- Fix: one shared `FlagCircle` component (`client/src/flag-circle.tsx`,
  real flag image object-cover in a round badge, emoji only as load-failure
  fallback) now used on photo cards, picker rows, country-page headers,
  Guide/questions headers and summary lines. Verified live on phone width:
  Suriname picker row + page header, Hong Kong picker row, Qatar card tap
  -> page header, home cards and region cards — flag circles and full
  country names intact, nothing else changed.

## Required-tests global check + whole-website global audit (25 Dec 2026)

Owner orders: check required tests (HAT or any others); ask the user
first whether they have taken each test, with score; HAT is
Pakistan-only; check globally; audit the whole website for
Pakistan-only assumptions; at the very start the user tells their
country and everything follows it.

Implementation:
- New `client/src/required-tests.ts`: per-option required-tests list
  (REQUIRED / CHECK OFFICIAL / OPTIONAL / NOT REQUIRED), derived only
  from verified catalogue/requirements text plus conditional
  destination-language and job medical/skills checks labelled
  "check official". HAT/USAT, Protector and other Pakistan-only items
  are shown/asked only when nationality is Pakistan; other users get
  their own national-test question and sending-partner wording.
- Eligibility questions ask test taken + score before options
  (IELTS/other English, HAT/USAT or national test, GRE + score,
  GMAT/SAT, other language test; jobs: medical, skills/driving,
  Protector for Pakistan only). Stated required test missing/below
  stated score hides the route; planned/unknown marks check-official.
- First screen for a new visitor asks residence country, then
  passport country (searchable), before purpose. No country assumed:
  defaults changed from PK/PKR to OTHER/USD (saved choices kept),
  country picker pinned list alphabetical with selected first,
  home opportunity cards exclude only the user's own home country,
  generic CNIC wording became "National ID card (CNIC in Pakistan)",
  qualification labels globalised (Matric/FSc kept as examples),
  budget/savings currency follows the user.

Sources checked 25 Dec 2026 (verbatim URLs):
- HEC CSC eligibility (USAT Bachelor / HAT Master-PhD, minimum 50/100,
  validity windows): https://www.hec.gov.pk/english/scholarshipsgrants/lao/CGSP/Pages/Eligibility-Criteria.aspx
- HEC CSC eligibility (alternate page): https://www.hec.gov.pk/english/scholarshipsgrants/lao/CGS/Pages/Eligibility-Criteria.aspx
- HEC Stipendium Hungaricum FAQs (previous cycle HAT/USAT minimum
  50%; current cycle labelled check-official in UI): https://www.hec.gov.pk/english/scholarshipsgrants/lao/SHSP/Documents/FAQs.pdf
- HEC Stipendium Hungaricum eligibility: https://www.hec.gov.pk/english/scholarshipsgrants/lao/SHSP/Pages/Eligibility-Criteria.aspx
- Campus France French-test requirements (DELF/DALF/TCF/TEF, B2
  generally, English-taught exception): https://www.southafrica.campusfrance.org/french-requirements-tests
- China embassy CSC notice PDF (CSCA for Bachelor, HSK levels for
  Chinese-taught): https://bb.china-embassy.gov.cn/eng/zbgxs/jylx/202610/P020261029762082293518.pdf

Search summaries (Germany TestDaF/DSH/Goethe, UK SELT, Canada
language tests, Korea EPS-TOPIK, Japan JFT-Basic/JLPT, Gulf
Wafid/GAMCA medical) were used only to confirm test names and
conditional use; the UI labels those check-official unless existing
verified catalogue route text states the exact requirement. No
required test or score was invented; no GAMCA fee is shown (sources
conflicted and were non-official); no official Wafid URL was
returned, so none is linked.

## GitHub snapshot refresh (25 Dec 2026, owner: "GitHub par naya version bhej do, phir link do")
- Clean snapshot refreshed from current live source at `~/workspace/github-upload/global-visa-application-system/` (67 UTF-8 files, ~16 MB): client/ (42 src files incl. required-tests.ts, local-api.ts, country-cards/photos/flags code), server/, drizzle/ + journal, sanitized package.json (flag-icons 7.9.0 added, public versions only), tsconfigs, space.json, README (all rights reserved), .gitignore, .nojekyll, scripts/build-github-pages.mjs, root index.html.
- Root `index.html` rebuilt single-file (12.18 MB): build script now inlines all 197 country photos (downscaled 380px/q65 for Pages copy only) + 197 flag SVGs as data URIs; zero `./assets/` refs left, JS parses. Source JPGs under client/src/assets/ stay out of the repo (binary, UTF-8-only push) — README says so honestly.
- Secret scan clean: no tokens/keys/passwords, no local paths, no owner name (only public Pages URL), no db/personal/TEST/internal files; only placeholder email/CNIC/phone + 2 official HBKU staff emails already shown in app. AKIA substrings are random photo base64, not AWS keys.
- Push list: `~/workspace/github-upload/global-visa-application-system.update-2026-12-25.paths` (+ .nul). Parent pushes via GitHub connector to shahbazkhan162207-source/global-visa-application-system main; Pages link https://shahbazkhan162207-source.github.io/global-visa-application-system/ then serves latest. App behaviour unchanged; audit pass (mobile overflow 0, no console errors, 394 images OK), probe: India select → Back/Home visible → Back returns to country question.

## UI/UX audit + European govt-standard polish (25 Dec 2026)
Owner: "Jo ab new system ha is ma ui /ux dekh lo" + "layout waghera
bhi sab best ho, professional software ho, bari companies ki tarah,
govt ke European standard". Whole flow driven at 390px (India user:
country → passport → purpose → Study → Europe → Germany → funding →
field → level → eligibility → required tests → Guide). Fixes:
- Common-countries picker now mixes big origin countries (India,
  Bangladesh, Indonesia, Nepal, Nigeria, Philippines, Sri Lanka,
  Vietnam) alphabetically with destinations — no country favoured.
- Sticky Back/Home + action bars fully opaque (heading text no
  longer shows through); every new screen scrolls to its top (region
  heading landed half-hidden under the sticky bar); scroll-padding
  for anchors; readable placeholders.
- Step numbers continuous (country 1–2, purpose 3, region 4,
  country 5…) instead of resetting to 1 mid-journey.
- Country photo header no longer repeats flag+name below the photo;
  summary lines are one tidy flag+text+Change row on neutral
  surface (was flag alone on a line, pink-tinted card).
- Country search is one box (double-border inner input removed,
  focus ring on the box); home search placeholder fits 390px;
  filter chips wrap instead of sideways scrolling off-screen.
- Fewer, only-applicable questions: IELTS holders not re-asked
  IELTS-or-not; GRE only Master/PhD; GMAT/SAT only Business/Bachelor.
- GPA question shows percentage equivalents (many countries use
  percentage/10-point, not 4.0) with closest-band guidance.
No data, eligibility rules, fees or links changed; skipped test
questions leave answers unset, which existing logic already treats
as not-taken/check-official.

## Best-of competitor adaptation (25 Dec 2026)
Owner shared https://www.applyboard.com/ and https://relocate.me/ and asked to put their best things into this site. Adapted our own way (no copied branding/content, guidance-only/no-agent/no-fee/no-guarantee kept): Best Match sorting with honest reasons+gaps (never success %), study-card tuition/fee + intake rows quoted only where the verified listing states them, profile sections (Education / Test scores / Work & preferences), application journey tracker (search → documents → submit official → decision → visa), before-you-submit checklist warnings, relocation-package signals (flight/visa help/housing/language/moving) shown only where verified listing text mentions them, visa-sponsorship + relocation filters, working-language signal, country-guide summary (visa/jobs-salary/study from verified listings; tax/cost/healthcare never invented), hand-checked freshness date on cards, live official lists for jobs so closed demands are removed there instead of copied stale.

## Launch polish + backend (25 Dec 2026)

Owner sent two reference websites and asked for launch-level
professional quality like them (design/step quality, not copied
branding or content):
- https://www.applyboard.com/
- https://relocate.me/

Applied: clean header/nav, hero promise with honest trust chips,
consistent cards/buttons/typography/spacing, clear step progression,
professional footer (Explore / Trust & safety / Stay safe, privacy &
help links, guidance-only note). Country-first, eligibility-only,
guidance-only/no-agent, open with optional Google — unchanged.

Backend strengthened for the developer review: consent-based
`email_subscribers` + automatic follow-up groups + `followup_queue`
(migration 0010), owner-only admin overview + group follow-up queue
actions, email-alerts card + admin panel in My Data, and `BACKEND.md`
documenting architecture, data model and honest launch setup
(custom domain, Google developer app, email provider — owner steps;
no fake login, no fake sending).

## 26 Dec 2026 — full 390px verification + FR/ES home leakage fix

Scheduled verification run (TEST/guest data only; no saved data touched):
home plain-language search + suggestions + no-match, filter chips
(Deadline soon / Scholarship / Fully funded / No application fee) with
honest counts, no-fee line, Transit shortcut, 4 doors each on its own
page, country cards with real flags, Study flow (requirements only
after choosing), Work relocation signals (verified wording only, else
check official), Guide compare 2–3 side by side, Timeline line,
official links (href/domain checked; external loading not testable in
audit egress), Back keeps answers + Home every step, File Builder,
Personal Report, account recovery-disabled line, guest isolation
(sandbox `getdashboard` as guest returned no personal rows), claims
grep (guarantee/success-%/agent/placement/submission/fee-collection
only as negations or scam warnings), overflow 0 / no console errors /
no broken images at 390px.

Defect found and fixed: French and Spanish home screens leaked English
launch chrome (header/nav/hero/trust chips/doors/country-card labels,
values, source lines, footer) because the 25 Dec launch strings were
never added for FR/ES. Fix: supplemental exact-key FR/ES dict +
dynamic date-line patterns in `client/src/i18n-extra.ts`
(`HOME_FR_ES`, checked before the aligned arrays) and FR/ES card-value
maps in `client/src/country-cards.tsx`. Catalogue listing titles and
country names stay English by the stated banner policy. No new
external source.

## 26 Dec 2026 — Viyora homepage hero (owner reference screenshot)

Owner sent a GlobalVista travel homepage screenshot and asked for the
same professional style adapted to our brand (not copied): brand name
now **Viyora** in header, brand intro, first-paint splash, page title
and footer. Hero: deep-blue landmark collage from our own owned
country photos (France/USA/India/Italy/Egypt/UAE), white headline
"Apply yourself. No agent in the middle.", glass search card with
Study / Jobs / Visit / Hajj & Umrah tabs + country search that goes
into the eligibility flow (`pickCountry`), trust strip (Free guidance
· Official links only · No agent fee · No login needed) and the
no-fee line. Country-first flow, 12 country photo cards, filter
chips, More visa types, Back/Home and eligibility-only behaviour are
unchanged. New hero strings added to FR/ES supplemental dict. No new
external source; no saved data touched.

## 26 Dec 2026 — Viyora final name + 3D opening + GitHub prep

Owner final: brand name Viyora everywhere (header, hero, footer, page
title, space name/description, calendar PRODID; zero "Global Visa"
brand strings left in client/src, client/index.html, space.json).
Opening brand intro: gold ring/blue tile mark with 3D-depth name,
tagline "Apply yourself. No agent." and vision line "Study, Job,
Visit, Hajj/Umrah — one clear path, official links only, no agent in
the middle." on every open/reload/return (no once-only gate), then
homepage. Hero search now preserves the selected purpose tab into
the eligibility flow (Jobs + Germany lands on work questions; Hajj
tab goes to the Hajj page). GitHub: source ready for upload, secret
scan over client/src, server/src, scripts, index.html, space.json,
DATA-PLAN.md returned no matches; app.db/personal data excluded.
Root Pages index.html could NOT be regenerated inside the builder
(hand-build guard blocks `bun ./client/build.mjs`), so the Pages
index rebuild + GitHub push remain for the main agent; the existing
root index.html is still the previous version until then.

## 26 Dec 2026 — GitHub upload done (owner: "Github ma upload be kro")

- Pages `index.html` regenerated from the v93 client build
  (`node scripts/build-github-pages.mjs`, 12.26 MB, 394 images
  inlined, title "Viyora — Apply yourself. No agent."); build script,
  README and BACKEND.md brand lines updated to Viyora.
- Snapshot refreshed at `~/workspace/github-upload/global-visa-application-system/`;
  photo/flag chunks `assets/gv-0..5.js` byte-identical to remote
  (same sizes), so only `index.html` + 12 changed source files
  (4.4 MB) pushed in one commit to
  shahbazkhan162207-source/global-visa-application-system `main`:
  commit `c2022689d100fecf61606693097affde4c1e13c2` (owner-approved
  write). Secret scan clean; app.db/personal data excluded.
- Verified: remote head = c2022689, README/space.json on GitHub show
  Viyora; Pages URL returned HTTP 200 (JS app, no extractable text).
  Live: https://shahbazkhan162207-source.github.io/global-visa-application-system/
  Sync record appended (14 entries).

## 26 Dec 2026 — Rows/columns + fluent transitions + GitHub upload

- Owner: "Text mixing na ho, row and columns lazmi hn, transition
  animations add kro, sab fluent ho, koi glitch na ho, koi cheez slow
  na ho, purani cheez khrb na ho" + "github pa be upload krna sth".
- Layout: mobile nav 3-column grid, hero purpose tabs 2x2 phone / 4
  desktop, hero search + suggestions + trust strip fixed grids with
  min-w-0; global CSS v7 (grid/flex children shrink+wrap, true table
  columns, fact rows label|value columns on sm+). Motion:
  transform/opacity/colour only — page fade-rise per tab, hero
  stagger, popup fade/rise, card/photo hover, progress glide,
  chevron rotate; reduced-motion still disables all.
- GitHub: `scripts/build-github-pages.mjs` now writes the chunked
  Pages copy itself (index.html + assets/gv-0..5.js, bundle-appearance
  order) — chunks byte-identical to remote, so only index.html +
  App.tsx + theme.css + script pushed (secret scan clean, no
  app.db/personal data) to
  shahbazkhan162207-source/global-visa-application-system `main`,
  commit `703cdee73c2765a345cafd59165c6671c04978ab`. Pages URL
  returned HTTP 200. Live:
  https://shahbazkhan162207-source.github.io/global-visa-application-system/

## 26 Dec 2026 — January deadline re-verification (research shift)
Official facts checked 26 Dec 2026 and reconciled across catalogue
(Guide), home deadline chips (derived from catalogue) and the
Updates watchlist (server + local-api):
- KAUST Fall 2027 Round 2 deadline 3 January 2027, tentative dates:
  https://admissions.kaust.edu.sa/how-to-apply/admission-timelines
- Chinese Government Scholarship via HEC: Tuesday 5 January 2027
  04:00 PM Pakistan time, 61 seats (25 Bachelors, 21 Masters,
  15 PhD), only SUBMITTED applications considered:
  https://www.hec.gov.pk/english/HECAnnouncements/Pages/cgs.aspx
- France Excellence Eiffel: Campus France receipt deadline
  6 January 2027 included, institutions only, results from
  12 April 2027:
  https://www.campusfrance.org/en/france-excellence-eiffel-scholarship-program
- Stipendium Hungaricum 2027/2028 extended to 1 February 2027
  (old 15 January date removed everywhere; main site unavailable
  23 Dec 2026–4 Jan 2027, apply platform stays up):
  https://stipendiumhungaricum.hu/news/application-deadline-extended-to-1-february-2027-important-updates-for-applicants/
- Gates Cambridge: remaining deadline Wednesday 6 January 2027
  11:59pm UK time, only for courses with that funding deadline
  (8 Dec 2026 courses closed); added to Updates watchlist (was
  missing), catalogue already correct:
  https://www.gatescambridge.org/apply/timeline/
- ADB-JSP Ritsumeikan APU September 2027: 8 January 2027, apply
  through the university, not ADB directly.
Fixes: lastChecked/checked dates → 26 Dec 2026 for these six;
server watchlist openUntil/verifiedAt completed for Hungaricum,
Eiffel, ADB-JSP and new Gates entry; Eiffel Updates note now
carries results date. Days-left chip = calendar days to deadline
(verified in compare.tsx). Guidance only.

## 26 Dec 2026 — Recently viewed (compare shift)
Compare gap vs ApplyBoard-style sites: a "last viewed" list so a
closed tab / forgotten option is easy to find again. Implemented
our own way, no branding/content copied, no new external source:
- Guide option chosen (or its official site opened) is remembered
  on the device only (localStorage `viyora-recently-viewed-v1`,
  guests included, never sent to the server): title, country,
  purpose/category, verified catalogue deadline when stated, and
  route id (`<purpose>:<option key>`). No name/document/passport/
  number ever. Hajj/Umrah excluded (own page, never merged).
- Max 8, newest first, re-view moves to top, Clear button; no
  history = no section (home stays Step 1 + 4 buttons + More).
- Home section under the purpose doors; tap reopens the same
  Guide (saved on-device eligibility answers + option marked and
  scrolled into view; no saved answers = eligibility first).
- Deadline chip reuses the one honest rule (compare.tsx): passed
  deadline/closed status = CLOSED, days-left otherwise, unknown =
  "Check official page". No invented date/fee.
- Heading/buttons/purposes in all 25 ready languages
  (recently-viewed.tsx); catalogue titles stay verified English.
Guidance only; user applies/pays themselves on the official site.

## 26 Dec 2026 — Deadline conflict reconciliation (Hungary/Eiffel/ADB-JSP/Gates)
Official pages re-opened 26 Dec 2026:
- Stipendium Hungaricum: original apply news (14 Dec 2026) says
  15 January 2027, 2 p.m. CET
  https://stipendiumhungaricum.hu/news/apply-for-the-2027-2028-stipendium-hungaricum-scholarship-programme/
  BUT later official news (22 Dec 2026) extends the deadline to
  1 February 2027
  https://stipendiumhungaricum.hu/news/application-deadline-extended-to-1-february-2027-important-updates-for-applicants/
  Later official date wins; both dates now shown with provenance
  (CHANGED, last checked 26 Dec 2026) in catalogue, fee note,
  freshness line (EN + Roman Urdu), country compare and Updates
  watchlist (server + local-api). Pakistan partner page
  https://stipendiumhungaricum.hu/partners/?partner=pakistan :
  both portals mandatory, HEC nominates by written test, "The
  deadline for submission of applications to HEC is the same as
  that for the Hungarian side" — replaced the older "HEC date not
  yet confirmed" wording everywhere.
- France Excellence Eiffel: programme timeline 6 January 2027
  included, institutions only, results from 12 April 2027
  https://www.campusfrance.org/en/france-excellence-eiffel-scholarship-program ;
  call news page conflicts (8 Jan first line vs 6 Jan body)
  https://www.campusfrance.org/en/actu/call-for-france-excellence-eiffel-applications-2027 ;
  official 2027 Regulations PDF states no submission deadline
  https://www.campusfrance.org/system/files/medias/documents/2026-10/reglementation_bourse_eiffel_2027_EN.pdf
  Safe date stays 6 Jan 2027 with explicit conflict note.
- ADB-JSP: no single deadline; per-institution intake/deadline
  months (early January / November / early April examples)
  https://www.adb.org/work-with-us/careers/japan-scholarship-program/institutions
  Catalogue deadline field set to null (chip = check official),
  title/note/steps institution-dependent, APU 8 Jan 2027 kept only
  as a labelled one-institution example; watchlist openUntil
  removed so the feed cannot auto-close it on 8 Jan.
- Gates Cambridge: course-dependent (8 Dec 2026 or 6 Jan 2027
  23:59 UK by course funding deadline)
  https://www.gatescambridge.org/apply/timeline/ — title and
  watchlist now say "course-dependent" explicitly.
- KAUST 3 Jan 2027 tentative and CSC via HEC 5 Jan 2027 4:00 PM
  PKT / 61 seats / SUBMITTED-only re-confirmed, last-checked
  26 Dec 2026 (already current).
- Healing: Recently Viewed study records now re-read title/
  country/deadline/status from the current catalogue on load;
  saved alerts (doors + App) use catalogue deadline even when
  null, so stale saved/recent dates (e.g. ADB 8 Jan) never show.
Guidance only; no personal/saved data edited or deleted.

## 26 Dec 2026 — GitHub Pages sync with shared version (Talha request)
- Pages copy was stale (last modified 25 Dec 20:52 UTC, no Recently
  Viewed). Regenerated root `index.html` + `assets/gv-0..5.js` from
  the current client build (`node scripts/build-github-pages.mjs`,
  394 images; chunks byte-identical, not re-pushed) and pushed 10
  changed/new files (index.html, App/catalogue/doors/easy-start/
  local-api/privacy/tools/recently-viewed, server actions) to
  shahbazkhan162207-source/global-visa-application-system `main`,
  commit `6b81ff8a21b610c8e24d7f3446c93d57a77e7f31`. Secret scan
  clean; no app.db/personal data. Sync record now 16 entries
  (missing 703cdee entry restored from remote head + record above).
- Security fix in same sync: `subscribeEmailAlerts` no longer
  reveals an existing subscription — new and existing emails get
  the identical generic response from caller inputs only (stored
  group/status never returned, returned token for an existing
  email is unstored), and unsubscribe answers generic success for
  unknown tokens. Client wording made generic to match.
- Verified live: Pages index byte-identical to local index.html,
  all 6 gv chunks HTTP 200, live screenshots show Viyora logo/
  hero + country-first Step 1 with flags/photos. Probe (same
  bundle): Pakistan → passport → Job → Europe → Germany →
  eligibility (incl. Pakistan Protector question) → Guide;
  choosing Chancenkarte and multi-country EURES (8 countries)
  put both in Recently Viewed (EURES as single Job · Germany),
  and tapping each reopened its exact Guide option. Audit pass,
  mobile overflow 0, no console errors.
  Live: https://shahbazkhan162207-source.github.io/global-visa-application-system/

## 26 Dec 2026 — Türkiye Scholarships IsDB Joint 2027 update
- Official source checked 26 Dec 2026 (YTB announcement dated
  23 Dec 2026):
  https://www.turkiyeburslari.gov.tr/news/ytb-islamic-development-bank-isdb-joint-scholarship-program-2027-applicaiton-period-128
- Catalogue entry `turkiye-burslari` only: status stays upcoming;
  title/deadlineNote/warning now state IsDB Joint Scholarship
  Program 2027 applications 10 Jan–20 Feb 2027 are official,
  while the general Türkiye Scholarships 2027 call is still not
  published (latest general announcement still the 2026 period).
  Deadline field 2027-02-20 is the IsDB Joint closing date only;
  upcoming status keeps days-left chips on "Check official page".
  IsDB facts added (YTB+IsDB co-funded; IsDB member countries /
  Muslim communities; Associate–PhD; stipend, accommodation
  support, tuition, health insurance, 1-year Turkish course,
  one-time round-trip airfare; apply only on official site;
  select "Yes" under "Joint Scholarship Programs"; eligible
  fields/countries list linked from announcement — no specific
  country claimed eligible). No stipend amount/fee/closing time
  invented (official page states none). Medical note kept
  (90% Bachelor Medicine/Dentistry/Pharmacy; no graduate
  health-sciences scholarships). Matching stale mentions of this
  entry updated: catalogue freshness line (doors.tsx EN/Roman
  Urdu), country-compare study line (tools.tsx), fee-table note
  (catalogue.ts). Guidance only; no personal/saved data edited.

## 27 Dec 2026 — GitHub Pages sync (Türkiye IsDB) + related-field expansion
- Remote head verified 6b81ff8 (no divergence; full tree compare:
  71 files identical, exactly 7 differed). Pages bundle rebuilt
  from current client (gv chunks byte-identical, only index.html
  changed) and pushed clean code only (no DB/secrets/personal
  data, sync metadata excluded): commit f3345a3 (Türkiye
  Scholarships IsDB Joint 2027 UPCOMING update + home opportunity
  cards/theme/App). Live Pages index verified byte-identical,
  all 6 gv chunks HTTP 200 byte-identical, home rendered.
- Owner order 27 Dec 2026: "Ek specific course agr nhi ha to us
  field ke show honi chahiye" — related-field expansion for every
  study field: exact course first, then every related course in
  the same field family (Computer Science -> Software/AI/Data/
  Cyber/Information Systems/Statistics/Computer Engineering;
  Dentist -> whole medical family; same for engineering,
  business, law, science, agriculture, design, arts, hospitality),
  labelled "Related same-field", never claimed as the exact
  course, other field families never shown, "All subjects" never
  counts. Applied in catalogue search (listingMatchesQuery),
  field selection tiers (listingMatchTier/directoryMatchTier —
  technology universities count as related for CS), Easy Start
  results + Guide universities/routes, Universities page, Study
  catalogue, CV-scan matches, and eligibility preferences
  (related non-clinical routes no longer hidden by the exact
  clinical Pre-Medical rule). Logic test: CS exact 12 routes,
  Dentist 6 exact + 14 related, Physics 0 exact + 8 related,
  Hotel 0 exact + 14 related — fallback fills previously empty
  exact-course lists. Pushed to GitHub Pages as commit aea452d;
  live index byte-identical again.

### Follow-up same shift — eligibility bug found by probe + final sync (27 Dec 2026)

- Probe (Pakistan → Study → Türkiye → Computer/CS Guide, then Study catalogue search "IsDB") showed 0 routes for a CS applicant with 80–89% marks. Root cause in `eligibility.ts`: multi-field routes whose minimum-marks text lists a high medical minimum (Türkiye: 90% Medicine/Dentistry/Pharmacy) applied that 90% to every applicant because the route also lists medical fields. Fixed: the medical minimum now applies only when the person chose a medical field. Verified by logic test: CS applicant verdict "check" (visible), Dentistry applicant 80–89% still "no" (90% rule intact for medical). Also fixed Guide directory total ("out of 0" while showing 4 related universities) to use the maximum page total.
- Rebuilt, Pages bundle rebuilt, pushed `index.html` + `eligibility.ts` + `easy-start.tsx` as commit `5ddb4e1`; live Pages `index.html` byte-identical after CDN refresh (4th fetch).
- Rendered checks: Study catalogue search "IsDB" shows 1 route — Türkiye Scholarships card with IsDB Joint Scholarship Program 2027, applications 10 January–20 February 2027, general 2027 call not published yet, UPCOMING labelling in catalogue text. Pakistan→Study→Türkiye CS Guide showed 4 related same-field universities labelled "exact course not proven" (exact-course-missing fallback working). Hajj & Umrah separate page and guest My Data (no login) opened; Back/Home present at every probed step; console errors none; broken images none; audit mobile 390px overflow 0.
- Data counts unchanged: durable rows 87 before and after (applications 1, checklist_items 6, user_profile 1, visa_updates 79, rest 0); guest getdashboard authenticated=false, personal sections empty. No DB/secrets/personal data/sync metadata pushed in any of the three syncs.

## 27 Dec 2026 — KAUST re-verify + Erasmus Mundus accuracy + Mundus Journalism example (research rotation)
- KAUST (official, checked 27 Dec 2026): Fall 2027 Round 2 deadline
  3 January 2027, dates tentative/may change, no closing
  hour/timezone stated. Sources:
  https://admissions.kaust.edu.sa/how-to-apply/admission-timelines
  and https://www.kaust.edu.sa/study/applying-to-kaust .
  Catalogue entry already showed exactly this; only last-checked
  moved 26 -> 27 Dec 2026, tentative + no-hour wording kept, no
  hour invented. Watchlist notes (server + local-api) updated the
  same way (verifiedAt 2026-12-27).
- Erasmus Mundus Joint Masters accuracy (official, checked
  27 Dec 2026): no single/central deadline — each
  programme/consortium sets its own scholarship deadline and the
  student applies directly to the programme, never to the
  European Commission; most applications October–January for the
  next academic year; scholarship deadlines are often earlier
  than self-funded deadlines. Official student page:
  https://erasmus-plus.ec.europa.eu/opportunities/opportunities-for-individuals/students/erasmus-mundus-joint-masters
  Official catalogue:
  https://www.eacea.ec.europa.eu/scholarships/erasmus-mundus-catalogue_en
  Catalogue entry already had deadline null (compare/Guide chip =
  "Check official page", no countdown) and the verified
  €1,400/month figure; now the exact "No single deadline — each
  programme has its own; most close Oct–Jan; check your
  programme's official page" wording is in the deadline note and
  the bold warning, the earlier-scholarship-deadline note and
  both official URLs were added, listing URL updated to the
  official student page above, last-checked 27 Dec 2026. No new
  amount/fee added. Updates watchlist gained an Erasmus Mundus
  entry (no openUntil, so it can never auto-close on an invented
  date) in server + local-api.
- NEW example programme listing `mundus-journalism` (official,
  checked 27 Dec 2026): Mundus Journalism — Erasmus Mundus
  Master's in Journalism, Media and Globalisation 2027–2029,
  application period 1 November 2026 – 10 January 2027, 13:00
  CET; results by 1 March 2027; 10–15 Erasmus Mundus scholarships
  expected, all nationalities; bachelor's complete before
  programme start; IT support only until 8 January 2027, 12:00
  CET. Sources: https://mundusjournalism.com/admissions and
  https://mundusjournalism.com/admissions/application-process .
  Title, deadline note and bold warning all label 10 Jan 2027 as
  this one programme's deadline only, not Erasmus Mundus as a
  whole. No tuition/amount/IELTS band invented (budget and IELTS
  = check official programme page; requirements entry points to
  the official application-process page). Updates watchlist
  gained a Mundus Journalism entry (openUntil 2027-01-10,
  verifiedAt 2026-12-27) in server + local-api;
  mundusjournalism.com added to the server official-domain gate
  and to the client source-country map (Multiple countries
  (Erasmus+)). Catalogue freshness line (doors.tsx EN/Roman
  Urdu) updated to match. Guidance only; no personal/saved data
  edited or deleted.

## 27 Dec 2026 (09:08 + 13:08 PKT shifts) — Work related-field + Eiffel/Hungaricum

- Work related-field expansion (same rule as Study): shared
  `WORK_TRADE_FAMILIES` / `WORK_SUB_TRADE` / `jobMatchTier` in
  `client/src/catalogue.ts`; Guide results, Guide destination work
  channels and Jobs door now show exact work first, then related
  same-field jobs labelled "Related same-field job" (eligibility
  downgraded to check with honest note), then general channels.
  Other families never shown for a chosen trade. Probe-verified
  390px: Pakistan → Job/Work → Middle East & Gulf → Qatar →
  Electrician/Plumber/Welder → Plumber → Guide: BEOE "Exact work"
  first, OEC/Qatar RP related-labelled. Visit flow probe-verified:
  Pakistan → Visit → UAE → questions → Guide, official u.ae link,
  fee/time check-official, Back/Home sticky every step.
- France Excellence Eiffel 2027 verified live 27 Dec 2026 on
  https://www.campusfrance.org/en/france-excellence-eiffel-scholarship-program
  (call opened Oct 2026; reception deadline 6 Jan 2027 included;
  results from 12 Apr 2027; only French institutions may submit).
  Card now carries bold warning: 6 Jan is institution-only, real
  deadline is the institution's earlier internal date, contact now,
  some may already be closed; 6 vs 8 Jan conflict kept.
  lastChecked 27 Dec 2026.
- Stipendium Hungaricum 2027/28 Pakistan: Tempus extended its
  portal to 1 Feb 2027 (official news 22 Dec 2026), but HEC pages
  reported conflicting 23–24 Dec 2026 (main page 1 Feb 16:00 PKT
  vs How to Apply/Eligibility 15 Jan 2027 16:00 PKT; HAT/USAT
  registration reportedly closing 15 Jan 2027) and www.hec.gov.pk
  was unreachable (ERR_CONNECTION_RESET) in live checks on
  27 Dec 2026, so HEC extension is unconfirmed. Card deadline
  field set to the Pakistan safe date 2027-01-15 with bold
  safe-date warning (both portals + test registration by
  15 Jan 2027 16:00 PKT unless HEC officially confirms).
  Official pages: https://www.hec.gov.pk/english/scholarshipsgrants/lao/shsp/Pages/How-to-Apply.aspx
  and https://www.hec.gov.pk/english/scholarshipsgrants/lao/SHSP/Pages/Eligibility-Criteria.aspx
  (fetched copies stale, previous cycle; live site unreachable).
- GitHub Pages sync 27 Dec 2026: clean code only pushed in parts
  (combined push hit HTTP 413): source 0933d8d, index.html
  27cc102, chunks 0a60b8b / 2f25986 / e72641c. Live Pages index
  and all 6 gv chunks verified HTTP 200 byte-identical to local.

## 27 Dec 2026 (17:08 PKT shift) — Eiffel/Hungaricum/Gates honest chips + Work exact-label fix

- France Excellence Eiffel 2027 re-verified live 27 Dec 2026 on
  https://www.campusfrance.org/en/actu/call-for-france-excellence-eiffel-applications-2027
  (headline: open until 8 Jan 2027; body: open until 6 Jan 2027,
  exclusively for French higher education institutions,
  applications solely by institutions). Catalogue URL now that
  call page; bold warning: 6 Jan 2027 is NOT the student
  deadline, real deadline is the institution's earlier internal
  date (many may have passed Nov–Dec 2026), contact International
  Relations office immediately; 6 vs 8 Jan conflict kept, safe
  institution date 6 Jan; results from 12 Apr 2027.
- Stipendium Hungaricum Pakistan: Tempus extension to 1 Feb 2027
  kept, but the previous "Pakistan safe date 15 Jan 2027" is
  REMOVED everywhere (catalogue, fee route, freshness line,
  tools compare, Updates watchlist server + local-api). Official
  HEC pages checked 27 Dec 2026 still show the previous cycle:
  https://www.hec.gov.pk/english/scholarshipsgrants/lao/shsp/Pages/How-to-Apply.aspx
  (HEC portal closing 15 Jan 2026 16:00 PKT; HAT/USAT test
  1 Feb 2026; both portals mandatory; nominations routed
  through HEC) and
  https://www.hec.gov.pk/english/scholarshipsgrants/lao/SHSP/Pages/Eligibility-Criteria.aspx
  (documents by 15 Jan 2026; HAT/USAT minimum 50%, HAT validity
  2 years, USAT 1 year). So no 2027/28 HEC date is confirmed;
  bold warning says confirm your HEC date yourself, complete
  both portals + test registration ASAP, do not wait for 1 Feb.
  Stored deadline is now the Tempus outer date 2027-02-01.
- Gates Cambridge 2027/8 re-verified live 27 Dec 2026 on
  https://www.gatescambridge.org/apply/timeline/ (course-
  dependent, usually 8 Dec 2026 or 6 Jan 2027, 23:59 UK time,
  by Course Funding Deadline; earlier Course Application
  Deadline wins for the whole application incl. references).
  Listing gained a bold warning; lastChecked 27 Dec 2026.
- No-countdown chips: new `deadlineChipLabel` on StudyListing /
  EasyResult / CompareItem. Eiffel, Gates and Hungaricum show
  an honest label instead of days-left on Guide, Compare,
  Saved alerts, Updates, Personal Report and calendar export —
  the stored date still drives expiry/sorting only. Erasmus
  Mundus re-checked: deadline null, no fixed countdown anywhere;
  per-programme wording already in place.
- Work related-field honesty fix: sub-trades with no exact
  catalogue channel (Pharmacist, Dentist, Lab Tech, Care,
  Waiter, Hotel Desk, HVAC, Data/AI, Sales, Office, Tailor,
  Beauty, Other) no longer label Doctor/All-trades channels
  "Exact work" — they show Related same-field / General only;
  Security Guard now correctly exact. Exact-first + related
  labelling otherwise unchanged.
- Guidance only; no personal/saved data edited or deleted.

## 27 Dec 2026 (owner order: best design/UI/UX from top visa apps, our own way)
Research report: ~/workspace/research_notes/top-visa-apps-features-to-adopt-20261227-1212/report.md
(Atlys/iVisa/Sherpa/ApplyBoard/Studyportals/Relocate.me/Jobbatical/Nusuk/VisaField,
accessed 27 Dec 2026; company claims labelled as claims in the report).
Adopted in our own way, guidance-only, no branding/content copied, no agent
fee/commission/submission/guarantee/success %:
- Certainty UX already present (Guide 5 answers: can you apply / total real
  cost / last date / documents / next step; why-this-matches + what-is-missing;
  cited source + last-checked; deadline/apply-by chips incl. no-countdown
  chip labels) — kept and strengthened.
- NEW client/src/certainty.tsx: FeeTransparencyCard on every Guide option
  (official fee only inside official site / agent extra not needed, paid
  guarantee = scam sign / Viyora Rs 0, no documents taken; no invented agent
  price) + compact navy/gold strip on Study catalogue cards.
- NEW SelfTrackingTimeline in the chosen-option panel: Search & choose →
  Documents ready → Submit on official site yourself → Decision → Visa &
  travel; user ticks stages on own device (localStorage), NEXT badge,
  progress bar, apply-by line (chip label when no-countdown). Viyora submits
  and tracks nothing.
- Compare (Guide) now shows Total real cost row beside Fee/cost.
Already present from earlier shifts and re-verified this shift: eligibility-
first with reasons/gaps + related same-field alternatives (never blank dead
end), Atlys-style tall country photo cards TYPE/VALID/FEES, navy/royal-blue/
gold colouring, plain-language home search, Best Match with reasons (no %),
saved/wishlist, recently viewed, Updates country-first with category colours
and NEW/CHANGED/CLOSED, scam checker, on-device photo/doc checker, fee
calculator. KAUST last-checked 27 Dec 2026 confirmed in catalogue.
Hungary note: later steer said "safe-date 15 Jan warning" — the earlier,
more specific honesty rule stands: 15 Jan 2027 is NOT presented as a
confirmed HEC date (official HEC pages checked 27 Dec 2026 still show the
previous cycle); bold do-not-wait-for-1-Feb warning kept.
GitHub Pages sync 27 Dec 2026 (this shift): clean code only pushed in parts
(source commits 4dfb53f, 12cbd16, 2394604; Pages index e733747 then 8e9407c;
chunks unchanged). Live Pages verified HTTP 200, index byte-identical to
local build, containing Eiffel/Hungaricum warnings + certainty UX; all 6
gv chunks HTTP 200. No DB/secrets/personal data pushed; DATA-PLAN.md itself
is not in the public repo.

## 27 Dec 2026 — Performance pass (owner: "bilkul smooth fluent, kisi cheez mein 0.01 sec ka bhi time na lage, jitna bhi traffic ho")
Measured BEFORE: Muse bundle JS 3.1 MB (gzip 1.02 MB) + CSS 107 KB; GitHub Pages first load ~13.3 MB raw / ~7.6 MB gzip ALL blocking before first paint (3.3 MB inline index + 6 classic-script photo chunks 9.6 MB, no caching); brand intro held every open 2.5 s; 10 Google font families render-blocking on every load even for English; home rendered 197 country buttons + ~394 images; Updates rendered all ~57-80 cards with status regex/date-parse repeated in filter/sort/count/render; dashboard = 8 sequential DB queries (profile twice); universities search rebuilt lowercase haystacks for 10k records per query.
Optimised: brand ~1 s + tap-to-skip (still every open/reopen); script fonts only when that language is chosen (English/Roman Urdu = zero font download, audit external requests 0); hero search state isolated (typing no longer re-renders whole home); country picker renders 48 + Show more, Updates 20 + Show more (archived renders only when opened), effective-status memoised; content-visibility on cards/rows; lazy photos/flags (first hero eager/high, rest lazy), country cards first row eager; dashboard cache staleTime 60 s/gcTime 30 min/no refetch-on-focus, slim loading line instead of layout-pushing skeleton; pdf-lib dynamic-imported only when a PDF is built (note: platform bundler has no code-splitting, so it still ships in the one JS file — execution deferred, parse not; splitting languages/catalogue is the next lever if platform adds chunking); server dashboard queries parallel + single profile read; universities prebuilt search index (server + local-api); migration 0011 indexes (checklist application, applications account+updated, sessions token, updates url); tap feedback + touch-action manipulation.
GitHub Pages redesign (scripts/build-github-pages.mjs): index.html 5.5 KB shell + hashed cached assets/app-*.js/css + photo/flag chunks (WebP, 7.53 MB total, home-critical first) streamed AFTER first paint via __GVref lazy references + PhotoImg refresh on gv-photos-ready. First load now ~3.2 MB raw / ~1.05 MB gzip to interactive (was 13.3/7.6 MB blocking); repeat visits reuse cached app/CSS/chunks. Two live-photo bugs found by screenshot check and fixed (React same-reference src skip; PhotoImg string-type guard) — final live screenshots show hero collage + picker photos/flags.
Verified: audit pass (mobile overflow 0, console 0, broken images 0, external requests 0, cold launch ~1.5 s in audit); 390px probe home -> Pakistan -> purpose (all 8 categories) -> Study -> Europe, hero search typing/suggestions, Updates country badges (20 rendered + Show more 20/57), Hajj separate page, My Data guest — settle ~103-180 ms per tap, console/broken 0; home reload images 31 (lazy) vs ~394 before. Saved data preserved (durable rows unchanged by edit; sandbox=durable counts in audit).
GitHub sync: clean code only, parts f62ded3 (source) / 465f105 (app) / 2abdef8+a3ef138+d02a048 (photo chunks) / 5ca40e5 + 57b5427 (PhotoImg fixes). Live Pages index byte-identical, app/css/gv assets HTTP 200 byte-identical, live screenshots verified. No DB/secrets/personal data pushed; DATA-PLAN.md not in public repo.
Honest limits / traffic notes: 0.01 s for everything is not physically guaranteeable — first load still downloads ~1 MB gzip JS (25 languages + catalogue in one bundle) and phone/internet speed decides; after that, taps are local and measured ~0.1 s settle in probe. GitHub Pages is a static CDN (scales to large traffic for reads; saved data is per-device). Muse space server actions + SQLite suit current scale; at ~10k daily users add CDN caching for updates feed + connection pooling/Postgres; at 100k-1M, split language/catalogue bundles, move photos to CDN image files (needs binary-capable deploy), and cache university directory server-side (already 24 h in-memory). No capacity numbers claimed beyond this.

## 27 Dec 2026 — Professional backend + mid-flow compulsory login (owner: "sab kuch backend pa be… codes be professional… no login needed khatam kro… login proper work krna chaya… start ma he agr aya to shaid na kra… sab final kro front end back end A to Z, developer ko review ka lia bjn")

Login rule supersedes 24 Dec open/no-login: steps first (home country,
purpose, destination, eligibility), compulsory login in the middle before
Guide/result/catalogue, answers preserved (state + localStorage pending
guide), exact Guide opens after login. All "no login needed/open" wording
removed from user-facing strings (main Quad languages rewritten; extra-
language dictionaries fall back to the new English rather than showing the
old claim). Identity: one user_account table, providers google (ID-token
JWKS verification implemented, client ID empty until owner Google app +
domain — honest refusal, never fake), platform (verified hosting identity,
works/testable now), password (legacy CNIC). Subject/email hashed, email
masked, no Google/platform passwords. On login: saveInterest (details +
interest group + consent) and mergeDeviceData (applications/checklists/
saved/file/profile/CV/vault deduped, nothing deleted). Migration 0013:
user_interests + provider columns + unique subject indexes + fixed
composite indexes (0012 name collisions) + dedupe. Guards module: real
dates, secret-key JSON refusal, caps, constant-time compare, burst limits
(login/search/research/email). Admin aggregate-only incl. interests/groups;
non-owner gets zeros. Static Pages parity: new actions, honest Google
launch gate. Three http catalogue links verified HTTPS 27 Dec 2026
(CampusChina http redirects to https; NSERC now nserc-crsng.canada.ca
CGRS-D page 200; Serbia PDF https 200) and updated. Tests: bun test 9/9
guards; scripts/check-repo.mjs (secrets/http/console/TODO) green; package
scripts test/check. Docs finalised: README, BACKEND.md, LAUNCH-CHECKLIST.md,
SECURITY.md, DEVELOPER-REVIEW.md, .env.example (placeholders only).
Owner launch steps remain: domain/HTTPS, Google OAuth client ID in
client/src/auth-config.ts + server/src/auth.ts, email provider +
SPF/DKIM/DMARC, production DB/backups. No email sent, no fake login.

## 27 Dec 2026 — Login repair: working sign-in end-to-end (owner: "login proper work krna chaya ab")
Defect found: in environments with no hosting viewer identity
(platformAvailable=false, verified via getAccountStatus) the gate's
only visible button was "Continue with Google", which honestly
cannot sign in until the owner's Google OAuth app + domain exist —
so login did not actually work there and durable accounts/sessions/
interests were 0.
Fix: real email + password account as the working sign-in today
(server createEmailAccount/loginWithEmail/
resetEmailPasswordWithRecoveryKey in server/src/auth.ts; form
client/src/email-auth.tsx at the mid-flow gate + My Data card;
email hashed+masked, PBKDF2, lockout, one-time recovery key).
Order at gate: signed-in platform account (when available) →
email account → Google last, labelled "at public launch" with the
honest owner-setup note visible without a click. Static Pages copy:
same form, device-only account labelled on screen. After login a
visible banner confirms interest saved with its group (or warns
honestly and keeps the pending Guide for retry); footer/gate/terms
password wording corrected (Viyora password only on Viyora's form).
Evidence (sandbox, TEST cleaned): accounts 0 → TEST A/B created
(ids 1/2), sessions created, interests study:germany (A) /
work:canada (B); partition: each getMyInterests returned only its
own; wrong password rejected; logout invalidated session
(authenticated=false); re-login OK, interest persisted; both TEST
accounts deleted (login then fails). Probe 390px full flow:
Pakistan → Study → Europe → Germany → eligibility answers → login
gate mid-process (answers saved, study·Germany) → create TEST
account → recovery key → exact Germany Study Guide with same
answers + "Signed in ✓ interest (study:germany) saved" banner →
reload → My Data still signed in (Sign out present) → sign out →
sign back in via UI OK. Whole-system 390 recheck: Home/Updates/
Hajj/My Data console-clean, audit pass, mobile overflow 0.
GitHub sync: source+docs commit 83c99f7, Pages commit b564976;
live Pages index + app JS byte-identical (sha256 match), HTTP 200,
login strings present. Developer package updated (README, BACKEND,
LAUNCH-CHECKLIST, DEVELOPER-REVIEW, SECURITY). Google live sign-in
still honestly waits for owner domain + Google developer app
(LAUNCH-CHECKLIST B2); never faked.

## 27 Dec 2026 (evening) — Multi-field selection + Hajj/Umrah calculator wizard
Owner asks: (1) "at a time hum log diferent fields be slect kr sakta
han jaisa cs or IT ya software mtlb hum chata hon ka in sab ka related
universities batao to wo be dikhn"; (2) "hajj umrah expense calculator
thora confusing hn usa user friendly or easy banaoo ui/ux baitar kro".
Multi-field: Study broad-field + exact-course steps and Work
broad-trade + exact-work steps are multi-select (tick boxes, selected
count + names, sticky Continue, Back preserves ticks, "All fields"
exclusive, unticking a family removes only its exact courses).
Selections stored comma-joined (old single values still parse).
field-groups matching is union-based: exact = matches ANY ticked exact
course (labelled by name, e.g. "Exact course: Computer Science (CS) +
IT / Networks"), related = same family of any ticked field, labelled
"Related same-field". Guide + destination spotlight show all ticked
fields together, exact first, filter chips (All selected fields (n) /
one field), Best Match badge on top eligible exact card when >1 exact
course ticked; eligibility still applied. Home search detects several
fields/courses/trades and pre-ticks them. Login interest detailsJson
now carries selectedFields/selectedCourses/selectedWork/
selectedExactWork. Hajj calculator: same verified figures/quotes, new
one-question-at-a-time wizard (Umrah ya Hajj? → kitne log + bachay age
bands → raatein + hotel Haram se kitna qareeb / govt long-short →
sharing double/triple/quad or qurbani → rates grouped → saaf result:
kul kharcha, per person, har cheez alag line with OFFICIAL / ESTIMATE
/ YOUR QUOTE badges, change-answer chips, share/download summary,
Back preserves answers). No prices invented; visa US$101 official,
govt Hajj Rs 12,00,000 long / Rs 13,00,000 short official, rest user
quotes. Fixes found in probe: selected-card contrast (theme gradient
rule matched bg-[#15803d]/8), child age-band buttons squeezed, visa
line showed US$0 in USD with blank rate (now rate 1 in USD; other
currency blank rate shows honest warning, never an invented rate).
Evidence (390px probe, sandbox): Pakistan → Study → Europe → Germany
→ Tuition-Free → tick Computer/IT → tick CS + Software + IT ("Continue
with 3 selected") → Back → ticks preserved (still 3) → Master/MS,
Bachelor done, CGPA 3.0–3.49, IELTS 6.5, HAT 60+, no GRE → mid-flow
login → Guide summary "Computer Science (CS) + Software Engineering +
IT / Networks", chips All selected fields (3)/CS/Software/IT, Software
chip filtered to 0 exact + 2 related same-field universities, exact/
related labels present. Hajj: family example 2 adults + 1 child age 4,
12 nights STANDARD triple, test quotes flight US$400/transport US$50
→ result card total + per person + itemised lines; Government Hajj
long 2 adults (child under 12 excluded with warning) = Rs 2,400,000
OFFICIAL; after fix visa line US$101 × 3 = US$303. Audit pass,
mobile overflow 0, console clean. GitHub sync + live verify below.
GitHub sync done: source commit 8de37c8, Pages commit 13ba1b5; live
Pages index + app-ae46641ea7.js byte-identical (sha256 match),
HTTP 200, multi-field + wizard strings present live. Code ZIP
regenerated: your_files/viyora-code/
Viyora-Full-Code-Frontend-Backend-Database.zip (97 files, frontend +
backend + database, stale hashed builds removed, secret-pattern scan
clean, no app.db/.env). Google login + email sending still owner
launch setup (domain, Google app, email provider) — not claimed live.

## 27 Dec 2026 — Software khud rates batayega (Hajj calculator + whole-software clarity + supervisors + job + visit)
User fault: Hajj calculator asked user to type flight/hotel/transport
USD rates. Fix: software tells dated OFFICIAL/ESTIMATE ranges, user
only easy choices; own rate optional small link. Same sweep across
Fees/Currency/Funds/Cost/Family/Savings/Salary/Marks/Practice/
FinalCheck/Personal Report/File Builder/email alerts/tracker.
Sources checked 27 Dec 2026 (URLs verbatim):
- Umrah visa US$101 official: https://ksavisa.sa/visa/umrah/details ; https://www.darbiya.com/umrah/visa ; https://bilaltravels.net/umrah-visa-fee/
- Insurance SAR 87–180 estimate: https://blog.wego.com/2026-umrah-visa-price/ ; https://umrahdiy.co/umrah-travel-insurance-guide/
- Flight Pakistan–Saudi Rs 110,000–220,000 estimate: https://bonitatravelandtours.com/umrah-ticket-price-from-pakistan/ ; https://www.punjkash.com/
- Hotels SAR/night by distance estimate: https://easynusuk.com/articles/umrah-cost-2026/
- Transport components estimate: https://anwaaralharmain.com/umrah-transport ; https://alharamumrahcabs.com/umrah-transport-pakistan ; https://raahiumrahtransport.com/ ; https://alharmaintransportation.com/umrah-taxi-prices/
- Food SAR/day estimate: https://staynearharam.com/expenses/food-costs-per-day/
- Qurbani SAR 706–720 official: https://hisartour.com/hady/ ; https://saudigazette.com.sa/article/661297/saudi-arabia/adahi-offers-hady-vouchers-for-hajj-at-unified-price-of-sr720
- Private Hajj indicative estimate: https://www.raahigroup.com/hajj/hajj-2027-packages ; https://www.raahigroup.com/hajj/private-hajj-packages-2027 ; https://kimi.pk/blogs/detailed-hajj-1448h-pakistan-complete-reference ; https://countryclubtravels.com/hajj-packages
- FX SBP interbank close 24 Dec 2026 checked 27 Dec 2026: https://expresspakistan.pk/foreign-currency-rates-pakistan-today/
- Supervisors added 27 Dec 2026 (official profiles only, email only
  where publicly listed): https://www.kaust.edu.sa/en/study/faculty/salim-albabili ; https://www.kaust.edu.sa/en/study/faculty/aamir-farooq ; https://www.hbku.edu.qa/en/staff/sahar-daas ; https://www.hbku.edu.qa/en/staff/georges-nemer ; https://www.hbku.edu.qa/en/staff/jouke-jan-hottenga ; https://www.hbku.edu.qa/en/staff/mohammed-ghaly ; https://www.hbku.edu.qa/en/staff/mohammad-al-saidi ; https://www.hbku.edu.qa/en/staff/ozcan-ozturk ; https://www.hbku.edu.qa/en/staff/luluwah-al-fagih ; https://www.hbku.edu.qa/en/staff/ilias-banteka
- Visit: Pakistan passport 29 destinations (11 visa-free + 15 VOA +
  3 ETA, Henley) checked 27 Dec 2026: https://gulfnews.com/world/asia/pakistan/pakistani-passport-august-update-full-list-of-visa-free-voa-and-e-visa-destinations-1.500634732 ; https://english.aaj.tv/news/330479098
- US B1/B2 US$185 checked Dec 2026: https://visafeesexplained.com/united-states/
- Schengen refusal/insurance €30,000: https://travel.pk/visa/schengen-refusal-letter/ ; https://blog.wego.com/schengen-visa-rejection-2026/
Daily supervisor research: 24/7 shifts must research supervisors
daily — new verified official profiles, accepting-status changes,
dead profile links, expand universities/fields, report meaningful
additions. Never invent supervisors/emails.
- Business visitor permitted activities/invitation checked 27 Dec 2026: https://envoyatlas.com/en/visa-guide/united-kingdom/business-visa/ ; https://ukvisa.blog/business-visitor-visa-uk/

## 27 Dec 2026 (evening) — Country-mismatch AGAIN + easy country change + catalogue corrections
Shahbaz video: Family Guide still showed UK Family visa /
travel.state.gov / canada.ca links, Canada Super Visa text, gov.uk
fee sources. Cause: first fix only hid links when a destination was
saved; step TEXT/fees/sources were never scoped, and with no saved
destination every country's links showed. Live GitHub Pages bundle
was the same as local (not cache). Fix: Guide process steps, links,
fees, times, sources strictly scoped to selected destination
(sentence/clause-level removal of other-country mentions in all 4
languages); no destination = neutral steps, no country examples;
no verified link = honest empty state. Generic roadmap removed
from Guide. Visa-ratio card no longer links European Commission
for non-Schengen destinations. Matrix test: 197 countries + any x
8 categories = 1,584 combos, 0 leaks. Country count fixed: COUNTRIES
194 -> 197 (Côte d'Ivoire, Hong Kong, Kosovo added), matching
ALL_COUNTRIES_SORTED 197 everywhere.
Easy country change (owner verbatim same evening): always-visible
sticky bar "Main yahan hoon | Passport | Jana hai" in flow + Guide;
tap a chip changes only that country on the same screen, answers
preserved, Cancel changes nothing; Back is one simple step.
Catalogue corrections verified 27 Dec 2026, official sources only
(URLs verbatim):
- Australia Awards Pakistan CLOSED (opened 1 Feb 2026 09:00 AEDT,
  closed 30 Apr 2026 14:00 AEST; next intake not yet announced):
  https://www.dfat.gov.au/people-to-people/australia-awards/australia-awards-scholarships-opening-and-closing-dates
- Fulbright Pakistan 2027 CLOSED, deadline was 1 Apr 2026, next
  cycle not yet announced: https://www.usefp.org/scholarships/fulbright-degree.cfm
- Romania MFA 2026-2027 CLOSED (16 Feb-31 Mar 2026, results around
  15 Jul 2026), 2027-2028 not yet announced; non-EU, online only,
  medicine/dental/pharmacy not awarded, apostilled documents:
  https://studyinromania.gov.ro/mfa_2026-2027 and https://www.mae.ro/en/node/10251
- JJ/WBGSP 2027 re-verified unchanged (Window #1 18 Jan-26 Feb
  2027, Window #2 29 Mar-21 May 2027; admission-first: form link
  only to unconditionally admitted + shortlisted candidates, 44
  programmes / 24 universities): https://www.worldbank.org/en/programs/scholarships/jj-wbgsp
- Korea GKS Graduate 2027 still UPCOMING, guidelines February,
  submission Feb-Mar, no exact date announced:
  https://www.studyinkorea.go.kr/ko/plan/scholarship.do
- Eiffel old Updates row merges into current verified row
  (programme alias in topicKey); Updates UI always shows
  institution-only/internal-deadline-earlier chip + warning for any
  Eiffel row, never a false student countdown.

## Country-scope root fix, round 2 (27 Dec 2026, owner pasted China
Family Guide still showing UK/US/Canada/Schengen steps, fees, sources,
roadmap and statistics under an "only China" banner; then: test every
origin -> destination combination, Family/Spouse first, then others)

Root cause: the earlier fix only sentence-filtered a generic
multi-country step list, and the GitHub Pages build the owner opened
still rendered that generic text. Round 2 removes the generic list
entirely: `client/src/process-steps.tsx` now generates steps for the
ONE selected destination only (verified route for that destination,
or neutral destination-only steps + honest "no verified official link
loaded yet" state). Study/Work never render a visitor route. A
strengthened scrubber drops third-country sentences from free-text
help lines and option cards (destination, user's own origin, and
Schengen/EU for Schengen destinations are the only allowed mentions);
links that themselves name a third country are swapped for the
destination's verified guide link or removed. Hajj/Umrah: Pakistan
MoRA route only for Pakistani passport holders; other origins get
the Saudi Nusuk route. Visa-ratio card: Schengen/US/Canada ratios
only on matching destination + door; other destinations (e.g. China)
get an honest no-ratio state with no statistics link.

China official route added (researched 27 Dec 2026, official Chinese
government pages only; no China fee invented — fee depends on
nationality/entries/speed, verify on the official portal):
- China Online Visa Application (official portal, register with own
  email, choose embassy/consulate for residence country):
  https://consular.mfa.gov.cn/VISA/
- Instructions for Applying for a Visa to the People's Republic of
  China (Chinese Embassy page dated 7 Dec 2026): Q1 family reunion
  over 180 days, Q2 family visit up to 180 days, S1 dependant over
  180 days, S2 family visit up to 180 days, M business, L tourism,
  G transit, X1/X2 study, Z work; Q1/S1 holders apply for a
  foreigner's residence permit within 30 days of entry; no separate
  medical-treatment category listed:
  https://se.china-embassy.gov.cn/eng/lsfw_0/swe123/202303/t20230314_11041349.htm

Rendered-Guide text matrix (`tests/guide-country-scope.test.ts`,
scans process steps in all 4 languages + fees/times/link labels and
URLs, option cards, visa-ratio card, visit guide; origins Pakistan,
India, Bangladesh, UAE, UK, USA, Nigeria, Philippines):
- Family/Spouse FIRST: sample 8 origins x 10 destinations = 80
  combos, 0 leaks; every destination 8 x 197 = 1,576 combos, 0
  leaks. Owner exact example (India -> China, Parent, live together
  long-term): Q1/Q2/S1/S2 + consular.mfa.gov.cn + residence permit
  within 30 days present; UK/US/Canada/Schengen/gov.uk/
  travel.state.gov/canada.ca/home-affairs.ec.europa.eu absent.
- All 8 categories: sample 640 combos, 0 leaks; every destination
  (Pakistan + India origins) 3,152 combos, 0 leaks; Study/Work/
  Visit/Hajj option cards 256 combos, 0 leaks; no destination =
  neutral steps naming no country.
- Phone-width probe of the exact owner flow (India -> China Family)
  confirmed rendered Guide: China Q1/Q2/S1/S2 steps, official China
  links, no other-country text, no console errors.

## Research rotation shift (28 Dec 2026, 01:08 PKT)
Confirmed previous queued corrections already live (27 Dec 2026
official checks): Australia Awards Pakistan CLOSED 30 Apr 2026
(dfat.gov.au), Fulbright USEFP CLOSED deadline 1 Apr 2026
(usefp.org), Romania MFA CLOSED 31 Mar 2026 non-EU/online-only/
medicine-dental-pharmacy excluded/apostille (studyinromania.gov.ro,
mae.ro), JJ/WBGSP 2027 W1 18 Jan-26 Feb + W2 29 Mar-21 May 2027
admission-first bold warning 44 programmes/24 universities
(worldbank.org), GKS Graduate 2027 UPCOMING Feb-Mar no fixed
countdown (studyinkorea.go.kr), Eiffel Updates chip
institution-only/internal-earlier/safe 6 Jan 2027/6-vs-8 conflict.
New this shift (last-checked 28 Dec 2026): Hajj 2027 Pakistan
Government scheme OPEN, registration reopened 21 Dec 2026
(18/12/2026 notice), first-come-first-served, no official closing
date or seat count announced - check official portal immediately
(mora.gov.pk); Stipendium Hungaricum HEC pages re-checked 28 Dec
still previous cycle, bold do-not-wait warning kept, 15 Jan 2027
not a confirmed HEC date (hec.gov.pk); Chevening Pakistan
2027-2028 CLOSED re-checked 28 Dec, next round not announced, no
guessed date (https://www.chevening.org/scholarship/pakistan/).
JJ/WBGSP deadline chip now reads admission-first with both window
closing dates instead of a May countdown. Guidance only.

## Shift 28 Dec 2026 05:08 PKT (Sweden / Ireland / Hajj notice)
SI Global Professionals 2027/28 re-verified 28 Dec 2026 (si.se):
34 eligible citizenships only, Pakistan NOT eligible (status
not-open-pakistan, bold warning + chip); eligible: University
Admissions 16 Oct 2026-15 Jan 2027 first, SI portal 8-24 Feb 2027
14:59 CET, results 22 Apr 2027; fields Governance/Public Health/
Entrepreneurship-Innovation/STEM, work+leadership (3,000 hrs most
countries). https://si.se/en/apply/scholarships/swedish-institute-scholarships-for-global-professionals/
SI Pioneering Women in STEM: female citizens of 10 listed
countries only, Pakistan not eligible, same key dates.
https://si.se/en/apply/scholarships/pioneeringwomeninstem/
Ireland GOI-IES 2027 call not yet published (hea.ie re-checked
28 Dec 2026), UPCOMING no guessed deadline; 2026 terms labelled
previous call, preparation only. https://hea.ie/policy/internationalisation/goi-ies/
Hajj 2027 official MoRA reopening notice linked on Hajj page:
https://www.mora.gov.pk/NewsDetail/ZWFjMTE4OWEtNTk2Mi00Y2Q0LTllOTYtNDZiZWU3YTg0ZTkz
(no closing date/seat count in official text; OPEN first-come).

## Shift 28 Dec 2026 09:08 PKT (Chevening / Erasmus)
Chevening Pakistan 2027-2028 CLOSED re-checked 28 Dec 2026, no
reopening date announced, no guessed month/countdown
(https://www.chevening.org/scholarship/pakistan/).
Erasmus Mundus Joint Masters re-checked 28 Dec 2026: apply
directly to institution/consortium, most applications Oct-Jan,
each programme own requirements/deadline, NO single deadline and
NO central form; bold warning on card.
https://erasmus-plus.ec.europa.eu/opportunities/individuals/students/erasmus-mundus-joint-masters

## Shift 28 Dec 2026 17:10 PKT (KAUST Round 3 / CSC re-check)
KAUST Fall 2027 re-checked 28 Dec 2026 on official timeline
https://admissions.kaust.edu.sa/how-to-apply/admission-timelines :
Round 2 deadline 3 January 2027 (decisions by 17 March 2027),
Round 3 opens 4 January 2027, deadline 21 March 2027 (decisions
by 12 May 2027); dates tentative. Listing deadline now stores the
final Round 3 date with a chip label naming both rounds so users
are not misled that KAUST fully closes on 3 Jan; Guide/freshness
text and Updates seed updated, last-checked 28 Dec 2026.
CSC China via HEC re-checked 28 Dec 2026 on official
https://www.hec.gov.pk/english/HECAnnouncements/Pages/cgs.aspx :
61 seats (25 Bachelors, 21 Masters, 15 PhD), HEC portal deadline
Tuesday 5 January 2027 04:00 PM PKT, only SUBMITTED applications
considered, both portals; last-checked updated to 28 Dec 2026.
28 Dec corrections confirmed still in catalogue: Chevening /
Australia Awards / Fulbright / Romania CLOSED no guessed dates,
Erasmus per-programme, JJ/WBGSP admission-first, GKS Graduate
upcoming no invented date, Eiffel institution-only, Sweden SI
Pakistan-ineligible, Ireland GOI-IES unpublished, Hajj 2027
separate page OPEN first-come no invented closing/seats.
Guidance only; no guarantee, no fees/documents collected.

## Denmark Work route added 28 Dec 2026 (Talha change request)
Denmark had no Work card/Guide (generic steps only, Work search empty).
Verified 28 Dec 2026: official SIRI page
https://www.nyidanmark.dk/en-GB/News-Front-Page/2026/10/New-work-scheme-at-SIRI-per-1-January-2027
(published 13-10-2026, updated 18-12-2026) confirms the Collective
Agreement Scheme from 1 Jan 2027: collective-agreement-covered job,
SIRI-certified employer, citizens of 16 countries only, DKK 322,000
(2026 level) on that page. The 2027-level amounts (Collective
Agreement DKK 333,000; Pay Limit/Fast Track DKK 571,000;
Supplementary Pay Limit DKK 462,000; SIRI work fee DKK 6,395, family
DKK 2,805) and the 16-country list (Albania, Australia, Brazil,
Canada, China incl. Hong Kong, India, Japan, Malaysia, Moldova,
Montenegro, North Macedonia, Serbia, Singapore, Ukraine, UK, USA —
Pakistan NOT listed) are SIRI's December 2026 announcements as
reported by Deloitte Denmark
https://www.deloitte.com/dk/en/services/tax/perspectives/immigration-news-december-2026.html
and KPMG Denmark
https://kpmg.com/dk/en/insights/mobility/danish-immigration-updates-requirements-updates-2027.html
— the official application pages launch 1 Jan 2027, so every surface
says confirm there before applying. Official scheme pages:
https://www.nyidanmark.dk/en-GB/Applying/Work/Pay-limit-scheme and
https://www.nyidanmark.dk/en-GB/Applying/Work/Beloebsordningerne/Supplementary%20Pay%20Limit%20scheme
(still showing 2026 amounts when checked 28 Dec 2026).
Added: JOB_CHANNELS denmark-work-siri with bold Pakistan-ineligible
warning + agent-scam warning (other Denmark routes stay open),
JobChannel.warning rendered on Work card/Guide/compare, FEE_ROUTES
denmark-work ("What you really pay" via costNote DKK 6,395),
Updates WATCHLIST (3 SIRI pages) + nyidanmark.dk search query +
official-domain allowlist entry.

## Türkiye–IsDB / Hungary correction 28 Dec 2026 (scheduled shift)
Official YTB announcement https://turkiyeburslari.gov.tr/news/ytb-islamic-development-bank-isdb-joint-scholarship-program-2027-applicaiton-period-128
(23 Dec 2026): IsDB Joint applications 10 Jan–20 Feb 2027, only via
official Türkiye Scholarships website, select Yes under Joint
Scholarship Programs. Official eligible-fields/countries PDF linked
there (https://storagetbbsweb.blob.core.windows.net/tbbsweb/Contents/YTB-IsDB-Joint-Scholarship-Program-2027.pdf):
Pakistan ONLY in PhD Merit/High Technology list, NOT in Associate/
Bachelor/Master (LDMC) lists — card/Guide/fee note/Updates now say
boldly Pakistan = PhD high-technology only; general 2027 call separate.
Hungary: official Tempus news 22 Dec 2026 extends Hungarian portal to
1 Feb 2027 (https://stipendiumhungaricum.hu/news/application-deadline-extended-to-1-february-2027-important-updates-for-applicants/),
so 1 Feb kept with provenance; original deadline 15 Jan 2027 14:00 CET
(18:00 PKT) stated, Pakistan guidance: HEC nomination/portal required,
HEC 2027-28 deadline NOT confirmed, finish both portals well before
15 Jan, never state HEC time as confirmed.
GitHub Pages copy: no git repo/connector route in this edit session —
sync not done here, blocker reported.

## Denmark dedicated Guide added 28 Dec 2026 (Talha change request)
The Denmark Work card/fee/Updates existed (above) but selecting
Denmark for Work still showed generic Guide steps. Added
denmarkWorkSteps in client/src/process-steps.tsx: dedicated
Work/SIRI steps (Collective Agreement DKK 333,000, 16 listed
countries only, Pakistan-ineligible + agent-scam warning when the
user's origin is Pakistan, generic citizenship-check warning for
other origins; Pay Limit/Fast Track DKK 571,000; Supplementary
DKK 462,000; SIRI fee DKK 6,395 from 1 Jan 2027, confirm on the
official pages launching that day; other Denmark routes stay
open) with the three official nyidanmark.dk links recorded above.
Fee card (catalogue costNote) and card/compare warning now also
carry the 16-country/Pakistan-ineligible warning. Fixed the
Pakistan-government channel filter (BEOE/OEC by id only) which
had hidden the Denmark card for non-Pakistani nationalities
because its title mentions Pakistan. Sources: same verified
28 Dec 2026 SIRI/nyidanmark.dk pages and Deloitte/KPMG Denmark
announcement reports recorded in the section above — no new
external source.

## Denmark Work Step 1 names the 16 countries 28 Dec 2026 (Talha request)
Step 1 of denmarkWorkSteps (both Pakistan-origin and other-origin
variants, all four languages) now names the Collective Agreement
Scheme's 16 eligible countries itself — Albania, Australia, Brazil,
Canada, China incl. Hong Kong, India, Japan, Malaysia, Moldova,
Montenegro, North Macedonia, Serbia, Singapore, Ukraine, UK, USA —
so the user does not have to rely on the card below. Figures
(DKK 333,000 / 571,000 / 462,000 / 6,395), the Pakistan-ineligible
warning and the agent-scam warning are unchanged. Same verified
28 Dec 2026 SIRI/Deloitte/KPMG sources recorded above — no new
external source. The country-scope matrix test and allowedSet()
permit exactly those 16 names for Denmark Work only.

## Galtian check + attractive upgrade 28 Dec 2026 (owner request)
Full check run before changing anything: test suite 19/19 pass
(country-scope matrices 1,576 spouse + 3,152 all-category + 256
option-card combos, 0 leaks); catalogue scan — no duplicate study/job
ids, no OPEN listing with a passed deadline, all deadlines valid ISO,
all official links https; 197 countries = 197 unique, 197 country
photos, 25 languages ready; no dead buttons, placeholder text,
console logs, alert/confirm, or href="#" anywhere in client/src.
Nearest deadlines spot-checked live 28 Dec 2026 on official pages:
Mundus Journalism application period 1 Nov–10 Jan 13:00 CET
https://mundusjournalism.com/admissions and MEXT Teacher Training
last date 22 Jan 2027
https://www.pk.emb-japan.go.jp/itpr_en/MEXT_Teachers_Training.html
— both already correct in catalogue; lastChecked refreshed to
28 Dec 2026. CSC 5 Jan / KAUST rounds / Hungary / Eiffel / Gates
were re-verified 27–28 Dec in earlier shifts (above).
Upgrade shipped: home "Closing soon" strip under the hero showing
the nearest verified OPEN deadlines (student's own date only —
deadlineChipLabel institution/course-dependent rows excluded, ≤30
days, max 4) with flag, days-left, Check eligibility into the Study
flow and the official-site link; design polish v9 in theme.css
(slow hero photo drift, door-card lift, gold-edged closing-soon
panel; transform/opacity only, reduced-motion safe). No new
external source; guidance only, no guarantee, no fees collected.

## 28 Dec 2026 audit fix + attractive upgrade
- Home: one nav per breakpoint (mobile Updates/Help/My Data — Help back; desktop Updates/Help/Tools), one hero purpose selector + one destination search with residence-first Step 1 wording; country chips sticky after Step 1.
- Speed: hero collage 6→4 photos, country-card eager 4→2, PhotoImg lazy+async default, GitHub Pages photo chunks load in parallel, brand-splash fallback 6s→2s.
- Hajj banner: verified-until expiry (11 Jan 2027) then "check MoRA" state — no forever-open hardcode. Umrah date unchanged with source.
- Login: email primary; Google demoted to small "public launch par" note (never fake-working); recovery-key-lost path stated honestly.
- 197 counted in visa-data COUNTRIES = 197 incl. Hong Kong/Kosovo/Palestine/Taiwan/Vatican City → labelled "countries & territories"; placeholder shows country initial; decorative images alt="".
- user-scalable=no removed; favicon added to root index.html + Pages build script; --dim contrast darkened, 11/12px floor 12.5px; catalogue shortTitle/titleDetail split on study cards.
- Hungary: HEC deadline confirmed 1 Feb 2027 16:00 PKT (HEC announcement 23 Dec 2026, per owner audit brief), Tempus 1 Feb 2027 14:00 CET; stale not-confirmed/website-unavailable text removed everywhere incl. local-api seed; short title.
- GitHub Pages: no git repo in this workspace, so Pages sync was NOT pushed from here — index.html/build script updated in source; sync pending owner/parent push.

## 28 Dec 2026 — residence-first hero fix
- Removed the hero destination search ("Destination, e.g. Germany")
  and the second hero purpose selector. Hero now explains Step 1
  residence -> Step 2 passport -> Step 3 purpose, with one Continue
  button into the single EasyStart flow; destination/plain-language
  search appears only on the Step 3 purpose page.
- Closing-soon deadline strip moved below the residence-first flow
  (still on home). Destination-first taps (deadline strip, country
  cards, category/help shortcuts) are remembered but residence +
  passport are asked first when not saved, then the tapped choice
  resumes. Sticky residence/passport/destination chips unchanged.
- Hungary stale text aligned everywhere to the confirmed datum:
  both portals close 1 Feb 2027 — HEC Pakistan 16:00 PKT (HEC
  announcement 23 Dec 2026), Tempus Hungary 14:00 CET.
- GitHub Pages sync: NOT pushed from this edit session (no git repo
  in this workspace). Live Pages copy checked 28 Dec 2026 still
  shows the old hero purpose/search copy; sync pending owner/parent
  push of the rebuilt Pages bundle + source.

### Hungary feed alignment completed (28 Dec 2026, same edit)
- Server watchlist (`server/src/actions.ts`) Hungary title/note aligned with catalogue/Tools/doors/local-api: both portals close 1 Feb 2027 — HEC Pakistan 16:00 PKT (HEC announcement 23 Dec 2026), Tempus Hungary 14:00 CET; both portals mandatory; HAT/USAT minimum 50%. Note prefixed "OPEN — CONFIRMED" so the verified snippet is preserved and the row survives a blocked official-page fetch.
- Verified in sandbox: `refreshVisaUpdates` saved 28 Dec 2026 17:59 UTC and `getDashboard` then returned the corrected Hungary title/snippet. `refreshVisaUpdates` is declared as the post-submit action so the durable feed row rewrites on submit (system runs bypass the per-viewer burst limit).
- GitHub Pages: still NOT synced from this session (no git repo in workspace; live Pages copy checked 28 Dec 2026 still showed the old hero). Owner/parent push of the rebuilt Pages bundle remains pending.

## 29 Dec 2026 — Closing Soon context/warning fix (scheduled shift)
Official sources checked 29 Dec 2026 PKT (per shift brief):
- Mundus Journalism: https://mundusjournalism.com/admissions
  (application period 1 Nov 2026–10 Jan 2027, 13:00 CET = 5:00 PM
  Pakistan time; 10–15 Erasmus Mundus scholarships expected for
  2027–2029). General Erasmus Mundus rule (no single deadline, each
  programme its own, most Oct–Jan):
  https://erasmus-plus.ec.europa.eu/opportunities/individuals/students/erasmus-mundus-joint-masters
- MEXT Teacher Training 2027 Pakistan (serving school teachers only,
  5+ years primary/secondary or teacher-training school, university
  faculty not eligible, born on/after 2 Apr 1992, non-degree
  18-month training, last date 22 Jan 2027, no closing time stated):
  https://www.pk.emb-japan.go.jp/itpr_en/MEXT_Teachers_Training.html
  MEXT Research (Master/PhD) 2027 CLOSED, last date 26 May 2026:
  https://www.pk.emb-japan.go.jp/itpr_en/MEXT_Research_Scholarship.html
- France Excellence Eiffel (institution-only, students cannot apply
  directly; Campus France body 6 Jan 2027 vs one 8 Jan line — 6 Jan
  shown as safe date, confirm on official page):
  https://www.campusfrance.org/en/actu/call-for-france-excellence-eiffel-applications-2027
Change: home Closing Soon cards now show Mundus closing time +
programme-only context, MEXT teacher-only context + bold Research-
closed warning, and an Eiffel card (CSC 5 Jan → Eiffel 6 Jan →
Mundus 10 Jan) with bold institution-only warning and an
"Institution date" pill (no days-left countdown). Every card shows
"Checked <lastChecked>" (29 Dec 2026 for KAUST/CSC/Eiffel/Mundus/
MEXT; KAUST tentative/Round 3 note and CSC 16:00 PKT kept). Max
cards 4→5 so MEXT (22 Jan) is not pushed out. Catalogue MEXT
listing gained the Research-closed `warning`; Updates watchlist
(server + local-api) Mundus/MEXT/Eiffel notes aligned, key facts
first so the 420-char snippet keeps them. Guidance only; Hajj/Umrah
untouched; no user data touched.
GitHub Pages sync: NOT pushed from this session (no git repo in
workspace; pushing would need an approval card, which this shift
must not trigger). Sync pending owner/parent push.

## 2027 threshold updates (29 Dec 2026, Talha request)

Figures supplied in the change request and corroborated by web
search/open on 29 Dec 2026 before editing:

- Germany EU Blue Card from 1 Jan 2027: €53,100/year gross standard;
  €48,108.60/year reduced (shortage occupations, recent graduates
  whose degree is within 3 years, qualifying IT specialists; reduced
  rate needs Federal Employment Agency approval). 2026 figures
  €50,700 / €45,934.20 kept only clearly labelled as 2026.
  Official page already in catalogue:
  https://www.make-it-in-germany.com/en/visa-recognition/visa-types/eu-blue-card
- Netherlands Highly Skilled Migrant / EU Blue Card from 1 Jan 2027,
  gross per month without holiday allowance: HSM €6,168 (30+),
  €4,523 (under 30), €3,241 reduced; EU Blue Card €6,168, reduced
  €4,935. Application date decides which year's figures apply.
  IND application fee €438 from 1 Jan 2027 (2026 fee €423),
  researched the same day. Sources:
  https://ind.nl/en/business-newsletter
  https://ind.nl/en/required-amounts-income-requirements
- UK Graduate visa dedicated card/Guide added: application on or
  before 31 Dec 2026 = 2 years; on or after 1 Jan 2027 = 18 months
  (bachelor's/master's/other eligible non-doctoral) or 3 years
  (PhD/doctorate). Application date decides. Fee £937; Immigration
  Health Surcharge £2,070 / £1,552.50 / £3,105 by length. Budget
  announcement on high-compliance universities stated only as not
  yet in the Immigration Rules. Official page opened 29 Dec 2026:
  https://www.gov.uk/graduate-visa

Applied across cards, Guide process steps, Compare, Timeline,
"What you really pay" and fee routes with country-scope (no
country's figures inside another country's Guide); last-checked
29 Dec 2026 on all three routes.

## Five Erasmus Mundus programmes closing 3–8 Jan 2027 (29 Dec 2026 shift)

Facts supplied in the shift brief from the official programme pages
(last-checked 29 Dec 2026) and added as verified Study listings
(mundus-journalism pattern) + Official Updates watchlist rows
(server + local-api), each labelled "Multiple countries (Erasmus+)"
in Updates / "Multiple European countries" in the catalogue, with
the programme-only deadline note (Erasmus Mundus has no single
deadline; apply to the programme/consortium, never the European
Commission). Generic Erasmus Mundus listing and its honesty framing
preserved unchanged. Home Closing Soon max 5→10 cards so all ten
nearest deadlines show in date order (KAUST 3 Jan, Flood Risk 3 Jan,
GroundwatCh 3 Jan, CYBERSURE 4 Jan, CSC 5 Jan, Eiffel 6 Jan,
IMSISS 7 Jan, Europubhealth+ 8 Jan, Mundus Journalism 10 Jan,
MEXT 22 Jan); same-day tie-break via closingSoonPriority.
Flood Risk / GroundwatCh use the KAUST two-date pattern (stored
deadline 7 Feb 2027 Programme Countries, nextRoundDeadline 3 Jan
2027 Partner Countries, deadlineChipLabel naming both — no false
countdown for either category). No figure written that the brief's
official pages did not state (CYBERSURE/Europubhealth+ amounts not
stated, so none claimed). Guidance only; Hajj/Umrah untouched; no
user data touched.

- Flood Risk Management (Partner Countries 3 Jan 2027 23:59 CET;
  Programme Countries + Albania/Bosnia and Herzegovina/Kosovo/
  Montenegro 7 Feb 2027 23:59 CET; English result upload by
  1 Feb 2027 + re-submit + email condition; outcome beginning
  April 2027, EC approval):
  https://www.floodriskmaster.org/apply
- GroundwatCh (Partner Countries 3 Jan 2027 23:59 Dutch time;
  Programme Countries 7 Feb 2027; ~15 scholarships/year,
  participation costs + €1,400/month 2 years; select 'Erasmus
  Mundus scholarship' funding question; outcome April 2027):
  https://www.groundwatermaster.eu/scholarships
- CYBERSURE (deadline 4 Jan 2027 23:59 GMT+1; English results by
  18 Jan 2027 no exception; IELTS 6.5/Writing 6.0 etc.; full +
  partial scholarships, no amount stated):
  https://www.cybersure-master.eu/admission
- IMSISS (scholarship deadline 7 Jan 2027 13:00 UK time; Glasgow
  conditional/unconditional offer required first, 'holding for
  documents' = no scholarship consideration; subsistence options
  3×€1,000 + €1,275/month or €1,400/month; results April 2027):
  https://www.securityintelligence-erasmusmundus.eu/scholarships-fees-and-funding/other-funding-opportunities/
  https://www.securityintelligence-erasmusmundus.eu/apply/
- Europubhealth+ (scholarship deadline 8 Jan 2027 13:00 CET,
  January round only; self-funded 24 Mar 2027 13:00 CET not a
  scholarship deadline; language proficiency mandatory; interview
  18 Feb 2027, results mid-March 2027):
  https://www.europubhealth.org/application-procedure/

## 29 Dec 2026 — Optional login (owner: "login ko optional rakho agr koi krna chay to us ko faida ho ga hamri updates milti rahan ge or us ka data us ka account ma sra save ho jay ga or hamara tools be login kr ka use kr ska ga")

Supersedes the 27 Dec compulsory mid-flow login. Guests open every
page — steps, Guide/result, Study/Job/Visit catalogues, tools — with
saves on their device. Login is offered (header "Login (optional)",
home banner, Guide save card, My Data card) only for its benefits:
updates/deadline alerts (explicit consent checkbox, unchanged),
all data saved in the account on every device (device data merges
on login, never deleted), tools/saved items kept in the account.
Signed-in Guide completion auto-saves interest; `saveInterest`
alertConsent is now optional — omitted keeps the user's earlier
consent choice (server + static local-api mirror). Same-day owner
add-on: no country/category/language/text mixing anywhere —
re-verified with the country-scope matrix tests plus category,
language and text-mixing checks after this change.

## GitHub sync 29 Dec 2026 (owner present, approved)
- Owner: "github pa kr ka muja bjo" + "codes be update kr do". Fresh build + `scripts/build-github-pages.mjs` regenerated Pages bundle (app-19ecba7513.js, 394 images in gv-0..7).
- Pushed 100 files in 4 snapshot commits to shahbazkhan162207-source/global-visa-application-system main: source code 90 files (142c696b), app bundle (6984dab6), gv-0..3 (65c8bec0), gv-4..7 (71410082). Single 14.6MB push was rejected HTTP 413, hence batches. check-repo OK, no secrets; binary country photos stay out (connector UTF-8 only), package.json kept sanitized.
- Verified live: https://shahbazkhan162207-source.github.io/global-visa-application-system/ HTTP 200, index references app-19ecba7513.js, live bundle SHA-256 == local bundle. Repo: https://github.com/shahbazkhan162207-source/global-visa-application-system

## 29 Dec 2026 — Deadline + applying fee on every university/link; account Guide/Favourites/Inbox; mobile install; Apple login readiness

Owner orders (verbatim): "jo be university ya link batata ho us ke sth deadline be must honi chaya", "or applying fees be must show ho", "or hn sra combinations be check kro kisi trn be galat information nhi show honi chaya 0% be nhi", account data saved with Guide from that data every time + edit/update + new data/profile + Favourites, account mailbox/inbox for matched updates, mobile view + downloadable mobile app, iOS setup, iPhone download fit on every device + Apple account login.

### Deadline + applying-fee rule (system-wide)

- Every university, scholarship/study route, job route, visit/business/family/medical/transit route, Hajj/Umrah link, official-site card, update card, supervisor/university profile, compare item, saved/Favourite/recent item, research-result link, fee-calculator route, generated summary/report and other external-link card shows BOTH facts adjacent to the link, immediately before the official-link/apply button where there is one:
  1. Deadline / apply timing — verified date, or honest status (closed/upcoming/institution-dependent/programme-dependent/not confirmed/check official page).
  2. Applying fee — exact verified fee, FREE, or "exact fee not confirmed — check official page before paying".
- Single source of truth: `client/src/deadline-fee-core.ts` (pure facts) + `client/src/deadline-fee.tsx` (`DeadlineFeeBox`). Surfaces must not hand-write their own deadline/fee wording.
- Exact/FREE only where verified catalogue text states it (examples: Qatar University QR 350, HBKU QAR 250, AUS AED 400 + 5% VAT, AUB was USD 50 in its closed cycle, CSC via HEC free apart from test fee, MEXT no embassy application fee, GEM no application fee). Generic Erasmus Mundus/DAAD never claim a universal free/exact fee — programme/course sets it.
- Tuition, stipends, salary thresholds, blocked-account amounts, hotel/package charges, treatment cost and total package cost are never relabelled as the applying fee; budget level and tuition/total cost are labelled "not applying fee".
- Closed/upcoming/discontinued/not-open-to-Pakistan status stays inside the deadline line itself. Institution-only (Eiffel), programme-only (Mundus/Erasmus), teachers-only (MEXT Teacher Training), admission-first (JJ/WBGSP, AUS) and multi-round (KAUST Round 2 3 Jan 2027 + final 21 Mar 2027) qualifications are preserved; no false days-left countdown.
- Directory universities, supervisors, hotels and research results never get invented programme deadlines/fees; they state programme/route dependence and check-official. Supervisor facts are the university admission route, labelled as such.
- `factsForOfficialUrl` inherits facts only on an exact route URL match (plus MoRA/Nusuk domain rules), so one country's deadline/fee cannot leak onto another link.

### Seven Erasmus Mundus programmes (checked 29 Dec 2026)

Added as Study listings + Updates watchlist rows (server and device copy), each date programme-only (Erasmus Mundus has no single deadline and no central form; apply direct to the programme). Generic `erasmus-mundus` deadline remains `null`. Closing Soon silent cap removed; every qualifying card in the 30-day window shows in date order with existing warnings preserved.

1. GLOCAL — scholarship deadline 14 Jan 2027 13:00 UK time, all tracks. https://globallocal-erasmusmundus.eu/how-to-apply/
2. Euroculture — complete scholarship application by 15 Jan 2027; no closing time on official page (none invented; submit a day early). https://www.euroculturemaster.eu/application-procedure
3. GEM — 15 Jan 2027 23:59 CET; automatic scholarship consideration, no separate form, no application fee (FREE). https://www.gem-msc.eu/apply-to-gem/
4. CLMCE — scholarship deadline 22 Jan 2027 13:00 UK time. https://www.gla.ac.uk/postgraduate/erasmusmundus/clmce/howtoapply/
5. FIPDes — first round online application before 25 Jan 2027 14:00 CET; only first round has Erasmus Mundus scholarship chance. https://www.fipdes.eu/?FIPDes-application-Calendar-Deadlines and https://www.fipdes.eu/?Scholarships-160
6. EPOG-JM — 27 Jan 2027 13:00 Paris time; separate 1-year EPOG is closed, do not confuse. https://www.epog.eu/admission-and-scholarships/admission/
7. GLODEP — 1st call 5 Nov 2026–31 Jan 2027 for scholarship seekers (no closing time on official page; none invented); 2nd call 1 Feb–15 Mar 2027 self-paid only. https://glodep.eu/admission/criteria-and-requirements/

Applying fee: GEM FREE (verified no application fee); the other six state exact applying fee not confirmed — check official programme page. Participation costs/tuition are not the applying fee. At 29 Dec 2026 the 30-day Closing Soon window holds 16 cards; GLODEP (31 Jan, 33 days away) is in Study/Updates immediately and enters the strip when within 30 days.

### Account Guide, edit/new, Favourites, Inbox

- Login stays optional; guests use everything with device saves. Signed-in data is per-account in the server database; device data merges into the account on login without duplicates or deletion.
- `getMyInterests` returns the caller's own saved interests including `id` + `detailsJson`, so the exact Guide reopens from account data every time (home compact card + My Data list, latest first). Malformed/foreign records never open.
- Edit/update: saved answers reopen for editing and saving updates the same purpose+country interest (a different purpose/country creates another). Profile edit/save syncs immediately; "Start new profile" clears fields locally only until Save. "Start new Guide / new data" clears only the current flow. `deleteInterest` deletes only the caller's own saved Guide, with in-page confirmation; account/Favourites/applications untouched.
- Sign-out/account switch clears the previous person's Guide/answers from screen and device pending slot; a guest who never signed in keeps their pending Guide.
- Favourites = the saved-items system, labelled Favourites everywhere (Guide cards, doors, universities, scan, supervisors, result save). My Favourites lists each item with kind, deadline/apply timing, applying fee, official link where known, and remove. Guest favourites stay on device and merge on login; signed-in favourites are per-account only.
- Inbox/mailbox (`getMyInbox`, `markInboxRead`, `inbox_reads` table, migration 0014): real official `visa_updates` matched conservatively to the caller's own interests (category + destination actually named; Erasmus multi-country only for European destinations), Favourites (exact ref/title), and profile preferred countries. Another country's update is never matched merely for being new. Items show read/unread, country/category/status labels, match reason, deadline/fee box and official link; mark one/all read is per-account. No message is invented. Email sending remains provider-dependent: the in-app inbox works now, email starts only when the owner connects an email provider and the user gave alert consent; queue rows stay honestly `pending_provider` until then.

### Mobile install (Android/iPhone/computer) — honest routes

- Real installable PWA: runtime-generated manifest with owned PNG icons (180/192/512 in `client/src/assets/pwa/`), Apple touch icon, `apple-mobile-web-app-*` meta, `viewport-fit=cover`, safe-area handling, 44–48px touch targets. Public/static copy also ships `manifest.webmanifest`, `icon.svg` and `sw.js` (offline shell caches app shell/static assets only, never API/account data; offline copy tells the user to reconnect before trusting any deadline/fee).
- Install card (My Data): real `beforeinstallprompt` button where the browser offers it, iPhone/iPad Safari Share → Add to Home Screen steps, Android Chrome menu steps, desktop steps, standalone "installed" detection, and a real downloadable install guide (.txt) clearly labelled as a guide.
- No fake APK/IPA: a signed Android APK/AAB requires the owner's Android signing key via Capacitor or Trusted Web Activity (Play Console if publishing); an iPhone App Store app requires the owner's Apple Developer Program enrolment, signing/provisioning and App Store review. The PWA home-screen install is the real phone app until then.

### Sign in with Apple — code-ready, owner setup at launch

- Server verifies Apple identity tokens against Apple JWKS (RS256, issuer, audience = configured Services ID, expiry, subject) and find-or-creates the account by hashed Apple subject (`apple_subject_hash`, migration 0014); client loads Apple JS and calls `completeAppleLogin` only when configured.
- Live use requires the owner to: enrol in the Apple Developer Program, create an App ID with Sign in with Apple, create a Services ID for the website's own domain, verify the domain with Apple, register the exact return URL, then set the same Services ID in `server/src/auth.ts` (`APPLE_CLIENT_ID`) and `client/src/auth-config.ts` (`APPLE_CLIENT_ID` + `APPLE_REDIRECT_URI`). No Apple private key/secret in client code.
- Until configured, no Apple button is shown as working; the login screen and My Data carry a plain launch note and email login remains the real working sign-in. Same honesty pattern as Google login.

### Combination checks (29 Dec 2026)

`tests/deadline-fee.test.ts` at fixed date 2026-12-29 checks: 73 study listings, 29 job channels, 16 visit guides, 12 fee routes (130 route deadline+fee combinations), 21 study status×budget×dated cells, exact/FREE fee scope, closed/upcoming/not-open wording, 7 Erasmus programmes, 16-card Closing Soon window with no silent cap, watchlist rows in both copies, exact-URL fact inheritance/no country leak, supervisor facts, 14 external-link surface files (53 `href={` occurrences) all using deadline/fee facts, and account/inbox/install/Apple honesty source guards. Existing no-mixing and guide-country-scope suites continue to cover category/language/country combinations. Counts are reported exactly as checked; no claim beyond the evidence.

## 29 Dec 2026 — Step-by-step links, France + worldwide universities, full matrix

Owner orders (verbatim): "tum jab kisa ko links do to step by steps links do
jaisa pehla university wala us ka bad jidr apply krna ho next phr step by step
all links jidr jidr us na apply krna ho all must be shown"; "dekho jaisa best
tarika ho"; France video fault (CS/AI/Data/IT/Cyber showed only generic route,
no universities); "Yar france ma nhi thorugh out the world jitni be han sab
show honi chayan lazmi"; "Yar ya sra check kro na jo jo masla a raha hn thk
kro"; "cheez jo be links or updates hon ya steps hon wo authentic hon us
details ka hisab sa jo slect ke hn plz koi galti na ho"; "sri countries ka
combination or sra visas sab check kro sai a raha ha ya nhi jitni countries
han sab check kro jitna combinations banta han sab tarika sa sab visas ka sth".

### Step-by-step chain (client/src/step-links-core.ts + step-links.tsx)
Order everywhere it applies: Step 1 university/programme/official route page,
Step 2 apply portal(s) — EVERY mandatory portal (e.g. Hungary Tempus + HEC,
CSC HEC + campuschina, France university direct + Études en France), Step 3
scholarship/funding (always shown; self-funded says so honestly), Step 4
documents/required test, Step 5 visa (official government page of that one
country only). Every step carries deadline + applying fee (exact / FREE /
check-official). Links come only from already-verified codebase data: listing
URL, official programme-finder source, verified requirements source (same
site family or gov/edu only — third-party requirement sources blocked),
full URLs / bare official domains already written in that listing's own
verified steps, and the single-country visa guide. Visit-only eVisas are
never a student/work visa link; multi-country routes get no single-country
visa link. Wired into: Study/Work/Visit door cards, category cards
(business/family/medical/transit), Hajj + Umrah, Guide result + destination
guides, Easy Start result cards, Easy Start university/route/work cards,
Universities directory cards + verified-route cards.

### France truth (official, checked 29 Dec 2026)
Pakistan IS an Études en France (EeF) country; EeF is mandatory for a
long-stay student visa (programme > 3 months), through Campus France of the
country of residence. Candidature (apply to institutions via EeF) for
Sep 2027 intake CLOSED 15 Dec 2026, fee payment closed 20 Dec 2026.
Pre-Consular (final acceptance letter already held): 30 Dec 2026 for
Jan–Mar 2027 intake, 30 Aug 2027 for Sep–Nov 2027 intake. EeF fee
PKR 30,000 non-refundable, paid only after Campus France Pakistan payment
request (Alliance Française Karachi). Then France-Visas + TLScontact
appointment (EeF certificate needed to book). Eiffel is institution-only;
students cannot apply directly (see eiffel-france listing).

Official URLs used verbatim:
- https://www.pakistan.campusfrance.org/apply-to-french-higher-education-institutions-through-etudes-en-france-candidature-campaign
- http://www.pakistan.campusfrance.org/frequently-asked-questions-students
- https://www.pakistan.campusfrance.org/apply-to-long-stay-french-student-visa
- https://www.campusfrance.org/en/finding-a-university-programme-France
- https://www.campusfrance.org/en/actu/call-for-france-excellence-eiffel-applications-2027
- https://france-visas.gouv.fr/en
- https://ai-master.lisn.upsaclay.fr/admissions/what-is-this-master-program/
- https://inception.universite-paris-saclay.fr
- https://ensimag.grenoble-inp.fr/fr/formation/master-of-artificial-intelligence
- https://master-informatique.univ-grenoble-alpes.fr/academic-program/master-of-science-mosig/master-of-science-mosig-79796.kjsp
- https://master-informatique.univ-grenoble-alpes.fr/academic-program/cybersecurity/cybersecurity-79397.kjsp
- https://etudier.univ-grenoble-alpes.fr/en/apply-and-register/application/all-procedures/apply-on-the-etudes-en-france-pef-platform/
- https://sciences.sorbonne-universite.fr/en/study/degree-seeking/masters/master-computer-science
- https://www.ip-paris.fr/en/education/graduate-programs/masters-science/computer-science-program/masters-data-and-artificial-intelligence
- https://www.ip-paris.fr/en/news/masters-and-phd-tracks-your-guide-2027-admissions
- https://univ-cotedazur.fr/formation/offre-de-formation/master-informatique

7 French university listings added (Paris-Saclay AI, Grenoble INP Ensimag
AI, UGA MoSIG, UGA Cybersecurity M2, Sorbonne CS DIGIT, IP Paris DataAI,
Côte d'Azur CS) with verified fieldTags (CS/AI/Data Science/Cybersecurity),
placed before the generic france-study route, which now states the EeF
truth. IP Paris 2027 university sessions verified to 31 May 2027; other
university own deadlines are check-official (previous-cycle dates never
presented as current). Applying fee: EeF PKR 30,000 verified; university
applying fee check-official; tuition never relabelled as applying fee.

### Worldwide universities
Root cause fixed in both directory surfaces (Universities tab +
Easy Start Guide): a field selection filtered directory universities by
field words in the name only, hiding most universities. Now exact-name
first, related same-field next, then the country's remaining directory
universities labelled "Directory university in {country} — your exact
programme is not verified here, check the official site" (never claimed
exact/related). Honest empty only when the directory truly has none for
that country/search, with the reason stated. A chosen country's Study
routes all show (6-card cap only for any-country browsing).

### Full matrix check (tests/step-links.test.ts)
197 countries x 8 doors (study/work/visit/hajj/business/family/medical/
transit) = 1,576 combinations, 1,657 cards, 0 honest-empty, 0 country
leaks, 0 placeholders, deadline + fee present on every card. All 80 STUDY
listings, 29 job channels, 16 guides: ordered chains with facts on every
step; no guide link lost. Whole suite: 59 tests pass (5 files).

### Show-all routes fix (owner report 29 Dec 2026)
"jab be hum kisi cheez ma check krta han show all routes to aga
frence ka link kue show hota ha sra routes kue nhi show hota" —
root cause: browse lists (Study/Work/Visit doors, Business/Family/
Medical/Transit category pages) are scoped to the saved destination
(France), and every "Show all routes/channels/guides" button cleared
only the visible filters — never the destination scope, the
selected-field lock, or eligibility hiding. So show-all still showed
only France. Fix: browseScopeDestination() (global-flow) — scope
applies only until explicit show-all or a typed search; saved
destination is never erased (show-only-{country} brings it back).
eligibilityHidesRoute() (eligibility) — personalised lists still hide
not-eligible open routes, but explicit show-all shows them with the
red "Not eligible for you now" label + reason, never as eligible;
closed/discontinued/not-open warnings always visible. Every scoped
list now shows a plain banner ("Right now only France … because
France is your selected destination") with an always-visible
"Show all routes — every country" button and live count, plus an
"All countries" filter chip. Same treatment: Global Universities
(country note + show-all clears country/field/filters), Official
Websites (hidden-count banner), Detailed guides and Deadline
calendar (show-all buttons). Hardcoded other-country empty-state
links removed (Hungary Study Finder in Study empty state, first-two
job channels in Work empty state) — an empty France list must not end
with another country's link. Closest-broad routes now respect the
destination scope too. Guide/personalised results unchanged: still
country-scoped, still eligibility-gated. Tests:
tests/show-all-routes.test.ts (12 tests; suite 72 pass).

## 29 Dec 2026 (afternoon) — structured professional format + GitHub update

- User direction (29 Dec 2026, Hungary/Stipendium screenshot): nothing anywhere in paragraph form and no childish presentation — professional format only: short headings, bullet lines, deadline/fee/link in separate clear rows, warnings in short lines under an "Important — read first" heading.
- Implementation: new `client/src/structured-text-core.ts` (sentence/line splitter that only re-presents exact verified wording; domains, decimals, times and abbreviations never split; dependent fragments merged; bullets capitalised) + `client/src/structured-text.tsx` (`StructuredText`, `FactRow`). Applied across Guide/study/job/visit/Hajj cards, universities, compare, Closing Soon, step-by-step links, account inbox, tools, privacy and ~93 authored long paragraphs. Emoji fee/time markers replaced with text labels. Catalogue-freshness mega-paragraph is now a collapsible structured section. No facts, fees, dates or links changed.
- Tests: `bun test tests/` 77 pass / 0 fail (incl. new `tests/structured-text.test.ts`: Hungary warning → short lines with all facts intact; every catalogue warning/funding/eligibility presents as lines < 420 chars). Audit pass, mobile overflow 0, no console errors. Probe drove Pakistan → Study → Europe → Hungary Guide at phone width; structured deadline/fee rows confirmed on screen.
- GitHub (`shahbazkhan162207-source/global-visa-application-system`, main): source commit `d7639fa0c6032eae87a752574fff9ac89e8b989b` (step-by-step links, France + worldwide universities, show-all fix, inbox/favourites, PWA), then structured-format source `3a0f3e5ac887040a4c7a058b51f06b55c2c7a8d3` (29 files) and live Pages bundle `afd22da17b7bf0ec501e85b85b1274b76a764440` (`assets/app-933a4ec23e.js` + css + index; photo chunks unchanged).
- Live verification 29 Dec 2026: https://shahbazkhan162207-source.github.io/global-visa-application-system/ returned HTTP 200 referencing `app-933a4ec23e.js`; downloaded bundle SHA-256 `933a4ec23ebb2c15a19c82a31455257369fd541c957338464a7a62f7864e807c` matches local byte-for-byte; structured warning heading present in live bundle.

## 29 Dec 2026 — Belgium / Austria / Poland dedicated Work routes (Talha request)

- Request (Talha Islam Jadoon, collaborator edit): dedicated Belgium,
  Austria and Poland Work card, Guide and fee route on the Denmark
  pattern, same figures on card, Guide, Compare, Timeline, "What you
  really pay", deadline+fee box and step-by-step links, strict
  country-scope; salary thresholds never labelled applying fees;
  official links shown; whole system rechecked afterwards.
- Implementation: `JOB_CHANNELS` ids `belgium-single-permit`,
  `austria-rwr-blue-card`, `poland-residence-work` + matching
  `FEE_ROUTES` ids in `client/src/catalogue.ts`; dedicated Guide steps
  `belgiumWorkSteps` / `austriaWorkSteps` / `polandWorkSteps` in
  `client/src/process-steps.tsx` (4 languages); `FEE_ROUTE_FACTS` in
  `client/src/deadline-fee-core.ts`; step-by-step final step in
  `client/src/step-links-core.ts` shows the routes' own official
  permit pages in order (no generic "no link loaded" step); Trust
  Centre rows in `client/src/tools.tsx`; Compare deadline chip uses
  `timelineLabel` (`client/src/doors.tsx`). Applying fees for the
  three routes were not verified from an official source in this
  edit, so every fee surface honestly says exact fee not confirmed —
  check the official page; `costNote` carries no currency amount, so
  the short-fee chip can never extract a salary threshold as a fee.
- Belgium (no flat national figure; region of principal place of
  work decides). Official pages checked 29 Dec 2026, URLs verbatim:
  - Flanders highly skilled: https://www.vlaanderen.be/en/working-enterprise-and-investment/working/employing-a-foreigner-in-flanders/categories/highly-skilled
  - Flanders managerial: https://www.vlaanderen.be/en/working-enterprise-and-investment/working/employing-a-foreigner-in-flanders/categories/managerial
  - Flanders wages/conversion: https://www.vlaanderen.be/en/working-enterprise-and-investment/working/employing-a-foreigner-in-flanders/wages-and-allowances
  - Flanders European Blue Card: https://www.vlaanderen.be/en/working-enterprise-and-investment/working/employing-a-foreigner-in-flanders/categories/european-blue-card
  - Wallonia thresholds: https://emploi.wallonie.be/actualite/autorisations-de-travail-et-permis-de-travail-b-seuils-salariaux-a-respecter-par-les-employeurs
  - Brussels minimum remuneration: https://economie-emploi.brussels/permis-unique-remuneration-minimum
  - Figures used exactly as requested: Flanders gross annual highly
    qualified €50,278, reduced €40,222.40, EU Blue Card €65,362,
    managerial €80,445 (local Belgian employment divide by 13.92,
    posting divide by 12); Wallonia gross annual highly qualified
    €54,709 (under 30 €43,767), EU Blue Card €70,741 (less than 3
    years' relevant experience €56,593), management €91,275;
    Brussels gross monthly basic remuneration only, subject to
    regional government approval (caveat shown wherever Brussels
    figures appear): highly qualified €4,015.44, EU Blue Card
    €5,148.00, management €7,207.20.
  - Caveats: official Flanders page rounds the reduced figure to
    €40,223; exact €40,222.40 corroborated by KPMG (corroboration
    only, not linked in UI): https://kpmg.com/xx/en/our-insights/gms-flash-alert/2026/flash-alert-2026-312.html
    and Wallonia KPMG PDF: https://kpmg.com/content/dam/kpmgsites/xx/pdf/2026/11/fa26-290.pdf.coredownload.pdf
    Flanders Blue Card 2027 €65,362 corroborated by Agoria:
    https://www.agoria.be/en/services/expertise/hr-legal-social-dialogue/international-employment/flemish-salary-thresholds-for-economic-migration-to-increase-from-1-january-2027
    UI links are the official regional pages only.
- Austria (from 1 Jan 2027): EU Blue Card €57,791 gross/year across
  14 payments (old 2026: €55,678, labelled old); Red-White-Red Card
  other key workers €3,705 gross/month plus special payments (old
  2026: €3,465, labelled old); 55 of 90 points, labour-market test,
  employer/job offer required, card generally 24 months. Official
  pages checked 29 Dec 2026, URLs verbatim:
  - EU Blue Card: https://www.migration.gv.at/en/types-of-immigration/permanent-immigration/eubluecard/index.html
  - Other key workers: https://www.migration.gv.at/en/types-of-immigration/permanent-immigration/other-key-workers/index.html
  - Caveat: the official portal still displayed the 2026 figures
    when checked on 29 Dec 2026; 2027 figures corroborated by EY Tax
    Alert dated 21 Dec 2026 (corroboration only, not linked in UI):
    https://globaltaxnews.ey.com/news/2026-2728-austria-increases-minimum-salary-requirements-for-certain-categories-of-foreign-employees
    UI wording says confirm the updated official page before signing.
- Poland (from 1 Jan 2027): temporary residence-and-work permit pay
  at least PLN 4,950 gross/month regardless of working hours or
  contract type (old 2026: PLN 4,806, labelled old); minimum hourly
  rate PLN 32.30; warning on card and Guide that a case filed in
  2026 at PLN 4,806 but decided in 2027 needs an updated
  contract/annex at the PLN 4,950 level; EU Blue Card only 150% of
  the previous year's average wage, 2027 amount not published yet,
  check the official page (no invented amount; 2026 amount not
  presented as 2027). Official pages checked 29 Dec 2026, URLs
  verbatim:
  - MOS single permit: https://mos.cudzoziemcy.gov.pl/en/categories-information/possibilities-legalization/non-eu-continued-stay/permit-temporary/work/single-permit/
  - MOS single-permit requirements: https://mos.cudzoziemcy.gov.pl/en/categories-information/possibilities-legalization/non-eu-continued-stay/permit-temporary/work/single-permit/requirements/
  - MOS Blue Card: https://mos.cudzoziemcy.gov.pl/en/categories-information/possibilities-legalization/non-eu-continued-stay/permit-temporary/work/blue-card/
  - MOS Blue Card requirements: https://mos.cudzoziemcy.gov.pl/en/categories-information/possibilities-legalization/non-eu-continued-stay/permit-temporary/work/blue-card/requirements/
  - gov.pl minimum wage: https://www.gov.pl/web/family/minimum-wage
  - gov.pl minimum hourly rate: https://www.gov.pl/web/family/Minimum-hourly-rate
- Tests: `tests/guide-country-scope.test.ts` new describe block
  (Belgium/Austria/Poland Guide + card + fee route + step-links +
  deadline/fee facts, foreign-figure absence, leaks = []).

## 29 Dec 2026 — Acceptance check: universities in every Study country

- Directory coverage re-checked 29 Dec 2026 against the Hipo
  university-domains-list the app already uses
  (https://raw.githubusercontent.com/Hipo/university-domains-list/master/world_universities_and_domains.json):
  10,281 records, 201 directory countries. France 294, Germany 321,
  United Kingdom 193, China 399, Saudi Arabia 63, Andorra 1.
  Fourteen offered destinations have no directory university:
  Comoros, Guinea-Bissau, Kiribati, Marshall Islands, Micronesia,
  Monaco, Nauru, Palau, Sao Tome and Principe, Solomon Islands,
  Timor-Leste, Tonga, Tuvalu, Vanuatu.
- Fix: `client/src/country-study-portals.ts` (new) +
  `universityStepLinks` in `client/src/step-links-core.ts`.
  Directory university cards now show, in order: Step 1 the named
  university's official website, Step 2 where to apply (university
  Admissions/Apply first, then the verified country study route;
  France + Pakistan residence also Études en France / Campus France
  Pakistan with closed Candidature truth + PKR 30,000), Step 3
  documents/deadline/fee check-official, Step 4 student visa
  (France-Visas for France+Pakistan; otherwise honest check-official,
  no guessed visa link). Guide empty/error states and the Global
  Universities chosen-country scope no longer fall back to a silent
  blank or to every country: they show the honest empty state plus
  the official country route below, with an explicit
  "Show all universities — every country" escape.
- Official portal URLs added verbatim (checked 29 Dec 2026; each
  labelled for exactly what it is — ministry/scholarship board/
  national university pages are not claimed to be single national
  application portals):
  - France: https://www.campusfrance.org/en/finding-a-university-programme-France (existing verified catalogue entry)
  - Germany: https://www2.daad.de/deutschland/stipendium/datenbank/en/21148-scholarship-database/?status=3&origin=17&subjectGrps=&intention=&daad=1&q=&page=1&target=&back=1
  - United Kingdom: https://study-uk.britishcouncil.org/plan-studies/apply
  - China: https://www.campuschina.org/ (opened and read 29 Dec 2026; existing verified CSC portal)
  - Saudi Arabia: https://studyinsaudi.sa/en/Faq (official Study in Saudi Arabia platform; the old studyinsaudi.moe.gov.sa address did not resolve when checked 29 Dec 2026)
  - Comoros: https://mineducomores.gouv.km/en/ministry/
  - Kiribati: https://www.moe.gov.ki/divisions/senior-secondary-and-scholarship-unit
  - Marshall Islands: https://www.misglb.com/
  - Micronesia: https://www.comfsm.edu.fm/programs-2/
  - Monaco: https://cien.gouv.mc/en/study-information/higher-education-qualifications-in-monaco
  - Nauru: https://www.usp.ac.fj/about-usp/campuses/
  - Palau: https://pcc.palau.edu/admissions/apply-pcc/
  - Sao Tome and Principe: https://ustp.gov.st/ (opened and read 29 Dec 2026)
  - Solomon Islands: https://www.sitesa.gov.sb/node/26
  - Timor-Leste: https://timor-leste.gov.tl/?p=13&print=1&lang=en
  - Tonga: https://www.education.gov.to/index.php/divisions/finance
  - Tuvalu: https://www.usp.ac.fj/usp-tuvalu/about-tuvalu-campus/
  - Vanuatu: https://moet.gov.vu/index.php?id=scholarship-announcements
  - Guinea-Bissau: no working official country study portal could
    be verified (the Universidade Amílcar Cabral site uac.gw showed
    "Account Suspended" when opened 29 Dec 2026), so the UI honestly
    says so and links only WHED recognition checking
    https://whed.net/home.php — no portal invented.

## 29 Dec 2026 (evening) — Luxembourg Work, Ireland General, Finland Work+Study

Talha change request, Denmark pattern: dedicated card, Guide steps,
fee route(s), Compare/Timeline/deadline+fee/step-links all carry the
same figures, country-scoped; salary thresholds/floors/limits are
never labelled applying fees.

- Luxembourg: social minimum wage from 1 Jan 2027 €2,876.60/month
  gross unqualified, €3,451.92 qualified (old €2,771.33 / €3,325.59
  labelled old; official social-parameters page still showed the
  2026 amounts when opened 29 Dec 2026, so UI says confirm the
  updated official page before signing). Salaried-worker permit
  needs minimum wage AND the employer's ADEM labour-market
  certificate — minimum wage alone is never shown as a guarantee.
  EU Blue Card one single €65,652/year gross since 3 Mar 2026, no
  lower shortage figure. Residence-permit issuance fee €80
  (official first-permit page); exact visa D fee not confirmed —
  check official. Official URLs verbatim:
  https://guichet.public.lu/en/citoyens/immigration/vivre/non-luxembourg/immigration/pays-tiers/salarie/salarie-pays-tiers.html
  https://guichet.public.lu/en/citoyens/immigration/vivre/non-luxembourg/immigration/pays-tiers/hautement-qualifie.html
  https://guichet.public.lu/en/citoyens/outils/parametres-sociaux.html
- Ireland General Employment Permit: January 2027 increase will
  not be implemented; no invented 2027 figure anywhere. 1 Mar 2026
  floors €36,605 general, €34,009 recent Irish graduate, €32,691
  healthcare assistant/home support/meat/horticulture (hourly
  €16.12 for those roles), processing fee €1,000 (6–24 months) /
  €500 (≤6 months), 12-weeks-before-start, Labour Market Needs
  Test + 50:50 rule — all read on the official page opened
  29 Dec 2026. Critical Skills card unchanged
  (€40,904 / €68,911 / €36,848). Official URL verbatim:
  https://enterprise.gov.ie/en/what-we-do/workplace-and-skills/employment-permits/permit-types/general-employment-permit/general-employment-permit.html
- Finland Work+Study: online first-permit fees from 1 Jan 2027 —
  employed person (labour-market-tested) €750 → €1,000, studies
  €600 → €670, specialist/EU Blue Card €530 unchanged;
  applications pending before 1 Jan 2027 stay on old fees.
  Salary limits for 2027 not published yet: specialist/EU Blue
  Card €3,937/month gross (fringe benefits not counted) and
  employed-person €1,600/month gross are 2026 limits, labelled
  2026, with "recheck with Migri in January 2027" everywhere.
  Official URLs verbatim:
  https://migri.fi/en/residence-permit-for-an-employee
  https://migri.fi/en/residence-permit-for-a-specialist
  https://migri.fi/en/residence-permit-application-for-studies
  https://migri.fi/en/information-for-employees

## 29 Dec 2026 (night shift) — Poland EU Blue Card exact facts + Belgium/Austria trade-gating

Official sources verified 29 Dec 2026 (figures supplied in the shift
brief from those pages; no invented figure):

- Poland EU Blue Card applying fee exact 440 PLN, paid in advance
  when submitting. Official MOS Q&A URL verbatim:
  https://www.mos.cudzoziemcy.gov.pl/en/question-and-answer-database/permits-residence-and-work/eu-blue-card
  Single-permit applying fee stays separate check-official; the two
  fees are never mixed and salary is never labelled a fee.
- Poland EU Blue Card salary for applications submitted in 2026:
  annual gross at least 160,264.08 PLN (monthly gross above
  13,355.34 PLN), formula 1.5 x 8,903.56 PLN x 12. Labelled
  2026-applications only; 2027 amount not published yet — check
  official. Existing PLN 4,950/month from 1 Jan 2027 single-permit
  minimum preserved unchanged.
- Blue Card applicant must already be legally residing in Poland
  when applying (some stay purposes excluded) — not directly from
  Pakistan. Requirements URL verbatim:
  https://mos.cudzoziemcy.gov.pl/en/categories-information/possibilities-legalization/non-eu-continued-stay/permit-temporary/work/blue-card/requirements/
  Contract at least 6 months; employer completes/signs Annex No. 1
  electronically in MOS first, then applicant applies via MOS;
  processing 60 days after a complete application; permit for the
  employment period plus 3 months, at most 3 years. Qualification:
  at least 3-year higher-education diploma, or 5 years professional
  experience (some professions 3 years in the last 7).
- Belgium/Austria trade-gating fix: dedicated cards now carry
  "All trades" so selecting Belgium/Austria in Work shows the
  dedicated card/Guide for every trade (incl. Construction Worker,
  Driver, Cleaner), always check-if-you-qualify, never guaranteed
  eligible (Belgium: highly skilled diploma + region salary
  threshold, employer applies for single permit; Austria: points /
  salary / labour-market test, job offer required). Existing
  Belgium/Austria/Poland figures, official links and country-scope
  preserved; Poland was already All trades.

## 30 Dec 2026 shift — three 3 Jan 2027 closing-soon routes re-verified

Official sources checked 30 Dec 2026 (URLs verbatim); existing cards
updated in place, no duplicate cards, last-checked shown as 30 Dec 2026:

- KAUST Fall 2027 — https://admissions.kaust.edu.sa/how-to-apply/admission-timelines
  Round 2 deadline 3 Jan 2027, decisions released by 17 Mar 2027; Round 3
  opens 4 Jan 2027, deadline 21 Mar 2027, decisions by 12 May 2027; Fall
  semester starts 29 Aug 2027. Dates tentative / may change with
  application volume; no closing time stated — submit before deadline.
- Erasmus Mundus Flood Risk Management — https://www.floodriskmaster.org/apply
  Partner Countries scholarship deadline 3 Jan 2027 23:59 CET; Programme
  Countries 7 Feb 2027 23:59 CET; English result not ready: submit by
  3 Jan, upload result by 1 Feb 2027 (re-submit + email programme).
- Erasmus Mundus GroundwatCh — https://www.groundwatermaster.eu/scholarships
  Partner Countries scholarship deadline 3 Jan 2027 23:59 Dutch time;
  Programme Countries 7 Feb 2027 23:59 Dutch time; outcome April 2027;
  after the scholarship deadline applications are academic-admission only.
- Guinea-Bissau: still no verified working official country study portal
  on 30 Dec 2026 — honest no-directory state + WHED recognition link kept,
  no invented portal.

## 30 Dec 2026 shift — CYBERSURE / CSC via HEC / Eiffel final official check

Official sources checked 30 Dec 2026 (URLs verbatim); existing cards,
Guides, Closing Soon and Updates watchlist updated in place, no
duplicate cards, last-checked shown as 30 Dec 2026:

- CYBERSURE Erasmus Mundus Joint Master in Cybersecurity and Assurance
  — https://www.cybersure-master.eu/admission
  Application period 16 Nov 2026 09:00 GMT+1 to 4 Jan 2027 23:59 GMT+1;
  online form with all requested documents closes 4 Jan 2027, no
  extension of the main form. English results must arrive at the
  Admissions Office by 18 Jan 2027. Outside EU/EEA: final degree
  certificate + consolidated transcripts by the application deadline.
  IELTS Academic minimum 6.5 total / 6.0 writing; TOEFL iBT 92/22 for
  tests before 21 Jan 2026 and 4.5/4.5/4.5 for tests on/after
  21 Jan 2026; scores cannot be combined; valid 2 years; tests
  on/after 16 Nov 2024 acceptable; IELTS Online and TOEFL Home
  Edition accepted. 25–35 students/year; full and partial
  scholarships; Erasmus Mundus covers tuition, travel, monthly living
  allowance (no amount stated). Selection results March 2027 at
  latest; offer acceptance per offer letter (31 May 2027 line);
  EU/EEA incomplete-degree graduation by 31 July 2027; certified
  copies arrive by 15 Aug 2027.
- Chinese Government Scholarship 2027–28 via HEC Pakistan
  — https://www.hec.gov.pk/english/HECAnnouncements/Pages/cgs.aspx
  61 seats (25 Bachelors, 21 Masters, 15 PhD) for Pakistani students,
  academic year 2027; HEC is the nominating agency; only applications
  marked SUBMITTED on the HEC scholarship portal are considered,
  SAVED are not; HEC portal deadline Tuesday 5 Jan 2027 04:00 PM
  Pakistan Standard Time. Last checked 30 Dec 2026; users are told to
  recheck the official HEC page before submitting. No stipend/fee
  figure added from this page.
- France Excellence Eiffel 2027
  — https://www.campusfrance.org/en/actu/call-for-france-excellence-eiffel-applications-2027
  Call open until 6 Jan 2027 (one English line on the same page says
  8 Jan — safe date 6 Jan used, conflict noted) and exclusively for
  French higher education institutions; students cannot apply
  directly to Campus France; institution internal deadline is earlier
  and many may already have passed. Results from 12 Apr 2027.
  Monthly allowance EUR 1,200 master / EUR 2,000 doctoral from
  1 Jan 2026; tuition/fees NOT paid by Eiffel; funded study must
  begin 1 Sep–30 Nov 2027, cannot postpone. Closing Soon keeps
  Eiffel as an institution-only labelled date after CSC (5 Jan),
  never as a student deadline.

## 30 Dec 2026 — Sweden / France / Spain dedicated Work routes (Talha request)

Denmark pattern: dedicated Work card + Guide steps + fee route +
deadline/fee facts + step-by-step links + Trust Centre row, same
figures on every surface, salary never labelled an applying fee,
strict country-scope, check-if-you-qualify label on every trade.
Official sources checked 30 Dec 2026 (URLs verbatim):

- Sweden — https://www.migrationsverket.se/en/word-explanations/salary-requirements-for-a-work-permit.html
  and https://www.migrationsverket.se/en/news/2026-06-16-new-median-salary-affects-the-salary-requirement-for-work-permits.html
  and https://www.migrationsverket.se/en/employers/you-want-to-employ/employing-someone-from-outside-the-eu-eea/employment/eu-blue-cards/flikar/important-to-know.html
  From 1 Jun 2026 floor 90% of median current at application;
  median SEK 38,300, floor SEK 34,470/month before tax; exempt
  occupations/groups 75% = SEK 28,725/month; extensions from
  2 Dec 2026 meet the new requirement; EU Blue Card
  SEK 53,625/month; old 80% SEK 30,640/month labelled old;
  median updates every June, SEK 34,470 not a fixed 2027 figure.
- France — https://www.service-public.gouv.fr/particuliers/vosdroits/F16922
  Talent salarié qualifié €39,582/year gross, EU Blue Card
  €59,373/year gross, arrêté of 21 Aug 2025 reference salary
  (old 2x SMIC gone); salarié qualifié only France master's /
  innovative-company R&D / intra-group transfer, not a general
  foreign-degree route; from abroad non-French degree usually
  Blue Card, contract 6+ months, degree 3+ years or qualifying
  experience; founder resources €22,768.20/year (SMIC at
  1 Dec 2026) plus €30,000 project funding.
- Spain — https://www.inclusion.gob.es/web/migraciones/w/66.-autorizacion-inicial-de-residencia-y-trabajo-de-profesionales-altamente-cualificados
  and https://inclusion.gob.es/web/unidadgrandesempresas/autorizaciones-y-requisitos
  EU Blue Card general and national Highly Qualified both
  €41,356.36/year gross; reduced Blue Card €33,085.09/year only
  qualification within 3 years or Group 1-2 shortage, national
  no reduced figure; old €54,142 / €40,077 / €39,269.92 labelled
  old; SMI from 1 Jan 2027 €1,286/month in 14 payments
  (€18,004/year), Digital Nomad €3,000.67/month separate route;
  no invented 2027 Blue Card figure, update after INE salary
  survey expected mid-2027.

## 30 Dec 2026 — Spain Digital Nomad dedicated route (Talha request)

Denmark pattern: dedicated Work card + Guide steps (Spain Work
Guide steps 6-10, after the Highly Qualified steps 1-5) + fee
route + deadline/fee facts + step-by-step links + Trust Centre
row, All trades with check-if-you-qualify label, income never
labelled an applying fee, strict country-scope. Spain Highly
Qualified card/Guide/fee-route Digital Nomad mentions now point
to this dedicated route; all Sweden/France/Spain figures
unchanged. Official Spanish sources checked 30 Dec 2026
(URLs verbatim):

- UGE international teleworkers page —
  https://bibliovirtual.inclusion.gob.es/web/unidadgrandesempresas/teletrabajadores
  Third-country nationals working remotely for companies outside
  Spain, exclusively through computer/telematic/telecommunications
  systems (Ley 14/2013 art. 74 bis).
- UGE teleworker FAQ (English) —
  https://inclusion.gob.es/documents/d/unidadgrandesempresas/digital-nomad-faqs-english
  Remote only via computer/telematic/telecommunications systems
  (no on-site supervision/management, production, HR management,
  sales visits); self-employed commercial contract at least
  3 months; employee = foreign company only, professional =
  Spanish-company work max 20% of total professional activity,
  professional relationship only, never employment; branch in
  Spain = intra-company transfer, not teleworker; from abroad
  consular teleworker visa (1 year), no direct residence
  authorisation application; income 200% of SMI per month
  (family additions on top of the main 200%: family unit of two
  at least a further 75% of SMI, +25% each additional member); UGE initial-application fee exactly €73.26 (main
  applicant and each family member, paid online in advance);
  Social Security registration mandatory; public or equivalent
  private health insurance with insurer authorised in Spain.
- Income floor shown: €3,000.67/month from 1 Jan 2027, tied to
  SMI €1,286/month in 14 payments = €18,004/year
  (€18,004 x 200% / 12 months); when SMI changes the floor
  changes with it. Consular visa fee not confirmed — check the
  official consulate page; income is never an applying fee.

## 30 Dec 2026 — Europubhealth+ / IMSISS detail refresh (existing cards only)

No duplicate cards. Existing `europubhealth-plus` and `imsiss`
catalogue cards, requirements/Guide data, Closing Soon notes and
Updates watchlist rows (server + local/static) updated; structured
format kept (deadline/fee/link separate rows via existing
DeadlineFeeBox/StepByStepLinks), guidance only, no guarantee, no
invented figure. Official sources checked 30 Dec 2026 (URLs verbatim):

- Europubhealth+ — https://www.europubhealth.org/application-procedure/
  Scholarship deadline 8 Jan 2027, 13:00 CET (submit before), January
  round only, results mid-March 2027; self-funded 24 Mar 2027,
  13:00 CET, results mid-May 2027. eMundus portal, whole application
  in English, required documents uploaded; two different countries
  for the two years, neither the residence country at enrolment.
  Language proficiency proof mandatory (no review without it), book
  test early; visa-needed applicants advised to apply before the
  January deadline. Best-ranked January candidates: 15-minute online
  interview 18 Feb 2027, slots 08:00–20:00 CET, no date/time change;
  shortlist informed 1 week before, exact slot 4 days before.
  Funding limited, no guarantee — explore alternative funding first.
- IMSISS — https://www.securityintelligence-erasmusmundus.eu/apply/
  Scholarship deadline kept unchanged at 7 Jan 2027, 13:00 UK time
  (date not re-found in this page's text; not changed). Glasgow
  portal, 42 days once started, save and return; search
  Postgraduate Taught / Admit Term 2027/8 / Full time / Programme
  Description 'Security'. Scholarship documents incl. English proof
  by the deadline: degree certificate(s), transcripts, official
  English translations, 2 reference letters (headed paper, signed,
  within 24 months, official email, at least 1 academic), English
  evidence, CV, passport photo-page copy, personal statement.
  Strict 2:1 UK Honours or equivalent, humanities/social sciences;
  Pathway B (Trento) second language other than English/Italian at
  B2, Computer Science/Engineering/Philosophy not eligible for
  Pathway B. September 2027 entry: all final documents by
  21 Aug 2027, 23:59 UK time; 'holding for documents' not considered.
- Closing Soon order verified by deadline: 3 Jan KAUST/Flood Risk/
  GroundwatCh, 4 Jan CYBERSURE, 5 Jan CSC, 6 Jan Eiffel
  (institution date, labelled), 7 Jan IMSISS, 8 Jan Europubhealth+.
  Updates freshness line (EN + Roman Urdu) updated to 30 Dec 2026.

## 30 Dec 2026 shift — GLOCAL / Euroculture / GEM re-verified (existing routes updated, no duplicates)
- GLOCAL — https://globallocal-erasmusmundus.eu/how-to-apply/
  Scholarship (all tracks) closes 14 Jan 2027, 13:00 UK time;
  results April 2027. Glasgow online only, no email
  applications/documents. Self-funded Tracks A,B,C,E,F,G:
  EU/International 8 July 2027 23:59 UK, Home/RUK 24 Aug 2027
  23:59 UK; Track D self-funded also 14 Jan 2027 13:00 UK;
  Track I 14 June 2027 13:00 UK; Track H not recruiting for
  2027. Only 1 track, specified on application. All documents
  at initial submission, no resubmission: Scholarship/
  Self-Funding form, CV (Europass preferred), 2 signed
  references on headed paper within 24 months (at least 1
  academic, official email only), transcripts + degree
  certificates with official English translation where
  applicable, English proof by deadline, colour passport
  photo-page scan, personal statement max 1200 words.
- Euroculture — https://euroculture.wsmip.uj.edu.pl/admissions
  Scholarship deadline 15 Jan 2027, no closing time stated
  (date only, submit a day early). Open since 15 Oct 2026,
  2027–2029 intake, 7 European partner universities.
  Self-funded recommended non-EU/EEA 1 May 2027, EU/EEA
  1 June 2027; rolling evaluation from end March 2027.
  Scholarship Bachelor's complete by 15 Jan 2027 + official
  proof; self-funded may apply before graduating. Scholarship
  €1,400/month × 24 months (total €33,600), full tuition
  waiver, health insurance; no separate form (Online
  Application Tool). 2 referees (at least 1 academic),
  direct questionnaire, 2 working weeks; shortlisted
  interview possible; results expected end March 2027.
  (Replaces previous euroculturemaster.eu link as the
  official source for this card.)
- GEM — https://www.gem-msc.eu/apply-to-gem/
  Deadline 15 Jan 2027, 23:59 CET; portal open 1 Oct 2026;
  no application fee; no separate scholarship application
  (automatic consideration). Only 1 of 4 tracks (Geospatial
  Planner/Analyst/Developer/Modeller), no change after
  admission. Strict requirements; minimum ≠ admission.
  English test before deadline, late results not accepted.
  CV official GEM template max 2 pages; First/Second Upper
  Bachelor's, transcript, certified English translations,
  valid passport copy, financial-plan info in euros (no
  separate proof-of-funds upload). Interview about top 25/
  track invited February, interviews Feb–March, required to
  stay scholarship-eligible. Results 31 March 2027, tuition
  payment 1 May 2027, certified graduation documents
  31 July 2027; max 8 enrol/track, up to 100 provisional
  offers/track.
- Closing Soon order: 3 Jan KAUST/Flood Risk/GroundwatCh,
  4 Jan CYBERSURE, 5 Jan CSC via HEC, 6 Jan Eiffel
  (institution date), 7 Jan IMSISS, 8 Jan Europubhealth+,
  10 Jan Mundus Journalism (unchanged this shift), 14 Jan
  GLOCAL 13:00 UK, 15 Jan Euroculture (date only) then GEM
  23:59 CET (closingSoonPriority 4/5). Updates watchlist
  (server + local) and catalogue freshness line EN + Roman
  Urdu updated to 30 Dec 2026 with the three source links.

## Italy / Portugal / Czechia dedicated Work routes (30 Dec 2026, Talha request, Denmark pattern)

- Italy (`italy-work` card + Guide + fee route; existing
  `italy-flussi` card updated to same figures): EU Blue Card
  has no fixed statutory amount — collective-agreement pay not
  below ISTAT average gross annual pay, guidance about
  €36,278–€36,300/year, earlier about €35,500, changes with
  ISTAT data; contract 6+ months, outside quota. Decreto
  Flussi 2027 quota 165,850 (76,200 non-seasonal / 89,000
  seasonal / 650 self-employed), employer-led, worker does not
  apply directly, quota-slot scam warning kept. Official links:
  https://www.esteri.it/en/ministero/sportello_info/domandefrequenti/sezione_visti_entrare_in_italia/
  and
  https://prefettura.interno.gov.it/it/prefetture/perugia/notizie/dpcm-flussi-2026-2028-precompilazione-domande
  Applying fee: check official page (not confirmed exact).
- Portugal (`portugal-work`): minimum wage €920/month 2026,
  €970/month from 1 Jan 2027 approved Council of Ministers
  16 Dec 2026 (decree-law publication status labelled
  approved/to-confirm). D1 no multiple beyond minimum wage.
  D3 1.5x average or 3x IAS (IAS 2026 €537.13 = €1,611.39/
  month, not a 2027 floor; 2027 IAS unpublished), shortage
  1.2x or 2x IAS. Blue Card no IAS alternative, 1.5x /
  shortage 1.2x, AIMA €2,157/month, shortage €1,725.60,
  2023 salary data caveat. Official links:
  https://aima.gov.pt and https://pedidodevistos.mne.gov.pt
  Applying fee: check official consulate/AIMA pages.
- Czechia (`czechia-work`): Employee Card listed vacancy,
  15+ hours/week, minimum wage CZK 22,400/month 2026,
  CZK 24,900/month from 1 Jan 2027 (CZK 148.30/hour). Blue
  Card CZK 73,823 gross/month (CZK 885,870/year = 1.5x
  announced average CZK 590,580), decisions 1 May 2026–
  30 Apr 2027 only, changes every May, decision date counts
  not filing, April expiry stated; contract 6+ months full
  statutory hours. Fees exact official: CZK 5,000 abroad /
  CZK 2,500 in Czechia. Official links:
  https://ipc.gov.cz/en/visa-and-residence-permit-types/third-country-nationals/long-term-residence-permits/blue-card/?iqTabs=%7B%220%22%3A2%7D
  and
  https://mzv.gov.cz/losangeles/en/visa_information/long_term_residence_permit/employee_card.html?force_format=mobile
- All three: All trades, "Check if you qualify" on card,
  Guide, eligibility, doors/easy-start labels, step-links,
  deadline/fee facts and Trust Centre; salary never labelled
  a fee; country-scope (own country figures/links only).

## Mundus Journalism update in place (30 Dec 2026)

- Existing `mundus-journalism` card/Guide updated only — no
  duplicate, no new route claim. Official sources checked
  30 Dec 2026:
  https://mundusjournalism.com/admissions
  https://mundusjournalism.com/admissions/application-process
  https://mundusjournalism.com/admissions/admission-requirements
  https://mundusjournalism.com/admissions/tuition-stipends-and-scholarships
- Deadline 10 Jan 2027, 13:00 CET (17:00 PKT), NOT midnight;
  application period 1 Nov 2026 – 10 Jan 2027; IT Support only
  until 8 Jan 2027, 12:00 CET (safety deadline 8 Jan, AU account
  early: 30 min + 30 min waits, 2FA, up to 24h sync).
- One application = admission + scholarship; results by email
  1 Mar 2027, confirm acceptance by 15 Mar 2027 if offered.
  Scholarships 10–15 expected 2027–2029, all nationalities, full
  tuition waiver both years + €1,400/month up to 24 months + free
  health/liability insurance; ineligible if master's 2+ years
  after 3-year bachelor's already completed or previous Erasmus
  Mundus scholarship (self-funded still possible); no guarantee.
- Self-funded tuition: Year 1 €9,000 non-EU (EU/EEA no Year 1
  tuition under Danish law), Year 2 €12,000 EU/EEA and non-EU,
  instalments before each semester; Erasmus+ stipend up to
  €6,000 Year 2 expected/not guaranteed for non-scholarship
  students, applied after course start via Aarhus. Applying fee
  exact amount not confirmed in these facts — check official.
- Bachelor complete before start or document by 1 Aug 2027;
  above-average performance expected. English CEFR C1+, IELTS
  Academic 7.0 overall; Amsterdam each 6.5 centre-only/no One
  Skill Retake/under 2 years; London/Munich/Prague each 6.0 own
  rules; missing English docs = cannot be considered; Pakistan
  not on exemption lists shown.
- One Application Package PDF max 100 MB, correct order/name
  (Firstname Surname – City – EU/EEA or Non-EU citizenship):
  Application Form (Application Reflections, no separate
  motivation letter), CV max 2 pages, certificates/transcripts
  (+ certified English translations), signed employer proof,
  exactly 3 work samples, English proof/exemption/waiver,
  2 signed reference letters on letterhead (1 academic +
  1 professional). Passport scan separate in Online Registration
  Form, max 10 MB. Year 2 specialisation binding; draft with
  placeholder docs + email copy/Save response; final version
  before deadline evaluated; only complete applications
  considered.
- Closing Soon order unchanged: Europubhealth+ 8 Jan,
  Mundus Journalism 10 Jan 13:00 CET, GLOCAL 14 Jan. Updates
  watchlist (server + local) note prefixed UPDATED, verifiedAt
  2026-12-30 (server); catalogue/doors/App freshness EN + Roman
  Urdu to 30 Dec 2026. Guidance only, no fees/documents
  collected, no guarantee.

## Full-software automation layer (30 Dec 2026)

Owner order: automate the whole software, not only the updates
feed, so it keeps running safely when nobody is online. Built:
official source registry (`automation_sources`, migration 0015:
44-page watchlist + university directory + 25 official-domain
search queries with last-checked/last-OK/HTTP/consecutive
failures), twice-daily scheduled `refreshVisaUpdates` (morning +
evening space actions) + page-open stale check + manual/admin,
one in-run retry per official page, NEW/CHANGED/CLOSED honesty
rules unchanged, expired verified-deadline auto-close, duplicate
counting, broken-link (404/410) and cross-host redirect review
items, structured draft Guide cards (deadline/fee/official-link
separate rows, source + last-checked; explicit-only extraction in
`server/src/automation-core.ts`, never invented fee/deadline/link),
auto-publish only high-confidence structured verified items,
uncertain eligibility/fee items to the owner review queue
(`automation_review_items`, `decideReviewItem`), matching-user
inbox (live) + consented verified-subscriber email queue
(deduped, `pending_provider`), per-run log (`automation_runs`)
and Admin automation control room with failure alerts/retry.
Launch independent-server steps (cron, search API dependency,
backup, monitoring) documented in `AUTOMATION.md`; no domain,
package, account, terms or payment. No new external source was
added — the registry reuses the already-verified watchlist and
search queries recorded above.

## Self-improving loop (30 Dec 2026)

Owner goal verbatim: "Ok but aisa automate ho chay jo be ho jay
sri life khud seekhta raha khud automate krta raha khud research
krta raha ?" Built the loop: official data → change understood →
structured draft → classify/test → high-confidence auto-publish,
uncertain to review queue → anonymous aggregate user signals
(`automation_signals` day-level counts, allowlisted keys only,
identity-shaped keys dropped server-side, user opt-out) →
learnings log (`automation_learnings`: evidence counts, action,
test result, rollback) → next check better (learned source check
priority + 13-query search rotation so runs finish in budget).
Signals cover stuck/Back points, no-result searches, source
change/failure patterns, update click/save/apply categories,
repeated review reasons (suggested rule/test, needs_review) and
marketing arrival buckets. Safe config learning only auto-applies;
code/content/eligibility/fees never self-edit live. Honest split
documented in AUTOMATION.md: deterministic automation runs without
AI credits while hosting lives; deep research/new verified content
depends on AI credits; domain/server/API/email/developer accounts
need owner approval and spend. No lifetime no-cost guarantee.

## Greece / Malta / Hungary dedicated Work routes (30 Dec 2026)

Talha change request, Denmark pattern: dedicated Work card +
Guide steps + fee route for Greece, Malta and Hungary, shown for
All trades as "Check if you qualify", country-scoped (Hungary
ordinary-route citizenships Armenia/Georgia/Philippines named on
purpose in Step 1, like Denmark's 16; Pakistan warning bold on
the card and origin-tailored in the Guide). Hungary Study
(Stipendium Hungaricum) unchanged. Salary is never a fee; exact
official fee only where verified, otherwise check official.

- Greece: minimum wage €920/month from 1 Apr 2026, 14 payments
  €12,880/year, no change 1 Jan 2027, no invented 2027 minimum.
  Blue Card 1.6x average gross annual salary, contract 6+ months,
  valid 3 years, portal €31,918.83 with 2024 label caveat (not a
  current 2027 figure). Metaklisi employer/quota-led, 2026 quota
  94,240 (44,240 dependent, 48,000 seasonal, 2,000 highly
  qualified), 2027 quota not announced, worker does not apply
  directly, quota scam warning. Official links checked
  30 Dec 2026:
  https://ypergasias.gov.gr/en/labour-relations/individual-employment-relations/work-for-third-country-nationals-in-greece
  https://home-affairs.ec.europa.eu/policies/migration-and-asylum/eu-immigration-portal/eu-blue-card/eu-blue-card-greece_en
- Malta: Single Permit no named salary floor. Minimum wage
  €229.44/week 2026, €239.85/week 2027 (legal notice published
  24 Dec 2026). Key Employee €45,000/year, Specialist
  €30,000/year. Blue Card 1.5x average formula, Identità
  publishes no euro amount, portal €34,956 2024-based caveat, no
  fixed 2027 figure. Fee current €600 exact (Identità page
  opened 30 Dec 2026); announced €800 plus €400/year adult
  contribution not law yet, Parliament resumes 11 Jan 2027,
  announced label kept everywhere. Official links:
  https://identita.gov.mt/working-residing-in-malta/
  https://identita.gov.mt/expatriates-unit-main-page/noneu-nationals/employment-related-permits/highly-qualified-individuals/specialist-employee-initiative/who-is-eligible/
  https://home-affairs.ec.europa.eu/policies/migration-and-asylum/eu-immigration-portal/eu-blue-card/eu-blue-card-malta_en
- Hungary: Blue Card 1 Jan 2027 HUF 1,091,244/month, listed
  health HUF 872,995/month, 2026 figures (HUF 1,001,048 /
  HUF 800,838) labelled old, 2027 figures apply to cards valid
  in 2027 and 2026-filed cases decided in 2027, contract
  6+ months. Minimum wage HUF 347,000/month, guaranteed
  HUF 396,000/month. Guest-worker closed to new applicants from
  6 Jun 2026, ordinary route only Armenia/Georgia/Philippines,
  Pakistan not eligible (bold warning, ordinary route never
  shown open to Pakistanis), 2027 quota 10,000 including
  extensions, quota scam warning. Fees exact from official OIF
  fees page opened 30 Dec 2026: residence permit + entry visa
  EUR 110 at mission; Blue Card HUF 39,000 in person /
  HUF 26,000 Enter Hungary. Official links:
  https://oif.gov.hu/en/residence-permit-for-the-purpose-of-employment
  https://oif.gov.hu/en/eljarasi-dijak
  https://oif.gov.hu/en/frequently-asked-question

## CLMCE + FIPDes Erasmus Mundus update (30 Dec 2026)

Existing cards/Guides updated in place (no duplicates), structured
format, OPEN — UPDATED in Updates (server + local), freshness
EN/Roman Urdu 30 Dec 2026. Official pages read 30 Dec 2026:
https://www.gla.ac.uk/postgraduate/erasmusmundus/clmce/howtoapply/
https://www.gla.ac.uk/postgraduate/erasmusmundus/clmce/scholarships
https://www.fipdes.eu/applications/application-procedure
https://www.fipdes.eu/?FIPDes-application-Calendar-Deadlines
https://www.fipdes.eu/?Scholarships-160
- CLMCE: scholarship deadline 22 Jan 2027 13:00 UK; self-funded
  EU/Intl 8 Jul 2027 23:59 UK, UK 24 Aug 2027 23:59 UK; opened
  1 Oct 2026, 42 days once started, Glasgow online only; outcome
  April 2027; all documents incl. English at initial submission,
  no resubmit, 'holding for documents' not considered; scholarship
  all tuition + travel insurance + EUR 1,400/mo x24 (max 33,600)
  or 3x EUR 1,000 advances leaving EUR 1,275/mo; up to 90 over 4
  editions, max 6/nationality regular; previous EMJM ineligible.
  Application fee not stated officially — check official portal,
  never FREE. Stale 2025/2026 timeline + May/Sep 2026 advance
  months on the Scholarships page deliberately NOT copied.
- FIPDes: first round before 25 Jan 2027 14:00 CET (18:00 PKT),
  verified on official calendar; only first round scholarship;
  AgroParisTech tool, select FIPDes, must VALIDATE, incomplete
  not considered; English B2 (IELTS 6.5 / TOEFL iBT 90 or 4.5 /
  ITP 575 / Cambridge / MOI etc.); scholarship participation
  costs + EUR 1,400/mo up to 24 (max 33,600); self-funded
  non-EU EUR 10,000/yr, EU EUR 5,000/yr verified on official
  scholarships page; application fee not stated — check official
  portal, never FREE. Guidance only, no guarantee.

## 31 Dec 2026 — EPOG-JM + GLODEP final verification (scheduled shift)
- EPOG-JM official sources re-checked 31 Dec 2026: https://www.epog.eu/admission-and-scholarships/admission/ , https://www.epog.eu/admission-and-scholarships/scholarships , https://www.epog.eu/admission-and-scholarships/tuition-fees/ , FAQ https://www.epog.eu/news-and-faq/faq/ — 2-year 2027–2029 deadline 27 Jan 2027 13:00 Paris (17:00 PKT), 1-year closed, scholarship tuition+insurance+€1,400/month, self-funded waiver €1,000/year below €26,400 personal income, graduation cut-off differs admission page (31 July) vs FAQ (31 Aug) — both shown with confirm warning; application fee not stated officially.
- GLODEP official sources re-checked 31 Dec 2026: https://glodep.eu/admission/criteria-and-requirements/ , https://glodep.eu/admission/fees-and-funding/ , https://glodep.eu/faq/ — 1st scholarship call to 31 Jan 2027 (no closing time stated), 2nd call self-paid to 15 Mar 2027 23:59 CET, EMJM €4,200/year + €1,400/month + insurance, GLODEP scholarship waiver+insurance, self-paid €4,200/year; application fee exact amount not on current official pages (pay before call deadline; old 690 CZK figure not used).

## 31 Dec 2026 — PlantHealth + EMLE (CLOSING) + GLOBE + ILSPSD (NEW) + Mundus Journalism re-verified (scheduled shift)
- PlantHealth official pages read 31 Dec 2026: https://www.planthealth.upv.es/web/apply/calendar-deadlines/ , https://www.planthealth.upv.es/web/apply/application-procedure/ , https://www.planthealth.upv.es/web/apply/financial-support/ , https://www.planthealth.upv.es/web/apply/faq/ — first call 1 Oct–31 Dec 2026, Calendar wording "Online application: before 01 January, 00:00 (CET)" (04:00 PKT 1 Jan); no 31 Dec 00:00 CET wording found on the official pages read, so card shows both official wordings found + submit-now/check-portal warning, CLOSING TODAY. BSc 180 ECTS agronomy/agricultural + 4 ECTS plant health/crop protection, English B2/MOI, 2 templated references; EMJM 100% participation + €1,400/month up to 24, consortium fee waiver first call only, up to 30 students; second round 20 May–15 Jun 2027 self-funded only; results end Feb 2027; application fee not stated — check official, never FREE.
- EMLE official page verified live 31 Dec 2026: https://emle.org/application-2/ + https://emle.org/application-for-the-emle-2027-2028-open/ — non-European 31 Dec 2026 23:59, European 15 Jan 2027 23:59, BOTH official time wordings shown (CET UTC+1 and CEST UTC+2) with submit-before-earlier warning (02:59 PKT 1 Jan); European = EU + North Macedonia/Serbia/Iceland/Liechtenstein/Norway/Türkiye passports; ≥240 ECTS, law/economics preferred; tuition non-European €12,000 / European €7,500; scholarship up to €1,400/month + insurance ~15/year, tuition waiver not stated plainly — confirm; application fee not stated — check official.
- GLOBE official page verified live 31 Dec 2026: https://globe-master.eu/apply/ — 3rd edition 2027–2029 up to 25, Stage 1 28 Sep 2026–4 Jan 2027 form-only/no documents/no fee, NO closing clock time stated; English B2 by Stage 1 deadline (IELTS 5.5/TOEFL iBT 72/Cambridge B2 160), MOI not accepted; BSc ≥180 ECTS qualifying fields; Stage 2 Jan–Feb 2027 shortlisted only; scholarship full participation fees + €1,400/month; participation costs on page are SECOND edition (2026–2028) wording, not presented as 2027–29 fee.
- ILSPSD official pages read 31 Dec 2026: https://master-international-law-erasmusmundus.eu/ + https://www.leuphana.de/en/graduate-school/masters-programmes/international-law-of-security-peace-sustainable-development.html — scholarship deadline 4 Jan 2027 23:59 CET (03:59 PKT 5 Jan), self-funded 31 Mar 2027 23:59 CEST; ≥180 ECTS, LL.M. 60 ECTS law / M.A. 60 ECTS relevant, English C1; €1,400/month 24 months + tuition exemption; application fee not stated — check official.
- Mundus Journalism official pages re-read 31 Dec 2026: https://mundusjournalism.com/admissions + https://mundusjournalism.com/admissions/application-process — period 1 Nov–10 Jan 13:00 CET unchanged, results by 1 Mar, 10–15 scholarships expected 2027–2029, IT Support until 8 Jan 12:00 CET confirmed; last-checked updated 30→31 Dec 2026 in place, no figure changed, no duplicate.
- Closing Soon order by date+priority: 31 Dec PlantHealth, EMLE; 3 Jan KAUST/Flood Risk/GroundwatCh; 4 Jan CYBERSURE/GLOBE/ILSPSD; 5 Jan CSC; 6 Jan Eiffel; 7 Jan IMSISS; 8 Jan Europubhealth+; 10 Jan Mundus Journalism. Updates watchlist server+local NEW/CLOSING/UPDATED 31 Dec 2026; freshness EN+Roman Urdu updated. GitHub Pages sync pending (not done this shift).

## Romania / Croatia / Lithuania dedicated Work routes (31 Dec 2026)

Talha change request, Denmark pattern: dedicated Work card +
Guide steps + fee route for Romania, Croatia and Lithuania,
shown for All trades as "Check if you qualify", country-scoped.
Existing `romania-work-visa` and `croatia-work-permit` cards
updated in place (no duplicates); new `lithuania-work` card.
Salary is never a fee; exact official fee only where verified
(Croatia), otherwise check official (Romania, Lithuania).

- Romania: aviz de muncă ended 27 Apr 2026 under Ordinance
  32/2026. WorkinRomania.gov.ro single application: D/AM1
  highly qualified 6+ months, D/AM2 permanent/seasonal only
  for the 372-occupation shortage list. D/AM2 quota 2026:
  90,000; 2027 figure 80,000 is a draft only, not adopted or
  settled. Minimum wage RON 4,325/month from 1 Jul 2026, same
  on 1 Jan 2027, no invented rise. D/AM1/Blue Card floor is
  the average gross wage: RON 9,192/month in 2026; RON 9,649
  for 2027 not shown in force without published-law
  confirmation. Employer/agency files, worker does not file
  directly, quota-slot scam warning. Official links checked
  31 Dec 2026:
  https://workinromania.gov.ro/workinro/default/vize-si-sedere?lang=en
  https://workinromania.gov.ro/workinro/default/angajatori?lang=en
  Applying fee: check official WorkinRomania/consulate page.
- Croatia: minimum wage €1,050/month to €1,130/month on
  1 Jan 2027; night/Sunday/overtime supplements do not count
  toward it; a sector agreement can set a higher floor.
  Ordinary permit usually needs the HZZ labour-market test.
  EU Blue Card: no test, contract 6+ months, salary 1.5x the
  previous year's average — €3,024/month dated 2026
  reference, €2,419.20/month if qualification within 3 years;
  no invented 2027 figure. Fees exact from official
  mup.gov.hr page opened 31 Dec 2026: €74.32 permit +
  €31.85 biometric (€59.73 accelerated) + €9.29 issuance.
  Official links:
  https://mup.gov.hr/aliens-281621/stay-and-work/281663
  https://mup.gov.hr/aliens-281621/stay-and-work-of-high-qualified-third-country-nationals/281692
- Lithuania: minimum wage €1,245/month (€7.61/hour) from
  1 Jan 2027; minimum alone does not satisfy immigration
  tests. 2027 quota 25,500; 2026 quota exhausted in
  September 2026. Ordinary: matching qualification, or
  1 year experience in the last 3 years, or pay
  €2,411.40/month; after quota exhaustion €2,893.68/month,
  listed shortage 1x average (€2,411.40/month). EU Blue Card
  outside quota: €3,617.10/month, shortage €2,893.68/month,
  contract 6+ months. Average figures are May 2026 and
  change in spring 2027 — not fixed 2027 figures. Official
  link checked 31 Dec 2026:
  https://home-affairs.ec.europa.eu/policies/migration-and-asylum/eu-immigration-portal/eu-blue-card/eu-blue-card-lithuania_en
  Applying fee: check official Migration Department/MIGRIS
  page (older portal fee figure not presented as current).

## 31 Dec 2026 shift — Romania / Croatia / Lithuania Work (Talha flag)
- Dedicated cards already present from earlier 31 Dec shift (romania-work-visa, croatia-work-permit, lithuania-work) with fee routes, eligibility, step-links; this shift re-verified official pages live and completed missing pieces.
- Romania official: https://workinromania.gov.ro/workinro/default/vize-si-sedere?lang=en — D/AM1 highly qualified 6+ months, D/AM2 shortage-list, employer/agency files single application, worker does not submit alone, 90-day visa then residence permit. Figures as in card (min wage RON 4,325, D/AM1 floor RON 9,192 2026, quota 90,000 2026 / 80,000 draft 2027); fee check-official.
- Croatia official: https://mup.gov.hr/aliens-281621/stay-and-work/281663 — HZZ labour-market test, fees €74.32 + €31.85 (€59.73 accelerated) + €9.29 verified on page. Min wage €1,050 → €1,130 from 1 Jan 2027, Blue Card €3,024 dated 2026 reference as in card.
- Lithuania official: https://home-affairs.ec.europa.eu/policies/migration-and-asylum/eu-immigration-portal/eu-blue-card/eu-blue-card-lithuania_en — Blue Card 1.5x / shortage 1.2x average, contract 6+ months, validity 3 years, fee €160 initial/renewal, €320 express (added exact this shift; ordinary fee check MIGRIS). Quota 25,500 (2027) as in card.
- Added Updates watchlist entries server + local for all three; freshness EN + Roman Urdu updated 31 Dec 2026.
- 1 Jan 2027 wording check: Germany Blue Card, Netherlands HSM/Blue Card, UK Graduate, Denmark Collective Agreement all use date-based "from 1 Jan 2027" wording — correct on both 31 Dec and 1 Jan, no figure changed.

## 31 Dec 2026 shift — year-transition date-logic test + fixes (13:08 PKT rotation)
- Tested Closing Soon selection at 31 Dec 2026 / 1 Jan 2027 / 16 Jan 2027 with the real catalogue helpers (simulation script, all assertions pass; no saved data touched).
- 31 Dec order verified exact: PlantHealth/EMLE (CLOSING TODAY) → 3 Jan KAUST/Flood Risk/GroundwatCh → 4 Jan CYBERSURE/GLOBE/ILSPSD → 5 Jan CSC 16:00 PKT → 6 Jan Eiffel → 7 Jan IMSISS → 8 Jan Europubhealth+ → 10 Jan Mundus Journalism → 14/15/22/25/27 Jan. GLODEP (31 Jan, 31 days out) correctly absent on 31 Dec; enters by date logic on 1 Jan at 30 days, after EPOG-JM (27 Jan).
- Bugs found + fixed: (1) passed-deadline title/warning/deadline-note kept "CLOSING TODAY / submit now" wording — now date-aware displayTitle/displayWarning/displayDeadlineNote with afterDeadline* text; (2) EMLE European part (15 Jan 2027) would have closed with the non-European date — split-deadline support (laterDeadline) keeps it open for European applicants only, with eligibility failing non-European nationalities after 31 Dec; (3) Updates feed titles/notes date-neutralised, EMLE feed openUntil 2027-01-15 (server + static mirror, static feed now auto-closes expired items); (4) Closing Soon selection extracted to catalogue.closingSoonListings for testability.
- 1 Jan 2027 Work wording re-checked, no figure changed: Germany EU Blue Card €53,100/€48,108.60, Netherlands HSM €6,168/€4,523/€3,241 + Blue Card €6,168/€4,935 (IND €438), UK Graduate 2 years by 31 Dec 2026 / 18 months from 1 Jan 2027 (PhD 3 years, £937 + IHS £2,070/£1,552.50/£3,105), Denmark Collective Agreement DKK 333,000 16 named countries only (Pakistan not eligible), Croatia min wage €1,130, Lithuania min wage €1,245 / quota 25,500 — all "from 1 Jan 2027" date-based wording, correct on both days.

## 31 Dec 2026 — Bulgaria / Estonia / Slovakia dedicated Work routes (Talha flag)
- Denmark pattern: new `bulgaria-work`, `estonia-work`, `slovakia-work`
  cards (All trades, Check if you qualify, country-scope only),
  Guide steps in process-steps, fee routes, deadline/fee facts,
  eligibility notes, step-links dedicated final step, doors/
  easy-start match labels, Updates watchlist (server + local),
  tools quality rows, freshness EN + Roman Urdu. Slovakia Study
  NSP (`slovakia-nsp`) separate and unchanged. Salary is never a
  fee; quota/cap scam warning where a quota/cap exists.
- Bulgaria: minimum wage €620.20/month to €660/month on
  1 Jan 2027. Single Permit employer-led, labour-market test,
  headcount quota 20% of average headcount (35% SME), up to
  3 years. EU Blue Card outside quota, contract 6+ months,
  salary at least 1.5x national average gross wage — formula,
  not a fixed permanent euro amount; nearby indicative estimate
  about €2,120/month December 2026, dated caveat, not fixed
  2027. Blue Card fee €55 exact (express €45/€112) from EU
  Immigration Portal; Single Permit fee check official.
  Official links checked 31 Dec 2026:
  https://home-affairs.ec.europa.eu/policies/migration-and-asylum/eu-immigration-portal/employed-worker-bulgaria_en
  https://home-affairs.ec.europa.eu/policies/migration-and-asylum/eu-immigration-portal/eu-blue-card/eu-blue-card-bulgaria_en
- Estonia: ordinary general salary floor = average gross wage
  €2,092/month for applications accepted 5 Mar 2026 to
  Mar 2027, resets Mar 2027. EU Blue Card outside quota,
  contract 6+ months, 1.5x = €3,138/month, listed occupations
  1.24x = €2,594/month. Labour-shortage route from
  1 Jan 2027, listed industries, 0.8x = €1,674/month, cap
  2,569 — cap and sector list shown draft/proposed, not
  settled, with official-final-check warning (per Talha flag).
  Minimum wage separate from permit salary rule (€946/month
  late 2026, €997/month from 1 Jan 2027), not mixed. Fee exact
  €250 in Estonia / €280 at foreign representation (politsei.ee).
  Official links checked 31 Dec 2026:
  https://www.politsei.ee/en/instructions/residence-permit-for-employment
  https://home-affairs.ec.europa.eu/policies/migration-and-asylum/eu-immigration-portal/eu-blue-card/eu-blue-card-estonia_en
  https://www.politsei.ee/en/instructions/state-fee-amounts/residence-permit-and-rights-of-residence
- Slovakia: minimum wage €915/month to €972/month in 2027.
  EU Blue Card 1.2x previous-year average, recent graduate
  (degree within 3 years) 1.0x. 2026 applications base
  €1,620, floor €1,944, graduate €1,620. 2027 applications
  base is 2026 average, first-three-quarters average until
  full-year publication; interim €1,994.40 / graduate €1,662
  labelled interim, not confirmed final without official
  confirmation. Contract 6+ months, card up to 5 years, fee
  €250 exact confirmed (mic.iom.sk + EU portal) plus card
  €10/€39. From 1 Jan 2027 government may set a yearly
  maximum on ordinary vacancy confirmations; no maximum
  published, no invented quota; Blue Card outside any cap.
  Official links checked 31 Dec 2026:
  https://mic.iom.sk/en/residence/temporary-residence/983-temporary-residence-employment.html
  https://mic.iom.sk/en/residence/temporary-residence/236-modra-karta-eu-2.html?tmpl=component&print=1&layout=default
  https://home-affairs.ec.europa.eu/policies/migration-and-asylum/eu-immigration-portal/eu-blue-card/eu-blue-card-slovakia_en

## 31 Dec 2026 — University-by-name search + detail profile

Owner ask (Roman Urdu): a person searches a specific university by
name and gets its details — where to apply, deadline, admissions
open/closed, subjects offered, step-by-step apply, fully/partially/
self-funded — professional, nothing wrong, and maintainable later
("woh kaam karna jo baad mein sambhal bhi sako sahi tarah").

Data architecture (one structured place per fact, no duplicates):
- Directory universities (10,000+): the existing Hipo
  university-domains-list source, fetched live and refreshed on a
  24-hour TTL by the server action and the static copy alike:
  https://raw.githubusercontent.com/Hipo/university-domains-list/master/world_universities_and_domains.json
  (repo: https://github.com/Hipo/university-domains-list, MIT).
  Fields: name, country, alpha code, state/province (sometimes),
  domains, official web pages. Nothing else is claimed from it.
- Verified university facts (admissions status, subjects, levels,
  funding type, deadline, applying fee, eligibility, apply steps):
  ONLY the STUDY catalogue in `client/src/catalogue.ts`, each route
  with official link + last-checked date. Adding a university's
  verified details = adding/updating its catalogue route; search,
  detail page, compare and alerts pick it up automatically.
- Search behaviour (normalisation, short-name aliases KAUST/HBKU,
  close-spelling matching, ranking, country equivalence) lives in
  ONE pure module, `server/src/university-search-core.ts`, imported
  by the server action, the static local API and the client — the
  surfaces cannot drift. New aliases are added there only.
- Route↔university joining lives in
  `client/src/university-detail-core.ts`: strong identity match
  (exact institution name, acronym, or official domain) AND
  compatible country; generic country scholarships never attach to
  a specific university; consortium routes keep their own country
  label. Duplicate directory rows are de-duplicated in the index.
- Expiry is automatic: `effectiveStatus` closes a route the day
  its deadline passes on every surface, including the detail
  header — old data cannot keep saying "open".
- Anything not verified says Check Official: funding type,
  subjects, levels, deadline and applying fee are never guessed
  from the directory, and tuition is never relabelled as the
  applying fee (deadline-fee-core rules).
- Deadline alerts reuse the existing consent-based
  `subscribeEmailAlerts` action with the university + route ids in
  criteria; no new table, no email before provider + verification.
- Tests: `tests/university-search.test.ts` pins alias/fuzzy
  search, hard country scope, honest joining, funding labels and
  automatic closing. Run with the full suite: `bun test`.

## 31 Dec 2026 — database, automation, jobs, update areas

- University directory: last verified Hipo copy persisted as a
  one-row database snapshot (migration 0017) with checksum;
  served stale only when the live source is unreachable.
- Jobs: official portals only (BEOE, OEC/EPS, EURES, NHS Jobs,
  Canada Job Bank, Make it in Germany, SSW, MOHRE, Hukoomi,
  Enterprise Ireland). Salary/sponsorship extracted only from
  explicit official wording; fee-demanding job text dropped as
  scam before the feed. No job is invented; expired deadlines
  close through the same official-closure/deadline rules.
- Update areas are a pure client classifier over stored category
  + official wording; no new source, no country/category mixing.

## 31 Dec 2026 — Cyprus / Latvia / Slovenia dedicated Work routes

Talha request, Denmark pattern: dedicated card/Guide/fee route
for every trade, check-if-you-qualify, country-scope, salary
never an applying fee.

- Cyprus: Republic of Cyprus only (north not covered), not
  Schengen (named only to negate it; scoped exception in
  process-steps allowedSet for Cyprus Work). Minimum wage
  €979/month on hiring, €1,088/month after 6 months. General
  permit employer-led labour-market test, fees €120/€130/€70
  exact from the official GEN page. BFU highly-paid
  €2,500/month, contract 2+ years, no labour test; €2,000
  renewal grace ended 31 Dec 2026. EU Blue Card only ICT /
  pharmaceutical research / maritime (not captains/crew),
  other sectors quota zero, floor €43,632/year decree-set not
  permanently fixed, contract 6+ months, decision 90 days.
  Official links checked 31 Dec 2026:
  https://www.gov.cy/mip-md/en/documents/remunerated-employment-single-permit-gen/
  https://www.gov.cy/mip-md/en/documents/eu-blue-card/
- Latvia: minimum wage €780/month, not the permit floor.
  Ordinary permit up to 1 year, NVA vacancy test, sector
  average/agreement minimum, at least €1,815/month where the
  sector average exceeds the national average. Blue Card
  2 years, €2,723/month (1.5x), shortage €2,178/month (1.2x),
  from 1 Apr 2026 resetting every 1 Apr, no NVA opinion, no
  invented 2027 figure. Fees €160/€280/€560, Blue Card
  €160/€280 exact. Pakistan filing-mission position was NOT
  official-confirmed in this check, so the route only warns
  to confirm the competent Latvian mission officially before
  paying/travelling — no embassy claim is asserted.
  Official links checked 31 Dec 2026:
  https://www.pmlp.gov.lv/en/employment-foreigners
  https://www.pmlp.gov.lv/en/necessary-subsistence-0
  https://www.lm.gov.lv/en/minimum-monthly-wage
- Slovenia: minimum wage €1,481.88/month in 2026, no invented
  2027 figure. Single permit first up to 2 years, renewal up
  to 3 years, ESS consent mandatory, labour test normally.
  Shortage-exemption decree ran to 31 Dec 2026; not shown
  current for 2027 until renewal officially confirmed. Blue
  Card at the average gross salary itself, about €2,536/month
  dated 2025 average, contract 6+ months, ESS check applies.
  Fees €70, embassy €102, card €15.47 exact. Employer with a
  named job/contract first; no-contract permit = scam warning.
  Official links checked 31 Dec 2026:
  https://infotujci.si/en/vsebina/drzavljani-izven-eu/temporary-residence-permit/based-on-employment/enotno-dovoljenje-za-prebivanje-in-delo-drzavljanov-tretjih-drzav/
  https://home-affairs.ec.europa.eu/policies/migration-and-asylum/eu-immigration-portal/eu-blue-card/eu-blue-card-slovenia_en

## 31 Dec 2026 (21:08 PKT shift) — nearest deadlines re-verified, no date change
- Research rotation re-verified the eight nearest deadlines on official
  sources; no date changed. Catalogue lastChecked + watchlist
  verifiedAt (server + local mirror) set to 31 Dec 2026 for: KAUST
  Round 2 3 Jan 2027 tentative/no closing time, Round 3 opens 4 Jan,
  deadline 21 Mar 2027 tentative
  (https://admissions.kaust.edu.sa/how-to-apply/admission-timelines);
  Flood Risk Management Partner Countries (Pakistan included) 3 Jan
  2027 23:59 CET, Programme 7 Feb 2027, English result upload by
  1 Feb 2027 if submitted by 3 Jan (https://www.floodriskmaster.org/apply);
  GroundwatCh Partner 3 Jan 2027 23:59 Dutch time, Programme 7 Feb
  2027, English upload exception to 1 Feb 2027 added to card + feed
  (https://www.groundwatermaster.eu/scholarships); CYBERSURE 4 Jan
  2027 23:59 GMT+1, English results by 18 Jan 2027
  (https://www.cybersure-master.eu/admission); GLOBE Stage 1 4 Jan
  2027, no closing time/timezone officially — card/feed now say
  submit by 3 Jan, Stage 2 Jan-Feb 2027; ILSPSD scholarship 4 Jan
  2027 23:59 CET, self-funded 31 Mar 2027 23:59 CEST; CSC via HEC
  Tuesday 5 Jan 2027 16:00 PKT, 61 seats (25/21/15), SUBMITTED only,
  both portals; Eiffel 6 Jan 2027 inclusive institution-only, student
  cannot apply direct, internal deadlines earlier/often passed.
- One summary Updates-feed entry added (server watchlist + local
  mirror): "Nearest deadlines re-verified 31 Dec 2026 — no date
  change…" linking the official Erasmus Mundus catalogue
  https://www.eacea.ec.europa.eu/scholarships/erasmus-mundus-catalogue_en
  (already cited as the official catalogue in catalogue.ts), date-
  neutral wording, openUntil 2027-01-06, verifiedAt 2026-12-31.

## 1 Jan 2027 (01:13 PKT) — deadline timezone bug fix
- Bug: local-calendar-date logic marked PlantHealth CLOSED and EMLE
  non-European closed as soon as the viewer's local date became
  1 January, although the official European-time cutoffs had not
  yet passed in absolute time. PlantHealth official pages conflict:
  00:00 CET 31 Dec 2026 on one page vs submit before 00:00 CET
  1 Jan 2027 (= 04:00 PKT 1 Jan) on the consortium calendar
  (https://www.planthealth.upv.es/web/apply/calendar-deadlines/).
  EMLE official wording conflicts: 23:59 CEST (UTC+2, = 02:59 PKT
  1 Jan) vs 23:59 CET (UTC+1, = 03:59 PKT 1 Jan) for
  non-Europeans; Europeans to 15 Jan 2027, 23:59
  (https://emle.org/application-2/).
- Fix: explicit exclusive cutoff instants (deadlineCutoffAt /
  nextRoundCutoffAt / laterDeadlineCutoffAt + earliest-stated
  variants) on every near-January listing whose card already
  stated an exact official time/zone (PlantHealth, EMLE incl.
  European later date, Mundus Journalism 13:00 CET, Flood Risk /
  GroundwatCh 23:59 CET rounds, CYBERSURE 23:59 GMT+1, ILSPSD
  23:59 CET, IMSISS/GLOCAL/CLMCE 13:00 UK time, Europubhealth+
  13:00 CET, GEM 23:59 CET, FIPDes before 14:00 CET, EPOG-JM
  13:00 Paris time, CSC via HEC 16:00 PKT, Gates Cambridge
  23:59 UK time, Stipendium Hungaricum HEC 16:00 PKT / Tempus
  14:00 CET). No new fee/deadline invented; date-only listings
  (KAUST, GLOBE, Euroculture, GLODEP, MEXT, Eiffel) keep the
  plain-date rule. Status, Closing Soon (with final-24h
  hours/minutes countdown + 30s tick), deadline/fee box, chips,
  saved alerts and the Updates feed (server + static mirror,
  openUntilAt) compare the current instant with the latest
  stated cutoff; conflicting-times warning + submit-before-the-
  earliest guidance kept, with a phase note between the earliest
  and latest stated cutoffs. Guidance only, official links.

## 1 Jan 2027 post-cutoff shift — PlantHealth CLOSED everywhere
- Bug: after the 1 Jan 2027 00:00 CET / 04:00 PKT latest stated
  cutoff, PlantHealth correctly left Closing Soon and EMLE showed
  European-only, but the stored Updates row still said status
  "current" with no CLOSED in the title until the next refresh;
  worse, the client mapped auto-closed rows (changeNote "deadline
  has passed… auto-closed") to "archived" because it only accepted
  "official page itself says" as closure proof.
- Fix (general rule): any listing whose exact official cutoff has
  passed auto-shows CLOSED on every surface at read time, not only
  after a refresh — server getDashboard + inbox derive status/title
  ("— CLOSED (call closed <date/time CET> / <PKT> — do not apply or
  pay)") and snippet banner from the watchlist openUntilAt/openUntil;
  client Updates effective status + title derive from the matched
  catalogue listing (isFullyExpired); static local-api mirror does
  the same; catalogue displayTitle closed suffix now names the
  cutoff instant in CET/CEST + PKT. Stored rows/history are never
  rewritten or deleted by derivation. EMLE unchanged: watchlist
  cutoff is the European 15 Jan 2027 date, so it stays open with
  non-European closed. Freshness copy updated to the CLOSED facts.
  Official source unchanged:
  https://www.planthealth.upv.es/web/apply/calendar-deadlines/

## 1 Jan 2027 shift — nearest January deadlines re-verified
- KAUST (https://admissions.kaust.edu.sa/how-to-apply/admission-timelines):
  Round 2 deadline 3 Jan 2027, no closing hour stated, dates tentative
  (may change with application volume) — submit at least one day
  before; Round 3 opens 4 Jan 2027, deadline 21 Mar 2027, decisions
  by 12 May 2027. Last checked 1 Jan 2027.
- Flood Risk Management (https://www.floodriskmaster.org/apply) and
  GroundwatCh (https://www.groundwatermaster.eu/scholarships):
  Partner Countries (non-European, e.g. Pakistan) scholarship
  deadline 3 Jan 2027, 23:59 CET (= 4 Jan 2027, 03:59 PKT);
  Programme Countries 7 Feb 2027, 23:59 CET — 7 Feb is NOT for
  Partner Countries. FloodRISK English result may be uploaded by
  1 Feb 2027 if application submitted by 3 Jan. After the scholarship
  deadline applications are academic-admission only. Checked 1 Jan 2027.
- GLOBE (https://globe-master.eu/apply/): application period to
  4 Jan 2027, no closing time in official wording — confirm on the
  official page, do not wait for the last day. Checked 1 Jan 2027.
- CYBERSURE (https://www.cybersure-master.eu/admission): deadline
  4 Jan 2027, 23:59 GMT+1 (= 5 Jan 2027, 03:59 PKT); only English
  results + recommendation letters may arrive by 18 Jan 2027, all
  other documents by 4 Jan; non-EU/EEA Bachelor's completed with
  certificate/transcripts uploaded by 4 Jan. Checked 1 Jan 2027.
- ILSPSD (https://master-international-law-erasmusmundus.eu/):
  scholarship deadline 4 Jan 2027, 23:59 CET (= 5 Jan 2027, 03:59
  PKT); self-funded separately to 31 Mar 2027, 23:59 CEST, no
  scholarship then. Checked 1 Jan 2027.
- Guidance only; official links on every card; no guarantee.

## Eligibility questions by country/nationality (1 Jan 2027)

Owner complaint: eligibility questions were the same for every
field/country. Fix: questions now follow destination country +
category + field + home country, each labelled MUST (LAZMI) or
OPTIONAL (not having it does not make you ineligible), with each
country's own test/language/document types. Verified 1 Jan 2027:

- India documents -> Germany study: APS certificate generally
  required for the German student visa (documents issued in India
  decide, not nationality; Pakistan documents do not need APS;
  some Master fields also dMAT). Official: https://aps-india.de/faqs/
- Germany blocked account: EUR 11,904/year (EUR 992/month) for
  degree study 2026, 2027 notice same amount; re-verify on the
  German mission page before transfer.
- Canada study funds: living costs CAD 23,448/year (1 person,
  outside Quebec, applications from 1 Sep 2026) plus tuition and
  travel are MUST; GIC is OPTIONAL (one accepted proof; Student
  Direct Stream ended 8 Nov 2024). Exact rule: official IRCC page.
- UK Skilled Worker: salary usually at least GBP 41,700/year or
  the job going rate (lower floors for some groups), English CEFR
  B2 for new applicants since 8 Jan 2026. Exact threshold: GOV.UK.
- Schengen visit/business: travel medical insurance at least
  EUR 30,000 cover (existing catalogue rule).
- Anything not verified above stays "check official" in the UI;
  no invented test/document/requirement.
