// CPR chuẩn bị: B4 không còn dòng đạo cụ (AI không nhận diện), B5 đếm 5 giây, B6 bỏ số đo lúc chuẩn bị.
// Toàn bộ là mô phỏng (DOM shim + đồng hồ giả), không dùng camera/MediaPipe thật.
import test from "node:test";
import assert from "node:assert/strict";
import { installDomShim } from "./dom-shim.js";
import { createStorage } from "../js/core/storage.js";
import { createStore } from "../js/core/store.js";
import { evaluateCprAlignmentSample, wrapSharedVisionHandle } from "../js/screens/goi3/alignment-logic.js";
import b4Screen from "../js/screens/goi3/b4-can-chinh.js";
import b5Screen from "../js/screens/goi3/b5-muc-tieu.js";
import b6CprScreen from "../js/screens/goi4/b6-cpr.js";
import { RateMeter } from "../../vision/rate.js";

function dom(t) {
  const previous = Object.getOwnPropertyDescriptor(globalThis, "document");
  const doc = installDomShim();
  t.after(() => {
    if (previous) Object.defineProperty(globalThis, "document", previous);
    else delete globalThis.document;
  });
  return doc;
}
const memoryStore = () => createStore({ storage: createStorage({ indexedDB: null, localStorage: null }) });

test("B4 CPR chỉ còn điều kiện AI đo được: người + hai vai + đủ sáng, mọi đạo cụ", () => {
  for (const prop of ["goi", "bup-be", "thu-bong"]) {
    const ok = evaluateCprAlignmentSample(
      { person_found: true, doll_found: null, debug: { shoulders_visible: true } },
      { brightness: 130, prop }
    );
    assert.deepEqual(ok.conditions.map((c) => c.id), ["shoulders", "light"]);
    assert.equal(ok.allMet, true);
    assert.doesNotMatch(JSON.stringify(ok), /gối|búp bê|thú bông/i);
  }
  const msg = { person_found: true, debug: { shoulders_visible: true } };
  assert.equal(evaluateCprAlignmentSample({ person_found: false }, { brightness: 130 }).allMet, false);
  assert.equal(evaluateCprAlignmentSample({ person_found: true, debug: {} }, { brightness: 130 }).allMet, false);
  assert.equal(evaluateCprAlignmentSample(msg, { brightness: 10 }).allMet, false);
  assert.equal(evaluateCprAlignmentSample(msg, { brightness: null }).allMet, false);
});

test("B4 CPR: checklist trên màn không có dòng đạo cụ", async (t) => {
  dom(t);
  for (const state of ["chua-dat", "dang-khoa"]) {
    const screen = await b4Screen.render({ params: { state }, store: memoryStore(), go() {}, back() {} });
    assert.equal(screen.querySelectorAll(".practice__check").length, 2);
    assert.doesNotMatch(screen.textContent, /gối|khung này/i);
    screen.destroy();
  }
});

// Tiến đồng hồ giả từng nấc nhỏ để timer đặt trong callback cũng được chạy.
const advance = (t, ms) => { for (let at = 0; at < ms; at += 100) t.mock.timers.tick(100); };

async function countdown(t, params) {
  dom(t);
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const routes = [];
  const backs = [];
  const screen = await b5Screen.render({
    params: { phase: "countdown", ...params },
    store: memoryStore(),
    go: (id) => routes.push(id),
    back: (id) => backs.push(id),
  });
  const shown = () => screen.querySelector(".goi3-b5-countdown").textContent;
  return { screen, routes, backs, shown };
}

test("B5 CPR đếm đúng 5 giây: 5 → 1 → Bắt đầu → B6", async (t) => {
  const { screen, routes, shown } = await countdown(t, { module: "cpr" });
  for (const value of ["5", "4", "3", "2", "1"]) {
    assert.equal(shown(), value);
    t.mock.timers.tick(999);
    assert.equal(shown(), value);
    t.mock.timers.tick(1);
  }
  assert.equal(shown(), "Bắt đầu"); // đúng mốc 5000 ms
  assert.deepEqual(routes, []);
  t.mock.timers.tick(700);
  assert.deepEqual(routes, ["b6-cpr"]);
  screen.destroy();
});

test("B5 CPR: mọi cấp và đối tượng nạn nhân đều đếm từ 5", async (t) => {
  dom(t);
  t.mock.timers.enable({ apis: ["setTimeout"] });
  for (const cap of ["1", "2", "3"]) {
    for (const variant of ["nguoi-lon", "tre-em", "duoi-nuoc"]) {
      const screen = await b5Screen.render({ params: { module: "cpr", cap, variant, phase: "countdown" }, store: memoryStore(), go() {}, back() {} });
      assert.equal(screen.querySelector(".goi3-b5-countdown").textContent, "5", `cấp ${cap} ${variant}`);
      screen.destroy();
    }
  }
});

for (const [name, ms] of [["giữa chừng", 2500], ["lúc hiện Bắt đầu", 5100]]) {
  test(`B5 CPR rời màn ${name} thì không tự sang B6`, async (t) => {
    const { screen, routes } = await countdown(t, { module: "cpr" });
    advance(t, ms);
    screen.destroy();
    advance(t, 10000);
    assert.deepEqual(routes, []);
  });
}

test("B5 CPR bấm tạm dừng: hủy timer ngay, kể cả trước khi router kịp dọn màn", async (t) => {
  const { screen, routes, backs } = await countdown(t, { module: "cpr" });
  advance(t, 1000);
  screen.querySelector(".session-topbar button").click();
  advance(t, 10000);
  assert.deepEqual(backs, ["b2-dat-may"]);
  assert.deepEqual(routes, []);
  screen.destroy();
});

test("B5 Cầm máu giữ nguyên 3 giây, không có nhịp Bắt đầu", async (t) => {
  const { screen, routes, shown } = await countdown(t, { module: "cam-mau" });
  assert.equal(shown(), "3");
  for (let i = 0; i < 3; i += 1) t.mock.timers.tick(1000);
  assert.deepEqual(routes, ["b6-cam-mau"]);
  screen.destroy();
});

test("B6 CPR bỏ mọi lần ép/nhịp mà bộ đo gom được lúc chuẩn bị", async (t) => {
  const doc = dom(t);
  const meter = new RateMeter();
  for (let i = 0; i < 15 * 12; i += 1) meter.push(i / 15, 0.6 + 0.05 * Math.sin(2 * Math.PI * (110 / 60) * (i / 15)));
  assert.ok(meter.count > 10, `phải có số đếm tồn từ lúc chuẩn bị, đang là ${meter.count}`);

  const video = doc.createElement("video");
  video.play = async () => {};
  let closed = false;
  const handle = wrapSharedVisionHandle({
    rawVision: { meter, process() {}, async restart() {}, async attach() {}, stop() {}, close() { closed = true; } },
    video,
  });
  let seen = null;
  const setOnFrame = handle.setOnFrame;
  handle.setOnFrame = (fn) => {
    if (fn) seen = { count: meter.count, samples: meter.buf.length, rate: meter.state.rate_bpm };
    setOnFrame(fn);
  };
  const store = memoryStore();
  store.setActiveVision(handle);
  const screen = await b6CprScreen.render({ id: "b6-cpr", params: { module: "cpr", cap: "1" }, store, go() {}, back() {} });
  await new Promise((resolve) => setTimeout(resolve, 0));
  assert.deepEqual(seen, { count: 0, samples: 0, rate: null });
  screen.destroy();
  assert.equal(closed, true);
});
