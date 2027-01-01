/* "After your Disability Tax Credit is approved": one topic page, as pure data.
   Facts and short extracts: research/2026-12-next/AFTER-DTC.md.
   Re-check after any new fee rule or appeal (section "companies"). */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.AbilityFinderAfterDtc = factory();
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const src = (label, url) => ({ label, url });
  const CRA = "https://www.canada.ca/en/revenue-agency/services";
  const DTC = `${CRA}/tax/individuals/segments/tax-credits-deductions-persons-disabilities/disability-tax-credit`;
  const LINES = `${CRA}/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses`;
  const CDB = "https://www.canada.ca/en/services/benefits/disability/canada-disability-benefit";

  const ABOUT = src("CRA: what the DTC is", `${DTC}/about-dtc.html`);
  const DECISION = src("CRA: your DTC decision", `${DTC}/cra-decision-dtc.html`);
  const CLAIMING = src("CRA: claiming the DTC", `${DTC}/claiming-dtc.html`);
  const REVIEW = src("CRA: how the CRA reviews your application", `${DTC}/cra-review-dtc.html`);
  const CHILD = src("CRA: Child Disability Benefit", `${CRA}/child-family-benefits/child-disability-benefit.html`);
  const PROMOTERS = src("CRA: questions about the company fee rules", `${DTC}/promoters-restrictions-regulation.html`);

  const topic = {
    id: "after-dtc",
    title: "After your Disability Tax Credit is approved",
    place: "Canada-wide",
    lead: "Approval is a first step, not a payment by itself. Here is what to check next. This is not tax advice.",
    updated: "2026-12",
    kickerKey: "topic.kickerGuide",
    related: ["dtc", "cdb-adult", "rdsp", "child-disability-benefit", "cwb-disability", "home-accessibility-tax-credit"],
    sections: [
      {
        id: "short", heading: "The short answer", lead: true, kind: "list",
        items: [
          "Approval does not send you money by itself. The Disability Tax Credit (DTC) lowers income tax.",
          "If the credit is more than the tax you owe, the CRA does not refund the rest.",
          "You claim it on your tax return. You may also be able to claim past years.",
          "A part you do not need may go to a family member who supports you.",
          "Approval may open other benefits. Some need their own application.",
        ],
        links: [
          { text: "Disability Tax Credit guide", guide: "dtc" },
          { text: "Tax-time checklist", topic: "tax-time" },
        ],
        sources: [ABOUT, CLAIMING],
      },
      {
        id: "notice", heading: "Read your notice and keep it", lead: true, kind: "checklist",
        body: ["The CRA’s decision letter is called a notice of determination."],
        items: [
          "Find the years it covers. The notice shows each year you are approved for.",
          "Look for an end date. No end date means you do not apply again unless the CRA asks.",
          "If there is an end date, you must apply again by then, or earlier if the CRA asks. You can apply at any time of the year to avoid a gap.",
          "Watch your notices of assessment. The CRA says it gives notice one year ahead, and again in the year it ends.",
          "Check your CRA account. Your DTC status is on the “Benefits and credits” page.",
          "Tell the CRA in writing if your condition improves and you no longer meet the rules.",
        ],
        own: "Our advice: keep the notice, a copy of your T2201 form and any letters together. Other programs may ask for proof.",
        links: [{ text: "Papers programs ask for", topic: "documents" }],
        sources: [DECISION, REVIEW],
      },
      {
        id: "past-years", heading: "Claim past years", kind: "list",
        body: ["You may be able to claim the credit for up to 10 past years. Only years on your notice count."],
        items: [
          "Automatic: the CRA changes past returns by itself only if the box for this was checked on the T2201 form.",
          "Who the box is for: the person with the disability, or their legal representative. For a child under 18, their legal guardian.",
          "Not automatic: a supporting family member’s past returns, or a credit claimed by more than one person. Send a request for each year.",
          "If the box was not checked: ask the CRA to change each return yourself, in one of the ways below.",
          "Time limit: no refund if you ask more than 10 calendar years after the end of the tax year. December 31, 2026 is the last day to ask for a 2016 refund. From January 1, 2027, the oldest tax year within the limit is 2017.",
          "No promise of a refund: it depends on the tax paid for each year.",
        ],
        more: {
          summary: "Three ways to ask for a change",
          items: [
            "CRA account: choose “Tax returns”, then “Change my return”. It does not work for 2015 or earlier.",
            "ReFILE: in certified tax software, for returns first filed with such software. It does not work for years before 2021.",
            "Mail: send form T1-ADJ or a letter to your tax centre. Send it apart from this year’s return.",
          ],
          lines: [
            "Wait for your notice of assessment before you ask. If you already sent a request, wait for the answer before you send another for that return.",
            "The CRA gives about 2 weeks online and 19 weeks by mail. Several returns, or older years, may take up to 31 weeks.",
            "Some returns can only be changed by mail, such as those from a year of bankruptcy.",
          ],
        },
        links: [
          { text: "CRA: change a tax return", url: "https://www.canada.ca/en/services/taxes/income-tax/personal-income-tax/after-you-file/change-return.html" },
          { text: "CRA: 1-800-959-8281", url: "tel:18009598281" },
        ],
        sources: [
          CLAIMING,
          src("CRA: changing a tax return", "https://www.canada.ca/en/services/taxes/income-tax/personal-income-tax/after-you-file/change-return.html"),
          src("CRA: form T2201, question 3 (text version)", "https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2201/t2201-23e.txt"),
        ],
      },
      {
        id: "transfer", heading: "Transfer the part you do not need", kind: "table", rowHead: "Who claims",
        body: ["Line numbers come from the 2025 return."],
        columns: ["Line", "Main conditions"],
        rows: [
          { label: "You", cells: ["31600", "You claim first, up to what lowers your tax."] },
          { label: "Spouse or common-law partner", cells: ["32600, with Schedule 2", "Not if you were apart for 90 days or more because the relationship broke down, and that time included December 31."] },
          { label: "Parent, child or other listed relative", cells: ["31800", "You relied on them for some or all of your food, shelter or clothing. Other conditions apply."] },
        ],
        after: "Was the person under 18 at the end of the year? There is an extra supplement for children. A parent who supports the child can claim the part the child does not need, on line 31800. Two supporters can sometimes split a claim. The total cannot be more than the maximum for that person. If your spouse or partner claims your disability amount on line 32600 or another non-refundable tax credit for you, another relative cannot claim the unused part. A claim for medical expenses alone does not block the transfer.",
        more: {
          summary: "Relatives who count, and limits",
          lines: [
            "Relatives: parent, grandparent, child, grandchild, brother, sister, aunt, uncle, niece or nephew. Your spouse’s or partner’s count too.",
            "If the supporter was not named on the T2201, they can send the CRA a signed letter. It must give details of the food, shelter or clothing they provide.",
            "If someone claims you as an eligible dependant on line 30400, only that person may claim the unused part.",
            "Special rules apply if someone pays child support, or pays for attendant care or care in a facility.",
          ],
        },
        sources: [
          CLAIMING,
          src("CRA: line 31800, transfer from a dependant", `${LINES}/line-31800-disability-amount-transferred-a-dependant.html`),
          src("CRA: line 32600, transfer from a spouse or partner", `${LINES}/line-32600-amounts-transferred-your-spouse-common-law-partner.html`),
          src("CRA: line 31600, amount for yourself", `${LINES}/line-31600-disability-amount-self.html`),
        ],
      },
      {
        id: "opens", heading: "Other benefits it may open", lead: true, kind: "table", rowHead: "Benefit",
        body: ["Each program has its own rules and decides for itself. Open a guide for the full list."],
        columns: ["You also need", "Do you apply?"],
        rows: [
          { label: "Canada Disability Benefit", cells: ["The age rule is 18 to 64. At 65 or older, you can still apply for back payments for eligible months up to the month you turned 65. You need to live in Canada for tax purposes, have an accepted status and file your 2025 federal tax return. Your spouse or common-law partner also needs to file, if you have one. The amount depends on family income.", "Yes, with Service Canada. You can apply up to 6 months before you turn 18, but it is not processed until you turn 18. Back payments may cover up to 24 months before Service Canada gets your application, never before June 2025."] },
          { label: "Registered Disability Savings Plan (RDSP)", cells: ["To live in Canada, have a Social Insurance Number and open the plan before December 31 of the year you turn 59.", "Yes, with a bank or other provider. Ask for the grant and bond too. They stop after the year you turn 49."] },
          { label: "Child Disability Benefit", cells: ["A child under 18 and the Canada Child Benefit. The amount depends on family income.", "No, if you already get the Canada Child Benefit for the child."] },
          { label: "Canada Workers Benefit disability supplement", cells: ["Income from work, and income under the limit.", "Claim it on your tax return, line 45300 and Schedule 6."] },
          { label: "Home accessibility tax credit", cells: ["Costs for lasting changes that make your home safer or easier to use.", "Claim it on your tax return, line 31285."] },
        ],
        after: "Child Disability Benefit, past years: the first time, the CRA works out the current benefit year and the two before it. For earlier years, write to your tax centre.",
        more: {
          summary: "RDSP: unused grants and bonds from past years",
          lines: [
            "You may carry forward up to 10 years of unused grants and bonds, until the end of the year you turn 49.",
            "Only years when you met the rules count, such as DTC approval and living in Canada.",
            "Yearly maximum with carry-forward: $10,500 in grants and $11,000 in bonds (CRA page read December 2026).",
            "Taking money out early can mean paying back grants and bonds.",
          ],
        },
        links: [
          { text: "Canada Disability Benefit", guide: "cdb-adult" },
          { text: "Registered Disability Savings Plan", guide: "rdsp" },
          { text: "Child Disability Benefit", guide: "child-disability-benefit" },
          { text: "Canada Workers Benefit disability supplement", guide: "cwb-disability" },
          { text: "Home accessibility tax credit", guide: "home-accessibility-tax-credit" },
        ],
        sources: [
          src("Canada Disability Benefit: who can get it", `${CDB}/eligibility.html`),
          src("Canada: who can open an RDSP", "https://www.canada.ca/en/employment-social-development/programs/disability/savings/apply.html"),
          src("CRA: RDSP grant and bond", `${CRA}/tax/individuals/topics/registered-disability-savings-plan-rdsp/canada-disability-savings-grant-canada-disability-savings-bond.html`),
          CHILD,
          src("CRA: who can get the Canada Workers Benefit", `${LINES}/line-45300-canada-workers-benefit-cwb/who-is-eligible.html`),
          src("CRA: how to claim the Canada Workers Benefit", `${LINES}/line-45300-canada-workers-benefit-cwb/how-to-claim.html`),
          src("CRA: home accessibility expenses", `${LINES}/line-31285-home-accessibility-expenses.html`),
        ],
      },
      {
        id: "local", heading: "Provincial and city programs that name the credit", kind: "links",
        body: [
          "These guides accept the DTC as one way in, or pay more because of it. Most have income or other rules too.",
          "Newfoundland and Labrador’s benefit needs no application, but you must file your taxes.",
        ],
        links: [
          { text: "Newfoundland and Labrador Disability Benefit", guide: "nl-disability-benefit" },
          { text: "Saskatchewan: Active Families Benefit", guide: "sk-active-families-benefit" },
          { text: "B.C.: home renovation tax credit", guide: "bc-home-reno-tax-credit" },
          { text: "B.C.: subsidized housing", guide: "bc-subsidized-housing" },
          { text: "Vancouver: Leisure Access Program", guide: "vancouver-leisure-access" },
          { text: "Surrey: Leisure Access Program", guide: "surrey-leisure-access" },
          { text: "Maple Ridge: Access Pass, Disability", guide: "maple-ridge-access-pass-disability" },
          { text: "Thunder Bay: Discount Lift Pass", guide: "thunder-bay-discount-lift-pass" },
        ],
        sources: [
          src("Newfoundland and Labrador: Disability Benefit", "https://www.gov.nl.ca/sswb/newfoundland-and-labrador-disability-benefit/"),
          src("Saskatchewan: Active Families Benefit", "https://www.saskatchewan.ca/residents/parks-culture-heritage-and-sport/sport-and-recreation/programs-and-supports/active-families-benefit"),
        ],
      },
      {
        id: "quebec", heading: "Si vous habitez au Québec", kind: "list", lang: "fr",
        note: "Quebec has its own credit and its own form.",
        body: ["Le Québec a son propre crédit. L’approbation de l’ARC ne fait pas la demande à votre place."],
        items: [
          "Demandez le montant pour déficience grave et prolongée dans votre déclaration du Québec, à la ligne 376.",
          "Formulaire : l’attestation de déficience TP-752.0.14. Selon notre fiche, une copie du T2201 fédéral suffit dans la plupart des cas.",
          "Années passées : nous n’avons pas pu lire la page de Revenu Québec. Demandez-lui comment faire modifier vos anciennes déclarations.",
        ],
        links: [
          { text: "Montant pour déficience grave et prolongée", guide: "qc-deficience-grave-prolongee" },
          { text: "Prime au travail adaptée", guide: "qc-prime-travail-adaptee" },
        ],
        sources: [
          src("Revenu Québec : montant pour déficience grave et prolongée", "https://www.revenuquebec.ca/fr/citoyens/credits-dimpot/montant-pour-deficience-grave-et-prolongee-des-fonctions-mentales-ou-physiques/"),
          src("ARC : le Québec a un formulaire distinct (question 4, en anglais)", `${DTC}/promoters-restrictions-regulation.html`),
        ],
      },
      {
        id: "money", heading: "If you get provincial assistance", kind: "table", rowHead: "Where",
        body: [
          "A refund for past years can be a large sum. These rules are about income tax refunds.",
          "Tell your program about the money, even if it is not counted. Ask your worker before you spend it.",
        ],
        columns: ["What the official page says"],
        rows: [
          { label: "Alberta: AISH and ADAP", cells: ["Not counted as income. Not counted as an asset for 12 months. After that, money you have not put in an exempt asset may count."] },
          { label: "B.C.: income and disability assistance", cells: ["Not counted as income or as an asset. Keep proof that the money came from a tax refund. Hardship assistance is different: it counts."] },
          { label: "Saskatchewan: Income Support (SIS)", cells: ["Not counted as income. You must still report it. When you apply, savings over $2,000 a person can count. Ask how a saved refund is treated."] },
          { label: "Saskatchewan: SAID", cells: ["On the list of exempt or partly exempt income. You must still report it. When you apply, savings over $2,000 a person can count."] },
          { label: "Ontario Works", cells: ["Not counted as income, but counted as an asset. We found no clear line for ODSP, so ask."] },
          { label: "Nova Scotia: income assistance", cells: ["Not counted as income. Ask how savings are treated."] },
          { label: "Prince Edward Island: social assistance", cells: ["Not counted as income up to a limit: $5,000 for a single person with no dependants. Other limits apply to families (policy revised April 2022). Ask how savings are treated."] },
          { label: "Newfoundland and Labrador: income support", cells: ["Not counted as income, for tax years from 2010 on. Savings that come from it are not counted as an asset either."] },
          { label: "Everywhere else", cells: ["We found no clear official line for Manitoba, New Brunswick or Quebec. We did not check the territories. Ask your worker."] },
        ],
        sources: [
          src("Alberta: income type table", "https://manuals.alberta.ca/dia-policy-manual/aish-adap-program-policy/income/income-type-exemption-table/"),
          src("Alberta: 12 month asset exemption", "https://manuals.alberta.ca/dia-policy-manual/aish-adap-program-policy/assets/temporary-exemption-of-assets/"),
          src("B.C.: income treatment", "https://www2.gov.bc.ca/gov/content/governments/policies-for-government/bcea-policy-and-procedure-manual/eligibility/income-treatment-and-exemptions"),
          src("B.C.: assets", "https://www2.gov.bc.ca/gov/content/governments/policies-for-government/bcea-policy-and-procedure-manual/eligibility/assets-and-exemptions"),
          src("Saskatchewan: SIS policy manual, September 2026", "https://publications.saskatchewan.ca/api/v1/products/101659/formats/112381/download"),
          src("Saskatchewan: SAID questions and answers", "https://publications.saskatchewan.ca/api/v1/products/104001/formats/115679/download"),
          src("Ontario Works directive 5.1", "https://www.ontario.ca/document/ontario-works-policy-directives/51-income-and-exemptions"),
          src("Nova Scotia: income assistance regulations", "https://novascotia.ca/just/regulations/regs/esiaregs.htm"),
          src("Prince Edward Island: income exemptions", "https://www.princeedwardisland.ca/sites/default/files/publications/4.4_income_exemptions.pdf"),
          src("Newfoundland and Labrador: liquid assets", "https://www.gov.nl.ca/sswb/policymanual/files/policymanual-pdf-is-assets-liquid.pdf"),
          src("Newfoundland and Labrador: exempt income", "https://www.gov.nl.ca/sswb/policymanual/files/policymanual-pdf-is-assess-exempt-income.pdf"),
        ],
      },
      {
        id: "help", heading: "Companies that charge, and if the CRA said no", lead: true, kind: "list",
        body: ["You do not need a company to claim past years. The CRA answers DTC questions by phone, and free tax clinics can help."],
        items: [
          "Fee limit: there is no federal limit in force now on what a company can charge for DTC help.",
          "Why: a $100 limit was made in 2021, but a court put it on hold. On December 7, 2026, the B.C. Supreme Court ruled that it has no force.",
          "What may change: we did not find whether there is an appeal. The government could also make a new rule.",
          "Refused, or only some years approved: you can ask for a review with new medical details, or file an objection.",
          "Objection deadline: 90 days from the date on the notice of determination. Asking for a review may not stop this deadline.",
        ],
        own: "Our advice: before you sign with a company, get the full fee in writing. Ask if it takes a share of your refund, and if it also charges for future years.",
        links: [
          { text: "If a program says no: reviews and appeals", topic: "appeals" },
          { text: "CRA: find a free tax clinic", url: `${CRA}/tax/individuals/community-volunteer-income-tax-program/need-a-hand-complete-your-tax-return.html` },
          { text: "CRA: 1-800-959-8281", url: "tel:18009598281" },
        ],
        sources: [
          PROMOTERS,
          src("B.C. Supreme Court: 2026 BCSC 2379", "https://www.bccourts.ca/jdb-txt/sc/26/23/2026BCSC2379.htm"),
          DECISION,
        ],
      },
    ],
  };

  return { topic };
});
