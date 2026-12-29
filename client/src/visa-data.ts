export const COUNTRIES =
  "Afghanistan|Albania|Algeria|Andorra|Angola|Antigua and Barbuda|Argentina|Armenia|Australia|Austria|Azerbaijan|Bahamas|Bahrain|Bangladesh|Barbados|Belarus|Belgium|Belize|Benin|Bhutan|Bolivia|Bosnia and Herzegovina|Botswana|Brazil|Brunei|Bulgaria|Burkina Faso|Burundi|Cabo Verde|Cambodia|Cameroon|Canada|Central African Republic|Chad|Chile|China|Colombia|Comoros|Congo|Costa Rica|Croatia|Cuba|Cyprus|Côte d'Ivoire|Czechia|Denmark|Djibouti|Dominica|Dominican Republic|Ecuador|Egypt|El Salvador|Equatorial Guinea|Eritrea|Estonia|Eswatini|Ethiopia|Fiji|Finland|France|Gabon|Gambia|Georgia|Germany|Ghana|Greece|Grenada|Guatemala|Guinea|Guinea-Bissau|Guyana|Haiti|Honduras|Hong Kong|Hungary|Iceland|India|Indonesia|Iran|Iraq|Ireland|Israel|Italy|Jamaica|Japan|Jordan|Kazakhstan|Kenya|Kiribati|Kosovo|Kuwait|Kyrgyzstan|Laos|Latvia|Lebanon|Lesotho|Liberia|Libya|Liechtenstein|Lithuania|Luxembourg|Madagascar|Malawi|Malaysia|Maldives|Mali|Malta|Marshall Islands|Mauritania|Mauritius|Mexico|Micronesia|Moldova|Monaco|Mongolia|Montenegro|Morocco|Mozambique|Myanmar|Namibia|Nauru|Nepal|Netherlands|New Zealand|Nicaragua|Niger|Nigeria|North Korea|North Macedonia|Norway|Oman|Pakistan|Palau|Palestine|Panama|Papua New Guinea|Paraguay|Peru|Philippines|Poland|Portugal|Qatar|Romania|Russia|Rwanda|Saint Kitts and Nevis|Saint Lucia|Saint Vincent and the Grenadines|Samoa|San Marino|Sao Tome and Principe|Saudi Arabia|Senegal|Serbia|Seychelles|Sierra Leone|Singapore|Slovakia|Slovenia|Solomon Islands|Somalia|South Africa|South Korea|South Sudan|Spain|Sri Lanka|Sudan|Suriname|Sweden|Switzerland|Syria|Taiwan|Tajikistan|Tanzania|Thailand|Timor-Leste|Togo|Tonga|Trinidad and Tobago|Tunisia|Turkey (Türkiye)|Turkmenistan|Tuvalu|Uganda|Ukraine|United Arab Emirates|United Kingdom|United States|Uruguay|Uzbekistan|Vanuatu|Vatican City|Venezuela|Vietnam|Yemen|Zambia|Zimbabwe".split(
    "|",
  );

export type Purpose = "study" | "job" | "tourism" | "business" | "family" | "medical" | "transit" | "migration" | "other";

export const PURPOSES: { id: Purpose; en: string; ur: string; hintEn: string; hintUr: string }[] = [
  { id: "study", en: "Study", ur: "Study / Taleem", hintEn: "University, college, language or training", hintUr: "University, college ya course" },
  { id: "job", en: "Job / Work", ur: "Job / Kaam", hintEn: "Work permit, job seeker, skilled work", hintUr: "Work permit ya skilled job" },
  { id: "tourism", en: "Tourism / Visit", ur: "Tourism / Visit", hintEn: "Holiday, sightseeing, short visit", hintUr: "Ghoomna phirna, short visit" },
  { id: "business", en: "Business", ur: "Business", hintEn: "Meetings, conference, trade, investment", hintUr: "Meeting, conference, trade" },
  { id: "family", en: "Family", ur: "Family", hintEn: "Visit or join spouse / family", hintUr: "Family se milna ya join karna" },
  { id: "medical", en: "Medical", ur: "Medical / Ilaaj", hintEn: "Treatment or medical companion", hintUr: "Ilaaj ke liye jana" },
  { id: "migration", en: "Migration / Settle", ur: "Migration / Settle", hintEn: "Long-term residence, PR pathways", hintUr: "Lambay arsay ke liye settle hona" },
  { id: "transit", en: "Transit", ur: "Transit / Guzarna", hintEn: "Pass through another country", hintUr: "Doosray mulk se guzarna" },
  { id: "other", en: "Other purpose", ur: "Koi aur purpose", hintEn: "Religious, event, anything else", hintUr: "Event ya koi aur wajah" },
];

export interface GuideLink { label: string; url: string }
export interface Guide {
  destination: string;
  /** Date this guide was last checked against its official source.
   *  US/Canada/Singapore fee notes re-checked 17 Dec 2026; the rest
   *  16 Dec 2026 until re-verified — never a fresher date than truth. */
  lastChecked: string;
  schengen?: boolean;
  authority: string;
  formName: string;
  whereApply: string;
  feeNote: string;
  timeNote: string;
  special: string[];
  links: GuideLink[];
}

const EU_LINK: GuideLink = {
  label: "European Commission — Applying for a Schengen visa (official)",
  url: "https://home-affairs.ec.europa.eu/policies/schengen/visa-policy/applying-schengen-visa_en?prefLang=de",
};
const SCHENGEN_FEE = "Short-stay (Schengen) fee is normally €90 for adults and €45 for children aged 6–12. Long-stay national visa fees differ. Always verify the exact fee on the official site / consulate before you pay.";
const SCHENGEN_TIME = "Short-stay decisions normally take about 15 calendar days after a complete application, and can take longer if more checks are needed. Apply between 6 months and 15 days before travel. Appointment waiting time is extra — book early.";

