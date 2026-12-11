// ringcalc service worker: lets the installed app open offline.
// It was called sw.js until build 30. Amplify's CDN kept an out-of-date copy of sw.js for
// browsers, so the worker moved to this new name, which has no old copies anywhere.
// The page is network first, so every deploy is picked up straight away. The cached copy
// is used when the network fails, or when it is too slow: after SLOW_MS without an answer
// the app opens from the cache. Files the page loads (fonts, icons) rarely change, so a
// cached copy of one is used straight away. Either way, the network's answer still
// updates the cache for next time.
// The home address (/) is fetched as index.html. Amplify's CDN kept serving browsers an
// out-of-date copy of / after deploys, while index.html, the same file, came back current.
const CACHE = 'calculator-v52';
const SLOW_MS = 3000;
// Paths are relative to this file, so the app works at a site's root (Amplify)
// or in a folder (GitHub Pages serves it at /ringcalc/)
const CORE = ['index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png',
  'icon-maskable-512.png', 'apple-touch-icon.png', 'fonts/inter-latin.woff2', 'fonts/inter-greek.woff2'];
const HOME = new URL('./', self.location).href;
const INDEX = new URL('index.html', self.location).href;

// Where a request is fetched from and saved under. A page is kept without its ?query, so
// links shared with tracking tags don't each add a copy, and the home page is index.html.
function source(req) {
  if (req.mode !== 'navigate') return req.url;
  const url = new URL(req.url);
  url.search = '';
  return url.href === HOME ? INDEX : url.href;
}

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});

// Removes only ringcalc's own older caches. Caches belong to the whole site, and on GitHub
// Pages that site (sjsaha2022.github.io) is shared with other projects' offline copies.
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith('calculator-') && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Only a page gets the app as a stand-in; a missing icon offline is just missing, not the page
const cached = req => caches.match(source(req), { ignoreSearch: true })
  .then(hit => hit || (req.mode === 'navigate' ? caches.match(INDEX) : undefined))
  .catch(() => undefined);

// Only our own files, straight from this site, are worth keeping: not a redirect (a Wi-Fi
// sign-in page, say) or a failed request.
function keep(req, res) {
  if (!res.ok || res.redirected || res.type !== 'basic') return;
  const copy = res.clone();
  return caches.open(CACHE).then(c => c.put(source(req), copy));
}

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  // The app's page is always checked with the server. Without no-cache, the browser's own cache
  // may hand back its old copy while it refreshes (Amplify allows stale-while-revalidate), so
  // the first open after a deploy would show the previous version. Unchanged, it's a quick 304.
  const network = req.mode === 'navigate' && source(req) === INDEX ? fetch(INDEX, { cache: 'no-cache' }) : fetch(req);
  // Keep the worker alive until the network answers, so a slow answer still refreshes the cache
  event.waitUntil(network.then(res => keep(req, res)).catch(() => {}));
  event.respondWith(req.mode === 'navigate'
    ? networkFirst(req, network)
    : caches.match(req, { ignoreSearch: true }).catch(() => undefined)
      .then(hit => hit || networkFirst(req, network)));
});

function networkFirst(req, network) {
  return new Promise(resolve => {
    let sent = false;
    const send = res => { if (!sent && res) { sent = true; resolve(res); } };
    // Too slow: answer from the cache if it has a copy, otherwise keep waiting for the network
    const timer = setTimeout(() => cached(req).then(send), SLOW_MS);
    network.then(
      // A server error (a 500 while a deploy rolls out, say) shouldn't stand in for an app that
      // works: a page gets its cached copy, and the error only when there is none
      res => { clearTimeout(timer); if (res.ok || req.mode !== 'navigate') send(res); else cached(req).then(hit => send(hit || res)); },
      () => { clearTimeout(timer); cached(req).then(hit => send(hit || Response.error())); }
    );
  });
}
