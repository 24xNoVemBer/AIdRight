/**
 * Bộ điều phối âm thanh phiên tập B6:
 * 1. Tiếng bíp giữ nhịp 110 lần/phút bằng WebAudio (tự nhỏ lại khi đang đọc lời nhắc, tắt khi thổi / tạm dừng / lỗi).
 * 2. Đọc lời nhắc đúng nguyên văn chữ trên màn hình: ưu tiên giọng thu sẵn (voice-clips.js),
 *    câu chưa thu hoặc clip lỗi thì dùng speechSynthesis (ưu tiên giọng vi-VN).
 * 3. Báo trạng thái đang đọc thoại để HUD B6 đồng bộ aria-live="off" tránh trình đọc màn hình đọc đè.
 *
 * An toàn tuyệt đối khi chạy trong môi trường Node (không có window / AudioContext / speechSynthesis).
 */

import { voiceClipUrl } from "./voice-clips.js";

const METRONOME_BPM = 110;
const METRONOME_INTERVAL_MS = Math.round((60 * 1000) / METRONOME_BPM);

// Cấp 3 chỉ còn âm thanh an toàn / vòng đời: lỗi nguy hiểm và các trạng thái này
const L3_AUDIBLE_STATES = new Set(["mat-khung", "da-dung", "gian-doan", "may-nong"]);

function resolveAudioContextClass(customClass) {
  if (typeof customClass === "function") {
    return customClass;
  }
  if (typeof globalThis.AudioContext === "function") {
    return globalThis.AudioContext;
  }
  if (typeof globalThis.webkitAudioContext === "function") {
    return globalThis.webkitAudioContext;
  }
  return null;
}

function pickVietnameseVoice(synth) {
  if (!synth || typeof synth.getVoices !== "function") {
    return null;
  }
  try {
    const voices = synth.getVoices() || [];
    const exactViVn = voices.find(
      (v) => v && typeof v.lang === "string" && v.lang.toLowerCase() === "vi-vn"
    );
    if (exactViVn) {
      return exactViVn;
    }
    return (
      voices.find(
        (v) => v && typeof v.lang === "string" && v.lang.toLowerCase().startsWith("vi")
      ) || null
    );
  } catch {
    return null;
  }
}

/**
 * Khởi tạo bộ điều khiển âm thanh cho phiên tập B6.
 * @param {{
 *   metronomeEnabled?: boolean,
 *   voiceVolume?: number,
 *   rateWarnDelayMs?: number,
 *   repeatCooldownMs?: number,
 *   onSpeakingChange?: (speaking: boolean) => void,
 *   onUnavailable?: () => void,
 *   AudioContextClass?: any,
 *   speechSynth?: any,
 *   SpeechUtteranceClass?: any,
 *   AudioElementClass?: any,
 *   clipUrlFn?: (text: string) => string | null,
 *   setIntervalFn?: typeof setInterval,
 *   clearIntervalFn?: typeof clearInterval,
 *   nowFn?: () => number
 * }} [options]
 */
