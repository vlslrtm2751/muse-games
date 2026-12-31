/* 404호는 없습니다 PWA service worker.
   Works from two locations:
   - assets/sw.js  (preview bundle; scope is limited to assets/)
   - sw.js at the site root (exported static hosting, e.g. a room-404/
     subfolder; controls the page, so install + offline fully activate)
   Export: copy assets/manifest-root.webmanifest to ./manifest.webmanifest
   and assets/sw.js to ./sw.js, keeping index.html + assets/ as they are.
   The page root is derived from this script's own path and every path is
   relative, so any subfolder hosting works unchanged. */
'use strict';

var CACHE = 'room-404-pwa-v1';
var inAssets = /\/assets\/sw\.js$/.test(self.location.pathname);
var ROOT = new URL(inAssets ? '../' : './', self.location.href).href;

var PRECACHE = [
  ROOT,
  ROOT + 'index.html',
  ROOT + 'assets/icon-192.png',
  ROOT + 'assets/icon-512.png',
  ROOT + 'assets/icon-maskable-512.png',
  ROOT + 'assets/apple-touch-icon.png',
  ROOT + 'assets/icon.webp',
  ROOT + 'manifest.webmanifest',
  ROOT + 'assets/manifest-root.webmanifest'
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE).then(function (cache) {
      return Promise.allSettled(
        PRECACHE.map(function (url) { return cache.add(url); })
      );
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(
        keys.filter(function (k) { return k !== CACHE; })
            .map(function (k) { return caches.delete(k); })
      );
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req).then(function (res) {
        var copy = res.clone();
        caches.open(CACHE).then(function (cache) { cache.put(ROOT + 'index.html', copy); });
        return res;
      }).catch(function () {
        return caches.match(ROOT + 'index.html').then(function (hit) {
          return hit || caches.match(ROOT);
        });
      })
    );
    return;
  }

  event.respondWith(
    caches.match(req).then(function (hit) {
      var network = fetch(req).then(function (res) {
        if (res && res.ok) {
          var copy = res.clone();
          caches.open(CACHE).then(function (cache) { cache.put(req, copy); });
        }
        return res;
      }).catch(function () { return hit; });
      return hit || network;
    })
  );
});
