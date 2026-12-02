import test from "node:test";
import assert from "node:assert/strict";
import { createRouter } from "../js/core/router.js";
import { createStorage } from "../js/core/storage.js";
import { createStore } from "../js/core/store.js";
import { installDomShim } from "./dom-shim.js";

const tick = () => new Promise((resolve) => setTimeout(resolve, 0));
const cameraError = (name) => Object.assign(new Error(name), { name });

function setup(t, { getUserMedia, userAgent = "Android" }) {
  const navigatorDescriptor = Object.getOwnPropertyDescriptor(globalThis, "navigator");
  Object.defineProperty(globalThis, "navigator", {
    configurable: true,
    value: { userAgent, mediaDevices: { getUserMedia } },
  });
  const doc = installDomShim();
  const createElement = doc.createElement.bind(doc);
  doc.createElement = (tag) => {
    const node = createElement(tag);
    if (tag === "video") node.play = async () => {};
    return node;
  };
  const root = doc.createElement("div");
  const win = { location: { search: "", hash: "" } };
  const store = createStore({ storage: createStorage({ indexedDB: null, localStorage: null }) });
  const router = createRouter({ root, store, doc, win });
  t.after(() => {
    router.stop();
    if (navigatorDescriptor) Object.defineProperty(globalThis, "navigator", navigatorDescriptor);
    else delete globalThis.navigator;
  });
  return { router, root, store, win };
}

const button = (root, label) => root.querySelectorAll("button").find((node) => node.textContent.trim() === label);

test("C07 at B4 Cầm máu retries camera in place and returns to calibration", async (t) => {
  let attempts = 0;
  let stopped = 0;
  const stream = { getTracks: () => [{ stop() { stopped += 1; } }] };
  const { root, router, store, win } = setup(t, {
    getUserMedia: async () => {
      if (++attempts === 1) throw cameraError("NotReadableError");
      return stream;
    },
  });
  const params = { module: "cam-mau", cap: 1, variant: "mac-dinh" };
  await router.go("a1-module", { state: "cam-mau" });
  await router.go("b4-can-chinh", params);
  await tick();
  const originalHash = win.location.hash;
  assert.match(root.textContent, /Camera chưa khả dụng/);
  assert.equal(store.getProfile().cameraPermission, "prompt");
  assert.equal(root.querySelector(".practice__checklist"), null);

  button(root, "Thử lại").click();
  await tick();
  assert.equal(attempts, 2);
  assert.equal(win.location.hash, originalHash);
  assert.equal(store.getActiveVision().stream, stream);
  assert.ok(root.querySelector(".practice__checklist"));
  assert.ok(root.querySelector(".practice__title")?.textContent.trim());
  assert.equal(root.querySelector(".practice__prompt")?.textContent.trim(), "Đưa khăn vào trong khung");
  assert.equal(root.querySelectorAll(".practice__check").length, 3);
  const rows = root.querySelectorAll('.practice__check button[aria-pressed="false"]');
  assert.equal(rows.length, 3);
  assert.equal(button(root, "Tôi đã làm được"), undefined);
  assert.equal(button(root, "Thử lại"), undefined);
  await router.back();
  assert.match(win.location.hash, /^#\/a1-module\?/);
  assert.equal(stopped, 1);
});

test("C07 at B6 retries in place and sends permission denial to O07", async (t) => {
  let attempts = 0;
  let resolveRetry;
  const { root, router, store, win } = setup(t, {
    userAgent: "iPhone",
    getUserMedia: async () => {
      if (++attempts === 1) throw cameraError("NotReadableError");
      return new Promise((resolve, reject) => {
        resolveRetry = () => reject(cameraError("NotAllowedError"));
      });
    },
  });
  await router.go("b6-cpr", { module: "cpr", cap: 1, variant: "tre-em", prop: "goi" });
  await tick();
  const originalHash = win.location.hash;
  assert.match(root.textContent, /Camera chưa khả dụng/);
  assert.equal(root.querySelector(".practice__pause-btn"), null);
  const retry = button(root, "Thử lại");
  retry.click();
  retry.click();
  assert.equal(attempts, 2);
  assert.equal(win.location.hash, originalHash);
  resolveRetry();
  await tick();
  assert.ok(root.querySelector('[data-camera-state="tu-choi-ios"]'));
  assert.equal(store.getProfile().cameraPermission, "denied");
  assert.deepEqual(store.getResults(), []);
});

test("B4 camera permission denial sends Android to O08", async (t) => {
  const { root, router, store } = setup(t, {
    getUserMedia: async () => { throw cameraError("PermissionDeniedError"); },
  });
  await router.go("b4-can-chinh", { module: "cpr", cap: 1 });
  await tick();
  assert.ok(root.querySelector('[data-camera-state="tu-choi-android"]'));
  assert.equal(store.getProfile().cameraPermission, "denied");
});
