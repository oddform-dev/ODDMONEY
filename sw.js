const CACHE_NAME = 'oddmoney-v53';
const APP_SHELL = [
  './index.html',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png'
];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    // The app document is the only required shell asset. A missing optional
    // icon must never prevent the offline app from being installed.
    await cache.add('./index.html');
    await Promise.all(
      APP_SHELL.filter(url => url !== './index.html').map(url =>
        cache.add(url).catch(error => {
          console.warn('ODDMONEY: optional precache failed:', url, error);
        })
      )
    );
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith('oddmoney-') && key !== CACHE_NAME).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;

  if (request.mode === 'navigate') {
    // Serve the cached app immediately. Refresh it in the background so a
    // slow or stalled network cannot leave the installed app on a white screen.
    const update = fetch(request).then(response => {
      if (response && response.ok) {
        return caches.open(CACHE_NAME).then(cache => {
          cache.put('./index.html', response.clone());
          return response;
        });
      }
      return null;
    }).catch(() => null);

    event.waitUntil(update.then(() => undefined));
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      const cached = await cache.match('./index.html');
      if (cached) return cached;
      const response = await update;
      return response || new Response(
        '<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>ODDMONEY</title><body style="font:16px system-ui;padding:24px">Не удалось загрузить приложение. Проверь подключение к интернету и обнови страницу.</body></html>',
        { headers: { 'Content-Type': 'text/html; charset=utf-8' }, status: 503 }
      );
    })());
    return;
  }

  event.respondWith((async () => {
    const cached = await caches.match(request);
    if (cached) return cached;
    try {
      const response = await fetch(request);
      if (response && response.ok && new URL(request.url).origin === self.location.origin) {
        const copy = response.clone();
        caches.open(CACHE_NAME).then(cache => cache.put(request, copy));
      }
      return response;
    } catch (error) {
      return Response.error();
    }
  })());
});
