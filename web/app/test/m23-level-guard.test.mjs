import test from "node:test";
import assert from "node:assert/strict";
import { installDomShim } from "./dom-shim.js";
import { createRouter } from "../js/core/router.js";
import { createStore } from "../js/core/store.js";
import { createStorage } from "../js/core/storage.js";

const ROUTES = ["b1-dao-cu", "b2-dat-may", "b3-xoay-ngang", "b4-can-chinh", "b5-muc-tieu", "b6-cpr", "b6-cam-mau"];

// Màn giả: chỉ kiểm tra router, không mở camera hay chạy phiên.
async function setup(t, search = "") {
  const doc = installDomShim();
  const root = doc.createElement("div");
  const store = createStore({ storage: createStorage({ indexedDB: null, localStorage: null }) });
  await store.init();
  const rendered = [];
  const win = { location: { search, hash: "" } };
  const router = createRouter({
    root, store, doc, win,
    moduleLoader: async () => ({ render: ({ id }) => { rendered.push(id); return doc.createElement("section"); } }),
  });
  t.after(() => router.stop());
  return { router, store, rendered, win };
}

const moduleOf = (id) => (id === "b6-cam-mau" ? "cam-mau" : "cpr");

for (const cap of [2, 3]) {
  test(`locked cap=${cap} deep links redirect to the module screen`, async (t) => {
    const { router, rendered, win } = await setup(t);
    for (const id of ROUTES) {
      const module = moduleOf(id);
      const variant = module === "cpr" ? "nguoi-lon" : "mac-dinh";
      const info = await router.renderHash(`#/${id}?module=${module}&variant=${variant}&cap=${cap}&scenario=${variant}`);
      assert.equal(info.id, "a1-module", id);
      assert.equal(router.getCurrentHash(), `#/a1-module?module=${module}&variant=${variant}`);
      assert.equal(win.location.hash, router.getCurrentHash());
    }
    assert.deepEqual([...new Set(rendered)], ["a1-module"]);
  });
}

test("level alias, unknown level, and missing module/variant cannot bypass the lock", async (t) => {
  const { router, store } = await setup(t);
  for (const hash of ["#/b6-cpr?module=cpr&level=3", "#/b6-cpr?cap=9", "#/b6-cam-mau?cap=3"]) {
    assert.equal((await router.renderHash(hash)).id, "a1-module", hash);
  }
  // Biến thể lấy từ sessionConfig như B6, không phải biến thể đã mở khoá khác.
  await store.addSessionResult({ module: "cpr", variant: "duoi-nuoc", level: 2, outcome: "pass" });
  store.setRuntime("sessionConfig", { module: "cpr", variant: "tre-em", level: 3 });
  assert.equal((await router.renderHash("#/b6-cpr?cap=3")).id, "a1-module");
});

test("unlocked deep links pass through with all params intact, per variant", async (t) => {
  const { router, store } = await setup(t);
  for (const [module, variant] of [["cpr", "nguoi-lon"], ["cam-mau", "mac-dinh"]]) {
    await store.addSessionResult({ module, variant, level: 2, outcome: "pass" });
  }
  for (const cap of [2, 3]) {
    for (const id of ROUTES) {
      const module = moduleOf(id);
      const variant = module === "cpr" ? "nguoi-lon" : "mac-dinh";
      const hash = `#/${id}?module=${module}&variant=${variant}&cap=${cap}&skill=dat-tay&scenario=${variant}`;
      assert.equal((await router.renderHash(hash)).id, id);
      assert.equal(router.getCurrentHash(), hash);
    }
  }
  assert.equal((await router.renderHash("#/b1-dao-cu?module=cpr&variant=tre-em&cap=3")).id, "a1-module");
});

test("cap=1, links without a level, and the fixture preview are never blocked", async (t) => {
  const { router } = await setup(t);
  for (const id of ROUTES) {
    assert.equal((await router.renderHash(`#/${id}?module=${moduleOf(id)}&cap=1`)).id, id);
    assert.equal((await router.renderHash(`#/${id}?state=x`)).id, id);
  }
  const preview = await setup(t, "?preview=fixtures");
  assert.equal((await preview.router.renderHash("#/b6-cpr?cap=3")).id, "b6-cpr");
});
