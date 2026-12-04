import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { installDomShim } from "./dom-shim.js";
import { createStorage } from "../js/core/storage.js";
import { createStore } from "../js/core/store.js";
import { createRouter } from "../js/core/router.js";
import { expandManifestStates } from "../js/screens/manifest.js";
import { STATION_CLASSES } from "../js/fixtures/goi6.js";
import {
  STATION_TEST_DANGER_MODE,
  exitStationMode,
  getClassRoster,
  getPendingStationResults,
  getStationSession,
  getStationTestDangerMode,
  openStationSession,
  recordStationTurnResult,
  setStationOnlineOverride,
  setStationTestDangerMode,
  verifyStationQr,
} from "../js/screens/goi6/station-api.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const APP_DIR = path.resolve(__dirname, "..");

function createTestEnv() {
  const doc = installDomShim();
  const root = doc.createElement("div");
  root.id = "app-root";
  doc.body.replaceChildren(root);

  const store = createStore({
    storage: createStorage({ indexedDB: null, localStorage: null }),
  });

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
  });

  return { doc, root, store, router, fakeWin };
}

test("Gói 6: Toàn bộ 19 trạng thái C1–C6 dựng thành công, đúng hướng màn hình, không lộ FAB 115, không chữ manikin, không màu cứng", async () => {
  const { doc, root, router } = createTestEnv();

  const goi6Rows = expandManifestStates({ goi: 6 });
  assert.equal(goi6Rows.length, 19);

  for (const row of goi6Rows) {
    const info = await router.go(row.id, { state: row.state });
    assert.equal(info.implemented, true, `Màn ${row.id}?state=${row.state} chưa dựng`);
    assert.equal(info.orientation, row.orientation);
    assert.equal(doc.body.getAttribute("data-orientation"), row.orientation);

    const text = root.textContent || "";
    assert.equal(text.toLowerCase().includes("manikin"), false, `Chứa từ cấm manikin ở ${row.id}`);
    assert.equal(root.querySelector(".fab-115"), null, `FAB 115 không được xuất hiện ở ${row.id}`);
    assert.equal(
      root.querySelectorAll('[href="tel:115"]').length,
      0,
      `Liên kết tel:115 không được xuất hiện ở ${row.id}`
    );

    // Mọi nút bấm trên màn đều có chữ hoặc aria-label cho trình đọc màn hình
    for (const btn of root.querySelectorAll("button")) {
      const accessibleLabel = (btn.textContent || "").trim() || btn.getAttribute("aria-label") || "";
      assert.ok(
        accessibleLabel.length > 0,
        `Nút thiếu nhãn trợ năng ở ${row.id}?state=${row.state}`
      );
    }
  }

  router.stop();

  const goi6Css = fs
    .readFileSync(path.join(APP_DIR, "css", "screens", "goi6.css"), "utf8")
    .replace(/\/\*[\s\S]*?\*\//g, "");
  assert.deepEqual(goi6Css.match(/#[0-9a-fA-F]{3,8}\b/g) || [], []);
  assert.deepEqual(goi6Css.match(/\b(?:rgba?|hsla?)\s*\(/g) || [], []);
});

test("C1 Mở trạm: dự phòng ô nhập mã khi thiếu BarcodeDetector, camera sau khi có BarcodeDetector, và báo QR hết hạn đúng chữ Figma", async () => {
  const prevBarcodeDetector = globalThis.BarcodeDetector;
  const prevNavDesc = Object.getOwnPropertyDescriptor(globalThis, "navigator");

  try {
    // 1. Khi không có BarcodeDetector -> hiện ô nhập mã lớp thủ công
    delete globalThis.BarcodeDetector;
    const env1 = createTestEnv();
    await env1.router.go("c1-mo-tram");

    const manualForm = env1.root.querySelector('[data-manual-qr-form="true"]');
    assert.notEqual(manualForm, null, "Thiếu biểu mẫu nhập mã khi không có BarcodeDetector");

    // Nhập mã QR hết hạn -> chuyển sang trạng thái qr-het-han với đúng câu chữ Figma
    const codeInput = manualForm.querySelector("input");
    codeInput.value = "CTD07-EXPIRED";
    await manualForm.dispatchEvent({ type: "submit", preventDefault() {} });
    await new Promise((r) => setTimeout(r, 10));

    assert.equal(env1.root.textContent.includes("Mã QR đã hết hạn"), true);
    assert.equal(env1.root.textContent.includes("Xin mã mới từ giảng viên"), true);

    const expiredApiRes = await verifyStationQr("QR-HET-HAN");
    assert.equal(expiredApiRes.ok, false);
    assert.equal(expiredApiRes.reason, "expired");
    assert.equal(expiredApiRes.message.includes("Xin mã mới từ giảng viên"), true);

    env1.router.stop();

    // 2. Khi trình duyệt có BarcodeDetector -> xin camera sau (environment) và đọc QR vào bước chọn trạm + PIN
    let requestedConstraints = null;
    Object.defineProperty(globalThis, "navigator", {
      configurable: true,
      value: {
        onLine: true,
        mediaDevices: {
          async getUserMedia(constraints) {
            requestedConstraints = constraints;
            return {
              getTracks: () => [{ stop() {} }],
            };
          },
        },
      },
    });
    globalThis.BarcodeDetector = class FakeBarcodeDetector {
      async detect() {
        return [{ rawValue: "CTD07-TAP" }];
      }
    };

    const env2 = createTestEnv();
    await env2.router.go("c1-mo-tram");
    assert.equal(env2.root.querySelector('[data-manual-qr-form="true"]'), null);

    await new Promise((r) => setTimeout(r, 280));
    assert.equal(requestedConstraints?.video?.facingMode?.ideal, "environment");
    assert.equal(env2.root.textContent.includes("Máy này là trạm số mấy?"), true);
    assert.equal(env2.root.textContent.includes("Bíp B, âm lượng thấp"), true);

    // Đổi sang trạm 4 -> đổi tiếng bíp sang Bíp D
    const pill4 = env2.root.querySelector('[data-station-pill="4"]');
    pill4.click();
    assert.equal(env2.root.textContent.includes("Bíp D, âm lượng thấp"), true);

    // Đặt PIN sai định dạng -> báo lỗi, chưa sang C2
    const pinForm = env2.root.querySelector("form");
    const pinInput = pinForm.querySelector("input");
    pinInput.value = "12";
    await pinForm.dispatchEvent({ type: "submit", preventDefault() {} });
    await new Promise((r) => setTimeout(r, 10));
    assert.notEqual(env2.root.querySelector('[role="alert"]'), null);

    // Đặt PIN đủ 4 số -> lưu trạm và sang C2
    pinInput.value = "4826";
    await pinForm.dispatchEvent({ type: "submit", preventDefault() {} });
    await new Promise((r) => setTimeout(r, 20));
    assert.equal(env2.root.textContent.includes("Thiết lập trạm 4"), true);

    env2.router.stop();
  } finally {
    if (prevBarcodeDetector === undefined) {
      delete globalThis.BarcodeDetector;
    } else {
      globalThis.BarcodeDetector = prevBarcodeDetector;
    }
    if (prevNavDesc) {
      Object.defineProperty(globalThis, "navigator", prevNavDesc);
    } else {
      delete globalThis.navigator;
    }
  }
});

test("C3 Chọn tên: lớp dưới 18 tuổi tuyệt đối không lộ tên thật; lớp thí điểm cho phép làm bài cả khi chưa có phiếu đồng ý nhưng không ghi nghiên cứu", async () => {
  const { root, store, router } = createTestEnv();

  // 1. Kiểm tra dữ liệu nguồn fixture lớp dưới 18 tuổi không có bất kỳ trường tên nào
  const under18Raw = STATION_CLASSES["thpt-a2-duoi-18"];
  assert.equal(under18Raw.under18, true);
  for (const item of under18Raw.learners) {
    assert.equal("name" in item, false);
    assert.equal("displayLabel" in item, false);
    assert.equal("fullName" in item, false);
    assert.match(item.code, /^HS-\d{2}$/);
  }

  // Mở màn C3 ở trạng thái học viên dưới 18 tuổi
  await router.go("c3-chon-ten", { state: "hoc-vien-duoi-18" });
  const under18Text = root.textContent || "";
  assert.equal(under18Text.includes("Lớp này chỉ hiện mã số, không hiện tên."), true);
  assert.equal(under18Text.includes("HS-01"), true);
  assert.equal(under18Text.includes("HS-09"), true);

  for (const adultName of ["Nguyễn An", "Trần Bình", "Lê Chi", "Phạm Dung", "Hoàng Giang"]) {
    assert.equal(under18Text.includes(adultName), false, `Lộ tên "${adultName}" ở lớp dưới 18 tuổi`);
  }

  // Ngay cả khi truyền dữ liệu bẩn có displayLabel vào getClassRoster của lớp dưới 18, API cũng lọc sạch
  const roster = await getClassRoster(store, { classKey: "thpt-a2-duoi-18" });
  for (const learner of roster.learners) {
    assert.match(learner.label, /^HS-\d{2}$/);
    assert.equal("displayLabel" in learner, false);
  }

  // 2. Lớp thí điểm: ô consent-missing vẫn bấm được và không ghi dữ liệu nghiên cứu
  await openStationSession(store, {
    classKey: "ctd-07-thi-diem",
    stationNumber: 2,
    pin: "1357",
  });
  await router.go("c3-chon-ten", { state: "lop-thi-diem", live: "1" });
  const consentMissingTiles = root.querySelectorAll('[data-state="consent-missing"]');
  assert.equal(consentMissingTiles.length, 2);
  assert.equal(consentMissingTiles[0].disabled, false, "Học viên chưa nộp phiếu vẫn phải bấm làm bài được");

  const recNoConsent = await recordStationTurnResult(store, {
    classKey: "ctd-07-thi-diem",
    learner: { id: "hv-03", displayLabel: "Lê Chi", consent: false },
    outcome: "pass",
  });
  const recWithConsent = await recordStationTurnResult(store, {
    classKey: "ctd-07-thi-diem",
    learner: { id: "hv-01", displayLabel: "Nguyễn An", consent: true },
    outcome: "pass",
  });
  assert.equal(recNoConsent.includeInResearch, false);
  assert.equal(recWithConsent.includeInResearch, true);

  // 3. Nhập tên tạm ở C3 -> lưu tạm và chuyển vào C4
  await openStationSession(store, {
    classKey: "ctd-07-tap",
    stationNumber: 2,
    pin: "1357",
  });
  await router.go("c3-chon-ten", { state: "ten-chua-co", live: "1" });
  const tempForm = root.querySelector("form");
  const tempInput = tempForm.querySelector("input");
  tempInput.value = "Ngô Minh";
  await tempForm.dispatchEvent({ type: "submit", preventDefault() {} });
  await new Promise((r) => setTimeout(r, 20));

  const { session } = await getStationSession(store);
  assert.equal(session.activeLearner?.label, "Ngô Minh");
  assert.equal(session.activeLearner?.isTemp, true);
  assert.equal(root.querySelector('[data-screen="c4-luot-tap"]') !== null, true);

  router.stop();
});

test("C4 Lượt tập & Kiểm tra: không hiện số lần ép, mất khung > 30s tự huỷ lượt, và cờ STATION_TEST_DANGER_MODE đổi đúng giữa 'dung' và 'chi-ghi'", async () => {
  assert.equal(STATION_TEST_DANGER_MODE, "dung");
  assert.equal(getStationTestDangerMode(), "dung");

  try {
    // 1. Lượt tập thường: không hiện số lần ép/hơi thổi; không thấy người > 30s tự huỷ lượt về C3
    const envTap = createTestEnv();
    await openStationSession(envTap.store, {
      classKey: "ctd-07-tap",
      stationNumber: 2,
      pin: "2468",
    });
    await envTap.router.go("c4-luot-tap", { noCamera: "1", fast: "1" });
    const c4TapEl = envTap.root.children[0];

    c4TapEl.feedFrame({
      t: 0,
      person_found: true,
      signals: { doll_lifted: false, hands_on_chest: true },
      compression: { active: true, rate_bpm: 112, count: 19, zone: "ok" },
    });
    const hudText = envTap.root.textContent || "";
    assert.equal(hudText.includes("19/30"), false);
    assert.equal(hudText.includes("lần ép"), false);
    assert.equal(hudText.includes("hơi thổi"), false);

    // Mất người quá 30 giây -> tự sang Đã huỷ lượt (không lưu kết quả)
    for (let t = 1; t <= 36; t += 4) {
      c4TapEl.feedFrame({
        t,
        person_found: false,
        signals: { doll_lifted: false, hands_on_chest: null },
        compression: { active: false, rate_bpm: null, count: 19, zone: null },
      });
    }
    assert.equal(envTap.root.textContent.includes("Đã huỷ lượt"), true);
    assert.equal(
      envTap.root.textContent.includes("Không thấy ai trước máy quá 30 giây. Lượt này không được ghi lại."),
      true
    );
    const afterCancelSession = (await getStationSession(envTap.store)).session;
    assert.equal(afterCancelSession.lastTurnRecord, null);
    envTap.router.stop();

    // 2. Bài kiểm tra khi STATION_TEST_DANGER_MODE = "dung" -> phủ đỏ dừng phiên khi nhấc nạn nhân
    setStationTestDangerMode("dung");
    const envStop = createTestEnv();
    await openStationSession(envStop.store, {
      classKey: "ctd-07-thi-diem",
      stationNumber: 2,
      pin: "2468",
    });
    await envStop.router.go("c4-luot-tap", { mode: "kiem-tra", noCamera: "1" });
    const c4StopEl = envStop.root.children[0];

    c4StopEl.feedFrame({
      t: 1.0,
      person_found: true,
      signals: { doll_lifted: true, hands_on_chest: false },
      compression: { active: false, rate_bpm: null, count: 0, zone: null },
    });

    const overlayStop = envStop.root.querySelector(".session-danger-overlay");
    assert.notEqual(overlayStop, null);
    assert.equal(overlayStop.hidden, false, "Chế độ 'dung' phải bật lớp phủ đỏ dừng phiên");
    assert.equal(envStop.root.textContent.includes("Đặt nạn nhân nằm xuống!"), true);
    envStop.router.stop();

    // 3. Bài kiểm tra khi STATION_TEST_DANGER_MODE = "chi-ghi" -> KHÔNG phủ đỏ, ghi ngầm lỗi, chạy tiếp sang C5t
    setStationTestDangerMode("chi-ghi");
    const envLogOnly = createTestEnv();
    await openStationSession(envLogOnly.store, {
      classKey: "ctd-07-thi-diem",
      stationNumber: 2,
      pin: "2468",
    });
    await envLogOnly.router.go("c4-luot-tap", { mode: "kiem-tra", noCamera: "1" });
    const c4LogEl = envLogOnly.root.children[0];

    c4LogEl.feedFrame({
      t: 2.0,
      person_found: true,
      signals: { doll_lifted: true, hands_on_chest: false },
      compression: { active: false, rate_bpm: null, count: 0, zone: null },
    });

    const overlayLogOnly = envLogOnly.root.querySelector(".session-danger-overlay");
    assert.equal(Boolean(overlayLogOnly?.hidden), true, "Chế độ 'chi-ghi' tuyệt đối không bật lớp phủ đỏ");
    assert.equal(envLogOnly.root.textContent.includes("Đang ghi lại…"), true);
    assert.equal(envLogOnly.root.textContent.includes("Bài kiểm tra không có lời nhắc."), true);
    assert.equal(c4LogEl.getRecordedSilentDangers().length, 1);
    assert.equal(c4LogEl.getRecordedSilentDangers()[0].code, "doll_lifted");

    await c4LogEl.finishTurnNow("pass");
    // Kết thúc lượt kiểm tra phải sang C5t Đã ghi lại, và bản ghi lưu cho giảng viên phải là fail do có lỗi nguy hiểm
    assert.equal(envLogOnly.root.querySelector('[data-screen="c5t-da-ghi-lai"]') !== null, true);
    const savedTurn = (await getStationSession(envLogOnly.store)).session.lastTurnRecord;
    assert.equal(savedTurn.outcome, "fail");
    assert.equal(savedTurn.dangerErrors.length, 1);

    envLogOnly.router.stop();
  } finally {
    setStationTestDangerMode("dung");
  }
});

test("C5t Đã ghi lại tuyệt đối không lộ điểm số, đạt/chưa đạt hay bất kỳ chỉ số nào; C5 'Không phải tôi' gán lại đúng người", async () => {
  const { root, store, router } = createTestEnv();

  await openStationSession(store, {
    classKey: "ctd-07-thi-diem",
    stationNumber: 2,
    pin: "9999",
  });

  // Ghi một kết quả kiểm tra có nhiều lỗi và chỉ số vào store + session
  await store.addSessionResult({
    module: "cpr",
    variant: "duoi-nuoc",
    level: 3,
    outcome: "fail",
    score: 62,
    metrics: { meanRateBpm: 94, inTargetPct: 51, handsOffCount: 5, depth: "chưa đo" },
    dangerErrors: [{ code: "doll_lifted", label: "Nhấc nạn nhân", atSec: 18 }],
  });
  await recordStationTurnResult(store, {
    classKey: "ctd-07-thi-diem",
    isAssessment: true,
    learner: { id: "hv-01", displayLabel: "Nguyễn An", consent: true },
    outcome: "fail",
    primaryIssue: "Tay rời ngực",
    primaryCount: "5",
    primaryUnit: "lần",
    metrics: { meanRateBpm: 94, inTargetPct: 51, handsOffCount: 5 },
  });

  await router.go("c5t-da-ghi-lai", { live: "1" });
  const c5tText = root.textContent || "";

  assert.equal(c5tText.includes("Đã ghi lại"), true);
  assert.equal(c5tText.includes("Cảm ơn bạn. Màn này tự đóng sau ít giây."), true);

  for (const forbidden of [
    "62",
    "94",
    "51%",
    "ĐẠT",
    "CHƯA ĐẠT",
    "Chưa đạt",
    "Tay rời ngực",
    "Nhấc nạn nhân",
    "lần/phút",
    "điểm",
  ]) {
    assert.equal(c5tText.includes(forbidden), false, `C5t bị lộ thông tin kết quả: "${forbidden}"`);
  }
  assert.equal(root.querySelector(".session-warning-band"), null);

  // Kiểm tra C5 "Không phải tôi" đổi đúng chủ nhân của lượt vừa tập
  await router.go("c5-ket-qua-ngan", { state: "khong-phai-toi", live: "1" });
  const tiles = root.querySelectorAll(".station-tile");
  const phamDungTile = [...tiles].find((t) => t.textContent.includes("Phạm Dung"));
  assert.notEqual(phamDungTile, undefined);
  phamDungTile.click();
  await new Promise((r) => setTimeout(r, 20));

  const reassigned = (await getStationSession(store)).session.lastTurnRecord;
  assert.equal(reassigned.learnerLabel, "Phạm Dung");

  router.stop();
});

test("C6 Thoát trạm: bắt buộc đúng mã PIN giảng viên; khi mất mạng báo kết quả chưa gửi và giữ nguyên trong store khi thoát", async () => {
  const { root, store, router } = createTestEnv();

  await openStationSession(store, {
    classKey: "ctd-07-tap",
    stationNumber: 2,
    pin: "7391",
  });

  // Giả lập mất mạng và hoàn thành 2 lượt tập tại trạm -> kết quả nằm trong hàng đợi store
  setStationOnlineOverride(store, false);
  await recordStationTurnResult(store, {
    classKey: "ctd-07-tap",
    learner: { id: "hv-01", displayLabel: "Nguyễn An" },
    outcome: "pass",
  });
  await recordStationTurnResult(store, {
    classKey: "ctd-07-tap",
    learner: { id: "hv-04", displayLabel: "Phạm Dung" },
    outcome: "fail",
    primaryIssue: "Tay rời ngực",
    primaryCount: "4",
    primaryUnit: "lần",
  });

  assert.equal((await getPendingStationResults(store, "ctd-07-tap")).length, 2);

  // 1. Thử thoát bằng PIN sai -> bị chặn lại, không thoát được
  await router.go("c6-thoat-tram", { live: "1" });
  let form = root.querySelector("form");
  let pinInput = form.querySelector("input");
  pinInput.value = "0000";
  await form.dispatchEvent({ type: "submit", preventDefault() {} });
  await new Promise((r) => setTimeout(r, 15));

  assert.equal(root.getAttribute("data-route-ready")?.startsWith("c6-thoat-tram"), true);
  assert.notEqual(root.querySelector('[role="alert"]'), null);
  assert.equal((await getStationSession(store)).session.active, true);

  // Thử nhảy thẳng sang con-ket-qua-chua-gui mà chưa qua bước xác thực PIN -> bấm "Vẫn thoát" bị đẩy về nhập PIN
  await router.go("c6-thoat-tram", { state: "con-ket-qua-chua-gui", live: "1" });
  const buttonsUnverified = [...root.querySelectorAll("button")];
  const forceBtnUnverified = buttonsUnverified.find((b) => b.textContent.includes("Vẫn thoát"));
  forceBtnUnverified.click();
  await new Promise((r) => setTimeout(r, 15));
  assert.equal((await getStationSession(store)).session.active, true);
  assert.equal(root.querySelector("form") !== null, true);

  // 2. Nhập đúng PIN 7391 khi còn 2 kết quả chưa gửi -> chuyển sang cảnh báo "Còn 2 kết quả chưa gửi"
  form = root.querySelector("form");
  pinInput = form.querySelector("input");
  pinInput.value = "7391";
  await form.dispatchEvent({ type: "submit", preventDefault() {} });
  await new Promise((r) => setTimeout(r, 15));

  assert.equal(root.textContent.includes("Còn 2 kết quả chưa gửi"), true);
  assert.equal(
    root.textContent.includes(
      "Nối mạng để gửi trước khi thoát. Nếu thoát bây giờ, kết quả vẫn nằm trên máy và sẽ gửi khi mở lại trạm của lớp này."
    ),
    true
  );

  // 3. Bấm "Vẫn thoát" sau khi đã xác thực PIN -> thoát chế độ trạm nhưng giữ nguyên 2 kết quả trong store
  const forceBtn = [...root.querySelectorAll("button")].find((b) =>
    b.textContent.includes("Vẫn thoát")
  );
  forceBtn.click();
  await new Promise((r) => setTimeout(r, 20));

  assert.equal((await getStationSession(store)).session.active, false);
  assert.equal((await getPendingStationResults(store, "ctd-07-tap")).length, 2);

  // Khi có mạng trở lại và giảng viên mở lại trạm của lớp CTĐ-07 -> hàng đợi tự gửi sạch
  setStationOnlineOverride(store, true);
  await openStationSession(store, {
    classKey: "ctd-07-tap",
    stationNumber: 2,
    pin: "7391",
  });
  assert.equal((await getPendingStationResults(store, "ctd-07-tap")).length, 0);

  const wrongDirectApi = await exitStationMode(store, { pin: "1111" });
  assert.equal(wrongDirectApi.ok, false);
  assert.equal(wrongDirectApi.reason, "wrong_pin");

  router.stop();
});

test("C4 Lượt tập (live): khi mạng lỗi và storage bền lỗi -> không sang C5, hiện 'Chưa lưu được kết quả.' + nút 'Thử lại' giữ nguyên UUID", async () => {
  const { createStationRemote } = await import("../js/screens/goi6/station-remote.js");
  const { setStationRemote } = await import("../js/screens/goi6/station-api.js");
  const prevLocationDesc = Object.getOwnPropertyDescriptor(globalThis, "location");
  Object.defineProperty(globalThis, "location", {
    configurable: true,
    writable: true,
    value: { search: "?api=live", hash: "" },
  });

  try {
    let failSend = true;
    const sentResults = [];
    const failingStorage = createStorage({
      indexedDB: null,
      localStorage: {
        getItem() {
          return null;
        },
        setItem() {
          throw new Error("QuotaExceededError");
        },
      },
    });
    const fetchImpl = async (url, init) => {
      const pathname = new URL(url).pathname;
      if (pathname.endsWith("/open")) {
        return {
          ok: true,
          status: 200,
          async text() {
            return JSON.stringify({
              stationToken: "tok_c4_retry",
              stationId: "st-c4-1",
              class: { id: "cls-c4", name: "CTĐ-07", kind: "thuong", under18: false },
              session: { id: "50000000-0000-4000-8000-0000000000c4", kind: "tap" },
              assignment: { module: "cpr", level: 2, prop: "bup-be" },
            });
          },
        };
      }
      if (pathname.endsWith("/heartbeat")) {
        return { ok: true, status: 204, async text() { return ""; } };
      }
      if (pathname.endsWith("/results")) {
        const body = JSON.parse(init.body);
        sentResults.push(body);
        if (failSend) {
          throw new TypeError("Offline");
        }
        return {
          ok: true,
          status: 201,
          async text() {
            return JSON.stringify({ id: body.result.id, includeInResearch: false });
          },
        };
      }
      return { ok: false, status: 404, async text() { return "{}"; } };
    };

    setStationRemote(
      createStationRemote({
        baseUrl: "http://127.0.0.1:54321",
        fetchImpl,
        storage: failingStorage,
      })
    );

    const env = createTestEnv();
    env.fakeWin.location = { search: "?api=live", hash: "" };
    await openStationSession(env.store, {
      qrToken: "qr_c4_retry",
      stationNumber: 2,
      pin: "1234",
    });

    await env.router.go("c4-luot-tap", { noCamera: "1" });
    const c4El = env.root.children[0];
    await c4El.finishTurnNow("pass");

    assert.equal(
      env.root.querySelector('[data-screen="c5-ket-qua-ngan"]'),
      null,
      "Không được điều hướng sang C5 khi lưu kết quả thất bại hoàn toàn"
    );
    assert.equal(env.root.textContent.includes("Chưa lưu được kết quả."), true);
    const retryBtn = [...env.root.querySelectorAll("button")].find((b) =>
      b.textContent.includes("Thử lại")
    );
    assert.notEqual(retryBtn, undefined, "Phải hiển thị nút 'Thử lại'");
    assert.equal(sentResults.length, 1);
    assert.equal(sentResults[0].captureMode, "live");

    // Có mạng trở lại -> bấm Thử lại phải giữ nguyên UUID gốc và sang C5
    failSend = false;
    retryBtn.click();
    await new Promise((r) => setTimeout(r, 30));

    assert.equal(sentResults.length, 2);
    assert.deepEqual(sentResults[1].result, sentResults[0].result, "Lượt thử lại giữ UUID, thời điểm và nội dung gốc");
    assert.equal(sentResults[1].captureMode, undefined, "Nút thử lại không khai lại nguồn ghi trực tiếp");
    assert.notEqual(
      env.root.querySelector('[data-screen="c5-ket-qua-ngan"]'),
      null,
      "Sau khi Thử lại thành công phải chuyển sang C5"
    );
    env.router.stop();
  } finally {
    setStationRemote(null);
    if (prevLocationDesc) {
      Object.defineProperty(globalThis, "location", prevLocationDesc);
    } else {
      delete globalThis.location;
    }
  }
});
