# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

The primary audience is not formally established. Inferred from the documented workflows: people in India doing crop, loan, and land calculations on a phone or tablet, for their own reference. That goes for Appraise too: its figures are not official, and it is not meant for a team or for quoting to customers.

## Product Purpose

ringcalc provides practical arithmetic for Indian agri lending and land, including loan instalments, crop and land conversions, and an indicative check of an agri loan's eligibility. Success means getting a useful, understandable calculation on the user's own device, including when offline.

## Positioning

It combines Indian lending and land units with English and 12 Indian-language modes in an installable, offline-capable calculator. It supplies arithmetic, not bank or government rules, and its figures are for personal reference rather than official use.

## Operating Context

The app is used in mobile and tablet browsers, with a desktop layout also supported. People enter figures by typing or scrolling number wheels, review calculations, and may share selected Finance and Agri results. Appraise results are indicative, not a sanction.

## Capabilities and Constraints

- Basic, Scientific, Graph, Currency, Convert, Finance, Agri, and Appraise modes.
- Currency mode alone uses outside services: it downloads whole rate tables, and never sends an amount or a chosen currency.
- English and 12 Indian languages, including right-to-left Urdu, with an option for native digits.
- Seven selectable themes and offline use.
- The app is a dependency-free static PWA; its HTML, CSS, and JavaScript are inline in `public/index.html`.
- User settings and calculation history stay in the browser. Appraise cases are not kept on the phone unless exported.
- Preserve calculation behavior, language support, privacy, offline operation, accessibility, and the strict Content Security Policy.

## Evidence on Hand

- Product capabilities and limitations are documented in `README.md` and `docs/GUIDE.md`.
- The existing UI, language strings, themes, and workflows are in `public/index.html`.
- No external brand, customer, or performance claims are established.

## Product Principles

- Keep everyday calculations quick to find and complete.
- Make numbers and their meaning easy to scan across scripts.
- Preserve user control over local conventions and bank-specific norms.
- Be explicit about indicative results and limitations.
- Keep personal calculations on the user's device.

## Accessibility & Inclusion

Support the documented languages, native digits, Urdu right-to-left layout, responsive phone and tablet use, and keyboard interaction. The inferred audience and any additional accessibility needs remain open for confirmation.
