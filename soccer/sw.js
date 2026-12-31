/* 슛! 고교 챔피언스리그 PWA service worker.
   Works from two locations:
   - assets/sw.js  (preview bundle; scope is limited to assets/)
   - sw.js at the site root (exported static hosting; controls the page)
   Export: copy assets/manifest-root.webmanifest to manifest.webmanifest and
   assets/sw.js to sw.js next to index.html. The page root is derived from
   this script's own path, so subfolder hosting (e.g. soccer/) works
   with no edits. All paths are relative. */
'use strict';

var CACHE = 'shoot-high-school-v1';
var inAssets = /\/assets\/sw\.js$/.test(self.location.pathname);
var ROOT = new URL(inAssets ? '../' : './', self.location.href).href;

var PRECACHE = [
  ROOT,
  ROOT + 'index.html',
  ROOT + 'assets/icon-192.png',
  ROOT + 'assets/icon-512.png',
  ROOT + 'assets/icon-maskable-512.png',
  ROOT + 'assets/apple-touch-icon.png',
  ROOT + 'manifest.webmanifest',
  ROOT + 'manifest.webmanifest'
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
