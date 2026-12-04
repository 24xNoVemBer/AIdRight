import test from "node:test";
import assert from "node:assert/strict";
import { createRouter } from "../js/core/router.js";
import { createStorage } from "../js/core/storage.js";
import { createStore } from "../js/core/store.js";
import { installDomShim } from "./dom-shim.js";

test("Cầm máu hold only offers End through C05 and saves the measured interrupted attempt", async (t) => {
  const doc = installDomShim();
  const root = doc.createElement("div");
  const win = { location: { search: "", hash: "" } };
  const storage = createStorage({ indexedDB: null, localStorage: null });
  const store = createStore({ storage });
  const router = createRouter({ root, store, doc, win });
  t.after(() => router.stop());

  // Cầm máu không dùng camera (04/12): đồng hồ phiên tập chạy theo setInterval/Date.
  t.mock.timers.enable({ apis: ["setInterval", "Date"] });

  const module = "cam-mau";
  const variant = "mac-dinh";
  await store.setProgress(module, variant, 1, { state: "done", pct: 100 });
  const before = [1, 2, 3].map((level) => store.getProgress(module, variant, level));
  assert.equal(before[2].state, "locked");
  await router.go("b6-cam-mau", { module, variant, cap: 2 });

  stepTimers(t, 33000); // 3 bước tự xác nhận × 10 giây rồi giữ ép 3 giây
  assert.ok(root.querySelector('.practice[data-state="hold"]'));
  assert.ok(!root.querySelector('[data-action="end"]'));
  root.querySelector(".practice__pause-btn").click();
  assert.ok(root.querySelector('.practice[data-state="paused"]'));
  stepTimers(t, 5000); // đang tạm dừng: không cộng vào thời gian giữ ép

  const end = root.querySelector('.practice__actions [data-action="end"]');
  assert.ok(end);
  assert.equal(end.textContent, "Kết thúc");
  end.click();
  await new Promise((resolve) => setTimeout(resolve, 0));

  const saved = store.getLatestResult();
  assert.equal(saved.outcome, "interrupted");
  assert.equal(saved.interruptionReason, "Người tập chọn kết thúc");
  assert.equal(saved.metrics.holdDurationSec, 3);
  assert.equal(saved.score, null);
  assert.equal(saved.unlockedLevel, null);
  assert.ok(root.querySelector(`[data-result-id="${saved.id}"]`));
  assert.match(win.location.hash, /^#\/b7-ket-qua\?/);
  assert.equal(new URLSearchParams(win.location.hash.split("?")[1]).get("id"), saved.id);
  assert.deepEqual([1, 2, 3].map((level) => store.getProgress(module, variant, level)), before);
  assert.deepEqual(store.getResults({ includeInterrupted: false }), []);
});

// Đồng hồ giả của Node chỉ dời Date.now tới cuối mỗi lần tick: tick từng 50 ms để mỗi nhịp đồng hồ
// phiên tập (Cầm máu, ~15 nhịp/giây) thấy thời gian trôi đúng.
function stepTimers(t, ms) {
  for (let i = 0; i < ms; i += 50) t.mock.timers.tick(50);
}
