# Changelog

All notable changes to ringcalc are recorded here.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow [Semantic Versioning](https://semver.org/spec/v2.0.0.html):

- **Major** (2.0.0): something people relied on works differently or is gone.
- **Minor** (1.1.0): a new feature.
- **Patch** (1.0.1): a fix.

Add each change under **Unreleased** as you make it. When you release, rename that heading to the new version and date, and start a fresh **Unreleased** section above it.

## [Unreleased]

## [3.6.0] - 2026-12-28

### Added
- Finance: **Clear** empties the calculator you have open, and removes its figures from the phone.

### Changed
- Finance no longer saves what is typed under Age, or a project's figures under DSCR. They go when ringcalc is closed, and any that an earlier version saved are deleted. DSCR's norms and subvention terms are kept, as are the other calculators' figures.
- Every pull request is now checked in a real browser too, in Chrome's engine and in Safari's.

### Fixed
- Age: in languages with long words, such as Tamil, the dates and the age no longer run off the side of the card.
- In languages that show English beneath their words, the English on Share and on the chosen tab is easy to read in every theme.
- The loan chart's buttons and DSCR's warnings are a little brighter, so they are easy to read in every theme.

## [3.5.4] - 2026-12-27

### Fixed
- Appraise: switching the decimal comma on or off no longer changes what the figures already typed mean. An EMI of 60,000 could be read as 60, and turn "Not eligible" into an eligible limit.
- Appraise: an exported case holds its figures as numbers, so it opens with the same figures on a phone that uses the other decimal sign. In older files, a figure that could be read two ways, such as 5000,000, is refused instead of guessed.
- Appraise: when the limit comes to less than ₹ 1,000, the reason given is the right one.
- Amounts in words: in Marathi, Telugu, Tamil, Gujarati, Urdu, Kannada, Odia, Malayalam, Punjabi and Assamese the number words were wrong, so amounts are written in English there. Hindi and Bengali are as before.
- Currency: a wrong table of rates is no longer used. If a major currency jumps by more than a tenth, a second service has to say the same. Otherwise the last good rates stay, and the note says why.
- GST: the amount, the GST and the total always add up, and so do CGST and SGST. For an odd number of paise each half is shown to half a paisa: 24.975 + 24.975.
- EMI: on an extreme loan, such as 372 months at 34.54%, the schedule ends with the instalment that clears it, instead of a last EMI below zero.
- Age: "1 month" and "1 day" instead of "1 months" and "1 days", and the days are in the chosen language.
- Share, Export to Excel and Appraise's answer bar are in each theme's own colours, and easy to read in all seven.
- Finance in Tamil and Malayalam: on a narrow phone, DSCR is no longer cut off. All six calculators fit on most phones, and the bar scrolls sideways where they don't.
- Finance: on a narrow phone, an amount in crores stays on one line instead of breaking inside the number.
- A message that something failed no longer has a green tick beside it.
- Malayalam: the name of Basic had letters from another script in it.
- Currency: on the smallest phones, the note about the rates takes less room, so more of the list shows, and the drop-down arrow stays beside the currency when the phone is sideways.
- Currency and Convert: a long amount shrinks to fit its row, and one in the billions drops its decimals if it still doesn't fit, instead of being cut off.

### Changed
- The README, the Guide and the other documents match the app again: what Appraise is for, which modes and calculators there are, what is stored, that Currency uses the internet, and what is still in English in Hindi and Bengali.

## [3.5.3] - 2026-12-27

### Fixed
- Currency and Convert: on small phones, a long sum no longer pushes the bottom rows of keys off the screen. The start of the sum fades out instead.
- Currency, Convert and Scientific: every key shows on the smallest phones, and long amounts show whole on narrow screens instead of being cut off.
- Scientific, Currency and Convert: on a small phone turned sideways, the mode's name is no longer cut to a letter or two.
- Finance, Agri and Appraise: DSCR results no longer run off the side of a narrow phone. On a small phone turned sideways, boxes go one to a row, so amounts in lakhs and crores show whole.

## [3.5.2] - 2026-12-27

### Fixed
- Graph: on small phones held upright, the a, b and c sliders no longer cover the sum. The sliders scroll when there isn't room for them all, a new one comes into view by itself, and the curves' names sit in a row when the graph is short.

## [3.5.1] - 2026-12-27

### Fixed
- Graph: on a phone turned sideways, the graph no longer sits under the sum and the scientific keys. It has the left side to itself, with the sum and both sets of keys on the right.
- Graph: on a phone held upright, the bottom row of keys (0, the decimal point and =) is no longer pushed off the screen.

## [3.5.0] - 2026-12-27

### Added
- **Convert mode**, after Currency. A drop-down chooses what to convert: length, area, weight, temperature, volume, speed, time, data, fuel, power, energy, pressure, angle or force. Each shows up to 8 units at once, each with its own drop-down: type an amount or a sum into any of them and the others follow each key. It has gaj, hath, chain, decimal, bigha, quintal and tola beside the usual units, says lengths in feet and inches, and works offline.

## [3.4.1] - 2026-12-27

### Changed
- Currency: each currency now looks like the drop-down it is, and the lists start with 16 major currencies, then the Gulf and India's neighbours, then all others. Before, they ran from A to Z.

## [3.4.0] - 2026-12-27

### Added
- **Currency mode**, after Graph. Up to 8 currencies in a list; type an amount or a sum into any of them and the others follow each key. Rates are mid-market, change once a day, and always show their date; the last ones are kept for when there's no internet. A trend shows how a pair has moved over 1 or 3 months. It's the only part of ringcalc that uses outside services: it downloads whole rate tables, so your amounts and currencies are never sent. The words are in English for now; currency names follow your language where the browser has them.

## [3.3.1] - 2026-12-27

### Fixed
- Graph: typing a polar curve that starts with a number, such as 2 sin(3θ), no longer stops with an error, a wrong line under the sum and the last keys not saved.
- Loan charts: after finding a tenure, **By tenure** and **By rate** now mark the EMI you typed as this loan. Before, they showed the slightly smaller EMI for the rounded-up tenure (₹14,971.86 for an EMI of ₹15,000).
- Graph: lifting one finger before the other after a pinch no longer undoes the zoom.
- Graph: choosing a past answer from History adds it to the curve, as Ans does, instead of replacing the curve.
- Graph: after clicking the graph, + − 0 and = type into the curve again. They zoom and reset the view when the graph is selected with Tab.
- Graph: equations that touch 0 without crossing it, such as (x − y)² = 0, and those inside a cube root are now drawn. An equation that includes an axis, such as xy = 0, says it runs along it, instead of crossing it hundreds of times.
- Graph: a slider's sweep now stops when you leave Graph mode, so its ▶ button works when you come back.

## [3.3.0] - 2026-12-15

### Added
- **Equations, polar curves and sliders in Graph mode.** A new row of keys gives y, θ, =, a, b and c. Type an equation such as x² + y² = 25 and it's drawn where both sides are equal, refined to the pixel, with breaks (y = 1 ÷ x at 0) left as gaps and the axis crossings marked. Type r with θ, such as 2 sin(3θ), for a polar curve: θ goes round until it repeats, and where it passes through the origin and its farthest point are marked. Using a, b or c brings up a slider to drag, type into or sweep. Tracing works on all three; on an equation, the point shown is solved again so x and y belong together. With a polar curve or an equation, = keeps the same scale both ways, so circles stay round.

## [3.2.0] - 2026-12-15

### Added
- **Loan charts** under every EMI, loan amount and tenure answer in Finance. **Balance** shows what's left falling over the tenure against the interest paid so far, and marks when half is repaid. **Interest split** shows each instalment's interest and principal, and marks the instalment from which principal is the larger part. **By tenure** and **By rate** show the EMI for other tenures and rates with this loan marked. Each chart has a sentence saying what it shows, values you can read by pointing, tapping or with the arrow keys, and axis amounts in lakh and crore (or thousands and millions), in your digits. The words are in English for now.

## [3.1.0] - 2026-12-14

### Added
- **Graph mode**, after Scientific. Type up to three curves in x with the scientific keys (Rand becomes x) and they're drawn as you type. Drag to move, pinch or scroll to zoom, double-tap to go back. Roots, highest and lowest points, the y-axis crossing and where curves meet are marked and read out under the sum; tap a curve to read a point, which snaps to those marks. A table of values lists the curves at the axis labels. Curves break at gaps (1 ÷ x at 0, tan 90°) rather than being joined across them, every value is shown only to the digits that are known, and trig curves count the x-axis in degrees or in fractions of π. The calculator's own sum is kept while you draw. Curves and the view are kept between visits. Each theme has its own three curve colours.

## [3.0.1] - 2026-12-14

### Changed
- Desktop browsers now use the whole window, as tablets do: a wide window gets the sideways layout (numbers on the left, keypad on the right; Finance, Agri and Appraise in two columns), and a tall one the upright tablet layout. Only a window as narrow as a phone keeps the framed phone look. With a mouse, keys stop at 128px tall, so a big monitor doesn't get giant keys.

### Fixed
- Finding the tenure with an EMI rounded down from the bank's figure gave an extra month: ₹1 lakh at 12% with an EMI of ₹8,884.87 (the exact one is ₹8,884.88) said "13 months, last EMI ₹0.11". An EMI up to a rupee short now keeps the tenure and makes the last EMI a little more, as banks do.

## [3.0.0] - 2026-12-14

### Changed
- Appraise is rebuilt around the way an agri credit note works out financial eligibility: A (FOIR on the income considered), B (existing obligations, loan by loan: 12 EMIs or what is left, an OD at its limit × rate, a loan closing with this one at 0, or a figure you type), C (a year's servicing of the proposed cash credit or term loan), D = B + C, the FOIR assessment and A − B. The limit is the lower of what FOIR and the security allow. Excel export and import follow the same layout. Appraise is in English only for now.

### Removed
- Appraise's earlier loan-against-property estimate (crop income against district yields, age limit, stress test, options table) and its translations. Files saved from it cannot be opened in the new Appraise.

### Fixed
- Appraise: with the agri limit's interest rate cleared in the bank norms, its interest no longer drops out of FOIR without notice; the rate is asked for (0 if it is interest-free).

## [2.7.1] - 2026-12-12

### Fixed
- Appraise: a crop with neither a cost nor an SoF is now asked for, instead of counting its whole sale value as income.
- Appraise: the ₹2 lakh collateral-free test now counts the other KCC limit, as well as the other agri loans.
- Appraise: an other KCC limit with no interest rate is now asked for, instead of counting no interest (type 0 if it is interest-free).
- Appraise: the income needed to reach the amount asked now says how much of it must be documented when the documented share would otherwise fall short.
- Appraise: numbers too long to mean anything are refused, instead of showing ₹ Infinity.
- Appraise: the case reference refuses 8 or more digits whatever separates them (1234/5678 as well as 1234 5678).
- Appraise: switching language now restores every label; before, labels could stay in the previous language.
- Appraise: wrong-script and wrong-word translations fixed in Hindi (distress value, maturity), Gujarati, Kannada and Malayalam.

### Changed
- Appraise: the farm land warning now says SARFAESI does not apply to agricultural land, and that whether it applies turns on the land's actual use, with legal advice on enforcement; it no longer names one recovery route.

## [2.7.0] - 2026-12-11

### Added
- Finance: calculate a person's age in completed years, months and days between a date of birth and an as-of date, with a **Use today** button; the existing loan-maturity age calculation remains available in the same tab.
- Date boxes in the age calculator now use the same metallic scroll wheels as the other calculator inputs.
- Date boxes hide the browser calendar icon so only the app's metallic scroll control is shown.
- Amount in words is now localized in all 12 Indian languages.
- Appraise mode names and major form/result labels now follow the selected vernacular language.

### Changed
- Restored the established rounded, softly dimensional calculator style, with native-first shared typography and evenly balanced form fields.

### Fixed
- Appraise: the extra income needed to reach the amount asked now counts each part of the income at its own FOIR (documented, assessed, the higher band and the cap). It was worked out at the assessed FOIR alone, so it asked for too much when a documented FOIR was set: ₹1,25,000 instead of ₹1,01,000 in the worked case.
- Appraise: when the shares allowed in a mix add to under 100% for the kinds of property in the case, no mix can meet them, and the collateral counts as nil. This is now flagged, with a prompt to check the norms.

## [2.6.0] - 2026-12-05

### Added
- Appraise: export a case to Excel (.xlsx), with a Summary sheet to share, the Case to import later, and the Norms the answer used; and import it back to reopen the case, worked out again. If the file's norms differ from yours, you choose which to use. Written and read in the app, offline: nothing is sent anywhere.
- Appraise: a case reference of your own. One that looks like an account, mobile or loan file number is refused.
- Appraise: the answer stays at the foot of the screen while the form is filled in; tap it to see the whole answer.

### Changed
- Appraise: a simpler screen for everyday use. Three plain buttons at the top (New case, Open file, Export to Excel); all the bank's norms in one box that folds away once set; crops 2 and 3 and properties 2 and 3 added only when needed. New case asks before it clears a case.
- Appraise: the customer's date of birth is gone. An optional age in years takes its place, and a loan that ends past the age your bank sets is flagged for a caveat instead of having its tenure cut.

## [2.5.0] - 2026-12-05

### Added
- Appraise: documented and assessed income. Type how much of the income is documented; with a FOIR for documented income set, each part is taken at its own FOIR, up to an optional highest for both together, and a higher band of documented income can have its own FOIR.
- Appraise: documented income by loan size. Up to three steps of "loans above an amount need at least this share of income documented". The answer says when this limits the loan, and how much income would need to be documented to reach the amount asked.
- Appraise: up to two more properties as collateral, each at the LTV for its kind. In a mix of kinds, a kind can be held to a share of the collateral value. LTVs by kind are now typed together under the norms.

## [2.4.1] - 2026-12-05

### Fixed
- Appraise, which is in English, now shows its figures in 1-2-3 digits whatever the digit setting, so Bengali or Devanagari digits no longer appear inside English sentences. Lakh grouping stays as chosen.

### Changed
- Appraise's opening line reads "An indicative range before a file is appraised".

## [2.4.0] - 2026-12-05

### Added
- **Appraise**, a new mode: an indicative eligibility range for a loan against property to an agri-profile customer, for the credit team to give sales before a file is appraised. Income is built crop by crop, each checked against the district's yield, with dairy and other income; household spending, EMIs, MFI loans and a KCC come off it. The eligible loan is the lower of what the income can repay (at your FOIR, and after household spending) and the LTV on the property less any existing charge. The lower end takes crops at the district yield and the distress value; the upper end, the figures as declared and the market value. LTV is typed for each kind of property: no bank's norms are built in. It checks the amount asked against FOIR and LTV, cuts the tenure at the age limit, shows how far income can fall before the household runs short and the FOIR after a rate rise, and warns of a high declared yield, unverified income, an estimated value, MFI loans left running, farm land outside SARFAESI, a takeover that costs more a month, and monthly instalments on crop income. **Share** adds the caution that it is not a sanction or an in-principle approval, and the date.
- In Appraise, the **agri limit**: area × scale of finance for each crop, plus 30% for pre and post harvest expenses, raised 10% a year (on the year before) to year 5. Its year 1 interest counts in FOIR, and year 5's in how far income can fall. Up to ₹2 lakh in year 1, no farm land mortgage may cover it, and the answer says so; it also gives the year the limit passes ₹2 lakh and the total exposure. A season with more crop area than land cultivated is flagged. A crop's cost is its SoF when left blank.
- In Appraise, the **longest tenure for this loan**, if typed: the tenure is cut to it, the options table runs a year at a time up to it, and a longer tenure to reach the amount asked is marked as a deviation.
- The agri limit's **years** (5, or 6 for KCCs under RBI's 2026 Directions from 1 January 2027), **crop insurance** on top of year 1, and **other agri loans**: the ₹2 lakh collateral-free test is per borrower, all their agri loans counted.
- In Appraise, **options by tenure** ( the range, instalment, total interest, age at the end and income cushion) and, when the amount asked is too high, **what it would take**: the tenure, closing MFI loans, more income, a higher property value, or the rate, each worked out to fit.

## [2.3.1] - 2026-12-05

### Changed
- What **Share** sends no longer ends with "Worked out on ringcalc" and a link. It is the inputs, the answer and the caution only, so it can go into a note or a message as your own working.

### Fixed
- DSCR years are now repayment years, 12 months each from the end of the moratorium, with the moratorium as its own row. They were counted from the loan's start, so a moratorium that wasn't a whole number of years (6 or 13 months, say) left a last year holding a full instalment but only a month or two of income, and showed a false lowest DSCR (0.36 where the real figure was 1.08). The subvention-ending warning now names the first repayment year without subvention. 450 automated tests.

## [2.3.0] - 2026-12-05

### Added
- A **DSCR** tab in Finance, for a project loan such as one under the Agriculture Infrastructure Fund: a cross-check of a project's own projections, not the appraisal figure. It takes the loan (rate, moratorium with interest paid or added, repayment months, instalments monthly to yearly), the interest subvention (filled in with AIF's 3% on up to ₹2 crore for up to 7 years, editable) and the project (income at full use, running costs as a % of income, fixed costs, use in years 1, 2 and 3 on, the month it starts earning, depreciation, tax). It shows the average and lowest DSCR without subvention, and with it; the use needed every year for a DSCR of 1.00, and for your bank's lowest DSCR if typed in; the years below it; whether the average needed is met; and the instalment. It flags years under your bank's norm, an average met only with subvention, a back-ended project, the drop in DSCR when the subvention ends while the loan runs on, and year 1 assumed at 90% use or more. A year-by-year table folds out beneath. No bank norms are built in: you type yours. **Share** sends the figures typed in, the answer, the warnings and each repayment year's DSCR, ending with "A cross-check of the project's own projections, not the appraisal figure. The bank's approved appraisal is final." In English in every language, as an underwriter's tool. 449 automated tests.

