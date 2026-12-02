/**
 * Logic căn chỉnh camera B4 (thuần JS, kiểm thử trực tiếp trên Node không cần DOM)
 * và bộ bọc đối tượng `vision` dùng chung để truyền từ B4 -> B5 -> B6 qua `store`.
 *
 * Quy tắc chuyên môn & kỹ thuật (08-goi-3-chuan-bi.md & Figma 80:59, 80:84, 80:109):
 * - Điều kiện CPR: thấy người (`person_found`), thấy vai (`debug.shoulders_visible`), đủ sáng.
 * - Đủ liên tục đúng 2.0 giây (2000 ms) mới khoá vị trí rồi chuyển sang B5; đứt quãng thì đếm lại từ 0.
 * - Câu nhắc sửa tư thế đọc bằng giọng nói (`speechSynthesis`, ưu tiên `vi-VN`) mỗi 6 giây (6000 ms).
 */

export const ALIGN_LOCK_HOLD_MS = 2000;
export const VOICE_REPEAT_INTERVAL_MS = 6000;
export const DEFAULT_MIN_BRIGHTNESS = 42; // Thang độ chói 0..255

const PROP_LABELS = Object.freeze({
  "bup-be": {
    inFrameMet: "Búp bê tập CPR nằm trong khung",
    inFrameUnmet: "Đặt búp bê tập CPR vào khung này",
    frameBox: "Đặt búp bê tập CPR vào khung này",
    lockedBox: "Đã khoá vị trí búp bê tập CPR",
  },
  goi: {
    inFrameMet: "Gối nằm trong khung",
    inFrameUnmet: "Đặt gối vào khung này",
    frameBox: "Đặt gối vào khung này",
    lockedBox: "Đã khoá vị trí gối",
  },
  "thu-bong": {
    inFrameMet: "Thú bông nằm trong khung",
    inFrameUnmet: "Đặt thú bông vào khung này",
    frameBox: "Đặt thú bông vào khung này",
    lockedBox: "Đã khoá vị trí thú bông",
  },
});

export function getCprPropCopy(propId = "goi") {
  return PROP_LABELS[propId] || PROP_LABELS.goi;
}

/**
 * Tính độ sáng trung bình (luminance ITU-R BT.709, 0..255) từ mảng RGBA ImageData.
 * @param {Uint8ClampedArray | number[]} rgbaData
 * @returns {number | null} Độ sáng, hoặc null khi không có dữ liệu ảnh.
 */
export function computeRgbaLuminance(rgbaData) {
  if (!rgbaData || rgbaData.length < 4) {
    return null;
  }
  let sum = 0;
  let count = 0;
  // Lấy mẫu bước nhảy 4 điểm ảnh (16 byte) để cực nhẹ cho điện thoại ở tốc độ 15 Hz
  const stride = 16;
  for (let i = 0; i + 2 < rgbaData.length; i += stride) {
    const r = rgbaData[i];
    const g = rgbaData[i + 1];
    const b = rgbaData[i + 2];
    sum += 0.2126 * r + 0.7152 * g + 0.0722 * b;
    count += 1;
  }
  return sum / count;
}

/**
 * Tạo bộ đo độ sáng khung hình video trên thẻ canvas thu nhỏ 32×18.
 * @param {Document} [doc]
 */
export function createVideoBrightnessMeter(doc = globalThis.document) {
  let canvas = null;
  let ctx2d = null;

  return function measureVideoBrightness(videoEl) {
    try {
      if (!videoEl || !doc || typeof doc.createElement !== "function") {
        return null;
      }
      const vw = videoEl.videoWidth || 0;
      const vh = videoEl.videoHeight || 0;
      if (videoEl.readyState < 2 || vw <= 0 || vh <= 0) {
        return null;
      }
      if (!canvas) {
        canvas = doc.createElement("canvas");
        canvas.width = 32;
        canvas.height = 18;
        ctx2d = canvas.getContext ? canvas.getContext("2d", { willReadFrequently: true }) : null;
      }
      if (!ctx2d) {
        return null;
      }
      ctx2d.drawImage(videoEl, 0, 0, 32, 18);
      const img = ctx2d.getImageData(0, 0, 32, 18);
      return computeRgbaLuminance(img.data);
    } catch {
      return null;
    }
  };
}

