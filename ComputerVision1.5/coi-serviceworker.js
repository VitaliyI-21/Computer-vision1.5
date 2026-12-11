/*
 * Cross-Origin Isolation Service Worker
 * Потрібен для GitHub Pages: вмикає crossOriginIsolated → SharedArrayBuffer →
 * багатопотоковий ONNX Runtime WASM.
 * Based on: https://github.com/gzuidhof/coi-serviceworker (MIT)
 */

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));

self.addEventListener("fetch", (event) => {
  const req = event.request;

  // Chrome bug: only-if-cached + не same-origin кидає помилку
  if (req.cache === "only-if-cached" && req.mode !== "same-origin") return;

  event.respondWith(
    fetch(req)
      .then((response) => {
        // Opaque-відповіді (no-cors) не можна змінювати — віддаємо як є
        if (response.status === 0) return response;

        const headers = new Headers(response.headers);
        headers.set("Cross-Origin-Embedder-Policy", "require-corp");
        headers.set("Cross-Origin-Opener-Policy", "same-origin");
        // Дозволяє вбудовувати власні ресурси сайту в ізольований контекст
        if (!headers.has("Cross-Origin-Resource-Policy")) {
          headers.set("Cross-Origin-Resource-Policy", "cross-origin");
        }

        return new Response(response.body, {
          status: response.status,
          statusText: response.statusText,
          headers,
        });
      })
      .catch((e) => {
        console.error("[coi-sw]", e);
        return Response.error();
      })
  );
});
