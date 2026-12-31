# Owner digest

The one place to see what Claude and Codex did while you were away. Newest entry first.
Each entry: **Shipped** (commit + live version) · **Verified how** · **Decisions we made for you**
(all reversible) · **Needs you** (only things an agent may not decide).

> Dates corrected 2026-10-16: earlier headings counted work sessions as days and ran ahead of the calendar. They now follow the real commit dates.

## 2026-12-31 — Ready for launch: accessibility panel, first steps, question box (`?v=286`)

- The catalog explorer now has the same Safari-style window as the other demos.
- "Where are you starting from?" is now "What should I do first?". Pick a situation and see three real first steps, each one a link, before answering anything.
- "What you could find" has a province filter, real counts for each kind of program and a colour for each topic.
- The accessibility panel is rebuilt with big tiles: contrast (dark or light), highlight links, bigger text, text spacing, line height, less motion, hide decoration, easy-read font, big cursor, reading guide, align left and colour. Settings also apply on the guide pages.
- **Mistake fixed:** the question box said it covered only Alberta, B.C. and federal programs. It now knows all ten provinces.
- The question box used to send the whole catalog with every question, so the free daily limit would run out after about 11 questions. It now sends only what matches, about a twentieth as much.
- **Mistake fixed:** 25 income support programs (ODSP, SAID and others) were listed under Family. They are now under Money and income. Parking permits, bus passes and accessible transit are under Getting around.
- **Mistake fixed:** Yukon, the Northwest Territories and Nunavut were one choice, so the federal student grant was suggested where it is not offered. Each is now its own choice.
- Picking a province on the Browse page now shows its city programs too, not only the provincial ones. The numbers on the home cards match what opens.
- People in the territories no longer see grants and helpers that serve only one province.
- Results now say "Nothing has been sent. You apply to each program yourself."
- Shared guide links show a picture and an icon. The privacy page now mentions IP rate limits and server logs. Old "July 2026" review statements are gone.
- Codex reviewed this update and found eight problems, all fixed. It ran out of usage at the end, so the last fixes were checked by Claude and the tests only.
- A private traffic dashboard was made for the owner. It is not part of the site and adds no tracking.

## 2026-12-31 — Search window back, clear phone pages, buttons at the bottom (`?v=285`)

- The search window you liked is back, with a big count of open tabs beside it. It leads into "Start with one", whose blocks are deep violet, teal and blue in dark mode and soft versions in light mode.
- On phones the round chat and accessibility buttons show on the home page only. The menu has both on every page.
- Back, Next, Exit and Continue sit in one bar along the bottom edge, in the same place on every question.
- Answer cards are bigger, use the whole width and have more space between them.
- "Your answers" on the results page is now a closed, plain list below the programs. A "Change my answers" button beside Print opens it.
- Every kind of program has its own colour and icon, and federal, provincial and city programs each have a colour. The words are still there.
- "Maximum. You may get less." shows only where the amount really is a maximum. 20 programs with a flat amount no longer say it. "How to apply" stays on one line.
- "Other programs to check" is a set of cards, one per situation. Programs that share a situation sit together.
- The menu is see-through with a frosted look, and its rows are bigger with more space.
- The moving ribbon on the home page looks the same but costs about a tenth of the graphics work, and it stops when it is off screen.
- Many programs had the wrong type label (income support was called a grant, home care a discount). Corrected.
- Cancel now really cancels an answer change. Clicking an answer low on the page no longer jumps the page.
- The federal student grants no longer show for people in Quebec, which has its own aid. The Workers Benefit supplement is now the 2026 amount, $860, with its year.
- Four Claude agents checked the pages. Codex reviewed v281 to v284 and most of this update; its findings are fixed. Two were kept as they are: "Up to $2,800" (an earlier review chose it) and the ribbon has no pause button of its own (Less motion in the accessibility menu stops it).

## 2026-12-31 — "Start with one" on the home page (`?v=284`)

- The two dark boxes about searching are gone. In their place is the version you picked: a big purple block for the Disability Tax Credit and four colour blocks for the programs that need it. Each block opens its guide. The amounts come from the site's own data.
- **Mistake fixed:** the Canada Student Grant for Students with Disabilities told everyone to use Alberta Student Aid. It now gives Canada-wide steps and says it is not for students from Quebec, Nunavut or the Northwest Territories.
- Codex was out of usage, so its review is still owed.

## 2026-12-31 — Shorter disclaimer (`?v=283`)

- The disclaimer at the bottom uses the full page width: two or three centered lines on a computer. The words did not change.

## 2026-12-31 — Whole-site check: 15 of 16 findings fixed (`?v=282`)

- "Start over" on the results page asks before it clears anything. Going back after that no longer shows empty results.
- The site now opens in browsers that refuse storage, and says so when nothing can be saved.
- The browser's Back button goes to the previous question.
- "I'm not sure" can be chosen for citizenship and income. It never hides a program and never counts as a match.
- Search finds "Montreal" and "Montréal" alike, knows short names such as CIPH and REEI, and suggests a close spelling.
- If programs cannot download, the page says so and offers "Try again".
- 31 missing French texts added. English program text on French pages is marked as English for screen readers.
- Browse search answers about four times faster on a slow phone. One unused font no longer loads on the home page.
- Better button contrast, larger phone filters, clearer heading order, and decoration that stops moving.
- **Not done:** loading the change history later (small gain, more risk). A real screen reader was not tested.
- **Owed:** a Codex review of this release.

## 2026-12-31 — Wider, bigger pages, roomier menu, new home timeline (`?v=281`)

- Home page: "With AbilityFinder" is now a small timeline. It shows which programs start today and which one waits for the tax credit.
- All pages use more of the screen and share one left edge. Text is larger on big screens. Phones keep their size.
- Browse: three cards in a row on large screens, and a normal-sized "View guide" button.
- Letter and tribunal papers: the preview sits beside the form on wide screens.
- Help pages have an "On this page" list on wide screens.
- Menu: larger rows and icons. "About this site" is split into two small groups.
- **Verified how:** 521 unit, 536 browser and 11 worker tests; Safari engine tests for the menu, widths, letter and tribunal pages.
- **Owed:** Codex wrote most of this and ran out of usage; Claude finished and checked it. A second review is still owed.

## 2026-12-31 — Design round: plan card, menu, guide box, checklists (`?v=280`)

- Home page: "Your plan, in order" shows all three steps from the start. The animation only moves the highlight.
- Demo browser windows look like Safari on a Mac.
- Menu: a section opens its links beside it, with an icon and one line each. On phones they slide over the list, with a Back button.
- Program cards: no box around the amount. A small label says "How much" or "What you get".
- Guide side box: one main button, then progress, papers ready and last checked, then small links.
- "What you'll need": every paper can be ticked, in the app and on the guide pages. Ticks stay on the device, are part of the backup, and are cleared with everything else. If we reword a paper, its tick goes away.
- Forms: every box you type in shows an example that goes away when you type. Examples never reach a letter, a copy, a print or a saved draft.
- Built by Codex in three parts; Claude set the design, merged and checked it.

## 2026-12-31 — January 2027 re-checks (`?v=279`)

- CPP disability: up to $1,810.76 a month in 2027, and the new work limit. CPP children's benefit: $316.12.
- Quebec social assistance: 2027 amounts. The page prints no year, but the Finance ministry's 3.15% increase gives the same numbers.
- Yorkton: accessible transit joins an on-demand service on January 4, with no eligibility application. New fares are not posted.
- Beaumont: two intakes a year (January 1 and July 1), and income limits are now published.
- RDSP family member rule: ends today unless Bill C-43 passes. The pages now say to ask the bank.
- Not posted yet: Nova Scotia 2027 rates, CRA filing dates, NETFILE. List: research/2027-01-rechecks/FINDINGS.md.
- Codex reviewed this and re-checked v278: 29 findings. The confirmed ones are fixed; the rest were checked and left alone.
- Beaumont no longer turns away people in the Leduc area. Guelph and Thunder Bay transit now say you must be approved.
- Tribunal papers: editing a paper clears the "copy sent" tick. Old file numbers now return only to private notes.
- Coverage page: two buttons that did nothing now work. Home page: screen readers can read the example plan.

## 2026-12-30 — Simpler menu and home page, plus the review fixes (`?v=278`)

- Home page: "With AbilityFinder" is now one ordered plan that writes itself. Only "How it works" still shows the browser demo.
- Menu: two links and three sections (Find programs, Get help, About this site). One section opens at a time.
- Footer: four links instead of eleven. The rest are in the menu. The "Canada" tag is gone, on program guide pages too.
- Fixed: on short screens, such as a phone held sideways, the header could not be tapped.
- Codex reviewed v271 to v277 and reported 75 findings. The accepted ones are fixed; the rest were checked and left alone.
- Private hearing notes no longer reach letters you send. Each program now keeps its own case details.
- 39 local programs moved from "looks like a match" to "one check away", because our questions cannot settle their own rules.
- The coverage page and the results note now use one rule for "no local program". Stratford and Woodstock (Ontario) joined that list.
- Codex ran out partway, so Claude finished three of the four fix sets. Codex re-check owed.

## 2026-12-30 — 109 local programs in 68 communities (`?v=277`)

- Checked all 110 communities on the "no local program" list. 29 still have none.
- Added recreation fee help, bus passes, accessible transit, property tax relief and a few snow programs. The catalogue now has 573 records.
- Fixed that list: it missed communities where the only local help was accessible transit or property tax relief.
- Corrected Saint John P.R.O. Kids (income limits, ages, nearby towns) and the exo adapted transit area.
- The long-line counter no longer reads the dot in "$4.50" as a sentence end. Its limits were lowered to match (150 to 129, 115 to 114).
- Sources, what was left out and what to re-check in January: research/2026-12-communities/FINDINGS.md. Codex review owed.

## 2026-12-30 — Calmer pages and real home demos (`?v=276`)

- Home page: the right side of the comparison now plays a real session like the left. The tabs under "How it works" and "Everything you need to apply" play their own scenes. The catalog explorer shows where programs come from.
- Program guides: amount, timing and effort come first, with one side card. Extra sections are closed rows.
- Appeals, payments, moving, helping, documents, tax time and the other topic pages: grouped facts, highlighted deadlines, full-width links and tap-to-call buttons.
- My applications, the letters and the help directory use the same style.
- No facts, sources or program rules changed. A comparison with v275 found no lost external links or facts, only old headings and labels.
- Built by four Claude agents side by side. Codex review owed.

## 2026-12-30 — Tribunal papers (`?v=275`)

- New page "Tribunal papers" for the second stage: reasons, more documents, late appeal, moving a hearing, support at the hearing, naming a helper, and private hearing notes.
- Linked from the letter page, the appeals page and the guide appeal sections.
- It only offers what each tribunal allows, and says why for the rest.
- Corrected appeal details for Ontario, Quebec, PEI, Newfoundland and Labrador, Saskatchewan, B.C., Manitoba, Alberta and CPP.
- Facts and quotes: `research/2026-12-tribunal/TRIBUNAL.md`.
- Tax Court: its site would not load, so Disability Tax Credit appeals get only the notice of appeal and hearing notes.
- Codex review owed.

## 2026-12-30 — Applying for someone else (`?v=274`)

- New guide at `/guides/helping`: pick their province and what you need to do, and get the local rule plus the Canada-wide ones. All ten provinces are also listed in full.
- The choice is never saved and does not change your answers.
- Linked from the menu, the assistance guides and several federal and disability guides.
- Facts come from official pages, listed in `research/2026-12-helping/HELPING.md`.
- Where a program publishes no rule, the guide says so and tells people to ask.
- Codex review owed.

