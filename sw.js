/* Garde l'appli dans le téléphone pour l'ouvrir vite, même sans réseau.
   La page est toujours demandée au réseau d'abord ; les modèles, gros et figés, viennent du cache. */
const SHELL = 'live-edit-shell-3', MODELS = 'live-edit-models-1';
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(SHELL).then((c) => c.addAll(['./', 'manifest.webmanifest', 'thumbs.jpg', 'ai-worker.js', 'icons/icon-180.png'])).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith('live-edit-') && k !== SHELL && k !== MODELS).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin || !url.href.startsWith(self.registration.scope)) return;
  const model = url.pathname.includes('/models/');
  e.respondWith((async () => {
    const cache = await caches.open(model ? MODELS : SHELL);
    if (model) { const hit = await cache.match(e.request); if (hit) return hit; }
    try {
      const res = await fetch(e.request, model ? undefined : { cache: 'no-cache' });   // toujours la dernière version
      if (res.status === 200) e.waitUntil(cache.put(e.request, res.clone()).catch(() => {}));
      return res;
    } catch (err) {
      const hit = await cache.match(e.request, { ignoreSearch: true });
      if (hit) return hit;
      throw err;
    }
  })());
});
