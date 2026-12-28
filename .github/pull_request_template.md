## What this changes

<!-- One or two sentences: what's different for someone using ringcalc, and why. -->

Fixes #<!-- issue number, if there is one -->

## How you checked it

<!-- For example: the keys you pressed and what the display showed, the screen sizes you tried, screenshots for anything visual. -->

## Checklist

- [ ] `npm test` passes.
- [ ] Maths changes have new tests in `tests/calc.test.mjs`, including edge cases (zero, negatives, very large numbers, errors).
- [ ] Visual changes are checked on a phone-sized screen, upright and sideways, in a light and a dark theme.
- [ ] Buttons have clear labels and everything works from the keyboard.
- [ ] If a cached file changed, `CACHE` in `public/offline.js` and `BUILD` in `public/index.html` are updated to the same number.
- [ ] If the `<script>` or `<style>` blocks changed, `npm run csp` has been run.
- [ ] There's a line about this change under **Unreleased** in `CHANGELOG.md`.
- [ ] `npm run check:browser` passes, if anything looks or responds differently.
- [ ] No new dependencies, build step or `eval`.

<!-- Not sure about something? Say so here. It's fine to open a draft pull request and ask. -->
