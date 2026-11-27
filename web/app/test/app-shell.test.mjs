import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { installDomShim } from "./dom-shim.js";
import {
  SCREEN_MANIFEST,
  getScreenEntry,
  expandManifestStates,
} from "../js/screens/manifest.js";
import {
  createRouter,
  parseHash,
  buildHash,
  isDesktopFrameEnabled,
} from "../js/core/router.js";
import { createStorage } from "../js/core/storage.js";
import { createStore, normalizeSessionResult } from "../js/core/store.js";
import {
  SAMPLE_USER_LAN,
  SAMPLE_PROGRESS_CPR_CAP2_60,
  SAMPLE_RESULT_PASS,
  SAMPLE_RESULT_FAIL,
  createCommonFixtureState,
} from "../js/fixtures/common.js";
import { mountDevCatalog } from "../js/dev.js";
import { buildPrecacheList } from "../tools/precache.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const APP_DIR = path.resolve(__dirname, "..");

function createFakeIdb() {
  const stores = new Map();
  return {
    open(_dbName, _version) {
      const req = {
        result: null,
        onupgradeneeded: null,
        onsuccess: null,
        onerror: null,
      };
      queueMicrotask(() => {
        const db = {
          objectStoreNames: {
            contains: (name) => stores.has(name),
          },
          createObjectStore(name) {
            stores.set(name, new Map());
          },
          transaction(name) {
            if (!stores.has(name)) {
              stores.set(name, new Map());
            }
            const bucket = stores.get(name);
            return {
              objectStore() {
                return {
                  get(key) {
                    const op = { result: bucket.get(key), onsuccess: null, onerror: null };
                    queueMicrotask(() => op.onsuccess && op.onsuccess());
                    return op;
                  },
                  put(val, key) {
                    bucket.set(key, JSON.parse(JSON.stringify(val)));
                    const op = { result: key, onsuccess: null, onerror: null };
                    queueMicrotask(() => op.onsuccess && op.onsuccess());
                    return op;
                  },
                  delete(key) {
                    bucket.delete(key);
                    const op = { result: undefined, onsuccess: null, onerror: null };
                    queueMicrotask(() => op.onsuccess && op.onsuccess());
                    return op;
                  },
                  clear() {
                    bucket.clear();
                    const op = { result: undefined, onsuccess: null, onerror: null };
                    queueMicrotask(() => op.onsuccess && op.onsuccess());
                    return op;
                  },
                };
              },
            };
          },
        };
        req.result = db;
        if (req.onupgradeneeded) {
          req.onupgradeneeded();
        }
        if (req.onsuccess) {
          req.onsuccess();
        }
      });
      return req;
    },
  };
}

function createFakeLocalStorage() {
  const map = new Map();
  return {
    get length() {
      return map.size;
    },
    key(idx) {
      return [...map.keys()][idx] || null;
    },
    getItem(k) {
      return map.has(k) ? map.get(k) : null;
    },
    setItem(k, v) {
      map.set(String(k), String(v));
    },
    removeItem(k) {
      map.delete(String(k));
    },
    clear() {
      map.clear();
    },
  };
}

