import { el } from "./dom.js";
import { createIcon } from "./icons.js";

const BAND_ICON = {
  warn: "warning-band",
  ok: "session-check",
  danger: "cross",
  measuring: "pause",
  paused: "pause",
};

/**
 * Session/StatusBand (Figma: 90:237)
 * Quy tắc bắt buộc AGENTS.md trên B6:
 * - Mặc định chỉ hiển thị khi state === "warn" (dải hổ phách 48px Bold ở đáy).
 * - Ẩn ngay lập tức khi hết cảnh báo (hidden = true), không có trạng thái "đã sửa".
 * - Tham số allowNonWarn = true chỉ dành cho trang trưng bày đối chiếu đủ biến thể Figma 90:237.
 */
export function createSessionStatusBand(props = {}) {
  const {
    state = "warn",
    label = "",
    audioPlaying = false,
    staticPosition = false,
    allowNonWarn = false,
    neutral = false,
  } = props;

  const isVisible = allowNonWarn
    ? Boolean(label)
    : state === "warn" && Boolean(label);

  const classes = ["session-warning-band"];
  if (staticPosition) {
    classes.push("session-warning-band--static");
  }
  if (neutral) {
    // Cấp 3: thông báo an toàn trên vỏ trung tính, không hổ phách
    classes.push("session-warning-band--neutral");
  }
  if (allowNonWarn && state !== "warn") {
    classes.push(`session-warning-band--${state}`);
  }

  const iconName = BAND_ICON[state] || "warning-band";
  const iconNode =
    iconName === "warning-band"
      ? createIcon("warning-band", {
          size: 40,
          className: "session-warning-band__icon",
        })
      : createIcon(iconName, {
          size: 34,
          className: "session-warning-band__icon",
        });

  return el(
    "div",
    {
      className: classes.join(" "),
      role: "status",
      "aria-live": audioPlaying ? "off" : "polite",
      "aria-atomic": "true",
      hidden: !isVisible,
      dataset: { state },
    },
    isVisible
      ? [
          iconNode,
          el("span", { className: "session-warning-band__label" }, label),
        ]
      : []
  );
}
