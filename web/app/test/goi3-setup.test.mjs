import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";
import { installDomShim } from "./dom-shim.js";
import { expandManifestStates, SCREEN_MANIFEST } from "../js/screens/manifest.js";
import { createRouter } from "../js/core/router.js";
import { createStorage } from "../js/core/storage.js";
import { createStore } from "../js/core/store.js";
import {
  VISION_CACHE_NAME,
  getVisionAssetDescriptors,
  isVisionBundleCached,
  preloadVisionAssets,
} from "../js/screens/goi3/vision-preloader.js";
import {
  computeRgbaLuminance,
  createCprAlignmentTracker,
  createVideoBrightnessMeter,
  wrapSharedVisionHandle,
} from "../js/screens/goi3/alignment-logic.js";
import b1Screen from "../js/screens/goi3/b1-dao-cu.js";
import b2Screen from "../js/screens/goi3/b2-dat-may.js";
import b3Screen from "../js/screens/goi3/b3-xoay-ngang.js";
import b4Screen from "../js/screens/goi3/b4-can-chinh.js";
import b5Screen from "../js/screens/goi3/b5-muc-tieu.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const APP_DIR = path.resolve(__dirname, "..");

const GOI3_MODULES = {
  "b1-dao-cu": b1Screen,
  "b2-dat-may": b2Screen,
  "b3-xoay-ngang": b3Screen,
  "b4-can-chinh": b4Screen,
  "b5-muc-tieu": b5Screen,
};

function createTestStore() {
  return createStore({
    storage: createStorage({ indexedDB: null, localStorage: null }),
  });
}

function createFakeWin() {
  return {
    location: { search: "", hash: "" },
    innerWidth: 844,
    innerHeight: 390,
    _handlers: new Map(),
    addEventListener(type, fn) {
      this._handlers.set(type, fn);
    },
    removeEventListener(type) {
      this._handlers.delete(type);
    },
  };
}

function createGoi3Router({ doc, root, store, win, onScreenStore }) {
  return createRouter({
    root,
    store,
    doc,
    win,
    manifest: SCREEN_MANIFEST,
    moduleLoader: async (_modulePath, entry) => {
      if (GOI3_MODULES[entry.id]) {
        const screen = GOI3_MODULES[entry.id];
        return { ...screen, render(ctx) { onScreenStore?.(ctx.store); return screen.render(ctx); } };
      }
      throw new Error(`Stubbed placeholder for ${entry.id}`);
    },
  });
}

