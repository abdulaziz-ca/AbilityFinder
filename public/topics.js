/* Topic pages: one plain-language page that compares or walks through something
   that spans several programs. TOPICS is pure data; renderSections() turns a
   topic into HTML for both the app and scripts/gen-guide-pages.js, so the two
   cannot drift. Content is English. Every section names an official source.

   Section: { id, heading, kind, sources: [{label, url}], body?: [line],
     more?: { summary, lines: [line] }, links?: [{text, url}] } plus, by kind:
     "text"                         body only
     "steps" | "checklist" | "list" items: [line]
     "table"                        columns: [name], rows: [{label, cells: [line]}]
     "links"                        links only */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.AbilityFinderTopics = factory();
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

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

  const TOPICS = [{
    id: "aish-or-adap",
    title: "AISH or ADAP?",
    place: "Alberta",
    lead: "Two Alberta programs, one application. See how they differ.",
    updated: "2026-12",
    related: ["aish", "adap"],
    guideLinks: ["aish", "adap"],
    linkText: { en: "AISH or ADAP? See the differences", fr: "AISH ou ADAP? Voir les différences" },
    sections: [
      {
        id: "short-answer", heading: "Short answer", kind: "text",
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
        id: "side-by-side", heading: "Side by side", kind: "table",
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
        body: ["You have 30 days from when you are told. You can ask for more time."],
        items: [
          "A medical refusal for AISH cannot be appealed.",
          "Moving your file from AISH to ADAP cannot be appealed.",
          "An ADAP medical refusal can be appealed to the Medical Appeal Panel.",
          "Not being sent to the AISH panel can be appealed there too.",
          "Many money and general eligibility decisions, for both programs, go to the Citizen’s Appeal Panel.",
          "Send new evidence before you file the appeal. After you file, the program does not consider it.",
          "You also have 12 months from the first decision to give more information without an appeal.",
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
    season: { from: "2027-01-01", to: "2027-04-30" },
    related: ["dtc", "medical-expense-tax-credit", "canada-caregiver-credit", "cdb-adult", "child-disability-benefit", "rdsp"],
    guideLinks: ["dtc", "medical-expense-tax-credit", "canada-caregiver-credit", "cdb-adult"],
    linkText: { en: "Filing your taxes? Open the tax-time checklist", fr: "Impôts : voir la liste à cocher (en anglais)" },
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
        id: "gather", heading: "What to gather", kind: "checklist", tick: true,
        body: ["Gather what applies to you. Box numbers come from 2025 return pages."],
        items: [
          { id: "t4a-p", text: "T4A(P): CPP or QPP payments, including disability (box 16)." },
          { id: "t4a-oas", text: "T4A(OAS): Old Age Security. The GIS supplement is in box 21." },
          { id: "t4a", text: "T4A: pensions and other income. RDSP income is in box 131." },
          { id: "t5007", text: "T5007: social assistance or workers’ compensation. Enter any T5007 you received." },
          { id: "t4e", text: "T4E: Employment Insurance." },
          { id: "medical-receipts", text: "Medical receipts and prescriptions." },
          { id: "support-receipts", text: "Receipts for disability supports and home accessibility work." },
          { id: "dtc-notice", text: "Disability Tax Credit (DTC) notice of determination. It shows which years are approved." },
          { id: "last-assessment", text: "Your last notice of assessment." },
        ],
        more: { summary: "No slip for the Canada Disability Benefit", lines: [
          "No tax slip is issued for Canada Disability Benefit payments. They are not taxable.",
          "Social assistance and workers’ compensation are usually not taxed, but you still report them.",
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
  }];

  const topicById = id => TOPICS.find(topic => topic.id === id) || null;
  // The only ids a saved tick may carry.
  const TICK_IDS = TOPICS.flatMap(topic => topic.sections.filter(s => s.tick).flatMap(s => s.items.map(item => item.id)));
  const inSeason = (topic, isoDay) => !!topic.season && isoDay >= topic.season.from && isoDay <= topic.season.to;
  const escapeHtml = value => String(value).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

  /* opts: { sourcesLabel, linkAttrs (for https links), contentAttrs (e.g. ' lang="en"'),
     linkClass, ticks (ticked item ids; given only by the app, the static page
     prints plain boxes) } */
  function renderSections(topic, opts = {}) {
    const e = escapeHtml;
    const content = opts.contentAttrs || "";
    const linkClass = opts.linkClass ? ` class="${opts.linkClass}"` : "";
    const link = (text, url) => `<a${linkClass} href="${e(url)}"${url.startsWith("https:") ? opts.linkAttrs || ' rel="noopener"' : ""}>${e(text)}</a>`;
    const anyLink = x => x.guide ? `<a${linkClass} href="/guides/${e(x.guide)}" data-topic-guide="${e(x.guide)}">${e(x.text)}</a>` : link(x.text, x.url);
    const lines = list => list.map(line => `<p class="detail-about">${e(line)}</p>`).join("");
    const table = s => `<table class="topic-table" role="table" aria-labelledby="topic-h-${e(s.id)}"><thead role="rowgroup"><tr role="row"><th scope="col" role="columnheader"><span class="topic-vh">${e(s.rowHead || "Question")}</span></th>${s.columns.map(c => `<th scope="col" role="columnheader">${e(c)}</th>`).join("")}</tr></thead><tbody role="rowgroup">${s.rows.map(row => `<tr role="row"><th scope="row" role="rowheader">${e(row.label)}</th>${row.cells.map((cell, i) => `<td role="cell" data-col="${e(s.columns[i])}">${e(cell)}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
    return topic.sections.map(s => {
      const tag = s.kind === "steps" ? "ol" : "ul";
      const listClass = s.kind === "steps" ? "guide-list" : s.kind === "checklist" ? "guide-list doc-list" : "eligibility-list";
      const itemText = item => typeof item === "string" ? item : item.text;
      const items = !s.items ? "" : s.tick && opts.ticks
        ? `<ul class="topic-ticks">${s.items.map(item => `<li><label><input type="checkbox" data-topic-tick="${e(item.id)}"${opts.ticks.includes(item.id) ? " checked" : ""}> <span>${e(item.text)}</span></label></li>`).join("")}</ul>`
        : `<${tag} class="${listClass}">${s.items.map(item => `<li>${e(itemText(item))}</li>`).join("")}</${tag}>`;
      return `<section class="guide-block topic-section" id="topic-${e(s.id)}"><h2 class="guide-h" id="topic-h-${e(s.id)}"${content}>${e(s.heading)}</h2><div${content}>${lines(s.body || [])}${items}${s.kind === "table" ? table(s) : ""}${s.links ? `<ul class="topic-links">${s.links.map(x => `<li>${anyLink(x)}</li>`).join("")}</ul>` : ""}${s.more ? `<details class="topic-more"><summary>${e(s.more.summary)}</summary>${lines(s.more.lines)}</details>` : ""}</div><details class="topic-more topic-sources"><summary>${e(opts.sourcesLabel || "Official sources")}</summary><ul class="topic-links"${content}>${s.sources.map(x => `<li>${link(x.label, x.url)}</li>`).join("")}</ul></details></section>`;
    }).join("\n");
  }

  return { TOPICS, TICK_IDS, topicById, inSeason, renderSections };
});
