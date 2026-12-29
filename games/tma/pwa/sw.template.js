/* PWA service worker «Игры про Санька».
   Регистрируется только вне Telegram (см. index.template.html).
   HTML и страницы игр — network-first: в онлайне всегда свежая версия, без сети — кэш.
   Статика — cache-first. Чужие origin (в том числе telegram.org) не перехватываются. */
const SITE_VER = '__SITE_VER__';
const CACHE_PREFIX = 'sanya-pwa-';
const CACHE = CACHE_PREFIX + SITE_VER;
const BASE = new URL('./', self.location.href).href;

const CORE_ASSETS = [
  'index.html',
  'manifest.json',
  'pwa/icons/icon-192.png',
  'pwa/icons/icon-512.png',
  'pwa/icons/icon-maskable-512.png',
  'pwa/icons/apple-touch-icon.png'
];

function baseUrl(path) {
  return new URL(path, BASE).href;
}

function canonicalUrl(raw) {
  const url = new URL(raw, BASE);
  if (url.origin !== self.location.origin) return url.href;
  if (url.pathname.endsWith('/')) url.pathname += 'index.html';
  url.search = '';
  url.hash = '';
  return url.href;
}

function isHtmlRequest(request, url) {
  if (request.mode === 'navigate') return true;
  if (request.destination === 'document' || request.destination === 'iframe') return true;
  if (url.pathname.endsWith('/') || url.pathname.endsWith('.html')) return true;
  const accept = request.headers.get('accept') || '';
  return accept.indexOf('text/html') !== -1;
}

async function putInCache(key, response) {
  // Клонируем синхронно до любого await, пока тело ответа ещё не прочитано страницей.
  if (!response || response.status !== 200 || response.type !== 'basic') return;
  let copy;
  try { copy = response.clone(); } catch (e) { return; }
  try {
    const cache = await caches.open(CACHE);
    await cache.put(key, copy);
  } catch (e) {}
}

function offlinePage(message) {
  return new Response(message, {
    status: 503,
    headers: { 'Content-Type': 'text/plain; charset=utf-8' }
  });
}

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE).then(function (cache) {
      return Promise.all(CORE_ASSETS.map(function (path) {
        const href = baseUrl(path);
        const key = canonicalUrl(href);
        return fetch(new Request(href, { cache: 'reload' })).then(function (res) {
          if (res && res.ok) return cache.put(key, res);
        }).catch(function () {});
      }));
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (key) {
        if (key.indexOf(CACHE_PREFIX) === 0 && key !== CACHE) return caches.delete(key);
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (event) {
  const request = event.request;
  if (request.method !== 'GET') return;
  let url;
  try { url = new URL(request.url); } catch (e) { return; }
  // Чужие origin (в т.ч. telegram.org) и запросы вне области действия не перехватываем.
  if (url.origin !== self.location.origin) return;
  if (url.href.indexOf(BASE) !== 0) return;
  if (url.pathname.endsWith('/sw.js')) return;

  const key = canonicalUrl(request.url);

  if (isHtmlRequest(request, url)) {
    // Network-first для HTML: ?v= и обновления всегда свежие, офлайн — из кэша.
    event.respondWith(
      fetch(request).then(function (response) {
        if (response && response.status === 200 && response.type === 'basic') {
          const copy = response.clone();
          event.waitUntil((async function () {
            try {
              const cache = await caches.open(CACHE);
              await cache.put(key, copy);
            } catch (e) {}
          })());
        }
        return response;
      }).catch(function () {
        return caches.match(key).then(function (cached) {
          if (cached) return cached;
          return caches.match(canonicalUrl(baseUrl('index.html'))).then(function (hub) {
            if (url.pathname.endsWith('/') || url.pathname.endsWith('/index.html')) {
              if (hub) return hub;
              return offlinePage('Нет сети, а страница ещё не сохранена.');
            }
            return offlinePage('Нет сети, а эта игра ещё не загружалась.');
          });
        });
      })
    );
    return;
  }

  // Остальные свои ресурсы: cache-first, при промахе — сеть с записью в кэш.
  event.respondWith(
    caches.match(key).then(function (cached) {
      if (cached) return cached;
      return fetch(request).then(function (response) {
        if (response && response.status === 200 && response.type === 'basic') {
          const copy = response.clone();
          event.waitUntil((async function () {
            try {
              const cache = await caches.open(CACHE);
              await cache.put(key, copy);
            } catch (e) {}
          })());
        }
        return response;
      });
    })
  );
});
