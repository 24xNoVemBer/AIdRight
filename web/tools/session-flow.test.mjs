import { test } from "node:test";
import assert from "node:assert/strict";
import { RateMeter } from "../vision/rate.js";
import { FS } from "../vision/signal.js";
import { createSessionEngine } from "../app/js/session/engine.js";
import { SESSION_COPY } from "../app/js/session/steps.js";

// Exercise the real signal -> session boundary. Only pose coordinates and presence are synthetic.
for (const [bpm, prompt, outcome, pct] of [
  [90, SESSION_COPY.cprSlowPrompt, "fail", 0],
  [110, SESSION_COPY.cprOkPrompt, "pass", 100],
  [130, SESSION_COPY.cprFastPrompt, "fail", 0],
]) {
  test(`Tín hiệu tổng hợp ${bpm} bpm → lời nhắc và kết quả cấp 1`, () => {
    const meter = new RateMeter();
    const engine = createSessionEngine({ module: "cpr", level: 1, skillId: "ep-dung-nhip" });
    const prompts = new Set();
    for (let i = 0; i < 28 * FS; i++) {
      const t = i / FS;
      const y = 0.5 + 0.025 * Math.sin(2 * Math.PI * bpm * t / 60);
      const state = engine.onFrame({
        t, person_found: true, signals: { hands_on_chest: true, doll_lifted: false },
        compression: meter.push(t, y),
      });
      prompts.add(state.speechText);
      if (state.completed) break;
    }
    assert.ok(prompts.has(prompt));
    const result = engine.getResult();
    assert.ok(result, "Phiên phải tự kết thúc, không ép finishNow()");
    assert.equal(result.outcome, outcome);
    assert.ok(Math.abs(result.metrics.meanRateBpm - bpm) <= 1);
    assert.equal(result.metrics.inTargetPct, pct);
    assert.equal(result.metrics.depth, "chưa đo");
  });
}
