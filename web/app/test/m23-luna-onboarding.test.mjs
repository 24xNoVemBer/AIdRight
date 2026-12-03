import test from "node:test";
import assert from "node:assert/strict";
import { installDomShim } from "./dom-shim.js";
import a0Chao1 from "../js/screens/goi1/a0-chao-1.js";
import a0Chao2 from "../js/screens/goi1/a0-chao-2.js";
import a0Chao3 from "../js/screens/goi1/a0-chao-3.js";
import a0AnToan from "../js/screens/goi1/a0-an-toan.js";
import a0Camera, { detectCameraDeniedState } from "../js/screens/goi1/a0c-quyen-camera.js";

const caller = { module: "cpr", variant: "tre-em", cap: 2, next: "a1-module" };

function setup() {
  const doc = installDomShim();
  const calls = [];
  const state = { profile: {} };
  const store = {
    getRuntime: (key) => key === "cameraMediaDevices" ? state.mediaDevices : key === "userAgent" ? state.userAgent : undefined,
    getProfile: () => state.profile,
    async updateProfile(patch) { Object.assign(state.profile, patch); },
  };
  const go = async (...args) => { calls.push(args); };
  const click = async (screen, params = {}) => {
    const root = screen.render({ store, go, params });
    doc.body.replaceChildren(root);
    const button = root.querySelectorAll("button");
    return { root, button };
  };
  return { doc, calls, state, store, go, click };
}

function button(root, label) {
  return root.querySelectorAll("button").find((node) => node.textContent.trim() === label);
}

async function tap(node) {
  node.click();
  await new Promise((resolve) => setTimeout(resolve, 5));
}

test("O01 → O02 → O03 → O04 → O06, then camera permission is requested only after tapping Cho phép", async () => {
  const h = setup();
  let mediaCalls = 0;
  h.state.mediaDevices = { async getUserMedia() { mediaCalls++; return { getTracks: () => [{ stop() {} }] }; } };
  await tap(button(a0Chao1.render({ go: h.go }), "Tiếp"));
  assert.deepEqual(h.calls.at(-1), ["a0-chao-2"]);
  await tap(button(a0Chao2.render({ go: h.go }), "Tiếp"));
  assert.deepEqual(h.calls.at(-1), ["a0-chao-3"]);
  await tap(button(a0Chao3.render({ go: h.go }), "Bắt đầu"));
  assert.deepEqual(h.calls.at(-1), ["a0-an-toan"]);
  const safety = a0AnToan.render({ store: h.store, go: h.go, params: caller });
  await tap(button(safety, "Tôi hiểu"));
  assert.deepEqual(h.calls.at(-1), ["a0c-quyen-camera", caller]);
  const camera = a0Camera.render({ store: h.store, go: h.go, params: caller });
  assert.equal(mediaCalls, 0);
  assert.ok(button(camera, "Cho phép camera"));
  await tap(button(camera, "Cho phép camera"));
  assert.equal(mediaCalls, 1);
  assert.deepEqual(h.calls.at(-1), ["a1-module", { module: "cpr", variant: "tre-em", cap: 2 }]);
});

test("skipping camera completes onboarding and returns to next or Home", async () => {
  for (const next of ["a1-module", undefined]) {
    const h = setup();
    const params = { ...caller, next };
    const root = a0Camera.render({ store: h.store, go: h.go, params });
    await tap(button(root, "Để sau"));
    assert.equal(h.state.profile.cameraPermission, "skipped");
    assert.equal(h.state.profile.onboarded, true);
    assert.deepEqual(h.calls.at(-1), [next || "home", { module: "cpr", variant: "tre-em", cap: 2 }]);
  }
});

test("denial routes to the platform guide and keeps caller context for Back and skip", async () => {
  for (const [ua, expected] of [["iPhone", "tu-choi-ios"], ["Android", "tu-choi-android"]]) {
    const h = setup();
    h.state.userAgent = ua;
    h.state.mediaDevices = { async getUserMedia() { throw new Error("denied"); } };
    const prompt = a0Camera.render({ store: h.store, go: h.go, params: caller });
    await tap(button(prompt, "Cho phép camera"));
    assert.deepEqual(h.calls.at(-1), ["a0c-quyen-camera", { state: expected, ...caller }, { replace: true }]);
    assert.equal(detectCameraDeniedState(ua), expected);
    const denied = a0Camera.render({ store: h.store, go: h.go, params: { state: expected, ...caller } });
    await tap(button(denied, "Để sau"));
    assert.deepEqual(h.calls.at(-1), [caller.next, { module: caller.module, variant: caller.variant, cap: caller.cap }]);
  }
});
