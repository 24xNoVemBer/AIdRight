import test from "node:test";
import assert from "node:assert/strict";
import { installDomShim } from "./dom-shim.js";
import { mountSessionScreen } from "../js/screens/goi4/session-view.js";

function renderFixture(state, { module = "cpr", cap } = {}) {
  installDomShim();
  return mountSessionScreen({ id: `b6-${module}`, params: { state, cap } }, { defaultModule: module });
}

test("camera B6 chỉ chứa ảnh mẫu và hình học, không có nội dung văn bản", async () => {
  const root = await renderFixture("dung-nhip");
  const camera = root.querySelector(".practice__camera");
  assert.ok(camera.querySelector("img"));
  assert.equal(camera.textContent, "");
  assert.deepEqual(camera.children.map((node) => node.tagName), ["IMG", "DIV"]);
  assert.equal(camera.children[1].className, "practice__camera-overlay");
});

test("dải cảnh báo B6 nằm trong khe dành riêng ở coach", async () => {
  const root = await renderFixture("cham");
  const band = root.querySelector(".practice__coach .practice__band-slot .practice-band");
  assert.equal(band.hidden, false);
  assert.equal(band.textContent, "NHỊP CHẬM");
  assert.equal(root.querySelector(".practice__camera .practice-band"), null);
});

test("fatal B6 đặt inert trên camera, header, coach và progress", async () => {
  const root = await renderFixture("loi-nguy-hiem");
  assert.ok(root.querySelector('.practice__fatal [role="alert"]'));
  for (const pane of [".practice__top", ".practice__camera", ".practice__coach", ".practice__progress"]) {
    assert.ok(root.querySelector(pane).hasAttribute("inert"), pane);
  }
  assert.equal(root.querySelector(".practice__fatal").hasAttribute("inert"), false);
});

async function mountLive(t, { go, storeOverrides, docOverrides } = {}) {
  const doc = installDomShim();
  Object.assign(doc, docOverrides);
  const video = doc.createElement("video");
  let onFrame;
  const vision = { video, setFrameHandler(callback) { onFrame = callback; }, stop() {} };
  const store = { getActiveVision: () => vision, ...storeOverrides };
  const root = await mountSessionScreen({ id: "b6-cpr", params: {}, store, go }, { defaultModule: "cpr" });
  t.after(() => root.destroy());
  return { root, video, onFrame };
}

test("B6 tập lại sau gián đoạn mở B4 thật với ngữ cảnh phiên đang tập", async (t) => {
  let onVisibilityChange;
  const routes = [];
  const { root } = await mountLive(t, {
    docOverrides: {
      visibilityState: "hidden",
      addEventListener: (name, listener) => {
        if (name === "visibilitychange") onVisibilityChange = listener;
      },
    },
    storeOverrides: {
      getRuntime: () => ({ module: "cpr", variant: "nguoi-lon", level: 1, skillId: "ep-dung-nhip", prop: "goi" }),
    },
    go: (...args) => routes.push(args),
  });
  onVisibilityChange();
  root.querySelector('[data-action="restart"]').click();
  assert.deepEqual(routes, [["b4-can-chinh", { module: "cpr", variant: "nguoi-lon", cap: 1, skill: "ep-dung-nhip", prop: "goi" }, { replace: true }]]);
});

test("B6 giữ cùng video qua C05 và mở đúng ID bản ghi interrupted", async (t) => {
  const saved = [];
  const routes = [];
  const { root, video, onFrame } = await mountLive(t, {
    go: (...args) => routes.push(args),
    storeOverrides: {
      getRuntime: () => ({ module: "cpr", variant: "nguoi-lon", level: 1, skillId: "ep-dung-nhip" }),
      addSessionResult: async (result) => { saved.push(result); return result; },
    },
  });
  const camera = root.querySelector(".practice__camera");
  assert.equal(camera.querySelector("video"), video);
  assert.equal(camera.textContent, "");
  assert.ok(video.hasAttribute("data-mirrored"));
  for (let i = 0; i < 90; i += 1) {
    onFrame({
      t: i / 15,
      person_found: true,
      signals: { hands_on_chest: true },
      compression: { active: true, rate_bpm: 112, count: Math.floor(i / 9), zone: "ok" },
    });
  }
  root.querySelector(".practice__pause-btn").click();
  assert.equal(root.querySelector(".practice").getAttribute("data-state"), "paused");
  assert.equal(camera.querySelector("video"), video);
  const resume = root.querySelector('[data-action="resume-manual"]');
  assert.equal(resume.textContent, "Tiếp tục");
  resume.click();
  assert.notEqual(root.querySelector(".practice").getAttribute("data-state"), "paused");
  root.querySelector(".practice__pause-btn").click();
  root.querySelector('[data-action="end"]').click();
  await new Promise((done) => setImmediate(done));
  assert.equal(saved.length, 1);
  assert.equal(saved[0].outcome, "interrupted");
  assert.deepEqual(routes, [["b7-ket-qua", { id: saved[0].id, state: "gian-doan" }, { replace: true }]]);
});

