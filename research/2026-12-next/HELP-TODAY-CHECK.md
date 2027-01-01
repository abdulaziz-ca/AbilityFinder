# Help today page: independent second check

Read 2026-12-31. Scope: every phone, text and TTY number in `public/helpToday.js`, English and French. HELP-TODAY.md was read only after this check was done.

Result words: **match**, **mismatch**, **conflict** (official pages disagree), **could not confirm**.

Short names for pages used often:

- **PHAC**: https://www.canada.ca/en/public-health/services/health-promotion/stop-family-violence/services.html (page dated 2026-07-21)
- **WAGE**: https://www.canada.ca/en/women-gender-equality/gender-based-violence/get-help-now.html
- **211 list**: https://211.ca/211-service-providers/
- **ShelterSafe**: https://sheltersafe.ca/about/find-help/ (Women's Shelters Canada, not a government page)

## Emergency and crisis

| Number | Label | Official page | Extract | Result |
|---|---|---|---|---|
| 911 in N.W.T. | 911 works there | https://gnwt.ca/public-safety-and-emergency-response/public-safety/9-1-1-nwt | "Texting 9-1-1 is not currently available in the NWT." | match |
| 911 in Yukon | 911 works there | https://www.nwtel.ca/support/phone/general-phone/911-9-1-1-service-availability (phone company) | "9-1-1 service is available in: Yukon" | match |
| 1-867-979-1111 | Nunavut RCMP emergency | https://rcmp.ca/en/nunavut/corporate-information/contact-nunavut-rcmp | "Nunavut does not have a 9-1-1 service." | match, local rule missing |
| 911 in northern and coastal B.C. | Page names Nunavut only | nwtel page above | "Communities outside the Northern Rockies Regional Municipality in Northern British Columbia" (not available) | conflict, see below |
| Text with 9-1-1 | Areas, sign-up, call first | https://www.textwith911.ca/en/service-availability/ and /en/how-to-make-a-t9-1-1-call/ | "without a voice call will not be received" | match |
| 988 | Call and text, all hours, 711 for TTY | https://988.ca/get-help/what-to-expect ; WAGE | "dial 7-1-1 to reach a relay operator" | match |
| 1-800-668-6868, 686868 | Kids Help Phone | WAGE; https://kidshelpphone.ca/need-help-now-text-us/ | "text CONNECT to 686868" | match (PARLER in French: match) |
| 1-855-242-3310 | Hope for Wellness | https://www.sac-isc.gc.ca/eng/1576089519527/1576089566478 | "24 hours a day, 7 days a week" | match |
| 1-833-900-1010 | Human trafficking hotline | https://www.publicsafety.gc.ca/cnt/cntrng-crm/hmn-trffckng/index-en.aspx | "24/7 multilingual and confidential" | match |
| 867-979-3333, 1-800-265-3333 | Kamatsiaqtut | PHAC; https://nunavuthelpline.ca/ | "24 hours a day. Every day." | match |
| 1-844-764-7669 | Poison centre | https://pe.211.ca/helplines ; https://infopoison.ca/ | "1-844-POISON-X" | match |
| 1-800-463-5060 | Poison centre, Quebec | https://www.ciusss-capitalenationale.gouv.qc.ca/antipoison/ | "Centre antipoison du Québec 1 800 463-5060" | match |
| No number | Nunavut poison help | https://infopoison.ca/centres/ | "Public to call local health centre" | match |

## Abuse lines

