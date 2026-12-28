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

## Scope and reading the results

84 records: 7 CHANGES, 20 NOT YET PUBLISHED, 37 NO CHANGE, 20 UNVERIFIED. Scanned benefit records, year and indexation language, tax and property credits, pensions, provincial tables and dated municipal amounts. Includes controls with July cycles and annual limits. Requested exclusions omitted. No separate federal OAS or other in-scope CPP payment amount found; references to receiving a pension do not set a pension rate.

NOT YET PUBLISHED means no explicit 2027 figure for the question on the checked pages, not a finding about every government publication. In particular, Québec’s [regular benefit directory](snapshots/january-qc-regular.txt) says “année en cours”; do not infer the effective year from a December update. NO CHANGE means no January amount edit supported by the standing rule, already-correct figure or existing benefit cycle. It does not guarantee future rates. Links on IDs are official record sources; lines below point to amount fields.

Reused today’s Part 1 evidence for identical blocked pages. No attempt to bypass challenges. [CRA indexation check](snapshots/january-cra-index.txt) and [retry](snapshots/january-index.txt) also failed. In particular, hold medical expenses (4824, 4829, 4837–38, 4842, 4857), caregiver amounts (4867, 4880–81), the 2025 multigenerational credit and RDSP thresholds. The RAMQ drug record itself says July 2026–June 2027; that is not fresh confirmation.

# NOT YET PUBLISHED (20)

