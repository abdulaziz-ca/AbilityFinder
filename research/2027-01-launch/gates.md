# Match gates for `public/app.js`

Add these properties to `REQS`. No new question or stored answer is needed. Do not add these gates to `FACT_REGISTRY`. A general disability record is not the same as the medical form a program asks for.

```js
  eiSicknessWork: {
    met: () => false,
    unmet: () => LANG === "fr"
      ? "Vérifiez les heures assurables, la baisse de revenu et le certificat médical."
      : "Check insured hours, the drop in pay and the medical certificate.",
  },
  eiCaregivingWork: {
    met: () => false,
    unmet: () => LANG === "fr"
      ? "Vérifiez les règles de travail, le lien avec la personne et le certificat médical."
      : "Check the work rules, the family tie and the medical certificate.",
  },
  oasGisAge: {
    met: () => answers.ageBand === "65plus",
    fixed: () => Boolean(answers.ageBand) && answers.ageBand !== "65plus",
    unmet: () => LANG === "fr"
      ? "La pension et le supplément sont pour les personnes de 65 ans ou plus."
      : "The pension and supplement are for people aged 65 or older.",
  },
  oasGisIncomeResidence: {
    met: () => false,
    unmet: () => LANG === "fr"
      ? "Vérifiez les règles de revenu, de statut et de résidence."
      : "Check income, status and years of residence.",
  },
  vacServiceCheck: {
    met: () => false,
    unmet: () => LANG === "fr"
      ? "Vérifiez si le lien entre le problème de santé et le service répond aux règles."
      : "Check whether the health condition is linked to service under the program rules.",
  },
  nihbClientCheck: {
    met: () => false,
    unmet: () => LANG === "fr"
      ? "Vérifiez la résidence et les règles d’inscription ou de reconnaissance."
      : "Check residence and the registration or recognition rules.",
  },
  jordanChildProfile: {
    met: () => answers.forWho === "child",
    fixed: () => Boolean(answers.forWho) && answers.forWho !== "child",
    unmet: () => LANG === "fr"
      ? "Ce guide s’affiche dans les résultats pour votre enfant."
      : "This guide appears in results for your child.",
  },
  jordanFirstNationCheck: {
    met: () => false,
    unmet: () => LANG === "fr"
      ? "Vérifiez l’âge de l’enfant, son lieu de résidence et son lien avec une Première Nation."
      : "Check the child's age, residence and link to a First Nation.",
  },
```

Add this at the start of `benefitInResultsScope(b, model)`. This keeps the three manual checks out of normal results, totals, print plans and scenario comparisons. An exact age answer of `65plus` opens the OAS/GIS card, not a ready match. The guide and Browse entry stay open to all, including ages `19to59` and `60to64` reading about the separate Allowance.

```js
  if (b.id === "oas-gis" && model.ageBand !== "65plus") return false;
  if (["veterans-disability", "nihb", "jordans-principle"].includes(b.id)) return false;
```

Use one closed disclosure. Do not add these to G3, which is only for known contradictions. There is no honest way to target NIHB by identity with current answers. The disclosure adds one line when closed, not three cards. Jordan's Principle is absent for `self`, `family` or a missing `forWho`. Being someone's child does not settle age of majority. None of these rules restrict access from Browse or direct guide links.

Add this before `renderResults()` and call it once just after `html += renderNotNow(groups.g3);` with `html += renderFederalChecks(browseCatalog(), answers);`.

```js
function renderFederalChecks(catalog, model) {
  const fr = LANG === "fr";
  const checks = [
    ["veterans-disability", "Check if you have a health condition linked to military or other service.",
      "À vérifier si vous avez un problème de santé lié à votre service militaire ou à un autre service."],
    ["nihb", "Check the rules for registered First Nations people, recognized Inuit and children under two.",
      "Vérifiez les règles pour les membres inscrits des Premières Nations, les Inuit reconnus et les enfants de moins de deux ans."],
    ...(model.forWho === "child" ? [["jordans-principle", "Check if your First Nations child needs help to get a service.",
      "À vérifier si votre enfant des Premières Nations a besoin d’aide pour obtenir un service."]] : []),
  ];
  const rows = checks.flatMap(([id, en, ca]) => {
    const b = catalog.find(record => record.id === id);
    if (!b) return [];
    return [`<li class="compact-row"><b${recAttr(b)}>${reqEscape(b.name)}</b> ${reqEscape(fr ? ca : en)} ${guideLink(b)}</li>`];
  });
  if (!rows.length) return "";
  return `<details class="result-group result-group-later">
    <summary>${fr ? "Vérifiez si ces programmes vous concernent" : "Check if this is you"}</summary>
    <ul class="compact-rows">${rows.join("")}</ul>
  </details>`;
}
```

EI stays conditional even if a person marks `working` or `unableToWork`. Neither answer settles insured work or pay loss, and the caregiver can be someone other than the subject. `income`, `province` and `citizenPR` do not settle OAS/GIS: they do not capture exact net income, sponsorship or years of residence. Check both designs, Browse, print and compare after merge. Use the French display title from `french.json` once a record translation lookup exists. Gate text above follows the interface language.
