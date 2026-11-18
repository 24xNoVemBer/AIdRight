import test from "node:test";
import assert from "node:assert/strict";
import { installDomShim } from "./dom-shim.js";
import * as Components from "../js/components/index.js";

test("Đã loại bỏ hoàn toàn Session/Counter và BadgeĐợt khỏi thư viện Đợt 1", () => {
  assert.equal("createSessionCounter" in Components, false);
  assert.equal("createBadgeDot" in Components, false);
});

test("HUD B6 và toàn bộ Session/* tuyệt đối không render số lần ép hay số hơi thổi dù truyền tín hiệu giả có count", () => {
  installDomShim();

  // Tín hiệu giả theo đúng hợp đồng JSON trong web/vision/README.md
  const visionFrame = {
    t: 12.4,
    person_found: true,
    doll_found: null,
    signals: {
      doll_lifted: false,
      hands_on_chest: true,
      head_tilted: null,
      mouth_to_mouth: null,
      object_in_mouth: null,
    },
    compression: {
      active: true,
      rate_bpm: 112.3,
      count: 19,
      zone: "ok",
    },
  };

  // Thử truyền cả count, compressionCount, breaths, breathCount vào RateRing và HUD B6
  const ring = Components.createSessionRateRing({
    state: visionFrame.compression.zone,
    bpm: visionFrame.compression.rate_bpm,
    count: visionFrame.compression.count,
    compressionCount: 19,
    breaths: 2,
  });
  assert.equal(ring.getAttribute("role"), "group");
  assert.equal(ring.textContent.includes("19"), false);
  assert.equal(ring.textContent.includes("/ 30"), false);
  assert.equal(ring.textContent.includes("lần ép"), false);
  assert.equal(ring.textContent.includes("hơi thổi"), false);

  const hud = Components.createSessionHud({
    mode: "cpr",
    status: "ok",
    contextText: "CPR · Cấp 2 · Ép tim",
    timerPrefix: "Đã tập",
    timerValue: "1:24",
    bpm: visionFrame.compression.rate_bpm,
    rateZone: visionFrame.compression.zone,
    promptText: "Tốt, giữ nhịp",
    progressCurrent: 2,
    progressValueText: "Chu kỳ 2 trên 5",
    count: visionFrame.compression.count,
    compression: visionFrame.compression,
    breaths: 2,
    breathCount: 2,
  });

  const renderedText = hud.textContent;
  assert.equal(renderedText.includes("112"), true);
  assert.equal(renderedText.includes("Tốt, giữ nhịp"), true);
  assert.equal(renderedText.includes("19"), false, "Không được hiện số lần ép 19");
  assert.equal(renderedText.includes("30"), false, "Không được hiện mẫu số 30 lần ép");
  assert.equal(renderedText.includes("lần ép"), false);
  assert.equal(renderedText.includes("hơi thổi"), false);

  // Viền tiến độ 5 đoạn không có bất kỳ chữ nào bên trong
  const progress = hud.querySelector(".session-progress");
  assert.equal(progress.getAttribute("role"), "progressbar");
  assert.equal(progress.getAttribute("aria-valuetext"), "Chu kỳ 2 trên 5");
  assert.equal(progress.children.length, 5);
  assert.equal(progress.textContent, "");
});

