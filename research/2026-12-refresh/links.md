# Link check · 2026-12-28

46 monitor entries. Numbers link to snapshots (zero-based broken then unreachable). Browser UA curl GET with redirects, not interactive testing. DOWN includes two transport failures (000 means no HTTP response), retried after 10 seconds. GONE means only the specific file returned 404 and no replacement was found before a challenge. No bypass attempted. All three public data files searched; only data.js matched. Fact notes compare key terms, not a full eligibility audit.

## MOVED 6 

[3](snapshots/links-3.txt) · <https://nrtransit.ca/fares/transit-benefit-pass/> · 404 

Occurrences: `public/data.js:7975`, `public/data.js:7976`.

→ <https://niagaratransit.ca/transit-benefit-pass/> · [200](snapshots/links-niagara.txt) · “Unlimited monthly travel for $50.”

Matches OW/ODSP and income routes, student exclusion, price, phone, terminal setup and one-year app purchases. The page asks for an email but does not specify unique. Review data.js:567: it now says “half the adult price of a 31-day pass.”

[5](snapshots/links-5.txt) · <https://www.newwestcity.ca/parks-and-recreation/access-and-inclusion/sb_expander_articles/973.php> · 404 

Occurrences: `public/data.js:8413`, `public/data.js:8414`.

→ <https://www.newwestcity.ca/parks-recreation/strategies-plans-policies/policies-faqs/access-inclusion/financial-assistance> · [200](snapshots/links-fin.txt) · “Eligible residents are entitled to a 50% fee discount on eligible registered programs, the Active 10 Visit and Active 30 Day membership.”

Matches referral or household income below $50,000, 1,000 credits per eligible family member, expiry December 31 and no further discount on $2 admissions. Keep one pass at a time.

[15](snapshots/links-15.txt) · <https://www2.gnb.ca/content/gnb/en/departments/social_development/promos/healthy_smiles_clear_vision.html> · 404 

Occurrences: `public/data.js:15737`, `public/data.js:15738`.

→ <https://www.gnb.ca/en/topic/health-wellness/manage-health-disease/smiles-vision.html> · [200](snapshots/links-smiles.txt) · “vision program which covers yearly eye exams, lenses and frames”

Matches dental and vision benefits, CDCP enrolment, all seven income limits, mail and fax. June 2025 basis not confirmed. Automatic transfer refers to children already receiving dental and vision coverage, not all Social Development clients. Note annual renewal April–May.

[16](snapshots/links-16.txt) · <https://www.gnb.ca/en/topic/family-home-community/housing-property/portable-rent.html> · 404 

Occurrences: `public/data.js:16099`, `public/data.js:16100`.

→ <https://www.gnb.ca/en/topic/family-home-community/renting/portable-rent.html> · [200](snapshots/links-port.txt) · “The amount of rent they pay is 30% of their adjusted household income.”

Matches person-linked disability subsidy, independent living condition and call route. Preserve alternatives: the page also mentions long-term mental health team support, not just written client status.

[17](snapshots/links-17.txt) · <https://www.gnb.ca/en/topic/family-home-community/housing-property/rent-suppplement.html> · 404 

Occurrences: `public/data.js:16150`, `public/data.js:16151`.

→ <https://www.gnb.ca/en/topic/family-home-community/renting/rent-suppplement.html> · [200](snapshots/links-supp.txt) · “Tenants who qualify through the program will have their rents reduced to 30% of the adjusted household income.”

Matches unit-linked private landlord arrangement, market rent gap and call route. Preserve possible income-limit exceptions. The three p spelling is live.

[18](snapshots/links-18.txt) · <https://www.gnb.ca/en/topic/family-home-community/housing-property/public-housing.html> · 404 

Occurrences: `public/data.js:16644`, `public/data.js:16645`.

→ <https://www.gnb.ca/en/topic/family-home-community/renting/public-housing.html> · [200](snapshots/links-publ.txt) · “Single person or couple, requiring one bedroom $45,000 $50,500”

Matches Housing NB ownership, demonstrated need, all three urban/rural ceiling pairs and call route. Some income-limit exceptions may apply.

## GONE 2 

[9](snapshots/links-9.txt) · <https://squamish.ca/assets/000-Recreation-Services/000_Forms/RAP-updated-form_-2024.pdf> · 404 

Occurrences: `public/data.js:9808`, `public/data.js:9809`.

