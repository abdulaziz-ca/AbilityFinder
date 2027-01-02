/* Official appeal routes. Keep individual filing limits with their trigger and evidence.
   See research/2026-12-appeals/APPEALS.md for extracts and conflicting guidance. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.AbilityFinderAppeals = factory();
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const pages = {
    "launch-ei-special": ["Official appeal instructions", "https://www.canada.ca/en/services/benefits/ei/ei-reconsideration.html"],
    "launch-vac-disability": ["Official appeal instructions", "https://www.veterans.gc.ca/en/veterans-rights/how-appeal"],
    "launch-nihb": ["Official appeal instructions", "https://www.sac-isc.gc.ca/eng/1579792696583/1579792732972"],
    "launch-jordan": ["Official appeal instructions", "https://www.sac-isc.gc.ca/eng/1568396296543/1582657596387"],

    "cra-p148": ["CRA guide: objections and Tax Court", "https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/p148/p148-resolving-your-dispute-objection-appeal-rights-under-income-tax-act.html"],
    "sst-cpp-ad-when": ["Tribunal Appeal Division deadline", "https://www.sst-tss.gc.ca/en/your-appeal/canada-pension-plan-disability-appeal-division-when-appeal"],
    "ab-notice": ["Notice of Appeal form AAS13358", "https://cfr.forms.gov.ab.ca/Form/AAS13358.pdf"],
    "ab-pdd-form": ["PDD Notice of Appeal form PDD0021", "https://cfr.forms.gov.ab.ca/form/pdd0021"],
    "ab-admin-review": ["Administrative Review", "https://manuals.alberta.ca/dia-policy-manual/aish-adap-program-policy/appeals/administrative-review/"],
    "ab-advocate": ["Advocate for Persons with Disabilities", "https://www.alberta.ca/advocate-persons-disabilities"],
    "eaat-how": ["Tribunal Notice of Appeal and how to send it", "https://eaat.ca/how-to-appeal/"],
    "eaat-after": ["After the tribunal decision", "https://eaat.ca/if-dissatisfied-with-your-appeal/"],
    "bc-eapwd-reg": ["Disability assistance review rules", "https://www.bclaws.gov.bc.ca/civix/document/id/lc/statreg/265_2002"],
    "sbt-brochure": ["Tribunal information and free legal clinics", "https://tribunalsontario.ca/documents/sbt/SBT%20Information%20Brochure.html"],
    "dtc-decision": ["CRA decision and review", "https://www.canada.ca/en/revenue-agency/services/tax/individuals/segments/tax-credits-deductions-persons-disabilities/disability-tax-credit/cra-decision-dtc.html"],
    "cra-rc592": ["Notice of Objection RC592", "https://www.canada.ca/en/revenue-agency/services/forms-publications/forms/rc592.html"],
    "cra-t400a": ["CRA form cancellation", "https://www.canada.ca/en/revenue-agency/services/forms-publications/forms/t400a.html"],
    "cra-obj-it": ["How to object (use RC592, not the old form listed)", "https://www.canada.ca/en/revenue-agency/services/about-canada-revenue-agency-cra/complaints-disputes/file-objection-cppei-appeal-minister/income-tax.html"],
    "cra-rc4443": ["Tax Court steps", "https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/rc4443-2/appealing-income-tax-assessments-tax-court-canada.html"],
    "cpp-recon": ["CPP reconsideration", "https://www.canada.ca/en/services/benefits/publicpensions/cpp/request-reconsideration.html"],
    "esdc-cpp-toolkit": ["CPP disability toolkit", "https://www.canada.ca/en/employment-social-development/programs/pension-plan-disability-benefits/reports/toolkit.html"],
    "isp1145": ["Form ISP-1145", "https://catalogue.servicecanada.gc.ca/apps/EForms/pdf/en/ISP-1145.pdf"],
    "sst-cpp-gd-when": ["Tribunal deadlines for CPP", "https://www.sst-tss.gc.ca/en/your-appeal/canada-pension-plan-disability-general-division-when-appeal"],
    "sst-cpp-gd-how": ["How to appeal a CPP decision", "https://www.sst-tss.gc.ca/en/your-appeal/canada-pension-plan-disability-general-division-appeal"],
    "sst-help": ["Tribunal support", "https://www.sst-tss.gc.ca/en/your-appeal/get-help-your-appeal"],
    "cdb-after": ["Benefit review steps", "https://www.canada.ca/en/services/benefits/disability/canada-disability-benefit/after-apply.html"],
    "cdb0006": ["Form CDB0006", "https://catalogue.servicecanada.gc.ca/apps/EForms/pdf/en/SC-CDB0006.pdf"],
    "sst-cdb-when": ["Tribunal deadlines for the benefit", "https://www.sst-tss.gc.ca/en/your-appeal/canada-disability-benefit-general-division-when-appeal"],
    "sst-cdb-gd": ["Tribunal appeal process", "https://www.sst-tss.gc.ca/en/your-appeal/canada-disability-benefit-general-division-appeal"],
    "sst-cdb-help": ["Help with the appeal", "https://www.sst-tss.gc.ca/en/your-appeal/canada-disability-benefit-general-division-get-help-your-appeal"],
    "oas-recon": ["Pension review steps", "https://www.canada.ca/en/services/benefits/publicpensions/old-age-security/request-reconsideration.html"],
    "isp3134": ["Form ISP-3134", "https://catalogue.servicecanada.gc.ca/apps/EForms/pdf/en/ISP-3134.pdf"],
    "sst-oas-gd-when": ["Tribunal deadlines for Old Age Security", "https://www.sst-tss.gc.ca/en/your-appeal/old-age-security-guaranteed-income-supplement-general-division-when-appeal"],
    "ab-adap-appeal": ["Appeal an ADAP decision", "https://www.alberta.ca/adap-appeal-a-decision"],
    "ab-aish-appeal": ["Appeal an AISH decision", "https://www.alberta.ca/appeal-aish-decision"],
    "ab-aishm-appealing": ["Filing rules", "https://manuals.alberta.ca/dia-policy-manual/aish-adap-program-policy/appeals/appealing-a-decision/"],
    "ab-aishm-limits": ["Rules on new evidence", "https://manuals.alberta.ca/dia-policy-manual/aish-adap-program-policy/appeals/limits-to-the-appeal-panel-s-authority/"],
    "ab-after-hearing": ["After the hearing", "https://manuals.alberta.ca/dia-policy-manual/aish-adap-program-policy/appeals/after-the-appeal-hearing/"],
    "ab-contacts": ["Secretariat contacts", "https://www.alberta.ca/appeals-secretariat-forms-and-contacts"],
    "ab-duties": ["Rules about work duties", "https://manuals.alberta.ca/dia-policy-manual/aish-adap-program-policy/eligibility/maintaining-eligibility/"],
    "ab-ies-appeal": ["Income Support appeal steps", "https://www.alberta.ca/appeal-income-employment-supports-decision"],
    "ab-is-brochure": ["Older brochure: when the time starts", "https://www.humanservices.alberta.ca/documents/income-supports-appeal-process-brochure.pdf"],
    "ab-ies-hearing": ["Income Support hearings", "https://www.alberta.ca/income-employment-supports-appeal-hearing"],
    "ab-fscd-appeal2": ["FSCD appeal steps", "https://www.alberta.ca/family-support-children-disabilities-appeal-decision"],
    "ab-fscd-hearing": ["FSCD hearing", "https://www.alberta.ca/fscd-appeal-hearing"],
    "ab-fscd-resolve": ["Other ways to resolve a dispute", "https://www.alberta.ca/fscd-resolve-concerns"],
    "ab-pdd-resolve": ["PDD reviews and mediation", "https://www.alberta.ca/pdd-how-to-resolve-concerns"],
    "ab-pdd-appeal": ["PDD appeals", "https://www.alberta.ca/persons-with-developmental-disabilities-appeal-a-decision"],
    "ab-aadl-cost": ["AADL appeal steps", "https://www.alberta.ca/aadl-cost-sharing-of-benefits"],
    "ab-aadl-manual-pdf": ["AADL manual", "https://open.alberta.ca/dataset/8476d5ff-7280-495f-a858-f14286566406/resource/875478e5-0b16-494d-b73e-1d01d8d82df4/download/pphs-aadl-manual-gn-general-policies-procedures-2026-08.pdf"],
    "ab-aadl-form": ["Cost-share appeal form", "https://cfr.forms.gov.ab.ca/Form/AADL0993"],
    "ab-achb": ["Child Health Benefit", "https://www.alberta.ca/alberta-child-health-benefit"],
    "ab-aahb": ["Adult Health Benefit", "https://www.alberta.ca/alberta-adult-health-benefit"],
    "bc-hr0100": ["Reconsideration form HR0100", "https://www2.gov.bc.ca/assets/gov/british-columbians-our-governments/policies-for-government/bc-employment-assistance-policy-procedure-manual/forms/pdfs/HR0100.pdf"],
    "bc-recon-policy": ["Ministry review policy", "https://www2.gov.bc.ca/gov/content/governments/policies-for-government/bcea-policy-and-procedure-manual/decisions-reconsideration-and-appeal/reconsideration"],
    "eaat-home": ["Tribunal deadline and forms", "https://eaat.ca/"],
    "bc-recon-public": ["Ministry instructions with older tribunal deadline", "https://www2.gov.bc.ca/gov/content/family-social-supports/income-assistance/apply-for-assistance/rights-responsibilities/reconsideration-appeals"],
    "bc-appeal-policy": ["Appeal policy", "https://www2.gov.bc.ca/gov/content/governments/policies-for-government/bcea-policy-and-procedure-manual/decisions-reconsideration-and-appeal/appeal"],
    "bc-ea-reg": ["Appeal regulation", "https://www.bclaws.gov.bc.ca/civix/document/id/lc/statreg/263_2002"],
    "eaat-interp": ["Hearing supports", "https://eaat.ca/interpreters-and-other-supports/"],
    "bc-athome-elig": ["At Home decisions", "https://www2.gov.bc.ca/gov/content/health/managing-your-health/child-behaviour-development/support-needs/complex-health-needs/at-home-program/at-home-program-eligibility"],
    "bc-mcfd-complaints": ["Ministry complaints", "https://www2.gov.bc.ca/gov/content/family-social-supports/data-monitoring-quality-assurance/child-family-service-complaints"],
    "clbc-complaints": ["CLBC complaints policy", "https://www.communitylivingbc.ca/wp-content/uploads/CLBC-Complaints-Resolution-Policy.pdf"],
    "clbc-elig-policy": ["CLBC eligibility policy", "https://www.communitylivingbc.ca/wp-content/uploads/ELIG_POL_2018_04_27_FNL.pdf"],
    "bc-autism-faq": ["Autism funding questions", "https://www2.gov.bc.ca/gov/content/health/managing-your-health/child-behaviour-development/support-needs/faq-families-eligible-for-autism-funding"],
    "bc-disability-benefit": ["Children and Youth Disability Benefit", "https://www2.gov.bc.ca/gov/content/health/managing-your-health/child-behaviour-development/support-needs/financial-supports/disability-benefit"],
    "sk-said-page": ["SAID program and deadline", "https://www.saskatchewan.ca/residents/family-and-social-support/people-with-disabilities/income-support-for-people-with-disabilities"],
    "sk-said-handbook": ["SAID handbook with longer limit", "https://pubsaskdev.blob.core.windows.net/pubsask-prod/84699/84699-SAID-Handbook.pdf"],
    "sk-said-reg": ["SAID regulations", "https://publications.saskatchewan.ca/api/v1/products/66023/formats/73416/download"],
    "sk-said-manual": ["SAID policy manual", "https://publications.saskatchewan.ca/api/v1/products/28896/formats/35930/download"],
    "sk-sis-reg": ["Income Support regulations", "https://publications.saskatchewan.ca/api/v1/products/101721/formats/112434/download"],
    "sk-sis-manual": ["Income Support manual", "https://publications.saskatchewan.ca/api/v1/products/101659/formats/112381/download"],
    "sk-sail": ["SAIL program", "https://www.saskatchewan.ca/residents/health/accessing-health-care-services/health-services-for-people-with-disabilities/sail"],
    "mb-forms-ssab": ["Online notice of appeal", "https://forms.gov.mb.ca/notice-of-appeal-to-the-social-services-appeal-board/"],
    "mb-ssab": ["Board programs and steps", "https://www.gov.mb.ca/fs/ssab/"],
    "mb-ssab-act": ["Board deadlines in law", "https://web2.gov.mb.ca/laws/statutes/ccsm/s167.php?lang=en"],
    "mb-ssab-brochure": ["Board contacts", "https://www.gov.mb.ca/fs/ssab/pubs/ssab_brochure.pdf"],
    "mb-mhab-faq": ["Home care appeals and form", "https://www.gov.mb.ca/health/appealboard/faq.html"],
    "mb-hsia": ["Health appeal law", "https://web2.gov.mb.ca/laws/statutes/ccsm/h035.php?lang=en"],
    "on-appeals": ["How to request an internal review", "https://www.ontario.ca/page/internal-reviews-and-appeals-social-assistance"],
    "on-odsp-132": ["ODSP review and appeal policy", "https://www.ontario.ca/document/ontario-disability-support-program-policy-directives-income-support/132-appeals"],
    "ow-102": ["Ontario Works appeal policy", "https://www.ontario.ca/document/ontario-works-policy-directives/102-appeal-process"],
    "odspa": ["ODSP law", "https://www.ontario.ca/laws/statute/97o25b"],
    "owa": ["Ontario Works law", "https://www.ontario.ca/laws/statute/97o25a"],
    "odsp-reg": ["ODSP regulations", "https://www.ontario.ca/laws/regulation/980222"],
    "ow-reg": ["Ontario Works regulations", "https://www.ontario.ca/laws/regulation/980134"],
    "sbt-form1": ["Tribunal appeal form 1", "https://tribunalsontario.ca/documents/sbt/Form%201.pdf"],
    "sbt-rules": ["Tribunal rules", "https://tribunalsontario.ca/documents/sbt/SBT-Rules_of_Procedure.html"],
    "adp-manual-gen": ["Devices manual, section on appeals", "https://files.ontario.ca/moh-adp-policies-and-procedures-manual-assistive-devices-program-2023-07-01.pdf"],
    "adp-mob": ["Mobility device information", "https://forms.mgcs.gov.on.ca/dataset/b1b9ec8c-bd67-4eb6-b510-08f54874c22f/resource/4e58f249-97f6-4908-bf25-c5e2bb9c5aba/download/2196-67e_information.pdf"],
    "ssah": ["Special Services at Home review steps", "https://www.ontario.ca/page/special-services-home"],
    "oap-don": ["Independent Review Office form", "https://accessoap.ca/iro-application-of-determination-of-needs/"],
    "ohah-exp": ["Ontario Health atHome complaints", "https://ontariohealthathome.ca/contact/patient-experience-and-feedback/"],
    "hccsa-reg": ["Home care appeal rules", "https://www.ontario.ca/laws/regulation/220187"],
    "hsarb": ["Appeal board contacts", "https://www.hsarb.on.ca/scripts/english/"],
    "qc-rev-form": ["Formulaire de révision de Services Québec", "https://cdn-contenu.quebec.ca/cdn-contenu/adm/min/emploi-solidarite-sociale/aide-sociale-solidarite-sociale/FO-0023-dem-revision.pdf"],
    "lsrq": ["Loi sur l’aide aux personnes et aux familles", "https://www.legisquebec.gouv.qc.ca/fr/document/lc/A-13.1.1"],
    "taq-form": ["Formulaire du Tribunal", "https://www.taq.gouv.qc.ca/fileadmin/documents/file/publications/formulaires/recours-introductif/formulaires_requete_introductive_2026/formulaire_recours_introductif2026.pdf"],
    "taq-depliant": ["Démarches au Tribunal", "https://www.taq.gouv.qc.ca/fileadmin/documents/file/publications/Depliants/Feuillet-A_contester-decision_VF062025.pdf"],
    "taq-suspension": ["Suspension d’une décision", "https://www.taq.gouv.qc.ca/fileadmin/documents/file/publications/Depliants/Depliant_107_SAS.pdf"],
    "taq-handicap": ["Mesures d’adaptation", "https://www.taq.gouv.qc.ca/le-tribunal/les-engagements-du-tribunal/personnes-handicapees"],
    "rq-af": ["Révision de l’Allocation famille", "https://www.retraitequebec.gouv.qc.ca/fr/nous-joindre/Pages/recours-insatisfaction-af.aspx"],
    "rq-seh-form": ["Formulaire de révision du supplément (anglais)", "https://www.retraitequebec.gouv.qc.ca/en/forms/forms-concerning-family-allowance/application-review-forms-family-allowance/application-review-supplement-handicapped-children"],
    "i3-seh": ["Loi sur les impôts", "https://www.legisquebec.gouv.qc.ca/fr/document/lc/I-3#se:1029_8_61_39"],
    "rq-recours": ["Recours auprès de Retraite Québec", "https://www.rrq.gouv.qc.ca/fr/retraite/rrq/recours/Pages/recours.aspx"],
    "r9": ["Loi sur le régime de rentes du Québec", "https://www.legisquebec.gouv.qc.ca/fr/document/lc/R-9"],
    "a29": ["Loi sur l’assurance maladie", "https://www.legisquebec.gouv.qc.ca/fr/document/lc/A-29"],
    "saaq-vignette": ["Décision de la SAAQ (anglais)", "https://saaq.gouv.qc.ca/en/persons-mobility-impairment/obtaining-disabled-parking-permit"],
    "nb-reg": ["Regulation, sections 15 and 26", "https://laws.gnb.ca/en/pdf/cr/95-61.pdf"],
    "nb-guide": ["Forms and contacts", "https://www2.gnb.ca/content/dam/gnb/Departments/sd-ds/pdf/SocialAssistance/ReviewAppealProcess.pdf"],
    "nb-pm-appeals": ["Limits on appeals (older deadlines)", "https://www2.gnb.ca/content/gnb/en/departments/social_development/policy_manual/intake_and_continuingeligibility0/content/appeals.html"],
    "nb-mab": ["Medical Advisory Board reviews", "https://www2.gnb.ca/content/gnb/en/departments/social_development/policy_manual/applicant_and_clienttypes/content/blind_deaf_disabled.html"],
    "nb-dsp": ["Disability Support Program", "https://www.gnb.ca/en/topic/family-home-community/persons-with-disabilities/disability-support.html"],
    "ns-ia-appeal": ["Income Assistance reviews", "https://novascotia.ca/coms/employment/decision-reviews-and-appeals/"],
    "ns-dsp-howto": ["Disability Support reviews", "https://novascotia.ca/coms/disabilities/documents/HowtoAppeal.html"],
    "ns-dsp-new": ["Guide and review form", "https://novascotia.ca/coms/employment/forms-and-brochures/When-you-Disagree-A-Guide-to-Addressing-Decisions-under-ESIA-DSP.pdf"],
    "ns-esia-manual": ["Income Assistance manual", "https://novascotia.ca/coms/employment/documents/ESIA_Program_Policy_Manual.pdf"],
    "ns-dsp-policy": ["Disability Support policy", "https://novascotia.ca/coms/disabilities/documents/Disability_Support_Program_Policies.pdf"],
    "ns-appeal-regs": ["Appeal regulations", "https://novascotia.ca/just/regulations/regs/esiaappl.htm"],
    "pe-sa-regs": ["Appeal rules and payments", "https://www.princeedwardisland.ca/sites/default/files/legislation/s04-3g-social_assistance_act_regulations.pdf"],
    "pe-appform": ["Appeal application form", "https://www.princeedwardisland.ca/sites/default/files/publications/applicant_appeal_declaration.pdf"],
    "pe-ch35": ["Social programs legislation", "https://docs.assembly.pe.ca/download/dms?objectId=3022b878-2bf6-4c7f-ba3d-052eb4ab3189&fileName=chapter-35.pdf"],
    "pe-social-programs-booklet": ["Social programs booklet", "https://www.princeedwardisland.ca/sites/default/files/publications/aasbooklet.pdf"],
    "nl-appeal": ["Review and appeal steps", "https://www.gov.nl.ca/sswb/the-appeal-process/"],
    "nl-appform": ["Application for review", "https://www.gov.nl.ca/sswb/files/applicationforreview-nov-2025.pdf"],
    "nl-appform-2025": ["Application for appeal", "https://www.gov.nl.ca/sswb/files/appeal-application-nov-2025.pdf"],
    "nl-act": ["Income Support law", "https://www.assembly.nl.ca/legislation/sr/statutes/i00-1.htm"],
    "nl-hs-handbook": ["Home support handbook", "https://www.gov.nl.ca/hcs/files/personsdisabilities-pdf-home-support-program-client-handbook.pdf"],
    "ab-over": ["AISH and ADAP overpayments", "https://www.alberta.ca/aish-overpayments"],
    "odsp-over": ["ODSP overpayment rules", "https://www.ontario.ca/document/ontario-disability-support-program-policy-directives-income-support/111-recovery"],
    "ow-over": ["Ontario Works overpayment rules", "https://www.ontario.ca/document/ontario-works-policy-directives/93-recovery-overpayments"],
    "nl-over": ["Overpayment rules", "https://www.gov.nl.ca/sswb/policymanual/files/policymanual-pdf-is-uor-overpayments.pdf"],
    "yt-sa-regs": ["Social Assistance Regulation", "https://laws.yukon.ca/cms/images/LEGISLATION/SUBORDINATE/2012/2012-0083/2012-0083_1.pdf"],
    "yt-sa-page": ["Social assistance", "https://yukon.ca/en/legal-and-social-supports/supports-adults-and-seniors/apply-social-assistance"],
    "nu-ia-regs": ["Nunavut Income Assistance Regulations", "https://www.nunavutlegislation.ca/en/consolidated-law/income-assistance-regulations-consolidation"],
    "yt-housing-appeal": ["Appeal a Yukon Housing decision", "https://yukon.ca/en/housing-and-property/social-housing-tenant-supports/appeal-decision-yukon-housing-program"],
    "nt-ia-regs": ["Social Assistance Appeals Regulations", "https://gnwt.ca/resources/social-assistance-appeals-regulations"],
    "nt-ia-form": ["Form O: Application to Appeal", "https://gnwt.ca/resources/income-assistance-form-o-application-appeal"],
    "nt-ia-handbook": ["Income Assistance Handbook", "https://gnwt.ca/sites/default/files/legacy_ece/resources/income_assistance_handbook.pdf"],
    "nt-ehb-appeal": ["Appeal an Extended Health Benefits decision", "https://gnwt.ca/health-and-wellness/health-care-card-and-benefits/extended-health-benefits/appeal-extended-health-benefits-decision"],
    "nt-travel-page": ["Medical travel and appeals", "https://gnwt.ca/health-and-wellness/health-care-card-and-benefits/medical-travel"],
    "nt-housing-appeal": ["Housing appeals", "https://gnwt.ca/housing-tenancy-and-land/social-housing/housing-appeal-committee"],
    "nt-sfa-appeal": ["Student Financial Assistance appeals", "https://gnwt.ca/education-training-and-employment/post-secondary-education-and-student-financial-assistance/appeals"],
    "nt-housing-form": ["Housing Appeal Form", "https://gnwt.ca/sites/default/files/legacy_nwthc/resources/housing_appeal_form_fillable_1.pdf"],
    "nt-heat-policy": ["Senior Home Heating Subsidy policy manual", "https://gnwt.ca/sites/default/files/documents/Senior%20Home%20Heating%20Subsidy%20Policy%20Manual.pdf"],
    "nt-travel-form": ["Medical travel Appeal Request Form", "https://gnwt.ca/resources/nwt-medical-travel-program-appeal-request-form"],
    "nt-sfa-form": ["Form C: Request for Appeal", "https://gnwt.ca/resources/form-c-request-appeal-sfa"],
    "nu-ia-appeal": ["Income Assistance appeals", "https://www.gov.nu.ca/en/social-supports/request-appeals-income-assistance"],
    "nl-db": ["Disability Benefit", "https://www.gov.nl.ca/sswb/newfoundland-and-labrador-disability-benefit/"],
  };
  const routes = [];
  const step = (what, deadline, how, source) => ({ what, deadline, how, source });
  const unknown = "Not published on the pages we read. Ask right away.";
  const phone = (label, number) => ({ label: `${label}: ${number}`, url: `tel:${number.replace(/\D/g, "")}` });
  function route(region, key, name, ids, refs, first = null, next = null, extra = {}) {
    const sources = refs.split(" ").map(id => ({ id, label: pages[id][0], url: pages[id][1], verified: /^(launch|yt|nt|nu)-/.test(id) ? "2027-01" : "2026-12" }));
    const kind = !ids ? null : !first || ["at-home", "on-home", "nl-home"].includes(key) ? "ask"
      : ["cdb", "fscd", "pdd", "aadl", "assistance", "mb-home", "autism-review", "aide", "nb-assistance", "pe-board", "nl-income"].includes(key) ? "attach" : "letter";
    routes.push({ key, kind, region, name, ids: ids ? ids.split(" ") : [], published: !!first,
      first, next, late: "", payments: "", cannot: [], help: [], timing: "", ...extra, sources,
      links: [...(extra.phones || []), ...sources.map(({ label, url }) => ({ label, url }))] });
  }

  route("FED", "ei-special", "EI sickness and caregiving benefits", "ei-sickness ei-caregiving", "launch-ei-special",
    step("Ask Service Canada for a review.", "Within 30 days after Service Canada tells you its decision.", "Mail INS5210 or take it in person. It is free. Explain why if your request is late.", "launch-ei-special"),
    step("Appeal to the EI Board of Appeal.", "Within 30 days after you get the review decision.", "Follow the steps on the official page.", "launch-ei-special"), {"kind":"attach"});
  route("FED", "vac-disability", "Veterans Affairs Canada disability benefits", "veterans-disability", "launch-vac-disability",
    step("Ask for a departmental review if you have new evidence.", "Not published on the official page for this step.", "Ask the Bureau of Pensions Advocates for a free lawyer: 1-877-228-2250.", "launch-vac-disability"),
    step("Ask the Veterans Review and Appeal Board for a review hearing, then an appeal hearing if needed.", "Federal Court: 30 days after the Board's final decision.", "Use the official page to check the steps with the Board.", "launch-vac-disability"), {"kind":"ask"});
  route("FED", "nihb", "Non-Insured Health Benefits", "nihb", "launch-nihb",
    step("Send a signed appeal letter.", "Not published as a general deadline on the official page.", "Use mail, fax or the NIHB web account, not email. For medical travel use mail or fax only.", "launch-nihb"),
    null, {"kind":"letter","help":["There are three levels. NIHB aims to decide appeals within 30 business days 80% of the time.","If someone appeals for you, give them written permission."],"cannot":["You cannot appeal items the program excludes."]});
  route("FED", "jordan", "Jordan's Principle", "jordans-principle", "launch-jordan",
    step("Send a written appeal.", "Within one year after the denial.", "Send it to the regional focal point. The program aims to review it in 30 business days.", "launch-jordan"),
    step("Ask the Federal Court to review the decision.", "Within 30 days after the appeal decision.", "Check the official request page for the next step.", "launch-jordan"), {"kind":"letter"});

  route("FED", "dtc", "Disability Tax Credit", "dtc",
    "dtc-decision cra-rc592 cra-t400a cra-obj-it cra-rc4443 cra-p148",
    step("File an objection with the CRA. You can also ask for a second look with new medical details. That may not stop the objection deadline.",
      "90 days from the date on the notice of determination (the CRA decision).",
      "In your CRA account choose “Register my formal dispute”. Or send form RC592 or a signed letter with your reasons to the Chief of Appeals. T400A was cancelled.", "dtc-decision"),
    step("Appeal to the Tax Court of Canada.", "The court must receive it within 90 days from the date the CRA sent the notice of confirmation or assessment, including a reassessment.", "File with the court.", "cra-rc4443"), {
      late: "Write to the Chief of Appeals as soon as possible, up to one year after the objection deadline. Explain what stopped you or how you tried to resolve it with the CRA. If the CRA refuses more time, the Tax Court must receive your request within 90 days of the day the CRA sent the refusal.",
      cannot: ["You cannot object to an issue if you gave up that right in writing."],
      help: ["Ask what was missing. For a second look, use Submit documents with your case number or mail the tax centre that handled it.", "An authorized representative can file an objection for you.", "You can also go to the Tax Court if the CRA gives no decision within 90 days of the day you filed your objection."],
    });
  const sst = source => step("Appeal to the Social Security Tribunal.",
    "The tribunal must receive it within 90 days. Day 1 is the day after you get the reconsideration decision.", "Send a Notice of Appeal to the General Division. My SST Portal is one way. Weekends and holidays count. If the last day is a Saturday, it must arrive by then. If it is a Sunday or holiday, it must arrive by the next business day.", source);
  const sstLate = "At the tribunal, explain why you are late. It cannot accept an appeal more than a year after you got the reconsideration decision.";
  const sstNext = "If the General Division says no, the Appeal Division must receive your appeal within 90 days after you get that decision. The same weekend and holiday rule applies.";
  const reconsider = "Ask Service Canada for reconsideration.";
  const received = "90 days after you receive the decision letter.";
  route("FED", "cpp", "CPP disability and CPP children’s benefit", "cpp-disability cpp-childrens-benefit", "cpp-recon isp1145 sst-cpp-gd-when sst-cpp-gd-how sst-cpp-ad-when sst-help esdc-cpp-toolkit",
    step(reconsider, received, "Use My Service Canada Account or send ISP-1145 to the return address on your letter.", "cpp-recon"), sst("sst-cpp-gd-when"), {
      late: `For reconsideration, explain the delay and show you always meant to ask. Service Canada may allow more time in special cases. ${sstLate}`,
      help: ["A tribunal navigator can explain the process.", sstNext], timing: "Service Canada says it will decide a disability reconsideration within 120 days of getting your request.",
      phones: [phone("Service Canada", "1-800-277-9914"), phone("Tribunal", "1-877-227-8577")],
    });
  route("FED", "cdb", "Canada Disability Benefit", "cdb-adult", "cdb-after cdb0006 sst-cdb-when sst-cdb-gd sst-cdb-help",
    step(reconsider, "180 days from the date on your decision letter.", "Take form CDB0006 to Service Canada or mail it to the CDB Processing Centre.", "cdb-after"), sst("sst-cdb-when"), {
      late: `For reconsideration, explain what stopped you from sending your request sooner. ${sstLate}`,
      help: ["A legal representative can ask for reconsideration. Permission just to talk to Service Canada is not enough.", "The tribunal offers help with the process. There is no fee to appeal.", sstNext],
    });
  route("FED", "oas", "Old Age Security (OAS), GIS and Allowance", "oas-gis oas-allowance oas-allowance-survivor", "oas-recon isp3134 sst-oas-gd-when",
    step(reconsider, received, "Use My Service Canada Account, form ISP-3134 or a letter.", "oas-recon"), sst("sst-oas-gd-when"), {
      late: `Service Canada may accept a late reconsideration request in some cases. ${sstLate}`, help: [sstNext], timing: "Reconsideration can take several months.",
    });

  const panel = source => step("The appeal panel’s decision is final.", "6 months from the date the panel made its decision.", "You can ask a court to review it.", source);
  const abTime = "Within 30 days of notice of the decision and your right to appeal.";
  const extension = "Ask for more time. Say when you got the decision, when you learned the deadline and why you missed it.";
  const secretariat = phone("Appeals Secretariat in Edmonton", "780-427-2709");
  route("AB", "aish-adap", "AISH and ADAP", "aish adap",
    "ab-adap-appeal ab-aish-appeal ab-notice ab-aishm-appealing ab-aishm-limits ab-after-hearing ab-contacts ab-duties ab-admin-review ab-advocate ab-over",
    step("Give the program any new evidence first. Once you appeal, it does not look at new evidence. Then appeal in writing before the deadline. You cannot appeal an AISH medical refusal. You can appeal an ADAP medical refusal and many money or eligibility decisions.", abTime,
      "Send Notice of Appeal form AAS13358 or a signed letter to the Appeals Secretariat at ALSS.Appeals@gov.ab.ca. Say when you got the decision and when you were told you could appeal.", "ab-aishm-appealing"), panel("ab-after-hearing"), {
      late: extension, keep: ["If you miss the 30 days, you can ask for more time to appeal.", "If your application was denied, you have 12 months from notice of the first decision to send more information. You cannot do this while an appeal is underway."], phones: [secretariat, phone("Appeals Secretariat in Calgary", "403-297-5636"), phone("Appeals Secretariat in Red Deer", "403-340-5531"), phone("Appeals Secretariat in Lethbridge", "403-381-5681"), phone("Advocate for Persons with Disabilities", "1-800-272-8841")],
      cannot: ["You cannot appeal a move from AISH to ADAP or decisions about work duties."],
      timing: "After you file, another worker reviews the decision first. This is usually done in 14 to 21 calendar days, sometimes longer.",
      help: ["If your application was denied, you have 12 months from notice of the first decision to send more information. You cannot do this while an appeal is underway.", "You can also appeal not being sent to the AISH medical panel.", "ADAP medical appeals go to the Medical Appeal Panel. It usually decides on documents only.", "For a toll-free call to the Appeals Secretariat, dial 310-0000 first.", "The Advocate’s office helps you find supports. It cannot represent you at a hearing.", "For an overpayment, you can also ask in writing not to repay it, within 30 days of the notice, or within 30 days of being told the panel’s decision."],
    });
  route("AB", "income-support", "Income Support", "ab-income-support", "ab-ies-appeal ab-notice ab-is-brochure ab-ies-hearing ab-contacts",
    step("Appeal in writing. Give the program any new information first.", abTime, "Send Notice of Appeal form AAS13358 or a letter to the Appeals Secretariat. Say when you got the decision and when you were told you could appeal.", "ab-is-brochure"), panel("ab-ies-hearing"), {
      late: extension, phones: [secretariat], cannot: ["The panel cannot review start or end dates for income support."], help: ["You can ask for an interpreter or bring a support person."],
    });
  const fortyFive = "45 days from when you got the decision and were told of your right to appeal.";
  route("AB", "fscd", "Family Support for Children with Disabilities", "fscd", "ab-fscd-appeal2 ab-notice ab-fscd-hearing ab-fscd-resolve",
    step("The child’s guardian can appeal.", fortyFive, "Send the FSCD Notice of Appeal (form AAS13358) to the Appeals Secretariat.", "ab-fscd-appeal2"), panel("ab-fscd-hearing"), {
      late: "No extensions. Mediation pauses the time limit until the day after mediation ends. Do not assume a program review pauses it.",
      cannot: ["The panel cannot review a change of worker, diagnosis, assessment results or a court decision."], help: ["Ask for an interpreter or a list of groups that can help.", "You can also ask for a program review within 30 calendar days of being told the decision. It may not pause the appeal deadline."], phones: [secretariat],
    });
  route("AB", "pdd", "Persons with Developmental Disabilities", "pdd", "ab-pdd-resolve ab-pdd-appeal ab-pdd-form",
    step("Appeal to the Citizen’s Appeal Panel.", `${fortyFive} If you chose mediation first, 30 days after mediation ends.`, "Send the PDD Notice of Appeal (form PDD0021) to the Appeals Secretariat.", "ab-pdd-resolve"), null, {
      late: "You can ask for more time.", cannot: ["You cannot appeal a decision to refuse, end or change a service provider’s contract."],
      help: ["You can ask your worker for a review or mediation within 30 days of being told the decision.", "Ask for an interpreter if needed."], phones: [secretariat], timing: "A program review is done within 15 working days.",
    });
  route("AB", "aadl", "Alberta Aids to Daily Living: cost-share exemption", "aadl", "ab-aadl-cost ab-aadl-manual-pdf ab-aadl-form",
    step("Refused more items, or items more often? Ask your authorizer right away: they have 20 business days from the refusal to send it to a committee. If AADL refuses to waive your share of the cost, ask the director for a review.", unknown, "For your share of the cost, send form AADL0993 to AADL.", "ab-aadl-manual-pdf"),
    step("Ask for the Citizen’s Appeal Panel.", "Use the date AADL gives you after review.", "Write to AADL to have it forwarded.", "ab-aadl-manual-pdf"), {
      help: ["For a refusal about how much or how often, use the separate process below."],
    });
  route("AB", "aadl-quantity", "Alberta Aids to Daily Living: quantity or frequency", "", "ab-aadl-cost ab-aadl-manual-pdf",
    step("Ask your authorizer or specialty supplier to send the refusal to the Quantity and Frequency Review Committee.", "20 business days from the program manager’s refusal.", "They send it through Alberta Blue Cross. You cannot send this one yourself, so ask them right away.", "ab-aadl-manual-pdf"),
    step("Appeal to the AADL director.", "20 working days from the committee’s decision date, for a request your authorizer sends online. The director may allow more time.", "You, your authorizer or your supplier can do this. You can mail or fax the director appeal form to Alberta Blue Cross.", "ab-aadl-manual-pdf"), { help: ["The first request for a larger amount goes to the program manager. Your authorizer sends it within 20 days of your assessment."] });
  route("AB", "health", "Adult and Child Health Benefits: refused applications", "adult-health-benefit child-health-benefit", "ab-achb ab-aahb");

  route("BC", "assistance", "PWD designation, disability or income assistance and supplements",
    "bc-pwd-designation bc-disability-assistance-pwd bc-income-assistance bc-monthly-nutritional-supplement bc-medical-transportation bc-optical-supplement bc-medical-equipment-devices bc-dental-supplement bc-hearing-supplements bc-ppmb bc-bus-pass",
    "bc-hr0100 bc-recon-policy eaat-home eaat-how bc-recon-public bc-appeal-policy bc-ea-reg bc-eapwd-reg eaat-interp eaat-after",
    step("Talk to a worker, then request reconsideration.", "20 business days after you were told the decision.", "Send HR0100 through My Self Serve or take it to a ministry or Service BC office.", "bc-recon-policy"),
    step("Appeal to the Employment and Assistance Appeal Tribunal.", "20 business days after you receive the reconsideration decision.", "Send a Notice of Appeal early. An older ministry page says 7.", "eaat-home"), {
      late: "The tribunal chair may allow more time for special circumstances.",
      payments: "If assistance is cut or stopped, ask for a supplement at each stage. You must agree to repay it if the decision stands.",
      cannot: ["No reconsideration for service complaints. The tribunal cannot review the amount you owe for an overpayment or a refusal of an appeal supplement."],
      phones: [phone("Ministry", "1-866-866-0800"), phone("Tribunal", "1-866-557-0035")], help: ["Ask an advocate for help with the form. Ask the tribunal for an interpreter.", "After a tribunal decision, a court review (judicial review) must be filed within 60 days of the date of that decision."],
      timing: "The ministry decides a reconsideration within 10 business days, or 20 if you agree. A tribunal hearing is usually within 15 business days of filing.",
    });
  route("BC", "at-home", "At Home Program: eligibility", "bc-at-home-medical bc-at-home-saet", "bc-athome-elig bc-mcfd-complaints",
    step("Make a complaint to the children’s ministry.", unknown, "Ask for complaint resolution or an administrative review. For a Medical Benefits decision, call 1-888-613-3232.", "bc-athome-elig"),
    step("Contact the Ombudsperson.", unknown, "Explain the outcome of your complaint.", "bc-mcfd-complaints"), { phones: [phone("Medical benefits", "1-888-613-3232")] });
  route("BC", "clbc-services", "Community Living BC: funding or services only", "", "clbc-complaints",
    step("Make a complaint.", unknown, "Contact the Quality Assurance Office.", "clbc-complaints"), null, { cannot: ["This process excludes eligibility requirements."] });
  route("BC", "clbc", "Community Living BC: eligibility", "bc-clbc", "clbc-elig-policy clbc-complaints");
  route("BC", "autism", "Autism Funding (under 6 and ages 6 to 18)", "bc-autism-funding-under-6 bc-autism-funding-6-18", "bc-autism-faq");
  route("BC", "youth", "Children and Youth Disability Benefit", "bc-cy-disability-benefit", "bc-disability-benefit");

  const skFunds = "Ask about temporary benefits while waiting. Exceptions apply.";
  route("SK", "said", "Saskatchewan Assured Income for Disability (SAID)", "sk-said", "sk-said-page sk-said-handbook sk-said-reg sk-said-manual",
    step("Ask for reconsideration in writing.", "Contact the office right away. Aim for 15 days from the letter date, as the government page says. The regulation gives 30 days from the decision date. The manual says 30 days from notification.", "Write to the manager at your nearest regional office.", "sk-said-page"),
    step("Tell the ministry you want to appeal.", unknown, "Money issues go to the Regional Appeal Committee. For a disability assessment, ask for an independent reviewer (adjudicator) by phone or in writing.", "sk-said-reg"), {
      payments: skFunds, help: ["An advocate can help.", "For money issues, you can go on to the Social Services Appeal Board. Tell the ministry in writing within 20 days of receiving the committee’s decision."], late: "No extension published.", timing: "The reconsideration should be done within 10 days of your request.",
    });
  route("SK", "sis", "Saskatchewan Income Support", "sk-income-support", "sk-sis-reg sk-sis-manual",
    step("Ask for reconsideration in writing.", "15 calendar days after the date of the decision.", "Send a letter or email to the Manager, Service Delivery.", "sk-sis-reg"),
    step("Tell the ministry you want a Regional Appeal Committee hearing.", unknown, "Do this if the reconsideration does not fix it.", "sk-sis-reg"), {
      late: "No extension published.", payments: skFunds, help: ["You can bring an advocate or witnesses.", "You can go on to the Social Services Appeal Board. Tell the ministry in writing within 15 days after the committee’s decision is given in writing."], timing: "The reconsideration should be done within 7 days of your request.",
    });
  route("SK", "sail", "Saskatchewan Aids to Independent Living (SAIL)", "sk-sail", "sk-sail");

  route("MB", "ssab", "Manitoba Supports, Employment and Income Assistance (EIA) and Community Living disABILITY Services",
    "mb-supports-persons-disabilities mb-eia mb-disability-health-supports mb-community-living-disability-services", "mb-forms-ssab mb-ssab mb-ssab-act mb-ssab-brochure",
    step("Appeal to the Social Services Appeal Board. This includes disability health supports under EIA or Manitoba Supports.", "30 days from the date of the decision.", "Use the online Notice of Appeal or send a signed letter to ssab@gov.mb.ca.", "mb-ssab-act"),
    step("Ask the board to reconsider.", "30 days after the date of the board’s order.", "Write to the board with your reasons.", "mb-ssab-act"), {
      late: "The board can extend the appeal deadline before or after it passes.", keep: ["Before a hearing, call 204-945-3003 at least 2 working days ahead to confirm you are coming, or the appeal is dismissed."], cannot: ["Community Living appeals exclude requests for more funding for supports and changes to rules or policies."],
      phones: [phone("Board", "204-945-3003")], help: ["Call at least 2 working days before your hearing to confirm you are coming, or the appeal is dismissed.", "A friend, advocate or lawyer can help.", "You can ask the Court of Appeal for permission to appeal within 30 days of the board’s order. This is only for questions of law or of the board’s powers. If you asked the board to reconsider, the 30 days can run from that outcome."], timing: "A hearing is set within 35 days unless you ask for more time. The board makes its order within 15 days after the hearing.",
    });
  route("MB", "mb-home", "Home care", "mb-home-care", "mb-mhab-faq mb-hsia",
    step("Appeal to the Manitoba Health Appeal Board about eligibility, type or level of service.", "30 days after receiving notice of the decision.", "Send the home care Notice of Appeal to appeals@gov.mb.ca. Talk to the health authority without missing the deadline.", "mb-mhab-faq"),
    step("The board’s decision is final.", unknown, "You can ask the Court of King’s Bench to review the process.", "mb-mhab-faq"), {
      late: "Explain the delay in writing. The board may allow more time.", help: ["If you need an interpreter, ask before a hearing date is set. The board pays."], timing: "Written decisions usually take 4 to 6 weeks after the hearing.", phones: [phone("Board", "204-945-5408")],
    });

  const sbtCutoff = [
    "Tribunal email or fax received after 5 p.m. counts on the next non-holiday.",
    "Après 17 h, un courriel ou un fax reçu par le tribunal compte comme déposé le prochain jour non férié.",
  ];
  for (const disability of [true, false]) {
    const key = disability ? "odsp" : "ow";
    const policy = disability ? "on-odsp-132" : "ow-102";
    route("ON", key, disability ? "Ontario Disability Support Program (ODSP) and Assistance for Children with Severe Disabilities" : "Ontario Works",
      disability ? "odsp acsd" : "on-ontario-works", `on-appeals ${policy} ${key}-reg ${key}a sbt-form1 sbt-rules sbt-brochure ${key}-over`,
      step("Ask for an internal review in writing.", "30 calendar days from receipt or assumed receipt of the decision. Ordinary mail counts as received on the third day after mailing.",
        "Send the Request for Internal Review or a letter with your date of birth to the office that sent the decision." + (disability ? " For a disability refusal, write to the Disability Adjudication Unit." : " You can use MyBenefits."), `${key}-reg`),
      step("Appeal to the Social Benefits Tribunal.", "30 calendar days from receipt or assumed receipt of the review result, or from when it was due, whichever comes first.", "File Form 1. Do not wait for a late reply. Review is due 30 calendar days after the office gets your request.", policy), {
        late: "In your review request, explain what was beyond your control. Ask the tribunal about extra time for a late appeal. No appeal can start more than one year after the review decision.",
        payments: disability ? "If you already get ODSP and face hardship, you can ask the tribunal for temporary help. You may have to repay it. This does not apply to refused applications." : "If you face hardship, you can ask the tribunal for temporary help, even if your application was refused. You may have to repay it.",
        cannot: [disability ? "The tribunal cannot hear employment support or discretionary benefit appeals." : "The tribunal cannot hear appeals about emergency or discretionary benefits.", "You cannot appeal a refusal of extra time for review.", "If you cancel your review request, you cannot appeal that decision later."],
        help: [sbtCutoff[0], "If the last day is a weekend or the tribunal is closed, you have until the next open day.", "These tribunal rules do not apply to internal review.", "If you miss your hearing without a good reason, the appeal is denied. You may not appeal the same issue for two years, with exceptions.", "Filing is free. A lawyer, paralegal, or an unpaid friend or relative can represent you. You can ask for an interpreter.", "Community legal clinics can help. Legal Aid Ontario: 1-800-668-8258.", "For an overpayment, you can appeal the repayment rate as well as the amount. Hardship can lower the rate.", ...(disability ? ["For a disability refusal, send new medical evidence to the Disability Adjudication Unit and the tribunal at least 30 days before the hearing, with Form 5.", "Send other documents at least 20 days before the hearing."] : ["Send documents at least 20 days before the hearing."])],
        timing: "A tribunal hearing is generally several months away.",
        phones: [phone("Tribunal", "1-800-753-3895"), phone("Legal Aid Ontario", "1-800-668-8258")],
      });
  }
  route("ON", "devices", "Assistive Devices Program", "on-adp", "adp-manual-gen adp-mob",
    step("Appeal directly to the program.", unknown, "Write to adp@ontario.ca with your contact details, health card number, decision, reasons and evidence.", "adp-manual-gen"), null, {
      cannot: ["You cannot challenge the approved price or a provider’s assessment this way. The seller cannot prepare or send your appeal."], timing: "The program aims to finish reviews within 30 business days.",
      help: ["Ask the person who authorized the device for help. If a physical disability prevents writing, ask the program to accept a verbal appeal, and check that it did. You can also complain to the program."], phones: [phone("Program", "1-800-268-6021")],
    });
  route("ON", "ssah", "Special Services at Home", "ssah", "ssah",
    step("Ask for a first review if the program applied its rules unfairly.", "20 business days after getting the decision letter.", "Write to the regional office director or their delegate.", "ssah"),
    step("Ask for a second review.", "20 business days after receiving the first review decision.", "Write to the Assistant Deputy Minister, Community Collaboration Division.", "ssah"), {
      cannot: ["The review cannot change the program or increase its resources."], timing: "The first review answer is due within 20 business days, the second within 20 days.", help: ["An advocate can help. The second decision is final."],
    });
  route("ON", "autism-review", "Ontario Autism Program: assessment of needs", "ontario-autism-program", "oap-don",
    step("Try your care coordination team first. Then contact the Independent Review Office.", "During the current funding period, before it ends.", "Submit the office’s form about the assessment process.", "oap-don"),
    step("Ask about a third-party review.", unknown, "Contact the office about its decision.", "oap-don"), {
      late: "Complaints received after the funding period are not considered.", cannot: ["The review only checks whether the right steps were followed."],
    });
  route("ON", "on-home", "Ontario Health atHome", "on-home-community-care", "ohah-exp hccsa-reg hsarb",
    step("Complain to the provider first.", unknown, "Start with the care coordinator, then the patient services manager. Ask for a formal review at patient.relations@ontariohealthathome.ca.", "ohah-exp"),
    step("If the decision stands, changes or there is no answer within 60 days after your complaint, you can appeal.", unknown, "Ask the Health Services Appeal and Review Board for a hearing at hsarb@ontario.ca.", "hccsa-reg"), {
      cannot: ["Only the patient can appeal. This covers eligibility, excluded services, amount of service and services ending. It excludes funding to buy services."], phones: [phone("Board", "1-866-282-2179")],
    });

  const taq = (source, sent = false) => step("Contestez la décision au Tribunal administratif du Québec.", sent
    ? "60 jours à compter de la date d’envoi de la décision de révision."
    : "60 jours à partir du moment où on vous avise de la décision de révision.", "Le Tribunal doit recevoir votre requête à temps. Déposez-la en ligne ou par la poste.", source);
  const tribunal = { phones: [phone("Tribunal", "1-800-567-0278")], help: ["Sans décision de révision 90 jours après la réception de votre demande, vous pouvez vous adresser directement au Tribunal. Ce délai peut être prolongé.", "Pour une mesure d’adaptation, avisez le secrétariat du Tribunal."] };
  const retraite = "Demandez une révision à Retraite Québec.";
  const sent = "90 jours à compter de la date d’envoi de la décision.";
  const qcForms = "taq-form taq-depliant taq-handicap";
  route("QC", "aide", "Aide sociale, solidarité sociale, revenu de base et Objectif emploi", "qc-aide-sociale qc-solidarite-sociale qc-revenu-base qc-objectif-emploi qc-prestations-speciales", `qc-rev-form lsrq taq-suspension ${qcForms}`,
    step("Demandez une révision par écrit.", "90 jours à partir du moment où on vous avise de la décision.", "Envoyez le formulaire 0023 au bureau de Services Québec qui a pris la décision.", "lsrq"), taq("lsrq"), {
      ...tribunal, late: "Montrez pourquoi vous ne pouviez pas agir plus tôt. Si on refuse pour retard, vous avez 15 jours après l’avis du refus pour le contester au Tribunal.",
      cannot: ["Certaines décisions laissées au choix du ministre sont exclues."], payments: "La demande ne suspend pas la décision. Si l’aide est annulée ou réduite de plus de la moitié, signalez-le : la demande est traitée en priorité. Aide sociale et solidarité sociale : si l’aide (sauf une prestation spéciale) est réduite de plus de la moitié et que la révision n’est pas rendue dans les 10 jours ouvrables, elle est rétablie jusqu’à la décision. Les 10 jours comptent à partir de la réception de votre demande ou de l’entrée en vigueur de la réduction, selon la plus tardive. Si vous avez demandé du temps pour vos documents, ils comptent à partir du jour où vous êtes prêt. Au Tribunal, vous pouvez demander de suspendre une annulation ou une réduction en cas d’urgence ou de conséquences graves. Vous pourriez devoir rembourser.",
      phones: [phone("Ministère", "1-877-767-8773"), ...tribunal.phones],
    });
  route("QC", "enfant", "Allocation famille et supplément pour enfant handicapé", "qc-allocation-famille qc-supplement-enfant-handicape qc-sehnse", `rq-af rq-seh-form i3-seh ${qcForms}`,
    step(retraite, sent, "Écrivez une lettre avec vos raisons, ou envoyez le formulaire de demande de révision, en ligne ou par la poste. Le formulaire LPF-006-2A sert seulement au supplément pour enfant handicapé.", "i3-seh"), taq("i3-seh", true), {
      ...tribunal, late: "Retraite Québec peut accorder plus de temps.",
    });
  route("QC", "rente", "Rente d’invalidité du Régime de rentes du Québec", "qc-rente-invalidite", `rq-recours r9 ${qcForms}`,
    step(retraite, sent, "Envoyez le formulaire de révision ou une lettre avec vos raisons en ligne ou par la poste.", "r9"), taq("r9", true), {
      ...tribunal, late: "Expliquez votre retard. Retraite Québec peut accorder un délai pour un motif valable.",
    });
  route("QC", "ramq", "Aides auditives, visuelles et appareils de la RAMQ", "qc-aides-auditives qc-aides-visuelles qc-appareils-deficience-physique qc-protheses-oculaires qc-lunettes-enfants", `a29 ${qcForms}`,
    step("Demandez une révision à la RAMQ.", "6 mois à partir du moment où on vous avise de la décision.", "Écrivez à la Régie en expliquant vos raisons.", "a29"), taq("a29"), {
      ...tribunal, late: "Expliquez pourquoi vous ne pouviez pas agir plus tôt.",
    });
  route("QC", "vignette", "Vignette de stationnement", "qc-vignette-stationnement", "saaq-vignette");

  route("NB", "nb-assistance", "Social assistance", "nb-social-assistance", "nb-reg nb-guide nb-pm-appeals",
    step("Ask an area reviewer to review the decision.", "30 days after receiving notice of the decision.", "Ask your worker for a Request for Review form. Return it to your local Social Development office.", "nb-reg"),
    step("Appeal to the Family Income Security Appeal Board.", "25 days after you receive the area reviewer’s decision.", "Send the Notice of Appeal from the review letter to the board chair.", "nb-reg"), {
      cannot: ["The board cannot review who counts in your household, emergency special needs or medical certification."],
      payments: "If you are no longer eligible, assistance does not continue while you wait.", help: ["For an unreasonable delay, request review at any time."], timing: "The reviewer decides within 20 days. The board holds a hearing within 20 days of your notice and decides within 15 days after it.", phones: [phone("Social Development", "1-833-733-7835"), phone("Board", "1-844-973-0497")],
    });
  route("NB", "certification", "Medical Advisory Board: disability certification", "", "nb-mab nb-pm-appeals",
    step("You cannot appeal a refusal through Social Development.", unknown, "Ask your case manager about review. They can ask the board secretary if they think the definition was met.", "nb-mab"), null, {
      cannot: ["The Family Income Security Appeal Board cannot hear this appeal either."],
      help: ["If you are still refused, you must wait six months to reapply, unless your medical condition changes a lot."],
    });
  route("NB", "nb-dsp", "Disability Support Program", "nb-disability-support-program", "nb-dsp");
  route("NS", "ns-review", "Income Assistance and Disability Support Program", "ns-income-assistance ns-disability-support-program", "ns-ia-appeal ns-dsp-howto ns-dsp-new ns-esia-manual ns-dsp-policy ns-appeal-regs",
    step("Ask for a decision review in writing.", "30 business days from the date on the letter.", "Use the form or a letter. Include the decision, your reasons, your date of birth, address and contact details. Sign and date it. Send it to your local office or DecisionReview@novascotia.ca.", "ns-ia-appeal"),
    step("Ask for an appeal hearing.", "10 business days after you get the review letter.", "Tick “Yes, I want an appeal hearing”, sign and return the letter. After the deadline the case is closed and cannot be reopened.", "ns-dsp-howto"), {
      cannot: ["This process cannot change the rules or forgive an overpayment. It excludes Direct and Enhanced Family Support for Children and adult day programs."], timing: "The review answer is due within 10 business days. The board aims to hold the hearing and decide within 45 business days of the department getting your request. It can be postponed.", phones: [phone("Help", "1-833-424-5124")],
      help: ["If the letter came by mail, policy starts the 30 days 5 business days after the letter date. To be safe, count from the letter date. If you are close to the limit, send it now.", "Income Assistance overpayments keep coming off your payments while you appeal. Asking to have one waived is a separate request."],
    });
  route("PE", "pe-board", "Social Assistance and AccessAbility Supports", "pe-social-assistance pe-accessability-supports", "pe-sa-regs pe-appform pe-ch35 pe-social-programs-booklet",
    step("Appeal directly to the Social Programs Appeal Board.", "30 days from the date of the decision.", "Fill in the online Applicant Appeal Application with your reasons. Send it to SPappeals@gov.pe.ca. The law counts from when you were told.", "pe-sa-regs"),
    step("Ask the board to review its decision only if you have new evidence.", "10 clear days after receiving the written decision.", "Give the board the new evidence. Ask how to count clear days right away.", "pe-sa-regs"), {
      payments: "If a benefit is cut, suspended, cancelled or withheld, payments continue until the board decides. You may have to pay them back. A refused application is not paid while you wait.",
      help: ["If you miss your hearing, the appeal is dismissed.", "Your coordinator can guide you. Include each reason you want the board to consider."], timing: "The law says the board holds a hearing and decides within 30 days of getting your notice.",
    });
  route("NL", "nl-income", "Income Support", "nl-income-support", "nl-appeal nl-appform nl-appform-2025 nl-act nl-over",
    step("Speak with a manager, then request an internal review in writing. Do not wait to file.", "60 days from the date of the initial decision.", "Send form 14-859 to incomesupport@gov.nl.ca.", "nl-appeal"),
    step("Appeal to the Income and Employment Support Appeal Board.", "60 days from the date of the review decision.", "Send form 14-858 to IESABAppeal@gov.nl.ca.", "nl-appeal"), {
      late: "The office says late requests are not accepted, so go by the date on your letter. The law counts the 60 days from when you were told of the decision. For the board, it counts from when you received the review result, taken as 7 business days after it was decided. If the letter date has passed, send your request right away and say when you got the letter.", help: ["For an overpayment, the office can set the repayment rate to zero while you appeal. Ask."], cannot: ["Only decisions confirmed by internal review can go to the board."], timing: "The internal review is done within 15 days. A board hearing is held within 30 days of your request.", phones: [phone("Manager", "1-877-729-7888"), phone("Board", "709-729-2479")],
    });
  route("NL", "nl-home", "Provincial Home Support Program", "nl-home-support", "nl-hs-handbook",
    step("Ask for a review of your home support assessment.", unknown, "Contact the health professional who assessed you.", "nl-hs-handbook"));
  route("NL", "nl-benefit", "Newfoundland and Labrador Disability Benefit", "nl-disability-benefit", "nl-db");
  route("YT", "yt-sa", "Social Assistance", "yt-social-assistance", "yt-sa-regs yt-sa-page",
    step("Ask the Social Assistance Review Committee to review the decision.", "30 days from when you got notice of the decision.", "Send your request by mail or by hand to the committee's executive secretary. Ask your social worker for the address.", "yt-sa-regs"), null, {
      help: ["You get at least one week's notice of the hearing. If you miss it, the committee can decide without you."],
    });
  route("YT", "yt-housing", "Yukon Housing programs", "yt-home-repair yt-rent-benefit yt-social-housing", "yt-housing-appeal",
    step("Write a letter to the director of the program.", "10 calendar days from when you got the decision.", "Ask Yukon Housing staff for the director's contact details. Say what happened and what you want them to consider.", "yt-housing-appeal"),
    step("Appeal in writing to the Board of Directors Appeals Committee.", "10 calendar days from when you got the director's answer.", "Email ykhouse@yukon.ca, fax 867-393-7597, or take it to 410 Jarvis Street, Whitehorse.", "yt-housing-appeal"), {
      cannot: ["The committee may not hear an appeal about the end of a tenancy. Go to the Residential Tenancies Office."],
      help: ["You can go to the hearing, or name someone in writing to go for you.", "You can ask for a phone or video hearing."],
      timing: "The director answers within 10 calendar days. The committee decides within 10 calendar days of the hearing.",
    });
  route("NT", "nt-ia", "Income Assistance", "nt-income-assistance nt-income-assistance-disability", "nt-ia-regs nt-ia-form nt-ia-handbook",
    step("Appeal to the Social Assistance Appeal Committee.", "7 days after you receive the decision.", "Send Form O to Appeals_Office@gov.nt.ca or fax 1-867-874-2361.", "nt-ia-regs"),
    step("Appeal to the Social Assistance Appeal Board.", "7 days after you receive the committee's decision.", "Send Form O again. Say you are appealing to the Board.", "nt-ia-regs"), {
      kind: "attach", help: ["A Client Navigator can help you appeal.", "You can bring someone to speak for you."],
      timing: "The committee hears your appeal within 30 days of when you file. The Board takes up to 45 days. These times can be extended. The rules say a written decision comes within 10 days of the hearing. The handbook says 10 business days.",
    });
  route("NT", "nt-ehb", "Extended Health Benefits", "nt-extended-health-benefits", "nt-ehb-appeal nt-travel-form",
    step("Send the Extended Health Benefits Appeal Request Form with your papers.", "60 days from when you received the decision.", "Email ehbappeals@gov.nt.ca or fax 867-777-3197.", "nt-ehb-appeal"), null, {
      kind: "attach", cannot: ["This decision is final. There is no second appeal in this program."], help: ["Someone you authorize can send it for you.", "Add letters from your health care provider if you can.", "If the Medical Travel Office refused your trip, use the medical travel form instead. If you are not sure, check your letter or call 800-661-0830."],
      timing: "For a medical travel appeal: 10 business days if the trip is coming up, or 30 business days if it already happened. This counts from when they have enough information. The form gives 30 business days for other appeals.",
    });
  route("NT", "nt-travel", "Medical travel", "nt-medical-travel", "nt-travel-page nt-travel-form",
    step("Send the medical travel Appeal Request Form.", "60 days from the Medical Travel Office's decision.", "Attach the decision. Email medtravappeal@gov.nt.ca or fax 867-873-0266.", "nt-travel-page"), null, {
      kind: "attach", help: ["This form is for a decision by the Medical Travel Office. Extended Health Benefits has its own form for its other decisions."], timing: "10 business days if the trip is coming up, or 30 business days if it already happened. This counts from when they have all the papers they need.",
    });
  route("NT", "nt-housing", "Housing NWT programs", "nt-public-housing nt-mobility-modifications nt-seniors-home-repair nt-seniors-aging-in-place", "nt-housing-appeal nt-housing-form",
    step("Appeal in writing to the office that decided.", unknown, "For public housing, write to your Local Housing Organization, or the District Office if your community has none. For home repair programs, write to the District Office.", "nt-housing-appeal"),
    step("Appeal to the next level.", "20 business days from when you get the decision, if this goes to the Housing Appeal Committee. No limit is published for the District Office, so ask right away.", "If a Local Housing Organization decided, write to the District Office. If the District Office decided, send the Appeal Form and the decision to NWTHCAppealCommittee@gov.nt.ca.", "nt-housing-appeal"), {
      cannot: ["Applications that were incomplete or refused because the budget ran out.", "Issues under the Residential Tenancies Act. The official page has the full list."],
      help: ["If you started with a Local Housing Organization, there is a third level: the Housing Appeal Committee. You have 20 business days from when you get the decision. Send the Appeal Form and the decision to NWTHCAppealCommittee@gov.nt.ca."],
    });
  route("NT", "nt-sfa", "Student Financial Assistance", "nt-student-disability-grants", "nt-sfa-appeal nt-sfa-form",
    step("Ask for an internal review in writing.", "30 days from when you were told of the decision.", "Fill out Form C and check the internal review box. Send it to nwtsfa@gov.nt.ca. Questions: 1-800-661-0793.", "nt-sfa-appeal"),
    step("Appeal to the Student Financial Assistance Appeal Board.", "30 days from when you were told of the review decision.", "Fill out Form C again and check the Appeal Board box. Address it to the chairperson of the Appeal Board. You can take part, or have someone speak for you.", "nt-sfa-appeal"), {
      kind: "attach", cannot: ["Decisions about paying back loans or loan remission."],
      help: ["The first 30 days can start before you read the decision: the same day for a call or voicemail, 2 days after an email, 10 days after a letter is mailed."],
    });
  route("NT", "nt-heat", "Senior Home Heating Subsidy", "nt-senior-home-heating", "nt-heat-policy",
    step("Appeal in writing after you get a refusal letter.", "30 days from the date of the letter.", "Send it to the Registrar of Appeals or take it to your local ECE Service Centre. Include the decision, such as a copy of the refusal letter. Give your name, address and phone number, and say why you disagree.", "nt-heat-policy"));
  route("NU", "nu-ia", "Income Assistance", "nu-income-assistance", "nu-ia-appeal nu-ia-regs",
    step("Appeal to the Income Assistance Appeal Committee.", "7 days from the date of the assessment. The regulations count from when you receive the decision. Use the earlier date to be safe.", "Get the Appeal Form from your Income Assistance Worker, fill it out and give it back to them.", "nu-ia-appeal"),
    step("Appeal to the Income Assistance Appeal Board.", "7 days after you receive the committee's decision.", "Give the second appeal form to your Income Assistance Worker. This decision is final.", "nu-ia-regs"), {
      kind: "attach", help: ["You can take part in the hearing. Your worker must tell you how."], timing: "Each appeal is heard within 30 days.",
    });

  const byId = Object.fromEntries(routes.flatMap(r => r.ids.map(id => [id, r])));
  const regions = {
    FED: ["Federal programs"], AB: ["Alberta"], BC: ["British Columbia", "Colombie-Britannique"],
    SK: ["Saskatchewan"], MB: ["Manitoba"], ON: ["Ontario"], QC: ["Québec"],
    NB: ["New Brunswick", "Nouveau-Brunswick"], NS: ["Nova Scotia", "Nouvelle-Écosse"],
    PE: ["Prince Edward Island", "Île-du-Prince-Édouard"], NL: ["Newfoundland and Labrador", "Terre-Neuve-et-Labrador"],
    YT: ["Yukon"], NT: ["Northwest Territories", "Territoires du Nord-Ouest"], NU: ["Nunavut"],
  };
  // Shared with payments.js: one section per region, in the same order.
  const regionSections = (list, kind) => Object.entries(regions).map(([code, [en, fr = en]]) => {
    const cards = list.filter(r => r.region === code);
    const sources = [...new Map(cards.flatMap(r => r.sources).map(s => [s.url, s])).values()];
    return { id: code.toLowerCase(), kind, heading: en, lang: code === "QC" ? "fr" : "en",
      region: code === "FED" ? null : code, regionName: { en, fr }, cards, sources };
  }).filter(section => section.cards.length);
  const sections = regionSections(routes, "appeals");
  const topic = {
    id: "appeals", title: "If a program says no", kickerKey: "appeals.kicker", place: "Canada-wide", updated: "2027-01",
    lead: "How to challenge a decision. Find your program below and check the deadline first.",
    related: ["dtc", "cpp-disability", "cdb-adult"],
    advice: {
      id: "start", heading: "Start with the letter", body: ["Our guidance"], items: [
        "Read the reason, the deadline and where to send your request.",
        "If time is short, send a short dated request now. Say more papers will follow. Use the required form if there is one.",
        "AISH, ADAP and Alberta Income Support are different: give the program new evidence before you appeal.",
        "Ask the office what was missing.",
        "Check if it must arrive by the deadline or only be sent by then. Keep a copy and proof of the date.",
        "Get free help early.",
      ], links: [{ text: "Find free help in the organizations directory", url: "/?view=help" }, { text: "Ask why a decision was made", topic: "ask-why" }, { text: "If a payment is late or wrong", topic: "payments" }],
    },
    introduction: [{
      id: "request", heading: "What to put in your request", kind: "checklist", body: ["Our guidance"], items: [
        "Your name, contact details and file number", "The date of the decision", "What you disagree with and why",
        "Papers that support your request. Add new medical details if that was the reason.", "Your signature and the date",
      ],
    }, {
      id: "words", heading: "Words you may see", kind: "list", items: [
        "Reconsideration: the program looks at its decision again.", "Internal review: someone inside the program checks the decision.",
        "Objection: a formal way to dispute a tax decision.", "Appeal: asking for a decision to be changed.",
        "Tribunal: an independent body that hears disputes.",
      ],
    }], sections,
  };
  const esc = text => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const unpublished = fr => fr
    ? "Les pages consultées ne donnent pas les étapes d’appel. Demandez comment et quand contester la décision en utilisant les coordonnées sur votre lettre."
    : "No appeal steps published on the pages we read. Ask how to challenge the decision, and by when, using the contact on your letter.";
  // The shared page kit (topicIndex.js). Looked up at call time: this file loads later.
  const kit = () => (typeof module === "object" && module.exports ? require("./topicIndex.js") : globalThis.AbilityFinderTopicIndex).ui;
  // A long instruction leads with its first sentence; the rest reads as normal text.
  const lead = text => {
    const cut = text.length > 80 && /^(.{20,}?[.!?])\s+(?=[A-ZÀ-Ü“«])/.exec(text);
    return cut ? [cut[1], text.slice(cut[0].length)] : [text, ""];
  };
  // Two cards: what to do, the time limit (the fact people need first), then how to ask.
  function stepsHtml(r) {
    const fr = r.region === "QC";
    if (!r.first) return `<p class="detail-about">${unpublished(fr)}</p>`;
    const { first, next } = r;
    const colon = fr ? " :" : ":";
    const card = (s, label) => {
      const [title, rest] = lead(s.what);
      // A time limit that was not published is plain text, never highlighted.
      const none = s.deadline === unknown;
      const how = `<p class="k-how"><span class="k-how-l">${fr ? "Comment faire" : "How to ask"}</span> ${esc(s.how)}</p>`;
      return kit().step({
        label, title: esc(title), due: none ? "" : esc(s.deadline), dueLabel: `${fr ? "Délai" : "Deadline"}${colon}`,
        body: `${none ? `<p class="k-nodue">${fr ? "Délai" : "Deadline"}${colon} ${esc(unknown)}</p>` : ""}${rest ? `<p>${esc(rest)}</p>` : ""}${how}`,
      });
    };
    const rows = [card(first, next ? (fr ? "Étape 1" : "Step 1") : (fr ? "Ce qu’il faut faire" : "What to do"))];
    if (next) rows.push(card(next, fr ? "Étape 2 : si vous êtes toujours en désaccord" : "Step 2: if you still disagree"));
    return `<div class="appeal-steps">${kit().steps(rows)}</div>`;
  }
  function moreHtml(r, fr) {
    const groups = [
      [fr ? "En retard" : "If you are late", [r.late]],
      [fr ? "Paiements" : "Payments", [r.payments]],
      [fr ? "Ce qui ne peut pas être contesté" : "What you cannot appeal", r.cannot],
      [fr ? "Aide" : "Help", r.help],
      [fr ? "Temps de réponse" : "How long it takes", [r.timing]],
    ];
    return groups.map(([title, lines]) => {
      const items = lines.filter(Boolean);
      return items.length ? `<h4 class="appeal-more-h">${title}</h4><ul class="appeal-list">${items.map(n => `<li>${esc(n)}</li>`).join("")}</ul>` : "";
    }).join("");
  }
  // letterLink and tribunalLink are action rows: put them inside ui.actions().
  function letterLink(r, id, lang, translate, name = r.name) {
    if (!id || !translate) return "";
    return kit().action({ href: `/?view=letter&amp;for=${id}`, title: `${translate(`letter.${r.kind}`, lang)}<span class="sr-only">: ${esc(name)}</span>`, icon: "pen", attrs: `lang="${lang}" data-letter="${id}"`, main: true });
  }
  // Routes with tribunal papers. test/tribunal.test.js keeps this matched to tribunal.js.
  const tribunalKeys = ["cpp", "cdb", "dtc", "assistance", "aish-adap", "income-support", "fscd", "pdd", "said", "sis", "ssab", "mb-home", "odsp", "ow", "aide", "enfant", "rente", "ramq", "nb-assistance", "ns-review", "pe-board", "nl-income"];
  function tribunalLink(r, id, lang, translate, name = r.name) {
    if (!tribunalKeys.includes(r.key) || !translate) return "";
    return kit().action({ href: `/?view=tribunal&amp;for=${id}`, title: `${translate("tribunal.link", lang)}<span class="sr-only">: ${esc(name)}</span>`, icon: "scale", attrs: `lang="${lang}" data-tribunal="${id}"` });
  }
  // The same program summary appears on both guides and the appeals page.
  function deadlineHint(r) {
    if (!r?.first) return "";
    const { key, first, next } = r;
    if (key === "odsp" || key === "ow") return "Review: 30 days from receipt (mail: day 3). Tribunal: 30 days from the review result or its due date, if earlier. Email or fax to the tribunal after 5 p.m. counts the next non-holiday. Limit: 1 year after review.";
    if (r.region === "QC") return `Révision : ${first.deadline} Tribunal : ${next.deadline}`;
    if (["cpp", "oas", "cdb"].includes(key)) return `Reconsideration: ${first.deadline} ${next.deadline} Saturday deadlines do not move. Late limit: one year after receipt.`;
    if (key === "said") return first.deadline;
    if (key === "dtc") return "CRA objection: 90 days from the notice of determination. Ask for extra time within one year after that deadline. Tax Court: 90 days from when the CRA sent the confirmation or assessment, including reassessment.";
    if (key === "ns-review") return "Review: 30 business days from the letter date. Hearing request: 10 business days after getting the review letter. After that, the case closes and cannot reopen.";
    if (key === "aadl") return "More items or more frequent items: your authorizer has 20 business days from refusal. For other deadlines, ask AADL right away.";
    if (key === "on-home") return next.what;
    if (key === "certification") return first.what;
    if (key === "autism-review") return `${first.deadline} ${r.late}`;
    if (["aish-adap", "income-support", "fscd"].includes(key)) return [
      `Appeal: ${first.deadline} Court review: ${next.deadline}`,
      key === "fscd" ? "No extensions. Mediation pauses the deadline until the day after it ends." : "Give new evidence before appealing.",
      key === "aish-adap" ? "An AISH medical refusal cannot be appealed." : "",
    ].join(" ").trim();
    if (!next || next.deadline === unknown) return first.deadline;
    if (key === "nl-income") return `Step 1: ${first.deadline} Step 2: ${next.deadline} The office says it does not accept late requests. If the date passed, send yours right away and say when you got the letter.`;
    return `Step 1: ${first.deadline} Step 2: ${next.deadline}`;
  }
  // One closed card per program. The anchor id stays on the section around it.
  const cardShell = (title, body, hint = "") => `<details class="k-more k-card"><summary><h3 class="k-more-t topic-sub" tabindex="-1">${title}</h3>${hint ? `<span class="k-more-h">${esc(hint)}</span>` : ""}</summary><div class="k-more-b">${body}</div></details>`;
  function cardsHtml(section, link, lang = "en") {
    const translate = typeof module === "object" && module.exports ? require("./i18n.js").t : t;
    const fr = section.lang === "fr";
    const write = r => letterLink(r, r.ids[0], fr ? "fr" : lang, translate);
    const papers = r => tribunalLink(r, r.ids[0], fr ? "fr" : lang, translate);
    const cards = section.cards.filter(r => r.published).map(r => {
      const links = r.links.map(l => `<li>${link(l.label, l.url)}</li>`);
      const actions = [write(r), papers(r)];
      if (r.key === "aish-adap") actions.push(kit().action({ href: "/guides/aish-or-adap#topic-disagree", title: "AISH or ADAP: if you disagree", attrs: 'data-topic-open="aish-or-adap" data-topic-section="disagree"' }));
      return `<section class="appeal-card" id="topic-${r.key}">${cardShell(esc(r.name), `${stepsHtml(r)}${moreHtml(r, fr)}${kit().actions(actions.filter(Boolean))}<details class="topic-more"><summary>${translate("appeals.forms", fr ? "fr" : lang)}</summary><ul class="topic-links">${links.join("")}</ul></details>`, deadlineHint(r))}</section>`;
    });
    const missing = section.cards.filter(r => !r.published);
    if (missing.length) cards.push(`<section class="appeal-card">${cardShell(fr ? "Étapes non publiées" : "Steps not published", `${stepsHtml(missing[0])}<ul class="appeal-missing">${missing.map(r => `<li id="topic-${r.key}" tabindex="-1"><ul class="topic-links"><li>${link(r.name, r.sources[0].url)}</li></ul>${kit().actions([write(r)].filter(Boolean))}</li>`).join("")}</ul>`)}</section>`);
    return cards.join("");
  }
  // The inside of a guide's "If you're denied" row: no heading, no wrapper section.
  function guideBody(id, lang, t) {
    const r = byId[id];
    if (!r) return "";
    const all = kit().action({ href: `/guides/appeals#topic-${r.key}`, title: t(r.published ? "appeals.steps" : "appeals.general", lang), attrs: `data-open-topic="appeals" data-topic-section="${r.key}"` });
    return `<div class="appeal-body"><div lang="${r.region === "QC" ? "fr" : "en"}">${stepsHtml(r)}${r.keep?.length ? `<h3 class="appeal-more-h">${r.region === "QC" ? "Bon à savoir" : "Good to know"}</h3><ul class="appeal-list">${r.keep.map(line => `<li>${esc(line)}</li>`).join("")}</ul>` : ""}</div>${kit().actions([letterLink(r, id, lang, t), tribunalLink(r, id, lang, t), all].filter(Boolean))}</div>`;
  }
  function guideHtml(id, lang, t) {
    const body = guideBody(id, lang, t);
    return body && `<section class="guide-block appeal-guide"><h2 class="guide-h">${t("guide.appeal", lang)}</h2>${body}</section>`;
  }
  return { letterLink, tribunalLink, tribunalKeys, sbtCutoff, deadlineHint, pages, unknown, routes, byId, topic, stepsHtml, cardsHtml, guideBody, guideHtml, esc, regionSections };
});
