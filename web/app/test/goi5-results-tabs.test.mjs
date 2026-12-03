import test from "node:test";
import assert from "node:assert/strict";
import { installDomShim } from "./dom-shim.js";
import { resetUidForTests } from "../js/components/index.js";
import { expandManifestStates } from "../js/screens/manifest.js";
import { createRouter } from "../js/core/router.js";
import { createStorage } from "../js/core/storage.js";
import { createStore } from "../js/core/store.js";
import {
  SAMPLE_USER_LAN,
  SAMPLE_PROGRESS_CPR_CAP2_60,
  SAMPLE_RESULT_PASS,
  SAMPLE_RESULT_FAIL,
} from "../js/fixtures/common.js";
import { SAMPLE_RESULT_BLEED_PASS } from "../js/fixtures/goi5.js";

function createTestEnv(initialState = null) {
  const doc = installDomShim();
  resetUidForTests();
  const root = doc.createElement("div");
  root.id = "app-root";
  doc.body.replaceChildren(root);

  const backingMap = new Map();
  const fakeLocalStorage = {
    get length() {
      return backingMap.size;
    },
    key(idx) {
      return [...backingMap.keys()][idx] || null;
    },
    getItem(k) {
      return backingMap.has(k) ? backingMap.get(k) : null;
    },
    setItem(k, v) {
      backingMap.set(String(k), String(v));
    },
    removeItem(k) {
      backingMap.delete(String(k));
    },
    clear() {
      backingMap.clear();
    },
  };

  const storage = createStorage({ indexedDB: null, localStorage: fakeLocalStorage });
  const store = createStore({ storage, initialState });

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

  const router = createRouter({ root, store, doc, win: fakeWin });
  return { doc, root, store, storage, fakeLocalStorage, router };
}

test("Mọi màn × trạng thái Gói 5 trong manifest.js đều dựng thành công, không có nút 115 nổi hay nội dung Đ2", async () => {
  const { root, router } = createTestEnv();
  const goi5Rows = expandManifestStates({ goi: 5 });
  assert.equal(goi5Rows.length, 14);

  const forbiddenD2Texts = [
    "Vào lớp bằng mã riêng",
    "Nhắc ôn sau 3 tuần",
    "Giờ nhắc",
    "tuần liên tiếp có tập",
    "Nhịp ép trung bình qua các buổi",
  ];

  for (const row of goi5Rows) {
    resetUidForTests();
    const info = await router.go(row.id, { state: row.state });
    assert.equal(info.implemented, true, `Màn ${row.id}?state=${row.state} chưa được thực thi`);
    assert.equal(info.orientation, row.orientation);

    // Tuyệt đối không có FAB Gọi 115 hay liên kết tel:115 ở bất kỳ màn nào của Gói 5
    assert.equal(
      root.querySelectorAll(".fab-115").length,
      0,
      `Phát hiện .fab-115 trái phép trên ${row.id}?state=${row.state}`
    );
    assert.equal(
      root.querySelectorAll('[href="tel:115"]').length,
      0,
      `Phát hiện liên kết tel:115 trái phép trên ${row.id}?state=${row.state}`
    );

    // Không trùng lặp thuộc tính id trong DOM
    const seenIds = new Set();
    for (const node of root.querySelectorAll("[id]")) {
      const idVal = node.getAttribute("id");
      assert.equal(seenIds.has(idVal), false, `Trùng id="${idVal}" ở ${row.id}?state=${row.state}`);
      seenIds.add(idVal);
    }

    const text = root.textContent;
    assert.equal(text.toLowerCase().includes("manikin"), false);
    for (const bad of forbiddenD2Texts) {
      assert.equal(
        text.includes(bad),
        false,
        `Phát hiện nội dung Đ2 "${bad}" trên ${row.id}?state=${row.state}`
      );
    }
  }

  router.stop();
});