### Changed
- What **Share** sends now ends with a caution, in the chosen language: for Finance, "For reference only. Not a loan offer. The bank's sanction letter and Key Fact Statement (KFS) are final."; for Agri, "For reference only. The land record is the official area." A shared figure travels without the note on screen, and a forwarded EMI could otherwise read as a quote. In the ten languages a speaker hasn't checked yet, the English follows.

## [2.2.1] - 2026-12-04

Fixes from an outside review of 2.2.0: a wrong answer with the decimal comma, a heavy scroll wheel, readability in five themes, and smaller slips in Finance, Agri and the translations. 436 automated tests, up from 417.

### Added
- A [guide](docs/GUIDE.md) to every feature, in plain words with pictures, linked from the README.
- GST answers show the CGST and SGST halves, for a bill within one state.

### Changed
- An EMI is worked out to the paisa, as banks charge it, and the last instalment settles what's left. Total interest and total payable are now the sum of the instalments actually paid, so they match the repayment schedule; when the last instalment differs by 50 paise or more, it is shown.
- The scroll wheel builds only the rows near the band, about 25 a drum, instead of every row: the days drum used to build 3,651. It opens at once on a small phone, and the drums now reach as far as the boxes allow: rates to 100%, tenures to 100 years, days to 36,500, loans to ₹999 crore, land to 99,999.99.
- For a quarterly, half-yearly or yearly EMI, the tenure wheel turns its months in steps of 3, 6 or 12, so every position is a whole number of instalments.
- Wheel buttons in the three-box rows, the Finance tabs, the choice chips and Repayment schedule are larger, for an easier tap.

