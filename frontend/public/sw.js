const BASE = new URL(self.registration.scope).pathname;
const CACHE = `support-assistant-shell-v4:${BASE}`;
const LEGACY_CACHE = "support-assistant-shell-v3";
const ASSISTANT = `${BASE}support-assistant-app`;
const SHELL = [ASSISTANT, `${BASE}manifest.webmanifest`, `${BASE}support-hub-login.webp`];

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
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", event => {
  event.waitUntil(caches.delete(LEGACY_CACHE).then(() => self.clients.claim()));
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
      const copy = response.clone();
      void caches.open(CACHE).then(cache => cache.put(request, copy));
      return response;
    }).catch(() => caches.open(CACHE).then(async cache => (await cache.match(request)) || cache.match(ASSISTANT)).then(response => response || Response.error())));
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
