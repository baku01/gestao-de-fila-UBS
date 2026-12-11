/* Service worker gerado no build (vite.config.js). Não edite dist/sw.js. */
const VERSION = '__VERSION__';
const CACHE = `ordem-chegada-${VERSION}`;
const PRECACHE = __PRECACHE__;

/*
 * Atualização: a versão nova baixa tudo em segundo plano, assume o controle
 * na hora (skipWaiting + claim) e avisa as páginas abertas. Só os arquivos do
 * app (caches "ordem-chegada-*") são trocados. Os dados das pessoas ficam em
 * localStorage e nunca são tocados por este arquivo.
 */
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      // cache: 'reload' ignora o cache HTTP do navegador/GitHub Pages (que pode guardar arquivos velhos por minutos).
      .then((cache) => Promise.all(PRECACHE.map(async (url) => {
        const response = await fetch(new Request(url, { cache: 'reload' }));
        if (!response.ok) throw new Error(`${url}: ${response.status}`);
        await cache.put(url, response);
      })))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((key) => key.startsWith('ordem-chegada-') && key !== CACHE).map((key) => caches.delete(key)),
      ))
      .then(() => self.clients.claim())
      .then(() => self.clients.matchAll({ type: 'window' }))
      .then((clients) => clients.forEach((client) => client.postMessage({ type: 'SW_ACTIVATED', build: VERSION }))),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith(networkFirst(request));
    return;
  }
  event.respondWith(cacheFirst(request));
});

/* Páginas: tenta a rede (para receber atualizações), cai para o cache offline. */
async function networkFirst(request) {
  const cache = await caches.open(CACHE);
  try {
    // no-cache: sempre confere na rede se o index.html mudou (não usa cópia velha do cache HTTP).
    const response = await withTimeout(fetch(request.url, { cache: 'no-cache', redirect: request.redirect }), 4000);
    if (response && response.ok) cache.put('./index.html', response.clone());
    return response;
  } catch {
    return (await cache.match('./index.html')) || (await cache.match('./')) || Response.error();
  }
}

/* Arquivos estáticos (nomes com hash): cache primeiro. */
async function cacheFirst(request) {
  const cache = await caches.open(CACHE);
  const cached = await cache.match(request, { ignoreSearch: true });
  if (cached) return cached;
  try {
    const response = await fetch(request);
    if (response && response.ok && response.type === 'basic') cache.put(request, response.clone());
    return response;
  } catch {
    return new Response('', { status: 504, statusText: 'Offline' });
  }
}

function withTimeout(promise, ms) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('timeout')), ms);
    promise.then(
      (value) => { clearTimeout(timer); resolve(value); },
      (error) => { clearTimeout(timer); reject(error); },
    );
  });
}
