/* ==========================================================================
   First AIde — Service Worker ngoại tuyến (Gói 0 · Cache-First)
   Lưu sẵn toàn bộ vỏ ứng dụng, font chữ, biến màu và component UI.
   Lưu ý: Model MediaPipe 9 MB thuộc phạm vi Gói 3 (chưa lưu đệm tại đây).
   ========================================================================== */

const CACHE_NAME = "first-aide-app-v1";

const APP_SHELL_ASSETS = [
  "./",
  "./index.html",
  "./gallery.html",
  "./manifest.webmanifest",
  "./css/tokens.css",
  "./css/components.css",
  "./js/pwa.js",
  "./js/gallery.js",
  "./js/components/index.js",
  "./js/components/dom.js",
  "./js/components/icons.js",
  "./js/components/button.js",
  "./js/components/progress-bar.js",
  "./js/components/card-hero.js",
  "./js/components/card-module.js",
  "./js/components/level-step.js",
  "./js/components/status-chip.js",
  "./js/components/history-row.js",
  "./js/components/tab-bar.js",
  "./js/components/input.js",
  "./js/components/select.js",
  "./js/components/dialog.js",
  "./js/components/fab-115.js",
  "./js/components/pictogram.js",
  "./js/components/logo.js",
  "./js/components/qr.js",
  "./js/components/setup-condition.js",
  "./js/components/session-topbar.js",
  "./js/components/session-rate-ring.js",
  "./js/components/session-hold-timer.js",
  "./js/components/session-status-icon.js",
  "./js/components/session-status-band.js",
  "./js/components/session-danger-overlay.js",
  "./js/components/session-progress.js",
  "./js/components/session-hud.js",
  "./js/components/station-name-tile.js",
  "./js/components/web-station-card.js",
  "./js/components/web-student-cell.js",
  "./js/components/illustration.js",
  "./assets/fonts/fonts.css",
  "./assets/fonts/BeVietnamPro-400-latin-ext.woff2",
  "./assets/fonts/BeVietnamPro-400-latin.woff2",
  "./assets/fonts/BeVietnamPro-400-vietnamese.woff2",
  "./assets/fonts/BeVietnamPro-500-latin-ext.woff2",
  "./assets/fonts/BeVietnamPro-500-latin.woff2",
  "./assets/fonts/BeVietnamPro-500-vietnamese.woff2",
  "./assets/fonts/BeVietnamPro-600-latin-ext.woff2",
  "./assets/fonts/BeVietnamPro-600-latin.woff2",
  "./assets/fonts/BeVietnamPro-600-vietnamese.woff2",
  "./assets/fonts/BeVietnamPro-700-latin-ext.woff2",
  "./assets/fonts/BeVietnamPro-700-latin.woff2",
  "./assets/fonts/BeVietnamPro-700-vietnamese.woff2",
  "./assets/icons/icon-pwa.svg",
  "./assets/icons/icon-192.png",
  "./assets/icons/icon-512.png",
  "./assets/icons/icon-arrow-right.svg",
  "./assets/icons/icon-check.svg",
  "./assets/icons/icon-chevron-right.svg",
  "./assets/icons/icon-danger.svg",
  "./assets/icons/icon-fab-115.svg",
  "./assets/icons/icon-history.svg",
  "./assets/icons/icon-minus.svg",
  "./assets/icons/icon-pause.svg",
  "./assets/icons/icon-tab-ca-nhan.svg",
  "./assets/icons/icon-tab-tap.svg",
  "./assets/icons/icon-tab-tien-do.svg",
  "./assets/icons/icon-warning.svg",
  "./assets/pictograms/pictogram-bleed.svg",
  "./assets/pictograms/pictogram-camera.svg",
  "./assets/pictograms/pictogram-cpr.svg",
  "./assets/pictograms/pictogram-dat-may.svg",
  "./assets/pictograms/pictogram-giong-noi.svg",
  "./assets/pictograms/pictogram-rieng-tu.svg",
  "./assets/pictograms/pictogram-tay.svg",
  "./assets/pictograms/pictogram-trong.svg",
  "./assets/pictograms/pictogram-unlock-level3.svg",
  "./assets/pictograms/pictogram-xoay.svg",
  "./assets/illustrations/h1-ep-tim-len.svg",
  "./assets/illustrations/h1-ep-tim-xuong.svg",
  "./assets/illustrations/h2-dat-tay.svg",
  "./assets/illustrations/h3-cam-mau.svg",
  "./assets/illustrations/h4-dat-may.svg",
  "./assets/illustrations/h5-ao.svg",
  "./assets/illustrations/h5-bup-be.svg",
  "./assets/illustrations/h5-goi.svg",
  "./assets/illustrations/h5-khan.svg",
  "./assets/illustrations/h5-thu-bong.svg",
  "./assets/scene/camera-room-neutral.svg",
];

if (typeof self !== "undefined") {
  self.__APP_SHELL_ASSETS = APP_SHELL_ASSETS;
}

if (typeof self !== "undefined" && typeof self.addEventListener === "function") {
  self.addEventListener("install", (event) => {
    event.waitUntil(
      caches
        .open(CACHE_NAME)
        .then((cache) => cache.addAll(APP_SHELL_ASSETS))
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
              .filter((key) => key !== CACHE_NAME)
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
    if (url.origin !== self.location.origin) {
      return;
    }

    // Chưa lưu đệm file model nhận diện (.task / .wasm) ở Gói 0
    if (url.pathname.endsWith(".task") || url.pathname.endsWith(".wasm")) {
      return;
    }

    event.respondWith(
      caches.match(request, { ignoreSearch: true }).then((cached) => {
        if (cached) {
          return cached;
        }
        return fetch(request).then((networkResponse) => {
          if (networkResponse && networkResponse.status === 200) {
            const copy = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return networkResponse;
        });
      })
    );
  });
}
