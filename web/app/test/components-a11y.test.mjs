import test from "node:test";
import assert from "node:assert/strict";
import { installDomShim } from "./dom-shim.js";
import {
  resetUidForTests,
  createButton,
  createProgressBar,
  createHeroCard,
  createModuleCard,
  createLevelStep,
  createStatusChip,
  createHistoryRow,
  createTabBar,
  createInput,
  createSelect,
  createEmergency115,
  createPictogram,
  createLogo,
  createQR,
  createStationNameTile,
  createWebStationCard,
  createWebStudentCell,
  createIllustration,
} from "../js/components/index.js";
import { mountGallery } from "../js/gallery.js";

test("FAB/Gọi 115 có đúng nhãn trợ năng, không có chữ trên nút, và chỉ nút trong Dialog mới gọi tel:115", () => {
  const doc = installDomShim();
  resetUidForTests();

  const { fab, dialog } = createEmergency115();
  doc.body.replaceChildren(fab, dialog);

  assert.equal(fab.tagName, "BUTTON");
  assert.equal(fab.getAttribute("type"), "button");
  assert.equal(fab.getAttribute("aria-label"), "Gọi 115");
  assert.equal(fab.getAttribute("aria-haspopup"), "dialog");
  assert.equal(fab.getAttribute("aria-controls"), dialog.getAttribute("id"));
  assert.equal(fab.getAttribute("href"), null);
  assert.equal(fab.textContent, "");
  assert.equal(fab.querySelectorAll('[href="tel:115"]').length, 0);

  // Trước khi bấm FAB, hộp thoại đang đóng
  assert.equal(dialog.open, false);

  // Bấm FAB mở hộp xác nhận "Gọi 115 ngay bây giờ?"
  fab.click();
  assert.equal(dialog.open, true);

  const titleEl = dialog.querySelector(".dialog-115__title");
  assert.equal(titleEl.textContent, "Gọi 115 ngay bây giờ?");
  assert.equal(dialog.getAttribute("aria-labelledby"), titleEl.getAttribute("id"));

  // Chỉ duy nhất nút xác nhận trong hộp thoại là <a href="tel:115">
  const telLinks = doc.body.querySelectorAll('[href="tel:115"]');
  assert.equal(telLinks.length, 1);
  assert.equal(telLinks[0].tagName, "A");
  assert.equal(telLinks[0].textContent, "Gọi 115");
  assert.equal(telLinks[0].classList.contains("btn--danger"), true);

  // Bấm vào khung trắng bên trong không tự đóng nhầm
  const panel = dialog.querySelector(".dialog-115__panel");
  dialog.dispatchEvent({ type: "click", target: panel });
  assert.equal(dialog.open, true);

  // Bấm nút Huỷ đóng hộp thoại
  const cancelBtn = dialog.querySelector("button.btn--secondary");
  assert.equal(cancelBtn.textContent, "Huỷ");
  cancelBtn.click();
  assert.equal(dialog.open, false);
});

test("Card/Hero, Card/Module, ProgressBar, LevelPath/Step, StatusChip và TabBar trả đúng thuộc tính trợ năng", () => {
  installDomShim();
  resetUidForTests();

  // Card/Hero không có eyebrow phía trên tiêu đề; chỉ bọc .tnum cho % tiến độ
  const hero = createHeroCard({
    type: "continue",
    title: "CPR · Cấp 2",
    meta: "Tiếp tục · khoảng 6 phút",
    progressPct: 60,
    progressPrefix: "Đã xong",
    progressSuffix: "cấp này",
    progressAriaLabel: "Tiến độ CPR Cấp 2",
    previousNote: "Lần trước chưa đạt: tay rời ngực 4 lần",
    ctaLabel: "Tập ngay",
  });
  const headerChildren = hero.querySelector(".ready-panel__header").children;
  assert.equal(headerChildren[0].classList.contains("ready-panel__title"), true);
  assert.equal(headerChildren[1].classList.contains("ready-panel__meta"), true);

  const heroBar = hero.querySelector('[role="progressbar"]');
  assert.equal(heroBar.getAttribute("aria-valuenow"), "60");
  assert.equal(heroBar.getAttribute("aria-valuemin"), "0");
  assert.equal(heroBar.getAttribute("aria-valuemax"), "100");
  assert.equal(heroBar.getAttribute("aria-label"), "Tiến độ CPR Cấp 2");

  const tnums = hero.querySelectorAll(".tnum");
  assert.equal(tnums.length, 1);
  assert.equal(tnums[0].textContent, "60%");

  // Card/Module ở trạng thái progress đánh dấu thanh tiến độ con là aria-hidden="true"
  const modProgress = createModuleCard({
    state: "progress",
    title: "Hồi sinh tim phổi (CPR)",
    levelProgress: "2/3",
    progressPct: 60,
    pictogramKind: "cpr",
    href: "#cpr",
  });
  assert.equal(modProgress.tagName, "A");
  const modInnerTrack = modProgress.querySelector(".progress-track");
  assert.equal(modInnerTrack.getAttribute("aria-hidden"), "true");
  assert.equal(modInnerTrack.getAttribute("role"), null);

  // Card/Module state=soon không phải link, không có mũi tên
  const modSoon = createModuleCard({
    state: "soon",
    title: "Sắp có",
    meta: "Tư thế nằm nghiêng an toàn, Hóc dị vật",
  });
  assert.equal(modSoon.tagName, "SECTION");
  assert.equal(modSoon.querySelector(".module-item__chevron"), null);

  // LevelPath/Step
  const stepCurrent = createLevelStep({
    level: 2,
    state: "current",
    title: "Cấp 2 · Quy trình có nhắc",
    statusText: "Đang tập",
  });
  assert.equal(stepCurrent.getAttribute("aria-current"), "step");

  const stepLocked = createLevelStep({
    level: 3,
    state: "locked",
    title: "Cấp 3 · Tình huống, có chấm điểm",
    statusText: "Khoá",
    onClick: () => {},
  });
  assert.equal(stepLocked.disabled, true);

  // StatusChip: cả 6 biến thể luôn có ký hiệu SVG + chữ
  for (const st of ["ok", "warn", "danger", "unscored", "unseen", "interrupted"]) {
    const chip = createStatusChip({ status: st, label: `Nhãn ${st}` });
    assert.ok(chip.querySelector("svg"), `StatusChip ${st} thiếu ký hiệu SVG`);
    assert.equal(chip.textContent, `Nhãn ${st}`);
  }

  // TabBar
  const tabs = createTabBar({ active: "tiendo" });
  assert.equal(tabs.tagName, "NAV");
  assert.equal(tabs.getAttribute("aria-label"), "Điều hướng chính");
  const activeItems = tabs.querySelectorAll('[aria-current="page"]');
  assert.equal(activeItems.length, 1);
  assert.equal(activeItems[0].textContent, "Tiến độ");
});

