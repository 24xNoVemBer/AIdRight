// Cầm máu không dùng AI (docs/plans/2026-12-04-cam-mau-khong-ai.md, Owner duyệt 04/12).
// Không bật camera. Mục 8: điện thoại nằm ngửa làm "vết thương", người tập ép lòng bàn tay qua khăn mỏng
// lên màn hình; app đo thời gian giữ ép và số lần nhấc tay bằng cảm ứng (tín hiệu `palm_on_screen`).
import test from "node:test";
import assert from "node:assert/strict";

import { buildSessionProtocol, createSessionEngine, SESSION_COPY } from "../js/session/index.js";
import { toPracticeVM } from "../js/session/practice-state-map.js";
import { createTouchHoldTracker } from "../js/session/touch-hold.js";

const LIFT_PROMPT = "Ép lại ngay, đừng mở khăn!";
const NO_TOUCH_PROMPT = "Máy chưa nhận tay bạn. Dùng khăn mỏng hơn hoặc ép trực tiếp lên màn hình.";

// Nhịp đồng hồ; `palm` = undefined (không có cảm ứng, ví dụ trạm), true (đang ép) hoặc false (nhấc tay).
function frame(t, palm) {
  const msg = { t, person_found: true, source: "clock" };
  if (palm !== undefined) msg.signals = { palm_on_screen: palm };
  return msg;
}

function tickFor(engine, fromSec, seconds, palm, hz = 15) {
  let state = engine.getState();
  const n = Math.round(seconds * hz);
  for (let k = 1; k <= n; k += 1) state = engine.onFrame(frame(fromSec + k / hz, palm));
  return { state, t: fromSec + n / hz };
}

function makeEngine(opts = {}) {
  let result = null;
  const engine = createSessionEngine({
    module: "cam-mau", variant: "mac-dinh", level: 1, ...opts, onComplete: (r) => { result = r; },
  });
  return { engine, getResult: () => result };
}

// Chạy hết 2 bước tự xác nhận (10 giây mỗi bước) rồi tới bước giữ ép.
function toHoldStep(engine, palm) {
  engine.onFrame(frame(0, palm));
  return tickFor(engine, 0, 20.5, palm).t;
}

test("protocol Cầm máu: không còn bước chờ tín hiệu camera ở mọi cấp và kỹ năng", () => {
  const configs = [
    { level: 1 }, { level: 1, skillId: "dat-khan" }, { level: 1, skillId: "ep-long-ban-tay" },
    { level: 2 }, { level: 3 },
  ];
  for (const cfg of configs) {
    const p = buildSessionProtocol({ module: "cam-mau", ...cfg });
    assert.ok(p.steps.length > 0);
    assert.ok(p.steps.every((s) => s.kind !== "bleed-hold"), JSON.stringify(cfg));
  }
  const l1 = buildSessionProtocol({ module: "cam-mau", level: 1 });
  assert.deepEqual(l1.steps.map((s) => s.kind), ["self-confirm", "self-confirm", "timed-hold"]);
  assert.equal(l1.steps[2].targetHoldSec, 60);
  assert.equal(buildSessionProtocol({ module: "cam-mau", level: 2 }).steps.find((s) => s.kind === "timed-hold").targetHoldSec, 120);
  assert.equal(buildSessionProtocol({ module: "cam-mau", level: 3 }).steps.find((s) => s.kind === "timed-hold").targetHoldSec, 180);
});

test("ép liên tục đủ 60 giây: tự kết thúc, đạt, nhấc tay 0 lần, không hỏi tự đánh giá", () => {
  const { engine, getResult } = makeEngine();
  const t = toHoldStep(engine, true);
  const { state } = tickFor(engine, t, 61, true);
  const r = getResult();
  assert.ok(r, "phiên phải tự kết thúc khi đủ giờ");
  assert.notEqual(state.stateKey, "tu-danh-gia");
  assert.equal(r.outcome, "pass");
  assert.equal(r.metrics.holdDurationSec, 60);
  assert.equal(r.metrics.liftCount, 0);
  assert.equal(r.metrics.offTargetSec, null);
  assert.deepEqual(r.dangerErrors, []);
  assert.equal(r.steps.find((s) => s.id === "giu-ep-60-giay").status, "ok");
});

test("nhấc tay giữa chừng: đồng hồ dừng, nhắc ép lại, đếm 1 lần, chưa đạt nhưng vẫn hoàn thành", () => {
  const { engine, getResult } = makeEngine();
  let t = toHoldStep(engine, true);
  ({ t } = tickFor(engine, t, 20, true));
  const lifted = tickFor(engine, t, 3, false);
  t = lifted.t;
  assert.equal(lifted.state.prompt, LIFT_PROMPT);
  assert.equal(lifted.state.speechText, LIFT_PROMPT);
  assert.equal(lifted.state.holdTimer.state, "lifted");
  assert.equal(lifted.state.holdTimer.elapsedText, "0:20", "đồng hồ không chạy khi nhấc tay");
  assert.equal(lifted.state.danger, null, "nhấc tay không phủ đỏ toàn màn");
  ({ t } = tickFor(engine, t, 41, true));
  const r = getResult();
  assert.ok(r);
  assert.equal(r.outcome, "fail");
  assert.equal(r.metrics.liftCount, 1);
  assert.equal(r.metrics.holdDurationSec, 60);
  assert.equal(r.steps.find((s) => s.id === "giu-ep-60-giay").status, "fail");
  assert.equal(r.recommendedSkill?.skillId, "giu-ep-60-giay");
});

