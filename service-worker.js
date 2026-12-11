"use strict";

const CACHE_NAME = "wecan-academy-v4";
const APP_SHELL = [
  "./",
  "./index.html",
  "./courses.html",
  "./register.html",
  "./contact.html",
  "./styles.css",
  "./app.js",
  "./manifest.json",
  "./icon-192.png",
  "./icon-512.png",
  "./icon.svg"
];

self.addEventListener("install", (event) => {
  const shellRequests = APP_SHELL.map((asset) => (
    new Request(new URL(asset, self.registration.scope), { cache: "reload" })
  ));
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(shellRequests))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((cacheNames) => Promise.all(
        cacheNames
          .filter((cacheName) => cacheName.startsWith("wecan-academy-") && cacheName !== CACHE_NAME)
          .map((cacheName) => caches.delete(cacheName))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  const requestUrl = new URL(request.url);

  if (request.method !== "GET" || requestUrl.origin !== self.location.origin) {
    return;
  }

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    try {
      const networkRequest = new Request(request, { cache: "reload" });
      const response = await fetch(networkRequest);
      if (response.ok && response.type === "basic" && !response.redirected) {
        await cache.put(request, response.clone());
      }
      return response;
    } catch (error) {
      const cachedResponse = await cache.match(request, { ignoreSearch: true });
      if (cachedResponse) {
        return cachedResponse;
      }

      if (request.mode === "navigate") {
        const offlinePage = await cache.match(new URL("./index.html", self.registration.scope));
        if (offlinePage) {
          return offlinePage;
        }
      }

      throw error;
    }
  })());
});
