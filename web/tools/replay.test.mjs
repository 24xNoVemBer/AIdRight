import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { replay, summarize } from "./replay.mjs";

const { clips } = JSON.parse(readFileSync(new URL("../vision/test/fixtures.json", import.meta.url)));
test("Giữ nguyên mọi cửa sổ và tách nhịp thiếu khỏi số 0", () => {
  const rows = replay(clips);
  assert.deepEqual(rows.map(r => r.clip), clips.map(c => c.clip));
  const short = rows.find(r => r.clip === "04.mp4");
  assert.equal(short.bpm, null);
  assert.equal(short.abs_error, null);
  assert.equal(short.first_signal_s, null);
  assert.equal(summarize([short]).mae, null);
  const closeUp = rows.find(r => r.clip === "06.mp4");
  assert.ok(closeUp.first_signal_s > 0);
  assert.equal(closeUp.bpm, null, "Không lấy BPM lưu từ lần cập nhật trước khi active=false");
  assert.equal(closeUp.abs_error, null);
});
test("Sai số đúng 5 vẫn tính đạt, không chia MAE cho số mẫu thiếu", () => {
  assert.deepEqual(summarize([null, 5, 7].map(abs_error => ({ abs_error }))),
    { total: 3, measured: 2, within5: 1, mae: 6 });
});
test("Chỉ cho phép hai cửa sổ so sánh, không đổi mặc định của MVP", () => {
  assert.throws(() => replay(clips, 0), RangeError);
  const [short] = replay(clips.slice(0, 1), 6);
  assert.ok(short.first_signal_s >= 4 && short.bpm > 0);
  assert.deepEqual(replay(clips.slice(0, 1)), replay(clips.slice(0, 1), 8));
});
test("Mô tả PWA phân biệt camera CPR với cảm ứng cầm máu", () => {
  const read = path => readFileSync(new URL(path, import.meta.url), "utf8");
  const description = JSON.parse(read("../app/manifest.webmanifest")).description;
  assert.match(description, /CPR.*camera.*cầm máu.*cảm ứng/i);
  assert.ok(read("../app/index.html").includes(`name="description" content="${description}"`));
});

test("Bảng CSV công bố trùng với kết quả chạy lại CLI cho cả hai cửa sổ", () => {
  const runner = fileURLToPath(new URL("./replay.mjs", import.meta.url));
  for (const window of [8, 6]) {
    const result = spawnSync(process.execPath, [runner, "--window", String(window)], {
      encoding: "utf8", timeout: 30000,
    });
    assert.ifError(result.error);
    assert.equal(result.status, 0, result.stderr);
    const expected = readFileSync(new URL(`../../docs/validation/replay-${window}s.csv`, import.meta.url), "utf8");
    const normalize = value => value.replace(/\r\n/g, "\n").trimEnd();
    assert.equal(normalize(result.stdout), normalize(expected), `Cửa sổ ${window}s`);
  }
});
