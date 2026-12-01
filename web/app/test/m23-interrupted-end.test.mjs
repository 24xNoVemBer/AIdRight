import test from "node:test";
import assert from "node:assert/strict";
import { installDomShim } from "./dom-shim.js";
import { createRouter } from "../js/core/router.js";
import { createStore } from "../js/core/store.js";
import { createStorage } from "../js/core/storage.js";
import { resolveComparisonText } from "../js/screens/goi5/helpers.js";

for (const module of ["cpr", "cam-mau"]) {
  test(`B6 ${module} End saves a measured interrupted attempt and opens that record`, async (t) => {
    const doc = installDomShim();
    const root = doc.createElement("div");
    const store = createStore({ storage: createStorage({ indexedDB: null, localStorage: null }) });
    const router = createRouter({ root, store, doc, win: { location: { search: "", hash: "" } } });
    t.after(() => router.stop());
    let onFrame;
    store.setActiveVision({
      video: doc.createElement("video"),
      setFrameHandler(handler) { onFrame = handler; },
      stop() {},
    });

    const variant = module === "cpr" ? "nguoi-lon" : "mac-dinh";
    const route = module === "cpr" ? "b6-cpr" : "b6-cam-mau";
    const savedOlder = await store.addSessionResult({ id: "older", module, variant, level: 2, outcome: "fail" });
    await store.setProgress(module, variant, 1, { state: "done", pct: 100 }); // seed: đạt Cấp 1 -> mở Cấp 2
    const progressBefore = store.getProgress(module, variant, 2);
    assert.equal(store.getProgress(module, variant, 3).state, "locked");

    await router.go(route, { module, variant, cap: 2 });
    const button = (label) => root.querySelectorAll("button").find((node) => node.textContent.trim() === label);
    for (let i = 0; i < 400; i += 1) {
      onFrame({
        t: i / 30,
        person_found: true,
        signals: { hands_on_chest: true, hand_lifted: false },
      });
    }
    if (module === "cpr") {
      for (let i = 400; i < 1250; i += 1) {
        onFrame({
          t: i / 30,
          person_found: true,
          signals: { hands_on_chest: true },
          compression: { active: true, rate_bpm: 110, count: 5, zone: "ok" },
        });
      }
      const pause = root.querySelector(".session-pause-btn");
      assert.ok(pause);
      pause.click();
      const resume = button("Tiếp tục");
      assert.ok(resume, "C05 must offer resuming the same attempt");
      resume.click();
      assert.equal(store.getResults().length, 1);
      root.querySelector(".session-pause-btn").click();
    }

    const end = button("Kết thúc");
    assert.ok(end, "The live End action must be available");
    end.click();
    await new Promise((resolve) => setTimeout(resolve, 0));

    const result = store.getLatestResult();
    assert.equal(result.outcome, "interrupted");
    assert.match(result.interruptionReason, /chọn kết thúc/i);
    assert.equal(result.score, null);
    assert.equal(result.unlockedLevel, null);
    assert.equal(result.timeline.at(-1).label, "Gián đoạn");
    if (module === "cpr") {
      assert.equal(result.metrics.meanRateBpm, 110);
    } else {
      assert.ok(result.metrics.holdDurationSec > 0);
    }
    assert.ok(root.querySelector(`[data-result-id="${result.id}"]`));
    assert.deepEqual(store.getProgress(module, variant, 2), progressBefore);
    assert.equal(store.getProgress(module, variant, 3).state, "locked");
    assert.deepEqual(store.getResults({ includeInterrupted: false }), [savedOlder]);
    assert.equal(resolveComparisonText(store, result), null);
  });
}
