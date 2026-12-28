# Who can help me with this, for free? (read 2026-12-28)

## Method
Started from `HELP_ORGS` (public/data.js) and `ORGS_DIRECTORY` (public/orgs-data.js). Each helper was checked on its own site (or a government page), text saved in `snapshots/`. Data is in `helpers.json`: 66 helpers (55 from our lists, 11 new), 140 quotes, all found in their snapshots; every program id exists in data.js. `null` means NOT PUBLISHED on the pages read; it is not a claim that the service does not exist. Not every subpage of every site was read. No forms were filled in and nobody was contacted. Ombud offices (AB, BC, SK, MB, NB) were looked at but not added: they take complaints, they do not run benefit appeals.

Many holiday closures are in force now (roughly Dec 21 to Jan 4); they are in `notice` and should not be shipped as standing facts.

Federal navigators that serve every province: Barrier-Free Benefits (Inclusion Canada), Disability Alliance Canada, Plan Institute helpline, VLRC GAIN (vision loss), Indigenous Disability Canada (Indigenous people), Mood Disorders Society Pathway to Benefits, CRA free tax clinics. Government list of funded navigators: snapshots/canada-navigators.txt.

## By province
"National" = DAC (CPP-D, DTC, CDB; denials and appeals), Barrier-Free Benefits (appeals), Plan helpline.

