// So khớp signal.js với bản Python (kill_test_1/cpr_rate.py) trên 8 clip của kill test 1.
// Chạy: node --test web/vision/test/
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { bandpass, ratePeaks, rateFft, FS } from "../signal.js";

const fx = JSON.parse(readFileSync(new URL("./fixtures.json", import.meta.url), "utf8"));
const windowOf = (c) => c.y.filter((_, i) => c.t[i] >= c.t0 && c.t[i] <= c.t1);

test("tín hiệu sau lọc khớp scipy sosfiltfilt", () => {
  for (const c of fx.clips) {
    const yb = bandpass(windowOf(c));
    const ref = c.py.bandpassed;
    assert.equal(yb.length, ref.length, c.clip);
    const scale = Math.max(...ref.map(Math.abs));
    const maxErr = Math.max(...yb.map((v, i) => Math.abs(v - ref[i])));
    // dữ liệu mẫu làm tròn y tới 6 chữ số nên chỉ so tới ~0,1% biên độ
    assert.ok(maxErr / scale < 1e-3, `${c.clip}: lệch ${maxErr}`);
  }
});

test("đỉnh và nhịp khớp Python", () => {
  for (const c of fx.clips) {
    const yb = bandpass(windowOf(c));
    const p = ratePeaks(yb);
    assert.deepEqual(p.peaks, c.py.peak_idx, `${c.clip}: vị trí đỉnh`);
    assert.ok(Math.abs(p.bpm - c.py.peaks) < 0.01, `${c.clip}: đếm đỉnh ${p.bpm} vs ${c.py.peaks}`);
    const f = rateFft(yb);
    assert.ok(Math.abs(f - c.py.fft) < 0.01, `${c.clip}: FFT ${f} vs ${c.py.fft}`);
  }
});

test("tín hiệu giả: sai số < 2 lần/phút", () => {
  for (const bpm of [80, 100, 110, 120, 130, 150]) {
    let seed = 1;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5) * 0.012;
    const x = Array.from({ length: 30 * FS }, (_, i) => {
      const t = i / FS;
      return 0.02 * Math.sin((2 * Math.PI * bpm * t) / 60) + 0.003 * t + rnd();
    });
    const yb = bandpass(x);
    assert.ok(Math.abs(ratePeaks(yb).bpm - bpm) < 2, `đếm đỉnh ${bpm}`);
    assert.ok(Math.abs(rateFft(yb) - bpm) < 2, `FFT ${bpm}`);
  }
});
