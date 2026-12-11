/* Service worker: guarda la app en el móvil para que abra sin internet.
 *
 * Sube el número de CACHE cada vez que cambies archivos, así el navegador
 * se entera de que hay versión nueva. */

const CACHE = 'fitfree-v5';

const ARCHIVOS = [
  './',
  'index.html',
  'css/estilos.css',
  'js/app.js',
  'js/datos.js',
  'js/calculos.js',
  'js/ui.js',
  'js/nav.js',
  'js/bloqueo.js',
  'js/nube.js',
  'js/login.js',
  'js/config.js',
  'js/alimentos.js',
  'js/ejercicios.js',
  'js/munecos.js',
  'js/parser.js',
  'js/vistas/onboarding.js',
  'js/vistas/hoy.js',
  'js/vistas/comida.js',
  'js/vistas/entrenos.js',
  'js/vistas/progreso.js',
  'js/vistas/mas.js',
  'manifest.webmanifest',
  'iconos/icono.svg'
];

self.addEventListener('install', (ev) => {
  ev.waitUntil(
    caches.open(CACHE)
      .then((c) => c.addAll(ARCHIVOS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (ev) => {
  ev.waitUntil(
    caches.keys()
      .then((claves) => Promise.all(claves.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (ev) => {
  const url = new URL(ev.request.url);

  // Las consultas a Open Food Facts nunca se cachean: siempre red, y si falla,
  // que falle limpio (la app ya lo gestiona).
  if (url.origin !== location.origin) return;
  if (ev.request.method !== 'GET') return;

  // Primero la red (para ver los cambios al desarrollar), y si no hay, la copia.
  ev.respondWith(
    fetch(ev.request)
      .then((res) => {
        const copia = res.clone();
        caches.open(CACHE).then((c) => c.put(ev.request, copia));
        return res;
      })
      .catch(() => caches.match(ev.request).then((r) => r || caches.match('index.html')))
  );
});
