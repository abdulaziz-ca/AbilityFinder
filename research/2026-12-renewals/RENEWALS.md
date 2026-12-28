# Renewal rules for the "Upcoming renewals" pilot

Fetched 2026-12-28 with curl from official or program-operator pages. Page text in `snapshots/`. Line numbers are public/data.js.
Date types: (a) fixed calendar date; (b) on the person's own letter/permit/notice; (c) counted from issue by a published period; (d) not published.
"NOT PUBLISHED" means not found on the pages listed, not that no rule exists.
ResourceAbilities, SPARC BC, SaskAbilities and Manitoba Possible are the program operators, not government pages.

## Blocked or not retrieved
- BLOCKED (Radware captcha): https://saaq.gouv.qc.ca/personnes-handicapees/vignette-stationnement. Not bypassed; only the SAAQ PDF was used.
- HTTP 500: https://open.alberta.ca/publications/your-guide-to-disability-income-assistance (the AISH/ADAP guide). Not read.

## dtc

**Date type:** (b) the year(s) shown on the person's notice of determination

- Approval may be permanent or temporary. Expiry: only if the notice has one.
- How early: re-apply at any time in the year. CRA says it notifies 1 year ahead and again in the expiry year, on the notice of assessment.
- Also re-apply if CRA asks. Must tell CRA in writing if the condition improves past the criteria.
- Medical practitioner certification: every application has a Part B. Fee set by the practitioner. Phone 1-800-959-8281.
- Lapse, RDSP: see the rdsp section (no contributions, grants or bonds; withdrawals trigger repayment before age 60).
- Lapse, CDB: DTC approval is a stated eligibility requirement and payments can stop when a requirement is no longer met. A page saying exactly what happens to CDB on the day a DTC period ends: NOT PUBLISHED on pages checked.
- Lapse, Child Disability Benefit: child must continue to be approved.

**Official quotes**

