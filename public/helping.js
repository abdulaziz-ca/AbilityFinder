/* Applying for someone else: the one source for the topic page, the static page
   and the short tool. Facts and quotes: research/2026-12-helping/HELPING.md.
   The tool only reads the saved province; it never saves a choice. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.AbilityFinderHelping = factory();
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const esc = text => String(text).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

  /* Official pages: id -> [label, url, language]. */
  const pages = {};
  const add = (base, list) => list.forEach(([id, label, path, lang]) => { pages[id] = { label, url: base + path, lang }; });
  add("https://www.canada.ca/en/revenue-agency/services/", [
    ["call", "CRA: contact about the Disability Tax Credit", "tax/individuals/segments/tax-credits-deductions-persons-disabilities/disability-tax-credit/contact-dtc.html"],
    ["rephow", "CRA: how to authorize a representative", "tax/representative-authorization/how.html"],
    ["repcancel", "CRA: cancel a representative", "tax/representative-authorization/cancel.html"],
    ["replegal", "CRA: legal representatives", "tax/representative-authorization/legal-representative.html"],
    ["dtc", "CRA: apply for the Disability Tax Credit", "tax/individuals/segments/tax-credits-deductions-persons-disabilities/disability-tax-credit/how-apply-dtc.html"],
    ["cdbchild", "Child disability benefit", "child-family-benefits/child-disability-benefit.html"],
    ["rc4460", "CRA guide RC4460: RDSP", "forms-publications/publications/rc4460/registered-disability-savings-plan.html"],
  ]);
  add("https://www.canada.ca/en/", [
    ["cdbapply", "Canada Disability Benefit: how to apply", "services/benefits/disability/canada-disability-benefit/apply.html"],
    ["cdbafter", "Canada Disability Benefit: after you apply", "services/benefits/disability/canada-disability-benefit/after-apply.html"],
    ["cdbelig", "Canada Disability Benefit: eligibility", "services/benefits/disability/canada-disability-benefit/eligibility.html"],
    ["dental", "Dental plan: how to apply", "services/benefits/dental/dental-care-plan/apply.html"],
    ["cppchild", "CPP children’s benefit", "services/benefits/publicpensions/cpp/cpp-childrens-benefit.html"],
    ["cppd", "CPP disability: how to apply", "services/benefits/publicpensions/cpp-disability-benefit/apply.html"],
    ["rdspapply", "RDSP: how to apply", "employment-social-development/programs/disability/savings/apply.html"],
  ]);
  add("https://catalogue.servicecanada.gc.ca/apps/EForms/pdf/en/", [
    ["isp1603", "Service Canada form ISP-1603 (PDF)", "ISP-1603.pdf"],
    ["cdb0003", "Service Canada form SC CDB0003 (PDF)", "SC-CDB0003.pdf"],
    ["isp1151", "CPP disability application ISP-1151 (PDF)", "ISP-1151.pdf"],
    ["isp3550", "Old Age Security application ISP-3550 (PDF)", "ISP-3550.pdf"],
    ["ins3280", "EI form INS3280 (PDF)", "SC-INS3280.pdf"],
    ["isp3505", "Certificate of Incapability ISP-3505 (PDF)", "ISP-3505.pdf"],
    ["isp3506", "Private trustee agreement ISP-3506 (PDF)", "ISP-3506_OAS.pdf"],
  ]);
  add("https://", [
    ["cdbregs", "Canada Gazette: Canada Disability Benefit Regulations", "gazette.gc.ca/rp-pr/p2/2025/2025-03-12/html/sor-dors35-eng.html"],
    ["vac", "Veterans Affairs form VAC 520 (PDF)", "www.veterans.gc.ca/sites/default/files/forms/document/VAC520-2021-09-EN_RE_B2.pdf"],
    ["sst", "Social Security Tribunal: representatives", "www.sst-tss.gc.ca/en/participants-appeal/representatives"],
    ["budget", "Budget 2026: tax measures", "budget.canada.ca/2026/report-rapport/tm-mf-en.html"],
    ["c43", "Bill C-43, first reading", "www.parl.ca/DocumentViewer/en/45-1/bill/C-43/first-reading"],
  ]);
  add("https://", [
    ["abapply", "Alberta: apply for AISH and ADAP", "www.alberta.ca/how-to-apply-for-aish-and-adap"],
    ["abform", "AISH and ADAP application form DS2444A", "cfr.forms.gov.ab.ca/Form/DS2444A"],
    ["abis", "Alberta: apply for Income Support", "www.alberta.ca/income-support-how-to-apply"],
    ["abage", "AISH and ADAP manual: applying", "manuals.alberta.ca/dia-policy-manual/aish-adap-program-policy/eligibility/applying-for-aish-and-adap/"],
    ["abpr", "AISH and ADAP manual: personal representatives", "manuals.alberta.ca/dia-policy-manual/aish-adap-program-policy/personal-representatives/personal-representatives/"],
    ["abfa", "AISH and ADAP manual: financial administrators", "manuals.alberta.ca/dia-policy-manual/aish-adap-program-policy/personal-representatives/resources-for-financial-administrators/"],
    ["abisfa", "Income Support manual: financial administrators", "manuals.alberta.ca/income-and-employment-supports-policy-manual/income-support-program/etw-and-bfe-policy-procedures/03-special-groups/financial-administrators-public-trustee-or-third-party-payments/"],
    ["abibap", "Informal Benefits Administration Program", "www.alberta.ca/informal-benefits-administration-program"],
    ["abpdd", "Alberta: PDD eligibility", "www.alberta.ca/pdd-eligibility"],
    ["abfscd", "Alberta: FSCD eligibility", "www.alberta.ca/fscd-eligibility"],
    ["abtrust", "Alberta: trusteeship", "www.alberta.ca/trusteeship"],
    ["absdm", "Alberta: supported decision-making", "www.alberta.ca/supported-decision-making"],
    ["abopgt", "Alberta: contact the Public Guardian and Trustee", "www.alberta.ca/contact-office-public-guardian-trustee"],
  ]);
  add("https://www2.gov.bc.ca/gov/content/governments/policies-for-government/bcea-policy-and-procedure-manual/", [
    ["bcapply", "BC: application requirements", "application-and-intake/application-requirements"],
    ["bcunder", "BC: applying for PWD before 18", "application-and-intake/underage-pwd-applicants"],
  ]);
  add("https://www2.gov.bc.ca/assets/gov/british-columbians-our-governments/policies-for-government/bc-employment-assistance-policy-procedure-manual/forms/pdfs/", [
    ["bc2883", "BC PWD application HR2883 (PDF)", "hr2883.pdf"],
    ["bc3189", "BC consent form HR3189 (PDF)", "hr3189.pdf"],
    ["bc3189a", "BC authorization form HR3189A (PDF)", "hr3189a.pdf"],
    ["bc2062", "BC administrator form HR2062 (PDF)", "hr2062.pdf"],
  ]);
  add("https://", [
    ["bcclbcform", "CLBC consent form (PDF)", "www.communitylivingbc.ca/wp-content/uploads/CLBC-Personal-Information-Consent-Form-1.pdf"],
    ["bcclbcprep", "CLBC: preparing to get support", "www.communitylivingbc.ca/how-do-i-get-support/preparing-access-clbc-supports/"],
    ["bcclbc", "CLBC: who it supports", "www.communitylivingbc.ca/who-does-clbc-support/eligible-clbc-support/"],
    ["bcrep", "BC Representation Agreement Regulation", "www.bclaws.gov.bc.ca/civix/document/id/complete/statreg/199_2001"],
    ["bcpgtfin", "BC Public Guardian and Trustee: decision-making services", "www.trustee.bc.ca/adults/financial-legal-decision-making-services-vulnerable-adults"],
    ["bcpgt", "BC Public Guardian and Trustee: contact", "www.trustee.bc.ca/contact-us"],
    ["sksaid", "Saskatchewan: disability income support", "www.saskatchewan.ca/residents/family-and-social-support/people-with-disabilities/income-support-for-people-with-disabilities"],
    ["sksaidregs", "SAID regulations (PDF)", "publications.saskatchewan.ca/api/v1/products/82417/formats/94463/download"],
    ["sksis", "SIS policy manual (PDF)", "publications.saskatchewan.ca/api/v1/products/101659/formats/112381/download"],
    ["sksisregs", "SIS regulations (PDF)", "publications.saskatchewan.ca/api/v1/products/101721/formats/112434/download"],
    ["sksispage", "Saskatchewan Income Support", "www.saskatchewan.ca/residents/family-and-social-support/financial-help/saskatchewan-income-support-sis"],
    ["skneed", "Saskatchewan: is an adult guardian needed", "www.saskatchewan.ca/residents/justice-crime-and-the-law/power-of-attorney-guardianship-and-trusts/guardianship-and-co-decision-making-for-dependent-adults/is-an-adult-guardian-needed"],
    ["skcodm", "Saskatchewan: guardianship and co-decision-making", "www.saskatchewan.ca/residents/justice-crime-and-the-law/power-of-attorney-guardianship-and-trusts/guardianship-and-co-decision-making-for-dependent-adults"],
    ["skpgt", "Saskatchewan Public Guardian and Trustee", "www.saskatchewan.ca/government/government-structure/boards-commissions-and-agencies/office-of-the-public-guardian-and-trustee"],
    ["mbrelease", "EIA manual: releasing information", "www.gov.mb.ca/fs/eia_manual/sec6/6_14.html"],
    ["mbapply", "EIA manual: applications", "www.gov.mb.ca/fs/eia_manual/sec6/6_4.html"],
    ["mbsign", "EIA manual: application form", "www.gov.mb.ca/fs/eia_manual/sec6/6_9.html"],
    ["mbclds", "Community Living disABILITY Services: eligibility", "www.gov.mb.ca/fs/clds/eligible.html"],
    ["mbpgtguide", "Manitoba Public Guardian and Trustee guide (PDF)", "www.gov.mb.ca/asset_library/en/publictrustee/pdf/pt_guide.pdf"],
    ["mbsdm", "Manitoba: substitute decision making", "www.gov.mb.ca/fs/calido/application-info.html"],
    ["mbpgt", "Manitoba Public Guardian and Trustee: contact", "www.gov.mb.ca/publictrustee/contact.html"],
  ]);
  add("https://www.ontario.ca/document/", [
    ["onodsp", "ODSP directive 1.1: applications", "ontario-disability-support-program-policy-directives-income-support/11-applications"],
    ["ontrust", "ODSP directive 10.2: trustees", "ontario-disability-support-program-policy-directives-income-support/102-trustees"],
    ["onow", "Ontario Works directive 2.1: applications", "ontario-works-policy-directives/21-application-process"],
    ["onowtrust", "Ontario Works directive 3.6: trusteeship", "ontario-works-policy-directives/36-trusteeship"],
  ]);
  add("https://www.ontario.ca/page/", [
    ["onelig", "ODSP income support: eligibility", "ontario-disability-support-program-eligibility-income-support"],
    ["onpass", "Passport program", "passport-program-adults-developmental-disability"],
    ["onssah", "Special Services at Home", "special-services-home"],
    ["onacsd", "Assistance for Children with Severe Disabilities", "assistance-children-severe-disabilities-program"],
    ["onguard", "Ontario: guardianship", "guardianship"],
    ["onopgt", "Ontario Public Guardian and Trustee", "office-public-guardian-and-trustee"],
  ]);
  add("https://www.dsontario.ca/", [
    ["ondso16", "Developmental Services Ontario: who can apply", "questions/matrix-3-02-a-eligible-criteria"],
    ["ondso18", "Developmental Services Ontario: application insert (PDF)", "assets/images/content/Application-Process-Insert-2023.pdf"],
  ]);
  add("https://cdn-contenu.quebec.ca/cdn-contenu/adm/min/emploi-solidarite-sociale/aide-sociale-solidarite-sociale/", [
    ["qc3003", "Demande d’aide financière de dernier recours (PDF)", "FO-3003-02-demande-aide-fin-dernier-recours.pdf", "fr"],
    ["qc2412", "Formulaire 2412 : communication à un tiers (PDF)", "FO-2412-consent-comm-rens-perso-tiers.pdf", "fr"],
    ["qc2475", "Formulaire 2475 : procuration (PDF)", "FO-2475-procuration.pdf", "fr"],
    ["qcsr14", "Formulaire SR-0014 : administration par un tiers (PDF)", "FO-SR-0014-admin-aide-fin-tiers.pdf", "fr"],
  ]);
  add("https://", [
    ["qcauth", "Québec : autoriser une autre personne", "www.quebec.ca/famille-et-soutien-aux-personnes/programmes-assistance-sociale-aide-financiere/consulter-modifier-informations-dossier/autoriser-autre-personne", "fr"],
    ["qccrq1", "Retraite Québec : formulaire CRQ-001 (PDF)", "www.retraitequebec.gouv.qc.ca/sites/default/files/SiteCollectionDocuments/www.rrq.gouv.qc/Francais/formulaires/CRQ-001_fr.pdf", "fr"],
    ["qccrq2", "Retraite Québec : formulaire CRQ-002 (PDF)", "www.retraitequebec.gouv.qc.ca/sites/default/files/2026-05/crq002_fr.pdf", "fr"],
    ["qcfam", "Retraite Québec : Allocation famille", "www.retraitequebec.gouv.qc.ca/fr/citoyens/enfants/allocation-famille", "fr"],
    ["qcrente", "Retraite Québec : rente d’invalidité", "www.retraitequebec.gouv.qc.ca/fr/citoyens/invalidite/prestations-invalidite-regime-rentes-quebec/rente-invalidite", "fr"],
    ["qcassist", "Québec : mesure d’assistance", "www.quebec.ca/justice-et-etat-civil/protection-legale/mesure-assistance", "fr"],
    ["qcprinc", "Curateur public : mesures de protection (PDF)", "cdn-contenu.quebec.ca/cdn-contenu/curateur-public/pdf/guide_refer/fiche/princ_mesur_prot_leg.pdf", "fr"],
    ["qcfeuil", "Curateur public : aide-mémoire sur la mesure d’assistance (PDF)", "cdn-contenu.quebec.ca/cdn-contenu/curateur-public/pdf/aut_doc_util/feuil_aide-mem_mesur_assist.pdf", "fr"],
    ["qcassistpdf", "Curateur public : la mesure d’assistance (PDF)", "cdn-contenu.quebec.ca/cdn-contenu/curateur-public/pdf/aut_doc_util/mesur_assist.pdf", "fr"],
    ["nbdsp", "New Brunswick: Disability Support Program", "www.gnb.ca/en/topic/family-home-community/persons-with-disabilities/disability-support.html"],
    ["nbinfo", "Social assistance manual: releasing information", "www2.gnb.ca/content/gnb/en/departments/social_development/policy_manual/intake_and_continuingeligibility0/content/information_release.html"],
    ["nbtrust", "Social assistance manual: trustees", "www2.gnb.ca/content/gnb/en/departments/social_development/policy_manual/intake_and_continuingeligibility0/content/trustees.html"],
    ["nbact", "Supported Decision-Making and Representation Act", "laws.gnb.ca/en/document/cs/2022,%20c.60"],
    ["nbfcnb", "FCNB: help for financial abuse (PDF)", "www.fcnb.ca/sites/default/files/2024-12/Seeking%20Help%20for%20Financial%20Abuse.pdf"],
    ["nsia", "Income Assistance policy manual (PDF)", "novascotia.ca/coms/employment/documents/ESIA_Program_Policy_Manual.pdf"],
    ["nsdsp", "Disability Support Program policies (PDF)", "novascotia.ca/coms/disabilities/documents/Disability_Support_Program_Policies.pdf"],
    ["nsacdm", "Nova Scotia: adult capacity and decision-making", "novascotia.ca/just/pto/FAQ-adult-capacity-decision.asp"],
    ["nspt", "Nova Scotia Public Trustee: contact", "novascotia.ca/just/pto/contact.asp"],
  ]);
  add("https://www.princeedwardisland.ca/sites/default/files/", [
    ["pehand", "PEI Social Assistance Handbook (PDF)", "publications/dpcec-3265_social_assistance_handbook_2022_-_5.5x8.5_-_digital.pdf"],
    ["peaas", "AccessAbility Supports booklet (PDF)", "publications/aasbooklet.pdf"],
    ["peact", "Adult Guardianship and Trusteeship Act (PDF)", "legislation/a-04-2-adult_guardianship_and_trusteeship_act.pdf"],
  ]);
  add("https://www.princeedwardisland.ca/en/", [
    ["pesa", "PEI Social Assistance", "information/social-development-and-seniors/social-assistance-program"],
    ["peregs", "PEI Social Assistance Act Regulations", "legislation/social-assistance-act/social-assistance-act-regulations"],
    ["pept", "PEI Public Trustee", "information/justice-and-public-safety/public-trustee-public-and-official-guardian"],
  ]);
  add("https://www.gov.nl.ca/sswb/policymanual/files/", [
    ["nlconf", "Income Support manual: information and contacts (PDF)", "policymanual-pdf-is-admin-manage-info-confidentiality.pdf"],
    ["nltrust", "Income Support manual: trustees (PDF)", "policymanual-pdf-is-admin-pay-trustee.pdf"],
  ]);
  add("https://", [
    ["nlform", "NL Income Support application (PDF)", "www.gov.nl.ca/cssd/files/forms-income-support-app.pdf"],
    ["nlhome", "NL Home Support manual (PDF)", "www.gov.nl.ca/hcs/files/publications-home-support-manual.pdf"],
    ["nlis", "NL Income Support: overview", "www.gov.nl.ca/sswb/income-support/overview/"],
    ["nldb", "Newfoundland and Labrador Disability Benefit", "www.gov.nl.ca/sswb/newfoundland-and-labrador-disability-benefit/"],
    ["nlsdm", "EngageNL: decision-making framework", "www.engagenl.ca/en/framework-decision-making-overview-2026"],
    ["nlepa", "Enduring Powers of Attorney Act", "assembly.nl.ca/Legislation/sr/statutes/e11.htm"],
    ["nlpt", "NL Public Trustee", "www.gov.nl.ca/jps/department/branches/division/trustee/"],
  ]);

  add("https://yukon.ca/en/", [
    ["ytsa", "Yukon: social assistance", "legal-and-social-supports/supports-adults-and-seniors/apply-social-assistance"],
    ["ytsdm", "Yukon: supported decision-making agreements", "health-and-wellness/care-services/get-someone-help-you-make-decisions"],
    ["ytrep", "Yukon: representation agreements", "health-and-wellness/care-services/get-someone-make-your-financial-and-personal-decisions"],
    ["ytepa", "Yukon: enduring power of attorney", "enduring-power-of-attorney"],
    ["ytguard", "Yukon: adult guardianship", "legal-and-social-supports/wills-estates-and-guardianship/find-out-about-applying-adult-guardianship"],
  ]);
  add("https://www.gov.nu.ca/en/", [
    ["nuia", "Nunavut: Income Assistance", "social-supports/income-assistance-program"],
    ["nupgt", "Nunavut: Public Guardian and Trustee", "justice-and-individual-protection/office-public-guardian-and-trustee"],
  ]);
  add("https://gnwt.ca/", [
    ["ntpol", "NWT Income Assistance policy manual (PDF)", "sites/default/files/legacy_ece/resources/ia_policy_manual_-_june_2025_0.pdf"],
    ["ntreg", "NWT Income Assistance Regulations (PDF)", "sites/default/files/documents/Income%20Assistance%20Regulations_0.pdf"],
    ["ntcons", "NWT Income Assistance: consent to release information (PDF)", "sites/default/files/legacy_ece/resources/form_m_-_consent_for_release_of_info_0.pdf"],
    ["ntia", "NWT Income Assistance", "family-and-social-supports/income-security/income-assistance-program"],
    ["ntdis", "NWT Income Assistance for Seniors and Persons with Disabilities", "family-and-social-supports/income-support/income-assistance-seniors-and-persons-disabilities"],
    ["ntgact", "NWT Guardianship and Trusteeship Act", "resources/guardianship-and-trusteeship-act"],
    ["ntpact", "NWT Powers of Attorney Act", "resources/powers-attorney-act"],
    ["ntopg", "NWT Office of the Public Guardian", "family-and-social-supports/persons-disabilities/office-public-guardian"],
    ["ntopt", "NWT Office of the Public Trustee", "laws-crime-and-justice/legal-services/trusteeship-vulnerable-and-disabled-persons"],
  ]);

  const row = (task, label, src, lines, more = []) => ({ task, label, src: src.split(" "), lines, more });

  const federal = [
    row("help", "Canada Disability Benefit", "cdbapply", ["Someone the person trusts can help with the application."]),
    row("help", "Dental plan (CDCP)", "dental", ["A friend, relative or caregiver can help if the person clearly agrees."]),
    row("help", "CRA", "call", ["You can call together. The person must be on the call to agree."]),
    row("talk", "CRA (taxes, child benefit, Disability Tax Credit)", "rephow repcancel", ["The person names you in My Account, or signs form AUT-01.", "AUT-01 is for phone, mail, fax and in person, not online.", "It must arrive within six months of signing."], ["Cancel online, by phone at 1-800-959-8281, or with AUT-01X."]),
    row("talk", "CPP and Old Age Security", "isp1603", ["Form ISP-1603. You can give and get information.", "You cannot apply or change where payments go.", "It must arrive within one year of signing.", "It lasts until cancelled in writing, or death."]),
    row("talk", "Canada Disability Benefit", "cdb0003 cdbafter", ["It has its own form, SC CDB0003.", "You cannot apply, change banking or ask for a second look."]),
    row("talk", "Veterans", "vac", ["Use form VAC 520.", "This form does not let you apply for benefits for them."]),
    row("talk", "Tribunal appeals", "sst", ["Name a representative on the Notice of Appeal.", "A friend can do it."]),
    row("sign", "Disability Tax Credit", "dtc", ["An adult signs their own form, unless they have a legal representative.", "The CRA must have the legal papers, or get them with the form.", "Signatures must be handwritten."]),
    row("sign", "CPP disability", "isp1151", ["A legal representative can sign.", "For CPP, only a power of attorney for property counts."]),
    row("sign", "Signing with an X", "isp1151 isp3550", ["CPP disability and Old Age Security need a witness."]),
    row("sign", "Canada Disability Benefit", "cdbapply cdbregs cdbafter", ["The program page asks for a legally appointed representative.", "The regulations also let “their representative” apply when a person is incapable.", "Not sure? Call and ask.", "A representative’s application may take 49 days instead of 28."]),
    row("sign", "EI sickness", "ins3280", ["Form INS3280 names someone to claim for a person who cannot manage.", "If the person cannot sign, a doctor fills in Part 3.", "Two witnesses are needed if they sign with an X."]),
    row("sign", "Dental plan (CDCP)", "dental", ["Send proof of legal authority first."]),
    row("sign", "RDSP", "rdspapply rc4460 budget c43", [
      "Ended December 31, 2026 for family members, unless a new law has passed: ask the bank before you go.",
      "To open an adult’s plan: after reasonable inquiry, the issuer must doubt the adult can enter the plan contract.",
      "Only a parent, blood or adopted sibling, spouse or common-law partner, and only if no one is legally authorized to act.",
      "Spouses and partners living apart because their relationship broke down cannot use it.",
      "An existing RDSP rules this out unless its holder is a qualifying family member who took over as successor holder.",
      "Bill C-43 would make the rule permanent from January 1, 2027.",
      "It was not law on December 31, 2026.",
    ]),
    row("money", "CPP and Old Age Security", "isp3505 isp3506 cppd isp1151", [
      "ISP-3505 certifies the person cannot manage.",
      "A relative cannot certify.",
      "ISP-3506 names the trustee.",
      "ISP-3507 is for an agency.",
      "The trustee is not paid, spends only for the person and keeps yearly records.",
      "A power of attorney alone does not move the payments.",
    ]),
    row("money", "Canada Disability Benefit", "cdbregs", ["It is paid to a representative only if the law allows it."]),
    row("money", "EI sickness", "ins3280", ["With INS3280, the representative gets the money and may have to repay a mistake."]),
    row("adult", "Canada Disability Benefit", "cdbelig", ["They can apply up to six months before 18.", "It is not looked at until 18."]),
    row("adult", "Child disability benefit", "cdbchild", ["It is for children under 18."]),
    row("adult", "CPP children’s benefit", "cppchild", ["From 18 to 25, a student applies and is paid directly. Full-time and part-time both count."]),
    row("adult", "CRA", "replegal", ["A parent acts for a child until 18 or 19, depending on the province or territory.", "18 in Alberta, Manitoba, Ontario, P.E.I., Quebec and Saskatchewan.", "19 in B.C., New Brunswick, Newfoundland and Labrador, Nova Scotia and the territories."]),
    row("adult", "RDSP", "rc4460", ["A parent who already holds the plan can stay on."]),
  ];

  const provinces = [
    { code: "AB", name: "Alberta", rows: [
      row("help", "AISH and ADAP", "abapply", ["Alberta Supports can help by phone with the online form."]),
      row("talk", "AISH and ADAP", "abform", ["The application has a place to name someone they may contact.", "The person can withdraw consent in writing."]),
      row("talk", "Income Support", "abis", ["Use form AAS13391, Consent to Release Information."]),
      row("sign", "AISH and ADAP", "abform", ["A guardian, co-decision-maker, trustee or attorney can sign.", "Attach proof."]),
      row("money", "AISH and ADAP", "abpr abfa", ["A “financial administrator” can be named to receive the benefit.", "The program can appoint a financial administrator even if the person does not agree.", "Keep records of money in and out.", "If the person agreed, they can cancel in writing.", "The administrator can stop with 30 days’ written notice."]),
      row("money", "No one to help?", "abibap abpr", ["Ask about the Informal Benefits Administration Program."]),
      row("money", "A court trustee", "abpr", ["They do not need to be named again.", "Give AISH or ADAP the court order."]),
      row("money", "Income Support", "abisfa", ["Form EMP0509 names a financial administrator, who reports every month.", "If the person does not want a financial administrator, an appeal panel decides."]),
      row("money", "Income Support", "abisfa", ["Form DS5511 sends part of the money to someone else, such as a landlord."]),
      row("adult", "AISH and ADAP", "abage", ["Apply up to six months before 18."]),
      row("adult", "PDD", "abpdd", ["Apply from 16. Services start at 18."]),
      row("adult", "FSCD", "abfscd", ["The child’s guardian applies. It ends at 18."]),
      row("adult", "Trusteeship", "abtrust", ["Alberta suggests applying soon after they turn 17."]),
      row("legal", "Supported decision-making", "absdm", ["This is for personal choices, not money.", "The adult signs a form naming one to three supporters."]),
      row("legal", "Trusteeship", "abtrust", ["This is a court order for money. It usually takes about 6 months."]),
      row("legal", "Office of the Public Guardian and Trustee", "abopgt", ["Edmonton 780-427-2744, Calgary 403-297-6541."]),
    ] },
    { code: "BC", name: "British Columbia", rows: [
      row("help", "Disability assistance", "bcapply", ["A friend, relative or advocate can help.", "Tell the ministry; it will ask for signed papers."]),
      row("help", "Disability (PWD) form", "bc2883", ["The person must still sign their part."]),
      row("talk", "Form HR3189", "bc3189", ["This lets you talk to the ministry. It lasts until cancelled."]),
      row("talk", "Form HR3189A", "bc3189a", ["This also lets you ask for services. It lasts 3 months unless they choose longer.", "Up to 12 months.", "Cancel either form at 1-866-866-0800.", "You cannot change direct deposit or pick up cheques with these."]),
      row("talk", "CLBC", "bcclbcform", ["CLBC has its own consent form. It lasts one year at most."]),
      row("sign", "PWD application", "bc2883", ["If they cannot sign, you can start it with their spoken permission."]),
      row("sign", "Signing for them", "bc2883", ["Attach proof of legal authority."], ["Examples include a committee order, power of attorney or representation agreement."]),
      row("money", "Form HR2062", "bc2062", ["This names an administrator.", "Spend only on the person, report changes and show your records if asked."]),
      row("adult", "PWD", "bcunder bcapply", ["Apply six months before 18.", "Youth staying in children’s ministry services may apply six months before 19 instead.", "A parent may sign for a 17 or 18-year-old who cannot attend because of their condition."]),
      row("adult", "CLBC", "bcclbcprep bcclbc", ["Families can apply from 16. Services are for adults 19 and up."]),
      row("legal", "Section 7 representation agreement", "bcrep", ["It can cover getting benefits and routine money.", "The representative must keep records."]),
      row("legal", "Committeeship", "bcpgtfin", ["This is a court order and a last resort."]),
      row("legal", "Public Guardian and Trustee", "bcpgt", ["Vancouver 604-660-2421, Victoria 250-387-6121, elsewhere 1-800-663-7867. Ask to be transferred."]),
    ] },
    { code: "SK", name: "Saskatchewan", rows: [
      row("help", "SIS", "sksis", ["You can help with the phone application if they agree."]),
      row("help", "SAID", "sksaid", ["Social Services offices help with the online form."]),
      row("sign", "SIS", "sksis sksisregs", ["Someone with legal authority, such as a power of attorney, can agree for them.", "A responsible person may apply if the main applicant has a good reason they cannot."]),
      row("sign", "SAID", "sksaidregs", ["The rules allow applying for someone, but not who may sign. Ask first."]),
      row("money", "Trustees", "sksaid", ["A trustee can be a friend, relative or organization. Ask the income worker."]),
      row("money", "SIS", "sksis", ["SIS trustees sign an agreement and keep separate accounts.", "Keep receipts for five years.", "It is reviewed at least yearly.", "A closing statement is due within 30 days of ending."]),
      row("adult", "SAID and SIS", "sksaidregs sksispage", ["Both start at 18."]),
      row("legal", "At 18", "skneed", ["A parent no longer decides for them."]),
      row("legal", "Court orders", "skcodm", ["A court can name a co-decision-maker, who decides with the adult, or a guardian."]),
      row("legal", "Public Guardian and Trustee", "skpgt", ["1-877-787-5424."]),
    ] },
    { code: "MB", name: "Manitoba", rows: [
      row("talk", "EIA", "mbrelease", ["EIA usually needs a signed release before talking to you."]),
      row("help", "EIA", "mbapply", ["Interviews can be at home, in hospital or in a care home."]),
      row("help", "Community Living disABILITY Services", "mbclds", ["A relative or supporter can apply if the adult agrees."]),
      row("sign", "EIA", "mbapply mbsign", ["The applicant and spouse sign.", "A legal representative signs only if they are responsible for the person’s money."]),
      row("money", "Public Guardian and Trustee", "mbpgtguide", ["If it manages their money, EIA is paid there."]),
      row("adult", "Community Living disABILITY Services", "mbclds", ["These start at 18."]),
      row("legal", "Supported decision-making", "mbsdm", ["It is in the law for adults with an intellectual disability."]),
      row("legal", "Substitute decision maker", "mbsdm", ["Naming one is a last resort."]),
      row("legal", "Public Guardian and Trustee", "mbpgt", ["Winnipeg 204-945-2700, Brandon 204-726-7025."]),
    ] },
    { code: "ON", name: "Ontario", rows: [
      row("help", "ODSP", "onodsp", ["A friend, relative or advocate can sit in on the interview."]),
      row("help", "Ontario Works", "onow", ["A relative, friend or legal clinic can help all the way through."]),
      row("sign", "ODSP", "onodsp", ["If a disability stops them signing, a responsible person can.", "Staff must still see the applicant."]),
      row("sign", "Ontario Works", "onow", ["The same rule applies."]),
      row("money", "Form 1046", "ontrust onowtrust", ["It names a trustee for ODSP or Ontario Works.", "The trustee reports every year.", "The trustee lists money in and out with date, amount and purpose.", "Relatives and friends are not paid.", "ODSP: not used if a guardian or power of attorney for property already acts.", "The person can appeal it."]),
      row("money", "CRA consent", "ontrust", ["An ODSP trustee cannot sign the CRA’s consent form for the person."]),
      row("money", "Passport", "onpass", ["Each person names someone to manage the funds. It can be themselves, but not a paid support worker."]),
      row("adult", "ODSP", "onelig", ["Apply up to six months before 18."]),
      row("adult", "Passport", "onpass", ["It starts at 18."]),
      row("adult", "Special Services at Home and ACSD", "onssah onacsd", ["Both end at 18."]),
      row("adult", "Developmental Services Ontario", "ondso16 ondso18", ["Official pages differ on applying at 16 or 18. Ask."]),
      row("legal", "Power of attorney", "onguard", ["It usually means no guardian is needed."]),
      row("legal", "A child’s property", "onguard", ["A parent is not automatically its guardian."]),
      row("legal", "Public Guardian and Trustee", "onopgt", ["1-800-891-0504."]),
    ] },
    { code: "QC", name: "Quebec", rows: [
      row("help", "Aide sociale", "qc3003", ["Une autre personne peut remplir le formulaire. Il faut l’indiquer."]),
      row("talk", "Aide sociale", "qc2412 qcauth", ["Formulaire 2412, pour que le Ministère vous donne des renseignements. Il dure un an au plus."]),
      row("talk", "Retraite Québec", "qccrq1", ["Formulaire CRQ-001. Il dure 12 mois au plus."]),
      row("sign", "Aide sociale", "qc2475", ["La procuration (formulaire 2475) permet d’agir pour la personne. Elle dure un an au plus."]),
      row("sign", "Retraite Québec", "qccrq2", ["La procuration CRQ-002 vaut pour la rente, pas pour l’Allocation famille.", "La procuration CRQ-002 prend fin si un rapport médical dit que la personne ne peut plus gérer ses biens."]),
      row("money", "Aide sociale", "qcsr14", ["Le formulaire SR-0014 nomme un administrateur. Gardez les reçus et l’argent à part.", "L’administrateur n’est pas payé.", "La personne peut mettre fin à son accord par écrit.", "Si elle ne peut pas consentir, un professionnel de la santé ou des services sociaux l’atteste."]),
      row("adult", "Allocation famille", "qcfam", ["Pour un enfant de moins de 18 ans."]),
      row("adult", "Rente d’invalidité", "qcrente", ["À partir de 18 ans."]),
      row("adult", "Mesure d’assistance", "qcprinc", ["Demande possible trois mois avant 18 ans."]),
      row("adult", "Tutelle", "qcprinc", ["Demande possible dans l’année avant 18 ans."]),
      row("legal", "Mesure d’assistance", "qcassist qcprinc qcassistpdf", ["Une ou deux personnes aident, sans décider ni signer.", "Aucune évaluation médicale. Elle dure trois ans."]),
      row("legal", "Mandat de protection", "qcprinc", ["Un tribunal doit d’abord l’approuver."]),
      row("legal", "Curateur public", "qcfeuil", ["1 844 532-8728."]),
    ] },
    { code: "NB", name: "New Brunswick", rows: [
      row("help", "Disability Support Program", "nbdsp", ["Family or friends can help apply. Call 1-833-733-7835."]),
      row("talk", "Social assistance", "nbinfo", ["The person signs a Consent to Release Confidential Information form that names you."]),
      row("money", "Social assistance", "nbtrust", ["This uses an Agreement of Trustee. The trustee must be 19 or older.", "The trustee keeps a record of spending.", "Report changes within 15 days."]),
      row("adult", "Disability Support Program", "nbdsp", ["It is for ages 19 to 64."]),
      row("legal", "Decision-making assistant", "nbact", ["An adult can sign a paper naming one. The assistant helps but does not decide."]),
      row("legal", "Court", "nbact", ["A court can name a supporter or a representative."]),
      row("legal", "Public Trustee", "nbfcnb", ["1-888-336-8383."]),
    ] },
    { code: "NS", name: "Nova Scotia", rows: [
      row("talk", "Income Assistance", "nsia", ["The person must agree before you join a meeting or talk about their case.", "For ongoing help, put it in writing."]),
      row("help", "Disability Support Program", "nsdsp", ["You can apply for them with their permission."]),
      row("sign", "Income Assistance", "nsia", ["Only a legal representative or power of attorney, with papers."]),
      row("sign", "Disability Support Program", "nsdsp", ["A substitute decision maker agrees if the person cannot."]),
      row("money", "Income Assistance", "nsia", ["This uses a Trustee Agreement. The trustee needs a separate bank account.", "The trustee keeps exact records and returns unspent money.", "It is reviewed yearly."]),
      row("adult", "Adult Disability Support Program", "nsdsp", ["It starts at 19."]),
      row("legal", "Court", "nsacdm", ["A court names a representative, only for decisions the adult cannot make."]),
      row("legal", "Public Trustee", "nspt", ["902-424-7760."]),
    ] },
    { code: "PE", name: "Prince Edward Island", rows: [
      row("help", "Social assistance", "pehand", ["Bring a friend, relative or advocate to appointments."]),
      row("help", "AccessAbility Supports", "peaas", ["You can ask a friend, relative or advocate for help."]),
      row("sign", "Social assistance", "pesa peregs", ["The person signs the Applicant Declaration.", "The rules also allow an agent to apply, with an agreement."]),
      row("money", "Social assistance", "peregs", ["An agent pays out the money for the person and reports on it.", "An agent cannot charge a fee."]),
      row("adult", "Social assistance", "pesa", ["It starts at 18."]),
      row("legal", "Supported decision-making", "peact", ["The law recognizes these agreements between adults."]),
      row("legal", "Court", "pept", ["A court can name a guardian for personal matters or a trustee for money."]),
      row("legal", "Public Trustee", "pept", ["902-368-6281."]),
    ] },
    { code: "NL", name: "Newfoundland and Labrador", rows: [
      row("talk", "Income Support", "nlconf", ["The Consent to Add Contact form adds a regular helper. They choose when it ends."]),
      row("help", "Income Support", "nlconf", ["For a one-time call, you can speak for someone who has trouble understanding."]),
      row("sign", "Income Support", "nltrust nlform", ["A trustee can apply. The form has a witness line for signing with an X."]),
      row("money", "Income Support", "nltrust", ["Form 14-721 names a trustee, who swears an affidavit.", "The trustee keeps records and becomes the only contact.", "Misused money may have to be repaid."]),
      row("money", "Home support", "nlhome", ["Someone can agree to hire and manage staff for the person."]),
      row("adult", "Income Support", "nlis", ["It starts at 18."]),
      row("adult", "NL Disability Benefit", "nldb", ["Ages 18 to 64. No application, but they need the Disability Tax Credit and a filed tax return."]),
      row("legal", "Supported decision-making", "nlsdm", ["It is not yet in the law."]),
      row("legal", "Enduring power of attorney", "nlepa", ["It still works if the person loses capacity."]),
      row("legal", "Public Trustee", "nlpt", ["709-729-0850."]),
    ] },
    { code: "YT", name: "Yukon", rows: [
      row("help", "Social assistance", "ytsa", ["The person can bring a support person to the intake appointment."]),
      row("help", "Supported decision-making", "ytsdm", ["The person can sign an agreement naming you as their associate, from age 19.", "You can go to appointments and help them decide. You do not decide for them.", "Two witnesses must watch you both sign."]),
      row("money", "Representation agreement", "ytrep", ["The person can name you for daily money and personal decisions, from age 19.", "You can pay bills and take steps to get benefits for them.", "You must keep records and use their own bank account.", "It lasts 1 year with one representative, or 3 years with two.", "It cannot be used if the person has a degenerative disease such as Alzheimer’s, or for health care decisions."]),
      row("legal", "Enduring power of attorney", "ytepa", ["It names someone to handle the person’s money if they cannot.", "They must be mentally capable when they make it."]),
      row("legal", "Court", "ytguard", ["The Yukon Supreme Court can name a guardian.", "For urgent money matters, a temporary guardian can act for up to 180 days."]),
      row("legal", "Public Guardian and Trustee", "ytguard", ["It may act as guardian for an adult who has no one to help."]),
    ] },
    { code: "NT", name: "Northwest Territories", rows: [
      row("help", "Income Assistance", "ntpol", ["If the person cannot fill in the form, they can ask an adult relative or another responsible adult.", "They can also ask their Client Navigator."]),
      row("talk", "Income Assistance", "ntcons", ["The person can sign Form M to share selected information with a named helper.", "Consent lasts up to one year from signing unless they cancel it sooner."]),
      row("sign", "Income Assistance", "ntpol ntreg", ["The applicant normally signs the forms.", "The officer may let someone else apply only if extraordinary circumstances stop the head of the family from applying.", "This can be an adult relative or a responsible person outside the family."]),
      row("money", "Income Assistance", "ntreg", ["The program can pay a legally named trustee by cheque.", "The trustee must report spending to the officer at least every 12 months."]),
      row("adult", "Income Assistance", "ntia", ["Applications start at 19."]),
      row("adult", "Income Assistance for Seniors and Persons with Disabilities", "ntdis", ["Applications for people with a permanent or long-term disability start at 19.", "The seniors part starts at 60."]),
      row("legal", "Guardianship and trusteeship", "ntgact ntopg ntopt", ["The court can appoint a guardian to make personal care decisions.", "It can appoint a trustee to make decisions about money and property."]),
      row("legal", "Enduring power of attorney", "ntpact", ["It can stay in effect if the person loses capacity."]),
      row("legal", "Public Guardian", "ntopg", ["Call 867-767-9155, extension 49460."]),
      row("legal", "Public Trustee", "ntopt", ["Call 867-767-9252."]),
    ] },
    { code: "NU", name: "Nunavut", rows: [
      row("adult", "Income Assistance", "nuia", ["It starts at 18."]),
      row("legal", "Public Guardian and Trustee", "nupgt", ["The Public Guardian can make decisions for adults found to lack capacity.", "The Public Trustee may look after property for an adult under trusteeship.", "Call 1-866-294-2127."]),
    ] },
  ];

  const tasks = [
    ["help", "Help them with the form"],
    ["talk", "Talk to the program for them"],
    ["sign", "Sign or apply for them"],
    ["money", "Look after their benefit money"],
    ["adult", "Get ready for a child turning 18 or 19"],
  ];
  const headings = [...tasks, ["legal", "If they cannot decide alone"]];
  const NONE = "We found no published rule. Ask the program.";

  const sourcesFor = rows => [...new Set(rows.flatMap(r => r.src))].map(id => pages[id]);
  const byCode = Object.fromEntries(provinces.map(p => [p.code, p]));

  const PHONE = /\b(?:1[- ])?\d{3}[- ]\d{3}-\d{4}\b/g;
  const line = text => esc(text).replace(PHONE, n => `<a class="pay-tel" href="tel:${n.replace(/\D/g, "")}">${n}</a>`);
  const paras = lines => lines.map(x => `<p>${line(x)}</p>`).join("");
  const linkTo = (label, url) => `<a href="${esc(url)}" rel="noopener">${esc(label)}</a>`;

  const list = (rows, key, lang) => {
    const shown = rows.filter(r => r[key].length);
    return shown.length ? `<dl class="k-pairs moving-rows"${lang}>${shown.map(r => `<div><dt>${esc(r.label)}</dt><dd>${paras(r[key])}</dd></div>`).join("")}</dl>` : "";
  };
  const moreHtml = (rows, name, link, lang) => {
    const sources = sourcesFor(rows).map(s => `<li${s.lang ? ` lang="${s.lang}"` : ""}>${link(s.label, s.url)}</li>`).join("");
    return `<details class="topic-more"><summary>More and official sources<span class="sr-only">: ${esc(name)}</span></summary>${list(rows, "more", lang)}<h4 class="appeal-more-h">Official sources</h4><ul class="topic-links">${sources}</ul></details>`;
  };
  const frNote = '<p class="detail-about moving-note">Quebec’s rules are in French.</p>';
  // The French note is for readers of the English site only.
  const forLang = (html, uiLang) => uiLang === "fr" ? html.replace(/<p class="detail-about moving-note">[^<]*<\/p>/g, "") : html;

  /* The tool's one answer: the province first, then the Canada-wide programs. */
  function resultHtml(code, task, uiLang = "en") {
    const p = Object.prototype.hasOwnProperty.call(byCode, code) && byCode[code];
    const known = tasks.find(([id]) => id === task);
    if (!p || !known) return "";
    const part = (title, rows, fr) => {
      const lang = fr ? ' lang="fr"' : "";
      const body = rows.length ? `${fr ? frNote : ""}${list(rows, "lines", lang)}${moreHtml(rows, `${title}, ${known[1]}`, linkTo, lang)}` : `<p class="detail-about">${NONE}</p>`;
      return `<section class="moving-part"><h3 class="topic-sub">${esc(title)}</h3>${body}</section>`;
    };
    const place = p.code === "NT" ? `the ${p.name}` : p.name;
    return forLang(part(`In ${place}`, p.rows.filter(r => r.task === task), p.code === "QC")
      + part("Canada-wide programs", federal.filter(r => r.task === task), false), uiLang);
  }

  const card = (title, body) => `<details class="k-more moving-card"><summary><h3 class="k-more-t">${esc(title)}</h3></summary><div class="k-more-b">${body}</div></details>`;

  /* The Canada-wide or by-province section of the topic page. */
  function sectionHtml(section, link, uiLang = "en") {
    if (section.id === "federal") {
      return tasks.map(([id, title]) => {
        const rows = federal.filter(r => r.task === id);
        return card(title, list(rows, "lines", "") + moreHtml(rows, title, link, ""));
      }).join("");
    }
    return forLang(provinces.map(p => {
      const fr = p.code === "QC";
      const lang = fr ? ' lang="fr"' : "";
      const groups = headings.map(([id, title]) => {
        const rows = p.rows.filter(r => r.task === id);
        return rows.length ? `<h4 class="appeal-more-h">${esc(title)}</h4>${list(rows, "lines", lang)}` : "";
      }).join("");
      return card(p.name, (fr ? frNote : "") + groups + moreHtml(p.rows, p.name, link, lang));
    }).join(""), uiLang);
  }

  const options = (first, entries) => `<option value="">${first}</option>${entries.map(([value, name]) => `<option value="${value}">${esc(name)}</option>`).join("")}`;
  // Hidden until wire() runs, so a page without scripts shows only the full guide.
  const toolHtml = (attrs = "") => `<section class="guide-block topic-section moving-tool" data-helping-tool hidden${attrs}><h2 class="guide-h">Find the rule</h2><div class="moving-picks"><label>Their province or territory<select data-helping-province>${options("Choose a province or territory", provinces.map(p => [p.code, p.name]))}</select></label><label>What do you need to do?<select data-helping-task>${options("Choose one", tasks)}</select></label></div><div class="moving-plan" aria-live="polite" data-helping-result></div></section>`;

  const unclear = [
    "If you can phone with the person beside you, without papers. Only some programs say.",
    "Who can sign the Disability Tax Credit form with an X.",
    "A helper consent form for ODSP, Ontario Works or SAID.",
    "What EIA in Manitoba asks of someone who looks after the money.",
    "How a child’s dental plan (CDCP) coverage changes at 18.",
  ];

  const topic = {
    id: "helping", title: "Applying for someone else", kickerKey: "menu.helping", place: "Canada-wide", updated: "2027-01",
    lead: "Help someone apply, speak for them or look after their benefit money. Find the rules for their province or territory.",
    related: ["dtc", "cdb-adult", "rdsp"],
    tool: toolHtml,
    advice: {
      id: "start", heading: "Start here", body: ["Our guidance"], items: [
        "Ask the person first. It is their application, even when you do the typing.",
        "Each program needs its own permission. One form does not cover them all.",
        "Helping with a form is not the same as signing it.",
        "A power of attorney does not cover everything. Send each program a copy and ask what it allows.",
        "Never sign as the person or pretend to be them on the phone or online.",
        "Keep copies of forms, letters and receipts.",
        "Worried someone is taking their money? Call their bank or the police. Never share a card or PIN.",
      ],
    },
    sections: [
      { id: "federal", kind: "helping", heading: "Canada-wide", sources: sourcesFor(federal) },
      { id: "provinces", kind: "helping", heading: "By province or territory", sources: sourcesFor(provinces.flatMap(p => p.rows)) },
      { id: "unclear", kind: "list", heading: "Not clear or not published", items: unclear,
        sources: ["dtc", "onodsp", "sksaid", "mbapply", "dental"].map(id => pages[id]) },
    ],
  };

  /* The short link on a guide page; the ids live in topicIndex.js. */
  function guideHtml(id, uiLang, t) {
    const index = typeof module === "object" && module.exports ? require("./topicIndex.js") : globalThis.AbilityFinderTopicIndex;
    return index.helpingLinkHtml(id, uiLang, t);
  }

  /* Shows the tool and keeps the choice in memory only. */
  const picked = { province: "", task: "" };
  function wire(scope, { province = "", lang = "en", print = false } = {}) {
    const tool = scope.querySelector("[data-helping-tool]");
    if (!tool) return null;
    const where = tool.querySelector("[data-helping-province]");
    const task = tool.querySelector("[data-helping-task]");
    const result = tool.querySelector("[data-helping-result]");
    const update = () => {
      const html = resultHtml(where.value, task.value, lang);
      const button = print && html ? '<button class="tool-btn moving-print" type="button" data-helping-print>Print</button>' : "";
      result.innerHTML = button + html;
    };
    where.value = picked.province || (Object.prototype.hasOwnProperty.call(byCode, province) ? province : "");
    task.value = picked.task;
    where.addEventListener("change", () => { picked.province = where.value; update(); });
    task.addEventListener("change", () => { picked.task = task.value; update(); });
    result.addEventListener("click", event => {
      if (!event.target.closest("[data-helping-print]")) return;
      tool.ownerDocument.querySelectorAll(".topic-page details").forEach(el => { el.open = true; });
      window.print();
    });
    tool.hidden = false;
    update();
    return { prefill(code) { if (!where.value && Object.prototype.hasOwnProperty.call(byCode, code)) { where.value = code; update(); } } };
  }

  // The static page: read the saved province, if any. Nothing is written.
  if (typeof document !== "undefined" && typeof document.querySelector === "function") {
    const tool = wire(document, { print: true });
    if (tool && window.AbilityFinderDB) {
      void window.AbilityFinderDB.loadState({}).then(state => tool.prefill(state && state.answers && state.answers.province));
    }
  }

  return { provinces, federal, tasks, topic, pages, resultHtml, sectionHtml, guideHtml, wire, esc };
});
