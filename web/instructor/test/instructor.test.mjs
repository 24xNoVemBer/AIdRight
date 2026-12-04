import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { installDomShim } from "../../app/test/dom-shim.js";
import { expandInstructorStates } from "../js/manifest.js";
import { createInstructorApi } from "../js/api.js";
import { createInstructorRouter } from "../js/router.js";
import { mountInstructorDevCatalog } from "../js/dev.js";
import { d21ChiTietLopScreen } from "../js/screens/d2-1-chi-tiet-lop.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const INSTRUCTOR_DIR = path.resolve(__dirname, "..");

test("D2.1 chỉ gửi yêu cầu xóa lớp nháp sau xác nhận", async () => {
  installDomShim();
  const calls = [];
  const cls = { id: "draft", name: "Lớp nháp", status: "open", canDeleteDraft: true, sessions: [] };
  const api = {
    getClassDetail: async () => cls,
    manageClassLifecycle: async (...args) => calls.push(args),
  };
  const root = await d21ChiTietLopScreen.render({ api, params: { classId: cls.id }, go() {} });
  const deleteButton = root.querySelectorAll("button").find((button) => button.textContent === "Xóa lớp nháp");
  assert.ok(deleteButton);
  deleteButton.click();
  const dialog = root.querySelector("#d21-delete-draft");
  assert.equal(dialog.open, true);
  assert.deepEqual(calls, []);
  dialog.querySelectorAll("button").find((button) => button.textContent === "Xác nhận xóa").click();
  await new Promise((resolve) => setImmediate(resolve));
  assert.deepEqual(calls, [[cls.id, "delete_draft"]]);

  cls.canDeleteDraft = false;
  const withHistory = await d21ChiTietLopScreen.render({ api, params: { classId: cls.id }, go() {} });
  assert.equal(withHistory.querySelectorAll("button").some((button) => button.textContent === "Xóa lớp nháp"), false);
  assert.equal(withHistory.querySelectorAll("button").some((button) => button.textContent === "Lưu trữ lớp"), true);
});

function setupTestEnv(options = {}) {
  const doc = installDomShim();
  doc.title = "";
  const root = doc.createElement("div");
  root.setAttribute("id", "instructor-root");
  doc.body.appendChild(root);

  const win = {
    location: { search: "", hash: "" },
    _listeners: new Map(),
    addEventListener(type, fn) {
      if (!this._listeners.has(type)) {
        this._listeners.set(type, []);
      }
      this._listeners.get(type).push(fn);
    },
    removeEventListener(type, fn) {
      const arr = this._listeners.get(type) || [];
      this._listeners.set(
        type,
        arr.filter((item) => item !== fn)
      );
    },
  };

  const api = createInstructorApi();
  const downloads = [];
  const router = createInstructorRouter({
    root,
    api,
    doc,
    win,
    pollIntervalMs: options.pollIntervalMs ?? 0,
    onDownload: (payload) => downloads.push(payload),
  });

  return { doc, root, win, api, router, downloads };
}

function setControlValue(control, nextValue, eventType = "input") {
  control.value = nextValue;
  control.setAttribute("value", nextValue);
  control.dispatchEvent({ type: eventType, target: control });
}

function collectFiles(dir, exts) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...collectFiles(full, exts));
    } else if (exts.includes(path.extname(entry.name))) {
      out.push(full);
    }
  }
  return out;
}