| Number | Label | Official page | Extract | Result |
|---|---|---|---|---|
| 780-310-1818, text 310-1818 | AB Family Violence Info Line | https://www.alberta.ca/family-violence ; /family-violence-find-supports ; /fr/family-violence | "Family Violence Info Line: Call 211, Text 211" | **mismatch** |
| same | same | PHAC; WAGE; https://www.alberta.ca/get-help-and-support | "Call or text: 310-1818" (WAGE) | conflict with the row above |
| 1-800-563-0808 call and text | VictimLinkBC | https://victimlinkbc.ca/ ; https://www2.gov.bc.ca/gov/content/justice/criminal-justice/victims-of-crime/victimlinkbc | "calling or texting 1-800-563-0808" | match |
| 604-875-0885 | VictimLink TTY | ShelterSafe only | "TTY 604-875-0885" | **could not confirm**: not on the service's site, the B.C. page or WAGE |
| 1-800-563-0808 text in Yukon | Page says pages disagree, shows none | B.C. page above; WAGE, Yukon section | "available across B.C. and the Yukon", "Call or text" | **mismatch**: text works for Yukon |
| 211 | SK | WAGE; 211 list | "Call: 211 (toll free, 24/7, multilingual)" | match |
| 1-877-977-0007, TTY 1-888-987-2829 | MB crisis line | https://www.gov.mb.ca/wage/gbvp/ | "1-888-987-2829 (TTY)" | match, text numbers missing |
| 1-866-863-0511, TTY 1-866-863-7868 | Assaulted Women's Helpline | https://www.ontario.ca/page/connect-supports-survivors-violence | "You can talk to someone 24 hours a day" | match |
| 1-877-336-2433 | Fem'aide | same | "Phone or text" | match, text missing |
| TTY 1-866-860-7082 | Fem'aide | WAGE; https://www.awhl.org/ | "TTY: 1-866-860-7082" | match |
| 1-800-363-9010, text 438-601-1211 | SOS violence conjugale | https://sosviolenceconjugale.ca/en ; WAGE | "1 438-601-1211 - text" | match (TTY note: ShelterSafe only) |
| 1-844-853-0811 | NB Crossroads | https://crossroadsforwomen.ca/en/ ; PHAC | "available 24/7, 365 days a year" | match, text missing |
| 1-855-225-0220 | NS line | https://thans.ca/ ; WAGE | "Call or text the provincial toll-free line" | match, text missing |
| 1-800-240-9894 | PE line | https://fvps.ca/ ; PHAC | "24-hour, toll-free crisis and support line" | match |
| 902-892-0960 text, 7 to 9 | PE text | https://pe.211.ca/helplines | "Text: 902-892-0960 (Daily 7am-9pm)" | match. WAGE gives 1-800-240-9894 for texts, same hours |
| 1-888-709-7090 call and text | NL line | https://www.gov.nl.ca/vpi/domestic-violence-help-line/ | "fully text enabled" | match |
| 867-668-5733 | Yukon Women's Transition Home | PHAC; WAGE | "Call or text ... (24/7, accepts collect calls)" | match, text missing |
| 1-866-223-7775 | YWCA NWT | https://www.ywcanwt.ca/ ; PHAC | "24 hours a day, 7 days a week" | match |
| 867-979-4500 | Qimaavik | PHAC | "Qimaavik Shelter 24/7 Crisis Line" | number match. Language conflict: ShelterSafe says English and Inuktitut, PHAC in French says English only |

## Emergency money and shelter

