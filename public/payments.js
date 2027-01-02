/* Official help for late, wrong or repaid payments. The one source for the topic
   page, the guide blocks and the static pages. Facts and quotes:
   research/2026-12-payments/PAYMENTS.md. Appeal time limits are never written
   here: they are read from appeals.js. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory(require("./appeals.js"));
  else root.AbilityFinderPayments = factory(root.AbilityFinderAppeals);
})(typeof globalThis !== "undefined" ? globalThis : this, function (appeals) {
  "use strict";

  const { esc, regionSections } = appeals;
  const gov = "https://www.canada.ca/en/";
  const cra = `${gov}revenue-agency/services/`;
  const sc = `${gov}employment-social-development/corporate/contact/`;
  const ab = "https://www.alberta.ca/";
  const bcPolicy = "https://www2.gov.bc.ca/gov/content/governments/policies-for-government/bcea-policy-and-procedure-manual/";
  const bc = "https://www2.gov.bc.ca/gov/content/family-social-supports/income-assistance/";
  const sk = "https://www.saskatchewan.ca/residents/family-and-social-support/";
  const mb = "https://www.gov.mb.ca/fs/";
  const on = "https://www.ontario.ca/";
  const qc = "https://www.quebec.ca/";
  const qcAide = `${qc}famille-et-soutien-aux-personnes/programmes-assistance-sociale-aide-financiere/`;
  const qcDette = `${qc}gouvernement/ministeres-organismes/emploi-solidarite-sociale/rembourser-dette/`;
  const rq = "https://www.retraitequebec.gouv.qc.ca/fr/";
  const nb = "https://www2.gnb.ca/content/gnb/en/departments/social_development/policy_manual/intake_and_continuingeligibility0/content/";
  const ns = "https://novascotia.ca/coms/";
  const nl = "https://www.gov.nl.ca/sswb/";
  const pei = "https://www.princeedwardisland.ca/";

  const pages = {
    "launch-ei-sickness": ["Official payment instructions", "https://www.canada.ca/en/services/benefits/ei/ei-sickness/after-applying.html"],
    "launch-ei-caregiving": ["Official payment instructions", "https://www.canada.ca/en/services/benefits/ei/caregiving/after-applying.html"],
    "launch-ei-contact": ["Contact Service Canada about EI", "https://www.canada.ca/en/employment-social-development/corporate/contact/ei-individual.html"],

    "cal": ["Federal benefit payment dates", `${gov}services/benefits/calendar.html`],
    "lost": ["Lost or missing federal payments", `${gov}public-services-procurement/services/payments-to-from-government/frequently-asked-questions.html`],
    "cpp-contact": ["Contact Canada Pension Plan", `${sc}cpp.html`],
    "cppd": ["CPP disability: payments and what to report", `${gov}services/benefits/publicpensions/cpp-disability-benefit/receive-benefits.html`],
    "cpp-child": ["CPP children’s benefit", `${gov}services/benefits/publicpensions/cpp/cpp-childrens-benefit.html`],
    "esdc-repay": ["Repaying Service Canada", `${gov}employment-social-development/programs/ei/ei-list/overpayments/repayments.html`],
    "oas-contact": ["Contact Old Age Security", `${sc}oas.html`],
    "oas-while": ["While you receive Old Age Security", `${gov}services/benefits/publicpensions/old-age-security/while-receiving.html`],
    "cdb-pay": ["Canada Disability Benefit payments", `${gov}services/benefits/disability/canada-disability-benefit/payments.html`],
    "cdb-after": ["After you apply for the benefit", `${gov}services/benefits/disability/canada-disability-benefit/after-apply.html`],
    "cdb-contact": ["Contact the Canada Disability Benefit", `${gov}services/benefits/disability/canada-disability-benefit/contact.html`],
    "cdb-law": ["Regulations on repaying the benefit", "https://gazette.gc.ca/rp-pr/p2/2025/2025-03-12/html/sor-dors35-eng.html"],
    "cdb-law-2026": ["2026 change on interest", "https://gazette.gc.ca/rp-pr/p2/2026/2026-07-01/html/sor-dors123-eng.html"],
    "cra-dates": ["CRA benefit payment dates", `${cra}child-family-benefits/benefit-payment-dates.html`],
    "ccb-dates": ["Canada child benefit: payment missing", `${cra}child-family-benefits/canada-child-benefit/payment-dates.html`],
    "ccb-keep": ["Keep getting the child benefit", `${cra}child-family-benefits/canada-child-benefit/get-payments.html`],
    "cgeb-dates": ["Groceries and essentials benefit dates", `${cra}child-family-benefits/canada-groceries-essentials-benefit/payment-dates.html`],
    "cra-balance": ["Benefit overpayments", `${cra}child-family-benefits/balance-owing-benefits-overpayment.html`],
    "cra-dd": ["CRA direct deposit", `${cra}about-canada-revenue-agency-cra/direct-deposit/individuals.html`],
    "cra-moving": ["Change your address with the CRA", `${cra}tax/individuals/topics/about-your-tax-return/change-your-address.html`],
    "cra-cheque": ["Uncashed or lost CRA cheques", `${cra}uncashed-cheque.html`],
    "cra-remis": ["CRA remission reviews", `${cra}about-canada-revenue-agency-cra/complaints-disputes/remission/when-request-remission-review.html`],
    "cra-relief": ["CRA relief from penalties and interest", `${cra}about-canada-revenue-agency-cra/complaints-disputes/cancel-waive-penalties-interest/who-can-apply.html`],
    "cra-scam": ["CRA: recognize a scam", `${gov}revenue-agency/corporate/scams-fraud/recognize-scam.html`],
    "cra-verify": ["CRA: check a caller", `${gov}revenue-agency/corporate/scams-fraud/verify-cra-contact.html`],
    "gov-scam": ["Fraud and scams", `${gov}revenue-agency/campaigns/fraud-scams.html`],
    "cafc": ["Canadian Anti-Fraud Centre", "https://antifraudcentre-centreantifraude.ca/report-signalez-eng.htm"],

    "ab-dates": ["Alberta payment dates", `${ab}aish-adap-and-income-support-payment-dates`],
    "ab-holiday": ["Alberta holiday closure", `${ab}services-during-holiday-closure`],
    "ab-contact": ["Contact AISH and ADAP", `${ab}contact-aish-and-adap`],
    "ab-over": ["AISH and ADAP overpayments", `${ab}aish-overpayments`],
    "ab-report": ["Report a change to AISH or ADAP", `${ab}report-a-change-to-aish-or-adap`],
    "ab-guide": ["Guide to disability income assistance", "https://open.alberta.ca/dataset/05e07999-8214-47b9-a1dd-e924e7aae4cf/resource/01099106-afdb-43ce-9b2b-daa778e74c7b/download/alss-your-guide-to-disability-income-assistance-2026-11.pdf"],
    "ab-emerg": ["Emergency financial assistance", `${ab}emergency-financial-assistance`],
    "ab-is": ["Alberta Income Support", `${ab}income-support`],
    "ab-is-over": ["Income Support overpayments", `${ab}income-support-overpayments`],
    "ab-is-report": ["Income Support: report changes", `${ab}income-support-active-client-responsibilities`],
    "ab-is-notice": ["Income Support policy: notice of overpayment", "https://manuals.alberta.ca/income-and-employment-supports-policy-manual/income-support-program/etw-and-bfe-policy-procedures/13-overpayments-underpayments-debts-recovery/assessment-and-notification-of-an-overpayment/"],
    "ab-fscd": ["FSCD reimbursements", `${ab}fscd-hire-service-providers`],

    "bc-dates": ["B.C. payment dates", `${bc}payment-dates`],
    "bc-lost": ["Lost or stolen assistance cheques", `${bcPolicy}general-supplements-and-programs/replacement-of-lost-or-stolen-cheques`],
    "bc-access": ["Reach the B.C. ministry", `${bc}access-services`],
    "bc-recover": ["How B.C. recovers debts", `${bcPolicy}compliance-and-debt-management/recoveries`],
    "bc-crisis": ["Crisis supplement", `${bcPolicy}general-supplements-and-programs/crisis-supplement`],
    "bc-bank": ["B.C. direct deposit", `${bc}payment-dates/direct-deposit`],
    "bc-report": ["B.C. monthly reporting", `${bcPolicy}eligibility/monthly-reporting-requirements`],

    "sk-dates": ["Saskatchewan payment dates", `${sk}financial-help/payment-dates-for-social-services`],
    "sk-said": ["SAID program", `${sk}people-with-disabilities/income-support-for-people-with-disabilities`],
    "sk-handbook": ["SAID handbook", "https://pubsaskdev.blob.core.windows.net/pubsask-prod/84699/84699-SAID-Handbook.pdf"],
    "sk-sis": ["Saskatchewan Income Support", `${sk}financial-help/saskatchewan-income-support-sis`],
    "sk-sis-manual": ["Income Support policy manual", "https://publications.saskatchewan.ca/api/v1/products/101659/formats/112381/download"],

    "mb-eia": ["EIA payment dates and contacts", `${mb}eia/print,index.html`],
    "mb-lost": ["EIA lost or stolen payments", `${mb}eia_manual/sec6/print,6_12.html`],
    "mb-resp": ["EIA responsibilities", `${mb}eia/responsibilities.html`],
    "mb-over": ["EIA overpayment policy", `${mb}eia_manual/24.html`],
    "mb-emerg": ["EIA after-hours help", `${mb}eia/eia_general.html`],
    "mb-bank": ["EIA direct deposit form", `${mb}eia/pubs/direct_deposit_form1.pdf`],
    "mb-news": ["Manitoba Supports news", `${mb}manitobasupports/news-and-media/index.html`],
    "mb-contact": ["Contact Manitoba Supports", `${mb}manitobasupports/contact/index.html`],
    "mb-law": ["Manitoba Supports law", "https://web2.gov.mb.ca/laws/statutes/ccsm/d076.php?lang=en"],

    "on-odsp": ["ODSP program page", `${on}page/ontario-disability-support-program`],
    "on-ow": ["Ontario Works program page", `${on}page/ontario-works`],
    "on-odsp-over": ["ODSP overpayment policy", `${on}document/ontario-disability-support-program-policy-directives-income-support/111-recovery`],
    "on-ow-over": ["Ontario Works overpayment policy", `${on}document/ontario-works-policy-directives/93-recovery-overpayments`],
    "on-odsp-report": ["ODSP reporting changes", `${on}document/ontario-disability-support-program-policy-directives-income-support/31-reviewing`],
    "on-ow-report": ["Ontario Works reporting", `${on}document/ontario-works-policy-directives/91-reviewing-eligibility`],
    "on-rights": ["ODSP rights and responsibilities", `${on}page/rights-and-responsibilities-ontario-disability-support-program-clients-and-beneficiaries`],
    "on-ssah": ["Special Services at Home", `${on}page/special-services-home`],

    "qc-dates": ["Dates de versement de l’aide sociale", `${qcAide}montants-dates-versements-prestations/dates-versements-prestations`],
    "qc-change": ["Aviser d’un changement et nous joindre", `${qcAide}consulter-modifier-informations-dossier/aviser-changement-situation`],
    "qc-cheque": ["Remplacer un chèque du gouvernement", `${qc}finances-impots-et-taxes/cheque-gouvernement/verifier-encaisser-remplacer-cheque-ministere-finances`],
    "qc-bank": ["Dépôt direct", `${qcAide}consulter-modifier-informations-dossier/depot-direct`],
    "qc-rights": ["Droits et obligations", `${qcAide}droits-recours-obligations`],
    "qc-held": ["Retenues sur les prestations", `${qcDette}aide-financiere-toujours-versee`],
    "qc-agree": ["Entente de remboursement", `${qcDette}aide-financiere-plus-versee/prendre-entente`],
    "qc-law": ["Loi sur l’aide aux personnes et aux familles", "https://www.legisquebec.gouv.qc.ca/fr/document/lc/S-32.001"],
    "rq-af": ["Allocation famille", `${rq}citoyens/enfants/allocation-famille`],
    "rq-phone": ["Téléphones de Retraite Québec", `${rq}nous-joindre/Pages/telephone.aspx`],
    "rq-bank": ["Dépôt direct de Retraite Québec", `${rq}services-ligne-et-outils/depot-direct`],
    "rq-dates": ["Dates de paiement de Retraite Québec", `${rq}dates-de-paiement`],
    "rq-inv": ["Rente d’invalidité", `${rq}citoyens/invalidite/prestations-invalidite-regime-rentes-quebec/rente-invalidite`],
    "rq-law": ["Loi sur le régime de rentes du Québec", "https://www.legisquebec.gouv.qc.ca/fr/document/lc/R-9"],

    "nb-pay": ["New Brunswick payment methods", `${nb}payment_methods.html`],
    "nb-lost": ["Lost or stolen cheques", `${nb}lost_stolen.html`],
    "nb-over": ["Overpayments", `${nb}overpayments.html`],
    "nb-bank": ["Direct deposit", "https://www2.gnb.ca/content/dam/gnb/Departments/sd-ds/pdf/SocialAssistance/DirectDeposit-e.pdf"],
    "nb-reg": ["Family income security regulation", "https://laws.gnb.ca/en/pdf/cr/95-61.pdf"],

    "ns-faq": ["Income Assistance questions", `${ns}employment/documents/ESIA-FAQ.pdf`],
    "ns-clients": ["Income Assistance dates and contacts", `${ns}employment/income_assistance/information-for-clients.html`],
    "ns-manual": ["Income Assistance policy manual", `${ns}employment/documents/ESIA_Program_Policy_Manual.pdf`],
    "ns-regs": ["Income Assistance regulations", "https://novascotia.ca/just/regulations/regs/esiaregs.htm"],
    "ns-bank": ["Direct deposit", `${ns}employment/income_assistance/direct-deposit.html`],
    "ns-dsp": ["Disability Support Program policy", `${ns}disabilities/documents/Disability_Support_Program_Policies.pdf`],

    "pe-handbook": ["Social Assistance handbook (2022)", `${pei}sites/default/files/publications/dpcec-3265_social_assistance_handbook_2022_-_5.5x8.5_-_digital.pdf`],
    "pe-web": ["Social Assistance program", `${pei}en/information/social-development-and-seniors/social-assistance-program`],
    "pe-regs": ["Social Assistance regulations", `${pei}sites/default/files/legislation/s04-3g-social_assistance_act_regulations.pdf`],
    "pe-aas": ["AccessAbility Supports booklet", `${pei}sites/default/files/publications/aasbooklet.pdf`],
    "pe-law": ["Supports law on amounts owed", "https://docs.assembly.pe.ca/download/dms?objectId=3022b878-2bf6-4c7f-ba3d-052eb4ab3189&fileName=chapter-35.pdf"],

    "nl-faq": ["Income Support questions", `${nl}income-support/faq/incomesupportfaq/`],
    "nl-replace": ["Replacement cheques policy", `${nl}policymanual/files/policymanual-pdf-is-admin-replacement-cheques.pdf`],
    "nl-paym": ["Payment methods policy", `${nl}policymanual/files/policymanual-pdf-is-admin-paymentmethods.pdf`],
    "nl-over": ["Overpayments policy", `${nl}policymanual/files/policymanual-pdf-is-uor-overpayments.pdf`],
    "nl-regs": ["Income Support regulations", "https://www.assembly.nl.ca/legislation/sr/regulations/rc040144.htm"],
    "nl-db": ["NL Disability Benefit (CRA)", `${cra}child-family-benefits/provincial-territorial-programs/province-newfoundland-labrador.html`],

    "launch-yt-sa": ["Yukon social assistance", "https://yukon.ca/en/legal-and-social-supports/supports-adults-and-seniors/apply-social-assistance"],
    "launch-yt-ysis": ["Yukon Seniors Income Supplement", "https://yukon.ca/en/legal-and-social-supports/supports-adults-and-seniors/apply-low-income-seniors-income-supplement"],
    "launch-yt-pug": ["Yukon Pioneer Utility Grant", "https://yukon.ca/en/pioneer-utility-grant"],
    "launch-nu-ia": ["Nunavut Income Assistance", "https://www.gov.nu.ca/en/social-supports/income-assistance-program"],
    "launch-nu-scsb": ["Nunavut Senior Citizen Supplementary Benefit", "https://www.gov.nu.ca/en/social-supports/senior-citizen-supplementary-benefit-scsb"],
    "launch-nt-ia": ["NWT Income Assistance", "https://gnwt.ca/family-and-social-supports/income-security/income-assistance-program"],
    "launch-nt-iaspd": ["NWT Income Assistance for Seniors and Persons with Disabilities", "https://gnwt.ca/family-and-social-supports/income-support/income-assistance-seniors-and-persons-disabilities"],
    "launch-nt-ia-policy": ["Income Assistance policy manual", "https://gnwt.ca/sites/default/files/legacy_ece/resources/ia_policy_manual_-_june_2025_0.pdf"],
    "launch-nt-iaspd-policy": ["Seniors and Persons with Disabilities policy manual", "https://gnwt.ca/sites/default/files/legacy_ece/resources/iaspd_program_policy_manual_-_june_2025_0.pdf"],
    "launch-nt-ia-appeals": ["Social Assistance Appeals Regulations", "https://gnwt.ca/sites/default/files/legacy_justice/files/legislation/social-assistance/social-assistance.r4.pdf"],
    "launch-nt-senior": ["NWT Senior Citizen Supplementary Benefit", "https://gnwt.ca/family-and-social-supports/income-security/nwt-senior-citizen-supplementary-benefit"],
    "launch-nt-senior-act": ["NWT Senior Citizens Benefits Act", "https://gnwt.ca/sites/default/files/legacy_justice/files/legislation/senior-citizens-benefits/senior-citizens-benefits.a.pdf"],
    "launch-nt-heat": ["NWT Senior Home Heating Subsidy", "https://gnwt.ca/family-and-social-supports/income-security/senior-home-heating-subsidy"],
    "launch-nt-heat-policy": ["Senior Home Heating Subsidy policy manual", "https://gnwt.ca/sites/default/files/documents/Senior%20Home%20Heating%20Subsidy%20Policy%20Manual.pdf"],
    "launch-nt-child": ["Northwest Territories child benefit (CRA)", `${cra}child-family-benefits/provincial-territorial-programs/northwest-territories.html`],
    "launch-nt-housing": ["Canada-NWT Housing Benefit", "https://gnwt.ca/housing-tenancy-and-land/residential-tenancies-and-rental-agreements/canada-nwt-housing-benefit-cnhb"],
    "launch-nt-housing-form": ["Canada-NWT Housing Benefit application form", "https://gnwt.ca/sites/default/files/documents/CNHB%20Application%20Form%20Fillable.pdf"],
    "launch-nu-ia-act": ["Nunavut Income Assistance Act", "https://www.nunavutlegislation.ca/en/consolidated-law/income-assistance-act-consolidation"],
    "launch-nu-ia-regs": ["Nunavut Income Assistance Regulations", "https://www.nunavutlegislation.ca/en/consolidated-law/income-assistance-regulations-consolidation"],
    "launch-nu-ia-2023": ["2023 amendments to the Income Assistance Regulations", "https://www.nunavutlegislation.ca/en/regulation/r-006-2023-income-assistance-regulations-amendment"],
    "launch-nu-ia-2026": ["2026 amendments to the Income Assistance Regulations", "https://www.nunavutlegislation.ca/en/regulation/r-009-2026-income-assistance-regulations-amendment"],
    "launch-nu-senior-act": ["Nunavut Senior Citizens Benefits Act", "https://www.nunavutlegislation.ca/en/consolidated-law/senior-citizens-benefits-act-consolidation"],
    "launch-nu-senior-2019": ["2019 amendments to the Senior Citizens Benefits Act", "https://www.nunavutlegislation.ca/en/media/1589"],
    "launch-nu-legislation": ["Nunavut Legislation Act", "https://www.nunavutlegislation.ca/en/statutes/legislation-act-c15"],
    "launch-nu-child": ["Nunavut child benefit (CRA)", `${cra}child-family-benefits/provincial-territorial-programs/nunavut.html`],
  };

  const NOT_PUBLISHED = {
    en: "The pages we read give no waiting time. Call if it has not come on the payment day.",
    fr: "Les pages consultées ne disent pas combien de temps attendre. Appelez si le paiement n’est pas arrivé le jour prévu.",
  };
  const ASK = {
    en: "Ask the office whether you can challenge it, and by when. Go by the date on your letter.",
    fr: "Demandez au bureau si vous pouvez le contester, et avant quelle date. Fiez-vous à la date sur votre lettre.",
  };
  const NO_METHOD = {
    en: "The pages we read do not explain how it is paid back. Ask the office.",
    fr: "Les pages consultées ne disent pas comment il faut rembourser. Demandez au bureau.",
  };

  const tel = (label, number, source) => ({ label, number, source });
  const block = (source, ...text) => ({ source, text });
  const routes = [];
  /* late.wait is null when no wait is published; **...** marks the waiting time.
     disagree: { ask: true } or { appeal: appeals.js key }, with optional own text. */
  function route(region, key, name, ids, refs, data) {
    const sources = refs.split(" ").map(id => ({ id, label: pages[id][0], url: pages[id][1], verified: id.startsWith("launch-") ? "2027-01" : "2026-12" }));
    const datesUrl = data.dates ? pages[data.dates][1] : "";
    routes.push({ key, region, name, ids: ids ? ids.split(" ") : [], sources,
      late: data.late, phones: data.phones || [], paid: { ...data.paid, datesUrl }, wrong: data.wrong || null,
      overpaid: data.overpaid, report: data.report || null, bank: data.bank || null,
      emergency: data.emergency || null, links: data.links || [] });
  }
  const late = (source, wait, how, ready = []) => ({ source, wait, how, ready });
  const owed = (source, how = [], smaller = [], disagree = { ask: true }) => ({ source, how, smaller, disagree });

  const sinReady = ["Your Social Insurance Number (SIN)"];
  const replace = "For a lost or stolen cheque, ask for a new payment. You may have to fill in a form.";
  const scPhones = contact => [
    tel("Service Canada", "1-800-277-9914", contact),
    tel("Teletypewriter (TTY)", "1-800-255-4786", contact),
    tel("Outside Canada and the U.S. (collect)", "1-613-957-1954", contact),
  ];
  const fiveTen = "If it has not come, wait **5 to 10 business days** after the payment date, then call.";

  route("FED", "ei-sickness", "EI Sickness Benefits", "ei-sickness", "launch-ei-sickness launch-ei-contact", {
    late: late("launch-ei-sickness", "If Service Canada approves you and has everything it asked for, the first payment is about 28 days after you apply.", ["Ask Service Canada if your payment has not arrived."]),
    phones: [tel("Service Canada", "1-800-206-7218", "launch-ei-contact"), tel("TTY", "1-800-529-3742", "launch-ei-contact")],
    paid: block("launch-ei-sickness", "There is one unpaid week. If Service Canada approves you and has everything it asked for, the first payment is about 28 days after you apply."),
    report: block("launch-ei-sickness", "File reports every two weeks."),
    overpaid: owed("launch-ei-sickness", [], [], { appeal: "ei-special" }),
  });
  route("FED", "ei-caregiving", "EI Caregiving Benefits", "ei-caregiving", "launch-ei-caregiving launch-ei-contact", {
    late: late("launch-ei-caregiving", "If Service Canada approves you and has everything it asked for, the first payment is about 28 days after you apply.", ["Ask Service Canada if your payment has not arrived."]),
    phones: [tel("Service Canada", "1-800-206-7218", "launch-ei-contact"), tel("TTY", "1-800-529-3742", "launch-ei-contact")],
    paid: block("launch-ei-caregiving", "There is one unpaid week. Only one caregiver serves it if you share the benefit. If Service Canada approves you and has everything it asked for, the first payment is about 28 days after you apply."),
    report: block("launch-ei-caregiving", "File reports every two weeks."),
    overpaid: owed("launch-ei-caregiving", [], [], { appeal: "ei-special" }),
  });

  route("FED", "cpp", "CPP disability and CPP children’s benefit", "cpp-disability cpp-childrens-benefit",
    "cal lost cpp-contact cppd cpp-child esdc-repay", {
      dates: "cal",
      late: late("cal cpp-contact lost cppd", fiveTen, ["Call Service Canada.", replace], sinReady),
      phones: scPhones("cpp-contact"),
      paid: block("cal cppd", "Paid monthly. Mailed cheques go out in the last 3 business days of the month."),
      overpaid: owed("esdc-repay",
        ["You get a monthly statement. It is due in full when it arrives, unless you have a payment arrangement."],
        ["For a payment arrangement on CPP, call the Canada Revenue Agency at 1-866-864-5823."]),
      report: block("cppd cpp-child",
        "If you get CPP disability, tell Service Canada if you go back to work and earn over $7,600 before tax in 2027. The 2026 limit is $7,400.",
        "Also tell them if you finish a school, training or rehabilitation program, or if school and volunteering together are more than 15 hours a week for 4 months or longer.",
        "Students aged 18 to 25 send form ISP-1402 when they first apply, at the start of every school year, and when they return after a break. Some are asked each semester.",
        "Students also report leaving school or a change between full-time and part-time."),
      bank: block("cppd", "Contact Service Canada to sign up for or update direct deposit."),
    });

  route("FED", "oas", "Old Age Security, GIS and Allowance", "oas-gis oas-allowance oas-allowance-survivor", "cal lost oas-contact oas-while esdc-repay", {
    dates: "cal",
    late: late("cal oas-while oas-contact lost",
      "If it has not come, wait **5 to 10 business days** after the payment date, then call.",
      ["Missing your July payment? Call **as soon as possible**.", replace],
      ["Your Social Insurance Number (SIN)", "In July: your income from last year, and your partner’s if the benefit counts it"]),
    phones: scPhones("oas-contact"),
    paid: block("cal oas-while", "Paid monthly. Mailed cheques go out in the last 3 business days of the month."),
    wrong: block("oas-while", "Each July your pension is reviewed from your tax return. A letter says if it is renewed, changed or stopped."),
    overpaid: owed("esdc-repay",
      ["You get a monthly statement. It is due in full when it arrives, unless you have a payment arrangement."],
      ["Call Service Canada at 1-800-277-9914 to ask about repaying."]),
    report: block("oas-while", "Tell Service Canada about your address, income and marital status.",
      "Contact them before you leave Canada for more than 6 months."),
    bank: block("oas-while", "Sign up for direct deposit. To change it online, first call 1-800-277-9914 to turn that feature on."),
  });

  route("FED", "cdb", "Canada Disability Benefit", "cdb-adult", "cal lost cdb-pay cdb-after cdb-contact cdb-law cdb-law-2026", {
    dates: "cal",
    late: late("cal cdb-contact lost cdb-after", fiveTen, ["Call the Canada Disability Benefit line.", replace]),
    phones: [tel("Canada Disability Benefit", "1-833-486-3007", "cdb-contact"),
      tel("Teletypewriter (TTY)", "1-833-467-2700", "cdb-contact"),
      tel("Outside Canada and the U.S.", "1-833-486-2919", "cdb-contact")],
    paid: block("cal cdb-pay", "Paid monthly.", "If your yearly total is $240 or less, you get one payment instead."),
    wrong: block("cdb-pay cdb-after",
      "It can stop if Service Canada and the CRA were not told of a new address or bank account.",
      "It can also change or stop with your income, marital status or eligibility, or an unanswered letter.",
      "A letter comes every June. File your taxes by April 30.",
      "If a deposit fails, a cheque is mailed."),
    overpaid: owed("cdb-law cdb-law-2026 cdb-after",
      ["It can be paid back in one payment. No interest is charged on an overpayment, except in some penalty or offence cases."],
      ["You can ask to pay in instalments that do not cause undue hardship. The Minister has to agree."],
      { appeal: "cdb" }),
    report: block("cdb-after", "Tell Service Canada and the CRA about changes. Late news can lead to an overpayment."),
    bank: block("cdb-pay cdb-after", "Contact Service Canada or send a direct deposit form. Also tell the CRA: Service Canada does not do it for you."),
  });

  const craPhones = [tel("CRA benefits", "1-800-387-1193", "cra-cheque"), tel("Teletypewriter (TTY)", "1-800-665-0354", "cra-moving")];
  const craCheque = "For a lost or stolen cheque, call. They send you a replacement form.";
  const craBank = block("cra-dd cra-moving",
    "Change direct deposit online or through your bank, not by phone.",
    "Keep your old account open until the first payment reaches the new one.",
    "Update your address with the CRA. It does not share it with other departments.");
  const craOwed = how => owed("cra-balance cra-relief cra-remis", how,
    ["To set up payments or talk about hardship, call 1-888-863-8662.",
      "You can ask for relief from penalties and interest. Cancelling the amount itself is a separate, rare step called remission, for exceptional cases."]);

  route("FED", "ccb", "Canada child benefit and child disability benefit", "child-disability-benefit",
    "ccb-dates ccb-keep cra-dates cra-balance cra-dd cra-moving cra-cheque cra-relief cra-remis", {
      dates: "cra-dates",
      late: late("ccb-dates cra-cheque", "If it has not come, wait **5 business days** after the payment date, then call.",
        ["Call the CRA benefits line.", craCheque]),
      phones: craPhones,
      paid: block("cra-dates ccb-dates", "Paid monthly.", "If your total for the year is less than $240, it comes as one payment in July."),
      wrong: block("ccb-keep", "Payments stop if you do not do your taxes. File by April 30 every year, even with no income. A spouse or partner must file too.",
        "The amount can change with income, custody, marital status or your children’s ages."),
      overpaid: craOwed(["The CRA sends a notice. It may keep all or part of future child benefit payments, and other refunds and benefits."]),
      report: block("ccb-keep", "Tell the CRA right away if custody changes. Each parent has to tell them.", "Also tell them about changes to your personal information."),
      bank: craBank,
    });

  route("FED", "cgeb", "Canada Groceries and Essentials Benefit and workers benefit advance", "cwb-disability",
    "cgeb-dates cra-dates cra-balance cra-dd cra-moving cra-cheque cra-relief cra-remis", {
      dates: "cra-dates",
      late: late("cgeb-dates cra-dates cra-cheque",
        "For these payments, wait **10 business days** after the payment date, then call.",
        ["Call the CRA benefits line.", craCheque]),
      phones: craPhones,
      paid: block("cgeb-dates cra-dates", "Paid on set dates through the year.",
        "If the groceries benefit is less than $50 a quarter, it comes as one payment in July."),
      overpaid: craOwed(["The CRA can keep future payments and tax refunds until the amount is paid."]),
      bank: craBank,
    });

  const abReady = ["Your file number, if you know it", "The date and amount you expected"];
  const abEmergency = block("ab-emerg ab-is",
    "The Emergency Needs Allowance helps with an unexpected emergency.",
    "The Income Support Contact Centre is open 24 hours: 1-866-644-5135.");
  const abSupports = [tel("Alberta Supports, Monday to Friday", "1-877-644-9992", "ab-is"), tel("Teletypewriter (TTY)", "711", "ab-contact")];

  route("AB", "aish-adap", "AISH and ADAP", "aish adap",
    "ab-dates ab-holiday ab-contact ab-is ab-over ab-report ab-guide ab-emerg", {
      dates: "ab-dates",
      late: late("ab-contact ab-is ab-holiday", null, ["Call your AISH or ADAP worker, or Alberta Supports.", "January 2027 money was paid early, on December 18, 2026."], abReady),
      phones: abSupports,
      paid: block("ab-dates ab-holiday",
        "Direct deposit: 4 business days before the first of the month. Cheques are mailed 6 business days before."),
      wrong: block("ab-report ab-guide", "It can change with your situation, late reporting or a program error. Report payment errors to your worker."),
      overpaid: owed("ab-over ab-guide",
        ["You get a Notice of Overpayment. The amount taken each month is usually 10% of the maximum or modified living allowance."],
        ["Ask for a lower amount if you are struggling to meet basic needs.",
          "You can ask in writing not to repay it, within 30 days of getting the notice. This is separate from an appeal.",
          "If you challenge it first, you get another 30 days to ask, starting when you are told the panel’s decision. The same applies if you missed a hearing and are asked in writing to rebook it.",
          "It is not waived if it came from a back payment from another program, such as CPP."],
        { appeal: "aish-adap" }),
      report: block("ab-report", "Report changes to your worker as soon as possible. This includes moving, a hospital stay or leaving Alberta for more than 30 days."),
      bank: block("ab-guide", "If you change banks, contact a worker as soon as possible so you do not miss a payment."),
      emergency: abEmergency,
    });

  route("AB", "ab-is", "Alberta Income Support", "ab-income-support",
    "ab-dates ab-holiday ab-is ab-contact ab-is-over ab-is-report ab-is-notice ab-emerg", {
      dates: "ab-dates",
      late: late("ab-is ab-holiday", null, ["Call Alberta Supports or your worker.", "January 2027 money was paid early: direct deposit on December 22, 2026, cheques mailed on December 21."], abReady),
      phones: abSupports,
      paid: block("ab-dates ab-holiday",
        "Direct deposit: 4 business days before the first of the month. Cheques are mailed 6 business days before."),
      overpaid: owed("ab-is-over ab-is-notice",
        ["You get a Notice of Overpayment. It is usually taken from your monthly Income Support."],
        ["Ask your worker how it was worked out and about repayment.",
          "A refusal to excuse you from repaying cannot be appealed."],
        { appeal: "income-support" }),
      report: block("ab-is-report", "Report changes online with Automated Reporting for Clients, or call 1-866-232-0214."),
      emergency: abEmergency,
    });

  route("AB", "fscd", "FSCD reimbursements", "fscd", "ab-fscd ab-is", {
    late: late("ab-fscd", "A claim is paid within **30 days** of the day you sent it. After that, call.",
      ["Contact your local FSCD office or worker."], ["The date you sent the claim", "Copies of your invoices"]),
    phones: [tel("Alberta Supports", "1-877-644-9992", "ab-is")],
    paid: block("ab-fscd", "Money is deposited to your bank account after you send a claim."),
    overpaid: owed("ab-fscd"),
  });

  route("BC", "bc-assistance", "B.C. disability assistance and income assistance",
    "bc-disability-assistance-pwd bc-income-assistance bc-ppmb",
    "bc-dates bc-lost bc-access bc-recover bc-crisis bc-bank bc-report", {
      dates: "bc-dates",
      late: late("bc-lost bc-access",
        "A lost or stolen cheque is not normally replaced until **2 business days** after cheque issue day, or after the day it should have reached you by mail. This can be waived if you would face hardship.",
        ["Call the ministry. Report a stolen cheque to police."],
        ["A police file number, if the cheque was stolen"]),
      phones: [tel("Ministry, Monday to Friday, 9 to 4 Pacific time", "1-866-866-0800", "bc-access")],
      paid: block("bc-dates bc-access", "Paid once a month. My Self Serve shows what you can expect on the next date."),
      wrong: block("bc-report bc-access", "A late monthly report can delay your next payment."),
      overpaid: owed("bc-recover",
        ["Every overpayment is a debt, even if the ministry made the mistake. Usually $10 a month is taken back. It is $100 a month for an offence."],
        ["The ministry cannot take more than the set amount unless you ask."],
        { appeal: "assistance", text: "You can ask the ministry to reconsider the debt. Ask right away. After that, the tribunal cannot change the amount.", limit: "Time limit listed to ask the ministry:" }),
      report: block("bc-report", "Reports are due by the 5th of the next month.",
        "Income assistance: report every month, even if nothing changed.",
        "Disability assistance: report job income, WorkSafeBC and ICBC benefits every month, even if the amount is the same.",
        "Persistent multiple barriers, or living in a special care facility: report job income every month.",
        "Everyone: report other new or changed income, and any change in your situation."),
      bank: block("bc-bank", "Send a Direct Deposit Request form with a cheque marked VOID.", "Tell the ministry right away if your account changes."),
      emergency: block("bc-crisis", "A crisis supplement is a one-time payment for an unexpected need, to prevent imminent danger to health."),
    });

  const skPhones = source => [tel("Teletypewriter (TTY)", "1-866-995-0099", source)];
  route("SK", "sk-said", "Saskatchewan Assured Income for Disability (SAID)", "sk-said", "sk-dates sk-said sk-handbook", {
    dates: "sk-dates",
    late: late("sk-said", null, ["Call Social Services, Monday to Friday."], ["The date and amount you expected"]),
    phones: [tel("Social Services", "1-888-567-7243", "sk-said"), ...skPhones("sk-said")],
    paid: block("sk-dates sk-said", "Paid monthly. Some people have their own payment date."),
    overpaid: owed("sk-said sk-handbook",
      ["You have to repay if you were overpaid, even by mistake. Money is taken from your monthly benefit."],
      ["If you are off SAID, the Accounts Receivable Unit arranges payments you can afford: 1-800-633-5326."],
      { appeal: "said" }),
    report: block("sk-said", "Report changes right away."),
    emergency: block("sk-said", "Ask about the Short-term Emergency Benefit for unforeseen health and safety needs."),
  });

  route("SK", "sk-sis", "Saskatchewan Income Support (SIS)", "sk-income-support", "sk-dates sk-sis sk-sis-manual", {
    dates: "sk-dates",
    late: late("sk-sis", null, ["Call Social Services, Monday to Friday."], ["The date and amount you expected"]),
    phones: [tel("Social Services", "1-866-221-5200", "sk-sis"), tel("Regina", "306-798-0660", "sk-dates"), ...skPhones("sk-sis")],
    paid: block("sk-dates", "Paid monthly."),
    overpaid: owed("sk-sis-manual",
      ["$50 a month per household is taken from your benefit."],
      ["If the ministry made the mistake, a supervisor may approve $25 a month."],
      { appeal: "sis" }),
    report: block("sk-sis-manual", "Report all changes as they happen."),
    bank: block("sk-sis-manual", "You need a bank account within 30 days of approval, or benefits are suspended."),
    emergency: block("sk-sis", "Short Term Emergency Assistance may be considered for an unforeseen emergency that would cause harm."),
  });

  route("MB", "mb-eia", "Employment and Income Assistance (EIA)", "mb-eia",
    "mb-eia mb-lost mb-resp mb-over mb-emerg mb-bank", {
      dates: "mb-eia",
      late: late("mb-eia mb-lost", null, ["Call the EIA Service Centre.",
        "Report a lost or stolen cheque to police. A replacement needs a sworn statement. It can be held up to two weeks. Food help, paid weekly, comes after that and needs the sworn statement."],
        ["A police report, if the cheque was lost or stolen"]),
      phones: [tel("EIA Service Centre", "204-948-2888", "mb-eia"), tel("Toll free", "1-855-944-8111", "mb-eia")],
      paid: block("mb-eia", "Benefits are not due until the 1st of the month. Missing documents can delay them."),
      overpaid: owed("mb-resp mb-over",
        ["If you are responsible for it, it can come off your EIA payments or tax refunds, or become a lien on property.",
          "By household size: $60 a month for 1 person, $85 for 2, $110 for 3 or more."],
        ["Ask for a smaller amount if the full amount would cause hardship.",
          "If the office made the mistake, ask the office whether it must be repaid. The policy treats its own mistakes differently."]),
      report: block("mb-resp", "Report changes in family, living arrangements, address, income or assets right away."),
      bank: block("mb-bank", "Send the direct deposit form. Allow at least 10 business days for a bank change."),
      emergency: block("mb-emerg", "For a crisis after hours, call 204-945-0183 in Winnipeg or 1-866-559-6778."),
    });

  route("MB", "mb-mspd", "Manitoba Supports for Persons with Disabilities", "mb-supports-persons-disabilities",
    "mb-news mb-contact mb-law", {
      late: late("mb-contact", null, ["Call Manitoba Supports."], ["The date and amount you expected"]),
      phones: [tel("Manitoba Supports", "204-948-6773", "mb-contact"), tel("Toll free", "1-877-830-1044", "mb-contact")],
      paid: block("mb-news", "One payment arrives by the first day of each month. With two payments, the second comes around the 15th."),
      overpaid: owed("mb-law",
        ["It is a debt to the government and can be taken from future payments."],
        ["The amount taken must not cause undue hardship."]),
      report: block("mb-law", "Tell the program within 30 days about changes in your ability to work or manage daily life, income or assets."),
    });

  const onPhones = source => [tel("Social Assistance Support Line (published for applications)", "1-888-999-1142", source), tel("Teletypewriter (TTY)", "1-800-387-5559", source)];
  const onOwed = (source, key) => owed(source,
    ["You get a written notice. The amount taken is usually 5% of your “budgetary requirements”, and can go up to 10%.",
      "That is the program’s figure for your monthly needs, before other income is taken off. So it can be more than 5% of what you receive.",
      "Back pay owed to you can all go to the debt."],
    ["Ask for a lower rate and show how it causes hardship."],
    { appeal: key, text: "You can appeal the amount owed and the repayment rate." });

  route("ON", "odsp", "Ontario Disability Support Program (ODSP)", "odsp",
    "on-odsp on-rights on-odsp-over on-odsp-report", {
      dates: "on-odsp",
      late: late("on-rights on-odsp", null, ["Call your local ODSP office."], ["Your member ID, from your monthly statement"]),
      phones: onPhones("on-odsp"),
      paid: block("on-odsp", "Paid on the last business day of the month. December may be earlier."),
      wrong: block("on-odsp-report on-rights", "Missing reports or documents can lead to a change or suspension."),
      overpaid: onOwed("on-odsp-over", "odsp"),
      report: block("on-odsp-report on-rights",
        "Report every change. Report earnings by the 7th of the following month.",
        "Also report if you or a family member will leave Ontario for more than 30 days."),
    });

  route("ON", "ow", "Ontario Works", "on-ontario-works", "on-ow on-ow-over on-ow-report", {
    dates: "on-ow",
    late: late("on-ow", null, ["Call your local Ontario Works office."], ["The date and amount you expected"]),
    phones: onPhones("on-ow"),
    paid: block("on-ow", "Each month’s money is paid on the last business day of the month before."),
    overpaid: onOwed("on-ow-over", "ow"),
    report: block("on-ow on-ow-report", "Report changes to your caseworker or through MyBenefits."),
  });

  route("ON", "ssah", "Special Services at Home (SSAH)", "ssah", "on-ssah", {
    late: late("on-ssah",
      "An invoice takes **30 business days** to process, then **7 to 10 business days** for the money to arrive. Call only after 30 business days.",
      ["Call the business services unit of your regional office. The number is on the invoice copy sent with your approval."],
      ["Your authorization number", "Your approval letter"]),
    paid: block("on-ssah", "Money comes after you send expenses. You have 1 year from your funding end date to send them."),
    overpaid: owed("on-ssah"),
    bank: block("on-ssah", "Ask your Special Agreements Officer to change banking. Allow 30 business days.", "Tell that officer if you move."),
  });

  const qcReady = ["La date et le montant attendus", "Votre adresse actuelle"];
  route("QC", "qc-aide", "Aide sociale, solidarité sociale, revenu de base et Objectif emploi",
    "qc-aide-sociale qc-solidarite-sociale qc-revenu-base qc-objectif-emploi",
    "qc-dates qc-change qc-cheque qc-bank qc-rights qc-held qc-agree qc-law", {
      dates: "qc-dates",
      late: late("qc-change qc-cheque", null, ["Appelez le Centre de communication avec la clientèle.",
        "Chèque perdu, volé ou périmé : un numéro qui commence par 275 vient de l’aide sociale."], qcReady),
      phones: [tel("Montréal et les environs", "514 873-4000", "qc-change"), tel("Sans frais", "1 877 767-8773", "qc-change")],
      paid: block("qc-dates", "Versé chaque mois."),
      wrong: block("qc-rights", "Si votre situation réelle n’a pas été déclarée, le ministère peut réduire ou arrêter l’aide. Un préavis écrit vous donne alors 10 jours pour répondre."),
      overpaid: owed("qc-held qc-law qc-agree",
        ["Retenue : 56 $ par mois sans fausse déclaration, 112 $ avec une, 224 $ avec plusieurs.",
          "Jamais plus de 50 % de la prestation. 22 $ dans certains cas particuliers. Aucune retenue sur Objectif emploi."],
        ["La loi fait une exception pour une erreur administrative que vous ne pouviez pas raisonnablement constater. Demandez si elle s’applique.",
          "Revenu Québec peut aussi appliquer des sommes à la dette.",
          "Si l’aide n’est plus versée, prenez une entente : 418 643-7131 ou 1 800 463-5644."],
        { appeal: "aide" }),
      report: block("qc-rights qc-change", "Avisez le ministère dès qu’un changement survient, comme un déménagement ou un séjour hors du Québec."),
      bank: block("qc-bank", "Demandez le dépôt direct dans Mon dossier ou avec le formulaire SR-2301-01."),
    });

  route("QC", "qc-famille", "Allocation famille et supplément pour enfant handicapé", "qc-allocation-famille qc-supplement-enfant-handicape",
    "rq-af rq-phone rq-bank rq-dates", {
      dates: "rq-dates",
      late: late("rq-phone", null, ["Appelez Retraite Québec, du lundi au vendredi."], qcReady),
      phones: [tel("Région de Québec", "418 643-3381", "rq-phone"), tel("Région de Montréal", "514 864-3873", "rq-phone"), tel("Sans frais", "1 800 667-9625", "rq-phone")],
      paid: block("rq-af", "Versée en janvier, avril, juillet et octobre, ou chaque mois sur demande."),
      wrong: block("rq-af", "Les versements sont suspendus si la déclaration de revenus n’a pas été produite à temps.",
        "Ils reprennent dans les 20 jours ouvrables après l’avis de cotisation."),
      overpaid: owed("rq-af",
        ["Revenu familial de 50 000 $ ou moins : 50 % des prochains versements, parfois plus.",
          "Plus de 50 000 $ : 100 % des prochains versements."], []),
      report: block("rq-af", "Avisez Retraite Québec de tout changement dans votre famille, et si votre famille quitte le Québec."),
      bank: block("rq-bank", "Gardez l’ancien compte ouvert jusqu’à ce qu’un premier versement arrive dans le nouveau."),
    });

  route("QC", "qc-rente", "Rente d’invalidité du Régime de rentes du Québec", "qc-rente-invalidite",
    "rq-inv rq-phone rq-bank rq-dates rq-law", {
      dates: "rq-dates",
      late: late("rq-phone", null, ["Appelez Retraite Québec, du lundi au vendredi."], qcReady),
      phones: [tel("Région de Québec", "418 643-5185", "rq-phone"), tel("Région de Montréal", "514 873-2433", "rq-phone"), tel("Sans frais", "1 800 463-5185", "rq-phone")],
      paid: block("rq-dates", "Versée en général le dernier jour ouvrable du mois."),
      overpaid: owed("rq-law",
        ["Retraite Québec peut retenir des sommes sur vos prestations, même pendant que vous contestez."],
        ["Demandez un autre délai ou d’autres modalités. Retraite Québec peut les accepter, réduire la retenue ou faire remise de la dette.",
          "La loi fait une exception pour une erreur administrative que vous ne pouviez pas raisonnablement constater. Demandez si elle s’applique."],
        { appeal: "rente" }),
      report: block("rq-inv", "Signalez tout changement lié à votre état de santé, et vos revenus de travail."),
      bank: block("rq-bank", "Gardez l’ancien compte ouvert jusqu’à ce qu’un premier versement arrive dans le nouveau."),
    });

  route("NB", "nb-assistance", "New Brunswick social assistance", "nb-social-assistance",
    "nb-pay nb-lost nb-over nb-bank nb-reg", {
      late: late("nb-bank nb-lost", null, ["Call your case manager or Social Development.",
        "Report a lost or stolen cheque to police and ask for a file number. If they refuse, you can still fill in the form without it.",
        "The replacement form is filled in from the 5th working day after the cheque date. Everyone named on the cheque signs.",
        "Ask about an emergency voucher while you wait. It comes off the new cheque."],
        ["The police file number, if you were given one"]),
      phones: [tel("Social Development", "1-833-733-7835", "nb-bank")],
      paid: block("nb-pay", "Deposited on the 1st of the month, or the last working day before if that is a weekend or holiday."),
      wrong: block("nb-pay", "If monthly pay stubs are not in by the 21st, the case is held until they arrive."),
      overpaid: owed("nb-over",
        ["5% of the basic household rate is taken from payments."],
        ["You can ask to have less taken."],
        { appeal: "nb-assistance" }),
      report: block("nb-reg", "Tell the department within 15 days of a change."),
      bank: block("nb-bank", "Ask your case manager for a direct deposit form."),
    });

  route("NS", "ns-ia", "Nova Scotia Income Assistance", "ns-income-assistance",
    "ns-faq ns-clients ns-manual ns-regs ns-bank", {
      dates: "ns-clients",
      late: late("ns-clients ns-manual", null, ["Call your caseworker or local office.",
        "They check, then decide whether to send it again or give emergency help."],
        ["The date and amount you expected"]),
      phones: [tel("Income Assistance intake line, if you cannot reach your office", "1-877-424-1177", "ns-faq")],
      paid: block("ns-faq ns-clients", "Paid on one of the last three business days of the month. Mailed cheques may take longer."),
      wrong: block("ns-faq", "If you file monthly income statements, payment waits for yours."),
      overpaid: owed("ns-manual ns-regs",
        ["$15 to $45 a month is taken, based on how much you owe. It continues while you appeal.",
          "If you no longer get assistance, call Service Nova Scotia: 1-888-292-7444."],
        ["You can ask for a lower rate. A supervisor has to approve it.",
          "Asking to have it waived is a separate request. The grounds are narrow."],
        { appeal: "ns-review" }),
      report: block("ns-manual", "Report changes right away, or before they happen if you know."),
      bank: block("ns-bank ns-manual", "Send a new direct deposit form to your local office when your account changes."),
      emergency: block("ns-manual", "If a cheque did not arrive, ask about emergency help."),
    });

  route("NS", "ns-dsp", "Nova Scotia Disability Support Program", "ns-disability-support-program", "ns-dsp ns-faq", {
    late: late("ns-dsp", null, ["Call your Care Coordinator."], ["The date and amount you expected"]),
    phones: [tel("Community Services intake line", "1-877-424-1177", "ns-faq")],
    paid: block("ns-dsp", "Normally paid monthly, ahead of the next month."),
    overpaid: owed("ns-dsp"),
  });

  route("PE", "pe-sa", "PEI Social Assistance", "pe-social-assistance", "pe-web pe-handbook pe-regs", {
    late: late("pe-web", null, ["Call your Social Supports Coordinator."], ["The date and amount you expected"]),
    phones: [tel("Social Assistance", "1-877-569-0546", "pe-web")],
    paid: block("pe-web", "Ask your coordinator for the payment date."),
    overpaid: owed("pe-handbook pe-regs",
      ["At least $25 a month is taken from payments (2022 handbook)."],
      ["Talk to your coordinator about how to repay."]),
    report: block("pe-regs", "Report changes right away."),
  });

  route("PE", "pe-aas", "PEI AccessAbility Supports", "pe-accessability-supports", "pe-aas pe-law pe-web", {
    late: late("pe-aas", null, ["Call your AccessAbility Support Coordinator."], ["The date and amount you expected"]),
    phones: [tel("Social programs", "1-877-569-0546", "pe-web")],
    paid: block("pe-aas", "Ask your coordinator for the payment date."),
    overpaid: owed("pe-aas pe-law",
      ["You pay it back. It can be taken from your payments."],
      ["Your coordinator will talk about repayment options."]),
    report: block("pe-aas", "Tell your coordinator about any change."),
  });

  route("NL", "nl-is", "Newfoundland and Labrador Income Support", "nl-income-support", "nl-faq nl-replace nl-over nl-regs nl-paym", {
    late: late("nl-faq nl-replace",
      "Tell them as soon as a cheque is missing. It is normally replaced **5 days** after the cheque date. If it was paid to a landlord or another third party, **30 days**.",
      ["Call, or email incomesupport@gov.nl.ca.", "You sign a form for the new cheque and move to direct deposit.",
        "If day 5 falls on a weekend, ask if a manager can approve it sooner."],
      ["The date and amount you expected"]),
    phones: [tel("Income Support", "1-877-729-7888", "nl-faq")],
    paid: block("nl-faq nl-paym", "Normally paid on the 1st and 16th of the month.", "Regular cheques are dated the day before if that is a weekend or holiday."),
    wrong: block("nl-faq", "Amounts change when your needs or income change. Call for an explanation."),
    overpaid: owed("nl-over nl-faq",
      ["Usually 5% is taken from payments. An error by staff still has to be repaid.",
        "If you no longer get Income Support, call collections: 1-877-520-8800."],
      ["A manager can set a lower rate. It can be set to zero during an appeal."],
      { appeal: "nl-income" }),
    report: block("nl-regs", "Report changes right away, including a new address."),
    bank: block("nl-replace", "Fill in the Request for Payment by Direct Deposit form."),
  });

  route("NL", "nl-db", "Newfoundland and Labrador Disability Benefit", "nl-disability-benefit", "nl-db cra-dates cra-balance cra-dd cra-moving cra-cheque cra-relief cra-remis", {
    dates: "cra-dates",
    late: late("cra-dates cra-cheque", "Wait **10 working days** after the payment date, then call.", ["Call the CRA benefits line.", craCheque]),
    phones: craPhones,
    paid: block("nl-db", "Normally paid on the 25th of each month."),
    wrong: block("nl-db", "It can stop if you did not file your taxes, or filed late."),
    overpaid: craOwed(["The CRA runs this benefit. It can keep future payments and refunds until the amount is paid."]),
    bank: craBank,
  });

  const territorialChildPayment = source => ({
    dates: "cra-dates",
    late: late("ccb-dates cra-cheque cra-dd", "If it is still missing, wait **5 business days** after the payment date before calling.",
      ["Check the payment status in your CRA account.",
        "If the deposit went to the wrong account or was returned, wait 10 business days after the payment date.",
        "Call the CRA benefits line after the wait.", craCheque]),
    phones: craPhones,
    paid: block(`${source} ccb-dates`, "Paid with the Canada child benefit in one monthly payment.",
      "If your Canada child benefit total is under $240 for the year, check for a single payment in July."),
    overpaid: owed("cra-balance", ["The CRA may keep some or all of future child benefit payments, other benefits or tax refunds."],
      ["To set up payments or talk about hardship, call 1-888-863-8662."]),
    report: block("ccb-keep", "Tell the CRA right away if custody changes.",
      "Each parent must tell the CRA when shared custody starts.", "Tell the CRA if your personal information changes."),
    bank: craBank,
  });
  const territorialChildRefs = "ccb-dates ccb-keep cra-dates cra-balance cra-dd cra-moving cra-cheque";
  const ntIncomePolicies = "launch-nt-ia-policy launch-nt-iaspd-policy";
  const seniorDebt = source => owed(source, [
    "Return any overpayment to the Director of Senior Citizens Benefits without delay.",
    "The program can deduct the debt from later benefits.",
    "Court action to collect must start within one year of receipt.",
    "There is no time limit for court action if there was fraud or a deliberate false statement to get the benefit.",
  ]);

  route("YT", "yt-sa", "Yukon social assistance", "yt-social-assistance", "launch-yt-sa", {
    late: late("launch-yt-sa", "Check when you sent your monthly report. After the **15th**, your cheque may come late.",
      ["Call your social worker or the social assistance office."], ["Your monthly report and papers"]),
    phones: [tel("Social assistance, Whitehorse", "867-667-5674", "launch-yt-sa")],
    paid: block("launch-yt-sa", "You must apply every month to keep getting it.", "For example, the report for February’s payment is due January 1."),
    overpaid: owed("launch-yt-sa", [], [], { appeal: "yt-sa" }),
    report: block("launch-yt-sa", "Report changes right away.", "It stops if you leave Yukon, except for approved medical travel or treatment for up to 6 months."),
  });
  route("YT", "yt-ysis", "Yukon Seniors Income Supplement", "yt-seniors-income-supplement", "launch-yt-ysis", {
    late: late("launch-yt-ysis", null, ["Call the program. If your federal pension is late too, call Service Canada: 1-800-277-9914."]),
    phones: [tel("Yukon Seniors Income Supplement", "867-667-5674", "launch-yt-ysis")],
    paid: block("launch-yt-ysis", "It is monthly. A payment day is not published."),
    wrong: block("launch-yt-ysis", "The amount depends on your Guaranteed Income Supplement.", "File your taxes every year to keep getting it."),
    overpaid: owed("launch-yt-ysis"),
    report: block("launch-yt-ysis", "Tell both the program and Service Canada about a new address, bank account or marriage status."),
  });
  route("YT", "yt-pug", "Yukon Pioneer Utility Grant", "yt-pioneer-utility-grant", "launch-yt-pug", {
    late: late("launch-yt-pug", "A complete application is normally paid within **30 business days**.", ["Call the helpline after that, or email pioneerutilitygrant@yukon.ca."]),
    phones: [tel("Pioneer Utility Grant helpline", "867-667-8772", "launch-yt-pug")],
    paid: block("launch-yt-pug", "It is paid once a year. You must apply every year.", "For 2026, you could apply from July 1 to December 31. Check the grant page for this year’s dates."),
    overpaid: owed("launch-yt-pug"),
    report: block("launch-yt-pug", "Call the helpline to report a new address."),
  });

  route("NT", "nt-ia", "NWT Income Assistance", "nt-income-assistance nt-income-assistance-disability",
    `launch-nt-ia launch-nt-iaspd ${ntIncomePolicies} launch-nt-ia-appeals`, {
      late: late(ntIncomePolicies, "The program sends payment within **2 business days** of approval.", [
        "Call your Client Navigator if the payment is missing.", "That time does not include bank processing or mail delivery.",
      ]),
      phones: [tel("Income Security Programs", "867-767-9355", "launch-nt-ia")],
      paid: block("launch-nt-ia launch-nt-iaspd", "For regular Income Assistance, apply and submit documents by the end of each month.",
        "For the seniors and disability program, apply once a year from July 1 onward.",
        "The seniors and disability program may ask for utility bills each month before paying them."),
      overpaid: owed(ntIncomePolicies, ["The program deducts at least $25 a month for an overpayment.",
        "If you also owe for a repayable need such as a security deposit, the minimum is $50 a month in total.",
        "To pay back more each month, send a written and signed request with the amount."],
        [], { appeal: "nt-ia" }),
      report: block(ntIncomePolicies, "Report changes that may affect your payment, such as a move, a change in assets or a change in your family.",
        "For regular Income Assistance, report by the first day of the next month after you receive assistance.",
        "For the seniors and disability program, report within 60 days of the change."),
      emergency: block(ntIncomePolicies, "Ask your Client Navigator about emergency help if a disaster makes your home unsafe.",
        "You can also ask if you left home to escape family violence.",
        "Other emergencies are decided case by case.",
        "You must be eligible for Income Assistance. The Director must approve emergency help before it is paid.", "The usual limits are $500 for one person and $1,000 for a family."),
    });
  route("NT", "nt-scsb", "NWT Senior Citizen Supplementary Benefit", "nt-senior-supplementary-benefit",
    "launch-nt-senior launch-nt-senior-act", {
      late: late("launch-nt-senior", null, ["Call Income Security Programs if the supplement is missing."]),
      phones: [tel("Income Security Programs", "867-767-9355", "launch-nt-senior")],
      paid: block("launch-nt-senior", "If you get Old Age Security and the Guaranteed Income Supplement, it is included in that payment.",
        "You can also get it with the Spouse’s Allowance.",
        "Direct deposit arrives on the third-to-last banking day of the month.",
        "Cheques usually go out in the last three banking days of the month."),
      overpaid: seniorDebt("launch-nt-senior-act"),
      report: block("launch-nt-senior", "File your tax return each year.", "Report the benefit on your tax return even though it is not taxable."),
    });
  route("NT", "nt-heat", "NWT Senior Home Heating Subsidy", "nt-senior-home-heating",
    "launch-nt-heat launch-nt-heat-policy", {
      late: late("launch-nt-heat launch-nt-heat-policy", null, ["Call your Client Navigator if the subsidy is missing.",
        "If the subsidy goes to your heating supplier, check your bill for the credit."]),
      phones: [tel("Income Security Programs", "867-767-9355", "launch-nt-heat")],
      paid: block("launch-nt-heat launch-nt-heat-policy", "The monthly subsidy covers September through April.",
        "Unused money carries over to the next month in the same heating season.",
        "The program pays your heating supplier unless you choose direct payment to yourself.",
        "Once you are paid directly, you cannot ask to switch to paying the supplier.",
        "If approved after the season starts, the money for earlier months can go to your supplier.",
        "Or you can ask to be repaid for bills you already paid.",
        "Apply by March 15. Prior heating years are not covered."),
      overpaid: owed("launch-nt-heat-policy", ["The program can recover money if a change means you no longer need the subsidy.",
        "If you asked for a current-year income review and the estimate was wrong, you may get a bill. Or your subsidy may be smaller next year."], [], { appeal: "nt-heat" }),
      report: block("launch-nt-heat-policy", "Tell your Client Navigator right away about changes in income, a home sale or a move.",
        "Tell them if you will be away for more than 3 months. Longer absences need approval."),
    });
  route("NT", "nt-child", "Northwest Territories Child Benefit", "nt-child-benefit",
    `launch-nt-child ${territorialChildRefs}`, territorialChildPayment("launch-nt-child"));
  route("NT", "nt-cnhb", "Canada-NWT Housing Benefit", "nt-housing-benefit",
    "launch-nt-housing launch-nt-housing-form", {
      late: late("launch-nt-housing", null, ["Call Housing NWT or email CNHB@gov.nt.ca if the payment is missing."]),
      phones: [tel("Housing NWT", "1-855-698-2642", "launch-nt-housing")],
      paid: block("launch-nt-housing", "The benefit is monthly. A payment day is not published."),
      overpaid: owed("launch-nt-housing-form", ["Housing NWT can order repayment if information you gave was false.",
        "Ask Housing NWT how to repay."]),
    });

  route("NU", "nu-ia", "Nunavut Income Assistance", "nu-income-assistance",
    "launch-nu-ia launch-nu-ia-act launch-nu-ia-regs launch-nu-ia-2023 launch-nu-ia-2026 launch-nu-legislation", {
      late: late("launch-nu-ia-regs", null, ["Call your community Income Assistance Worker or your regional office. Ask when and how it was sent."]),
      phones: [tel("South Qikiqtani", "1-855-975-6580", "launch-nu-ia"), tel("North Qikiqtani", "1-800-567-1514", "launch-nu-ia"),
        tel("Kivalliq", "1-800-953-8516", "launch-nu-ia"), tel("Kitikmeot", "1-800-661-0845", "launch-nu-ia")],
      paid: block("launch-nu-ia-regs", "Income Assistance is paid in advance, monthly or in smaller payments during the month.",
        "The officer may approve up to 2 months in advance for an extended stay in a remote or hard-to-reach place."),
      overpaid: owed("launch-nu-ia-act", ["Nunavut can recover an overpayment as a debt at any time."], [], { appeal: "nu-ia" }),
      report: block("launch-nu-ia-regs", "Tell your Income Assistance Worker right away about changes that could affect your payment."),
      emergency: block("launch-nu-ia-regs", "Ask your Income Assistance Worker for emergency help if you cannot support yourself and your dependants.",
        "If your need is urgent, ask about temporary basic help while eligibility is being decided.",
        "It is for delays that neither you nor the officer can control."),
    });
  route("NU", "nu-scsb", "Nunavut Senior Citizen Supplementary Benefit", "nu-senior-supplementary-benefit",
    "launch-nu-scsb launch-nu-senior-act launch-nu-senior-2019 launch-nu-legislation oas-contact", {
      late: late("launch-nu-scsb", null, ["It comes with your Old Age Security payment. Call Service Canada if that is missing."]),
      phones: [tel("Service Canada, Old Age Security", "1-800-277-9914", "oas-contact")],
      paid: block("launch-nu-senior-act", "The supplement can be paid for each month you get the Guaranteed Income Supplement or Spouse’s Allowance.",
        "A payment day is not published."),
      overpaid: seniorDebt("launch-nu-senior-act"),
      wrong: block("launch-nu-senior-act", "The benefit can stop if you no longer live in Nunavut or no longer get the federal supplement or allowance."),
    });
  route("NU", "nu-child", "Nunavut Child Benefit", "nu-child-benefit",
    `launch-nu-child ${territorialChildRefs}`, territorialChildPayment("launch-nu-child"));

  const byId = Object.fromEntries(routes.flatMap(r => r.ids.map(id => [id, r])));
  const sections = regionSections(routes, "payments");

  const topic = {
    id: "payments", title: "If a payment is late or wrong", kickerKey: "payments.kicker", place: "Canada-wide", updated: "2026-12",
    lead: "Money has not come, is less than you expected, or you were told you were overpaid. Find your program below.",
    related: ["aish", "cdb-adult", "cpp-disability"],
    advice: {
      id: "start", heading: "Start here", body: ["Our guidance"], items: [
        "Check the official payment date.",
        "Check your bank account and your mail, including letters from the program.",
        "Call the program. Write down the date, the person’s name and what they said.",
        "If you cannot pay rent or buy food, say so on the call. Ask what emergency help there is.",
      ], links: [
        { text: "2-1-1: find local food and rent help", url: "https://211.ca/" },
        { text: "Find free help in the organizations directory", url: "/?view=help" },
        { text: "If a program says no", topic: "appeals" },
      ],
    },
    introduction: [{
      id: "ready", heading: "Have this ready", kind: "checklist", body: ["Our guidance"], items: [
        "Your file number, or your SIN if the program asks for it", "The date and amount you expected",
        "Your current address", "Bank details, if they changed",
      ],
    }, {
      id: "overpaid", heading: "If you’re told you were overpaid", kind: "list", body: ["Our guidance"], items: [
        "Ask for the amount, the dates and the reason in writing.",
        "Check it against your own records.",
        "Ask for smaller payments if it leaves you short for rent or food.",
        "Keep reporting changes.",
        "You can often challenge it, and there may be a deadline.",
      ],
    }, {
      id: "scams", heading: "Watch for scams", kind: "list", items: [
        "The CRA does not send payments by e-transfer or text message.",
        "Unsure about a call? Hang up and call the number on the official site.",
        "Report fraud to the Canadian Anti-Fraud Centre: 1-888-495-8501.",
        "Report suspicious text messages to 7726.",
      ], links: [
        { text: "CRA: recognize a scam", url: pages["cra-scam"][1] },
        { text: "CRA: check a caller", url: pages["cra-verify"][1] },
        { text: "Canadian Anti-Fraud Centre", url: pages.cafc[1] },
        { text: "Report suspicious texts", url: pages["gov-scam"][1] },
        { text: "Call the Anti-Fraud Centre: 1-888-495-8501", url: "tel:18884958501" },
      ],
    }],
    sections,
  };

  const bold = text => esc(text).replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
  const telHref = number => `tel:${number.replace(/\D/g, "")}`;
  // Every number written in a line can be tapped.
  const PHONE = /\b1[- ]\d{3}[- ]\d{3}-\d{4}\b|\b\d{3}[- ]\d{3}-\d{4}\b/g;
  const line = text => bold(text).replace(PHONE, n => `<a class="pay-tel" href="${telHref(n)}">${n}</a>`);
  // The shared page kit (topicIndex.js). Looked up at call time: this file loads later.
  const kit = () => (typeof module === "object" && module.exports ? require("./topicIndex.js") : globalThis.AbilityFinderTopicIndex).ui;
  // Who the number is, then a large button that dials it.
  const phoneHtml = (p, fr) => `<div class="pay-phone"><span>${esc(p.label)}${fr ? " :" : ":"}</span> <a class="k-btn main pay-tel" href="${telHref(p.number)}">${kit().icon("phone")}${esc(p.number)}</a></div>`;
  const paras = lines => lines.map(x => `<p>${line(x)}</p>`).join("");
  const lang = r => r.region === "QC" ? "fr" : "en";
  const waitHtml = r => r.late.wait ? bold(r.late.wait) : esc(NOT_PUBLISHED[lang(r)]);

  const L = {
    en: { late: "If it is late", when: "When to call", who: "Who to call", over: "If you were overpaid", more: "More about your payments", ready: "Have ready",
      paid: "When it is paid", dates: "Official payment dates", wrong: "Why it can change", disagree: "If you disagree",
      bank: "Bank or address changes", report: "What to report", emergency: "If you cannot pay rent or buy food",
      links: "Official pages", limit: "Time limit listed for appeals:", appeal: "See the appeal steps",
      steps: "See the steps and help" },
    fr: { late: "Si le paiement est en retard", when: "Quand appeler", who: "Qui appeler", over: "Si on dit que vous avez trop reçu", more: "Plus sur vos paiements", ready: "À avoir sous la main",
      paid: "Quand c’est versé", dates: "Dates officielles de paiement", wrong: "Pourquoi le montant peut changer", disagree: "Si vous n’êtes pas d’accord",
      bank: "Changement de compte ou d’adresse", report: "Ce qu’il faut déclarer", emergency: "Si vous ne pouvez pas payer le loyer ou la nourriture",
      links: "Pages officielles", limit: "Délai indiqué pour contester :", appeal: "Voir les démarches pour contester",
      steps: "Voir les démarches et l’aide" },
  };

  // The time limit always comes from the program's entry on the appeals page.
  function disagreeHtml(r, fr) {
    const words = L[fr ? "fr" : "en"];
    const d = r.overpaid.disagree;
    if (d.ask) return `<p>${esc(ASK[fr ? "fr" : "en"])}</p>`;
    const route = appeals.routes.find(x => x.key === d.appeal);
    const limit = !route.first ? "" : `<p>${d.limit || words.limit} ${esc(route.first.deadline)}</p>`;
    const see = kit().action({ href: `/guides/appeals#topic-${d.appeal}`, title: `${words.appeal}<span class="sr-only">: ${esc(r.name)}</span>`, icon: "scale", attrs: `data-topic-open="appeals" data-topic-section="${d.appeal}"` });
    return `${d.text ? `<p>${esc(d.text)}</p>` : ""}${limit}${kit().actions([see])}`;
  }

  function cardHtml(r, link) {
    const fr = r.region === "QC";
    const w = L[lang(r)];
    const part = (title, html) => html ? `<h4 class="appeal-more-h">${title}</h4>${html}` : "";
    const over = r.overpaid.how.length ? paras(r.overpaid.how) : `<p>${esc(NO_METHOD[lang(r)])}</p>`;
    const dates = r.paid.datesUrl ? `<p>${link(w.dates, r.paid.datesUrl)}</p>` : "";
    const ready = r.late.ready.length ? `<ul class="appeal-list">${r.late.ready.map(x => `<li>${esc(x)}</li>`).join("")}</ul>` : "";
    const links = [...r.links, ...r.sources].map(x => `<li>${link(x.label, x.url)}</li>`).join("");
    return `<section class="appeal-card pay-card" id="topic-${r.key}"><details class="k-more k-card"><summary><h3 class="k-more-t topic-sub" tabindex="-1">${esc(r.name)}</h3></summary><div class="k-more-b">
<div class="appeal-steps"><h4 class="appeal-more-h">${w.late}</h4><p>${waitHtml(r)}</p>${paras(r.late.how)}${r.phones.map(p => phoneHtml(p, fr)).join("")}
<div class="appeal-next"><h4 class="appeal-more-h">${w.over}</h4>${over}${paras(r.overpaid.smaller)}</div></div>
<details class="topic-more"><summary>${w.more}<span class="sr-only">: ${esc(r.name)}</span></summary><div class="appeal-steps">${part(w.disagree, disagreeHtml(r, fr))}${part(w.paid, paras(r.paid.text) + dates)}${part(w.wrong, r.wrong ? paras(r.wrong.text) : "")}${part(w.bank, r.bank ? paras(r.bank.text) : "")}${part(w.report, r.report ? paras(r.report.text) : "")}${part(w.emergency, r.emergency ? paras(r.emergency.text) : "")}${part(w.ready, ready)}</div>${part(w.links, `<ul class="topic-links">${links}</ul>`)}</details></div></details></section>`;
  }
  const cardsHtml = (section, link) => section.cards.map(r => cardHtml(r, link)).join("");

  // The inside of a guide's "late or wrong payment" row: no heading, no wrapper section.
  function guideBody(id, uiLang, t) {
    const r = byId[id];
    if (!r) return "";
    const fr = r.region === "QC";
    const w = L[lang(r)];
    const p = r.phones[0];
    // Who to call comes before the button: some numbers are only application or intake lines.
    const steps = kit().action({ href: `/guides/payments#topic-${r.key}`, title: t("payments.steps", uiLang), icon: "money", attrs: `data-open-topic="payments" data-topic-section="${r.key}"` });
    return `<div class="pay-body"><div lang="${lang(r)}"><h4 class="pay-h">${w.when}</h4><p>${waitHtml(r)}</p><h4 class="pay-h">${w.who}</h4><p>${line(r.late.how[0])}</p>${p ? phoneHtml(p, fr) : ""}</div>${kit().actions([steps])}</div>`;
  }
  function guideHtml(id, uiLang, t) {
    const body = guideBody(id, uiLang, t);
    return body && `<section class="guide-block pay-guide"><h2 class="guide-h">${t("guide.payments", uiLang)}</h2>${body}</section>`;
  }

  return { routes, byId, topic, cardsHtml, guideBody, guideHtml, NOT_PUBLISHED, ASK };
});
