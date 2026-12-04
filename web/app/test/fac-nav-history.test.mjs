import test from "node:test";
import assert from "node:assert/strict";
import { createRouter } from "../js/core/router.js";
import { createStorage } from "../js/core/storage.js";
import { createStore } from "../js/core/store.js";
import b1Screen from "../js/screens/goi3/b1-dao-cu.js";
import b2Screen from "../js/screens/goi3/b2-dat-may.js";
import b3Screen from "../js/screens/goi3/b3-xoay-ngang.js";
import b4Screen from "../js/screens/goi3/b4-can-chinh.js";
import b5Screen from "../js/screens/goi3/b5-muc-tieu.js";
import b6BleedScreen from "../js/screens/goi4/b6-cam-mau.js";
import b7Detail from "../js/screens/goi5/b7-ket-qua.js";
import b7Summary from "../js/screens/goi5/b7-tom-tat.js";
import { SAMPLE_RESULT_PASS } from "../js/fixtures/common.js";
import { installDomShim } from "./dom-shim.js";

function createHistoryWindow(initialHash = "") {
  const win = new EventTarget();
  const entries = [{ hash: initialHash, state: null }];
  let index = 0;

  function push(state, hash) {
    entries.splice(++index, entries.length, { hash, state });
  }

  function traverse(offset) {
    queueMicrotask(() => {
      const destination = entries[index + offset];
      if (!destination) return;
      const oldHash = entries[index].hash;
      index += offset;
      win.dispatchEvent(new Event("popstate"));
      if (oldHash !== destination.hash) win.dispatchEvent(new Event("hashchange"));
    });
  }

  win.location = {
    search: "",
    get hash() { return entries[index].hash; },
    set hash(hash) {
      if (this.hash === hash) return;
      push(null, hash);
      queueMicrotask(() => win.dispatchEvent(new Event("hashchange")));
    },
  };
  win.history = {
    get length() { return entries.length; },
    get state() { return entries[index].state; },
    pushState(state, _title, hash = win.location.hash) { push(state, hash); },
    replaceState(state, _title, hash = win.location.hash) { entries[index] = { state, hash }; },
    back() { traverse(-1); },
    forward() { traverse(1); },
    go(offset) { traverse(offset); },
  };
  return win;
}

async function setup(t, { initialHash, screens = {} } = {}) {
  const doc = installDomShim();
  const root = doc.createElement("main");
  const win = createHistoryWindow(initialHash);
  const store = createStore({ storage: createStorage({ indexedDB: null, localStorage: null }) });
  await store.updateSettings({ modelCached: true });
  const visited = [];
  let resolveRoute;
  const router = createRouter({
    root, doc, win, store, defaultRoute: "home",
    moduleLoader: async (_path, { id }) => id === "b3-xoay-ngang"
      ? b3Screen
      : screens[id] || { render: () => doc.createElement("section") },
    onRouteChange(route) {
      visited.push(route.id);
      resolveRoute?.(route);
    },
  });
  t.after(() => router.stop());
  await router.start();
  return {
    router, root, win, visited, store,
    nextRoute: (id) => new Promise((resolve) => {
      resolveRoute = (route) => {
        if (!id || route.id === id) {
          resolveRoute = null;
          resolve(route);
        }
      };
    }),
  };
}

test("B3 Quay lại đi lùi trên lịch sử trình duyệt và giữ Forward", { timeout: 2000 }, async (t) => {
  const { router, root, win, visited, nextRoute } = await setup(t);
  for (const id of ["a1-module", "a1-1-ky-nang", "a1-2-the-ky-nang", "b1-dao-cu", "b2-dat-may"]) {
    await router.go(id, { module: "cpr" });
  }
  const b3 = await router.go("b3-xoay-ngang", { module: "cpr", state: "xoay-ngang" });
  const length = win.history.length;

  let rendered = nextRoute();
  root.querySelector(".goi3-back-btn").click();
  assert.equal(win.history.length, length);
  assert.equal((await rendered).id, "b2-dat-may");

  rendered = nextRoute();
  win.history.back();
  assert.equal((await rendered).id, "b1-dao-cu");
  for (const id of ["b2-dat-may", "b3-xoay-ngang"]) {
    rendered = nextRoute();
    win.history.forward();
    assert.equal((await rendered).id, id);
  }
  assert.equal(win.location.hash, b3.hash);
  assert.equal((await router.back()).id, "b2-dat-may");
  assert.deepEqual(visited.slice(-5), ["b2-dat-may", "b1-dao-cu", "b2-dat-may", "b3-xoay-ngang", "b2-dat-may"]);
  assert.equal(win.history.length, length);
});

