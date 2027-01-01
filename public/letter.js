/* Letter templates and tab draft schema. No storage, document or navigation here. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory(require("./appeals.js"));
  else root.AbilityFinderLetter = factory(root.AbilityFinderAppeals);
})(typeof globalThis !== "undefined" ? globalThis : this, function (appeals) {
  "use strict";
  const names = {
    "ei-sickness": ["EI sickness benefits","Prestations de maladie de l’assurance-emploi"],
    "ei-caregiving": ["EI caregiving benefits","Prestations pour proches aidants de l’assurance-emploi"],
    "oas-gis": ["Old Age Security and Guaranteed Income Supplement","Sécurité de la vieillesse et Supplément de revenu garanti"],
    "nihb": ["Non-Insured Health Benefits","Services de santé non assurés"],
    "jordans-principle": ["Jordan's Principle","Principe de Jordan"],
    dtc: ["Disability Tax Credit", "Crédit d’impôt pour personnes handicapées"],
    "cpp-disability": ["Canada Pension Plan disability benefit", "Prestation d’invalidité du Régime de pensions du Canada"],
    "cpp-childrens-benefit": ["Canada Pension Plan children’s benefit", "Prestation d’enfant du Régime de pensions du Canada"],
    "cdb-adult": ["Canada Disability Benefit", "Prestation canadienne pour les personnes handicapées"],
  };
  const pick = (pair, lang) => typeof pair === "string" ? pair : pair[lang === "fr" ? 1 : 0];
  function programName(id, catalogue, lang) {
    return names[id] ? pick(names[id], lang) : catalogue.replace(/\s+—.*$/, "").replace(/\s+\([^()]*\)$/, "");
  }
  const reconsider = ["reconsideration", "révision"];
  const review = ["review", "révision"];
  const internal = ["internal review", "révision interne"];
  const appeal = ["appeal", "appel"];
  const client = ["Social Insurance Number or Client Identification Number", "Numéro d’assurance sociale ou numéro de client"];
  const alberta = { request: ["Notice of appeal", "Avis d’appel"], to: "Appeals Secretariat", needs: ["toldDate"], must: ["received"], copy: true };
  const ontario = { request: internal, to: ["The office that sent the decision", "Le bureau qui a envoyé la décision"], needs: ["dob"], number: ["Member ID number", "Numéro de membre"] };
  const table = {
    "ei-special": {"request":["reconsideration","révision"],"form":"INS5210"},
    "oas": {"request":["reconsideration","révision"],"to":"Service Canada"},
    "nihb": {"request":["appeal","appel"],"to":["NIHB program","Programme des SSNA"]},
    "jordan": {"request":["appeal","appel"],"to":["Regional focal point","Point de contact régional"]},
    dtc: { request: ["Notice of objection", "Avis d’opposition"], to: ["Chief of Appeals, Canada Revenue Agency", "Chef des Appels, Agence du revenu du Canada"], hand: ["Social Insurance Number", "Numéro d’assurance sociale"], needs: ["taxYears"], copy: true },
    cpp: { request: reconsider, to: "Service Canada", hand: client },
    cdb: { request: reconsider, form: "CDB0006" },
    "aish-adap": alberta,
    "income-support": alberta,
    fscd: { request: appeal, form: "FSCD Notice of Appeal (AAS13358)", needs: ["toldDate"], noLate: true },
    pdd: { request: appeal, form: "PDD Notice of Appeal (PDD0021)", needs: ["toldDate"] },
    aadl: { request: ["review of my share of the cost", "révision de ma part des frais"], form: "AADL0993" },
    assistance: { request: reconsider, form: "HR0100" },
    said: { request: reconsider, to: ["Manager, SAID regional office", "Direction du bureau régional du SAID"] },
    sis: { request: reconsider, to: ["Manager, Service Delivery", "Direction de la prestation des services"] },
    ssab: { request: appeal, to: ["Social Services Appeal Board", "Commission d’appel des services sociaux"] },
    "mb-home": { request: appeal, form: ["Home care Notice of Appeal", "Avis d’appel des soins à domicile"] },
    odsp: ontario, ow: ontario,
    devices: { request: appeal, to: ["Assistive Devices Program", "Programme d’appareils et accessoires fonctionnels"], hand: ["Health card number", "Numéro de carte Santé"] },
    ssah: { request: ["first level review", "révision de premier niveau"], to: ["Regional Office Director, Ministry of Children, Community and Social Services", "Direction du bureau régional, ministère des Services à l’enfance et des Services sociaux et communautaires"] },
    "autism-review": { request: review, form: ["the Independent Review Office’s form", "formulaire du Bureau de l’examen indépendant"], noLate: true },
    aide: { request: review, form: ["form 0023", "formulaire 0023"] },
    enfant: { request: review, to: "Retraite Québec" },
    rente: { request: review, to: "Direction de la révision, Retraite Québec, Case postale 5200, Québec (Québec) G1K 7S9", hand: client },
    ramq: { request: review, to: "Régie de l’assurance maladie du Québec" },
    "nb-assistance": { request: review, form: ["Request for Review form", "formulaire de demande de révision"] },
    "ns-review": { request: ["decision review", "révision de la décision"], to: "Income Assistance / Disability Support Program office", needs: ["dob", "caseworker"], number: ["Case number", "Numéro de dossier"] },
    "pe-board": { request: appeal, form: ["Applicant Appeal Application form", "formulaire « Applicant Appeal Application »"] },
    "nl-income": { request: internal, form: ["form 14-859", "formulaire 14-859"] },
    "yt-sa": { request: review, must: ["received"], to: "Executive Secretary, Social Assistance Review Committee" },
    "yt-housing": { request: appeal, must: ["received"], to: "Director of the program, Yukon Housing Corporation" },
    "nt-ia": { request: appeal, must: ["received"], form: ["Form O, Application to Appeal", "formulaire O"] },
    "nt-ehb": { request: appeal, must: ["received"], form: ["Extended Health Benefits Appeal Request Form", "formulaire de demande d’appel"] },
    "nt-travel": { request: appeal, form: ["Medical Travel Appeal Request Form", "formulaire de demande d’appel"] },
    "nt-housing": { request: appeal, must: ["received"], to: "Local Housing Organization or District Office that made the decision" },
    "nt-sfa": { request: internal, needs: ["toldDate"], form: ["Form C, Request for Appeal", "formulaire C"] },
    "nt-heat": { request: appeal, to: "Registrar of Appeals, Education, Culture and Employment" },
    "nu-ia": { request: appeal, form: ["Income Assistance Appeal Form", "formulaire d’appel"] },
  };
  function options(route, lang) {
    const data = route.kind === "ask" ? { request: ["How to appeal", "Comment faire appel"] } : table[route.key];
    const result = { needs: [], must: [], number: ["File number", "Numéro de dossier"], ...data };
    for (const key of ["request", "number", "to", "form", "hand"]) if (result[key]) result[key] = pick(result[key], lang);
    return result;
  }
  const personal = ["name", "self", "person", "relationship", "address", "phone", "email", "dob"];
  const common = ["number", "decision", "received", "event", "other", "reasons", "daily", "files", "late"];
  function fieldsFor(route) {
    const cfg = options(route, "en");
    return [...personal.filter(key => key !== "dob"), ...common, ...cfg.needs, ...(cfg.noLate ? [] : ["delay"])];
  }
  const shared = ["name", "address", "phone", "email"];
  const fieldKey = (route, key, id = route.ids[0]) => shared.includes(key) ? key : `case.${id}.${key}`;
  const tribunalKey = (id, field, doc) => shared.includes(field) ? field : `paper.${id}.${doc === "notes" ? "private." : ""}${field}`;
  // Tribunal page fields (tribunal.js). Listed here so this page never drops them.
  const tribunalFields = ["doc", "file", "decision", "received", "decided", "r1", "r2", "r3", "r4", "r5", "daily", "asking", "sending", "facts",
    "self", "person", "relationship", "docs", "notesDocs", "shows", "copyTo", "copySent", "moveCopyTo", "moveCopySent", "informal", "delay", "stopped", "helpFrom", "grounds", "confirmLimit", "hearing", "why", "dates", "agree", "told",
    "interpreter", "interpreterLang", "sign", "signLang", "captions", "wheelchair", "breaks", "remote", "support", "other", "accDetail",
    "repName", "repRel", "repContact", "repCan", "badDay", "missed", "questions"];
  const dateText = (iso, lang) => new Date(`${iso}T12:00:00`).toLocaleDateString(`${lang}-CA`, { dateStyle: "long" });
  const lines = (...parts) => parts.filter(Boolean).join("\n");
  function readDraft(raw) {
    const fields = {};
    if (raw?.v !== 1 || !raw.fields || typeof raw.fields !== "object") return { v: 1, fields, lang: "" };
    const read = key => {
      if (typeof raw.fields[key] === "string") fields[key] = raw.fields[key].slice(0, 5000);
    };
    for (const route of appeals.routes.filter(r => r.kind)) {
      // Never assign ambiguous route drafts or old private notes to a new paper.
      for (const field of fieldsFor(route)) {
        const legacy = `${route.key}.${field}`;
        read(legacy);
        for (const id of route.ids) {
          const key = fieldKey(route, field, id);
          read(key);
          if (route.ids.length === 1 && fields[legacy] && !shared.includes(field)) fields[key] ??= fields[legacy];
        }
      }
      for (const id of route.ids) for (const field of tribunalFields) {
        read(tribunalKey(id, field));
        read(tribunalKey(id, field, "notes"));
      }
      // Papers saved before private notes had their own place. Anything the notes page also
      // used could be private, so it returns there only; the old checkbox meant something else.
      for (const field of tribunalFields.filter(f => f !== "confirmLimit")) {
        const old = `tribunal.${route.key}.${field}`;
        read(old);
        if (route.ids.length > 1 || !fields[old]) continue;
        const notesOnly = ["file", "self", "person", "relationship", "decision", "r1", "r2", "r3", "r4", "r5", "facts", "badDay", "missed", "asking", "questions"].includes(field);
        if (field === "docs") fields[tribunalKey(route.ids[0], "notesDocs", "notes")] ??= fields[old];
        else fields[tribunalKey(route.ids[0], field, notesOnly ? "notes" : "")] ??= fields[old];
      }
    }
    return { v: 1, fields, lang: ["fr", "en"].includes(raw.lang) ? raw.lang : "" };
  }
  function values(route, draft, id) {
    return Object.fromEntries(fieldsFor(route).map(key => [key, draft.fields[fieldKey(route, key, id)] || ""]));
  }
  const language = (route, site, draft) => draft.lang || (route.region === "QC" || site === "fr" && ["FED", "NB"].includes(route.region) ? "fr" : "en");

  function build(id, catalogue, fields, lang, today) {
    const route = appeals.byId[id];
    const { key, kind } = route;
    const cfg = options(route, lang);
    const program = programName(id, catalogue, lang);
    const fr = lang === "fr";
    const say = (en, french) => fr ? french : en;
    const date = iso => dateText(iso, lang);
    const line = (label, value) => value ? `${label}${say(": ", " : ")}${value}` : "";
    const f = Object.fromEntries(Object.entries(fields).filter(([, v]) => v.trim()));
    const missing = [];
    function need(field, placeholder) {
      if (f[field]) return f[field];
      missing.push(field);
      return `[${placeholder}]`;
    }
    const attach = kind === "attach";
    const ask = kind === "ask";
    const writer = need("name", say("your name", "votre nom"));
    const person = f.self === "no" && need("person", say("their name", "son nom"));
    
    const dtc = key === "dtc";
    const contact = dtc ? lines(need("address", say("mailing address", "adresse postale")), need("phone", say("phone number", "téléphone")), f.email)
      : lines(f.address, f.phone, f.email) || need("address", say("contact information", "coordonnées"));
    const received = f.received ? date(f.received) : cfg.must.includes("received") && need("received", say("date you got it", "date de réception"));
    const decision = f.decision ? date(f.decision) : need("decision", say("date on the letter", "date de la lettre"));
    const subject = line(attach ? cfg.request : cfg.request[0].toUpperCase() + cfg.request.slice(1), program);
    const header = attach ? lines(say(`Reasons for ${subject}`, `Motifs de la demande (${cfg.request}) : ${program}`), writer, contact)
      : lines(writer, contact, date(today), line(say("To", "Destinataire"), ask ? program : cfg.to), line(say("Subject", "Objet"), subject));
    const info = lines(header, line(cfg.number, f.number), cfg.hand && line(cfg.hand, "________________"),
      cfg.needs.includes("dob") && line(person ? say(`Date of birth of ${person}`, `Date de naissance de ${person}`) : say("Date of birth", "Date de naissance"), f.dob ? date(f.dob) : need("dob", say("date of birth", "date de naissance"))),
      dtc && line(say("Tax years", "Années d’imposition"), f.taxYears),
      cfg.needs.includes("caseworker") && line(say("Caseworker", "Responsable du dossier"), f.caseworker));
    const introduction = ask ? say(`I disagree with the decision dated ${decision}.`, `Je ne suis pas d’accord avec la décision du ${decision}.`)
      : dtc ? say(`I object to the notice of determination dated ${decision}.`, `Je m’oppose à l’avis de détermination du ${decision}.`)
      : /appeal|appel/i.test(cfg.request) ? say(`I am appealing the decision dated ${decision}.`, `Je fais appel de la décision du ${decision}.`)
      : key === "aadl" ? say(`I am asking for a review of the decision dated ${decision} about my share of the cost.`, `Je demande une révision de la décision du ${decision} sur ma part des frais.`)
      : say(`I am asking for ${cfg.request === "reconsideration" ? "" : cfg.request === "internal review" ? "an " : "a "}${cfg.request} of the decision dated ${decision}.`, `Je demande une ${cfg.request.replace(/ de la décision$/, "")} de la décision du ${decision}.`);
    const opening = [introduction, received && say(`I got it on ${received}.`, `J’ai reçu la décision le ${received}.`),
      cfg.needs.includes("toldDate") && f.toldDate && say(`I was told I could appeal on ${date(f.toldDate)}.`, `Le ${date(f.toldDate)}, on m’a dit que je pouvais faire appel.`)].filter(Boolean).join(" ");
    const question = ask && say("Please tell me in writing how I can ask for a review or an appeal, what the time limit is, and where to send it.", "Merci de me dire par écrit comment demander une révision ou faire appel, quel est le délai et où envoyer ma demande.");
    const behalf = f.self === "no" && lines(say(`I am writing for ${person}.`, `J’écris pour ${person}.`), f.relationship && say(`My relationship to them: ${f.relationship}`, `Mon lien avec cette personne : ${f.relationship}`));
    const events = {
      refused: say("You refused the application.", "Vous avez refusé la demande."),
      stopped: say("You stopped the benefit.", "Vous avez mis fin à la prestation."),
      cut: say("You cut the benefit.", "Vous avez réduit la prestation."),
      repay: say("You said money must be paid back.", "Vous demandez un remboursement."), other: f.other,
    };
    const event = events[f.event] || (ask ? "" : need(f.event === "other" ? "other" : "event", say("what they decided", "ce qui a été décidé")));
    const why = lines(say("Why I disagree:", "Pourquoi je ne suis pas d’accord :"), need("reasons", say("what they got wrong or missed", "erreur ou oubli")));
    const daily = f.daily && lines(say("What you should know:", "Ce que vous devriez savoir :"), f.daily);
    const late = !cfg.noLate && ["yes", "unsure"].includes(f.late) && lines(
      (f.late === "yes" ? say("I am past the time limit.", "J’ai dépassé le délai.") : say("I may be past the time limit.", "J’ai peut-être dépassé le délai.")) +
      say(" Please accept this request.", " Merci d’accepter ma demande.") + (f.delay ? say(" This is what stopped me from asking sooner:", " Voici ce qui m’a empêché de faire la demande plus tôt :") : ""), f.delay);
    const closing = ask ? say("Please keep this letter on my file.", "Merci de conserver cette lettre dans mon dossier.") : say("Please look at this decision again and change it. Please send me your answer in writing.", "Merci de revoir cette décision et de la modifier. Veuillez me répondre par écrit.");
    const files = (f.files || "").split("\n").filter(s => s.trim());
    if (cfg.copy) files.unshift(say("A copy of the decision letter", "Une copie de la lettre de décision"));
    const enclosed = files.length > 0 && lines(attach ? say("I am sending with this page:", "Je joins à cette page :") : say("I am sending with this letter:", "Je joins à cette lettre :"), ...files.map(file => `• ${file}`));
    const sign = lines(line("Signature", "________________________"), writer, line("Date", "________________"));
    const text = [info, behalf, opening, event, question, why, daily, late, closing, enclosed,
      attach ? line(say("Attached to", "Pièce jointe au formulaire"), cfg.form) : say("Sincerely,", "Salutations distinguées,"), sign].filter(Boolean).join("\n\n");
    return { text, missing };
  }
  return { pick, personal, tribunalKey, dateText, lines, tribunalFields, options, programName, fieldsFor, fieldKey, readDraft, values, language, build };
});
