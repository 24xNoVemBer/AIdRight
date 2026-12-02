/**
 * Các tiện ích giao diện, âm thanh và hướng màn hình dùng chung trong Gói 3 (B1–B5).
 * Không sửa thư mục components/ của Gói 0; mọi thành phần bổ trợ đều đóng gói tại đây.
 */

import { el, svgEl } from "../../components/dom.js";

/**
 * Tạo icon mũi tên quay lại (<) nét 2.2px đồng bộ với chevron-right của Gói 0.
 */
export function createChevronLeftIcon(size = 18) {
  return svgEl(
    "svg",
    {
      width: size,
      height: size,
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      "stroke-width": "2.2",
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
      className: "goi3-back-btn__icon",
      "aria-hidden": "true",
    },
    [svgEl("path", { d: "m15 18-6-6 6-6" })]
  );
}

/**
 * Nút quay lại ở đầu các màn dọc B1, B2 (vùng chạm >= 44×44px, dùng SVG thật thay ký tự ‹).
 */
export function createBackNavButton({ label, ariaLabel, onClick }) {
  return el(
    "button",
    {
      type: "button",
      className: "goi3-back-btn",
      "aria-label": ariaLabel || `Quay lại ${label}`,
      onClick,
    },
    [createChevronLeftIcon(18), el("span", {}, label)]
  );
}

/**
 * Lọc bộ tham số phiên tập để truyền xuyên suốt từ B1 -> B2 -> B3 -> B4 -> B5 -> B6
 * mà không kéo theo tham số chụp ảnh tĩnh `state` của màn trước.
 */
export function pickSessionFlowParams(params = {}, overrides = {}) {
  const allowedKeys = [
    "module",
    "variant",
    "cap",
    "level",
    "skillId",
    "skill",
    "prop",
    "scenario",
    "fake",
    "fast",
  ];
  const next = {};
  for (const key of allowedKeys) {
    if (params[key] !== undefined && params[key] !== null && params[key] !== "") {
      next[key] = params[key];
    }
  }
  for (const [k, v] of Object.entries(overrides)) {
    if (v === undefined || v === null || v === "") {
      delete next[k];
    } else {
      next[k] = v;
    }
  }
  return next;
}

/**
 * Xác định màn hình đang chạy ở chế độ xem trạng thái tĩnh (`?state=...` từ dev.html / shoot.mjs)
 * hay đang chạy luồng tương tác thực / giả lập.
 */
export function isStaticStatePreview(params = {}, validStates = []) {
  if (!params || !params.state) {
    return false;
  }
  if (params.live === "1" || params.run === "1") {
    return false;
  }
  return validStates.includes(params.state);
}

/**
 * Tạo lớp nền camera cho B4 và B5:
 * - Khi có thẻ `<video>` camera thật đang phát: đặt trực tiếp video lật gương + lớp tối 74%.
 * - Khi chụp ảnh hoặc chế độ `?fake=1`: dùng `camera-room-neutral.svg` + lớp tối 74%.
 * Tuyệt đối không dùng ảnh mẫu có mặt người thật trong Figma.
 */
export function createSessionCameraBackdrop({
  videoEl = null,
  sceneSrc = "./assets/scene/camera-room-neutral.svg",
  scrim = true,
} = {}) {
  const host = el("div", { className: "session-camera", "aria-hidden": "true" });

  if (videoEl) {
    videoEl.setAttribute("class", "goi3-camera-video");
    videoEl.setAttribute("playsinline", "");
    videoEl.setAttribute("muted", "");
    videoEl.muted = true;
    host.appendChild(videoEl);
  } else {
    host.appendChild(
      el("img", {
        className: "session-camera__scene",
        src: sceneSrc,
        width: "844",
        height: "390",
        alt: "",
      })
    );
  }

  if (scrim) {
    host.appendChild(el("div", { className: "session-camera__scrim" }));
  }
  return host;
}

/**
 * Phát hai tiếng bíp thử loa (tương ứng nhịp 110 lần/phút) qua WebAudio và mở khoá âm thanh trên iOS.
 * Trả về `{ played: boolean, mutedBySetting: boolean }`.
 */
