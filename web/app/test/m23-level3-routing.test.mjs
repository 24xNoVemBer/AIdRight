import test from "node:test";
import assert from "node:assert/strict";
import { installDomShim } from "./dom-shim.js";
import { createRouter } from "../js/core/router.js";
import { createStore } from "../js/core/store.js";
import { createStorage } from "../js/core/storage.js";

function setup(t) {
  const doc = installDomShim();
  const root = doc.createElement("div");
  const store = createStore({ storage: createStorage({ indexedDB: null, localStorage: null }) });
  const router = createRouter({ root, store, doc, win: { location: { search: "", hash: "" } } });
  t.after(() => router.stop());
  return { router, root, store };
}

function start(root) {
  root.querySelectorAll("button")
    .find((button) => button.textContent.trim() === "Bắt đầu tình huống").click();
  return new Promise((resolve) => setTimeout(resolve, 0));
}

test("S13 forwards a chosen eligible CPR scenario and preserves setup context", async (t) => {
  const { router, root, store } = setup(t);
  await store.addSessionResult({ module: "cpr", variant: "nguoi-lon", level: 2, outcome: "pass" });
  await router.go("a1-3-cap-3", { module: "cpr", variant: "duoi-nuoc", skillId: "dat-tay" });
  root.querySelector('[data-scenario-id="nguoi-lon"]').click();
  await start(root);
  assert.equal(router.getCurrentHash(),
    "#/b1-dao-cu?module=cpr&cap=3&variant=nguoi-lon&skill=dat-tay&scenario=nguoi-lon");
  assert.deepEqual(store.getRuntime("sessionConfig"), {
    module: "cpr", variant: "nguoi-lon", level: 3, skillId: "dat-tay", scenario: "nguoi-lon",
  });
});

test("S13 blocks a locked selection and draws random scenarios from unlocked variants", async (t) => {
  const { router, root, store } = setup(t);
  await router.go("a1-3-cap-3", { module: "cpr", variant: "tre-em" });
  await start(root);
  assert.match(router.getCurrentHash(), /^#\/a1-3-cap-3/);
  assert.equal(store.getRuntime("sessionConfig", null), null);

  root.querySelector('[data-scenario-id="ngau-nhien"]').click();
  await start(root);
  assert.match(router.getCurrentHash(), /^#\/a1-3-cap-3/);
  assert.equal(store.getRuntime("sessionConfig", null), null);

  await store.addSessionResult({ module: "cpr", variant: "nguoi-lon", level: 2, outcome: "pass" });
  let eligible;
  store.setRuntime("randomScenarioPicker", (variants) => {
    eligible = variants;
    return variants[0];
  });
  await start(root);
  assert.deepEqual(eligible, ["nguoi-lon"]);
  assert.equal(router.getCurrentHash(),
    "#/b1-dao-cu?module=cpr&cap=3&variant=nguoi-lon&scenario=nguoi-lon");
});

test("S13a starts Cầm máu Cấp 3 only after its own variant is unlocked", async (t) => {
  const { router, root, store } = setup(t);
  await router.go("a1-3-cap-3", { module: "cam-mau" });
  await start(root);
  assert.match(router.getCurrentHash(), /^#\/a1-3-cap-3/);
  await store.addSessionResult({ module: "cam-mau", variant: "mac-dinh", level: 2, outcome: "pass" });
  await start(root);
  assert.equal(router.getCurrentHash(),
    "#/b1-dao-cu?module=cam-mau&cap=3&variant=mac-dinh&scenario=mac-dinh");
});