export function createSessionAudio(options = {}) {
  let metronomeEnabled = options.metronomeEnabled !== false;
  let voiceVolume =
    typeof options.voiceVolume === "number"
      ? Math.max(0, Math.min(100, options.voiceVolume))
      : 80;

  const rateWarnDelayMs =
    typeof options.rateWarnDelayMs === "number" ? options.rateWarnDelayMs : 3000;
  const repeatCooldownMs =
    typeof options.repeatCooldownMs === "number" ? options.repeatCooldownMs : 10000;
  const onSpeakingChange =
    typeof options.onSpeakingChange === "function" ? options.onSpeakingChange : null;

  const AudioCtx = resolveAudioContextClass(options.AudioContextClass);
  const synth =
    options.speechSynth !== undefined
      ? options.speechSynth
      : typeof globalThis.speechSynthesis !== "undefined"
        ? globalThis.speechSynthesis
        : null;
  const UtteranceCtor =
    options.SpeechUtteranceClass !== undefined
      ? options.SpeechUtteranceClass
      : typeof globalThis.SpeechSynthesisUtterance === "function"
        ? globalThis.SpeechSynthesisUtterance
        : null;

  // Giọng thu sẵn: chỉ dùng khi có HTMLAudioElement (trình duyệt). Node/test không có Audio thì đi speechSynthesis.
  const AudioElementCtor =
    options.AudioElementClass !== undefined
      ? options.AudioElementClass
      : typeof globalThis.Audio === "function"
        ? globalThis.Audio
        : null;
  const clipUrlFn = typeof options.clipUrlFn === "function" ? options.clipUrlFn : voiceClipUrl;

  const setTimer = options.setIntervalFn || globalThis.setInterval;
  const clearTimer = options.clearIntervalFn || globalThis.clearInterval;
  const nowFn = options.nowFn || (() => Date.now());

  let audioCtx = null;
  let resumePending = false;
  let metronomeTimer = null;
  let metronomeRunning = false;
  let metronomeUnavailable = false;
  let speechUnavailable = false;
  let activeUtterance = null;
  let activeClip = null;
  const clipQueue = [];
  const failedClipUrls = new Set();
  let speaking = false;
  let destroyed = false;
  let beatCount = 0;
  const spokenHistory = [];

  let lastSpokenText = "";
  let lastSpokenAtMs = -Infinity;
  let lastStateIdentity = "";
  let rateWarnCode = null;
  let rateWarnSinceMs = null;

  function setSpeaking(nextVal) {
    const normalized = Boolean(nextVal);
    if (speaking !== normalized) {
      speaking = normalized;
      if (onSpeakingChange) {
        try {
          onSpeakingChange(speaking);
        } catch {
          // Bỏ qua lỗi callback ngoài
        }
      }
    }
  }

  function ensureAudioContext() {
    if (destroyed || !AudioCtx) {
      return null;
    }
    if (!audioCtx) {
      try {
        audioCtx = new AudioCtx();
      } catch {
        audioCtx = null;
      }
    }
    return audioCtx;
  }

  function reportMetronomeUnavailable() {
    if (!destroyed && !metronomeUnavailable) {
      metronomeUnavailable = true;
      stopMetronome();
      options.onUnavailable?.();
    }
  }

  function tryResume(ctx, onFailure) {
    if (resumePending) {
      return;
    }
    try {
      resumePending = true;
      Promise.resolve(ctx.resume()).then(
        () => { resumePending = false; },
        () => {
          resumePending = false;
          onFailure();
        }
      );
    } catch {
      resumePending = false;
      onFailure();
    }
  }

  function triggerBeep() {
    if (destroyed || metronomeUnavailable || !metronomeEnabled || voiceVolume <= 0) {
      return false;
    }
    const ctx = ensureAudioContext();
    if (!ctx || ctx.state === "closed" || typeof ctx.createOscillator !== "function" || typeof ctx.createGain !== "function") {
      reportMetronomeUnavailable();
      return false;
    }
    if (ctx.state === "suspended" || ctx.state === "interrupted") {
      tryResume(ctx, reportMetronomeUnavailable);
      return false;
    }
    try {
      const t0 = typeof ctx.currentTime === "number" ? ctx.currentTime : 0;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      // Nhỏ tiếng bíp xuống còn 25% khi đang đọc lời nhắc (spec mục Luật hành vi v2)
      const baseGain = (voiceVolume / 100) * 0.22;
      const effectiveGain = speaking ? baseGain * 0.25 : baseGain;

      osc.type = "triangle";
      osc.frequency.setValueAtTime(880, t0);

      if (gain.gain && typeof gain.gain.setValueAtTime === "function") {
        gain.gain.setValueAtTime(0.0001, t0);
        if (typeof gain.gain.linearRampToValueAtTime === "function") {
          gain.gain.linearRampToValueAtTime(Math.max(0.001, effectiveGain), t0 + 0.006);
        }
        if (typeof gain.gain.exponentialRampToValueAtTime === "function") {
          gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.055);
        }
      }

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + 0.06);
      beatCount += 1;
      return true;
    } catch {
      reportMetronomeUnavailable();
      return false;
    }
  }

  function startMetronome() {
    if (destroyed || metronomeUnavailable || !metronomeEnabled || voiceVolume <= 0 || metronomeTimer !== null) {
      return;
    }
    metronomeRunning = triggerBeep();
    if (!metronomeUnavailable && typeof setTimer === "function") {
      metronomeTimer = setTimer(() => {
        metronomeRunning = triggerBeep();
      }, METRONOME_INTERVAL_MS);
    }
  }

  function stopMetronome() {
    metronomeRunning = false;
    if (metronomeTimer !== null && typeof clearTimer === "function") {
      clearTimer(metronomeTimer);
      metronomeTimer = null;
    }
  }

  function speak(text, { priority = false, atMs = nowFn() } = {}) {
    const clean = String(text || "").trim();
    if (destroyed || !clean || voiceVolume <= 0) {
      return false;
    }

    if (
      !priority &&
      clean === lastSpokenText &&
      atMs - lastSpokenAtMs < repeatCooldownMs
    ) {
      return false;
    }

    const clipUrl = AudioElementCtor ? clipUrlFn(clean) : null;
    if (clipUrl && !failedClipUrls.has(clipUrl)) {
      lastSpokenText = clean;
      lastSpokenAtMs = atMs;
      if (priority) {
        stopClips();
        cancelSynth();
      }
      enqueueClip({ text: clean, url: clipUrl, priority, atMs });
      return true;
    }

    if (speechUnavailable) {
      return false;
    }
    lastSpokenText = clean;
    lastSpokenAtMs = atMs;
    if (priority) {
      stopClips();
    }
    return speakWithSynth(clean, { priority, atMs });
  }

  /**
   * Chính sách khi có câu mới (không ưu tiên) trong lúc một clip đang phát.
   * Câu ưu tiên (lỗi nguy hiểm) đã được speak() dừng mọi thứ trước khi gọi tới đây.
   * @param {{ text: string, url: string, priority: boolean, atMs: number }} item
   */
  function enqueueClip(item) {
    // Không cắt câu đang phát; chỉ giữ tối đa MỘT câu chờ — câu mới thay câu chờ đã cũ.
    clipQueue.length = 0;
    clipQueue.push(item);
    if (!activeClip) {
      playNextClip();
    }
  }

  function playNextClip() {
    const item = clipQueue.shift();
    if (!item || destroyed) {
      setSpeaking(false);
      return;
    }
    let el;
    try {
      el = new AudioElementCtor(item.url);
      el.volume = Math.max(0, Math.min(1, voiceVolume / 100));
    } catch {
      fallbackFromClip(item);
      return;
    }
    activeClip = el;
    let settled = false;
    const finish = (failed) => {
      if (settled || activeClip !== el) return;
      settled = true;
      activeClip = null;
      if (failed) {
        fallbackFromClip(item);
      } else if (clipQueue.length) {
        playNextClip();
      } else {
        setSpeaking(false);
      }
    };
    el.onended = () => finish(false);
    el.onerror = () => finish(true);
    spokenHistory.push({ text: item.text, atMs: item.atMs, priority: item.priority, source: "clip" });
    setSpeaking(true);
    try {
      const played = el.play();
      if (played && typeof played.catch === "function") {
        played.catch(() => finish(true));
      }
    } catch {
      finish(true);
    }
  }

  /** Clip lỗi (thiếu file, bị chặn tự phát...): đọc câu đó bằng giọng máy, không phát lại clip lỗi. */
  function fallbackFromClip(item) {
    failedClipUrls.add(item.url);
    if (!speechUnavailable) {
      speakWithSynth(item.text, { priority: item.priority, atMs: item.atMs });
    }
    if (clipQueue.length) {
      playNextClip();
    } else if (!activeUtterance) {
      setSpeaking(false);
    }
  }

  function stopClips() {
    clipQueue.length = 0;
    const el = activeClip;
    activeClip = null;
    if (el) {
      try {
        el.onended = null;
        el.onerror = null;
        el.pause();
      } catch {
        // ignore
      }
    }
  }

  function cancelSynth() {
    if (synth && typeof synth.cancel === "function") {
      try {
        synth.cancel();
      } catch {
        // ignore
      }
    }
  }

  function speakWithSynth(clean, { priority = false, atMs = nowFn() } = {}) {
    if (!synth || typeof synth.speak !== "function") {
      reportSpeechUnavailable();
      return false;
    }

    try {
      if (priority && typeof synth.cancel === "function") {
        synth.cancel();
      }

      const utter = UtteranceCtor ? new UtteranceCtor(clean) : { text: clean };
      utter.lang = "vi-VN";
      utter.volume = Math.max(0, Math.min(1, voiceVolume / 100));
      utter.rate = 1.0;

      const viVoice = pickVietnameseVoice(synth);
      if (viVoice) {
        utter.voice = viVoice;
      }

      utter.onstart = () => {
        if (!destroyed && !speechUnavailable) {
          activeUtterance = utter;
          spokenHistory.push({ text: clean, atMs, priority });
          setSpeaking(true);
        }
      };
      utter.onend = () => {
        if (activeUtterance === utter) {
          activeUtterance = null;
          if (!activeClip) setSpeaking(false);
        }
      };
      utter.onerror = (event) => {
        utter.onend();
        if (event?.error !== "canceled" && event?.error !== "interrupted") {
          reportSpeechUnavailable();
        }
      };

      synth.speak(utter);
      return !speechUnavailable;
    } catch {
      reportSpeechUnavailable();
      return false;
    }
  }

  function reportSpeechUnavailable() {
    if (!destroyed && !speechUnavailable) {
      speechUnavailable = true;
      activeUtterance = null;
      setSpeaking(false);
      options.onUnavailable?.();
    }
  }

  /**
   * Đồng bộ tiếng bíp 110 lần/phút và lời nhắc giọng nói theo trạng thái HUD B6.
   * @param {object} viewState - Trạng thái trả ra từ createSessionEngine().getState()
   * @param {number} [customNowMs]
   */
  function syncState(viewState, customNowMs) {
    if (destroyed || !viewState) {
      return;
    }
    const atMs = typeof customNowMs === "number" ? customNowMs : nowFn();

    // Cấp 3: không nhịp, không lời nhắc huấn luyện (I-OWN-4)
    if (
      viewState.level === 3 &&
      viewState.status !== "danger" &&
      !L3_AUDIBLE_STATES.has(viewState.stateKey)
    ) {
      stopMetronome();
      rateWarnCode = null;
      rateWarnSinceMs = null;
      lastStateIdentity = ""; // lỗi nguy hiểm lặp lại vẫn phải đọc
      return;
    }

    // 1. Điều phối tiếng bíp 110 lần/phút
    if (viewState.metronomeActive && metronomeEnabled) {
      startMetronome();
    } else {
      stopMetronome();
    }

    // 2. Điều phối đọc lời nhắc (đúng chữ hiển thị trên màn hình)
    const speechText = String(viewState.speechText || "").trim();
    if (!speechText) {
      rateWarnCode = null;
      rateWarnSinceMs = null;
      return;
    }

    // Lỗi nguy hiểm đọc ngay lập tức với độ ưu tiên cao nhất
    if (viewState.status === "danger") {
      rateWarnCode = null;
      rateWarnSinceMs = null;
      const dangerIdentity = `danger:${viewState.danger?.code || ""}:${speechText}`;
      if (lastStateIdentity !== dangerIdentity) {
        lastStateIdentity = dangerIdentity;
        speak(speechText, { priority: true, atMs });
      }
      return;
    }

    // Cảnh báo nhịp chậm/nhanh: chỉ đọc khi lệch liên tục >= rateWarnDelayMs (mặc định 3 giây)
    const warnCode = viewState.warning?.code || null;
    if (warnCode === "slow" || warnCode === "fast") {
      if (rateWarnCode !== warnCode) {
        rateWarnCode = warnCode;
        rateWarnSinceMs = atMs;
      }
      if (rateWarnSinceMs !== null && atMs - rateWarnSinceMs >= rateWarnDelayMs) {
        const warnIdentity = `warn:${warnCode}:${speechText}`;
        if (lastStateIdentity !== warnIdentity || atMs - lastSpokenAtMs >= repeatCooldownMs) {
          lastStateIdentity = warnIdentity;
          speak(speechText, { priority: false, atMs });
        }
      }
      return;
    }

    rateWarnCode = null;
    rateWarnSinceMs = null;

    // Các trạng thái khác (bắt đầu bước, đúng nhịp, tay rời ngực, đã sửa, mất khung, máy nóng...)
    const identity = `${viewState.stateKey}:${viewState.step?.id || ""}:${speechText}`;
    if (lastStateIdentity !== identity) {
      lastStateIdentity = identity;
      speak(speechText, { priority: false, atMs });
    }
  }

  function updateSettings(patch = {}) {
    if (patch.metronomeEnabled !== undefined) {
      metronomeEnabled = Boolean(patch.metronomeEnabled);
      if (!metronomeEnabled) {
        stopMetronome();
      }
    }
    if (typeof patch.voiceVolume === "number") {
      voiceVolume = Math.max(0, Math.min(100, patch.voiceVolume));
      if (voiceVolume === 0) {
        stopMetronome();
      }
    }
  }

  function unlock() {
    if (!metronomeEnabled || metronomeUnavailable || voiceVolume <= 0) {
      return;
    }
    const ctx = ensureAudioContext();
    if (ctx?.state === "suspended" || ctx?.state === "interrupted") {
      tryResume(ctx, () => {
        if (metronomeTimer !== null) reportMetronomeUnavailable();
      });
    }
  }

  function destroy() {
    destroyed = true;
    stopMetronome();
    stopClips();
    setSpeaking(false);
    if (synth && typeof synth.cancel === "function") {
      try {
        synth.cancel();
      } catch {
        // ignore
      }
    }
    if (audioCtx && typeof audioCtx.close === "function") {
      try {
        const p = audioCtx.close();
        if (p && typeof p.catch === "function") {
          p.catch(() => {});
        }
      } catch {
        // ignore
      }
    }
    audioCtx = null;
  }

  return {
    bpm: METRONOME_BPM,
    intervalMs: METRONOME_INTERVAL_MS,
    syncState,
    speak,
    triggerBeep,
    startMetronome,
    stopMetronome,
    updateSettings,
    unlock,
    destroy,
    isSpeaking() {
      return speaking;
    },
    isMetronomeRunning() {
      return metronomeRunning;
    },
    getBeatCount() {
      return beatCount;
    },
    hasUnavailableOutput() {
      return metronomeUnavailable || speechUnavailable;
    },
    getSpokenHistory() {
      return [...spokenHistory];
    },
  };
}

export default createSessionAudio;
