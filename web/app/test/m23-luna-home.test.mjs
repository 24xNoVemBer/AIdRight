import test from "node:test";
import assert from "node:assert/strict";
import { installDomShim } from "./dom-shim.js";
import { createInitialState } from "../js/core/store.js";
import homeScreen, { deriveHomeViewModel } from "../js/screens/goi1/home.js";

function seedProgress({ cprDone = false, bleedDone = false, activeVariant = "nguoi-lon", activeModule = "none" } = {}) {
  const state = createInitialState();
  state.profile.onboarded = true;
  state.progress.cpr.activeVariant = activeVariant;
  if (cprDone) {
    state.progress.cpr.variants[activeVariant].levels = Object.fromEntries([1, 2, 3].map((level) => [level, { pct: 100, state: "done", bestScore: null, skills: {} }]));
  } else if (activeModule === "cpr") {
    state.progress.cpr.variants[activeVariant].levels[1] = { pct: 100, state: "done", bestScore: null, skills: {} };
    state.progress.cpr.variants[activeVariant].levels[2] = { pct: 35, state: "current", bestScore: null, skills: {} };
  }
  if (bleedDone) {
    state.progress["cam-mau"].variants["mac-dinh"].levels = Object.fromEntries([1, 2, 3].map((level) => [level, { pct: 100, state: "done", bestScore: null, skills: {} }]));
  } else if (activeModule === "cam-mau") {
    state.progress["cam-mau"].variants["mac-dinh"].levels[2] = { pct: 45, state: "current", bestScore: null, skills: {} };
  }
  return state;
}

function renderHome(state) {
  const doc = installDomShim();
  const targets = [];
  const root = homeScreen.render({ store: { getState: () => state }, go: (...args) => targets.push(args) });
  root.querySelector(".ready-panel button").click();
  return { vm: deriveHomeViewModel(state), target: targets[0] };
}

test("H01 new learner CTA starts CPR level 1", () => {
  const { vm, target } = renderHome(seedProgress());
  assert.equal(vm.hero.title, "CPR · Cấp 1");
  assert.deepEqual(target, ["b1-dao-cu", { module: "cpr", cap: 1 }]);
});

test("H02 resumes the active module, variant, and level", () => {
  const { vm, target } = renderHome(seedProgress({ activeVariant: "tre-em", activeModule: "cpr" }));
  assert.equal(vm.hero.title, "CPR · Cấp 2");
  assert.deepEqual(target, ["b1-dao-cu", { module: "cpr", variant: "tre-em", cap: 2 }]);
});

test("H03 points to bleeding after CPR is complete", () => {
  const { vm, target } = renderHome(seedProgress({ cprDone: true }));
  assert.equal(vm.hero.title, "Cầm máu · Cấp 1");
  assert.deepEqual(target, ["b1-dao-cu", { module: "cam-mau", cap: 1 }]);
});

test("H04 offers practice or progress when both modules are complete and keeps eligibility", () => {
  const state = seedProgress({ cprDone: true, bleedDone: true });
  const { vm, target } = renderHome(state);
  assert.equal(vm.modules.every((module) => module.state === "done"), true);
  assert.equal(vm.hero.type, "continue");
  assert.deepEqual(target, ["b1-dao-cu", { module: "cpr", variant: "nguoi-lon", cap: 3 }]);
});