test("Manifest: id không trùng, chữ thường không dấu, đủ Gói 1–5 + Khu C/D, tuyệt đối không chứa màn Đ2", () => {
  assert.ok(SCREEN_MANIFEST.length >= 25);

  // Toàn bộ node ID và từ khoá thuộc Đợt 2 (Đ2) bị cấm trong Đợt 1
  const forbiddenD2Nodes = new Set([
    "76:60",   // A0b Xếp cấp
    "76:191",  // Trang chủ · đến hạn ôn
    "77:229",  // A2 Tổng quan
    "77:485",  // A4 Vào lớp
    "83:1039", // D1 Tổng quan
    "83:1072", // D7 Ôn lại
    "83:1125", // D9 Tổ chức
  ]);
  const forbiddenD2Titles = [
    "Xếp cấp",
    "đến hạn ôn",
    "A2 Tổng quan",
    "Vào lớp",
    "D1 Tổng quan",
    "D7 Ôn lại",
    "D9 Tổ chức",
  ];
  const forbiddenStates = new Set(["den-han-on", "xep-cap", "tong-quan", "vao-lop"]);

  const seenIds = new Set();
  const slugRe = /^[a-z0-9-]+$/;

  for (const entry of SCREEN_MANIFEST) {
    assert.equal(seenIds.has(entry.id), false, `Trùng id màn hình: ${entry.id}`);
    seenIds.add(entry.id);

    assert.equal(slugRe.test(entry.id), true, `id phải là chữ thường không dấu: ${entry.id}`);
    assert.ok(
      entry.orientation === "portrait" || entry.orientation === "landscape",
      `orientation không hợp lệ ở ${entry.id}: ${entry.orientation}`
    );
    assert.ok(Array.isArray(entry.states) && entry.states.length >= 1, `${entry.id} thiếu states`);

    for (const st of entry.states) {
      assert.equal(slugRe.test(st), true, `state phải là chữ thường không dấu: ${entry.id}?state=${st}`);
      assert.equal(forbiddenStates.has(st), false, `Phát hiện state Đ2 bị cấm: ${st}`);
    }

    for (const d2Node of forbiddenD2Nodes) {
      assert.equal(
        entry.figma.includes(d2Node),
        false,
        `Phát hiện node Đ2 ${d2Node} trong màn ${entry.id}`
      );
      for (const nodeVal of Object.values(entry.figmaByState)) {
        assert.notEqual(nodeVal, d2Node, `Phát hiện node Đ2 ${d2Node} trong figmaByState của ${entry.id}`);
      }
    }

    for (const badTitle of forbiddenD2Titles) {
      assert.equal(
        entry.title.toLowerCase().includes(badTitle.toLowerCase()),
        false,
        `Phát hiện tiêu đề màn Đ2 "${badTitle}" trong ${entry.id}`
      );
    }

    if (entry.goi >= 1 && entry.goi <= 6) {
      assert.ok(
        typeof entry.module === "string" && entry.module.startsWith(`./js/screens/goi${entry.goi}/`),
        `Màn ${entry.id} (Gói ${entry.goi}) phải có đường dẫn module đúng thư mục gói`
      );
    } else {
      assert.equal(entry.module, null, `Khu D (${entry.id}) chưa cần đường dẫn module trong web/app`);
    }
  }

  // Kiểm tra các id trọng yếu mà Gói 1, 3, 4, 5 gọi chéo nhau
  for (const requiredId of [
    "a0-chao-1",
    "a0-an-toan",
    "a0c-quyen-camera",
    "home",
    "a1-module",
    "b1-dao-cu",
    "b2-dat-may",
    "b3-xoay-ngang",
    "b4-can-chinh",
    "b5-muc-tieu",
    "b6-cpr",
    "b6-cam-mau",
    "b6x",
    "b7-tom-tat",
    "b7-ket-qua",
    "a2-tien-do",
    "a3-ca-nhan",
  ]) {
    assert.notEqual(getScreenEntry(requiredId), null, `Thiếu màn bắt buộc: ${requiredId}`);
  }

  // Kiểm tra 5 tệp CSS gói và 5 tệp fixture gói đã tạo sẵn
  for (let g = 1; g <= 5; g += 1) {
    assert.equal(
      fs.existsSync(path.join(APP_DIR, "css", "screens", `goi${g}.css`)),
      true,
      `Thiếu css/screens/goi${g}.css`
    );
    assert.equal(
      fs.existsSync(path.join(APP_DIR, "js", "fixtures", `goi${g}.js`)),
      true,
      `Thiếu js/fixtures/goi${g}.js`
    );
  }
});

