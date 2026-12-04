import test from "node:test";
import assert from "node:assert/strict";
import { installDomShim } from "./dom-shim.js";
import * as Components from "../js/components/index.js";
import { promptSizeClass } from "../js/components/session-hud.js";

const base = {
  mode: "cpr",
  status: "ok",
  timerPrefix: "Đã tập",
  timerValue: "1:24",
  bpm: 112,
  rateZone: "ok",
  promptText: "Tốt, giữ nhịp",
};

test("HUD V2: root ở chế độ Practice và ✓ chỉ sau correct ở Cấp 1/2", () => {
  installDomShim();
  const l2 = Components.createSessionHud({ ...base, contextText: "CPR · Cấp 2 · Ép tim", level: 2 });
  assert.equal(l2.getAttribute("data-v2-mode"), "practice");
  assert.equal(l2.querySelector(".session-prompt__badge").getAttribute("data-state"), "ok");

  // BPM chưa đo hoặc vùng nhịp sai -> không ✓
  const measuring = Components.createSessionHud({ ...base, contextText: "CPR · Cấp 2 · Ép tim", level: 2, bpm: null, status: "measuring" });
  assert.equal(measuring.querySelector(".session-prompt__badge"), null);
  const slow = Components.createSessionHud({ ...base, contextText: "CPR · Cấp 2 · Ép tim", level: 2, rateZone: "slow" });
  assert.equal(slow.querySelector(".session-prompt__badge"), null);
  // Chế độ bước (không phải CPR ép) không ✓
  const step = Components.createSessionHud({ ...base, mode: "step", contextText: "CPR · Cấp 2 · Ngửa đầu" });
  assert.equal(step.querySelector(".session-prompt__badge"), null);
});

test("HUD V2: Cấp 3 là vỏ trung tính, không ✓/BPM/vòng nhịp/hổ phách, viền tĩnh", () => {
  installDomShim();
  for (const cfg of [{ level: 3 }, { contextText: "CPR · Cấp 3 · Đuối nước" }]) {
    const hud = Components.createSessionHud({
      ...base,
      contextText: "CPR · Cấp 3 · Đuối nước",
      ...cfg,
    });
    assert.equal(hud.getAttribute("data-level"), "3");
    assert.equal(hud.querySelector(".session-prompt__badge"), null, "không ✓");
    assert.equal(hud.querySelector(".rate-gauge"), null, "không vòng nhịp/BPM");
    assert.equal(hud.textContent.includes("112"), false);
    const prog = hud.querySelector(".session-progress");
    assert.equal(prog.getAttribute("aria-hidden"), "true");
    assert.equal(prog.getAttribute("role"), null);
    assert.equal(prog.children.length, 5);
    assert.equal(prog.querySelectorAll(".session-progress__seg--done").length, 0);
    assert.equal(prog.querySelectorAll(".session-progress__seg--active").length, 0);
  }
  // Cảnh báo an toàn vẫn hiện ở Cấp 3 nhưng trung tính (không hổ phách)
  const warn = Components.createSessionHud({
    ...base, status: "warn", level: 3, contextText: "CPR · Cấp 3 · Đuối nước",
    warningLabel: "MÁY ĐANG NÓNG",
  });
  const band = warn.querySelector(".session-warning-band");
  assert.equal(band.hidden, false);
  assert.ok(band.classList.contains("session-warning-band--neutral"));
  // "Đã sửa" bị chặn ở Cấp 3
  const resolved = Components.createSessionHud({ ...base, status: "danger", level: 3, contextText: "CPR · Cấp 3 · Đuối nước", dangerCommand: "Dừng lại!" });
  resolved.update({ status: "resolved" });
  assert.equal(resolved.querySelector(".session-prompt__badge"), null);
});

test("HUD V2: lỗi nguy hiểm phủ từ y=0, thanh trên bất hoạt; 'Đã sửa' không phải ✓", () => {
  installDomShim();
  const hud = Components.createSessionHud({
    ...base, status: "danger", level: 2, contextText: "CPR · Cấp 2 · Ép tim",
    dangerCommand: "Đặt nạn nhân nằm xuống!",
  });
  assert.equal(hud.querySelector(".session-topbar").hasAttribute("inert"), true);
  assert.equal(hud.querySelector(".session-danger-overlay").hidden, false);
  assert.equal(hud.querySelector(".session-stage"), null);
  hud.update({ status: "resolved", promptText: "Tiếp tục ép tim" });
  assert.ok(hud.querySelector(".session-prompt__badge--resolved"));
  assert.equal(hud.querySelector(".session-prompt__badge").getAttribute("data-glyph"), "resolved");
});

test("R-HUD-TYPE: lớp cỡ chữ lời nhắc 56/44/28 theo độ dài", () => {
  assert.equal(promptSizeClass("Ép nhanh hơn"), "v2-hud-prompt--l");
  assert.equal(promptSizeClass("Giữ chặt, đừng mở khăn"), "v2-hud-prompt--m");
  assert.equal(promptSizeClass("Quay lại trước máy để tập tiếp, bước ra cũng là tạm dừng"), "v2-hud-prompt--s");
});
