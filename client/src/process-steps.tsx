// Guide process steps — destination-strict by construction
// (27 Dec 2026, owner repeated fault: China selected, UK/Canada/US/
// Schengen text, fees, sources and statistics still showed).
//
// Root fix: there is NO generic multi-country step list any more.
// Steps are generated for the ONE selected destination only:
//   - a country with a verified route in this file gets its own
//     steps, its own official links and its own fees;
//   - every other country gets neutral steps naming only that
//     country, with an honest "no verified official link loaded
//     yet" state — never another country's route as an example.
// Origin (residence/passport) is passed in only where the route
// itself depends on it (Hajj government scheme). The rendered-text
// matrix test (tests/guide-country-scope.test.ts) scans every
// destination x category, plus origin x destination combinations,
// for third-country names, fees, domains and sources.
import { ExternalLink } from "lucide-react";
import { pick, type Lang, type Quad } from "./i18n";
import { COUNTRIES } from "./visa-data";
import { loadGlobalContext } from "./global-flow";
import { DeadlineFeeBox, genericDeadlineFee } from "./deadline-fee";
import { StructuredText } from "./structured-text";

export interface ScopedStep {
  text: Quad;
  links: { label: string; url: string }[];
  fee?: Quad;
  time?: Quad;
}

type Link = { label: string; url: string };

const UK_VISITOR: Link = { label: "gov.uk — Standard Visitor (business, family visit, medical, transit)", url: "https://www.gov.uk/standard-visitor/print" };
const UK_FAMILY: Link = { label: "gov.uk — UK Family visa", url: "https://www.gov.uk/uk-family-visa" };
const UK_TRANSIT: Link = { label: "gov.uk — Transit visa", url: "https://www.gov.uk/transit-visa/print" };
const US_CATS: Link = { label: "travel.state.gov — All visa categories (B-1 business, B-2 medical/visit, C transit)", url: "https://travel.state.gov/content/travel/en/us-visas/visa-information-resources/all-visa-categories.html" };
const US_FAMILY: Link = { label: "travel.state.gov — Family immigration", url: "https://travel.state.gov/content/travel/en/us-visas/immigrate/family-immigration.html" };
const CA_FAMILY: Link = { label: "canada.ca — Family class", url: "https://www.canada.ca/en/immigration-refugees-citizenship/corporate/publications-manuals/operational-bulletins-manuals/permanent-residence/non-economic-classes/family-class-persons.html" };
const CA_TRANSIT: Link = { label: "canada.ca — Transit visa (fee-exempt, under 48 hours)", url: "https://www.canada.ca/en/immigration-refugees-citizenship/corporate/publications-manuals/operational-bulletins-manuals/temporary-residents/foreign-workers/unique-situations/transit-visa.html" };
const SCHENGEN: Link = { label: "exteriores.gob.es — Schengen visa (business, family, medical, transit)", url: "https://www.exteriores.gob.es/Consulados/losangeles/en/ServiciosConsulares/Paginas/Consular/Visados-Schengen.aspx" };
const SCHENGEN_ATV: Link = { label: "vm.ee — Schengen airport transit visa (Type A)", url: "https://vm.ee/en/consular-visa-and-travel-information/visa-information/application-schengen-visa" };
const INDIA_MED: Link = { label: "indiaingreece.gov.in — Medical & Medical Attendant visa (official example)", url: "https://www.indiaingreece.gov.in/page/medical-and-medical-attendant-visa/" };
const UAE_LINK: Link = { label: "u.ae — Where to apply for entry permits or visas", url: "https://u.ae/en/information-and-services/visa-and-emirates-id/Apply-and-track-visa/where-to-apply-for-entry-permits-or-visas" };
const PAK_HAJJ: Link = { label: "hajj.mora.gov.pk — Official Pak Hajj portal", url: "https://hajj.mora.gov.pk/login" };
const NUSUK: Link = { label: "nusuk.sa — Official Umrah visa", url: "https://www.nusuk.sa/en/umrah-visa/" };
/* China official route, verified 27 Dec 2026 on Chinese government
   pages: the MFA consular online application portal, and the
   Chinese Embassy visa instructions dated 7 Dec 2026 (Q1/Q2 family
   reunion, S1/S2 dependants, residence permit within 30 days). */
export const CHINA_APPLY: Link = { label: "consular.mfa.gov.cn — China Online Visa Application (official, apply yourself)", url: "https://consular.mfa.gov.cn/VISA/" };
export const CHINA_INSTRUCTIONS: Link = { label: "china-embassy.gov.cn — Instructions for Applying for a Visa to China, Q1/Q2/S1/S2 (official, dated 7 Dec 2026)", url: "https://se.china-embassy.gov.cn/eng/lsfw_0/swe123/202303/t20230314_11041349.htm" };
/* Denmark Work/SIRI official pages, verified 28 Dec 2026 (see
   DATA-PLAN): the SIRI announcement of the new Collective Agreement
   Scheme from 1 Jan 2027, plus the official Pay Limit and
   Supplementary Pay Limit scheme pages. 2027 amounts were announced
   by SIRI in Dec 2026; official application pages launch 1 Jan 2027,
   so every step says confirm there before applying. */
const DK_SIRI_NEWS: Link = { label: "nyidanmark.dk — SIRI: new Collective Agreement Scheme from 1 January 2027 (official)", url: "https://www.nyidanmark.dk/en-GB/News-Front-Page/2026/10/New-work-scheme-at-SIRI-per-1-January-2027" };
const DK_PAY_LIMIT: Link = { label: "nyidanmark.dk — Pay Limit Scheme (official SIRI rules and fee)", url: "https://www.nyidanmark.dk/en-GB/Applying/Work/Pay-limit-scheme" };
const DK_SUPPLEMENTARY: Link = { label: "nyidanmark.dk — Supplementary Pay Limit Scheme (official SIRI rules)", url: "https://www.nyidanmark.dk/en-GB/Applying/Work/Beloebsordningerne/Supplementary%20Pay%20Limit%20scheme" };
/* 2027 threshold updates (29 Dec 2026): Germany EU Blue Card,
   Netherlands Highly Skilled Migrant / EU Blue Card, and the UK
   Graduate visa each get dedicated Work Guide steps naming only
   their own country, figures and official link. */
const DE_BLUE_CARD: Link = { label: "make-it-in-germany.com — EU Blue Card (Federal Government)", url: "https://www.make-it-in-germany.com/en/visa-recognition/visa-types/eu-blue-card" };
const NL_IND_AMOUNTS: Link = { label: "ind.nl — Required amounts: income requirements (official IND)", url: "https://ind.nl/en/required-amounts-income-requirements" };
const UK_GRADUATE: Link = { label: "gov.uk — Graduate visa (official GOV.UK)", url: "https://www.gov.uk/graduate-visa" };
/* Belgium / Austria / Poland Work routes (29 Dec 2026): dedicated
   steps naming only their own country, figures and official links,
   on the Denmark pattern. Salary thresholds are pay to the worker,
   never an applying fee; unconfirmed applying fees say check the
   official page. */
const BE_FLANDERS_HQ: Link = { label: "vlaanderen.be — Flanders: highly skilled (official)", url: "https://www.vlaanderen.be/en/working-enterprise-and-investment/working/employing-a-foreigner-in-flanders/categories/highly-skilled" };
const BE_FLANDERS_MGR: Link = { label: "vlaanderen.be — Flanders: managerial (official)", url: "https://www.vlaanderen.be/en/working-enterprise-and-investment/working/employing-a-foreigner-in-flanders/categories/managerial" };
const BE_FLANDERS_BLUE: Link = { label: "vlaanderen.be — Flanders: European Blue Card (official)", url: "https://www.vlaanderen.be/en/working-enterprise-and-investment/working/employing-a-foreigner-in-flanders/categories/european-blue-card" };
const BE_FLANDERS_WAGES: Link = { label: "vlaanderen.be — Flanders: wages and allowances / conversion (official)", url: "https://www.vlaanderen.be/en/working-enterprise-and-investment/working/employing-a-foreigner-in-flanders/wages-and-allowances" };
const BE_WALLONIA: Link = { label: "emploi.wallonie.be — Wallonia salary thresholds (official)", url: "https://emploi.wallonie.be/actualite/autorisations-de-travail-et-permis-de-travail-b-seuils-salariaux-a-respecter-par-les-employeurs" };
const BE_BRUSSELS: Link = { label: "economie-emploi.brussels — Brussels minimum remuneration (official)", url: "https://economie-emploi.brussels/permis-unique-remuneration-minimum" };
const AT_BLUE_CARD: Link = { label: "migration.gv.at — Austria EU Blue Card (official)", url: "https://www.migration.gv.at/en/types-of-immigration/permanent-immigration/eubluecard/index.html" };
const AT_OTHER_KEY: Link = { label: "migration.gv.at — Austria Red-White-Red Card: other key workers (official)", url: "https://www.migration.gv.at/en/types-of-immigration/permanent-immigration/other-key-workers/index.html" };
const PL_MOS_SINGLE: Link = { label: "mos.cudzoziemcy.gov.pl — Poland temporary residence & work permit / single permit (official MOS)", url: "https://mos.cudzoziemcy.gov.pl/en/categories-information/possibilities-legalization/non-eu-continued-stay/permit-temporary/work/single-permit/" };
const PL_MOS_SINGLE_REQ: Link = { label: "mos.cudzoziemcy.gov.pl — Poland single permit requirements (official MOS)", url: "https://mos.cudzoziemcy.gov.pl/en/categories-information/possibilities-legalization/non-eu-continued-stay/permit-temporary/work/single-permit/requirements/" };
const PL_MOS_BLUE: Link = { label: "mos.cudzoziemcy.gov.pl — Poland EU Blue Card (official MOS)", url: "https://mos.cudzoziemcy.gov.pl/en/categories-information/possibilities-legalization/non-eu-continued-stay/permit-temporary/work/blue-card/" };
const PL_MOS_BLUE_REQ: Link = { label: "mos.cudzoziemcy.gov.pl — Poland EU Blue Card requirements (official MOS)", url: "https://mos.cudzoziemcy.gov.pl/en/categories-information/possibilities-legalization/non-eu-continued-stay/permit-temporary/work/blue-card/requirements/" };
const PL_MIN_WAGE: Link = { label: "gov.pl — Poland minimum wage (official)", url: "https://www.gov.pl/web/family/minimum-wage" };
const PL_MIN_HOURLY: Link = { label: "gov.pl — Poland minimum hourly rate (official)", url: "https://www.gov.pl/web/family/Minimum-hourly-rate" };
const PL_MOS_BLUE_QA: Link = { label: "mos.cudzoziemcy.gov.pl — Poland EU Blue Card Q&A: 440 PLN fee (official MOS)", url: "https://www.mos.cudzoziemcy.gov.pl/en/question-and-answer-database/permits-residence-and-work/eu-blue-card" };
/* Luxembourg / Ireland General / Finland Work+Study routes
   (29 Dec 2026): dedicated steps naming only their own country,
   figures and official links, on the Denmark pattern. Salary
   thresholds/floors/limits are pay to the worker, never an
   applying fee; unconfirmed fees and unpublished 2027 limits say
   check/recheck the official page. */
const LU_SALARIED: Link = { label: "guichet.public.lu — Luxembourg salaried worker: visa D (official)", url: "https://guichet.public.lu/en/citoyens/immigration/vivre/non-luxembourg/immigration/pays-tiers/salarie/salarie-pays-tiers.html" };
const LU_BLUE_CARD: Link = { label: "guichet.public.lu — Luxembourg highly qualified workers / EU Blue Card (official)", url: "https://guichet.public.lu/en/citoyens/immigration/vivre/non-luxembourg/immigration/pays-tiers/hautement-qualifie.html" };
const LU_SOCIAL_PARAMS: Link = { label: "guichet.public.lu — Luxembourg social parameters / social minimum wage (official)", url: "https://guichet.public.lu/en/citoyens/outils/parametres-sociaux.html" };
const IE_GENERAL: Link = { label: "enterprise.gov.ie — Ireland General Employment Permit (official)", url: "https://enterprise.gov.ie/en/what-we-do/workplace-and-skills/employment-permits/permit-types/general-employment-permit/general-employment-permit.html" };
const FI_EMPLOYED: Link = { label: "migri.fi — Finland residence permit for an employed person (official Migri)", url: "https://migri.fi/en/residence-permit-for-an-employee" };
const FI_SPECIALIST: Link = { label: "migri.fi — Finland residence permit for a specialist / EU Blue Card (official Migri)", url: "https://migri.fi/en/residence-permit-for-a-specialist" };
const FI_STUDIES: Link = { label: "migri.fi — Finland residence permit application for studies (official Migri)", url: "https://migri.fi/en/residence-permit-application-for-studies" };
/* Sweden / France / Spain Work routes (30 Dec 2026): dedicated
   steps naming only their own country, figures and official
   links, on the Denmark pattern. Salary thresholds/floors and
   founder resources are pay/resources to show, never an applying
   fee; unconfirmed applying fees say check the official page. */
const SE_SALARY: Link = { label: "migrationsverket.se — Sweden salary requirements for a work permit (official)", url: "https://www.migrationsverket.se/en/word-explanations/salary-requirements-for-a-work-permit.html" };
const SE_MEDIAN_NEWS: Link = { label: "migrationsverket.se — new median salary affects the salary requirement (official)", url: "https://www.migrationsverket.se/en/news/2026-06-16-new-median-salary-affects-the-salary-requirement-for-work-permits.html" };
const SE_BLUE_CARD: Link = { label: "migrationsverket.se — Sweden EU Blue Card salary threshold (official)", url: "https://www.migrationsverket.se/en/employers/you-want-to-employ/employing-someone-from-outside-the-eu-eea/employment/eu-blue-cards/flikar/important-to-know.html" };
const FR_TALENT: Link = { label: "service-public.gouv.fr — France talent card: salarié qualifié / EU Blue Card / founder (official)", url: "https://www.service-public.gouv.fr/particuliers/vosdroits/F16922" };
const ES_SHEET66: Link = { label: "inclusion.gob.es — Spain highly qualified professionals, sheet 66 (official)", url: "https://www.inclusion.gob.es/web/migraciones/w/66.-autorizacion-inicial-de-residencia-y-trabajo-de-profesionales-altamente-cualificados" };
const ES_UGE: Link = { label: "inclusion.gob.es — Spain UGE authorisations and requirements (official)", url: "https://inclusion.gob.es/web/unidadgrandesempresas/autorizaciones-y-requisitos" };
/* Spain Digital Nomad / international teleworker (30 Dec 2026):
   dedicated Guide steps after the Highly Qualified steps, on the
   Denmark pattern. Income floor is tied to SMI and is never an
   applying fee; UGE initial fee is exact from the official FAQ,
   consular visa fee says check the official consulate page. */
const ES_TELEWORKERS: Link = { label: "inclusion.gob.es — Spain UGE international teleworkers / Digital Nomad (official)", url: "https://bibliovirtual.inclusion.gob.es/web/unidadgrandesempresas/teletrabajadores" };
const ES_TELEWORKER_FAQ: Link = { label: "inclusion.gob.es — Spain UGE teleworker FAQ: remote limits, 20% rule, €73.26 fee (official)", url: "https://inclusion.gob.es/documents/d/unidadgrandesempresas/digital-nomad-faqs-english" };

/* Italy / Portugal / Czechia Work routes (30 Dec 2026): dedicated
   steps naming only their own country, figures and official
   links, on the Denmark pattern. Salary thresholds/floors are
   pay to show, never an applying fee; unconfirmed applying fees
   say check the official page (Czechia fees are exact official). */
const IT_VISA: Link = { label: "esteri.it — Italy work visa guidance (official Foreign Ministry)", url: "https://www.esteri.it/en/ministero/sportello_info/domandefrequenti/sezione_visti_entrare_in_italia/" };
const IT_FLUSSI: Link = { label: "interno.gov.it — Decreto Flussi 2026–2028 pre-filling / quota notice (official Interior Ministry)", url: "https://prefettura.interno.gov.it/it/prefetture/perugia/notizie/dpcm-flussi-2026-2028-precompilazione-domande" };
const PT_AIMA: Link = { label: "aima.gov.pt — Portugal AIMA residence permits D1 / D3 / EU Blue Card (official)", url: "https://aima.gov.pt" };
const PT_VISA: Link = { label: "pedidodevistos.mne.gov.pt — Portugal residence visa portal (official Foreign Ministry)", url: "https://pedidodevistos.mne.gov.pt" };
const CZ_BLUE: Link = { label: "ipc.gov.cz — Czechia EU Blue Card (official Ministry of the Interior)", url: "https://ipc.gov.cz/en/visa-and-residence-permit-types/third-country-nationals/long-term-residence-permits/blue-card/?iqTabs=%7B%220%22%3A2%7D" };
const CZ_EMPLOYEE: Link = { label: "mzv.gov.cz — Czechia Employee Card (official Czech consulate)", url: "https://mzv.gov.cz/losangeles/en/visa_information/long_term_residence_permit/employee_card.html?force_format=mobile" };
/* Greece / Malta / Hungary Work routes (30 Dec 2026): dedicated
   steps naming only their own country, figures and official
   links, on the Denmark pattern. Salary thresholds/floors are
   pay to the worker, never an applying fee; portal figures keep
   their 2024 caveat and announced fees keep their not-law label.
   Hungary Study is untouched. */
const GR_LABOUR: Link = { label: "ypergasias.gov.gr — Greece work for third country nationals / Metaklisi (official Ministry of Labour)", url: "https://ypergasias.gov.gr/en/labour-relations/individual-employment-relations/work-for-third-country-nationals-in-greece" };
const GR_BLUE: Link = { label: "home-affairs.ec.europa.eu — EU Blue Card in Greece (official EU Immigration Portal, 2024 figure)", url: "https://home-affairs.ec.europa.eu/policies/migration-and-asylum/eu-immigration-portal/eu-blue-card/eu-blue-card-greece_en" };
const MT_IDENTITA: Link = { label: "identita.gov.mt — Working & Residing in Malta: Single Permit / Key Employee / Specialist (official Identità)", url: "https://identita.gov.mt/working-residing-in-malta/" };
const MT_SPECIALIST: Link = { label: "identita.gov.mt — Specialist Employee Initiative eligibility (official Identità)", url: "https://identita.gov.mt/expatriates-unit-main-page/noneu-nationals/employment-related-permits/highly-qualified-individuals/specialist-employee-initiative/who-is-eligible/" };
const MT_BLUE: Link = { label: "home-affairs.ec.europa.eu — EU Blue Card in Malta (official EU Immigration Portal, 2024-based figure)", url: "https://home-affairs.ec.europa.eu/policies/migration-and-asylum/eu-immigration-portal/eu-blue-card/eu-blue-card-malta_en" };
const HU_EMPLOYMENT: Link = { label: "oif.gov.hu — Hungary residence permit for the purpose of employment (official OIF)", url: "https://oif.gov.hu/en/residence-permit-for-the-purpose-of-employment" };
const HU_FEES: Link = { label: "oif.gov.hu — Hungary procedural fees (official OIF)", url: "https://oif.gov.hu/en/eljarasi-dijak" };
const HU_FAQ: Link = { label: "oif.gov.hu — Hungary frequently asked questions incl. EU Blue Card qualification (official OIF)", url: "https://oif.gov.hu/en/frequently-asked-question" };
/* Romania / Croatia / Lithuania Work routes (31 Dec 2026):
   dedicated steps naming only their own country, figures and
   official links, on the Denmark pattern. Salary thresholds/
   floors are pay to the worker, never an applying fee; draft/
   dated figures keep their labels (Romania 2027 quota draft and
   RON 9,649 not in force, Croatia 2026 Blue Card reference,
   Lithuania May 2026 average figures). */
const RO_VISAS: Link = { label: "workinromania.gov.ro — Romania D/AM1 & D/AM2 visas and residence (official WorkinRomania)", url: "https://workinromania.gov.ro/workinro/default/vize-si-sedere?lang=en" };
const RO_EMPLOYERS: Link = { label: "workinromania.gov.ro — Romania employers: shortage list and single application (official WorkinRomania)", url: "https://workinromania.gov.ro/workinro/default/angajatori?lang=en" };
const HR_WORK: Link = { label: "mup.gov.hr — Croatia work of third-country nationals / HZZ labour-market test and fees (official Ministry of the Interior)", url: "https://mup.gov.hr/aliens-281621/stay-and-work/281663" };
const HR_BLUE: Link = { label: "mup.gov.hr — Croatia stay and work of highly-qualified third-country nationals / EU Blue Card (official Ministry of the Interior)", url: "https://mup.gov.hr/aliens-281621/stay-and-work-of-high-qualified-third-country-nationals/281692" };
const LT_BLUE: Link = { label: "home-affairs.ec.europa.eu — EU Blue Card in Lithuania (official EU Immigration Portal)", url: "https://home-affairs.ec.europa.eu/policies/migration-and-asylum/eu-immigration-portal/eu-blue-card/eu-blue-card-lithuania_en" };

/* Bulgaria / Estonia / Slovakia Work routes (31 Dec 2026):
   dedicated steps naming only their own country, figures and
   official links, on the Denmark pattern. Salary thresholds/
   floors are pay to the worker, never an applying fee;
   draft/interim figures keep their labels (Estonia shortage
   cap/list draft/proposed, Slovakia 2027 interim Blue Card,
   Bulgaria Blue Card formula with dated estimate). Slovakia
   Study NSP is separate and untouched. */
const BG_WORK: Link = { label: "home-affairs.ec.europa.eu — Employed worker in Bulgaria / Single Permit labour-market test (official EU Immigration Portal)", url: "https://home-affairs.ec.europa.eu/policies/migration-and-asylum/eu-immigration-portal/employed-worker-bulgaria_en" };
const BG_BLUE: Link = { label: "home-affairs.ec.europa.eu — EU Blue Card in Bulgaria, 1.5x average wage (official EU Immigration Portal)", url: "https://home-affairs.ec.europa.eu/policies/migration-and-asylum/eu-immigration-portal/eu-blue-card/eu-blue-card-bulgaria_en" };
const EE_WORK: Link = { label: "politsei.ee — Estonia residence permit for employment, salary table (official Police and Border Guard Board)", url: "https://www.politsei.ee/en/instructions/residence-permit-for-employment" };
const EE_BLUE: Link = { label: "home-affairs.ec.europa.eu — EU Blue Card in Estonia, 1.5x / listed 1.24x (official EU Immigration Portal)", url: "https://home-affairs.ec.europa.eu/policies/migration-and-asylum/eu-immigration-portal/eu-blue-card/eu-blue-card-estonia_en" };
const EE_FEES: Link = { label: "politsei.ee — Estonia state fee amounts, residence permit for employment (official Police and Border Guard Board)", url: "https://www.politsei.ee/en/instructions/state-fee-amounts/residence-permit-and-rights-of-residence" };
const SK_WORK: Link = { label: "mic.iom.sk — Slovakia temporary residence for employment / single permit (IOM Migration Information Centre)", url: "https://mic.iom.sk/en/residence/temporary-residence/983-temporary-residence-employment.html" };
const SK_BLUE: Link = { label: "mic.iom.sk — Slovakia EU Blue Card, 1.2x previous-year average, fee EUR 250 (IOM Migration Information Centre)", url: "https://mic.iom.sk/en/residence/temporary-residence/236-modra-karta-eu-2.html?tmpl=component&print=1&layout=default" };

/* Cyprus / Latvia / Slovenia Work routes (31 Dec 2026):
   dedicated steps naming only their own country, figures and
   official links, on the Denmark pattern. Salary thresholds/
   floors are pay to the worker, never an applying fee.
   Cyprus is Republic-only and NOT Schengen (the word is named
   only to negate it — see allowedSet); Latvia filing mission
   is a confirm-officially caution, never asserted; Slovenia
   shortage decree to 31 Dec 2026 is not shown current 2027. */
const CY_GEN: Link = { label: "gov.cy — Cyprus remunerated employment single permit GEN, labour-market test and fees (official Migration Department)", url: "https://www.gov.cy/mip-md/en/documents/remunerated-employment-single-permit-gen/" };
const CY_BLUE: Link = { label: "gov.cy — Cyprus EU Blue Card, three sectors, EUR 43,632 decree floor (official Migration Department)", url: "https://www.gov.cy/mip-md/en/documents/eu-blue-card/" };
const LV_WORK: Link = { label: "pmlp.gov.lv — Latvia employment of foreigners, NVA vacancy and sponsorship (official OCMA)", url: "https://www.pmlp.gov.lv/en/employment-foreigners" };
const LV_PAY: Link = { label: "pmlp.gov.lv — Latvia necessary subsistence / salary figures from 1 April 2026 (official OCMA)", url: "https://www.pmlp.gov.lv/en/necessary-subsistence-0" };
const LV_MIN: Link = { label: "lm.gov.lv — Latvia minimum monthly wage EUR 780 (official Ministry of Welfare)", url: "https://www.lm.gov.lv/en/minimum-monthly-wage" };
const SI_WORK: Link = { label: "infotujci.si — Slovenia single permit for residence and work, ESS consent (official Infotujci)", url: "https://infotujci.si/en/vsebina/drzavljani-izven-eu/temporary-residence-permit/based-on-employment/enotno-dovoljenje-za-prebivanje-in-delo-drzavljanov-tretjih-drzav/" };
const SI_BLUE: Link = { label: "home-affairs.ec.europa.eu — EU Blue Card in Slovenia, fees EUR 70/102, card EUR 15.47 (official EU Immigration Portal)", url: "https://home-affairs.ec.europa.eu/policies/migration-and-asylum/eu-immigration-portal/eu-blue-card/eu-blue-card-slovenia_en" };

export const SCHENGEN_DESTS = new Set(["Germany", "France", "Spain", "Italy", "Netherlands", "Portugal", "Hungary", "Austria", "Belgium", "Czechia", "Denmark", "Estonia", "Finland", "Greece", "Latvia", "Lithuania", "Luxembourg", "Malta", "Poland", "Slovakia", "Slovenia", "Sweden", "Croatia", "Iceland", "Norway", "Switzerland", "Liechtenstein", "Bulgaria", "Romania"]);
/* EU member states (29 Dec 2026): Ireland is in the EU and uses €
   but is NOT in Schengen — EU/€ mentions are in-scope for EU
   destinations, while "Schengen" stays allowed only above. */
export const EU_DESTS = new Set(["Austria", "Belgium", "Bulgaria", "Croatia", "Cyprus", "Czechia", "Denmark", "Estonia", "Finland", "France", "Germany", "Greece", "Hungary", "Ireland", "Italy", "Latvia", "Lithuania", "Luxembourg", "Malta", "Netherlands", "Poland", "Portugal", "Romania", "Slovakia", "Slovenia", "Spain", "Sweden"]);

const q = (en: string, ur: string, urdu: string, ar: string): Quad => [en, ur, urdu, ar];
const step = (n: number, text: Quad, links: Link[] = [], fee?: Quad, time?: Quad): ScopedStep => ({
  text: text.map((entry, i) => `${["Step", "Step", "قدم", "الخطوة"][i]} ${n} — ${entry}`) as Quad,
  links,
  ...(fee ? { fee } : {}),
  ...(time ? { time } : {}),
});

/* ---------------- Neutral steps: only the selected country ------- */
function neutralSteps(door: string, dest: string): ScopedStep[] {
  const d = dest || "your destination country";
  const apply = q(
    `Apply only through the official ${d} government / embassy / consulate channel for the country where you live. Create your own account there; never give your password or OTP to anyone, and pay only the fee shown inside the official portal — never to a personal account or agent.`,
    `Sirf official ${d} government / embassy / consulate channel se apply karein, apne rehne walay mulk se. Wahan apna account khud banayein; password ya OTP kisi ko na dein, aur sirf official portal mein dikhne wali fees dein — personal account ya agent ko kabhi nahi.`,
    `صرف سرکاری ${d} حکومت / سفارت خانہ / قونصل خانہ چینل سے اپلائی کریں، اپنے رہائشی ملک سے۔ وہاں اپنا اکاؤنٹ خود بنائیں؛ پاس ورڈ یا OTP کسی کو نہ دیں، اور صرف سرکاری پورٹل میں دکھنے والی فیس دیں۔`,
    `قدّم فقط عبر قناة حكومة/سفارة/قنصلية ${d} الرسمية في بلد إقامتك. أنشئ حسابك بنفسك هناك؛ لا تعطِ كلمة المرور أو OTP لأحد، وادفع فقط الرسوم الظاهرة داخل البوابة الرسمية.`);
  const finish = q(
    `Give biometrics / attend the appointment only at the official centre, keep every receipt, and track the decision only on the official ${d} website. Nobody can guarantee a visa — never pay for a guarantee.`,
    `Biometrics / appointment sirf official centre mein dein, har receipt mehfooz rakhein, aur faisla sirf official ${d} website par check karein. Visa ki guarantee koi nahi de sakta — guarantee ke paisay kabhi na dein.`,
    `بائیو میٹرکس / اپائنٹمنٹ صرف سرکاری مرکز میں دیں، ہر رسید محفوظ رکھیں، اور فیصلہ صرف سرکاری ${d} ویب سائٹ پر چیک کریں۔ ویزا کی ضمانت کوئی نہیں دے سکتا۔`,
    `أعطِ البصمات / احضر الموعد في المركز الرسمي فقط، واحتفظ بكل إيصال، وتتبّع القرار في موقع ${d} الرسمي فقط. لا أحد يضمن تأشيرة.`);
  const byDoor: Record<string, Quad[]> = {
    family: [
      q(`Decide first: a short visit to family in ${d}, or living together long-term in ${d}. A short visit is a visitor route; living together is a family/spouse residence or sponsorship route. The wrong route is a refusal risk.`,
        `Pehle faisla karein: ${d} mein family se short visit, ya ${d} mein long-term saath rehna. Short visit visitor route hai; saath rehna family/spouse residence ya sponsorship route hai. Ghalat route refusal ka risk hai.`,
        `پہلے فیصلہ کریں: ${d} میں خاندان سے مختصر ملاقات، یا ${d} میں طویل مدتی ساتھ رہنا۔ مختصر ملاقات وزٹر راستہ ہے؛ ساتھ رہنا خاندان/شریک حیات رہائش یا اسپانسرشپ راستہ ہے۔`,
        `قرر أولاً: زيارة قصيرة للعائلة في ${d}، أم العيش معاً طويلاً في ${d}. الزيارة القصيرة مسار زائر؛ والعيش معاً مسار إقامة/كفالة عائلة/زوج.`),
      q(`Check your family member's status in ${d}: a citizen / permanent resident usually sponsors through the family route; a family member on a work or student visa usually means a dependant route instead. Confirm which route ${d} gives for your exact relationship on the official ${d} page.`,
        `${d} mein family member ka status check karein: citizen / permanent resident aam tor par family route se sponsor karta hai; work ya student visa par ho to aam tor par dependant route hota hai. Apne exact rishtay ke liye ${d} konsa route deta hai, official ${d} page par confirm karein.`,
        `${d} میں خاندان کے فرد کی حیثیت چیک کریں: شہری / مستقل رہائشی عام طور پر خاندانی راستے سے اسپانسر کرتا ہے؛ ورک یا اسٹوڈنٹ ویزا پر ہو تو عام طور پر ڈیپنڈنٹ راستہ ہوتا ہے۔`,
        `تحقق من وضع فرد عائلتك في ${d}: المواطن/المقيم الدائم يكفل عادة عبر مسار العائلة؛ ومن على تأشيرة عمل/دراسة فالمسار عادة للمرافقين.`),
      q(`Prepare relationship proof: marriage certificate for a spouse, birth certificates for parents/children, family registration where asked, your family member's status proof in ${d}, invitation and host address, and income/housing proof where the ${d} route asks. Attest and translate only where ${d} officially asks.`,
        `Rishta saboot tayyar karein: spouse ke liye marriage certificate, walidain/bachon ke birth certificates, jahan manga jaye family registration, ${d} mein family member ka status saboot, invitation aur host address, aur jahan ${d} route mange income/housing saboot. Attestation/translation sirf jahan ${d} officially mange.`,
        `رشتہ ثبوت تیار کریں: شریک حیات کے لیے شادی سرٹیفکیٹ، والدین/بچوں کے پیدائش سرٹیفکیٹس، ${d} میں خاندان کے فرد کی حیثیت کا ثبوت، دعوت اور میزبان پتہ۔`,
        `جهّز إثبات العلاقة: شهادة زواج للزوج، شهادات ميلاد للوالدين/الأطفال، إثبات وضع فرد عائلتك في ${d}، الدعوة وعنوان المضيف.`),
      apply, finish,
    ],
    business: [
      q(`Confirm your activity in ${d} is a business visit: meetings, conference, interview, negotiating/signing deals, trade fair to promote (not sell), training. Paid work for a company in ${d} needs a work route, not a business visit.`,
        `Confirm karein ${d} mein aap ki activity business visit hai: meetings, conference, interview, deal negotiate/sign, trade fair mein promote (bechna nahi), training. ${d} ki company ke liye paid kaam ho to work route chahiye.`,
        `تصدیق کریں ${d} میں آپ کی سرگرمی کاروباری وزٹ ہے: میٹنگ، کانفرنس، انٹرویو، معاہدہ، تجارتی میلہ۔ ${d} کی کمپنی کے لیے معاوضہ والا کام ہو تو ورک راستہ چاہیے۔`,
        `أكّد أن نشاطك في ${d} زيارة أعمال: اجتماعات، مؤتمر، مقابلة، تفاوض/توقيع، معرض تجاري. العمل المدفوع لشركة في ${d} يحتاج مسار عمل.`),
      q(`Get the invitation letter from the host company in ${d}: company letterhead, signed/stamped, your name, purpose, exact dates, host name/address/contact and who pays. Without an invitation the case is weak.`,
        `${d} ki host company se invitation letter lein: company letterhead, sign/stamp, aap ka naam, maqsad, exact dates, host naam/address/contact aur kon pay karega. Invitation ke baghair case kamzor hota hai.`,
        `${d} کی میزبان کمپنی سے دعوت نامہ لیں: لیٹر ہیڈ، دستخط/مہر، آپ کا نام، مقصد، درست تاریخیں، میزبان نام/پتہ۔`,
        `احصل على خطاب الدعوة من الشركة المضيفة في ${d}: ترويسة الشركة، توقيع/ختم، اسمك، الغرض، التواريخ الدقيقة، اسم المضيف وعنوانه.`),
      q(`Prepare documents: passport, your company/employer letter (role, salary, leave approval), business registration/tax papers, bank statements, hotel and flight reservation, and travel insurance where ${d} requires it.`,
        `Documents tayyar karein: passport, apni company/employer letter (role, salary, leave approval), business registration/tax papers, bank statements, hotel aur flight reservation, aur jahan ${d} mange travel insurance.`,
        `دستاویزات تیار کریں: پاسپورٹ، اپنی کمپنی/آجر خط، کاروباری رجسٹریشن، بینک اسٹیٹمنٹ، ہوٹل و پرواز بکنگ۔`,
        `جهّز المستندات: جواز السفر، خط شركتك/صاحب عملك، تسجيل النشاط، كشوف بنكية، حجز فندق وطيران.`),
      apply, finish,
    ],
    medical: [
      q(`Emergency first: if life is in danger, go to the nearest hospital/emergency now — visa paperwork comes later. For planned treatment in ${d}, get your home doctor's referral letter (diagnosis and treatment needed).`,
        `Emergency pehle: jaan ko khatra ho to foran qareebi hospital/emergency jayein — visa paperwork baad mein. ${d} mein planned ilaaj ke liye apne doctor ka referral letter lein (bimari aur ilaaj jo chahiye).`,
        `ایمرجنسی پہلے: جان کو خطرہ ہو تو فوراً قریبی اسپتال جائیں۔ ${d} میں منصوبہ بند علاج کے لیے ڈاکٹر کا ریفرل خط لیں۔`,
        `الطوارئ أولاً: اذهب لأقرب مستشفى فوراً. للعلاج المخطط في ${d} احصل على خطاب إحالة من طبيبك.`),
      q(`Get the hospital confirmation letter from the treating hospital in ${d}: they accept you, treatment name, estimated cost and dates. Without this letter a medical case for ${d} is weak.`,
        `${d} ke ilaaj walay hospital se confirmation letter lein: wo aap ko accept karte hain, ilaaj ka naam, estimated cost aur dates. Is letter ke baghair ${d} medical case kamzor hota hai.`,
        `${d} کے علاج کرنے والے اسپتال سے تصدیقی خط لیں: قبولیت، علاج کا نام، تخمینی لاگت، تاریخیں۔`,
        `احصل على خطاب تأكيد من المستشفى المعالج في ${d}: القبول، اسم العلاج، التكلفة التقديرية، التواريخ.`),
      q(`Prepare money proof for treatment + travel + stay in ${d} (bank statements, sponsor or insurance letter), your medical records, and companion documents if someone travels with you. ${d} sets how many attendants are allowed — confirm on the official ${d} page.`,
        `${d} mein ilaaj + safar + stay ke paisay ka proof tayyar karein (bank statements, sponsor ya insurance letter), medical records, aur saath janay walay ke documents. Kitne attendant allowed hain, ${d} tay karta hai — official ${d} page par confirm karein.`,
        `${d} میں علاج + سفر + قیام کے پیسے کا ثبوت تیار کریں، طبی ریکارڈز، اور ساتھ جانے والے کی دستاویزات۔`,
        `جهّز إثبات مال العلاج + السفر + الإقامة في ${d}، والسجلات الطبية، ومستندات المرافق إن سافر معك.`),
      apply, finish,
    ],
    transit: [
      q(`Check your transit type in ${d}: stay airside inside the airport transit area, leave the airport / change airport, or pass through by land. Each has different rules — confirm the exact rule for your passport on the official ${d} page and with your airline before you fly.`,
        `${d} mein apni transit type check karein: airport transit area ke andar rehna, airport se bahir jana / airport change, ya land se guzarna. Har ek ke rules alag hain — apne passport ke liye exact rule official ${d} page aur airline se confirm karein.`,
        `${d} میں اپنی ٹرانزٹ قسم چیک کریں: ایئرپورٹ ٹرانزٹ ایریا کے اندر رہنا، ایئرپورٹ سے باہر جانا، یا زمینی گزرنا۔ ہر ایک کے قواعد الگ ہیں۔`,
        `تحقق من نوع عبورك في ${d}: البقاء داخل منطقة العبور، مغادرة المطار، أو المرور براً. لكل نوع قواعد مختلفة.`),
      q(`Prepare documents: passport, confirmed onward ticket, destination visa where required, and your full itinerary. Collecting baggage landside or leaving the transit area in ${d} generally needs a stronger visa than airside transit.`,
        `Documents tayyar karein: passport, confirmed onward ticket, jahan lazmi ho destination visa, aur poora itinerary. ${d} mein baggage landside lena ya transit area se bahir jana ho to aam tor par mazboot visa chahiye.`,
        `دستاویزات تیار کریں: پاسپورٹ، تصدیق شدہ اگلا ٹکٹ، منزل کا ویزا، مکمل سفرنامہ۔`,
        `جهّز المستندات: جواز، تذكرة متابعة مؤكدة، تأشيرة الوجهة إن لزمت، خط سير كامل.`),
      apply, finish,
    ],
    study: [
      q(`Choose the university and course in ${d} from your options, then open only that university's official website from the card and confirm course, fees, deadline and entry requirements there.`,
        `${d} mein university aur course options se choose karein, phir card se sirf us university ki official website khol kar course, fees, deadline aur entry requirements wahin confirm karein.`,
        `${d} میں یونیورسٹی و کورس منتخب کریں، پھر کارڈ سے صرف اس یونیورسٹی کی سرکاری ویب سائٹ کھول کر تصدیق کریں۔`,
        `اختر الجامعة والدورة في ${d}، ثم افتح موقع تلك الجامعة الرسمي فقط من البطاقة وأكّد التفاصيل هناك.`),
      q(`Prepare documents: transcripts/degrees (attested where asked), passport, language test if required, statement of purpose, recommendation letters and CV.`,
        `Documents tayyar karein: transcripts/degrees (jahan manga jaye attested), passport, language test agar lazmi ho, statement of purpose, recommendation letters aur CV.`,
        `دستاویزات تیار کریں: ٹرانسکرپٹ/ڈگری، پاسپورٹ، زبان ٹیسٹ، خطاب غرض، سفارشی خطوط، CV۔`,
        `جهّز المستندات: كشوف/شهادات، جواز، اختبار لغة إن لزم، خطاب غرض، خطابات توصية، سيرة ذاتية.`),
      q(`Apply on the university's official portal yourself before the deadline. When the offer letter arrives, accept it officially and pay only to the university account shown on its official site.`,
        `Deadline se pehle university ke official portal par khud apply karein. Offer letter aaye to officially accept karein aur payment sirf university ke official site par diye account mein karein.`,
        `آخری تاریخ سے پہلے یونیورسٹی کے سرکاری پورٹل پر خود اپلائی کریں۔ آفر لیٹر آئے تو سرکاری قبول کریں۔`,
        `قدّم بنفسك في بوابة الجامعة الرسمية قبل الموعد النهائي. عند وصول خطاب القبول اقبل رسمياً.`),
      q(`Then apply for the ${d} student visa on the official ${d} government site with your offer letter, funds proof and insurance, and give biometrics at the official centre in your country of residence.`,
        `Phir official ${d} government site par offer letter, funds proof aur insurance ke saath ${d} student visa apply karein, aur rehne walay mulk ke official centre mein biometrics dein.`,
        `پھر سرکاری ${d} حکومت سائٹ پر آفر لیٹر، فنڈز ثبوت اور انشورنس کے ساتھ اسٹوڈنٹ ویزا اپلائی کریں۔`,
        `ثم قدّم لتأشيرة طالب ${d} في موقع حكومة ${d} الرسمي مع خطاب القبول وإثبات الأموال والتأمين.`),
      finish,
    ],
    work: [
      q(`Job offer first: a work route for ${d} normally needs a real employer in ${d} and a contract. Verify the employer on its official company website/registry. A fake job offer asks for money first — that is a scam.`,
        `Pehle job offer: ${d} work route ke liye aam tor par ${d} mein asal employer aur contract chahiye. Employer ko us ki official company website/registry par verify karein. Fake job offer pehle paisay mangta hai — ye scam hai.`,
        `پہلے ملازمت کی پیشکش: ${d} ورک راستے کے لیے عام طور پر اصل آجر و معاہدہ چاہیے۔ جعلی پیشکش پہلے پیسے مانگتی ہے — یہ اسکیم ہے۔`,
        `عرض العمل أولاً: مسار عمل ${d} يحتاج عادة صاحب عمل حقيقياً في ${d} وعقداً. العرض المزيف يطلب المال أولاً.`),
      q(`Prepare documents: passport, CV, degrees/experience letters (attested where required), contract, and police/medical certificates where ${d} officially requires them.`,
        `Documents tayyar karein: passport, CV, degrees/experience letters (jahan lazmi ho attested), contract, aur police/medical certificates jahan ${d} officially mange.`,
        `دستاویزات تیار کریں: پاسپورٹ، CV، ڈگری/تجربہ خطوط، معاہدہ، پولیس/میڈیکل سرٹیفکیٹ جہاں لازم ہو۔`,
        `جهّز المستندات: جواز، سيرة ذاتية، شهادات/خبرة، عقد، شهادات شرطة/طبية عند اللزوم.`),
      q(`The employer in ${d} usually applies for work-permit approval first; then you apply for the ${d} work visa on the official ${d} government site from your option card.`,
        `${d} ka employer aam tor par pehle work permit approval ke liye apply karta hai; phir aap option card se official ${d} government site par ${d} work visa apply karte hain.`,
        `${d} کا آجر پہلے ورک پرمٹ منظوری لیتا ہے؛ پھر آپ سرکاری ${d} حکومت سائٹ پر ویزا اپلائی کرتے ہیں۔`,
        `صاحب العمل في ${d} يطلب تصريح العمل أولاً؛ ثم تقدّم أنت لتأشيرة عمل ${d} في موقع حكومة ${d} الرسمي.`),
      apply, finish,
    ],
    visit: [
      q(`Plan your ${d} visit: exact dates, cities, where you will stay (hotel booking or host invitation with address) and your return plan. A weak plan makes a weak case.`,
        `Apna ${d} visit plan karein: exact dates, sheher, kahan thehrenge (hotel booking ya host invitation address ke saath) aur wapsi ka plan. Kamzor plan kamzor case banata hai.`,
        `اپنا ${d} وزٹ منصوبہ بنائیں: درست تاریخیں، شہر، قیام کی جگہ، واپسی کا منصوبہ۔`,
        `خطط لزيارتك إلى ${d}: تواريخ دقيقة، مدن، مكان الإقامة، خطة العودة.`),
      q(`Prepare documents: passport, bank statements, job/business/study proof and leave letter, family ties at home, hotel/flight reservation, and travel insurance where ${d} requires it.`,
        `Documents tayyar karein: passport, bank statements, job/business/study proof aur leave letter, ghar family ties, hotel/flight reservation, aur jahan ${d} mange travel insurance.`,
        `دستاویزات تیار کریں: پاسپورٹ، بینک اسٹیٹمنٹ، ملازمت/کاروبار/تعلیم ثبوت، ہوٹل/پرواز بکنگ۔`,
        `جهّز المستندات: جواز، كشوف بنكية، إثبات عمل/دراسة، حجز فندق/طيران، تأمين سفر إن لزم.`),
      apply,
      q(`Attend biometrics/interview honestly: purpose, days, money and return plan. A visit visa for ${d} never allows work in ${d}.`,
        `Biometrics/interview mein sach batayein: maqsad, din, paisa aur wapsi plan. ${d} visit visa par ${d} mein kaam kabhi allowed nahi.`,
        `بائیو میٹرکس/انٹرویو میں سچ بتائیں: مقصد، دن، پیسہ اور واپسی منصوبہ۔ ${d} وزٹ ویزا پر کام جائز نہیں۔`,
        `في البصمات/المقابلة كن صادقاً: الغرض، الأيام، المال، خطة العودة. تأشيرة زيارة ${d} لا تسمح بالعمل في ${d}.`),
      finish,
    ],
    hajj: [
      q(`Hajj/Umrah travel is to Saudi Arabia. If ${d} is selected as the destination, change the destination above to Saudi Arabia so only the Saudi Arabia route shows.`,
        `Hajj/Umrah ka safar Saudi Arabia ka hota hai. Agar destination ${d} select hai to oopar destination Saudi Arabia kar dein taake sirf Saudi Arabia ka route dikhe.`,
        `حج/عمرہ کا سفر سعودی عرب کا ہوتا ہے۔ اگر منزل ${d} منتخب ہے تو اوپر منزل سعودی عرب کر دیں۔`,
        `سفر الحج/العمرة إلى السعودية. إن كانت الوجهة المختارة ${d} فغيّر الوجهة أعلاه إلى السعودية.`),
    ],
  };
  const texts = byDoor[door] ?? byDoor.visit!;
  return texts.map((text, i) => step(i + 1, text));
}

/* ---------------- China: verified official route ------------------ */
function chinaSteps(door: string): ScopedStep[] {
  const applyOnline = q(
    "Apply yourself on the official China Online Visa Application portal below: register with your own email, choose the Chinese embassy/consulate for the country where you live, fill the form and upload your documents for online review. After online approval, submit your passport and originals where the portal tells you, then collect the visa and pay only the official fee there.",
    "Neeche official China Online Visa Application portal par khud apply karein: apni email se register karein, apne rehne walay mulk ki Chinese embassy/consulate choose karein, form bharein aur documents upload kar ke online review ke liye bhejein. Online approval ke baad passport aur originals wahan jama karein jahan portal bataye, phir visa lein aur sirf official fees wahin dein.",
    "نیچے سرکاری چائنا آن لائن ویزا پورٹل پر خود اپلائی کریں: اپنی ای میل سے رجسٹر کریں، اپنے رہائشی ملک کی چینی سفارت خانہ/قونصل خانہ منتخب کریں، فارم بھریں اور دستاویزات اپ لوڈ کریں۔ آن لائن منظوری کے بعد پاسپورٹ اور اصل دستاویزات جمع کریں۔",
    "قدّم بنفسك في بوابة طلب تأشيرة الصين الرسمية أدناه: سجّل ببريدك، اختر سفارة/قنصلية الصين في بلد إقامتك، املأ النموذج وارفع مستنداتك للمراجعة. بعد الموافقة قدّم جوازك والأصول حيث تخبرك البوابة.");
  const basic = q(
    "Basic documents for every China visa: passport valid 6+ months with blank visa pages, completed online application form, recent white-background photo, and proof of legal stay if you apply outside your passport country.",
    "Har China visa ke basic documents: passport 6+ mahinay valid khali visa pages ke saath, mukammal online application form, recent white-background photo, aur agar passport walay mulk se bahir apply karein to legal stay ka proof.",
    "ہر چائنا ویزا کی بنیادی دستاویزات: پاسپورٹ 6+ مہینے کارآمد، مکمل آن لائن فارم، حالیہ سفید پس منظر تصویر۔",
    "المستندات الأساسية لكل تأشيرة صين: جواز صالح 6+ أشهر، نموذج إلكتروني مكتمل، صورة حديثة بخلفية بيضاء.");
  const links = [CHINA_APPLY, CHINA_INSTRUCTIONS];
  if (door === "family") return [
    step(1, q(
      "China family route — first check WHO is in China. Family member is a Chinese citizen or has Chinese permanent residence: Q1 for family reunion over 180 days, Q2 for visiting relatives up to 180 days. Family member is a foreigner working or studying in China: S1 for spouse/parents/children under 18/parents-in-law over 180 days, S2 for family visit up to 180 days.",
      "China family route — pehle dekhein China mein KON hai. Family member Chinese citizen hai ya us ke paas Chinese permanent residence hai: Q1 family reunion 180 din se zyada, Q2 relatives visit 180 din tak. Family member China mein kaam ya study karne wala foreigner hai: S1 spouse/walidain/18 se kam bachay/sasural walidain ke liye 180 din se zyada, S2 family visit 180 din tak.",
      "چائنا خاندانی راستہ — پہلے دیکھیں چین میں کون ہے۔ خاندان کا فرد چینی شہری ہے یا اس کے پاس چینی مستقل رہائش ہے: Q1 خاندانی ملاپ 180 دن سے زیادہ، Q2 رشتہ داروں کی ملاقات 180 دن تک۔ خاندان کا فرد چین میں کام یا تعلیم کرنے والا غیر ملکی ہے: S1 شریک حیات/والدین/18 سے کم بچوں کے لیے 180 دن سے زیادہ، S2 خاندانی ملاقات 180 دن تک۔",
      "مسار عائلة الصين — تحقق أولاً ممن في الصين. فرد العائلة مواطن صيني أو لديه إقامة دائمة صينية: Q1 للم شمل العائلة أكثر من 180 يوماً، Q2 لزيارة الأقارب حتى 180 يوماً. فرد العائلة أجنبي يعمل أو يدرس في الصين: S1 للزوج/الوالدين/الأطفال دون 18 أكثر من 180 يوماً، S2 لزيارة العائلة حتى 180 يوماً."), links),
    step(2, q(
      "Invitation letter from your family member in China: your name, date of birth and passport number; purpose, arrival/departure dates, where you will live in China, your relationship and who pays; and the inviter's name, phone, address and signature.",
      "China mein family member ka invitation letter: aap ka naam, date of birth aur passport number; maqsad, arrival/departure dates, China mein kahan rahenge, aap ka rishta aur kon pay karega; aur bulane walay ka naam, phone, address aur signature.",
      "چین میں خاندان کے فرد کا دعوت نامہ: آپ کا نام، تاریخ پیدائش اور پاسپورٹ نمبر؛ مقصد، آمد/روانگی تاریخیں، چین میں کہاں رہیں گے، رشتہ اور کون ادا کرے گا؛ بلانے والے کا نام، فون، پتہ اور دستخط۔",
      "خطاب دعوة من فرد عائلتك في الصين: اسمك وتاريخ ميلادك ورقم جوازك؛ الغرض وتواريخ الوصول/المغادرة ومكان إقامتك في الصين وعلاقتك ومن يدفع؛ واسم الداعي وهاتفه وعنوانه وتوقيعه.")),
    step(3, q(
      "Relationship proof: marriage certificate, birth certificate, or notarised kinship certification showing your relationship. Also the inviter's proof: Chinese ID copy, or foreign passport + Chinese permanent residence permit copy (Q1/Q2); or the inviter's passport + China residence permit copy (S1/S2).",
      "Rishta saboot: marriage certificate, birth certificate, ya notarised kinship certification jo rishta dikhaye. Bulane walay ka proof bhi: Chinese ID copy, ya foreign passport + Chinese permanent residence permit copy (Q1/Q2); ya bulane walay ka passport + China residence permit copy (S1/S2).",
      "رشتہ ثبوت: شادی سرٹیفکیٹ، پیدائش سرٹیفکیٹ، یا نوٹرائزڈ رشتہ سرٹیفیکیشن۔ بلانے والے کا ثبوت بھی: چینی شناختی کارڈ نقل، یا غیر ملکی پاسپورٹ + چینی مستقل رہائش پرمٹ نقل (Q1/Q2)؛ یا بلانے والے کا پاسپورٹ + چین رہائشی پرمٹ نقل (S1/S2)۔",
      "إثبات العلاقة: شهادة زواج أو ميلاد أو شهادة قرابة موثقة. وإثبات الداعي: نسخة هوية صينية، أو جواز أجنبي + نسخة إقامة دائمة صينية (Q1/Q2)؛ أو جواز الداعي + نسخة إقامته في الصين (S1/S2).")),
    step(4, basic),
    step(5, applyOnline, links),
    step(6, q(
      "After entry on Q1 or S1: within 30 days of entering China, apply for a foreigner's residence permit at the exit/entry administration of the local public security organ where you will live in China. Q2/S2 short visits stay within the days printed on the visa. Nobody can guarantee a China visa.",
      "Q1 ya S1 par entry ke baad: China mein dakhil honay ke 30 din ke andar, jahan China mein rahenge wahan ki local public security ke exit/entry administration mein foreigner's residence permit ke liye apply karein. Q2/S2 short visit visa par likhe dinon ke andar rehta hai. China visa ki guarantee koi nahi de sakta.",
      "Q1 یا S1 پر داخلے کے بعد: چین میں داخل ہونے کے 30 دن کے اندر، جہاں چین میں رہیں گے وہاں کی مقامی پبلک سیکیورٹی کے ایگزٹ/انٹری انتظامیہ میں غیر ملکی رہائشی پرمٹ کے لیے اپلائی کریں۔ Q2/S2 مختصر ملاقات ویزا پر لکھے دنوں کے اندر رہتی ہے۔",
      "بعد الدخول بـQ1 أو S1: خلال 30 يوماً من دخول الصين، قدّم لتصريح إقامة أجنبي لدى إدارة الخروج/الدخول في الأمن العام المحلي حيث ستعيش في الصين. زيارات Q2/S2 القصيرة تبقى ضمن أيام التأشيرة.")),
  ];
  const chinaDoor: Record<string, Quad> = {
    business: q("China business route is the M visa for commercial and trade activities. You need documents on the commercial activity from your trade partner in China, or a trade-fair/other invitation letter from the inviting entity or individual in China with your details, visit purpose/dates, relationship and who pays.",
      "China business route M visa hai, commercial aur trade activities ke liye. China ke trade partner ke commercial activity documents, ya China ki inviting company/banday ka trade-fair/invitation letter chahiye jis mein aap ki details, visit maqsad/dates, rishta aur kon pay karega ho.",
      "چائنا کاروباری راستہ M ویزا ہے۔ چین کے تجارتی ساتھی کے دستاویزات یا دعوت نامہ چاہیے۔",
      "مسار أعمال الصين تأشيرة M للأنشطة التجارية. تحتاج مستندات النشاط التجاري من شريكك في الصين أو خطاب دعوة."),
    visit: q("China visit route is the L visa for tourism: round-trip ticket booking, hotel reservation and travel plan, or an invitation letter from an entity/individual in China. Visiting relatives who are Chinese citizens or permanent residents is Q2 (up to 180 days) — see the Family category for Q2 documents.",
      "China visit route L visa hai tourism ke liye: round-trip ticket booking, hotel reservation aur travel plan, ya China ki company/banday ka invitation letter. Chinese citizen ya permanent resident rishtedaron se milna Q2 hai (180 din tak) — Q2 documents ke liye Family category dekhein.",
      "چائنا وزٹ راستہ L ویزا ہے سیاحت کے لیے: واپسی ٹکٹ بکنگ، ہوٹل بکنگ اور سفری منصوبہ، یا دعوت نامہ۔",
      "مسار زيارة الصين تأشيرة L للسياحة: حجز تذكرة ذهاب وعودة وحجز فندق وخطة سفر، أو خطاب دعوة."),
    transit: q("China transit route is the G visa: you need an onward air/train/ship ticket with confirmed date and seat to your destination country or region. Visa-free transit policies exist for some passports and routes — confirm your exact passport and route on the official China pages below before you fly; never assume.",
      "China transit route G visa hai: destination mulk ke liye confirmed date aur seat wala onward air/train/ship ticket chahiye. Kuch passports/routes ke liye visa-free transit policies hain — udaan se pehle apna exact passport aur route neeche official China pages par confirm karein; andaza kabhi na lagayein.",
      "چائنا ٹرانزٹ راستہ G ویزا ہے: منزل کے لیے تصدیق شدہ تاریخ و سیٹ والا اگلا ٹکٹ چاہیے۔",
      "مسار عبور الصين تأشيرة G: تحتاج تذكرة متابعة مؤكدة التاريخ والمقعد إلى وجهتك."),
    study: q("China study route: X1 for study over 180 days, X2 for study up to 180 days. X1 needs the original admission letter from your school/entity in China plus the Visa Application for Study in China form (JW201 or JW202); after entry on X1, apply for a residence permit within 30 days where you will live in China.",
      "China study route: X1 study 180 din se zyada, X2 study 180 din tak. X1 ke liye China ke school/entity ka original admission letter aur Visa Application for Study in China form (JW201 ya JW202) chahiye; X1 entry ke baad 30 din ke andar China mein rehne wali jagah residence permit apply karein.",
      "چائنا اسٹڈی راستہ: X1 تعلیم 180 دن سے زیادہ، X2 تعلیم 180 دن تک۔ X1 کے لیے داخلہ خط اور JW201/JW202 فارم چاہیے۔",
      "مسار دراسة الصين: X1 للدراسة أكثر من 180 يوماً، X2 حتى 180 يوماً. X1 يحتاج خطاب قبول ونموذج JW201 أو JW202."),
    work: q("China work route is the Z visa. For a stay over 90 days you normally submit the Notification Letter of Foreigner's Work Permit in China (or the specific approval document for your work type). After entry, apply for a residence permit within 30 days where you will live in China.",
      "China work route Z visa hai. 90 din se zyada stay ke liye aam tor par Notification Letter of Foreigner's Work Permit in China (ya apne kaam ki qisam ka approval document) jama karte hain. Entry ke baad 30 din ke andar China mein rehne wali jagah residence permit apply karein.",
      "چائنا ورک راستہ Z ویزا ہے۔ 90 دن سے زیادہ قیام کے لیے ورک پرمٹ نوٹیفکیشن خط چاہیے۔ داخلے کے بعد 30 دن کے اندر رہائشی پرمٹ اپلائی کریں۔",
      "مسار عمل الصين تأشيرة Z. للإقامة أكثر من 90 يوماً تقدّم عادة خطاب إشعار تصريح عمل أجنبي في الصين."),
    medical: q("China's official visa category list has no separate medical-treatment category. Do not guess a category: ask the Chinese embassy/consulate for your country of residence which category fits your treatment trip, and prepare the hospital acceptance letter, treatment estimate and funds proof before applying.",
      "China ki official visa category list mein alag medical-treatment category nahi hai. Category ka andaza na lagayein: apne rehne walay mulk ki Chinese embassy/consulate se poochhein ke ilaaj ke safar ke liye konsi category hai, aur hospital acceptance letter, ilaaj estimate aur funds proof pehle tayyar karein.",
      "چین کی سرکاری ویزا فہرست میں الگ طبی علاج زمرہ نہیں ہے۔ زمرے کا اندازہ نہ لگائیں: چینی سفارت خانے سے پوچھیں۔",
      "قائمة فئات تأشيرة الصين الرسمية لا فيها فئة علاج طبي منفصلة. لا تخمّن الفئة: اسأل سفارة/قنصلية الصين."),
  };
  const first = chinaDoor[door];
  if (!first) return neutralSteps(door, "China");
  return [step(1, first, links), step(2, basic), step(3, applyOnline, links),
    step(4, q("Keep every receipt and check the visa category, entries and stay days printed on your China visa before you travel. Nobody can guarantee a China visa.",
      "Har receipt mehfooz rakhein aur safar se pehle apne China visa par likhi category, entries aur stay days check karein. China visa ki guarantee koi nahi de sakta.",
      "ہر رسید محفوظ رکھیں اور سفر سے پہلے چائنا ویزا پر لکھی کیٹیگری، انٹریز اور قیام دن چیک کریں۔",
      "احتفظ بكل إيصال وتحقق من فئة تأشيرة الصين وعدد الدخول وأيام الإقامة قبل السفر."))];
}

/* ------------- Denmark: dedicated Work/SIRI Guide -----------------
   Added 28 Dec 2026 (Talha change request): selecting Denmark for
   Work must not fall back to generic steps. Figures are the SIRI
   amounts announced for 1 Jan 2027 (Collective Agreement
   DKK 333,000 — citizens of 16 listed countries only; Pay Limit /
   Fast Track DKK 571,000; Supplementary Pay Limit DKK 462,000;
   SIRI fee DKK 6,395) — confirm on the official application pages
   launching 1 Jan 2027. The Pakistan-ineligible warning is shown
   when the user's own origin is Pakistan; other origins get the
   same citizenship check without naming a third country, so the
   country-scope matrix stays clean. Step 1 names all 16 eligible
   countries itself (28 Dec 2026 Talha request) so the user does
   not have to rely on the card below; allowedSet() below permits
   exactly those names for Denmark Work and nothing else. Other
   Denmark routes stay open — nothing here closes them. */
export const DENMARK_COLLECTIVE_AGREEMENT_COUNTRIES = [
  "Albania", "Australia", "Brazil", "Canada", "China", "Hong Kong",
  "India", "Japan", "Malaysia", "Moldova", "Montenegro",
  "North Macedonia", "Serbia", "Singapore", "Ukraine",
  "United Kingdom", "United States",
] as const;
function denmarkWorkSteps(origin: string): ScopedStep[] {
  const pakistanOrigin = /pakistan/i.test(origin);
  const links = [DK_SIRI_NEWS, DK_PAY_LIMIT, DK_SUPPLEMENTARY];
  return [
    step(1, pakistanOrigin
      ? q("⚠️ WARNING — PAKISTAN IS NOT ELIGIBLE for Denmark's new Collective Agreement Scheme. From 1 January 2027 this lower-salary route (at least DKK 333,000/year) is ONLY for citizens of 16 listed countries (Albania, Australia, Brazil, Canada, China including Hong Kong, India, Japan, Malaysia, Moldova, Montenegro, North Macedonia, Serbia, Singapore, Ukraine, UK and USA), with a SIRI-certified employer and a job covered by a collective agreement — Pakistan is not on that list. AGENT SCAM WARNING: any agent who asks a Pakistani citizen for money in the name of this scheme is cheating you — no agent can put you on that route. Do not pay.",
          "⚠️ WARNING — PAKISTAN Denmark ki nayi Collective Agreement Scheme ke liye ELIGIBLE NAHI hai. 1 January 2027 se yeh kam-salary route (kam az kam DKK 333,000/saal) SIRF 16 listed mulkon ke shehriyon ke liye hai (Albania, Australia, Brazil, Canada, China bashamool Hong Kong, India, Japan, Malaysia, Moldova, Montenegro, North Macedonia, Serbia, Singapore, Ukraine, UK aur USA), SIRI-certified employer aur collective agreement walay kaam ke saath — Pakistan is list mein nahi hai. AGENT SCAM WARNING: jo agent Pakistani shehri se is scheme ke naam par paisay mangay, woh dhoka de raha hai — koi agent aap ko is route par nahi dal sakta. Paisay na dein.",
          "⚠️ انتباہ — پاکستان ڈنمارک کی نئی Collective Agreement Scheme کے لیے اہل نہیں ہے۔ 1 جنوری 2027 سے یہ کم تنخواہ راستہ (کم از کم DKK 333,000 سالانہ) صرف 16 درج ممالک کے شہریوں کے لیے ہے (Albania, Australia, Brazil, Canada, China including Hong Kong, India, Japan, Malaysia, Moldova, Montenegro, North Macedonia, Serbia, Singapore, Ukraine, UK and USA) — پاکستان اس فہرست میں نہیں ہے۔ ایجنٹ اسکیم انتباہ: جو ایجنٹ پاکستانی شہری سے اس اسکیم کے نام پر پیسے مانگے وہ دھوکا دے رہا ہے۔ پیسے نہ دیں۔",
          "⚠️ تحذير — باكستان غير مؤهلة لنظام الاتفاق الجماعي الجديد في الدنمارك. من 1 يناير 2027 هذا المسار (DKK 333,000 سنوياً على الأقل) لمواطني 16 دولة مدرجة فقط (Albania, Australia, Brazil, Canada, China including Hong Kong, India, Japan, Malaysia, Moldova, Montenegro, North Macedonia, Serbia, Singapore, Ukraine, UK and USA) — باكستان ليست في القائمة. تحذير احتيال: أي وكيل يطلب مالاً من مواطن باكستاني باسم هذا النظام يخدعك. لا تدفع.")
      : q("⚠️ WARNING — Denmark's new Collective Agreement Scheme is NOT open to everyone. From 1 January 2027 this lower-salary route (at least DKK 333,000/year) is ONLY for citizens of 16 listed countries (Albania, Australia, Brazil, Canada, China including Hong Kong, India, Japan, Malaysia, Moldova, Montenegro, North Macedonia, Serbia, Singapore, Ukraine, UK and USA), with a SIRI-certified employer and a job covered by a collective agreement. Check your own citizenship against the official 16-country list in this step before anything else. AGENT SCAM WARNING: any agent who asks you for money in the name of this scheme when your citizenship is not on that list is cheating you. Do not pay.",
          "⚠️ WARNING — Denmark ki nayi Collective Agreement Scheme har kisi ke liye open nahi hai. 1 January 2027 se yeh kam-salary route (kam az kam DKK 333,000/saal) SIRF 16 listed mulkon ke shehriyon ke liye hai (Albania, Australia, Brazil, Canada, China bashamool Hong Kong, India, Japan, Malaysia, Moldova, Montenegro, North Macedonia, Serbia, Singapore, Ukraine, UK aur USA), SIRI-certified employer aur collective agreement walay kaam ke saath. Sab se pehle apni citizenship is step mein di gayi official 16-mulk list se check karein. AGENT SCAM WARNING: agar aap ki citizenship is list mein nahi aur agent is scheme ke naam par paisay mangay to woh dhoka hai. Paisay na dein.",
          "⚠️ انتباہ — ڈنمارک کی نئی Collective Agreement Scheme ہر کسی کے لیے کھلی نہیں ہے۔ 1 جنوری 2027 سے یہ راستہ (کم از کم DKK 333,000 سالانہ) صرف 16 درج ممالک کے شہریوں کے لیے ہے (Albania, Australia, Brazil, Canada, China including Hong Kong, India, Japan, Malaysia, Moldova, Montenegro, North Macedonia, Serbia, Singapore, Ukraine, UK and USA)۔ سب سے پہلے اپنی شہریت اس قدم میں دی گئی سرکاری فہرست سے چیک کریں۔ ایجنٹ اسکیم انتباہ: شہریت فہرست میں نہ ہو اور ایجنٹ اس نام پر پیسے مانگے تو وہ دھوکا ہے۔ پیسے نہ دیں۔",
          "⚠️ تحذير — نظام الاتفاق الجماعي الجديد في الدنمارك ليس مفتوحاً للجميع. من 1 يناير 2027 هذا المسار (DKK 333,000 سنوياً على الأقل) لمواطني 16 دولة مدرجة فقط (Albania, Australia, Brazil, Canada, China including Hong Kong, India, Japan, Malaysia, Moldova, Montenegro, North Macedonia, Serbia, Singapore, Ukraine, UK and USA). تحقق من جنسيتك مقابل القائمة الرسمية في هذه الخطوة أولاً. تحذير احتيال: أي وكيل يطلب مالاً باسم هذا النظام وجنسيتك ليست في القائمة يخدعك. لا تدفع."),
        links),
    step(2, q(pakistanOrigin
        ? "Other Denmark work routes are NOT closed for Pakistan. From 1 January 2027: Pay Limit Scheme and the Fast Track pay-limit track need a salary of at least DKK 571,000/year; the Supplementary Pay Limit Scheme needs at least DKK 462,000/year. Positive List routes also stay open if your job is on the list. Every route needs a real Danish employer offer first — nobody can sell you a Danish job or permit."
        : "Other Denmark work routes stay open if you meet their own conditions. From 1 January 2027: Pay Limit Scheme and the Fast Track pay-limit track need a salary of at least DKK 571,000/year; the Supplementary Pay Limit Scheme needs at least DKK 462,000/year. Positive List routes also stay open if your job is on the list. Every route needs a real Danish employer offer first — nobody can sell you a Danish job or permit.",
        pakistanOrigin
        ? "Pakistan walon ke baqi Denmark work routes band NAHI hain. 1 January 2027 se: Pay Limit Scheme aur Fast Track pay-limit track ke liye salary kam az kam DKK 571,000/saal; Supplementary Pay Limit Scheme ke liye kam az kam DKK 462,000/saal. Positive List routes bhi open hain agar aap ka kaam list mein ho. Har route ke liye pehle asal Danish employer ki offer chahiye — Danish job ya permit koi bech nahi sakta."
        : "Baqi Denmark work routes open hain agar aap un ki apni shartein puri karein. 1 January 2027 se: Pay Limit Scheme aur Fast Track pay-limit track ke liye salary kam az kam DKK 571,000/saal; Supplementary Pay Limit Scheme ke liye kam az kam DKK 462,000/saal. Positive List routes bhi open hain agar aap ka kaam list mein ho. Har route ke liye pehle asal Danish employer ki offer chahiye — Danish job ya permit koi bech nahi sakta.",
        pakistanOrigin
        ? "پاکستان والوں کے باقی ڈنمارک ورک راستے بند نہیں ہیں۔ 1 جنوری 2027 سے: Pay Limit اور Fast Track کے لیے تنخواہ کم از کم DKK 571,000 سالانہ؛ Supplementary Pay Limit کے لیے کم از کم DKK 462,000 سالانہ۔ ہر راستے کے لیے پہلے اصل ڈینش آجر کی پیشکش چاہیے۔"
        : "باقی ڈنمارک ورک راستے کھلے ہیں اگر آپ ان کی شرائط پوری کریں۔ 1 جنوری 2027 سے: Pay Limit اور Fast Track کے لیے تنخواہ کم از کم DKK 571,000 سالانہ؛ Supplementary Pay Limit کے لیے کم از کم DKK 462,000 سالانہ۔ ہر راستے کے لیے پہلے اصل ڈینش آجر کی پیشکش چاہیے۔",
        pakistanOrigin
        ? "مسارات عمل الدنمارك الأخرى ليست مغلقة أمام باكستان. من 1 يناير 2027: Pay Limit وFast Track براتب DKK 571,000 سنوياً على الأقل؛ Supplementary Pay Limit براتب DKK 462,000 سنوياً على الأقل. كل مسار يحتاج عرض صاحب عمل دنماركي حقيقي أولاً."
        : "مسارات عمل الدنمارك الأخرى تبقى مفتوحة إن حققت شروطها. من 1 يناير 2027: Pay Limit وFast Track براتب DKK 571,000 سنوياً على الأقل؛ Supplementary Pay Limit براتب DKK 462,000 سنوياً على الأقل. كل مسار يحتاج عرض صاحب عمل دنماركي حقيقي أولاً."),
      [DK_PAY_LIMIT, DK_SUPPLEMENTARY]),
    step(3, q("Employer first: get a real job offer from a Danish employer that meets your scheme's salary threshold, with a signed contract stating salary and terms. For Fast Track (and the Collective Agreement Scheme) the employer must also be SIRI-certified for that scheme before you can apply. Verify the employer yourself — a fake offer asks for money first, and that is a scam.",
      "Pehle employer: asal Danish employer se job offer lein jo aap ki scheme ki salary hadd puri kare, signed contract ke saath jis mein salary aur terms likhe hon. Fast Track (aur Collective Agreement Scheme) ke liye employer ka us scheme ke liye SIRI-certified hona bhi lazmi hai, tab hi aap apply kar sakte hain. Employer ko khud verify karein — fake offer pehle paisay mangta hai, aur woh scam hai.",
      "پہلے آجر: اصل ڈینش آجر سے ملازمت کی پیشکش لیں جو آپ کی اسکیم کی تنخواہ حد پوری کرے، دستخط شدہ معاہدے کے ساتھ۔ Fast Track کے لیے آجر کا SIRI-certified ہونا بھی لازم ہے۔ آجر کو خود تصدیق کریں — جعلی پیشکش پہلے پیسے مانگتی ہے۔",
      "صاحب العمل أولاً: احصل على عرض عمل حقيقي من صاحب عمل دنماركي يحقق حد راتب نظامك، بعقد موقّع يذكر الراتب والشروط. لـFast Track يجب أن يكون صاحب العمل معتمداً من SIRI لذلك النظام قبل أن تقدّم. تحقق من صاحب العمل بنفسك.")),
    step(4, q("Prepare your documents: passport, signed employment contract / job offer stating salary and terms, and qualification documents for the job. The exact document list is on the official SIRI scheme page for your route below — follow only that list.",
      "Documents tayyar karein: passport, signed employment contract / job offer jis mein salary aur terms likhe hon, aur kaam ke qualification documents. Exact document list neeche aap ki route ki official SIRI scheme page par hai — sirf wahi list follow karein.",
      "دستاویزات تیار کریں: پاسپورٹ، دستخط شدہ معاہدہ/پیشکش جس میں تنخواہ اور شرائط ہوں، اور اہلیت دستاویزات۔ درست فہرست سرکاری SIRI صفحے پر ہے۔",
      "جهّز مستنداتك: جواز، عقد عمل/عرض موقّع يذكر الراتب والشروط، ومستندات مؤهلات العمل. القائمة الدقيقة في صفحة نظام SIRI الرسمية لمسارك أدناه."), links),
    step(5, q("Apply yourself on the official nyidanmark.dk application for your scheme: create a case order ID and pay the SIRI fee only inside the official application. The announced SIRI work-scheme fee from 1 January 2027 is DKK 6,395 (2026 fee DKK 6,810) — the official application pages launch on 1 January 2027, so confirm the exact amount there before paying. Never pay an agent for a Denmark job, employer certification or permit.",
      "Apni scheme ki official nyidanmark.dk application par khud apply karein: case order ID banayein aur SIRI fees sirf official application ke andar dein. 1 January 2027 se announced SIRI work-scheme fees DKK 6,395 hai (2026 fees DKK 6,810) — official application pages 1 January 2027 ko launch hongi, is liye pay karne se pehle exact amount wahin confirm karein. Denmark job, employer certification ya permit ke liye agent ko paisay kabhi na dein.",
      "اپنی اسکیم کی سرکاری nyidanmark.dk درخواست پر خود اپلائی کریں: کیس آرڈر ID بنائیں اور SIRI فیس صرف سرکاری درخواست کے اندر دیں۔ 1 جنوری 2027 سے فیس DKK 6,395 ہے — ادائیگی سے پہلے درست رقم وہیں تصدیق کریں۔ ایجنٹ کو پیسے کبھی نہ دیں۔",
      "قدّم بنفسك في طلب nyidanmark.dk الرسمي لنظامك: أنشئ رقم طلب قضية وادفع رسم SIRI داخل الطلب الرسمي فقط. الرسم المعلن من 1 يناير 2027 هو DKK 6,395 — أكّد المبلغ الدقيق هناك قبل الدفع. لا تدفع لوكيل أبداً."),
      links,
      q("SIRI fee: DKK 6,395 from 1 Jan 2027 (confirm on nyidanmark.dk)", "SIRI fees: DKK 6,395, 1 Jan 2027 se (nyidanmark.dk par confirm karein)", "SIRI فیس: DKK 6,395، 1 جنوری 2027 سے", "رسم SIRI: DKK 6,395 من 1 يناير 2027")),
    step(6, q("Wait for the SIRI decision — do not travel to Denmark to work before your residence and work permit is granted. Keep every receipt and your case order ID safe, and check your case only through the official nyidanmark.dk channel. Nobody can guarantee a Danish work permit.",
      "SIRI ke faislay ka intezar karein — residence aur work permit milne se pehle Denmark kaam ke liye safar na karein. Har receipt aur case order ID mehfooz rakhein, aur case sirf official nyidanmark.dk channel se check karein. Danish work permit ki guarantee koi nahi de sakta.",
      "SIRI کے فیصلے کا انتظار کریں — رہائشی اور ورک پرمٹ ملنے سے پہلے ڈنمارک کام کے لیے سفر نہ کریں۔ ہر رسید محفوظ رکھیں۔ ضمانت کوئی نہیں دے سکتا۔",
      "انتظر قرار SIRI — لا تسافر إلى الدنمارك للعمل قبل منح تصريح الإقامة والعمل. احتفظ بكل إيصال. لا أحد يضمن تصريح عمل دنماركي.")),
  ];
}

/* ------------- 2027 threshold routes (29 Dec 2026) --------------- */
function germanyWorkSteps(): ScopedStep[] {
  return [
    step(1, q("Germany EU Blue Card salary thresholds from 1 Jan 2027: €53,100/year gross standard; €48,108.60/year reduced for shortage occupations, recent graduates whose degree is within 3 years, and qualifying IT specialists — the reduced rate needs Federal Employment Agency approval. The 2026 figures were €50,700 / €45,934.20 — do not plan a 2027 application on the old figures.",
      "Germany EU Blue Card salary hadd 1 Jan 2027 se: €53,100/saal gross standard; €48,108.60/saal reduced shortage occupations, recent graduates jin ki degree 3 saal ke andar hai, aur qualifying IT specialists ke liye — reduced rate par Federal Employment Agency approval lazmi hai. 2026 figures €50,700 / €45,934.20 theen — 2027 application purane figures par plan na karein.",
      "جرمنی EU Blue Card تنخواہ حد 1 جنوری 2027 سے: €53,100 سالانہ معیاری؛ €48,108.60 سالانہ کم شرح۔ 2026 کے اعداد €50,700 / €45,934.20 تھے — 2027 درخواست پرانے اعداد پر نہ بنائیں۔",
      "حدود راتب EU Blue Card في ألمانيا من 1 يناير 2027: €53,100 سنوياً قياسي؛ €48,108.60 سنوياً مخفّض. أرقام 2026 كانت €50,700 / €45,934.20 — لا تخطط لطلب 2027 على الأرقام القديمة."),
      [DE_BLUE_CARD],
      q("Blue Card salary from 1 Jan 2027: €53,100 / €48,108.60 a year gross", "Blue Card salary 1 Jan 2027 se: €53,100 / €48,108.60 saal gross", "Blue Card تنخواہ 1 جنوری 2027 سے: €53,100 / €48,108.60 سالانہ", "راتب Blue Card من 1 يناير 2027: €53,100 / €48,108.60 سنوياً")),
    step(2, q("Job offer first: get a qualified job offer in Germany paying at least the threshold for your case, and prove a recognised academic or comparable qualification. Verify the employer yourself — a fake offer asks for money first, and that is a scam. The threshold is salary paid to you, never a fee to an agent.",
      "Pehle job offer: Germany mein qualified job offer lein jo aap ke case ki hadd ke barabar ya zyada salary de, aur recognised academic/comparable qualification sabit karein. Employer khud verify karein — fake offer pehle paisay mangta hai, woh scam hai. Hadd aap ko milne wali salary hai, agent ki fees kabhi nahi.",
      "پہلے ملازمت کی پیشکش: جرمنی میں اہل پیشکش لیں جو آپ کے کیس کی حد کے برابر تنخواہ دے، اور تسلیم شدہ اہلیت ثابت کریں۔ جعلی پیشکش پہلے پیسے مانگتی ہے۔",
      "عرض العمل أولاً: احصل على عرض عمل مؤهل في ألمانيا براتب يحقق حد حالتك، وأثبت مؤهلاً أكاديمياً معترفاً به. العرض المزيف يطلب المال أولاً.")),
    step(3, q("Apply yourself for the EU Blue Card visa at the German mission for your residence or via the Consular Services Portal, with passport, degree and recognition evidence, job contract stating gross salary, and health insurance. The national visa fee is normally €75 — verify on the German mission page and pay only officially.",
      "Apne rehne walay mulk ki German mission ya Consular Services Portal par EU Blue Card visa khud apply karein: passport, degree aur recognition saboot, gross salary likha job contract, health insurance. National visa fees aam tor par €75 hai — German mission page par verify karein aur payment sirf officially karein.",
      "رہائشی ملک کے جرمن مشن یا قونصلر پورٹل پر خود اپلائی کریں: پاسپورٹ، ڈگری، معاہدہ، صحت انشورنس۔ قومی ویزا فیس عام طور پر €75 ہے۔",
      "قدّم بنفسك لتأشيرة EU Blue Card لدى البعثة الألمانية في بلد إقامتك أو عبر البوابة القنصلية، مع الجواز والشهادة والعقد والتأمين الصحي. رسم التأشيرة الوطنية عادة €75."),
      [DE_BLUE_CARD],
      q("National visa fee normally €75 (verify with German mission)", "National visa fees aam tor par €75 (German mission se verify karein)", "قومی ویزا فیس عام طور پر €75", "رسم التأشيرة الوطنية عادة €75")),
    step(4, q("After arrival in Germany, register your address and get the EU Blue Card residence permit before your entry visa expires. Keep every receipt and track only through official German channels. Nobody can guarantee a Blue Card.",
      "Germany pohanchne ke baad address register karein aur entry visa khatam honay se pehle EU Blue Card residence permit lein. Har receipt mehfooz rakhein aur status sirf official German channels se check karein. Blue Card ki guarantee koi nahi de sakta.",
      "جرمنی پہنچنے کے بعد پتہ رجسٹر کریں اور انٹری ویزا ختم ہونے سے پہلے رہائشی پرمٹ لیں۔ ضمانت کوئی نہیں دے سکتا۔",
      "بعد الوصول إلى ألمانيا سجّل عنوانك واحصل على تصريح إقامة EU Blue Card قبل انتهاء تأشيرة الدخول. لا أحد يضمن Blue Card.")),
  ];
}

function netherlandsWorkSteps(): ScopedStep[] {
  return [
    step(1, q("Netherlands salary criteria from 1 Jan 2027, gross per month without holiday allowance: Highly Skilled Migrant €6,168 (age 30+), €4,523 (under 30), €3,241 reduced; EU Blue Card €6,168, reduced €4,935. Your application date decides which year's figures apply — the 2026 figures were €5,942 / €4,357 / €3,122 and €5,942 / €4,754.",
      "Netherlands salary criteria 1 Jan 2027 se, gross per month holiday allowance ke baghair: Highly Skilled Migrant €6,168 (umar 30+), €4,523 (30 se kam), €3,241 reduced; EU Blue Card €6,168, reduced €4,935. Application date faisla karti hai kis saal ke figures lagenge — 2026 figures €5,942 / €4,357 / €3,122 aur €5,942 / €4,754 theen.",
      "نیدرلینڈز تنخواہ معیار 1 جنوری 2027 سے، ماہانہ مجموعی بغیر چھٹی الاؤنس: €6,168 (30+)، €4,523 (30 سے کم)، €3,241 کم؛ EU Blue Card €6,168، کم €4,935۔ درخواست کی تاریخ فیصلہ کرتی ہے۔",
      "معايير راتب هولندا من 1 يناير 2027، شهرياً إجمالياً دون بدل إجازة: €6,168 (30+)، €4,523 (تحت 30)، €3,241 مخفّض؛ EU Blue Card €6,168، مخفّض €4,935. تاريخ الطلب يقرر أرقام أي سنة تنطبق."),
      [NL_IND_AMOUNTS],
      q("2027 criteria: HSM €6,168/€4,523/€3,241 · Blue Card €6,168/€4,935 a month", "2027 criteria: HSM €6,168/€4,523/€3,241 · Blue Card €6,168/€4,935 mahina", "2027 معیار: €6,168/€4,523/€3,241 · €6,168/€4,935 ماہانہ", "معايير 2027: €6,168/€4,523/€3,241 · €6,168/€4,935 شهرياً")),
    step(2, q("Recognised sponsor first: only a recognised sponsor employer in the Netherlands can hire a Highly Skilled Migrant, and the contract salary must meet the criterion for your case at market rate. A random company promising this visa, or asking you to pay for it, is a scam sign.",
      "Pehle recognised sponsor: Netherlands mein sirf recognised sponsor employer Highly Skilled Migrant hire kar sakta hai, aur contract salary aap ke case ki criterion market rate par puri kare. Random company ka visa wada, ya paisay mangna, scam ki nishani hai.",
      "پہلے تسلیم شدہ اسپانسر: نیدرلینڈز میں صرف تسلیم شدہ اسپانسر آجر Highly Skilled Migrant رکھ سکتا ہے۔ بے ترتیب کمپنی کا وعدہ اسکیم ہے۔",
      "الكفيل المعترف به أولاً: في هولندا لا يوظّف Highly Skilled Migrant إلا صاحب عمل كفيل معترف به، وبراتب يحقق معيار حالتك. وعد شركة عشوائية علامة احتيال.")),
    step(3, q("The sponsor employer applies to the IND for your residence permit. The IND application fee for Highly Skilled Migrant / EU Blue Card is €438 from 1 Jan 2027 (2026 fee €423) — verify on ind.nl. The salary criteria are pay your contract must give you, never a fee to an agent.",
      "Sponsor employer IND mein aap ke residence permit ke liye apply karta hai. Highly Skilled Migrant / EU Blue Card ki IND application fees 1 Jan 2027 se €438 hai (2026 fees €423) — ind.nl par verify karein. Salary criteria aap ko milne wali tankhwah hai, agent ki fees kabhi nahi.",
      "اسپانسر آجر IND میں رہائشی پرمٹ کے لیے اپلائی کرتا ہے۔ IND فیس 1 جنوری 2027 سے €438 ہے (2026 میں €423) — ind.nl پر تصدیق کریں۔",
      "يتقدّم صاحب العمل الكفيل إلى IND لتصريح إقامتك. رسم IND من 1 يناير 2027 هو €438 (كان €423 في 2026) — تحقق في ind.nl."),
      [NL_IND_AMOUNTS],
      q("IND fee €438 from 1 Jan 2027 (verify on ind.nl)", "IND fees €438, 1 Jan 2027 se (ind.nl par verify karein)", "IND فیس €438، 1 جنوری 2027 سے", "رسم IND ‏€438 من 1 يناير 2027")),
    step(4, q("Collect your MVV entry visa if your nationality needs one, travel only after approval, and register in the Netherlands after arrival. Keep every receipt and check your case only through official IND channels. Nobody can guarantee a permit.",
      "Agar aap ki nationality ko MVV entry visa chahiye to woh lein, safar sirf approval ke baad karein, aur Netherlands pohanch kar register karein. Har receipt mehfooz rakhein aur case sirf official IND channels se check karein. Permit ki guarantee koi nahi de sakta.",
      "اگر MVV انٹری ویزا چاہیے تو لیں، سفر صرف منظوری کے بعد کریں، اور نیدرلینڈز پہنچ کر رجسٹر کریں۔ ضمانت کوئی نہیں دے سکتا۔",
      "استلم تأشيرة دخول MVV إن احتاجتها جنسيتك، وسافر بعد الموافقة فقط، وسجّل في هولندا بعد الوصول. لا أحد يضمن تصريحاً.")),
  ];
}

function unitedKingdomWorkSteps(): ScopedStep[] {
  return [
    step(1, q("United Kingdom Graduate visa — only if you are already in the United Kingdom on a Student visa and successfully completed an eligible course there. Its length is decided by your application date, not your graduation or decision date: apply on or before 31 Dec 2026 for 2 years; apply on or after 1 Jan 2027 for 18 months after a bachelor's, master's or other eligible non-doctoral course, or 3 years after a PhD or other doctorate. The Budget announcement about 2 years for graduates of high-compliance universities is not in the Immigration Rules yet — do not plan on it.",
      "United Kingdom Graduate visa — sirf tab jab aap pehle se United Kingdom mein Student visa par hain aur wahan eligible course mukammal kiya hai. Length application date se tay hoti hai, graduation ya decision date se nahi: 31 Dec 2026 ya pehle apply = 2 saal; 1 Jan 2027 ya baad bachelor's/master's/other eligible non-doctoral = 18 months, PhD/doctorate = 3 saal. High-compliance universities ke liye 2 saal wali Budget announcement abhi Immigration Rules mein nahi aayi — is par plan na karein.",
      "برطانیہ Graduate ویزا — صرف تب جب آپ پہلے سے برطانیہ میں Student ویزا پر ہوں اور اہل کورس مکمل کیا ہو۔ مدت درخواست کی تاریخ سے طے ہوتی ہے: 31 دسمبر 2026 تک = 2 سال؛ 1 جنوری 2027 سے = 18 مہینے، PhD = 3 سال۔ بجٹ اعلان ابھی Immigration Rules میں نہیں آیا۔",
      "تأشيرة Graduate في بريطانيا — فقط إن كنت في بريطانيا أصلاً بتأشيرة طالب وأكملت دورة مؤهلة هناك. المدة يقررها تاريخ الطلب: حتى 31 ديسمبر 2026 = سنتان؛ من 1 يناير 2027 = 18 شهراً، والدكتوراه = 3 سنوات. إعلان الميزانية ليس في قواعد الهجرة بعد."),
      [UK_GRADUATE],
      q("Apply by 31 Dec 2026: 2 years · From 1 Jan 2027: 18 months (PhD 3 years)", "31 Dec 2026 tak apply: 2 saal · 1 Jan 2027 se: 18 months (PhD 3 saal)", "31 دسمبر 2026 تک: 2 سال · 1 جنوری 2027 سے: 18 مہینے (PhD 3 سال)", "حتى 31 ديسمبر 2026: سنتان · من 1 يناير 2027: 18 شهراً (دكتوراه 3 سنوات)")),
    step(2, q("Check eligibility on GOV.UK: you are in the United Kingdom, your current visa is a Student visa, you completed an eligible course with a licensed sponsor with a track record of compliance, and your provider has told the Home Office you completed it. You do not need a job offer or employer sponsorship for the Graduate visa, and you must apply before your Student visa expires.",
      "GOV.UK par eligibility check karein: aap United Kingdom mein hain, current visa Student visa hai, eligible course licensed sponsor (track record of compliance) se mukammal kiya hai, aur provider ne Home Office ko completion bata di hai. Graduate visa ke liye job offer ya employer sponsorship nahi chahiye, aur Student visa khatam honay se pehle apply lazmi hai.",
      "GOV.UK پر اہلیت چیک کریں: آپ برطانیہ میں ہیں، موجودہ ویزا Student ہے، اہل کورس مکمل کیا ہے۔ ملازمت کی پیشکش لازم نہیں، اور Student ویزا ختم ہونے سے پہلے اپلائی لازم ہے۔",
      "تحقق من الأهلية في GOV.UK: أنت في بريطانيا، تأشيرتك الحالية طالب، أكملت دورة مؤهلة لدى كفيل مرخّص. لا تحتاج عرض عمل، ويجب أن تقدّم قبل انتهاء تأشيرة الطالب.")),
    step(3, q("Apply online yourself on GOV.UK and pay only there: application fee £937 plus Immigration Health Surcharge — £2,070 for 2 years, £1,552.50 for 18 months, £3,105 for 3 years. Prove your identity with the ID Check app or at a UKVCAS service point; decisions usually take about 8 weeks.",
      "GOV.UK par khud online apply karein aur payment sirf wahin karein: application fees £937 plus Immigration Health Surcharge — 2 saal £2,070, 18 months £1,552.50, 3 saal £3,105. Identity ID Check app ya UKVCAS service point se sabit karein; faisla aam tor par 8 haftay lagta hai.",
      "GOV.UK پر خود آن لائن اپلائی کریں: فیس £937 علاوہ ہیلتھ سرچارج — 2 سال £2,070، 18 مہینے £1,552.50، 3 سال £3,105۔ فیصلہ عام طور پر 8 ہفتے۔",
      "قدّم بنفسك عبر الإنترنت في GOV.UK وادفع هناك فقط: رسم £937 إضافة إلى رسم الصحة — سنتان £2,070، 18 شهراً £1,552.50، 3 سنوات £3,105. القرار عادة نحو 8 أسابيع."),
      [UK_GRADUATE],
      q("Fee £937 + surcharge £2,070 / £1,552.50 / £3,105 by length", "Fees £937 + surcharge £2,070 / £1,552.50 / £3,105 length ke hisab se", "فیس £937 + سرچارج £2,070 / £1,552.50 / £3,105", "الرسم £937 + رسم الصحة £2,070 / £1,552.50 / £3,105"),
      q("Decision usually within 8 weeks", "Faisla aam tor par 8 hafton mein", "فیصلہ عام طور پر 8 ہفتوں میں", "القرار عادة خلال 8 أسابيع")),
    step(4, q("Not in the United Kingdom on a Student visa? The Graduate visa does not apply to you yet — use the sponsored work routes on the option cards below instead, and never pay anyone for a job, a sponsorship certificate or a guaranteed visa.",
      "United Kingdom mein Student visa par nahi hain? Graduate visa abhi aap par apply nahi hota — neeche option cards par sponsored work routes dekhein, aur job, sponsorship certificate ya guaranteed visa ke paisay kabhi na dein.",
      "برطانیہ میں Student ویزا پر نہیں ہیں؟ Graduate ویزا ابھی آپ پر لاگو نہیں — نیچے اسپانسر شدہ ورک راستے دیکھیں۔",
      "لست في بريطانيا بتأشيرة طالب؟ تأشيرة Graduate لا تنطبق عليك بعد — انظر مسارات العمل المكفولة في البطاقات أدناه.")),
  ];
}

function belgiumWorkSteps(): ScopedStep[] {
  return [
    step(1, q("Check if you qualify first: this Belgium route is shown for every trade, but the highly qualified / EU Blue Card categories need a highly skilled diploma/qualification and the region salary threshold, and the employer applies for the single permit — your trade alone does not make you eligible. Belgium has no flat national salary figure — the region of your principal place of work decides the threshold. First get a real Belgian employer offer and fix the principal place of work: Flanders, Wallonia or Brussels. The threshold is gross salary your contract must pay you, never an applying fee.",
      "Pehle check karein qualify karte hain ya nahi: yeh Belgium route har trade par dikhaya jata hai, lekin highly qualified / EU Blue Card categories ke liye highly skilled diploma/qualification aur region salary hadd chahiye, aur employer single permit apply karta hai — sirf trade se eligible nahi hotay. Belgium ki koi flat national salary figure nahi — principal place of work wala region hadd tay karta hai. Pehle asal Belgian employer ki offer lein aur principal place of work tay karein: Flanders, Wallonia ya Brussels. Hadd woh gross salary hai jo contract aap ko dega, applying fees kabhi nahi.",
      "بیلجیم کی کوئی یکساں قومی تنخواہ حد نہیں — اصل جائے کار والا علاقہ حد طے کرتا ہے: Flanders، Wallonia یا Brussels۔ حد وہ مجموعی تنخواہ ہے جو معاہدہ آپ کو دے گا، درخواست فیس نہیں۔",
      "لا يوجد رقم راتب وطني موحّد في بلجيكا — منطقة مكان العمل الرئيسي تقرر الحد: Flanders أو Wallonia أو Brussels. الحد هو الراتب الإجمالي الذي يدفعه لك العقد، وليس رسم تقديم.")),
    step(2, q("Flanders principal place of work (gross annual): highly qualified €50,278, reduced €40,222.40, EU Blue Card €65,362, managerial €80,445. Conversion note: local Belgian employment divides the annual amount by 13.92; posting divides it by 12. Confirm your category on the official Flanders pages in this step.",
      "Flanders principal place of work (gross annual): highly qualified €50,278, reduced €40,222.40, EU Blue Card €65,362, managerial €80,445. Conversion note: local Belgian employment mein annual amount ko 13.92 se divide karein; posting mein 12 se. Apni category is step ki official Flanders pages par confirm karein.",
      "Flanders اصل جائے کار (سالانہ مجموعی): highly qualified €50,278، reduced €40,222.40، EU Blue Card €65,362، managerial €80,445۔ مقامی ملازمت میں 13.92 سے تقسیم، posting میں 12 سے۔",
      "مكان العمل الرئيسي في Flanders (سنوياً إجمالياً): مؤهل عالٍ €50,278، مخفّض €40,222.40، EU Blue Card ‏€65,362، إداري €80,445. التوظيف المحلي: اقسم على 13.92؛ الإيفاد: اقسم على 12."),
      [BE_FLANDERS_HQ, BE_FLANDERS_BLUE, BE_FLANDERS_MGR, BE_FLANDERS_WAGES]),
    step(3, q("Wallonia principal place of work (gross annual): highly qualified €54,709 (under 30: €43,767), EU Blue Card €70,741 (less than 3 years' relevant experience: €56,593), management €91,275. Confirm on the official Wallonia page in this step.",
      "Wallonia principal place of work (gross annual): highly qualified €54,709 (30 se kam umar: €43,767), EU Blue Card €70,741 (3 saal se kam relevant experience: €56,593), management €91,275. Is step ki official Wallonia page par confirm karein.",
      "Wallonia اصل جائے کار (سالانہ مجموعی): highly qualified €54,709 (30 سے کم: €43,767)، EU Blue Card €70,741 (3 سال سے کم تجربہ: €56,593)، management €91,275۔",
      "مكان العمل الرئيسي في Wallonia (سنوياً إجمالياً): مؤهل عالٍ €54,709 (تحت 30: €43,767)، EU Blue Card ‏€70,741 (خبرة أقل من 3 سنوات: €56,593)، إدارة €91,275."),
      [BE_WALLONIA]),
    step(4, q("Brussels principal place of work (gross monthly, only basic remuneration counts): highly qualified €4,015.44/month, EU Blue Card €5,148.00/month, management €7,207.20/month. These Brussels figures remain subject to regional government approval — confirm the current figures on the official Brussels page in this step before signing.",
      "Brussels principal place of work (gross monthly, sirf basic remuneration ginti hai): highly qualified €4,015.44/month, EU Blue Card €5,148.00/month, management €7,207.20/month. Yeh Brussels figures regional government approval ke tehat hain — sign karne se pehle is step ki official Brussels page par current figures confirm karein.",
      "Brussels اصل جائے کار (ماہانہ مجموعی، صرف بنیادی معاوضہ گنا جاتا ہے): highly qualified €4,015.44 ماہانہ، EU Blue Card €5,148.00 ماہانہ، management €7,207.20 ماہانہ۔ یہ اعداد علاقائی حکومتی منظوری کے تابع ہیں — دستخط سے پہلے سرکاری صفحے پر تصدیق کریں۔",
      "مكان العمل الرئيسي في Brussels (شهرياً إجمالياً، الأجر الأساسي فقط): مؤهل عالٍ €4,015.44 شهرياً، EU Blue Card ‏€5,148.00 شهرياً، إدارة €7,207.20 شهرياً. هذه الأرقام خاضعة لموافقة الحكومة الإقليمية — أكّدها في الصفحة الرسمية قبل التوقيع."),
      [BE_BRUSSELS]),
    step(5, q("The employer applies for the single permit / work authorisation with the region of the principal place of work, with passport, signed contract stating gross salary, principal place of work and category, and qualification evidence where your category needs it. Check the exact applying fee on that region's official page and pay only officially. Do not travel to Belgium to work before your permit is granted. Nobody can guarantee a Belgian permit.",
      "Employer principal place of work walay region mein single permit / work authorisation apply karta hai: passport, gross salary, principal place of work aur category likha signed contract, aur jahan category mange qualification saboot. Exact applying fees us region ki official page par check karein aur payment sirf officially karein. Permit milne se pehle Belgium kaam ke liye safar na karein. Belgian permit ki guarantee koi nahi de sakta.",
      "آجر اصل جائے کار والے علاقے میں single permit کے لیے اپلائی کرتا ہے۔ درست درخواست فیس اس علاقے کے سرکاری صفحے پر چیک کریں۔ پرمٹ ملنے سے پہلے بیلجیم کام کے لیے سفر نہ کریں۔",
      "يتقدّم صاحب العمل للتصريح الموحّد لدى منطقة مكان العمل الرئيسي. تحقق من رسم التقديم الدقيق في صفحة تلك المنطقة الرسمية وادفع رسمياً فقط. لا تسافر إلى بلجيكا للعمل قبل منح التصريح."),
      [BE_FLANDERS_HQ, BE_WALLONIA, BE_BRUSSELS],
      q("Applying fee: check the official regional page — salary threshold is not a fee", "Applying fees: official regional page check karein — salary hadd fees nahi hai", "درخواست فیس: سرکاری علاقائی صفحہ چیک کریں — تنخواہ حد فیس نہیں", "رسم التقديم: تحقق من صفحة المنطقة الرسمية — حد الراتب ليس رسماً")),
  ];
}

function austriaWorkSteps(): ScopedStep[] {
  return [
    step(1, q("Austria salary thresholds from 1 Jan 2027: EU Blue Card €57,791 gross/year across 14 payments (old 2026 figure: €55,678/year); Red-White-Red Card other key workers €3,705 gross/month plus special payments (old 2026 figure: €3,465/month). Do not plan a 2027 application on the old 2026 figures. The thresholds are gross salary your contract must pay you, never an applying fee.",
      "Austria salary hadd 1 Jan 2027 se: EU Blue Card €57,791 gross/saal, 14 payments mein (purana 2026 figure: €55,678/saal); Red-White-Red Card other key workers €3,705 gross/month plus special payments (purana 2026 figure: €3,465/month). 2027 application purane 2026 figures par plan na karein. Hadd woh gross salary hai jo contract aap ko dega, applying fees kabhi nahi.",
      "آسٹریا تنخواہ حد 1 جنوری 2027 سے: EU Blue Card €57,791 سالانہ، 14 ادائیگیوں میں (پرانا 2026: €55,678)؛ Red-White-Red Card دیگر کلیدی کارکن €3,705 ماہانہ علاوہ خصوصی ادائیگیاں (پرانا 2026: €3,465)۔ حد تنخواہ ہے، درخواست فیس نہیں۔",
      "حدود راتب النمسا من 1 يناير 2027: EU Blue Card ‏€57,791 سنوياً عبر 14 دفعة (رقم 2026 القديم: €55,678)؛ Red-White-Red Card للعمال الرئيسيين الآخرين €3,705 شهرياً إضافة إلى مدفوعات خاصة (رقم 2026 القديم: €3,465). الحد راتب يدفع لك، وليس رسم تقديم."),
      [AT_BLUE_CARD, AT_OTHER_KEY],
      undefined,
      q("2027 thresholds from 1 Jan 2027 — old 2026 figures do not apply", "2027 hadd 1 Jan 2027 se — purane 2026 figures nahi lagenge", "2027 حد 1 جنوری 2027 سے — پرانے 2026 اعداد لاگو نہیں", "حدود 2027 من 1 يناير 2027 — أرقام 2026 القديمة لا تنطبق")),
    step(2, q("Check if you qualify first: this Austria route is shown for every trade, but your trade alone does not make you eligible. Employer first: both routes need a real Austrian employer and job offer. Other key workers also need 55 of 90 points and a labour-market test, and the Red-White-Red Card is generally valid 24 months. Verify the employer yourself — a fake offer asks for money first, and that is a scam.",
      "Pehle check karein qualify karte hain ya nahi: yeh Austria route har trade par dikhaya jata hai, lekin sirf trade se eligible nahi hotay. Pehle employer: dono routes ke liye asal Austrian employer aur job offer lazmi hai. Other key workers ko 55 of 90 points aur labour-market test bhi chahiye, aur Red-White-Red Card aam tor par 24 months valid hota hai. Employer khud verify karein — fake offer pehle paisay mangta hai, woh scam hai.",
      "پہلے آجر: دونوں راستوں کے لیے اصل آسٹرین آجر اور ملازمت کی پیشکش چاہیے۔ دیگر کلیدی کارکنوں کو 90 میں سے 55 پوائنٹس اور لیبر مارکیٹ ٹیسٹ بھی چاہیے؛ کارڈ عام طور پر 24 مہینے کارآمد ہوتا ہے۔",
      "صاحب العمل أولاً: كلا المسارين يحتاج صاحب عمل نمساوياً حقيقياً وعرض عمل. العمال الرئيسيون الآخرون يحتاجون أيضاً 55 من 90 نقطة واختبار سوق عمل، والبطاقة صالحة عادة 24 شهراً."),
      [AT_OTHER_KEY]),
    step(3, q("Confirm the updated 2027 figures on the official Austrian pages in this step before signing or applying — the official portal still displayed the 2026 figures (€55,678/year and €3,465/month) when checked on 29 Dec 2026. Apply through the official Austrian route with passport, signed contract stating gross salary, and qualification/points evidence. Check the exact applying fee on the official page and pay only officially. Do not travel to Austria to work before your card/permit is granted. Nobody can guarantee an Austrian card.",
      "Sign ya apply karne se pehle is step ki official Austrian pages par updated 2027 figures confirm karein — official portal par 29 Dec 2026 check mein abhi 2026 figures (€55,678/saal aur €3,465/month) dikh rahe thay. Official Austrian route se apply karein: passport, gross salary likha signed contract, qualification/points saboot. Exact applying fees official page par check karein aur payment sirf officially karein. Card/permit milne se pehle Austria kaam ke liye safar na karein. Austrian card ki guarantee koi nahi de sakta.",
      "دستخط یا درخواست سے پہلے سرکاری آسٹرین صفحات پر 2027 اعداد تصدیق کریں — 29 دسمبر 2026 کو پورٹل پر ابھی 2026 اعداد تھے۔ درست فیس سرکاری صفحے پر چیک کریں۔ کارڈ ملنے سے پہلے آسٹریا کام کے لیے سفر نہ کریں۔",
      "أكّد أرقام 2027 المحدّثة في الصفحات النمساوية الرسمية قبل التوقيع أو التقديم — البوابة كانت تعرض أرقام 2026 عند فحصها في 29 ديسمبر 2026. تحقق من الرسم الدقيق رسمياً. لا تسافر إلى النمسا للعمل قبل منح البطاقة."),
      [AT_BLUE_CARD, AT_OTHER_KEY],
      q("Applying fee: check the official Austrian page — salary threshold is not a fee", "Applying fees: official Austrian page check karein — salary hadd fees nahi hai", "درخواست فیس: سرکاری آسٹرین صفحہ چیک کریں — تنخواہ حد فیس نہیں", "رسم التقديم: تحقق من الصفحة النمساوية الرسمية — حد الراتب ليس رسماً")),
  ];
}

function polandWorkSteps(origin = ""): ScopedStep[] {
  /* Origin-aware (29 Dec 2026 country-scope): a Pakistan-origin
     user is told plainly the Blue Card cannot be applied for
     directly from Pakistan; any other origin gets the same rule
     without a third-country name leaking into their Guide. */
  const fromPakistan = /pakistan/i.test(origin);
  const directEn = fromPakistan ? "directly from Pakistan" : "directly from outside Poland";
  const directUr = fromPakistan ? "Pakistan se seedha" : "Poland se bahir se seedha";
  return [
    step(1, q("Poland temporary residence-and-work permit (single permit) from 1 Jan 2027: pay must be at least PLN 4,950 gross/month, whatever your working hours or contract type; the minimum hourly rate is PLN 32.30. The old 2026 figure was PLN 4,806/month. WARNING: if your case was filed in 2026 at PLN 4,806 but is decided in 2027, you need an updated contract/annex at the new PLN 4,950 level — arrange it with the employer before the decision. The PLN 4,950 is gross salary paid to you, never an applying fee.",
      "Poland temporary residence-and-work permit (single permit) 1 Jan 2027 se: pay kam az kam PLN 4,950 gross/month, hours ya contract type jo bhi ho; minimum hourly rate PLN 32.30 hai. Purana 2026 figure PLN 4,806/month tha. WARNING: agar case 2026 mein PLN 4,806 par file hua aur faisla 2027 mein ho to updated contract/annex naye PLN 4,950 level par chahiye — faislay se pehle employer ke saath tayyar karein. PLN 4,950 aap ko milne wali gross salary hai, applying fees kabhi nahi.",
      "پولینڈ عارضی رہائش و ورک پرمٹ 1 جنوری 2027 سے: تنخواہ کم از کم PLN 4,950 ماہانہ، اوقات یا معاہدے کی قسم جو بھی ہو؛ کم از کم فی گھنٹہ PLN 32.30۔ پرانا 2026 اعداد PLN 4,806 تھا۔ انتباہ: 2026 میں دائر کیس کا فیصلہ 2027 میں ہو تو نئے PLN 4,950 درجے پر تازہ معاہدہ/ضمیمہ چاہیے۔",
      "تصريح الإقامة المؤقتة والعمل في بولندا من 1 يناير 2027: الأجر PLN 4,950 شهرياً على الأقل مهما كانت الساعات أو نوع العقد؛ الحد الأدنى للساعة PLN 32.30. رقم 2026 القديم كان PLN 4,806. تحذير: قضية قُدّمت في 2026 عند PLN 4,806 وقُرّرت في 2027 تحتاج عقداً محدّثاً/ملحقاً عند مستوى PLN 4,950 الجديد."),
      [PL_MOS_SINGLE, PL_MOS_SINGLE_REQ, PL_MIN_WAGE, PL_MIN_HOURLY],
      undefined,
      q("From 1 Jan 2027: PLN 4,950/month minimum; hourly PLN 32.30", "1 Jan 2027 se: kam az kam PLN 4,950/month; hourly PLN 32.30", "1 جنوری 2027 سے: کم از کم PLN 4,950 ماہانہ؛ فی گھنٹہ PLN 32.30", "من 1 يناير 2027: PLN 4,950 شهرياً على الأقل؛ الساعة PLN 32.30")),
    step(2, q(`Poland EU Blue Card — legal residence in Poland first: when you apply you must already be legally residing in Poland (some stay purposes are excluded), so this card cannot be applied for ${directEn} — first check a legal entry/residence route on the official MOS requirements page in this step. Salary: applications submitted in 2026 need annual gross pay of at least 160,264.08 PLN (monthly gross above 13,355.34 PLN; formula 1.5 x 8,903.56 PLN x 12, the 150% rule) — that is the 2026-applications figure; the 2027 amount is not published yet, check official and do not trust an invented figure. Qualification: at least a 3-year higher-education diploma, or 5 years of professional experience (some professions: 3 years within the last 7 years). The salary is pay to you, never a fee.`,
      `Poland EU Blue Card — pehle Poland mein legal residence: apply ke waqt aap ka Poland mein legally residing hona lazmi hai (kuch stay purposes excluded hain), is liye yeh card ${directUr} apply nahi hota — pehle is step ki official MOS requirements page par legal entry/residence ka rasta check karein. Salary: 2026 mein submit applications ke liye annual gross kam az kam 160,264.08 PLN (monthly gross 13,355.34 PLN se zyada; formula 1.5 x 8,903.56 PLN x 12) — yeh 2026 applications ka figure hai; 2027 amount abhi publish nahi hua, official check karein. Qualification: kam az kam 3-year higher-education diploma, ya 5 years professional experience (kuch professions mein last 7 years mein 3 years). Salary aap ko milne wali pay hai, fees kabhi nahi.`,
      "پولینڈ EU Blue Card: سالانہ مجموعی تنخواہ پچھلے سال کی اوسط اجرت کا کم از کم 150% ہو۔ 2027 رقم ابھی شائع نہیں ہوئی — سرکاری MOS صفحات چیک کریں، گھڑی ہوئی رقم پر بھروسا نہ کریں۔",
      "EU Blue Card في بولندا: الأجر السنوي الإجمالي 150% على الأقل من متوسط أجر السنة السابقة. مبلغ 2027 غير منشور بعد — تحقق من صفحات MOS الرسمية ولا تثق بأي رقم مخترع."),
      [PL_MOS_BLUE_REQ, PL_MOS_BLUE],
      undefined,
      q("Blue Card salary 2026 applications: 160,264.08 PLN/year — 2027 amount check official", "Blue Card salary 2026 applications: 160,264.08 PLN/saal — 2027 amount official check karein", "Blue Card تنخواہ 2026 درخواستوں کے لیے: 160,264.08 PLN سالانہ — 2027 رقم سرکاری طور پر دیکھیں", "راتب Blue Card لطلبات 2026: ‏160,264.08 PLN سنوياً — مبلغ 2027 تحقق رسمياً")),
    step(3, q("Employer and contract first: get a real Polish employer contract stating gross monthly pay (at least PLN 4,950/month from 1 Jan 2027 for the single permit), then apply through the official Polish route with the documents on the official MOS requirements page for your permit. If your case was filed in 2026 at PLN 4,806 and is decided in 2027, add the updated contract/annex at the PLN 4,950 level. EU Blue Card order: contract of at least 6 months, the employer first completes and signs Annex No. 1 electronically in MOS, and only then can you apply through MOS; applying fee exactly 440 PLN paid in advance when submitting (official MOS Q&A in this step, checked 29 Dec 2026); processing 60 days after a complete application; permit for the employment period plus 3 months, at most 3 years. The single-permit applying fee is separate and not confirmed here — check the official MOS page and pay only officially; never mix the two fees. Do not travel to Poland to work before your permit is granted. Nobody can guarantee a Polish permit.",
      "Pehle employer aur contract: asal Polish employer ka contract lein jis mein gross monthly pay likhi ho (single permit ke liye 1 Jan 2027 se kam az kam PLN 4,950/month), phir official Polish route se apply karein, documents official MOS requirements page ke mutabiq. Agar case 2026 mein PLN 4,806 par file hua aur faisla 2027 mein ho to updated contract/annex PLN 4,950 level par lagayein. EU Blue Card order: contract kam az kam 6 months, employer pehle MOS mein Annex No. 1 electronically complete/sign kare, phir hi aap MOS se apply kar sakte hain; applying fees exact 440 PLN, application submit karte waqt advance pay karein (is step ki official MOS Q&A, 29 Dec 2026 check); complete application ke baad processing 60 days; permit employment period se 3 months zyada, zyada se zyada 3 years. Single-permit applying fees alag hai aur yahan confirm nahi — official MOS page check karein aur payment sirf officially karein; dono fees mix na karein. Permit milne se pehle Poland kaam ke liye safar na karein. Polish permit ki guarantee koi nahi de sakta.",
      "پہلے آجر اور معاہدہ: اصل پولش آجر کا معاہدہ لیں جس میں ماہانہ مجموعی تنخواہ ہو (1 جنوری 2027 سے کم از کم PLN 4,950)، پھر سرکاری راستے سے اپلائی کریں۔ 2026 والا کیس 2027 میں فیصلہ ہو تو تازہ معاہدہ/ضمیمہ لگائیں۔ پرمٹ ملنے سے پہلے پولینڈ کام کے لیے سفر نہ کریں۔",
      "صاحب العمل والعقد أولاً: احصل على عقد صاحب عمل بولندي حقيقي يذكر الأجر الشهري الإجمالي (PLN 4,950 على الأقل من 1 يناير 2027)، ثم قدّم عبر الطريق البولندي الرسمي. قضية 2026 المقررة في 2027 تحتاج العقد المحدّث/الملحق. لا تسافر إلى بولندا للعمل قبل منح التصريح."),
      [PL_MOS_SINGLE_REQ, PL_MOS_BLUE_REQ, PL_MOS_BLUE_QA],
      q("Blue Card fee 440 PLN in advance; single-permit fee check official — salary is not a fee", "Blue Card fees 440 PLN advance; single-permit fees official check karein — salary fees nahi hai", "Blue Card فیس 440 PLN پیشگی؛ single-permit فیس سرکاری طور پر دیکھیں — تنخواہ فیس نہیں", "رسم Blue Card ‏440 PLN مقدماً؛ رسم التصريح الموحّد تحقق رسمياً — الراتب ليس رسماً"),
      q("Blue Card processing 60 days after complete application; permit employment + 3 months, max 3 years", "Blue Card processing complete application ke baad 60 days; permit employment + 3 months, zyada se zyada 3 years", "Blue Card پروسیسنگ مکمل درخواست کے بعد 60 دن؛ پرمٹ ملازمت + 3 مہینے، زیادہ سے زیادہ 3 سال", "معالجة Blue Card ‏60 يوماً بعد طلب كامل؛ التصريح مدة العمل + 3 أشهر، بحد أقصى 3 سنوات")),
  ];
}

function luxembourgWorkSteps(): ScopedStep[] {
  return [
    step(1, q("Luxembourg salaried-worker permit needs BOTH things: a contract paying at least the applicable social minimum wage — from 1 Jan 2027 €2,876.60/month gross unqualified and €3,451.92/month gross qualified (old figures, labelled old: €2,771.33/month and €3,325.59/month) — AND the employer's ADEM labour-market certificate. Minimum wage alone does NOT guarantee the permit. The wage amounts are salary paid to you, never an applying fee.",
      "Luxembourg salaried-worker permit ke liye DONO cheezein chahiyein: contract jo kam az kam applicable social minimum wage de — 1 Jan 2027 se €2,876.60/month gross unqualified aur €3,451.92/month gross qualified (purane figures, old label ke saath: €2,771.33/month aur €3,325.59/month) — AUR employer ka ADEM labour-market certificate. Minimum wage akelay permit ki guarantee nahi hai. Wage rakam aap ko milne wali salary hai, applying fees kabhi nahi.",
      "لکسمبرگ salaried-worker پرمٹ کے لیے دونوں چیزیں چاہیے: معاہدہ جو کم از کم قابل اطلاق سماجی کم از کم اجرت دے — 1 جنوری 2027 سے €2,876.60 ماہانہ unqualified اور €3,451.92 ماہانہ qualified (پرانے اعداد: €2,771.33 اور €3,325.59) — اور آجر کا ADEM سرٹیفکیٹ۔ کم از کم اجرت اکیلی پرمٹ کی ضمانت نہیں۔",
      "تصريح العامل بأجر في لوكسمبورغ يحتاج الأمرين معاً: عقد براتب لا يقل عن الحد الأدنى الاجتماعي للأجور المطبق — من 1 يناير 2027 ‏€2,876.60 شهرياً لغير المؤهل و€3,451.92 شهرياً للمؤهل (الأرقام القديمة: €2,771.33 و€3,325.59) — وشهادة ADEM لصاحب العمل. الحد الأدنى وحده لا يضمن التصريح."),
      [LU_SALARIED, LU_SOCIAL_PARAMS],
      undefined,
      q("Minimum wage from 1 Jan 2027: €2,876.60 / €3,451.92 a month + ADEM certificate", "Minimum wage 1 Jan 2027 se: €2,876.60 / €3,451.92 mahina + ADEM certificate", "کم از کم اجرت 1 جنوری 2027 سے: €2,876.60 / €3,451.92 ماہانہ + ADEM سرٹیفکیٹ", "الحد الأدنى من 1 يناير 2027: €2,876.60 / €3,451.92 شهرياً + شهادة ADEM")),
    step(2, q("Employer and ADEM first: get a real Luxembourg employer offer, and the employer declares the vacancy to ADEM (National Employment Agency) for the labour-market test and obtains the certificate authorising them to hire the person of their choice. Verify the employer yourself — a fake offer asks for money first, and that is a scam. Nobody can sell you an ADEM certificate.",
      "Pehle employer aur ADEM: asal Luxembourg employer ki offer lein, aur employer vacancy ADEM (National Employment Agency) mein declare karke labour-market test ke baad certificate hasil kare jo use apni pasand ke shakhs ko hire karne ki ijazat de. Employer khud verify karein — fake offer pehle paisay mangta hai, woh scam hai. ADEM certificate koi bech nahi sakta.",
      "پہلے آجر اور ADEM: اصل لکسمبرگ آجر کی پیشکش لیں، اور آجر خالی آسامی ADEM میں درج کر کے لیبر مارکیٹ ٹیسٹ کے بعد سرٹیفکیٹ حاصل کرے۔ جعلی پیشکش پہلے پیسے مانگتی ہے۔",
      "صاحب العمل وADEM أولاً: احصل على عرض صاحب عمل حقيقي في لوكسمبورغ، ويعلن صاحب العمل الشاغر لدى ADEM لاختبار سوق العمل ويحصل على الشهادة التي تجيز له توظيف من يختار. العرض المزيف يطلب المال أولاً."),
      [LU_SALARIED]),
    step(3, q("Luxembourg EU Blue Card (highly qualified work): one single salary threshold of €65,652/year gross since 3 Mar 2026 — there is no lower shortage-occupation figure, so do not trust anyone quoting one. Contract of at least 6 months and proof of high professional qualifications. The €65,652 is salary paid to you, never a fee.",
      "Luxembourg EU Blue Card (highly qualified kaam): ek hi salary hadd €65,652/saal gross, 3 Mar 2026 se — shortage occupation ka koi kam figure nahi hai, is liye kam figure batane walay par bharosa na karein. Contract kam az kam 6 months aur high professional qualifications ka saboot. €65,652 aap ko milne wali salary hai, fees kabhi nahi.",
      "لکسمبرگ EU Blue Card: ایک ہی تنخواہ حد €65,652 سالانہ، 3 مارچ 2026 سے — کمی والے پیشے کا کوئی کم اعداد نہیں۔ معاہدہ کم از کم 6 مہینے اور اعلیٰ اہلیت کا ثبوت۔",
      "EU Blue Card في لوكسمبورغ: حد راتب واحد €65,652 سنوياً منذ 3 مارس 2026 — لا يوجد رقم أقل لمهن النقص. عقد 6 أشهر على الأقل وإثبات مؤهلات عالية."),
      [LU_BLUE_CARD],
      q("Blue Card salary: €65,652/year gross — single threshold, no shortage figure", "Blue Card salary: €65,652/saal gross — ek hi hadd, shortage figure nahi", "Blue Card تنخواہ: €65,652 سالانہ — ایک ہی حد", "راتب Blue Card: ‏€65,652 سنوياً — حد واحد")),
    step(4, q("Apply yourself before travelling for the long-stay visa D through the Luxembourg diplomatic/consular representation for your country of residence, with passport, criminal-record extract, CV, qualifications, signed contract and (salaried route) the ADEM certificate. Applications submitted from inside Luxembourg are inadmissible. After arrival: commune declaration of arrival, medical check-up, residence-permit application before the visa D expires, and the €80 issuance fee paid only officially — check the exact visa D fee on the official page before paying. Nobody can guarantee a Luxembourg permit.",
      "Safar se pehle apne rehne walay mulk ki Luxembourg diplomatic/consular representation se long-stay visa D khud apply karein: passport, criminal-record extract, CV, qualifications, signed contract aur (salaried route) ADEM certificate. Luxembourg ke andar se di gayi application qabool nahi hoti. Pohanchne ke baad: commune mein declaration of arrival, medical check-up, visa D khatam honay se pehle residence-permit application, aur €80 issuance fees sirf officially — exact visa D fees official page par check karein. Luxembourg permit ki guarantee koi nahi de sakta.",
      "سفر سے پہلے رہائشی ملک کی لکسمبرگ نمائندگی سے طویل قیام ویزا D خود اپلائی کریں۔ پہنچنے کے بعد کمیون میں آمد کا اعلان، طبی معائنہ، رہائشی پرمٹ درخواست اور €80 اجراء فیس صرف سرکاری طور پر۔",
      "قدّم بنفسك قبل السفر لتأشيرة الإقامة الطويلة D عبر تمثيل لوكسمبورغ الدبلوماسي في بلد إقامتك. بعد الوصول: إعلان وصول لدى البلدية، فحص طبي، طلب تصريح إقامة ورسم إصدار €80 رسمياً فقط."),
      [LU_SALARIED, LU_BLUE_CARD],
      q("Issuance fee €80 after approval; visa D fee: check the official page", "Issuance fees €80 approval ke baad; visa D fees: official page check karein", "اجراء فیس €80 منظوری کے بعد؛ ویزا D فیس سرکاری صفحے پر دیکھیں", "رسم الإصدار €80 بعد الموافقة؛ رسم التأشيرة D في الصفحة الرسمية")),
  ];
}

function irelandWorkSteps(): ScopedStep[] {
  return [
    step(1, q("Ireland General Employment Permit salary floors from 1 Mar 2026: generally €36,605/year; €34,009/year if you hold a relevant degree issued by an Irish third-level college in the previous 12 months; €32,691/year for healthcare assistant, home support worker, meat processor operative and horticulture worker. The January 2027 increase will not be implemented — there is no 2027 figure, so do not trust an invented one. The floors are salary paid to you, never an applying fee.",
      "Ireland General Employment Permit salary floors 1 Mar 2026 se: aam tor par €36,605/saal; €34,009/saal agar pichlay 12 months mein Irish third-level college ki relevant degree mili ho; €32,691/saal healthcare assistant, home support worker, meat processor operative aur horticulture worker ke liye. January 2027 increase implement nahi hoga — koi 2027 figure nahi hai, invented figure par bharosa na karein. Floors aap ko milne wali salary hain, applying fees kabhi nahi.",
      "آئرلینڈ General Employment Permit تنخواہ حد 1 مارچ 2026 سے: عام طور پر €36,605 سالانہ؛ €34,009 حالیہ آئرش گریجویٹ؛ €32,691 healthcare assistant / home support / meat / horticulture۔ جنوری 2027 اضافہ نافذ نہیں ہوگا — کوئی 2027 اعداد نہیں۔",
      "حدود راتب General Employment Permit في أيرلندا من 1 مارس 2026: عادة €36,605 سنوياً؛ €34,009 لخريج أيرلندي حديث؛ €32,691 لمساعد الرعاية الصحية/الدعم المنزلي/اللحوم/البستنة. زيادة يناير 2027 لن تُنفّذ — لا يوجد رقم 2027."),
      [IE_GENERAL],
      undefined,
      q("Floors from 1 Mar 2026: €36,605 / €34,009 / €32,691 — no January 2027 increase", "Floors 1 Mar 2026 se: €36,605 / €34,009 / €32,691 — January 2027 increase nahi", "حد 1 مارچ 2026 سے: €36,605 / €34,009 / €32,691 — جنوری 2027 اضافہ نہیں", "الحدود من 1 مارس 2026: €36,605 / €34,009 / €32,691 — لا زيادة يناير 2027")),
    step(2, q("Employer offer first: a real job with a bona fide employer trading in Ireland, in an occupation not on the Ineligible List of Occupations, paying at least your floor. A Labour Market Needs Test is required in most cases and the 50:50 rule applies unless an official exception fits — check both on the official page in this step. Verify the employer yourself; a fake offer asks for money first.",
      "Pehle employer offer: Ireland mein trading karne walay asal employer ki job, jo Ineligible List of Occupations mein na ho, aur salary kam az kam aap ke floor ke barabar ho. Labour Market Needs Test aam tor par lazmi hai aur 50:50 rule lagta hai jab tak official exception na ho — dono is step ki official page par check karein. Employer khud verify karein; fake offer pehle paisay mangta hai.",
      "پہلے آجر پیشکش: آئرلینڈ میں کاروبار کرنے والے اصل آجر کی ملازمت، جو نااہل پیشوں کی فہرست میں نہ ہو۔ Labour Market Needs Test عام طور پر لازم ہے۔",
      "عرض صاحب العمل أولاً: وظيفة حقيقية لدى صاحب عمل يمارس نشاطه في أيرلندا، في مهنة ليست على قائمة المهن غير المؤهلة، وبراتب يحقق حدك. اختبار احتياجات سوق العمل مطلوب في معظم الحالات."),
      [IE_GENERAL]),
    step(3, q("Apply at least 12 weeks before the proposed start date on Employment Permits Online — you or the employer can apply — and pay the processing fee only officially: €1,000 for a permit of 6–24 months, €500 for 6 months or less. Where the employer is the applicant, they may not deduct the fee or any related charge from your pay. After the permit, apply for an entry visa if your nationality needs one; do not travel to work before the permit is granted. Nobody can guarantee a permit.",
      "Proposed start date se kam az kam 12 haftay pehle Employment Permits Online par apply karein — aap ya employer apply kar sakta hai — aur processing fees sirf officially dein: €1,000 permit 6–24 months ke liye, €500 6 months ya kam ke liye. Agar employer applicant hai to woh fees ya koi charge aap ki tankhwah se nahi kaat sakta. Permit ke baad, agar nationality ko entry visa chahiye to woh apply karein; permit milne se pehle kaam ke liye safar na karein. Permit ki guarantee koi nahi de sakta.",
      "مجوزہ آغاز سے کم از کم 12 ہفتے پہلے Employment Permits Online پر اپلائی کریں اور فیس صرف سرکاری طور پر دیں: €1,000 (6–24 مہینے)، €500 (6 مہینے یا کم)۔ آجر درخواست گزار ہو تو فیس آپ کی تنخواہ سے نہیں کاٹ سکتا۔",
      "قدّم قبل 12 أسبوعاً على الأقل من تاريخ البدء المقترح عبر Employment Permits Online وادفع رسم المعالجة رسمياً فقط: €1,000 لتصريح 6–24 شهراً، €500 لستة أشهر أو أقل. إن كان صاحب العمل هو المتقدّم فلا يجوز له خصم الرسم من أجرك."),
      [IE_GENERAL],
      q("Processing fee €1,000 (6–24 months) / €500 (6 months or less)", "Processing fees €1,000 (6–24 months) / €500 (6 months ya kam)", "پروسیسنگ فیس €1,000 (6–24 مہینے) / €500 (6 مہینے یا کم)", "رسم المعالجة €1,000 (6–24 شهراً) / €500 (6 أشهر أو أقل)")),
    step(4, q("Critical Skills is a separate Ireland permit with its own card — its figures stay €40,904 (listed jobs with relevant degree), €68,911 (other eligible jobs) and €36,848 (recent graduates). Do not mix the two permits' floors: General is €36,605 / €34,009 / €32,691 from 1 Mar 2026 with no January 2027 increase.",
      "Critical Skills Ireland ka alag permit hai, us ka apna card hai — us ke figures €40,904 (listed jobs relevant degree ke saath), €68,911 (baqi eligible jobs) aur €36,848 (recent graduates) hi rehte hain. Dono permits ke floors mix na karein: General €36,605 / €34,009 / €32,691 hai 1 Mar 2026 se, January 2027 increase ke baghair.",
      "Critical Skills آئرلینڈ کا الگ پرمٹ ہے — اس کے اعداد €40,904 / €68,911 / €36,848 ہی رہتے ہیں۔ دونوں پرمٹوں کی حدیں نہ ملائیں۔",
      "Critical Skills تصريح أيرلندي منفصل — أرقامه تبقى €40,904 / €68,911 / €36,848. لا تخلط حدود التصريحين.")),
  ];
}

function finlandWorkSteps(): ScopedStep[] {
  return [
    step(1, q("Finland work fees from 1 Jan 2027 (online first residence permit): employed person (labour-market-tested) €1,000, up from €750; specialist / EU Blue Card €530, unchanged. Applications already pending before 1 Jan 2027 stay on the old fees. Pay only in Enter Finland — Migri does not start processing before the fee is paid.",
      "Finland work fees 1 Jan 2027 se (online first residence permit): employed person (labour-market-tested) €1,000, pehle €750 thi; specialist / EU Blue Card €530, wohi rehti hai. Jo applications 1 Jan 2027 se pehle pending hain woh purani fees par rahengi. Payment sirf Enter Finland mein karein — fees diye baghair Migri processing shuru nahi karta.",
      "فن لینڈ ورک فیس 1 جنوری 2027 سے (آن لائن پہلا رہائشی پرمٹ): employed person €1,000 (پہلے €750)؛ specialist / EU Blue Card €530، وہی رہتی ہے۔ 1 جنوری 2027 سے پہلے زیر التوا درخواستیں پرانی فیس پر رہیں گی۔",
      "رسوم عمل فنلندا من 1 يناير 2027 (أول تصريح إقامة عبر الإنترنت): الشخص الموظّف €1,000 بدل €750؛ المختص / EU Blue Card ‏€530 دون تغيير. الطلبات المعلّقة قبل 1 يناير 2027 تبقى على الرسوم القديمة."),
      [FI_EMPLOYED, FI_SPECIALIST],
      q("Fees from 1 Jan 2027: employed €1,000 · specialist/Blue Card €530 online", "Fees 1 Jan 2027 se: employed €1,000 · specialist/Blue Card €530 online", "فیس 1 جنوری 2027 سے: employed €1,000 · specialist/Blue Card €530 آن لائن", "الرسوم من 1 يناير 2027: الموظّف €1,000 · المختص/Blue Card ‏€530 عبر الإنترنت")),
    step(2, q("Salary limits for 2027 are NOT published yet — these are 2026 limits, keep the 2026 label and recheck with Migri in January 2027 before signing: specialist / EU Blue Card at least €3,937/month gross in 2026, fringe benefits not counted; employed person at least €1,600/month gross in 2026 and at least the applicable collective agreement. The limits are salary paid to you, never an applying fee, and anyone quoting a confirmed 2027 limit is inventing it.",
      "2027 salary limits abhi publish NAHI hue — yeh 2026 limits hain, 2026 label rakhein aur sign karne se pehle January 2027 mein Migri se recheck karein: specialist / EU Blue Card kam az kam €3,937/month gross 2026 mein, fringe benefits gine nahi jate; employed person kam az kam €1,600/month gross 2026 mein aur applicable collective agreement ke barabar. Limits aap ko milne wali salary hain, applying fees kabhi nahi, aur confirmed 2027 limit batane wala invented figure de raha hai.",
      "2027 تنخواہ حدود ابھی شائع نہیں ہوئیں — یہ 2026 حدود ہیں، جنوری 2027 میں Migri سے دوبارہ تصدیق کریں: specialist / EU Blue Card کم از کم €3,937 ماہانہ 2026 میں، fringe benefits نہیں گنے جاتے؛ employed person کم از کم €1,600 ماہانہ 2026 میں۔",
      "حدود راتب 2027 غير منشورة بعد — هذه حدود 2026، أعد التحقق مع Migri في يناير 2027 قبل التوقيع: المختص / EU Blue Card ‏€3,937 شهرياً على الأقل في 2026 دون المزايا العينية؛ الشخص الموظّف €1,600 شهرياً على الأقل في 2026."),
      [FI_SPECIALIST, FI_EMPLOYED],
      undefined,
      q("2026 salary limits: €3,937 / €1,600 a month — recheck Migri in January 2027", "2026 salary limits: €3,937 / €1,600 mahina — January 2027 mein Migri se recheck karein", "2026 تنخواہ حدود: €3,937 / €1,600 ماہانہ — جنوری 2027 میں Migri سے تصدیق کریں", "حدود راتب 2026: €3,937 / €1,600 شهرياً — أعد التحقق مع Migri في يناير 2027")),
    step(3, q("Job first, then apply from abroad: you must have a real job in Finland before applying for a first residence permit, and the first permit is applied for from abroad, not in Finland. Employed-person permits may be labour-market-tested; specialist / Blue Card is for expert duties with higher education or proven special expertise. Verify the employer yourself — a fake offer asks for money first.",
      "Pehle job, phir bahir se apply: first residence permit se pehle Finland mein asal job lazmi hai, aur first permit bahir se apply hota hai, Finland ke andar se nahi. Employed-person permit par labour-market testing ho sakti hai; specialist / Blue Card expert duties ke liye hai higher education ya sabit special expertise ke saath. Employer khud verify karein — fake offer pehle paisay mangta hai.",
      "پہلے ملازمت، پھر باہر سے درخواست: پہلے رہائشی پرمٹ سے پہلے فن لینڈ میں اصل ملازمت لازم ہے۔ employed-person پر لیبر مارکیٹ ٹیسٹ ہو سکتا ہے؛ specialist / Blue Card ماہر کام کے لیے ہے۔",
      "الوظيفة أولاً ثم التقديم من الخارج: يجب أن تكون لديك وظيفة حقيقية في فنلندا قبل أول تصريح إقامة، ويُقدّم أول تصريح من الخارج لا من داخل فنلندا."),
      [FI_EMPLOYED, FI_SPECIALIST]),
    step(4, q("Apply yourself in Enter Finland, attach the documents on the official Migri page for your permit, pay the fee there, and visit a Finnish mission abroad to prove your identity as instructed. Do not start working before the residence permit is granted. Nobody can guarantee a Finnish permit.",
      "Enter Finland mein khud apply karein, apne permit ki official Migri page walay documents lagayein, fees wahin dein, aur hidayat ke mutabiq bahir Finnish mission mein identity sabit karein. Residence permit milne se pehle kaam shuru na karein. Finnish permit ki guarantee koi nahi de sakta.",
      "Enter Finland میں خود اپلائی کریں، سرکاری Migri صفحے والے دستاویزات لگائیں، فیس وہیں دیں، اور فن لینڈ کے مشن میں شناخت ثابت کریں۔ پرمٹ ملنے سے پہلے کام شروع نہ کریں۔",
      "قدّم بنفسك في Enter Finland، وأرفق مستندات صفحة Migri الرسمية لتصريحك، وادفع الرسم هناك، وزُر بعثة فنلندية في الخارج لإثبات هويتك. لا تبدأ العمل قبل منح تصريح الإقامة."),
      [FI_EMPLOYED, FI_SPECIALIST]),
  ];
}

function swedenWorkSteps(): ScopedStep[] {
  return [
    step(1, q("Check if you qualify first: this Sweden route is shown for every trade, but your trade alone does not make you eligible — a real Swedish employer offer paying at least the salary floor decides. From 1 Jun 2026 the floor is 90% of the median salary current when you apply: median SEK 38,300/month, so at least SEK 34,470/month before tax. Exempt occupations/groups: 75% of the median = SEK 28,725/month before tax. The floor is salary paid to you, never an applying fee.",
      "Pehle check karein qualify karte hain ya nahi: yeh Sweden route har trade par dikhaya jata hai, lekin sirf trade se eligible nahi hotay — asal Swedish employer ki offer jo kam az kam salary floor de, wohi faisla karti hai. 1 Jun 2026 se floor apply ke waqt ke median salary ka 90% hai: median SEK 38,300/month, yani kam az kam SEK 34,470/month tax se pehle. Exempt occupations/groups: median ka 75% = SEK 28,725/month tax se pehle. Floor aap ko milne wali salary hai, applying fees kabhi nahi.",
      "سوئیڈن تنخواہ حد 1 جون 2026 سے: درخواست کے وقت کی درمیانی تنخواہ کا 90% — درمیانی SEK 38,300 ماہانہ، حد کم از کم SEK 34,470 ماہانہ ٹیکس سے پہلے۔ مستثنیٰ پیشے/گروپ: 75% = SEK 28,725 ماہانہ۔ حد تنخواہ ہے، درخواست فیس نہیں۔",
      "حد راتب السويد من 1 يونيو 2026: ‏90% من الراتب الوسيط وقت التقديم — الوسيط SEK 38,300 شهرياً، فالحد SEK 34,470 شهرياً على الأقل قبل الضريبة. المهن/المجموعات المعفاة: ‏75% = SEK 28,725 شهرياً. الحد راتب يدفع لك، وليس رسم تقديم."),
      [SE_SALARY],
      undefined,
      q("Floor SEK 34,470/month before tax (90% of median SEK 38,300); exempt SEK 28,725", "Floor SEK 34,470/month tax se pehle (median SEK 38,300 ka 90%); exempt SEK 28,725", "حد SEK 34,470 ماہانہ ٹیکس سے پہلے؛ مستثنیٰ SEK 28,725", "الحد SEK 34,470 شهرياً قبل الضريبة؛ المعفى SEK 28,725")),
    step(2, q("Median warning: the median salary is updated every June, so SEK 34,470 is NOT a fixed 2027 figure — the median current when you apply is the one that counts. Recheck the official Swedish Migration Agency page in this step before signing or applying, and do not trust anyone quoting SEK 34,470 as a fixed 2027 amount.",
      "Median warning: median salary har June update hoti hai, is liye SEK 34,470 fixed 2027 figure NAHI hai — apply ke waqt jo median current ho wohi count hota hai. Sign ya apply karne se pehle is step ki official Swedish Migration Agency page dobara check karein, aur SEK 34,470 ko fixed 2027 amount batane walay par bharosa na karein.",
      "درمیانی تنخواہ ہر جون اپڈیٹ ہوتی ہے، اس لیے SEK 34,470 مقررہ 2027 اعداد نہیں ہے — درخواست کے وقت کی درمیانی تنخواہ گنی جاتی ہے۔ دستخط سے پہلے سرکاری صفحہ دوبارہ دیکھیں۔",
      "الراتب الوسيط يُحدّث كل يونيو، لذا SEK 34,470 ليس رقماً ثابتاً لعام 2027 — الوسيط وقت التقديم هو الذي يُحسب. أعد التحقق من الصفحة الرسمية قبل التوقيع."),
      [SE_SALARY, SE_MEDIAN_NEWS]),
    step(3, q("Extensions and old figure: from 2 Dec 2026 the new salary requirement also applies to extension applications, including permits first granted under the old rules. The old 80% figure was SEK 30,640/month, labelled old — a contract at the old figure does not meet the new requirement. EU Blue Card salary threshold: SEK 53,625/month.",
      "Extensions aur purana figure: 2 Dec 2026 se nayi salary requirement extension applications par bhi lagti hai, un permits par bhi jo pehle purane rules mein mile thay. Purana 80% figure SEK 30,640/month tha, old label ke saath — purane figure wala contract nayi requirement puri nahi karta. EU Blue Card salary hadd: SEK 53,625/month.",
      "2 دسمبر 2026 سے نئی تنخواہ شرط توسیع درخواستوں پر بھی لگتی ہے۔ پرانا 80% اعداد SEK 30,640 ماہانہ تھا، old لیبل کے ساتھ۔ EU Blue Card حد: SEK 53,625 ماہانہ۔",
      "من 2 ديسمبر 2026 ينطبق شرط الراتب الجديد على طلبات التمديد أيضاً. رقم 80% القديم كان SEK 30,640 شهرياً، موسوماً قديماً. حد EU Blue Card: ‏SEK 53,625 شهرياً."),
      [SE_MEDIAN_NEWS, SE_BLUE_CARD],
      q("EU Blue Card salary: SEK 53,625/month — salary, not a fee", "EU Blue Card salary: SEK 53,625/month — salary hai, fees nahi", "EU Blue Card تنخواہ: SEK 53,625 ماہانہ — تنخواہ ہے، فیس نہیں", "راتب EU Blue Card: ‏SEK 53,625 شهرياً — راتب، ليس رسماً")),
    step(4, q("Employer offer first, then apply through the official Swedish Migration Agency route with passport, signed contract stating monthly salary before tax, and qualification documents. Check the exact applying fee on the official page and pay only officially. Do not travel to Sweden to work before your permit is granted. Nobody can guarantee a Swedish permit.",
      "Pehle employer offer, phir official Swedish Migration Agency route se apply karein: passport, monthly salary tax se pehle likha signed contract, qualification documents. Exact applying fees official page par check karein aur payment sirf officially karein. Permit milne se pehle Sweden kaam ke liye safar na karein. Swedish permit ki guarantee koi nahi de sakta.",
      "پہلے آجر پیشکش، پھر سرکاری راستے سے درخواست: پاسپورٹ، دستخط شدہ معاہدہ، اہلیت دستاویزات۔ درست فیس سرکاری صفحے پر دیکھیں۔ پرمٹ ملنے سے پہلے سوئیڈن کام کے لیے سفر نہ کریں۔",
      "عرض صاحب العمل أولاً، ثم التقديم عبر طريق وكالة الهجرة السويدية الرسمي مع الجواز والعقد الموقّع ومستندات المؤهلات. تحقق من الرسم الدقيق رسمياً. لا تسافر إلى السويد للعمل قبل منح التصريح."),
      [SE_SALARY],
      q("Applying fee: check the official Swedish page — salary floor is not a fee", "Applying fees: official Swedish page check karein — salary floor fees nahi hai", "درخواست فیس: سرکاری سوئیڈش صفحہ دیکھیں — تنخواہ حد فیس نہیں", "رسم التقديم: تحقق من الصفحة السويدية الرسمية — حد الراتب ليس رسماً")),
  ];
}

function franceWorkSteps(): ScopedStep[] {
  return [
    step(1, q("Check if you qualify first: this France route is shown for every trade, but your trade alone does not make you eligible. Talent salarié qualifié needs gross salary of at least €39,582/year and is NOT a general foreign-degree route — it covers only a master's-level degree obtained in France (contract over 3 months), an R&D role with an innovative company, or an intra-group transfer. The threshold is salary paid to you, never an applying fee.",
      "Pehle check karein qualify karte hain ya nahi: yeh France route har trade par dikhaya jata hai, lekin sirf trade se eligible nahi hotay. Talent salarié qualifié ke liye gross salary kam az kam €39,582/saal chahiye aur yeh general foreign-degree route NAHI hai — sirf France se mili master's-level degree (contract 3 months se zyada), innovative company mein R&D role, ya intra-group transfer cover hota hai. Hadd aap ko milne wali salary hai, applying fees kabhi nahi.",
      "فرانس talent salarié qualifié: مجموعی تنخواہ کم از کم €39,582 سالانہ، اور یہ عام غیر ملکی ڈگری راستہ نہیں ہے — صرف فرانس سے حاصل ماسٹرز، innovative کمپنی میں R&D کردار، یا intra-group منتقلی۔ حد تنخواہ ہے، درخواست فیس نہیں۔",
      "‏talent salarié qualifié في فرنسا: راتب إجمالي €39,582 سنوياً على الأقل، وليس مساراً عاماً للشهادات الأجنبية — فقط ماجستير حصلت عليه في فرنسا، أو دور بحث وتطوير في شركة مبتكرة، أو نقل داخل المجموعة. الحد راتب يدفع لك، وليس رسم تقديم."),
      [FR_TALENT],
      undefined,
      q("Salarié qualifié €39,582/year — France master's / innovative R&D / intra-group only", "Salarié qualifié €39,582/saal — sirf France master's / innovative R&D / intra-group", "Salarié qualifié €39,582 سالانہ — صرف فرانس ماسٹرز / innovative R&D / intra-group", "‏salarié qualifié ‏€39,582 سنوياً — ماجستير فرنسا / بحث مبتكر / نقل داخل المجموعة فقط")),
    step(2, q("From abroad with a non-French degree, the usual route is the EU Blue Card: gross salary at least €59,373/year, contract of at least 6 months, and a degree of at least 3 years of higher education or qualifying professional experience. Both thresholds come from the reference salary fixed by the arrêté of 21 Aug 2025 (€39,582/year; Blue Card = 1.5 times it) — the old 2x SMIC calculation no longer applies, so do not trust anyone quoting it.",
      "Bahar se non-French degree ke saath aam route EU Blue Card hai: gross salary kam az kam €59,373/saal, contract kam az kam 6 months, aur kam az kam 3 saal higher education ki degree ya qualifying professional experience. Dono haddain arrêté 21 Aug 2025 ke reference salary se aati hain (€39,582/saal; Blue Card us ka 1.5 guna) — purana 2x SMIC hisab ab nahi lagta, is liye woh batane walay par bharosa na karein.",
      "بیرون ملک سے غیر فرانسیسی ڈگری کے ساتھ عام راستہ EU Blue Card ہے: €59,373 سالانہ، معاہدہ کم از کم 6 مہینے، کم از کم 3 سالہ ڈگری یا اہل تجربہ۔ حدیں 21 اگست 2025 کے arrêté کے حوالہ تنخواہ سے ہیں — پرانا 2x SMIC حساب اب نہیں لگتا۔",
      "من الخارج بشهادة غير فرنسية، المسار المعتاد هو EU Blue Card: ‏€59,373 سنوياً، عقد 6 أشهر على الأقل، وشهادة 3 سنوات على الأقل أو خبرة مؤهلة. الحدان من الراتب المرجعي في arrêté ‏21 أغسطس 2025 — حساب 2x SMIC القديم لم يعد ينطبق."),
      [FR_TALENT],
      q("EU Blue Card salary: €59,373/year gross — salary, not a fee", "EU Blue Card salary: €59,373/saal gross — salary hai, fees nahi", "EU Blue Card تنخواہ: €59,373 سالانہ — تنخواہ ہے، فیس نہیں", "راتب EU Blue Card: ‏€59,373 سنوياً — راتب، ليس رسماً")),
    step(3, q("Founder route instead of a job (talent porteur de projet, company creation): resources at least €22,768.20/year — full-time SMIC gross annual at 1 Dec 2026 — plus at least €30,000 project funding, a master's-level degree or 5 years of comparable experience, and a real, serious company-creation project in France. Resources are money you must show, not a fee you pay anyone.",
      "Job ke bajaye founder route (talent porteur de projet, company creation): resources kam az kam €22,768.20/saal — 1 Dec 2026 ka full-time SMIC gross annual — plus kam az kam €30,000 project funding, master's-level degree ya 5 saal comparable experience, aur France mein asal, serious company-creation project. Resources woh paisa hai jo aap ko dikhana hai, kisi ko dene wali fees nahi.",
      "ملازمت کے بجائے بانی راستہ: وسائل کم از کم €22,768.20 سالانہ (1 دسمبر 2026 کا SMIC) علاوہ کم از کم €30,000 منصوبہ فنڈنگ۔ وسائل دکھانے والا پیسہ ہے، فیس نہیں۔",
      "مسار المؤسس بدل الوظيفة: موارد €22,768.20 سنوياً على الأقل (SMIC في 1 ديسمبر 2026) إضافة إلى تمويل مشروع €30,000 على الأقل. الموارد مال تثبته، وليست رسماً."),
      [FR_TALENT]),
    step(4, q("Employer contract first for salarié qualifié / Blue Card, then apply through the official French route for your case with passport, signed contract stating gross annual salary and duration, and degree/experience evidence. Check the exact applying fee on the official Service Public page and pay only officially. Do not travel to France to work before your visa/card is granted. Nobody can guarantee a French card.",
      "Salarié qualifié / Blue Card ke liye pehle employer contract, phir apne case ke official French route se apply karein: passport, gross annual salary aur duration likha signed contract, degree/experience saboot. Exact applying fees official Service Public page par check karein aur payment sirf officially karein. Visa/card milne se pehle France kaam ke liye safar na karein. French card ki guarantee koi nahi de sakta.",
      "پہلے آجر معاہدہ، پھر سرکاری فرانسیسی راستے سے درخواست: پاسپورٹ، دستخط شدہ معاہدہ، ڈگری/تجربہ ثبوت۔ درست فیس سرکاری صفحے پر دیکھیں۔ کارڈ ملنے سے پہلے فرانس کام کے لیے سفر نہ کریں۔",
      "عقد صاحب العمل أولاً، ثم التقديم عبر الطريق الفرنسي الرسمي لحالتك مع الجواز والعقد الموقّع وإثبات الشهادة/الخبرة. تحقق من الرسم الدقيق رسمياً. لا تسافر إلى فرنسا للعمل قبل منح التأشيرة/البطاقة."),
      [FR_TALENT],
      q("Applying fee: check the official Service Public page — salary threshold is not a fee", "Applying fees: official Service Public page check karein — salary hadd fees nahi hai", "درخواست فیس: سرکاری صفحہ دیکھیں — تنخواہ حد فیس نہیں", "رسم التقديم: تحقق من الصفحة الرسمية — حد الراتب ليس رسماً")),
  ];
}

function spainWorkSteps(): ScopedStep[] {
  return [
    step(1, q("Check if you qualify first: this Spain route is shown for every trade, but your trade alone does not make you eligible — a real Spanish employer offer at the salary threshold and a higher-education qualification (or comparable experience) decide. EU Blue Card general threshold and the national Highly Qualified permit are BOTH €41,356.36/year gross. The threshold is salary paid to you, never an applying fee.",
      "Pehle check karein qualify karte hain ya nahi: yeh Spain route har trade par dikhaya jata hai, lekin sirf trade se eligible nahi hotay — asal Spanish employer ki offer salary hadd par aur higher-education qualification (ya comparable experience) faisla karte hain. EU Blue Card general hadd aur national Highly Qualified permit DONO €41,356.36/saal gross hain. Hadd aap ko milne wali salary hai, applying fees kabhi nahi.",
      "اسپین: EU Blue Card عمومی حد اور قومی Highly Qualified پرمٹ دونوں €41,356.36 سالانہ مجموعی ہیں۔ حد تنخواہ ہے، درخواست فیس نہیں۔",
      "إسبانيا: حد EU Blue Card العام وتصريح Highly Qualified الوطني كلاهما €41,356.36 سنوياً إجمالياً. الحد راتب يدفع لك، وليس رسم تقديم."),
      [ES_SHEET66],
      undefined,
      q("Blue Card + national: €41,356.36/year gross", "Blue Card + national: €41,356.36/saal gross", "Blue Card + قومی: €41,356.36 سالانہ", "‏Blue Card + الوطني: €41,356.36 سنوياً")),
    step(2, q("Reduced figure is Blue Card only: €33,085.09/year gross applies only if you obtained your qualification within the last 3 years, or the job is a Group 1-2 shortage occupation. The national Highly Qualified permit has NO reduced figure — anyone offering you the national permit at the reduced salary is wrong.",
      "Reduced figure sirf Blue Card ke liye hai: €33,085.09/saal gross sirf tab jab qualification pichlay 3 saal ke andar mili ho, ya job Group 1-2 shortage occupation ho. National Highly Qualified permit ka koi reduced figure NAHI hai — reduced salary par national permit ka wada karne wala ghalat hai.",
      "کم اعداد صرف Blue Card کے لیے ہے: €33,085.09 سالانہ صرف تب جب اہلیت پچھلے 3 سال میں ملی ہو یا ملازمت Group 1-2 shortage پیشہ ہو۔ قومی پرمٹ کا کوئی کم اعداد نہیں۔",
      "الرقم المخفّض لـBlue Card فقط: ‏€33,085.09 سنوياً فقط إن حصلت على المؤهل خلال 3 سنوات أو كانت الوظيفة مهنة نقص من المجموعتين 1-2. التصريح الوطني لا رقم مخفّض له."),
      [ES_SHEET66, ES_UGE],
      q("Reduced Blue Card salary: €33,085.09/year — two cases only, salary not a fee", "Reduced Blue Card salary: €33,085.09/saal — sirf do cases, salary hai fees nahi", "کم Blue Card تنخواہ: €33,085.09 سالانہ — صرف دو صورتیں", "راتب Blue Card المخفّض: ‏€33,085.09 سنوياً — حالتان فقط")),
    step(3, q("Old figures and 2027 warning: €54,142, €40,077 and €39,269.92 a year are old figures, labelled old — do not sign based on them. No 2027 Blue Card figure is invented here: the threshold updates after the INE salary survey, expected mid-2027, so recheck the official page before signing and do not trust an invented 2027 amount.",
      "Purane figures aur 2027 warning: €54,142, €40,077 aur €39,269.92 saal purane figures hain, old label ke saath — un par sign na karein. Yahan koi 2027 Blue Card figure invented nahi hai: hadd INE salary survey ke baad update hoti hai, mid-2027 expected hai, is liye sign karne se pehle official page dobara check karein aur invented 2027 amount par bharosa na karein.",
      "پرانے اعداد €54,142 / €40,077 / €39,269.92 سالانہ، old لیبل کے ساتھ۔ کوئی گھڑا ہوا 2027 Blue Card اعداد نہیں — اپڈیٹ INE تنخواہ سروے کے بعد، متوقع وسط 2027۔",
      "الأرقام القديمة €54,142 / €40,077 / €39,269.92 سنوياً، موسومة قديمة. لا رقم Blue Card مخترع لعام 2027 — التحديث بعد مسح رواتب INE، متوقع منتصف 2027."),
      [ES_UGE]),
    step(4, q("Separate figures, do not mix routes: minimum wage (SMI) from 1 Jan 2027 is €1,286/month in 14 payments = €18,004/year, and Digital Nomad income is €3,000.67/month — Digital Nomad now has its own dedicated Spain card, Guide steps (steps 6-10 below) and fee route in this system. Neither replaces the €41,356.36/year highly qualified threshold.",
      "Alag figures, routes mix na karein: minimum wage (SMI) 1 Jan 2027 se €1,286/month hai 14 payments mein = €18,004/saal, aur Digital Nomad income €3,000.67/month hai — Digital Nomad ka ab is system mein apna dedicated Spain card, Guide steps (neechay steps 6-10) aur fee route hai. Dono mein se koi bhi €41,356.36/saal highly qualified hadd ki jagah nahi leta.",
      "الگ اعداد: کم از کم اجرت (SMI) 1 جنوری 2027 سے €1,286 ماہانہ، 14 ادائیگیاں = €18,004 سالانہ؛ Digital Nomad آمدنی €3,000.67 ماہانہ — اس کا اب اپنا مخصوص Spain کارڈ، Guide steps (نیچے steps 6-10) اور fee route ہے۔",
      "أرقام منفصلة: الحد الأدنى للأجور (SMI) من 1 يناير 2027 هو €1,286 شهرياً في 14 دفعة = €18,004 سنوياً، ودخل Digital Nomad هو €3,000.67 شهرياً — له الآن بطاقة Spain مخصصة وخطوات Guide (الخطوات 6-10 أدناه) ومسار رسوم خاص."),
      [ES_UGE]),
    step(5, q("Employer offer first: the Spanish employer files electronically with the UGE-CE with your signed contract stating gross annual salary and qualification evidence. Check the exact applying fee on the official inclusion.gob.es page/form and pay only officially. Do not travel to Spain to work before your authorisation is granted. Nobody can guarantee a Spanish permit.",
      "Pehle employer offer: Spanish employer UGE-CE mein electronically file karta hai, signed contract (gross annual salary likhi ho) aur qualification saboot ke saath. Exact applying fees official inclusion.gob.es page/form par check karein aur payment sirf officially karein. Authorisation milne se pehle Spain kaam ke liye safar na karein. Spanish permit ki guarantee koi nahi de sakta.",
      "پہلے آجر پیشکش: اسپین کا آجر UGE-CE میں الیکٹرانک فائل کرتا ہے۔ درست فیس سرکاری صفحے/فارم پر دیکھیں۔ اجازت ملنے سے پہلے اسپین کام کے لیے سفر نہ کریں۔",
      "عرض صاحب العمل أولاً: يقدّم صاحب العمل الإسباني إلكترونياً لدى UGE-CE مع عقدك الموقّع وإثبات المؤهل. تحقق من الرسم الدقيق رسمياً. لا تسافر إلى إسبانيا للعمل قبل منح التصريح."),
      [ES_SHEET66, ES_UGE],
      q("Applying fee: check the official inclusion.gob.es page — salary threshold is not a fee", "Applying fees: official inclusion.gob.es page check karein — salary hadd fees nahi hai", "درخواست فیس: سرکاری صفحہ دیکھیں — تنخواہ حد فیس نہیں", "رسم التقديم: تحقق من الصفحة الرسمية — حد الراتب ليس رسماً")),
    step(6, q("Spain Digital Nomad (dedicated route) — check if you qualify first: this route is shown for every trade, but your trade alone does not make you eligible. It is for qualified professionals working remotely for a company outside Spain, exclusively through computer, telematic and telecommunications systems. Income floor from 1 Jan 2027: €3,000.67/month, tied to SMI €1,286/month in 14 payments = €18,004/year at 200% annualised over 12 months. This income is money you earn/show — never an applying fee.",
      "Spain Digital Nomad (dedicated route) — pehle check karein qualify karte hain ya nahi: yeh route har trade par dikhaya jata hai, lekin sirf trade se eligible nahi hotay. Yeh qualified professionals ke liye hai jo Spain se bahar ki company ke liye sirf computer, telematic aur telecommunications systems se remote kaam karte hain. Income floor 1 Jan 2027 se: €3,000.67/month, SMI €1,286/month 14 payments = €18,004/saal se bandha hua, 200% ko 12 months par annualise kar ke. Yeh income aap ki kamai/dikhai jane wali raqam hai — applying fees kabhi nahi.",
      "Spain Digital Nomad (مخصوص راستہ) — پہلے چیک کریں آپ اہل ہیں یا نہیں: یہ راستہ ہر ہنر پر دکھایا جاتا ہے، لیکن صرف ہنر سے اہل نہیں ہوتے۔ آمدنی حد 1 جنوری 2027 سے €3,000.67 ماہانہ، SMI €1,286 ماہانہ 14 ادائیگیاں = €18,004 سالانہ سے بندھی ہوئی، 200%۔ یہ آمدنی درخواست فیس نہیں۔",
      "Spain Digital Nomad (مسار مخصص) — تحقق هل تؤهل أولاً: يُعرض هذا المسار لكل مهنة، لكن مهنتك وحدها لا تؤهلك. حد الدخل من 1 يناير 2027: ‏€3,000.67 شهرياً، مرتبط بـSMI ‏€1,286 شهرياً في 14 دفعة = €18,004 سنوياً بنسبة 200%. هذا الدخل ليس رسم تقديم."),
      [ES_TELEWORKERS, ES_TELEWORKER_FAQ],
      undefined,
      q("Digital Nomad income: €3,000.67/month from 1 Jan 2027 (200% of SMI)", "Digital Nomad income: €3,000.67/month 1 Jan 2027 se (SMI ka 200%)", "Digital Nomad آمدنی: €3,000.67 ماہانہ 1 جنوری 2027 سے (SMI کا 200%)", "دخل Digital Nomad: ‏€3,000.67 شهرياً من 1 يناير 2027 (200% من SMI)")),
    step(7, q("Remote-work and employer limits (official UGE FAQ): duties needing on-site supervision/management, production, human-resources management or sales visits do not fit — only work exclusively through computer/telematic/telecommunications systems. The company or group must show real and continuous activity for at least 1 year, your employment or professional relationship must already exist for at least 3 months, and remote work must be documented. Qualification: graduate/postgraduate of a recognised university, vocational training or business school, or at least 3 years of professional experience.",
      "Remote-work aur employer hadain (official UGE FAQ): on-site supervision/management, production, human-resources management ya sales visits walay kaam fit nahi — sirf computer/telematic/telecommunications systems se kaam. Company ya group ki real aur continuous activity kam az kam 1 saal, aap ka employment ya professional relationship kam az kam 3 months pehle se, aur remote work documented hona chahiye. Qualification: recognised university, vocational training ya business school se graduate/postgraduate, ya kam az kam 3 saal professional experience.",
      "ریموٹ ورک اور آجر حدیں (سرکاری UGE FAQ): صرف کمپیوٹر/ٹیلی میٹک/ٹیلی کمیونیکیشن سسٹمز سے کام؛ کمپنی سرگرمی کم از کم 1 سال، تعلق کم از کم 3 ماہ، اہلیت یا کم از کم 3 سال تجربہ۔",
      "حدود العمل عن بعد وصاحب العمل (FAQ رسمي): العمل فقط عبر أنظمة حاسوب/اتصالات؛ نشاط الشركة سنة على الأقل، علاقتك 3 أشهر على الأقل، مؤهل أو خبرة 3 سنوات على الأقل."),
      [ES_TELEWORKER_FAQ, ES_TELEWORKERS]),
    step(8, q("Employee vs professional — do not cross the line: as an employee you may work in Spain only for the foreign company. As a self-employed professional you must keep the foreign-company relationship, and work for a company in Spain is allowed only as a professional (never employment) relationship and never more than 20% of your total professional activity. If the company has a branch in Spain, that is an intra-company transfer case, not a teleworker case.",
      "Employee vs professional — line cross na karein: employee ke tor par Spain mein sirf foreign company ke liye kaam kar sakte hain. Self-employed professional ke tor par foreign-company relationship barqarar rakhna lazmi hai, aur Spain ki company ka kaam sirf professional (kabhi employment nahi) relationship mein aur total professional activity ke 20% se zyada kabhi nahi. Company ki Spain mein branch ho to woh intra-company transfer case hai, teleworker case nahi.",
      "ملازم بمقابلہ پیشہ ور: ملازم صرف غیر ملکی کمپنی کے لیے؛ خود روزگار پیشہ ور کے لیے اسپین کمپنی کا کام زیادہ سے زیادہ 20%، صرف پیشہ ورانہ تعلق، ملازمت کبھی نہیں۔",
      "موظف مقابل مهني: الموظف للشركة الأجنبية فقط؛ المهني المستقل عمله لشركة في إسبانيا بحد أقصى 20%، علاقة مهنية فقط، ليست توظيفاً أبداً."),
      [ES_TELEWORKER_FAQ]),
    step(9, q("Family income (official UGE FAQ percentages): on top of the main applicant's 200% of SMI, a family unit of two needs at least a further 75% of SMI and each additional family member a further +25% of SMI — never a total below the single-applicant floor; confirm the exact euro total for your family on the official page. When SMI changes, the €3,000.67/month floor changes with it, so recheck the official page before applying. Social Security registration in Spain is mandatory, with public cover or equivalent private health insurance from an insurer authorised in Spain; travel, reimbursement-only, waiting-period or co-payment policies are not accepted.",
      "Family income (official UGE FAQ percentages): main applicant ke SMI 200% ke upar, family unit of two ke liye kam az kam mazeed 75% SMI aur har additional family member ke liye mazeed +25% SMI — total single-applicant floor se kabhi kam nahi; apni family ka exact euro total official page par confirm karein. SMI badle to €3,000.67/month floor bhi us ke saath badalta hai, is liye apply se pehle official page dobara check karein. Spain mein Social Security registration lazmi hai, public cover ya Spain mein authorised insurer ki equivalent private health insurance ke saath; travel, reimbursement-only, waiting-period ya co-payment policies qabool nahi.",
      "خاندانی آمدنی: مرکزی درخواست گزار کے SMI 200% کے اوپر، دو افراد کے لیے مزید کم از کم 75%، ہر اضافی فرد مزید +25% — مجموعہ اکیلے درخواست گزار کی حد سے کبھی کم نہیں؛ درست یورو مجموعہ سرکاری صفحے پر دیکھیں۔ SMI بدلے تو حد بھی بدلتی ہے۔",
      "دخل العائلة: فوق 200% من SMI لمقدم الطلب الرئيسي، لشخصين 75% إضافية على الأقل، وكل فرد إضافي +25% إضافية — لا يقل المجموع أبداً عن حد مقدم الطلب وحده؛ أكّد المجموع الدقيق رسمياً. إذا تغير SMI تغير الحد معه."),
      [ES_TELEWORKER_FAQ, ES_TELEWORKERS]),
    step(10, q("Apply the right way: from abroad, apply at the Spanish consulate for the international teleworker visa (residence and work for 1 year) — you cannot apply directly from abroad for the residence authorisation. UGE initial-application fee is exactly €73.26 for the main applicant and each family member (official UGE FAQ, paid online in advance); the consular visa fee is separate — check the official consulate page for your country of residence and pay only officially. Nobody can guarantee a Spanish visa/authorisation, and the €3,000.67/month income is never a fee to an agent.",
      "Sahi tareeqay se apply karein: bahar se Spanish consulate mein international teleworker visa (residence aur work 1 saal) apply karein — bahar se seedha residence authorisation apply nahi kar sakte. UGE initial-application fees exactly €73.26 hai main applicant aur har family member ke liye (official UGE FAQ, online pehle payment); consular visa fees alag hai — apne rehne walay mulk ki official consulate page check karein aur payment sirf officially karein. Spanish visa/authorisation ki guarantee koi nahi de sakta, aur €3,000.67/month income agent ki fees kabhi nahi hai.",
      "درست طریقے سے اپلائی کریں: بیرون ملک سے ہسپانوی قونصل خانے میں teleworker ویزا (1 سال)؛ UGE فیس درست €73.26، قونصلر فیس الگ — سرکاری صفحہ دیکھیں۔ آمدنی ایجنٹ فیس کبھی نہیں۔",
      "قدّم بالطريقة الصحيحة: من الخارج تأشيرة القنصلية الإسبانية (سنة واحدة)؛ رسم UGE الدقيق €73.26، ورسم القنصلية منفصل — تحقق رسمياً. الدخل ليس رسم وكيل أبداً."),
      [ES_TELEWORKERS, ES_TELEWORKER_FAQ],
      q("UGE fee exactly €73.26; consular fee check official page — income is not a fee", "UGE fees exactly €73.26; consular fees official page check karein — income fees nahi hai", "UGE فیس درست €73.26؛ قونصلر فیس سرکاری صفحہ دیکھیں — آمدنی فیس نہیں", "رسم UGE الدقيق €73.26؛ رسم القنصلية تحقق رسمياً — الدخل ليس رسماً")),
  ];
}

function italyWorkSteps(): ScopedStep[] {
  return [
    step(1, q("Check if you qualify first: this Italy route is shown for every trade, but your trade alone does not make you eligible. The EU Blue Card is for highly qualified work, is OUTSIDE the Decreto Flussi quota, and needs a contract or binding offer of at least 6 months. It has NO fixed statutory amount: pay must follow the applicable collective agreement and must not be below the ISTAT average gross annual pay — current guidance about €36,278–€36,300/year, earlier about €35,500/year, and it changes with ISTAT data, so never treat it as a flat permanent figure. The salary is pay to you, never an applying fee.",
      "Pehle check karein qualify karte hain ya nahi: yeh Italy route har trade par dikhaya jata hai, lekin sirf trade se eligible nahi hotay. EU Blue Card highly qualified kaam ke liye hai, Decreto Flussi quota se BAHAR hai, aur contract ya binding offer kam az kam 6 months ka chahiye. Is ki koi fixed statutory raqam NAHI: pay collective agreement ke mutabiq aur ISTAT average gross annual pay se neeche nahi — current guidance qareeb €36,278–€36,300/saal, pehle qareeb €35,500/saal, aur ISTAT data se badalta hai, is liye flat permanent figure na samjhein. Salary aap ko milne wali raqam hai, applying fees kabhi nahi.",
      "اٹلی EU Blue Card: کوئی مقررہ قانونی رقم نہیں — تنخواہ collective agreement کے مطابق اور ISTAT اوسط مجموعی سالانہ تنخواہ سے کم نہیں، رہنمائی تقریباً €36,278–€36,300 سالانہ، پہلے تقریباً €35,500، ISTAT ڈیٹا سے بدلتی ہے۔ معاہدہ کم از کم 6 مہینے، کوٹے سے باہر۔ تنخواہ درخواست فیس نہیں۔",
      "‏EU Blue Card في إيطاليا: لا مبلغ قانوني ثابت — الراتب وفق الاتفاق الجماعي ولا يقل عن متوسط ISTAT الإجمالي السنوي، إرشاد نحو €36,278–€36,300 سنوياً، سابقاً نحو €35,500، ويتغير مع بيانات ISTAT. عقد 6 أشهر على الأقل، خارج الحصة. الراتب ليس رسم تقديم."),
      [IT_VISA],
      undefined,
      q("Blue Card: no fixed amount, ISTAT average (guidance €36,278–€36,300/year)", "Blue Card: fixed raqam nahi, ISTAT average (guidance €36,278–€36,300/saal)", "Blue Card: مقررہ رقم نہیں، ISTAT اوسط (€36,278–€36,300 سالانہ)", "‏Blue Card: لا مبلغ ثابت، متوسط ISTAT (نحو €36,278–€36,300 سنوياً)")),
    step(2, q("Decreto Flussi 2027 quota route is employer-led: 165,850 entries in total — 76,200 non-seasonal, 89,000 seasonal and 650 self-employed. The Italian employer files in the official window; the worker does not apply directly. QUOTA SLOT SCAM WARNING: nobody can sell you a quota slot or a nulla osta — anyone asking lakhs for a 'Flussi slot' is scamming you.",
      "Decreto Flussi 2027 quota route employer-led hai: kul 165,850 entries — 76,200 non-seasonal, 89,000 seasonal aur 650 self-employed. Italian employer official window mein file karta hai; worker seedha apply nahi karta. QUOTA SLOT SCAM WARNING: quota slot ya nulla osta koi bech nahi sakta — 'Flussi slot' ke lakhs mangne wala scam hai.",
      "Decreto Flussi 2027 کوٹہ آجر کی قیادت میں ہے: کل 165,850 اندراج — 76,200 غیر موسمی، 89,000 موسمی، 650 خود روزگار۔ کارکن براہ راست اپلائی نہیں کرتا — کوٹہ سلاٹ کوئی بیچ نہیں سکتا۔",
      "مسار حصة Decreto Flussi 2027 بقيادة صاحب العمل: 165,850 دخولاً — 76,200 غير موسمي، 89,000 موسمي، 650 عمل حر. العامل لا يقدّم مباشرة — لا أحد يبيع مكان حصة."),
      [IT_FLUSSI, IT_VISA]),
    step(3, q("Employer first, then the consulate: for the Blue Card the employer applies for the nulla osta; for the quota route the employer files in the official window. After the nulla osta, apply for the work visa at the Italian consulate for your residence with passport, signed contract stating pay and duration, and qualification evidence for the Blue Card. Check the exact applying fee on the official consulate/portal page and pay only officially. Do not travel to Italy to work before your visa/permit is granted. Nobody can guarantee an Italian permit.",
      "Pehle employer, phir consulate: Blue Card ke liye employer nulla osta apply karta hai; quota route ke liye employer official window mein file karta hai. Nulla osta ke baad apne rehne walay mulk ke Italian consulate mein work visa apply karein: passport, pay aur duration likha signed contract, Blue Card ke liye qualification saboot. Exact applying fees official consulate/portal page par check karein aur payment sirf officially karein. Visa/permit milne se pehle Italy kaam ke liye safar na karein. Italian permit ki guarantee koi nahi de sakta.",
      "پہلے آجر، پھر قونصل خانہ: nulla osta کے بعد اطالوی قونصل خانے میں ورک ویزا اپلائی کریں۔ درست فیس سرکاری صفحے پر دیکھیں۔ پرمٹ ملنے سے پہلے اٹلی کام کے لیے سفر نہ کریں۔",
      "صاحب العمل أولاً ثم القنصلية: بعد nulla osta قدّم لتأشيرة العمل في القنصلية الإيطالية. تحقق من الرسم الدقيق رسمياً. لا تسافر إلى إيطاليا للعمل قبل منح التأشيرة/التصريح."),
      [IT_VISA, IT_FLUSSI],
      q("Applying fee: check the official Italian page — salary/quota slot is not a fee", "Applying fees: official Italian page check karein — salary/quota slot fees nahi hai", "درخواست فیس: سرکاری اطالوی صفحہ دیکھیں — تنخواہ/کوٹہ سلاٹ فیس نہیں", "رسم التقديم: تحقق من الصفحة الإيطالية الرسمية — الراتب/مكان الحصة ليس رسماً")),
  ];
}

function portugalWorkSteps(): ScopedStep[] {
  return [
    step(1, q("Check if you qualify first: this Portugal route is shown for every trade, but your trade alone does not make you eligible — a real Portuguese employer contract decides. D1 employed work has NO salary multiple beyond the minimum wage: €920/month in 2026, and €970/month from 1 Jan 2027 approved by the Council of Ministers on 16 Dec 2026 — honest status: approved, confirm the published decree-law / official page before relying on €970 as in force. The salary is pay to you, never an applying fee.",
      "Pehle check karein qualify karte hain ya nahi: yeh Portugal route har trade par dikhaya jata hai, lekin sirf trade se eligible nahi hotay — asal Portuguese employer contract faisla karta hai. D1 employed work ka minimum wage se aage koi salary multiple NAHI: €920/month 2026 mein, aur €970/month 1 Jan 2027 se Council of Ministers ne 16 Dec 2026 ko approve kiya — honest status: approved hai, €970 ko lagu samajhne se pehle published decree-law / official page confirm karein. Salary aap ko milne wali raqam hai, applying fees kabhi nahi.",
      "پرتگال D1: کم از کم اجرت سے آگے کوئی تنخواہ ضرب نہیں — €920 ماہانہ 2026، €970 ماہانہ 1 جنوری 2027 سے منظور (16 دسمبر 2026)، شائع شدہ decree-law سرکاری تصدیق کریں۔ تنخواہ درخواست فیس نہیں۔",
      "‏D1 في البرتغال: لا مضاعف راتب فوق الحد الأدنى للأجور — €920 شهرياً في 2026، و€970 شهرياً من 1 يناير 2027 معتمد في 16 ديسمبر 2026، أكّد المرسوم المنشور رسمياً. الراتب ليس رسم تقديم."),
      [PT_VISA, PT_AIMA],
      undefined,
      q("D1 minimum wage €920/month (2026); €970 approved from 1 Jan 2027", "D1 minimum wage €920/month (2026); €970 approved 1 Jan 2027 se", "D1 کم از کم اجرت €920 ماہانہ (2026)؛ €970 منظور 1 جنوری 2027 سے", "الحد الأدنى D1 ‏€920 شهرياً (2026)؛ €970 معتمد من 1 يناير 2027")),
    step(2, q("D3 highly qualified (employee track): salary at least 1.5x the national average gross salary OR 3x the IAS. IAS 2026 is €537.13, so 3x IAS = €1,611.39/month in 2026 — the 2027 IAS was not published yet, so €1,611.39 is NOT a 2027 floor. Shortage occupations: 1.2x the national average OR 2x the IAS.",
      "D3 highly qualified (employee track): salary kam az kam national average gross salary ka 1.5 guna YA IAS ka 3 guna. IAS 2026 €537.13 hai, is liye 3x IAS = €1,611.39/month 2026 mein — 2027 IAS publish nahi hua tha, is liye €1,611.39 ko 2027 floor na samjhein. Shortage occupations: average ka 1.2 guna YA IAS ka 2 guna.",
      "D3: قومی اوسط کا 1.5 گنا یا IAS کا 3 گنا؛ IAS 2026 €537.13، یعنی €1,611.39 ماہانہ 2026 میں — 2027 IAS شائع نہیں ہوا، یہ 2027 حد نہیں۔ shortage: 1.2 گنا یا 2x IAS۔",
      "‏D3: ‏1.5 ضعف المتوسط الوطني أو 3 أضعاف IAS؛ ‏IAS 2026 هو €537.13 أي €1,611.39 شهرياً في 2026 — IAS 2027 لم يُنشر بعد، فليس حداً لعام 2027. النقص: 1.2 ضعف أو ضعفا IAS."),
      [PT_AIMA, PT_VISA],
      q("D3 salary: 1.5x average or 3x IAS (€1,611.39/month in 2026) — salary, not a fee", "D3 salary: 1.5x average ya 3x IAS (€1,611.39/month 2026 mein) — salary hai, fees nahi", "D3 تنخواہ: 1.5x اوسط یا 3x IAS (€1,611.39 ماہانہ 2026) — تنخواہ ہے، فیس نہیں", "راتب D3: ‏1.5 ضعف المتوسط أو 3 أضعاف IAS (‏€1,611.39 شهرياً في 2026) — راتب، ليس رسماً")),
    step(3, q("EU Blue Card has NO IAS alternative: salary at least 1.5x the national average gross salary, shortage occupations 1.2x. AIMA states €2,157/month and shortage €1,725.60/month, with the caveat that this reference uses 2023 salary data — confirm the current official figure before signing, and do not use the D3 IAS figure (€1,611.39/month) for a Blue Card.",
      "EU Blue Card ka IAS alternative NAHI hai: salary kam az kam national average gross salary ka 1.5 guna, shortage occupations 1.2 guna. AIMA €2,157/month aur shortage €1,725.60/month batata hai, is caveat ke saath ke yeh reference 2023 salary data par hai — sign karne se pehle current official figure confirm karein, aur Blue Card ke liye D3 wala IAS figure (€1,611.39/month) istemal na karein.",
      "EU Blue Card کا IAS متبادل نہیں: اوسط کا 1.5 گنا، shortage 1.2 گنا؛ AIMA €2,157 ماہانہ، shortage €1,725.60، 2023 تنخواہ ڈیٹا کی تنبیہ کے ساتھ۔",
      "‏EU Blue Card بلا بديل IAS: ‏1.5 ضعف المتوسط، النقص 1.2 ضعف؛ AIMA ‏€2,157 شهرياً، النقص €1,725.60، مع تحفظ بيانات رواتب 2023."),
      [PT_AIMA],
      q("Blue Card salary: AIMA €2,157/month, shortage €1,725.60 (2023 data) — salary, not a fee", "Blue Card salary: AIMA €2,157/month, shortage €1,725.60 (2023 data) — salary hai, fees nahi", "Blue Card تنخواہ: AIMA €2,157 ماہانہ، shortage €1,725.60 (2023 ڈیٹا) — تنخواہ ہے، فیس نہیں", "راتب Blue Card: ‏AIMA ‏€2,157 شهرياً، النقص €1,725.60 (بيانات 2023) — راتب، ليس رسماً")),
    step(4, q("Contract first, residence visa, then AIMA: get the Portuguese employer contract/promise, apply for the residence visa at the Portuguese consulate for your residence, then apply to AIMA in Portugal for the residence permit within the visa validity. Check the exact applying fees on the official consulate/AIMA pages and pay only officially. Do not travel to Portugal to work before your visa/permit is granted. Nobody can guarantee a Portuguese permit.",
      "Pehle contract, residence visa, phir AIMA: Portuguese employer contract/promise lein, apne rehne walay mulk ke Portuguese consulate mein residence visa apply karein, phir visa validity ke andar Portugal mein AIMA residence permit apply karein. Exact applying fees official consulate/AIMA pages par check karein aur payment sirf officially karein. Visa/permit milne se pehle Portugal kaam ke liye safar na karein. Portuguese permit ki guarantee koi nahi de sakta.",
      "پہلے معاہدہ، رہائشی ویزا، پھر AIMA: درست فیسیں سرکاری قونصل خانہ/AIMA صفحات پر دیکھیں۔ پرمٹ ملنے سے پہلے پرتگال کام کے لیے سفر نہ کریں۔",
      "العقد أولاً، تأشيرة الإقامة، ثم AIMA: تحقق من الرسوم الدقيقة في صفحات القنصلية/AIMA الرسمية. لا تسافر إلى البرتغال للعمل قبل منح التأشيرة/التصريح."),
      [PT_VISA, PT_AIMA],
      q("Applying fee: check official consulate/AIMA pages — salary threshold is not a fee", "Applying fees: official consulate/AIMA pages check karein — salary hadd fees nahi hai", "درخواست فیس: سرکاری قونصل خانہ/AIMA صفحات دیکھیں — تنخواہ حد فیس نہیں", "رسم التقديم: تحقق من صفحات القنصلية/AIMA الرسمية — حد الراتب ليس رسماً")),
  ];
}

function czechiaWorkSteps(): ScopedStep[] {
  return [
    step(1, q("Check if you qualify first: this Czechia route is shown for every trade, but your trade alone does not make you eligible — a real Czech employer job that is a listed vacancy decides. Employee Card: listed vacancy in the central register, at least 15 hours/week, pay at least the minimum wage — CZK 22,400/month in 2026 and CZK 24,900/month from 1 Jan 2027 (CZK 148.30/hour). The salary floor is pay to you, never an applying fee.",
      "Pehle check karein qualify karte hain ya nahi: yeh Czechia route har trade par dikhaya jata hai, lekin sirf trade se eligible nahi hotay — asal Czech employer job listed vacancy ke tor par faisla karti hai. Employee Card: central register mein listed vacancy, kam az kam 15 hours/week, pay kam az kam minimum wage — CZK 22,400/month 2026 mein aur CZK 24,900/month 1 Jan 2027 se (CZK 148.30/hour). Salary floor aap ko milne wali raqam hai, applying fees kabhi nahi.",
      "چیکا Employee Card: درج شدہ اسامی، کم از کم 15 گھنٹے ہفتہ، کم از کم اجرت CZK 22,400 ماہانہ 2026، CZK 24,900 ماہانہ 1 جنوری 2027 سے (CZK 148.30 فی گھنٹہ)۔ تنخواہ حد درخواست فیس نہیں۔",
      "بطاقة الموظف في تشيكيا: وظيفة شاغرة مدرجة، 15 ساعة أسبوعياً على الأقل، الحد الأدنى CZK 22,400 شهرياً في 2026 وCZK 24,900 شهرياً من 1 يناير 2027 (CZK 148.30/ساعة). حد الراتب ليس رسم تقديم."),
      [CZ_EMPLOYEE],
      undefined,
      q("Employee Card floor: CZK 24,900/month from 1 Jan 2027, 15+ hours/week, listed vacancy", "Employee Card floor: CZK 24,900/month 1 Jan 2027 se, 15+ hours/week, listed vacancy", "Employee Card حد: CZK 24,900 ماہانہ 1 جنوری 2027 سے، 15+ گھنٹے ہفتہ، درج اسامی", "حد بطاقة الموظف: CZK 24,900 شهرياً من 1 يناير 2027، 15+ ساعة أسبوعياً، وظيفة مدرجة")),
    step(2, q("EU Blue Card: highly qualified job, contract at least 6 months at full statutory weekly hours, salary at least CZK 73,823 gross/month (CZK 885,870/year = 1.5x the announced average gross annual wage CZK 590,580). APRIL EXPIRY: this figure applies ONLY to decisions from 1 May 2026 to 30 Apr 2027, it changes every May, and the DECISION date counts — not the filing date. A case filed before May but decided from 1 May 2027 falls under the new figure, so recheck the official page.",
      "EU Blue Card: highly qualified job, contract kam az kam 6 months full statutory weekly hours par, salary kam az kam CZK 73,823 gross/month (CZK 885,870/saal = announced average gross annual wage CZK 590,580 ka 1.5 guna). APRIL EXPIRY: yeh figure sirf 1 May 2026 se 30 Apr 2027 tak ke decisions ke liye hai, har May badalta hai, aur DECISION date count hoti hai — filing date nahi. May se pehle file kiya case agar 1 May 2027 se decide ho to naya figure lagega, is liye official page dobara check karein.",
      "EU Blue Card: CZK 73,823 مجموعی ماہانہ (CZK 885,870 سالانہ = اعلان شدہ اوسط CZK 590,580 کا 1.5 گنا)، معاہدہ کم از کم 6 مہینے مکمل قانونی اوقات۔ اپریل میعاد: صرف 1 مئی 2026–30 اپریل 2027 فیصلوں کے لیے، ہر مئی بدلتا ہے، فیصلے کی تاریخ گنتی ہے فائلنگ نہیں۔",
      "‏EU Blue Card: ‏CZK 73,823 إجمالي شهرياً (CZK 885,870 سنوياً = 1.5 ضعف المتوسط المعلن CZK 590,580)، عقد 6 أشهر على الأقل بساعات قانونية كاملة. انتهاء أبريل: لقرارات 1 مايو 2026–30 أبريل 2027 فقط، يتغير كل مايو، وتاريخ القرار يُحسب لا التقديم."),
      [CZ_BLUE],
      q("Blue Card salary: CZK 73,823 gross/month, decisions until 30 Apr 2027 — salary, not a fee", "Blue Card salary: CZK 73,823 gross/month, decisions 30 Apr 2027 tak — salary hai, fees nahi", "Blue Card تنخواہ: CZK 73,823 مجموعی ماہانہ، فیصلے 30 اپریل 2027 تک — تنخواہ ہے، فیس نہیں", "راتب Blue Card: ‏CZK 73,823 إجمالي شهرياً، قرارات حتى 30 أبريل 2027 — راتب، ليس رسماً")),
    step(3, q("Apply in person with the listed-vacancy number: at a Czech diplomatic mission abroad (consular fee exactly CZK 5,000) or, if already legally in Czechia on a qualifying basis, at a Ministry of the Interior office (fee exactly CZK 2,500). Bring passport, contract stating salary and hours, and qualification evidence for the Blue Card. Pay only officially, and do not start work before the card/confirmation is granted. Nobody can guarantee a Czech card.",
      "Listed-vacancy number ke saath khud hazir ho kar apply karein: bahar Czech diplomatic mission mein (consular fees exactly CZK 5,000) ya, agar pehle se qualifying basis par legally Czechia mein hain, Ministry of the Interior office mein (fees exactly CZK 2,500). Passport, salary aur hours likha contract, Blue Card ke liye qualification saboot lein. Payment sirf officially karein, aur card/confirmation milne se pehle kaam shuru na karein. Czech card ki guarantee koi nahi de sakta.",
      "درج اسامی نمبر کے ساتھ خود حاضر ہو کر اپلائی کریں: بیرون ملک چیک مشن میں فیس درست CZK 5,000، چیکا میں CZK 2,500۔ کارڈ ملنے سے پہلے کام شروع نہ کریں۔",
      "قدّم شخصياً برقم الوظيفة المدرجة: في بعثة تشيكية في الخارج الرسم الدقيق CZK 5,000، وداخل تشيكيا CZK 2,500. لا تبدأ العمل قبل منح البطاقة."),
      [CZ_BLUE, CZ_EMPLOYEE],
      q("Applying fee exactly CZK 5,000 abroad / CZK 2,500 in Czechia — salary is not a fee", "Applying fees exactly CZK 5,000 bahar / CZK 2,500 Czechia mein — salary fees nahi hai", "درخواست فیس درست CZK 5,000 بیرون ملک / CZK 2,500 چیکا میں — تنخواہ فیس نہیں", "رسم التقديم الدقيق CZK 5,000 في الخارج / CZK 2,500 في تشيكيا — الراتب ليس رسماً")),
  ];
}

function greeceWorkSteps(): ScopedStep[] {
  return [
    step(1, q("Check if you qualify first: this Greece route is shown for every trade, but your trade alone does not make you eligible — a real Greek employer decides. Minimum wage is €920/month from 1 April 2026, paid in 14 payments = €12,880/year. There is NO change on 1 January 2027 and no invented 2027 minimum. The salary is pay to you, never an applying fee.",
      "Pehle check karein qualify karte hain ya nahi: yeh Greece route har trade par dikhaya jata hai, lekin sirf trade se eligible nahi hotay — asal Greek employer faisla karta hai. Minimum wage €920/month 1 April 2026 se hai, 14 payments mein = €12,880/saal. 1 January 2027 ko koi change NAHI aur invented 2027 minimum koi nahi. Salary aap ko milne wali raqam hai, applying fees kabhi nahi.",
      "یونان: کم از کم اجرت €920 ماہانہ 1 اپریل 2026 سے، 14 ادائیگیوں میں = €12,880 سالانہ۔ 1 جنوری 2027 کو کوئی تبدیلی نہیں، کوئی invented 2027 کم از کم نہیں۔ تنخواہ درخواست فیس نہیں۔",
      "اليونان: الحد الأدنى للأجور €920 شهرياً من 1 أبريل 2026، في 14 دفعة = €12,880 سنوياً. لا تغيير في 1 يناير 2027 ولا حد أدنى مخترع لعام 2027. الراتب ليس رسم تقديم."),
      [GR_LABOUR],
      undefined,
      q("Minimum wage €920/month, 14 payments (€12,880/year), no 1 Jan 2027 change", "Minimum wage €920/month, 14 payments (€12,880/saal), 1 Jan 2027 change nahi", "کم از کم اجرت €920 ماہانہ، 14 ادائیگیاں (€12,880 سالانہ)، 1 جنوری 2027 تبدیلی نہیں", "الحد الأدنى €920 شهرياً، 14 دفعة (€12,880 سنوياً)، لا تغيير 1 يناير 2027")),
    step(2, q("EU Blue Card (highly qualified): contract at least 6 months, gross salary at least 1.6x the average gross annual salary in Greece, card valid 3 years. 2024 FIGURE CAVEAT: the EU portal figure €31,918.83 is labelled 2024 — it is not a current 2027 threshold, so confirm the current figure officially before signing.",
      "EU Blue Card (highly qualified): contract kam az kam 6 months, gross salary kam az kam Greece ki average gross annual salary ka 1.6 guna, card valid 3 saal. 2024 FIGURE CAVEAT: EU portal figure €31,918.83 par 2024 label hai — yeh current 2027 hadd nahi hai, is liye sign karne se pehle current figure officially confirm karein.",
      "EU Blue Card: معاہدہ کم از کم 6 مہینے، مجموعی تنخواہ یونان کی اوسط مجموعی سالانہ تنخواہ کا کم از کم 1.6 گنا، کارڈ 3 سال کارآمد۔ پورٹل رقم €31,918.83 پر 2024 کا لیبل ہے — موجودہ 2027 حد نہیں۔",
      "‏EU Blue Card: عقد 6 أشهر على الأقل، راتب إجمالي 1.6 ضعف متوسط الراتب السنوي الإجمالي في اليونان على الأقل، البطاقة صالحة 3 سنوات. رقم البوابة €31,918.83 موسوم 2024 — ليس حداً حالياً لعام 2027."),
      [GR_BLUE, GR_LABOUR],
      q("Blue Card salary: 1.6x average (portal €31,918.83 = 2024 figure) — salary, not a fee", "Blue Card salary: 1.6x average (portal €31,918.83 = 2024 figure) — salary hai, fees nahi", "Blue Card تنخواہ: 1.6x اوسط (پورٹل €31,918.83 = 2024 رقم) — تنخواہ ہے، فیس نہیں", "راتب Blue Card: ‏1.6 ضعف المتوسط (رقم البوابة €31,918.83 = 2024) — راتب، ليس رسماً")),
    step(3, q("Metaklisi (employer invitation) is employer/quota-led: the Greek employer applies for a named worker inside the quota and the worker does not apply directly. 2026 quota is 94,240 in total — 44,240 dependent employment, 48,000 seasonal, 2,000 highly qualified. The 2027 quota is not announced yet — no invented 2027 total. QUOTA SCAM WARNING: nobody can sell you a quota place or an invitation approval.",
      "Metaklisi (employer invitation) employer/quota-led hai: Greek employer quota ke andar named worker ke liye apply karta hai aur worker seedha apply nahi karta. 2026 quota kul 94,240 hai — 44,240 dependent employment, 48,000 seasonal, 2,000 highly qualified. 2027 quota announce nahi hua — invented 2027 total koi nahi. QUOTA SCAM WARNING: quota place ya invitation approval koi bech nahi sakta.",
      "Metaklisi آجر/کوٹہ کی قیادت میں ہے: کارکن براہ راست اپلائی نہیں کرتا۔ 2026 کوٹہ کل 94,240 — 44,240 dependent، 48,000 seasonal، 2,000 highly qualified۔ 2027 کوٹہ اعلان نہیں ہوا۔ کوٹہ جگہ کوئی بیچ نہیں سکتا۔",
      "‏Metaklisi بقيادة صاحب العمل/الحصة: العامل لا يقدّم مباشرة. حصة 2026 هي 94,240 — ‏44,240 dependent، 48,000 seasonal، 2,000 highly qualified. حصة 2027 لم تُعلن بعد. لا أحد يبيع مكان حصة."),
      [GR_LABOUR]),
    step(4, q("Employer approval first, then the consulate: after the employer approval, apply for the national visa at the Greek consulate for your residence, then the residence permit in Greece, with passport and signed contract stating salary and duration. Check the exact applying fee on the official Greek page/consulate and pay only officially. Do not travel to Greece to work before your visa/permit is granted. Nobody can guarantee a Greek permit.",
      "Pehle employer approval, phir consulate: employer approval ke baad apne rehne walay mulk ke Greek consulate mein national visa apply karein, phir Greece mein residence permit, passport aur salary/duration likha signed contract ke saath. Exact applying fees official Greek page/consulate par check karein aur payment sirf officially karein. Visa/permit milne se pehle Greece kaam ke liye safar na karein. Greek permit ki guarantee koi nahi de sakta.",
      "پہلے آجر منظوری، پھر قونصل خانہ: درست فیس سرکاری یونانی صفحے/قونصل خانے پر دیکھیں۔ پرمٹ ملنے سے پہلے یونان کام کے لیے سفر نہ کریں۔",
      "موافقة صاحب العمل أولاً ثم القنصلية: تحقق من الرسم الدقيق في الصفحة/القنصلية اليونانية الرسمية. لا تسافر إلى اليونان للعمل قبل منح التأشيرة/التصريح."),
      [GR_LABOUR, GR_BLUE],
      q("Applying fee: check the official Greek page — salary/quota place is not a fee", "Applying fees: official Greek page check karein — salary/quota place fees nahi hai", "درخواست فیس: سرکاری یونانی صفحہ دیکھیں — تنخواہ/کوٹہ جگہ فیس نہیں", "رسم التقديم: تحقق من الصفحة اليونانية الرسمية — الراتب/مكان الحصة ليس رسماً")),
  ];
}

function maltaWorkSteps(): ScopedStep[] {
  return [
    step(1, q("Check if you qualify first: this Malta route is shown for every trade, but your trade alone does not make you eligible — a real Maltese employer offer decides. The Single Permit has NO named salary floor: there is no fixed Single Permit salary threshold, so do not trust one quoted as official. Minimum wage is €229.44/week in 2026 and €239.85/week from 1 January 2027 (legal notice published 24 December 2026). The salary is pay to you, never an applying fee.",
      "Pehle check karein qualify karte hain ya nahi: yeh Malta route har trade par dikhaya jata hai, lekin sirf trade se eligible nahi hotay — asal Maltese employer offer faisla karti hai. Single Permit ka koi named salary floor NAHI hai: fixed Single Permit salary hadd koi nahi, is liye official keh kar batayi gayi hadd par bharosa na karein. Minimum wage €229.44/week 2026 mein aur €239.85/week 1 January 2027 se hai (legal notice 24 December 2026). Salary aap ko milne wali raqam hai, applying fees kabhi nahi.",
      "مالٹا Single Permit کی کوئی نامزد تنخواہ حد نہیں۔ کم از کم اجرت €229.44 ہفتہ 2026، €239.85 ہفتہ 1 جنوری 2027 سے (قانونی نوٹس 24 دسمبر 2026)۔ تنخواہ درخواست فیس نہیں۔",
      "تصريح مالطا الموحد بلا حد راتب مسمى. الحد الأدنى للأجور €229.44 أسبوعياً في 2026 و€239.85 أسبوعياً من 1 يناير 2027 (إشعار قانوني 24 ديسمبر 2026). الراتب ليس رسم تقديم."),
      [MT_IDENTITA],
      undefined,
      q("Single Permit: no named salary floor · minimum wage €239.85/week from 1 Jan 2027", "Single Permit: named salary floor nahi · minimum wage €239.85/week 1 Jan 2027 se", "Single Permit: نامزد تنخواہ حد نہیں · کم از کم اجرت €239.85 ہفتہ 1 جنوری 2027 سے", "التصريح الموحد: بلا حد راتب مسمى · الحد الأدنى €239.85 أسبوعياً من 1 يناير 2027")),
    step(2, q("Key Employee Initiative (managerial/highly technical): annual gross salary at least €45,000/year with qualifications, warrant or experience evidence. Specialist Employee Initiative: annual gross salary at least €30,000/year with an MQF Level 6+ qualification related to the job, or a lower related qualification plus at least 3 years' directly relevant experience.",
      "Key Employee Initiative (managerial/highly technical): annual gross salary kam az kam €45,000/saal, qualifications, warrant ya experience saboot ke saath. Specialist Employee Initiative: annual gross salary kam az kam €30,000/saal, job se related MQF Level 6+ qualification, ya lower related qualification plus kam az kam 3 saal directly relevant experience ke saath.",
      "Key Employee: کم از کم €45,000 سالانہ۔ Specialist: کم از کم €30,000 سالانہ، MQF Level 6+ متعلقہ اہلیت یا کم اہلیت جمع 3 سال متعلقہ تجربہ۔",
      "‏Key Employee: ‏€45,000 سنوياً على الأقل. Specialist: ‏€30,000 سنوياً على الأقل، مؤهل MQF Level 6+ مرتبط أو مؤهل أدنى مرتبط مع 3 سنوات خبرة مرتبطة."),
      [MT_IDENTITA, MT_SPECIALIST],
      q("Key Employee €45,000/year · Specialist €30,000/year — salary, not a fee", "Key Employee €45,000/saal · Specialist €30,000/saal — salary hai, fees nahi", "Key Employee €45,000 سالانہ · Specialist €30,000 سالانہ — تنخواہ ہے، فیس نہیں", "‏Key Employee ‏€45,000 سنوياً · Specialist ‏€30,000 سنوياً — راتب، ليس رسماً")),
    step(3, q("EU Blue Card: gross salary at least 1.5x the average gross annual salary. Identità does not publish a euro amount for it, and the EU portal figure €34,956 is 2024-based — it is not a fixed 2027 figure, so confirm the current threshold officially before signing.",
      "EU Blue Card: gross salary kam az kam average gross annual salary ka 1.5 guna. Identità is ki euro raqam publish nahi karta, aur EU portal figure €34,956 2024-based hai — yeh fixed 2027 figure nahi hai, is liye sign karne se pehle current hadd officially confirm karein.",
      "EU Blue Card: اوسط مجموعی سالانہ تنخواہ کا کم از کم 1.5 گنا۔ Identità یورو رقم شائع نہیں کرتا، پورٹل رقم €34,956 2024 پر مبنی ہے — مقررہ 2027 رقم نہیں۔",
      "‏EU Blue Card: ‏1.5 ضعف متوسط الراتب السنوي الإجمالي على الأقل. Identità لا ينشر مبلغاً باليورو، ورقم البوابة €34,956 مبني على 2024 — ليس رقماً ثابتاً لعام 2027."),
      [MT_BLUE, MT_IDENTITA],
      q("Blue Card salary: 1.5x average (portal €34,956 = 2024-based) — salary, not a fee", "Blue Card salary: 1.5x average (portal €34,956 = 2024-based) — salary hai, fees nahi", "Blue Card تنخواہ: 1.5x اوسط (پورٹل €34,956 = 2024 مبنی) — تنخواہ ہے، فیس نہیں", "راتب Blue Card: ‏1.5 ضعف المتوسط (رقم البوابة €34,956 مبني على 2024) — راتب، ليس رسماً")),
    step(4, q("Employer applies online, you endorse it: the Maltese employer initiates and submits the application online and you endorse it before payment; labour-market testing applies and a decision may take up to 4 months. Current fee is exact: first-time Single Permit €600 (renewal €150/year, change of employer €600), paid only officially. ANNOUNCED, NOT LAW YET: €800 fee plus €400/year adult contribution — Parliament resumes 11 January 2027, so do not pay the announced amounts to anyone before they become law. Do not start work before your permit/interim receipt is granted. Nobody can guarantee a Maltese permit.",
      "Employer online apply karta hai, aap endorse karte hain: Maltese employer application online shuru aur submit karta hai aur payment se pehle aap endorse karte hain; labour-market testing lagta hai aur faisla 4 months tak lag sakta hai. Current fees exact hai: first-time Single Permit €600 (renewal €150/saal, change of employer €600), payment sirf officially. ANNOUNCED, ABHI LAW NAHI: €800 fees plus €400/saal adult contribution — Parliament 11 January 2027 ko resume hoga, is liye law banne se pehle announced raqam kisi ko na dein. Permit/interim receipt milne se pehle kaam shuru na karein. Maltese permit ki guarantee koi nahi de sakta.",
      "آجر آن لائن اپلائی کرتا ہے، آپ تصدیق کرتے ہیں۔ موجودہ فیس درست: پہلا Single Permit €600۔ اعلان شدہ €800 جمع €400 سالانہ بالغ شراکت ابھی قانون نہیں — پارلیمنٹ 11 جنوری 2027 کو بحال ہوگی۔ پرمٹ ملنے سے پہلے کام شروع نہ کریں۔",
      "صاحب العمل يقدّم عبر الإنترنت وأنت تؤيد. الرسم الحالي الدقيق: التصريح الموحد لأول مرة €600. المعلن €800 إضافة إلى €400 سنوياً مساهمة بالغ ليس قانوناً بعد — البرلمان يستأنف 11 يناير 2027. لا تبدأ العمل قبل منح التصريح."),
      [MT_IDENTITA],
      q("Fee today exactly €600; announced €800 + €400/year is not law yet", "Fees aaj exactly €600; announced €800 + €400/saal abhi law nahi", "فیس آج درست €600؛ اعلان شدہ €800 + €400 سالانہ ابھی قانون نہیں", "الرسم اليوم الدقيق €600؛ المعلن €800 + €400 سنوياً ليس قانوناً بعد")),
  ];
}

/* Hungary ordinary employment route citizenships (30 Dec 2026):
   Step 1 names exactly these three countries on purpose, like
   Denmark's 16 — permit exactly those names for Hungary Work. */
export const HUNGARY_ORDINARY_COUNTRIES = ["Armenia", "Georgia", "Philippines"];

function hungaryWorkSteps(origin: string): ScopedStep[] {
  const pakistanOrigin = /pakistan/i.test(origin);
  return [
    step(1, pakistanOrigin
      ? q("⚠️ WARNING — PAKISTAN IS NOT ELIGIBLE for Hungary's ordinary employment route. The residence permit for the purpose of employment is only for citizens of Armenia, Georgia and the Philippines, and the guest-worker route closed to new applicants from 6 June 2026. This ordinary route is NOT open to Pakistanis — do not plan on it. AGENT SCAM WARNING: any agent who asks a Pakistani citizen for money in the name of this ordinary/guest-worker route is cheating you — no agent can put you on that route. Do not pay. The 2027 quota is 10,000 including extensions; nobody can sell you a quota place.",
          "⚠️ WARNING — PAKISTAN Hungary ke ordinary employment route ke liye ELIGIBLE NAHI hai. Residence permit for the purpose of employment sirf Armenia, Georgia aur Philippines ke shehriyon ke liye hai, aur guest-worker route naye applicants ke liye 6 June 2026 se band hai. Yeh ordinary route Pakistaniyon ke liye open NAHI hai — is par plan na karein. AGENT SCAM WARNING: jo agent Pakistani shehri se is ordinary/guest-worker route ke naam par paisay mangay, woh dhoka de raha hai — koi agent aap ko is route par nahi dal sakta. Paisay na dein. 2027 quota 10,000 hai extensions samait; quota place koi bech nahi sakta.",
          "⚠️ انتباہ — پاکستان ہنگری کے عام ملازمت راستے کے لیے اہل نہیں۔ یہ صرف آرمینیا، جارجیا اور فلپائن کے شہریوں کے لیے ہے، اور guest-worker راستہ نئے درخواست دہندگان کے لیے 6 جون 2026 سے بند ہے۔ ایجنٹ اسکیم انتباہ: اس راستے کے نام پر پیسے مانگنے والا دھوکا دے رہا ہے۔ 2027 کوٹہ 10,000 بشمول توسیع۔",
          "⚠️ تحذير — باكستان غير مؤهلة لمسار التوظيف العادي في هنغاريا. هو فقط لمواطني أرمينيا وجورجيا والفلبين، ومسار العامل الضيف أُغلق للمتقدمين الجدد من 6 يونيو 2026. تحذير احتيال: من يطلب مالاً باسم هذا المسار يخدعك. حصة 2027 هي 10,000 شاملة التمديدات.")
      : q("⚠️ WARNING — Hungary's ordinary employment route is NOT open to everyone. The residence permit for the purpose of employment is only for citizens of Armenia, Georgia and the Philippines, and the guest-worker route closed to new applicants from 6 June 2026. Check your own citizenship against that official list in this step before anything else. AGENT SCAM WARNING: any agent who asks you for money in the name of this ordinary/guest-worker route when your citizenship is not on that list is cheating you. Do not pay. The 2027 quota is 10,000 including extensions; nobody can sell you a quota place.",
          "⚠️ WARNING — Hungary ka ordinary employment route har kisi ke liye open NAHI hai. Residence permit for the purpose of employment sirf Armenia, Georgia aur Philippines ke shehriyon ke liye hai, aur guest-worker route naye applicants ke liye 6 June 2026 se band hai. Sab se pehle apni citizenship is step ki official list se check karein. AGENT SCAM WARNING: agar aap ki citizenship is list mein nahi aur agent is ordinary/guest-worker route ke naam par paisay mangay to woh dhoka hai. Paisay na dein. 2027 quota 10,000 hai extensions samait; quota place koi bech nahi sakta.",
          "⚠️ انتباہ — ہنگری کا عام ملازمت راستہ ہر کسی کے لیے کھلا نہیں۔ یہ صرف آرمینیا، جارجیا اور فلپائن کے شہریوں کے لیے ہے، اور guest-worker راستہ 6 جون 2026 سے بند ہے۔ پہلے اپنی شہریت سرکاری فہرست سے چیک کریں۔ 2027 کوٹہ 10,000 بشمول توسیع۔",
          "⚠️ تحذير — مسار التوظيف العادي في هنغاريا ليس مفتوحاً للجميع. هو فقط لمواطني أرمينيا وجورجيا والفلبين، ومسار العامل الضيف أُغلق من 6 يونيو 2026. تحقق من جنسيتك مقابل القائمة الرسمية أولاً. حصة 2027 هي 10,000 شاملة التمديدات."),
          [HU_EMPLOYMENT]),
    step(2, q("Check if you qualify first: this Hungary route is shown for every trade, but your trade alone does not make you eligible. The separate EU Blue Card route is for highly qualified work: contract at least 6 months and gross salary at least HUF 1,091,244/month from 1 January 2027, or HUF 872,995/month for listed health occupations. The 2027 figures also apply to cards valid in 2027 and to applications filed in 2026 but decided in 2027. The 2026 figures (HUF 1,001,048/month; listed health HUF 800,838/month) are OLD. The salary is pay to you, never an applying fee.",
      "Pehle check karein qualify karte hain ya nahi: yeh Hungary route har trade par dikhaya jata hai, lekin sirf trade se eligible nahi hotay. Alag EU Blue Card route highly qualified kaam ke liye hai: contract kam az kam 6 months aur gross salary kam az kam HUF 1,091,244/month 1 January 2027 se, ya listed health occupations ke liye HUF 872,995/month. 2027 figures 2027 mein valid cards par aur 2026 mein file ho kar 2027 mein decide honay walay cases par bhi lagtay hain. 2026 figures (HUF 1,001,048/month; listed health HUF 800,838/month) PURANAY hain. Salary aap ko milne wali raqam hai, applying fees kabhi nahi.",
      "EU Blue Card: معاہدہ کم از کم 6 مہینے، مجموعی تنخواہ کم از کم HUF 1,091,244 ماہانہ 1 جنوری 2027 سے، درج صحت پیشوں کے لیے HUF 872,995 ماہانہ۔ 2027 رقمیں 2027 میں کارآمد کارڈز اور 2026 میں فائل ہو کر 2027 میں فیصلہ ہونے والے کیسز پر بھی لگتی ہیں۔ 2026 رقمیں پرانی ہیں۔ تنخواہ درخواست فیس نہیں۔",
      "‏EU Blue Card: عقد 6 أشهر على الأقل وراتب إجمالي HUF 1,091,244 شهرياً على الأقل من 1 يناير 2027، أو HUF 872,995 شهرياً للمهن الصحية المدرجة. أرقام 2027 تنطبق أيضاً على البطاقات الصالحة في 2027 والقضايا المقدمة في 2026 والمقررة في 2027. أرقام 2026 قديمة. الراتب ليس رسم تقديم."),
      [HU_FAQ, HU_EMPLOYMENT],
      q("Blue Card salary HUF 1,091,244/month from 1 Jan 2027 (health HUF 872,995) — salary, not a fee", "Blue Card salary HUF 1,091,244/month 1 Jan 2027 se (health HUF 872,995) — salary hai, fees nahi", "Blue Card تنخواہ HUF 1,091,244 ماہانہ 1 جنوری 2027 سے (صحت HUF 872,995) — تنخواہ ہے، فیس نہیں", "راتب Blue Card ‏HUF 1,091,244 شهرياً من 1 يناير 2027 (الصحة HUF 872,995) — راتب، ليس رسماً")),
    step(3, q("General pay floors from 1 January 2027: minimum wage HUF 347,000/month and guaranteed wage minimum HUF 396,000/month. These floors do not open the ordinary route to other citizenships and are far below the Blue Card threshold — a contract at the minimum wage does not meet the Blue Card rule.",
      "General pay floors 1 January 2027 se: minimum wage HUF 347,000/month aur guaranteed wage minimum HUF 396,000/month. Yeh floors ordinary route doosri citizenships ke liye open nahi karte aur Blue Card hadd se bohat neeche hain — minimum wage wala contract Blue Card rule par poora nahi utarta.",
      "عام تنخواہ حدیں 1 جنوری 2027 سے: کم از کم اجرت HUF 347,000 ماہانہ، guaranteed HUF 396,000 ماہانہ۔ یہ Blue Card حد سے بہت نیچے ہیں۔",
      "حدود الأجر العامة من 1 يناير 2027: الحد الأدنى HUF 347,000 شهرياً والمضمون HUF 396,000 شهرياً. هي أدنى بكثير من حد Blue Card."),
      [HU_EMPLOYMENT],
      undefined,
      q("Minimum wage HUF 347,000/month · guaranteed HUF 396,000/month", "Minimum wage HUF 347,000/month · guaranteed HUF 396,000/month", "کم از کم اجرت HUF 347,000 ماہانہ · guaranteed HUF 396,000 ماہانہ", "الحد الأدنى HUF 347,000 شهرياً · المضمون HUF 396,000 شهرياً")),
    step(4, q("Contract first, then the official application: get the Hungarian employer contract/preliminary agreement stating gross salary and duration, then apply through the official route for your case with passport and qualification evidence. Fee exact (official OIF): residence permit + entry visa EUR 110 at a diplomatic mission/consular post; EU Blue Card in Hungary HUF 39,000 in person or HUF 26,000 via Enter Hungary — pay only officially. Do not travel to Hungary to work before your permit is granted. Nobody can guarantee a Hungarian permit.",
      "Pehle contract, phir official application: Hungarian employer contract/preliminary agreement lein jis mein gross salary aur duration likhi ho, phir apne case ke official route se passport aur qualification saboot ke saath apply karein. Fees exact (official OIF): residence permit + entry visa EUR 110 diplomatic mission/consular post par; EU Blue Card Hungary mein HUF 39,000 in person ya HUF 26,000 Enter Hungary se — payment sirf officially karein. Permit milne se pehle Hungary kaam ke liye safar na karein. Hungarian permit ki guarantee koi nahi de sakta.",
      "پہلے معاہدہ، پھر سرکاری درخواست۔ فیس درست (سرکاری OIF): رہائشی پرمٹ + داخلہ ویزا EUR 110؛ EU Blue Card ہنگری میں HUF 39,000 یا Enter Hungary سے HUF 26,000۔ پرمٹ ملنے سے پہلے ہنگری کام کے لیے سفر نہ کریں۔",
      "العقد أولاً ثم التقديم الرسمي. الرسم الدقيق (OIF الرسمي): تصريح الإقامة + تأشيرة الدخول EUR 110؛ EU Blue Card في هنغاريا HUF 39,000 أو HUF 26,000 عبر Enter Hungary. لا تسافر إلى هنغاريا للعمل قبل منح التصريح."),
      [HU_FEES, HU_EMPLOYMENT],
      q("Fee exactly EUR 110 at mission; Blue Card HUF 39,000 / HUF 26,000 — salary is not a fee", "Fees exactly EUR 110 mission par; Blue Card HUF 39,000 / HUF 26,000 — salary fees nahi hai", "فیس درست EUR 110 مشن پر؛ Blue Card HUF 39,000 / HUF 26,000 — تنخواہ فیس نہیں", "الرسم الدقيق EUR 110 في البعثة؛ Blue Card ‏HUF 39,000 / HUF 26,000 — الراتب ليس رسماً")),
  ];
}


function romaniaWorkSteps(): ScopedStep[] {
  return [
    step(1, q("Check if you qualify first: this Romania route is shown for every trade, but your trade alone does not make you eligible — a real Romanian employer, the shortage list and the quota decide. The old separate work permit (aviz de muncă) ended on 27 April 2026 under Ordinance 32/2026; there is no aviz to buy or apply for. Minimum wage is RON 4,325/month from 1 July 2026 and the same on 1 January 2027 — no invented rise. The salary is pay to you, never an applying fee.",
      "Pehle check karein qualify karte hain ya nahi: yeh Romania route har trade par dikhaya jata hai, lekin sirf trade se eligible nahi hotay — asal Romanian employer, shortage list aur quota faisla karte hain. Purana alag work permit (aviz de muncă) 27 April 2026 ko Ordinance 32/2026 se khatam ho gaya; khareedne ya apply karne ke liye koi aviz nahi. Minimum wage RON 4,325/month 1 July 2026 se hai aur 1 January 2027 ko bhi wahi — invented rise koi nahi. Salary aap ko milne wali raqam hai, applying fees kabhi nahi.",
      "رومانیہ: پرانا الگ ورک پرمٹ (aviz de muncă) 27 اپریل 2026 کو Ordinance 32/2026 سے ختم ہو گیا۔ کم از کم اجرت RON 4,325 ماہانہ 1 جولائی 2026 سے، 1 جنوری 2027 کو بھی وہی — کوئی invented اضافہ نہیں۔ تنخواہ درخواست فیس نہیں۔",
      "رومانيا: انتهى تصريح العمل المنفصل القديم (aviz de muncă) في 27 أبريل 2026 بموجب Ordinance 32/2026. الحد الأدنى للأجور RON 4,325 شهرياً من 1 يوليو 2026 ونفسه في 1 يناير 2027 — لا زيادة مخترعة. الراتب ليس رسم تقديم."),
      [RO_VISAS],
      undefined,
      q("Minimum wage RON 4,325/month, same on 1 Jan 2027 · aviz de muncă ended 27 Apr 2026", "Minimum wage RON 4,325/month, 1 Jan 2027 bhi wahi · aviz de muncă 27 Apr 2026 khatam", "کم از کم اجرت RON 4,325 ماہانہ، 1 جنوری 2027 بھی وہی · aviz de muncă 27 اپریل 2026 ختم", "الحد الأدنى RON 4,325 شهرياً، نفسه 1 يناير 2027 · aviz de muncă انتهى 27 أبريل 2026")),
    step(2, q("D/AM1 (highly qualified): a vacant job requiring highly qualified workers for at least 6 months. The salary floor is the average gross wage — RON 9,192/month for 2026. A 2027 figure of RON 9,649/month is NOT shown as in force here without published-law confirmation, so confirm the current floor officially before signing.",
      "D/AM1 (highly qualified): khali job jis ke liye kam az kam 6 months highly qualified workers chahiyein. Salary floor average gross wage hai — RON 9,192/month 2026 ke liye. 2027 figure RON 9,649/month yahan in force nahi dikhaya gaya jab tak published law confirm na ho, is liye sign karne se pehle current floor officially confirm karein.",
      "D/AM1: کم از کم 6 مہینے کی highly qualified ملازمت۔ تنخواہ حد اوسط مجموعی اجرت — RON 9,192 ماہانہ 2026 کے لیے۔ 2027 رقم RON 9,649 ماہانہ شائع شدہ قانون کی تصدیق کے بغیر نافذ نہیں دکھائی گئی۔",
      "‏D/AM1: وظيفة مؤهلة تأهيلاً عالياً لمدة 6 أشهر على الأقل. حد الراتب هو متوسط الأجر الإجمالي — RON 9,192 شهرياً لعام 2026. رقم 2027 البالغ RON 9,649 شهرياً لا يُعرض نافذاً دون تأكيد قانون منشور."),
      [RO_VISAS, RO_EMPLOYERS],
      q("D/AM1 salary floor RON 9,192/month (2026); RON 9,649 not confirmed in force — salary, not a fee", "D/AM1 salary floor RON 9,192/month (2026); RON 9,649 in force confirm nahi — salary hai, fees nahi", "D/AM1 تنخواہ حد RON 9,192 ماہانہ (2026)؛ RON 9,649 نافذ تصدیق نہیں — تنخواہ ہے، فیس نہیں", "حد راتب D/AM1 ‏RON 9,192 شهرياً (2026)؛ RON 9,649 غير مؤكد النفاذ — راتب، ليس رسماً")),
    step(3, q("D/AM2 (permanent/seasonal): only if your occupation is on the shortage list of 372 occupations and a quota place remains. The 2026 quota is 90,000; the 2027 quota figure 80,000 is only a draft, not adopted — never treat it as settled. QUOTA-SLOT SCAM WARNING: nobody can sell you a quota slot or a guaranteed D/AM2 place.",
      "D/AM2 (permanent/seasonal): sirf tab jab aap ka occupation 372 occupations wali shortage list par ho aur quota place baqi ho. 2026 quota 90,000 hai; 2027 quota figure 80,000 sirf draft hai, adopted nahi — settled kabhi na samjhein. QUOTA-SLOT SCAM WARNING: quota slot ya guaranteed D/AM2 place koi bech nahi sakta.",
      "D/AM2: صرف تب جب پیشہ 372 پیشوں کی shortage فہرست پر ہو اور کوٹہ جگہ باقی ہو۔ 2026 کوٹہ 90,000؛ 2027 رقم 80,000 صرف مسودہ ہے، منظور نہیں۔ کوٹہ جگہ کوئی بیچ نہیں سکتا۔",
      "‏D/AM2: فقط إذا كانت مهنتك في قائمة النقص ذات 372 مهنة وبقي مكان في الحصة. حصة 2026 هي 90,000؛ رقم 2027 البالغ 80,000 مسودة فقط، غير معتمد. لا أحد يبيع مكان حصة."),
      [RO_EMPLOYERS, RO_VISAS]),
    step(4, q("Employer/agency files first, then the consulate: the employer (D/AM1) or authorised placement agency / authorised employer (D/AM2) submits the single application on WorkinRomania.gov.ro after a firm job offer — the worker does not file directly. After approval, apply for the D/AM visa at the Romanian consulate for your residence, then the residence permit after entry, with passport and signed contract stating salary and duration. Check the exact applying fee on the official WorkinRomania/consulate page and pay only officially. Do not travel to Romania to work before your visa/permit is granted. Nobody can guarantee a Romanian permit.",
      "Pehle employer/agency file karta hai, phir consulate: employer (D/AM1) ya authorised placement agency / authorised employer (D/AM2) firm job offer ke baad WorkinRomania.gov.ro par single application submit karta hai — worker seedha file nahi karta. Approval ke baad apne rehne walay mulk ke Romanian consulate mein D/AM visa apply karein, phir entry ke baad residence permit, passport aur salary/duration likha signed contract ke saath. Exact applying fees official WorkinRomania/consulate page par check karein aur payment sirf officially karein. Visa/permit milne se pehle Romania kaam ke liye safar na karein. Romanian permit ki guarantee koi nahi de sakta.",
      "پہلے آجر/ایجنسی فائل کرتی ہے، پھر قونصل خانہ: کارکن براہ راست فائل نہیں کرتا۔ درست فیس سرکاری WorkinRomania/قونصل خانہ صفحے پر دیکھیں۔ پرمٹ ملنے سے پہلے رومانیہ کام کے لیے سفر نہ کریں۔",
      "صاحب العمل/الوكالة يقدّم أولاً ثم القنصلية: العامل لا يقدّم مباشرة. تحقق من الرسم الدقيق في صفحة WorkinRomania/القنصلية الرسمية. لا تسافر إلى رومانيا للعمل قبل منح التأشيرة/التصريح."),
      [RO_VISAS, RO_EMPLOYERS],
      q("Applying fee: check the official WorkinRomania page — salary/quota slot is not a fee", "Applying fees: official WorkinRomania page check karein — salary/quota slot fees nahi hai", "درخواست فیس: سرکاری WorkinRomania صفحہ دیکھیں — تنخواہ/کوٹہ جگہ فیس نہیں", "رسم التقديم: تحقق من صفحة WorkinRomania الرسمية — الراتب/مكان الحصة ليس رسماً")),
  ];
}

function croatiaWorkSteps(): ScopedStep[] {
  return [
    step(1, q("Check if you qualify first: this Croatia route is shown for every trade, but your trade alone does not make you eligible — a real Croatian employer decides, and you may work only in the job and for the employer named in your permit. Minimum wage rises from €1,050/month to €1,130/month on 1 January 2027; night, Sunday and overtime supplements do NOT count toward it, and a sector collective agreement can set a higher floor. The salary is pay to you, never an applying fee.",
      "Pehle check karein qualify karte hain ya nahi: yeh Croatia route har trade par dikhaya jata hai, lekin sirf trade se eligible nahi hotay — asal Croatian employer faisla karta hai, aur aap sirf permit mein named job aur employer ke liye kaam kar sakte hain. Minimum wage €1,050/month se €1,130/month 1 January 2027 ko ho jati hai; night, Sunday aur overtime supplements is mein count NAHI hotay, aur sector collective agreement zyada floor de sakta hai. Salary aap ko milne wali raqam hai, applying fees kabhi nahi.",
      "کروشیا: کم از کم اجرت €1,050 ماہانہ سے €1,130 ماہانہ 1 جنوری 2027 کو۔ رات، اتوار اور اوورٹائم سپلیمنٹس اس میں شمار نہیں ہوتے، اور سیکٹر معاہدہ زیادہ حد دے سکتا ہے۔ تنخواہ درخواست فیس نہیں۔",
      "كرواتيا: يرتفع الحد الأدنى للأجور من €1,050 شهرياً إلى €1,130 شهرياً في 1 يناير 2027؛ إضافات الليل والأحد والعمل الإضافي لا تُحسب فيه، واتفاقية قطاع قد تضع حداً أعلى. الراتب ليس رسم تقديم."),
      [HR_WORK],
      undefined,
      q("Minimum wage €1,130/month from 1 Jan 2027; supplements excluded, sector floor may be higher", "Minimum wage €1,130/month 1 Jan 2027 se; supplements count nahi, sector floor zyada ho sakta hai", "کم از کم اجرت €1,130 ماہانہ 1 جنوری 2027 سے؛ سپلیمنٹس شمار نہیں، سیکٹر حد زیادہ ہو سکتی ہے", "الحد الأدنى €1,130 شهرياً من 1 يناير 2027؛ الإضافات مستبعدة وحد القطاع قد يكون أعلى")),
    step(2, q("Ordinary stay and work permit: the employer usually must request the HZZ (Croatian Employment Service) labour-market test and Employment Service opinion before employing you. Anyone promising an ordinary permit with every test skipped should not be trusted.",
      "Ordinary stay and work permit: employer ko aam tor par aap ko employ karne se pehle HZZ (Croatian Employment Service) labour-market test aur Employment Service opinion request karna hota hai. Jo ordinary permit har test skip karke wada kare, us par bharosa na karein.",
      "عام stay and work permit: آجر کو عام طور پر پہلے HZZ labour-market test اور Employment Service رائے مانگنی ہوتی ہے۔",
      "تصريح الإقامة والعمل العادي: يجب على صاحب العمل عادة طلب اختبار سوق العمل HZZ ورأي خدمة التوظيف أولاً."),
      [HR_WORK]),
    step(3, q("EU Blue Card (highly qualified): no labour-market test, contract at least 6 months, gross salary at least 1.5x the previous year's average gross salary — €3,024/month as the dated 2026 reference, or €2,419.20/month if your qualification was obtained within the last 3 years. There is no invented 2027 figure here; recheck the new average officially before signing.",
      "EU Blue Card (highly qualified): labour-market test nahi, contract kam az kam 6 months, gross salary kam az kam pichlay saal ki average gross salary ka 1.5 guna — €3,024/month dated 2026 reference ke tor par, ya €2,419.20/month agar qualification pichlay 3 saal mein mili ho. Yahan invented 2027 figure koi nahi; sign karne se pehle naya average officially dobara check karein.",
      "EU Blue Card: labour-market test نہیں، معاہدہ کم از کم 6 مہینے، مجموعی تنخواہ پچھلے سال کی اوسط کا کم از کم 1.5 گنا — €3,024 ماہانہ dated 2026 حوالہ، یا €2,419.20 ماہانہ اگر اہلیت پچھلے 3 سال میں ملی ہو۔ invented 2027 رقم نہیں۔",
      "‏EU Blue Card: لا اختبار سوق عمل، عقد 6 أشهر على الأقل، راتب إجمالي 1.5 ضعف متوسط العام الماضي على الأقل — €3,024 شهرياً كمرجع مؤرخ 2026، أو €2,419.20 شهرياً إذا حصلت على المؤهل خلال 3 سنوات. لا رقم مخترع لعام 2027."),
      [HR_BLUE, HR_WORK],
      q("Blue Card salary €3,024/month (2026 ref.; €2,419.20 recent qualification) — salary, not a fee", "Blue Card salary €3,024/month (2026 ref.; €2,419.20 recent qualification) — salary hai, fees nahi", "Blue Card تنخواہ €3,024 ماہانہ (2026 حوالہ؛ €2,419.20 حالیہ اہلیت) — تنخواہ ہے، فیس نہیں", "راتب Blue Card ‏€3,024 شهرياً (مرجع 2026؛ €2,419.20 مؤهل حديث) — راتب، ليس رسماً")),
    step(4, q("Employer offer first, then the official application: apply through the official Croatian route for your case (diplomatic mission/consular post or police administration as instructed) with passport, contract stating gross salary and duration, and qualification evidence for the Blue Card. Fee exact (official mup.gov.hr): €74.32 for the granted stay and work permit, plus €31.85 for the biometric residence permit (€59.73 accelerated) and €9.29 issuance fee — pay only officially. Do not start work before your permit is granted. Nobody can guarantee a Croatian permit.",
      "Pehle employer offer, phir official application: apne case ke official Croatian route se apply karein (diplomatic mission/consular post ya police administration, jaisi hidayat ho) passport, gross salary aur duration likha contract, aur Blue Card ke liye qualification saboot ke saath. Fees exact (official mup.gov.hr): granted stay and work permit €74.32, plus biometric residence permit €31.85 (€59.73 accelerated) aur €9.29 issuance fees — payment sirf officially karein. Permit milne se pehle kaam shuru na karein. Croatian permit ki guarantee koi nahi de sakta.",
      "پہلے آجر پیشکش، پھر سرکاری درخواست۔ فیس درست (سرکاری mup.gov.hr): پرمٹ €74.32، بائیو میٹرک رہائشی پرمٹ €31.85 (€59.73 تیز) اور €9.29 اجراء فیس۔ پرمٹ ملنے سے پہلے کام شروع نہ کریں۔",
      "عرض صاحب العمل أولاً ثم التقديم الرسمي. الرسم الدقيق (mup.gov.hr الرسمي): التصريح €74.32، تصريح الإقامة البيومتري €31.85 (€59.73 معجّل) ورسم إصدار €9.29. لا تبدأ العمل قبل منح التصريح."),
      [HR_WORK, HR_BLUE],
      q("Fee exactly €74.32 + €31.85 (€59.73 accelerated) + €9.29 — salary is not a fee", "Fees exactly €74.32 + €31.85 (€59.73 accelerated) + €9.29 — salary fees nahi hai", "فیس درست €74.32 + €31.85 (€59.73 تیز) + €9.29 — تنخواہ فیس نہیں", "الرسم الدقيق €74.32 + €31.85 (€59.73 معجّل) + €9.29 — الراتب ليس رسماً")),
  ];
}

function lithuaniaWorkSteps(): ScopedStep[] {
  return [
    step(1, q("Check if you qualify first: this Lithuania route is shown for every trade, but your trade alone does not make you eligible — a real Lithuanian employer, the quota and the tests decide. Minimum wage is €1,245/month (€7.61/hour) from 1 January 2027, but the minimum wage alone does NOT satisfy the immigration tests. The salary is pay to you, never an applying fee.",
      "Pehle check karein qualify karte hain ya nahi: yeh Lithuania route har trade par dikhaya jata hai, lekin sirf trade se eligible nahi hotay — asal Lithuanian employer, quota aur tests faisla karte hain. Minimum wage €1,245/month (€7.61/hour) 1 January 2027 se hai, lekin minimum wage akelay immigration tests poore NAHI karta. Salary aap ko milne wali raqam hai, applying fees kabhi nahi.",
      "لتھوانیا: کم از کم اجرت €1,245 ماہانہ (€7.61 فی گھنٹہ) 1 جنوری 2027 سے، لیکن کم از کم اجرت اکیلے immigration tests پورے نہیں کرتی۔ تنخواہ درخواست فیس نہیں۔",
      "ليتوانيا: الحد الأدنى للأجور €1,245 شهرياً (€7.61 في الساعة) من 1 يناير 2027، لكن الحد الأدنى وحده لا يستوفي اختبارات الهجرة. الراتب ليس رسم تقديم."),
      [LT_BLUE],
      undefined,
      q("Minimum wage €1,245/month (€7.61/hour) from 1 Jan 2027 — alone insufficient", "Minimum wage €1,245/month (€7.61/hour) 1 Jan 2027 se — akelay kaafi nahi", "کم از کم اجرت €1,245 ماہانہ (€7.61 فی گھنٹہ) 1 جنوری 2027 سے — اکیلے کافی نہیں", "الحد الأدنى €1,245 شهرياً (€7.61 في الساعة) من 1 يناير 2027 — وحده غير كافٍ")),
    step(2, q("Ordinary temporary residence for work: the 2027 quota is 25,500 places and the 2026 quota was exhausted in September 2026. Inside the quota you need one of: a matching qualification, OR at least 1 year of relevant experience in the last 3 years, OR pay of at least €2,411.40/month. After the quota is exhausted, pay must be at least €2,893.68/month, or 1x the average (€2,411.40/month) for a listed shortage occupation. QUOTA SCAM WARNING: nobody can sell you a quota place.",
      "Ordinary temporary residence for work: 2027 quota 25,500 places hai aur 2026 quota September 2026 mein exhaust ho gaya tha. Quota ke andar in mein se ek chahiye: matching qualification, YA pichlay 3 saal mein kam az kam 1 saal relevant experience, YA pay kam az kam €2,411.40/month. Quota exhaust honay ke baad pay kam az kam €2,893.68/month, ya listed shortage occupation ke liye 1x average (€2,411.40/month) honi chahiye. QUOTA SCAM WARNING: quota place koi bech nahi sakta.",
      "عام عارضی رہائش برائے کام: 2027 کوٹہ 25,500، 2026 کوٹہ ستمبر 2026 میں ختم۔ کوٹے کے اندر: matching اہلیت، یا پچھلے 3 سال میں 1 سال متعلقہ تجربہ، یا تنخواہ کم از کم €2,411.40 ماہانہ۔ کوٹہ ختم ہونے کے بعد €2,893.68 ماہانہ، درج shortage کے لیے 1x اوسط۔ کوٹہ جگہ کوئی بیچ نہیں سکتا۔",
      "الإقامة المؤقتة العادية للعمل: حصة 2027 هي 25,500 وحصة 2026 استُنفدت في سبتمبر 2026. داخل الحصة: مؤهل مطابق، أو سنة خبرة مرتبطة في آخر 3 سنوات، أو أجر €2,411.40 شهرياً على الأقل. بعد استنفاد الحصة €2,893.68 شهرياً، وللنقص المدرج 1 ضعف المتوسط. لا أحد يبيع مكان حصة."),
      [LT_BLUE]),
    step(3, q("EU Blue Card (highly qualified, outside the quota): contract at least 6 months and gross salary at least €3,617.10/month, or €2,893.68/month for a listed shortage occupation. These average-based figures (€2,411.40 / €2,893.68 / €3,617.10) come from May 2026 and will change in spring 2027 — they are not fixed 2027 figures, so confirm the current average officially before signing.",
      "EU Blue Card (highly qualified, quota se bahar): contract kam az kam 6 months aur gross salary kam az kam €3,617.10/month, ya listed shortage occupation ke liye €2,893.68/month. Yeh average-based figures (€2,411.40 / €2,893.68 / €3,617.10) May 2026 se hain aur spring 2027 mein badlenge — fixed 2027 figures nahi hain, is liye sign karne se pehle current average officially confirm karein.",
      "EU Blue Card (کوٹے سے باہر): معاہدہ کم از کم 6 مہینے، مجموعی تنخواہ کم از کم €3,617.10 ماہانہ، درج shortage کے لیے €2,893.68 ماہانہ۔ یہ اوسط رقمیں مئی 2026 سے ہیں اور بہار 2027 میں بدلیں گی — مقررہ 2027 رقمیں نہیں۔",
      "‏EU Blue Card (خارج الحصة): عقد 6 أشهر على الأقل وراتب إجمالي €3,617.10 شهرياً على الأقل، أو €2,893.68 شهرياً للنقص المدرج. أرقام المتوسط هذه من مايو 2026 وستتغير في ربيع 2027 — ليست أرقاماً ثابتة لعام 2027."),
      [LT_BLUE],
      q("Blue Card salary €3,617.10/month (shortage €2,893.68), May 2026 figures — salary, not a fee", "Blue Card salary €3,617.10/month (shortage €2,893.68), May 2026 figures — salary hai, fees nahi", "Blue Card تنخواہ €3,617.10 ماہانہ (shortage €2,893.68)، مئی 2026 رقمیں — تنخواہ ہے، فیس نہیں", "راتب Blue Card ‏€3,617.10 شهرياً (النقص €2,893.68)، أرقام مايو 2026 — راتب، ليس رسماً")),
    step(4, q("Employer offer first, then the official application: apply through the official Lithuanian Migration Department/MIGRIS route for your case with passport, contract stating gross salary and duration, and qualification/experience evidence. Check the exact applying fee on the official page and pay only officially. Do not travel to Lithuania to work before your permit is granted. Nobody can guarantee a Lithuanian permit.",
      "Pehle employer offer, phir official application: apne case ke official Lithuanian Migration Department/MIGRIS route se apply karein passport, gross salary aur duration likha contract, aur qualification/experience saboot ke saath. Exact applying fees official page par check karein aur payment sirf officially karein. Permit milne se pehle Lithuania kaam ke liye safar na karein. Lithuanian permit ki guarantee koi nahi de sakta.",
      "پہلے آجر پیشکش، پھر سرکاری درخواست: سرکاری Migration Department/MIGRIS راستے سے اپلائی کریں۔ درست فیس سرکاری صفحے پر دیکھیں۔ پرمٹ ملنے سے پہلے لتھوانیا کام کے لیے سفر نہ کریں۔",
      "عرض صاحب العمل أولاً ثم التقديم الرسمي عبر مسار إدارة الهجرة الليتوانية/MIGRIS الرسمي. تحقق من الرسم الدقيق في الصفحة الرسمية. لا تسافر إلى ليتوانيا للعمل قبل منح التصريح."),
      [LT_BLUE],
      q("Applying fee: check the official Migration Department page — salary/quota place is not a fee", "Applying fees: official Migration Department page check karein — salary/quota place fees nahi hai", "درخواست فیس: سرکاری Migration Department صفحہ دیکھیں — تنخواہ/کوٹہ جگہ فیس نہیں", "رسم التقديم: تحقق من صفحة إدارة الهجرة الرسمية — الراتب/مكان الحصة ليس رسماً")),
  ];
}

function bulgariaWorkSteps(): ScopedStep[] {
  return [
    step(1, q("Check if you qualify first: this Bulgaria route is shown for every trade, but your trade alone does not make you eligible — a real Bulgarian employer, the labour-market test and the headcount quota decide. Minimum wage rises from €620.20/month to €660/month on 1 January 2027. The salary is pay to you, never an applying fee.",
      "Pehle check karein qualify karte hain ya nahi: yeh Bulgaria route har trade par dikhaya jata hai, lekin sirf trade se eligible nahi hotay — asal Bulgarian employer, labour-market test aur headcount quota faisla karte hain. Minimum wage €620.20/month se €660/month 1 January 2027 ko ho jati hai. Salary aap ko milne wali raqam hai, applying fees kabhi nahi.",
      "بلغاریہ: کم از کم اجرت €620.20 ماہانہ سے €660 ماہانہ 1 جنوری 2027 کو۔ تنخواہ درخواست فیس نہیں۔",
      "بلغاريا: يرتفع الحد الأدنى للأجور من €620.20 شهرياً إلى €660 شهرياً في 1 يناير 2027. الراتب ليس رسم تقديم."),
      [BG_WORK],
      undefined,
      q("Minimum wage €660/month from 1 Jan 2027", "Minimum wage €660/month 1 Jan 2027 se", "کم از کم اجرت €660 ماہانہ 1 جنوری 2027 سے", "الحد الأدنى €660 شهرياً من 1 يناير 2027")),
    step(2, q("Single Permit (ordinary employment): the employer applies first and must pass the labour-market test. Headcount quota: third-country nationals employed over the previous 12 months may not exceed 20% of the employer's average headcount, or 35% for a small or medium-sized enterprise. Permit up to 3 years. QUOTA SCAM WARNING: nobody can sell you a quota place.",
      "Single Permit (ordinary employment): employer pehle apply karta hai aur labour-market test pass karna hota hai. Headcount quota: pichlay 12 months mein employ kiye gaye third-country nationals employer ki average headcount ke 20% se zyada nahi ho sakte, SME ke liye 35%. Permit up to 3 saal. QUOTA SCAM WARNING: quota place koi bech nahi sakta.",
      "Single Permit: آجر پہلے اپلائی کرتا ہے اور labour-market test پاس کرنا ہوتا ہے۔ کوٹہ اوسط عملے کا 20%، SME کے لیے 35%۔ پرمٹ 3 سال تک۔ کوٹہ جگہ کوئی بیچ نہیں سکتا۔",
      "التصريح الموحد: صاحب العمل يقدّم أولاً ويجب اجتياز اختبار سوق العمل. الحصة 20% من متوسط عدد الموظفين، 35% للمنشآت الصغيرة والمتوسطة. التصريح حتى 3 سنوات. لا أحد يبيع مكان حصة."),
      [BG_WORK]),
    step(3, q("EU Blue Card (highly qualified, outside the quota): contract at least 6 months and gross salary at least 1.5x the national average gross wage. That is a formula, not a fixed permanent euro amount — a nearby indicative estimate is about €2,120/month in December 2026 only, not a fixed 2027 figure, so confirm the employer's calculation officially when the contract is signed.",
      "EU Blue Card (highly qualified, quota se bahar): contract kam az kam 6 months aur gross salary kam az kam national average gross wage ka 1.5 guna. Yeh formula hai, fixed permanent euro raqam nahi — qareebi indicative estimate qareeb €2,120/month sirf December 2026 mein hai, fixed 2027 figure nahi, is liye contract sign karte waqt employer ki calculation officially confirm karein.",
      "EU Blue Card (کوٹے سے باہر): معاہدہ کم از کم 6 مہینے، مجموعی تنخواہ قومی اوسط کا کم از کم 1.5 گنا۔ یہ فارمولا ہے، مقررہ یورو رقم نہیں — قریبی تخمینہ تقریباً €2,120 ماہانہ صرف دسمبر 2026 میں، مقررہ 2027 رقم نہیں۔",
      "‏EU Blue Card (خارج الحصة): عقد 6 أشهر على الأقل وراتب إجمالي 1.5 ضعف المتوسط الوطني على الأقل. هذه صيغة، ليست مبلغاً ثابتاً — تقدير قريب نحو €2,120 شهرياً في ديسمبر 2026 فقط، ليس رقماً ثابتاً لعام 2027."),
      [BG_BLUE, BG_WORK],
      q("Blue Card salary 1.5x average (formula; ~€2,120 Dec 2026 estimate) — salary, not a fee", "Blue Card salary 1.5x average (formula; ~€2,120 Dec 2026 estimate) — salary hai, fees nahi", "Blue Card تنخواہ اوسط کا 1.5 گنا (فارمولا؛ ~€2,120 دسمبر 2026 تخمینہ) — تنخواہ ہے، فیس نہیں", "راتب Blue Card ‏1.5 ضعف المتوسط (صيغة؛ ~€2,120 تقدير ديسمبر 2026) — راتب، ليس رسماً")),
    step(4, q("Employer approval first, then visa and permit: after approval apply for the type D visa at the Bulgarian consulate for your residence, then the permit/card after entry, with passport and signed contract stating gross salary and duration. EU Blue Card fee exact (EU Immigration Portal): €55, express issuance €45 (10 working days) or €112 (3 working days) — pay only officially; Single Permit fee check the official Bulgarian page. Do not travel to Bulgaria to work before your visa/permit is granted. Nobody can guarantee a Bulgarian permit.",
      "Pehle employer approval, phir visa aur permit: approval ke baad apne rehne walay mulk ke Bulgarian consulate mein type D visa apply karein, phir entry ke baad permit/card, passport aur gross salary/duration likha signed contract ke saath. EU Blue Card fees exact (EU Immigration Portal): €55, express issuance €45 (10 working days) ya €112 (3 working days) — payment sirf officially karein; Single Permit fees official Bulgarian page par check karein. Visa/permit milne se pehle Bulgaria kaam ke liye safar na karein. Bulgarian permit ki guarantee koi nahi de sakta.",
      "پہلے آجر منظوری، پھر ویزا اور پرمٹ۔ EU Blue Card فیس درست: €55، تیز اجراء €45 یا €112۔ پرمٹ ملنے سے پہلے بلغاریہ کام کے لیے سفر نہ کریں۔",
      "موافقة صاحب العمل أولاً ثم التأشيرة والتصريح. رسم EU Blue Card الدقيق: €55، الإصدار المعجّل €45 أو €112. لا تسافر إلى بلغاريا للعمل قبل منح التأشيرة/التصريح."),
      [BG_WORK, BG_BLUE],
      q("Blue Card fee exactly €55 (express €45/€112) — salary/quota place is not a fee", "Blue Card fees exactly €55 (express €45/€112) — salary/quota place fees nahi hai", "Blue Card فیس درست €55 (تیز €45/€112) — تنخواہ/کوٹہ جگہ فیس نہیں", "رسم Blue Card الدقيق €55 (معجّل €45/€112) — الراتب/مكان الحصة ليس رسماً")),
  ];
}

function estoniaWorkSteps(): ScopedStep[] {
  return [
    step(1, q("Check if you qualify first: this Estonia route is shown for every trade, but your trade alone does not make you eligible — a real Estonian employer, the salary floor and the quota/cap decide. The minimum wage (€946/month in late 2026, €997/month from 1 January 2027) is separate from the permit salary rule and alone does not meet the permit floor — do not mix them. The salary is pay to you, never an applying fee.",
      "Pehle check karein qualify karte hain ya nahi: yeh Estonia route har trade par dikhaya jata hai, lekin sirf trade se eligible nahi hotay — asal Estonian employer, salary floor aur quota/cap faisla karte hain. Minimum wage (€946/month late 2026 mein, €997/month 1 January 2027 se) permit salary rule se alag hai aur akelay permit floor poora nahi karti — mix na karein. Salary aap ko milne wali raqam hai, applying fees kabhi nahi.",
      "ایسٹونیا: کم از کم اجرت (€997 ماہانہ 1 جنوری 2027 سے) پرمٹ تنخواہ اصول سے الگ ہے اور اکیلے پرمٹ حد پوری نہیں کرتی۔ تنخواہ درخواست فیس نہیں۔",
      "إستونيا: الحد الأدنى للأجور (€997 شهرياً من 1 يناير 2027) منفصل عن قاعدة راتب التصريح ولا يستوفي وحده حد التصريح. الراتب ليس رسم تقديم."),
      [EE_WORK],
      undefined,
      q("Minimum wage €997/month from 1 Jan 2027 — separate from permit floor", "Minimum wage €997/month 1 Jan 2027 se — permit floor se alag", "کم از کم اجرت €997 ماہانہ 1 جنوری 2027 سے — پرمٹ حد سے الگ", "الحد الأدنى €997 شهرياً من 1 يناير 2027 — منفصل عن حد التصريح")),
    step(2, q("Ordinary residence permit for employment: salary at least the average gross wage — €2,092/month for applications accepted from 5 March 2026 to March 2027. The figure resets in March 2027, so confirm the current table officially before signing.",
      "Ordinary residence permit for employment: salary kam az kam average gross wage — €2,092/month un applications ke liye jo 5 March 2026 se March 2027 tak accept hon. Figure March 2027 mein reset hota hai, is liye sign karne se pehle current table officially confirm karein.",
      "عام رہائشی پرمٹ برائے ملازمت: تنخواہ کم از کم اوسط مجموعی اجرت — €2,092 ماہانہ 5 مارچ 2026 سے مارچ 2027 تک قبول درخواستوں کے لیے۔ رقم مارچ 2027 میں reset ہوگی۔",
      "تصريح الإقامة العادي للعمل: راتب لا يقل عن متوسط الأجر الإجمالي — €2,092 شهرياً للطلبات المقبولة من 5 مارس 2026 إلى مارس 2027. الرقم يُعاد ضبطه في مارس 2027."),
      [EE_WORK]),
    step(3, q("EU Blue Card (highly qualified, outside the quota): contract at least 6 months, salary at least 1.5x average = €3,138/month, or 1.24x = €2,594/month for listed occupations, same window to March 2027.",
      "EU Blue Card (highly qualified, quota se bahar): contract kam az kam 6 months, salary kam az kam 1.5x average = €3,138/month, ya listed occupations ke liye 1.24x = €2,594/month, wahi window March 2027 tak.",
      "EU Blue Card (کوٹے سے باہر): معاہدہ کم از کم 6 مہینے، تنخواہ کم از کم 1.5x اوسط = €3,138 ماہانہ، درج پیشوں کے لیے 1.24x = €2,594 ماہانہ، مارچ 2027 تک۔",
      "‏EU Blue Card (خارج الحصة): عقد 6 أشهر على الأقل، راتب 1.5 ضعف المتوسط على الأقل = €3,138 شهرياً، أو 1.24 ضعف = €2,594 شهرياً للمهن المدرجة، حتى مارس 2027."),
      [EE_BLUE, EE_WORK],
      q("Blue Card salary €3,138/month (listed €2,594) — salary, not a fee", "Blue Card salary €3,138/month (listed €2,594) — salary hai, fees nahi", "Blue Card تنخواہ €3,138 ماہانہ (درج €2,594) — تنخواہ ہے، فیس نہیں", "راتب Blue Card ‏€3,138 شهرياً (المدرجة €2,594) — راتب، ليس رسماً")),
    step(4, q("Labour-shortage route from 1 January 2027 — draft/proposed warning: listed industries only, salary at least 0.8x average = €1,674/month, cap 2,569. The cap and sector list are draft/proposed in this system, NOT settled — check the official final list and cap before signing or paying anyone. QUOTA/CAP SCAM WARNING: nobody can sell you a cap place. Then apply through the official Estonian route for your case with passport and contract stating gross salary and duration; state fee exact (official politsei.ee) €250 in Estonia or €280 at a foreign representation — pay only officially. Do not travel to Estonia to work before your permit is granted.",
      "Labour-shortage route 1 January 2027 se — draft/proposed warning: sirf listed industries, salary kam az kam 0.8x average = €1,674/month, cap 2,569. Cap aur sector list is system mein draft/proposed hain, settled NAHI — sign karne ya kisi ko pay karne se pehle official final list aur cap check karein. QUOTA/CAP SCAM WARNING: cap place koi bech nahi sakta. Phir apne case ke official Estonian route se passport aur gross salary/duration likha contract ke saath apply karein; state fees exact (official politsei.ee) €250 Estonia mein ya €280 foreign representation par — payment sirf officially karein. Permit milne se pehle Estonia kaam ke liye safar na karein.",
      "Labour-shortage راستہ 1 جنوری 2027 سے — مسودہ/مجوزہ انتباہ: صرف درج صنعتیں، تنخواہ کم از کم 0.8x اوسط = €1,674 ماہانہ، cap 2,569۔ cap اور شعبہ فہرست مسودہ/مجوزہ ہیں، طے شدہ نہیں — سرکاری حتمی فہرست چیک کریں۔ فیس درست €250 / €280۔ پرمٹ ملنے سے پہلے ایسٹونیا کام کے لیے سفر نہ کریں۔",
      "مسار نقص العمالة من 1 يناير 2027 — تحذير مسودة/مقترح: صناعات مدرجة فقط، راتب 0.8 ضعف المتوسط على الأقل = €1,674 شهرياً، سقف 2,569. السقف وقائمة القطاعات مسودة/مقترحة، ليست مستقرة — تحقق من القائمة الرسمية النهائية. الرسم الدقيق €250 / €280. لا تسافر إلى إستونيا للعمل قبل منح التصريح."),
      [EE_WORK, EE_FEES],
      q("Fee exactly €250 in Estonia / €280 abroad — salary/cap place is not a fee", "Fees exactly €250 Estonia mein / €280 bahir — salary/cap place fees nahi hai", "فیس درست €250 ایسٹونیا میں / €280 بیرون ملک — تنخواہ/cap جگہ فیس نہیں", "الرسم الدقيق €250 في إستونيا / €280 في الخارج — الراتب/مكان السقف ليس رسماً")),
  ];
}

function slovakiaWorkSteps(): ScopedStep[] {
  return [
    step(1, q("Check if you qualify first: this Slovakia Work route is shown for every trade, but your trade alone does not make you eligible — a real Slovak employer and the vacancy confirmation decide. This is Work only; Slovakia Study NSP is separate and unchanged. Minimum wage rises from €915/month to €972/month in 2027. The salary is pay to you, never an applying fee.",
      "Pehle check karein qualify karte hain ya nahi: yeh Slovakia Work route har trade par dikhaya jata hai, lekin sirf trade se eligible nahi hotay — asal Slovak employer aur vacancy confirmation faisla karte hain. Yeh sirf Work hai; Slovakia Study NSP alag hai aur unchanged hai. Minimum wage €915/month se €972/month 2027 mein ho jati hai. Salary aap ko milne wali raqam hai, applying fees kabhi nahi.",
      "سلوواکیہ Work: یہ صرف کام کا راستہ ہے؛ Slovakia Study NSP الگ ہے۔ کم از کم اجرت €915 ماہانہ سے €972 ماہانہ 2027 میں۔ تنخواہ درخواست فیس نہیں۔",
      "سلوفاكيا Work: هذا مسار عمل فقط؛ Slovakia Study NSP منفصل. الحد الأدنى للأجور من €915 شهرياً إلى €972 شهرياً في 2027. الراتب ليس رسم تقديم."),
      [SK_WORK],
      undefined,
      q("Minimum wage €972/month in 2027 · Study NSP separate", "Minimum wage €972/month 2027 mein · Study NSP alag", "کم از کم اجرت €972 ماہانہ 2027 میں · Study NSP الگ", "الحد الأدنى €972 شهرياً في 2027 · Study NSP منفصل")),
    step(2, q("Ordinary temporary residence for employment (single permit): the employer usually reports the vacancy and the Labour Office issues a confirmation of the possibility to fill it before you apply. From 1 January 2027 the government may set a yearly maximum on ordinary confirmations, but no maximum has been published — do not invent a quota. QUOTA/MAXIMUM SCAM WARNING: nobody can sell you a confirmation place.",
      "Ordinary temporary residence for employment (single permit): employer aam tor par vacancy report karta hai aur Labour Office apply se pehle confirmation of the possibility to fill it issue karta hai. 1 January 2027 se government ordinary confirmations par yearly maximum laga sakti hai, lekin koi maximum publish nahi hua — invented quota na banayein. QUOTA/MAXIMUM SCAM WARNING: confirmation place koi bech nahi sakta.",
      "عام عارضی رہائش برائے ملازمت (single permit): آجر عام طور پر vacancy رپورٹ کرتا ہے اور Labour Office تصدیق جاری کرتا ہے۔ 1 جنوری 2027 سے حکومت سالانہ زیادہ سے زیادہ حد لگا سکتی ہے، لیکن کوئی حد شائع نہیں ہوئی — invented کوٹہ نہ بنائیں۔",
      "الإقامة المؤقتة العادية للعمل (تصريح موحد): صاحب العمل يبلّغ عادة عن الشاغر ومكتب العمل يصدر تأكيد إمكانية شغله. من 1 يناير 2027 قد تضع الحكومة حداً سنوياً أقصى على التأكيدات العادية، لكن لم يُنشر أي حد — لا تخترع حصة."),
      [SK_WORK]),
    step(3, q("EU Blue Card (highly qualified, outside any ordinary-confirmation cap): contract at least 6 months, salary at least 1.2x the previous-year average wage, or 1.0x if your university degree was obtained within the last 3 years. For 2026 applications the base is €1,620/month, floor €1,944/month, recent-graduate floor €1,620/month. For 2027 applications the base is the 2026 average (first-three-quarters average until the full-year figure is published); interim €1,994.40/month and graduate €1,662/month are INTERIM only, not confirmed final without official confirmation. Card up to 5 years.",
      "EU Blue Card (highly qualified, ordinary-confirmation cap se bahar): contract kam az kam 6 months, salary kam az kam pichlay saal ki average wage ka 1.2 guna, ya 1.0x agar university degree pichlay 3 saal mein mili ho. 2026 applications ke liye base €1,620/month, floor €1,944/month, recent-graduate floor €1,620/month hai. 2027 applications ke liye base 2026 average hai (full-year publish honay tak first-three-quarters average); interim €1,994.40/month aur graduate €1,662/month sirf INTERIM hain, official confirmation ke baghair pakka final nahi. Card up to 5 saal.",
      "EU Blue Card (عام تصدیق cap سے باہر): معاہدہ کم از کم 6 مہینے، تنخواہ پچھلے سال کی اوسط کا کم از کم 1.2 گنا، یا 1.0x اگر ڈگری پچھلے 3 سال میں ملی ہو۔ 2026 درخواستوں: base €1,620، floor €1,944، graduate €1,620 ماہانہ۔ 2027 interim €1,994.40 / graduate €1,662 صرف interim ہیں، تصدیق شدہ حتمی نہیں۔ کارڈ 5 سال تک۔",
      "‏EU Blue Card (خارج أي سقف تأكيد عادي): عقد 6 أشهر على الأقل، راتب 1.2 ضعف متوسط العام الماضي على الأقل، أو 1.0 ضعف إذا حصلت على الشهادة خلال 3 سنوات. طلبات 2026: الأساس €1,620، الحد €1,944، الخريج €1,620 شهرياً. أرقام 2027 المؤقتة €1,994.40 / €1,662 مؤقتة فقط، ليست نهائية مؤكدة. البطاقة حتى 5 سنوات."),
      [SK_BLUE, SK_WORK],
      q("Blue Card salary 2026 floor €1,944 (graduate €1,620); 2027 interim €1,994.40 — salary, not a fee", "Blue Card salary 2026 floor €1,944 (graduate €1,620); 2027 interim €1,994.40 — salary hai, fees nahi", "Blue Card تنخواہ 2026 floor €1,944 (graduate €1,620)؛ 2027 interim €1,994.40 — تنخواہ ہے، فیس نہیں", "راتب Blue Card حد 2026 ‏€1,944 (الخريج €1,620)؛ مؤقت 2027 ‏€1,994.40 — راتب، ليس رسماً")),
    step(4, q("Employer and confirmation first, then the official application: apply at the Slovak embassy accredited to your residence (or Foreign Police if legally in Slovakia) within the confirmation validity, with passport, contract stating gross salary and duration, and qualification evidence for the Blue Card. Fee exact (official mic.iom.sk): EU Blue Card €250, plus residence-card issue/delivery €10 (30 days) or €39 (2 working days) — pay only officially. Do not travel to Slovakia to work before your permit is granted. Nobody can guarantee a Slovak permit.",
      "Pehle employer aur confirmation, phir official application: apne rehne walay mulk ke Slovak embassy mein (ya Slovakia mein legally hon to Foreign Police mein) confirmation validity ke andar apply karein, passport, gross salary/duration likha contract, aur Blue Card ke liye qualification saboot ke saath. Fees exact (official mic.iom.sk): EU Blue Card €250, plus residence-card issue/delivery €10 (30 days) ya €39 (2 working days) — payment sirf officially karein. Permit milne se pehle Slovakia kaam ke liye safar na karein. Slovak permit ki guarantee koi nahi de sakta.",
      "پہلے آجر اور تصدیق، پھر سرکاری درخواست۔ فیس درست (سرکاری mic.iom.sk): EU Blue Card €250، کارڈ اجراء €10 یا €39۔ پرمٹ ملنے سے پہلے سلوواکیہ کام کے لیے سفر نہ کریں۔",
      "صاحب العمل والتأكيد أولاً ثم التقديم الرسمي. الرسم الدقيق (mic.iom.sk الرسمي): EU Blue Card ‏€250، إصدار البطاقة €10 أو €39. لا تسافر إلى سلوفاكيا للعمل قبل منح التصريح."),
      [SK_WORK, SK_BLUE],
      q("Blue Card fee exactly €250 + card €10/€39 — salary/confirmation place is not a fee", "Blue Card fees exactly €250 + card €10/€39 — salary/confirmation place fees nahi hai", "Blue Card فیس درست €250 + کارڈ €10/€39 — تنخواہ/تصدیق جگہ فیس نہیں", "رسم Blue Card الدقيق €250 + بطاقة €10/€39 — الراتب/مكان التأكيد ليس رسماً")),
  ];
}

function cyprusWorkSteps(): ScopedStep[] {
  return [
    step(1, q("Check if you qualify first: this Cyprus route is shown for every trade, but your trade alone does not make you eligible — a real employer in the Republic of Cyprus decides. This covers the Republic of Cyprus only: the north of the island is not covered, and Cyprus is not in Schengen, so a Cyprus permit is not a Schengen visa. Minimum wage €979/month on hiring, rising to €1,088/month after 6 months with the same employer. The salary is pay to you, never an applying fee.",
      "Pehle check karein qualify karte hain ya nahi: yeh Cyprus route har trade par dikhaya jata hai, lekin sirf trade se eligible nahi hotay — asal employer Republic of Cyprus mein faisla karta hai. Yeh sirf Republic of Cyprus hai: island ka north cover nahi, aur Cyprus Schengen mein nahi hai, is liye Cyprus permit Schengen visa nahi hai. Minimum wage €979/month hiring par, 6 months baad usi employer ke saath €1,088/month. Salary aap ko milne wali raqam hai, applying fees kabhi nahi.",
      "قبرص: یہ صرف Republic of Cyprus ہے؛ جزیرے کا شمال شامل نہیں اور قبرص Schengen میں نہیں ہے۔ کم از کم اجرت €979 ماہانہ بھرتی پر، 6 مہینے بعد €1,088 ماہانہ۔ تنخواہ درخواست فیس نہیں۔",
      "قبرص: هذا يغطي جمهورية قبرص فقط؛ شمال الجزيرة غير مشمول وقبرص ليست في Schengen. الحد الأدنى للأجور €979 شهرياً عند التوظيف، و€1,088 شهرياً بعد 6 أشهر. الراتب ليس رسم تقديم."),
      [CY_GEN],
      undefined,
      q("Minimum wage €979/month hiring, €1,088 after 6 months · not Schengen", "Minimum wage €979/month hiring, €1,088 6 months baad · Schengen nahi", "کم از کم اجرت €979 ماہانہ، 6 مہینے بعد €1,088 · Schengen نہیں", "الحد الأدنى €979 شهرياً، بعد 6 أشهر €1,088 · ليست Schengen")),
    step(2, q("General employment permit (single permit GEN): the employer leads and must pass the Department of Labour labour-market test with a sealed contract. BFU highly-paid route: only for staff of a company registered with the Business Facilitation Unit — salary at least €2,500/month, contract at least 2 years, no labour-market test; the €2,000/month renewal grace for existing key personnel with the same employer ended on 31 December 2026.",
      "General employment permit (single permit GEN): employer lead karta hai aur Department of Labour labour-market test sealed contract ke saath pass karna hota hai. BFU highly-paid route: sirf Business Facilitation Unit mein registered company ke staff ke liye — salary kam az kam €2,500/month, contract kam az kam 2 saal, labour-market test nahi; maujooda key personnel ki usi employer ke saath €2,000/month renewal grace 31 December 2026 ko khatam ho gayi.",
      "عام ملازمت پرمٹ: آجر قیادت کرتا ہے اور labour-market test پاس کرنا ہوتا ہے۔ BFU highly-paid: تنخواہ کم از کم €2,500 ماہانہ، معاہدہ کم از کم 2 سال، labour test نہیں؛ €2,000 رعایت 31 دسمبر 2026 کو ختم۔",
      "تصريح العمل العام: صاحب العمل يقود ويجب اجتياز اختبار سوق العمل. مسار BFU عالي الأجر: راتب €2,500 شهرياً على الأقل، عقد سنتين على الأقل، بلا اختبار سوق عمل؛ انتهت مهلة €2,000 في 31 ديسمبر 2026."),
      [CY_GEN]),
    step(3, q("EU Blue Card (highly qualified): only ICT, pharmaceutical research and maritime excluding captains and ship crew — for every other sector the quota is zero. Gross salary at least €43,632/year under the current ministerial decree; the floor is decree-set, not fixed permanently, so recheck it before filing. Contract at least 6 months, submitted at the Migration Department headquarters in Nicosia, complete applications examined within 90 days. SECTOR SCAM WARNING: nobody can sell a Blue Card for another trade.",
      "EU Blue Card (highly qualified): sirf ICT, pharmaceutical research aur maritime captains/ship crew ke baghair — baqi har sector ka quota zero hai. Gross salary kam az kam €43,632/saal maujooda ministerial decree ke tehet; floor decree se hai, permanent fixed nahi, is liye file karne se pehle dobara check karein. Contract kam az kam 6 months, Migration Department headquarters Nicosia mein submit, mukammal applications 90 din mein examine. SECTOR SCAM WARNING: kisi doosri trade ke liye Blue Card koi bech nahi sakta.",
      "EU Blue Card: صرف ICT، pharmaceutical research اور maritime (captains/crew کے بغیر) — باقی شعبوں کا کوٹہ صفر ہے۔ مجموعی تنخواہ کم از کم €43,632 سالانہ فرمان کے تحت؛ حد مستقل مقرر نہیں۔ معاہدہ کم از کم 6 مہینے، فیصلہ 90 دن۔",
      "‏EU Blue Card: فقط ICT والبحث الصيدلاني والبحري دون القباطنة والطاقم — حصة القطاعات الأخرى صفر. راتب إجمالي €43,632 سنوياً على الأقل بمرسوم؛ الحد ليس ثابتاً دائماً. عقد 6 أشهر على الأقل، القرار خلال 90 يوماً."),
      [CY_BLUE, CY_GEN],
      q("Blue Card salary €43,632/year (decree-set) — salary, not a fee", "Blue Card salary €43,632/saal (decree se) — salary hai, fees nahi", "Blue Card تنخواہ €43,632 سالانہ (فرمان سے) — تنخواہ ہے، فیس نہیں", "راتب Blue Card ‏€43,632 سنوياً (بمرسوم) — راتب، ليس رسماً")),
    step(4, q("Employer first, then the official application in Nicosia with passport and contract stating gross salary and duration. General permit fees exact (official gov.cy): entry permit + temporary residence and work permit €120, issuance/renewal €130, first aliens-registry registration €70 — pay only officially; Blue Card/BFU fee check the official gov.cy page for your route. Do not travel to Cyprus to work before your entry permit/permit is granted. Nobody can guarantee a Cyprus permit.",
      "Pehle employer, phir Nicosia mein official application passport aur gross salary/duration likha contract ke saath. General permit fees exact (official gov.cy): entry permit + temporary residence and work permit €120, issuance/renewal €130, pehli aliens-registry registration €70 — payment sirf officially karein; Blue Card/BFU fees apne route ki official gov.cy page par check karein. Entry permit/permit milne se pehle Cyprus kaam ke liye safar na karein. Cyprus permit ki guarantee koi nahi de sakta.",
      "پہلے آجر، پھر سرکاری درخواست۔ عام پرمٹ فیس درست (سرکاری gov.cy): €120، اجراء/تجدید €130، پہلی رجسٹریشن €70۔ پرمٹ ملنے سے پہلے قبرص کام کے لیے سفر نہ کریں۔",
      "صاحب العمل أولاً ثم التقديم الرسمي. رسوم التصريح العام الدقيقة (gov.cy الرسمي): €120، الإصدار/التجديد €130، التسجيل الأول €70. لا تسافر إلى قبرص للعمل قبل منح التصريح."),
      [CY_GEN, CY_BLUE],
      q("General fee exactly €120/€130/€70 — salary/quota place is not a fee", "General fees exactly €120/€130/€70 — salary/quota place fees nahi hai", "عام فیس درست €120/€130/€70 — تنخواہ/کوٹہ جگہ فیس نہیں", "الرسم العام الدقيق €120/€130/€70 — الراتب/مكان الحصة ليس رسماً")),
  ];
}

function latviaWorkSteps(): ScopedStep[] {
  return [
    step(1, q("Check if you qualify first: this Latvia route is shown for every trade, but your trade alone does not make you eligible — a real Latvian employer and the salary rules decide. Minimum wage is €780/month, but that is not the permit salary floor and alone does not qualify you. The salary is pay to you, never an applying fee.",
      "Pehle check karein qualify karte hain ya nahi: yeh Latvia route har trade par dikhaya jata hai, lekin sirf trade se eligible nahi hotay — asal Latvian employer aur salary rules faisla karte hain. Minimum wage €780/month hai, lekin yeh permit salary floor nahi hai aur akelay qualify nahi karti. Salary aap ko milne wali raqam hai, applying fees kabhi nahi.",
      "لٹویا: کم از کم اجرت €780 ماہانہ ہے، لیکن یہ پرمٹ تنخواہ حد نہیں اور اکیلے اہل نہیں کرتی۔ تنخواہ درخواست فیس نہیں۔",
      "لاتفيا: الحد الأدنى للأجور €780 شهرياً، لكنه ليس حد راتب التصريح ولا يؤهل وحده. الراتب ليس رسم تقديم."),
      [LV_MIN, LV_WORK],
      undefined,
      q("Minimum wage €780/month — not the permit floor", "Minimum wage €780/month — permit floor nahi", "کم از کم اجرت €780 ماہانہ — پرمٹ حد نہیں", "الحد الأدنى €780 شهرياً — ليس حد التصريح")),
    step(2, q("Ordinary temporary residence permit for employment: up to 1 year at a time. The employer registers the vacancy with the State Employment Agency (NVA) for the vacancy test/opinion, then files the sponsorship request. Required pay is the sector average gross wage or the sectoral general-agreement minimum, and at least €1,815/month where the sector average is above the national average.",
      "Ordinary temporary residence permit for employment: ek waqt mein zyada se zyada 1 saal. Employer vacancy State Employment Agency (NVA) mein vacancy test/opinion ke liye register karta hai, phir sponsorship request file karta hai. Required pay sector average gross wage ya sectoral general-agreement minimum hai, aur jahan sector average national average se zyada ho wahan kam az kam €1,815/month.",
      "عام عارضی رہائشی پرمٹ: ایک وقت میں زیادہ سے زیادہ 1 سال۔ آجر NVA میں vacancy test کے لیے رجسٹر کرتا ہے۔ مطلوبہ تنخواہ شعبہ اوسط یا معاہدہ کم از کم، جہاں لاگو کم از کم €1,815 ماہانہ۔",
      "تصريح الإقامة المؤقت العادي للعمل: حتى سنة واحدة في كل مرة. صاحب العمل يسجّل الشاغر لدى NVA لاختبار الشاغر. الأجر المطلوب متوسط القطاع أو حد الاتفاق، ولا يقل عن €1,815 شهرياً حيث ينطبق."),
      [LV_WORK, LV_PAY]),
    step(3, q("EU Blue Card (highly qualified): 2 years, salary at least €2,723/month (1.5x the previous-year average) or €2,178/month (1.2x) for a Cabinet-listed shortage speciality. Figures apply from 1 April 2026 and reset every 1 April — do not use an invented 2027 figure. No NVA opinion is needed for the Blue Card.",
      "EU Blue Card (highly qualified): 2 saal, salary kam az kam €2,723/month (pichlay saal ki average ka 1.5 guna) ya Cabinet-listed shortage speciality ke liye €2,178/month (1.2 guna). Figures 1 April 2026 se laagu hain aur har 1 April reset hoti hain — invented 2027 figure use na karein. Blue Card ke liye NVA opinion nahi chahiye.",
      "EU Blue Card: 2 سال، تنخواہ کم از کم €2,723 ماہانہ (1.5x)، shortage کے لیے €2,178 ماہانہ (1.2x)، 1 اپریل 2026 سے ہر 1 اپریل reset۔ NVA رائے درکار نہیں۔",
      "‏EU Blue Card: سنتان، راتب €2,723 شهرياً على الأقل (1.5 ضعف)، أو €2,178 شهرياً (1.2 ضعف) لتخصص النقص. الأرقام من 1 أبريل 2026 وتُعاد كل 1 أبريل. لا حاجة لرأي NVA."),
      [LV_PAY, LV_WORK],
      q("Blue Card salary €2,723/month (shortage €2,178) — salary, not a fee", "Blue Card salary €2,723/month (shortage €2,178) — salary hai, fees nahi", "Blue Card تنخواہ €2,723 ماہانہ (shortage €2,178) — تنخواہ ہے، فیس نہیں", "راتب Blue Card ‏€2,723 شهرياً (النقص €2,178) — راتب، ليس رسماً")),
    step(4, q("Employer sponsorship first, then the official application with passport and contract stating gross salary and duration. Confirm officially which Latvian diplomatic/consular mission covers your country of residence before paying or travelling — do not assume you can file where you live. State fees exact (official pmlp.gov.lv): ordinary review €160 (30 days), €280 (10 working days) or €560 (5 working days); Blue Card review €160 (10 working days) or €280 (5 working days) — pay only officially. Do not travel to Latvia to work before your permit is granted.",
      "Pehle employer sponsorship, phir official application passport aur gross salary/duration likha contract ke saath. Pay ya safar se pehle officially confirm karein ke aap ki residence ke liye konsi Latvian diplomatic/consular mission competent hai — yeh na samjhein ke jahan rehte hain wahin file kar sakte hain. State fees exact (official pmlp.gov.lv): ordinary review €160 (30 din), €280 (10 working days) ya €560 (5 working days); Blue Card review €160 (10 working days) ya €280 (5 working days) — payment sirf officially karein. Permit milne se pehle Latvia kaam ke liye safar na karein.",
      "پہلے آجر sponsorship، پھر سرکاری درخواست۔ ادائیگی یا سفر سے پہلے سرکاری تصدیق کریں کہ آپ کی رہائش کے لیے کون سا Latvian مشن competent ہے۔ فیس درست: عام €160/€280/€560؛ Blue Card €160/€280۔ پرمٹ ملنے سے پہلے لٹویا کام کے لیے سفر نہ کریں۔",
      "كفالة صاحب العمل أولاً ثم التقديم الرسمي. أكّد رسمياً أي بعثة لاتفية تختص ببلد إقامتك قبل الدفع أو السفر. الرسوم الدقيقة: العادي €160/€280/€560؛ Blue Card ‏€160/€280. لا تسافر إلى لاتفيا للعمل قبل منح التصريح."),
      [LV_WORK, LV_PAY],
      q("Fees exactly €160/€280/€560, Blue Card €160/€280 — salary is not a fee", "Fees exactly €160/€280/€560, Blue Card €160/€280 — salary fees nahi hai", "فیس درست €160/€280/€560، Blue Card €160/€280 — تنخواہ فیس نہیں", "الرسوم الدقيقة €160/€280/€560، Blue Card ‏€160/€280 — الراتب ليس رسماً")),
  ];
}

function sloveniaWorkSteps(): ScopedStep[] {
  return [
    step(1, q("Check if you qualify first: this Slovenia route is shown for every trade, but your trade alone does not make you eligible — a Slovenian employer must hire you first for a named job, with a contract. No contract means no permit; a permit offer without a contract is a scam. Minimum wage €1,481.88/month in 2026, with no invented 2027 figure. The salary is pay to you, never an applying fee.",
      "Pehle check karein qualify karte hain ya nahi: yeh Slovenia route har trade par dikhaya jata hai, lekin sirf trade se eligible nahi hotay — Slovenian employer ko named job par contract ke saath pehle hire karna hoga. Contract nahi to permit nahi; baghair contract permit offer scam hai. Minimum wage €1,481.88/month 2026 mein, invented 2027 figure nahi. Salary aap ko milne wali raqam hai, applying fees kabhi nahi.",
      "سلووینیا: آجر کو نامزد ملازمت پر معاہدے کے ساتھ پہلے بھرتی کرنا ہوگا — معاہدہ نہیں تو پرمٹ نہیں۔ کم از کم اجرت €1,481.88 ماہانہ 2026 میں، invented 2027 رقم نہیں۔ تنخواہ درخواست فیس نہیں۔",
      "سلوفينيا: يجب أن يوظّفك صاحب عمل سلوفيني أولاً لوظيفة محددة بعقد — بلا عقد لا تصريح. الحد الأدنى €1,481.88 شهرياً في 2026، بلا رقم مخترع لعام 2027. الراتب ليس رسم تقديم."),
      [SI_WORK],
      undefined,
      q("Minimum wage €1,481.88/month in 2026", "Minimum wage €1,481.88/month 2026 mein", "کم از کم اجرت €1,481.88 ماہانہ 2026 میں", "الحد الأدنى €1,481.88 شهرياً في 2026")),
    step(2, q("Single permit for residence and work: the first permit runs for the contract length, at most 2 years; renewal up to 3 years. The administrative unit obtains Employment Service of Slovenia (ESS) consent — consent is mandatory and the labour-market test normally applies. The shortage-occupation exemption decree ran to 31 December 2026; until renewal is officially confirmed, do not treat it as current for 2027.",
      "Single permit for residence and work: pehla permit contract length tak, zyada se zyada 2 saal; renewal up to 3 saal. Administrative unit Employment Service of Slovenia (ESS) consent leti hai — consent lazmi hai aur labour-market test aam taur laagu hota hai. Shortage-occupation exemption decree 31 December 2026 tak thi; renewal officially confirm honay tak isay 2027 ke liye current na samjhein.",
      "Single permit: پہلا پرمٹ معاہدے کی مدت تک، زیادہ سے زیادہ 2 سال؛ تجدید 3 سال تک۔ ESS رضامندی لازمی، labour test عام طور پر۔ shortage رعایت فرمان 31 دسمبر 2026 تک تھا — تجدید تصدیق تک 2027 موجودہ نہ سمجھیں۔",
      "التصريح الموحد: الأول لمدة العقد حتى سنتين؛ التجديد حتى 3 سنوات. موافقة ESS إلزامية واختبار سوق العمل عادة. مرسوم إعفاء النقص حتى 31 ديسمبر 2026 — لا تعتبره سارياً في 2027 قبل تأكيد التجديد."),
      [SI_WORK]),
    step(3, q("EU Blue Card (highly qualified): contract at least 6 months and salary at least the average gross salary itself — about €2,536/month on the dated 2025 average, so confirm the current published average officially before signing; that dated figure is not a fixed current amount. The ESS consent/labour-market check still applies to the Blue Card.",
      "EU Blue Card (highly qualified): contract kam az kam 6 months aur salary kam az kam average gross salary itself — qareeb €2,536/month dated 2025 average par, is liye sign karne se pehle current published average officially confirm karein; yeh dated figure fixed current raqam nahi hai. ESS consent/labour-market check Blue Card par bhi laagu hota hai.",
      "EU Blue Card: معاہدہ کم از کم 6 مہینے، تنخواہ کم از کم اوسط مجموعی تنخواہ خود — تقریباً €2,536 ماہانہ dated 2025 اوسط پر۔ ESS جانچ Blue Card پر بھی لاگو۔",
      "‏EU Blue Card: عقد 6 أشهر على الأقل وراتب لا يقل عن متوسط الراتب الإجمالي نفسه — نحو €2,536 شهرياً بمتوسط 2025 المؤرخ. فحص ESS ينطبق أيضاً على Blue Card."),
      [SI_BLUE, SI_WORK],
      q("Blue Card salary about €2,536/month (dated average) — salary, not a fee", "Blue Card salary qareeb €2,536/month (dated average) — salary hai, fees nahi", "Blue Card تنخواہ تقریباً €2,536 ماہانہ (dated اوسط) — تنخواہ ہے، فیس نہیں", "راتب Blue Card نحو €2,536 شهرياً (متوسط مؤرخ) — راتب، ليس رسماً")),
    step(4, q("Employer and named job first, then the official application at the Slovenian embassy/consulate for your residence or by the employer in Slovenia, with passport and signed contract stating gross salary and duration. Fees exact: €70 at an administrative unit in Slovenia, €102 at an embassy abroad, plus residence card €15.47 — pay only officially. Do not travel to Slovenia to work before your permit is granted. Nobody can guarantee a Slovenian permit.",
      "Pehle employer aur named job, phir official application apni residence ke Slovenian embassy/consulate mein ya employer ke zariye Slovenia mein, passport aur gross salary/duration likha signed contract ke saath. Fees exact: €70 Slovenia mein administrative unit par, €102 bahir embassy par, plus residence card €15.47 — payment sirf officially karein. Permit milne se pehle Slovenia kaam ke liye safar na karein. Slovenian permit ki guarantee koi nahi de sakta.",
      "پہلے آجر اور نامزد ملازمت، پھر سرکاری درخواست۔ فیس درست: €70 سلووینیا میں، €102 سفارت خانے میں، کارڈ €15.47۔ پرمٹ ملنے سے پہلے سلووینیا کام کے لیے سفر نہ کریں۔",
      "صاحب العمل والوظيفة المحددة أولاً ثم التقديم الرسمي. الرسوم الدقيقة: €70 في سلوفينيا، €102 في السفارة، البطاقة €15.47. لا تسافر إلى سلوفينيا للعمل قبل منح التصريح."),
      [SI_WORK, SI_BLUE],
      q("Fees exactly €70 / embassy €102 / card €15.47 — salary is not a fee", "Fees exactly €70 / embassy €102 / card €15.47 — salary fees nahi hai", "فیس درست €70 / سفارت خانہ €102 / کارڈ €15.47 — تنخواہ فیس نہیں", "الرسوم الدقيقة €70 / السفارة €102 / البطاقة €15.47 — الراتب ليس رسماً")),
  ];
}

function finlandStudySteps(): ScopedStep[] {
  return [
    step(1, q("Admission first: get accepted by a Finnish educational institution for studies leading to a degree or vocational qualification (or exchange studies), and confirm your exact programme, tuition and deadline on that institution's official page. There is no single central Finland deadline — each institution sets its own.",
      "Pehle admission: Finnish educational institution se degree ya vocational qualification walay studies (ya exchange studies) ke liye acceptance lein, aur exact programme, tuition aur deadline us institution ki official page par confirm karein. Finland ki koi ek central deadline nahi — har institution apni deadline rakhti hai.",
      "پہلے داخلہ: فن لینڈ کے تعلیمی ادارے سے ڈگری یا پیشہ ورانہ اہلیت والی تعلیم کے لیے قبولیت لیں۔ فن لینڈ کی کوئی ایک مرکزی آخری تاریخ نہیں — ہر ادارہ اپنی تاریخ رکھتا ہے۔",
      "القبول أولاً: احصل على قبول من مؤسسة تعليمية فنلندية لدراسة تؤدي إلى شهادة أو مؤهل مهني. لا يوجد موعد مركزي واحد في فنلندا — كل مؤسسة تحدد موعدها."),
      [FI_STUDIES]),
    step(2, q("After admission, apply yourself for the residence permit for studies in Enter Finland and pay the Migri processing fee there: €670 online from 1 Jan 2027, up from €600. Applications already pending before 1 Jan 2027 stay on the old €600 online fee. Migri does not start processing before the fee is paid; tuition and living-cost proof are separate from this fee.",
      "Admission ke baad residence permit for studies Enter Finland mein khud apply karein aur Migri processing fees wahin dein: €670 online 1 Jan 2027 se, pehle €600 thi. Jo applications 1 Jan 2027 se pehle pending hain woh purani €600 online fees par rahengi. Fees diye baghair Migri processing shuru nahi karta; tuition aur living-cost proof is fees se alag hain.",
      "داخلے کے بعد Enter Finland میں خود اپلائی کریں اور Migri فیس وہیں دیں: €670 آن لائن 1 جنوری 2027 سے، پہلے €600 تھی۔ 1 جنوری 2027 سے پہلے زیر التوا درخواستیں پرانی €600 فیس پر رہیں گی۔",
      "بعد القبول قدّم بنفسك لتصريح إقامة الدراسة في Enter Finland وادفع رسم Migri هناك: €670 عبر الإنترنت من 1 يناير 2027 بدل €600. الطلبات المعلّقة قبل 1 يناير 2027 تبقى على رسم €600 القديم."),
      [FI_STUDIES],
      q("Study-permit fee €670 online from 1 Jan 2027 (was €600)", "Study-permit fees €670 online 1 Jan 2027 se (pehle €600 thi)", "اسٹڈی پرمٹ فیس €670 آن لائن 1 جنوری 2027 سے (پہلے €600)", "رسم تصريح الدراسة €670 عبر الإنترنت من 1 يناير 2027 (كان €600)")),
    step(3, q("Prepare exactly the attachments and funds/insurance proof on the official Migri studies page in this step, visit a Finnish mission abroad to prove your identity as instructed, and wait for the decision before travelling to study. Nobody can guarantee admission or a permit.",
      "Is step ki official Migri studies page walay attachments aur funds/insurance proof tayyar karein, hidayat ke mutabiq bahir Finnish mission mein identity sabit karein, aur study ke liye safar se pehle faislay ka intezar karein. Admission ya permit ki guarantee koi nahi de sakta.",
      "سرکاری Migri studies صفحے والے دستاویزات اور فنڈز/انشورنس ثبوت تیار کریں، فن لینڈ کے مشن میں شناخت ثابت کریں، اور سفر سے پہلے فیصلے کا انتظار کریں۔",
      "جهّز المرفقات وإثبات الأموال/التأمين في صفحة Migri الرسمية للدراسة، وزُر بعثة فنلندية لإثبات هويتك، وانتظر القرار قبل السفر للدراسة."),
      [FI_STUDIES]),
  ];
}

/* ------------- Other verified destinations (own route only) ------ */
function verifiedSteps(door: string, dest: string, origin: string): ScopedStep[] | null {
  if (dest === "China") return chinaSteps(door);
  if (dest === "Denmark" && door === "work") return denmarkWorkSteps(origin);
  if (dest === "Germany" && door === "work") return germanyWorkSteps();
  if (dest === "Netherlands" && door === "work") return netherlandsWorkSteps();
  if (dest === "United Kingdom" && door === "work") return unitedKingdomWorkSteps();
  if (dest === "Belgium" && door === "work") return belgiumWorkSteps();
  if (dest === "Austria" && door === "work") return austriaWorkSteps();
  if (dest === "Poland" && door === "work") return polandWorkSteps(origin);
  if (dest === "Luxembourg" && door === "work") return luxembourgWorkSteps();
  if (dest === "Ireland" && door === "work") return irelandWorkSteps();
  if (dest === "Finland" && door === "work") return finlandWorkSteps();
  if (dest === "Sweden" && door === "work") return swedenWorkSteps();
  if (dest === "France" && door === "work") return franceWorkSteps();
  if (dest === "Spain" && door === "work") return spainWorkSteps();
  if (dest === "Italy" && door === "work") return italyWorkSteps();
  if (dest === "Portugal" && door === "work") return portugalWorkSteps();
  if (dest === "Czechia" && door === "work") return czechiaWorkSteps();
  if (dest === "Greece" && door === "work") return greeceWorkSteps();
  if (dest === "Malta" && door === "work") return maltaWorkSteps();
  if (dest === "Hungary" && door === "work") return hungaryWorkSteps(origin);
  if (dest === "Romania" && door === "work") return romaniaWorkSteps();
  if (dest === "Croatia" && door === "work") return croatiaWorkSteps();
  if (dest === "Lithuania" && door === "work") return lithuaniaWorkSteps();
  if (dest === "Bulgaria" && door === "work") return bulgariaWorkSteps();
  if (dest === "Estonia" && door === "work") return estoniaWorkSteps();
  if (dest === "Slovakia" && door === "work") return slovakiaWorkSteps();
  if (dest === "Cyprus" && door === "work") return cyprusWorkSteps();
  if (dest === "Latvia" && door === "work") return latviaWorkSteps();
  if (dest === "Slovenia" && door === "work") return sloveniaWorkSteps();
  if (dest === "Finland" && door === "study") return finlandStudySteps();
  /* Study/Work routes for other destinations live on the option
     cards (verified catalogue); the process steps stay neutral
     naming only the destination — never a visitor route shown as
     a study/work route. */
  if (door === "study" || door === "work") return null;
  if (door === "hajj") {
    if (dest !== "Saudi Arabia") return null;
    const pakistanOrigin = /pakistan/i.test(origin);
    return [
      step(1, pakistanOrigin
        ? q("Hajj government route (Pakistan): register only on the official Pak Hajj app/portal and pay only through the official 1LINK PSID. Anyone selling a 'guaranteed seat' outside the official system is a scam.",
            "Hajj government route (Pakistan): sirf official Pak Hajj app/portal par register karein aur payment sirf official 1LINK PSID se karein. Official system se bahir 'guaranteed seat' bechne wala scam hai.",
            "حج سرکاری راستہ (پاکستان): صرف سرکاری Pak Hajj ایپ/پورٹل پر رجسٹر کریں اور ادائیگی صرف 1LINK PSID سے کریں۔",
            "مسار الحج الحكومي (باكستان): سجّل في بوابة الحج الرسمية فقط وادفع عبر القناة الرسمية فقط.")
        : q("Hajj/Umrah route: check your exact route on the official Nusuk / KSA Visa pages for your passport and country of residence before paying anyone. Permits in Nusuk are free.",
            "Hajj/Umrah route: kisi ko pay karne se pehle apne passport aur rehne walay mulk ke liye exact route official Nusuk / KSA Visa pages par check karein. Nusuk permits free hain.",
            "حج/عمرہ راستہ: کسی کو ادائیگی سے پہلے اپنے پاسپورٹ اور رہائشی ملک کے لیے درست راستہ سرکاری نسک صفحات پر چیک کریں۔",
            "مسار الحج/العمرة: تحقق من مسارك الدقيق في صفحات نسك الرسمية لجوازك وبلد إقامتك قبل الدفع."),
        pakistanOrigin ? [PAK_HAJJ, NUSUK] : [NUSUK]),
      step(2, q("Umrah: use the official Nusuk route, or an officially attested operator with hotel/transport reference confirmed before the visa. Confirm the exact route officially for your passport and residence.",
        "Umrah: official Nusuk route use karein, ya officially attested operator hotel/transport reference ke saath visa se pehle confirm kar ke. Apne passport aur residence ke liye exact route officially confirm karein.",
        "عمرہ: سرکاری نسک راستہ استعمال کریں، یا تصدیق شدہ آپریٹر؛ درست راستہ سرکاری تصدیق کریں۔",
        "العمرة: استخدم طريق نسك الرسمي أو مشغّلاً معتمداً؛ أكّد الطريق رسمياً لجوازك وإقامتك."), [NUSUK]),
      step(3, q("Hotels: check the exact hotel name, walking minutes to the Haram gate, room sharing and total price in writing before paying any operator. Never share password/OTP/bank card; we never book or take payment.",
        "Hotels: kisi operator ko pay karne se pehle exact hotel naam, Haram gate tak walking minutes, room sharing aur total price likha hua lein. Password/OTP/bank card kabhi na dein; hum booking/payment kabhi nahi karte.",
        "ہوٹل: کسی آپریٹر کو ادائیگی سے پہلے درست نام، حرم تک پیدل منٹ، کمرہ شیئرنگ اور کل قیمت تحریری لیں۔",
        "الفنادق: تحقق من الاسم الدقيق ودقائق المشي للحرم ومشاركة الغرفة والسعر الكلي كتابة قبل الدفع.")),
    ];
  }
  if (dest === "United Kingdom") {
    if (door === "family") return [
      step(1, q("Decide: short family visit to the United Kingdom (Standard Visitor, usually up to 6 months) or living with family in the United Kingdom (Family visa). The wrong route is a refusal risk.",
        "Faisla karein: United Kingdom mein short family visit (Standard Visitor, aam tor par 6 mahinay tak) ya United Kingdom mein family ke saath rehna (Family visa). Ghalat route refusal ka risk hai.",
        "فیصلہ کریں: برطانیہ میں مختصر خاندانی ملاقات یا خاندان کے ساتھ رہنا۔",
        "قرر: زيارة عائلة قصيرة إلى بريطانيا أم العيش مع العائلة في بريطانيا."), [UK_FAMILY, UK_VISITOR]),
      step(2, q("Family visa partner route: both partners 18+, English knowledge, and minimum income usually £29,000/year combined (exceptions exist). A sponsor on a work/student visa usually means a dependant route instead.",
        "Family visa partner route: dono partner 18+, English, aur minimum income aam tor par £29,000/saal combined (exceptions hain). Sponsor work/student visa par ho to aam tor par dependant route hota hai.",
        "خاندانی ویزا پارٹنر راستہ: دونوں 18+، انگریزی، اور کم از کم آمدنی عام طور پر £29,000 سالانہ۔",
        "مسار شريك تأشيرة العائلة: كلاهما 18+، معرفة إنجليزية، ودخل أدنى عادة £29,000 سنوياً.")),
      step(3, q("Relationship proof: marriage certificate (attested + translated if needed), birth certificates, photos/chat/call history, sponsor passport/status, sponsor income and housing proof.",
        "Rishta saboot: marriage certificate (attested + translation agar chahiye), birth certificates, photos/chat/call history, sponsor passport/status, sponsor income aur rehaish proof.",
        "رشتہ ثبوت: شادی سرٹیفکیٹ، پیدائش سرٹیفکیٹس، تصاویر/چیٹ، اسپانسر آمدنی و رہائش ثبوت۔",
        "إثبات العلاقة: عقد زواج مصدّق، شهادات ميلاد، صور/محادثات، دخل الكفيل وإثبات السكن.")),
      step(4, q("Apply yourself on GOV.UK. Outside the United Kingdom, the family visa fee is £2,064 for partner/parent/child and per dependant, plus healthcare surcharge where it applies — verify on GOV.UK before paying.",
        "GOV.UK par khud apply karein. United Kingdom se bahir family visa fees £2,064 partner/parent/child aur har dependant ke liye hai, plus healthcare surcharge jahan lage — pay karne se pehle GOV.UK par verify karein.",
        "GOV.UK پر خود اپلائی کریں۔ برطانیہ سے باہر خاندانی ویزا فیس £2,064 ہے، علاوہ ہیلتھ کیئر سرچارج۔",
        "قدّم بنفسك في GOV.UK. خارج بريطانيا رسم تأشيرة العائلة £2,064، إضافة إلى رسم الرعاية الصحية حيث ينطبق."),
        [UK_FAMILY], q("Fee: £2,064 + healthcare surcharge where it applies (verify on GOV.UK)", "Fees: £2,064 + healthcare surcharge jahan lage (GOV.UK par verify karein)", "فیس: £2,064 + ہیلتھ کیئر سرچارج", "الرسوم: £2,064 + رسم الرعاية الصحية")),
      step(5, q("Give biometrics at the official visa application centre in your country of residence, keep receipts, and track only on GOV.UK. Nobody can guarantee a visa.",
        "Apne rehne walay mulk ke official visa application centre mein biometrics dein, receipts mehfooz rakhein, aur status sirf GOV.UK par check karein. Visa ki guarantee koi nahi de sakta.",
        "رہائشی ملک کے سرکاری ویزا مرکز میں بائیو میٹرکس دیں اور اسٹیٹس صرف GOV.UK پر چیک کریں۔",
        "أعطِ البصمات في مركز طلب التأشيرة الرسمي في بلد إقامتك وتتبّع في GOV.UK فقط.")),
    ];
    if (door === "transit") return [
      step(1, q("United Kingdom transit: Direct Airside Transit (changing flights without UK border control) or Visitor in Transit (through border control, leaving within 48 hours). Longer or frequent transit may need a Standard Visitor visa. Whether you need one depends on your nationality — check GOV.UK.",
        "United Kingdom transit: Direct Airside Transit (UK border control ke baghair flight change) ya Visitor in Transit (border control se guzar kar 48 ghantay ke andar nikalna). Lambay ya baar baar transit ke liye Standard Visitor visa chahiye ho sakta hai. Aap ko chahiye ya nahi, nationality par hai — GOV.UK check karein.",
        "برطانیہ ٹرانزٹ: ڈائریکٹ ایئر سائیڈ یا وزٹر ان ٹرانزٹ (48 گھنٹے کے اندر نکلنا)۔",
        "عبور بريطانيا: عبور جوي مباشر أو زائر عبور (مغادرة خلال 48 ساعة)."), [UK_TRANSIT]),
      step(2, q("Documents: passport, confirmed onward ticket within 48 hours for Visitor in Transit, destination visa where required, full itinerary. Collecting baggage landside generally needs Visitor in Transit or a visitor visa.",
        "Documents: passport, Visitor in Transit ke liye 48 ghantay ke andar confirmed onward ticket, jahan lazmi ho destination visa, poora itinerary. Baggage landside lena ho to aam tor par Visitor in Transit ya visitor visa chahiye.",
        "دستاویزات: پاسپورٹ، تصدیق شدہ اگلا ٹکٹ، منزل کا ویزا، مکمل سفرنامہ۔",
        "المستندات: جواز، تذكرة متابعة مؤكدة، تأشيرة الوجهة، خط سير كامل."), [UK_TRANSIT],
        q("Visitor in Transit fee: £74.50 (verify on GOV.UK)", "Visitor in Transit fees: £74.50 (GOV.UK par verify karein)", "وزٹر ان ٹرانزٹ فیس: £74.50", "رسم زائر العبور: £74.50"),
        q("Decision usually within 3 weeks; stay under 48 hours", "Faisla aam tor par 3 hafton mein; stay 48 ghantay se kam", "فیصلہ عام طور پر 3 ہفتوں میں؛ قیام 48 گھنٹے سے کم", "القرار عادة خلال 3 أسابيع؛ الإقامة أقل من 48 ساعة")),
      step(3, q("Apply yourself on GOV.UK before travel. The airline can refuse boarding without the right United Kingdom transit visa.",
        "Safar se pehle GOV.UK par khud apply karein. Sahi United Kingdom transit visa na ho to airline boarding rok sakti hai.",
        "سفر سے پہلے GOV.UK پر خود اپلائی کریں۔",
        "قدّم بنفسك في GOV.UK قبل السفر."), [UK_TRANSIT]),
    ];
    return [
      step(1, q(`United Kingdom ${door === "business" ? "business visit" : door === "medical" ? "private medical treatment" : "visit"} is normally the Standard Visitor route, usually up to 6 months. It never allows work in the United Kingdom.`,
        `United Kingdom ${door === "business" ? "business visit" : door === "medical" ? "private medical treatment" : "visit"} aam tor par Standard Visitor route hai, aam tor par 6 mahinay tak. United Kingdom mein kaam kabhi allowed nahi.`,
        `برطانیہ وزٹ عام طور پر اسٹینڈرڈ وزٹر راستہ ہے، عام طور پر 6 مہینے تک۔`,
        `زيارة بريطانيا عادة مسار الزائر القياسي، عادة حتى 6 أشهر.`), [UK_VISITOR]),
      step(2, q(door === "business" ? "Permitted business activities when not paid by a United Kingdom organisation: meetings, conferences, interviews, negotiating/signing deals, trade fairs to promote (not sell). Get the host invitation letter with purpose, dates and host details."
        : door === "medical" ? "Prove your condition, treatment arrangements and ability to pay, with a doctor/consultant letter and hospital confirmation."
        : "Prepare your travel plan, where you will stay, funds proof and return plan.",
        door === "business" ? "Allowed business activities jab United Kingdom organisation pay na kare: meetings, conferences, interviews, deal negotiate/sign, trade fair mein promote (bechna nahi). Host invitation letter maqsad, dates aur host details ke saath lein."
        : door === "medical" ? "Apni bimari, ilaaj arrangements aur pay karne ki salahiyat doctor/consultant letter aur hospital confirmation ke saath sabit karein."
        : "Apna travel plan, kahan thehrenge, funds proof aur wapsi plan tayyar karein.",
        "دستاویزات اور مقصد کا ثبوت تیار کریں۔", "جهّز إثبات الغرض والمستندات.")),
      step(3, q("Apply yourself on GOV.UK and pay only there. Standard Visitor fee is £135 for up to 6 months — verify on GOV.UK before paying. Apply at most 3 months before travel; decisions usually take about 3 weeks.",
        "GOV.UK par khud apply karein aur payment sirf wahin karein. Standard Visitor fees £135 hai 6 mahinay tak — pay karne se pehle GOV.UK par verify karein. Safar se zyada se zyada 3 mahinay pehle apply karein; faisla aam tor par 3 haftay lagta hai.",
        "GOV.UK پر خود اپلائی کریں۔ اسٹینڈرڈ وزٹر فیس £135 ہے۔",
        "قدّم بنفسك في GOV.UK. رسم الزائر القياسي £135."), [UK_VISITOR],
        q("Fee: £135 up to 6 months (verify on GOV.UK)", "Fees: £135, 6 mahinay tak (GOV.UK par verify karein)", "فیس: £135، 6 مہینے تک", "الرسوم: £135 حتى 6 أشهر"),
        q("Apply max 3 months before; decision usually 3 weeks", "Safar se max 3 mahinay pehle apply; faisla aam tor par 3 haftay", "سفر سے زیادہ سے زیادہ 3 مہینے پہلے؛ فیصلہ عام طور پر 3 ہفتے", "قدّم قبل 3 أشهر كحد أقصى؛ القرار عادة 3 أسابيع")),
      step(4, q("Give biometrics at the official centre in your country of residence, keep receipts, track only on GOV.UK. Nobody can guarantee a visa.",
        "Rehne walay mulk ke official centre mein biometrics dein, receipts mehfooz rakhein, status sirf GOV.UK par. Visa ki guarantee koi nahi de sakta.",
        "رہائشی ملک کے سرکاری مرکز میں بائیو میٹرکس دیں۔", "أعطِ البصمات في المركز الرسمي في بلد إقامتك.")),
    ];
  }
  if (dest === "United States") {
    if (door === "family") return [
      step(1, q("Living permanently in the United States needs an immigrant visa. Your sponsor must be a qualifying relative who is a United States citizen or lawful permanent resident; which relatives qualify depends on the sponsor's status — check the official family immigration page below.",
        "United States mein hamesha rehna ho to immigrant visa chahiye. Sponsor qualifying rishtedar hona chahiye jo United States citizen ya lawful permanent resident ho; konsay rishtedar qualify karte hain sponsor status par hai — neeche official family immigration page check karein.",
        "امریکا میں مستقل رہنا ہو تو امیگرنٹ ویزا چاہیے۔ اسپانسر اہل رشتہ دار ہونا چاہیے۔",
        "العيش دائماً في أمريكا يحتاج تأشيرة هجرة. الكفيل قريب مؤهل مواطن أمريكي أو مقيم دائم."), [US_FAMILY]),
      step(2, q("The sponsor usually starts with Form I-130 petition to USCIS. After approval the case moves to the National Visa Center: fees, Affidavit of Support, documents, then a consular interview.",
        "Sponsor aam tor par Form I-130 petition USCIS ko bhej kar shuru karta hai. Approval ke baad case National Visa Center jata hai: fees, Affidavit of Support, documents, phir consular interview.",
        "اسپانسر عام طور پر فارم I-130 درخواست سے شروع کرتا ہے۔",
        "يبدأ الكفيل عادة بعريضة نموذج I-130. بعد الموافقة ينتقل الملف إلى المركز الوطني للتأشيرات.")),
      step(3, q("Relationship proof: marriage/birth certificates with attestation/translation where asked, sponsor status proof, and honest evidence of a real relationship. Pay only official fees on the official sites; never pay an agent for a guaranteed immigrant visa.",
        "Rishta saboot: marriage/birth certificates attestation/translation ke saath jahan manga jaye, sponsor status proof, aur asli rishtay ka sachha saboot. Sirf official sites par official fees dein; guaranteed immigrant visa ke liye agent ko paisay kabhi na dein.",
        "رشتہ ثبوت: شادی/پیدائش سرٹیفکیٹس، اسپانسر حیثیت ثبوت۔",
        "إثبات العلاقة: شهادات زواج/ميلاد وإثبات وضع الكفيل."), [US_FAMILY]),
      step(4, q("Family Preference categories can have long waits by category and country. Check the official Visa Bulletin and track only officially. Nobody can guarantee a visa.",
        "Family Preference categories mein category aur mulk ke hisab se lamba intezar ho sakta hai. Official Visa Bulletin check karein aur status sirf officially dekhein. Visa ki guarantee koi nahi de sakta.",
        "خاندانی ترجیح زمروں میں لمبا انتظار ہو سکتا ہے۔ سرکاری ویزا بلیٹن چیک کریں۔",
        "قد تطول الانتظارات حسب الفئة والبلد. تحقق من نشرة التأشيرات الرسمية.")),
    ];
    const cat = door === "business" ? "B-1 business visitor" : door === "transit" ? "C transit" : door === "medical" ? "B-2 visitor for medical treatment" : "B-2 visitor";
    return [
      step(1, q(`United States route for this purpose is the ${cat} category. A visitor/transit visa never allows employment in the United States.`,
        `Is maqsad ke liye United States route ${cat} category hai. Visitor/transit visa par United States mein nokri kabhi allowed nahi.`,
        `اس مقصد کے لیے امریکا راستہ ${cat} زمرہ ہے۔`,
        `مسار أمريكا لهذا الغرض فئة ${cat}.`), [US_CATS]),
      step(2, q("Prepare purpose proof: invitation/meeting details for business, hospital letter and funds for medical, onward ticket and destination visa for transit, travel plan and return ties for a visit.",
        "Maqsad ka proof tayyar karein: business ke liye invitation/meeting details, medical ke liye hospital letter aur funds, transit ke liye onward ticket aur destination visa, visit ke liye travel plan aur wapsi ties.",
        "مقصد کا ثبوت تیار کریں۔", "جهّز إثبات الغرض.")),
      step(3, q("Fill Form DS-160 yourself, pay only the official fee through the official channel for your country (B1/B2 fee stated in this system: US$185 — verify your exact category fee officially), then attend the embassy/consulate interview where required.",
        "Form DS-160 khud bharein, sirf official fee apne mulk ke official channel se dein (B1/B2 fees is system mein US$185 hai — apni exact category fees officially verify karein), phir jahan lazmi ho embassy/consulate interview dein.",
        "فارم DS-160 خود بھریں اور صرف سرکاری فیس دیں۔",
        "املأ نموذج DS-160 بنفسك وادفع الرسوم الرسمية فقط."), [US_CATS],
        q("B1/B2 fee: US$185 (verify officially)", "B1/B2 fees: US$185 (officially verify karein)", "B1/B2 فیس: US$185", "رسم B1/B2: US$185")),
      step(4, q("Interview honestly: purpose, days, money and return plan. Track only officially. Nobody can guarantee a visa.",
        "Interview mein sach batayein: maqsad, din, paisa aur wapsi plan. Status sirf officially. Visa ki guarantee koi nahi de sakta.",
        "انٹرویو میں سچ بتائیں۔", "في المقابلة كن صادقاً.")),
    ];
  }
  if (dest === "Canada") {
    if (door === "family") return [
      step(1, q("Canada family class covers spouse/common-law/conjugal partner, dependent child, parent, grandparent and specified other relatives. The sponsor is generally a Canadian citizen/permanent resident aged 18+ who signs a support undertaking.",
        "Canada family class mein spouse/common-law/conjugal partner, dependent child, walidain, dada/dadi/nana/nani aur kuch makhsoos rishtedar aate hain. Sponsor aam tor par Canadian citizen/permanent resident 18+ hota hai jo support undertaking sign karta hai.",
        "کینیڈا فیملی کلاس میں شریک حیات، منحصر بچہ، والدین اور دادا دادی شامل ہیں۔",
        "فئة عائلة كندا تشمل الزوج والطفل المعال والوالدين والأجداد."), [CA_FAMILY]),
      step(2, q("Parents/grandparents long stay: Canada Super Visa is multiple-entry up to 10 years with stays up to 5 years per entry; it needs host income/support declaration, private medical insurance and a medical exam. Parents/Grandparents permanent-residence intake is limited and periodic — never assume it is open.",
        "Walidain ki lambi stay: Canada Super Visa multiple-entry 10 saal tak hai, har entry par stay 5 saal tak; host income/support declaration, private medical insurance aur medical exam chahiye. Parents/Grandparents permanent-residence intake limited aur periodic hai — open samajh kar kabhi na chalein.",
        "والدین کی لمبی قیام: کینیڈا سپر ویزا ملٹی پل انٹری 10 سال تک ہے۔",
        "إقامة الوالدين الطويلة: سوبر فيزا كندا متعددة الدخول حتى 10 سنوات."), [CA_FAMILY]),
      step(3, q("Relationship proof: marriage/birth certificates with attestation/translation where asked, sponsor status proof, sponsor income and housing proof.",
        "Rishta saboot: marriage/birth certificates attestation/translation ke saath jahan manga jaye, sponsor status proof, sponsor income aur rehaish proof.",
        "رشتہ ثبوت: شادی/پیدائش سرٹیفکیٹس، اسپانسر حیثیت و آمدنی ثبوت۔",
        "إثبات العلاقة: شهادات زواج/ميلاد وإثبات وضع ودخل الكفيل.")),
      step(4, q("Apply yourself through the official IRCC channel and pay only there. Sponsorship, processing, biometrics and insurance costs are on canada.ca — verify before paying. Visitor visa alone is CAD 100 + biometrics CAD 85 where they apply.",
        "Official IRCC channel se khud apply karein aur payment sirf wahin karein. Sponsorship, processing, biometrics aur insurance kharchay canada.ca par hain — pay karne se pehle verify karein. Visitor visa akela CAD 100 + biometrics CAD 85 hai jahan lage.",
        "سرکاری IRCC چینل سے خود اپلائی کریں۔ اخراجات canada.ca پر ہیں۔",
        "قدّم بنفسك عبر قناة IRCC الرسمية وادفع هناك فقط."), [CA_FAMILY]),
      step(5, q("Give biometrics at the official centre, keep receipts, track only on canada.ca. Nobody can guarantee a visa.",
        "Official centre mein biometrics dein, receipts mehfooz rakhein, status sirf canada.ca par. Visa ki guarantee koi nahi de sakta.",
        "سرکاری مرکز میں بائیو میٹرکس دیں۔", "أعطِ البصمات في المركز الرسمي.")),
    ];
    if (door === "transit") return [
      step(1, q("Canada transit visa is a fee-exempt temporary resident visa for visa-required nationals not eligible for an eTA who transit through Canada in less than 48 hours. Prove transit between international flights, a valid destination visa where required, and that the purpose is solely transit.",
        "Canada transit visa fee-exempt temporary resident visa hai un nationals ke liye jin ko visa chahiye, eTA eligible nahi, aur Canada se 48 ghantay se kam mein guzarte hain. International flights ke darmiyan transit, jahan lazmi ho destination visa, aur sirf transit maqsad sabit karein.",
        "کینیڈا ٹرانزٹ ویزا فیس معاف ہے، 48 گھنٹے سے کم گزرنے کے لیے۔",
        "تأشيرة عبور كندا معفاة من الرسوم للعبور أقل من 48 ساعة."), [CA_TRANSIT],
        q("Canada transit: fee-exempt (verify on canada.ca)", "Canada transit: fee-exempt (canada.ca par verify karein)", "کینیڈا ٹرانزٹ: فیس معاف", "عبور كندا: معفى من الرسوم")),
      step(2, q("Apply yourself through the official IRCC channel before travel and confirm processing time on canada.ca. The airline can refuse boarding without the right Canada transit document.",
        "Safar se pehle official IRCC channel se khud apply karein aur processing time canada.ca par confirm karein. Sahi Canada transit document na ho to airline boarding rok sakti hai.",
        "سفر سے پہلے سرکاری IRCC چینل سے خود اپلائی کریں۔",
        "قدّم بنفسك عبر قناة IRCC الرسمية قبل السفر."), [CA_TRANSIT]),
    ];
    return [
      step(1, q(`Canada ${door === "business" ? "business visit" : door === "medical" ? "medical visit" : "family visit"} normally uses the visitor visa route with purpose proof (invitation, hospital letter, funds, return plan). A visitor visa does not allow work in Canada.`,
        `Canada ${door === "business" ? "business visit" : door === "medical" ? "medical visit" : "family visit"} aam tor par visitor visa route se hota hai maqsad proof ke saath (invitation, hospital letter, funds, wapsi plan). Visitor visa par Canada mein kaam allowed nahi.`,
        `کینیڈا وزٹ عام طور پر وزٹر ویزا راستے سے ہوتا ہے۔`,
        `زيارة كندا عادة عبر مسار تأشيرة الزائر.`)),
      step(2, q("Apply yourself through the official IRCC portal. Visitor visa processing is CAD 100 per person and biometrics CAD 85 per person where they apply — verify on canada.ca before paying.",
        "Official IRCC portal se khud apply karein. Visitor visa processing CAD 100 per person aur biometrics CAD 85 per person hai jahan lage — pay karne se pehle canada.ca par verify karein.",
        "سرکاری IRCC پورٹل سے خود اپلائی کریں۔ وزٹر ویزا CAD 100 اور بائیو میٹرکس CAD 85 ہے۔",
        "قدّم بنفسك عبر بوابة IRCC الرسمية. تأشيرة الزائر CAD 100 والبصمات CAD 85."),
        [], q("Visitor CAD 100 + biometrics CAD 85 (verify on canada.ca)", "Visitor CAD 100 + biometrics CAD 85 (canada.ca par verify karein)", "وزٹر CAD 100 + بائیو میٹرکس CAD 85", "زائر CAD 100 + بصمات CAD 85")),
      step(3, q("Give biometrics at the official centre, keep receipts, track only on canada.ca. Nobody can guarantee a visa.",
        "Official centre mein biometrics dein, receipts mehfooz rakhein, status sirf canada.ca par. Visa ki guarantee koi nahi de sakta.",
        "سرکاری مرکز میں بائیو میٹرکس دیں۔", "أعطِ البصمات في المركز الرسمي.")),
    ];
  }
  if (SCHENGEN_DESTS.has(dest)) {
    if (door === "family") {
      if (dest === "Germany") return [
        step(1, q("Living together long-term in Germany is family reunification, not a short-stay Schengen (Type C) visit. A spouse/registered partner or minor child joins a person with a German residence permit, settlement permit or EU Blue Card; the joining spouse must be at least 18, with health insurance and resources for the family. Language rules depend on the sponsor's status — confirm officially.",
          "Germany mein long-term saath rehna family reunification hai, short-stay Schengen (Type C) visit nahi. Spouse/registered partner ya minor child us banday ke paas jata hai jis ke paas German residence permit, settlement permit ya EU Blue Card ho; joining spouse kam az kam 18 ho, health insurance aur family ke resources hon. Language rules sponsor status par hain — officially confirm karein.",
          "جرمنی میں طویل مدتی ساتھ رہنا خاندانی ملاپ ہے، مختصر شینگن وزٹ نہیں۔",
          "العيش معاً طويلاً في ألمانيا لمّ شمل عائلة، لا زيارة شنغن قصيرة.")),
        step(2, q("Apply for the family-reunification entry visa online via the Federal Foreign Office Consular Services Portal or at the German embassy for your residence. Visa fee €75; residence permit fees in Germany may add up to €100 — verify with your German embassy before paying.",
          "Family-reunification entry visa Federal Foreign Office Consular Services Portal par online ya apne rehne walay mulk ki German embassy se apply karein. Visa fees €75 hai; Germany mein residence permit fees €100 tak aur lag sakti hai — pay karne se pehle German embassy se verify karein.",
          "خاندانی ملاپ انٹری ویزا آن لائن یا جرمن سفارت خانے سے اپلائی کریں۔ فیس €75 ہے۔",
          "قدّم لتأشيرة دخول لمّ الشمل عبر البوابة القنصلية أو سفارة ألمانيا. الرسم €75."),
          [], q("Family-reunification visa fee €75 (verify with German embassy)", "Family-reunification visa fees €75 (German embassy se verify karein)", "خاندانی ملاپ ویزا فیس €75", "رسم تأشيرة لمّ الشمل €75")),
        step(3, q("After arrival in Germany, register your address and apply for the residence permit at the local foreigners authority before the entry visa expires. Parents/parents-in-law may join only in limited cases — confirm with the German embassy/foreigners authority.",
          "Germany pohanchne ke baad address register karein aur entry visa khatam honay se pehle local foreigners authority mein residence permit apply karein. Walidain/sasural walidain sirf limited cases mein join kar sakte hain — German embassy/foreigners authority se confirm karein.",
          "جرمنی پہنچنے کے بعد پتہ رجسٹر کریں اور رہائشی پرمٹ اپلائی کریں۔",
          "بعد الوصول إلى ألمانيا سجّل عنوانك وقدّم لتصريح الإقامة.")),
      ];
      return [
        step(1, q(`Living together long-term in ${dest} is family reunification / a family residence permit — not a short-stay Schengen (Type C) visitor visa, which covers visits up to 90 days only. A sponsor legally resident in ${dest} with a residence permit of at least one year and reasonable prospects of staying permanently may be joined by spouse and minor children; dependent parents or a partner may join only where ${dest} rules allow.`,
          `${dest} mein long-term saath rehna family reunification / family residence permit hai — short-stay Schengen (Type C) visitor visa nahi, jo sirf 90 din tak visit ke liye hai. ${dest} mein legally resident sponsor jis ke paas kam az kam ek saal ka residence permit ho, us ke paas spouse aur minor children aa sakte hain; dependent walidain ya partner sirf jahan ${dest} rules allow karein.`,
          `${dest} میں طویل مدتی ساتھ رہنا خاندانی ملاپ / رہائشی پرمٹ ہے، مختصر شینگن وزٹ نہیں۔`,
          `العيش معاً طويلاً في ${dest} لمّ شمل/تصريح إقامة عائلة، لا تأشيرة شنغن قصيرة.`)),
        step(2, q(`Conditions in ${dest} may include adequate accommodation, health insurance, sufficient regular stable income, and integration/language measures. Family members granted reunification get residence permits of at least one year, renewable, and may need an entry visa first depending on nationality.`,
          `${dest} mein shartein adequate accommodation, health insurance, kaafi regular stable income, aur integration/language measures ho sakti hain. Reunification milne par family members ko kam az kam ek saal ka residence permit milta hai, renewable, aur nationality ke hisab se pehle entry visa chahiye ho sakta hai.`,
          `${dest} میں شرائط مناسب رہائش، صحت انشورنس، مستحکم آمدنی اور زبان اقدامات ہو سکتی ہیں۔`,
          `قد تشمل شروط ${dest} سكناً مناسباً وتأميناً صحياً ودخلاً مستقراً كافياً.`)),
        step(3, q(`Fee and processing time are set by ${dest} national rules — check them on the official ${dest} immigration/embassy page before paying, apply well in advance through the official ${dest} channel, and never pay an agent for a guaranteed family visa.`,
          `Fees aur processing time ${dest} ke national rules se hain — pay karne se pehle official ${dest} immigration/embassy page par check karein, official ${dest} channel se waqt par apply karein, aur guaranteed family visa ke liye agent ko paisay kabhi na dein.`,
          `فیس اور وقت ${dest} کے قومی قواعد سے ہیں — سرکاری صفحے پر چیک کریں۔`,
          `الرسوم والوقت وفق قواعد ${dest} الوطنية — تحقق في الصفحة الرسمية.`)),
      ];
    }
    if (door === "transit") return [
      step(1, q(`${dest} airport transit: a Type A airport transit visa allows transit through the international airport area without entering Schengen. Whether your nationality needs one, and whether an exemption applies to you, must be confirmed for ${dest} on the official page below and with your airline.`,
        `${dest} airport transit: Type A airport transit visa Schengen mein enter kiye baghair international airport area se guzarne deta hai. Aap ki nationality ko chahiye ya nahi, aur exemption lagti hai ya nahi, ${dest} ke liye neeche official page aur airline se confirm karein.`,
        `${dest} ایئرپورٹ ٹرانزٹ: Type A ویزا شینگن میں داخل ہوئے بغیر گزرنے دیتا ہے۔`,
        `عبور مطار ${dest}: تأشيرة عبور مطار Type A تسمح بالمرور دون دخول شنغن.`), [SCHENGEN_ATV]),
      step(2, q(`Leaving the transit area, collecting baggage landside, or travelling through Schengen territory generally needs a Type C short-stay visa instead. Documents: passport, onward ticket, destination visa where required, full itinerary.`,
        `Transit area se bahir jana, baggage landside lena, ya Schengen territory se safar karna ho to aam tor par Type C short-stay visa chahiye. Documents: passport, onward ticket, jahan lazmi ho destination visa, poora itinerary.`,
        `ٹرانزٹ ایریا سے باہر جانا ہو تو عام طور پر Type C ویزا چاہیے۔`,
        `مغادرة منطقة العبور تحتاج عادة تأشيرة Type C.`), [SCHENGEN_ATV, SCHENGEN]),
      step(3, q(`Apply yourself through the official ${dest} consulate/visa centre for your country of residence before travel. The airline can refuse boarding without the right transit visa.`,
        `Safar se pehle apne rehne walay mulk ke official ${dest} consulate/visa centre se khud apply karein. Sahi transit visa na ho to airline boarding rok sakti hai.`,
        `سفر سے پہلے سرکاری ${dest} قونصل خانے سے خود اپلائی کریں۔`,
        `قدّم بنفسك عبر قنصلية ${dest} الرسمية قبل السفر.`)),
    ];
    return [
      step(1, q(`${dest} short-stay Schengen (Type C) allows up to 90 days in any 180-day period for tourism, business, visiting family and medical treatment. Apply at the ${dest} consulate responsible for your residence (main destination rule). Travel medical insurance must cover at least €30,000 throughout Schengen.`,
        `${dest} short-stay Schengen (Type C) kisi bhi 180 din mein 90 din tak tourism, business, family visit aur medical treatment ke liye hai. Apne rehne walay mulk ke zimmedar ${dest} consulate mein apply karein. Travel medical insurance poori Schengen mein kam az kam €30,000 cover kare.`,
        `${dest} مختصر شینگن (Type C) 180 دن میں 90 دن تک ہے۔ سفری طبی انشورنس کم از کم €30,000 ہو۔`,
        `شنغن ${dest} قصيرة الإقامة (Type C) حتى 90 يوماً في 180 يوماً. تأمين طبي لا يقل عن €30,000.`), [SCHENGEN]),
      step(2, q(door === "business" ? `Business documents for ${dest}: official invitation from the inviting company on company paper, signed/stamped, with purpose, dates and host details, plus your company papers and funds proof.`
        : door === "medical" ? `Medical documents for ${dest}: referring doctor/institution certificate plus receiving medical institution confirmation that it can perform the treatment, accepts you as patient, and the estimated cost.`
        : `Documents for ${dest}: passport, travel plan, hotel or host invitation with address, funds proof, return plan and insurance.`,
        door === "business" ? `${dest} business documents: inviting company ka official invitation company paper par, signed/stamped, maqsad, dates aur host details ke saath, plus apni company papers aur funds proof.`
        : door === "medical" ? `${dest} medical documents: referring doctor/institution certificate plus receiving medical institution ki confirmation ke wo ilaaj kar sakta hai, aap ko patient accept karta hai, aur estimated cost.`
        : `${dest} documents: passport, travel plan, hotel ya host invitation address ke saath, funds proof, wapsi plan aur insurance.`,
        `${dest} دستاویزات تیار کریں۔`, `جهّز مستندات ${dest}.`)),
      step(3, q(`Apply yourself through the official ${dest} consulate/visa centre. Schengen short-stay fee is normally €90 for adults and €45 for children aged 6–12 — verify the exact ${dest} fee before paying. Decisions normally take about 15 calendar days after a complete application; apply between 6 months and 15 days before travel.`,
        `Official ${dest} consulate/visa centre se khud apply karein. Schengen short-stay fees aam tor par baron ke liye €90 aur 6–12 saal bachon ke liye €45 hai — pay karne se pehle exact ${dest} fees verify karein. Faisla mukammal application ke baad aam tor par 15 calendar din lagta hai; safar se 6 mahinay se 15 din pehle apply karein.`,
        `سرکاری ${dest} قونصل خانے سے خود اپلائی کریں۔ شینگن فیس عام طور پر €90 ہے۔`,
        `قدّم بنفسك عبر قنصلية ${dest} الرسمية. رسم شنغن عادة €90.`), [SCHENGEN],
        q("Schengen fee normally €90 adults / €45 children 6–12 (verify)", "Schengen fees aam tor par €90 baray / €45 bachay 6–12 (verify karein)", "شینگن فیس عام طور پر €90 / €45", "رسم شنغن عادة €90 / €45"),
        q("Decision normally about 15 days; apply 6 months–15 days before", "Faisla aam tor par 15 din; safar se 6 mahinay–15 din pehle apply", "فیصلہ عام طور پر 15 دن", "القرار عادة 15 يوماً")),
      step(4, q(`Give biometrics at the official centre, keep receipts, track only officially. Nobody can guarantee a visa.`,
        `Official centre mein biometrics dein, receipts mehfooz rakhein, status sirf officially. Visa ki guarantee koi nahi de sakta.`,
        `سرکاری مرکز میں بائیو میٹرکس دیں۔`, `أعطِ البصمات في المركز الرسمي.`)),
    ];
  }
  if (dest === "India" && door === "medical") return [
    step(1, q("India Medical visa is for travelling to India for medical treatment; Medical Attendant visa is for accompanying a patient, maximum two attendants per patient.",
      "India Medical visa India mein ilaaj ke liye hai; Medical Attendant visa mareez ke saath janay ke liye hai, har mareez ke zyada se zyada do attendant.",
      "بھارت میڈیکل ویزا علاج کے لیے ہے؛ اٹینڈنٹ ویزا مریض کے ساتھ جانے کے لیے، زیادہ سے زیادہ دو۔",
      "تأشيرة الهند الطبية للعلاج في الهند؛ وتأشيرة المرافق بحد أقصى مرافقان."), [INDIA_MED]),
    step(2, q("Prepare the hospital acceptance/appointment letter with treatment estimate, medical records, doctor referral, and funds proof for treatment + stay + return. Apply through your own Indian mission/official portal and confirm eligibility for your nationality/residence — do not assume e-Medical eligibility.",
      "Hospital acceptance/appointment letter ilaaj estimate ke saath, medical records, doctor referral, aur ilaaj + stay + wapsi funds proof tayyar karein. Apni Indian mission/official portal se apply karein aur apni nationality/residence ke liye eligibility confirm karein — e-Medical eligibility andaza na lagayein.",
      "اسپتال قبولیت خط، طبی ریکارڈز اور فنڈز ثبوت تیار کریں۔",
      "جهّز خطاب قبول المستشفى والسجلات الطبية وإثبات الأموال."), [INDIA_MED]),
    step(3, q("Register in India within 14 days of arrival if your visa validity exceeds 180 days. Fee depends on nationality and visa type — verify with your Indian mission before paying.",
      "Agar visa validity 180 din se zyada ho to India pohanchne ke 14 din ke andar register karein. Fees nationality aur visa type par hai — pay karne se pehle apni Indian mission se verify karein.",
      "اگر ویزا مدت 180 دن سے زیادہ ہو تو بھارت پہنچنے کے 14 دن کے اندر رجسٹر کریں۔",
      "سجّل في الهند خلال 14 يوماً إن تجاوزت صلاحية التأشيرة 180 يوماً.")),
  ];
  if (dest === "United Arab Emirates" && door === "business") return [
    step(1, q("United Arab Emirates has a visit visa to explore investment/business opportunities: single-entry 60, 90 or 120 days, no United Arab Emirates sponsor/host required for that route, for financially solvent/qualified investors and entrepreneurs or people working in the same line of business at home. Proof of investment/solvency and a refundable guarantee may be required. It does not allow taking a job.",
      "United Arab Emirates mein investment/business explore karne ka visit visa hai: single-entry 60, 90 ya 120 din, is route ke liye United Arab Emirates sponsor/host lazmi nahi, financially solvent/qualified investors aur entrepreneurs ke liye. Investment/solvency proof aur refundable guarantee lag sakti hai. Is par nokri allowed nahi.",
      "متحدہ عرب امارات میں سرمایہ کاری/کاروبار دیکھنے کا وزٹ ویزا ہے: 60، 90 یا 120 دن۔",
      "لدى الإمارات تأشيرة زيارة لاستكشاف الاستثمار/الأعمال: 60 أو 90 أو 120 يوماً."), [UAE_LINK]),
    step(2, q("Apply only through the official United Arab Emirates channel for your emirate/route and verify fees and any refundable guarantee on u.ae before paying — do not rely on agent-quoted totals.",
      "Sirf apne emirate/route ke official United Arab Emirates channel se apply karein aur fees/refundable guarantee pay karne se pehle u.ae par verify karein — agent ke bataye total par bharosa na karein.",
      "صرف سرکاری متحدہ عرب امارات چینل سے اپلائی کریں اور فیس u.ae پر تصدیق کریں۔",
      "قدّم عبر قناة الإمارات الرسمية فقط وتحقق من الرسوم في u.ae."), [UAE_LINK]),
  ];
  return null;
}

/** The exact steps the Guide renders for a destination + origin.
 *  Exported so the matrix test scans the same output the user sees. */
export function scopedProcessSteps(door: string, dest: string, origin = ""): ScopedStep[] {
  const hasDest = !!dest && dest !== "any";
  if (!hasDest) return neutralSteps(door, "");
  return verifiedSteps(door, dest, origin) ?? neutralSteps(door, dest);
}

/* ------------------------------------------------------------------
   Text scrubber for any remaining free-text help lines: a sentence
   may stay only when every country it mentions is the selected
   destination, the user's own origin, or (for Schengen destinations)
   Schengen/EU. Country names come from the full country list plus
   common aliases, currencies and official domains.
   ------------------------------------------------------------------ */
const ALIASES: [RegExp, string][] = [
  [/\bUK\b/, "United Kingdom"],
  [/United Kingdom|British|Britain|gov\.uk|£/i, "United Kingdom"],
  [/\bUSA?\b/, "United States"],
  [/United States|American|travel\.state\.gov|US\$|\bI-130\b|\bB-[12]\b/i, "United States"],
  [/Canada|Canadian|canada\.ca|\bCAD\b|Super Visa/i, "Canada"],
  [/Schengen|home-affairs\.ec\.europa\.eu/i, "Schengen"],
  [/\bEU\b/, "European Union"],
  [/European Union|EEA|€/i, "European Union"],
  [/Saudi|nusuk\.sa|Nusuk|ksavisa/i, "Saudi Arabia"],
  [/Pakistan|Pak Hajj|mora\.gov\.pk|1LINK|PSID|MoRA|CNIC|BEOE|NAVTTC|Protector|\bOEP\b|\bHEC\b|IBCC|MDCAT/i, "Pakistan"],
  [/China|Chinese|consular\.mfa\.gov\.cn|china-embassy|\bQ[12]\b|\bS[12]\b/i, "China"],
  [/\bUAE\b|United Arab Emirates|u\.ae/i, "United Arab Emirates"],
  [/Turkiye|Türkiye|Turkish/i, "Turkey (Türkiye)"],
  [/Holland|Dutch/i, "Netherlands"],
  [/Korea/i, "South Korea"],
];
const DEMONYMS: [string, string][] = [
  ["Indian", "India"], ["Pakistani", "Pakistan"], ["Bangladeshi", "Bangladesh"],
  ["Nepali", "Nepal"], ["Afghan", "Afghanistan"], ["Iranian", "Iran"], ["Iraqi", "Iraq"],
  ["Syrian", "Syria"], ["Yemeni", "Yemen"], ["Omani", "Oman"], ["Qatari", "Qatar"],
  ["Kuwaiti", "Kuwait"], ["Bahraini", "Bahrain"], ["Jordanian", "Jordan"], ["Lebanese", "Lebanon"],
  ["Israeli", "Israel"], ["Palestinian", "Palestine"], ["Egyptian", "Egypt"], ["Moroccan", "Morocco"],
  ["Algerian", "Algeria"], ["Tunisian", "Tunisia"], ["Libyan", "Libya"], ["Sudanese", "Sudan"],
  ["Ethiopian", "Ethiopia"], ["Kenyan", "Kenya"], ["Ghanaian", "Ghana"], ["Nigerian", "Nigeria"],
  ["Cameroonian", "Cameroon"], ["Senegalese", "Senegal"], ["German", "Germany"], ["French", "France"],
  ["Spanish", "Spain"], ["Italian", "Italy"], ["Portuguese", "Portugal"], ["Polish", "Poland"],
  ["Swedish", "Sweden"], ["Norwegian", "Norway"], ["Danish", "Denmark"], ["Finnish", "Finland"],
  ["Irish", "Ireland"], ["Greek", "Greece"], ["Czech", "Czechia"], ["Hungarian", "Hungary"],
  ["Romanian", "Romania"], ["Bulgarian", "Bulgaria"], ["Croatian", "Croatia"], ["Serbian", "Serbia"],
  ["Albanian", "Albania"], ["Macedonian", "North Macedonia"], ["Slovenian", "Slovenia"],
  ["Slovak", "Slovakia"], ["Lithuanian", "Lithuania"], ["Latvian", "Latvia"], ["Estonian", "Estonia"],
  ["Icelandic", "Iceland"], ["Swiss", "Switzerland"], ["Austrian", "Austria"], ["Belgian", "Belgium"],
  ["Maltese", "Malta"], ["Cypriot", "Cyprus"], ["Russian", "Russia"], ["Ukrainian", "Ukraine"],
  ["Georgian", "Georgia"], ["Armenian", "Armenia"], ["Azerbaijani", "Azerbaijan"], ["Kazakh", "Kazakhstan"],
  ["Uzbek", "Uzbekistan"], ["Mongolian", "Mongolia"], ["Japanese", "Japan"], ["Thai", "Thailand"],
  ["Vietnamese", "Vietnam"], ["Cambodian", "Cambodia"], ["Malaysian", "Malaysia"], ["Indonesian", "Indonesia"],
  ["Singaporean", "Singapore"], ["Filipino", "Philippines"], ["Philippine", "Philippines"],
  ["Australian", "Australia"], ["Mexican", "Mexico"], ["Brazilian", "Brazil"], ["Chilean", "Chile"],
  ["Peruvian", "Peru"], ["Colombian", "Colombia"], ["Venezuelan", "Venezuela"], ["Cuban", "Cuba"],
  ["Jamaican", "Jamaica"], ["Haitian", "Haiti"], ["Fijian", "Fiji"], ["Samoan", "Samoa"],
  ["Tongan", "Tonga"], ["Taiwanese", "Taiwan"],
];
const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const COUNTRY_RES: [RegExp, string][] = [
  ...ALIASES,
  ...DEMONYMS.map(([d, c]) => [new RegExp(`\\b${d}\\b`, "i"), c] as [RegExp, string]),
  ...[...COUNTRIES, "Kosovo"].map((c) => {
    const core = c.replace(/\s*\([^)]*\)\s*$/, "").trim();
    return [new RegExp(`\\b${escapeRe(core)}\\b`, "i"), c] as [RegExp, string];
  }),
];

export function mentionedCountries(text: string): string[] {
  const found = new Set<string>();
  for (const [re, country] of COUNTRY_RES) if (re.test(text)) found.add(country);
  /* Compound names contain a shorter country name — keep only the
     compound unless the shorter one is also named on its own. */
  const compounds: [string, string][] = [
    ["North Korea", "South Korea"], ["South Sudan", "Sudan"],
    ["Guinea-Bissau", "Guinea"], ["Equatorial Guinea", "Guinea"],
    ["Papua New Guinea", "Guinea"], ["Dominican Republic", "Dominica"],
  ];
  for (const [compound, shorter] of compounds) {
    if (found.has(compound) && !new RegExp(`\\b${shorter}\\b(?!-)`, "i").test(text.replace(new RegExp(compound, "gi"), ""))) {
      found.delete(shorter);
    }
  }
  return [...found];
}

function allowedSet(door: string, dest: string, origin: string): Set<string> {
  const allowed = new Set<string>();
  if (dest && dest !== "any") allowed.add(dest);
  for (const o of origin.split(",").map((s) => s.trim()).filter(Boolean)) allowed.add(o);
  if (SCHENGEN_DESTS.has(dest)) allowed.add("Schengen");
  /* EU/€ in-scope for EU members (incl. Ireland, not Schengen)
     and Schengen-associated states; "Schengen" itself only above. */
  if (EU_DESTS.has(dest) || SCHENGEN_DESTS.has(dest)) allowed.add("European Union");
  if (door === "hajj" && dest === "Saudi Arabia") allowed.add("Saudi Arabia");
  /* Denmark Work Step 1 names the Collective Agreement Scheme's
     16 eligible countries on purpose — permit exactly those. */
  if (door === "work" && dest === "Denmark") {
    for (const c of DENMARK_COLLECTIVE_AGREEMENT_COUNTRIES) allowed.add(c);
  }
  /* Hungary Work Step 1 names the ordinary route's three eligible
     citizenships on purpose — permit exactly those names. */
  if (door === "work" && dest === "Hungary") {
    for (const c of HUNGARY_ORDINARY_COUNTRIES) allowed.add(c);
  }
  /* Cyprus Work names Schengen only to state Cyprus is NOT in
     it (31 Dec 2026) — permit exactly that negation, no other
     Schengen content. */
  if (door === "work" && dest === "Cyprus") allowed.add("Schengen");
  return allowed;
}

function fragmentOk(text: string, allowed: Set<string>): boolean {
  return mentionedCountries(text).every((c) => allowed.has(c));
}

function cleanParentheticals(text: string, allowed: Set<string>): string {
  return text.replace(/\(([^()]*)\)/g, (_m, inner: string) => {
    const kept = inner.split(/;\s+|\s+\/\s+/).filter((f) => fragmentOk(f, allowed));
    return kept.length ? `(${kept.join("; ")})` : "";
  });
}

/** Keep only sentences/clauses that mention no third country. */
export function scopeTextToDestination(text: string, door: string, dest: string, origin = ""): string {
  const allowed = allowedSet(door, dest, origin);
  let depth = 0;
  const cleaned = [...cleanParentheticals(text, allowed)].map((ch, i, arr) => {
    if (ch === "(") depth++;
    if (ch === ")") depth = Math.max(0, depth - 1);
    return ch === ";" && depth === 0 && arr[i + 1] === " " ? "." : ch;
  }).join("");
  const fragments = cleaned
    .split(/(?<=[.!?؟۔])\s+/)
    .map((f) => f.trim())
    .filter((f) => f.length > 0 && fragmentOk(f, allowed));
  return fragments.join(" ").replace(/\s+([.,;:!?؟۔])/g, "$1").replace(/\s{2,}/g, " ").trim();
}

export function ProcessSteps({ lang, door, destination, origin }: {
  lang: Lang; door: string; destination?: string; origin?: string;
}) {
  const ctx = loadGlobalContext();
  const dest = destination ?? ctx.destination;
  const org = origin ?? [ctx.residence, ctx.nationality].filter(Boolean).join(",");
  const hasDest = !!dest && dest !== "any";
  const steps = scopedProcessSteps(door, hasDest ? dest : "any", org);
  if (!steps.length) return null;
  const hasVerifiedLink = steps.some((s) => s.links.length > 0);
  return (
    <ol className="mt-3 space-y-3">
      <li className="rounded-2xl bg-[#15803d]/10 p-3 text-sm font-extrabold" role="status">
        {hasDest
          ? pick(lang, [`Selected country: ${dest} — the steps, links and fees below are for ${dest} only. No other country's route, link or fee is shown here.`,
              `Select kiya mulk: ${dest} — neeche steps, links aur fees sirf ${dest} ke hain. Doosray mulk ka route, link ya fees yahan nahi dikhaya jata.`,
              `منتخب ملک: ${dest} — نیچے قدم، لنکس اور فیس صرف اسی ملک کے ہیں۔ کسی دوسرے ملک کا راستہ، لنک یا فیس یہاں نہیں دکھایا جاتا۔`,
              `البلد المختار: ${dest} — الخطوات والروابط والرسوم أدناه لـ${dest} فقط. لا يظهر هنا مسار أو رابط أو رسم لأي بلد آخر.`])
          : pick(lang, ["No country selected yet — these are neutral steps with no country's links or fees. Choose your destination country and only that country's official links and fees will show.",
              "Abhi koi mulk select nahi — ye neutral steps hain, kisi mulk ke links ya fees nahi. Apna destination mulk choose karein, phir sirf usi mulk ke official links aur fees dikhenge.",
              "ابھی کوئی ملک منتخب نہیں — یہ غیر جانبدار قدم ہیں، کسی ملک کے لنکس یا فیس نہیں۔ اپنا منزل ملک منتخب کریں، پھر صرف اسی کے سرکاری لنکس اور فیس دکھیں گے۔",
              "لم يُختر بلد بعد — هذه خطوات محايدة بلا روابط أو رسوم لأي بلد. اختر بلد وجهتك وستظهر روابطه ورسومه الرسمية فقط."])}
      </li>
      {steps.map((s, i) => (
        <li key={i} className="flex gap-3 text-base leading-relaxed">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#15803d] text-sm font-extrabold text-white">{i + 1}</span>
          <span className="min-w-0 pt-0.5">
            <StructuredText text={pick(lang, s.text)} />
            {(s.fee || s.time) && (
              <span className="mt-2 flex flex-wrap gap-2">
                {s.fee && <span className="rounded-full bg-[#a67c1f]/15 px-3 py-1.5 text-sm font-extrabold">{pick(lang, ["Fee", "Fee", "فیس", "الرسوم"])}: {pick(lang, s.fee)}</span>}
                {s.time && <span className="rounded-full bg-[#15803d]/12 px-3 py-1.5 text-sm font-extrabold">{pick(lang, ["Time", "Waqt", "وقت", "الوقت"])}: {pick(lang, s.time)}</span>}
              </span>
            )}
            {s.links.length > 0 && (
              <DeadlineFeeBox lang={lang} compact className="mt-2" facts={genericDeadlineFee(
                s.time ? pick(lang, s.time) : hasDest
                  ? pick(lang, [`Deadline / apply timing for this ${dest} route is not confirmed in this step — check the exact official ${dest} page below before applying.`, `Is ${dest} route ki deadline / apply timing is step mein confirm nahi — apply se pehle neeche exact official ${dest} page check karein.`, `اس ${dest} راستے کی آخری تاریخ / اپلائی وقت اس قدم میں تصدیق شدہ نہیں — اپلائی سے پہلے نیچے درست سرکاری ${dest} صفحہ دیکھیں۔`, `الموعد النهائي / توقيت التقديم لمسار ${dest} غير مؤكد في هذه الخطوة — تحقق من صفحة ${dest} الرسمية الدقيقة أدناه قبل التقديم.`])
                  : pick(lang, ["Deadline / apply timing depends on the destination country and exact route — choose your country, then check its official page.", "Deadline / apply timing destination mulk aur exact route par depend karta hai — apna mulk choose karein, phir us ka official page check karein.", "آخری تاریخ / اپلائی وقت منزل ملک اور درست راستے پر منحصر ہے — اپنا ملک منتخب کریں، پھر اس کا سرکاری صفحہ دیکھیں۔", "الموعد النهائي / توقيت التقديم يعتمد على بلد الوجهة والمسار الدقيق — اختر بلدك ثم تحقق من صفحته الرسمية."]),
                s.fee ? pick(lang, s.fee) : hasDest
                  ? pick(lang, [`Exact applying fee for this ${dest} route is not confirmed in this step — check the exact official ${dest} page below before paying. Never pay an agent.`, `Is ${dest} route ki exact applying fee is step mein confirm nahi — pay karne se pehle neeche exact official ${dest} page check karein. Agent ko kabhi pay na karein.`, `اس ${dest} راستے کی درست اپلائی فیس اس قدم میں تصدیق شدہ نہیں — ادائیگی سے پہلے نیچے درست سرکاری ${dest} صفحہ دیکھیں۔ ایجنٹ کو کبھی ادائیگی نہ کریں۔`, `رسوم التقديم الدقيقة لمسار ${dest} غير مؤكدة في هذه الخطوة — تحقق من صفحة ${dest} الرسمية الدقيقة أدناه قبل الدفع. لا تدفع لوكيل أبداً.`])
                  : pick(lang, ["Exact applying fee depends on the destination country and exact route — choose your country, then check its official page before paying.", "Exact applying fee destination mulk aur exact route par depend karti hai — apna mulk choose karein, phir pay karne se pehle us ka official page check karein.", "درست اپلائی فیس منزل ملک اور درست راستے پر منحصر ہے — اپنا ملک منتخب کریں، پھر ادائیگی سے پہلے اس کا سرکاری صفحہ دیکھیں۔", "رسوم التقديم الدقيقة تعتمد على بلد الوجهة والمسار الدقيق — اختر بلدك ثم تحقق من صفحته الرسمية قبل الدفع."]),
              )} />
            )}
            {s.links.map((l) => (
              <a key={l.url} href={l.url} target="_blank" rel="noreferrer"
                className="mt-1.5 flex min-h-[48px] items-center gap-2 rounded-xl border-2 border-[#15803d]/50 bg-[#15803d]/5 px-3 py-2 text-sm font-extrabold text-[#0f5a34] dark:text-emerald-300">
                <ExternalLink size={18} aria-hidden className="shrink-0" />
                <span className="break-all">{l.label}</span>
              </a>
            ))}
          </span>
        </li>
      ))}
      {hasDest && !hasVerifiedLink && (
        <li className="rounded-2xl border-2 border-[#b3261e]/40 bg-[#b3261e]/5 p-3.5 text-base font-bold leading-relaxed" role="status">
          <StructuredText force text={pick(lang, [`No verified official link for ${dest} in this category is loaded in these steps yet — so we show none, rather than another country's link. Use the official ${dest} government / embassy website (type its address yourself, or open it from your option card below if one is shown there) and confirm the route, fee and documents there before paying anyone.`,
            `${dest} ke liye is category ka verified official link in steps mein abhi load nahi hai — is liye koi link nahi dikhaya, doosray mulk ka link bhi nahi. Official ${dest} government / embassy website use karein (address khud type karein, ya neeche option card mein ho to wahan se kholein) aur kisi ko pay karne se pehle route, fees aur documents wahin confirm karein.`,
            `${dest} کے لیے اس زمرے کا تصدیق شدہ سرکاری لنک ان قدموں میں ابھی لوڈ نہیں ہے — اس لیے کوئی لنک نہیں دکھایا، کسی دوسرے ملک کا بھی نہیں۔ سرکاری ${dest} حکومت / سفارت خانہ ویب سائٹ استعمال کریں اور کسی کو ادائیگی سے پہلے راستہ، فیس اور دستاویزات وہیں تصدیق کریں۔`,
            `لا رابط رسمي موثّق لـ${dest} في هذه الفئة محمّل في هذه الخطوات بعد — لذا لا نعرض أي رابط، ولا رابط بلد آخر. استخدم موقع حكومة/سفارة ${dest} الرسمي وأكّد المسار والرسوم والمستندات هناك قبل الدفع لأي أحد.`])} />
        </li>
      )}
      <li className="pt-1 text-sm font-semibold leading-relaxed text-[var(--dim)]">
        <StructuredText force text={hasDest
          ? pick(lang, [`Fees and times change — always verify them on the official ${dest} page for this route before paying. Guidance only, no guarantee.`,
              `Fees aur time badalte hain — pay karne se pehle is route ke liye official ${dest} page par hamesha verify karein. Sirf guidance, guarantee nahi.`,
              `فیس اور وقت بدلتے ہیں — ادائیگی سے پہلے اس راستے کے لیے سرکاری ${dest} صفحے پر ہمیشہ تصدیق کریں۔ صرف رہنمائی، ضمانت نہیں۔`,
              `الرسوم والأوقات تتغير — تحقق دائماً في صفحة ${dest} الرسمية لهذا المسار قبل الدفع. إرشاد فقط، لا ضمان.`])
          : pick(lang, ["Fees and times depend on the destination country — choose your country to see only its official figures. Guidance only, no guarantee.",
              "Fees aur time destination mulk par depend karte hain — apna mulk choose karein taake sirf usi ke official figures dikhen. Sirf guidance, guarantee nahi.",
              "فیس اور وقت منزل ملک پر منحصر ہیں — اپنا ملک منتخب کریں تاکہ صرف اسی کے سرکاری اعداد دکھیں۔ صرف رہنمائی، ضمانت نہیں۔",
              "الرسوم والأوقات تعتمد على بلد الوجهة — اختر بلدك لترى أرقامه الرسمية فقط. إرشاد فقط، لا ضمان."])} />
      </li>
    </ol>
  );
}
