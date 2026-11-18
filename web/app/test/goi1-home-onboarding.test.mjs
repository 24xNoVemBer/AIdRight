import test from "node:test";
import assert from "node:assert/strict";
import { installDomShim } from "./dom-shim.js";
import { resetUidForTests } from "../js/components/index.js";
import { createRouter } from "../js/core/router.js";
import { createStorage } from "../js/core/storage.js";
import { createStore } from "../js/core/store.js";
import {
  SAMPLE_USER_LAN,
  SAMPLE_PROGRESS_CPR_CAP2_60,
  SAMPLE_RESULT_PASS,
  SAMPLE_RESULT_FAIL,
} from "../js/fixtures/common.js";
import a0Chao1Screen from "../js/screens/goi1/a0-chao-1.js";
import a0Chao2Screen from "../js/screens/goi1/a0-chao-2.js";
import a0Chao3Screen from "../js/screens/goi1/a0-chao-3.js";
import a0AnToanScreen from "../js/screens/goi1/a0-an-toan.js";
import a0cQuyenCameraScreen, {
  detectCameraDeniedState,
} from "../js/screens/goi1/a0c-quyen-camera.js";
import homeScreen from "../js/screens/goi1/home.js";

const GOI1_MODULES = {
  "./js/screens/goi1/a0-chao-1.js": a0Chao1Screen,
  "./js/screens/goi1/a0-chao-2.js": a0Chao2Screen,
  "./js/screens/goi1/a0-chao-3.js": a0Chao3Screen,
  "./js/screens/goi1/a0-an-toan.js": a0AnToanScreen,
  "./js/screens/goi1/a0c-quyen-camera.js": a0cQuyenCameraScreen,
  "./js/screens/goi1/home.js": homeScreen,
};

function createTestHarness({ storage, initialState } = {}) {
  const doc = installDomShim();
  resetUidForTests();

  const root = doc.createElement("div");
  root.id = "app-root";
  doc.body.replaceChildren(root);

  const memStorage =
    storage || createStorage({ indexedDB: null, localStorage: createMemoryLocalStorage() });
  const store = createStore({ storage: memStorage, initialState });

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
    moduleLoader: async (modulePath) => {
      if (GOI1_MODULES[modulePath]) {
        return GOI1_MODULES[modulePath];
      }
      return null;
    },
  });

  return { doc, root, store, storage: memStorage, router, fakeWin };
}