export const GUIDES: Guide[] = [
  {
    destination: "China", lastChecked: "27 Dec 2026", authority: "Chinese Ministry of Foreign Affairs consular portal / Chinese embassy or consulate for your country of residence",
    formName: "China Online Visa Application (official portal) — L visit, M business, Q1/Q2 family reunion, S1/S2 dependant, X1/X2 study, Z work, G transit",
    whereApply: "Apply yourself on the official China Online Visa Application portal: register with your own email, choose the Chinese embassy/consulate for the country where you live, fill the form and upload documents for online review. After online approval, submit your passport and originals where the portal tells you, then collect the visa and pay only the official fee there.",
    feeNote: "China visa fee depends on your nationality, entries and processing speed and is shown by the official portal / Chinese embassy or consulate for your country of residence — verify there before paying. Pay only the official fee; never pay an agent for a guaranteed China visa.",
    timeNote: "Processing time is set by the Chinese embassy/consulate handling your case — check it on the official portal and apply early. Q1/S1 holders apply for a residence permit within 30 days of entering China.",
    special: [
      "Family: Chinese citizen / Chinese permanent resident family member = Q1 (reunion, over 180 days) or Q2 (visit, up to 180 days). Foreigner working/studying in China = S1 (spouse/parents/children under 18/parents-in-law, over 180 days) or S2 (family visit, up to 180 days). Invitation letter + relationship proof + inviter status proof are required.",
      "Visit (L): round-trip ticket booking, hotel reservation and travel plan, or an invitation letter from an entity/individual in China. Business (M): commercial documents / invitation from the inviting entity in China. Study (X1 over 180 days / X2 up to 180 days): admission letter, plus JW201/JW202 form for X1. Work (Z): work-permit notification letter. Transit (G): confirmed onward ticket.",
      "Basic documents: passport valid 6+ months with blank visa pages, completed online form, recent white-background photo, and proof of legal stay if applying outside your passport country. Nobody can guarantee a China visa.",
    ],
    links: [
      { label: "China Online Visa Application — consular.mfa.gov.cn (official, apply yourself)", url: "https://consular.mfa.gov.cn/VISA/" },
      { label: "Instructions for Applying for a Visa to China, Q1/Q2/S1/S2 — Chinese Embassy (official, dated 7 Dec 2026)", url: "https://se.china-embassy.gov.cn/eng/lsfw_0/swe123/202303/t20230314_11041349.htm" },
    ],
  },
  {
    destination: "Portugal", lastChecked: "16 Dec 2026", schengen: true, authority: "Portuguese consulate / visa centre, then AIMA for residence",
    formName: "National visa application form (long stay) or Schengen form (short stay)",
    whereApply: "Apply at the Portuguese consulate or its authorised visa centre responsible for your country of legal residence. For a residence visa, after arrival you apply to AIMA for your residence permit.",
    feeNote: "Verify the current national / Schengen visa fee on the official Portugal visa portal or your consulate before paying. Fees are not refunded if refused.",
    timeNote: "Short stay: see Schengen timing below. Residence visas are valid for 4 months with two entries — use that window to apply to AIMA. Consulate decision times vary; check your consulate's official page.",
    special: [
      "Short visit (up to 90 days in any 180 days) = Schengen visa. Study / work / settle longer = national (residence or temporary-stay) visa first, then AIMA residence permit.",
      "National visa files usually need: signed form, photos, passport valid 3+ months after return, travel insurance, criminal-record certificate (apostille/legalised where required), proof of funds, plus purpose documents (admission letter, work contract, family proof).",
      "Check which provider your consulate currently uses (it changes by country) only from the consulate's own official page — never pay a random person for an appointment.",
    ],
    links: [
      { label: "Portugal visas — general information (official)", url: "https://vistos.mne.gov.pt/en/national-visas/general-information" },
      { label: "Portugal national visa — necessary documentation (official)", url: "https://vistos.mne.gov.pt/en/national-visas/necessary-documentation" },
      { label: "Portugal short-stay Schengen — required documentation (official)", url: "https://vistos.mne.gov.pt/en/short-stay-visas-schengen/required-documentation/short-stay-visa" },
      EU_LINK,
    ],
  },
  {
    destination: "Germany", lastChecked: "29 Dec 2026", schengen: true, authority: "German embassy / consulate (mission) for your area of residence",
    formName: "VIDEX / Consular Services Portal online application (long-stay routes)",
    whereApply: "Apply through the German mission responsible for where you normally live, often via its authorised visa centre. Many long-stay visas (work, study, family) start online on the Consular Services Portal; you still attend in person for biometrics and originals.",
    feeNote: "Germany's Foreign Office states the Schengen fee is normally €90 and the national (long-stay) visa fee normally €75. Verify on the official page before paying.",
    timeNote: SCHENGEN_TIME + " Long-stay national visas take longer and depend on the route and local authorities.",
    special: [
      "Up to 90 days = Schengen visa. Longer study/work/family = national visa.",
      "Work routes usually need a real job offer / recognised qualification; study routes need admission + proof of funds (often a blocked account) + health insurance.",
      "EU Blue Card salary thresholds from 1 Jan 2027: €53,100/year gross standard; €48,108.60/year reduced for shortage occupations, recent graduates whose degree is within 3 years, and qualifying IT specialists — the reduced rate needs Federal Employment Agency approval. The 2026 figures were €50,700 / €45,934.20 (checked 29 Dec 2026).",
      "Anyone guaranteeing a German visa or selling appointments for cash is a scam — fees are paid only officially.",
    ],
    links: [
      { label: "Visas for Germany — Federal Foreign Office (official)", url: "https://www.auswaertiges-amt.de/en/visa-service/215870-215870" },
      { label: "EU Blue Card — Make it in Germany, Federal Government (official)", url: "https://www.make-it-in-germany.com/en/visa-recognition/visa-types/eu-blue-card" },
      EU_LINK,
    ],
  },
  {
    destination: "United Kingdom", lastChecked: "29 Dec 2026", authority: "UK Visas and Immigration (UKVI) on GOV.UK",
    formName: "Online application on GOV.UK for your exact route",
    whereApply: "Check if you need a visa and which route fits on GOV.UK, apply and pay online yourself, then give biometrics at a visa application centre (or ID-check app if offered).",
    feeNote: "Fees depend on the route and length; longer visas may also require the Immigration Health Surcharge. See the exact amount inside your GOV.UK application before paying — verify there, not from any agent.",
    timeNote: "GOV.UK says decisions usually take between 3 and 12 weeks depending on the visa; settlement can take up to 6 months. Earliest application is usually 3 months before travel (visit/work) or 6 months before a course (Student).",
    special: [
      "Study needs a licensed sponsor and CAS; work usually needs a licensed sponsor job offer; visit visas do not allow work and cannot be switched into work inside the UK.",
      "Graduate visa (only if you are in the UK on a Student visa and completed an eligible course; apply before it expires): length is decided by application date — 2 years if you apply on or before 31 Dec 2026; 18 months if you apply on or after 1 Jan 2027 after a bachelor's, master's or other eligible non-doctoral course; 3 years after a PhD or other doctorate. Fee £937 plus Immigration Health Surcharge £2,070 (2 years) / £1,552.50 (18 months) / £3,105 (3 years). The Budget announcement about 2 years for high-compliance universities is not in the Immigration Rules yet — do not plan on it (checked 29 Dec 2026).",
      "Upload documents yourself where offered — it is normally free; paid scanning at a centre is optional.",
      "Never pay anyone who promises a UK visa, a sponsor licence job, or a 'guaranteed' CAS.",
    ],
    links: [
      { label: "How to apply for a visa to come to the UK — GOV.UK (official)", url: "https://www.gov.uk/apply-to-come-to-the-uk/print" },
      { label: "Graduate visa — GOV.UK (official)", url: "https://www.gov.uk/graduate-visa" },
    ],
  },
  {
    destination: "United States", lastChecked: "17 Dec 2026", authority: "U.S. Department of State / U.S. embassy or consulate",
    formName: "DS-160 Online Nonimmigrant Visa Application (temporary routes)",
    whereApply: "Complete the DS-160 online yourself, print the barcode confirmation page, pay the visa fee through the official channel for your country, then schedule and attend your interview at the U.S. embassy/consulate.",
    feeNote: "Visitor B1/B2 application fee is US$185 per person, non-refundable (official State Department pages checked 17 Dec 2026). Pay only through the official system for your country and verify before paying.",
    timeNote: "Interview waiting times vary greatly by embassy and category. Apply early and check your embassy's official page — no agent can legally 'speed up' your interview for cash.",
    special: [
      "You must electronically sign and submit your own DS-160, even if someone helped you type.",
      "Students need their school documents (I-20/SEVIS); workers need their petition/approval documents; visitors must show strong ties and a clear, honest trip purpose.",
      "Answer every question truthfully — a false answer can cause refusal and long bans.",
    ],
    links: [{ label: "DS-160 Online Nonimmigrant Visa Application — travel.state.gov (official)", url: "https://travel.state.gov/content/travel/en/us-visas/visa-information-resources/forms/ds-160-online-nonimmigrant-visa-application.html" }],
  },
  {
    destination: "Canada", lastChecked: "17 Dec 2026", authority: "IRCC (Immigration, Refugees and Citizenship Canada)",
    formName: "Online application in the IRCC secure account / IRCC Portal",
    whereApply: "Most visitor, study and work applications from outside Canada must be submitted online through IRCC. After submitting, you usually give biometrics at a Visa Application Centre (VAC).",
    feeNote: "Visitor visa processing fee CAD 100 per person (family of 5+ maximum CAD 500); biometrics CAD 85 per person (family maximum CAD 170 where eligible) — official canada.ca, checked 17 Dec 2026. Paid online inside your IRCC application.",
    timeNote: "Processing times vary by country and application type and change often. Check IRCC's official processing-times tool for your country before booking travel.",
    special: [
      "Study usually needs a letter of acceptance from a designated learning institution and, for most applicants, a provincial/territorial attestation letter, plus proof of funds.",
      "Work usually needs a job offer with LMIA or an LMIA-exempt category. A visitor visa does not allow work.",
      "Only use canada.ca / IRCC accounts you created yourself. Never share your GCKey password or one-time codes.",
    ],
    links: [
      { label: "IRCC application forms and guides — canada.ca (official)", url: "https://www.canada.ca/en/immigration-refugees-citizenship/services/application/application-forms-guides.html" },
      { label: "Apply using the IRCC Portal — canada.ca (official)", url: "https://www.canada.ca/en/immigration-refugees-citizenship/services/visit-canada/portal-application-process.html" },
    ],
  },
  {
    destination: "Australia", lastChecked: "16 Dec 2026", authority: "Department of Home Affairs (ImmiAccount)",
    formName: "Online application in ImmiAccount for your visa subclass",
    whereApply: "Create your own ImmiAccount, choose the correct visa subclass, complete the form, attach documents, pay online, then complete biometrics/health checks if asked.",
    feeNote: "Example from the official Visitor visa (600) page: from AUD 250 when applying outside Australia. Every subclass differs — verify the current charge on the official visa page / pricing estimator before paying.",
    timeNote: "Processing times differ by subclass and stream and are published by Home Affairs. Check the official processing-time guide for your visa before making travel plans.",
    special: [
      "Visitor (600) does not allow work. Student (500) needs enrolment confirmation, genuine-student evidence, funds, English and health cover. Skilled routes usually need skills assessment, English test and an invitation or sponsor.",
      "Attach clear colour scans; answer health/character questions honestly.",
      "Only immi.homeaffairs.gov.au / online.immi.gov.au are the official channels — look-alike sites charge extra for the same form.",
    ],
    links: [{ label: "Visitor visa (subclass 600) — Home Affairs (official)", url: "https://immi.homeaffairs.gov.au/visas/getting-a-visa/visa-listing/visitor-600" }],
  },
  {
    destination: "United Arab Emirates", lastChecked: "16 Dec 2026", authority: "ICP (federal) / GDRFA Dubai; airlines, hotels, licensed agents for tourist visas",
    formName: "Entry permit / visit visa application via ICP or GDRFA channels",
    whereApply: "UAE embassies do not issue tourist visas. Tourist visas are arranged via ICP/GDRFA online channels or through a UAE airline, hotel or licensed travel agent. Work/residence starts with an employer/sponsor entry permit.",
    feeNote: "Government fees depend on visa type and duration; an agent's service fee is separate. Ask for the government fee receipt and verify amounts on u.ae / ICP / GDRFA before paying anyone.",
    timeNote: "Many visit visas are decided quickly, but timing is never guaranteed. Passport must be valid at least 6 months from entry.",
    special: [
      "Working on a visit/tourist visa is illegal in the UAE — work only after a proper work permit/residence process.",
      "Check visa-on-arrival eligibility for your nationality on the official UAE portal before paying for any visa.",
      "Verify any travel agent is genuine before sending passport copies or money.",
    ],
    links: [
      { label: "Tourist visa — UAE Government portal u.ae (official)", url: "https://u.ae/en/information-and-services/visa-and-emirates-id/Types-of-visas/tourist-visa" },
      { label: "Where to apply for entry permits or visas — u.ae (official)", url: "https://u.ae/en/information-and-services/visa-and-emirates-id/Apply-and-track-visa/where-to-apply-for-entry-permits-or-visas" },
    ],
  },
  {
    destination: "Saudi Arabia", lastChecked: "16 Dec 2026", authority: "Ministry of Tourism eVisa portal / Ministry of Foreign Affairs (KSA Visa)",
    formName: "Saudi eVisa online application (eligible nationalities) or embassy/visa-centre application",
    whereApply: "Eligible nationalities apply for the tourist eVisa on the official portal. If your nationality is not eligible, use the official KSA Visa / embassy route for visit, family, business or work visas — work visas start with a Saudi employer.",
    feeNote: "The exact total (visa + insurance + service fees) is shown on the official portal before payment. Pay only there — look-alike sites overcharge for the same eVisa.",
    timeNote: "The tourist eVisa is valid for one year, multiple entry, up to 90 days stay. It covers tourism, events, family visits and Umrah (excluding Hajj) — not work or study.",
    special: [
      "Passport should have at least 6 months validity from entry; carry a copy of your eVisa on first arrival.",
      "Hajj, work and study need their own official routes — a tourist eVisa never covers them.",
      "Payment never guarantees approval or entry; the final decision is Saudi authorities'.",
    ],
    links: [{ label: "Saudi eVisa portal (official)", url: "https://visa.visitsaudi.com/" }],
  },
  {
    destination: "Turkey (Türkiye)", lastChecked: "16 Dec 2026", authority: "Ministry of Foreign Affairs — e-Visa system / Turkish missions",
    formName: "e-Visa online application (tourism/commerce) or sticker visa via a Turkish mission",
    whereApply: "Check eligibility and apply for an e-Visa only on the official portal. Work and study require a visa from a Turkish embassy/consulate — an e-Visa does not cover them.",
    feeNote: "The e-Visa fee depends on nationality and is shown on the official portal before payment. Other websites resell the same e-Visa at a mark-up.",
    timeNote: "Apply well before you fly and carry your supporting documents — airlines and border officers check conditions the website does not.",
    special: [
      "Some nationalities are visa-exempt, some get a standard e-Visa, some need a supporting visa or residence permit from another country named on the official portal, and others must apply at a mission — check your exact nationality on the official portal.",
      "Enter passport details exactly as printed — the e-Visa is linked to that passport.",
    ],
    links: [{ label: "Türkiye e-Visa portal (official)", url: "https://evisa.gov.tr/en/" }],
  },
  {
    destination: "Italy", lastChecked: "16 Dec 2026", schengen: true, authority: "Italian embassy / consulate competent for your residence",
    formName: "Schengen or national visa application form (online e-application where offered)",
    whereApply: "Use the official 'Visa for Italy' database to check if you need a visa and which documents your route needs, then apply at the Italian consulate for your place of residence (or its authorised centre) by appointment.",
    feeNote: SCHENGEN_FEE,
    timeNote: "Italy states Schengen visas take 15 days, extendable to 45 in cases provided by law; national visas generally up to 90 days (shorter for some work/family routes). " + SCHENGEN_TIME,
    special: [
      "Appointments through official channels are personal and free to book — anyone selling appointments or guaranteeing a visa is a fraudster.",
      "Long-stay national visa holders must apply for a residence permit (permesso di soggiorno) after arrival.",
    ],
    links: [
      { label: "Entry into Italy / visas — Ministry of Foreign Affairs (official)", url: "https://www.esteri.it/en/ministero/sportello_info/domandefrequenti/sezione_visti_entrare_in_italia/" },
      EU_LINK,
    ],
  },
  {
    destination: "Spain", lastChecked: "16 Dec 2026", schengen: true, authority: "Spanish consulate for your district / authorised visa centre",
    formName: "Schengen form (short stay) or national visa form + route forms (long stay)",
    whereApply: "Apply in person by appointment at the Spanish consulate competent for where you live, or its authorised visa application centre, when Spain is your only or main destination.",
    feeNote: SCHENGEN_FEE + " Long-stay routes have their own consular/residence fees — verify with your consulate.",
    timeNote: SCHENGEN_TIME + " Long-stay residence routes can take around 3 months by law; your consulate confirms.",
    special: [
      "Fingerprints and photo are captured during the procedure; keep your submission receipt code to track the file.",
      "Study, work and non-working residence each have specific document lists (admission, contract/authorisation, funds, health cover, criminal-record certificate).",
    ],
    links: [
      { label: "Schengen visas — Spain consular services (official)", url: "https://www.exteriores.gob.es:443/Embajadas/riad/en/ServiciosConsulares/Paginas/Consular/Visados-Schengen.aspx" },
      EU_LINK,
    ],
  },
  {
    destination: "France", lastChecked: "16 Dec 2026", schengen: true, authority: "France-Visas (official portal) + French consulate / authorised centre",
    formName: "France-Visas online application (CERFA form printed for appointment)",
    whereApply: "Follow the 5 France-Visas steps: check your situation, complete the online application, book your appointment, file your complete file in person, then track and collect your passport.",
    feeNote: SCHENGEN_FEE,
    timeNote: SCHENGEN_TIME + " Long-stay visas take longer; France-Visas shows the timing for your country.",
    special: [
      "France-Visas warns applicants about fraudulent sites claiming to help obtain French visas — use only france-visas.gouv.fr and the centre it names for your country.",
      "Print your receipt and final CERFA form for the appointment; incomplete files are not processed.",
    ],
    links: [
      { label: "France-Visas (official)", url: "https://france-visas.gouv.fr/en" },
      EU_LINK,
    ],
  },
  {
    destination: "Netherlands", lastChecked: "29 Dec 2026", schengen: true, authority: "Dutch embassy/consulate or VFS Global / TLScontact centre",
    formName: "Online Schengen application form (printed and signed) / MVV for long stay",
    whereApply: "Fill the online form, gather your checklist documents, book an appointment at VFS Global/TLScontact or the Dutch embassy in your country of residence, submit passport + documents + fingerprints, and pay the fee there.",
    feeNote: "NetherlandsWorldwide states the Schengen fee is normally €90, plus any VFS/TLS service fee. Verify before paying.",
    timeNote: "NetherlandsWorldwide states average Schengen processing of about 18–21 calendar days, up to 45 in some situations. Apply up to 6 months ahead, at least 15 days before travel.",
    special: [
      "Do not make appointments through intermediaries — the Dutch government warns this is a scam pattern.",
      "Long-stay study/work/family usually goes through a sponsor (university/employer/partner) and an MVV entry visa, then a residence permit.",
      "Highly Skilled Migrant / EU Blue Card salary criteria from 1 Jan 2027, gross per month without holiday allowance: Highly Skilled Migrant €6,168 (age 30+), €4,523 (under 30), €3,241 reduced; EU Blue Card €6,168, reduced €4,935. Your application date decides which year's figures apply; the 2026 figures were €5,942 / €4,357 / €3,122 and €5,942 / €4,754. IND application fee €438 from 1 Jan 2027 (2026 fee €423) — verify on ind.nl (checked 29 Dec 2026).",
    ],
    links: [
      { label: "Step-by-step: Schengen visa for the Netherlands (official)", url: "https://www.netherlandsworldwide.nl/visa-the-netherlands/step-by-step-schengen-visa" },
      { label: "Required amounts: income requirements — IND (official)", url: "https://ind.nl/en/required-amounts-income-requirements" },
      EU_LINK,
    ],
  },
  {
    destination: "Thailand", lastChecked: "16 Dec 2026", authority: "Royal Thai Embassy/Consulate via Thailand e-Visa (Ministry of Foreign Affairs)",
    formName: "Thailand e-Visa online application (Tourist Visa)",
    whereApply: "Create an account on the official Thailand e-Visa site, fill the form, upload documents, pay the fee, and wait for the e-Visa confirmation by email. You must be outside Thailand when you apply.",
    feeNote: "Visa fees are non-refundable and shown on the official e-Visa/embassy page for your country before payment — verify there. Check whether your passport needs a visa before travel; do not rely on visa-on-arrival claims.",
    timeNote: "Processing time is shown by the embassy handling your application; apply well before travel and do not book non-refundable travel before approval.",
    special: [
      "Tourist documents (official): passport biodata page, photo taken within last 6 months, document indicating current location, travel booking confirmation, proof of accommodation in Thailand, financial evidence of at least 20,000 THB (e.g. last-3-month bank statements or sponsorship letter).",
      "Check the relevant Thai embassy/consulate website for country-specific documents.",
      "Submission does not guarantee a visa; the embassy may ask for interview or extra documents.",
    ],
    links: [{ label: "Thailand e-Visa — Tourist Visa (official)", url: "https://www.thaievisa.go.th/visa/tourist-visa" }],
  },
  {
    destination: "Singapore", lastChecked: "17 Dec 2026", authority: "Immigration & Checkpoints Authority (ICA)",
    formName: "Entry visa (Form 14A) via local contact, Singapore Overseas Mission, or authorised visa agent",
    whereApply: "Visa-required visitors apply through a local contact in Singapore, or directly at the nearest Singapore Overseas Mission or its authorised visa agent, within 30 days before arrival (official ICA). Submit the SG Arrival Card free within 3 days before arrival — it is not a visa.",
    feeNote: "Non-refundable S$30 processing fee (official ICA, checked 17 Dec 2026). An authorised agent may charge a separate service fee — ask for the breakdown and receipt.",
    timeNote: "Most visa applications take within 3 working days excluding submission day (official ICA). A valid visa does not guarantee entry.",
    special: [
      "Check on ICA whether your travel document needs a Singapore visa before paying anyone.",
      "Only use a local contact, Singapore Overseas Mission, or ICA-authorised visa agent — never a random social-media agent.",
      "SG Arrival Card e-Service is free; sites charging for it are not official.",
    ],
    links: [{ label: "Visiting Singapore — ICA (official)", url: "https://www.ica.gov.sg/about-ica/news-and-publications/public-advisories/visiting-singapore" }],
  },

];

