// Writes the Content Security Policy in public/index.html.
//
// The policy allows only the page's own inline <script> and <style> blocks, by their
// SHA-256 fingerprint, so any other script that found its way onto the page won't run.
// Editing either block changes its fingerprint: run `npm run csp` afterwards
// (npm test fails until you do).
//
//   npm run csp            update the policy
//   npm run csp -- --check exit 1 if it is out of date
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { buildPolicy, readPolicy } from '../tests/csp-policy.mjs';

const file = fileURLToPath(new URL('../public/index.html', import.meta.url));
const html = readFileSync(file, 'utf8');
const want = buildPolicy(html);
const have = readPolicy(html);

if (process.argv.includes('--check')) {
  if (have !== want) { console.error('The CSP in public/index.html is out of date: run npm run csp'); process.exit(1); }
  console.log('CSP is up to date');
} else if (have === want) {
  console.log('CSP already up to date');
} else {
  if (have === null) throw new Error('No <meta http-equiv="Content-Security-Policy"> found in public/index.html');
  const tag = /<meta http-equiv="Content-Security-Policy" content="[^"]*">/;
  writeFileSync(file, html.replace(tag, `<meta http-equiv="Content-Security-Policy" content="${want}">`));
  console.log('Updated the CSP in public/index.html:\n' + want.split('; ').join(';\n'));
}
