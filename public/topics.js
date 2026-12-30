/* Topic pages: one plain-language page that compares or walks through something
   that spans several programs. TOPICS is pure data; renderSections() turns a
   topic into HTML for both the app and scripts/gen-guide-pages.js, so the two
   cannot drift. Content is English. Every section names an official source.

   Section: { id, heading, kind, sources: [{label, url}], body?: [line],
     more?: { summary, lines: [line] }, links?: [{text, url}] } plus, by kind:
     "facts"                        rows: [{label, lines: [line]}]
     "text"                         body only
     "moving"                       cards built by moving.js
     "helping"                      cards built by helping.js
     "steps" | "checklist" | "list" items: [line]
     "table"                        columns: [name], rows: [{label, cells: [line]}]
     "links"                        links only
     "doc"                          what, get, cost?, without, provinces?
     "map"                          start, needLabel, cards: [{guide, name, what, needs: [line]}]
   Optional on any section: status, after (lines under the content), own (our
   advice, shown apart from the sourced lines) and more.items (a list). */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.AbilityFinderTopics = factory();
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const INDEX = typeof module === "object" && module.exports ? require("./topicIndex.js") : globalThis.AbilityFinderTopicIndex;

  const src = (label, url) => ({ label, url });
  const manual = (label, path) => src(label, `https://manuals.alberta.ca/dia-policy-manual/aish-adap-program-policy/${path}/`);
  const ab = (label, page) => src(label, `https://www.alberta.ca/${page}`);

  const PROGRAMS = src("Alberta: disability income assistance", "https://www.alberta.ca/disability-income-assistance");
  const ADAP = ab("Alberta: ADAP", "alberta-disability-assistance-program");
  const APPLY = ab("Alberta: how to apply", "how-to-apply-for-aish-and-adap");
  const APPEAL = ab("Alberta: appeal an ADAP decision", "adap-appeal-a-decision");
  const CRITERIA = manual("Policy manual: eligibility criteria", "eligibility/eligibility-criteria-for-aish-and-adap");
  const APPLYING = manual("Policy manual: applying", "eligibility/applying-for-aish-and-adap");
  const EMPLOYMENT = manual("Policy manual: employment income", "income/employment-and-self-employment-income");
  const DUTIES = manual("Policy manual: keeping eligibility", "eligibility/maintaining-eligibility");
  const ADJUDICATION = src("Alberta adjudication guide, July 2026 (PDF)", "https://open.alberta.ca/dataset/f0480dee-8ff6-444a-9467-b2464772343f/resource/676a188d-44f6-446a-bcb5-ca704ae72754/download/alss-adjudication-guide-2026-07.pdf");

  const cra = (label, page) => src(label, `https://www.canada.ca/en/${page}`);
  const ind = (label, page) => cra(label, `revenue-agency/services/tax/individuals/${page}`);
  const ret = (label, page) => ind(label, `topics/about-your-tax-return/tax-return/completing-a-tax-return/${page}.html`);
  const DTC_PAGES = "segments/tax-credits-deductions-persons-disabilities/disability-tax-credit";
  const CGEB = cra("CRA: Canada Groceries and Essentials Benefit", "revenue-agency/services/child-family-benefits/canada-groceries-essentials-benefit.html");
  const CGEB_GET = cra("CRA: how to get the benefit", "revenue-agency/services/child-family-benefits/canada-groceries-essentials-benefit/get-benefit.html");
  const CDB_PAY = cra("Canada Disability Benefit: payments", "services/benefits/disability/canada-disability-benefit/payments.html");
  const CLINICS = ind("CRA: free tax clinics", "community-volunteer-income-tax-program/need-a-hand-complete-your-tax-return.html");
  const HOW_DTC = ind("CRA: how to apply for the DTC", `${DTC_PAGES}/how-apply-dtc.html`);
  const RC4064 = cra("CRA guide RC4064: disability information", "revenue-agency/services/forms-publications/publications/rc4064/disability-related-information.html");
  const SETTLE = src("Quebec government: taxes", "https://www.quebec.ca/en/immigration/settle-and-integrate-in-quebec");
  const PROPOSED = "Proposed. Not law yet.";

  // Proposed DTC changes: facts from Bill C-43 (first reading), Finance notes and CRA pages.
  const C43 = "https://www.parl.ca";
  const C43_STATUS = src("Parliament: Bill C-43 status", `${C43}/legisinfo/en/bill/45-1/c-43`);
  const C43_TEXT = src("Parliament: Bill C-43 text", `${C43}/DocumentViewer/en/45-1/bill/C-43/first-reading`);
  const C43_NOTES = src("Finance: explanatory notes, July 2026 (before the bill)", "https://www.canada.ca/en/department-finance/corporate/laws-regulations/draft-legislation/2026/07-ita-lir-2/note.html");
  // The bill's list, as worded there.
  const DTC_CONDITIONS = [
    "Alzheimer’s disease",
    "Amyotrophic lateral sclerosis/Lou Gehrig’s disease",
    "Angelman syndrome",
    "Autism spectrum disorder level 3",
    "Bilateral blindness (legally blind)",
    "Bilateral hearing loss (severe or profound)",
    "Cardiac functional class of 4/IV or an ejection fraction of 20% or less",
    "Cerebral palsy (severe)",
    "Chronic obstructive pulmonary disease (stage III or higher)",
    "Colostomy (permanent)",
    "Cystic fibrosis",
    "Dementia",
    "Down syndrome/trisomy 21",
    "Duchenne muscular dystrophy (advanced or severe)",
    "Edwards syndrome/trisomy 18",
    "Hemipelvectomy",
    "Hemophilia A (severe)",
    "Hip disarticulation",
    "Huntington disease",
    "Ileostomy (permanent)",
    "Intellectual disability (severe, profound or IQ of 70 or below)",
    "Lower limb amputation (leg or foot)",
    "Microcephaly",
    "Paraplegia",
    "Parkinson disease (advanced or severe)",
    "Patau syndrome/trisomy 13",
    "Phenylketonuria",
    "Prader-Willi syndrome",
    "Profound hearing loss in one ear and severe hearing loss in the other ear",
    "Progeria",
    "Quadriplegia or tetraplegia",
    "Relies only on lip-reading and/or use sign language to understand conversations or communicate",
    "Renal (kidney) failure requiring lifelong hemodialysis or peritoneal dialysis",
    "Requires lifelong continuous supplemental oxygen (O₂)",
    "Rett syndrome",
    "Schizophrenia",
    "Sickle cell disease (severe) requiring transfusions",
    "Sign language is primary means of communicating due to profound hearing loss or expressive aphasia",
    "Spinal muscular atrophy of type 1 and 2",
    "Stroke (severe) no functional recovery",
    "Tay-Sachs disease (infantile/juvenile)",
    "Total mutism",
    "Traumatic brain injury (severe)",
    "Upper limb amputations (transcarpal or higher)",
  ];

  // Working while on assistance: facts from research/2026-12-working/WORKING.md only.
  const bc = (label, page) => src(label, `https://www2.gov.bc.ca/gov/content/${page}`);
  const BC_POLICY = "governments/policies-for-government/bcea-policy-and-procedure-manual";
  const onSrc = (label, page) => src(label, `https://www.ontario.ca/${page}`);
  const ON_DIR = "document/ontario-disability-support-program-policy-directives-income-support";
  const qcSrc = (label, page) => src(label, `https://www.quebec.ca/famille-et-soutien-aux-personnes/programmes-assistance-sociale-aide-financiere/${page}`);
  const QC_AMOUNTS = "montants-dates-versements-prestations/montant-prestation-reguliere";
  const nbPolicy = (label, page) => src(label, `https://www2.gnb.ca/content/gnb/en/departments/social_development/policy_manual/${page}.html`);
  const peFile = (label, path) => src(label, `https://www.princeedwardisland.ca/sites/default/files/${path}`);
  const nl = (label, page) => src(label, `https://www.gov.nl.ca/sswb/${page}`);
  const cpp = (label, page) => cra(label, `services/benefits/publicpensions/cpp-disability-benefit/${page}`);

  const WORK_ROWS = ["You can earn", "Above that", "Report", "Health coverage if work ends your payment", "Coming back"];
  const WORK_ROWS_FR = ["Vous pouvez gagner", "Au-delà", "Déclarer", "Santé si le travail met fin à votre paiement", "Revenir"];
  const facts = (values, labels = WORK_ROWS) => values.map((lines, i) => ({ label: labels[i], lines }));
  const moreSummary = "Example, couples, self-employment, job help and phone";
  const province = (region, en, fr, heading, rows, lines, phones, guides, sources, extra = {}) => ({
    id: region.toLowerCase(), region, regionName: { en, fr }, heading, kind: "facts", rows: facts(rows),
    more: { summary: moreSummary, lines, links: phones }, links: guides, sources, ...extra,
  });
  const tel = (text, number) => ({ text, url: `tel:${number}` });
  const guide = (text, id) => ({ text, guide: id });

  const WORKING = {
    id: "working-on-assistance",
    title: "Working while on disability assistance",
    place: "Canada-wide",
    lead: "What you can earn, what to report, what happens to health coverage, and how to get back on.",
    updated: "2026-12",
    kickerKey: "topic.kickerGuide",
    related: ["cpp-disability", "cdb-adult"],
    // Our own suggestions, so no official source is claimed for them.
    advice: {
      id: "before", heading: "Before you start or change work",
      body: ["Tell your worker or program first. Ask for the answer in writing.", "Questions to ask:"],
      items: ["How much can I earn?", "What do I report, and when?", "What happens to my health, drug and dental coverage?", "How do I come back?"],
    },
    sections: [
      province("AB", "Alberta", "Alberta", "Alberta: AISH and ADAP", [
        ["AISH: $350 a month of job earnings is not counted, single or with children (July 2026 policy).", "ADAP: $700 a month if single, or $1,100 a month with a dependent child (July 2026 policy)."],
        ["AISH: every dollar above that is taken off your payment.", "ADAP: your payment goes down gradually."],
        ["Tell your worker right away about any change in your or your partner’s income or assets.", "Income is also reported monthly or once a year, as assigned."],
        ["AISH: official pages differ. One says you are moved to ADAP. Another says you get the Alberta Adult Health Benefit. Ask which one you get.", "ADAP: you may get Enduring Health Benefits up to age 65, with conditions."],
        ["Off less than 24 months, and not because your medical condition changed? Ask about rapid reinstatement."],
      ], [
        "Published example: an AISH client earns $200 a month. Their partner, who is not on AISH or ADAP, earns $1,800 a month. All of the $200 and $1,500 a month of the partner’s pay are not counted. The other $300 a month is partly counted.",
        "Partners cannot share unused exempt amounts.",
        "Self-employed: some CRA business deductions are used to work out your net earnings.",
        "Job help: the July 2026 summary lists the employment and training benefit for ADAP only. Official documents differ, so ask.",
      ], [tel("Application status: 1-877-759-6810", "18777596810"), tel("Online help: 1-877-644-9992", "18776449992")],
      [{ text: "AISH or ADAP? See the differences", topic: "aish-or-adap" }, guide("AISH guide", "aish"), guide("ADAP guide", "adap")],
      [EMPLOYMENT, manual("Policy manual: income reporting", "income/income-reporting"), manual("Policy manual: Adult Health Benefit", "benefits/health-benefits/alberta-adult-health-benefit"), manual("Policy manual: Enduring Health Benefits", "benefits/health-benefits/enduring-health-benefits"), manual("Policy manual: rapid reinstatement", "eligibility/rapid-reinstatement")]),
      province("BC", "British Columbia", "Colombie-Britannique", "British Columbia: PWD disability assistance", [
        ["$16,200 a year (2026): a single person with the PWD designation.", "$23,400 a year (2026): two adults, one with PWD.", "$32,400 a year (2026): two adults, both with PWD.", "There is no monthly limit."],
        ["The amount over the yearly limit is taken off your assistance. Your earnings are not reduced."],
        ["If you earn income or have changes, send monthly report HR0081 by the 5th of the month."],
        ["Medical Services Only (MSO) can continue medical, no-deductible PharmaCare, dental, optical and some other coverage.", "Under 65, there is an income test: adjusted net family income of $42,000 a year or less.", "If you then go over the test, MSO may continue for one year."],
        ["With MSO, you may be eligible for assistance again after a job loss or lower income, or when a new earnings year starts.", "A shorter application may be available within six months. The ministry decides.", "Keep sending monthly reports while on MSO."],
      ], [
        "Published example: John is single with PWD. He got assistance for 3 months and earned $1,000 each month. He left for 3 months for a job outside B.C. He came back with 6 months left in the year. What he had already earned counts. His limit is then $9,150 for the rest of that year (2026).",
        "Starting partway through a year, the limit is based on the months left.",
        "First time on disability assistance? There is a one-month wait before this exemption, unless you got income assistance in at least one of the six months before.",
        "No separate amount for children is listed. No 2027 amounts are shown.",
        "Self-employment Program: some business costs and assets are not counted.",
        "A confirmed job supplement may help with transportation and work items for a job that lets the family leave assistance. No amount is published.",
      ], [tel("Ministry: 1-866-866-0800", "18668660800")], [guide("BC Disability Assistance guide", "bc-disability-assistance-pwd")], [
        bc("BC: annual earnings exemption", "family-social-supports/services-for-people-with-disabilities/disability-assistance/on-disability-assistance/annual-earnings-exemption"),
        bc("BC policy: income exemptions", `${BC_POLICY}/eligibility/income-treatment-and-exemptions`),
        bc("BC policy: Medical Services Only", `${BC_POLICY}/health-supplements-and-programs/medical-services-only`),
        bc("BC policy: streamlined application", `${BC_POLICY}/application-and-intake/streamlined-application`),
        bc("BC policy: confirmed job supplement", `${BC_POLICY}/general-supplements-and-programs/confirmed-job-supplement`),
        bc("BC policy: employability supports", `${BC_POLICY}/eppe/employability-supports`),
      ]),
      province("SK", "Saskatchewan", "Saskatchewan", "Saskatchewan: SAID", [
        ["$7,500 a calendar year: single.", "$8,700 a year: couples.", "$9,500 a year: families.", "In effect since April 1, 2025. It is prorated in the year you become eligible."],
        ["SAID goes down one dollar for each dollar above the yearly limit."],
        ["Report income by the 10th of the month after it is paid. If late, the next month’s benefits may be held back."],
        ["Coverage after leaving SAID for work is not published."],
        ["If you already did a Disability Impact Assessment, you do not need a new one. You still must meet the money rules. No time limit is stated."],
      ], [
        "Published example: a single person who becomes eligible in April has a $5,625 exemption until December 31 of that year.",
        "Families with children earning more than $500 a month can apply for the Saskatchewan Employment Incentive.",
        "The Employment and Training Benefit can cover supplies to start a job or attend training. No amount is published.",
        "Self-employment rules are not published on the pages we read.",
      ], [tel("SAID: 1-888-567-7243", "18885677243"), tel("TTY: 1-866-995-0099", "18669950099")], [guide("SAID guide", "sk-said")], [
        src("Saskatchewan: SAID earned income questions (PDF)", "https://publications.saskatchewan.ca/api/v1/products/104001/formats/115679/download"),
        src("Saskatchewan: income support for people with disabilities", "https://www.saskatchewan.ca/residents/family-and-social-support/people-with-disabilities/income-support-for-people-with-disabilities"),
        src("Saskatchewan: rates and contacts (PDF)", "https://publications.saskatchewan.ca/api/v1/products/69228/formats/76951/download"),
      ]),
      province("MB", "Manitoba", "Manitoba", "Manitoba: Supports for Persons with Disabilities (MSPD) and EIA", [
        ["MSPD: up to $12,000 a year of net earnings for each person, to a maximum of $18,000 a year per household, is not counted (regulation current since October 1, 2026).", "EIA: the first $200 a month of net earnings, plus 30% of the rest, is not counted. The page gives no effective date."],
        ["MSPD: benefits go down one dollar for each dollar over the limit.", "EIA: the other 70% lowers your benefit."],
        ["MSPD: report any important change right away. No monthly earnings date is published.", "EIA: fill in the monthly Income Declaration Statement after your last pay of the month."],
        ["MSPD: health benefits for 24 months after you leave, if you have no other coverage.", "EIA: the Rewarding Work Health Plan gives drug, dental and optical benefits for up to two years to eligible clients and children who move to work."],
        ["No quick way back is published for MSPD or EIA."],
      ], [
        "Published MSPD example: earning $1,000 a month for 12 months never reduces benefits. Earning $2,000 a month, reductions start after six months.",
        "MSPD does not count the earnings of children in full-time school.",
        "MSPD also allows for essential work costs, including child care and work clothing.",
        "MSPD self-employment program: business income is not counted for up to 44 weeks in a row, if what is left after expenses goes back into the business. Up to 8 more weeks, once per household.",
      ], [tel("MSPD: 1-877-830-1044", "18778301044"), tel("EIA: 1-855-944-8111", "18559448111")], [guide("MSPD guide", "mb-supports-persons-disabilities"), guide("EIA guide", "mb-eia")], [
        src("Manitoba: MSPD regulation", "https://web2.gov.mb.ca/laws/regs/current/164-2022.php"),
        src("Manitoba: MSPD plain language guide (PDF)", "https://www.gov.mb.ca/fs/manitobasupports/_files/disp-regulation-plain-language.pdf"),
        src("Manitoba: about MSPD", "https://www.gov.mb.ca/fs/manitobasupports/about/index.html"),
        src("Manitoba: EIA for people with disabilities", "https://www.gov.mb.ca/fs/eia/eia_disability.html"),
        src("Manitoba: MSPD contacts", "https://www.gov.mb.ca/fs/manitobasupports/contact/index.html"),
      ]),
      province("ON", "Ontario", "Ontario", "Ontario: ODSP", [
        ["The first $1,000 a month of net earnings, for each family member with a disability, is not counted.", "25% of net earnings above $1,000 a month is not counted either.", "Other adults: $200 a month plus 50% of the rest.", "Children under 18 and full-time students: not counted.", "In effect since February 1, 2023."],
        ["For a person with a disability, 75% of net earnings above $1,000 a month is taken off income support."],
        ["Report by the 7th day of the following month. Missing it can stop payments and benefits for a time."],
        ["The Transitional Health Benefit can continue drug, dental, vision and some mobility device coverage, unless an employer gives similar coverage.", "If your health costs are high, the Extended Health Benefit is checked first. You do not get both."],
        ["With rapid reinstatement, there is no new disability decision. You must still meet the money and other rules.", "Why you left and how long you were away do not matter for this. A medical review may come later. It is not for people removed after a medical review."],
      ], [
        "Published example: gross pay of $2,100 a month, payroll deductions, child support taken from pay and $400 a month of disability work costs. After the ODSP rules, $356 a month is counted.",
        "Published self-employment example: Nancy averages $1,200 a month of net profit and gets $1,178 a month from ODSP, a total of $2,378 a month.",
        "Self-employment income is averaged over the year.",
        "Work-Related Benefit: up to $100 a month for each eligible family member.",
        "Start-up costs: up to $500 in a 12-month period for each eligible family member.",
        "Disability work costs: deduct up to $1,000 each month you report earnings. Get approval first. You cannot claim costs if you can get other funding.",
        "Each month you report earnings, deduct licensed child care in full or up to $600 per child for unlicensed care.",
        "You cannot claim care if you can get other funding or the caregiver is a family member on your income support.",
        "Up-front child care: you may get the full cost of licensed care or up to $600 per child in 12 months for unlicensed care.",
        "Leaving for work: a $500 Employment Transition Benefit may be paid once in 12 months.",
      ], [tel("ServiceOntario: 1-888-789-4199", "18887894199")], [guide("ODSP guide", "odsp"), guide("ODSP employment supports guide", "on-odsp-employment-supports")], [
        onSrc("Ontario: working and earning on ODSP", "page/working-and-earning-ontario-disability-support-program"),
        onSrc("ODSP directive: deductions", `${ON_DIR}/53-deductions`),
        onSrc("ODSP directive: self-employment", `${ON_DIR}/54-self-employment`),
        onSrc("ODSP directive: transitional health", `${ON_DIR}/919-transitional`),
        onSrc("ODSP directive: extended health", `${ON_DIR}/910-extended-health`),
        onSrc("ODSP directive: rapid reinstatement", `${ON_DIR}/13-rapid-reinstatement`),
        onSrc("Ontario: ODSP health and disability benefits", "page/ontario-disability-support-program-health-and-disability-benefits"),
      ]),
      {
        id: "qc", region: "QC", regionName: { en: "Quebec", fr: "Québec" }, lang: "fr", kind: "facts",
        heading: "Québec : solidarité sociale et revenu de base",
        note: "This section is in French, like our Quebec guides.",
        rows: facts([
          ["Solidarité sociale : 200 $ par mois (un adulte) ou 300 $ par mois (deux adultes), en revenus de travail nets (règlement à jour au 1er septembre 2026).", "Revenu de base : 16 536 $ par année, par adulte (2027)."],
          ["Solidarité sociale : l’excédent est retiré de la prestation. Un supplément de 25 % de l’excédent est ajouté si au moins 1 $ par mois de prestation reste à verser.", "Revenu de base : chaque dollar au-dessus de 16 536 $ par année réduit la prestation de l’année suivante de 55 cents."],
          ["Solidarité sociale : avisez le ministère avec diligence de tout changement. Aucune date fixe n’est publiée.", "Revenu de base : au plus tard le 31 octobre de chaque année, envoyez au ministre votre déclaration de revenus de l’année précédente. Joignez celle de votre conjoint, si vous en avez un.", "Pour chaque personne qui n’a pas produit de déclaration, envoyez plutôt un état assermenté de ses revenus de cette année-là, selon les consignes du ministre.", "Si la violence de votre conjoint envers vous ou un enfant à charge vous empêche de joindre ses documents, vous pouvez déclarer vous-même ses revenus sous serment.", "Le ministre peut réduire votre revenu de base si les documents manquent."],
          ["Solidarité sociale : les services dentaires et pharmaceutiques peuvent continuer jusqu’à 48 mois consécutifs, à certaines conditions.", "Revenu de base : pendant que vous le recevez, vous pouvez garder votre carnet de réclamation. La règle après une sortie due au travail n’est pas publiée."],
          ["Solidarité sociale : aucun retour accéléré n’est nommé sur les pages lues.", "Revenu de base : vous pouvez demander une réadmission. La condition des 66 mois n’est plus requise. Il faut encore avoir des contraintes sévères de santé et manquer de ressources ce mois-là. Aucune limite de temps n’est indiquée."],
        ], WORK_ROWS_FR),
        more: { summary: "Exemple, couples, travail autonome, aide à l’emploi et téléphone", lines: [
          "Exemple publié : une personne seule reçoit 1 356 $ par mois et gagne 360 $ par mois. On retire 160 $, puis on ajoute 40 $. La prestation est de 1 236 $ par mois.",
          "Revenu de base : chaque adulte d’un couple a son propre montant. Les revenus du conjoint au-delà de 31 854 $ par année (2027) peuvent réduire le montant.",
          "Aucun montant pour les enfants n’est indiqué dans ces règles sur le travail.",
          "Revenu de base : une baisse du revenu annuel de 50 % ou plus, sur au moins 2 mois, peut servir à refaire le calcul.",
          "Travail autonome : les revenus nets sont établis selon la méthode de la comptabilité d’exercice.",
          "Supplément à la prime au travail : au plus 12 mois consécutifs, pour chaque mois avec un revenu de travail de 200 $ ou plus. Il faut avoir reçu de l’aide pendant 24 des 30 derniers mois et être admissible à la prime au travail. Le montant n’a pas été lu.",
        ], links: [tel("Téléphone : 514 873-4000", "5148734000"), tel("Sans frais : 1 877 767-8773", "18777678773")] },
        links: [guide("Guide : solidarité sociale", "qc-solidarite-sociale"), guide("Guide : revenu de base", "qc-revenu-base")],
        sources: [
          src("Règlement sur l’aide aux personnes et aux familles", "https://www.legisquebec.gouv.qc.ca/fr/document/rc/A-13.1.1,%20r.%201"),
          src("Loi sur l’aide aux personnes et aux familles", "https://www.legisquebec.gouv.qc.ca/fr/document/lc/A-13.1.1"),
          qcSrc("Montants : solidarité sociale", `${QC_AMOUNTS}/montants-prestations-programme-solidarite-sociale`),
          qcSrc("Montants : revenu de base", `${QC_AMOUNTS}/montants-prestations-programme-revenu-base`),
          qcSrc("Programme de revenu de base", "presentation-programmes-aide-financiere/programme-revenu-base"),
          qcSrc("Supplément à la prime au travail", "presentation-programmes-aide-financiere/supplement-prime-travail"),
        ],
      },
      province("NB", "New Brunswick", "Nouveau-Brunswick", "New Brunswick: Social Assistance and Extended Benefits", [
        ["Extended Benefits (certified blind, deaf or disabled) or Transitional Assistance: the first $500 a month of household wages, plus 50% of the rest, is not counted (regulation current to October 1, 2026)."],
        ["The other 50% of the rest is taken off your monthly cheque."],
        ["Start reporting wages right away. Send pay stubs before the 21st of each month.", "Extended Benefits: monthly reports are only for those earning over $500 a month."],
        ["Leaving for long-term or permanent work with no other coverage: the health card should be extended for 12 months, renewable to 36 months."],
        ["The wage exemption applies if you apply again within 30 days of being a Basic Assistance client. It is not clear that this covers Extended Benefits.", "No rapid reinstatement is published."],
      ], [
        "Published example at the Transitional rate: a single person earns $650 a month. $575 is not counted. $75 comes off a $675 monthly cheque, leaving $600.",
        "The exemption is not for new applicants.",
        "Self-employed and certified blind, deaf or disabled: your case manager must approve a case plan. One time only, business income is not counted during three of the first twelve months. Expenses up to 50% of income are subtracted. Businesses with employees or partners are not eligible.",
        "Some career programs have an extended dental plan, with a fee.",
        "Job start-up help: the work services page could not be read by us.",
      ], [], [guide("New Brunswick Social Assistance guide", "nb-social-assistance")], [
        nbPolicy("NB policy: wage exemptions", "assets_and_income/content/wage_exemptions"),
        nbPolicy("NB policy: reporting wages", "assets_and_income/content/wages_"),
        nbPolicy("NB policy: health card", "benefits/content/health_card"),
        nbPolicy("NB policy: self-employment", "assets_and_income/content/self_employed"),
        nbPolicy("NB policy: special benefits", "benefits/content/special_benefits"),
        src("New Brunswick: regulation 95-61", "https://laws.gnb.ca/en/document/cr/95-61"),
      ]),
      province("NS", "Nova Scotia", "Nouvelle-Écosse", "Nova Scotia: Income Assistance", [
        ["For you and your spouse each: the first $350 a month of earnings is not counted.", "Then 75% from $350 to $500, 50% from $500 to $750, and 25% over $750 a month is not counted.", "Supported employment (disability, needing ongoing support): the first $450 a month, then 75% to $500, 50% to $750, and 25% above."],
        ["The part of your earnings that is not exempt lowers your payment."],
        ["Report changes right away, or before if you know. Send the monthly Income Statement."],
        ["Transitional Pharmacare: drug coverage for up to one year after you stop being financially eligible, if there is no other drug plan.", "Dental coverage after leaving is not published."],
        ["No quick way back is published.", "When you first become eligible, earned income counts in full."],
      ], [
        "Published examples, with $700 a month of assistance: $350 a month in wages gives a total of $1,050 a month. $1,000 a month in wages gives $1,350 a month.",
        "Child care, transportation and special needs amounts are added to your cheque first.",
        "A training allowance: the first $150 a month is not counted.",
        "Self-employment in your employment plan: net business income may not be counted for up to the first 18 months.",
        "A 2026 rule adds an exemption of up to $3,000 a year for some high-demand work.",
      ], [tel("Income Assistance: 1-877-424-1177", "18774241177")], [guide("Nova Scotia Income Assistance guide", "ns-income-assistance")], [
        src("Nova Scotia: assistance regulations", "https://novascotia.ca/just/regulations/regs/esiaregs.htm"),
        src("Nova Scotia: policy manual (PDF)", "https://novascotia.ca/coms/employment/documents/ESIA_Program_Policy_Manual.pdf"),
        src("Nova Scotia: information for clients", "https://novascotia.ca/coms/employment/income_assistance/information-for-clients.html"),
        src("Nova Scotia: employment incentives", "https://novascotia.ca/coms/employment/employment_services/incentives.html"),
      ]),
      province("PE", "Prince Edward Island", "Île-du-Prince-Édouard", "Prince Edward Island: Assured Income and Social Assistance", [
        ["Assured Income: the first $500 a month of earnings, plus 30% of the rest, is not counted (policy revised April 1, 2022).", "Social Assistance, a different program: $250 a month plus 30% if single, or $400 a month plus 30% with dependants or a spouse (regulation current to March 1, 2025)."],
        ["The remaining 70% counts against your payment."],
        ["Report all earned income to your AccessAbility Support Coordinator. Report changes right away.", "No fixed monthly date is published."],
        ["Not published on the pages we read.", "The AccessAbility Supports handbook page could not be read by us."],
        ["If payment was suspended for 30 days or less, it can be restarted without a new application.", "A quick way back after leaving for work is not published."],
      ], [
        "Published example: John earns $700 a month. $560 of it is not counted.",
        "Earnings of dependent children are not counted for Assured Income.",
        "Self-employment expenses are deducted.",
        "A job start-up benefit is not published.",
      ], [tel("AccessAbility Supports: 1-877-569-0546", "18775690546")], [guide("AccessAbility Supports guide", "pe-accessability-supports"), guide("PEI Social Assistance guide", "pe-social-assistance")], [
        peFile("PEI policy: income exemptions (PDF)", "publications/4.4_income_exemptions.pdf"),
        peFile("PEI: social assistance regulations (PDF)", "legislation/s04-3g-social_assistance_act_regulations.pdf"),
        peFile("PEI: AccessAbility Supports booklet (PDF)", "publications/aasbooklet.pdf"),
      ]),
      province("NL", "Newfoundland and Labrador", "Terre-Neuve-et-Labrador", "Newfoundland and Labrador: Income Support", [
        ["This is a pilot (revised August 2025). The first $150 a month is not counted.", "Then 75% from $151 to $225, 50% from $226 to $300, and 25% from $301 a month is not counted.", "Households needing supportive services: the first $250 a month is not counted."],
        ["The part of your earnings that is not exempt lowers Income Support."],
        ["Report job earnings each month."],
        ["Drug card for 12 months, for you and your family. A government flyer says up to 80% drug coverage may be possible after that.", "Dental coverage is not published."],
        ["If earnings are above your needs, your file is still checked for 90 days. After that, you must apply again if the job ends or income drops."],
      ], [
        "Start work and you get 60 days of both pay and Income Support. This can happen up to two times in 12 months. It applies to work started on or after December 1, 2023.",
        "Single parents are also assessed for the Earned Income Supplement.",
        "Job Start benefit: $250, up to two times a year.",
        "Continuation bonuses for unbroken work: $250 at 6 months, $500 at 12 months and $1,000 at 24 months.",
        "Employment Stability Assistance: up to $1,000 if a money emergency may stop you working (flyer, November 2025).",
        "The Newfoundland and Labrador Disability Benefit, up to $400 a month since July 2025, is not counted as income.",
        "No worked example of a whole payment is published.",
      ], [tel("Income Support: 1-877-729-7888", "18777297888")], [guide("Newfoundland Income Support guide", "nl-income-support")], [
        nl("NL policy: enhanced earnings exemptions (PDF)", "policymanual/files/Enhanced-Earnings-Exemptions-and-Overlap-1.pdf"),
        nl("NL: moving into the workforce (PDF)", "files/November-Moving-Into-The-Workforce.pdf"),
        nl("NL: Income Support", "income-support/overview/"),
        nl("NL policy: exempt income (PDF)", "policymanual/files/policymanual-pdf-is-assess-exempt-income.pdf"),
        nl("NL: Disability Benefit", "newfoundland-and-labrador-disability-benefit/"),
      ]),
      {
        id: "federal", heading: "Federal benefits", kind: "list",
        items: [
          "CPP disability: if you return to work and earn over $7,400 before tax in 2026, contact Service Canada.",
          "CPP disability: report school or volunteering of more than 15 hours a week for 4 months or longer.",
          "Work trial: you may be able to get CPP disability for 3 months after returning to regular work.",
          "Automatic reinstatement: if benefits stopped less than 2 years ago. Ask within 1 year of the month you stopped work, volunteering or school because of your disability.",
          "Fast-track reapplication: up to 5 years after benefits stopped, if you worked longer than 2 years. The same medical and other rules apply.",
          "Vocational rehabilitation is voluntary. Your regular CPP disability continues during it.",
          "Canada Disability Benefit, July 2026 to June 2027: up to $10,210 a year of working income is exempt if you are single. With a spouse or partner, up to $14,294 a year combined.",
          "Above that, the Canada Disability Benefit goes down only once family net income passes its limit.",
          "Several programs can each have their own rules. Ask each one.",
        ],
        links: [tel("CPP: 1-800-277-9914", "18002779914"), guide("CPP disability guide", "cpp-disability"), guide("Canada Disability Benefit guide", "cdb-adult")],
        sources: [
          cpp("CPP disability: while you get it", "receive-benefits.html"),
          cpp("CPP disability: reinstatement", "reinstatement.html"),
          cpp("CPP disability: vocational rehabilitation", "vocational-rehabilitation.html"),
          cra("Canada Disability Benefit: amount", "services/benefits/disability/canada-disability-benefit/amount.html"),
          cra("Service Canada: CPP contacts", "employment-social-development/corporate/contact/cpp.html"),
        ],
      },
      {
        id: "unclear", heading: "Not clear or not published", kind: "list",
        items: [
          "Alberta: official pages differ on AISH health coverage after earnings end the payment.",
          "Saskatchewan: health coverage after work, self-employment rules and start-up amounts are not published.",
          "Manitoba: no quick way back, and no monthly reporting date for MSPD.",
          "Quebec: the solidarity amounts page does not state its year. The base income partner limit differs between the page (2027) and the regulation (2026).",
          "New Brunswick: the work services page could not be read by us.",
          "Nova Scotia: one government page still shows older exempt amounts. We use the regulation.",
          "Prince Edward Island: health coverage and quick return are not published.",
          "Newfoundland and Labrador: the regulation still shows older amounts than the pilot.",
          "The CPP disability earnings limit for 2027 is not published.",
        ],
        sources: [PROGRAMS, src("Nova Scotia: employment incentives", "https://novascotia.ca/coms/employment/employment_services/incentives.html"), cpp("CPP disability: while you get it", "receive-benefits.html")],
      },
    ],
  };

  // "Papers programs ask for". Facts: research/2026-12-documents/DOCUMENTS.md.
  const link = (label, url) => src(label, url);
  const canada = (label, path) => src(label, `https://www.canada.ca/en/${path}`);
  const isc = (label, id) => src(label, `https://www.sac-isc.gc.ca/eng/${id}`);
  const bcgov = (label, path) => src(label, `https://www2.gov.bc.ca/gov/content/${path}`);
  const gnl = (label, path) => src(label, `https://www.gov.nl.ca/${path}`);
  const ontario = (label, page) => src(label, `https://www.ontario.ca/page/${page}`);
  const by = (map) => Object.entries(map).map(([region, lines]) => ({ region, lines }));
  const UNREAD = "We could not read the official page. Ask the province.";
  const ASK = "Ask the program if it accepts another paper instead.";

  const CRA_NOA = canada("CRA: notice of assessment", "services/taxes/income-tax/personal-income-tax/after-you-file/noa-nor.html");
  const CRA_INCOME = canada("CRA: proof of income statement (page dated 2019)", "revenue-agency/services/e-services/digital-services-individuals/a-proof-income-statement-option-print.html");
  const CRA_NOFIXED = canada("CRA: if you have no fixed home", "revenue-agency/services/tax/individuals/segments/housing-insecurity.html");
  const BC_ATTEST = link("ICBC: help from a non-profit with ID or an address", "https://www.partners.icbc.com/driver-services/secondary-id-alternative-address-attestation");
  const AB_CERT = link("Alberta identity certification tip sheet (undated, older)", "https://open.alberta.ca/dataset/a1a9c381-2fa2-41f2-9ee9-1359ea622a2a/resource/d69b0438-06d8-4fed-8964-36278e57d667/download/homelessness-identity-certification-process-tipsheet.pdf");
  const MB_ID = link("Manitoba: identification card", "https://www.mpi.mb.ca/how-to-apply-for-an-identification-card/");
  const NL_DOCS = gnl("Newfoundland and Labrador: identification papers", "motorregistration/new-drivers/identification-documentation/");
  const SIN_APPLY = canada("Service Canada: apply for a SIN", "employment-social-development/services/sin/apply.html");
  const CPP_PRO = canada("Service Canada: CPP disability, medical professionals", "services/benefits/publicpensions/cpp-disability-benefit/medical-professionals.html");

  const DOCUMENTS = {
    id: "documents",
    title: "Papers programs ask for",
    place: "Canada-wide",
    lead: "What each paper is, how to get it, and what to ask if you do not have it. Each program decides which papers it takes.",
    updated: "2026-12",
    kickerKey: "topic.kickerGuide",
    related: [],
    sections: [
      {
        id: "tax-notice", heading: "Notice of assessment or proof of income", kind: "doc",
        what: "A notice of assessment is the Canada Revenue Agency’s (CRA) summary of your tax return. A proof of income statement is a simpler version.",
        get: [
          "Online: sign in to your CRA account to view or print your notices.",
          "Proof of income statement: in your account, open “Tax returns”, then “Proof of income statement”.",
          "Paper notice by mail: call the CRA at 1-800-959-8281.",
          "Proof of income by mail: use the CRA automated line. Have your SIN, name, birth date, address and line 15000 from your latest assessment.",
        ],
        cost: ["A mailed proof of income statement can take up to 10 days."],
        without: [
          "Not filed yet? You need to file every year to keep getting benefit and credit payments.",
          "Free tax clinics help people with a modest income. The suggested limit for one person is $40,000 of family income a year.",
          "Bring government photo ID and your SIN or temporary SIN to a clinic. In Quebec, clinics run through the Income Tax Assistance – Volunteer Program.",
          "No SIN? If Service Canada cannot issue one, the CRA may give you a temporary tax number.",
          "Ask the program if it accepts a proof of income statement or another paper instead.",
        ],
        links: [{ text: "Tax-time checklist and free tax clinics", topic: "tax-time" }, { text: "CRA: 1-800-959-8281", url: "tel:18009598281" }],
        sources: [CRA_NOA, CRA_INCOME, CRA_NOFIXED,
          canada("CRA: free tax clinics", "revenue-agency/services/tax/individuals/community-volunteer-income-tax-program/need-a-hand-complete-your-tax-return.html")],
      },
      {
        id: "address", heading: "Proof of address", kind: "doc",
        what: "A paper that shows where you live.",
        get: [
          "Read the program’s own list first. Each program chooses what it takes.",
          "Programs in our guides often name a utility or phone bill, lease or rent receipt, photo card, government mail, bank statement or property tax bill.",
          "Ask how recent it must be, and if a post office box is allowed. Some programs have limits.",
        ],
        without: [
          "CRA mail: with no permanent home, you can use a temporary address, such as a shelter or a friend’s address.",
          "B.C. photo ID: with no fixed address, a registered non-profit may let you use its address.",
          "Alberta ID card: an older, undated tip sheet describes help through approved homeless-serving agencies. You still pay for the card. Ask if it still runs.",
          "Manitoba ID card: a Guarantor Declaration may be accepted instead.",
          "Newfoundland and Labrador licence or ID: complete a Guarantor Declaration.",
          "Living with family? The pages we read do not cover it. Ask the program what it accepts.",
        ],
        sources: [CRA_NOFIXED, BC_ATTEST, AB_CERT, MB_ID, NL_DOCS],
      },
      {
        id: "photo-id", heading: "Photo ID if you do not drive", kind: "doc",
        what: "A provincial card with your photo, for people without a driver’s licence.",
        get: [
          "Open your province below for where to apply and the fee.",
          "Before you go, ask what proof of identity and address to bring.",
        ],
        provinces: by({
          AB: ["Alberta ID card, at a registry agent. Government fee $10 a year, up to $50 for 5 years, plus a service charge of $6.30 to $9.45.", "Replacement: $20 plus $13.65. It arrives by mail within 3 weeks."],
          BC: ["B.C. Identification card, at an ICBC office. $35 new. No charge if you give up your driver’s licence by choice. This does not apply if you surrender it for not meeting licence cancellation or driving prohibition requirements. $15 to renew, replace, or if you are 65 or older.", "Renewal is free on income or disability assistance. On assistance? Ask your worker about the identification supplement."],
          SK: ["SGI photo ID, at a motor licence issuer. The first card is free if you never had one or a licence. Renewal $15.", "A replacement is free. Free at 65 or older. It can take up to 2 weeks."],
          MB: ["Manitoba Identification Card, at an Autopac agent. $20, or $10 to replace. The fee may be waived: ask.", "It is mailed within 10 business days."],
          ON: ["Ontario Photo Card, at ServiceOntario. Age 16 or older with no driver’s licence. $35, or $10 to replace.", "It is mailed within 4 to 6 weeks."],
          QC: ["We could not read the official page about a photo card. Ask the SAAQ."],
          NB: ["Photo identification card, at a Service New Brunswick centre. Any resident of any age. $48, or $15 to replace.", "It arrives in about 14 days."],
          NS: ["Photo ID card. Apply in person. $17.70. Confirm the fee: the official page looks old.", "It arrives within 14 days."],
          PE: [UNREAD],
          NL: ["Photo ID card. Book an appointment at Motor Registration.", "The fee list shows $25 and $16. Confirm the fee: it is not clear which applies to you."],
        }),
        without: [
          "B.C.: if getting a second ID would be an undue hardship, a registered non-profit may vouch for you. It must have known you 6 months, or had one substantial contact with you.",
          "Alberta: ask a homeless-serving agency about identity certification. The tip sheet is older and undated.",
          "Manitoba: a Guarantor Declaration may be accepted if you have no paper with your photo or address.",
          "Newfoundland and Labrador: a Guarantor Declaration is used when you have no paper with your photo or address.",
          ASK,
        ],
        sources: [
          link("Alberta: get an ID card", "https://www.alberta.ca/get-id-card"),
          link("Alberta registry fees (PDF)", "https://open.alberta.ca/dataset/4883fcbd-8a22-400f-80d0-89f590100a9b/resource/b012651f-1677-40fc-8f97-5107111b3534/download/sartr-registry-agent-product-catalogue-2026-10.pdf"),
          AB_CERT,
          link("B.C. identification card fees", "https://www.bclaws.gov.bc.ca/civix/document/id/complete/statreg/334_91"),
          bcgov("B.C.: identification supplement", "governments/policies-for-government/bcea-policy-and-procedure-manual/general-supplements-and-programs/identification-supplement"),
          BC_ATTEST,
          link("SGI: photo ID", "https://sgi.sk.ca/photo-id"),
          MB_ID,
          ontario("Ontario Photo Card", "ontario-photo-card"),
          link("New Brunswick: photo ID card", "https://www.gnb.ca/en/topic/driving-transportation/driving-licensing/photo-id.html"),
          link("Nova Scotia: photo ID card (older page)", "https://novascotia.ca/sns/paal/RMV/paal275.asp"),
          gnl("Newfoundland and Labrador: photo ID card", "motorregistration/new-drivers/photo-identification-card/"),
          gnl("Newfoundland and Labrador fees (PDF)", "motorregistration/files/drivers-fees.pdf"),
          NL_DOCS,
        ],
      },
      {
        id: "sin", heading: "Social Insurance Number (SIN)", kind: "doc",
        what: "A 9-digit number you need to work in Canada or use government programs.",
        get: [
          "Have one already? Sign in to My Service Canada Account to view and print it. It is also on tax returns and T4 slips.",
          "No SIN, or need a Confirmation of SIN letter? Apply online, by mail or in person.",
          "Born in Canada: bring a provincial birth certificate and a second ID. Other papers depend on your status.",
          "For the paper form, call 1-866-274-6627.",
        ],
        cost: ["No fee. In person, if everything is in order, you get your SIN during the visit and keep your papers.", "The pages we read give no time for online or mail applications."],
        without: [
          "Keep your SIN letter or card somewhere safe, not in your wallet or bag. It is not ID.",
          "Give your SIN by phone only if you made the call and know the law requires it.",
          "You do not have to give it to rent a home, apply for a credit card or fill out a job application.",
          "A new number is issued only with clear proof that yours was used for fraud.",
          "Ask the program if it needs your SIN, and if there is another way.",
        ],
        links: [{ text: "Call Service Canada about a SIN: 1-866-274-6627", url: "tel:18662746627" }],
        sources: [
          canada("Service Canada: Social Insurance Number", "employment-social-development/services/sin.html"),
          SIN_APPLY,
          canada("Service Canada: lost SIN", "employment-social-development/services/sin/lost.html"),
          canada("Service Canada: protect your SIN", "employment-social-development/services/sin/protection.html"),
        ],
      },
      {
        id: "birth-certificate", heading: "Birth certificate", kind: "doc",
        what: "A paper from the province where you were born, showing your name and birth date.",
        get: [
          "Order it from the province where you were born, not where you live now.",
          "Open that province below.",
        ],
        provinces: by({
          AB: ["Order online or at a registry agent. $20 government fee, plus an agent fee."],
          BC: ["$27 by mail, or $60 by courier. 4 to 6 weeks for regular service.", "The fee may be waived to avoid undue hardship: ask."],
          SK: ["eHealth Saskatchewan. $35 for the short form, $40 for the long form. Check its current processing date."],
          MB: ["Vital Statistics. $30 for each certificate. Check its current processing time."],
          ON: ["$25 first certificate, $35 replacement. 15 business days plus mail.", "A 2023 report describes a fee waiver through community partners. Ask if it still runs."],
          QC: ["Directeur de l’état civil. $38.50 online, $55 by mail. 10 business days plus delivery."],
          NB: ["$40 online, $45 in person or by mail."],
          NS: ["$33 short form, $39.90 long form. 4 to 6 weeks."],
          PE: [UNREAD],
          NL: ["$35, or $30 online."],
        }),
        without: ["Born outside Canada? Ask the program what proof of age it takes.", ASK],
        sources: [
          link("Alberta: order a birth certificate", "https://www.alberta.ca/order-birth-certificate"),
          bcgov("B.C.: birth certificates", "life-events/births/birth-certificates"),
          link("B.C. fee rules", "https://www.bclaws.gov.bc.ca/civix/document/id/complete/statreg/69_82"),
          link("eHealth Saskatchewan: birth certificates", "https://www.ehealthsask.ca/residents/birth-marriage-death-certificates/birth-certificates"),
          link("Manitoba Vital Statistics fees", "https://vitalstats.gov.mb.ca/fees_and_services.html"),
          ontario("Ontario: birth certificate", "get-or-replace-ontario-birth-certificate"),
          ontario("Ontario poverty reduction report, 2023 (fee waiver)", "poverty-reduction-strategy-2023-annual-report"),
          link("Quebec civil status fees 2026-2027 (PDF)", "https://etatcivil.gouv.qc.ca/publications/Tableau%20des%20tarifs%202026-2027.pdf"),
          link("New Brunswick: birth certificate", "https://www.gnb.ca/en/topic/family-home-community/vital-statistics/birth-certificate.html"),
          link("Nova Scotia: apply for a birth certificate", "https://www.novascotia.ca/apply-birth-certificate"),
          gnl("Newfoundland and Labrador: birth certificate", "gs/birth/birth-certificate/"),
        ],
      },
      {
        id: "status-papers", heading: "Citizenship, permanent resident or Indian Status papers", kind: "doc",
        what: "Proof of your citizenship, permanent residence or Indian Status.",
        get: [
          "Citizenship certificate: apply online or on paper. $75.",
          "Permanent resident card: apply through the Permanent Residence Portal. $50.",
          "Secure status card: apply at a regional office or by mail. If yours is lost or damaged, call Public Enquiries.",
          "Older Certificate of Indian Status card lost or damaged: contact your First Nations office.",
        ],
        cost: [
          "Old citizenship cards are no longer given out. Faster citizenship processing may be possible in some cases.",
          "Urgent permanent resident card processing takes at least 3 weeks.",
          "Status card: the service standard is 8 to 12 weeks. Ask about free ways to get photos.",
        ],
        without: [
          "Waiting for a status card? A Temporary Confirmation of Registration Document is valid for 1 year.",
          "An expired status card does not end your registration.",
          "Lost permanent resident card and you do not need a new one? You can send a solemn declaration.",
          "Ask the program what else it accepts as proof of your status.",
        ],
        sources: [
          canada("IRCC: proof of citizenship", "immigration-refugees-citizenship/services/canadian-citizenship/proof-citizenship/about.html"),
          canada("IRCC: apply for proof of citizenship", "immigration-refugees-citizenship/services/canadian-citizenship/proof-citizenship/apply.html"),
          link("IRCC: fees", "https://ircc.canada.ca/english/information/fees/fees.asp"),
          canada("IRCC: permanent resident card", "immigration-refugees-citizenship/services/permanent-residents/card/apply.html"),
          isc("Indigenous Services: replace a status card", "1695840983601/1695841067623"),
          isc("Indigenous Services: submit a status card application", "1695839818435/1695839847447"),
          isc("Indigenous Services: after you apply", "1771875678901/1771875758710"),
          isc("Indigenous Services: photos and papers", "1695838923064/1695838953647"),
          isc("Indigenous Services: temporary confirmation", "1551364517335/1572460866709"),
          isc("Indigenous Services: your status card", "1100100032424/1572461852643"),
        ],
      },
      {
        id: "health-card", heading: "Health card", kind: "doc",
        what: "The card for your provincial health plan.",
        get: ["Lost, stolen or damaged? Open your province below."],
        provinces: by({
          AB: ["Stand-alone card: call the health insurance plan at 780-427-1432. For toll free, dial 310-0000 first.", "The replacement fee is not published."],
          BC: ["Call Health Insurance BC, or go to an ICBC office for a photo card. No fee for the BC Services Card. A combined driver’s licence has licence fees."],
          SK: ["Use your Saskatchewan Account online, send the form by mail, or go to the Regina desk."],
          MB: ["Request it with the online form or the paper form."],
          ON: ["Photo card not expired and nothing changed: call ServiceOntario at 1-800-664-8988. Otherwise, go to ServiceOntario with ID.", "A new card arrives in 4 to 6 weeks."],
          QC: ["We could not read the official page. Ask the RAMQ."],
          NB: ["Go to a Service New Brunswick office or mail the form. $10.", "No fee for income assistance recipients, seniors who get the GIS, or a damaged or misprinted card."],
          NS: ["Contact MSI Resident Services. The replacement fee is not published.", "Changing your information is free and takes 4 to 6 weeks."],
          PE: [UNREAD],
          NL: ["Use the MCP replacement form. It is free."],
        }),
        without: ["No fixed address? We found no official rule for this. Ask your health plan.", ASK],
        sources: [
          link("Alberta: stand-alone health card", "https://www.alberta.ca/standalone-alberta-personal-health-card"),
          bcgov("B.C.: BC Services Card", "health/health-drug-coverage/msp/bc-residents/personal-health-identification/your-bc-services-card"),
          link("eHealth Saskatchewan: replace a health card", "https://www.ehealthsask.ca/residents/health-cards/update-or-replace-health-card"),
          link("Manitoba: replacement health card", "https://www.gov.mb.ca/health/mhsip/update-requests/replacement-card.html"),
          ontario("Ontario: replace your health card", "replace-cancel-or-change-information-your-health-card"),
          link("New Brunswick: Medicare card", "https://www2.gnb.ca/content/gnb/en/departments/health/DrugPlans/content/medicare/RenewalorReplacement.html"),
          link("Nova Scotia: apply for a health card", "https://www.novascotia.ca/apply-health-card"),
          link("Nova Scotia: update a health card", "https://www.novascotia.ca/update-your-health-card-information"),
          gnl("Newfoundland and Labrador: MCP questions", "hcs/faq/mcp/"),
        ],
      },
      {
        id: "medical-form", heading: "Medical form", kind: "doc",
        what: "A form a health professional fills in about your condition and how it limits you.",
        get: [
          "Check who the program says can fill it in.",
          "Ask the office about a fee before the visit.",
          "Bring the program’s own form.",
        ],
        cost: [
          "Disability Tax Credit (DTC): you pay any fee. You may be able to claim it as a medical expense.",
          "CPP disability: Service Canada pays up to $175 per medical form. You pay anything above that.",
          "Alberta AISH and ADAP: you pay the fee. On Income Support, it may be covered.",
          "Ontario Disability Support Program: the professional is paid for the forms. B.C. disability designation: they are paid through the Medical Services Plan.",
          "Other programs: ask who pays.",
        ],
        provinces: by({
          AB: ["Alberta Find a Provider (albertafindaprovider.ca) lists who is taking patients. Health Link: 811."],
          BC: ["Register with the Health Connect Registry. For help, call 8-1-1."],
          SK: ["We did not find a sign-up list on the official pages. HealthLine 811 gives health advice only."],
          MB: ["Family Doctor Finder: 204-786-7111 or 1-866-690-8260."],
          ON: ["Health Care Connect. You need your health card number. Phone 811."],
          QC: ["Join the waiting list with the Québec Family Doctor Finder (GAMF)."],
          NB: ["NB Health Link keeps a list. We could not confirm its phone number."],
          NS: ["Need a Family Practice Registry. No health card yet? Start by calling 811."],
          PE: [UNREAD],
          NL: ["Patient Connect NL: 1-833-913-4679. You can register without an MCP card."],
        }),
        provinceHeading: "Find a family doctor or nurse practitioner",
        without: [
          "A walk-in or online clinic may not fill in program forms. Ask before you book.",
          "CPP disability: already get disability benefits from an insurer or a provincial agency? Your medical professional can send their latest report straight to Service Canada.",
          ASK,
        ],
        sources: [
          canada("CRA: apply for the DTC", "revenue-agency/services/tax/individuals/segments/tax-credits-deductions-persons-disabilities/disability-tax-credit/how-apply-dtc.html"),
          canada("Service Canada: apply for CPP disability", "services/benefits/publicpensions/cpp-disability-benefit/apply.html"),
          CPP_PRO,
          link("Alberta: your guide to disability income assistance (PDF)", "https://open.alberta.ca/dataset/05e07999-8214-47b9-a1dd-e924e7aae4cf/resource/01099106-afdb-43ce-9b2b-daa778e74c7b/download/alss-your-guide-to-disability-income-assistance-2026-11.pdf"),
          ontario("Ontario: disability determination package", "ontario-disability-support-program-disability-determination-package"),
          bcgov("B.C.: disability designation policy", "governments/policies-for-government/bcea-policy-and-procedure-manual/pwd-designation-and-application/designation-application"),
          link("Alberta Find a Provider", "https://albertafindaprovider.ca/"),
          link("HealthLink BC: Health Connect Registry", "https://www.healthlinkbc.ca/find-care/health-connect-registry"),
          link("Saskatchewan: HealthLine 811", "https://www.saskatchewan.ca/residents/health/accessing-health-care-services/healthline"),
          link("Manitoba: Family Doctor Finder", "https://www.gov.mb.ca/health/familydoctorfinder/"),
          ontario("Ontario: Health Care Connect", "health-care-connect-find-family-doctor-or-nurse-practitioner"),
          link("Quebec: register with a family doctor", "https://www.quebec.ca/en/health/finding-a-resource/registering-with-a-family-doctor"),
          link("New Brunswick: NB Health Link", "https://www.gnb.ca/en/campaign/accessing-health-care-nb.html"),
          link("Nova Scotia Health: family practice registry", "https://www.nshealth.ca/clinics-programs-and-services/need-family-practice-registry"),
          gnl("Newfoundland and Labrador: Patient Connect questions (PDF)", "hcs/files/Frequently-Asked-Questions.pdf"),
        ],
      },
      {
        id: "bank-details", heading: "Bank account and direct deposit", kind: "doc",
        what: "Your account numbers, so a program can pay you by direct deposit, or statements from your account.",
        get: [
          "No account yet? Go to a bank branch with original ID, not copies.",
          "Option 1: one paper with your name and address, and one with your name and birth date.",
          "Option 2: one paper with your name and birth date, and a person who confirms who you are.",
          "Ask your bank how to get your direct deposit details. For CRA payments, use the CRA direct deposit page.",
        ],
        cost: [
          "A low-cost account has a monthly fee of $4 or less.",
          "Some people may get one with no monthly fee, such as people with the DTC, some social assistance or an RDSP, and seniors who get the GIS.",
        ],
        without: [
          "Recent benefit statements from the federal or provincial government can count as ID.",
          "You have the right to a personal account if you meet certain conditions.",
          "If a bank refuses to open one, it must tell you in writing.",
          "Ask the program if it can pay you another way, or accept another paper.",
        ],
        sources: [
          canada("Financial Consumer Agency: opening an account", "financial-consumer-agency/services/banking/opening-bank-account.html"),
          canada("Financial Consumer Agency: low-cost and no-cost accounts", "financial-consumer-agency/services/banking/bank-accounts/low-cost-no-cost.html"),
          canada("Financial Consumer Agency: your rights", "financial-consumer-agency/services/rights-responsibilities/rights-banking/accounts-rights-responsibilities.html"),
          canada("CRA: direct deposit", "revenue-agency/services/about-canada-revenue-agency-cra/direct-deposit.html"),
        ],
      },
      {
        id: "dtc-proof", heading: "Proof of Disability Tax Credit approval", kind: "doc",
        what: "The CRA’s notice of determination says whether your Disability Tax Credit (DTC) application was approved.",
        get: [
          "The CRA sends you the notice. With CRA email, you get a message when it is in your account.",
          "To check your status, open the Benefits and Credits page in your CRA account, under “Disability tax credit”.",
        ],
        without: [
          "Lost the notice? We did not find a way to reprint it. Call the CRA at 1-800-959-8281.",
          "Ask the program if it accepts your CRA account status instead.",
        ],
        links: [{ text: "Disability Tax Credit guide", guide: "dtc" }, { text: "CRA: 1-800-959-8281", url: "tel:18009598281" }],
        sources: [
          canada("CRA: your DTC decision", "revenue-agency/services/tax/individuals/segments/tax-credits-deductions-persons-disabilities/disability-tax-credit/cra-decision-dtc.html"),
          canada("CRA: check DTC status", "revenue-agency/services/tax/individuals/segments/tax-credits-deductions-persons-disabilities/disability-tax-credit/cra-review-dtc.html"),
        ],
      },
      {
        id: "helper-consent", heading: "Someone to act for you", kind: "doc",
        what: "Permission for another person to act or speak for you.",
        get: [
          "Taxes: authorize a representative with the CRA.",
          "CPP or Old Age Security: use form ISP1603, Consent to Communicate Information to an Authorized Person.",
          "Money and property: a power of attorney is a legal document that gives someone authority. Laws differ by province. Get legal advice.",
        ],
        without: ["Some programs have their own consent form. Ask the program which paper it needs."],
        links: [{ text: "Applying for someone else? See who can sign.", topic: "helping" }],
        sources: [
          canada("CRA: authorize a representative", "revenue-agency/services/tax/representative-authorization/overview.html"),
          canada("CRA: legal representatives", "revenue-agency/services/tax/representative-authorization/legal-representative.html"),
          link("Service Canada: form ISP1603", "https://catalogue.servicecanada.gc.ca/content/EForms/en/Detail.html?Form=ISP1603"),
          link("Federal power of attorney brochure, 2013 (PDF)", "https://www.canada.ca/content/dam/esdc-edsc/documents/corporate/seniors/forum/brochure_attorney.pdf"),
        ],
      },
    ],
  };

  const TOPICS = [{
    id: "aish-or-adap",
    title: "AISH or ADAP?",
    place: "Alberta",
    lead: "Two Alberta programs, one application. See how they differ.",
    updated: "2026-12",
    related: ["aish", "adap"],
    sections: [
      {
        id: "short-answer", heading: "Short answer", lead: true, kind: "text",
        body: [
          "AISH is for a severe disability that permanently prevents employment.",
          "ADAP is for a severe disability that makes employment much harder, all the time or on and off. It does not prevent employment.",
          "There is one application. Alberta decides which program.",
        ],
        more: { summary: "Alberta’s official wording", lines: [
          "AISH is for adults “with a severe disability that permanently prevents employment.”",
          "ADAP is for adults “with a severe disability that substantially impedes employment continuously or episodically.”",
          "For both, the disability is permanent or likely to last at least two years. All relevant treatment that could lessen it has been done, and no improvement is expected.",
        ] },
        sources: [PROGRAMS, CRITERIA],
      },
      {
        id: "side-by-side", lead: true, heading: "Side by side", kind: "table",
        columns: ["AISH", "ADAP"],
        rows: [
          { label: "Who the program is for", cells: ["A severe disability that permanently prevents employment.", "A severe disability that makes employment much harder but does not prevent it."] },
          { label: "Largest monthly living allowance", cells: ["$1,940 in 2026. $1,979 from January 1, 2027.", "$1,740 in 2026. $1,775 from January 1, 2027."] },
          { label: "Job earnings kept in full each month", cells: ["$350, single or with children.", "$700 if single. $1,100 with a dependent child."] },
          { label: "Job earnings above that", cells: ["Every dollar is taken off your payment.", "Taken off gradually."] },
          { label: "Work duties", cells: ["No duty to look for work or use job supports. You must use treatment that can lessen your impairment.", "Look for, accept and keep reasonable work, and use job supports. You must use treatment too."] },
          { label: "Asset limit, with your partner", cells: ["$100,000. Some things do not count, like your home and RDSP.", "$100,000. Some things do not count, like your home and RDSP."] },
          { label: "Health benefits while on it", cells: ["Drugs, dental, optical, diabetic supplies and ambulance.", "Drugs, dental, optical, diabetic supplies and ambulance."] },
          { label: "Canada Disability Benefit and your own CPP-D", cells: ["Both are taken off dollar for dollar. The Canada Disability Benefit is not taken off on the modified living allowance.", "Both are taken off dollar for dollar. The Canada Disability Benefit is not taken off on the modified living allowance."] },
          { label: "Appeal a medical refusal", cells: ["No.", "Yes. You can also appeal not being sent to the AISH medical panel."] },
        ],
        more: { summary: "Terms used in this table", lines: [
          "CPP-D is the Canada Pension Plan disability benefit.",
          "RDSP is a Registered Disability Savings Plan.",
          "The modified living allowance is for people in continuing care.",
          "First Nations people with status can get AISH or ADAP. Their health benefits come from the federal Non-Insured Health Benefits program instead.",
        ] },
        sources: [
          manual("Policy manual: living allowance", "benefits/core-benefits/living-allowance"),
          EMPLOYMENT, DUTIES,
          manual("Policy manual: assets", "assets/assets"),
          manual("Policy manual: pension income", "income/pension-income"),
          ab("Alberta: what you get", "aish-what-you-get"),
          APPEAL, APPLYING,
        ],
      },
      {
        id: "work-duties", heading: "Work duties on ADAP", kind: "list",
        body: ["Alberta says it is your responsibility to:"],
        items: [
          "Seek and accept reasonable employment.",
          "Not reduce or end reasonable employment.",
          "Take part in, or use, an employment support.",
          "Use treatment that can lessen your impairment. AISH asks this too.",
        ],
        more: { summary: "If you cannot find a job", lines: [
          "Alberta says: “If an ADAP client is unable to find a job after receiving employment supports, they will continue to receive their financial and health benefits.”",
        ] },
        sources: [DUTIES, ADAP],
      },
      {
        id: "moved", heading: "Were you moved from AISH to ADAP?", kind: "list",
        items: [
          "A transition benefit may be paid: $200 a month from August to December 2026, then $204 from January 1 to December 31, 2027.",
          "It is not paid on the modified living allowance.",
          "It is not paid if you lost ADAP eligibility after July 2, 2026 and later got it back.",
          "You can apply for AISH with a shorter form. A medical report is still needed.",
          "Alberta pays for one medical report. Get approval from your worker first. There is no time limit on this help.",
        ],
        more: { summary: "Who stayed on AISH automatically", lines: [
          "People with a severe and profound developmental disability, or eligible for or getting Persons with Developmental Disabilities services.",
          "People with palliative or terminal medical conditions.",
          "People living in continuing care homes.",
          "People 60 or older.",
        ] },
        sources: [
          manual("Policy manual: transition benefit", "benefits/personal-benefits/transition-benefit"),
          APPLYING,
          src("Alberta ADAP fact sheet (PDF)", "https://www.alberta.ca/system/files/alss-adap-fact-sheet.pdf"),
        ],
      },
      {
        id: "applying", heading: "Applying now", kind: "steps",
        items: [
          "Send one application. It covers both programs.",
          "Alberta checks general rules, then money, then medical.",
          "An adjudicator reads your medical information. They decide on ADAP or send your file to the AISH medical panel.",
          "The panel makes the final medical decision for AISH.",
        ],
        links: [
          { text: "Apply online", url: "https://dia.alberta.ca/main" },
          { text: "Help with the online application: 1-877-644-9992", url: "tel:18776449992" },
          { text: "In Edmonton: 780-644-9992", url: "tel:7806449992" },
        ],
        sources: [APPLY, APPLYING, ADAP, ADJUDICATION],
      },
      {
        id: "adap-reasons", heading: "When the guide places a file on ADAP", kind: "list",
        body: ["Alberta’s adjudication guide lists these. Any one of them means ADAP, not the AISH panel:"],
        items: [
          "You are working above the small amount of work AISH allows.",
          "Your condition does not meet AISH rules, for example it is not permanent.",
          "You have said you are willing to work.",
          "You have no proof of past participation in public or private employment services.",
        ],
        more: { summary: "What this means for your answers", lines: [
          "Answer every question truthfully. This list is here so you know how Alberta reads the file.",
        ] },
        sources: [ADJUDICATION],
      },
      {
        id: "disagree", heading: "If you disagree", kind: "list",
        body: ["Notify the Appeals Secretariat in writing within 30 days of notice of the decision and your right to appeal. You can ask for more time."],
        items: [
          "A medical refusal for AISH cannot be appealed.",
          "Moving your file from AISH to ADAP cannot be appealed.",
          "An ADAP medical refusal can be appealed to the Medical Appeal Panel.",
          "Not being sent to the AISH panel can be appealed there too.",
          "Many money and general eligibility decisions, for both programs, go to the Citizen’s Appeal Panel.",
          "Send new evidence before you file the appeal. The program cannot consider it while you appeal.",
          "If your application was denied, you have 12 months from notice of the first decision to send more information. You cannot do this while an appeal is underway. The same deadline applies if you withdraw your appeal. After that, you must apply again.",
        ],
        more: { summary: "Other limits and free help", lines: [
          "Decisions about work duties and other client responsibilities cannot be appealed.",
          "The Appeals Secretariat is neutral. It explains the process and can point you to organizations that may help. For toll free, dial 310-0000 first.",
          "The Advocate for Persons with Disabilities helps you find supports. The office cannot represent you at a court or tribunal hearing.",
        ] },
        links: [
          { text: "Appeals Secretariat, Edmonton: 780-427-2709", url: "tel:7804272709" },
          { text: "Appeals Secretariat, Calgary: 403-297-5636", url: "tel:4032975636" },
          { text: "Appeals Secretariat, Red Deer: 403-340-5531", url: "tel:4033405531" },
          { text: "Appeals Secretariat, Lethbridge: 403-381-5681", url: "tel:4033815681" },
          { text: "Advocate’s office: 1-800-272-8841", url: "tel:18002728841" },
        ],
        sources: [
          APPEAL,
          manual("Policy manual: appealing a decision", "appeals/appealing-a-decision"),
          manual("Policy manual: limits on appeal panels", "appeals/limits-to-the-appeal-panel-s-authority"),
          DUTIES,
          ab("Alberta: Appeals Secretariat contacts", "appeals-secretariat-forms-and-contacts"),
          ab("Alberta: appeal hearings", "adap-appeal-hearing"),
          ab("Alberta: Advocate for Persons with Disabilities", "advocate-persons-disabilities"),
        ],
      },
      {
        id: "work-or-leave", heading: "If you start working or leave", kind: "list",
        items: [
          "On AISH: earnings that cut your payment a lot, for a long time, may move you to ADAP.",
          "On ADAP: if your own earnings end your payment, Enduring Health Benefits can last to age 65. You must still live in Alberta, with $100,000 or less in non-exempt assets.",
          "Off less than 24 months, and not because your medical condition changed? Ask about rapid reinstatement.",
        ],
        more: { summary: "Coming back from Enduring Health Benefits", lines: [
          "Within two years after leaving ADAP, you can return without a new Disability Income Assistance medical report.",
        ] },
        sources: [
          EMPLOYMENT,
          manual("Policy manual: Enduring Health Benefits", "benefits/health-benefits/enduring-health-benefits"),
          manual("Policy manual: rapid reinstatement", "eligibility/rapid-reinstatement"),
        ],
      },
      {
        id: "unclear", heading: "Not clear or not published", kind: "list",
        items: [
          "Alberta says “significantly impedes” in some places and “substantially impedes” in others for ADAP.",
          "What earnings move someone from AISH to ADAP is not defined. One document says “may be moved”, another “will be moved”.",
          "If the AISH panel says no, official documents differ on whether ADAP is automatic.",
          "What happens to the transition benefit if you apply for AISH, or after 2027, is not published.",
          "How to ask to move from AISH to ADAP is not published.",
        ],
        sources: [
          ADAP, CRITERIA, EMPLOYMENT,
          src("Alberta benefits summary, July 2026 (PDF)", "https://manuals.alberta.ca/media/izhfb202/2026-07-02-aish-and-adap-financial-benefits-summary.pdf"),
          ADJUDICATION, APPLYING,
        ],
      },
    ],
  }, {
    id: "tax-time",
    title: "Tax-time checklist",
    place: "Canada-wide",
    lead: "For filing your 2026 tax return. This is not tax advice. A free tax clinic or the CRA can answer your questions.",
    updated: "2026-12",
    kickerKey: "topic.kickerChecklist",
    related: ["dtc", "medical-expense-tax-credit", "canada-caregiver-credit", "cdb-adult", "child-disability-benefit", "rdsp"],
    sections: [
      {
        id: "why-file", heading: "Why file, even with no income", kind: "list",
        body: ["Some payments depend on your tax return."],
        items: [
          "Canada Groceries and Essentials Benefit: it replaced the GST/HST credit in July 2026. File every year, even with no income.",
          "Canada Child Benefit: file even with no income or tax-exempt income. Payments stop if you do not. A spouse or partner files too.",
          "Child Disability Benefit: file on time every year, even with no income.",
          "Canada Disability Benefit: you must file to stay eligible. A spouse or partner files too. File by April 30.",
          "GIS, the income supplement paid with Old Age Security: file by April 30 so payments are not disrupted.",
          "RDSP: a child’s grant and bond amounts use the parents’ income from filed returns. From the year they turn 17, the beneficiary files every year.",
        ],
        more: { summary: "A proposed top-up", lines: [
          `${PROPOSED} A one-time 2027 supplement to the Canada Groceries and Essentials Benefit. Do not count on it.`,
          "Your 2026 return will set Canada Disability Benefit payments from July 2027.",
        ] },
        sources: [
          CGEB, CGEB_GET,
          cra("CRA: Canada Child Benefit payments", "revenue-agency/services/child-family-benefits/canada-child-benefit/get-payments.html"),
          cra("CRA: Child Disability Benefit", "revenue-agency/services/child-family-benefits/child-disability-benefit.html"),
          CDB_PAY,
          cra("Canada: GIS while you receive it", "services/benefits/publicpensions/old-age-security/guaranteed-income-supplement/while-receiving.html"),
          ind("CRA: RDSP grant and bond", "topics/registered-disability-savings-plan-rdsp/canada-disability-savings-grant-canada-disability-savings-bond.html"),
          cra("Department of Finance: grocery plan (proposed)", "department-finance/news/2026/11/government-of-canada-tables-plan-to-ease-grocery-costs-support-homeownership-and-encourage-new-home-construction.html"),
        ],
      },
      {
        id: "dates", heading: "Dates", kind: "list",
        items: [
          "April 30, 2027: file your 2026 return and pay any balance.",
          "End of February 2027: most tax slips should arrive.",
          "Self-employed: the last published filing date was June 15, 2026. The 2027 date is not published yet. Any balance is still due April 30, 2027.",
          "The date NETFILE opens for 2026 returns is not published yet.",
        ],
        sources: [
          cra("CRA: consultation that gives the April 30, 2027 date", "revenue-agency/corporate/about-canada-revenue-agency-cra/transparency-proactive-disclosure-canada-revenue-agency/consultations-engagement-canada-revenue-agency/may-2026-automatic-tax-filing-consultation.html"),
          ind("CRA: important dates", "topics/important-dates-individuals.html"),
          cra("CRA: when employers send slips", "revenue-agency/services/tax/businesses/topics/payroll/file-information-returns-slip-summaries/distribute-slips.html"),
          cra("CRA: NETFILE", "revenue-agency/services/e-services/digital-services-individuals/netfile-overview.html"),
        ],
      },
      {
        id: "gather", lead: true, heading: "What to gather", kind: "checklist", tick: true,
        body: ["Gather what applies to you. Box numbers come from 2025 return pages."],
        items: [
          { id: "t4a-p", text: "T4A(P): CPP or QPP payments, including disability (box 16)." },
          { id: "t4a-oas", text: "T4A(OAS): Old Age Security. The GIS supplement is in box 21." },
          { id: "t4a", text: "T4A: pensions and other income. RDSP income is in box 131." },
          { id: "t5007", text: "T5007: social assistance or workers’ compensation. For social assistance, if you lived with your spouse or common-law partner, the one with the higher net income reports all the payments. If your net incomes are the same, the person named on the slip reports them. This rule does not apply to workers’ compensation." },
          { id: "t4e", text: "T4E: Employment Insurance." },
          { id: "medical-receipts", text: "Medical receipts and prescriptions." },
          { id: "support-receipts", text: "Receipts for disability supports and home accessibility work." },
          { id: "dtc-notice", text: "Disability Tax Credit (DTC) notice of determination. It shows which years are approved." },
          { id: "last-assessment", text: "Your last notice of assessment." },
        ],
        more: { summary: "No slip for the Canada Disability Benefit", lines: [
          "No tax slip is issued for Canada Disability Benefit payments. They are not taxable.",
          "Social assistance and workers’ compensation are usually not taxed, but generally must be reported.",
        ] },
        sources: [
          ret("CRA: CPP and QPP benefits", "personal-income/line-114-cpp-qpp-benefits"),
          ret("CRA: GIS on your return", "personal-income/line-14600-net-federal-supplements"),
          ret("CRA: T4A slip", "tax-slips/understand-your-tax-slips/t4-slips/t4a-slip"),
          ret("CRA: T5007 slip", "tax-slips/statement-benefits-t5007"),
          ret("CRA: social assistance", "personal-income/line-145-social-assistance-payments"),
          ret("CRA: workers’ compensation", "personal-income/line-144-workers-compensation-benefits"),
          ret("CRA: Employment Insurance", "personal-income/line-11900-employment-insurance-other-benefits"),
          ret("CRA: medical expenses", "deductions-credits-expenses/lines-33099-33199-eligible-medical-expenses-you-claim-on-your-tax-return"),
          ret("CRA: home accessibility expenses", "deductions-credits-expenses/line-31285-home-accessibility-expenses"),
          ind("CRA: your DTC decision", `${DTC_PAGES}/cra-decision-dtc.html`),
          CDB_PAY, CLINICS,
        ],
      },
      {
        id: "ask-about", heading: "Disability items to ask about", kind: "table",
        rowHead: "Item",
        body: ["Ask a tax clinic or the CRA which apply to you. Line numbers come from the 2025 return."],
        columns: ["Line (2025 return)", "Who it applies to", "2026 amount"],
        rows: [
          { label: "Disability amount", cells: ["31600", "You, once the CRA approves your DTC application.", "$10,341 (2026). Supplement for children: up to $6,032 (2026)."] },
          { label: "Disability amount transfer", cells: ["31800 from a dependant. 32600 from a spouse or partner.", "Family who support the person with food, shelter or clothing.", "The part the person does not need."] },
          { label: "Canada caregiver credit", cells: ["30300, 30400, 30425, 30450, 30500", "People who support family with a mental or physical impairment.", "$2,740 (2026) for a spouse, eligible dependant or child under 18. Up to $8,773 (2026) for another dependant 18 or older."] },
          { label: "Medical expenses", cells: ["33099, 33199", "People who paid eligible medical costs.", "The part above $2,890 or 3% of net income, whichever is less (2026)."] },
          { label: "Refundable medical expense supplement", cells: ["45200", "Adults with work or self-employment income and lower family income, with a claim on line 21500 or 33200.", "Up to $1,534 (2026). The 2026 income cut-off is not published."] },
          { label: "Disability supports deduction", cells: ["21500", "Only the person with the disability, for work, school or grant-funded research.", "See the CRA page."] },
          { label: "Home accessibility expenses", cells: ["31285", "Certain people, for eligible home changes.", "Up to $20,000 of expenses (2026)."] },
        ],
        more: { summary: "Limits and past years", lines: [
          "If anyone claims full-time nursing home fees as a medical expense, no one can claim the disability amount for that person.",
          "You can claim the disability amount with only the attendant care wages part of those fees, up to the CRA’s limit.",
          "You may be able to claim the DTC for past years, up to 10 years.",
          "One expense cannot count as both a medical expense and a disability support. You can split it.",
          "Multigenerational home renovation tax credit: the 2026 maximum is not published.",
          `${PROPOSED} New rules for some medical expenses, starting with 2026. Keep receipts and prescriptions.`,
        ] },
        sources: [
          cra("CRA: 2026 indexed amounts", "revenue-agency/services/tax/individuals/frequently-asked-questions-individuals/adjustment-personal-income-tax-benefit-amounts.html"),
          ind("CRA: claiming the DTC", `${DTC_PAGES}/claiming-dtc.html`),
          ret("CRA: Canada caregiver credit", "deductions-credits-expenses/canada-caregiver-amount"),
          ret("CRA: medical expenses", "deductions-credits-expenses/lines-33099-33199-eligible-medical-expenses-you-claim-on-your-tax-return"),
          ret("CRA: nursing home and attendant care", "deductions-credits-expenses/lines-33099-33199-eligible-medical-expenses-you-claim-on-your-tax-return/attendant-care-care-a-facility"),
          ret("CRA: medical expense supplement", "deductions-credits-expenses/line-45200-refundable-medical-expense-supplement"),
          ret("CRA: disability supports deduction", "deductions-credits-expenses/line-21500-disability-supports-deduction"),
          ret("CRA: home accessibility expenses", "deductions-credits-expenses/line-31285-home-accessibility-expenses"),
          ret("CRA: multigenerational renovation credit", "deductions-credits-expenses/line-45355-mhrtc"),
          src("Budget 2026: tax measures", "https://budget.canada.ca/2026/report-rapport/tm-mf-en.html"),
        ],
      },
      {
        id: "dtc-return", heading: "The DTC and your return", kind: "list",
        items: [
          "Send your DTC application before you file, to avoid a possible delay.",
          "Use the digital form, online or by phone, or send the form by mail.",
          "Do not use “Submit documents” in your CRA account for DTC forms.",
          "You can apply yourself. You do not have to pay a company. A medical practitioner may charge a fee.",
        ],
        sources: [ind("CRA: Disability Tax Credit", `${DTC_PAGES}.html`), HOW_DTC],
      },
      {
        id: "free-help", heading: "Free help", kind: "list",
        items: [
          "Free tax clinics: for people with a modest income and a simple tax situation. Federal returns are done free.",
          "In Quebec: the Income Tax Assistance – Volunteer Program. A small fee may be charged for the Quebec return.",
          "SimpleFile Digital: a free CRA service for eligible people with lower income and a simple situation. No invitation needed.",
          "Tax software: with a modest income, most programs do a basic return for free.",
          "CRA letters and publications come in braille, large print, e-text and MP3. You can file in braille or large print.",
          "Someone can act for you. You authorize them with the CRA, and it lasts until it is cancelled or expires.",
        ],
        links: [
          { text: "Find a tax clinic", url: CLINICS.url },
          { text: "CRA: 1-800-959-8281", url: "tel:18009598281" },
          { text: "CRA TTY: 1-800-665-0354", url: "tel:18006650354" },
        ],
        more: { summary: "Clinic income limits and timing", lines: [
          "Suggested total family income limits: 1 person $40,000; 2 people $55,000; 3 $60,000; 4 $65,000; 5 $70,000; then $5,000 more for each person. The page names no tax year (read December 2026).",
          "Clinics can change these limits. Self-employment, rental income or capital gains may mean your return is not simple.",
          "A 2025 CRA tip said most clinics are open in March and April, and some all year.",
          "Bring photo ID, your Social Insurance Number, slips, receipts and your last notice of assessment if you have it.",
        ] },
        sources: [
          CLINICS,
          cra("CRA tax tip, 2025: free tax help", "revenue-agency/news/newsroom/tax-tips/tax-tips-2025/dont-miss-out-free-tax-help-you-may-eligible.html"),
          cra("CRA: SimpleFile", "services/taxes/income-tax/personal-income-tax/how-file/simplefile.html"),
          cra("CRA: tax software", "services/taxes/income-tax/personal-income-tax/how-file/tax-software/find-software.html"),
          RC4064,
          cra("CRA: authorize a representative", "revenue-agency/services/tax/representative-authorization/overview.html"),
        ],
      },
      {
        id: "prefilled", heading: "Pre-filled returns", kind: "list",
        items: [
          "Some people will get an email inviting them to use a pre-filled return, starting in March 2027.",
          "It is by invitation only. You must check and accept it.",
          "Automatic filing by the CRA is a small pilot. Do not wait for it. File as usual.",
        ],
        sources: [
          cra("CRA: pre-filled tax return", "services/taxes/income-tax/personal-income-tax/how-file/pre-filled-tax-return.html"),
          cra("CRA: automatic filing pilot", "revenue-agency/corporate/about-canada-revenue-agency-cra/commissioner-transition-2026/important-issues.html"),
        ],
      },
      {
        id: "after", heading: "After you file", kind: "list",
        items: [
          "You get a notice of assessment. It is in your CRA account once your return is processed.",
          "Keep it. Many local programs ask for it.",
          "A benefit year runs from July to June.",
        ],
        sources: [
          cra("CRA: notice of assessment", "services/taxes/income-tax/personal-income-tax/after-you-file/noa-nor.html"),
          cra("CRA: Child Disability Benefit (benefit year)", "revenue-agency/services/child-family-benefits/child-disability-benefit.html"),
        ],
      },
      {
        id: "quebec", heading: "If you live in Quebec", kind: "list",
        items: [
          "You file two returns: one with the CRA and one with Revenu Québec.",
          "Both are due April 30, 2027.",
          "We could not check Revenu Québec’s disability lines. Ask Revenu Québec or a tax clinic.",
        ],
        links: [{ text: "Revenu Québec", url: "https://www.revenuquebec.ca/" }],
        sources: [SETTLE],
      },
      {
        id: "scams", heading: "Spot a scam", kind: "list",
        body: ["The CRA will not:"],
        items: [
          "Send a refund or payment by e-transfer or text message.",
          "Demand or pressure you to pay right away by e-transfer, cryptocurrency, prepaid card or gift card.",
          "Threaten to arrest or deport you, or put you in prison.",
        ],
        more: { summary: "Check a caller and report a scam", lines: [
          "Do not call a number a caller gives you until you have checked it with the CRA yourself.",
        ] },
        links: [{ text: "Report CRA account fraud: 1-833-995-2336", url: "tel:18339952336" }],
        sources: [
          cra("CRA: recognize a scam", "revenue-agency/corporate/scams-fraud/recognize-scam.html"),
          cra("CRA: check who is contacting you", "revenue-agency/corporate/scams-fraud/verify-cra-contact.html"),
          cra("CRA: report a scam", "revenue-agency/corporate/scams-fraud/report-scam.html"),
        ],
      },
      {
        id: "provincial", heading: "Provincial credits we list", kind: "links",
        body: ["Our guides for some provincial tax credits. Open the one for your province."],
        links: [
          { text: "B.C.: home renovation credit for seniors and persons with disabilities", guide: "bc-home-reno-tax-credit" },
          { text: "B.C.: sales tax credit", guide: "bc-sales-tax-credit" },
          { text: "Manitoba: primary caregiver tax credit", guide: "mb-primary-caregiver-tax-credit" },
          { text: "New Brunswick: seniors’ home renovation credit", guide: "nb-seniors-home-renovation-credit" },
          { text: "Nova Scotia: poverty reduction credit", guide: "ns-poverty-reduction-credit" },
          { text: "Nova Scotia: affordable living tax credit", guide: "ns-affordable-living-tax-credit" },
          { text: "Saskatchewan: low-income tax credit", guide: "sk-low-income-tax-credit" },
          { text: "Quebec: solidarity tax credit", guide: "qc-credit-solidarite" },
          { text: "Quebec: caregiver tax credit", guide: "qc-credit-personne-aidante" },
          { text: "Quebec: home support tax credit for seniors", guide: "qc-credit-maintien-domicile" },
        ],
        sources: [CGEB],
      },
    ],
  }, {
    id: "dtc-changes",
    title: "Proposed changes to the disability tax credit",
    place: "Canada-wide",
    lead: "Not law yet. A bill in Parliament would change how some people apply. Today’s rules still apply.",
    updated: "2026-12",
    kickerKey: "topic.kickerGuide",
    related: ["dtc"],
    sections: [
      {
        id: "short", heading: "The short answer", lead: true, kind: "list",
        body: ["This is not law yet."],
        items: [
          "A bill in Parliament would make it simpler to apply with 44 listed conditions.",
          "It would also let more practitioners sign the form.",
          "Today’s rules still apply.",
          "You can apply now: the CRA takes applications at any time of the year.",
        ],
        status: "As of December 29, 2026, Bill C-43 passed second reading in the House on December 7 and is being studied by a committee. It still needs to pass the House and the Senate and get royal assent.",
        sources: [C43_STATUS, C43_TEXT, ind("CRA: how the CRA reviews your application", `${DTC_PAGES}/cra-review-dtc.html`)],
      },
      {
        id: "opens", heading: "What approval can open up", kind: "map",
        body: ["This part is about today’s rules."],
        start: "Approved for the Disability Tax Credit",
        needLabel: "You also need:",
        cards: [
          { guide: "cdb-adult", name: "Canada Disability Benefit", what: "A monthly payment for adults with a disability and lower income.", needs: ["To be 18 to 64", "To file your tax return", "To apply for it"] },
          { guide: "rdsp", name: "Registered Disability Savings Plan", what: "A savings account where the government may add grants and bonds.", needs: ["To be under 60 and live in Canada", "A Social Insurance Number", "To open a plan at a bank or credit union"] },
          { guide: "child-disability-benefit", name: "Child Disability Benefit", what: "A monthly amount for a family raising a child approved for the credit.", needs: ["A child under 18", "To get the Canada Child Benefit"] },
          { guide: "cwb-disability", name: "Canada Workers Benefit disability supplement", what: "A tax credit top-up for people who work and earn a lower income.", needs: ["Income from work", "A lower income", "To claim it on your tax return"] },
        ],
        after: "Approval does not sign you up for all of these. Each has its own rules, and some need a separate application.",
        sources: [
          ind("CRA: what the DTC is", `${DTC_PAGES}/about-dtc.html`),
          cra("Canada: Canada Disability Benefit", "services/benefits/disability/canada-disability-benefit.html"),
          src("Canada: Registered Disability Savings Plan", "https://www.canada.ca/en/employment-social-development/programs/disability/savings.html"),
          cra("CRA: Child Disability Benefit", "revenue-agency/services/child-family-benefits/child-disability-benefit.html"),
          ret("CRA: Canada Workers Benefit", "deductions-credits-expenses/line-45300-canada-workers-benefit-cwb"),
        ],
      },
      {
        id: "conditions", heading: "Proposed: a list of conditions", kind: "list",
        body: ["Not law yet."],
        items: [
          "For a listed condition, a practitioner would confirm the condition. They would not have to describe its effects on daily life.",
          "The eligibility rules themselves would not change.",
          "The CRA could still ask for more information.",
          "A condition that is not listed can still be approved, the usual way.",
          "This would apply to the 2026 and later tax years.",
        ],
        more: { summary: "The 44 listed conditions", items: DTC_CONDITIONS, lines: [] },
        sources: [C43_TEXT, C43_NOTES],
      },
      {
        id: "signers", heading: "Proposed: who could sign", kind: "table",
        rowHead: "Practitioner",
        body: ["Not law yet. The table shows only the practitioners whose role would change."],
        columns: ["Can sign for now", "Would be added"],
        rows: [
          { label: "Occupational therapist", cells: ["Walking, feeding, dressing", "Bowel or bladder functions"] },
          { label: "Physiotherapist", cells: ["Walking", "Feeding, dressing"] },
          { label: "Speech-language pathologist", cells: ["Speaking", "Feeding, hearing"] },
          { label: "Podiatrist", cells: ["Cannot sign now", "Walking"] },
        ],
        after: "Doctors and nurse practitioners can sign for all impairments, now and under the bill.",
        more: { summary: "When the additions would count", lines: [
          "These additions would count only for forms signed after the bill becomes law (royal assent).",
          "They would apply to the 2026 and later tax years.",
        ] },
        sources: [C43_TEXT, C43_NOTES, HOW_DTC],
      },
      {
        id: "guardian", heading: "Proposed: adults under a public guardian or trustee", kind: "list",
        body: ["Not law yet. An impairment in mental functions must markedly restrict a basic activity of daily living."],
        items: [
          "The public guardian or trustee must have legal authority to act for the adult and be responsible for filing the adult’s income tax return for that year.",
          "The guardian could certify that the person has a valid certificate of incapacity. A medical practitioner would not have to certify the impairment.",
          "The CRA could still ask for more information.",
        ],
        more: { summary: "Property managed under the Indian Act, and timing", lines: [
          "The bill also covers people whose property is administered under the Indian Act by Indigenous Services Canada or Crown-Indigenous Relations. The minister could certify in the same way.",
          "This would apply to the 2026 and later tax years.",
        ] },
        sources: [C43_TEXT, C43_NOTES],
      },
      {
        id: "in-effect", heading: "Already changed in 2026", kind: "list",
        body: ["These changes are in effect now. They are not part of the proposal above."],
        items: [
          "Since July 14, 2026, you cannot send an application through “Submit documents” in your CRA account. Use the digital form or mail.",
          "Since September 8, 2026, T2201 forms from before 2023 are not accepted.",
          "There is also a separate $150 payment for some people who get the Canada Disability Benefit, from fall 2026.",
        ],
        links: [{ text: "Canada Disability Benefit guide: who may get the $150", guide: "cdb-adult" }],
        sources: [
          HOW_DTC,
          cra("CRA tax tip: speed up your DTC application", "revenue-agency/news/newsroom/tax-tips/tax-tips-2026/help-speed-up-your-disability-tax-credit-application.html"),
          cra("Canada Disability Benefit: amount", "services/benefits/disability/canada-disability-benefit/amount.html"),
        ],
      },
      {
        id: "now", heading: "What you can do now", lead: true, kind: "steps",
        items: [
          "Check today’s rules in our Disability Tax Credit guide.",
          "Apply with the digital form, online or by phone (1-800-959-8281), or mail the paper form.",
          "Ask your practitioner about any fee first. You pay it. You may be able to claim it as a medical expense.",
          "Keep copies of what you send.",
        ],
        own: "Our advice: do not pay a company because of this bill. Nothing about it needs a paid helper.",
        more: { summary: "If you were refused before", lines: [
          "The bill is not law, so past decisions have not changed. Our Disability Tax Credit guide explains the current review options.",
        ] },
        links: [
          { text: "Disability Tax Credit guide", guide: "dtc" },
          { text: "CRA: 1-800-959-8281", url: "tel:18009598281" },
        ],
        sources: [HOW_DTC, ind("CRA: how the CRA reviews your application", `${DTC_PAGES}/cra-review-dtc.html`)],
      },
    ],
  }, WORKING, DOCUMENTS];
  // What the app needs before this file is loaded lives in topicIndex.js.
  TOPICS.forEach((topic) => Object.assign(topic, INDEX.META[topic.id]));

  // The app may open another topic before it ever requests the appeal routes.
  const appeals = () => typeof module === "object" && module.exports ? require("./appeals.js") : globalThis.AbilityFinderAppeals;
  const payments = () => typeof module === "object" && module.exports ? require("./payments.js") : globalThis.AbilityFinderPayments;
  const moving = () => typeof module === "object" && module.exports ? require("./moving.js") : globalThis.AbilityFinderMoving;
  const helping = () => typeof module === "object" && module.exports ? require("./helping.js") : globalThis.AbilityFinderHelping;
  function allTopics() {
    const extra = [appeals()?.topic, payments()?.topic, moving()?.topic, helping()?.topic].filter(Boolean);
    return [...TOPICS, ...extra.map(page => ({ ...page, ...INDEX.META[page.id] }))];
  }
  const topicById = id => allTopics().find(topic => topic.id === id) || null;
  // The only ids a saved tick may carry.
  const TICK_IDS = TOPICS.flatMap(topic => topic.sections.filter(s => s.tick).flatMap(s => s.items.map(item => item.id)));
  const inSeason = (topic, isoDay) => INDEX.inSeason(topic.season, isoDay);
  const escapeHtml = value => String(value).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

  /* opts: { sourcesLabel, linkAttrs (for https links), contentAttrs (e.g. ' lang="en"'),
     ticks (ticked item ids; given only by the app, the static page prints
     plain boxes), lang ("en"/"fr", for province names), province (the
     visitor's known province code),
     labels: { find, provinces, showAll, showMore } }

     A page with more than four entries starts with "Find what you need" and
     shows each entry as a closed card. Sections marked `lead` (the short
     answer, the next step) stay open. A known province comes first and open.
     topic.advice is our own guidance, shown first without official sources. */
  function renderSections(topic, opts = {}) {
    const e = escapeHtml;
    const ui = INDEX.ui;
    const content = opts.contentAttrs || "";
    const labels = { find: "Find what you need", provinces: "Jump to a province", showAll: "Show all provinces", showMore: "Show {n} more", ...opts.labels };
    const linkAttrs = url => (url.startsWith("https:") ? opts.linkAttrs || ' rel="noopener"' : "").trim();
    const link = (text, url) => `<a href="${e(url)}" ${linkAttrs(url)}>${e(text)}</a>`;
    // A phone number never breaks across two lines.
    const phones = text => e(text).replace(/\+?\d[\d-]{6,}\d/g, '<span class="t2-num">$&</span>');
    const row = x => x.guide ? ui.action({ href: `/guides/${e(x.guide)}`, title: e(x.text), attrs: `data-topic-guide="${e(x.guide)}"` })
      : x.topic ? ui.action({ href: `/guides/${e(x.topic)}`, title: e(x.text), attrs: `data-topic-open="${e(x.topic)}"` })
      : ui.action({ href: e(x.url), title: phones(x.text), icon: x.url.startsWith("tel:") ? "phone" : "list", attrs: linkAttrs(x.url) });
    const linkList = list => list && list.length ? ui.actions(list.map(row)) : "";
    // "Label: rest" is easier to scan with the label on its own line. The words do not change.
    const labelled = text => /^((?:B\.C\.|[^:.?!“"]){2,48}): (?![“"])(.+)$/.exec(text);
    const scan = text => { const m = labelled(text); return m ? `<strong class="t2-label">${e(m[1])}:</strong> <span class="t2-rest">${e(m[2])}</span>` : e(text); };
    const lines = list => list.map(line => `<p class="detail-about">${scan(line)}</p>`).join("");
    const listHtml = (items, listClass, tag = "ul") => {
      const full = list => `<${tag} class="${listClass}">${list.map(line => `<li>${scan(line)}</li>`).join("")}</${tag}>`;
      return items.length > 7 && tag === "ul" && listClass === "eligibility-list"
        ? `${full(items.slice(0, 5))}<details class="topic-more"><summary>${e(labels.showMore.replace("{n}", items.length - 5))}</summary>${full(items.slice(5))}</details>`
        : full(items);
    };
    // A list made only of "Label: rule" lines reads as two columns.
    const bullets = list => list.length > 1 && list.every(labelled)
      ? ui.pairs(list.map(line => labelled(line).slice(1).map(e)))
      : listHtml(list, "eligibility-list");
    const table = s => `<table class="topic-table" role="table" aria-labelledby="topic-h-${e(s.id)}"><thead role="rowgroup"><tr role="row"><th scope="col" role="columnheader"><span class="topic-vh">${e(s.rowHead || "Question")}</span></th>${s.columns.map(c => `<th scope="col" role="columnheader">${e(c)}</th>`).join("")}</tr></thead><tbody role="rowgroup">${s.rows.map(row => `<tr role="row"><th scope="row" role="rowheader">${e(row.label)}</th>${row.cells.map((cell, i) => `<td role="cell" data-col="${e(s.columns[i])}">${e(cell)}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
    const provinceNames = { AB: "Alberta", BC: "British Columbia", SK: "Saskatchewan", MB: "Manitoba", ON: "Ontario", QC: "Quebec", NB: "New Brunswick", NS: "Nova Scotia", PE: "Prince Edward Island", NL: "Newfoundland and Labrador" };
    /* kind "doc": what it is (the card's one-line description), how to get it,
       one line per province, cost and time, and what to do without it. A known
       province is open; the rest share an expander. */
    const provinceBlock = s => {
      if (!s.provinces) return "";
      const facts = list => `<dl class="topic-facts">${list.map(p => `<div><dt>${e(provinceNames[p.region])}</dt><dd>${lines(p.lines)}</dd></div>`).join("")}</dl>`;
      const own = s.provinces.find(p => p.region === opts.province);
      const rest = s.provinces.filter(p => p !== own);
      return `<h3 class="topic-sub">${e(s.provinceHeading || "By province")}</h3>${own ? `<details class="topic-more topic-prov topic-prov-own" open><summary>${e(provinceNames[own.region])}</summary>${lines(own.lines)}</details>` : ""}<details class="topic-more topic-prov"><summary>${e(own ? "Other provinces" : "Choose your province")}</summary>${facts(rest)}</details>`;
    };
    const docBody = (s, carded) => {
      const sub = (title, html) => `<h3 class="topic-sub">${title}</h3>${html}`;
      return `${carded ? "" : lines([s.what])}${sub("How to get it", listHtml(s.get, "guide-list", "ol"))}${provinceBlock(s)}${s.cost ? sub("Cost and time", bullets(s.cost)) : ""}${sub("If you do not have it", bullets(s.without))}`;
    };
    /* kind "map": a start box, then a real list of branches. The connectors are CSS borders. */
    const mapList = s => `<div class="topic-map"><p class="topic-map-start">${e(s.start)}</p><ul class="topic-map-list" role="list">${s.cards.map(c => `<li><div class="topic-map-card"><h3 class="topic-sub"><a href="/guides/${e(c.guide)}" data-topic-guide="${e(c.guide)}">${e(c.name)}</a></h3><p>${e(c.what)}</p><p class="topic-map-need">${e(s.needLabel)}</p><ul>${c.needs.map(line => `<li>${e(line)}</li>`).join("")}</ul></div></li>`).join("")}</ul></div>`;
    const factList = s => `<dl class="topic-facts">${s.rows.map(row => `<div><dt>${e(row.label)}</dt><dd>${lines(row.lines)}</dd></div>`).join("")}</dl>`;
    const known = topic.sections.find(s => s.region && s.region === opts.province);
    const regions = topic.sections.filter(s => s.region);
    const ordered = [...topic.sections];
    if (known) {
      ordered.splice(ordered.indexOf(known), 1);
      ordered.splice(ordered.indexOf(regions.find(s => s !== known)), 0, known);
    }
    const entries = [...(topic.advice ? [{ ...topic.advice, kind: "list", lead: true }] : []), ...(topic.introduction || []), ...ordered];
    const many = entries.length > 4;
    // Move and helper sections are already lists of their own rows.
    const isCard = s => !!s.region || (many && !s.lead && s.id !== "start" && !["moving", "helping", "appeals", "payments"].includes(s.kind));
    const regionName = s => s.regionName[opts.lang === "fr" ? "fr" : "en"];
    const langAttrs = s => s.lang ? ` lang="${e(s.lang)}"` : content;
    const findRow = s => ui.action({ href: `#topic-${e(s.id)}`, attrs: `data-topic-jump="topic-${e(s.id)}"`, title: s.region ? e(regionName(s)) : `<span${langAttrs(s)}>${e(s.heading)}</span>` });
    const picker = !regions.length ? "" : `<div class="topic-jump"><h3 class="topic-sub">${e(labels.provinces)}</h3>${ui.actions(ordered.filter(s => s.region).map(findRow))}${known ? `<button class="tool-btn" type="button" data-topic-show-all>${e(labels.showAll)}</button>` : ""}</div>`;
    const find = !many ? "" : `<nav class="t2-find" aria-labelledby="t2-find-h"><h2 class="guide-h" id="t2-find-h">${e(labels.find)}</h2>${ui.actions(entries.filter(s => !s.region).map(findRow))}${picker}</nav>`;
    const render = s => {
      const attrs = langAttrs(s);
      const carded = isCard(s);
      const tag = s.kind === "steps" ? "ol" : "ul";
      const listClass = s.kind === "steps" ? "guide-list" : s.kind === "checklist" ? "guide-list doc-list" : "eligibility-list";
      const itemText = item => typeof item === "string" ? item : item.text;
      const items = !s.items ? "" : s.tick && opts.ticks
        ? `<ul class="topic-ticks">${s.items.map(item => `<li><label><input type="checkbox" data-topic-tick="${e(item.id)}"${opts.ticks.includes(item.id) ? " checked" : ""}> <span>${scan(item.text)}</span></label></li>`).join("")}</ul>`
        : listHtml(s.items.map(itemText), listClass, tag);
      const sources = s.sources ? `<details class="topic-more topic-sources"><summary>${e(opts.sourcesLabel || "Official sources")}</summary><ul class="topic-links"${attrs}>${s.sources.map(x => `<li>${link(x.label, x.url)}</li>`).join("")}</ul></details>` : "";
      const more = s.more ? `<details class="topic-more"><summary>${e(s.more.summary)}</summary>${s.more.items ? listHtml(s.more.items, "eligibility-list t2-all") : ""}${lines(s.more.lines)}${linkList(s.more.links)}</details>` : "";
      // Moving sections carry their own sources, one list per card.
      const inner = s.kind === "moving" ? `<div${content}>${moving().sectionHtml(s, link, opts.lang)}</div>` : s.kind === "helping" ? `<div${content}>${helping().sectionHtml(s, link, opts.lang)}</div>` : s.kind === "appeals" || s.kind === "payments" ? `<div${attrs}>${(s.kind === "appeals" ? appeals() : payments()).cardsHtml(s, link, opts.lang)}</div>` : `<div${attrs}>${lines(s.body || [])}${items}${s.kind === "table" ? table(s) : s.kind === "facts" ? factList(s) : s.kind === "doc" ? docBody(s, carded) : s.kind === "map" ? mapList(s) : ""}${s.after ? lines([s.after]) : ""}${s.own ? lines([s.own]) : ""}${s.status ? `<p class="detail-about topic-status">${e(s.status)}</p>` : ""}${linkList(s.links)}${more}</div>${sources}`;
      const headingAttrs = ` id="topic-h-${e(s.id)}"${attrs}`;
      const cls = `topic-section${carded ? " t2-card" : " guide-block"}${s.region ? " topic-region" : ""}`;
      if (!carded) return `<section class="${cls}" id="topic-${e(s.id)}"><h2 class="guide-h"${headingAttrs}>${e(s.heading)}</h2>${inner}</section>`;
      const hint = s.kind === "doc" ? `<span${attrs}>${e(s.what)}</span>` : s.note ? `<span lang="en">${e(s.note)}</span>` : "";
      // guide-prefs.js and showTopicSection open .topic-region-body for links, #anchors and print.
      return `<section class="${cls}" id="topic-${e(s.id)}">${ui.more({ title: e(s.heading), heading: 2, headingAttrs, hint, body: inner, cls: "topic-region-body", open: s === known })}</section>`;
    };
    const html = [find, ...entries.map(render)].filter(Boolean);
    if (topic.tool) html.unshift(topic.tool(content));
    return html.join("\n");
  }

  return { get TOPICS() { return allTopics(); }, TICK_IDS, topicById, inSeason, renderSections };
});
