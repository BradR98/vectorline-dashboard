"use strict";
(() => {
  // apps/web/src/sw.ts
  var WEB_CACHE_NAME = "vectorline-companion-v10";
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
  function parseWebPushPayload(data) {
    const fallback = {
      title: "VectorLine Wager Tracker",
      body: "A tracked wager has settled.",
      tag: "vl-push-settled",
      url: "./sweat.html"
    };
    if (!data) return fallback;
    try {
      const parsed = data.json();
      if (typeof parsed === "object" && parsed !== null) {
        const rec = parsed;
        const title = typeof rec.title === "string" && rec.title.trim() ? rec.title.trim() : fallback.title;
        const body = typeof rec.body === "string" && rec.body.trim() ? rec.body.trim() : fallback.body;
        const tag = typeof rec.tag === "string" && rec.tag.trim() ? rec.tag.trim() : fallback.tag;
        const url = typeof rec.url === "string" && rec.url.trim() ? rec.url.trim() : fallback.url;
        return { title, body, tag, url };
      }
    } catch {
    }
    try {
      const txt = data.text().trim();
      if (txt) return { ...fallback, body: txt };
    } catch {
    }
    return fallback;
  }
  function installWebServiceWorker(sw) {
    sw.addEventListener("install", (event) => {
      event.waitUntil(
        (async () => {
          const cache = await sw.caches.open(WEB_CACHE_NAME);
          try {
            await cache.addAll([...APP_SHELL_ASSETS]);
          } catch {
            await Promise.allSettled(
              APP_SHELL_ASSETS.map(async (asset) => {
                const res = await fetch(asset, { cache: "no-cache" });
                if (res.ok) await cache.put(asset, res);
              })
            );
          }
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
      if (/\/(?:live_sweat\.json|wager_ledger_snapshot\.js)$/i.test(url.pathname) || url.pathname.includes("/api/sweat/")) {
        return;
      }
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
    sw.addEventListener("push", (event) => {
      const payload = parseWebPushPayload(event.data);
      if (!sw.registration || typeof sw.registration.showNotification !== "function") return;
      event.waitUntil(
        sw.registration.showNotification(payload.title, {
          body: payload.body,
          tag: payload.tag,
          icon: "./icons/icon-192.png",
          badge: "./icons/icon-48.png",
          data: { url: payload.url }
        })
      );
    });
    sw.addEventListener("notificationclick", (event) => {
      event.notification.close();
      const rawData = event.notification.data;
      const targetUrl = typeof rawData === "object" && rawData !== null && typeof rawData.url === "string" && rawData.url.trim() ? rawData.url.trim() : "./sweat.html";
      event.waitUntil(
        (async () => {
          const existing = await sw.clients.matchAll?.({ type: "window", includeUncontrolled: true }) ?? [];
          for (const client of existing) {
            if (client.url.startsWith(sw.location.origin) && typeof client.focus === "function") {
              await client.focus();
              return;
            }
          }
          await sw.clients.openWindow?.(targetUrl);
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
