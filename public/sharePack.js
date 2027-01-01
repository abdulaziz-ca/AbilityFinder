/* Share pack for clinics, social workers and community groups: /share and
   /fr/partager, with a one-page sheet to print. The same page shape as
   public/sitePages.js. Facts and where they come from:
   research/2026-12-next/SHARE-PACK.md. No amounts, no counts typed by hand. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.AbilityFinderSharePack = factory();
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const EMAIL = "feedback@abilityfinder.ca";
  const ADDRESS = "https://abilityfinder.ca/";
  const ADDRESS_FR = `${ADDRESS}?lang=fr`; // the site opens in French
  const QR = "/qr-home.svg", QR_FR = "/qr-home-fr.svg"; // both from scripts/make-qr.js
  const PATHS = { en: "/share", fr: "/fr/partager" };
  const NAMES = { en: "Share AbilityFinder", fr: "Faire connaître AbilityFinder" };

  const esc = (text) => String(text).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const list = (items) => `<ul>${items.map((x) => `<li>${x}</li>`).join("")}</ul>`;
  const link = (href, text) => `<a class="guide-link" href="${href}">${text}</a>`;

  const MESSAGES = {
    en: `AbilityFinder is a free website that helps people find disability benefits in Canada.

Answer a few questions and it shows programs that may fit. Each guide links to the program's official page.

No account is needed. It is not a government service. Each program decides who can get it.

${ADDRESS}

No internet? Call 2-1-1. It is free and confidential, and can point you to local services.`,
    fr: `AbilityFinder est un site Web gratuit qui aide à trouver des prestations pour personnes handicapées au Canada.

Répondez à quelques questions pour voir les programmes qui pourraient vous convenir. Chaque guide contient un lien vers la page officielle du programme. De nombreux guides sont en anglais.

Aucun compte n’est requis. Ce n’est pas un service du gouvernement. Chaque programme décide qui peut y avoir droit.

${ADDRESS_FR}

Pas d’accès à Internet? Composez le 2-1-1. C’est gratuit et confidentiel, et on peut vous diriger vers des services près de chez vous.`,
  };
  const EMBED = {
    en: `<iframe src="${ADDRESS}embed" title="AbilityFinder benefit check" width="100%" height="360" style="border:0" loading="lazy"></iframe>`,
    fr: `<iframe src="${ADDRESS}embed" title="AbilityFinder, en anglais" width="100%" height="360" style="border:0" loading="lazy"></iframe>`,
  };

  const SHEET = {
    en: {
      title: "Find disability benefits in Canada",
      what: "AbilityFinder is a free website. It helps disabled people, and those who help them, find programs and see how to apply.",
      stepsTitle: "How it works",
      steps: [
        "Go to <b>abilityfinder.ca</b> on a phone or computer.",
        "Answer a few questions. It does not ask for your name.",
        "See programs that may fit. Each guide links to the official page.",
      ],
      scan: "Scan this code with a phone camera, or type this address:",
      alt: "QR code that opens abilityfinder.ca",
      facts: "Free. No account. No government affiliation.",
      decides: "AbilityFinder does not decide who gets a benefit. Each program decides.",
      offlineTitle: "No internet?",
      offline: "Call <b>2-1-1</b>. It is free and confidential, and can point you to local services. It is a separate service.",
      fix: "See a mistake? Write to",
    },
    fr: {
      title: "Trouvez des prestations pour personnes handicapées",
      what: "AbilityFinder est un site Web gratuit. Il aide les personnes handicapées, et celles qui les aident, à trouver des programmes au Canada et à voir comment faire une demande.",
      stepsTitle: "Comment ça marche",
      steps: [
        "Allez à <b>abilityfinder.ca/?lang=fr</b> sur un téléphone ou un ordinateur.",
        "Répondez à quelques questions. Le site ne demande pas votre nom.",
        "Voyez les programmes qui pourraient convenir. Chaque guide contient un lien vers la page officielle du programme. De nombreux guides sont en anglais.",
      ],
      scan: "Balayez ce code avec l’appareil photo d’un téléphone, ou tapez cette adresse",
      alt: "Code QR qui ouvre AbilityFinder en français",
      facts: "Gratuit. Sans compte. Aucun lien avec un gouvernement.",
      decides: "AbilityFinder ne décide pas qui reçoit une prestation. Chaque programme décide.",
      offlineTitle: "Pas d’accès à Internet?",
      offline: "Composez le <b>2-1-1</b>. C’est gratuit et confidentiel, et on peut vous diriger vers des services près de chez vous. C’est un service distinct.",
      fix: "Vous voyez une erreur? Écrivez à",
    },
  };

  function sheet(lang) {
    const s = SHEET[lang];
    return `<section class="share-pack share-sheet" aria-labelledby="share-sheet-title">
<h3 class="share-title" id="share-sheet-title">${s.title}</h3>
<p>${s.what}</p>
<h4>${s.stepsTitle}</h4>
<ol>${s.steps.map((x) => `<li>${x}</li>`).join("")}</ol>
<div class="share-scan"><img src="${lang === "fr" ? QR_FR : QR}" alt="${s.alt}" width="190" height="190"><div><p>${s.scan}</p><p class="share-address">abilityfinder.ca${lang === "fr" ? "/?lang=fr" : ""}</p></div></div>
<p class="share-facts"><b>${s.facts}</b></p>
<p>${s.decides}</p>
<h4>${s.offlineTitle}</h4>
<p>${s.offline}</p>
<p class="share-fix">${s.fix} <b>${EMAIL}</b></p>
</section>`;
  }

  /* A labelled read-only box and its copy button. The page script finds the box by
     the id in data-share-copy and writes data-copied or data-failed in the status line. */
  function copyBox(id, label, text, rows, ui, textLang) {
    return `<div class="share-pack share-copy">
<label for="${id}">${label}</label>
<textarea class="text-input" id="${id}" rows="${rows}" readonly${textLang ? ` lang="${textLang}"` : ""}>${esc(text)}</textarea>
<button class="btn btn-secondary" type="button" data-share-copy="${id}" aria-describedby="${id}-status">${ui.button}</button>
<p class="share-status" id="${id}-status" role="status" data-copied="${ui.copied}" data-failed="${ui.failed}"></p>
</div>`;
  }

  /* options.stats: { programs, communities }, counted by the caller from the catalogue. */
  function page(lang, options) {
    const fr = lang === "fr", code = fr ? "fr" : "en";
    const stats = (options && options.stats) || {};
    const counted = [stats.programs, stats.communities].every((n) => Number.isInteger(n) && n > 0);
    const num = (n) => new Intl.NumberFormat(`${code}-CA`).format(n);
    const print = (text) => `<p class="share-pack share-actions"><button class="btn btn-primary" type="button" data-share-print>${text}</button></p>`;

    if (fr) {
      const ui = { button: "Copier", copied: "Copié.", failed: "La copie n’a pas fonctionné. Sélectionnez le texte et copiez-le." };
      return {
        kicker: "Pour les cliniques et les organismes",
        title: "Faites connaître AbilityFinder",
        lede: "Une feuille à imprimer et un texte à copier, pour les cliniques, les travailleurs sociaux et les groupes communautaires.",
        blocks: [
          ["Ce qu’est AbilityFinder", `<p>Un site gratuit et indépendant qui aide à trouver des prestations pour personnes handicapées au Canada.</p><p>La personne répond à quelques questions et voit les programmes qui pourraient convenir. Chaque guide contient un lien vers la page officielle du programme. De nombreux guides sont en anglais.</p>${counted ? `<p>Le catalogue compte ${num(stats.programs)} programmes, dont des programmes locaux dans ${num(stats.communities)} villes et régions.</p>` : ""}`],
          ["La feuille à imprimer", `<p>Une page, format lettre, en noir et blanc. Vous pouvez la photocopier et la distribuer.</p>${print("Imprimer la feuille")}<p>${link(PATHS.en, "Imprimer la feuille en anglais")}</p>${sheet("fr")}`, "share-print-block"],
          ["Texte pour un courriel ou une infolettre", `${copyBox("share-text-fr", "Texte en français", MESSAGES.fr, 14, ui)}${copyBox("share-text-en", "Texte en anglais", MESSAGES.en, 13, ui, "en")}`],
          ["Créer un lien vers le site", `<p>Vous pouvez créer un lien vers ${link(ADDRESS_FR, "abilityfinder.ca/?lang=fr")} ou l’ajouter à une liste de ressources. Vous n’avez pas à demander la permission.</p><p>Chaque guide a aussi sa propre adresse, qui ne change pas. ${link("/guides/", "Voir tous les guides")}</p>`],
          ["Ajouter la carte à votre site", `<p>Cette petite carte mène aux questions d’AbilityFinder. Elle est en anglais seulement.</p>${copyBox("share-embed", "Code à coller dans votre page", EMBED.fr, 5, ui)}`],
          ["Ce qu’il ne faut pas faire", list([
            "Ne dites pas qu’AbilityFinder a approuvé une personne. Le site ne peut pas le faire. Seul le programme décide.",
            "N’entrez pas les renseignements d’une personne sans son consentement.",
            "N’écrivez pas de renseignements sur une personne à l’assistant ni dans le formulaire de commentaires. Ce que vous y envoyez quitte l’appareil.",
          ])],
          ["Sur un ordinateur partagé", `<p>Les réponses restent dans le navigateur de cet appareil. La prochaine personne pourrait les voir. Effacez-les avant de partir.</p><ol><li>Sur ${link(ADDRESS_FR, "abilityfinder.ca")}, choisissez <b>Recommencer</b> sous les résultats, ou le nom <b>AbilityFinder</b> en haut de la page.</li><li>Si le site demande de confirmer, acceptez. Cela efface les réponses, la dernière recherche, le suivi des demandes et les brouillons de lettres de cet onglet.</li><li>Effacez ensuite les données de ce site dans le navigateur. Cela enlève aussi les réglages d’affichage et la langue.</li><li>Supprimez les fichiers téléchargés et ramassez les feuilles imprimées.</li></ol><p>Rien ne peut être récupéré ensuite. Si la personne veut garder son travail, ${link("/?view=backup&lang=fr", "faites d’abord une sauvegarde")}.</p><p>${link("/fr/confidentialite", "Lire la page sur la confidentialité")}</p>`],
          ["Une erreur ou une question?", `<p>Écrivez à ${link(`mailto:${EMAIL}`, EMAIL)}. N’envoyez pas de renseignements sur une personne que vous aidez.</p>`],
        ],
      };
    }
    const ui = { button: "Copy", copied: "Copied.", failed: "Copying did not work. Select the text and copy it." };
    return {
      kicker: "For clinics and community groups",
      title: "Share AbilityFinder",
      lede: "A sheet to print and words to copy, for clinics, social workers and community groups.",
      blocks: [
        ["What AbilityFinder is", `<p>A free, independent website that helps people find disability benefits in Canada.</p><p>The person answers a few questions and sees programs that may fit. Each guide links to the official page.</p>${counted ? `<p>The catalogue lists ${num(stats.programs)} programs, including local programs in ${num(stats.communities)} cities and regions.</p>` : ""}`],
        ["The sheet to print", `<p>One letter-size page, in black and white. You can photocopy it and hand it out.</p>${print("Print the sheet")}<p>${link(PATHS.fr, "Print the sheet in French")}</p>${sheet("en")}`, "share-print-block"],
        ["Words for an email or newsletter", `${copyBox("share-text-en", "Text in English", MESSAGES.en, 13, ui)}${copyBox("share-text-fr", "Text in French", MESSAGES.fr, 14, ui, "fr")}`],
        ["Link to the site", `<p>You can link to ${link(ADDRESS, "abilityfinder.ca")} or add it to a resource list. You don't need to ask.</p><p>Each guide also has its own address that stays the same. ${link("/guides/", "See all guides")}</p>`],
        ["Add the card to your website", `<p>This small card leads to the AbilityFinder questions. It is in English only.</p>${copyBox("share-embed", "Code to paste into your page", EMBED.en, 5, ui)}`],
        ["What not to do", list([
          "Don't say AbilityFinder approved someone. It can't. Only the program decides.",
          "Don't enter a person's details without their consent.",
          "Don't type details about a person into the assistant or the feedback form. What you send there leaves the device.",
        ])],
        ["On a shared computer", `<p>Answers stay in the browser on that device. The next person could see them. Clear them before you leave.</p><ol><li>On ${link(ADDRESS, "abilityfinder.ca")}, choose <b>Start over</b> under the results, or the name <b>AbilityFinder</b> at the top of the page.</li><li>If the site asks you to confirm, accept. This clears the answers, the last program search, tracked applications and letter drafts in that tab.</li><li>Then clear this site's data in the browser. That also removes display settings and the language choice.</li><li>Delete downloaded files and pick up printed pages.</li></ol><p>Nothing can be brought back afterwards. If the person wants to keep their work, ${link("/?view=backup&lang=en", "save a backup first")}.</p><p>${link("/privacy", "Read the privacy page")}</p>`],
        ["A mistake or a question?", `<p>Write to ${link(`mailto:${EMAIL}`, EMAIL)}. Don't send details about a person you help.</p>`],
      ],
    };
  }

  return { EMAIL, ADDRESS, ADDRESS_FR, QR, QR_FR, PATHS, NAMES, MESSAGES, EMBED, page };
});