test("chưa chạm màn hình lần nào: không tính là nhấc tay; sau 10 giây nhắc máy chưa nhận tay", () => {
  const { engine } = makeEngine();
  const t = toHoldStep(engine, false);
  const early = tickFor(engine, t, 5, false);
  assert.equal(early.state.prompt, SESSION_COPY.bleedHoldPrompt);
  const late = tickFor(engine, early.t, 6, false);
  assert.equal(late.state.prompt, NO_TOUCH_PROMPT);
  assert.equal(late.state.holdTimer.elapsedText, "0:00");
  const pressed = tickFor(engine, late.t, 2, true);
  assert.equal(pressed.state.prompt, SESSION_COPY.bleedHoldPrompt);
  engine.finishNow();
  assert.equal(engine.getResult().metrics.liftCount, 0);
});

test("không có tín hiệu cảm ứng (lớp Cầm máu cũ ở trạm): chạy theo đồng hồ, tự kết thúc, nhấc tay không đo", () => {
  const { engine, getResult } = makeEngine({ level: 3 });
  engine.onFrame(frame(0));
  const total = engine.protocol.steps.reduce((s, st) => s + (st.targetHoldSec || st.durationSec || 0), 0);
  tickFor(engine, 0, total + 1);
  const r = getResult();
  assert.ok(r, "không được treo chờ trả lời");
  assert.equal(r.outcome, "pass");
  assert.equal(r.metrics.liftCount, null);
  assert.equal(r.score, null);
});

test("kỹ năng lẻ không có bước giữ ép: không hỏi gì, không ghi thời gian giữ ép", () => {
  const { engine, getResult } = makeEngine({ skillId: "dat-khan" });
  engine.onFrame(frame(0, true));
  tickFor(engine, 0, 11, true);
  const r = getResult();
  assert.ok(r);
  assert.equal(r.metrics.holdDurationSec, null);
  assert.equal(r.metrics.liftCount, null);
});

test("Cấp 2 ép liên tục thì mở Cấp 3", () => {
  const { engine, getResult } = makeEngine({ level: 2 });
  engine.onFrame(frame(0, true));
  const total = engine.protocol.steps.reduce((s, st) => s + (st.targetHoldSec || st.durationSec || 0), 0);
  tickFor(engine, 0, total + 1, true);
  assert.equal(getResult().outcome, "pass");
  assert.equal(getResult().unlockedLevel, 3);
});

test("tín hiệu kiểu camera không ảnh hưởng: nhấc tay / lệch chỗ không gây lỗi nguy hiểm", () => {
  const engine = createSessionEngine({ module: "cam-mau", variant: "mac-dinh", level: 1, initialStepIndex: 2 });
  let state;
  for (let k = 0; k <= 15 * 10; k += 1) {
    state = engine.onFrame({ t: k / 15, person_found: true, signals: { hand_lifted: true, off_target: true } });
    assert.notEqual(state.status, "danger");
  }
  assert.equal(state.holdTimer.elapsedText, "0:10");
});

test("nhịp đồng hồ thưa không bị coi là máy nóng / tụt khung hình", () => {
  const engine = createSessionEngine({ module: "cam-mau", variant: "mac-dinh", level: 1, initialStepIndex: 2 });
  engine.onFrame(frame(0, true));
  const { state } = tickFor(engine, 0, 40, true, 2);
  assert.notEqual(state.stateKey, "may-nong");
  assert.equal(state.holdTimer.elapsedText, "0:40");
});

test("màn phiên tập: bước giữ không gắn nhãn \"Đang đo\"; không còn hộp tự đánh giá", () => {
  const engine = createSessionEngine({ module: "cam-mau", variant: "mac-dinh", level: 1, initialStepIndex: 2 });
  engine.onFrame(frame(0, true));
  const { state } = tickFor(engine, 0, 5, true);
  const vm = toPracticeVM(state, { module: "cam-mau", level: 1 });
  assert.equal(vm.state, "hold");
  assert.equal(vm.chip, null);
  assert.equal(typeof engine.submitSelfReport, "undefined");
});

// --- Bộ theo dõi chạm (touch-hold.js) ---

test("touch-hold: chưa chạm thì chưa ép; đặt tay thì đang ép", () => {
  const tr = createTouchHoldTracker({ graceMs: 400 });
  assert.equal(tr.sample(0).pressing, false);
  assert.equal(tr.sample(0).everTouched, false);
  tr.down(1, 100);
  assert.equal(tr.sample(150).pressing, true);
  assert.equal(tr.sample(150).everTouched, true);
});

test("touch-hold: nhấc tay ngắn hơn ngưỡng ân hạn vẫn tính là đang ép; quá ngưỡng là nhấc tay", () => {
  const tr = createTouchHoldTracker({ graceMs: 400 });
  tr.down(1, 0);
  tr.up(1, 1000);
  assert.equal(tr.sample(1200).pressing, true, "dịch tay 200 ms không phải nhấc tay");
  assert.equal(tr.sample(1500).pressing, false, "rời tay 500 ms là nhấc tay");
  tr.down(2, 1600);
  assert.equal(tr.sample(1650).pressing, true);
});

test("touch-hold: còn một ngón chạm thì vẫn đang ép dù ngón khác rời", () => {
  const tr = createTouchHoldTracker({ graceMs: 400 });
  tr.down(1, 0);
  tr.down(2, 10);
  tr.up(1, 100);
  assert.equal(tr.sample(5000).pressing, true);
  tr.up(2, 5000);
  assert.equal(tr.sample(5100).pressing, true);
  assert.equal(tr.sample(5500).pressing, false);
});

test("touch-hold: hủy chạm (pointercancel) xử lý như nhấc tay; reset xoá trạng thái", () => {
  const tr = createTouchHoldTracker({ graceMs: 400 });
  tr.down(1, 0);
  tr.cancel(1, 100);
  assert.equal(tr.sample(600).pressing, false);
  tr.reset();
  assert.equal(tr.sample(700).everTouched, false);
});