test("Router: phân tích tham số hash, nạp màn có sẵn, gọi destroy(), go(), back(), và dựng màn chờ khi thiếu tệp", async () => {
  const doc = installDomShim();
  const root = doc.createElement("div");
  root.id = "app-root";
  doc.body.replaceChildren(root);

  assert.deepEqual(parseHash("#/b6-cpr?state=dung-nhip&fake=1"), {
    id: "b6-cpr",
    params: { state: "dung-nhip", fake: "1" },
  });
  assert.equal(buildHash("home", { state: "dang-hoc" }), "#/home?state=dang-hoc");
  assert.equal(isDesktopFrameEnabled({ search: "?frame=0", hash: "#/home" }), false);
  assert.equal(isDesktopFrameEnabled({ search: "", hash: "#/home?frame=0" }), false);
  assert.equal(isDesktopFrameEnabled({ search: "", hash: "#/home" }), true);

  const store = createStore({
    storage: createStorage({ indexedDB: null, localStorage: null }),
  });

  let destroyedCount = 0;
  let capturedCtx = null;

  const fakeWin = {
    location: { search: "", hash: "" },
    _handlers: new Map(),
    addEventListener(type, fn) {
      this._handlers.set(type, fn);
    },
    removeEventListener(type) {
      this._handlers.delete(type);
    },
  };

  const router = createRouter({
    root,
    store,
    doc,
    win: fakeWin,
    moduleLoader: async (_modulePath, entry) => {
      if (entry.id === "home") {
        return {
          id: "home",
          orientation: "portrait",
          render(ctx) {
            capturedCtx = ctx;
            const node = doc.createElement("main");
            node.textContent = `Trang chủ (${ctx.params.state || "mac-dinh"})`;
            return node;
          },
          destroy() {
            destroyedCount += 1;
          },
        };
      }
      // Màn khác giả lập chưa có tệp
      throw new Error("Module not found");
    },
  });

  // Lần đầu mở app chưa onboarded -> mặc định vào a0-chao-1 (hiện là màn chờ, không lỗi)
  const firstRoute = await router.start();
  assert.equal(firstRoute.id, "a0-chao-1");
  assert.equal(firstRoute.implemented, false);
  assert.equal(root.textContent.includes("Chưa làm: a0-chao-1"), true);
  assert.equal(doc.body.getAttribute("data-orientation"), "portrait");
  assert.equal(doc.body.getAttribute("data-framed"), "true");

  // Điều hướng sang màn đã dựng (home?state=dang-hoc) và kiểm tra nạp CSS gói 1
  const homeRoute = await router.go("home", { state: "dang-hoc" });
  assert.equal(homeRoute.id, "home");
  assert.equal(homeRoute.implemented, true);
  assert.equal(root.textContent, "Trang chủ (dang-hoc)");
  assert.equal(capturedCtx.params.state, "dang-hoc");
  assert.equal(capturedCtx.store, store);
  assert.notEqual(doc.body.querySelector('[data-goi-css="goi1"]'), null);

  // Điều hướng từ ctx.go sang màn ngang chưa làm (b6-cpr?state=cham) -> gọi destroy() của home và đổi sang landscape
  const b6Route = await capturedCtx.go("b6-cpr", { state: "cham" });
  assert.equal(destroyedCount, 1);
  assert.equal(b6Route.id, "b6-cpr");
  assert.equal(b6Route.orientation, "landscape");
  assert.equal(doc.body.getAttribute("data-orientation"), "landscape");
  assert.equal(root.textContent.includes("Chưa làm: b6-cpr"), true);
  assert.notEqual(doc.body.querySelector('[data-goi-css="goi4"]'), null);

  // Gọi back() quay lại đúng màn home?state=dang-hoc trước đó
  const backRoute = await router.back();
  assert.equal(backRoute.id, "home");
  assert.equal(backRoute.params.state, "dang-hoc");
  assert.equal(root.textContent, "Trang chủ (dang-hoc)");

  // Chuyển sang màn hoàn toàn lạ ngoài manifest cũng ra màn chờ an toàn, không văng lỗi
  const unknownRoute = await router.go("man-khong-ton-tai");
  assert.equal(unknownRoute.implemented, false);
  assert.equal(root.textContent.includes("Chưa làm: man-khong-ton-tai"), true);

  router.stop();
  assert.equal(destroyedCount, 2);
});

