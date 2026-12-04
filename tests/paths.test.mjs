// The site is served at the root on Amplify and from /ringcalc/ on GitHub Pages,
// so the app must never point at a path that starts with "/".
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const read = f => readFileSync(new URL(`../public/${f}`, import.meta.url), 'utf8');

test('the service worker caches relative paths', () => {
  const sw = read('offline.js');
  const core = sw.match(/const CORE = \[([\s\S]*?)\];/);
  assert.ok(core, 'CORE list not found in offline.js');
  const paths = [...core[1].matchAll(/'([^']*)'/g)].map(m => m[1]);
  assert.ok(paths.length > 0);
  for (const p of paths) assert.ok(!p.startsWith('/'), `offline.js caches "${p}"`);
  for (const p of paths.filter(p => p !== './')) assert.ok(existsSync(new URL(`../public/${p}`, import.meta.url)), `offline.js caches "${p}", which isn't in public/`);
  assert.ok(!/caches\.match\('\//.test(sw), 'offline.js falls back to a root path');
});

test('the manifest starts and scopes the app relative to itself', () => {
  const m = JSON.parse(read('manifest.webmanifest'));
  for (const key of ['start_url', 'scope']) assert.ok(!m[key].startsWith('/'), `${key} is "${m[key]}"`);
  for (const icon of m.icons) assert.ok(!icon.src.startsWith('/'), `icon "${icon.src}"`);
});

test('the page loads its own files relative to itself', () => {
  const html = read('index.html');
  const local = [...html.matchAll(/(?:href|src)="([^"]+)"/g)].map(m => m[1])
    .filter(u => !/^(https?:|data:|#|mailto:)/.test(u));
  assert.ok(local.length > 0);
  for (const u of local) assert.ok(!u.startsWith('/'), `index.html links to "${u}"`);
});