- "If you are approved, the notice of determination will show which year(s) you are eligible for the DTC." ([dtc-decision](https://www.canada.ca/en/revenue-agency/services/tax/individuals/segments/tax-credits-deductions-persons-disabilities/disability-tax-credit/cra-decision-dtc.html), snapshots/dtc-decision.txt)
- "If your notice does not have an expiry date, you do not need to send in another DTC application, unless we ask you to" ([dtc-decision](https://www.canada.ca/en/revenue-agency/services/tax/individuals/segments/tax-credits-deductions-persons-disabilities/disability-tax-credit/cra-decision-dtc.html), snapshots/dtc-decision.txt)
- "If your notice has an expiry date, you will have to re-apply at the end of that period or if we ask you to submit a new application before then" ([dtc-decision](https://www.canada.ca/en/revenue-agency/services/tax/individuals/segments/tax-credits-deductions-persons-disabilities/disability-tax-credit/cra-decision-dtc.html), snapshots/dtc-decision.txt)
- "When your eligibility is about to expire, we will notify you 1 year in advance, as well as in the year it expires, on your notice of assessment" ([dtc-decision](https://www.canada.ca/en/revenue-agency/services/tax/individuals/segments/tax-credits-deductions-persons-disabilities/disability-tax-credit/cra-decision-dtc.html), snapshots/dtc-decision.txt)
- "You may re-apply at any time in the year to avoid any interruption in your DTC eligibility" ([dtc-decision](https://www.canada.ca/en/revenue-agency/services/tax/individuals/segments/tax-credits-deductions-persons-disabilities/disability-tax-credit/cra-decision-dtc.html), snapshots/dtc-decision.txt)
- "You must inform the CRA in writing if your medical condition improves to the point that you no longer meet the criteria for the DTC." ([dtc-decision](https://www.canada.ca/en/revenue-agency/services/tax/individuals/segments/tax-credits-deductions-persons-disabilities/disability-tax-credit/cra-decision-dtc.html), snapshots/dtc-decision.txt)
- "you must have been approved for the disability tax credit (DTC)" ([cdb-elig](https://www.canada.ca/en/services/benefits/disability/canada-disability-benefit/eligibility.html), snapshots/cdb-elig.txt)
- "you stopped meeting any of the eligibility requirements criteria" ([cdb-payments](https://www.canada.ca/en/services/benefits/disability/canada-disability-benefit/payments.html), snapshots/cdb-payments.txt)

**Our record**

- public/data.js:4200-4251 says nothing about expiry, re-applying or CRA notices. No contradiction.

## cdb-adult

**Date type:** (a) April 30 tax filing, every year. (The DTC expiry that also affects it is type b.)

- No re-application; Service Canada reviews yearly.
- Period July to June; amount from the previous year's return.
- Paused over 24 months: must reapply. Phone on our record: 1-833-486-3007 (not re-verified here).
- Lead time: NOT PUBLISHED (file by April 30).

**Official quotes**

- "We'll review your information every year to find out if you're still eligible. You do not have to reapply for the benefit." ([cdb-payments](https://www.canada.ca/en/services/benefits/disability/canada-disability-benefit/payments.html), snapshots/cdb-payments.txt)
- "having filed your income tax return by April 30th every year" ([cdb-payments](https://www.canada.ca/en/services/benefits/disability/canada-disability-benefit/payments.html), snapshots/cdb-payments.txt)
- "if your benefits have been paused for more than 24 months, you will need to reapply for the Canada Disability Benefit." ([cdb-payments](https://www.canada.ca/en/services/benefits/disability/canada-disability-benefit/payments.html), snapshots/cdb-payments.txt)
- "Your benefit entitlement is reevaluated every year based on your adjusted family net income from the previous year." ([cdb-amount](https://www.canada.ca/en/services/benefits/disability/canada-disability-benefit/amount.html), snapshots/cdb-amount.txt)

**Our record**

- Already stated: yearly reassessment public/data.js:4261; "File by April 30 every year" :4291. Not stated: 24-month pause rule. No contradiction.

## child-disability-benefit

**Date type:** (d) the page says "on time", with no date; DTC expiry is type b

- No separate application or renewal. Taxes every year (both spouses). Child must stay DTC-approved.
- Lead time: NOT PUBLISHED.

**Official quotes**

- "You must remain eligible for the CCB and your child must continue to be approved for the DTC." ([child-db](https://www.canada.ca/en/revenue-agency/services/child-family-benefits/child-disability-benefit.html), snapshots/child-db.txt)
- "To avoid delays or interruption in your benefit payments, you need to do your taxes on time every year, even if you had no income at all or your income is tax exempt." ([child-db](https://www.canada.ca/en/revenue-agency/services/child-family-benefits/child-disability-benefit.html), snapshots/child-db.txt)

**Our record**

- public/data.js:4306-4341 does not state either duty. No contradiction.

## rdsp

**Date type:** (a) December 31 (contribution year; age cut-offs are December 31 of the year the beneficiary turns 18/49/59/60)

- Grant/bond: to December 31 of the year of turning 49. Open a plan: to December 31 of the year of turning 59.
- Carry-forward: 10 years; grant at most $10,500 a year, bond $11,000.
- Income used is from the tax return 2 years earlier; beneficiary 19+ must have filed for the 2 previous years and keep filing.
- ESDC mails a Statement of Entitlement every February up to and including the year of turning 49.
- Bank processing cut-off before December 31: NOT PUBLISHED. An explicit sentence "contribute by December 31 to get this year's grant" was not found; the pages give calendar-year entitlements. Ask the issuer.
- Losing DTC: may keep or close; no contributions, grants or bonds. Loss alone needs no repayment. Withdrawal or closure before 60 does (10-year look-back). Regaining DTC restores the plan.

**Official quotes**

- "Only contributions made until December 31 of the year you turn 49 are eligible to receive a matching grant" ([rdsp-howmuch](https://www.canada.ca/en/employment-social-development/programs/disability/savings/how-much.html), snapshots/rdsp-howmuch.txt)
- "to get the maximum amount of grant, you need to contribute $1,500 in the year" ([rdsp-howmuch](https://www.canada.ca/en/employment-social-development/programs/disability/savings/how-much.html), snapshots/rdsp-howmuch.txt)
- "You can catch up on grants and bonds from the last 10 years if you were DTC-approved for those years." ([rdsp-howmuch](https://www.canada.ca/en/employment-social-development/programs/disability/savings/how-much.html), snapshots/rdsp-howmuch.txt)
- "the maximum amount of grants you can receive in a single year is $10,500, including carry-forward amounts from past years." ([rdsp-howmuch](https://www.canada.ca/en/employment-social-development/programs/disability/savings/how-much.html), snapshots/rdsp-howmuch.txt)
- "We use the family income reported on your tax returns from 2 years before." ([rdsp-howmuch](https://www.canada.ca/en/employment-social-development/programs/disability/savings/how-much.html), snapshots/rdsp-howmuch.txt)
- "Every February up to and until you turn 49, you will receive a Statement of Entitlement in the mail." ([rdsp-contribute](https://www.canada.ca/en/employment-social-development/programs/disability/savings/contribute.html), snapshots/rdsp-contribute.txt)
- "apply before December 31 of the year they turn 59" ([rdsp-apply](https://www.canada.ca/en/employment-social-development/programs/disability/savings/apply.html), snapshots/rdsp-apply.txt)
- "the beneficiary must file income tax and benefit returns for the past two years and all future taxation years when they have an RDSP." ([rdsp-grant-bond](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/registered-disability-savings-plan-rdsp/canada-disability-savings-grant-canada-disability-savings-bond.html), snapshots/rdsp-grant-bond.txt)
- "contributions are not allowed" ([rdsp-dtc](https://www.canada.ca/en/employment-social-development/programs/disability/savings/dtc-approval.html), snapshots/rdsp-dtc.txt)
- "grants or bonds cannot be paid" ([rdsp-dtc](https://www.canada.ca/en/employment-social-development/programs/disability/savings/dtc-approval.html), snapshots/rdsp-dtc.txt)
- "You do not have to repay the grants and bonds that are in the plan solely due to the loss of DTC approval." ([rdsp-dtc](https://www.canada.ca/en/employment-social-development/programs/disability/savings/dtc-approval.html), snapshots/rdsp-dtc.txt)
- "Prior to the year the beneficiary turns 60, withdrawals will result in the repayment of grants and bonds that were paid into the RDSP in the 10 years before the beneficiary lost DTC approval." ([rdsp-dtc](https://www.canada.ca/en/employment-social-development/programs/disability/savings/dtc-approval.html), snapshots/rdsp-dtc.txt)

**Our record**

- Stated: grant/bond age 49 windows public/data.js:4363-4365.
- public/data.js:4382 "Be a Canadian resident under age 60" agrees with "until the end of the year in which they turn 59" (rdsp-contrib-cra).
- Not stated: carry-forward, tax filing, effect of losing DTC. No contradiction found in the lines checked.

## aish

**Date type:** (d) no published date

- Scheduled medical review: NOT PUBLISHED. Annual declaration or fixed annual date: NOT PUBLISHED.
- Income is updated at least yearly; the date follows the person's assigned reporting period (monthly or annual).
- Changes: as soon as possible (alberta.ca) / as soon as reasonably possible (manual); income and assets "immediately" (manual).
- The manual keeps superseded versions on the same page. A "no less than every three years" review sentence is in a 2014 version marked Not Latest: do not use.
- Who is told in advance, lead time, form fee: NOT PUBLISHED. Phone: 1-877-759-6810 is on our record (application status line; not re-verified here).

**Official quotes**

- "You are responsible for reporting any changes in your situation to an AISH or ADAP worker as soon as possible" ([ab-report](https://www.alberta.ca/report-a-change-to-aish-or-adap), snapshots/ab-report.txt)
- "leave Alberta for more than 30 days" ([ab-report](https://www.alberta.ca/report-a-change-to-aish-or-adap), snapshots/ab-report.txt)
- "Regardless of the established reporting period assigned, clients must immediately report to their worker any changes in their or their cohabiting partner’s income or assets." ([abm-income-report](https://manuals.alberta.ca/dia-policy-manual/aish-adap-program-policy/income/income-reporting/), snapshots/abm-income-report.txt)
- "All income must be updated at least annually regardless of the reporting period assigned." ([abm-income-report](https://manuals.alberta.ca/dia-policy-manual/aish-adap-program-policy/income/income-reporting/), snapshots/abm-income-report.txt)
- "Provide a copy of their Notice of Assessment for an income tax return filed under the Income Tax Act (Canada);" ([abm-maintain](https://manuals.alberta.ca/dia-policy-manual/aish-adap-program-policy/eligibility/maintaining-eligibility/), snapshots/abm-maintain.txt)
- "AISH or ADAP may request a review of circumstances at any time." ([abm-maintain](https://manuals.alberta.ca/dia-policy-manual/aish-adap-program-policy/eligibility/maintaining-eligibility/), snapshots/abm-maintain.txt)
- "AISH and ADAP will ensure that client file reviews are completed on a regular basis." ([abm-maintain](https://manuals.alberta.ca/dia-policy-manual/aish-adap-program-policy/eligibility/maintaining-eligibility/), snapshots/abm-maintain.txt)

**Our record**

- public/data.js:4961, :4972 state CDB/DTC outcome reporting and the 24-month re-opening. General reporting duties, income updates and reviews are not stated. No contradiction.

## adap

**Date type:** (d) no published date

- Scheduled medical review: NOT PUBLISHED. Annual declaration or fixed annual date: NOT PUBLISHED.
- Income is updated at least yearly; the date follows the person's assigned reporting period (monthly or annual).
- Changes: as soon as possible (alberta.ca) / as soon as reasonably possible (manual); income and assets "immediately" (manual).
- The manual keeps superseded versions on the same page. A "no less than every three years" review sentence is in a 2014 version marked Not Latest: do not use.
- Who is told in advance, lead time, form fee: NOT PUBLISHED. Phone: 1-877-759-6810 is on our record (application status line; not re-verified here).

**Official quotes**

- "You are responsible for reporting any changes in your situation to an AISH or ADAP worker as soon as possible" ([ab-report](https://www.alberta.ca/report-a-change-to-aish-or-adap), snapshots/ab-report.txt)
- "leave Alberta for more than 30 days" ([ab-report](https://www.alberta.ca/report-a-change-to-aish-or-adap), snapshots/ab-report.txt)
- "Regardless of the established reporting period assigned, clients must immediately report to their worker any changes in their or their cohabiting partner’s income or assets." ([abm-income-report](https://manuals.alberta.ca/dia-policy-manual/aish-adap-program-policy/income/income-reporting/), snapshots/abm-income-report.txt)
- "All income must be updated at least annually regardless of the reporting period assigned." ([abm-income-report](https://manuals.alberta.ca/dia-policy-manual/aish-adap-program-policy/income/income-reporting/), snapshots/abm-income-report.txt)
- "Provide a copy of their Notice of Assessment for an income tax return filed under the Income Tax Act (Canada);" ([abm-maintain](https://manuals.alberta.ca/dia-policy-manual/aish-adap-program-policy/eligibility/maintaining-eligibility/), snapshots/abm-maintain.txt)
- "AISH or ADAP may request a review of circumstances at any time." ([abm-maintain](https://manuals.alberta.ca/dia-policy-manual/aish-adap-program-policy/eligibility/maintaining-eligibility/), snapshots/abm-maintain.txt)
- "AISH and ADAP will ensure that client file reviews are completed on a regular basis." ([abm-maintain](https://manuals.alberta.ca/dia-policy-manual/aish-adap-program-policy/eligibility/maintaining-eligibility/), snapshots/abm-maintain.txt)

**Our record**

- public/data.js:5029, :5040 state CDB/DTC outcome reporting and the 24-month re-opening. General reporting duties, income updates and reviews are not stated. No contradiction.

## odsp

**Date type:** (b) medical review date assigned to the person, if any; monthly earnings report is (a) by the 7th, for those who must report monthly

- Review date only where improvement is possible; the person is told at approval, and sent a package when due.
- 90 days to return the Medical Review Package; extension on request. Late within 30 days with no extension request is accepted and reinstated (directive).
- Missing it ends income support. How far before the review date the package is sent: NOT PUBLISHED.
- Health professional fills forms; OHIP or ministry is billed. Review unit 1-888-256-6758 / 416-326-5079.
- Other changes must be reported; a general deadline in days: NOT PUBLISHED on the pages checked.

**Official quotes**

- "A medical review date is set when a person's condition may improve over time." ([odsp-elig](https://www.ontario.ca/page/ontario-disability-support-program-eligibility-income-support), snapshots/odsp-elig.txt)
- "When it is time for your medical review, you will be notified and sent a Medical Review Package." ([odsp-elig](https://www.ontario.ca/page/ontario-disability-support-program-eligibility-income-support), snapshots/odsp-elig.txt)
- "You will have 90 days to send in your forms. If you need more time to complete your forms, you can ask the Disability Adjudication Unit for an extension." ([odsp-elig](https://www.ontario.ca/page/ontario-disability-support-program-eligibility-income-support), snapshots/odsp-elig.txt)
- "If the MRP is received late by the DAU but within 30-days past the MRP due date, and an extension of time has not been requested, the DAU will accept the late MRP" ([odsp-medrev-directive](https://www.ontario.ca/document/ontario-disability-support-program-policy-directives-income-support/29-medical-reviews), snapshots/odsp-medrev-directive.txt)
- "Physicians can bill the Ontario Health Insurance Plan (OHIP) directly." ([odsp-medreview](https://www.ontario.ca/page/ontario-disability-support-program-medical-review-package), snapshots/odsp-medreview.txt)
- "If you are required to report your earnings monthly, and we don’t receive your report by the seventh day of the month" ([odsp-earn](https://www.ontario.ca/page/working-and-earning-ontario-disability-support-program), snapshots/odsp-earn.txt)
- "You need to tell us about any change in your or your family’s situation" ([odsp-rights](https://www.ontario.ca/page/rights-and-responsibilities-ontario-disability-support-program-clients-and-beneficiaries), snapshots/odsp-rights.txt)

**Our record**

- public/data.js:4072-4139 states no medical review or reporting duty. No contradiction.

## on-parking-permit

**Date type:** (b) expiry date on the permit

- Permanent 5 years, no re-certification. Subject-to-change 5 years, re-certify. Temporary up to 12 months, re-certify.
- No fee. Delivery up to 3 weeks online/mail, 7 weeks in person (so start at least that early; the program states no lead time).
- Renewal reminder mailed: NOT PUBLISHED. Phone 1-800-387-3445.

**Official quotes**

- "It is valid for 5 years." ([on-parking](https://www.ontario.ca/page/get-accessible-parking-permit), snapshots/on-parking.txt)
- "It can be renewed without needing to be re-certified by a regulated healthcare practitioner." ([on-parking](https://www.ontario.ca/page/get-accessible-parking-permit), snapshots/on-parking.txt)
- "It is valid for up to 12 months." ([on-parking](https://www.ontario.ca/page/get-accessible-parking-permit), snapshots/on-parking.txt)
- "To renew, you must be re-certified by a healthcare practitioner." ([on-parking](https://www.ontario.ca/page/get-accessible-parking-permit), snapshots/on-parking.txt)
- "There is no cost to renew an accessible parking permit." ([on-parking-renew](https://www.ontario.ca/page/renew-replace-or-change-accessible-parking-permit), snapshots/on-parking-renew.txt)
- "7 weeks" ([on-parking-renew](https://www.ontario.ca/page/renew-replace-or-change-accessible-parking-permit), snapshots/on-parking-renew.txt)

**Our record**

- Stated: validity and re-certification public/data.js:4192; fee :4169, :4191. No contradiction.

## parking-placard

**Date type:** (b) expiry date on the placard and registration certificate

- Temporary 3-12 months and long-term 5 years: new application with healthcare approval. Permanent: every 5 years, self-declaration, no new medical.
- Application must be submitted within 6 months of the professional signing.
- Fee: NOT PUBLISHED. Reminder mailed: NOT PUBLISHED. Lead time: NOT PUBLISHED. Phone 780-427-7013.

**Official quotes**

- "a temporary placard, issued for between 3 and 12 months" ([ab-parking-get](https://www.alberta.ca/get-parking-placard-people-disabilities), snapshots/ab-parking-get.txt)
- "a long-term placard, issued for 5 years" ([ab-parking-get](https://www.alberta.ca/get-parking-placard-people-disabilities), snapshots/ab-parking-get.txt)
- "a permanent placard that can be renewed every 5 years by the client without a new application or additional medical certification" ([ab-parking-get](https://www.alberta.ca/get-parking-placard-people-disabilities), snapshots/ab-parking-get.txt)
- "Complete the self-declaration section." ([ab-parking-renew](https://www.alberta.ca/renew-parking-placard-disabilities), snapshots/ab-parking-renew.txt)
- "The application must be submitted within 6 months of the healthcare professional signing it." ([ab-parking-get](https://www.alberta.ca/get-parking-placard-people-disabilities), snapshots/ab-parking-get.txt)
- "If your placard and registration certificate has expired, you can get them both renewed at a registry agent." ([ab-parking-expired](https://www.alberta.ca/lost-stolen-expired-parking-placards-disabilities), snapshots/ab-parking-expired.txt)

**Our record**

- public/data.js:5382 gives long-term 5 years and temporary 3-12 months but **omits the permanent placard** and its no-medical renewal.

## sparc-parking-permit

**Date type:** (b) month and year of expiry on the permit

- Permanent 3 years; temporary 1-12 months, not renewable; **conditional 3 years, not renewable**.
- Earliest renewal 5 weeks before expiry. Renewal form mailed one month before; a separate sentence says two notices a year (timing not given).
- Permanent: no new medical stated for renewal. Over 24 months expired: reapply. Temporary/conditional: new physician form.
- Fee $31. Phone 604-718-7744 / 1-888-718-7794.

**Official quotes**

- "Permanent Permits are valid for three (3) years at which time you can renew your permit for an additional three years." ([bc-sparc-faq](https://www.sparc.bc.ca/parking-permits/frequently-asked-questions/), snapshots/bc-sparc-faq.txt)
- "The earliest you can renew your permanent parking permit is 5 weeks prior to your permit expiring. We will mail you a renewal form one month before your permit expires." ([bc-sparc-faq](https://www.sparc.bc.ca/parking-permits/frequently-asked-questions/), snapshots/bc-sparc-faq.txt)
- "Annually we will send you two (2) notices to remind you that your permit is up for renewal." ([bc-sparc-faq](https://www.sparc.bc.ca/parking-permits/frequently-asked-questions/), snapshots/bc-sparc-faq.txt)
- "Conditional Parking Permit: Valid for a period of 3 years, and not renewable." ([bc-sparc-faq](https://www.sparc.bc.ca/parking-permits/frequently-asked-questions/), snapshots/bc-sparc-faq.txt)
- "If you are a permanent permit holder and more than 24 months has passed you will need to reapply." ([bc-sparc-faq](https://www.sparc.bc.ca/parking-permits/frequently-asked-questions/), snapshots/bc-sparc-faq.txt)
- "PARKING PERMIT PROCESSING FEE $31.00" ([bc-sparc-form](https://www.sparc.bc.ca/wp-content/uploads/2025/01/2025-SPARC-Permit-Application_Fillable.pdf), snapshots/bc-sparc-form.txt)
- "Follow the instructions for renewal and pay the $31 processing fee." ([bc-sparc-renew](https://www.sparc.bc.ca/parking-permits/renew-replace/), snapshots/bc-sparc-renew.txt)

**Our record**

- **Contradiction:** public/data.js:6802-6803 says "Two types exist"; SPARC's FAQ, renewal page and form also have a conditional (non-renewable) permit. SPARC's main page lists only two.
- **Stale:** :6793 and :6797 say confirm the fee; SPARC publishes $31.
- Stated: 3 years / temporary rules :6793, :6802; "Expired permits can't be renewed online" :6806 agrees.

## sk-accessible-parking

**Date type:** (b) expiry date on the permit (length of a permanent permit: NOT PUBLISHED)

- Short term 1-12 months and long term: reapply with professional. Permanent: self-declare.
- Reminders sent to permanent holders; how far ahead: NOT PUBLISHED.
- Fee $10 each issue. Completed professional form must reach SaskAbilities within 3 months. Phone 306-385-7213.

**Official quotes**

- "Individuals who have a short term or long term permit are required to reapply by having the application form completed by their healthcare professional." ([sk-parking](https://www.saskabilities.ca/services/independent-living/accessible-parking/), snapshots/sk-parking.txt)
- "Reminder notifications are sent to all existing permanent parking permit holders when it is time to renew their permit." ([sk-parking](https://www.saskabilities.ca/services/independent-living/accessible-parking/), snapshots/sk-parking.txt)
- "There is a $10 fee every time a permit is issued" ([sk-parking](https://www.saskabilities.ca/services/independent-living/accessible-parking/), snapshots/sk-parking.txt)
- "must be submitted to SaskAbilities within 3 months, or a new application will be required." ([sk-parking-form](https://www.saskabilities.ca/isl/uploads/2024/11/Ind.-Accessible-Parking-Application-update-2024.pdf), snapshots/sk-parking-form.txt)

**Our record**

- Stated: fee public/data.js:13376, :13410; permanent self-renewal :13415; phone :13418. Not stated: reminders, 3-month rule. No contradiction.

## saskatoon-accessible-parking-permit-subsidy

**Date type:** (a) end of October every year

- Permit expires end of October; new ones sold from the start of October (lead time: one month).
- Half-price: $50+GST a year. Needs a valid SaskAbilities placard and low income. Whether the subsidy approval itself must be redone yearly: not established here.
- Reminder mailed: NOT PUBLISHED. Medical form: none stated for the City permit. Email parking.permits@saskatoon.ca.

**Official quotes**

- "The permits expire every year at the end of October. Permits for the new permit year are available for purchase at the beginning of October." ([saskatoon-permit](https://www.saskatoon.ca/moving-around/parking/parking-programs-permits/parking-people-disability/accessible-parking-permit), snapshots/saskatoon-permit.txt)
- "Annual cost of $50+gst" ([saskatoon-permit](https://www.saskatoon.ca/moving-around/parking/parking-programs-permits/parking-people-disability/accessible-parking-permit), snapshots/saskatoon-permit.txt)

**Our record**

- Stated: public/data.js:14142 (end of October), :14105. Not stated: sales open early October. No contradiction.
- Note: the old record URL now redirects to .../parking-programs-permits/accessible-parking/accessible-parking-permit.

## mb-accessible-parking

**Date type:** (b) end of the month printed on the permit

- Permanent 3 years; temporary as prescribed (form: 3-36 months).
- Permanent holders contacted by mail or email 4-6 weeks before expiry. No provider visit. Temporary: provider submits new application.
- $15; replacement $6. Phone 204-975-3257 / 1-844-975-3257.

**Official quotes**

- "Permanent permits are valid for three years. After that, they need to be renewed. To renew, you don’t need to see a healthcare provider." ([mb-parking](https://www.manitobapossible.ca/parking-permits), snapshots/mb-parking.txt)
- "Permanent parking permit holders will be contacted by mail or email four to six weeks before their permit expires to begin the renewal process." ([mb-parking](https://www.manitobapossible.ca/parking-permits), snapshots/mb-parking.txt)
- "Parking permits expire at the end of the month indicated on the permit." ([mb-parking](https://www.manitobapossible.ca/parking-permits), snapshots/mb-parking.txt)
- "A parking permit costs $15." ([mb-parking](https://www.manitobapossible.ca/parking-permits), snapshots/mb-parking.txt)
- "Temporary Vehicle Permit (3 – 36 months)." ([mb-parking-form](https://www.manitobapossible.ca/s/June-2026-EN-Application-Medical-Fillable97.pdf), snapshots/mb-parking-form.txt)

**Our record**

- Stated: public/data.js:14829, :14849, :14864-14865. Not stated: 4-6 week contact, end-of-month expiry. No contradiction.

## nb-accessible-parking

**Date type:** (b) placard expiry (the form records an Expiry Date); maximum period published

- Up to 5 years. Expired placard must be returned and a new one obtained.
- Free. Application signed by a physician, occupational therapist, nurse practitioner or physiotherapist. Whether renewal needs a new signature: NOT PUBLISHED.
- Lead time and mailed reminder: NOT PUBLISHED. Phone 506-453-2410.

**Official quotes**

- "Disabled placards may be issued for a period up to a" ([nb-parking-form](https://www.pxw1.snb.ca/snb7001/b/1000/CSS-FOL-78-9300B.pdf), snapshots/nb-parking-form.txt)
- "maximum of ﬁve years." ([nb-parking-form](https://www.pxw1.snb.ca/snb7001/b/1000/CSS-FOL-78-9300B.pdf), snapshots/nb-parking-form.txt)
- "they have expired and a new placard is required" ([nb-parking](https://www.gnb.ca/en/topic/driving-transportation/driving-safety/disabled-parking.html), snapshots/nb-parking.txt)
- "may be obtained upon application at Service New Brunswick Centres without charge." ([nb-parking](https://www.gnb.ca/en/topic/driving-transportation/driving-safety/disabled-parking.html), snapshots/nb-parking.txt)

**Our record**

- public/data.js:15700 says return expired placards; :15702 phone. Validity (max 5 years) not stated. No contradiction.

## ns-accessible-parking

**Date type:** (d) permit validity not published

- Temporary certification: maximum six months each. Permanent: the form has a self-certification renewal section (no new doctor signature in that section). The form is revision 09/10.
- Permit validity, lead time, reminder, permit fee, permit phone: NOT PUBLISHED.

**Official quotes**

- "(Maximum six months per certification)" ([ns-parking-form](https://novascotia.ca/sns/pdf/ans-rmv-accessible-parking-permits-and-plates.pdf), snapshots/ns-parking-form.txt)
- "This is to certify that my condition has not changed as it relates to qualifying for disabled parking privileges." ([ns-parking-form](https://novascotia.ca/sns/pdf/ans-rmv-accessible-parking-permits-and-plates.pdf), snapshots/ns-parking-form.txt)
- "Regular registration fees apply to plates." ([ns-parking](https://novascotia.ca/sns/rmv/registration/mobility.asp), snapshots/ns-parking.txt)

**Our record**

- **Unsupported:** public/data.js:17528-17529 says the permit has no fee. Neither the page nor the form fetched today says so. Re-verify; this is not proof it is wrong.

## pe-accessible-parking

**Date type:** (d) no expiry date published; 2027 renewals opened on a dated notice (that year only)

- 2027 renewals available from November 10, 2026; online only if a permit was bought the previous year.
- Temporary or first permit: signed medical application. Validity, fee, reminder, phone on this page: NOT PUBLISHED.

**Official quotes**

- "Permit renewals for 2027 are available on or after November 10, 2026." ([pe-parking](https://resourceabilities.ca/parking-permits/), snapshots/pe-parking.txt)
- "You must have purchased a parking permit for the previous year in order to complete an online purchase." ([pe-parking](https://resourceabilities.ca/parking-permits/), snapshots/pe-parking.txt)

**Our record**

- Stated: public/data.js:19612, :19639, :19645-19646. :19639 "each year" is not said outright by the page. No contradiction.

## nl-accessible-parking

**Date type:** (b) expiry date on the permit

- Permanent 5 years; temporary 6 months; page also says 6 months to 5 years as the Registrar decides.
- Permanent: renew online or on paper, no new doctor visit. Temporary: new application.
- Free. Renewal is the holder's responsibility (guideline sheet). Mailed reminder and lead time: NOT PUBLISHED. Phone 1-877-636-6867.

**Official quotes**

- "You may request either a temporary (valid for six months) or permanent (valid for five years) Accessible Parking Permit." ([nl-parking](https://www.gov.nl.ca/motorregistration/accessible-parking-permit/application/), snapshots/nl-parking.txt)
- "Permanent Accessible Parking Permit: (There is no need to re-visit your doctor/nurse practitioner)." ([nl-parking](https://www.gov.nl.ca/motorregistration/accessible-parking-permit/application/), snapshots/nl-parking.txt)
- "Temporary Accessible Parking Permits are not eligible for renewal. A new application must be completed." ([nl-parking](https://www.gov.nl.ca/motorregistration/accessible-parking-permit/application/), snapshots/nl-parking.txt)
- "There is no fee for the permit." ([nl-parking](https://www.gov.nl.ca/motorregistration/accessible-parking-permit/application/), snapshots/nl-parking.txt)

**Our record**

- Stated: public/data.js:21036-21039, :21042. No contradiction.

## qc-vignette-stationnement

**Date type:** (c) five years; the PDF does not say from which day, or that a date is printed

- Valid 5 years. A professional evaluation is required "in some cases"; you pay it. SAAQ may ask for one at any time.
- Renewal steps, lead time, mailed notice, fee amount: NOT PUBLISHED in the PDF. SAAQ web page: BLOCKED. Phone 1 800 361-7620.

**Official quotes**

- "Cinq ans." ([qc-parking-pdf](https://saaq.gouv.qc.ca/blob/saaq/documents/publications/vignette-stationnement-handicapees.pdf), snapshots/qc-parking-pdf.txt)
- "Fournir, dans certains cas, une évaluation" ([qc-parking-pdf](https://saaq.gouv.qc.ca/blob/saaq/documents/publications/vignette-stationnement-handicapees.pdf), snapshots/qc-parking-pdf.txt)
- "Pour connaître le coût de la vignette et du" ([qc-parking-pdf](https://saaq.gouv.qc.ca/blob/saaq/documents/publications/vignette-stationnement-handicapees.pdf), snapshots/qc-parking-pdf.txt)
- "Vous devrez payer les frais de" ([qc-parking-pdf](https://saaq.gouv.qc.ca/blob/saaq/documents/publications/vignette-stationnement-handicapees.pdf), snapshots/qc-parking-pdf.txt)

**Our record**

- Stated: public/data.js:23088, :23126, :23128, :23132-23133. No contradiction.

## Summary

| record id | type | period | lead time | safe for a reminder? | URL |
|---|---|---|---|---|---|
| dtc | b | per notice | CRA notice 1 yr ahead; apply any time that year | **yes**: user enters expiry year | https://www.canada.ca/en/revenue-agency/services/tax/individuals/segments/tax-credits-deductions-persons-disabilities/disability-tax-credit/cra-decision-dtc.html |
| cdb-adult | a | yearly | not published | **yes**: April 30 tax filing | https://www.canada.ca/en/services/benefits/disability/canada-disability-benefit/payments.html |
| child-disability-benefit | d | yearly filing, no date | not published | no date of its own; remind via child's DTC | https://www.canada.ca/en/revenue-agency/services/child-family-benefits/child-disability-benefit.html |
| rdsp | a | calendar year; age 49/59 | not published | **yes**: Dec 31; warn that bank cut-off is unpublished; only while DTC-approved | https://www.canada.ca/en/employment-social-development/programs/disability/savings/how-much.html |
| aish | d | income at least yearly | not published | no: no date | https://manuals.alberta.ca/dia-policy-manual/aish-adap-program-policy/income/income-reporting/ |
| adap | d | income at least yearly | not published | no: no date | https://manuals.alberta.ca/dia-policy-manual/aish-adap-program-policy/income/income-reporting/ |
| odsp | b (a for earnings, 7th) | review date; 90 days to return | not published | **yes** only with the date from their letter/package | https://www.ontario.ca/page/ontario-disability-support-program-eligibility-income-support |
| on-parking-permit | b | 5 yr / ≤12 mo | not published (3-7 wk processing) | **yes**: printed expiry | https://www.ontario.ca/page/get-accessible-parking-permit |
| parking-placard | b | 3-12 mo / 5 yr | not published | **yes**: printed expiry | https://www.alberta.ca/get-parking-placard-people-disabilities |
| sparc-parking-permit | b | 3 yr / 1-12 mo | 5 weeks; form mailed 1 month before | **yes**: printed expiry | https://www.sparc.bc.ca/parking-permits/frequently-asked-questions/ |
| sk-accessible-parking | b | not published for permanent; temp 1-12 mo | reminder sent, timing not published | **yes**: printed expiry | https://www.saskabilities.ca/services/independent-living/accessible-parking/ |
| saskatoon-accessible-parking-permit-subsidy | a | yearly | sales from early October | **yes**: Oct 31 permit expiry | https://www.saskatoon.ca/moving-around/parking/parking-programs-permits/parking-people-disability/accessible-parking-permit |
| mb-accessible-parking | b | 3 yr / prescribed | 4-6 weeks | **yes**: printed month | https://www.manitobapossible.ca/parking-permits |
| nb-accessible-parking | b | ≤5 yr | not published | **yes**: only if user reads expiry off placard | https://www.pxw1.snb.ca/snb7001/b/1000/CSS-FOL-78-9300B.pdf |
| ns-accessible-parking | d | not published (temp cert ≤6 mo) | not published | no | https://novascotia.ca/sns/pdf/ans-rmv-accessible-parking-permits-and-plates.pdf |
| pe-accessible-parking | d | not published | 2027 opened Nov 10, 2026 | no: do not project into later years | https://resourceabilities.ca/parking-permits/ |
| nl-accessible-parking | b | 5 yr / 6 mo | not published | **yes**: printed expiry | https://www.gov.nl.ca/motorregistration/accessible-parking-permit/application/ |
| qc-vignette-stationnement | c | 5 yr | not published | only with a user-entered expiry; do not compute it | https://saaq.gouv.qc.ca/blob/saaq/documents/publications/vignette-stationnement-handicapees.pdf |
