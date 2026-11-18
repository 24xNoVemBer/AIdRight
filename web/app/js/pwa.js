import { appStore } from "./core/store.js";
import { createRouter, isDesktopFrameEnabled } from "./core/router.js";

export async function registerAppServiceWorker() {
  if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) {
    return null;
  }
  try {
    return await navigator.serviceWorker.register("./sw.js", { scope: "./" });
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

if (typeof window !== "undefined" && typeof document !== "undefined") {
  mountAppShell();
  registerAppServiceWorker();
}
