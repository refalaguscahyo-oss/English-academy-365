// Naikkan versi setiap ada file yang berubah.
const CACHE = 'ea365-v6';
const FILES = ['./','index.html','offline.html','manifest.json','css/style.css','css/dashboard.css','css/learning.css','css/responsive.css','js/config.js','js/database.js','js/progress.js','js/curriculum.js','js/lessons.js','js/vocabulary.js','js/grammar.js','js/speaking.js','js/quiz.js','js/tutor.js','js/settings.js','js/app.js','assets/icons/icon-192.png','assets/icons/icon-512.png'];

self.addEventListener('install', e => e.waitUntil(
  caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));

self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('ea365-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));

// Jaringan dulu agar pembaruan masuk; cache dipakai saat offline.
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(res => {
    if (res.ok) { const copy = res.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(e.request, copy))); }
    return res;
  }).catch(async () => await caches.match(e.request, { ignoreSearch: true }) || (e.request.mode === 'navigate' ? caches.match('offline.html') : Response.error())));
});
