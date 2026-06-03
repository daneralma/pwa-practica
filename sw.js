// =============================================
// SERVICE WORKER - Tienda de Licores PWA
// =============================================
const CACHE_NAME = 'licores-v1.0.0';
const OFFLINE_URL = '/offline.html';

// Recursos a cachear en la instalación
const PRECACHE_ASSETS = [
  '/',
  '/login.html',
  '/dashboard.html',
  '/catalogo.html',
  '/inventario.html',
  '/movimientos.html',
  '/reportes.html',
  '/offline.html',
  '/css/styles.css',
  '/js/script.js',
  '/manifest.json',
  // Imágenes principales
  '/img/licores.avif',
  '/img/vinos.webp',
  '/img/cervezas.jpg',
  '/img/gaseosas.jpg',
  '/img/pipocas.jpg',
  '/img/vodkakiwi.webp',
  '/img/ginebra.webp',
  '/img/Fernet-Branca-1-Lt-1-409.webp',
  '/img/ron.webp',
  '/img/chevron-back-outline.svg',
  '/img/chevron-forward-outline.svg',
  '/img/logo-facebook.svg',
  '/img/logo-instagram.svg',
  '/img/logo-youtube.svg',
  '/img/logo-tiktok.svg',
  '/img/icons/icon-192x192.png',
  '/img/icons/icon-512x512.png'
];

// ──────────────────────────────────────────
// INSTALL: Pre-cachear recursos esenciales
// ──────────────────────────────────────────
self.addEventListener('install', event => {
  console.log('[SW] Instalando Service Worker...');
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => {
        console.log('[SW] Pre-cacheando recursos...');
        return cache.addAll(PRECACHE_ASSETS);
      })
      .then(() => {
        console.log('[SW] Instalación completa');
        return self.skipWaiting();
      })
      .catch(err => console.error('[SW] Error en instalación:', err))
  );
});

// ──────────────────────────────────────────
// ACTIVATE: Limpiar cachés viejos
// ──────────────────────────────────────────
self.addEventListener('activate', event => {
  console.log('[SW] Activando Service Worker...');
  event.waitUntil(
    caches.keys()
      .then(cacheNames => {
        return Promise.all(
          cacheNames
            .filter(name => name !== CACHE_NAME)
            .map(name => {
              console.log('[SW] Eliminando caché viejo:', name);
              return caches.delete(name);
            })
        );
      })
      .then(() => {
        console.log('[SW] Activación completa');
        return self.clients.claim();
      })
  );
});

// ──────────────────────────────────────────
// FETCH: Estrategia Cache-First con fallback
// ──────────────────────────────────────────
self.addEventListener('fetch', event => {
  const { request } = event;
  const url = new URL(request.url);

  // Ignorar peticiones a la API (login) - siempre ir a red
  if (url.pathname === '/login' && request.method === 'POST') {
    return;
  }

  // Ignorar peticiones de extensiones del navegador
  if (!url.protocol.startsWith('http')) return;

  event.respondWith(
    caches.match(request)
      .then(cachedResponse => {
        if (cachedResponse) {
          // Tenemos en caché: devolver inmediatamente
          // y actualizar en segundo plano (Stale-While-Revalidate)
          const fetchPromise = fetch(request)
            .then(networkResponse => {
              if (networkResponse && networkResponse.status === 200) {
                const responseClone = networkResponse.clone();
                caches.open(CACHE_NAME).then(cache => {
                  cache.put(request, responseClone);
                });
              }
              return networkResponse;
            })
            .catch(() => cachedResponse);

          return cachedResponse;
        }

        // No está en caché: buscar en red
        return fetch(request)
          .then(networkResponse => {
            if (!networkResponse || networkResponse.status !== 200) {
              return networkResponse;
            }

            // Cachear nuevos recursos dinámicamente
            const responseClone = networkResponse.clone();
            caches.open(CACHE_NAME).then(cache => {
              cache.put(request, responseClone);
            });

            return networkResponse;
          })
          .catch(() => {
            // Sin conexión y sin caché: mostrar página offline
            if (request.destination === 'document') {
              return caches.match(OFFLINE_URL);
            }
          });
      })
  );
});

// ──────────────────────────────────────────
// PUSH NOTIFICATIONS (preparado para futuro)
// ──────────────────────────────────────────
self.addEventListener('push', event => {
  const data = event.data ? event.data.json() : {};
  const options = {
    body: data.body || 'Nueva notificación de Tienda de Licores',
    icon: '/img/icons/icon-192x192.png',
    badge: '/img/icons/icon-72x72.png',
    vibrate: [100, 50, 100],
    data: { url: data.url || '/dashboard.html' }
  };

  event.waitUntil(
    self.registration.showNotification(
      data.title || 'Tienda de Licores',
      options
    )
  );
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  event.waitUntil(
    clients.openWindow(event.notification.data.url)
  );
});
