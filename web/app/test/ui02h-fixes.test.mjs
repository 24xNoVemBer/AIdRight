import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { installDomShim } from "./dom-shim.js";
import { resetUidForTests } from "../js/components/index.js";
import { createRouter } from "../js/core/router.js";
import { createStorage } from "../js/core/storage.js";
import { createStore } from "../js/core/store.js";
import { SAMPLE_RESULT_PASS } from "../js/fixtures/common.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const APP_DIR = path.resolve(__dirname, "..");

function readCss(relPath) {
  return fs.readFileSync(path.join(APP_DIR, relPath), "utf8");
}

function createWindowEnv({ width, height, initialHash = "" }) {
  const doc = installDomShim();
  resetUidForTests();
  const root = doc.createElement("div");
  root.id = "app-root";
  doc.body.replaceChildren(root);

  const store = createStore({
    storage: createStorage({ indexedDB: null, localStorage: null }),
  });

  const fakeWin = {
    innerWidth: width,
    innerHeight: height,
    location: { search: "", hash: initialHash },
    _handlers: new Map(),
    addEventListener(type, fn) {
      this._handlers.set(type, fn);
    },
    removeEventListener(type) {
      this._handlers.delete(type);
    },
    matchMedia() {
      return {
        matches: height > width,
        addEventListener() {},
        removeEventListener() {},
      };
    },
  };

  const prevWin = globalThis.window;
  globalThis.window = fakeWin;
  const router = createRouter({ root, store, doc, win: fakeWin });

  return {
    doc,
    root,
    store,
    fakeWin,
    router,
    cleanup() {
      router.stop();
      if (prevWin === undefined) {
        delete globalThis.window;
      } else {
        globalThis.window = prevWin;
      }
    },
  };
}

test("#1: b7-tom-tat not-found gắn data-v2-mode=practice và goi5.css bảo đảm tương phản nền tối bằng token", async () => {
  const env = createWindowEnv({ width: 844, height: 390 });
  try {
    await env.router.go("b7-tom-tat", { id: "khong-ton-tai" });
    const summary = env.root.querySelector(".b7-summary");
    assert.ok(summary);
    assert.equal(summary.getAttribute("data-state"), "not-found");
    assert.equal(summary.getAttribute("data-v2-mode"), "practice");
  } finally {
    env.cleanup();
  }

  const goi5Css = readCss("css/screens/goi5.css");
  assert.match(goi5Css, /\.b7-summary\[data-state="not-found"\]\s+\.result-header__title\s*\{[^}]*var\(--color-session-text\)/s);
  assert.match(goi5Css, /\.b7-summary\[data-state="not-found"\]\s+\.goi5-back-btn\s*\{[^}]*var\(--v2-text-brand\)/s);
  assert.match(goi5Css, /\.b7-summary\[data-state="not-found"\]\s+\.goi5-empty-desc,\s*\.b7-summary\[data-state="not-found"\]\s+\.result-disclaimer\s*\{[^}]*var\(--color-session-text-secondary\)/s);
});

test("#2 & #13: goi5.css dùng chiều cao đáp ứng cho b7-tom-tat (640/568) và sticky .result-actions cho b7-ket-qua", () => {
  const goi5Css = readCss("css/screens/goi5.css");
  assert.match(goi5Css, /\.b7-summary\s*\{[^}]*height:\s*min\(390px,\s*100dvh\)/s);
  assert.match(goi5Css, /\.b7-summary\s+\.session-warning-band\s*\{[^}]*flex-shrink:\s*0/s);
  assert.match(goi5Css, /@media\s*\(max-height:\s*380px\)[\s\S]*?\.b7-summary__headline\s*\{[^}]*clamp\(28px,\s*8dvh,\s*52px\)/s);
  assert.doesNotMatch(goi5Css, /\.b7-summary__stage\s*\{[^}]*height:\s*262px/s);

  assert.match(goi5Css, /\.app-frame--scroll\s+\.result-actions\s*\{[^}]*position:\s*sticky;[^}]*bottom:\s*0;[^}]*background-color:\s*var\(--v2-bg-app\);[^}]*border-top:\s*1px solid var\(--v2-border-default\)/s);
});

test("#3 & #4: shell.css không ép min-height 844 trên màn thấp hơn 844; goi1.css chừa đáy cho FAB 115", () => {
  const shellCss = readCss("css/shell.css");
  assert.match(shellCss, /body\[data-framed="false"\]\s+#app-root\[data-orientation="portrait"\]\s*\{[^}]*min-height:\s*min\(844px,\s*100dvh\)/s);
  assert.match(shellCss, /@media\s*\(max-width:\s*479px\)\s+and\s+\(max-height:\s*843px\)[\s\S]*?#app-root\[data-orientation="portrait"\]\s*>\s*\.app-frame\s*\{[^}]*height:\s*100dvh/s);
  assert.match(shellCss, /@media\s*\(max-width:\s*479px\)\s+and\s+\(max-height:\s*843px\)[\s\S]*?#app-root\[data-orientation="portrait"\]\s*>\s*\.app-frame--scroll\s*\{[^}]*min-height:\s*100dvh/s);

  const goi1Css = readCss("css/screens/goi1.css");
  assert.match(goi1Css, /\[data-screen="home"\]\s+\.app-scroll[\s\S]*?padding-bottom:\s*var\(--space-88\)/s);
});

test("#8: b7-tom-tat gọi checkPortrait() ngay khi mount ở màn dọc và giữ nguyên khi mở ở màn ngang", async () => {
  // 1. Dọc (390×844) -> tự chuyển sang b7-ket-qua sau 120ms mà không cần sự kiện resize
  const portraitEnv = createWindowEnv({ width: 390, height: 844 });
  try {
    await portraitEnv.store.addSessionResult({ ...SAMPLE_RESULT_PASS, id: "portrait-auto-id" });
    await portraitEnv.router.go("b7-tom-tat", { id: "portrait-auto-id" });
    assert.equal(portraitEnv.router.getCurrentHash(), "#/b7-tom-tat?id=portrait-auto-id");

    await new Promise((r) => setTimeout(r, 170));
    assert.equal(portraitEnv.router.getCurrentHash(), "#/b7-ket-qua?id=portrait-auto-id");
  } finally {
    portraitEnv.cleanup();
  }

  // 2. Ngang (568×320) -> giữ nguyên ở b7-tom-tat
  const landscapeEnv = createWindowEnv({ width: 568, height: 320 });
  try {
    await landscapeEnv.store.addSessionResult({ ...SAMPLE_RESULT_PASS, id: "landscape-stay-id" });
    await landscapeEnv.router.go("b7-tom-tat", { id: "landscape-stay-id" });
    await new Promise((r) => setTimeout(r, 170));
    assert.equal(landscapeEnv.router.getCurrentHash(), "#/b7-tom-tat?id=landscape-stay-id");
  } finally {
    landscapeEnv.cleanup();
  }
});