test("Render trọn vẹn 8 màn × 15 trạng thái Gói 7, đúng quy tắc từ ngữ, không glyph/emoji/FAB 115, thanh bên khoá mục Đ2", async () => {
  const { root, router } = setupTestEnv();
  const allStates = expandInstructorStates();
  assert.equal(allStates.length, 15);

  const forbiddenSubstrings = [
    "manikin",
    "lỗi chết người",
    "🔥",
    "tel:115",
    "Ghi chú của giảng viên",
    "bản đồ nhiệt",
  ];
  const forbiddenGlyphs = ["●", "✓", "✗", "▲", "▾"];

  for (const item of allStates) {
    await router.go(item.id, { state: item.state });
    assert.equal(
      root.getAttribute("data-route-ready"),
      `${item.id}:${item.state}`,
      `Màn ${item.id} (${item.state}) phải đặt đúng data-route-ready`
    );

    const text = root.textContent;
    const lowered = text.toLowerCase();
    for (const bad of forbiddenSubstrings) {
      assert.equal(
        lowered.includes(bad.toLowerCase()),
        false,
        `Màn ${item.id} (${item.state}) không được chứa chuỗi cấm "${bad}"`
      );
    }
    for (const glyph of forbiddenGlyphs) {
      assert.equal(
        text.includes(glyph),
        false,
        `Màn ${item.id} (${item.state}) không được dùng ký tự glyph "${glyph}" thay icon SVG`
      );
    }

    assert.equal(root.querySelectorAll(".fab-115").length, 0);

    if (item.id !== "d0-dang-nhap") {
      const d2Items = root.querySelectorAll('[data-phase="d2"]');
      assert.equal(d2Items.length, 3);
      for (const navNode of d2Items) {
        assert.equal(navNode.getAttribute("aria-disabled"), "true");
        assert.notEqual(navNode.tagName, "A");
        assert.notEqual(navNode.tagName, "BUTTON");
        assert.equal(navNode.textContent.includes("Đ2"), true);
      }
    }
  }

  // Tuyến Đ2 (D1/D7/D9) không có trong router, tự chuyển an toàn về D0
  await router.renderHash("#/d1-tong-quan");
  assert.equal(root.getAttribute("data-screen-id"), "d0-dang-nhap");
  router.stop();
});

test("D0 Đăng nhập & Quên mật khẩu kiểm tra rỗng tại chỗ rồi điều hướng vào D2 không gọi mạng", async () => {
  const { root, router } = setupTestEnv();
  await router.start("#/d0-dang-nhap?state=mac-dinh");

  const form = root.querySelector("form");
  form.dispatchEvent({ type: "submit", target: form });
  await new Promise((r) => setTimeout(r, 10));

  assert.equal(root.getAttribute("data-screen-id"), "d0-dang-nhap");
  const alerts = root.querySelectorAll('[role="alert"]');
  assert.equal(alerts.length, 2);

  const emailInput = root.querySelector("#d0-login-email");
  const passInput = root.querySelector("#d0-login-password");
  setControlValue(emailInput, "giangvien@antam.vn");
  setControlValue(passInput, "matkhau123");

  const refreshedForm = root.querySelector("form");
  refreshedForm.dispatchEvent({ type: "submit", target: refreshedForm });
  await new Promise((r) => setTimeout(r, 10));

  assert.equal(root.getAttribute("data-screen-id"), "d2-danh-sach-lop");
  assert.equal(root.textContent.includes("4 lớp đang mở"), true);

  // Luồng quên mật khẩu
  await router.go("d0-dang-nhap", { state: "quen-mat-khau" });
  const resetForm = root.querySelector("form");
  resetForm.dispatchEvent({ type: "submit", target: resetForm });
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(root.querySelectorAll('[role="alert"]').length, 1);

  const resetEmail = root.querySelector("#d0-reset-email");
  setControlValue(resetEmail, "giangvien@antam.vn");
  const resetFormAfter = root.querySelector("form");
  resetFormAfter.dispatchEvent({ type: "submit", target: resetFormAfter });
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(root.getAttribute("data-route-ready"), "d0-dang-nhap:mac-dinh");
  router.stop();
});

