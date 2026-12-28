// Opens the app in a real browser and checks what the tests in tests/ can't see: size, position,
// colour and touch. Run with: npm run check:browser
// ENGINE=webkit uses Safari's engine instead of Chrome's. SITE=folder checks another copy of public/.
import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import path from 'node:path';
import * as playwright from 'playwright';

const ENGINE = process.env.ENGINE || 'chromium';
const SITE = path.resolve(process.env.SITE || fileURLToPath(new URL('../public', import.meta.url)));
const AXE = readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');

const MODES = ['basic', 'sci', 'grf', 'cur', 'con', 'fin', 'land', 'apr'];
const LANGUAGES = ['en', 'hi', 'bn', 'mr', 'te', 'ta', 'gu', 'ur', 'kn', 'or', 'ml', 'pa', 'as'];
const SIZES = [[390, 844], [360, 640], [320, 568], [844, 390], [667, 375]];
const FINANCE = ['emi', 'flat', 'days', 'gst', 'age', 'dscr'];
const FIGURES = {
  fin: { fP: '550000', fR: '8.5', fN: '180', flR: '9', flN: '36', dP: '100000', dR: '9', dD: '45', gA: '999', gG: '5', aDob: '1985-04-12', aAt: '2026-12-01',
    xL: '15000000', xR: '10', xN: '72', xI: '9000000', xV: '45', xF: '1200000', xU1: '60', xMin: '1.2', xAvg: '1.5' },
  land: { lU0: '12', lU1: '15', wV: '12', yV: '20', lM: '40' },
  apr: { qFoir: '50', qLtown: '60', qI1: '1200000', qAsk: '1000000', qR: '10', qVv1: '6000000' },
};
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };

let browser, server, url;
before(async () => {
  server = createServer(async (req, res) => {
    const file = path.join(SITE, path.normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/\/$/, '/index.html'));
    try { const body = await readFile(file); res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'text/plain', 'cache-control': 'no-store' }).end(body); } catch { res.writeHead(404).end(); }
  });
  await new Promise(done => server.listen(0, '127.0.0.1', done));
  url = `http://localhost:${server.address().port}/`;
  browser = await playwright[ENGINE].launch();
});
after(async () => { await browser?.close(); server?.closeAllConnections(); server?.close(); });

// Exchange rates made up here, so no check depends on the internet
const CODES = 'USD AED AFN ALL AMD AUD AZN BDT BGN BHD BRL CAD CHF CNY CZK DKK EGP EUR GBP HKD HUF IDR ILS INR JPY KRW KWD LKR MYR NPR NZD OMR PKR QAR SAR SEK SGD THB TRY ZAR NOK'.split(' ');
const rates = () => {
  const now = Math.floor(Date.now() / 1000);
  return { result: 'success', base_code: 'USD', time_last_update_unix: now - 3600, time_next_update_unix: now + 80000,
    rates: { ...Object.fromEntries(CODES.map((c, i) => [c, 1 + i / 7])), USD: 1, INR: 92.9, EUR: 0.93, GBP: 0.78, JPY: 161, AED: 3.6725, CNY: 7.1, AUD: 1.5, CAD: 1.4, CHF: 0.8 } };
};

// Opens the app on a phone of this size. Any error the page reports fails the check that opened it.
async function phone(t, [width, height] = [390, 844], options = {}) {
  const context = await browser.newContext({ viewport: { width, height }, hasTouch: true, isMobile: true, serviceWorkers: 'block', reducedMotion: 'reduce', ...options });
  context.setDefaultTimeout(15000);
  const page = await context.newPage(), errors = [];
  // "ResizeObserver loop" only says the browser finished a resize one frame later
  page.on('pageerror', e => { if (!/ResizeObserver loop/.test(e.message)) errors.push(e.message); });
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await context.route(u => u.hostname !== 'localhost', r => (/er-api/.test(r.request().url())
    ? r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(rates()) }) : r.abort()));
  await page.goto(url);
  await page.waitForFunction(() => window.calc);
  await page.evaluate(() => document.fonts.ready);
  t.after(async () => { await context.close(); assert.deepEqual(errors, [], 'the page reported errors'); });
  return page;
}

const settle = page => page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
const fill = (page, boxes) => page.evaluate(b => { for (const [id, v] of Object.entries(b)) { const e = document.getElementById(id); e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); } }, boxes);

