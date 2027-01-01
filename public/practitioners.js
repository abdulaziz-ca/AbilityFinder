/* Find someone to sign your form: the one source for the topic page.
   Facts and extracts: research/2026-12-next/PRACTITIONERS.md.
   Pure data. Links go to official registries and regulators only, never a map
   search. Where a page could not be read, the copy says so. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.AbilityFinderPractitioners = factory();
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const src = (label, url) => ({ label, url });
  const go = (text, url) => ({ text, url });
  const tel = (text, number) => ({ text, url: `tel:${number}` });
  const guide = (text, id) => ({ text, guide: id });
  const page = (text, id) => ({ text, topic: id });
  const row = (label, ...lines) => ({ label, lines });

  const CRA = src("CRA: how to apply for the DTC", "https://www.canada.ca/en/revenue-agency/services/tax/individuals/segments/tax-credits-deductions-persons-disabilities/disability-tax-credit/how-apply-dtc.html");
  const CDB_AMOUNT = src("Canada Disability Benefit: supplemental payment", "https://www.canada.ca/en/services/benefits/disability/canada-disability-benefit/amount.html#supplemental-payment");
  const CPP = src("Service Canada: apply for CPP disability", "https://www.canada.ca/en/services/benefits/publicpensions/cpp-disability-benefit/apply.html");
  const CPP_FORM = src("CPP disability medical report ISP-2519 (PDF)", "https://catalogue.servicecanada.gc.ca/apps/EForms/pdf/en/ISP-2519.pdf");
  const AB_MANUAL = src("Alberta: AISH and ADAP manual, applying", "https://manuals.alberta.ca/dia-policy-manual/aish-adap-program-policy/eligibility/applying-for-aish-and-adap/");
  const AB_PARK = src("Alberta: parking placards", "https://www.alberta.ca/get-parking-placard-people-disabilities");
  const ODSP = src("Ontario: Disability Determination Package", "https://www.ontario.ca/page/ontario-disability-support-program-disability-determination-package");
  const ODSP_GUIDE = src("Ontario: ODSP guide for health care professionals", "https://www.ontario.ca/page/ontario-disability-support-program-guide-health-care-professionals");
  const ODSP_RULES = src("Ontario: ODSP eligibility", "https://www.ontario.ca/page/ontario-disability-support-program-eligibility-income-support");
  const ON_PARK = src("Ontario: accessible parking permit", "https://www.ontario.ca/page/get-accessible-parking-permit");
  const BC_PWD = src("B.C. policy manual: disability designation application", "https://www2.gov.bc.ca/gov/content/governments/policies-for-government/bcea-policy-and-procedure-manual/pwd-designation-and-application/designation-application");
  const BC_REG = src("B.C. Regulation 265/2002: prescribed professional", "https://www.bclaws.gov.bc.ca/civix/document/id/complete/statreg/265_2002");
  const SAID = src("Saskatchewan: SAID information for medical professionals, February 2024 (PDF)", "https://publications.saskatchewan.ca/api/v1/products/89247/formats/106078/download");
  const MB_EIA = src("Manitoba: EIA manual, section 7", "https://www.gov.mb.ca/fs/eia_manual/7.html");
  const MB_SUP = src("Manitoba Supports: how to apply", "https://www.gov.mb.ca/fs/manitobasupports/the-program/how-to-apply.html");
  const NB_CERT = src("New Brunswick policy manual: Blind, Deaf or Disabled", "https://www2.gnb.ca/content/gnb/en/departments/social_development/policy_manual/applicant_and_clienttypes/content/blind_deaf_disabled.html");
  const NB_NP = src("New Brunswick: social assistance reform, 2021", "https://www2.gnb.ca/content/gnb/en/departments/social_development/promos/social_assistance_reform_2021.html");
  const NS_MANUAL = src("Nova Scotia: income assistance policy manual, September 2026 (PDF)", "https://novascotia.ca/coms/employment/documents/ESIA_Program_Policy_Manual.pdf");
  const CPSO = src("Ontario doctors’ college: what is on the registers", "https://www.cpso.on.ca/physician-register/what-s-public--and-what-s-not--on-the-registers");
  const CPSA_FEES = src("Alberta doctors’ college: charging for uninsured services", "https://cpsa.ca/physicians/standards-of-practice/charging-for-uninsured-professional-services/");
  const CPSM_FEES = src("Manitoba doctors’ college: practice management standard (PDF)", "https://cpsm.mb.ca/assets/Standards%20of%20Practice/Standard%20of%20Practice%20Practice%20Management.pdf");
  const CPSBC_REPORTS = src("B.C. doctors’ college: certificates and reports, April 2026 (PDF)", "https://www.cpsbc.ca/files/pdf/CPSBC-PS-Medical-Certificates-Third-party-Reports.pdf");
  const CPSNS_REPORTS = src("Nova Scotia doctors’ college: reports for others", "https://cpsns.ns.ca/registrants/physicians/standards-guidelines/third-party-examinations-and-reports/");

  /* One card per province. `find` rows say how to look for a provider;
     `checks` are register links. Every register link is also a source. */
  const province = (region, en, fr, heading, rows, finds, checks, sources = [], extra = {}) => ({
    id: region.toLowerCase(), region, regionName: { en, fr }, heading, kind: "facts", rows,
    links: [...finds, ...checks],
    sources: [...finds, ...checks].filter(x => x.url && x.url.startsWith("https:")).map(x => src(x.text, x.url)).concat(sources),
    ...extra,
  });

  const provinces = [
    province("AB", "Alberta", "Alberta", "Alberta: find a provider", [
      row("No doctor or nurse practitioner", "Use Alberta Find a Provider. It shows clinics, family doctors and nurse practitioners taking patients.", "You can also ask for help. Staff contact you when a provider is available in your area. There may be a delay."),
      row("For AISH and ADAP", "The program manual sends people without a provider to this same site."),
    ], [
      go("Search for a provider taking patients", "https://albertafindaprovider.ca/find-a-doc/map"),
      go("Ask for help finding a provider", "https://albertafindaprovider.ca/find-a-doc/help-me-find-a-clinic"),
    ], [
      go("Check a doctor: Alberta physician directory", "https://search.cpsa.ca/"),
      go("Check a nurse practitioner: Alberta nurses’ college", "https://www.nurses.ab.ca/find-a-nurse/"),
      go("Check a psychologist: Alberta directory", "https://cap.alinityapp.com/Client/PublicDirectory"),
      go("Check an occupational therapist: Alberta college", "https://acot.ca/serving-the-public/is-your-ot-registered/"),
      go("Check an audiologist or speech-language pathologist: Alberta college", "https://www.acslpa.ca/verify-registration/"),
      go("Find an optometrist: Alberta college", "https://aco.alinityapp.com/client/publicdirectory"),
    ], [src("Alberta Find a Provider", "https://albertafindaprovider.ca/"), AB_MANUAL]),

    province("BC", "British Columbia", "Colombie-Britannique", "British Columbia: find a provider", [
      row("No doctor or nurse practitioner", "Join the Health Connect Registry. A local team contacts you when a provider is available.", "Need help, or another language? Call 8-1-1. Deaf or hard of hearing: 7-1-1."),
    ], [
      go("Join the Health Connect Registry", "https://www.healthlinkbc.ca/find-care/health-connect-registry"),
      tel("HealthLink BC: 8-1-1", "811"),
    ], [
      go("Check a doctor: B.C. doctors’ college directory", "https://www.cpsbc.ca/directory"),
      go("Check a nurse practitioner: B.C. nurse registry", "https://registry.bccnm.ca/"),
      go("Check a psychologist, occupational therapist, physical therapist, audiologist, speech-language pathologist or optometrist: B.C. registry", "https://chcpbc.alinityapp.com/client/publicdirectory"),
    ]),

    province("SK", "Saskatchewan", "Saskatchewan", "Saskatchewan: find a provider", [
      row("No doctor or nurse practitioner", "We did not find a provincial sign-up list on the official pages we read.", "HealthLine 811 is a 24-hour line for health advice and support. We found nothing that says it signs forms."),
      row("Check a doctor", "We could not read the Saskatchewan doctors’ college site, so there is no link here."),
    ], [tel("HealthLine: 811", "811")], [
      go("Check a nurse practitioner: Saskatchewan nurses’ college", "https://crns.alinityapp.com/Client/PublicDirectory"),
      go("Find a registered psychologist: Saskatchewan college", "https://skcp.ca/find-a-registered-psychologist/"),
    ], [
      src("Saskatchewan: health care services", "https://www.saskatchewan.ca/residents/health/accessing-health-care-services"),
      src("Saskatchewan: HealthLine 811", "https://www.saskatchewan.ca/residents/health/accessing-health-care-services/healthline"),
    ]),

    province("MB", "Manitoba", "Manitoba", "Manitoba: find a provider", [
      row("No doctor or nurse practitioner", "Register with Family Doctor Finder. It helps you find a home clinic.", "Need help with the online form? Call 204-786-7111 or 1-866-690-8260, Monday to Friday, 8:30 a.m. to 4:30 p.m.", "TTY in Winnipeg: 774-8618. Manitoba Relay: 1-800-855-0511."),
    ], [
      go("Register with Family Doctor Finder", "https://www.gov.mb.ca/health/familydoctorfinder/"),
      tel("Family Doctor Finder: 1-866-690-8260", "18666908260"),
    ], [
      go("Check a doctor: Manitoba doctors’ college directory", "https://cpsm.mb.ca/physicians-directory"),
      go("Check a nurse practitioner: Manitoba Nurse Check", "https://www.crnm.mb.ca/public/nurse-check/"),
      go("Check a psychologist: Manitoba directory", "https://secure.cpmb.ca/DirectoryofPsychologists.php"),
      go("Check an occupational therapist: Manitoba directory", "https://cotm.ca/you-and-your-ot/directory"),
      go("Audiologists in private practice: Manitoba college (not a full list)", "https://caslpm.ca/private-practice-registrants/"),
    ]),

    province("ON", "Ontario", "Ontario", "Ontario: find a provider", [
      row("No doctor or nurse practitioner", "Register with Health Care Connect. A Care Connector looks for a provider taking patients near you.", "Register online, or call 811 (TTY: 711). You need an Ontario health card number.", "Used it before? You must register again by phone."),
    ], [
      go("Register with Health Care Connect", "https://www.ontario.ca/page/health-care-connect-find-family-doctor-or-nurse-practitioner"),
      tel("Health811: 811", "811"),
    ], [
      go("Check a doctor: Ontario doctors’ college register", "https://register.cpso.on.ca/"),
      go("Check a nurse practitioner: Ontario nurses’ college", "https://www.cno.org/protect-the-public/confirm-a-nurses-status/confirm-a-nurses-status"),
      go("Check a psychologist or psychological associate: Ontario register", "https://members.cpbao.ca/public_register/new"),
      go("Check an occupational therapist: Ontario register", "https://www.coto.org/public/finding-an-occupational-therapist/"),
      go("Check an audiologist or speech-language pathologist: Ontario register", "https://www.caslpo.com/public-patients/public-register"),
      go("Find an optometrist: Ontario optometrists’ college", "https://collegeoptom.on.ca/"),
    ]),

    province("QC", "Quebec", "Québec", "Québec : trouver un professionnel", [
      row("Sans médecin de famille", "Inscrivez-vous au Guichet d’accès à un médecin de famille (GAMF). Il sert aussi à trouver une infirmière praticienne spécialisée (IPS).", "Il faut une carte d’assurance maladie valide.", "Par téléphone : appelez le guichet de votre territoire (GACO)."),
      row("En attendant", "Le Guichet d’accès à la première ligne (GAP) vous dirige vers un service de santé. Composez le 811, option 3."),
      row("Nunavik et Terres-Cries-de-la-Baie-James", "Communiquez avec votre centre de santé.", "Nunavik : 819 964-2905, poste 344.", "Terres-Cries-de-la-Baie-James : 819 855-2744."),
      row("Solidarité sociale : qui peut remplir le rapport SR-2100", "Médecin, infirmière praticienne spécialisée, psychologue, travailleur social ou thérapeute conjugal et familial.", "Un médecin résident ne peut pas le signer. Un médecin d’une autre province peut le signer s’il est inscrit à l’ordre de sa province et détient un numéro de permis d’exercice.", "Vous choisissez le professionnel."),
      row("Vous avez déjà un rapport médical", "Une copie d’un rapport fourni à un autre organisme au cours des 6 derniers mois est valable pour l’étude de la demande.", "Le Ministère peut quand même demander le rapport SR-2100 s’il manque des renseignements."),
      row("Frais", "Nous n’avons trouvé aucune règle publiée sur les frais pour remplir le rapport SR-2100. Demandez le prix avant le rendez-vous."),
      row("Vérifier une IPS", "Nous n’avons pas pu lire le site de l’ordre des infirmières."),
    ], [
      go("S’inscrire au GAMF", "https://www.quebec.ca/sante/trouver-une-ressource/guichet-acces-medecin-famille"),
      go("Trouver le téléphone de votre GACO", "https://sante.gouv.qc.ca/votre-gaco/"),
      go("Guichet d’accès à la première ligne (GAP)", "https://www.quebec.ca/sante/trouver-une-ressource/guichet-acces-premiere-ligne"),
    ], [
      go("Vérifier un médecin : bottin du Collège des médecins", "https://www.cmq.org/fr/bottin"),
      go("Trouver un psychologue : Ordre des psychologues", "https://www.ordrepsy.qc.ca/fr/trouver-aide"),
      go("Trouver un ergothérapeute : Ordre des ergothérapeutes", "https://www.oeq.org/m-informer/trouver-un-ergotherapeute.html"),
      go("Trouver un audiologiste : Ordre des orthophonistes et audiologistes", "https://www.ooaq.qc.ca/consulter/trouver-audiologiste/"),
      go("Trouver un optométriste : Ordre des optométristes", "https://www.ooq.org/fr/trouver-un-optom%C3%A9triste"),
      guide("Guide : solidarité sociale", "qc-solidarite-sociale"),
    ], [
      src("Rapport d’évaluation médicale ou psychosociale SR-2100 (PDF)", "https://cdn-contenu.quebec.ca/cdn-contenu/adm/min/emploi-solidarite-sociale/aide-sociale-solidarite-sociale/FO-SR-2100-rapport-medical.pdf"),
      src("Manuel du Ministère : rapport d’évaluation médicale", "https://www.mani.mess.gouv.qc.ca/?sujet=42485"),
    ], { lang: "fr", note: "This section is in French, like our Quebec guides." }),

    province("NB", "New Brunswick", "Nouveau-Brunswick", "New Brunswick: find a provider", [
      row("No doctor or nurse practitioner", "You no longer sign up with NB Health Link to be matched. This changed on November 24.", "The province now uses Medicare and provider records to find people without a provider.", "Keep your Medicare information up to date: 1-888-762-8600, or a Service New Brunswick office.", "Already on the NB Health Link list? You keep your place. You do not need to do anything."),
      row("While you wait", "Tele-Care 811 is open 24/7. A nurse can help you find services near you."),
    ], [
      go("Ways to get care in New Brunswick", "https://www.gnb.ca/en/campaign/accessing-health-care-nb.html"),
      tel("Tele-Care: 811", "811"),
    ], [
      go("Check a doctor: New Brunswick doctors’ college directory", "https://cpsnb.alinityapp.com/Client/PublicDirectory"),
      go("Check a nurse practitioner: New Brunswick nurses’ college", "https://www.nanb.nb.ca/"),
      go("Check a psychologist: New Brunswick directory", "https://cpnb.ca/en/psychologists-directory/"),
      go("Check an occupational therapist: New Brunswick list", "https://nbaot.org/how-to-access-ot-services/member-list/"),
    ], [src("NB Health Link: what changed", "https://nbhealthlink.ca/pages/latest-news/")]),

    province("NS", "Nova Scotia", "Nouvelle-Écosse", "Nova Scotia: find a provider", [
      row("No doctor or nurse practitioner", "Join the Need a Family Practice Registry online, or call 811, Monday to Friday, 10 a.m. to 6 p.m.", "No Nova Scotia health card yet? Start by calling 811. You must give a health card number within 4 months of registering."),
    ], [
      go("Join the Need a Family Practice Registry", "https://www.nshealth.ca/clinics-programs-and-services/need-family-practice-registry"),
      tel("Registry by phone: 811", "811"),
    ], [
      go("Check a doctor: Nova Scotia doctors’ college", "https://cpsns.ns.ca/registrant-search/"),
      go("Check a nurse practitioner: Nova Scotia nurse search", "https://nsnmr.alinityapp.com/Client/PublicDirectory"),
      go("Check a psychologist: Nova Scotia directory", "https://ns-rp.ca/public/directory-of-psychologists/"),
      go("Check an occupational therapist: Nova Scotia regulator", "https://nsotr.ca/is-your-ot-licensed/"),
      go("Check an audiologist: Nova Scotia register", "https://nsraslp.ca/client/roster/clientRosterView.html?clientRosterId=288"),
      go("Check an optometrist: Nova Scotia list", "https://nsco.ca/site/findanoptometrist"),
    ]),

    province("PE", "Prince Edward Island", "Île-du-Prince-Édouard", "Prince Edward Island: find a provider", [
      row("No doctor or nurse practitioner", "We could not read the province’s page on this. Check princeedwardisland.ca."),
    ], [], [
      go("Check a doctor: P.E.I. physician search", "https://cpspei.alinityapp.com/client/publicdirectory"),
      go("Check a nurse practitioner: P.E.I. nurses’ college", "https://peicnm.ca/home/search-directory/"),
    ]),

    province("NL", "Newfoundland and Labrador", "Terre-Neuve-et-Labrador", "Newfoundland and Labrador: find a provider", [
      row("No doctor or nurse practitioner", "Register with Patient Connect NL, online or at 1-833-913-4679. Video Relay Service calls are welcome.", "You can also register if you will lose your provider in the next 3 months.", "No MCP card, or an expired one? You can still register."),
    ], [
      go("Register with Patient Connect NL", "https://patientconnect.nlchi.nl.ca/"),
      tel("Patient Connect NL: 1-833-913-4679", "18339134679"),
    ], [
      go("Check a doctor: Newfoundland and Labrador doctors’ college", "https://cpsnl.alinityapp.com/Client/PublicDirectory"),
      go("Check a nurse practitioner: Newfoundland and Labrador nurse search", "https://nlcn.ca/search-for-a-nurse/"),
      go("Check a psychologist: Newfoundland and Labrador board", "https://nlpsychboard.ca/"),
      go("Check an occupational therapist: Newfoundland and Labrador board", "https://www.nlotb.ca/you-and-your-ot/is-your-ot-licensed"),
      go("Check an audiologist or speech-language pathologist: Newfoundland and Labrador list", "https://nlchp.alinityapp.com/Client/PublicDirectory"),
    ], [src("Patient Connect NL: questions (PDF)", "https://www.gov.nl.ca/hcs/files/Frequently-Asked-Questions.pdf")]),
  ];
  const territories = {
    id: "territories", heading: "Yukon, Northwest Territories and Nunavut", kind: "facts",
    rows: [
      row("No doctor or nurse practitioner", "We have not found a sign-up list to point you to.", "Ask your local health centre for a visit, in person or by video, with a doctor or nurse practitioner."),
      row("Disability Tax Credit", "A registered nurse is not on the CRA’s list of people who can fill in the form. A nurse practitioner is."),
    ],
    sources: [CRA],
  };

  const topic = {
    id: "find-practitioner",
    title: "Find someone to sign your form",
    place: "Canada-wide",
    lead: "Who can fill in a medical form, how to look for a provider, and what to ask about cost.",
    updated: "2026-12",
    kickerKey: "topic.kickerGuide",
    related: ["dtc", "cpp-disability"],
    sections: [
      {
        id: "short", heading: "The short answer", kind: "facts", lead: true,
        rows: [
          row("You have a doctor or nurse practitioner", "Ask them first. They can fill in most of the forms on this page.", "Ask about the fee before the visit."),
          row("You do not have one", "Open your province below and join its list, if it has one. You may wait. No list we read promises a date.", "While you wait, check if another professional can fill in your form."),
          row("Applying for CPP disability", "Do not wait for the medical report before you send your application. The date it arrives could affect when payments start."),
        ],
        sources: [CRA, CPP_FORM, src("Ontario: Health Care Connect", "https://www.ontario.ca/page/health-care-connect-find-family-doctor-or-nurse-practitioner"), src("Nova Scotia Health: family practice registry", "https://www.nshealth.ca/clinics-programs-and-services/need-family-practice-registry")],
      },
      {
        id: "who", heading: "Who can fill in which form", kind: "table", rowHead: "Form",
        body: ["The program decides who it accepts. Check your form too, because lists change.", "Quebec’s form is in the Quebec section, in French."],
        columns: ["Who can fill it in"],
        rows: [
          { label: "Disability Tax Credit (T2201)", cells: ["Doctor or nurse practitioner: any impairment. Optometrist: vision. Audiologist: hearing. Occupational therapist: walking, feeding, dressing. Physiotherapist: walking. Psychologist: mental functions. Speech-language pathologist: speaking."] },
          { label: "CPP disability medical report (ISP-2519)", cells: ["Doctor or nurse practitioner. The form also lists a registered nurse in a geographically isolated community."] },
          { label: "Alberta: AISH and ADAP medical report", cells: ["Doctor or nurse practitioner."] },
          { label: "Alberta: parking placard", cells: ["Providers such as a doctor, surgeon, nurse practitioner, occupational therapist, physiotherapist, podiatrist or chiropractor."] },
          { label: "B.C.: disability designation, medical report", cells: ["Doctor or nurse practitioner."] },
          { label: "B.C.: disability designation, assessor report", cells: ["Doctor, nurse practitioner, or someone registered in nursing, psychiatric nursing, occupational therapy, physical therapy, psychology, chiropractic or social work."] },
          { label: "Saskatchewan: SAID medical report (1092)", cells: ["“Medical professionals”. The page does not list which ones. Ask the Ministry."] },
          { label: "Manitoba: Employment and Income Assistance, disability report", cells: ["Doctor or nurse practitioner. If neither can fill it in, the regional Medical Officer of Health may do it. For a mental health disability, a psychologist may fill it in or provide an existing report instead."] },
          { label: "Manitoba Supports: medical form", cells: ["Doctor or nurse practitioner."] },
          { label: "Ontario: ODSP, both parts", cells: ["Doctor, optometrist, psychologist, psychological associate, nurse practitioner or registered nurse."] },
          { label: "Ontario: ODSP, daily living part only", cells: ["Anyone in the row above, or a chiropractor, physiotherapist, occupational therapist, social worker, audiologist or speech-language pathologist."] },
          { label: "Ontario: accessible parking permit", cells: ["Registered doctor, nurse practitioner in the extended class, physiotherapist, occupational therapist, chiropractor or member of the College of Chiropodists."] },
          { label: "New Brunswick: disability certification", cells: ["The “appropriate practitioner”. Nurse practitioners can sign the disability forms."] },
          { label: "Nova Scotia: income assistance medical assessment", cells: ["Doctor, nurse practitioner or other medical professional."] },
        ],
        links: [guide("Disability Tax Credit guide", "dtc"), page("What papers programs ask for", "documents")],
        sources: [CRA, CPP_FORM, AB_MANUAL, AB_PARK, BC_PWD, BC_REG, SAID, MB_EIA, MB_SUP, ODSP, ON_PARK, NB_CERT, NB_NP, NS_MANUAL],
      },
      ...provinces,
      territories,
      {
        id: "registers", heading: "What a register tells you", kind: "list",
        items: [
          "A register shows if a person is licensed. Some also show where they work.",
          "It is not a list of people who will fill in your form.",
          "Ontario’s doctor register does not say who is taking new patients. Call the office to ask.",
          "New Brunswick’s doctor directory lists only doctors with an active licence.",
          "Some lists are voluntary, so a person may be licensed and not appear.",
        ],
        sources: [
          CPSO,
          src("Ontario doctors’ college: finding a new doctor", "https://www.cpso.on.ca/public/resources-and-information/public-resources-for-finding-a-new-doctor"),
          src("B.C. doctors’ college: directory", "https://www.cpsbc.ca/directory"),
          src("New Brunswick doctors’ college: directory", "https://cpsnb.alinityapp.com/Client/PublicDirectory"),
          src("Manitoba audiologists’ college: private practice list", "https://caslpm.ca/private-practice-registrants/"),
        ],
      },
      {
        id: "cost", heading: "Who pays the fee", kind: "facts",
        rows: [
          row("Disability Tax Credit", "You pay any fee. You may be able to claim it as a medical expense.", "Some people who get the Canada Disability Benefit, or were paid it before September 2026, receive a one-time $150 automatically. It is for the tax credit certificate that made them eligible for the monthly payments. It is not paid up front, or just for having the credit."),
          row("CPP disability", "Service Canada pays the professional up to $175 (December 2026). You pay anything above that."),
          row("Alberta: AISH and ADAP", "You pay. Alberta Supports may pay if you get Income Support or are in financial hardship.", "Moved from AISH to ADAP and want to apply for AISH? The province covers one report. Get approval from a worker first.", "It does not pay for people enrolled in the Alberta Adult or Child Health Benefit."),
          row("B.C.: disability designation", "The province pays the professional for both reports."),
          row("Saskatchewan: SAID", "Payment goes through the Ministry of Health’s Medical Services Branch."),
          row("Manitoba: Employment and Income Assistance", "The program pays up to $45 for the disability report (manual read in December 2026). It does not pay for extra assessments, existing reports or therapy."),
          row("Ontario: ODSP", "The professional bills the province: $103.55 for both parts (December 2026). For one part only, it pays $82.85 for the Health Status Report or $20.70 for the Activities of Daily Living form."),
          row("New Brunswick: disability certification", "The program may pay up to $50 (manual read in December 2026)."),
          row("Other forms", "Ask who pays. Alberta and Manitoba doctors must tell you about a fee before an uninsured service.", "In Alberta, the fee must reasonably reflect professional and administrative costs and your ability to pay."),
        ],
        sources: [CRA, CDB_AMOUNT, CPP, CPP_FORM, AB_MANUAL, BC_PWD, SAID, MB_EIA, ODSP, NB_CERT, CPSA_FEES, CPSM_FEES],
      },
      {
        id: "call", heading: "What to say when you call", kind: "list",
        body: ["These are our suggestions, not official wording."],
        items: [
          "“I need a medical form filled in for a disability program. The form is called ____.”",
          "“Do you fill in this form? Do I need to be your patient?”",
          "“Is there a fee? How much is it, and when do I pay?”",
          "“How long is the wait, and how long does the form take after the visit?”",
          "“I need ____ for the visit.” For example: a longer visit, step-free access, an interpreter, or a support person.",
          "“Can I book or get answers by email or text?”",
        ],
        after: "You can keep health details for the visit. The form name is enough for the first call.",
        sources: [CPSA_FEES, CRA],
      },
      {
        id: "no-one", heading: "If no one will sign", kind: "facts",
        rows: [
          row("Ask why", "It may be the fee, the time, or that they do not know you well yet. Ask what would help.", "Check the table above for another professional who can fill in your form."),
          row("Your own doctor", "Nova Scotia: doctors must provide reports about their own patients, with the patient’s consent.", "B.C.: doctors must provide reports in a reasonable time, usually within 30 business days of the request. Sometimes they must act sooner. They cannot make advance payment a condition of providing the report."),
          row("Ask the program for help", "Manitoba Employment and Income Assistance: staff may arrange the form if you cannot."),
          row("You may not need the form", "CPP disability: if you get disability benefits from an insurer or a provincial or territorial agency, ask them to mail your latest medical report.", "B.C. disability designation: there is a shorter form for some people, such as those approved for CPP disability, Community Living BC or the At Home Program.", "ODSP: some people skip the disability forms, such as those who get CPP or QPP disability.", "Alberta AISH and ADAP: no medical report if medical papers confirm a terminal illness or palliative care.", "Manitoba Employment and Income Assistance and Nova Scotia income assistance also accept some other proof. Ask your worker."),
          row("Running out of time", "ODSP: you have 90 days to return the package. If you do not, your application is treated as withdrawn.", "Need more time? Ask in writing. The ministry must approve it."),
        ],
        own: "Our advice: tell the program what you tried, and ask what else it accepts. Write down the date and the answer.",
        links: [page("If a program says no: appeals", "appeals"), page("Applying for someone else", "helping")],
        sources: [CPSNS_REPORTS, CPSBC_REPORTS, MB_EIA, src("Manitoba: EIA for persons with disabilities, 2016–2017 (PDF)", "https://www.gov.mb.ca/fs/eia/pubs/eia_disability.pdf"), CPP, BC_PWD, ODSP_GUIDE, ODSP_RULES, AB_MANUAL, NS_MANUAL],
      },
    ],
  };

  return { topic, provinces };
});