/**
 * Đánh giá một mẫu tín hiệu camera cho bước B4 CPR.
 * @param {{
 *   person_found?: boolean,
 *   debug?: { shoulders_visible?: boolean }
 * } | null} msg
 * @param {{
 *   brightness?: number | null,
 *   minBrightness?: number,
 *   prop?: string
 * }} [opts]
 */
export function evaluateCprAlignmentSample(msg, opts = {}) {
  const minBrightness = opts.minBrightness ?? DEFAULT_MIN_BRIGHTNESS;
  const { brightness } = opts;
  const brightnessKnown = Number.isFinite(brightness);
  const lightLabel = brightnessKnown ? "Đủ sáng" : "Chưa đọc được";
  const propCopy = getCprPropCopy(opts.prop || "goi");

  const personFound = Boolean(msg && msg.person_found);
  const shouldersVisible = Boolean(personFound && msg?.debug?.shoulders_visible);
  const brightEnough = brightnessKnown && brightness >= minBrightness;

  const allMet = personFound && shouldersVisible && brightEnough;

  let prompt = "Giữ nguyên… Đã khoá vị trí";
  if (brightnessKnown && !brightEnough) {
    prompt = "Bật thêm đèn để camera nhìn rõ hơn";
  } else if (!personFound) {
    prompt = "Tôi không thấy bạn";
  } else if (!shouldersVisible) {
    prompt = "Lùi máy ra một chút, tôi chưa thấy vai bạn";
  } else if (!brightnessKnown) {
    prompt = lightLabel;
  }

  const conditions = [
    {
      id: "shoulders",
      met: shouldersVisible,
      label: shouldersVisible ? "Thấy hai vai" : "Chưa thấy hai vai",
    },
    {
      id: "prop",
      met: personFound,
      label: personFound ? propCopy.inFrameMet : propCopy.inFrameUnmet,
    },
    {
      id: "light",
      met: brightEnough,
      status: brightEnough ? "ok" : brightnessKnown ? "pending" : "unknown",
      label: lightLabel,
    },
  ];

  return {
    personFound,
    shouldersVisible,
    brightEnough,
    allMet,
    conditions,
    prompt,
    frameLabel: allMet ? propCopy.lockedBox : propCopy.frameBox,
  };
}

/**
 * Bộ theo dõi điều kiện căn chỉnh liên tục 2 giây + nhịp đọc câu sửa mỗi 6 giây.
 * @param {{
 *   holdMs?: number,
 *   voiceIntervalMs?: number,
 *   minBrightness?: number,
 *   prop?: string,
 *   onSpeak?: (text: string, atMs: number) => void,
 *   onLocked?: (snapshot: object) => void
 * }} [config]
 */