function createInMemoryCaches() {
  const buckets = new Map();
  return {
    buckets,
    async open(name) {
      if (!buckets.has(name)) {
        buckets.set(name, new Map());
      }
      const map = buckets.get(name);
      return {
        async match(req) {
          const key = typeof req === "string" ? req : req.url;
          return map.get(key) || null;
        },
        async put(req, res) {
          const key = typeof req === "string" ? req : req.url;
          map.set(key, res);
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
      const key = typeof req === "string" ? req : req.url;
      for (const map of buckets.values()) {
        if (map.has(key)) {
          return map.get(key);
        }
      }
      return null;
    },
  };
}

function createChunkedStreamResponse(chunks, contentType = "application/octet-stream") {
  const totalLen = chunks.reduce((s, c) => s + c.byteLength, 0);
  let idx = 0;
  return {
    ok: true,
    status: 200,
    statusText: "OK",
    headers: new Headers({
      "content-type": contentType,
      "content-length": String(totalLen),
    }),
    body: {
      getReader() {
        return {
          async read() {
            if (idx >= chunks.length) {
              return { done: true, value: undefined };
            }
            const chunk = chunks[idx];
            idx += 1;
            return { done: false, value: chunk };
          },
        };
      },
    },
  };
}

test("Gói 3: Mọi tổ hợp 15 trạng thái (id × state) của B1–B5 render đúng hướng, chữ nguyên văn Figma, trợ năng đầy đủ và không có FAB 115", async () => {
  const doc = installDomShim();
  const root = doc.createElement("div");
  root.id = "app-root";
  doc.body.replaceChildren(root);

  const store = createTestStore();
  const win = createFakeWin();
  const router = createGoi3Router({ doc, root, store, win });

  const goi3States = expandManifestStates({ goi: 3 });
  assert.equal(goi3States.length, 15);

  const expectedTexts = {
    "b1-dao-cu:cpr": ["Bạn tập trên gì?", "Búp bê tập CPR", "Lần trước bạn chọn", "Tiếp"],
    "b1-dao-cu:cam-mau": ["Bạn tập với gì?", "Khăn sạch", "Làm dấu vết thương", "Tiếp"],
    "b2-dat-may:cpr": ["Đặt điện thoại", "Cao ngang thắt lưng (0,8–1,2 m)", "Đã đặt xong · thử loa"],
    "b2-dat-may:cam-mau": [
      "Đặt điện thoại",
      "Máy dựng trên bàn, cách khoảng 1 m, nhìn thấy hai tay",
      "Ngồi cạnh bàn, đặt cẳng tay lên bàn",
      "Đã đặt xong · thử loa",
    ],
    "b2-dat-may:loa-dang-tat": ["Không nghe thấy tiếng bíp?", "Thử loa lại", "Tôi nghe rõ rồi"],
    "b2-dat-may:pin-yeu": ["Pin còn 24%", "Đã cắm sạc", "Vẫn tiếp tục"],
    "b3-xoay-ngang:xoay-ngang": ["Xoay ngang điện thoại"],
    "b3-xoay-ngang:tai-bo-nhan-dien": ["Đang chuẩn bị", "khoảng 19 MB", "Đã tải", "9,5", "19", "MB"],
    "b3-xoay-ngang:loi-mang": ["Không tải được", "Mất kết nối mạng", "Thử lại"],
    "b4-can-chinh:chua-dat": ["CPR · Chuẩn bị", "Chưa thấy hai vai", "Chưa đọc được", "Lùi máy ra một chút, tôi chưa thấy vai bạn"],
    "b4-can-chinh:dang-khoa": ["CPR · Chuẩn bị", "Thấy hai vai", "Giữ nguyên… Đã khoá vị trí"],
    "b4-can-chinh:cam-mau": ["Cầm máu · Chuẩn bị", "Thấy hai bàn tay", "Thấy dấu vết thương", "Khăn sạch", "Đưa khăn vào trong khung"],
    "b5-muc-tieu:muc-tieu-cap-1": ["CPR · Cấp 1 · Ép đúng nhịp", "Mục tiêu", "Ép 30 lần, 100–120 lần/phút", "2/3"],
    "b5-muc-tieu:tinh-huong-cap-3": ["CPR · Cấp 3 · Đuối nước", "Tình huống · không có lời nhắc", "Bé vừa được vớt lên ở hồ bơi. Bé không cử động."],
    "b5-muc-tieu:dem-nguoc": ["CPR · Cấp 1 · Ép đúng nhịp", "Sắp bắt đầu", "3"],
  };

  for (const row of goi3States) {
    const info = await router.go(row.id, { state: row.state });
    assert.equal(info.implemented, true, `Màn ${row.id}?state=${row.state} chưa được dựng`);
    assert.equal(info.orientation, row.orientation);

    const text = root.textContent;
    const key = `${row.id}:${row.state}`;
    if (row.id === "b1-dao-cu") {
      const files = row.state === "cpr" ? ["bup-be", "goi", "thu-bong"] : ["khan", "ao"];
      const images = root.querySelectorAll(".goi3-prop-row img");
      assert.deepEqual(Array.from(images, (img) => img.getAttribute("src")),
        files.map((file) => `./assets/illustrations/b1-${file}.webp`));
      for (const img of images) assert.equal(img.getAttribute("alt"), "");
    }
    const figure = root.querySelector(".goi3-figure-box img");
    if (row.id === "b2-dat-may") {
      if (row.state === "cpr") {
        assert.equal(figure?.getAttribute("src"), "./assets/illustrations/b2-dat-may-cpr.webp");
        assert.equal(
          figure?.getAttribute("alt"),
          "Máy đặt chéo 45° so với gối, bên phải bạn, cách khoảng 2 m"
        );
        assert.equal(figure?.classList.contains("goi3-figure-box__mirror"), false);
        assert.ok(text.includes("Máy đặt chéo 45° so với gối, bên phải bạn, cách khoảng 2 m"));
      } else {
        assert.equal(figure, null, `Màn ${key} không hiện hình đặt máy`);
      }
    }
    if (key === "b3-xoay-ngang:xoay-ngang") {
      assert.equal(figure?.getAttribute("src"), "./assets/illustrations/b3-xoay-ngang.webp");
      assert.equal(figure?.getAttribute("alt"), "Xoay ngang điện thoại trên chân máy");
      assert.equal(text.includes("Xoay ngang điện thoại trên chân máy"), false);
    }
    for (const snippet of expectedTexts[key] || []) {
      assert.equal(
        text.includes(snippet),
        true,
        `Thiếu chuỗi Figma "${snippet}" trên màn ${key}`
      );
    }

    // Quy tắc bắt buộc AGENTS.md: không viết "manikin", không có FAB 115 ngoài Trang chủ, không dùng ký tự glyph thay icon
    assert.equal(text.toLowerCase().includes("manikin"), false, `Cấm từ "manikin" ở ${key}`);
    assert.equal(root.querySelector(".fab-115"), null, `Cấm đặt FAB 115 ở ${key}`);
    for (const glyph of ["‹", "●", "▲", "✗", "•"]) {
      assert.equal(text.includes(glyph), false, `Phát hiện glyph "${glyph}" thay icon ở ${key}`);
    }

    // Mọi nút bấm trên màn đều phải có nhãn cho trình đọc màn hình (chữ hiển thị hoặc aria-label)
    for (const btn of root.querySelectorAll("button")) {
      const accessibleName = (
        btn.getAttribute("aria-label") ||
        btn.textContent ||
        ""
      ).trim();
      assert.ok(accessibleName.length > 0, `Nút bấm thiếu nhãn trợ năng ở ${key}`);
    }

    // B4 chỉ hiện guide trong suốt khi chưa có camera. B5 giữ lớp tối 74%.
    if (row.id === "b4-can-chinh") {
      const camera = root.querySelector(".practice__camera");
      assert.ok(camera.querySelector(".practice__guide"), `Thiếu khung căn chỉnh ở ${key}`);
      assert.equal(camera.querySelector("img"), null);
      assert.equal(camera.querySelector(".session-camera__scrim"), null);
    } else if (row.id === "b5-muc-tieu") {
      const sceneImg = root.querySelector(".session-camera__scene");
      const scrim = root.querySelector(".session-camera__scrim");
      assert.notEqual(sceneImg, null, `Thiếu nền phòng trung tính ở ${key}`);
      assert.equal(
        sceneImg.getAttribute("src"),
        "./assets/scene/camera-room-neutral.svg"
      );
      assert.notEqual(scrim, null, `Thiếu lớp phủ tối 74% ở ${key}`);
    }
  }

  router.stop();
});

test("B2 CPR với tay thuận Trái: lật ngang hình minh hoạ và dùng alt/chú thích bên trái", async () => {
  const doc = installDomShim();
  const root = doc.createElement("div");
  root.id = "app-root";
  doc.body.replaceChildren(root);

  const store = createTestStore();
  await store.updateSettings({ dominantHand: "left" });
  const win = createFakeWin();
  const router = createGoi3Router({ doc, root, store, win });

  await router.go("b2-dat-may", { module: "cpr" });

  const figure = root.querySelector(".goi3-figure-box img");
  const expectedLeftCaption = "Máy đặt chéo 45° so với gối, bên trái bạn, cách khoảng 2 m";
  assert.notEqual(figure, null);
  assert.equal(figure.getAttribute("src"), "./assets/illustrations/b2-dat-may-cpr.webp");
  assert.equal(figure.getAttribute("alt"), expectedLeftCaption);
  assert.equal(figure.classList.contains("goi3-figure-box__mirror"), true);
  assert.ok(root.textContent.includes(expectedLeftCaption));
  assert.ok(root.textContent.includes("Theo tay thuận: Trái. Đổi trong Cài đặt phiên tập."));

  router.stop();
});

test("B4 Căn chỉnh: điều kiện liên tục đúng 2 giây mới khoá, đứt quãng tự đặt lại, đo độ sáng khung hình và đọc câu sửa mỗi 6 giây", () => {
  // 1. Đo độ sáng khung hình RGBA
  const darkFrame = new Uint8ClampedArray(64 * 4);
  for (let i = 0; i < darkFrame.length; i += 4) {
    darkFrame[i] = 15;
    darkFrame[i + 1] = 18;
    darkFrame[i + 2] = 20;
    darkFrame[i + 3] = 255;
  }
  const brightFrame = new Uint8ClampedArray(64 * 4);
  for (let i = 0; i < brightFrame.length; i += 4) {
    brightFrame[i] = 150;
    brightFrame[i + 1] = 160;
    brightFrame[i + 2] = 155;
    brightFrame[i + 3] = 255;
  }
  assert.ok(computeRgbaLuminance(darkFrame) < 42);
  assert.ok(computeRgbaLuminance(brightFrame) >= 42);

  // 2. Nhịp đọc câu sửa mỗi 6 giây và quy tắc khoá liên tục 2.0 giây
  const spokenLog = [];
  let lockedCount = 0;
  const tracker = createCprAlignmentTracker({
    prop: "goi",
    holdMs: 2000,
    voiceIntervalMs: 6000,
    onSpeak: (text, atMs) => spokenLog.push({ text, atMs }),
    onLocked: () => {
      lockedCount += 1;
    },
  });

  const unmetShouldersMsg = {
    person_found: true,
    debug: { shoulders_visible: false },
  };
  const metAllMsg = {
    person_found: true,
    debug: { shoulders_visible: true },
  };

  // t = 0 ms: chưa thấy vai -> đọc câu nhắc ngay lần đầu
  let s = tracker.update(unmetShouldersMsg, { brightness: 130, nowMs: 0 });
  assert.equal(s.locked, false);
  assert.equal(spokenLog.length, 1);
  assert.equal(spokenLog[0].text, "Lùi máy ra một chút, tôi chưa thấy vai bạn");

  // t = 3000 ms & 5999 ms: chưa đủ 6 giây -> không đọc lặp
  tracker.update(unmetShouldersMsg, { brightness: 130, nowMs: 3000 });
  tracker.update(unmetShouldersMsg, { brightness: 130, nowMs: 5999 });
  assert.equal(spokenLog.length, 1);

  // t = 6000 ms: tròn 6 giây -> nhắc lại câu sửa bằng giọng nói
  tracker.update(unmetShouldersMsg, { brightness: 130, nowMs: 6000 });
  assert.equal(spokenLog.length, 2);
  assert.equal(spokenLog[1].atMs, 6000);

  // t = 7000 ms: đủ cả 3 điều kiện, giữ đến 8950 ms (1,95 giây < 2 giây) thì chưa khoá
  s = tracker.update(metAllMsg, { brightness: 130, nowMs: 7000 });
  assert.equal(s.locked, false);
  s = tracker.update(metAllMsg, { brightness: 130, nowMs: 8950 });
  assert.equal(s.locked, false);
  assert.equal(lockedCount, 0);

  // t = 8980 ms: ánh sáng tối đột ngột -> mất điều kiện, bộ đếm 2 giây phải quay về 0
  s = tracker.update(metAllMsg, { brightness: 20, nowMs: 8980 });
  assert.equal(s.allMet, false);
  assert.equal(s.holdElapsedMs, 0);

  // t = 10000 ms: đủ điều kiện trở lại -> giữ đến 11999 ms (1,999 giây) vẫn chưa khoá
  tracker.update(metAllMsg, { brightness: 140, nowMs: 10000 });
  s = tracker.update(metAllMsg, { brightness: 140, nowMs: 11999 });
  assert.equal(s.locked, false);
  assert.equal(lockedCount, 0);

  // t = 12000 ms: đủ đúng 2,0 giây liên tục -> khoá vị trí thành công
  s = tracker.update(metAllMsg, { brightness: 140, nowMs: 12000 });
  assert.equal(s.locked, true);
  assert.equal(lockedCount, 1);
  assert.equal(s.prompt, "Giữ nguyên… Đã khoá vị trí");
  assert.deepEqual(s.conditions.map(({ id }) => id), ["shoulders", "light"]);
});

test("B4 CPR giữ trạng thái chưa đọc khi thiếu mẫu độ sáng", () => {
  const tracker = createCprAlignmentTracker();
  const msg = { person_found: true, debug: { shoulders_visible: true } };

  tracker.update(msg, { nowMs: 0 });
  const snapshot = tracker.update(msg, { nowMs: 2000 });
  assert.deepEqual(snapshot.conditions.find(({ id }) => id === "light"), {
    id: "light", met: false, status: "unknown", label: "Chưa đọc được",
  });
  assert.equal(snapshot.allMet, false);
  assert.equal(snapshot.locked, false);
});

test("B4 CPR đọc lỗi thì đặt lại bộ đếm và chỉ khóa sau khi đọc đủ sáng liên tục", () => {
  let unreadable = false;
  const context = {
    drawImage() {},
    getImageData() {
      if (unreadable) throw new Error("Canvas read failed");
      return { data: new Uint8ClampedArray([42, 42, 42, 255]) };
    },
  };
  const measureBrightness = createVideoBrightnessMeter({
    createElement: () => ({ getContext: () => context }),
  });
  const video = { videoWidth: 640, videoHeight: 480, readyState: 2 };
  const msg = { person_found: true, debug: { shoulders_visible: true } };
  const tracker = createCprAlignmentTracker();
  const update = (nowMs) => tracker.update(msg, { brightness: measureBrightness(video), nowMs });
  const light = (snapshot) => snapshot.conditions.find(({ id }) => id === "light");

  assert.equal(measureBrightness({ ...video, readyState: 1 }), null);
  const bright = update(0);
  assert.deepEqual(light(bright), { id: "light", met: true, status: "ok", label: "Đủ sáng" });
  assert.equal(bright.allMet, true);

  unreadable = true;
  const failed = update(2000);
  assert.equal(light(failed).status, "unknown");
  assert.equal(failed.allMet, false);
  assert.equal(failed.holdElapsedMs, 0);
  assert.equal(failed.locked, false);
  assert.equal(update(4000).locked, false);

  unreadable = false;
  assert.equal(update(5000).locked, false);
  assert.equal(update(6999).locked, false);
  assert.equal(update(7000).locked, true);
});

test("B3 Tải trước bộ nhận diện theo byte vào Cache Storage + sw.js phục vụ lại khi mất mạng + nút Thử lại khi lỗi mạng", async () => {
  const cachesMock = createInMemoryCaches();
  const descriptors = getVisionAssetDescriptors({ model: "full", simd: true });
  assert.equal(descriptors.length, 4);

  // 1. Khi mất mạng: preloadVisionAssets báo lỗi, màn B3 chuyển sang lỗi mạng (79:131) và nút Thử lại hoạt động
  const doc = installDomShim();
  const root = doc.createElement("div");
  root.id = "app-root";
  doc.body.replaceChildren(root);
  const store = createTestStore();
  const win = createFakeWin();
  const router = createGoi3Router({ doc, root, store, win });

  await router.go("b3-xoay-ngang", { fake: "1", fakeOffline: "1" });
  await new Promise((r) => setTimeout(r, 30));
  assert.equal(root.textContent.includes("Không tải được"), true);
  assert.equal(root.textContent.includes("Mất kết nối mạng"), true);

  // 2. Tải thật theo từng chunk byte vào Cache Storage
  const progressSnapshots = [];
  const fakeFetchOnline = async (url) => {
    const part1 = new Uint8Array(1024).fill(7);
    const part2 = new Uint8Array(2048).fill(9);
    const ct = String(url).endsWith(".wasm")
      ? "application/wasm"
      : String(url).endsWith(".mjs") || String(url).endsWith(".js")
        ? "application/javascript"
        : "application/octet-stream";
    return createChunkedStreamResponse([part1, part2], ct);
  };

  assert.equal(await isVisionBundleCached({ cachesApi: cachesMock, simd: true }), false);

  const preloadResult = await preloadVisionAssets({
    fetchImpl: fakeFetchOnline,
    cachesApi: cachesMock,
    simd: true,
    onProgress: (snap) => progressSnapshots.push(snap),
  });

  assert.equal(preloadResult.cached, true);
  assert.equal(preloadResult.totalBytes, 4 * 3072);
  assert.ok(progressSnapshots.length >= 5);
  // Kiểm tra byte tăng đơn điệu đến 100%
  for (let i = 1; i < progressSnapshots.length; i += 1) {
    assert.ok(progressSnapshots[i].loadedBytes >= progressSnapshots[i - 1].loadedBytes);
  }
  assert.equal(progressSnapshots.at(-1).pct, 100);
  assert.equal(await isVisionBundleCached({ cachesApi: cachesMock, simd: true }), true);

  // 3. Kiểm tra sw.js giữ nguyên cache vision khi activate và phục vụ ngoại tuyến (khi fetch ném lỗi mất mạng)
  const swCode = fs.readFileSync(path.join(APP_DIR, "sw.js"), "utf8");
  const swListeners = new Map();
  cachesMock.buckets.set("old-obsolete-cache", new Map());

  const swSandbox = {
    URL,
    Promise,
    caches: cachesMock,
    fetch: async () => {
      throw new TypeError("Failed to fetch (offline)");
    },
    self: {
      location: { origin: "http://localhost:8123" },
      skipWaiting: () => {},
      clients: { claim: () => {} },
      addEventListener(type, fn) {
        swListeners.set(type, fn);
      },
    },
  };

  vm.runInNewContext(swCode, swSandbox, { filename: "sw.js" });

  let activateDone;
  swListeners.get("activate")({
    waitUntil(p) {
      activateDone = p;
    },
  });
  await activateDone;

  // Cache cũ bị xoá nhưng VISION_CACHE_NAME bắt buộc được giữ lại
  assert.equal(cachesMock.buckets.has("old-obsolete-cache"), false);
  assert.equal(cachesMock.buckets.has(VISION_CACHE_NAME), true);

  // Khi hoàn toàn mất mạng, pose.js yêu cầu các URL CDN/Google Storage -> sw.js trả từ Cache Storage
  for (const desc of descriptors) {
    let respondedPromise = null;
    swListeners.get("fetch")({
      request: { method: "GET", url: desc.url },
      respondWith(p) {
        respondedPromise = p;
      },
    });
    assert.notEqual(respondedPromise, null, `sw.js bỏ sót URL nhận diện: ${desc.url}`);
    const offlineResponse = await respondedPromise;
    assert.equal(offlineResponse.status, 200);
    const buf = await offlineResponse.arrayBuffer();
    assert.equal(buf.byteLength, 3072);
  }

  router.stop();
});

test("Chế độ giả (?fake=1) & truyền đối tượng vision qua store: B1 -> B2 -> B3 -> B4 -> B5 -> b6-cpr / b6-cam-mau không mở camera lần hai", async () => {
  const doc = installDomShim();
  const root = doc.createElement("div");
  root.id = "app-root";
  doc.body.replaceChildren(root);

  const store = createTestStore();
  const win = createFakeWin();
  let sampleStore;
  const router = createGoi3Router({ doc, root, store, win, onScreenStore: (value) => { sampleStore = value; } });

  await store.setProgress("cpr", "duoi-nuoc", 1, { state: "done", pct: 100 }); // seed: đạt Cấp 1 -> mở Cấp 2
  await store.updateSettings({ voiceVolume: 0 });

  // 1. B1: chọn "Búp bê tập CPR", lưu vào store và chuyển sang B2
  await router.go("b1-dao-cu", { module: "cpr", cap: "2", fake: "1" });
  const bupBeBtn = root.querySelector('[data-prop-id="bup-be"]');
  assert.notEqual(bupBeBtn, null);
  bupBeBtn.click();
  assert.equal(bupBeBtn.getAttribute("aria-checked"), "true");

  const b1NextBtn = [...root.querySelectorAll("button")].find((b) =>
    b.textContent.includes("Tiếp")
  );
  b1NextBtn.click();
  await new Promise((r) => setTimeout(r, 30));

  assert.equal(sampleStore.getProfile().lastProp.cpr, "bup-be");
  assert.equal(store.getProfile().lastProp.cpr, "goi");
  assert.equal(win.location.hash.startsWith("#/b2-dat-may"), true);

  // 2. B2: thử khi âm lượng = 0 -> hiện cảnh báo loa tắt -> bấm "Tôi nghe rõ rồi" + pin yếu 24% -> bấm "Vẫn tiếp tục" -> sang B3
  await router.go("b2-dat-may", {
    module: "cpr",
    prop: "bup-be",
    fake: "1",
    fakeLowBattery: "24",
  });
  const testSpeakerBtn = [...root.querySelectorAll("button")].find((b) =>
    b.textContent.includes("Đã đặt xong · thử loa")
  );
  testSpeakerBtn.click();
  await new Promise((r) => setTimeout(r, 25));
  assert.equal(root.textContent.includes("Không nghe thấy tiếng bíp?"), true);

  const heardBtn = [...root.querySelectorAll("button")].find((b) =>
    b.textContent.includes("Tôi nghe rõ rồi")
  );
  heardBtn.click();
  await new Promise((r) => setTimeout(r, 25));
  assert.equal(root.textContent.includes("Pin còn 24%"), true);

  // 3. Chạy thẳng B4 -> B5 -> b6-cpr ở chế độ giả (?fake=1&fast=1), kiểm tra vision truyền qua store không bị đóng
  await router.go("b4-can-chinh", {
    module: "cpr",
    cap: "2",
    prop: "bup-be",
    fake: "1",
    fast: "1",
  });

  // Đợi B4 tự căn chỉnh giả lập -> khoá -> sang B5 -> đếm ngược 5-4-3-2-1 -> sang b6-cpr
  const deadline = Date.now() + 3000;
  while (Date.now() < deadline && !win.location.hash.startsWith("#/b6-cpr")) {
    await new Promise((r) => setTimeout(r, 40));
  }

  assert.equal(win.location.hash.startsWith("#/b6-cpr"), true);
  const handedOffVision = sampleStore.getActiveVision();
  assert.equal(store.getActiveVision(), null);
  assert.notEqual(handedOffVision, null, "Phải giữ sẵn đối tượng vision trong store cho B6");
  assert.equal(typeof handedOffVision.setOnFrame, "function");
  assert.equal(typeof handedOffVision.attach, "function");
  assert.equal(typeof handedOffVision.close, "function");

  // Kiểm tra B6 có thể nhận tiếp khung hình từ đối tượng vision đã khởi động mà không mở lại camera
  const receivedInB6 = [];
  handedOffVision.setOnFrame((msg) => receivedInB6.push(msg));
  handedOffVision.process(null, 2.0);
  assert.equal(receivedInB6.length, 1);
  assert.equal(receivedInB6[0].person_found, true);
  handedOffVision.close();
  sampleStore.clearActiveVision();

  // 4. Luồng Cầm máu: tự xác nhận ở B4 -> đếm ngược B5 -> sang đúng id "b6-cam-mau"
  await router.go("b4-can-chinh", {
    module: "cam-mau",
    cap: "1",
    fake: "1",
    fast: "1",
  });
  await new Promise((r) => setTimeout(r, 25));
  assert.doesNotMatch(root.textContent, /Tôi đã làm được/);
  for (const id of ["hands", "wound", "cloth"]) {
    const row = root.querySelector(`[data-check="${id}"] button`);
    assert.equal(row.getAttribute("aria-pressed"), "false");
    row.click();
  }

  const bleedDeadline = Date.now() + 3000;
  while (Date.now() < bleedDeadline && !win.location.hash.startsWith("#/b6-cam-mau")) {
    await new Promise((r) => setTimeout(r, 40));
  }
  assert.equal(win.location.hash.startsWith("#/b6-cam-mau"), true);

  const bleedVision = sampleStore.getActiveVision();
  assert.notEqual(bleedVision, null);
  bleedVision.close();
  sampleStore.clearActiveVision();

  // 5. Khi người tập bấm thoát/quay lại ở B4 (không vào B5/B6), vision phải được đóng sạch
  let closedCalled = false;
  const trackedHandle = wrapSharedVisionHandle({
    rawVision: {
      meter: { reset() {}, resetCount() {} },
      process() {},
      async restart() {},
      async attach() {},
      stop() {},
      close() {
        closedCalled = true;
      },
    },
    isFake: true,
  });
  sampleStore.setActiveVision(trackedHandle);
  await router.go("b4-can-chinh", { module: "cpr", fake: "1" });
  await new Promise((r) => setTimeout(r, 25));
  const pauseBackBtn = root.querySelector(".practice__pause-btn");
  pauseBackBtn.click();
  await new Promise((r) => setTimeout(r, 25));
  assert.equal(closedCalled, true);
  assert.equal(sampleStore.getActiveVision(), null);

  router.stop();
});
