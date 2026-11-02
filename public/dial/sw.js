// Service worker de Dial : l'application s'ouvre et fonctionne sans connexion.
// Les paris du journal restent sur le téléphone (stockage local), jamais ici.
const CACHE = 'dial-v3';
// Dossier de Dial : « / » sur son propre site, « /dial/ » dans Luna
const BASE = new URL('./', self.location).pathname;
const FONTS = 'dial-fonts-v1';
const SHELL = [
  '',
  'manifest.webmanifest',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/apple-touch-icon.png',
  'icons/favicon-32.png',
  'icons/icon.svg',
].map((path) => BASE + path);

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(SHELL)));
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k.startsWith('dial-') && k !== CACHE && k !== FONTS).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);

  // Polices Google : copie locale d'abord, pour garder le même affichage hors connexion
  if (url.origin === 'https://fonts.googleapis.com' || url.origin === 'https://fonts.gstatic.com') {
    event.respondWith(
      caches.open(FONTS).then((cache) =>
        cache.match(request).then(
          (cached) =>
            cached ||
            fetch(request).then((response) => {
              if (response.ok || response.type === 'opaque') cache.put(request, response.clone());
              return response;
            })
        )
      )
    );
    return;
  }

  if (url.origin !== self.location.origin || !url.pathname.startsWith(BASE)) return;

  // Page : dernière version en ligne, copie locale hors connexion
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE).then((cache) => cache.put(BASE, copy));
          }
          return response;
        })
        .catch(() => caches.match(BASE))
    );
    return;
  }

  // Icônes et manifeste : copie locale d'abord
  event.respondWith(
    caches.match(request).then(
      (cached) =>
        cached ||
        fetch(request).then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE).then((cache) => cache.put(request, copy));
          }
          return response;
        })
    )
  );
});