test("B7: lỗi nguy hiểm luôn đặt lên đầu, 'So với lần trước' là thẻ riêng, mở khoá cấp mới theo spec, điều hướng đúng B1 và A1", async () => {
  const { root, store, router } = createTestEnv();

  await store.setProgress("cpr", "duoi-nuoc", 1, { state: "done", pct: 100 }); // seed: đạt Cấp 1 -> mở Cấp 2

  // 1. Ghi phiên trước (71%) rồi ghi phiên chưa đạt có lỗi nguy hiểm (58%) vào store
  await store.addSessionResult({
    id: "prev-session",
    module: "cpr",
    variant: "duoi-nuoc",
    level: 2,
    durationSec: 300,
    outcome: "fail",
    metrics: { meanRateBpm: 105, inTargetPct: 71, longestPauseSec: 6, handsOffCount: 2 },
  });

  await store.addSessionResult({
    ...SAMPLE_RESULT_FAIL,
    id: "latest-danger-session",
    comparisonText: null, // để B7 tự tính đối chiếu từ phiên liền trước trong store
  });

  // Mở B7 Tóm tắt ngang không truyền ?state= -> đọc kết quả mới nhất từ store
  await router.go("b7-tom-tat", { id: "latest-danger-session" });
  assert.equal(root.textContent.includes("Có 1 lỗi nguy hiểm: nhấc nạn nhân lên"), true);
  assert.equal(root.textContent.includes("CHƯA ĐẠT"), true);
  // Bấm "Xem chi tiết" chuyển sang B7 chi tiết dọc của cùng phiên
  const detailBtn = root
    .querySelectorAll("button")
    .find((b) => b.textContent.includes("Xem chi tiết"));
  assert.ok(detailBtn);
  detailBtn.click();
  await new Promise((r) => setTimeout(r, 0));
  assert.equal(router.getCurrentHash(), "#/b7-ket-qua?id=latest-danger-session");

  // Kiểm tra thứ tự các thẻ trong B7 chi tiết: lỗi nguy hiểm PHẢI đứng đầu tiên
  const mainEl = root.querySelector("main.result-scroll");
  const dataSections = mainEl
    .querySelectorAll("[data-section]")
    .map((node) => node.getAttribute("data-section"));

  assert.equal(dataSections[0], "danger-errors", "Thẻ lỗi nguy hiểm phải đứng đầu tiên");
  assert.deepEqual(dataSections, [
    "danger-errors",
    "steps",
    "metrics",
    "timeline",
    "comparison",
    "recommended",
  ]);

  // "So với lần trước" là thẻ .clinical-panel riêng biệt, tự tính "58% so với 71%"
  const compareCard = root.querySelector('[data-section="comparison"]');
  assert.equal(compareCard.classList.contains("clinical-panel"), true);
  assert.equal(compareCard.querySelector("h2").textContent, "So với lần trước");
  assert.equal(
    compareCard.textContent.includes("Nhịp kém đều hơn lần trước: 58% so với 71%."),
    true
  );

  // Có lỗi nguy hiểm thì tuyệt đối không mở khoá cấp mới
  assert.equal(root.querySelector('[data-section="unlock"]'), null);

  // Nút "Tập lại" -> B1 cùng bài (module=cpr, variant=duoi-nuoc, level=2)
  const retryBtn = root
    .querySelectorAll("button")
    .find((b) => b.textContent.trim() === "Tập lại");
  assert.ok(retryBtn);
  retryBtn.click();
  await new Promise((r) => setTimeout(r, 0));
  assert.equal(
    router.getCurrentHash(),
    "#/b1-dao-cu?state=cpr&module=cpr&level=2&variant=duoi-nuoc"
  );

  // 2. Mở khoá cấp 3 khi đạt cấp 2 lần đầu; nút "Về module" -> A1 (màn chờ Gói 2)
  await store.addSessionResult({
    ...SAMPLE_RESULT_PASS,
    id: "pass-cap2-unlock",
    unlockedLevel: null, // kiểm tra logic tự mở khoá cấp 3 theo spec
  });
  await router.go("b7-ket-qua", { id: "pass-cap2-unlock" });

  const unlockCard = root.querySelector('[data-section="unlock"]');
  assert.notEqual(unlockCard, null);
  assert.equal(unlockCard.textContent.includes("Đã mở cấp 3"), true);
  assert.equal(store.getProgress("cpr", "duoi-nuoc", 3).state, "current");

  const toModuleBtn = root
    .querySelectorAll("button")
    .find((b) => b.textContent.includes("Về module"));
  assert.ok(toModuleBtn);
  toModuleBtn.click();
  await new Promise((r) => setTimeout(r, 0));
  assert.equal(router.getCurrentHash(), "#/a1-module?state=cpr&module=cpr&variant=duoi-nuoc");
  assert.equal(root.textContent.includes("Chưa làm: a1-module"), false); // Gói 2 đã dựng A1

  // 3. Mở khoá cấp 2 khi hoàn thành đủ kỹ năng cấp 1 (camera đạt 3 lần liên tiếp + tự xác nhận)
  await store.setProgress("cam-mau", "mac-dinh", 1, {
    skills: {
      "goi-115": { streak: 0, confirmed: true, done: true },
      "dat-khan": { streak: 3, confirmed: false, done: true },
      "ep-long-ban-tay": { streak: 3, confirmed: false, done: true },
      "giu-ep-lien-tuc": { streak: 3, confirmed: false, done: true },
      "dat-them-khan": { streak: 0, confirmed: true, done: true },
    },
  });
  await store.addSessionResult({
    ...SAMPLE_RESULT_BLEED_PASS,
    id: "bleed-cap1-complete",
    unlockedLevel: null,
  });
  await router.go("b7-ket-qua", { id: "bleed-cap1-complete" });
  const bleedUnlock = root.querySelector('[data-section="unlock"]');
  assert.notEqual(bleedUnlock, null);
  assert.equal(bleedUnlock.textContent.includes("Đã mở cấp 2"), true);
  assert.equal(store.getProgress("cam-mau", "mac-dinh", 2).state, "current");

  router.stop();
});

