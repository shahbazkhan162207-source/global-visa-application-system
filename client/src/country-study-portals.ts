// Official country study / tertiary-education portals, checked
// 29 Dec 2026. Every URL below was copied verbatim from an official
// page, an existing verified catalogue entry, or a search result's
// exact full-URL list, and is recorded in DATA-PLAN.md. Nothing here
// is constructed from a domain name.
//
// Honesty rule: a portal is labelled for exactly what it is. A
// ministry, scholarship board or national-university page is not
// claimed to be a single national application portal unless the
// official source says so. Where no working official country portal
// could be verified (Guinea-Bissau), the entry says so in words and
// links only to WHED recognition checking — never an invented site.

export interface CountryStudyPortal {
  country: string;
  /** Plain label naming the official body / portal. */
  label: string;
  url: string;
  /** What this link actually is, in plain words. */
  note: string;
  /** True only when this is the country's own official study /
   *  tertiary authority route. False = recognition-check fallback
   *  because no working official country portal was verified. */
  officialCountryPortal: boolean;
}

export const COUNTRY_STUDY_PORTALS: CountryStudyPortal[] = [
  {
    country: "France",
    label: "Campus France — find a university programme in France (official)",
    url: "https://www.campusfrance.org/en/finding-a-university-programme-France",
    note: "Official Campus France programme finder. Applying also follows the Études en France route for your country of residence where it applies — shown separately in the step-by-step links.",
    officialCountryPortal: true,
  },
  {
    country: "Germany",
    label: "DAAD — scholarship database for Germany (official)",
    url: "https://www2.daad.de/deutschland/stipendium/datenbank/en/21148-scholarship-database/?status=3&origin=17&subjectGrps=&intention=&daad=1&q=&page=1&target=&back=1",
    note: "Official DAAD scholarship database. University admission itself is normally applied for at the chosen university (or uni-assist where the university says so) — confirm on the university's official Admissions page.",
    officialCountryPortal: true,
  },
  {
    country: "United Kingdom",
    label: "Study UK (British Council) — how to apply (official)",
    url: "https://study-uk.britishcouncil.org/plan-studies/apply",
    note: "Official Study UK apply guidance: undergraduate applications are normally through UCAS; many postgraduate applications are direct to the university. Confirm on the chosen university's official course page.",
    officialCountryPortal: true,
  },
  {
    country: "China",
    label: "Campus China — Study in China / CSC portal (official)",
    url: "https://www.campuschina.org/",
    note: "Official China Scholarship Council Study in China portal. Scholarship applications follow the exact Type A / Type B route and agency number stated by HEC or the chosen university — never an agent.",
    officialCountryPortal: true,
  },
  {
    country: "Saudi Arabia",
    label: "Study in Saudi Arabia — official platform FAQ / apply route",
    url: "https://studyinsaudi.sa/en/Faq",
    note: "Official Study in Saudi Arabia platform guidance. Admission is decided by the chosen educational institution with the Ministry of Education; apply only inside the official platform window.",
    officialCountryPortal: true,
  },
  // --- Countries with no university in the Hipo directory ----------
  // Each still shows an honest empty state plus its official
  // tertiary route below, never a silent blank.
  {
    country: "Comoros",
    label: "Comoros Ministry of National Education / Higher Education (official)",
    url: "https://mineducomores.gouv.km/en/ministry/",
    note: "Official ministry page for national education and higher education in Comoros. Confirm recognised institutions, admission and fees with the ministry / institution directly.",
    officialCountryPortal: true,
  },
  {
    country: "Guinea-Bissau",
    label: "WHED — check higher-education recognition (IAU/UNESCO)",
    url: "https://whed.net/home.php",
    note: "No working official Guinea-Bissau country study portal could be verified on 30 Dec 2026, so we will not invent one. Higher education is overseen by the Ministério da Educação Nacional, Ensino Superior e Investigação Científica; check recognition on WHED and confirm admission, deadline and fee with the institution / ministry directly before paying anyone.",
    officialCountryPortal: false,
  },
  {
    country: "Kiribati",
    label: "Kiribati Ministry of Education — Senior Secondary & Scholarship Unit (official)",
    url: "https://www.moe.gov.ki/divisions/senior-secondary-and-scholarship-unit",
    note: "Official Kiribati Ministry of Education scholarship unit page. Confirm tertiary routes, eligibility and dates there directly.",
    officialCountryPortal: true,
  },
  {
    country: "Marshall Islands",
    label: "Marshall Islands Scholarship, Grant & Loan Board (official)",
    url: "https://www.misglb.com/",
    note: "Official Marshall Islands scholarship board website. Confirm tertiary funding, eligibility and dates there directly; admission is with the chosen institution.",
    officialCountryPortal: true,
  },
  {
    country: "Micronesia",
    label: "College of Micronesia-FSM — programmes (official)",
    url: "https://www.comfsm.edu.fm/programs-2/",
    note: "Official College of Micronesia-FSM programmes page. Confirm admission, deadline and fee on the college's official site.",
    officialCountryPortal: true,
  },
  {
    country: "Monaco",
    label: "Monaco CIEN — higher-education qualifications in Monaco (official)",
    url: "https://cien.gouv.mc/en/study-information/higher-education-qualifications-in-monaco",
    note: "Official Monaco government higher-education qualifications page. Confirm recognised institutions and admission directly with the institution.",
    officialCountryPortal: true,
  },
  {
    country: "Nauru",
    label: "University of the South Pacific — campuses incl. Nauru Campus (official)",
    url: "https://www.usp.ac.fj/about-usp/campuses/",
    note: "Official USP campuses page, including the Nauru Campus. USP is the regional university jointly owned by Pacific member countries including Nauru; confirm programmes, admission and fees on USP's official site.",
    officialCountryPortal: true,
  },
  {
    country: "Palau",
    label: "Palau Community College — how to apply (official)",
    url: "https://pcc.palau.edu/admissions/apply-pcc/",
    note: "Official Palau Community College admissions page, including international-applicant steps. Confirm the current deadline and fee there before applying.",
    officialCountryPortal: true,
  },
  {
    country: "Sao Tome and Principe",
    label: "Universidade de São Tomé e Príncipe — public university (official)",
    url: "https://ustp.gov.st/",
    note: "Official website of the public University of São Tomé and Príncipe. Confirm programmes, admission, deadline and fee there directly.",
    officialCountryPortal: true,
  },
  {
    country: "Solomon Islands",
    label: "SITESA — Solomon Islands tertiary scholarship information (official)",
    url: "https://www.sitesa.gov.sb/node/26",
    note: "Official Solomon Islands Tertiary Education and Skills Authority scholarship information page. Confirm eligibility and dates there directly.",
    officialCountryPortal: true,
  },
  {
    country: "Timor-Leste",
    label: "Government of Timor-Leste — Ministry of Higher Education, Science and Culture (official)",
    url: "https://timor-leste.gov.tl/?p=13&print=1&lang=en",
    note: "Official Government of Timor-Leste page naming the Ministry of Higher Education, Science and Culture and the institutions under it, including the National University of Timor Lorosa'e. Confirm admission, deadline and fee with the chosen institution directly.",
    officialCountryPortal: true,
  },
  {
    country: "Tonga",
    label: "Tonga Ministry of Education and Training — scholarships (official)",
    url: "https://www.education.gov.to/index.php/divisions/finance",
    note: "Official Tonga Ministry of Education and Training page including the Scholarships unit. Confirm tertiary routes, eligibility and dates there directly.",
    officialCountryPortal: true,
  },
  {
    country: "Tuvalu",
    label: "University of the South Pacific — Tuvalu Campus (official)",
    url: "https://www.usp.ac.fj/usp-tuvalu/about-tuvalu-campus/",
    note: "Official USP Tuvalu Campus page; USP is the main higher-education provider in Tuvalu. Confirm programmes, admission and fees on USP's official site.",
    officialCountryPortal: true,
  },
  {
    country: "Vanuatu",
    label: "Vanuatu Ministry of Education and Training — scholarship announcements (official)",
    url: "https://moet.gov.vu/index.php?id=scholarship-announcements",
    note: "Official Vanuatu MoET scholarship announcements page, pointing to the Vanuatu Government Scholarships website. Confirm eligibility and dates there directly.",
    officialCountryPortal: true,
  },
];

/** Destination countries offered for Study that have no university
 *  in the Hipo directory (checked 29 Dec 2026 against the live
 *  directory: 10,281 records, 201 directory countries). These must
 *  always render the honest empty state + official portal above. */
export const DIRECTORY_EMPTY_COUNTRIES = [
  "Comoros",
  "Guinea-Bissau",
  "Kiribati",
  "Marshall Islands",
  "Micronesia",
  "Monaco",
  "Nauru",
  "Palau",
  "Sao Tome and Principe",
  "Solomon Islands",
  "Timor-Leste",
  "Tonga",
  "Tuvalu",
  "Vanuatu",
] as const;

const normCountry = (s: string) =>
  s.trim().toLowerCase().replace(/[’']/g, "'").replace(/\s+/g, " ");

export function countryStudyPortal(country: string): CountryStudyPortal | null {
  const key = normCountry(country);
  return COUNTRY_STUDY_PORTALS.find((p) => normCountry(p.country) === key) ?? null;
}
