/* Service worker da Calculadora de Datas.
 * Estratégia: cache-first com pré-cache dos arquivos do app.
 * Ao publicar uma nova versão, aumente o número em CACHE_VERSION
 * para que os celulares descartem o cache antigo e baixem os arquivos novos.
 */
const CACHE_VERSION = "v1";
const CACHE_NAME = "calculadora-datas-" + CACHE_VERSION;

// Caminhos relativos ao local deste arquivo (funciona em subpasta, como no GitHub Pages).
const ARQUIVOS = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-maskable-512.png",
  "./icons/apple-touch-icon.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(ARQUIVOS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((chaves) => Promise.all(
        chaves
          .filter((c) => c.startsWith("calculadora-datas-") && c !== CACHE_NAME)
          .map((c) => caches.delete(c))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Navegação: tenta o cache; se falhar, rede; em último caso, o index.html em cache.
  if (req.mode === "navigate") {
    event.respondWith(
      caches.match("./index.html").then((emCache) => emCache || fetch(req))
    );
    return;
  }

  event.respondWith(
    caches.match(req).then((emCache) => {
      if (emCache) return emCache;
      return fetch(req).then((resp) => {
        if (resp && resp.ok) {
          const copia = resp.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copia));
        }
        return resp;
      });
    })
  );
});