| Number | Label | Official page | Extract | Result |
|---|---|---|---|---|
| 1-866-644-5135 | AB, all hours | https://www.alberta.ca/emergency-financial-assistance | "Open 24 hours every day" | match, limit missing for current clients |
| 1-866-866-0800 | BC, 9 to 4 | https://www2.gov.bc.ca/gov/content/family-social-supports/income-assistance/access-services | "between 9 am to 4 pm Pacific time" | match |
| No number | BC, 1 business day | .../apply-for-assistance/rights-responsibilities/commitment-standards | "You have an immediate need for food, shelter or urgent medical attention" | match. Also covers "You are fleeing abuse" |
| 1-866-221-5200, TTY 1-866-995-0099 | SK | https://www.saskatchewan.ca/residents/family-and-social-support/financial-help/saskatchewan-income-support-sis | "TTY: 1-866-995-0099" | match |
| 204-945-0183, 1-866-559-6778, relay 1-800-855-0511 | MB after hours | https://www.gov.mb.ca/fs/eia/index.html | "After Hours Emergencies" | match |
| 204-948-4000, 1-855-944-8111 | MB apply | same | "Rural and North: 1-855-944-8111" | match |
| 1-888-999-1142, TTY 1-800-387-5559 | ON | https://www.ontario.ca/page/ontario-works | "Monday to Friday, 8:30 a.m. to 5:00 p.m. (ET)" | match |
| No number | ON, 4 business days, not for OW or ODSP | https://www.ontario.ca/page/apply-emergency-assistance | "within four business days" | match |
| 514-873-4000, 1-877-767-8773 | QC | quebec.ca special benefits page (linked on our page) | "except Wednesdays when the opening hours are 10:00 a.m. to 4:30 p.m." | match |
| 1-833-733-7835, 1-800-442-9799 | NB | PHAC; gnb.ca after-hours page (French) | "Emergency Social Services (after hours): 1-800-442-9799" | match |
| 1-877-424-1177 | NS | https://novascotia.ca/coms/employment/income_assistance/HowtoApply.html | "They may be able to get you help faster." | match |
| 1-833-220-4722 | PE shelter line | https://pe.211.ca/helplines | "available 24/7/365" | match |
| 1-877-569-0546 | PE Social Assistance | princeedwardisland.ca (bot check) | none | **could not confirm** |
| 1-833-724-2444 | NL shelter line | https://www.nlhc.nl.ca/contact/contact-nlhc/ | "Emergency Shelter Line: 1-833-724-2444" | match |
| 1-877-729-7888 | NL Income Support | https://www.gov.nl.ca/sswb/income-support/victimsofviolence/ | "any time of day or night" | match |
| 867-767-9355, 1-866-973-7252 | NT | https://gnwt.ca/family-and-social-supports/income-security/income-assistance-program | "Toll Free: 866-973-7252" | match |

## 2-1-1

| Number | Label | Official page | Extract | Result |
|---|---|---|---|---|
| 211 text | AB (INFO), BC, SK, ON, NS, PE | 211 list; WAGE; https://bc.211.ca/contact-us/ ; https://pe.211.ca/ ; https://www.ontario.ca/page/people-disabilities | "Text INFO to 2-1-1" (AB) | match. NS hours: conflict, see below |
| 1-888-484-3211 | BC, 9 to 9 | 211 list; https://bc.211.ca/contact-us/ | "9am-9pm, 7 days a week (incl. holidays)" | match |
| 1-855-275-1197 | SK and MB | 211 list | listed under both provinces, 24/7 | match |
| 1-877-330-3213 | ON | https://www.ontario.ca/page/connect-supports-survivors-violence | "Toll-free: 1-877-330-3213" | match |
| 1-855-405-7446 | ON TTY | https://www.ontario.ca/page/people-disabilities | "TTY: 1-855-405-7446" | **conflict** |
| 1-888-340-1001 | ON TTY, not on our page | https://findhelp.ca/contact-us/ (the 211 operator); WAGE; ontario.ca survivors page | "2-1-1, TTY 1-888-340-1001" | conflict with the row above |
| 1-844-387-3598, 1-877-211-9933 | QC west, QC east and north | 211 list | regions listed by name | match |
| 1-855-258-4126 | NB | https://www.canada.ca/en/public-health/services/mental-health-services/mental-health-get-help.html | "24 hours a day, 7 days a week" | match |
| 1-855-405-7446 | NB TTY | WAGE; 211 list | "TTY/Text: 1-855-405-7446 (24/7)" | match |
| 1-855-466-4994 | NS | WAGE; 211 list | "2-1-1 or 1-855-466-4994 (toll free, 24/7" | match |
| 1-844-925-1257 | PE | https://pe.211.ca/ | "Toll-Free 1-844-925-1257" | match |
| 1-855-276-9072 | NL | 211 list | "Call 211, 1-855-276-9072" | match |
| 1-855-405-7446 | NL text-based line | 211 list gives no TTY for NL; nl.211.ca blocked | none | **could not confirm** for NL |

**Is 1-855-405-7446 shared?** Yes, as far as official pages show. It is listed for 211 in New Brunswick (211.ca, WAGE) and Ontario (ontario.ca). WAGE labels it "TTY/Text". No page says an ordinary cell phone text works, so a `tel:` link and no `sms:` link is right.

## Health lines

