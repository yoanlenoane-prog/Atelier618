import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

/**
 * Génère le service worker (dist/sw.js) avec la liste exacte des fichiers
 * produits par le build, afin que toute l'application soit disponible
 * hors connexion dès la première visite.
 */
function serviceWorker(): Plugin {
  return {
    name: 'atelier-sw',
    apply: 'build',
    generateBundle(_opts, bundle) {
      const files = Object.keys(bundle).filter((f) => !f.endsWith('.map'));
      const precache = ['./', 'index.html', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', ...files];
      const version = Date.now().toString(36);
      const source = `/* Généré au build — ne pas modifier */
const VERSION = 'atelier618-${version}';
const PRECACHE = ${JSON.stringify(precache)};

self.addEventListener('install', (event) => {
  // « no-cache » : ne jamais reprendre une page périmée gardée par le navigateur
  const reqs = PRECACHE.map((f) => new Request(f, { cache: 'no-cache' }));
  event.waitUntil(caches.open(VERSION).then((c) => c.addAll(reqs)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  // La version précédente est conservée : une page encore ouverte (ou gardée par le navigateur)
  // y retrouve ses fichiers, qui n'existent plus sur le site. Sans elle : écran blanc.
  event.waitUntil(
    caches.keys()
      .then((keys) => {
        const anciennes = keys.filter((k) => k.startsWith('atelier618-') && k !== VERSION).sort();
        return Promise.all(anciennes.slice(0, -1).map((k) => caches.delete(k)));
      })
      .then(() => self.clients.claim())
  );
});

// Fichier en cache : version actuelle d'abord, puis la précédente
const enCache = (req) => caches.open(VERSION).then((c) => c.match(req)).then((hit) => hit || caches.match(req));

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // Google Drive / OAuth : jamais mis en cache
  if (req.mode === 'navigate') {
    event.respondWith(fetch(req, { cache: 'no-cache' }).catch(() => enCache('index.html')));
    return;
  }
  event.respondWith(
    enCache(req).then((hit) => hit || fetch(req).then((res) => {
      if (res.ok) { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(req, copy)); }
      return res;
    }))
  );
});
`;
      this.emitFile({ type: 'asset', fileName: 'sw.js', source });
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [react(), serviceWorker()],
  build: { chunkSizeWarningLimit: 1500 },
  test: { environment: 'node' },
} as any);
