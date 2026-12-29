import { appStore } from "./core/store.js";
import { createRouter, isDesktopFrameEnabled, parseHash } from "./core/router.js";
import { installAudioUnlock } from "./session/audio-context.js";

const ACTIVE_SESSION_SCREENS = new Set([
  "b4-can-chinh",
  "b5-muc-tieu",
  "b6-cpr",
  "b6-cam-mau",
  "b6x",
]);

const BOUND_SW_CLEANUPS = new WeakMap();

/**
 * Kiểm tra người dùng có đang ở giữa phiên tập B4–B6 hay không.
 * Khi đang ở B4–B6, tuyệt đối không tự tải lại trang giữa chừng.
 */
export function isMidSessionRoute({
  win = typeof window !== "undefined" ? window : null,
  doc = typeof document !== "undefined" ? document : null,
} = {}) {
  const screenAttr = doc?.body?.getAttribute?.("data-screen-id") || "";
  if (ACTIVE_SESSION_SCREENS.has(screenAttr)) {
    return true;
  }
  const rawHash = win?.location?.hash || "";
  const rawSearch = win?.location?.search || "";
  const { id } = parseHash(rawHash, rawSearch);
  return ACTIVE_SESSION_SCREENS.has(id);
}

async function fetchPrecacheVersion(fetchFn) {
  if (typeof fetchFn !== "function") {
    return "";
  }
  try {
    const res = await fetchFn("./precache.json", { cache: "no-store" });
    if (!res || !res.ok || typeof res.json !== "function") {
      return "";
    }
    const data = await res.json();
    return data && typeof data.version === "string" ? data.version.trim() : "";
  } catch {
    return "";
  }
}

export async function registerAppServiceWorker(options = {}) {
  const nav =
    options.nav !== undefined
      ? options.nav
      : typeof navigator !== "undefined"
        ? navigator
        : null;
  if (!nav || !("serviceWorker" in nav) || !nav.serviceWorker) {
    return null;
  }

  const win =
    options.win !== undefined
      ? options.win
      : typeof window !== "undefined"
        ? window
        : null;
  const doc =
    options.doc !== undefined
      ? options.doc
      : typeof document !== "undefined"
        ? document
        : null;
  const fetchFn =
    options.fetchImpl !== undefined
      ? options.fetchImpl
      : typeof fetch === "function"
        ? fetch
        : null;
  const reloadPage =
    typeof options.reload === "function"
      ? options.reload
      : () => {
          win?.location?.reload?.();
        };

  const swContainer = nav.serviceWorker;
  const prevCleanup = BOUND_SW_CLEANUPS.get(swContainer);
  if (prevCleanup) {
    prevCleanup();
  }

  let hadController = Boolean(swContainer.controller);
  let hasReloaded = false;
  let deferredReloadPending = false;

  const tryDeferredReload = () => {
    if (!deferredReloadPending || hasReloaded) {
      return;
    }
    if (isMidSessionRoute({ win, doc })) {
      return;
    }
    deferredReloadPending = false;
    hasReloaded = true;
    win?.removeEventListener?.("hashchange", tryDeferredReload);
    reloadPage();
  };

  const handleControllerChange = () => {
    if (!hadController) {
      hadController = true;
      return;
    }
    if (hasReloaded) {
      return;
    }
    if (isMidSessionRoute({ win, doc })) {
      if (!deferredReloadPending) {
        deferredReloadPending = true;
        win?.addEventListener?.("hashchange", tryDeferredReload);
      }
      return;
    }
    hasReloaded = true;
    reloadPage();
  };

  if (typeof swContainer.addEventListener === "function") {
    swContainer.addEventListener("controllerchange", handleControllerChange);
    BOUND_SW_CLEANUPS.set(swContainer, () => {
      swContainer.removeEventListener?.("controllerchange", handleControllerChange);
      win?.removeEventListener?.("hashchange", tryDeferredReload);
    });
  }

  try {
    const version = await fetchPrecacheVersion(fetchFn);
    const swUrl = version ? `./sw.js?v=${encodeURIComponent(version)}` : "./sw.js";
    return await swContainer.register(swUrl, { scope: "./" });
  } catch (err) {
    console.warn(err);
    return null;
  }
}

export async function mountAppShell(customRoot) {
  if (typeof document === "undefined") {
    return null;
  }
  const root = customRoot || document.getElementById("app-root");
  if (!root) {
    return null;
  }

  if (typeof window !== "undefined") {
    document.body.setAttribute(
      "data-framed",
      isDesktopFrameEnabled(window.location) ? "true" : "false"
    );
  }

  await appStore.init();

  const router = createRouter({
    root,
    store: appStore,
  });

  if (typeof window !== "undefined") {
    window.__FA_STORE__ = appStore;
    window.__FA_ROUTER__ = router;
  }

  await router.start();
  return router;
}

// Chỉ dựng app khi trang có #app-root (index.html). Trang khác (dev.html) chỉ import registerAppServiceWorker.
if (
  typeof window !== "undefined" &&
  typeof document !== "undefined" &&
  document.getElementById?.("app-root")
) {
  installAudioUnlock(document);
  mountAppShell();
  registerAppServiceWorker();
}