## 2026-12-30 — RDSP family rule deadline (`?v=273`)

- The CRA says the rule that lets some family members open an RDSP for an adult ends December 31, 2026. The RDSP guide and the change log now say so.
- Bill C-43 would make the rule permanent from January 1, 2027. It was still in a House of Commons committee on December 30.
- Re-check in January and update the guide when the bill passes or fails.
- Codex review owed.

## 2026-12-29 — Quebec and PEI added to the moving guide (`?v=272`)

- The Quebec and PEI pages that blocked automated visits were read in your Chrome. No page asked for a check.
- Quebec now covers assistance, health insurance, drug insurance and basic income. PEI now covers the health card both ways, AccessAbility Supports, autism funding and the driver's licence.
- Still not published: the last assistance payment date in both provinces.
- Codex review still owed for v271 and v272.

## 2026-12-29 — Moving to another province (`?v=271`)

- New guide at `/guides/moving`: pick the province you are leaving and the one you are moving to, and get one short plan (before you leave, when you get there, what carries on). All ten provinces are also listed in full.
- The choice is never saved and does not change your answers.
- 16 assistance guides link to it, and it is in the menu.
- Facts come from official pages, listed in `research/2026-12-moving/MOVING.md`. The page says so where a rule is not published.
- Could not read: Quebec assistance and health insurance pages, and several PEI pages (blocked to automated visits). The main health card rules for both come from the federal Canada Health Act report.
- Built by a Claude helper because Codex was out of usage. Codex review owed.

## 2026-12-29 — Appeal letter builder (`?v=270`)

- New page: answer a few questions, see the letter as you type, then copy, print or download it. English or French.
- Three kinds, by what the program accepts: a full letter; a reasons page to go with the program's own form; or a short letter asking how to
  appeal, where no clear steps are published. 68 programs.
- Opens from the appeals page, program guides and denied programs in My applications.
- What people type stays in the browser tab and is gone when it closes. It is not in backups, saved answers or the assistant.
- We never ask for a Social Insurance Number or health card number. The letter leaves a line to fill in by hand.
- It suggests no reasons and makes no legal claims.
- Not done: letters for the second step (tribunals), and French wording has not been read by a native speaker.

## 2026-12-29 — Codex review of v264 to v268: 35 findings (`?v=269`)

### Fixed
- Appeals: the federal tribunal must receive an appeal within 90 days. AISH and ADAP need new evidence before you appeal. Added the
  20-business-day limit for refused extra items (AADL), and how Newfoundland and Labrador law counts the 60 days.
- Payments: the second window to ask not to repay AISH or ADAP, B.C.'s right to have a debt reconsidered, B.C. monthly reports, CPP student
  forms, and what Ontario's 5% is based on. Guides now say who to call before showing an application or intake number.
- B.C.: SAET no longer rules out children under six who have started school. The Disability Benefit no longer rules out children because
  one answer was not ticked. SAET now names the right source for its old end date; v268 had credited the wrong B.C. document.
- Halton Hills is now a town choice.
- My applications and backup restore: focus and messages no longer get lost while appeal steps load.
- Page change checks catch amounts swapped between rows in plain tables.

### Not changed, on purpose
- The B.C. Disability Benefit runs to the end of the month a youth turns 19. We still show it up to 18 only, because the next answer is
  "19 to 59" and it would show a children's benefit to every B.C. adult. The guide states the full rule.

## 2026-12-29 — New guide: BC Children and Youth Disability Supplement (`?v=268`)

### Added
- A guide for BC's new monthly payment: up to $6,000 a year per child, starting July 2027. There is no application, but the child needs
  the Disability Tax Credit and the family needs to file a 2026 tax return.
- It shows as "almost" for BC families, because payments have not started. It is not counted in any money total.

### Fixed
- Therapy funding (SAET): BC's October page said it would end March 31, 2027, and its December 23 page says it will continue. We now show
  both, and no longer mark it as ended on that date.
- At Home medical: added that access to equipment and supplies will not change.

### Still open
- BC says its new disability programs are under review. Re-read these pages often until it is done.
- July 2027: check that supplement payments started.

## 2026-12-29 — BC Autism Funding is still open (`?v=267`)

### Fixed
- Both Autism Funding guides said the program ends March 31, 2027. BC extended it in December 2026: it takes new applications until
  further notice. We removed the end date and the March, May and September 2027 cut-offs, which BC no longer publishes.
- The BC Children and Youth Disability Benefit guide now says current programs stay open and that the new programs are under review.

### Verified how
- Read from BC's own pages, updated December 23, 2026. One BC page (autism travel, April 2026) still has the old date.

### Still open
- The new BC Children and Youth Disability Supplement was not on the site yet. Added in v268.

## 2026-12-29 — Help with late or wrong payments (`?v=266`)

### Shipped
- **New page: "If a payment is late or wrong".** How long to wait, who to call, how an overpayment is taken back, how to ask for
  smaller payments, and official scam advice. 26 entries for federal programs and all ten provinces.
- **Program guides:** a short payment block with the waiting time, the phone number and a link.
- **My applications:** an approved program links to its payment help.
- **Appeals page:** new overpayment lines for AISH and ADAP, Ontario, Nova Scotia and Newfoundland and Labrador.

### Verified how
- Every phone number and amount was matched to a saved official page. Links were opened, except Quebec's law site and PEI's site,
  which block automated visits.
- Unit, Chromium and worker tests passed. Checked by eye at phone and desktop widths.