export function guideFor(destination: string): Guide | null {
  return GUIDES.find((g) => g.destination === destination) ?? null;
}

export interface Profile {
  passport: string; funds: string; employment: string; travelHistory: string;
  refusals: string; purposeProof: string; ties: string; language: string;
  documents: string; sponsor: string; duration: string;
}

export const PROFILE_QUESTIONS: {
  key: keyof Profile; en: string; ur: string;
  options: { value: string; en: string; ur: string; points: number }[];
}[] = [
  { key: "passport", en: "How long is your passport valid?", ur: "Aap ke passport ki validity kitni bachi hai?", options: [
    { value: "12plus", en: "More than 12 months", ur: "12 months se zyada", points: 10 },
    { value: "6to12", en: "6–12 months", ur: "6–12 months", points: 7 },
    { value: "under6", en: "Less than 6 months", ur: "6 months se kam", points: 1 },
    { value: "none", en: "No passport yet", ur: "Abhi passport nahi hai", points: 0 },
  ]},
  { key: "purposeProof", en: "Do you have proof of your purpose? (admission letter / job offer / invitation / bookings)", ur: "Purpose ka proof hai? (admission letter / job offer / invitation / bookings)", options: [
    { value: "have", en: "Yes, official proof in hand", ur: "Ji haan, official proof mojood hai", points: 18 },
    { value: "partial", en: "In progress / partial", ur: "Process mein hai / adhoora hai", points: 9 },
    { value: "none", en: "Not yet", ur: "Abhi nahi", points: 0 },
  ]},
  { key: "funds", en: "Can you show genuine funds for fees + living/travel costs?", ur: "Fees + rehne/safar ke kharchay ke liye asli funds dikha sakte hain?", options: [
    { value: "strong", en: "Yes, clear bank history in my/sponsor name", ur: "Ji haan, saaf bank history hai", points: 18 },
    { value: "moderate", en: "Some funds, history is short/mixed", ur: "Kuch funds hain, history choti/mixed hai", points: 10 },
    { value: "weak", en: "Very low / borrowed-looking deposits", ur: "Bohat kam / udhaar jaisi deposits", points: 3 },
    { value: "none", en: "No funds yet", ur: "Abhi funds nahi", points: 0 },
  ]},
  { key: "employment", en: "Your current work / study situation?", ur: "Aap ki mojooda job / study situation kya hai?", options: [
    { value: "employed", en: "Employed (can get job letter + payslips)", ur: "Job hai (job letter + payslips mil sakti hain)", points: 10 },
    { value: "self", en: "Self-employed / business owner", ur: "Apna kaam / business hai", points: 8 },
    { value: "student", en: "Student", ur: "Student hoon", points: 7 },
    { value: "retired", en: "Retired / pension", ur: "Retired / pension", points: 6 },
    { value: "unemployed", en: "Currently unemployed", ur: "Filhal job nahi hai", points: 2 },
  ]},
  { key: "ties", en: "Strong ties to your home country? (family, job, property, studies)", ur: "Apne mulk se mazboot ties hain? (family, job, property, studies)", options: [
    { value: "strong", en: "Strong and documentable", ur: "Mazboot hain, documents se sabit ho sakte hain", points: 12 },
    { value: "some", en: "Some ties", ur: "Kuch ties hain", points: 7 },
    { value: "weak", en: "Weak / hard to prove", ur: "Kamzor / sabit karna mushkil", points: 2 },
  ]},
  { key: "travelHistory", en: "Previous international travel?", ur: "Pehle kabhi bahir ke mulk gaye hain?", options: [
    { value: "strong", en: "Several trips, returned on time", ur: "Kai trips, waqt par wapas aaye", points: 8 },
    { value: "some", en: "One or two trips", ur: "Ek ya do trips", points: 5 },
    { value: "none", en: "Never travelled abroad", ur: "Kabhi bahir nahi gaye", points: 2 },
  ]},
  { key: "refusals", en: "Any previous visa refusal or overstay?", ur: "Pehle kabhi visa refuse ya overstay hua hai?", options: [
    { value: "none", en: "Never", ur: "Kabhi nahi", points: 10 },
    { value: "one", en: "One refusal (honest reason known)", ur: "Ek refusal (wajah maloom hai)", points: 4 },
    { value: "multiple", en: "Multiple refusals / overstay / ban", ur: "Kai refusals / overstay / ban", points: 0 },
  ]},
  { key: "language", en: "Language test (IELTS etc.) if your route needs one?", ur: "Language test (IELTS waghera) agar route ko chahiye?", options: [
    { value: "have", en: "Done, required score achieved", ur: "Ho gaya, required score aa gaya", points: 7 },
    { value: "preparing", en: "Preparing / booked", ur: "Tayyari / booking ho gayi hai", points: 4 },
    { value: "notneeded", en: "My route does not need it", ur: "Mere route ko nahi chahiye", points: 7 },
    { value: "none", en: "Not done yet", ur: "Abhi nahi kiya", points: 1 },
  ]},
  { key: "documents", en: "How ready are your documents?", ur: "Aap ke documents kitne tayyar hain?", options: [
    { value: "most", en: "Most documents ready and consistent", ur: "Zyada tar tayyar aur consistent hain", points: 7 },
    { value: "some", en: "Some ready", ur: "Kuch tayyar hain", points: 4 },
    { value: "few", en: "Very few / not started", ur: "Bohat kam / shuru nahi kiya", points: 1 },
  ]},
];