test("D2 lọc lớp Đang mở / Đã xong, trạng thái trống và D2.1 phân biệt lớp can thiệp với đối chứng", async () => {
  const { root, router } = setupTestEnv();
  await router.go("d2-danh-sach-lop", { state: "mac-dinh" });

  assert.equal(root.textContent.includes("CTĐ-07"), true);
  assert.equal(root.textContent.includes("CTĐ-08"), true);
  assert.equal(root.textContent.includes("chỉ kiểm tra"), true);

  const doneTab = root.querySelector('[data-tab="done"]');
  doneTab.click();
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(root.textContent.includes("1 lớp đã xong"), true);
  assert.equal(root.textContent.includes("CTĐ-06"), true);

  await router.go("d2-danh-sach-lop", { state: "trong" });
  assert.equal(root.textContent.includes("Chưa có lớp nào"), true);

  await router.go("d2-1-chi-tiet-lop", { state: "can-thiep" });
  assert.equal(root.textContent.includes("Mở buổi học"), true);
  assert.equal(
    root.textContent.includes("Trạm biết lượt nào là kiểm tra nhờ loại buổi bạn bắt đầu ở đây."),
    true
  );

  await router.go("d2-1-chi-tiet-lop", { state: "doi-chung" });
  assert.equal(root.textContent.includes("Lớp đối chứng"), true);
  assert.equal(
    root.textContent.includes("Trạm chỉ dùng để làm ba bài kiểm tra, không có buổi Tập."),
    true
  );
  // Lớp đối chứng không có dòng buổi "Tập"
  const rows = root.querySelectorAll("tbody tr");
  assert.equal(rows.length, 3);
  for (const r of rows) {
    assert.equal(r.textContent.includes("Kiểm tra"), true);
  }
  router.stop();
});

test("D3 Tạo lớp và bảo mật học viên dưới 18 tuổi: chỉ lưu và hiện mã số HS-xx, không có tên người", async () => {
  const { root, router } = setupTestEnv();
  await router.go("d3-tao-lop", { state: "mac-dinh" });

  const switchBtn = root.querySelector("#d3-under18-switch");
  assert.equal(switchBtn.getAttribute("aria-checked"), "false");
  assert.equal(root.textContent.includes("Búp bê tập CPR"), true);

  // Bật công tắc dưới 18 tuổi
  switchBtn.click();
  assert.equal(root.querySelector("#d3-under18-switch").getAttribute("aria-checked"), "true");
  assert.equal(root.textContent.includes("Chỉ nhập mã số, ví dụ HS-07."), true);
  assert.equal(root.textContent.includes("HS-01"), true);
  assert.equal(root.textContent.includes("HS-04"), true);
  assert.equal(root.textContent.includes("Nguyễn An"), false);

  // Thêm mã số mới -> HS-05
  const buttons = root.querySelectorAll("button");
  const addCodeBtn = buttons.find((b) => b.textContent.includes("Thêm mã số"));
  addCodeBtn.click();
  assert.equal(root.textContent.includes("HS-05"), true);

  // Đổi tên lớp và lưu lớp dưới 18 tuổi
  const nameInput = root.querySelector("#d3-name");
  setControlValue(nameInput, "THCS-B1");
  const saveBtn = root.querySelectorAll("button").find((b) => b.textContent.includes("Lưu lớp"));
  saveBtn.click();
  await new Promise((r) => setTimeout(r, 15));

  assert.equal(root.getAttribute("data-screen-id"), "d2-1-chi-tiet-lop");
  assert.equal(root.textContent.includes("THCS-B1"), true);
  assert.equal(root.textContent.includes("5 học viên"), true);
  router.stop();
});