// Every screen of the app: each mode, and each calculator inside Finance and Agri, with figures in
async function eachScreen(page, look, modes = MODES, hard = false) {
  for (const mode of modes) {
    await page.evaluate(m => {
      calc.setMode(m);
      if (m === 'basic' || m === 'sci') { calc.press('clear'); for (const k of '125000+18%') calc.press(k); }
      if (m === 'grf') { calc.press('clear'); for (const k of ['const:x', 'post:²', '-', '4']) calc.press(k); }
    }, mode);
    if (FIGURES[mode]) await fill(page, FIGURES[mode]);
    if (mode === 'cur') await page.waitForFunction(() => calc.cur.state().rates);
    // The hardest thing each of these is asked to show: a very long sum, and a graph with every slider
    if (hard && ['basic', 'sci', 'cur', 'con'].includes(mode)) {
      await page.evaluate(() => { calc.press('clear'); for (const k of '123456789.25+98765432.75×1234567.89-7654321.5+123456789.25+98765432.75') calc.press({ '×': '*' }[k] || k); });
      await settle(page); await look(mode + ', a long sum'); await page.evaluate(() => calc.press('clear'));
    }
    if (hard && mode === 'grf') {
      await page.evaluate(() => { calc.press('clear'); for (const k of ['const:a', '*', 'const:x', 'post:²', '+', 'const:b', '*', 'const:x', '+', 'const:c']) calc.press(k); });
      await settle(page); await look('grf, three sliders'); await page.evaluate(() => calc.press('clear'));
    }
    const tabs = mode === 'fin' ? FINANCE.map(x => 'tab-' + x) : mode === 'land' ? ['area', 'weight', 'yield'].map(x => 'ltab-' + x) : [null];
    for (const tab of tabs) {
      if (tab) await page.evaluate(id => document.getElementById(id).click(), tab);
      await settle(page);
      await look(tab ? tab.replace(/^l?tab-/, mode + ' ') : mode);
    }
    if (tabs[0]) await page.evaluate(id => document.getElementById(id).click(), tabs[0]);
  }
}

// What a finger would find: anything past the sides of the screen, and any control that, once
// scrolled to, is off the screen, squashed or underneath something else
const faults = page => page.evaluate(() => {
  const out = [], name = e => e.id || e.getAttribute('aria-label') || e.textContent.trim().slice(0, 20) || e.tagName;
  if (document.documentElement.scrollWidth > innerWidth) out.push(`the page is ${document.documentElement.scrollWidth - innerWidth}px too wide`);
  const at = new Map([...document.querySelectorAll('*')].filter(e => e.scrollTop || e.scrollLeft).map(e => [e, [e.scrollLeft, e.scrollTop]]));
  for (const e of document.querySelectorAll('button, select, input, summary')) {
    if (e.disabled || e.closest('[inert]') || !e.checkVisibility({ visibilityProperty: true })) continue;
    // See-through controls count when they are laid over a drawn one, as the Mode menu is; faded-out ones don't
    if (!e.checkVisibility({ opacityProperty: true }) && getComputedStyle(e).pointerEvents === 'none') continue;
    if (e.type === 'file' || e.closest('[aria-hidden="true"]')) continue;
    // Only what a finger could scroll is scrolled: a key pushed off a page that doesn't scroll is lost
    let box = e.parentElement;
    while (box && !((/auto|scroll/.test(getComputedStyle(box).overflowY) && box.scrollHeight > box.clientHeight) || (/auto|scroll/.test(getComputedStyle(box).overflowX) && box.scrollWidth > box.clientWidth))) box = box.parentElement;
    if (box) e.scrollIntoView({ block: 'center', inline: 'nearest' });
    const r = e.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) continue; // hidden on purpose, for screen readers
    if (r.left < -1 || r.right > innerWidth + 1 || r.top < -1 || r.bottom > innerHeight + 1) { out.push(`${name(e)} is off the screen`); continue; }
    const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    if (!hit || !(e.contains(hit) || hit.closest('label')?.contains(e))) out.push(`${name(e)} is under ${hit ? name(hit) : 'nothing'}`);
    if (e.matches('button') && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline') out.push(`${name(e)} is too narrow for its words`);
  }
  for (const bar of document.querySelectorAll('.fin-tabs, .chips')) {
    if (!bar.checkVisibility()) continue;
    const tallest = Math.max(...[...bar.children].map(x => x.getBoundingClientRect().height));
    if (bar.getBoundingClientRect().height < tallest) out.push(`the bar "${bar.getAttribute('aria-label')}" is squashed`);
  }
  // Contents wider than a box that can't be scrolled are cut off. Long sums fade out at the start on purpose.
  for (const e of document.querySelectorAll('section, div')) {
    if (e.closest('.display, .sr') || !e.checkVisibility() || !/hidden|clip/.test(getComputedStyle(e).overflowX)) continue;
    if (e.scrollWidth > e.clientWidth + 1) {
      // Only drawn things count: Safari reserves room inside a see-through drop-down, and nothing is lost there
      const edge = e.getBoundingClientRect(), past = r => r.width > 0 && (r.right > edge.right + 1 || r.left < edge.left - 1);
      const words = x => [...x.childNodes].some(n => { if (n.nodeType !== 3 || !n.data.trim()) return false; const g = document.createRange(); g.selectNodeContents(n); return [...g.getClientRects()].some(past); });
      const sticksOut = [...e.querySelectorAll('*')].filter(x => x.tagName !== 'OPTION' && !x.closest('.sr') && x.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && (past(x.getBoundingClientRect()) || words(x))).map(x => `${x.tagName.toLowerCase()}${x.id ? '#' + x.id : ''}.${x.getAttribute('class') || ''}`);
      if (sticksOut.length) out.push(`${e.id || e.className} cuts off ${e.scrollWidth - e.clientWidth}px of its contents: ${sticksOut.slice(0, 4).join(', ')}`);
    }
  }
  const rect = id => { const e = document.getElementById(id); return e?.checkVisibility() ? e.getBoundingClientRect() : null; };
  for (const [a, b] of [['gParams', 'display'], ['display', 'keys']]) {
    const p = rect(a), q = rect(b);
    if (p && q && p.height && q.height && Math.min(p.right, q.right) - Math.max(p.left, q.left) > 1 && Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top) > 1) out.push(`#${a} covers #${b}`);
  }
  for (const [e, [x, y]] of at) { e.scrollLeft = x; e.scrollTop = y; }
  return out;
});

