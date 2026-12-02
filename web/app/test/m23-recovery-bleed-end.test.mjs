import test from "node:test";
import assert from "node:assert/strict";
import { createRouter } from "../js/core/router.js";
import { createStorage } from "../js/core/storage.js";
import { createStore } from "../js/core/store.js";
import { installDomShim } from "./dom-shim.js";

for (const pauseBeforeEnd of [false, true]) {
  test(`Cầm máu End ${pauseBeforeEnd ? "from C05" : "during hold"} saves the measured interrupted attempt`, async (t) => {
    const doc = installDomShim();
    const root = doc.createElement("div");
    const win = { location: { search: "", hash: "" } };
    const storage = createStorage({ indexedDB: null, localStorage: null });
    const store = createStore({ storage });
    const router = createRouter({ root, store, doc, win });
    t.after(() => router.stop());

    let emitFrame;
    store.setActiveVision({
      video: doc.createElement("video"),
      setFrameHandler(handler) { emitFrame = handler; },
      stop() {},
    });

    const module = "cam-mau";
    const variant = "mac-dinh";
    await store.setProgress(module, variant, 1, { state: "done", pct: 100 });
    const before = [1, 2, 3].map((level) => store.getProgress(module, variant, level));
    assert.equal(before[2].state, "locked");
    await router.go("b6-cam-mau", { module, variant, cap: 2 });

    const frame = (index) => emitFrame({
      t: index / 30,
      person_found: true,
      signals: { hands_on_chest: true, hand_lifted: false },
    });
    for (let index = 0; index < 400; index += 1) {
      frame(index);
    }
    assert.ok(root.querySelector('.practice[data-state="hold"]'));
    if (pauseBeforeEnd) {
      root.querySelector(".practice__pause-btn").click();
      assert.ok(root.querySelector('.practice[data-state="paused"]'));
      for (let index = 400; index < 550; index += 1) {
        frame(index);
      }
    }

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
}