### Fixed
- With **Decimal comma** on, a rate typed or saved as 8.5 was read as 85, and 0.5 as 5. A lone dot is now a decimal point; dots count as grouping only where grouping goes (1.234.567). Turning the setting on or off rewrites the filled boxes in the new style, keeping their values.
- 5 ÷ −0 gave 5 instead of "Can't divide by 0", and (−0)^−1 gave −1: a typed −0 was mistaken for a minus still waiting for its number.
- Small text that was hard to read now meets WCAG AA contrast: the Share button in Midnight, Neon and Candy, error messages in Candy, the 2nd and Deg keys in Midnight, Ocean, Candy and Paper, sheet buttons in Candy, and the small English beneath translated words.
- An installed app that met a server error (during a deploy, say) showed the error page; it now opens from its saved copy, and shows the error only when it has none.
- Agri weights could read "0 maund 40 seer"; seer now carries into the maund.
- Picking a To date before the From date in Interest left the old day count in place. It now empties the days and says the end date should be on or after the start date, in every language.
- Interest and GST accepted an amount of 0.
- Marathi, Urdu and Assamese showed {1} and {0} in some Agri phrases instead of the digits.
- Urdu's Agri direction arrows pointed the wrong way for right-to-left text.
- "1 months" in the Age basis, "One Paise" in English amount words, and "एक रुपये … एक पैसे" in Hindi now read "1 month", "One Paisa" and "एक रुपया … एक पैसा".
- Reopening the app in Finance or Agri briefly showed Basic first.
- Screen readers now hear the wheel's combined value (₹5,50,000 and its words) as it turns, and the wheel sheet is marked with the Finance or Agri language.
- The Twitter card described the app as it was in 1.0, and the install manifest had no stable id.