test("Store & Storage: lưu/đọc qua IndexedDB và localStorage, chịu lỗi storage hỏng, giữ đúng hợp đồng SessionResult", async () => {
  // 1. Lưu và đọc lại qua IndexedDB giả lập
  const idb = createFakeIdb();
  const local = createFakeLocalStorage();
  const storage1 = createStorage({ indexedDB: idb, localStorage: local });
  const store1 = createStore({ storage: storage1 });
  await store1.init();

  await store1.updateProfile({
    displayName: "Lan",
    welcomed: true,
    safetyAccepted: true,
    cameraPermission: "granted",
    onboarded: true,
  });
  await store1.setProgress("cpr", "duoi-nuoc", 2, { pct: 60, state: "current" });
  await store1.updateSettings({ voiceVolume: 65, metronomeEnabled: false });

  // Kiểm tra truyền đối tượng vision runtime từ B5 sang B6 (không lưu xuống đĩa)
  const fakeVisionHandle = { attach() {}, close() {} };
  store1.setActiveVision(fakeVisionHandle);
  assert.equal(store1.getActiveVision(), fakeVisionHandle);

  // Ghi kết quả có lỗi nguy hiểm nhưng truyền nhầm outcome="pass" -> tự ép về "fail" và depth="chưa đo"
  const savedDanger = await store1.addSessionResult({
    ...SAMPLE_RESULT_FAIL,
    id: "res-1",
    outcome: "pass",
    metrics: { ...SAMPLE_RESULT_FAIL.metrics, depth: "5 cm" },
  });
  assert.equal(savedDanger.outcome, "fail");
  assert.equal(savedDanger.metrics.depth, "chưa đo");

  // Ghi phiên gián đoạn -> giữ nguyên "interrupted", không tính là chưa đạt
  const savedInterrupted = await store1.addSessionResult({
    id: "res-2",
    module: "cpr",
    variant: "duoi-nuoc",
    level: 2,
    durationSec: 120,
    outcome: "interrupted",
    interruptionReason: "Có cuộc gọi đến",
  });
  assert.equal(savedInterrupted.outcome, "interrupted");
  assert.equal(store1.getResults({ includeInterrupted: false }).length, 1);
  assert.equal(store1.getResults({ includeInterrupted: true }).length, 2);

  // Mở một store mới đọc từ cùng IndexedDB -> khôi phục nguyên vẹn
  const storeReloaded = createStore({
    storage: createStorage({ indexedDB: idb, localStorage: null }),
  });
  await storeReloaded.init();
  assert.equal(storeReloaded.getProfile().displayName, "Lan");
  assert.equal(storeReloaded.isOnboarded(), true);
  assert.equal(storeReloaded.getProgress("cpr", "duoi-nuoc", 2).pct, 60);
  assert.equal(storeReloaded.getSettings().voiceVolume, 65);
  assert.equal(storeReloaded.getResults().length, 2);

  // Xoá toàn bộ dữ liệu (A3.2) -> sạch cả bộ nhớ lẫn IndexedDB & localStorage
  await storeReloaded.clearAll();
  assert.equal(storeReloaded.getProfile().displayName, "");
  assert.equal(storeReloaded.getResults().length, 0);

  // 2. Khi cả IndexedDB lẫn localStorage đều ném ngoại lệ (QuotaExceeded / SecurityError)
  const brokenIdb = {
    open() {
      throw new Error("SecurityError: IndexedDB disabled");
    },
  };
  const brokenLocal = {
    getItem() {
      throw new Error("SecurityError");
    },
    setItem() {
      throw new Error("QuotaExceededError");
    },
    removeItem() {
      throw new Error("SecurityError");
    },
    clear() {
      throw new Error("SecurityError");
    },
  };

  const brokenStorage = createStorage({ indexedDB: brokenIdb, localStorage: brokenLocal });
  const persistedResult = await brokenStorage.set("probe_key", { ok: true });
  assert.equal(
    persistedResult,
    false,
    "storage.set() phải trả false khi cả IndexedDB lẫn localStorage đều ghi thất bại"
  );
  assert.deepEqual(
    await brokenStorage.get("probe_key"),
    { ok: true },
    "Dữ liệu vẫn đọc tạm được từ memoryFallback trong phiên hiện tại"
  );

  const resilientStore = createStore({
    storage: brokenStorage,
  });
  await resilientStore.init();
  await resilientStore.updateProfile({ displayName: "Minh", onboarded: true });
  await resilientStore.addSessionResult(SAMPLE_RESULT_PASS);
  assert.equal(resilientStore.getProfile().displayName, "Minh");
  assert.equal(resilientStore.getLatestResult().outcome, "pass");
  await resilientStore.clearAll();
  assert.equal(resilientStore.getResults().length, 0);
});