test("D4 Buổi học: SVG Mã QR, cập nhật lượt tập realtime từ fixture, ghép tên tạm và lớp dưới 18 chỉ hiện mã", async () => {
  const { root, router } = setupTestEnv({ pollIntervalMs: 35 });
  await router.go("d4-buoi-hoc", { state: "dang-chay" });

  const qrSvg = root.querySelector(".qr-box__svg");
  assert.ok(qrSvg);
  assert.equal(qrSvg.getAttribute("aria-label"), "Mã QR");
  assert.equal(root.textContent.includes("Mã QR"), true);

  const beforeRectCount = qrSvg.children.length;
  const refreshBtn = root.querySelectorAll("button").find((b) => b.textContent.includes("Tạo mã mới"));
  refreshBtn.click();
  await new Promise((r) => setTimeout(r, 10));
  const afterQrSvg = root.querySelector(".qr-box__svg");
  assert.ok(afterQrSvg);
  assert.equal(afterQrSvg.getAttribute("aria-label"), "Mã QR");
  assert.equal(beforeRectCount > 0 && afterQrSvg.children.length > 0, true);

  // Chờ 1 nhịp realtime: Nguyễn An từ "Đang tập" chuyển sang "Đạt", Phạm Dung sang "Đang tập"
  const deadline = Date.now() + 800;
  while (
    Date.now() < deadline &&
    !root.querySelector(".ins-student-grid").textContent.includes("Nguyễn AnĐạt")
  ) {
    await new Promise((r) => setTimeout(r, 15));
  }
  const cellsText = root.querySelector(".ins-student-grid").textContent;
  assert.equal(cellsText.includes("Nguyễn AnĐạt"), true);
  assert.equal(cellsText.includes("Phạm DungĐang tập"), true);

  // Mở trạng thái ghép tên tạm
  await router.go("d4-buoi-hoc", { state: "ghep-ten-tam" });
  const mergeDialog = root.querySelector("#d4-merge-dialog");
  assert.equal(mergeDialog.open, true);
  assert.equal(mergeDialog.textContent.includes("Ghép tên tạm"), true);

  const selectEl = mergeDialog.querySelector("#d4-merge-select");
  setControlValue(selectEl, "do-khanh", "change");
  setControlValue(mergeDialog.querySelector("#d4-merge-reason"), "Xác nhận cùng học viên");
  const mergeBtn = mergeDialog.querySelectorAll("button").find((b) => b.textContent === "Ghép");
  mergeBtn.click();
  await new Promise((r) => setTimeout(r, 15));

  assert.equal(mergeDialog.open, false);
  assert.equal(root.textContent.includes("Ngô Minh (tên tạm)"), false);
  assert.equal(root.textContent.includes("Có 1 tên tạm nhập ở trạm"), false);

  // Lớp dưới 18 tuổi trên D4 và D5 chỉ hiện mã số HS-xx
  await router.go("d4-buoi-hoc", { state: "dang-chay", classId: "thpt-a2" });
  const u18Text = root.querySelector("#main-content").textContent;
  assert.equal(u18Text.includes("HS-01"), true);
  assert.equal(u18Text.includes("Nguyễn An"), false);

  await router.go("d5-hoc-vien", { classId: "thpt-a2", studentId: "hs-01" });
  assert.equal(root.querySelector("h1").textContent, "HS-01");
  router.stop();
});

