"use strict";
(() => {
  // apps/web/src/sw.ts
  var WEB_CACHE_NAME = "vectorline-companion-v5";
  var APP_SHELL_ASSETS = [
    "./",
    "./index.html",
    "./privacy.html",
    "./sweat.html",
    "./sweat.css",
    "./sweat.js",
    "./styles.css",
    "./app.js",
    "./manifest.json",
    "./slate_data.js",
    "./print/print-sheet.html",
    "./print/print-sheet.css",
    "./print/print-sheet.js",
    "./icons/icon-48.png",
    "./icons/icon-128.png",
    "./icons/icon-192.png",
    "./icons/icon-512.png"
  ];
  function installWebServiceWorker(sw) {
    sw.addEventListener("install", (event) => {
      event.waitUntil(
        (async () => {
          const cache = await sw.caches.open(WEB_CACHE_NAME);
          await cache.addAll([...APP_SHELL_ASSETS]);
          await sw.skipWaiting();
        })()
      );
    });
    sw.addEventListener("activate", (event) => {
      event.waitUntil(
        (async () => {
          const keys = await sw.caches.keys();
          await Promise.all(keys.filter((k) => k !== WEB_CACHE_NAME).map((k) => sw.caches.delete(k)));
          await sw.clients.claim();
        })()
      );
    });
    sw.addEventListener("fetch", (event) => {
      const req = event.request;
      if (req.method !== "GET") return;
      let url;
      try {
        url = new URL(req.url);
      } catch {
        return;
      }
      if (url.origin !== sw.location.origin) return;
      if (/\/(?:live_sweat\.json|wager_ledger_snapshot\.js)$/i.test(url.pathname)) return;
      event.respondWith(
        (async () => {
          const cache = await sw.caches.open(WEB_CACHE_NAME);
          try {
            const fresh = await fetch(req, { cache: "no-cache" });
            if (fresh.ok) {
              await cache.put(req, fresh.clone());
              return fresh;
            }
            const cachedOnBadStatus = await cache.match(req, { ignoreSearch: true });
            return cachedOnBadStatus ?? fresh;
          } catch {
            const cached = await cache.match(req, { ignoreSearch: true });
            if (cached) return cached;
            const fallback = await cache.match("./index.html");
            if (fallback) return fallback;
            return new Response("Offline", { status: 503, statusText: "Offline" });
          }
        })()
      );
    });
  }
  var maybeSw = globalThis;
  if (typeof maybeSw.skipWaiting === "function" && typeof maybeSw.clients === "object") {
    installWebServiceWorker(maybeSw);
  }
})();
//# sourceMappingURL=sw.js.map