export function readiness(profile: Profile): { score: number; gaps: { en: string; ur: string }[]; strengths: { en: string; ur: string }[] } {
  let score = 0;
  const gaps: { en: string; ur: string }[] = [];
  const strengths: { en: string; ur: string }[] = [];
  for (const q of PROFILE_QUESTIONS) {
    const opt = q.options.find((o) => o.value === profile[q.key]);
    if (opt) score += opt.points;
  }
  const add = (cond: boolean, gap: { en: string; ur: string }, strength?: { en: string; ur: string }) => {
    if (cond) gaps.push(gap); else if (strength) strengths.push(strength);
  };
  add(profile.passport === "none" || profile.passport === "under6",
    { en: "Passport first: apply/renew so it is valid at least 6–12 months beyond travel, with blank pages. Most routes refuse short-validity passports.", ur: "Pehle passport: renew/apply karein taake travel ke baad bhi 6–12 months valid ho aur blank pages hon." },
    { en: "Passport validity is workable.", ur: "Passport validity theek hai." });
  add(profile.purposeProof !== "have",
    { en: "Get official purpose proof before applying: admission letter (study), signed job offer/contract (work), invitation + host ID (family), or a clear itinerary + refundable bookings (tourism). Applying without it is a top refusal reason.", ur: "Apply se pehle official purpose proof lein: admission letter, job offer/contract, invitation, ya saaf itinerary + refundable bookings. Is ke baghair refusal ka chance bohat barh jata hai." },
    { en: "Official purpose proof is in hand — a major strength.", ur: "Official purpose proof mojood hai — yeh bari taqat hai." });
  add(profile.funds === "weak" || profile.funds === "none" || profile.funds === "moderate",
    { en: "Build genuine, traceable funds: keep money in the bank with a clear source and history (salary/business/sponsor). Sudden large deposits with no source look borrowed and cause refusals. Never use fake statements.", ur: "Asli aur traceable funds banayein: paisa bank mein saaf source aur history ke saath rakhein. Achanak bari deposits refusal ki wajah banti hain. Fake statement kabhi nahi." },
    { en: "Funds look clear and traceable.", ur: "Funds saaf aur traceable lagte hain." });
  add(profile.ties === "weak",
    { en: "Document your home ties: job letter with approved leave, family documents, property/business papers, ongoing studies. Officers must believe you will return / follow the route rules.", ur: "Home ties documents se sabit karein: job letter + approved leave, family documents, property/business papers. Officer ko yaqeen hona chahiye ke aap rules follow karein ge." },
    { en: "Home ties can be documented.", ur: "Home ties documents se sabit ho sakte hain." });
  add(profile.refusals !== "none",
    { en: "Previous refusal: read the refusal letter carefully, fix the exact reason, and always declare it honestly. Hiding a refusal is far worse than the refusal itself.", ur: "Pichla refusal: refusal letter ghaur se parhein, asal wajah theek karein, aur hamesha sach batayein. Chhupana refusal se zyada bura hai." },
    { en: "Clean visa history.", ur: "Visa history saaf hai." });
  add(profile.language === "none" || profile.language === "preparing",
    { en: "Finish the required language test early and aim above the minimum — low scores weaken study/work files.", ur: "Required language test jald mukammal karein aur minimum se oopar score ka target rakhein." });
  add(profile.documents !== "most",
    { en: "Complete the document checklist below and make every name, date and amount match across documents. Inconsistency is a silent refusal reason.", ur: "Neeche wali checklist mukammal karein aur har document mein naam, tareekh aur rakam match karein." });
  add(profile.employment === "unemployed",
    { en: "No current job: explain your situation honestly in a cover letter and strengthen other ties/funds/sponsor evidence instead of inventing employment.", ur: "Job nahi hai to cover letter mein sach likhein aur ties/funds/sponsor evidence mazboot karein — jhooti job kabhi na banayein." });
  return { score: Math.min(100, score), gaps, strengths };
}