test("Fixtures common.js, dev.html catalog, shell.css và precache.mjs khớp đúng số liệu Figma & quy chuẩn token", async () => {
  assert.equal(SAMPLE_USER_LAN.displayName, "Lan");
  assert.equal(SAMPLE_PROGRESS_CPR_CAP2_60.cpr.variants["duoi-nuoc"].levels[2].pct, 60);

  // Đối chiếu số liệu Figma B7 đạt (79:143 & 92:992) và chưa đạt (79:199 & 92:1012)
  assert.equal(SAMPLE_RESULT_PASS.outcome, "pass");
  assert.equal(SAMPLE_RESULT_PASS.metrics.meanRateBpm, 112);
  assert.equal(SAMPLE_RESULT_PASS.metrics.inTargetPct, 86);
  assert.equal(SAMPLE_RESULT_PASS.metrics.longestPauseSec, 4);
  assert.equal(SAMPLE_RESULT_PASS.metrics.handsOffCount, 0);
  assert.equal(SAMPLE_RESULT_PASS.metrics.depth, "chưa đo");
  assert.equal(SAMPLE_RESULT_PASS.unlockedLevel, 3);

  assert.equal(SAMPLE_RESULT_FAIL.outcome, "fail");
  assert.equal(SAMPLE_RESULT_FAIL.metrics.meanRateBpm, 96);
  assert.equal(SAMPLE_RESULT_FAIL.metrics.inTargetPct, 58);
  assert.equal(SAMPLE_RESULT_FAIL.metrics.longestPauseSec, 9);
  assert.equal(SAMPLE_RESULT_FAIL.metrics.handsOffCount, 4);
  assert.equal(SAMPLE_RESULT_FAIL.dangerErrors.length, 1);
  assert.equal(SAMPLE_RESULT_FAIL.dangerErrors[0].atSec, 48);
  assert.equal(SAMPLE_RESULT_FAIL.dangerErrors[0].resolvedAfterSec, 3);

  const hydrated = createCommonFixtureState("dang-hoc");
  assert.equal(hydrated.profile.displayName, "Lan");
  assert.equal(hydrated.results.length, 1);

  // Kiểm tra dev.js dựng đủ mọi link id × state từ manifest
  const doc = installDomShim();
  const devRoot = doc.createElement("main");
  doc.body.replaceChildren(devRoot);
  await mountDevCatalog(devRoot, new Set(["./js/screens/goi1/home.js"]));

  const expectedStates = expandManifestStates();
  const renderedLinks = devRoot.querySelectorAll(".dev-row__link");
  assert.equal(renderedLinks.length, expectedStates.length);
  // Gói 7 (web giảng viên, app riêng trong web/instructor/) luôn tính là đã làm
  const goi7StateCount = expandManifestStates({ goi: 7 }).length;
  assert.equal(
    devRoot.querySelectorAll('[data-implemented="true"]').length,
    getScreenEntry("home").states.length + goi7StateCount
  );

  // Kiểm tra shell.css và css/screens/*.css không chứa mã màu cứng
  const cssFiles = [
    path.join(APP_DIR, "css", "shell.css"),
    ...[1, 2, 3, 4, 5, 6].map((n) => path.join(APP_DIR, "css", "screens", `goi${n}.css`)),
  ];
  for (const cssFile of cssFiles) {
    const text = fs.readFileSync(cssFile, "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
    assert.deepEqual(text.match(/#[0-9a-fA-F]{3,8}\b/g) || [], [], `Màu cứng trong ${cssFile}`);
    assert.deepEqual(text.match(/\b(?:rgba?|hsla?)\s*\(/g) || [], [], `rgb/hsl cứng trong ${cssFile}`);
  }

  // Kiểm tra precache.json khớp chính xác kết quả quét của precache.mjs
  const expectedPrecache = buildPrecacheList(APP_DIR);
  const diskPrecache = JSON.parse(
    fs.readFileSync(path.join(APP_DIR, "precache.json"), "utf8")
  );
  assert.deepEqual(diskPrecache, expectedPrecache);

  // Kiểm tra normalizeSessionResult từ chối điểm số ở cấp 1–2 và giữ điểm ở cấp 3
  const lvl2 = normalizeSessionResult({ level: 2, score: 90, outcome: "pass" });
  const lvl3 = normalizeSessionResult({ level: 3, score: 90, outcome: "pass" });
  assert.equal(lvl2.score, null);
  assert.equal(lvl3.score, 90);
});