function createMemoryLocalStorage() {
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

function findButtonByText(container, label) {
  const buttons = container.querySelectorAll("button, a");
  return buttons.find((b) => b.textContent.trim() === label) || null;
}

function assertUniqueIds(container, contextLabel) {
  const withId = container.querySelectorAll("[id]");
  const seen = new Set();
  for (const node of withId) {
    const idVal = node.getAttribute("id");
    assert.equal(seen.has(idVal), false, `Trùng id="${idVal}" trên ${contextLabel}`);
    seen.add(idVal);
  }
}

test("Gói 1 · Luồng lần đầu mở app (A0 1/3→2/3→3/3 → An toàn → Quyền camera → Trang chủ) và lần sau vào thẳng Trang chủ", async () => {
  const sharedLocal = createMemoryLocalStorage();
  const sharedStorage = createStorage({ indexedDB: null, localStorage: sharedLocal });
  const { root, store, router } = createTestHarness({ storage: sharedStorage });
  await store.init();

  let getUserMediaCalls = 0;
  let trackStopped = false;
  store.setRuntime("cameraMediaDevices", {
    async getUserMedia(constraints) {
      getUserMediaCalls += 1;
      assert.deepEqual(constraints, { video: true, audio: false });
      return {
        getTracks() {
          return [
            {
              stop() {
                trackStopped = true;
              },
            },
          ];
        },
      };
    },
  });

  // Lần đầu mở app -> vào A0 Chào 1/3 (dùng Illustration đặt máy CPR h4-dat-may.svg, mô tả trong aria-label, không hiện chữ mô tả)
  const r1 = await router.start();
  assert.equal(r1.id, "a0-chao-1");
  assert.equal(r1.implemented, true);
  assert.equal(root.querySelector("h1").textContent, "Camera xem bạn tập");
  assert.equal(
    root.querySelector(".illustration-frame")?.getAttribute("data-type"),
    "đặt máy CPR"
  );
  assert.equal(
    root.querySelector(".illustration-frame img")?.getAttribute("src"),
    "./assets/illustrations/h4-dat-may.svg"
  );
  assert.equal(
    root.querySelector(".illustration-frame img")?.getAttribute("aria-label"),
    "Điện thoại trên chân máy, nhìn người đang tập"
  );
  assert.equal(root.querySelector("figcaption"), null);
  assert.equal(
    root.textContent.includes("Điện thoại trên chân máy, nhìn người đang tập"),
    false
  );
  assert.equal(findButtonByText(root, "Bỏ qua"), null);
  assertUniqueIds(root, "a0-chao-1");

  // Bấm "Tiếp" -> A0 Chào 2/3 (mô tả chuyển vào aria-label, không hiện trên màn)
  findButtonByText(root, "Tiếp").click();
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(router.getCurrentHash(), "#/a0-chao-2");
  assert.equal(root.querySelector("h1").textContent, "Sửa ngay bằng giọng nói");
  assert.equal(root.querySelector(".pictogram-box")?.getAttribute("data-kind"), "giọng nói");
  assert.equal(
    root.querySelector(".pictogram-box")?.getAttribute("aria-label"),
    "Loa điện thoại đọc lời nhắc"
  );
  assert.equal(root.querySelector("figcaption"), null);
  assert.equal(root.textContent.includes("Loa điện thoại đọc lời nhắc"), false);

  // Bấm "Tiếp" -> A0 Chào 3/3 (mô tả chuyển vào aria-label, không hiện trên màn)
  findButtonByText(root, "Tiếp").click();
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(router.getCurrentHash(), "#/a0-chao-3");
  assert.equal(root.querySelector("h1").textContent, "Video không rời máy");
  assert.equal(root.querySelector(".pictogram-box")?.getAttribute("data-kind"), "riêng tư");
  assert.equal(
    root.querySelector(".pictogram-box")?.getAttribute("aria-label"),
    "Video ở lại trong điện thoại"
  );
  assert.equal(root.querySelector("figcaption"), null);
  assert.equal(root.textContent.includes("Video ở lại trong điện thoại"), false);

  // Bấm "Bắt đầu" -> A0 An toàn
  findButtonByText(root, "Bắt đầu").click();
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(router.getCurrentHash(), "#/a0-an-toan");
  assert.equal(store.getProfile().welcomed, true);
  assert.equal(store.getProfile().safetyAccepted, false);
  assert.equal(store.isOnboarded(), false);
  assert.equal(root.querySelector("h1").textContent, "Trước khi bắt đầu");
  assert.equal(root.querySelectorAll(".onboard-list li").length, 4);

  // Phải bấm "Tôi hiểu" mới đi tiếp sang A0c Quyền camera (mô tả chuyển vào aria-label, không hiện trên màn)
  findButtonByText(root, "Tôi hiểu").click();
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(router.getCurrentHash(), "#/a0c-quyen-camera");
  assert.equal(store.getProfile().safetyAccepted, true);
  assert.equal(store.isOnboarded(), false);
  assert.equal(root.querySelector("h1").textContent, "Cho phép dùng camera");
  assert.equal(root.querySelector(".pictogram-box")?.getAttribute("data-kind"), "camera");
  assert.equal(
    root.querySelector(".pictogram-box")?.getAttribute("aria-label"),
    "Camera nhìn tư thế, không quay phim"
  );
  assert.equal(root.querySelector("figcaption"), null);
  assert.equal(root.textContent.includes("Camera nhìn tư thế, không quay phim"), false);

  // Giải thích trước: chưa bấm nút thì tuyệt đối chưa gọi getUserMedia
  assert.equal(getUserMediaCalls, 0);

  // Bấm "Cho phép camera" -> gọi getUserMedia, tắt track ngay, lưu onboarded và vào Trang chủ
  findButtonByText(root, "Cho phép camera").click();
  await new Promise((r) => setTimeout(r, 15));
  assert.equal(getUserMediaCalls, 1);
  assert.equal(trackStopped, true);
  assert.equal(store.getProfile().cameraPermission, "granted");
  assert.equal(store.isOnboarded(), true);
  assert.equal(router.getCurrentHash(), "#/home");
  assert.equal(root.querySelector("h1").textContent, "Chào bạn");

  router.stop();

  // Lần sau mở lại app với cùng dữ liệu đã lưu -> vào thẳng Trang chủ
  const secondSession = createTestHarness({
    storage: createStorage({ indexedDB: null, localStorage: sharedLocal }),
  });
  await secondSession.store.init();
  assert.equal(secondSession.store.isOnboarded(), true);
  const r2 = await secondSession.router.start();
  assert.equal(r2.id, "home");
  assert.equal(secondSession.root.querySelector("h1").textContent, "Chào bạn");
  secondSession.router.stop();
});

test("Gói 1 · A0c Quyền camera: chọn đúng hướng dẫn iOS / Android khi bị từ chối, hỗ trợ ?state=, Để sau & liên kết giảng viên", async () => {
  assert.equal(
    detectCameraDeniedState("Mozilla/5.0 (iPhone; CPU iPhone OS 17_2 like Mac OS X)"),
    "tu-choi-ios"
  );
  assert.equal(
    detectCameraDeniedState("Mozilla/5.0 (iPad; CPU OS 17_2 like Mac OS X)"),
    "tu-choi-ios"
  );
  assert.equal(
    detectCameraDeniedState("Mozilla/5.0 (Linux; Android 14; Pixel 8)"),
    "tu-choi-android"
  );

  const { root, store, router } = createTestHarness();
  await store.init();

  // Liên kết giảng viên ở A0 An toàn chuyển sang A3.4 Mở chế độ trạm, không đánh dấu đã qua an toàn
  await router.go("a0-an-toan");
  findButtonByText(root, "Bạn là giảng viên? Mở chế độ trạm").click();
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(router.getCurrentHash(), "#/a3-4-mo-tram");
  assert.equal(store.getProfile().safetyAccepted, false);
  assert.equal(store.isOnboarded(), false);

  // Giả lập iPhone từ chối quyền camera -> tự chuyển sang tu-choi-ios
  let allowCamera = false;
  store.setRuntime("userAgent", "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)");
  store.setRuntime("cameraMediaDevices", {
    async getUserMedia() {
      if (!allowCamera) {
        throw new Error("NotAllowedError");
      }
      return { getTracks: () => [] };
    },
  });

  await router.go("a0c-quyen-camera");
  findButtonByText(root, "Cho phép camera").click();
  await new Promise((r) => setTimeout(r, 15));
  assert.equal(store.getProfile().cameraPermission, "denied");
  assert.equal(router.getCurrentHash(), "#/a0c-quyen-camera?state=tu-choi-ios");
  assert.equal(root.textContent.includes("Mở Cài đặt của iPhone"), true);

  // Giả lập Android từ chối quyền camera -> tự chuyển sang tu-choi-android
  store.setRuntime("userAgent", "Mozilla/5.0 (Linux; Android 14; SM-S918B)");
  await router.go("a0c-quyen-camera", { state: "xin-quyen" });
  findButtonByText(root, "Cho phép camera").click();
  await new Promise((r) => setTimeout(r, 15));
  assert.equal(router.getCurrentHash(), "#/a0c-quyen-camera?state=tu-choi-android");
  assert.equal(root.textContent.includes("Chọn Ứng dụng › First AIde › Quyền"), true);

  // Bấm "Thử lại" sau khi người dùng đã cấp quyền trong Cài đặt -> vào Trang chủ
  allowCamera = true;
  findButtonByText(root, "Thử lại").click();
  await new Promise((r) => setTimeout(r, 15));
  assert.equal(store.getProfile().cameraPermission, "granted");
  assert.equal(store.isOnboarded(), true);
  assert.equal(router.getCurrentHash(), "#/home");

  // Kiểm tra nút "Để sau" cũng hoàn tất mở đầu với cameraPermission = "skipped"
  await store.clearAll();
  await router.go("a0c-quyen-camera", { state: "xin-quyen" });
  findButtonByText(root, "Để sau").click();
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(store.getProfile().cameraPermission, "skipped");
  assert.equal(store.isOnboarded(), true);
  assert.equal(router.getCurrentHash(), "#/home");

  // Kiểm tra ?state= cho phép xem độc lập cả hai bản từ chối bất kể userAgent
  store.setRuntime("userAgent", "Mozilla/5.0 (Windows NT 10.0; Win64; x64)");
  await router.go("a0c-quyen-camera", { state: "tu-choi-ios" });
  assert.equal(root.textContent.includes("Mở Cài đặt của iPhone"), true);
  await router.go("a0c-quyen-camera", { state: "tu-choi-android" });
  assert.equal(root.textContent.includes("Chọn Máy ảnh › Cho phép khi dùng ứng dụng"), true);

  router.stop();
});

test("Gói 1 · Nút gọi 115 chỉ xuất hiện ở Trang chủ, đúng quy tắc xác nhận tel:115 và chừa đáy --space-88", async () => {
  const { root, router } = createTestHarness();

  const nonHomeRoutes = [
    ["a0-chao-1", {}],
    ["a0-chao-2", {}],
    ["a0-chao-3", {}],
    ["a0-an-toan", {}],
    ["a0c-quyen-camera", { state: "xin-quyen" }],
    ["a0c-quyen-camera", { state: "tu-choi-ios" }],
    ["a0c-quyen-camera", { state: "tu-choi-android" }],
  ];

  for (const [screenId, params] of nonHomeRoutes) {
    await router.go(screenId, params);
    assert.equal(
      root.querySelector(".fab-115"),
      null,
      `Màn ${screenId} không được phép có nút nổi 115`
    );
    assert.equal(
      root.querySelectorAll('[href="tel:115"]').length,
      0,
      `Màn ${screenId} không được phép có liên kết tel:115`
    );
    assertUniqueIds(root, `${screenId}:${params.state || "mac-dinh"}`);
  }

  // Trên Trang chủ (người mới & đang học): có đúng 1 FAB 115, danh sách chừa đáy .app-scroll--with-fab
  for (const homeState of ["nguoi-moi", "dang-hoc"]) {
    await router.go("home", { state: homeState });
    assertUniqueIds(root, `home:${homeState}`);

    const scrollMain = root.querySelector("main.app-scroll");
    assert.notEqual(scrollMain, null);
    assert.equal(
      scrollMain.classList.contains("app-scroll--with-fab"),
      true,
      "Danh sách Trang chủ phải có lớp .app-scroll--with-fab (--space-88)"
    );

    const fabs = root.querySelectorAll(".fab-115");
    assert.equal(fabs.length, 1);
    const fab = fabs[0];
    assert.equal(fab.getAttribute("aria-label"), "Gọi 115");
    assert.equal(fab.textContent, "");
    assert.equal(fab.getAttribute("href"), null);

    const dialog = root.querySelector("dialog.dialog-115");
    assert.notEqual(dialog, null);
    assert.equal(dialog.open, false);

    // Chỉ duy nhất nút trong hộp xác nhận là tel:115
    const telLinks = root.querySelectorAll('[href="tel:115"]');
    assert.equal(telLinks.length, 1);
    assert.equal(dialog.querySelectorAll('[href="tel:115"]').length, 1);

    // Bấm FAB mở hộp xác nhận "Gọi 115 ngay bây giờ?", bấm Huỷ đóng lại
    fab.click();
    assert.equal(dialog.open, true);
    assert.equal(dialog.querySelector(".dialog-115__title").textContent, "Gọi 115 ngay bây giờ?");
    findButtonByText(dialog, "Huỷ").click();
    assert.equal(dialog.open, false);
  }

  // Trạng thái ?state=hop-goi-115 mở sẵn hộp xác nhận
  await router.go("home", { state: "hop-goi-115" });
  const openDialogNode = root.querySelector("dialog.dialog-115");
  assert.equal(openDialogNode.open, true);

  router.stop();
});

test("Gói 1 · Trang chủ đọc store: phân biệt người mới/đang học, ẩn/hiện đúng 'Lần trước chưa đạt: …' và điều hướng đúng", async () => {
  const { root, store, router } = createTestHarness();
  await store.init();
  await store.updateProfile({ onboarded: true });

  // 1. Chưa có phiên nào -> Người mới, không có dòng "Lần trước chưa đạt"
  await router.go("home");
  assert.equal(root.querySelector(".home-header__title").textContent, "Chào bạn");
  assert.equal(root.querySelector(".ready-panel__title").textContent, "CPR · Cấp 1");
  assert.equal(
    root.querySelector(".ready-panel__meta").textContent,
    "Bắt đầu · Tập từng kỹ năng, khoảng 5 phút"
  );
  assert.equal(root.querySelector(".ready-panel__prev"), null);

  // "Tập ngay" ở Người mới -> b1-dao-cu?module=cpr&cap=1
  findButtonByText(root, "Tập ngay").click();
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(router.getCurrentHash(), "#/b1-dao-cu?module=cpr&cap=1");

  // 2. Đang học dở CPR Cấp 2 (60%) với phiên gần nhất chưa đạt -> hiện "Lần trước chưa đạt: tay rời ngực 4 lần"
  await store.hydrate({
    profile: SAMPLE_USER_LAN,
    progress: SAMPLE_PROGRESS_CPR_CAP2_60,
    results: [SAMPLE_RESULT_FAIL],
  });
  await router.go("home");
  assert.equal(root.querySelector(".home-header__title").textContent, "Chào Lan");
  assert.equal(root.querySelector(".ready-panel__title").textContent, "CPR · Cấp 2");
  assert.equal(root.querySelector(".ready-panel__prev")?.textContent, "Lần trước chưa đạt: tay rời ngực 4 lần");

  // "Tập ngay" ở Đang học CPR Cấp 2 -> b1-dao-cu?module=cpr&cap=2
  findButtonByText(root, "Tập ngay").click();
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(router.getCurrentHash(), "#/b1-dao-cu?module=cpr&cap=2");

  // 3. Phiên gần nhất của CPR Cấp 2 ĐẠT -> ẩn dòng "Lần trước chưa đạt"
  await store.hydrate({
    profile: SAMPLE_USER_LAN,
    progress: SAMPLE_PROGRESS_CPR_CAP2_60,
    results: [SAMPLE_RESULT_PASS, SAMPLE_RESULT_FAIL],
  });
  await router.go("home");
  assert.equal(root.querySelector(".ready-panel__prev"), null);

  // 4. Chỉ có phiên bị gián đoạn -> không tính chưa đạt, ẩn dòng "Lần trước chưa đạt"
  await store.hydrate({
    profile: SAMPLE_USER_LAN,
    progress: SAMPLE_PROGRESS_CPR_CAP2_60,
    results: [
      {
        id: "interrupted-only",
        module: "cpr",
        variant: "duoi-nuoc",
        level: 2,
        durationSec: 90,
        outcome: "interrupted",
        interruptionReason: "Có cuộc gọi đến",
      },
    ],
  });
  await router.go("home");
  assert.equal(root.querySelector(".ready-panel__prev"), null);

  // 5. Phiên lỗi thuộc bài khác (Cầm máu Cấp 1), thẻ chính đang là CPR Cấp 2 -> ẩn dòng "Lần trước chưa đạt"
  await store.hydrate({
    profile: SAMPLE_USER_LAN,
    progress: SAMPLE_PROGRESS_CPR_CAP2_60,
    results: [
      {
        id: "bleed-fail",
        module: "cam-mau",
        variant: "mac-dinh",
        level: 1,
        durationSec: 45,
        outcome: "fail",
        metrics: { liftCount: 1 },
      },
    ],
  });
  await router.go("home");
  assert.equal(root.querySelector(".ready-panel__title").textContent, "CPR · Cấp 2");
  assert.equal(root.querySelector(".ready-panel__prev"), null);

  // 6. Kiểm tra điều hướng từ thẻ Module (sang A1 màn chờ) và từ thanh TabBar (sang A2, A3 màn chờ)
  const moduleItems = root.querySelectorAll(".module-item");
  assert.equal(moduleItems.length, 2);

  moduleItems[0].click();
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(router.getCurrentHash(), "#/a1-module?state=cpr");
  assert.equal(root.textContent.includes("Chưa làm: a1-module"), true);

  await router.go("home");
  root.querySelectorAll(".module-item")[1].click();
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(router.getCurrentHash(), "#/a1-module?state=cam-mau");

  await router.go("home");
  root.querySelector('[data-tab="tiendo"]').click();
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(router.getCurrentHash(), "#/a2-tien-do");

  await router.go("home");
  root.querySelector('[data-tab="canhan"]').click();
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(router.getCurrentHash(), "#/a3-ca-nhan");

  router.stop();
});
