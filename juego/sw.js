// Service worker para instalar CELLBOUND como aplicación y jugar sin conexión.
// Se activa cuando el juego se sirve desde un sitio propio (https o localhost).
const CACHE = 'cellbound-v2.12.3-n8n-gm';
const FILES = [
  './', './index.html', './css/style.css', './css/fonts.css',
  './fonts/lilita-one-latin-400-normal.woff2', './fonts/lilita-one-latin-ext-400-normal.woff2', './fonts/rye-latin-400-normal.woff2', './fonts/rye-latin-ext-400-normal.woff2', './manifest.webmanifest', './icon.svg',
  './js/core/compat.js', './js/core/engine.js', './js/core/input.js', './js/core/save.js', './js/core/accounts.js', './js/core/classroom.js', './js/core/audio.js', './js/core/fx.js',
  './js/art/art.js', './js/art/ink.js', './js/art/villains.js', './js/art/enemyart.js', './js/art/stage.js', './js/game/toon.js', './js/data/skins.js', './js/data/attacks.js', './js/data/pharmacy.js', './js/data/world.js', './js/core/n8n.js', './js/data/quiz.js', './js/data/anatomy.js', './js/data/tutorial.js',
  './js/game/enemies.js', './js/game/player.js', './js/game/specials.js', './js/game/bosses.js', './js/game/bossart.js', './js/game/levelgen.js', './js/game/level.js', './js/game/flight.js', './js/game/runsave.js', './js/game/tutorial.js',
  './js/scenes/ui.js', './js/scenes/flow.js', './js/scenes/quiz.js', './js/scenes/accounts.js', './js/scenes/map.js', './js/scenes/overworld.js', './js/scenes/title.js', './js/scenes/skins.js', './js/scenes/pharmacy.js', './js/scenes/files.js',
  './js/scenes/showcase.js', './js/scenes/encyclopedia.js', './js/scenes/settings.js', './js/main.js'
];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.match(e.request).then((r) => r || fetch(e.request).then((resp) => {
    const copy = resp.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)).catch(() => {}); return resp;
  }).catch(() => r)));
});