export interface ChecklistSeed { label: string; detail: string }

export function buildChecklist(destination: string, purpose: Purpose): ChecklistSeed[] {
  const guide = guideFor(destination);
  const items: ChecklistSeed[] = [
    { label: "Valid passport (+ old passports)", detail: "Valid 6–12+ months beyond travel, blank pages, name matches all documents. Keep colour copies of bio page and previous visas." },
    { label: "Passport-size photos", detail: "Recent, correct size/background for your destination (check official photo specs)." },
    { label: "Official application form, completed by you", detail: guide ? guide.formName + ". Fill it yourself, truthfully, exactly as in your passport." : "Use only the official government/embassy form for your route. Fill it yourself, truthfully." },
    { label: "National ID + family documents", detail: "ID card, family registration / marriage / birth certificates where relevant, with certified translation if required." },
    { label: "Bank statements + source of funds", detail: "Usually 3–6 months, in your or sponsor's name, with a clear source (salary, business, savings). No sudden unexplained deposits." },
    { label: "Cover letter (1 page, honest)", detail: "Who you are, purpose, dates, funds, ties, and that you will follow the visa rules. Simple, true, consistent with documents." },
  ];
  if (guide?.schengen) {
    items.push(
      { label: "Travel medical insurance (Schengen)", detail: "Covering the whole Schengen area and your full stay, minimum €30,000 emergency/hospital/repatriation cover." },
      { label: "Accommodation proof", detail: "Hotel booking or host invitation with host ID/address proof for every night." },
      { label: "Travel itinerary / flight reservation", detail: "Refundable reservation showing entry/exit dates. Do not buy non-refundable tickets before the visa decision." },
    );
  }
  if (purpose === "study") items.push(
    { label: "Admission / offer letter from institution", detail: "Official letter with course, start date, fees. Verify the institution is genuine and recognised." },
    { label: "Tuition fee receipt / payment proof", detail: "If you paid a deposit, keep the official receipt from the institution's own account." },
    { label: "Academic transcripts + certificates", detail: "Attested/apostilled where required, with translations." },
    { label: "Language test result (if required)", detail: "IELTS/TOEFL/etc. at or above the required score, still valid." },
    { label: "Statement of purpose (SOP)", detail: "Why this course, why this country, your study plan and future plans — in your own true words." },
    { label: "Sponsor documents (if sponsored)", detail: "Sponsor ID, relationship proof, income/bank proof, signed sponsorship affidavit." },
  );
  if (purpose === "job") items.push(
    { label: "Signed job offer / employment contract", detail: "From a real, verifiable employer: role, salary, start date, employer details. Verify the company exists." },
    { label: "Employer / sponsor approval documents", detail: "Work-permit approval, sponsorship licence, LMIA or equivalent where your route requires it." },
    { label: "Qualification + experience proof", detail: "Degrees/diplomas (attested), experience letters on letterhead, CV matching the job." },
    { label: "Police clearance certificate", detail: "From your country (and countries you lived in), attested/apostilled where required." },
    { label: "Medical examination (if required)", detail: "Only at an officially approved panel clinic — never pay for a fake medical." },
  );
  if (purpose === "tourism" || purpose === "other") items.push(
    { label: "Day-by-day travel plan", detail: "Cities, dates, places you will visit — realistic for your budget and leave." },
    { label: "Hotel / accommodation bookings", detail: "Refundable bookings matching your itinerary dates." },
    { label: "Flight reservation (refundable)", detail: "Reservation only until the visa is approved." },
    { label: "Job / business / study proof + approved leave", detail: "Employer letter with salary, role, joining date and approved leave dates; or business registration + tax proof." },
    { label: "Travel insurance", detail: "Valid for your full trip and destination requirements." },
  );
  if (purpose === "business") items.push(
    { label: "Invitation letter from host company", detail: "On letterhead: purpose, dates, who pays, host contact. Verify the company is real." },
    { label: "Your company documents", detail: "Registration, tax returns, bank statements, your role proof." },
    { label: "Event / meeting proof", detail: "Conference registration, meeting agenda, trade-fair pass where relevant." },
  );
  if (purpose === "family") items.push(
    { label: "Invitation letter + host ID/status proof", detail: "Host's passport/residence proof, address, relationship to you, who pays for the stay." },
    { label: "Relationship proof", detail: "Marriage/birth certificates, family registration, photos/communication only if asked." },
    { label: "Host accommodation + funds proof", detail: "Tenancy/ownership proof and host bank/income documents where required." },
  );
  if (purpose === "medical") items.push(
    { label: "Hospital appointment / treatment letter", detail: "From a real hospital: diagnosis summary, treatment plan, estimated cost and dates." },
    { label: "Medical records + referral", detail: "Your reports and local doctor referral, translated if required." },
    { label: "Funds for treatment + stay", detail: "Bank proof covering treatment estimate, travel and companion costs." },
    { label: "Companion documents (if travelling with you)", detail: "Relationship proof and their own application documents." },
  );
  if (purpose === "transit") items.push(
    { label: "Confirmed onward ticket", detail: "Full itinerary showing you leave the transit country within its transit limit (often under 48 hours)." },
    { label: "Destination visa (where required)", detail: "Valid visa/residence for your final destination, so the airline and transit officer can see you can enter there." },
    { label: "Transit-country rule check", detail: "Confirm on the transit country's official site AND with your airline whether your passport needs an airside/visitor-in-transit visa or an exemption applies." },
    { label: "Hotel booking (if leaving the airport)", detail: "Only genuine bookings matching your stop dates." },
  );
  if (purpose === "migration") items.push(
    { label: "Skills / qualification assessment", detail: "Official assessment for your occupation/route where required." },
    { label: "Language test result", detail: "At the level your points/route requires." },
    { label: "Police + medical checks", detail: "Only through official channels when instructed." },
    { label: "Settlement funds proof", detail: "Genuine, traceable funds at the level your route requires — verify the current amount officially." },
  );
  items.push(
    { label: "Appointment confirmation + fee payment receipt", detail: "Booked only through the official portal/centre named by the embassy. Keep receipts." },
    { label: "Copies of everything", detail: "One full photocopy set + phone scans of every document you submit." },
  );
  return items;
}