test("Back trên B2 và B1 đi về đạo cụ rồi thẻ kỹ năng, không lặp lại B2", { timeout: 2000 }, async (t) => {
  const { router, root, win, nextRoute } = await setup(t, {
    screens: { "b1-dao-cu": b1Screen, "b2-dat-may": b2Screen },
  });
  const params = { module: "cpr", variant: "nguoi-lon", cap: 1, skill: "dat-tay" };
  await router.go("a1-2-the-ky-nang", params);
  await router.go("b1-dao-cu", params);
  await router.go("b2-dat-may", { ...params, prop: "goi" });
  const length = win.history.length;

  let rendered = nextRoute();
  root.querySelector(".goi3-back-btn").click();
  assert.equal((await rendered).id, "b1-dao-cu");
  rendered = nextRoute();
  root.querySelector(".goi3-back-btn").click();
  assert.equal((await rendered).id, "a1-2-the-ky-nang");
  assert.equal(win.history.length, length);
});

test("Chi tiết kết quả thay tóm tắt và Back về đúng module thay vì phần chuẩn bị", { timeout: 2000 }, async (t) => {
  const { router, root, win, store, nextRoute } = await setup(t, {
    screens: { "b7-ket-qua": b7Detail, "b7-tom-tat": b7Summary },
  });
  const result = { ...SAMPLE_RESULT_PASS, id: "closed-cpr", module: "cpr" };
  await store.addSessionResult(result);
  await router.go("a1-module", { state: "cpr" });
  await router.go("b2-dat-may", { module: "cpr" });
  await router.go("b7-tom-tat", { id: result.id });
  const length = win.history.length;

  let rendered = nextRoute();
  root.querySelector(".b7-summary__actions button").click();
  assert.equal((await rendered).params.id, result.id);
  assert.equal(win.history.length, length);
  rendered = nextRoute();
  root.querySelector(".goi5-back-btn").click();
  assert.equal((await rendered).id, "a1-module");
  assert.ok(!root.querySelector("[data-result-id]"));
});

test("Các bước tự chuyển B3, B4 và B5 dùng chung một mục lịch sử", { timeout: 2000 }, async (t) => {
  const { router, win, nextRoute } = await setup(t);
  await router.go("b2-dat-may");
  const lengthAtB2 = win.history.length;
  const renderedB4 = nextRoute("b4-can-chinh");
  await router.go("b3-xoay-ngang", { fake: "1" });
  assert.equal((await renderedB4).id, "b4-can-chinh");
  assert.equal(win.history.length, lengthAtB2 + 1);

  let rendered = nextRoute();
  win.history.back();
  assert.equal((await rendered).id, "b2-dat-may");
  rendered = nextRoute();
  win.history.forward();
  assert.equal((await rendered).id, "b4-can-chinh");

  assert.equal((await router.go("b5-muc-tieu", {}, { replace: true })).id, "b5-muc-tieu");
  assert.equal((await router.go("b6-cpr", {}, { replace: true })).id, "b6-cpr");
  assert.equal(win.history.length, lengthAtB2 + 1);
  assert.equal((await router.back()).id, "b2-dat-may");
  rendered = nextRoute();
  win.history.forward();
  assert.equal((await rendered).id, "b6-cpr");
});

test("Back từ link trực tiếp thay mục hiện tại bằng màn mặc định", async (t) => {
  const { router, win } = await setup(t, { initialHash: "#/b4-can-chinh" });
  assert.equal((await router.back()).id, "home");
  assert.equal(win.location.hash, "#/home");
  assert.equal(win.history.length, 1);
});

// Cầm máu không dùng camera (Owner duyệt 04/12): bỏ đặt máy (B2) và căn chỉnh (B4).
test("Cầm máu (đo cảm ứng, plan mục 8): B1 → B5 → B6 trong cùng mục lịch sử, không qua B2/B3/B4", { timeout: 2000 }, async (t) => {
  const { router, root, win, visited, nextRoute } = await setup(t, {
    screens: {
      "b1-dao-cu": b1Screen,
      "b5-muc-tieu": b5Screen,
      "b6-cam-mau": { render: () => document.createElement("section") },
    },
  });
  await router.go("home");
  await router.go("b1-dao-cu", { module: "cam-mau", fake: "1", fast: "1" });
  const lengthAtB1 = win.history.length;

  const renderedB6 = nextRoute("b6-cam-mau");
  [...root.querySelectorAll("button")].find((b) => b.textContent.trim() === "Tiếp").click();
  await renderedB6;
  assert.deepEqual(visited.slice(-3), ["b1-dao-cu", "b5-muc-tieu", "b6-cam-mau"]);
  assert.equal(visited.includes("b2-dat-may") || visited.includes("b3-xoay-ngang") || visited.includes("b4-can-chinh"), false);
  assert.equal(win.history.length, lengthAtB1 + 1);
  assert.equal((await router.back()).id, "b1-dao-cu");
});