test("Input, Select, Illustration, Station/*, Web/* và gallery.js hoạt động đúng quy tắc từ ngữ & không trùng ID", () => {
  const doc = installDomShim();
  resetUidForTests();

  const field = createInput({
    label: "Mã PIN",
    value: "12",
    error: "Mã PIN phải đủ 4 số",
  });
  const labelEl = field.querySelector("label");
  const inputEl = field.querySelector("input");
  const alertEl = field.querySelector('[role="alert"]');
  assert.equal(labelEl.getAttribute("for"), inputEl.getAttribute("id"));
  assert.equal(inputEl.getAttribute("aria-invalid"), "true");
  assert.equal(inputEl.getAttribute("aria-describedby"), alertEl.getAttribute("id"));

  const sel = createSelect({
    label: "Đạo cụ",
    options: [{ value: "goi", label: "Gối" }],
    value: "goi",
  });
  assert.equal(
    sel.querySelector("label").getAttribute("for"),
    sel.querySelector("select").getAttribute("id")
  );

  // Chuẩn hoá từ ngữ AGENTS.md: truyền "manikin" tự đổi sang "búp bê tập CPR"
  const propIllu = createIllustration({
    type: "đạo cụ",
    propKind: "manikin",
    label: "Đạo cụ búp bê tập CPR",
  });
  assert.equal(propIllu.getAttribute("data-prop"), "búp bê tập CPR");
  assert.equal(propIllu.textContent.includes("manikin"), false);

  // Station/NameTile busy & consent-missing bị khoá bấm
  const busyTile = createStationNameTile({
    name: "Nguyễn An",
    statusText: "Đang tập ở trạm 3",
    state: "busy",
  });
  assert.equal(busyTile.disabled, true);

  // Web/StudentCell fail dùng biến thể cảnh báo vàng, không dùng danger
  const failCell = createWebStudentCell({
    name: "HS-04",
    statusText: "Chưa đạt",
    state: "fail",
  });
  assert.equal(failCell.classList.contains("web-student-cell--fail"), true);
  assert.equal(failCell.classList.contains("status-chip--danger"), false);

  // Kiểm tra các component còn lại dựng thành công bằng dữ liệu truyền vào
  assert.ok(createButton({ label: "Thử lại", kind: "secondary" }));
  assert.ok(createProgressBar({ value: 25, label: "Tiến độ" }));
  assert.ok(createHistoryRow({ title: "CPR · Cấp 1", chipLabel: "Đạt" }));
  assert.ok(createPictogram({ kind: "xoay", label: "Xoay ngang" }));
  assert.ok(createLogo({ showMark: true }));
  assert.ok(createQR({ code: "TRAM-01" }));
  assert.ok(createWebStationCard({ title: "Trạm 1", statusText: "Trực tuyến" }));

  // Dựng toàn bộ trang gallery.html và kiểm tra không có ID trùng nhau
  const galleryRoot = doc.createElement("main");
  doc.body.replaceChildren(galleryRoot);
  mountGallery(galleryRoot);

  const allWithId = galleryRoot.querySelectorAll("[id]");
  const seenIds = new Set();
  for (const node of allWithId) {
    const idVal = node.getAttribute("id");
    assert.equal(seenIds.has(idVal), false, `Trùng lặp thuộc tính id="${idVal}" trên gallery`);
    seenIds.add(idVal);
  }
  assert.equal(galleryRoot.textContent.toLowerCase().includes("manikin"), false);
  assert.equal(galleryRoot.textContent.includes("ĐÃ NHẤC TAY"), false);
  assert.equal(galleryRoot.textContent.includes("Đặt tay ép lại lên khăn"), false);
  assert.equal(galleryRoot.textContent.includes("Ép chậm lại một chút"), false);
  assert.equal(galleryRoot.textContent.includes("Ôn nhanh"), false);
  assert.equal(galleryRoot.textContent.includes("Ép chậm hơn"), true);
  assert.equal(galleryRoot.textContent.includes("Ép lại ngay, đừng mở khăn!"), true);
  assert.equal(galleryRoot.querySelector('[data-type="review"]'), null);
});
