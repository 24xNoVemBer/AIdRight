// Phát hiện nhấc búp bê (dollLifted) trên khớp xương trích từ 2 video Han quay 13/11 (xem lift.json).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { armSignal, dollLifted } from "../pose.js";

const fix = JSON.parse(readFileSync(new URL("./lift.json", import.meta.url), "utf8"));

// Chạy lại từng khung như pose.js, trả về các lần doll_lifted chuyển từ false sang true.
function lifts(rows) {
  const arm = { axis: 0, dirs: [], hist: [], offSince: null, liftSince: null, hips: [] };
  const out = [];
  let prev = false;
  for (const [t, v] of rows) {
    if (!v) {
      if (arm.liftSince != null && t - arm.liftSince < 0.4) arm.liftSince = null; // như toMessage
      continue;
    }
    const lm = [];
    fix.idx.forEach((i, k) => (lm[i] = { x: v[3 * k], y: v[3 * k + 1], visibility: v[3 * k + 2] }));
    armSignal(t, lm, arm, fix.aspect);
    const on = dollLifted(t, lm, arm, fix.aspect) === true;
    if (on && !prev) out.push(+t.toFixed(1));
    prev = on;
  }
  return out;
}

test("nhận đủ 20 lần nhấc gối", () => {
  const got = lifts(fix.nhac);
  assert.equal(got.length, 20, `các lần nhấc: ${got}`);
});

test("không báo nhầm khi chỉnh, dựng, kéo gối hay đưa tay lên mặt", () => {
  assert.deepEqual(lifts(fix.khong), []);
});

test("ép xong ngồi xuống gót giơ hai tay ra nói: không phải nhấc (clip 03)", () => {
  assert.deepEqual(lifts(fix.ngoi), []);
});

test("đứng dậy đi tới điện thoại, giơ tay chạm máy: không phải nhấc", () => {
  assert.deepEqual(lifts(fix.di), []);
});

test("vẫn đúng khi ảnh bị xoay 90° (khóa xoay, cầm máy ngang)", () => {
  // Xoay ảnh 90° theo chiều kim đồng hồ: (x, y) → (1 − y, x), khung dọc nên aspect đảo ngược.
  const rot = (rows) =>
    rows.map(([t, v]) => [t, v && v.map((a, j) => (j % 3 === 0 ? 1 - v[j + 1] : j % 3 === 1 ? v[j - 1] : a))]);
  const a = fix.aspect;
  fix.aspect = 1 / a;
  try {
    // Chuyển trục chuẩn hóa: x mới theo chiều rộng khung dọc (= chiều cao cũ), y theo chiều cao mới.
    assert.equal(lifts(rot(fix.nhac)).length, 20);
    assert.deepEqual(lifts(rot(fix.khong)), []);
  } finally {
    fix.aspect = a;
  }
});
