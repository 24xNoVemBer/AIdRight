import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { createSessionAudio } from "../js/session/audio.js";
import { VOICE_CLIP_SLUGS, voiceClipUrl } from "../js/session/voice-clips.js";
import { SESSION_COPY } from "../js/session/steps.js";

function fakeAudioClass({ failUrls = [] } = {}) {
  const made = [];
  class FakeAudio {
    constructor(url) { this.url = url; this.paused = true; made.push(this); }
    play() {
      if (failUrls.some((u) => this.url.endsWith(u))) return Promise.reject(new Error("blocked"));
      this.paused = false;
      return Promise.resolve();
    }
    pause() { this.paused = true; }
    end() { this.onended?.(); }
  }
  return { FakeAudio, made };
}

function fakeSynth() {
  const spoken = [];
  return {
    spoken,
    synth: { speak: (u) => { spoken.push(u.text); u.onstart?.(); }, cancel() {}, getVoices: () => [] },
    Utterance: class { constructor(text) { this.text = text; } },
  };
}

test("mọi clip trong bảng có file mp3 và khớp nguyên văn SESSION_COPY", () => {
  for (const slug of VOICE_CLIP_SLUGS) {
    assert.ok(existsSync(fileURLToPath(new URL(`../audio/vi/${slug}.mp3`, import.meta.url))), slug);
  }
  for (const key of ["cprMeasuringPrompt", "cprSlowPrompt", "cprFastPrompt", "cprHandsOffPrompt", "outOfFramePrompt", "thermalPrompt", "dangerLiftCommand"]) {
    assert.ok(voiceClipUrl(SESSION_COPY[key]), key);
  }
  assert.equal(voiceClipUrl("Câu chưa thu"), null);
});

test("có clip thì phát mp3, không gọi speechSynthesis; câu chưa thu vẫn dùng giọng máy", () => {
  const { FakeAudio, made } = fakeAudioClass();
  const { synth, Utterance, spoken } = fakeSynth();
  const audio = createSessionAudio({ AudioElementClass: FakeAudio, speechSynth: synth, SpeechUtteranceClass: Utterance, AudioContextClass: null });
  assert.equal(audio.speak(SESSION_COPY.cprSlowPrompt), true);
  assert.equal(made.length, 1);
  assert.match(made[0].url, /audio\/vi\/cpr-ep-nhanh-hon\.mp3$/);
  assert.equal(audio.isSpeaking(), true);
  assert.deepEqual(spoken, []);
  made[0].end();
  assert.equal(audio.isSpeaking(), false);
  audio.speak("Câu chưa thu");
  assert.deepEqual(spoken, ["Câu chưa thu"]);
  audio.destroy();
});

test("câu mới không cắt clip đang phát, chỉ giữ tối đa một câu chờ (câu mới nhất)", () => {
  const { FakeAudio, made } = fakeAudioClass();
  const { synth, Utterance } = fakeSynth();
  const audio = createSessionAudio({ AudioElementClass: FakeAudio, speechSynth: synth, SpeechUtteranceClass: Utterance, AudioContextClass: null });
  audio.speak(SESSION_COPY.cprMeasuringPrompt);
  audio.speak(SESSION_COPY.cprSlowPrompt);
  audio.speak(SESSION_COPY.cprFastPrompt);
  assert.equal(made.length, 1);
  assert.equal(made[0].paused, false);
  made[0].end();
  assert.equal(made.length, 2);
  assert.match(made[1].url, /cpr-ep-cham-hon\.mp3$/);
  made[1].end();
  assert.equal(made.length, 2);
  assert.equal(audio.isSpeaking(), false);
  audio.destroy();
});

test("lỗi nguy hiểm cắt clip đang phát; clip lỗi thì lùi về giọng máy", async () => {
  const { FakeAudio, made } = fakeAudioClass({ failUrls: ["mat-khung.mp3"] });
  const { synth, Utterance, spoken } = fakeSynth();
  const audio = createSessionAudio({ AudioElementClass: FakeAudio, speechSynth: synth, SpeechUtteranceClass: Utterance, AudioContextClass: null });
  audio.speak(SESSION_COPY.cprMeasuringPrompt);
  audio.speak(SESSION_COPY.dangerLiftCommand, { priority: true });
  assert.equal(made[0].paused, true);
  assert.match(made[1].url, /nguy-hiem-dat-nan-nhan-nam\.mp3$/);
  made[1].end();
  audio.speak(SESSION_COPY.outOfFramePrompt);
  await new Promise((r) => setImmediate(r));
  assert.deepEqual(spoken, [SESSION_COPY.outOfFramePrompt]);
  audio.destroy();
});
