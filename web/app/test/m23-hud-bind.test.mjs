import test from "node:test";
import assert from "node:assert/strict";
import { installDomShim } from "./dom-shim.js";
import { createRouter } from "../js/core/router.js";
import { createStore } from "../js/core/store.js";
import { createStorage } from "../js/core/storage.js";
import { createB6HudRenderer } from "../js/screens/goi4/session-view.js";
import { getGoi4Fixture } from "../js/fixtures/goi4.js";
import { createSessionAudio, createSessionEngine, SESSION_COPY } from "../js/session/index.js";

// Chữ gợi ý kỹ thuật không được xuất hiện ở Cấp 3 (cả HUD lẫn giọng đọc).
const L3_FORBIDDEN_TEXT = [
  SESSION_COPY.cprOkPrompt,
  SESSION_COPY.cprSlowPrompt,
  SESSION_COPY.cprSlowBand,
  SESSION_COPY.cprFastPrompt,
  SESSION_COPY.cprFastBand,
  SESSION_COPY.cprHandsOffPrompt,
  SESSION_COPY.cprHandsOffBand,
  SESSION_COPY.cprMeasuringPrompt,
  SESSION_COPY.cprBreathPrompt,
  SESSION_COPY.cprBreathNote,
  SESSION_COPY.resolvedNote,
  "Tiếp tục ép tim",
  "Gọi 115",
  "Kiểm tra phản ứng",
  "Ngửa đầu",
  "lần/phút",
  "giây",
];

/** Giả lập WebAudio + speechSynthesis để đếm mọi lời gọi âm thanh của phiên. */
function installAudioSpy(t) {
  const spoken = [];
  const beeps = [];
  const keys = ["speechSynthesis", "SpeechSynthesisUtterance", "AudioContext"];
  const previous = keys.map((k) => [k, Object.getOwnPropertyDescriptor(globalThis, k)]);
  const define = (key, value) =>
    Object.defineProperty(globalThis, key, { configurable: true, writable: true, value });
  define("speechSynthesis", {
    speak: (u) => {
      spoken.push(u.text);
      u.onend?.();
    },
    cancel() {},
    getVoices: () => [],
  });
  define("SpeechSynthesisUtterance", class {
    constructor(text) {
      this.text = text;
    }
  });
  define("AudioContext", class {
    createOscillator() {
      beeps.push(1);
      return { frequency: { setValueAtTime() {} }, connect() {}, start() {}, stop() {} };
    }
    createGain() {
      return { gain: {}, connect() {} };
    }
  });
  t.after(() => {
    for (const [key, desc] of previous) {
      if (desc) {
        Object.defineProperty(globalThis, key, desc);
      } else {
        delete globalThis[key];
      }
    }
  });
  return { spoken, beeps };
}

async function startLive(t, { route, module, variant, cap }) {
  const doc = installDomShim();
  const root = doc.createElement("div");
  const store = createStore({ storage: createStorage({ indexedDB: null, localStorage: null }) });
  const router = createRouter({ root, store, doc, win: { location: { search: "", hash: "" } } });
  t.after(() => router.stop());
  let handler;
  store.setActiveVision({
    video: doc.createElement("video"),
    setFrameHandler(fn) {
      handler = fn;
    },
    stop() {},
  });
  await store.setProgress(module, variant, cap - 1, { state: "done", pct: 100 }); // seed: đạt cấp trước -> mở cấp đang thử
  await router.go(route, { module, variant, cap });
  let clock = 0;
  const feed = (seconds, patch, inspect) => {
    for (let i = 0; i < seconds * 15; i += 1) {
      clock += 1 / 15;
      handler({ t: clock, person_found: true, signals: { hands_on_chest: true }, ...patch });
      inspect?.();
    }
  };
  return { root, store, feed };
}

async function startLiveBleed(t) {
  const doc = installDomShim();
  const root = doc.createElement("div");
  const store = createStore({ storage: createStorage({ indexedDB: null, localStorage: null }) });
  const router = createRouter({ root, store, doc, win: { location: { search: "", hash: "" } } });
  t.after(() => router.stop());
  await store.setProgress("cam-mau", "mac-dinh", 1, { state: "done", pct: 100 });
  await router.go("b6-cam-mau", { module: "cam-mau", variant: "mac-dinh", cap: 2 });
  return root;
}

const zoneFrame = (zone, bpm, count = 5, extra = {}) => ({
  compression: { active: true, rate_bpm: bpm, count, zone },
  signals: { hands_on_chest: true, ...extra },
});

test("engine trả level thật trong view state", () => {
  for (const level of [1, 2, 3]) {
    const engine = createSessionEngine({ module: "cpr", variant: "duoi-nuoc", level });
    assert.equal(engine.getState().level, level);
    engine.interrupt();
    assert.equal(engine.getState().level, level);
  }
});

