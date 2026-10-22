const CACHE = 'bullet-companion-v9';
const ASSETS = [
  './', './index.html', './manifest.json',
  './css/base.css', './themes/classic.css', './themes/cluster.css',
  './js/app.js', './icon-192.png', './icon-512.png'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys =>
    Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))
  ).then(() => self.clients.claim()));
});
// Network-first, fall back to cache (works fully offline after first load)
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || !req.url.startsWith('http')) return; // skip chrome-extension: etc.
  e.respondWith(
    fetch(req).then(res => {
      // only cache good responses — never let a 404/500 overwrite a working cached copy
      if (res.ok) {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(req, copy)).catch(() => {});
      }
      return res;
    }).catch(() => caches.match(req, { ignoreSearch: true })
      // app shell fallback only for page navigations, not for images/scripts
      .then(r => r || (req.mode === 'navigate' ? caches.match('./index.html') : Response.error())))
  );
});
