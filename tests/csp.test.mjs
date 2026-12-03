import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildPolicy, readPolicy } from './csp-policy.mjs';

const html = readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');

test('the page has a Content Security Policy', () => {
  assert.notEqual(readPolicy(html), null);
});

test('the policy matches the page’s scripts and styles (run npm run csp if not)', () => {
  assert.equal(readPolicy(html), buildPolicy(html));
});

test('the policy comes before any script or style, so it covers them', () => {
  const at = html.indexOf('http-equiv="Content-Security-Policy"');
  assert.ok(at > 0 && at < html.indexOf('<script>') && at < html.indexOf('<style>'));
});

test('nothing in the page needs the policy loosened', () => {
  assert.doesNotMatch(html, /\son[a-z]+="/, 'inline event handler (onclick="..." and so on)');
  assert.doesNotMatch(html, /\sstyle="/, 'style attribute');
  assert.doesNotMatch(html, /<script\s[^>]*src=/, 'script loaded from a file');
  assert.doesNotMatch(html, /\beval\(|new Function\(/, 'eval');
});
