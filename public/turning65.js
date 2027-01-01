/* Turning 65: what stops, what starts and what to ask. Facts and quotes:
   research/2026-12-next/TURNING-65.md. Pure data: renderSections() in
   topics.js draws it. Nothing is read, saved or sent. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.AbilityFinderTurning65 = factory();
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const from = base => (label, path) => ({ label, url: base + path });
  const src = from("");
  const pension = from("https://www.canada.ca/en/services/benefits/publicpensions/");
  const cra = from("https://www.canada.ca/en/revenue-agency/services/");
  const ab = from("https://www.alberta.ca/");
  const aish = from("https://manuals.alberta.ca/dia-policy-manual/aish-adap-program-policy/");
  const bc = from("https://www2.gov.bc.ca/gov/content/");
  const BC_POLICY = "governments/policies-for-government/bcea-policy-and-procedure-manual/";
  const sk = from("https://www.saskatchewan.ca/residents/");
  const mb = from("https://www.gov.mb.ca/");
  const on = from("https://www.ontario.ca/");
  const qc = from("https://www.mani.mess.gouv.qc.ca/");
  const ramq = from("https://www.ramq.gouv.qc.ca/fr/citoyens/");
  const nb = from("https://www.gnb.ca/en/");
  const pe = from("https://www.princeedwardisland.ca/en/information/");
  const nl = from("https://www.gov.nl.ca/");
  const guide = (text, id) => ({ text, guide: id });
  const tel = (text, number) => ({ text, url: `tel:${number}` });

  const OAS = pension("Old Age Security (OAS): overview", "old-age-security.html");
  const OAS_APPLY = pension("OAS: apply, delay or change your start date", "old-age-security/apply.html");
  const OAS_START = pension("OAS: when to start", "old-age-security/when-start.html");
  const OAS_WHILE = pension("OAS: receiving your pension", "old-age-security/while-receiving.html");
  const GIS_WHILE = pension("GIS: receiving your benefits", "old-age-security/guaranteed-income-supplement/while-receiving.html");
  const TOOLKIT = src("Government of Canada: OAS toolkit", "https://www.canada.ca/en/employment-social-development/programs/old-age-security/reports/oas-toolkit.html");
  const CPPD = pension("CPP disability: receiving your benefits", "cpp-disability-benefit/receive-benefits.html");
  const CDB = src("Canada Disability Benefit: eligibility", "https://www.canada.ca/en/services/benefits/disability/canada-disability-benefit/eligibility.html");
  const AB_SENIORS = ab("Alberta: seniors financial assistance", "seniors-financial-assistance");
  const ON_DRUGS = on("Ontario: prescription drug coverage", "page/get-coverage-prescription-drugs");
  const SK_DRUGS = sk("Saskatchewan: Seniors’ Drug Plan", "health/accessing-health-care-services/seniors-drug-plan");
  const NB_DRUGS = nb("New Brunswick: drug plans for seniors", "topic/health-wellness/nb-drug-plans/eligibility-prescription.html");
  const NS_DRUGS = src("Nova Scotia: Seniors’ Pharmacare", "https://www.novascotia.ca/apply-seniors-pharmacare-program");
  const MB_MANUAL = mb("Manitoba EIA manual: persons turning 65 (6.7.9)", "fs/eia_manual/sec6/6_7.html");

  const NB_MANUAL = src("New Brunswick policy manual: awaiting income", "https://www2.gnb.ca/content/gnb/en/departments/social_development/policy_manual/assets_and_income/content/awaiting_income.html");

  const ASK = "The page does not say. Ask your worker before your birthday.";
  const ASK_FR = "La page ne le dit pas. Demandez à votre agent avant votre anniversaire.";
  const LABELS = ["Disability income", "Medicine", "Dental care and equipment", "Seniors top-up"];
  const LABELS_FR = ["Aide financière et rente d’invalidité", "Médicaments", "Soins dentaires et appareils", "Supplément pour aînés"];

  // rows: one list of lines per label, in the order of LABELS.
  const province = (code, en, fr, rows, links, sources, extra = {}) => ({
    id: code.toLowerCase(), region: code, regionName: { en, fr }, heading: en, kind: "facts",
    rows: rows.map((lines, i) => ({ label: (extra.lang === "fr" ? LABELS_FR : LABELS)[i], lines })),
    links, sources, ...extra,
  });

  const topic = {
    id: "turning-65",
    title: "Turning 65: what changes",
    place: "Canada-wide",
    lead: "For disabled people getting close to 65, and the people helping them. What often stops, what often starts, and what to ask.",
    updated: "2026-12",
    kickerKey: "topic.kickerGuide",
    related: ["cpp-disability", "cdb-adult", "rdsp", "dtc"],
    sections: [
      {
        id: "short", heading: "The short answer", lead: true, kind: "list",
        body: ["At 65, much of your income support moves from disability programs to seniors’ programs."],
        items: [
          "CPP disability changes to a CPP retirement pension by itself. The new amount is lower.",
          "The Canada Disability Benefit is for ages 18 to 64. At 65 or older, you can still apply for back payments for eligible months up to the month you turn 65.",
          "Old Age Security (OAS) can start the month after you turn 65. Some people are signed up. Others must apply.",
          "Provincial disability income often stops or drops when OAS starts.",
          "Drug, dental and equipment coverage may change too. Some provinces sign you up. Others need a form.",
        ],
        sources: [CPPD, CDB, OAS, OAS_WHILE, MB_MANUAL, ON_DRUGS],
      },
      {
        id: "when", heading: "What happens when", lead: true, kind: "facts",
        rows: [
          { label: "About a year before", lines: [
            "Around your 64th birthday, Service Canada sends an OAS enrolment letter if it has your information.",
            "No letter one month after your 64th birthday? Contact Service Canada. You may need to apply.",
            "If the letter has a mistake, send the correction in writing before you turn 65.",
            "Alberta takes seniors’ benefit applications up to one year before your 65th birthday.",
          ] },
          { label: "About 6 months before", lines: [
            "If you must apply for OAS, applying 6 months or more ahead helps the first payment come on time.",
            "Alberta mails its seniors’ package 6 months before. Manitoba and New Brunswick have letters for people on assistance around this time.",
          ] },
          { label: "About 2 to 3 months before", lines: [
            "This is when several provinces deal with seniors’ drug coverage. See your province below.",
          ] },
          { label: "The month you turn 65", lines: [
            "CPP disability changes to a retirement pension. The post-retirement disability benefit stops.",
            "The Allowance and the Allowance for the Survivor stop at your 65th birthday.",
          ] },
          { label: "After", lines: [
            "The first OAS payment usually comes the month after you turn 65, or on the date in your decision letter.",
            "File your tax return by April 30 each year. Your GIS may be interrupted if you do not.",
          ] },
        ],
        sources: [OAS, OAS_APPLY, OAS_WHILE, GIS_WHILE, TOOLKIT, CPPD, AB_SENIORS, MB_MANUAL,
          NB_MANUAL, ON_DRUGS, NS_DRUGS, SK_DRUGS, NB_DRUGS],
      },
      {
        id: "stops", heading: "Federal disability benefits at 65", kind: "list",
        items: [
          "CPP disability: it changes to a CPP retirement pension automatically. Service Canada says the pension will be less than the disability benefit.",
          "CPP post-retirement disability benefit: it stops at 65. Your retirement pension continues.",
          "CPP children’s benefit: it may continue after your CPP disability changes, if the child still meets the rules. If you are 65 or older and the child stops attending school, it ends.",
          "Canada Disability Benefit: the age rule is 18 to 64. At 65 or older, you can still apply for back payments for eligible months up to the month you turn 65. You can apply up to 6 months before you turn 18, but it is not processed until you turn 18.",
        ],
        after: "Back payments for the Canada Disability Benefit cover up to 24 months before your application arrives, and never before June 2025.",
        links: [guide("CPP disability guide", "cpp-disability"), guide("Canada Disability Benefit guide", "cdb-adult")],
        sources: [CPPD, pension("CPP post-retirement disability benefit", "cpp/cpp-post-retirement-disability-benefit.html"), pension("CPP children’s benefit", "cpp/cpp-childrens-benefit.html"), CDB],
      },
      {
        id: "starts", heading: "OAS, GIS and the Allowance", kind: "list",
        body: [
          "OAS is a monthly pension. It does not depend on past work.",
          "GIS is the Guaranteed Income Supplement, a tax-free top-up for people on OAS with low income.",
        ],
        items: [
          "OAS: if you live in Canada, you usually need at least 10 years here since age 18. A pension agreement with another country may help you meet this rule. With less than 40 years in Canada, it may be a partial pension.",
          "GIS: you must get OAS, live in Canada and have low income. You usually cannot get GIS while sponsored. Exceptions apply if your sponsor has died, is in prison for more than 6 months, has been convicted of an offence against you or declares personal bankruptcy. The same exceptions apply to the Allowance and the Allowance for the Survivor.",
          "Signing up: Service Canada tries to enrol people in OAS and GIS. If your letter asks you to apply, you must apply. If you have OAS but never applied for GIS, check that you have it.",
          "Allowance, ages 60 to 64: for low income, when your spouse or partner gets OAS and can get GIS. You must apply.",
          "Allowance for the Survivor, ages 60 to 64: for low income, when your spouse or partner has died and you have no new partner. You must apply.",
          "Delaying OAS: each month adds 0.6%, up to 36% at age 70. You cannot get GIS while you delay. Your spouse or common-law partner cannot apply for the Allowance while you delay. Neither GIS nor the Allowance grows when you delay OAS.",
        ],
        after: "Delaying OAS can also end or block provincial help. Alberta and Newfoundland and Labrador say this clearly. In Alberta, a spouse or partner who delays can also end your seniors’ benefits. Ask your worker first.",
        status: "January to March 2027: the most OAS pays at ages 65 to 74 is $765.55 a month. The most GIS pays a single person is $1,143.46 a month, with yearly income under $23,208. Your amounts may be lower.",
        more: { summary: "If you lived in another country", lines: [
          "Canada has pension agreements with some countries. Time there may help you meet the 10-year rule. Ask Service Canada.",
        ] },
        links: [tel("Service Canada: 1-800-277-9914", "18002779914")],
        sources: [
          pension("OAS: eligibility", "old-age-security/eligibility.html"),
          pension("OAS: how much you could receive", "old-age-security/benefit-amount.html"),
          OAS_START, OAS_APPLY,
          pension("GIS: eligibility", "old-age-security/guaranteed-income-supplement/eligibility.html"),
          pension("GIS: apply", "old-age-security/guaranteed-income-supplement/apply.html"),
          pension("Allowance: eligibility", "old-age-security/guaranteed-income-supplement/allowance/eligibility.html"),
          pension("Allowance for the Survivor: eligibility", "old-age-security/guaranteed-income-supplement/allowance-survivor/eligibility.html"),
          pension("OAS and GIS: amounts, January to March 2027", "old-age-security/payments.html"),
          TOOLKIT,
        ],
      },
      {
        id: "savings", heading: "RDSP, taxes and dental care", kind: "list",
        items: [
          "RDSP payments: regular yearly payments must begin by the end of the year you turn 60. If yours becomes a specified disability savings plan, payments must start by the end of the calendar year after it last became one. Ask your bank or plan issuer if payments have not started on time.",
          "RDSP deposits: they end December 31 of the year you turn 59. Grants and bonds end earlier, in the year you turn 49.",
          "Disability Tax Credit: the CRA pages we read list no upper age limit.",
          "Age amount: a separate tax credit for people 65 or older on December 31. For the 2025 tax year, net income had to be under $105,709.",
          "Canadian Dental Care Plan: the page lists no age rule. You need adjusted family net income under $90,000. You and your spouse or common-law partner, if you have one, need to live in Canada for tax purposes and file Canadian tax returns. You generally need to have no access to private dental coverage. An exception applies if you retired, opted out of your pension plan’s dental coverage before December 11, 2023 and cannot opt back in. Other government dental benefits do not count as private coverage.",
        ],
        links: [guide("RDSP guide", "rdsp"), guide("Disability Tax Credit guide", "dtc")],
        sources: [
          cra("CRA guide RC4460: RDSP", "forms-publications/publications/rc4460/registered-disability-savings-plan.html"),
          cra("CRA: who is eligible for the DTC", "tax/individuals/segments/tax-credits-deductions-persons-disabilities/disability-tax-credit/eligible-dtc.html"),
          cra("CRA: age amount", "tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-30100-amount.html"),
          src("Canadian Dental Care Plan: who qualifies", "https://www.canada.ca/en/services/benefits/dental/dental-care-plan/qualify.html"),
        ],
      },
      {
        id: "ask", heading: "Questions to ask your worker", lead: true, kind: "checklist",
        body: ["Our guidance, not official rules."],
        items: [
          "What is the last month I will be paid?",
          "Is there a gap before my first OAS payment? What help is there?",
          "Do I need to apply for OAS, GIS or CPP? By when?",
          "What happens to my drug, dental and equipment coverage? From what date?",
          "Does my partner or child have health coverage through my program? What happens to it, and from what date?",
          "Is there a form for seniors’ coverage? Who sends it?",
          "You pay my rent or bills directly. When does that stop?",
          "I may not have 10 years in Canada. Can I stay on my program?",
          "Could back pay from OAS or CPP mean I owe money to the program?",
        ],
        own: "Our suggestion: ask before you cancel anything yourself. Wait until the new payment is confirmed in writing if you can. Still report every change you must report, including when a pension starts. Reporting on time helps you avoid a debt.",
        links: [{ text: "If a payment is late or wrong", topic: "payments" }, { text: "If a program says no", topic: "appeals" }],
        sources: [MB_MANUAL, OAS_APPLY],
      },

      province("AB", "Alberta", "Alberta", [
        ["AISH and ADAP are not for people who can get the OAS pension. The Allowance and the Allowance for the Survivor are not OAS pensions and do not by themselves block AISH or ADAP.", "If you delay OAS after 65, you cannot get AISH or ADAP. This also applies if a partner you live with delays OAS after 65.", "You do not have to apply for a CPP retirement pension before 65.", "Not in Canada long enough for OAS? The manual has an exception for some people. Ask your worker."],
        ["Coverage for Seniors: no premium. You pay 30% of each prescription, usually up to $35. Alberta usually adds it the month after you turn 65, if it has proof of your age.", "If you get a letter asking for proof of your age, send it right away."],
        ["Dental and Optical Assistance for Seniors: up to $5,000 every 5 years for listed dental work, and up to $230 every 3 years for glasses. It depends on income.", "Alberta Aids to Daily Living (AADL) continues after 65. Most items cost you 25%, up to $500 a family each year. If AISH or ADAP made you exempt, ask AADL what happens next."],
        ["Alberta Seniors Benefit: a monthly payment for lower incomes. It may start the month you turn 65. You must get OAS.", "If you or your spouse or partner delays OAS, you cannot get this benefit, Special Needs Assistance, or the seniors’ dental and optical help.", "One application covers these seniors’ programs. Alberta says it takes about 16 weeks."],
      ], [tel("Alberta Supports: 1-877-644-9992", "18776449992"), guide("Alberta Seniors Benefit guide", "ab-seniors-benefit"), guide("Seniors dental and optical guide", "ab-seniors-dental-optical")], [
        aish("AISH and ADAP manual: eligibility", "eligibility/eligibility-criteria-for-aish-and-adap/"),
        aish("AISH and ADAP manual: pension income", "income/pension-income/"),
        AB_SENIORS, ab("Alberta Seniors Benefit", "alberta-seniors-benefit"),
        ab("Alberta: seniors health benefits", "seniors-health-benefits"),
        ab("Coverage for Seniors", "coverage-for-seniors-program"),
        ab("Dental and Optical Assistance for Seniors", "dental-optical-assistance-seniors"),
        ab("AADL: cost sharing", "aadl-cost-sharing-of-benefits"),
      ]),

      province("BC", "British Columbia", "Colombie-Britannique", [
        ["Most people on disability assistance move to federal pensions at 65.", "From age 64, you must apply for OAS, GIS and the CPP retirement pension to start at 65, unless Service Canada enrols you.", "Assistance depends on your income, not your age. It may continue if you cannot get OAS, are waiting for it, or your pensions are less than your assistance."],
        ["Medical Services Only (MSO) may keep drug coverage with no deductible after you leave assistance at 65. Ask the ministry to check you for it."],
        ["MSO may also keep dental, optical, medical equipment and supplies.", "At 65 or older, you need a federal benefit such as OAS and GIS. If someone in your family unit is under 65, there is also an income test."],
        ["Senior’s Supplement: up to $99.30 a month for a single person and $220.50 for a couple (page updated December 2026). It is automatic once you get OAS and GIS and your income is low enough.", "Bus pass: no fee in the year you move to MSO. After that, $45 a year for low-income seniors."],
      ], [tel("Ministry: 1-866-866-0800", "18668660800"), guide("BC Disability Assistance guide", "bc-disability-assistance-pwd"), guide("BC Bus Pass guide", "bc-bus-pass")], [
        bc("BC policy: supports for seniors", `${BC_POLICY}supports-for-seniors`),
        bc("BC policy: pursuing income", `${BC_POLICY}eligibility/pursuing-income`),
        bc("BC: leaving disability assistance", "family-social-supports/services-for-people-with-disabilities/disability-assistance/leaving-disability-assistance"),
        bc("BC policy: Medical Services Only", `${BC_POLICY}health-supplements-and-programs/medical-services-only`),
        bc("BC: Senior’s Supplement", "family-social-supports/seniors/financial-legal-matters/income-security-programs/seniors-supplement"),
        bc("BC policy: bus pass", `${BC_POLICY}general-supplements-and-programs/bc-bus-pass-program`),
      ]),

      province("SK", "Saskatchewan", "Saskatchewan", [
        [`SAID, current page: ${ASK}`, "An older SAID manual (June 2018) says SAID ends when you start to get OAS. SAID rules changed on September 1, 2026, so ask if this still applies."],
        ["Seniors’ Drug Plan: $25 for each covered prescription. You must apply, and there is an income limit.", "You can apply up to 2 months before you turn 65. If you apply before your birthday and are approved, coverage starts the first day of your birthday month. If you apply later, it starts when your full application arrives.", "People on GIS can have a different deductible: $200 every 6 months, then 35% of the cost."],
        [`Your SAID dental and equipment coverage: ${ASK}`, "People on the Seniors Income Plan get one eye exam every 12 months and may borrow some low-cost devices."],
        ["Seniors Income Plan (SIP): up to $360 a month for a single person living at home (rates from July 2023). It is automatic if you get OAS and GIS, file your taxes and your income is low enough."],
      ], [tel("Seniors Income Plan: 1-800-667-7161", "18006677161"), tel("Drug Plan: 1-800-667-7581", "18006677581"), guide("SAID guide", "sk-said"), guide("Seniors’ Drug Plan guide", "sk-seniors-drug-plan"), guide("Seniors Income Plan guide", "sk-seniors-income-plan")], [
        sk("Saskatchewan: SAID", "family-and-social-support/people-with-disabilities/income-support-for-people-with-disabilities"),
        src("SAID policy manual, June 2018 (PDF)", "https://pubsaskdev.blob.core.windows.net/pubsask-prod/35930/35930-SAID-Policy-Manual.pdf"),
        SK_DRUGS,
        sk("Saskatchewan: Seniors Income Plan", "family-and-social-support/seniors-services/seniors-income-plan"),
        sk("Saskatchewan: health benefits with GIS and SIP", "health/prescription-drug-plans-and-health-coverage/extended-benefits-and-drug-plan/income-supplements"),
      ]),

      province("MB", "Manitoba", "Manitoba", [
        ["Employment and Income Assistance (EIA) may drop or stop at 65 when you can get OAS and GIS.", "EIA is automatically suspended the month after you first meet the rules for OAS and GIS. If your federal payments have not started, tell your EIA office. It may give short-term help until they start.", "Most people get a letter 6 months before. The manual says some people with disabilities may not, so do not wait for it.", `Manitoba Supports for Persons with Disabilities: ${ASK}`],
        ["We found no seniors-only drug plan on the pages we read. Manitoba Pharmacare is for any age, with a deductible based on family income."],
        [`EIA dental and equipment coverage: ${ASK}`, "EIA has a health-only category for people 65 and older. It looks at your real monthly health costs."],
        ["55 PLUS: up to $161.80 every 3 months for a single person. It is worked out for you once you get OAS. People on EIA cannot get it unless they receive only EIA health benefits."],
      ], [tel("55 PLUS: 1-877-587-6224", "18775876224"), guide("Manitoba Supports guide", "mb-supports-persons-disabilities"), guide("55 PLUS guide", "mb-55-plus")], [
        MB_MANUAL, mb("Manitoba EIA manual: people 65 and older (12.1)", "fs/eia_manual/12.html"),
        mb("Manitoba: money matters for seniors", "seniors/resources/financial-and-legal-matters.html"),
        mb("Manitoba Supports for Persons with Disabilities", "fs/manitobasupports/index.html"),
        mb("Manitoba Pharmacare", "health/pharmacare/index.html"), mb("55 PLUS", "fs/eia/55plus.html"),
      ]),

      province("ON", "Ontario", "Ontario", [
        ["ODSP requires you to apply for OAS when you turn 65. OAS is taken off ODSP dollar for dollar, so ODSP may stop.", "65 or older and cannot get OAS? You may get ODSP under a different rule, but you must reapply. ODSP can extend payments for up to 3 months while you do."],
        ["Ontario Drug Benefit: if you live in Ontario, you join automatically on the first day of the month after you turn 65. A letter comes about 3 months before. Fill prescriptions in Ontario and bring your Ontario health card.", "Most seniors pay the first $100 each program year, then up to $6.11 a prescription. With a low income, you can apply for the Seniors Co-Payment Program."],
        ["Extended Health Benefit: may help if OAS ends your ODSP and your health costs are high. Ask your ODSP office.", "Ontario Seniors Dental Care Program: free routine care for Ontario residents 65 or older. Annual net income must be $25,480 or less if single, or $42,290 or less combined for a couple. You must apply. You cannot have other dental benefits, including ODSP dental coverage. The Canadian Dental Care Plan is the exception.", "Assistive Devices Program: no age limit is listed. For many items it pays 75% of its approved price."],
        ["GAINS: up to $92 a month from July 2026 to June 2027. If you get OAS and GIS, you do not apply. File your taxes by April 30."],
      ], [tel("ServiceOntario, ODSP questions: 1-888-789-4199", "18887894199"), guide("ODSP guide", "odsp"), guide("Ontario Drug Benefit guide", "on-drug-benefit"), guide("Seniors dental guide", "on-seniors-dental"), guide("GAINS guide", "on-gains")], [
        on("ODSP directive 5.1: income", "document/ontario-disability-support-program-policy-directives-income-support/51-definition-and"),
        on("ODSP directive 7.1: extending income support", "document/ontario-disability-support-program-policy-directives-income-support/71-extension-income"),
        on("ODSP: eligibility", "page/ontario-disability-support-program-eligibility-income-support"),
        ON_DRUGS,
        on("ODSP: health and disability benefits", "page/ontario-disability-support-program-health-and-disability-benefits"),
        on("Ontario: dental care for seniors", "page/dental-care-seniors"),
        on("Ontario: Assistive Devices Program", "page/assistive-devices-program"),
        on("Ontario: GAINS", "page/guaranteed-annual-income-system-payments-seniors"),
      ]),

      province("QC", "Quebec", "Québec", [
        ["Rente d’invalidité du RRQ : elle prend fin à 65 ans. Vous recevez alors seulement votre rente de retraite, sans réduction. Le changement est automatique.", "Solidarité sociale : si vous pourriez avoir droit à la pension de la Sécurité de la vieillesse ou au Supplément de revenu garanti, vous devez les demander. Demandez comment ces montants comptent.", `Date de fin de la solidarité sociale ou du revenu de base : ${ASK_FR}`],
        ["Régime public d’assurance médicaments : à 65 ans, l’inscription est automatique. Si un régime privé vous est offert, vous devez faire un choix.", "C’est sans frais si vous recevez 94 % ou plus du Supplément de revenu garanti maximal."],
        [`Soins dentaires et carnet de réclamation : ${ASK_FR}`, "Optométrie : dès 65 ans, un examen complet de la vue par année est sans frais chez un optométriste participant."],
        ["Nous n’avons trouvé aucun supplément provincial qui commence à 65 ans. Le crédit d’impôt pour soutien aux aînés commence à 70 ans."],
      ], [tel("Services Québec : 1 877 767-8773", "18777678773"), guide("Guide : rente d’invalidité", "qc-rente-invalidite"), guide("Guide : solidarité sociale", "qc-solidarite-sociale"), guide("Guide : assurance médicaments", "qc-assurance-medicaments")], [
        src("Retraite Québec : rente d’invalidité", "https://www.retraitequebec.gouv.qc.ca/fr/citoyens/invalidite/prestations-invalidite-regime-rentes-quebec/rente-invalidite"),
        qc("Ministère : prestation de la Sécurité de la vieillesse", "?sujet=42782"),
        qc("Ministère : carnet de réclamation", "?sujet=177701"),
        ramq("RAMQ : régime public d’assurance médicaments", "assurance-medicaments/connaitre-conditions-admissibilite-regime-public"),
        ramq("RAMQ : services optométriques", "assurance-maladie/services-optometriques"),
        src("Programmes et services pour les aînés, édition 2025 (PDF)", "https://cdn-contenu.quebec.ca/cdn-contenu/services_quebec/Guide_Aines_FR_2025.pdf"),
      ], { heading: "Québec", lang: "fr", note: "This section is in French, like our Quebec guides." }),

      province("NB", "New Brunswick", "Nouveau-Brunswick", [
        ["Social assistance: a case manager sends a letter asking you to apply for OAS and GIS when you are within 6 months of the age.", "CPP can come sooner. The manual asks clients who can get a CPP pension from age 60 to apply, and counts it if they refuse.", `When social assistance stops: ${ASK}`, "Disability Support Program: it is for ages 19 to 64. Ask what replaces your supports."],
        ["Seniors plan (New Brunswick Prescription Drug Program): for people 65 or older on GIS with no other drug plan. The application package is mailed 60 days before you turn 65. You must send in the form.", "No GIS? You can apply for the New Brunswick Drug Plan, which is based on income."],
        [`Your Social Development dental and equipment coverage: ${ASK}`],
        ["Low-Income Seniors’ Benefit: $629 for 2026 if you live in New Brunswick and get GIS, the Allowance or the Allowance for the Survivor. If both spouses get GIS and live together, only one benefit is paid. You must apply. The listed deadline is December 31, 2026. After that date, ask when the next applications open."],
      ], [tel("Low-Income Seniors’ Benefit: 1-833-796-0944", "18337960944"), guide("Disability Support Program guide", "nb-disability-support-program"), guide("Prescription Drug Program guide", "nb-prescription-drug-program"), guide("Low-Income Seniors’ Benefit guide", "nb-low-income-seniors-benefit")], [
        NB_MANUAL,
        nb("New Brunswick: Disability Support Program", "topic/family-home-community/persons-with-disabilities/disability-support.html"),
        NB_DRUGS, nb("New Brunswick: 2026 Low-Income Seniors’ Benefit", "news/n-b.2026.04.applications-for-2026-low-income-seniors-benefit-now-available.html"),
      ]),

      province("NS", "Nova Scotia", "Nouvelle-Écosse", [
        ["Income assistance: you must apply for OAS and GIS, and for the CPP retirement pension if you still need assistance at 65. Tell your caseworker when you have applied.", "If OAS covers months you already got assistance for, you must pay that assistance back, up to the OAS amount.", `When income assistance stops: ${ASK}`],
        ["Seniors’ Pharmacare: you must apply. A package should come before your 65th birthday. You need a current Nova Scotia Health Card and no other drug coverage. There is a copayment and usually a yearly premium. The premium may be reduced or waived.", "On income assistance, you must apply 3 months before you turn 65. Your assistance drug coverage ends at 65. Your Seniors’ Pharmacare costs are counted when your assistance is worked out."],
        [`Your assistance dental and equipment coverage: ${ASK}`, "Seniors Community Wheelchair Loan Program: for people 65 or older with a long-term disability or illness."],
        ["We found no monthly provincial top-up on the pages we read.", "Seniors Care Grant: $750 a household for 2026 to 2027, for lower incomes. Only one person per household can apply. The listed deadline is December 31, 2026. Apply online by 4 pm that day or have your mailed application postmarked by that date. After that date, ask when the next applications open."],
      ], [guide("Seniors’ Pharmacare guide", "ns-seniors-pharmacare"), guide("Income assistance guide", "ns-income-assistance"), guide("Seniors Care Grant guide", "ns-seniors-care-grant"), guide("Wheelchair loan guide", "ns-seniors-wheelchair-loan")], [
        src("Nova Scotia income assistance policy manual (PDF)", "https://novascotia.ca/coms/employment/documents/ESIA_Program_Policy_Manual.pdf"),
        NS_DRUGS,
        src("Nova Scotia: Seniors Community Wheelchair Loan Program", "https://novascotia.ca/dhw/ccs/wheelchair-loan-program.asp"),
        src("Nova Scotia: Seniors Care Grant", "https://www.novascotia.ca/apply-help-household-healthcare-and-home-heating-costs-seniors-care-grant"),
      ]),

      province("PE", "Prince Edward Island", "Île-du-Prince-Édouard", [
        ["AccessAbility Supports: you must be under 65 when you apply. If you have a need that is not covered yet, ask before your birthday.", `Already in the program, including Assured Income: ${ASK}`],
        ["Seniors’ Drug Program: you are enrolled automatically at 65 if you live in PEI and have a valid PEI Health Card. You pay $8.25 plus $7.69 of the pharmacy fee for each covered prescription.", "The Generic Drug Program is for people under 65."],
        [`Your AccessAbility equipment and your dental coverage: ${ASK}`, "Seniors Hearing Aid Rebate Program: up to $6,000 a person, with income and asset checks."],
        ["We found no monthly provincial top-up on the pages we read."],
      ], [guide("AccessAbility Supports guide", "pe-accessability-supports"), guide("Seniors’ Drug Program guide", "pe-seniors-drug"), guide("Hearing aid rebate guide", "pe-seniors-hearing-aid")], [
        pe("PEI: AccessAbility Supports", "social-development-and-seniors/accessability-supports"),
        pe("PEI: Seniors’ Drug Program", "health-and-wellness/seniors-drug-program"),
        src("PEI: Generic Drug Program", "https://www.princeedwardisland.ca/en/service/apply-for-the-generic-drug-program"),
        pe("PEI: Seniors Hearing Aid Rebate Program", "social-development-and-seniors/seniors-hearing-aid-rebate-program"),
      ]),

      province("NL", "Newfoundland and Labrador", "Terre-Neuve-et-Labrador", [
        ["Income Support can pay one more month after the month you turn 65. It then stops by itself once OAS has started (policy revised June 2019).", "You must take OAS as soon as you can get it. You cannot delay it and stay on Income Support.", "Not enough years in Canada for OAS? Income Support may continue. Make sure your worker has this on file, or payments may stop."],
        ["65Plus Plan: for people who get both OAS and GIS. You do not apply. A card comes once Service Canada tells the province. You pay a dispensing fee of up to $6.", `Between your old drug card and the new one: ${ASK}`],
        ["The adult Dental Health Plan is for people on the Foundation Plan, which includes Income Support. Ask what you keep when Income Support stops.", `Medical equipment: ${ASK}`],
        ["NL Seniors’ Benefit: up to $1,882 a year from July 2026, paid in 4 parts, with family net income up to $46,550. You must be 64 or older by December 31 of the tax year. You do not apply. File your taxes."],
      ], [guide("Income Support guide", "nl-income-support"), guide("65Plus Plan guide", "nl-65plus-plan"), guide("NL Seniors’ Benefit guide", "nl-seniors-benefit")], [
        nl("NL policy manual: Income Support and OAS (PDF)", "sswb/policymanual/files/policymanual-pdf-is-assess-old-age-security.pdf"),
        nl("NL Prescription Drug Program: plans", "hcs/prescription/nlpdp-plan-overview/"),
        nl("NL guide to programs for seniors (PDF)", "sswb/files/Guide-to-Programs-and-Services-for-Seniors.pdf"),
        nl("NL Seniors’ Benefit", "fin/tax-programs-incentives/personal/income-supplement/"),
      ]),
    ],
  };

  return { topic };
});