## [2.2.0] - 2026-12-04

Number boxes can be turned like a dial as well as typed in, the digits choice sits beside Mode in every language, and EMI answers come with a repayment schedule and a Share button. 417 automated tests, up from 396.

### Added
- A scroll wheel for every number box in Finance and Agri. Tap the wheel button inside a box and turn drums to the value, as on an iPhone. The drums are polished metal in a brushed frame, with knurled ridges down both edges and a groove between rows that turn with them, under a glass lens with accent marks at either end, and the metal takes a hint of the theme's accent: copper in Paper, rose gold in Candy, blue titanium in Midnight; the box and the answer follow as they turn, and typing still works as before. Each box gets drums that suit it: money in crore, lakh and thousand; rates in whole and hundredths; tenures in years and months; days; GST at the usual rates; land, weight and yield to two decimals. A part a wheel can't show, such as paise, is kept. The drums use the chosen digits and language, tick on phones that can, and turn with the arrow keys too. Date boxes keep the phone's own date picker.
- A digits choice in the top bar, joined to the Mode picker in one capsule (Basic ▾ | 123 १२३): 123 and an Indian language's own digits, side by side, with the one in use tinted like the chosen tab in Finance and Agri. It shows in every language, English included. In English it offers the digits of the phone's Indian language (Hindi's if it has none), and choosing them switches the app to that language; choosing 123 again goes back to English. In a language chosen in Settings, 123 keeps the language and only changes the digits. In the Paper theme the chosen side is burnt orange, the theme's accent.
- A repayment schedule under every EMI, loan amount and tenure answer. Tap **Repayment schedule** to see each instalment's interest and principal and the balance left after it, monthly, quarterly, half-yearly or yearly. The last row is whatever clears the loan, so the balance ends at 0. From 10 lakh up it shows whole rupees, so all four columns fit a phone.
- A **Share** button on every Finance and Agri answer. On a phone it opens the share sheet, so the figures go straight to WhatsApp, SMS or email; elsewhere it copies them. The text lists what was typed in, then the answer and its details, in the chosen language and digits, with a link to the app.

### Changed
- Finance and Agri fill the screen: the answer card takes the room below the boxes, with the answer at its foot like the display in Basic, instead of leaving a large blank space at the bottom.
- Scroll bars are slim and rounded, in the theme's metal, with no arrow buttons, instead of the browser's grey ones.
- The digits button in the top bar is gone; the choice beside Mode replaces it. It only appeared once an Indian language was chosen in Settings, and showed only the digits in use, so few people found it or knew what a tap would do.
- The service worker is now `offline.js` instead of `sw.js`. Amplify's CDN kept sending browsers its first copy of `sw.js`, so a browser checking for an update could be handed the very first worker and taken back to the very first version of the app. The new name has no old copies. `sw.js` stays, and only hands over to `offline.js`, for any browser still registered under the old name. Browsers now also check for a new worker without going through their own cache.

### Fixed
- Long amounts beside a result, such as a total interest in crores, could break after the ₹ sign.
- In the light themes (Candy and Paper), on a computer or phone set to dark mode, the Mode list and the other drop-down lists opened dark with dark text, so only the highlighted choice could be read. Lists and date pickers now follow the theme's light or dark look.
- After a deploy, people who had used the app before saw the previous version the first time they opened it, and the new one only from the next time. The browser's own cache was allowed to answer with its old copy while it fetched the new one. The app's page is now always checked with the server first; when nothing has changed that's a quick "not modified" answer, not a new download.
- In the loan amount calculator, a local name hid the helper that shows digits in the chosen script. Nothing used it there yet; it's renamed so a later change can't trip on it.

## [2.1.0] - 2026-12-04

The Finance mode and the calculator's messages now speak the chosen language, as the Agri mode does. 396 automated tests, up from 384.

### Added
- A digits switch in the top bar, beside Settings, for any language but English. It shows the digits in use (123 or the language's own, such as ১২৩) and one tap swaps them. The Native digits switch in Settings still works and stays in step.
- Finance in all 12 Indian languages: the tabs, every label and button, the answers, the rows beneath them and the error messages. Digits inside phrases follow the digit choice, and dates use the language's month names. As in Agri, Hindi and Bengali stand alone and the other ten carry the English in small type beneath, until a speaker has checked them. Urdu reads right to left.
- The calculator's messages (Can't divide by 0, Not defined, Number too large) in the language, with the English after them where not yet checked.

### Not changed
- Scientific keys (sin, cos, log, ln, π) stay in standard notation, as Indian-language school books print them.
- The Settings and History sheets are still in English.

## [2.0.0] - 2026-12-04

ringcalc becomes a calculator for Indian agri lending and land, in Indian languages. Major version, as six digit sets are removed. 384 automated tests, up from 360.

### Added
- A Language setting: English, Hindi, Bengali, Marathi, Telugu, Tamil, Gujarati, Urdu, Kannada, Odia, Malayalam, Punjabi and Assamese. It sets the mode names, the Agri screen and the words for lakh and crore, and every Indian language groups in lakhs. A Native digits switch shows the language's own digits instead of Western ones, so a language no longer needs its digits.
- The Agri mode in every one of those languages. Hindi and Bengali stand alone; the others, not yet checked by a speaker, carry the English in small type beneath each word. Urdu reads right to left.
- On a first visit, a phone set to one of these languages starts in it, with Western digits.

### Changed
- Amount in words follows the language (Hindi or Bengali), not the digits.
- The app's description now says what it is for.

### Removed
- The Eastern Arabic, Chinese, Thai, Burmese, Khmer and Lao digit sets. A browser that had one of them chosen opens in English with Western digits. One that had an Indian script (or Persian / Urdu digits) opens in that language with its digits, as before.

## [1.7.0] - 2026-12-04

Harvest-matched instalments, age at maturity, and weight and yield. 360 automated tests, up from 333.

### Added
- EMI instalments every month, quarter, half-year or year, as tractor and crop loans often fall due with the harvest. The rate for each instalment is the yearly rate split evenly (a half-year at 10% a year is 5%), and the screen shows it. Finding a loan amount or a tenure works the same way.
- An Age tab in Finance: from a date of birth, a loan start (today if left blank) and a tenure, the age at the last instalment. Calendar arithmetic only; no age limit is built in.
- Weight and Yield in the Agri mode (Land until now). Weight converts kg, quintal and tonne, and maund and seer when you give your area's maund in kg. Yield converts per acre, per hectare and per bigha (or kanal) of the region chosen, in kg, quintal, tonne or maund.

### Changed
- The Land mode is now called Agri, with Area, Weight and Yield tabs. Area works as before.

## [1.6.0] - 2026-12-04

Uttar Pradesh and Rajasthan in Land mode. 333 automated tests, up from 328.

### Added
- Land presets for Uttar Pradesh (pucca bigha) and Rajasthan (pucca and kachha bigha), in bigha, biswa and biswansi. UP's kachcha bigha is quoted differently from place to place, so it stays with Custom.

## [1.5.0] - 2026-12-04

A Land mode for local land units. 328 automated tests, up from 309.

### Added
- A Land mode that converts local land units to acres and decimals and back, with the answer also in hectares, square feet and square metres. Regions built in: West Bengal; Jharkhand, Bengal measure; Bihar and Jharkhand, Patna chain; Assam; Punjab and Haryana (kanal, marla); Maharashtra, Karnataka and Telangana (guntha); Kerala and Tamil Nadu (cent). A Custom region takes your own bigha size, katha per bigha and chatak per katha, because these units differ from place to place. The sizes used are always shown on screen, and the screen says the land record is the official area.

### Changed
- The mode is now chosen from a dropdown (Basic, Scientific, Finance, Land) instead of side-by-side switch buttons, which had no room for a fourth. Its names follow the chosen script, as before, and M still moves to the next mode.

## [1.4.0] - 2026-12-04

A Finance mode for everyday loan arithmetic. 309 automated tests, up from 287.

### Added
- A Finance mode beside Basic and Scientific, with four calculators: EMI (or, from an EMI, the loan amount or the tenure, with a smaller last EMI shown), flat to reducing rate and back, interest for a number of days or between two dates (simple, 365-day year), and adding or taking out GST at any rate you type. Amounts follow the digit set, lakh grouping and Amount in words; what you type is kept between visits. Only arithmetic is built in, no bank or government rules, and the screen says it is for personal reference, not official figures.

## [1.3.0] - 2026-12-04

Fixes for wrong answers found in a code review, amounts written out as on a cheque, Indian phones starting with lakhs and crores, and the version shown in Settings. 287 automated tests, up from 173.

### Added
- An Amount in words setting writes answers out in rupees, as on a cheque: Rupees Twelve Lakh Seventy-Five Thousand Only. It uses Hindi with Devanagari digits (बारह लाख पचहत्तर हज़ार रुपये मात्र) and Bengali with Bengali digits (বারো লাখ পঁচাত্তর হাজার টাকা মাত্র), to the paisa, up to 99,99,999 crore. Off unless switched on.
- Settings shows which version of the app is running, such as "ringcalc 1.2.0 · build 21", so an out-of-date copy on a phone is easy to spot.
- The Basic / Scientific switch is in the language of the chosen digit set: Hindi, Bengali, Gujarati, Punjabi, Telugu, Kannada, Odia, Malayalam, Tamil, Arabic, Persian, Chinese and Thai. Burmese, Khmer and Lao keep English for now.
- Arrow keys move the choice in the Basic/Scientific switch and the numerals list, and Tab stops only on the chosen one.
- Tests for the service worker, the keyboard, screen reader output and damaged saved history, and for every fix in this release. 287 tests, up from 173.

### Changed
- Lakhs and crores grouping is on from the first visit on a phone set to an Indian region (en-IN, hi-IN, bn-IN and so on). A choice made in Settings still wins.
- The comma key on a keyboard is the decimal point only with the decimal comma setting. Before, 1,500 + 2,500 typed with thousands commas came to 4.
- Minus after × or ÷ now starts a negative number, as it already did after a power: 3 × −5 is −15. Pressing another operator after it still changes your mind: 3 × − + 2 is 5.
- ± works on brackets and functions: sin(30) then ± is −sin(30).
- Screen readers can read the sum and the live answer on the display, not only the answer after =.
- In the Sunset and Ocean themes the + − × ÷ symbols are dark, and in Candy and Paper the grey text is darker, so all of them meet the WCAG AA contrast minimums. The tape's sums are no longer faded further.
- The Basic/Scientific switch has a taller touch area.

### Fixed
- Answers smaller than 0.000001 turned huge when you carried on from them: 1 ÷ 10,000,000 = then + 1 gave 10,000,001, because the minus in 1e−7 was taken off. Ans, history and copy were affected too.
- A minus with nothing after it counted as 0: 5 × − = gave 0, and 5 ÷ − said "Can't divide by 0" before the number was typed. It is now left out until a number follows.
- Factorial said "Not defined" for sums that show a whole number but carry floating-point noise, such as ((0.1 + 0.2) × 10)!. It now gives 6.
- A minus in front of a bracket, a function, π, e or Ans was taken as −0, so −(2 + 3), −sin(30) and −π all came to 0, and 2^−(1 + 2) to 1. They now give −5, −0.5, −3.14159265359 and 0.125.
- Numbers over about 10 billion lost their decimals: 123,456,789,012 + 0.45 showed 123,456,789,012. Big numbers now keep up to 15 significant digits.
- (−8)^(1 ÷ 3) said "Not defined"; odd roots of negative numbers now work with ^ as they did with ʸ√, so it is −2. 0^−1 now says "Can't divide by 0".
- = on a number on its own did nothing: the next digit joined onto it (5 = 3 made 53), Ans didn't change, Roman numerals didn't show and screen readers heard nothing.
- A digit after Ans, MR or Rand joined onto the recalled number (MR of 5, then 2, made 52). It now multiplies, as after π. ± on a negative recalled number now works too.
- In degrees, whole turns come off before sin, cos and tan, so sin 36,000,000° is exactly 0 and tan 90° stays "Not defined" however many turns are added. In radians, a tiny angle keeps its tiny sine instead of becoming 0.
- Enter on a button reached with Tab worked out the sum instead of pressing the button, so keyboard users couldn't open History or Settings. After clicking a key, Enter still means =.
- With History or Settings open, Tab moved onto the keys behind the sheet.
- The same answer twice in a row (2 + 3, then 1 + 4) was only announced once by screen readers. Number words in an Indian script are now read in that script's language.
- With 30 sums in history, the tape could stop updating when answers repeated.
- A damaged history entry saved in the browser could stop the app starting. Saved history is now checked when it loads.
- Ctrl+C didn't copy with Caps Lock on, and P and E didn't type π and e.
- Holding ⌫ cleared everything even after sliding your finger off it.
- On a short landscape screen a very long sum ran under the DEG and M tags; its first lines now fade out instead. The M tag no longer overlaps DEG in wider fonts.
- Fitting the number to the display took up to 45 layout passes per key press; it now takes about 6.
- More animations stop when the system asks for reduced motion.
- On a weak connection, the installed app could sit on a blank screen until the network gave up, which can take a minute or more. It now waits 3 seconds at most, then opens from the copy saved on the phone, and the network's answer still updates that copy for next time. Saved fonts and icons are used straight away instead of waiting on the network, and refreshed in the background.
- Offline, an icon that wasn't saved came back as the app's page. The home screen and maskable icons are now saved too, a redirect (such as a Wi-Fi sign-in page) is never saved over the app, and links with ?tags no longer each save another copy of the page.
- The offline support now also runs on localhost, so `npm start` tests it.
- A new version of the service worker deleted every other offline cache on the site, not only ringcalc's older ones. On GitHub Pages the site is shared with other projects, so it could delete their offline copies too. It now removes only caches named `calculator-…`.
- After a deploy, https://ringcalc.amplify.app/ could keep showing the very first version of the app. Amplify's CDN held on to an old copy of the home address for browsers, while /index.html came back current. The service worker now fetches index.html whenever the home address is opened, so after one visit the app is always the current version.

## [1.2.0] - 2026-12-03

Numbers made for India and the rest of the world, layouts made for every screen, and a round of maths and display fixes. 173 automated tests, up from 75.

### Added
- Memory keys (MC, M+, M−, MR) in Scientific mode, with an M on the display while memory holds a number. Memory is kept between visits.
- A decimal comma setting, which shows 1.234,5 instead of 1,234.5. Copied answers use the comma too.
- A lakhs and crores setting, which groups Western digits as 12,34,567 instead of 1,234,567. Indian scripts already grouped this way.
- Big numbers in words under the answer, such as 12.75 crore or 127.5 million, from 1 lakh or 1 million up. They appear while you type too, use lakhs and crores when that setting is on (or with an Indian script), show ≈ when rounded, and are read out by screen readers. A setting turns them off. With an Indian script the words are in that script's main language: Hindi (करोड़), Bengali, Gujarati, Punjabi, Kannada, Odia, Malayalam, Tamil and Telugu, including Telugu's plural forms.
- A fallback copy of the site on GitHub Pages, https://sjsaha2022.github.io/ringcalc/, published automatically when the app changes and its tests pass.
- Tests that check the app only uses relative paths.
- Tablet layouts. On iPads and Android tablets the calculator fills the screen instead of showing a small phone-sized frame: wide keys upright, and the two-column layout sideways, with larger keys, numbers and toolbar. They apply to touch screens only, so desktop browsers keep the framed look.
- A tape of recent sums above the number in landscape and on upright tablets, newest at the bottom, fading out towards the top. Tap one to use its answer again. It only uses spare room, so it steps aside when the scientific keys need the space.
- A strict Content Security Policy: only the page's own scripts and styles can run, so injected code is blocked. `npm run csp` updates it, and the tests fail if it's out of date.

### Changed
- The service worker and manifest use relative paths, so the app works in a folder as well as at a site's root.
- The page names https://ringcalc.amplify.app as its main address, so search engines treat the GitHub Pages copy as a mirror.
- Amplify deploys run the tests first, and a failing test stops the deploy.
- Pushing to `main` deploys production on Amplify automatically; other branches and pull requests deploy to preview.
- A minus sign in front of a number now applies after powers, factorials and x², as in maths books: −2² is −4, and (−2)² is 4. A negative answer, Ans or memory value is kept in brackets when you carry on with it, so −3 then x² is still 9.

### Fixed
- Commas in big numbers on the display were cut off at the bottom, so 1,234 could look like 1.234.
- The + − × ÷ and = keys sat a few pixels below the middle of their buttons. They are now drawn as icons, centred exactly whatever the font.
- Answers too big to hold exactly (over 15 digits) showed digits that looked exact but weren't: 99,999,999² showed …000 instead of …001. They are now shown as 9.9999998e15.
- Answers with 13 to 15 digits lost their last digits: 1,234,567,890,123 + 1 showed 1,234,567,890,120.
- Pressing minus after xʸ replaced the power instead of starting a negative one, so 2^−2 worked out as 2 − 2.
- −8^(1÷3) said "Not defined" instead of giving −2.
- In Scientific mode on iPhones, and on short or zoomed screens, the top of the display could be cut off: the number shrank to fit the width but not the height. It now fits both, and refits whenever the display changes size, such as when the scientific keys slide open.
- In landscape, keys were stretched into wide ovals (1.34 times wider than tall on a phone). Their size now comes from the screen's height, and they keep their portrait shape, at most a little wider than tall, on every phone and tablet.
- In the Paper theme on iPhones, the bottom of the big number was cut off, so 0 looked like ∩. The line had a fixed height that suited Inter but not Iowan Old Style, the serif font iPhones use for Paper. The line now takes its height from the font, and is never squeezed when space is short.

## [1.1.0] - 2026-12-03

This release is about the project around the app: everything a public open-source repository needs. The calculator itself is unchanged.

### Added
- This changelog.
- A contributing guide.
- Issue forms for bug reports and feature ideas.
- A pull request template with a checklist.
- A code of conduct (Contributor Covenant 2.1).
- A security policy, with private vulnerability reporting through GitHub.
- Dependabot, to keep the GitHub Actions the tests use up to date.

### Changed
- The test workflow uses `actions/checkout` v7 and `actions/setup-node` v6.

## [1.0.0] - 2026-12-03

The first release, live at https://ringcalc.amplify.app.

### Added
- **Basic and Scientific modes.** Basic is the default. Scientific adds brackets, powers and roots, trig in degrees or radians, logs, factorials, π, e, Ans and Rand.
- **A readable display.** The whole sum shows as you type, with a live answer underneath. It follows the order of operations, closes brackets for you, and `50 + 10%` gives 55.
- **Clear error messages:** "Can't divide by 0", "Not defined" and "Number too large".
- **History** of your last 30 sums.
- **Seven themes:** Midnight, Sunset, Neon Arcade, Deep Ocean, Forest, Candy and Paper.
- **17 digit sets**, each with its usual grouping, and Roman numerals for whole-number answers.
- **Phone gestures:** swipe the display to delete, and hold ⌫ to clear everything.
- **A two-column layout** for phones held sideways and short windows.
- **Keyboard support**, with shortcuts for history (`H`), themes (`T`) and mode (`M`).
- **Offline support and install to home screen**, through a service worker and web app manifest.
- **Link previews** with a share image for chat apps and social sites.
- **75 automated tests**, run by GitHub Actions on Node 20 and 22.
- **Project files:** an MIT licence and a README with status badges.

[Unreleased]: https://github.com/sjsaha2022/ringcalc/compare/v2.3.1...HEAD
[2.3.1]: https://github.com/sjsaha2022/ringcalc/compare/v2.3.0...v2.3.1
[2.3.0]: https://github.com/sjsaha2022/ringcalc/compare/v2.2.1...v2.3.0
[2.2.1]: https://github.com/sjsaha2022/ringcalc/compare/v2.2.0...v2.2.1
[2.2.0]: https://github.com/sjsaha2022/ringcalc/compare/v2.1.0...v2.2.0
[2.1.0]: https://github.com/sjsaha2022/ringcalc/compare/v2.0.0...v2.1.0
[2.0.0]: https://github.com/sjsaha2022/ringcalc/compare/v1.7.0...v2.0.0
[1.7.0]: https://github.com/sjsaha2022/ringcalc/compare/v1.6.0...v1.7.0
[1.6.0]: https://github.com/sjsaha2022/ringcalc/compare/v1.5.0...v1.6.0
[1.5.0]: https://github.com/sjsaha2022/ringcalc/compare/v1.4.0...v1.5.0
[1.4.0]: https://github.com/sjsaha2022/ringcalc/compare/v1.3.0...v1.4.0
[1.3.0]: https://github.com/sjsaha2022/ringcalc/compare/v1.2.0...v1.3.0
[1.2.0]: https://github.com/sjsaha2022/ringcalc/compare/v1.1.0...v1.2.0
[1.1.0]: https://github.com/sjsaha2022/ringcalc/compare/v1.0.0...v1.1.0
[1.0.0]: https://github.com/sjsaha2022/ringcalc/releases/tag/v1.0.0
