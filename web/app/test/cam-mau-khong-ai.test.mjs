// Cầm máu không dùng AI (docs/plans/2026-12-04-cam-mau-khong-ai.md, Owner duyệt 04/12).
// Camera không đo được lực ép, vết thương hay khăn, nên bước giữ ép chạy theo đồng hồ và người tập
// tự đánh giá có nhấc tay / mở khăn hay không. App không bật camera và không chấm bằng tín hiệu.
import test from "node:test";
import assert from "node:assert/strict";

import { buildSessionProtocol, createSessionEngine } from "../js/session/index.js";
import { toPracticeVM } from "../js/session/practice-state-map.js";

const QUESTION = "Bạn có nhấc tay hay mở khăn ra lần nào không?";

// Nhịp đồng hồ thay cho khung camera: không có tín hiệu nào.
function tickFor(engine, fromSec, seconds, hz = 15) {
  let state = engine.getState();
  const n = Math.round(seconds * hz);
  for (let k = 1; k <= n; k += 1) {
    state = engine.onFrame({ t: fromSec + k / hz, person_found: true, source: "clock" });
  }
  return { state, t: fromSec + n / hz };
}

function runToSelfReport(opts) {
  let result = null;
  const engine = createSessionEngine({ module: "cam-mau", variant: "mac-dinh", ...opts, onComplete: (r) => { result = r; } });
  engine.onFrame({ t: 0, person_found: true, source: "clock" });
  const total = engine.protocol.steps.reduce((s, st) => s + (st.targetHoldSec || st.durationSec || 0), 0);
  const { state } = tickFor(engine, 0, total + 1);
  return { engine, state, getResult: () => result };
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

test("giữ ép chạy theo đồng hồ, hết giờ thì hỏi tự đánh giá chứ chưa kết thúc", () => {
  const { state, getResult } = runToSelfReport({ level: 1 });
  assert.equal(getResult(), null);
  assert.equal(state.stateKey, "tu-danh-gia");
  assert.equal(state.prompt, QUESTION);
  assert.deepEqual(state.actions.map((a) => [a.id, a.label]), [["self-report-no", "Không"], ["self-report-yes", "Có"]]);
  assert.equal(state.danger, null);
});

test("trả lời Không: đạt, ghi thời gian giữ, nhấc tay = 0, ép lệch chỗ không đo", () => {
  const { engine, getResult } = runToSelfReport({ level: 1 });
  engine.submitSelfReport(false);
  const r = getResult();
  assert.equal(r.outcome, "pass");
  assert.equal(r.metrics.holdDurationSec, 60);
  assert.equal(r.metrics.liftCount, 0);
  assert.equal(r.metrics.offTargetSec, null);
  assert.deepEqual(r.dangerErrors, []);
  assert.equal(r.steps.find((s) => s.id === "giu-ep-60-giay").status, "ok");
});

test("trả lời Có: chưa đạt, nhấc tay > 0, gợi ý tập lại giữ ép 60 giây", () => {
  const { engine, getResult } = runToSelfReport({ level: 1 });
  engine.submitSelfReport(true);
  const r = getResult();
  assert.equal(r.outcome, "fail");
  assert.ok(r.metrics.liftCount > 0);
  assert.equal(r.steps.find((s) => s.id === "giu-ep-60-giay").status, "fail");
  assert.equal(r.recommendedSkill?.skillId, "giu-ep-60-giay");
});

test("Cấp 2 đạt thì mở Cấp 3; Cấp 3 không có điểm do máy chấm", () => {
  const l2 = runToSelfReport({ level: 2 });
  l2.engine.submitSelfReport(false);
  assert.equal(l2.getResult().unlockedLevel, 3);
  const l3 = runToSelfReport({ level: 3 });
  assert.equal(l3.state.stateKey, "tu-danh-gia");
  l3.engine.submitSelfReport(false);
  assert.equal(l3.getResult().outcome, "pass");
  assert.equal(l3.getResult().score, null);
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
  engine.onFrame({ t: 0, person_found: true, source: "clock" });
  const { state } = tickFor(engine, 0, 40, 2);
  assert.notEqual(state.stateKey, "may-nong");
  assert.equal(state.holdTimer.elapsedText, "0:40");
});

test("màn phiên tập: bước giữ không gắn nhãn \"Đang đo\"; hộp tự đánh giá có hai nút", () => {
  const engine = createSessionEngine({ module: "cam-mau", variant: "mac-dinh", level: 1, initialStepIndex: 2 });
  const { state: hold } = tickFor(engine, 0, 5);
  const holdVM = toPracticeVM(hold, { module: "cam-mau", level: 1 });
  assert.equal(holdVM.state, "hold");
  assert.equal(holdVM.chip, null);

  const { state: ask } = runToSelfReport({ level: 1 });
  const askVM = toPracticeVM(ask, { module: "cam-mau", level: 1 });
  assert.equal(askVM.prompt.text, QUESTION);
  assert.deepEqual(askVM.actions.map((a) => [a.id, a.label, a.primary]), [["self-report-no", "Không", true], ["self-report-yes", "Có", false]]);
});
