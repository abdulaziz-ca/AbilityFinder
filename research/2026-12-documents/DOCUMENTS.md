# Document helper: verified facts (read 2026-12-28)

How to read: each fact has a verbatim quote and a snapshot name in brackets. URLs for snapshot names are in the "Sources" index at the end. Quotes are checked by script against the snapshot text (whitespace and table bars normalised). NOT PUBLISHED = the pages read do not state it. BLOCKED = bot check or 403; not bypassed. Nothing here says a document "will be accepted" by a program.

## 0. Count over public/data.js
463 records, all with `detail.documents`; 1,015 lines. Recurring types (record counts from section (b)): medical form 84, proof of address 84, CRA NOA / proof of income 76 (plus 51 asking for income proof without naming it), health card 58, photo ID 45 (plus 9 any-ID), SIN 30, citizenship/immigration 28, direct deposit 20, bank statements 20, birth/age 14, income consent 17, DTC 12, Indian Status 2, representative 3.

## 1. Notice of assessment (NOA) and proof of income statement
**What it is.** "A notice of assessment (NOA) is the summary of the calculated amounts for your income tax and benefit return." [cra-noa] "The Canada Revenue Agency (CRA) can provide you with a proof of income statement, which is a simple generic version of your tax assessment." [cra-proof-of-income]

**Get it**
- Online: "Sign into your CRA account to view or print your notices." [cra-noa] "Get a proof of income statement in My Account by selecting “Proof of income statement” from the “Tax returns” tab." [cra-proof-of-income]
- NOA by mail: "If you would like the CRA to mail a paper copy of your notice, you will need to call us to make the request." [cra-noa] Phone "1-800-959-8281" [cra-noa]
- Proof of income by automated phone line: "Call our automated line to get a proof of income statement mailed to you." [cra-proof-of-income] To verify, you need SIN, name, birth date, address and "Line 15000 from your most recent assessment" [cra-proof-of-income]
- Timing: "It can take up to 10 days to receive by mail." [cra-proof-of-income] (Page is dated 2019-12-19.) Cost: NOT PUBLISHED.

**If you have not filed.** "filing an annual tax return is a requirement to continue to get the benefit and credit payments you are entitled to." [cra-nofixed] Free clinics: "Free tax clinics are hosted by community organizations through the Community Volunteer Income Tax Program (CVITP)." [cra-free-clinics] Suggested limit for one person "$40,000" [cra-free-clinics]. Bring "valid government-issued photo identification" [cra-free-clinics] and "social insurance number (SIN) or a valid temporary SIN" [cra-free-clinics]. Quebec uses the ITAVP: "Tax clinics in Quebec are hosted through the Income Tax Assistance – Volunteer Program (ITAVP)" [cra-free-clinics]. See also research/2026-12-tax-time/TAX-TIME.md.

**No SIN.** "If Service Canada cannot issue you a SIN, you may get a temporary tax number (TTN) from CRA." [cra-nofixed]

## 2. Proof of address or residency
**What our records ask for** (from data.js, not from new reading): utility/phone/internet bill (often from the last 3 months), lease or rent receipt, driver's licence or photo card, government mail, bank statement, property tax bill. Some refuse P.O. boxes (maple-ridge, drayton-valley). No record in data.js mentions people with no fixed address or living with family.

