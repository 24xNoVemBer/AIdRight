import test from "node:test";
import assert from "node:assert/strict";
import { createSessionAudio } from "../js/session/audio.js";
import { createRouter } from "../js/core/router.js";
import { createStorage } from "../js/core/storage.js";
import { createStore } from "../js/core/store.js";
import { installDomShim } from "./dom-shim.js";

test("speech stays inactive before playback and reports an actual start failure", () => {
  let queued;
  let failures = 0;
  const audio = createSessionAudio({
    speechSynth: { speak(utterance) { queued = utterance; } },
    SpeechUtteranceClass: null,
    onUnavailable: () => { failures += 1; },
  });
  audio.speak("Bắt đầu ép");
  assert.equal(audio.isSpeaking(), false);
  assert.deepEqual(audio.getSpokenHistory(), []);
  queued.onerror({ error: "audio-hardware" });
  assert.equal(audio.isSpeaking(), false);
  assert.equal(audio.speak("Đang đo"), false);
  assert.equal(failures, 1);
  audio.destroy();
});

test("WebAudio resume failure leaves metronome inactive without fake beats", async (t) => {
  let failures = 0;
  const audio = createSessionAudio({
    AudioContextClass: class {
      state = "suspended";
      async resume() { throw new Error("Audio device unavailable"); }
      createOscillator() { throw new Error("Must not schedule a suspended oscillator"); }
      createGain() {}
    },
    onUnavailable: () => { failures += 1; },
  });
  t.after(() => audio.destroy());
  audio.syncState({ level: 1, metronomeActive: true });
  assert.equal(audio.isMetronomeRunning(), false);
  await new Promise((resolve) => setTimeout(resolve, 0));
  assert.equal(audio.getBeatCount(), 0);
  assert.equal(failures, 1);
});

for (const cap of [2, 3]) {
  test(`B6 Cấp ${cap} preserves the level's HUD and controls after an audio failure`, async (t) => {
    let attempts = 0;
    const descriptor = Object.getOwnPropertyDescriptor(globalThis, "speechSynthesis");
    Object.defineProperty(globalThis, "speechSynthesis", {
      configurable: true,
      value: {
        speak(utterance) {
          attempts += 1;
          utterance.onerror({ error: "not-allowed" });
        },
        cancel() {},
      },
    });
    const doc = installDomShim();
    const root = doc.createElement("div");
    const store = createStore({ storage: createStorage({ indexedDB: null, localStorage: null }) });
    const router = createRouter({ root, store, doc, win: { location: { search: "", hash: "" } } });
    t.after(() => {
      router.stop();
      if (descriptor) Object.defineProperty(globalThis, "speechSynthesis", descriptor);
      else delete globalThis.speechSynthesis;
    });
    let emit;
    store.setActiveVision({
      video: doc.createElement("video"),
      setFrameHandler(handler) { emit = handler; },
      stop() {},
    });
    await store.updateSettings({ metronomeEnabled: false });
    await store.setProgress("cpr", "nguoi-lon", cap - 1, { state: "done", pct: 100 });
    await router.go("b6-cpr", { module: "cpr", variant: "nguoi-lon", cap });

    if (cap === 3) {
      assert.equal(attempts, 0);
      assert.doesNotMatch(root.textContent, /Không phát được lời nhắc/);
      assert.doesNotMatch(root.textContent, /Bắt đầu ép|lần\/phút/);
      emit({ t: 0, person_found: true, signals: { doll_lifted: true } });
      assert.ok(root.querySelector('[data-screen-state="loi-nguy-hiem"]'));
      assert.equal(attempts, 1);
      for (let i = 1; i < 60; i += 1) {
        emit({ t: i / 15, person_found: true, signals: { doll_lifted: false } });
      }
      assert.doesNotMatch(root.textContent, /Bắt đầu ép|lần\/phút|Đã sửa/);
    } else {
      const prompt = root.querySelector(".practice__prompt");
      assert.ok(prompt?.textContent.trim());
      assert.equal(attempts, 1);
    }
    assert.equal(root.querySelector(".practice__notice").textContent, "Không phát được lời nhắc");
    root.querySelector(".practice__pause-btn").click();
    assert.equal(root.querySelector(".practice").getAttribute("data-state"), "paused");
    assert.match(root.querySelector(".practice__prompt").textContent, /Tạm dừng/);
    assert.equal(attempts, 1);
    assert.deepEqual(store.getResults(), []);
  });
}