test("B6 chuyển từ lost sang B21 sau hơn 30 giây mất khung và có thể tập tiếp", async (t) => {
  const { root, onFrame } = await mountLive(t);
  const shell = root.querySelector(".practice");
  for (let i = 0; i <= 450; i += 1) onFrame({ t: i / 15, person_found: false });
  assert.equal(shell.getAttribute("data-state"), "lost");
  onFrame({ t: 451 / 15, person_found: false });
  assert.equal(shell.getAttribute("data-state"), "stopped");
  assert.equal(shell.querySelector(".practice__prompt").textContent, "Phiên đã dừng");
  const resume = shell.querySelector('[data-action="resume"]');
  assert.equal(resume.textContent, "Tập tiếp");
  assert.equal(shell.querySelector('[data-action="exit"]').textContent, "Thoát");
  resume.click();
  assert.notEqual(shell.getAttribute("data-state"), "stopped");
});

test("L3 Cầm máu giữ giao diện trung tính và viền tĩnh năm đoạn", async () => {
  const root = await renderFixture("dang-giu", { module: "cam-mau", cap: 3 });
  assert.equal(root.getAttribute("data-state"), "l3");
  assert.equal(root.querySelector(".practice__step").hidden, true);
  assert.equal(root.querySelector(".practice__caption").hidden, true);
  assert.equal(root.querySelector(".practice__progress").getAttribute("aria-hidden"), "true");
  assert.equal(root.querySelectorAll('.session-progress__seg[data-state="todo"]').length, 5);
  assert.equal(root.querySelector(".practice__pause-btn").getAttribute("aria-label"), "Tạm dừng");
});

test("Fake Vision Cầm máu Cấp 2 mở ở Giữ ép", async (t) => {
  installDomShim();
  const root = await mountSessionScreen({
    id: "b6-cam-mau", fixturePreview: true, params: { fake: "dang-giu", cap: 2 },
  }, { defaultModule: "cam-mau" });
  t.after(() => root.destroy());
  const coach = root.querySelector('.practice[data-state="hold"] .practice__coach');
  assert.ok(coach);
  assert.equal(coach.querySelector(".practice__step").textContent, "Giữ ép");
  assert.match(coach.querySelector('.practice__caption[role="timer"]').textContent, /^0:\d\d$/);
});

test("a fake attempt ended before the first frame keeps unmeasured metrics null", async (t) => {
  installDomShim();
  for (const [module, fake] of [["cpr", "dung-nhip"], ["cam-mau", "dang-giu"]]) {
    const results = [];
    const store = { addSessionResult: async (result) => { results.push(result); return result; } };
    const root = await mountSessionScreen({
      id: `b6-${module}`, params: { fake, cap: 1 }, store,
    }, { defaultModule: module });
    t.after(() => root.destroy());
    root.querySelector(".practice__pause-btn").click();
    root.querySelector('[data-action="end"]').click();
    await new Promise((resolve) => setImmediate(resolve));

    const [result] = results;
    assert.equal(result.outcome, "interrupted");
    // Cầm máu không dùng camera (04/12): thời gian giữ ép do đồng hồ đo (0 giây), tự đánh giá chưa có.
    const metrics = module === "cpr"
      ? ["meanRateBpm", "inTargetPct", "longestPauseSec", "handsOffCount"]
      : ["liftCount", "offTargetSec"];
    for (const key of metrics) assert.equal(result.metrics[key], null, key);
    if (module === "cam-mau") assert.equal(result.metrics.holdDurationSec, 0);
  }
});

test("fixture L3 giữ điều khiển Tiếp tục và Kết thúc khi tạm dừng", async () => {
  const root = await renderFixture("dung-nhip", { cap: 3 });
  root.querySelector(".practice__pause-btn").click();
  assert.equal(root.getAttribute("data-state"), "paused");
  assert.equal(root.querySelector('[data-action="resume-manual"]').textContent, "Tiếp tục");
  assert.equal(root.querySelector('[data-action="end"]').textContent, "Kết thúc");
});

test("fixture L3 vẫn hiện trạng thái mất khung và lý do", async () => {
  const root = await renderFixture("mat-khung", { cap: 3 });
  assert.equal(root.getAttribute("data-state"), "lost");
  assert.equal(root.querySelector(".practice__caption").textContent, "Tôi không thấy bạn");
});
