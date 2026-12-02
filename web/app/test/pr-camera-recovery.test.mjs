import test from "node:test";
import assert from "node:assert/strict";
import { installDomShim } from "./dom-shim.js";
import b4Screen from "../js/screens/goi3/b4-can-chinh.js";
import { createSessionAudio } from "../js/session/audio.js";

test("B4 camera startup failure after prior grant renders Retry and Back recovery", async (t) => {
  const previousNavigator = Object.getOwnPropertyDescriptor(globalThis, "navigator");
  const previousDocument = Object.getOwnPropertyDescriptor(globalThis, "document");
  Object.defineProperty(globalThis, "navigator", {
    configurable: true,
    value: { mediaDevices: { getUserMedia: async () => { throw Object.assign(new Error("device unavailable"), { name: "NotReadableError" }); } } },
  });
  const doc = installDomShim();
  let permission = "granted";
  let backCount = 0;
  const screen = await b4Screen.render({
    params: { module: "cam-mau", cap: 1 },
    store: {
      getProfile: () => ({ cameraPermission: permission }),
      async updateProfile(patch) { permission = patch.cameraPermission; },
      getActiveVision: () => null,
    },
    go() {},
    back() { backCount += 1; },
  });
  await new Promise((resolve) => setTimeout(resolve, 0));
  assert.match(screen.textContent, /Camera chưa khả dụng/);
  assert.ok(screen.querySelectorAll("button").some((node) => node.textContent.includes("Thử lại")));
  assert.ok(screen.querySelectorAll("button").some((node) => node.textContent.includes("Quay lại")));
  assert.equal(permission, "granted");
  t.after(() => {
    screen.destroy?.();
    if (previousNavigator) Object.defineProperty(globalThis, "navigator", previousNavigator);
    else delete globalThis.navigator;
    if (previousDocument) Object.defineProperty(globalThis, "document", previousDocument);
    else delete globalThis.document;
  });
});

test("audio failure signal exposes non-blocking fallback state", (t) => {
  let queued;
  const audio = createSessionAudio({
    speechSynth: { speak(utterance) { queued = utterance; } },
    SpeechUtteranceClass: null,
  });
  t.after(() => audio.destroy());
  assert.equal(audio.hasUnavailableOutput(), false);
  audio.speak("Đang đo");
  queued.onerror({ error: "audio-hardware" });
  assert.equal(audio.hasUnavailableOutput(), true);
});

