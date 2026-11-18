import { el } from "./components/dom.js";
import { createLogo } from "./components/logo.js";
import { createButton } from "./components/button.js";

export async function registerAppServiceWorker() {
  if (!("serviceWorker" in navigator)) {
    return null;
  }
  try {
    return await navigator.serviceWorker.register("./sw.js", { scope: "./" });
  } catch (err) {
    console.warn("Không đăng ký được Service Worker:", err);
    return null;
  }
}

function mountAppShell() {
  const root = document.getElementById("app-root");
  if (!root) {
    return;
  }

  const shell = el("main", { className: "shell-placeholder", id: "main-content" }, [
    createLogo({ showMark: true }),
    el("h1", { className: "home-header__title" }, "Khung ứng dụng sẵn sàng"),
    el(
      "p",
      { className: "shell-placeholder__desc" },
      "Gói nền tảng PWA, hệ biến thiết kế và thư viện thành phần giao diện hoạt động ngoại tuyến."
    ),
    createButton({
      label: "Mở trang trưng bày thành phần",
      kind: "primary",
      icon: "arrow-right",
      href: "./gallery.html",
    }),
  ]);

  root.replaceChildren(shell);
}

mountAppShell();
registerAppServiceWorker();