test("D6 Xuất CSV thật & D8 Phiếu đồng ý: ẩn danh nghiên cứu, lọc đúng người có phiếu và ngừng dùng khi rút đồng ý", async () => {
  const { root, router, downloads } = setupTestEnv();

  // 1. Xuất ở trạng thái ban đầu trên D6
  await router.go("d6-xuat", { classId: "ctd-07" });
  const practiceBtn = root
    .querySelectorAll("button")
    .find((b) => b.textContent.includes("Tải Excel cả lớp"));
  const researchBtn = root
    .querySelectorAll("button")
    .find((b) => b.textContent.includes("Tải dữ liệu nghiên cứu"));

  practiceBtn.click();
  researchBtn.click();
  await new Promise((r) => setTimeout(r, 15));

  assert.equal(downloads.length, 2);
  const practiceCsv = downloads[0];
  const researchCsvBefore = downloads[1];

  assert.equal(practiceCsv.filename, "ban-ghi-luyen-tap-ctd-07.csv");
  assert.equal(practiceCsv.content.startsWith("\uFEFF"), true);
  assert.deepEqual(practiceCsv.headers, [
    "Lớp",
    "Học viên",
    "Ngày tập",
    "Module",
    "Cấp đã đạt",
    "Các lỗi còn mắc",
  ]);
  assert.equal(practiceCsv.content.includes("Nguyễn An"), true);

  assert.equal(researchCsvBefore.filename, "du-lieu-nghien-cuu-an-danh.csv");
  assert.deepEqual(researchCsvBefore.headers, [
    "Mã ẩn danh",
    "Nhóm",
    "Lớp",
    "Kiểm tra trước",
    "Kiểm tra sau",
    "Kiểm tra sau 2 tuần",
  ]);
  // Dữ liệu nghiên cứu tuyệt đối không chứa họ tên thật và không chứa người chưa nộp phiếu (NC-103, HS-02)
  assert.equal(researchCsvBefore.content.includes("Nguyễn An"), false);
  assert.equal(researchCsvBefore.content.includes("Trần Bình"), false);
  assert.equal(researchCsvBefore.content.includes("Lê Văn Hải"), false);
  assert.equal(researchCsvBefore.content.includes("NC-101"), true);
  assert.equal(researchCsvBefore.content.includes("NC-201"), true);
  assert.equal(researchCsvBefore.content.includes("NC-U18-01"), true);
  assert.equal(researchCsvBefore.content.includes("NC-103"), false);
  assert.equal(researchCsvBefore.content.includes("NC-U18-02"), false);

  // 2. Xuất bản ghi luyện tập lớp dưới 18 tuổi: chỉ có cột "Mã số" và mã HS-xx
  await router.go("d6-xuat", { classId: "thpt-a2" });
  root
    .querySelectorAll("button")
    .find((b) => b.textContent.includes("Tải Excel cả lớp"))
    .click();
  await new Promise((r) => setTimeout(r, 15));
  const u18PracticeCsv = downloads[2];
  assert.deepEqual(u18PracticeCsv.headers, [
    "Lớp",
    "Mã số",
    "Ngày tập",
    "Module",
    "Cấp đã đạt",
    "Các lỗi còn mắc",
  ]);
  assert.equal(u18PracticeCsv.content.includes("HS-01"), true);

  // 3. Màn D8 xác nhận rút đồng ý của Nguyễn An (NC-101) -> xoá khỏi dữ liệu nghiên cứu nhưng vẫn giữ bản ghi lớp
  await router.go("d8-phieu-dong-y", { state: "xac-nhan-rut" });
  assert.equal(root.textContent.includes("29/32"), true);
  const withdrawDialog = root.querySelector("#d8-withdraw-dialog");
  assert.equal(withdrawDialog.open, true);
  assert.equal(withdrawDialog.textContent.includes("Rút đồng ý của Nguyễn An?"), true);
  assert.match(withdrawDialog.textContent, /Bản ghi luyện tập của lớp được giữ lại/);

  const confirmWithdrawBtn = withdrawDialog
    .querySelectorAll("button")
    .find((b) => b.textContent.includes("Xác nhận rút đồng ý"));
  confirmWithdrawBtn.click();
  await new Promise((r) => setTimeout(r, 15));

  assert.equal(root.textContent.includes("28/32"), true);

  // Đánh dấu đã nộp cho Lê Chi (NC-103) -> tăng lên 29/32
  const markLeChiBtn = root
    .querySelectorAll("button")
    .find((b) => b.getAttribute("aria-label") === "Đánh dấu đã nộp — Lê Chi");
  markLeChiBtn.click();
  await new Promise((r) => setTimeout(r, 15));
  assert.equal(root.textContent.includes("29/32"), true);

  const reconsentAnBtn = root.querySelectorAll("button").find((b) =>
    b.getAttribute("aria-label") === "Đánh dấu đã nộp — Nguyễn An");
  reconsentAnBtn.click();
  await new Promise((r) => setTimeout(r, 15));
  assert.equal(root.textContent.includes("30/32"), true);

  // Kiểm tra lại file xuất sau khi rút Nguyễn An và thêm Lê Chi
  await router.go("d6-xuat", { classId: "ctd-07" });
  root
    .querySelectorAll("button")
    .find((b) => b.textContent.includes("Tải Excel cả lớp"))
    .click();
  root
    .querySelectorAll("button")
    .find((b) => b.textContent.includes("Tải dữ liệu nghiên cứu"))
    .click();
  await new Promise((r) => setTimeout(r, 15));

  const practiceAfter = downloads[3];
  const researchAfter = downloads[4];
  assert.equal(practiceAfter.content.includes("Nguyễn An"), true);
  assert.equal(researchAfter.content.includes("NC-101"), false);
  assert.equal(researchAfter.content.includes("NC-103"), false);

  // 4. Màn D8 lớp dưới 18 tuổi hiện 2 cột Nhà trường & Phụ huynh, chỉ có mã HS-xx
  await router.go("d8-phieu-dong-y", { state: "lop-duoi-18" });
  const d8u18Text = root.querySelector("#main-content").textContent;
  assert.equal(d8u18Text.includes("Mã số"), true);
  assert.equal(d8u18Text.includes("Nhà trường"), true);
  assert.equal(d8u18Text.includes("Phụ huynh"), true);
  assert.equal(d8u18Text.includes("HS-01"), true);
  assert.equal(d8u18Text.includes("Nguyễn An"), false);
  router.stop();
});

