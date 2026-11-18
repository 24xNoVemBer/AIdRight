/* ==========================================================================
   First AIde — Service Worker ngoại tuyến (Gói 0b · Cache-First + precache.json)
   Đọc danh sách tệp từ ./precache.json (do tools/precache.mjs sinh tự động).
   Lưu ý: Model MediaPipe 9 MB (.task / .wasm) thuộc phạm vi Gói 3.
   ========================================================================== */

const CACHE_NAME = "first-aide-app-v1";
const VISION_CACHE_NAME = "first-aide-vision-v1";
const PRECACHE_MANIFEST_URL = "./precache.json";

function isVisionRuntimeUrl(url) {
  if (
    url.hostname === "cdn.jsdelivr.net" &&
    url.pathname.includes("/@mediapipe/tasks-vision")
  ) {
    return true;
  }
  if (
    url.hostname === "storage.googleapis.com" &&
    url.pathname.includes("/mediapipe-models/pose_landmarker/")
  ) {
    return true;
  }
  if (
    url.origin === self.location.origin &&
    (url.pathname.endsWith(".task") || url.pathname.endsWith(".wasm"))
  ) {
    return true;
  }
  return false;
}

async function loadPrecacheAssets() {
  const res = await fetch(PRECACHE_MANIFEST_URL, { cache: "no-store" });
  if (!res || typeof res.json !== "function") {
    throw new Error("Không tải được danh sách precache.json");
  }
  const parsed = await res.json();
  const assets = Array.isArray(parsed) ? parsed : parsed.assets || [];
  if (typeof self !== "undefined") {
    self.__APP_SHELL_ASSETS = assets;
  }
  return assets;
}

if (typeof self !== "undefined" && typeof self.addEventListener === "function") {
  self.addEventListener("install", (event) => {
    event.waitUntil(
      Promise.all([caches.open(CACHE_NAME), loadPrecacheAssets()])
        .then(([cache, assets]) => cache.addAll(assets))
        .then(() => self.skipWaiting())
    );
  });

  self.addEventListener("activate", (event) => {
    event.waitUntil(
      caches
        .keys()
        .then((keys) =>
          Promise.all(
            keys
              .filter((key) => key !== CACHE_NAME && key !== VISION_CACHE_NAME)
              .map((key) => caches.delete(key))
          )
        )
        .then(() => self.clients.claim())
    );
  });

  self.addEventListener("fetch", (event) => {
    const { request } = event;
    if (request.method !== "GET") {
      return;
    }

    const url = new URL(request.url);
    const isVision = isVisionRuntimeUrl(url);

    if (!isVision && url.origin !== self.location.origin) {
      return;
    }

    const targetCacheName = isVision ? VISION_CACHE_NAME : CACHE_NAME;

    event.respondWith(
      caches.match(request, { ignoreSearch: true }).then((cached) => {
        if (cached) {
          return cached;
        }
        return fetch(request).then((networkResponse) => {
          if (networkResponse && networkResponse.status === 200) {
            const copy = networkResponse.clone();
            caches.open(targetCacheName).then((cache) => cache.put(request, copy));
          }
          return networkResponse;
        });
      })
    );
  });
}
