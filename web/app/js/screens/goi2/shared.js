/**
 * Thành phần giao diện phụ trợ dùng chung trong Gói 2 (A1, A1.1, A1.2, A1.3).
 * Tuân thủ nghiêm ngặt quy ước: không dùng ký tự glyph Unicode thay icon, vùng chạm >= 44×44px,
 * không mã màu cứng ngoài tokens.css.
 */

import { el, svgEl } from "../../components/dom.js";

/**
 * Icon mũi tên quay lại (<) nét đơn 2.2px đồng bộ hệ icon Gói 0.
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
      className: "goi2-back-btn__icon",
      "aria-hidden": "true",
    },
    [svgEl("path", { d: "m15 18-6-6 6-6" })]
  );
}

/**
 * Icon loa nhỏ cho nút "Nghe lời hướng dẫn" khi đang phát (trang trí, aria-hidden="true").
 */
export function createSpeakerIcon(size = 18) {
  return svgEl(
    "svg",
    {
      width: size,
      height: size,
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      "stroke-width": "2",
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
      "aria-hidden": "true",
    },
    [
      svgEl("path", { d: "M11 5 6 9H3v6h3l5 4V5Z" }),
      svgEl("path", { d: "M15.5 8.5a5 5 0 0 1 0 7" }),
      svgEl("path", { d: "M18.8 5.8a9 9 0 0 1 0 12.4" }),
    ]
  );
}

/**
 * Nút điều hướng quay lại ở đầu màn dọc (vùng chạm >= 44×44px).
 */
export function createBackNavButton({ label, ariaLabel, onClick }) {
  return el(
    "button",
    {
      type: "button",
      className: "goi2-back-btn",
      "aria-label": ariaLabel || `Quay lại ${label}`,
      onClick,
    },
    [createChevronLeftIcon(18), el("span", {}, label)]
  );
}

/**
 * Ba chấm tiến độ liên tiếp bằng CSS/DOM thuần (thay ký tự ●●○ trên A1.1, aria-hidden="true").
 */
export function createStreakDots(filledCount = 0, total = 3, tone = "active") {
  const safeFilled = Math.max(0, Math.min(total, Math.floor(Number(filledCount) || 0)));
  const dots = [];
  for (let i = 0; i < total; i += 1) {
    const isFilled = i < safeFilled;
    const modCls = isFilled
      ? tone === "done"
        ? "goi2-streak-dots__dot--done"
        : "goi2-streak-dots__dot--filled"
      : "goi2-streak-dots__dot--empty";
    dots.push(
      el("span", {
        className: `goi2-streak-dots__dot ${modCls}`,
        dataset: { filled: isFilled ? "true" : "false" },
      })
    );
  }
  return el(
    "span",
    {
      className: "goi2-streak-dots",
      "aria-hidden": "true",
    },
    dots
  );
}

/**
 * Danh sách gạch đầu dòng ngữ nghĩa <ul> không dùng ký tự "•".
 */
export function createBulletList(items = [], extraClass = "") {
  const cls = extraClass ? `goi2-bullet-list ${extraClass}` : "goi2-bullet-list";
  return el(
    "ul",
    { className: cls },
    items.map((text) => el("li", { className: "goi2-bullet-list__item" }, text))
  );
}

/**
 * Đọc lời hướng dẫn tiếng Việt cho nút "Nghe lời hướng dẫn" (A1.2).
 */
export function speakGuidanceText(
  text,
  {
    volumePct = 80,
    synth = globalThis.speechSynthesis,
    Utterance = globalThis.SpeechSynthesisUtterance,
  } = {}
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

export function stopGuidanceSpeech(synth = globalThis.speechSynthesis) {
  try {
    synth?.cancel?.();
  } catch {
    // Bỏ qua nếu môi trường không có speechSynthesis
  }
}