test("Trang dev.html liệt kê đủ 15 trạng thái và mã nguồn Gói 7 tuân thủ 100% token, không gọi mạng", () => {
  const doc = installDomShim();
  const devRoot = doc.createElement("main");
  devRoot.setAttribute("id", "instructor-dev-root");
  doc.body.appendChild(devRoot);

  mountInstructorDevCatalog(devRoot);
  assert.equal(devRoot.getAttribute("data-dev-ready"), "true");
  assert.equal(devRoot.querySelectorAll("tbody tr").length, 15);

  const cssFiles = collectFiles(path.join(INSTRUCTOR_DIR, "css"), [".css"]);
  const jsFiles = collectFiles(path.join(INSTRUCTOR_DIR, "js"), [".js"]);

  for (const file of [...cssFiles, ...jsFiles]) {
    const src = fs.readFileSync(file, "utf8");
    const rel = path.relative(INSTRUCTOR_DIR, file);
    assert.equal(
      /#[0-9a-fA-F]{3,8}\b/.test(src),
      false,
      `${rel} không được chứa mã màu hex gán cứng ngoài tokens.css`
    );
    assert.equal(
      /\brgba?\s*\(|\bhsla?\s*\(/i.test(src),
      false,
      `${rel} không được chứa hàm màu rgb/hsl gán cứng`
    );
  }

  for (const file of jsFiles) {
    const src = fs.readFileSync(file, "utf8");
    const rel = path.relative(INSTRUCTOR_DIR, file);
    assert.equal(
      /\bfetch\s*\(|\bXMLHttpRequest\b/.test(src),
      false,
      `${rel} không được gọi mạng`
    );
  }
});

test("D3 Bài giao: Đ1 chỉ cho chọn module CPR (trạm chưa chạy Cầm máu, plan Cầm máu mục 8)", async () => {
  const { root, router } = setupTestEnv();
  await router.go("d3-tao-lop", { state: "mac-dinh" });
  const select = root.querySelector("#d3-module");
  assert.ok(select, "thiếu ô chọn Module");
  const labels = select.querySelectorAll("option").map((o) => o.textContent.trim());
  assert.deepEqual(labels, ["CPR"]);
  router.stop();
});
