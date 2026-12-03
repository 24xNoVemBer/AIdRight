import test from "node:test";
import assert from "node:assert/strict";
import { installDomShim } from "./dom-shim.js";
import { formatSkillLabel, renderResultNotFound } from "../js/screens/goi5/helpers.js";
import b2 from "../js/screens/goi3/b2-dat-may.js";
import b3 from "../js/screens/goi3/b3-xoay-ngang.js";
import a1 from "../js/screens/goi2/a1-module.js";
import home from "../js/screens/goi1/home.js";
import { createInitialState } from "../js/core/store.js";

test("UI-02L #5 back navigation is outside the result header", () => {
  installDomShim();
  const view = renderResultNotFound({ back() {} });
  const nav = view.querySelector(".goi5-back-nav");
  assert.equal(nav.parentNode.className, "result-scroll");
});

test("UI-02L #6 displays the existing skill fixture label", () => {
  assert.equal(formatSkillLabel("giu-ep-60-giay"), "Giữ ép liên tục 60 giây");
});

test("UI-02L #7 B3 rotate state has a back navigation to B2", () => {
  installDomShim();
  const fallbacks = [];
  const view = b3.render({
    params: { state: "xoay-ngang" },
    go: () => assert.fail("B3 Quay lại must use back()"),
    back: (fallbackId) => fallbacks.push(fallbackId),
  });
  view.querySelector("button").click();
  assert.equal(view.textContent.includes("Quay lại"), true);
  assert.deepEqual(fallbacks, ["b2-dat-may"]);
});

test("UI-02L #9 completed module CTA says Tập lại", () => {
  installDomShim();
  const state = createInitialState();
  const levels = Object.fromEntries([1, 2, 3].map((n) => [String(n), { pct: 100, state: "done", bestScore: null, skills: {} }]));
  state.progress.cpr.variants["duoi-nuoc"].levels = levels;
  const view = a1.render({ params: { module: "cpr", variant: "duoi-nuoc" }, store: { getProgress: (id) => state.progress[id], getResults: () => [] }, go() {} });
  assert.equal(view.querySelector(".goi2-cta-wrap").textContent.includes("Tập lại"), true);
});

test("UI-02L #10 completed home hides continuation meta and progress", () => {
  installDomShim();
  const state = createInitialState();
  for (const [moduleId, variantId] of [["cpr", "nguoi-lon"], ["cam-mau", "mac-dinh"]]) {
    state.progress[moduleId].variants[variantId].levels = Object.fromEntries([1, 2, 3].map((n) => [String(n), { pct: 100, state: "done", bestScore: null, skills: {} }]));
  }
  const view = home.render({ store: { getState: () => state }, go() {} });
  assert.equal(view.querySelector(".ready-panel__meta"), null);
  assert.equal(view.querySelector(".ready-panel .progress-track"), null);
  assert.ok(view.querySelector(".ready-panel button"));
});

test("UI-02L #11 speaker test proceeds after resume stalls for 600ms", async () => {
  installDomShim();
  const previous = globalThis.AudioContext;
  globalThis.AudioContext = class { state = "suspended"; resume() { return new Promise(() => {}); } };
  try {
    const routes = [];
    const view = b2.render({ params: { state: "cpr" }, store: { getSettings: () => ({ voiceVolume: 80, dominantHand: "right" }) }, go: (...args) => routes.push(args) });
    view.querySelectorAll("button").at(-1).click();
    await new Promise((resolve) => setTimeout(resolve, 700));
    assert.equal(routes[0][0], "b3-xoay-ngang");
  } finally {
    if (previous === undefined) delete globalThis.AudioContext;
    else globalThis.AudioContext = previous;
  }
});

test("B2 does not advance after a learner backs out during speaker testing", async (t) => {
  installDomShim();
  t.mock.method(globalThis, "setTimeout", (callback) => setImmediate(callback));
  const previous = globalThis.AudioContext;
  globalThis.AudioContext = class { state = "suspended"; resume() { return new Promise(() => {}); } };
  t.after(() => {
    if (previous === undefined) delete globalThis.AudioContext;
    else globalThis.AudioContext = previous;
  });
  const routes = [];
  const view = b2.render({ params: { module: "cpr" }, go: (id) => routes.push(id) });
  view.querySelectorAll("button").at(-1).click();
  view.querySelector(".goi3-back-btn").click();
  view.destroy?.();
  await new Promise((resolve) => setImmediate(resolve));
  assert.deepEqual(routes, ["b1-dao-cu"]);
});
