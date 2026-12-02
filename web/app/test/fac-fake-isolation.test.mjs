import test from "node:test";
import assert from "node:assert/strict";
import { installDomShim } from "./dom-shim.js";
import { createRouter } from "../js/core/router.js";
import { createStorage } from "../js/core/storage.js";
import { createStore } from "../js/core/store.js";

async function setup(t, search = "") {
  const doc = installDomShim();
  const root = doc.createElement("div");
  const local = new Map([["station_pending_queue_v1", "[]"]]);
  const store = createStore({ storage: createStorage({
    indexedDB: null,
    localStorage: {
      getItem: (key) => local.get(key) ?? null,
      setItem: (key, value) => local.set(key, value),
    },
  }) });
  await store.updateProfile({ onboarded: true });
  await store.updateSettings({ voiceVolume: 0, metronomeEnabled: false });
  await store.addSessionResult({ id: "real-attempt", module: "cpr", variant: "duoi-nuoc", level: 1, outcome: "fail" });
  await store.setProgress("cpr", "duoi-nuoc", 1, { state: "done", pct: 100 });
  const win = { location: { search, hash: "" } };
  const router = createRouter({ root, store, doc, win });
  t.after(() => router.stop());
  return { router, root, store, local, win, doc };
}

for (const [outcome, scenario, cap, search] of [
  ["pass", "dung-nhip", 2, ""],
  ["pass", "dung-nhip", 1, ""],
  ["fail", "cham", 1, "?fake=cham"],
  ["interrupted", "gian-doan", 1, "?preview=fixtures"],
]) {
  test(`dynamic fake ${outcome} L${cap} isolates persisted data and opens its own result ID`, async (t) => {
    const { router, root, store, local, win } = await setup(t, search);
    const before = store.getState();
    const storedBefore = [...local];
    t.mock.timers.enable({ apis: ["setInterval"] });
    await router.go("b6-cpr", {
      module: "cpr", variant: "duoi-nuoc", cap, skill: "ep-dung-nhip", fake: scenario, speed: 12,
    });
    if (outcome === "interrupted") {
      root.querySelector(".practice__pause-btn").click();
      root.querySelector('[data-action="end"]').click();
    } else {
      t.mock.timers.tick(30_000);
    }
    await new Promise((resolve) => setImmediate(resolve));

    const { pathname, searchParams } = new URL(router.getCurrentHash().slice(1), "http://localhost");
    assert.equal(pathname, outcome === "interrupted" ? "/b7-ket-qua" : "/b7-tom-tat");
    const id = searchParams.get("id");
    assert.ok(id && id !== "real-attempt");
    assert.ok(root.querySelector(`[data-result-id="${id}"]`));
    const realAfterResult = store.getResults().map((r) => r.id);
    assert.deepEqual(realAfterResult, ["real-attempt"]);
    assert.match(root.textContent, /Mẫu/);
    await router.go("b7-ket-qua", { id });
    assert.equal(root.querySelector(`[data-result-id="${id}"]`)?.getAttribute("data-outcome"), outcome);
    assert.match(root.textContent, /Mẫu/);

    win.location.search = "";
    await router.go("a2-tien-do");
    assert.equal(root.querySelectorAll(".history-row").length, 1);
    assert.deepEqual(store.getState(), before);
    assert.deepEqual([...local], storedBefore);
  });
}

test("normal B6 still saves the exact result and updates the learner's streak", async (t) => {
  const { router, root, store, local, doc } = await setup(t);
  let emitFrame;
  store.setActiveVision({
    video: doc.createElement("video"),
    setFrameHandler(handler) { emitFrame = handler; },
    stop() {},
  });
  await router.go("b6-cpr", { module: "cpr", variant: "nguoi-lon", cap: 1, skill: "dat-tay" });
  for (let i = 0; i <= 310; i += 1) {
    emitFrame({ t: i / 30, person_found: true, signals: { hands_on_chest: true } });
  }
  await new Promise((resolve) => setImmediate(resolve));

  const result = store.getLatestResult();
  assert.equal(result.outcome, "pass");
  assert.equal(result.metrics.meanRateBpm, null);
  assert.equal(store.getProgress("cpr", "nguoi-lon", 1).skills["dat-tay"].streak, 1);
  assert.deepEqual(JSON.parse(local.get("first_aide:app_state_v1")), store.getState());
  assert.ok(root.querySelector(`[data-result-id="${result.id}"]`));
  assert.doesNotMatch(root.textContent, /Mẫu/);
});

test("sample deep links use the current learner's level gates even on a preview page", async (t) => {
  const { router, store, win } = await setup(t, "?preview=fixtures");
  const params = { module: "cpr", variant: "tre-em", cap: 2, fake: "dung-nhip" };
  assert.equal((await router.go("b6-cpr", params)).id, "a1-module");

  win.location.search = "";
  await router.go("home");
  await store.setProgress("cpr", "tre-em", 1, { state: "done", pct: 100 });
  win.location.search = "?preview=fixtures";
  assert.equal((await router.go("b6-cpr", params)).id, "b6-cpr");
});

test("dynamic sample URLs cannot open Station sync screens", async (t) => {
  const { router, local } = await setup(t, "?fake=dung-nhip");
  const before = [...local];
  assert.equal((await router.go("c4-luot-tap")).id, "home");
  assert.deepEqual([...local], before);
});
