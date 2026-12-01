import test from "node:test";
import assert from "node:assert/strict";
import { installDomShim } from "./dom-shim.js";
import { createRouter } from "../js/core/router.js";
import { createStorage } from "../js/core/storage.js";
import { createStore } from "../js/core/store.js";

function localStorageFixture() {
  const values = new Map();
  return {
    get length() { return values.size; },
    key(index) { return [...values.keys()][index] ?? null; },
    getItem(key) { return values.get(key) ?? null; },
    setItem(key, value) { values.set(key, value); },
    removeItem(key) { values.delete(key); },
  };
}

function indexedDBFixture() {
  const values = new Map();
  function request(result) {
    const req = { result };
    queueMicrotask(() => req.onsuccess());
    return req;
  }
  const objectStore = {
    get(key) { return request(values.get(key)); },
    put(value, key) { values.set(key, value); return request(key); },
    delete(key) { values.delete(key); return request(undefined); },
    clear() { values.clear(); return request(undefined); },
  };
  return { open: () => request({ transaction: () => ({ objectStore: () => objectStore }) }) };
}

for (const backend of ["localStorage", "indexedDB"]) {
  test(`A3.2 deletes personal results and preserves station data across reload via ${backend}`, async (t) => {
    const options = {
      indexedDB: backend === "indexedDB" ? indexedDBFixture() : null,
      localStorage: backend === "localStorage" ? localStorageFixture() : null,
    };
    const storage = createStorage(options);
    const store = createStore({ storage });
    const holdId = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
    const receiptId = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
    const fingerprint = "a".repeat(64);
    const hold = { id: holdId, fingerprint, decision: "accept", envelopeDigest: fingerprint };
    const fixtureKeys = {
      station_pending_queue_v1: [{ result: { id: holdId } }, { result: { id: receiptId } }],
      "station_pending_queue_v1:reviews_v1": [
        hold,
        {
          ...hold,
          id: receiptId,
          receipt: {
            result_id: receiptId, fingerprint, status: "accepted_late",
            verification: "teacher_attested", reviewed_at: "2026-11-30T12:00:00.000Z",
          },
        },
      ],
      fixture_consent_v1: { status: "withheld" },
      fixture_research_v1: { enabled: false },
    };
    for (const [key, value] of Object.entries(fixtureKeys)) {
      assert.equal(await storage.set(key, value), true);
    }
    await store.addSessionResult({ id: "personal-fixture", outcome: "pass" });
    const beforeReload = createStore({ storage: createStorage(options) });
    await beforeReload.init();
    assert.deepEqual(beforeReload.getResults().map(({ id }) => id), ["personal-fixture"]);

    const doc = installDomShim();
    const root = doc.createElement("div");
    const router = createRouter({ root, store, doc, win: { location: { search: "", hash: "" } } });
    t.after(() => router.stop());
    await router.go("a3-2-quyen-rieng-tu");
    root.querySelectorAll("button").find((b) => b.getAttribute("aria-haspopup") === "dialog").click();
    const dialog = root.querySelector("dialog");
    assert.equal(dialog.open, true);
    dialog.querySelectorAll("button").find((b) => b.textContent.trim() === "Xoá").click();
    await new Promise((resolve) => setTimeout(resolve, 0));
    assert.equal(store.getResults().length, 0);
    assert.equal(root.querySelector('[data-cleared="true"]').hidden, false);

    const reloadedStorage = createStorage(options);
    const reloadedStore = createStore({ storage: reloadedStorage });
    await reloadedStore.init();
    assert.equal(reloadedStore.getResults().length, 0);
    for (const [key, value] of Object.entries(fixtureKeys)) {
      assert.deepEqual(await storage.get(key), value, key);
      assert.deepEqual(await reloadedStorage.get(key), value, key);
    }
  });
}
