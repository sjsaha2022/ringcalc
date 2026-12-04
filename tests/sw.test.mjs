// The service worker answers from the network, but falls back to the cache when the
// network fails or is too slow. These tests run public/offline.js in a vm with a fake
// cache, fetch and clock, so "too slow" doesn't mean waiting in real time.
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const SOURCE = readFileSync(new URL('../public/offline.js', import.meta.url), 'utf8');
const SLOW_MS = Number(SOURCE.match(/const SLOW_MS = (\d+);/)[1]);
const BASE = 'https://example.test/app/';

const page = (body, ok = true, more = {}) => ({ body, ok, type: 'basic', redirected: false, ...more, clone() { return page(body, ok, more); } });
const flush = () => new Promise(r => setImmediate(r));

function deferred() {
  let resolve, reject;
  const promise = new Promise((a, b) => { resolve = a; reject = b; });
  return { promise, resolve, reject };
}

function load({ cached = {}, cacheNames = [] } = {}) {
  const names = new Set(cacheNames);
  const store = new Map(Object.entries(cached).map(([path, body]) => [BASE + path, page(body)]));
  const key = req => (typeof req === 'string' ? req : req.url).split('?')[0];
  const cache = {
    match: req => Promise.resolve(store.get(key(req))),
    put: (req, res) => { store.set(key(req), res); return Promise.resolve(); },
    addAll: () => Promise.resolve(),
  };
  const listeners = {};
  const timers = [];
  let network;
  const fetched = [], inits = [];
  const ctx = {
    self: {
      location: new URL(BASE + 'offline.js'),
      addEventListener: (type, fn) => { listeners[type] = fn; },
      skipWaiting: () => Promise.resolve(),
      clients: { claim: () => Promise.resolve() },
    },
    caches: { open: () => Promise.resolve(cache), match: cache.match, keys: () => Promise.resolve([...names]), delete: k => Promise.resolve(names.delete(k)) },
    fetch: (req, init) => { fetched.push(typeof req === 'string' ? req : req.url); inits.push(init); network = deferred(); return network.promise; },
    setTimeout: (fn, ms) => { timers.push({ fn, ms, live: true }); return timers.length - 1; },
    clearTimeout: id => { if (timers[id]) timers[id].live = false; },
    Response: { error: () => 'network error' },
    URL, Promise,
  };
  vm.runInNewContext(SOURCE, ctx);

  // Sends a request through the worker; returns its answer (a promise) and controls
  // mode 'navigate' is the page itself; files the page loads have other modes
  function request(path, { method = 'GET', mode = 'navigate' } = {}) {
    const event = {
      request: { url: new URL(path, BASE).href, method, mode },
      waits: [],
      waitUntil(p) { this.waits.push(p); },
      respondWith(p) { this.answer = p; },
    };
    listeners.fetch(event);
    let settled = false, value;
    if (event.answer) event.answer.then(v => { settled = true; value = v; });
    return {
      event, network,
      state: () => ({ settled, value }),
      // Runs the "too slow" timer, as if SLOW_MS had passed
      wait: async () => { for (const t of timers) if (t.live && t.ms === SLOW_MS) { t.live = false; t.fn(); } await flush(); },
    };
  }
  // Runs the activate step, as when a new version of the worker takes over
  async function activate() { const waits = []; listeners.activate({ waitUntil: p => waits.push(p) }); await Promise.all(waits); }
  return { request, store, timers, activate, names, fetched, inits };
}

