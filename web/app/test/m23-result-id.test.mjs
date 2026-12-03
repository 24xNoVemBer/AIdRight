import test from "node:test";
import assert from "node:assert/strict";
import { installDomShim } from "./dom-shim.js";
import { createRouter } from "../js/core/router.js";
import { createStorage } from "../js/core/storage.js";
import { createStore } from "../js/core/store.js";
import { SAMPLE_RESULT_PASS } from "../js/fixtures/common.js";

async function setup(search = "") {
  const doc = installDomShim();
  const root = doc.createElement("div");
  const store = createStore({ storage: createStorage({ indexedDB: null, localStorage: null }) });
  const router = createRouter({ root, store, doc, win: { location: { search, hash: "" } } });
  for (const [id, timestamp] of [
    ["older", "2026-11-29T12:00:00Z"],
    ["newest", "2026-11-30T12:00:00Z"],
  ]) {
    await store.addSessionResult({ ...SAMPLE_RESULT_PASS, id, timestamp });
  }
  return { root, router };
}

test("B7 summary and detail show R01 for absent, unknown and sample IDs in learner routes", async () => {
  const { root, router } = await setup();
  for (const route of ["b7-tom-tat", "b7-ket-qua"]) {
    for (const params of [{}, { id: "missing" }, { id: "sample-b7-bleed-pass", state: "cam-mau" }]) {
      const info = await router.go(route, params);
      assert.equal(info.implemented, true);
      assert.match(root.textContent, /Không tìm thấy kết quả này/);
      assert.equal(root.querySelector("[data-result-id]"), null);
      assert.equal(root.querySelector('[data-section="metrics"]'), null);
    }
  }
  router.stop();
});

test("A2 learner history ignores the sample state when storage is empty", async () => {
  const doc = installDomShim();
  const root = doc.createElement("div");
  const store = createStore({ storage: createStorage({ indexedDB: null, localStorage: null }) });
  const router = createRouter({ root, store, doc, win: { location: { search: "", hash: "" } } });
  await router.go("a2-tien-do", { state: "co-lich-su" });
  assert.equal(root.querySelectorAll(".history-row").length, 0);
  router.stop();
});

test("History opens the selected older ID even when a newer result exists", async () => {
  const { root, router } = await setup();
  await router.go("a2-tien-do");
  root.querySelector('[data-filter="cpr"]').click();
  const rows = root.querySelectorAll(".history-row");
  assert.equal(rows.length, 2);
  rows[1].click();
  await new Promise((resolve) => setTimeout(resolve, 0));
  assert.equal(router.getCurrentHash(), "#/b7-ket-qua?id=older&from=history&filter=cpr");
  assert.ok(root.querySelector('[data-result-id="older"]'));
  root.querySelector(".goi5-back-btn").click();
  await new Promise((resolve) => setTimeout(resolve, 0));
  assert.equal(router.getCurrentHash(), "#/a2-tien-do?filter=cpr");
  assert.equal(root.querySelector('[data-filter="cpr"]').getAttribute("aria-pressed"), "true");
  router.stop();
});

test("An explicit sample preview labels a fixture result", async () => {
  const { root, router } = await setup("?preview=fixtures");
  await router.go("b7-ket-qua", { id: "sample-b7-bleed-pass" });
  assert.match(root.textContent, /Mẫu/);
  assert.ok(root.querySelector('[data-result-id="sample-b7-bleed-pass"]'));
  router.stop();
});