export function roadmap(destination: string, purpose: Purpose, residence: string): { title: string; detail: string }[] {
  const guide = guideFor(destination);
  const purposeWord = PURPOSES.find((p) => p.id === purpose)?.en ?? purpose;
  return [
    { title: "1. Confirm the exact route", detail: `For ${purposeWord} in ${destination}, confirm on the official site whether your nationality needs a visa, an eVisa/ETA, or is visa-exempt, and which exact category fits. Wrong category = refusal.` },
    { title: "2. Fix your gaps first", detail: "Work through the readiness gaps above before paying any fee. Fees are usually non-refundable, even if refused." },
    { title: "3. Secure purpose proof", detail: purpose === "study" ? "Apply to genuine institutions yourself, verify the offer, and pay tuition only to the institution's official account." : purpose === "job" ? "Get a real job offer from a verifiable employer. Never buy a 'work permit' or job offer from an agent." : "Arrange your invitation / bookings / treatment letter through genuine, verifiable channels." },
    { title: "4. Complete the document checklist", detail: "Tick each document below only when the real document is ready and consistent with the others." },
    { title: "5. Fill the official form yourself", detail: guide ? `${guide.formName}. Use your own email and phone. Save your application ID/reference safely.` : "Use only the official government/embassy form. Use your own email and phone, and save your reference number." },
    { title: "6. Pay only on the official portal", detail: guide ? guide.feeNote : "Pay the government fee only inside the official portal or at the authorised centre, and keep the receipt. Never transfer visa fees to a personal account." },
    { title: "7. Book appointment / biometrics officially", detail: `Apply from ${residence} through the channel the ${destination} authorities name for your country of residence (embassy/consulate or authorised centre like VFS/TLS/BLS/Gerry's). Appointments are personal — never buy one from a stranger.` },
    { title: "8. Attend appointment / interview", detail: "Carry originals + copies, appointment letter and passport. Answer honestly and briefly; your answers must match your documents." },
    { title: "9. Track and wait", detail: guide ? guide.timeNote : "Track only through the official portal/centre reference. Do not buy non-refundable tickets until the decision arrives." },
    { title: "10. After the decision", detail: "Approved: check every detail on the visa/eVisa (name, dates, entries) before travel. Refused: read the refusal letter, fix the exact reason, and reapply only when your file is genuinely stronger — or use the official appeal/review route if your category allows it." },
  ];
}