test("B7: không lặp CTA khi kỹ năng được đề xuất chính là kỹ năng đang tập", async () => {
  const { root, store, router } = createTestEnv();
  await store.addSessionResult({
    ...SAMPLE_RESULT_FAIL,
    id: "same-recommended-skill",
    skillId: "ep-dung-nhip",
    recommendedSkill: {
      module: "cpr",
      level: 1,
      skillId: "ep-dung-nhip",
      label: "Ép đúng nhịp (cấp 1), khoảng 2 phút.",
    },
  });
  await router.go("b7-ket-qua", { id: "same-recommended-skill" });

  const labels = root.querySelectorAll(".result-actions button").map((button) => button.textContent.trim());
  assert.deepEqual(labels.filter((label) => label.startsWith("Tập lại")), ["Tập lại"]);
  router.stop();
});

test("B7: giữ CTA kỹ năng khi recommendation hợp lệ khác kỹ năng đang tập", async () => {
  const { root, store, router } = createTestEnv();
  await store.addSessionResult({
    ...SAMPLE_RESULT_FAIL,
    id: "different-recommended-skill",
    skillId: "dat-tay",
    recommendedSkill: {
      module: "cpr",
      level: 1,
      skillId: "ep-dung-nhip",
      label: "Ép đúng nhịp (cấp 1), khoảng 2 phút.",
    },
  });
  await router.go("b7-ket-qua", { id: "different-recommended-skill" });

  const labels = root.querySelectorAll(".result-actions button").map((button) => button.textContent.trim());
  assert.ok(labels.includes("Tập lại"));
  assert.ok(labels.includes("Tập lại kỹ năng này"));
  router.stop();
});

