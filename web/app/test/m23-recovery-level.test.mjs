import test from "node:test";
import assert from "node:assert/strict";
import { createRouter } from "../js/core/router.js";
import { createStorage } from "../js/core/storage.js";
import { createStore } from "../js/core/store.js";
import { installDomShim } from "./dom-shim.js";

function setup(t) {
  const doc = installDomShim();
  const root = doc.createElement("div");
  const win = { location: { search: "", hash: "" } };
  const store = createStore({ storage: createStorage({ indexedDB: null, localStorage: null }) });
  const router = createRouter({ root, store, doc, win });
  t.after(() => router.stop());
  store.setActiveVision({
    video: doc.createElement("video"),
    setFrameHandler() {},
    stop() {},
  });
  return { router, root, store, win };
}

test("B6 deep link without a level or runtime config starts at Cấp 1", async (t) => {
  const { router, root } = setup(t);
  await router.go("b6-cpr", { module: "cpr", variant: "nguoi-lon", skill: "ep-dung-nhip" });
  assert.match(root.querySelector(".practice__title").textContent, /Cấp 1/);
  assert.equal(root.querySelector(".practice__streak-ratio")?.textContent, "0/3");
});

test("a missing level uses sessionConfig only after checking the matching variant's unlock", async (t) => {
  const { router, root, store, win } = setup(t);
  store.setRuntime("sessionConfig", { module: "cpr", variant: "tre-em", level: 3 });
  await store.addSessionResult({ module: "cpr", variant: "nguoi-lon", level: 2, outcome: "pass" });
  for (const route of ["b1-dao-cu", "b6-cpr"]) {
    const rendered = await router.go(route);
    assert.equal(rendered.id, "a1-module");
    assert.equal(win.location.hash, "#/a1-module?module=cpr&variant=tre-em");
  }

  await store.addSessionResult({ module: "cpr", variant: "tre-em", level: 2, outcome: "pass" });
  const rendered = await router.go("b6-cpr");
  assert.equal(rendered.id, "b6-cpr");
  assert.match(root.querySelector(".practice__title").textContent, /Cấp 3/);
  assert.equal(win.location.hash, "#/b6-cpr");
});

test("an omitted level and real route never adopt the fake scenario's elevated default", async (t) => {
  const { router, root } = setup(t);
  await router.go("b6-cpr", { fake: "dung-nhip" });
  assert.match(root.querySelector(".practice__title").textContent, /Cấp 1/);
});
