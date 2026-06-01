const CACHE_NAME = "solar-system-assets-v1";

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("fetch", (event) => {
  const url = event.request.url;
  
  // Intercept requests for textures, images, css, and js bundles
  if (
    url.includes(".jpg") ||
    url.includes(".png") ||
    url.includes(".svg") ||
    url.includes(".css") ||
    url.includes(".js") ||
    url.includes("assets/")
  ) {
    event.respondWith(
      caches.match(event.request).then((cachedResponse) => {
        if (cachedResponse) {
          return cachedResponse;
        }
        return fetch(event.request).then((response) => {
          if (response.ok) {
            const responseCopy = response.clone();
            caches.open(CACHE_NAME).then((cache) => {
              cache.put(event.request, responseCopy);
            });
          }
          return response;
        });
      })
    );
  }
});
