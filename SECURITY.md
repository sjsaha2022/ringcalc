# Security policy

## Supported versions

ringcalc is a website, so everyone runs the latest version: https://ringcalc.amplify.app. Security fixes go into the latest release only.

| Version | Supported |
| ------- | --------- |
| Latest release | Yes |
| Older releases | No |

## Reporting a vulnerability

**Please don't report security problems in a public issue.**

Report them privately through GitHub instead:

1. Open the repository's [Security tab](https://github.com/sjsaha2022/ringcalc/security).
2. Choose **Report a vulnerability**.
3. Describe the problem, how to reproduce it, and what someone could do with it.

Only the maintainer, [@sjsaha2022](https://github.com/sjsaha2022), and you can see the report. You'll need a GitHub account.

## What happens next

ringcalc is maintained by one person in their spare time, so these are aims, not guarantees:

- A reply within **7 days**, saying whether the report is accepted.
- For accepted reports, a fix released as soon as it's ready, with updates along the way.
- Credit in the security advisory and release notes, unless you'd rather not be named.

Please give a fix a reasonable chance to ship before you talk about the problem publicly.

## Scope

ringcalc has no accounts, no server code and no dependencies. Everything it stores stays in the visitor's own browser: history, memory and settings, what is typed into Finance, Agri, Graph, Currency and Convert, and the bank norms (not the cases) typed into Appraise. In Finance, dates of birth and the other Age boxes, and a DSCR project's figures, are never stored: only its norms and subvention terms are. Currency mode downloads exchange rates from three outside services, the only ones the Content Security Policy allows, and treats what they send as data to check, never as markup. Useful reports include:

- Running script in someone's browser through anything ringcalc displays, such as history, pasted input or saved settings.
- Getting the offline cache (service worker) to serve content that isn't ringcalc's.
- Anything in this repository's code or GitHub Actions workflow that could expose or change the project.

**Not covered:**

- **Wrong answers.** These are serious, but they're bugs, not security problems, so please [report them as a bug](https://github.com/sjsaha2022/ringcalc/issues/new/choose).
- **The hosting platform** (AWS Amplify and its network). Report those to [AWS](https://aws.amazon.com/security/vulnerability-reporting/).
- Automated scanner output without a way to exploit it, for example missing headers on their own.
- Attacks that need someone's unlocked device or a malicious browser extension.
