import test from "node:test";
import assert from "node:assert/strict";
import { installDomShim } from "./dom-shim.js";
import b4Screen from "../js/screens/goi3/b4-can-chinh.js";

function makeStore() {
  let activeVision = null;
  return {
    getProfile: () => ({ lastProp: { "cam-mau": "khan" } }),
    getSettings: () => ({ voiceVolume: 0 }),
    getActiveVision: () => activeVision,
    setActiveVision: (vision) => { activeVision = vision; },
    clearActiveVision: () => { activeVision = null; },
  };
}

async function renderBleed(t, go = () => {}) {
  const previousDocument = Object.getOwnPropertyDescriptor(globalThis, "document");
  const doc = installDomShim();
  const store = makeStore();
  const screen = await b4Screen.render({ params: { module: "cam-mau", fake: "1" }, store, go, back() {} });
  t.after(() => {
    screen.destroy?.();
    store.getActiveVision()?.close?.();
    store.clearActiveVision();
    if (previousDocument) Object.defineProperty(globalThis, "document", previousDocument);
    else delete globalThis.document;
  });
  await new Promise((resolve) => setTimeout(resolve, 0));
  return { screen, doc, store };
}

test("B4 Cầm máu starts with neutral empty checkboxes, never detection crosses", async (t) => {
  const { screen } = await renderBleed(t);
  const rows = screen.querySelectorAll(".practice__check");
  assert.equal(rows.length, 3);
  assert.ok(rows.every((row) => row.querySelector("button")?.getAttribute("aria-pressed") === "false"));
  assert.ok(rows.every((row) => row.getAttribute("data-status") === "pending"));
  assert.ok(rows.every((row) => row.querySelector(".practice__check-icon")?.textContent === ""));
  assert.doesNotMatch(screen.textContent, /✕|×|Chưa thấy/);
  assert.equal(screen.querySelector(".setup-condition__icon"), null);
  const button = rows[0].querySelector("button");
  assert.match(button.textContent, /Thấy hai bàn tay/);
  button.focus();
  button.click();
  const checked = screen.querySelectorAll(".practice__check")[0].querySelector("button");
  assert.equal(checked.getAttribute("aria-pressed"), "true");
  assert.equal(checked.querySelector(".practice__check-icon").textContent, "✓");
  assert.equal(screen.ownerDocument.activeElement, checked);
});

test("B4 Cầm máu advances only while all three rows are individually confirmed", async (t) => {
  const routes = [];
  const { screen } = await renderBleed(t, (route) => routes.push(route));
  const click = (id) => screen.querySelector(`[data-check="${id}"] button`).click();
  assert.doesNotMatch(screen.textContent, /Tôi đã làm được/);
  click("cloth");
  click("hands");
  click("cloth");
  click("wound");
  await new Promise((resolve) => setTimeout(resolve, 100));
  assert.deepEqual(routes, []);
  assert.equal(screen.getAttribute("data-locked"), "false");
  click("cloth");
  assert.equal(screen.getAttribute("data-locked"), "true");
  await new Promise((resolve) => setTimeout(resolve, 100));
  assert.deepEqual(routes, ["b5-muc-tieu"]);
});

test("B4 camera pane contains no text and the calibration checklist is in the coach", async (t) => {
  const previousDocument = Object.getOwnPropertyDescriptor(globalThis, "document");
  const doc = installDomShim();
  const store = makeStore();
  const screen = await b4Screen.render({ params: { state: "chua-dat" }, store, go() {}, back() {} });
  t.after(() => {
    screen.destroy?.();
    store.getActiveVision()?.close?.();
    store.clearActiveVision();
    if (previousDocument) Object.defineProperty(globalThis, "document", previousDocument);
    else delete globalThis.document;
  });
  await new Promise((resolve) => setTimeout(resolve, 0));
  assert.equal(screen.querySelector(".practice__camera").textContent, "");
  const checklist = screen.querySelector(".practice__coach .practice__checklist");
  assert.ok(checklist);
  assert.match(checklist.textContent, /Chưa thấy hai vai/);
  assert.doesNotMatch(checklist.textContent, /✕|×/);
  assert.equal(checklist.querySelector(".setup-condition__icon"), null);
  assert.ok(checklist.querySelector('.practice__check[data-check="shoulders"][data-status="pending"] .practice__check-icon'));
  assert.doesNotMatch(screen.querySelector(".practice__top").textContent, /Căn chỉnh/);
});

test("B4 CPR calibration uses tracker status glyph rows, not self-confirm controls", async (t) => {
  const previousDocument = Object.getOwnPropertyDescriptor(globalThis, "document");
  const doc = installDomShim();
  const store = makeStore();
  const screen = await b4Screen.render({ params: { state: "chua-dat", fake: "1" }, store, go() {}, back() {} });
  t.after(() => {
    screen.destroy?.();
    store.getActiveVision()?.close?.();
    store.clearActiveVision();
    if (previousDocument) Object.defineProperty(globalThis, "document", previousDocument);
    else delete globalThis.document;
  });
  await new Promise((resolve) => setTimeout(resolve, 0));
  const rows = screen.querySelectorAll(".practice__coach .practice__check");
  assert.equal(rows.length, 2);
  assert.ok(rows.every((row) => !row.querySelector("button")));
  assert.ok(rows.every((row) => row.querySelector(".practice__check-icon")?.getAttribute("aria-hidden") === "true"));
  assert.ok(rows.slice(0, 1).every((row) => row.classList.contains("practice__check--pending")));
  assert.equal(rows[1].getAttribute("data-status"), "unknown");
  assert.match(rows[1].textContent, /Chưa đọc được/);
  assert.doesNotMatch(rows.map((row) => row.textContent).join(""), /✓/);
  assert.match(rows[0].textContent, /Chưa thấy hai vai/);
});

