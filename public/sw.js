// ringcalc service worker: lets the installed app open offline.
// The page is network first, so every deploy is picked up straight away. The cached copy
// is used when the network fails, or when it is too slow: after SLOW_MS without an answer
// the app opens from the cache. Files the page loads (fonts, icons) rarely change, so a
// cached copy of one is used straight away. Either way, the network's answer still
// updates the cache for next time.
const CACHE = 'calculator-v18';
const SLOW_MS = 3000;
// Paths are relative to this file, so the app works at a site's root (Amplify)
// or in a folder (GitHub Pages serves it at /ringcalc/)
const CORE = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png',
  'icon-maskable-512.png', 'apple-touch-icon.png', 'fonts/inter-latin.woff2', 'fonts/inter-greek.woff2'];
const HOME = new URL('./', self.location).href;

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
const cached = req => caches.match(req, { ignoreSearch: true })
  .then(hit => hit || (req.mode === 'navigate' ? caches.match(HOME) : undefined))
  .catch(() => undefined);

// Only our own files, straight from this site, are worth keeping: not a redirect (a Wi-Fi
// sign-in page, say) or a failed request. A page is kept without its ?query, so links shared
// with tracking tags don't each add a copy.
function keep(req, res) {
  if (!res.ok || res.redirected || res.type !== 'basic') return;
  const url = new URL(req.url);
  if (req.mode === 'navigate') url.search = '';
  const copy = res.clone();
  return caches.open(CACHE).then(c => c.put(url.href, copy));
}

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  const network = fetch(req);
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
      res => { clearTimeout(timer); send(res); },
      () => { clearTimeout(timer); cached(req).then(hit => send(hit || Response.error())); }
    );
  });
}
