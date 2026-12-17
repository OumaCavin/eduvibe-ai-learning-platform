// EduVibe - offline service worker
// Author: Cavin Otieno (OumaCavin)
//
// Static assets are served cache first so the app opens instantly and keeps
// working without a connection. Navigations fall back to the cached shell
// when the network is unavailable. The Gemini API is never cached.

const CACHE_VERSION = "eduvibe-v2";
const SHELL = [
    "./",
    "./index.html",
    "./demo.html",
    "./404.html",
    "./styles/main.css",
    "./styles/components.css",
    "./scripts/main.js",
    "./scripts/gemini-integration.js",
    "./scripts/demo-data.js",
    "./manifest.webmanifest",
    "./favicon.svg",
    "./assets/icon.svg"
];

self.addEventListener("install", function (event) {
    event.waitUntil(
        caches.open(CACHE_VERSION).then(function (cache) {
            return cache.addAll(SHELL);
        }).then(function () {
            return self.skipWaiting();
        })
    );
});

self.addEventListener("activate", function (event) {
    event.waitUntil(
        caches.keys().then(function (keys) {
            return Promise.all(keys.map(function (key) {
                if (key !== CACHE_VERSION) { return caches.delete(key); }
                return null;
            }));
        }).then(function () {
            return self.clients.claim();
        })
    );
});

self.addEventListener("fetch", function (event) {
    const request = event.request;

    if (request.method !== "GET") { return; }

    const url = new URL(request.url);

    // Never cache API traffic.
    if (url.origin !== self.location.origin) { return; }

    if (request.mode === "navigate") {
        event.respondWith(
            fetch(request).then(function (response) {
                const copy = response.clone();
                caches.open(CACHE_VERSION).then(function (cache) {
                    cache.put(request, copy);
                });
                return response;
            }).catch(function () {
                return caches.match(request).then(function (cached) {
                    return cached || caches.match("./index.html");
                });
            })
        );
        return;
    }

    // Network first for same origin assets so a new deployment is picked up
    // immediately, with the cache as the offline fallback.
    event.respondWith(
        fetch(request).then(function (response) {
            if (response && response.status === 200 && response.type === "basic") {
                const copy = response.clone();
                caches.open(CACHE_VERSION).then(function (cache) {
                    cache.put(request, copy);
                });
            }
            return response;
        }).catch(function () {
            return caches.match(request).then(function (cached) {
                return cached || caches.match("./index.html");
            });
        })
    );
});
