import test from "node:test";
import assert from "node:assert/strict";
import { installDomShim } from "./dom-shim.js";
import { createRouter } from "../js/core/router.js";
import { createStorage } from "../js/core/storage.js";
import { createStore } from "../js/core/store.js";
import { SAMPLE_RESULT_PASS } from "../js/fixtures/common.js";

test("A2 history has CPR empty CTA, day groups, module filter, interrupted label and preserves filter on Back", async () => {
  const doc = installDomShim();
  const root = doc.createElement("div");
  const store = createStore({ storage: createStorage({ indexedDB: null, localStorage: null }) });
  const router = createRouter({ root, store, doc, win: { location: { search: "", hash: "" } } });

  await router.go("a2-tien-do");
  root.querySelector(".goi5-empty-box button").click();
  await new Promise((resolve) => setTimeout(resolve, 0));
  assert.equal(router.getCurrentHash(), "#/a1-module?state=cpr&module=cpr");

  await store.addSessionResult({ ...SAMPLE_RESULT_PASS, id: "history-one", timestamp: "2026-11-29T10:00:00Z" });
  await store.addSessionResult({ ...SAMPLE_RESULT_PASS, id: "history-two", module: "cam-mau", outcome: "interrupted", timestamp: "2026-11-30T10:00:00Z" });
  await router.go("a2-tien-do");
  assert.equal(root.querySelectorAll(".goi5-date-group").length, 2);
  assert.match(root.textContent, /Gián đoạn/);

  root.querySelector('[data-filter="cam-mau"]').click();
  root.querySelector(".history-row").click();
  await new Promise((resolve) => setTimeout(resolve, 0));
  await router.back();
  assert.equal(root.querySelector('[data-filter="cam-mau"]').getAttribute("aria-pressed"), "true");
  assert.equal(root.querySelectorAll(".history-row").length, 1);
  router.stop();
});