export async function playSpeakerTestBeep({ volumePct = 80 } = {}) {
  const safeVol = Math.max(0, Math.min(100, Number(volumePct ?? 80)));
  if (safeVol <= 0) {
    return { played: false, mutedBySetting: true };
  }

  const AudioCtx =
    globalThis.AudioContext || globalThis.webkitAudioContext || null;
  if (!AudioCtx) {
    return { played: true, mutedBySetting: false };
  }

  try {
    const ctx = new AudioCtx();
    if (ctx.state === "suspended" && typeof ctx.resume === "function") {
      await ctx.resume();
    }
    if (ctx.state !== "running") {
      await ctx.close?.();
      return { played: false, mutedBySetting: false };
    }

    const now = ctx.currentTime;
    const peakGain = Math.max(0.05, (safeVol / 100) * 0.28);

    for (const offset of [0, 0.24]) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(880, now + offset);

      gain.gain.setValueAtTime(0.0001, now + offset);
      gain.gain.exponentialRampToValueAtTime(peakGain, now + offset + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.14);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + offset);
      osc.stop(now + offset + 0.16);
    }

    setTimeout(() => {
      ctx.close?.().catch?.(() => {});
    }, 500);

    return { played: true, mutedBySetting: false };
  } catch {
    return { played: false, mutedBySetting: false };
  }
}

/**
 * Đọc mức pin hiện tại (nếu trình duyệt hỗ trợ Battery Status API).
 * @returns {Promise<{ supported: boolean, pct: number | null, charging: boolean }>}
 */
export async function readBatteryStatus(nav = globalThis.navigator) {
  try {
    if (!nav || typeof nav.getBattery !== "function") {
      return { supported: false, pct: null, charging: true };
    }
    const battery = await nav.getBattery();
    if (!battery || typeof battery.level !== "number") {
      return { supported: false, pct: null, charging: true };
    }
    return {
      supported: true,
      pct: Math.round(battery.level * 100),
      charging: Boolean(battery.charging),
    };
  } catch {
    return { supported: false, pct: null, charging: true };
  }
}

/**
 * Đọc một câu nhắc bằng `speechSynthesis` (ưu tiên giọng `vi-VN` nếu có trên máy).
 */
export function speakVietnamese(
  text,
  { volumePct = 80, synth = globalThis.speechSynthesis, Utterance = globalThis.SpeechSynthesisUtterance } = {}
) {
  if (!text || !synth || typeof synth.speak !== "function" || typeof Utterance !== "function") {
    return false;
  }
  const safeVol = Math.max(0, Math.min(100, Number(volumePct ?? 80)));
  if (safeVol <= 0) {
    return false;
  }
  try {
    synth.cancel?.();
    const utter = new Utterance(String(text));
    utter.lang = "vi-VN";
    utter.volume = safeVol / 100;
    utter.rate = 1.0;

    const voices = typeof synth.getVoices === "function" ? synth.getVoices() : [];
    const viVoice = voices.find(
      (v) => v && typeof v.lang === "string" && v.lang.toLowerCase().startsWith("vi")
    );
    if (viVoice) {
      utter.voice = viVoice;
    }

    synth.speak(utter);
    return true;
  } catch {
    return false;
  }
}

export function stopSpeaking(synth = globalThis.speechSynthesis) {
  try {
    synth?.cancel?.();
  } catch {
    // ignore
  }
}

/**
 * Thử khoá hướng màn hình sang ngang (`screen.orientation.lock("landscape")`).
 * @returns {Promise<boolean>} true nếu khoá thành công
 */
export async function tryLockLandscape(win = globalThis.window) {
  try {
    const orientationApi = win?.screen?.orientation;
    if (!orientationApi || typeof orientationApi.lock !== "function") {
      return false;
    }
    await orientationApi.lock("landscape");
    return true;
  } catch {
    return false;
  }
}

/**
 * Kiểm tra khung nhìn hiện tại đã ở hướng ngang hay chưa.
 */
export function isViewportLandscape(win = globalThis.window) {
  if (!win) {
    return true;
  }
  try {
    const orientType = win.screen?.orientation?.type;
    if (typeof orientType === "string" && orientType.startsWith("landscape")) {
      return true;
    }
    if (typeof win.matchMedia === "function") {
      const mq = win.matchMedia("(orientation: landscape)");
      if (mq && typeof mq.matches === "boolean") {
        return mq.matches;
      }
    }
    if (typeof win.innerWidth === "number" && typeof win.innerHeight === "number") {
      return win.innerWidth >= win.innerHeight;
    }
  } catch {
    return true;
  }
  return true;
}
