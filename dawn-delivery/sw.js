/* 막차는 없다: 새벽 배송 러시 PWA service worker.
   - assets/sw.js (미리보기 번들; scope는 assets/로 제한)
   - sw.js (내보낸 정적 호스팅 루트, 예: dawn-delivery/ 하위 폴더; 페이지를
     제어하므로 설치·오프라인이 완전히 활성화됨)
   페이지 루트는 이 스크립트 경로에서 유도하므로 루트로 복사해도 수정이
   필요 없다. 모든 경로는 상대 경로다. */
'use strict';
var CACHE = 'magcaneun-dawn-delivery-pwa-v5';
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
      return Promise.allSettled(PRECACHE.map(function (url) { return cache.add(url); }));
    }).then(function () { return self.skipWaiting(); })
  );
});
self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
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
        return caches.match(ROOT + 'index.html').then(function (hit) { return hit || caches.match(ROOT); });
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