export function createCprAlignmentTracker(config = {}) {
  const holdMs = config.holdMs ?? ALIGN_LOCK_HOLD_MS;
  const voiceIntervalMs = config.voiceIntervalMs ?? VOICE_REPEAT_INTERVAL_MS;
  const minBrightness = config.minBrightness ?? DEFAULT_MIN_BRIGHTNESS;
  const prop = config.prop || "goi";
  const onSpeak = typeof config.onSpeak === "function" ? config.onSpeak : null;
  const onLocked = typeof config.onLocked === "function" ? config.onLocked : null;

  let metSinceMs = null;
  let locked = false;
  let lastSpokenPrompt = "";
  let lastSpokenAtMs = -Infinity;

  return {
    isLocked() {
      return locked;
    },

    reset() {
      metSinceMs = null;
      locked = false;
      lastSpokenPrompt = "";
      lastSpokenAtMs = -Infinity;
    },

    /**
     * Đẩy một mẫu tín hiệu tại thời điểm `nowMs` (mili-giây).
     * @param {object} msg - Tin nhắn từ `createVision`
     * @param {{ brightness?: number | null, nowMs?: number }} [meta]
     */
    update(msg, meta = {}) {
      const nowMs = meta.nowMs ?? Date.now();
      const evaluated = evaluateCprAlignmentSample(msg, {
        brightness: meta.brightness,
        minBrightness,
        prop,
      });

      if (locked) {
        return {
          ...evaluated,
          allMet: true,
          locked: true,
          holdElapsedMs: holdMs,
          holdProgress: 1,
          prompt: "Giữ nguyên… Đã khoá vị trí",
          frameLabel: getCprPropCopy(prop).lockedBox,
        };
      }

      if (evaluated.allMet) {
        if (metSinceMs === null) {
          metSinceMs = nowMs;
        }
        const holdElapsedMs = Math.max(0, nowMs - metSinceMs);
        if (holdElapsedMs >= holdMs) {
          locked = true;
          const lockedSnapshot = {
            ...evaluated,
            locked: true,
            holdElapsedMs,
            holdProgress: 1,
            prompt: "Giữ nguyên… Đã khoá vị trí",
            frameLabel: getCprPropCopy(prop).lockedBox,
          };
          if (onSpeak) {
            onSpeak("Đã khoá vị trí", nowMs);
          }
          if (onLocked) {
            onLocked(lockedSnapshot);
          }
          return lockedSnapshot;
        }

        return {
          ...evaluated,
          locked: false,
          holdElapsedMs,
          holdProgress: holdMs > 0 ? Math.min(1, holdElapsedMs / holdMs) : 1,
          prompt: "Giữ nguyên… Đã khoá vị trí",
          frameLabel: getCprPropCopy(prop).frameBox,
        };
      }

      // Bất kỳ điều kiện nào hụt trước khi đủ 2 giây đều đặt lại mốc giữ từ đầu
      metSinceMs = null;

      const promptChanged = evaluated.prompt !== lastSpokenPrompt;
      const intervalElapsed = nowMs - lastSpokenAtMs >= voiceIntervalMs;
      if (onSpeak && (promptChanged && lastSpokenAtMs === -Infinity ? true : intervalElapsed)) {
        lastSpokenPrompt = evaluated.prompt;
        lastSpokenAtMs = nowMs;
        onSpeak(evaluated.prompt, nowMs);
      }

      return {
        ...evaluated,
        locked: false,
        holdElapsedMs: 0,
        holdProgress: 0,
      };
    },
  };
}

/**
 * Bọc một đối tượng `vision` thật (từ `web/vision/pose.js`) hoặc giả lập để có thể chuyển tiếp
 * callback `onFrame` sang màn B6 mà không phải khởi tạo lại MediaPipe hay mở camera lần hai.
 *
 * @param {{
 *   rawVision: object,
 *   video?: HTMLVideoElement | null,
 *   stream?: MediaStream | null,
 *   isFake?: boolean
 * }} parts
 */