test("B7 & A2: phiên bị gián đoạn không tính là chưa đạt và không trừ tiến độ", async () => {
  const { root, store, router } = createTestEnv({
    profile: SAMPLE_USER_LAN,
    progress: SAMPLE_PROGRESS_CPR_CAP2_60,
  });

  const beforePct = store.getProgress("cpr", "duoi-nuoc", 2).pct;
  assert.equal(beforePct, 60);

  await store.addSessionResult({
    id: "interrupted-call-1",
    module: "cpr",
    variant: "duoi-nuoc",
    level: 2,
    durationSec: 125,
    outcome: "interrupted",
    interruptionReason: "Có cuộc gọi đến",
  });

  // Tiến độ giữ nguyên 60%, không bị trừ hay đánh dấu chưa đạt
  assert.equal(store.getProgress("cpr", "duoi-nuoc", 2).pct, 60);
  assert.equal(store.getResults({ includeInterrupted: false }).length, 0);

  await router.go("b7-ket-qua", { id: "interrupted-call-1" });
  assert.equal(root.querySelector(".result-header__title").textContent, "Gián đoạn");
  assert.equal(
    root.textContent.includes("Nó không tính là chưa đạt và không tính vào tiến độ."),
    true
  );
  // Không có bất kỳ chip danger hay warn nào trên màn gián đoạn
  assert.equal(root.querySelector('[data-status="danger"]'), null);
  assert.equal(root.querySelector('[data-status="warn"]'), null);
  assert.notEqual(root.querySelector('[data-status="interrupted"]'), null);

  // Trên A2 Tiến độ, dòng phiên gián đoạn hiển thị chip "Gián đoạn" (không phải "Chưa đạt")
  await router.go("a2-tien-do");
  const historyRow = root.querySelector(".history-row");
  assert.ok(historyRow);
  assert.equal(historyRow.textContent.includes("Gián đoạn"), true);
  assert.equal(historyRow.textContent.includes("Chưa đạt"), false);

  router.stop();
});

test("A2 Tiến độ: trống hiện A2 trống; có kết quả thì nhóm theo ngày, lọc module và mở đúng phiên khi bấm", async () => {
  const { root, store, router } = createTestEnv();

  // 1. Khi store rỗng -> tự hiện trạng thái A2 trống
  await router.go("a2-tien-do");
  assert.equal(root.textContent.includes("Chưa có buổi tập nào"), true);
  assert.equal(root.textContent.includes("Bắt đầu với CPR cấp 1"), true);
  assert.equal(root.querySelector(".goi5-hero-art img")?.getAttribute("src"), "./assets/illustrations/a2-trong.webp");
  assert.equal(root.querySelector(".goi5-hero-art img")?.getAttribute("alt"), "Chưa có gì ở đây");
  assert.equal(root.textContent.includes("Chưa có gì ở đây"), false);

  // 2. Thêm 2 buổi vào 2 ngày khác nhau và 2 module khác nhau
  const now = new Date();
  const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);

  await store.addSessionResult({
    ...SAMPLE_RESULT_BLEED_PASS,
    id: "hist-bleed-yesterday",
    timestamp: yesterday.toISOString(),
  });
  await store.addSessionResult({
    ...SAMPLE_RESULT_PASS,
    id: "hist-cpr-today",
    timestamp: now.toISOString(),
  });

  await router.go("a2-tien-do");
  const groupHeadings = root
    .querySelectorAll(".goi5-date-group__heading")
    .map((h) => h.textContent);
  assert.deepEqual(groupHeadings, ["Hôm nay", "Hôm qua"]);
  assert.equal(root.querySelectorAll(".history-row").length, 2);

  // Lọc sang module "Cầm máu" -> chỉ còn 1 dòng của hôm qua
  const bleedFilterBtn = root.querySelector('[data-filter="cam-mau"]');
  bleedFilterBtn.click();
  assert.equal(root.querySelectorAll(".history-row").length, 1);
  assert.equal(root.querySelector(".history-row").textContent.includes("Cầm máu"), true);

  // Bấm vào dòng đó -> mở đúng màn B7 Kết quả của phiên "hist-bleed-yesterday"
  root.querySelector(".history-row").click();
  await new Promise((r) => setTimeout(r, 0));
  assert.equal(router.getCurrentHash(), "#/b7-ket-qua?id=hist-bleed-yesterday&from=history&filter=cam-mau");
  assert.equal(root.textContent.includes("Cầm máu · Cấp 1 · Giữ ép liên tục"), true);

  router.stop();
});

