// QA-04 P1: with the REAL store (no cameraMediaDevices runtime override),
// tapping "Cho phép" must call navigator.mediaDevices.getUserMedia.
import test from "node:test";
import assert from "node:assert/strict";
import { installDomShim } from "./dom-shim.js";
import { createStore } from "../js/core/store.js";
import { createStorage } from "../js/core/storage.js";
import a0Camera from "../js/screens/goi1/a0c-quyen-camera.js";

test("A0C Cho phép uses navigator.mediaDevices when the real store has no runtime override", async () => {
  const doc = installDomShim();
  const mem = new Map();
  const localStorage = {
    getItem: (k) => (mem.has(k) ? mem.get(k) : null),
    setItem: (k, v) => mem.set(k, String(v)),
    removeItem: (k) => mem.delete(k),
  };
  const store = createStore({ storage: createStorage({ indexedDB: null, localStorage }) });
  await store.init();
  let calls = 0;
  const prevNav = Object.getOwnPropertyDescriptor(globalThis, "navigator");
  Object.defineProperty(globalThis, "navigator", {
    configurable: true,
    value: {
      userAgent: "Mozilla/5.0 (Linux; Android 14)",
      mediaDevices: { async getUserMedia() { calls += 1; return { getTracks: () => [{ stop() {} }] }; } },
    },
  });
  try {
    const nav = [];
    const root = a0Camera.render({ store, params: {}, go: async (...a) => { nav.push(a); } });
    doc.body.replaceChildren(root);
    const allow = root.querySelectorAll("button").find((b) => /Cho phép/.test(b.textContent));
    assert.ok(allow, "Cho phép button exists");
    allow.click();
    await new Promise((r) => setTimeout(r, 10));
    assert.equal(calls, 1, "getUserMedia must be called once");
    assert.notEqual(nav.at(-1)?.[1]?.state, "tu-choi-android");
  } finally {
    if (prevNav) Object.defineProperty(globalThis, "navigator", prevNav);
    else delete globalThis.navigator;
  }
});