test("Browser Back và Forward giữ bộ lọc lịch sử qua backParams", { timeout: 2000 }, async (t) => {
  const { router, win, nextRoute } = await setup(t);
  await router.go("a2-tien-do");
  await router.go("b7-ket-qua", { id: "result-id" }, { backParams: { filter: "cam-mau" } });
  let rendered = nextRoute();
  win.history.back();
  assert.equal((await rendered).params.filter, "cam-mau");
  rendered = nextRoute();
  win.history.forward();
  assert.equal((await rendered).params.id, "result-id");
  assert.equal((await router.back()).params.filter, "cam-mau");
});

test("Back về Lịch sử sau reload dùng lại mục trước và giữ Forward đến cùng ID", { timeout: 2000 }, async (t) => {
  const { router, win, nextRoute } = await setup(t);
  await router.go("a2-tien-do");
  const result = await router.go("b7-ket-qua", { id: "chosen", from: "history", filter: "cam-mau" }, {
    backParams: { filter: "cam-mau" },
  });
  const resultIndex = win.history.state.aidrightRouteIndex;
  router.stop();
  await router.start();

  assert.equal((await router.back("a2-tien-do", { filter: "cam-mau" })).params.filter, "cam-mau");
  assert.equal(win.history.state.aidrightRouteIndex, resultIndex - 1);
  const forward = nextRoute();
  win.history.forward();
  assert.equal((await forward).hash, result.hash);
});

test("Browser Back giữ phiên B6, mở C05 và chỉ lưu một Result ID khi kết thúc", async (t) => {
  const { router, root, win, visited, store, nextRoute } = await setup(t, {
    screens: { "b6-cam-mau": b6BleedScreen },
  });
  await store.updateSettings({ voiceVolume: 0 });
  // Cầm máu không dùng camera (04/12): đồng hồ phiên tập chạy theo setInterval/Date.
  t.mock.timers.enable({ apis: ["setInterval", "Date"] });
  for (const level of [1, 2]) await store.setProgress("cam-mau", "mac-dinh", level, { state: "done", pct: 100 });
  await router.go("b1-dao-cu", { module: "cam-mau" });
  const session = await router.go("b6-cam-mau", { cap: 3 }); // Cấp 3: giữ ép ngay từ đầu
  const practice = root.querySelector(".practice");
  const length = win.history.length;
  const action = (id) => root.querySelector(`[data-action="${id}"]`);
  const advance = (seconds) => stepTimers(t, seconds * 1000);
  advance(3);
  const elapsed = root.querySelector(".practice__timer")?.textContent;
  const back = async () => {
    win.history.back();
    await new Promise((resolve) => setImmediate(resolve));
  };

  await back();
  assert.equal(win.location.hash, session.hash);
  assert.equal(root.querySelector(".practice"), practice);
  assert.equal(practice.getAttribute("data-state"), "paused");
  assert.ok(elapsed);
  assert.equal(root.querySelector(".practice__timer")?.textContent, elapsed);
  await back();
  assert.equal(practice.getAttribute("data-state"), "paused");
  assert.equal(win.history.length, length);
  assert.equal(store.getResults().length, 0);
  assert.equal(store.getActiveVision(), null);

  action("resume-manual").click();
  assert.equal(practice.getAttribute("data-state"), "l3");
  advance(1);
  await back();
  const end = action("end");
  const completed = nextRoute("b7-ket-qua");
  end.click();
  end.click();
  const resultRoute = await completed;
  const [record] = store.getResults();
  assert.equal(store.getResults().length, 1);
  assert.equal(record.outcome, "interrupted");
  assert.ok(record.metrics.holdDurationSec >= 3);
  assert.equal(resultRoute.params.id, record.id);
  assert.equal(store.getActiveVision(), null);

  await back();
  assert.equal(visited.at(-1), "b1-dao-cu");
  const forward = nextRoute("b7-ket-qua");
  win.history.forward();
  assert.equal((await forward).params.id, record.id);
  assert.equal(store.getResults().length, 1);
});

test("Browser Back từ link trực tiếp B6 fake giữ C05 và cho thoát về màn mặc định", async (t) => {
  const { router, root, win, store, nextRoute } = await setup(t, {
    initialHash: "#/b6-cam-mau?fake=dang-giu",
    screens: { "b6-cam-mau": b6BleedScreen },
  });
  win.history.back();
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(root.querySelector(".practice").getAttribute("data-state"), "paused");
  const completed = nextRoute("b7-ket-qua");
  root.querySelector('[data-action="end"]').click();
  const result = await completed;
  assert.equal(result.params.state, "gian-doan");
  assert.ok(result.params.id);
  assert.equal(store.getResults().length, 0);
  assert.equal((await router.back()).id, "home");
});

// Đồng hồ giả của Node chỉ dời Date.now tới cuối mỗi lần tick: tick từng 50 ms để mỗi nhịp đồng hồ
// phiên tập (Cầm máu, ~15 nhịp/giây) thấy thời gian trôi đúng.
function stepTimers(t, ms) {
  for (let i = 0; i < ms; i += 50) t.mock.timers.tick(50);
}
