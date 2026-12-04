import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { installDomShim } from "./dom-shim.js";
import { createRouter } from "../js/core/router.js";
import { createStorage } from "../js/core/storage.js";
import { createStore, createInitialState } from "../js/core/store.js";
import { resolveGoi2StateSnapshot } from "../js/screens/goi2/progress-logic.js";

const APP_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

test("fixture preview links render without changing persisted learner state", async () => {
  const html = fs.readFileSync(path.join(APP_DIR, "dev.html"), "utf8");
  const links = [...html.matchAll(/<a\b[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi)];
  const previewLinks = links.filter(([, href, label]) => href.includes("preview=fixtures") && label.includes("Mẫu"));

  assert.ok(previewLinks.length >= 1, "dev.html cần có danh mục link Mẫu chạy preview fixtures");
  for (const [, href] of previewLinks) {
    assert.match(href, /#\//, `Link thiếu route hash: ${href}`);
  }

  const persisted = createInitialState();
  persisted.profile.onboarded = true;
  persisted.progress.cpr.variants["duoi-nuoc"].levels["1"].pct = 40;
  persisted.progress.cpr.variants["duoi-nuoc"].levels["2"].state = "current";
  persisted.results = [{ id: "existing-result", outcome: "pass", module: "cpr", variant: "duoi-nuoc", level: 1, timestamp: "2026-11-30T12:00:00Z", durationSec: 60, score: null, steps: [], metrics: {}, dangerErrors: [], timeline: [], fps: {} }];
  const storageKey = "first_aide:app_state_v1";
  const local = new Map([[storageKey, JSON.stringify(persisted)]]);
  let writes = 0;
  const localStorage = {
    getItem(key) { return local.get(key) ?? null; },
    setItem(key, value) { writes += 1; local.set(key, value); },
    removeItem(key) { local.delete(key); },
  };
  const store = createStore({ storage: createStorage({ indexedDB: null, localStorage }) });
  await store.init();
  const stateBefore = store.getState();
  const liveSource = resolveGoi2StateSnapshot("a1-module", { state: "cpr" }, store);
  assert.equal(liveSource.fromFixture, false, "ngoài preview phải tiếp tục dùng tiến độ live");
  assert.deepEqual(liveSource.snapshot, stateBefore);
  const fixtureSource = resolveGoi2StateSnapshot("a1-module", { state: "cpr" }, store, true);
  assert.equal(fixtureSource.fromFixture, true, "preview có state phải ưu tiên fixture");
  assert.notDeepEqual(fixtureSource.snapshot.progress, stateBefore.progress);
  const before = local.get(storageKey);
  const doc = installDomShim();
  const root = doc.createElement("div");
  const router = createRouter({ root, store, doc, win: { location: { search: "?preview=fixtures", hash: "" } } });

  try {
    for (const [, href] of previewLinks) {
      const hash = new URL(href, "http://localhost/web/app/").hash;
      const routeId = hash.slice(2).split(/[?&]/, 1)[0];
      const info = await router.renderHash(hash);
      assert.equal(info?.implemented, true, `Route không render được: ${href}`);
      assert.ok(root.getAttribute("data-route-ready")?.startsWith(`${routeId}:`), `Sai màn đích: ${href}`);
      assert.match(root.textContent, /Mẫu/, `Thiếu nhãn Mẫu: ${href}`);
      const id = new URLSearchParams(hash.split("?")[1] || "").get("id");
      if (routeId === "b7-ket-qua" && id === "missing-preview-result") {
        assert.ok(root.querySelector('[data-state="not-found"]'), "Link không tìm thấy phải mở trạng thái không tìm thấy");
      } else if (routeId === "b7-ket-qua") {
        const result = root.querySelector(`[data-result-id="${id}"]`);
        assert.ok(result, `Sai mẫu kết quả: ${href}`);
        assert.equal(result.getAttribute("data-outcome"), id === "sample-b7-interrupted" ? "interrupted" : id === "sample-b7-cpr-pass" || id === "sample-b7-missing-metrics" ? "pass" : "fail");
        assert.match(root.textContent, /Mẫu/);
      } else if (routeId === "a2-tien-do") {
        const state = new URLSearchParams(hash.split("?")[1] || "").get("state");
        assert.ok(root.querySelector(`[data-state="${state}"]`), `Sai trạng thái lịch sử: ${href}`);
        assert.equal(root.querySelectorAll(".history-row").length > 0, state === "co-lich-su");
      } else if (routeId === "a1-module") {
        const state = new URLSearchParams(hash.split("?")[1] || "").get("state");
        if (state === "cam-mau") {
          assert.ok(root.querySelector('[data-level="2"][data-state="locked"]'));
        } else if (state === "cpr") {
          assert.ok(root.querySelector('[data-level="1"][data-state="done"]'));
          assert.ok(root.querySelector('[data-level="2"][data-state="current"]'));
        } else if (state === "hoan-thanh") {
          assert.ok(root.querySelector('[data-level="2"][data-state="done"]'));
        }
      }
    }
    assert.equal(writes, 0, "preview không được ghi storage tiến độ/kết quả");
    assert.equal(local.get(storageKey), before, "snapshot storage thật phải giữ nguyên");
    assert.deepEqual(store.getState(), stateBefore, "state thật trong store phải giữ nguyên");
  } finally {
    router.stop();
  }
});