describe('every control can be seen and touched', { concurrency: 3 }, () => {
  for (const size of SIZES) test(`in every mode at ${size.join(' × ')}`, async t => {
    const page = await phone(t, size), bad = [];
    await eachScreen(page, async where => { for (const f of await faults(page)) bad.push(`${where}: ${f}`); }, MODES, true);
    assert.deepEqual(bad, []);
  });
  test('in all 13 languages on narrow phones', async t => {
    const bad = [];
    await Promise.all([[390, 844], [360, 640], [320, 568]].map(async size => {
      const page = await phone(t, size);
      for (const l of LANGUAGES) {
        await page.evaluate(l => calc.setLanguage(l, false), l);
        await eachScreen(page, async where => { for (const f of await faults(page)) bad.push(`${size[0]}px ${l} ${where}: ${f}`); }, ['basic', 'sci', 'fin', 'land']);
      }
    }));
    assert.deepEqual(bad, []);
  });
});

describe('touching it works', { concurrency: 3 }, () => {
  test('sums are typed with real taps on the keys', async t => {
    const page = await phone(t, [360, 640]);
    await page.evaluate(() => calc.setMode('basic'));
    for (const [keys, answer] of [[['1', '2', '+', '3', '×', '4', '='], '24'], [['9', '8', '7', '−', '6', '5', '0', '='], '337'], [['5', '0', '+', '1', '0', '%', '='], '55'], [['7', '÷', '8', '='], '0.875']]) {
      await page.evaluate(() => calc.press('clear'));
      for (const k of keys) {
        const spot = await page.evaluate(k => {
          const want = { '×': ['×', '*'], '÷': ['÷', '/'], '−': ['−', '-'] }[k] || [k];
          const b = [...document.querySelectorAll('button')].find(b => b.checkVisibility() && (want.includes(b.dataset.key) || want.includes(b.dataset.k) || want.includes(b.textContent.trim())));
          if (!b) return null; const r = b.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2];
        }, k);
        assert.ok(spot, `no key ${k}`); await page.touchscreen.tap(...spot);
      }
      assert.equal(await page.evaluate(() => document.getElementById('expr').textContent.replace(/[^\d.,-]/g, '')), answer, keys.join(' '));
    }
  });
  for (const lang of ['en', 'ta']) test(`each Finance calculator opens when its tab is tapped, ${lang}`, async t => {
    const page = await phone(t, [320, 568]);
    await page.evaluate(l => { calc.setLanguage(l, false); calc.setMode('fin'); }, lang); await settle(page);
    for (const id of ['age', 'dscr', 'gst', 'days', 'flat', 'emi']) {
      const spot = await page.evaluate(id => { const b = document.getElementById('tab-' + id); b.scrollIntoView({ inline: 'nearest', block: 'nearest' }); const r = b.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, id);
      await page.touchscreen.tap(...spot); await settle(page);
      assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('#finance .fin-panel')].filter(p => p.checkVisibility()).map(p => p.id)), ['panel-' + id]);
    }
  });
});