export function wrapSharedVisionHandle({
  rawVision,
  video = null,
  stream = null,
  isFake = false,
}) {
  const subscribers = new Set();
  let primaryHandler = null;
  let closed = false;

  function dispatchFrame(msg) {
    if (closed) {
      return;
    }
    if (typeof primaryHandler === "function") {
      primaryHandler(msg);
    }
    for (const fn of subscribers) {
      try {
        fn(msg);
      } catch {
        // Không để một listener làm đứt luồng khung hình 15 Hz
      }
    }
  }

  const handle = {
    isFake: Boolean(isFake),
    video,
    stream,
    get meter() {
      return rawVision.meter;
    },
    process(el, t) {
      return rawVision.process(el, t);
    },
    restart() {
      return rawVision.restart();
    },
    attach(el) {
      handle.video = el;
      return rawVision.attach(el);
    },
    stop() {
      return rawVision.stop();
    },
    /** Gắn hàm nhận khung hình chính (dùng cho B4 lúc căn chỉnh, sau đó B6 ghi đè bằng onSignal). */
    setOnFrame(fn) {
      primaryHandler = typeof fn === "function" ? fn : null;
    },
    /** Đăng ký thêm listener phụ và trả về hàm huỷ đăng ký. */
    subscribe(fn) {
      if (typeof fn !== "function") {
        return () => {};
      }
      subscribers.add(fn);
      return () => {
        subscribers.delete(fn);
      };
    },
    /** Nội bộ gọi khi `createVision({ onFrame })` phát tin nhắn. */
    _emitFrame: dispatchFrame,
    close() {
      if (closed) {
        return;
      }
      closed = true;
      primaryHandler = null;
      subscribers.clear();
      try {
        rawVision.close();
      } catch {
        // ignore
      }
      if (handle.stream && typeof handle.stream.getTracks === "function") {
        for (const track of handle.stream.getTracks()) {
          try {
            track.stop();
          } catch {
            // ignore
          }
        }
      }
      if (handle.video) {
        try {
          handle.video.srcObject = null;
        } catch {
          // ignore
        }
      }
    },
  };

  return handle;
}

/**
 * Tạo đối tượng `vision` giả lập cho chế độ `?fake=1` (tuân thủ đầy đủ hợp đồng JSON của `web/vision`).
 * Phát khung hình ~15 Hz để kiểm thử và chạy thông B4 -> B5 -> B6 khi không có webcam.
 *
 * @param {{
 *   fps?: number,
 *   unmetDurationMs?: number,
 *   bpm?: number
 * }} [opts]
 */
export function createFakeVisionSession(opts = {}) {
  const fps = opts.fps ?? 15;
  const unmetDurationMs = opts.unmetDurationMs ?? 300;
  const targetBpm = opts.bpm ?? 110;
  const intervalMs = Math.max(16, Math.round(1000 / fps));

  let timer = null;
  let count = 0;
  const startMs = Date.now();

  const meter = {
    reset() {
      count = 0;
    },
    resetCount() {
      count = 0;
    },
  };

  let sharedHandle = null;

  function buildFakeMessage(elapsedMs) {
    const t = Number((elapsedMs / 1000).toFixed(3));
    const aligned = elapsedMs >= unmetDurationMs;
    if (aligned && elapsedMs % 550 < intervalMs) {
      count += 1;
    }
    return {
      t,
      person_found: true,
      doll_found: null,
      signals: {
        doll_lifted: false,
        hands_on_chest: aligned,
        head_tilted: null,
        mouth_to_mouth: null,
        object_in_mouth: null,
      },
      compression: {
        active: aligned,
        rate_bpm: count >= 5 ? targetBpm : null,
        count,
        zone: count >= 5 ? "ok" : null,
      },
      debug: {
        wrists: [
          { x: 0.49, y: 0.62 },
          { x: 0.51, y: 0.62 },
        ],
        shoulders_visible: aligned,
        raw_bpm: targetBpm,
      },
    };
  }

  function startLoop() {
    stopLoop();
    timer = setInterval(() => {
      if (sharedHandle) {
        sharedHandle._emitFrame(buildFakeMessage(Date.now() - startMs));
      }
    }, intervalMs);
  }

  function stopLoop() {
    if (timer !== null) {
      clearInterval(timer);
      timer = null;
    }
  }

  const rawFake = {
    meter,
    process(_el, tSec = 0) {
      const msg = buildFakeMessage(tSec * 1000);
      if (sharedHandle) {
        sharedHandle._emitFrame(msg);
      }
      return msg;
    },
    async restart() {},
    async attach() {
      startLoop();
    },
    stop() {
      stopLoop();
    },
    close() {
      stopLoop();
    },
  };

  sharedHandle = wrapSharedVisionHandle({
    rawVision: rawFake,
    video: null,
    stream: null,
    isFake: true,
  });

  startLoop();
  return sharedHandle;
}