**No stable address: official statements**
- CRA (all provinces): "If you don’t have a permanent home, you can use a temporary address, such as a shelter, to continue receiving your payments and mail." [cra-nofixed] "If you’re staying at a shelter or with a friend, you can use their address." [cra-nofixed]
- BC (photo ID, licence, Services Card): "Provide their agency as the residential address for individuals without a fixed address" [bc-photo-id-attest]. Defined as public spaces or shelter "for more than 30 days" [bc-photo-id-attest]. Couch surfing does not set BC's assistance homeless flag: "Temporary accommodation, for example, staying in a guest room or couch surfing" [bc-homelessness-policy].
- Alberta (ID card): "It allows a homeless or recently housed person to work with a Certifier to verify their identity and obtain acceptable supporting documents in order to apply for an Alberta Identification Card." [ab-id-certification] 18+, 90 days in Alberta, agency must be approved, "To get ID, the applicant is still required to pay for the card." [ab-id-certification] (Tip sheet is undated and old; confirm it is still run.)
- Alberta (seeing a doctor without a card): "patients who, for a variety of reasons, may not be able to provide conventional proof of residency" [ab-ahcip-bulletin] (a physician billing rule, not a way to get a card).
- Manitoba (ID card): "If you do not have an acceptable document with your photograph or address, MPI may accept a completed Guarantor Declaration instead." [mb-photo-id]
- Newfoundland and Labrador (licence/ID): "For all others who do not have a supporting document to validate address, a Guarantor Declaration must be completed." [nl-photo-docs]
- Saskatchewan (child's photo ID only): "If your child doesn’t have two Saskatchewan residency documents, we’ll give you a form to fill out to guarantee their residency" [sk-photo-id]
- Living with family (adults): NOT PUBLISHED on the pages read, other than the CRA "friend" address and the MB/NL guarantor forms.
- ON, QC, NB, NS, PE health cards with no fixed address: NOT PUBLISHED (PE BLOCKED). NS asks for "Proof of current civic address" [ns-health-documents].

## 3. Government photo ID (non-driver)
See table T1. Extra notes:
- BC assistance recipients: "The identification supplement is provided to recipients of assistance to cover the cost of obtaining identification for a person in the family unit." [bc-id-supplement]
- BC without secondary ID: "Attest to an individual’s identity in lieu of secondary ID" [bc-photo-id-attest] (non-profit; known 6 months or one substantive interaction). BC needs "two pieces of ID: one primary, one secondary." [bc-photo-id-accepted]
- Alberta old homeless tip sheet: "Government programs such as Alberta Works, Income Support and the Outreach Support Services program" [ab-homeless-id] may help pay (page quotes 2011 fees: do not reuse them).
- Quebec: no SAAQ/government non-driver photo card page was found; SAAQ pages hit a bot check (BLOCKED). Do not state that none exists without a source. Elections Québec lists these ID for voting: "Health insurance card" [qc-photo-id-elections]. Curateur public: "If you are unable to provide a photo ID issued by one of these government authorities, you must instead provide one non-" [qc-id-curator] photo ID plus two other proofs (that rule is for the assistance measure only).

## 4. Social Insurance Number (SIN)
- **What.** "To work in Canada or access government programs and benefits, you need a 9-digit identifier known as Social Insurance Number (SIN)." [esdc-sin]
- **Already have it:** "Sign in to My Service Canada Account (MSCA) or create an account to view and print your SIN" [esdc-sin] Or check "your income tax return" [esdc-sin-lost], a T4, Record of Employment or RRSP receipt.
- **Confirmation of SIN letter:** "You can apply for a Confirmation of SIN. This process is the same as applying for a first-time SIN and you will need to provide all required documents." [esdc-sin-lost] Plastic cards: "Service Canada no longer issues plastic SIN cards." [esdc-sin-apply]
- **How:** online, mail or in person; documents differ by status. Primary for Canadians born here: "birth certificate issued by the vital statistics agency in the province or territory of birth" [esdc-sin-apply]; plus a secondary ID. Paper form by phone "1-866-274-6627" [esdc-sin-apply]. In person: "If everything is in order, you will get your SIN during your visit and you will not need to part with your documents." [esdc-sin-apply]
- **Cost:** "There is no fee to apply for a SIN." [esdc-sin-apply] **Timing** for online/mail: NOT PUBLISHED on the page read.
- **Safety:** "Do not keep your confirmation of SIN letter or your SIN card in your wallet or bag" [esdc-sin-protect] "never provide your SIN by phone unless you made the call and know that it is legally required" [esdc-sin-protect] "Your confirmation of SIN letter or SIN card are not identity documents." [esdc-sin-protect] "You do not have to provide your SIN to:" [esdc-sin-protect] rent a property, apply for a credit card, fill out a job application, etc.
- **Stolen:** "A new SIN may be issued only if there is clear evidence that your current SIN has been used fraudulently." [esdc-sin-lost]

## 5. Birth certificate, citizenship, PR card, status card
Birth certificate: table T2.

**Citizenship certificate.** "A citizenship certificate is a document that proves your Canadian citizenship." [ircc-citizenship-about] Fee "75.00" [ircc-fees] (table row "Citizenship certificate (proof of citizenship)"). Apply online or paper; urgent: "We may be able to process your application faster in some cases." [ircc-citizenship-apply] Current processing time: NOT READ (script-loaded tool). Old cards: "We no longer give out citizenship cards" [ircc-citizenship-about]. Fee waiver: NOT PUBLISHED.

**PR card.** "If you just want to report your lost or stolen card, and you do not need a new card, you can submit a solemn declaration." [ircc-pr-apply] New card: apply through the "Permanent Residence Portal" [ircc-pr-apply]. Fee "50.00" [ircc-fees] (table row "Permanent resident card"). "Urgent processing is available in some circumstances. However, the minimum processing time is 3 weeks." [ircc-pr-apply] Normal time: NOT READ (script-loaded).

**Certificate of Indian Status.** "If you've lost your Secure Certificate of Indian Status or if it has been stolen or damaged, you need to report the incident by calling Public enquiries." [isc-status-replace] "If you've lost your Certificate of Indian Status or if it has been stolen or damaged, contact your First Nations office to apply for a replacement card." [isc-status-replace] Apply "in person to any regional office" [isc-status-submit] or by mail; photos: "find out about the ways to get photos taken cost-free" [isc-status-documents]. Interim proof: "A Temporary Confirmation of Registration Document (TCRD) is valid for 1 year for adults, children and dependent adults." [isc-temp] Timing: "our service standard for processing your secure status card application is 8 to 12 weeks." [isc-status-after] Card fee: NOT PUBLISHED. An expired card: "Even if your card is past its renewal date, you remain registered and retain the benefits and rights of a registered person." [isc-status-card]

## 6. Health card replacement
Table T3.

## 7. Medical forms
**Who pays (published):**
- DTC (T2201): "If your medical practitioner charges a fee for completing the DTC application, you are responsible to pay it. However, you may be able to claim it as a medical expense on your tax return." [cra-dtc-apply]
- CPP disability: "Service Canada will pay up to $175 to your healthcare professional for filling out the medical form. If your healthcare professional charges more than $175, you will need to pay the extra amount." [cpp-d-medical]
- Alberta AISH/ADAP: "You are responsible for paying the fee to the health professional to complete the DIA Medical Report." [ab-dia-guide] "If you are currently receiving Income Support, the cost to fill out the DIA Medical Report may be covered." [ab-dia-guide]
- ODSP: fees are paid to the professional, "DDP fees:" [on-odsp-ddp] $103.55 both forms. See snapshot on-odsp-ddp for OHIP billing codes.
- BC PWD: "Medical practitioners and nurse practitioners are paid through the Medical Services Plan (MSP) for completing the medical report and assessor report." [bc-pwd-policy]
- Other provinces' programs: not checked (out of page set).

**No family doctor:** table T4. Publicly described virtual/walk-in: NS "All Nova Scotians on the Need a Family Practice Registry can now get free, online medical appointments through Virtual Care Nova Scotia (VirtualCareNS)." [ns-virtualcare] (2022 release; health card needed). MB Medinav "Register with your Manitoba Health card, share your non-emergency health issue and book an appointment" [mb-doctor2]. None of these pages says a walk-in or virtual clinician will complete program forms: NOT PUBLISHED. CPP alternative: "If your patient already receives disability benefits from an insurance company or provincial/territorial agency, they can send their latest medical report directly to Service Canada." [cpp-medical-pro]

## 8. Bank account and direct deposit
- Right to an account and ID rules: "The bank must confirm your identity before opening an account. You must provide original identification, not copies." [fcac-open-account] Option 1: "1 document showing your name and address" [fcac-open-account] + "1 document showing your name and date of birth" [fcac-open-account]. Option 2: one birth-date document plus "have your identity confirmed by a person" [fcac-open-account]. Allowed sources include "recent statements of benefits from the Government of Canada or the government of a province" [fcac-open-account].
- Non-standard ID: "FCAC expects Banks to actively support those consumers gain access to banking services." [fcac-basic-banking]
- Refusal: "If a bank refuses to open an account, they must provide a written notice." [fcac-open-account]
- No job / no deposit: neither is listed among refusal reasons on the page, but the pages read do **not** state "you can open an account without a job or deposit". NOT PUBLISHED as a sentence; do not quote it as official. (FCAC's rights page lists conditions: "You have the right to open a personal bank account at a bank if you meet certain conditions." [fcac-rights])
- Low cost: "A low-cost account is a bank account with a monthly fee of $4 or less." [fcac-lowcost] No-cost may apply to "a recipient of the Disability Tax Credit (DTC)" [fcac-lowcost], social assistance from select programs, RDSP beneficiaries, GIS seniors.
- Void cheque / direct deposit form from a bank: NOT PUBLISHED on pages read. CRA sign-up page: "Find out how you can sign up for or update direct deposit" [cra-direct-deposit]

## 9. Proof of DTC approval
- "We will send you a notice of determination to inform you of our decision." [cra-dtc-decision] "If you are signed up to receive email from the CRA, you will receive an email that your notice of determination is available in your CRA account." [cra-dtc-decision]
- Status: "If your application has been completed, you can check your DTC eligibility status in your CRA account." [cra-dtc-review] Location: "The information will be on the Benefits and Credits page under the Disability tax credit (DTC)." [cra-dtc-review]
- Lost the notice / mailed copy: a specific "reprint my notice of determination" process is NOT PUBLISHED. Say "call the CRA" only as general contact (1-800-959-8281 above).

## 10. Someone to act for you (basic links only)
- CRA: "When you authorize a representative, you are letting them represent you" [cra-rep-overview] for tax matters. Legal representative includes "You are named as the power of attorney" [cra-rep-legal].
- Service Canada (CPP/OAS): form "Consent to Communicate Information to an Authorized Person - ISP1603" [sc-isp1603].
- Power of attorney: "A Power of Attorney is a legal document that you sign to give one" [canada-poa-brochure] person or more authority over money and property; "This publication is not a substitute for getting legal advice" [canada-poa-brochure] (2013; laws differ by province).

## 11. Official ID help programs
- Alberta identity certification (section 2). BC ICBC attestation and ID supplement (sections 2, 3).
- Ontario: "The Birth Certificate Fee Waiver Program will ensure not-for-profit partner organizations can assist Ontarians who may be experiencing homelessness or other severe financial hardships to obtain a birth certificate free of charge." [on-birth-waiver] Partner list: NOT PUBLISHED on the page. (Source is the 2023 poverty strategy report; confirm still running.)
- ID clinics in MB, SK, QC, NB, NS, PE, NL: none found on government pages in this search (not a full sweep).

## Contradictions and stale lines in public/data.js
| Line | Record | Says | Issue |
|---|---|---|---|
| 8980, 9002 | rocky-mountain-house-rfap | "line 150" | CRA now uses 5-digit numbers (line 15000); see [cra-proof-of-income]. May mirror the town's own form: recheck the source before editing. |
| 11980, 11983 | ab-blue-cross-non-group | "Line 260" | Now line 26000: "Line 26000 – Taxable income" [line-26000, 2026-12-tax-time] |
| 17192, 19455 | ns-caregiver-benefit, pe-seniors-independence-initiative | "line 236" | Now a 5-digit line (23600). Same caveat. |
| 18926 | pe-home-energy-low-income | "Original July GST Credit Notice" | The GST/HST credit is now the "Canada Groceries and Essentials Benefit" [cra-nofixed]. PE page BLOCKED today, so the program's own wording is unverified. |
| 6472 (bc-healthy-kids) | "BC Services Card or CareCard" | "The BC Services Card has replaced the CareCard." [bc-health] Suggest dropping "CareCard" or noting old cards. |

Checked and consistent: line 4586 (CPP $175) matches [cpp-d-medical]; lines 5088/5156 (AISH/ADAP fee) match [ab-dia-guide]; line 5089/5157 says Alberta covers "one report" while the guide says "government will cover the cost of one medical reassessment." [ab-dia-guide] (wording differs; low priority). Line 829 (DTC expiry notice one year ahead) matches [cra-dtc-decision].

Not a contradiction but a gap: several records ask for "government-issued photo ID" with no help on getting it, and none covers no-fixed-address.

## (a) Summary table
| Document | What counts | How to get it | Cost | Timing | URL (snapshot) |
|---|---|---|---|---|---|
| NOA / proof of income | CRA NOA or proof of income statement | My Account; phone 1-800-959-8281 / automated line | NOT PUBLISHED | mail up to 10 days | cra-noa, cra-proof-of-income |
| Proof of address | depends on program | bills, lease, government mail; shelter address for CRA | - | - | cra-nofixed, bc-photo-id-attest |
| Photo card | provincial ID card | table T1 | T1 | T1 | T1 |
| SIN | number, or Confirmation of SIN letter | MSCA; apply online, mail, in person | free | same visit in person; other NOT PUBLISHED | esdc-sin-apply |
| Birth certificate | provincial vital statistics | table T2 | T2 | T2 | T2 |
| Citizenship certificate | IRCC | online or paper | $75 | NOT READ | ircc-citizenship-about, ircc-fees |
| PR card | IRCC | PR Portal | $50 | urgent: 3 weeks minimum | ircc-pr-apply, ircc-fees |
| Status card | ISC or First Nation | regional office, mail, First Nations office | NOT PUBLISHED | 8-12 weeks | isc-status-replace, isc-status-after |
| Health card | provincial plan | table T3 | T3 | T3 | T3 |
| Medical form | practitioner named by program | own provider or registry (T4) | DTC: you pay; CPP: up to $175 paid; see §7 | - | cra-dtc-apply, cpp-d-medical |
| Bank account / direct deposit | two IDs, or one plus a person | at a branch | low-cost ≤ $4/month | - | fcac-open-account, fcac-lowcost |
| DTC proof | notice of determination; status in account | My Account, Benefits and Credits | NOT PUBLISHED | - | cra-dtc-review |
| Representative | CRA authorization; ISP1603; power of attorney | online/form/lawyer | NOT PUBLISHED | - | cra-rep-overview, sc-isp1603 |

### T1. Non-driver photo card
| Prov | Name; who | Fee | Waiver/free | How; timing | Snapshot |
|---|---|---|---|---|---|
| AB | Alberta ID card; residents 12+ without valid licence | government $10/yr up to $50 (5 yr) + capped service charge $6.30-$9.45; duplicate $20 + $13.65; seniors 25% off | NOT PUBLISHED (current) | registry agent; up to 3 weeks | ab-photo-id, ab-photo-id-fees |
| BC | B.C. Identification card (12+ per ICBC search; age not in snapshot) | $35 new; $15 renewal, duplicate, or 65+ | renewal free on income/disability assistance; free when surrendering licence | ICBC office; timing NOT PUBLISHED | bc-id-fees, bc-photo-id-accepted |
| SK | SGI photo ID; non-drivers | first free; renew $15 | replacement free; 65+ free | motor licence issuer; up to 2 weeks | sk-photo-id |
| MB | Manitoba Identification Card; residents, no licence | $20; replace $10 | "may be waived"; from licence 65+ free | Autopac agent/MPI; 10 business days | mb-photo-id |
| ON | Ontario Photo Card; 16+, no licence | $35; replace $10 | NOT PUBLISHED | ServiceOntario in person; 4-6 weeks | on-photo-id |
| QC | no page found | NOT PUBLISHED | - | SAAQ BLOCKED | qc-photo-id-elections |
| NB | Photo identification card; any resident, any age | $48; replace $15 | NOT PUBLISHED | SNB centre; about 14 days | nb-photo-id |
| NS | Photo ID card; anyone including children | $17.70 (old-looking page: confirm) | NOT PUBLISHED | Access NS / RMV; within 14 days | ns-photo-id |
| PE | Voluntary ID | BLOCKED | BLOCKED (search snippet only says free for some; do not publish) | BLOCKED | - |
| NL | Photo ID card | schedule lists $25 / $16 (column labels not in the text; likely in person / online: confirm) | NOT PUBLISHED | appointment at Motor Registration; timing NOT PUBLISHED | nl-photo-id, nl-photo-fees |

Quotes for T1:
- AB: "If you are an Alberta resident who can legally live in Canada and do not have a valid driver’s licence, you can apply for an ID card to use as photo identification." [ab-photo-id] "Your new ID card will arrive in the mail within 3 weeks of your application date." [ab-photo-id] "- 5 years 50.00 9.45 Yes" [ab-photo-id-fees]
- BC: "For a new BC identification card a fee of / 35" [bc-id-fees] "For renewal of a BC identification card by a recipient of income assistance, youth allowance or disability allowance" [bc-id-fees] (no charge)
- SK: "Your first card is free if you’ve never had a Saskatchewan photo ID card or driver’s licence before." [sk-photo-id] "It costs $15 to renew the card." [sk-photo-id]
- MB: "The Manitoba Identification Card costs $20, including the photograph. (This fee may be waived under certain circumstances. See an Autopac agent for details.)" [mb-photo-id] "your card will be mailed to you within 10 business days." [mb-photo-id]
- ON: "$35 to get or renew your Ontario Photo Card." [on-photo-id] "do not have a driver’s licence" [on-photo-id] "Mailed within 4 to 6 weeks" [on-photo-id] "The cost for this service is $10." [on-photo-id]
- NB: "Any resident of New Brunswick may apply for a photo identification card. There is no age restriction." [nb-photo-id] "Photo ID / $48.00" [nb-photo-id] "your card will arrive securely in the mail in about 14 days." [nb-photo-id]
- NS: "The applicant must appear in person to have a photo taken, and pay $17.70 (No tax is charged)." [ns-photo-id]
- NL: "Complete the Driver/Photo ID Application form and schedule an appointment to visit your nearest office to get a photo ID." [nl-photo-id] "Photo Identification Card $25 $16" [nl-photo-fees]

### T2. Birth certificate (born in that province)
| Prov | Order | Fee | Waiver/reduction | Timing | Snapshot |
|---|---|---|---|---|---|
| AB | alberta.ca/order-birth-certificate; registry agent | $20 government + agent fee | seniors 25% (catalogue) | NOT PUBLISHED on page | ab-birth, ab-photo-id-fees |
| BC | gov.bc.ca births/birth-certificates; online, mail, Service BC | $27 mail; $60 courier | director may waive for undue hardship | 4-6 weeks regular | bc-birth, bc-birth-regulation |
| SK | ehealthsask.ca | $35 short, $40 long | NOT PUBLISHED | see page "Currently processing" date | sk-birth |
| MB | vitalstats.gov.mb.ca | $30 per certificate | NOT PUBLISHED | online regular about 1.1-1.4 weeks | mb-birth, mb-vs-fees |
| ON | ontario.ca page | $25 first; $35 replacement; premium $55/$65 | partner-organization fee waiver (§11) | 15 business days + post | on-birth |
| QC | etatcivil.gouv.qc.ca | $38.50 online / $55 mail (certificate) | NOT PUBLISHED | 10 business days + delivery | qc-birth-fees |
| NB | gnb.ca vital statistics | $40 online; $45 in person/mail | NOT PUBLISHED | NOT PUBLISHED | nb-birth |
| NS | novascotia.ca/apply-birth-certificate | $33 short; $39.90 long | NOT PUBLISHED | 4-6 weeks | ns-birth |
| PE | princeedwardisland.ca | BLOCKED | BLOCKED | BLOCKED | - |
| NL | gov.nl.ca/gs/birth | $35; $30 online | NOT PUBLISHED | NOT PUBLISHED | nl-birth |

Quotes for T2:
- AB: "There is a $20 government fee for each birth document ordered." [ab-birth] "Registry agents, Registry Connect and AMA have additional service fees that will vary." [ab-birth]
- BC: "$27 per birth certificate" [bc-birth] "4 to 6 weeks for processing and delivery" [bc-birth] "$60 per birth certificate" [bc-birth] "Any fee may be waived by the director in favour of any person if such action is necessary to obtain compliance with the Act or to avoid undue hardship." [bc-birth-regulation]
- SK: "Long form birth certificate" [sk-birth] "$40" [sk-birth] "Short form birth certificate" [sk-birth] "$35" [sk-birth]
- MB: "For each certificate issued by the director, including the search: $30.00" [mb-vs-fees]
- ON: "Regular online service" [on-birth] "Replacement regular online: birth certificate" [on-birth] "$35" [on-birth]
- QC: "Par Internet 38,50 $ 46,75 $" [qc-birth-fees] "Par la poste 55,00 $ 64,25 $" [qc-birth-fees]
- NB: "The fee for a birth certificate is $45 when applying in person or by mail and $40 when applying online." [nb-birth]
- NS: "It should take 4 to 6 weeks to get a Birth Certificate." [ns-birth] "Short Form Birth Certificate / $33.00" [ns-birth] "Long Form Birth Certificate / $39.90" [ns-birth]
- NL: "Birth certificates cost $35, or $30 online." [nl-birth]

### T3. Health card replacement
| Prov | How | Fee | Timing | Snapshot |
|---|---|---|---|---|
| AB | standalone card: call AHCIP 780-427-1432 (310-0000 first for toll free) | NOT PUBLISHED | new applications typically 5 days | ab-health-standalone |
| BC | ICBC office for photo card; call Health Insurance BC | free (combined licence: licence fees) | NOT PUBLISHED | bc-health |
| SK | Saskatchewan Account online, mail, or Regina desk | NOT PUBLISHED | see processing date on page | sk-health-replace |
| MB | online form or paper form | NOT PUBLISHED | NOT PUBLISHED | mb-health-replace-req |
| ON | unexpired photo card, no changes: phone 1-800-664-8988; else ServiceOntario with ID | NOT PUBLISHED | red-and-white to photo: 4-6 weeks | on-health-replace |
| QC | RAMQ | BLOCKED (403) | BLOCKED | - |
| NB | SNB office or mail form | $10; GIS seniors and income assistance exempt | NOT PUBLISHED | nb-health |
| NS | MSI Resident Services; change form | replacement fee NOT PUBLISHED (application/renewal free; info updates free) | updates 4-6 weeks | ns-health-apply, ns-health-update |
| PE | Health PEI | BLOCKED | BLOCKED | - |
| NL | MCP replacement form | free | NOT PUBLISHED | nl-health-faq |

Quotes for T3:
- AB: "If you have lost or damaged your standalone health card, you can get a replacement card. Call the AHCIP contact centre for help:" [ab-health-standalone] "AHCIP applications are typically processed within 5 days." [ab-health-standalone]
- BC: "There is no fee to obtain or replace a BC Services Card." [bc-health]
- SK: "Update or replace a health card" [sk-health-replace] "Send the appropriate completed form to:" [sk-health-replace]
- MB: "If your Manitoba Health Card is lost, stolen, or damaged you can request a replacement below." [mb-health-replace-req]
- ON: "If your name and address has not changed, you can replace an unexpired lost, stolen or damaged photo health card by calling ServiceOntario at 1-800-664-8988." [on-health-replace] "You will receive a new photo health card in 4 to 6 weeks." [on-health-replace]
- NB: "may have it replaced if it is lost, stolen or damaged for the minimal fee of $10.00." [nb-health] "Seniors who receive the Guaranteed Income Supplement," [nb-health] "Income assistance recipients, and" [nb-health]
- NS: "there’s no fee to apply or renew" [ns-health-apply] "There is no cost to update your personal information." [ns-health-update]
- NL: "Persons who are registered will receive new or replacement MCP cards cost free." [nl-health-faq]

### T4. Finding a family doctor or nurse practitioner
| Prov | Official service | Phone | Snapshot |
|---|---|---|---|
| AB | Alberta Find a Provider (albertafindaprovider.ca); Health Link | 811 | ab-doctor2, ab-doctor |
| BC | Health Connect Registry | 8-1-1 | bc-doctor |
| SK | no registry page read (SHA/gov pages 404); HealthLine for advice only | 811 | sk-healthline |
| MB | Family Doctor Finder | 204-786-7111 / 1-866-690-8260 | mb-doctor |
| ON | Health Care Connect (needs health card number) | 811 | on-doctor |
| QC | Québec Family Doctor Finder (GAMF) | via territory waiting list | qc-doctor |
| NB | NB Health Link | number NOT READ (flyer 404; search snippet 1-833-354-2300, unverified) | nb-doctor-campaign |
| NS | Need a Family Practice Registry (can start without a health card) | 811 | ns-doctor |
| PE | Patient registry | BLOCKED | - |
| NL | Patient Connect NL (no MCP card needed) | 1-833-913-4679 | nl-doctor-faq |

Quotes for T4:
- AB: "Find out if a clinic, family doctor or nurse practitioner is taking patients in your area." [ab-doctor2]
- BC: "If you live in B.C. and need a family doctor or nurse practitioner, register for the Health Connect Registry" [bc-doctor] "Call 8-1-1 if you need support with your registration." [bc-doctor]
- SK: "Call HealthLine at 811 for professional health or mental health and addictions advice, education and support." [sk-healthline]
- MB: "If you are looking for a home clinic in Manitoba, Family Doctor Finder can help you find one." [mb-doctor]
- ON: "A valid Ontario health card number (found on the front of the card)." [on-doctor]
- QC: "you can register on the waiting list by using the Québec Family Doctor Finder (GAMF)." [qc-doctor]
- NB: "If you were previously on the NB Health Link waitlist, your spot on the list remains the same." [nb-doctor-campaign]
- NS: "I'm new to Nova Scotia and I don't have a health card yet. Can I add my name to the registry?" [ns-doctor] "Yes. You can start your registration by calling 811." [ns-doctor]
- NL: "If you do not have" [nl-doctor-faq] "Internet access you can contact 1-833-913-4679 to register by phone." [nl-doctor-faq] "Yes. You can proceed with registering despite not having a MCP card" [nl-doctor-faq]

## (b) Proposed mapping: document type -> rule -> record ids
Produced by a word-matching script over detail.documents, with named exclusions; reviewed by eye. Case-insensitive unless noted. A record can sit in several types. Records that say "or" (e.g. licence or utility bill) appear under each type, so word the helper as "one option", not a requirement. Photo-of-you items (passport-style photos, service-dog photos) are deliberately not mapped to photo ID.

### CRA notice of assessment / proof of income statement (82 records)
- Rule: `notices? of assessment|proof of income statement|line (23600|15000|150|236|260)|avis de cotisation|T451E`
- Records: beaumont-recreation-inclusion-subsidy, grt-affordable-transit, ottawa-equipass, london-ontario-renovates, windsor-affordable-pass, windsor-recreation-assistance, hamilton-fare-assist, ottawa-hand-in-hand, trillium-drug-program, medical-expense-tax-credit, reddeer-fee-assistance, lethbridge-fee-assistance, medicinehat-fair-entry, strathcona-subsidy, bc-fair-pharmacare, bc-msp-supplementary-benefits, vancouver-leisure-access, surrey-leisure-access, victoria-life, saanich-life, kamloops-arch, halton-split, abbotsford-prc-subsidy, maple-ridge-access-pass-financial, nanaimo-leap, banff-access-program, blackfalds-recreation-fee-assistance, chestermere-community-access-program, drayton-valley-recreation-fee-assistance, edson-leisure-assist, rocky-mountain-house-rfap, strathmore-community-access-card, belleville-recreation-fee-assistance, chatham-kent-affordable-bus-pass, cornwall-fair, peterborough-recreation-subsidy, campbell-river-life, colwood-langford-life, cranbrook-leisure-access, duncan-leisure-access, port-moody-leisure-access, prince-rupert-recreation-access, quesnel-leisure-access, squamish-recreation-access, brantford-recreation-subsidy, high-river-community-access-program, langley-leisure-access-grant, nelson-rdck-leisure-access, port-coquitlam-financial-assistance, bc-rental-assistance-program, bc-safer, ab-blue-cross-non-group, sk-employment-incentive, sk-family-respite-intellectual-disability, saskatoon-leisure-access-program, saskatoon-low-income-bus-pass, winnipeg-recreation-fee-assistance, nb-healthy-smiles-clear-vision, ns-harp, ns-housing-repair-accessibility, bridgewater-pro-kids, ns-child-care-subsidy, pe-caregiver-benefit, pe-renovation-persons-disabilities, pe-home-renovation-seniors, pe-seniors-safe-at-home, pe-out-of-province-travel, pe-seniors-hearing-aid, pe-seniors-independence-initiative, pe-family-housing, pe-seniors-housing, pe-seniors-property-tax-deferral, st-johns-children-recreation-subsidy, st-johns-adult-recreation-subsidy, quebec-equimobilite, halifax-affordable-transit-pass, halifax-recreation-access, aish, adap, waterloo-ontario-renovates, hvmp, kelowna-recreation-assistance, mission-play-pass, hinton-low-income-recreation-access, devon-resident-affordability, sydney-cbrm-low-income-tax-exemption, kentville-property-tax-exemption, truro-low-income-tax-exemption, wolfville-low-income-tax-exemption, yarmouth-low-income-tax-exemption, amherst-low-income-tax-reduction, antigonish-low-income-tax-exemption, lunenburg-property-tax-relief, ajax-recreation-financial-assistance, oshawa-recreation-access-assistance, pickering-recreation-financial-assistance, pickering-snow-clearing-program, thunder-bay-tax-water-credit, salmon-arm-access-pass, paradise-low-income-tax-assistance, torbay-property-tax-reductions, conception-bay-south-tax-reductions, mount-pearl-tax-relief, gander-property-tax-reduction, clarenville-property-tax-reduction, brooks-recreation-fee-assistance, peace-river-taxi-pass, slave-lake-leap, warman-community-culture-arts-fund, whitby-access-program, thunder-bay-affordable-access, delta-leisure-access-program, saint-john-pro-kids, yt-pioneer-utility-grant, yt-dental-program, nt-extended-health-benefits, nt-housing-benefit, nu-senior-fuel-subsidy, yt-rent-benefit, yt-social-housing, chilliwack-leisure-access-pass, york-transit-assistance, newmarket-care, richmond-hill-fee-assistance, bridgewater-low-income-tax-exemption, halifax-property-tax-exemption-deferral, halifax-snow-removal, yellowknife-access-for-all, yellowknife-disability-tax-relief, coaldale-fee-assistance, ottawa-tax-deferral, vaughan-recassist, hvgb-low-income-tax-relief, labrador-city-tax-rebate, whistler-play-credit, shelburne-low-income-tax-exemption

### Income proof or tax return, NOA not named (offer the NOA entry as one option only) (50 records)
- Rule: income / tax return wording, minus records above
- Records: brampton-activeassist, toronto-fair-pass, toronto-welcome-policy, odsp, cdb-adult, canadian-dental-care-plan, child-health-benefit, calgary-fair-entry, edmonton-fare-assistance, airdrie-fair-access, woodbuffalo-lift, sprucegrove-low-income-transit, cochrane-connect-card, okotoks-fee-assistance, canmore-affordable-services, lloydminster-recreation-access, fortsask-access, bc-healthy-kids, bc-raha, bc-workbc-assistive-technology, bc-sales-tax-credit, niagara-transit-benefit-pass, new-westminster-financial-assistance, prince-george-lap, morinville-wrap, west-vancouver-recreation-financial-assistance, on-child-benefit, on-gains, on-ontario-works, on-trillium-benefit, bc-family-benefit, ab-sharp, bc-subsidized-housing, sk-income-support, sk-seniors-income-plan, sk-personal-care-home-benefit, sk-low-income-tax-credit, mb-rent-assist, mb-prenatal-benefit, ns-seniors-care-grant, ns-seniors-property-tax-rebate, ns-rent-supplement, pe-home-energy-low-income, pe-social-assistance, nl-child-benefit, nl-child-care-subsidy, qc-allocation-famille, qc-credit-solidarite, qc-prime-travail-adaptee, qc-credit-maintien-domicile, brooks-recreation-fee-assistance, peace-river-taxi-pass, slave-lake-leap, warman-community-culture-arts-fund, dieppe-pro-kids, whitby-access-program, thunder-bay-affordable-access, delta-leisure-access-program, north-vancouver-nvrc-financial-assistance, montreal-acces-loisirs, saguenay-tarification-sociale, saguenay-acces-loisirs, levis-acces-loisirs, sherbrooke-fonds-sport-loisir
- Excluded false matches: london-ontario-renovates

### Proof of address or residency (85 records)
- Rule: `proof of … address|residence|residency`, `proof you live`, `utility bill`, `showing … address`, `preuve de résidence`
- Records: grt-affordable-transit, windsor-affordable-pass, windsor-recreation-assistance, hamilton-fare-assist, brampton-activeassist, mississauga-activeassist, ottawa-hand-in-hand, ssah, aish, adap, pdd, fscd, dres, ramp, calgary-fair-entry, edmonton-fare-assistance, reddeer-fee-assistance, lethbridge-fee-assistance, medicinehat-fair-entry, grandeprairie-aish-pass, strathcona-subsidy, airdrie-fair-access, woodbuffalo-lift, sprucegrove-low-income-transit, leduc-subsidies, cochrane-connect-card, okotoks-fee-assistance, canmore-affordable-services, lloydminster-recreation-access, fortsask-access, bc-autism-funding-under-6, bc-autism-funding-6-18, vancouver-leisure-access, burnaby-fair-play, richmond-rec-fee-subsidy, victoria-life, saanich-life, kelowna-recreation-assistance, coquitlam-far, kamloops-arch, halton-split, abbotsford-prc-subsidy, abbotsford-specialized-access, maple-ridge-access-pass-financial, maple-ridge-access-pass-disability, nanaimo-leap, new-westminster-financial-assistance, banff-access-program, chestermere-community-access-program, drayton-valley-recreation-fee-assistance, strathmore-community-access-card, belleville-recreation-fee-assistance, cornwall-fair, peterborough-recreation-subsidy, campbell-river-life, colwood-langford-life, courtenay-comox-rap-leap, cranbrook-leisure-access, pitt-meadows-fee-subsidy, port-moody-leisure-access, prince-rupert-recreation-access, squamish-recreation-access, dawson-creek-leisure-access, high-river-community-access-program, langley-leisure-access-grant, morinville-wrap, nelson-rdck-leisure-access, port-coquitlam-financial-assistance, on-healthy-smiles, on-ontario-works, on-seniors-dental, sk-autism-individualized-funding, saskatoon-leisure-access-program, saskatoon-low-income-bus-pass, ns-rent-supplement, ns-public-housing, ns-child-care-subsidy, pe-social-assistance, pe-family-housing, pe-seniors-housing, nl-child-care-subsidy, st-johns-children-recreation-subsidy, st-johns-adult-recreation-subsidy, gatineau-echo, mission-play-pass, brooks-recreation-fee-assistance, slave-lake-leap, devon-resident-affordability, dieppe-pro-kids, ajax-recreation-financial-assistance, clarington-fee-assistance, oshawa-recreation-access-assistance, whitby-access-program, thunder-bay-affordable-access, delta-leisure-access-program, north-vancouver-nvrc-financial-assistance, salmon-arm-access-pass, montreal-acces-loisirs, levis-acces-loisirs

### Government photo ID (card) (47 records)
- Rule: `photo ID`, `photo identification`, `government(-issued) ID`, `driver's licence`, `photo card`, `pièce d'identité`
- Records: waterloo-ontario-renovates, grt-affordable-transit, london-ontario-renovates, windsor-affordable-pass, windsor-recreation-assistance, hamilton-fare-assist, brampton-activeassist, ssah, parking-placard, reddeer-fee-assistance, strathcona-subsidy, bc-dental-supplement, bc-fuel-tax-refund-disabilities, vancouver-leisure-access, surrey-leisure-access, saanich-life, coquitlam-far, kamloops-arch, niagara-transit-benefit-pass, halton-split, abbotsford-prc-subsidy, abbotsford-specialized-access, nanaimo-leap, prince-george-lap, drayton-valley-recreation-fee-assistance, belleville-recreation-fee-assistance, cornwall-fair, campbell-river-life, colwood-langford-life, cranbrook-leisure-access, duncan-leisure-access, port-moody-leisure-access, prince-rupert-recreation-access, squamish-recreation-access, cornwall-community-bus-pass, morinville-wrap, on-odsp-health-benefits, sk-autism-individualized-funding, nl-child-care-subsidy, st-johns-children-recreation-subsidy, st-johns-adult-recreation-subsidy, corner-brook-free-transit-pass, qc-objectif-emploi, quebec-equimobilite, halifax-recreation-access, hvmp, mission-play-pass, slave-lake-leap, barrie-cnib-free-transit, sudbury-gova-disability-fare, sherbrooke-solidarite-transport
- Excluded false matches: ottawa-a-card

### Any ID, photo not stated (9 records)
- Rule: `identification` / `ID` (case-sensitive ID), no photo wording
- Records: on-parking-permit, bc-disability-assistance-pwd, bc-csg-students-disabilities, chestermere-community-access-program, strathmore-community-access-card, peterborough-ow-odsp-transit-pass, high-river-community-access-program, nelson-rdck-leisure-access, saskatoon-accessible-parking-permit-subsidy, peace-river-taxi-pass, timmins-reduced-transit-fare, vernon-affordable-access
- Excluded false matches: grt-taxi-coupons, ottawa-community-pass, ottawa-a-card, toronto-fair-pass, toronto-welcome-policy

### SIN (30 records)
- Rule: `SIN`, `social insurance` (case-sensitive SIN)
- Records: grt-affordable-transit, odsp, dtc, cdb-adult, rdsp, bc-fair-pharmacare, bc-disability-assistance-pwd, bc-bus-pass, bc-csg-students-disabilities, bc-workbc-employment-services, bc-property-tax-deferment-disabilities, on-healthy-smiles, on-ontario-works, on-seniors-dental, on-oesp, bc-income-assistance, sk-said, sk-income-support, sk-employment-incentive, sk-autism-individualized-funding, mb-prenatal-benefit, nb-social-assistance, ns-seniors-pharmacare, ns-family-pharmacare, ns-harp, ns-seniors-care-grant, ns-seniors-property-tax-rebate, ns-rent-supplement, ns-public-housing, pe-caregiver-benefit, ei-sickness, oas-gis, oas-allowance, oas-allowance-survivor

### Birth certificate / proof of age (14 records)
- Rule: `birth certificate`, `birth or baptismal`, `proof of age`, `preuve d'âge`, `certificat de naissance`
- Records: waterloo-ontario-renovates, ssah, odsp, bc-autism-funding-under-6, bc-autism-funding-6-18, niagara-transit-benefit-pass, chatham-kent-affordable-bus-pass, high-river-community-access-program, on-ontario-works, bc-safer, ab-seniors-benefit, montreal-transport-adapte, laval-transport-adapte, sherbrooke-transport-adapte, pickering-snow-clearing-program

### Citizenship / immigration status (citizenship certificate, PR card, papers) (27 records)
- Rule: `citizen`, `permanent residen`, `immigration`, `refugee`, `status in Canada`, `legal entitlement`, `passport`
- Records: waterloo-ontario-renovates, grt-affordable-transit, london-ontario-renovates, mississauga-activeassist, ssah, odsp, cdb-adult, aish, adap, dres, ramp, strathcona-subsidy, burnaby-fair-play, niagara-transit-benefit-pass, halton-split, abbotsford-prc-subsidy, banff-access-program, edson-leisure-assist, strathmore-community-access-card, chatham-kent-affordable-bus-pass, on-ontario-works, bc-rental-assistance-program, bc-safer, ns-public-housing, ns-child-care-subsidy, pe-social-assistance, gatineau-echo, saguenay-tarification-sociale
- Excluded false matches: pe-seniors-property-tax-deferral

### Certificate of Indian Status (2 records)
- Rule: `Indian Status`, `Treaty Status`
- Records: ssah, lloydminster-recreation-access

### Health card / health number (58 records)
- Rule: `health card`, `health number`, `Services Card`, `Medicare card`, `MCP`, `OHIP card`, `carte d'assurance maladie`
- Records: windsor-affordable-pass, windsor-recreation-assistance, hamilton-fare-assist, trillium-drug-program, ssah, on-adp, odsp, aadl, adult-health-benefit, child-health-benefit, bc-fair-pharmacare, bc-msp-supplementary-benefits, bc-pharmacare-plan-c, bc-fnha-health-benefits, bc-healthy-kids, bc-autism-funding-under-6, bc-autism-funding-6-18, bc-optical-supplement, bc-at-home-medical, bc-dental-supplement, niagara-transit-benefit-pass, strathmore-community-access-card, chatham-kent-affordable-bus-pass, courtenay-comox-rap-leap, high-river-community-access-program, on-ontario-works, on-drug-benefit, on-home-community-care, on-odsp-health-benefits, ab-seniors-dental-optical, sk-said, sk-income-support, sk-employment-incentive, sk-sail, sk-supplementary-health, sk-family-health-benefits, sk-autism-individualized-funding, sk-cochlear-processor, nb-social-assistance, nb-prescription-drug-program, nb-extra-mural, nb-health-services-equipment, ns-income-assistance, ns-caregiver-benefit, ns-seniors-pharmacare, ns-family-pharmacare, ns-childrens-oral-health, ns-seniors-wheelchair-loan, pe-caregiver-benefit, nl-dental-programs, qc-aides-visuelles, qc-appareils-deficience-physique, montreal-transport-adapte, laval-transport-adapte, sherbrooke-transport-adapte, qc-protheses-oculaires, qc-services-dentaires, qc-services-optometriques, nt-extended-health-benefits, nt-medical-travel, nu-extended-health-benefits, nu-medical-travel

### Medical form / professional certification (85 records)
- Rule: medical, practitioner, diagnosis, assessment-by-professional wording (reviewed by eye)
- Records: passport-program, ssah, ontario-autism-program, cpp-disability, excise-gasoline-tax-refund, disability-supports-deduction, medical-expense-tax-credit, canada-caregiver-credit, aish, adap, pdd, fscd, parking-placard, bc-pwd-designation, bc-pharmacare-plan-p, bc-medical-transportation, handydart-translink, handydart-bctransit, bc-disability-assistance-pwd, bc-autism-funding-under-6, bc-autism-funding-6-18, bc-cy-disability-benefit, bc-monthly-nutritional-supplement, sparc-parking-permit, bc-medical-equipment-devices, bc-at-home-medical, bc-at-home-saet, bc-clbc, bc-csg-students-disabilities, bc-additional-home-owner-grant, bc-raha, bc-fuel-tax-refund-disabilities, bc-property-tax-deferment-disabilities, abbotsford-specialized-access, on-dso-adult-services, bc-nursing-support-services, bc-ppmb, bc-hearing-supplements, ab-income-support, ab-seniors-special-needs-assistance, sk-autism-individualized-funding, sk-adaptations-for-independence, sk-accessible-parking, mb-childrens-disability-services, mb-community-living-disability-services, mb-primary-caregiver-tax-credit, mb-residential-adaptations, brandon-access-transit, nb-accessible-parking, nb-preschool-autism, nb-health-services-equipment, nb-hearing-aid-program, ns-housing-repair-accessibility, ns-accessible-parking, pe-renovation-persons-disabilities, pe-accessability-supports, pe-seniors-hearing-aid, pe-accessible-parking, nl-health-related-services, nl-home-modification, nl-accessible-parking, nl-mtap, st-johns-attendant-pass, corner-brook-cbt-link, nl-dental-programs, qc-solidarite-sociale, qc-aides-auditives, qc-appareils-deficience-physique, qc-aides-elimination, qc-aides-vie-quotidienne, qc-triporteurs, qc-ambulateurs, qc-tricycles, qc-chaussures-orthetiques, qc-transport-hebergement, qc-prestations-speciales, qc-besoins-particuliers-adultes, qc-besoins-particuliers-jeunes, qc-prets-bourses-dfm, trois-rivieres-transport-adapte, qc-carte-accompagnement-autocar, qc-protheses-oculaires, qc-lunettes-enfants, halifax-access-a-bus, hvmp, riverview-access-transit, ajax-snow-removal-program, pickering-snow-clearing-program, guelph-mobility-services, sault-ste-marie-parabus, thunder-bay-discount-lift-pass, saguenay-transport-adapte, levis-transport-adapte, drummondville-transport-adapte, granby-transport-adapte, ei-sickness, ei-caregiving, veterans-disability, nt-mobility-modifications, nt-property-tax-relief, nt-student-disability-grants
- Excluded false matches: adult-health-benefit, bc-fnha-health-benefits, on-drug-benefit, sk-early-childhood-intervention, nl-65plus-plan

### Direct deposit details / void cheque (20 records)
- Rule: `direct deposit`, `void cheque`, `banking (details|information)`, `dépôt direct`
- Records: odsp, cdb-adult, on-ontario-works, bc-income-assistance, bc-rental-assistance-program, bc-safer, ab-seniors-benefit, ab-sharp, sk-said, sk-income-support, sk-employment-incentive, sk-autism-individualized-funding, sk-personal-care-home-benefit, mb-child-benefit, mb-55-plus, pe-caregiver-benefit, pe-accessability-supports, pe-social-assistance, qc-prets-bourses-dfm, qc-credit-solidarite, ei-sickness, oas-gis, oas-allowance, oas-allowance-survivor
- Excluded false matches: edson-leisure-assist

### Bank statements (20 records)
- Rule: `bank statement`
- Records: waterloo-ontario-renovates, windsor-affordable-pass, windsor-recreation-assistance, strathcona-subsidy, bc-disability-assistance-pwd, niagara-transit-benefit-pass, chestermere-community-access-program, drayton-valley-recreation-fee-assistance, cranbrook-leisure-access, high-river-community-access-program, morinville-wrap, on-ontario-works, bc-rental-assistance-program, ab-income-support, sk-said, sk-personal-care-home-benefit, moose-jaw-discounted-monthly-pass, pe-accessability-supports, pe-social-assistance, pe-seniors-hearing-aid

### DTC approval proof (12 records)
- Rule: `DTC`, `disability tax credit`, `T2201`
- Records: cdb-adult, child-disability-benefit, rdsp, cwb-disability, bc-home-reno-tax-credit, vancouver-leisure-access, surrey-leisure-access, maple-ridge-access-pass-disability, bc-subsidized-housing, nl-disability-benefit, qc-deficience-grave-prolongee, qc-prime-travail-adaptee, thunder-bay-discount-lift-pass

### Representative / power of attorney (hand-picked) (3 records)
- Rule: power of attorney, representation agreement, responsible-person consent
- Records: bc-fuel-tax-refund-disabilities, ns-seniors-property-tax-rebate, sk-personal-care-home-benefit, nihb, jordans-principle

### Consent to check income / release information (17 records)
- Rule: consent or release wording
- Records: waterloo-homemaking-support, adult-health-benefit, leduc-subsidies, bc-access-grant-students-disabilities, bc-additional-home-owner-grant, cranbrook-leisure-access, quesnel-leisure-access, terrace-affordable-recreation-access, bc-rental-assistance-program, bc-safer, sk-family-respite-intellectual-disability, nb-preschool-autism, pe-renovation-persons-disabilities, pe-home-renovation-seniors, pe-seniors-safe-at-home, pe-dental-care, qc-adaptation-domicile


## Blocked, missing and not read
- BLOCKED (bot check / 403, not bypassed): all princeedwardisland.ca pages tried (photo ID, birth certificate, health card, patient registry: Radware); RAMQ health card pages (403); SAAQ (Radware).
- Not found / 404 (not blocks): several guessed URLs; no current snapshot for Saskatchewan doctor finder, NB Health Link phone flyer, quebec.ca health card page.
- patientconnect NL, nblink, skdocs: connection failed.
- NS registry form uses reCAPTCHA; only the information pages were read, the form was not touched.
- IRCC processing times are script-loaded: not read.
- SGI photo ID was read with the built-in browser (script-rendered page); all others by plain fetch.
- Web search summaries were used only to find URLs; no fact above rests on them unless labelled "search snippet, unverified".

## Sources (snapshot -> URL)
- ab-ahcip-bulletin: https://open.alberta.ca/dataset/ab28f50c-3fae-42c4-9460-86cd547f1043/resource/94f31b45-5195-473f-835d-8713c0743e86/download/hlth-ahcip-bulletin-gen-145-2024-02-06.pdf
- ab-birth: https://www.alberta.ca/order-birth-certificate
- ab-dia-guide: https://open.alberta.ca/dataset/05e07999-8214-47b9-a1dd-e924e7aae4cf/resource/01099106-afdb-43ce-9b2b-daa778e74c7b/download/alss-your-guide-to-disability-income-assistance-2026-11.pdf
- ab-doctor: https://www.primarycarealberta.ca/page14176.aspx
- ab-doctor2: https://albertafindaprovider.ca/
- ab-health-card: https://www.alberta.ca/health-cards
- ab-health-standalone: https://www.alberta.ca/standalone-alberta-personal-health-card
- ab-health: https://www.alberta.ca/ahcip-update-status
- ab-homeless-id: https://open.alberta.ca/dataset/a1a9c381-2fa2-41f2-9ee9-1359ea622a2a/resource/716ac092-3262-4fbc-b921-df5014f31d9b/download/homeless-overview-gov-issued-id-tipsheet.pdf
- ab-id-certification: https://open.alberta.ca/dataset/a1a9c381-2fa2-41f2-9ee9-1359ea622a2a/resource/d69b0438-06d8-4fed-8964-36278e57d667/download/homelessness-identity-certification-process-tipsheet.pdf
- ab-photo-id-fees: https://open.alberta.ca/dataset/4883fcbd-8a22-400f-80d0-89f590100a9b/resource/b012651f-1677-40fc-8f97-5107111b3534/download/sartr-registry-agent-product-catalogue-2026-10.pdf
- ab-photo-id: https://www.alberta.ca/get-id-card
- bc-birth-regulation: https://www.bclaws.gov.bc.ca/civix/document/id/complete/statreg/69_82
- bc-birth: https://www2.gov.bc.ca/gov/content/life-events/births/birth-certificates
- bc-doctor: https://www.healthlinkbc.ca/find-care/health-connect-registry
- bc-doctor3: https://www.healthlinkbc.ca/search?kw=how+find+family+doctor+nurse+practitioner
- bc-health: https://www2.gov.bc.ca/gov/content/health/health-drug-coverage/msp/bc-residents/personal-health-identification/your-bc-services-card
- bc-homelessness-policy: https://www2.gov.bc.ca/gov/content/governments/policies-for-government/bcea-policy-and-procedure-manual/case-administration/homelessness
- bc-id-card: https://www2.gov.bc.ca/gov/content/governments/government-id/bc-services-card
- bc-id-fees: https://www.bclaws.gov.bc.ca/civix/document/id/complete/statreg/334_91
- bc-id-supplement: https://www2.gov.bc.ca/gov/content/governments/policies-for-government/bcea-policy-and-procedure-manual/general-supplements-and-programs/identification-supplement
- bc-nohome-msp: https://www2.gov.bc.ca/gov/content/health/health-drug-coverage/msp/bc-residents/eligibility-and-enrolment
- bc-photo-id-accepted: https://www.icbc.com/driver-licensing/visit-dl-office/Accepted-ID
- bc-photo-id-attest: https://www.partners.icbc.com/driver-services/secondary-id-alternative-address-attestation
- bc-pwd-policy: https://www2.gov.bc.ca/gov/content/governments/policies-for-government/bcea-policy-and-procedure-manual/pwd-designation-and-application/designation-application
- canada-manage-assets: https://www.canada.ca/en/employment-social-development/corporate/seniors-forum-federal-provincial-territorial/manage-protect-assets.html
- canada-poa-brochure: https://www.canada.ca/content/dam/esdc-edsc/documents/corporate/seniors/forum/brochure_attorney.pdf
- cpp-d-medical: https://www.canada.ca/en/services/benefits/publicpensions/cpp-disability-benefit/apply.html
- cpp-medical-pro: https://www.canada.ca/en/services/benefits/publicpensions/cpp-disability-benefit/medical-professionals.html
- cra-direct-deposit: https://www.canada.ca/en/revenue-agency/services/about-canada-revenue-agency-cra/direct-deposit.html
- cra-dtc-apply: https://www.canada.ca/en/revenue-agency/services/tax/individuals/segments/tax-credits-deductions-persons-disabilities/disability-tax-credit/how-apply-dtc.html
- cra-dtc-decision: https://www.canada.ca/en/revenue-agency/services/tax/individuals/segments/tax-credits-deductions-persons-disabilities/disability-tax-credit/cra-decision-dtc.html
- cra-dtc-review: https://www.canada.ca/en/revenue-agency/services/tax/individuals/segments/tax-credits-deductions-persons-disabilities/disability-tax-credit/cra-review-dtc.html
- cra-free-clinics: https://www.canada.ca/en/revenue-agency/services/tax/individuals/community-volunteer-income-tax-program/need-a-hand-complete-your-tax-return.html
- cra-noa: https://www.canada.ca/en/services/taxes/income-tax/personal-income-tax/after-you-file/noa-nor.html
- cra-nofixed-factsheet: https://www.canada.ca/content/dam/cra-arc/camp-promo/factsheet/fctsht_hsngnscr-en.pdf
- cra-nofixed: https://www.canada.ca/en/revenue-agency/services/tax/individuals/segments/housing-insecurity.html
- cra-proof-of-income: https://www.canada.ca/en/revenue-agency/services/e-services/digital-services-individuals/a-proof-income-statement-option-print.html
- cra-rep-legal: https://www.canada.ca/en/revenue-agency/services/tax/representative-authorization/legal-representative.html
- cra-rep-overview: https://www.canada.ca/en/revenue-agency/services/tax/representative-authorization/overview.html
- cra-representative: https://www.canada.ca/en/revenue-agency/services/tax/representative-authorization.html
- cra-t2201-fees: https://www.canada.ca/en/revenue-agency/services/tax/individuals/segments/tax-credits-deductions-persons-disabilities/disability-tax-credit/how-apply-dtc.html
- esdc-direct-deposit: https://www.canada.ca/en/public-services-procurement/services/payments-to-from-government/direct-deposit/individuals-canada.html
- esdc-sin-apply: https://www.canada.ca/en/employment-social-development/services/sin/apply.html
- esdc-sin-lost: https://www.canada.ca/en/employment-social-development/services/sin/lost.html
- esdc-sin-protect: https://www.canada.ca/en/employment-social-development/services/sin/protection.html
- esdc-sin: https://www.canada.ca/en/employment-social-development/services/sin.html
- fcac-basic-banking: https://www.canada.ca/en/financial-consumer-agency/services/industry/bulletins/access-basic-banking.html
- fcac-lowcost: https://www.canada.ca/en/financial-consumer-agency/services/banking/bank-accounts/low-cost-no-cost.html
- fcac-open-account: https://www.canada.ca/en/financial-consumer-agency/services/banking/opening-bank-account.html
- fcac-rights: https://www.canada.ca/en/financial-consumer-agency/services/rights-responsibilities/rights-banking/accounts-rights-responsibilities.html
- fintrac-nofixed: https://fintrac-canafe.canada.ca/guidance-directives/client-clientele/Guide11/11-eng
- ircc-citizenship-about: https://www.canada.ca/en/immigration-refugees-citizenship/services/canadian-citizenship/proof-citizenship/about.html
- ircc-citizenship-apply: https://www.canada.ca/en/immigration-refugees-citizenship/services/canadian-citizenship/proof-citizenship/apply.html
- ircc-citizenship-docs: https://www.canada.ca/en/immigration-refugees-citizenship/services/canadian-citizenship/proof-citizenship/documents.html
- ircc-citizenship-proof: https://www.canada.ca/en/immigration-refugees-citizenship/services/canadian-citizenship/proof-citizenship.html
- ircc-fees: https://ircc.canada.ca/english/information/fees/fees.asp
- ircc-pr-apply: https://www.canada.ca/en/immigration-refugees-citizenship/services/permanent-residents/card/apply.html
- ircc-pr-card: https://www.canada.ca/en/immigration-refugees-citizenship/services/permanent-residents/card.html
- ircc-pr-eligibility: https://www.canada.ca/en/immigration-refugees-citizenship/services/permanent-residents/card/eligibility.html
- ircc-processing: https://www.canada.ca/en/immigration-refugees-citizenship/services/application/check-processing-times.html
- isc-scis-apply: https://www.sac-isc.gc.ca/eng/1695837901058/1695837939989
- isc-status-after: https://www.sac-isc.gc.ca/eng/1771875678901/1771875758710
- isc-status-card: https://www.sac-isc.gc.ca/eng/1100100032424/1572461852643
- isc-status-documents: https://www.sac-isc.gc.ca/eng/1695838923064/1695838953647
- isc-status-get: https://www.sac-isc.gc.ca/eng/1100100032380/1572461388012
- isc-status-guarantor: https://www.sac-isc.gc.ca/eng/1695839158633/1695839193332
- isc-status-replace: https://www.sac-isc.gc.ca/eng/1695840983601/1695841067623
- isc-status-submit: https://www.sac-isc.gc.ca/eng/1695839818435/1695839847447
- isc-temp: https://www.sac-isc.gc.ca/eng/1551364517335/1572460866709
- mb-birth-fees: https://vitalstats.gov.mb.ca/certificates.html
- mb-birth: https://vitalstats.gov.mb.ca/
- mb-doctor: https://www.gov.mb.ca/health/familydoctorfinder/
- mb-doctor2: https://www.gov.mb.ca/health/primarycare/access/
- mb-health-register: https://www.gov.mb.ca/health/mhsip/registration.html
- mb-health-replace-req: https://www.gov.mb.ca/health/mhsip/update-requests/replacement-card.html
- mb-health-replace: https://www.gov.mb.ca/health/mhsip/health-card-information.html
- mb-health-update: https://www.gov.mb.ca/health/mhsip/updatehealthcard.html
- mb-health: https://www.gov.mb.ca/health/mhsip/index.html
- mb-photo-id: https://www.mpi.mb.ca/how-to-apply-for-an-identification-card/
- mb-vs-fees: https://vitalstats.gov.mb.ca/fees_and_services.html
- nb-birth: https://www.gnb.ca/en/topic/family-home-community/vital-statistics/birth-certificate.html
- nb-doctor-campaign: https://www.gnb.ca/en/campaign/accessing-health-care-nb.html
- nb-health: https://www2.gnb.ca/content/gnb/en/departments/health/DrugPlans/content/medicare/RenewalorReplacement.html
- nb-photo-docs: https://www2.gnb.ca/content/gnb/en/departments/public-safety/community_safety/content/drivers_vehicles/content/drivers-licence-and-photo-id.html
- nb-photo-id: https://www.gnb.ca/en/topic/driving-transportation/driving-licensing/photo-id.html
- nl-birth: https://www.gov.nl.ca/gs/birth/birth-certificate/
- nl-doctor-faq: https://www.gov.nl.ca/hcs/files/Frequently-Asked-Questions.pdf
- nl-health-faq: https://www.gov.nl.ca/hcs/faq/mcp/
- nl-health: https://www.gov.nl.ca/hcs/mcp/
- nl-photo-docs: https://www.gov.nl.ca/motorregistration/new-drivers/identification-documentation/
- nl-photo-fees: https://www.gov.nl.ca/motorregistration/files/drivers-fees.pdf
- nl-photo-id: https://www.gov.nl.ca/motorregistration/new-drivers/photo-identification-card/
- ns-birth: https://www.novascotia.ca/apply-birth-certificate
- ns-doctor: https://www.nshealth.ca/clinics-programs-and-services/need-family-practice-registry
- ns-doctor2: https://needafamilypractice.nshealth.ca/
- ns-health-apply: https://www.novascotia.ca/apply-health-card
- ns-health-documents: https://www.novascotia.ca/documents-needed-apply-health-card
- ns-health-renew: https://www.novascotia.ca/renew-your-health-card
- ns-health-update: https://www.novascotia.ca/update-your-health-card-information
- ns-health: https://www.novascotia.ca/programs-and-services/nova-scotia-health-insurance-program
- ns-photo-id-new: https://novascotia.ca/driving-and-road-safety/
- ns-photo-id-rmv: https://novascotia.ca/sns/rmv/other/id_req.asp
- ns-photo-id: https://novascotia.ca/sns/paal/RMV/paal275.asp
- ns-virtualcare: https://news.novascotia.ca/en/2022/08/31/virtual-care-available-more-patients
- on-birth-waiver: https://www.ontario.ca/page/poverty-reduction-strategy-2023-annual-report
- on-birth: https://www.ontario.ca/page/get-or-replace-ontario-birth-certificate
- on-doctor: https://www.ontario.ca/page/health-care-connect-find-family-doctor-or-nurse-practitioner?redirect_id=page%2Ffind-family-doctor-or-nurse-practitioner&redirect_year=2026
- on-health-cards: https://www.ontario.ca/page/health-cards
- on-health-documents: https://www.ontario.ca/page/documents-needed-get-health-card
- on-health-replace: https://www.ontario.ca/page/replace-cancel-or-change-information-your-health-card
- on-health: https://www.ontario.ca/page/apply-ohip-and-get-health-card
- on-odsp-ddp: https://www.ontario.ca/page/ontario-disability-support-program-disability-determination-package
- on-ow-id: https://www.ontario.ca/document/ontario-works-policy-directives
- on-photo-id: https://www.ontario.ca/page/ontario-photo-card
- qc-birth-fees: https://etatcivil.gouv.qc.ca/publications/Tableau%20des%20tarifs%202026-2027.pdf
- qc-birth: https://www.etatcivil.gouv.qc.ca/en/certificate-copy/processing-time.html
- qc-doctor: https://www.quebec.ca/en/health/finding-a-resource/registering-with-a-family-doctor
- qc-id-curator: https://cdn-contenu.quebec.ca/cdn-contenu/curateur-public/pdf/trousse_mesur_assist_en.pdf
- qc-photo-id-elections: https://www.electionsquebec.qc.ca/en/understand/understanding-voting/how-to-vote/
- sc-cpp-apply: https://www.canada.ca/en/services/benefits/publicpensions/cpp/apply.html
- sc-isp-rep: https://www.canada.ca/en/employment-social-development/programs/old-age-security/reports/oas-toolkit.html
- sc-isp1603: https://catalogue.servicecanada.gc.ca/content/EForms/en/Detail.html?Form=ISP1603
- sk-birth: https://www.ehealthsask.ca/residents/birth-marriage-death-certificates/birth-certificates
- sk-health-replace: https://www.ehealthsask.ca/residents/health-cards/update-or-replace-health-card
- sk-health: https://www.ehealthsask.ca/residents/health-cards
- sk-healthline: https://www.saskatchewan.ca/residents/health/accessing-health-care-services/healthline
- sk-photo-id: https://sgi.sk.ca/photo-id
- line-26000 (research/2026-12-tax-time/snapshots): URL: https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-26000-taxable-income.html
