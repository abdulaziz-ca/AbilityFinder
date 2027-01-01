/* "Ask why a decision was made": topic page and a small letter tool.
   Sources: research/2026-12-next/REASONS.md. No storage and no network here.
   Appeal time limits are read from appeals.js when the page runs, never copied. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory(() => require("./appeals.js"));
  else root.AbilityFinderReasons = factory(() => root.AbilityFinderAppeals);
})(typeof globalThis !== "undefined" ? globalThis : this, function (loadAppeals) {
  "use strict";

  const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const at = lang => lang === "fr" ? 1 : 0;
  const pick = (value, lang) => Array.isArray(value) ? value[at(lang)] : value;

  const SRC = {
    tbsTypes: { label: "Treasury Board: types of requests", url: "https://www.canada.ca/en/treasury-board-secretariat/services/access-information-privacy/access-information/request-information/types-atip-requests.html" },
    tbsMake: { label: "Treasury Board: make a request", url: "https://www.canada.ca/en/treasury-board-secretariat/services/access-information-privacy/access-information/request-information/make-request.html" },
    opcAct: { label: "Privacy Commissioner of Canada: the Privacy Act", url: "https://www.priv.gc.ca/en/privacy-topics/privacy-laws-in-canada/the-privacy-act/pa_brief/" },
    opcReport: { label: "Privacy Commissioner of Canada: report a concern", url: "https://www.priv.gc.ca/en/report-a-concern/" },
    craStep2: { label: "CRA: make a personal information request", url: "https://www.canada.ca/en/revenue-agency/corporate/about-canada-revenue-agency-cra/access-information-privacy-canada-revenue-agency/step-2-make-access-information-personal-information-request.html" },
    dtcDecision: { label: "CRA: decision on your DTC application", url: "https://www.canada.ca/en/revenue-agency/services/tax/individuals/segments/tax-credits-deductions-persons-disabilities/disability-tax-credit/cra-decision-dtc.html" },
    esdc: { label: "ESDC and Service Canada: submit a request", url: "https://www.canada.ca/en/employment-social-development/corporate/transparency/access-information/submit.html" },
    cdbContact: { label: "Canada Disability Benefit: contact", url: "https://www.canada.ca/en/services/benefits/disability/canada-disability-benefit/contact.html" },
    toolkit: { label: "Service Canada: CPP disability toolkit", url: "https://www.canada.ca/en/employment-social-development/programs/pension-plan-disability-benefits/reports/toolkit.html" },
    abRequest: { label: "Alberta: access to information requests", url: "https://www.alberta.ca/access-to-information-requests" },
    abCoord: { label: "Alberta: find an access to information coordinator", url: "https://www.alberta.ca/lookup/find-an-ati-coordinator.aspx" },
    abContact: { label: "Alberta: contact AISH and ADAP", url: "https://www.alberta.ca/contact-aish-and-adap" },
    abNotice: { label: "Alberta: AISH and ADAP manual, notice of decision", url: "https://manuals.alberta.ca/dia-policy-manual/aish-adap-program-policy/appeals/notice-of-decision/" },
    abReview: { label: "Alberta privacy commissioner: ask for a review", url: "https://oipc.ab.ca/information-access-review/" },
    bcManual: { label: "B.C. policy manual: reconsideration", url: "https://www2.gov.bc.ca/gov/content/governments/policies-for-government/bcea-policy-and-procedure-manual/decisions-reconsideration-and-appeal/reconsideration" },
    bcPersonal: { label: "B.C.: request your personal records", url: "https://www2.gov.bc.ca/gov/content/governments/about-the-bc-government/open-government/open-information/freedom-of-information/personal-information-request" },
    bcFaq: { label: "B.C.: freedom of information questions", url: "https://www2.gov.bc.ca/gov/content/governments/about-the-bc-government/open-government/open-information/freedom-of-information/foi-faq" },
    bcReview: { label: "B.C. privacy commissioner: request a review", url: "https://www.oipc.bc.ca/for-the-public/how-do-i-request-a-review/" },
    bcLaw: { label: "B.C. access and privacy law: reviews and complaints", url: "https://www.bclaws.gov.bc.ca/civix/document/id/complete/statreg/96165_05" },
    skRequest: { label: "Saskatchewan: access to information requests", url: "https://www.saskatchewan.ca/residents/justice-crime-and-the-law/your-rights-and-the-law/make-a-freedom-of-information-request" },
    skForm: { label: "Saskatchewan: request form (PDF)", url: "https://publications.saskatchewan.ca/api/v1/products/8837/formats/13226/download" },
    skContacts: { label: "Saskatchewan: access contacts (PDF)", url: "https://publications.saskatchewan.ca/api/v1/products/73501/formats/106351/download" },
    skReview: { label: "Saskatchewan privacy commissioner: guide to requesting a review (PDF)", url: "https://oipc.sk.ca/assets/guide-to-requesting-a-review-from-the-ipc-foip.pdf" },
    mbManual: { label: "Manitoba EIA manual: access to files", url: "https://www.gov.mb.ca/fs/eia_manual/sec6/6_14.html" },
    mbLaw: { label: "Manitoba: access and privacy law (FIPPA)", url: "https://web2.gov.mb.ca/laws/statutes/ccsm/f175.php?lang=en" },
    mbAssist: { label: "The Manitoba Assistance Act", url: "https://web2.gov.mb.ca/laws/statutes/ccsm/a150.php?lang=en" },
    mbForm: { label: "Manitoba: application for access (PDF)", url: "https://www.gov.mb.ca/asset_library/en/fippa/fippa_appform.pdf" },
    onMccss: { label: "Ontario: records requests for ODSP and ACSD", url: "https://www.ontario.ca/page/freedom-information-foi-requests-ministry-children-community-and-social-services" },
    onFoi: { label: "Ontario: freedom of information requests", url: "https://www.ontario.ca/page/freedom-information-request" },
    onDirective: { label: "ODSP directive 13.2: appeals", url: "https://www.ontario.ca/document/ontario-disability-support-program-policy-directives-income-support/132-appeals" },
    qcAccess: { label: "Québec : accès à l’information", url: "https://www.quebec.ca/acces-information" },
    qcCai: { label: "Commission d’accès à l’information : vos droits", url: "https://www.cai.gouv.qc.ca/protection-renseignements-personnels/citoyens-protection-renseignements-personnels/acces-et-protection-renseignements-personnels" },
    qcReview: { label: "Commission d’accès à l’information : recours au tribunal administratif", url: "https://www.cai.gouv.qc.ca/acces-documents-organismes-publics/citoyens-acces-documents-publics/comment-avoir-recours-tribunal-administratif" },
    qcMinistry: { label: "Ministère de l’Emploi et de la Solidarité sociale : accès à l’information", url: "https://www.quebec.ca/gouvernement/ministeres-organismes/emploi-solidarite-sociale/cadre-legal-transparence/acces-information" },
    qcRetraite: { label: "Retraite Québec : accès à l’information", url: "https://www.retraitequebec.gouv.qc.ca/fr/acces-information" },
    nbHow: { label: "New Brunswick: how to request information", url: "https://www.gnb.ca/en/gov/information-access-privacy/how-to-request-information.html" },
    nbManual: { label: "New Brunswick social assistance manual: release of information", url: "https://www2.gnb.ca/content/gnb/en/departments/social_development/policy_manual/intake_and_continuingeligibility0/content/information_release.html" },
    nbLaw: { label: "New Brunswick: access and privacy law", url: "https://laws.gnb.ca/en/document/cs/r-10.6" },
    nsManual: { label: "Nova Scotia: income assistance policy manual (PDF)", url: "https://novascotia.ca/coms/employment/documents/ESIA_Program_Policy_Manual.pdf" },
    nsApply: { label: "Nova Scotia: apply for access to information", url: "https://www.novascotia.ca/apply-access-information-under-freedom-information-and-protection-privacy-foipop-act-form-1" },
    nsFaq: { label: "Nova Scotia privacy commissioner: questions", url: "https://oipc.novascotia.ca/faq" },
    nsLaw: { label: "Nova Scotia: access and privacy law (PDF)", url: "https://nslegislature.ca/sites/default/files/legc/statutes/freedom%20of%20information%20and%20protection%20of%20privacy.pdf" },
    peRequest: { label: "P.E.I. privacy commissioner: request access", url: "https://www.assembly.pe.ca/offices/information-and-privacy-commissioner/request-access-to-information" },
    peForm: { label: "P.E.I.: request form (PDF)", url: "https://www.assembly.pe.ca/sites/www.assembly.pe.ca/files/Request-to-Access-Information.pdf" },
    nlManual: { label: "N.L. Income Support manual: client information (PDF)", url: "https://www.gov.nl.ca/sswb/policymanual/files/policymanual-pdf-is-admin-manage-info-confidentiality.pdf" },
    nlForm: { label: "N.L.: access request form", url: "https://www.gov.nl.ca/atipp/accessrequestform/" },
    nlContacts: { label: "N.L.: department access contacts (PDF)", url: "https://www.gov.nl.ca/atipp/files/20261221-ATIPP-Coordinators-GOVT-DEPARTMENTS.pdf" },
    nlLaw: { label: "N.L.: access and privacy law", url: "https://www.assembly.nl.ca/legislation/sr/statutes/a01-2.htm" },
    nlComplain: { label: "N.L.: complaints", url: "https://www.gov.nl.ca/atipp/complaints/" },
  };

  // [English, French] pairs. A plain string is the same in both.
  const CRA = ["Director General, ATIP Directorate", "Canada Revenue Agency", "555 MacKenzie Avenue, 5th Floor", "Ottawa ON K1A 0L5"];
  const CRA_FR = ["Directeur général, Direction de l’AIPRP", "Agence du revenu du Canada", "555, avenue MacKenzie, 5e étage", "Ottawa ON K1A 0L5"];
  const ESDC = ["Access to Information and Privacy Coordinator", "Phase IV, Floor 12, Mail Stop 1203", "140 Promenade du Portage", "Gatineau QC K1A 0J9"];
  const ESDC_FR = ["Coordonnateur de l’accès à l’information et de la protection des renseignements personnels", "Portage IV, étage 12, arrêt postal 1203", "140, promenade du Portage", "Gatineau QC K1A 0J9"];
  const PRIVACY = ["Privacy Act", "Loi sur la protection des renseignements personnels"];
  const ONTARIO = ["Freedom of Information and Protection of Privacy Act", "Loi sur l’accès à l’information et la protection de la vie privée"];
  const QUEBEC = "article 83 de la Loi sur l’accès aux documents des organismes publics et sur la protection des renseignements personnels";
  const FREE30 = ["No fee. The usual time is 30 days, and it can be longer.", "Aucuns frais. Le délai habituel est de 30 jours et peut être prolongé."];
  const esdcNotes = [
    ["You can also use the Personal Information Request Form, or ask online.", "Vous pouvez aussi utiliser le formulaire de demande de renseignements personnels ou faire la demande en ligne."],
    ["This tool does not ask for your SIN. The office may ask for proof of who you are.", "Cet outil ne demande pas votre NAS. Le bureau peut demander une preuve d’identité."],
  ];
  const alberta = {
    region: "AB", law: "Access to Information Act",
    to: ["Assisted Living and Social Services", "Access to Information Central Intake", "Suite 402, 10405 Jasper Avenue", "Edmonton AB T5J 4R7"],
    cost: ["No fee for your own information. The office has 30 business days, and it can take longer.", "Aucuns frais pour vos propres renseignements. Le bureau a 30 jours ouvrables et peut prolonger ce délai."],
    notes: [
      ["Alberta says to try the program first. Call AISH and ADAP at 1-833-382-4081.", "L’Alberta dit d’essayer d’abord auprès du programme. Appelez l’AISH et l’ADAP au 1-833-382-4081."],
      ["The decision notice should already give the reasons, by the program’s manual.", "Selon le manuel du programme, l’avis de décision devrait déjà donner les motifs."],
    ],
    clock: ["The manual lets the 30 days be extended for apparent grounds for appeal and a reasonable explanation for the delay. It does not say that a file request adds time.", "Le manuel permet de prolonger les 30 jours s’il y a des motifs d’appel apparents et une explication raisonnable du retard. Il ne dit pas qu’une demande de dossier ajoute du temps."],
    sources: [SRC.abRequest, SRC.abCoord, SRC.abContact, SRC.abNotice],
  };
  const ontarioEnclose = ["a cheque for $5.00 made out to the Minister of Finance, and photocopies of two pieces of government-issued identification", "un chèque de 5,00 $ à l’ordre du ministre des Finances et des photocopies de deux pièces d’identité délivrées par le gouvernement"];
  const ontarioTime = ["45 business days from receipt of a complete request received on or after July 1, 2026. Before that date, the limit was 30 calendar days. The office can extend the deadline.", "45 jours ouvrables à partir de la réception d’une demande complète reçue à compter du 1er juillet 2026. Avant cette date, le délai était de 30 jours civils. Le bureau peut prolonger le délai."];
  const ontarioCost = [`$5 request fee (2026). ${ontarioTime[0]}`, `Frais de demande de 5 $ (2026). ${ontarioTime[1]}`];
  const novaScotiaTime = ["The office has 30 days from receipt of a complete request. In some cases it can extend the deadline up to 60 days from receipt, or longer with the review officer’s permission. The clock pauses during certain reviews.", "Le bureau a 30 jours à compter de la réception d’une demande complète. Dans certains cas, il peut porter le délai à 60 jours après la réception, ou le prolonger davantage avec l’autorisation du responsable de la révision. Le délai est suspendu pendant certaines révisions."];
  const quebecCost = ["Seeing your information is free. Copies may cost money. The body has 20 days, plus 10 in some cases.", "La consultation est gratuite. Des frais de copie peuvent être demandés. L’organisme a 20 jours, plus 10 dans certains cas."];
  const quebecNotes = [["Québec asks for something that identifies you. Use the file number on your letter.", "Votre demande doit contenir un élément qui vous identifie. Utilisez le numéro de dossier inscrit sur votre lettre."]];
  const quebecAid = {
    region: "QC", law: QUEBEC,
    to: ["Responsable ministérielle de l’accès à l’information et de la protection des renseignements personnels", "Ministère de l’Emploi et de la Solidarité sociale", "425, rue Jacques-Parizeau, 4e étage", "Québec (Québec) G1R 4Z1"],
    cost: quebecCost, notes: [...quebecNotes, ["Phone: 418 643-4820", "Téléphone : 418 643-4820"]], sources: [SRC.qcMinistry, SRC.qcAccess],
  };

  /* A program has "to" only when an official page gives an address for a written
     request. The others have "contact", and the tool writes no letter for them. */
  const programs = [
    {
      id: "dtc", region: "FED", name: ["Disability Tax Credit", "Crédit d’impôt pour personnes handicapées"], law: PRIVACY, to: [CRA, CRA_FR],
      cost: ["No fee. One CRA page says up to 30 days. Another says at least 30 days.", "Aucuns frais. Une page de l’ARC dit jusqu’à 30 jours. Une autre dit au moins 30 jours."],
      enclose: ["copies of two pieces of government-issued identification, one with a photo", "des copies de deux pièces d’identité délivrées par le gouvernement, dont une avec photo"],
      notes: [
        ["Read your notice of determination first. The CRA says it explains why an application was denied. You may also call to ask questions.", "Lisez d’abord votre avis de détermination. L’ARC dit qu’il explique pourquoi une demande a été refusée. Vous pouvez aussi appeler pour poser des questions."],
        ["The CRA asks for your SIN if the request is about your taxes. This tool never does. Check the CRA page before you mail anything.", "L’ARC demande votre NAS si la demande concerne vos impôts. Cet outil ne le demande jamais. Consultez la page de l’ARC avant de poster votre demande."],
        ["Is the decision about your child? This letter asks for your own file. Call the CRA first at 1-800-959-8281 and ask what a parent must send.", "La décision concerne votre enfant? Cette lettre demande votre propre dossier. Appelez d’abord l’ARC au 1-800-959-7383 et demandez ce qu’un parent doit envoyer."],
      ],
      sources: [SRC.craStep2, SRC.dtcDecision],
    },
    {
      id: "cpp-disability", region: "FED", name: ["CPP disability benefit", "Prestation d’invalidité du RPC"], law: PRIVACY, to: [ESDC, ESDC_FR], cost: FREE30,
      notes: [["Service Canada says you have the right to ask for a copy of your CPP disability file, including medical reports. You can also call 1-800-277-9914.", "Service Canada dit que vous avez le droit de demander une copie de votre dossier d’invalidité du RPC, y compris les rapports médicaux. Vous pouvez aussi appeler au 1-800-277-9914."], ...esdcNotes],
      sources: [SRC.esdc, SRC.toolkit],
    },
    {
      id: "cdb-adult", region: "FED", name: ["Canada Disability Benefit", "Prestation canadienne pour les personnes handicapées"], law: PRIVACY, to: [ESDC, ESDC_FR], cost: FREE30,
      notes: [["You can also call 1-833-486-3007 and ask about your letter.", "Vous pouvez aussi appeler au 1-833-486-3007 pour parler de votre lettre."], ...esdcNotes],
      sources: [SRC.esdc, SRC.tbsMake, SRC.cdbContact],
    },
    { id: "aish", name: "AISH", ...alberta },
    { id: "adap", name: "Alberta Disability Assistance Program (ADAP)", ...alberta },
    {
      id: "ab-income-support", region: "AB", name: "Alberta Income Support",
      contact: ["Ask your worker first. To ask in writing for your file, find the right office in Alberta’s coordinator list.", "Demandez d’abord à votre agent. Pour demander votre dossier par écrit, trouvez le bon bureau dans la liste des coordonnateurs de l’Alberta."],
      sources: [SRC.abCoord, SRC.abRequest],
    },
    {
      id: "bc-disability-assistance-pwd", region: "BC", name: "B.C. Disability Assistance (PWD)", law: "Freedom of Information and Protection of Privacy Act",
      to: ["Freedom of Information Request", "PO Box 9569, Stn Prov Govt", "Victoria BC V8W 9K1"],
      cost: ["No fee. It can take 30 business days or longer.", "Aucuns frais. Le délai peut être de 30 jours ouvrables ou plus."],
      about: ["Ministry of Social Development and Poverty Reduction", "Ministry of Social Development and Poverty Reduction"],
      notes: [["Ask the ministry first at 1-866-866-0800. Before you ask for a reconsideration, its manual says you will be given the papers the decision was based on. No formal request is needed.", "Demandez d’abord au ministère au 1-866-866-0800. Avant une demande de réexamen, son manuel dit que vous recevrez les documents sur lesquels la décision est fondée. Aucune demande officielle n’est nécessaire."]],
      clock: ["The manual says you may ask for more time if special circumstances exist. It does not say that asking for papers adds time.", "Le manuel dit que vous pouvez demander plus de temps dans des circonstances spéciales. Il ne dit pas que demander des documents ajoute du temps."],
      sources: [SRC.bcManual, SRC.bcPersonal, SRC.bcFaq],
    },
    {
      id: "sk-said", region: "SK", name: "Saskatchewan Assured Income for Disability (SAID)",
      contact: ["Ask your SAID office first. For a formal request, fill in the province’s form. Social Services access office: 306-787-7359.", "Demandez d’abord à votre bureau du SAID. Pour une demande officielle, remplissez le formulaire de la province. Bureau d’accès de Social Services : 306-787-7359."],
      sources: [SRC.skRequest, SRC.skForm, SRC.skContacts],
    },
    {
      id: "sk-income-support", region: "SK", name: "Saskatchewan Income Support (SIS)",
      contact: ["Ask your SIS office first. For a formal request, fill in the province’s form. Social Services access office: 306-787-7359.", "Demandez d’abord à votre bureau du SIS. Pour une demande officielle, remplissez le formulaire de la province. Bureau d’accès de Social Services : 306-787-7359."],
      sources: [SRC.skRequest, SRC.skForm, SRC.skContacts],
    },
    {
      id: "mb-eia", region: "MB", name: ["Manitoba Employment and Income Assistance (EIA)", "Aide à l’emploi et au revenu du Manitoba (EIA)"],
      contact: ["Ask your EIA worker if you can see your file. The program manual allows this without a form. For a formal request, use the application form. Help with the form: 204-945-1252.", "Demandez à votre agent d’aide à l’emploi et au revenu (EIA) si vous pouvez voir votre dossier. Le manuel du programme le permet sans formulaire. Pour une demande officielle, utilisez le formulaire. Aide pour le formulaire : 204-945-1252."],
      sources: [SRC.mbManual, SRC.mbForm],
    },
    {
      id: "odsp", region: "ON", name: ["Ontario Disability Support Program (ODSP)", "Programme ontarien de soutien aux personnes handicapées (POSPH)"], law: ONTARIO,
      to: [["Ministry of Children, Community and Social Services", "Support Services Unit", "FOI and Issues Management", "621 Main Street West, 1st Floor", "North Bay, Ontario P1B 2V6"], ["Ministère des Services à l’enfance et des Services sociaux et communautaires", "Unité des services de soutien", "Accès à l’information et gestion des questions d’intérêt", "621, rue Main Ouest, 1er étage", "North Bay (Ontario) P1B 2V6"]],
      cost: ontarioCost, enclose: ontarioEnclose,
      notes: [
        ["Your caseworker can sometimes share small items, such as financial information, with no formal request.", "Votre agent peut parfois donner de petits éléments, comme des renseignements financiers, sans demande officielle."],
        ["Use the member ID on your letter as the file number. You can also hand the request in at your ODSP office. Questions: 1-833-933-2372.", "Utilisez le numéro de membre sur votre lettre comme numéro de dossier. Vous pouvez aussi remettre la demande à votre bureau du POSPH. Questions : 1-833-933-2372."],
      ],
      sources: [SRC.onMccss, SRC.onFoi, SRC.onDirective],
    },
    {
      id: "acsd", region: "ON", name: ["Assistance for Children with Severe Disabilities (ACSD)", "Aide à l’égard d’enfants qui ont un handicap grave"], law: ONTARIO,
      to: [["Ministry of Children, Community and Social Services", "Access and Privacy Office", "P.O. Box 978", "Toronto, Ontario M7A 1N3"], ["Ministère des Services à l’enfance et des Services sociaux et communautaires", "Bureau de l’accès à l’information et de la protection de la vie privée", "C.P. 978", "Toronto (Ontario) M7A 1N3"]],
      cost: ontarioCost, enclose: ontarioEnclose, child: true,
      notes: [["Questions: 416-327-0301. Ask what the office needs when a parent asks for a child’s records.", "Questions : 416-327-0301. Demandez ce qu’il faut fournir quand un parent demande le dossier d’un enfant."]],
      sources: [SRC.onMccss, SRC.onFoi],
    },
    {
      id: "on-ontario-works", region: "ON", name: ["Ontario Works", "Ontario au travail"],
      contact: ["Ask your caseworker. Your city or district runs Ontario Works and has its own way to ask for a file.", "Demandez à votre agent. Votre ville ou votre district gère Ontario au travail et a sa propre façon de demander un dossier."],
      sources: [SRC.onFoi, { label: "Example: Toronto, access and privacy", url: "https://www.toronto.ca/community-people/employment-social-support/support-for-people-in-financial-need/assistance-through-ontario-works/policies-and-procedures/access-and-privacy/" }],
    },
    { id: "qc-solidarite-sociale", name: "Programme de solidarité sociale", ...quebecAid },
    { id: "qc-aide-sociale", name: "Programme d’aide sociale", ...quebecAid },
    {
      id: "qc-rente-invalidite", region: "QC", name: "Rente d’invalidité (Retraite Québec)", law: QUEBEC,
      to: ["Bureau du responsable de l’accès à l’information", "Retraite Québec", "2600, boulevard Laurier, 6e étage", "Québec (Québec) G1V 4T3"],
      cost: quebecCost, notes: [...quebecNotes, ["Send it by mail, or by fax to 418 659-8990.", "Envoyez-la par la poste ou par télécopieur au 418 659-8990."]], sources: [SRC.qcRetraite, SRC.qcAccess],
    },
    {
      id: "nb-social-assistance", region: "NB", name: ["New Brunswick social assistance", "Aide sociale du Nouveau-Brunswick"],
      contact: ["Ask your regional Social Development office. Its manual says some information can be given without a formal request, and that the regional director or manager is the contact.", "Demandez à votre bureau régional de Développement social. Son manuel dit que certains renseignements peuvent être donnés sans demande officielle et que la direction régionale est la personne-ressource."],
      sources: [SRC.nbManual, SRC.nbHow],
    },
    {
      id: "ns-income-assistance", region: "NS", name: ["Nova Scotia Income Assistance", "Aide au revenu de la Nouvelle-Écosse"], law: "Freedom of Information and Protection of Privacy Act",
      to: [["The Income Assistance office named on my decision letter", "Attention: Information Access and Privacy (IAP) Services"], ["Le bureau de l’aide au revenu indiqué sur ma lettre de décision", "À l’attention de : Information Access and Privacy (IAP) Services"]],
      cost: [`No fee for your own information. ${novaScotiaTime[0]}`, `Aucuns frais pour vos propres renseignements. ${novaScotiaTime[1]}`],
      notes: [["Ask your caseworker first for letters sent to you, papers you gave, and how an amount or overpayment was worked out. The manual says no formal request is needed for these.", "Demandez d’abord à votre agent les lettres reçues, les documents que vous avez remis et le calcul d’un montant ou d’un trop-payé. Le manuel dit qu’aucune demande officielle n’est nécessaire."],
        ["Requests for a whole file go to IAP Services. The manual gives IAPServices@novascotia.ca. The province also has an online form.", "Les demandes de dossier complet vont à IAP Services. Le manuel donne l’adresse IAPServices@novascotia.ca. La province a aussi un formulaire en ligne."]],
      sources: [SRC.nsManual, SRC.nsApply, SRC.nsLaw],
    },
    {
      id: "pe-social-assistance", region: "PE", name: ["P.E.I. Social Assistance", "Aide sociale de l’Île-du-Prince-Édouard"],
      contact: ["Ask your Social Assistance worker. For a formal request, use the form and call the Access and Privacy Services Office at 902-569-0568.", "Demandez à votre agent d’aide sociale. Pour une demande officielle, utilisez le formulaire et appelez l’Access and Privacy Services Office au 902-569-0568."],
      sources: [SRC.peRequest, SRC.peForm],
    },
    {
      id: "nl-income-support", region: "NL", name: ["N.L. Income Support", "Soutien du revenu de Terre-Neuve-et-Labrador"],
      contact: ["Ask your Income Support office out loud, in person or by phone. Its manual says you do not need to write or pay to ask for information from your own file. A complete file needs the province’s form. Help with the form: 1-877-895-8891.", "Demandez de vive voix à votre bureau du soutien du revenu. Son manuel dit que vous n’avez pas à écrire ni à payer pour demander des renseignements de votre dossier. Un dossier complet exige le formulaire de la province. Aide pour le formulaire : 1-877-895-8891."],
      sources: [SRC.nlManual, SRC.nlForm],
    },
  ];
  const byId = Object.fromEntries(programs.map(p => [p.id, p]));
  const REGIONS = {
    FED: ["Canada-wide", "Partout au Canada"], AB: ["Alberta", "Alberta"], BC: ["British Columbia", "Colombie-Britannique"], SK: ["Saskatchewan", "Saskatchewan"], MB: ["Manitoba", "Manitoba"], ON: ["Ontario", "Ontario"],
    QC: ["Quebec", "Québec"], NB: ["New Brunswick", "Nouveau-Brunswick"], NS: ["Nova Scotia", "Nouvelle-Écosse"], PE: ["Prince Edward Island", "Île-du-Prince-Édouard"], NL: ["Newfoundland and Labrador", "Terre-Neuve-et-Labrador"],
  };

  const UI = {
    warnTitle: ["Read this first", "À lire en premier"],
    warning: ["This letter does not stop the clock. It is not an appeal or a review. Your time limit keeps running.", "Cette lettre n’arrête pas le délai. Ce n’est ni un appel ni une révision. Votre délai continue de courir."],
    appeals: ["See how to appeal and by when", "Voir comment faire appel et dans quel délai"],
    title: ["Write a letter to ask why", "Écrire une lettre pour demander pourquoi"],
    privacy: ["What you type stays on this page. It is not saved or sent. Do not add health details or your SIN.", "Ce que vous écrivez reste sur cette page. Rien n’est enregistré ni envoyé. N’ajoutez pas de détails sur votre santé ni votre NAS."],
    program: ["Program", "Programme"],
    choose: ["Choose a program", "Choisissez un programme"],
    language: ["Language of the letter", "Langue de la lettre"],
    scope: ["What to ask for", "Ce que vous demandez"],
    decision: ["Papers for one decision", "Documents d’une décision"],
    file: ["Those, and my whole file", "Ces documents et mon dossier complet"],
    name: ["Your name (optional)", "Votre nom (facultatif)"],
    number: ["File number on your letter, not your SIN (optional)", "Numéro de dossier sur votre lettre, pas votre NAS (facultatif)"],
    date: ["Date on your letter (optional)", "Date de votre lettre (facultatif)"],
    limit: ["Time limit to appeal or ask for a review", "Délai pour faire appel ou demander une révision"],
    limitNone: ["Check the time limit on your decision letter.", "Vérifiez le délai sur votre lettre de décision."],
    clock: ["The official pages we read do not say that asking for reasons or a file changes this time limit.", "Les pages officielles que nous avons lues ne disent pas que demander les motifs ou un dossier change ce délai."],
    cost: ["Cost and time", "Coût et délai de réponse"],
    send: ["Where to send it", "Où l’envoyer"],
    enclose: ["What to put with it", "Ce qu’il faut joindre"],
    before: ["Before you send it", "Avant de l’envoyer"],
    none: ["No written address is published on the pages we read, or the office wants its own form. So there is no letter here.", "Les pages que nous avons lues ne donnent pas d’adresse pour une demande écrite, ou le bureau exige son formulaire. Il n’y a donc pas de lettre ici."],
    who: ["Who to ask", "À qui demander"],
    preview: ["Your letter", "Votre lettre"],
    copy: ["Copy", "Copier"],
    print: ["Print", "Imprimer"],
    copied: ["Letter copied.", "Lettre copiée."],
    failed: ["Could not copy. The letter is selected, so you can copy it yourself.", "Copie impossible. La lettre est sélectionnée : vous pouvez la copier vous-même."],
    ready: ["Letter ready below.", "La lettre est prête ci-dessous."],
    noLetter: ["No letter for this program. See who to ask below.", "Pas de lettre pour ce programme. Voyez à qui demander ci-dessous."],
    sources: ["Official sources", "Sources officielles"],
  };
  const ui = (key, lang) => UI[key][at(lang)];

  // "2026-12-05" in words. Anything else is kept out of the letter.
  function dateText(iso, lang) {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || "");
    if (!match) return "";
    const date = new Date(Date.UTC(+match[1], +match[2] - 1, +match[3]));
    if (date.toISOString().slice(0, 10) !== iso) return "";
    return new Intl.DateTimeFormat(lang === "fr" ? "fr-CA" : "en-CA", { dateStyle: "long", timeZone: "UTC" }).format(date);
  }
  const clean = value => String(value || "").replace(/\s+/g, " ").trim().slice(0, 120);
  const address = (program, lang) => Array.isArray(program.to[0]) ? program.to[at(lang)] : program.to;

  /* Plain text. Empty when no official page gives an address to write to. */
  function letterText(id, fields = {}, lang = "en") {
    const program = Object.prototype.hasOwnProperty.call(byId, id) ? byId[id] : null;
    if (!program?.to) return "";
    const fr = lang === "fr";
    const name = clean(fields.name) || (fr ? "[votre nom]" : "[your name]");
    const number = clean(fields.number) || (fr ? "[numéro de dossier sur votre lettre]" : "[file number on your letter]");
    const date = dateText(fields.date, lang) || (fr ? "[date de la lettre]" : "[date on the letter]");
    const title = pick(program.name, lang);
    const law = pick(program.law, lang);
    const body = fr ? [
      `Objet : Demande de renseignements personnels, ${title}`,
      `Numéro de dossier : ${number}`, `Date de la lettre de décision : ${date}`, "Période visée par les documents : [de quand à quand]",
      ...(program.about ? [`Organisme qui détient les documents : ${pick(program.about, lang)}`] : []), "",
      "Madame, Monsieur,", "",
      program.region === "QC" ? `Je demande l’accès à mes renseignements personnels en vertu de l’${law}.` : program.child ? `Je demande l’accès aux renseignements personnels du dossier de mon enfant en vertu de la loi suivante : ${law}.` : `Je demande l’accès à mes renseignements personnels en vertu de la loi suivante : ${law}.`, "",
      "Veuillez m’envoyer une copie des documents qui montrent :",
      "- les motifs écrits de la décision;", "- la loi, la règle ou la politique appliquée;", "- les rapports sur lesquels la décision est fondée, y compris tout rapport médical;", "- les notes et les calculs utilisés pour prendre la décision.", "",
      ...(fields.scope === "file" ? ["Veuillez aussi m’envoyer une copie de mon dossier complet pour ce programme.", ""] : []),
      "Si un document n’existe pas, veuillez me le dire.",
      "Si vous refusez de me donner un document, veuillez me dire pourquoi et comment demander une révision de ce refus.",
      "S’il y a des frais, veuillez m’en informer avant de commencer.", "",
      "Cette lettre est une demande de documents. Ce n’est ni un appel, ni une opposition, ni une demande de révision de la décision. Je pourrais présenter une telle demande séparément.", "",
      ...(program.enclose ? [`Pièces jointes : ${pick(program.enclose, lang)}.`, ""] : []),
      "Je vous remercie de votre attention.", "", "[votre signature]", name,
    ] : [
      `Subject: Request for personal information, ${title}`,
      `File number: ${number}`, `Date of the decision letter: ${date}`, "Dates the records cover: [from when to when]",
      ...(program.about ? [`Office that holds the records: ${pick(program.about, lang)}`] : []), "",
      "Hello,", "",
      program.region === "QC" ? `I am asking for my own personal information under this law: ${law}.` : program.child ? `I am asking for the personal information in my child’s file under the ${law}.` : `I am asking for my own personal information under the ${law}.`, "",
      "Please send me a copy of the records that show:",
      "- the written reasons for the decision", "- the law, rule or policy that was used", "- the reports the decision relied on, including any medical report", "- the notes and calculations used to make the decision", "",
      ...(fields.scope === "file" ? ["Please also send me a copy of my whole file for this program.", ""] : []),
      "If a record does not exist, please tell me.",
      "If you will not share a record, please tell me why and how I can ask for a review of that refusal.",
      "If there is a cost, please tell me before you start.", "",
      "This letter asks for records. It is not an appeal, an objection or a request to review the decision. I may send one separately.", "",
      ...(program.enclose ? [`Enclosed: ${pick(program.enclose, lang)}.`, ""] : []),
      "Thank you,", "", "[your signature]", name,
    ];
    const head = fr ? [name, "[votre adresse]", "[votre téléphone ou courriel]", "", "[date d’aujourd’hui]"] : [name, "[your address]", "[your phone or email]", "", "[today’s date]"];
    return [...head, "", ...address(program, lang), "", ...body].join("\n");
  }

  const frenchSourceUrls = new Set([SRC.qcAccess, SRC.qcCai, SRC.qcReview, SRC.qcMinistry, SRC.qcRetraite].map(s => s.url));
  const sourceNote = (url, lang) => lang === "fr" && !frenchSourceUrls.has(url) ? " (en anglais)" : "";

  const appealsHref = route => `/guides/appeals${route ? `#topic-${route.key}` : ""}`;
  // data-reasons-open, not data-topic-open: wire() handles these links itself.
  const appealsLink = (lang, route) => `<p class="topic-cta"><a href="${appealsHref(route)}" data-reasons-open="${route ? esc(route.key) : ""}">${esc(ui("appeals", lang))}</a></p>`;
  const warningHtml = (lang, route) => `<p><strong>${esc(ui("warning", lang))}</strong></p>${appealsLink(lang, route)}`;
  const routeFor = id => loadAppeals()?.byId?.[id] || null;

  /* Everything about one program except the letter itself. Nothing is folded away. */
  function resultHtml(id, lang = "en") {
    const program = Object.prototype.hasOwnProperty.call(byId, id) ? byId[id] : null;
    if (!program) return "";
    const route = routeFor(id);
    const limit = route ? loadAppeals().deadlineHint(route) : "";
    const limitLang = program.region === "QC" ? "fr" : "en";
    const part = (key, html) => `<h3 class="topic-sub">${esc(ui(key, lang))}</h3>${html}`;
    const lines = list => list.map(line => `<p>${esc(pick(line, lang))}</p>`).join("");
    const limitHtml = limit ? `<p lang="${limitLang}">${esc(limit)}</p>` : `<p>${esc(ui("limitNone", lang))}</p>`;
    const details = program.to
      ? `${part("before", lines(program.notes))}${part("cost", lines([program.cost]))}${program.enclose ? part("enclose", lines([program.enclose])) : ""}${part("send", `<p>${address(program, lang).map(esc).join("<br>")}</p>`)}`
      : part("who", lines([UI.none, program.contact]));
    return `<h3>${esc(pick(program.name, lang))}</h3>${warningHtml(lang, route)}${part("limit", `${limitHtml}${lines([program.clock || UI.clock])}`)}${details}${part("sources", `<ul class="topic-links">${program.sources.map(s => `<li><a href="${esc(s.url)}" rel="noopener">${esc(s.label + sourceNote(s.url, lang))}</a></li>`).join("")}</ul>`)}`;
  }

  const optionsHtml = (lang, province = "") => {
    const keys = Object.keys(REGIONS);
    const order = keys.includes(province) ? [province, ...keys.filter(key => key !== province)] : keys;
    return `<option value="">${esc(ui("choose", lang))}</option>${order.map(key => `<optgroup label="${esc(REGIONS[key][at(lang)])}">${programs.filter(p => p.region === key).map(p => `<option value="${p.id}">${esc(pick(p.name, lang))}</option>`).join("")}</optgroup>`).join("")}`;
  };
  const controlsHtml = (lang, province) => {
    const field = (key, control) => `<label>${esc(ui(key, lang))}${control}</label>`;
    return `<h2 class="guide-h">${esc(ui("title", lang))}</h2><p>${esc(ui("privacy", lang))}</p><div class="letter"><div class="moving-picks">${
      field("program", `<select data-reasons-program>${optionsHtml(lang, province)}</select>`)}${
      field("language", '<select data-reasons-lang><option value="en" lang="en">English</option><option value="fr" lang="fr">Français</option></select>')}${
      field("scope", `<select data-reasons-scope><option value="decision">${esc(ui("decision", lang))}</option><option value="file">${esc(ui("file", lang))}</option></select>`)}${
      field("name", '<input type="text" data-reasons-name autocomplete="off" maxlength="120">')}${
      field("number", '<input type="text" data-reasons-number autocomplete="off" maxlength="120">')}${
      field("date", '<input type="date" data-reasons-date autocomplete="off">')}</div></div><p role="status" data-reasons-status></p><div class="moving-plan" data-reasons-result></div><div data-reasons-letter hidden><h3 id="reasons-letter-h">${esc(ui("preview", lang))}</h3><div class="reasons-letter" role="region" tabindex="0" aria-labelledby="reasons-letter-h" data-reasons-preview></div><p><button class="tool-btn moving-print" type="button" data-reasons-copy>${esc(ui("copy", lang))}</button> <button class="tool-btn moving-print" type="button" data-reasons-print>${esc(ui("print", lang))}</button></p></div>`;
  };
  // The warning shows without scripts. The controls stay hidden until wire() runs.
  const warningSection = lang => `<h2 class="guide-h">${esc(ui("warnTitle", lang))}</h2>${warningHtml(lang)}`;
  const toolHtml = (attrs = "") => `<section class="guide-block topic-section" id="topic-clock" data-reasons-warning${attrs}>${warningSection("en")}</section><section class="guide-block topic-section moving-tool" id="topic-letter" data-reasons-tool hidden${attrs}>${controlsHtml("en")}</section>`;

  /* Fields live in the page only. openAppeals(routeKey) is optional: without it
     the links load /guides/appeals. */
  let kept = null;
  const clearForm = () => { kept = null; };
  const hasForm = () => !!kept && [kept.name, kept.number, kept.date].some(Boolean);
  function wire(scope, { province = "", lang = "en", openAppeals = null } = {}) {
    const tool = scope.querySelector("[data-reasons-tool]");
    const warning = scope.querySelector("[data-reasons-warning]");
    if (!tool || !warning) return null;
    if (lang === "fr") warning.innerHTML = warningSection(lang);
    // The shared topic renderer uses plain source labels. Localize them here too.
    for (const link of tool.parentElement?.querySelectorAll(".topic-sources a") || []) {
      const note = sourceNote(link.href, lang);
      const label = link.textContent.replace(/ \(en anglais\)$/, "");
      link.textContent = label + note;
    }
    tool.innerHTML = controlsHtml(lang, province);
    for (const el of [warning, tool]) el.setAttribute("lang", lang);
    const get = key => tool.querySelector(`[data-reasons-${key}]`);
    const [program, language, scopePick, name, number, date, status, result, letter, preview] = ["program", "lang", "scope", "name", "number", "date", "status", "result", "letter", "preview"].map(get);
    let current = "";
    let languageChosen = false;
    language.value = lang;
    // Kept in this page's memory only, so changing the site language or looking at the appeal steps does not empty the form.
    const fields = { program, scopePick, name, number, date };
    const remember = () => { kept = Object.fromEntries(Object.entries(fields).map(([key, el]) => [key, el.value])); kept.language = languageChosen ? language.value : ""; };
    const refresh = () => {
      current = letterText(program.value, { name: name.value, number: number.value, date: date.value, scope: scopePick.value }, language.value);
      letter.hidden = !current;
      preview.setAttribute("lang", language.value);
      preview.innerHTML = esc(current).replace(/\n/g, "<br>");
    };
    program.addEventListener("change", () => {
      const chosen = byId[program.value];
      if (!languageChosen) language.value = chosen?.region === "QC" ? "fr" : lang;
      result.innerHTML = resultHtml(program.value, lang);
      refresh();
      status.textContent = !chosen ? "" : ui(chosen.to ? "ready" : "noLetter", lang);
    });
    language.addEventListener("change", () => { languageChosen = true; refresh(); });
    scopePick.addEventListener("change", refresh);
    for (const input of [name, number, date]) input.addEventListener("input", refresh);
    get("copy").addEventListener("click", async () => {
      status.textContent = "";
      try { await navigator.clipboard.writeText(current); status.textContent = ui("copied", lang); }
      catch {
        // Select the letter, so the keyboard or the browser's own menu can copy it.
        preview.focus();
        window.getSelection().selectAllChildren(preview);
        status.textContent = ui("failed", lang);
      }
    });
    get("print").addEventListener("click", () => {
      // The print styles use this mark to print the letter alone.
      const page = tool.ownerDocument.documentElement;
      page.setAttribute("data-print-letter", "");
      // Some browsers return from print() before the page is drawn, so wait for afterprint.
      // Should afterprint never come, the next tap or key clears it, so a later print is whole.
      const clear = () => page.removeAttribute("data-print-letter");
      for (const name of ["afterprint", "pointerdown", "keydown"]) window.addEventListener(name, clear, { once: true, capture: true });
      window.print();
    });
    for (const el of [warning, tool]) el.addEventListener("click", event => {
      const link = event.target.closest("[data-reasons-open]");
      if (!link || !openAppeals || event.metaKey || event.ctrlKey || event.shiftKey) return;
      event.preventDefault();
      openAppeals(link.dataset.reasonsOpen || null);
    });
    if (kept) {
      for (const [key, el] of Object.entries(fields)) el.value = kept[key];
      if (kept.language) { languageChosen = true; language.value = kept.language; }
      if (program.value) {
        if (!languageChosen && byId[program.value].region === "QC") language.value = "fr";
        result.innerHTML = resultHtml(program.value, lang);
      }
      refresh();
    }
    for (const name of ["input", "change"]) tool.addEventListener(name, remember);
    tool.hidden = false;
    return { prefill(code) { if (!program.value && Object.prototype.hasOwnProperty.call(REGIONS, code)) program.innerHTML = optionsHtml(lang, code); } };
  }

  const region = (code, note, rows, sources, extra = {}) => ({
    id: code.toLowerCase(), region: code, regionName: { en: REGIONS[code][0], fr: REGIONS[code][1] }, heading: REGIONS[code][0], kind: "facts", note,
    rows: rows.map(([label, ...lines]) => ({ label, lines })), sources, ...extra,
  });
  const FIRST = "Ask the program first", FORMAL = "Formal request", COST = "Cost", TIME = "Time", REFUSED = "If they refuse";

  const topic = {
    id: "ask-why", title: "Ask why a decision was made", kickerKey: "topic.kickerGuide", place: "Canada-wide", updated: "2026-12",
    lead: "How to ask a program for its reasons and a copy of your file. This is not an appeal, and it does not stop your time limit.",
    related: ["dtc", "cpp-disability", "cdb-adult"],
    guideLinks: programs.map(p => p.id),
    tool: toolHtml,
    sections: [
      {
        id: "short", heading: "The short answer", kind: "list", lead: true, items: [
          "You may ask a program why it made a decision.",
          "You may ask for a copy of your own file. Some parts can be held back.",
          "Federal requests for your own information are free. Ontario charges $5 (2026). Some provinces charge for copies.",
          "Many offices have about 30 days to answer. Some take longer.",
          "Send your appeal or review on time, even if the reasons have not come.",
          "We have not checked how the Yukon, Northwest Territories and Nunavut programs handle this. Ask the program.",
        ],
        links: [{ text: "How to appeal, by program", topic: "appeals" }],
        sources: [SRC.opcAct, SRC.tbsMake, SRC.onFoi],
      },
      {
        id: "ask", heading: "What you can ask for", kind: "checklist", items: [
          "The written reasons for the decision.",
          "The law, rule or policy they used.",
          "The medical report, or other report, they relied on.",
          "The notes and calculations behind the decision.",
          "A copy of your whole file.",
        ],
        after: "Read your decision letter again first. The reasons may already be there.",
        sources: [SRC.toolkit, SRC.dtcDecision, SRC.mbManual],
      },
      {
        id: "how", heading: "How to ask for your file", kind: "steps", items: [
          "Ask the program first. Some offices share papers with no formal request.",
          "If that does not work, send a formal request for your own personal information.",
          "Use the file number on your letter. Say which decision and which dates you mean.",
          "Ask how the office checks who you are. It may want copies of identification.",
          "Keep a copy of your request and the date you sent it.",
        ],
        sources: [SRC.tbsMake, SRC.abRequest, SRC.skRequest],
      },
      {
        id: "cra", heading: "Canada Revenue Agency (CRA)", kind: "facts", rows: [
          { label: "Reasons", lines: ["If the CRA denies a Disability Tax Credit application, it says the notice of determination will explain why.", "You may call to ask questions or talk about your application."] },
          { label: "Your file", lines: ["Ask online, or mail a letter or Form RC378.", "The CRA asks for copies of two pieces of government identification, one with a photo.", "It also asks for your SIN if the request is about your taxes."] },
          { label: COST, lines: ["No fee for your own information."] },
          { label: TIME, lines: ["One CRA page says up to 30 days. Another says at least 30 days."] },
        ],
        links: [{ text: "Disability Tax Credit", guide: "dtc" }],
        sources: [SRC.craStep2, SRC.dtcDecision, { label: "CRA: request information", url: "https://www.canada.ca/en/revenue-agency/corporate/about-canada-revenue-agency-cra/access-information-privacy-canada-revenue-agency/request-information-canada-revenue-agency.html" }],
      },
      {
        id: "service-canada", heading: "Service Canada: CPP disability and Canada Disability Benefit", kind: "facts", rows: [
          { label: "Who can ask", lines: ["Anyone can ask for their own information, inside or outside Canada.", "Someone can ask for you if you agree in writing."] },
          { label: "Your file", lines: ["Ask online, or by mail to the Access to Information and Privacy Coordinator.", "For CPP disability, you may ask for the whole file, including medical reports.", "A medical report can be held back if seeing it would go against your best interests."] },
          { label: COST, lines: ["No fee."] },
          { label: TIME, lines: ["30 days. It may be extended."] },
          { label: "By phone", lines: ["CPP disability: 1-800-277-9914.", "Canada Disability Benefit: 1-833-486-3007."] },
        ],
        links: [{ text: "CPP disability benefit", guide: "cpp-disability" }, { text: "Canada Disability Benefit", guide: "cdb-adult" }],
        sources: [SRC.esdc, SRC.toolkit, SRC.cdbContact, SRC.opcAct, SRC.tbsTypes],
      },
      {
        id: "wait", heading: "While you wait", kind: "list", items: [
          "Find the time limit on your decision letter. Write it down.",
          "Send your appeal or review before that date. Do not wait for the file.",
          "You can say in your appeal that you asked for your file, and ask if you may add papers later.",
          "If you need more time, ask the office that handles appeals. The program decides.",
          "No answer by the due date? Contact the access office and ask for an update.",
        ],
        links: [{ text: "How to appeal, by program", topic: "appeals" }],
        sources: [SRC.opcAct, SRC.bcManual, SRC.abNotice],
      },
      {
        id: "refused", heading: "If they refuse, or do not answer", kind: "facts", rows: [
          { label: "Ask why", lines: ["Ask for the reason in writing, and which part of the law they used."] },
          { label: "Federal programs", lines: ["Talk to the office’s access coordinator first.", "You may then complain to the Privacy Commissioner of Canada about a refusal or a long delay.", "The commissioner’s office says delays can last several months."] },
          { label: "Provincial programs", lines: ["Each province has its own office for this. See your province below."] },
          { label: "What this does not do", lines: ["A privacy complaint is about your file. It does not change the benefit decision or your time limit to appeal."] },
        ],
        links: [{ text: "Report a concern to the Privacy Commissioner of Canada", url: SRC.opcReport.url }],
        sources: [SRC.opcReport, SRC.opcAct],
      },
      region("AB", "No fee for your own information. 30 business days, or longer.", [
        [FIRST, "Alberta says to ask the program area before you make a formal request.", "AISH and ADAP: 1-833-382-4081.", "The AISH and ADAP manual says a decision notice gives the reasons."],
        [FORMAL, "It must be in writing. There is an online service, or you can write to the ministry’s access office.", "For AISH and ADAP, that is Assisted Living and Social Services: 780-643-6713."],
        [COST, "No fee for your own information."],
        [TIME, "30 business days. It can be extended."],
        [REFUSED, "You may ask Alberta’s Information and Privacy Commissioner for a review within 60 business days of being told about the decision, act or failure to act.", "The commissioner may allow up to 30 additional days. There is no fee."],
      ], [SRC.abRequest, SRC.abCoord, SRC.abContact, SRC.abNotice, SRC.abReview]),
      region("BC", "No fee for your own information. 30 business days, or longer.", [
        [FIRST, "For income or disability assistance, call 1-866-866-0800.", "Before you ask for a reconsideration, the manual says you will be given the papers the decision was based on. No formal request is needed.", "The manual does not say that asking for these papers adds time. You may ask for more time if special circumstances exist."],
        [FORMAL, "Use the online form, or write to the province’s freedom of information office."],
        [COST, "No fee for your own information."],
        [TIME, "30 business days or longer."],
        [REFUSED, "For a public body, the law says to request a review within 30 days of being told the decision. The commissioner’s site says 30 business days from the date the body responded. Use the earlier deadline to be safe.", "The commissioner can allow more time. If the body did not answer by its deadline, the law does not apply the 30-day review limit. A review is free."],
      ], [SRC.bcManual, SRC.bcPersonal, SRC.bcFaq, SRC.bcReview, SRC.bcLaw]),
      region("SK", "No application fee. 30 days, or up to 60.", [
        [FIRST, "Saskatchewan says you may be able to get information without a formal request. Ask the office first."],
        [FORMAL, "Fill in the request form and send it to the ministry.", "For SAID and SIS, the Social Services access office is at 306-787-7359."],
        [COST, "No application fee for a ministry. Photocopies can cost $0.25 a page.", "After two hours of search and preparation, each half hour or part of one costs $15. An electronic search and retrieval can cost the actual amount spent.", "You get an estimate if the fee is over $100. You do not pay fees for a record they refuse to share."],
        [TIME, "30 days after the office receives your form. In limited cases it can add 30 days. It must tell you if it does."],
        [REFUSED, "You have one year after receiving the ministry’s answer to ask the Information and Privacy Commissioner for a review.", "If the ministry did not answer in time, the year starts when its response deadline passed, including any extension."],
      ], [SRC.skRequest, SRC.skForm, SRC.skContacts, SRC.skReview]),
      region("MB", "The form is free. 45 days for a formal request, or longer.", [
        [FIRST, "Ask your EIA worker to see your file. The manual allows this without a form.", "It says you are entitled to see medical and psychological reports about you, no matter who wrote them.", "For income assistance, the law says a decision notice must give the reasons."],
        [FORMAL, "Use the application form. Help with the form: 204-945-1252."],
        [COST, "The form is free. So are the first two hours of work and the first 50 pages about you.", "After that, it is $15 for each half hour and $0.20 a page.", "EIA may pay up to $150 a year for a household. It decides."],
        [TIME, "45 days from receipt of a formal request. The office can add up to 30 days in some cases, or longer if the Ombudsman agrees."],
        [REFUSED, "You may complain to the Manitoba Ombudsman within 60 days of being told.", "If no answer came in time, complain within 120 days of your request."],
      ], [SRC.mbManual, SRC.mbLaw, SRC.mbAssist, SRC.mbForm]),
      region("ON", "$5 request fee (2026). 45 business days, or longer.", [
        [FIRST, "Your ODSP caseworker can sometimes share small items, such as financial information.", "ODSP rules say a decision notice must give reasons.", "Ontario Works is run by your city or district. Ask your caseworker how to ask for your file there."],
        [FORMAL, "For ODSP, ask by mail, online or at your ODSP office: 1-833-933-2372.", "Send copies of two pieces of government identification and your member ID."],
        [COST, "$5 request fee (2026). Other fees may apply.", "You may ask for a fee waiver if paying would cause financial hardship or if the information would benefit public health or safety."],
        [TIME, ontarioTime[0]],
        [REFUSED, "You may appeal to the Information and Privacy Commissioner within 30 business days from when the institution gives notice. For notices given before July 1, 2026, the limit is 30 calendar days instead.", "If a disability makes this deadline a barrier, you can ask the Commissioner for more time.", "An appeal about your own information costs $10 (2026)."],
      ], [SRC.onMccss, SRC.onFoi, SRC.onDirective]),
      region("QC", "Free to read your file. 20 days, or up to 30. In French.", [
        ["Demande écrite", "La demande d’accès à vos renseignements personnels doit être faite par écrit.", "Elle doit contenir un élément qui vous identifie. Utilisez le numéro de dossier inscrit sur votre lettre."],
        ["Aide sociale et solidarité sociale", "Écrivez à la responsable de l’accès à l’information du Ministère, ou appelez au 418 643-4820."],
        ["Rente d’invalidité", "Écrivez à Retraite Québec par la poste ou par télécopieur au 418 659-8990."],
        ["Coût", "La consultation est gratuite. Des frais peuvent être exigés pour les copies et l’envoi."],
        ["Délai", "L’organisme a 20 jours pour répondre. Il peut ajouter 10 jours."],
        ["En cas de refus ou sans réponse", "Vous avez 30 jours à compter du refus ou de la fin du délai de réponse pour demander une révision à la Commission d’accès à l’information.", "La Commission peut vous accorder plus de temps si vous avez un motif raisonnable.", "Cette révision porte sur l’accès à vos documents. Elle ne remplace pas la révision de la décision du programme."],
      ], [SRC.qcAccess, SRC.qcCai, SRC.qcReview, SRC.qcMinistry, SRC.qcRetraite], { heading: "Québec", lang: "fr" }),
      region("NB", "No fee for your own information. 30 business days, or longer.", [
        [FIRST, "Ask your regional Social Development office. Its manual says some information can be given without a formal request.", "The regional director or manager is the contact."],
        [FORMAL, "Write to the public body by email, fax or mail.", "You can ask out loud if an impairment makes writing hard, or if you cannot read or write English or French."],
        [COST, "No fee for your own information."],
        [TIME, "30 business days. It can be extended."],
        [REFUSED, "You may complain to the Ombud or go to court. The time limit is 40 business days."],
      ], [SRC.nbManual, SRC.nbHow, SRC.nbLaw]),
      region("NS", "No fee for your own information. 30 days, or longer.", [
        [FIRST, "Ask your caseworker for letters sent to you, papers you gave, and how an amount or overpayment was worked out.", "The Income Assistance manual says no formal request is needed for these."],
        [FORMAL, "A whole file needs a formal request. Apply online, or write to your office. It passes the request to the province’s access office."],
        [COST, "No fee for your own information."],
        [TIME, "30 days. It can be extended up to 60 days.", "From April 1, 2027, a new law changes the limits for answers and reviews to business days. Check the dates on your letter."],
        [REFUSED, "You may ask the Information and Privacy Commissioner for a review within 60 days of receiving the decision. If the office did not answer in time, you have 60 days from when the answer was due.", "The commissioner may allow more time to ask for a review. There is no charge."],
      ], [SRC.nsManual, SRC.nsApply, SRC.nsFaq, SRC.nsLaw]),
      region("PE", "No application fee for your own information. 30 days, or up to 60.", [
        [FIRST, "Ask your Social Assistance worker. We could not read the program’s own pages, so ask what it can share."],
        [FORMAL, "Ask in writing, and say that you are asking under the access law. You can ask out loud if you cannot read or write English or French.", "Questions: Access and Privacy Services Office, 902-569-0568."],
        [COST, "No application fee for your own information. The form says copies cost 8 cents a page."],
        [TIME, "30 days. It can be extended by 30 more days."],
        [REFUSED, "You may ask the Information and Privacy Commissioner in writing for a review. No answer after 30 days counts as a refusal.", "Ask that office about its time limit."],
      ], [SRC.peRequest, SRC.peForm]),
      region("NL", "No fee for your own information. 20 business days, or longer.", [
        [FIRST, "Ask your Income Support office out loud. Its manual says you do not need to write or pay to ask for information from your own file."],
        [FORMAL, "A complete file needs the province’s form. Help with the form: 1-877-895-8891.", "Send the form to the Social Supports and Well-Being access office: ATIPP-SSWB@gov.nl.ca."],
        [COST, "No fee for your own information."],
        [TIME, "20 business days. It can be extended."],
        [REFUSED, "You may complain to the Information and Privacy Commissioner within 15 business days: 1-877-729-6309."],
      ], [SRC.nlManual, SRC.nlForm, SRC.nlContacts, SRC.nlLaw, SRC.nlComplain]),
    ],
  };

  // The static page: read the saved province, if any. Nothing is written.
  if (typeof document !== "undefined" && typeof document.querySelector === "function" && typeof document.getElementById === "function" && typeof window !== "undefined" && !document.getElementById("app")) {
    const tool = wire(document);
    if (tool && window.AbilityFinderDB) {
      void window.AbilityFinderDB.loadState({}).then(state => tool.prefill(state && state.answers && state.answers.province));
    }
  }

  return { topic, programs, letterText, resultHtml, toolHtml, wire, clearForm, hasForm, UI, SRC };
});
