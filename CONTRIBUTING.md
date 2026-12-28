# Contributing to ringcalc

Thanks for helping. Bug reports, ideas and pull requests are all welcome.

Everyone taking part is expected to follow the [code of conduct](CODE_OF_CONDUCT.md).

## Reporting a bug

[Open an issue](https://github.com/sjsaha2022/ringcalc/issues/new) and include:

- **The keys you pressed**, in order, for example `5 0 + 1 0 % =`.
- **What you expected**, and **what it showed instead**.
- **Your setup:** browser and device, the mode (Basic, Scientific, Graph, Currency, Convert, Finance, Agri or Appraise), and the angle unit (Deg or Rad) if it's a trig sum.
- A screenshot, if the problem is about how the app looks.

A wrong answer is the most serious kind of bug, so please report any you find, however small.

## Suggesting a feature

Open an issue before writing code, so we can agree it fits. ringcalc tries to stay fast, simple and small, so the questions are: does it help most people, and can it work without making the keypad busier?

## Making a change

You need [Node](https://nodejs.org) 20 or later for the tests and Python 3 for the local server. Nothing needs installing.

```bash
git clone https://github.com/sjsaha2022/ringcalc.git
cd ringcalc
npm start     # serves the app at http://localhost:5175
npm test      # runs the test suite
```

If your change affects how anything looks or responds to touch, run the browser checks too: see [Browser checks](README.md#browser-checks). They are the only part that needs anything installed.

The whole app is `public/index.html`: its CSS, its markup and one script. The README has a map of the other files.

### Ground rules

- **No dependencies and no build step.** The site must keep working when `public/` is served as-is.
- **No `eval` or `new Function`.** Sums go through the app's own parser (`evaluate` in `index.html`).
- **Maths changes need tests.** Add cases to `tests/calc.test.mjs` that press the keys a person would, and check what the display shows. Include the edge cases: zero, negatives, very large numbers and errors.
- **Keep it accessible.** Every button needs a clear label, it must work from the keyboard, and text needs enough contrast in every theme, light ones included.
- **Check it on a phone-sized screen**, upright and sideways, in at least one light and one dark theme.
- **If you edit the `<script>` or `<style>` blocks in `index.html`**, run `npm run csp` to update the Content Security Policy. The page only runs code whose fingerprint is in the policy, and `npm test` fails until it's updated.
- **If you change a file the app caches**, change `CACHE` in `public/offline.js`, so installed copies update, and raise `BUILD` in `public/index.html` to the same number. Settings shows it, so anyone can tell which copy they have. `npm test` fails if the two differ.

### Style

- Two-space indents and semicolons, matching the code around your change.
- Comments explain why, not what.
- Text people read, in the app or the docs, is short and plain, uses British spelling (colour, licence) and never blames the user.

### Before you open a pull request

1. `npm test` passes.
2. Add a line about your change under **Unreleased** in [CHANGELOG.md](CHANGELOG.md).
3. Keep the pull request to one change, and say in its description what it does and how you checked it.

GitHub Actions runs the tests on every pull request. If this is your first contribution, a maintainer approves that run first.

## Licence

By contributing, you agree that your work is released under the project's [MIT License](LICENSE).