| Prov | Forms | Appeals (disability / income assistance) | Navigation | Gap |
|---|---|---|---|---|
| AB | VAD (AISH, ADAP, DTC, CDB, CPP-D); National | ECLC (AISH, CPP-D, Income Support; Edmonton and north); National (federal only) | 211; SCI Alberta (Edmonton); Autism Edmonton; Inclusion Alberta | No confirmed AISH/ADAP appeal help for Calgary or the south (Calgary Legal Guidance unreadable). Legal Aid Alberta does not list it. |
| BC | DABC Advocacy Access (PWD, CPP-D; waitlist), Access DTC | DABC (PWD, CPP-D denials) | 211; DABC; FSI; Inclusion BC; AutismBC (information only) | Core routes covered. PPMB appeals: help sheets listed, one-to-one help not stated on the program page. |
| SK | Federal only: National; DCAC (CPP-D) | Inclusion SK (intellectual disability; "Navigate appeals"); CLASSIC (social assistance, Saskatoon); DCAC (CPP-D); PBLS (advice only) | 211; SCI Sask; Inclusion SK (up to 12-week wait) | No published SAID form help. SAID appeals outside Saskatoon for people without an intellectual disability: none found. |
| MB | Federal only: National | Legal Aid Manitoba Advocacy Unit (EIA, tribunal) | 211; Independent Living Resource Centre; Inclusion Winnipeg (page looks old) | No published help with EIA disability forms. |
| ON | Federal only: National | Community legal clinics (ODSP, OW); ARCH (disability rights) | 211 (not readable today); SCI Ontario | No helper publishes ODSP application-form help. |
| QC | OPHQ (help with procedures); Barrier-Free Benefits (Quebec); Finautonome (mostly information) | Aide juridique (aide sociale, pension d'invalidité, SAAQ, CNESST, RAMQ) | OPHQ; AQRIPH; MÉMO-Qc; 211 | Finautonome's one-to-one service rests on the federal list, not on the page read. |
| NB | Inclusion NB (DSP); National | UNB Legal Clinic (CPP, per SST list); National | Ability NB (mobility); UNB; Autism Resource Centres; 211 (site shows only a splash) | No route that says it helps appeal a social assistance or DSP decision. |
| NS | Dalhousie Legal Aid; SCI-NS (appeal forms); National | NS Legal Aid (IA, CPP, EI); Dalhousie (IA, DSP, CPP-D); SCI-NS | 211; Inclusion NS; Dalhousie | Covered. Independent Living NS could not be read. |
| PE | ResourceAbilities (DTC, CPP-D, RDSP, provincial programs) | ResourceAbilities (CPP-D); National | 211; Community Legal Information; ResourceAbilities | Social assistance appeals: only general "advocating"; not named. |
| NL | Federal only: National | CPP-D only (National; SST also lists Legal Aid NL) | 211; Empower | No published route for appealing Income Support or other provincial decisions. |

## Stale or contradicted facts in our lists (most important first)
1. **Legal Aid Alberta, data.js:1944.** We say it includes "appeals of AISH and income-support decisions". Its services, civil-law and contact pages list no such service (civil law: adult guardianship/trusteeship). It also says "The majority of Legal Aid Alberta’s services are not free." (snapshots laa-services, laa-civil, laa-contact). Anyone with an AISH appeal is better pointed to ECLC (Edmonton and north).
2. **211 NL, data.js:2465.** We give 1-855-405-7446 as the phone. nl.211.ca labels that the "Toll-free Text-based line"; the "Toll-free line" is 1-855-276-9072 (marked VRS). 2-1-1 also works.
3. **VAD, data.js:1900.** We say "Free" and that it "supports you if you have to appeal". No page read says either (home, equity, contact, forms pages). Form-assistance booking is confirmed. Ask VAD or drop both claims.
4. **DABC Disability Law Clinic, data.js:2009.** HELP_ORGS does not say intake is closed (since Aug 1, 2026; "expect to reopen early in 2027"). orgs-data.js:32 does say it.
5. **ResourceAbilities, data.js:2441 and orgs-data.js:71.** We describe employment, parking permits and training only. Its Community Access Workers help with CPP-D applications, appeals and tribunal, DTC, RDSP and provincial programs. This is PEI's main route and we hide it.
6. **Manitoba Human Rights Commission, data.js:2188.** We still say phones were down (Aug 21 notice). The site now gives 204-945-3007 and 1-888-884-8681 and shows no outage.
7. **"If you're denied" category.** NL Legal Aid (data.js:2452), PEI Legal Aid (2395) and NB Legal Aid (2245) cover criminal/family-type matters; their pages name no benefit appeals. Listing them there suggests they do. (The Social Security Tribunal does list Legal Aid NL for CPP appeals, which conflicts with its own site.)
8. **Inclusion Alberta, data.js:1913.** "including free RDSP guidance sessions": the DTC/RDSP, advocacy and contact pages read offer no such session.
9. **DABC Advocacy Access, data.js:1986.** URL is the help-sheets page. Better: https://disabilityalliancebc.org/direct-service/apply-for-disability-benefits/
10. **VAD, ECLC, Dalhousie links.** Better help pages: https://vadsociety.ca/contact-forms/ ; https://www.eclc.ca/social-benefit-advocacy ; https://www.tenantsrightsguide.ca/social-justice-clinic (the Dalhousie clinic page redirects there; intake 902-423-2627).
11. **NS Legal Aid, data.js:2314.** "Free online chats cover CPP Disability": no chat seen on the home, services, eligibility or contact pages (not proven gone).
12. **NS LISNS, data.js:2326.** 902-455-3135 was not on the home or contact-form pages read (not proven wrong).
13. **Disability Alliance Canada** is listed for ON, SK, MB and the Atlantic provinces. It says it helps across Canada and also does tax filing, which our summaries omit. DAC publishes a phone (604-606-4160); we show none.
14. **Missing from our lists:** the federally funded navigators above; DCAC (SK); UNB Legal Clinic (NB); Community Legal Information (PE); ILRC (MB); PLIAN (NL).

## BLOCKED or unreadable (not bypassed)
- 211ontario.ca: JavaScript bot check (Sucuri).
- princeedwardisland.ca, Social Programs Appeal Board page: captcha (Radware). The site's legal-aid page had loaded earlier.
- sk.211.ca service page for Saskatchewan Voice of People with Disabilities: verification page. (sk.211.ca home loaded.)
- ombudsman.on.ca: 403 challenge.
- clg.ab.ca (Calgary Legal Guidance): empty reply / protocol error.
- ilns.ca (Independent Living Nova Scotia; federally listed navigator for Atlantic Canada): 502.
- saskvoice.com: certificate error. fcpasq.qc.ca: protocol error.

## Left out
- Recreation, employment, awareness, equipment or service-only: CNIB, Gateway, Momentum, Between Friends, EmployAbilities, Skills Society, Chrysalis, Neil Squire, Wavefront, SCI BC, Autism Ontario, Easter Seals (ON, NB, NS, NL), March of Dimes, Canadian Hearing Services, SaskAbilities, Sask. Deaf and Hard of Hearing Services, Autism Resource Centre Regina, Manitoba Possible, Abilities Manitoba, NB Premier's Council, Autism NS, reachAbility, SDHHNS, PEI Association for Community Living, Autism Society PEI, SCI PEI, SCI NL, CHHA-NL, SQDI, FQA, RAAQ, Kéroul, AQLPH, AQEPA.
- Human rights commissions (SK, MB, NB, NS): discrimination complaints, not benefit appeals.
- Several of these were left out on our own list's description or the home page only; a few (for example Autism Ontario's ODSP pages, SCI PEI's find-help directory) offer information that could count if you want a wider list.
