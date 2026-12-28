# ringcalc

[![Tests](https://github.com/sjsaha2022/ringcalc/actions/workflows/test.yml/badge.svg?branch=main)](https://github.com/sjsaha2022/ringcalc/actions/workflows/test.yml)
[![MIT License](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

A calculator for Indian agri lending and land, in English and 12 Indian languages. It runs in the browser, works offline and installs to your phone's or tablet's home screen.

Built for the arithmetic around crop, tractor and livelihood loans: EMIs that fall due with the harvest, local land units, crop weights and yields, amounts in lakh and crore. It holds no bank or government rules, only arithmetic, and is for personal reference, not official figures.

A personal hobby project, maintained in spare time.

**Live:** https://ringcalc.amplify.app (fallback copy: https://sjsaha2022.github.io/ringcalc/)

**New to ringcalc?** Read the [guide](docs/GUIDE.md): how to do sums, work out a loan, convert land and more, with pictures.

![ringcalc share image](public/og.png)

## Features

- **Convert mode.** Length, area, weight, temperature, volume, speed, time, data, fuel, power, energy, pressure, angle and force, up to 8 units at once as you type, with gaj, bigha, quintal and tola beside the usual ones.
- **Currency mode.** Converts between up to 8 currencies at once as you type, at daily mid-market rates with their date shown, with 1 and 3-month trends. The last rates work offline. Rates come from [Exchange Rate API](https://www.exchangerate-api.com), with [currency-api](https://github.com/fawazahmed0/exchange-api) as the fallback, and as a check on any rate that jumps, and [Frankfurter](https://frankfurter.dev) for trends; amounts and chosen currencies are never sent.
- **Basic, Scientific, Graph, Currency, Convert, Finance, Agri and Appraise modes,** chosen from a dropdown. Basic is the default. Scientific adds brackets, powers and roots, trig in degrees or radians, logs, factorials, π, e, Ans and Rand. **Graph** draws up to three curves as you type them (y = f(x), equations in x and y such as x² + y² = 25, and polar curves r = f(θ), with sliders for a, b and c), on a canvas you can drag, pinch and scroll. It marks roots, highest and lowest points, where it crosses the y-axis and where curves meet, each worked out to the digits the graph can be sure of. It breaks at gaps rather than joining across them (1 ÷ x, tan 90°), reads any point as you trace it, and gives a table of values. Finance works out an EMI (monthly, quarterly, half-yearly or yearly), a loan amount or a tenure, the age at the last instalment, converts flat rates to reducing ones and back, finds interest for a number of days, adds or takes out GST, and checks a project loan's **DSCR** (for the Agriculture Infrastructure Fund, say) with and without interest subvention, year by year, as a cross-check of the project's projections. EMI answers come with a chart (the balance over the tenure, interest against principal, and the EMI for other tenures and rates, each with a sentence saying what it shows) and a repayment schedule, and every Finance and Agri answer has a **Share** button that sends what was typed and the answer to WhatsApp or any other app. Every number box can be typed in or set with a **scroll wheel**, drums turned as on an iPhone: crore, lakh and thousand for money, years and months for a tenure. It holds no bank rules, only arithmetic; the one scheme term it knows, AIF's subvention, is filled in for you to check and change. It is for personal reference, not official figures. Agri converts weights (kg, quintal, tonne, and maund at your area's size), yields per acre, hectare or bigha, and land: bigha, katha, chatak, kanal, marla, guntha and cent to acres, decimals and hectares and back, for several states or with your own area's bigha size; the land record stays the official area. **Appraise** works out an agri case's financial eligibility the way a credit note sets it out: A, FOIR on the income being considered; B, the existing obligations from the bureau report, loan by loan; C, a year's servicing of the proposed cash credit or term loan; D = B + C, the FOIR assessment, and A − B, the room left. The limit is the lower of what FOIR and the security allow, at the LTV you set for each kind of property. The case exports to Excel in the same layout. It is not a sanction.
- **Memory keys** in Scientific mode: M+ and M− work out the sum and add it to memory or take it away, MR recalls it and MC clears it. An M on the display shows when something's stored, and memory is kept between visits.
- **Sums you can read.** It shows the whole sum as you type, with a live answer underneath. Order of operations is followed, brackets close themselves, and `50 + 10%` gives 55.
- **Clear errors.** It says "Can't divide by 0", "Not defined" or "Number too large" instead of showing `NaN`.
- **History.** It keeps your last 30 sums.
- **Seven themes:** Midnight, Sunset, Neon Arcade, Deep Ocean, Forest, Candy and Paper.
- **English and 12 Indian languages:** Hindi, Bengali, Marathi, Telugu, Tamil, Gujarati, Urdu, Kannada, Odia, Malayalam, Punjabi and Assamese. The language sets the mode names, the Agri screen (right to left for Urdu) and the words for lakh and crore; **Native digits** shows the language's own digits (१२,३४,५६७) instead of Western ones. The top bar has the same choice beside the Mode picker, **123 | १२३**, one tap away in any language: from English it switches to your phone's Indian language, and 123 brings you back. Hindi and Bengali are shown alone; in the other languages, which a speaker hasn't checked yet, the Agri screen keeps the English in small type beneath each word. You can also show whole-number answers as Roman numerals, use a **decimal comma** (1.234,5) as in much of Europe and Latin America, or group Western digits in **lakhs and crores** (12,34,567).
- **Big numbers in words**, so you don't have to count zeros: 12,75,00,000 shows **12.75 crore** underneath, or 127,500,000 shows **127.5 million**. It works while you type, too, so a missing zero is easy to spot. In an Indian language the unit is in that language: **12.75 करोड़**, **১২.৭৫ কোটি**, **௧௨.௭௫ கோடி**.
- **Amounts in words**, as on a cheque, when you switch it on: 12,75,000 shows **Rupees Twelve Lakh Seventy-Five Thousand Only**, to the paisa. In Hindi (**बारह लाख पचहत्तर हज़ार रुपये मात्र**) and Bengali (**বারো লাখ পঁচাত্তর হাজার টাকা মাত্র**) when chosen as the language, and in English otherwise.
- **Made for phones.** Swipe the display to delete, hold ⌫ to clear everything, and turn the phone sideways for a two-column layout, with your recent sums on a tape above the number; tap one to use its answer again.
- **Fits tablets too.** On iPads and Android tablets, from 7 to 13 inches, it fills the screen with bigger keys and numbers, upright or sideways, and in iPad Split View, with the tape of recent sums in the space above the number. In a desktop browser it does the same: a wide window gets the sideways layout, and only a window as narrow as a phone keeps the framed phone look.
- **Keyboard support.** Type sums directly. `Enter` gives the answer, `Esc` clears, `H` opens history, `T` changes theme and `M` switches mode. In Scientific and Graph modes, `( ) ^ ! p e` work too, and in Graph `x` types x.
- **Private.** What you type stays on your device; your settings and history are kept in your own browser. Only Currency mode uses the internet: the rate services see your internet address, as any website does, but never your amounts or chosen currencies.

## How it's built

There's no framework, no build step and no dependencies. The whole app is one HTML file with its CSS and JavaScript inline. The maths uses a small parser of its own; it never runs `eval`. A strict Content Security Policy lets only the page's own scripts and styles run; after editing them, run `npm run csp`.

```
public/              the site, served as-is
  index.html         the app
  offline.js         service worker: network first, cache as the offline fallback
  sw.js              the worker's old name: hands over to offline.js
  manifest.webmanifest
  fonts/             Inter (SIL Open Font License, see Inter-LICENSE.txt)
  og.png, icon-*.png made by tools/make_images.py
tests/               test suite (Node's built-in test runner)
browser-checks/      opens the app in a real browser and checks how it looks and responds
tools/make_images.py draws the share image and app icons
amplify.jsonc        AWS Amplify Gen 3 deploy settings
```

## Run it locally

```bash
npm start
```

Then open http://localhost:5175. Any static file server pointed at `public/` works too.

## Tests

```bash
npm test
```

The test suite needs Node 20 or later and nothing else. It runs the app's own script from `public/index.html` against a small fake page and presses keys the way a person would. It covers sums, percent, errors, editing, scientific functions, digit sets, Roman numerals, what's saved in the browser, the Finance and Agri calculators, repayment schedules, sharing, the scroll wheels and every language's words.

GitHub Actions runs them on Node 20 and 22 for every push to `main` and every pull request (`.github/workflows/test.yml`). Run them before every deploy too.

### Browser checks

The tests above can't see the screen. These open the app in a real browser and check that every control can be seen and touched in every mode, at five phone sizes and in 13 languages, that text is easy to read in all seven themes, that Finance keeps no date of birth or project figures, and that the app opens offline.

```bash
npm ci --prefix browser-checks
npx --prefix browser-checks playwright install chromium
npm run check:browser
```

GitHub Actions runs them on every pull request in Chrome's engine and in Safari's. They need two packages, kept in `browser-checks/`; the app itself still has none.

## Deploy

Deploys happen automatically when you push to GitHub. Each one runs the tests first, and a failing test stops it.

| Push to | Goes to |
| --- | --- |
| `main` | **Production**, https://ringcalc.amplify.app (AWS Amplify Gen 3), and the **fallback copy**, https://sjsaha2022.github.io/ringcalc/ (GitHub Pages) |
| Any other branch, or a pull request | **Preview** on Amplify. Pull requests from forks deploy only after a maintainer authorises them. |

Only `public/` is served. To deploy from your machine instead, run `aws amplifygen3 deploy` from the project folder for preview, or add `-e production` for production.

The link-preview tags in `index.html` use the full production address, so update them if the domain changes. When you change any file the app caches, change `CACHE` in `public/offline.js` as well, so installed copies update.

## Regenerate the images

```bash
uv run --with pillow python -I tools/make_images.py public
```

This redraws `og.png` and the app icons.

## Contributing

Bug reports, ideas and pull requests are welcome. [CONTRIBUTING.md](CONTRIBUTING.md) explains how. Please follow the [code of conduct](CODE_OF_CONDUCT.md). To report a security problem, see [SECURITY.md](SECURITY.md); please don't open a public issue.

## Changelog

[CHANGELOG.md](CHANGELOG.md) lists what changed in each release. Add each change under **Unreleased** as you make it.

## Licence

ringcalc is released under the [MIT License](LICENSE).

The bundled Inter font is not covered by that licence. It keeps its own [SIL Open Font License](public/fonts/Inter-LICENSE.txt).