test("renderer nhận Cấp 3 từ level, không cần chuỗi 'Cấp 3'", () => {
  installDomShim();
  const base = getGoi4Fixture("b6-cpr", "cham");
  const { hud } = createB6HudRenderer({ ...base, level: 3, contextText: "CPR · Tình huống" });
  assert.equal(hud.getAttribute("data-level"), "3");
  assert.equal(hud.querySelector(".rate-gauge"), null);
  assert.equal(hud.querySelector(".session-warning-band").hidden, true);
  assert.equal(hud.querySelector(".session-prompt__text").textContent, SESSION_COPY.level3SilentPrompt);

  // level thật thắng chuỗi dự phòng
  const l2 = createB6HudRenderer({ ...base, level: 2, contextText: "CPR · Cấp 3 · Đuối nước" });
  assert.equal(l2.hud.getAttribute("data-level"), "2");
  assert.ok(l2.hud.querySelector(".rate-gauge"));
});

test("L3 chạy trọn luồng fake vision: không gợi ý, không BPM, không ✓, không âm thanh huấn luyện", async (t) => {
  const audio = installAudioSpy(t);
  const { root, feed } = await startLive(t, {
    route: "b6-cpr", module: "cpr", variant: "duoi-nuoc", cap: 3,
  });
  const seen = new Set();
  const inspect = () => {
    const hud = root.querySelector(".practice");
    seen.add(hud.getAttribute("data-screen-state"));
    assert.equal(hud.getAttribute("data-level"), "3");
    const text = hud.textContent;
    for (const cue of L3_FORBIDDEN_TEXT) {
      assert.equal(text.includes(cue), false, `lộ gợi ý "${cue}": ${text}`);
    }
    const ring = hud.querySelector(".practice-ring");
    if (ring && !ring.hidden) {
      assert.equal(ring.getAttribute("data-tempo"), "off");
      assert.equal(ring.textContent, "");
    }
    assert.equal(hud.querySelector(".practice__prompt-glyph"), null);
    assert.equal(hud.querySelector(".practice__step").hidden, true);
    assert.equal(hud.querySelector(".practice__caption").hidden, true);
    assert.equal(hud.querySelector(".practice-band").hidden, true);
    assert.equal(hud.querySelector(".practice__progress").getAttribute("aria-hidden"), "true");
    assert.equal(hud.querySelectorAll('.session-progress__seg[data-state="todo"]').length, 5);
  };

  feed(45, {}, inspect); // 4 bước tự xác nhận
  feed(3, zoneFrame("ok", 112), inspect);
  feed(5, zoneFrame("slow", 82), inspect);
  feed(5, zoneFrame("fast", 138), inspect);
  feed(2, zoneFrame("ok", 112, 6, { hands_on_chest: false }), inspect);
  feed(2, zoneFrame("ok", 112, 31), inspect); // sang pha thổi

  assert.ok(seen.has("buoc-tu-xac-nhan"));
  assert.ok(seen.has("thoi-hoi"));
  assert.equal(seen.has("cham") || seen.has("nhanh") || seen.has("dung-nhip"), false);
  assert.deepEqual(audio.spoken, []);
  assert.equal(audio.beeps.length, 0);
});

test("L3 giữ an toàn: lỗi nguy hiểm phủ đỏ + đọc lệnh (cả lần hai), 'Đã sửa' bị ẩn", async (t) => {
  const audio = installAudioSpy(t);
  const { root, feed } = await startLive(t, {
    route: "b6-cpr", module: "cpr", variant: "duoi-nuoc", cap: 3,
  });
  feed(45, {});
  const lifted = { signals: { doll_lifted: true } };
  const safe = zoneFrame("ok", 112, 5, { doll_lifted: false });
  for (let round = 0; round < 2; round += 1) {
    feed(1, lifted);
    assert.equal(root.querySelector(".practice__fatal").hidden, false);
    feed(1.4, safe);
    const hud = root.querySelector(".practice");
    assert.equal(hud.querySelector(".practice__fatal").hidden, true);
    assert.equal(hud.querySelector(".practice__prompt-glyph"), null);
    assert.equal(hud.textContent.includes("Tiếp tục ép tim"), false);
    feed(2, safe);
  }
  assert.deepEqual(audio.spoken, [SESSION_COPY.dangerLiftCommand, SESSION_COPY.dangerLiftCommand]);
  assert.equal(audio.beeps.length, 0);
});

test("L3 giữ an toàn: mất khung vẫn hiện và đọc", async (t) => {
  const audio = installAudioSpy(t);
  const { root, feed } = await startLive(t, {
    route: "b6-cpr", module: "cpr", variant: "duoi-nuoc", cap: 3,
  });
  feed(1, {});
  feed(4, { person_found: false });
  assert.ok(root.textContent.includes(SESSION_COPY.outOfFramePrompt));
  assert.deepEqual(audio.spoken, [SESSION_COPY.outOfFramePrompt]);
});

