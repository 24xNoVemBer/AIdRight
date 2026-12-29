import test from "node:test";
import assert from "node:assert/strict";
import { createSessionAudio } from "../js/session/audio.js";
import { getSharedAudioContext, installAudioUnlock } from "../js/session/audio-context.js";

const settle = (ms = 0) => new Promise((resolve) => setTimeout(resolve, ms));

/** AudioContext giả theo luật iPhone: chỉ resume() được trong lúc người dùng chạm. */
function iosAudio() {
  const env = { gesture: false, contexts: [], started: [] };
  env.AudioContext = class {
    constructor() { this.state = "suspended"; this.destination = {}; this.currentTime = 0; env.contexts.push(this); }
    resume() {
      if (!env.gesture) return new Promise(() => {}); // iPhone để treo, không báo lỗi
      this.state = "running";
      return Promise.resolve();
    }
    close() { this.state = "closed"; return Promise.resolve(); }
    async decodeAudioData(data) { return { duration: 0.05, url: data.url }; }
    createGain() { return { gain: { value: 1 }, connect() {} }; }
    createBufferSource() {
      const source = { connect() {}, start() { env.started.push(source); }, stop() { source.stopped = true; } };
      return source;
    }
  };
  return env;
}

function useGlobals(t, values) {
  for (const [key, value] of Object.entries(values)) {
    const old = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, { configurable: true, writable: true, value });
    t.after(() => (old ? Object.defineProperty(globalThis, key, old) : delete globalThis[key]));
  }
}

function setup(t) {
  const env = iosAudio();
  const elements = [];
  const spoken = [];
  useGlobals(t, {
    AudioContext: env.AudioContext,
    fetch: async (url) => ({ ok: true, arrayBuffer: async () => ({ url: String(url) }) }),
    // Safari chặn <audio>: không có Range/206 hoặc phát ngoài lúc chạm
    Audio: class { constructor(url) { elements.push(url); } play() { return Promise.reject(new Error("NotAllowedError")); } pause() {} },
    speechSynthesis: { speak: (u) => { spoken.push(u.text); u.onerror?.({ error: "not-allowed" }); }, cancel() {}, getVoices: () => [] },
    SpeechSynthesisUtterance: class { constructor(text) { this.text = text; } },
  });
  const listeners = {};
  const doc = {
    addEventListener: (type, fn) => { listeners[type] = fn; },
    removeEventListener: (type) => { delete listeners[type]; },
  };
  const uninstall = installAudioUnlock(doc);
  t.after(uninstall);
  const tap = () => { env.gesture = true; listeners.click(); env.gesture = false; };
  return { env, elements, spoken, tap };
}

test("chạm một lần trước phiên là đủ: clip phát qua AudioContext chung, không đụng <audio>", async (t) => {
  const { env, elements, spoken, tap } = setup(t);
  tap();
  const audio = createSessionAudio();
  t.after(() => audio.destroy());
  assert.equal(audio.speak("Đặt tay đúng chỗ"), true);
  await settle(5);
  assert.equal(env.contexts.length, 1);
  assert.equal(env.started.length, 1);
  assert.match(env.started[0].buffer.url, /cpr-dat-tay-dung-cho\.mp3$/);
  assert.equal(audio.isSpeaking(), true);
  env.started[0].onended();
  assert.equal(audio.isSpeaking(), false);
  assert.deepEqual([elements, spoken], [[], []]);
});

test("hết phiên không đóng AudioContext chung, phiên sau vẫn có tiếng dù không chạm lại", async (t) => {
  const { env, tap } = setup(t);
  tap();
  createSessionAudio().destroy();
  assert.equal(getSharedAudioContext().state, "running");
  const second = createSessionAudio();
  t.after(() => second.destroy());
  second.speak("Tốt, giữ nhịp");
  await settle(5);
  assert.equal(env.contexts.length, 1);
  assert.equal(env.started.length, 1);
});

test("câu đầu bị chặn thì sau một lần chạm, câu đó và câu khác phát lại được", async (t) => {
  const { env, tap } = setup(t);
  const audio = createSessionAudio({ repeatCooldownMs: 0 });
  t.after(() => audio.destroy());
  audio.speak("Ép nhanh hơn");
  await settle(600);
  assert.equal(env.started.length, 0);
  assert.equal(audio.isSpeaking(), false);
  tap();
  audio.speak("Ép nhanh hơn");
  await settle(5);
  assert.equal(env.started.length, 1);
});

test("lỗi nguy hiểm cắt clip đang phát; tắt nhịp vẫn mở khoá được giọng nhắc", async (t) => {
  const { env } = setup(t);
  const audio = createSessionAudio({ metronomeEnabled: false });
  t.after(() => audio.destroy());
  env.gesture = true;
  audio.unlock();
  env.gesture = false;
  audio.speak("Bắt đầu ép");
  await settle(5);
  audio.speak("Đặt nạn nhân nằm xuống!", { priority: true });
  await settle(5);
  assert.equal(env.started[0].stopped, true);
  assert.match(env.started[1].buffer.url, /nguy-hiem-dat-nan-nhan-nam\.mp3$/);
});

test("đang tập thì khai báo phiên âm thanh playback, xong trả về auto", (t) => {
  setup(t);
  const audioSession = { type: "auto" };
  useGlobals(t, { navigator: { audioSession } });
  const audio = createSessionAudio();
  assert.equal(audioSession.type, "playback");
  audio.destroy();
  assert.equal(audioSession.type, "auto");
});