test("Luật cảnh báo & lỗi nguy hiểm trên B6: cảnh báo ẩn ngay không qua 'đã sửa'; 'đã sửa' chỉ dùng sau lỗi nguy hiểm", () => {
  installDomShim();

  const hud = Components.createSessionHud({
    mode: "cpr",
    status: "warn",
    contextText: "CPR · Cấp 2 · Ép tim",
    timerPrefix: "Đã tập",
    timerValue: "1:24",
    bpm: 112,
    rateZone: "ok",
    promptText: "Giữ tay trên ngực",
    warningLabel: "TAY RỜI NGỰC",
    progressCurrent: 2,
  });

  // Khi cảnh báo: không có biểu tượng ✓/‖ cạnh lời nhắc; dải hổ phách hiển thị ở đáy
  assert.equal(hud.querySelector(".session-prompt__badge"), null);
  const warnBand = hud.querySelector(".session-warning-band");
  assert.equal(warnBand.hidden, false);
  assert.equal(warnBand.getAttribute("role"), "status");
  assert.equal(warnBand.getAttribute("aria-live"), "polite");
  assert.equal(warnBand.textContent, "TAY RỜI NGỰC");

  // Cố tình truyền status="resolved" ngay sau cảnh báo -> bị chuẩn hoá thẳng về "ok", dải ẩn ngay
  hud.update({
    status: "resolved",
    bpm: 112,
    rateZone: "ok",
    promptText: "Tốt, giữ nhịp",
  });
  assert.equal(hud.getAttribute("data-status"), "ok");
  assert.equal(hud.querySelector(".session-warning-band").hidden, true);
  assert.notEqual(hud.querySelector(".session-prompt__badge"), null);

  // Khi gặp lỗi nguy hiểm: phủ đỏ toàn màn role="alert", thanh trên chuyển nền danger
  hud.update({
    status: "danger",
    dangerCommand: "Đặt nạn nhân nằm xuống!",
    dangerReason: "Bé cần được ép tim ngay",
    dangerNote: "Phiên tạm dừng cho đến khi sửa xong",
    audioPlaying: true,
  });
  assert.equal(hud.getAttribute("data-status"), "danger");
  assert.equal(
    hud.querySelector(".session-topbar").classList.contains("session-topbar--danger"),
    true
  );
  const overlay = hud.querySelector(".session-danger-overlay");
  assert.equal(overlay.hidden, false);
  assert.equal(overlay.getAttribute("role"), "alert");
  // Đang phát file thoại thu sẵn thì aria-live chuyển sang "off" để không đọc đè
  assert.equal(overlay.getAttribute("aria-live"), "off");

  // Sau lỗi nguy hiểm mới được phép vào trạng thái "resolved" ("đã sửa") và giữ đúng qua nhiều nhịp liên tiếp
  hud.update({
    status: "resolved",
    timerValue: "1:24",
    bpm: 110,
    rateZone: "ok",
    promptText: "Tốt. Tiếp tục ép tim",
  });
  assert.equal(hud.getAttribute("data-status"), "resolved");
  assert.equal(hud.querySelector(".session-danger-overlay").hidden, true);

  hud.update({
    status: "resolved",
    timerValue: "1:25",
    audioPlaying: true,
    bpm: 110,
    rateZone: "ok",
    promptText: "Tốt. Tiếp tục ép tim",
  });
  assert.equal(hud.getAttribute("data-status"), "resolved");

  hud.update({
    status: "resolved",
    timerValue: "1:25",
    audioPlaying: false,
    bpm: 110,
    rateZone: "ok",
    promptText: "Tốt. Tiếp tục ép tim",
  });
  assert.equal(hud.getAttribute("data-status"), "resolved");

  // Khi rời "resolved" sang trạng thái thường hoặc cảnh báo thì xoá quyền "resolved" cho đến khi có lỗi nguy hiểm mới
  hud.update({
    status: "ok",
    bpm: 112,
    rateZone: "ok",
    promptText: "Tốt, giữ nhịp",
  });
  assert.equal(hud.getAttribute("data-status"), "ok");

  hud.update({
    status: "resolved",
    bpm: 112,
    rateZone: "ok",
    promptText: "Tốt, giữ nhịp",
  });
  assert.equal(hud.getAttribute("data-status"), "ok");

  // Khởi tạo trực tiếp với status="resolved" không qua lỗi nguy hiểm cũng bị chuẩn hoá về "ok"
  const directResolvedHud = Components.createSessionHud({
    mode: "step",
    status: "resolved",
    contextText: "CPR · Cấp 2 · Ép tim",
    timerPrefix: "Đã tập",
    timerValue: "1:24",
    promptText: "Tốt. Tiếp tục ép tim",
  });
  assert.equal(directResolvedHud.getAttribute("data-status"), "ok");
});

test("Cầm máu nhấc tay (HoldTimer lifted) là LỖI NGUY HIỂM phủ đỏ toàn màn, không bao giờ render dải cảnh báo hổ phách", () => {
  installDomShim();

  const standaloneHold = Components.createSessionHoldTimer({
    state: "lifted",
    elapsedText: "0:17",
    targetText: "1:00",
  });
  assert.equal(standaloneHold.getAttribute("data-state"), "lifted");
  assert.equal(standaloneHold.querySelector(".session-warning-band"), null);

  // Ngay cả khi truyền nhầm status="warn" và warningLabel, holdState="lifted" vẫn buộc phủ đỏ DangerOverlay
  const bleedLiftedHud = Components.createSessionHud({
    mode: "bleed",
    status: "warn",
    holdState: "lifted",
    warningLabel: "CẢNH BÁO GIẢ",
    contextText: "Cầm máu · Cấp 1 · Giữ ép",
    timerPrefix: "Đã tập",
    timerValue: "0:17",
    holdElapsedText: "0:17",
    holdTargetText: "1:00",
  });

  assert.equal(bleedLiftedHud.getAttribute("data-status"), "danger");

  const warnBand = bleedLiftedHud.querySelector(".session-warning-band");
  assert.equal(warnBand.hidden, true);
  assert.equal(warnBand.textContent, "");

  const dangerOverlay = bleedLiftedHud.querySelector(".session-danger-overlay");
  assert.equal(dangerOverlay.hidden, false);
  assert.ok(dangerOverlay.querySelector(".session-danger-overlay__badge svg"));
  assert.equal(
    dangerOverlay.querySelector(".session-danger-overlay__badge").textContent,
    "LỖI NGUY HIỂM"
  );
  assert.equal(
    dangerOverlay.querySelector(".session-danger-overlay__command").textContent,
    "Ép lại ngay, đừng mở khăn!"
  );
  assert.equal(
    dangerOverlay.querySelector(".session-danger-overlay__reason").textContent,
    "Máu chưa cầm thì chưa được buông tay"
  );
  assert.equal(
    dangerOverlay.querySelector(".session-danger-overlay__note").textContent,
    "Phiên tạm dừng cho đến khi sửa xong"
  );
});
