/* Privacy, About and Contact: the one source for the in-app pages and for the
   permanent pages (/privacy, /about, /contact and their French twins) that
   scripts/gen-guide-pages.js writes. Say only what the site really does:
   test/privacy-contract.test.js and test/site-pages.test.js guard the claims.
   Who runs it and who pays: owner decision 2026-12-31. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.AbilityFinderSitePages = factory();
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const EMAIL = "feedback@abilityfinder.ca";
  const PATHS = {
    privacy: { en: "/privacy", fr: "/fr/confidentialite" },
    about: { en: "/about", fr: "/fr/a-propos" },
    contact: { en: "/contact", fr: "/fr/contact" },
  };
  const NAMES = {
    privacy: { en: "Privacy & disclaimer", fr: "Confidentialité et avis" },
    about: { en: "About", fr: "À propos" },
    contact: { en: "Contact", fr: "Nous joindre" },
  };
  const mail = `<a class="guide-link" href="mailto:${EMAIL}">${EMAIL}</a>`;
  const list = (items) => `<ul>${items.map((x) => `<li>${x}</li>`).join("")}</ul>`;

  /* o.t(key): interface wording in this language. o.review: { checked, rest, month }.
     o.inApp: links that move inside the app are buttons there. */
  function page(id, lang, o) {
    const fr = lang === "fr";
    const to = (pageId, text) => `<a class="guide-link" href="${PATHS[pageId][lang]}">${text}</a>`;
    const form = (text) => o.inApp
      ? `<button class="linklike js-feedback" type="button">${text}</button>`
      : `<a class="guide-link" href="/?view=feedback&lang=${lang}">${text}</a>`;
    const backup = o.inApp
      ? `<button class="btn btn-ghost" type="button" data-info-nav="backup">${o.t("backup.link")}</button>`
      : `<p><a class="guide-link" href="/?view=backup&lang=${lang}">${o.t("backup.link")}</a></p>`;

    if (id === "privacy") return fr ? {
      kicker: "Confidentialité et avis",
      title: "Vos renseignements restent avec vous",
      lede: "Pas de compte, pas de publicité, pas de témoins de suivi. Voici comment le site fonctionne.",
      blocks: [
        ["Ce qui reste sur votre appareil", `<p>Vos réponses, votre progression, vos favoris, vos réglages, vos dates de renouvellement et vos recherches dans le catalogue restent dans <b>votre navigateur</b>. Les notes de préparation au crédit d’impôt pour personnes handicapées (CIPH) restent dans cet onglet, jusqu’à sa fermeture.</p><p>Si vous cherchez un professionnel dans Google Maps ou utilisez une voix à distance pour la lecture, des renseignements peuvent être envoyés à ces services. Voyez les sections ci-dessous.</p><p>${o.t("letter.storage")}</p>`],
        [o.t("backup.title"), `<p>${o.t("backup.privacy")}</p>${backup}`],
        ["Deux façons facultatives d’envoyer des renseignements", `<p><b>L’assistant.</b> Vous devez d’abord accepter l’envoi. Chaque fois que vous envoyez un message, la conversation en cours (jusqu’à 20 messages) passe par notre serveur. Nous transmettons seulement la partie la plus récente (jusqu’à 8 000 caractères) au <b>service d’IA de Cloudflare</b>. Nous n’enregistrons pas la conversation. ${o.t("ask.consentLead")} <b>N’écrivez pas votre nom, votre adresse ni des détails de santé que vous préférez garder pour vous.</b></p><p>L’assistant peut <b>se tromper</b>. Il ne peut pas dire si vous êtes admissible. Ne vous fiez pas à lui pour un montant : consultez le guide et la page officielle.</p><p><b>Le formulaire de commentaires.</b> Il envoie le sujet, votre message et votre courriel, si vous l’indiquez. Le tout est envoyé par courriel à AbilityFinder, et le service de courriel peut en garder une copie. Si vous choisissez d’ouvrir votre application de courriel, le formulaire ne passe pas par notre serveur.</p>`],
        [o.t("privacy.technical"), `<p>${o.t("privacy.rateLimit")} ${o.t("privacy.serverLogs")}</p><p>Le site utilise <b>Cloudflare Web Analytics</b> pour compter les visites et voir quelles adresses du site sont ouvertes. Cet outil n’utilise pas de témoins, ne vous suit pas sur d’autres sites et ne voit jamais vos réponses. Il enregistre par exemple l’adresse de la page, le site d’où vous venez, votre pays, votre type d’appareil et de navigateur, et la vitesse de chargement. Nous conservons les totaux de chaque jour, comme le nombre de visites, les pages ouvertes et les pays. Ce sont des comptes, pas des profils de personnes.</p>`],
        ["Pas de publicité, pas de témoins de suivi", `<p>Nous ne vendons pas vos données. Les polices et les fichiers viennent de ce site. Le seul script externe est le compteur de visites de Cloudflare, décrit ci-dessus.</p>`],
        ["Votre position", `<p>Le site demande votre position seulement si <b>vous touchez</b> « Utiliser ma position ». Votre code postal et votre position ne sont ni enregistrés ni envoyés à AbilityFinder. Si vous ouvrez une recherche sur la carte, Google reçoit ce que vous cherchez, par exemple le type de professionnel de la santé. Le site le choisit parfois selon le handicap que vous avez indiqué. Google reçoit aussi votre position, votre code postal, ou votre ville et votre province. Ses propres règles s’appliquent.</p>`],
        ["Lecture à voix haute", `<p>La voix vient de votre navigateur ou de votre appareil. Avec certaines voix, le texte de la page est envoyé à l’entreprise qui fournit la voix. Il peut contenir vos réponses si elles sont affichées. Rien n’est envoyé à AbilityFinder.</p>`],
        ["Liens vers d’autres sites", `<p>Les liens officiels ouvrent d’autres sites. Leurs propres règles de confidentialité s’appliquent.</p>`],
        ["Effacer vos données", `<p>Choisissez <b>Recommencer</b> dans l’application pour effacer vos réponses, ou effacez les données de ce site dans votre navigateur. Nous ne pouvons pas les récupérer ensuite.</p>`],
        ["Avis important", `<p>AbilityFinder est un outil gratuit. Il ne donne <b>pas</b> de conseils juridiques, médicaux ou financiers et n’est affilié à aucun gouvernement.</p><p>Les montants sont des montants ou des limites publiés, pas une estimation de ce que vous recevrez. Les règles changent. Vérifiez toujours la page officielle avant de faire une demande.</p>`],
        ["Les commentaires que vous envoyez, et vos choix", `<p>Nous gardons les courriels de commentaires pendant <b>12 mois</b> au maximum, puis nous les supprimons. Vous pouvez demander en tout temps de voir, de corriger ou de supprimer ce que vous nous avez envoyé.</p><p>Cloudflare et notre fournisseur de courriel peuvent traiter les commentaires et les messages à l’assistant sur des ordinateurs situés hors de votre province ou hors du Canada.</p>`],
        ["Une question ou une plainte sur la confidentialité?", `<p>La personne qui gère AbilityFinder est responsable de la protection des renseignements personnels. Écrivez à ${mail}.</p><p>Si notre réponse ne règle pas le problème, vous pouvez aussi vous adresser au commissariat à la protection de la vie privée du Canada ou à l’organisme responsable de votre province. Au Québec, c’est la Commission d’accès à l’information.</p>`],
      ],
    } : {
      kicker: "Privacy & disclaimer",
      title: "Your information stays with you",
      lede: "No account, no ads, no tracking cookies. Here is how the site works.",
      blocks: [
        ["What stays on your device", `<p>Your answers, progress, bookmarks, settings, renewal dates and searches in the program list stay in <b>your own browser</b>. Your Disability Tax Credit (DTC) prep notes stay in this tab until you close it.</p><p>If you use Google Maps to find a practitioner, or use a remote voice to read aloud, those services may receive some data. See below.</p><p>${o.t("letter.storage")}</p>`],
        [o.t("backup.title"), `<p>${o.t("backup.privacy")}</p>${backup}`],
        ["Two optional ways information leaves your browser", `<p><b>The assistant.</b> You must agree before you can use it. Each time you send a message, the current conversation (up to 20 messages) goes to our server. We pass only the most recent part (up to 8,000 characters) to <b>Cloudflare AI</b>. We don't save the conversation. ${o.t("ask.consentLead")} <b>Please don't type your name, address, or health details you would rather not send.</b></p><p>The assistant can be <b>wrong</b>. It can't tell you whether you qualify. Don't rely on it for a dollar amount: check the guide and the official page.</p><p><b>The feedback form.</b> It sends the topic, your message and your email, if you give one. Your feedback is emailed to AbilityFinder, and the mail provider may keep a copy. If you choose “Open my email app instead”, the form does not go through our server.</p>`],
        [o.t("privacy.technical"), `<p>${o.t("privacy.rateLimit")} ${o.t("privacy.serverLogs")}</p><p>The site uses <b>Cloudflare Web Analytics</b> to count visits and see which addresses on the site are opened. It does not use cookies, does not follow you to other websites, and never sees your answers. It records things like the page address, the website that sent you here, your country, your type of device and browser, and how fast the page loaded. We keep the totals for each day, such as the number of visits, the pages opened and the countries. These are counts, not profiles of people.</p>`],
        ["No ads, no tracking cookies", `<p>We never sell your data. Fonts and files come from this site itself. The one outside script is Cloudflare's visit counter, described above.</p>`],
        ["Your location", `<p>The site asks for your location only when <b>you tap</b> “Use my location”. Your postal code and location are not saved or sent to AbilityFinder. If you open a map search, Google gets what you are looking for, such as the type of health professional. The site sometimes picks that from the disability you chose. Google also gets your location, your postal code, or your city and province. Its own privacy policy applies.</p>`],
        ["Read aloud", `<p>The voice comes from your browser or device. With some voices, the words on the page are sent to the company that provides the voice. That can include your answers if they are on the page. Nothing is sent to AbilityFinder.</p>`],
        ["Links to other sites", `<p>Official links open other websites. Their own privacy policies apply there.</p>`],
        ["Clearing your data", `<p>Choose <b>Start over</b> in the app to wipe your answers, or clear this site's data in your browser. We can't get them back afterwards.</p>`],
        ["Important disclaimer", `<p>AbilityFinder is a free helper tool. It is <b>not</b> legal, medical, or financial advice, and it is not affiliated with any government.</p><p>Dollar figures are published amounts or limits, not an estimate of what you will get. Rules change. Always check the official page before you apply.</p>`],
        ["Feedback you send us, and your choices", `<p>We keep feedback emails for up to <b>12 months</b>, then delete them. You can ask to see, correct or delete what you sent us at any time.</p><p>Cloudflare and our email provider may handle feedback and assistant messages on computers outside your province or outside Canada.</p>`],
        ["A privacy question or complaint?", `<p>The person who runs AbilityFinder is responsible for privacy. Write to ${mail}.</p><p>If our answer does not settle it, you can also contact the privacy commissioner for Canada or for your province.</p>`],
      ],
    };

    if (id === "about") {
      const r = o.review;
      return fr ? {
        kicker: "À propos",
        title: "De l’aide claire, vérifiée auprès des sources officielles",
        lede: "AbilityFinder aide à trouver des prestations pour personnes handicapées au Canada et à comprendre les prochaines étapes.",
        blocks: [
          ["Ce qu’est AbilityFinder", `<p>Un outil gratuit et indépendant. Vous répondez à quelques questions et il montre les programmes qui pourraient vous convenir. Il ne décide pas si vous êtes admissible : c’est le programme qui décide.</p><p>Le catalogue comprend des programmes fédéraux. Quelques-uns ne sont pas offerts partout. Les programmes des provinces et des villes sont ceux que nous avons pu vérifier, pas tous ceux qui existent.</p>`],
          ["Qui s’en occupe", `<p>AbilityFinder est un projet indépendant géré par une personne en Alberta. Ce n’est pas un service du gouvernement.</p>`],
          ["Qui paie", `<p>La personne qui gère le site en paie les coûts. Il n’y a ni commanditaire ni publicité. Aucun programme ne paie pour figurer ici.</p>`],
          ["Comment nous vérifions les faits", `<p>Chaque programme mène à sa page officielle. ${r.checked} programmes ont été revérifiés un par un auprès de leur source officielle. Les ${r.rest} autres ont été vérifiés lors de la revue du catalogue de ${r.month}.</p><p>Plusieurs fois par jour, un contrôle automatique vérifie une partie des liens officiels, à tour de rôle. Un lien qui fonctionne ne veut pas dire que les règles sont les mêmes. Chaque guide indique donc la date de sa dernière vérification.</p>`],
          ["Ce que nous ne faisons jamais", list(["Vendre vos données", "Demander un compte", "Montrer de la publicité", "Dire que vous êtes admissible"])],
          ["Vous voyez une erreur?", `<p>Dites-le-nous au moyen du ${form("formulaire de commentaires")} ou de la page ${to("contact", "Nous joindre")}.</p>`],
        ],
      } : {
        kicker: "About & how we verify",
        title: "Clear help, checked against official sources",
        lede: "AbilityFinder helps people find disability benefits in Canada and understand what to do next.",
        blocks: [
          ["What AbilityFinder is", `<p>A free, independent tool. You answer a few questions and it shows programs that may fit. It does not decide if you qualify. The program decides.</p><p>The catalogue includes federal programs. A few are not offered everywhere. Provincial and city programs are the ones we could check, not every one that exists.</p>`],
          ["Who runs this", `<p>AbilityFinder is an independent project run by one person in Alberta. It is not a government service.</p>`],
          ["Who pays for it", `<p>The person who runs it pays the costs. There are no sponsors, ads or paid listings.</p>`],
          ["How we verify facts", `<p>Every program links to its official page. ${r.checked} programs were individually re-checked against their official source; the remaining ${r.rest} were last checked in the ${r.month} catalogue review.</p><p>Every few hours, an automatic check tests a rotating set of official links. A working link does not mean the rules are unchanged, so each guide shows when it was last checked.</p>`],
          ["What we never do", list(["Sell your data", "Ask you to make an account", "Show ads", "Tell you that you qualify"])],
          ["Found a mistake?", `<p>Please tell us through the ${form("feedback form")} or the ${to("contact", "contact page")}.</p>`],
        ],
      };
    }

    return fr ? {
      kicker: "Nous joindre",
      title: "Écrivez-nous",
      lede: "Une erreur, un lien brisé, un programme manquant ou une question sur le site? Dites-le-nous.",
      blocks: [
        ["Par courriel", `<p>${mail}</p>`],
        ["Par formulaire", `<p>Vous préférez un formulaire? Utilisez le ${form("formulaire de commentaires")}. Votre courriel est facultatif, mais nous ne pouvons pas répondre sans lui.</p>`],
        ["Ce qui nous aide", list(["Le nom du programme ou l’adresse de la page", "Ce qui ne va pas", "Un lien officiel, si vous en avez un"])],
        ["Ce qu’il ne faut pas envoyer", `<p>N’envoyez pas de numéro d’assurance sociale, de renseignements bancaires ni de documents médicaux. Nous n’en avons jamais besoin.</p>`],
        ["Ce que nous ne pouvons pas faire", `<p>Nous ne pouvons pas voir votre dossier, remplir votre demande ni changer une décision. Communiquez avec le programme lui-même. Son guide mène à sa page officielle.</p><p><a class="guide-link" href="/?view=help&lang=${lang}">Trouver de l’aide gratuite près de chez vous</a></p>`],
        ["Besoin d’aide tout de suite?", `<p>En cas de danger immédiat, appelez le <a class="guide-link" href="tel:911">911</a>. Le Nunavut n’a pas de 911 : appelez le numéro local, ou la GRC au <a class="guide-link" href="tel:18679791111">1-867-979-1111</a>. Si vous pensez au suicide, appelez ou textez le <a class="guide-link" href="tel:988">9-8-8</a>, jour et nuit.</p><p><a class="guide-link" href="/fr/aide-maintenant">Autres numéros pour de l’aide maintenant</a></p>`],
        ["Vous représentez un organisme?", `<p>Vous pouvez créer un lien vers AbilityFinder sans demander la permission. Pour toute autre question, écrivez à la même adresse.</p><p><a class="guide-link" href="/fr/partager">Une feuille à imprimer et un texte à copier</a></p>`],
      ],
    } : {
      kicker: "Contact",
      title: "Get in touch",
      lede: "A mistake, a broken link, a missing program or a question about the site? Tell us.",
      blocks: [
        ["By email", `<p>${mail}</p>`],
        ["By form", `<p>Prefer a form? Use the ${form("feedback form")}. Your email is optional, but we can't reply without it.</p>`],
        ["What helps us", list(["The program's name or the page address", "What is wrong", "An official link, if you have one"])],
        ["What not to send", `<p>Please don't send a social insurance number, banking details or medical papers. We never need them.</p>`],
        ["What we can't do", `<p>We can't see your file, fill in your application or change a decision. Contact the program itself. Its guide links to the official page.</p><p><a class="guide-link" href="/?view=help&lang=${lang}">Find free help near you</a></p>`],
        ["Need help right now?", `<p>In immediate danger, call <a class="guide-link" href="tel:911">911</a>. Nunavut has no 911: call the local number, or the RCMP at <a class="guide-link" href="tel:18679791111">1-867-979-1111</a>. If you are thinking about suicide, call or text <a class="guide-link" href="tel:988">9-8-8</a>, day or night.</p><p><a class="guide-link" href="/help-today">More numbers for help today</a></p>`],
        ["Are you an organization?", `<p>You can link to AbilityFinder without asking. For anything else, write to the same address.</p><p><a class="guide-link" href="/share">A sheet to print and words to copy</a></p>`],
      ],
    };
  }

  const blocksHtml = (p) => p.blocks.map(([h, body]) => `<div class="legal-block"><h2>${h}</h2>${body}</div>`).join("\n");

  return { EMAIL, PATHS, NAMES, page, blocksHtml };
});
