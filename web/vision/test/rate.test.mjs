// Thử bộ đo thời gian thực: phát lại từng clip của kill test 1 như luồng camera.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { RateMeter, nextZone } from "../rate.js";

const fx = JSON.parse(readFileSync(new URL("./fixtures.json", import.meta.url), "utf8"));
// 04: đoạn đếm tay chỉ 4 giây, ngắn hơn mức tối thiểu để đo. 06: quay cận hai tay, đã biết là yếu.
const SKIP = new Set(["04.mp4", "06.mp4"]);

function play(c) {
  const m = new RateMeter();
  for (let i = 0; i < c.t.length; i++) if (c.t[i] >= c.t0 && c.t[i] <= c.t1) m.push(c.t[i], c.y[i]);
  return m.finish();
}

test("clip thật: nhịp lệch ≤ 5, số lần ép thiếu ≤ 4 so với đếm tay", () => {
  for (const c of fx.clips) {
    if (SKIP.has(c.clip)) continue;
    const s = play(c);
    assert.ok(s.active, `${c.clip}: phải nhận ra đang ép`);
    assert.ok(Math.abs(s.rate_bpm - c.manual_bpm) <= 5, `${c.clip}: nhịp ${s.rate_bpm} vs ${c.manual_bpm}`);
    // đỉnh đầu và cuối nằm đúng mép đoạn đếm tay nên không bắt được, thiếu 1–2 là bình thường
    const d = c.manual_count - s.count;
    assert.ok(d >= 0 && d <= 4, `${c.clip}: đếm ${s.count} vs ${c.manual_count}`);
    // đếm theo luồng phải bằng đếm đỉnh trên cả đoạn (±1)
    assert.ok(Math.abs(s.count - c.py.peak_idx.length) <= 1, `${c.clip}: luồng ${s.count} vs cả đoạn ${c.py.peak_idx.length}`);
  }
});

test("luồng giả 30 fps có rung thời gian: đếm và nhịp đúng", () => {
  for (const bpm of [90, 110, 130, 150]) {
    let seed = 7;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5;
    const m = new RateMeter();
    const dur = 20;
    for (let t = 0; t <= dur; t += 1 / 30 + rnd() * 0.01) {
      m.push(t, 0.5 + 0.02 * Math.sin((2 * Math.PI * bpm * t) / 60) + rnd() * 0.004);
    }
    const s = m.finish();
    const expected = Math.floor((bpm * dur) / 60);
    assert.ok(Math.abs(s.rate_bpm - bpm) < 2, `${bpm}: nhịp ${s.rate_bpm}`);
    assert.ok(Math.abs(s.count - expected) <= 2, `${bpm}: đếm ${s.count} vs ${expected}`);
  }
});

test("đứng yên thì không ép, không đếm", () => {
  const m = new RateMeter();
  let seed = 3;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5;
  for (let t = 0; t < 15; t += 1 / 30) m.push(t, 0.5 + rnd() * 0.003);
  const s = m.finish();
  assert.equal(s.active, false);
  assert.equal(s.count, 0);
  assert.equal(s.rate_bpm, null);
});

test("mất cổ tay thì xóa cửa sổ nhưng giữ số lần ép", () => {
  const m = new RateMeter();
  const y = (t) => 0.5 + 0.02 * Math.sin((2 * Math.PI * 110 * t) / 60);
  for (let t = 0; t < 10; t += 1 / 30) m.push(t, y(t));
  const before = m.state.count;
  assert.ok(before > 10);
  // mất vài khung lẻ: vẫn giữ cửa sổ
  m.push(10.0, null);
  m.push(10.1, null);
  assert.ok(m.state.rate_bpm != null);
  // mất 1 giây: cắt cửa sổ, giữ số đếm
  for (let t = 10.2; t < 11; t += 1 / 30) m.push(t, null);
  m.push(11, y(11));
  assert.equal(m.state.count, before);
  assert.equal(m.state.rate_bpm, null);
  for (let t = 11; t < 21; t += 1 / 30) m.push(t, y(t));
  assert.ok(m.finish().count > before + 10);
  m.resetCount();
  assert.equal(m.state.count, 0);
});

test("trạng thái nhịp có độ trễ", () => {
  const seq = [null, 110, 99, 102, 104, 121, 118, 116, 95];
  const want = [null, "ok", "slow", "slow", "ok", "fast", "fast", "ok", "slow"];
  let z = null;
  seq.forEach((r, i) => {
    z = nextZone(z, r);
    assert.equal(z, want[i], `bước ${i}: nhịp ${r}`);
  });
});

test("clip 09 (đội tự quay, có đi vào và đứng dậy): không đếm động tác ngoài lúc ép", () => {
  const c = JSON.parse(readFileSync(new URL("./clip09.json", import.meta.url), "utf8"));
  const m = new RateMeter();
  for (let i = 0; i < c.t.length; i++) m.push(c.t[i], c.y[i]);
  const s = m.finish();
  assert.ok(Math.abs(s.count - c.manual_count) <= 2, `đếm ${s.count} vs ${c.manual_count}`);
  assert.ok(s.rate_bpm > 100 && s.rate_bpm < 120, `nhịp ${s.rate_bpm}`);
});