| Number | Label | Official page | Extract | Result |
|---|---|---|---|---|
| 811, 1-866-408-5465 | AB | https://www.primarycarealberta.ca/page14176.aspx | "Instead call 1-866-408-5465 to reach Health Link" | match |
| 811, 711 | BC | https://www.healthlinkbc.ca/find-care/pharmacy-services-bc | "24 hours a day, 7 days a week" | match |
| 811, 1-877-800-0002, relay 1-800-855-0511 | SK | saskatchewan.ca HealthLine page | "SaskTel Relay Operator service at 1-800-855-0511" | match |
| 204-788-8200, 1-888-315-9257 | MB | https://www.gov.mb.ca/health/primarycare/access/ | "788-8200 or toll-free at 1-888-315-9257" | match |
| 811, TTY 1-866-797-0007 | ON | https://www.ontario.ca/page/people-disabilities | "TTY: 1-866-797-0007" | match. Hours could not be read |
| 811 option 1 | QC | quebec.ca Info-Santé page | "24 hours a day, 365 days a year" | match |
| 811, 711 | NB | gnb.ca Tele-Care page; gnb.ca parents booklet (PDF) | "by dialing 711 (TTY)" | match |
| 811, 1-866-770-7763, 711 | NS | https://811.novascotia.ca/ | "For Canada Video Relay Service Use: 1-866-770-7763" | match. From outside N.S. it may not work: "a telephone registered in Nova Scotia only" |
| 811, 1-866-770-7724, 711 | PE | https://pe.211.ca/helplines | "if phone carrier does not connect to 811" | match |
| 811, 1-888-709-2929 | NL | https://www.811healthline.ca/ | "24 hours a day, seven days a week" | match |
| 811, 1-844-259-1793 | NT | gnwt.ca 811 page; WAGE | "Call us at 811 or 1-844-259-1793" | match |
| 811 in Yukon | Page says not confirmed | https://www.cda-amc.ca/sites/default/files/attachments/2023-10/canadian_telephone_triage_programs_infographic.pdf (2023) | "residents of Yukon access to HealthLink BC services" | older official source supports it; yukon.ca blocked |

## Conflicts

1. **Alberta.** Three alberta.ca family violence pages, one of them French, now give 211 for the Info Line. Another alberta.ca page and two federal pages still give 310-1818. We could not tell if 310-1818 still works.
2. **Ontario 211 TTY.** Two ontario.ca pages give different numbers. The operator's own contact page gives 1-888-340-1001.
3. **911 in northern and coastal B.C.** Northwestel says it is not available in some communities. The Central Coast Regional District site lists a "Proposed Regional 9-1-1 Service". RCMP pages for Bella Coola, Bella Bella, Atlin and Dease Lake say "dial 9-1-1". No official list was found.
4. **Nova Scotia 211 texts.** WAGE says "24/7" and also "Monday to Friday, excluding Holidays, 9:00 am to 4:00 pm" on the same line.
5. **Saskatchewan.** ShelterSafe lists 1-800-214-7083 and 1-888-338-0880. The second is the YWCA Saskatoon shelter on the provincial association's page (https://pathssk.org/get-help-now/). PHAC lists Mobile Crisis 306-757-0127. No official page names a province-wide abuse line. Sending people to 2-1-1 is right.

## Could not read

crtc.gc.ca, yukon.ca, gov.nu.ca, femaide.ca, and the ab, sk, mb, nb, ns, nl, yt, nt and nu 211 sites (403). on.211.ca (redirect, no content). princeedwardisland.ca (bot check). health811.ontario.ca (script only). talk4healing.com and myhealth.alberta.ca (connection error).

## After comparing with HELP-TODAY.md

- Both checks found: VictimLink text in Yukon, Qimaavik language, 1-855-405-7446, no Saskatchewan province-wide line.
- New here: Alberta 211 change, Ontario TTY conflict, missing text numbers, B.C. 911 gaps, Nunavut local number rule.
- HELP-TODAY.md says 604-836-6381 is the Yukon text number on ShelterSafe and a B.C. youth line on PHAC. WAGE and the B.C. page settle it: 1-800-563-0808 takes texts in Yukon.
