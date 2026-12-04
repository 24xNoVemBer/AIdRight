import test from "node:test";
import assert from "node:assert/strict";
import { installDomShim } from "./dom-shim.js";
import { createRouter } from "../js/core/router.js";
import { createStorage } from "../js/core/storage.js";
import { createStore } from "../js/core/store.js";
import { resolveComparisonText } from "../js/screens/goi5/helpers.js";

async function open(result) {
  const doc = installDomShim();
  const root = doc.createElement("div");
  const store = createStore({ storage: createStorage({ indexedDB: null, localStorage: null }) });
  const router = createRouter({ root, store, doc, win: { location: { search: "", hash: "" } } });
  await store.addSessionResult({ outcome: "fail", timestamp: "2026-11-30T12:00:00Z", durationSec: 8, ...result });
  await router.go("b7-ket-qua", { id: result.id });
  return { root, store, router };
}
const rowText = (root, label) => {
  const row = root.querySelectorAll(".metric-list__row").find((r) => r.textContent.includes(label));
  assert.ok(row, `thiếu dòng ${label}`);
  return row.textContent;
};

test("CPR handsOffCount null: B7 hiện chưa đo, không phải '0 lần'", async () => {
  const { root, store, router } = await open({
    id: "n1", module: "cpr", variant: "nguoi-lon", level: 1,
    metrics: { meanRateBpm: null, inTargetPct: null, longestPauseSec: null, handsOffCount: null },
  });
  assert.equal(store.getResults().find((r) => r.id === "n1").metrics.handsOffCount, null);
  const t = rowText(root, "Tay rời ngực");
  assert.match(t, /chưa đo/);
  assert.doesNotMatch(t, /0 lần/);
  router.stop();
});

test("CPR handsOffCount 0 thật vẫn hiện '0 lần'", async () => {
  const { root, router } = await open({
    id: "z1", module: "cpr", variant: "nguoi-lon", level: 1,
    metrics: { meanRateBpm: 110, inTargetPct: 80, longestPauseSec: 0, handsOffCount: 0 },
  });
  assert.match(rowText(root, "Tay rời ngực"), /0\s*lần/);
  router.stop();
});

test("Cầm máu null hold/lift/off-target: hiện chưa đo; số 0 thật giữ 0", async () => {
  const a = await open({
    id: "b1", module: "cam-mau", variant: "mac-dinh", level: 1,
    metrics: { holdDurationSec: null, liftCount: null, offTargetSec: null, handsOffCount: 0 },
  });
  // Cầm máu đo bằng cảm ứng màn hình (plan mục 8): nhãn Figma "Số lần nhấc tay"; bỏ dòng "Ép lệch chỗ".
  for (const l of ["Thời gian giữ ép", "Số lần nhấc tay"]) {
    const t = rowText(a.root, l);
    assert.match(t, /chưa đo/);
    assert.doesNotMatch(t, /0:08|0 lần|0 giây/);
  }
  a.router.stop();
  const b = await open({
    id: "b2", module: "cam-mau", variant: "mac-dinh", level: 1,
    metrics: { holdDurationSec: 0, liftCount: 0, offTargetSec: 0, handsOffCount: 0 },
  });
  assert.match(rowText(b.root, "Số lần nhấc tay"), /0 lần/);
  assert.match(rowText(b.root, "Thời gian giữ ép"), /0:00/);
  assert.equal(b.root.textContent.includes("Ép lệch chỗ"), false);
  assert.ok(b.root.textContent.includes("Đo bằng cảm ứng màn hình, không dùng camera."));
  b.router.stop();
});

test("So sánh bỏ qua trường thiếu, không coi là 0", async () => {
  const { store, router } = await open({
    id: "p1", module: "cpr", variant: "nguoi-lon", level: 1,
    metrics: { inTargetPct: null, handsOffCount: null },
  });
  await store.addSessionResult({
    id: "p2", module: "cpr", variant: "nguoi-lon", level: 1, outcome: "fail",
    timestamp: "2026-11-30T13:00:00Z", metrics: { inTargetPct: 50 },
  });
  const cur = store.getResults().find((r) => r.id === "p2");
  assert.equal(resolveComparisonText(store, cur), null);
  router.stop();
});
