import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";
import { installDomShim } from "./dom-shim.js";
import { createStorage } from "../js/core/storage.js";
import { createStore } from "../js/core/store.js";
import { createRouter } from "../js/core/router.js";
import { SCREEN_MANIFEST } from "../js/screens/manifest.js";
import { isMidSessionRoute, registerAppServiceWorker } from "../js/pwa.js";
import b4Screen from "../js/screens/goi3/b4-can-chinh.js";
import b5Screen from "../js/screens/goi3/b5-muc-tieu.js";
import {
  writePrecacheFile,
  computePrecacheVersion,
  buildPrecacheAssets,
} from "../tools/precache.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const APP_DIR = path.resolve(__dirname, "..");

function createMemoryCaches() {
  const buckets = new Map();
  return {
    buckets,
    async open(name) {
      if (!buckets.has(name)) {
        buckets.set(name, new Map());
      }
      const bucket = buckets.get(name);
      return {
        async addAll(urls) {
          for (const u of urls) {
            bucket.set(u, { status: 200, body: `cached:${name}:${u}` });
          }
        },
        async put(req, res) {
          const key = typeof req === "string" ? req : req.url;
          bucket.set(key, res);
        },
        async match(req) {
          const key = typeof req === "string" ? req : req.url;
          return bucket.get(key) || null;
        },
      };
    },
    async keys() {
      return [...buckets.keys()];
    },
    async delete(name) {
      return buckets.delete(name);
    },
    async match(req) {
      const rawUrl = typeof req === "string" ? req : req.url;
      let rel = rawUrl;
      try {
        const u = new URL(rawUrl);
        rel = "." + u.pathname.replace(/^\/web\/app/, "");
      } catch {
        // giữ nguyên chuỗi tương đối
      }
      for (const bucket of buckets.values()) {
        if (bucket.has(rawUrl)) {
          return bucket.get(rawUrl);
        }
        if (bucket.has(rel)) {
          return bucket.get(rel);
        }
      }
      return null;
    },
  };
}

