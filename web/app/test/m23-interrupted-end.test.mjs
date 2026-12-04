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

    // Cầm máu không dùng camera (04/12): đồng hồ phiên tập chạy theo setInterval/Date.
    if (module === "cam-mau") t.mock.timers.enable({ apis: ["setInterval", "Date"] });
    await router.go(route, { module, variant, cap: 2 });
    const action = (id) => root.querySelector(`.practice__actions [data-action="${id}"]`);
    if (module === "cam-mau") {
      stepTimers(t, 35000); // 3 bước tự xác nhận × 10 giây rồi giữ ép 5 giây
    } else {
      for (let i = 0; i < 400; i += 1) {
        onFrame({ t: i / 30, person_found: true, signals: { hands_on_chest: true } });
      }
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
      const pause = root.querySelector(".practice__pause-btn");
      assert.ok(pause);
      pause.click();
      const resume = action("resume-manual");
      assert.ok(resume, "C05 must offer resuming the same attempt");
      resume.click();
      assert.equal(store.getResults().length, 1);
    }

    assert.ok(!action("end"));
    root.querySelector(".practice__pause-btn").click();
    const end = action("end");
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

for (const [module, variant] of [
  ["cpr", "nguoi-lon"], ["cpr", "tre-em"], ["cpr", "duoi-nuoc"], ["cam-mau", "mac-dinh"],
]) {
  for (const cap of [1, 2, 3]) {
    test(`C05 is the End entry for ${module}/${variant} level ${cap} without Vision measurements`, async (t) => {
      const doc = installDomShim();
      const root = doc.createElement("div");
      const store = createStore({ storage: createStorage({ indexedDB: null, localStorage: null }) });
      await store.updateSettings({ voiceVolume: 0 });
      const router = createRouter({ root, store, doc, win: { location: { search: "", hash: "" } } });
      t.after(() => router.stop());
      let emitFrame;
      store.setActiveVision({
        video: doc.createElement("video"),
        setFrameHandler(handler) { emitFrame = handler; },
        stop() {},
      });
      for (let level = 1; level < cap; level += 1) {
        await store.setProgress(module, variant, level, { state: "done", pct: 100 });
      }
      const before = store.getProgress(module, variant);
      if (module === "cam-mau") t.mock.timers.enable({ apis: ["setInterval", "Date"] });
      await router.go(module === "cpr" ? "b6-cpr" : "b6-cam-mau", { module, variant, cap });
      const action = (id) => root.querySelector(`[data-action="${id}"]`);

      if (module === "cam-mau") {
        // Cầm máu không dùng camera (04/12): không có nhãn đo, đồng hồ phiên vẫn chạy.
        stepTimers(t, 5000);
        const chip = root.querySelector(".schip__label")?.textContent ?? null;
        assert.ok(chip === null || chip === "Bước chưa chấm", `nhãn trạng thái: ${chip}`);
      }

      assert.deepEqual(store.getResults(), []);
      assert.ok(!action("end"));
      if (module === "cpr") {
        for (let i = 0; i < 180; i += 1) {
          emitFrame({ t: i / 30, person_found: true, signals: { hands_on_chest: true } });
        }
      }
      const elapsed = root.querySelector(".practice__timer")?.textContent;
      const elapsedAria = root.querySelector(".practice__timer")?.getAttribute("aria-label");
      assert.match(elapsed, /0:0[56]/);
      assert.match(elapsedAria, /đã tập/i);
      root.querySelector(".practice__pause-btn").click();
      assert.equal(root.querySelector(".practice").getAttribute("data-state"), "paused");
      assert.equal(root.querySelector(".practice__timer")?.textContent, elapsed);
      assert.equal(root.querySelector(".practice__timer")?.getAttribute("aria-label"), elapsedAria);
      assert.ok(action("resume-manual"));
      action("end").click();
      await new Promise((resolve) => setTimeout(resolve, 0));

      const [result] = store.getResults();
      assert.equal(result.outcome, "interrupted");
      assert.equal(result.level, cap);
      assert.equal(result.variant, variant);
      assert.equal(result.interruptionReason, "Người tập chọn kết thúc");
      assert.equal(result.unlockedLevel, null);
      if (module === "cam-mau") {
        // Không có tự đánh giá và không đo lệch chỗ; thời gian giữ ép do đồng hồ đo (Cấp 3 giữ ngay từ đầu).
        assert.equal(result.metrics.liftCount, null);
        assert.equal(result.metrics.offTargetSec, null);
        assert.equal(result.metrics.holdDurationSec, cap === 3 ? 5 : 0);
      }
      assert.ok(root.querySelector(`[data-result-id="${result.id}"]`));
      assert.equal(new URLSearchParams(router.getCurrentHash().split("?")[1]).get("id"), result.id);
      assert.deepEqual(store.getProgress(module, variant), before);
    });
  }
}

// Đồng hồ giả của Node chỉ dời Date.now tới cuối mỗi lần tick: tick từng 50 ms để mỗi nhịp đồng hồ
// phiên tập (Cầm máu, ~15 nhịp/giây) thấy thời gian trôi đúng.
function stepTimers(t, ms) {
  for (let i = 0; i < ms; i += 50) t.mock.timers.tick(50);
}