describe('service worker', () => {
  test('gives up on the network after 3 seconds at most', () => {
    assert.ok(SLOW_MS > 0 && SLOW_MS <= 3000, `SLOW_MS is ${SLOW_MS}`);
  });

  test('a fast network answers, and the cache is refreshed', async () => {
    const sw = load({ cached: { 'index.html': 'old' } });
    const r = sw.request('index.html');
    r.network.resolve(page('new'));
    await flush();
    assert.equal(r.state().value.body, 'new');
    await Promise.all(r.event.waits);
    assert.equal(sw.store.get(BASE + 'index.html').body, 'new');
    assert.ok(sw.timers.every(t => !t.live), 'the slow timer is cancelled');
  });

  test('a slow network falls back to the cached copy, then still refreshes the cache', async () => {
    const sw = load({ cached: { 'index.html': 'old' } });
    const r = sw.request('index.html');
    await flush();
    assert.equal(r.state().settled, false, 'waits for the network first');
    await r.wait();
    assert.equal(r.state().value.body, 'old');
    r.network.resolve(page('new'));
    await Promise.all(r.event.waits);
    assert.equal(sw.store.get(BASE + 'index.html').body, 'new');
  });

  test('a slow network with nothing cached keeps waiting for the network', async () => {
    const sw = load();
    const r = sw.request('index.html');
    await r.wait();
    assert.equal(r.state().settled, false);
    r.network.resolve(page('new'));
    await flush();
    assert.equal(r.state().value.body, 'new');
  });

  test('offline, the cached copy answers straight away', async () => {
    const sw = load({ cached: { 'index.html': 'old' } });
    const r = sw.request('index.html');
    r.network.reject(new TypeError('Failed to fetch'));
    await flush();
    assert.equal(r.state().value.body, 'old');
  });

  test('offline, a page that was never cached gets the cached app', async () => {
    const sw = load({ cached: { 'index.html': 'home' } });
    const r = sw.request('?from=homescreen');
    r.network.reject(new TypeError('Failed to fetch'));
    await flush();
    assert.equal(r.state().value.body, 'home');
  });

  test('offline with nothing cached, the request fails instead of hanging', async () => {
    const sw = load();
    const r = sw.request('index.html');
    r.network.reject(new TypeError('Failed to fetch'));
    await flush();
    assert.equal(r.state().value, 'network error');
  });

  test('a network failure after the cached copy was sent changes nothing', async () => {
    const sw = load({ cached: { 'index.html': 'old' } });
    const r = sw.request('index.html');
    await r.wait();
    r.network.reject(new TypeError('Failed to fetch'));
    await flush();
    assert.equal(r.state().value.body, 'old');
  });

  test('a server error opens the cached app instead, and is not cached', async () => {
    const sw = load({ cached: { 'index.html': 'old' } });
    const r = sw.request('index.html');
    r.network.resolve(page('server error', false));
    await flush();
    await Promise.all(r.event.waits);
    assert.equal(r.state().value.body, 'old');
    assert.equal(sw.store.get(BASE + 'index.html').body, 'old');
  });

  test('a server error with nothing cached is passed on', async () => {
    const sw = load();
    const r = sw.request('index.html');
    r.network.resolve(page('server error', false));
    await flush();
    await flush();
    assert.equal(r.state().value.body, 'server error');
  });

  test('other sites and non-GET requests are left alone', () => {
    const sw = load();
    assert.equal(sw.request('https://elsewhere.test/x').event.answer, undefined);
    assert.equal(sw.request('index.html', { method: 'POST' }).event.answer, undefined);
  });

  test('a saved font or icon answers straight away, and the cache is still refreshed', async () => {
    const sw = load({ cached: { 'fonts/inter-latin.woff2': 'old font' } });
    const r = sw.request('fonts/inter-latin.woff2', { mode: 'cors' });
    await flush();
    assert.equal(r.state().value.body, 'old font', 'no wait for the network');
    r.network.resolve(page('new font'));
    await Promise.all(r.event.waits);
    assert.equal(sw.store.get(BASE + 'fonts/inter-latin.woff2').body, 'new font');
  });

  test('a file the page loads that was never saved comes from the network', async () => {
    const sw = load({ cached: { 'index.html': 'home' } });
    const r = sw.request('og.png', { mode: 'no-cors' });
    await flush();
    assert.equal(r.state().settled, false);
    r.network.resolve(page('image'));
    await flush();
    assert.equal(r.state().value.body, 'image');
  });
  test('offline, a missing icon stays missing instead of getting the app page', async () => {
    const sw = load({ cached: { 'index.html': 'home' } });
    const r = sw.request('apple-touch-icon.png', { mode: 'no-cors' });
    r.network.reject(new TypeError('Failed to fetch'));
    await flush();
    assert.equal(r.state().value, 'network error');
  });

  test('a redirected answer, like a Wi-Fi sign-in page, is not saved over the app', async () => {
    const sw = load({ cached: { 'index.html': 'app' } });
    const r = sw.request('index.html');
    r.network.resolve(page('sign in to Wi-Fi', true, { redirected: true }));
    await Promise.all(r.event.waits);
    assert.equal(sw.store.get(BASE + 'index.html').body, 'app');
  });

  test('a page opened from a link with ?tags is saved once, without them', async () => {
    const sw = load();
    const r = sw.request('?utm_source=whatsapp');
    r.network.resolve(page('app'));
    await Promise.all(r.event.waits);
    assert.deepEqual([...sw.store.keys()], [BASE + 'index.html']);
  });

  test('the home address is fetched and saved as index.html, which the CDN keeps current', async () => {
    const sw = load({ cached: { 'index.html': 'old' } });
    const r = sw.request('');
    assert.deepEqual(sw.fetched, [BASE + 'index.html']);
    r.network.resolve(page('new'));
    await Promise.all(r.event.waits);
    assert.equal(r.state().value.body, 'new');
    assert.deepEqual([...sw.store.keys()], [BASE + 'index.html']);
    assert.equal(sw.store.get(BASE + 'index.html').body, 'new');
  });

  test('offline, the home address opens the saved index.html', async () => {
    const sw = load({ cached: { 'index.html': 'app' } });
    const r = sw.request('');
    r.network.reject(new TypeError('Failed to fetch'));
    await flush();
    assert.equal(r.state().value.body, 'app');
  });

  test("the app's page is checked with the server, not taken from the browser's own cache", () => {
    for (const path of ['', 'index.html', '?utm_source=whatsapp']) {
      const sw = load();
      sw.request(path);
      assert.equal(sw.inits[0]?.cache, 'no-cache', path || 'home');
    }
  });

  test('other files are fetched as asked', () => {
    const sw = load();
    sw.request('fonts/inter-latin.woff2', { mode: 'cors' });
    assert.deepEqual(sw.fetched, [BASE + 'fonts/inter-latin.woff2']);
  });

  test("the stale home copy isn't saved when the app installs", () => {
    assert.ok(!SOURCE.match(/const CORE = \[[^\]]*'\.\/'/), "CORE doesn't list './'");
  });

  test('the page registers the worker as offline.js, checking it past the browser cache', () => {
    const html = readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');
    assert.match(html, /serviceWorker\.register\('offline\.js', \{ updateViaCache: 'none' \}\)/);
  });
  test('the old name, sw.js, hands over to offline.js', () => {
    const old = readFileSync(new URL('../public/sw.js', import.meta.url), 'utf8');
    const imported = [];
    vm.runInNewContext(old, { importScripts: (...f) => imported.push(...f) });
    assert.deepEqual(imported, ['offline.js']);
  });

  test('the app icons are saved for offline use', () => {
    for (const f of ['icon-maskable-512.png', 'apple-touch-icon.png']) assert.ok(SOURCE.includes(`'${f}'`), f);
  });
  test("a new version clears only ringcalc's older caches, not other apps' on the same site", async () => {
    const current = SOURCE.match(/const CACHE = '([^']+)'/)[1];
    const sw = load({ cacheNames: ['calculator-v4', 'calculator-v17', current, 'other-app-v1', 'workbox-precache'] });
    await sw.activate();
    assert.deepEqual([...sw.names].sort(), [current, 'other-app-v1', 'workbox-precache'].sort());
  });
});