District 404 recreation menu (links-9); [Admissions](https://squamish.ca/rec/admissions/) gave a 403 challenge (links-sq). No replacement form verified. Facts not revalidated; do not infer discontinuation.

[20](snapshots/links-20.txt) · <https://www.princeedwardisland.ca/sites/default/files/publications/provincial_dental_care_program_brochure.pdf> · 404 

Occurrences: `public/data.js:18678`, `public/data.js:18679`.

PEI file 404 (links-20); [Health PEI program page](https://www.princeedwardisland.ca/en/information/health-pei/provincial-dental-care-program) returned Radware CAPTCHA with HTTP 200 (links-pei). No replacement brochure verified. Facts not revalidated; do not infer discontinuation.

## DOWN 2 

[1](snapshots/links-1.txt) · <https://servicedogs.alberta.ca/> · 000 DNS lookup failed twice

[38](snapshots/links-38.txt) · <https://www.sdhhs.com> · 000 TLS issuer validation failed twice

## BLOCKED 23 

[0](snapshots/links-0.txt) · <https://london.ca/living-london/building-renovating/home-repair-accessibility-funding> · 403 

[2](snapshots/links-2.txt) · <https://www.canmore.ca/your-community/community-supports-and-services/affordable-services-program> · 403 

[6](snapshots/links-6.txt) · <https://irec.wolfcreek.ab.ca/download/108425> · 403 

[7](snapshots/links-7.txt) · <https://www.edson.ca/public/download/files/350852> · 403 

[8](snapshots/links-8.txt) · <https://whitecourt.ca/play/allan-jean-millar-centre/facility-admission-information> · 403 

[10](snapshots/links-10.txt) · <https://www.taber.ca/town-services/recreation/fee-assistance> · 403 

[11](snapshots/links-11.txt) · <https://westvancouver.ca/parks-recreation/recreation-programs-services/financial-assistance-support> · 403 

[14](snapshots/links-14.txt) · <https://www.swiftcurrent.ca/i-want-to-/learn-about-city-services/swift-transit> · 403 

[21](snapshots/links-21.txt) · <https://www.ramq.gouv.qc.ca/fr/citoyens/programmes-aide/aides-auditives> · 403 

[22](snapshots/links-22.txt) · <https://www.ramq.gouv.qc.ca/fr/citoyens/programmes-aide/aides-visuelles> · 403 

[23](snapshots/links-23.txt) · <https://www.ramq.gouv.qc.ca/fr/citoyens/programmes-aide/appareils-suppleant-a-deficience-physique> · 403 

[24](snapshots/links-24.txt) · <https://www.ramq.gouv.qc.ca/fr/citoyens/assurance-medicaments/connaitre-conditions-admissibilite-regime-public> · 403 

[25](snapshots/links-25.txt) · <https://www.revenuquebec.ca/fr/citoyens/credits-dimpot/credit-dimpot-pour-solidarite/> · 403 

[26](snapshots/links-26.txt) · <https://www.revenuquebec.ca/fr/citoyens/credits-dimpot/credit-dimpot-pour-personne-aidante/> · 403 

[27](snapshots/links-27.txt) · <https://www.revenuquebec.ca/fr/citoyens/credits-dimpot/montant-pour-deficience-grave-et-prolongee-des-fonctions-mentales-ou-physiques/> · 403 

[28](snapshots/links-28.txt) · <https://www.revenuquebec.ca/fr/citoyens/credits-dimpot/credits-dimpot-relatifs-a-la-prime-au-travail/> · 403 

[29](snapshots/links-29.txt) · <https://www.revenuquebec.ca/fr/citoyens/credits-dimpot/credit-dimpot-pour-maintien-a-domicile/> · 403 

[30](snapshots/links-30.txt) · <https://www.ramq.gouv.qc.ca/fr/citoyens/programmes-aide/aide-a-domicile> · 403 

[31](snapshots/links-31.txt) · <https://www.ramq.gouv.qc.ca/fr/citoyens/programmes-aide/protheses-oculaires-oeil-artificiel> · 403 

[32](snapshots/links-32.txt) · <https://www.ramq.gouv.qc.ca/fr/citoyens/programmes-aide/lunettes-verres-contact-enfants> · 403 

[33](snapshots/links-33.txt) · <https://www.ramq.gouv.qc.ca/fr/citoyens/assurance-maladie/services-dentaires> · 403 

[34](snapshots/links-34.txt) · <https://www.ramq.gouv.qc.ca/fr/citoyens/assurance-maladie/services-optometriques> · 403 

[37](snapshots/links-37.txt) · <https://www.marchofdimes.ca/en-ca> · 403 

## OK IN BROWSER UA 13 

[4](snapshots/links-4.txt) · <https://www.halton.ca/For-Residents/Employment-and-Financial-Assistance/Subsidized-Passes-for-Low-Income-Transit-(SPLIT)> · 200 

[12](snapshots/links-12.txt) · <https://moosejaw.ca/transit/transit-fares-passes/> · 200 

[13](snapshots/links-13.txt) · <https://moosejaw.ca/transit/paratransit-service/> · 200 

[19](snapshots/links-19.txt) · <https://nspha.ca/applicants/eligibility> · 200 

[35](snapshots/links-35.txt) · <https://employabilities.ab.ca> · 200 

[36](snapshots/links-36.txt) · <https://clg.ab.ca> · 200 

[39](snapshots/links-39.txt) · <https://www.ilns.ca> · 200 

[40](snapshots/links-40.txt) · <https://www.easterseals.ns.ca> · 200 

[41](snapshots/links-41.txt) · <https://www.reachability.org> · 200 

[42](snapshots/links-42.txt) · <https://www.raaq.qc.ca> · 200 

[43](snapshots/links-43.txt) · <https://211.ca/> · 200 

[44](snapshots/links-44.txt) · <https://mission.ca/playpass> · 200 redirect to Mission PLAYPass form shell; submission not tested

[45](snapshots/links-45.txt) · <https://www.empowernl.ca/> · 200 

