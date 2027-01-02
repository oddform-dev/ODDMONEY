const CACHE = 'oddmoney-v58';
const shell = [
  './index.html',
  './i18n.js',
  './budget.js',
  './app.js',
  './manifest.webmanifest',
  './icons/icon.svg',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
];
self.addEventListener('install', (event) =>
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      await cache.addAll(shell.map((url) => new Request(url, { cache: 'reload' })));
      await self.skipWaiting();
    })(),
  ),
);
self.addEventListener('activate', (event) =>
  event.waitUntil(
    (async () => {
      await self.clients.claim();
      for (const name of await caches.keys())
        if (name.startsWith('oddmoney-') && name !== CACHE) await caches.delete(name);
    })(),
  ),
);
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (!url.href.startsWith(self.registration.scope)) return;
  const path = './' + url.pathname.slice(new URL(self.registration.scope).pathname.length);
  const resource = path === './' ? './index.html' : path;
  if (!shell.includes(resource)) return;
  event.respondWith(
    caches.open(CACHE).then(async (cache) => (await cache.match(resource)) || fetch(event.request)),
  );
});