### Decisions we made for you
- Where no waiting time is published, the page says so and gives a number to call where there is one.
- Left out: amounts from old staff manuals (Saskatchewan SAID 2018, New Brunswick's 35-day rule) and rules on blocked pages.
- For CPP, OAS, Manitoba and PEI, the pages do not say if an overpayment can be appealed, so we say to ask the office.

### Still open
- Codex has not reviewed v264, v265 or v266.
- The January 2027 note for Alberta should come out in February.
- PEI's $25 a month comes from a 2022 handbook. Nova Scotia's payment calendar stops at January 2027.
- No native French review and no screen reader test.

## 2026-12-29 — Appeals help (`?v=265`)

### Shipped
- **New page: "If a program says no".** What to do first, what to put in a request, and the steps for federal programs and all
  ten provinces: first step, deadline and what it counts from, how to ask, and what comes next.
- **Program guides:** "If you're denied" is filled in from the same rules, or says that no steps are published.
- **My applications:** a program marked Denied shows its first step and deadline, and says to go by the date on the letter.

### Verified how
- Every deadline was checked against a saved official page. Every phone number, email, form and link comes from one too.
- 440 unit tests and 464 Chromium and worker tests passed. Checked by eye at phone and desktop widths.

### Decisions we made for you
- Where official pages disagree and it is unclear which one governs, we show the earlier deadline (Saskatchewan SAID: 15 days, not 30).
- BC: the law and the tribunal say 20 business days. One ministry page still says 7, so we mention it and say to send it early.
- We never work out someone's deadline. The letter builder from the roadmap is left for later.

### Still open
- Codex hit its limit, so a Claude worker finished the build. Codex has not reviewed v265.
- Quebec's RAMQ review page and PEI's appeal form could not be opened. Some programs publish no steps at all.
- No native French review and no screen reader test.
- v264 did not go live by itself: a slow Safari test held it back. It ships with v265.
- The first v265 run was also held back in Safari. The recording showed the test clicking while the page was still scrolling
  smoothly. Smooth scrolling is now off for automated browsers only; visitors see no change.

## 2026-12-29 — Fixes from the Codex review of v263 (`?v=264`)

### Shipped
- **Ontario small towns:** the town question now has "Other / my town isn't listed", like every other province. This also makes
  the London home repair fix work for people in Middlesex County.
- **PEI:** hearing aid help asks for the hearing test, dental lists all five coverage levels, and autism funding is no longer
  shown to people aged 60 or older.
- **Québec basic income** and **Red Deer transit** say who qualifies more exactly.
- **Backup:** a damaged file can no longer freeze the page. If a restore fails, your data stays as it was.
- **Calendar date button:** the label is in the page language, and the next step is read out loud.
- **Official-page checks** catch swapped amounts and renamed fold-out headings. **Publishing** can recover if run history is empty.

### Verified how
- All 12 findings were fixed, each with a test. 431 unit tests and 459 Chromium and worker tests passed.

### Still open
- No native French review and no screen reader test.

## 2026-12-29 — Fixes from the Codex reviews of v258 to v262 (`?v=263`)

### Shipped
- **People we wrongly turned away:** 18-year-olds and 19-year-old high school students for BC nursing support, Vancouver
  families above our old income cutoff, and Middlesex County residents for London home repairs.
- **People we wrongly showed as a match:** PEI dental care and PEI autism funding now ask about the missing conditions.
- **Clearer steps** for Red Deer fee help, PEI hearing aids and complex needs, and Québec dental care and basic income.
- **Backup:** before replacing anything, it says what will not be kept, and advises keeping the file. It also clears the assistant chat.
- **Calendar:** the message now says to open the downloaded file. The tracker and calendar agree on the check-in day.
- **Search demo:** read aloud skips it, Pause survives a language switch, and the pointer and tabs behave.
- **Publishing:** an old run can no longer replace a newer site, and nothing ships if GitHub cannot compare with the last release.
- **Official-page checks:** brief page differences no longer hide a real change, and text moved to another heading is reported.

### Verified how
- Findings were checked against the code and the saved official pages. 420 unit tests and 455 Chromium and worker tests passed.

### Decisions we made for you
- Two Kelowna findings were left alone. They come from how the whole site treats "low income" and "permanent resident".

### Still open
- Codex ran out of usage partway, so a Claude worker finished the app fixes. Codex reviewed v263 later that day (see v264).
- No native French review of the new wording, and no screen reader test.

## 2026-12-29 — Tax credit changes guide and a real search demo (`?v=262`)

### Shipped
- **New guide: "Proposed changes to the disability tax credit".** Bill C-43 is not law, and every section on it says so. It lists
  the 44 conditions, who could sign the form, and what already changed in 2026.
- **A map of what approval can open up**, linked to our four program guides.
- **Home page comparison rebuilt (owner request).** The left side is now a believable search: typing, results, a policy
  manual, a forum, and tabs piling up to 12. No blur or filler, no real brands. Pause freezes it; without motion it shows the last frame.

### Verified how
- The conditions, practitioners and dates come from the bill text, which differs from the spring proposal. The bill adds Rett
  syndrome, and the new practitioners would start at royal assent.
- 394 unit tests and 448 Chromium and worker tests passed. Every demo scene was checked in screenshots.

### Still open
- Update the guide when the bill moves. The status line is as of December 29, 2026.
- Codex review of v258 to v262. A native French read of the new demo text.

## 2026-12-28 — PEI pages compared (`?v=261`)

### Shipped
- **23 PEI pages read in the owner's Chrome**, after the owner passed the site's captcha, then compared with our records.
- **Autism funding:** the quiz no longer turns away students aged 18 or older. PEI funds them until graduation day.
- **Children with complex needs:** the full list of needs that count, and the new referral link.
- **Social assistance and dental:** two PEI pages disagree on automatic dental enrolment, so both records say to apply or ask.
- **Also:** complete income documents for social assistance, "before tax" on housing limits, and PEI Legal Aid phone numbers.

### Verified how
- Every correction was checked against the saved page text. 390 unit tests and 439 Chromium and worker tests passed.

### Still open
- PEI programs with no page in this batch keep their October date, and so does AccessAbility Supports.
- Codex review of v258 to v261.

## 2026-12-28 — Corrections from pages that block automated visits (`?v=260`)

### Shipped
- **35 pages read by hand in the owner's Chrome**, then compared with our records. 15 records corrected.
- **Ontario Home and Vehicle Modification Program:** published maximums, income limits by household, documents, timelines and
  phone. We had said there was no published maximum.
- **Kelowna recreation help:** new program page and online form. Refugees, recent immigrants, and people on assistance or in
  hardship are no longer turned away by our quiz.
- **March of Dimes Canada is now Disability Can.** The old name stays searchable.
- **Quebec:** hearing, visual and eye-prosthesis lists read as alternatives; dental care shows the 12 and 24 month rules;
  basic income readmission shows its two conditions.

### Verified how
- Every correction was checked against the saved page text. 387 unit tests and the Chromium suite.

### Still open
- 22 PEI pages show a captcha, which agents do not solve (read later the same day, see v261). empowernl.ca does not load.
- disabilitycan.ca and the new Kelowna page also block the automatic check, so they need a visit by hand.
- Codex review of v258, v259 and v260.

## 2026-12-28 — Official-page change checks, tiered CI, and four corrections (`?v=259`)

### Shipped
- **`npm run watch:pages`.** Reads the official pages behind the site (about 800, 4 minutes) and flags the ones whose text
  changed, amounts and dates first. A flagged page stays on the re-check queue until it is reviewed. It never edits facts.
- **Tiered CI.** Pull requests run unit tests and Chromium. A deploy still needs all three browsers. A push that only
  touches notes or research runs no browser tests and deploys nothing.
- **Four corrections found on the way.** BC CSIL hourly rate ($38.19 is now $40.52); Squamish recreation income limits and
  form (2026); PEI dental care page and yearly renewal; Alberta service dog card (online portal does not open, so phone).

### Verified how
- Second full run within minutes: one false alarm, a menu on 211qc.ca. An altered amount on a real page was caught.
- The four corrections were read on the official pages on 2026-12-28.

### Decisions we made for you (reversible)
- The public repo stores fingerprints and figures only, never page text.
- It runs when someone starts it. There is no schedule.

### Still open
- 45 pages block automated visits (mostly PEI and RAMQ), 11 give almost no text and 11 fail. They need a check by hand.
- "Same" means unchanged since the first check, not that our record is right.
- sdhhs.com (Saskatchewan Deaf and Hard of Hearing Services) let its security certificate expire on December 23, 2026.
- No Codex review of v258 or v259: Codex was out of usage.

## 2026-12-28 — Backup file, phone summary, and 16 review fixes (`?v=258`)

### Shipped
- **Back up or move to another device.** Saves answers, tracked programs, dates and reading settings to a file. A
  passphrase is on by default. Opening a file shows what is in it first, then replaces what is in the browser.
- **Phone summary.** Tracked programs, status, phone numbers and next steps, in large type to read aloud, print or copy.
  It never shows the person's answers.
- **16 fixes from the Codex review of v253 to v257** that had been skipped. The main ones: emergency home repairs in Nova
  Scotia were told to wait a year; the Saskatchewan Housing Benefit follow-up was hidden; the Seniors Care Grant's 4 p.m.
  cutoff was missing; ODSP, Alberta appeal, Quebec basic income and T5007 rules had lost conditions.

### Verified how
- 351 unit tests, all 439 Chromium tests, and 36 WebKit tests on the affected pages. The full WebKit suite runs on GitHub.

### Decisions we made for you (reversible)
- Opening a file replaces what is saved; it never merges. Assistant consent does not move to the new device.
- When a wait has several cases and we cannot tell which applies, no check-in date is given.
- Business-day waits add three weekdays for holidays.

### Still open
- Codex reached its usage limit partway. A Claude worker finished the fixes, so v258 itself has no Codex review.
- Not tested on a real iPhone, with a screen reader, or in a real calendar app. No native French review.

## 2026-12-28 — Help with this program, and corrected contacts (`?v=257`)

### Shipped
- **Help with this.** Each guide shows who can help with the form or a refusal, who they serve, the cost, and how to
  reach them (phone, text, chat, TTY or relay, sign language, in person where published). My applications links to it.
- **Help list** has filters for the kind of help and the way to reach it, by province.
- **Wrong contacts fixed.** Legal Aid Alberta was said to handle AISH and income support appeals; its pages do not list
  that. The Newfoundland and Labrador 211 text number was shown as its phone number. Voice of Albertans with
  Disabilities was called free and said to help with appeals; its pages say neither. Smaller fixes in the help list.
- Alberta now shows named AISH help for Edmonton and north, Calgary ($50 fee), the south, and central Alberta.

### Decisions we made for you (reversible)
- "Free" appears only where the helper or a government page says it. Otherwise: "Ask if there is a cost".
- Where no published help was found (SAID and ODSP forms, Newfoundland Income Support appeals, and others), the guide
  says so and gives 211.
- Saved copies of helper web pages stay off the public repository because some include staff biographies.

### Still open
- Could not be read: Calgary Legal Guidance, 211 Ontario, 211 New Brunswick, Independent Living Nova Scotia.
- Not confirmed: the phone number for the Legal Information Society of Nova Scotia.
- **Codex review skipped**, on your word. No native French review.

## 2026-12-28 — Working on assistance and help with papers (`?v=256`)

### Shipped
- **Working while on disability assistance.** One page, ten provinces plus federal benefits: what you can earn, what
  happens above that, what to report, health coverage after leaving for work, and how to come back. A known province
  opens first. The Quebec section is in French. No calculator.
- **Papers programs ask for.** Eleven kinds of paper: what it is, how to get it, cost and time where published, and what
  to ask if you do not have it. 275 guides link to the parts that match their own document list, as do My applications
  cards while papers are being gathered.
- **Records:** short working tips added to nine records; the old "CareCard" name removed from BC Healthy Kids.
- The topic page text now loads only when a topic page is opened.

### Decisions we made for you (reversible)
- What governments do not publish is said plainly instead of guessed.
- The shared checklist on the results page has no paper links: it groups by exact wording, so links could be wrong.

### Still open
- **Codex review skipped**, on your word. New French wording has had no native review. No screen reader test.
- Blocked to automated reading: PEI pages for ID, birth certificates, health cards and the patient registry; the PEI
  AccessAbility handbook; the New Brunswick work services page; Quebec's photo card and health card pages.
- To re-check in January: CPP disability and Quebec amounts for 2027.

## 2026-12-28 — Tax-time checklist and "AISH or ADAP?" (`?v=255`)

### Shipped
- **AISH or ADAP?** One page comparing Alberta's two programs: money from January 1, job earnings, work duties, appeals,
  and what people moved to ADAP can do. Linked from both guides.
- **Tax-time checklist** for 2026 returns: why to file with no income, dates, papers to gather (ticks stay in the
  browser), disability items with 2026 amounts, free help and scams. My applications links to it January 1 to April 30.
- **Records corrected:** the DTC preparation sheet no longer says to submit through CRA My Account; an AISH medical
  refusal cannot be appealed; ADAP work duties added; medical expense and caregiver amounts are for 2026; the GST/HST
  credit has its new name.

### Decisions we made for you (reversible)
- Proposed tax changes that are not law yet are labelled that way or left out.
- The AISH or ADAP page lists what Alberta has not made clear, instead of guessing.

### Still open
- **Codex review skipped** for v252 to v255, on your word. New French wording has had no native review.
- Could not be read: Alberta's law site (down) and Revenu Québec (blocks automated reading).
- To re-check in January to March: self-employed filing date, NETFILE opening, SimpleFile rules, the proposed 2027
  grocery supplement, and Bill C-43 (simpler DTC forms).

## 2026-12-28 — Renewals pilot (`?v=254`)

### Shipped
- **Renewals in My applications.** For an approved program you type the date printed on your own letter or permit and
  pick a reminder date 1, 3 or 6 months ahead. **Upcoming renewals** lists them, and the calendar file includes them.
- Pilot programs: Disability Tax Credit, Canada Disability Benefit (April 30 tax filing), RDSP (December 31), ODSP
  medical reviews, AISH and ADAP, and the accessible parking permits we list in ten provinces.
- Guides for these programs have a "Renewing or keeping it" section with the official source.
- **Parking facts corrected:** SPARC BC's fee is $31 and it has a third, conditional permit; Alberta has a permanent
  placard; Nova Scotia's "no fee" claim was removed because the official page and form do not say it.

### Decisions we made for you (reversible)
- We never work out a renewal date. AISH, ADAP, Nova Scotia and PEI parking publish none, so they say to ask the program.
- The page says plainly that we cannot send reminders; they come from the person's own calendar.

### Still open
- New French wording has had no native review.
- Quebec's SAAQ permit page blocks automated reading; only its PDF was used.

## 2026-12-28 — My applications (`?v=253`)

### Shipped
- **New page, "My applications"** (in the Menu and on results): every program you track, with **one next step** each,
  a "Do just this next" card, a dated history, print, and calendar follow-ups. "Show only the next step" hides the rest
  for low-energy days. English and French.
- You can now track a program straight from its guide, without answering the questions first.

### Decisions we made for you (reversible)
- Next steps use only published waits and deadlines. If a program publishes none, the page says so.
- Older saved programs show "Date not recorded" instead of a guessed date.

### Still open
- **Codex review owed.** French wording has had no native review, and no screen-reader test was done.

## 2026-12-28 — December refresh and program status (`?v=252`)

### Shipped
- **Urgent fix:** Nova Scotia's Seniors Care Grant deadline is **December 31, 2026**. We had said December 1.
- **Programs that stopped taking applications** now have their own results section, "Not taking applications right now".
  The site works it out from the listed dates in the visitor's browser, so passed deadlines update on their own, on
  guide pages too. A program someone already tracks stays where it was.
- **Facts corrected from official pages:** AISH and ADAP (2026 and 2027 amounts, the ADAP transition payment, couples,
  earnings, the shorter way back to AISH, 30-day appeals), Canada Disability Benefit, Disability Tax Credit, CPP
  disability and children's benefit, B.C. dental and home owner grant, Waterloo repairs.
- **January 2027 amounts:** Calgary transit, Port Coquitlam and five Quebec programs. Six moved official links fixed.
- The maintenance queue now lists programs whose dates have passed or pass within 30 days.

### Decisions we made for you (reversible)
- Only the Seniors Care Grant got a new "checked December 2026" date. The other records were checked in part.
- Waterloo's repair program is not shown as closed, because the Region says it takes applications year-round.

### Still open
- **Codex review owed:** Codex ran out of usage part way through. Claude finished and reviewed the work.
- London's repair program page blocks automated reading, so its April 2027 reopening is not re-confirmed.
- The Squamish form and the PEI dental brochure are gone (404), and we found no replacement page.
- 2027 amounts for CPP disability and about 20 other records are not published yet. Check again in January.

## 2026-10-22 — Phase 0 fixes, part 2 (`?v=251`)

- **Suggest a fix** on every program guide (in the app and on the 462 static guide pages), every grant and every
  organization. It opens the feedback form with a new "A correction to a listing" type and the listing's name filled
  in; only the listing's name and id are added, never anyone's answers. The Data updates page now invites corrections
  and lists the confirmed ones.
- **Honest coverage and privacy notes on results:** if your town has no listed city program, results say so and
  point you to 2-1-1; a line says your answers stay in this browser; "What this list can't tell you" now covers
  local programs ("we list local programs for 107 cities and regions so far").
- **Skipped questions:** results now say "You skipped N questions" with a button to the first one.
- Codex reviewed Phase 0: fixed leftover submitted-on dates on programs no longer marked as sent, a follow-up due
  today being pushed to tomorrow, the coverage wording ("cities and regions"), and missing French for the new
  date field and the "Start over?" prompt. One suggestion was checked and was wrong (Lloydminster already works for
  Saskatchewan residents).

## 2026-10-22 — Phase 0 fixes, part 1 (live as `?v=250`)

- **Local programs:** 81 cities across all ten provinces (Regina, Winnipeg, Halifax, Moncton, St. John’s, Montréal,
  Kingston, Nanaimo…) were getting an extra generic "local supports / 2-1-1" card on top of their real city programs,
  because a hand-kept list only covered Alberta, BC and Ontario. That list is gone: the site now works it out from the
  programs themselves. The coverage pages now say **107 communities and regions** with local programs (was 46).
  PEI still asks for your town (it finds local 2-1-1 help and nearby practitioners), but now says honestly that no PEI
  city programs are listed yet.
- **Submitted on date:** marking a program "Application submitted" now records the day (today by default, editable).
  Follow-up reminders count from that real date instead of the day you downloaded them. Older saves without a date
  simply get no invented follow-up.
- **Home-page starting points:** they now ask before clearing your answers and tracked applications (they used to
  wipe them silently), open at the first question still to answer, and explain themselves: "Turning 18" no longer
  forces "Myself, age exactly 18", and "Just moved" explains that federal programs go with you but provincial and
  city programs usually need a new application.

## 2026-10-22 — Last redesign pieces

### Shipped (`?v=249`)
- **Help topics** (the "Not sure which one to pick?" pages from the questions): the points are numbered cards, with a
  clear "Back to the question" button at the end.
- **Partner overview**: stat tiles and section cards; still prints plainly. Its text no longer says AbilityFinder
  "does not track visitors" — that stopped being true when visit statistics were turned on; it now says visits are
  counted with cookieless Cloudflare Web Analytics.
- **Catalog filters in French**: categories, levels (Fédéral, Colombie-Britannique, Local / ville…) and disability
  types now show in French on the French site. English is unchanged.

## 2026-10-22 — Info pages redesign

### Shipped (`?v=248`)
- About, What we don't cover yet, Support, Privacy, Data updates, Impact, For professionals and Accessibility now share
  one layout: a big header, each section as a card, and a sticky **"On this page"** list on the right (pages with
  three or more sections) that marks where you are.
- **Impact**: the catalog numbers are stat tiles (463 programs, 46 municipalities, 26 categories) with the
  federal / provincial / local split as pills, and the links at the bottom are cards.
- **Data updates**: recently verified programs are tidy rows with a date badge; the changelog shows the latest 15
  changes and folds the other 128 behind "Show 128 earlier changes" (nothing removed). The page went from 23,500px
  to about 6,000px.
- **No province lists** in For professionals, the partner page title, the organizations listing rules and the French
  categories note. Where it matters for accuracy it now says "federal programs across Canada and provincial and
  municipal programs in all 10 provinces" (the territories only get federal programs).

## 2026-10-21 — Grants and organizations pages redesign

### Shipped (`?v=247`)
- Both directories now match the catalog: **search and a "Where" filter** in a side column (picking a province also
  shows the Canada-wide entries, since those apply there too), plus **Who it's for** on grants; entries in a
  **two-column grid of compact cards** with a count. The organizations page is half as long.
- The organizations intro no longer lists every province: "Independent organizations across Canada that help people
  with disabilities and their families." Each organization's region is shown once, under its name.
- Codex reviewed it; fixed: filters no longer carry over between the two pages, keyboard focus stays on the audience
  button you chose, and province names are in French on the French site.

## 2026-10-21 — Catalog page redesign

### Shipped (`?v=246`)
- **Filters in a side column** with headings (Category, Where, Disability, Need) that stays in view while you scroll,
  plus a **Clear filters** button. On phones they become swipeable rows.
- **Programs as a two-column grid of compact cards**: icon, name, level, summary, difficulty, value and "View guide".
  How to apply and wait times are one click away in each guide. Every program is still listed — a disability or
  need choice only moves the most relevant ones to the top, as before.
- A big search bar; the page is now in French when the site is in French (the filter chip names still need it).
- Codex reviewed it; fixed: screen readers now hear which filter is on, the result count is read once you stop
  typing, the "N programs aimed at this" note counts within the other filters, and focus stays on the chip you chose.

## 2026-10-21 — Question pages redesign + Reduce motion fix

### Fixed
- **With "Reduce motion" turned on, the home page headline and buttons disappeared** after a reload. The saved
  setting was applied just after the page had started its fade-in, which "Reduce motion" then froze at invisible.
  Now the setting always takes effect, and anything that fades in is simply shown when motion is reduced.

### Shipped (`?v=245`)
- **Progress rail** beside each question: every question in order, ticked when answered (with your answer), the
  current one highlighted, and earlier ones reopen with one click. (Hidden on phones, where space is tight.)
- A small **progress ring** next to "Step 2 of 11".
- **Long lists** (like the 12 disability types) show in **two columns** on wider screens, so less scrolling.
- **Back / Continue stay in view** at the bottom while you scroll through a long list.
- Codex reviewed it; fixed: rail on the City question, rail when editing from results, rail updating when an
  answer adds/removes questions, skipped optional question no longer shown as done, focus never hidden by the bar.

## 2026-10-21 — Guide pages redesign

### Shipped (`?v=244`)
- **In the app and on all 462 static guide pages**: a sticky **"On this page"** list beside the guide that marks the
  section you're reading and jumps to any section, with the main "Apply" link always in reach.
- Sections are easier to scan: **How to apply** is a numbered timeline, **What you'll need** is a checklist (empty
  boxes to tick yourself), tips, reasons people get denied and the FAQ sit in their own panels.