test("A3.1 lưu cài đặt phiên tập vào store; A3.2 hộp xác nhận xoá thật toàn bộ store", async () => {
  const { root, store, fakeLocalStorage, router } = createTestEnv({
    profile: SAMPLE_USER_LAN,
    progress: SAMPLE_PROGRESS_CPR_CAP2_60,
    results: [SAMPLE_RESULT_PASS, SAMPLE_RESULT_FAIL],
  });

  // 1. A3.1 Cài đặt phiên tập lưu thẳng vào store
  await router.go("a3-1-cai-dat");
  const rangeInput = root.querySelector('input[type="range"]');
  rangeInput.setAttribute("value", "55");
  rangeInput.dispatchEvent({ type: "change", target: rangeInput });
  await new Promise((r) => setTimeout(r, 0));

  root.querySelector('[data-setting="metronomeEnabled"]').click();
  await new Promise((r) => setTimeout(r, 0));

  root.querySelector('[data-setting="skeletonEnabled"]').click();
  await new Promise((r) => setTimeout(r, 0));

  root.querySelector('[data-setting="dominantHand"]').click();
  await new Promise((r) => setTimeout(r, 0));

  root.querySelector('[data-setting="modelCached"]').click();
  await new Promise((r) => setTimeout(r, 0));

  const updatedSettings = store.getSettings();
  assert.equal(updatedSettings.voiceVolume, 55);
  assert.equal(updatedSettings.metronomeEnabled, false);
  assert.equal(updatedSettings.skeletonEnabled, true);
  assert.equal(updatedSettings.dominantHand, "left");
  assert.equal(updatedSettings.modelCached, true);
  assert.equal(fakeLocalStorage.length > 0, true);

  // 2. A3.2 Quyền riêng tư: bấm nút xoá mở hộp xác nhận; bấm Huỷ chưa xoá; bấm Xoá xoá sạch toàn bộ store
  await router.go("a3-2-quyen-rieng-tu");
  const dialog = root.querySelector("dialog");
  assert.equal(dialog.open, false);

  const openDeleteBtn = root
    .querySelectorAll("button")
    .find((b) => b.textContent.includes("Xoá toàn bộ lịch sử trên máy"));
  openDeleteBtn.click();
  assert.equal(dialog.open, true);
  assert.equal(dialog.textContent.includes("Xoá toàn bộ lịch sử?"), true);

  // Bấm "Huỷ" -> đóng hộp, dữ liệu vẫn còn nguyên
  const cancelBtn = dialog
    .querySelectorAll("button")
    .find((b) => b.textContent.trim() === "Huỷ");
  cancelBtn.click();
  assert.equal(dialog.open, false);
  assert.equal(store.getResults().length, 2);
  assert.equal(store.getProfile().displayName, "Lan");

  // Mở lại và bấm "Xoá" -> xoá sạch toàn bộ store và bộ nhớ lưu trữ
  openDeleteBtn.click();
  const confirmBtn = dialog
    .querySelectorAll("button")
    .find((b) => b.textContent.trim() === "Xoá");
  confirmBtn.click();
  await new Promise((r) => setTimeout(r, 0));

  assert.equal(dialog.open, false);
  assert.equal(store.getResults().length, 0);
  assert.equal(store.getProfile().displayName, "");
  assert.equal(store.isOnboarded(), false);
  assert.equal(store.getProgress("cpr", "duoi-nuoc", 2).pct, 0);
  assert.equal(store.getSettings().voiceVolume, 80);
  assert.equal(fakeLocalStorage.length, 0);
  assert.equal(root.querySelector('[data-cleared="true"]').hidden, false);

  router.stop();
});