export function interviewQuestions(purpose: Purpose, destination: string): { q: string; tip: string }[] {
  const base = [
    { q: `Why do you want to go to ${destination}?`, tip: "One clear, true reason that matches your documents. No memorised speeches." },
    { q: "How long will you stay, and where?", tip: "Exact dates and address from your itinerary/invitation. Must match the form." },
    { q: "Who is paying for this trip/study/job move?", tip: "Name the real source and be ready to explain your bank history in simple words." },
    { q: "What do you do in your home country?", tip: "Your real job/business/studies, salary/income, and since when." },
    { q: "Have you ever been refused a visa or overstayed?", tip: "Always answer truthfully. Officers can see records; honesty protects you." },
    { q: "What will you do after this visa ends?", tip: "Show your return/settle plan that follows the route rules." },
  ];
  if (purpose === "study") base.push(
    { q: "Why this course and this institution?", tip: "Know your course modules, fees, start date and how it fits your past studies/career." },
    { q: "Who is your sponsor and what is their income?", tip: "Know sponsor relationship, job/business and income figures from the documents." },
  );
  if (purpose === "job") base.push(
    { q: "What is your job, salary and employer?", tip: "Know the company, your role, duties, salary and start date from your contract." },
    { q: "How did you get this job?", tip: "Explain the real hiring process. Bought job offers collapse under simple questions." },
  );
  if (purpose === "tourism") base.push(
    { q: "What places will you visit?", tip: "Know your day-by-day plan, hotels and return date." },
    { q: "Why will you return home?", tip: "Job leave dates, family, business/studies — your documented ties." },
  );
  if (purpose === "family") base.push(
    { q: "Who are you visiting and what is your relationship?", tip: "Host name, status, address, job — exactly as in the invitation." },
    { q: "What is your sponsor's status and income?", tip: "Citizen/PR/visa status and income figures exactly as in the sponsor documents." },
  );
  if (purpose === "business") base.push(
    { q: "What business will you do there, and who invited you?", tip: "Meeting/event, host company, dates and who pays — exactly as in the invitation. A business visit is not a local job." },
    { q: "What is your role in your own company?", tip: "Your job title, company business and income, matching your company papers." },
  );
  if (purpose === "medical") base.push(
    { q: "What treatment, at which hospital, and what will it cost?", tip: "Hospital name, treatment, dates and estimated cost exactly as in the hospital letter." },
    { q: "Who pays for treatment and stay?", tip: "Real funds/insurance/sponsor source, matching your bank or insurance papers." },
  );
  if (purpose === "transit") base.push(
    { q: "Where are you travelling to, and when do you leave the transit country?", tip: "Final destination, onward flight time and destination visa — exactly as on your ticket." },
  );
  return base;
}

export const STAGES = [
  { id: "preparing", en: "Preparing documents", ur: "Documents tayyar kar raha hoon" },
  { id: "form", en: "Filling official form", ur: "Official form bhar raha hoon" },
  { id: "appointment", en: "Appointment booked", ur: "Appointment book ho gayi" },
  { id: "submitted", en: "Submitted / biometrics done", ur: "Submit / biometrics ho gaye" },
  { id: "waiting", en: "Waiting for decision", ur: "Decision ka intezaar hai" },
  { id: "approved", en: "Approved", ur: "Approved ho gaya" },
  { id: "refused", en: "Refused — fixing and reapplying", ur: "Refuse hua — theek karke dobara" },
];
