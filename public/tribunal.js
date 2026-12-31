/* Papers for the second stage: a tribunal, board or court. Facts and quotes are in
   research/2026-12-tribunal/TRIBUNAL.md. No storage, document or navigation here. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory(require("./letter.js"), require("./appeals.js"));
  else root.AbilityFinderTribunal = factory(root.AbilityFinderLetter, root.AbilityFinderAppeals);
})(typeof globalThis !== "undefined" ? globalThis : this, function (letter, appeals) {
  "use strict";
  const { pick, tribunalKey: fieldKey, dateText, lines, programName } = letter;
  const t = (en, fr) => [en, fr];
  const DOCS = ["reasons", "evidence", "late", "move", "access", "rep", "notes"];
  const names = {
    reasons: t("Reasons for appeal", "Motifs de l’appel"),
    evidence: t("Send more documents", "Envoyer d’autres documents"),
    late: t("Ask for more time (late appeal)", "Demander plus de temps (appel en retard)"),
    move: t("Move the hearing date", "Changer la date de l’audience"),
    access: t("Ask for support at the hearing", "Demander des mesures d’adaptation à l’audience"),
    rep: t("Name someone to act for me", "Nommer une personne pour agir en mon nom"),
    notes: t("My hearing notes", "Mes notes pour l’audience"),
  };
  const asked = t("This tribunal does not publish how to ask. This letter asks in writing.", "Ce tribunal ne publie pas la façon de faire la demande. Cette lettre la fait par écrit.");
  const noDeadline = t("No deadline is published for your documents. Send them early.", "Aucun délai n’est publié pour vos documents. Envoyez-les tôt.");
  const withdraw = t("You can withdraw. Get advice first.", "Vous pouvez vous désister. Demandez conseil d’abord.");
  const firstPage = t("Your first appeal letter already gave your reasons. Use “Write your letter” for that.", "Votre première lettre d’appel donnait déjà vos motifs. Utilisez « Rédigez votre lettre ».");

  const lateFirst = t("For a late appeal, use “Write your letter”. It can explain why you are late.", "Pour un appel en retard, utilisez « Rédigez votre lettre ». Elle permet d’expliquer le retard.");
  const page = id => appeals.pages[id];
  const sst = "https://www.sst-tss.gc.ca/en/";
  const eaat = "https://eaat.ca/wp-content/uploads/";
  const extra = {
    "sst-notice": ["Notice of Appeal, General Division", "https://www.sst-tss.gc.ca/sites/default/files/2026-06/noa-gd-is_0.pdf"],
    "sst-contact": ["Tribunal addresses", `${sst}contact-us/ways-contact-social-security-tribunal`],
    "sst-after-cpp": ["After you start a CPP disability appeal", `${sst}your-appeal/canada-pension-plan-disability-general-division-what-happens-after-you-start-your-appeal`],
    "sst-after-cdb": ["After you start a disability benefit appeal", `${sst}your-appeal/canada-disability-benefit-general-division-what-happens-after-you-start-your-appeal`],
    "sst-prep": ["Preparing and moving a hearing", `${sst}your-appeal/canada-pension-plan-disability-general-division-prepare-your-hearing`],
    "sst-interp": ["Interpreters", `${sst}your-appeal/interpreters-and-translation`],
    "sst-reps": ["Representatives", `${sst}participants-appeal/representatives`],
    "sst-acc": ["Accommodation policy", `${sst}decisions-laws-rules-and-policies/accessibility-and-accommodation-policy`],
    "eaat-noa": ["Notice of Appeal EAAT001", `${eaat}NOA-2024-Final.pdf`],
    "eaat-practice": ["Tribunal practices and procedures", `${eaat}EAAT-Tribunal-Practices-and-Procedures.2026.pdf`],
    "eaat-adjourn": ["Appeal Adjournment Request", `${eaat}Appeal-Adjournment-Request.August-2021-v2-1.pdf`],
    "eaat-release": ["Release of Information form", `${eaat}Release-of-Information.June-2022-Complete.pdf`],
    "ab-hearing": ["Appeal hearings", "https://www.alberta.ca/aish-appeal-hearing"],
    "ab-adap-hearing": ["ADAP appeal hearings", "https://www.alberta.ca/adap-appeal-hearing"],
    "ab-auth": ["Authorization form", "https://www.alberta.ca/system/files/alss-appeals-secretariat-authorization-form.pdf"],
    "ab-pdd-hearing": ["PDD hearing", "https://www.alberta.ca/pdd-appeal-hearing"],
    "sk-said-law": ["SAID regulations", "https://publications.saskatchewan.ca/api/v1/products/66023/formats/73416/download"],
    "sk-said-manual": ["SAID policy manual", "https://publications.saskatchewan.ca/api/v1/products/28896/formats/35930/download"],
    "mb-procedure": ["Board policy and procedure", "https://www.gov.mb.ca/fs/ssab/policy_procedure.html"],
    "mb-hearing": ["Hearing instructions", "https://www.gov.mb.ca/fs/ssab/hearing-instructions.html"],
    "mb-hab-guide": ["Health Appeal Board hearing guide", "https://www.gov.mb.ca/health/appealboard/guide.html"],
    "mb-hab-rep": ["Representative authorization form", "https://www.gov.mb.ca/health/appealboard/forms/rep_auth.pdf"],
    "sbt-process": ["Appeal and hearing process", "https://tribunalsontario.ca/sbt/appeal-and-hearing-process/"],
    "sbt-adjourn": ["Rescheduling and adjournments", "https://tribunalsontario.ca/documents/sbt/Rescheduling%20of%20Hearings%20and%20Adjournments.html"],
    "sbt-access": ["Accommodation requests", "https://tribunalsontario.ca/en/supports-and-services/request-an-accommodation/"],
    "sbt-rep": ["Representation", "https://tribunalsontario.ca/documents/sbt/PD-SBT_Representation.html"],
    "taq-file": ["Déposer un recours", "https://www.taq.gouv.qc.ca/recours-au-tribunal/deposer-un-recours/comment-deposer-un-recours"],
    "taq-info": ["Renseignements sur l’audience", "https://www.taq.gouv.qc.ca/recours-au-tribunal/audience/renseignements-importants-concernant-votre-audience"],
    "taq-remise": ["Demandes de remise", "https://www.taq.gouv.qc.ca/fileadmin/documents/file/orientations/2025/Orientations_Remise_VF_fevrier2020_20250219.pdf"],
    "taq-mode": ["Mode d’audience", "https://www.taq.gouv.qc.ca/fileadmin/documents/file/orientations/2025/Orientations_institutionnelles_Mode_Final_201124_SAS_20250219.pdf"],
    "nb-annual": ["Appeal board annual report", "https://www2.gnb.ca/content/dam/gnb/Gateways/ABCs/Annual-reports2/2023-2024/SD-FISAB-2023-2024-annual-report-E.pdf"],
    "ns-regs-appeal": ["Appeal regulations", "https://novascotia.ca/just/regulations/regs/esiaappl.htm"],
    "nl-board": ["Appeal board", "https://www.gov.nl.ca/sswb/department/branches/incomesupport/appeal-board/"],
    "pe-appform": ["Applicant Appeal Application", "https://www.princeedwardisland.ca/sites/default/files/publications/applicant_appeal_declaration.pdf"],
  };

  // ---- Federal ----
  const sstBase = {
    body: t("Social Security Tribunal of Canada, General Division – Income Security", "Tribunal de la sécurité sociale du Canada, Division générale – Sécurité du revenu"),
    form: t("Notice of Appeal – Income Security – General Division", "Avis d’appel – Division générale, sécurité du revenu"),
    where: { all: t("Email info.sst-tss@canada.gc.ca, fax 1-855-814-4117, or mail PO Box 9812, Station T, Ottawa ON K1G 6S3. You can also use My SST Portal.", "Courriel : info.sst-tss@canada.gc.ca. Télécopieur : 1-855-814-4117. Poste : CP 9812, succursale T, Ottawa ON K1G 6S3. Ou le portail Mon dossier du TSS.") },
    docs: DOCS, attach: true, hand: t("Social Insurance Number (write by hand)", "Numéro d’assurance sociale (à écrire à la main)"),
    notes: {
      all: [t("There is no fee.", "Il n’y a pas de frais."), withdraw],
      evidence: [t("You do not need to send Service Canada a copy. The Tribunal does that.", "Inutile d’envoyer une copie à Service Canada. Le Tribunal s’en charge.")],
      late: [t("Attach this to your Notice of Appeal form.", "Joignez ceci à votre formulaire d’avis d’appel."), t("It cannot accept an appeal more than one year after you got the reconsideration decision.", "Il ne peut pas accepter un appel plus d’un an après la réception de la décision de réexamen.")],
      access: [t("Interpreters are free. This includes sign language and captioning.", "Les interprètes sont gratuits, y compris en langue des signes et le sous-titrage.")],
      move: [t("If it is very close to your hearing, call too.", "Si l’audience est très proche, appelez aussi."), t("Phone rescheduling needs all four of these:", "Le changement par téléphone exige ces quatre conditions :"), t("It is your first request.", "C’est votre première demande."), t("The date was not set using your availability.", "La date n’a pas été fixée selon vos disponibilités."), t("You ask at least 5 business days before.", "Vous demandez au moins 5 jours ouvrables avant."), t("You can attend within 2 weeks before or after that date.", "Vous êtes libre dans les 2 semaines avant ou après cette date.")],
    },
    src: ["sst-notice", "sst-contact", "sst-prep", "sst-interp", "sst-reps", "sst-acc"],
  };
  const taqBase = {
    body: t("Administrative Tribunal of Québec, social affairs section (Tribunal administratif du Québec)", "Tribunal administratif du Québec, section des affaires sociales"),
    where: { all: t("Email tribunal.administratif@taq.gouv.qc.ca, or mail 500, boul. René-Lévesque Ouest, 21e étage, Montréal H2Z 1W7, or 575, rue Jacques-Parizeau, Québec G1R 5R4. You can also file the appeal online.", "Courriel : tribunal.administratif@taq.gouv.qc.ca. Poste : 500, boul. René-Lévesque Ouest, 21e étage, Montréal H2Z 1W7, ou 575, rue Jacques-Parizeau, Québec G1R 5R4. Le recours peut aussi être déposé en ligne.") },
    docs: ["reasons", "evidence", "late", "move", "access", "notes"], copies: true, agree: true,
    no: { rep: t("In principle, only a lawyer can represent you in these cases.", "En principe, seul un avocat peut vous représenter dans ces dossiers.") },
    notes: {
      all: [t("There is no fee.", "Il n’y a pas de frais."), t("Send a copy of what you write to the other side too.", "Envoyez aussi une copie de vos écrits à l’autre partie."), withdraw],
      reasons: [t("You can write your own letter. Sign it.", "Vous pouvez rédiger votre propre lettre. Signez-la."), t("Attach a copy of the decision.", "Joignez une copie de la décision.")],
      evidence: [t("Send documents at least 15 days before the hearing. Expert reports: 30 days.", "Envoyez les documents au moins 15 jours avant l’audience. Rapport d’expert : 30 jours."), t("Emails, recordings and video: 30 days.", "Courriels, enregistrements et vidéos : 30 jours.")],
      late: [t("Be ready to explain your serious reasons at the start of the hearing.", "Préparez-vous à expliquer vos raisons sérieuses au début de l’audience.")],
      move: [t("Ask at least 45 days before the hearing. Later, say why you could not ask sooner.", "Demandez au moins 45 jours avant l’audience. Sinon, expliquez pourquoi vous n’avez pas pu le faire plus tôt."), t("Agreement from the other side is not enough. The reason must be serious.", "Le consentement ne suffit pas. Le motif doit être sérieux."), t("If you get no answer, go on the set date.", "Sans réponse, présentez-vous à la date prévue.")],
      access: [t("A sign language interpreter is free.", "L’interprète gestuel est gratuit."), t("For another language, you bring and pay your own interpreter.", "Pour une autre langue, vous amenez et payez votre interprète."), t("To change how the hearing is held, write at least 15 days before.", "Pour changer le mode d’audience, écrivez au moins 15 jours avant.")],
    },
    ownInterpreter: true,
    src: ["taq-file", "taq-info", "taq-remise", "taq-mode", "taq-handicap", "taq-depliant"],
  };

  const secretariat = where => t(
    `Email ${where}, fax 780-422-1088, or mail the Appeals Secretariat, 6903 116 Street NW, Edmonton AB T6H 5Z2. Phone 780-427-2709.`,
    `Courriel : ${where}. Télécopieur : 780-422-1088. Poste : Appeals Secretariat, 6903 116 Street NW, Edmonton AB T6H 5Z2. Téléphone : 780-427-2709.`);
  const abRep = t("To have someone act for you, use the signed Authorization form. It needs a witness.", "Pour qu’une personne agisse pour vous, utilisez le formulaire d’autorisation signé, avec témoin.");
  const panel = t("Citizen’s Appeal Panel, care of the Appeals Secretariat", "Comité d’appel des citoyens (Citizen’s Appeal Panel), a/s du secrétariat des appels");
  const support = t("List your support people at least 3 weeks before the hearing.", "Nommez vos personnes de soutien au moins 3 semaines avant l’audience.");
  const abBase = email => ({ body: panel, where: { all: secretariat(email) }, docs: ["evidence", "move", "access", "notes"],
    no: { reasons: firstPage, late: lateFirst, rep: abRep },
    notes: { all: [withdraw], move: [t("Ask as soon as you get the hearing letter.", "Demandez dès que vous recevez la lettre d’audience.")] },
    src: ["ab-contacts", "ab-hearing", "ab-auth"] });
  const childrenAb = late => ({ ...abBase(""), where: { all: t("Email alss.appealssec-pdd-fscd@gov.ab.ca, or phone 780-427-2709.", "Courriel : alss.appealssec-pdd-fscd@gov.ab.ca. Téléphone : 780-427-2709.") }, no: { reasons: firstPage, late, rep: abRep }, src: ["ab-contacts", "ab-fscd-hearing", "ab-pdd-hearing", "ab-auth"],
    notes: { all: [withdraw, t("Hearings are in English.", "Les audiences se déroulent en anglais.")], evidence: [t("Send documents by the deadline in your scheduling letter.", "Envoyez vos documents avant la date indiquée dans votre lettre d’audience.")] } });

  const skBody = t("Regional Appeal Committee", "Comité d’appel régional (Regional Appeal Committee)");
  const skNoDeadline = [noDeadline];
  const sk = (manager, lateLine, src) => ({
    body: skBody, subject: t("Request for a Regional Appeal Committee hearing", "Demande d’audience devant le comité d’appel régional"),
    where: { all: t("Give it to your ministry office. It goes to the committee.", "Remettez-la au bureau du ministère, pour le comité."),
      reasons: t(`Send it to the ${manager[0]} at your ministry office.`, `Envoyez-la à : ${manager[1]}.`),
      move: t("Send it to the chair of the committee. Ask your ministry office how.", "Envoyez-la à la présidence du comité. Demandez comment au bureau du ministère.") },
    to: { reasons: manager, move: t("Chair, Regional Appeal Committee", "Présidence du comité d’appel régional") },
    docs: ["reasons", "evidence", "move", "access", "rep", "notes"], no: { late: lateLine },
    unpublished: ["access"],
    notes: { all: [withdraw], evidence: skNoDeadline, move: [t("A delay cannot be more than 30 days.", "Un report ne peut pas dépasser 30 jours.")] },
    src,
  });

  const mbNo = t("The board needs its release form before someone can act for you.", "La commission exige son formulaire d’autorisation pour qu’une personne agisse pour vous.");
  const sbt = disability => ({
    body: t("Social Benefits Tribunal", "Tribunal de l’aide sociale (Social Benefits Tribunal)"), form: t("Appeal (Form 1)", "Appel (formulaire 1)"), attach: true,
    where: { all: t("Email sbt.registrar@ontario.ca (to the Registrar), fax 416-326-5135, or mail 15 Grosvenor Street, Ground Floor, Toronto ON M7A 2G6.", "Courriel : sbt.registrar@ontario.ca (à la greffe). Télécopieur : 416-326-5135. Poste : 15 Grosvenor Street, Ground Floor, Toronto ON M7A 2G6.") },
    docs: ["reasons", "evidence", "late", "move", "rep", "notes"], copies: true, agree: true,
    no: { access: t("Use the tribunal’s Accommodation Request Form. You can ask for an interpreter on page 1 of Form 1.", "Utilisez le formulaire de demande d’accommodement du tribunal. L’interprète se demande à la page 1 du formulaire 1.") },
    notes: {
      all: [t("Filing is free.", "Le dépôt est gratuit."), t("Send a copy of everything you file to the other side.", "Envoyez à l’autre partie une copie de tout ce que vous déposez."), t("Put your file number and name in the email subject.", "Inscrivez le numéro de dossier et votre nom dans l’objet du courriel."), withdraw],
      reasons: [t("You may be stopped from raising something later if you leave it out.", "Un point omis pourrait ne pas pouvoir être soulevé plus tard."), t("Attach the decision, your review request and the review decision if you got one.", "Joignez la décision, votre demande de révision et la décision de révision si vous en avez une.")],
      evidence: disability
        ? [t("New medical papers: send to the Disability Adjudication Unit and the tribunal, with Form 5, at least 30 days before.", "Nouveaux documents médicaux : au Disability Adjudication Unit et au tribunal, avec le formulaire 5, au moins 30 jours avant."), t("Other documents: at least 20 days before.", "Autres documents : au moins 20 jours avant.")]
        : [t("Send documents at least 20 days before the hearing.", "Envoyez les documents au moins 20 jours avant l’audience.")],
      late: [t("A late request must be filed within one year after the decision became final.", "Un appel tardif doit être déposé au plus tard un an après que la décision est devenue définitive."), t("Say why your appeal has a basis, and why it is late.", "Dites pourquoi votre appel est fondé et pourquoi il est en retard.")],
      move: [t("Ask the other side first.", "Demandez d’abord à l’autre partie."), t("Offer dates within 60 days of the original date.", "Proposez des dates dans les 60 jours de la date prévue."), t("Less than 14 days before the hearing counts as late.", "Moins de 14 jours avant l’audience, la demande est tardive."), t("No new date is given to get more medical evidence.", "Aucun report n’est accordé pour obtenir d’autres preuves médicales."), t("No answer means no.", "Sans réponse, la demande est refusée.")],
    },
    src: ["sbt-rules", "sbt-form1", "sbt-process", "sbt-adjourn", "sbt-access", "sbt-rep"],
  });
  const sbtOdsp = sbt(true), sbtOw = sbt(false);

  const configs = {
    cpp: { ...sstBase, src: [...sstBase.src, "sst-after-cpp", "esdc-cpp-toolkit"] },
    cdb: { ...sstBase, src: [...sstBase.src, "sst-after-cdb"] },
    dtc: {
      body: t("Tax Court of Canada, Registry", "Cour canadienne de l’impôt, greffe"), subject: t("Notice of appeal", "Avis d’appel"),
      where: { all: t("Deliver or mail it to the Registry, 200 Kent Street, Ottawa ON K1A 0M1, or fax 613-957-9034. It can also be filed electronically.", "Remettez-le ou postez-le au greffe, 200, rue Kent, Ottawa ON K1A 0M1, ou télécopiez-le au 613-957-9034. Le dépôt électronique est aussi possible.") },
      docs: ["reasons", "notes"],
      no: Object.fromEntries(["evidence", "late", "move", "access", "rep"].map(doc => [doc, t("For this, check the court’s site or call 613-992-0901.", "Pour cela, consultez le site de la Cour ou appelez le 613-992-0901.")])),
      notes: { all: [t("There is no filing fee.", "Il n’y a pas de frais de dépôt."), t("You can represent yourself, or have a lawyer or anyone else represent you.", "Vous pouvez agir seul ou vous faire représenter par un avocat ou toute autre personne.")],
        reasons: [t("This letter chooses the informal procedure. It has money limits.", "Cette lettre choisit la procédure informelle. Elle a des plafonds."), t("For federal tax and penalties, the limit is $25,000 per assessment.", "Pour l’impôt fédéral et les pénalités, le plafond est de 25 000 $ par cotisation.")] },
      src: ["cra-rc4443"],
    },
    assistance: {
      body: t("Employment and Assistance Appeal Tribunal", "Tribunal d’appel de l’emploi et de l’aide (Employment and Assistance Appeal Tribunal)"),
      form: t("Notice of Appeal (EAAT001)", "Avis d’appel (EAAT001)"), attach: true,
      where: { all: t("Email eaat@eaat.ca, fax 1-877-356-9687, or mail PO Box 9994 Stn Prov Govt, Victoria BC V8W 9R7.", "Courriel : eaat@eaat.ca. Télécopieur : 1-877-356-9687. Poste : PO Box 9994 Stn Prov Govt, Victoria BC V8W 9R7.") },
      docs: ["reasons", "evidence", "late", "access", "notes"],
      no: { move: t("Use the tribunal’s Appeal Adjournment Request form, more than one business day before the hearing.", "Utilisez le formulaire Appeal Adjournment Request, plus d’un jour ouvrable avant l’audience."), rep: t("Use the tribunal’s Release of Information form.", "Utilisez le formulaire Release of Information du tribunal.") },
      notes: { all: [withdraw, t("If you miss the hearing, it may go ahead without you.", "Si vous manquez l’audience, elle peut avoir lieu sans vous.")],
        evidence: [t("Send documents at least 3 business days before the hearing.", "Envoyez les documents au moins 3 jours ouvrables avant l’audience.")],
        late: [t("The tribunal chair may extend the time for special circumstances.", "La présidence peut prolonger le délai en cas de circonstances spéciales."), t("The tribunal’s own page says a late appeal is lost. Send this at once.", "La page du tribunal dit qu’un appel tardif est perdu. Envoyez ceci tout de suite.")],
        access: [t("You can also ask on the Notice of Appeal.", "Vous pouvez aussi le demander sur l’avis d’appel."), t("An observer needs the other side’s permission.", "Un observateur doit avoir la permission de l’autre partie.")] },
      src: ["eaat-noa", "eaat-practice", "bc-ea-reg", "eaat-home", "eaat-interp", "eaat-adjourn", "eaat-release"],
    },
    "aish-adap": { ...abBase("alss.appeals@gov.ab.ca"), docs: ["move", "access", "notes"],
      no: { reasons: firstPage, late: lateFirst, evidence: t("The panel cannot look at new information. You may have to withdraw and give it to the program. Ask first.", "Le comité ne peut pas examiner de nouveaux renseignements. Vous pourriez devoir vous désister et les remettre au programme. Demandez d’abord."), rep: abRep },
      notes: { all: [withdraw], access: [support], move: [t("Ask as soon as you get the hearing letter.", "Demandez dès que vous recevez la lettre d’audience.")] },
      onlyFor: { adap: t("ADAP medical appeals go to the Medical Appeal Panel. It usually decides on documents only.", "Les appels médicaux du PADA vont au comité d’appel médical, qui décide généralement sur dossier.") },
      src: ["ab-aishm-limits", "ab-adap-appeal", "ab-adap-hearing", "ab-contacts", "ab-hearing", "ab-auth"] },
    "income-support": { ...abBase("alss.appeals@gov.ab.ca"), notes: { all: [withdraw], access: [support], move: [t("Ask as soon as you get the hearing letter.", "Demandez dès que vous recevez la lettre d’audience.")] }, src: ["ab-contacts", "ab-ies-hearing", "ab-hearing", "ab-auth"] },
    fscd: childrenAb(t("Late appeals: no extensions are allowed.", "Appel en retard : aucune prolongation n’est permise.")), pdd: childrenAb(lateFirst),
    said: (() => {
      const cfg = sk(t("Manager, SAID regional office", "Direction du bureau régional du SAID"), t("The SAID manual says a late appeal cannot go ahead. Send it now and ask.", "Le manuel du SAID dit qu’un appel tardif ne peut pas être entendu. Envoyez-le maintenant et demandez."), ["sk-said-law", "sk-said-manual"]);
      cfg.notes.all = [t("A disability assessment goes to an adjudicator instead.", "Une évaluation du handicap va plutôt à un arbitre."), withdraw];
      cfg.notes.evidence = [t("You can send written evidence by fax or through the regional office.", "Vous pouvez envoyer des preuves écrites par télécopieur ou par le bureau régional."), noDeadline];
      return cfg;
    })(),
    sis: sk(t("Manager, Service Delivery", "Direction de la prestation des services"), t("No extension is published. Send your appeal now and ask.", "Aucune prolongation n’est publiée. Envoyez votre appel maintenant et demandez."), ["sk-sis-reg", "sk-sis-manual", "sk-said-manual"]),
    ssab: {
      body: t("Social Services Appeal Board", "Commission d’appel des services sociaux (Social Services Appeal Board)"),
      where: { all: t("Email ssab@gov.mb.ca, fax 204-945-1736, or mail 7th Floor, 175 Hargrave Street, Winnipeg MB R3C 3R8.", "Courriel : ssab@gov.mb.ca. Télécopieur : 204-945-1736. Poste : 7th Floor, 175 Hargrave Street, Winnipeg MB R3C 3R8.") },
      docs: ["evidence", "move", "access", "notes"], no: { reasons: firstPage, late: lateFirst, rep: mbNo },
      first: t("Call 204-945-3003 at least 2 working days before to confirm you are coming, or the appeal is dismissed.", "Appelez le 204-945-3003 au moins 2 jours ouvrables avant pour confirmer votre présence, sinon l’appel est rejeté."),
      notes: { all: [t("You can only speak to issues you raised.", "Vous ne pouvez parler que des points soulevés dans votre appel."), withdraw],
        evidence: [t("Send documents early. Material on the day is usually not allowed.", "Envoyez vos documents tôt. Le jour même, ils sont généralement refusés.")],
        move: [t("Ask as soon as you can. Same-day requests are normally refused.", "Demandez le plus tôt possible. Le jour même, c’est normalement refusé.")],
        access: [t("For an interpreter, call 204-945-3003 as soon as you can.", "Pour un interprète, appelez le 204-945-3003 dès que possible.")] },
      src: ["mb-hearing", "mb-procedure", "mb-ssab", "mb-ssab-act"],
    },
    "mb-home": {
      body: t("Manitoba Health Appeal Board", "Commission d’appel de la santé du Manitoba (Manitoba Health Appeal Board)"),
      where: { all: t("Email appeals@gov.mb.ca, fax 204-948-2024, or mail 102 - 500 Portage Avenue, Winnipeg MB R3C 3X1.", "Courriel : appeals@gov.mb.ca. Télécopieur : 204-948-2024. Poste : 102 - 500 Portage Avenue, Winnipeg MB R3C 3X1.") },
      docs: ["evidence", "late", "move", "access", "notes"],
      no: { reasons: firstPage, rep: t("Use the board’s Representative Authorization form. It needs a witness.", "Utilisez le formulaire d’autorisation de représentant de la commission, avec témoin.") },
      notes: { all: [withdraw], evidence: [t("Send documents by the filing date the board gives you.", "Envoyez les documents avant la date fixée par la commission.")],
        late: [t("The other side may agree or object. A panel decides.", "L’autre partie peut accepter ou s’opposer. Un comité décide.")],
        access: [t("Ask for an interpreter in writing before a date is set. The board pays.", "Demandez un interprète par écrit avant la fixation de la date. La commission paie.")] },
      src: ["mb-hab-guide", "mb-mhab-faq", "mb-hsia", "mb-hab-rep"],
    },
    odsp: sbtOdsp, ow: sbtOw,
    aide: { ...taqBase, subject: t("Request to the tribunal (requête)", "Requête introductive d’un recours"), notes: { ...taqBase.notes, reasons: [...taqBase.notes.reasons, t("If your aid was stopped or cut, you can ask the tribunal to pause the cut in urgent or serious cases. You may have to repay it.", "Si votre aide est annulée ou réduite, vous pouvez demander au Tribunal de suspendre la décision en cas d’urgence ou de conséquences graves. Vous pourriez devoir rembourser.")] }, src: [...taqBase.src, "taq-suspension"] },
    enfant: { ...taqBase, subject: t("Request to the tribunal (requête)", "Requête introductive d’un recours") },
    rente: { ...taqBase, subject: t("Request to the tribunal (requête)", "Requête introductive d’un recours") },
    ramq: { ...taqBase, subject: t("Request to the tribunal (requête)", "Requête introductive d’un recours") },
    "nb-assistance": {
      body: t("Family Income Security Appeal Board", "Commission d’appel en matière de sécurité du revenu familial (Family Income Security Appeal Board)"),
      form: t("Notice of Appeal", "Avis d’appel"), attach: true,
      where: { all: t("Send it to the address on your Notice of Appeal. Board: 1-844-973-0497, FISAB-CASRF@GNB.CA.", "Envoyez-le à l’adresse indiquée sur votre avis d’appel. Commission : 1-844-973-0497, FISAB-CASRF@GNB.CA.") },
      docs: ["reasons", "access", "notes"], unpublished: ["access"],
      no: { evidence: t("Bring your documents to the hearing.", "Apportez vos documents à l’audience."),
        ...Object.fromEntries(["late", "move", "rep"].map(doc => [doc, t("Not published. Call the board at 1-844-973-0497.", "Non publié. Appelez la commission au 1-844-973-0497.")])) },
      notes: { access: [t("If you speak another language, you may bring your own interpreter.", "Si vous parlez une autre langue, vous pouvez amener votre interprète.")] },
      src: ["nb-reg", "nb-guide", "nb-annual"],
    },
    "ns-review": {
      body: t("Nova Scotia Assistance Appeal Board", "Commission d’appel de l’aide de la Nouvelle-Écosse (Assistance Appeal Board)"),
      form: t("the signed decision review letter", "lettre de révision signée"), attach: true,
      where: { all: t("Return it with your review letter: by mail, to your local office, or scanned to DecisionReview@novascotia.ca.", "Retournez-le avec la lettre de révision : par la poste, au bureau local, ou numérisé à DecisionReview@novascotia.ca."),
        evidence: t("Bring copies to the hearing. To send them sooner, ask your caseworker.", "Apportez des copies à l’audience. Pour les envoyer avant, demandez à votre intervenant."),
        move: t("Send it to the Appeals Unit through your caseworker, or call 1-833-424-5124.", "Envoyez-la à l’unité des appels par votre intervenant, ou appelez le 1-833-424-5124."),
        access: t("Give it to your caseworker or care coordinator before the hearing.", "Remettez-la à votre intervenant ou coordonnateur avant l’audience.") },
      to: { access: t("My caseworker or care coordinator", "Mon intervenant ou coordonnateur") },
      docs: ["reasons", "evidence", "move", "access", "notes"],
      no: { late: t("After the deadline, the case is closed.", "Après le délai, le dossier est fermé."), rep: t("Use the Consent for 3rd Party Representation form in the appeal guide.", "Utilisez le formulaire de consentement à la représentation dans le guide d’appel.") },
      notes: { reasons: [t("Tick the appeal hearing box on the review letter. Sign and return it.", "Cochez la case demandant une audience sur la lettre de révision. Signez-la et retournez-la.")], all: [t("You can attend by phone.", "Vous pouvez participer par téléphone."), t("A withdrawn appeal cannot be reopened.", "Un appel retiré ne peut pas être rouvert."), withdraw], evidence: [noDeadline] },
      src: ["ns-ia-appeal", "ns-dsp-new", "ns-regs-appeal", "ns-esia-manual"],
    },
    "pe-board": {
      body: t("Social Programs Appeal Board", "Commission d’appel des programmes sociaux (Social Programs Appeal Board)"),
      where: { all: t("Email SPappeals@gov.pe.ca, or mail the Chairperson c/o Administrative Assistant, 161 St. Peters Road, Suite 206, Charlottetown PE C1A 7N8.", "Courriel : SPappeals@gov.pe.ca. Poste : Chairperson c/o Administrative Assistant, 161 St. Peters Road, Suite 206, Charlottetown PE C1A 7N8.") },
      docs: ["evidence", "move", "access", "notes"], unpublished: ["evidence", "move", "access"],
      no: { reasons: firstPage, late: t("Late appeals: nothing is published. Ask the board at SPappeals@gov.pe.ca.", "Appel tardif : rien n’est publié. Demandez à la commission à SPappeals@gov.pe.ca."), rep: t("A representative form is not published. Ask the board at SPappeals@gov.pe.ca.", "Aucun formulaire de représentant n’est publié. Demandez à la commission à SPappeals@gov.pe.ca.") },
      notes: { all: [t("If you do not attend, the appeal is dismissed.", "Si vous ne vous présentez pas, l’appel est rejeté."), t("List every reason. Only those raised are decided.", "Nommez chaque motif. Seuls les motifs soulevés sont tranchés."), withdraw], evidence: [noDeadline] },
      src: ["pe-sa-regs", "pe-appform"],
    },
    "nl-income": {
      body: t("Income and Employment Support Appeal Board", "Commission d’appel du soutien au revenu et à l’emploi (Income and Employment Support Appeal Board)"),
      form: t("Application for Appeal (14-858)", "Demande d’appel (14-858)"), attach: true,
      where: { all: t("Email IESABAppeal@gov.nl.ca, fax 709-729-6382, or mail the Executive Secretary, P.O. Box 8700, St. John’s NL A1B 4J6. Phone 709-729-2479.", "Courriel : IESABAppeal@gov.nl.ca. Télécopieur : 709-729-6382. Poste : Executive Secretary, P.O. Box 8700, St. John’s NL A1B 4J6. Téléphone : 709-729-2479.") },
      docs: ["reasons", "evidence", "move", "access", "rep", "notes"], unpublished: ["evidence", "access"],
      no: { late: t("Late appeals are not considered.", "Les appels tardifs ne sont pas examinés.") },
      notes: { evidence: [noDeadline], move: [t("Ask in writing with reasons. If it is urgent, call the Executive Secretary too.", "Demandez par écrit avec vos raisons. En cas d’urgence, appelez aussi le secrétaire.")] },
      src: ["nl-appeal", "nl-appform-2025", "nl-act", "nl-board"],
    },
  };
  // In these routes the first letter already went to this tribunal, so its dates carry over.
  const oneStage = new Set(["aish-adap", "income-support", "fscd", "pdd", "ssab", "mb-home", "pe-board"]);

  const configFor = id => configs[appeals.byId[id]?.key];
  const docsFor = id => configFor(id)?.docs || [];
  const docName = (doc, lang) => pick(names[doc], lang);
  const sources = id => (configFor(id)?.src || []).map(key => ({ label: (extra[key] || page(key))[0], url: (extra[key] || page(key))[1] }));
  const where = (id, doc, lang) => doc === "notes" ? "" : pick(configFor(id).where[doc] || configFor(id).where.all, lang);
  const formName = (id, doc, lang) => {
    const cfg = configFor(id);
    return cfg.form && (doc === "reasons" || doc === "late") ? pick(cfg.form, lang) : "";
  };

  function notes(id, doc, lang = "en") {
    const cfg = configFor(id);
    const route = appeals.byId[id];
    const say = pair => pick(pair, lang);
    const step = oneStage.has(route.key) ? route.first : route.next;
    const result = { first: cfg.first ? say(cfg.first) : "", deadline: ["reasons", "late"].includes(doc) ? step.deadline : "", lines: [], more: [], refused: [] };
    const add = list => result.lines.push(...(list || []).map(say));
    if (cfg.unpublished?.includes(doc)) add([asked]);
    if (route.key === "cpp" || route.key === "cdb") {
      if (doc === "evidence") add([id === "cpp-disability" ? t("Documents are usually due within 8 months of filing. Ask if you need longer.", "Les documents sont habituellement attendus dans les 8 mois. Demandez plus de temps au besoin.")
        : id === "cdb-adult" ? t("Documents are usually due within 3 months of filing. Ask if you need longer.", "Les documents sont habituellement attendus dans les 3 mois. Demandez plus de temps au besoin.")
          : t("The Tribunal tells you when documents are due. Ask if you need longer.", "Le Tribunal indique la date limite des documents. Demandez plus de temps au besoin.")]);
    }
    add(cfg.notes[doc]);
    if (doc !== "notes" && ["odsp", "ow"].includes(route.key)) add([appeals.sbtCutoff]);
    // Fees matter when filing; sending rules do not apply to private hearing notes.
    const all = cfg.notes.all || [];
    add(all.filter(pair => pair !== withdraw && !(/fee|is free/.test(pair[0]) && doc !== "reasons") && !(doc === "notes" && /^(Send a copy|Put your file)/.test(pair[0]))));
    if (cfg.onlyFor?.[id]) add([cfg.onlyFor[id]]);
    result.more = [...(all.includes(withdraw) ? [withdraw] : []), ...(cfg.more?.[doc] || [])].map(say);
    result.refused = Object.entries(cfg.no || {}).map(([key, pair]) => ({ doc: key, name: docName(key, lang), why: say(pair) }));
    return result;
  }

  const who = ["self", "person", "relationship", "name", "address", "phone", "email"];
  const reasons = ["r1", "r2", "r3", "r4", "r5"];
  const supports = ["interpreter", "sign", "captions", "wheelchair", "breaks", "remote", "support", "other"];
  const details = { interpreter: "interpreterLang", sign: "signLang", other: "accDetail" };
  function fieldsFor(id, doc) {
    const cfg = configFor(id);
    const key = appeals.byId[id].key;
    const dtc = key === "dtc";
    if (doc === "notes") return ["self", "person", "relationship", "name", "file", "decision", ...reasons, "badDay", "missed", "notesDocs", "asking", "questions"];
    const copy = cfg.copies ? ["copyTo", "copySent"] : [];
    const body = {
      reasons: dtc ? ["decision", "facts", ...reasons, "sending", "informal"] : ["decision", "received", "decided", ...reasons, "daily", "asking", "sending"],
      evidence: ["docs", "shows", ...copy],
      late: ["decision", "received", "delay", "stopped", "helpFrom", ...(key === "odsp" || key === "ow" ? ["grounds", "confirmLimit"] : [])],
      move: ["hearing", "why", "dates", ...(cfg.agree ? ["agree", "told", "moveCopyTo", "moveCopySent"] : [])],
      access: ["hearing", ...supports.flatMap(s => details[s] ? [s, details[s]] : [s])],
      rep: ["repName", "repRel", "repContact", "repCan"],
    }[doc];
    return [...who, "file", ...body];
  }
  // Private notes may start from this case, but never feed outgoing papers.
  function values(id, doc, draft) {
    const route = appeals.byId[id];
    const carried = { r1: "reasons", daily: "daily", badDay: "daily", ...(oneStage.has(route.key) ? { decision: "decision", received: "received" } : {}) };
    return Object.fromEntries(fieldsFor(id, doc).map(field => {
      const own = draft.fields[fieldKey(id, field, doc)];
      const paper = draft.fields[fieldKey(id, field)];
      const first = carried[field] && draft.fields[letter.fieldKey(route, carried[field], id)];
      return [field, own ?? paper ?? first ?? ""];
    }));
  }

  const access = {
    interpreter: t("An interpreter", "Un interprète"), sign: t("A sign language interpreter", "Un interprète en langue des signes"),
    captions: t("Captioning", "Le sous-titrage"), wheelchair: t("Wheelchair access", "Un accès en fauteuil roulant"), breaks: t("Breaks", "Des pauses"),
    remote: t("To take part by phone or video instead", "Participer plutôt par téléphone ou par vidéo"), support: t("To bring a support person", "Être accompagné d’une personne de soutien"), other: t("Other", "Autre"),
  };
  const agreement = {
    yes: t("The other side agrees to a new date.", "L’autre partie consent à une nouvelle date."),
    no: t("The other side does not agree to a new date.", "L’autre partie ne consent pas à une nouvelle date."),
    none: t("I asked the other side and have no answer.", "J’ai demandé à l’autre partie et je n’ai pas de réponse."),
  };

  function build(id, doc, catalogue, fields, lang, today) {
    const cfg = configFor(id);
    const route = appeals.byId[id];
    const key = route.key;
    const say = (en, fr) => lang === "fr" ? fr : en;
    const colon = say(": ", " : ");
    const line = (label, value) => value ? `${label}${colon}${value}` : "";
    const date = iso => dateText(iso, lang);
    const f = Object.fromEntries(Object.entries(fields).filter(([, v]) => v && v.trim()));
    const missing = [];
    const need = (field, placeholder) => {
      if (f[field] && !["confirmLimit", "informal"].includes(field)) return f[field];
      missing.push(field);
      return `[${placeholder}]`;
    };
    const when = (field, placeholder) => f[field] ? date(f[field]) : `[${missing.push(field) && placeholder}]`;
    const blank = "________________";
    const writer = need("name", say("your name", "votre nom"));
    const person = f.self === "no" && need("person", say("their name", "son nom"));
    const program = programName(id, catalogue, lang);
    const numbered = list => list.map((item, i) => `${i + 1}. ${item}`).join("\n");
    const rows = text => (text || "").split("\n").filter(s => s.trim());
    const part = (title, value) => value ? `${title}${say(":", " :")}\n${value}` : "";
    const why = reasons.map(r => f[r]).filter(Boolean);
    const body = pick(cfg.to?.[doc] || cfg.body, lang);
    const decision = f.decision ? date(f.decision) : "";

    if (doc === "notes") {
      const or = value => value || blank;
      const text = [
        lines(docName(doc, lang).toUpperCase(), say("For you. Do not send.", "Pour vous. Ne pas envoyer."), line(say("File number", "Numéro de dossier"), f.file)),
        part(say("Who I am and what I am appealing", "Qui je suis et ce que je conteste"), lines(writer, person && say(`I am helping ${person}.`, `J’aide ${person}.`), program, line(say("Decision date", "Date de la décision"), or(decision)), pick(cfg.body, lang))),
        part(say("My main reasons", "Mes principaux motifs"), why.length ? numbered(why) : blank),
        part(say("An ordinary bad day", "Une mauvaise journée ordinaire"), or(f.badDay)),
        part(say("What the decision missed", "Ce que la décision a oublié"), or(f.missed)),
        part(say("My documents to point to", "Les documents à montrer"), or(rows(f.notesDocs).map(s => `• ${s}`).join("\n"))),
        part(say("What I want", "Ce que je demande"), or(f.asking)),
        part(say("Questions to ask", "Questions à poser"), or(f.questions)),
        say("Ask for a break if you need one.", "Demandez une pause au besoin."),
      ].join("\n\n");
      return { text, missing };
    }

    const contact = key === "dtc" ? lines(need("address", say("mailing address", "adresse postale")), need("phone", say("phone number", "téléphone")), f.email)
      : lines(f.address, f.phone, f.email) || need("address", say("contact information", "coordonnées"));
    const subject = doc === "reasons" ? pick(cfg.subject || names.reasons, lang) : {
      evidence: say("More documents for my appeal", "Documents supplémentaires pour mon appel"),
      late: say("Request for more time to appeal", "Demande de prolongation du délai d’appel"),
      move: say("Request to move my hearing", "Demande de remise de l’audience"),
      access: say("Request for support at my hearing", "Demande de mesures d’adaptation à l’audience"),
      rep: say("My representative", "Mon représentant ou ma représentante"),
    }[doc];
    const decisionDate = doc === "reasons" ? line(say("Decision date", "Date de la décision"), when("decision", say("date on the decision", "date de la décision")))
      : line(say("Decision date", "Date de la décision"), decision);
    const head = lines(writer, contact, date(today), line(say("To", "Destinataire"), body), line(say("Subject", "Objet"), `${subject}${say(", ", ", ")}${program}`),
      line(say("Tribunal file number", "Numéro de dossier au tribunal"), f.file), decisionDate,
      cfg.hand && (doc === "reasons" || doc === "late") && line(pick(cfg.hand, lang), blank));
    const behalf = f.self === "no" && lines(say(`I am writing for ${person}.`, `J’écris pour ${person}.`), f.relationship && say(`My relationship to them: ${f.relationship}`, `Mon lien avec cette personne : ${f.relationship}`));
    const got = f.received && say(`I got the decision on ${date(f.received)}.`, `J’ai reçu la décision le ${date(f.received)}.`);
    const inWriting = say("Please answer me in writing.", "Veuillez me répondre par écrit.");
    const recipient = doc === "move" ? f.moveCopyTo : f.copyTo;
    const sent = doc === "move" ? f.moveCopySent : f.copySent;
    const copy = cfg.copies && ["evidence", "move"].includes(doc) && sent === "1" && line(say("I have sent a copy to", "J’ai envoyé une copie à"), recipient);

    let middle;
    if (doc === "reasons") {
      const dtc = key === "dtc";
      const opening = dtc ? say("I am appealing the Canada Revenue Agency notice dated above.", "Je fais appel de l’avis de l’Agence du revenu du Canada daté ci-dessus.")
        : key === "said" || key === "sis" ? say("I am asking for a Regional Appeal Committee hearing about this decision.", "Je demande une audience devant le comité d’appel régional sur cette décision.")
          : say("I am appealing this decision.", "Je conteste cette décision.");
      middle = [lines(opening, got),
        dtc ? part(say("Facts", "Les faits"), need("facts", say("what happened", "ce qui s’est passé"))) : part(say("What was decided", "Ce qui a été décidé"), need("decided", say("what the decision said", "le contenu de la décision"))),
        part(say("My reasons", "Mes motifs"), why.length ? numbered(why) : `1. ${need("r1", say("what they got wrong or missed", "erreur ou oubli"))}`),
        !dtc && part(f.self === "no" ? say("How their disability affects them day to day", "Les effets du handicap de cette personne au quotidien") : say("How my disability affects me day to day", "Les effets de mon handicap au quotidien"), f.daily),
        !dtc && part(say("What I am asking for", "Ce que je demande"), need("asking", say("what you want changed", "le changement demandé"))),
        part(say("What I am sending", "Ce que je joins"), rows(f.sending).map(s => `• ${s}`).join("\n")),
        dtc && (f.informal === "1" ? say("I choose the informal procedure.", "Je choisis la procédure informelle.")
          : need("informal", say("choose a procedure before filing", "choisir une procédure avant le dépôt")))];
    } else if (doc === "evidence") {
      const list = rows(f.docs);
      middle = [part(say("Documents for my appeal", "Documents pour mon appel"), numbered(list.length ? list : [need("docs", say("name of the document", "nom du document"))])),
        part(say("What they show", "Ce qu’ils montrent"), f.shows), say("Please add these to my file.", "Veuillez les ajouter à mon dossier.")];
    } else if (doc === "late") {
      middle = [lines(say("Please accept my appeal after the time limit.", "Veuillez accepter mon appel après le délai."), got || `${say("I got the decision on", "J’ai reçu la décision le")} [${missing.push("received") && say("date", "date")}].`),
        key === "assistance" && say("I am asking the chair to extend the time because of special circumstances.", "Je demande à la présidence de prolonger le délai en raison de circonstances spéciales."),
        part(say("Why my appeal is late", "Pourquoi mon appel est en retard"), need("delay", say("why it is late", "la raison du retard"))),
        part(say("What stopped me", "Ce qui m’en a empêché"), f.stopped),
        f.helpFrom && say(`I started to get help on ${date(f.helpFrom)}.`, `J’ai commencé à recevoir de l’aide le ${date(f.helpFrom)}.`),
        part(say("Why I think the decision is wrong", "Pourquoi je crois que la décision est erronée"), f.grounds),
        (key === "odsp" || key === "ow") && (f.confirmLimit === "1"
          ? say("I confirm that Form 1 was filed within one year after the Administrator’s or Director’s decision became final.", "Je confirme que le formulaire 1 a été déposé dans l’année suivant la date où la décision de l’administrateur ou du directeur est devenue définitive.")
          : need("confirmLimit", say("confirm when Form 1 was filed", "confirmer la date du dépôt du formulaire 1")))];
    } else if (doc === "move") {
      middle = [say(`My hearing is set for ${when("hearing", "date of the hearing")}.`, `Mon audience est prévue le ${f.hearing ? date(f.hearing) : "[date de l’audience]"}.`),
        say("Please move it to another date.", "Veuillez la reporter à une autre date."),
        part(say("Why I cannot attend", "Pourquoi je ne peux pas y être"), need("why", say("your reason", "votre raison"))),
        part(say("Dates I can attend", "Dates où je suis disponible"), need("dates", say("dates that work", "dates possibles"))),
        agreement[f.agree] && pick(agreement[f.agree], lang),
        f.agree !== "unasked" && part(say("When and how I told them", "Quand et comment je les ai avisés"), f.told), inWriting];
    } else if (doc === "access") {
      const chosen = supports.filter(s => f[s]);
      if (!chosen.length) missing.push("interpreter");
      const items = chosen.map(s => {
        const label = s === "interpreter" && cfg.ownInterpreter ? say("I will bring my own interpreter", "Je viendrai avec mon interprète") : pick(access[s], lang);
        return `• ${label}${details[s] && f[details[s]] ? `${colon}${f[details[s]]}` : ""}`;
      }).join("\n");
      middle = [f.hearing && say(`My hearing is set for ${date(f.hearing)}.`, `Mon audience est prévue le ${date(f.hearing)}.`),
        part(say("For my hearing, I ask for", "Pour mon audience, je demande"), items || `• [${say("what you need", "ce dont vous avez besoin")}]`), inWriting];
    } else {
      middle = [say("I want this person to act for me in my appeal.", "Je souhaite que cette personne agisse pour moi dans mon appel."),
        lines(line(say("Name", "Nom"), need("repName", say("their name", "son nom"))), line(say("Relationship", "Lien"), f.repRel), line(say("Contact", "Coordonnées"), f.repContact)),
        part(say("What they may do", "Ce que cette personne peut faire"), need("repCan", say("what they may do", "ses pouvoirs"))), inWriting];
    }
    const form = formName(id, doc, lang);
    const closing = form ? line(say("Attached to", "Joint à"), form) : say("Sincerely,", "Salutations distinguées,");
    const sign = lines(line("Signature", "________________________"), writer, line("Date", blank),
      doc === "rep" && person && line(say(`Signature of ${person}`, `Signature de ${person}`), "________________________"));
    return { text: [head, behalf, ...middle, copy, closing, sign].filter(Boolean).join("\n\n"), missing };
  }

  return { DOCS, configs, extra, oneStage, supports, details, docsFor, docName, sources, where, formName, notes, fieldsFor, fieldKey, values, build };
});
