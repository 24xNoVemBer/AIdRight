import test from "node:test";
import assert from "node:assert/strict";
import { toPracticeVM } from "../js/session/practice-state-map.js";
import { SESSION_COPY } from "../js/session/steps.js";

const base = (patch = {}) => ({
  stateKey: "dang-do", hudMode: "cpr", status: "measuring", level: 2,
  contextText: "CPR · Cấp 2 · Ép tim", prompt: SESSION_COPY.cprMeasuringPrompt,
  step: { barLabel: "Ép tim", number: 2 },
  progress: { segments: ["done", "current", "todo", "todo", "todo"] },
  rateRing: { visible: true },
  ...patch,
});

test("maps calibration and measurement with the ring rate (spec 5.3 B6)", () => {
  const calibrating = toPracticeVM(base({ stateKey: "calibrating", status: "calibrating" }), { checklist: [] });
  assert.equal(calibrating.state, "calibrating");
  assert.equal(calibrating.chip.label, "Đang căn chỉnh");
  assert.equal(calibrating.ring, null);
  assert.deepEqual(calibrating.checklist, []);
  const measuring = toPracticeVM(base());
  assert.equal(measuring.chip.label, "Đang đo");
  assert.equal(measuring.ring.visible, true);
  assert.equal(measuring.ring.bpm, null);
  assert.equal(measuring.ring.zone, "measuring");
  const rated = toPracticeVM(base({ stateKey: "dung-nhip", status: "ok", rateRing: { visible: true, state: "ok", bpm: 111.6 } }));
  assert.deepEqual([rated.ring.bpm, rated.ring.zone], [112, "ok"]);
});

test("maps correct and warning, with warning label kept separate from fix prompt", () => {
  const correct = toPracticeVM(base({ stateKey: "dung-nhip", status: "ok" }));
  assert.equal(correct.state, "correct");
  assert.equal(correct.prompt.glyph, "check");
  const warning = toPracticeVM(base({ stateKey: "cham", status: "warn", warning: { label: "CHẬM" }, prompt: "Ép nhanh hơn" }));
  assert.equal(warning.state, "warning");
  assert.equal(warning.band.label, "CHẬM");
  assert.equal(warning.prompt.text, "Ép nhanh hơn");
});

test("maps lost, unscored, paused and hold states", () => {
  const lost = toPracticeVM(base({ stateKey: "mat-khung", status: "paused", note: SESSION_COPY.outOfFrameNote }));
  assert.equal(lost.state, "lost");
  assert.equal(lost.prompt.glyph, "pause");
  assert.equal(lost.caption, SESSION_COPY.outOfFrameNote);
  const unscored = toPracticeVM(base({ stateKey: "buoc-tu-xac-nhan", status: "unscored", note: "Chưa chấm" }));
  assert.equal(unscored.state, "unscored");
  assert.equal(unscored.chip.label, "Bước chưa chấm");
  const paused = toPracticeVM(base({ stateKey: "mat-khung", status: "paused", actions: [{ id: "resume-manual", label: "Tiếp tục" }, { id: "end", label: "Kết thúc" }] }));
  assert.equal(paused.state, "paused");
  assert.deepEqual(paused.actions.map((a) => a.id), ["resume-manual", "end"]);
  const hold = toPracticeVM(base({ stateKey: "dang-giu", hudMode: "bleed", status: "ok", holdTimer: { visible: true, elapsedText: "0:12" }, actions: [{ id: "end", label: "Kết thúc" }], prompt: SESSION_COPY.bleedHoldPrompt }));
  assert.equal(hold.state, "hold");
  assert.equal(hold.caption, "0:12");
  assert.deepEqual(hold.actions, []);
});

test("projects L3 neutrally, keeps fatal metadata and thermal/audio notices", () => {
  const l3 = toPracticeVM(base({ level: 3, stateKey: "dung-nhip", status: "ok", prompt: SESSION_COPY.level3SilentPrompt, rateRing: { visible: true } }));
  assert.equal(l3.state, "l3");
  assert.equal(l3.chip.kind, "neutral");
  assert.equal(l3.prompt.text, "Đang đo");
  assert.equal(l3.ring.still, true);
  assert.deepEqual(l3.progress, ["todo", "todo", "todo", "todo", "todo"]);
  const fatal = toPracticeVM(base({ status: "danger", danger: { badge: "✕ LỖI NGUY HIỂM", command: "Ép lại", note: "Dừng phiên" } }));
  assert.deepEqual(fatal.fatal, { chipLabel: "✕ LỖI NGUY HIỂM", command: "Ép lại", note: "Dừng phiên" });
  const thermal = toPracticeVM(base({ stateKey: "may-nong", status: "warn", warning: { label: "MÁY ĐANG NÓNG" } }));
  assert.equal(thermal.state, "thermal");
  assert.equal(thermal.band.label, "MÁY ĐANG NÓNG");
  assert.equal(toPracticeVM(base(), { notice: "Khong phat duoc loi nhac" }).notice, "Khong phat duoc loi nhac");
});

test("reads the L1 consecutive-pass streak without changing progress", () => {
  const store = { getProgress: () => ({ skills: { skillA: { streak: 2 } } }) };
  const vm = toPracticeVM(base({ level: 1 }), { module: "cpr", variant: "duoi-nuoc", skillId: "skillA", store });
  assert.deepEqual(vm.streak, { n: 2, of: 3 });
});
test("prompt sizing uses visible prompt text and excludes any glyph", () => {
  assert.equal(toPracticeVM(base({ prompt: "Tốt, giữ nhịp", stateKey: "dung-nhip", status: "ok" })).prompt.size, "m");
  assert.equal(toPracticeVM(base({ prompt: "Giữ chặt, đừng mở khăn", hudMode: "bleed", holdTimer: { visible: true, elapsedText: "0:12" } })).prompt.size, "l");
  assert.equal(toPracticeVM(base({ level: 3 })).prompt.size, "l");
  assert.equal(toPracticeVM(base({ prompt: "Đang đo" })).prompt.size, "s");
});
test("L3 preserves paused, lost, and stopped lifecycle states", () => {
  const manualPause = toPracticeVM(base({ level: 3, stateKey: "mat-khung", status: "paused", actions: [
    { id: "resume-manual", label: "Tiếp tục", kind: "primary" },
    { id: "end", label: "Kết thúc", kind: "secondary" },
  ] }));
  assert.equal(manualPause.state, "paused");
  assert.deepEqual(manualPause.actions.map(({ label }) => label), ["Tiếp tục", "Kết thúc"]);
  assert.equal(manualPause.ring, null);
  assert.equal(manualPause.band, null);
  assert.notEqual(manualPause.prompt.glyph, "check");
  assert.equal(manualPause.stepLabel, "");
  assert.deepEqual(manualPause.progress, ["todo", "todo", "todo", "todo", "todo"]);

  const lost = toPracticeVM(base({ level: 3, stateKey: "mat-khung", status: "paused", note: SESSION_COPY.outOfFrameNote }));
  assert.equal(lost.state, "lost");
  const stopped = toPracticeVM(base({ level: 3, stateKey: "da-dung", status: "paused", stopped: true,
    actions: [{ id: "resume", label: "Tập tiếp" }, { id: "exit", label: "Thoát" }] }));
  assert.equal(stopped.state, "stopped");
  assert.equal(stopped.stepLabel, "");
  assert.equal(stopped.ring, null);
  assert.equal(stopped.band, null);
});