test("Mục 1 · precache.mjs: sinh trường version theo nội dung tệp; đổi một tệp thì version đổi ngay", () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "fa-precache-test-"));
  try {
    fs.mkdirSync(path.join(tmpDir, "js"), { recursive: true });
    fs.mkdirSync(path.join(tmpDir, "css"), { recursive: true });
    fs.writeFileSync(path.join(tmpDir, "index.html"), "<!doctype html><title>v1</title>\n", "utf8");
    fs.writeFileSync(path.join(tmpDir, "js", "app.js"), "export const V = 1;\n", "utf8");
    fs.writeFileSync(path.join(tmpDir, "css", "tokens.css"), ":root { --space-4: 4px; }\n", "utf8");

    const first = writePrecacheFile(tmpDir);
    assert.equal(typeof first.version, "string");
    assert.ok(first.version.length >= 8);
    assert.ok(Array.isArray(first.assets));
    assert.equal(first.assets.includes("./js/app.js"), true);

    const parsed1 = JSON.parse(fs.readFileSync(path.join(tmpDir, "precache.json"), "utf8"));
    assert.equal(parsed1.version, first.version);
    assert.deepEqual(parsed1.assets, first.assets);

    // Chạy lại không đổi nội dung -> version giữ nguyên ổn định
    const repeat = writePrecacheFile(tmpDir);
    assert.equal(repeat.version, first.version);

    // Đổi nội dung một tệp -> version bắt buộc thay đổi
    fs.writeFileSync(path.join(tmpDir, "js", "app.js"), "export const V = 2;\n", "utf8");
    const second = writePrecacheFile(tmpDir);
    assert.notEqual(second.version, first.version);

    // Thêm một tệp mới -> version tiếp tục thay đổi
    fs.writeFileSync(path.join(tmpDir, "js", "extra.js"), "export const EXTRA = true;\n", "utf8");
    const thirdAssets = buildPrecacheAssets(tmpDir);
    const thirdVersion = computePrecacheVersion(tmpDir, thirdAssets);
    assert.notEqual(thirdVersion, second.version);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test("Mục 1 · sw.js: đặt tên cache theo version, skipWaiting + clients.claim, xoá cache cũ khi activate nhưng giữ nguyên first-aide-vision-v1", async () => {
  const swCode = fs.readFileSync(path.join(APP_DIR, "sw.js"), "utf8");
  const cachesMock = createMemoryCaches();

  // Giả lập máy người dùng đang có cache bản cũ và cache bộ nhận diện MediaPipe 9 MB
  const legacyAppCache = await cachesMock.open("first-aide-app-v1");
  await legacyAppCache.put("./index.html", { status: 200, body: "old-v1-html" });

  const prevHashCache = await cachesMock.open("first-aide-app-1111aaaa2222");
  await prevHashCache.put("./index.html", { status: 200, body: "old-hash-html" });

  const visionCache = await cachesMock.open("first-aide-vision-v1");
  const modelUrl =
    "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_full/float16/1/pose_landmarker_full.task";
  await visionCache.put(modelUrl, { status: 200, body: "9MB-VISION-MODEL" });

  let skipWaitingCalled = 0;
  let clientsClaimCalled = 0;
  const listeners = new Map();
  const nextVersion = "9999bbbb8888";

  const sandbox = {
    URL,
    Promise,
    caches: cachesMock,
    fetch: async (req) => {
      const reqUrl = typeof req === "string" ? req : req.url;
      if (reqUrl === "./precache.json" || String(reqUrl).endsWith("/precache.json")) {
        return {
          ok: true,
          status: 200,
          url: reqUrl,
          async json() {
            return {
              version: nextVersion,
              assets: ["./", "./index.html", "./js/pwa.js"],
            };
          },
          clone() {
            return this;
          },
        };
      }
      return {
        ok: true,
        status: 200,
        url: reqUrl,
        body: `net:${reqUrl}`,
        clone() {
          return this;
        },
      };
    },
    self: {
      location: {
        origin: "http://localhost:8123",
        pathname: "/web/app/sw.js",
        search: `?v=${nextVersion}`,
      },
      skipWaiting() {
        skipWaitingCalled += 1;
      },
      clients: {
        claim() {
          clientsClaimCalled += 1;
        },
      },
      addEventListener(type, fn) {
        listeners.set(type, fn);
      },
    },
  };

  vm.runInNewContext(swCode, sandbox, { filename: "sw.js" });

  let installDone;
  listeners.get("install")({
    waitUntil(p) {
      installDone = p;
    },
  });
  await installDone;

  assert.equal(skipWaitingCalled, 1);
  assert.equal(sandbox.self.__APP_CACHE_NAME, `first-aide-app-${nextVersion}`);
  assert.equal(cachesMock.buckets.has(`first-aide-app-${nextVersion}`), true);

  let activateDone;
  listeners.get("activate")({
    waitUntil(p) {
      activateDone = p;
    },
  });
  await activateDone;

  assert.equal(clientsClaimCalled, 1);
  assert.equal(cachesMock.buckets.has("first-aide-app-v1"), false, "Cache v1 cố định phải bị xoá");
  assert.equal(
    cachesMock.buckets.has("first-aide-app-1111aaaa2222"),
    false,
    "Cache bản băm cũ phải bị xoá"
  );
  assert.equal(
    cachesMock.buckets.has(`first-aide-app-${nextVersion}`),
    true,
    "Cache bản mới phải còn nguyên"
  );
  assert.equal(
    cachesMock.buckets.has("first-aide-vision-v1"),
    true,
    "Cache vision 9 MB bắt buộc còn nguyên"
  );
  assert.deepEqual(await visionCache.match(modelUrl), {
    status: 200,
    body: "9MB-VISION-MODEL",
  });

  // Truy vấn tệp app trả đúng bản mới từ cache mới
  let fetchResPromise;
  listeners.get("fetch")({
    request: { method: "GET", url: "http://localhost:8123/web/app/index.html" },
    respondWith(p) {
      fetchResPromise = p;
    },
  });
  const res = await fetchResPromise;
  assert.equal(res.body, `cached:first-aide-app-${nextVersion}:./index.html`);
});

test("Mục 1 · pwa.js controllerchange: tự tải lại đúng một lần khi có SW mới và không tải lại giữa phiên tập B4–B6", async () => {
  function createSwHarness({ initialHash = "/home", hasExistingController = true } = {}) {
    const swListeners = new Map();
    const winListeners = new Map();
    let reloadCount = 0;
    let registeredUrl = "";

    const win = {
      location: {
        search: "",
        hash: initialHash,
        reload() {
          reloadCount += 1;
        },
      },
      addEventListener(type, fn) {
        winListeners.set(type, fn);
      },
      removeEventListener(type, fn) {
        if (winListeners.get(type) === fn) {
          winListeners.delete(type);
        }
      },
    };

    const doc = {
      body: {
        _screenId: "",
        getAttribute(attr) {
          return attr === "data-screen-id" ? this._screenId : null;
        },
      },
    };

    const nav = {
      serviceWorker: {
        controller: hasExistingController ? { state: "activated" } : null,
        addEventListener(type, fn) {
          swListeners.set(type, fn);
        },
        removeEventListener(type, fn) {
          if (swListeners.get(type) === fn) {
            swListeners.delete(type);
          }
        },
        async register(url) {
          registeredUrl = url;
          return { scope: "./" };
        },
      },
    };

    const fetchImpl = async () => ({
      ok: true,
      async json() {
        return { version: "v20261118" };
      },
    });

    return {
      win,
      doc,
      nav,
      fetchImpl,
      getReloadCount: () => reloadCount,
      getRegisteredUrl: () => registeredUrl,
      emitControllerChange: () => swListeners.get("controllerchange")?.(),
      emitHashChange: () => winListeners.get("hashchange")?.(),
    };
  }

  // 1. Lần cài đặt đầu tiên (chưa từng có controller) -> không reload; lần cập nhật tiếp theo -> reload đúng 1 lần
  const firstInstall = createSwHarness({
    initialHash: "/home",
    hasExistingController: false,
  });
  await registerAppServiceWorker(firstInstall);
  assert.equal(firstInstall.getRegisteredUrl(), "./sw.js?v=v20261118");
  firstInstall.emitControllerChange();
  assert.equal(firstInstall.getReloadCount(), 0);
  firstInstall.emitControllerChange();
  assert.equal(firstInstall.getReloadCount(), 1);
  firstInstall.emitControllerChange();
  assert.equal(firstInstall.getReloadCount(), 1);

  // 2. Trang đã có SW cũ ở màn ngoài phiên tập -> reload ngay đúng 1 lần duy nhất
  const normalUpdate = createSwHarness({
    initialHash: "/a1-module?state=cpr",
    hasExistingController: true,
  });
  await registerAppServiceWorker(normalUpdate);
  normalUpdate.emitControllerChange();
  normalUpdate.emitControllerChange();
  assert.equal(normalUpdate.getReloadCount(), 1);

  // 3. Đang ở giữa phiên tập B4–B6 -> TUYỆT ĐỐI không tải lại giữa phiên; chỉ tải lại 1 lần sau khi rời B4–B6
  for (const sessionRoute of [
    "/b4-can-chinh",
    "/b5-muc-tieu",
    "/b6-cpr",
    "/b6-cam-mau",
    "/b6x",
  ]) {
    const inSession = createSwHarness({
      initialHash: sessionRoute,
      hasExistingController: true,
    });
    assert.equal(isMidSessionRoute({ win: inSession.win, doc: inSession.doc }), true);
    await registerAppServiceWorker(inSession);

    inSession.emitControllerChange();
    assert.equal(
      inSession.getReloadCount(),
      0,
      `Không được tải lại trang khi đang ở màn ${sessionRoute}`
    );

    // Chuyển giữa B4 -> B5 -> B6 vẫn không tải lại
    inSession.win.location.hash = "/b6-cpr";
    inSession.emitHashChange();
    assert.equal(inSession.getReloadCount(), 0);

    // Sang B7 (kết thúc phiên) -> tự tải lại đúng 1 lần
    inSession.win.location.hash = "/b7-tom-tat?state=dat";
    inSession.emitHashChange();
    assert.equal(inSession.getReloadCount(), 1);

    inSession.win.location.hash = "/home";
    inSession.emitHashChange();
    assert.equal(inSession.getReloadCount(), 1);
  }
});

test("Mục 2 · B4 chế độ giả (mọi giá trị fake): không chạm navigator.mediaDevices, không gọi createVision, chỉ hiện khung căn chỉnh", async () => {
  const doc = installDomShim();
  const root = doc.createElement("div");
  root.id = "app-root";
  doc.body.replaceChildren(root);

  const originalNavigatorDesc = Object.getOwnPropertyDescriptor(globalThis, "navigator");
  let mediaDevicesAccessCount = 0;

  const trappedNavigator = {};
  Object.defineProperty(trappedNavigator, "mediaDevices", {
    configurable: true,
    enumerable: true,
    get() {
      mediaDevicesAccessCount += 1;
      throw new Error("Cấm truy cập navigator.mediaDevices ở chế độ giả!");
    },
  });
  Object.defineProperty(globalThis, "navigator", {
    configurable: true,
    writable: true,
    value: trappedNavigator,
  });

  const store = createStore({
    storage: createStorage({ indexedDB: null, localStorage: null }),
  });
  const win = {
    location: { search: "", hash: "" },
    innerWidth: 844,
    innerHeight: 390,
    addEventListener() {},
    removeEventListener() {},
  };

  let calibrationStore;
  const router = createRouter({
    root,
    store,
    doc,
    win,
    manifest: SCREEN_MANIFEST,
    moduleLoader: async (_modulePath, entry) => {
      if (entry.id === "b4-can-chinh") {
        return { ...b4Screen, render(ctx) {
          calibrationStore = ctx.store;
          return b4Screen.render(ctx);
        } };
      }
      if (entry.id === "b5-muc-tieu") {
        return b5Screen;
      }
      return null;
    },
  });

  try {
    const fakeCases = [
      { module: "cpr", fake: "1", fast: "1" },
      { module: "cpr", fake: "dung-nhip", fast: "1" },
      { module: "cpr", fake: "cham", fast: "1" },
      { module: "cam-mau", fake: "1", fast: "1" },
      { module: "cam-mau", fake: "nhac-tay", fast: "1" },
      { state: "chua-dat", fake: "1", fast: "1" },
    ];

    for (const params of fakeCases) {
      await router.go("b4-can-chinh", params);
      await new Promise((r) => setTimeout(r, 25));

      assert.equal(
        mediaDevicesAccessCount,
        0,
        `B4 chế độ giả (${JSON.stringify(params)}) không được chạm navigator.mediaDevices`
      );
      assert.equal(
        root.querySelector("video"),
        null,
        "B4 chế độ giả không được gắn thẻ <video>"
      );
      const camera = root.querySelector(".practice__camera");
      assert.ok(camera.querySelector(".practice__guide"));
      assert.equal(camera.querySelector("img"), null);
      assert.equal(camera.textContent, "");
      assert.equal(root.querySelector(".session-camera__scrim"), null);

      const visionHandle = calibrationStore.getActiveVision();
      assert.equal(store.getActiveVision(), null, "Vision mẫu chỉ tồn tại trong luồng mẫu");
      assert.notEqual(visionHandle, null);
      assert.equal(visionHandle.isFake, true);
      assert.equal(visionHandle.video, null);

      visionHandle.close();
      calibrationStore.clearActiveVision();
    }
  } finally {
    router.stop();
    if (originalNavigatorDesc) {
      Object.defineProperty(globalThis, "navigator", originalNavigatorDesc);
    } else {
      delete globalThis.navigator;
    }
  }
});
