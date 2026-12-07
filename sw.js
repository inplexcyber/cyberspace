const CACHE = 'cyberspace-v7';
const ASSETS = ['./', './index.html', './manifest.json', './icon.svg'];

self.addEventListener('install', e => {
  self.skipWaiting(); 
  e.waitUntil(
    caches.open(CACHE).then(c => c.addAll(ASSETS))
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(
      keys.filter(k => k !== CACHE).map(k => caches.delete(k))
    )).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;

  // ГЛАВНОЕ ИСПРАВЛЕНИЕ: 
  // Если запрос идет к API новостей (прокси), пропускаем его напрямую в сеть!
  if (e.request.url.includes('codetabs') || e.request.url.includes('allorigins') || e.request.url.includes('rss2json')) {
    return; 
  }

  // Всё остальное (файлы самого приложения) кэшируем как обычно
  e.respondWith(
    caches.match(e.request).then(cached => {
      if (cached) return cached;
      return fetch(e.request).then(resp => {
        const copy = resp.clone();
        caches.open(CACHE).then(c => c.put(e.request, copy));
        return resp;
      }).catch(() => caches.match('./index.html'));
    })
  );
});
