
/* =========================================
   LOOMII CHAT - SERVICE WORKER
========================================= */

const CACHE_NAME = "loomii-chat-v3";

const STATIC_FILES = [
  "/",
  "/index.html",
  "/login.html",
  "/register.html",
  "/css/style.css",
  "/js/auth.js",
  "/js/login.js",
  "/js/register.js",
  "/js/pwa.js",
  "/manifest.webmanifest",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/icon-maskable-512.png"
];

/* =========================================
   INSTALL
========================================= */

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(async (cache) => {
        await Promise.all(
          STATIC_FILES.map(async (file) => {
            try {
              await cache.add(file);
            } catch (error) {
              console.warn("Could not cache:", file);
            }
          })
        );
      })
      .then(() => self.skipWaiting())
  );
});

/* =========================================
   ACTIVATE
========================================= */

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((cacheNames) => {
        return Promise.all(
          cacheNames
            .filter((name) => name.startsWith("loomii-chat-"))
            .filter((name) => name !== CACHE_NAME)
            .map((name) => caches.delete(name))
        );
      })
      .then(() => self.clients.claim())
  );
});

/* =========================================
   FETCH
========================================= */

self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);

  // Only handle GET requests from this website.
  if (
    request.method !== "GET" ||
    url.origin !== self.location.origin
  ) {
    return;
  }

  // Never cache API responses or private user data.
  if (
    url.pathname.startsWith("/api/") ||
    url.pathname.startsWith("/socket.io/")
  ) {
    return;
  }

  // Navigation: try network first.
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => response)
        .catch(async () => {
          const cached = await caches.match(request);
          return cached || caches.match("/index.html");
        })
    );

    return;
  }

  // Static files: cache first, then network.
  event.respondWith(
    caches.match(request)
      .then(async (cachedResponse) => {
        if (cachedResponse) {
          return cachedResponse;
        }

        const response = await fetch(request);

        if (response.ok && response.type === "basic") {
          const cache = await caches.open(CACHE_NAME);
          cache.put(request, response.clone());
        }

        return response;
      })
  );
});
