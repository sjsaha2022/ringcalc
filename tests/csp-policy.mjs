// The Content Security Policy for public/index.html, worked out from the page itself.
// Shared by tools/csp.mjs (which writes it) and tests/csp.test.mjs (which checks it).
import { createHash } from 'node:crypto';

const sha256 = text => `'sha256-${createHash('sha256').update(text, 'utf8').digest('base64')}'`;
const blocks = (html, tag) =>
  [...html.matchAll(new RegExp(`<${tag}>([\\s\\S]*?)</${tag}>`, 'g'))].map(m => m[1]);

export function buildPolicy(html) {
  return [
    "default-src 'none'",                                  // anything not listed below is blocked
    `script-src ${blocks(html, 'script').map(sha256).join(' ')}`, // only the page's own scripts
    `style-src ${blocks(html, 'style').map(sha256).join(' ')}`,   // only the page's own styles
    "img-src 'self' data:",                                // icons, and the favicon drawn inline
    "font-src 'self'",                                     // the bundled Inter font
    // The site itself, and Currency mode's rates: two sources of today's, one of past ones
    "connect-src 'self' https://open.er-api.com https://cdn.jsdelivr.net https://api.frankfurter.dev",
    "manifest-src 'self'",
    "worker-src 'self'",                                   // the offline service worker
    "base-uri 'none'",
    "form-action 'none'",
  ].join('; ');
}

// The policy currently in the page, or null if there isn't one
export function readPolicy(html) {
  const m = html.match(/<meta http-equiv="Content-Security-Policy" content="([^"]*)">/);
  return m ? m[1] : null;
}
