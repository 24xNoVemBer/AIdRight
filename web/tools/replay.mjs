// Replay extracted wrist signals only. Never open a video or import the camera stack.
import { readFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";
import { RateMeter } from "../vision/rate.js";

const fixtureURL = new URL("../vision/test/fixtures.json", import.meta.url);

export function replay(clips, windowS = 8) {
  if (![6, 8].includes(windowS)) throw new RangeError("Chọn --window 6 hoặc --window 8");
  return clips.map(({ clip, t, y, t0, t1, manual_bpm, manual_count }) => {
    const meter = new RateMeter({ windowS });
    let first = null;
    for (let i = 0; i < t.length; i++) {
      if (t[i] < t0 || t[i] > t1) continue;
      const state = meter.push(t[i], y[i]);
      if (first === null && state.active && Number.isFinite(state.rate_bpm)) first = t[i] - t0;
    }
    // Match rate.test.mjs. Flush the right edge for the final count only at end of input.
    const state = meter.finish();
    const bpm = state.active && Number.isFinite(state.rate_bpm) ? state.rate_bpm : null;
    return {
      clip, manual_bpm, bpm,
      abs_error: bpm === null ? null : Math.abs(bpm - manual_bpm),
      manual_count, count: state.count, first_signal_s: first,
    };
  });
}

export function summarize(rows) {
  const valid = rows.filter(r => r.abs_error !== null);
  return {
    total: rows.length,
    measured: valid.length,
    within5: valid.filter(r => r.abs_error <= 5).length,
    mae: valid.length ? valid.reduce((sum, r) => sum + r.abs_error, 0) / valid.length : null,
  };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { values } = parseArgs({ options: { window: { type: "string", default: "8" } } });
  const windowS = Number(values.window);
  const rows = replay(JSON.parse(readFileSync(fixtureURL, "utf8")).clips, windowS);
  const summary = summarize(rows);
  const fmt = n => n === null ? "NA" : n.toFixed(2);
  console.log("clip,manual_bpm,bpm,abs_error,manual_count,count,first_signal_s");
  for (const row of rows) {
    console.log([row.clip, row.manual_bpm, fmt(row.bpm), fmt(row.abs_error),
      row.manual_count, row.count, fmt(row.first_signal_s)].join(","));
  }
  console.error(`window=${windowS}s | measured=${summary.measured}/${summary.total} | within5=${summary.within5}/${summary.total} | MAE(measured)=${fmt(summary.mae)} bpm`);
}
