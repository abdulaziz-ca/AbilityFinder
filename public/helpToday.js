/* Help today: phone lines for someone who cannot wait. One source for the
   permanent pages /help-today and /fr/aide-maintenant, and for the app.
   Facts, extracts and what could not be read: research/2026-12-next/HELP-TODAY.md.
   2-1-1 numbers must match HELP_ORGS in data.js: test/help-today.test.js checks. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.AbilityFinderHelpToday = factory();
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const PATHS = { en: "/help-today", fr: "/fr/aide-maintenant" };
  const NAMES = { en: "Help today", fr: "Aide maintenant" };
  const CHECKED = "2026-12-31";

  const esc = (text) => String(text).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const digits = (number) => String(number).replace(/\D/g, "");

  /* Official pages. fr is the official French page; without one, the French page
     links to the English page and says so. */
  const src = (enLabel, enUrl, frLabel, frUrl) => ({
    en: { label: enLabel, url: enUrl },
    fr: { label: frUrl ? frLabel : `${frLabel} (en anglais)`, url: frUrl || enUrl },
  });
  const CANADA = "https://www.canada.ca";
  const BC = "https://www2.gov.bc.ca/gov/content/family-social-supports/income-assistance";
  const SOURCES = {
    t911: src("How Text with 9-1-1 works", "https://www.textwith911.ca/en/what-you-need-to-know-about-text-with-9-1-1/", "Comment fonctionne le texto au 9-1-1", "https://www.textwith911.ca/fr/ce-que-vous-devez-savoir-au-sujet-du-texto-au-9-1-1/"),
    t911where: src("Where Text with 9-1-1 is available", "https://www.textwith911.ca/en/service-availability/", "Où le texto au 9-1-1 est offert", "https://www.textwith911.ca/fr/disponibilite-du-service/"),
    rcmpNu: src("Nunavut RCMP: contact", "https://rcmp.ca/en/nunavut/corporate-information/contact-nunavut-rcmp", "GRC au Nunavut : coordonnées", "https://grc.ca/fr/nunavut/renseignements-organisationnels/contactez-grc-au-nunavut"),
    s988: src("What to expect from 9-8-8", "https://988.ca/get-help/what-to-expect", "À quoi s’attendre du 9-8-8", "https://988.ca/fr/obtenez-de-laide/a-quoi-vous-pouvez-vous-attendre"),
    khp: src("Kids Help Phone website", "https://kidshelpphone.ca/", "Site de Jeunesse, J’écoute", "https://jeunessejecoute.ca/"),
    hope: src("Hope for Wellness website and chat", "https://www.hopeforwellness.ca/", "Site et clavardage de la Ligne d’écoute d’espoir pour le mieux-être", "https://www.espoirpourlemieuxetre.ca/"),
    shelter: src("ShelterSafe: find a shelter", "https://sheltersafe.ca/get-help/", "Hébergement femmes : trouver une maison d’hébergement", "https://hebergementfemmes.ca/obtenir-de-laide/"),
    shelterLines: src("ShelterSafe: help lines by province", "https://sheltersafe.ca/about/find-help/", "Hébergement femmes : lignes d’aide par province", "https://hebergementfemmes.ca/a-propos/lignes-de-cris-provinciales-territoriales/"),
    staySafe: src("ShelterSafe: staying safe online", "https://sheltersafe.ca/about/staysafe/", "Hébergement femmes : rester en sécurité en ligne", "https://hebergementfemmes.ca/a-propos/rester-en-securite-en-ligne/"),
    violence: src("Government of Canada: family violence services by province", `${CANADA}/en/public-health/services/health-promotion/stop-family-violence/services.html`, "Gouvernement du Canada : services contre la violence familiale, par province", `${CANADA}/fr/sante-publique/services/promotion-sante/arretons-violence-familiale/services.html`),
    trafficking: src("Canadian Human Trafficking Hotline website", "https://canadianhumantraffickinghotline.ca/", "Site de la Ligne d’urgence canadienne contre la traite des personnes", "https://canadianhumantraffickinghotline.ca/fr/"),
    sosvc: src("SOS violence conjugale website", "https://sosviolenceconjugale.ca/en", "Site de SOS violence conjugale", "https://sosviolenceconjugale.ca/fr"),
    n211: src("211 Canada website", "https://211.ca/", "Site de 211 Canada", "https://211.ca/fr/"),
    n211list: src("All 211 services and toll-free numbers", "https://211.ca/211-service-providers/", "Tous les services 211 et leurs numéros sans frais", "https://211.ca/fr/211-service-providers/"),
    ab211: src("211 Alberta: chat and contact", "https://ab.211.ca/contact/", "211 Alberta : clavardage et coordonnées"),
    bc211: src("211 British Columbia: chat and contact", "https://bc.211.ca/contact-us/", "211 Colombie-Britannique : clavardage et coordonnées"),
    sk211: src("211 Saskatchewan: chat and website", "https://sk.211.ca/", "211 Saskatchewan : clavardage et site"),
    mb211: src("211 Manitoba: chat and website", "https://mb.211.ca/", "211 Manitoba : clavardage et site"),
    pe211: src("211 PEI: helplines", "https://pe.211.ca/helplines", "211 Île-du-Prince-Édouard : lignes d’aide"),
    qc211: src("211 Québec: chat and website", "https://www.211qc.ca/en", "211 Québec : clavardage et site", "https://www.211qc.ca/"),
    abMoney: src("Alberta: emergency financial assistance", "https://www.alberta.ca/emergency-financial-assistance", "Alberta : aide financière d’urgence", "https://www.alberta.ca/fr/emergency-financial-assistance"),
    bcMoney: src("B.C.: apply for income assistance", `${BC}/apply-for-assistance`, "C.-B. : demander l’aide au revenu"),
    bcSupp: src("B.C.: crisis supplement", `${BC}/on-assistance/supplements`, "C.-B. : supplément de crise"),
    skMoney: src("Saskatchewan Income Support", "https://www.saskatchewan.ca/residents/family-and-social-support/financial-help/saskatchewan-income-support-sis", "Soutien au revenu de la Saskatchewan"),
    mbMoney: src("Manitoba: Employment and Income Assistance", "https://www.gov.mb.ca/fs/eia/index.html", "Manitoba : Aide à l’emploi et au revenu", "https://www.gov.mb.ca/fs/eia/index.fr.html"),
    onMoney: src("Ontario: apply for emergency assistance", "https://www.ontario.ca/page/apply-emergency-assistance", "Ontario : demander une aide d’urgence", "https://www.ontario.ca/fr/page/presenter-une-demande-daide-durgence"),
    on211: src("Ontario: 211 and Health811 contacts", "https://www.ontario.ca/page/people-disabilities", "Ontario : joindre le 211 et Santé811", "https://www.ontario.ca/fr/page/personnes-handicapees"),
    qcMoney: src("Québec: special benefits and contact", "https://www.quebec.ca/en/family-and-support-for-individuals/social-assistance-programs-financial-assistance/benefit-amounts-and-payment-dates/additional-amounts/obtaining-special-benefits", "Québec : prestations spéciales et coordonnées", "https://www.quebec.ca/famille-et-soutien-aux-personnes/programmes-assistance-sociale-aide-financiere/montants-dates-versements-prestations/montants-supplementaires/obtenir-prestation-speciale"),
    nbMoney: src("New Brunswick: Social Development", "https://www2.gnb.ca/content/gnb/en/departments/social_development.html", "Nouveau-Brunswick : services de permanence", "https://www2.gnb.ca/content/gnb/fr/ministeres/developpement_social/a_propos/service_de_permanencecentralise.html"),
    nsMoney: src("Nova Scotia: how to apply and emergencies", "https://novascotia.ca/coms/employment/income_assistance/HowtoApply.html", "Nouvelle-Écosse : demande et urgences"),
    peMoney: src("PEI: Social Assistance Program", "https://www.princeedwardisland.ca/en/information/social-development-and-seniors/social-assistance-program", "Î.-P.-É. : programme d’aide sociale"),
    nlMoney: src("Newfoundland and Labrador: Income Support", "https://www.gov.nl.ca/sswb/", "Terre-Neuve-et-Labrador : soutien du revenu", "https://www.gov.nl.ca/sswb/presenter-une-demande-de-soutien-du-revenu/"),
    nlViolence: src("Newfoundland and Labrador: services for victims of violence", "https://www.gov.nl.ca/sswb/income-support/victimsofviolence/", "Terre-Neuve-et-Labrador : services aux victimes de violence"),
    nlShelter: src("Newfoundland and Labrador Housing: emergency shelter", "https://www.nlhc.nl.ca/contact/contact-nlhc/", "Logement Terre-Neuve-et-Labrador : refuge d’urgence"),
    ntMoney: src("Northwest Territories: Income Assistance", "https://gnwt.ca/family-and-social-supports/income-security/income-assistance-program", "Territoires du Nord-Ouest : aide au revenu"),
    nuLine: src("Kamatsiaqtut Nunavut Helpline website", "https://nunavuthelpline.ca/", "Site de la ligne d’aide Kamatsiaqtut du Nunavut"),
    poison: src("Poison centres in Canada", "https://infopoison.ca/centres/", "Centres antipoison au Canada", "https://infopoison.ca/fr/centres-fr/"),
    ab811: src("Alberta: Health Link 811", "https://www.primarycarealberta.ca/page14176.aspx", "Alberta : Health Link 811"),
    yt811: src("Yukon HealthLine 811", "https://yukon.ca/en/811", "Yukon HealthLine 811 (en anglais)"),
    ytMoney: src("Yukon social assistance", "https://yukon.ca/en/legal-and-social-supports/supports-adults-and-seniors/apply-social-assistance", "Aide sociale du Yukon (en anglais)"),
    bc811: src("HealthLink BC 8-1-1", "https://www.healthlinkbc.ca/find-care/healthlink-bc-8-1-1-services", "HealthLink BC 8-1-1"),
    sk811: src("Saskatchewan: HealthLine 811", "https://www.saskatchewan.ca/residents/health/accessing-health-care-services/healthline", "Saskatchewan : HealthLine 811"),
    mb811: src("Manitoba: Health Links – Info Santé", "https://misericordia.mb.ca/programs/phcc/health-links-info-sante/", "Manitoba : Health Links – Info Santé", "https://misericordia.mb.ca/programs/centre-provincial-de-communication-en-matiere-de-sante/health-links-info-sante-fr/"),
    qc811: src("Québec: Info-Santé 811", "https://www.quebec.ca/en/health/finding-a-resource/info-sante-811", "Québec : Info-Santé 811", "https://www.quebec.ca/sante/trouver-une-ressource/info-sante-811"),
    nb811: src("New Brunswick: Tele-Care 811", "https://www.gnb.ca/en/topic/health-wellness/access-health-care/tele-care-811.html", "Nouveau-Brunswick : Télé-Soins 811", "https://www.gnb.ca/fr/sujet/sante-mieux-etre/acces-soins-sante/tele-soins-811.html"),
    ns811: src("Nova Scotia 811", "https://811.novascotia.ca/", "811 Nouvelle-Écosse", "https://811.novascotia.ca/?lang=fr"),
    nl811: src("Newfoundland and Labrador: 811 HealthLine", "https://www.811healthline.ca/", "Terre-Neuve-et-Labrador : 811 HealthLine"),
    nt811: src("Northwest Territories: 811", "https://gnwt.ca/health-and-wellness/healthy-lifestyles-and-health-promotion/811", "Territoires du Nord-Ouest : 811"),
    bcPharm: src("B.C.: get an emergency supply", "https://www.healthlinkbc.ca/find-care/pharmacy-services-bc", "C.-B. : obtenir une provision d’urgence"),
    abPharm: src("Alberta: pharmacy services", "https://www.alberta.ca/pharmacy-services-and-fees", "Alberta : services en pharmacie"),
    nbVirtual: src("New Brunswick: virtual care", "https://www.gnb.ca/en/topic/health-wellness/access-health-care/virtual-care.html", "Nouveau-Brunswick : soins virtuels", "https://www.gnb.ca/fr/sujet/sante-mieux-etre/acces-soins-sante/soins-virtuels.html"),
  };

  /* Ways to reach a line. Each is a real link whose text says what it does. */
  const call = (number, en = "", fr = en) => ({ href: `tel:${digits(number)}`, en: `Call ${number}${en && ` (${en})`}`, fr: `Appeler le ${number}${fr && ` (${fr})`}` });
  const text = (number, en = "", fr = en) => ({ href: `sms:${digits(number)}`, en: en || `Text ${number}`, fr: fr || `Texter le ${number}` });
  const tty = (number, en = "TTY", fr = "ATS") => ({ href: `tel:${digits(number)}`, en: `${en} ${number}`, fr: `${fr} ${number}` });
  const web = (id) => ({ source: id });
  const RELAY = ["Relay operator, call", "Service de relais, appeler le"];

  /* line(title, links, facts): title and facts are [English, French]. */
  const line = (title, links, ...facts) => ({ title, links, facts });
  const ALWAYS = ["Open 24 hours a day, every day.", "Service offert jour et nuit, tous les jours."];
  const FOOD = ["Food, shelter and local help: 2-1-1", "Nourriture, refuge et aide locale : 2-1-1"];
  const NO_HOURS = ["The official page we read does not give hours.", "La page officielle consultée ne donne pas les heures."];
  const ENGLISH = ["Service in English only.", "Service en anglais seulement."];
  const LOCAL_211 = ["Call 2-1-1. The national 211 website does not say when this territory’s line is open.", "Appelez le 2-1-1. Le site national du 211 ne précise pas les heures pour ce territoire."];

  const PROVINCES = [
    {
      id: "AB", name: ["Alberta", "Alberta"],
      help: [
        line(["Emergency money: Income Support Contact Centre", "Argent d’urgence : centre d’appels du soutien au revenu (Income Support)"], [call("1-866-644-5135"), web("abMoney")], ALWAYS,
          ["They can look at food, transport, temporary shelter, medicine and medical supplies by phone.", "On peut y évaluer par téléphone : nourriture, transport, refuge temporaire, médicaments et fournitures médicales."],
          ["It is for an unexpected emergency with a severe health risk. The program decides.", "C’est pour une urgence imprévue avec un risque grave pour la santé. Le programme décide."],
          ["Already on Income Support or AISH? In office hours, call your own centre first.", "Vous recevez déjà le soutien au revenu (Income Support) ou l’AISH? Pendant les heures de bureau, appelez d’abord votre propre centre."]),
        line(FOOD, [text("211", "Text INFO to 211", "Texter INFO au 211"), web("ab211")], ALWAYS),
      ],
      abuse: [line(["Family Violence Info Line", "Ligne d’information sur la violence familiale"], [call("2-1-1"), text("211"), call("780-310-1818"), text("310-1818")],
        ["Newer Alberta pages say to call or text 211, at any hour. Some official pages still list 310-1818, so try 211 first.", "Les pages plus récentes de l’Alberta disent d’appeler ou de texter le 211, à toute heure. Certaines pages officielles donnent encore le 310-1818. Essayez d’abord le 211."])],
      health: [line(["Health Link 811", "Health Link 811"], [call("811"), call("1-866-408-5465", "if 811 does not connect", "si le 811 ne fonctionne pas"), web("ab811")], ALWAYS, ["Works with Canada VRS and the TELUS Relay Service.", "Fonctionne avec SRV Canada et le service de relais TELUS."])],
    },
    {
      id: "BC", name: ["British Columbia", "Colombie-Britannique"],
      help: [
        line(["Income assistance", "Aide au revenu"], [call("1-866-866-0800"), web("bcMoney"), web("bcSupp")],
          ["Staff answer Monday to Friday, 9 a.m. to 4 p.m. Pacific time. Closed on holidays.", "Le personnel répond du lundi au vendredi, de 9 h à 16 h, heure du Pacifique. Fermé les jours fériés."],
          ["Say so if you need food, shelter or urgent medical care now, or are fleeing abuse. After you apply, the ministry aims to contact you within 1 business day.", "Dites-le si vous avez besoin maintenant de nourriture, d’un refuge ou de soins urgents, ou si vous fuyez la violence. Après votre demande, le ministère vise à vous joindre en 1 jour ouvrable."],
          ["Already on assistance? Ask about the crisis supplement.", "Vous recevez déjà l’aide? Demandez le supplément de crise."]),
        line(FOOD, [call("1-888-484-3211"), text("2-1-1"), web("bc211")], ["Open 9 a.m. to 9 p.m., every day, including holidays.", "Ouvert de 9 h à 21 h, tous les jours, même fériés."]),
      ],
      abuse: [line(["VictimLinkBC", "VictimLinkBC"], [call("1-800-563-0808"), text("1-800-563-0808")], ALWAYS, ["Help in many languages.", "Aide en plusieurs langues."])],
      health: [line(["HealthLink BC", "HealthLink BC"], [call("811"), tty("711", "TTY: dial", "ATS : composer le"), web("bc811")], ALWAYS)],
    },
    {
      id: "SK", name: ["Saskatchewan", "Saskatchewan"],
      help: [
        line(["Saskatchewan Income Support", "Soutien au revenu de la Saskatchewan"], [call("1-866-221-5200"), tty("1-866-995-0099"), web("skMoney")],
          ["Open Monday to Friday, 8 a.m. to 5 p.m. Closed on public holidays.", "Ouvert du lundi au vendredi, de 8 h à 17 h. Fermé les jours fériés."],
          ["Ask about Short Term Emergency Assistance. It may be considered for an unforeseen emergency that could cause harm.", "Demandez la « Short Term Emergency Assistance ». Elle peut être envisagée pour une urgence imprévue qui pourrait causer un préjudice."]),
        line(FOOD, [call("1-855-275-1197"), text("211"), web("sk211")], ALWAYS),
      ],
      abuse: [line(["Call 2-1-1", "Appelez le 2-1-1"], [call("2-1-1")], ALWAYS, ["Official lists name several regional crisis lines. 2-1-1 can tell you which one is for your area.", "Les listes officielles nomment plusieurs lignes de crise régionales. Le 2-1-1 peut vous dire laquelle sert votre région."])],
      health: [line(["HealthLine 811", "HealthLine 811"], [call("811"), call("1-877-800-0002", "if 811 does not connect", "si le 811 ne fonctionne pas"), tty("1-800-855-0511", ...RELAY), web("sk811")], ALWAYS)],
    },
    {
      id: "MB", name: ["Manitoba", "Manitoba"],
      help: [
        line(["After-hours emergency help: Employment and Income Assistance", "Urgence en dehors des heures de bureau : Aide à l’emploi et au revenu"], [call("204-945-0183"), call("1-866-559-6778"), tty("1-800-855-0511", ...RELAY), web("mbMoney")],
          ["For a crisis that cannot wait until regular business hours. Help may be available.", "Pour une crise qui ne peut pas attendre les heures normales. De l’aide peut être offerte."]),
        line(["To apply during office hours", "Pour faire une demande pendant les heures de bureau"], [call("204-948-4000", "Winnipeg"), call("1-855-944-8111", "outside Winnipeg", "hors de Winnipeg")]),
        line(FOOD, [call("1-855-275-1197"), web("mb211")], ALWAYS),
      ],
      abuse: [line(["Domestic Violence Crisis Line", "Ligne d’urgence sur la violence familiale"], [call("1-877-977-0007"), text("204-792-5302"), text("204-805-6682"), tty("1-888-987-2829")], ALWAYS)],
      health: [line(["Health Links – Info Santé", "Health Links – Info Santé"], [call("204-788-8200"), call("1-888-315-9257"), web("mb811")], ALWAYS, ["The page we read gives no TTY number.", "La page consultée ne donne pas de numéro ATS."])],
    },
    {
      id: "ON", name: ["Ontario", "Ontario"],
      help: [
        line(["Emergency assistance", "Aide d’urgence"], [web("onMoney"), call("1-888-999-1142", "help to apply", "aide pour la demande"), tty("1-800-387-5559")],
          ["Apply online. The help line is open Monday to Friday, 8:30 a.m. to 5 p.m. Eastern time.", "Faites la demande en ligne. La ligne d’aide est ouverte du lundi au vendredi, de 8 h 30 à 17 h, heure de l’Est."],
          ["An office contacts you within 4 business days. If you need food or a bed tonight, call 2-1-1 too.", "Un bureau vous joint dans les 4 jours ouvrables. S’il vous faut de la nourriture ou un lit ce soir, appelez aussi le 2-1-1."],
          ["It is not for people who already get Ontario Works or ODSP.", "Ce n’est pas pour les personnes qui reçoivent déjà Ontario au travail ou le POSPH."],
          ["The online form needs a SIN, an email address and a phone number. Missing one, or living in a First Nations community? Contact your local Ontario Works office. Call 2-1-1 to get its number.", "Le formulaire en ligne exige un NAS, une adresse courriel et un numéro de téléphone. Il vous en manque un, ou vous vivez dans une communauté des Premières Nations? Communiquez avec le bureau local du programme Ontario au travail. Appelez le 2-1-1 pour obtenir son numéro."]),
        line(FOOD, [call("1-877-330-3213"), text("211"), tty("1-888-340-1001"), tty("1-855-405-7446", "Other TTY number", "Autre numéro ATS"), web("on211")], ALWAYS, ["Official pages list two TTY numbers. If one does not work, try the other.", "Les pages officielles donnent deux numéros ATS. Si l’un ne fonctionne pas, essayez l’autre."]),
      ],
      abuse: [
        line(["Assaulted Women’s Helpline", "Assaulted Women’s Helpline"], [call("1-866-863-0511"), tty("1-866-863-7868")], ALWAYS, ["Help in many languages. On a Bell, Rogers, Fido or Telus mobile phone, you can also dial #SAFE (#7233).", "Aide en plusieurs langues. Sur un cellulaire Bell, Rogers, Fido ou Telus, vous pouvez aussi composer le #SAFE (#7233)."]),
        line(["Fem’aide (in French)", "Fem’aide (en français)"], [call("1-877-336-2433"), text("1-877-336-2433"), tty("1-866-860-7082")], ALWAYS),
        line(["Talk4Healing, for Indigenous women", "Talk4Healing, pour les femmes autochtones"], [call("1-855-554-4325"), text("1-855-554-4325")], ALWAYS),
      ],
      health: [line(["Health811", "Santé811"], [call("811"), tty("1-866-797-0007"), web("on211")], ["There is also an online chat.", "Il y a aussi un clavardage en ligne."], NO_HOURS)],
    },
    {
      id: "QC", name: ["Quebec", "Québec"],
      help: [
        line(["Social assistance", "Assistance sociale"], [call("514-873-4000", "Montréal area", "région de Montréal"), call("1-877-767-8773", "elsewhere in Quebec", "ailleurs au Québec"), web("qcMoney")],
          ["Open Monday to Friday, 8:30 a.m. to 4:30 p.m. On Wednesday it opens at 10 a.m.", "Ouvert du lundi au vendredi, de 8 h 30 à 16 h 30. Le mercredi, ouverture à 10 h."],
          ["We did not find an after-hours line for emergency money. Call 2-1-1 for food or shelter.", "Nous n’avons pas trouvé de ligne pour l’argent d’urgence en dehors de ces heures. Appelez le 2-1-1 pour de la nourriture ou un refuge."]),
        line(FOOD, [call("1-844-387-3598", "western Quebec, with Montréal, Laval and Outaouais", "ouest du Québec, avec Montréal, Laval et l’Outaouais"), call("1-877-211-9933", "eastern and northern Quebec, with Québec City and Estrie", "est et nord du Québec, avec la Capitale-Nationale et l’Estrie"), web("qc211"), web("n211list")],
          ["Montréal-area line: open 24 hours a day, every day. Hours elsewhere are not on the pages we read.", "Ligne de la région de Montréal : jour et nuit, tous les jours. Les heures ailleurs ne sont pas sur les pages consultées."]),
      ],
      abuse: [line(["SOS violence conjugale", "SOS violence conjugale"], [call("1-800-363-9010"), text("438-601-1211"), web("sosvc")], ["Phone line open 24 hours a day, every day.", "Ligne téléphonique ouverte jour et nuit, tous les jours."])],
      health: [line(["Info-Santé 811, option 1", "Info-Santé 811, option 1"], [call("811"), web("qc811")], ALWAYS, ["You can call through a telephone relay service.", "Vous pouvez appeler par un service de relais téléphonique."])],
    },
    {
      id: "NB", name: ["New Brunswick", "Nouveau-Brunswick"],
      help: [
        line(["Emergency Social Services", "Services sociaux d’urgence"], [call("1-833-733-7835"), call("1-800-442-9799", "after hours", "en dehors des heures de bureau"), web("nbMoney")],
          ["After hours means 4:30 p.m. to 8:15 a.m. on weekdays, and all day on weekends and holidays.", "En dehors des heures de bureau : de 16 h 30 à 8 h 15 en semaine, et toute la journée les fins de semaine et les jours fériés."],
          ["A social worker decides if it is an emergency and can arrange emergency money.", "Un travailleur social décide s’il s’agit d’une urgence et peut vous faire obtenir une aide financière d’urgence."]),
        line(FOOD, [call("1-855-258-4126"), tty("1-855-405-7446"), web("n211list")], ALWAYS),
      ],
      abuse: [line(["Crossroads for Women crisis line", "Carrefour pour femmes, ligne de crise"], [call("1-844-853-0811"), call("506-853-0811"), text("506-853-0811")], ALWAYS)],
      health: [line(["Tele-Care 811", "Télé-Soins 811"], [call("811"), tty("711", "TTY: dial", "ATS : composer le"), web("nb811")], ALWAYS)],
    },
    {
      id: "NS", name: ["Nova Scotia", "Nouvelle-Écosse"],
      help: [
        line(["Income Assistance", "Aide au revenu"], [call("1-877-424-1177"), web("nsMoney")],
          ["Say it is an emergency. Examples: no money for food, power about to be cut off, or you might lose your home.", "Dites que c’est une urgence. Exemples : pas d’argent pour manger, électricité sur le point d’être coupée ou risque de perdre votre logement."],
          ["They may be able to help you faster.", "On pourrait vous aider plus vite."], NO_HOURS),
        line(FOOD, [call("1-855-466-4994", "from outside Nova Scotia", "de l’extérieur de la province"), text("2-1-1"), web("n211list")], ALWAYS, ["Video relay (VRS) calls accepted.", "Les appels par relais vidéo (SRV) sont acceptés."], ["Text hours may be shorter than phone hours.", "Les heures des textos peuvent être plus courtes que celles du téléphone."]),
      ],
      abuse: [line(["Abuse and violence support line", "Ligne de soutien contre la violence"], [call("1-855-225-0220"), text("1-855-225-0220")], ALWAYS, ENGLISH)],
      health: [line(["811 Nova Scotia", "811 Nouvelle-Écosse"], [call("811"), call("1-866-770-7763", "if 811 does not connect, or with Canada VRS", "si le 811 ne fonctionne pas, ou avec SRV Canada"), tty("711", "TTY: dial", "ATS : composer le"), web("ns811")], ALWAYS)],
    },
    {
      id: "PE", name: ["Prince Edward Island", "Île-du-Prince-Édouard"],
      help: [
        line(["A place to sleep: Emergency Shelter Line", "Un endroit où dormir : ligne des refuges d’urgence"], [call("1-833-220-4722"), web("pe211")], ALWAYS),
        line(["Social assistance", "Aide sociale"], [call("1-877-569-0546"), web("peMoney")], ["We could not read this page on December 31, 2026. We last checked the number earlier in December. Ask about hours.", "Nous n’avons pas pu lire cette page le 31 décembre 2026. Nous avons vérifié le numéro plus tôt en décembre. Demandez les heures."]),
        line(FOOD, [call("1-844-925-1257"), text("2-1-1")], ALWAYS),
      ],
      abuse: [line(["Family Violence Prevention Services", "Services de prévention de la violence familiale"], [call("1-800-240-9894"), text("902-892-0960")], ["Phone line open 24 hours a day, every day.", "Ligne téléphonique ouverte jour et nuit, tous les jours."], ["Texts answered 7 a.m. to 9 p.m., every day.", "Réponse aux textos de 7 h à 21 h, tous les jours."], ENGLISH)],
      health: [line(["811", "811"], [call("811"), call("1-866-770-7724", "if 811 does not connect", "si le 811 ne fonctionne pas"), tty("711", "TTY: dial", "ATS : composer le"), web("pe211")], ALWAYS)],
    },
    {
      id: "NL", name: ["Newfoundland and Labrador", "Terre-Neuve-et-Labrador"],
      help: [
        line(["A place to sleep: Emergency Shelter Line", "Un endroit où dormir : ligne des refuges d’urgence"], [call("1-833-724-2444"), web("nlShelter")], NO_HOURS),
        line(["Income Support", "Soutien du revenu"], [call("1-877-729-7888"), web("nlMoney"), web("nlViolence")],
          ["People leaving violence can call any time, day or night. Other hours are not on the pages we read.", "Les personnes qui fuient la violence peuvent appeler jour et nuit. Les autres heures ne sont pas sur les pages consultées."]),
        line(FOOD, [call("1-855-276-9072", "also video relay, VRS", "aussi par relais vidéo, SRV"), web("n211list")], ALWAYS),
      ],
      abuse: [line(["Domestic Violence Help Line", "Ligne d’aide contre la violence familiale"], [call("1-888-709-7090"), text("1-888-709-7090")], ALWAYS, ENGLISH)],
      health: [line(["811 HealthLine", "811 HealthLine"], [call("811"), call("1-888-709-2929", "with Canada VRS or an internet phone", "avec SRV Canada ou un téléphone Internet"), web("nl811")], ALWAYS)],
    },
    {
      id: "YT", name: ["Yukon", "Yukon"],
      help: [
        line(["A place to sleep: Whitehorse Emergency Shelter", "Un endroit où dormir : refuge d’urgence de Whitehorse"], [call("867-455-2820")], ["405 Alexander Street, Whitehorse.", "405, rue Alexander, Whitehorse."], NO_HOURS),
        line(["Social assistance", "Aide sociale"], [call("867-667-5674"), web("ytMoney")], NO_HOURS),
        line(FOOD, [call("2-1-1"), web("n211")], LOCAL_211),
      ],
      abuse: [
        line(["VictimLink", "VictimLink"], [call("1-800-563-0808"), text("1-800-563-0808")], ALWAYS),
        line(["Yukon Women’s Transition Home", "Maison de transition pour femmes du Yukon"], [call("867-668-5733"), text("867-668-5733")], ALWAYS, ENGLISH),
      ],
      health: [line(["Yukon HealthLine 811", "Yukon HealthLine 811"], [call("811"), call("1-604-215-4700", "from a satellite phone", "d’un téléphone satellite"), web("yt811")], ALWAYS,
        ["Registered nurses answer. They can put you in touch with a pharmacist from 5 p.m. to 9 a.m.", "Des infirmières et infirmiers autorisés répondent. Ils peuvent vous mettre en contact avec un pharmacien de 17 h à 9 h."],
        ["Airtime and long-distance charges may apply.", "Des frais d’appel ou d’interurbain peuvent s’appliquer."])],
    },
    {
      id: "NT", name: ["Northwest Territories", "Territoires du Nord-Ouest"],
      help: [
        line(["Income Assistance", "Aide au revenu"], [call("867-767-9355"), call("1-866-973-7252"), web("ntMoney")], NO_HOURS),
        line(FOOD, [call("2-1-1"), web("n211")], LOCAL_211),
      ],
      abuse: [line(["YWCA NWT crisis line", "Ligne de crise de YWCA NWT"], [call("1-866-223-7775")], ALWAYS, ["This line does not work with a TTY.", "Cette ligne ne fonctionne pas avec un ATS."], ENGLISH)],
      health: [line(["811", "811"], [call("811"), call("1-844-259-1793", "also with Canada VRS", "aussi avec SRV Canada"), web("nt811")], ALWAYS)],
    },
    {
      id: "NU", name: ["Nunavut", "Nunavut"],
      help: [
        line(FOOD, [call("2-1-1"), web("n211")], LOCAL_211, ["We could not read the Nunavut government’s income page. Ask 2-1-1 for its number.", "Nous n’avons pas pu lire la page du gouvernement du Nunavut sur l’aide au revenu. Demandez son numéro au 2-1-1."]),
        line(["Someone to talk to: Kamatsiaqtut Nunavut Helpline", "Parler à quelqu’un : ligne d’aide Kamatsiaqtut du Nunavut"], [call("867-979-3333"), call("1-800-265-3333"), web("nuLine")], ALWAYS),
      ],
      abuse: [line(["Qimaavik shelter crisis line", "Ligne de crise du refuge Qimaavik"], [call("867-979-4500")], ALWAYS, ["English. Ask if someone speaks Inuktitut.", "Anglais. Demandez si quelqu’un parle inuktitut."])],
      health: [line(["Call your local health centre", "Appelez votre centre de santé local"], [], ["We could not confirm an 8-1-1 line for Nunavut.", "Nous n’avons pas pu confirmer de ligne 8-1-1 au Nunavut."])],
    },
  ].map((p) => ({ ...p, name: { en: p.name[0], fr: p.name[1] } }));

  /* A section is a heading and parts: a line, a paragraph, links, or a group by province. */
  const para = (en, fr) => ({ para: [en, fr] });
  const SECTIONS = [
    {
      title: ["Danger right now", "Danger immédiat"],
      parts: [
        line(["Nunavut has no 9-1-1", "Le Nunavut n’a pas de 9-1-1"], [call("1-867-979-1111", "RCMP emergency line", "ligne d’urgence de la GRC")]),
        line(["Police, fire or ambulance", "Police, pompiers ou ambulance"], [call("911", "not in Nunavut", "sauf au Nunavut"), web("rcmpNu")],
          ["In Nunavut, you can also dial the first three digits of your local RCMP number, then 1111.", "Au Nunavut, vous pouvez aussi composer les trois premiers chiffres du numéro local de la GRC, puis 1111."],
          ["In Nunavut, fire and ambulance have their own local numbers. If you are not sure, call the RCMP emergency line.", "Au Nunavut, les pompiers et l’ambulance ont leurs propres numéros locaux. En cas de doute, appelez la ligne d’urgence de la GRC."],
          ["Some other remote places may not have full 9-1-1. Ask locally for the police, fire and ambulance numbers before you need them.", "D’autres endroits éloignés n’ont peut-être pas le service 9-1-1 complet. Demandez à l’avance les numéros locaux de la police, des pompiers et de l’ambulance."]),
        line(["Text with 9-1-1, if you are deaf, hard of hearing or cannot speak", "Texto au 9-1-1, si vous êtes une personne sourde, malentendante ou qui ne peut pas parler"], [web("t911"), web("t911where")],
          ["You must sign up with your cell phone company before you need it.", "Il faut vous inscrire à l’avance auprès de votre fournisseur de téléphone cellulaire."],
          ["In an emergency, dial 9-1-1 on that phone. You do not need to speak. The call taker then texts you.", "En cas d’urgence, composez le 9-1-1 sur ce téléphone. Vous n’avez pas à parler. Le centre d’appels vous envoie ensuite un texto."],
          ["A text sent to 9-1-1 without signing up, or without calling first, does not get through.", "Un texto envoyé au 9-1-1 sans inscription, ou sans appel d’abord, ne se rend pas."],
          ["It is not available in Yukon, the Northwest Territories or Nunavut. Alberta and B.C. have it in many areas, not all.", "Il n’est pas offert au Yukon, dans les Territoires du Nord-Ouest ni au Nunavut. En Alberta et en C.-B., il est offert dans plusieurs régions, pas partout."],
          ["Not signed up? Call 9-1-1 with the Canada VRS app if you use it, during its service hours. Or ask someone near you to call.", "Pas inscrit? Appelez le 9-1-1 avec l’application SRV Canada si vous l’utilisez, pendant ses heures de service. Ou demandez à une personne près de vous d’appeler."],
          ["For most other voice numbers on this page, call with Canada VRS, or use a TTY and dial 7-1-1 for a relay operator. Some lines may not take these calls.", "Pour la plupart des autres numéros de cette page, appelez avec SRV Canada, ou composez le 7-1-1 sur un ATS pour joindre un service de relais. Certaines lignes n’acceptent peut-être pas ces appels."]),
      ],
    },
    {
      title: ["Thinking about suicide, or in distress", "Pensées suicidaires ou détresse"],
      parts: [
        line(["9-8-8: Suicide Crisis Helpline", "9-8-8 : Ligne d’aide en cas de crise de suicide"], [call("9-8-8"), text("9-8-8"), web("s988")], ALWAYS,
          ["English and French. By phone, ask for an interpreter in another language. One may be available.", "Français et anglais. Au téléphone, demandez un interprète pour une autre langue. Il pourrait y en avoir un."],
          ["Deaf or hard of hearing: text, call with Canada VRS, or use a TTY and dial 7-1-1 for a relay operator.", "Personnes sourdes ou malentendantes : textez, appelez avec SRV Canada, ou composez le 7-1-1 sur un ATS pour joindre un service de relais."],
          ["You can also call if you are worried about someone else.", "Vous pouvez aussi appeler si vous vous inquiétez pour quelqu’un."]),
        line(["Kids Help Phone, for children, teens and young adults", "Jeunesse, J’écoute, pour les enfants, les ados et les jeunes adultes"], [call("1-800-668-6868"), text("686868", "Text CONNECT to 686868", "Texter PARLER au 686868"), web("khp")], ALWAYS,
          ["Texts are answered in English and French. The phone line has more languages.", "Les textos sont en français et en anglais. La ligne téléphonique offre d’autres langues."]),
        line(["Hope for Wellness, for all Indigenous people", "Ligne d’écoute d’espoir pour le mieux-être, pour tous les Autochtones"], [call("1-855-242-3310"), web("hope")],
          ["Phone and online chat, 24 hours a day, every day.", "Téléphone et clavardage, jour et nuit, tous les jours."],
          ["English and French. By phone, you can ask for Cree, Ojibway or Inuktitut, but not at all hours.", "Français et anglais. Au téléphone, vous pouvez demander le cri, l’ojibwé ou l’inuktitut, mais pas à toute heure."]),
      ],
    },
    {
      title: ["Abuse or violence", "Violence ou mauvais traitements"],
      parts: [
        line(["Find a shelter near you", "Trouver une maison d’hébergement près de chez vous"], [web("shelter")],
          ["ShelterSafe has a map of shelters for women and their children.", "Hébergement femmes offre une carte des maisons d’hébergement pour les femmes et leurs enfants."],
          ["Not sure a shelter takes you, or need an accessible room? Call and ask, or call 2-1-1.", "Vous ne savez pas si une maison peut vous accueillir, ou il vous faut une chambre accessible? Appelez pour demander, ou appelez le 2-1-1."]),
        { group: "abuse", title: ["Abuse lines by province and territory", "Lignes contre la violence par province et territoire"] },
        { links: [web("shelterLines"), web("violence")] },
        line(["Canadian Human Trafficking Hotline", "Ligne d’urgence canadienne contre la traite des personnes"], [call("1-833-900-1010"), web("trafficking")], ALWAYS, ["Confidential. It is not run by the government or police.", "Confidentiel. Elle n’est gérée ni par le gouvernement ni par la police."]),
        line(["If someone checks your phone or computer", "Si quelqu’un surveille votre téléphone ou votre ordinateur"], [web("staySafe")],
          ["This page may show in your browser history. A private window can help, but nothing is 100% secure. A device that person cannot reach is safer.", "Cette page peut paraître dans votre historique. Une fenêtre de navigation privée peut aider, mais rien n’est sûr à 100 %. Un appareil hors de portée de cette personne est plus sûr."]),
      ],
    },
    {
      id: "food",
      title: ["No food, no place to sleep or no money today", "Pas de nourriture, d’endroit où dormir ou d’argent aujourd’hui"],
      parts: [
        line(["2-1-1: food banks, shelters and local help", "2-1-1 : banques alimentaires, refuges et aide locale"], [call("2-1-1"), web("n211")],
          ["Free and confidential. You do not have to give your name.", "Gratuit et confidentiel. Vous n’avez pas à donner votre nom."],
          ["In most of Canada it is open 24 hours a day, in more than 150 languages.", "Dans la plupart des régions du Canada, c’est ouvert jour et nuit, dans plus de 150 langues."],
          ["Text and chat are not offered everywhere. Open your province below for its ways to reach 2-1-1.", "Le texto et le clavardage ne sont pas offerts partout. Ouvrez votre province ci-dessous pour voir comment joindre le 2-1-1."]),
        para("Open your province or territory for its income help line. Many are closed on evenings and weekends. Each program decides who it can help.", "Ouvrez votre province ou territoire pour voir sa ligne d’aide au revenu. Plusieurs sont fermées le soir et la fin de semaine. Chaque programme décide qui il peut aider."),
        { provinces: "help" },
      ],
    },
    {
      title: ["Poisoning, or a health question that is not a 911 emergency", "Empoisonnement, ou question de santé qui n’exige pas le 911"],
      parts: [
        line(["Poison centre", "Centre antipoison"], [call("1-844-764-7669", "1-844-POISON-X"), call("1-800-463-5060", "in Quebec", "au Québec"), web("poison")], ALWAYS,
          ["In Nunavut, call your local health centre.", "Au Nunavut, appelez votre centre de santé local."],
          ["If the person is unconscious, not breathing or having a seizure, call 911. In Nunavut, call your local ambulance number. If you do not know it, call 1-867-979-1111.", "Si la personne est inconsciente, ne respire plus ou fait une crise convulsive, appelez le 911. Au Nunavut, appelez le numéro local de l’ambulance. Si vous ne le connaissez pas, appelez le 1-867-979-1111."]),
        para("For other health questions, call 8-1-1 to speak with a nurse. Manitoba uses a different number. We could not confirm 8-1-1 in Nunavut.", "Pour les autres questions de santé, appelez le 8-1-1 pour parler à une infirmière ou un infirmier. Le Manitoba utilise un autre numéro. Nous n’avons pas pu confirmer le 8-1-1 au Nunavut."),
        { group: "health", title: ["Health lines by province and territory, with TTY and relay", "Lignes santé par province et territoire, avec ATS et relais"] },
      ],
    },
    {
      title: ["Running out of medicine or supplies", "Bientôt à court de médicaments ou de fournitures"],
      parts: [
        para("Ask a pharmacist first. Rules differ by province. If no pharmacy is open, call 8-1-1 and ask what to do. In Manitoba, call 1-888-315-9257. In Nunavut, call your local health centre.", "Demandez d’abord à un pharmacien. Les règles changent selon la province. Si aucune pharmacie n’est ouverte, appelez le 8-1-1 et demandez quoi faire. Au Manitoba, appelez le 1-888-315-9257. Au Nunavut, appelez votre centre de santé local."),
        para("The same goes for medical supplies or equipment. If you are in danger without it, call 911. In Nunavut, call your local ambulance number. If you do not know it, call 1-867-979-1111.", "Faites de même pour les fournitures ou l’équipement médical. Si vous êtes en danger sans cela, appelez le 911. Au Nunavut, appelez le numéro local de l’ambulance. Si vous ne le connaissez pas, appelez le 1-867-979-1111."),
        line(["Alberta", "Alberta"], [web("abPharm"), call("1-866-644-5135", "no money for medicine or medical supplies", "pas d’argent pour des médicaments ou des fournitures médicales")],
          ["Pharmacists can prescribe a medicine in an emergency.", "Les pharmaciens peuvent prescrire un médicament en cas d’urgence."]),
        line(["British Columbia", "Colombie-Britannique"], [web("bcPharm")],
          ["A pharmacy can give a short emergency supply of medicine you urgently need, until your prescription is filled.", "Une pharmacie peut donner une petite provision d’urgence d’un médicament dont vous avez un besoin urgent, en attendant que le pharmacien prépare votre ordonnance."]),
        line(["New Brunswick", "Nouveau-Brunswick"], [call("811"), web("nbVirtual")],
          ["No family doctor or nurse practitioner? You can call 811 to book a prescription renewal appointment.", "Pas de médecin de famille ni d’infirmière praticienne? Vous pouvez appeler le 811 pour prendre un rendez-vous de renouvellement d’ordonnance."]),
        line(["Ontario", "Ontario"], [web("onMoney")],
          ["People approved for emergency assistance get a drug card. It pays part of the cost of prescriptions.", "Les personnes approuvées pour l’aide d’urgence reçoivent une carte-médicaments. Elle paie une partie du coût des ordonnances."]),
      ],
    },
    {
      title: ["Watch for scams", "Attention aux fraudes"],
      parts: [para("No one should ask you to pay to use the help lines on this page. Your phone plan may still charge for some calls or texts.", "Personne ne devrait vous demander de payer pour utiliser les lignes d’aide de cette page. Votre forfait peut quand même facturer certains appels ou textos.")],
    },
  ];

  function page(lang, _opts) {
    const l = lang === "fr" ? "fr" : "en", at = l === "fr" ? 1 : 0;
    const one = (w) => w.source
      ? `<a class="guide-link fh-link" href="${esc(SOURCES[w.source][l].url)}">${esc(SOURCES[w.source][l].label)}</a>`
      : `<a class="guide-link fh-link" href="${esc(w.href)}">${esc(w[l])}</a>`;
    const ways = (links) => (links.length ? `<div class="fh-links">${links.map(one).join("")}</div>` : "");
    const facts = (items) => (items.length ? `<ul>${items.map((f) => `<li>${esc(f[at])}</li>`).join("")}</ul>` : "");
    const lineHtml = (x, tag) => `<${tag} class="topic-sub">${esc(x.title[at])}</${tag}>${ways(x.links)}${facts(x.facts)}`;
    const more = (title, body) => `<details class="topic-more"><summary>${esc(title)}</summary>${body}</details>`;
    const part = (x) => {
      if (x.para) return `<p>${esc(x.para[at])}</p>`;
      // Keep the rows closed when the food section is the jump target.
      if (x.provinces) return `<div>${PROVINCES.map((p) => more(p.name[l], p[x.provinces].map((y) => lineHtml(y, "h3")).join(""))).join("\n")}</div>`;
      if (x.group) return more(x.title[at], PROVINCES.map((p) => `<h3 class="topic-sub">${esc(p.name[l])}</h3>${p[x.group].map((y) => lineHtml(y, "h4")).join("")}`).join("\n"));
      return x.title ? lineHtml(x, "h3") : ways(x.links);
    };
    return {
      kicker: NAMES[l],
      title: at ? "De l’aide, maintenant" : "Get help now",
      lede: at
        ? "Des numéros à appeler ou à texter si vous ne pouvez pas attendre. Vous n’avez pas à répondre à des questions d’abord. Vérifiés en décembre 2026."
        : "Numbers to call or text if you cannot wait. No questions to answer first. Checked in December 2026.",
      blocksHtml: `<p><a class="guide-link" href="#food">${at ? "De la nourriture ou un endroit où dormir ce soir" : "Food or a place to sleep tonight"}</a></p>\n` +
        SECTIONS.map((s) => s.id
          ? `<section class="legal-block" id="${s.id}" tabindex="-1" aria-labelledby="${s.id}-title"><h2 id="${s.id}-title">${esc(s.title[at])}</h2>${s.parts.map(part).join("\n")}</section>`
          : `<div class="legal-block"><h2>${esc(s.title[at])}</h2>${s.parts.map(part).join("\n")}</div>`).join("\n"),
    };
  }

  return { PATHS, NAMES, CHECKED, PROVINCES, SOURCES, page };
});
