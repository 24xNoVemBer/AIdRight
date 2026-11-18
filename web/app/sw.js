/* ==========================================================================
   First AIde — Service Worker ngoại tuyến (Cache theo version precache.json)
   Đọc { version, assets } từ ./precache.json (do tools/precache.mjs sinh tự động).
   Xoá cache cũ khi activate nhưng luôn giữ nguyên cache vision first-aide-vision-v1.
   ========================================================================== */

const APP_CACHE_PREFIX = "first-aide-app-";
const FALLBACK_CACHE_NAME = `${APP_CACHE_PREFIX}v1`;
const VISION_CACHE_NAME = "first-aide-vision-v1";
const PRECACHE_MANIFEST_URL = "./precache.json";

function readVersionFromWorkerLocation() {
  try {
    if (typeof self !== "undefined" && self.location) {
      const href =
        self.location.href ||
        (self.location.origin
          ? `${self.location.origin}${self.location.pathname || "/sw.js"}${self.location.search || ""}`
          : "");
      if (href) {
        const u = new URL(href);
        const v = u.searchParams ? u.searchParams.get("v") : null;
        if (v && v.trim()) {
          return v.trim();
        }
      }
    }
  } catch {
    // Bỏ qua khi môi trường kiểm thử không khai báo URL đầy đủ
  }
  return "";
}

function formatAppCacheName(version) {
  const clean = typeof version === "string" ? version.trim() : "";
  return clean ? `${APP_CACHE_PREFIX}${clean}` : FALLBACK_CACHE_NAME;
}

const initialLocationVersion = readVersionFromWorkerLocation();
let activeAppCacheName = initialLocationVersion
  ? formatAppCacheName(initialLocationVersion)
  : null;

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

async function loadPrecacheManifest() {
  const res = await fetch(PRECACHE_MANIFEST_URL, { cache: "no-store" });
  if (!res || typeof res.json !== "function") {
    throw new Error("Không tải được danh sách precache.json");
  }
  const parsed = await res.json();
  const assets = Array.isArray(parsed) ? parsed : parsed.assets || [];
  const manifestVersion =
    !Array.isArray(parsed) && parsed && typeof parsed.version === "string"
      ? parsed.version.trim()
      : "";
  const resolvedVersion = manifestVersion || initialLocationVersion;
  const cacheName = formatAppCacheName(resolvedVersion);
  activeAppCacheName = cacheName;

  if (typeof self !== "undefined") {
    self.__APP_SHELL_ASSETS = assets;
    self.__APP_CACHE_VERSION = resolvedVersion || "v1";
    self.__APP_CACHE_NAME = cacheName;
  }

  return { version: resolvedVersion, cacheName, assets };
}

async function resolveAppCacheName() {
  if (activeAppCacheName) {
    return activeAppCacheName;
  }
  try {
    const { cacheName } = await loadPrecacheManifest();
    return cacheName;
  } catch {
    try {
      const keys = await caches.keys();
      const existing = keys.find(
        (k) => k !== VISION_CACHE_NAME && k.startsWith(APP_CACHE_PREFIX)
      );
      if (existing) {
        activeAppCacheName = existing;
        return existing;
      }
    } catch {
      // ignore
    }
    return FALLBACK_CACHE_NAME;
  }
}

if (typeof self !== "undefined" && typeof self.addEventListener === "function") {
  self.addEventListener("install", (event) => {
    event.waitUntil(
      loadPrecacheManifest()
        .then(async ({ cacheName, assets }) => {
          const cache = await caches.open(cacheName);
          await cache.addAll(assets);
        })
        .then(() => self.skipWaiting())
    );
  });

  self.addEventListener("activate", (event) => {
    event.waitUntil(
      resolveAppCacheName()
        .then(async (currentCacheName) => {
          const keys = await caches.keys();
          await Promise.all(
            keys
              .filter(
                (key) => key !== currentCacheName && key !== VISION_CACHE_NAME
              )
              .map((key) => caches.delete(key))
          );
        })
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

    const isManifestCheck =
      !isVision &&
      (url.pathname.endsWith("/precache.json") || request.cache === "no-store");

    if (isManifestCheck) {
      event.respondWith(
        fetch(request)
          .then(async (networkResponse) => {
            if (networkResponse && networkResponse.status === 200) {
              const targetCacheName = await resolveAppCacheName();
              const copy = networkResponse.clone();
              const cache = await caches.open(targetCacheName);
              await cache.put(request, copy);
            }
            return networkResponse;
          })
          .catch(() => caches.match(request, { ignoreSearch: true }))
      );
      return;
    }

    event.respondWith(
      caches.match(request, { ignoreSearch: true }).then((cached) => {
        if (cached) {
          return cached;
        }
        return fetch(request).then(async (networkResponse) => {
          if (networkResponse && networkResponse.status === 200) {
            const targetCacheName = isVision
              ? VISION_CACHE_NAME
              : await resolveAppCacheName();
            const copy = networkResponse.clone();
            caches.open(targetCacheName).then((cache) => cache.put(request, copy));
          }
          return networkResponse;
        });
      })
    );
  });
}