- **Static guide pages fixed**: they had lost their page margins and header layout in the new design (text touched
  the left edge, links were underlined, "At a glance" was unstyled). The guides index is now a grid of cards with
  each program's level.
- Codex reviewed it; fixed a scroll-listener leak, possible duplicate section ids, keyboard focus on static guides,
  ticked-looking checkboxes, truncated summaries on the index, and cards that blocked text selection.

## 2026-10-21 — Results page redesign + "Canada-wide" everywhere

### Shipped (`?v=243`)
- **Results overview** at the top: tiles for "Matches your answers", "More to check", "Other programs" (and "You already
  get" when it applies), each jumping to its section, plus a "Your progress" tile (programs you have started tracking).
- **Your answers** are labelled (For, Age, Province…); a skipped question says "Not answered" instead of "—".
- **Program cards** are compact: icon + name, status pill, summary and details on the left; the value, "How to apply",
  "Full guide" and progress tracking together on the right. Requirements sit in a tidy box.
- Lower sections (other programs, documents, not-a-match, limits) restyled to match.
- **Province lists replaced** with "Canada-wide · federal, provincial and local programs" in the footer, printed report,
  catalog intro, the page title / search & social descriptions, and on all 462 guide pages (header tag now "Canada").
  Note: the territories (Yukon, NWT, Nunavut) still only get federal programs — the "What we don't cover yet" page says so.
- Codex reviewed it; fixed: progress count, screen-reader roles, visible focus after a tile jump, category view, and
  counts staying correct after an in-place fact check.

## 2026-10-21 — Home page, second pass (your feedback)

### Shipped (`?v=242`)
- **Canada-wide** label at the top (no province list), and the header tag says "Canada" until a province is picked.
- **Header centred** on the page column (it was stuck to the left).
- **Catalog explorer** replaces the placeholder preview: pick a province and a topic and see real counts
  (federal / provincial / local) and the five most useful programs; click one to open its guide
  ("Back to the home page" returns). Clearly labelled "our catalog, not your match".
- **Search vs AbilityFinder demo** and **How it works demo** moved up under "Every program links to its official
  source": a search that ends at 40 tabs, beside a three-answer short list; then the real first question, an example
  list and the real Disability Tax Credit checklist. Both have a pause button (Mercury-style).
- **Everything you need to apply**: four small product screens (list with reasons, a calendar of dates, a document
  checklist, free help including 211).
- **Where are you starting from**: one tidy 3×2 grid, reworded (e.g. "Just moved to a new province").
- **What you could find**: six topic cards with real program counts and a federal/provincial/local bar; each opens
  the catalog on that topic.
- Codex reviewed it; fixed what it found (a too-confident "Matches your answers" in the demo, the 211 wording, screen
  reader announcements, the French "Play" label, and "less motion" now stopping everything immediately).

## 2026-10-21 — The redesign is live

### Shipped
- **New design across the whole site** (live as `?v=241`), built from your picks: Stripe and Mercury for the feel, Linear
  for lists, Notion/Wise/Oscar for questions and guides. **Dark by default**, with the light switch kept.
  - Home: a flowing silk-ribbon background, large gradient headline, slim pill buttons, a lit example window that
    straightens as you scroll, a strip of the official government sources, and a Mercury-style feature section
    whose tabs cycle on their own and pause when you hover or use the keyboard.
  - Questions: big, calm question pages with answer cards that lift on hover and tick when chosen.
  - Results: Linear-style rows with a coloured status edge, calm amounts and compact "Dates to know".
  - Guides (app and the 462 static pages): large titles, glass fact tiles and a glowing "next step" card.
  - Motion is gentle (pages fade in when you move between them, the home page rises in, a sweep of light on the
    main button) and switches off for anyone who asks their device or our accessibility menu for less motion.
  - Speed: the ribbon starts only after the page has loaded, so the home page shows up as fast as before.
- **Words and results did not change**: only the look. All programs, answers and rules are as before.
- Found and fixed along the way: two static guides (Canada Disability Benefit, RDSP) printed raw link code
  instead of a link.

### Backup and undo
- The old site is saved as tag `pre-redesign-v238` (and branch `backup/pre-redesign-v238`) on GitHub, with
  screenshots in `research/2026-10-redesign/before-v238/`. **One line switches the old design back**:
  `DESIGN_V2 = false` in `public/theme-init.js` and `public/guide-prefs.js`. See `research/2026-10-redesign/BACKUP.md`.

### Verified how
- Unit tests 259/259; browser tests 335/335 on Chromium locally, then Chromium, Firefox and WebKit in CI before
  the deploy. Every text colour passes contrast checks in both themes (lowest 4.6:1); no sideways scrolling at
  phone width.
- Prototypes you can click are in `research/2026-10-redesign/prototype/v2/` (home, question, results with a
  slide-out detail panel, guide).

### Needs you
- Have a look and tell me what to adjust. Anything from colours to motion can be tuned quickly.

## 2026-10-20 — Visitor statistics on (Cloudflare Web Analytics)

### Shipped
- At your request, AbilityFinder now counts visits with **Cloudflare Web Analytics** (`?v=238`). See them in the
  Cloudflare dashboard → Analytics & Logs → Web Analytics → abilityfinder.ca: visits, page views, top pages and
  guides, referrers, countries, devices and page speed.
- It is cookieless, does not follow people to other sites, and never sees questionnaire answers (they still
  stay on the device). It counts only on abilityfinder.ca, never tests, previews or partner embeds.
- The privacy, About, Impact and partner pages (English and French) now say exactly this; the old "no analytics /
  no third-party trackers" lines are gone.
- In Cloudflare, the site was switched from automatic injection (which had recorded 0 visits) to snippet
  installation; the snippet is in our own `analytics.js`.

### Verified how
- Live check: the beacon loads and Cloudflare accepted the visit report (HTTP 204). CI green on all browsers.

### Decisions we made for you
- Cloudflare's bot-check inline script stays blocked (it is separate from analytics and only adds console noise).
- To undo later: tell me, and I will remove analytics.js and restore the privacy wording in one change.

## 2026-10-20 — Features: dates to know, what we can't tell you, browse by need

### Shipped
- **Dates to know** (`?v=235`): results and guides show real dates for programs whose official page gives one,
  for example **London Ontario Renovates closes October 30, 2026 at 4:30 p.m.**, with a one-click calendar
  reminder (a week before and on the day). Dates that are not final (Waterloo's two conflicting deadlines,
  "expected to reopen", month-only dates) are shown with "Check the official page; this date is not final." and
  get no calendar button. 12 programs have dates, each restated from its verified record; past dates disappear
  automatically.
- **What this list can't tell you** (`?v=236`): a closed panel at the end of results covers three things:
  programs we have not added yet (links "What we don't cover yet"), whether you will be approved, and details we
  did not ask about. Guides say: "What this guide can't tell you: whether you will be approved."
- **Browse by need** (`?v=237`): picking a disability in Browse now brings forward the programs aimed at it, using
  21 disability gates instead of 3. A new row does the same for needs: getting around, equipment, special diet,
  travel for medical care and home changes. Nothing is ever hidden; matches only move to the top.
- **Fixes** (`?v=234`): the guide index files SK–QC provincial programs under Provincial (they showed as
  Municipal); help texts that named only Alberta now fit every province; French province labels; the embed
  widget no longer says "Alberta and BC".

### Verified how
- Unit tests 254/254; the full Chromium suite passes locally for each feature (328, 331, 335 tests); CI runs all
  three browsers before each deploy. A live sweep of 20 journeys (10 provinces × adult/child) found no broken
  pages or wrong-province programs.
- Codex built the first two from my specs and I reviewed them (fixed a doubled program name for screen readers).
  Codex then hit its usage limit; a Claude agent built Browse by need. **Codex review owed** for that one.

### Needs you
- **Cloudflare is injecting its analytics beacon** into every page. Our security policy blocks it, so nothing is
  tracked, but it contradicts the "no third-party trackers" promise and logs an error. Turn off Web Analytics
  automatic setup for abilityfinder.ca in the Cloudflare dashboard (board ticket #79).

## 2026-10-20 — Full audit: the site is faster

### Shipped
- **Only the programs you need are downloaded now.** The landing page loads the federal programs and a small index
  of all 463; your province's programs load when you choose it. First visit: **720 KB → 423 KB**; on a slow 3G
  phone the app is ready in about **3 s instead of 4.2 s**. An Ontario visitor downloads 131 KB of program data
  instead of 373 KB, and each data update re-downloads only what changed. `?v=232`, plus a small cleanup `?v=233`.
- Nothing looks different. Results are identical (checked on the live site with an Ontario profile).

### Verified how
- Unit tests 242/242; browser tests pass on Chromium, Firefox and WebKit in CI before the deploy.
- A safety switch (`DATA_PACKS` in app.js) puts the old single data file back in one line if anything goes wrong.

### Decisions we made for you
- Not done: serving our own stronger compression. It would route every file through the Worker and use up the free
  plan's daily request allowance, and the site would break if it ran out.

### Needs you
- Nothing. The audit is finished; next is features and fixes, then the redesign.

## 2026-10-20 — Full audit: accuracy pass on the older programs

### Shipped
- **71 older programs re-checked** (federal, Alberta, BC, Ontario: the ones last reviewed July–September) against
  fresh copies of their official pages, including the fare tables and rate pages they depend on. They now show
  October 2026 review dates. Commits 7c0e3a02 (`?v=229`) and 59d97af2 (`?v=230`).
- Real corrections found: London Ontario Renovates closes **October 30, 2026**; Red Deer recreation does not accept
  GIS as proof; Ottawa Hand in Hand's full proof list; BC Plan F pays only part of medical supplies; the BC home
  owner grant's $200 northern/rural top-up ends January 1, 2027; Community Living BC no longer runs the Provincial
  Assessment Centre; Grande Prairie in-person approval is about 15 minutes; several "up to"/"may" hedges restored.
- All 36 phone numbers in the help directories still appear on each organization's own site.

### Verified how
- Codex (gpt-6.1-sol, low) and Sonnet (low) reviewed in parallel batches; I checked every quoted sentence against
  the saved official text and every bump figure by figure before applying anything. About a third of proposed
  deletions were rejected (e.g. one reviewer missed BC's autism transition page and wanted to delete true dates).
- Unit tests 239/239 and the eligibility oracle pass before each push; CI and the live version checked after.

### Decisions we made for you
- A fact that is probably true but not on any page we could fetch was **kept, not deleted**; that record simply
  keeps its older review date (9 records: Hamilton, BC PWD, Alberta Adult Health Benefit, AISH, RAHA, Autism
  under-6, Airdrie, ADAP, BC At Home medical). Hamilton stays because the city still prints a limit as "$74.109".

### Needs you
- Nothing. Next: speed (load only the chosen province's programs; about 200 KB less on a first visit).

## 2026-10-18 — Quebec tax credits and RAMQ programs added

### Shipped
- After you passed the Revenu Québec and RAMQ checks in the browser pane, I read 14 official pages there and added
  8 programs in French: the solidarity tax credit, caregiver tax credit, severe and prolonged impairment amount,
  adapted work premium, seniors' home-support credit (70+), home-help discount (PEFSAD), ocular prostheses and
  300 $ for children's glasses. Hearing, vision and physical-aid programs and the drug plan were rewritten from
  their RAMQ pages, so they now state the real criteria. **Catalogue: 457 programs.** `?v=227`.
- The Quebec notice no longer says these sites could not be read.

### Verified how
- Unit tests (239) and the full Chromium suite pass locally; every record was checked by a separate reviewer.

## 2026-10-18 — Quebec live, in French

### Shipped
- **Quebec** (`?v=226`): 39 provincial and 10 city programs, written in French from each official French page
  and checked by a separate French-language reviewer, after five research passes and a completeness check
  against the government's own disability-program list. **All 10 provinces are now covered: 449 programs.**
- **French done properly:** each Quebec record is marked French, so screen readers and translators read it
  right in the English interface; Quebec's static guide pages are fully French (headings, navigation, dates).
  A notice on Quebec results (English or French, matching the interface) explains this.
- Help sections in French: OPHQ, aide juridique, Éducaloi, 211, AQRIPH and seven Quebec organizations.
- The static guides' header now uses the same short province list as the app (it overlapped the logo).

### Verified how
- Unit tests (239) and the full Chromium suite (324) pass locally; screenshots of a Quebec guide in the English
  and French interfaces checked. CI runs all three browsers before deploying.

### Decisions we made for you
- Quebec program text is French in both interface languages (as you asked); the interface itself is unchanged.
- Programs whose rules sit with RAMQ or a professional assessment show as "almost", with the reason.

### Needs you
- **Revenu Québec** (tax credits) and **RAMQ** pages block automated reading. If you want the tax credits (solidarity,
  caregiver, home support for seniors, severe and prolonged impairment), pass those sites' checks in the browser
  pane like you did for PEI and I will read and add them. Tracked in `research/2026-10-quebec/GAPS.md`.

## 2026-10-18 — Newfoundland and Labrador live

### Shipped
- **Newfoundland and Labrador** (`?v=225`): 28 provincial and 7 city programs (St. John's, Mount Pearl, Paradise,
  Corner Brook), each built from its official page and checked by a separate reviewer, plus a completeness check
  of the department hub pages (added Moving into the Workforce, dental programs and the Caregiver Benefit). Help
  sections: Legal Aid NL, 211 NL, Empower, Spinal Cord Injury NL, CHHA-NL. **Catalogue: 400 programs, nine
  provinces.** Only Quebec is left.
- Medical travel programs (NL MTAP and PEI's out-of-province travel) now use the wizard's existing "must travel for
  medical care" answer, so people who said so can reach "ready".
- Not built and tracked in `research/2026-10-newfoundland-labrador/GAPS.md`: the Home Heating Supplement (intake
  closed January 2026), the Aging Well at Home Grant (page only covers 2025–26), Mount Pearl's PEARL subsidy (no
  real test on the page), and Easter Seals NL (site behind a bot check, not bypassed).

### Verified how
- Unit tests (239) and the full Chromium suite (324) pass locally; CI runs all three browsers before deploying.

### Decisions we made for you
- Dental: children up to 12 can show "ready"; older youth and adults show "almost" because they qualify only through
  Income Support or a drug plan enrolment the wizard does not ask about.

## 2026-10-18 — Prince Edward Island live

### Shipped
- **Prince Edward Island** (`?v=224`): 27 provincial programs, each built from its official page and checked by a
  separate reviewer. princeedwardisland.ca is behind a bot check: you passed it once in the browser pane and I read
  the pages there (PDFs downloaded directly). A completeness check of PEI's topic pages added Home Care, COACH,
  Adult Day Programs, Children with Complex Needs and the Seniors Property Tax Deferral. Help sections: 211 PEI,
  ResourceAbilities, PEI Legal Aid, Disability Alliance Canada, Plan Institute. **Catalogue: 365 programs, eight
  provinces.**
- No PEI city programs: T3 Transit, Summerside Transit and the town sites have no low-income or disability
  program. Tracked in `research/2026-10-pei/GAPS.md` with the dated PDFs (Home Renovation brochure 2021, dental
  brochure about 2021–22) whose amounts need re-checking.

### Verified how
- Unit tests (239) and the full Chromium suite (324) pass locally; Firefox cannot launch in the local sandbox, so
  CI runs all three browsers before deploying.

### Decisions we made for you
- Seniors Housing (60+, or 55+ with a disability) and AccessAbility Supports (apply before 65) show as "almost"
  for the age bands the wizard cannot split, instead of hiding them.

### Needs you
- Re-checking PEI pages later needs you to pass the site's check again; agents cannot read it.

## 2026-10-18 — Nova Scotia live

### Shipped
- **Nova Scotia** (`?v=223`): 31 provincial programs and Bridgewater's PROKids, each built from its official page
  and checked by a separate reviewer, after two research passes and a completeness check. Help sections include
  Nova Scotia Legal Aid, Dalhousie Legal Aid, the Legal Information Society, the Human Rights Commission, 211 and
  seven disability organizations. **Catalogue: 338 programs, seven provinces.**
- Not listed and tracked in `research/2026-10-nova-scotia/GAPS.md`: Halifax's own programs (Access-A-Bus,
  Affordable Access), because halifax.ca refuses access and I did not try to get around it; Cape Breton's
  Handi-Trans page, which was removed in a site redesign. The provincial Community Bus Pass (free passes for people
  on income assistance or the Disability Support Program in Halifax and Cape Breton) is listed.

### Verified how
- Unit tests and the Chromium suite pass locally; WebKit showed a different single flaky failure on each local run
  (timing), and CI runs all three browsers before deploying.

### Next
- Prince Edward Island, then Newfoundland and Labrador.

## 2026-10-18 — overnight: Manitoba live with a caution, New Brunswick live

### Shipped
- **Manitoba is live** (`?v=217`) with the caution you asked for: anyone who picks Manitoba sees it on their
  results, on every Manitoba program page and on the Manitoba guides. It says the EIA → MSPD move is under way,
  MSPD amounts are not published, EIA dental changed on September 1, some income limits are old or yearly,
  Winnipeg Transit Plus has proposed rules not in effect, and cities are Winnipeg (and now Brandon) only.
- **Manitoba finished** (`?v=218`): 5 more programs from a completeness check (disability employment help,
  Rent Supplement, Prenatal Benefit, Brandon Access Transit, Brandon CNIB free rides). Everything we could not
  build or confirm is tracked in `research/2026-10-manitoba/GAPS.md` (to re-check monthly).
- **Help sections for every new province:** Ontario, Saskatchewan, Manitoba and New Brunswick now have form help,
  legal and appeal help and 211 in the help section, plus disability organizations and student aid and
  employment links. Each entry was checked on its own page by a second agent. (Ontario had been missing these.)
- **New Brunswick is live** (`?v=221`): 26 provincial and 5 city programs (Dieppe, Fredericton, Saint John,
  Moncton), each from its official page and checked by a separate reviewer, after a completeness check.
  Gaps tracked in `research/2026-10-new-brunswick/GAPS.md`.
- **Catalogue: 306 programs.** Six provinces covered.

### Verified how
- Unit tests (239) and the Chromium and WebKit browser suites (670) pass locally; CI runs all three browsers
  before deploying.

### Decisions we made for you
- New Brunswick has no province-wide caution like Manitoba: its pages are thin in places, but nothing is
  mid-transition. Individual records say when a page lists no criteria.
- Programs decided by an assessment or by something the questions do not ask (other drug coverage, a health
  card) show under "More to check", never as a full match.

### Next
- Province 7 (by the plan: all 10 provinces, then the redesign, then French).

## 2026-10-18 — Saskatchewan city programs

### Shipped
- **13 city programs** (`?v=214`), each from its official page and checked by a separate reviewer:
  - Regina: Affordable Access (recreation and transit discounts), Paratransit, and the $28 pass for SAID, SIS, SES
    and SEI clients.
  - Saskatoon: Access Transit, Leisure Access, the low-income bus pass, and the accessible parking permit subsidy.
  - Moose Jaw: the $25 discounted monthly pass and Paratransit.
  - Prince Albert: Access Transit.
  - Yorkton: Access Transit and the discounted monthly pass.
  - North Battleford: the Battlefords Handi-Bus.
- **Catalogue: 253 programs.**

### Decisions we made for you
- Paratransit shows as a match when you say regular transit is hard to use, the same rule as HandyDART in B.C.
- Swift Current Access Transit was added afterwards (`?v=215`), once its moved page turned up. Not built:
  Prince Albert's discounted pass (its page does not say who qualifies). Estevan, Weyburn, Martensville and Warman have no official program page,
  so the "What we don't cover yet" page lists them.

## 2026-10-18 — Saskatchewan is live (provincial programs)

### Shipped
- **Saskatchewan** (`?v=213`): choose it in the questionnaire to see **22 provincial programs**, including SAID,
  Income Support, the Housing Benefit, SAIL equipment, the drug plans, autism funding, home care, Adapt a Home,
  EAPD, accessible parking, the Active Families Benefit (higher amount for a child with the DTC) and the
  Low-Income Tax Credit. Each one was built from its official page and checked by a separate reviewer. A
  completeness check added 4 more. **Catalogue: 240 programs.**
- As you asked: general low-income programs are included, and **Lloydminster is under both Alberta and
  Saskatchewan**. Its recreation program shows for residents of either province.
- City programs come next. The questionnaire already lists 12 Saskatchewan cities, so the "What we don't cover yet"
  page names them honestly until their programs are added.

### Verified how
- Built behind a hidden flag first, then switched on with everything regenerated. Unit tests (239), the Chromium
  and WebKit browser suites (668) and the eligibility oracle all pass; CI also runs Firefox.

### Decisions we made for you
- Saskatchewan figures keep the dates their pages give, because SAID and the housing benefit changed this fall
  and some pages mix old and new figures (for example the Seniors Income Plan's 2023 maximums).
- Not built: programs with no published eligibility (ABI services, therapy services, housing for people with
  intellectual disabilities). Full list in `research/2026-10-saskatchewan/PLAN.md`.

## 2026-10-17 — night: provincial sweep (Alberta, B.C., Ontario) and 15 reference websites

### Shipped
- **35 provincial programs** (`?v=209`, `?v=210`). Each one was checked on its official page, written from the
  saved page text only, and checked line by line by a separate reviewer. Ontario now has 24 provincial records
  (was 9): Ontario Works, the Ontario Drug Benefit, ODSP health benefits, Healthy Smiles, seniors' dental, DSO,
  respite, home care, the Northern Health Travel Grant, GAINS, the Child Benefit, the Trillium Benefit, OESP and
  children's treatment centres. B.C. gained 10 (Income Assistance, PPMB, hearing supplements, home support, CSIL,
  Nursing Support Services, SAFER, RAP, the B.C. Family Benefit, subsidized housing). Alberta gained 10 (Income
  Support, the Seniors Benefit, Special Needs Assistance for Seniors, seniors' dental and optical, SHARP, the Child
  and Family Benefit, the Rent Assistance Benefit, the Brain Injury Initiative, home care, Blue Cross Non-Group).
  **Catalogue: 218 programs.** Full list, matching decisions and what was not built: `research/2026-10-prov-sweep/SWEEP.md`.

### Verified how
- Unit tests (239), the Chromium and WebKit browser suites and the eligibility oracle, all passing; CI runs Firefox.
- A final completeness check by a fresh agent found 2 more programs, now built. Nothing else in scope is missing
  that has a public provincial eligibility page.

### Decisions we made for you
- Programs decided by a care assessment (home care, CSIL, Nursing Support Services) never show as a full match.
  They show under "More to check", with what to ask for.
- Child benefits are a full match only for a child profile, because we don't ask adults whether they have children.
- Not built: the B.C. Family Benefit disability supplement (proposed for July 2027, re-check then) and the Ontario
  Bursary for Students with Disabilities (no public eligibility page; the federal grants are already listed).

### Design
- The three drafts are scrapped, as you asked. **15 reference websites** with homepage screenshots:
  `research/2026-10-redesign/REFERENCE-SITES-15.md` and `reference-screens/`.

### Needs you
- **#225: tell me which of the 15 sites to base the redesign on.**

## 2026-10-17 — evening: retried leads, coverage page, redesign research

### Shipped
- **11 more local programs** (`?v=208`) after finding each lead's current official page: High River, Morinville,
  Taber, Dawson Creek, Langley, Nelson (RDCK), Port Coquitlam, West Vancouver, Brantford, Cornwall's community bus
  pass and Sarnia's CNIB pass. **Catalogue: 183 programs.** The leads that remain are listed with reasons in
  `research/2026-10-city-sweep/LEADS.md` (closed this year, funding ended, page gone, bot check, no official page).
- **"What we don't cover yet" page** (`?v=207`, in the menu), as you asked. It lists the communities with no local
  program yet (worked out from the matcher itself, so it stays accurate), the kinds of help we don't list, and 211
  links for each province.

### Redesign: research and drafts (nothing on the live site changed)
- `research/2026-10-redesign/`: 16 reference sites reviewed, accessibility research with 30 testable criteria,
  and **three drafts** of the same four screens: Quiet Paper, Calm Green, Clear Ink. Open
  `research/2026-10-redesign/drafts/index.html`, or look at `screens/`.
- My recommendation is in `PLAN.md` (Calm Green for home and results, Quiet Paper's discipline for questions and
  guides). Board: epic #224 with tickets #225–#233.

### Needs you
- **#225: pick a design direction** (or a mix). Every other redesign ticket waits on it.

## 2026-10-17 — afternoon: the rest of the city leads

### Shipped (`?v=206`)
- **28 more local programs**, each built from its official page and checked by a separate Claude reviewer (20
  corrections made before shipping, e.g. Belleville's income limit is about 144% of LICO, not "at or under"):
  8 Alberta towns (Banff, Blackfalds, Chestermere, Drayton Valley, Edson, Rocky Mountain House, Strathmore,
  Whitecourt), 15 B.C. communities (Campbell River, Colwood/Langford, Comox Valley, Cranbrook, Duncan, Mission,
  Penticton x2, Pitt Meadows, Port Moody, Prince Rupert, Quesnel, Squamish, Terrace, White Rock) and 4 Ontario
  cities (Belleville, Chatham-Kent, Cornwall, Peterborough x2). **The catalogue is now 172 programs.**
- Not built: 17 pages that did not state who qualifies or what you get (often a home page, a news story or a
  directory listing), and 13 lead links that were dead or blocked. All listed with reasons in
  `research/2026-10-city-sweep/LEADS.md`, so they can be picked up later.

### Decisions we made for you
- Squamish's 2024 form says income must "meet the minimum ,570"; that is almost certainly the one-person limit.
  The record states the limits and tells people to ask the District, rather than turning away very low incomes.
- Two programs only for people on Ontario Works/ODSP or B.C. assistance (Peterborough transit, Terrace) can never
  show as "matches your answers", because the wizard does not ask about receiving them; they show as a check.

## 2026-10-17 — morning: glossary, last content items, three new programs

### Shipped (`?v=201` → `?v=204`)
- **Abbreviations on every guide.** 78 expansions (AISH, CYSN, TTE, PWD…), each confirmed from the program's
  own text, an official page or standard federal usage. Acronyms with two meanings in the catalogue (APP, ATS, CCC,
  RAP) are left out on purpose. Program text is unchanged.
- **Content audit finished**, apart from the items below: one category label instead of two inconsistent ones,
  the last overclaims ("can qualify easily", "many are approved"), the third DTC route named, CDB items in a sensible
  order, stale "new"/"now" wording, a news-release source replaced by the program page, directory dates explained,
  the error card's "Start over" says it clears answers. Three tips that repeated the guide were removed, and a new
  test stops repeated facts from growing.
- **Three new Ontario programs**, the first built from the city sweep, each from its official page with an
  independent Claude review: **Niagara Transit Benefit Pass** ($50 monthly pass; St. Catharines, Welland, Niagara
  Falls), **Kingston Affordable Transit Pass** (through the City's fee assistance program), and **Halton SPLIT**
  (Burlington, Oakville, Milton).
- **Seven B.C. recreation programs** (`?v=205`): Abbotsford (low-income subsidy and a disability access pass),
  Maple Ridge (financial and disability access passes), Nanaimo LEAP, New Westminster financial assistance and
  Prince George's Leisure Access Program. The independent review caught and fixed hardened wording and two pieces
  of invented advice in the drafts before they shipped. The catalogue is now **144 programs**.
- **Link monitor**: three city pages that block automated checks (Vancouver, Kelowna, Variety BC) were reported as
  "broken" every few hours. I confirmed each loads in a real browser; they now show as "blocks automated checks"
  instead, so a real broken link stands out.
- **City sweep for task #206**: 96 listed cities with no local program were checked for leads
  (`research/2026-10-city-sweep/LEADS.md`): Alberta 22 with leads, B.C. 30, Ontario 25. These are leads, not facts:
  two lead links I tried were already dead. The B.C. PharmaCare plans are now itemised in COVERAGE-GAPS.md.

### Decisions we made for you
- Not built: Durham's transit program (its only official sheet now returns 404) and Guelph's fee assistance (the page
  found had no amount, limits or steps). They stay as leads.
- Left as they are: the fuel-tax eligibility list (a reviewed wording test pins it), "More about this benefit"
  fine print (needs program-by-program judgement), unit formats, and long program names.

### Needs you
- Whether a public "what we don't cover yet" page should exist (task #206).

## 2026-10-17 — overnight: plain language and the rest of the audit list

### Shipped (`?v=197` → `?v=200`)
- **Plain-language rewrite** (`b3b4fe7`). 473 summaries, "Good to know" notes and tips rewritten in plainer words
  and shorter sentences. Median reading grade for that text went from 11.8 to 9.1, and the programs at grade 9 or
  below from 19 to 67 (card summaries alone: 13.5 → 10.8). How it was kept safe: seven Claude rewriters with one
  brief; an automatic check that rejected any change to a figure, link, hedge word ("may", "up to", "not"…) or list
  length; four Claude reviewers reading every before/after pair, plus my own sample; and the existing wording
  guards, which put 27 fields back to their reviewed official wording. Eligibility rules were not touched.
- **Style guide + ratchet.** `docs/CONTENT-STYLE-GUIDE.md` (rules and length limits) and a test that fails if the
  reading level slides back.
- **Facts that disagreed inside a program** (`52d7ade`), re-read against the official pages: PharmaCare Plan B,
  AADL cost-share, Canada Workers Benefit, CPP disability, and one consistent timing for DTC, CDB, HandyDART and the
  Alberta service dog card. BC Bus Pass no longer says "annual" (the government's own pages disagree).
- **Closing programs show it.** BC Autism Funding, the At Home Program, Waterloo renovations and Leduc recreation
  now carry an end-date badge on results and guides.
- **More honest wording**: buttons say where they go ("Open the official page on alberta.ca"); guides no longer say
  "You qualify if any of these apply"; homepage claims fixed ("more than 35 programs" → no false count, "about a
  minute" → "a few minutes"); no ALL-CAPS emphasis; "the program decides" once per guide; documents lists hold only
  documents; one "Good to know" box per guide.
- **Accessibility**: guide pages now follow your light/dark theme, text size and contrast; 400% zoom no longer
  hides the questions; results buttons are at least 44 px; the logo asks before wiping your answers.
- **Worker/security**: request size is now capped even without a size header; the assistant points BC and Ontario
  users to their own legal aid office.

### Decisions we made for you
- Kept BC RAHA's 8-week assessment and 3-week payment timing. The fact-checker couldn't find them on the one page
  it loaded, but missing from a page isn't proof they're wrong.
- Left the unit formats ("/month" vs "per month") alone: cosmetic, and risky to normalise across 134 programs.

### Still open (bigger, or needs you)
- Content: a shared acronym glossary, repeated facts across fields (P1-08), category labels, eligibility list
  structure for a few records. Engineering: merge the two guide renderers, split `app.js`.
- Human-only (unchanged): reader comprehension test, screen-reader passes, a study with disabled users.

## 2026-10-17 — engineering

### Shipped (`9f17a4e`, `?v=196`)
- **Faster repeat visits.** App files are cached by version, so a returning visitor's browser no longer re-checks
  each file. Fonts (116 KB) are no longer re-downloaded after every update. A CI check now fails if code changes
  without a version bump, so nobody gets stuck on an old file.
- **Safer matching.** If a program ever names a requirement the app doesn't know (a typo), it shows "We could not
  check one requirement" instead of silently counting it as met.
- **Tests no longer flaky.** The local test server was dropping connections under load. Replaced it: the Chromium suite
  went from 32 failures to 308/308 at full speed; WebKit 319/319.
- **CI faster.** Split into one job per browser running side by side: 14 min on the first run (which also re-downloaded
  browsers), down from 19–26. A Claude review also found an old CI bug that kept browser downloads from ever refreshing.

### Verified how
229 unit tests, all three browsers in CI, deploy check 10/10, and the live cache headers read back from abilityfinder.ca.

## 2026-10-16 — night: more "Not for your situation now" rules

### Shipped
- **Autism diagnosis needed first** — `a939c14`, `?v=194`. If the autism diagnosis answer is "No / not yet", BC
  Autism Funding (under 6, 6–18) and the Ontario Autism Program move to the closed list as "An autism diagnosis is
  needed first". Both official pages require the diagnosis before applying. "Not sure" never moves them.
- **Bursary fix** — `a9c04ef`, `?v=195`. The B.C. Learning Disability Assessment Bursary asked for disability
  documentation first, but it *pays for* the assessment. It now checks what the official page asks: StudentAid BC
  eligibility, a designated public school, and a recommendation from the school's accessibility office.

### Decisions we made for you
A Claude agent checked 16 candidate programs against their official pages; only 3 were safe. We did **not**
add rules for missing documentation, B.C. PWD status, age, working status or income: in every case the program
has another route, or sorts it out inside the application (student aid even repays the assessment). Those programs
stay as cards. Full record: research/2026-10-site-audit/G3-RULES.md.

## 2026-10-16 — evening: "already get" question

### Shipped
- **"Do you already get any of these?"** — `ee094d5`, `?v=193`. An optional question after the DTC question:
  AISH / ADAP (Alberta), B.C. disability assistance, ODSP (Ontario), CPP disability benefit. Picked programs move to a
  "You already get" group at the top of results, and out of every other list (including "not a match", the
  print-out and the what-if panel). No match or status changes. Getting ODSP turns the Ottawa Community Pass into a
  full card. Children aren't asked; skipping is fine; older saved answers still open straight to results.

### Verified how
223 unit tests, the Chromium browser suite locally, screenshots of the question and results, and an independent
Claude review (its two findings, the print-out and the what-if rows, are fixed). Built Claude-only, as you asked.

## 2026-10-16 — afternoon: full site audit

### What we found (research/2026-10-site-audit/)
Four Claude Opus researchers audited the whole site (results relevance, a real-browser walkthrough of 4 people on
desktop and phone, content and trust, engineering), and Codex critiqued the plan. Your "fluke" feeling is confirmed
by measurement: across 15 test people only 9% of listed programs matched, and 20% of the "More to check" items were
already ruled out by the person's own answers - usually as cards 2 to 4.

### Shipped
- **Results grouped by what fits now** — `63a31f0`, `?v=192`. "Programs to check" (real matches first, unchanged),
  "Other programs to check" (one line each: "If you have …"), and a closed "Not for your situation now" (e.g. programs
  that need Disability Tax Credit approval first). Full cards across the 15 people: 307 → 208; nothing hidden.
- **Bugs** — `d0bbe52`, `b673382`: keyboard arrows no longer pick answers; other provinces' city programs no longer
  leak in; Calgary no longer sees Okotoks; Ontario users aren't refused for a question they were never asked; a failed
  script no longer leaves the page stuck on "Loading"; high-contrast fixes; and a Safari regression CI caught
  before it shipped.
- **Content** — accurate privacy wording; honest landing examples (no invented prices); changelog dates fixed (my
  session numbering had future-dated 9 entries); one "How much?" text for live and static guides; no more
  "free government money" for the RDSP.

### Next (in research/2026-10-site-audit/DECISION.md)
- ~~Phase 2: "already get" question~~ — shipped the same evening (see above).
- More reviewed "not for your situation" rules (age, working status), one class at a time.
- Engineering: caching (each visit re-checks 13 files), faster CI, plain-language rewrite (median reading level is
  grade 12.5).

### Owner decisions (2026-10-16)
- Easter Seals Alberta: **paused** — no phone call. The equipment entry stays as it is; agents won't raise it again.
- French: **stays paused** — the toggle stays, the catalogue stays English. No translation work.

## 2026-10-16 — morning

### Shipped
- **"Check this fact" pilot** (#209 phase 2) — `6ecaee6`, `?v=187` (CI 867/867). Three Waterloo transit programs
  (GRT taxi coupons, CNIB pass, Affordable Transit Program) each offer one optional Yes / No / Not sure question,
  e.g. "Are you currently approved by the Region of Waterloo for the Affordable Transit Program?". Only an explicit
  Yes on that program's own question can move it to "Matches your answers" (with "Includes facts you checked on
  this device"); every other requirement still applies, and nothing leaves the device. Without anyone answering,
  results are exactly as before. Claude's review caught a what-if panel that would have falsely said "no longer
  ready", a change that leaked beyond the three programs, and approval wording that ignored the one-year expiry -
  all fixed before release.
- If this pilot reads well to you, the same pattern can extend to other "registered with / approved for" checks.
- **Grants and organizations directories re-checked** (#43) — `6168c25`, `?v=188` (CI 867/867). All 48 entries
  against their official pages: 353 facts confirmed, 13 field changes in 5 entries. Disability Alliance BC's law
  clinic has closed summary-advice intake until early 2027; CPABC's funding "may be available"; Variety BC's
  residency, age and diabetes-route conditions. Follow-up #223 (`89647d5`, `?v=189`, CI 873/873): Bear Essentials, Shine, BC Rehab bursary and others now state only ages and deadlines their own pages give.

### Needs you
- **One contact only a person can make (#43, decided by you in August):** ask Easter Seals Alberta whether their
  equipment funding program still runs — their own menu links to a page that no longer exists. Our entry is
  unchanged until they answer.

## 2026-10-15 — afternoon

### Shipped
- **"Updates to your programs"** (#214) — `5866955`, `?v=185` (CI 816/816). A returning visitor's results show one
  collapsed panel listing which of their programs had a recorded correction since they last pressed "Got it"
  (e.g. "The income limits were corrected."). First visits show nothing; nothing leaves the device. Built from a
  Codex design that Claude cut down to one button and results-only; Claude's review caught a missing Kelowna entry,
  an accessibility naming issue and default-blue links before release.
- **Ontario restore bug fixed** — `619fcda`, `?v=186`. Ontario users' saved city was wiped on every reload (the
  restore code only knew Alberta and BC had cities). Found while building the AT test kit.
- **Assistive-technology test kit** (#215b) — `docs/at-test-kit/`: six personas, eight journeys, what NVDA /
  VoiceOver / TalkBack should announce, a results template and one-command setup. It prepares the human
  screen-reader passes; it does not replace them.
- Codex has now reviewed everything Claude built while it was out of usage.

### Needs you
- Nothing. When you want the real screen-reader testing done (epic #28), `docs/at-test-kit/README.md` is the
  script to hand a tester.

## 2026-10-15 — early morning

### Shipped — the full catalogue re-check is finished
- **Batch 7** — `7c3940a`, `?v=179` (CI 732/732). Codex reviewed what Claude built while it was out of usage and
  caught two over-matches (MobilityPLUS and Okotoks) plus an unsourced Leduc claim; all fixed before release.
  DTC applications now point to the digital DTC form or mail (not CRA's "submit documents"); Leduc recreation is
  closed until January 2027; GRT's online application is temporarily down.
- **Batch 6 follow-up** — Codex's review found CLBC could show "Matches your answers" from an autism answer alone;
  the page also requires significant help with day-to-day tasks. Fixed (CLBC now shows "More to check").
- **Batch 8** — `e4c3198`, `?v=180` (CI 738/738). Ontario Passport amounts are now $5,665 a year and up to
  $45,604 (we had last year's $5,500 / $44,275); Toronto Fair Pass ages 20 to 64; Hamilton no longer turns
  away people on Ontario Works or ODSP; Trillium's quarterly deductible.
- **Batch 9** — the last 11 records (ADP, Ontario parking permit, autism program, SSAH, Waterloo, Windsor,
  York Region). York Region recreation now shows "More to check" because its real routes are benefits the
  questionnaire doesn't ask about.
- **All 134 records have now been checked against their official pages** (since 2026-10-14). Across nine
  batches roughly 220 published facts were corrected. Every change was decided against the full page text
  and checked by the other agent before release; nothing was made to look more certain than the page.

- **Follow-ups** — `afce811`, `?v=182`: Waterloo Ontario Renovates now matches the Region's 2026 fact sheet
  (separate repair and accessibility limits; the $600,000 home-value limit is confirmed); the Services &
  Equipment student grant links to its own official page (#220); the BC fuel-tax refund no longer turns away
  people on routes the page accepts.
- **BC autism funding** — `36e0d5a`, `?v=183`: the travel/training/equipment limit now uses the newest page's
  exact rule (50% for plans of 12 months or less, 50% of the adjusted portion for longer plans, 20% for youth
  turning 19 before March 31, 2027). The fuel-tax requirement, which had grown to 1,148 characters, is now one
  sentence plus a bullet list.
- **51 guides now say "Info verified October 2026"** — `8f085e6`, `?v=184`. Only records where every fact was
  confirmed or fixed, nothing is open, and no figure, age or date is missing from the page. The other 83 keep
  their older date; the reason for each is in `research/reverify/VERIFIED-DATES-2026-10-17.md`.

### Still open (small)
- Codex review owed on two small commits it couldn't finish (`36e0d5a` autism/fuel-tax, and the batch 6 build).
- Two official pages contain typos ("$74.109", "$600,00"); we kept the correct figures.

### Needs you
- Nothing.

## 2026-10-14 — evening

### Shipped
- **Re-verification batch 3** (#221) — `dc23374`, `?v=175` (CI 729/729, verify-deploy 10/10). 35 facts fixed
  across 17 records, e.g. ICBC "may receive 25%"; BC PWD designation's closed list of three supports;
  WorkBC training "may" be funded; corrected contact numbers for the Alberta Child Health Benefit and
  Red Deer. Codex has now also reviewed Claude's Kelowna fix (two small follow-ups applied).
- **Re-verification batch 4** — `fafd506`, `?v=176`. 16 records, 334 facts, 41 differed, 38 fixed.
  **Surrey Leisure Access's income limits were all lower than the City's table** ($25,588 vs $26,355 for one
  person, etc.), wrongly turning people away. Vancouver now shows its two separate income tables. ADAP
  follows "18 or older and not eligible for Old Age Security".
- **Re-verification batch 5** — `fd10cb0`, `?v=177`. 16 records, 391 facts, 36 differed, all 36 fixed. BC MSP
  Supplementary Benefits now lists all eight eligible groups (we said "three ways"); the child and youth
  disability benefit's age and helpline numbers corrected; Medical Equipment's emergency exception restored.
- **Re-verification batch 6** — `b31c1cf`, `?v=178` (CI 732/732). 16 records, 28 differences, all fixed. AISH follows
  "18 or older and not eligible for Old Age Security" (65+ now "More to check", never "Matches"; the AISH safety
  tests passed unchanged); Special Needs Housing's rent rules; the Adult Health Benefit's correct contact centre.
  Codex ran out of usage mid-build, so a Claude worker finished it and a separate Claude reviewer checked it —
  **Codex review owed**.
- **Batch 7 built but NOT released** (14 records, 18 differences: DTC must be submitted with the digital DTC form or
  by mail, not "submit documents"; Leduc recreation is closed until January 2027; GRT's online application is
  temporarily down; and more). Committed locally on the work branch only, because Claude hit its own usage limit
  before an independent review. Next session: Codex reviews it, then it ships.
- Progress: **93 of 134 records re-checked and released** (107 including batch 7).
- Note: the readability ratchet's baseline rose slightly (about a dozen passages) because the official wording,
  qualifiers included, is longer than our old shortened text. Accuracy wins over brevity here.

### Decisions we made for you
- Two autism-funding rules (the 50%/20% travel and training limits) were left as they were: today's pages
  don't mention them, and they were verified against the program policy earlier. Absence on a page is not
  treated as proof something is wrong.

### Needs you
- Nothing.

## 2026-10-14 — day

### Shipped
- **Re-verification batch 1** (#219) — `b608154`, `?v=172` (CI 723/723, live). 17 records checked against
  their official pages: 415 facts, 223 confirmed, 20 differed, 19 fixed. Examples: BC Healthy Kids now says
  "$42,000 or less"; the BC fuel-tax refund's routes say "permanent" again; Medical Transportation "helps pay"
  instead of promising to pay. BC sales tax credit, Burnaby and Medical Transportation no longer
  shut out people on routes the official page lists.
- **Re-verification batch 2** — `4c0f4e4`, `?v=173`. 11 more records: 219 facts, 128 confirmed, 24 differed,
  all 24 fixed. Examples: Edmonton fare assistance is $35 or $50 by income (we said $36); Medicine Hat
  has separate recreation and Esplanade amounts; Lethbridge's $150 is a per-person, per-season maximum.
- **OC Transpo link** (#218): not broken. Its firewall blocks our monitor but serves browsers.

- **Kelowna recreation assistance income limits** — `93d1655`, `?v=174`. All seven family-size limits
  were higher than the City's own "LICO 2025" table (1 person: we said $31,264, the City says $26,926), so
  some people were told they were under the limit when they weren't. Fixed straight away because it was
  misleading people; built and reviewed by Claude while Codex was out of usage (Codex review owed).
- **Batch 3 checked, fixes waiting for Codex** — 17 records (taxi savers, Victoria, Wood Buffalo, AADL,
  Airdrie, ICBC, PharmaCare Plan C, PWD designation, WorkBC, child health, CWB, DRES, HandyDART, Red Deer…).
  A Claude reviewer decided 37 exact fixes (`research/reverify/DECISIONS-2026-10-15-batch3.md`), e.g. ICBC
  "may receive 25%" not a flat 25%; PWD's closed list of three supports; two wrong phone numbers (child
  health, Red Deer). Codex builds them when its usage resets.

### Verified how
- Every difference went through three steps: Codex found it, a Claude reviewer confirmed it against the
  full official page text and decided the fix, Codex applied it, and a second Claude review checked the
  edit. One Codex-suggested fix was rejected: the MSP Supplementary page itself says "less than
  $42,000", while the Healthy Kids page says "or less". The two official pages disagree, so each record
  follows its own page.
- Verified dates were NOT moved forward: each record still has facts the page doesn't state, which
  need a different page to confirm.

### Decisions we made for you
- "Up to $2,800" kept on the student grant even though the page says "$2,800", because it's the
  more cautious wording.
- Having a PWD designation is not treated as proof someone *receives* assistance (Burnaby, Medical
  Transportation, Richmond). Those programs show "More to check" instead of "Matches your answers".

### Needs you
- Nothing.

## 2026-10-13 — late night (commit times on 2026-10-14)

### Shipped
- **Honest status labels** (#209 phase 1) — `f86116e`, live as `?v=170` (CI 702/702). Results now say
  "Matches your answers" (with "The program decides if you qualify"), "More to check" and
  "Does not match these answers", plus "We did not ask about every requirement." Overclaiming words
  ("eligible", "likely", "one step away") are gone from status text, and a test keeps them out.
  Which programs match did not change. Codex proposed adding optional per-program checks too;
  Claude deferred that to a 3-program pilot (`research/209-answerable-gates/CLAUDE-CRITIQUE.md`).
- **"Documents several programs ask for"** (#213) — `0799863`, `?v=171`. Results and the printed
  action plan list the documents that two or more of your programs need, plus one line counting
  the rest. Codex's first version listed 52 items for one person; Claude cut it to the shared 4.
- **Outreach one-pager approved** (#83): https://claude.ai/artifact/1EKW9enWE3zrZMU7REykcf
- **Workflow envelope committed**, and GPT workers now default to fast mode, at your request.

### Found, not yet fixed — first job tomorrow
- Fact check of the 25 oldest records against today's official pages
  (`research/reverify/REPORT-2026-10-14.md`, **unfinished**: Codex ran out of usage after 15
  records). 184 facts confirmed, **16 differ** from the official page. Examples: BC Healthy Kids
  says "less than $42,000" where the page says "$42,000 or less"; the BC fuel-tax refund drops
  "permanent"; Medical Transportation hardens "may be provided" into a promise. None changed yet —
  each needs a same-day check and cross-review before editing.

### Needs you
- Nothing.

## 2026-10-13

### Shipped
- **"Requirements to check" replaces "To unlock this you still need"** (#208, #207) — commits
  `b662019`, `7635bcf`, live as `?v=166`. Each unmet requirement now shows a one-line cue grouped by
  who acts (you / a professional / the program), with the full official wording under one
  "Read full requirements for …" disclosure. Results cards show up to three cues plus
  "and N other checks". The detail view used to drop every requirement after the second; it now
  shows them all. 87 of the 88 long requirements have a cue.
- **Honest freshness labels** (#212) — commit `8346345`, `?v=167`. 54 of 134 guides only carry the
  July 2026 catalogue review date; they now say "Part of the July 2026 catalogue review" instead of
  "Info verified". The About page states the live counts.
- **Readability ratchet** (#210) — `npm run check:surfaces` and a test that fails if the number of
  long, dense passages ever goes up.
- **Re-verification queue** (#211) — `npm run reverify:queue` ranks which records most need
  re-checking against their official page, and can snapshot and diff those pages.

- **Saved-progress crash fix** (#215a) — `6d9fac6`, `?v=168`. New chaos tests feed the app
  corrupt, truncated, oversized and failing saved data; one case (an old saved value that was a
  bare number) left the page stuck on "Loading your saved progress…" forever. Fixed.
- **Two misfiled requirements moved** (#216) — `03b5b26`, `1ec4dc0`, live as `?v=169`. The CDB
  payment calculation and the RDSP grant/bond deadline were blocking matches although they are
  not conditions for applying; their text now sits under "More about" in the official pages' own
  words (fetched 2026-10-14). The other two suspects were kept, with sourced reasons.
  `research/216-misfiled/`.
- Final state: CI **696 of 696** passed, `verify:deploy` 9 of 9 against production at `?v=169`.

### Verified how
- CI on `7635bcf`: 546 of 546 browser and Worker tests passed, both jobs green; the live site
  serves `?v=166` with the new layout. `?v=167` was in CI when this entry was written.
- Each change was built by Codex and reviewed by Claude, or the reverse. The cue review approved 75
  of 88 drafts and rewrote 13, two of which could have misled someone (an AISH coverage cue and a
  CPP children's benefit cue). The layout review caught link text left at the browser's default
  blue, unreadable in dark and high-contrast themes; that was fixed before release.
- Screenshots checked in light, dark and mobile.
- Link monitor: it reported 10 broken links. Claude opened each in a real browser; 9 load fine
  (the sites block bots). Only OC Transpo's reduced-fares page refused a browser too (#218).

- Two red CI runs on 2026-10-14, both caught by the deploy gate, so nothing broken reached users:
  a Firefox-only test assertion (fixed in `59f6fcd`), and a generated-file entry Claude forgot to
  stage (`1ec4dc0`). Claude also pushed once without reading the previous run's result first;
  that is now a written rule.

### Decisions we made for you
- The heading is now the neutral "Requirements to check" on both surfaces, replacing
  "To unlock this you still need" and "Before you can apply".
- English only for the new wording; French stays paused.
- `bcCydbIntake` has no cue on purpose; Codex judged it misfiled, and #216 will verify that.
- Codex's idea list is in `research/brainstorm-2026-10/CODEX-IDEAS.md`; seven became tickets
  #211–#217.

### Needs you
- ~~Commit the workflow change~~ — done 2026-10-14 after your approval (`fe2c5e3`, `9748e3a`).
- ~~#83 outreach one-pager~~ — refreshed (134 programs, 46 municipalities, AB · BC · ON) and approved by you 2026-10-14: https://claude.ai/artifact/1EKW9enWE3zrZMU7REykcf (private until you share it).
