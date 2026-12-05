/* Wortkarten Medizin service worker: the app works offline after the first visit.
   Files come from the cache at once and are refreshed in the background, so a new
   version shows up on the next launch. Change VERSION to force a clean update. */
var VERSION = 'wortkarten-medizin-1.1.0';
// recordings and pictures live in their own cache and survive app updates; change it after re-recording
var AUDIO = 'wortkarten-medizin-media-2';
var FILES = [
  './',
  'index.html',
  'style.css',
  'js/srs.js',
  'js/data.js',
  'js/body.js',
  'js/app.js',
  'manifest.webmanifest',
  'icons/icon.svg',
  'icons/icon-180.png',
  'icons/icon-192.png',
  'icons/icon-512.png'
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(VERSION)
      // past the browser's HTTP cache, so a new version never installs old files
      .then(function (cache) { return cache.addAll(FILES.map(function (f) { return new Request(f, { cache: 'reload' }); })); })
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys()
      .then(function (keys) {
        return Promise.all(keys.filter(function (k) { return k !== VERSION && k !== AUDIO; }).map(function (k) { return caches.delete(k); }));
      })
      .then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (event) {
  var req = event.request;
  var url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;
  // only the app's own page is kept as the page: any other page of the site (README, a 404)
  // would otherwise be stored as the app and open blank next time
  var scope = new URL(self.registration.scope).pathname;
  if (req.mode === 'navigate' && url.pathname !== scope && url.pathname !== scope + 'index.html') return;
  if (/\/(audio\/[^/]+\.mp3|img\/[^/]+\.webp)$/.test(url.pathname)) {
    // a recording or a picture does not change: the cache first, the network only once
    event.respondWith(
      caches.open(AUDIO).then(function (cache) {
        return cache.match(req, { ignoreSearch: true }).then(function (hit) {
          return hit || fetch(req).then(function (res) {
            if (res && res.ok && res.status === 200) cache.put(req, res.clone());
            return res;
          });
        });
      })
    );
    return;
  }
  event.respondWith(
    caches.open(VERSION).then(function (cache) {
      var key = req.mode === 'navigate' ? './' : req;
      return cache.match(key, { ignoreSearch: true }).then(function (hit) {
        var net = fetch(req)
          .then(function (res) {
            if (res && res.ok && res.type === 'basic') cache.put(key, res.clone());
            return res;
          })
          .catch(function () { return hit; });
        if (hit) {
          event.waitUntil(net);
          return hit;
        }
        return net;
      });
    })
  );
});
