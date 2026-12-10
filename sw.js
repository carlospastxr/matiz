/*
 * sw.js — "Service worker": permite que la app funcione sin internet
 * y que se pueda instalar en el móvil.
 *
 * Guarda una copia de los archivos de la app la primera vez que se abre.
 * Cuando cambies algún archivo, sube el número de VERSION para que los
 * dispositivos descarguen la versión nueva.
 */
const VERSION = 'matiz-v3.2.0';
const FILES = [
  './',
  './index.html',
  './css/styles.css',
  './js/vendor/lenis.css',
  './js/vendor/gsap.min.js',
  './js/vendor/SplitText.min.js',
  './js/vendor/lenis.min.js',
  './js/fx.js',
  './fonts/bricolage-grotesque.woff2',
  './fonts/figtree.woff2',
  './js/data.js',
  './js/store.js',
  './js/triangle.js',
  './js/matices.js',
  './js/app.js',
  './manifest.webmanifest',
  './icons/icon.svg',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/apple-touch-icon.png'
];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(VERSION).then(cache => cache.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Primero intenta la red (para tener siempre lo último); si no hay conexión, usa la copia.
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    fetch(event.request)
      .then(response => {
        const copy = response.clone();
        caches.open(VERSION).then(cache => cache.put(event.request, copy));
        return response;
      })
      .catch(() => caches.match(event.request, { ignoreSearch: true }).then(r => r || caches.match('./index.html')))
  );
});
