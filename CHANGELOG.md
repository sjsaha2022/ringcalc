# Changelog

All notable changes to ringcalc are recorded here.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow [Semantic Versioning](https://semver.org/spec/v2.0.0.html):

- **Major** (2.0.0): something people relied on works differently or is gone.
- **Minor** (1.1.0): a new feature.
- **Patch** (1.0.1): a fix.

Add each change under **Unreleased** as you make it. When you release, rename that heading to the new version and date, and start a fresh **Unreleased** section above it.

## [Unreleased]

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

[Unreleased]: https://github.com/sjsaha2022/ringcalc/compare/v1.2.0...HEAD
[1.2.0]: https://github.com/sjsaha2022/ringcalc/compare/v1.1.0...v1.2.0
[1.1.0]: https://github.com/sjsaha2022/ringcalc/compare/v1.0.0...v1.1.0
[1.0.0]: https://github.com/sjsaha2022/ringcalc/releases/tag/v1.0.0
