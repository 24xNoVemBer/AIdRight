import test from "node:test";
import assert from "node:assert/strict";
import { createSessionEngine, createFakeVision } from "../js/session/index.js";

function fatalState(variant) {
  let fake = null;
  const states = [];
  const engine = createSessionEngine({
    module: "cpr", variant, level: 2, initialStepIndex: 4,
    onResetCycleCount: () => fake?.meter.resetCount(),
    onResetMeter: () => fake?.meter.reset(),
  });
  fake = createFakeVision({
    scenario: "nhac-nan-nhan",
    onFrame: (m) => states.push(engine.onFrame(m)),
    onInterrupt: (r) => states.push(engine.interrupt(r)),
  });
  fake.runForSeconds(30);
  return states.find((s) => s.stateKey === "loi-nguy-hiem");
}

for (const variant of ["nguoi-lon", "duoi-nuoc"]) {
  test(`CPR ${variant}: lỗi nhấc nạn nhân không hiện chữ "Bé"`, () => {
    const st = fatalState(variant);
    assert.ok(st, "phải vào trạng thái lỗi nguy hiểm");
    assert.equal(st.danger.command, "Đặt nạn nhân nằm xuống!");
    assert.equal(st.danger.badge, "LỖI NGUY HIỂM");
    assert.ok(st.danger.note);
    assert.equal(st.danger.reason, "");
    assert.ok(!JSON.stringify(st.danger).includes("Bé"));
  });
}

test("CPR tre-em: lời nhắc 'Bé' giữ nguyên", () => {
  const st = fatalState("tre-em");
  assert.ok(st);
  assert.equal(st.danger.reason, "Bé cần được ép tim ngay");
});