describe('what Finance keeps', { concurrency: 3 }, () => {
  test('a date of birth and a project\'s figures are gone after reopening, and Clear empties the rest', async t => {
    const page = await phone(t);
    await page.evaluate(() => calc.setMode('fin')); await fill(page, FIGURES.fin);
    const stored = () => page.evaluate(() => JSON.stringify({ ...localStorage }));
    assert.doesNotMatch(await stored(), /1985-04-12|15000000|9000000/);
    await page.reload(); await page.waitForFunction(() => window.calc);
    const value = id => page.evaluate(id => document.getElementById(id).value, id);
    assert.deepEqual([await value('aDob'), await value('xL'), await value('xMin'), await value('fP')], ['', '', '1.2', '550000']);
    await page.locator('#finClear').scrollIntoViewIfNeeded(); await page.locator('#finClear').tap();
    assert.equal(await value('fP'), ''); assert.doesNotMatch(await stored(), /550000/);
    assert.equal(await page.evaluate(() => document.activeElement.id), 'tab-emi');
  });
  test('in DSCR, Clear asks first', async t => {
    const page = await phone(t); let answer = 'dismiss', asked = 0;
    page.on('dialog', d => { asked++; return d[answer](); });
    await page.evaluate(() => { calc.setMode('fin'); document.getElementById('tab-dscr').click(); }); await fill(page, FIGURES.fin);
    const value = () => page.evaluate(() => document.getElementById('xL').value);
    await page.locator('#finClear').tap(); assert.equal(await value(), '15000000');
    answer = 'accept'; await page.locator('#finClear').tap(); assert.deepEqual([await value(), asked], ['', 2]);
  });
});

describe('text is easy to read', { concurrency: 3 }, () => {
  const themes = [...readFileSync(path.join(SITE, 'index.html'), 'utf8').match(/const THEMES = \[[\s\S]*?\];/)[0].matchAll(/id: '(\w+)'/g)].map(m => m[1]);
  test('there are seven themes', () => assert.equal(themes.length, 7));
  // Tamil too, as it has small English beneath its words. The screen is very tall, since only what's in view is measured.
  for (const theme of themes) for (const lang of ['en', 'ta']) test(`in ${theme}, ${lang}`, async t => {
    const page = await phone(t, [390, 5000], { bypassCSP: true }), bad = new Set(); // axe has to be put into the page
    await page.evaluate(l => calc.setLanguage(l, false), lang);
    await page.evaluate(AXE); await page.evaluate(th => calc.applyTheme(th), theme);
    // The tool won't judge text on a glow, so the glow is made flat: once at its base, once at its brightest
    await page.addStyleTag({ content: '*, *::before, *::after { background-image: none !important; } button::before, button::after { content: none !important; }' });
    const flats = await page.evaluate(() => {
      const face = document.querySelector('.face'), rgb = c => { const x = document.createElement('canvas').getContext('2d', { willReadFrequently: true }); return stops => { x.clearRect(0, 0, 1, 1); for (const y of stops) { x.fillStyle = y; x.fillRect(0, 0, 1, 1); } return `rgb(${[...x.getImageData(0, 0, 1, 1).data].slice(0, 3).join(', ')})`; }; };
      const base = getComputedStyle(face).backgroundColor, sheet = document.styleSheets[document.styleSheets.length - 1];
      sheet.disabled = true; const glow = getComputedStyle(face).backgroundImage.match(/(?:color|rgba?)\([^)]*\)/g) || []; sheet.disabled = false;
      return [base, ...new Set(glow.map(g => rgb()([base, g])))].filter((x, i, all) => all.indexOf(x) === i);
    });
    assert.ok(flats.length >= 1);
    await eachScreen(page, async where => {
      for (const flat of flats) {
        const found = await page.evaluate(async flat => {
          document.querySelector('.face').style.backgroundColor = flat;
          const r = await axe.run(document, { runOnly: ['color-contrast'], resultTypes: ['violations', 'incomplete'] });
          const say = (n, why) => `${n.target.join(' ')}: ${why}`;
          return [...r.violations.flatMap(v => v.nodes.map(n => say(n, n.any[0].message.slice(0, 110)))),
            // Single characters, empty boxes and three small parts can't be measured; anything else it can't judge is a failure
            ...r.incomplete.flatMap(v => v.nodes.filter(n => !['shortTextContent', 'emptyValue'].includes(n.any[0].data?.messageKey) && !/> \.tx$|#expr > \.op|"2nd"\] > sup$/.test(n.target.join(' '))).map(n => say(n, `can't tell (${n.any[0].data?.messageKey})`)))];
        }, flat);
        for (const f of found) bad.add(`${where}: ${f}`);
      }
    });
    assert.deepEqual([...bad], []);
  });
});

test('opens with no internet after one visit', { skip: ENGINE !== 'chromium' && 'offline copies can only be tried in Chromium here' }, async t => {
  const page = await phone(t, [390, 844], { serviceWorkers: 'allow' });
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.waitForFunction(async () => (await caches.keys()).length > 0 && !!(await caches.match('./')) || !!(await caches.match('index.html')));
  await page.context().setOffline(true); await page.reload(); await page.waitForFunction(() => window.calc);
  assert.equal(await page.evaluate(() => { calc.setMode('basic'); calc.press('clear'); for (const k of '2+2=') calc.press(k); return document.getElementById('expr').textContent.trim(); }), '4');
});
