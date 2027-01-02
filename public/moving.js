/* Moving to another province: the one source for the topic page, the static page
   and the short plan tool. Facts and quotes: research/2026-12-moving/MOVING.md.
   The tool only reads the saved province; it never saves a choice. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.AbilityFinderMoving = factory();
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const esc = text => String(text).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

  /* Official pages: id -> [label, url, language]. */
  const pages = {};
  const add = (base, list) => list.forEach(([id, label, path, lang]) => { pages[id] = { label, url: base + path, lang }; });
  const ca = "https://www.canada.ca/en/";
  const cra = `${ca}revenue-agency/services/`;
  const forms = `${cra}forms-publications/`;
  const folio = `${cra}tax/technical-information/income-tax/income-tax-folios-index/`;
  add(ca, [
    ["change", "Canada: change your address", "government/change-address.html"],
    ["cdpay", "Canada Disability Benefit: payments", "services/benefits/disability/canada-disability-benefit/payments.html"],
    ["cdb", "Canada Disability Benefit: after you apply", "services/benefits/disability/canada-disability-benefit/after-apply.html"],
    ["cpppay", "CPP disability: while you receive it", "services/benefits/publicpensions/cpp-disability-benefit/receive-benefits.html"],
    ["cppq", "CPP disability: who can apply", "services/benefits/publicpensions/cpp-disability-benefit/eligibility.html"],
    ["oas", "Old Age Security: while you receive it", "services/benefits/publicpensions/old-age-security/while-receiving.html"],
    ["rdsp", "Registered Disability Savings Plan", "employment-social-development/programs/disability/savings/apply.html"],
    ["rdspout", "Disability savings plan: taking money out", "employment-social-development/programs/disability/savings/withdraw.html"],
    ["fin", "Finance Canada: Canada Social Transfer", "department-finance/programs/federal-transfers/canada-social-transfer.html"],
    ["cha", "Canada Health Act annual report", "health-canada/services/publications/health-system-services/canada-health-act-annual-report-2024-2025.html"],
    ["care", "Health Canada: how public health coverage works", "health-canada/services/health-care-system/canada-health-care-system-medicare/canada-health-act/how-publicly-funded-coverage-works.html"],
  ]);
  add(cra, [
    ["dtc", "CRA: your disability tax credit decision", "tax/individuals/segments/tax-credits-deductions-persons-disabilities/disability-tax-credit/cra-decision-dtc.html"],
    ["move", "CRA: moving expenses", "tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-21900-moving-expenses.html"],
    ["pecra", "CRA: Prince Edward Island programs", "child-family-benefits/provincial-territorial-programs/province-prince-edward-island.html"],
    ["nlcra", "CRA: Newfoundland and Labrador programs", "child-family-benefits/provincial-territorial-programs/province-newfoundland-labrador.html"],
  ]);
  add(forms, [
    ["ccb", "CRA: Canada Child Benefit guide", "publications/t4114/canada-child-benefit.html"],
    ["cgeb", "CRA: Groceries and Essentials Benefit guide", "publications/rc4210/canada-groceries-essentials-benefit.html"],
    ["taxpack", "CRA: which tax package to use", "tax-packages-years/general-income-tax-benefit-package/5000-g.html"],
  ]);
  add(folio, [
    ["ties", "CRA: your province of residence", "series-5-international-residency/folio-1-residency/income-tax-folio-s5-f1-c1-determining-individual-s-residence-status.html"],
    ["medical", "CRA: medical expenses", "series-1-individuals/folio-1-health-medical/income-tax-folio-s1-f1-c1-medical-expense-tax-credit.html"],
  ]);

  const ab = "https://www.alberta.ca/";
  const aish = "https://manuals.alberta.ca/dia-policy-manual/aish-adap-program-policy/";
  const abis = "https://manuals.alberta.ca/income-and-employment-supports-policy-manual/income-support-program/etw-and-bfe-policy-procedures/";
  add(ab, [
    ["acfb", "Alberta child and family benefit", "alberta-child-and-family-benefit"],
    ["abemerg", "Alberta: Income Support", "income-support-eligibility"],
    ["abcancel", "Alberta: cancel your health card", "ahcip-cancel-card"],
    ["abmove", "Alberta: health coverage when you move in", "ahcip-moving-to-alberta"],
    ["abdrug", "Alberta: Non-Group drug coverage", "non-group-coverage"],
    ["aadl", "Alberta Aids to Daily Living: who can get it", "aadl-eligibility-and-application-for-benefits"],
    ["ablic", "Alberta: exchange a driver’s licence", "exchange-non-alberta-licences"],
  ]);
  add(aish, [
    ["abkeep", "AISH and ADAP manual: keeping eligibility", "eligibility/maintaining-eligibility/"],
    ["abres", "AISH and ADAP manual: living in Alberta", "eligibility/ordinarily-resident-in-alberta/"],
    ["abapply", "AISH and ADAP manual: applying", "eligibility/applying-for-aish-and-adap/"],
    ["abmoving", "AISH and ADAP manual: moving costs", "benefits/personal-benefits/moving/"],
  ]);
  add(abis, [
    ["about", "Income Support manual: people not in Alberta", "04-limited-ineligible-groups/persons-not-in-alberta/"],
    ["abreloc", "Income Support manual: relocation", "07-supplementary-benefits/relocation-allowance/"],
    ["abother", "Income Support manual: paid by another province", "08-income/income-support-recipients-from-other-provinces-and-territories/"],
  ]);
  add("https://", [
    ["aadlguide", "Alberta Aids to Daily Living: client guide (PDF)", "open.alberta.ca/dataset/fbbc8401-247b-4265-9b0c-0fe5f71b65c9/resource/c7a1d53f-72ea-4db2-8976-cec5b9671140/download/pphs-aadl-guide-for-clients-2026-08.pdf"],
    ["fscd", "FSCD manual: eligibility", "manuals.alberta.ca/fscd-policy-manual/section-4-program-eligibility/4-1-eligibility-for-fscd-program/"],
  ]);

  const bcgov = "https://www2.gov.bc.ca/gov/content/";
  const bcp = `${bcgov}governments/policies-for-government/bcea-policy-and-procedure-manual/`;
  const bch = `${bcgov}health/health-drug-coverage/`;
  add(bcp, [
    ["bcres", "B.C. assistance manual: residency", "eligibility/residency"],
    ["bcreport", "B.C. assistance manual: monthly reporting", "eligibility/monthly-reporting-requirements"],
    ["bcmove", "B.C. assistance manual: moving costs", "general-supplements-and-programs/moving-transportation-and-living-costs"],
    ["bcpwd", "B.C. assistance manual: PWD designation", "pwd-designation-and-application/designation-application"],
    ["bcapply", "B.C. assistance manual: applying", "application-and-intake/application-requirements"],
  ]);
  add(bch, [
    ["bcleave", "B.C.: leaving the province", "msp/bc-residents/managing-your-msp-account/leaving-bc-permanently"],
    ["bcwait", "B.C.: health coverage wait period", "msp/bc-residents/eligibility-and-enrolment/how-to-enrol/coverage-wait-period"],
    ["bcfair", "B.C.: Fair PharmaCare", "pharmacare-for-bc-residents/who-we-cover/fair-pharmacare-plan"],
  ]);
  add("https://www", [
    ["bchome", "B.C. home and community care policy (PDF)", "2.gov.bc.ca/assets/gov/health-safety/home-community-care/accountability/hcc-policy-manual/2_hcc_policy_manual_chapter_2.pdf"],
    ["clbc", "Community Living BC: eligibility (PDF)", ".communitylivingbc.ca/wp-content/uploads/Eligibility-Info-for-Families-Final.pdf"],
    ["bcautism", "B.C. autism handbook (PDF)", "2.gov.bc.ca/assets/gov/health/managing-your-health/autism/autism_handbook_english.pdf"],
    ["icbc", "ICBC: moving to B.C.", ".icbc.com/driver-licensing/moving-bc"],
    ["bcrap", "BC Housing: Rental Assistance Program", ".bchousing.org/housing-assistance/rental-assistance-programs/RAP"],
  ]);

  const skpub = "https://publications.saskatchewan.ca/api/v1/products/";
  const skres = "https://www.saskatchewan.ca/residents/";
  add(skpub, [
    ["saidreg", "SAID regulations (PDF)", "82417/formats/94463/download"],
    ["sisreg", "SIS regulations (PDF)", "101721/formats/112434/download"],
    ["sismanual", "SIS policy manual (PDF)", "101659/formats/112381/download"],
    ["sail", "SAIL general policies (PDF)", "11690/formats/106724/download"],
    ["skhome", "Saskatchewan home care manual (PDF)", "22841/formats/29232/download"],
  ]);
  add(skres, [
    ["said", "Saskatchewan: SAID", "family-and-social-support/people-with-disabilities/income-support-for-people-with-disabilities"],
    ["skdrug", "Saskatchewan Drug Plan", "health/prescription-drug-plans-and-health-coverage/extended-benefits-and-drug-plan/saskatchewan-drug-plan"],
    ["skautism", "Saskatchewan: autism services", "health/accessing-health-care-services/health-services-for-people-with-disabilities/autism-services"],
  ]);
  add("https://", [
    ["saidmanual", "SAID policy manual, 2018 (PDF)", "pubsaskdev.blob.core.windows.net/pubsask-prod/35930/35930-SAID-Policy-Manual.pdf"],
    ["skhealth", "eHealth Saskatchewan: health coverage", "www.ehealthsask.ca/residents/health-cards/apply-for-a-health-card/eligibility-for-health-benefits"],
    ["skloan", "SaskAbilities: equipment loans", "www.saskabilities.ca/services/independent-living/special-needs-equipment/"],
    ["sgi", "SGI: driver’s licence", "sgi.sk.ca/handbook/-/knowledge_base/drivers/saskatchewan-driver-s-licence-program"],
  ]);

  const mbgov = "https://www.gov.mb.ca/";
  const mblaw = "https://web2.gov.mb.ca/laws/";
  add(mbgov, [
    ["mbleave", "Manitoba EIA manual: moving out", "fs/eia_manual/sec6/6_7.html"],
    ["mbres", "Manitoba EIA manual: residence", "fs/eia_manual/sec6/6_4.html"],
    ["mbout", "Manitoba Health: leaving for good", "health/mhsip/leavingpermanently.html"],
    ["mbin", "Manitoba Health: moving to Manitoba", "health/mhsip/movingtomanitoba.html"],
    ["mbhome", "Manitoba home care: questions", "health/homecare/faq.html"],
  ]);
  add(mblaw, [
    ["mbsupports", "Manitoba Supports regulation", "regs/current/164-2022.php?lang=en"],
    ["mblicence", "Manitoba driver licensing law", "statutes/ccsm/d104.php"],
  ]);
  add("https://", [
    ["mbchair", "Manitoba Wheelchair Program manual (PDF)", "static1.squarespace.com/static/5e5fdbde5ec1e57e3aaf5443/t/697b9332a4184a0583c3811e/1769706291905/policy+manual+-+Jan+2026.pdf"],
    ["mbpark", "Manitoba Possible: parking permits", "www.manitobapossible.ca/parking-permits"],
  ]);

  const on = "https://www.ontario.ca/";
  const odsp = `${on}document/ontario-disability-support-program-policy-directives-income-support/`;
  const ow = `${on}document/ontario-works-policy-directives/`;
  add(`${on}page/`, [
    ["onodsp", "ODSP: rights and responsibilities", "rights-and-responsibilities-ontario-disability-support-program-clients-and-beneficiaries"],
    ["onows", "Ontario Works: rights and responsibilities", "rights-and-responsibilities-ontario-works-clients-and-beneficiaries"],
    ["otb", "Ontario Trillium Benefit", "ontario-trillium-benefit"],
    ["onout", "Ontario: health coverage outside Ontario", "ohip-coverage-outside-ontario?redirect_id=page%2Fohip-coverage-across-canada&redirect_year=2024"],
    ["onin", "Ontario: apply for a health card", "apply-ohip-and-get-health-card"],
    ["ondrug", "Ontario: prescription drug coverage", "get-coverage-prescription-drugs"],
    ["onadp", "Ontario Assistive Devices Program", "assistive-devices-program"],
    ["onlic", "Ontario: exchange a driver’s licence", "exchange-out-province-drivers-licence"],
  ]);
  add(odsp, [["onpresc", "ODSP directive: disability", "12-disability"]]);
  add(ow, [["owres", "Ontario Works directive: residency", "31-residency-requirements"], ["owemerg", "Ontario Works directive: emergency help", "23-emergency-assistance"]]);

  const rq = "https://www.retraitequebec.gouv.qc.ca/fr/citoyens/";
  add(rq, [
    ["qcfam", "Retraite Québec : la famille quitte le Québec", "enfants/allocation-famille/famille-quitte-quebec", "fr"],
    ["qcseh", "Retraite Québec : supplément pour enfant handicapé", "enfants/enfant-handicape/supplement-enfant-handicape", "fr"],
    ["qcrente", "Retraite Québec : rente d’invalidité", "invalidite/prestations-invalidite-regime-rentes-quebec/rente-invalidite", "fr"],
  ]);
  add("https://", [
    ["qcpark", "SAAQ : vignette de stationnement (PDF)", "saaq.gouv.qc.ca/blob/saaq/documents/publications/vignette-stationnement-handicapees.pdf", "fr"],
    ["qclic", "SAAQ : permis d’ailleurs", "saaq.gouv.qc.ca/permis-conduire/permis-canadien-etranger", "fr"],
    ["qchlm", "OMHM : critères d’admissibilité", "www.omhm.qc.ca/fr/soumettre-une-demande/criteres-dadmissibilite", "fr"],
    ["qcassist", "Québec : aide sociale et solidarité sociale", "www.quebec.ca/famille-et-soutien-aux-personnes/programmes-assistance-sociale-aide-financiere/presentation-programmes-aide-financiere/programme-aide-sociale-programme-solidarite-sociale", "fr"],
    ["qcbase", "Québec : revenu de base", "www.quebec.ca/famille-et-soutien-aux-personnes/programmes-assistance-sociale-aide-financiere/presentation-programmes-aide-financiere/programme-revenu-base", "fr"],
    ["qclaw", "Québec : règlement sur l’aide aux personnes, article 20", "www.legisquebec.gouv.qc.ca/fr/document/rc/A-13.1.1%2C%20r.%201", "fr"],
    ["qcramq", "RAMQ : conditions d’admissibilité", "www.ramq.gouv.qc.ca/fr/citoyens/assurance-maladie/connaitre-conditions-admissibilite", "fr"],
    ["qcinscr", "RAMQ : s’inscrire à l’assurance maladie", "www.ramq.gouv.qc.ca/fr/citoyens/assurance-maladie/informations-inscription", "fr"],
    ["qcmed", "RAMQ : assurance médicaments", "www.ramq.gouv.qc.ca/fr/citoyens/assurance-medicaments", "fr"],
  ]);

  const nbsd = "https://www2.gnb.ca/content/gnb/en/departments/";
  const nbt = "https://www.gnb.ca/en/topic/";
  add(nbsd, [
    ["nbres", "New Brunswick social assistance manual: residency", "social_development/policy_manual/intake_and_continuingeligibility0/content/residency.html"],
    ["nbfaq", "New Brunswick disability support: questions", "social_development/persons_disabilities/content/questions.html"],
    ["nbleave", "New Brunswick Medicare: leaving", "health/DrugPlans/content/medicare/LeavingNewBrunswick.html"],
    ["nbcard", "New Brunswick Medicare: apply for a card", "health/DrugPlans/content/medicare/ApplyingforaCard.html"],
  ]);
  add(nbt, [
    ["nbdrug", "New Brunswick Drug Plan", "health-wellness/nb-drug-plans/enrol-drug-plan.html"],
    ["nbhome", "New Brunswick Extra-Mural Program", "health-wellness/medicare-plans-programs/extra-mural.html"],
    ["nblic", "New Brunswick: licences for new residents", "driving-transportation/driving-licensing/licences-new-residents.html"],
  ]);

  const ns = "https://novascotia.ca/";
  const nsw = "https://www.novascotia.ca/";
  add(ns, [
    ["nsia", "Nova Scotia Income Assistance manual (PDF)", "coms/employment/documents/ESIA_Program_Policy_Manual.pdf"],
    ["nsdsp", "Nova Scotia Disability Support Program policy (PDF)", "coms/disabilities/documents/Disability_Support_Program_Policies.pdf"],
    ["nslic", "Nova Scotia: driver’s licence", "sns/paal/rmv/paal269.asp"],
  ]);
  add(nsw, [
    ["nsleave", "Nova Scotia health insurance: eligibility", "nova-scotia-health-insurance-program-eligibility"],
    ["nsin", "Nova Scotia: health card when you move in", "healthcare-coverage-if-you-move-nova-scotia-health-card"],
    ["nsfam", "Nova Scotia Family Pharmacare", "register-family-pharmacare-program"],
  ]);

  const pe = "https://www.princeedwardisland.ca/";
  const peInfo = `${pe}en/information/`;
  add(`${pe}sites/default/files/`, [
    ["pehand", "PEI Social Assistance handbook (PDF)", "publications/dpcec-3265_social_assistance_handbook_2022_-_5.5x8.5_-_digital.pdf"],
    ["pereg", "PEI Social Assistance regulations (PDF)", "legislation/s04-3g-social_assistance_act_regulations.pdf"],
  ]);
  add(peInfo, [
    ["pesa", "PEI Social Assistance", "social-development-and-seniors/social-assistance-program"],
    ["peaas", "PEI AccessAbility Supports", "social-development-and-seniors/accessability-supports"],
    ["pecard", "PEI: health card", "health-pei/pei-health-card"],
    ["pelic", "PEI: driving with an out-of-province licence", "transportation-and-infrastructure/driving-with-an-out-of-province-license"],
    ["peautism", "PEI: autism funding", "education-and-early-years/autism-funding"],
  ]);
  add("https://www.princeedwardisland.ca/en/service/", [["pecardnew", "PEI: apply for a health card", "apply-for-pei-health-card"]]);

  const nl = "https://www.gov.nl.ca/";
  add(nl, [
    ["nlres", "NL Income Support manual: residency (PDF)", "sswb/policymanual/files/policymanual-pdf-is-elig-residency-required.pdf"],
    ["nlis", "NL Income Support: apply", "sswb/income-support/application/"],
    ["nlmcp", "NL health card: questions", "hcs/faq/mcp/"],
    ["nldb", "Newfoundland and Labrador Disability Benefit", "sswb/newfoundland-and-labrador-disability-benefit/"],
    ["nlhome", "NL Home Support handbook (PDF)", "hcs/files/personsdisabilities-pdf-home-support-program-client-handbook.pdf"],
    ["nllic", "NL: licences for new residents", "motorregistration/new-residents-and-visitors/licence-application-process/"],
  ]);

  const healthReport = `${ca}health-canada/services/publications/health-system-services/canada-health-act-annual-report-2024-2025.html`;
  add(healthReport, [
    ["ythc", "Health Canada: Yukon health coverage", "#a3.11.3"],
    ["nuhc", "Health Canada: Nunavut health coverage", "#a3.13.3"],
  ]);
  const yk = "https://yukon.ca/en/";
  add(yk, [
    ["ytsa", "Yukon: social assistance", "legal-and-social-supports/supports-adults-and-seniors/apply-social-assistance"],
    ["ytcard", "Yukon: apply for a health care card", "health-and-wellness/care-services/apply-health-care-card"],
    ["ytcover", "Yukon: your health care coverage", "health-and-wellness/care-services/find-out-about-your-health-care-coverage"],
    ["ytlic", "Yukon: transfer your driver’s licence", "transfer-licence-registration"],
  ]);
  add("https://www.gov.nu.ca/en/", [
    ["nuia", "Nunavut: Income Assistance", "social-supports/income-assistance-program"],
    ["nucard", "Nunavut: health care cards", "health/nunavut-health-care-cards-qa"],
  ]);
  const nt = "https://gnwt.ca/";
  const ntHealth = `${nt}health-and-wellness/health-care-card-and-benefits/`;
  add(nt, [
    ["ntia", "NWT Income Assistance", "family-and-social-supports/income-security/income-assistance-program"],
    ["ntdis", "NWT Income Assistance for Seniors and Persons with Disabilities", "family-and-social-supports/income-support/income-assistance-seniors-and-persons-disabilities"],
    ["ntreg", "NWT Income Assistance Regulations (PDF)", "sites/default/files/documents/Income%20Assistance%20Regulations_0.pdf"],
    ["ntdisreg", "NWT senior and disability assistance regulations (PDF)", "sites/default/files/documents/Income%20Assistance%20for%20Seniors%20and%20Persons%20with%20Disabilities%20Regulations_0.pdf"],
    ["nthome", "NWT Home and Community Care", "health-and-wellness/health-care-services/home-and-community-care"],
  ]);
  add(ntHealth, [
    ["ntout", "NWT health coverage: moving away", "nwt-health-care-card-and-basic-coverage/moving-away-nwt"],
    ["ntin", "NWT health coverage: moving in", "moving-nwt-and-your-health-coverage"],
    ["nthc", "NWT health card: apply", "nwt-health-care-card-and-basic-coverage/applying-health-care"],
    ["ntehb", "NWT Extended Health Benefits: apply", "extended-health-benefits/apply-or-renew-extended-health-benefits"],
    ["ntmetis", "NWT Métis Health Benefits: apply", "applying-metis-health-benefits-program"],
  ]);
  add("https://www.idmv.inf.gov.nt.ca/", [
    ["ntlic", "NWT: transfer a driver’s licence", "Drivers/Drivers/Transfer-an-NWT-drivers-licence"],
  ]);

  /* One row: a short label, the lines shown, the lines behind "More". */
  const row = (label, src, lines, more = []) => ({ label, src: src.split(" "), lines: [].concat(lines), more: [].concat(more) });
  const licence = (src, time) => row("Driver’s licence", src, time);

  const provinces = [
    { code: "AB", name: "Alberta", leave: [
      row("AISH and ADAP", "abkeep abres", ["Report the move as soon as you can.", "They stop once Alberta decides you no longer live there."]),
      row("Income Support", "about", "Only for people in Alberta."),
      row("Moving help", "abmoving abreloc", ["AISH, ADAP and Income Support may help with a move to another province for money or family support.", "Ask before you book.", "Income Support: you may have to repay the moving costs if you apply in Alberta again within 12 months."]),
      row("Health card", "abcancel", ["Cancel it.", "You are covered for the month you leave and the next 2 months."]),
      row("Equipment", "aadlguide", "Return beds, lifts, wheelchairs and children’s equipment owned by AADL."),
      row("Trips", "abres", "AISH and ADAP can approve time away for up to six months in a year."),
    ], arrive: [
      row("AISH and ADAP", "abapply abres", ["You must already live in Alberta to apply.", "A new medical report is part of it."]),
      row("Income Support", "abother", ["Alberta normally won’t pay for a month another province already paid.", "Exceptions include leaving abuse or moving for a job."]),
      row("Emergency help", "abemerg", "Open 24 hours."),
      row("Health card", "abmove", ["Apply within 3 months.", "It starts on the first day of the third month."]),
      row("Drug plan (Non-Group)", "abdrug", ["Apply within 4 months and it starts with your health card.", "There is a monthly premium."]),
      row("Equipment (AADL)", "aadl", "You need an Alberta health card."),
      row("Children (FSCD)", "fscd", "Your child must live in Alberta."),
      licence("ablic", "Switch to an Alberta licence within 90 days."),
    ] },
    { code: "BC", name: "British Columbia", leave: [
      row("Disability assistance", "bcres bcreport", ["Only for people living in B.C.", "Put the move on your monthly report."]),
      row("Moving help", "bcmove", ["May be possible, for example for a confirmed job.", "Get a quote and approval first."]),
      row("Health card", "bcleave", ["Tell Health Insurance BC.", "You are covered for the rest of the month and two more months."]),
      row("PharmaCare", "bcleave", "It stops when you move for good."),
    ], arrive: [
      row("Disability assistance", "bcpwd", ["You need B.C.’s own PWD designation.", "On CPP disability? There is a shorter form."]),
      row("While you apply", "bcpwd bcapply bcmove", ["You can ask for income assistance while you apply, and faster help if it is urgent.", "B.C. does not pay for a move to B.C."]),
      row("Health card", "bcwait", ["Apply as soon as you arrive.", "The wait is the rest of the month plus two months."]),
      row("Fair PharmaCare", "bcfair", "Needs active MSP coverage."),
      row("Home support", "bchome", ["Three months in B.C. for some subsidized care.", "Nursing and rehabilitation at home have no such rule.", "The wait can be waived in some cases."]),
      row("CLBC", "clbc", ["You can apply before you move.", "Services start once you live in B.C."]),
      row("Autism", "bcautism", ["Bring the diagnosis report.", "B.C. may ask for a new one."]),
      licence("icbc", "Switch to a B.C. licence within 90 days."),
      row("Rental Assistance Program", "bcrap", "12 months in B.C."),
    ] },
    { code: "SK", name: "Saskatchewan", leave: [
      row("SAID", "saidreg", ["It can stop when you move away.", "Report your new address right away.", "The stop date is not published."]),
      row("SIS", "sisreg", "Report the move."),
      row("Health card", "skhealth", "Covered for the rest of the month and the next two full months."),
      row("Equipment", "sail skloan", "Return SAIL and SaskAbilities loans."),
    ], arrive: [
      row("SAID", "said saidmanual", ["It needs its own disability assessment.", "A 2018 manual says people on CPP disability skip it.", "SAID changed in 2026, so ask."]),
      row("SIS", "sismanual", "It can pay while you wait for SAID."),
      row("Health card", "skhealth", "It may start on the first day of the third month."),
      row("Drug plan", "skdrug", "Needs Saskatchewan health coverage."),
      row("Equipment (SAIL)", "sail", ["Nothing until your health coverage starts.", "SAIL does not repair equipment you own."]),
      row("Home care", "skhome", "You can ask while your health card is on its way."),
      row("Children’s autism funding", "skautism", "A diagnosis from another province is reviewed first."),
      licence("sgi", "You can drive with your valid old licence for 90 days."),
    ] },
    { code: "MB", name: "Manitoba", leave: [
      row("EIA", "mbleave", "It stops on the first of the month after you leave."),
      row("Manitoba Supports", "mbsupports", ["Report your new address.", "The stop date is not published."]),
      row("Health card", "mbout", ["You stay covered for the month you arrive in your new province plus two more months.", "Personal care home benefits are not included."]),
      row("Home care", "mbhome", "It stops when you move."),
      row("Wheelchair program", "mbchair", ["The chair may have to go back.", "Ask first."]),
    ], arrive: [
      row("EIA", "mbres", ["No minimum time in Manitoba.", "Urgent needs can be met first."]),
      row("Manitoba Supports", "mbsupports", "No medical assessment if you get CPP disability."),
      row("Health card", "mbin", ["Apply within three months.", "It starts on the first day of the third month."]),
      row("Home care", "mbhome", ["It waits for health coverage.", "You may have to pay until then."]),
      row("Wheelchair program", "mbchair", "You need a Manitoba health number."),
      row("Parking permit", "mbpark", "Get a Manitoba one within three months."),
      licence("mblicence", "You can drive with your valid old licence for three months."),
    ] },
    { code: "ON", name: "Ontario", leave: [
      row("ODSP and Ontario Works", "onodsp onows", ["Report the move.", "The last payment date is not published."]),
      row("Overpayments", "onows", "You must repay an overpayment even after you leave."),
      row("Health card", "onout", ["Covered to the end of the second full month after you leave.", "Not drugs outside hospital, ambulances, home care or devices."]),
      row("Drug plan", "ondrug", "It does not pay for prescriptions filled outside Ontario."),
    ], arrive: [
      row("ODSP", "onpresc", ["On CPP or QPP disability? The disability test is skipped.", "The money rules still apply."]),
      row("Ontario Works", "owres owemerg", ["No minimum time in the area.", "You can ask for emergency help on first contact."]),
      row("Health card", "onin", ["No waiting period.", "You must be in Ontario for 153 of your first 183 days.", "Apply in person with three documents."]),
      row("Equipment (ADP)", "onadp", ["You need an Ontario health card.", "It does not pay for repairs."]),
      licence("onlic", "Your valid old licence works for 60 days."),
    ] },
    { code: "QC", name: "Quebec", leave: [
      row("Allocation famille", "qcfam", ["Elle prend fin si vous quittez le Québec pour de bon.", "Appelez Retraite Québec dès que possible."]),
      row("Assurance maladie", "cha", "Jusqu’à trois mois après votre départ."),
      row("Assurance médicaments publique", "cha", "Elle prend fin le jour du départ."),
      row("Aide sociale et solidarité sociale", "qcassist qclaw", ["Il faut habiter au Québec.", "La date du dernier versement n’est pas publiée. Demandez-la.", "Absence de plus de 7 jours consécutifs au cours du même mois civil ou de plus de 15 jours au total dans ce mois ?", "Sauf exceptions, le programme considère alors que vous ne résidez plus au Québec."]),
    ], arrive: [
      row("Aide sociale et solidarité sociale", "qcassist", ["Il faut habiter au Québec. Appelez le 1 877 767-8773.", "Pour la solidarité sociale, il faut un rapport médical."]),
      row("Assurance maladie", "qcramq qcinscr", ["Inscrivez-vous à la RAMQ dès votre arrivée.", "Elle commence après un délai de 3 mois maximum.", "Votre ancienne province vous couvre pendant ce temps."]),
      row("Assurance médicaments", "qcmed", ["Elle est obligatoire si vous vous établissez au Québec.", "Le régime public est pour les personnes sans accès à un régime privé."]),
      row("Revenu de base", "qcbase", "Il faut en général 66 mois de solidarité sociale au cours des 72 derniers mois. Les mois de rente d’invalidité reçue en résidant au Québec comptent aussi."),
      row("Supplément pour enfant handicapé", "qcseh", "Il faut d’abord recevoir l’Allocation famille."),
      row("Rente d’invalidité", "qcrente", "La décision d’un autre organisme ne donne pas droit automatiquement à la rente du RRQ."),
      row("Vignette de stationnement", "qcpark", "Celle d’une autre province est reconnue pour les visiteurs si elle porte le symbole du fauteuil roulant."),
      row("Permis de conduire", "qclic", "Vous pouvez conduire avec votre permis actuel, s’il est valide, jusqu’à 6 mois consécutifs."),
      row("HLM à Montréal", "qchlm", "12 mois dans la région au cours des deux dernières années."),
    ] },
    { code: "NB", name: "New Brunswick", leave: [
      row("Social assistance", "nbres", "Only for people living in New Brunswick."),
      row("Benefits", "nbfaq", "They cannot be moved from one province to another."),
      row("Health card", "nbleave", "Covered for three months, counting the month you move."),
      row("Drug Plan", "nbdrug", ["Tell the plan and Medicare before you go.", "Ask about a 90-day supply."]),
    ], arrive: [
      row("Benefits", "nbfaq", ["Benefits from another province cannot be moved here.", "You apply again."]),
      row("Health card", "nbcard", ["Apply once you have moved.", "It starts on the first day of the third month after the month you move.", "Example: move July 20, covered October 1."]),
      row("Drug Plan", "nbdrug", ["Apply after your Medicare card comes.", "Try to bring a 90-day supply."]),
      row("Home care (Extra-Mural)", "nbhome", "You can use it while your card is on its way."),
      licence("nblic", "Get a New Brunswick licence as soon as you live there."),
    ] },
    { code: "NS", name: "Nova Scotia", leave: [
      row("Income Assistance", "nsia", "Report the move right away, or before if you know."),
      row("Moving help", "nsia", ["May be possible for a confirmed job, or for health or safety.", "Ask first."]),
      row("Health card", "nsleave", "Covered to the end of the second month after you become a resident elsewhere."),
      row("Income Assistance Pharmacare", "nsia", "It normally ends on the last day of the month you stop qualifying."),
    ], arrive: [
      row("Income Assistance", "nsia", ["You must live in and be in Nova Scotia.", "Urgent help may come before all papers are in."]),
      row("Health card", "nsin", ["It usually starts on the first day of the third month.", "Example: arrive September 27, covered December 1."]),
      row("Disability Support Program", "nsdsp", ["Needs a Nova Scotia health card.", "You can write to the Minister to ask for a waiver, in some cases before you move.", "You then pay for the move and your interim coverage."]),
      row("Family Pharmacare", "nsfam", "Needs a current health card."),
      licence("nslic", "Get a Nova Scotia licence within 90 days."),
    ] },
    { code: "PE", name: "Prince Edward Island", leave: [
      row("Social Assistance", "pehand pereg", ["Report the move right away.", "It may be paid for the month you stop qualifying."]),
      row("Health card", "pecard", ["PEI covers you until your new coverage starts, at most until the first day of the third month after you move.", "Register in your new province within 30 days."]),
    ], arrive: [
      row("Social Assistance", "pesa pereg", ["Call 1-877-569-0546.", "Bring proof you live in PEI.", "Emergency help for up to one month is possible before approval."]),
      row("Health card", "pecardnew", ["Apply as soon as you arrive.", "It starts on the first day of the third month.", "Moving from another province? An Access PEI office can approve it the same day."], "Example: arrive July 4, covered October 1."),
      row("AccessAbility Supports", "peaas", ["You need a PEI health number, so apply for the health card first.", "PEI does its own assessment.", "You must be under 65 when you apply."]),
      row("Autism funding", "peautism", "School-age funding goes through AccessAbility Supports. Preschool funding starts with the Early Years Autism Service."),
      licence("pelic", ["Your old licence works for up to four months after you become a resident.", "No written or road test if you come from another province."]),
    ] },
    { code: "NL", name: "Newfoundland and Labrador", leave: [
      row("Income Support", "nlres", ["It normally stops at the end of the pay period when you leave.", "If you leave for a confirmed job, you may get 30 more days.", "You must repay anything paid beyond the allowed period."]),
      row("Health card", "nlmcp", "You stay covered for the month you arrive in your new province plus two more months."),
    ], arrive: [
      row("Income Support", "nlis", "Call 1-877-729-7888."),
      row("Health card", "nlmcp cha", ["Contact MCP as soon as you arrive.", "It starts on the first day of the third month after the month you arrive."]),
      row("Newfoundland and Labrador Disability Benefit", "nldb", ["No application.", "You need the Disability Tax Credit and a filed tax return."]),
      row("Home support", "nlhome", "Needs a provincial health card."),
      licence("nllic", "Switch your licence within three months."),
    ] },
    { code: "YT", name: "Yukon", leave: [
      row("Social assistance", "ytsa", ["It stops if you leave Yukon.", "The exception is approved medical travel or treatment for up to 6 months.", "Report changes right away."]),
      row("Health card", "cha ytcover", ["Tell Insured Health Services: 867-667-5209.", "Your old plan covers insured care during the new plan’s wait, up to three months."]),
    ], arrive: [
      row("Social assistance", "ytsa", ["You must live in Yukon.", "Call 867-667-5674 to book an intake appointment. Outside Whitehorse, call your local office.", "You can bring a support person."]),
      row("Health card", "ytcard ythc", ["Apply as soon as you arrive. A delay can change your start date.", "Coverage normally starts on the first day of the third month after the month you arrive.", "If another province or territory insured you, that plan covers insured care while you wait.", "You must register in person and bring proof that you live in Yukon.", "There is no wait for eligible newborns or children adopted by insured people.", "There is no wait for Canadian Armed Forces members and their families."]),
      licence("ytlic", ["Switch your licence within 120 days of moving.", "It is 30 days if you have an air-brake endorsement.", "From age 70, and for commercial drivers, you need a current driver’s medical."]),
    ] },
    { code: "NT", name: "Northwest Territories", leave: [
      row("Income Assistance", "ntreg", ["Regular Income Assistance stops when you leave.", "Report a change of residence or a move for medical care by the first of the month after you are paid.", "Assistance continues on trips of up to three months for medical care or approved exceptional reasons.", "The director may approve longer trips for those reasons in blocks of up to three months."]),
      row("Income Assistance for Seniors and Persons with Disabilities", "ntdisreg", ["Report a change of residence or a move for medical care within 60 days.", "Assistance normally stops if you leave for more than three months in your benefit period.", "It may continue for medical trips under six months.", "The director may approve medical trips over six months or other trips over three months."]),
      row("Health card", "ntout cha", ["Report your move with the Notification of Change Form.", "Insured care is covered during the new plan’s wait, up to three months."]),
    ], arrive: [
      row("Income Assistance", "ntia", ["You must live in the Northwest Territories, be at least 19 and need more than your income covers.", "Apply with all documents by the end of the month.", "Call 1-866-973-7252."]),
      row("Income Assistance for Seniors and Persons with Disabilities", "ntdis", ["You must live in the Northwest Territories and need more than your income covers.", "The program is for ages 19 to 59 with a permanent or long-term disability, or ages 60 and up.", "Apply yearly from July 1.", "Call 1-866-973-7252."]),
      row("Health card", "ntin nthc", ["Apply if you plan to live in the territory for more than a year.", "Here for a shorter job? You usually keep using your home health card.", "Coverage usually starts on the first day of the third month after arrival from within Canada.", "Apply online or send the form by email, mail or fax.", "Send proof of identity, your right to be in Canada and where you live."]),
      row("Extended Health Benefits", "ntehb", ["You need a valid NWT health card.", "Provide last year’s tax return information or alternate proof of income.", "You cannot get these benefits if you chose not to use another plan available to you."]),
      row("Métis Health Benefits", "ntmetis", ["You need a valid NWT health card and must live in the territory permanently.", "You must self-identify as Métis.", "You cannot be registered under the Indian Act or recognized as Inuk by an Inuit land claim organization.", "You need proof of membership with an eligible NWT Métis government or organization.", "You must use any employer or private insurance first."]),
      row("Home and Community Care", "nthome", ["You need a valid NWT health card.", "An assessment must find that home care best meets your needs."]),
      licence("ntlic", ["Transfer your licence within 30 days of moving.", "Go to a driver and vehicle office.", "For a class 1, 2, 3 or 4 licence, you need an NWT medical exam."]),
    ] },
    { code: "NU", name: "Nunavut", leave: [
      row("Health card", "cha nucard", ["Tell the Health Insurance Programs Office: 1-800-661-0833.", "Your old plan covers insured care during the new plan’s wait, up to three months."]),
    ], arrive: [
      row("Income Assistance", "nuia", ["You must live in Nunavut, be at least 18 and be in financial need.", "Contact your community Income Assistance Worker for an appointment.", "South Qikiqtani: 1-855-975-6580. North Qikiqtani: 1-800-567-1514.", "Kivalliq: 1-800-953-8516. Kitikmeot: 1-800-661-0845."]),
      row("Health card", "nucard nuhc", ["Send the New Health Care Coverage form with copies of your papers. It is free.", "Coverage usually starts on the first day of the third month after arrival.", "Day-one coverage includes newborns with an insured parent and permanent residents.", "It also includes returning or repatriated Canadians and returning permanent residents.", "It also includes people with a work visa for at least 12 months.", "Members of the Canadian Armed Forces and federal inmates get day-one coverage on discharge."]),
    ] },
  ];

  const federal = [
    row("Disability Tax Credit", "dtc", "Your approval stays until any end date on your notice."),
    row("Canada Disability Benefit", "cdb cdpay", ["Tell both Service Canada and the CRA your new address.", "Payments may stop if you do not."]),
    row("CPP disability", "cpppay cppq", ["Tell Service Canada your new address.", "If you live in Quebec and have worked there, apply for the Quebec plan (QPP) instead on your first application."]),
    row("Old Age Security and GIS", "oas", "Tell Service Canada."),
    row("Canada Child Benefit and the child disability benefit", "ccb", "Tell the CRA right away, or payments may stop."),
    row("Groceries and essentials benefit (the old GST/HST credit)", "cgeb", "Tell the CRA your new address right away."),
    row("Dental plan (CDCP)", "change", "Tell Service Canada your new address."),
    row("RDSP", "rdsp rdspout", ["Money in the plan does not affect provincial benefits.", "Withdrawals may affect benefits in Quebec, New Brunswick and Prince Edward Island.", "Ask first."]),
    row("Taxes", "ties taxpack", "Where you live on December 31 decides your province for that tax year."),
    row("Provincial credits", "otb pecra nlcra acfb", [
      "Those paid by the CRA can change after a move.",
      "Ontario: energy and property tax payments stop after the month you leave.",
      "PEI essentials benefit: you must live there on the first day of the quarter.",
      "Newfoundland and Labrador Disability Benefit: you must live there on the first day of the month.",
      "Alberta child and family benefit: starts the month after you become a resident.",
    ]),
    row("Moving costs", "move medical", [
      "You may claim costs if you move at least 40 km closer to work or school by the shortest public route.",
      "For a move to a more accessible home, up to $2,000 may count as a medical expense.",
      "This is for someone with a severe and prolonged mobility impairment or who lacks normal physical development.",
    ]),
    row("Health coverage", "cha care", ["Your old province or territory covers insured hospital and doctor care for up to three months.", "Drugs and ambulances may not be covered."]),
    row("Social assistance waits", "fin", ["A province or territory can lose federal money if it sets a wait for some groups.", "This includes Canadian citizens, permanent residents and protected persons without permanent residence.", "It also includes trafficking victims with a temporary resident permit."]),
  ];

  const sourcesFor = rows => [...new Set(rows.flatMap(r => r.src))].map(id => pages[id]);
  const byCode = Object.fromEntries(provinces.map(p => [p.code, p]));

  const PHONE = /\b1[- ]\d{3}[- ]\d{3}-\d{4}\b/g;
  const line = text => esc(text).replace(PHONE, n => `<a class="pay-tel" href="tel:${n.replace(/\D/g, "")}">${n}</a>`);
  const paras = lines => lines.map(x => `<p>${line(x)}</p>`).join("");
  const linkTo = (label, url) => `<a href="${esc(url)}" rel="noopener">${esc(label)}</a>`;

  /* The rows of one card, then "More" rows and sources in a closed expander. */
  function rowsHtml(rows, name, link = linkTo, fr = false) {
    const lang = fr ? ' lang="fr"' : "";
    const list = (items, key) => {
      const shown = items.filter(r => r[key].length);
      return shown.length ? `<dl class="k-pairs moving-rows"${lang}>${shown.map(r => `<div><dt>${esc(r.label)}</dt><dd>${paras(r[key])}</dd></div>`).join("")}</dl>` : "";
    };
    const sources = sourcesFor(rows).map(s => `<li${s.lang ? ` lang="${s.lang}"` : ""}>${link(s.label, s.url)}</li>`).join("");
    const note = fr ? '<p class="detail-about moving-note">Quebec’s rules are in French.</p>' : "";
    return `${note}${list(rows, "lines")}<details class="topic-more"><summary>More and official sources<span class="sr-only">: ${esc(name)}</span></summary>${list(rows, "more")}<h4 class="appeal-more-h">Official sources</h4><ul class="topic-links">${sources}</ul></details>`;
  }

  // The French note is for readers of the English site only.
  const forLang = (html, uiLang) => uiLang === "fr" ? html.replace(/<p class="detail-about moving-note">[^<]*<\/p>/g, "") : html;

  const placeName = p => p.code === "NT" ? `the ${p.name}` : p.name;

  function planHtml(from, to, uiLang = "en") {
    const a = Object.prototype.hasOwnProperty.call(byCode, from) && byCode[from];
    const b = Object.prototype.hasOwnProperty.call(byCode, to) && byCode[to];
    if (!a || !b) return "";
    if (a === b) return '<p class="moving-same">Pick two different provinces or territories.</p>';
    const part = (title, rows, fr) => `<section class="moving-part"><h3 class="topic-sub">${esc(title)}</h3>${rowsHtml(rows, title, linkTo, fr)}</section>`;
    return forLang(part(`Before you leave ${placeName(a)}`, a.leave, a.code === "QC")
      + part(`When you get to ${placeName(b)}`, b.arrive, b.code === "QC")
      + part("What carries on", federal, false), uiLang);
  }

  /* A province or federal section of the topic page. */
  function sectionHtml(section, link, uiLang = "en") {
    if (!section.province) return rowsHtml(federal, section.heading, link);
    const p = byCode[section.province];
    const fr = p.code === "QC";
    return forLang([[`Leaving ${placeName(p)}`, p.leave], [`Moving to ${placeName(p)}`, p.arrive]].map(([title, rows]) =>
      `<details class="k-more moving-card"><summary><h3 class="k-more-t">${esc(title)}</h3></summary><div class="k-more-b">${rowsHtml(rows, title, link, fr)}</div></details>`).join(""), uiLang);
  }

  const options = () => `<option value="">Choose a province or territory</option>${provinces.map(p => `<option value="${p.code}">${esc(p.name)}</option>`).join("")}`;
  // Hidden until wire() runs, so a page without scripts shows only the full guide.
  const toolHtml = (attrs = "") => `<section class="guide-block topic-section moving-tool" data-moving-tool hidden${attrs}><h2 class="guide-h">Your move</h2><div class="moving-picks"><label>I’m leaving<select data-moving-from>${options()}</select></label><label>I’m moving to<select data-moving-to>${options()}</select></label></div><div class="moving-plan" aria-live="polite" data-moving-plan></div></section>`;

  const unclear = [
    "If a disability decision from your old province or territory counts in the new one.",
    "The date of the last payment, except Manitoba EIA and Newfoundland and Labrador Income Support.",
    "If funding for care or children’s programs moves with you.",
    "If your new province or territory will replace equipment from the old one.",
    "How long you can use your old parking permit after a move, except Manitoba.",
  ];

  const topic = {
    id: "moving", title: "Moving to another province", kickerKey: "menu.moving", place: "Canada-wide", updated: "2027-01",
    lead: "What stops or carries on when you move to another province or territory. Find out what to apply for again.",
    related: ["dtc", "cdb-adult", "cpp-disability"],
    tool: toolHtml,
    advice: {
      id: "start", heading: "Before any move", body: ["Our guidance"], items: [
        "Tell your current worker the date before you go. Ask for the last payment date in writing.",
        "Ask for copies of your approval letter, medical reports and equipment papers.",
        "Refill your medicine before you go.",
        "Do not count on benefits moving with you. Expect to apply again.",
        "A limit on trips away (such as 30 days) is not a grace period for a move.",
      ],
    },
    sections: [
      { id: "federal", kind: "moving", heading: "What carries on across Canada", sources: sourcesFor(federal) },
      ...provinces.map(p => ({ id: p.code.toLowerCase(), kind: "moving", province: p.code, heading: p.name, sources: sourcesFor([...p.leave, ...p.arrive]) })),
      { id: "unclear", kind: "list", heading: "Not clear or not published", items: unclear,
        sources: ["mbleave", "nlres", "mbpark"].map(id => pages[id]) },
    ],
  };

  /* The short link on a guide page; the ids live in topicIndex.js. */
  function guideHtml(id, uiLang, t) {
    const index = typeof module === "object" && module.exports ? require("./topicIndex.js") : globalThis.AbilityFinderTopicIndex;
    return index.movingLinkHtml(id, uiLang, t);
  }

  /* Shows the tool and keeps the choice in memory only. */
  const picked = { from: "", to: "" };
  function wire(scope, { province = "", lang = "en", print = false } = {}) {
    const tool = scope.querySelector("[data-moving-tool]");
    if (!tool) return null;
    const from = tool.querySelector("[data-moving-from]");
    const to = tool.querySelector("[data-moving-to]");
    const plan = tool.querySelector("[data-moving-plan]");
    const update = () => {
      const html = planHtml(from.value, to.value, lang);
      const button = print && html && from.value !== to.value ? '<button class="tool-btn moving-print" type="button" data-moving-print>Print</button>' : "";
      plan.innerHTML = button + html;
    };
    from.value = picked.from || (Object.prototype.hasOwnProperty.call(byCode, province) ? province : "");
    to.value = picked.to;
    from.addEventListener("change", () => { picked.from = from.value; update(); });
    to.addEventListener("change", () => { picked.to = to.value; update(); });
    plan.addEventListener("click", event => {
      if (!event.target.closest("[data-moving-print]")) return;
      tool.ownerDocument.querySelectorAll(".topic-page details").forEach(el => { el.open = true; });
      window.print();
    });
    tool.hidden = false;
    update();
    return { prefill(code) { if (!from.value && Object.prototype.hasOwnProperty.call(byCode, code)) { from.value = code; update(); } } };
  }

  // The static page: read the saved province, if any. Nothing is written.
  if (typeof document !== "undefined" && typeof document.querySelector === "function") {
    const tool = wire(document, { print: true });
    if (tool && window.AbilityFinderDB) {
      void window.AbilityFinderDB.loadState({}).then(state => tool.prefill(state && state.answers && state.answers.province));
    }
  }

  return { provinces, federal, topic, pages, planHtml, sectionHtml, guideHtml, wire, esc };
});
