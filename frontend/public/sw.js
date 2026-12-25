const BASE = new URL(self.registration.scope).pathname;
const CACHE = `support-assistant-shell-v8:${BASE}`;
const LEGACY_CACHES = ["support-assistant-shell-v3", `support-assistant-shell-v4:${BASE}`, `support-assistant-shell-v5:${BASE}`, `support-assistant-shell-v6:${BASE}`, `support-assistant-shell-v7:${BASE}`];
const ASSISTANT = `${BASE}support-assistant-app`;
const INSTALL_METADATA = [
  `${BASE}manifest.webmanifest`, `${BASE}mihub.webmanifest`, `${BASE}mihub-brand-icon-maskable-512.png`,
  ...[32, 180, 192, 512].flatMap(size => [`${BASE}support-assistant-icon-${size}.png`, `${BASE}mihub-brand-icon-${size}.png`]),
];
const SHELL = [ASSISTANT, `${BASE}support-hub-login.webp`, ...INSTALL_METADATA];

self.addEventListener("push", event => {
  const ticket = event.data?.json();
  if (!Number.isSafeInteger(ticket?.id)) return;
  event.waitUntil(self.registration.showNotification("SupportHub", {
    body: "A new ticket is available in SupportHub.",
    tag: `new-ticket-${ticket.id}`,
    data: { ticketId: ticket.id },
  }));
});

self.addEventListener("notificationclick", event => {
  const id = event.notification.data?.ticketId;
  if (!Number.isSafeInteger(id)) return;
  event.notification.close();
  event.waitUntil(self.clients.openWindow(new URL(`tickets/${id}`, self.registration.scope)));
});

self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(SHELL.map(path => new Request(path, { cache: "reload" })))).then(() => self.skipWaiting()));
});

self.addEventListener("activate", event => {
  event.waitUntil(Promise.all(LEGACY_CACHES.map(name => caches.delete(name))).then(() => self.clients.claim()));
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || !url.pathname.startsWith(BASE) ||
      request.headers.has("Authorization") || url.pathname.toLowerCase().startsWith(`${BASE.toLowerCase()}backend/`)) return;
  if (request.mode === "navigate") {
    if (!url.pathname.startsWith(ASSISTANT)) return;
    event.respondWith(fetch(request).then(response => {
      if (response.ok && response.headers.get("Content-Type")?.toLowerCase().includes("text/html")) {
        const copy = response.clone();
        void caches.open(CACHE).then(cache => cache.put(request, copy)).catch(() => undefined);
      }
      return response;
    }).catch(() => caches.open(CACHE).then(async cache => (await cache.match(request)) || cache.match(ASSISTANT)).then(response => response || Response.error())));
    return;
  }
  // Installed app identity is mutable. Use the current manifest and icons when online,
  // keeping a cached copy only for offline startup. Hashed application bundles remain cache-first.
  if (INSTALL_METADATA.includes(url.pathname)) {
    event.respondWith(fetch(request, { cache: "no-store" }).then(async response => {
      if (response.ok) {
        await caches.open(CACHE).then(cache => cache.put(request, response.clone())).catch(() => undefined);
      }
      return response;
    }).catch(async () => (await (await caches.open(CACHE)).match(request, { ignoreSearch: true })) || Response.error()));
    return;
  }
  if (!SHELL.includes(url.pathname) && !url.pathname.startsWith(`${BASE}assets/`)) return;
  event.respondWith(caches.open(CACHE).then(cache => cache.match(request)).then(cached => cached || fetch(request).then(response => {
    if (response.ok) {
      const copy = response.clone();
      void caches.open(CACHE).then(cache => cache.put(request, copy));
    }
    return response;
  })));
});