- [`bc-disability-assistance-pwd`](https://www2.gov.bc.ca/gov/content/governments/policies-for-government/bcea-policy-and-procedure-manual/bc-employment-and-assistance-rate-tables/disability-assistance-rate-table) · [snapshot](snapshots/january-bc-disability-assistance-pwd.txt) · `public/data.js:6492` — Up to $1,483.50/month single ($983.50 support + $500 shelter) plus $52/month transportation supplement; up to $2,662/month for a couple where both have PWD — [Earnings table](snapshots/january-bc-earn.txt) still labels $16,200 / $23,400 / $32,400 as 2026. Watch 6495 separately from monthly rates.
- [`kingston-affordable-transit-pass`](https://www.cityofkingston.ca/MFAP) · [snapshot](snapshots/january-kingston-affordable-transit-pass.txt) · `public/data.js:8017` — Discounted monthly transit pass — Table explicitly says 2026. January reopening concerns a different health benefit.
- [`colwood-langford-life`](https://www.wspr.ca/inclusion-support/financial-support) · [snapshot](snapshots/january-colwood-langford-life.txt) · `public/data.js:9243` — Low-income access to recreation centres — Still links 2026 LIFE form.
- [`terrace-affordable-recreation-access`](https://www.terrace.ca/sites/default/files/2026-06/Affordable%20Recreation%20Access%20Program%20-%20Revised%20June%2022%202026.pdf) · [snapshot](snapshots/january-terrace-affordable-recreation-access.txt) · `public/data.js:9838` — 50% off drop-in fees and short memberships — June 2026 form; no separate 2027 terms found.
- [`sarnia-cnib-pass`](https://www.sarnia.ca/living-here/getting-around/sarnia-transit/transit-fares/) · [snapshot](snapshots/january-sarnia-cnib-pass.txt) · `public/data.js:10348` — $36 per the fare table ($35.25 per a page note); regular annual pass is $1,065 — 2026 table only. Do not resolve conflicting CNIB figures by assumption.
- [`on-home-community-care`](https://www.ontario.ca/page/homecare-seniors) · [snapshot](snapshots/january-on-home-community-care.txt) · `public/data.js:10973` — Government pays for home care if you qualify; community support services may have a co-payment — No January schedule. General page alone does not substantiate the 90-day cap; check separately.
- [`ab-income-support`](https://www.alberta.ca/income-support-eligibility) · [snapshot](snapshots/january-ab-income-support.txt) · `public/data.js:11962` — Money for basic needs. The amount depends on your needs, ability to work and family size. — Eligibility page gives an asset formula, not a 2027 core benefit table.
- [`sk-seniors-income-plan`](https://www.saskatchewan.ca/residents/family-and-social-support/seniors-services/seniors-income-plan) · [snapshot](snapshots/january-sk-seniors-income-plan.txt) · `public/data.js:12894` — Up to $360 a month at home (rates effective July 1, 2023) — Cutoffs marked October 1, 2026. No new January levels located.
- [`sk-low-income-tax-credit`](https://www.saskatchewan.ca/residents/taxes-and-investments/tax-credits/low-income-tax-credit) · [snapshot](snapshots/january-sk-low-income-tax-credit.txt) · `public/data.js:13424` — Up to $1,196 a year for families earning less than $38,590 (July 1, 2025 to June 30, 2026) — Page still ends June 2026. July cycle, stale even before January; do not roll forward.
- [`yorkton-access-transit`](https://www.yorkton.ca/living-in-yorkton/transit/) · [snapshot](snapshots/january-yorkton-access-transit.txt) · `public/data.js:14099` — Shared door-to-door rides — Combined service announced for Jan 4, not Jan 1. [New service](snapshots/january-yorkton.txt) has general fares but no separately dated accessible price.
- [`mb-residential-adaptations`](https://www.gov.mb.ca/housing/progs/h-rad.html) · [snapshot](snapshots/january-mb-residential-adaptations.txt) · `public/data.js:14824` — Forgivable loan up to $16,000 ($19,000 north) — No 2027 limits located. Do not relabel older ceilings.
- [`nb-low-income-seniors-benefit`](https://www.gnb.ca/en/news/n-b.2026.04.applications-for-2026-low-income-seniors-benefit-now-available.html) · [snapshot](snapshots/january-nb-low-income-seniors-benefit.txt) · `public/data.js:15930` — $629 a year (2026 benefit) — [Program page](snapshots/january-nb-seniors.txt) confirms $629 for 2026; deadline Dec 31, 2026. No 2027 amount or application dates.
- [`nb-drug-plan`](https://www.gnb.ca/en/topic/health-wellness/nb-drug-plans/enrol-drug-plan.html) · [snapshot](snapshots/january-nb-drug-plan.txt) · `public/data.js:16505` — From $7.42 a month per adult, plus 30% of each prescription up to $5.25 to $36.00 (from November 1, 2026) — Enrolment page does not establish a new 2027 premium table.
- [`ns-income-assistance`](https://novascotia.ca/coms/employment/income_assistance/) · [snapshot](snapshots/january-ns-income-assistance.txt) · `public/data.js:16836` — Monthly rate for basic needs, from $410 to $1,497 — [Rates](snapshots/january-ns-rates.txt) still show $410 essentials, $1,022 enhanced and $1,497 upper household amount. No 2027 table found.
- [`nl-income-supplement`](https://www.gov.nl.ca/fin/tax-programs-incentives/personal/income-supplement/) · [snapshot](snapshots/january-nl-seniors-benefit.txt) · `public/data.js:20839` — Yearly credit of $254 to $520, plus extra amounts (2025 benefit year) — Page assigns $254–$520 to 2025. January payment is not proof of a new rate; stale-year review needed.
- [`st-johns-gobus`](https://metrobus.com/alf/gobus_info.asp) · [snapshot](snapshots/january-st-johns-gobus.txt) · `public/data.js:21276` — Accessible paratransit rides within St. John's and Mount Pearl — Still labelled January 2017; no current-year confirmation.
- [`qc-solidarite-sociale`](https://www.quebec.ca/famille-et-soutien-aux-personnes/programmes-assistance-sociale-aide-financiere/presentation-programmes-aide-financiere/programme-aide-sociale-programme-solidarite-sociale) · [snapshot](snapshots/january-qc-solidarite-sociale.txt) · `public/data.js:21640` — Adulte seul en 2026 : 1 215 $ par mois plus un ajustement de 103 $ (1 318 $ au total) — **Hold**: [single-adult table](snapshots/january-montants-prestations-programme-solidarite-sociale.txt) says “Allocation de solidarité sociale : 1 253 $”, adjustment $103, “Prestation totale : 1 356 $”. Different from 21640, but no explicit 2027 effective date. Use the worked example, not the generic $45 introduction. [English cross-check](snapshots/january-solidarite-en.txt).
- [`qc-aide-sociale`](https://www.quebec.ca/famille-et-soutien-aux-personnes/programmes-assistance-sociale-aide-financiere/presentation-programmes-aide-financiere/programme-aide-sociale-programme-solidarite-sociale) · [snapshot](snapshots/january-qc-solidarite-sociale.txt) · `public/data.js:21693` — 845 $ par mois pour un adulte seul (800 $ de base plus un ajustement de 45 $), ou 1 283 $ pour deux adultes — **Hold**: [table](snapshots/january-montants-prestations-programme-aide-sociale.txt) now says “Prestation de base : 825 $” plus $45; totals $870/$1,044 single, $1,322/$1,622/$1,496 two adults (neither/both/one with constraints). Allowances $174/$300; student spouse base $227. Differs from 21693 and 21731–35. [English](snapshots/january-aide-en.txt) agrees, neither dates the amounts to 2027.
- [`gatineau-echo`](https://www.sto.ca/tarifs/programme-echo/) · [snapshot](snapshots/january-gatineau-echo.txt) · `public/data.js:23828` — Abonnement mensuel à 62 $ au lieu de 116,50 $, ou 2,80 $ par passage (tarifs 2026) — Page still shows $62 and $2.80; no 2027 fare confirmation.
- [`halifax-recreation-access`](https://www.halifax.ca/about-halifax/affordable-access-program/about-affordable-access-program) · [snapshot](snapshots/january-halifax-recreation-access.txt) · `public/data.js:24906` — Pays part or all of recreation program and membership costs — No confirmed 2027 LICO schedule on the municipal page.

# NO CHANGE (37)

- [`grt-taxi-coupons`](https://www.grt.ca/mobilityplus/taxi-coupons/) · [snapshot](snapshots/january-grt-taxi-coupons.txt) · `public/data.js:2789` — $60 coupon book for $30, up to 30 books a year — Up to 30 books Jan–Dec. Retain seasonal caveat.
- [`windsor-recreation-assistance`](https://www.citywindsor.ca/residents/social-services/social-policy-and-pathway-to-potential/pathway-to-potential/p2p-programs/recreation-assistance-program) · [snapshot](snapshots/january-windsor-recreation-assistance.txt) · `public/data.js:3290` — 90% off eligible program registration fees, before taxes — 90% discount; calendar-year use rule.
- [`mississauga-activeassist`](https://www.mississauga.ca/recreation-and-sports/sports-and-activities/assistance-programs/active-assist/) · [snapshot](snapshots/january-mississauga-activeassist.txt) · `public/data.js:3459` — $275 a year for each eligible family member — $275 for one year; income table updated May 2026.
- [`toronto-welcome-policy`](https://www.toronto.ca/community-people/employment-social-support/child-family-support/welcome-policy-recreation-fee-subsidy/) · [snapshot](snapshots/january-toronto-welcome-policy.txt) · `public/data.js:3625` — $683.04 a year for a child or youth up to 24; $314.60 a year at 25 and over — No January change. Separate stale threshold at 3637: October 2026 LIM-AT 2024 replaced February data. Current table starts at $31,317, not $30,255. Credit amounts match.
- [`acsd`](https://www.ontario.ca/page/assistance-children-severe-disabilities-program) · [snapshot](snapshots/january-acsd.txt) · `public/data.js:3909` — $25 to $678 a month — July adjustment; $678 ceiling.
- [`odsp`](https://www.ontario.ca/page/ontario-disability-support-program) · [snapshot](snapshots/january-odsp.txt) · `public/data.js:4075` — Up to $1,436/mo for a single person — July adjustment; $1,436 single maximum.
- [`bc-fair-pharmacare`](https://www2.gov.bc.ca/gov/content/health/health-drug-coverage/pharmacare-for-bc-residents/who-we-cover/fair-pharmacare-plan) · [snapshot](snapshots/january-bc-fair-pharmacare.txt) · `public/data.js:6102` — Income-based drug coverage. Family net income of $13,750 or less: PharmaCare pays 100 percent of eligible costs from the first prescription. Up to $30,000: no deductible, with a family maximum between $100 and $800. Above that a deductible applies, then PharmaCare pays 70 percent, and 100 percent once you reach your family maximum. — Annual reset. January 2027 example resets the same family deductible; do not generalize that example.
- [`bc-msp-supplementary-benefits`](https://www2.gov.bc.ca/gov/content/health/health-drug-coverage/msp/bc-residents/benefits/services-covered-by-msp/supplementary-benefits) · [snapshot](snapshots/january-bc-msp-supplementary-benefits.txt) · `public/data.js:6134` — $23 per visit toward acupuncture, chiropractic, massage therapy, naturopathy, physical therapy or non-surgical podiatry, up to a combined 10 visits each calendar year — $23, combined 10 visits per calendar year; adjusted net income below $42,000.
- [`bc-home-reno-tax-credit`](https://www2.gov.bc.ca/gov/content/taxes/income-taxes/personal/credits/seniors-renovation) · [snapshot](snapshots/january-bc-home-reno-tax-credit.txt) · `public/data.js:7212` — Up to $1,000 per year (10% of up to $10,000 in eligible renovation costs), refundable — Standing 10% of up to $10,000; max $1,000 per tax year. No basis to declare a 2027 expiry.
- [`bc-fuel-tax-refund-disabilities`](https://www2.gov.bc.ca/gov/content/taxes/sales-taxes/motor-fuel-carbon-tax/refund-disabilities) · [snapshot](snapshots/january-bc-fuel-tax-refund-disabilities.txt) · `public/data.js:7376` — You may receive a fuel tax refund of up to $500 each calendar year for a qualifying vehicle registered in the program, and a 25% discount off ICBC basic Autoplan insurance (including electric vehicles) — Up to $500 each calendar year.
- [`bc-property-tax-deferment-disabilities`](https://www2.gov.bc.ca/gov/content/taxes/property-taxes/annual-property-tax/property-tax-deferment-program/eligibility) · [snapshot](snapshots/january-bc-property-tax-deferment-disabilities.txt) · `public/data.js:7441` — A low-interest provincial loan that pays your annual property taxes; interest is 2% above the prime rate, plus a $60 application fee and a $10 annual renewal fee — [Interest rules](snapshots/january-bc-interest.txt): compounding applies to 2026 and subsequent years. Quarterly rate setting; do not invent a January rate.
- [`bc-sales-tax-credit`](https://www2.gov.bc.ca/gov/content/taxes/income-taxes/personal/credits/sales-tax) · [snapshot](snapshots/january-bc-sales-tax-credit.txt) · `public/data.js:7469` — Up to $75 for yourself and $75 for a cohabiting spouse or common-law partner — Up to $75 each for filer and cohabiting spouse or partner; no new schedule.
- [`campbell-river-life`](https://www.campbellriver.ca/parks-recreation-culture/recreation/affordable-recreation) · [snapshot](snapshots/january-campbell-river-life.txt) · `public/data.js:9192` — 52 free drop-ins and 50% off three programs — 52 admissions; one calendar year.
- [`courtenay-comox-rap-leap`](https://courtenay.ca/EN/main/community/recreation/recreation-access.html) · [snapshot](snapshots/january-courtenay-comox-rap-leap.txt) · `public/data.js:9298` — 52 free drop-ins plus program discounts — [2027 form](snapshots/january-leap.txt) confirms 52 admissions and $350 LEAP subsidy; RAP caps still $350/$400/$450. **Form year only:** public/data.js:9329 “Download the combined Recreation Access and LEAP 2026 application form” → “Download the combined Recreation Access and LEAP 2027 application form.” City page: “Download and complete the Recreation Access and LEAP 2027 application form”.
- [`dawson-creek-leisure-access`](https://www.dawsoncreek.ca/parks-recreation/recreation-programs/leisure-access-and-funding-assistance/) · [snapshot](snapshots/january-dawson-creek-leisure-access.txt) · `public/data.js:10034` — Funding toward drop-in and program fees; amount varies — Funding limited each calendar year. No fixed amount.
- [`morinville-wrap`](https://www.morinville.ca/things-to-do/morinville-leisure-centre/get-energized/wellness-and-recreation-access-program/) · [snapshot](snapshots/january-morinville-wrap.txt) · `public/data.js:10189` — Up to $250 per person — Up to $250; holiday notice is not a 2027 income table.
- [`on-gains`](https://www.ontario.ca/page/guaranteed-annual-income-system-payments-seniors) · [snapshot](snapshots/january-on-gains.txt) · `public/data.js:10645` — Up to $92 a month for the 2026 benefit year (July 1, 2026 to June 30, 2027) — $92 maximum through June 2027.
- [`on-healthy-smiles`](https://www.ontario.ca/page/get-dental-care) · [snapshot](snapshots/january-on-healthy-smiles.txt) · `public/data.js:10698` — Free preventive, routine and emergency dental care for children 17 and under — Thresholds effective July 2026; no January schedule.
- [`on-trillium-benefit`](https://www.ontario.ca/page/ontario-trillium-benefit) · [snapshot](snapshots/january-on-trillium-benefit.txt) · `public/data.js:10866` — For the 2026 benefit year: up to $1,307 (age 18 to 64) or $1,488 (65 or older) from the energy and property tax credit, plus other credits — 2026 benefit year through June 2027, including property tax component.
- [`bc-family-benefit`](https://www2.gov.bc.ca/gov/content/family-social-supports/affordability/family-benefit) · [snapshot](snapshots/january-bc-family-benefit.txt) · `public/data.js:11297` — Up to $1,750 first child, $1,100 second child, $900 each added child a year (July 2026 to June 2027) — July 2026–June 2027. New supplement announced for July, not January.
- [`ab-child-family-benefit`](https://www.alberta.ca/alberta-child-and-family-benefit) · [snapshot](snapshots/january-ab-child-family-benefit.txt) · `public/data.js:11867` — Base: up to $1,529 (1 child) to $3,821 (4 or more), July 2026 to June 2027. Working part: up to $782 to $2,061. — July 2026–June 2027 table.
- [`ab-seniors-benefit`](https://www.alberta.ca/alberta-seniors-benefit) · [snapshot](snapshots/january-ab-seniors-benefit.txt) · `public/data.js:12069` — Up to $3,946 a year (single) or $5,918 (couple) for homeowners, renters and lodge residents, when income used is $0. — July income guidelines; 2027 schedule gives deposit dates, not new rates.
- [`ab-seniors-dental-optical`](https://www.alberta.ca/dental-optical-assistance-seniors) · [snapshot](snapshots/january-ab-seniors-dental-optical.txt) · `public/data.js:12126` — Dental: up to $5,000 every 5 years. Glasses: up to $230 every 3 years. — July 2026–June 2027 uses 2025 income.
- [`sk-special-support`](https://www.saskatchewan.ca/residents/health/prescription-drug-plans-and-health-coverage/extended-benefits-and-drug-plan/drug-cost-assistance) · [snapshot](snapshots/january-sk-special-support.txt) · `public/data.js:12790` — Deductible and copayment set by family income and drug costs — 2027 renewal letters announced. Individual deductible and copayment, no common replacement amount.
- [`sk-seniors-drug-plan`](https://www.saskatchewan.ca/residents/health/accessing-health-care-services/seniors-drug-plan) · [snapshot](snapshots/january-sk-seniors-drug-plan.txt) · `public/data.js:12842` — $25 per eligible prescription — Already correct at 12855: “Your net income must be $81,633 or less on your 2025 income tax to be eligible for the year 2027.”
- [`sk-active-families-benefit`](https://www.saskatchewan.ca/residents/parks-culture-heritage-and-sport/sport-and-recreation/programs-and-supports/active-families-benefit) · [snapshot](snapshots/january-sk-active-families-benefit.txt) · `public/data.js:13373` — Up to $300 per child, or up to $400 per child who qualifies for the federal Disability Tax Credit (2025 and later) — “2025 and later”: up to $300 or $400 with federal DTC eligibility; adjusted income at most $120,000.
- [`yorkton-discounted-monthly-pass`](https://www.yorkton.ca/living-in-yorkton/transit/) · [snapshot](snapshots/january-yorkton-access-transit.txt) · `public/data.js:14143` — $27.50 monthly pass — [New service](snapshots/january-yorkton.txt) still lists $90 adult and $27.50 discounted. Review service hours separately for Jan 4.
- [`mb-rent-assist`](https://www.gov.mb.ca/fs/eia/non_rentassist_facts.html) · [snapshot](snapshots/january-mb-rent-assist.txt) · `public/data.js:14327` — Based on your income and market rent for your family size; the page gives no set amount — January–June applications still use the return from two years earlier.
- [`mb-primary-caregiver-tax-credit`](https://www.gov.mb.ca/finance/tao/caregiver.html) · [snapshot](snapshots/january-mb-primary-caregiver-tax-credit.txt) · `public/data.js:14621` — $1,400 per year — Flat $1,400 per year.
- [`nb-child-tax-benefit`](https://www2.gnb.ca/content/gnb/en/departments/finance/taxes/child_tax_benefit.html) · [snapshot](snapshots/january-nb-child-tax-benefit.txt) · `public/data.js:15979` — Up to $250 a year per dependent child, reduced by family income — Standing $250 per dependent child; no January increase shown.
- [`nb-seniors-home-renovation-credit`](https://www.gnb.ca/en/topic/family-home-community/seniors/senior-tax-credit.html) · [snapshot](snapshots/january-nb-seniors-home-renovation-credit.txt) · `public/data.js:16676` — Up to $1,000 back each year (10% of up to $10,000 of eligible costs) — Standing refundable renovation credit. No January revision shown.
- [`ns-poverty-reduction-credit`](http://novascotia.ca/coms/PovertyReductionCredit.html) · [snapshot](snapshots/january-ns-poverty-reduction-credit.txt) · `public/data.js:17525` — $125 four times a year ($500 total), as the page lists it — January is one of four $125 instalments, not a new annual amount.
- [`ns-respite-care`](https://novascotia.ca/dhw/ccs/respite-care.asp) · [snapshot](snapshots/january-ns-respite-care.txt) · `public/data.js:18340` — Up to 60 days a year in a respite bed — Up to 60 days per calendar year; not a new rate.
- [`nl-seniors-benefit`](https://www.gov.nl.ca/fin/tax-programs-incentives/personal/income-supplement/) · [snapshot](snapshots/january-nl-seniors-benefit.txt) · `public/data.js:20789` — Up to $1,882 a year — $1,882 maximum effective July 2026. Not a January adjustment.
- [`qc-objectif-emploi`](https://www.quebec.ca/famille-et-soutien-aux-personnes/programmes-assistance-sociale-aide-financiere/presentation-programmes-aide-financiere/programme-objectif-emploi) · [snapshot](snapshots/january-qc-objectif-emploi.txt) · `public/data.js:21810` — Prestation de base de l'aide sociale, plus une allocation de 70 $ à 400 $ par semaine — Weekly participation/training amounts still $70/$300/$370/$400. [Base table](snapshots/january-objectif.txt) undated by benefit year; record does not hard-code the base.
- [`qc-chien-assistance`](https://www.quebec.ca/sante/systeme-et-services-de-sante/aides-techniques-deficiences-et-handicaps/chien-dassistance-remboursement-de-frais) · [snapshot](snapshots/january-qc-chien-assistance.txt) · `public/data.js:22408` — 210 $ au départ, puis 2 240 $ par année — $210 start and possible $2,240 yearly maintenance; no January indexing stated.
- [`qc-allocation-logement`](https://www.quebec.ca/habitation-territoire/location/aides-financieres-au-logement/programme-allocation-logement) · [snapshot](snapshots/january-qc-allocation-logement.txt) · `public/data.js:23194` — Jusqu'à 170 $ par mois pour le loyer — Up to $170 monthly; no January increase shown.

# UNVERIFIED — no readable official response (20)

- [`child-disability-benefit`](https://www.canada.ca/en/revenue-agency/services/child-family-benefits/child-disability-benefit.html) · [snapshot](snapshots/january-child-disability-benefit.txt) · `public/data.js:4300` — Up to $3,480 / year per child ($290 / month) — Canada.ca HTTP/2 stream error; [HTTP/1.1 retry](snapshots/january-child-disability-benefit-h1.txt) timed out.
- [`rdsp`](https://www.canada.ca/en/employment-social-development/programs/disability/savings.html) · [snapshot](snapshots/january-rdsp.txt) · `public/data.js:4336` — Up to $3,500 grant + $1,000 bond per year (repayment rules apply) — Canada.ca HTTP/2 stream error; [HTTP/1.1 retry](snapshots/january-rdsp-h1.txt) timed out.
- [`cwb-disability`](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-45300-canada-workers-benefit-cwb.html) · [snapshot](snapshots/january-cwb-disability.txt) · `public/data.js:4383` — Extra refundable tax credit on top of the base benefit — Canada.ca HTTP/2 stream error; [HTTP/1.1 retry](snapshots/january-cwb-disability-h1.txt) timed out.
- [`home-accessibility-tax-credit`](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-31285-home-accessibility-expenses.html) · [snapshot](snapshots/january-home-accessibility-tax-credit.txt) · `public/data.js:4589` — Up to $20,000 per year in eligible expenses, claimed as a non-refundable tax credit — Canada.ca HTTP/2 stream error; [HTTP/1.1 retry](snapshots/january-home-accessibility-tax-credit-h1.txt) timed out.
- [`multigenerational-home-renovation-tax-credit`](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-45355-mhrtc.html) · [snapshot](snapshots/january-multigenerational-home-renovation-tax-credit.txt) · `public/data.js:4638` — 14.5% of up to $50,000 in eligible expenses, to a maximum of $7,250 (2025 tax year) — Canada.ca HTTP/2 stream error; [HTTP/1.1 retry](snapshots/january-multigenerational-home-renovation-tax-credit-h1.txt) timed out.
- [`disability-supports-deduction`](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-21500-disability-supports-deduction.html) · [snapshot](snapshots/january-disability-supports-deduction.txt) · `public/data.js:4787` — A deduction from your income for what you paid, with no fixed maximum — Canada.ca HTTP/2 stream error; [HTTP/1.1 retry](snapshots/january-disability-supports-deduction-h1.txt) timed out.
- [`medical-expense-tax-credit`](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/lines-33099-33199-eligible-medical-expenses-you-claim-on-your-tax-return.html) · [snapshot](snapshots/january-medical-expense-tax-credit.txt) · `public/data.js:4824` — Claimable on the part of your medical expenses above the lesser of 3% of net income or $2,834 — Canada.ca HTTP/2 stream error; [HTTP/1.1 retry](snapshots/january-medical-expense-tax-credit-h1.txt) timed out.
- [`canada-caregiver-credit`](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/canada-caregiver-amount.html) · [snapshot](snapshots/january-canada-caregiver-credit.txt) · `public/data.js:4867` — $2,687, and up to $8,601 depending on who you support and which line you claim — Canada.ca HTTP/2 stream error; [HTTP/1.1 retry](snapshots/january-canada-caregiver-credit-h1.txt) timed out.
- [`ns-affordable-living-tax-credit`](https://www.canada.ca/en/revenue-agency/services/child-family-benefits/provincial-territorial-programs/province-nova-scotia.html) · [snapshot](snapshots/january-ns-affordable-living-tax-credit.txt) · `public/data.js:18054` — Up to $255 a year, plus $60 for each child (July 2026 to June 2027) — Canada.ca HTTP/2 stream error; [HTTP/1.1 retry](snapshots/january-ns-affordable-living-tax-credit-h1.txt) timed out.
- [`pe-seniors-property-tax-deferral`](https://www.princeedwardisland.ca/en/information/finance-and-affordability/seniors-property-tax-deferral-program) · [snapshot](snapshots/january-pe-seniors-property-tax-deferral.txt) · `public/data.js:19652` — Property taxes deferred; no interest builds up — 200 challenge, not program content.
- [`qc-aides-visuelles`](https://www.ramq.gouv.qc.ca/fr/citoyens/programmes-aide/aides-visuelles) · [snapshot](snapshots/links-22.txt) · `public/data.js:22242` — Prêt d'aides visuelles; 265 $ pour un chien-guide, puis 2 240 $ par année — 403 — access refused.
- [`qc-assurance-medicaments`](https://www.ramq.gouv.qc.ca/fr/citoyens/assurance-medicaments/connaitre-conditions-admissibilite-regime-public) · [snapshot](snapshots/links-24.txt) · `public/data.js:23292` — Du 1er juillet 2026 au 30 juin 2027 : prime de 0 à 789 $, franchise de 21,25 $, coassurance de 30 % — 403 — access refused.
- [`qc-credit-solidarite`](https://www.revenuquebec.ca/fr/citoyens/credits-dimpot/credit-dimpot-pour-solidarite/) · [snapshot](snapshots/links-25.txt) · `public/data.js:24266` — Montant variable selon votre situation familiale et votre revenu familial — 403 — access refused.
- [`qc-credit-personne-aidante`](https://www.revenuquebec.ca/fr/citoyens/credits-dimpot/credit-dimpot-pour-personne-aidante/) · [snapshot](snapshots/links-26.txt) · `public/data.js:24322` — Jusqu'à 1 494 $ ou 2 988 $ pour l'année d'imposition 2025, selon votre situation — 403 — access refused.
- [`qc-deficience-grave-prolongee`](https://www.revenuquebec.ca/fr/citoyens/credits-dimpot/montant-pour-deficience-grave-et-prolongee-des-fonctions-mentales-ou-physiques/) · [snapshot](snapshots/links-27.txt) · `public/data.js:24376` — Un montant qui réduit votre impôt à payer (la page officielle n'indique pas de chiffre) — 403 — access refused.
- [`qc-prime-travail-adaptee`](https://www.revenuquebec.ca/fr/citoyens/credits-dimpot/credits-dimpot-relatifs-a-la-prime-au-travail/) · [snapshot](snapshots/links-28.txt) · `public/data.js:24426` — De 2 257,33 $ à 5 149,20 $ (maximum annuel) pour 2025, et de 2 294,59 $ à 5 234,00 $ pour 2026, selon votre situation familiale — 403 — access refused.
- [`qc-credit-maintien-domicile`](https://www.revenuquebec.ca/fr/citoyens/credits-dimpot/credit-dimpot-pour-maintien-a-domicile/) · [snapshot](snapshots/links-29.txt) · `public/data.js:24481` — Montant variable selon votre situation et votre revenu familial (aucun taux n'est donné sur la page) — 403 — access refused.
- [`qc-pefsad`](https://www.ramq.gouv.qc.ca/fr/citoyens/programmes-aide/aide-a-domicile) · [snapshot](snapshots/links-30.txt) · `public/data.js:24534` — Aide fixe de 4 $ par heure, plus une aide variable de 2,76 $ à 22,08 $ par heure — 403 — access refused.
- [`qc-protheses-oculaires`](https://www.ramq.gouv.qc.ca/fr/citoyens/programmes-aide/protheses-oculaires-oeil-artificiel) · [snapshot](snapshots/links-31.txt) · `public/data.js:24584` — Jusqu'à 1 650 $ pour une prothèse sur mesure d'un oculariste certifié par le National Examining Board of Ocularists des États-Unis, 225 $ pour une prothèse usinée — 403 — access refused.
- [`qc-lunettes-enfants`](https://www.ramq.gouv.qc.ca/fr/citoyens/programmes-aide/lunettes-verres-contact-enfants) · [snapshot](snapshots/links-32.txt) · `public/data.js:24636` — 300 $ par demande, montant fixe — 403 — access refused.
