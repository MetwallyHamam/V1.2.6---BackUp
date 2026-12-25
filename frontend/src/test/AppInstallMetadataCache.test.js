import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { expect, test, vi } from "vitest";

const scope = "https://example.test/MILLENSYS/MIHUB/";
const source = readFileSync("public/sw.js", "utf8");

function serviceWorker() {
  const listeners = new Map();
  const cached = new Response("old icon or manifest");
  const fresh = new Response("new icon or manifest");
  const cache = { match: vi.fn(async () => cached), put: vi.fn(async () => undefined) };
  const fetch = vi.fn(async () => fresh);
  runInNewContext(source, {
    URL, Request, Response, fetch,
    self: {
      registration: { scope }, location: { origin: "https://example.test" },
      addEventListener: (type, listener) => listeners.set(type, listener),
    },
    caches: { open: async () => cache },
  });
  function request(path, mode) {
    let result;
    listeners.get("fetch")?.({
      request: mode ? { url: new URL(path, scope).href, mode, method: "GET", headers: new Headers() }
        : new Request(new URL(path, scope)),
      respondWith: (response) => { result = response; },
    });
    if (!result) throw new Error("Service worker did not handle the request");
    return result;
  }
  return { cache, cached, fresh, fetch, request };
}

test.each(["mihub.webmanifest", "manifest.webmanifest", "mihub-brand-icon-512.png?v=20261218-teal", "support-assistant-icon-192.png?v=20261218-headset"])(
  "refreshes installation metadata online for %s and uses its cache offline", async path => {
    const worker = serviceWorker();
    expect(await worker.request(path)).toBe(worker.fresh);
    expect(worker.fetch).toHaveBeenCalledWith(expect.any(Request), { cache: "no-store" });
    expect(worker.cache.put).toHaveBeenCalledTimes(1);
    expect(worker.cache.match).not.toHaveBeenCalled();
    worker.fetch.mockRejectedValueOnce(new Error("offline"));
    expect(await worker.request(path)).toBe(worker.cached);
  },
);

test("preserves the offline Assistant shell after an HTTP maintenance response", async () => {
  const worker = serviceWorker();
  const shell = new Response("Assistant shell", { headers: { "Content-Type": "text/html; charset=utf-8" } });
  worker.fetch.mockResolvedValueOnce(shell);
  expect(await worker.request("support-assistant-app", "navigate")).toBe(shell);
  await vi.waitFor(() => expect(worker.cache.put).toHaveBeenCalledTimes(1));
  worker.fetch.mockResolvedValueOnce(new Response("Maintenance", { status: 503, headers: { "Content-Type": "text/html" } }));
  expect((await worker.request("support-assistant-app", "navigate")).status).toBe(503);
  worker.fetch.mockRejectedValueOnce(new Error("offline"));
  expect(await worker.request("support-assistant-app", "navigate")).toBe(worker.cached);
  expect(worker.cache.put).toHaveBeenCalledTimes(1);
});

test("keeps versioned JavaScript bundles cache-first", async () => {
  const worker = serviceWorker();
  expect(await worker.request("assets/index-abc123.js")).toBe(worker.cached);
  expect(worker.fetch).not.toHaveBeenCalled();
});


test("both installed apps launch Support Assistant with distinct app identities", () => {
  const manifests = ["mihub.webmanifest", "manifest.webmanifest"].map(name =>
    JSON.parse(readFileSync(`public/${name}`, "utf8")),
  );
  expect(manifests.map(manifest => new URL(manifest.start_url, scope).pathname)).toEqual([
    "/MILLENSYS/MIHUB/support-assistant-app",
    "/MILLENSYS/MIHUB/support-assistant-app",
  ]);
  expect(manifests.map(manifest => manifest.id)).toEqual(["./", "./support-workspace"]);
});
