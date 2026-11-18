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
    console.warn(err);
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
    el("h1", { className: "home-header__title" }, "First AIde"),
    el(
      "p",
      { className: "shell-placeholder__desc" },
      "Huấn luyện sơ cứu Hồi sinh tim phổi (CPR) và cầm máu bằng camera trực tiếp trên máy."
    ),
    createButton({
      label: "Thư viện thành phần",
      kind: "primary",
      icon: "arrow-right",
      href: "./gallery.html",
    }),
  ]);

  root.replaceChildren(shell);
}

mountAppShell();
registerAppServiceWorker();