test("audio: Cấp 3 chặn nhịp và lời nhắc, vẫn đọc cảnh báo máy nóng", () => {
  const said = [];
  const timers = [];
  const audio = createSessionAudio({
    speechSynth: { speak: (u) => said.push(u.text), cancel() {}, getVoices: () => [] },
    SpeechUtteranceClass: null,
    setIntervalFn: (fn) => timers.push(fn),
    clearIntervalFn() {},
  });
  audio.syncState(
    { level: 3, stateKey: "cham", status: "warn", metronomeActive: true, speechText: "Ép nhanh hơn", warning: { code: "slow" } },
    0
  );
  audio.syncState(
    { level: 3, stateKey: "cham", status: "warn", metronomeActive: true, speechText: "Ép nhanh hơn", warning: { code: "slow" } },
    9000
  );
  audio.syncState({ level: 3, stateKey: "da-sua", status: "resolved", speechText: "Tốt. Tiếp tục ép tim" }, 9100);
  assert.deepEqual(said, []);
  assert.equal(timers.length, 0);
  audio.syncState(
    { level: 3, stateKey: "may-nong", status: "warn", metronomeActive: false, speechText: SESSION_COPY.thermalPrompt, warning: { code: "thermal" } },
    20000
  );
  assert.deepEqual(said, [SESSION_COPY.thermalPrompt]);
  audio.destroy();
});

test("đối chứng Cấp 2: cùng spy vẫn ghi nhận âm thanh huấn luyện", async (t) => {
  const audio = installAudioSpy(t);
  const { root, feed } = await startLive(t, {
    route: "b6-cpr", module: "cpr", variant: "duoi-nuoc", cap: 2,
  });
  feed(45, {});
  feed(2, zoneFrame("ok", 112));
  const ring = root.querySelector(".practice-ring");
  assert.equal(ring.hidden, false);
  assert.equal(ring.getAttribute("data-tempo"), "engine");
  assert.equal(ring.textContent, "112lần/phút");
  assert.equal(ring.getAttribute("data-zone"), "ok");
  assert.ok(audio.spoken.length > 0);
  assert.ok(audio.beeps.length > 0);
});

test("C05 tạm dừng tay ở Cấp 3: Tiếp tục (primary) + Kết thúc (secondary), Tiếp tục chạy tiếp cùng lượt", async (t) => {
  installAudioSpy(t);
  const { root, store, feed } = await startLive(t, {
    route: "b6-cpr", module: "cpr", variant: "duoi-nuoc", cap: 3,
  });
  feed(2, {});
  root.querySelector(".practice__pause-btn").click();
  const resume = root.querySelector('.practice__actions [data-action="resume-manual"]');
  const end = root.querySelector('.practice__actions [data-action="end"]');
  assert.equal(resume.textContent, "Tiếp tục");
  assert.equal(end.textContent, "Kết thúc");
  assert.ok(resume.classList.contains("btn--primary"));
  assert.ok(end.classList.contains("btn--secondary"));
  resume.click();
  assert.equal(root.querySelector('.practice__actions [data-action="resume-manual"]'), null);
  assert.equal(store.getResults().length, 0);
});

test("C11 Cầm máu: đếm xuôi tnum, không hiện mốc giữ ép (chờ MED-01)", async (t) => {
  installAudioSpy(t);
  // Cầm máu không dùng camera (04/12): đồng hồ phiên tập chạy theo setInterval/Date.
  t.mock.timers.enable({ apis: ["setInterval", "Date"] });
  const live = { root: await startLiveBleed(t) };
  stepTimers(t, 45000);
  const coach = live.root.querySelector('.practice[data-state="hold"] .practice__coach');
  assert.ok(coach, "đang ở bước giữ ép");
  const timer = coach.querySelector('.practice__caption[role="timer"]');
  assert.match(timer.textContent, /^\d+:\d\d$/);
  assert.ok(timer.classList.contains("tnum"));
  assert.match(coach.querySelector(".practice__step").textContent, /giữ ép/i);
  assert.equal(coach.querySelector(".practice-ring"), null);
  assert.equal(coach.textContent.includes("1:00"), false);

  const still = createB6HudRenderer(getGoi4Fixture("b6-cam-mau", "dang-giu"));
  assert.equal(still.hud.querySelector(".rate-gauge__unit").textContent, "giữ ép");
  assert.equal(still.hud.textContent.includes("1:00"), false);
});

// Đồng hồ giả của Node chỉ dời Date.now tới cuối mỗi lần tick: tick từng 50 ms để mỗi nhịp đồng hồ
// phiên tập (Cầm máu, ~15 nhịp/giây) thấy thời gian trôi đúng.
function stepTimers(t, ms) {
  for (let i = 0; i < ms; i += 50) t.mock.timers.tick(50);
}
