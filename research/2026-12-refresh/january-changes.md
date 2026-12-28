# CHANGES — January 2027

Checked 2026-12-28. Research only. Use the new copy for the indicated year, not retroactively. Line numbers refer to public/data.js at review time. Quotes use the text extraction in the linked snapshots.

## `calgary-fair-entry`

<https://www.calgarytransit.com/content/transit/en/home/fares---passes/passes/low-income-monthly-pass.html> · [evidence](snapshots/january-calgary-pass.txt) · [record source](snapshots/january-calgary-fair-entry.txt)

> Starting January 1, 2027:

> $6.55 per month

> $45.85 per month

> $65.50 per month

- `public/data.js:648` — “transit $6.30–$63/mo by income band + lower-cost recreation”
  - → 2027 transit pass: $6.55–$65.50 a month by income band, plus lower-cost recreation

- `public/data.js:5487` — “Transit pass $6.30–$63/month by income band + lower-cost recreation”
  - → 2027 transit pass: $6.55–$65.50 a month by income band, plus lower-cost recreation

- `public/data.js:5492` — “Apply once through Fair Entry. The transit pass has three 2026 income bands: $6.30, $44.10 or $63.00 per month.”
  - → Apply once through Fair Entry. From January 1, 2027, the monthly pass costs $6.55, $45.85 or $65.50, depending on your income band.

- `public/data.js:5510` — “The transit pass price changes with income. There are three 2026 bands: $6.30, $44.10 or $63.00 per month.”
  - → From January 1, 2027, monthly fares are $6.55 for Band A, $45.85 for Band B and $65.50 for Band C.

The same table lists the three existing prices under 2026. [Fair Entry program list](snapshots/january-calgary.txt).

## `port-coquitlam-financial-assistance`

<https://www.portcoquitlam.ca/media/file/2027-financial-assistance-application> · [evidence](snapshots/january-poco.txt) · [record source](snapshots/january-port-coquitlam-financial-assistance.txt)

> 2027 Financial Assistance Application Form

> Gross Income

> $31,906 or less

- `public/data.js:10337` — “The income limit is $31,264 or less for 1 person.”
  - → For the 2027 income route, the gross household income limit for one person is $31,906 or less.

The [program page](snapshots/january-port-coquitlam-financial-assistance.txt) also pairs “1 person” with “$31,906 or less”. Keep the referral route. The 2027 form still shows $200 and $500 scholarships.

## `qc-revenu-base`

<https://www.quebec.ca/famille-et-soutien-aux-personnes/programmes-assistance-sociale-aide-financiere/montants-dates-versements-prestations/montant-prestation-reguliere/montants-prestations-programme-revenu-base> · [evidence](snapshots/january-montants-prestations-programme-revenu-base.txt) · [record source](snapshots/january-qc-revenu-base.txt)

> En 2027, le montant de la prestation de base est de 1 378 $ par mois.

> ajustement pour une personne sans conjoint (montant supplémentaire de 383 $ par mois);

- `public/data.js:21750` — “Prestation de base de 1 336 $ par mois en 2026, plus 371 $ par mois si vous n'avez pas de conjoint”
  - → En 2027, la prestation de base est de 1 378 $ par mois. Sans conjoint, vous pourriez recevoir 383 $ de plus par mois.

## `qc-allocation-famille`

<https://www.retraitequebec.gouv.qc.ca/fr/montants-prestations-et-donnees-base> · [evidence](snapshots/january-rrq.txt) · [record source](snapshots/january-qc-allocation-famille.txt)

> Montants annuels de l'Allocation famille maximaux et minimaux – 2027

> Par enfant 3 165 $

> Famille monoparentale + 1 111 $

> Par enfant 1 259 $

> Famille monoparentale + 444 $

> Supplément pour l'achat de fournitures scolaires 131 $

- `public/data.js:21915` — “De 1 221 $ à 3 068 $ par enfant par année en 2026 (famille biparentale); jusqu'à 4 145 $ en famille monoparentale”
  - → En 2027, le montant annuel va de 1 259 $ à 3 165 $ par enfant. Une famille monoparentale peut recevoir de 444 $ à 1 111 $ de plus par année.

- `public/data.js:21957` — “Supplément pour fournitures scolaires : 127 $ par enfant, versé en juillet.”
  - → En 2027, le supplément pour fournitures scolaires est de 131 $ par enfant. Il est versé en juillet.

Keep the dated 2026 income examples at 21954–55 historical only. The table gives the single-parent addition separately, not new income bands. The [family page](snapshots/january-qc-allocation-famille.txt) confirms “Il est versé chaque année en juillet”.

## `qc-supplement-enfant-handicape`

<https://www.retraitequebec.gouv.qc.ca/fr/montants-prestations-et-donnees-base> · [evidence](snapshots/january-rrq.txt) · [record source](snapshots/january-qc-supplement-enfant-handicape.txt)

> Montants annuels pour un enfant handicapé – 2027 Supplément pour enfant handicapé 2 988 $

- `public/data.js:21972` — “2 892 $ par enfant par année en 2026 (montant fixe)”
  - → En 2027, le montant fixe est de 2 988 $ par enfant par année.

[Retraite Québec](snapshots/january-seh-amount.txt): “est le même pour tout le monde”.

## `qc-sehnse`

<https://www.retraitequebec.gouv.qc.ca/fr/montants-prestations-et-donnees-base> · [evidence](snapshots/january-rrq.txt) · [record source](snapshots/january-qc-sehnse.txt)

> Montants annuels pour un enfant handicapé – 2027

> Supplément pour enfant handicapé nécessitant des soins exceptionnels

> Palier 1 15 036 $

> Palier 2 9 996 $

- `public/data.js:22025` — “14 580 $ (palier 1) ou 9 696 $ (palier 2) par enfant par année en 2026”
  - → En 2027, le supplément annuel par enfant est de 15 036 $ au palier 1 ou de 9 996 $ au palier 2.

## `qc-rente-invalidite`

<https://www.retraitequebec.gouv.qc.ca/fr/montants-prestations-et-donnees-base> · [evidence](snapshots/january-rrq.txt) · [record source](snapshots/january-qc-rente-invalidite.txt)

> étaient à jour au 1 er janvier 2027

> Rente d'invalidité pour les personnes de 18 à 59 ans 1 807,11 $

> Rente d'invalidité pour les personnes de 60 à 65 ans 626,91 $

- `public/data.js:22076` — “Montant fixe de 610,43 $ par mois plus un montant variable, jusqu'à 1 737,67 $ par mois au total en 2026 (moins de 60 ans)”
  - → De 18 à 59 ans, la rente comprend un montant fixe et un montant variable. En 2027, elle peut atteindre 1 807,11 $ par mois.

- `public/data.js:22118` — “Entre 60 et 65 ans : 610,43 $ de rente d'invalidité plus votre rente de retraite du RRQ.”
  - → De 60 à 65 ans, la rente d’invalidité maximale est de 626,91 $ par mois en 2027. Votre rente de retraite du RRQ s’y ajoute.

The [program page](snapshots/january-qc-rente-invalidite.txt) explains the two components and separate retirement pension. Do not infer the younger group’s fixed part from the older group’s maximum. The monthly and annual work limits at 22088 and 22119 are **2026 only**; no 2027 equivalents found on that page or the [work page](snapshots/january-rq-work.txt).